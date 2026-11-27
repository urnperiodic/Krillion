import { GoogleGenAI, ThinkingLevel } from '@google/genai';

type RarityTierId =
  | 'plankton'
  | 'too_clever'
  | 'schooler'
  | 'rare'
  | 'deep_cut'
  | 'one_in_a_krillion'
  | 'missed';

type ValidTierId = Exclude<RarityTierId, 'missed'>;

interface JudgeResult {
  valid: boolean;
  canonicalName: string;
  tier: RarityTierId;
  points: number;
  meters: number;
  estimatedPercent: string;
  reason: string;
  source: 'bank' | 'ai' | 'cache';
}

const TIER_SCORES: Record<ValidTierId, { points: number; meters: number }> = {
  plankton: { points: 10, meters: 100 },
  too_clever: { points: 15, meters: 150 },
  schooler: { points: 30, meters: 300 },
  rare: { points: 60, meters: 600 },
  deep_cut: { points: 85, meters: 850 },
  one_in_a_krillion: { points: 100, meters: 1000 },
};

const TIER_PERCENT_RANGES: Record<ValidTierId, string> = {
  plankton: '32%',
  too_clever: '14%',
  schooler: '4.2%',
  rare: '0.9%',
  deep_cut: '0.18%',
  one_in_a_krillion: '0.02%',
};

const TIER_FALLBACK_REASONS: Record<ValidTierId, string> = {
  plankton: 'Right at the surface — one of the very first answers players type.',
  too_clever: 'Classic Krillion trap! Feels clever, but thousands of divers guess it too.',
  schooler: 'Solid mid-water pick that swims below the mainstream crowd.',
  rare: 'Genuinely uncommon answer — strong plunge into deep water.',
  deep_cut: 'Sharp, obscure knowledge. Very few divers reach this depth.',
  one_in_a_krillion: 'Extraordinary deep-sea gem. Practically nobody else thought of this!',
};

const VALID_AI_TIERS = new Set<ValidTierId>([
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

function getApiKey(): string | undefined {
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY;
  return key?.trim() || undefined;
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

function titleCase(str: string): string {
  return str
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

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
  JSON.parse(extracted);
  return { model, text: extracted, ms: Date.now() - started };
}

async function generateTextWithRace(ai: GoogleGenAI, prompt: string): Promise<string> {
  // Stage 1: Race Gemma 4 26B and Gemma 4 31B concurrently — fastest valid JSON wins
  try {
    const winner = await Promise.any(
      PRIMARY_RACE_MODELS.map((model) => callModelForJson(ai, model, prompt, 5000, false))
    );
    console.log(`[Krillion Judge] Race winner: ${winner.model} (${winner.ms}ms)`);
    return winner.text;
  } catch (aggErr) {
    const errors = aggErr instanceof AggregateError ? aggErr.errors : [aggErr];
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

  // Stage 2: Fast sequential fallback through Gemini Flash-Lite / Flash backups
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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const apiKey = getApiKey();
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'AI Judge unavailable: set GEMINI_API_KEY in your Vercel Environment Variables and redeploy.',
        },
        503
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Missing prompt or answer.' }, 400);
    }

    const { promptId, promptText, promptHint, answer } = body as {
      promptId?: unknown;
      promptText?: unknown;
      promptHint?: unknown;
      answer?: unknown;
    };

    if (typeof promptText !== 'string' || typeof answer !== 'string') {
      return jsonResponse({ error: 'Missing prompt or answer.' }, 400);
    }

    const cleanPromptText = promptText.trim();
    const cleanPromptHint = typeof promptHint === 'string' ? promptHint.trim().slice(0, 240) : undefined;
    const cleanPromptId = typeof promptId === 'string' ? promptId.trim().slice(0, 80) : undefined;
    const trimmed = answer.trim();

    if (cleanPromptText.length === 0 || cleanPromptText.length > 240) {
      return jsonResponse({ error: 'Invalid prompt text.' }, 400);
    }
    if (trimmed.length === 0) {
      return jsonResponse({ error: 'Type an answer before diving.' }, 400);
    }
    if (trimmed.length > 80) {
      return jsonResponse({ error: 'Keep your answer short and specific.' }, 400);
    }

    const cacheKey = `${cleanPromptId ?? cleanPromptText}::${stripLeadingArticle(normalizeAnswer(trimmed))}`;
    const cached = judgeCache.get(cacheKey);
    if (cached) {
      return jsonResponse({ ...cached, source: 'cache' }, 200);
    }

    const ai = new GoogleGenAI({ apiKey });

    const fullPrompt = `You are the official judge for Krillion (krillion.io), a reverse-popularity daily trivia game.
Players try to give the RAREST factually valid answer to an open-ended prompt.

Rules:
1. VALIDITY: Be fair and accurate. Forgive minor spelling typos, missing accents, or singular/plural differences if the intended real-world answer is unambiguous. Reject nonsense, made-up words, overly generic answers that dodge the prompt (e.g., "thing", "stuff"), or factually wrong items.
2. RARITY TIERS (calibrated to REAL krillion.io player frequency under a frantic 25-second timer, where ~70% of players type the top ~8 obvious answers):
   - "plankton" (10 pts): ONLY the ~6–8 most obvious default answers everyone blurts out first (e.g., "Camera", "Glasses", "Chrome", "Safari", "Spoon", "Karate", "Chicken noodle soup").
   - "too_clever" (15 pts): ONLY the ~2–4 infamous cliché trivia traps everyone tries when trying to be clever (e.g., "platypus" for venomous animal, "Brave"/"Tor" for browser, "eyeball" for object with a lens). Do NOT overuse this tier.
   - "schooler" (30 pts): Well-known everyday answers outside the top 8, roughly ranks #9–#18 (e.g., "Periscope", "Opera GX", "Argon", "Borscht", "Mandoline").
   - "rare" (60 pts): Award GENEROUSLY! Any genuinely creative, lateral, specific, or unexpected valid answer outside the top ~18 everyday guesses (e.g., "Water jetpack", "Sextant", "Otoscope", "Melissophobia", "Lynx", "Osmium", "Furlong").
   - "deep_cut" (85 pts): Award READILY for legitimately niche, specialist, regional, technical, or historical valid answers that almost no casual player would pull in 25 seconds (e.g., "Phoropter", "BepiColombo", "Qutebrowser", "Smoot", "Avgolemono", "Kinkajou").
   - "one_in_a_krillion" (100 pts): Award whenever the player pulls a genuinely obscure, hyper-specific, archaic, scholarly, or delightfully unexpected real gem almost nobody would recall in 25 seconds (e.g., "Retinoscope", "Chinois", "Cullen skink", "Silambam", "Praseodymium", "Malbolge", "Namaka").
3. GENEROSITY & TIE-BREAKER RULE: Do NOT be stingy. Real Krillion rewards creative and uncommon answers with "rare", "deep_cut", and "one_in_a_krillion" frequently—do not default good niche pulls down to "schooler" or "too_clever". Whenever an answer is borderline between two tiers, ALWAYS pick the rarer (higher-scoring) tier.
4. Keep "reason" crisp, witty, and under 16 words.
5. Provide "estimatedPercent" as a concise string like "0.03%", "0.8%", "12%", or "0%" if invalid.

Prompt: "${cleanPromptText}"${cleanPromptHint ? ` (Clarification: ${cleanPromptHint})` : ''}
Player's answer: "${trimmed}"

Respond with ONLY a raw JSON object (no markdown, no extra text) using this exact shape:
{"valid": boolean, "canonicalName": string, "tier": "plankton"|"too_clever"|"schooler"|"rare"|"deep_cut"|"one_in_a_krillion", "estimatedPercent": string, "reason": string}`;

    const rawText = await generateTextWithRace(ai, fullPrompt);
    const parsed = JSON.parse(extractJsonObject(rawText)) as {
      valid?: boolean;
      canonicalName?: string;
      tier?: string;
      estimatedPercent?: string;
      reason?: string;
    };

    let result: JudgeResult;
    if (!parsed.valid) {
      result = {
        valid: false,
        canonicalName: parsed.canonicalName || trimmed,
        tier: 'missed',
        points: 0,
        meters: 0,
        estimatedPercent: '0%',
        reason: parsed.reason || "Doesn't quite fit the prompt — try another answer.",
        source: 'ai',
      };
    } else {
      const safeTier: ValidTierId = VALID_AI_TIERS.has(parsed.tier as ValidTierId)
        ? (parsed.tier as ValidTierId)
        : 'rare';
      const score = TIER_SCORES[safeTier];
      result = {
        valid: true,
        canonicalName: parsed.canonicalName || titleCase(trimmed),
        tier: safeTier,
        points: score.points,
        meters: score.meters,
        estimatedPercent: parsed.estimatedPercent || TIER_PERCENT_RANGES[safeTier],
        reason: parsed.reason || TIER_FALLBACK_REASONS[safeTier],
        source: 'ai',
      };
    }

    setCacheBounded(cacheKey, result);
    return jsonResponse(result, 200);
  } catch (err) {
    console.error('[Krillion Vercel Judge Error]', err);
    const status = (err as { status?: number })?.status;
    const message = err instanceof Error ? err.message : '';
    let userError = 'Judge connection hiccup — try submitting again!';
    if (
      status === 401 ||
      status === 403 ||
      message.includes('API_KEY') ||
      message.includes('GEMINI_API_KEY') ||
      message.includes('PERMISSION_DENIED')
    ) {
      userError =
        'AI Judge unavailable: verify GEMINI_API_KEY in your Vercel Environment Variables.';
    } else if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
      userError = 'AI Judge rate limit reached — wait a moment and try again.';
    } else if (status === 503 || message.includes('UNAVAILABLE')) {
      userError = 'AI Judge is experiencing high demand — hit Dive to try again!';
    }
    const httpStatus = status && status >= 400 && status < 600 ? status : 502;
    return jsonResponse({ error: userError }, httpStatus);
  }
}

export async function GET(): Promise<Response> {
  return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
    status: 405,
    headers: {
      Allow: 'POST',
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}
