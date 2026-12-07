# 자동화 및 검증 스크립트 (`scripts/`)

개발·밸런스·에셋·규칙 일관성을 자동으로 검증하는 스크립트를 이곳에 둡니다.

## 구현된 스크립트

- [lint-agents.mjs](./lint-agents.mjs) (`pnpm lint:agents`) — `AGENTS.md` 단일 진실 공급원, `CLAUDE.md`/`GEMINI.md` 스텁, `.agents/skills/`와 `.claude/skills/` 심볼릭 링크 일치, `.gemini/skills` 부재 검증
- [lint-copy.ts](./lint-copy.ts) (`pnpm lint:copy`) — 원고 데이터(`src/data/`)의 공통 엔딩 6문장 무결성, 금칙 상투어, 문장 길이 검증
- [generate-pixellab-hopper.mjs](./generate-pixellab-hopper.mjs) (`pnpm art:plan`) — `assets/hopper_batch.json`의 장면 6·얼굴 12·엔딩 16·철학자 초상 33장을 PixelLab pixflux로 생성 (`plan` → 사용자 승인 후 `run --category <c> --execute --max <n>` → 후보 확인 → `pick <name> <a|b>`)
- [assets/hopper_palette.py](./assets/hopper_palette.py) — 단일 마스터 팔레트 HOPPER_40 정의 및 `src/assets/palette/hopper_40.{json,png}` 생성
- [assets/quantize_2d.py](./assets/quantize_2d.py) — ihateovertime에서 이식한 2D 팔레트 스냅(CIE Lab ΔE76, 이진 알파, 정수 리사이즈) + `--fit`(그림 → 픽셀 변환), `--clean`(모드 필터로 평면화)
- [assets/import_pixelcore.py](./assets/import_pixelcore.py) — `art/pixelcore/<scene>/out/still.png`(Pixelcore로 만든 480×288 장면)를 HOPPER_40 판으로 `public/pixel/scenes/`에 넣고 매니페스트에 `source: pixelcore`로 기록
- [assets/convert_legacy_art.py](./assets/convert_legacy_art.py) (`pnpm art:convert`) — 기존 수채 JPG를 480×288 장면·480×360 엔딩·160×160 얼굴의 HOPPER_40 픽셀 판으로 변환한 임시본 생성 (PixelLab·Pixelcore 재작업본은 덮어쓰지 않음)
- [assets/paint_outdoor_scenes.py](./assets/paint_outdoor_scenes.py) — 평면 도형뿐이던 들판·숲 원본을 같은 늦은 오후 빛의 회화 원본으로 다시 그림 (`pnpm art:convert`가 먼저 실행)
- [assets/audit_assets.py](./assets/audit_assets.py) (`pnpm lint:assets`) — `public/pixel/` 전 PNG의 매니페스트 등록·크기·팔레트·이진 알파 검사 + 재작업(Pixelcore/PixelLab) 대기 목록 출력
- [simulate-paths.ts](./simulate-paths.ts) (`pnpm sim:paths`) — `4^8 = 65,536` 전체 선택 경로를 헤드리스로 실행해 엔딩 도달률, 동점 처리, 긴장 분기, 극단 선택 결과를 검증

## 예정 스크립트 (Stage 3~4)

- `verify-assets.mjs` — 픽셀 에셋 캔버스 크기, 이진 알파(0/255), 파일명 대소문자 및 매니페스트 정합성 검증
