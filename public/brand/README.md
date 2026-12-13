# Brand Assets Folder (`public/brand/`)

Drop official college logos, mascots (e.g., `fhda-logo.png`, `fhda-robot.png`), or generated QR codes here so Remotion can animate and composite them cleanly at full resolution without distortion.

### Generate a Scannable QR Code
```bash
npm run qr -- "https://ets.fhda.edu/cybersecurity/04_data-use.html" public/brand/fhda-guide-qr.png
```

Then ask Antigravity:
> *"Add `public/brand/fhda-logo.png` to the top-right header and display `public/brand/fhda-guide-qr.png` using `QrCodeBadge` on the closing card, then re-render."*
