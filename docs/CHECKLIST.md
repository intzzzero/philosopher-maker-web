# 철학자 키우기 (Philosopher Maker — Web Edition) — 마스터 체크리스트

기준 기획안: [plan/PLAN_v2.md](./plan/PLAN_v2.md)  
공통 규칙: [../AGENTS.md](../AGENTS.md)

---

## Stage 0. 개발 기반 & 에이전트 구조화

- [x] 초기 기획안 v0.1 ([plan/PLAN_v1.md](./plan/PLAN_v1.md)) 작성
- [x] 발전 기획안 v0.2 ([plan/PLAN_v2.md](./plan/PLAN_v2.md)) 확정 — 내·외부 동시 밤낮·계절 순환, 사계절 2회전 + 귀환, PHILOSOZZY 세계관·에세이 결합
- [x] 디렉토리 구조화 (`docs/`, `scripts/`, `src/`, `.agents/skills/`, `.claude/skills/`, `.gemini/`)
- [x] `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.gemini/settings.json` 단일 진실 공급원 구성
- [x] 도메인 스킬 5종 작성 및 `.claude/skills/` 심볼릭 링크 연결
- [x] Git 저장소 초기화 (`main`)
- [x] Astro + React + TypeScript + Vitest 프로젝트 스캐폴딩
- [x] `pnpm lint:agents` (단일 진실 공급원·심볼릭 링크 검증) 및 `pnpm check` 스크립트 추가

## Stage 1. 원고·판정 설계 (`DESIGN_01` · `DESIGN_02`)

- [x] 8단계 × 4선택지(총 32개) 구조·소품 6슬롯 1차 초안 작성
- [x] **원고 구도 개편 (가상 자녀 육성 & 무의식적 투영):** 캐릭터를 플레이어 본인이 아닌 프린세스 메이커형 가상 자녀로 고정하고, 매 단계 **자녀가 플레이어에게 던지는 철학적 질문(`childQuestion`) → 플레이어의 답변 선택(`label`) → 자녀의 반응/반문 대사(`childReply`/`tensionReply`)**로 전면 재집필 완료
- [x] 16세(두 번째 스승) · 18세(시련) 긴장·변주 분기 엔진 구조 및 가상 자녀 반문 대사 완성
- [x] MVP 대표 4종 엔딩(정원·고독·이성·일상) 칭호, 태도 문장, 개인화 생애 요약 템플릿 작성 *(최종 목표 16종 엔딩 — Stage 5에서 확장)*
- [x] `PHILOSOZZY` 문체 검수 스크립트(`pnpm lint:copy`) 구축 (금칙 상투어·진단형 단정·가짜 인용문 배제)
- [x] 실제 `philosozzy.com/essays/` URL 및 제목 대조 검증
- [x] `src/engine/` 순수 TypeScript 판정 엔진 구현 + 단위 테스트
- [x] `4^8 = 65,536` 전수 경로 시뮬레이터 실행 — 누락 엔딩 `0`, 과도한 쏠림 없음 확인

## Stage 2. 디오라마 시간 시제품 & Pixelcore 검증 (`DESIGN_03` · `DESIGN_04`)

- [x] 연속 시간 시계(`timeOfDay: 0..1`, `seasonProgress: 0..8`) 및 2단 템포(상시 18~24초 하루 순환 + 선택 직후 2~3초 가속 타임랩스) 코어 구현
- [x] `prefers-reduced-motion` 및 3Hz 미만 부드러운 색온도 곡선 수학·단위 테스트 검증
- [x] **아이소메트릭 컷어웨이 16비트 회화적 픽셀 아트 시제품 제작:** [구도 레퍼런스](./design/references/isometric_room_composition_ref.jpg) 기준의 `320×240`(4:3) 쿼터뷰 플로팅 컷어웨이 방 및 외부 확장 2컷(14세 기차역 · 20세 항구 카페)을 Pixelcore `PixelBuf`/`paintSurface`/`bakeOcclusion` 기반 에드워드 호퍼풍 16비트 픽셀 아트와 6슬롯 아이소메트릭 좌표로 전면 교체
- [x] **Pixelcore 실제 구동 채택 검증:** `xikhar/pixelcore`(MIT) 실시간 WebGL2(`1,966.5ms` 초기화 · `p95 3.1ms` · `+450KB`) vs Pixelcore 사전베이크 + 8중 Canvas 2D(`28.1ms` 베이크 · `p95 0.6ms` · WebGL2 불필요)를 `/prototype/`에서 실측 비교해 **Pixelcore 에셋 베이크 + 경량 8중 Canvas 2D 런타임** 방식 최종 확정

## Stage 3. MVP 완성 제작 (`DESIGN_05`)

- [x] `PHILOSOZZY` 편집 지면 UI 적용 (Paper/Ink/Jazz Blue `#002B72`, 직각 그리드 `radius: 0`, 리디바탕 + Pretendard Variable + 리디바탕 라이선스 푸터 표기)
- [x] 8단계 창가 방(사계절 2회전) + 외부 확장 2컷(14세·20세) + 30세 귀환 장면 완성
- [x] 영속 축적 소품 6슬롯 + 호버/탭 일기 들춰보기 인터랙션 완성
- [x] 공통 엔딩 6문장 원문 연출 (버튼·배너·팝업 완전 배제) + `PHILOSOZZY / Jazz thinks. Philosophy listens.` 크레딧
- [x] Canvas 2D 개인화 30세 결과 카드 PNG 합성 + Web Share API / 이미지 저장 / 링크 복사
- [x] 계절·성장 연동 재즈/어쿠스틱 오디오 루프 + 자동재생 제한 대응 + 음소거 토글

## Stage 4. 실기기 QA & 소규모 공개

- [ ] iPhone Safari, 중급 Android Chrome, 데스크톱 브라우저 실기기 테스트 (로딩, 픽셀 선명도, 발열, 저장·공유)
- [ ] 키보드 내비게이션, 포커스 링, 스크린리더(ARIA), WCAG AA 대비 검증
- [ ] `localStorage` 이어하기 및 데이터 초기화 기능 검증
- [ ] Cloudflare Workers Static Assets 배포 (`philosopher.philosozzy.com`)
- [ ] 소규모 공개 후 지표(시작률·완주율·플레이 시간·소품 탐색률·공유율·에세이 유입률) 및 정성 피드백 수집

## Stage 5. 최종 16종 엔딩 완성 및 확장 판단 (MVP 검증 후)

- [ ] **최종 목표 16종 엔딩 완성** — MVP 대표 4종 → 최종 16종 엔딩(태도 문장·30세 방 변주·실제 `PHILOSOZZY` 에세이 매핑 + `4^8` 전수 균형 재검증)
- [ ] 영문판 로컬라이제이션 여부 결정
- [ ] Steam · iOS 별도 본편/확장판 기획 착수 여부 판단
