# DESIGN_05 — `PHILOSOZZY` 편집 지면 UI, 5막 흐름, 재즈 사운드 & 배포 규격

> 기준 기획안: [../plan/PLAN_v2.md](../plan/PLAN_v2.md) (§5, §7, §8, §9)  
> 연관 스킬: `editorial-web-ui-a11y`, `pixel-art-asset-pipeline`

---

## 1. 이중 계층 화면 구성 (Pixel Diorama × PHILOSOZZY Editorial Sheet)

- **안쪽 디오라마 창 (`320 × 240`, 4:3):**
  - Pixelcore 사전베이크 + 8중 Canvas 2D 컴포지터(`image-rendering: pixelated`, `imageSmoothingEnabled = false`).
  - 바깥쪽 UI와 명도/색온도 간섭을 피하기 위해 얇은 먹색 1px 헤어라인 프레임(`1px solid var(--foreground)`)으로 직각 구획(`radius: 0`).
  - 방 장면(`scene === 'room'`)에서 배치된 소품 6슬롯은 정규화 좌표 기반 `<button>` 히트박스로 노출되어 호버·탭·키보드 포커스로 일기 한 줄을 들춰볼 수 있다.
- **바깥쪽 편집 지면 (`src/styles/tokens.css`, `src/styles/fonts.css`, `src/styles/game.css`):**
  - 라이트 기본: Paper `#F5F5F2` · Ink `#111111` · Muted `#6F6F6F` · Line `#D8D8D3` · Jazz Blue `#002B72`.
  - 다크 모드 대칭: `#121212` · `#EEEEEB` · `#9B9B98` · `#2B2B2A` · `#8FB6F2`.
  - **Jazz Blue 절제 원칙:** 진행 번호(`01 / 08`), 선택지 호버/포커스/활성 테두리, 포커스 링, 주요 행동 링크에만 사용한다.
  - **타이포그래피:**
    - `ridibatang` (`font-weight: 400` 고정, faux-bold 금지): 제목, 아이의 질문/대답, 소품 기억, 엔딩 서사, 공통 엔딩 6문장.
    - `Pretendard Variable`: 나이·계절 메타, 진행 번호, 선택지 보조 라벨, 버튼 UI.
  - **필수 폰트 라이선스 표기:** 푸터에 독립 문장으로 `이 페이지에는 리디주식회사에서 제공한 리디바탕 글꼴이 사용되어 있습니다.`를 유지한다.

---

## 2. 5막 플레이 흐름 (`src/components/PhilosopherGame.tsx`)

1. **1막 · 첫 화면 (`intro`)**: 8세 봄 창가 방 라이브 디오라마 + 제목 + *"한 사람의 계절을 함께 건너보세요."* + 바로 시작(무가입·무광고). `localStorage`에 미완료 회차(`philosopher_maker_run_v1`)가 있을 때만 이어하기/처음부터 버튼을 함께 제시.
2. **2막 · 성장 8단계 (`playing`)**:
   - **질문 상태 (`choosing`)**: 장면 안내(`prompt`) + 가상 자녀의 철학적 질문(`childQuestion`) + 플레이어 답변 4지선다(`1~4` 키보드 단축키 지원).
   - **반응·도약 상태 (`reacting`)**: 자녀의 반응/반문 대사(`childReply` / `tensionReply`) 표시와 동시에 2.6초 고속 타임랩스 도약 진행(화면 탭 또는 버튼으로 부드럽게 즉시 안착 가능).
3. **3막 · 30세 엔딩 서사 (`ending_story`)**: 30세 창가 방 귀환(큰 나무 + 소품 6슬롯 탐색 가능) + `당신이 키워낸 철학자` + 시적 칭호 + 구체적 태도 문장 + 4줄 개인화 생애 요약.
4. **4막 · 공통 엔딩 (`common_ending`)**: 선택지·공유·에세이·팝업·배너 완전 배제. `PLAN_v2.md §7` 원문 6문장을 한 호흡씩 솔로 피아노 여운과 함께 제시하고, 모두 안착한 뒤에 `PHILOSOZZY / Jazz thinks. Philosophy listens.` 및 `철학자 키우기 / PHILOSOPHER MAKER` 크레딧을 조용히 노출.
5. **5막 · 결과 카드 & 에세이 확장 (`result`)**: 동일 컴포지터로 합성한 `1080 × 1350` 개인화 30세 PNG 결과 카드 미리보기 + Web Share API(PNG 파일 첨부 지원 시) / PNG 다운로드 / 링크 복사 / 다시 키우기 + *"이 태도와 닮았지만 조금 다른 길을 걸었던 이야기"* 검증된 발행 에세이 2편 연결.

---

## 3. 계절·성장 연동 재즈/어쿠스틱 오디오 (`src/audio/soundscape.ts`)

- 외부 오디오 파일 로딩 실패나 Safari 코덱 불일치 없이 즉시 무손실·초경량으로 동작하는 **Web Audio API 프로시저럴 재즈/어쿠스틱 신스 엔진**으로 구현한다(향후 녹음 루프 교체도 동일 인터페이스로 가능).
- **편성 변화:**
  - 유년기(8~14세): 따뜻한 로즈/어쿠스틱 피아노 단선율 아르페지오 + 부드러운 계절 환경음(봄 산들바람, 여름 빗소리, 가을 바람, 겨울 정적).
  - 청년기(16~24세): 따뜻한 업라이트 재즈 베이스 + 절제된 브러시 리듬 레이어 페이드인.
  - 공통 엔딩: 베이스·브러시가 걷히고 잔잔한 솔로 피아노 코드 여운만 유지.
- **정책 & 접근성:** 첫 사용자 인터랙션 시에만 `AudioContext` 생성/재개. 상단 고정 음소거 토글(`aria-pressed`) 즉시 반영.

---

## 4. 무가입 저장 & 정적 배포 (`Cloudflare Workers Static Assets`)

- **로컬 저장 (`src/engine/storage.ts`):** `localStorage` 키 `philosopher_maker_run_v1`에 안정적 ID 배열(`{ version: 1, choiceIds }`)만 저장. 원문이나 개인정보는 저장·전송하지 않음.
- **정적 배포:** `astro build` 정적 산출물(`dist/`)을 Cloudflare Workers Static Assets(`wrangler.jsonc`, `philosopher.philosozzy.com`)로 배포. 본게임 페이지(`/`) 번들에서 Pixelcore WebGL2 벤치마크 모듈을 완전히 분리해 모바일 초기 로딩을 최소화한다.
