# DESIGN_02 — 성장 판정 엔진 & `4^8` 전수 시뮬레이션 규격

> 기준 기획안: [../plan/PLAN_v2.md](../plan/PLAN_v2.md) (§5, §6, §9)  
> 구현 위치: `src/engine/` (순수 TypeScript, 외부 런타임·프레임워크 의존성 `0`)  
> 검증 스크립트: `scripts/simulate-paths.ts` (`pnpm sim:paths`)

---

## 1. 아키텍처 불변 원칙

1. **순수 함수 코어**: `src/engine/` 아래 모든 모듈은 Astro, React, DOM, `window`, `localStorage`, Canvas, Audio, 네트워크 호출을 일절 참조하지 않는다.
2. **안정적 ID 직렬화**: 상태 스냅샷과 `localStorage` 직렬화는 `stageId`, `choiceId`, `propId`, `endingId`, `essayId` 등 안정적 ID만 저장한다(한국어 표시 문자열 저장 금지).
3. **6개 독립 성향 축**: `freedom`, `reason`, `experience`, `skepticism`, `temperance`, `solidarity`를 서로 대립하지 않는 6개의 독립 누적치로 기록한다. 플레이어 화면에는 숫자 점수나 게이지를 노출하지 않는다.

---

## 2. 6성향 × 32선택지 가중치 분포

각 선택지는 주 성향 `+2`, 보조 성향 `+1`을 부여한다. 전체 32개 선택지의 가중치 합은 6개 성향 모두 `14~15` 범위에 놓여 출발점 편향이 없다.

- `temperance`: 5×(+2) + 5×(+1) = 15
- `experience`: 3×(+2) + 8×(+1) = 14
- `freedom`: 6×(+2) + 2×(+1) = 14
- `reason`: 5×(+2) + 4×(+1) = 14
- `skepticism`: 4×(+2) + 6×(+1) = 14
- `solidarity`: 6×(+2) + 2×(+1) = 14

---

## 3. 16세·18세 긴장·변주 감지기 (`detectTension`)

- 1~4단계(8~14세) 누적 성향에서 상위 2개 성향 집합(`earlyTopTwoTraits`)을 결정적으로 산출한다(동점 시 최근 강화 순 → 정규 성향 순).
- 5단계(16세 두 번째 스승)와 6단계(18세 시련 조언)에서 플레이어가 고른 선택지의 주 성향(`primaryTrait`)이:
  - `earlyTopTwoTraits`에 **없으면** → `'pushback'` (긴장 응답: 앞선 유년기 감각과 부딪히며 자기 질문이 생김)
  - `earlyTopTwoTraits`에 **있으면** → `'deepen'` (변주 응답: 익숙한 방향을 자기 방식으로 소화해 바꿈)

---

## 4. 엔딩 판정 수식 (MVP 4종 → 최종 목표 16종, 정수 스케일 `×100`)

> **최종 엔딩 목표 (16종):** 최종 정식판은 **16종 도달 가능 엔딩**을 목표로 한다. 현재 MVP에서는 대표 4종으로 판정 코어와 전수 검증 파이프라인을 확정하며, 6개 독립 성향(`freedom`, `reason`, `experience`, `skepticism`, `temperance`, `solidarity`)의 상위 2축 조합(`C(6,2)=15` + 균형형 1종 = 16종)으로 엔진 구조 변경 없이 16종 엔딩 매트릭스로 확장한다.

부동소수점 오차로 인한 비결정적 동점을 원천 차단하기 위해 모든 점수는 `×100` 정수 연산으로 계산한다.

### 4.1 엔딩별 성향 친화도 가중치

| 엔딩 ID | 핵심 쌍 (`signatureTraits`) | 가중치 공식 (`×100`) |
| --- | --- | --- |
| `ending_garden` | `temperance`, `experience` | `110*temperance + 100*experience + 25*freedom + 15*solidarity` |
| `ending_solitude` | `freedom`, `temperance` | `120*freedom + 90*temperance + 35*skepticism` |
| `ending_reason` | `reason`, `skepticism` | `115*reason + 115*skepticism + 15*temperance` |
| `ending_everyday` | `experience`, `solidarity` | `115*solidarity + 100*experience + 25*reason` |

### 4.2 조합·시련·마지막 질문 보너스 (`×100`)

1. **상위 2성향 쌍 보너스 (`+200`)**: 최종 누적 성향의 상위 2개 집합에 해당 엔딩의 `signatureTraits` 두 축이 모두 포함될 때 `+200` 부여.
2. **18세 시련 조언 공명 (`+150`)**: `stage_06` 선택지의 `endingResonance`와 일치하는 엔딩에 `+150` 부여.
3. **24세 마지막 질문 가중치 (`+250`)**: `stage_08` 선택지의 `endingResonance`와 일치하는 엔딩에 `+250` 부여.

### 4.3 명시적 동점 처리 우선순위 (`TieBreakReason`)

최고 점수가 동일한 엔딩이 2개 이상일 경우 아래 순서를 차례로 적용하며, 어떤 규칙으로 풀렸는지 진단에 기록한다.

1. `final_question`: 24세 마지막 질문(`stage_08`)이 가리킨 `endingResonance`가 동점 후보에 포함되면 선택.
2. `hardship_advice`: 18세 시련 조언(`stage_06`)이 가리킨 `endingResonance`가 동점 후보에 포함되면 선택.
3. `recent_trait`: 8단계→1단계 역순으로 최근 강화된 주 성향(`delta >= 2`)을 살피며, 그 성향을 `signatureTraits`에 품은 후보가 하나로 좁혀지면 선택.
4. `canonical_order`: 고정 순위 `['ending_garden', 'ending_solitude', 'ending_reason', 'ending_everyday']` (시뮬레이션에서 발동 빈도를 감시).

---

## 5. 개인화 생애 요약 조립 (`assembleSummary`)

동일한 엔딩에 도달해도 플레이어의 선택 흔적이 드러나도록 다음 4부분을 조합한다.
1. 엔딩 도입 문장 (30세 창가 방의 계절과 풍경)
2. 10세 책(`stage_02`) + 12세 취미(`stage_03`) 흔적 문장
3. 18세 시련 조언(`stage_06`) 및 20세 세상 경험(`stage_07`) 소화 문장 (긴장 반응이 있었는지 반영)
4. 엔딩 마무리 문장 (30세에 자리 잡은 일상적 태도 — 공통 엔딩 6문장의 명제를 앞서 반복하지 않음)

---

## 6. `4^8 = 65,536` 전수 검증 합격 기준

`pnpm sim:paths` 실행 시 아래 조건을 모두 통과해야 한다.
1. `65,536`개 전체 경로 중 미결정/누락 엔딩 `0`건.
2. MVP 4종 엔딩 각각의 도달 비율이 **`15% ~ 35%`** 구간 내에 분포 (최소 12% 미만·최대 40% 초과 금지).
3. 극단 경로(All-A, All-B, All-C, All-D, 교차 선택, 후반 전환)가 서사적으로 자연스러운 엔딩에 도달.
4. 16세·18세 긴장(`pushback`)과 변주(`deepen`) 분기가 모두 의미 있는 비율로 발동.
5. 동일 입력 재실행 시 100% 결정적 동일 출력.
