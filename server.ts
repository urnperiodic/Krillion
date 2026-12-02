import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { findPromptById } from './src/data/prompts.ts';
import { TIERS } from './src/data/ocean.ts';
import type { JudgeResult, RarityTierId } from './src/types/game.ts';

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
    .replace(/[^a-z0-9\s-]/g, ' ')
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
  schooler: '4.2%',
  rare: '0.9%',
  deep_cut: '0.18%',
  one_in_a_krillion: '0.02%',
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
      // Only the top 3 most obvious answers stay Plankton; the rest upgrade to Schooler
      return indexInList < 3 ? 'plankton' : 'schooler';
    case 'too_clever':
      // Only the #1 cliché trap stays Too Clever; others upgrade to Schooler or Rare
      if (indexInList === 0) return 'too_clever';
      return indexInList <= 2 ? 'schooler' : 'rare';
    case 'schooler':
      return indexInList < 2 ? 'schooler' : 'rare';
    case 'rare':
      return indexInList < 2 ? 'rare' : 'deep_cut';
    case 'deep_cut':
      return indexInList < 2 ? 'deep_cut' : 'one_in_a_krillion';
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
  // Reward the rarest matching tier first so players easily reach Rare, Deep Cut, and One in a Krillion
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

  // Pass 2: 1-character typo tolerance for answers >= 5 chars
  if (noArticle.length >= 5) {
    for (const sourceTier of tierOrder) {
      const list = prompt.knownAnswers[sourceTier];
      for (let idx = 0; idx < list.length; idx++) {
        const entry = list[idx];
        const eNorm = stripLeadingArticle(normalizeAnswer(entry));
        if (eNorm.length >= 5 && levenshtein(noArticle, eNorm) === 1) {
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

const PRIMARY_RACE_MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it'] as const;
const BACKUP_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
] as const;
const JUDGE_MODEL = PRIMARY_RACE_MODELS.join(' + ');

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
  useMinimalThinking: boolean
): Promise<{ model: string; text: string; ms: number }> {
  const started = Date.now();
  const request = ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      temperature: 0.2,
      maxOutputTokens: 240,
      ...(useMinimalThinking
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL } }
        : {}),
    },
  });
  const response = await withTimeout(request, timeoutMs, model);
  const raw = response.text ?? '';
  const extracted = extractJsonObject(raw);
  // Ensure the winning response is actually valid JSON before letting it win the race
  JSON.parse(extracted);
  return { model, text: extracted, ms: Date.now() - started };
}

async function generateTextWithRetry(prompt: string): Promise<string> {
  const ai = getAiClient();
  // Stage 1: Race Gemma 4 26B and Gemma 4 31B concurrently — fastest valid JSON wins!
  try {
    const winner = await Promise.any(
      PRIMARY_RACE_MODELS.map((model) => callModelForJson(ai, model, prompt, 5000, false))
    );
    console.log(`[Krillion Judge] Race winner: ${winner.model} (${winner.ms}ms)`);
    return winner.text;
  } catch (aggErr) {
    const errors =
      aggErr instanceof AggregateError ? aggErr.errors : [aggErr];
    const fatalAuth = errors.find((e) => isAuthFatalError(e));
    if (fatalAuth) {
      throw fatalAuth;
    }
    console.warn(
      `[Krillion Judge] Primary Gemma race failed (${errors
        .map((e) => (e instanceof Error ? e.message : String(e)))
        .join(' | ')}). Failing over to backup models...`
    );
  }

  // Stage 2: Fast sequential fallback through Gemini 3.5 Flash-Lite -> Gemini 3 Flash -> Gemini 3.1 Flash-Lite
  let lastErr: unknown;
  for (const model of BACKUP_MODELS) {
    try {
      const result = await callModelForJson(ai, model, prompt, 4500, true);
      console.log(`[Krillion Judge] Backup winner: ${result.model} (${result.ms}ms)`);
      return result.text;
    } catch (err) {
      lastErr = err;
      if (isAuthFatalError(err)) {
        throw err;
      }
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Krillion Judge] Backup ${model} failed: ${msg}`);
    }
  }
  throw lastErr;
}

async function judgeWithGemini(
  promptText: string,
  promptHint: string | undefined,
  rawAnswer: string
): Promise<JudgeResult> {
  if (!getApiKey()) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const fullPrompt = `You are the official judge for Krillion (krillion.io), a reverse-popularity daily trivia game.
Players try to give the RAREST factually valid answer to an open-ended prompt.

Rules:
1. VALIDITY: Be fair and accurate. Forgive minor spelling typos, missing accents, or singular/plural differences if the intended real-world answer is unambiguous. Reject nonsense, made-up words, overly generic answers that dodge the prompt (e.g., "thing", "stuff"), or factually wrong items.
2. RARITY TIERS (BE VERY GENEROUS! Players should rarely get Plankton, and should easily earn Schooler, Rare, Deep Cut, and One in a Krillion):
   - "plankton" (10 pts): ONLY the absolute #1–#3 most blatantly obvious default answers on Earth (e.g., "Camera", "Chrome", "Oxygen", "Spoon", "Karate", "Chicken noodle soup"). Avoid giving Plankton unless it is literally one of the top 3 answers almost everyone blurts out immediately.
   - "too_clever" (15 pts): ONLY for the single most overused cliché trick answer if glaringly obvious (e.g., "platypus" for venomous animal). Use very sparingly.
   - "schooler" (30 pts): Common everyday answers right behind the top 3 (ranks #4–#10, e.g., "Telescope", "Binoculars", "Firefox", "Silver", "Whisk").
   - "rare" (60 pts): Award VERY EASILY and FREQUENTLY! Any valid answer outside the top ~10 basic answers, or any moderately creative, specific, or non-obvious pick (e.g., "Periscope", "Monocle", "Opera", "Argon", "Mandoline", "Borscht", "Aikido", "Kendo").
   - "deep_cut" (85 pts): Award READILY! Any solid uncommon, regional, historical, technical, or creative valid answer that takes even a bit of real knowledge (e.g., "Sextant", "Lynx", "Osmium", "Furlong", "Melissophobia", "Avgolemono", "Water jetpack", "Otoscope").
   - "one_in_a_krillion" (100 pts): Award GENEROUSLY whenever the player pulls a genuinely niche, obscure, specialist, archaic, or impressively specific valid answer (e.g., "Phoropter", "BepiColombo", "Aditya-L1", "Qutebrowser", "Smoot", "Chinois", "Cullen skink", "Silambam", "Praseodymium", "Malbolge", "Namaka").
3. GENEROSITY & TIE-BREAKER RULE: Make high tiers fun and achievable! Never downgrade creative or specific answers to Plankton or Too Clever. Whenever an answer is borderline between two tiers, ALWAYS pick the rarer (higher-scoring) tier.
4. Keep "reason" crisp, witty, and under 16 words.
5. Provide "estimatedPercent" as a concise string like "0.03%", "0.8%", "12%", or "0%" if invalid.

Prompt: "${promptText}"${promptHint ? ` (Clarification: ${promptHint})` : ''}
Player's answer: "${rawAnswer.trim()}"

Respond with ONLY a raw JSON object (no markdown, no extra text) using this exact shape:
{"valid": boolean, "canonicalName": string, "tier": "plankton"|"too_clever"|"schooler"|"rare"|"deep_cut"|"one_in_a_krillion", "estimatedPercent": string, "reason": string}`;

  const rawText = await generateTextWithRetry(fullPrompt);
  const text = extractJsonObject(rawText);
  const parsed = JSON.parse(text) as {
    valid: boolean;
    canonicalName: string;
    tier: string;
    estimatedPercent: string;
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

  const safeTier: Exclude<RarityTierId, 'missed'> = VALID_AI_TIERS.has(
    parsed.tier as Exclude<RarityTierId, 'missed'>
  )
    ? (parsed.tier as Exclude<RarityTierId, 'missed'>)
    : 'rare';
  const def = TIERS[safeTier];

  return {
    valid: true,
    canonicalName: parsed.canonicalName || titleCase(rawAnswer.trim()),
    tier: safeTier,
    points: def.points,
    meters: def.meters,
    estimatedPercent: parsed.estimatedPercent || TIER_PERCENT_RANGES[safeTier],
    reason: parsed.reason || TIER_BANK_REASONS[safeTier],
    source: 'ai',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/judge', async (req, res) => {
    try {
      const { promptId, promptText, promptHint, answer } = (req.body ?? {}) as {
        promptId?: unknown;
        promptText?: unknown;
        promptHint?: unknown;
        answer?: unknown;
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

      // 1. Check curated bank first for instant 0ms validation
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

      // 3. Evaluate via Gemini AI Judge
      const aiResult = await judgeWithGemini(cleanPromptText, cleanPromptHint, trimmed);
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
      if (!getApiKey()) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
        return;
      }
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
      const rawText = await generateTextWithRetry(
        `Generate ONE fresh, fun, open-ended Krillion reverse-trivia prompt (like "Name a spice", "Name a bridge", "Name a constellation", "Name a mammal that glides").
Avoid these already-used prompts: ${excluded.slice(-20).join('; ')}.

Respond with ONLY a raw JSON object (no markdown, no extra text) using this exact shape:
{"text": "Name a ...", "hint": "Short 3-6 word clarification", "samplePlankton": "Most obvious common answer", "sampleKrillion": "Ultra-rare valid answer"}`
      );

      const parsed = JSON.parse(extractJsonObject(rawText || '{}')) as {
        text: string;
        hint: string;
        samplePlankton: string;
        sampleKrillion: string;
      };
      res.json({
        id: `ai-${Date.now()}`,
        text: parsed.text,
        category: 'culture_everyday',
        hint: parsed.hint,
        samplePlankton: parsed.samplePlankton,
        sampleKrillion: parsed.sampleKrillion,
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
      res.status(502).json({ error: 'Could not generate a new endless prompt.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Krillion server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
