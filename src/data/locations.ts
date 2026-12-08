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
    subtitle: '높은 아치 아래 종이 냄새가 머무는 곳',
    imagePath: '/pixel/scenes/scene_library.png',
  },
  {
    id: 'square',
    name: '마을 광장',
    subtitle: '사람들의 목소리가 오가는 마을 중심',
    imagePath: '/pixel/scenes/scene_square.png',
  },
  {
    id: 'lakeside',
    name: '호숫가',
    subtitle: '잔잔한 물결을 바라보며 숨을 고르는 곳',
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
  {
    id: 'school_corridor',
    name: '학교 복도',
    subtitle: '수업이 끝나고 오후 볕이 길게 드는 곳',
    imagePath: '/pixel/scenes/scene_school_corridor.png',
  },
  {
    id: 'train_platform',
    name: '기차역 승강장',
    subtitle: '떠나는 기차와 돌아오는 기차가 서는 곳',
    imagePath: '/pixel/scenes/scene_train_platform.png',
  },
] as const;

export const LOCATIONS_BY_ID: Readonly<Record<LocationId, LocationDefinition>> = Object.fromEntries(
  LOCATIONS.map((loc) => [loc.id, loc]),
) as Readonly<Record<LocationId, LocationDefinition>>;
