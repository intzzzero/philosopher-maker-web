import {
  CHOICES_BY_ID,
  CHOICES_BY_STAGE,
  ENDINGS,
  ENDINGS_BY_ID,
  PROPS_BY_ID,
  STAGES,
} from '../data/index';
import {
  ENDING_IDS,
  PROP_SLOT_IDS,
  TRAIT_IDS,
  type ChoiceDefinition,
  type ChoiceHistoryEntry,
  type EndingDefinition,
  type EndingEvaluation,
  type EndingId,
  type EndingProfileFacts,
  type GameState,
  type PersonalizedEnding,
  type RoomPropState,
  type RoomState,
  type SerializedRun,
  type StageDefinition,
  type TensionKind,
  type TieBreakReason,
  type TraitId,
  type TraitScores,
} from './types';
import { assembleSummary } from './summary';

const TOP_TWO_PAIR_BONUS = 240;
const HARDSHIP_TRAIT_BONUS = 35;
const FINAL_QUESTION_TRAIT_BONUS = 55;
const HARMONY_SYNTHESIS_SCORE = 5000;

function createZeroTraits(): TraitScores {
  return {
    freedom: 0,
    reason: 0,
    experience: 0,
    skepticism: 0,
    temperance: 0,
    solidarity: 0,
  };
}

export function createInitialState(): GameState {
  return {
    version: 1,
    currentStageIndex: 0,
    completed: false,
    traits: createZeroTraits(),
    experienceTags: {},
    propSlots: {},
    history: [],
  };
}

export function getCurrentStage(state: GameState): StageDefinition | null {
  if (state.completed || state.currentStageIndex >= STAGES.length) {
    return null;
  }
  return STAGES[state.currentStageIndex] ?? null;
}

export function getAvailableChoices(state: GameState): readonly ChoiceDefinition[] {
  const stage = getCurrentStage(state);
  if (!stage) return [];
  return CHOICES_BY_STAGE[stage.id];
}

/**
 * Ranks traits deterministically by score descending, then most recent reinforcement,
 * then canonical TRAIT_IDS order.
 */
export function rankTraits(
  traits: Readonly<TraitScores>,
  history: readonly ChoiceHistoryEntry[],
): readonly TraitId[] {
  const lastReinforcedIndex: Record<TraitId, number> = {
    freedom: -1,
    reason: -1,
    experience: -1,
    skepticism: -1,
    temperance: -1,
    solidarity: -1,
  };

  history.forEach((entry, idx) => {
    const choice = CHOICES_BY_ID[entry.choiceId];
    if (!choice) return;
    for (const trait of TRAIT_IDS) {
      if ((choice.traits[trait] ?? 0) > 0) {
        lastReinforcedIndex[trait] = idx;
      }
    }
  });

  return [...TRAIT_IDS].sort((a, b) => {
    const scoreDiff = traits[b] - traits[a];
    if (scoreDiff !== 0) return scoreDiff;
    const recentDiff = lastReinforcedIndex[b] - lastReinforcedIndex[a];
    if (recentDiff !== 0) return recentDiff;
    return TRAIT_IDS.indexOf(a) - TRAIT_IDS.indexOf(b);
  });
}

function getEarlyTraitTotals(history: readonly ChoiceHistoryEntry[]): {
  traits: TraitScores;
  earlyHistory: readonly ChoiceHistoryEntry[];
} {
  const earlyHistory = history.slice(0, 4);
  const traits = createZeroTraits();
  for (const entry of earlyHistory) {
    const choice = CHOICES_BY_ID[entry.choiceId];
    if (!choice) continue;
    for (const trait of TRAIT_IDS) {
      traits[trait] += choice.traits[trait] ?? 0;
    }
  }
  return { traits, earlyHistory };
}

export function detectTension(state: GameState, choice: ChoiceDefinition): TensionKind {
  const stage = STAGES.find((s) => s.id === choice.stageId);
  if (!stage || !stage.supportsTension) {
    return 'none';
  }

  const { traits: earlyTraits, earlyHistory } = getEarlyTraitTotals(state.history);
  const rankedEarly = rankTraits(earlyTraits, earlyHistory);
  const earlyTopTwo = new Set<TraitId>(rankedEarly.slice(0, 2));

  return earlyTopTwo.has(choice.primaryTrait) ? 'deepen' : 'pushback';
}

export function applyChoice(state: GameState, choiceId: string): GameState {
  const stage = getCurrentStage(state);
  if (!stage) {
    throw new Error('Cannot apply choice: game run is already completed.');
  }

  const choice = CHOICES_BY_ID[choiceId];
  if (!choice) {
    throw new Error(`Unknown choiceId: "${choiceId}".`);
  }
  if (choice.stageId !== stage.id) {
    throw new Error(
      `Choice "${choiceId}" belongs to "${choice.stageId}", expected "${stage.id}".`,
    );
  }

  const nextTraits: TraitScores = { ...state.traits };
  for (const trait of TRAIT_IDS) {
    nextTraits[trait] += choice.traits[trait] ?? 0;
  }

  const tensionKind = detectTension(state, choice);
  const reactionText =
    tensionKind === 'pushback' && choice.tensionReply ? choice.tensionReply : choice.childReply;

  const nextPropSlots = { ...state.propSlots };
  if (stage.propSlot && choice.propId) {
    nextPropSlots[stage.propSlot] = choice.propId;
  }

  const nextHistoryEntry: ChoiceHistoryEntry = {
    stageId: stage.id,
    choiceId: choice.id,
    age: stage.age,
    locationId: choice.locationId,
    experienceCategory: stage.category,
    experienceTag: choice.experienceTag,
    propId: choice.propId,
    tensionKind,
    reactionText,
  };

  const nextStageIndex = state.currentStageIndex + 1;

  return {
    version: 1,
    currentStageIndex: nextStageIndex,
    completed: nextStageIndex >= STAGES.length,
    traits: nextTraits,
    experienceTags: {
      ...state.experienceTags,
      [stage.category]: choice.experienceTag,
    },
    propSlots: nextPropSlots,
    history: [...state.history, nextHistoryEntry],
  };
}

export function serializeRun(state: GameState): SerializedRun {
  return {
    version: 1,
    choiceIds: state.history.map((entry) => entry.choiceId),
  };
}

export function deserializeRun(run: SerializedRun): GameState {
  if (!run || run.version !== 1 || !Array.isArray(run.choiceIds)) {
    throw new Error('Invalid serialized run payload.');
  }
  if (run.choiceIds.length > STAGES.length) {
    throw new Error(`Serialized run has too many choices (${run.choiceIds.length}).`);
  }

  let state = createInitialState();
  for (const choiceId of run.choiceIds) {
    state = applyChoice(state, choiceId);
  }
  return state;
}

export function deriveRoomState(state: GameState): RoomState {
  const placedProps: RoomPropState[] = [];
  for (const slotId of PROP_SLOT_IDS) {
    const propId = state.propSlots[slotId];
    if (!propId) continue;
    const prop = PROPS_BY_ID[propId];
    if (!prop) continue;
    placedProps.push({
      slotId,
      propId: prop.id,
      stageId: prop.stageId,
      choiceId: prop.choiceId,
      age: prop.age,
      name: prop.name,
      inspectMemory: prop.inspectMemory,
    });
  }

  if (state.completed) {
    return {
      age: 30,
      seasonProgress: 8,
      scene: 'room',
      locationId: 'study',
      props: placedProps,
      treeGrowthStage: 4,
      characterGrowthStage: 3,
    };
  }

  const stage = STAGES[state.currentStageIndex] ?? STAGES[0]!;
  const treeGrowthStage: 0 | 1 | 2 | 3 | 4 =
    stage.index <= 1 ? 0 : stage.index <= 3 ? 1 : stage.index <= 5 ? 2 : 3;
  const characterGrowthStage: 0 | 1 | 2 | 3 =
    stage.age <= 10 ? 0 : stage.age <= 14 ? 1 : 2;

  return {
    age: stage.age,
    seasonProgress: stage.index,
    scene: stage.scene,
    locationId: stage.locationId,
    props: placedProps,
    treeGrowthStage,
    characterGrowthStage,
  };
}

function getEffectiveTopTwoTraitSet(
  traits: Readonly<TraitScores>,
  ranked: readonly TraitId[],
): Set<TraitId> {
  const secondScore = traits[ranked[1]!];
  const topSet = new Set<TraitId>();
  for (const trait of ranked) {
    if (traits[trait] >= secondScore) {
      topSet.add(trait);
    }
  }
  return topSet;
}

function resolveTie(
  tiedIds: readonly EndingId[],
  state: GameState,
): { endingId: EndingId; reason: TieBreakReason } {
  const tiedSet = new Set<EndingId>(tiedIds);

  // Tier 1: 24yo final question primary/secondary trait match
  const stage8Entry = state.history.find((h) => h.stageId === 'stage_08');
  const stage8Choice = stage8Entry ? CHOICES_BY_ID[stage8Entry.choiceId] : undefined;
  if (stage8Choice) {
    const exact8 = tiedIds.filter((id) => {
      const [a, b] = ENDINGS_BY_ID[id].signatureTraits;
      return (
        (a === stage8Choice.primaryTrait && b === stage8Choice.secondaryTrait) ||
        (b === stage8Choice.primaryTrait && a === stage8Choice.secondaryTrait)
      );
    });
    if (exact8.length === 1) {
      return { endingId: exact8[0]!, reason: 'final_question' };
    }
    const primary8 = tiedIds.filter((id) =>
      ENDINGS_BY_ID[id].signatureTraits.includes(stage8Choice.primaryTrait),
    );
    if (primary8.length === 1) {
      return { endingId: primary8[0]!, reason: 'final_question' };
    }
  }

  // Tier 2: 18yo hardship advice primary trait match
  const stage6Entry = state.history.find((h) => h.stageId === 'stage_06');
  const stage6Choice = stage6Entry ? CHOICES_BY_ID[stage6Entry.choiceId] : undefined;
  if (stage6Choice) {
    const primary6 = tiedIds.filter((id) =>
      ENDINGS_BY_ID[id].signatureTraits.includes(stage6Choice.primaryTrait),
    );
    if (primary6.length === 1) {
      return { endingId: primary6[0]!, reason: 'hardship_advice' };
    }
  }

  // Tier 3: Most recently reinforced primary trait across stages 8 -> 1
  for (let i = state.history.length - 1; i >= 0; i--) {
    const entry = state.history[i];
    const choice = entry ? CHOICES_BY_ID[entry.choiceId] : undefined;
    if (!choice) continue;

    const matchingEndings = tiedIds.filter((endingId) =>
      ENDINGS_BY_ID[endingId].signatureTraits.includes(choice.primaryTrait),
    );
    if (matchingEndings.length === 1) {
      return { endingId: matchingEndings[0]!, reason: 'recent_trait' };
    }
  }

  // Tier 4: Fixed canonical ending order fallback
  for (const canonicalId of ENDING_IDS) {
    if (tiedSet.has(canonicalId)) {
      return { endingId: canonicalId, reason: 'canonical_order' };
    }
  }

  return { endingId: tiedIds[0]!, reason: 'canonical_order' };
}

export function evaluateEnding(state: GameState): EndingEvaluation {
  if (!state.completed) {
    throw new Error('Cannot evaluate ending before all 8 stages are completed.');
  }

  const rankedTraits = rankTraits(state.traits, state.history);
  const topTraits: readonly [TraitId, TraitId] = [rankedTraits[0]!, rankedTraits[1]!];
  const topTwoSet = getEffectiveTopTwoTraitSet(state.traits, rankedTraits);

  const stage6Entry = state.history.find((h) => h.stageId === 'stage_06');
  const stage6Choice = stage6Entry ? CHOICES_BY_ID[stage6Entry.choiceId] : undefined;
  const stage8Entry = state.history.find((h) => h.stageId === 'stage_08');
  const stage8Choice = stage8Entry ? CHOICES_BY_ID[stage8Entry.choiceId] : undefined;

  const maxTraitVal = state.traits[rankedTraits[0]!];
  const minTraitVal = state.traits[rankedTraits[5]!];
  const isBalancedHarmony = maxTraitVal - minTraitVal <= 3 && maxTraitVal <= 6;

  const scores = Object.fromEntries(ENDING_IDS.map((id) => [id, 0])) as Record<EndingId, number>;

  for (const ending of ENDINGS) {
    if (ending.isBalancedSynthesis) {
      scores[ending.id] = isBalancedHarmony ? HARMONY_SYNTHESIS_SCORE : 0;
      continue;
    }

    const [sigA, sigB] = ending.signatureTraits;
    let score = state.traits[sigA] * 110 + state.traits[sigB] * 110;

    if (topTwoSet.has(sigA) && topTwoSet.has(sigB)) {
      score += TOP_TWO_PAIR_BONUS;
    }

    if (stage6Choice && (stage6Choice.primaryTrait === sigA || stage6Choice.primaryTrait === sigB)) {
      score += HARDSHIP_TRAIT_BONUS;
    }

    if (stage8Choice && (stage8Choice.primaryTrait === sigA || stage8Choice.primaryTrait === sigB)) {
      score += FINAL_QUESTION_TRAIT_BONUS;
    }

    scores[ending.id] = score;
  }

  const maxScore = Math.max(...ENDING_IDS.map((id) => scores[id]));
  const tiedEndingIds = ENDING_IDS.filter((id) => scores[id] === maxScore);

  let endingId: EndingId;
  let tieBreakReason: TieBreakReason;

  if (tiedEndingIds.length === 1) {
    endingId = tiedEndingIds[0]!;
    tieBreakReason = 'none';
  } else {
    const resolved = resolveTie(tiedEndingIds, state);
    endingId = resolved.endingId;
    tieBreakReason = resolved.reason;
  }

  const hadTension = state.history.some((entry) => entry.tensionKind === 'pushback');

  return {
    endingId,
    scores,
    topTraits,
    tieBreakReason,
    tiedEndingIds,
    hadTension,
  };
}

function buildProfileFacts(state: GameState, ending: EndingDefinition): EndingProfileFacts {
  const hobbyEntry = state.history.find((h) => h.stageId === 'stage_03');
  const hobbyChoice = hobbyEntry ? CHOICES_BY_ID[hobbyEntry.choiceId] : undefined;

  const teacher1Entry = state.history.find((h) => h.stageId === 'stage_01');
  const teacher2Entry = state.history.find((h) => h.stageId === 'stage_05');
  const teacher1 = teacher1Entry ? CHOICES_BY_ID[teacher1Entry.choiceId] : undefined;
  const teacher2 = teacher2Entry ? CHOICES_BY_ID[teacher2Entry.choiceId] : undefined;

  let chosenTeacher = teacher1 ?? teacher2;
  if (teacher1 && teacher2) {
    const sigSet = new Set<TraitId>(ending.signatureTraits);
    const t1Match = (sigSet.has(teacher1.primaryTrait) ? 2 : 0) + (sigSet.has(teacher1.secondaryTrait) ? 1 : 0);
    const t2Match = (sigSet.has(teacher2.primaryTrait) ? 2 : 0) + (sigSet.has(teacher2.secondaryTrait) ? 1 : 0);
    chosenTeacher = t2Match > t1Match ? teacher2 : teacher1;
  }

  return {
    representativeBook: ending.representativeBook,
    lifelongHobby: hobbyChoice?.cardLabel ?? '정원 가꾸기',
    influentialTeacher: chosenTeacher?.cardLabel ?? '늙은 정원사',
  };
}

export function buildPersonalizedEnding(state: GameState): PersonalizedEnding {
  const evaluation = evaluateEnding(state);
  const ending = ENDINGS_BY_ID[evaluation.endingId];
  const summaryLines = assembleSummary(state, evaluation);
  const profileFacts = buildProfileFacts(state, ending);
  const roomState = deriveRoomState(state);

  return {
    ending,
    evaluation,
    summaryLines,
    profileFacts,
    roomState,
  };
}
