import { useEffect, useMemo, useRef, useState } from 'react';
import { CHOICES_BY_STAGE, STAGES } from '../data/index';
import {
  createClockState,
  DIORAMA_HEIGHT,
  DIORAMA_WIDTH,
  fastSettleLeap,
  getMaxLeapFrequencyHz,
  getPreRenderedBakeMs,
  getSeasonFromProgress,
  getSeasonLabelKo,
  getTimeOfDayLabelKo,
  preloadDioramaSprites,
  PROP_SLOT_HITBOXES,
  renderDioramaFrame,
  renderResultCardCanvas,
  setReducedMotion,
  startLeapTransition,
  stepClock,
  type DioramaClockState,
} from '../diorama/index';
import {
  mountPixelcoreWebGL2,
  type PixelcoreBenchmarkInstance,
} from '../diorama/pixelcore-webgl';
import {
  applyChoice,
  buildPersonalizedEnding,
  createInitialState,
  deriveRoomState,
  type OptionKey,
  type PropSlotId,
} from '../engine/index';

type RenderBackend = 'canvas2d' | 'pixelcore_webgl2';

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
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pixelcoreRef = useRef<PixelcoreBenchmarkInstance | null>(null);

  const [backend, setBackend] = useState<RenderBackend>('canvas2d');
  const [step, setStep] = useState<number>(0); // 0..8 (8 === age 30 return)
  const [reducedMotion, setReducedMotionState] = useState<boolean>(false);
  const [hoveredSlotId, setHoveredSlotId] = useState<PropSlotId | null>(null);
  const [inspectedSlotId, setInspectedSlotId] = useState<PropSlotId | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hud, setHud] = useState({
    age: 8,
    seasonLabel: '봄',
    timeLabel: '아침',
    mode: 'ambient' as 'ambient' | 'leap',
  });
  const [bench, setBench] = useState({
    canvas2dInitMs: 0,
    canvas2dFps: 0,
    canvas2dP95Ms: 0,
    webgl2Available: false,
    webglInitMs: 0,
    webglFps: 0,
    webglP95Ms: 0,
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
  const backendRef = useRef(backend);
  backendRef.current = backend;

  // Detect OS prefers-reduced-motion & WebGL2 capability on mount
  useEffect(() => {
    void preloadDioramaSprites();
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
    setBench((prev) => ({
      ...prev,
      webgl2Available: hasWebGL2,
      canvas2dInitMs: getPreRenderedBakeMs(),
    }));

    return () => {
      mq.removeEventListener('change', onChange);
      pixelcoreRef.current?.dispose();
      pixelcoreRef.current = null;
    };
  }, []);

  // Mount/unmount genuine Pixelcore WebGL2 renderer when selected
  useEffect(() => {
    if (backend !== 'pixelcore_webgl2') return;
    const canvas = webglCanvasRef.current;
    if (!canvas) return;
    if (pixelcoreRef.current) return;

    try {
      const instance = mountPixelcoreWebGL2(canvas);
      pixelcoreRef.current = instance;
      setWebglError(null);
      setBench((prev) => ({ ...prev, webglInitMs: instance.initMs }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setWebglError(`WebGL2 초기화 불가 (${msg}) — Canvas 2D 폴백 필요`);
    }
  }, [backend]);

  // Main requestAnimationFrame loop (pauses cleanly when document.hidden is true)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudSync = 0;
    const c2dTimes: number[] = [];
    const glTimes: number[] = [];

    const tick = (now: number) => {
      if (!document.hidden) {
        const dtSec = (now - lastTs) / 1000;
        const frameStart = performance.now();

        clockRef.current = stepClock(clockRef.current, dtSec);
        const rs = roomStateRef.current;
        const activeBackend = backendRef.current;

        if (activeBackend === 'canvas2d') {
          const ctx = canvas2dRef.current?.getContext('2d');
          if (ctx) {
            const isStormy = stepRef.current === 5;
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
          c2dTimes.push(performance.now() - frameStart);
          if (c2dTimes.length > 90) c2dTimes.shift();
        } else if (pixelcoreRef.current) {
          pixelcoreRef.current.renderFrame(
            clockRef.current,
            rs.treeGrowthStage,
            rs.props.length >= 2 || stepRef.current >= 2,
          );
          glTimes.push(performance.now() - frameStart);
          if (glTimes.length > 90) glTimes.shift();
        }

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

          const fps = dtSec > 0 ? Math.min(120, Math.round(1 / Math.max(dtSec, 0.001))) : 60;
          setBench((prev) => {
            const next = { ...prev };
            if (activeBackend === 'canvas2d' && c2dTimes.length >= 10) {
              const sorted = [...c2dTimes].sort((a, b) => a - b);
              next.canvas2dFps = fps;
              next.canvas2dP95Ms = Number((sorted[Math.floor(sorted.length * 0.95)] ?? 0).toFixed(2));
            } else if (activeBackend === 'pixelcore_webgl2' && glTimes.length >= 10) {
              const sorted = [...glTimes].sort((a, b) => a - b);
              next.webglFps = fps;
              next.webglP95Ms = Number((sorted[Math.floor(sorted.length * 0.95)] ?? 0).toFixed(2));
            }
            return next;
          });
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
      setCardPreviewUrl(canvas.toDataURL('image/png'));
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

  const currentStage = step < STAGES.length ? STAGES[step]! : null;
  const stageTitle = currentStage
    ? `${currentStage.age}세 · ${currentStage.topic}`
    : '30세 귀환 · 정원의 철학자 (소품 6슬롯 완성)';

  return (
    <section className="proto" aria-label="아이소메트릭 디오라마 및 Pixelcore 비교 검증">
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
        <div className="proto__toggle-row">
          <button
            type="button"
            className={`proto__btn proto__btn--ghost${backend === 'canvas2d' ? ' proto__btn--active' : ''}`}
            aria-pressed={backend === 'canvas2d'}
            onClick={() => setBackend('canvas2d')}
          >
            사전렌더링 8중 Canvas 2D
          </button>
          <button
            type="button"
            className={`proto__btn proto__btn--ghost${backend === 'pixelcore_webgl2' ? ' proto__btn--active' : ''}`}
            aria-pressed={backend === 'pixelcore_webgl2'}
            onClick={() => setBackend('pixelcore_webgl2')}
          >
            Pixelcore 실시간 WebGL2
          </button>
          <button
            type="button"
            className="proto__btn proto__btn--ghost"
            aria-pressed={reducedMotion}
            onClick={handleToggleReducedMotion}
          >
            모션 줄이기: {reducedMotion ? '켬' : '끔'}
          </button>
        </div>
      </div>

      {webglError && backend === 'pixelcore_webgl2' && (
        <p className="proto__alert" role="alert">
          {webglError}
        </p>
      )}

      <div className="proto__stage-wrap" onClick={handleDioramaTap}>
        <canvas
          ref={canvas2dRef}
          width={DIORAMA_WIDTH}
          height={DIORAMA_HEIGHT}
          className="proto__canvas"
          style={{ display: backend === 'canvas2d' ? 'block' : 'none' }}
          role="img"
          aria-label={`${hud.age}세 ${hud.seasonLabel} ${hud.timeLabel} 아이소메트릭 디오라마(Canvas 2D). 배치된 소품 ${roomState.props.length}개.`}
        />

        <canvas
          ref={webglCanvasRef}
          width={DIORAMA_WIDTH}
          height={DIORAMA_HEIGHT}
          className="proto__canvas"
          style={{ display: backend === 'pixelcore_webgl2' ? 'block' : 'none' }}
          role="img"
          aria-label={`${hud.age}세 ${hud.seasonLabel} ${hud.timeLabel} 아이소메트릭 디오라마(Pixelcore WebGL2).`}
        />

        {backend === 'canvas2d' &&
          roomState.scene === 'room' &&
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
        ) : currentStage ? (
          <>
            <p className="proto__diary-eyebrow">
              {stageTitle} — {currentStage.prompt}
            </p>
            <p className="proto__diary-text">“{currentStage.childQuestion}”</p>
          </>
        ) : (
          <>
            <p className="proto__diary-eyebrow">{stageTitle}</p>
            <p className="proto__diary-text">“{fullEnding.ending.attitudeSentence}”</p>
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
              : '다음 계절로 도약'}
        </button>
        <button type="button" className="proto__btn" onClick={() => jumpToStep(2)}>
          소품 2종 배치 (12세 가을)
        </button>
        <button type="button" className="proto__btn" onClick={() => jumpToStep(3)}>
          외부 ① 겨울 방학 (14세)
        </button>
        <button type="button" className="proto__btn" onClick={() => jumpToStep(6)}>
          외부 ② 가을 항구 (20세)
        </button>
        <button type="button" className="proto__btn" onClick={() => jumpToStep(8)}>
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
          <dt>사전렌더링 + 8중 Canvas 2D</dt>
          <dd>
            초기 베이크 {bench.canvas2dInitMs} ms · {bench.canvas2dFps} fps (p95{' '}
            {bench.canvas2dP95Ms} ms)
          </dd>
        </div>
        <div>
          <dt>Pixelcore 실시간 WebGL2</dt>
          <dd>
            {bench.webglInitMs > 0
              ? `초기화 ${bench.webglInitMs} ms · ${bench.webglFps} fps (p95 ${bench.webglP95Ms} ms)`
              : bench.webgl2Available
                ? '상단 버튼으로 실시간 WebGL2 전환 가능'
                : 'WebGL2 미지원'}
          </dd>
        </div>
        <div>
          <dt>논리 격자 · 도약 최대 파동</dt>
          <dd>
            480×360 (4:3 고밀도 아이소메트릭) · {getMaxLeapFrequencyHz().toFixed(2)} Hz (&lt; 3 Hz)
          </dd>
        </div>
        <div>
          <dt>아키텍처 비교 요약</dt>
          <dd>Pixelcore 오프라인/초기 베이크 + 런타임 Canvas 2D 확정</dd>
        </div>
      </dl>

      {cardPreviewUrl && (
        <div className="proto__card-preview">
          <div className="proto__card-head">
            <span>개인화 30세 결과 카드 (1080×1350, 480×360 × 2 정수 합성)</span>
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
