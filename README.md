# 철학자 키우기 (Philosopher Maker — Web Edition)

> **PHILOSOZZY** — *Jazz thinks. Philosophy listens.*

창밖의 계절이 두 바퀴 도는 3~5분의 짧은 선택의 여정 끝에, 한 인간을 철학자로 키워내며 플레이어도 이미 자신만의 철학을 품고 살아가고 있음을 발견하는 픽셀 아트 웹게임.

## 핵심 특징

- **압축된 시간의 시각화:** 디오라마 외부(창밖 하늘·나무·날씨·가로등)와 내부(이동하는 창틀 빛줄기·야간 스탠드 점등·계절 소품·벽시계)에서 밤낮과 사계절 2회전이 동시에 살아 움직입니다.
- **영속 축적되는 창가 방:** 8세부터 24세까지의 선택이 6개 소품 슬롯에 차곡차곡 남아, 30세 귀환 장면과 개인화된 결과 카드 PNG에 그대로 찍힙니다.
- **철학 고증 문답:** 아이의 질문은 실제 철학의 고전적 물음(앎·좋은 삶·자아·자유·권위·고통·공존·의미)이고, 보호자의 대답 32개는 실존 철학자의 입장을 출전과 함께 풀어 쓴 것입니다([원전표](./docs/content/philosophy-sources.md)). 엔딩 카드에는 닮은 길을 걸었던 철학자 2~3명의 픽셀 초상이 함께 놓입니다.
- **픽셀 우선 화면:** 기본 화면은 에드워드 호퍼풍 HOPPER_40 팔레트의 픽셀 장면이며, 인물이 말할 때만 프린세스 메이커식 얼굴 일러스트와 대화창이 열립니다.
- **무료 · 무광고 · 무가입 · 무서버:** Astro + React + TypeScript 정적 웹앱으로 Cloudflare Workers Static Assets에 배포합니다.

## 문서 및 규칙

- 에이전트 공통 작업 규칙: [AGENTS.md](./AGENTS.md)
- 문서 목차: [docs/README.md](./docs/README.md)
- 현재 기준 기획안 (v0.2): [docs/plan/PLAN_v2.md](./docs/plan/PLAN_v2.md)
- 구현 체크리스트: [docs/CHECKLIST.md](./docs/CHECKLIST.md)

## 기술 스택 & 실행 명령

- **Web:** Astro 7 + React 19 (게임 아일랜드) + TypeScript
- **Core:** 프레임워크 독립 순수 TypeScript 판정·서사 엔진 (`src/engine/`, MVP 4종 검증 완료 → 최종 16종 확장 예정)
- **Visual:** 연속 시간 시계 기반 8중 레이어드 2D 컴포지터 + Canvas 2D 결과 카드 합성 (`src/diorama/`)
- **Design System:** `PHILOSOZZY` 편집 지면 토큰(Paper/Ink/Jazz Blue, 직각 그리드, 리디바탕 + Pretendard Variable)
- **Deploy:** Cloudflare Workers Static Assets + R2 (`bucket.philosozzy.com`)

```bash
pnpm install      # 의존성 설치
pnpm dev          # 로컬 개발 서버 (/prototype/ 에서 Stage 2 디오라마 시제품 확인)
pnpm verify       # lint:agents · lint:copy · check · test · sim:paths · build 일괄 검증
```
