import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createSoundscape,
  type AudioArrangement,
  type SoundscapeController,
} from '../audio/index';
import {
  BRAND_CREDIT,
  CHOICES_BY_ID,
  COMMON_ENDING_CODA_LINES,
  COMMON_ENDING_LINES,
  LOCATIONS_BY_ID,
  PHILOSOPHERS_BY_ID,
  PROPS_BY_ID,
  STAGES,
  STAGES_BY_ID,
} from '../data/index';
import { CONVERSATIONS, getConversationAfter, type Conversation } from '../data/conversations';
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
import { DialogueBox, faceSrc, type FaceExpression } from './game/DialogueBox';
import { EndingStage } from './game/EndingStage';
import { PhilosopherRow } from './game/PhilosopherRow';
import { PixelStage } from './game/PixelStage';
import { StatusPanel } from './game/StatusPanel';
import { trackGameEvent } from './analytics';
import {
  clearSavedRun,
  loadSavedRun,
  saveRun,
  type ConversationChoicesRecord,
  type SavedRun,
} from './run-storage';

type GameAct = 'intro' | 'playing' | 'ending_story' | 'common_ending' | 'result';

/**
 * Princess Maker-style beats within one stage. The pixel scene is the default view; the talk window
 * (face + text) appears only for `narration`, `question` and `reaction`.
 *   arrive → narration → question (+ command window once the question is fully shown) → reaction → leap → arrive …
 * After age 24's reaction, `final_leap` sweeps 6 years (24yo winter night → 30yo spring morning) before Act 3.
 */
type Beat = 'arrive' | 'narration' | 'question' | 'reaction' | 'leap' | 'final_leap';

const CHILD_NAME = '아이';
const COMMON_ENDING_SEQUENCE = [...COMMON_ENDING_LINES, ...COMMON_ENDING_CODA_LINES];
const JOURNEY = [...STAGES, ...CONVERSATIONS].sort((left, right) => left.age - right.age);

function getConversationProgress(nextStageIndex: number): number {
  return nextStageIndex - 0.5;
}

function getGrowthStageForAge(age: number): 0 | 1 | 2 | 3 {
  if (age <= 10) return 0;
  if (age <= 14) return 1;
  if (age < 20) return 2;
  return 3;
}

interface ChronicleEntry {
  readonly id: string;
  readonly age: number;
  readonly topic: string;
  readonly answerLabel: string;
  readonly childReply: string;
  readonly isPushback: boolean;
  readonly propName?: string;
  readonly propMemory?: string;
}

export default function PhilosopherGame() {
  const soundRef = useRef<SoundscapeController | null>(null);
  const commonEndingRef = useRef<HTMLElement | null>(null);
  const statusBtnRef = useRef<HTMLButtonElement | null>(null);

  const [act, setAct] = useState<GameAct>('intro');
  const [beat, setBeat] = useState<Beat>('arrive');
  const [gameState, setGameState] = useState<GameState>(() => createInitialState());
  const [savedResume, setSavedResume] = useState<SavedRun | null>(null);
  const [conversation, setConversation] = useState<Conversation>();
  const [conversationReply, setConversationReply] = useState('');
  const [conversationChoices, setConversationChoices] = useState<ConversationChoicesRecord>({});

  const [activeLocationId, setActiveLocationId] = useState<LocationId>('study');
  const [stormyEvening, setStormyEvening] = useState(false);
  const [recentBoosts, setRecentBoosts] = useState<readonly { trait: TraitId; amount: number }[]>([]);
  const [latestPropId, setLatestPropId] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);

  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [typedCount, setTypedCount] = useState<number>(999);

  const [hud, setHud] = useState({ age: 8, seasonLabel: '봄', timeLabel: '아침', isLeaping: false });

  // Act 3: gentle sequential reveal of the 4-line 30yo summary
  const [arrivalVisibleLines, setArrivalVisibleLines] = useState(0);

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
  const stageChoices = useMemo(() => getAvailableChoices(gameState), [gameState]);
  const currentQuestion = conversation ?? currentStage;
  const choices = conversation?.choices ?? stageChoices;
  const lastHistoryEntry =
    gameState.history.length > 0 ? gameState.history[gameState.history.length - 1]! : null;

  const activeLocation = LOCATIONS_BY_ID[activeLocationId];
  const activeAge = beat === 'reaction' ? (conversation?.age ?? lastHistoryEntry?.age ?? hud.age) : hud.age;
  const growthStage = getGrowthStageForAge(activeAge);

  const speechText =
    act !== 'playing'
      ? ''
      : beat === 'narration'
        ? (currentQuestion?.prompt ?? '')
        : beat === 'question'
          ? (currentQuestion?.childQuestion ?? '')
          : beat === 'reaction'
            ? (conversation ? conversationReply : (lastHistoryEntry?.reactionText ?? ''))
            : '';
  const speechDone = typedCount >= speechText.length;

  const journeyChronicle: readonly ChronicleEntry[] = useMemo(() => {
    const items: ChronicleEntry[] = [];
    for (const entry of gameState.history) {
      const stage = STAGES_BY_ID[entry.stageId];
      const choice = CHOICES_BY_ID[entry.choiceId];
      const prop = entry.propId ? PROPS_BY_ID[entry.propId] : undefined;
      if (!stage || !choice) continue;
      items.push({
        id: stage.id,
        age: stage.age,
        topic: stage.topic,
        answerLabel: choice.label,
        childReply: entry.reactionText,
        isPushback: entry.tensionKind === 'pushback',
        propName: prop?.name,
        propMemory: prop?.inspectMemory,
      });
    }
    for (const conv of CONVERSATIONS) {
      const pickedId = conversationChoices[conv.id];
      if (!pickedId) continue;
      const picked = conv.choices.find((c) => c.id === pickedId);
      if (!picked) continue;
      items.push({
        id: conv.id,
        age: conv.age,
        topic: conv.topic,
        answerLabel: picked.label,
        childReply: picked.childReply,
        isPushback: false,
      });
    }
    return items.sort((a, b) => a.age - b.age);
  }, [gameState.history, conversationChoices]);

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
    if (restored && !restored.state.completed) setSavedResume(restored);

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

  const syncAudio = useCallback(
    (nextAct: GameAct, age: number, season: SeasonCycleName, isStormy = false) => {
      const sound = soundRef.current;
      if (!sound) return;
      let arrangement: AudioArrangement = 'childhood';
      if (nextAct === 'common_ending' || nextAct === 'ending_story' || nextAct === 'result') {
        arrangement = 'ending_solo';
      } else if (isStormy) {
        arrangement = 'stormy';
      } else if (age >= 16) {
        arrangement = 'youth';
      }
      sound.setArrangement(arrangement, season);
    },
    [],
  );

  // Regular leap & final 24→30yo leap settle when the clock returns to ambient.
  useEffect(() => {
    if (act !== 'playing' || hud.isLeaping || clockRef.current.mode === 'leap') return;
    if (beat === 'leap') {
      setBeat('arrive');
    } else if (beat === 'final_leap' && personalizedEnding) {
      setActiveLocationId(personalizedEnding.ending.locationId);
      setAct('ending_story');
      soundRef.current?.playEndingChime();
      syncAudio('ending_story', 30, 'spring', false);
      trackGameEvent({ name: 'game_complete', endingId: personalizedEnding.ending.id });
    }
  }, [act, beat, hud.isLeaping, personalizedEnding, syncAudio]);

  // Act 3: gentle sequential fade-in of the 4-line 30yo arrival summary
  useEffect(() => {
    if (act !== 'ending_story' || !personalizedEnding) return;
    const total = personalizedEnding.summaryLines.length;
    if (reducedMotion) {
      setArrivalVisibleLines(total);
      return;
    }
    setArrivalVisibleLines(1);
    const timers: number[] = [];
    for (let i = 2; i <= total; i++) {
      timers.push(window.setTimeout(() => setArrivalVisibleLines(i), (i - 1) * 440));
    }
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [act, personalizedEnding, reducedMotion]);

  // Act 4: verbatim 6-line common ending reveal sequence
  useEffect(() => {
    if (act !== 'common_ending') return;
    syncAudio('common_ending', 30, 'spring', false);
    setCommonVisibleLines(0);
    setCommonCreditVisible(false);
    setCommonContinueVisible(false);

    if (reducedMotion) {
      setCommonVisibleLines(COMMON_ENDING_SEQUENCE.length);
      setCommonCreditVisible(true);
      setCommonContinueVisible(true);
      return;
    }
    const timers: number[] = [];
    COMMON_ENDING_LINES.forEach((_, idx) => {
      // Subtle extra breath between the three 2-line stanzas
      const stanzaExtra = Math.floor(idx / 2) * 320;
      timers.push(window.setTimeout(() => setCommonVisibleLines(idx + 1), 650 + idx * 1420 + stanzaExtra));
    });
    const codaStartAt = 650 + COMMON_ENDING_LINES.length * 1420 + 2 * 320 + 520;
    COMMON_ENDING_CODA_LINES.forEach((_, idx) => {
      timers.push(
        window.setTimeout(
          () => setCommonVisibleLines(COMMON_ENDING_LINES.length + idx + 1),
          codaStartAt + idx * 1450,
        ),
      );
    });
    const creditAt = codaStartAt + (COMMON_ENDING_CODA_LINES.length - 1) * 1450 + 2600;
    timers.push(window.setTimeout(() => setCommonCreditVisible(true), creditAt));
    timers.push(window.setTimeout(() => setCommonContinueVisible(true), creditAt + 1400));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [act, reducedMotion, syncAudio]);

  useEffect(() => {
    if (act === 'common_ending') commonEndingRef.current?.focus();
  }, [act]);

  useEffect(() => {
    const ending = commonEndingRef.current;
    if (!ending || reducedMotion || ending.scrollHeight <= ending.clientHeight) return;
    ending.scrollTo({ top: ending.scrollHeight, behavior: 'smooth' });
  }, [commonVisibleLines, commonCreditVisible, commonContinueVisible, reducedMotion]);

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
    setConversation(undefined);
    setConversationReply('');
    setConversationChoices({});
    setBeat('arrive');
    setActiveLocationId(STAGES[0]!.locationId);
    setStormyEvening(false);
    setRecentBoosts([]);
    setLatestPropId(null);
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
    syncAudio('playing', 8, 'spring', false);
    trackGameEvent({ name: 'game_start', resumed: false });
  }, [reducedMotion, syncAudio]);

  const resumeSavedRun = useCallback(() => {
    if (!savedResume) return;
    const { state, conversation: pending, conversationChoices: savedConvs } = savedResume;
    const stage = getCurrentStage(state) ?? STAGES[0]!;
    const scene = pending ?? stage;
    const seasonProgress = pending ? getConversationProgress(stage.index) : stage.index;
    const season = getSeasonFromProgress(seasonProgress);
    const isStormy = scene.id === 'stage_06';
    setGameState(state);
    setConversation(pending);
    setConversationReply('');
    setConversationChoices(savedConvs);
    setBeat('arrive');
    setActiveLocationId(scene.locationId);
    setStormyEvening(isStormy);
    setRecentBoosts([]);
    setLatestPropId(null);
    clockRef.current = createClockState({
      timeOfDay: scene.startTimeOfDay,
      seasonProgress,
      age: scene.age,
      reducedMotion,
    });
    setHud({
      age: scene.age,
      seasonLabel: getSeasonLabelKo(season),
      timeLabel: getTimeOfDayLabelKo(scene.startTimeOfDay),
      isLeaping: false,
    });
    setAct('playing');
    soundRef.current?.unlock();
    syncAudio('playing', scene.age, season, isStormy);
    trackGameEvent({ name: 'game_start', resumed: true });
  }, [savedResume, reducedMotion, syncAudio]);

  const handleToggleMute = useCallback(() => {
    soundRef.current?.unlock();
    setMuted((prev) => {
      const next = !prev;
      soundRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleCloseStatus = useCallback(() => {
    setStatusOpen(false);
    window.requestAnimationFrame(() => statusBtnRef.current?.focus({ preventScroll: true }));
  }, []);

  const handleSelectChoice = useCallback(
    (choiceId: string) => {
      if (act !== 'playing' || beat !== 'question') return;
      soundRef.current?.unlock();

      if (conversation) {
        const answer = conversation.choices.find((item) => item.id === choiceId);
        if (!answer) return;
        soundRef.current?.playChoiceChime();
        const nextConvs = { ...conversationChoices, [conversation.id]: choiceId };
        setConversationChoices(nextConvs);
        setConversationReply(answer.childReply);
        setLatestPropId(null);
        saveRun(gameState, undefined, undefined, nextConvs);
        setBeat('reaction');
        return;
      }

      const choice = CHOICES_BY_ID[choiceId];
      const nextState = applyChoice(gameState, choiceId);
      const addedEntry = nextState.history[nextState.history.length - 1];
      if (addedEntry?.tensionKind === 'pushback') {
        soundRef.current?.playTensionChord();
      } else {
        soundRef.current?.playChoiceChime();
      }
      setGameState(nextState);
      saveRun(nextState, getConversationAfter(choice?.stageId), undefined, conversationChoices);
      if (choice) {
        setActiveLocationId(choice.locationId);
        setLatestPropId(choice.propId);
        setRecentBoosts(
          TRAIT_IDS.filter((t) => (choice.traits[t] ?? 0) > 0).map((t) => ({ trait: t, amount: choice.traits[t] ?? 0 })),
        );
      }
      setBeat('reaction');
    },
    [act, beat, conversation, conversationChoices, gameState],
  );

  const leaveReaction = useCallback(() => {
    if (gameState.completed) {
      // 6-year final leap from age 24 winter night to age 30 spring morning
      setActiveLocationId('study');
      setStormyEvening(false);
      setRecentBoosts([]);
      setLatestPropId(null);
      setStatusOpen(false);
      soundRef.current?.playLeapSwell();
      syncAudio('ending_story', 30, 'spring', false);
      clockRef.current = startLeapTransition(clockRef.current, {
        toSeasonProgress: 8.12,
        toAge: 30,
        toTimeOfDay: 0.30,
        durationSec: 3.2,
      });
      setHud((h) => ({ ...h, isLeaping: true }));
      setBeat('final_leap');
      return;
    }
    const nextStage = getCurrentStage(gameState);
    if (!nextStage) return;
    const pending = conversation ? undefined : getConversationAfter(lastHistoryEntry?.stageId);
    const scene = pending ?? nextStage;
    const seasonProgress = pending ? getConversationProgress(nextStage.index) : nextStage.index;
    const isStormy = scene.id === 'stage_06';
    soundRef.current?.playLeapSwell();
    setConversation(pending);
    setConversationReply('');
    setActiveLocationId(scene.locationId);
    setStormyEvening(isStormy);
    setRecentBoosts([]);
    setLatestPropId(null);
    clockRef.current = startLeapTransition(clockRef.current, {
      toSeasonProgress: seasonProgress,
      toAge: scene.age,
      toTimeOfDay: scene.startTimeOfDay,
    });
    setHud((h) => ({ ...h, isLeaping: true }));
    syncAudio('playing', scene.age, getSeasonFromProgress(seasonProgress), isStormy);
    setBeat('leap');
  }, [conversation, gameState, lastHistoryEntry, syncAudio]);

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
      } else if (beat === 'leap' || beat === 'final_leap') {
        e.preventDefault();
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
      `[철학자 키우기] 내가 키워 낸 철학자: ${ending.title} (${ending.schoolSubtitle})`,
      '',
      `“${ending.attitudeSentence}”`,
      '',
      `· 대표 저서: ${profileFacts.representativeBook}`,
      `· 마음에 남은 첫 대답: ${profileFacts.firstAnswer}`,
      `· 가장 큰 영향을 준 사상가: ${profileFacts.influentialThinker}`,
      `· 닮은 길을 걸었던 사람들: ${names}`,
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
    trackGameEvent({ name: 'card_download' });
  }, [cardBlob, personalizedEnding]);

  const handleNativeShare = useCallback(async () => {
    if (!personalizedEnding || typeof navigator === 'undefined' || !navigator.share) return;
    const title = `철학자 키우기 — ${personalizedEnding.ending.title}`;
    const text = `내가 키워 낸 철학자: ${personalizedEnding.ending.title} (${personalizedEnding.ending.schoolSubtitle})\n“${personalizedEnding.ending.attitudeSentence}”`;
    try {
      if (cardBlob && typeof File !== 'undefined') {
        const file = new File([cardBlob], `philosopher-${personalizedEnding.ending.id}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          // Share the PNG alone. WebKit's share sheet turns title/text sent alongside a file into
          // a second attachment, so "Copy" put the card on the clipboard twice. The caption stays
          // available through the "결과 텍스트 복사" button.
          await navigator.share({ files: [file] });
          setShareStatus('결과 카드를 공유했습니다.');
          trackGameEvent({ name: 'card_share', withFile: true });
          return;
        }
      }
      await navigator.share({ title, text, url: window.location.href });
      setShareStatus('결과 링크를 공유했습니다.');
      trackGameEvent({ name: 'card_share', withFile: false });
    } catch {
      // user cancelled the share sheet
    }
  }, [cardBlob, personalizedEnding]);

  // ── Act 1: Intro ─────────────────────────────────────────────────────────
  if (act === 'intro') {
    const resumeStage = savedResume ? (savedResume.conversation ?? getCurrentStage(savedResume.state)) : null;
    return (
      <section className="pm-intro" aria-labelledby="pm-intro-title">
        <div className="pm-intro__stage">
          <PixelStage
            locationId="study"
            plateSrc={LOCATIONS_BY_ID.study.imagePath}
            plateAlt="아침 볕이 드는 창가 서재"
            clockRef={clockRef}
            stormy={false}
            leaping={false}
          />
        </div>
        <div className="pm-intro__body">
          <div className="pm-intro__top">
            <p className="pm-eyebrow">여덟 살, 봄</p>
            <button type="button" className="pm-icon-btn" onClick={handleToggleMute} aria-pressed={muted}>
              {muted ? '음소거됨' : '소리 켜짐'}
            </button>
          </div>
          <div className="pm-intro__lead">
            <div className="pm-intro__child pm-pixel-frame" aria-hidden="true">
              <img src={faceSrc(0, 'curious')} alt="" width={160} height={160} />
            </div>
            <div>
              <h1 id="pm-intro-title" className="pm-intro__title">철학자 키우기</h1>
              <p className="pm-intro__meta">{JOURNEY.length}개의 물음 · 약 3~5분</p>
            </div>
          </div>
          <p className="pm-intro__desc">
            창가에 아이의 책상이 있습니다. 숙제를 하다 보면 공책에 적힌 것보다 궁금한 게 더 많아질 때가 있죠.
          </p>
          <p className="pm-intro__desc">
            아이에게 당신의 말로 답해 주세요. 여덟 살 봄부터 서른 살까지, 아이가 자기 생각을 키워 가는 시간을 지켜보세요.
          </p>
          <div className="pm-intro__actions">
            {resumeStage && (
              <button type="button" className="pm-btn pm-btn--primary" onClick={resumeSavedRun}>
                이어서 키우기 ({resumeStage.age}세)
              </button>
            )}
            <button type="button" className={`pm-btn pm-btn--${resumeStage ? 'outline' : 'primary'}`} onClick={startFreshRun}>
              {resumeStage ? '처음부터 키우기' : '여정 시작하기'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // ── Act 4: Verbatim 6-line common ending ─────────────────────────────────
  if (act === 'common_ending') {
    return (
      <section className="pm-common" aria-label="공통 엔딩 메시지" ref={commonEndingRef} tabIndex={0}>
        <div className="pm-common__poem">
          {COMMON_ENDING_SEQUENCE.slice(0, commonVisibleLines).map((line, idx) => {
            const isStanzaStart = idx === 2 || idx === 4;
            const isCodaStart = idx === COMMON_ENDING_LINES.length;
            const cls = [
              'pm-common__line',
              isStanzaStart ? 'pm-common__line--stanza' : '',
              isCodaStart ? 'pm-common__line--coda' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <p key={line} className={cls}>
                {line}
              </p>
            );
          })}
        </div>
        {commonCreditVisible && (
          <div className="pm-common__credit">
            <p className="pm-common__brand">{BRAND_CREDIT.brand}</p>
            <p className="pm-common__tagline">{BRAND_CREDIT.tagline}</p>
            <p className="pm-common__work">
              {BRAND_CREDIT.gameTitleKo} · {BRAND_CREDIT.gameTitleEn}
            </p>
          </div>
        )}
        {commonContinueVisible && (
          <div className="pm-common__next">
            <button type="button" className="pm-btn pm-btn--outline" onClick={() => setAct('result')}>
              결과 카드 보기
            </button>
          </div>
        )}
      </section>
    );
  }

  // ── Act 3: 30yo arrival ──────────────────────────────────────────────────
  if (act === 'ending_story' && personalizedEnding) {
    const endLoc = LOCATIONS_BY_ID[personalizedEnding.ending.locationId];
    const allShown = arrivalVisibleLines >= personalizedEnding.summaryLines.length;
    return (
      <section
        className="pm-arrival"
        aria-label="서른 살 철학자의 탄생"
        onClick={() => {
          if (!allShown) setArrivalVisibleLines(personalizedEnding.summaryLines.length);
        }}
      >
        <EndingStage
          src={personalizedEnding.ending.illustrationPath}
          alt={`${personalizedEnding.ending.title} 일러스트`}
          season={personalizedEnding.ending.roomSeason}
          reducedMotion={reducedMotion}
        >
          <div className="pm-stage__caption">
            <span className="pm-stage__caption-name">30세 · {personalizedEnding.ending.roomSeasonLabel}</span>
            <span className="pm-stage__caption-sub">{endLoc.name}</span>
          </div>
        </EndingStage>
        <div className="pm-arrival__body">
          <p className="pm-eyebrow">서른 살의 계절</p>
          <h1 className="pm-intro__title" style={{ textAlign: 'left' }}>
            {personalizedEnding.ending.title}
          </h1>
          <div className="pm-arrival__lines" aria-live="polite">
            {personalizedEnding.summaryLines.slice(0, arrivalVisibleLines).map((line, idx) => (
              <p key={idx} className="pm-arrival__line">
                {line}
              </p>
            ))}
          </div>
          <div className="pm-arrival__footer">
            <button
              type="button"
              className="pm-btn pm-btn--primary"
              onClick={(e) => {
                e.stopPropagation();
                setAct('common_ending');
              }}
            >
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
          <div className="pm-result-card__art pm-pixel-frame">
            <img className="pm-pixel-img" src={ending.illustrationPath} alt={`${ending.title} 일러스트`} width={480} height={360} />
          </div>
          <header className="pm-result-card__header">
            <p className="pm-result-card__eyebrow">당신이 키워 낸 철학자</p>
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
            철학자 결과 텍스트 복사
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
          <summary>지나온 여정의 기록 보기 (8세 → 30세 · {journeyChronicle.length}개의 대화)</summary>
          <ol className="pm-chronicle">
            {journeyChronicle.map((item) => (
              <li key={item.id} className="pm-chronicle__item">
                <div className="pm-chronicle__head">
                  <span className="pm-chronicle__age">
                    {item.age}세 · {item.topic}
                  </span>
                  {item.isPushback && <span className="pm-chronicle__badge">아이만의 생각</span>}
                </div>
                <p className="pm-chronicle__answer">건넨 대답: {item.answerLabel}</p>
                <p className="pm-chronicle__reply">“{item.childReply}”</p>
                {item.propName && (
                  <p className="pm-chronicle__prop">
                    남은 기억 · <strong>{item.propName}</strong> — {item.propMemory}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </details>

        <p className="pm-home-link">
          <a href={BRAND_CREDIT.homeUrl} data-ga-event="home_click" data-ga-label="result">
            {BRAND_CREDIT.brand}
          </a>
          <span aria-hidden="true"> · </span>
          <span>{BRAND_CREDIT.tagline}</span>
        </p>
      </section>
    );
  }

  // ── Act 2: Raising gameplay — pixel scene first, talk window only while speaking ──
  const pushback = !conversation && beat === 'reaction' && lastHistoryEntry?.tensionKind === 'pushback';
  const faceExpression: FaceExpression = beat === 'question' ? 'curious' : pushback ? 'pushback' : 'neutral';
  const talking = beat === 'narration' || beat === 'question' || beat === 'reaction';
  const questionIndex = JOURNEY.findIndex((part) => part.id === currentQuestion?.id);
  const progressIndex = beat === 'final_leap'
    ? JOURNEY.length
    : beat === 'reaction' && !conversation && lastHistoryEntry
      ? JOURNEY.findIndex((part) => part.id === lastHistoryEntry.stageId)
      : questionIndex;

  const propCount = Object.keys(gameState.propSlots).length;
  const reactionProp =
    beat === 'reaction' && !conversation && lastHistoryEntry?.propId
      ? PROPS_BY_ID[lastHistoryEntry.propId]
      : undefined;
  const reactionFootnote =
    beat === 'reaction'
      ? reactionProp
        ? `방에 남은 기억 · ${reactionProp.name}`
        : conversation
          ? `마음에 남은 대화 · ${conversation.age}세의 기록`
          : undefined
      : undefined;

  return (
    <div className="pm-shell">
      <header className="pm-topbar" aria-label="진행 상태">
        <div className="pm-topbar__left">
          <span className="pm-age-badge">
            {activeAge}세 · {hud.seasonLabel}
          </span>
          <span className="pm-location-pill">{activeLocation.name}</span>
        </div>
        <div className="pm-timeline" aria-label={`${JOURNEY.length}단계 성장 진행도`}>
          <span>8세</span>
          <span className="pm-timeline__dots">
            {JOURNEY.map((st, idx) => {
              const done = idx < progressIndex || (beat === 'reaction' && idx === progressIndex);
              const current = !done && idx === progressIndex;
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
            ref={statusBtnRef}
            type="button"
            className={`pm-icon-btn${latestPropId && beat === 'reaction' ? ' pm-icon-btn--highlight' : ''}`}
            onClick={() => setStatusOpen((v) => !v)}
            aria-expanded={statusOpen}
            aria-controls="pm-status"
          >
            상태창 ({propCount}/6)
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
          locationId={activeLocation.id}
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
              {beat === 'final_leap'
                ? '여섯 해의 계절이 지나, 아이는 서른 살이 되었습니다…'
                : '시간이 흐르며 다음 계절로 건너갑니다…'}
            </div>
          )}

          {beat === 'question' && speechDone && currentQuestion && (
            <ChoiceWindow title="아이에게 어떻게 대답할까요?" choices={choices} onSelect={handleSelectChoice} />
          )}

          {talking && (
            <DialogueBox
              speaker={beat === 'narration' ? null : `${CHILD_NAME} · ${activeAge}세`}
              face={beat === 'narration' ? null : { stage: growthStage, expression: faceExpression }}
              text={speechText}
              typedCount={typedCount}
              tag={
                beat === 'question' && currentQuestion
                  ? `${String(questionIndex + 1).padStart(2, '0')}/${JOURNEY.length} · ${currentQuestion.topic}`
                  : pushback
                    ? '아이만의 생각'
                    : undefined
              }
              tagTone={pushback ? 'pushback' : 'default'}
              footnote={reactionFootnote}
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
          conversationChoices={conversationChoices}
          boosted={recentBoosts}
          latestPropId={latestPropId}
          onClose={handleCloseStatus}
        />
      </div>
    </div>
  );
}
