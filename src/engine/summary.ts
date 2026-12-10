import { CHOICES_BY_ID, ENDINGS_BY_ID } from '../data/index';
import type { EndingEvaluation, GameState } from './types';

/**
 * Pure Korean particle helper: returns '과' if final syllable has a batchim, else '와'.
 */
function withGwaWa(phrase: string): string {
  const trimmed = phrase.trim();
  const lastChar = trimmed.charCodeAt(trimmed.length - 1);
  if (lastChar >= 0xac00 && lastChar <= 0xd7a3) {
    const hasBatchim = (lastChar - 0xac00) % 28 !== 0;
    return `${trimmed}${hasBatchim ? '과' : '와'}`;
  }
  return `${trimmed}와`;
}

/**
 * Pure Korean particle helper: returns '은' if final syllable has a batchim, else '는'.
 */
function withEunNeun(phrase: string): string {
  const trimmed = phrase.trim();
  const lastChar = trimmed.charCodeAt(trimmed.length - 1);
  if (lastChar >= 0xac00 && lastChar <= 0xd7a3) {
    const hasBatchim = (lastChar - 0xac00) % 28 !== 0;
    return `${trimmed}${hasBatchim ? '은' : '는'}`;
  }
  return `${trimmed}는`;
}

/**
 * Pure Korean particle helper: returns '이' if final syllable has a batchim, else '가'.
 */
function withIGa(phrase: string): string {
  const trimmed = phrase.trim();
  const lastChar = trimmed.charCodeAt(trimmed.length - 1);
  if (lastChar >= 0xac00 && lastChar <= 0xd7a3) {
    const hasBatchim = (lastChar - 0xac00) % 28 !== 0;
    return `${trimmed}${hasBatchim ? '이' : '가'}`;
  }
  return `${trimmed}가`;
}

/**
 * Assembles a 4-line personalized 30-year-old biography combining the resolved ending
 * with concrete picks from ages 10, 12, 18, and 20.
 * Never diagnoses the player's personality; tells the story of the grown character.
 */
export function assembleSummary(
  state: GameState,
  evaluation: EndingEvaluation,
): readonly string[] {
  const ending = ENDINGS_BY_ID[evaluation.endingId];

  const firstEntry = state.history.find((h) => h.stageId === 'stage_01');
  const bookEntry = state.history.find((h) => h.stageId === 'stage_02');
  const hobbyEntry = state.history.find((h) => h.stageId === 'stage_03');
  const hardshipEntry = state.history.find((h) => h.stageId === 'stage_06');
  const worldEntry = state.history.find((h) => h.stageId === 'stage_07');

  const firstCardLabel = firstEntry ? CHOICES_BY_ID[firstEntry.choiceId]?.cardLabel : undefined;
  const bookFragment = bookEntry ? CHOICES_BY_ID[bookEntry.choiceId]?.summaryFragment : undefined;
  const hobbyFragment = hobbyEntry
    ? CHOICES_BY_ID[hobbyEntry.choiceId]?.summaryFragment
    : undefined;
  const hardshipFragment = hardshipEntry
    ? CHOICES_BY_ID[hardshipEntry.choiceId]?.summaryFragment
    : undefined;
  const worldFragment = worldEntry
    ? CHOICES_BY_ID[worldEntry.choiceId]?.summaryFragment
    : undefined;

  const lines: string[] = [ending.summaryOpening];

  if (bookFragment && hobbyFragment) {
    const firstLead = firstCardLabel ? `여덟 살 봄의 ‘${firstCardLabel}’ 뒤로, ` : '';
    lines.push(
      `${firstLead}${withGwaWa(bookFragment)} ${withEunNeun(hobbyFragment)} 아직도 마음 한쪽에 남아 있다.`,
    );
  }

  if (hardshipFragment && worldFragment) {
    const turnConnector = evaluation.hadTension
      ? '어릴 적 배운 생각과 스스로 부딪히기도 했지만,'
      : '지나온 계절이 차곡차곡 이어지며,';
    lines.push(
      `${turnConnector} ${withGwaWa(hardshipFragment)} ${withIGa(worldFragment)} 지금의 태도를 만들었다.`,
    );
  }

  lines.push(ending.summaryClosing);

  return lines;
}
