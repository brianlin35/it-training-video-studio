import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STORYBOARD_PATH = path.join(ROOT, 'docs', 'sources', 'ohlone-mfa-storyboard.json');
const AUDIO_DIR = path.join(ROOT, 'public', 'assets', 'narration');
const CAPTIONS_DIR = path.join(ROOT, 'public', 'captions');
const OUT_DIR = path.join(ROOT, 'out');
const FPS = 30;
const SCENE_PADDING_SEC = 0.85;

const allowFallback = process.argv.includes('--allow-fallback');

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(CAPTIONS_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

function probeDurationSeconds(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Math.max(2.0, Number.parseFloat(out) || 4.0);
}

function pcmToMp3(pcmBuffer, sampleRate, outMp3Path) {
  const tmpPcm = outMp3Path.replace(/\.mp3$/, '.pcm');
  fs.writeFileSync(tmpPcm, pcmBuffer);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      's16le',
      '-ar',
      String(sampleRate),
      '-ac',
      '1',
      '-i',
      tmpPcm,
      '-ar',
      '48000',
      '-ac',
      '2',
      '-b:a',
      '192k',
      outMp3Path,
    ],
    { stdio: 'pipe' }
  );
  fs.unlinkSync(tmpPcm);
}

function rawAudioToMp3(buf, ext, outMp3Path) {
  const tmpFile = outMp3Path.replace(/\.mp3$/, `.${ext}`);
  fs.writeFileSync(tmpFile, buf);
  execFileSync(
    'ffmpeg',
    ['-y', '-i', tmpFile, '-ar', '48000', '-ac', '2', '-b:a', '192k', outMp3Path],
    { stdio: 'pipe' }
  );
  fs.unlinkSync(tmpFile);
}

async function synthesizeWithGemini(ai, candidates, voiceName, text, outMp3Path) {
  let lastErr = null;
  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [{ text }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const part = response?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
      if (!part) throw new Error(`No audio inlineData returned by ${model}`);

      const mimeType = (part.inlineData.mimeType || 'audio/L16;rate=24000').toLowerCase();
      const buf = Buffer.from(part.inlineData.data, 'base64');

      if (mimeType.includes('l16') || mimeType.includes('pcm')) {
        const rateMatch = mimeType.match(/rate=(\d+)/);
        const rate = rateMatch ? Number.parseInt(rateMatch[1], 10) : 24000;
        pcmToMp3(buf, rate, outMp3Path);
      } else if (mimeType.includes('wav')) {
        rawAudioToMp3(buf, 'wav', outMp3Path);
      } else if (mimeType.includes('mpeg') || mimeType.includes('mp3')) {
        fs.writeFileSync(outMp3Path, buf);
      } else {
        rawAudioToMp3(buf, 'bin', outMp3Path);
      }

      return model;
    } catch (err) {
      lastErr = err;
      console.warn(`  ! Gemini TTS model ${model} failed: ${err.message}`);
    }
  }
  throw lastErr || new Error('Gemini TTS failed');
}

function synthesizeWithMacSay(text, outMp3Path) {
  const tmpWav = outMp3Path.replace(/\.mp3$/, '.wav');
  try {
    execFileSync('say', ['-v', 'Samantha', '-r', '175', '--data-format=LEI16@22050', '-o', tmpWav, text], {
      stdio: 'pipe',
    });
    const size = fs.existsSync(tmpWav) ? fs.statSync(tmpWav).size : 0;
    if (size <= 4096) {
      throw new Error('macOS speech synthesis returned empty audio');
    }
    execFileSync(
      'ffmpeg',
      ['-y', '-i', tmpWav, '-ar', '48000', '-ac', '2', '-b:a', '192k', outMp3Path],
      { stdio: 'pipe' }
    );
    fs.unlinkSync(tmpWav);
    return 'macos-say-fallback';
  } catch (err) {
    if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
    // Headless / CI fallback: generate accurately paced silent track (150 wpm)
    const words = text.trim().split(/\s+/).length;
    const estSec = Math.max(3.5, (words / 150) * 60);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=48000:cl=stereo',
        '-t',
        estSec.toFixed(2),
        '-b:a',
        '192k',
        outMp3Path,
      ],
      { stdio: 'pipe' }
    );
    return 'silent-timing-fallback';
  }
}

function formatTimeVtt(sec) {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${secs.toFixed(3).padStart(6, '0')}`;
}

function formatTimeSrt(sec) {
  return formatTimeVtt(sec).replace('.', ',');
}

function cleanCaptionText(text) {
  return text
    .replace(/\boffice dot com\b/gi, 'office.com')
    .replace(/\bohlone dot edu slash I T\b/gi, 'ohlone.edu/it')
    .replace(/\bEntra I D\b/g, 'Entra ID');
}

function splitCaptionChunks(text, startSec, durationSec) {
  const display = cleanCaptionText(text);
  // Split narration into clean readable 1-2 line caption cues (~10-14 words each)
  const sentences = display
    .split(/(?<=[.!?])\s+/)
    .flatMap((s) => {
      const words = s.split(/\s+/);
      if (words.length <= 15) return [s];
      const mid = Math.ceil(words.length / 2);
      return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
    })
    .filter(Boolean);

  const totalChars = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
  let cursor = startSec;
  return sentences.map((chunk) => {
    const share = (chunk.length / totalChars) * durationSec;
    const cue = {
      startSec: Number(cursor.toFixed(3)),
      endSec: Number((cursor + share).toFixed(3)),
      text: chunk,
    };
    cursor += share;
    return cue;
  });
}

async function main() {
  const storyboard = JSON.parse(fs.readFileSync(STORYBOARD_PATH, 'utf8'));
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const primary = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-3.8-flash-tts';
  const fallbacks = (process.env.GEMINI_TTS_FALLBACK_MODELS || 'gemini-2.5-flash-preview-tts')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const candidates = [...new Set([primary, ...fallbacks])];
  const voiceName = process.env.GEMINI_TTS_VOICE?.trim() || 'Kore';

  if (!apiKey && !allowFallback) {
    console.error('❌ GEMINI_API_KEY is required in .env for Gemini TTS (or run with --allow-fallback).');
    process.exit(1);
  }

  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
  let timelineCursorSec = 0;
  const manifestScenes = [];
  const allCues = [];
  let ttsEngineUsed = 'unknown';

  for (const scene of storyboard.scenes) {
    const mp3Name = `${scene.id}.mp3`;
    const mp3Path = path.join(AUDIO_DIR, mp3Name);
    console.log(`→ Synthesizing narration for ${scene.id}...`);

    if (ai) {
      try {
        ttsEngineUsed = await synthesizeWithGemini(ai, candidates, voiceName, scene.narration, mp3Path);
      } catch (err) {
        if (!allowFallback) throw err;
        console.warn(`  ! Falling back to macOS say for ${scene.id}: ${err.message}`);
        ttsEngineUsed = synthesizeWithMacSay(scene.narration, mp3Path);
      }
    } else {
      ttsEngineUsed = synthesizeWithMacSay(scene.narration, mp3Path);
    }

    const audioDurationSec = probeDurationSeconds(mp3Path);
    // Ensure intro has at least 6s and outro has at least 6.5s so visuals breathe cleanly
    const minSec = scene.id === '01-intro' ? 6.0 : scene.id === '06-outro' ? 6.5 : 5.5;
    const sceneDurationSec = Math.max(minSec, Number((audioDurationSec + SCENE_PADDING_SEC).toFixed(2)));
    const startFrame = Math.round(timelineCursorSec * FPS);
    const durationInFrames = Math.round(sceneDurationSec * FPS);

    // Captions start 0.25s into the scene (matching Audio delay in Remotion)
    const cues = splitCaptionChunks(scene.narration, timelineCursorSec + 0.25, audioDurationSec);
    allCues.push(...cues);

    manifestScenes.push({
      ...scene,
      audioFile: `assets/narration/${mp3Name}`,
      audioDurationSec: Number(audioDurationSec.toFixed(2)),
      sceneDurationSec,
      startSec: Number(timelineCursorSec.toFixed(2)),
      startFrame,
      durationInFrames,
      cues,
    });

    timelineCursorSec += sceneDurationSec;
    console.log(`  ✓ ${mp3Name} (${audioDurationSec.toFixed(2)}s audio → ${sceneDurationSec.toFixed(2)}s scene)`);
  }

  const totalDurationInFrames = manifestScenes.reduce((sum, s) => sum + s.durationInFrames, 0);

  // Read omni meta if present
  const omniMetaPath = path.join(ROOT, 'public', 'assets', 'omni-meta.json');
  const omniMeta = fs.existsSync(omniMetaPath)
    ? JSON.parse(fs.readFileSync(omniMetaPath, 'utf8'))
    : { hasOmniVideo: false, modelUsed: 'remotion-fallback' };

  const manifest = {
    id: storyboard.id,
    title: storyboard.title,
    institution: storyboard.institution,
    sourceDocument: storyboard.sourceDocument,
    support: storyboard.support,
    fps: FPS,
    width: 1920,
    height: 1080,
    totalDurationSec: Number(timelineCursorSec.toFixed(2)),
    totalDurationInFrames,
    ttsEngineUsed,
    omniMeta,
    scenes: manifestScenes,
  };

  fs.writeFileSync(path.join(CAPTIONS_DIR, 'timing-manifest.json'), JSON.stringify(manifest, null, 2));

  // Emit WebVTT (.vtt)
  const vttLines = ['WEBVTT', ''];
  allCues.forEach((cue, idx) => {
    vttLines.push(String(idx + 1));
    vttLines.push(`${formatTimeVtt(cue.startSec)} --> ${formatTimeVtt(cue.endSec)}`);
    vttLines.push(cue.text);
    vttLines.push('');
  });
  fs.writeFileSync(path.join(CAPTIONS_DIR, `${storyboard.id}.vtt`), vttLines.join('\n'));

  // Emit SubRip (.srt)
  const srtLines = [];
  allCues.forEach((cue, idx) => {
    srtLines.push(String(idx + 1));
    srtLines.push(`${formatTimeSrt(cue.startSec)} --> ${formatTimeSrt(cue.endSec)}`);
    srtLines.push(cue.text);
    srtLines.push('');
  });
  fs.writeFileSync(path.join(CAPTIONS_DIR, `${storyboard.id}.srt`), srtLines.join('\n'));

  // Emit Plain-Text Accessible Transcript (.txt)
  const transcriptLines = [
    `${storyboard.title}`,
    `${storyboard.institution}`,
    `Source Guide: ${storyboard.sourceDocument.url}`,
    '',
    '=== FULL TRANSCRIPT ===',
    '',
    ...manifestScenes.map((s) => `[${s.label} — ${s.headline}]\n${cleanCaptionText(s.narration)}\n`),
    `Support: ${storyboard.support.website} | ${storyboard.support.email} | ${storyboard.support.phone}`,
  ];
  fs.writeFileSync(path.join(OUT_DIR, `${storyboard.id}-transcript.txt`), transcriptLines.join('\n'));

  console.log(`\n✅ Narration (${ttsEngineUsed}), timing-manifest.json, .vtt, .srt, and transcript generated!`);
  console.log(`   Total video duration: ${timelineCursorSec.toFixed(1)}s (${totalDurationInFrames} frames @ ${FPS}fps)`);
}

main().catch((err) => {
  console.error('Narration generation failed:', err);
  process.exit(1);
});
