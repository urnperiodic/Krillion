import 'dotenv/config';
import http from 'http';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import { findPromptById, getRandomFallbackPrompt } from './src/data/prompts.ts';
import { TIERS } from './src/data/ocean.ts';
import type {
  DiveBuddyId,
  JudgeResult,
  KrillSkinId,
  RarityTierId,
  VersusFormat,
  VersusPhase,
  VersusPlayerPublic,
  VersusPromptPayload,
  VersusRoomState,
  VersusRoundPlayerResult,
  VersusRoundRecord,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getApiKey(): string | undefined {
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY;
  return key?.trim() || undefined;
}

function getAiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Consistent judge cache so repeat obscure answers return identical scores
const MAX_CACHE_ENTRIES = 1000;
const judgeCache = new Map<string, JudgeResult>();

function setCacheBounded(key: string, value: JudgeResult): void {
  if (judgeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = judgeCache.keys().next().value;
    if (oldestKey !== undefined) {
      judgeCache.delete(oldestKey);
    }
  }
  judgeCache.set(key, value);
}

function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[-_/]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\bmt\b/g, 'mount')
    .replace(/\bst\b/g, 'saint')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingArticle(s: string): string {
  return s.replace(/^(the|a|an)\s+/i, '').trim();
}

function singularizeSimple(s: string): string {
  if (s.endsWith('ies') && s.length > 4) return s.slice(0, -3) + 'y';
  if (s.endsWith('es') && s.length > 4) return s.slice(0, -2);
  if (s.endsWith('s') && !s.endsWith('ss') && s.length > 3) return s.slice(0, -1);
  return s;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function titleCase(str: string): string {
  return str
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

const TIER_PERCENT_RANGES: Record<Exclude<RarityTierId, 'missed'>, string> = {
  plankton: '32%',
  too_clever: '14%',
  schooler: '4.5%',
  rare: '1.1%',
  deep_cut: '0.22%',
  one_in_a_krillion: '0.03%',
};

const TIER_BANK_REASONS: Record<Exclude<RarityTierId, 'missed'>, string> = {
  plankton: 'Right at the surface — one of the very first answers players type.',
  too_clever: 'Classic Krillion trap! Feels clever, but thousands of divers guess it too.',
  schooler: 'Solid mid-water pick that swims below the mainstream crowd.',
  rare: 'Genuinely uncommon answer — strong plunge into deep water.',
  deep_cut: 'Sharp, obscure knowledge. Very few divers reach this depth.',
  one_in_a_krillion: 'Extraordinary deep-sea gem. Practically nobody else thought of this!',
};

function resolveGenerousBankTier(
  sourceTier: Exclude<RarityTierId, 'missed'>,
  indexInList: number
): Exclude<RarityTierId, 'missed'> {
  switch (sourceTier) {
    case 'plankton':
      // Only the top 3 most blatantly obvious defaults stay Plankton; the rest upgrade to Schooler
      return indexInList < 3 ? 'plankton' : 'schooler';
    case 'too_clever':
      // Only the top 2 cliché traps stay Too Clever; others upgrade to Schooler or Rare
      if (indexInList < 2) return 'too_clever';
      return indexInList <= 3 ? 'schooler' : 'rare';
    case 'schooler':
      return indexInList < 3 ? 'schooler' : 'rare';
    case 'rare':
      return indexInList < 3 ? 'rare' : 'deep_cut';
    case 'deep_cut':
      return indexInList < 3 ? 'deep_cut' : 'one_in_a_krillion';
    case 'one_in_a_krillion':
      return 'one_in_a_krillion';
  }
}

function lookupInCuratedBank(promptId: string, rawAnswer: string): JudgeResult | null {
  const prompt = findPromptById(promptId);
  if (!prompt) return null;

  const norm = normalizeAnswer(rawAnswer);
  const noArticle = stripLeadingArticle(norm);
  const singular = singularizeSimple(noArticle);

  const candidates = Array.from(new Set([norm, noArticle, singular].filter(Boolean)));
  // Reward the rarest matching tier first so players get full credit for deep cuts
  const tierOrder: Exclude<RarityTierId, 'missed'>[] = [
    'one_in_a_krillion',
    'deep_cut',
    'rare',
    'schooler',
    'too_clever',
    'plankton',
  ];

  // Pass 1: exact normalized match
  for (const sourceTier of tierOrder) {
    const list = prompt.knownAnswers[sourceTier];
    for (let idx = 0; idx < list.length; idx++) {
      const entry = list[idx];
      const eNorm = normalizeAnswer(entry);
      const eNoArt = stripLeadingArticle(eNorm);
      const eSing = singularizeSimple(eNoArt);
      if (candidates.includes(eNorm) || candidates.includes(eNoArt) || candidates.includes(eSing)) {
        const awardedTier = resolveGenerousBankTier(sourceTier, idx);
        const def = TIERS[awardedTier];
        return {
          valid: true,
          canonicalName: titleCase(entry),
          tier: awardedTier,
          points: def.points,
          meters: def.meters,
          estimatedPercent: TIER_PERCENT_RANGES[awardedTier],
          reason: TIER_BANK_REASONS[awardedTier],
          source: 'bank',
        };
      }
    }
  }

  // Pass 2: 1-char typo tolerance (>= 5 chars) or 2-char typo tolerance for long specialist words (>= 11 chars)
  if (noArticle.length >= 5) {
    const maxDist = noArticle.length >= 11 ? 2 : 1;
    for (const sourceTier of tierOrder) {
      const list = prompt.knownAnswers[sourceTier];
      for (let idx = 0; idx < list.length; idx++) {
        const entry = list[idx];
        const eNorm = stripLeadingArticle(normalizeAnswer(entry));
        if (eNorm.length >= 5 && levenshtein(noArticle, eNorm) <= maxDist) {
          const awardedTier = resolveGenerousBankTier(sourceTier, idx);
          const def = TIERS[awardedTier];
          return {
            valid: true,
            canonicalName: titleCase(entry),
            tier: awardedTier,
            points: def.points,
            meters: def.meters,
            estimatedPercent: TIER_PERCENT_RANGES[awardedTier],
            reason: TIER_BANK_REASONS[awardedTier],
            source: 'bank',
          };
        }
      }
    }
  }

  return null;
}

const VALID_AI_TIERS = new Set<Exclude<RarityTierId, 'missed'>>([
  'plankton',
  'too_clever',
  'schooler',
  'rare',
  'deep_cut',
  'one_in_a_krillion',
]);

const PRIMARY_RACE_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;
const BACKUP_MODELS = [
  'gemini-3.6-flash',
  'gemma-4-26b-a4b-it',
  'gemma-4-31b-it',
] as const;
const JUDGE_MODEL = PRIMARY_RACE_MODELS.join(' + ');

const JUDGE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    valid: { type: Type.BOOLEAN },
    canonicalName: { type: Type.STRING },
    estimatedRankBucket: {
      type: Type.STRING,
      enum: ['top3', 'cliche_trap', 'rank4_12', 'rank13_40', 'rank41_120', 'rank120_plus'],
    },
    estimatedSharePct: { type: Type.NUMBER },
    tier: {
      type: Type.STRING,
      enum: ['plankton', 'too_clever', 'schooler', 'rare', 'deep_cut', 'one_in_a_krillion'],
    },
    reason: { type: Type.STRING },
  },
  required: ['valid', 'canonicalName', 'estimatedRankBucket', 'estimatedSharePct', 'tier', 'reason'],
};

const PROMPT_GEN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING },
    hint: { type: Type.STRING },
    samplePlankton: { type: Type.STRING },
    sampleKrillion: { type: Type.STRING },
  },
  required: ['text', 'hint', 'samplePlankton', 'sampleKrillion'],
};

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${timeoutMs}ms`);
      (err as { code?: string }).code = 'ETIMEDOUT';
      reject(err);
    }, timeoutMs);

    promise.then(
      (val) => {
        if (timer) clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isAuthFatalError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  const msg = err instanceof Error ? err.message : '';
  return (
    status === 401 ||
    status === 403 ||
    msg.includes('API_KEY') ||
    msg.includes('PERMISSION_DENIED')
  );
}

async function callModelForJson(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  timeoutMs: number,
  options: { temperature?: number; responseSchema?: Schema } = {}
): Promise<{ model: string; text: string; ms: number }> {
  const started = Date.now();
  const isGemini4 = model.startsWith('gemini-4-');
  const isGemini3 = model.startsWith('gemini-3');

  const config: Record<string, unknown> = {};
  if (isGemini4) {
    config.responseMimeType = 'application/json';
    if (options.responseSchema) config.responseSchema = options.responseSchema;
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  } else if (isGemini3) {
    config.responseMimeType = 'application/json';
    if (options.responseSchema) config.responseSchema = options.responseSchema;
    if (typeof options.temperature === 'number') config.temperature = options.temperature;
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  } else {
    // Gemma 4 models: minimal thinking cuts latency in half without truncating JSON
    if (typeof options.temperature === 'number') config.temperature = options.temperature;
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  }

  const request = ai.models.generateContent({
    model,
    contents: prompt,
    config,
  });
  const response = await withTimeout(request, timeoutMs, model);
  const raw = response.text ?? '';
  const extracted = extractJsonObject(raw);
  // Ensure the winning response is actually valid JSON before letting it win the race
  JSON.parse(extracted);
  return { model, text: extracted, ms: Date.now() - started };
}

async function generateTextWithRetry(
  prompt: string,
  options: { temperature?: number; responseSchema?: Schema } = {}
): Promise<string> {
  const ai = getAiClient();
  // Stage 1: Race Gemini 3.5 Flash-Lite and Gemini 4 Hydrogen concurrently — fastest valid JSON wins!
  try {
    const winner = await Promise.any(
      PRIMARY_RACE_MODELS.map((model) => callModelForJson(ai, model, prompt, 11000, options))
    );
    console.log(`[Krillion AI] Race winner: ${winner.model} (${winner.ms}ms)`);
    return winner.text;
  } catch (aggErr) {
    const errors =
      aggErr instanceof AggregateError ? aggErr.errors : [aggErr];
    const fatalAuth = errors.find((e) => isAuthFatalError(e));
    if (fatalAuth) {
      throw fatalAuth;
    }
    console.warn(
      `[Krillion AI] Primary Gemini race failed (${errors
        .map((e) => (e instanceof Error ? e.message : String(e)))
        .join(' | ')}). Failing over to Gemma backups...`
    );
  }

  // Stage 2: Race Gemma 4 26B and Gemma 4 31B without token caps as resilient fallback
  try {
    const winner = await Promise.any(
      BACKUP_MODELS.map((model) => callModelForJson(ai, model, prompt, 25000, options))
    );
    console.log(`[Krillion AI] Gemma backup winner: ${winner.model} (${winner.ms}ms)`);
    return winner.text;
  } catch (aggErr) {
    const errors =
      aggErr instanceof AggregateError ? aggErr.errors : [aggErr];
    const fatalAuth = errors.find((e) => isAuthFatalError(e));
    if (fatalAuth) {
      throw fatalAuth;
    }
    throw errors[0] ?? aggErr;
  }
}

const PROMPT_TOPIC_SEEDS = [
  'kitchen tools and cookware',
  'weird deep-sea creatures',
  'ancient empires or civilizations',
  'musical notation or instruments',
  'textiles, fabrics, and weaves',
  'architectural elements of buildings',
  'weather and atmospheric phenomena',
  'world street foods and pastries',
  'board games or card games',
  'gemstones, rocks, and ores',
  'scientific measuring instruments',
  'famous bridges, towers, or canals',
  'traditional dances around the world',
  'mythological monsters or weapons',
  'types of knots, ropes, or sails',
  'medicinal or poisonous plants',
  'island nations and archipelagos',
  'historic inventions before 1900',
  'hats, shoes, and traditional garments',
  'cheese, bread, or fermented foods',
  'constellations, nebulae, or stars',
  'programming languages or file formats',
  'nocturnal or burrowing animals',
  'world currencies and historical coins',
  'sports equipment or Olympic events',
  'spices, herbs, and culinary sauces',
  'classic literature genres or poetic forms',
  'types of clouds, glaciers, or landforms',
  'carpentry, blacksmithing, or hand tools',
  'martial arts and combat sports',
  'birds of prey or flightless birds',
  'world festivals and holidays',
  'types of ships, boats, or aircraft',
  'phobias, illusions, or cognitive biases',
  'chemical elements or metal alloys',
  'coffee, tea, or traditional beverages',
  'ancient writing systems and scripts',
  'insects, beetles, or arachnids',
  'paintings, art movements, or pigments',
  'mountain ranges, deserts, or rivers',
  'medical specialties or parts of the skeleton',
  'video game genres or retro consoles',
  'trees, fruits, or exotic vegetables',
  'dogs, cats, or horse breeds',
  'parts of a bicycle, car, or clock',
  'volcanoes, caves, or waterfalls',
  'types of pasta, noodles, or dumplings',
  'spacecraft, telescopes, or satellites',
  'yoga, ballet, or gymnastics moves',
  'areas of law or vanished professions',
  'famous castles, forts, or palaces',
  'cities with subway systems',
  'classic toys or playground games',
  'candy, chocolate, or world confections',
  'camera, audio, or watch brands',
  'ways to preserve or cook food',
  'marsupials, primates, or cetaceans',
  'butterflies, moths, or spiders',
  'carnivorous or aquatic plants',
  'breakfast dishes around the world',
  'famous treaties or ancient manuscripts',
  'philosophers, explorers, or inventors',
  'calendar months or timekeeping units',
  'types of hats, bags, or pockets',
  'things found in a courtroom or theater',
  'animals with shells, horns, or tusks',
  'things that glow, bounce, or spin',
  'types of paper, ink, or printing',
  'farming tools, barns, or crops',
  'famous lighthouses, dams, or tunnels',
  'types of storms, winds, or ocean currents',
  'parts of a ship, stage, or book',
] as const;

const PROMPT_STYLE_LENSES = [
  'a crisp broad category with 40+ valid answers from everyday to obscure',
  'a playful property constraint like "Name an animal that..." or "Name something that has..."',
  'a world-culture or regional category spanning all continents',
  'a hands-on everyday objects, tools, or parts category',
  'a science, anatomy, astronomy, or nature-lover category',
  'a history, geography, architecture, or landmarks category',
  'a food, drink, craft, sport, or arts category',
] as const;

const MAX_GLOBAL_AI_HISTORY = 60;
const globalRecentAiPrompts: string[] = [];

function recordGlobalAiPrompt(text: string): void {
  const clean = text.trim();
  if (!clean) return;
  globalRecentAiPrompts.push(clean);
  if (globalRecentAiPrompts.length > MAX_GLOBAL_AI_HISTORY) {
    globalRecentAiPrompts.shift();
  }
}

function pickRandomSeeds(count: number): string[] {
  const chosen: string[] = [];
  const used = new Set<number>();
  while (chosen.length < count && used.size < PROMPT_TOPIC_SEEDS.length) {
    const idx = crypto.randomInt(0, PROMPT_TOPIC_SEEDS.length);
    if (!used.has(idx)) {
      used.add(idx);
      chosen.push(PROMPT_TOPIC_SEEDS[idx]);
    }
  }
  return chosen;
}

function curatedToVersusPrompt(p: ReturnType<typeof getRandomFallbackPrompt>): VersusPromptPayload {
  return {
    id: p.id,
    text: p.text,
    hint: p.hint,
    samplePlankton: p.samplePlankton,
    sampleKrillion: p.sampleKrillion,
    source: 'bank',
  };
}

/**
 * Generates a fresh reverse-trivia prompt using the fast Gemini race (with Gemma backup),
 * seeded with randomized topic inspirations + prompt style lenses + global history dedup.
 * Automatically falls back to a random unused prompt from our 160-prompt bank on any error.
 */
async function generateMatchPromptWithFallback(
  excludeTexts: string[] = []
): Promise<VersusPromptPayload> {
  const mergedExcludes = Array.from(new Set([...globalRecentAiPrompts, ...excludeTexts]));

  if (!getApiKey()) {
    return curatedToVersusPrompt(getRandomFallbackPrompt(mergedExcludes));
  }

  try {
    const [seedA, seedB] = pickRandomSeeds(2);
    const styleLens = PROMPT_STYLE_LENSES[crypto.randomInt(0, PROMPT_STYLE_LENSES.length)];
    const nonce = crypto.randomBytes(4).toString('hex');
    const excludedSet = new Set(mergedExcludes.map((t) => t.trim().toLowerCase()));
    const avoidSnippet =
      mergedExcludes.length > 0
        ? `Do NOT repeat or closely paraphrase any of these: ${mergedExcludes.slice(-30).join('; ')}.`
        : '';

    const rawText = await generateTextWithRetry(
      `Generate ONE fresh, clever, open-ended Krillion reverse-trivia prompt where players try to name the RAREST valid real-world answer.
Style angle: ${styleLens}.
Draw loose creative inspiration from EITHER "${seedA}" OR "${seedB}" (pick whichever makes the sharpest, most fun prompt with at least 25+ valid real-world answers ranging from obvious to obscure).
Entropy nonce: ${nonce}.
${avoidSnippet}

Rules:
- Start "text" with "Name a " or "Name an " (4 to 10 words max, crystal clear, objective facts only — no subjective opinions).
- "hint": short 3 to 7 word clarification.
- "samplePlankton": most obvious answer.
- "sampleKrillion": genuinely rare, valid answer.`,
      { temperature: 1.0, responseSchema: PROMPT_GEN_SCHEMA }
    );

    const parsed = JSON.parse(extractJsonObject(rawText || '{}')) as {
      text?: unknown;
      hint?: unknown;
      samplePlankton?: unknown;
      sampleKrillion?: unknown;
    };

    const text = typeof parsed.text === 'string' ? parsed.text.trim() : '';
    const hint =
      typeof parsed.hint === 'string' && parsed.hint.trim().length > 0
        ? parsed.hint.trim().slice(0, 120)
        : 'Real-world, specific answer';
    const samplePlankton =
      typeof parsed.samplePlankton === 'string' && parsed.samplePlankton.trim().length > 0
        ? parsed.samplePlankton.trim().slice(0, 60)
        : 'Common pick';
    const sampleKrillion =
      typeof parsed.sampleKrillion === 'string' && parsed.sampleKrillion.trim().length > 0
        ? parsed.sampleKrillion.trim().slice(0, 60)
        : 'Rare gem';

    if (
      text.length >= 8 &&
      text.length <= 110 &&
      !excludedSet.has(text.toLowerCase())
    ) {
      recordGlobalAiPrompt(text);
      return {
        id: `ai-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        text,
        hint,
        samplePlankton,
        sampleKrillion,
        source: 'ai',
      };
    }

    console.warn('[Krillion Prompt] AI returned unusable or duplicate prompt, falling back to bank.');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[Krillion Prompt] AI prompt generation failed (${msg}), falling back to curated bank.`);
  }

  return curatedToVersusPrompt(getRandomFallbackPrompt(mergedExcludes));
}

interface JudgeAnchors {
  promptId?: string;
  samplePlankton?: string;
  sampleKrillion?: string;
}

function buildAnchorSnippet(anchors?: JudgeAnchors): string {
  const curated = anchors?.promptId ? findPromptById(anchors.promptId) : undefined;
  if (curated) {
    const k = curated.knownAnswers;
    return [
      `CALIBRATION ANCHORS FOR THIS EXACT PROMPT (use this scale strictly!):`,
      `- Plankton (~20-45% pick rate, top 3): ${k.plankton.slice(0, 4).join(', ')}`,
      `- Too Clever (overused "trying to be clever" trap): ${k.too_clever.slice(0, 3).join(', ')}`,
      `- Schooler (~4-15% pick rate, common #4-#12): ${k.schooler.slice(0, 4).join(', ')}`,
      `- Rare (~0.7-4% pick rate, uncommon): ${k.rare.slice(0, 4).join(', ')}`,
      `- Deep Cut (~0.12-0.7% pick rate, niche/specialist): ${k.deep_cut.slice(0, 4).join(', ')}`,
      `- One in a Krillion (<0.12% pick rate, ultra-obscure gem): ${k.one_in_a_krillion.slice(0, 4).join(', ')}`,
    ].join('\n');
  }

  if (anchors?.samplePlankton || anchors?.sampleKrillion) {
    return [
      `CALIBRATION ANCHORS FOR THIS PROMPT:`,
      anchors.samplePlankton ? `- Typical Plankton (most obvious #1 pick): ${anchors.samplePlankton}` : '',
      anchors.sampleKrillion ? `- Typical One in a Krillion (ultra-rare gem): ${anchors.sampleKrillion}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return '';
}

type ValidTierId = Exclude<RarityTierId, 'missed'>;

const TIER_RANK_VALUE: Record<ValidTierId, number> = {
  plankton: 0,
  too_clever: 1,
  schooler: 2,
  rare: 3,
  deep_cut: 4,
  one_in_a_krillion: 5,
};

const BUCKET_TO_TIER: Record<string, ValidTierId> = {
  top3: 'plankton',
  cliche_trap: 'too_clever',
  rank4_12: 'schooler',
  rank13_40: 'rare',
  rank41_120: 'deep_cut',
  rank120_plus: 'one_in_a_krillion',
};

function sharePctToTier(pct: number): ValidTierId {
  if (pct >= 16) return 'plankton';
  if (pct >= 4.0) return 'schooler';
  if (pct >= 0.7) return 'rare';
  if (pct >= 0.12) return 'deep_cut';
  return 'one_in_a_krillion';
}

function formatSharePercent(pct: number, tier: ValidTierId): string {
  if (!Number.isFinite(pct) || pct <= 0) return TIER_PERCENT_RANGES[tier];
  const clamped = Math.max(0.01, Math.min(85, pct));
  if (clamped < 0.1) return `${clamped.toFixed(2)}%`;
  if (clamped < 2) return `${clamped.toFixed(1)}%`;
  return `${Math.round(clamped)}%`;
}

/**
 * Reconciles the AI's declared tier, rank bucket, and numeric pick-rate percentage
 * so rankings are quantitatively consistent, accurate, and generously calibrated.
 */
function reconcileRankedTier(parsed: {
  tier?: unknown;
  estimatedRankBucket?: unknown;
  estimatedSharePct?: unknown;
  estimatedPercent?: unknown;
}): { tier: ValidTierId; estimatedPercent: string } {
  const rawTier =
    typeof parsed.tier === 'string' && VALID_AI_TIERS.has(parsed.tier as ValidTierId)
      ? (parsed.tier as ValidTierId)
      : null;

  const bucketTier =
    typeof parsed.estimatedRankBucket === 'string'
      ? BUCKET_TO_TIER[parsed.estimatedRankBucket] ?? null
      : null;

  let pctNum = typeof parsed.estimatedSharePct === 'number' ? parsed.estimatedSharePct : NaN;
  if (!Number.isFinite(pctNum) && typeof parsed.estimatedPercent === 'string') {
    const match = parsed.estimatedPercent.match(/([0-9]+(?:\.[0-9]+)?)/);
    if (match) pctNum = parseFloat(match[1]);
  }

  // Respect explicit "too_clever" ONLY if both tier & bucket agree it's a true cliché trap
  if (rawTier === 'too_clever' && bucketTier === 'too_clever') {
    return {
      tier: 'too_clever',
      estimatedPercent: formatSharePercent(Number.isFinite(pctNum) ? pctNum : 12, 'too_clever'),
    };
  }

  const pctTier = Number.isFinite(pctNum) && pctNum > 0 ? sharePctToTier(pctNum) : null;
  const signals = [rawTier, bucketTier, pctTier].filter((t): t is ValidTierId => t !== null);

  if (signals.length === 0) {
    return { tier: 'rare', estimatedPercent: TIER_PERCENT_RANGES.rare };
  }

  // Prevent lone false "too_clever" from punishing a genuinely good answer
  const nonTrapSignals = signals.filter((s) => s !== 'too_clever');
  const effective = nonTrapSignals.length > 0 ? nonTrapSignals : signals;

  // Sort by rarity rank; pick median/generous upper-middle so a single noisy field cannot mis-rank
  effective.sort((a, b) => TIER_RANK_VALUE[a] - TIER_RANK_VALUE[b]);
  const chosen = effective[Math.floor(effective.length / 2)];

  // Ensure displayed % aligns with the final reconciled tier
  let alignedPct = pctNum;
  if (!Number.isFinite(alignedPct) || sharePctToTier(alignedPct) !== chosen) {
    return { tier: chosen, estimatedPercent: TIER_PERCENT_RANGES[chosen] };
  }

  return {
    tier: chosen,
    estimatedPercent: formatSharePercent(alignedPct, chosen),
  };
}

async function judgeWithGemini(
  promptText: string,
  promptHint: string | undefined,
  rawAnswer: string,
  anchors?: JudgeAnchors
): Promise<JudgeResult> {
  if (!getApiKey()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const anchorBlock = buildAnchorSnippet(anchors);

  const fullPrompt = `You are the official calibration judge for Krillion (krillion.io), a reverse-popularity trivia game.
Players have 25 seconds to name the RAREST factually valid real-world answer to an open-ended prompt.

STEP 1 — STRICT FACTUAL VALIDITY:
- Check if the player's answer genuinely and factually satisfies EVERY constraint of the prompt.
- Examples of INVALID: "Strawberry" for "a fruit that grows on a tree" (grows on low plants, not trees), "Brazil" for "a landlocked country", "Whale" for "a fish", vague evasions ("a big one", "stuff", "thing"), made-up/fictional items unless the prompt asks for fiction/mythology.
- Forgive minor spelling typos, missing accents, capitalization, or singular/plural differences when the real-world answer is unambiguous. Always normalize "canonicalName" cleanly.

STEP 2 — HUMAN RECALL POPULARITY ESTIMATION:
Imagine 1,000 English-speaking trivia players answering this exact prompt under a 25-second timer.
Estimate what percentage of them would type THIS specific answer, and assign its rank bucket + tier:
- "top3" / "plankton" (10 pts, >=16%): ONLY the #1–#3 absolute first words most humans blurt out immediately (e.g., Apple, Camera, Chrome, Oxygen, France, Dog, Piano, Femur).
- "cliche_trap" / "too_clever" (15 pts, ~10–18%): ONLY a famously overused internet "trying-to-be-clever" trap that tons of trivia gamers jump to (e.g., Platypus for venomous animal, Tomato for fruit, Liechtenstein/Vatican City for European country, Narwhal, Axolotl, Stapes). Use SPARINGLY — never punish genuine obscure picks!
- "rank4_12" / "schooler" (30 pts, 4%–15.9%): Familiar everyday picks right behind the top 3 (e.g., Telescope, Firefox, Silver, Whisk, Peach, Portugal, Harp).
- "rank13_40" / "rare" (60 pts, 0.7%–3.9%): Solid uncommon, specific, regional, or creative answers outside the top dozen (e.g., Periscope, Opera, Argon, Mandoline, Rambutan, Croatia, Oboe, Borscht).
- "rank41_120" / "deep_cut" (85 pts, 0.12%–0.69%): Sharp, niche, historical, technical, or international knowledge that very few people recall in 25 seconds (e.g., Sextant, Osmium, Furlong, Cherimoya, Moldova, Hurdy-gurdy, Yurchenko, Otoscope).
- "rank120_plus" / "one_in_a_krillion" (100 pts, <0.12%): Extraordinary specialist, archaic, regional, or deep-tail gems practically nobody else would think of under pressure (e.g., Phoropter, Salak, Koror, Stax, Shakudo, Plan 9, Tkemali, Mohinga, Skijoring, Al-Jazari, Scorzonera).

TIE-BREAKER: Be accurate to real human trivia recall, and whenever an answer is genuinely borderline between two adjacent tiers, favor the rarer (higher-scoring) tier!

${anchorBlock}

Prompt: "${promptText}"${promptHint ? ` (Clarification: ${promptHint})` : ''}
Player's answer: "${rawAnswer.trim()}"

Respond with ONLY a raw JSON object (no markdown, no extra text) using this exact shape:
{"valid": boolean, "canonicalName": string, "estimatedRankBucket": "top3"|"cliche_trap"|"rank4_12"|"rank13_40"|"rank41_120"|"rank120_plus", "estimatedSharePct": number, "tier": "plankton"|"too_clever"|"schooler"|"rare"|"deep_cut"|"one_in_a_krillion", "reason": string}
Keep "reason" crisp, witty, specific to the answer, and under 16 words.`;

  const rawText = await generateTextWithRetry(fullPrompt, {
    temperature: 0.1,
    responseSchema: JUDGE_RESPONSE_SCHEMA,
  });
  const text = extractJsonObject(rawText);
  const parsed = JSON.parse(text) as {
    valid: boolean;
    canonicalName: string;
    estimatedRankBucket?: string;
    estimatedSharePct?: number;
    tier: string;
    estimatedPercent?: string;
    reason: string;
  };

  if (!parsed.valid) {
    return {
      valid: false,
      canonicalName: parsed.canonicalName || rawAnswer.trim(),
      tier: 'missed',
      points: 0,
      meters: 0,
      estimatedPercent: '0%',
      reason: parsed.reason || "Doesn't quite fit the prompt — try another answer.",
      source: 'ai',
    };
  }

  const reconciled = reconcileRankedTier(parsed);
  const def = TIERS[reconciled.tier];

  return {
    valid: true,
    canonicalName: parsed.canonicalName || titleCase(rawAnswer.trim()),
    tier: reconciled.tier,
    points: def.points,
    meters: def.meters,
    estimatedPercent: reconciled.estimatedPercent,
    reason: parsed.reason || TIER_BANK_REASONS[reconciled.tier],
    source: 'ai',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/judge', async (req, res) => {
    try {
      const { promptId, promptText, promptHint, answer, samplePlankton, sampleKrillion } = (req.body ?? {}) as {
        promptId?: unknown;
        promptText?: unknown;
        promptHint?: unknown;
        answer?: unknown;
        samplePlankton?: unknown;
        sampleKrillion?: unknown;
      };

      if (typeof promptText !== 'string' || typeof answer !== 'string') {
        res.status(400).json({ error: 'Missing prompt or answer.' });
        return;
      }

      const cleanPromptText = promptText.trim();
      const cleanPromptHint =
        typeof promptHint === 'string' ? promptHint.trim().slice(0, 240) : undefined;
      const cleanPromptId =
        typeof promptId === 'string' ? promptId.trim().slice(0, 80) : undefined;
      const cleanSamplePlankton =
        typeof samplePlankton === 'string' ? samplePlankton.trim().slice(0, 80) : undefined;
      const cleanSampleKrillion =
        typeof sampleKrillion === 'string' ? sampleKrillion.trim().slice(0, 80) : undefined;
      const trimmed = answer.trim();

      if (cleanPromptText.length === 0 || cleanPromptText.length > 240) {
        res.status(400).json({ error: 'Invalid prompt text.' });
        return;
      }
      if (trimmed.length === 0) {
        res.status(400).json({ error: 'Type an answer before diving.' });
        return;
      }
      if (trimmed.length > 80) {
        res.status(400).json({ error: 'Keep your answer short and specific.' });
        return;
      }

      // 1. Check curated bank first for instant 0ms calibrated validation
      if (cleanPromptId) {
        const bankHit = lookupInCuratedBank(cleanPromptId, trimmed);
        if (bankHit) {
          res.json(bankHit);
          return;
        }
      }

      // 2. Check server cache so repeated edge-case answers get identical scores
      const cacheKey = `${cleanPromptId ?? cleanPromptText}::${stripLeadingArticle(normalizeAnswer(trimmed))}`;
      const cached = judgeCache.get(cacheKey);
      if (cached) {
        res.json({ ...cached, source: 'cache' });
        return;
      }

      // 3. Evaluate via calibrated Gemini / Gemma AI Judge with prompt-specific anchors
      const aiResult = await judgeWithGemini(cleanPromptText, cleanPromptHint, trimmed, {
        promptId: cleanPromptId,
        samplePlankton: cleanSamplePlankton,
        sampleKrillion: cleanSampleKrillion,
      });
      setCacheBounded(cacheKey, aiResult);
      res.json(aiResult);
    } catch (err) {
      console.error('[Krillion Judge Error]', err);
      const status = (err as { status?: number })?.status;
      const message =
        err instanceof Error ? err.message : 'Unable to evaluate your answer right now.';
      let userError = 'Judge connection hiccup — try submitting again!';
      if (
        status === 401 ||
        status === 403 ||
        message.includes('API_KEY') ||
        message.includes('GEMINI_API_KEY') ||
        message.includes('PERMISSION_DENIED')
      ) {
        userError = 'AI Judge unavailable: check GEMINI_API_KEY in your server environment variables.';
      } else if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        userError = 'AI Judge rate limit reached — wait a moment and try again.';
      } else if (status === 503 || message.includes('UNAVAILABLE')) {
        userError = 'AI Judge is experiencing high demand — hit Dive to try again!';
      } else if (status === 404 || message.includes('NOT_FOUND')) {
        userError = `Model "${JUDGE_MODEL}" is not available on this API endpoint.`;
      }
      res.status(status && status >= 400 && status < 600 ? status : 502).json({
        error: userError,
      });
    }
  });

  app.post('/api/endless-prompt', async (req, res) => {
    try {
      const { excludeTexts = [], recentPrompts = [] } = (req.body ?? {}) as {
        excludeTexts?: unknown;
        recentPrompts?: unknown;
      };
      const sanitizeList = (arr: unknown): string[] =>
        Array.isArray(arr)
          ? arr
              .filter((item): item is string => typeof item === 'string')
              .map((s) => s.trim().slice(0, 120))
              .filter(Boolean)
          : [];
      const excluded = [...sanitizeList(excludeTexts), ...sanitizeList(recentPrompts)];
      const generated = await generateMatchPromptWithFallback(excluded);
      const bankMatch = generated.source === 'bank' ? findPromptById(generated.id) : undefined;
      if (bankMatch) {
        res.json(bankMatch);
        return;
      }
      res.json({
        id: generated.id,
        text: generated.text,
        category: 'culture_everyday',
        hint: generated.hint,
        samplePlankton: generated.samplePlankton,
        sampleKrillion: generated.sampleKrillion,
        knownAnswers: {
          plankton: [],
          too_clever: [],
          schooler: [],
          rare: [],
          deep_cut: [],
          one_in_a_krillion: [],
        },
      });
    } catch (err) {
      console.error('[Endless Prompt Error]', err);
      const fallback = getRandomFallbackPrompt();
      res.json(fallback);
    }
  });

  const httpServer = http.createServer(app);

  // ==================== SOCKET.IO 1v1 VERSUS ENGINE ====================
  const io = new SocketIOServer(httpServer, {
    path: '/socket.io',
    pingTimeout: 30_000,
    pingInterval: 15_000,
    cors: {
      origin: true,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  const VALID_SKINS = new Set<KrillSkinId>([
    'classic_coral',
    'biolum_cyan',
    'golden_shrimp',
    'royal_violet',
    'ghost_albino',
  ]);
  const VALID_BUDDIES = new Set<DiveBuddyId>([
    'krill',
    'pufferfish',
    'moon_jelly',
    'giant_squid',
    'dumbo_octopus',
    'anglerfish',
    'coelacanth',
    'leviathan',
  ]);
  const ROOM_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const MAX_VERSUS_ROOMS = 250;
  const VERSUS_ROUND_MS = 25_000;
  const VERSUS_REVEAL_AUTO_MS = 9_000;
  const VERSUS_ENDLESS_REVEAL_MS = 14_000;
  const DISCONNECT_GRACE_MS = 60_000;

  interface InternalPlayer {
    socketId: string;
    clientId: string;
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
    disconnectTimer?: ReturnType<typeof setTimeout>;
  }

  interface InternalRoom {
    roomCode: string;
    phase: VersusPhase;
    totalRounds: VersusFormat;
    roundNumber: number;
    currentPrompt: VersusPromptPayload | null;
    roundEndsAt: number | null;
    revealAutoAdvanceAt: number | null;
    players: Map<string, InternalPlayer>;
    pendingSubmissions: Map<string, VersusRoundPlayerResult>;
    submittingSockets: Set<string>;
    usedPromptTexts: string[];
    prefetchedPrompt: Promise<VersusPromptPayload> | null;
    lastRound: VersusRoundRecord | null;
    history: VersusRoundRecord[];
    winnerSocketId: string | 'tie' | null;
    opponentLeft: boolean;
    notice?: string;
    roundTimer?: ReturnType<typeof setTimeout>;
    revealTimer?: ReturnType<typeof setTimeout>;
    lastActivityAt: number;
  }

  interface QueuedDiver {
    socketId: string;
    clientId: string;
    name: string;
    skin: KrillSkinId;
    buddy: DiveBuddyId;
    queuedAt: number;
  }

  const versusRooms = new Map<string, InternalRoom>();
  const socketToRoom = new Map<string, string>();
  const quickMatchQueue: QueuedDiver[] = [];

  function sanitizeName(raw: unknown): string {
    if (typeof raw !== 'string') return 'Deep Diver';
    const cleaned = raw.replace(/[^\w\s-]/g, '').trim().slice(0, 18);
    return cleaned.length > 0 ? cleaned : 'Deep Diver';
  }

  function sanitizeClientId(raw: unknown, fallbackSocketId: string): string {
    if (typeof raw === 'string') {
      const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
      if (cleaned.length >= 6) return cleaned;
    }
    return `sock_${fallbackSocketId}`;
  }

  function sanitizeSkin(raw: unknown): KrillSkinId {
    return typeof raw === 'string' && VALID_SKINS.has(raw as KrillSkinId)
      ? (raw as KrillSkinId)
      : 'classic_coral';
  }

  function sanitizeBuddy(raw: unknown): DiveBuddyId {
    return typeof raw === 'string' && VALID_BUDDIES.has(raw as DiveBuddyId)
      ? (raw as DiveBuddyId)
      : 'krill';
  }

  function sanitizeFormat(raw: unknown): VersusFormat {
    if (raw === 5 || raw === 7 || raw === 0) return raw;
    return 5;
  }

  function sanitizeRoomCode(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    const urlMatch = trimmed.match(/[?&]room=([A-Za-z0-9]{4,8})/i);
    if (urlMatch) {
      return urlMatch[1].toUpperCase();
    }
    return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  function generateRoomCode(): string {
    for (let attempt = 0; attempt < 20; attempt++) {
      const bytes = crypto.randomBytes(5);
      let code = '';
      for (let i = 0; i < 5; i++) {
        code += ROOM_CHARSET[bytes[i] % ROOM_CHARSET.length];
      }
      if (!versusRooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  }

  function clearPlayerDisconnectTimer(player: InternalPlayer): void {
    if (player.disconnectTimer) {
      clearTimeout(player.disconnectTimer);
      player.disconnectTimer = undefined;
    }
  }

  function clearRoomTimers(room: InternalRoom): void {
    if (room.roundTimer) {
      clearTimeout(room.roundTimer);
      room.roundTimer = undefined;
    }
    if (room.revealTimer) {
      clearTimeout(room.revealTimer);
      room.revealTimer = undefined;
    }
  }

  function clearAllRoomAndPlayerTimers(room: InternalRoom): void {
    clearRoomTimers(room);
    for (const p of room.players.values()) {
      clearPlayerDisconnectTimer(p);
    }
  }

  function serializeRoom(room: InternalRoom): VersusRoomState {
    const players: VersusPlayerPublic[] = Array.from(room.players.values()).map((p) => ({
      socketId: p.socketId,
      name: p.name,
      skin: p.skin,
      buddy: p.buddy,
      score: p.score,
      depth: p.depth,
      lockedIn: p.lockedIn,
      readyForNext: p.readyForNext,
      wantsRematch: p.wantsRematch,
      connected: p.connected,
      isHost: p.isHost,
    }));

    return {
      roomCode: room.roomCode,
      phase: room.phase,
      totalRounds: room.totalRounds,
      roundNumber: room.roundNumber,
      currentPrompt: room.currentPrompt,
      roundEndsAt: room.roundEndsAt,
      revealAutoAdvanceAt: room.revealAutoAdvanceAt,
      players,
      lastRound: room.lastRound,
      history: room.history,
      winnerSocketId: room.winnerSocketId,
      opponentLeft: room.opponentLeft,
      notice: room.notice,
    };
  }

  function broadcastRoomState(room: InternalRoom): void {
    room.lastActivityAt = Date.now();
    io.to(room.roomCode).emit('versus:state', serializeRoom(room));
  }

  function migrateRoundRecordSocketId(
    record: VersusRoundRecord,
    oldSocketId: string,
    newSocketId: string
  ): void {
    if (record.results[oldSocketId]) {
      record.results[newSocketId] = {
        ...record.results[oldSocketId],
        socketId: newSocketId,
      };
      delete record.results[oldSocketId];
    }
    if (record.winnerSocketId === oldSocketId) {
      record.winnerSocketId = newSocketId;
    }
  }

  function reattachPlayerToRoom(
    room: InternalRoom,
    player: InternalPlayer,
    newSocket: Socket
  ): void {
    clearPlayerDisconnectTimer(player);
    const oldSocketId = player.socketId;

    if (oldSocketId !== newSocket.id) {
      socketToRoom.delete(oldSocketId);
      io.sockets.sockets.get(oldSocketId)?.leave(room.roomCode);

      room.players.delete(oldSocketId);
      player.socketId = newSocket.id;
      room.players.set(newSocket.id, player);

      if (room.submittingSockets.has(oldSocketId)) {
        room.submittingSockets.delete(oldSocketId);
      }

      const pending = room.pendingSubmissions.get(oldSocketId);
      if (pending) {
        room.pendingSubmissions.delete(oldSocketId);
        room.pendingSubmissions.set(newSocket.id, {
          ...pending,
          socketId: newSocket.id,
        });
      }

      if (room.lastRound) {
        migrateRoundRecordSocketId(room.lastRound, oldSocketId, newSocket.id);
      }
      for (const rec of room.history) {
        if (rec !== room.lastRound) {
          migrateRoundRecordSocketId(rec, oldSocketId, newSocket.id);
        }
      }
      if (room.winnerSocketId === oldSocketId) {
        room.winnerSocketId = newSocket.id;
      }
    }

    player.connected = true;
    socketToRoom.set(newSocket.id, room.roomCode);
    newSocket.join(room.roomCode);

    if (room.notice && room.notice.includes('lost signal')) {
      room.notice = undefined;
    }

    broadcastRoomState(room);
  }

  function computeMatchWinner(room: InternalRoom): string | 'tie' | null {
    const list = Array.from(room.players.values());
    if (list.length < 2) {
      return list[0]?.socketId ?? null;
    }
    const [a, b] = list;
    if (a.score > b.score) return a.socketId;
    if (b.score > a.score) return b.socketId;
    if (a.depth > b.depth) return a.socketId;
    if (b.depth > a.depth) return b.socketId;
    return 'tie';
  }

  async function evaluateVersusAnswer(
    prompt: VersusPromptPayload,
    rawAnswer: string
  ): Promise<JudgeResult> {
    const trimmed = rawAnswer.trim();

    if (prompt.source === 'bank') {
      const bankHit = lookupInCuratedBank(prompt.id, trimmed);
      if (bankHit) return bankHit;
    }

    const cacheKey = `${prompt.id}::${stripLeadingArticle(normalizeAnswer(trimmed))}`;
    const cached = judgeCache.get(cacheKey);
    if (cached) {
      return { ...cached, source: 'cache' };
    }

    const aiResult = await judgeWithGemini(prompt.text, prompt.hint, trimmed, {
      promptId: prompt.source === 'bank' ? prompt.id : undefined,
      samplePlankton: prompt.samplePlankton,
      sampleKrillion: prompt.sampleKrillion,
    });
    setCacheBounded(cacheKey, aiResult);
    return aiResult;
  }

  async function launchNextRound(room: InternalRoom): Promise<void> {
    if (!versusRooms.has(room.roomCode)) return;
    if (room.opponentLeft || room.players.size < 2) {
      finishMatch(room);
      return;
    }

    clearRoomTimers(room);
    room.phase = 'GENERATING';
    room.roundNumber += 1;
    room.roundEndsAt = null;
    room.revealAutoAdvanceAt = null;
    room.pendingSubmissions.clear();
    room.submittingSockets.clear();
    room.notice = undefined;

    for (const p of room.players.values()) {
      p.lockedIn = false;
      p.readyForNext = false;
    }
    broadcastRoomState(room);

    const promptPromise =
      room.prefetchedPrompt ?? generateMatchPromptWithFallback(room.usedPromptTexts);
    room.prefetchedPrompt = null;

    const prompt = await promptPromise;

    // Room could have closed or opponent could have left during async AI prompt generation
    if (!versusRooms.has(room.roomCode) || room.opponentLeft || room.players.size < 2) {
      return;
    }

    room.currentPrompt = prompt;
    room.usedPromptTexts.push(prompt.text);
    room.phase = 'PLAYING';
    room.roundEndsAt = Date.now() + VERSUS_ROUND_MS;
    broadcastRoomState(room);

    // Pre-generate the NEXT round's prompt in the background if another round is possible
    const hasMoreRounds = room.totalRounds === 0 || room.roundNumber < room.totalRounds;
    if (hasMoreRounds) {
      const excludeForNext = [...room.usedPromptTexts];
      room.prefetchedPrompt = generateMatchPromptWithFallback(excludeForNext).catch(() =>
        curatedToVersusPrompt(getRandomFallbackPrompt(excludeForNext))
      );
    }

    const activeRound = room.roundNumber;
    room.roundTimer = setTimeout(() => {
      if (room.phase === 'PLAYING' && room.roundNumber === activeRound) {
        resolveCurrentRound(room);
      }
    }, VERSUS_ROUND_MS + 200);
  }

  function finishMatch(room: InternalRoom): void {
    clearRoomTimers(room);
    room.phase = 'MATCH_OVER';
    room.roundEndsAt = null;
    room.revealAutoAdvanceAt = null;
    room.winnerSocketId = computeMatchWinner(room);
    for (const p of room.players.values()) {
      p.wantsRematch = false;
      p.readyForNext = false;
    }
    broadcastRoomState(room);
  }

  function resolveCurrentRound(room: InternalRoom): void {
    if (room.phase !== 'PLAYING' || !room.currentPrompt) return;
    clearRoomTimers(room);

    const results: Record<string, VersusRoundPlayerResult> = {};
    const playerList = Array.from(room.players.values());

    for (const player of playerList) {
      const submitted = room.pendingSubmissions.get(player.socketId);
      if (submitted) {
        results[player.socketId] = submitted;
        player.score += submitted.points;
        player.depth += submitted.meters;
      } else {
        results[player.socketId] = {
          socketId: player.socketId,
          name: player.name,
          answer: '',
          canonicalName: 'No Answer',
          tier: 'missed',
          points: 0,
          meters: 0,
          estimatedPercent: '0%',
          reason: 'Out of oxygen before locking in!',
        };
      }
      player.readyForNext = false;
    }

    let roundWinner: string | 'tie' | null = null;
    let sameAnswerClash = false;

    if (playerList.length === 2) {
      const [pA, pB] = playerList;
      const rA = results[pA.socketId];
      const rB = results[pB.socketId];

      if (rA.points > rB.points) roundWinner = pA.socketId;
      else if (rB.points > rA.points) roundWinner = pB.socketId;
      else roundWinner = 'tie';

      if (rA.tier !== 'missed' && rB.tier !== 'missed') {
        const normA = stripLeadingArticle(normalizeAnswer(rA.canonicalName || rA.answer));
        const normB = stripLeadingArticle(normalizeAnswer(rB.canonicalName || rB.answer));
        if (normA.length > 0 && normA === normB) {
          sameAnswerClash = true;
        }
      }
    }

    const record: VersusRoundRecord = {
      roundNumber: room.roundNumber,
      prompt: room.currentPrompt,
      results,
      winnerSocketId: roundWinner,
      sameAnswerClash,
    };

    room.lastRound = record;
    room.history.push(record);
    room.phase = 'ROUND_REVEAL';
    room.roundEndsAt = null;

    const autoMs = room.totalRounds === 0 ? VERSUS_ENDLESS_REVEAL_MS : VERSUS_REVEAL_AUTO_MS;
    room.revealAutoAdvanceAt = Date.now() + autoMs;
    broadcastRoomState(room);

    const revealedRound = room.roundNumber;
    room.revealTimer = setTimeout(() => {
      if (room.phase === 'ROUND_REVEAL' && room.roundNumber === revealedRound) {
        advanceAfterReveal(room);
      }
    }, autoMs + 150);
  }

  function advanceAfterReveal(room: InternalRoom): void {
    if (room.phase !== 'ROUND_REVEAL') return;
    clearRoomTimers(room);
    if (room.totalRounds > 0 && room.roundNumber >= room.totalRounds) {
      finishMatch(room);
    } else {
      void launchNextRound(room);
    }
  }

  function removeFromQueue(socketId: string): void {
    const idx = quickMatchQueue.findIndex((q) => q.socketId === socketId);
    if (idx !== -1) {
      quickMatchQueue.splice(idx, 1);
    }
  }

  function evictPlayerFromRoom(code: string, targetSocketId: string): void {
    socketToRoom.delete(targetSocketId);
    io.sockets.sockets.get(targetSocketId)?.leave(code);

    const room = versusRooms.get(code);
    if (!room) return;

    const leaving = room.players.get(targetSocketId);
    if (!leaving) return;

    clearPlayerDisconnectTimer(leaving);
    room.players.delete(targetSocketId);
    room.submittingSockets.delete(targetSocketId);

    if (room.players.size === 0) {
      clearAllRoomAndPlayerTimers(room);
      versusRooms.delete(code);
      return;
    }

    const [remaining] = Array.from(room.players.values());
    if (remaining) {
      remaining.isHost = true;
    }

    if (room.phase === 'LOBBY') {
      room.notice = `${leaving.name} left the lobby.`;
      broadcastRoomState(room);
    } else {
      clearRoomTimers(room);
      room.opponentLeft = true;
      room.phase = 'MATCH_OVER';
      room.roundEndsAt = null;
      room.revealAutoAdvanceAt = null;
      room.winnerSocketId = remaining?.socketId ?? null;
      room.notice = `${leaving.name} surfaced early — you win by default!`;
      broadcastRoomState(room);
    }
  }

  function removePlayerFromCurrentRoom(socket: Socket): void {
    removeFromQueue(socket.id);
    const code = socketToRoom.get(socket.id);
    if (!code) return;
    evictPlayerFromRoom(code, socket.id);
  }

  // Sweep abandoned rooms every 60s
  const roomSweepInterval = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of versusRooms.entries()) {
      if (room.players.size === 0 || now - room.lastActivityAt > 30 * 60_000) {
        clearAllRoomAndPlayerTimers(room);
        versusRooms.delete(code);
      }
    }
  }, 60_000);
  roomSweepInterval.unref();

  io.on('connection', (socket) => {
    socket.on(
      'versus:create',
      (
        payload: {
          name?: unknown;
          skin?: unknown;
          buddy?: unknown;
          totalRounds?: unknown;
          clientId?: unknown;
        } = {},
        ack?: (res: { ok: boolean; roomCode?: string; error?: string }) => void
      ) => {
        removePlayerFromCurrentRoom(socket);
        if (versusRooms.size >= MAX_VERSUS_ROOMS) {
          ack?.({ ok: false, error: 'All duel trenches are currently full. Try again shortly.' });
          return;
        }

        const roomCode = generateRoomCode();
        const clientId = sanitizeClientId(payload.clientId, socket.id);
        const player: InternalPlayer = {
          socketId: socket.id,
          clientId,
          name: sanitizeName(payload.name),
          skin: sanitizeSkin(payload.skin),
          buddy: sanitizeBuddy(payload.buddy),
          score: 0,
          depth: 0,
          lockedIn: false,
          readyForNext: false,
          wantsRematch: false,
          connected: true,
          isHost: true,
        };

        const room: InternalRoom = {
          roomCode,
          phase: 'LOBBY',
          totalRounds: sanitizeFormat(payload.totalRounds),
          roundNumber: 0,
          currentPrompt: null,
          roundEndsAt: null,
          revealAutoAdvanceAt: null,
          players: new Map([[socket.id, player]]),
          pendingSubmissions: new Map(),
          submittingSockets: new Set(),
          usedPromptTexts: [],
          prefetchedPrompt: null,
          lastRound: null,
          history: [],
          winnerSocketId: null,
          opponentLeft: false,
          lastActivityAt: Date.now(),
        };

        versusRooms.set(roomCode, room);
        socketToRoom.set(socket.id, roomCode);
        socket.join(roomCode);

        ack?.({ ok: true, roomCode });
        broadcastRoomState(room);
      }
    );

    socket.on(
      'versus:join',
      (
        payload: {
          roomCode?: unknown;
          name?: unknown;
          skin?: unknown;
          buddy?: unknown;
          clientId?: unknown;
        } = {},
        ack?: (res: { ok: boolean; roomCode?: string; error?: string }) => void
      ) => {
        const code = sanitizeRoomCode(payload.roomCode);
        if (code.length < 4) {
          ack?.({ ok: false, error: 'Enter a valid 5-character room code.' });
          return;
        }

        const room = versusRooms.get(code);
        if (!room) {
          ack?.({
            ok: false,
            error: `Room "${code}" was not found. Ask your friend to double-check the code or create a fresh room.`,
          });
          return;
        }

        const clientId = sanitizeClientId(payload.clientId, socket.id);

        // If this same diver is already in this room (e.g. reconnecting or re-clicking invite link), reattach cleanly
        const existingInRoom = Array.from(room.players.values()).find(
          (p) => p.clientId === clientId
        );
        if (existingInRoom) {
          if (socketToRoom.get(socket.id) && socketToRoom.get(socket.id) !== code) {
            removePlayerFromCurrentRoom(socket);
          }
          if (room.phase === 'LOBBY') {
            existingInRoom.name = sanitizeName(payload.name);
            existingInRoom.skin = sanitizeSkin(payload.skin);
            existingInRoom.buddy = sanitizeBuddy(payload.buddy);
          }
          reattachPlayerToRoom(room, existingInRoom, socket);
          ack?.({ ok: true, roomCode: code });
          return;
        }

        removePlayerFromCurrentRoom(socket);

        if (room.phase !== 'LOBBY') {
          ack?.({ ok: false, error: 'That duel is already underway!' });
          return;
        }
        if (room.players.size >= 2) {
          ack?.({ ok: false, error: 'That room already has 2 divers.' });
          return;
        }

        const player: InternalPlayer = {
          socketId: socket.id,
          clientId,
          name: sanitizeName(payload.name),
          skin: sanitizeSkin(payload.skin),
          buddy: sanitizeBuddy(payload.buddy),
          score: 0,
          depth: 0,
          lockedIn: false,
          readyForNext: false,
          wantsRematch: false,
          connected: true,
          isHost: false,
        };

        room.players.set(socket.id, player);
        room.opponentLeft = false;
        room.notice = undefined;
        socketToRoom.set(socket.id, code);
        socket.join(code);

        ack?.({ ok: true, roomCode: code });
        broadcastRoomState(room);
      }
    );

    socket.on(
      'versus:rejoin',
      (
        payload: { roomCode?: unknown; clientId?: unknown } = {},
        ack?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const code = sanitizeRoomCode(payload.roomCode);
        const clientId = sanitizeClientId(payload.clientId, socket.id);
        const room = versusRooms.get(code);
        if (!room) {
          ack?.({ ok: false, error: 'That room has closed.' });
          return;
        }
        const existing = Array.from(room.players.values()).find((p) => p.clientId === clientId);
        if (!existing) {
          ack?.({ ok: false, error: 'Session not found in that room.' });
          return;
        }
        if (socketToRoom.get(socket.id) && socketToRoom.get(socket.id) !== code) {
          removePlayerFromCurrentRoom(socket);
        }
        reattachPlayerToRoom(room, existing, socket);
        ack?.({ ok: true });
      }
    );

    socket.on(
      'versus:quickmatch',
      (payload: { name?: unknown; skin?: unknown; buddy?: unknown; clientId?: unknown } = {}) => {
        removePlayerFromCurrentRoom(socket);

        const clientId = sanitizeClientId(payload.clientId, socket.id);
        const diver: QueuedDiver = {
          socketId: socket.id,
          clientId,
          name: sanitizeName(payload.name),
          skin: sanitizeSkin(payload.skin),
          buddy: sanitizeBuddy(payload.buddy),
          queuedAt: Date.now(),
        };

        // Prune disconnected sockets from queue
        while (quickMatchQueue.length > 0) {
          const opponent = quickMatchQueue.shift()!;
          const opponentSocket = io.sockets.sockets.get(opponent.socketId);
          if (
            !opponentSocket ||
            !opponentSocket.connected ||
            opponent.socketId === socket.id ||
            opponent.clientId === clientId
          ) {
            continue;
          }

          // Match found! Create room and launch immediately
          const roomCode = generateRoomCode();
          const p1: InternalPlayer = {
            socketId: opponent.socketId,
            clientId: opponent.clientId,
            name: opponent.name,
            skin: opponent.skin,
            buddy: opponent.buddy,
            score: 0,
            depth: 0,
            lockedIn: false,
            readyForNext: false,
            wantsRematch: false,
            connected: true,
            isHost: true,
          };
          const p2: InternalPlayer = {
            socketId: diver.socketId,
            clientId: diver.clientId,
            name: diver.name,
            skin: diver.skin,
            buddy: diver.buddy,
            score: 0,
            depth: 0,
            lockedIn: false,
            readyForNext: false,
            wantsRematch: false,
            connected: true,
            isHost: false,
          };

          const room: InternalRoom = {
            roomCode,
            phase: 'LOBBY',
            totalRounds: 5,
            roundNumber: 0,
            currentPrompt: null,
            roundEndsAt: null,
            revealAutoAdvanceAt: null,
            players: new Map([
              [p1.socketId, p1],
              [p2.socketId, p2],
            ]),
            pendingSubmissions: new Map(),
            submittingSockets: new Set(),
            usedPromptTexts: [],
            prefetchedPrompt: null,
            lastRound: null,
            history: [],
            winnerSocketId: null,
            opponentLeft: false,
            lastActivityAt: Date.now(),
          };

          versusRooms.set(roomCode, room);
          socketToRoom.set(p1.socketId, roomCode);
          socketToRoom.set(p2.socketId, roomCode);
          opponentSocket.join(roomCode);
          socket.join(roomCode);

          void launchNextRound(room);
          return;
        }

        quickMatchQueue.push(diver);
        socket.emit('versus:queued', { waitingCount: quickMatchQueue.length });
      }
    );

    socket.on('versus:cancel_queue', () => {
      removeFromQueue(socket.id);
      socket.emit('versus:queue_cancelled');
    });

    socket.on('versus:set_format', (payload: { totalRounds?: unknown } = {}) => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.phase !== 'LOBBY') return;
      const player = room.players.get(socket.id);
      if (!player?.isHost) return;
      room.totalRounds = sanitizeFormat(payload.totalRounds);
      broadcastRoomState(room);
    });

    socket.on('versus:start', () => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.phase !== 'LOBBY') return;
      const player = room.players.get(socket.id);
      if (!player?.isHost) return;
      if (room.players.size < 2) {
        socket.emit('versus:error', { message: 'Wait for a second diver to join first.' });
        return;
      }
      const allConnected = Array.from(room.players.values()).every((p) => p.connected);
      if (!allConnected) {
        socket.emit('versus:error', {
          message: 'Waiting for opponent to finish reconnecting...',
        });
        return;
      }
      void launchNextRound(room);
    });

    socket.on('versus:submit', async (payload: { answer?: unknown } = {}) => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.phase !== 'PLAYING' || !room.currentPrompt) return;

      const player = room.players.get(socket.id);
      if (!player || player.lockedIn || room.submittingSockets.has(socket.id)) return;

      const rawAnswer = typeof payload.answer === 'string' ? payload.answer.trim() : '';
      if (rawAnswer.length === 0) {
        socket.emit('versus:rejected', { reason: 'Type an answer before diving!' });
        return;
      }
      if (rawAnswer.length > 80) {
        socket.emit('versus:rejected', { reason: 'Keep your answer short and specific.' });
        return;
      }

      const activeRound = room.roundNumber;
      const promptSnapshot = room.currentPrompt;
      room.submittingSockets.add(socket.id);
      socket.emit('versus:judging', { answer: rawAnswer });

      try {
        const result = await evaluateVersusAnswer(promptSnapshot, rawAnswer);

        // Ensure round is still active
        if (room.phase !== 'PLAYING' || room.roundNumber !== activeRound) return;

        // Player might have reconnected with a new socketId while AI was judging
        const livePlayer = Array.from(room.players.values()).find(
          (p) => p.clientId === player.clientId
        );
        if (!livePlayer) return;
        const liveSocket = io.sockets.sockets.get(livePlayer.socketId) ?? socket;

        if (!result.valid) {
          liveSocket.emit('versus:rejected', {
            reason: result.reason || "Doesn't fit the prompt — try another!",
          });
          return;
        }

        const entry: VersusRoundPlayerResult = {
          socketId: livePlayer.socketId,
          name: livePlayer.name,
          answer: rawAnswer,
          canonicalName: result.canonicalName,
          tier: result.tier,
          points: result.points,
          meters: result.meters,
          estimatedPercent: result.estimatedPercent,
          reason: result.reason,
        };

        room.pendingSubmissions.set(livePlayer.socketId, entry);
        livePlayer.lockedIn = true;

        liveSocket.emit('versus:locked', {
          answer: rawAnswer,
          canonicalName: result.canonicalName,
        });

        const allLocked = Array.from(room.players.values()).every((p) => p.lockedIn);
        if (allLocked) {
          resolveCurrentRound(room);
        } else {
          broadcastRoomState(room);
        }
      } catch (err) {
        console.error('[Versus Judge Error]', err);
        socket.emit('versus:rejected', {
          reason: 'Judge connection hiccup — hit Drop again!',
        });
      } finally {
        room.submittingSockets.delete(socket.id);
      }
    });

    socket.on('versus:skip', () => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.phase !== 'PLAYING' || !room.currentPrompt) return;

      const player = room.players.get(socket.id);
      if (!player || player.lockedIn || room.submittingSockets.has(socket.id)) return;

      const entry: VersusRoundPlayerResult = {
        socketId: player.socketId,
        name: player.name,
        answer: '',
        canonicalName: 'Skipped',
        tier: 'missed',
        points: 0,
        meters: 0,
        estimatedPercent: '0%',
        reason: 'Skipped this prompt.',
      };

      room.pendingSubmissions.set(player.socketId, entry);
      player.lockedIn = true;

      socket.emit('versus:locked', {
        answer: '',
        canonicalName: 'Skipped',
      });

      const allLocked = Array.from(room.players.values()).every((p) => p.lockedIn);
      if (allLocked) {
        resolveCurrentRound(room);
      } else {
        broadcastRoomState(room);
      }
    });

    socket.on('versus:next_ready', () => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.phase !== 'ROUND_REVEAL') return;
      const player = room.players.get(socket.id);
      if (!player) return;

      player.readyForNext = true;
      const allReady = Array.from(room.players.values()).every((p) => p.readyForNext);
      if (allReady) {
        advanceAfterReveal(room);
      } else {
        broadcastRoomState(room);
      }
    });

    socket.on('versus:end_endless', () => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.totalRounds !== 0 || room.phase !== 'ROUND_REVEAL') return;
      if (room.history.length === 0) return;
      finishMatch(room);
    });

    socket.on('versus:rematch', () => {
      const code = socketToRoom.get(socket.id);
      if (!code) return;
      const room = versusRooms.get(code);
      if (!room || room.phase !== 'MATCH_OVER' || room.opponentLeft || room.players.size < 2) {
        return;
      }
      const player = room.players.get(socket.id);
      if (!player) return;

      player.wantsRematch = !player.wantsRematch;
      const allWant = Array.from(room.players.values()).every((p) => p.wantsRematch);
      if (allWant) {
        room.roundNumber = 0;
        room.currentPrompt = null;
        room.lastRound = null;
        room.history = [];
        room.winnerSocketId = null;
        room.opponentLeft = false;
        room.notice = undefined;
        for (const p of room.players.values()) {
          p.score = 0;
          p.depth = 0;
          p.lockedIn = false;
          p.readyForNext = false;
          p.wantsRematch = false;
        }
        void launchNextRound(room);
      } else {
        broadcastRoomState(room);
      }
    });

    socket.on('versus:leave', () => {
      removePlayerFromCurrentRoom(socket);
    });

    socket.on('disconnect', () => {
      removeFromQueue(socket.id);
      const code = socketToRoom.get(socket.id);
      if (!code) return;

      const room = versusRooms.get(code);
      if (!room) {
        socketToRoom.delete(socket.id);
        return;
      }

      const player = room.players.get(socket.id);
      if (!player) {
        socketToRoom.delete(socket.id);
        return;
      }

      // Keep the room and diver slot alive for 60s so tab/app switching to share a code doesn't destroy the room
      player.connected = false;
      if (room.phase !== 'LOBBY' && room.phase !== 'MATCH_OVER') {
        room.notice = `${player.name} briefly lost signal — waiting for reconnect...`;
      }
      broadcastRoomState(room);

      clearPlayerDisconnectTimer(player);
      const disconnectedSocketId = socket.id;
      const disconnectedClientId = player.clientId;
      player.disconnectTimer = setTimeout(() => {
        const liveRoom = versusRooms.get(code);
        if (!liveRoom) return;
        const livePlayer = Array.from(liveRoom.players.values()).find(
          (p) => p.clientId === disconnectedClientId
        );
        if (!livePlayer || livePlayer.connected || livePlayer.socketId !== disconnectedSocketId) {
          return;
        }
        evictPlayerFromRoom(code, disconnectedSocketId);
      }, DISCONNECT_GRACE_MS);
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Krillion server + Socket.IO listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
