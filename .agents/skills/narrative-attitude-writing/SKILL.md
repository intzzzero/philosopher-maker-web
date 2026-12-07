---
name: narrative-attitude-writing
description: >-
  Guides authoring choices, diary reactions, prop-inspect memories, 16yo/18yo
  tension-and-variation responses, 30yo personalized life summaries, ending titles
  and living attitude sentences, and verified PHILOSOZZY essay links for
  Philosopher Maker (Web Edition). Use whenever writing or revising docs/design/DESIGN_01*,
  docs/content/*, or src/data/* narrative copy.
---

# Narrative & Attitude Writing (`PHILOSOZZY` Voice)

## Authoritative References
- Core plan & MVP 4 endings: `docs/plan/PLAN_v2.md` (§1, §4, §5, §6, §7)
- Global invariants: `AGENTS.md` (§2.1, §2.2, §2.7, §2.10)
- Sibling brand archive (read-only): `/Users/intzzzero/Dev/MyApps/philosozzy/editorial/attitudes.yaml` & `src/content/stories/`

---

## 1. Non-Negotiable Narrative Rules

1. **Virtual Child Raising & Unconscious Projection (Princess Maker-Style)**:
   - The character is **NOT the player**—it is a **virtual child** whom the player raises from age 8 to 30.
   - At each milestone, **the child asks the player a genuine philosophical question** (in age-appropriate voice). **The player chooses an answer/guidance**, unconsciously projecting their own standards and values while thinking they are simply answering for the child.
   - Post-choice reactions must be **the child speaking back to the player** (not a self-insert 1st-person narrator diary), evolving from childlike wonder (8–12) to questioning/pushback (16–18) to reflective independence (24–30).
2. **No Bad Endings, No Right Answers, No Personality Diagnosis**:
   - Every choice must feel humanly understandable and defensible. Never write a "lazy", "foolish", or "morally inferior" trap choice.
   - Endings tell **the life and attitude of the philosopher grown from the player's answers**, never a psychological label diagnosing the player (ban *"당신은 ~한 사람입니다"*, *"~유형"*).
2. **Verbatim 6-Line Common Ending**:
   - Never alter a word, particle, or line break of the 6-line common ending in `docs/plan/PLAN_v2.md §7`.
   - Every individual ending summary must land cleanly right before that 6-line sequence without repeating its thesis word-for-word.
3. **Uncontrollable Growth (Jazz Tension & Variation)**:
   - Choices at ages 8–14 plant seeds (teacher, book, hobby, vacation).
   - At **age 16 (second teacher)** and **age 18 (advice in hardship)**, write responses where the protagonist *interprets, bends, or gently pushes back* against the player's earlier trajectory rather than parroting it. This makes *"주인공의 생각을 완전히 통제하지는 못한다"* palpable.
4. **Ending Format: Poetic Title + Living Attitude Sentence**:
   - Pair a memorable title (e.g., `정원의 철학자`, `고독의 철학자`, `이성의 철학자`, `일상의 철학자`) with one concrete, lived attitude sentence in the spirit of `PHILOSOZZY` (e.g., *"거창한 성취가 없는 날에도, 볕이 드는 자리 하나와 오늘의 식사로 충분하다."*).
   - Never disguise original game copy as real historical philosopher quotes.

---

## 2. `PHILOSOZZY` Prose Hygiene

- **Natural everyday Korean**: Ground diary lines and prop memories in concrete objects, weather, habits, and gestures—not abstract nouns or textbook jargon.
- **Banned habitual clichés & didactic crutches**:
  - Never use: `서늘한`, `단정한`, `정직한`, `마음의 결`, `사유의 결`, `단단한 태도`, `단단한 결심`, `그러므로 우리는 ~해야 한다`, `진정한 철학이란`.
  - Avoid lazy filler adverbs (`조용히`, `가만히`, `슬그머니`, `손쉽게`) stacked across consecutive lines.
- **Brevity for 3–5 Minute Pacing**:
  - Choice label: crisp 1 line (mobile two-line max, ≤ ~24 Korean chars).
  - Post-choice reaction / diary line: 1–2 short sentences (≤ ~70 Korean chars).
  - Prop-inspect memory (slots 1–6): 1 evocative sentence tied to that specific age and season.
  - 30yo personalized summary: 3–4 short sentences weaving 1–2 concrete picks (book, hobby, or 18yo advice) into the ending arc.

---

## 3. Verified `PHILOSOZZY` Essay Mapping

- Only attach essays whose `.mdx` file in `/Users/intzzzero/Dev/MyApps/philosozzy/src/content/stories/` has `status: published` (never `draft: true` or unverified slugs).
- Format canonical URLs as `https://philosozzy.com/essays/<slug>/` and record the essay ID (`PZ-YYYY-NNN`), exact title, and slug in `src/data/essays.ts`.
- Present essay links **only on the final result screen after the common ending**, framed gently as *"이 태도와 닮았지만 조금 다른 길을 걸었던 이야기"*.

---

## 4. QA Gate Before Commit

- Verify stable IDs (`stage_01`, `choice_01_a`, `prop_01_a`, `ending_garden`, etc.) are unchanged or newly appended.
- Confirm the 6-line common ending string matches `PLAN_v2.md §7` byte-for-byte.
- Run copy hygiene check (once `scripts/lint-copy.mjs` exists) and read one full 8-step playthrough aloud to verify 3–5 minute pacing and emotional arc.
