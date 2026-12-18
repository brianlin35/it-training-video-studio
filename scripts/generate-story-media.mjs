import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTIONS_DIR = path.join(ROOT, 'public', 'captions');
const OUT_DIR = path.join(ROOT, 'out');
const FPS = 30;
const SCENE_PADDING_SEC = 0.75;

function getArg(flag, fallback = null) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  return fallback;
}

const storyboardArg = getArg('--storyboard');
if (!storyboardArg) {
  console.error('❌ Usage: node scripts/generate-story-media.mjs --storyboard docs/sources/<topic>-storyboard.json [--reuse-omni] [--reuse-tts] [--skip-omni]');
  process.exit(1);
}

const STORYBOARD_PATH = path.isAbsolute(storyboardArg) ? storyboardArg : path.join(ROOT, storyboardArg);
const skipOmni = process.argv.includes('--skip-omni');
const reuseOmni = process.argv.includes('--reuse-omni');
const reuseTts = process.argv.includes('--reuse-tts');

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

function hasAudioStream(filePath) {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', filePath],
      { encoding: 'utf8' }
    ).trim();
    return out.length > 0;
  } catch {
    return false;
  }
}

function normalizeClip(srcPath, destPath, ambientAudioPath = null) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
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

  if (ambientAudioPath && hasAudioStream(srcPath)) {
    execFileSync(
      'ffmpeg',
      ['-y', '-i', srcPath, '-vn', '-ar', '48000', '-ac', '2', '-b:a', '128k', ambientAudioPath],
      { stdio: 'pipe' }
    );
    return true;
  }
  return false;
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

async function generateOmniClip(apiKey, model, clip, styleBible, keepAmbient) {
  const rawPath = path.join(OUT_DIR, `${clip.id}-raw.mp4`);
  const finalPath = path.join(ROOT, 'public', clip.file);
  const ambientRel = clip.file.replace(/\.mp4$/, '-ambient.mp3');
  const ambientPath = keepAmbient ? path.join(ROOT, 'public', ambientRel) : null;

  if ((skipOmni || reuseOmni) && fs.existsSync(finalPath)) {
    const dur = probeDurationSeconds(finalPath);
    console.log(`  ↺ Reusing existing Omni clip: ${clip.file} (${dur.toFixed(1)}s)`);
    return {
      id: clip.id,
      file: clip.file,
      ambientAudioFile: ambientPath && fs.existsSync(ambientPath) ? ambientRel : undefined,
      modelUsed: model,
      durationSec: Number(dur.toFixed(2)),
      available: true,
    };
  }

  const fullPrompt = [
    styleBible ? `Consistent visual style: ${styleBible}.` : '',
    clip.prompt,
    'Generate a smooth 10-second 16:9 widescreen HD video clip. No on-screen text, no letters, no numbers, no logos.',
  ]
    .filter(Boolean)
    .join(' ');

  console.log(`→ Submitting Gemini Omni clip "${clip.id}" (${model})...`);
  const baseUrl = 'https://generativelanguage.googleapis.com/v1beta/interactions';
  const createRes = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      input: fullPrompt,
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

  const extractedAmbient = normalizeClip(rawPath, finalPath, ambientPath);
  const dur = probeDurationSeconds(finalPath);
  console.log(`  ✅ Saved ${clip.file} (${dur.toFixed(1)}s)${extractedAmbient ? ' + ambient audio' : ''}`);
  return {
    id: clip.id,
    file: clip.file,
    ambientAudioFile: extractedAmbient ? ambientRel : undefined,
    modelUsed: model,
    interactionId,
    durationSec: Number(dur.toFixed(2)),
    available: true,
  };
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

async function synthesizeTts(ai, candidates, voiceName, text, outMp3Path) {
  let lastErr = null;
  for (const model of candidates) {
    try {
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
      return model;
    } catch (err) {
      lastErr = err;
      console.warn(`  ! TTS model ${model} failed: ${err.message}`);
    }
  }
  throw lastErr || new Error('TTS synthesis failed');
}

function cleanCaptionText(text, replacements = {}) {
  let out = text
    .replace(/\be t s dot f h d a dot e d u slash cybersecurity\b/gi, 'ets.fhda.edu/cybersecurity')
    .replace(/\be t s dot f h d a dot e d u\b/gi, 'ets.fhda.edu')
    .replace(/\bohlone dot edu slash I T\b/gi, 'ohlone.edu/it')
    .replace(/\boffice dot com\b/gi, 'office.com')
    .replace(/\bEntra I D\b/g, 'Entra ID')
    .replace(/\b408, 864, 8324\b/g, '408-864-8324');
  for (const [spoken, display] of Object.entries(replacements || {})) {
    out = out.replaceAll(spoken, display);
  }
  return out;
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

function splitCaptionChunks(text, startSec, durationSec, replacements) {
  const display = cleanCaptionText(text, replacements);
  const chunks = display
    .split(/(?<=[.!?])\s+/)
    .flatMap((s) => {
      const words = s.split(/\s+/);
      if (words.length <= 14) return [s];
      const parts = Math.ceil(words.length / 13);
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
  const storyId = storyboard.id;
  const audioDir = path.join(ROOT, 'public', 'assets', storyId, 'narration');
  fs.mkdirSync(audioDir, { recursive: true });

  const videoModel = process.env.GEMINI_VIDEO_MODEL?.trim() || 'gemini-omni-1.2-flash';
  const primaryTts = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-3.8-flash-tts';
  const fallbackTts = (process.env.GEMINI_TTS_FALLBACK_MODELS || 'gemini-2.5-flash-preview-tts')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const ttsCandidates = [...new Set([primaryTts, ...fallbackTts])];
  const voiceName = storyboard.voiceName || process.env.GEMINI_TTS_VOICE?.trim() || 'Kore';
  const keepAmbient = process.argv.includes('--keep-ambient') || Boolean(storyboard.keepAmbientAudio);

  // Optional QR code generation
  if (storyboard.qrCode?.url && storyboard.qrCode?.file) {
    const qrDest = path.join(ROOT, 'public', storyboard.qrCode.file);
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-qr.mjs'), storyboard.qrCode.url, qrDest], {
      stdio: 'inherit',
    });
  }

  // Step 1: Generate all Gemini Omni clips in parallel
  const clips = storyboard.omniClips || [];
  console.log(`\n=== Step 1: Generating ${clips.length} Gemini Omni Clip(s) in Parallel ===`);
  const omniResults = await Promise.all(
    clips.map((clip) => generateOmniClip(apiKey, videoModel, clip, storyboard.visualStyleBible || '', keepAmbient))
  );
  const omniMap = Object.fromEntries(omniResults.map((r) => [r.id, r]));

  // Step 2: Generate consistent Gemini TTS narration
  console.log('\n=== Step 2: Generating Gemini TTS Narration ===');
  const ai = new GoogleGenAI({ apiKey });
  let timelineCursorSec = 0;
  let ttsEngineUsed = primaryTts;
  const manifestScenes = [];
  const allCues = [];

  for (const scene of storyboard.scenes) {
    const mp3Name = `${scene.id}.mp3`;
    const mp3Path = path.join(audioDir, mp3Name);
    if (reuseTts && fs.existsSync(mp3Path)) {
      console.log(`  ↺ Reusing existing TTS audio: ${mp3Name}`);
    } else {
      console.log(`→ Synthesizing ${scene.id} (${primaryTts})...`);
      ttsEngineUsed = await synthesizeTts(ai, ttsCandidates, voiceName, scene.narration, mp3Path);
    }

    const audioDurationSec = probeDurationSeconds(mp3Path);
    const minSec = scene.minDurationSec || (scene.sceneKind === 'title' ? 6.5 : 5.5);
    const sceneDurationSec = Math.max(minSec, Number((audioDurationSec + SCENE_PADDING_SEC).toFixed(2)));
    const startFrame = Math.round(timelineCursorSec * FPS);
    const durationInFrames = Math.round(sceneDurationSec * FPS);

    const cues = splitCaptionChunks(
      scene.narration,
      timelineCursorSec + 0.25,
      audioDurationSec,
      storyboard.captionReplacements
    );
    allCues.push(...cues);

    manifestScenes.push({
      ...scene,
      audioFile: `assets/${storyId}/narration/${mp3Name}`,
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
    id: storyId,
    title: storyboard.title,
    subtitle: storyboard.subtitle,
    institution: storyboard.institution,
    unit: storyboard.unit,
    palette: storyboard.palette,
    logoFile: storyboard.logoFile,
    sourceDocument: storyboard.sourceDocument,
    support: storyboard.support,
    qrCode: storyboard.qrCode,
    fps: FPS,
    width: 1920,
    height: 1080,
    totalDurationSec: Number(timelineCursorSec.toFixed(2)),
    totalDurationInFrames,
    ttsEngineUsed,
    videoEngineUsed: videoModel,
    omniClips: omniMap,
    scenes: manifestScenes,
  };

  // Write topic manifest + active-story-manifest.json (read by generic CinematicStory composition)
  fs.writeFileSync(path.join(CAPTIONS_DIR, `${storyId}-manifest.json`), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(CAPTIONS_DIR, 'active-story-manifest.json'), JSON.stringify(manifest, null, 2));

  // WebVTT
  const vttLines = ['WEBVTT', ''];
  allCues.forEach((cue, idx) => {
    vttLines.push(String(idx + 1));
    vttLines.push(`${formatTimeVtt(cue.startSec)} --> ${formatTimeVtt(cue.endSec)}`);
    vttLines.push(cue.text);
    vttLines.push('');
  });
  fs.writeFileSync(path.join(CAPTIONS_DIR, `${storyId}.vtt`), vttLines.join('\n'));

  // SRT
  const srtLines = [];
  allCues.forEach((cue, idx) => {
    srtLines.push(String(idx + 1));
    srtLines.push(`${formatTimeSrt(cue.startSec)} --> ${formatTimeSrt(cue.endSec)}`);
    srtLines.push(cue.text);
    srtLines.push('');
  });
  fs.writeFileSync(path.join(CAPTIONS_DIR, `${storyId}.srt`), srtLines.join('\n'));

  // Transcript
  const transcriptLines = [
    `${storyboard.title}${storyboard.subtitle ? ` — ${storyboard.subtitle}` : ''}`,
    `${storyboard.institution}${storyboard.unit ? ` | ${storyboard.unit}` : ''}`,
    storyboard.sourceDocument?.url ? `Source: ${storyboard.sourceDocument.url}` : '',
    '',
    '=== FULL TRANSCRIPT ===',
    '',
    ...manifestScenes.map(
      (s) => `[${s.label} — ${s.headline}]\n${cleanCaptionText(s.narration, storyboard.captionReplacements)}\n`
    ),
  ].filter((line) => line !== undefined);
  fs.writeFileSync(path.join(OUT_DIR, `${storyId}-transcript.txt`), transcriptLines.join('\n'));

  console.log(`\n✅ Story media ready for "${storyId}": ${clips.length} Omni clip(s) + ${manifestScenes.length} TTS track(s)`);
  console.log(`   Total duration: ${timelineCursorSec.toFixed(1)}s (${totalDurationInFrames} frames @ ${FPS}fps)`);
}

main().catch((err) => {
  console.error('❌ Story media generation failed:', err);
  process.exit(1);
});
