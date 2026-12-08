#!/usr/bin/env tsx
/**
 * Prose hygiene, length guard, 16-ending completeness, and verbatim common-ending linter.
 */

import { CONVERSATIONS } from '../src/data/conversations';
import { LOCATION_IDS, type ChoiceDefinition } from '../src/engine/types';
import { PHILOSOPHERS,
  BRAND_CREDIT,
  CHOICES,
  COMMON_ENDING_LINES,
  COMMON_ENDING_VERBATIM,
  ENDINGS,
  LOCATIONS,
  PROPS,
  STAGES,
} from '../src/data/index';

const BANNED_PHRASES: readonly string[] = [
  '서늘한',
  '단정한',
  '정직한',
  '마음의 결',
  '사유의 결',
  '단단한 태도',
  '단단한 결심',
  '그러므로 우리는',
  '해야 한다',
  '진정한 철학이란',
  '성격입니다',
  '유형입니다',
  '당신은 이런 사람',
  '당신은 ~한 사람',
];

const FILLER_ADVERBS: readonly string[] = ['조용히', '가만히', '슬그머니', '손쉽게'];

const EXPECTED_COMMON_ENDING = `그 어떤 철학자도

  태어날 때부터 철학자는 아니었다.

삶과 선택에 합당한 이유가 있고

  당신만의 기준이 존재한다면

그 또한 철학이고,

  당신 또한 철학자다.`;

const errors: string[] = [];
const warnings: string[] = [];

function checkText(location: string, text: string, maxLen?: number): void {
  for (const phrase of BANNED_PHRASES) {
    if (text.includes(phrase)) {
      errors.push(`[banned] ${location} contains "${phrase}": ${text}`);
    }
  }
  for (const adverb of FILLER_ADVERBS) {
    if (text.includes(adverb)) {
      warnings.push(`[adverb] ${location} contains filler adverb "${adverb}": ${text}`);
    }
  }
  if (maxLen !== undefined && text.length > maxLen) {
    errors.push(`[length] ${location} is ${text.length} chars (max ${maxLen}): ${text}`);
  }
}

// 1. Common ending verbatim check
if (COMMON_ENDING_VERBATIM !== EXPECTED_COMMON_ENDING) {
  errors.push('COMMON_ENDING_VERBATIM does not match verbatim 6-line text.');
}
if (COMMON_ENDING_LINES.join('\n\n') !== EXPECTED_COMMON_ENDING) {
  errors.push('COMMON_ENDING_LINES does not reconstruct verbatim 6-line text.');
}
if (BRAND_CREDIT.brand !== 'PHILOSOZZY') {
  errors.push(`Brand name must be uppercase PHILOSOZZY, found: ${BRAND_CREDIT.brand}`);
}

// 2. Locations
const locationIds = new Set(LOCATIONS.map((location) => location.id));
if (LOCATIONS.length !== LOCATION_IDS.length || LOCATION_IDS.some((id) => !locationIds.has(id))) {
  errors.push('Location catalog must cover each declared location ID exactly once.');
}

// 3. Stages (8)
for (const stage of [...STAGES, ...CONVERSATIONS]) {
  checkText(`stage:${stage.id}.prompt`, stage.prompt, 64);
  checkText(`stage:${stage.id}.childQuestion`, stage.childQuestion, 75);
  if (!stage.childQuestion.includes('?')) {
    errors.push(`[voice] stage:${stage.id}.childQuestion must be a question asked by the child.`);
  }
}

// 4. Choices (32)
if (CHOICES.length !== 32) {
  errors.push(`Expected 32 choices, found ${CHOICES.length}.`);
}
const conversationChoices = CONVERSATIONS.flatMap((scene) => scene.choices);
const allChoices: readonly (Pick<ChoiceDefinition, 'id' | 'label' | 'childReply'> &
  Partial<Pick<ChoiceDefinition, 'cardLabel' | 'tensionReply' | 'summaryFragment'>>)[] = [
    ...CHOICES, ...conversationChoices,
  ];
for (const choice of allChoices) {
  checkText(`choice:${choice.id}.label`, choice.label, 30);
  if (choice.cardLabel) checkText(`choice:${choice.id}.cardLabel`, choice.cardLabel, 24);
  checkText(`choice:${choice.id}.childReply`, choice.childReply, 72);
  if (choice.tensionReply) {
    checkText(`choice:${choice.id}.tensionReply`, choice.tensionReply, 72);
  }
  if (choice.summaryFragment) {
    checkText(`choice:${choice.id}.summaryFragment`, choice.summaryFragment, 42);
  }
  // The child answers from its own realization: no hearsay ("~래요", "~대요", "~라니"), no echo of the
  // guardian ("~하셨잖아요", "~라고 하셨"), and no philosopher name or quotation in its reply.
  const HEARSAY = /(?<!바)라니(요|까)?[ ,.]|이라니|하셨|라고 하|[「“"]/;
  // "~래요/~대요" is reported speech unless the syllable before ends in ㄹ ("만들래요", "할래요" = own intent).
  const reported = (t: string) =>
    [...t.matchAll(/(.)(대|래)요/g)].some((m) => {
      const code = (m[1] ?? '').charCodeAt(0) - 0xac00;
      return code < 0 || code > 11171 || code % 28 !== 8;
    });
  for (const [field, text] of [['childReply', choice.childReply], ['tensionReply', choice.tensionReply]] as const) {
    if (!text) continue;
    if (HEARSAY.test(text) || reported(text)) errors.push(`[voice] choice:${choice.id}.${field} sounds like hearsay or a quote: ${text}`);
    for (const philosopher of PHILOSOPHERS) {
      if (text.includes(philosopher.nameKo)) {
        errors.push(`[voice] choice:${choice.id}.${field} names ${philosopher.nameKo}: ${text}`);
      }
    }
  }
}

// 5. Props (24)
if (PROPS.length !== 24) {
  errors.push(`Expected 24 props (6 slots × 4 choices), found ${PROPS.length}.`);
}
for (const prop of PROPS) {
  checkText(`prop:${prop.id}.name`, prop.name, 24);
  checkText(`prop:${prop.id}.inspectMemory`, prop.inspectMemory, 64);
}

// 6. Endings (16 standalone philosophers)
if (ENDINGS.length !== 16) {
  errors.push(`Expected 16 philosopher endings, found ${ENDINGS.length}.`);
}
for (const ending of ENDINGS) {
  checkText(`ending:${ending.id}.title`, ending.title, 20);
  checkText(`ending:${ending.id}.schoolSubtitle`, ending.schoolSubtitle, 24);
  checkText(`ending:${ending.id}.representativeBook`, ending.representativeBook, 32);
  checkText(`ending:${ending.id}.attitudeSentence`, ending.attitudeSentence, 72);
  checkText(`ending:${ending.id}.bio[0]`, ending.bioParagraphs[0], 110);
  checkText(`ending:${ending.id}.bio[1]`, ending.bioParagraphs[1], 110);
  checkText(`ending:${ending.id}.summaryOpening`, ending.summaryOpening, 76);
  checkText(`ending:${ending.id}.summaryClosing`, ending.summaryClosing, 76);
}

if (warnings.length > 0) {
  console.warn(`Copy lint warnings (${warnings.length}):`);
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (errors.length > 0) {
  console.error(`Copy lint failed with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `Copy lint passed (${LOCATIONS.length} locations, ${STAGES.length + CONVERSATIONS.length} questions, ${CHOICES.length + conversationChoices.length} answers, ${PROPS.length} props, ${ENDINGS.length} standalone endings, verbatim 6-line common ending intact).`,
);
