---
name: growth-engine-simulation
description: >-
  Enforces pure TypeScript deterministic architecture for src/engine/, 6
  independent traits, experience tags, explicit tie-breaking rules, personalized
  life-summary assembly, and exhaustive 4^8 (65,536-path) balance simulation for
  Philosopher Maker (Web Edition). Use whenever implementing, modifying, or
  testing src/engine/, src/data/ weighting, or scripts/simulate-paths.ts.
---

# Pure TS Growth Engine & `4^8` Balance Simulation (`src/engine/`)

## Authoritative References
- Growth & evaluation rules: `docs/plan/PLAN_v2.md` (§5, §6, §9)
- Global invariants: `AGENTS.md` (§2.1, §2.3, §2.10)

---

## 1. Non-Negotiable Architecture Rules

1. **Zero Framework / Runtime Side-Effects**:
   - `src/engine/` must be **100% pure TypeScript** with zero imports from Astro, React, DOM, `window`, `localStorage`, Canvas, Web Audio, or `fetch`.
   - Every transition (`applyChoice`, `evaluateEnding`, `assembleSummary`, `deriveRoomState`) must be a deterministic pure function: identical input choice IDs always produce byte-identical output.
2. **Stable IDs Only**:
   - State and serialization store only canonical IDs (`stageId`, `choiceId`, `propId`, `endingId`, `philosopherId`), never localized display text.
3. **Six Independent Traits (No Binary Opposites)**:
   - Model `freedom`, `reason`, `experience`, `skepticism`, `temperance`, and `solidarity` as six independent numeric accumulators—never collapse two traits into a single bipolar slider.
   - Never expose raw numbers or "philosophy score" meters to the player.
4. **Experience Tags & Tension Detection**:
   - Record concrete choice tags (`firstTeacher`, `firstBook`, `hobby`, `vacation`, `secondTeacher`, `hardshipAdvice`, `worldExperience`, `finalQuestion`) and prop slot assignments (`slot1`..`slot6`).
   - Provide a deterministic tension detector for ages 16 and 18 that identifies when a new choice diverges from the protagonist's leading early trait so the narrative layer triggers a *variation/pushback* reaction.

---

## 2. Ending Evaluation & Deterministic Tie-Breakers

- Evaluate endings from the combination of:
  1. **Top 2 traits** (multi-axis affinity, not single-stat maximum alone),
  2. **18yo hardship interpretation tag**, and
  3. **24yo final question weight**.
- **Explicit Tie-Breaking Priority** (must never fall through to `undefined` or rely on object key insertion order):
  1. Direction indicated by the **24yo final question** choice
  2. Interpretation chosen at **18yo hardship**
  3. Most recently reinforced trait across stages 1→8
  4. Fixed canonical ending order fallback (logged in simulation diagnostics so accidental reliance is visible)
- **Personalized Output Assembly**:
  - Combine the resolved ending with 1–2 player-specific choice fragments (e.g., 10yo book + 12yo hobby + 18yo note) and the 6 persistent prop IDs so two players reaching the same ending still get a distinctly personal room and biography.

---

## 3. Exhaustive `4^8 = 65,536` Path Verification

Because 8 stages × 4 choices is only `65,536` total paths, **never guess balance from manual spot checks**—exhaustively simulate all `65,536` paths in `scripts/simulate-paths.ts` after every weight or rule change.

### Required Simulation Assertions
1. **Zero Unreachable / Null Endings**: `100%` of `65,536` paths resolve to a valid ending ID.
2. **Healthy Distribution**:
   - For MVP 4 endings, verify no single ending dominates excessively (target roughly `15%–35%` each; investigate any ending `<12%` or `>40%`).
   - For 16 endings, verify every ending is cleanly reachable without requiring obscure pixel-hunt combinations.
3. **Extreme-Path Sanity**:
   - All-A, all-B, all-C, all-D, alternating, and late-pivot (1–4 vs 5–8) paths produce narratively coherent endings.
4. **Tie-Breaker Coverage**:
   - Log how often each tie-breaker tier fires and assert tie resolution is 100% deterministic.

---

## 4. Verification Checklist
- `pnpm check` passes with strict TypeScript.
- `pnpm test` passes all pure engine unit tests (state progression, prop accumulation, tension detection, tie-breaking, serialization round-trip).
- `pnpm sim:paths` prints full `65,536`-path distribution with zero errors.
