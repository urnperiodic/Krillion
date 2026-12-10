import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { getRandomFallbackPrompt } from '../src/data/prompts';

const PRIMARY_RACE_MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it'] as const;
const BACKUP_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
] as const;

const VERCEL_TOPIC_SEEDS = [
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
  'nocturnal or burrowing animals',
  'world currencies and historical coins',
  'spices, herbs, and culinary sauces',
  'types of ships, boats, or aircraft',
  'phobias, illusions, or cognitive biases',
  'world festivals and holidays',
  'types of pasta, noodles, or dumplings',
] as const;

function getApiKey(): string | undefined {
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY;
  return key?.trim() || undefined;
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
      temperature: 0.7,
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
  try {
    const winner = await Promise.any(
      PRIMARY_RACE_MODELS.map((model) => callModelForJson(ai, model, prompt, 5000, false))
    );
    return winner.text;
  } catch (aggErr) {
    const errors = aggErr instanceof AggregateError ? aggErr.errors : [aggErr];
    const fatalAuth = errors.find((e) => isAuthFatalError(e));
    if (fatalAuth) {
      throw fatalAuth;
    }
  }

  let lastErr: unknown;
  for (const model of BACKUP_MODELS) {
    try {
      const result = await callModelForJson(ai, model, prompt, 4500, true);
      return result.text;
    } catch (err) {
      lastErr = err;
      if (isAuthFatalError(err)) {
        throw err;
      }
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
  let excluded: string[] = [];
  try {
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const { excludeTexts = [], recentPrompts = [] } = (
      body && typeof body === 'object' ? body : {}
    ) as {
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

    excluded = [...sanitizeList(excludeTexts), ...sanitizeList(recentPrompts)];

    const apiKey = getApiKey();
    if (!apiKey) {
      return jsonResponse(getRandomFallbackPrompt(excluded), 200);
    }

    const seedA = VERCEL_TOPIC_SEEDS[Math.floor(Math.random() * VERCEL_TOPIC_SEEDS.length)];
    const seedB = VERCEL_TOPIC_SEEDS[Math.floor(Math.random() * VERCEL_TOPIC_SEEDS.length)];
    const ai = new GoogleGenAI({ apiKey });

    const rawText = await generateTextWithRace(
      ai,
      `Generate ONE fresh, fun, open-ended Krillion reverse-trivia prompt where players try to name the RAREST valid real-world answer.
Draw loose inspiration from EITHER "${seedA}" OR "${seedB}" (ensure 25+ valid answers from obvious to obscure).
Avoid these already-used prompts: ${excluded.slice(-24).join('; ')}.

Respond with ONLY a raw JSON object (no markdown, no extra text) using this exact shape:
{"text": "Name a ...", "hint": "Short 3-6 word clarification", "samplePlankton": "Most obvious common answer", "sampleKrillion": "Ultra-rare valid answer"}`
    );

    const parsed = JSON.parse(extractJsonObject(rawText || '{}')) as {
      text?: string;
      hint?: string;
      samplePlankton?: string;
      sampleKrillion?: string;
    };

    if (!parsed.text || typeof parsed.text !== 'string' || parsed.text.trim().length < 8) {
      return jsonResponse(getRandomFallbackPrompt(excluded), 200);
    }

    return jsonResponse(
      {
        id: `ai-${Date.now()}`,
        text: parsed.text.trim(),
        category: 'culture_everyday',
        hint: typeof parsed.hint === 'string' ? parsed.hint.trim() : 'Specific real-world answer',
        samplePlankton:
          typeof parsed.samplePlankton === 'string' ? parsed.samplePlankton.trim() : 'Common pick',
        sampleKrillion:
          typeof parsed.sampleKrillion === 'string' ? parsed.sampleKrillion.trim() : 'Rare gem',
        knownAnswers: {
          plankton: [],
          too_clever: [],
          schooler: [],
          rare: [],
          deep_cut: [],
          one_in_a_krillion: [],
        },
      },
      200
    );
  } catch (err) {
    console.error('[Krillion Vercel Endless Prompt Error]', err);
    return jsonResponse(getRandomFallbackPrompt(excluded), 200);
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
