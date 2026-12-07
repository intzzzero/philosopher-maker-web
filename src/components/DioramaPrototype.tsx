import { useEffect, useMemo, useRef, useState } from 'react';
import { CHOICES_BY_STAGE, STAGES } from '../data/index';
import {
  createClockState,
  DIORAMA_HEIGHT,
  DIORAMA_WIDTH,
  fastSettleLeap,
  getMaxLeapFrequencyHz,
  getSeasonFromProgress,
  getSeasonLabelKo,
  getTimeOfDayLabelKo,
  PROP_SLOT_HITBOXES,
  renderDioramaFrame,
  renderResultCardCanvas,
  setReducedMotion,
  startLeapTransition,
  stepClock,
  type DioramaClockState,
} from '../diorama/index';
import {
  applyChoice,
  buildPersonalizedEnding,
  createInitialState,
  deriveRoomState,
  type OptionKey,
  type PropSlotId,
} from '../engine/index';

const DEMO_PATH: readonly OptionKey[] = ['b', 'b', 'a', 'a', 'd', 'a', 'd', 'a'];

function buildGameStateAtStep(step: number) {
  let state = createInitialState();
  for (let i = 0; i < Math.min(step, DEMO_PATH.length); i++) {
    const stage = STAGES[i]!;
    const choice = CHOICES_BY_STAGE[stage.id].find((c) => c.optionKey === DEMO_PATH[i])!;
    state = applyChoice(state, choice.id);
  }
  return state;
}

export default function DioramaPrototype() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [step, setStep] = useState<number>(0); // 0..8 (8 === age 30 return)
  const [reducedMotion, setReducedMotionState] = useState<boolean>(false);
  const [hoveredSlotId, setHoveredSlotId] = useState<PropSlotId | null>(null);
  const [inspectedSlotId, setInspectedSlotId] = useState<PropSlotId | null>(null);
  const [hud, setHud] = useState({
    age: 8,
    seasonLabel: '봄',
    timeLabel: '아침',
    mode: 'ambient' as 'ambient' | 'leap',
  });
  const [bench, setBench] = useState({
    fps: 0,
    p95Ms: 0,
    webgl2: false,
  });
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [cardBusy, setCardBusy] = useState(false);

  const gameState = useMemo(() => buildGameStateAtStep(step), [step]);
  const roomState = useMemo(() => deriveRoomState(gameState), [gameState]);
  const fullEnding = useMemo(() => buildPersonalizedEnding(buildGameStateAtStep(8)), []);

  const clockRef = useRef<DioramaClockState>(
    createClockState({
      timeOfDay: STAGES[0]!.startTimeOfDay,
      seasonProgress: 0,
      age: 8,
      reducedMotion: false,
    }),
  );
  const roomStateRef = useRef(roomState);
  roomStateRef.current = roomState;
  const hoveredRef = useRef(hoveredSlotId);
  hoveredRef.current = hoveredSlotId;
  const inspectedRef = useRef(inspectedSlotId);
  inspectedRef.current = inspectedSlotId;
  const stepRef = useRef(step);
  stepRef.current = step;

  // Detect OS prefers-reduced-motion & WebGL2 capability on mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotionState(mq.matches);
    clockRef.current = setReducedMotion(clockRef.current, mq.matches);

    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotionState(event.matches);
      clockRef.current = setReducedMotion(clockRef.current, event.matches);
    };
    mq.addEventListener('change', onChange);

    const probe = document.createElement('canvas');
    const hasWebGL2 = Boolean(probe.getContext('webgl2'));
    setBench((prev) => ({ ...prev, webgl2: hasWebGL2 }));

    return () => {
      mq.removeEventListener('change', onChange);
    };
  }, []);

  // Main requestAnimationFrame loop (pauses cleanly when document.hidden is true)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSync = 0;
    const frameTimes: number[] = [];

    const tick = (now: number) => {
      if (!document.hidden) {
        const dtSec = (now - lastTs) / 1000;
        const frameStart = performance.now();

        clockRef.current = stepClock(clockRef.current, dtSec);
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) {
          const rs = roomStateRef.current;
          const isStormy = stepRef.current === 5; // 18yo summer rainstorm
          renderDioramaFrame(ctx, clockRef.current, {
            scene: rs.scene,
            props: rs.props,
            treeGrowthStage: rs.treeGrowthStage,
            characterGrowthStage: rs.characterGrowthStage,
            hoveredSlotId: hoveredRef.current,
            activeSlotId: inspectedRef.current,
            endingSeason: stepRef.current === 8 ? fullEnding.ending.roomSeason : null,
            stormyEvening: isStormy,
          });
        }

        const renderMs = performance.now() - frameStart;
        frameTimes.push(renderMs);
        if (frameTimes.length > 90) frameTimes.shift();

        if (now - lastHudSync > 160) {
          lastHudSync = now;
          const c = clockRef.current;
          const season = getSeasonFromProgress(c.seasonProgress);
          setHud({
            age: Math.round(c.visualAge),
            seasonLabel: getSeasonLabelKo(season),
            timeLabel: getTimeOfDayLabelKo(c.timeOfDay),
            mode: c.mode,
          });

          if (frameTimes.length >= 10) {
            const sorted = [...frameTimes].sort((a, b) => a - b);
            const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
            const fps = dtSec > 0 ? Math.min(120, Math.round(1 / Math.max(dtSec, 0.001))) : 60;
            setBench((prev) => ({
              ...prev,
              fps,
              p95Ms: Number(p95.toFixed(2)),
            }));
          }
        }
      }
      lastTs = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [fullEnding.ending.roomSeason]);

  const jumpToStep = (nextStep: number) => {
    const clamped = Math.max(0, Math.min(8, nextStep));
    const targetAge = clamped === 8 ? 30 : STAGES[clamped]!.age;
    const targetTime = clamped === 8 ? 0.34 : STAGES[clamped]!.startTimeOfDay;
    clockRef.current = startLeapTransition(clockRef.current, {
      toSeasonProgress: clamped,
      toAge: targetAge,
      toTimeOfDay: targetTime,
    });
    setStep(clamped);
    setInspectedSlotId(null);
  };

  const handleToggleReducedMotion = () => {
    const next = !reducedMotion;
    setReducedMotionState(next);
    clockRef.current = setReducedMotion(clockRef.current, next);
  };

  const handleDioramaTap = () => {
    if (clockRef.current.mode === 'leap') {
      clockRef.current = fastSettleLeap(clockRef.current);
    }
  };

  const handleGenerateCard = async () => {
    setCardBusy(true);
    try {
      const canvas = await renderResultCardCanvas(fullEnding);
      const dataUrl = canvas.toDataURL('image/png');
      setCardPreviewUrl(dataUrl);
    } finally {
      setCardBusy(false);
    }
  };

  const inspectedProp = useMemo(
    () => roomState.props.find((p) => p.slotId === inspectedSlotId) ?? null,
    [roomState.props, inspectedSlotId],
  );

  const placedPropMap = useMemo(
    () => new Map(roomState.props.map((p) => [p.slotId, p])),
    [roomState.props],
  );

  const stageTitle =
    step === 8
      ? '30세 귀환 · 정원의 철학자 (소품 6슬롯 완성)'
      : `${STAGES[step]!.age}세 · ${STAGES[step]!.topic}`;

  return (
    <section className="proto" aria-label="디오라마 시간 시제품 및 Pixelcore 검증">
      <div className="proto__meta-row">
        <div>
          <span className="proto__counter">
            {String(Math.min(step + 1, 8)).padStart(2, '0')} / 08
          </span>
          <span className="proto__stage-label">
            {hud.age}세 · {hud.seasonLabel} · {hud.timeLabel}
            {hud.mode === 'leap' ? ' (타임랩스 도약 중 — 탭하면 즉시 안착)' : ''}
          </span>
        </div>
        <button
          type="button"
          className="proto__btn proto__btn--ghost"
          aria-pressed={reducedMotion}
          onClick={handleToggleReducedMotion}
        >
          모션 줄이기: {reducedMotion ? '켬' : '끔'}
        </button>
      </div>

      <div className="proto__stage-wrap" onClick={handleDioramaTap}>
        <canvas
          ref={canvasRef}
          width={DIORAMA_WIDTH}
          height={DIORAMA_HEIGHT}
          className="proto__canvas"
          role="img"
          aria-label={`${hud.age}세 ${hud.seasonLabel} ${hud.timeLabel} 디오라마. 배치된 소품 ${roomState.props.length}개.`}
        />

        {roomState.scene === 'room' &&
          PROP_SLOT_HITBOXES.map((hb) => {
            const prop = placedPropMap.get(hb.slotId);
            if (!prop) return null;
            const isActive = inspectedSlotId === hb.slotId;
            return (
              <button
                key={hb.slotId}
                type="button"
                className={`proto__hitbox${isActive ? ' proto__hitbox--active' : ''}`}
                style={{
                  left: `${hb.normalized.left * 100}%`,
                  top: `${hb.normalized.top * 100}%`,
                  width: `${hb.normalized.width * 100}%`,
                  height: `${hb.normalized.height * 100}%`,
                }}
                aria-label={`${prop.age}세 소품 들춰보기: ${prop.name}`}
                aria-pressed={isActive}
                onMouseEnter={() => setHoveredSlotId(hb.slotId)}
                onMouseLeave={() => setHoveredSlotId(null)}
                onFocus={() => setHoveredSlotId(hb.slotId)}
                onBlur={() => setHoveredSlotId(null)}
                onClick={(event) => {
                  event.stopPropagation();
                  setInspectedSlotId(isActive ? null : hb.slotId);
                }}
              />
            );
          })}
      </div>

      <div className="proto__diary" aria-live="polite">
        {inspectedProp ? (
          <>
            <p className="proto__diary-eyebrow">
              {inspectedProp.age}세의 소품 · {inspectedProp.name}
            </p>
            <p className="proto__diary-text">“{inspectedProp.inspectMemory}”</p>
          </>
        ) : (
          <>
            <p className="proto__diary-eyebrow">{stageTitle}</p>
            <p className="proto__diary-text">
              {roomState.props.length > 0 && roomState.scene === 'room'
                ? '방 안에 쌓인 소품을 마우스로 가리키거나 눌러 그 시절의 일기를 들춰볼 수 있습니다.'
                : '창밖 해·달·별과 실내 창틀 빛줄기, 야간 스탠드 점등이 동시에 흐릅니다.'}
            </p>
          </>
        )}
      </div>

      <div className="proto__controls" role="group" aria-label="계절 및 타임랩스 제어">
        <button
          type="button"
          className="proto__btn proto__btn--primary"
          onClick={() => jumpToStep(step === 0 ? 1 : (step + 1) % 9)}
        >
          {step === 0
            ? '봄 → 여름 타임랩스 도약 (벤치마크)'
            : step === 8
              ? '8세 봄으로 돌아가기'
              : '다음 계절로 2년 도약'}
        </button>
        <button
          type="button"
          className="proto__btn"
          onClick={() => jumpToStep(2)}
        >
          소품 2종 배치 (12세 가을)
        </button>
        <button
          type="button"
          className="proto__btn"
          onClick={() => jumpToStep(8)}
        >
          30세 귀환 (소품 6종)
        </button>
        <button
          type="button"
          className="proto__btn"
          disabled={cardBusy}
          onClick={handleGenerateCard}
        >
          {cardBusy ? '결과 카드 합성 중…' : '30세 결과 카드 PNG 합성'}
        </button>
      </div>

      <dl className="proto__bench">
        <div>
          <dt>렌더 엔진</dt>
          <dd>8중 Canvas 2D (320×180 정수 픽셀)</dd>
        </div>
        <div>
          <dt>FPS / 렌더 p95</dt>
          <dd>
            {bench.fps} fps / {bench.p95Ms} ms
          </dd>
        </div>
        <div>
          <dt>도약 최대 파동</dt>
          <dd>{getMaxLeapFrequencyHz().toFixed(2)} Hz (&lt; 3 Hz 안전)</dd>
        </div>
        <div>
          <dt>WebGL2 · Pixelcore 결정</dt>
          <dd>{bench.webgl2 ? '지원됨' : '미지원'} · 런타임 Canvas 2D 확정</dd>
        </div>
      </dl>

      {cardPreviewUrl && (
        <div className="proto__card-preview">
          <div className="proto__card-head">
            <span>개인화 30세 결과 카드 (1080×1350, 동일 컴포지터 3× 정수 합성)</span>
            <a
              href={cardPreviewUrl}
              download="philosopher-maker-30yo-card.png"
              className="proto__link"
            >
              PNG 저장
            </a>
          </div>
          <img
            src={cardPreviewUrl}
            alt="30세 정원의 철학자 개인화 결과 카드 미리보기"
            className="proto__card-img"
          />
        </div>
      )}
    </section>
  );
}
