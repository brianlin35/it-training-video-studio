import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STORYBOARD_PATH = path.join(ROOT, 'docs', 'sources', 'fhda-ai-privacy-storyboard.json');
const ASSETS_DIR = path.join(ROOT, 'public', 'assets', 'fhda');
const AUDIO_DIR = path.join(ASSETS_DIR, 'narration');
const CAPTIONS_DIR = path.join(ROOT, 'public', 'captions');
const OUT_DIR = path.join(ROOT, 'out');
const FPS = 30;
const SCENE_PADDING_SEC = 0.85;

const skipOmni = process.argv.includes('--skip-omni');

fs.mkdirSync(ASSETS_DIR, { recursive: true });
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

function normalizeClip(srcPath, destPath) {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      srcPath,
      '-vf',
      'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'medium',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      '-an',
      destPath,
    ],
    { stdio: 'pipe' }
  );
}

function findVideoPayload(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = findVideoPayload(item);
      if (hit) return hit;
    }
    return null;
  }
  const type = String(obj.type || '').toLowerCase();
  const mime = String(obj.mime_type || obj.mimeType || '').toLowerCase();
  if ((type === 'video' || mime.startsWith('video/')) && (obj.data || obj.uri || obj.file_uri || obj.fileUri)) {
    return obj;
  }
  for (const val of Object.values(obj)) {
    const hit = findVideoPayload(val);
    if (hit) return hit;
  }
  return null;
}

async function generateOmniClip(apiKey, model, clip) {
  const rawPath = path.join(OUT_DIR, `${clip.id}-raw.mp4`);
  const finalPath = path.join(ROOT, 'public', clip.file);

  if (skipOmni && fs.existsSync(finalPath)) {
    const dur = probeDurationSeconds(finalPath);
    console.log(`  ↺ Reusing existing Omni clip: ${clip.file} (${dur.toFixed(1)}s)`);
    return { id: clip.id, file: clip.file, modelUsed: model, durationSec: Number(dur.toFixed(2)), available: true };
  }

  console.log(`→ Submitting Gemini Omni clip "${clip.id}" (${model})...`);
  const baseUrl = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const createRes = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      input: `${clip.prompt} Generate a smooth 10-second 16:9 widescreen HD video clip.`,
      background: true,
      response_modalities: ['video'],
    }),
  });

  let interaction = await createRes.json();
  if (!createRes.ok) {
    throw new Error(`HTTP ${createRes.status} for ${clip.id}: ${JSON.stringify(interaction)}`);
  }

  const interactionId = interaction.id;
  console.log(`  ✓ Created ${clip.id}: ${interactionId}`);

  const maxPolls = 60;
  for (let i = 1; i <= maxPolls; i++) {
    const status = String(interaction.status || '').toLowerCase();
    if (status === 'completed' || status === 'succeeded') break;
    if (status === 'failed' || status === 'cancelled' || status === 'error') {
      throw new Error(`Interaction ${clip.id} failed (${interaction.status}): ${JSON.stringify(interaction.error || interaction)}`);
    }
    await new Promise((r) => setTimeout(r, 6000));
    const pollRes = await fetch(`${baseUrl}/${encodeURIComponent(interactionId)}`, {
      headers: { 'x-goog-api-key': apiKey },
    });
    interaction = await pollRes.json();
    if (!pollRes.ok) throw new Error(`Poll HTTP ${pollRes.status} for ${clip.id}`);
  }

  const payload = findVideoPayload(interaction);
  if (!payload) throw new Error(`No video payload returned for ${clip.id}`);

  if (payload.data) {
    fs.writeFileSync(rawPath, Buffer.from(payload.data, 'base64'));
  } else {
    const uri = payload.uri || payload.file_uri || payload.fileUri;
    const dlUrl = uri.includes('?') ? `${uri}&alt=media` : `${uri}?alt=media`;
    const dlRes = await fetch(dlUrl, { headers: { 'x-goog-api-key': apiKey } });
    if (!dlRes.ok) throw new Error(`Download failed (${dlRes.status}) for ${clip.id}`);
    fs.writeFileSync(rawPath, Buffer.from(await dlRes.arrayBuffer()));
  }

  normalizeClip(rawPath, finalPath);
  const dur = probeDurationSeconds(finalPath);
  console.log(`  ✅ Saved ${clip.file} (${dur.toFixed(1)}s)`);
  return { id: clip.id, file: clip.file, modelUsed: model, interactionId, durationSec: Number(dur.toFixed(2)), available: true };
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

async function synthesizeTts(ai, model, voiceName, text, outMp3Path) {
  const response = await ai.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName } },
      },
    },
  });

  const part = response?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error(`No audio returned by ${model}`);

  const mimeType = (part.inlineData.mimeType || 'audio/L16;rate=24000').toLowerCase();
  const buf = Buffer.from(part.inlineData.data, 'base64');
  if (mimeType.includes('l16') || mimeType.includes('pcm')) {
    const rateMatch = mimeType.match(/rate=(\d+)/);
    const rate = rateMatch ? Number.parseInt(rateMatch[1], 10) : 24000;
    pcmToMp3(buf, rate, outMp3Path);
  } else {
    const tmp = outMp3Path.replace(/\.mp3$/, '.bin');
    fs.writeFileSync(tmp, buf);
    execFileSync('ffmpeg', ['-y', '-i', tmp, '-ar', '48000', '-ac', '2', '-b:a', '192k', outMp3Path], { stdio: 'pipe' });
    fs.unlinkSync(tmp);
  }
}

function cleanCaptionText(text) {
  return text
    .replace(/\be t s dot f h d a dot e d u slash cybersecurity\b/gi, 'ets.fhda.edu/cybersecurity')
    .replace(/\be t s dot f h d a dot e d u\b/gi, 'ets.fhda.edu')
    .replace(/\b408, 864, 8324\b/g, '(408) 864-8324');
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

function splitCaptionChunks(text, startSec, durationSec) {
  const display = cleanCaptionText(text);
  const chunks = display
    .split(/(?<=[.!?])\s+/)
    .flatMap((s) => {
      const words = s.split(/\s+/);
      if (words.length <= 15) return [s];
      const parts = Math.ceil(words.length / 14);
      const per = Math.ceil(words.length / parts);
      const out = [];
      for (let i = 0; i < words.length; i += per) {
        out.push(words.slice(i, i + per).join(' '));
      }
      return out;
    })
    .filter(Boolean);

  const totalChars = chunks.reduce((sum, c) => sum + c.length, 0) || 1;
  let cursor = startSec;
  return chunks.map((chunk) => {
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
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error('❌ GEMINI_API_KEY missing in .env');
    process.exit(1);
  }

  const storyboard = JSON.parse(fs.readFileSync(STORYBOARD_PATH, 'utf8'));
  const videoModel = process.env.GEMINI_VIDEO_MODEL?.trim() || 'gemini-omni-1.2-flash';
  const ttsModel = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-3.8-flash-tts';
  const voiceName = process.env.GEMINI_TTS_VOICE?.trim() || 'Kore';

  // 1. Generate all 3 Gemini Omni clips in parallel!
  console.log('=== Step 1: Generating 3 Gemini Omni Clips in Parallel ===');
  const omniResults = await Promise.all(
    storyboard.omniClips.map((clip) => generateOmniClip(apiKey, videoModel, clip))
  );
  const omniMap = Object.fromEntries(omniResults.map((r) => [r.id, r]));

  // 2. Generate all 7 Gemini 3.8 Flash TTS narration tracks sequentially
  console.log('\n=== Step 2: Generating Gemini 3.8 Flash TTS Narration ===');
  const ai = new GoogleGenAI({ apiKey });
  let timelineCursorSec = 0;
  const manifestScenes = [];
  const allCues = [];

  for (const scene of storyboard.scenes) {
    const mp3Name = `${scene.id}.mp3`;
    const mp3Path = path.join(AUDIO_DIR, mp3Name);
    console.log(`→ Synthesizing ${scene.id} (${ttsModel})...`);
    await synthesizeTts(ai, ttsModel, voiceName, scene.narration, mp3Path);

    const audioDurationSec = probeDurationSeconds(mp3Path);
    const minSec = scene.id === '01-hook' ? 8.5 : 7.0;
    const sceneDurationSec = Math.max(minSec, Number((audioDurationSec + SCENE_PADDING_SEC).toFixed(2)));
    const startFrame = Math.round(timelineCursorSec * FPS);
    const durationInFrames = Math.round(sceneDurationSec * FPS);

    const cues = splitCaptionChunks(scene.narration, timelineCursorSec + 0.25, audioDurationSec);
    allCues.push(...cues);

    manifestScenes.push({
      ...scene,
      audioFile: `assets/fhda/narration/${mp3Name}`,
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

  const manifest = {
    id: storyboard.id,
    title: storyboard.title,
    subtitle: storyboard.subtitle,
    institution: storyboard.institution,
    unit: storyboard.unit,
    sourceDocument: storyboard.sourceDocument,
    support: storyboard.support,
    fps: FPS,
    width: 1920,
    height: 1080,
    totalDurationSec: Number(timelineCursorSec.toFixed(2)),
    totalDurationInFrames,
    ttsEngineUsed: ttsModel,
    videoEngineUsed: videoModel,
    omniClips: omniMap,
    scenes: manifestScenes,
  };

  fs.writeFileSync(path.join(CAPTIONS_DIR, 'fhda-ai-privacy-manifest.json'), JSON.stringify(manifest, null, 2));

  // WebVTT
  const vttLines = ['WEBVTT', ''];
  allCues.forEach((cue, idx) => {
    vttLines.push(String(idx + 1));
    vttLines.push(`${formatTimeVtt(cue.startSec)} --> ${formatTimeVtt(cue.endSec)}`);
    vttLines.push(cue.text);
    vttLines.push('');
  });
  fs.writeFileSync(path.join(CAPTIONS_DIR, 'fhda-ai-privacy.vtt'), vttLines.join('\n'));

  // SRT
  const srtLines = [];
  allCues.forEach((cue, idx) => {
    srtLines.push(String(idx + 1));
    srtLines.push(`${formatTimeSrt(cue.startSec)} --> ${formatTimeSrt(cue.endSec)}`);
    srtLines.push(cue.text);
    srtLines.push('');
  });
  fs.writeFileSync(path.join(CAPTIONS_DIR, 'fhda-ai-privacy.srt'), srtLines.join('\n'));

  // Transcript
  const transcriptLines = [
    `${storyboard.title} — ${storyboard.subtitle}`,
    `${storyboard.institution} | ${storyboard.unit}`,
    `Source: ${storyboard.sourceDocument.url}`,
    '',
    '=== FULL TRANSCRIPT ===',
    '',
    ...manifestScenes.map((s) => `[${s.label} — ${s.headline}]\n${cleanCaptionText(s.narration)}\n`),
    `ETS Cybersecurity Help Desk: ${storyboard.support.phone} (${storyboard.support.hours})`,
    `Report a Concern: ${storyboard.support.reportSite}`,
  ];
  fs.writeFileSync(path.join(OUT_DIR, 'fhda-ai-privacy-transcript.txt'), transcriptLines.join('\n'));

  console.log(`\n✅ All 3 Omni clips (${videoModel}) + 7 TTS tracks (${ttsModel}) + captions ready!`);
  console.log(`   Total duration: ${timelineCursorSec.toFixed(1)}s (${totalDurationInFrames} frames @ ${FPS}fps)`);
}

main().catch((err) => {
  console.error('❌ FHDA media generation failed:', err);
  process.exit(1);
});
