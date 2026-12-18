import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function getArg(flag, fallback = null) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  return fallback;
}

const storyboardArg = getArg('--storyboard');
if (!storyboardArg) {
  console.error('❌ Usage: node scripts/build-story.mjs --storyboard docs/sources/<topic>-storyboard.json [--composition CinematicStory] [--reuse-omni] [--reuse-tts] [--skip-media]');
  process.exit(1);
}

const STORYBOARD_PATH = path.isAbsolute(storyboardArg) ? storyboardArg : path.join(ROOT, storyboardArg);
const storyboard = JSON.parse(fs.readFileSync(STORYBOARD_PATH, 'utf8'));
const storyId = storyboard.id;
const compositionId = getArg('--composition', 'CinematicStory');

const skipMedia = process.argv.includes('--skip-media');
const skipOmni = process.argv.includes('--skip-omni');
const reuseOmni = process.argv.includes('--reuse-omni');
const reuseTts = process.argv.includes('--reuse-tts');
const keepAmbient = process.argv.includes('--keep-ambient');

const RAW_RENDER = path.join(OUT_DIR, `${storyId}-raw.mp4`);
const FINAL_MP4 = path.join(OUT_DIR, `${storyId}.mp4`);
const SRT_PATH = path.join(ROOT, 'public', 'captions', `${storyId}.srt`);
const VTT_PATH = path.join(ROOT, 'public', 'captions', `${storyId}.vtt`);

fs.mkdirSync(OUT_DIR, { recursive: true });

function runStep(title, cmd, args) {
  console.log(`\n==============================\n▶ ${title}\n==============================`);
  execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
}

async function main() {
  if (!skipMedia) {
    const mediaArgs = ['scripts/generate-story-media.mjs', '--storyboard', STORYBOARD_PATH];
    if (skipOmni) mediaArgs.push('--skip-omni');
    if (reuseOmni) mediaArgs.push('--reuse-omni');
    if (reuseTts) mediaArgs.push('--reuse-tts');
    if (keepAmbient) mediaArgs.push('--keep-ambient');
    runStep('Step 1/3: Generating Gemini Omni Story Clips + Gemini TTS & Captions', process.execPath, mediaArgs);
  } else {
    // Ensure active-story-manifest.json points to this storyId
    const srcManifest = path.join(ROOT, 'public', 'captions', `${storyId}-manifest.json`);
    if (fs.existsSync(srcManifest)) {
      fs.copyFileSync(srcManifest, path.join(ROOT, 'public', 'captions', 'active-story-manifest.json'));
    }
  }

  runStep(`Step 2/3: Remotion 1080p Render (${compositionId})`, npxCmd, [
    'remotion',
    'render',
    'remotion/index.ts',
    compositionId,
    RAW_RENDER,
    '--codec=h264',
    '--crf=18',
  ]);

  runStep('Step 3/3: FFmpeg Loudness Normalization + Embedded Soft Captions', 'ffmpeg', [
    '-y',
    '-i',
    RAW_RENDER,
    '-i',
    SRT_PATH,
    '-map',
    '0:v',
    '-map',
    '0:a',
    '-map',
    '1:0',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-af',
    'loudnorm=I=-16:TP=-1.5:LRA=11',
    '-c:s',
    'mov_text',
    '-metadata:s:s:0',
    'language=eng',
    '-metadata:s:s:0',
    'title=English Captions',
    '-movflags',
    '+faststart',
    FINAL_MP4,
  ]);

  fs.copyFileSync(VTT_PATH, path.join(OUT_DIR, `${storyId}.vtt`));

  const stats = fs.statSync(FINAL_MP4);
  const mb = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎉 DONE! Cinematic training video ready:`);
  console.log(`   MP4 (with captions): ${FINAL_MP4} (${mb} MB)`);
  console.log(`   WebVTT Captions:     ${path.join(OUT_DIR, `${storyId}.vtt`)}`);
  console.log(`   Transcript:          ${path.join(OUT_DIR, `${storyId}-transcript.txt`)}`);
}

main().catch((err) => {
  console.error('\n❌ Story build failed:', err.message);
  process.exit(1);
});
