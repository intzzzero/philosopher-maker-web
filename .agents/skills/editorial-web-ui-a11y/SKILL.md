---
name: editorial-web-ui-a11y
description: >-
  Guides building the outer PHILOSOZZY editorial sheet UI, Astro + React island
  integration, design tokens (Paper/Ink/Jazz Blue, square radius: 0, RIDIBatang
  + Pretendard Variable), quiet common-ending presentation, Web Share API &
  fallbacks, WCAG AA accessibility, and Cloudflare Workers Static Assets
  deployment for Philosopher Maker (Web Edition). Use whenever editing
  src/styles/, src/components/, src/pages/, or deployment config.
---

# `PHILOSOZZY` Editorial Web UI, Sharing & Accessibility

## Authoritative References
- Visual & tech architecture: `docs/plan/PLAN_v2.md` (§7, §8, §9)
- Global invariants: `AGENTS.md` (§2.2, §2.6, §2.8, §2.9)
- Sibling design system (read-only): `/Users/intzzzero/Dev/MyApps/philosozzy/docs/visual-identity.md` & `src/styles/tokens.css`

---

## 1. Dual-Layer Frame: Pixel Diorama Inside Editorial Sheet

Keep a clear visual contract between the two layers:
- **Inner Diorama Window**: Holds the rich low-saturation pixel art, continuous day/night cycle, and seasonal color shifts.
- **Outer Editorial Sheet**: Stays calm, legible, and unmistakably **`PHILOSOZZY`**:
  - **Tokens (`src/styles/tokens.css`)**:
    - Light: `--color-bg: #F5F5F2`, `--color-text: #111111`, `--color-muted: #6F6F6F`, `--color-border: #D8D8D3`, `--color-border-strong: #8A8A86`, `--color-primary: #002B72`, `--color-primary-fg: #F5F5F2`.
    - Dark (if enabled, mirror identically in `@media (prefers-color-scheme: dark)` and `[data-theme='dark']`): `--color-bg: #121212`, `--color-text: #EEEEEB`, `--color-muted: #9B9B98`, `--color-border: #2B2B2A`, `--color-border-strong: #6D6D6A`, `--color-primary: #8FB6F2`, `--color-primary-fg: #121212`.
  - **Jazz Blue Rule**: `#002B72` / `#8FB6F2` marks **only where the player acts or counts** (choice hover/active border, progress number `01 / 08`, focus rings, next-step links). Never use it as decorative wallpaper.
  - **Geometry**: `--radius-sm: 0`, `--radius-md: 0`. Use crisp hairlines, typographic hierarchy, and breathing room instead of bubbly rounded cards.
  - **Typography**:
    - `RIDIBatang` (`font-weight: 400` locked, never faux-bold): game title, diary reactions, ending narrative, common ending 6 lines. **Must include the RIDIBatang license attribution as its own sentence in the footer.**
    - `Pretendard Variable`: age/season eyebrow (`12세 · 가을`), progress number, choice UI, utility controls.
    - Preload both webfont subsets in `<head>` to prevent layout flash.

---

## 2. Sacred Common-Ending Presentation

- When transitioning from the individual 30yo ending narrative to the 6-line common ending:
  - Clear all choice UI, action buttons, and share bars.
  - Reveal the exact 6 lines from `PLAN_v2.md §7` with unhurried cadence and solo music.
  - Show **`PHILOSOZZY / Jazz thinks. Philosophy listens.`** and **철학자 키우기 / PHILOSOPHER MAKER** quietly *after* the 6 lines settle.
  - Only then transition (or reveal a gentle continuation step) to the final result screen with the downloadable card, share controls, replay button, and the small philosopher portrait row (names only).

---

## 3. Sharing, Resume & Privacy Controls

- **Result Card Sharing**:
  1. Primary on mobile: `navigator.share({ files: [pngFile], title, text, url })` when `navigator.canShare?.({ files })` returns `true`.
  2. Fallback everywhere: direct PNG download (`<a download>`) + copy-link button with accessible status toast.
- **No-Account Resume**:
  - Save only compact stage/choice IDs in `localStorage` (optional resume prompt if an unfinished run exists) and provide a clear one-click "처음부터 다시" / saved-data clear option.
  - Never send player choices or diary text to any server.

---

## 4. Accessibility & Mobile QA Gate

- **Mobile-first viewport**: Test `360×640` through `430×932` (iPhone Safari + mid-tier Android Chrome) and desktop. Body text ≥ `16px`, line height ≥ `1.6` (RIDIBatang reading blocks ~`1.85–1.9`), tap targets ≥ `44×44px`.
- **Keyboard & Screen Reader**: Full `Tab` / `Enter` / `Space` / arrow navigation across choices, prop-inspect triggers, mute toggle, and share controls; visible `:focus-visible` ring in `--focus-ring`; `aria-live="polite"` for diary reactions and stage/season transitions; meaningful `alt` / `aria-label` on the diorama canvas describing age, season, and accumulated props.
- **Reduced Motion**: Honor `prefers-reduced-motion: reduce` across CSS transitions, common-ending reveals, and the diorama clock.
- **Static Deployment**: Target Astro static output (`dist/`) on **Cloudflare Workers Static Assets** (`wrangler.jsonc`), zero backend runtime required.
