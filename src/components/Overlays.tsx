import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Compass,
  History,
  Infinity as InfinityIcon,
  Layers,
  Lock,
  Play,
  Settings,
  Shirt,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  DIVE_BUDDIES,
  KRILL_SKINS,
  OCEAN_AREAS,
  OCEAN_ZONES,
  THEME_PACKS,
  TIERS,
  TIER_ORDER,
  getDailyDiveNumber,
  getDateKeyOffset,
} from '../data/ocean';
import type {
  DiveBuddyId,
  KrillSkinId,
  OceanAreaId,
  PlayerSettings,
  PlayerStats,
  ThemePackId,
} from '../types/game';
import { PixelBuddySprite } from './PixelSprites';

interface ModalShellProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-2xl',
}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#020a14]/82 p-4 backdrop-blur-xs"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`relative max-h-[88vh] w-full ${maxWidthClass} flex flex-col border-2 border-[#43e8ff] bg-[#061524] shadow-[0_0_32px_rgba(67,232,255,0.22)]`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[#43e8ff]/35 bg-[#081c30] px-5 py-3.5">
            <div>
              <h2 className="font-pixel text-base tracking-wider text-[#e8f6ff] uppercase">
                {title}
              </h2>
              {subtitle && (
                <p className="mt-0.5 text-xs text-[#87b5cc]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center border border-[#43e8ff]/45 bg-[#0a2238] text-[#9be8ff] transition hover:border-[#43e8ff] hover:bg-[#10304f] hover:text-white"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="overflow-y-auto p-5">{children}</div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  dailyDiveNumber: number;
  streak: number;
  onStartDaily: () => void;
  onOpenAreas: () => void;
  onStartEndless: () => void;
  onOpenArchive: () => void;
  onOpenThemes: () => void;
  onOpenWardrobe: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  open,
  onClose,
  dailyDiveNumber,
  streak,
  onStartDaily,
  onOpenAreas,
  onStartEndless,
  onOpenArchive,
  onOpenThemes,
  onOpenWardrobe,
  onOpenSettings,
  onOpenHowToPlay,
}) => {
  const navAction = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex bg-[#020a14]/75 backdrop-blur-xs"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <motion.aside
            initial={{ x: -320 }}
            animate={{ x: 0 }}
            exit={{ x: -320 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-full w-76 max-w-[85vw] flex-col border-r-2 border-[#43e8ff] bg-[#061524] shadow-[8px_0_32px_rgba(0,0,0,0.65)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#43e8ff]/35 bg-[#081c30] px-4 py-4">
              <div>
                <div className="font-arcade text-sm tracking-widest text-white">
                  KRILLION
                </div>
                <div className="mt-1 text-[11px] text-[#7bb2cb] tabular-nums">
                  DIVE #{dailyDiveNumber} · STREAK {streak}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center border border-[#43e8ff]/45 bg-[#0a2238] text-[#9be8ff] hover:border-[#43e8ff] hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
              <button
                type="button"
                onClick={() => navAction(onStartDaily)}
                className="flex w-full items-center gap-3 border border-[#43e8ff]/60 bg-[#0b253d] px-3.5 py-2.5 text-left text-xs font-semibold tracking-wider text-white uppercase transition hover:border-[#43e8ff] hover:bg-[#113657]"
              >
                <Play className="h-4 w-4 text-[#43e8ff]" />
                <span>Daily Dive #{dailyDiveNumber}</span>
              </button>

              <button
                type="button"
                onClick={() => navAction(onOpenAreas)}
                className="flex w-full items-center gap-3 border border-[#43e8ff]/30 bg-[#081b2d] px-3.5 py-2.5 text-left text-xs font-semibold tracking-wider text-[#d9f3ff] uppercase transition hover:border-[#43e8ff] hover:bg-[#0d2a44]"
              >
                <Compass className="h-4 w-4 text-[#34d399]" />
                <span>Ocean Dive Areas</span>
              </button>

              <button
                type="button"
                onClick={() => navAction(onStartEndless)}
                className="flex w-full items-center gap-3 border border-[#43e8ff]/30 bg-[#081b2d] px-3.5 py-2.5 text-left text-xs font-semibold tracking-wider text-[#d9f3ff] uppercase transition hover:border-[#43e8ff] hover:bg-[#0d2a44]"
              >
                <InfinityIcon className="h-4 w-4 text-[#ff4f7b]" />
                <span>Unlimited Dive</span>
              </button>

              <div className="my-2 border-t border-[#43e8ff]/20" />

              <button
                type="button"
                onClick={() => navAction(onOpenArchive)}
                className="flex w-full items-center gap-3 border border-transparent px-3.5 py-2 text-left text-xs tracking-wider text-[#9bc4d8] uppercase transition hover:border-[#43e8ff]/35 hover:bg-[#091e31] hover:text-white"
              >
                <History className="h-4 w-4 text-[#43e8ff]" />
                <span>Past Dives Archive</span>
              </button>

              <button
                type="button"
                onClick={() => navAction(onOpenThemes)}
                className="flex w-full items-center gap-3 border border-transparent px-3.5 py-2 text-left text-xs tracking-wider text-[#9bc4d8] uppercase transition hover:border-[#43e8ff]/35 hover:bg-[#091e31] hover:text-white"
              >
                <Layers className="h-4 w-4 text-[#43e8ff]" />
                <span>Themed Packs</span>
              </button>

              <button
                type="button"
                onClick={() => navAction(onOpenWardrobe)}
                className="flex w-full items-center gap-3 border border-transparent px-3.5 py-2 text-left text-xs tracking-wider text-[#9bc4d8] uppercase transition hover:border-[#43e8ff]/35 hover:bg-[#091e31] hover:text-white"
              >
                <Shirt className="h-4 w-4 text-[#ff7b9c]" />
                <span>Wardrobe & Buddies</span>
              </button>

              <button
                type="button"
                onClick={() => navAction(onOpenSettings)}
                className="flex w-full items-center gap-3 border border-transparent px-3.5 py-2 text-left text-xs tracking-wider text-[#9bc4d8] uppercase transition hover:border-[#43e8ff]/35 hover:bg-[#091e31] hover:text-white"
              >
                <Settings className="h-4 w-4 text-[#9bc4d8]" />
                <span>Logbook & Settings</span>
              </button>

              <button
                type="button"
                onClick={() => navAction(onOpenHowToPlay)}
                className="flex w-full items-center gap-3 border border-transparent px-3.5 py-2 text-left text-xs tracking-wider text-[#9bc4d8] uppercase transition hover:border-[#43e8ff]/35 hover:bg-[#091e31] hover:text-white"
              >
                <Sparkles className="h-4 w-4 text-[#facc15]" />
                <span>How to Play</span>
              </button>
            </nav>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface DiveAreasModalProps {
  open: boolean;
  onClose: () => void;
  onSelectArea: (areaId: OceanAreaId) => void;
}

export const DiveAreasModal: React.FC<DiveAreasModalProps> = ({
  open,
  onClose,
  onSelectArea,
}) => (
  <ModalShell
    open={open}
    title="Ocean Dive Areas"
    subtitle="Choose a specific biome & depth region to launch your 7-prompt expedition."
    onClose={onClose}
    maxWidthClass="max-w-3xl"
  >
    <div className="space-y-3">
      {OCEAN_AREAS.map((area, index) => (
        <motion.button
          key={area.id}
          type="button"
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.045, duration: 0.2 }}
          onClick={() => {
            onClose();
            onSelectArea(area.id);
          }}
          className="group flex w-full flex-col gap-3 border border-[#43e8ff]/35 bg-[#081c2f] p-4 text-left transition hover:border-[#43e8ff] hover:bg-[#0d2842] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3.5">
            <div
              className="mt-0.5 flex h-11 w-11 shrink-0 flex-col items-center justify-center border font-mono text-[10px] font-bold tabular-nums"
              style={{
                borderColor: area.accentColor,
                backgroundColor: `${area.accentColor}1c`,
                color: area.accentColor,
              }}
            >
              <span>0{index + 1}</span>
              <span className="text-[9px] opacity-80">AREA</span>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-pixel text-sm tracking-wide text-white uppercase">
                  {area.name}
                </h3>
                <span
                  className="border px-1.5 py-0.5 text-[10px] font-semibold uppercase tabular-nums"
                  style={{
                    borderColor: `${area.accentColor}77`,
                    color: area.accentColor,
                  }}
                >
                  {area.depthRange}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#a8cfe2]">
                {area.description}
              </p>
              <div className="mt-1.5 text-[11px] text-[#6fa1bc]">
                {area.zoneLabel} · Fauna: {area.creatures}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end">
            <span className="inline-flex items-center gap-1.5 border border-[#43e8ff] bg-[#0a2944] px-3 py-1.5 font-pixel text-[11px] tracking-wider whitespace-nowrap text-[#43e8ff] uppercase transition group-hover:bg-[#43e8ff] group-hover:text-[#041421]">
              <Play className="h-3 w-3" />
              Dive Here
            </span>
          </div>
        </motion.button>
      ))}
    </div>
  </ModalShell>
);

interface ArchiveModalProps {
  open: boolean;
  onClose: () => void;
  stats: PlayerStats;
  onSelectDateKey: (dateKey: string) => void;
}

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  open,
  onClose,
  stats,
  onSelectDateKey,
}) => {
  const pastDays = Array.from({ length: 14 }, (_, idx) => {
    const dateKey = getDateKeyOffset(idx + 1);
    const diveNumber = getDailyDiveNumber(dateKey);
    const record = stats.dailyHistory[dateKey];
    return { dateKey, diveNumber, record };
  });

  return (
    <ModalShell
      open={open}
      title="Daily Dive Archive"
      subtitle="Replay the last 14 daily dives with deterministic prompt sets."
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {pastDays.map(({ dateKey, diveNumber, record }) => (
          <button
            key={dateKey}
            type="button"
            onClick={() => {
              onClose();
              onSelectDateKey(dateKey);
            }}
            className="flex items-center justify-between border border-[#43e8ff]/30 bg-[#081b2d] px-3.5 py-3 text-left transition hover:border-[#43e8ff] hover:bg-[#0d2942]"
          >
            <div>
              <div className="font-pixel text-xs text-white uppercase tabular-nums">
                DIVE #{diveNumber}
              </div>
              <div className="mt-0.5 text-[11px] text-[#7ca9c2] tabular-nums">
                {dateKey}
              </div>
            </div>
            {record ? (
              <div className="text-right">
                <div className="font-mono text-xs font-bold text-[#34d399] tabular-nums">
                  {record.depth.toLocaleString()}m
                </div>
                <div className="text-[10px] tracking-wider text-[#6ca0b8] uppercase">
                  REPLAY
                </div>
              </div>
            ) : (
              <span className="border border-[#43e8ff]/60 bg-[#0a253d] px-2.5 py-1 font-pixel text-[10px] tracking-wider text-[#43e8ff] uppercase">
                DIVE
              </span>
            )}
          </button>
        ))}
      </div>
    </ModalShell>
  );
};

interface ThemedPacksModalProps {
  open: boolean;
  onClose: () => void;
  onSelectPack: (packId: ThemePackId) => void;
}

export const ThemedPacksModal: React.FC<ThemedPacksModalProps> = ({
  open,
  onClose,
  onSelectPack,
}) => (
  <ModalShell
    open={open}
    title="Themed Dive Packs"
    subtitle="7-prompt dives focused on a single specialty category."
    onClose={onClose}
  >
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {THEME_PACKS.map((pack) => (
        <button
          key={pack.id}
          type="button"
          onClick={() => {
            onClose();
            onSelectPack(pack.id);
          }}
          className="group flex flex-col justify-between border border-[#43e8ff]/35 bg-[#081b2d] p-4 text-left transition hover:border-[#43e8ff] hover:bg-[#0e2a45]"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-pixel text-sm uppercase" style={{ color: pack.accent }}>
                {pack.title}
              </h3>
              <span className="text-[10px] text-[#7ea9c0] uppercase">7 Prompts</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#a8cfe2]">
              {pack.subtitle}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-[#43e8ff]/20 pt-2.5">
            <span className="truncate text-[11px] text-[#6d9ab2] italic">
              e.g. &ldquo;{pack.samplePrompt}&rdquo;
            </span>
            <span className="ml-2 shrink-0 font-pixel text-[10px] text-[#43e8ff] uppercase group-hover:underline">
              Dive →
            </span>
          </div>
        </button>
      ))}
    </div>
  </ModalShell>
);

interface WardrobeModalProps {
  open: boolean;
  onClose: () => void;
  stats: PlayerStats;
  onSelectSkin: (skinId: KrillSkinId) => void;
  onSelectBuddy: (buddyId: DiveBuddyId) => void;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  open,
  onClose,
  stats,
  onSelectSkin,
  onSelectBuddy,
}) => {
  const [tab, setTab] = useState<'skins' | 'buddies'>('skins');

  return (
    <ModalShell
      open={open}
      title="Wardrobe & Aquarium"
      subtitle="Customize your diving krill shell and companion sea creature."
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="mb-4 flex gap-2 border-b border-[#43e8ff]/25 pb-3">
        <button
          type="button"
          onClick={() => setTab('skins')}
          className={`border px-4 py-2 font-pixel text-xs tracking-wider uppercase transition ${
            tab === 'skins'
              ? 'border-[#43e8ff] bg-[#0e3252] text-white'
              : 'border-[#43e8ff]/30 bg-[#071828] text-[#83b1c9] hover:text-white'
          }`}
        >
          Krill Shells ({KRILL_SKINS.filter((s) => s.unlockCheck(stats)).length}/{KRILL_SKINS.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('buddies')}
          className={`border px-4 py-2 font-pixel text-xs tracking-wider uppercase transition ${
            tab === 'buddies'
              ? 'border-[#43e8ff] bg-[#0e3252] text-white'
              : 'border-[#43e8ff]/30 bg-[#071828] text-[#83b1c9] hover:text-white'
          }`}
        >
          Dive Buddies ({DIVE_BUDDIES.filter((b) => b.unlockCheck(stats)).length}/{DIVE_BUDDIES.length})
        </button>
      </div>

      {tab === 'skins' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {KRILL_SKINS.map((skin) => {
            const unlocked = skin.unlockCheck(stats);
            const active = stats.selectedSkin === skin.id;
            return (
              <button
                key={skin.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectSkin(skin.id)}
                className={`flex items-center justify-between border p-3.5 text-left transition ${
                  active
                    ? 'border-[#43e8ff] bg-[#0e2f4d]'
                    : unlocked
                      ? 'border-[#43e8ff]/30 bg-[#081b2d] hover:border-[#43e8ff]'
                      : 'cursor-not-allowed border-slate-700/60 bg-[#06121f]/80 opacity-65'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center border border-[#43e8ff]/30 bg-[#04101c]">
                    <div
                      className="h-6 w-6 border-2"
                      style={{
                        backgroundColor: skin.primary,
                        borderColor: skin.highlight,
                        boxShadow: `inset -3px -3px 0 ${skin.shadow}`,
                      }}
                    />
                  </div>
                  <div>
                    <div className="font-pixel text-xs text-white uppercase">
                      {skin.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#7ca9c2]">
                      {unlocked ? 'Ready to equip' : skin.unlockRequirement}
                    </div>
                  </div>
                </div>
                {active ? (
                  <span className="inline-flex items-center gap-1 border border-[#43e8ff] bg-[#43e8ff]/15 px-2 py-0.5 font-pixel text-[10px] text-[#43e8ff] uppercase">
                    <Check className="h-3 w-3" />
                    Equipped
                  </span>
                ) : !unlocked ? (
                  <Lock className="h-4 w-4 text-slate-400" />
                ) : (
                  <span className="font-pixel text-[10px] text-[#83b1c9] uppercase">
                    Equip
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DIVE_BUDDIES.map((buddy) => {
            const unlocked = buddy.unlockCheck(stats);
            const active = stats.selectedBuddy === buddy.id;
            return (
              <button
                key={buddy.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectBuddy(buddy.id)}
                className={`flex items-start gap-3 border p-3.5 text-left transition ${
                  active
                    ? 'border-[#43e8ff] bg-[#0e2f4d]'
                    : unlocked
                      ? 'border-[#43e8ff]/30 bg-[#081b2d] hover:border-[#43e8ff]'
                      : 'cursor-not-allowed border-slate-700/60 bg-[#06121f]/80 opacity-65'
                }`}
              >
                <div className="flex h-13 w-13 shrink-0 items-center justify-center border border-[#43e8ff]/30 bg-[#04101c]">
                  <div className={unlocked ? '' : 'opacity-35 grayscale'}>
                    <PixelBuddySprite id={buddy.id} size={40} />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-xs text-white uppercase">
                      {buddy.name}
                    </span>
                    {active ? (
                      <span className="border border-[#43e8ff] bg-[#43e8ff]/15 px-1.5 py-0.5 font-pixel text-[9px] text-[#43e8ff] uppercase">
                        Active
                      </span>
                    ) : !unlocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                    ) : null}
                  </div>
                  <div className="text-[10px] text-[#7ca9c2] italic">{buddy.species}</div>
                  <p className="mt-1 text-[11px] leading-snug text-[#a8cfe2]">
                    {unlocked ? buddy.description : `Unlock: ${buddy.unlockRequirement}`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

interface SettingsLogbookModalProps {
  open: boolean;
  onClose: () => void;
  stats: PlayerStats;
  settings: PlayerSettings;
  onUpdateSettings: (patch: Partial<PlayerSettings>) => void;
}

export const SettingsLogbookModal: React.FC<SettingsLogbookModalProps> = ({
  open,
  onClose,
  stats,
  settings,
  onUpdateSettings,
}) => {
  const maxTierCount = Math.max(
    1,
    ...TIER_ORDER.map((id) => stats.tierCounts[id] ?? 0)
  );
  const avgDepth =
    stats.gamesPlayed > 0
      ? Math.round(stats.totalMetersDived / stats.gamesPlayed)
      : 0;

  return (
    <ModalShell
      open={open}
      title="Logbook & Settings"
      subtitle="Personal ocean telemetry and visual preferences."
      onClose={onClose}
    >
      <div className="space-y-6">
        <div>
          <div className="mb-2.5 flex items-center gap-2 font-pixel text-xs tracking-wider text-[#43e8ff] uppercase">
            <Trophy className="h-3.5 w-3.5" />
            <span>Diver Stats</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="border border-[#43e8ff]/30 bg-[#081b2d] p-3">
              <div className="text-[10px] text-[#7ca9c2] uppercase">Streak</div>
              <div className="mt-1 font-pixel text-lg text-white tabular-nums">
                {stats.currentStreak}
              </div>
              <div className="text-[10px] text-[#6694ad] tabular-nums">
                Best {stats.bestStreak}
              </div>
            </div>
            <div className="border border-[#43e8ff]/30 bg-[#081b2d] p-3">
              <div className="text-[10px] text-[#7ca9c2] uppercase">Best Classic</div>
              <div className="mt-1 font-pixel text-lg text-[#43e8ff] tabular-nums">
                {stats.bestClassicDepth.toLocaleString()}m
              </div>
              <div className="text-[10px] text-[#6694ad]">Max 7,000m</div>
            </div>
            <div className="border border-[#43e8ff]/30 bg-[#081b2d] p-3">
              <div className="text-[10px] text-[#7ca9c2] uppercase">Best Endless</div>
              <div className="mt-1 font-pixel text-lg text-[#ff7b9c] tabular-nums">
                {stats.bestEndlessDepth.toLocaleString()}m
              </div>
              <div className="text-[10px] text-[#6694ad]">No ceiling</div>
            </div>
            <div className="border border-[#43e8ff]/30 bg-[#081b2d] p-3">
              <div className="text-[10px] text-[#7ca9c2] uppercase">Avg Dive</div>
              <div className="mt-1 font-pixel text-lg text-white tabular-nums">
                {avgDepth.toLocaleString()}m
              </div>
              <div className="text-[10px] text-[#6694ad] tabular-nums">
                {stats.gamesPlayed} dives
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2.5 font-pixel text-xs tracking-wider text-[#43e8ff] uppercase">
            Rarity Distribution
          </div>
          <div className="space-y-1.5 border border-[#43e8ff]/25 bg-[#071828] p-3.5">
            {TIER_ORDER.map((id) => {
              const t = TIERS[id];
              const count = stats.tierCounts[id] ?? 0;
              const pct = Math.round((count / maxTierCount) * 100);
              return (
                <div key={id} className="flex items-center gap-3 text-xs">
                  <div className="w-32 shrink-0 truncate font-medium" style={{ color: t.color }}>
                    {t.shortLabel}
                  </div>
                  <div className="h-3 flex-1 bg-[#0c243a]">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${Math.max(count > 0 ? 5 : 0, pct)}%`,
                        backgroundColor: t.color,
                      }}
                    />
                  </div>
                  <div className="w-8 shrink-0 text-right font-mono text-xs text-[#c7e7f7] tabular-nums">
                    {count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2.5 font-pixel text-xs tracking-wider text-[#43e8ff] uppercase">
            Preferences
          </div>
          <div className="divide-y divide-[#43e8ff]/20 border border-[#43e8ff]/30 bg-[#081b2d]">
            {[
              {
                key: 'soundEnabled' as const,
                label: 'Underwater Sound FX',
                desc: 'Sonar ticks, plunge splashes, and rarity tier chimes.',
              },
              {
                key: 'scanlinesEnabled' as const,
                label: 'Retro CRT Scanlines',
                desc: 'Subtle horizontal monitor lines matching classic Krillion.',
              },
              {
                key: 'colorblindSymbols' as const,
                label: 'Tier Shape Symbols',
                desc: 'Pair rarity badges with distinct geometric icons (★ ⬟ ◇ □ △ ○).',
              },
              {
                key: 'reducedMotion' as const,
                label: 'Reduced Motion',
                desc: 'Minimize canvas plunge streaks and screen shake effects.',
              },
            ].map((item) => {
              const checked = settings[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{item.label}</div>
                    <div className="text-[11px] text-[#7ca9c2]">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => onUpdateSettings({ [item.key]: !checked })}
                    className={`relative h-6 w-12 shrink-0 border transition ${
                      checked
                        ? 'border-[#43e8ff] bg-[#43e8ff]/25'
                        : 'border-slate-600 bg-[#05101b]'
                    }`}
                  >
                    <span
                      className={`block h-4 w-4 transition-transform ${
                        checked
                          ? 'translate-x-6 bg-[#43e8ff]'
                          : 'translate-x-1 bg-slate-500'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  open,
  onClose,
}) => (
  <ModalShell
    open={open}
    title="How to Play Krillion"
    subtitle="Reverse trivia: think of the valid answer almost nobody else will type."
    onClose={onClose}
  >
    <div className="space-y-5 text-xs leading-relaxed text-[#b9deef]">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="border border-[#43e8ff]/35 bg-[#081b2d] p-3">
          <div className="font-pixel text-[11px] text-[#43e8ff] uppercase">1. 25 Seconds</div>
          <p className="mt-1">
            Type any valid answer before your oxygen runs out. Invalid guesses bounce back so you can try again.
          </p>
        </div>
        <div className="border border-[#43e8ff]/35 bg-[#081b2d] p-3">
          <div className="font-pixel text-[11px] text-[#43e8ff] uppercase">2. Rarer = Deeper</div>
          <p className="mt-1">
            Every rarity point drops your krill 10 meters deeper. Dodge obvious &ldquo;Plankton&rdquo; answers.
          </p>
        </div>
        <div className="border border-[#43e8ff]/35 bg-[#081b2d] p-3">
          <div className="font-pixel text-[11px] text-[#43e8ff] uppercase">3. Reach the Trench</div>
          <p className="mt-1">
            Daily Dive is 7 prompts (7,000m max). Unlimited ∞ runs forever until you decide to surface!
          </p>
        </div>
      </div>

      <div>
        <div className="mb-2 font-pixel text-xs tracking-wider text-[#43e8ff] uppercase">
          6 Rarity Tiers
        </div>
        <div className="space-y-1.5">
          {TIER_ORDER.filter((id) => id !== 'missed').map((id) => {
            const t = TIERS[id];
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-3 border border-[#43e8ff]/20 bg-[#071726] px-3.5 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm">{t.emoji}</span>
                  <div>
                    <span className="font-pixel text-xs uppercase" style={{ color: t.color }}>
                      {t.label}
                    </span>
                    <div className="text-[11px] text-[#8ab6cc]">{t.description}</div>
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono tabular-nums">
                  <div className="text-xs font-bold text-white">+{t.meters}m</div>
                  <div className="text-[10px] text-[#7ca9c2]">{t.points} pts</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 font-pixel text-xs tracking-wider text-[#43e8ff] uppercase">
          Ocean Depth Zones
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {OCEAN_ZONES.map((z) => (
            <div
              key={z.id}
              className="flex items-center justify-between border border-[#43e8ff]/20 bg-[#071726] px-3 py-2"
            >
              <span className="font-pixel text-[11px] uppercase" style={{ color: z.accentColor }}>
                {z.name}
              </span>
              <span className="font-mono text-[11px] text-[#8cb9cf] tabular-nums">
                {z.minDepth.toLocaleString()}m+
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </ModalShell>
);
