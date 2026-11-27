import type {
  DailyRecord,
  DiveBuddyId,
  GameMode,
  KrillSkinId,
  PlayerSettings,
  PlayerStats,
  RarityTierId,
  RoundOutcome,
} from '../types/game';
import { getDailyDiveNumber, getTodayDateKey } from '../data/ocean';

const STATS_KEY = 'krillion_player_stats_v2';
const SETTINGS_KEY = 'krillion_player_settings_v2';

export const DEFAULT_STATS: PlayerStats = {
  gamesPlayed: 0,
  currentStreak: 0,
  bestStreak: 0,
  lastDailyDateKey: null,
  bestClassicDepth: 0,
  bestEndlessDepth: 0,
  totalMetersDived: 0,
  tierCounts: {
    missed: 0,
    plankton: 0,
    too_clever: 0,
    schooler: 0,
    rare: 0,
    deep_cut: 0,
    one_in_a_krillion: 0,
  },
  dailyHistory: {},
  selectedBuddy: 'krill',
  selectedSkin: 'classic_coral',
};

export const DEFAULT_SETTINGS: PlayerSettings = {
  soundEnabled: true,
  reducedMotion: false,
  colorblindSymbols: false,
  scanlinesEnabled: true,
};

export function loadStats(): PlayerStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw =
      window.localStorage.getItem(STATS_KEY) ||
      window.localStorage.getItem('krillion_player_stats_v1');
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      tierCounts: {
        ...DEFAULT_STATS.tierCounts,
        ...(parsed.tierCounts ?? {}),
      },
      dailyHistory: parsed.dailyHistory ?? {},
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: PlayerStats): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function loadSettings(): PlayerSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prefersReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      return { ...DEFAULT_SETTINGS, reducedMotion: prefersReduced };
    }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<PlayerSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: PlayerSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function getYesterdayDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function recordCompletedDive(
  prev: PlayerStats,
  mode: GameMode,
  outcomes: RoundOutcome[],
  dateKey: string = getTodayDateKey()
): PlayerStats {
  const totalPoints = outcomes.reduce((sum, o) => sum + o.points, 0);
  const totalDepth = outcomes.reduce((sum, o) => sum + o.meters, 0);

  const nextTierCounts: Record<RarityTierId, number> = { ...prev.tierCounts };
  for (const o of outcomes) {
    nextTierCounts[o.tier] = (nextTierCounts[o.tier] ?? 0) + 1;
  }

  let currentStreak = prev.currentStreak;
  let bestStreak = prev.bestStreak;
  let lastDailyDateKey = prev.lastDailyDateKey;
  const dailyHistory = { ...prev.dailyHistory };

  if (mode === 'daily' || mode === 'archive') {
    const alreadyCompleted = Boolean(dailyHistory[dateKey]);
    if (mode === 'daily' && !alreadyCompleted) {
      const yesterday = getYesterdayDateKey(dateKey);
      if (prev.lastDailyDateKey === yesterday) {
        currentStreak = prev.currentStreak + 1;
      } else if (prev.lastDailyDateKey !== dateKey) {
        currentStreak = 1;
      }
      bestStreak = Math.max(bestStreak, currentStreak);
      lastDailyDateKey = dateKey;
    }

    const record: DailyRecord = {
      dateKey,
      diveNumber: getDailyDiveNumber(dateKey),
      depth: totalDepth,
      points: totalPoints,
      outcomes,
      completedAt: new Date().toISOString(),
    };
    dailyHistory[dateKey] = record;
  }

  const next: PlayerStats = {
    ...prev,
    gamesPlayed: prev.gamesPlayed + 1,
    currentStreak,
    bestStreak,
    lastDailyDateKey,
    bestClassicDepth:
      mode !== 'endless'
        ? Math.max(prev.bestClassicDepth, totalDepth)
        : prev.bestClassicDepth,
    bestEndlessDepth:
      mode === 'endless'
        ? Math.max(prev.bestEndlessDepth, totalDepth)
        : prev.bestEndlessDepth,
    totalMetersDived: prev.totalMetersDived + totalDepth,
    tierCounts: nextTierCounts,
    dailyHistory,
  };

  saveStats(next);
  return next;
}

export function updateSelectedBuddy(prev: PlayerStats, buddy: DiveBuddyId): PlayerStats {
  const next = { ...prev, selectedBuddy: buddy };
  saveStats(next);
  return next;
}

export function updateSelectedSkin(prev: PlayerStats, skin: KrillSkinId): PlayerStats {
  const next = { ...prev, selectedSkin: skin };
  saveStats(next);
  return next;
}
