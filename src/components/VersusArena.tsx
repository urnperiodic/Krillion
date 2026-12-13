import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signInAnonymously, signInWithPopup, type User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Flag,
  Link2,
  Loader2,
  Lock,
  LogIn,
  Radio,
  SkipForward,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { PROMPT_TIMER_SECONDS, TIERS } from '../data/ocean';
import type {
  DiveBuddyId,
  KrillSkinId,
  RarityTierId,
  VersusFormat,
} from '../types/game';
import {
  createVersusRoom,
  endEndlessMatch,
  findOrCreateQuickMatch,
  finishMatchAsHost,
  joinVersusRoom,
  launchNextRoundAsHost,
  leaveOrForfeitRoom,
  markReadyForNext,
  parseRoomCodeInput,
  resolveRoundAsHost,
  sanitizeDiverName,
  setRoomFormat,
  skipVersusRound,
  submitVersusAnswer,
  subscribeToRoom,
  subscribeToRoomRounds,
  type FirestoreRoundRecord,
  type FirestoreSubmission,
  type FirestoreVersusRoom,
} from '../utils/firestoreVersus';
import { soundEngine } from '../utils/sound';
import { PixelBuddySprite, TierCreatureSprite } from './PixelSprites';

const VERSUS_NAME_KEY = 'krillion_versus_name_v1';

function loadSavedName(fallbackDisplayName?: string | null): string {
  try {
    const raw = window.localStorage.getItem(VERSUS_NAME_KEY);
    if (raw && raw.trim().length > 0) return raw.trim().slice(0, 18);
  } catch {
    // ignore storage failures
  }
  if (fallbackDisplayName && fallbackDisplayName.trim().length > 0) {
    const firstWord = fallbackDisplayName.trim().split(/\s+/)[0] || fallbackDisplayName.trim();
    const cleaned = sanitizeDiverName(firstWord).slice(0, 18);
    if (cleaned) return cleaned;
  }
  const suffix = Math.floor(100 + Math.random() * 900);
  return `Diver-${suffix}`;
}

interface DerivedDiver {
  uid: string;
  name: string;
  skin: KrillSkinId;
  buddy: DiveBuddyId;
  score: number;
  depth: number;
  isHost: boolean;
  lockedIn: boolean;
  readyForNext: boolean;
}

export interface VersusArenaProps {
  selectedBuddy: DiveBuddyId;
  selectedSkin: KrillSkinId;
  colorblindSymbols: boolean;
  initialRoomCode?: string;
  onExit: () => void;
  onDepthChange: (depth: number, tier: RarityTierId | null, plunge: boolean) => void;
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class VersusErrorBoundary extends Component<
  { children: React.ReactNode; onExit: () => void },
  BoundaryState
> {
  state: BoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    let message = 'Something went sideways in the 1v1 arena.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) message = parsed.error;
    } catch {
      if (error?.message) message = error.message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('[Krillion 1v1 ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center px-4 text-center">
          <div className="w-full border-2 border-[#ff4f7b] bg-[#061524]/95 p-6 shadow-[0_0_28px_rgba(255,79,123,0.22)]">
            <AlertTriangle className="mx-auto h-9 w-9 text-[#ff4f7b]" />
            <h2 className="mt-3 font-pixel text-base tracking-[0.18em] text-white uppercase">
              DUEL CONNECTION INTERRUPTED
            </h2>
            <p className="mt-2 font-mono text-xs leading-relaxed text-[#9cc6db]">
              {this.state.message}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="cyan-box px-5 py-2.5 font-pixel text-xs tracking-[0.18em] text-white uppercase"
              >
                RETRY 1v1 LOBBY
              </button>
              <button
                type="button"
                onClick={this.props.onExit}
                className="border border-[#2a4f6b] bg-[#04101d] px-5 py-2.5 font-pixel text-xs tracking-[0.16em] text-[#8ab4cb] uppercase hover:border-[#43e8ff] hover:text-white"
              >
                SURFACE
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const VersusArenaInner: React.FC<VersusArenaProps> = ({
  selectedBuddy,
  selectedSkin,
  colorblindSymbols,
  initialRoomCode = '',
  onExit,
  onDepthChange,
}) => {
  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Lobby form state
  const [playerName, setPlayerName] = useState<string>(() => loadSavedName());
  const [selectedFormat, setSelectedFormat] = useState<VersusFormat>(5);
  const [joinCode, setJoinCode] = useState<string>(() => parseRoomCodeInput(initialRoomCode));

  // Real-time Firestore room state
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<FirestoreVersusRoom | null>(null);
  const [rounds, setRounds] = useState<FirestoreRoundRecord[]>([]);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Playing turn state
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rejectMsg, setRejectMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [lockedAnswer, setLockedAnswer] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastPhaseKeyRef = useRef<string>('');
  const lastTickSecRef = useRef<number>(99);
  const autoJoinedInitialRef = useRef<boolean>(false);
  const anonAttemptedRef = useRef<boolean>(false);

  // Guard refs so Host orchestration transitions fire AT MOST ONCE per state
  const quickMatchLaunchedRef = useRef<string>('');
  const resolvedRoundKeyRef = useRef<string>('');
  const advancedRoundKeyRef = useRef<string>('');

  const cleanDisplayName = sanitizeDiverName(playerName);

  // 1. Auth readiness gate: automatically sign in anonymously so players jump straight in with zero login screen
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (!active) return;
      if (firebaseUser) {
        setUser(firebaseUser);
        setAuthReady(true);
        setErrorMsg(null);
        if (firebaseUser.displayName) {
          setPlayerName((prev) => {
            try {
              const saved = window.localStorage.getItem(VERSUS_NAME_KEY);
              if (saved && saved.trim().length > 0) return prev;
            } catch {
              // ignore
            }
            return loadSavedName(firebaseUser.displayName);
          });
        }
        return;
      }

      if (!anonAttemptedRef.current) {
        anonAttemptedRef.current = true;
        void signInAnonymously(auth).catch((err) => {
          if (!active) return;
          console.error('[Krillion 1v1] Anonymous sign-in error:', err);
          const code = (err as { code?: string })?.code ?? '';
          setErrorMsg(
            code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
              ? 'Anonymous sign-in is still syncing in Firebase — click Retry or continue with Google.'
              : 'Could not connect guest session right now — click Retry to reconnect.'
          );
          setAuthReady(true);
        });
      } else {
        setUser(null);
        setAuthReady(true);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Persist display name
  useEffect(() => {
    try {
      const cleaned = playerName.trim().slice(0, 18);
      if (cleaned) window.localStorage.setItem(VERSUS_NAME_KEY, cleaned);
    } catch {
      // ignore storage failures
    }
  }, [playerName]);

  // 2. Auto-join invite link (?room=XXXXX) once signed in
  useEffect(() => {
    if (!authReady || !user || activeRoomCode) return;
    const cleanInvite = parseRoomCodeInput(initialRoomCode);
    if (cleanInvite.length < 4 || autoJoinedInitialRef.current) return;
    autoJoinedInitialRef.current = true;

    let cancelled = false;
    setBusyAction('joining');
    setErrorMsg(null);
    void joinVersusRoom({
      roomCode: cleanInvite,
      uid: user.uid,
      name: cleanDisplayName,
      skin: selectedSkin,
      buddy: selectedBuddy,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setActiveRoomCode(res.roomCode);
          soundEngine.playDiveStart();
        } else {
          setErrorMsg(res.error);
          soundEngine.playReject();
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMsg(err instanceof Error ? err.message : 'Could not join invite link.');
      })
      .finally(() => {
        if (!cancelled) setBusyAction(null);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, activeRoomCode, initialRoomCode, cleanDisplayName, selectedSkin, selectedBuddy]);

  // 3. Real-time Firestore listeners (strictly gated on authReady && user && activeRoomCode; NEVER write inside onSnapshot)
  useEffect(() => {
    if (!authReady || !user || !activeRoomCode) {
      setRoom(null);
      setRounds([]);
      return;
    }

    const unsubRoom = subscribeToRoom(
      activeRoomCode,
      (nextRoom) => {
        if (!nextRoom) {
          setRoom(null);
          setActiveRoomCode(null);
          setErrorMsg('Room was closed by the host.');
          return;
        }
        setRoom(nextRoom);
        setErrorMsg(null);
      },
      (err) => {
        console.error('[Krillion 1v1] Room listener error:', err);
        setErrorMsg('Lost sync with duel room. Try rejoining.');
      }
    );

    const unsubRounds = subscribeToRoomRounds(
      activeRoomCode,
      (list) => {
        setRounds(list);
      },
      (err) => {
        console.warn('[Krillion 1v1] Rounds listener warning:', err);
      }
    );

    return () => {
      unsubRoom();
      unsubRounds();
    };
  }, [authReady, user, activeRoomCode]);

  // Derive host/guest players
  const isHost = Boolean(room && user && room.hostUid === user.uid);

  const hostPlayer: DerivedDiver | null = useMemo(() => {
    if (!room) return null;
    return {
      uid: room.hostUid,
      name: room.hostName,
      skin: room.hostSkin,
      buddy: room.hostBuddy,
      score: room.hostScore,
      depth: room.hostDepth,
      isHost: true,
      lockedIn: room.hostLockedIn,
      readyForNext: room.hostReady,
    };
  }, [room]);

  const guestPlayer: DerivedDiver | null = useMemo(() => {
    if (!room || !room.guestUid) return null;
    return {
      uid: room.guestUid,
      name: room.guestName || 'Challenger',
      skin: room.guestSkin,
      buddy: room.guestBuddy,
      score: room.guestScore,
      depth: room.guestDepth,
      isHost: false,
      lockedIn: room.guestLockedIn,
      readyForNext: room.guestReady,
    };
  }, [room]);

  const me = useMemo<DerivedDiver | null>(() => {
    if (!user || !room) return null;
    if (room.hostUid === user.uid) return hostPlayer;
    if (room.guestUid === user.uid) return guestPlayer;
    return null;
  }, [user, room, hostPlayer, guestPlayer]);

  const opponent = useMemo<DerivedDiver | null>(() => {
    if (!user || !room) return null;
    if (room.hostUid === user.uid) return guestPlayer;
    if (room.guestUid === user.uid) return hostPlayer;
    return null;
  }, [user, room, hostPlayer, guestPlayer]);

  const playersList = useMemo(
    () => [hostPlayer, guestPlayer].filter((p): p is DerivedDiver => p !== null),
    [hostPlayer, guestPlayer]
  );

  const usedPromptTexts = useMemo(() => {
    const texts = rounds.map((r) => r.prompt.text);
    if (room?.currentPrompt?.text && !texts.includes(room.currentPrompt.text)) {
      texts.push(room.currentPrompt.text);
    }
    return texts;
  }, [rounds, room?.currentPrompt?.text]);

  // 4. Host Orchestration A: Auto-launch Quick Match as soon as a guest joins
  useEffect(() => {
    if (!room || !isHost) return;
    if (!room.isPublicQueue || room.phase !== 'LOBBY' || !room.guestUid) return;
    const launchKey = `${room.roomCode}-qm-start`;
    if (quickMatchLaunchedRef.current === launchKey) return;
    quickMatchLaunchedRef.current = launchKey;

    void launchNextRoundAsHost(room, []).catch((err) => {
      console.error('[Krillion 1v1] Quick match launch failed:', err);
      quickMatchLaunchedRef.current = '';
      setErrorMsg('Failed to start Quick Match — click Launch to retry.');
    });
  }, [room, isHost]);

  // 5. Host Orchestration B: Resolve PLAYING round (immediately when both lock in, or when timer expires)
  useEffect(() => {
    if (!room || !isHost || room.phase !== 'PLAYING') return;
    const roundKey = `${room.roomCode}-${room.roundNumber}`;

    const triggerResolve = () => {
      if (resolvedRoundKeyRef.current === roundKey) return;
      resolvedRoundKeyRef.current = roundKey;
      void resolveRoundAsHost(room).catch((err) => {
        console.error('[Krillion 1v1] Round resolve failed:', err);
        resolvedRoundKeyRef.current = '';
      });
    };

    if (room.hostLockedIn && room.guestLockedIn) {
      triggerResolve();
      return;
    }

    if (room.roundEndsAt > 0) {
      const waitMs = Math.max(0, room.roundEndsAt - Date.now()) + 350;
      const timerId = window.setTimeout(triggerResolve, waitMs);
      return () => window.clearTimeout(timerId);
    }
  }, [room, isHost]);

  // 6. Host Orchestration C: Advance from ROUND_REVEAL (when both ready, or when auto-advance timer expires)
  useEffect(() => {
    if (!room || !isHost || room.phase !== 'ROUND_REVEAL') return;
    const roundKey = `${room.roomCode}-${room.roundNumber}`;

    const triggerAdvance = () => {
      if (advancedRoundKeyRef.current === roundKey) return;
      advancedRoundKeyRef.current = roundKey;

      const shouldFinish = room.totalRounds > 0 && room.roundNumber >= room.totalRounds;
      const action = shouldFinish
        ? finishMatchAsHost(room)
        : launchNextRoundAsHost(room, usedPromptTexts);

      void action.catch((err) => {
        console.error('[Krillion 1v1] Round advance failed:', err);
        advancedRoundKeyRef.current = '';
      });
    };

    if (room.hostReady && room.guestReady) {
      triggerAdvance();
      return;
    }

    if (room.revealAutoAdvanceAt > 0) {
      const waitMs = Math.max(0, room.revealAutoAdvanceAt - Date.now()) + 350;
      const timerId = window.setTimeout(triggerAdvance, waitMs);
      return () => window.clearTimeout(timerId);
    }
  }, [room, isHost, usedPromptTexts]);

  // 7. Sync ocean backdrop, sounds, and local turn reset on phase/round transitions
  useEffect(() => {
    if (!room) {
      onDepthChange(0, null, false);
      lastPhaseKeyRef.current = '';
      return;
    }

    const phaseKey = `${room.roomCode}-${room.phase}-${room.roundNumber}`;
    if (phaseKey === lastPhaseKeyRef.current) return;
    lastPhaseKeyRef.current = phaseKey;

    if (room.phase === 'PLAYING') {
      setAnswer('');
      setSubmitting(false);
      setRejectMsg(null);
      setLockedAnswer(null);
      lastTickSecRef.current = PROMPT_TIMER_SECONDS;
      soundEngine.playDiveStart();
      onDepthChange(me?.depth ?? 0, null, true);
      window.setTimeout(() => inputRef.current?.focus(), 70);
    } else if (room.phase === 'ROUND_REVEAL' && room.lastRound && user) {
      const myRes =
        room.hostUid === user.uid ? room.lastRound.hostResult : room.lastRound.guestResult;
      const tier = myRes?.tier ?? 'missed';
      soundEngine.playTierResult(tier);
      onDepthChange(me?.depth ?? 0, tier, (myRes?.meters ?? 0) > 0);
    } else if (room.phase === 'LOBBY') {
      onDepthChange(0, null, false);
    }
  }, [room, user, me?.depth, onDepthChange]);

  // 8. Smooth countdown tick for round timer & reveal auto-advance
  useEffect(() => {
    if (!room) return;
    if (room.phase !== 'PLAYING' && room.phase !== 'ROUND_REVEAL') return;

    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      if (room.phase === 'PLAYING' && room.roundEndsAt > 0 && !me?.lockedIn) {
        const secs = Math.max(0, Math.ceil((room.roundEndsAt - now) / 1000));
        if (secs <= 5 && secs > 0 && secs !== lastTickSecRef.current) {
          lastTickSecRef.current = secs;
          soundEngine.playTick(true);
        }
      }
    }, 150);

    return () => window.clearInterval(id);
  }, [room, me?.lockedIn]);

  // 9. Keyboard shortcut: Enter on ROUND_REVEAL marks ready
  const handleReadyNext = useCallback(() => {
    if (!room || !user || me?.readyForNext) return;
    void markReadyForNext(room, user.uid).catch((err) => {
      console.error('[Krillion 1v1] Ready error:', err);
    });
  }, [room, user, me?.readyForNext]);

  useEffect(() => {
    if (room?.phase !== 'ROUND_REVEAL' || me?.readyForNext) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleReadyNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room?.phase, me?.readyForNext, handleReadyNext]);

  // Auth retry / fallback handlers (only shown if automatic guest session fails)
  const handleRetryGuestSession = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInAnonymously(auth);
      soundEngine.playDiveStart();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      setErrorMsg(
        code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
          ? 'Anonymous sign-in is not active on this Firebase project yet — double-check it is enabled and saved in Firebase Console, or use Google below.'
          : 'Still having trouble starting a guest session. Try again or use Google below.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
      soundEngine.playDiveStart();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg('Sign-in popup was closed.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('Browser blocked the popup — please allow popups for this site.');
      } else {
        setErrorMsg('Could not sign in with Google right now. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  // Lobby & Match Action Handlers
  const handleQuickMatch = async () => {
    if (!user || busyAction) return;
    setBusyAction('quickmatch');
    setErrorMsg(null);
    soundEngine.playDiveStart();
    try {
      const res = await findOrCreateQuickMatch({
        uid: user.uid,
        name: cleanDisplayName,
        skin: selectedSkin,
        buddy: selectedBuddy,
      });
      setActiveRoomCode(res.roomCode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Quick Match failed — try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateRoom = async () => {
    if (!user || busyAction) return;
    setBusyAction('create');
    setErrorMsg(null);
    soundEngine.playDiveStart();
    try {
      const code = await createVersusRoom({
        uid: user.uid,
        name: cleanDisplayName,
        skin: selectedSkin,
        buddy: selectedBuddy,
        totalRounds: selectedFormat,
        isPublicQueue: false,
      });
      setActiveRoomCode(code);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create room — try again.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || busyAction) return;
    const code = parseRoomCodeInput(joinCode);
    if (code.length < 4) {
      setErrorMsg('Enter a 5-character room code to join.');
      return;
    }
    setJoinCode(code);
    setBusyAction('join');
    setErrorMsg(null);
    soundEngine.playDiveStart();
    try {
      const res = await joinVersusRoom({
        roomCode: code,
        uid: user.uid,
        name: cleanDisplayName,
        skin: selectedSkin,
        buddy: selectedBuddy,
      });
      if (res.ok) {
        setActiveRoomCode(res.roomCode);
      } else {
        setErrorMsg(res.error);
        soundEngine.playReject();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not join room.');
      soundEngine.playReject();
    } finally {
      setBusyAction(null);
    }
  };

  const handleChangeFormat = (fmt: VersusFormat) => {
    setSelectedFormat(fmt);
    if (room?.phase === 'LOBBY' && isHost) {
      void setRoomFormat(room.roomCode, fmt).catch((err) => {
        console.error('[Krillion 1v1] Set format failed:', err);
      });
    }
  };

  const handleStartDuel = async () => {
    if (!room || !isHost || !room.guestUid || busyAction) return;
    setBusyAction('start');
    setErrorMsg(null);
    try {
      await launchNextRoundAsHost(room, []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to launch duel.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room || !user || submitting || me?.lockedIn) return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setRejectMsg(null);
    try {
      const res = await submitVersusAnswer({
        room,
        uid: user.uid,
        name: cleanDisplayName,
        rawAnswer: trimmed,
      });
      if (res.ok) {
        setLockedAnswer(res.canonicalName);
        soundEngine.playDiveStart();
      } else {
        soundEngine.playReject();
        setRejectMsg(res.reason);
        setShakeKey((k) => k + 1);
        setAnswer('');
        window.setTimeout(() => inputRef.current?.focus(), 40);
      }
    } catch (err) {
      soundEngine.playReject();
      setRejectMsg(
        err instanceof Error ? err.message : 'Judge connection hiccup — hit Drop again!'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSkipRound = async () => {
    if (!room || !user || submitting || me?.lockedIn) return;
    setSubmitting(true);
    setRejectMsg(null);
    try {
      await skipVersusRound({
        room,
        uid: user.uid,
        name: cleanDisplayName,
      });
      setLockedAnswer('Skipped');
    } catch (err) {
      setRejectMsg(err instanceof Error ? err.message : 'Could not skip round.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEndEndless = async () => {
    if (!room || room.totalRounds !== 0 || room.phase !== 'ROUND_REVEAL') return;
    try {
      await endEndlessMatch(room);
    } catch (err) {
      console.error('[Krillion 1v1] End endless failed:', err);
    }
  };

  const handleLeaveRoomToLobby = async () => {
    if (room && user) {
      await leaveOrForfeitRoom(room, user.uid, cleanDisplayName).catch(() => undefined);
    }
    setActiveRoomCode(null);
    setRoom(null);
    setRounds([]);
    setErrorMsg(null);
    setBusyAction(null);
    onDepthChange(0, null, false);
  };

  const handleSurfaceExit = async () => {
    if (room && user && room.phase !== 'MATCH_OVER') {
      await leaveOrForfeitRoom(room, user.uid, cleanDisplayName).catch(() => undefined);
    }
    onExit();
  };

  const handleCopy = async (kind: 'code' | 'link') => {
    if (!room) return;
    const text =
      kind === 'code'
        ? room.roomCode
        : `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const secondsLeft = useMemo(() => {
    if (!room?.roundEndsAt) return PROMPT_TIMER_SECONDS;
    return Math.max(0, Math.ceil((room.roundEndsAt - nowMs) / 1000));
  }, [room?.roundEndsAt, nowMs]);

  const revealSecondsLeft = useMemo(() => {
    if (!room?.revealAutoAdvanceAt) return 0;
    return Math.max(0, Math.ceil((room.revealAutoAdvanceAt - nowMs) / 1000));
  }, [room?.revealAutoAdvanceAt, nowMs]);

  const oxygenPct = Math.max(0, Math.min(100, (secondsLeft / PROMPT_TIMER_SECONDS) * 100));
  const urgentAir = secondsLeft <= 6;

  const isMatchActive =
    room &&
    (room.phase === 'GENERATING' ||
      room.phase === 'PLAYING' ||
      room.phase === 'ROUND_REVEAL');

  const formatLabel = (fmt: VersusFormat) => (fmt === 0 ? 'ENDLESS ∞' : `${fmt} ROUNDS`);

  const getSquareColor = (tier: RarityTierId) =>
    tier === 'missed' ? '#334e68' : TIERS[tier].color;

  const getRoundResultForUid = (
    rec: { hostResult: FirestoreSubmission; guestResult: FirestoreSubmission },
    uid: string
  ): FirestoreSubmission | null => {
    if (rec.hostResult.uid === uid) return rec.hostResult;
    if (rec.guestResult.uid === uid) return rec.guestResult;
    return null;
  };

  const displayHistory: Array<{
    roundNumber: number;
    prompt: FirestoreRoundRecord['prompt'];
    hostResult: FirestoreSubmission;
    guestResult: FirestoreSubmission;
  }> = useMemo(() => {
    if (rounds.length > 0) return rounds;
    if (room?.lastRound) return [room.lastRound];
    return [];
  }, [rounds, room?.lastRound]);

  const isScanningQuickMatch = Boolean(
    room && room.phase === 'LOBBY' && room.isPublicQueue && !room.guestUid
  );

  return (
    <div className="relative flex min-h-dvh w-full flex-col">
      {/* ==================== TOP FLOATING 1v1 SPLIT HUD ==================== */}
      {isMatchActive && room && (
        <header className="fixed left-1/2 top-0 z-20 flex w-full max-w-3xl -translate-x-1/2 items-start justify-between gap-2 px-3 sm:gap-5 sm:px-6">
          {/* YOU Scoreboard */}
          <div className="min-w-[116px] flex-1 border-x border-b border-[#43e8ff]/55 bg-[#061526]/88 px-3 py-2 backdrop-blur-xs sm:max-w-[210px] sm:px-4">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-mono text-[10px] font-bold tracking-wider text-[#43e8ff] uppercase">
                {me?.name ?? 'YOU'} (YOU)
              </span>
              {room.phase === 'PLAYING' && me?.lockedIn && (
                <Lock className="h-3 w-3 shrink-0 text-[#34d399]" />
              )}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-pixel text-base leading-none text-[#43e8ff] drop-shadow-[0_0_8px_rgba(67,232,255,0.5)] tabular-nums sm:text-lg">
                {me?.score ?? 0}
              </span>
              <span className="font-mono text-[10px] text-[#8ab4cb] tabular-nums">
                -{(me?.depth ?? 0).toLocaleString()}m
              </span>
            </div>
          </div>

          {/* Center Round Progress */}
          <div className="flex flex-col items-center pt-2 text-center">
            <div className="flex items-center gap-1">
              {room.totalRounds > 0 ? (
                Array.from({ length: room.totalRounds }).map((_, idx) => {
                  const rec = displayHistory[idx];
                  const myRec = rec && user ? getRoundResultForUid(rec, user.uid) : null;
                  const isCurrent = idx + 1 === room.roundNumber;
                  return (
                    <div
                      key={idx}
                      className="h-2.5 w-2.5 transition-all"
                      style={{
                        backgroundColor: myRec
                          ? getSquareColor(myRec.tier)
                          : isCurrent
                            ? '#ff4f7b'
                            : 'rgba(42, 72, 98, 0.55)',
                        boxShadow: isCurrent ? '0 0 8px rgba(255,79,123,0.8)' : undefined,
                      }}
                    />
                  );
                })
              ) : (
                <>
                  {displayHistory.slice(-5).map((rec) => {
                    const myRec = user ? getRoundResultForUid(rec, user.uid) : null;
                    return (
                      <div
                        key={rec.roundNumber}
                        className="h-2.5 w-2.5"
                        style={{
                          backgroundColor: myRec ? getSquareColor(myRec.tier) : '#334e68',
                        }}
                      />
                    );
                  })}
                  <div
                    className="h-2.5 w-2.5"
                    style={{
                      backgroundColor: '#ff4f7b',
                      boxShadow: '0 0 8px rgba(255,79,123,0.8)',
                    }}
                  />
                </>
              )}
            </div>
            <div className="mt-1.5 font-mono text-[9px] tracking-[0.2em] text-[#9cc6db] uppercase tabular-nums">
              {room.totalRounds > 0
                ? `ROUND ${room.roundNumber} OF ${room.totalRounds}`
                : `ROUND #${room.roundNumber} · ∞`}
            </div>
            <div className="mt-0.5 flex items-center gap-2 font-mono text-[8px] tracking-[0.2em] text-[#ff7b9c] uppercase">
              <span>1v1 DUEL · {room.roomCode}</span>
              <button
                type="button"
                onClick={handleLeaveRoomToLobby}
                className="underline decoration-[#ff7b9c]/50 transition hover:text-white"
              >
                FORFEIT
              </button>
            </div>
          </div>

          {/* OPPONENT Scoreboard */}
          <div className="min-w-[116px] flex-1 border-x border-b border-[#ff4f7b]/55 bg-[#061526]/88 px-3 py-2 text-right backdrop-blur-xs sm:max-w-[210px] sm:px-4">
            <div className="flex items-center justify-between gap-1">
              {room.phase === 'PLAYING' && (
                <span
                  className={`font-mono text-[9px] tracking-wider uppercase ${
                    opponent?.lockedIn ? 'text-[#34d399]' : 'text-[#8ab4cb]'
                  }`}
                >
                  {opponent?.lockedIn ? 'LOCKED!' : 'TYPING...'}
                </span>
              )}
              <span className="ml-auto truncate font-mono text-[10px] font-bold tracking-wider text-[#ff7b9c] uppercase">
                {opponent?.name ?? 'OPPONENT'}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="font-mono text-[10px] text-[#8ab4cb] tabular-nums">
                -{(opponent?.depth ?? 0).toLocaleString()}m
              </span>
              <span className="font-pixel text-base leading-none text-[#ff4f7b] drop-shadow-[0_0_8px_rgba(255,79,123,0.5)] tabular-nums sm:text-lg">
                {opponent?.score ?? 0}
              </span>
            </div>
          </div>
        </header>
      )}

      {/* ==================== MAIN CONTENT SWITCHER ==================== */}
      <AnimatePresence mode="wait">
        {/* 0. AUTH LOADING OR GOOGLE SIGN-IN GATE */}
        {(!authReady || !user) && (
          <motion.section
            key="versus-auth"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22 }}
            className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 pb-10 pt-16"
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-2 border border-[#2a4f6b] bg-[#061524]/90 px-3 py-2 font-mono text-[11px] tracking-wider text-[#9cc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Surface</span>
              </button>

              <div className="flex items-center gap-2 font-pixel text-xs tracking-[0.2em] text-[#ff4f7b] uppercase">
                <Swords className="h-4 w-4" />
                <span>1v1 VERSUS ARENA</span>
              </div>
            </div>

            <div className="border-2 border-[#43e8ff] bg-[#061524]/92 p-6 text-center shadow-[0_0_32px_rgba(67,232,255,0.18)] backdrop-blur-xs">
              {!authReady ? (
                <div className="flex flex-col items-center py-6">
                  <Loader2 className="h-8 w-8 animate-spin text-[#43e8ff]" />
                  <p className="mt-3 font-mono text-xs text-[#8bb7cf]">
                    Connecting to live 1v1 arena...
                  </p>
                </div>
              ) : (
                <>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#43e8ff]/50 bg-[#081c30]">
                    <PixelBuddySprite id={selectedBuddy} size={40} />
                  </div>
                  <h1 className="mt-4 font-pixel text-xl tracking-[0.18em] text-white uppercase sm:text-2xl">
                    GUEST SESSION PAUSED
                  </h1>
                  <p className="mx-auto mt-2.5 max-w-md font-mono text-xs leading-relaxed text-[#8bb7cf]">
                    We tried starting an instant no-login 1v1 session, but Firebase didn&apos;t
                    connect yet.
                  </p>
                  {errorMsg && (
                    <div className="mt-4 border border-[#ff4f7b] bg-[#2a0c1a]/90 px-3.5 py-2 font-mono text-xs text-[#ff9bb4]">
                      {errorMsg}
                    </div>
                  )}
                  <div className="mt-6 flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={handleRetryGuestSession}
                      disabled={signingIn}
                      className="cyan-box inline-flex w-full items-center justify-center gap-3 px-6 py-3.5 font-pixel text-xs tracking-[0.2em] text-white uppercase transition disabled:opacity-50"
                    >
                      {signingIn ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#43e8ff]" />
                      ) : (
                        <Zap className="h-4 w-4 text-[#43e8ff]" />
                      )}
                      <span>{signingIn ? 'CONNECTING...' : 'RETRY INSTANT GUEST DIVE ▼'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={signingIn}
                      className="inline-flex w-full items-center justify-center gap-2 border border-[#2a4f6b] bg-[#04101d] px-4 py-2.5 font-mono text-[11px] tracking-wider text-[#8bb7cf] uppercase transition hover:border-[#43e8ff] hover:text-white disabled:opacity-50"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Or Sign In With Google</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.section>
        )}

        {/* 1. ENTRY LOBBY (Ready, not yet in a room) */}
        {authReady && user && !room && (
          <motion.section
            key="versus-entry"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22 }}
            className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 pb-10 pt-16"
          >
            {/* Header Row */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSurfaceExit}
                className="inline-flex items-center gap-2 border border-[#2a4f6b] bg-[#061524]/90 px-3 py-2 font-mono text-[11px] tracking-wider text-[#9cc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Surface</span>
              </button>

              <div className="flex items-center gap-2 font-pixel text-xs tracking-[0.2em] text-[#ff4f7b] uppercase">
                <Swords className="h-4 w-4" />
                <span>1v1 VERSUS ARENA</span>
              </div>
            </div>

            {/* Main Lobby Console */}
            <div className="border-2 border-[#43e8ff] bg-[#061524]/92 p-5 shadow-[0_0_32px_rgba(67,232,255,0.18)] backdrop-blur-xs sm:p-6">
              <div className="mb-5 text-center">
                <h1 className="font-pixel text-2xl tracking-[0.18em] text-white uppercase sm:text-3xl">
                  HEAD-TO-HEAD DIVE
                </h1>
                <p className="mt-2 font-mono text-xs text-[#8bb7cf]">
                  Same AI-crafted prompt · 25s timer · rarer valid answer sinks deeper
                </p>
              </div>

              {/* Diver Callsign Input */}
              <div className="mb-5 flex items-center gap-3 border border-[#214766] bg-[#04101d]/90 px-3.5 py-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#43e8ff]/40 bg-[#081c30]">
                  <PixelBuddySprite id={selectedBuddy} size={30} />
                </div>
                <div className="flex-1">
                  <label
                    htmlFor="versus-callsign"
                    className="block font-mono text-[9px] tracking-[0.22em] text-[#7ea7bf] uppercase"
                  >
                    DIVER CALLSIGN
                  </label>
                  <input
                    id="versus-callsign"
                    type="text"
                    value={playerName}
                    maxLength={18}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter callsign..."
                    className="mt-0.5 w-full bg-transparent font-mono text-sm font-bold text-white placeholder-[#4b728c] focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="mb-4 border border-[#ff4f7b] bg-[#2a0c1a]/90 px-3.5 py-2 font-mono text-xs text-[#ff9bb4]">
                  {errorMsg}
                </div>
              )}

              {/* Quick Match CTA */}
              <button
                type="button"
                onClick={handleQuickMatch}
                disabled={Boolean(busyAction)}
                className="cyan-box group mb-5 flex w-full items-center justify-center gap-3 px-6 py-4 font-pixel text-sm tracking-[0.2em] text-white uppercase transition disabled:opacity-50"
              >
                {busyAction === 'quickmatch' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#43e8ff]" />
                ) : (
                  <Zap className="h-4 w-4 text-[#43e8ff]" />
                )}
                <span>
                  {busyAction === 'quickmatch' ? 'SEARCHING TRENCH...' : 'QUICK MATCH 1v1'}
                </span>
                <span className="text-xs transition-transform group-hover:translate-y-0.5">
                  ▼
                </span>
              </button>

              {/* Private Room Create / Join Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Create Private Room */}
                <div className="flex flex-col justify-between border border-[#244e6e] bg-[#071a2d]/90 p-4">
                  <div>
                    <div className="flex items-center gap-2 font-pixel text-xs tracking-widest text-[#43e8ff] uppercase">
                      <Users className="h-3.5 w-3.5" />
                      <span>CREATE PRIVATE ROOM</span>
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] text-[#7eaac2]">
                      Get a 5-letter room code to challenge a friend live.
                    </p>

                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      {([5, 7, 0] as VersusFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => handleChangeFormat(fmt)}
                          className={`border px-1.5 py-1.5 font-mono text-[10px] tracking-wider uppercase transition ${
                            selectedFormat === fmt
                              ? 'border-[#43e8ff] bg-[#103452] font-bold text-white'
                              : 'border-[#1f4460] bg-[#04101d] text-[#7ea7bf] hover:border-[#43e8ff]/50'
                          }`}
                        >
                          {fmt === 0 ? '∞ ENDLESS' : `${fmt} RDS`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    disabled={Boolean(busyAction)}
                    className="mt-4 w-full border-2 border-[#34d399] bg-[#072622] px-4 py-2.5 font-pixel text-[11px] tracking-[0.18em] text-[#7df2c4] uppercase transition hover:bg-[#34d399] hover:text-[#04121d] disabled:opacity-45"
                  >
                    {busyAction === 'create' ? 'CREATING...' : 'CREATE ROOM ▼'}
                  </button>
                </div>

                {/* Join Private Room */}
                <form
                  onSubmit={handleJoinRoom}
                  className="flex flex-col justify-between border border-[#244e6e] bg-[#071a2d]/90 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2 font-pixel text-xs tracking-widest text-[#ff7b9c] uppercase">
                      <Swords className="h-3.5 w-3.5" />
                      <span>JOIN WITH CODE</span>
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] text-[#7eaac2]">
                      Paste a room code or full invite link to drop in.
                    </p>

                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) => {
                        setJoinCode(parseRoomCodeInput(e.target.value));
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="E.G. K7M4P"
                      className="mt-3 w-full border border-[#2a5475] bg-[#04101d] px-3 py-2 text-center font-pixel text-sm tracking-[0.25em] text-white uppercase placeholder-[#466c85] focus:border-[#ff4f7b] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={Boolean(busyAction) || joinCode.trim().length < 4}
                    className="mt-4 w-full border-2 border-[#ff4f7b] bg-[#260d1c] px-4 py-2.5 font-pixel text-[11px] tracking-[0.18em] text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white disabled:opacity-45"
                  >
                    {busyAction === 'join' ? 'JOINING...' : 'JOIN DUEL ▼'}
                  </button>
                </form>
              </div>
            </div>
          </motion.section>
        )}

        {/* 2A. QUICK MATCH SCANNING LOBBY */}
        {room && isScanningQuickMatch && (
          <motion.section
            key="versus-quickmatch-wait"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22 }}
            className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 pb-10 pt-16"
          >
            <div className="border-2 border-[#43e8ff] bg-[#061524]/92 p-6 text-center shadow-[0_0_32px_rgba(67,232,255,0.2)] backdrop-blur-xs">
              <div className="flex items-center justify-center gap-2 font-pixel text-sm tracking-[0.2em] text-[#43e8ff] uppercase">
                <Radio className="h-4 w-4 animate-pulse" />
                <span>SCANNING TRENCH FOR OPPONENT...</span>
              </div>
              <p className="mt-3 font-mono text-xs leading-relaxed text-[#8bb7cf]">
                Waiting for another live diver to enter Quick Match. The duel launches
                automatically the instant someone connects!
              </p>

              <div className="mt-4 border border-[#214766] bg-[#04101d] px-4 py-3">
                <div className="font-mono text-[10px] tracking-[0.22em] text-[#7ea7bf] uppercase">
                  OR INVITE A FRIEND DIRECTLY
                </div>
                <div className="mt-1 font-pixel text-xl tracking-[0.3em] text-[#43e8ff]">
                  {room.roomCode}
                </div>
                <div className="mt-2.5 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('link')}
                    className="inline-flex items-center gap-1.5 border border-[#2d5e82] bg-[#081f33] px-3 py-1.5 font-mono text-[10px] tracking-wider text-[#cbeeff] uppercase transition hover:border-[#43e8ff]"
                  >
                    {copiedType === 'link' ? (
                      <Check className="h-3.5 w-3.5 text-[#34d399]" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedType === 'link' ? 'Copied Link!' : 'Copy Invite Link'}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLeaveRoomToLobby}
                className="mt-5 border border-[#ff4f7b]/70 bg-[#1a0c18] px-5 py-2 font-mono text-[11px] tracking-widest text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white"
              >
                Cancel Search
              </button>
            </div>
          </motion.section>
        )}

        {/* 2B. PRIVATE ROOM WAITING LOBBY */}
        {room && room.phase === 'LOBBY' && !isScanningQuickMatch && (
          <motion.section
            key="versus-lobby"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22 }}
            className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 pb-10 pt-16"
          >
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={handleLeaveRoomToLobby}
                className="inline-flex items-center gap-2 border border-[#2a4f6b] bg-[#061524]/90 px-3 py-2 font-mono text-[11px] tracking-wider text-[#9cc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Leave Room</span>
              </button>

              <span className="font-mono text-[11px] tracking-[0.2em] text-[#43e8ff] uppercase">
                {room.isPublicQueue ? 'QUICK MATCH LOBBY' : 'PRIVATE DUEL LOBBY'}
              </span>
            </div>

            <div className="border-2 border-[#43e8ff] bg-[#061524]/92 p-5 shadow-[0_0_32px_rgba(67,232,255,0.2)] backdrop-blur-xs sm:p-6">
              {/* Room Code Banner */}
              <div className="border border-[#254e70] bg-[#04101d] p-4 text-center">
                <div className="font-mono text-[10px] tracking-[0.26em] text-[#7ea7bf] uppercase">
                  SHARE ROOM CODE
                </div>
                <div className="mt-2 font-pixel text-3xl tracking-[0.35em] text-[#43e8ff] drop-shadow-[0_0_12px_rgba(67,232,255,0.5)] sm:text-4xl">
                  {room.roomCode}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy('code')}
                    className="inline-flex items-center gap-1.5 border border-[#2d5e82] bg-[#081f33] px-3 py-1.5 font-mono text-[10px] tracking-wider text-[#cbeeff] uppercase transition hover:border-[#43e8ff]"
                  >
                    {copiedType === 'code' ? (
                      <Check className="h-3.5 w-3.5 text-[#34d399]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedType === 'code' ? 'Copied Code!' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('link')}
                    className="inline-flex items-center gap-1.5 border border-[#2d5e82] bg-[#081f33] px-3 py-1.5 font-mono text-[10px] tracking-wider text-[#cbeeff] uppercase transition hover:border-[#43e8ff]"
                  >
                    {copiedType === 'link' ? (
                      <Check className="h-3.5 w-3.5 text-[#34d399]" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {copiedType === 'link' ? 'Copied Invite Link!' : 'Copy Invite Link'}
                    </span>
                  </button>
                </div>
              </div>

              {room.notice && (
                <div className="mt-3 border border-[#facc15]/50 bg-[#1f1a08] px-3 py-2 text-center font-mono text-[11px] text-[#fde047]">
                  {room.notice}
                </div>
              )}

              {errorMsg && (
                <div className="mt-3 border border-[#ff4f7b] bg-[#2a0c1a]/90 px-3 py-2 text-center font-mono text-[11px] text-[#ff9bb4]">
                  {errorMsg}
                </div>
              )}

              {/* Duel Format Row */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-[#1d405c] bg-[#071a2d]/85 px-3.5 py-2.5">
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#8ab4cb] uppercase">
                  MATCH LENGTH
                </span>
                {isHost ? (
                  <div className="flex items-center gap-1.5">
                    {([5, 7, 0] as VersusFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => handleChangeFormat(fmt)}
                        className={`border px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase transition ${
                          room.totalRounds === fmt
                            ? 'border-[#43e8ff] bg-[#103452] font-bold text-white'
                            : 'border-[#1f4460] bg-[#04101d] text-[#7ea7bf] hover:border-[#43e8ff]/50'
                        }`}
                      >
                        {formatLabel(fmt)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="font-mono text-xs font-bold text-[#43e8ff]">
                    {formatLabel(room.totalRounds)}
                  </span>
                )}
              </div>

              {/* 2 Diver Slots */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {playersList.map((p) => {
                  const isMe = user && p.uid === user.uid;
                  return (
                    <div
                      key={p.uid}
                      className={`flex items-center gap-3 border-2 p-3.5 ${
                        isMe
                          ? 'border-[#43e8ff] bg-[#0a2339]'
                          : 'border-[#ff4f7b] bg-[#210d1b]'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-white/15 bg-[#04101d]">
                        <PixelBuddySprite id={p.buddy} size={36} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-pixel text-xs text-white">
                            {p.name}
                          </span>
                          {p.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-[#facc15]" />}
                        </div>
                        <div className="mt-1 font-mono text-[10px] tracking-wider text-[#8bb7cf] uppercase">
                          {isMe ? 'YOU · READY' : 'CHALLENGER · READY'}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {playersList.length < 2 && (
                  <div className="flex items-center gap-3 border-2 border-dashed border-[#2b5270] bg-[#051423]/70 p-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#244661] bg-[#04101d]">
                      <Loader2 className="h-5 w-5 animate-spin text-[#43e8ff]" />
                    </div>
                    <div>
                      <div className="font-pixel text-xs text-[#7ea7bf]">WAITING...</div>
                      <div className="mt-1 font-mono text-[10px] text-[#5e859e]">
                        Send the room code to a friend
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Start Button */}
              <div className="mt-5">
                {isHost ? (
                  <button
                    type="button"
                    onClick={handleStartDuel}
                    disabled={playersList.length < 2 || busyAction === 'start'}
                    className="cyan-box flex w-full items-center justify-center gap-3 px-6 py-4 font-pixel text-sm tracking-[0.2em] text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busyAction === 'start' ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#43e8ff]" />
                    ) : (
                      <Swords className="h-4 w-4 text-[#43e8ff]" />
                    )}
                    <span>
                      {playersList.length < 2
                        ? 'WAITING FOR CHALLENGER...'
                        : busyAction === 'start'
                          ? 'LAUNCHING...'
                          : 'LAUNCH 1v1 DUEL ▼'}
                    </span>
                  </button>
                ) : (
                  <div className="border border-[#2b5270] bg-[#071a2d] py-3.5 text-center font-mono text-xs tracking-wider text-[#9cc6db] uppercase">
                    Waiting for host to launch the dive...
                  </div>
                )}
              </div>
            </div>
          </motion.section>
        )}

        {/* 3. GENERATING PROMPT INTERSTITIAL */}
        {room && room.phase === 'GENERATING' && (
          <motion.section
            key={`versus-gen-${room.roundNumber}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 py-24 text-center"
          >
            <Loader2 className="h-10 w-10 animate-spin text-[#43e8ff]" />
            <div className="mt-4 font-pixel text-lg tracking-[0.22em] text-white uppercase">
              ROUND {room.roundNumber}
            </div>
            <p className="mt-2 font-mono text-xs tracking-wider text-[#8bb7cf]">
              charting a fresh prompt from the deep...
            </p>
          </motion.section>
        )}

        {/* 4. ACTIVE 1v1 PLAYING ROUND */}
        {room && room.phase === 'PLAYING' && room.currentPrompt && (
          <motion.section
            key={`versus-play-${room.roundNumber}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22 }}
            className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 py-24 text-center"
          >
            {/* Oxygen Countdown Bar */}
            <div className="mb-5 w-full max-w-xs">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] tracking-[0.2em] uppercase">
                <span className="text-[#78a6bf]">OXYGEN</span>
                <span
                  className={`font-bold tabular-nums ${
                    urgentAir ? 'text-[#ff4f7b]' : 'text-[#43e8ff]'
                  }`}
                >
                  {secondsLeft}s
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-[#102b45]/80">
                <div
                  className="h-full transition-all duration-200 ease-linear"
                  style={{
                    width: `${oxygenPct}%`,
                    backgroundColor: urgentAir ? '#ff4f7b' : '#43e8ff',
                    boxShadow: urgentAir ? '0 0 8px #ff4f7b' : '0 0 8px #43e8ff',
                  }}
                />
              </div>
            </div>

            {/* Prompt Source Micro-Tag */}
            <div className="mb-2 inline-flex items-center gap-1.5 font-mono text-[9px] tracking-[0.22em] text-[#7eaac2] uppercase">
              <Sparkles className="h-3 w-3 text-[#43e8ff]" />
              <span>
                {room.currentPrompt.source === 'ai'
                  ? 'AI-GENERATED PROMPT'
                  : 'CURATED VAULT PROMPT'}
              </span>
            </div>

            {/* Prompt Title */}
            <h2 className="font-pixel text-2xl leading-snug tracking-wide text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-3xl">
              {room.currentPrompt.text}
            </h2>
            {room.currentPrompt.hint && (
              <p className="mt-2 font-mono text-xs text-[#7eaac2]">{room.currentPrompt.hint}</p>
            )}

            {/* Answer Input OR Locked-In Waiting Box */}
            {me?.lockedIn ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-8 w-full max-w-md border-2 border-[#34d399] bg-[#061c24]/90 px-5 py-5 text-center backdrop-blur-xs"
              >
                <div className="flex items-center justify-center gap-2 font-pixel text-xs tracking-[0.22em] text-[#34d399] uppercase">
                  <Lock className="h-4 w-4" />
                  <span>ANSWER LOCKED IN!</span>
                </div>
                {lockedAnswer && (
                  <div className="mt-2.5 font-mono text-base font-bold text-white">
                    “{lockedAnswer}”
                  </div>
                )}
                <div className="mt-3 flex items-center justify-center gap-2 font-mono text-xs text-[#8ab4cb]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#43e8ff]" />
                  <span>Waiting for {opponent?.name ?? 'opponent'} to lock in...</span>
                </div>
              </motion.div>
            ) : (
              <form
                key={shakeKey}
                onSubmit={handleSubmitAnswer}
                className={`mt-8 w-full max-w-md ${rejectMsg ? 'animate-shake' : ''}`}
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    ref={inputRef}
                    type="text"
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      if (rejectMsg) setRejectMsg(null);
                    }}
                    placeholder="type a rare answer..."
                    disabled={submitting}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    className={`w-full flex-1 border-2 bg-[#04101d]/85 px-4 py-3.5 text-center font-mono text-sm text-white placeholder-[#537e99] backdrop-blur-xs transition focus:outline-none sm:text-left sm:text-base ${
                      rejectMsg
                        ? 'border-[#ff4f7b]'
                        : 'border-[#2d5e82] focus:border-[#43e8ff]'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={submitting || !answer.trim()}
                    className="cyan-box inline-flex items-center justify-center gap-2 px-6 py-3.5 font-pixel text-xs tracking-[0.2em] whitespace-nowrap text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#43e8ff]" />
                        <span>JUDGING</span>
                      </>
                    ) : (
                      <span>DROP ▼</span>
                    )}
                  </button>
                </div>

                {rejectMsg ? (
                  <p className="mt-3 font-mono text-xs text-[#ff7b9c]">{rejectMsg}</p>
                ) : (
                  <p className="mt-3 font-mono text-[11px] text-[#648ea6]">
                    your answer stays hidden until both divers lock in
                  </p>
                )}

                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={handleSkipRound}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 border border-[#244e6e] bg-[#061524]/80 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.2em] text-[#8bb7cf] uppercase backdrop-blur-xs transition hover:border-[#43e8ff] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    <span>SKIP ROUND</span>
                  </button>
                </div>
              </form>
            )}
          </motion.section>
        )}

        {/* 5. SIDE-BY-SIDE ROUND REVEAL */}
        {room && room.phase === 'ROUND_REVEAL' && room.lastRound && (
          <motion.section
            key={`versus-reveal-${room.lastRound.roundNumber}`}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.24 }}
            className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-4 pb-28 pt-24 text-center"
          >
            {/* Round Verdict Banner */}
            <div className="mb-2 font-mono text-[10px] tracking-[0.22em] text-[#8ab4cb] uppercase">
              {room.lastRound.prompt.text}
            </div>

            <h2
              className="font-pixel text-xl tracking-[0.22em] uppercase sm:text-3xl"
              style={{
                color:
                  room.lastRound.winnerUid === user?.uid
                    ? '#34d399'
                    : room.lastRound.winnerUid === 'tie'
                      ? '#facc15'
                      : '#ff4f7b',
              }}
            >
              {room.lastRound.winnerUid === user?.uid
                ? 'YOU TOOK THE ROUND!'
                : room.lastRound.winnerUid === 'tie'
                  ? 'DEAD HEAT TIE!'
                  : `${opponent?.name ?? 'OPPONENT'} TOOK THE ROUND!`}
            </h2>

            {room.lastRound.sameAnswerClash && (
              <div className="mt-2 inline-flex items-center gap-1.5 border border-[#facc15] bg-[#2a2107]/90 px-3 py-1 font-pixel text-[10px] tracking-[0.18em] text-[#fde047] uppercase">
                <Zap className="h-3.5 w-3.5" />
                <span>SAME ANSWER CLASH!</span>
              </div>
            )}

            {/* Side-by-Side Comparison Cards */}
            <div className="mt-5 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {[me, opponent].map((player, idx) => {
                if (!player || !room.lastRound) return null;
                const res = getRoundResultForUid(room.lastRound, player.uid);
                if (!res) return null;
                const isMe = idx === 0;
                const isWinner = room.lastRound.winnerUid === player.uid;
                const tierColor = res.tier === 'missed' ? '#5b7694' : TIERS[res.tier].color;

                return (
                  <div
                    key={player.uid}
                    className={`flex flex-col items-center border-2 bg-[#061524]/92 p-5 backdrop-blur-xs ${
                      isWinner
                        ? 'border-[#34d399] shadow-[0_0_24px_rgba(52,211,153,0.22)]'
                        : isMe
                          ? 'border-[#43e8ff]/60'
                          : 'border-[#ff4f7b]/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between font-mono text-[10px] tracking-widest uppercase">
                      <span className={isMe ? 'text-[#43e8ff]' : 'text-[#ff7b9c]'}>
                        {player.name} {isMe ? '(YOU)' : ''}
                      </span>
                      {isWinner && <span className="font-bold text-[#34d399]">+ROUND WIN</span>}
                    </div>

                    <div className="my-3 flex h-14 items-center justify-center">
                      {res.tier !== 'missed' ? (
                        <div style={{ filter: `drop-shadow(0 0 12px ${tierColor})` }}>
                          <TierCreatureSprite tier={res.tier} size={48} />
                        </div>
                      ) : (
                        <span className="font-mono text-2xl text-[#4c6985]">—</span>
                      )}
                    </div>

                    <div
                      className="font-pixel text-sm tracking-[0.18em] uppercase sm:text-base"
                      style={{ color: tierColor }}
                    >
                      {res.tier === 'missed'
                        ? 'NOTHING LANDED'
                        : `${
                            colorblindSymbols ? `${TIERS[res.tier].symbol} ` : ''
                          }${TIERS[res.tier].label}`}
                    </div>

                    <div className="mt-2 font-mono text-base font-bold text-white">
                      {res.tier === 'missed' ? '—' : `“${res.canonicalName}”`}
                    </div>

                    <div className="mt-1.5 font-mono text-xs font-bold tabular-nums">
                      <span style={{ color: tierColor }}>+{res.points} PTS</span>
                      <span className="mx-1.5 text-[#5b7e96]">·</span>
                      <span className="text-[#d6efff]">sink {res.meters}m</span>
                    </div>

                    <p className="mt-2.5 font-mono text-[11px] leading-relaxed text-[#7ca4be]">
                      {res.reason}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Subtle Common vs Deep Gem */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-mono text-[10px] text-[#5c849e]">
              <span>common: {room.lastRound.prompt.samplePlankton}</span>
              <span>deep gem: {room.lastRound.prompt.sampleKrillion}</span>
            </div>

            {/* Bottom Floating Ready / Next Bar */}
            <div className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleReadyNext}
                disabled={Boolean(me?.readyForNext)}
                className="cyan-box inline-flex items-center justify-center gap-2.5 px-7 py-3.5 font-pixel text-xs tracking-[0.2em] whitespace-nowrap text-white uppercase transition disabled:opacity-65"
              >
                <span>
                  {me?.readyForNext
                    ? `READY (${(room.hostReady ? 1 : 0) + (room.guestReady ? 1 : 0)}/2)`
                    : room.totalRounds > 0 && room.roundNumber >= room.totalRounds
                      ? 'VIEW FINAL SCORE ▼'
                      : 'NEXT ROUND ▼'}
                </span>
                {revealSecondsLeft > 0 && (
                  <span className="font-mono text-[10px] text-[#9be8ff] tabular-nums">
                    ({revealSecondsLeft}s)
                  </span>
                )}
              </button>

              {room.totalRounds === 0 && room.roundNumber >= 1 && (
                <button
                  type="button"
                  onClick={handleEndEndless}
                  className="inline-flex items-center gap-1.5 border border-[#ff4f7b] bg-[#180a16]/95 px-4 py-3.5 font-pixel text-[10px] tracking-widest whitespace-nowrap text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Finish Duel</span>
                </button>
              )}
            </div>
          </motion.section>
        )}

        {/* 6. MATCH OVER DEBRIEF */}
        {room && room.phase === 'MATCH_OVER' && (
          <motion.section
            key="versus-gameover"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-4 pb-12 pt-16"
          >
            <div className="w-full border-2 border-[#43e8ff] bg-[#061524]/94 p-5 shadow-[0_0_36px_rgba(67,232,255,0.2)] backdrop-blur-xs sm:p-6">
              {/* Match Result Banner */}
              <div className="text-center">
                <div className="font-mono text-[10px] tracking-[0.26em] text-[#7ea7bf] uppercase">
                  1v1 DUEL COMPLETE · {displayHistory.length}{' '}
                  {displayHistory.length === 1 ? 'ROUND' : 'ROUNDS'}
                </div>
                <h2
                  className="mt-2 font-pixel text-3xl tracking-[0.24em] uppercase sm:text-4xl"
                  style={{
                    color:
                      room.winnerUid === user?.uid
                        ? '#34d399'
                        : room.winnerUid === 'tie'
                          ? '#facc15'
                          : '#ff4f7b',
                    textShadow:
                      room.winnerUid === user?.uid
                        ? '0 0 22px rgba(52,211,153,0.55)'
                        : '0 0 22px rgba(255,79,123,0.45)',
                  }}
                >
                  {room.winnerUid === user?.uid
                    ? 'VICTORY!'
                    : room.winnerUid === 'tie'
                      ? 'DRAW!'
                      : 'DEFEAT'}
                </h2>
                {room.notice && (
                  <p className="mt-2 font-mono text-xs text-[#fde047]">{room.notice}</p>
                )}
              </div>

              {/* Final Scorecards */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[me, opponent].map((p, idx) => {
                  if (!p) return null;
                  const isMe = idx === 0;
                  const isWinner = room.winnerUid === p.uid;
                  return (
                    <div
                      key={p.uid}
                      className={`flex items-center justify-between border-2 p-4 ${
                        isWinner
                          ? 'border-[#34d399] bg-[#072622]'
                          : isMe
                            ? 'border-[#43e8ff]/50 bg-[#081d31]'
                            : 'border-[#ff4f7b]/50 bg-[#1f0d1b]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <PixelBuddySprite id={p.buddy} size={36} />
                        <div>
                          <div className="flex items-center gap-1.5 font-pixel text-xs text-white">
                            <span>{p.name}</span>
                            {isWinner && <Crown className="h-3.5 w-3.5 text-[#facc15]" />}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[#8ab4cb]">
                            {isMe ? 'YOU' : 'OPPONENT'} · -{p.depth.toLocaleString()}m
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-pixel text-2xl text-white tabular-nums">
                          {p.score}
                        </div>
                        <div className="font-mono text-[9px] tracking-widest text-[#8ab4cb] uppercase">
                          POINTS
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Round-by-Round Breakdown */}
              {displayHistory.length > 0 && (
                <div className="mt-5 max-h-60 space-y-2 overflow-y-auto pr-1">
                  {displayHistory.map((rec) => {
                    const myR = me ? getRoundResultForUid(rec, me.uid) : null;
                    const opR = opponent ? getRoundResultForUid(rec, opponent.uid) : null;
                    return (
                      <div
                        key={rec.roundNumber}
                        className="border border-[#1c3d59] bg-[#04101d]/90 px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#7eaac2]">
                          <span className="truncate font-semibold text-[#cdeeff]">
                            #{rec.roundNumber} · {rec.prompt.text}
                          </span>
                          <span className="shrink-0 text-[9px] uppercase text-[#5c849e]">
                            {rec.prompt.source === 'ai' ? 'AI' : 'VAULT'}
                          </span>
                        </div>
                        <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono text-[11px]">
                          <div className="truncate">
                            <span className="text-[#43e8ff]">You: </span>
                            <span className="text-white">
                              {myR && myR.tier !== 'missed' ? myR.canonicalName : '—'}
                            </span>{' '}
                            <span
                              style={{
                                color: myR ? getSquareColor(myR.tier) : '#5b7694',
                              }}
                            >
                              (+{myR?.points ?? 0})
                            </span>
                          </div>
                          <div className="truncate text-right">
                            <span className="text-[#ff7b9c]">
                              {opponent?.name ?? 'Opp'}:{' '}
                            </span>
                            <span className="text-white">
                              {opR && opR.tier !== 'missed' ? opR.canonicalName : '—'}
                            </span>{' '}
                            <span
                              style={{
                                color: opR ? getSquareColor(opR.tier) : '#5b7694',
                              }}
                            >
                              (+{opR?.points ?? 0})
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleLeaveRoomToLobby}
                  className="cyan-box px-6 py-3 font-pixel text-xs tracking-[0.18em] text-white uppercase transition"
                >
                  NEW 1v1 DUEL ▼
                </button>

                <button
                  type="button"
                  onClick={onExit}
                  className="border border-[#2a4f6b] bg-[#061524] px-5 py-3 font-pixel text-xs tracking-[0.16em] text-[#8ab4cb] uppercase transition hover:border-[#43e8ff] hover:text-white"
                >
                  SURFACE
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};

export const VersusArena: React.FC<VersusArenaProps> = (props) => (
  <VersusErrorBoundary onExit={props.onExit}>
    <VersusArenaInner {...props} />
  </VersusErrorBoundary>
);
