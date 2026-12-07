import { describe, expect, it } from 'vitest';
import {
  BRAND_CREDIT,
  CHOICES_BY_STAGE,
  COMMON_ENDING_LINES,
  COMMON_ENDING_VERBATIM,
  ENDINGS,
  STAGES,
} from '../../data/index';
import {
  applyChoice,
  buildPersonalizedEnding,
  createInitialState,
  deriveRoomState,
  deserializeRun,
  evaluateEnding,
  getAvailableChoices,
  getCurrentStage,
  serializeRun,
} from '../index';
import type { OptionKey } from '../types';

function playByOptions(options: readonly OptionKey[]) {
  let state = createInitialState();
  options.forEach((opt, idx) => {
    const stage = STAGES[idx]!;
    const choice = CHOICES_BY_STAGE[stage.id].find((c) => c.optionKey === opt)!;
    state = applyChoice(state, choice.id);
  });
  return state;
}

describe('Pure TS growth engine', () => {
  it('starts at age 8 spring with 0 props and 4 available choices', () => {
    const state = createInitialState();
    const stage = getCurrentStage(state);
    expect(stage?.id).toBe('stage_01');
    expect(stage?.age).toBe(8);
    expect(getAvailableChoices(state)).toHaveLength(4);

    const room = deriveRoomState(state);
    expect(room.age).toBe(8);
    expect(room.scene).toBe('room');
    expect(room.props).toHaveLength(0);
    expect(room.treeGrowthStage).toBe(0);
    expect(room.characterGrowthStage).toBe(0);
  });

  it('accumulates 6 persistent props across stages 1–6 and returns to room at age 30', () => {
    let state = createInitialState();
    const picks: OptionKey[] = ['b', 'b', 'a', 'a', 'd', 'a', 'd', 'a'];

    picks.forEach((opt, idx) => {
      const stage = STAGES[idx]!;
      const roomBefore = deriveRoomState(state);
      if (stage.age === 14) {
        expect(roomBefore.scene).toBe('exterior_vacation');
      } else if (stage.age === 20) {
        expect(roomBefore.scene).toBe('exterior_world');
      } else {
        expect(roomBefore.scene).toBe('room');
      }

      const choice = CHOICES_BY_STAGE[stage.id].find((c) => c.optionKey === opt)!;
      state = applyChoice(state, choice.id);
    });

    expect(state.completed).toBe(true);
    expect(getCurrentStage(state)).toBeNull();

    const finalRoom = deriveRoomState(state);
    expect(finalRoom.age).toBe(30);
    expect(finalRoom.scene).toBe('room');
    expect(finalRoom.props).toHaveLength(6);
    expect(finalRoom.props.map((p) => p.slotId)).toEqual([
      'slot_1',
      'slot_2',
      'slot_3',
      'slot_4',
      'slot_5',
      'slot_6',
    ]);
    expect(finalRoom.treeGrowthStage).toBe(4);
    expect(finalRoom.characterGrowthStage).toBe(3);
  });

  it('detects tension (pushback) when stage 5/6 diverges from early childhood traits', () => {
    // Early choices strongly favor solidarity + experience (d, d, d, d)
    const earlySolidarity = playByOptions(['d', 'd', 'd', 'd']);
    // Stage 5 option 'a' is skepticism/reason -> should trigger pushback!
    const afterPushback = applyChoice(earlySolidarity, 'choice_05_a');
    expect(afterPushback.history[4]?.tensionKind).toBe('pushback');
    expect(afterPushback.history[4]?.reactionText).toContain('버거우면서도');

    // Stage 5 option 'c' is solidarity -> should trigger deepen!
    const afterDeepen = applyChoice(earlySolidarity, 'choice_05_c');
    expect(afterDeepen.history[4]?.tensionKind).toBe('deepen');
    expect(afterDeepen.history[4]?.reactionText).toContain('양쪽 이야기');
  });

  it('serializes and deserializes runs using stable IDs only with byte-identical results', () => {
    const state = playByOptions(['a', 'c', 'c', 'b', 'a', 'c', 'c', 'c']);
    const serialized = serializeRun(state);
    expect(serialized.choiceIds).toEqual([
      'choice_01_a',
      'choice_02_c',
      'choice_03_c',
      'choice_04_b',
      'choice_05_a',
      'choice_06_c',
      'choice_07_c',
      'choice_08_c',
    ]);

    const restored = deserializeRun(serialized);
    expect(restored).toEqual(state);
    expect(buildPersonalizedEnding(restored)).toEqual(buildPersonalizedEnding(state));
  });

  it('produces distinct personalized biographies for different paths reaching the same ending', () => {
    const gardenA = playByOptions(['b', 'b', 'a', 'a', 'd', 'a', 'd', 'a']);
    const gardenB = playByOptions(['b', 'a', 'a', 'a', 'd', 'a', 'a', 'a']);

    const resA = buildPersonalizedEnding(gardenA);
    const resB = buildPersonalizedEnding(gardenB);

    expect(resA.ending.id).toBe('ending_garden');
    expect(resB.ending.id).toBe('ending_garden');
    expect(resA.summaryLines).not.toEqual(resB.summaryLines);
    expect(resA.essays).toHaveLength(2);
    expect(resA.essays.every((e) => e.status === 'published')).toBe(true);
  });

  it('rejects out-of-order or invalid choices deterministically', () => {
    const state = createInitialState();
    expect(() => applyChoice(state, 'choice_02_a')).toThrow(/expected "stage_01"/);
    expect(() => applyChoice(state, 'choice_99_z')).toThrow(/Unknown choiceId/);
    expect(() => evaluateEnding(state)).toThrow(/before all 8 stages/);
  });

  it('preserves the verbatim 6-line common ending and PHILOSOZZY brand credit', () => {
    expect(COMMON_ENDING_LINES).toHaveLength(6);
    expect(COMMON_ENDING_VERBATIM).toBe(
      `그 어떤 철학자도\n\n  태어날 때부터 철학자는 아니었다.\n\n삶과 선택에 합당한 이유가 있고\n\n  당신만의 기준이 존재한다면\n\n그 또한 철학이고,\n\n  당신 또한 철학자다.`,
    );
    expect(BRAND_CREDIT.brand).toBe('PHILOSOZZY');
    expect(BRAND_CREDIT.tagline).toBe('Jazz thinks. Philosophy listens.');
    expect(ENDINGS).toHaveLength(4);
  });

  it('resolves ties deterministically across explicit tie-breaker tiers', () => {
    let sawFinalQuestionTie = false;
    let sawHardshipTie = false;
    let sawRecentTraitTie = false;

    const opts: readonly OptionKey[] = ['a', 'b', 'c', 'd'];
    // Sample structured space until all three active tie-break tiers are exercised
    outer: for (const o1 of opts) {
      for (const o2 of opts) {
        for (const o3 of opts) {
          for (const o4 of opts) {
            for (const o5 of opts) {
              for (const o6 of opts) {
                for (const o7 of opts) {
                  for (const o8 of opts) {
                    const state = playByOptions([o1, o2, o3, o4, o5, o6, o7, o8]);
                    const evaluation = evaluateEnding(state);
                    if (evaluation.tieBreakReason === 'final_question') sawFinalQuestionTie = true;
                    if (evaluation.tieBreakReason === 'hardship_advice') sawHardshipTie = true;
                    if (evaluation.tieBreakReason === 'recent_trait') sawRecentTraitTie = true;
                    expect(evaluation.tieBreakReason).not.toBe('canonical_order');
                    if (sawFinalQuestionTie && sawHardshipTie && sawRecentTraitTie) {
                      break outer;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    expect(sawFinalQuestionTie).toBe(true);
    expect(sawHardshipTie).toBe(true);
    expect(sawRecentTraitTie).toBe(true);
  });
});
