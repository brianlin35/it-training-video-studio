# IT Training Video Studio — Project Rules

This repository is an agentic **"AI Director" (Video-as-Code)** studio for creating engaging, cinematic, WCAG-accessible IT and cybersecurity training videos on the Google Gemini stack.

## First-Time Setup Behavior
- If the user asks you to set up this repository on their machine, run `npm run setup` and `npm run doctor`, help them install any missing system prerequisites (Node.js 20+, FFmpeg, Git), and then ask them to paste their `GEMINI_API_KEY` into `.env` (noting that `gemini-omni-1.2-flash` requires Pay-as-you-go billing on their Google AI Studio project).

## Core Creative & Architectural Principles

### 1. Default to Cinematic Live-Action Storytelling — NOT PowerPoint Slides!
Pick the right visual mode for the topic before writing a single line of code:
- **Mode A — Story-First Awareness Mode (DEFAULT for cybersecurity, data privacy, policies, phishing, campus culture):**
  - Use **Gemini Omni (`gemini-omni-1.2-flash`)** to generate **4–6 live-action / acted human scenario clips** (real students, faculty, and staff acting out relatable situations in realistic sunlit offices, cafés, and campus libraries — NOT abstract glowing neon waves!).
  - **Anti-PowerPoint Rule:** Do NOT build slide-deck header bars, 3-column bullet walls, or giant glass text cards covering the footage. Keep **75–85% of the frame unobstructed live-action video**, using only sleek broadcast overlays (`CinemaLowerThird`, `StoryBeatCallout`, `CinemaHudBar` in `remotion/components/CinemaOverlays.tsx`).
  - Use a shared `visualStyleBible` across all Omni prompts so every clip feels shot by the same film crew.
  - Keep subtle natural ambient sound from Omni clips (`--keep-ambient`) ducked gently beneath narration when it adds realism.
- **Mode B — UI Walkthrough Mode (ONLY for step-by-step software click-throughs like MFA setup, Canvas, MyPortal):**
  - Use **Playwright** screen recordings (`desktop` / `mobile`) for every exact click, paired with 1–2 Gemini Omni human hook/transition clips.

### 2. Never Ask Generative Video to Render Text, UI Menus, Logos, or QR Codes
- Generative video models hallucinate UI labels, misspell logos, and break QR codes.
- Always end every Gemini Omni prompt with: *"No on-screen text, no letters, no numbers, no logos."*
- Keep crisp titles, lower-thirds, college logos (`public/brand/`), and scannable QR codes (`npm run qr` + `QrCodeBadge`) strictly in **Remotion**.

### 3. Reuse the Generic Pipeline Before Writing Boilerplate
- Prefer the generic data-driven pipeline (`scripts/build-story.mjs` + `scripts/generate-story-media.mjs` + `CinematicStory` composition) over copy-pasting per-video media scripts.
- Only create a custom Remotion composition when a video requires bespoke interactive UI widgets (like an MFA desktop/phone walkthrough or an animated policy matrix).

### 4. Ground Every Script in Official Source Truth & Accessibility (Title 5 / WCAG)
- Store local source documents and generated `<topic>-storyboard.json` files inside `docs/sources/` (gitignored).
- Match the target organization's brand colors and typography dynamically from their website or `public/brand/` assets.
- Every final video MUST include:
  - Loudness-normalized audio (`loudnorm=I=-16:TP=-1.5:LRA=11`)
  - Embedded soft English captions (`mov_text`) in the `.mp4`
  - Standalone `.vtt` closed captions and `.txt` transcript in `out/`
  - High-contrast on-screen captions (`CaptionsOverlay`)
- Keep outputs publish-ready (no model-name credit pills on finished videos unless requested) and never commit `.env`, `docs/sources/*`, `public/brand/*`, or PII.
