# AGENTS.md — 철학자 키우기 (Philosopher Maker — Web Edition)

Shared workspace instructions for **Antigravity (`agy`)**, **Codex**, **Gemini CLI**, and **Claude Code**. This file is the **single source of truth** (`CLAUDE.md` imports it directly; `.gemini/settings.json` points Gemini CLI here so rules never diverge).

---

## 1. Project Snapshot

- **Title**: **철학자 키우기 / Philosopher Maker (Web Edition)**
- **Brand**: **PHILOSOZZY** (*"Jazz thinks. Philosophy listens."* — always uppercase `PHILOSOZZY` in UI, copy, and metadata).
- **Concept**: A 3–5 minute free, ad-free, account-free pixel-art web game where the player guides a person from age 8 to 30 across **two seasonal cycles** and **continuous day/night passage**, discovering at the end that the player's own choices and standards are already philosophy.
- **Stack**: **Astro + React (game island) + TypeScript** + Pure TS deterministic game engine (`src/engine/`) + 8-layer 2D diorama & Canvas result-card compositor (`src/diorama/`) + **Cloudflare Workers Static Assets** (`jam.philosozzy.com`) + R2 (`bucket.philosozzy.com`).
- **Sibling Brand Repo**: the `philosozzy` web magazine repo is a **read-only reference for brand tokens only**. Game dialogue is **not** based on PHILOSOZZY essays and the game never links to them; it links only to the magazine home (`https://philosozzy.com/`) from the footer and result page, never during the common-ending sequence. The magazine nav links back here as `JAM`.
- **Art pipeline reference**: `../ihateovertime` (palette-locked PixelLab → `quantize_2d.py` → manifest/audit flow), adapted here under `scripts/assets/`.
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
   - Never overlap share buttons, replay buttons, recommendations, purchase prompts, or popups during this sequence. `PHILOSOZZY / Jazz thinks. Philosophy listens.` appears quietly afterwards.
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
5. **Pixel-First Screen, Princess Maker Talk UI & 6 Persistent Memories**:
   - The default game view is a **HOPPER_40 pixel scene plate** (480×288, one per location in `public/pixel/scenes/`) drawn on a canvas at integer scale with `image-rendering: pixelated`; day/night and season particles are drawn into the same low-res buffer (`src/diorama/atmosphere.ts`).
   - A **face illustration + talk window** (Princess Maker style) appears **only while someone speaks** — narration, the child's question, the child's reaction. The command window (choices) opens beside it once the question is fully shown. Otherwise the scene stands alone.
   - Faces are 160×160 HOPPER_40 busts per growth stage × expression (`neutral`, `curious`, `pushback`) in `public/pixel/faces/`; a missing expression falls back to `neutral`.
   - Answers from ages 8–18 accumulate as **6 memory objects** (props), inspectable in the on-demand status window.
6. **Dual-Layer Visual Identity (Hopper-Palette Pixel Art + Editorial Sheet)**:
   - *Inside the diorama (scenes, faces, endings, philosopher portraits)*: **pixel art in the style of Edward Hopper's quiet light** — flat ochre/cream wall planes, long hard-edged sun bands, teal-green and navy shadows, sparse contemplative figures. Every pixel snaps to the single master palette `src/assets/palette/hopper_40.json` (binary alpha, zero mixels). Prompts describe the style only; they never name the artist or any brand.
   - Pixelcore scene experiments live in `art/pixelcore/<scene>/` but are **not shipped**: the user preferred the painted plates. `python3 scripts/assets/import_pixelcore.py <scene>` would ship one (manifest `source: pixelcore`) only on the user's say-so.
   - New art goes through **one path only**: `scripts/generate-pixellab-hopper.mjs` (plan → `run --execute --max N` after the user approves the count → look at candidates → `pick`) → `scripts/assets/quantize_2d.py` → `scripts/asset_manifest.json` → `pnpm lint:assets`. Legacy painted JPGs may only appear as palette-converted interim plates (`source: legacy-conversion`) until redrawn. **Do NOT ship crude geometric `fillRect` placeholder shapes as final art.**
   - *Outside the diorama (frame, common ending, result page)*: editorial tokens in `src/styles/tokens.css`, **RIDIBatang** (headings/endings) + **Pretendard Variable** (meta/UI), square pixel frames around in-diorama art.
   - **Mandatory Font License Notice**: Whenever RIDIBatang is shipped, preserve its required attribution as an independent sentence in the footer.
7. **Prose Hygiene & Philosophically Accurate Q&A**:
   - Write natural, living everyday Korean. Ban habitual clichés and didactic crutches (`서늘한`, `단정한`, `정직한`, `마음의 결`, `사유의 결`, `단단한 태도`, `그러므로 우리는 ~해야 한다`).
   - Each stage's child question is a **genuine classical philosophical problem** in a child's words; each guardian answer paraphrases a **documented position of a real (deceased) thinker** (`thinkerId`, `source`). Every claim is backed by [docs/content/philosophy-sources.md](./docs/content/philosophy-sources.md) (work + section); no source, no claim.
   - Answers are the guardian speaking directly to the child in everyday words — never book quotations or hearsay. `thinkerId`/`source` stay in data and docs as evidence only and are **never shown in dialogue**.
   - The child's replies (`childReply`, `tensionReply`) are the child's **own realization** from its own experience: no hearsay (`~래요`, `~대요`, `~라니`), no echo of the guardian (`~하셨잖아요`), no philosopher names or quotations (`pnpm lint:copy` enforces this).
   - Endings name 2–3 real philosophers of the tradition they resemble (`philosopherIds`, shown as a small portrait row with names only). Title + attitude sentence remain newly authored for the game.
   - No PHILOSOZZY essay links or essay-derived dialogue anywhere in the game.
8. **Zero Backend, Zero Ads, Zero Accounts**:
   - Static frontend only (optional `localStorage` resume with a clear reset control). No backend DB, no login wall, no runtime generative AI API calls, no ads or paywalls.
   - If anonymous analytics are added later, never transmit choice text or diary prose; record only minimal anonymous funnel counts.
9. **Mobile-First Comfort, Audio & Accessibility**:
   - Fully playable on iPhone Safari, mid-tier Android Chrome, and desktop.
   - Start audio only after first user interaction; always provide an accessible mute toggle.
   - Provide Web Share API (with PNG file when supported) plus PNG download and link copy fallbacks. Ensure keyboard navigation, visible focus rings, ARIA labels, and WCAG AA contrast.
10. **Stable IDs for Future Localization**:
    - Reference stages, choices, props, endings, and philosophers by stable IDs in engine logic and `localStorage` (never by localized Korean display text) so English localization can be added cleanly later.

---

## 3. One Instruction Source & Skills Wiring

- **`AGENTS.md`** is the only instruction file.
- **`CLAUDE.md`** contains only `@./AGENTS.md`.
- **`GEMINI.md`** is a minimal pointer stub; `.gemini/settings.json` sets `"contextFileName": ["AGENTS.md"]`.
- **`.agents/skills/`** is the **only copy** of project skills:
  - `narrative-attitude-writing` — Philosophical questions, thinker-grounded answers & sources, child reactions, 16/18yo variation, ending attitudes & prose hygiene.
  - `growth-engine-simulation` — Pure TS `src/engine/`, 6 traits, tie-breakers, personalization & `4^8` exhaustive balance tests.
  - `diorama-time-compositor` — Continuous clock, 2-tier tempo, exterior×interior day/night & seasons, 8-layer compositor & PNG card renderer.
  - `pixel-art-asset-pipeline` — HOPPER_40 palette, PixelLab plan/run/pick, quantize & audit, faces/endings/portraits specs & layered jazz audio.
  - `editorial-web-ui-a11y` — `PHILOSOZZY` editorial sheet tokens, common ending quiet sequence, sharing, a11y & Cloudflare Workers deploy.
  - `pixelcore` — upstream `xikhar/pixelcore` (MIT) procedural lit pixel-art engine & scripts, used to build the 6 scene plates in `art/pixelcore/` (its gallery and shot folders are git-ignored).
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
│   └── content/                      # philosophy-sources.md (Q&A evidence), copy & l10n sheets
├── scripts/                          # 4^8 simulator, lints, PixelLab generator, assets/ (palette, quantize, audit)
└── src/
    ├── engine/                       # Pure TS deterministic growth & personalization core
    ├── data/                         # stages, choices, props, endings, philosophers catalogs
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
  - `pnpm lint:assets` — Every `public/pixel/` PNG is in the manifest, HOPPER_40-only, binary alpha; lists art still pending PixelLab
  - `pnpm build` — Production static build check before deployment
- Keep commits small, focused, and free of secrets or Cloudflare deployment tokens.
