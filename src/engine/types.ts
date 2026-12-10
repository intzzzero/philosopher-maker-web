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

export const TRAIT_LABELS_KO: Readonly<Record<TraitId, string>> = {
  freedom: '자유',
  reason: '이성',
  experience: '경험',
  skepticism: '회의',
  temperance: '절제',
  solidarity: '연대',
};

export const LOCATION_IDS = [
  'study',
  'library',
  'square',
  'lakeside',
  'meadow',
  'forest',
  'school_corridor',
  'train_platform',
] as const;

export type LocationId = (typeof LOCATION_IDS)[number];

export interface LocationDefinition {
  readonly id: LocationId;
  readonly name: string;
  readonly subtitle: string;
  readonly imagePath: string;
}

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
  'ending_wanderer',
  'ending_question',
  'ending_architect',
  'ending_agora',
  'ending_craft',
  'ending_silence',
  'ending_bridge',
  'ending_hearth',
  'ending_lantern',
  'ending_horizon',
  'ending_memory',
  'ending_harmony',
] as const;

export type EndingId = (typeof ENDING_IDS)[number];

export const PHILOSOPHER_IDS = [
  'socrates', 'heraclitus', 'aristotle', 'diogenes', 'epicurus', 'lucretius', 'pyrrho',
  'sextus_empiricus', 'cicero', 'seneca', 'epictetus', 'marcus_aurelius', 'buddha',
  'confucius', 'mencius', 'laozi', 'zhuangzi', 'montaigne', 'descartes', 'spinoza', 'leibniz',
  'locke', 'hume', 'rousseau', 'kant', 'mill', 'kierkegaard', 'emerson', 'thoreau', 'marx',
  'nietzsche', 'william_james', 'dewey', 'husserl', 'mead', 'polanyi', 'sartre', 'arendt',
  'merleau_ponty', 'simone_weil', 'camus', 'adorno', 'popper', 'levinas', 'rawls',
  // Kindred spirits beyond academic philosophy (writers, artists, scientists, musicians)
  'tasha_tudor', 'emily_dickinson', 'marie_curie', 'vermeer', 'matsuo_basho', 'richard_feynman',
  'js_bach', 'jane_jacobs', 'leonardo_da_vinci', 'john_cage', 'saint_exupery', 'baek_seok',
  'george_orwell', 'rachel_carson', 'yun_dong_ju', 'bill_evans',
] as const;

export type PhilosopherId = (typeof PHILOSOPHER_IDS)[number];

export interface PhilosopherDefinition {
  readonly id: PhilosopherId;
  readonly nameKo: string;
  readonly nameEn: string;
  /** 96×96 pixel portrait used in the ending portrait row (null when not shown in any ending) */
  readonly portraitPath: string | null;
}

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
  readonly locationId: LocationId;
  readonly startTimeOfDay: number; // 0..1 (0=midnight, 0.25=dawn, 0.5=noon, 0.75=dusk)
  readonly category: ExperienceCategory;
  readonly topic: string;
  readonly prompt: string;
  /** Spoken philosophical question asked by the virtual child to the player */
  readonly childQuestion: string;
  readonly propSlot: PropSlotId | null;
  readonly supportsTension: boolean;
}

export interface ChoiceDefinition {
  readonly id: string;
  readonly stageId: StageId;
  readonly optionKey: OptionKey;
  readonly label: string;
  /** Destination location visited during this activity / schedule beat */
  readonly locationId: LocationId;
  /** Short crisp label naming the idea the guardian passed on (used on the ending card) */
  readonly cardLabel: string;
  /** Real thinker whose documented position this answer paraphrases */
  readonly thinkerId: PhilosopherId;
  /** Short Korean citation shown after the choice, e.g. '데카르트, 『성찰』 제2성찰' */
  readonly source: string;
  readonly primaryTrait: TraitId;
  readonly secondaryTrait: TraitId;
  readonly traits: Readonly<Partial<Record<TraitId, number>>>;
  readonly experienceTag: string;
  readonly propId: string | null;
  readonly endingResonance: EndingId | null;
  /** Child's spoken reply to the player's answer/guidance */
  readonly childReply: string;
  /** Child's pushback/variation reply at ages 16 & 18 when guidance diverges from early traits */
  readonly tensionReply?: string;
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
  /** Philosophical tradition / school subtitle shown under the title (e.g. '에피쿠로스주의적 사상') */
  readonly schoolSubtitle: string;
  /** Newly authored signature quote shown in the dark inset box on the result card */
  readonly attitudeSentence: string;
  /** Representative book title authored by this philosopher */
  readonly representativeBook: string;
  /** Two concise life-story paragraphs shown on the ending card */
  readonly bioParagraphs: readonly [string, string];
  /** Dedicated painterly philosopher portrait illustration path */
  readonly illustrationPath: string;
  readonly signatureTraits: readonly [TraitId, TraitId];
  readonly isBalancedSynthesis?: boolean;
  /** Integer weights scaled x100 to guarantee deterministic tie evaluation. */
  readonly affinityWeights: Readonly<EndingAffinityWeights>;
  readonly roomSeason: EndingSeasonId;
  readonly roomSeasonLabel: string;
  readonly locationId: LocationId;
  /** 2–3 real philosophers of the tradition this ending resembles (portrait row) */
  readonly philosopherIds: readonly PhilosopherId[];
  readonly summaryOpening: string;
  readonly summaryClosing: string;
}

export interface ChoiceHistoryEntry {
  readonly stageId: StageId;
  readonly choiceId: string;
  readonly age: number;
  readonly locationId: LocationId;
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
  readonly locationId: LocationId;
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

export interface EndingProfileFacts {
  readonly representativeBook: string;
  /** The idea from the age-8 answer (stage_01 cardLabel) */
  readonly firstAnswer: string;
  /** Name of the thinker behind the history answer that best matches the ending */
  readonly influentialThinker: string;
}

export interface PersonalizedEnding {
  readonly ending: EndingDefinition;
  readonly evaluation: EndingEvaluation;
  readonly summaryLines: readonly string[];
  readonly profileFacts: EndingProfileFacts;
  readonly roomState: RoomState;
}
