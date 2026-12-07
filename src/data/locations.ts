import type { LocationDefinition, LocationId } from '../engine/types';

export const LOCATIONS: readonly LocationDefinition[] = [
  {
    id: 'study',
    name: '창가 서재',
    subtitle: '계절이 쌓이는 집 안의 방',
    imagePath: '/pixel/scenes/scene_study.png',
  },
  {
    id: 'library',
    name: '오래된 도서관',
    subtitle: '높은 아치와 종이 냄새가 머무는 곳',
    imagePath: '/pixel/scenes/scene_library.png',
  },
  {
    id: 'square',
    name: '마을 광장',
    subtitle: '사람들의 목소리와 하루가 모이는 곳',
    imagePath: '/pixel/scenes/scene_square.png',
  },
  {
    id: 'lakeside',
    name: '호숫가',
    subtitle: '물결에 마음을 비춰 보는 잔잔한 자리',
    imagePath: '/pixel/scenes/scene_lakeside.png',
  },
  {
    id: 'meadow',
    name: '바람 부는 들판',
    subtitle: '시야가 멀리까지 트이는 언덕 너머',
    imagePath: '/pixel/scenes/scene_meadow.png',
  },
  {
    id: 'forest',
    name: '숲속 산책로',
    subtitle: '나무 그늘 아래 걸음을 맞추는 오솔길',
    imagePath: '/pixel/scenes/scene_forest.png',
  },
] as const;

export const LOCATIONS_BY_ID: Readonly<Record<LocationId, LocationDefinition>> = Object.fromEntries(
  LOCATIONS.map((loc) => [loc.id, loc]),
) as Readonly<Record<LocationId, LocationDefinition>>;
