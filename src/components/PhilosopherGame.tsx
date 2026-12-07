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
  PHILOSOPHERS_BY_ID,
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
import type { DioramaClockState, SeasonCycleName } from '../diorama/types';
import {
  applyChoice,
  buildPersonalizedEnding,
  createInitialState,
  getAvailableChoices,
  getCurrentStage,
  TRAIT_IDS,
  TRAIT_LABELS_KO,
  type GameState,
  type LocationId,
  type PersonalizedEnding,
  type TraitId,
} from '../engine/index';
import { ChoiceWindow } from './game/ChoiceWindow';
import { DialogueBox, type FaceExpression } from './game/DialogueBox';
import { PhilosopherRow } from './game/PhilosopherRow';
import { PixelStage } from './game/PixelStage';
import { StatusPanel } from './game/StatusPanel';
import { clearSavedRun, loadSavedRun, saveRun } from './run-storage';

type GameAct = 'intro' | 'playing' | 'ending_story' | 'common_ending' | 'result';

/**
 * Princess Maker-style beats within one stage. The pixel scene is the default view; the talk window
 * (face + text) appears only for `narration`, `question` and `reaction`.
 *   arrive → narration → question (+ command window once the question is fully shown) → reaction → leap → arrive …
 */
type Beat = 'arrive' | 'narration' | 'question' | 'reaction' | 'leap';

const CHILD_NAME = '아이';

function getGrowthStageForAge(age: number): 0 | 1 | 2 | 3 {
  if (age <= 10) return 0;
  if (age <= 14) return 1;
  if (age <= 24) return 2;
  return 3;
}

export default function PhilosopherGame() {
  const soundRef = useRef<SoundscapeController | null>(null);

  const [act, setAct] = useState<GameAct>('intro');
  const [beat, setBeat] = useState<Beat>('arrive');
  const [gameState, setGameState] = useState<GameState>(() => createInitialState());
  const [savedResume, setSavedResume] = useState<GameState | null>(null);

  const [activeLocationId, setActiveLocationId] = useState<LocationId>('study');
  const [stormyEvening, setStormyEvening] = useState(false);
  const [recentBoosts, setRecentBoosts] = useState<readonly { trait: TraitId; amount: number }[]>([]);
  const [statusOpen, setStatusOpen] = useState(false);

  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [typedCount, setTypedCount] = useState<number>(999);

  const [hud, setHud] = useState({ age: 8, seasonLabel: '봄', timeLabel: '아침', isLeaping: false });

  // Act 4: verbatim 6-line common ending reveal
  const [commonVisibleLines, setCommonVisibleLines] = useState(0);
  const [commonCreditVisible, setCommonCreditVisible] = useState(false);
  const [commonContinueVisible, setCommonContinueVisible] = useState(false);

  // Act 5: shareable result card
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

  const activeLocation = LOCATIONS_BY_ID[activeLocationId];
  const activeAge = beat === 'reaction' && lastHistoryEntry ? lastHistoryEntry.age : hud.age;
  const growthStage = getGrowthStageForAge(activeAge);

  const speechText =
    act !== 'playing'
      ? ''
      : beat === 'narration'
        ? (currentStage?.prompt ?? '')
        : beat === 'question'
          ? (currentStage?.childQuestion ?? '')
          : beat === 'reaction'
            ? (lastHistoryEntry?.reactionText ?? '')
            : '';
  const speechDone = typedCount >= speechText.length;

  const clockRef = useRef<DioramaClockState>(
    createClockState({
      timeOfDay: STAGES[0]!.startTimeOfDay,
      seasonProgress: 0,
      age: 8,
      reducedMotion: false,
    }),
  );

  useEffect(() => {
    soundRef.current = createSoundscape();
    const restored = loadSavedRun();
    if (restored && !restored.completed) setSavedResume(restored);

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

  // Typewriter reveal for whatever the talk window currently says.
  useEffect(() => {
    if (!speechText) {
      setTypedCount(0);
      return;
    }
    if (reducedMotion) {
      setTypedCount(speechText.length);
      return;
    }
    setTypedCount(0);
    let count = 0;
    const id = window.setInterval(() => {
      count += 1;
      if (count >= speechText.length) {
        setTypedCount(speechText.length);
        window.clearInterval(id);
      } else {
        setTypedCount(count);
      }
    }, 28);
    return () => window.clearInterval(id);
  }, [speechText, reducedMotion]);

  // Continuous clock (the PixelStage canvas reads clockRef each frame).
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
        hudAccumulator += dt;
        if (hudAccumulator >= 0.12 || prev.mode !== next.mode) {
          hudAccumulator = 0;
          const roundedAge = Math.round(next.visualAge);
          const seasonLabel = getSeasonLabelKo(getSeasonFromProgress(next.seasonProgress));
          const timeLabel = getTimeOfDayLabelKo(next.timeOfDay);
          const isLeaping = next.mode === 'leap';
          setHud((h) =>
            h.age === roundedAge && h.seasonLabel === seasonLabel && h.timeLabel === timeLabel && h.isLeaping === isLeaping
              ? h
              : { age: roundedAge, seasonLabel, timeLabel, isLeaping },
          );
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [act]);

  // arrive: let the pixel scene breathe on its own before anyone speaks.
  useEffect(() => {
    if (act !== 'playing' || beat !== 'arrive') return;
    const id = window.setTimeout(() => setBeat('narration'), reducedMotion ? 0 : 1100);
    return () => window.clearTimeout(id);
  }, [act, beat, reducedMotion]);

  // leap ends when the clock settles back to ambient.
  useEffect(() => {
    if (act === 'playing' && beat === 'leap' && !hud.isLeaping && clockRef.current.mode !== 'leap') {
      setBeat('arrive');
    }
  }, [act, beat, hud.isLeaping]);

  const syncAudio = useCallback((nextAct: GameAct, age: number, season: SeasonCycleName) => {
    const sound = soundRef.current;
    if (!sound) return;
    let arrangement: AudioArrangement = 'childhood';
    if (nextAct === 'common_ending' || nextAct === 'ending_story' || nextAct === 'result') {
      arrangement = 'ending_solo';
    } else if (age >= 16) {
      arrangement = 'youth';
    }
    sound.setArrangement(arrangement, season);
  }, []);

  // Act 4: verbatim 6-line common ending reveal sequence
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
      timers.push(window.setTimeout(() => setCommonVisibleLines(idx + 1), 650 + idx * 1450));
    });
    const creditAt = 650 + COMMON_ENDING_LINES.length * 1450 + 600;
    timers.push(window.setTimeout(() => setCommonCreditVisible(true), creditAt));
    timers.push(window.setTimeout(() => setCommonContinueVisible(true), creditAt + 1400));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [act, reducedMotion, syncAudio]);

  // Pre-render the share card PNG on the result screen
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
    setGameState(createInitialState());
    setBeat('arrive');
    setActiveLocationId(STAGES[0]!.locationId);
    setStormyEvening(false);
    setRecentBoosts([]);
    setStatusOpen(false);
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
    setBeat('arrive');
    setActiveLocationId(stage.locationId);
    setStormyEvening(stage.id === 'stage_06');
    setRecentBoosts([]);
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

  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      if (act !== 'playing' || beat !== 'question') return;
      soundRef.current?.unlock();
      soundRef.current?.playChoiceChime();

      const choice = CHOICES_BY_ID[choiceId];
      const nextState = applyChoice(gameState, choiceId);
      setGameState(nextState);
      saveRun(nextState);
      if (choice) {
        setActiveLocationId(choice.locationId);
        setRecentBoosts(
          TRAIT_IDS.filter((t) => (choice.traits[t] ?? 0) > 0).map((t) => ({ trait: t, amount: choice.traits[t] ?? 0 })),
        );
      }
      setBeat('reaction');
    },
    [act, beat, gameState],
  );

  const leaveReaction = useCallback(() => {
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
    setBeat('leap');
  }, [gameState, syncAudio]);

  /** Click / Enter / Space on the talk window: finish typing first, then move to the next beat. */
  const handleAdvance = useCallback(() => {
    if (act !== 'playing') return;
    if (!speechDone) {
      setTypedCount(speechText.length);
      return;
    }
    if (beat === 'narration') setBeat('question');
    else if (beat === 'reaction') leaveReaction();
  }, [act, beat, speechDone, speechText, leaveReaction]);

  useEffect(() => {
    if (act !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'SUMMARY')) return;
      if (beat === 'narration' || beat === 'reaction' || (beat === 'question' && !speechDone)) {
        e.preventDefault();
        handleAdvance();
      } else if (beat === 'leap') {
        clockRef.current = fastSettleLeap(clockRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, beat, speechDone, handleAdvance]);

  const handleCopyResultText = useCallback(async () => {
    if (!personalizedEnding) return;
    const { ending, profileFacts } = personalizedEnding;
    const names = ending.philosopherIds.map((id) => PHILOSOPHERS_BY_ID[id].nameKo).join(' · ');
    const shareText = [
      `[철학자 키우기] 내가 키워낸 철학자: ${ending.title} (${ending.schoolSubtitle})`,
      '',
      `“${ending.attitudeSentence}”`,
      '',
      `· 대표 저서: ${profileFacts.representativeBook}`,
      `· 마음에 남은 첫 대답: ${profileFacts.firstAnswer}`,
      `· 가장 큰 영향을 준 사상가: ${profileFacts.influentialThinker}`,
      `· 닮은 길을 걸었던 철학자: ${names}`,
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
        const file = new File([cardBlob], `philosopher-${personalizedEnding.ending.id}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          setShareStatus('결과 카드를 공유했습니다.');
          return;
        }
      }
      await navigator.share({ title, text, url: window.location.href });
      setShareStatus('결과 링크를 공유했습니다.');
    } catch {
      // user cancelled the share sheet
    }
  }, [cardBlob, personalizedEnding]);

  // ── Act 1: Intro ─────────────────────────────────────────────────────────
  if (act === 'intro') {
    return (
      <section className="pm-intro" aria-label="철학자 키우기 시작 화면">
        <PixelStage
          plateSrc={LOCATIONS_BY_ID.study.imagePath}
          plateAlt="아침 볕이 드는 창가 서재"
          clockRef={clockRef}
          stormy={false}
          leaping={false}
        />
        <div className="pm-intro__body">
          <p className="pm-eyebrow">PHILOSOPHER MAKER</p>
          <h1 className="pm-intro__title">철학자 키우기</h1>
          <p className="pm-intro__desc">
            여덟 살 봄부터 서른 살까지, 아이는 계절마다 당신에게 하나씩 묻습니다. 안다는 것, 좋은 삶,
            자유와 고통에 대해. 당신의 대답이 한 아이를 철학자로 키웁니다.
          </p>
          <p className="pm-intro__meta">16종의 철학자 엔딩 · 8개의 물음 · 3~5분 완결 · 무료·무가입</p>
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

  // ── Act 4: Verbatim 6-line common ending ─────────────────────────────────
  if (act === 'common_ending') {
    return (
      <section className="pm-common" aria-label="공통 엔딩 메시지">
        <div className="pm-common__poem">
          {COMMON_ENDING_LINES.map((line, idx) => (
            <p key={idx} className={`pm-common__line${idx < commonVisibleLines ? ' pm-common__line--visible' : ''}`}>
              {line}
            </p>
          ))}
        </div>
        <div className={`pm-common__credit${commonCreditVisible ? ' pm-common__credit--visible' : ''}`}>
          <p className="pm-common__brand">{BRAND_CREDIT.brand}</p>
          <p className="pm-common__tagline">{BRAND_CREDIT.tagline}</p>
        </div>
        <div className={`pm-common__next${commonContinueVisible ? ' pm-common__next--visible' : ''}`}>
          <button type="button" className="pm-btn pm-btn--outline" onClick={() => setAct('result')}>
            결과 카드 보기
          </button>
        </div>
      </section>
    );
  }

  // ── Act 3: 30yo arrival ──────────────────────────────────────────────────
  if (act === 'ending_story' && personalizedEnding) {
    const endLoc = LOCATIONS_BY_ID[personalizedEnding.ending.locationId];
    return (
      <section className="pm-arrival" aria-label="서른 살 철학자의 탄생">
        <div className="pm-arrival__hero">
          <img
            className="pm-pixel-img"
            src={personalizedEnding.ending.illustrationPath}
            alt={`${personalizedEnding.ending.title} 일러스트`}
            width={480}
            height={360}
          />
          <div className="pm-stage__caption">
            <span className="pm-stage__caption-name">30세 · {personalizedEnding.ending.roomSeasonLabel}</span>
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
            <button type="button" className="pm-btn pm-btn--primary" onClick={() => setAct('common_ending')}>
              마지막 문장 듣기 →
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ── Act 5: Result card ───────────────────────────────────────────────────
  if (act === 'result' && personalizedEnding) {
    const { ending, profileFacts } = personalizedEnding;
    return (
      <section className="pm-result-wrap" aria-label="철학자 결과 카드">
        <article className="pm-result-card">
          <div className="pm-result-card__art">
            <img className="pm-pixel-img" src={ending.illustrationPath} alt={`${ending.title} 일러스트`} width={480} height={360} />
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
              <dt>마음에 남은 첫 대답</dt>
              <dd>{profileFacts.firstAnswer}</dd>
            </div>
            <div className="pm-fact-row">
              <dt>가장 큰 영향을 준 사상가</dt>
              <dd>{profileFacts.influentialThinker}</dd>
            </div>
          </dl>
          <blockquote className="pm-result-card__quote">“{ending.attitudeSentence}”</blockquote>
          <PhilosopherRow ids={ending.philosopherIds} />
          <button type="button" className="pm-result-card__copy-cta" onClick={handleCopyResultText}>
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
            <button type="button" className="pm-btn pm-btn--outline" onClick={handleNativeShare} disabled={cardBusy}>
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

  // ── Act 2: Raising gameplay — pixel scene first, talk window only while speaking ──
  const pushback = beat === 'reaction' && lastHistoryEntry?.tensionKind === 'pushback';
  const faceExpression: FaceExpression = beat === 'question' ? 'curious' : pushback ? 'pushback' : 'neutral';
  const talking = beat === 'narration' || beat === 'question' || beat === 'reaction';

  return (
    <div className="pm-shell">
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
            onClick={() => setStatusOpen((v) => !v)}
            aria-expanded={statusOpen}
            aria-controls="pm-status"
          >
            상태창
          </button>
          <button type="button" className="pm-icon-btn" onClick={handleToggleMute} aria-pressed={muted}>
            {muted ? '음소거됨' : '소리 켜짐'}
          </button>
          <button type="button" className="pm-icon-btn" onClick={startFreshRun}>
            처음부터
          </button>
        </div>
      </header>

      <div className="pm-play">
        <PixelStage
          plateSrc={activeLocation.imagePath}
          plateAlt={`${activeLocation.name} — ${hud.seasonLabel} ${hud.timeLabel}`}
          clockRef={clockRef}
          stormy={stormyEvening}
          leaping={hud.isLeaping}
          onClick={() => {
            if (clockRef.current.mode === 'leap') clockRef.current = fastSettleLeap(clockRef.current);
            else if (talking) handleAdvance();
          }}
        >
          <div className="pm-stage__caption">
            <span className="pm-stage__caption-name">{activeLocation.name}</span>
            <span className="pm-stage__caption-sub">
              {hud.seasonLabel} · {hud.timeLabel}
            </span>
          </div>

          {hud.isLeaping && (
            <div className="pm-stage__leap-banner" role="status">
              시간이 흐르며 다음 계절로 건너갑니다…
            </div>
          )}

          {beat === 'question' && speechDone && currentStage && (
            <ChoiceWindow title="아이에게 어떻게 대답할까요?" choices={choices} onSelect={handleSelectChoice} />
          )}

          {talking && (
            <DialogueBox
              speaker={beat === 'narration' ? null : `${CHILD_NAME} · ${activeAge}세`}
              face={beat === 'narration' ? null : { stage: growthStage, expression: faceExpression }}
              text={speechText}
              typedCount={typedCount}
              tag={
                beat === 'question' && currentStage
                  ? `0${currentStage.index + 1}/08 · ${currentStage.topic}`
                  : pushback
                    ? '아이만의 생각이 자라났다'
                    : undefined
              }
              extra={
                beat === 'reaction' && recentBoosts.length > 0 ? (
                  <div className="pm-talk__pills" aria-label="자라난 성향">
                    {recentBoosts.map((b) => (
                      <span key={b.trait} className="pm-delta-pill">
                        {TRAIT_LABELS_KO[b.trait]} +{b.amount}
                      </span>
                    ))}
                  </div>
                ) : undefined
              }
              showAdvance={beat !== 'question'}
              onAdvance={handleAdvance}
            />
          )}
        </PixelStage>

        <StatusPanel
          id="pm-status"
          open={statusOpen}
          gameState={gameState}
          boosted={recentBoosts}
          onClose={() => setStatusOpen(false)}
        />
      </div>
    </div>
  );
}
