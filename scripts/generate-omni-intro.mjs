import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STORYBOARD_PATH = path.join(ROOT, 'docs', 'sources', 'ohlone-mfa-storyboard.json');
const ASSETS_DIR = path.join(ROOT, 'public', 'assets');
const RAW_OMNI_PATH = path.join(ROOT, 'out', 'omni-intro-raw.mp4');
const FINAL_OMNI_PATH = path.join(ASSETS_DIR, 'omni-intro.mp4');
const META_PATH = path.join(ASSETS_DIR, 'omni-meta.json');

const allowFallback = process.argv.includes('--allow-fallback');

fs.mkdirSync(ASSETS_DIR, { recursive: true });
fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });

function writeMeta(meta) {
  fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2));
}

function probeDurationSeconds(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  ).trim();
  return Number.parseFloat(out) || 0;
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
  if (type === 'video' || mime.startsWith('video/')) {
    if (obj.data || obj.uri || obj.file_uri || obj.fileUri) {
      return obj;
    }
  }
  for (const val of Object.values(obj)) {
    const hit = findVideoPayload(val);
    if (hit) return hit;
  }
  return null;
}

async function generateViaInteractionsApi(apiKey, model, prompt) {
  console.log(`→ Requesting Gemini Omni video via Interactions API: ${model}`);
  const baseUrl = 'https://generativelanguage.googleapis.com/v1beta/interactions';

  const createRes = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      input: `${prompt} Generate a smooth 10-second 16:9 widescreen HD video clip.`,
      background: true,
      response_modalities: ['video'],
    }),
  });

  let interaction = await createRes.json();
  if (!createRes.ok) {
    throw new Error(`HTTP ${createRes.status}: ${JSON.stringify(interaction)}`);
  }

  const interactionId = interaction.id;
  console.log(`  ✓ Interaction created: ${interactionId} (status: ${interaction.status})`);

  const maxPolls = 60;
  for (let i = 1; i <= maxPolls; i++) {
    const status = String(interaction.status || '').toLowerCase();
    if (status === 'completed' || status === 'succeeded') break;
    if (status === 'failed' || status === 'cancelled' || status === 'error') {
      throw new Error(`Interaction ${interactionId} ended with status ${interaction.status}: ${JSON.stringify(interaction.error || interaction)}`);
    }
    console.log(`  … polling interaction (${i}/${maxPolls}) — status: ${interaction.status}`);
    await new Promise((r) => setTimeout(r, 6000));
    const pollRes = await fetch(`${baseUrl}/${encodeURIComponent(interactionId)}`, {
      headers: { 'x-goog-api-key': apiKey },
    });
    interaction = await pollRes.json();
    if (!pollRes.ok) {
      throw new Error(`Poll HTTP ${pollRes.status}: ${JSON.stringify(interaction)}`);
    }
  }

  if (String(interaction.status || '').toLowerCase() !== 'completed') {
    throw new Error(`Timed out waiting for interaction ${interactionId} (last status: ${interaction.status})`);
  }

  const videoPayload = findVideoPayload(interaction);
  if (!videoPayload) {
    const summary = JSON.stringify(interaction).slice(0, 600);
    throw new Error(`Interaction completed but no video payload found. Payload preview: ${summary}`);
  }

  if (videoPayload.data) {
    const buf = Buffer.from(videoPayload.data, 'base64');
    fs.writeFileSync(RAW_OMNI_PATH, buf);
  } else {
    const uri = videoPayload.uri || videoPayload.file_uri || videoPayload.fileUri;
    const dlUrl = uri.includes('?') ? `${uri}&alt=media` : `${uri}?alt=media`;
    const dlRes = await fetch(dlUrl, { headers: { 'x-goog-api-key': apiKey } });
    if (!dlRes.ok) {
      throw new Error(`Failed downloading video URI (${dlRes.status}): ${await dlRes.text()}`);
    }
    const arrayBuf = await dlRes.arrayBuffer();
    fs.writeFileSync(RAW_OMNI_PATH, Buffer.from(arrayBuf));
  }

  normalizeClip(RAW_OMNI_PATH, FINAL_OMNI_PATH);
  const durationSec = probeDurationSeconds(FINAL_OMNI_PATH);
  return {
    hasOmniVideo: true,
    modelUsed: model,
    interactionId,
    durationSec: Number(durationSec.toFixed(2)),
    generatedAt: new Date().toISOString(),
    file: 'assets/omni-intro.mp4',
  };
}

async function generateViaVeoLongRunning(ai, model, prompt) {
  console.log(`→ Requesting Veo video via generateVideos: ${model}`);
  let operation = await ai.models.generateVideos({
    model,
    prompt,
    config: {
      numberOfVideos: 1,
      aspectRatio: '16:9',
    },
  });

  const maxPolls = 45;
  for (let i = 1; !operation.done && i <= maxPolls; i++) {
    console.log(`  … polling operation (${i}/${maxPolls})`);
    await new Promise((r) => setTimeout(r, 10000));
    operation = await ai.operations.getVideosOperation({ operation });
  }

  if (!operation.done) throw new Error(`Timed out waiting for ${model}`);
  if (operation.error) throw new Error(operation.error.message || JSON.stringify(operation.error));

  const videoObj = operation.response?.generatedVideos?.[0]?.video;
  if (!videoObj) throw new Error(`Model ${model} returned no video object.`);

  if (videoObj.videoBytes) {
    const buf = Buffer.isBuffer(videoObj.videoBytes)
      ? videoObj.videoBytes
      : Buffer.from(videoObj.videoBytes, 'base64');
    fs.writeFileSync(RAW_OMNI_PATH, buf);
  } else {
    await ai.files.download({ file: videoObj, downloadPath: RAW_OMNI_PATH });
  }

  normalizeClip(RAW_OMNI_PATH, FINAL_OMNI_PATH);
  const durationSec = probeDurationSeconds(FINAL_OMNI_PATH);
  return {
    hasOmniVideo: true,
    modelUsed: model,
    durationSec: Number(durationSec.toFixed(2)),
    generatedAt: new Date().toISOString(),
    file: 'assets/omni-intro.mp4',
  };
}

async function main() {
  const storyboard = JSON.parse(fs.readFileSync(STORYBOARD_PATH, 'utf8'));
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    if (allowFallback) {
      console.log('ℹ GEMINI_API_KEY not set — skipping live Omni generation (--allow-fallback enabled).');
      writeMeta({ hasOmniVideo: false, modelUsed: 'remotion-fallback', reason: 'GEMINI_API_KEY not configured' });
      return;
    }
    console.error('❌ GEMINI_API_KEY is required in .env (or run with --allow-fallback for local preview).');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey });
  const primary = process.env.GEMINI_VIDEO_MODEL?.trim() || 'gemini-omni-1.2-flash';
  const fallbacks = (
    process.env.GEMINI_VIDEO_FALLBACK_MODELS || 'gemini-omni-1.1-flash,gemini-omni-flash-preview'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const candidates = [...new Set([primary, ...fallbacks])];

  let lastErr = null;
  for (const model of candidates) {
    try {
      const meta = /omni/i.test(model)
        ? await generateViaInteractionsApi(apiKey, model, storyboard.omniPrompt)
        : await generateViaVeoLongRunning(ai, model, storyboard.omniPrompt);
      writeMeta(meta);
      console.log(`✅ Generated Gemini intro clip (${meta.durationSec}s) with ${model} → public/assets/omni-intro.mp4`);
      return;
    } catch (err) {
      lastErr = err;
      console.warn(`  ! Model ${model} failed: ${err.message}`);
    }
  }

  if (allowFallback) {
    console.warn(`! All Gemini video models failed (${lastErr?.message}); continuing with Remotion animated intro.`);
    writeMeta({ hasOmniVideo: false, modelUsed: 'remotion-fallback', reason: lastErr?.message });
    return;
  }

  console.error(`❌ Failed to generate Gemini video clip: ${lastErr?.message}`);
  process.exit(1);
}

main();
