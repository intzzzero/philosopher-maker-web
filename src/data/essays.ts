import type { EssayReference } from '../engine/types';

/**
 * Verified published PHILOSOZZY essays (status: published in ../philosozzy/src/content/stories/).
 * Displayed ONLY after the 6-line common ending and brand credit settle.
 */
export const ESSAYS: readonly EssayReference[] = [
  {
    id: 'PZ-2026-034',
    slug: 'even-if-nothing-was-achieved-today',
    title: '오늘 하루 아무것도 이루지 못했더라도',
    url: 'https://philosozzy.com/essays/even-if-nothing-was-achieved-today/',
    status: 'published',
  },
  {
    id: 'PZ-2026-032',
    slug: 'the-notes-left-unplayed',
    title: '왜 우리는 다 채우지 못해 안달하는가',
    url: 'https://philosozzy.com/essays/the-notes-left-unplayed/',
    status: 'published',
  },
  {
    id: 'PZ-2026-046',
    slug: 'portable-walden-chair',
    title: '도피하지 않는 고독의 자리',
    url: 'https://philosozzy.com/essays/portable-walden-chair/',
    status: 'published',
  },
  {
    id: 'PZ-2026-021',
    slug: 'after-the-lights-go-out',
    title: '불이 꺼지고 나서야 시작되는 연주',
    url: 'https://philosozzy.com/essays/after-the-lights-go-out/',
    status: 'published',
  },
  {
    id: 'PZ-2026-037',
    slug: 'not-trapped-by-knowledge',
    title: '확신이 벽이 될 때',
    url: 'https://philosozzy.com/essays/not-trapped-by-knowledge/',
    status: 'published',
  },
  {
    id: 'PZ-2026-024',
    slug: 'mood-is-weather-emotion-is-terrain',
    title: '기분은 날씨고 감정은 지형이다',
    url: 'https://philosozzy.com/essays/mood-is-weather-emotion-is-terrain/',
    status: 'published',
  },
  {
    id: 'PZ-2026-022',
    slug: 'the-freedom-of-routine',
    title: '매일 같은 시간에 앉는 사람의 자유',
    url: 'https://philosozzy.com/essays/the-freedom-of-routine/',
    status: 'published',
  },
  {
    id: 'PZ-2026-018',
    slug: 'when-you-cannot-see-ahead-look-at-your-feet',
    title: '앞이 잘 안 보일 때는 그냥 발밑만 보고 걷는다',
    url: 'https://philosozzy.com/essays/when-you-cannot-see-ahead-look-at-your-feet/',
    status: 'published',
  },
] as const;

export const ESSAYS_BY_ID: Readonly<Record<string, EssayReference>> = Object.fromEntries(
  ESSAYS.map((essay) => [essay.id, essay]),
);
