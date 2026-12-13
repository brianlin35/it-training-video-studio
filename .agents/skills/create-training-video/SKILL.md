---
name: create-training-video
description: End-to-end AI Director workflow for creating an accurate, accessible IT or cybersecurity training video from official documentation using Gemini Omni, Gemini TTS, Playwright, Remotion, and FFmpeg.
---

# Create Training Video (Director Workflow)

Follow this step-by-step runbook whenever asked to create or update a training video.

## Step 1: Verify Environment & Gather Source Truth
1. If running on a new machine, run `npm run doctor` to confirm Node 20+, FFmpeg, Playwright, Remotion, and `GEMINI_API_KEY`.
2. Inspect the official webpage, PDF, or runbook and record the exact URL, key rules/steps, warnings, brand colors, and Help Desk contacts.
3. Save source material and the storyboard JSON inside `docs/sources/<topic>-storyboard.json`.

## Step 2: Plan the Storyboard (`docs/sources/<topic>-storyboard.json`)
Structure 5–7 concise scenes (target 60–120 seconds total):
- **Conceptual / Intro / Emphasis scenes:** Plan 1–3 bespoke **Gemini Omni (`gemini-omni-1.2-flash`)** 10-second clips. Always end Omni prompts with *"no text, no letters, no numbers, no logos"*.
- **Webpage / UI Walkthrough scenes:** Plan deterministic **Playwright** captures (use a real desktop `userAgent` header and verify HTTP 200 so campus WAFs don't return 403).
- **Closing card:** Include official URLs, Help Desk phone/email, and optionally a scannable QR code generated with `npm run qr -- "<url>" public/brand/<name>-qr.png`.

## Step 3: Capture Webpages & Generate Media
1. **Playwright capture:** Record at `1280×720` (or `390×844` for mobile), then normalize to CFR 30fps H.264 `.mp4` (`yuv420p`) via FFmpeg.
2. **Gemini Omni clips:** Call `gemini-omni-1.2-flash` through the **Gemini Interactions API** (`POST /v1beta/interactions` with `background: true` and `response_modalities: ["video"]`), poll until `completed`, and normalize to 1920×1080 30fps silent `.mp4`.
3. **Gemini TTS narration & captions:** Call `gemini-3.8-flash-tts` (`Kore` voice) via `@google/genai` `generateContent` with `responseModalities: ["AUDIO"]`.
   - **Important:** Pass ONLY the spoken narration string in `parts: [{ text }]` (do NOT prepend a style instruction sentence, or the TTS model will speak it aloud).
   - Clean spoken pronunciation aids (e.g., `"e t s dot f h d a dot e d u"`) back into proper URLs (`ets.fhda.edu`) for `.vtt`, `.srt`, on-screen captions, and `.txt` transcripts.
   - Measure exact audio durations with `ffprobe` and emit a timing manifest JSON so Remotion stays frame-synced.

## Step 4: Compose in Remotion
- Reuse existing components under `remotion/components/` (`BrowserFrame`, `PhoneFrame`, `QrCodeBadge`, `CaptionsOverlay`, `StepHeader`).
- **Layout rule:** Always wrap background `<OffthreadVideo>` elements inside `<AbsoluteFill>` so they never push foreground headers or cards off-screen, and set `position: 'relative', zIndex: 15` on foreground containers.
- Match `<OffthreadVideo playbackRate={...}>` when stretching a 10s ambient Omni clip smoothly across a 12–15s scene.

## Step 5: Render, FFmpeg Post-Process & Visual QA
1. Render 1080p H.264 via Remotion (`--codec=h264 --crf=18`).
2. Run FFmpeg to apply loudness normalization (`loudnorm=I=-16:TP=-1.5:LRA=11`) and embed the `.srt` track as `mov_text` (`English Captions`), plus copy the `.vtt` file into `out/`.
3. **Mandatory Visual QA:** Extract 1 PNG keyframe per scene with FFmpeg and inspect every frame to confirm zero clipping, zero blank transitions, clean URL wrapping, and legible captions before delivering.
