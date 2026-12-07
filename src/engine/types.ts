/**
 * Pure TypeScript domain types for Philosopher Maker (Web Edition).
 * Zero framework, DOM, Canvas, Audio, or network dependencies.
 */

export const TRAIT_IDS = [
  'freedom',
  'reason',
  'experience',
  'skepticism',
  'temperance',
  'solidarity',
] as const;

export type TraitId = (typeof TRAIT_IDS)[number];

export type TraitScores = Record<TraitId, number>;

export const STAGE_IDS = [
  'stage_01',
  'stage_02',
  'stage_03',
  'stage_04',
  'stage_05',
  'stage_06',
  'stage_07',
  'stage_08',
] as const;

export type StageId = (typeof STAGE_IDS)[number];

export const OPTION_KEYS = ['a', 'b', 'c', 'd'] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

export const PROP_SLOT_IDS = [
  'slot_1',
  'slot_2',
  'slot_3',
  'slot_4',
  'slot_5',
  'slot_6',
] as const;

export type PropSlotId = (typeof PROP_SLOT_IDS)[number];

export const ENDING_IDS = [
  'ending_garden',
  'ending_solitude',
  'ending_reason',
  'ending_everyday',
] as const;

export type EndingId = (typeof ENDING_IDS)[number];

export type SeasonId =
  | 'spring_1'
  | 'summer_1'
  | 'autumn_1'
  | 'winter_1'
  | 'spring_2'
  | 'summer_2'
  | 'autumn_2'
  | 'winter_2';

export type EndingSeasonId =
  | 'spring_return'
  | 'winter_dawn'
  | 'autumn_clear'
  | 'summer_after_rain';

export type SceneType = 'room' | 'exterior_vacation' | 'exterior_world';

export type ExperienceCategory =
  | 'firstTeacher'
  | 'firstBook'
  | 'hobby'
  | 'vacation'
  | 'secondTeacher'
  | 'hardshipAdvice'
  | 'worldExperience'
  | 'finalQuestion';

export type TensionKind = 'none' | 'deepen' | 'pushback';

export type TieBreakReason =
  | 'none'
  | 'final_question'
  | 'hardship_advice'
  | 'recent_trait'
  | 'canonical_order';

export interface StageDefinition {
  readonly id: StageId;
  readonly index: number; // 0..7
  readonly age: number;
  readonly season: SeasonId;
  readonly seasonLabel: string;
  readonly scene: SceneType;
  readonly startTimeOfDay: number; // 0..1 (0=midnight, 0.25=dawn, 0.5=noon, 0.75=dusk)
  readonly category: ExperienceCategory;
  readonly topic: string;
  readonly prompt: string;
  readonly propSlot: PropSlotId | null;
  readonly supportsTension: boolean;
}

export interface ChoiceDefinition {
  readonly id: string;
  readonly stageId: StageId;
  readonly optionKey: OptionKey;
  readonly label: string;
  readonly primaryTrait: TraitId;
  readonly secondaryTrait: TraitId;
  readonly traits: Readonly<Partial<Record<TraitId, number>>>;
  readonly experienceTag: string;
  readonly propId: string | null;
  readonly endingResonance: EndingId | null;
  readonly reactionDiary: string;
  readonly tensionReactionDiary?: string;
  readonly summaryFragment?: string;
}

export interface PropDefinition {
  readonly id: string;
  readonly slotId: PropSlotId;
  readonly stageId: StageId;
  readonly choiceId: string;
  readonly age: number;
  readonly seasonLabel: string;
  readonly name: string;
  readonly visualHint: string;
  readonly inspectMemory: string;
}

export interface EssayReference {
  readonly id: string; // e.g. 'PZ-2026-034'
  readonly slug: string;
  readonly title: string;
  readonly url: string;
  readonly status: 'published';
}

export interface EndingAffinityWeights {
  readonly freedom: number;
  readonly reason: number;
  readonly experience: number;
  readonly skepticism: number;
  readonly temperance: number;
  readonly solidarity: number;
}

export interface EndingDefinition {
  readonly id: EndingId;
  readonly title: string;
  readonly attitudeSentence: string;
  readonly signatureTraits: readonly [TraitId, TraitId];
  /** Integer weights scaled x100 to guarantee deterministic tie evaluation. */
  readonly affinityWeights: Readonly<EndingAffinityWeights>;
  readonly roomSeason: EndingSeasonId;
  readonly roomSeasonLabel: string;
  readonly roomAtmosphere: string;
  readonly summaryOpening: string;
  readonly summaryClosing: string;
  readonly essayIds: readonly string[];
}

export interface ChoiceHistoryEntry {
  readonly stageId: StageId;
  readonly choiceId: string;
  readonly age: number;
  readonly experienceCategory: ExperienceCategory;
  readonly experienceTag: string;
  readonly propId: string | null;
  readonly tensionKind: TensionKind;
  readonly reactionText: string;
}

export interface GameState {
  readonly version: 1;
  readonly currentStageIndex: number; // 0..8 (8 === completed all 8 choices)
  readonly completed: boolean;
  readonly traits: Readonly<TraitScores>;
  readonly experienceTags: Readonly<Partial<Record<ExperienceCategory, string>>>;
  readonly propSlots: Readonly<Partial<Record<PropSlotId, string>>>;
  readonly history: readonly ChoiceHistoryEntry[];
}

export interface SerializedRun {
  readonly version: 1;
  readonly choiceIds: readonly string[];
}

export interface RoomPropState {
  readonly slotId: PropSlotId;
  readonly propId: string;
  readonly stageId: StageId;
  readonly choiceId: string;
  readonly age: number;
  readonly name: string;
  readonly inspectMemory: string;
}

export interface RoomState {
  readonly age: number;
  readonly seasonProgress: number; // 0..8
  readonly scene: SceneType;
  readonly props: readonly RoomPropState[];
  readonly treeGrowthStage: 0 | 1 | 2 | 3 | 4;
  readonly characterGrowthStage: 0 | 1 | 2 | 3; // child, teen, young_adult, adult_30
}

export interface EndingEvaluation {
  readonly endingId: EndingId;
  readonly scores: Readonly<Record<EndingId, number>>;
  readonly topTraits: readonly [TraitId, TraitId];
  readonly tieBreakReason: TieBreakReason;
  readonly tiedEndingIds: readonly EndingId[];
  readonly hadTension: boolean;
}

export interface PersonalizedEnding {
  readonly ending: EndingDefinition;
  readonly evaluation: EndingEvaluation;
  readonly summaryLines: readonly string[];
  readonly roomState: RoomState;
  readonly essays: readonly EssayReference[];
}
