# IT Training Video Studio — Project Rules

This repository is an agentic "Video-as-Code" studio for generating accurate, accessible IT training videos (starting with Ohlone College IT Services).

## Core Architectural Principles
1. **Never use generative video (Gemini Omni / Veo) to fake software UI.**
   - Generative video models hallucinate menus, buttons, and text.
   - Use **Gemini Omni** strictly for conceptual intros, transitions, B-roll, or presenter/avatar moments.
   - Use **Playwright** screen recordings for every step-by-step IT portal or app walkthrough.
2. **Ground every script in official documentation.**
   - Always cite and store the source IT document or URL in `docs/sources/`.
   - Preserve critical troubleshooting details verbatim (for example, Ohlone's warning to enable push notifications and verify the label reads **"Ohlone College"** rather than **"Microsoft Entra ID"**).
3. **Accessibility first (California Community Colleges Title 5 / WCAG).**
   - Every rendered training video MUST include:
     - Synchronized WebVTT (`.vtt`) and SubRip (`.srt`) caption files.
     - High-contrast on-screen captions and clear step indicators.
     - A plain-text transcript (`.txt`) in `out/`.
4. **Protect credentials and PII.**
   - Never record real student/employee passwords, personal emails, or live MFA secrets.
   - Use public portals for live navigation and faithful interactive sandbox HTML flows (or dedicated IT test accounts) for authenticated screens.

## Ohlone College Visual Identity
- **Primary Green:** `#1E6B38` (deep forest green) / `#4A8C3F` (Ohlone accent green)
- **Gold Accent:** `#F2C94C`
- **Dark Slate / Navy:** `#142636` / `#0F1C28`
- **IT Support Contact (include on outro):** `www.ohlone.edu/it` | `itservicedesk@ohlone.edu` | `(510) 659-7333`
