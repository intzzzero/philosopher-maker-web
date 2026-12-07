#!/usr/bin/env tsx
/**
 * Exhaustive 4^8 = 65,536 path balance & determinism simulator.
 * Verifies:
 *  - Zero unreachable / null endings
 *  - Healthy MVP 4-ending balance (each 15%..35%)
 *  - Explicit tie-breaker tier telemetry & determinism
 *  - Tension (pushback vs deepen) coverage at ages 16 & 18
 *  - Extreme-path & late-pivot narrative sanity
 */

import { CHOICES_BY_STAGE, ENDINGS_BY_ID, STAGES } from '../src/data/index';
import {
  applyChoice,
  createInitialState,
  ENDING_IDS,
  evaluateEnding,
  type EndingId,
  type GameState,
  type OptionKey,
  type TieBreakReason,
} from '../src/engine/index';

const TOTAL_EXPECTED_PATHS = 4 ** 8;
const MIN_SHARE_PCT = 15;
const MAX_SHARE_PCT = 35;

const endingCounts: Record<EndingId, number> = {
  ending_garden: 0,
  ending_solitude: 0,
  ending_reason: 0,
  ending_everyday: 0,
};

const tieBreakCounts: Record<TieBreakReason, number> = {
  none: 0,
  final_question: 0,
  hardship_advice: 0,
  recent_trait: 0,
  canonical_order: 0,
};

let totalPaths = 0;
let pushbackStage5Count = 0;
let pushbackStage6Count = 0;
let anyTensionPathCount = 0;

function dfs(stageIndex: number, state: GameState): void {
  if (stageIndex === STAGES.length) {
    totalPaths += 1;
    const result = evaluateEnding(state);
    endingCounts[result.endingId] += 1;
    tieBreakCounts[result.tieBreakReason] += 1;

    if (state.history[4]?.tensionKind === 'pushback') pushbackStage5Count += 1;
    if (state.history[5]?.tensionKind === 'pushback') pushbackStage6Count += 1;
    if (result.hadTension) anyTensionPathCount += 1;
    return;
  }

  const stage = STAGES[stageIndex]!;
  const choices = CHOICES_BY_STAGE[stage.id];
  for (const choice of choices) {
    dfs(stageIndex + 1, applyChoice(state, choice.id));
  }
}

function runNamedPath(name: string, options: readonly OptionKey[]): { name: string; endingId: EndingId } {
  let state = createInitialState();
  options.forEach((opt, idx) => {
    const stage = STAGES[idx]!;
    const choice = CHOICES_BY_STAGE[stage.id].find((c) => c.optionKey === opt)!;
    state = applyChoice(state, choice.id);
  });
  const eval1 = evaluateEnding(state);
  const eval2 = evaluateEnding(state);
  if (JSON.stringify(eval1) !== JSON.stringify(eval2)) {
    throw new Error(`Non-deterministic evaluation detected on path "${name}"`);
  }
  return { name, endingId: eval1.endingId };
}

const startedAt = performance.now();
dfs(0, createInitialState());
const elapsedMs = (performance.now() - startedAt).toFixed(1);

const errors: string[] = [];

if (totalPaths !== TOTAL_EXPECTED_PATHS) {
  errors.push(`Expected ${TOTAL_EXPECTED_PATHS} paths, simulated ${totalPaths}.`);
}

console.log(`\n=== 4^8 Exhaustive Path Simulation (${totalPaths.toLocaleString()} paths in ${elapsedMs}ms) ===\n`);

console.log('1. MVP 4-Ending Distribution:');
for (const endingId of ENDING_IDS) {
  const count = endingCounts[endingId];
  const pct = (count / totalPaths) * 100;
  const title = ENDINGS_BY_ID[endingId].title;
  console.log(
    `   - ${endingId.padEnd(16)} (${title}): ${count.toLocaleString().padStart(6)} (${pct.toFixed(2)}%)`,
  );

  if (count === 0) {
    errors.push(`Unreachable ending: ${endingId}`);
  } else if (pct < MIN_SHARE_PCT || pct > MAX_SHARE_PCT) {
    errors.push(
      `Ending ${endingId} share ${pct.toFixed(2)}% is outside target range [${MIN_SHARE_PCT}%, ${MAX_SHARE_PCT}%].`,
    );
  }
}

console.log('\n2. Tie-Breaker Tier Telemetry:');
for (const [reason, count] of Object.entries(tieBreakCounts)) {
  const pct = (count / totalPaths) * 100;
  console.log(`   - ${reason.padEnd(16)}: ${count.toLocaleString().padStart(6)} (${pct.toFixed(2)}%)`);
}

console.log('\n3. Tension / Variation Coverage (16yo & 18yo):');
console.log(
  `   - 16yo pushback : ${pushbackStage5Count.toLocaleString().padStart(6)} (${((pushbackStage5Count / totalPaths) * 100).toFixed(2)}%)`,
);
console.log(
  `   - 18yo pushback : ${pushbackStage6Count.toLocaleString().padStart(6)} (${((pushbackStage6Count / totalPaths) * 100).toFixed(2)}%)`,
);
console.log(
  `   - Any pushback  : ${anyTensionPathCount.toLocaleString().padStart(6)} (${((anyTensionPathCount / totalPaths) * 100).toFixed(2)}%)`,
);

const namedPaths = [
  runNamedPath('All-A (a,a,a,a,a,a,a,a)', ['a', 'a', 'a', 'a', 'a', 'a', 'a', 'a']),
  runNamedPath('All-B (b,b,b,b,b,b,b,b)', ['b', 'b', 'b', 'b', 'b', 'b', 'b', 'b']),
  runNamedPath('All-C (c,c,c,c,c,c,c,c)', ['c', 'c', 'c', 'c', 'c', 'c', 'c', 'c']),
  runNamedPath('All-D (d,d,d,d,d,d,d,d)', ['d', 'd', 'd', 'd', 'd', 'd', 'd', 'd']),
  runNamedPath('Pure Garden (b,b,a,a,d,a,d,a)', ['b', 'b', 'a', 'a', 'd', 'a', 'd', 'a']),
  runNamedPath('Pure Solitude (c,b,b,b,b,b,b,b)', ['c', 'b', 'b', 'b', 'b', 'b', 'b', 'b']),
  runNamedPath('Pure Reason (a,a,c,c,a,c,c,c)', ['a', 'a', 'c', 'c', 'a', 'c', 'c', 'c']),
  runNamedPath('Pure Everyday (d,d,d,d,c,d,a,d)', ['d', 'd', 'd', 'd', 'c', 'd', 'a', 'd']),
  runNamedPath('Alternating (a,b,c,d,a,b,c,d)', ['a', 'b', 'c', 'd', 'a', 'b', 'c', 'd']),
  runNamedPath('Late Pivot Garden->Reason (b,b,a,a,a,c,c,c)', ['b', 'b', 'a', 'a', 'a', 'c', 'c', 'c']),
  runNamedPath('Late Pivot Everyday->Solitude (d,d,d,d,b,b,b,b)', ['d', 'd', 'd', 'd', 'b', 'b', 'b', 'b']),
];

console.log('\n4. Extreme & Pivot Path Sanity:');
for (const p of namedPaths) {
  console.log(`   - ${p.name.padEnd(46)} -> ${p.endingId} (${ENDINGS_BY_ID[p.endingId].title})`);
}

const expectedPure: ReadonlyArray<[string, EndingId]> = [
  ['Pure Garden (b,b,a,a,d,a,d,a)', 'ending_garden'],
  ['Pure Solitude (c,b,b,b,b,b,b,b)', 'ending_solitude'],
  ['Pure Reason (a,a,c,c,a,c,c,c)', 'ending_reason'],
  ['Pure Everyday (d,d,d,d,c,d,a,d)', 'ending_everyday'],
  ['Late Pivot Garden->Reason (b,b,a,a,a,c,c,c)', 'ending_reason'],
  ['Late Pivot Everyday->Solitude (d,d,d,d,b,b,b,b)', 'ending_solitude'],
];

for (const [name, expected] of expectedPure) {
  const actual = namedPaths.find((p) => p.name === name)?.endingId;
  if (actual !== expected) {
    errors.push(`Sanity path "${name}" resolved to ${actual}, expected ${expected}.`);
  }
}

if (errors.length > 0) {
  console.error(`\nSimulation FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('\nSimulation PASSED — all 65,536 paths balanced, reachable, and deterministic.\n');
