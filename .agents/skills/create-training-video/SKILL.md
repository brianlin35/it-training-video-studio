---
name: create-training-video
description: End-to-end Director workflow for creating an accurate, accessible IT training video from official documentation using Gemini Omni, Gemini TTS, Playwright screen recording, Remotion, and FFmpeg.
---

# Create IT Training Video (Director Workflow)

Follow this procedure whenever asked to produce a new IT user training video.

## Step 1: Gather & Verify Official Source Material
1. Locate the official IT documentation (webpage, PDF, or internal runbook) and save a copy or reference in `docs/sources/`.
2. Extract:
   - Prerequisites and exact URLs.
   - Exact UI button labels and step order.
   - Common failure modes / warnings (e.g., push notifications required, wrong label warnings).
   - IT Help Desk contact information.

## Step 2: Author the Storyboard (`docs/sources/<topic>-storyboard.json`)
Create a structured JSON storyboard with 4–7 concise scenes (target 45–90 seconds total):
- **Scene 1 (Intro Hook — Gemini Omni):** 5–8 seconds. Conceptual visual hook explaining *why* the tool matters. Never put dense UI text in the Omni prompt.
- **Middle Scenes (UI Walkthrough — Playwright):** Record real public pages where accessible, and either a test-account session or an interactive HTML walkthrough in `walkthroughs/<topic>/` for authenticated/mobile flows.
- **Final Scene (IT Support Outro — Remotion):** Clear summary + IT Service Desk URL, email, and phone number.

## Step 3: Record Browser & Mobile Walkthroughs (Playwright)
Run `npm run record` (or a topic-specific Playwright script) to capture deterministic 1080p desktop clips and `390x844` mobile clips into `public/assets/recordings/`, converted to CFR H.264 `.mp4` via FFmpeg.

## Step 4: Generate AI Media (Gemini API)
Ensure `GEMINI_API_KEY` is configured in `.env`.
1. Run `npm run omni` to generate the conceptual intro clip (`public/assets/omni-intro.mp4`) via Gemini Omni / Veo.
2. Run `npm run tts` to generate scene-by-scene narration audio via Gemini TTS, measure exact durations via `ffprobe`, and emit:
   - `public/captions/timing-manifest.json`
   - `public/captions/<topic>.vtt` and `.srt`
   - `out/<topic>-transcript.txt`

## Step 5: Compose & Render (Remotion + FFmpeg)
1. Update or add the Remotion composition under `remotion/compositions/`.
2. Run `npm run build:video` to render the 1080p video via Remotion and run FFmpeg post-processing (loudness normalization + embedded `.vtt` subtitle stream).
3. Visually inspect rendered frames and verify audio/caption sync before delivering.
