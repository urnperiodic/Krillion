import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  Flag,
  History,
  Home,
  Infinity as InfinityIcon,
  Loader2,
  Menu,
  Send,
  Settings,
  Shirt,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CLASSIC_PROMPT_COUNT,
  OCEAN_AREAS,
  OCEAN_MILESTONES,
  OCEAN_ZONES,
  PROMPT_TIMER_SECONDS,
  THEME_PACKS,
  TIERS,
  getDailyDiveNumber,
  getOceanZone,
  getTodayDateKey,
} from './data/ocean';
import {
  getDailyPrompts,
  getShuffledEndlessPrompts,
  getThemedPrompts,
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
import { DiveSummary } from './components/DiveSummary';
import {
  ArchiveModal,
  DiveAreasModal,
  HowToPlayModal,
  NavigationDrawer,
  SettingsLogbookModal,
  ThemedPacksModal,
  WardrobeModal,
} from './components/Overlays';

type ScreenState = 'HOME' | 'PLAYING' | 'RESULT_PAUSE' | 'SUMMARY';

interface FloatingBurst {
  id: number;
  meters: number;
  tier: RarityTierId;
}

interface MilestoneBanner {
  id: number;
  title: string;
  subtitle: string;
  accent: string;
}

function getSectionTrackPercent(depth: number): number {
  const stops = [0, 200, 1000, 4000, 6000, 11000];
  if (depth <= 0) return 0;
  if (depth >= 11000) return 100;
  for (let i = 0; i < stops.length - 1; i++) {
    if (depth >= stops[i] && depth <= stops[i + 1]) {
      const segProgress = (depth - stops[i]) / (stops[i + 1] - stops[i]);
      return (i + segProgress) * 20;
    }
  }
  return 100;
}

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings());

  // Navigation & Modals
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [areasOpen, setAreasOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);

  // Game Session State
  const [screen, setScreen] = useState<ScreenState>('HOME');
  const [mode, setMode] = useState<GameMode>('daily');
  const [modeLabel, setModeLabel] = useState('Daily Dive');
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

  // Animation FX State
  const [plungeTrigger, setPlungeTrigger] = useState(0);
  const [burst, setBurst] = useState<FloatingBurst | null>(null);
  const [banner, setBanner] = useState<MilestoneBanner | null>(null);
  const [displayedDepth, setDisplayedDepth] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const endlessFetchInFlightRef = useRef(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);
  const prevDepthRef = useRef(0);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const todayDiveNumber = useMemo(() => getDailyDiveNumber(todayKey), [todayKey]);
  const todayRecord = stats.dailyHistory[todayKey];

  const totalDepth = useMemo(
    () => outcomes.reduce((sum, o) => sum + o.meters, 0),
    [outcomes]
  );

  const currentPrompt = prompts[promptIndex];
  const activeAreaObj = useMemo(
    () => (activeArea ? OCEAN_AREAS.find((a) => a.id === activeArea) ?? null : null),
    [activeArea]
  );
  const effectiveDepth = totalDepth + (activeAreaObj ? activeAreaObj.startDepthVisual : 0);
  const currentZone = useMemo(() => getOceanZone(effectiveDepth), [effectiveDepth]);
  const nextZone = useMemo(() => {
    const idx = OCEAN_ZONES.findIndex((z) => z.id === currentZone.id);
    return idx >= 0 && idx < OCEAN_ZONES.length - 1 ? OCEAN_ZONES[idx + 1] : null;
  }, [currentZone]);
  const trackPercent = useMemo(
    () => getSectionTrackPercent(effectiveDepth),
    [effectiveDepth]
  );

  // Keep sound engine synced with settings
  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Smooth rolling animated depth counter
  useEffect(() => {
    if (settings.reducedMotion || screen === 'HOME') {
      setDisplayedDepth(totalDepth);
      return;
    }
    let frame = 0;
    const startVal = displayedDepth;
    const targetVal = totalDepth;
    if (startVal === targetVal) return;

    const duration = 680;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayedDepth(Math.round(startVal + (targetVal - startVal) * eased));
      if (progress < 1) {
        frame = window.requestAnimationFrame(step);
      }
    };

    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [totalDepth, settings.reducedMotion, screen]);

  // Detect Ocean Section & Milestone crossings for celebration banner
  useEffect(() => {
    if (screen === 'HOME') {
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
          subtitle: `${nextReachedZone.minDepth.toLocaleString()}m — ${nextReachedZone.tagline}`,
          accent: nextReachedZone.accentColor,
        });
      } else if (crossedMilestone) {
        setBanner({
          id: Date.now(),
          title: `MILESTONE: ${crossedMilestone.label.toUpperCase()}`,
          subtitle: `${crossedMilestone.depth.toLocaleString()}m — ${crossedMilestone.detail}`,
          accent: '#43e8ff',
        });
      }
    }
    prevDepthRef.current = totalDepth;
  }, [totalDepth, screen]);

  useEffect(() => {
    if (!banner) return;
    const id = window.setTimeout(() => setBanner(null), 3200);
    return () => window.clearTimeout(id);
  }, [banner]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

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

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  // Pre-fetch extra unique prompts in Unlimited mode so it NEVER ends or stalls
  const ensureEndlessPromptAhead = useCallback(
    async (currentList: CuratedPrompt[], nextIdx: number) => {
      if (mode !== 'endless') return;
      if (nextIdx < currentList.length - 2) return;
      if (endlessFetchInFlightRef.current) return;

      endlessFetchInFlightRef.current = true;
      setFetchingEndless(true);
      try {
        const recentTexts = currentList.slice(-14).map((p) => p.text);
        const res = await fetch('/api/endless-prompt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recentPrompts: recentTexts }),
        });
        if (res.ok) {
          const generated = (await res.json()) as CuratedPrompt;
          if (generated && generated.text) {
            setPrompts((prev) => [...prev, generated]);
            return;
          }
        }
        setPrompts((prev) => [...prev, ...getShuffledEndlessPrompts().slice(0, 10)]);
      } catch {
        setPrompts((prev) => [...prev, ...getShuffledEndlessPrompts().slice(0, 10)]);
      } finally {
        endlessFetchInFlightRef.current = false;
        setFetchingEndless(false);
      }
    },
    [mode]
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
      clearAutoAdvance();
      soundEngine.playDiveStart();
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
      setBurst(null);
      setBanner(null);
      prevDepthRef.current = 0;
      setDisplayedDepth(0);
      setPlungeTrigger((n) => n + 1);
      setScreen('PLAYING');
    },
    [clearAutoAdvance]
  );

  const startDailyDive = useCallback(() => {
    const key = getTodayDateKey();
    const num = getDailyDiveNumber(key);
    startSession({
      nextMode: 'daily',
      label: `Daily Dive #${num}`,
      promptList: getDailyPrompts(key),
      dateKey: key,
    });
  }, [startSession]);

  const startArchiveDive = useCallback(
    (dateKey: string) => {
      const num = getDailyDiveNumber(dateKey);
      startSession({
        nextMode: 'archive',
        label: `Archive Dive #${num}`,
        promptList: getDailyPrompts(dateKey),
        dateKey,
      });
    },
    [startSession]
  );

  const startThemedDive = useCallback(
    (packId: ThemePackId) => {
      const pack = THEME_PACKS.find((p) => p.id === packId);
      startSession({
        nextMode: 'themed',
        label: pack ? pack.title : 'Themed Dive',
        promptList: getThemedPrompts(packId),
        packId,
      });
    },
    [startSession]
  );

  const startAreaDive = useCallback(
    (areaId: OceanAreaId) => {
      const area = OCEAN_AREAS.find((a) => a.id === areaId);
      if (!area) return;
      const promptList =
        area.themePack === 'mixed'
          ? getShuffledEndlessPrompts().slice(0, CLASSIC_PROMPT_COUNT)
          : getThemedPrompts(area.themePack);
      startSession({
        nextMode: 'area',
        label: area.name,
        promptList,
        areaId,
      });
    },
    [startSession]
  );

  const startEndlessDive = useCallback(() => {
    startSession({
      nextMode: 'endless',
      label: 'Unlimited Dive ∞',
      promptList: getShuffledEndlessPrompts(),
    });
  }, [startSession]);

  const finishDive = useCallback(
    (finalOutcomes: RoundOutcome[]) => {
      clearAutoAdvance();
      setStats((prev) => recordCompletedDive(prev, mode, finalOutcomes, activeDateKey));
      setScreen('SUMMARY');
    },
    [activeDateKey, clearAutoAdvance, mode]
  );

  const advanceToNextPrompt = useCallback(
    (nextOutcomes: RoundOutcome[]) => {
      clearAutoAdvance();

      if (mode !== 'endless' && promptIndex + 1 >= prompts.length) {
        finishDive(nextOutcomes);
        return;
      }

      const nextIdx = promptIndex + 1;
      if (mode === 'endless' && nextIdx >= prompts.length) {
        const refill = getShuffledEndlessPrompts().slice(0, 12);
        setPrompts((prev) => [...prev, ...refill]);
      } else if (mode === 'endless') {
        void ensureEndlessPromptAhead(prompts, nextIdx);
      }

      setPromptIndex(nextIdx);
      setAnswer('');
      setRejectMsg(null);
      setLatestOutcome(null);
      setTimeLeft(PROMPT_TIMER_SECONDS);
      setScreen('PLAYING');
    },
    [clearAutoAdvance, ensureEndlessPromptAhead, finishDive, mode, promptIndex, prompts]
  );

  const commitRoundOutcome = useCallback(
    (outcome: RoundOutcome) => {
      const nextOutcomes = [...outcomes, outcome];
      setOutcomes(nextOutcomes);
      setLatestOutcome(outcome);
      setScreen('RESULT_PAUSE');
      soundEngine.playTierResult(outcome.tier);

      if (outcome.meters > 0) {
        setPlungeTrigger((n) => n + 1);
        setBurst({
          id: Date.now(),
          meters: outcome.meters,
          tier: outcome.tier,
        });
      }

      if (mode === 'endless') {
        void ensureEndlessPromptAhead(prompts, promptIndex + 1);
      }

      clearAutoAdvance();
      autoAdvanceTimerRef.current = window.setTimeout(() => {
        advanceToNextPrompt(nextOutcomes);
      }, 2200);
    },
    [
      advanceToNextPrompt,
      clearAutoAdvance,
      ensureEndlessPromptAhead,
      mode,
      outcomes,
      promptIndex,
      prompts,
    ]
  );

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
        reason: 'Out of oxygen before locking in a valid answer.',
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

  useEffect(() => {
    if (screen !== 'RESULT_PAUSE') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        advanceToNextPrompt(outcomes);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, advanceToNextPrompt, outcomes]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (screen !== 'PLAYING' || submitting || !currentPrompt) return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setRejectMsg(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);

    try {
      const res = await fetch('/api/judge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          promptId: currentPrompt.id,
          promptText: currentPrompt.text,
          promptHint: currentPrompt.hint,
          answer: trimmed,
        }),
      });

      if (!res.ok) {
        let errText = 'Judge connection hiccup — try submitting again.';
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
    if (mode === 'daily') startDailyDive();
    else if (mode === 'archive') startArchiveDive(activeDateKey);
    else if (mode === 'themed' && activePack) startThemedDive(activePack);
    else if (mode === 'area' && activeArea) startAreaDive(activeArea);
    else startEndlessDive();
  }, [
    activeArea,
    activeDateKey,
    activePack,
    mode,
    startArchiveDive,
    startAreaDive,
    startDailyDive,
    startEndlessDive,
    startThemedDive,
  ]);

  const handleReturnHome = useCallback(() => {
    clearAutoAdvance();
    setSubmitting(false);
    setScreen('HOME');
    setActiveArea(null);
    setBanner(null);
    setBurst(null);
  }, [clearAutoAdvance]);

  const handleViewTodayRecord = useCallback(() => {
    if (!todayRecord) {
      startDailyDive();
      return;
    }
    setMode('daily');
    setModeLabel(`Daily Dive #${todayRecord.diveNumber}`);
    setActiveDateKey(todayRecord.dateKey);
    setActiveArea(null);
    setOutcomes(todayRecord.outcomes);
    setScreen('SUMMARY');
  }, [startDailyDive, todayRecord]);

  const oxygenPct = Math.max(0, (timeLeft / PROMPT_TIMER_SECONDS) * 100);
  const urgentAir = timeLeft <= 6;

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden text-[#e8f6ff] select-none">
      {/* Full-viewport 60fps retro ocean & sky canvas with section dividers */}
      <FullOceanBackdrop
        depth={totalDepth}
        surfaceMode={screen === 'HOME'}
        selectedBuddy={stats.selectedBuddy}
        selectedSkin={stats.selectedSkin}
        activeArea={activeArea}
        lastTier={latestOutcome?.tier ?? null}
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

      {/* Fixed Top-Left Menu Button */}
      <div className="fixed left-3 top-3 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="pixel-icon-btn flex h-9 w-9 items-center justify-center text-[#e8f6ff] transition"
          aria-label="Open menu"
          title="Menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {screen !== 'HOME' && (
          <button
            type="button"
            onClick={handleReturnHome}
            className="pixel-icon-btn flex h-9 items-center gap-1.5 px-2.5 font-pixel text-[10px] tracking-wider whitespace-nowrap text-[#e8f6ff] uppercase transition"
            title="Return to Surface"
          >
            <Home className="h-3.5 w-3.5 text-[#43e8ff]" />
            <span className="hidden sm:inline">Surface</span>
          </button>
        )}
      </div>

      {/* Fixed Top-Right 3-Button Vertical Stack (Sound, Settings, Wardrobe) */}
      <div className="fixed right-3 top-3 z-30 flex flex-col gap-1.5">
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
      </div>

      {/* Left-Side Vertical Ocean Sections Column (Desktop/Tablet during active dive) */}
      {(screen === 'PLAYING' || screen === 'RESULT_PAUSE') && (
        <aside
          aria-label="Ocean depth sections"
          className="pointer-events-none fixed left-3 top-1/2 z-20 hidden w-38 -translate-y-1/2 lg:block"
        >
          <div className="border border-[#43e8ff]/40 bg-[#051322]/80 p-2.5 backdrop-blur-xs">
            <div className="mb-2 flex items-center justify-between font-pixel text-[9px] tracking-widest text-[#43e8ff] uppercase">
              <span>SECTIONS</span>
              <span className="font-mono text-[9px] text-[#95bfd4] tabular-nums">
                -{displayedDepth.toLocaleString()}m
              </span>
            </div>

            <div className="relative flex flex-col gap-1 pl-3.5">
              {/* Vertical track spine */}
              <div className="absolute bottom-1 left-1 top-1 w-1 bg-[#0b2740]">
                <div
                  className="w-full bg-[#43e8ff] transition-all duration-700"
                  style={{ height: `${trackPercent}%` }}
                />
                {/* Live glowing Krill position marker */}
                <div
                  className="absolute -left-1 h-3 w-3 -translate-y-1/2 border border-white bg-[#ff4f7b] shadow-[0_0_8px_#ff4f7b] transition-all duration-700"
                  style={{ top: `${trackPercent}%` }}
                />
              </div>

              {OCEAN_ZONES.map((z) => {
                const isCurrent = currentZone.id === z.id;
                const isPassed = effectiveDepth >= z.minDepth;
                return (
                  <div
                    key={z.id}
                    className={`border px-2 py-1.5 transition ${
                      isCurrent
                        ? 'bg-[#0c2d4a]/95'
                        : isPassed
                          ? 'bg-[#071c30]/75 opacity-85'
                          : 'border-transparent bg-[#04101c]/55 opacity-45'
                    }`}
                    style={
                      isCurrent
                        ? {
                            borderColor: z.accentColor,
                            boxShadow: `0 0 12px ${z.accentColor}33`,
                          }
                        : isPassed
                          ? { borderColor: `${z.accentColor}44` }
                          : undefined
                    }
                  >
                    <div
                      className="font-pixel text-[9px] uppercase"
                      style={{ color: isPassed ? z.accentColor : '#6e94ab' }}
                    >
                      {z.name.replace(' Zone', '').replace(' Trench', '')}
                    </div>
                    <div className="font-mono text-[9px] text-[#83b0c7] tabular-nums">
                      {z.minDepth.toLocaleString()}m
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}

      {/* Zone & Milestone Celebration Banner */}
      <AnimatePresence>
        {banner && screen !== 'HOME' && (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, y: -28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed left-1/2 top-4 z-30 w-[90vw] max-w-md -translate-x-1/2 border-2 bg-[#061524]/95 px-4 py-2.5 text-center shadow-[0_0_24px_rgba(67,232,255,0.28)]"
            style={{ borderColor: banner.accent }}
          >
            <div
              className="flex items-center justify-center gap-1.5 font-pixel text-xs tracking-widest uppercase"
              style={{ color: banner.accent }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{banner.title}</span>
            </div>
            <div className="mt-0.5 text-[11px] text-[#c7e6f5]">{banner.subtitle}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Layer */}
      <main className="relative z-10 flex min-h-dvh w-full flex-col px-4">
        <AnimatePresence mode="wait">
          {/* ==================== SURFACE HOME SCREEN ==================== */}
          {screen === 'HOME' && (
            <motion.section
              key="home-screen"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -26 }}
              transition={{ duration: 0.28 }}
              className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-between pb-8 pt-16 sm:pt-20"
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
                  THE DAILY DIVE
                </motion.div>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.35 }}
                  className="mt-3 font-mono text-xs font-medium tracking-wider text-[#3b5b70] sm:text-sm"
                >
                  7 prompts · 25 seconds each · rarer answers sink deeper
                </motion.p>
              </div>

              {/* Below-Waterline Interactive Console (clean without Puffer Party) */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto mt-auto flex w-full max-w-[540px] flex-col pt-44 sm:pt-52"
              >
                {/* How to Play link */}
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setHowToPlayOpen(true)}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-widest text-[#77acc7] uppercase transition hover:text-[#43e8ff]"
                  >
                    <span>▸</span>
                    <span>HOW TO PLAY</span>
                  </button>

                  {todayRecord && (
                    <button
                      type="button"
                      onClick={handleViewTodayRecord}
                      className="font-mono text-[11px] text-[#34d399] underline decoration-[#34d399]/50 underline-offset-4 hover:text-white"
                    >
                      Today: {todayRecord.depth.toLocaleString()}m
                    </button>
                  )}
                </div>

                {/* Primary BEGIN DESCENT CTA */}
                <button
                  type="button"
                  onClick={startDailyDive}
                  className="cyan-box group flex w-full items-center justify-center gap-4 px-6 py-4 font-pixel text-base tracking-[0.2em] text-white uppercase transition sm:py-5 sm:text-lg"
                >
                  <span className="text-xs text-[#e8f6ff] transition-transform duration-200 group-hover:translate-y-0.5">
                    ▼
                  </span>
                  <span>
                    {todayRecord ? 'REPLAY DAILY DESCENT' : 'BEGIN DESCENT'}
                  </span>
                  <span className="text-xs text-[#e8f6ff] transition-transform duration-200 group-hover:translate-y-0.5">
                    ▼
                  </span>
                </button>

                {/* Bottom Utility Bar */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[11px] tracking-widest text-[#7ea9c2] uppercase tabular-nums">
                    DIVE #{todayDiveNumber} · STREAK {stats.currentStreak}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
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
                      onClick={() => setArchiveOpen(true)}
                      className="inline-flex items-center gap-1 border border-[#2a4f6b] bg-[#061524]/90 px-2.5 py-1.5 font-mono text-[10px] tracking-wider whitespace-nowrap text-[#9cc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
                    >
                      <span>ARCHIVE</span>
                      <History className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setThemesOpen(true)}
                      className="border border-[#2a4f6b] bg-[#061524]/90 px-2.5 py-1.5 font-mono text-[10px] tracking-wider whitespace-nowrap text-[#9cc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
                    >
                      THEMED PACKS
                    </button>

                    <button
                      type="button"
                      onClick={startEndlessDive}
                      className="inline-flex items-center gap-1 border border-[#ff4f7b]/60 bg-[#081524]/90 px-2.5 py-1.5 font-mono text-[10px] font-semibold tracking-wider whitespace-nowrap text-[#ff9bb4] uppercase transition hover:border-[#ff4f7b] hover:bg-[#1a1228] hover:text-white"
                    >
                      <span>UNLIMITED</span>
                      <InfinityIcon className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.section>
          )}

          {/* ==================== UNDERWATER GAMEPLAY SCREEN ==================== */}
          {(screen === 'PLAYING' || screen === 'RESULT_PAUSE') && currentPrompt && (
            <motion.section
              key="gameplay-screen"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.25 }}
              className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center py-16"
            >
              {/* Mobile/Compact Ocean Sections Strip (hidden on lg where vertical sidebar shines) */}
              <div className="mb-2.5 grid grid-cols-5 gap-1 lg:hidden">
                {OCEAN_ZONES.map((z) => {
                  const isCurrent = currentZone.id === z.id;
                  const isPassed = effectiveDepth >= z.minDepth;
                  return (
                    <div
                      key={z.id}
                      className={`border px-1.5 py-1 text-center ${
                        isCurrent
                          ? 'bg-[#0b2a47]/90'
                          : isPassed
                            ? 'bg-[#061829]/80 opacity-80'
                            : 'border-[#1d3c57]/60 bg-[#04101c]/65 opacity-45'
                      }`}
                      style={
                        isPassed
                          ? { borderColor: isCurrent ? z.accentColor : `${z.accentColor}55` }
                          : undefined
                      }
                    >
                      <div
                        className="truncate font-pixel text-[8px] uppercase"
                        style={{ color: isPassed ? z.accentColor : '#6e94ab' }}
                      >
                        {z.name.replace(' Zone', '').replace(' Trench', '')}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Top Underwater Telemetry Bar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border border-[#43e8ff]/45 bg-[#051423]/82 px-4 py-3 backdrop-blur-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel text-[11px] tracking-wider text-[#43e8ff] uppercase">
                      {modeLabel}
                    </span>
                    <span
                      className="border px-1.5 py-0.5 font-pixel text-[9px] uppercase"
                      style={{
                        borderColor: currentZone.accentColor,
                        color: currentZone.accentColor,
                        backgroundColor: `${currentZone.accentColor}1a`,
                      }}
                    >
                      {currentZone.name}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#95bfd4] tabular-nums">
                    <span>
                      {mode === 'endless'
                        ? `Prompt #${promptIndex + 1} (∞)`
                        : `Prompt ${promptIndex + 1} / ${prompts.length}`}
                    </span>
                    {nextZone && (
                      <>
                        <span>·</span>
                        <span>
                          Next:{' '}
                          <strong style={{ color: nextZone.accentColor }}>
                            {nextZone.name}
                          </strong>{' '}
                          in {Math.max(0, nextZone.minDepth - effectiveDepth).toLocaleString()}m
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-arcade text-xl text-white tabular-nums sm:text-2xl">
                      {displayedDepth.toLocaleString()}m
                    </div>
                    <div className="text-[10px] tracking-wider text-[#7ca9c2] uppercase tabular-nums">
                      DEPTH
                    </div>
                  </div>

                  {mode === 'endless' && (
                    <button
                      type="button"
                      onClick={() => finishDive(outcomes)}
                      className="inline-flex items-center gap-1.5 border border-[#ff4f7b] bg-[#ff4f7b]/20 px-3 py-2 font-pixel text-[10px] tracking-wider whitespace-nowrap text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white"
                      title="End your Unlimited dive and save your depth record"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span>Surface &amp; Save</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Strip */}
              <div className="mb-3 flex items-center gap-1.5">
                {mode !== 'endless' ? (
                  Array.from({ length: prompts.length }).map((_, idx) => {
                    const done = outcomes[idx];
                    const isCurrent = idx === promptIndex;
                    const tierObj = done ? TIERS[done.tier] : null;
                    return (
                      <div
                        key={idx}
                        className={`flex h-6 flex-1 items-center justify-center border font-mono text-[10px] font-bold transition tabular-nums ${
                          isCurrent
                            ? 'border-[#43e8ff] bg-[#43e8ff]/20 text-white'
                            : done && tierObj
                              ? ''
                              : 'border-[#224461] bg-[#061524]/70 text-[#4f7c96]'
                        }`}
                        style={
                          done && tierObj
                            ? {
                                borderColor: tierObj.color,
                                backgroundColor: `${tierObj.color}28`,
                                color: tierObj.color,
                              }
                            : undefined
                        }
                      >
                        {done
                          ? settings.colorblindSymbols
                            ? TIERS[done.tier].symbol
                            : `+${done.meters}`
                          : idx + 1}
                      </div>
                    );
                  })
                ) : (
                  <div className="flex w-full items-center justify-between gap-2 border border-[#ff4f7b]/35 bg-[#061524]/80 px-3 py-1.5 text-[11px] text-[#a8cfe2]">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      <span className="shrink-0 font-pixel text-[10px] text-[#ff7b9c] uppercase">
                        ENDLESS:
                      </span>
                      {outcomes.length === 0 ? (
                        <span className="text-[#6f9bb3]">
                          Dive through every ocean section — never resets after 7 turns
                        </span>
                      ) : (
                        outcomes.slice(-10).map((o, i) => (
                          <span
                            key={`${o.promptId}-${i}`}
                            className="shrink-0 border px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                            style={{
                              borderColor: `${TIERS[o.tier].color}88`,
                              color: TIERS[o.tier].color,
                              backgroundColor: `${TIERS[o.tier].color}1c`,
                            }}
                          >
                            +{o.meters}m
                          </span>
                        ))
                      )}
                    </div>
                    {fetchingEndless && (
                      <span className="shrink-0 text-[10px] text-[#43e8ff]">
                        Charting deeper...
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Floating +Xm Rarity Burst */}
              <div className="relative">
                {burst && (
                  <div
                    key={burst.id}
                    className="animate-float-burst pointer-events-none absolute -top-12 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap font-arcade text-xl drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-2xl"
                    style={{ color: TIERS[burst.tier].color }}
                  >
                    +{burst.meters}m!
                  </div>
                )}

                {/* Active Prompt / Result Card (translucent so ocean sections & Pip stay visible) */}
                <motion.div
                  key={`${currentPrompt.id}-${promptIndex}-${shakeKey}`}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.18 }}
                  className={`border-2 bg-[#051423]/84 p-5 shadow-[0_0_32px_rgba(67,232,255,0.18)] backdrop-blur-xs sm:p-6 ${
                    rejectMsg ? 'animate-shake border-[#ff4f7b]' : 'border-[#43e8ff]'
                  }`}
                >
                  {/* Oxygen Timer Bar */}
                  <div className="mb-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-pixel text-[10px] tracking-widest text-[#7eb2cb] uppercase">
                        OXYGEN REMAINING
                      </span>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          urgentAir ? 'text-[#ff4f7b]' : 'text-[#43e8ff]'
                        }`}
                      >
                        {timeLeft}s
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden bg-[#0a2238]">
                      <div
                        className="h-full transition-all duration-700 ease-linear"
                        style={{
                          width: `${oxygenPct}%`,
                          backgroundColor: urgentAir ? '#ff4f7b' : '#43e8ff',
                        }}
                      />
                    </div>
                  </div>

                  {/* Prompt Question */}
                  <h2 className="font-pixel text-lg leading-snug text-white sm:text-2xl">
                    {currentPrompt.text}
                  </h2>
                  {currentPrompt.hint && (
                    <p className="mt-1.5 text-xs text-[#80aec6]">{currentPrompt.hint}</p>
                  )}

                  {/* Input Form vs. Result Reveal */}
                  {screen === 'PLAYING' ? (
                    <form onSubmit={handleSubmitAnswer} className="mt-5">
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <input
                          ref={inputRef}
                          type="text"
                          value={answer}
                          onChange={(e) => {
                            setAnswer(e.target.value);
                            if (rejectMsg) setRejectMsg(null);
                          }}
                          placeholder="Type the rarest valid answer..."
                          disabled={submitting}
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                          className="w-full flex-1 border-2 border-[#316387] bg-[#040f1a]/90 px-4 py-3 font-mono text-sm text-white placeholder-[#56819c] transition focus:border-[#43e8ff] focus:outline-none sm:text-base"
                        />
                        <button
                          type="submit"
                          disabled={submitting || !answer.trim()}
                          className="inline-flex items-center justify-center gap-2 border-2 border-[#43e8ff] bg-[#0c3152] px-5 py-3 font-pixel text-xs tracking-wider whitespace-nowrap text-white uppercase transition hover:bg-[#43e8ff] hover:text-[#041421] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Judging</span>
                            </>
                          ) : (
                            <>
                              <span>Drop</span>
                              <Send className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      {rejectMsg ? (
                        <p className="mt-2.5 text-xs font-medium text-[#ff7b9c]">
                          {rejectMsg}
                        </p>
                      ) : (
                        <p className="mt-2.5 text-[11px] text-[#6d9ab2]">
                          Invalid answers bounce back with no penalty — keep trying before oxygen hits 0s.
                        </p>
                      )}
                    </form>
                  ) : (
                    latestOutcome && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2 }}
                        className="mt-5 border-2 p-4"
                        style={{
                          borderColor: TIERS[latestOutcome.tier].color,
                          backgroundColor: `${TIERS[latestOutcome.tier].color}16`,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div
                              className="font-pixel text-sm tracking-wider uppercase"
                              style={{ color: TIERS[latestOutcome.tier].color }}
                            >
                              {settings.colorblindSymbols
                                ? `${TIERS[latestOutcome.tier].symbol} `
                                : `${TIERS[latestOutcome.tier].emoji} `}
                              {TIERS[latestOutcome.tier].label}
                            </div>
                            <div className="mt-1 font-mono text-base font-bold text-white">
                              {latestOutcome.canonicalName || 'Surfaced (Time Expired)'}
                            </div>
                          </div>

                          <div className="text-right font-mono tabular-nums">
                            <div
                              className="font-arcade text-xl"
                              style={{ color: TIERS[latestOutcome.tier].color }}
                            >
                              +{latestOutcome.meters}m
                            </div>
                            <div className="text-[11px] text-[#b4d9eb]">
                              {latestOutcome.points} pts · ~{latestOutcome.estimatedPercent}
                            </div>
                          </div>
                        </div>

                        <p className="mt-2 text-xs text-[#cce8f5]">
                          {latestOutcome.reason}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#94bfd4]">
                            <span>
                              Common:{' '}
                              <strong className="text-white">
                                {latestOutcome.samplePlankton}
                              </strong>
                            </span>
                            <span>
                              Deep Gem:{' '}
                              <strong className="text-[#ff8aa8]">
                                {latestOutcome.sampleKrillion}
                              </strong>
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => advanceToNextPrompt(outcomes)}
                            className="inline-flex items-center gap-1.5 border border-[#43e8ff] bg-[#0a2b47] px-3.5 py-1.5 font-pixel text-[10px] tracking-wider whitespace-nowrap text-white uppercase transition hover:bg-[#43e8ff] hover:text-[#041421]"
                          >
                            <span>
                              {mode !== 'endless' && promptIndex + 1 >= prompts.length
                                ? 'View Debrief'
                                : 'Next Prompt'}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    )
                  )}
                </motion.div>
              </div>
            </motion.section>
          )}

          {/* ==================== DIVE SUMMARY SCREEN ==================== */}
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
        </AnimatePresence>
      </main>

      {/* Retro Navigation Drawer & Interactive Modals */}
      <NavigationDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        dailyDiveNumber={todayDiveNumber}
        streak={stats.currentStreak}
        onStartDaily={startDailyDive}
        onOpenAreas={() => setAreasOpen(true)}
        onStartEndless={startEndlessDive}
        onOpenArchive={() => setArchiveOpen(true)}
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

      <ArchiveModal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        stats={stats}
        onSelectDateKey={startArchiveDive}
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
