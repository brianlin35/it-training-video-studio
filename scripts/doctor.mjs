import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const isMac = os.platform() === 'darwin';
const isWin = os.platform() === 'win32';

let failures = 0;
let warnings = 0;

function pass(label, detail = '') {
  console.log(`  ✅ ${label}${detail ? ` — ${detail}` : ''}`);
}

function warn(label, detail = '') {
  warnings++;
  console.log(`  ⚠️  ${label}${detail ? ` — ${detail}` : ''}`);
}

function fail(label, fix = '') {
  failures++;
  console.log(`  ❌ ${label}`);
  if (fix) console.log(`     Fix: ${fix}`);
}

function checkBinary(bin, args = ['--version']) {
  try {
    const out = execFileSync(bin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out.split('\n')[0].trim();
  } catch {
    return null;
  }
}

console.log('\n🩺 IT Training Video Studio — Environment Check\n');

// 1. Node.js
const nodeMajor = Number.parseInt(process.versions.node.split('.')[0], 10);
if (nodeMajor >= 20) {
  pass('Node.js', `v${process.versions.node}`);
} else {
  fail(
    `Node.js v${process.versions.node} (need v20+)`,
    isMac ? 'brew install node@20' : isWin ? 'winget install OpenJS.NodeJS.LTS' : 'Install Node.js 20+ from https://nodejs.org'
  );
}

// 2. Git
const gitVer = checkBinary('git', ['--version']);
if (gitVer) {
  pass('Git', gitVer);
} else {
  fail('Git not found', isMac ? 'xcode-select --install' : isWin ? 'winget install Git.Git' : 'Install Git');
}

// 3. FFmpeg & FFprobe
const ffmpegVer = checkBinary('ffmpeg', ['-version']);
if (ffmpegVer) {
  pass('FFmpeg', ffmpegVer.replace(/^ffmpeg version /, '').split(' ')[0]);
} else {
  fail(
    'FFmpeg not found',
    isMac
      ? 'brew install ffmpeg'
      : isWin
        ? 'winget install Gyan.FFmpeg  (then restart terminal)'
        : 'Install FFmpeg via your package manager'
  );
}

const ffprobeVer = checkBinary('ffprobe', ['-version']);
if (ffprobeVer) {
  pass('FFprobe', 'available');
} else {
  fail('FFprobe not found', 'Installed automatically with FFmpeg.');
}

// 4. Dependencies installed
if (fs.existsSync(path.join(ROOT, 'node_modules', 'remotion')) && fs.existsSync(path.join(ROOT, 'node_modules', 'playwright'))) {
  pass('npm dependencies', 'node_modules installed');
} else {
  fail('npm dependencies missing', 'Run: npm run setup');
}

// 5. Remotion headless browser
if (fs.existsSync(path.join(ROOT, 'node_modules', '.remotion'))) {
  pass('Remotion headless browser', 'cached locally');
} else {
  warn('Remotion headless browser not cached yet', 'Run: npx remotion browser ensure (or npm run setup)');
}

// 6. .env and GEMINI_API_KEY
const envPath = path.join(ROOT, '.env');
if (!fs.existsSync(envPath)) {
  warn('.env file missing', 'Run: cp .env.example .env  (then paste your GEMINI_API_KEY from https://aistudio.google.com/apikey)');
} else if (!process.env.GEMINI_API_KEY?.trim()) {
  warn('GEMINI_API_KEY is blank in .env', 'Add your key from https://aistudio.google.com/apikey (enable Pay-as-you-go billing for Gemini Omni video clips)');
} else {
  pass('GEMINI_API_KEY', 'configured in .env');
}

console.log('\n--------------------------------------------------');
if (failures === 0 && warnings === 0) {
  console.log('🎉 Everything looks ready! Try: npm run build:story -- --storyboard docs/sources/<topic>-storyboard.json\n');
} else if (failures === 0) {
  console.log(`✅ Core tools ready (${warnings} optional warning${warnings === 1 ? '' : 's'} above).\n`);
} else {
  console.log(`⚠️  Found ${failures} missing requirement${failures === 1 ? '' : 's'}. Fix the items marked ❌ above and re-run: npm run doctor\n`);
  process.exit(1);
}
