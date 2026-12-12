import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import { findPromptById } from '../src/data/prompts.ts';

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
  schooler: '4.5%',
  rare: '1.1%',
  deep_cut: '0.22%',
  one_in_a_krillion: '0.03%',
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

function resolveGenerousBankTier(
  sourceTier: ValidTierId,
  indexInList: number
): ValidTierId {
  switch (sourceTier) {
    case 'plankton':
      return indexInList < 3 ? 'plankton' : 'schooler';
    case 'too_clever':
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
  const tierOrder: ValidTierId[] = [
    'one_in_a_krillion',
    'deep_cut',
    'rare',
    'schooler',
    'too_clever',
    'plankton',
  ];

  for (const sourceTier of tierOrder) {
    const list = prompt.knownAnswers[sourceTier];
    for (let idx = 0; idx < list.length; idx++) {
      const entry = list[idx];
      const eNorm = normalizeAnswer(entry);
      const eNoArt = stripLeadingArticle(eNorm);
      const eSing = singularizeSimple(eNoArt);
      if (candidates.includes(eNorm) || candidates.includes(eNoArt) || candidates.includes(eSing)) {
        const awardedTier = resolveGenerousBankTier(sourceTier, idx);
        const score = TIER_SCORES[awardedTier];
        return {
          valid: true,
          canonicalName: titleCase(entry),
          tier: awardedTier,
          points: score.points,
          meters: score.meters,
          estimatedPercent: TIER_PERCENT_RANGES[awardedTier],
          reason: TIER_FALLBACK_REASONS[awardedTier],
          source: 'bank',
        };
      }
    }
  }

  if (noArticle.length >= 5) {
    const maxDist = noArticle.length >= 11 ? 2 : 1;
    for (const sourceTier of tierOrder) {
      const list = prompt.knownAnswers[sourceTier];
      for (let idx = 0; idx < list.length; idx++) {
        const entry = list[idx];
        const eNorm = stripLeadingArticle(normalizeAnswer(entry));
        if (eNorm.length >= 5 && levenshtein(noArticle, eNorm) <= maxDist) {
          const awardedTier = resolveGenerousBankTier(sourceTier, idx);
          const score = TIER_SCORES[awardedTier];
          return {
            valid: true,
            canonicalName: titleCase(entry),
            tier: awardedTier,
            points: score.points,
            meters: score.meters,
            estimatedPercent: TIER_PERCENT_RANGES[awardedTier],
            reason: TIER_FALLBACK_REASONS[awardedTier],
            source: 'bank',
          };
        }
      }
    }
  }

  return null;
}

function buildAnchorSnippet(
  promptId?: string,
  samplePlankton?: string,
  sampleKrillion?: string
): string {
  const curated = promptId ? findPromptById(promptId) : undefined;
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
  if (samplePlankton || sampleKrillion) {
    return [
      `CALIBRATION ANCHORS FOR THIS PROMPT:`,
      samplePlankton ? `- Typical Plankton (most obvious #1 pick): ${samplePlankton}` : '',
      sampleKrillion ? `- Typical One in a Krillion (ultra-rare gem): ${sampleKrillion}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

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

  const nonTrapSignals = signals.filter((s) => s !== 'too_clever');
  const effective = nonTrapSignals.length > 0 ? nonTrapSignals : signals;
  effective.sort((a, b) => TIER_RANK_VALUE[a] - TIER_RANK_VALUE[b]);
  const chosen = effective[Math.floor(effective.length / 2)];

  if (!Number.isFinite(pctNum) || sharePctToTier(pctNum) !== chosen) {
    return { tier: chosen, estimatedPercent: TIER_PERCENT_RANGES[chosen] };
  }
  return { tier: chosen, estimatedPercent: formatSharePercent(pctNum, chosen) };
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
  timeoutMs: number
): Promise<{ model: string; text: string; ms: number }> {
  const started = Date.now();
  const isGemini4 = model.startsWith('gemini-4-');
  const isGemini3 = model.startsWith('gemini-3');
  const config: Record<string, unknown> = isGemini4
    ? {
        responseMimeType: 'application/json',
        responseSchema: JUDGE_RESPONSE_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      }
    : isGemini3
      ? {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: JUDGE_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        }
      : {
          temperature: 0.1,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        };

  const request = ai.models.generateContent({
    model,
    contents: prompt,
    config,
  });
  const response = await withTimeout(request, timeoutMs, model);
  const raw = response.text ?? '';
  const extracted = extractJsonObject(raw);
  JSON.parse(extracted);
  return { model, text: extracted, ms: Date.now() - started };
}

async function generateTextWithRace(ai: GoogleGenAI, prompt: string): Promise<string> {
  try {
    const winner = await Promise.any(
      PRIMARY_RACE_MODELS.map((model) => callModelForJson(ai, model, prompt, 11000))
    );
    return winner.text;
  } catch (aggErr) {
    const errors = aggErr instanceof AggregateError ? aggErr.errors : [aggErr];
    const fatalAuth = errors.find((e) => isAuthFatalError(e));
    if (fatalAuth) throw fatalAuth;
  }

  const winner = await Promise.any(
    BACKUP_MODELS.map((model) => callModelForJson(ai, model, prompt, 25000))
  );
  return winner.text;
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
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Missing prompt or answer.' }, 400);
    }

    const { promptId, promptText, promptHint, answer, samplePlankton, sampleKrillion } = body as {
      promptId?: unknown;
      promptText?: unknown;
      promptHint?: unknown;
      answer?: unknown;
      samplePlankton?: unknown;
      sampleKrillion?: unknown;
    };

    if (typeof promptText !== 'string' || typeof answer !== 'string') {
      return jsonResponse({ error: 'Missing prompt or answer.' }, 400);
    }

    const cleanPromptText = promptText.trim();
    const cleanPromptHint = typeof promptHint === 'string' ? promptHint.trim().slice(0, 240) : undefined;
    const cleanPromptId = typeof promptId === 'string' ? promptId.trim().slice(0, 80) : undefined;
    const cleanSamplePlankton =
      typeof samplePlankton === 'string' ? samplePlankton.trim().slice(0, 80) : undefined;
    const cleanSampleKrillion =
      typeof sampleKrillion === 'string' ? sampleKrillion.trim().slice(0, 80) : undefined;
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

    if (cleanPromptId) {
      const bankHit = lookupInCuratedBank(cleanPromptId, trimmed);
      if (bankHit) {
        return jsonResponse(bankHit, 200);
      }
    }

    const cacheKey = `${cleanPromptId ?? cleanPromptText}::${stripLeadingArticle(normalizeAnswer(trimmed))}`;
    const cached = judgeCache.get(cacheKey);
    if (cached) {
      return jsonResponse({ ...cached, source: 'cache' }, 200);
    }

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

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const anchorBlock = buildAnchorSnippet(cleanPromptId, cleanSamplePlankton, cleanSampleKrillion);

    const fullPrompt = `You are the official calibration judge for Krillion (krillion.io), a reverse-popularity trivia game.
Players have 25 seconds to name the RAREST factually valid real-world answer to an open-ended prompt.

STEP 1 — STRICT FACTUAL VALIDITY:
- Check if the player's answer genuinely and factually satisfies EVERY constraint of the prompt.
- Forgive minor spelling typos, missing accents, capitalization, or singular/plural differences when the real-world answer is unambiguous. Always normalize "canonicalName" cleanly.

STEP 2 — HUMAN RECALL POPULARITY ESTIMATION:
Imagine 1,000 English-speaking trivia players answering this exact prompt under a 25-second timer.
Estimate what percentage of them would type THIS specific answer, and assign its rank bucket + tier:
- "top3" / "plankton" (10 pts, >=16%): ONLY the #1–#3 absolute first words most humans blurt out immediately.
- "cliche_trap" / "too_clever" (15 pts, ~10–18%): ONLY a famously overused internet "trying-to-be-clever" trap (e.g., Platypus for venomous animal, Tomato for fruit, Stapes for bone). Use SPARINGLY.
- "rank4_12" / "schooler" (30 pts, 4%–15.9%): Familiar everyday picks right behind the top 3.
- "rank13_40" / "rare" (60 pts, 0.7%–3.9%): Solid uncommon, specific, regional, or creative answers outside the top dozen.
- "rank41_120" / "deep_cut" (85 pts, 0.12%–0.69%): Sharp, niche, historical, technical, or international knowledge very few recall in 25 seconds.
- "rank120_plus" / "one_in_a_krillion" (100 pts, <0.12%): Extraordinary specialist, archaic, regional, or deep-tail gems practically nobody else would think of under pressure.

TIE-BREAKER: Be accurate to real human trivia recall, and whenever borderline between two adjacent tiers, favor the rarer (higher-scoring) tier!

${anchorBlock}

Prompt: "${cleanPromptText}"${cleanPromptHint ? ` (Clarification: ${cleanPromptHint})` : ''}
Player's answer: "${trimmed}"

Keep "reason" crisp, witty, specific to the answer, and under 16 words.`;

    const rawText = await generateTextWithRace(ai, fullPrompt);
    const parsed = JSON.parse(extractJsonObject(rawText)) as {
      valid?: boolean;
      canonicalName?: string;
      estimatedRankBucket?: string;
      estimatedSharePct?: number;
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
      const reconciled = reconcileRankedTier(parsed);
      const score = TIER_SCORES[reconciled.tier];
      result = {
        valid: true,
        canonicalName: parsed.canonicalName || titleCase(trimmed),
        tier: reconciled.tier,
        points: score.points,
        meters: score.meters,
        estimatedPercent: reconciled.estimatedPercent,
        reason: parsed.reason || TIER_FALLBACK_REASONS[reconciled.tier],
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
