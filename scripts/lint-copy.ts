#!/usr/bin/env tsx
/**
 * PHILOSOZZY prose hygiene, length guard, essay URL check, and verbatim common-ending linter.
 */

import {
  BRAND_CREDIT,
  CHOICES,
  COMMON_ENDING_LINES,
  COMMON_ENDING_VERBATIM,
  ENDINGS,
  ESSAYS,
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
  errors.push('COMMON_ENDING_VERBATIM does not match PLAN_v2.md §7 byte-for-byte.');
}
if (COMMON_ENDING_LINES.join('\n\n') !== EXPECTED_COMMON_ENDING) {
  errors.push('COMMON_ENDING_LINES does not reconstruct PLAN_v2.md §7 byte-for-byte.');
}
if (BRAND_CREDIT.brand !== 'PHILOSOZZY') {
  errors.push(`Brand name must be uppercase PHILOSOZZY, found: ${BRAND_CREDIT.brand}`);
}

// 2. Stages
for (const stage of STAGES) {
  checkText(`stage:${stage.id}.prompt`, stage.prompt, 64);
}

// 3. Choices (32)
if (CHOICES.length !== 32) {
  errors.push(`Expected 32 choices, found ${CHOICES.length}.`);
}
for (const choice of CHOICES) {
  checkText(`choice:${choice.id}.label`, choice.label, 28);
  checkText(`choice:${choice.id}.reactionDiary`, choice.reactionDiary, 70);
  if (choice.tensionReactionDiary) {
    checkText(`choice:${choice.id}.tensionReactionDiary`, choice.tensionReactionDiary, 70);
  }
  if (choice.summaryFragment) {
    checkText(`choice:${choice.id}.summaryFragment`, choice.summaryFragment, 40);
  }
}

// 4. Props (24)
if (PROPS.length !== 24) {
  errors.push(`Expected 24 props (6 slots × 4 choices), found ${PROPS.length}.`);
}
for (const prop of PROPS) {
  checkText(`prop:${prop.id}.name`, prop.name, 24);
  checkText(`prop:${prop.id}.inspectMemory`, prop.inspectMemory, 64);
}

// 5. Endings (4 MVP)
for (const ending of ENDINGS) {
  checkText(`ending:${ending.id}.title`, ending.title, 20);
  checkText(`ending:${ending.id}.attitudeSentence`, ending.attitudeSentence, 70);
  checkText(`ending:${ending.id}.summaryOpening`, ending.summaryOpening, 72);
  checkText(`ending:${ending.id}.summaryClosing`, ending.summaryClosing, 72);
}

// 6. Verified published essays
for (const essay of ESSAYS) {
  if (essay.status !== 'published') {
    errors.push(`essay:${essay.id} must have status "published".`);
  }
  const expectedUrl = `https://philosozzy.com/essays/${essay.slug}/`;
  if (essay.url !== expectedUrl) {
    errors.push(`essay:${essay.id} URL mismatch: got "${essay.url}", expected "${expectedUrl}".`);
  }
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
  `Copy lint passed (${STAGES.length} stages, ${CHOICES.length} choices, ${PROPS.length} props, ${ENDINGS.length} endings, ${ESSAYS.length} verified essays, verbatim 6-line common ending intact).`,
);
