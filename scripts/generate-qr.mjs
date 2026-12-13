import QRCode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const url = process.argv[2] || 'https://ets.fhda.edu/cybersecurity/04_data-use.html';
const outRel = process.argv[3] || 'public/brand/guide-qr.png';
const outPath = path.isAbsolute(outRel) ? outRel : path.join(ROOT, outRel);

fs.mkdirSync(path.dirname(outPath), { recursive: true });

await QRCode.toFile(outPath, url, {
  errorCorrectionLevel: 'H',
  margin: 2,
  width: 420,
  color: {
    dark: '#0F151A',
    light: '#FFFFFF',
  },
});

console.log(`✅ Generated scannable QR code for ${url}`);
console.log(`   Saved to: ${path.relative(ROOT, outPath)}`);
