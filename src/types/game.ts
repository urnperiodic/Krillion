export type RarityTierId =
  | 'missed'
  | 'plankton'
  | 'too_clever'
  | 'schooler'
  | 'rare'
  | 'deep_cut'
  | 'one_in_a_krillion';

export type OceanZoneId =
  | 'sunlight'
  | 'twilight'
  | 'midnight'
  | 'abyssal'
  | 'hadal';

export type GameMode = 'daily' | 'endless' | 'themed' | 'area' | 'puffer_party' | 'archive' | 'versus';

export type ThemePackId =
  | 'science_tech'
  | 'world_history'
  | 'nature_ocean'
  | 'culture_everyday';

export type OceanAreaId =
  | 'coral_shallows'
  | 'kelp_twilight'
  | 'titanic_shelf'
  | 'hydrothermal_abyss'
  | 'mariana_trench';

export type DiveBuddyId =
  | 'krill'
  | 'pufferfish'
  | 'moon_jelly'
  | 'giant_squid'
  | 'dumbo_octopus'
  | 'anglerfish'
  | 'coelacanth'
  | 'leviathan';

export type KrillSkinId =
  | 'classic_coral'
  | 'biolum_cyan'
  | 'golden_shrimp'
  | 'royal_violet'
  | 'ghost_albino';

export interface TierDefinition {
  id: RarityTierId;
  label: string;
  shortLabel: string;
  points: number;
  meters: number;
  description: string;
  emoji: string;
  symbol: string;
  color: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

export interface OceanZone {
  id: OceanZoneId;
  name: string;
  minDepth: number;
  maxDepth: number;
  tagline: string;
  topColor: string;
  bottomColor: string;
  accentColor: string;
}

export interface OceanArea {
  id: OceanAreaId;
  name: string;
  zoneLabel: string;
  depthRange: string;
  startDepthVisual: number;
  themePack: ThemePackId | 'mixed';
  description: string;
  creatures: string;
  accentColor: string;
  tintTop: [number, number, number];
  tintBottom: [number, number, number];
}

export interface OceanMilestone {
  depth: number;
  label: string;
  shortLabel: string;
  detail: string;
}

export interface CuratedPrompt {
  id: string;
  text: string;
  category: ThemePackId;
  hint?: string;
  samplePlankton: string;
  sampleKrillion: string;
  knownAnswers: {
    plankton: string[];
    too_clever: string[];
    schooler: string[];
    rare: string[];
    deep_cut: string[];
    one_in_a_krillion: string[];
  };
}

export interface JudgeResult {
  valid: boolean;
  canonicalName: string;
  tier: RarityTierId;
  points: number;
  meters: number;
  estimatedPercent: string;
  reason: string;
  source: 'bank' | 'cache' | 'ai';
}

export interface RoundOutcome {
  promptId: string;
  promptText: string;
  answer: string;
  canonicalName: string;
  tier: RarityTierId;
  points: number;
  meters: number;
  estimatedPercent: string;
  reason: string;
  timeRemaining: number;
  samplePlankton: string;
  sampleKrillion: string;
}

export interface PufferBot {
  id: string;
  name: string;
  buddy: DiveBuddyId;
  depth: number;
  lastMeters: number;
  lastTier: RarityTierId;
}

export interface DiveBuddy {
  id: DiveBuddyId;
  name: string;
  species: string;
  unlockRequirement: string;
  unlockCheck: (stats: PlayerStats) => boolean;
  accentColor: string;
  description: string;
}

export interface KrillSkin {
  id: KrillSkinId;
  name: string;
  primary: string;
  highlight: string;
  shadow: string;
  unlockRequirement: string;
  unlockCheck: (stats: PlayerStats) => boolean;
}

export interface DailyRecord {
  dateKey: string;
  diveNumber: number;
  depth: number;
  points: number;
  outcomes: RoundOutcome[];
  completedAt: string;
}

export interface PlayerStats {
  gamesPlayed: number;
  currentStreak: number;
  bestStreak: number;
  lastDailyDateKey: string | null;
  bestClassicDepth: number;
  bestEndlessDepth: number;
  totalMetersDived: number;
  tierCounts: Record<RarityTierId, number>;
  dailyHistory: Record<string, DailyRecord>;
  selectedBuddy: DiveBuddyId;
  selectedSkin: KrillSkinId;
}

export interface PlayerSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
  colorblindSymbols: boolean;
  scanlinesEnabled: boolean;
}

// ==================== 1v1 VERSUS (SOCKET.IO) ====================
export type VersusPhase = 'LOBBY' | 'GENERATING' | 'PLAYING' | 'ROUND_REVEAL' | 'MATCH_OVER';
export type VersusFormat = 5 | 7 | 0; // 0 = Endless 1v1

export interface VersusPromptPayload {
  id: string;
  text: string;
  hint?: string;
  samplePlankton: string;
  sampleKrillion: string;
  source: 'ai' | 'bank';
}

export interface VersusPlayerPublic {
  socketId: string;
  name: string;
  skin: KrillSkinId;
  buddy: DiveBuddyId;
  score: number;
  depth: number;
  lockedIn: boolean;
  readyForNext: boolean;
  wantsRematch: boolean;
  connected: boolean;
  isHost: boolean;
}

export interface VersusRoundPlayerResult {
  socketId: string;
  name: string;
  answer: string;
  canonicalName: string;
  tier: RarityTierId;
  points: number;
  meters: number;
  estimatedPercent: string;
  reason: string;
}

export interface VersusRoundRecord {
  roundNumber: number;
  prompt: VersusPromptPayload;
  results: Record<string, VersusRoundPlayerResult>;
  winnerSocketId: string | 'tie' | null;
  sameAnswerClash: boolean;
}

export interface VersusRoomState {
  roomCode: string;
  phase: VersusPhase;
  totalRounds: VersusFormat;
  roundNumber: number;
  currentPrompt: VersusPromptPayload | null;
  roundEndsAt: number | null;
  revealAutoAdvanceAt: number | null;
  players: VersusPlayerPublic[];
  lastRound: VersusRoundRecord | null;
  history: VersusRoundRecord[];
  winnerSocketId: string | 'tie' | null;
  opponentLeft: boolean;
  notice?: string;
}
