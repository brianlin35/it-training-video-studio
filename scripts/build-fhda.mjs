import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');
const RAW_RENDER = path.join(OUT_DIR, 'fhda-ai-privacy-raw.mp4');
const FINAL_MP4 = path.join(OUT_DIR, 'fhda-ai-data-privacy-awareness.mp4');
const SRT_PATH = path.join(ROOT, 'public', 'captions', 'fhda-ai-privacy.srt');
const VTT_PATH = path.join(ROOT, 'public', 'captions', 'fhda-ai-privacy.vtt');

const args = process.argv.slice(2);
const skipRecord = args.includes('--skip-record');
const skipOmni = args.includes('--skip-omni');
const skipMedia = args.includes('--skip-media');
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

fs.mkdirSync(OUT_DIR, { recursive: true });

function runStep(title, cmd, cmdArgs) {
  console.log(`\n==============================\n▶ ${title}\n==============================`);
  execFileSync(cmd, cmdArgs, { cwd: ROOT, stdio: 'inherit' });
}

async function main() {
  if (!skipRecord) {
    runStep('Step 1/4: Playwright Live Webpage Capture (ets.fhda.edu)', process.execPath, [
      'scripts/record-fhda-privacy.mjs',
    ]);
  }

  if (!skipMedia) {
    const mediaArgs = ['scripts/generate-fhda-media.mjs'];
    if (skipOmni) mediaArgs.push('--skip-omni');
    runStep('Step 2/4: Gemini Omni Video Clips + Gemini 3.8 TTS & Captions', process.execPath, mediaArgs);
  }

  runStep('Step 3/4: Remotion 1080p Composition Render', npxCmd, [
    'remotion',
    'render',
    'remotion/index.ts',
    'FhdaAiPrivacy',
    RAW_RENDER,
    '--codec=h264',
    '--crf=18',
  ]);

  runStep('Step 4/4: FFmpeg Loudness Normalization + Embedded Soft Captions', 'ffmpeg', [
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

  fs.copyFileSync(VTT_PATH, path.join(OUT_DIR, 'fhda-ai-data-privacy-awareness.vtt'));

  const stats = fs.statSync(FINAL_MP4);
  const mb = (stats.size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎉 DONE! FHDA AI Data Privacy video ready:`);
  console.log(`   MP4 (with captions): ${FINAL_MP4} (${mb} MB)`);
  console.log(`   WebVTT Captions:     ${path.join(OUT_DIR, 'fhda-ai-data-privacy-awareness.vtt')}`);
  console.log(`   Transcript:          ${path.join(OUT_DIR, 'fhda-ai-privacy-transcript.txt')}`);
}

main().catch((err) => {
  console.error('\n❌ FHDA build failed:', err.message);
  process.exit(1);
});
