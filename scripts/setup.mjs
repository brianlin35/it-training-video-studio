import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';
const npxCmd = isWin ? 'npx.cmd' : 'npx';

function step(title, cmd, args) {
  console.log(`\n▶ ${title}`);
  execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
}

console.log('🚀 Setting up IT Training Video Studio...');

step('1/4 Installing npm packages', npmCmd, ['install']);
step('2/4 Installing Playwright Chromium (for automated browser capture)', npxCmd, ['playwright', 'install', 'chromium']);
step('3/4 Ensuring Remotion headless browser (for 1080p video rendering)', npxCmd, ['remotion', 'browser', 'ensure']);

const envPath = path.join(ROOT, '.env');
const envExamplePath = path.join(ROOT, '.env.example');
if (!fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
  fs.copyFileSync(envExamplePath, envPath);
  console.log('\n✓ Created .env from .env.example — paste your GEMINI_API_KEY from https://aistudio.google.com/apikey');
}

step('4/4 Running environment check', process.execPath, ['scripts/doctor.mjs']);
