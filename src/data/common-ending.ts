/**
 * Verbatim 6-line common ending text from docs/plan/PLAN_v2.md §7.
 * DO NOT alter any word, particle, indentation, or line break.
 */

export const COMMON_ENDING_LINES = [
  '그 어떤 철학자도',
  '  태어날 때부터 철학자는 아니었다.',
  '삶과 선택에 합당한 이유가 있고',
  '  당신만의 기준이 존재한다면',
  '그 또한 철학이고,',
  '  당신 또한 철학자다.',
] as const;

export const COMMON_ENDING_VERBATIM = `그 어떤 철학자도

  태어날 때부터 철학자는 아니었다.

삶과 선택에 합당한 이유가 있고

  당신만의 기준이 존재한다면

그 또한 철학이고,

  당신 또한 철학자다.`;

export const COMMON_ENDING_CODA_LINES = [
  '스스로 겪고 깨우치며 살아온 날들에는',
  '  저마다의 철학이 깃든다.',
] as const;

export const COMMON_ENDING_CODA = COMMON_ENDING_CODA_LINES.join('\n');

export const BRAND_CREDIT = {
  brand: 'PHILOSOZZY',
  tagline: 'Jazz thinks. Philosophy listens.',
  homeUrl: 'https://philosozzy.com/',
  gameTitleKo: '철학자 키우기',
  gameTitleEn: 'PHILOSOPHER MAKER',
  ridiLicenseNotice: '이 사이트는 리디주식회사의 RIDIBatang을 사용합니다.',
} as const;
