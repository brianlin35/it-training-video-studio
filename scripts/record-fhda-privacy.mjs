import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'out', 'raw-recordings-fhda');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'fhda');

fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

function toMp4(webmPath, mp4Name) {
  const outPath = path.join(OUT_DIR, mp4Name);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      webmPath,
      '-r',
      '30',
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
      outPath,
    ],
    { stdio: 'pipe' }
  );
  console.log(`  ✓ Encoded ${path.relative(ROOT, outPath)}`);
  return outPath;
}

async function main() {
  console.log('Recording live FHDA ETS "Safely Using Data with AI" webpage...');
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      colorScheme: 'dark',
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      extraHTTPHeaders: { 'Accept-Language': 'en-US,en;q=0.9' },
      recordVideo: { dir: RAW_DIR, size: { width: 1280, height: 720 } },
    });

    const page = await context.newPage();
    const video = page.video();

    await page.goto('https://ets.fhda.edu/cybersecurity/04_data-use.html', {
      waitUntil: 'networkidle',
      timeout: 25000,
    });
    await page.waitForTimeout(1600);

    // Smoothly scroll down to frame the Traffic-Light Matrix cleanly
    const table = page.locator('table').first();
    if (await table.count()) {
      await table.evaluate((el) => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      await page.waitForTimeout(1800);

      // Gently highlight the table border with FHDA Gold
      await table.evaluate((el) => {
        el.style.outline = '4px solid #FFC600';
        el.style.outlineOffset = '6px';
        el.style.borderRadius = '8px';
        el.style.transition = 'outline 0.3s ease';
      });
      await page.waitForTimeout(4500);
    } else {
      await page.mouse.wheel(0, 320);
      await page.waitForTimeout(4500);
    }

    await context.close();
    const webmPath = await video.path();
    toMp4(webmPath, 'fhda-portal.mp4');
    console.log('✅ Live FHDA webpage capture complete!');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('FHDA portal recording failed:', err);
  process.exit(1);
});
