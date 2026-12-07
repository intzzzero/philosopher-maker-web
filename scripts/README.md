# 자동화 및 검증 스크립트 (`scripts/`)

개발·밸런스·에셋·규칙 일관성을 자동으로 검증하는 스크립트를 이곳에 둡니다.

## 구현된 스크립트

- [lint-agents.mjs](./lint-agents.mjs) (`pnpm lint:agents`) — `AGENTS.md` 단일 진실 공급원, `CLAUDE.md`/`GEMINI.md` 스텁, `.agents/skills/`와 `.claude/skills/` 심볼릭 링크 일치, `.gemini/skills` 부재 검증
- [lint-copy.ts](./lint-copy.ts) (`pnpm lint:copy`) — 원고 데이터(`src/data/`)의 공통 엔딩 6문장 무결성, `PHILOSOZZY` 금칙 상투어, 문장 길이, 발행 에세이 URL 검증
- [simulate-paths.ts](./simulate-paths.ts) (`pnpm sim:paths`) — `4^8 = 65,536` 전체 선택 경로를 헤드리스로 실행해 엔딩 도달률, 동점 처리, 긴장 분기, 극단 선택 결과를 검증

## 예정 스크립트 (Stage 3~4)

- `verify-assets.mjs` — 픽셀 에셋 캔버스 크기, 이진 알파(0/255), 파일명 대소문자 및 매니페스트 정합성 검증
