import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createSoundscape,
  type AudioArrangement,
  type SoundscapeController,
} from '../audio/index';
import {
  BRAND_CREDIT,
  CHOICES_BY_ID,
  COMMON_ENDING_LINES,
  LOCATIONS_BY_ID,
  STAGES,
} from '../data/index';
import { renderResultCardBlob } from '../diorama/card-renderer';
import {
  createClockState,
  fastSettleLeap,
  getSeasonFromProgress,
  getSeasonLabelKo,
  getTimeOfDayLabelKo,
  setReducedMotion,
  startLeapTransition,
  stepClock,
} from '../diorama/clock';
import { sampleLighting } from '../diorama/lighting';
import type { DioramaClockState, SeasonCycleName } from '../diorama/types';
import {
  applyChoice,
  buildPersonalizedEnding,
  createInitialState,
  deriveRoomState,
  getAvailableChoices,
  getCurrentStage,
  TRAIT_IDS,
  TRAIT_LABELS_KO,
  type GameState,
  type LocationId,
  type PersonalizedEnding,
  type TraitId,
} from '../engine/index';
import { clearSavedRun, loadSavedRun, saveRun } from './run-storage';

type GameAct = 'intro' | 'playing' | 'ending_story' | 'common_ending' | 'result';
type PlayPhase = 'choosing' | 'reacting';

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

const PORTRAIT_PATHS: readonly string[] = [
  '/portraits/portrait_stage_0.jpg',
  '/portraits/portrait_stage_1.jpg',
  '/portraits/portrait_stage_2.jpg',
  '/portraits/portrait_stage_3.jpg',
];

function getSpeakerLabel(age: number): string {
  if (age <= 10) return `어린 아이 · ${age}세`;
  if (age <= 14) return `소년 · ${age}세`;
  if (age <= 24) return `청년 · ${age}세`;
  return `철학자 · ${age}세`;
}

function getGrowthStageForAge(age: number): 0 | 1 | 2 | 3 {
  if (age <= 10) return 0;
  if (age <= 14) return 1;
  if (age <= 24) return 2;
  return 3;
}

/**
 * Lightweight atmospheric Canvas overlay over the painted location illustration:
 * continuous day/night lighting tint + seasonal particles (petals, sun motes/rain, leaves, snow).
 */
function renderAtmosphereOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  clock: DioramaClockState,
  stormy: boolean,
): void {
  ctx.clearRect(0, 0, width, height);

  const season: SeasonCycleName = getSeasonFromProgress(clock.seasonProgress);
  const lighting = sampleLighting(clock.timeOfDay, season);

  // Subtle day/night atmospheric wash (never obscures the painted scene!)
  if (lighting.nightFactor > 0.08) {
    const alpha = Math.min(0.46, lighting.nightFactor * 0.44);
    ctx.fillStyle = `rgba(14, 22, 40, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    // Warm golden lantern pool at lower-center when dusk/night settles
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.62,
      width * 0.04,
      width * 0.5,
      height * 0.62,
      width * 0.48,
    );
    glow.addColorStop(0, `rgba(244, 200, 122, ${(lighting.nightFactor * 0.16).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(244, 200, 122, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  } else if (lighting.goldenHour > 0.2) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, `rgba(235, 168, 96, ${(lighting.goldenHour * 0.18).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(180, 110, 62, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Seasonal drifting particles
  const t = clock.reducedMotion ? 0 : clock.elapsedSec;
  const count = stormy ? 36 : 22;

  for (let i = 0; i < count; i++) {
    const seedX = (i * 97 + 31) % width;
    const seedY = (i * 61 + 17) % height;

    if (stormy) {
      const rx = ((seedX - t * 65) % width + width) % width;
      const ry = (seedY + t * 240) % height;
      ctx.strokeStyle = 'rgba(205, 222, 238, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
      ctx.stroke();
    } else if (season === 'spring') {
      const px = ((seedX + t * 20 + Math.sin(t * 1.2 + i) * 14) % width + width) % width;
      const py = (seedY + t * 24) % height;
      ctx.fillStyle = 'rgba(248, 214, 212, 0.72)';
      ctx.beginPath();
      ctx.ellipse(px, py, 3.6, 2.1, t * 0.7 + i, 0, Math.PI * 2);
      ctx.fill();
    } else if (season === 'summer') {
      const px = ((seedX + Math.sin(t * 0.8 + i) * 18) % width + width) % width;
      const py = ((seedY - t * 10) % height + height) % height;
      const pulse = 0.25 + 0.35 * (Math.sin(t * 1.8 + i * 1.3) * 0.5 + 0.5);
      ctx.fillStyle = `rgba(255, 240, 194, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (season === 'autumn') {
      const px = ((seedX + t * 28 + Math.sin(t * 1.5 + i) * 16) % width + width) % width;
      const py = (seedY + t * 30) % height;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 128, 76, 0.75)' : 'rgba(228, 174, 92, 0.72)';
      ctx.beginPath();
      ctx.ellipse(px, py, 4.2, 2.2, t + i, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const px = ((seedX + Math.sin(t * 0.9 + i * 1.1) * 14) % width + width) % width;
      const py = (seedY + t * 26) % height;
      ctx.fillStyle = 'rgba(242, 246, 252, 0.78)';
      ctx.beginPath();
      ctx.arc(px, py, i % 3 === 0 ? 2.5 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export default function PhilosopherGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<SoundscapeController | null>(null);

  const [act, setAct] = useState<GameAct>('intro');
  const [phase, setPhase] = useState<PlayPhase>('choosing');
  const [gameState, setGameState] = useState<GameState>(() => createInitialState());
  const [savedResume, setSavedResume] = useState<GameState | null>(null);

  const [activeLocationId, setActiveLocationId] = useState<LocationId>('study');
  const [stormyEvening, setStormyEvening] = useState(false);
  const [recentBoosts, setRecentBoosts] = useState<readonly { trait: TraitId; amount: number }[]>([]);
  const [expandedMemoryStage, setExpandedMemoryStage] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [typedCount, setTypedCount] = useState<number>(999);

  const [hud, setHud] = useState({
    age: 8,
    seasonLabel: '봄',
    timeLabel: '아침',
    isLeaping: false,
  });

  // Act 4: Sacred verbatim 6-line common ending reveal
  const [commonVisibleLines, setCommonVisibleLines] = useState(0);
  const [commonCreditVisible, setCommonCreditVisible] = useState(false);
  const [commonContinueVisible, setCommonContinueVisible] = useState(false);

  // Act 5: Shareable 1080×1680 dark result card
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [cardBusy, setCardBusy] = useState(false);
  const [shareStatus, setShareStatus] = useState<string>('');
  const [canNativeShare, setCanNativeShare] = useState(false);

  const personalizedEnding: PersonalizedEnding | null = useMemo(
    () => (gameState.completed ? buildPersonalizedEnding(gameState) : null),
    [gameState],
  );

  const currentStage = useMemo(() => getCurrentStage(gameState), [gameState]);
  const choices = useMemo(() => getAvailableChoices(gameState), [gameState]);
  const lastHistoryEntry =
    gameState.history.length > 0 ? gameState.history[gameState.history.length - 1]! : null;
  const displayRoomState = useMemo(() => deriveRoomState(gameState), [gameState]);

  const activeLocation = LOCATIONS_BY_ID[activeLocationId];
  const activeAge =
    act === 'playing' && phase === 'reacting' && lastHistoryEntry
      ? lastHistoryEntry.age
      : hud.age;
  const portraitStage = getGrowthStageForAge(activeAge);

  const activeSpeechFull =
    act === 'playing'
      ? phase === 'choosing'
        ? (currentStage?.childQuestion ?? '')
        : (lastHistoryEntry?.reactionText ?? '')
      : '';

  const clockRef = useRef<DioramaClockState>(
    createClockState({
      timeOfDay: STAGES[0]!.startTimeOfDay,
      seasonProgress: 0,
      age: 8,
      reducedMotion: false,
    }),
  );
  const stormyRef = useRef(stormyEvening);
  stormyRef.current = stormyEvening;

  useEffect(() => {
    soundRef.current = createSoundscape();
    const restored = loadSavedRun();
    if (restored && !restored.completed) {
      setSavedResume(restored);
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotionState(mq.matches);
    clockRef.current = setReducedMotion(clockRef.current, mq.matches);
    const onMqChange = (ev: MediaQueryListEvent) => {
      setReducedMotionState(ev.matches);
      clockRef.current = setReducedMotion(clockRef.current, ev.matches);
    };
    mq.addEventListener('change', onMqChange);
    setCanNativeShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');

    return () => {
      mq.removeEventListener('change', onMqChange);
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, []);

  // Crisp typewriter reveal for child dialogue
  useEffect(() => {
    if (!activeSpeechFull) {
      setTypedCount(0);
      return;
    }
    if (reducedMotion) {
      setTypedCount(activeSpeechFull.length);
      return;
    }
    setTypedCount(0);
    let count = 0;
    const id = window.setInterval(() => {
      count += 2;
      if (count >= activeSpeechFull.length) {
        setTypedCount(activeSpeechFull.length);
        window.clearInterval(id);
      } else {
        setTypedCount(count);
      }
    }, 22);
    return () => window.clearInterval(id);
  }, [activeSpeechFull, reducedMotion]);

  // Continuous atmospheric canvas loop (pauses when hidden)
  useEffect(() => {
    if (act !== 'playing' && act !== 'intro') return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudAccumulator = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (!document.hidden) {
        const prev = clockRef.current;
        const next = stepClock(prev, dt);
        clockRef.current = next;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (canvas && ctx) {
          renderAtmosphereOverlay(ctx, canvas.width, canvas.height, next, stormyRef.current);
        }

        hudAccumulator += dt;
        if (hudAccumulator >= 0.12 || prev.mode !== next.mode) {
          hudAccumulator = 0;
          const roundedAge = Math.round(next.visualAge);
          const seasonLabel = getSeasonLabelKo(getSeasonFromProgress(next.seasonProgress));
          const timeLabel = getTimeOfDayLabelKo(next.timeOfDay);
          const isLeaping = next.mode === 'leap';
          setHud((prevHud) =>
            prevHud.age === roundedAge &&
            prevHud.seasonLabel === seasonLabel &&
            prevHud.timeLabel === timeLabel &&
            prevHud.isLeaping === isLeaping
              ? prevHud
              : { age: roundedAge, seasonLabel, timeLabel, isLeaping },
          );
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [act]);

  // Soundscape arrangement sync
  const syncAudio = useCallback(
    (nextAct: GameAct, age: number, season: SeasonCycleName) => {
      const sound = soundRef.current;
      if (!sound) return;
      let arrangement: AudioArrangement = 'childhood';
      if (nextAct === 'common_ending' || nextAct === 'ending_story' || nextAct === 'result') {
        arrangement = 'ending_solo';
      } else if (age >= 16) {
        arrangement = 'youth';
      }
      sound.setArrangement(arrangement, season);
    },
    [],
  );

  // Act 4: Sacred verbatim 6-line common ending reveal sequence
  useEffect(() => {
    if (act !== 'common_ending') return;

    syncAudio('common_ending', 30, 'spring');
    setCommonVisibleLines(0);
    setCommonCreditVisible(false);
    setCommonContinueVisible(false);

    if (reducedMotion) {
      setCommonVisibleLines(COMMON_ENDING_LINES.length);
      setCommonCreditVisible(true);
      setCommonContinueVisible(true);
      return;
    }

    const timers: number[] = [];
    COMMON_ENDING_LINES.forEach((_, idx) => {
      timers.push(
        window.setTimeout(() => {
          setCommonVisibleLines(idx + 1);
        }, 650 + idx * 1450),
      );
    });
    const creditAt = 650 + COMMON_ENDING_LINES.length * 1450 + 600;
    timers.push(window.setTimeout(() => setCommonCreditVisible(true), creditAt));
    timers.push(window.setTimeout(() => setCommonContinueVisible(true), creditAt + 1400));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [act, reducedMotion, syncAudio]);

  // Pre-generate 1080×1680 dark PNG share card when reaching result screen
  useEffect(() => {
    if (act !== 'result' || !personalizedEnding) return;
    let cancelled = false;
    setCardBusy(true);
    setShareStatus('');

    renderResultCardBlob(personalizedEnding)
      .then((blob) => {
        if (!cancelled) setCardBlob(blob);
      })
      .catch(() => {
        if (!cancelled) setShareStatus('카드 이미지를 준비하는 중 문제가 생겼습니다.');
      })
      .finally(() => {
        if (!cancelled) setCardBusy(false);
      });

    return () => {
      cancelled = true;
    };
  }, [act, personalizedEnding]);

  const startFreshRun = useCallback(() => {
    clearSavedRun();
    setSavedResume(null);
    const fresh = createInitialState();
    setGameState(fresh);
    setPhase('choosing');
    setActiveLocationId(STAGES[0]!.locationId);
    setStormyEvening(false);
    setRecentBoosts([]);
    setExpandedMemoryStage(null);
    setCardBlob(null);
    setShareStatus('');

    clockRef.current = createClockState({
      timeOfDay: STAGES[0]!.startTimeOfDay,
      seasonProgress: 0,
      age: 8,
      reducedMotion,
    });
    setHud({ age: 8, seasonLabel: '봄', timeLabel: '아침', isLeaping: false });
    setAct('playing');

    soundRef.current?.unlock();
    syncAudio('playing', 8, 'spring');
  }, [reducedMotion, syncAudio]);

  const resumeSavedRun = useCallback(() => {
    if (!savedResume) return;
    const stage = getCurrentStage(savedResume) ?? STAGES[0]!;
    setGameState(savedResume);
    setPhase('choosing');
    setActiveLocationId(stage.locationId);
    setStormyEvening(stage.id === 'stage_06');
    setRecentBoosts([]);
    setExpandedMemoryStage(null);

    clockRef.current = createClockState({
      timeOfDay: stage.startTimeOfDay,
      seasonProgress: stage.index,
      age: stage.age,
      reducedMotion,
    });
    setHud({
      age: stage.age,
      seasonLabel: stage.seasonLabel,
      timeLabel: getTimeOfDayLabelKo(stage.startTimeOfDay),
      isLeaping: false,
    });
    setAct('playing');

    soundRef.current?.unlock();
    syncAudio('playing', stage.age, getSeasonFromProgress(stage.index));
  }, [savedResume, reducedMotion, syncAudio]);

  const handleToggleMute = useCallback(() => {
    soundRef.current?.unlock();
    setMuted((prev) => {
      const next = !prev;
      soundRef.current?.setMuted(next);
      return next;
    });
  }, []);

  /**
   * Princess Maker Schedule Execution Beat:
   * Selecting a choice moves the stage to the chosen destination location,
   * raises traits with floating stat-gain feedback, and shows the child's reaction.
   */
  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      if (act !== 'playing' || phase !== 'choosing') return;

      soundRef.current?.unlock();
      soundRef.current?.playChoiceChime();

      const choice = CHOICES_BY_ID[choiceId];
      const nextState = applyChoice(gameState, choiceId);
      setGameState(nextState);
      saveRun(nextState);

      if (choice) {
        setActiveLocationId(choice.locationId);
        const boosts = TRAIT_IDS.filter((t) => (choice.traits[t] ?? 0) > 0).map((t) => ({
          trait: t,
          amount: choice.traits[t] ?? 0,
        }));
        setRecentBoosts(boosts);
      }

      setPhase('reacting');
    },
    [act, phase, gameState],
  );

  const handleAdvanceAfterReaction = useCallback(() => {
    if (act !== 'playing' || phase !== 'reacting') return;

    if (clockRef.current.mode === 'leap') {
      clockRef.current = fastSettleLeap(clockRef.current);
      return;
    }

    if (gameState.completed) {
      const ending = buildPersonalizedEnding(gameState);
      setActiveLocationId(ending.ending.locationId);
      setStormyEvening(false);
      setRecentBoosts([]);
      setAct('ending_story');
      syncAudio('ending_story', 30, 'spring');
      return;
    }

    const nextStage = getCurrentStage(gameState);
    if (!nextStage) return;

    soundRef.current?.playPropInspect();
    setActiveLocationId(nextStage.locationId);
    setStormyEvening(nextStage.id === 'stage_06');
    setRecentBoosts([]);

    clockRef.current = startLeapTransition(clockRef.current, {
      toSeasonProgress: nextStage.index,
      toAge: nextStage.age,
      toTimeOfDay: nextStage.startTimeOfDay,
    });
    syncAudio('playing', nextStage.age, getSeasonFromProgress(nextStage.index));
    setPhase('choosing');
  }, [act, phase, gameState, syncAudio]);

  const handleCopyResultText = useCallback(async () => {
    if (!personalizedEnding) return;
    const { ending, profileFacts } = personalizedEnding;
    const shareText = [
      `[철학자 키우기] 내가 키워낸 철학자: ${ending.title} (${ending.schoolSubtitle})`,
      '',
      `“${ending.attitudeSentence}”`,
      '',
      `· 대표 저서: ${profileFacts.representativeBook}`,
      `· 평생의 취미: ${profileFacts.lifelongHobby}`,
      `· 가장 큰 영향을 준 스승: ${profileFacts.influentialTeacher}`,
      '',
      `${window.location.origin}/`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(shareText);
      setShareStatus('철학자 결과 텍스트를 복사했습니다.');
    } catch {
      setShareStatus('클립보드 복사를 지원하지 않는 환경입니다.');
    }
  }, [personalizedEnding]);

  const handleDownloadCard = useCallback(() => {
    if (!cardBlob || !personalizedEnding) return;
    const url = URL.createObjectURL(cardBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `philosopher-maker-${personalizedEnding.ending.id}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareStatus('결과 카드 이미지(PNG)를 저장했습니다.');
  }, [cardBlob, personalizedEnding]);

  const handleNativeShare = useCallback(async () => {
    if (!personalizedEnding || typeof navigator === 'undefined' || !navigator.share) return;
    const title = `철학자 키우기 — ${personalizedEnding.ending.title}`;
    const text = `당신이 키워낸 철학자: ${personalizedEnding.ending.title} (${personalizedEnding.ending.schoolSubtitle})\n“${personalizedEnding.ending.attitudeSentence}”`;

    try {
      if (cardBlob && typeof File !== 'undefined') {
        const file = new File([cardBlob], `philosopher-${personalizedEnding.ending.id}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          setShareStatus('결과 카드를 공유했습니다.');
          return;
        }
      }
      await navigator.share({ title, text, url: window.location.href });
      setShareStatus('결과 링크를 공유했습니다.');
    } catch {
      // User cancelled native share sheet
    }
  }, [cardBlob, personalizedEnding]);

  const boostedSet = useMemo(
    () => new Set<TraitId>(recentBoosts.map((b) => b.trait)),
    [recentBoosts],
  );

  // ── Act 1: Intro Cover ───────────────────────────────────────────────────
  if (act === 'intro') {
    return (
      <section className="pm-intro" aria-label="철학자 키우기 시작 화면">
        <div className="pm-intro__visual">
          <img src="/scenes/scene_study.jpg" alt="아침 햇살이 드는 유럽풍 서재" />
          <canvas
            ref={canvasRef}
            className="pm-stage__canvas"
            width={640}
            height={360}
            aria-hidden="true"
          />
          <div className="pm-intro__vignette" aria-hidden="true" />
        </div>
        <div className="pm-intro__body">
          <p className="pm-eyebrow">PHILOSOPHER MAKER</p>
          <h1 className="pm-intro__title">철학자 키우기</h1>
          <p className="pm-intro__desc">
            여덟 살 봄부터 서른 살까지, 서재와 도서관, 마을 광장과 호숫가를 함께 건너며
            한 아이를 철학자로 키워보세요.
          </p>
          <p className="pm-intro__meta">
            16종의 철학자 엔딩 · 6개 장소 · 3~5분 완결 · 무료·무가입
          </p>
          <div className="pm-intro__actions">
            <button type="button" className="pm-btn pm-btn--primary" onClick={startFreshRun}>
              여정 시작하기
            </button>
            {savedResume && (
              <button type="button" className="pm-btn pm-btn--outline" onClick={resumeSavedRun}>
                이어서 키우기 ({getCurrentStage(savedResume)?.age ?? 8}세)
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  // ── Act 4: Sacred Verbatim 6-Line Common Ending ──────────────────────────
  if (act === 'common_ending') {
    return (
      <section className="pm-common" aria-label="공통 엔딩 메시지">
        <div className="pm-common__poem">
          {COMMON_ENDING_LINES.map((line, idx) => (
            <p
              key={idx}
              className={`pm-common__line${idx < commonVisibleLines ? ' pm-common__line--visible' : ''}`}
            >
              {line}
            </p>
          ))}
        </div>

        <div
          className={`pm-common__credit${commonCreditVisible ? ' pm-common__credit--visible' : ''}`}
        >
          <p className="pm-common__brand">{BRAND_CREDIT.brand}</p>
          <p className="pm-common__tagline">{BRAND_CREDIT.tagline}</p>
        </div>

        <div
          className={`pm-common__next${commonContinueVisible ? ' pm-common__next--visible' : ''}`}
        >
          <button
            type="button"
            className="pm-btn pm-btn--outline"
            onClick={() => setAct('result')}
          >
            결과 카드 보기
          </button>
        </div>
      </section>
    );
  }

  // ── Act 3: 30yo Arrival Story Beat ───────────────────────────────────────
  if (act === 'ending_story' && personalizedEnding) {
    const endLoc = LOCATIONS_BY_ID[personalizedEnding.ending.locationId];
    return (
      <section className="pm-arrival" aria-label="서른 살 철학자의 탄생">
        <div className="pm-arrival__hero">
          <img
            src={personalizedEnding.ending.illustrationPath}
            alt={`${personalizedEnding.ending.title} 일러스트`}
          />
          <div className="pm-stage__caption">
            <span className="pm-stage__caption-name">
              30세 · {personalizedEnding.ending.roomSeasonLabel}
            </span>
            <span className="pm-stage__caption-sub">{endLoc.name}</span>
          </div>
        </div>
        <div className="pm-arrival__body">
          <p className="pm-eyebrow">서른 살의 계절</p>
          <h1 className="pm-intro__title" style={{ textAlign: 'left' }}>
            {personalizedEnding.ending.title}
          </h1>
          <div className="pm-arrival__lines">
            {personalizedEnding.summaryLines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button
              type="button"
              className="pm-btn pm-btn--primary"
              onClick={() => setAct('common_ending')}
            >
              마지막 문장 듣기 →
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ── Act 5: Reference-Matched Dark Collectible Philosopher Result Card ────
  if (act === 'result' && personalizedEnding) {
    const { ending, profileFacts } = personalizedEnding;
    return (
      <section className="pm-result-wrap" aria-label="철학자 결과 카드">
        <article className="pm-result-card">
          <div className="pm-result-card__art">
            <img src={ending.illustrationPath} alt={`${ending.title} 일러스트`} />
          </div>

          <header className="pm-result-card__header">
            <p className="pm-result-card__eyebrow">당신이 키워낸 철학자</p>
            <h1 className="pm-result-card__title">{ending.title}</h1>
            <p className="pm-result-card__school">{ending.schoolSubtitle}</p>
          </header>

          <hr className="pm-result-card__divider" />

          <div className="pm-result-card__bio">
            {ending.bioParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <hr className="pm-result-card__divider" />

          <dl className="pm-result-card__facts">
            <div className="pm-fact-row">
              <dt>대표 저서</dt>
              <dd>{profileFacts.representativeBook}</dd>
            </div>
            <div className="pm-fact-row">
              <dt>평생의 취미</dt>
              <dd>{profileFacts.lifelongHobby}</dd>
            </div>
            <div className="pm-fact-row">
              <dt>가장 큰 영향을 준 스승</dt>
              <dd>{profileFacts.influentialTeacher}</dd>
            </div>
          </dl>

          <blockquote className="pm-result-card__quote">
            “{ending.attitudeSentence}”
          </blockquote>

          <button
            type="button"
            className="pm-result-card__copy-cta"
            onClick={handleCopyResultText}
          >
            나의 철학자 결과 복사
          </button>
        </article>

        <div className="pm-result-actions">
          <button
            type="button"
            className="pm-btn pm-btn--primary"
            onClick={handleDownloadCard}
            disabled={cardBusy || !cardBlob}
          >
            {cardBusy ? '카드 생성 중...' : '카드 이미지 저장 (PNG)'}
          </button>
          {canNativeShare && (
            <button
              type="button"
              className="pm-btn pm-btn--outline"
              onClick={handleNativeShare}
              disabled={cardBusy}
            >
              공유하기
            </button>
          )}
          <button type="button" className="pm-btn pm-btn--ghost" onClick={startFreshRun}>
            처음부터 다시 키우기
          </button>
        </div>

        <p className="pm-share-status" role="status" aria-live="polite">
          {shareStatus}
        </p>

        <details className="pm-journey-details">
          <summary>지나온 여정의 기록 보기 (8세 → 30세)</summary>
          <div className="pm-journey-details__body">
            {personalizedEnding.summaryLines.map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        </details>
      </section>
    );
  }

  // ── Act 2: Compressed Princess Maker Raising Gameplay ────────────────────
  const visibleSpeech = activeSpeechFull.slice(0, typedCount);

  return (
    <div className="pm-shell">
      {/* Top Princess Maker Date / Location / Progress Bar */}
      <header className="pm-topbar" aria-label="진행 상태">
        <div className="pm-topbar__left">
          <span className="pm-age-badge">
            {activeAge}세 · {hud.seasonLabel}
          </span>
          <span className="pm-location-pill">{activeLocation.name}</span>
        </div>

        <div className="pm-timeline" aria-label="8단계 성장 진행도">
          <span>8세</span>
          <span className="pm-timeline__dots">
            {STAGES.map((st, idx) => {
              const done = idx < gameState.currentStageIndex;
              const current = idx === gameState.currentStageIndex && !gameState.completed;
              return (
                <span
                  key={st.id}
                  className={`pm-timeline__dot${done ? ' pm-timeline__dot--done' : ''}${current ? ' pm-timeline__dot--current' : ''}`}
                  title={`${st.age}세 · ${st.topic}`}
                />
              );
            })}
          </span>
          <span>30세</span>
        </div>

        <div className="pm-topbar__actions">
          <button
            type="button"
            className="pm-icon-btn"
            onClick={handleToggleMute}
            aria-pressed={muted}
          >
            {muted ? '음소거됨' : '소리 켜짐'}
          </button>
          <button type="button" className="pm-icon-btn" onClick={startFreshRun}>
            처음부터
          </button>
        </div>
      </header>

      {/* Main 2-Column Princess Maker Workspace */}
      <div className="pm-workspace">
        <div className="pm-main-col">
          {/* Painted Location Stage + Live Day/Night & Seasonal Atmosphere */}
          <div
            className="pm-stage"
            onClick={() => {
              if (clockRef.current.mode === 'leap') {
                clockRef.current = fastSettleLeap(clockRef.current);
              }
            }}
          >
            <img
              key={activeLocation.id}
              src={activeLocation.imagePath}
              alt={`${activeLocation.name} 풍경`}
              className={`pm-stage__img${hud.isLeaping ? ' pm-stage__img--leaping' : ''}`}
            />
            <canvas
              ref={canvasRef}
              className="pm-stage__canvas"
              width={640}
              height={400}
              aria-hidden="true"
            />
            <div className="pm-stage__caption">
              <span className="pm-stage__caption-name">{activeLocation.name}</span>
              <span className="pm-stage__caption-sub">{activeLocation.subtitle}</span>
            </div>
            <span className="pm-stage__time-chip">
              {hud.seasonLabel} · {hud.timeLabel}
            </span>

            {hud.isLeaping && (
              <div className="pm-stage__leap-banner" role="status">
                시간이 흐르며 다음 계절로 건너갑니다…
              </div>
            )}

            {phase === 'reacting' && recentBoosts.length > 0 && (
              <div className="pm-stage__toasts" aria-live="polite">
                {recentBoosts.map((b) => (
                  <span key={b.trait} className="pm-stat-toast">
                    {TRAIT_LABELS_KO[b.trait]} +{b.amount}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Princess Maker Portrait Dialogue & Command Cabinet */}
          <section className="pm-dialogue-card" aria-label="아이와의 대화 및 선택">
            <div className="pm-dialogue-head">
              <div className="pm-portrait-frame">
                <img
                  src={PORTRAIT_PATHS[portraitStage]}
                  alt={`${activeAge}세 아이의 초상`}
                />
                <span className="pm-portrait-age">{activeAge}세</span>
              </div>

              <div className="pm-dialogue-text">
                <div className="pm-speaker-row">
                  <span className="pm-speaker-name">{getSpeakerLabel(activeAge)}</span>
                  {currentStage && phase === 'choosing' && (
                    <span className="pm-topic-tag">
                      0{currentStage.index + 1}/08 · {currentStage.topic}
                    </span>
                  )}
                  {phase === 'reacting' && lastHistoryEntry?.tensionKind === 'pushback' && (
                    <span className="pm-tension-tag">아이만의 생각이 자라났다</span>
                  )}
                </div>

                {phase === 'choosing' && currentStage && (
                  <p className="pm-stage-prompt">{currentStage.prompt}</p>
                )}

                <p className="pm-speech" aria-live="polite">
                  “{visibleSpeech}”
                </p>
              </div>
            </div>

            {phase === 'choosing' ? (
              <div className="pm-choices" role="group" aria-label="선택지">
                {choices.map((choice, idx) => {
                  const dest = LOCATIONS_BY_ID[choice.locationId];
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      className="pm-choice-btn"
                      onClick={() => handleSelectChoice(choice.id)}
                    >
                      <span className="pm-choice-btn__top">
                        <span className="pm-choice-key">{OPTION_LABELS[idx]}</span>
                        <span className="pm-choice-loc">{dest.name}</span>
                      </span>
                      <span className="pm-choice-label">{choice.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="pm-reaction-footer">
                <div className="pm-delta-pills">
                  {recentBoosts.map((b) => (
                    <span key={b.trait} className="pm-delta-pill">
                      {TRAIT_LABELS_KO[b.trait]} +{b.amount}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="pm-btn pm-btn--primary"
                  onClick={handleAdvanceAfterReaction}
                >
                  {gameState.completed ? '서른 살의 문턱으로 →' : '다음 계절로 →'}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Princess Maker Status Window & Memory Log */}
        <aside className="pm-side-col" aria-label="성장 상태창">
          <section className="pm-panel">
            <div className="pm-panel__head">
              <h2 className="pm-panel__title">사유 성향</h2>
              <span className="pm-panel__sub">내면의 결실</span>
            </div>
            <div className="pm-stats-list">
              {TRAIT_IDS.map((trait) => {
                const value = gameState.traits[trait];
                const pct = Math.min(100, Math.round((value / 12) * 100));
                const boosted = boostedSet.has(trait);
                return (
                  <div
                    key={trait}
                    className={`pm-stat-row${boosted ? ' pm-stat-row--boosted' : ''}`}
                  >
                    <span className="pm-stat-row__label">{TRAIT_LABELS_KO[trait]}</span>
                    <div
                      className="pm-stat-row__track"
                      role="progressbar"
                      aria-label={TRAIT_LABELS_KO[trait]}
                      aria-valuenow={value}
                      aria-valuemin={0}
                      aria-valuemax={12}
                    >
                      <div className="pm-stat-row__fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="pm-stat-row__val">{value}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="pm-panel">
            <div className="pm-panel__head">
              <h2 className="pm-panel__title">쌓인 기억</h2>
              <span className="pm-panel__sub">{displayRoomState.props.length}/6 기록</span>
            </div>
            <div className="pm-memories">
              {displayRoomState.props.length === 0 ? (
                <p className="pm-memory-empty">
                  아이와 나눈 선택과 만남이 이곳에 차곡차곡 기록됩니다.
                </p>
              ) : (
                displayRoomState.props.map((prop) => {
                  const isOpen = expandedMemoryStage === prop.slotId;
                  return (
                    <button
                      key={prop.slotId}
                      type="button"
                      className={`pm-memory-item${isOpen ? ' pm-memory-item--open' : ''}`}
                      onClick={() =>
                        setExpandedMemoryStage((prev) =>
                          prev === prop.slotId ? null : prop.slotId,
                        )
                      }
                      aria-expanded={isOpen}
                    >
                      <span className="pm-memory-item__top">
                        <span className="pm-memory-item__name">{prop.name}</span>
                        <span className="pm-memory-item__age">{prop.age}세</span>
                      </span>
                      {isOpen && <p className="pm-memory-item__note">“{prop.inspectMemory}”</p>}
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
