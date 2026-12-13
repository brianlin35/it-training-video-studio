# IT Training Video Studio

An agentic **"AI Director" (Video-as-Code)** studio for creating accurate, repeatable, WCAG-accessible college IT and cybersecurity training videos on the **Google Gemini stack**.

Instead of relying on a single generative video prompt (which is limited to short clips and hallucinates UI text or QR codes), an AI agent in **Google Antigravity** acts as a director, coordinating reusable scripts:

| Role | Tool | What It Handles |
| :--- | :--- | :--- |
| **Director / Orchestrator** | **Google Antigravity** *(or Claude)* | Reads official IT docs, writes storyboards, runs scripts, and inspects output frames |
| **Cinematic Background Clips** | **Gemini Omni (`gemini-omni-1.2-flash`)** | 10-second abstract intros, conceptual motion backgrounds, and visual transitions |
| **Studio Voiceover** | **Gemini TTS (`gemini-3.8-flash-tts`)** | Consistent, natural narration + exact timing manifest |
| **Live Web & UI Capture** | **Playwright** | Deterministic 1080p browser and mobile walkthrough recordings |
| **Editing, Graphics & Captions** | **Remotion + FFmpeg** | Branded titles, animated tables, logos, scannable QR codes, loudness normalization, and embedded `.vtt`/`.srt` captions |

---

## Included Training Videos
1. **FHDA AI Data Privacy Awareness** (`npm run build:fhda`)
   - Grounded in Foothill–De Anza ETS's [*Safely Using Data with AI*](https://ets.fhda.edu/cybersecurity/04_data-use.html) traffic-light guide.
   - Combines 3 Gemini Omni clips, animated Traffic-Light Matrix, live Playwright capture of `ets.fhda.edu`, and Gemini 3.8 TTS narration.
2. **Ohlone College Microsoft MFA Setup** (`npm run build:ohlone`)
   - Grounded in Ohlone College's published [O365 MFA Setup PDF](https://www.ohlone.edu/sites/default/files/groups/IT_Services_/documents/mfa_setup_01-2025.pdf).
   - Combines a Gemini Omni intro, live Playwright capture of `ohlone.edu/it/students`, and a synced desktop + mobile Authenticator walkthrough.

---

## First-Time Setup (~5 Minutes)

### 1. Prerequisites
Install these three standard tools if you don't already have them:
- **Node.js 20+** — Mac: `brew install node@20` | Windows: `winget install OpenJS.NodeJS.LTS`
- **FFmpeg** — Mac: `brew install ffmpeg` | Windows: `winget install Gyan.FFmpeg`
- **Git** — Mac: `xcode-select --install` | Windows: `winget install Git.Git`
- **Google Antigravity** — Download from [antigravity.google](https://antigravity.google) *(Tip: sign in with a **personal `@gmail.com` account** for the Free or Google AI Pro individual tier; standard school Workspace accounts often require enterprise Cloud setup).*

### 2. Clone & Run Setup
```bash
git clone https://github.com/brianlin35/it-training-video-studio.git
cd it-training-video-studio
npm run setup
```
`npm run setup` installs packages, downloads Playwright Chromium and Remotion's local renderer, creates `.env`, and runs `npm run doctor` to verify your machine.

### 3. Add Your Gemini API Key
1. Go to [Google AI Studio → API Keys](https://aistudio.google.com/apikey) and create a key.
2. **Important for Gemini Omni video clips:** Click **Set up billing** on that AI Studio project (Pay-as-you-go). Free Tier supports Gemini TTS (up to 10 requests/day), while `gemini-omni-1.2-flash` requires billing (`Free Tier limit: 0`). A **\$5–\$10 budget alert** covers dozens of short training videos.
3. Paste your key into `.env`:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
4. Verify everything is green:
   ```bash
   npm run doctor
   ```

### 4. Generate a Video
```bash
# Build the FHDA AI Data Privacy awareness video (full end-to-end)
npm run build:fhda

# Fast re-render after editing layout/script (reuses existing Omni clips & web capture)
npm run build:fhda:fast

# Build the Ohlone College Microsoft MFA walkthrough video
npm run build:ohlone

# Open Remotion's interactive visual timeline preview in your browser
npm run studio
```
Finished videos, `.vtt` closed captions, and `.txt` transcripts are written to `out/`.

---

## How the Repository Is Organized
- **`GEMINI.md`** *(+ `CLAUDE.md`)* — High-level rules: brand colors, WCAG captions, never fake UI text or QR codes with generative video.
- **`.agents/skills/create-training-video/SKILL.md`** — The Director's step-by-step recipe for producing a new video from any IT doc or URL.
- **`docs/sources/`** — Saved source documents (PDFs/URLs) and scene-by-scene JSON storyboards so every video is traceable and easy to tweak.
- **`scripts/`** — Tested, reusable automation scripts (`record-*.mjs`, `generate-*.mjs`, `build-*.mjs`, `generate-qr.mjs`, `doctor.mjs`, `setup.mjs`).
- **`remotion/`** — Reusable React video components (`BrowserFrame`, `PhoneFrame`, `QrCodeBadge`, `CaptionsOverlay`, branded compositions).
- **`public/brand/`** — Drop college logos, mascots (e.g., FHDA logo / FHDA Robot), or generated QR codes (`npm run qr`) here.
- **`out/`** — Final `.mp4`, `.vtt`, and `.txt` deliverables (gitignored).

---

## Creating a Brand-New Training Video
Open this folder as your project in **Google Antigravity** and prompt naturally:
> *"Using our training video skill, create a 60-second training video based on `https://...` with FHDA ETS branding, a Gemini Omni intro, and a scannable QR code on the closing card."*
