import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');
const RAW_RENDER = path.join(OUT_DIR, 'ohlone-mfa-raw.mp4');
const FINAL_MP4 = path.join(OUT_DIR, 'ohlone-mfa-training-demo.mp4');
const SRT_PATH = path.join(ROOT, 'public', 'captions', 'ohlone-mfa.srt');
const VTT_PATH = path.join(ROOT, 'public', 'captions', 'ohlone-mfa.vtt');

const args = process.argv.slice(2);
const allowFallback = args.includes('--allow-fallback');
const skipRecord = args.includes('--skip-record');
const skipOmni = args.includes('--skip-omni');

fs.mkdirSync(OUT_DIR, { recursive: true });

function runStep(title, cmd, cmdArgs) {
  console.log(`\n==============================\n▶ ${title}\n==============================`);
  execFileSync(cmd, cmdArgs, { cwd: ROOT, stdio: 'inherit' });
}

function postProcessWithFfmpeg() {
  console.log('\n==============================\n▶ FFmpeg Post-Processing (Loudness Normalization + Soft Captions)\n==============================');
  execFileSync(
    'ffmpeg',
    [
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
    ],
    { stdio: 'inherit' }
  );

  // Also copy .vtt next to final .mp4 for easy web/Canvas upload
  fs.copyFileSync(VTT_PATH, path.join(OUT_DIR, 'ohlone-mfa-training-demo.vtt'));
}

async function main() {
  const flag = allowFallback ? ['--allow-fallback'] : [];

  if (!skipRecord) {
    runStep('Step 1/5: Playwright Browser & Mobile Screen Capture', 'node', ['scripts/record-walkthrough.mjs']);
  }

  if (!skipOmni) {
    runStep('Step 2/5: Gemini Omni AI Intro Clip Generation', 'node', ['scripts/generate-omni-intro.mjs', ...flag]);
  }

  runStep('Step 3/5: Gemini TTS Narration & WCAG Captions', 'node', ['scripts/generate-narration.mjs', ...flag]);

  runStep('Step 4/5: Remotion 1080p Video Composition Render', 'npx', [
    'remotion',
    'render',
    'remotion/index.ts',
    'OhloneMfaTraining',
    RAW_RENDER,
    '--codec=h264',
    '--crf=18',
  ]);

  postProcessWithFfmpeg();

  const stats = fs.statSync(FINAL_MP4);
  const mb = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎉 DONE! Final training video ready:`);
  console.log(`   MP4 (with embedded captions): ${FINAL_MP4} (${mb} MB)`);
  console.log(`   WebVTT Captions:              ${path.join(OUT_DIR, 'ohlone-mfa-training-demo.vtt')}`);
  console.log(`   Accessible Transcript:        ${path.join(OUT_DIR, 'ohlone-mfa-transcript.txt')}`);
}

main().catch((err) => {
  console.error('\n❌ Build failed:', err.message);
  process.exit(1);
});
