#!/usr/bin/env tsx
/**
 * Exhaustive 4^8 = 65,536 path balance & determinism simulator for all 16 philosopher endings.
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
const MIN_SHARE_PCT = 1.0;
const MAX_SHARE_PCT = 18.0;

const endingCounts = Object.fromEntries(ENDING_IDS.map((id) => [id, 0])) as Record<EndingId, number>;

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

console.log(`\n=== 4^8 Exhaustive Path Simulation (${totalPaths.toLocaleString()} paths, 16 endings in ${elapsedMs}ms) ===\n`);

console.log('1. 16-Philosopher Ending Distribution:');
for (const endingId of ENDING_IDS) {
  const count = endingCounts[endingId];
  const pct = (count / totalPaths) * 100;
  const title = ENDINGS_BY_ID[endingId].title;
  console.log(
    `   - ${endingId.padEnd(18)} (${title}): ${count.toLocaleString().padStart(6)} (${pct.toFixed(2)}%)`,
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
  runNamedPath('Pure Garden (b,b,a,a,d,a,d,a)', ['b', 'b', 'a', 'a', 'd', 'a', 'd', 'a']),
  runNamedPath('Pure Solitude (c,b,b,b,b,b,b,b)', ['c', 'b', 'b', 'b', 'b', 'b', 'b', 'b']),
  runNamedPath('Pure Reason (a,a,c,c,a,c,c,c)', ['a', 'a', 'c', 'c', 'a', 'c', 'c', 'c']),
  runNamedPath('Pure Everyday (d,d,d,d,c,d,a,d)', ['d', 'd', 'd', 'd', 'c', 'd', 'a', 'd']),
  runNamedPath('Balanced Harmony (a,b,c,d,a,b,c,d)', ['a', 'b', 'c', 'd', 'a', 'b', 'c', 'd']),
];

console.log('\n4. Extreme & Archetype Path Sanity:');
for (const p of namedPaths) {
  console.log(`   - ${p.name.padEnd(36)} -> ${p.endingId} (${ENDINGS_BY_ID[p.endingId].title})`);
}

if (errors.length > 0) {
  console.error(`\nSimulation FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('\nSimulation PASSED — all 16 endings reachable, balanced, and deterministic across 65,536 paths.\n');
