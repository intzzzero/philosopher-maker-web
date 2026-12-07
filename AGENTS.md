# AGENTS.md — 철학자 키우기 (Philosopher Maker — Web Edition)

Shared workspace instructions for **Antigravity (`agy`)**, **Codex**, **Gemini CLI**, and **Claude Code**. This file is the **single source of truth** (`CLAUDE.md` imports it directly; `.gemini/settings.json` points Gemini CLI here so rules never diverge).

---

## 1. Project Snapshot

- **Title**: **철학자 키우기 / Philosopher Maker (Web Edition)**
- **Brand**: **PHILOSOZZY** (*"Jazz thinks. Philosophy listens."* — always uppercase `PHILOSOZZY` in UI, copy, and metadata).
- **Concept**: A 3–5 minute free, ad-free, account-free pixel-art web game where the player guides a person from age 8 to 30 across **two seasonal cycles** and **continuous day/night passage**, discovering at the end that the player's own choices and standards are already philosophy.
- **Stack**: **Astro + React (game island) + TypeScript** + Pure TS deterministic game engine (`src/engine/`) + 8-layer 2D diorama & Canvas result-card compositor (`src/diorama/`) + **Cloudflare Workers Static Assets** (`philosopher.philosozzy.com`) + R2 (`bucket.philosozzy.com`).
- **Sibling Brand Repo**: `/Users/intzzzero/Dev/MyApps/philosozzy` is the live web magazine. **Read-only reference** for brand tokens, editorial voice, and verified published essay URLs (`status: published`). Never modify it from this repository.
- **Authoritative Docs**:
  - Documentation index: [docs/README.md](./docs/README.md)
  - Authoritative plan (v0.2): [docs/plan/PLAN_v2.md](./docs/plan/PLAN_v2.md)
  - Master checklist: [docs/CHECKLIST.md](./docs/CHECKLIST.md)
  - Baseline plan archive (v0.1): [docs/plan/PLAN_v1.md](./docs/plan/PLAN_v1.md)

---

## 2. Non-Negotiable Game Design, Editorial & Visual Invariants

Never violate these rules when writing code, copy, data, or visual assets:

1. **Virtual Child Raising, Unconscious Projection, No Bad Endings or Diagnosis**:
   - **Princess Maker-style Guardian ↔ Child Relationship**: The protagonist is **NOT the player's self-insert avatar**, but a **virtual child** whom the player raises from age 8 to 30.
   - **Philosophical Question → Projected Answer**: At each growth milestone, the child turns to the player and asks a genuine philosophical question (or seeks guidance). The player chooses how to answer, advise, or gift as a guardian—**unconsciously projecting their own standards and philosophy** into the answers. The child responds *to the player* (not as a detached self-insert monologue) and gradually forms independent thoughts, even pushing back at ages 16 and 18.
   - Every ending produces a philosopher. There are no bad endings, true endings, right/wrong choices, or philosophy-knowledge scores.
   - Frame results as **the story of the child grown from the player's answers**, never a psychological label diagnosing the player (*"당신은 ~한 성격입니다"* is forbidden). The common ending reveals that the standards the player projected while raising the child were already their own philosophy.
2. **Verbatim 6-Line Common Ending & Quiet Pause**:
   - After every ending narrative, display the exact 6-line common ending text from [PLAN_v2.md §7](./docs/plan/PLAN_v2.md) with zero wording or line-break alterations:
     ```text
     그 어떤 철학자도

       태어날 때부터 철학자는 아니었다.

     삶과 선택에 합당한 이유가 있고

       당신만의 기준이 존재한다면

     그 또한 철학이고,

       당신 또한 철학자다.
     ```
   - Never overlap share buttons, replay buttons, essay recommendations, purchase prompts, or popups during this sequence. `PHILOSOZZY / Jazz thinks. Philosophy listens.` appears quietly afterwards.
3. **Pure TypeScript Deterministic Core (`src/engine/`)**:
   - Zero Astro, React, DOM, Canvas, Audio, or network dependencies inside `src/engine/`.
   - Track 6 independent traits (`freedom`, `reason`, `experience`, `skepticism`, `temperance`, `solidarity`) + experience tags + explicit deterministic tie-breakers (24yo final question → 18yo trial response → most recently reinforced trait).
   - Every change to choices or ending rules must pass exhaustive `4^8 = 65,536` path verification with zero unreachable endings.
4. **Simultaneous Exterior & Interior Time Flow (Day/Night + Seasons)**:
   - Time must visibly fly inside and outside the diorama across **two seasonal cycles (ages 8–14, 16–24) + return (age 30, Head Out)**.
   - Maintain the **2-tier time tempo**:
     - *Ambient flow*: continuous compressed day/night cycle (~18–24s per day) moving sun/moon/stars & distant streetlights outside AND shifting window light beams, auto-lighting desk lamp/candles, and day/night character loops inside.
     - *Leap acceleration*: 2–3s compressed timelapse on choice confirmation (1.5–2 smooth day/night waves `<3Hz`, seasonal morph of tree/weather/room props/clothing, spinning wall clock & age counter).
   - Keep outer editorial UI text surfaces at fixed contrast; respect `prefers-reduced-motion` with calm static color-temperature fades.
5. **Isometric Floating Cutaway Room & 6 Persistent Prop Slots**:
   - Anchor the journey in one **isometric floating cutaway room diorama** (quarter-view / isometric 3/4 miniature cutaway box with two exposed back walls meeting at the top corner, open front sides, wooden floor & rug, left large window + sill + warm lamps, right study wall/desk/bookshelf/poster, resting on a floating slab — see composition reference `docs/design/references/isometric_room_composition_ref.jpg`).
   - Choices from ages 8–18 accumulate permanently in **6 isometric prop slots** (and remain inspectable on hover/tap for a one-line memory).
   - Only ages 14 (vacation) and 20 (experiencing the world) temporarily step out to matching isometric exterior cutaway scenes before returning to the room; age 30 returns to the exact opening isometric framing with a grown tree outside the cutaway/window and all 6 accumulated props.
   - The **same layered isometric pixel compositor** drives both the live diorama and the personalized 30-year-old result card PNG.
6. **Dual-Layer Visual Identity (Painterly Pixel Diorama + PHILOSOZZY Editorial Sheet)**:
   - *Inside the diorama*: **Real 16-bit painterly pixel art** (Edward Hopper-like quiet light, European classical study textures, rich pixel-art illustration/sprites, muted base palette + 4-season lighting variations, integer pixel crispness `image-rendering: pixelated`, zero mixels). **Do NOT ship crude geometric `fillRect` placeholder shapes as final art**—run genuine hands-on Pixelcore evaluation and/or bespoke high-craft 16-bit pixel-art raster/sprite production before locking the visual pipeline.
   - *Outside the diorama (frame, diary, common ending, result card)*: `PHILOSOZZY` design tokens — Paper `#F5F5F2`, Ink `#111111`, Muted `#6F6F6F`, Line `#D8D8D3`, square geometry (`radius: 0`), **RIDIBatang** (headings/diary/endings) + **Pretendard Variable** (age/season meta/UI), and **Jazz Blue (`#002B72`, dark `#8FB6F2`)** strictly for interactive touchpoints, numbers, and focus rings.
   - **Mandatory Font License Notice**: Whenever RIDIBatang is shipped, preserve its required attribution as an independent sentence in the footer.
7. **PHILOSOZZY Prose Hygiene & Verified Essay Links**:
   - Write natural, living everyday Korean. Ban habitual clichés and didactic crutches (`서늘한`, `단정한`, `정직한`, `마음의 결`, `사유의 결`, `단단한 태도`, `그러므로 우리는 ~해야 한다`).
   - Result cards combine **poetic title + living attitude sentence** newly authored for the game; never disguise original copy as real philosopher quotes.
   - Only link to real `status: published` essays verified in `../philosozzy/src/content/stories/` (`https://philosozzy.com/essays/<slug>/`), shown **only after** the common ending.
8. **Zero Backend, Zero Ads, Zero Accounts**:
   - Static frontend only (optional `localStorage` resume with a clear reset control). No backend DB, no login wall, no runtime generative AI API calls, no ads or paywalls.
   - If anonymous analytics are added later, never transmit choice text or diary prose; record only minimal anonymous funnel counts.
9. **Mobile-First Comfort, Audio & Accessibility**:
   - Fully playable on iPhone Safari, mid-tier Android Chrome, and desktop.
   - Start audio only after first user interaction; always provide an accessible mute toggle.
   - Provide Web Share API (with PNG file when supported) plus PNG download and link copy fallbacks. Ensure keyboard navigation, visible focus rings, ARIA labels, and WCAG AA contrast.
10. **Stable IDs for Future Localization**:
    - Reference stages, choices, props, endings, and essays by stable IDs in engine logic and `localStorage` (never by localized Korean display text) so English localization can be added cleanly later.

---

## 3. One Instruction Source & Skills Wiring

- **`AGENTS.md`** is the only instruction file.
- **`CLAUDE.md`** contains only `@./AGENTS.md`.
- **`GEMINI.md`** is a minimal pointer stub; `.gemini/settings.json` sets `"contextFileName": ["AGENTS.md"]`.
- **`.agents/skills/`** is the **only copy** of project skills:
  - `narrative-attitude-writing` — Choices, diary reactions, 16/18yo variation, ending attitudes, prose hygiene & essay mapping.
  - `growth-engine-simulation` — Pure TS `src/engine/`, 6 traits, tie-breakers, personalization & `4^8` exhaustive balance tests.
  - `diorama-time-compositor` — Continuous clock, 2-tier tempo, exterior×interior day/night & seasons, 8-layer compositor & PNG card renderer.
  - `pixel-art-asset-pipeline` — 16-bit pixel specs, palette & seasonal lighting, 6 prop slots, Pixelcore gate & layered jazz audio.
  - `editorial-web-ui-a11y` — `PHILOSOZZY` editorial sheet tokens, common ending quiet sequence, sharing, a11y & Cloudflare Workers deploy.
- **`.claude/skills/<name>`** must be a symlink to `../../.agents/skills/<name>`.
- **Never create `.gemini/skills/`** (causes duplicate-skill name collisions in Gemini CLI).

---

## 4. Repository Structure

```text
philosopher-maker-web/
├── AGENTS.md                         # Shared rules (single source of truth)
├── CLAUDE.md                         # Imports AGENTS.md for Claude Code
├── GEMINI.md                         # Minimal pointer stub for Gemini CLI
├── README.md                         # Project overview & quick links
├── .gemini/settings.json             # Points Gemini CLI context to AGENTS.md
├── .agents/skills/                   # Single copy of 5 domain skills
├── .claude/skills/                   # Symlinks -> ../../.agents/skills/<name>
├── docs/
│   ├── README.md                     # Documentation index
│   ├── CHECKLIST.md                  # Stage 0~5 implementation checklist
│   ├── plan/                         # PLAN_v1.md (archive), PLAN_v2.md (current)
│   ├── design/                       # DESIGN_01 ~ DESIGN_05 detailed specs
│   └── content/                      # Verified essay mappings, copy & l10n sheets
├── scripts/                          # 4^8 path simulator, agent/copy/asset lint scripts
└── src/
    ├── engine/                       # Pure TS deterministic growth & personalization core
    ├── data/                         # stages, choices, props, endings, essays catalogs
    ├── diorama/                      # Continuous clock, 8-layer 2D compositor & PNG card renderer
    ├── audio/                        # Season & growth layered jazz/acoustic audio manager
    ├── components/                   # React game island + Astro editorial UI components
    ├── styles/                       # PHILOSOZZY-derived tokens.css & layout styles
    ├── assets/                       # Pixel sprites, fonts, audio, brand assets
    └── pages/                        # Astro entry & static routes
```

---

## 5. Development & Verification Workflow

- Update [docs/CHECKLIST.md](./docs/CHECKLIST.md) as milestones complete.
- Once Astro + Vitest + scripts are scaffolded in Stage 0/1, verify every change with:
  - `pnpm check` — Astro & TypeScript strict typecheck
  - `pnpm test` — Pure engine unit tests & common-ending integrity checks
  - `pnpm sim:paths` — Exhaustive `4^8 = 65,536` path balance & determinism verification
  - `pnpm lint:agents` — Single-source wiring & `.claude/skills/` symlink integrity
  - `pnpm build` — Production static build check before deployment
- Keep commits small, focused, and free of secrets or Cloudflare deployment tokens.
