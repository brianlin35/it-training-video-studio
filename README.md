# IT Training Video Studio

An agentic **"AI Director" (Video-as-Code)** studio for creating accurate, repeatable, WCAG-accessible IT and cybersecurity training videos on the **Google Gemini stack**.

Instead of relying on a single generative video prompt (which is limited to short clips and hallucinates UI text or QR codes), an AI agent in **Google Antigravity** (or Claude) acts as a director, coordinating reusable scripts:

| Role | Tool | What It Handles |
| :--- | :--- | :--- |
| **Director / Orchestrator** | **Google Antigravity** *(or Claude)* | Reads official IT docs, writes storyboards, runs scripts, and inspects output frames |
| **Cinematic Background Clips** | **Gemini Omni (`gemini-omni-1.2-flash`)** | 10-second abstract intros, conceptual motion backgrounds, and visual transitions |
| **Studio Voiceover** | **Gemini TTS (`gemini-3.8-flash-tts`)** | Consistent, natural narration + exact timing manifest |
| **Live Web & UI Capture** | **Playwright** | Deterministic 1080p browser and mobile walkthrough recordings |
| **Editing, Graphics & Captions** | **Remotion + FFmpeg** | Branded titles, animated tables, logos, scannable QR codes, loudness normalization, and embedded `.vtt`/`.srt` captions |

---

## Quickstart (3 Steps)

### 1. Open Google Antigravity (or Claude) and Let the Agent Set It Up
Download [Google Antigravity](https://antigravity.google) *(sign in with a personal `@gmail.com` account for the Free or Google AI Pro individual tier)*—or open Claude Code / Claude Cowork—and prompt:
> *"Clone `https://github.com/brianlin35/it-training-video-studio.git` and set it up for me."*

The agent will clone the repo, run `npm run setup` and `npm run doctor`, and help install any missing prerequisites (**Node.js 20+**, **FFmpeg**, **Git**).

*(Or run manually:)*
```bash
git clone https://github.com/brianlin35/it-training-video-studio.git
cd it-training-video-studio
npm run setup
```

### 2. Add Your Gemini API Key to `.env`
1. Create a key at [Google AI Studio → API Keys](https://aistudio.google.com/apikey).
2. **Important for Gemini Omni video clips:** Enable **Pay-as-you-go billing** on that AI Studio project (`gemini-omni-1.2-flash` has `Free Tier limit: 0`). Setting a **\$5–\$10 budget alert** covers dozens of short training videos.
3. Paste your key into `.env`:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
4. Verify everything is green: `npm run doctor`

### 3. Prompt the Agent to Generate a Training Video
Open the folder in Antigravity and prompt naturally:
> *"Using our training video skill, create a 60-second awareness video based on `https://...` with matching college branding, a Gemini Omni intro, and a scannable QR code on the closing card."*

---

## How the Repository Is Organized
- **`GEMINI.md`** *(+ `CLAUDE.md`)* — Always-on rulebook: never fake UI text/logos/QR codes with Omni, WCAG caption requirements, auto-setup instructions.
- **`.agents/skills/create-training-video/SKILL.md`** — Step-by-step Director workflow loaded whenever creating or updating a video.
- **`examples/sample-storyboard.json`** — Reference JSON schema for storyboards.
- **`scripts/`** — Reusable automation blocks (Playwright capture, Gemini Omni Interactions API, Gemini 3.8 TTS + captions, scannable QR generator, `setup`/`doctor`).
- **`remotion/`** — Reusable React video components (`BrowserFrame`, `PhoneFrame`, `QrCodeBadge`, `CaptionsOverlay`, `StepHeader`) and example compositions.
- **`docs/sources/`** *(local / gitignored)* — Your local PDFs, links, and generated storyboards (stays private, never pushed to GitHub).
- **`public/brand/`** *(local / gitignored)* — Drop your local logos, mascots, and generated QR codes (`npm run qr`) here for reuse across videos.
- **`out/`** *(local / gitignored)* — Final 1080p `.mp4` videos (with embedded captions), `.vtt` subtitles, and `.txt` transcripts.
