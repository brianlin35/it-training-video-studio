# IT Training Video Studio

An agentic **"Video-as-Code"** pipeline for producing accurate, maintainable, WCAG-accessible IT user training videos on the Google Gemini stack.

Built as a proof-of-concept for **Ohlone College IT Services**, grounded directly in Ohlone's published MFA guide:
- **Official PDF:** [mfa_setup_01-2025.pdf](https://www.ohlone.edu/sites/default/files/groups/IT_Services_/documents/mfa_setup_01-2025.pdf) (local copy in `docs/sources/mfa_setup_01-2025.pdf`)
- **Portal Page:** https://www.ohlone.edu/it/students#multifactor-authentication-instructions

## Why Not Gemini Omni Alone?
- **Gemini Omni** generates 3–15s clips (great for conceptual intros, transitions, and avatars), but generative video models hallucinate UI labels, buttons, and URLs.
- This pipeline pairs **Gemini Omni** (intro visuals) and **Gemini TTS** (narration) with **Playwright** (deterministic 1080p browser & mobile walkthrough captures), **Remotion** (branded titles, phone bezel, callouts, captions), and **FFmpeg** (audio loudness normalization + embedded `.vtt` subtitles).

## Quickstart

### 1. Install dependencies
```bash
npm install
npx playwright install chromium
```

### 2. Connect your Gemini API key
Copy `.env.example` to `.env` and paste your key from [Google AI Studio](https://aistudio.google.com/apikey):
```bash
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=...
```

### 3. Build the complete training video (automated end-to-end)
```bash
npm run build:video
```
This runs:
1. `npm run record` — Playwright captures Ohlone's real IT portal + deterministic desktop & mobile MFA walkthrough clips.
2. `npm run omni` — Gemini API (`gemini-omni-1.2-flash` / Veo fallback) generates the conceptual intro clip.
3. `npm run tts` — Gemini TTS (`gemini-3.8-flash-tts` / fallback) generates per-scene narration, timing manifest, `.vtt`/`.srt` captions, and transcript.
4. `npm run render` — Remotion renders the 1080p composition.
5. **FFmpeg post-processing** — normalizes audio loudness and embeds soft captions into `out/ohlone-mfa-training-demo.mp4`.

> **Testing without an API key:** Run `npm run build:video:fallback` to test the full Playwright + Remotion + FFmpeg pipeline using an animated intro fallback and macOS `say` voiceover until `GEMINI_API_KEY` is added.

### 4. Interactive visual preview
```bash
npm run studio
```

## Notes on Recording Mobile Apps (iPhone / Android)
- **Why this demo uses Playwright mobile viewport (`390x844`) + Remotion PhoneFrame:** Xcode's iOS Simulator does not include the App Store (so Microsoft Authenticator cannot be installed on Simulator) and has no real camera for QR scanning. Rendering an interactive mobile walkthrough via Playwright inside a realistic iPhone bezel is 100% automated, crisp, reproducible, and exposes zero personal credentials.
- **Production option for IT teams:** If IT wants genuine hardware footage of Microsoft Authenticator, plug a dedicated test iPhone into a Mac over USB and capture via QuickTime / `ffmpeg -f avfoundation`, or use an Android Emulator with Play Store + virtual camera. Drop the `.mp4` into `public/assets/recordings/` and Remotion composites it identically.

## Reusable Antigravity Setup
- `GEMINI.md` defines project rules (Ohlone branding, WCAG captions, no faked UI via Omni).
- `.agents/skills/create-training-video/SKILL.md` encodes the full Director workflow so you can prompt Antigravity to generate new IT training videos from any public or internal IT guide.
