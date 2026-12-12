import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Compass,
  Flag,
  Loader2,
  Menu,
  Settings,
  Shirt,
  SkipForward,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  OCEAN_AREAS,
  OCEAN_MILESTONES,
  PROMPT_TIMER_SECONDS,
  THEME_PACKS,
  TIERS,
  getDailyDiveNumber,
  getOceanZone,
  getTodayDateKey,
} from './data/ocean';
import {
  getShuffledEndlessPrompts,
  getThemedPrompts,
  markPromptSeen,
} from './data/prompts';
import type {
  CuratedPrompt,
  DiveBuddyId,
  GameMode,
  JudgeResult,
  KrillSkinId,
  OceanAreaId,
  PlayerSettings,
  PlayerStats,
  RarityTierId,
  RoundOutcome,
  ThemePackId,
} from './types/game';
import {
  loadSettings,
  loadStats,
  recordCompletedDive,
  saveSettings,
  updateSelectedBuddy,
  updateSelectedSkin,
} from './utils/storage';
import { soundEngine } from './utils/sound';
import { FullOceanBackdrop } from './components/FullOceanBackdrop';
import { TierCreatureSprite } from './components/PixelSprites';
import { DiveSummary } from './components/DiveSummary';
import { VersusArena } from './components/VersusArena';
import {
  DiveAreasModal,
  HowToPlayModal,
  NavigationDrawer,
  SettingsLogbookModal,
  ThemedPacksModal,
  WardrobeModal,
} from './components/Overlays';

type ScreenState = 'HOME' | 'PLAYING' | 'RESULT_PAUSE' | 'SUMMARY' | 'VERSUS';

function getInitialRoomCodeFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      return code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    }
  } catch {
    // ignore URL errors
  }
  return '';
}

interface MilestoneBanner {
  id: number;
  title: string;
  subtitle: string;
  accent: string;
}

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings());

  // Navigation & Modals
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [areasOpen, setAreasOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);

  // Game Session State (Endless Only + 1v1 Versus)
  const [initialRoomCode, setInitialRoomCode] = useState<string>(() =>
    getInitialRoomCodeFromUrl()
  );
  const [screen, setScreen] = useState<ScreenState>(() =>
    getInitialRoomCodeFromUrl() ? 'VERSUS' : 'HOME'
  );
  const [mode, setMode] = useState<GameMode>('endless');
  const [modeLabel, setModeLabel] = useState('Endless Dive ∞');
  const [activeDateKey, setActiveDateKey] = useState(() => getTodayDateKey());
  const [activePack, setActivePack] = useState<ThemePackId | null>(null);
  const [activeArea, setActiveArea] = useState<OceanAreaId | null>(null);

  const [prompts, setPrompts] = useState<CuratedPrompt[]>([]);
  const [promptIndex, setPromptIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);

  // Turn Input & Timer State
  const [answer, setAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(PROMPT_TIMER_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [rejectMsg, setRejectMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [latestOutcome, setLatestOutcome] = useState<RoundOutcome | null>(null);
  const [fetchingEndless, setFetchingEndless] = useState(false);

  // Animation FX State & 1v1 Ocean Sync
  const [plungeTrigger, setPlungeTrigger] = useState(0);
  const [banner, setBanner] = useState<MilestoneBanner | null>(null);
  const [displayedDepth, setDisplayedDepth] = useState(0);
  const [displayedScore, setDisplayedScore] = useState(0);
  const [versusDepth, setVersusDepth] = useState(0);
  const [versusTier, setVersusTier] = useState<RarityTierId | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const endlessFetchInFlightRef = useRef(false);
  const aiInjectedSlotsRef = useRef<Set<number>>(new Set());
  const prevDepthRef = useRef(0);

  const bestDepthEver = Math.max(stats.bestEndlessDepth, stats.bestClassicDepth);

  const totalDepth = useMemo(
    () => outcomes.reduce((sum, o) => sum + o.meters, 0),
    [outcomes]
  );
  const totalScore = useMemo(
    () => outcomes.reduce((sum, o) => sum + o.points, 0),
    [outcomes]
  );

  const currentPrompt = prompts[promptIndex];
  const activeAreaObj = useMemo(
    () => (activeArea ? OCEAN_AREAS.find((a) => a.id === activeArea) ?? null : null),
    [activeArea]
  );
  const effectiveDepth = totalDepth + (activeAreaObj ? activeAreaObj.startDepthVisual : 0);
  const currentZone = useMemo(() => getOceanZone(effectiveDepth), [effectiveDepth]);

  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Smooth rolling animated depth & score counters
  useEffect(() => {
    if (settings.reducedMotion || screen === 'HOME') {
      setDisplayedDepth(totalDepth);
      setDisplayedScore(totalScore);
      return;
    }
    let frame = 0;
    const startDepth = displayedDepth;
    const startScore = displayedScore;
    if (startDepth === totalDepth && startScore === totalScore) return;

    const duration = 640;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedDepth(Math.round(startDepth + (totalDepth - startDepth) * eased));
      setDisplayedScore(Math.round(startScore + (totalScore - startScore) * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      }
    };

    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [totalDepth, totalScore, settings.reducedMotion, screen]);

  // Detect Ocean Section & Milestone crossings
  useEffect(() => {
    if (screen === 'HOME' || screen === 'SUMMARY') {
      prevDepthRef.current = 0;
      setBanner(null);
      return;
    }
    const prev = prevDepthRef.current;
    if (totalDepth > prev) {
      const prevZone = getOceanZone(prev);
      const nextReachedZone = getOceanZone(totalDepth);
      const crossedMilestone = OCEAN_MILESTONES.find(
        (m) => m.depth > prev && m.depth <= totalDepth
      );

      if (nextReachedZone.id !== prevZone.id) {
        setBanner({
          id: Date.now(),
          title: `ENTERING ${nextReachedZone.name.toUpperCase()}`,
          subtitle: `-${nextReachedZone.minDepth.toLocaleString()}m · ${nextReachedZone.tagline}`,
          accent: nextReachedZone.accentColor,
        });
      } else if (crossedMilestone) {
        setBanner({
          id: Date.now(),
          title: `${crossedMilestone.label.toUpperCase()}`,
          subtitle: `-${crossedMilestone.depth.toLocaleString()}m · ${crossedMilestone.detail}`,
          accent: '#43e8ff',
        });
      }
    }
    prevDepthRef.current = totalDepth;
  }, [totalDepth, screen]);

  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 3000);
    return () => window.clearTimeout(id);
  }, [banner]);

  const updateSettings = useCallback((patch: Partial<PlayerSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleSelectBuddy = useCallback((buddyId: DiveBuddyId) => {
    setStats((prev) => updateSelectedBuddy(prev, buddyId));
  }, []);

  const handleSelectSkin = useCallback((skinId: KrillSkinId) => {
    setStats((prev) => updateSelectedSkin(prev, skinId));
  }, []);

  // Pre-fetch fresh AI-crafted prompts & blend them into Endless Dive every 3 rounds (plus refill tail)
  const ensureEndlessPromptAhead = useCallback(
    async (currentList: CuratedPrompt[], nextIdx: number, allowAiMix = true) => {
      const needsTailRefill = nextIdx >= currentList.length - 2;
      const injectTargetIdx = nextIdx + 1;
      const shouldInjectAi =
        allowAiMix &&
        !needsTailRefill &&
        injectTargetIdx >= 2 &&
        injectTargetIdx % 3 === 2 &&
        !aiInjectedSlotsRef.current.has(injectTargetIdx) &&
        !currentList[injectTargetIdx]?.id.startsWith('ai-');

      if (!needsTailRefill && !shouldInjectAi) return;
      if (endlessFetchInFlightRef.current) return;

      if (shouldInjectAi) {
        aiInjectedSlotsRef.current.add(injectTargetIdx);
      }

      endlessFetchInFlightRef.current = true;
      if (needsTailRefill) setFetchingEndless(true);
      try {
        const recentTexts = currentList
          .slice(Math.max(0, nextIdx - 12), Math.min(currentList.length, nextIdx + 6))
          .map((p) => p.text);
        const res = await fetch('/api/endless-prompt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recentPrompts: recentTexts }),
        });
        if (res.ok) {
          const generated = (await res.json()) as CuratedPrompt;
          if (generated && generated.text) {
            setPrompts((prev) => {
              const dup = prev.some(
                (p) => p.text.trim().toLowerCase() === generated.text.trim().toLowerCase()
              );
              if (dup) return prev;
              if (needsTailRefill) {
                return [...prev, generated];
              }
              // Splice fresh AI prompt right ahead of the player so Endless Dive feels endlessly surprising
              if (generated.id.startsWith('ai-') && injectTargetIdx <= prev.length) {
                const copy = [...prev];
                copy.splice(injectTargetIdx, 0, generated);
                return copy;
              }
              return prev;
            });
            return;
          }
        }
        if (needsTailRefill) {
          setPrompts((prev) => [...prev, ...getShuffledEndlessPrompts().slice(0, 12)]);
        }
      } catch {
        if (needsTailRefill) {
          setPrompts((prev) => [...prev, ...getShuffledEndlessPrompts().slice(0, 12)]);
        }
      } finally {
        endlessFetchInFlightRef.current = false;
        if (needsTailRefill) setFetchingEndless(false);
      }
    },
    []
  );

  const startSession = useCallback(
    (opts: {
      nextMode: GameMode;
      label: string;
      promptList: CuratedPrompt[];
      dateKey?: string;
      packId?: ThemePackId | null;
      areaId?: OceanAreaId | null;
    }) => {
      soundEngine.playDiveStart();
      aiInjectedSlotsRef.current.clear();
      setSubmitting(false);
      setMode(opts.nextMode);
      setModeLabel(opts.label);
      setActiveDateKey(opts.dateKey ?? getTodayDateKey());
      setActivePack(opts.packId ?? null);
      setActiveArea(opts.areaId ?? null);
      setPrompts(opts.promptList);
      setPromptIndex(0);
      setOutcomes([]);
      setAnswer('');
      setTimeLeft(PROMPT_TIMER_SECONDS);
      setRejectMsg(null);
      setLatestOutcome(null);
      setBanner(null);
      prevDepthRef.current = 0;
      setDisplayedDepth(0);
      setDisplayedScore(0);
      setPlungeTrigger((n) => n + 1);
      setScreen('PLAYING');
    },
    []
  );

  const startThemedDive = useCallback(
    (packId: ThemePackId) => {
      const pack = THEME_PACKS.find((p) => p.id === packId);
      const themed = getThemedPrompts(packId);
      const rest = getShuffledEndlessPrompts().filter(
        (p) => !themed.some((t) => t.id === p.id)
      );
      startSession({
        nextMode: 'endless',
        label: pack ? `${pack.title} ∞` : 'Themed Endless ∞',
        promptList: [...themed, ...rest],
        packId,
      });
    },
    [startSession]
  );

  const startAreaDive = useCallback(
    (areaId: OceanAreaId) => {
      const area = OCEAN_AREAS.find((a) => a.id === areaId);
      if (!area) return;
      const starter =
        area.themePack === 'mixed'
          ? getShuffledEndlessPrompts()
          : [
              ...getThemedPrompts(area.themePack),
              ...getShuffledEndlessPrompts(),
            ];
      const uniquePrompts = Array.from(
        new Map(starter.map((p) => [p.id, p])).values()
      );
      startSession({
        nextMode: 'endless',
        label: `${area.name} ∞`,
        promptList: uniquePrompts,
        areaId,
      });
    },
    [startSession]
  );

  const startEndlessDive = useCallback(() => {
    startSession({
      nextMode: 'endless',
      label: 'Endless Dive ∞',
      promptList: getShuffledEndlessPrompts(),
    });
  }, [startSession]);

  const finishDive = useCallback(
    (finalOutcomes: RoundOutcome[]) => {
      setStats((prev) => recordCompletedDive(prev, 'endless', finalOutcomes, activeDateKey));
      setScreen('SUMMARY');
    },
    [activeDateKey]
  );

  const handleDescendNext = useCallback(() => {
    const nextIdx = promptIndex + 1;
    if (nextIdx >= prompts.length) {
      const refill = getShuffledEndlessPrompts().slice(0, 14);
      setPrompts((prev) => [...prev, ...refill]);
    } else {
      void ensureEndlessPromptAhead(prompts, nextIdx, !activePack);
    }

    soundEngine.playDiveStart();
    setPlungeTrigger((n) => n + 1);
    setPromptIndex(nextIdx);
    setAnswer('');
    setRejectMsg(null);
    setLatestOutcome(null);
    setTimeLeft(PROMPT_TIMER_SECONDS);
    setScreen('PLAYING');
  }, [activePack, ensureEndlessPromptAhead, promptIndex, prompts]);

  const handleSkipPrompt = useCallback(() => {
    if (screen !== 'PLAYING' || submitting) return;
    handleDescendNext();
  }, [handleDescendNext, screen, submitting]);

  const commitRoundOutcome = useCallback(
    (outcome: RoundOutcome) => {
      const nextOutcomes = [...outcomes, outcome];
      setOutcomes(nextOutcomes);
      setLatestOutcome(outcome);
      setScreen('RESULT_PAUSE');
      soundEngine.playTierResult(outcome.tier);

      if (outcome.meters > 0) {
        setPlungeTrigger((n) => n + 1);
      }

      void ensureEndlessPromptAhead(prompts, promptIndex + 1, !activePack);
    },
    [activePack, ensureEndlessPromptAhead, outcomes, promptIndex, prompts]
  );

  // Mark every played curated prompt as seen so subsequent runs prioritize unseen prompts
  useEffect(() => {
    if (screen === 'PLAYING' && currentPrompt) {
      markPromptSeen(currentPrompt.id);
    }
  }, [screen, currentPrompt]);

  useEffect(() => {
    if (screen === 'PLAYING') {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [screen, promptIndex]);

  useEffect(() => {
    if (screen !== 'PLAYING' || submitting || !currentPrompt) return;

    if (timeLeft <= 0) {
      commitRoundOutcome({
        promptId: currentPrompt.id,
        promptText: currentPrompt.text,
        answer: '',
        canonicalName: '',
        tier: 'missed',
        points: 0,
        meters: 0,
        estimatedPercent: '—',
        reason: 'the clock beat you to it.',
        timeRemaining: 0,
        samplePlankton: currentPrompt.samplePlankton,
        sampleKrillion: currentPrompt.sampleKrillion,
      });
      return;
    }

    const timer = window.setTimeout(() => {
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next <= 5 && next > 0) {
        soundEngine.playTick(true);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [screen, submitting, timeLeft, currentPrompt, commitRoundOutcome]);

  // Press Enter on RESULT_PAUSE to trigger DESCEND ▼
  useEffect(() => {
    if (screen !== 'RESULT_PAUSE') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleDescendNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, handleDescendNext]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (screen !== 'PLAYING' || submitting || !currentPrompt) return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setRejectMsg(null);

    const requestBody = JSON.stringify({
      promptId: currentPrompt.id,
      promptText: currentPrompt.text,
      promptHint: currentPrompt.hint,
      samplePlankton: currentPrompt.samplePlankton,
      sampleKrillion: currentPrompt.sampleKrillion,
      answer: trimmed,
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22000);

    try {
      let res = await fetch('/api/judge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        signal: controller.signal,
        body: requestBody,
      });

      // Automatically retry once on transient cold-start 502/503 responses
      if ((res.status === 502 || res.status === 503) && !controller.signal.aborted) {
        await new Promise((r) => window.setTimeout(r, 600));
        res = await fetch('/api/judge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          signal: controller.signal,
          body: requestBody,
        });
      }

      if (!res.ok) {
        let errText = `Judge connection hiccup (HTTP ${res.status}) — try submitting again.`;
        try {
          const errData = (await res.json()) as { error?: string };
          if (errData.error) errText = errData.error;
        } catch {
          // ignore non-json error body
        }
        throw new Error(errText);
      }

      const result = (await res.json()) as JudgeResult;
      if (!result.valid) {
        soundEngine.playReject();
        setRejectMsg(result.reason || 'That does not fit the prompt — try another!');
        setShakeKey((k) => k + 1);
        setAnswer('');
        inputRef.current?.focus();
        return;
      }

      commitRoundOutcome({
        promptId: currentPrompt.id,
        promptText: currentPrompt.text,
        answer: trimmed,
        canonicalName: result.canonicalName || trimmed,
        tier: result.tier,
        points: result.points,
        meters: result.meters,
        estimatedPercent: result.estimatedPercent,
        reason: result.reason,
        timeRemaining: timeLeft,
        samplePlankton: currentPrompt.samplePlankton,
        sampleKrillion: currentPrompt.sampleKrillion,
      });
    } catch (err) {
      soundEngine.playReject();
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      setRejectMsg(
        isAbort
          ? 'Judge took too long to respond — hit Drop to retry!'
          : err instanceof Error && err.message
            ? err.message
            : 'Connection hiccup — try submitting again.'
      );
      setShakeKey((k) => k + 1);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  const handlePlayAgain = useCallback(() => {
    if (activeArea) startAreaDive(activeArea);
    else if (activePack) startThemedDive(activePack);
    else startEndlessDive();
  }, [activeArea, activePack, startAreaDive, startEndlessDive, startThemedDive]);

  const handleReturnHome = useCallback(() => {
    setSubmitting(false);
    setScreen('HOME');
    setActiveArea(null);
    setActivePack(null);
    setBanner(null);
    setVersusDepth(0);
    setVersusTier(null);
    setInitialRoomCode('');
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('room')) {
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    } catch {
      // ignore history errors
    }
  }, []);

  const handleOpenVersus = useCallback(() => {
    setSubmitting(false);
    setActiveArea(null);
    setActivePack(null);
    setBanner(null);
    setVersusDepth(0);
    setVersusTier(null);
    setScreen('VERSUS');
  }, []);

  const handleVersusDepthChange = useCallback(
    (depth: number, tier: RarityTierId | null, plunge: boolean) => {
      setVersusDepth(depth);
      setVersusTier(tier);
      if (plunge) {
        setPlungeTrigger((n) => n + 1);
      }
    },
    []
  );

  const oxygenPct = Math.max(0, (timeLeft / PROMPT_TIMER_SECONDS) * 100);
  const urgentAir = timeLeft <= 6;
  const isDiving = screen === 'PLAYING' || screen === 'RESULT_PAUSE';
  const isVersus = screen === 'VERSUS';

  // Helper to get square color matching Screenshots 1 & 2
  const getSquareColor = (tier: RarityTierId) => {
    if (tier === 'missed') return '#334e68';
    return TIERS[tier].color;
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden text-[#e8f6ff] select-none">
      {/* Full-viewport 60fps retro ocean & sky canvas */}
      <FullOceanBackdrop
        depth={isVersus ? versusDepth : totalDepth}
        surfaceMode={screen === 'HOME'}
        summaryMode={screen === 'SUMMARY'}
        selectedBuddy={stats.selectedBuddy}
        selectedSkin={stats.selectedSkin}
        activeArea={activeArea}
        lastTier={isVersus ? versusTier : (latestOutcome?.tier ?? null)}
        plungeTrigger={plungeTrigger}
        reducedMotion={settings.reducedMotion}
      />

      {/* Optional CRT Scanlines matching krillion.io */}
      {settings.scanlinesEnabled && (
        <div
          className="crt-scanlines pointer-events-none fixed inset-0 z-40"
          aria-hidden="true"
        />
      )}

      {/* Top-Left Menu Button (hidden during 1v1 Versus so it never overlaps the split HUD) */}
      {!isVersus && (
        <div
          className={`fixed left-3 z-30 flex flex-col items-start gap-2 ${
            isDiving ? 'top-14 sm:top-20' : 'top-3'
          }`}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pixel-icon-btn flex h-9 w-9 items-center justify-center text-[#e8f6ff] transition"
            aria-label="Open menu"
            title="Menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          {isDiving && (
            <button
              type="button"
              onClick={() => finishDive(outcomes)}
              className="inline-flex items-center gap-1.5 border border-[#ff4f7b] bg-[#091322]/90 px-2.5 py-1.5 font-pixel text-[9px] tracking-wider whitespace-nowrap text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white"
              title="Surface and save your Endless dive score"
            >
              <Flag className="h-3 w-3" />
              <span>Save &amp; End</span>
            </button>
          )}
        </div>
      )}

      {/* Top-Right Controls */}
      <div
        className={`fixed right-3 z-30 flex flex-col gap-1.5 ${
          isDiving || isVersus ? 'top-16 sm:top-20' : 'top-3'
        }`}
      >
        <button
          type="button"
          onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
          className="pixel-icon-btn flex h-9 w-9 items-center justify-center text-[#e8f6ff] transition"
          aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
          title={settings.soundEnabled ? 'Sound On' : 'Sound Off'}
        >
          {settings.soundEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4 text-[#ff7b9c]" />
          )}
        </button>

        {!isDiving && !isVersus && (
          <>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="pixel-icon-btn flex h-9 w-9 items-center justify-center text-[#e8f6ff] transition"
              aria-label="Open logbook and settings"
              title="Logbook & Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWardrobeOpen(true)}
              className="pixel-icon-btn flex h-9 w-9 items-center justify-center text-[#e8f6ff] transition"
              aria-label="Open wardrobe and buddies"
              title="Wardrobe & Aquarium"
            >
              <Shirt className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {/* Top-Center Floating 3-Part Diving HUD (EXACT match to Screenshots 1 & 2!) */}
      {isDiving && (
        <header className="fixed left-1/2 top-0 z-20 flex w-full max-w-2xl -translate-x-1/2 items-start justify-center gap-4 px-4 sm:gap-10">
          {/* DEPTH pill */}
          <div className="min-w-[104px] rounded-b-lg border-x border-b border-[#1c3e5e]/60 bg-[#061526]/82 px-3.5 py-2 backdrop-blur-xs sm:min-w-[126px]">
            <div className="font-mono text-[9px] tracking-[0.22em] text-[#7ea7bf] uppercase">
              DEPTH
            </div>
            <div className="mt-0.5 font-pixel text-lg leading-none text-[#43e8ff] drop-shadow-[0_0_8px_rgba(67,232,255,0.55)] tabular-nums sm:text-xl">
              {displayedDepth.toLocaleString()}m
            </div>
          </div>

          {/* Center Prompt Squares + PROMPT X OF 7 */}
          <div className="flex flex-col items-center pt-2.5">
            <div className="flex items-center gap-1.5">
              {mode !== 'endless' ? (
                Array.from({ length: prompts.length }).map((_, idx) => {
                  const done = outcomes[idx];
                  const isCurrent = idx === promptIndex;
                  return (
                    <div
                      key={idx}
                      className="h-2.5 w-2.5 transition-all"
                      style={{
                        backgroundColor: done
                          ? getSquareColor(done.tier)
                          : isCurrent
                            ? '#ff4f7b'
                            : 'rgba(42, 72, 98, 0.55)',
                        boxShadow: isCurrent
                          ? '0 0 8px rgba(255, 79, 123, 0.8)'
                          : undefined,
                      }}
                    />
                  );
                })
              ) : (
                <>
                  {outcomes.slice(-6).map((o, i) => (
                    <div
                      key={`${o.promptId}-${i}`}
                      className="h-2.5 w-2.5"
                      style={{ backgroundColor: getSquareColor(o.tier) }}
                    />
                  ))}
                  <div
                    className="h-2.5 w-2.5"
                    style={{
                      backgroundColor: '#ff4f7b',
                      boxShadow: '0 0 8px rgba(255, 79, 123, 0.8)',
                    }}
                  />
                </>
              )}
            </div>
            <div className="mt-1.5 font-mono text-[9px] tracking-[0.22em] text-[#8ab4cb] uppercase tabular-nums">
              {mode === 'endless'
                ? `PROMPT #${promptIndex + 1} · ∞`
                : `PROMPT ${promptIndex + 1} OF ${prompts.length}`}
            </div>
            <div
              className="mt-0.5 font-mono text-[8px] tracking-[0.2em] uppercase opacity-80"
              style={{ color: currentZone.accentColor }}
            >
              {activeAreaObj ? activeAreaObj.name : currentZone.name}
            </div>
          </div>

          {/* SCORE pill */}
          <div className="min-w-[104px] rounded-b-lg border-x border-b border-[#1c3e5e]/60 bg-[#061526]/82 px-3.5 py-2 text-right backdrop-blur-xs sm:min-w-[126px]">
            <div className="font-mono text-[9px] tracking-[0.22em] text-[#7ea7bf] uppercase">
              SCORE
            </div>
            <div className="mt-0.5 font-pixel text-lg leading-none text-[#ff4f7b] drop-shadow-[0_0_8px_rgba(255,79,123,0.55)] tabular-nums sm:text-xl">
              {displayedScore}
            </div>
          </div>
        </header>
      )}

      {/* Zone & Milestone Celebration Toast */}
      <AnimatePresence>
        {banner && isDiving && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed left-1/2 top-20 z-30 w-[88vw] max-w-sm -translate-x-1/2 border bg-[#051220]/90 px-3.5 py-2 text-center backdrop-blur-xs"
            style={{ borderColor: banner.accent }}
          >
            <div
              className="flex items-center justify-center gap-1.5 font-pixel text-[10px] tracking-widest uppercase"
              style={{ color: banner.accent }}
            >
              <Sparkles className="h-3 w-3" />
              <span>{banner.title}</span>
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-[#b4d6e8]">
              {banner.subtitle}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Layer */}
      <main className="relative z-10 flex min-h-dvh w-full flex-col">
        <AnimatePresence mode="wait">
          {/* ==================== SURFACE HOME SCREEN ==================== */}
          {screen === 'HOME' && (
            <motion.section
              key="home-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -26 }}
              transition={{ duration: 0.28 }}
              className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-between px-4 pb-8 pt-16 sm:pt-20"
            >
              {/* Sky Header Zone */}
              <div className="flex flex-col items-center text-center">
                <motion.h1
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="krillion-logo text-4xl sm:text-6xl md:text-[4.25rem]"
                >
                  KRILLION
                </motion.h1>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.12, duration: 0.35 }}
                  className="krillion-subtitle mt-3 text-sm font-bold sm:text-lg"
                >
                  ENDLESS DIVE ∞
                </motion.div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.35 }}
                  className="mt-3 font-mono text-xs font-medium tracking-wider text-[#3b5b70] sm:text-sm"
                >
                  endless prompts · 25 seconds each · rarer answers sink deeper
                </motion.p>
              </div>

              {/* Below-Waterline Interactive Console */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto mt-auto flex w-full max-w-[540px] flex-col pt-44 sm:pt-52"
              >
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setHowToPlayOpen(true)}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-widest text-[#77acc7] uppercase transition hover:text-[#43e8ff]"
                  >
                    <span>▸</span>
                    <span>HOW TO PLAY</span>
                  </button>

                  {bestDepthEver > 0 && (
                    <span className="font-mono text-[11px] text-[#34d399] tabular-nums">
                      Best Dive: -{bestDepthEver.toLocaleString()}m
                    </span>
                  )}
                </div>

                {/* Primary BEGIN DESCENT CTA (Endless Dive) */}
                <button
                  type="button"
                  onClick={startEndlessDive}
                  className="cyan-box group flex w-full items-center justify-center gap-4 px-6 py-4 font-pixel text-base tracking-[0.2em] text-white uppercase transition sm:py-5 sm:text-lg"
                >
                  <span className="text-xs text-[#e8f6ff] transition-transform duration-200 group-hover:translate-y-0.5">
                    ▼
                  </span>
                  <span>BEGIN ENDLESS DESCENT</span>
                  <span className="text-xs text-[#e8f6ff] transition-transform duration-200 group-hover:translate-y-0.5">
                    ▼
                  </span>
                </button>

                {/* Bottom Utility Bar */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[11px] tracking-widest text-[#7ea9c2] uppercase tabular-nums">
                    ENDLESS ∞ · {stats.gamesPlayed} {stats.gamesPlayed === 1 ? 'DIVE' : 'DIVES'}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleOpenVersus}
                      className="inline-flex items-center gap-1.5 border border-[#ff4f7b] bg-[#240b1a]/95 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wider whitespace-nowrap text-[#ff9bb4] uppercase shadow-[0_0_12px_rgba(255,79,123,0.28)] transition hover:bg-[#ff4f7b] hover:text-white"
                    >
                      <Swords className="h-3 w-3" />
                      <span>1v1 DUEL</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAreasOpen(true)}
                      className="inline-flex items-center gap-1.5 border border-[#34d399]/65 bg-[#061826]/90 px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap text-[#7df2c4] uppercase transition hover:border-[#34d399] hover:bg-[#0b2a3d] hover:text-white"
                    >
                      <Compass className="h-3 w-3" />
                      <span>DIVE AREAS</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setThemesOpen(true)}
                      className="border border-[#2a4f6b] bg-[#061524]/90 px-2.5 py-1.5 font-mono text-[10px] tracking-wider whitespace-nowrap text-[#9cc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
                    >
                      THEMED PACKS
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.section>
          )}

          {/* ==================== OPEN-OCEAN PROMPT SCREEN ==================== */}
          {screen === 'PLAYING' && currentPrompt && (
            <motion.section
              key={`play-${currentPrompt.id}-${promptIndex}`}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.24 }}
              className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 py-24 text-center"
            >
              {/* Minimal Floating Oxygen Bar & Seconds */}
              <div className="mb-6 w-full max-w-xs">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] tracking-[0.2em] uppercase">
                  <span className="text-[#78a6bf]">OXYGEN</span>
                  <span
                    className={`font-bold tabular-nums ${
                      urgentAir ? 'text-[#ff4f7b]' : 'text-[#43e8ff]'
                    }`}
                  >
                    {timeLeft}s
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden bg-[#102b45]/80">
                  <div
                    className="h-full transition-all duration-700 ease-linear"
                    style={{
                      width: `${oxygenPct}%`,
                      backgroundColor: urgentAir ? '#ff4f7b' : '#43e8ff',
                      boxShadow: urgentAir
                        ? '0 0 8px #ff4f7b'
                        : '0 0 8px #43e8ff',
                    }}
                  />
                </div>
              </div>

              {/* Open-Ocean Prompt Title */}
              <h2 className="font-pixel text-2xl leading-snug tracking-wide text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-3xl">
                {currentPrompt.text}
              </h2>
              {currentPrompt.hint && (
                <p className="mt-2 font-mono text-xs text-[#7eaac2]">
                  {currentPrompt.hint}
                </p>
              )}

              {/* Sleek Translucent Answer Input */}
              <form
                key={shakeKey}
                onSubmit={handleSubmitAnswer}
                className={`mt-8 w-full max-w-md ${rejectMsg ? 'animate-shake' : ''}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    ref={inputRef}
                    type="text"
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      if (rejectMsg) setRejectMsg(null);
                    }}
                    placeholder="type a rare answer..."
                    disabled={submitting}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className={`w-full flex-1 border-2 bg-[#04101d]/80 px-4 py-3.5 text-center font-mono text-sm text-white placeholder-[#537e99] backdrop-blur-xs transition focus:outline-none sm:text-left sm:text-base ${
                      rejectMsg
                        ? 'border-[#ff4f7b]'
                        : 'border-[#2d5e82] focus:border-[#43e8ff]'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={submitting || !answer.trim()}
                    className="cyan-box inline-flex items-center justify-center gap-2 px-6 py-3.5 font-pixel text-xs tracking-[0.2em] whitespace-nowrap text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#43e8ff]" />
                        <span>JUDGING</span>
                      </>
                    ) : (
                      <span>DROP ▼</span>
                    )}
                  </button>
                </div>

                {rejectMsg ? (
                  <p className="mt-3 font-mono text-xs text-[#ff7b9c]">{rejectMsg}</p>
                ) : (
                  <p className="mt-3 font-mono text-[11px] text-[#648ea6]">
                    {fetchingEndless
                      ? 'charting deeper waters...'
                      : 'rarer valid answers sink deeper · wrong guesses bounce back'}
                  </p>
                )}

                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={handleSkipPrompt}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 border border-[#244e6e] bg-[#061524]/80 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.2em] text-[#8bb7cf] uppercase backdrop-blur-xs transition hover:border-[#43e8ff] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    <span>SKIP PROMPT</span>
                  </button>
                </div>
              </form>
            </motion.section>
          )}

          {/* ==================== OPEN-OCEAN RESULT REVEAL (EXACT Screenshots 1, 2 & 3!) ==================== */}
          {screen === 'RESULT_PAUSE' && latestOutcome && (
            <motion.section
              key={`result-${latestOutcome.promptId}-${promptIndex}`}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 pb-28 pt-20 text-center"
            >
              {/* Floating Pixel Tier Creature (e.g. glowing crimson Red Squid for RARE!) */}
              {latestOutcome.tier !== 'missed' && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="mb-4"
                  style={{
                    filter: `drop-shadow(0 0 18px ${TIERS[latestOutcome.tier].color})`,
                  }}
                >
                  <TierCreatureSprite tier={latestOutcome.tier} size={64} />
                </motion.div>
              )}

              {/* Wide-spaced Glowing Pixel Tier Title */}
              <h2
                className="font-pixel text-2xl tracking-[0.26em] uppercase sm:text-4xl"
                style={{
                  color:
                    latestOutcome.tier === 'missed'
                      ? '#5b7694'
                      : TIERS[latestOutcome.tier].color,
                  textShadow:
                    latestOutcome.tier === 'missed'
                      ? '0 0 14px rgba(91, 118, 148, 0.35)'
                      : `0 0 22px ${TIERS[latestOutcome.tier].color}99`,
                }}
              >
                {latestOutcome.tier === 'missed'
                  ? 'NOTHING LANDED'
                  : `${
                      settings.colorblindSymbols
                        ? `${TIERS[latestOutcome.tier].symbol} `
                        : ''
                    }${TIERS[latestOutcome.tier].label}`}
              </h2>

              {/* Quoted Answer or "-" */}
              <div className="mt-4 font-mono text-base font-bold tracking-wide text-white sm:text-lg">
                {latestOutcome.canonicalName
                  ? `“${latestOutcome.canonicalName}”`
                  : '-'}
              </div>

              {/* +PTS · sink Xm */}
              <div className="mt-3 font-mono text-sm font-bold tracking-wider tabular-nums sm:text-base">
                {latestOutcome.tier === 'missed' ? (
                  <span className="text-[#5e7c99]">+0 PTS</span>
                ) : (
                  <>
                    <span style={{ color: TIERS[latestOutcome.tier].color }}>
                      +{latestOutcome.points} PTS
                    </span>
                    <span className="mx-2 text-[#7ca6be]">·</span>
                    <span className="text-[#e8f6ff]">
                      sink {latestOutcome.meters.toLocaleString()}m
                    </span>
                  </>
                )}
              </div>

              {/* Witty Reason Line */}
              <p className="mt-3 max-w-md font-mono text-xs tracking-wide text-[#7ca4be]">
                {latestOutcome.reason}
              </p>

              {/* Subtle Common vs Deep Gem footnote */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-mono text-[10px] text-[#527a94]">
                <span>common: {latestOutcome.samplePlankton}</span>
                <span>deep gem: {latestOutcome.sampleKrillion}</span>
              </div>

              {/* Bottom-Center Glowing Cyan DESCEND ▼ CTA (EXACT Screenshots 1 & 2!) */}
              <div className="fixed bottom-6 left-1/2 z-30 -translate-x-1/2">
                <button
                  type="button"
                  onClick={handleDescendNext}
                  className="cyan-box group inline-flex items-center justify-center gap-3 px-8 py-3.5 font-pixel text-xs tracking-[0.24em] whitespace-nowrap text-white uppercase transition sm:text-sm"
                >
                  <span>
                    {mode !== 'endless' && promptIndex + 1 >= prompts.length
                      ? 'VIEW DEBRIEF'
                      : 'DESCEND'}
                  </span>
                  <span className="text-[11px] transition-transform duration-200 group-hover:translate-y-0.5">
                    ▼
                  </span>
                </button>
              </div>
            </motion.section>
          )}

          {/* ==================== DIVE SUMMARY SCREEN (EXACT Screenshot 4!) ==================== */}
          {screen === 'SUMMARY' && (
            <motion.section
              key="summary-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full"
            >
              <DiveSummary
                mode={mode}
                modeLabel={modeLabel}
                diveNumber={getDailyDiveNumber(activeDateKey)}
                activeArea={activeArea}
                outcomes={outcomes}
                colorblindSymbols={settings.colorblindSymbols}
                onPlayAgain={handlePlayAgain}
                onStartEndless={startEndlessDive}
                onOpenAreas={() => setAreasOpen(true)}
                onGoHome={handleReturnHome}
              />
            </motion.section>
          )}
          {/* ==================== 1v1 VERSUS ARENA (SOCKET.IO) ==================== */}
          {screen === 'VERSUS' && (
            <motion.section
              key="versus-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full"
            >
              <VersusArena
                selectedBuddy={stats.selectedBuddy}
                selectedSkin={stats.selectedSkin}
                colorblindSymbols={settings.colorblindSymbols}
                initialRoomCode={initialRoomCode}
                onExit={handleReturnHome}
                onDepthChange={handleVersusDepthChange}
              />
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Retro Navigation Drawer & Interactive Modals */}
      <NavigationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        bestEndlessDepth={bestDepthEver}
        gamesPlayed={stats.gamesPlayed}
        onOpenAreas={() => setAreasOpen(true)}
        onStartEndless={startEndlessDive}
        onOpenVersus={handleOpenVersus}
        onOpenThemes={() => setThemesOpen(true)}
        onOpenWardrobe={() => setWardrobeOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHowToPlay={() => setHowToPlayOpen(true)}
      />

      <DiveAreasModal
        open={areasOpen}
        onClose={() => setAreasOpen(false)}
        onSelectArea={startAreaDive}
      />

      <ThemedPacksModal
        open={themesOpen}
        onClose={() => setThemesOpen(false)}
        onSelectPack={startThemedDive}
      />

      <WardrobeModal
        open={wardrobeOpen}
        onClose={() => setWardrobeOpen(false)}
        stats={stats}
        onSelectSkin={handleSelectSkin}
        onSelectBuddy={handleSelectBuddy}
      />

      <SettingsLogbookModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        stats={stats}
        settings={settings}
        onUpdateSettings={updateSettings}
      />

      <HowToPlayModal
        open={howToPlayOpen}
        onClose={() => setHowToPlayOpen(false)}
      />
    </div>
  );
}
