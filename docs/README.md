# 철학자 키우기 (Philosopher Maker — Web Edition) — 문서 목차

웹게임 기획, 상세 설계, 원고·에세이 매핑, 구현 체크리스트가 모두 `docs/` 아래에 위치합니다.

## 1. 기준 문서 (Authoritative Specs)

- [CHECKLIST.md](./CHECKLIST.md) — **마스터 구현·검증 체크리스트** (Stage 0 구조화 → 원고/판정 → 디오라마 시제품 → MVP 완성 → 실기기 QA → 공개)
- [plan/PLAN_v2.md](./plan/PLAN_v2.md) — **현재 기준 기획안 v0.2** (내·외부 밤낮 순환, 사계절 2회전 + 귀환, 서정적 마이크로 인터랙션, PHILOSOZZY 태도 문장·에세이 매핑, 이중 계층 비주얼, 8중 레이어드 컴포지터)
- [plan/PLAN_v1.md](./plan/PLAN_v1.md) — **초기 기획안 v0.1** (초기 합의 원칙 및 이력 보존용; 충돌 시 `PLAN_v2.md`가 우선)

## 2. 상세 설계 문서 (`docs/design/`)

구현에 앞서 확정할 설계 규격은 [design/README.md](./design/README.md) 목록을 따라 작성합니다.

| # | 문서 | 상태 | 범위 |
| --- | --- | --- | --- |
| 01 | [DESIGN_01_narrative_choices.md](./design/DESIGN_01_narrative_choices.md) | 작성 완료 | 8단계 × 4선택지(32개) 시나리오, 반응 일기, 16·18세 변주 대사, 소품 6슬롯 일기 (MVP 4종 → 최종 16종) |
| 02 | [DESIGN_02_growth_engine.md](./design/DESIGN_02_growth_engine.md) | 작성 완료 | 6개 성향 축, 경험 태그, 동점 규칙, MVP 4종(최종 16종) 판정 매트릭스 및 `4^8` 검증 기준 |
| 03 | [DESIGN_03_diorama_time.md](./design/DESIGN_03_diorama_time.md) | 작성 완료 | 연속 시간 시계(`timeOfDay`, `seasonProgress`), 2단 템포, 8중 레이어 좌표·조명 커브, 외부 확장 2컷 |
| 04 | [DESIGN_04_art_audio_spec.md](./design/DESIGN_04_art_audio_spec.md) | 작성 완료 (검증 진행 중) | 16비트 픽셀 밀도·팔레트·4계절 변주, 인물 4단계·소품 6슬롯 시트, Pixelcore 실제 구동 검증(미확정), 재즈 오디오 |
| 05 | `DESIGN_05_editorial_ui_card.md` | 예정 (Stage 3) | `PHILOSOZZY` 편집 지면 토큰, 공통 엔딩 타이밍, 개인화 결과 카드 Canvas 규격, 공유·접근성 |

## 3. 원고 및 콘텐츠 매핑 (`docs/content/`)

- [content/README.md](./content/README.md) — 원고·콘텐츠 보관 안내
- [content/essays-mapping.md](./content/essays-mapping.md) — `status: published` 대조 검증을 마친 `philosozzy.com/essays/` 실제 에세이 8편 매핑표
