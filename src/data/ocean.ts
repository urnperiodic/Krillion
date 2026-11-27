import type {
  DiveBuddy,
  KrillSkin,
  OceanArea,
  OceanMilestone,
  OceanZone,
  PlayerStats,
  RarityTierId,
  ThemePackId,
  TierDefinition,
} from '../types/game';

export const PROMPT_TIMER_SECONDS = 25;
export const CLASSIC_PROMPT_COUNT = 7;
export const METERS_PER_POINT = 10;
export const MAX_POINTS_PER_PROMPT = 100;
export const CLASSIC_MAX_SCORE = CLASSIC_PROMPT_COUNT * MAX_POINTS_PER_PROMPT;
export const CLASSIC_MAX_DEPTH = CLASSIC_MAX_SCORE * METERS_PER_POINT;

export const TIER_ORDER: RarityTierId[] = [
  'one_in_a_krillion',
  'deep_cut',
  'rare',
  'schooler',
  'too_clever',
  'plankton',
  'missed',
];

export const TIERS: Record<RarityTierId, TierDefinition> = {
  plankton: {
    id: 'plankton',
    label: 'Plankton',
    shortLabel: 'Plankton',
    points: 10,
    meters: 100,
    description: 'The first answer everyone thinks of. Barely breaks the surface.',
    emoji: '⬜',
    symbol: '○',
    color: '#94a3b8',
    bgClass: 'bg-slate-500/15',
    borderClass: 'border-slate-400/50',
    textClass: 'text-slate-200',
  },
  too_clever: {
    id: 'too_clever',
    label: 'Too Clever',
    shortLabel: 'Too Clever',
    points: 15,
    meters: 150,
    description: 'The classic trap — feels niche, yet thousands of divers pick it too.',
    emoji: '🟨',
    symbol: '△',
    color: '#facc15',
    bgClass: 'bg-amber-400/15',
    borderClass: 'border-amber-400/60',
    textClass: 'text-amber-300',
  },
  schooler: {
    id: 'schooler',
    label: 'Schooler',
    shortLabel: 'Schooler',
    points: 30,
    meters: 300,
    description: 'Solid recall that swims just below the mainstream pack.',
    emoji: '🟦',
    symbol: '□',
    color: '#38e8ff',
    bgClass: 'bg-[#38e8ff]/15',
    borderClass: 'border-[#38e8ff]/65',
    textClass: 'text-[#38e8ff]',
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    shortLabel: 'Rare',
    points: 60,
    meters: 600,
    description: 'Genuinely uncommon. Nice pull.',
    emoji: '🟥',
    symbol: '◇',
    color: '#ff4b5c',
    bgClass: 'bg-[#ff4b5c]/15',
    borderClass: 'border-[#ff4b5c]/65',
    textClass: 'text-[#ff4b5c]',
  },
  deep_cut: {
    id: 'deep_cut',
    label: 'Deep Cut',
    shortLabel: 'Deep Cut',
    points: 85,
    meters: 850,
    description: 'Highly obscure and sharp. Almost nobody reaches down here.',
    emoji: '🟪',
    symbol: '⬟',
    color: '#a78bfa',
    bgClass: 'bg-purple-400/15',
    borderClass: 'border-purple-400/65',
    textClass: 'text-purple-300',
  },
  one_in_a_krillion: {
    id: 'one_in_a_krillion',
    label: 'One in a Krillion',
    shortLabel: 'Krillion',
    points: 100,
    meters: 1000,
    description: 'The ultimate hidden gem. A true abyssal masterpiece.',
    emoji: '🦐',
    symbol: '★',
    color: '#ff4f7b',
    bgClass: 'bg-[#ff4f7b]/20',
    borderClass: 'border-[#ff4f7b]/80',
    textClass: 'text-[#ff7b9c]',
  },
  missed: {
    id: 'missed',
    label: 'Surfaced',
    shortLabel: 'Missed',
    points: 0,
    meters: 0,
    description: 'Ran out of air before locking in a valid answer.',
    emoji: '⬛',
    symbol: '×',
    color: '#64748b',
    bgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-400/50',
    textClass: 'text-rose-300',
  },
};

export const OCEAN_ZONES: OceanZone[] = [
  {
    id: 'sunlight',
    name: 'Sunlight Zone',
    minDepth: 0,
    maxDepth: 200,
    tagline: 'Bright surface waters where obvious answers drift.',
    topColor: '#11587d',
    bottomColor: '#093454',
    accentColor: '#7dd3fc',
  },
  {
    id: 'twilight',
    name: 'Twilight Zone',
    minDepth: 200,
    maxDepth: 1000,
    tagline: 'Fading sunbeams and the first signs of lateral thinking.',
    topColor: '#0b385c',
    bottomColor: '#071f3b',
    accentColor: '#43e8ff',
  },
  {
    id: 'midnight',
    name: 'Midnight Zone',
    minDepth: 1000,
    maxDepth: 4000,
    tagline: 'Total darkness lit only by rare sparks of obscure trivia.',
    topColor: '#071b36',
    bottomColor: '#040f24',
    accentColor: '#60a5fa',
  },
  {
    id: 'abyssal',
    name: 'Abyssal Zone',
    minDepth: 4000,
    maxDepth: 6000,
    tagline: 'Crushing pressure. Only deep cuts survive down here.',
    topColor: '#040e21',
    bottomColor: '#020713',
    accentColor: '#c084fc',
  },
  {
    id: 'hadal',
    name: 'Hadal Trench',
    minDepth: 6000,
    maxDepth: 12000,
    tagline: 'The absolute floor of human trivia. One in a Krillion territory.',
    topColor: '#020611',
    bottomColor: '#010207',
    accentColor: '#ff4f7b',
  },
];

export const OCEAN_AREAS: OceanArea[] = [
  {
    id: 'coral_shallows',
    name: 'Coral Reef Shallows',
    zoneLabel: 'Sunlight Zone',
    depthRange: '0m – 200m',
    startDepthVisual: 40,
    themePack: 'culture_everyday',
    description: 'Sunlit turquoise reefs packed with everyday culture, pasta, typefaces, games, and craft.',
    creatures: 'Clownfish, Reef Tangs & Sea Turtles',
    accentColor: '#34d399',
    tintTop: [14, 118, 134],
    tintBottom: [7, 68, 92],
  },
  {
    id: 'kelp_twilight',
    name: 'Kelp Forest Drop',
    zoneLabel: 'Twilight Zone',
    depthRange: '200m – 1,000m',
    startDepthVisual: 350,
    themePack: 'nature_ocean',
    description: 'Swaying emerald kelp cathedrals descending into the wild living ocean and natural world.',
    creatures: 'Moon Jellies, Giant Kelp & Sea Otters',
    accentColor: '#43e8ff',
    tintTop: [10, 74, 96],
    tintBottom: [6, 36, 62],
  },
  {
    id: 'titanic_shelf',
    name: 'Sunken Wreck Shelf',
    zoneLabel: 'Midnight Zone',
    depthRange: '1,000m – 4,000m',
    startDepthVisual: 2200,
    themePack: 'world_history',
    description: 'Ghostly cobalt currents gliding past ancient empires, lost scripts, islands, and the RMS Titanic.',
    creatures: 'Sperm Whales, Giant Squid & Relic Hulls',
    accentColor: '#60a5fa',
    tintTop: [8, 30, 62],
    tintBottom: [4, 15, 34],
  },
  {
    id: 'hydrothermal_abyss',
    name: 'Hydrothermal Vents',
    zoneLabel: 'Abyssal Zone',
    depthRange: '4,000m – 6,000m',
    startDepthVisual: 4500,
    themePack: 'science_tech',
    description: 'Superheated black smokers on the abyssal plain. Optical gear, elements, moons, and deep tech.',
    creatures: 'Yeti Crabs, Tube Worms & Dumbo Octopuses',
    accentColor: '#fb923c',
    tintTop: [14, 16, 34],
    tintBottom: [8, 7, 18],
  },
  {
    id: 'mariana_trench',
    name: 'Mariana Hadal Trench',
    zoneLabel: 'Hadal Trench',
    depthRange: '6,000m – 10,935m',
    startDepthVisual: 6800,
    themePack: 'mixed',
    description: 'Narrow tectonic chasm at the roof of Earth’s crust. Mixed deep-cut expedition across all categories.',
    creatures: 'Anglerfish, Mariana Snailfish & Giant Oarfish',
    accentColor: '#ff4f7b',
    tintTop: [8, 6, 22],
    tintBottom: [2, 2, 9],
  },
];

export const OCEAN_MILESTONES: OceanMilestone[] = [
  { depth: 40, label: 'Recreational Scuba Limit', shortLabel: 'Scuba 40m', detail: 'Max depth for standard recreational divers.' },
  { depth: 332, label: 'Deepest Scuba Dive', shortLabel: 'Record Scuba', detail: 'Ahmed Gabr’s 2014 world-record scuba dive.' },
  { depth: 500, label: 'Blue Whale Dive', shortLabel: 'Blue Whale', detail: 'Deep foraging zone of the largest animal on Earth.' },
  { depth: 1000, label: 'Midnight Zone Begins', shortLabel: 'Midnight Zone', detail: 'Sunlight disappears completely beyond 1,000m.' },
  { depth: 2250, label: 'Sperm Whale Hunt', shortLabel: 'Sperm Whale', detail: 'Where sperm whales battle giant squid.' },
  { depth: 3800, label: 'RMS Titanic Wreck', shortLabel: 'RMS Titanic', detail: 'Resting depth of the Titanic on the Atlantic floor.' },
  { depth: 6000, label: 'Hadal Trench Edge', shortLabel: 'Hadal Trench', detail: 'The steep tectonic walls of ocean trenches begin.' },
  { depth: 7000, label: 'Classic Trench Floor', shortLabel: '7,000m Perfect', detail: 'A flawless 700-point Classic Daily Dive.' },
  { depth: 8848, label: 'Inverted Mt. Everest', shortLabel: 'Mt. Everest', detail: 'Deeper than Earth’s highest peak is tall.' },
  { depth: 10935, label: 'Challenger Deep', shortLabel: 'Challenger Deep', detail: 'The deepest known point in the Mariana Trench.' },
];

export function getOceanZone(depth: number): OceanZone {
  for (let i = OCEAN_ZONES.length - 1; i >= 0; i--) {
    if (depth >= OCEAN_ZONES[i].minDepth) {
      return OCEAN_ZONES[i];
    }
  }
  return OCEAN_ZONES[0];
}

export function getPassedMilestones(depth: number): OceanMilestone[] {
  return OCEAN_MILESTONES.filter((m) => depth >= m.depth);
}

export const THEME_PACKS: {
  id: ThemePackId;
  title: string;
  subtitle: string;
  samplePrompt: string;
  accent: string;
}[] = [
  {
    id: 'science_tech',
    title: 'Science & Tech',
    subtitle: 'Browsers, elements, lenses, moons, clouds, and workshop gear.',
    samplePrompt: 'Name an object that has a lens',
    accent: '#43e8ff',
  },
  {
    id: 'world_history',
    title: 'World & History',
    subtitle: 'Empires, currencies, islands, alphabets, rivers, and landmarks.',
    samplePrompt: 'Name a historical empire',
    accent: '#facc15',
  },
  {
    id: 'nature_ocean',
    title: 'Nature & Wild',
    subtitle: 'Deep-sea creatures, venomous species, mushrooms, birds, and volcanoes.',
    samplePrompt: 'Name an animal that eats fish',
    accent: '#34d399',
  },
  {
    id: 'culture_everyday',
    title: 'Culture & Everyday',
    subtitle: 'Pasta shapes, fonts, board games, fabrics, knots, and instruments.',
    samplePrompt: 'Name a typeface or font',
    accent: '#ff4f7b',
  },
];

export const DIVE_BUDDIES: DiveBuddy[] = [
  {
    id: 'krill',
    name: 'Pip the Krill',
    species: 'Euphausia superba',
    unlockRequirement: 'Unlocked from Day 1',
    unlockCheck: () => true,
    accentColor: '#ff4f7b',
    description: 'Your fearless little crustacean scout. Thrives in icy currents and obscure trivia.',
  },
  {
    id: 'pufferfish',
    name: 'Bloop',
    species: 'Spotted Pufferfish',
    unlockRequirement: 'Complete 1 dive',
    unlockCheck: (s: PlayerStats) => s.gamesPlayed >= 1,
    accentColor: '#facc15',
    description: 'Puffs up whenever you dodge a Plankton trap.',
  },
  {
    id: 'moon_jelly',
    name: 'Lumina',
    species: 'Moon Jellyfish',
    unlockRequirement: 'Reach 1,500m in a single dive',
    unlockCheck: (s: PlayerStats) => Math.max(s.bestClassicDepth, s.bestEndlessDepth) >= 1500,
    accentColor: '#43e8ff',
    description: 'Drifts serenely through the Twilight and Midnight zones.',
  },
  {
    id: 'giant_squid',
    name: 'Inkwell',
    species: 'Architeuthis dux',
    unlockRequirement: 'Land 3 Rare or better answers',
    unlockCheck: (s: PlayerStats) =>
      s.tierCounts.rare + s.tierCounts.deep_cut + s.tierCounts.one_in_a_krillion >= 3,
    accentColor: '#f472b6',
    description: 'A nimble scholar of the 2,250m hunting grounds.',
  },
  {
    id: 'dumbo_octopus',
    name: 'Barnaby',
    species: 'Grimpoteuthis',
    unlockRequirement: 'Reach the Abyssal Zone (4,000m)',
    unlockCheck: (s: PlayerStats) => Math.max(s.bestClassicDepth, s.bestEndlessDepth) >= 4000,
    accentColor: '#fb923c',
    description: 'Flaps its ear-like fins past the wreck of the Titanic.',
  },
  {
    id: 'anglerfish',
    name: 'Lantern',
    species: 'Melanocetus johnsonii',
    unlockRequirement: 'Score a Deep Cut (85 pts)',
    unlockCheck: (s: PlayerStats) =>
      s.tierCounts.deep_cut + s.tierCounts.one_in_a_krillion >= 1,
    accentColor: '#c084fc',
    description: 'Lights the abyssal dark with a bioluminescent lure.',
  },
  {
    id: 'coelacanth',
    name: 'Relic',
    species: 'Latimeria chalumnae',
    unlockRequirement: 'Score a One in a Krillion (100 pts)',
    unlockCheck: (s: PlayerStats) => s.tierCounts.one_in_a_krillion >= 1,
    accentColor: '#34d399',
    description: 'A living fossil thought extinct for 66 million years.',
  },
  {
    id: 'leviathan',
    name: 'Hadal Crown',
    species: 'Bioluminescent Oarfish',
    unlockRequirement: 'Reach the Hadal Trench (6,000m) or 5-day streak',
    unlockCheck: (s: PlayerStats) =>
      Math.max(s.bestClassicDepth, s.bestEndlessDepth) >= 6000 || s.bestStreak >= 5,
    accentColor: '#38e8ff',
    description: 'Sovereign of the trench floor. Witnessed by almost no one.',
  },
];

export const KRILL_SKINS: KrillSkin[] = [
  {
    id: 'classic_coral',
    name: 'Antarctic Coral',
    primary: '#ff5268',
    highlight: '#ff96a3',
    shadow: '#c92e46',
    unlockRequirement: 'Default',
    unlockCheck: () => true,
  },
  {
    id: 'biolum_cyan',
    name: 'Biolum Cyan',
    primary: '#38e8ff',
    highlight: '#baf7ff',
    shadow: '#0891b2',
    unlockRequirement: 'Complete 1 dive',
    unlockCheck: (s: PlayerStats) => s.gamesPlayed >= 1,
  },
  {
    id: 'golden_shrimp',
    name: 'Gilded Krill',
    primary: '#facc15',
    highlight: '#fef08a',
    shadow: '#ca8a04',
    unlockRequirement: 'Dive 2,000m total',
    unlockCheck: (s: PlayerStats) => s.totalMetersDived >= 2000,
  },
  {
    id: 'royal_violet',
    name: 'Abyssal Violet',
    primary: '#c084fc',
    highlight: '#e9d5ff',
    shadow: '#7e22ce',
    unlockRequirement: 'Score a Deep Cut',
    unlockCheck: (s: PlayerStats) => s.tierCounts.deep_cut + s.tierCounts.one_in_a_krillion >= 1,
  },
  {
    id: 'ghost_albino',
    name: 'Hadal Phantom',
    primary: '#f8fafc',
    highlight: '#ffffff',
    shadow: '#94a3b8',
    unlockRequirement: 'Score One in a Krillion',
    unlockCheck: (s: PlayerStats) => s.tierCounts.one_in_a_krillion >= 1,
  },
];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateKeyOffset(daysBack: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysBack);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyDiveNumber(dateKey: string = getTodayDateKey()): number {
  const epoch = new Date('2026-07-16T00:00:00Z').getTime();
  const target = new Date(`${dateKey}T00:00:00Z`).getTime();
  const diffDays = Math.floor((target - epoch) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays + 1);
}
