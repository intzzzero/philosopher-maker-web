import type { EndingDefinition, EndingId } from '../engine/types';

/**
 * MVP 4 representative endings.
 * Each combines a poetic title + a newly authored PHILOSOZZY-style living attitude sentence
 * + verified published essay links.
 */
export const ENDINGS: readonly EndingDefinition[] = [
  {
    id: 'ending_garden',
    title: '정원의 철학자',
    attitudeSentence:
      '거창한 성취가 없는 날에도, 볕이 드는 자리 하나와 오늘의 식사로 충분하다.',
    signatureTraits: ['temperance', 'experience'],
    affinityWeights: {
      freedom: 25,
      reason: 0,
      experience: 100,
      skepticism: 0,
      temperance: 110,
      solidarity: 15,
    },
    roomSeason: 'spring_return',
    roomSeasonLabel: '다시 돌아온 봄 아침',
    roomAtmosphere: '창가 화분과 찻잔, 여백이 넉넉한 서재',
    summaryOpening:
      '서른 살의 봄 아침, 굵어진 창밖 나무 아래로 여덟 살 때와 닮은 볕이 다시 들어온다.',
    summaryClosing:
      '남들보다 빨리 채우려 애쓰는 대신, 지금 손에 닿는 온기와 빈 자리를 남길 줄 아는 어른이 되었다.',
    essayIds: ['PZ-2026-034', 'PZ-2026-032'],
  },
  {
    id: 'ending_solitude',
    title: '고독의 철학자',
    attitudeSentence:
      '혼자서 온전히 설 수 있을 때, 누군가와 나란히 앉는 일도 숨이 막히지 않는다.',
    signatureTraits: ['freedom', 'temperance'],
    affinityWeights: {
      freedom: 120,
      reason: 0,
      experience: 0,
      skepticism: 35,
      temperance: 90,
      solidarity: 0,
    },
    roomSeason: 'winter_dawn',
    roomSeasonLabel: '새벽녘 열린 창가',
    roomAtmosphere: '스탠드 하나와 열린 창, 의자 하나가 놓인 방',
    summaryOpening:
      '서른 살의 새벽녘, 불을 켠 스탠드 아래로 찬 공기와 멀리 깨어나는 마을 불빛이 겹쳐 든다.',
    summaryClosing:
      '세상에서 도망치지 않으면서도, 어디서든 자기 의자 하나쯤은 펼 수 있는 사람으로 자랐다.',
    essayIds: ['PZ-2026-046', 'PZ-2026-021'],
  },
  {
    id: 'ending_reason',
    title: '이성의 철학자',
    attitudeSentence:
      '내가 틀렸을 수도 있다는 말을 늘 주머니에 넣어둔 채, 끝까지 따져 묻는다.',
    signatureTraits: ['reason', 'skepticism'],
    affinityWeights: {
      freedom: 0,
      reason: 115,
      experience: 0,
      skepticism: 115,
      temperance: 15,
      solidarity: 0,
    },
    roomSeason: 'autumn_clear',
    roomSeasonLabel: '맑고 투명한 가을 오후',
    roomAtmosphere: '메모가 빼곡한 책상과 오래된 책장이 서 있는 방',
    summaryOpening:
      '서른 살의 맑은 가을 오후, 길게 기운 햇살이 메모와 오래된 책등 사이를 천천히 훑고 지나간다.',
    summaryClosing:
      '쉽게 결론을 닫아두지 않고, 낯선 시선 앞에서도 질문을 멈추지 않는 사람이 되었다.',
    essayIds: ['PZ-2026-037', 'PZ-2026-024'],
  },
  {
    id: 'ending_everyday',
    title: '일상의 철학자',
    attitudeSentence:
      '앞이 잘 안 보일 때는 먼 지도 대신 오늘의 보폭과 사소한 감각부터 챙긴다.',
    signatureTraits: ['experience', 'solidarity'],
    affinityWeights: {
      freedom: 0,
      reason: 25,
      experience: 100,
      skepticism: 0,
      temperance: 0,
      solidarity: 115,
    },
    roomSeason: 'summer_after_rain',
    roomSeasonLabel: '비 갠 뒤의 여름 아침',
    roomAtmosphere: '신발과 우산, 매일 쓰는 일기장이 놓인 창가 방',
    summaryOpening:
      '서른 살, 소나기가 갠 여름 아침 창가에는 마른 우산과 매일 열어 보는 일기장이 나란히 놓여 있다.',
    summaryClosing:
      '거창한 해답을 기다리기보다 오늘 만나는 얼굴과 발밑 한 걸음을 챙기며 살아가는 어른이 되었다.',
    essayIds: ['PZ-2026-022', 'PZ-2026-018'],
  },
] as const;

export const ENDINGS_BY_ID: Readonly<Record<EndingId, EndingDefinition>> = Object.fromEntries(
  ENDINGS.map((ending) => [ending.id, ending]),
) as Readonly<Record<EndingId, EndingDefinition>>;
