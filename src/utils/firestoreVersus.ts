import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { getRandomFallbackPrompt } from '../data/prompts';
import type {
  CuratedPrompt,
  DiveBuddyId,
  JudgeResult,
  KrillSkinId,
  RarityTierId,
  VersusFormat,
  VersusPhase,
  VersusPromptPayload,
} from '../types/game';

const ROOM_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const VERSUS_ROUND_MS = 25_000;
const VERSUS_REVEAL_AUTO_MS = 9_000;
const VERSUS_ENDLESS_REVEAL_MS = 14_000;

export interface FirestoreSubmission {
  uid: string;
  name: string;
  answer: string;
  canonicalName: string;
  tier: RarityTierId;
  points: number;
  meters: number;
  estimatedPercent: string;
  reason: string;
}

export interface FirestoreRoundRecord {
  roomCode: string;
  roundNumber: number;
  prompt: VersusPromptPayload;
  hostResult: FirestoreSubmission;
  guestResult: FirestoreSubmission;
  winnerUid: string;
  sameAnswerClash: boolean;
  createdAt?: Timestamp;
}

export interface FirestoreLastRound {
  roundNumber: number;
  prompt: VersusPromptPayload;
  hostResult: FirestoreSubmission;
  guestResult: FirestoreSubmission;
  winnerUid: string;
  sameAnswerClash: boolean;
}

export interface FirestoreVersusRoom {
  roomCode: string;
  hostUid: string;
  guestUid: string;
  isPublicQueue: boolean;
  phase: VersusPhase;
  totalRounds: VersusFormat;
  roundNumber: number;
  hostName: string;
  hostSkin: KrillSkinId;
  hostBuddy: DiveBuddyId;
  hostScore: number;
  hostDepth: number;
  hostLockedIn: boolean;
  hostReady: boolean;
  guestName: string;
  guestSkin: KrillSkinId;
  guestBuddy: DiveBuddyId;
  guestScore: number;
  guestDepth: number;
  guestLockedIn: boolean;
  guestReady: boolean;
  currentPrompt: VersusPromptPayload | null;
  roundEndsAt: number;
  revealAutoAdvanceAt: number;
  hostSubmission: FirestoreSubmission | null;
  guestSubmission: FirestoreSubmission | null;
  lastRound: FirestoreLastRound | null;
  winnerUid: string;
  opponentLeft: boolean;
  notice: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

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

export function parseRoomCodeInput(raw: string): string {
  const trimmed = raw.trim();
  const urlMatch = trimmed.match(/[?&]room=([A-Za-z0-9]{4,8})/i);
  if (urlMatch) {
    return urlMatch[1].toUpperCase();
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function sanitizeDiverName(raw: string): string {
  const cleaned = raw.replace(/[^\w\s-]/g, '').trim().slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Deep Diver';
}

function sanitizeSkin(skin: KrillSkinId): KrillSkinId {
  return VALID_SKINS.has(skin) ? skin : 'classic_coral';
}

function sanitizeBuddy(buddy: DiveBuddyId): DiveBuddyId {
  return VALID_BUDDIES.has(buddy) ? buddy : 'krill';
}

function sanitizeFormat(fmt: VersusFormat): VersusFormat {
  return fmt === 0 || fmt === 5 || fmt === 7 ? fmt : 5;
}

function generateRandomRoomCode(): string {
  const bytes = new Uint8Array(5);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 5; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += ROOM_CHARSET[bytes[i] % ROOM_CHARSET.length];
  }
  return code;
}

function normalizeForClash(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizePromptPayload(p: Partial<VersusPromptPayload>): VersusPromptPayload {
  const fallback = getRandomFallbackPrompt();
  return {
    id: (p.id || fallback.id).slice(0, 100),
    text: (p.text || fallback.text).trim().slice(0, 240),
    hint: (p.hint || '').trim().slice(0, 240),
    source: p.source === 'ai' ? 'ai' : 'bank',
    samplePlankton: (p.samplePlankton || fallback.samplePlankton || 'Common pick').slice(0, 100),
    sampleKrillion: (p.sampleKrillion || fallback.sampleKrillion || 'Rare gem').slice(0, 100),
  };
}

function sanitizeSubmission(sub: FirestoreSubmission): FirestoreSubmission {
  return {
    uid: sub.uid.slice(0, 128),
    name: sanitizeDiverName(sub.name),
    answer: sub.answer.trim().slice(0, 80),
    canonicalName: (sub.canonicalName || sub.answer || 'No Answer').trim().slice(0, 120),
    tier: sub.tier,
    points: Math.max(0, Math.min(100, Math.round(sub.points))),
    meters: Math.max(0, Math.min(1000, Math.round(sub.meters))),
    estimatedPercent: (sub.estimatedPercent || '0%').slice(0, 24),
    reason: (sub.reason || '').slice(0, 240),
  };
}

export function computeWinnerUid(room: {
  hostUid: string;
  guestUid: string;
  hostScore: number;
  guestScore: number;
  hostDepth: number;
  guestDepth: number;
}): string {
  if (!room.guestUid) return room.hostUid;
  if (room.hostScore > room.guestScore) return room.hostUid;
  if (room.guestScore > room.hostScore) return room.guestUid;
  if (room.hostDepth > room.guestDepth) return room.hostUid;
  if (room.guestDepth > room.hostDepth) return room.guestUid;
  return 'tie';
}

export async function createVersusRoom(opts: {
  uid: string;
  name: string;
  skin: KrillSkinId;
  buddy: DiveBuddyId;
  totalRounds: VersusFormat;
  isPublicQueue: boolean;
}): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateRandomRoomCode();
    const path = `versusRooms/${code}`;
    const ref = doc(db, 'versusRooms', code);
    try {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) continue;

      const payload = {
        roomCode: code,
        hostUid: opts.uid,
        guestUid: '',
        isPublicQueue: opts.isPublicQueue,
        phase: 'LOBBY' as VersusPhase,
        totalRounds: sanitizeFormat(opts.totalRounds),
        roundNumber: 0,
        hostName: sanitizeDiverName(opts.name),
        hostSkin: sanitizeSkin(opts.skin),
        hostBuddy: sanitizeBuddy(opts.buddy),
        hostScore: 0,
        hostDepth: 0,
        hostLockedIn: false,
        hostReady: false,
        guestName: '',
        guestSkin: 'classic_coral' as KrillSkinId,
        guestBuddy: 'krill' as DiveBuddyId,
        guestScore: 0,
        guestDepth: 0,
        guestLockedIn: false,
        guestReady: false,
        currentPrompt: null,
        roundEndsAt: 0,
        revealAutoAdvanceAt: 0,
        hostSubmission: null,
        guestSubmission: null,
        lastRound: null,
        winnerUid: '',
        opponentLeft: false,
        notice: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(ref, payload);
      return code;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
  throw new Error('Could not allocate a unique room code. Please try again.');
}

export async function joinVersusRoom(opts: {
  roomCode: string;
  uid: string;
  name: string;
  skin: KrillSkinId;
  buddy: DiveBuddyId;
}): Promise<{ ok: true; roomCode: string } | { ok: false; error: string }> {
  const code = parseRoomCodeInput(opts.roomCode);
  if (code.length < 4 || !/^[A-Z0-9]{4,8}$/.test(code)) {
    return { ok: false, error: 'Enter a valid 5-character room code.' };
  }

  const path = `versusRooms/${code}`;
  const ref = doc(db, 'versusRooms', code);

  try {
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        return {
          ok: false as const,
          error: `Room "${code}" was not found. Double-check the code or ask your friend to create a new room.`,
        };
      }

      const data = snap.data() as FirestoreVersusRoom;

      // Already a participant in this room -> reattach cleanly
      if (data.hostUid === opts.uid || data.guestUid === opts.uid) {
        return { ok: true as const, roomCode: code };
      }

      if (data.phase !== 'LOBBY') {
        return { ok: false as const, error: 'That duel is already underway!' };
      }
      if (data.guestUid !== '') {
        return { ok: false as const, error: 'That room already has 2 divers.' };
      }

      tx.update(ref, {
        guestUid: opts.uid,
        guestName: sanitizeDiverName(opts.name),
        guestSkin: sanitizeSkin(opts.skin),
        guestBuddy: sanitizeBuddy(opts.buddy),
        notice: '',
        opponentLeft: false,
        updatedAt: serverTimestamp(),
      });
      return { ok: true as const, roomCode: code };
    });

    return result;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      return {
        ok: false,
        error: `Room "${code}" is already full, underway, or unavailable. Check the code or create a new room.`,
      };
    }
    return { ok: false, error: 'Could not join that room right now — try again.' };
  }
}

export async function findOrCreateQuickMatch(opts: {
  uid: string;
  name: string;
  skin: KrillSkinId;
  buddy: DiveBuddyId;
}): Promise<{ roomCode: string; role: 'host' | 'guest' }> {
  const path = 'versusRooms';
  try {
    const openQuery = query(
      collection(db, 'versusRooms'),
      where('phase', '==', 'LOBBY'),
      where('isPublicQueue', '==', true),
      where('guestUid', '==', ''),
      limit(12)
    );
    const snap = await getDocs(openQuery);
    const tenMinAgo = Date.now() - 10 * 60_000;

    for (const docSnap of snap.docs) {
      const data = docSnap.data() as FirestoreVersusRoom;
      if (data.hostUid === opts.uid) continue;
      const createdMs = data.createdAt?.toMillis?.() ?? Date.now();
      if (createdMs < tenMinAgo) continue;

      const joined = await joinVersusRoom({
        roomCode: data.roomCode,
        uid: opts.uid,
        name: opts.name,
        skin: opts.skin,
        buddy: opts.buddy,
      });
      if (joined.ok) {
        return { roomCode: joined.roomCode, role: 'guest' };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }

  const createdCode = await createVersusRoom({
    uid: opts.uid,
    name: opts.name,
    skin: opts.skin,
    buddy: opts.buddy,
    totalRounds: 5,
    isPublicQueue: true,
  });
  return { roomCode: createdCode, role: 'host' };
}

export function subscribeToRoom(
  roomCode: string,
  onRoom: (room: FirestoreVersusRoom | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `versusRooms/${roomCode}`;
  return onSnapshot(
    doc(db, 'versusRooms', roomCode),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      onRoom(snap.data() as FirestoreVersusRoom);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToRoomRounds(
  roomCode: string,
  onRounds: (rounds: FirestoreRoundRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `versusRooms/${roomCode}/rounds`;
  const q = query(
    collection(db, 'versusRooms', roomCode, 'rounds'),
    orderBy('roundNumber', 'asc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as FirestoreRoundRecord);
      onRounds(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function setRoomFormat(roomCode: string, totalRounds: VersusFormat): Promise<void> {
  const path = `versusRooms/${roomCode}`;
  try {
    await updateDoc(doc(db, 'versusRooms', roomCode), {
      totalRounds: sanitizeFormat(totalRounds),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function fetchFreshVersusPrompt(usedPromptTexts: string[]): Promise<VersusPromptPayload> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch('/api/endless-prompt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      signal: controller.signal,
      body: JSON.stringify({ excludeTexts: usedPromptTexts.slice(-24) }),
    });
    if (res.ok) {
      const data = (await res.json()) as CuratedPrompt;
      if (data && typeof data.text === 'string' && data.text.trim().length >= 4) {
        return sanitizePromptPayload({
          id: data.id,
          text: data.text,
          hint: data.hint || '',
          source: data.id.startsWith('ai-') ? 'ai' : 'bank',
          samplePlankton: data.samplePlankton || 'Common pick',
          sampleKrillion: data.sampleKrillion || 'Rare gem',
        });
      }
    }
  } catch {
    // fallback to curated bank below
  } finally {
    window.clearTimeout(timer);
  }

  const fb = getRandomFallbackPrompt(usedPromptTexts);
  return sanitizePromptPayload({
    id: fb.id,
    text: fb.text,
    hint: fb.hint || '',
    source: 'bank',
    samplePlankton: fb.samplePlankton,
    sampleKrillion: fb.sampleKrillion,
  });
}

export async function launchNextRoundAsHost(
  room: FirestoreVersusRoom,
  usedPromptTexts: string[]
): Promise<void> {
  if (!room.guestUid || room.phase === 'MATCH_OVER') return;
  const path = `versusRooms/${room.roomCode}`;
  const ref = doc(db, 'versusRooms', room.roomCode);
  const nextRoundNumber = room.roundNumber + 1;

  try {
    await updateDoc(ref, {
      phase: 'GENERATING' as VersusPhase,
      roundNumber: nextRoundNumber,
      roundEndsAt: 0,
      revealAutoAdvanceAt: 0,
      hostLockedIn: false,
      guestLockedIn: false,
      hostReady: false,
      guestReady: false,
      hostSubmission: null,
      guestSubmission: null,
      notice: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const prompt = await fetchFreshVersusPrompt(usedPromptTexts);

  try {
    // Re-check room wasn't forfeited during async prompt generation
    const freshSnap = await getDoc(ref);
    if (!freshSnap.exists()) return;
    const freshData = freshSnap.data() as FirestoreVersusRoom;
    if (freshData.phase !== 'GENERATING' || freshData.roundNumber !== nextRoundNumber) return;

    await updateDoc(ref, {
      phase: 'PLAYING' as VersusPhase,
      currentPrompt: prompt,
      roundEndsAt: Date.now() + VERSUS_ROUND_MS,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitVersusAnswer(opts: {
  room: FirestoreVersusRoom;
  uid: string;
  name: string;
  rawAnswer: string;
}): Promise<{ ok: true; canonicalName: string } | { ok: false; reason: string }> {
  const { room, uid, name, rawAnswer } = opts;
  if (room.phase !== 'PLAYING' || !room.currentPrompt) {
    return { ok: false, reason: 'Round is no longer active.' };
  }
  const trimmed = rawAnswer.trim();
  if (!trimmed) return { ok: false, reason: 'Type an answer before diving!' };
  if (trimmed.length > 80) return { ok: false, reason: 'Keep your answer short and specific.' };

  const requestBody = JSON.stringify({
    promptId: room.currentPrompt.source === 'bank' ? room.currentPrompt.id : undefined,
    promptText: room.currentPrompt.text,
    promptHint: room.currentPrompt.hint,
    samplePlankton: room.currentPrompt.samplePlankton,
    sampleKrillion: room.currentPrompt.sampleKrillion,
    answer: trimmed,
  });

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 22000);

  let judgeResult: JudgeResult;
  try {
    let res = await fetch('/api/judge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      signal: controller.signal,
      body: requestBody,
    });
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
      let errText = `Judge connection hiccup (HTTP ${res.status}) — hit Drop again!`;
      try {
        const errData = (await res.json()) as { error?: string };
        if (errData.error) errText = errData.error;
      } catch {
        // ignore
      }
      return { ok: false, reason: errText };
    }
    judgeResult = (await res.json()) as JudgeResult;
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      reason: isAbort
        ? 'Judge took too long to respond — hit Drop again!'
        : 'Judge connection hiccup — hit Drop again!',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!judgeResult.valid) {
    return {
      ok: false,
      reason: judgeResult.reason || "Doesn't fit the prompt — try another!",
    };
  }

  const submission = sanitizeSubmission({
    uid,
    name,
    answer: trimmed,
    canonicalName: judgeResult.canonicalName || trimmed,
    tier: judgeResult.tier,
    points: judgeResult.points,
    meters: judgeResult.meters,
    estimatedPercent: judgeResult.estimatedPercent || '—',
    reason: judgeResult.reason || '',
  });

  const isHost = room.hostUid === uid;
  const path = `versusRooms/${room.roomCode}`;
  try {
    const roomRef = doc(db, 'versusRooms', room.roomCode);
    // Re-check room is still on this exact PLAYING round before writing (guards against 0s timeout race)
    const freshSnap = await getDoc(roomRef);
    if (!freshSnap.exists()) {
      return { ok: false, reason: 'Room closed.' };
    }
    const fresh = freshSnap.data() as FirestoreVersusRoom;
    if (
      fresh.phase !== 'PLAYING' ||
      fresh.roundNumber !== room.roundNumber ||
      (isHost ? fresh.hostLockedIn : fresh.guestLockedIn)
    ) {
      return { ok: false, reason: 'Time expired just as your answer landed!' };
    }

    await updateDoc(roomRef, {
      ...(isHost
        ? { hostSubmission: submission, hostLockedIn: true }
        : { guestSubmission: submission, guestLockedIn: true }),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, canonicalName: submission.canonicalName };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function skipVersusRound(opts: {
  room: FirestoreVersusRoom;
  uid: string;
  name: string;
}): Promise<void> {
  const { room, uid, name } = opts;
  if (room.phase !== 'PLAYING') return;
  const isHost = room.hostUid === uid;
  const submission = sanitizeSubmission({
    uid,
    name,
    answer: '',
    canonicalName: 'Skipped',
    tier: 'missed',
    points: 0,
    meters: 0,
    estimatedPercent: '0%',
    reason: 'Skipped this prompt.',
  });
  const path = `versusRooms/${room.roomCode}`;
  try {
    await updateDoc(doc(db, 'versusRooms', room.roomCode), {
      ...(isHost
        ? { hostSubmission: submission, hostLockedIn: true }
        : { guestSubmission: submission, guestLockedIn: true }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resolveRoundAsHost(room: FirestoreVersusRoom): Promise<void> {
  if (room.phase !== 'PLAYING' || !room.currentPrompt) return;
  const path = `versusRooms/${room.roomCode}`;

  const hostRes: FirestoreSubmission =
    room.hostSubmission ??
    sanitizeSubmission({
      uid: room.hostUid,
      name: room.hostName,
      answer: '',
      canonicalName: 'No Answer',
      tier: 'missed',
      points: 0,
      meters: 0,
      estimatedPercent: '0%',
      reason: 'Out of oxygen before locking in!',
    });

  const guestRes: FirestoreSubmission =
    room.guestSubmission ??
    sanitizeSubmission({
      uid: room.guestUid,
      name: room.guestName || 'Opponent',
      answer: '',
      canonicalName: 'No Answer',
      tier: 'missed',
      points: 0,
      meters: 0,
      estimatedPercent: '0%',
      reason: 'Out of oxygen before locking in!',
    });

  let winnerUid = 'tie';
  if (hostRes.points > guestRes.points) winnerUid = room.hostUid;
  else if (guestRes.points > hostRes.points) winnerUid = room.guestUid;

  let sameAnswerClash = false;
  if (hostRes.tier !== 'missed' && guestRes.tier !== 'missed') {
    const normA = normalizeForClash(hostRes.canonicalName || hostRes.answer);
    const normB = normalizeForClash(guestRes.canonicalName || guestRes.answer);
    if (normA.length > 0 && normA === normB) {
      sameAnswerClash = true;
    }
  }

  const lastRound: FirestoreLastRound = {
    roundNumber: room.roundNumber,
    prompt: sanitizePromptPayload(room.currentPrompt),
    hostResult: hostRes,
    guestResult: guestRes,
    winnerUid,
    sameAnswerClash,
  };

  const autoMs = room.totalRounds === 0 ? VERSUS_ENDLESS_REVEAL_MS : VERSUS_REVEAL_AUTO_MS;

  try {
    const batch = writeBatch(db);
    const roomRef = doc(db, 'versusRooms', room.roomCode);
    const roundRef = doc(db, 'versusRooms', room.roomCode, 'rounds', `round_${room.roundNumber}`);

    batch.update(roomRef, {
      phase: 'ROUND_REVEAL' as VersusPhase,
      hostScore: room.hostScore + hostRes.points,
      hostDepth: room.hostDepth + hostRes.meters,
      guestScore: room.guestScore + guestRes.points,
      guestDepth: room.guestDepth + guestRes.meters,
      hostReady: false,
      guestReady: false,
      lastRound,
      roundEndsAt: 0,
      revealAutoAdvanceAt: Date.now() + autoMs,
      updatedAt: serverTimestamp(),
    });

    batch.set(roundRef, {
      roomCode: room.roomCode,
      roundNumber: room.roundNumber,
      prompt: lastRound.prompt,
      hostResult: hostRes,
      guestResult: guestRes,
      winnerUid,
      sameAnswerClash,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markReadyForNext(room: FirestoreVersusRoom, uid: string): Promise<void> {
  if (room.phase !== 'ROUND_REVEAL') return;
  const isHost = room.hostUid === uid;
  const path = `versusRooms/${room.roomCode}`;
  try {
    await updateDoc(doc(db, 'versusRooms', room.roomCode), {
      ...(isHost ? { hostReady: true } : { guestReady: true }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function finishMatchAsHost(room: FirestoreVersusRoom): Promise<void> {
  if (room.phase === 'MATCH_OVER') return;
  const path = `versusRooms/${room.roomCode}`;
  try {
    await updateDoc(doc(db, 'versusRooms', room.roomCode), {
      phase: 'MATCH_OVER' as VersusPhase,
      winnerUid: computeWinnerUid(room),
      roundEndsAt: 0,
      revealAutoAdvanceAt: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function endEndlessMatch(room: FirestoreVersusRoom): Promise<void> {
  if (room.totalRounds !== 0 || room.phase !== 'ROUND_REVEAL' || room.roundNumber < 1) return;
  const path = `versusRooms/${room.roomCode}`;
  try {
    await updateDoc(doc(db, 'versusRooms', room.roomCode), {
      phase: 'MATCH_OVER' as VersusPhase,
      winnerUid: computeWinnerUid(room),
      roundEndsAt: 0,
      revealAutoAdvanceAt: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveOrForfeitRoom(
  room: FirestoreVersusRoom,
  uid: string,
  myName: string
): Promise<void> {
  const path = `versusRooms/${room.roomCode}`;
  const ref = doc(db, 'versusRooms', room.roomCode);
  const isHost = room.hostUid === uid;

  try {
    if (room.phase === 'MATCH_OVER') {
      return;
    }
    if (room.phase === 'LOBBY') {
      if (isHost && !room.guestUid) {
        await deleteDoc(ref);
      } else if (!isHost && room.guestUid === uid) {
        await updateDoc(ref, {
          guestUid: '',
          guestName: '',
          notice: `${sanitizeDiverName(myName)} left the lobby.`.slice(0, 160),
          updatedAt: serverTimestamp(),
        });
      }
      return;
    }

    // Active match forfeit: awards win strictly to the opponent
    const opponentUid = isHost ? room.guestUid : room.hostUid;
    await updateDoc(ref, {
      phase: 'MATCH_OVER' as VersusPhase,
      opponentLeft: true,
      winnerUid: opponentUid,
      notice: `${sanitizeDiverName(myName)} surfaced early — opponent wins by default!`.slice(0, 160),
      roundEndsAt: 0,
      revealAutoAdvanceAt: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
