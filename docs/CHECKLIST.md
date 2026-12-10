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
- [x] ~~실제 `philosozzy.com/essays/` URL 대조~~ → **폐기:** 게임 문답에서 PHILOSOZZY 에세이 기반 원고와 링크를 모두 제거
- [x] **철학 고증 문답 전면 재집필:** 8개 물음(앎·좋은 삶·변하는 나·자유와 운명·권위·고통·공존·의미) × 실존 철학자 32인의 입장, 원전·절 단위 근거표 [philosophy-sources.md](./content/philosophy-sources.md) + 데이터 무결성 테스트
- [x] 16엔딩 학파명 정정 및 엔딩별 철학자 2~3명(`philosopherIds`) 지정
- [x] `src/engine/` 순수 TypeScript 판정 엔진 구현 + 단위 테스트
- [x] `4^8 = 65,536` 전수 경로 시뮬레이터 실행 — 누락 엔딩 `0`, 과도한 쏠림 없음 확인

## Stage 2. 디오라마 시간 시제품 & Pixelcore 검증 (`DESIGN_03` · `DESIGN_04`)

- [x] 연속 시간 시계(`timeOfDay: 0..1`, `seasonProgress: 0..8`) 및 2단 템포(상시 18~24초 하루 순환 + 선택 직후 2~3초 가속 타임랩스) 코어 구현
- [x] `prefers-reduced-motion` 및 3Hz 미만 부드러운 색온도 곡선 수학·단위 테스트 검증
- [x] **아이소메트릭 컷어웨이 16비트 회화적 픽셀 아트 시제품 제작:** [구도 레퍼런스](./design/references/isometric_room_composition_ref.jpg) 기준의 `320×240`(4:3) 쿼터뷰 플로팅 컷어웨이 방 및 외부 확장 2컷(14세 기차역 · 20세 항구 카페)을 Pixelcore `PixelBuf`/`paintSurface`/`bakeOcclusion` 기반 에드워드 호퍼풍 16비트 픽셀 아트와 6슬롯 아이소메트릭 좌표로 전면 교체
- [x] **Pixelcore 실제 구동 채택 검증:** `xikhar/pixelcore`(MIT) 실시간 WebGL2(`1,966.5ms` 초기화 · `p95 3.1ms` · `+450KB`) vs Pixelcore 사전베이크 + 8중 Canvas 2D(`28.1ms` 베이크 · `p95 0.6ms` · WebGL2 불필요)를 `/prototype/`에서 실측 비교해 **Pixelcore 에셋 베이크 + 경량 8중 Canvas 2D 런타임** 방식 최종 확정

## Stage 2b. 픽셀 우선 화면 & 호퍼풍 아트 전환 (ihateovertime 파이프라인 이식)

- [x] 단일 마스터 팔레트 HOPPER_40 + `quantize_2d.py` / `audit_assets.py` / `asset_manifest.json` 파이프라인 구축 (`pnpm lint:assets`)
- [x] 기본 화면을 480×288 픽셀 장면 + 저해상도 픽셀 대기 효과로 전환, 프린세스 메이커식 대화창(얼굴·이름표·▼)과 커맨드 창, 상태창(요청 시) 구현
- [x] 기존 장면 6·엔딩 16·얼굴 4장을 HOPPER_40 픽셀 임시본으로 변환
- [x] 픽셀 화질 개선: 장면 480×288·엔딩 480×360·얼굴 160×160으로 해상도 상향, Lanczos+언샤프 변환(모드 필터 제거), 들판·숲 원본을 같은 빛의 회화로 재작성
- [x] 문답 말투 재작성: 책 인용 투("~래", "~대") 대신 보호자가 아이에게 직접 하는 말, 맞춤법 정정("저가" 등)
- [x] 결과 카드 1080×1920: 엔딩 픽셀 아트 정수 ×3 + 하단 철학자 초상 행(이름만)
- [ ] ~~장면 6장 Pixelcore 재작업~~ — `art/pixelcore/<scene>/`에 만들어 봤으나 기존 회화풍 장면이 더 낫다는 판단으로 미반영 (임시 변환본 유지)
- [x] **얼굴 12장 PixelLab 재생성:** 엔딩 그림책 화풍, 성장 4단계 기본 표정을 먼저 고른 뒤 그 얼굴을 바탕(init)으로 호기심·반발 표정 생성 → 160×160 맞춤 변환
- [x] **철학자 초상 33명 PixelLab 생성:** 엔딩 픽셀판과 같은 그림책 화풍으로 192×192 생성 → 96×96 맞춤 변환 (결과 화면 1:1, 공유 카드 ×2)
- [x] **중복 엔딩 삽화 교체:** 앞서 교체한 7종에 이어 `agora`를 분수대 옆 대화 장면 원본(960×720)으로 교체하고 480×360 HOPPER_40 픽셀판에 반영
- [x] **화풍 불일치 장면 4종 & `child_2` 3표정 PixelLab 교체:** `scene_meadow`, `scene_forest`, `scene_school_corridor`, `scene_train_platform`을 따뜻한 유럽풍 회화 픽셀 화풍으로 교체하고 `scene-lighting.ts` 좌표 재보정; `child_2` 3표정 재생성 및 `child_1`·`child_3` 배경 그림자 정리
- [x] **'닮은 길을 걸었던 사람들' 16인 보충 & PixelLab 초상 생성:** 16종 엔딩마다 비철학자 실존 작고 인물(문학·음악·미술·과학) 1명씩 추가(총 49명 초상, `philosophy-sources.md` 근거 등재), `pnpm lint:assets` 85종 전수 통과
- [x] **인트로~엔딩 전과정 UX/연출/오디오 보강:** 인트로 8세 초상·소리 토글·`og-image.png`, 중간 4문답 저장, 소품 획득 `footnote` 알림, 17·22세 아날로그 각색, 24→30세 6년 시간 도약 연출, `EndingStage` 미세 계절 대기, 공통 엔딩 연(stanza) 호흡, 직각 다크 스터디 UI 통일(데드 CSS 정리), 12단계 여정 연대기, 구간·이벤트 오디오, 미사용 구버전 JPG 5.3MB 정리
- [ ] **PixelLab 추가 선택 작업 (유료, 필요 시):** 기존 회화 변환본 유지 중인 장면 4종(`study`, `library`, `square`, `lakeside`) · 엔딩 16종 — `pnpm art:plan` 참조

## Stage 3. MVP 완성 제작 (`DESIGN_05`)

- [x] `PHILOSOZZY` 편집 지면 UI 적용 (Paper/Ink/Jazz Blue `#002B72`, 직각 그리드 `radius: 0`, 리디바탕 + Pretendard Variable + 리디바탕 라이선스 푸터 표기)
- [x] 8단계 창가 방(사계절 2회전) + 외부 확장 2컷(14세·20세) + 30세 귀환 장면 완성
- [x] 영속 축적 소품 6슬롯 + 호버/탭 일기 들춰보기 인터랙션 완성
- [x] 여덟 살 봄 인트로 화면 및 미완료 회차 이어하기
- [x] 9·13·17·22세 추가 문답과 원전 근거표, 이어하기, 기존 16종 엔딩 분포 검증
- [x] 13세 학교 복도와 22세 기차역 승강장 신규 장면 생성 및 적용
- [x] 공통 엔딩 원문 6줄과 맺음말 순차 연출 (버튼·배너·팝업 완전 배제) + `PHILOSOZZY / Jazz thinks. Philosophy listens.` 크레딧
- [x] Canvas 2D 개인화 30세 결과 카드 PNG 합성 + Web Share API / 이미지 저장 / 링크 복사
- [x] 계절·성장 연동 재즈/어쿠스틱 오디오 루프 + 자동재생 제한 대응 + 음소거 토글

## Stage 4. 실기기 QA & 소규모 공개

- [ ] iPhone Safari, 중급 Android Chrome, 데스크톱 브라우저 실기기 테스트 (로딩, 픽셀 선명도, 발열, 저장·공유)
- [ ] 키보드 내비게이션, 포커스 링, 스크린리더(ARIA), WCAG AA 대비 검증
- [ ] `localStorage` 이어하기 및 데이터 초기화 기능 검증
- [ ] Cloudflare Workers Static Assets 배포 (`jam.philosozzy.com`)
- [ ] 소규모 공개 후 지표(시작률·완주율·플레이 시간·소품 탐색률·공유율) 및 정성 피드백 수집

## Stage 5. 최종 16종 엔딩 완성 및 확장 판단 (MVP 검증 후)

- [x] **최종 목표 16종 엔딩 완성** — 태도 문장·학파·철학자 초상 행 + `4^8` 전수 균형 재검증
- [ ] 영문판 로컬라이제이션 여부 결정
- [ ] Steam · iOS 별도 본편/확장판 기획 착수 여부 판단
