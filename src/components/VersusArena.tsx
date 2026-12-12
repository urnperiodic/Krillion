import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { io, type Socket } from 'socket.io-client';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Flag,
  Link2,
  Loader2,
  Lock,
  Radio,
  RotateCcw,
  SkipForward,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { PROMPT_TIMER_SECONDS, TIERS } from '../data/ocean';
import type {
  DiveBuddyId,
  KrillSkinId,
  RarityTierId,
  VersusFormat,
  VersusRoomState,
} from '../types/game';
import { soundEngine } from '../utils/sound';
import { PixelBuddySprite, TierCreatureSprite } from './PixelSprites';

const VERSUS_NAME_KEY = 'krillion_versus_name_v1';
const VERSUS_CLIENT_ID_KEY = 'krillion_versus_client_id_v1';

function loadSavedName(): string {
  try {
    const raw = window.localStorage.getItem(VERSUS_NAME_KEY);
    if (raw && raw.trim().length > 0) return raw.trim().slice(0, 18);
  } catch {
    // ignore storage failures
  }
  const suffix = Math.floor(100 + Math.random() * 900);
  return `Diver-${suffix}`;
}

function getOrCreateClientId(): string {
  try {
    const existing = window.sessionStorage.getItem(VERSUS_CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `diver_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
        : `diver_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(VERSUS_CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `diver_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function parseRoomCodeInput(raw: string): string {
  const trimmed = raw.trim();
  const urlMatch = trimmed.match(/[?&]room=([A-Za-z0-9]{4,8})/i);
  if (urlMatch) {
    return urlMatch[1].toUpperCase();
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

interface VersusArenaProps {
  selectedBuddy: DiveBuddyId;
  selectedSkin: KrillSkinId;
  colorblindSymbols: boolean;
  initialRoomCode?: string;
  onExit: () => void;
  onDepthChange: (depth: number, tier: RarityTierId | null, plunge: boolean) => void;
}

export const VersusArena: React.FC<VersusArenaProps> = ({
  selectedBuddy,
  selectedSkin,
  colorblindSymbols,
  initialRoomCode = '',
  onExit,
  onDepthChange,
}) => {
  const [playerName, setPlayerName] = useState<string>(() => loadSavedName());
  const [selectedFormat, setSelectedFormat] = useState<VersusFormat>(5);
  const [joinCode, setJoinCode] = useState<string>(() => parseRoomCodeInput(initialRoomCode));

  const [mySocketId, setMySocketId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [inQueue, setInQueue] = useState(false);
  const [roomState, setRoomState] = useState<VersusRoomState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Playing turn state
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rejectMsg, setRejectMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [lockedAnswer, setLockedAnswer] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const clientIdRef = useRef<string>(getOrCreateClientId());
  const socketRef = useRef<Socket | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastPhaseKeyRef = useRef<string>('');
  const lastTickSecRef = useRef<number>(99);
  const activeRoomCodeRef = useRef<string | null>(null);
  const autoJoinedInitialRef = useRef<boolean>(false);
  const latestProfileRef = useRef({
    name: playerName,
    skin: selectedSkin,
    buddy: selectedBuddy,
  });

  useEffect(() => {
    latestProfileRef.current = {
      name: playerName.trim() || 'Deep Diver',
      skin: selectedSkin,
      buddy: selectedBuddy,
    };
  }, [playerName, selectedSkin, selectedBuddy]);

  useEffect(() => {
    activeRoomCodeRef.current = roomState?.roomCode ?? null;
  }, [roomState?.roomCode]);

  // Persist display name
  useEffect(() => {
    try {
      const cleaned = playerName.trim().slice(0, 18);
      if (cleaned) window.localStorage.setItem(VERSUS_NAME_KEY, cleaned);
    } catch {
      // ignore storage failures
    }
  }, [playerName]);

  // Connect Socket.IO when entering 1v1 Arena
  useEffect(() => {
    let connectFailures = 0;
    const socket = io({
      path: '/socket.io',
      transports: ['polling', 'websocket'],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      connectFailures = 0;
      setIsConnected(true);
      setMySocketId(socket.id ?? null);
      setErrorMsg(null);

      // 1. If we were already inside a room before a brief drop/tab switch, reattach seamlessly
      if (activeRoomCodeRef.current) {
        socket.emit(
          'versus:rejoin',
          {
            roomCode: activeRoomCodeRef.current,
            clientId: clientIdRef.current,
          },
          (res: { ok: boolean; error?: string }) => {
            if (res && !res.ok) {
              activeRoomCodeRef.current = null;
              setRoomState(null);
              if (res.error) setErrorMsg(res.error);
            }
          }
        );
        return;
      }

      // 2. If user opened an invite link (?room=XXXXX), auto-join immediately on first connect
      const cleanInvite = parseRoomCodeInput(initialRoomCode);
      if (cleanInvite.length >= 4 && !autoJoinedInitialRef.current) {
        autoJoinedInitialRef.current = true;
        const prof = latestProfileRef.current;
        socket.emit(
          'versus:join',
          {
            roomCode: cleanInvite,
            name: prof.name,
            skin: prof.skin,
            buddy: prof.buddy,
            clientId: clientIdRef.current,
          },
          (res: { ok: boolean; error?: string }) => {
            if (res && !res.ok && res.error) {
              setErrorMsg(res.error);
            }
          }
        );
      }
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', async (err) => {
      connectFailures += 1;
      setIsConnected(false);
      console.warn('[Krillion 1v1] Socket connect_error:', err?.message ?? err);
      if (connectFailures >= 3) {
        try {
          const probe = await fetch('/socket.io/?EIO=4&transport=polling', {
            credentials: 'same-origin',
          });
          const ct = probe.headers.get('content-type') ?? '';
          if (ct.includes('text/html') || probe.status === 404) {
            setErrorMsg(
              '1v1 Live Duels require the persistent Node Socket.IO server (serverless static hosts like Vercel only support Solo Endless Dive).'
            );
            return;
          }
        } catch {
          // ignore probe network error
        }
      }
      setErrorMsg('Reconnecting to the 1v1 duel server...');
    });

    socket.on('versus:queued', () => {
      setInQueue(true);
      setErrorMsg(null);
    });

    socket.on('versus:queue_cancelled', () => {
      setInQueue(false);
    });

    socket.on('versus:state', (nextState: VersusRoomState) => {
      setInQueue(false);
      setErrorMsg(null);
      activeRoomCodeRef.current = nextState.roomCode;
      setRoomState(nextState);
    });

    socket.on('versus:judging', () => {
      setSubmitting(true);
      setRejectMsg(null);
    });

    socket.on('versus:rejected', (payload: { reason?: string }) => {
      setSubmitting(false);
      soundEngine.playReject();
      setRejectMsg(payload.reason || "Doesn't fit the prompt — try another!");
      setShakeKey((k) => k + 1);
      setAnswer('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    });

    socket.on('versus:locked', (payload: { canonicalName?: string; answer?: string }) => {
      setSubmitting(false);
      setRejectMsg(null);
      setLockedAnswer(payload.canonicalName || payload.answer || '');
      soundEngine.playDiveStart();
    });

    socket.on('versus:error', (payload: { message?: string }) => {
      setErrorMsg(payload.message || 'Action could not be completed.');
    });

    return () => {
      activeRoomCodeRef.current = null;
      socket.emit('versus:leave');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [initialRoomCode]);

  // Derive myPlayer & opponentPlayer
  const me = useMemo(
    () => roomState?.players.find((p) => p.socketId === mySocketId) ?? null,
    [roomState, mySocketId]
  );
  const opponent = useMemo(
    () => roomState?.players.find((p) => p.socketId !== mySocketId) ?? null,
    [roomState, mySocketId]
  );

  // Sync ocean backdrop, sounds, and local turn reset on phase/round transitions
  useEffect(() => {
    if (!roomState) {
      onDepthChange(0, null, false);
      lastPhaseKeyRef.current = '';
      return;
    }

    const phaseKey = `${roomState.phase}-${roomState.roundNumber}`;
    if (phaseKey === lastPhaseKeyRef.current) return;
    lastPhaseKeyRef.current = phaseKey;

    if (roomState.phase === 'PLAYING') {
      setAnswer('');
      setSubmitting(false);
      setRejectMsg(null);
      setLockedAnswer(null);
      lastTickSecRef.current = PROMPT_TIMER_SECONDS;
      soundEngine.playDiveStart();
      onDepthChange(me?.depth ?? 0, null, true);
      window.setTimeout(() => inputRef.current?.focus(), 70);
    } else if (roomState.phase === 'ROUND_REVEAL' && roomState.lastRound && mySocketId) {
      const myRes = roomState.lastRound.results[mySocketId];
      const tier = myRes?.tier ?? 'missed';
      soundEngine.playTierResult(tier);
      onDepthChange(me?.depth ?? 0, tier, (myRes?.meters ?? 0) > 0);
    } else if (roomState.phase === 'LOBBY') {
      onDepthChange(0, null, false);
    }
  }, [roomState, mySocketId, me?.depth, onDepthChange]);

  // Smooth countdown tick for both round timer and reveal auto-advance
  useEffect(() => {
    if (!roomState) return;
    if (roomState.phase !== 'PLAYING' && roomState.phase !== 'ROUND_REVEAL') return;

    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      if (roomState.phase === 'PLAYING' && roomState.roundEndsAt && !me?.lockedIn) {
        const secs = Math.max(0, Math.ceil((roomState.roundEndsAt - now) / 1000));
        if (secs <= 5 && secs > 0 && secs !== lastTickSecRef.current) {
          lastTickSecRef.current = secs;
          soundEngine.playTick(true);
        }
      }
    }, 150);

    return () => window.clearInterval(id);
  }, [roomState, me?.lockedIn]);

  // Press Enter on ROUND_REVEAL to mark ready
  const handleReadyNext = useCallback(() => {
    socketRef.current?.emit('versus:next_ready');
  }, []);

  useEffect(() => {
    if (roomState?.phase !== 'ROUND_REVEAL' || me?.readyForNext) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleReadyNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roomState?.phase, me?.readyForNext, handleReadyNext]);

  const cleanDisplayName = playerName.trim() || 'Deep Diver';

  const handleQuickMatch = () => {
    if (!socketRef.current || !isConnected) return;
    setErrorMsg(null);
    soundEngine.playDiveStart();
    socketRef.current.emit('versus:quickmatch', {
      name: cleanDisplayName,
      skin: selectedSkin,
      buddy: selectedBuddy,
      clientId: clientIdRef.current,
    });
  };

  const handleCancelQueue = () => {
    socketRef.current?.emit('versus:cancel_queue');
    setInQueue(false);
  };

  const handleCreateRoom = () => {
    if (!socketRef.current || !isConnected) return;
    setErrorMsg(null);
    soundEngine.playDiveStart();
    socketRef.current.emit(
      'versus:create',
      {
        name: cleanDisplayName,
        skin: selectedSkin,
        buddy: selectedBuddy,
        totalRounds: selectedFormat,
        clientId: clientIdRef.current,
      },
      (res: { ok: boolean; roomCode?: string; error?: string }) => {
        if (res && !res.ok && res.error) {
          setErrorMsg(res.error);
        } else if (res?.roomCode) {
          activeRoomCodeRef.current = res.roomCode;
        }
      }
    );
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socketRef.current || !isConnected) return;
    const code = parseRoomCodeInput(joinCode);
    if (code.length < 4) {
      setErrorMsg('Enter a 5-character room code to join.');
      return;
    }
    setJoinCode(code);
    setErrorMsg(null);
    soundEngine.playDiveStart();
    socketRef.current.emit(
      'versus:join',
      {
        roomCode: code,
        name: cleanDisplayName,
        skin: selectedSkin,
        buddy: selectedBuddy,
        clientId: clientIdRef.current,
      },
      (res: { ok: boolean; roomCode?: string; error?: string }) => {
        if (res && !res.ok && res.error) {
          setErrorMsg(res.error);
          soundEngine.playReject();
        } else if (res?.roomCode) {
          activeRoomCodeRef.current = res.roomCode;
        }
      }
    );
  };

  const handleChangeFormat = (fmt: VersusFormat) => {
    setSelectedFormat(fmt);
    if (roomState?.phase === 'LOBBY' && me?.isHost) {
      socketRef.current?.emit('versus:set_format', { totalRounds: fmt });
    }
  };

  const handleStartDuel = () => {
    socketRef.current?.emit('versus:start');
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socketRef.current || submitting || me?.lockedIn) return;
    const trimmed = answer.trim();
    if (!trimmed) return;
    socketRef.current.emit('versus:submit', { answer: trimmed });
  };

  const handleSkipRound = () => {
    if (!socketRef.current || submitting || me?.lockedIn) return;
    socketRef.current.emit('versus:skip');
  };

  const handleLeaveRoomToLobby = () => {
    activeRoomCodeRef.current = null;
    socketRef.current?.emit('versus:leave');
    setRoomState(null);
    setInQueue(false);
    setErrorMsg(null);
    onDepthChange(0, null, false);
  };

  const handleCopy = async (kind: 'code' | 'link') => {
    if (!roomState) return;
    const text =
      kind === 'code'
        ? roomState.roomCode
        : `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const secondsLeft = useMemo(() => {
    if (!roomState?.roundEndsAt) return PROMPT_TIMER_SECONDS;
    return Math.max(0, Math.ceil((roomState.roundEndsAt - nowMs) / 1000));
  }, [roomState?.roundEndsAt, nowMs]);

  const revealSecondsLeft = useMemo(() => {
    if (!roomState?.revealAutoAdvanceAt) return 0;
    return Math.max(0, Math.ceil((roomState.revealAutoAdvanceAt - nowMs) / 1000));
  }, [roomState?.revealAutoAdvanceAt, nowMs]);

  const oxygenPct = Math.max(0, Math.min(100, (secondsLeft / PROMPT_TIMER_SECONDS) * 100));
  const urgentAir = secondsLeft <= 6;

  const isMatchActive =
    roomState &&
    (roomState.phase === 'GENERATING' ||
      roomState.phase === 'PLAYING' ||
      roomState.phase === 'ROUND_REVEAL');

  const formatLabel = (fmt: VersusFormat) =>
    fmt === 0 ? 'ENDLESS ∞' : `${fmt} ROUNDS`;

  const getSquareColor = (tier: RarityTierId) =>
    tier === 'missed' ? '#334e68' : TIERS[tier].color;

  return (
    <div className="relative flex min-h-dvh w-full flex-col">
      {/* ==================== TOP FLOATING 1v1 SPLIT HUD ==================== */}
      {isMatchActive && roomState && (
        <header className="fixed left-1/2 top-0 z-20 flex w-full max-w-3xl -translate-x-1/2 items-start justify-between gap-2 px-3 sm:gap-5 sm:px-6">
          {/* YOU Scoreboard */}
          <div className="min-w-[116px] flex-1 border-x border-b border-[#43e8ff]/55 bg-[#061526]/88 px-3 py-2 backdrop-blur-xs sm:max-w-[210px] sm:px-4">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate font-mono text-[10px] font-bold tracking-wider text-[#43e8ff] uppercase">
                {me?.name ?? 'YOU'} (YOU)
              </span>
              {roomState.phase === 'PLAYING' && me?.lockedIn && (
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
              {roomState.totalRounds > 0 ? (
                Array.from({ length: roomState.totalRounds }).map((_, idx) => {
                  const rec = roomState.history[idx];
                  const myRec = rec && mySocketId ? rec.results[mySocketId] : null;
                  const isCurrent = idx + 1 === roomState.roundNumber;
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
                  {roomState.history.slice(-5).map((rec) => {
                    const myRec = mySocketId ? rec.results[mySocketId] : null;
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
              {roomState.totalRounds > 0
                ? `ROUND ${roomState.roundNumber} OF ${roomState.totalRounds}`
                : `ROUND #${roomState.roundNumber} · ∞`}
            </div>
            <div className="mt-0.5 font-mono text-[8px] tracking-[0.2em] text-[#ff7b9c] uppercase">
              1v1 DUEL · {roomState.roomCode}
            </div>
          </div>

          {/* OPPONENT Scoreboard */}
          <div className="min-w-[116px] flex-1 border-x border-b border-[#ff4f7b]/55 bg-[#061526]/88 px-3 py-2 text-right backdrop-blur-xs sm:max-w-[210px] sm:px-4">
            <div className="flex items-center justify-between gap-1">
              {roomState.phase === 'PLAYING' && (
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
        {/* 1. ENTRY LOBBY (Not yet in a room) */}
        {!roomState && (
          <motion.section
            key="versus-entry"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.22 }}
            className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 pb-10 pt-16"
          >
            {/* Header Row */}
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

              {!isConnected && !errorMsg && (
                <div className="mb-4 flex items-center justify-center gap-2 border border-[#244e6e] bg-[#071a2d]/90 px-3.5 py-2 font-mono text-xs text-[#8bb7cf]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#43e8ff]" />
                  <span>Connecting to 1v1 arena...</span>
                </div>
              )}

              {/* Quick Match CTA */}
              {inQueue ? (
                <div className="mb-5 border-2 border-[#43e8ff] bg-[#082036] p-4 text-center">
                  <div className="flex items-center justify-center gap-2 font-pixel text-xs tracking-[0.2em] text-[#43e8ff] uppercase">
                    <Radio className="h-4 w-4 animate-pulse" />
                    <span>SCANNING TRENCH FOR OPPONENT...</span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-[#8bb7cf]">
                    Waiting for another live diver to enter Quick Match. Or create a Private Room to invite a friend!
                  </p>
                  <button
                    type="button"
                    onClick={handleCancelQueue}
                    className="mt-3 border border-[#ff4f7b]/70 bg-[#1a0c18] px-4 py-1.5 font-mono text-[10px] tracking-widest text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white"
                  >
                    Cancel Search
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleQuickMatch}
                  disabled={!isConnected}
                  className="cyan-box group mb-5 flex w-full items-center justify-center gap-3 px-6 py-4 font-pixel text-sm tracking-[0.2em] text-white uppercase transition disabled:opacity-50"
                >
                  <Zap className="h-4 w-4 text-[#43e8ff]" />
                  <span>QUICK MATCH 1v1</span>
                  <span className="text-xs transition-transform group-hover:translate-y-0.5">
                    ▼
                  </span>
                </button>
              )}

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
                    disabled={!isConnected || inQueue}
                    className="mt-4 w-full border-2 border-[#34d399] bg-[#072622] px-4 py-2.5 font-pixel text-[11px] tracking-[0.18em] text-[#7df2c4] uppercase transition hover:bg-[#34d399] hover:text-[#04121d] disabled:opacity-45"
                  >
                    CREATE ROOM ▼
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
                      Enter your friend&apos;s room code to drop into their lobby.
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
                    disabled={!isConnected || inQueue || joinCode.trim().length < 4}
                    className="mt-4 w-full border-2 border-[#ff4f7b] bg-[#260d1c] px-4 py-2.5 font-pixel text-[11px] tracking-[0.18em] text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b] hover:text-white disabled:opacity-45"
                  >
                    JOIN DUEL ▼
                  </button>
                </form>
              </div>
            </div>
          </motion.section>
        )}

        {/* 2. PRIVATE ROOM WAITING LOBBY */}
        {roomState && roomState.phase === 'LOBBY' && (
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
                PRIVATE DUEL LOBBY
              </span>
            </div>

            <div className="border-2 border-[#43e8ff] bg-[#061524]/92 p-5 shadow-[0_0_32px_rgba(67,232,255,0.2)] backdrop-blur-xs sm:p-6">
              {/* Room Code Banner */}
              <div className="border border-[#254e70] bg-[#04101d] p-4 text-center">
                <div className="font-mono text-[10px] tracking-[0.26em] text-[#7ea7bf] uppercase">
                  SHARE ROOM CODE
                </div>
                <div className="mt-2 font-pixel text-3xl tracking-[0.35em] text-[#43e8ff] drop-shadow-[0_0_12px_rgba(67,232,255,0.5)] sm:text-4xl">
                  {roomState.roomCode}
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
                    <span>{copiedType === 'link' ? 'Copied Invite Link!' : 'Copy Invite Link'}</span>
                  </button>
                </div>
              </div>

              {roomState.notice && (
                <div className="mt-3 border border-[#facc15]/50 bg-[#1f1a08] px-3 py-2 text-center font-mono text-[11px] text-[#fde047]">
                  {roomState.notice}
                </div>
              )}

              {/* Duel Format Row */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-[#1d405c] bg-[#071a2d]/85 px-3.5 py-2.5">
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#8ab4cb] uppercase">
                  MATCH LENGTH
                </span>
                {me?.isHost ? (
                  <div className="flex items-center gap-1.5">
                    {([5, 7, 0] as VersusFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => handleChangeFormat(fmt)}
                        className={`border px-2.5 py-1 font-mono text-[10px] tracking-wider uppercase transition ${
                          roomState.totalRounds === fmt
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
                    {formatLabel(roomState.totalRounds)}
                  </span>
                )}
              </div>

              {/* 2 Diver Slots */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roomState.players.map((p) => {
                  const isMe = p.socketId === mySocketId;
                  return (
                    <div
                      key={p.socketId}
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
                          {!p.connected
                            ? 'RECONNECTING...'
                            : isMe
                              ? 'YOU · READY'
                              : 'CHALLENGER · READY'}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {roomState.players.length < 2 && (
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
                {me?.isHost ? (
                  <button
                    type="button"
                    onClick={handleStartDuel}
                    disabled={roomState.players.length < 2}
                    className="cyan-box flex w-full items-center justify-center gap-3 px-6 py-4 font-pixel text-sm tracking-[0.2em] text-white uppercase transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Swords className="h-4 w-4 text-[#43e8ff]" />
                    <span>
                      {roomState.players.length < 2
                        ? 'WAITING FOR CHALLENGER...'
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
        {roomState && roomState.phase === 'GENERATING' && (
          <motion.section
            key={`versus-gen-${roomState.roundNumber}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-6 py-24 text-center"
          >
            <Loader2 className="h-10 w-10 animate-spin text-[#43e8ff]" />
            <div className="mt-4 font-pixel text-lg tracking-[0.22em] text-white uppercase">
              ROUND {roomState.roundNumber}
            </div>
            <p className="mt-2 font-mono text-xs tracking-wider text-[#8bb7cf]">
              charting a fresh prompt from the deep...
            </p>
          </motion.section>
        )}

        {/* 4. ACTIVE 1v1 PLAYING ROUND */}
        {roomState && roomState.phase === 'PLAYING' && roomState.currentPrompt && (
          <motion.section
            key={`versus-play-${roomState.roundNumber}`}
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
                {roomState.currentPrompt.source === 'ai'
                  ? 'AI-GENERATED PROMPT'
                  : 'CURATED VAULT PROMPT'}
              </span>
            </div>

            {/* Prompt Title */}
            <h2 className="font-pixel text-2xl leading-snug tracking-wide text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-3xl">
              {roomState.currentPrompt.text}
            </h2>
            {roomState.currentPrompt.hint && (
              <p className="mt-2 font-mono text-xs text-[#7eaac2]">
                {roomState.currentPrompt.hint}
              </p>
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
                  <span>
                    Waiting for {opponent?.name ?? 'opponent'} to lock in...
                  </span>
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
        {roomState && roomState.phase === 'ROUND_REVEAL' && roomState.lastRound && (
          <motion.section
            key={`versus-reveal-${roomState.lastRound.roundNumber}`}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.24 }}
            className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-4 pb-28 pt-24 text-center"
          >
            {/* Round Verdict Banner */}
            <div className="mb-2 font-mono text-[10px] tracking-[0.22em] text-[#8ab4cb] uppercase">
              {roomState.lastRound.prompt.text}
            </div>

            <h2
              className="font-pixel text-xl tracking-[0.22em] uppercase sm:text-3xl"
              style={{
                color:
                  roomState.lastRound.winnerSocketId === mySocketId
                    ? '#34d399'
                    : roomState.lastRound.winnerSocketId === 'tie'
                      ? '#facc15'
                      : '#ff4f7b',
              }}
            >
              {roomState.lastRound.winnerSocketId === mySocketId
                ? 'YOU TOOK THE ROUND!'
                : roomState.lastRound.winnerSocketId === 'tie'
                  ? 'DEAD HEAT TIE!'
                  : `${opponent?.name ?? 'OPPONENT'} TOOK THE ROUND!`}
            </h2>

            {roomState.lastRound.sameAnswerClash && (
              <div className="mt-2 inline-flex items-center gap-1.5 border border-[#facc15] bg-[#2a2107]/90 px-3 py-1 font-pixel text-[10px] tracking-[0.18em] text-[#fde047] uppercase">
                <Zap className="h-3.5 w-3.5" />
                <span>SAME ANSWER CLASH!</span>
              </div>
            )}

            {/* Side-by-Side Comparison Cards */}
            <div className="mt-5 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {[me, opponent].map((player, idx) => {
                if (!player) return null;
                const res = roomState.lastRound!.results[player.socketId];
                if (!res) return null;
                const isMe = idx === 0;
                const isWinner = roomState.lastRound!.winnerSocketId === player.socketId;
                const tierColor =
                  res.tier === 'missed' ? '#5b7694' : TIERS[res.tier].color;

                return (
                  <div
                    key={player.socketId}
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
                      {isWinner && (
                        <span className="font-bold text-[#34d399]">+ROUND WIN</span>
                      )}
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
              <span>common: {roomState.lastRound.prompt.samplePlankton}</span>
              <span>deep gem: {roomState.lastRound.prompt.sampleKrillion}</span>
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
                    ? `READY (${
                        roomState.players.filter((p) => p.readyForNext).length
                      }/${roomState.players.length})`
                    : roomState.totalRounds > 0 &&
                        roomState.roundNumber >= roomState.totalRounds
                      ? 'VIEW FINAL SCORE ▼'
                      : 'NEXT ROUND ▼'}
                </span>
                {revealSecondsLeft > 0 && (
                  <span className="font-mono text-[10px] text-[#9be8ff] tabular-nums">
                    ({revealSecondsLeft}s)
                  </span>
                )}
              </button>

              {roomState.totalRounds === 0 && roomState.history.length >= 1 && (
                <button
                  type="button"
                  onClick={() => socketRef.current?.emit('versus:end_endless')}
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
        {roomState && roomState.phase === 'MATCH_OVER' && (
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
                  1v1 DUEL COMPLETE · {roomState.history.length}{' '}
                  {roomState.history.length === 1 ? 'ROUND' : 'ROUNDS'}
                </div>
                <h2
                  className="mt-2 font-pixel text-3xl tracking-[0.24em] uppercase sm:text-4xl"
                  style={{
                    color:
                      roomState.winnerSocketId === mySocketId
                        ? '#34d399'
                        : roomState.winnerSocketId === 'tie'
                          ? '#facc15'
                          : '#ff4f7b',
                    textShadow:
                      roomState.winnerSocketId === mySocketId
                        ? '0 0 22px rgba(52,211,153,0.55)'
                        : '0 0 22px rgba(255,79,123,0.45)',
                  }}
                >
                  {roomState.winnerSocketId === mySocketId
                    ? 'VICTORY!'
                    : roomState.winnerSocketId === 'tie'
                      ? 'DRAW!'
                      : 'DEFEAT'}
                </h2>
                {roomState.notice && (
                  <p className="mt-2 font-mono text-xs text-[#fde047]">{roomState.notice}</p>
                )}
              </div>

              {/* Final Scorecards */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[me, opponent].map((p, idx) => {
                  if (!p) return null;
                  const isMe = idx === 0;
                  const isWinner = roomState.winnerSocketId === p.socketId;
                  return (
                    <div
                      key={p.socketId}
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
              {roomState.history.length > 0 && (
                <div className="mt-5 max-h-60 space-y-2 overflow-y-auto pr-1">
                  {roomState.history.map((rec) => {
                    const myR = me ? rec.results[me.socketId] : undefined;
                    const opR = opponent ? rec.results[opponent.socketId] : undefined;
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
                {!roomState.opponentLeft && roomState.players.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => socketRef.current?.emit('versus:rematch')}
                    className="cyan-box inline-flex items-center gap-2 px-6 py-3 font-pixel text-xs tracking-[0.18em] text-white uppercase transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#43e8ff]" />
                    <span>
                      {me?.wantsRematch
                        ? `REMATCH VOTED (${
                            roomState.players.filter((p) => p.wantsRematch).length
                          }/2)`
                        : 'REMATCH ▼'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleLeaveRoomToLobby}
                  className="border border-[#43e8ff]/60 bg-[#082036] px-5 py-3 font-pixel text-xs tracking-[0.16em] text-[#9be8ff] uppercase transition hover:border-[#43e8ff] hover:text-white"
                >
                  NEW DUEL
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
