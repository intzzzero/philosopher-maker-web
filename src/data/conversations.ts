import type { ChoiceDefinition, LocationId, StageId } from '../engine/types';

export interface Conversation {
  readonly id: string;
  readonly afterStageId: StageId;
  readonly age: number;
  readonly locationId: LocationId;
  readonly startTimeOfDay: number;
  readonly topic: string;
  readonly prompt: string;
  readonly childQuestion: string;
  readonly choices: readonly Pick<
    ChoiceDefinition,
    'id' | 'label' | 'childReply' | 'thinkerId' | 'source'
  >[];
}

export const CONVERSATIONS: readonly Conversation[] = [
  {
    id: 'conversation_09',
    afterStageId: 'stage_01',
    age: 9,
    locationId: 'square',
    startTimeOfDay: 0.56,
    topic: '공평하게 나누기',
    prompt: '광장 바닥에 분필로 마을을 그리다 보니, 새 분필이 몇 개 안 남았습니다.',
    childQuestion: '남은 분필은 어떻게 나눠요? 많이 그린 애랑 늦게 온 애가 똑같이 가져도 돼요?',
    choices: [
      {
        id: 'conversation_09_a',
        label: '열심히 많이 그린 친구 몫을 더 챙겨 주자',
        childReply: '그럼 집을 크게 그린 애뿐 아니라, 바닥을 혼자 치운 애 몫도 챙겨 줘야겠어요.',
        thinkerId: 'aristotle',
        source: '『니코마코스 윤리학』 V.3',
      },
      {
        id: 'conversation_09_b',
        label: '누구나 그릴 수 있게 똑같이 나눠 주자',
        childReply: '늦게 온 애도 분필을 받으니까 제 집 옆에 우체국을 그렸어요.',
        thinkerId: 'mill',
        source: '『공리주의』 제5장',
      },
      {
        id: 'conversation_09_c',
        label: '분필이 하나도 없는 친구부터 먼저 주자',
        childReply: '남은 분필을 빈손으로 서 있던 애한테 먼저 건넸어요. 제 건 조금 짧아도 괜찮았어요.',
        thinkerId: 'mencius',
        source: '『맹자』 공손추 상 6',
      },
      {
        id: 'conversation_09_d',
        label: '다음엔 네가 제일 늦을 수도 있다고 치고 나눠 봐',
        childReply: '생각해 보니 다음엔 제가 마지막에 올 수도 있어요. 제일 늦은 애 몫도 꼭 남겨 둘래요.',
        thinkerId: 'rawls',
        source: '『정의론』 §24',
      },
    ],
  },
  {
    id: 'conversation_13',
    afterStageId: 'stage_03',
    age: 13,
    locationId: 'school_corridor',
    startTimeOfDay: 0.63,
    topic: '친구에게 해 줄 말',
    prompt: '방과 후 학교 복도. 친구와 헤어지고 걸어오던 아이가 발걸음을 멈춥니다.',
    childQuestion:
      '친구가 아까 발표에서 좀 실수했는데 괜찮았냐고 물어요. 친구라면 듣기 좋은 말만 해 주는 게 맞아요?',
    choices: [
      {
        id: 'conversation_13_a',
        label: '아쉬운 점도 다정하게 말해 주는 게 친구야',
        childReply: '잘한 부분부터 짚어 주고, 목소리가 작았다고 조심스레 말했어요. 친구가 고맙다며 고개를 끄덕였어요.',
        thinkerId: 'cicero',
        source: '『우정에 관하여』 §§89–91',
      },
      {
        id: 'conversation_13_b',
        label: '진심으로 말해 주고, 받아들일지는 친구에게 맡겨',
        childReply: '한 번만 솔직하게 말해 주고 더 다그치지 않았어요. 다음 날 친구가 먼저 같이 연습하자고 했어요.',
        thinkerId: 'confucius',
        source: '『논어』 안연 23',
      },
      {
        id: 'conversation_13_c',
        label: '듣기 좋은 말보다 다른 애들 얘기도 같이 물어봐',
        childReply: '앞줄이랑 뒷줄 친구 얘기가 다르더라고요. 여러 의견을 모으니 어디를 고칠지 바로 보였어요.',
        thinkerId: 'mill',
        source: '『자유론』 제2장',
      },
      {
        id: 'conversation_13_d',
        label: '믿는 친구라면 네가 실수했던 얘기를 먼저 꺼내 봐',
        childReply: '저도 지난번에 첫 문장부터 떨렸다고 먼저 털어놨어요. 그랬더니 친구도 아쉬웠던 점을 편하게 말했어요.',
        thinkerId: 'seneca',
        source: '『루킬리우스에게 보내는 편지』 3.2–3',
      },
    ],
  },
  {
    id: 'conversation_17',
    afterStageId: 'stage_05',
    age: 17,
    locationId: 'study',
    startTimeOfDay: 0.74,
    topic: '어디까지 말해도 될까',
    prompt:
      '서재 책상 위, 친구가 실수하는 순간이 담긴 작은 사진 한 장이 책 사이에 끼워져 있습니다.',
    childQuestion:
      '친구가 실수한 사진을 반 애들이 돌려 보고 있어요. 제가 찍은 것도 아닌데 옆 반에 보여 주면 제 잘못이에요?',
    choices: [
      {
        id: 'conversation_17_a',
        label: '그 사진이 더 퍼지면 누가 상처받을지 생각해 봐',
        childReply: '사진이 옆 반까지 돌면, 그 애가 누구한테 돌려달라 해야 할지 막막할 것 같았어요.',
        thinkerId: 'mill',
        source: '『자유론』 제1장',
      },
      {
        id: 'conversation_17_b',
        label: '사진 속 친구 뜻도 안 묻고 돌려 봐선 안 되지',
        childReply: '다들 웃으며 넘겨 봤지, 정작 사진 속 친구한테는 아무도 괜찮은지 안 물어봤더라고요.',
        thinkerId: 'kant',
        source: '『윤리형이상학 정초』 제2절, AA 4:429',
      },
      {
        id: 'conversation_17_c',
        label: '네가 찍힌 사진이어도 괜찮을지 생각해 봐',
        childReply: '저라면 집에 와서도 누가 그 사진을 보고 있을까 싶어 밤새 마음이 편치 않았을 거예요.',
        thinkerId: 'confucius',
        source: '『논어』 위령공 24',
      },
      {
        id: 'conversation_17_d',
        label: '남의 실수를 굳이 옮겨 전할 필요는 없어',
        childReply: '아무 말도 보태지 않고 사진을 덮어 두었어요. 생각보다 금방 다른 얘기로 넘어가더라고요.',
        thinkerId: 'epictetus',
        source: '『엥케이리디온』 §33',
      },
    ],
  },
  {
    id: 'conversation_22',
    afterStageId: 'stage_07',
    age: 22,
    locationId: 'train_platform',
    startTimeOfDay: 0.71,
    topic: '내 하루의 값',
    prompt: '승강장에서 집으로 가는 기차를 기다리던 아이에게, 주말에도 일할 수 있느냐는 연락이 옵니다.',
    childQuestion:
      '쉬는 날에도 일하면 돈을 더 벌 수 있잖아요. 쉬고 싶다는 이유만으로 거절해도 될까요?',
    choices: [
      {
        id: 'conversation_22_a',
        label: '그 주말 하루를 어디에 쓰고 싶은지 먼저 정해 봐',
        childReply: '달력에 비어 있던 칸이 보였어요. 남의 일정으로 채우기 전에 제가 먼저 써 두고 싶어요.',
        thinkerId: 'seneca',
        source: '『인생의 짧음에 관하여』 1.3–4',
      },
      {
        id: 'conversation_22_b',
        label: '그 돈과 맞바꾸는 네 하루의 값도 따져 보자',
        childReply: '일하는 다섯 시간만 계산했는데, 오가는 시간까지 더하니 하루가 반이나 지나가더라고요.',
        thinkerId: 'thoreau',
        source: '『월든』 「경제」',
      },
      {
        id: 'conversation_22_c',
        label: '쉬는 시간에만 제대로 할 수 있는 일도 있어',
        childReply: '일 걱정을 안 해도 되는 오후가 되어서야 서랍 속 악보를 다시 꺼냈어요.',
        thinkerId: 'aristotle',
        source: '『정치학』 VIII.3',
      },
      {
        id: 'conversation_22_d',
        label: '그 돈으로 사고 싶은 게 정말 필요한지 돌아봐',
        childReply: '새 레코드판을 사고 싶어서 일하려던 거였는데, 지금 가진 판을 다시 걸어도 음악이 참 좋더라고요.',
        thinkerId: 'epicurus',
        source: '「메노이케우스에게 보내는 편지」 §§127–131',
      },
    ],
  },
];

export function getConversationAfter(stageId: StageId | undefined): Conversation | undefined {
  return CONVERSATIONS.find((conversation) => conversation.afterStageId === stageId);
}
