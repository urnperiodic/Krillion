import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Compass,
  Copy,
  Home,
  Infinity as InfinityIcon,
  RotateCcw,
} from 'lucide-react';
import {
  OCEAN_AREAS,
  OCEAN_ZONES,
  TIERS,
  getOceanZone,
  getPassedMilestones,
} from '../data/ocean';
import type { GameMode, OceanAreaId, RoundOutcome } from '../types/game';

interface DiveSummaryProps {
  mode: GameMode;
  modeLabel: string;
  diveNumber: number;
  activeArea: OceanAreaId | null;
  outcomes: RoundOutcome[];
  colorblindSymbols: boolean;
  onPlayAgain: () => void;
  onStartEndless: () => void;
  onOpenAreas: () => void;
  onGoHome: () => void;
}

export const DiveSummary: React.FC<DiveSummaryProps> = ({
  mode,
  modeLabel,
  diveNumber,
  activeArea,
  outcomes,
  colorblindSymbols,
  onPlayAgain,
  onStartEndless,
  onOpenAreas,
  onGoHome,
}) => {
  const [copied, setCopied] = useState(false);

  const totalDepth = outcomes.reduce((sum, o) => sum + o.meters, 0);
  const totalPoints = outcomes.reduce((sum, o) => sum + o.points, 0);
  const zone = getOceanZone(totalDepth);
  const milestones = getPassedMilestones(totalDepth);
  const deepestMilestone = milestones[milestones.length - 1];
  const areaObj = activeArea ? OCEAN_AREAS.find((a) => a.id === activeArea) : null;

  const handleCopyShare = async () => {
    const emojiRow = outcomes.map((o) => TIERS[o.tier].emoji).join('');
    const header =
      mode === 'daily' || mode === 'archive'
        ? `KRILLION #${diveNumber} — ${totalDepth.toLocaleString()}m (${zone.name})`
        : mode === 'endless'
          ? `KRILLION UNLIMITED ∞ — ${totalDepth.toLocaleString()}m (${outcomes.length} prompts)`
          : `KRILLION ${modeLabel.toUpperCase()} — ${totalDepth.toLocaleString()}m`;

    const shareText = `${header}\n${emojiRow}\n${totalPoints} pts${
      deepestMilestone ? ` · Passed ${deepestMilestone.label}` : ''
    }`;

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto w-full max-w-3xl pb-12 pt-16"
    >
      {/* Main Telemetry Card */}
      <div className="border-2 border-[#43e8ff] bg-[#061524]/92 p-6 shadow-[0_0_32px_rgba(67,232,255,0.2)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#43e8ff]/30 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-widest text-[#43e8ff] uppercase">
              <span>{modeLabel}</span>
              {areaObj && (
                <span className="border border-[#43e8ff]/40 px-1.5 py-0.5 text-[10px]">
                  {areaObj.name}
                </span>
              )}
              {mode === 'endless' && (
                <span className="border border-[#ff4f7b]/60 bg-[#ff4f7b]/15 px-1.5 py-0.5 text-[10px] text-[#ff7b9c] tabular-nums">
                  {outcomes.length} PROMPTS SURVIVED
                </span>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <h2 className="font-arcade text-3xl text-white tabular-nums sm:text-4xl">
                {totalDepth.toLocaleString()}m
              </h2>
              <span className="font-mono text-sm text-[#8ac2dc] tabular-nums">
                ({totalPoints} pts)
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span
                className="border px-2 py-0.5 font-pixel text-[11px] uppercase"
                style={{
                  borderColor: zone.accentColor,
                  color: zone.accentColor,
                  backgroundColor: `${zone.accentColor}16`,
                }}
              >
                {zone.name}
              </span>
              {deepestMilestone && (
                <span className="text-[#9dc7dc]">
                  Passed <strong className="text-white">{deepestMilestone.label}</strong> ({deepestMilestone.depth.toLocaleString()}m)
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-2 border-2 border-[#43e8ff] bg-[#0a2a46] px-4 py-2.5 font-pixel text-xs tracking-wider whitespace-nowrap text-[#e8f8ff] uppercase transition hover:bg-[#43e8ff] hover:text-[#041421]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied!' : 'Copy Scorecard'}
          </button>
        </div>

        {/* Ocean Sections Reached Strip */}
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {OCEAN_ZONES.map((z) => {
            const reached = totalDepth >= z.minDepth;
            const active = zone.id === z.id;
            return (
              <div
                key={z.id}
                className={`border px-2 py-1.5 text-center transition ${
                  active
                    ? 'bg-[#0c2d4a]'
                    : reached
                      ? 'bg-[#081e33]'
                      : 'border-slate-700/60 bg-[#05101c]/70 opacity-45'
                }`}
                style={
                  reached
                    ? {
                        borderColor: active ? z.accentColor : `${z.accentColor}66`,
                      }
                    : undefined
                }
              >
                <div
                  className="truncate font-pixel text-[9px] uppercase sm:text-[10px]"
                  style={{ color: reached ? z.accentColor : '#64748b' }}
                >
                  {z.name.replace(' Zone', '').replace(' Trench', '')}
                </div>
                <div className="mt-0.5 font-mono text-[9px] text-[#7ca9c2] tabular-nums">
                  {z.minDepth.toLocaleString()}m+
                </div>
              </div>
            );
          })}
        </div>

        {/* Emoji Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {outcomes.map((o, idx) => {
            const t = TIERS[o.tier];
            return (
              <div
                key={`${o.promptId}-${idx}`}
                title={`${o.canonicalName || 'Missed'} — ${t.label} (+${o.meters}m)`}
                className="flex h-7 min-w-7 items-center justify-center border px-1.5 font-mono text-xs tabular-nums"
                style={{
                  borderColor: `${t.color}88`,
                  backgroundColor: `${t.color}22`,
                  color: t.color,
                }}
              >
                {colorblindSymbols ? t.symbol : t.emoji}
              </div>
            );
          })}
        </div>

        {/* Action Row */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 border-2 border-[#43e8ff] bg-[#0d2e4c] px-4 py-2 font-pixel text-xs tracking-wider whitespace-nowrap text-white uppercase transition hover:bg-[#14436e]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#43e8ff]" />
            <span>{mode === 'endless' ? 'New Endless Dive' : 'Dive Again'}</span>
          </button>

          {mode !== 'endless' && (
            <button
              type="button"
              onClick={onStartEndless}
              className="inline-flex items-center gap-2 border border-[#ff4f7b]/70 bg-[#ff4f7b]/15 px-4 py-2 font-pixel text-xs tracking-wider whitespace-nowrap text-[#ff9bb4] uppercase transition hover:bg-[#ff4f7b]/25 hover:text-white"
            >
              <InfinityIcon className="h-3.5 w-3.5" />
              <span>Unlimited ∞</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAreas}
            className="inline-flex items-center gap-2 border border-[#34d399]/60 bg-[#34d399]/10 px-4 py-2 font-pixel text-xs tracking-wider whitespace-nowrap text-[#6ee7b7] uppercase transition hover:bg-[#34d399]/20 hover:text-white"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Explore Areas</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="ml-auto inline-flex items-center gap-2 border border-[#43e8ff]/35 bg-[#081b2d] px-4 py-2 font-pixel text-xs tracking-wider whitespace-nowrap text-[#9bc6db] uppercase transition hover:border-[#43e8ff] hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Surface</span>
          </button>
        </div>
      </div>

      {/* Prompt-by-prompt Debrief */}
      <div className="mt-4 border border-[#43e8ff]/40 bg-[#061524]/92 p-5">
        <h3 className="mb-3 font-pixel text-xs tracking-widest text-[#43e8ff] uppercase">
          Dive Log Breakdown ({outcomes.length} Prompts)
        </h3>
        <div className="space-y-2.5">
          {outcomes.map((o, idx) => {
            const t = TIERS[o.tier];
            return (
              <div
                key={`${o.promptId}-${idx}`}
                className="border border-[#43e8ff]/20 bg-[#081b2d]/90 p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#7ca9c2] tabular-nums">
                      #{idx + 1} · {o.promptText}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-white">
                        {o.canonicalName || 'No answer locked in'}
                      </span>
                      <span
                        className="border px-1.5 py-0.5 font-pixel text-[10px] uppercase"
                        style={{
                          borderColor: `${t.color}88`,
                          color: t.color,
                          backgroundColor: `${t.color}18`,
                        }}
                      >
                        {colorblindSymbols ? `${t.symbol} ` : ''}
                        {t.label}
                      </span>
                      {o.estimatedPercent && (
                        <span className="text-[11px] text-[#7ea9c0] tabular-nums">
                          ~{o.estimatedPercent} of divers
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold" style={{ color: t.color }}>
                      +{o.meters}m
                    </div>
                    <div className="text-[10px] text-[#7ca9c2]">{o.points} pts</div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 border-t border-[#43e8ff]/12 pt-2 text-[11px] text-[#7ca9c2]">
                  <span>
                    Common: <strong className="text-[#c5e3f2]">{o.samplePlankton}</strong>
                  </span>
                  <span>
                    Deep Gem: <strong className="text-[#ff8aa8]">{o.sampleKrillion}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
