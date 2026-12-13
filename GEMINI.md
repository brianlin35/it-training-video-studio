# IT Training Video Studio — Project Rules

This repository is an agentic "AI Director" (Video-as-Code) studio for generating accurate, maintainable, WCAG-accessible IT and cybersecurity training videos for California Community Colleges.

## Core Architectural Principles
1. **Never use generative video (Gemini Omni / Veo) for UI text, logos, or QR codes.**
   - Generative video models hallucinate menus, misspell logos, and warp QR codes so phones cannot scan them.
   - Use **Gemini Omni (`gemini-omni-1.2-flash`)** strictly for conceptual intros, abstract motion backgrounds, transitions, or visual metaphors (always specify *"no text, no letters, no numbers, no logos"* in Omni prompts).
   - Use **Playwright** for real webpage/UI screen recordings.
   - Use **Remotion + `npm run qr` + `public/brand/`** for crisp text, tables, college logos, mascots, and scannable QR codes.
2. **Ground every script in official documentation.**
   - Store the source document or URL and the storyboard JSON inside `docs/sources/`.
   - Preserve exact official warnings, URLs, and Help Desk contacts verbatim.
3. **Accessibility first (California Community Colleges Title 5 / WCAG).**
   - Every rendered video MUST output:
     - Embedded soft English captions (`mov_text`) inside the `.mp4` via FFmpeg.
     - Standalone `.vtt` closed captions and plain-text `.txt` transcript in `out/`.
     - High-contrast on-screen captions (`CaptionsOverlay`) and loudness-normalized audio (`loudnorm=I=-16`).
4. **Keep outputs publish-ready and protect secrets.**
   - Do not put technical tool-credit badges (like model names) on publish-ready campus training videos unless explicitly requested for an internal demo.
   - Never commit `.env` or real credentials/PII.

## Brand Palettes
### Foothill–De Anza Community College District (FHDA / ETS)
- **FHDA Red:** `#A6192E` (Dark `#76232F`)
- **ETS Shoreline Teal:** `#417571` (Dark `#3B5954`, Light `#A0D1CA`)
- **FHDA Gold:** `#FFC600`
- **ETS Cybersecurity Help Desk:** `(408) 864-8324` (Mon–Fri, 7:30 a.m.–4:30 p.m.) | `ets.fhda.edu/cybersecurity/`

### Ohlone College IT Services
- **Ohlone Green:** `#1E6B38` (Dark `#144D29`, Accent `#4A8C3F`)
- **Ohlone Gold:** `#F2C94C`
- **Dark Slate:** `#0D1924` / `#152736`
- **IT Service Desk:** `www.ohlone.edu/it` | `itservicedesk@ohlone.edu` | `(510) 659-7333`
