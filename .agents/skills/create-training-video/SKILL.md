---
name: create-training-video
description: End-to-end AI Director workflow (v2 Story-First) for creating cinematic, engaging, WCAG-accessible IT and cybersecurity training videos using Gemini Omni live-action scenes, Gemini 3.8 TTS, Playwright, Remotion, and FFmpeg.
---

# Create Training Video — Director Workflow (v2: Cinematic Story-First)

Follow this workflow whenever asked to produce or iterate on a training video.

---

## Step 1: Verify Environment & Choose Video Mode
1. On a new machine, run `npm run doctor` to verify Node 20+, FFmpeg, Playwright, Remotion, and `GEMINI_API_KEY`.
2. Inspect the source webpage, PDF, or runbook to capture exact rules, warnings, URLs, Help Desk contacts, and organizational brand colors (`primary`, `secondary`, `accent`).
3. **Choose the right mode:**
   - **Story-First Mode (DEFAULT for awareness, phishing, privacy, policies, safety):** 75–85% full-bleed **live-action Gemini Omni human scenario clips** + minimal broadcast lower-thirds (`CinematicStory` + `CinemaOverlays`). Include at most **1 brief (6–8s) live Playwright webpage capture** showing where to go for help.
   - **UI Walkthrough Mode (ONLY for software click-throughs like MFA setup, password reset, Canvas):** Playwright screen captures for UI steps + 1–2 Gemini Omni human hook/context clips.

---

## Step 2: Write a Cinematic Shot List & Storyboard (`docs/sources/<topic>-storyboard.json`)
Think like a **film director**, NOT a slide-deck designer! Reference `examples/sample-storyboard.json`.

### Write a Unified `visualStyleBible`
Define one consistent look applied across every Gemini Omni clip so the video feels like one cohesive shoot:
> Example: *"Warm California community college documentary cinematography, bright natural daylight, 35mm lens, shallow depth of field, realistic diverse students and faculty, subtle natural camera motion, grounded everyday campus environments."*

### Write Acted Human Scenario Prompts (NOT Abstract Glowing Wallpaper!)
Every awareness scene should show **real people acting out the concept** with clear body language, emotion, and setting:

| ❌ Avoid (PowerPoint Wallpaper) | ✅ Do Instead (Cinematic Human Storytelling) |
| :--- | :--- |
| *"Abstract glowing teal neon light waves over a dark slate backdrop"* | *"A college student sitting at a sunlit campus café table looks down at their smartphone, frowns in suspicion at an urgent message, pauses thoughtfully, then locks the phone and sets it face down, natural daylight, 35mm shallow depth of field, slow push-in"* |
| *"Minimalist dark radar grid with crimson alert pulses"* | *"A college professor in a bright modern office leans closer to their laptop screen with a skeptical expression, hovers their hand off the mouse without clicking, then reaches for their office phone to verify with a colleague, warm natural window light, gentle dolly shot"* |
| *"Floating 3D glowing USB icon on a dark background"* | *"A student walking past a sunny college library desk notices an unlabeled silver USB flash drive lying beside a notebook, pauses, shakes their head with a knowing look, and walks away without touching it, handheld documentary tracking shot"* |

- Plan **4–6 distinct 10-second Gemini Omni clips** (one per story beat) so the visuals stay fresh and engaging every 8–15 seconds.
- **Never** ask Omni to render readable text, emails, URLs, logos, or QR codes (`generate-story-media.mjs` automatically appends *"No on-screen text, no letters, no numbers, no logos."*).
- Keep narration tight and conversational (target **60–95 seconds total**, ~150–230 words total).

---

## Step 3: Optional Live Webpage Capture (Playwright)
Only capture real webpages when the viewer needs to see an actual portal or form:
- Use a real macOS Chrome `userAgent` header and verify HTTP 200 (so campus WAFs don't return 403).
- Encode to CFR 30fps H.264 `.mp4` (`yuv420p`) inside `public/assets/<topic>/portal.mp4`.
- Reference it in the storyboard scene via `"sceneKind": "live-page"` and `"portalVideoFile": "assets/<topic>/portal.mp4"`.

---

## Step 4: Generate Media & Render via the Reusable CLI
Run the generic Director pipeline (no need to copy-paste new media/build scripts per video!):

```bash
# Full end-to-end build (generates all Omni clips in parallel + Gemini 3.8 TTS + QR code + 1080p render + FFmpeg captions)
npm run build:story -- --storyboard docs/sources/<topic>-storyboard.json --keep-ambient

# Fast iteration on lower-thirds, callouts, or pacing without regenerating Omni clips or TTS:
npm run build:story -- --storyboard docs/sources/<topic>-storyboard.json --reuse-omni --reuse-tts
```

**Important Gemini API details handled automatically by `scripts/generate-story-media.mjs`:**
- **Gemini Omni (`gemini-omni-1.2-flash`)** runs through the **Gemini Interactions API** (`POST /v1beta/interactions` with `background: true` and `response_modalities: ["video"]`), generating all clips in parallel.
- **`--keep-ambient`** extracts Omni's native ambient audio track so `CinemaBackdrop` mixes subtle natural room/campus ambiance (`volume={0.14}`) underneath the crisp voiceover.
- **Gemini TTS (`gemini-3.8-flash-tts`, `Kore` voice)** receives ONLY the clean narration string (never prepend style instructions, or the model speaks them aloud).

---

## Step 5: Customizing Visuals (Keep It Broadcast, Never PowerPoint!)
- Use `CinematicStory` directly for fast Story-First videos, OR compose custom scenes using `remotion/components/CinemaOverlays.tsx`:
  - `CinemaBackdrop` (full-bleed video, light bottom feather only — never bury actors under dark opaque boxes!)
  - `CinemaLowerThird` (compact documentary title tag above captions — max 15% of screen)
  - `StoryBeatCallout` (brief corner micro-chip like `⚠ Pause Before Clicking` or `✕ Deny Unexpected Duo Prompts`)
  - `CinemaHudBar` (4px top progress bar + tiny corner org/logo badge)
  - `QrCodeBadge` (real phone-scannable QR code on the closing card)
- **Layout rule:** Always wrap `<OffthreadVideo>` inside `<AbsoluteFill>` so it never pushes foreground elements off-screen.

---

## Step 6: Mandatory Visual & Audio QA Before Delivering
1. Extract **1 PNG keyframe per scene** from `out/<topic>.mp4` using FFmpeg and visually inspect every frame:
   - Are the human actors / live-action scenes bright, natural, and unobstructed (not buried behind big boxes or dark scrims)?
   - Are there zero garbled AI letters/text inside the Omni footage? *(If an Omni clip rendered garbled text or looked awkward, tighten that clip's prompt and regenerate ONLY that clip!)*
   - Are lower-thirds, callouts, captions, and the closing QR card cleanly aligned with zero overlap?
2. Confirm `out/<topic>.mp4` has H.264 video, loudness-normalized AAC audio, and embedded `mov_text` English captions, alongside `out/<topic>.vtt` and `out/<topic>-transcript.txt`.
