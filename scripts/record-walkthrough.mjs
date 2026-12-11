import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'out', 'raw-recordings');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'recordings');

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

async function recordOhlonePortal(browser) {
  console.log('1/5 Recording real Ohlone IT Services MFA guide page...');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    extraHTTPHeaders: {
      'Accept-Language': 'en-US,en;q=0.9',
    },
    recordVideo: { dir: RAW_DIR, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  const video = page.video();

  let loadedLive = false;
  try {
    const resp = await page.goto('https://www.ohlone.edu/it/students', {
      waitUntil: 'domcontentloaded',
      timeout: 18000,
    });
    const status = resp ? resp.status() : 0;
    const bodyText = await page.evaluate(() => document.body?.innerText || '');
    if (status >= 200 && status < 400 && bodyText.includes('Ohlone') && !bodyText.includes('403 Forbidden')) {
      loadedLive = true;
      await page.waitForTimeout(1000);
      const mfaHeading = page.locator('text=Multifactor Authentication Instructions').first();
      if (await mfaHeading.count()) {
        await mfaHeading.scrollIntoViewIfNeeded();
        await page.waitForTimeout(900);
        await mfaHeading.click();
        await page.waitForTimeout(1100);
        const pdfLink = page.locator('a:has-text("O365 MFA Instructions")').first();
        if (await pdfLink.count()) {
          await pdfLink.evaluate((el) => {
            el.style.outline = '4px solid #f2c94c';
            el.style.outlineOffset = '4px';
            el.style.background = '#e8f5ec';
            el.style.borderRadius = '4px';
          });
        }
        await page.waitForTimeout(2600);
      } else {
        await page.mouse.wheel(0, 360);
        await page.waitForTimeout(3000);
      }
    } else {
      console.warn(`  ! ohlone.edu returned HTTP ${status} to headless browser; rendering Ohlone IT portal walkthrough.`);
    }
  } catch (err) {
    console.warn(`  ! Could not load live ohlone.edu (${err.message}); rendering Ohlone IT portal walkthrough.`);
  }

  if (!loadedLive) {
    await page.goto('about:blank');
    await page.setContent(`
      <html><head><style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f5f7f6; color: #1f2937; height: 100vh; overflow: hidden; }
        .util { background: #4a8c3f; color: #fff; height: 34px; display: flex; align-items: center; justify-content: flex-end; padding: 0 36px; gap: 22px; font-size: 12px; font-weight: 600; }
        .nav { background: #fff; height: 68px; display: flex; align-items: center; justify-content: space-between; padding: 0 42px; border-bottom: 1px solid #e5e7eb; }
        .brand { font-size: 24px; font-weight: 800; color: #1e6b38; letter-spacing: 0.6px; display: flex; align-items: center; gap: 10px; }
        .sun { width: 22px; height: 22px; border-radius: 50%; background: #f2c94c; border: 3px solid #1e6b38; display: inline-block; }
        .links { display: flex; gap: 24px; color: #1e6b38; font-weight: 600; font-size: 14px; }
        .hero { background: linear-gradient(135deg, #144d29 0%, #1e6b38 65%, #2f7d47 100%); color: #fff; padding: 28px 48px; }
        .crumb { font-size: 12px; letter-spacing: 0.8px; opacity: 0.9; margin-bottom: 8px; }
        .crumb span { color: #f2c94c; font-weight: 700; }
        .hero h1 { font-size: 34px; font-weight: 700; }
        .content { max-width: 980px; margin: 28px auto; padding: 0 24px; }
        .acc { background: #1e6b38; color: #fff; padding: 15px 22px; border-radius: 4px; font-size: 18px; font-weight: 700; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; transition: background 0.25s; }
        .acc.open { background: #144d54; margin-bottom: 0; border-radius: 4px 4px 0 0; }
        .panel { display: none; background: #fff; border: 1px solid #d1d5db; border-top: none; padding: 22px 26px; border-radius: 0 0 6px 6px; margin-bottom: 14px; box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
        .panel.show { display: block; }
        .pdf-link { display: inline-flex; align-items: center; gap: 10px; color: #1e6b38; font-weight: 700; font-size: 18px; text-decoration: underline; padding: 10px 16px; border-radius: 8px; transition: all 0.25s; }
        .pdf-link.hl { background: #e8f5ec; outline: 4px solid #f2c94c; }
        .office-box { margin-top: 18px; background: #f0f7ff; border-left: 5px solid #0067b8; padding: 14px 18px; border-radius: 6px; font-size: 16px; color: #1e3a5f; }
      </style></head><body>
        <div class="util"><span>Online Services</span><span>Quicklinks</span><span>A–Z Index</span><span style="background:#142636;color:#f2c94c;padding:6px 14px;">MYOHLONE</span></div>
        <div class="nav"><div class="brand"><span class="sun"></span>OHLONE COLLEGE</div><div class="links"><span>Admissions</span><span>Academics</span><span>Student Support</span><span>IT Services</span></div></div>
        <div class="hero">
          <div class="crumb">HOME &gt; IT SERVICES &gt; <span>STUDENT IT RESOURCES</span></div>
          <h1>Student IT Resources and Policies</h1>
        </div>
        <div class="content">
          <div class="acc"><span>Ohlone Accounts &amp; Password Management</span><span>▾</span></div>
          <div id="mfa-acc" class="acc"><span>Multifactor Authentication Instructions</span><span id="chev">▾</span></div>
          <div id="mfa-panel" class="panel">
            <p style="margin-bottom:14px;font-size:16px;color:#374151;">Follow Ohlone College’s official step-by-step guide to configure Microsoft Authenticator for your Ohlone Office 365 account:</p>
            <a id="pdf-link" class="pdf-link" href="#">📄 O365 MFA Instructions (mfa_setup_01-2025.pdf)</a>
            <div class="office-box"><strong>Start setup:</strong> Sign in at <strong>https://office.com</strong> using your Ohlone College email and password.</div>
          </div>
          <div class="acc"><span>Canvas &amp; Wireless Network Access</span><span>▾</span></div>
        </div>
      </body></html>
    `);
    await page.waitForTimeout(1400);
    await page.evaluate(() => {
      document.getElementById('mfa-acc').classList.add('open');
      document.getElementById('chev').textContent = '▴';
      document.getElementById('mfa-panel').classList.add('show');
    });
    await page.waitForTimeout(1300);
    await page.evaluate(() => {
      document.getElementById('pdf-link').classList.add('hl');
    });
    await page.waitForTimeout(3200);
  }

  await context.close();
  const webmPath = await video.path();
  return toMp4(webmPath, 'ohlone-portal.mp4');
}

async function recordDesktopQr(browser) {
  console.log('2/5 Recording desktop MFA wizard (More information required → Scan QR)...');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: RAW_DIR, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  const video = page.video();
  const url = pathToFileURL(path.join(ROOT, 'walkthroughs', 'ohlone-mfa', 'desktop.html')).href;

  await page.goto(url);
  await page.waitForTimeout(900);

  // Step 1: More information required -> Next
  await page.evaluate(() => window.moveCursorTo('#btn-more-info-next'));
  await page.waitForTimeout(750);
  await page.evaluate(() => window.clickAt('#btn-more-info-next'));
  await page.waitForTimeout(350);
  await page.evaluate(() => window.showScreen('screen-get-app'));
  await page.waitForTimeout(1000);

  // Step 2a: Start by getting the app -> Next
  await page.evaluate(() => window.moveCursorTo('#btn-get-app-next'));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.clickAt('#btn-get-app-next'));
  await page.waitForTimeout(350);
  await page.evaluate(() => window.showScreen('screen-setup-acct'));
  await page.waitForTimeout(1000);

  // Step 2b: Set up your account -> Next
  await page.evaluate(() => window.moveCursorTo('#btn-setup-acct-next'));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.clickAt('#btn-setup-acct-next'));
  await page.waitForTimeout(350);
  await page.evaluate(() => window.showScreen('screen-qr'));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.highlightQr());
  await page.waitForTimeout(2600);

  await context.close();
  const webmPath = await video.path();
  return toMp4(webmPath, 'desktop-qr.mp4');
}

async function recordMobileScan(browser) {
  console.log('3/5 Recording mobile Microsoft Authenticator scan walkthrough (390×844)...');
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  const video = page.video();
  const url = pathToFileURL(path.join(ROOT, 'walkthroughs', 'ohlone-mfa', 'mobile.html')).href;

  await page.goto(url);
  await page.waitForTimeout(900);

  // Tap '+'
  await page.evaluate(() => window.tapElement('#btn-plus'));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.showMobile('m-type'));
  await page.waitForTimeout(900);

  // Tap 'Work or school account'
  await page.evaluate(() => window.tapElement('#btn-work-school'));
  await page.waitForTimeout(750);
  await page.evaluate(() => window.showMobile('m-qr-choice'));
  await page.waitForTimeout(900);

  // Tap 'Scan QR code'
  await page.evaluate(() => window.tapElement('#btn-scan-qr'));
  await page.waitForTimeout(750);
  await page.evaluate(() => window.showMobile('m-scanner'));
  await page.waitForTimeout(2300);

  // Account added — Ohlone College success check!
  await page.evaluate(() => window.showMobile('m-added'));
  await page.waitForTimeout(4200);

  await context.close();
  const webmPath = await video.path();
  return toMp4(webmPath, 'mobile-scan.mp4');
}

async function recordDesktopVerify(browser) {
  console.log('4/5 Recording desktop number-match verification & Success screen...');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: RAW_DIR, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  const video = page.video();
  const url = pathToFileURL(path.join(ROOT, 'walkthroughs', 'ohlone-mfa', 'desktop.html')).href;

  await page.goto(url);
  await page.evaluate(() => window.showScreen('screen-qr'));
  await page.waitForTimeout(700);

  // Click Next on QR screen
  await page.evaluate(() => window.moveCursorTo('#btn-qr-next'));
  await page.waitForTimeout(650);
  await page.evaluate(() => window.clickAt('#btn-qr-next'));
  await page.waitForTimeout(350);

  // Show Approve sign in request (13)
  await page.evaluate(() => window.showScreen('screen-approve'));
  await page.waitForTimeout(4000);

  // Transition to Success! -> click Done
  await page.evaluate(() => window.showScreen('screen-success'));
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.moveCursorTo('#btn-done'));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.clickAt('#btn-done'));
  await page.waitForTimeout(1800);

  await context.close();
  const webmPath = await video.path();
  return toMp4(webmPath, 'desktop-verify.mp4');
}

async function recordMobileVerify(browser) {
  console.log('5/5 Recording mobile 2-digit number match & approval...');
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: RAW_DIR, size: { width: 390, height: 844 } },
  });
  const page = await context.newPage();
  const video = page.video();
  const url = pathToFileURL(path.join(ROOT, 'walkthroughs', 'ohlone-mfa', 'mobile.html')).href;

  await page.goto(url);
  await page.evaluate(() => window.showMobile('m-added'));
  await page.waitForTimeout(1600);

  // Approval popup appears
  await page.evaluate(() => window.showMobile('m-approve'));
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.setCode('1'));
  await page.waitForTimeout(450);
  await page.evaluate(() => window.setCode('13'));
  await page.waitForTimeout(800);

  // Tap Yes
  await page.evaluate(() => window.tapElement('#btn-yes'));
  await page.waitForTimeout(700);
  await page.evaluate(() => window.showMobile('m-approved'));
  await page.waitForTimeout(3800);

  await context.close();
  const webmPath = await video.path();
  return toMp4(webmPath, 'mobile-verify.mp4');
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    await recordOhlonePortal(browser);
    await recordDesktopQr(browser);
    await recordMobileScan(browser);
    await recordDesktopVerify(browser);
    await recordMobileVerify(browser);
    console.log('\n✅ All 5 Playwright recordings captured and encoded to public/assets/recordings/');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('Recording failed:', err);
  process.exit(1);
});
