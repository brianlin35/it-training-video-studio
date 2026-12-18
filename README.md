# IT Training Video Studio

An agentic **"AI Director" (Video-as-Code)** studio for creating engaging, cinematic, WCAG-accessible IT and cybersecurity training videos on the **Google Gemini stack**.

Instead of relying on either a single 10-second AI clip (which hallucinates UI text and QR codes) or a dry PowerPoint-style slide deck, an AI agent in **Google Antigravity** (or Claude) acts as a film director, combining:

| Role | Tool | What It Handles |
| :--- | :--- | :--- |
| **Director / Orchestrator** | **Google Antigravity** *(or Claude)* | Reads official docs, writes a cinematic shot list & visual style bible, runs scripts, and visually QAs every scene |
| **Live-Action & Conceptual Scenes** | **Gemini Omni (`gemini-omni-1.2-flash`)** | 10-second acted human scenario clips (students, faculty, staff in real campus settings) + subtle native ambient audio |
| **Studio Voiceover** | **Gemini TTS (`gemini-3.8-flash-tts`)** | Consistent, warm narration + exact timing manifest |
| **Live Web & UI Capture** | **Playwright** | Deterministic 1080p browser/mobile recordings whenever exact portals or clicks must be shown |
| **Broadcast Overlays & Captions** | **Remotion + FFmpeg** | Minimal documentary lower-thirds, micro-callouts, logos, scannable QR codes, loudness normalization, and embedded `.vtt`/`.srt` captions |

### Two Built-In Video Modes
1. **Cinematic Story-First Mode *(Default for awareness, phishing, privacy, policies)*:** 75–85% full-bleed live-action Gemini Omni human scenes + sleek broadcast lower-thirds (`CinematicStory` + `CinemaOverlays`)—no PowerPoint header bars or bullet walls.
2. **UI Walkthrough Mode *(For step-by-step software tutorials like MFA, Canvas, MyPortal)*:** Playwright desktop/mobile screen captures paired with Gemini Omni human hooks and synced step callouts.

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
2. **Important for Gemini Omni video clips:** Enable **Pay-as-you-go billing** on that AI Studio project (`gemini-omni-1.2-flash` has `Free Tier limit: 0`). A **\$5–\$10 budget alert** covers dozens of short training videos.
3. Paste your key into `.env`:
   ```env
   GEMINI_API_KEY=your_key_here
   ```
4. Verify everything is green: `npm run doctor`

### 3. Build a Cinematic Training Video
Open this folder in Antigravity and prompt naturally:
> *"Using our `create-training-video` skill, create a 75-second story-first awareness video based on `https://...` with realistic acted campus scenes in Gemini Omni, minimal broadcast lower-thirds, and a scannable QR code on the outro."*

Or run the reusable CLI directly against any storyboard JSON:
```bash
# Full build (parallel Gemini Omni clips + Gemini 3.8 TTS + 1080p render + FFmpeg captions)
npm run build:story -- --storyboard docs/sources/my-topic-storyboard.json --keep-ambient

# Fast iteration on overlays/timing (reuses existing Omni clips & TTS)
npm run build:story -- --storyboard docs/sources/my-topic-storyboard.json --reuse-omni --reuse-tts
```

---

## Repository Structure
- **`GEMINI.md`** *(+ `CLAUDE.md`)* — Always-on rulebook: story-first cinematic standards, anti-PowerPoint rules, WCAG captions, auto-setup behavior.
- **`.agents/skills/create-training-video/SKILL.md`** — Step-by-step Director v2 runbook with live-action Omni prompt patterns and visual QA checklist.
- **`examples/sample-storyboard.json`** — Reference v2 story-first storyboard JSON schema (with `visualStyleBible` and acted campus scenes).
- **`scripts/generate-story-media.mjs` + `scripts/build-story.mjs`** — Generic reusable CLI engine for any new storyboard (parallel Omni clips + ambient audio extraction + Gemini 3.8 TTS + QR code + 1080p render + FFmpeg loudness & captions).
- **`remotion/components/CinemaOverlays.tsx` + `remotion/compositions/CinematicStory.tsx`** — Reusable broadcast-style components (`CinemaBackdrop`, `CinemaLowerThird`, `StoryBeatCallout`, `CinemaHudBar`, `QrCodeBadge`, `CaptionsOverlay`).
- **`docs/sources/`** *(local / gitignored)* — Your local PDFs, links, and generated storyboards (stays private).
- **`public/brand/`** *(local / gitignored)* — Drop your local logos, mascots, and generated QR codes (`npm run qr`) here.
- **`out/`** *(local / gitignored)* — Final 1080p `.mp4` videos (with embedded captions), `.vtt` subtitles, and `.txt` transcripts.
