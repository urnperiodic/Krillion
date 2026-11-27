import React, { useMemo, useState } from 'react';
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
  CLASSIC_MAX_SCORE,
  MAX_POINTS_PER_PROMPT,
  OCEAN_AREAS,
  TIERS,
  getOceanZone,
} from '../data/ocean';
import type { GameMode, OceanAreaId, RarityTierId, RoundOutcome } from '../types/game';
import { TierCreatureSprite } from './PixelSprites';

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

interface BearingRow {
  min: number;
  max: number;
  rangeLabel: string;
  tier: RarityTierId;
  label: string;
  color: string;
}

const BEARING_ROWS: BearingRow[] = [
  {
    min: 0,
    max: 150,
    rangeLabel: '0–150',
    tier: 'plankton',
    label: 'Plankton. Plenty of ocean left down there.',
    color: '#94b8cc',
  },
  {
    min: 151,
    max: 250,
    rangeLabel: '151–250',
    tier: 'schooler',
    label: 'Schooler. Swimming with the school.',
    color: '#38e8ff',
  },
  {
    min: 251,
    max: 350,
    rangeLabel: '251–350',
    tier: 'rare',
    label: 'Rare. Below the thermocline. Nice.',
    color: '#ff4b5c',
  },
  {
    min: 351,
    max: 449,
    rangeLabel: '351–449',
    tier: 'deep_cut',
    label: 'Deep cut. Seriously deep dive.',
    color: '#a78bfa',
  },
  {
    min: 450,
    max: 574,
    rangeLabel: '450–574',
    tier: 'deep_cut',
    label: 'Abyssal. Crushing pressure down here.',
    color: '#c084fc',
  },
  {
    min: 575,
    max: 999999,
    rangeLabel: '575–700+',
    tier: 'one_in_a_krillion',
    label: 'One in a Krillion. Sovereign of the trench.',
    color: '#ff4f7b',
  },
];

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - prob : prob;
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
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const totalDepth = outcomes.reduce((sum, o) => sum + o.meters, 0);
  const totalPoints = outcomes.reduce((sum, o) => sum + o.points, 0);
  const zone = getOceanZone(totalDepth);
  const areaObj = activeArea ? OCEAN_AREAS.find((a) => a.id === activeArea) : null;

  // Bell curve scale: 0..700 for 7-prompt dives, or dynamically extended for Unlimited
  const maxCurveScore =
    mode === 'endless'
      ? Math.max(CLASSIC_MAX_SCORE, Math.ceil((totalPoints + 150) / 100) * 100)
      : CLASSIC_MAX_SCORE;
  const curveMean = mode === 'endless' ? maxCurveScore * 0.42 : 285;
  const curveStd = mode === 'endless' ? maxCurveScore * 0.16 : 92;

  const percentile = useMemo(() => {
    if (totalPoints <= 0) return 1;
    const raw = Math.round(normalCdf((totalPoints - curveMean) / curveStd) * 100);
    return Math.max(1, Math.min(99, raw));
  }, [curveMean, curveStd, totalPoints]);

  // Precompute smooth SVG bell curve path
  const bellCurve = useMemo(() => {
    const svgW = 500;
    const svgH = 112;
    const padX = 12;
    const baseY = 90;
    const peakH = 74;
    const plotW = svgW - padX * 2;

    const pts: string[] = [];
    const samples = 70;
    for (let i = 0; i <= samples; i++) {
      const score = (i / samples) * maxCurveScore;
      const x = padX + (score / maxCurveScore) * plotW;
      const z = (score - curveMean) / curveStd;
      const y = baseY - Math.exp(-0.5 * z * z) * peakH;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }

    const clampedScore = Math.max(0, Math.min(maxCurveScore, totalPoints));
    const youX = padX + (clampedScore / maxCurveScore) * plotW;
    const youZ = (clampedScore - curveMean) / curveStd;
    const youY = baseY - Math.exp(-0.5 * youZ * youZ) * peakH;

    const ticks = Array.from({ length: 8 }, (_, idx) => {
      const val = Math.round((idx / 7) * maxCurveScore);
      return { val, x: padX + (val / maxCurveScore) * plotW };
    });

    return { svgW, svgH, padX, baseY, pathD: pts.join(' '), youX, youY, ticks };
  }, [curveMean, curveStd, maxCurveScore, totalPoints]);

  const handleCopyShare = async () => {
    const emojiRow = outcomes.map((o) => TIERS[o.tier].emoji).join('');
    const header =
      mode === 'daily' || mode === 'archive'
        ? `KRILLION #${diveNumber} — ${totalPoints} pts (-${totalDepth.toLocaleString()}m)`
        : mode === 'endless'
          ? `KRILLION UNLIMITED ∞ — ${totalPoints} pts (-${totalDepth.toLocaleString()}m · ${outcomes.length} prompts)`
          : `KRILLION ${modeLabel.toUpperCase()} — ${totalPoints} pts (-${totalDepth.toLocaleString()}m)`;

    const shareText = `${header}\n${emojiRow}\nBetter than ${percentile}% of divers · ${zone.name}`;

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const inspectedOutcome =
    selectedIdx !== null && outcomes[selectedIdx] ? outcomes[selectedIdx] : null;

  const headerTitle =
    mode === 'daily' || mode === 'archive'
      ? `DIVE #${diveNumber} COMPLETE`
      : mode === 'endless'
        ? `UNLIMITED DIVE · ${outcomes.length} PROMPTS`
        : `${(areaObj ? areaObj.name : modeLabel).toUpperCase()} COMPLETE`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="min-h-dvh w-full bg-[#061320]/74 pb-16 pt-4 backdrop-blur-[1px]"
    >
      <div className="mx-auto w-full max-w-[560px] px-4">
        {/* Top Header Row: mini KRILLION logo + DIVE #N COMPLETE (exact match to Screenshot 4!) */}
        <div className="flex items-center justify-between">
          <div className="krillion-logo text-sm sm:text-base">KRILLION</div>
          <div className="font-mono text-[10px] tracking-[0.22em] text-[#a7cce0] uppercase tabular-nums sm:text-[11px]">
            {headerTitle}
          </div>
        </div>

        {/* Hero Score + Depth */}
        <div className="mt-5 flex items-baseline gap-3">
          <div className="font-pixel text-5xl leading-none tracking-wider text-white tabular-nums sm:text-6xl">
            {totalPoints}
          </div>
          <div className="font-mono text-xs font-semibold text-[#43e8ff] tabular-nums sm:text-sm">
            -{totalDepth.toLocaleString()}m
          </div>
        </div>

        {/* Glowing Cyan Bell Curve Distribution (exact Screenshot 4!) */}
        <div className="mt-3">
          <svg
            viewBox={`0 0 ${bellCurve.svgW} ${bellCurve.svgH}`}
            className="w-full overflow-visible"
            role="img"
            aria-label={`Score distribution curve showing your score of ${totalPoints}`}
          >
            {/* Baseline */}
            <line
              x1={bellCurve.padX}
              y1={bellCurve.baseY}
              x2={bellCurve.svgW - bellCurve.padX}
              y2={bellCurve.baseY}
              stroke="rgba(130, 175, 200, 0.25)"
              strokeWidth="1"
            />

            {/* Soft cyan glow under curve */}
            <path
              d={bellCurve.pathD}
              fill="none"
              stroke="rgba(67, 232, 255, 0.28)"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d={bellCurve.pathD}
              fill="none"
              stroke="#43e8ff"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Pink vertical YOU marker */}
            <line
              x1={bellCurve.youX}
              y1={bellCurve.youY}
              x2={bellCurve.youX}
              y2={bellCurve.baseY}
              stroke="#ff4f7b"
              strokeWidth="1.5"
            />
            <circle
              cx={bellCurve.youX}
              cy={bellCurve.youY}
              r="3.8"
              fill="#ff4f7b"
            />
            <text
              x={bellCurve.youX}
              y={bellCurve.baseY + 14}
              textAnchor="middle"
              fill="#ff4f7b"
              fontSize="9"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              YOU
            </text>

            {/* X-axis tick numbers */}
            {bellCurve.ticks.map((tick) => {
              const tooCloseToYou = Math.abs(tick.x - bellCurve.youX) < 22;
              if (tooCloseToYou) return null;
              return (
                <text
                  key={tick.val}
                  x={tick.x}
                  y={bellCurve.baseY + 13}
                  textAnchor="middle"
                  fill="rgba(138, 176, 199, 0.65)"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.val}
                </text>
              );
            })}
          </svg>

          <div className="mt-1 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#43e8ff] uppercase tabular-nums">
            BETTER THAN {percentile}% OF TODAY&apos;S PLAYERS
          </div>
        </div>

        {/* DIVE LOG · DEEPER = RARER Scatter/Drop-Line Chart (exact Screenshot 4!) */}
        <div className="mt-8">
          <div className="mb-3 flex items-center gap-3 font-mono text-[10px] tracking-[0.2em] uppercase">
            <span className="text-[#c5e2f2]">DIVE LOG</span>
            <span className="text-[#6d98b0]">DEEPER = RARER</span>
          </div>

          <div className="relative overflow-x-auto pb-2">
            <div
              className="relative"
              style={{
                minWidth: outcomes.length > 9 ? `${outcomes.length * 56}px` : '100%',
                height: '220px',
              }}
            >
              {/* Horizontal depth grid lines: 0m, -25, -50, -75, -100 */}
              {[0, 25, 50, 75, MAX_POINTS_PER_PROMPT].map((val) => {
                const topPct = 6 + (val / MAX_POINTS_PER_PROMPT) * 78;
                return (
                  <div
                    key={val}
                    className="pointer-events-none absolute left-0 right-0 flex items-center"
                    style={{ top: `${topPct}%` }}
                  >
                    <span className="w-8 shrink-0 font-mono text-[9px] text-[#6d98b0] tabular-nums">
                      {val === 0 ? '0m' : `-${val}`}
                    </span>
                    <div className="h-px flex-1 border-t border-dashed border-[#43e8ff]/15" />
                  </div>
                );
              })}

              {/* Vertical Prompt Drop Columns */}
              <div className="absolute bottom-6 left-9 right-2 top-[6%] flex items-stretch justify-around">
                {outcomes.map((o, idx) => {
                  const t = TIERS[o.tier];
                  const depthPct = Math.min(100, (o.points / MAX_POINTS_PER_PROMPT) * 100);
                  const isSelected = selectedIdx === idx;
                  return (
                    <button
                      key={`${o.promptId}-${idx}`}
                      type="button"
                      onClick={() =>
                        setSelectedIdx((cur) => (cur === idx ? null : idx))
                      }
                      className="group relative flex flex-1 flex-col items-center focus:outline-none"
                      title={`#${idx + 1}: ${o.canonicalName || 'Missed'} (${t.label} · +${o.points} pts)`}
                    >
                      {o.points === 0 ? (
                        <div
                          className={`mt-0 h-3.5 w-3.5 rounded-full border border-dashed transition ${
                            isSelected
                              ? 'border-[#43e8ff] bg-[#43e8ff]/20'
                              : 'border-[#5c86a1]/50 group-hover:border-[#9ec8de]'
                          }`}
                        />
                      ) : (
                        <>
                          {/* Thin glowing drop line hanging down from 0m */}
                          <div
                            className="w-px transition-all"
                            style={{
                              height: `${depthPct}%`,
                              background: `linear-gradient(to bottom, transparent, ${t.color})`,
                              opacity: isSelected ? 1 : 0.72,
                            }}
                          />
                          {/* Pixel creature icon sitting right at the depth tip */}
                          <div
                            className="-mt-2.5 flex items-center justify-center transition-transform group-hover:scale-125"
                            style={{
                              filter: `drop-shadow(0 0 8px ${t.color})`,
                            }}
                          >
                            <TierCreatureSprite tier={o.tier} size={20} />
                          </div>
                        </>
                      )}

                      {/* Prompt Index Number at Bottom */}
                      <span
                        className={`absolute -bottom-6 font-mono text-[10px] tabular-nums transition ${
                          isSelected
                            ? 'font-bold text-[#43e8ff]'
                            : 'text-[#6f9ab2] group-hover:text-white'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Click-to-inspect prompt card */}
          {inspectedOutcome && selectedIdx !== null && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 border border-[#43e8ff]/40 bg-[#07192b]/92 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#7ca9c2]">
                  #{selectedIdx + 1} · {inspectedOutcome.promptText}
                </span>
                <span
                  className="shrink-0 font-mono font-bold tabular-nums"
                  style={{ color: TIERS[inspectedOutcome.tier].color }}
                >
                  +{inspectedOutcome.points} pts
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <strong className="text-white">
                  {inspectedOutcome.canonicalName || 'Nothing landed'}
                </strong>
                <span
                  className="font-pixel text-[10px] uppercase"
                  style={{ color: TIERS[inspectedOutcome.tier].color }}
                >
                  {colorblindSymbols ? `${TIERS[inspectedOutcome.tier].symbol} ` : ''}
                  {TIERS[inspectedOutcome.tier].label}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 text-[11px] text-[#7ca9c2]">
                <span>Common: {inspectedOutcome.samplePlankton}</span>
                <span className="text-[#ff8aa8]">
                  Deep Gem: {inspectedOutcome.sampleKrillion}
                </span>
              </div>
            </motion.div>
          )}
        </div>

        {/* THE BEARING — Rank Ladder Table (exact Screenshot 4!) */}
        <div className="mt-9">
          <div className="mb-2 border-b border-dashed border-[#43e8ff]/20 pb-2 font-mono text-[10px] tracking-[0.22em] text-[#8ab4cb] uppercase">
            THE BEARING
          </div>
          <div className="divide-y divide-[#43e8ff]/10">
            {BEARING_ROWS.map((row) => {
              const isActive = totalPoints >= row.min && totalPoints <= row.max;
              return (
                <div
                  key={row.rangeLabel}
                  className={`flex items-center gap-3.5 py-2.5 font-mono text-xs transition ${
                    isActive ? 'text-white' : 'text-[#739db5]'
                  }`}
                >
                  <div
                    className="flex h-6 w-6 shrink-0 items-center justify-center"
                    style={{
                      filter: isActive ? `drop-shadow(0 0 6px ${row.color})` : undefined,
                      opacity: isActive ? 1 : 0.78,
                    }}
                  >
                    <TierCreatureSprite tier={row.tier} size={18} />
                  </div>
                  <div
                    className="w-20 shrink-0 font-bold tabular-nums"
                    style={{ color: row.color }}
                  >
                    {row.rangeLabel}
                  </div>
                  <div className={isActive ? 'font-bold text-white' : 'text-[#89b1c7]'}>
                    {row.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShare}
            className="cyan-box inline-flex items-center gap-2 px-4 py-2.5 font-pixel text-[11px] tracking-wider whitespace-nowrap text-white uppercase transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#34d399]" /> : <Copy className="h-3.5 w-3.5 text-[#43e8ff]" />}
            <span>{copied ? 'COPIED!' : 'COPY SCORECARD'}</span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-1.5 border border-[#43e8ff]/50 bg-[#071a2c]/90 px-3.5 py-2.5 font-pixel text-[11px] tracking-wider whitespace-nowrap text-[#d6f0ff] uppercase transition hover:border-[#43e8ff] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#43e8ff]" />
            <span>DIVE AGAIN</span>
          </button>

          <button
            type="button"
            onClick={onOpenAreas}
            className="inline-flex items-center gap-1.5 border border-[#34d399]/50 bg-[#071a2c]/90 px-3.5 py-2.5 font-pixel text-[11px] tracking-wider whitespace-nowrap text-[#7df2c4] uppercase transition hover:border-[#34d399] hover:text-white"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>AREAS</span>
          </button>

          {mode !== 'endless' && (
            <button
              type="button"
              onClick={onStartEndless}
              className="inline-flex items-center gap-1.5 border border-[#ff4f7b]/55 bg-[#071a2c]/90 px-3.5 py-2.5 font-pixel text-[11px] tracking-wider whitespace-nowrap text-[#ff9bb4] uppercase transition hover:border-[#ff4f7b] hover:text-white"
            >
              <InfinityIcon className="h-3.5 w-3.5" />
              <span>UNLIMITED</span>
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="ml-auto inline-flex items-center gap-1.5 border border-[#2a4f6b] bg-[#061524]/90 px-3.5 py-2.5 font-pixel text-[11px] tracking-wider whitespace-nowrap text-[#95bfd4] uppercase transition hover:border-[#43e8ff] hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            <span>SURFACE</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};
