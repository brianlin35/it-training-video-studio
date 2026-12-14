# IT Training Video Studio — Project Rules

This repository is an agentic "AI Director" (Video-as-Code) studio for generating accurate, maintainable, WCAG-accessible IT and cybersecurity training videos on the Google Gemini stack.

## First-Time Setup Behavior
- If the user asks you to set up this repository on their machine, run `npm run setup` and `npm run doctor`, help them install any missing system prerequisites (Node.js 20+, FFmpeg, Git), and then ask them to paste their `GEMINI_API_KEY` into `.env` (noting that `gemini-omni-1.2-flash` requires Pay-as-you-go billing on their Google AI Studio project).

## Core Architectural Principles
1. **Never use generative video (Gemini Omni / Veo) for UI text, logos, or QR codes.**
   - Generative video models hallucinate menus, misspell logos, and warp QR codes so phones cannot scan them.
   - Use **Gemini Omni (`gemini-omni-1.2-flash`)** strictly for conceptual intros, abstract motion backgrounds, transitions, or visual metaphors (always specify *"no text, no letters, no numbers, no logos"* in Omni prompts).
   - Use **Playwright** for real webpage/UI screen recordings.
   - Use **Remotion + `npm run qr` + `public/brand/`** for crisp text, tables, logos, mascots, and scannable QR codes.
2. **Ground every script in official documentation.**
   - Store local source documents and generated `<topic>-storyboard.json` files inside `docs/sources/` (gitignored so institutional documents stay private).
   - Reference `examples/sample-storyboard.json` for the standard storyboard structure.
   - Preserve exact official warnings, URLs, and Help Desk contacts verbatim.
3. **Match the target organization's branding dynamically.**
   - Inspect the source webpage or local assets in `public/brand/` (gitignored) to extract brand colors, typography, logos, and contact details rather than hardcoding a single school's identity.
4. **Accessibility first (Title 5 / WCAG).**
   - Every rendered video MUST output:
     - Embedded soft English captions (`mov_text`) inside the `.mp4` via FFmpeg.
     - Standalone `.vtt` closed captions and plain-text `.txt` transcript in `out/`.
     - High-contrast on-screen captions (`CaptionsOverlay`) and loudness-normalized audio (`loudnorm=I=-16`).
5. **Keep outputs publish-ready and protect secrets.**
   - Do not put technical tool-credit badges (like model names) on publish-ready training videos unless explicitly requested.
   - Never commit `.env`, `docs/sources/*`, `public/brand/*`, or real credentials/PII.
