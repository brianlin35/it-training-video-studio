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

async function generateViaOmniGenerateContent(ai, model, prompt) {
  console.log(`→ Requesting Gemini Omni video via generateContent: ${model}`);
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `${prompt} Output a 16:9 widescreen 8-second HD video clip.`,
          },
        ],
      },
    ],
    config: {
      responseModalities: ['TEXT', 'VIDEO'],
    },
  });

  const parts = response?.candidates?.[0]?.content?.parts || [];
  const videoPart = parts.find(
    (p) =>
      (p.inlineData?.mimeType && p.inlineData.mimeType.startsWith('video/')) ||
      (p.fileData?.mimeType && p.fileData.mimeType.startsWith('video/'))
  );

  if (!videoPart) {
    const textReply = parts
      .map((p) => p.text)
      .filter(Boolean)
      .join(' ')
      .slice(0, 240);
    throw new Error(
      `No video part returned by ${model}.${textReply ? ` Text response: ${textReply}` : ''}`
    );
  }

  if (videoPart.inlineData?.data) {
    const buf = Buffer.from(videoPart.inlineData.data, 'base64');
    fs.writeFileSync(RAW_OMNI_PATH, buf);
  } else if (videoPart.fileData?.fileUri) {
    await ai.files.download({
      file: videoPart.fileData.fileUri,
      downloadPath: RAW_OMNI_PATH,
    });
  } else {
    throw new Error(`Unsupported video part structure from ${model}`);
  }

  normalizeClip(RAW_OMNI_PATH, FINAL_OMNI_PATH);
  return {
    hasOmniVideo: true,
    modelUsed: model,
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

  if (!operation.done) {
    throw new Error(`Timed out waiting for ${model} video generation.`);
  }
  if (operation.error) {
    throw new Error(operation.error.message || JSON.stringify(operation.error));
  }

  const videoObj = operation.response?.generatedVideos?.[0]?.video;
  if (!videoObj) {
    throw new Error(`Model ${model} completed without returning a video object.`);
  }

  if (videoObj.videoBytes) {
    const buf = Buffer.isBuffer(videoObj.videoBytes)
      ? videoObj.videoBytes
      : Buffer.from(videoObj.videoBytes, 'base64');
    fs.writeFileSync(RAW_OMNI_PATH, buf);
  } else {
    await ai.files.download({
      file: videoObj,
      downloadPath: RAW_OMNI_PATH,
    });
  }

  normalizeClip(RAW_OMNI_PATH, FINAL_OMNI_PATH);
  return {
    hasOmniVideo: true,
    modelUsed: model,
    generatedAt: new Date().toISOString(),
    file: 'assets/omni-intro.mp4',
  };
}

async function generateWithModel(ai, model, prompt) {
  if (/omni/i.test(model)) {
    return generateViaOmniGenerateContent(ai, model, prompt);
  }
  return generateViaVeoLongRunning(ai, model, prompt);
}

async function main() {
  const storyboard = JSON.parse(fs.readFileSync(STORYBOARD_PATH, 'utf8'));
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    if (allowFallback) {
      console.log('ℹ GEMINI_API_KEY not set — skipping live Omni generation (--allow-fallback enabled).');
      writeMeta({
        hasOmniVideo: false,
        modelUsed: 'remotion-fallback',
        reason: 'GEMINI_API_KEY not configured',
      });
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
      const meta = await generateWithModel(ai, model, storyboard.omniPrompt);
      writeMeta(meta);
      console.log(`✅ Generated Gemini intro clip with ${model} → public/assets/omni-intro.mp4`);
      return;
    } catch (err) {
      lastErr = err;
      console.warn(`  ! Model ${model} failed: ${err.message}`);
    }
  }

  if (allowFallback) {
    console.warn(`! All Gemini video models failed (${lastErr?.message}); continuing with Remotion animated intro.`);
    writeMeta({
      hasOmniVideo: false,
      modelUsed: 'remotion-fallback',
      reason: lastErr?.message || 'All candidate models unavailable',
    });
    return;
  }

  console.error(`❌ Failed to generate Gemini video clip: ${lastErr?.message}`);
  process.exit(1);
}

main();
