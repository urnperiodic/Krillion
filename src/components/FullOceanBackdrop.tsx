import React, { useEffect, useRef } from 'react';
import {
  KRILL_SKINS,
  OCEAN_AREAS,
  OCEAN_MILESTONES,
  OCEAN_ZONES,
} from '../data/ocean';
import type {
  DiveBuddyId,
  KrillSkinId,
  OceanAreaId,
  RarityTierId,
} from '../types/game';

interface FullOceanBackdropProps {
  depth: number;
  surfaceMode: boolean;
  selectedBuddy: DiveBuddyId;
  selectedSkin: KrillSkinId;
  activeArea: OceanAreaId | null;
  lastTier: RarityTierId | null;
  plungeTrigger: number;
  reducedMotion: boolean;
}

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

const DEPTH_STOPS: { depth: number; top: ColorRGB; bottom: ColorRGB }[] = [
  { depth: 0, top: { r: 16, g: 108, b: 142 }, bottom: { r: 9, g: 64, b: 96 } },
  { depth: 200, top: { r: 11, g: 64, b: 102 }, bottom: { r: 6, g: 31, b: 62 } },
  { depth: 1000, top: { r: 6, g: 24, b: 56 }, bottom: { r: 3, g: 11, b: 30 } },
  { depth: 4000, top: { r: 4, g: 10, b: 26 }, bottom: { r: 2, g: 4, b: 14 } },
  { depth: 6000, top: { r: 5, g: 5, b: 18 }, bottom: { r: 1, g: 2, b: 8 } },
  { depth: 11000, top: { r: 2, g: 2, b: 9 }, bottom: { r: 0, g: 1, b: 4 } },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getWaterGradient(
  depth: number,
  areaId: OceanAreaId | null,
  surfaceMode: boolean
): { top: string; bottom: string } {
  if (surfaceMode) {
    return { top: 'rgb(8, 31, 51)', bottom: 'rgb(4, 14, 26)' };
  }
  if (areaId) {
    const area = OCEAN_AREAS.find((a) => a.id === areaId);
    if (area) {
      const darkFactor = Math.max(0.42, 1 - depth / 11500);
      return {
        top: `rgb(${Math.round(area.tintTop[0] * darkFactor)}, ${Math.round(
          area.tintTop[1] * darkFactor
        )}, ${Math.round(area.tintTop[2] * darkFactor)})`,
        bottom: `rgb(${Math.round(area.tintBottom[0] * darkFactor)}, ${Math.round(
          area.tintBottom[1] * darkFactor
        )}, ${Math.round(area.tintBottom[2] * darkFactor)})`,
      };
    }
  }

  const clamped = Math.max(0, Math.min(11000, depth));
  let lower = DEPTH_STOPS[0];
  let upper = DEPTH_STOPS[DEPTH_STOPS.length - 1];
  for (let i = 0; i < DEPTH_STOPS.length - 1; i++) {
    if (clamped >= DEPTH_STOPS[i].depth && clamped <= DEPTH_STOPS[i + 1].depth) {
      lower = DEPTH_STOPS[i];
      upper = DEPTH_STOPS[i + 1];
      break;
    }
  }
  const t = (clamped - lower.depth) / Math.max(1, upper.depth - lower.depth);
  return {
    top: `rgb(${Math.round(lerp(lower.top.r, upper.top.r, t))}, ${Math.round(
      lerp(lower.top.g, upper.top.g, t)
    )}, ${Math.round(lerp(lower.top.b, upper.top.b, t))})`,
    bottom: `rgb(${Math.round(lerp(lower.bottom.r, upper.bottom.r, t))}, ${Math.round(
      lerp(lower.bottom.g, upper.bottom.g, t)
    )}, ${Math.round(lerp(lower.bottom.b, upper.bottom.b, t))})`,
  };
}

function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const s = Math.round(scale);
  const blocks = [
    [3, 0, 5, 1],
    [2, 1, 8, 1],
    [1, 2, 11, 1],
    [0, 3, 14, 2],
  ];
  ctx.fillStyle = '#f8fcff';
  for (const [bx, by, bw, bh] of blocks) {
    ctx.fillRect(Math.round(x + bx * s), Math.round(y + by * s), bw * s, bh * s);
  }
  ctx.fillStyle = '#dceef5';
  ctx.fillRect(Math.round(x + 1 * s), Math.round(y + 4 * s), 12 * s, s);
  ctx.restore();
}

function drawPixelBoat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  t: number
) {
  ctx.save();
  const rock = Math.sin(t * 1.9) * 0.045;
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rock);

  const p = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(gx * px),
      Math.round(gy * px),
      Math.round(gw * px),
      Math.round(gh * px)
    );
  };

  p(-12, 0, 24, 3, '#102133');
  p(-10, 3, 20, 2, '#0c1927');
  p(-13, -1, 4, 2, '#102133');
  p(9, -1, 4, 2, '#102133');
  p(-4, -6, 10, 6, '#152b42');
  p(-2, -5, 2, 2, '#cde6f0');
  p(2, -5, 2, 2, '#cde6f0');
  p(-5, -7, 12, 1, '#102133');
  p(0, -19, 1.5, 12, '#102133');
  const wave = Math.sin(t * 5.2) > 0 ? 1 : 0;
  p(-7, -18, 7, 3, '#ff4f7b');
  p(-9, -17 + wave, 3, 2, '#ff4f7b');
  p(-5, -18, 4, 1, '#ff7a9b');

  ctx.restore();
}

function drawPixelKrill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  px: number,
  t: number,
  divingTilt: number,
  skin: { primary: string; highlight: string; shadow: string },
  glow: string | null
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(divingTilt);

  if (glow) {
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.24;
    ctx.fillRect(-10 * px, -7 * px, 20 * px, 14 * px);
    ctx.globalAlpha = 1;
  }

  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round((x - 8) * px),
      Math.round((y - 8) * px),
      Math.round(w * px),
      Math.round(h * px)
    );
  };

  p(11, 2, 3, 1, skin.highlight);
  p(10, 3, 2, 1, skin.primary);
  p(12, 4, 3, 1, skin.highlight);
  p(8, 4, 4, 3, skin.primary);
  p(9, 4, 2, 1, skin.highlight);
  p(11, 5, 1, 1, '#04111f');
  p(11, 4, 1, 1, '#ffffff');
  p(5, 5, 3, 3, skin.primary);
  p(6, 5, 2, 1, skin.highlight);
  p(3, 6, 3, 3, skin.shadow);
  p(4, 6, 1, 1, skin.primary);
  p(1, 8, 3, 2, skin.shadow);
  p(0, 7, 2, 1, skin.primary);
  p(0, 10, 2, 1, skin.primary);

  const leg = Math.sin(t * 15) > 0 ? 1 : 0;
  p(5, 9 + leg, 1, 2, skin.highlight);
  p(7, 8 + (1 - leg), 1, 3, skin.highlight);
  p(9, 7 + leg, 1, 3, skin.highlight);
  p(11, 7 + (1 - leg), 1, 2, skin.highlight);

  ctx.restore();
}

function drawBuddy(
  ctx: CanvasRenderingContext2D,
  buddy: DiveBuddyId,
  cx: number,
  cy: number,
  px: number,
  t: number
) {
  if (buddy === 'krill') return;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + Math.sin(t * 3.1) * 5));
  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round((x - 6) * px),
      Math.round((y - 6) * px),
      Math.round(w * px),
      Math.round(h * px)
    );
  };

  if (buddy === 'pufferfish') {
    p(2, 2, 7, 7, '#facc15');
    p(3, 6, 5, 3, '#fef9c3');
    p(0, 4, 2, 3, '#eab308');
    p(7, 4, 1, 1, '#04111f');
    p(4, 3, 1, 1, '#ca8a04');
  } else if (buddy === 'moon_jelly') {
    p(2, 2, 8, 4, '#43e8ff');
    p(3, 2, 6, 2, '#ccf7ff');
    const w = Math.sin(t * 5) > 0 ? 1 : 0;
    p(3, 6, 1, 4 + w, '#7dd3fc');
    p(6, 6, 1, 5 - w, '#43e8ff');
    p(8, 6, 1, 4 + w, '#7dd3fc');
  } else if (buddy === 'giant_squid') {
    p(4, 1, 4, 6, '#f472b6');
    p(3, 2, 6, 2, '#ec4899');
    p(4, 5, 1, 1, '#ffffff');
    p(7, 5, 1, 1, '#ffffff');
    p(3, 7, 1, 4, '#db2777');
    p(5, 7, 1, 5, '#f472b6');
    p(8, 7, 1, 4, '#db2777');
  } else if (buddy === 'dumbo_octopus') {
    p(1, 3, 2, 2, '#fdba74');
    p(9, 3, 2, 2, '#fdba74');
    p(3, 2, 6, 7, '#fb923c');
    p(4, 5, 1, 1, '#04111f');
    p(7, 5, 1, 1, '#04111f');
    p(2, 9, 8, 2, '#ea580c');
  } else if (buddy === 'anglerfish') {
    p(7, 1, 3, 1, '#94a3b8');
    p(9, 2, 2, 2, '#43e8ff');
    p(2, 4, 7, 6, '#7e22ce');
    p(0, 5, 2, 4, '#581c87');
    p(7, 5, 1, 1, '#fef08a');
    p(7, 8, 2, 1, '#ffffff');
  } else if (buddy === 'coelacanth') {
    p(2, 4, 8, 5, '#10b981');
    p(0, 5, 2, 3, '#34d399');
    p(4, 5, 1, 1, '#a7f3d0');
    p(6, 7, 1, 1, '#a7f3d0');
    p(8, 5, 1, 1, '#fef08a');
  } else if (buddy === 'leviathan') {
    p(7, 1, 2, 2, '#ff4f7b');
    p(6, 3, 4, 2, '#43e8ff');
    p(3, 5, 4, 2, '#0ea5e9');
    p(1, 7, 4, 2, '#43e8ff');
    p(9, 3, 1, 1, '#04111f');
  }
  ctx.restore();
}

function drawSectionCreature(
  ctx: CanvasRenderingContext2D,
  type: string,
  x: number,
  y: number,
  t: number
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  if (type === 'coral_school') {
    // Bright sunlit reef fish school
    for (let i = 0; i < 4; i++) {
      const ox = i * 16 - 24;
      const oy = Math.sin(t * 3 + i) * 4 + (i % 2) * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(250, 204, 21, 0.5)';
      ctx.fillRect(ox, oy, 10, 5);
      ctx.fillRect(ox - 4, oy - 1, 4, 7);
    }
  } else if (type === 'turtle') {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.fillRect(-16, -6, 26, 12);
    ctx.fillRect(10, -4, 8, 6);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.fillRect(-10, -12, 8, 6);
    ctx.fillRect(-10, 6, 8, 6);
  } else if (type === 'jelly') {
    const pulse = Math.sin(t * 4) * 3;
    ctx.fillStyle = 'rgba(67, 232, 255, 0.45)';
    ctx.fillRect(-14, -10, 28, 10);
    ctx.fillStyle = 'rgba(186, 247, 255, 0.5)';
    ctx.fillRect(-9, -8, 18, 4);
    ctx.fillStyle = 'rgba(67, 232, 255, 0.35)';
    ctx.fillRect(-10, 0, 3, 18 + pulse);
    ctx.fillRect(-2, 0, 3, 22 - pulse);
    ctx.fillRect(6, 0, 3, 16 + pulse);
  } else if (type === 'squid') {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.fillRect(-10, -16, 20, 22);
    ctx.fillRect(-15, -12, 30, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -2, 3, 3);
    ctx.fillRect(3, -2, 3, 3);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.38)';
    ctx.fillRect(-8, 6, 3, 20);
    ctx.fillRect(-1, 6, 3, 24);
    ctx.fillRect(6, 6, 3, 18);
  } else if (type === 'whale') {
    ctx.fillStyle = 'rgba(30, 64, 110, 0.65)';
    ctx.fillRect(-52, -12, 84, 24);
    ctx.fillRect(32, -6, 20, 12);
    ctx.fillRect(50, -16, 10, 32);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.fillRect(-42, -2, 4, 4);
  } else if (type === 'titanic') {
    ctx.fillStyle = 'rgba(18, 35, 62, 0.9)';
    ctx.fillRect(-72, 0, 144, 20);
    ctx.fillRect(-52, -10, 104, 10);
    ctx.fillRect(-38, -26, 10, 16);
    ctx.fillRect(-14, -26, 10, 16);
    ctx.fillRect(10, -26, 10, 16);
    ctx.fillRect(34, -22, 10, 12);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
    for (let i = -44; i <= 40; i += 14) {
      ctx.fillRect(i, -6, 4, 3);
    }
  } else if (type === 'angler') {
    ctx.fillStyle = 'rgba(126, 34, 206, 0.65)';
    ctx.fillRect(-16, -8, 28, 18);
    ctx.fillRect(-24, -4, 8, 10);
    ctx.fillStyle = '#43e8ff';
    const glow = 0.55 + 0.45 * Math.sin(t * 6);
    ctx.globalAlpha = glow;
    ctx.fillRect(14, -18, 8, 8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8, 2, 3, 4);
    ctx.fillRect(12, 2, 3, 4);
  } else if (type === 'vent') {
    ctx.fillStyle = 'rgba(24, 32, 48, 0.92)';
    ctx.fillRect(-20, 0, 40, 44);
    ctx.fillRect(-12, -10, 24, 10);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.72)';
    ctx.fillRect(-8, -18, 16, 10);
    ctx.fillStyle = 'rgba(255, 79, 123, 0.5)';
    ctx.fillRect(-4, -28 + Math.sin(t * 5) * 4, 8, 8);
  } else if (type === 'oarfish') {
    ctx.fillStyle = 'rgba(67, 232, 255, 0.5)';
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(
        -48 + i * 11,
        Math.round(Math.sin(t * 4 + i * 0.7) * 6),
        10,
        5
      );
    }
    ctx.fillStyle = '#ff4f7b';
    ctx.fillRect(46, -8, 6, 8);
  }

  ctx.restore();
}

export const FullOceanBackdrop: React.FC<FullOceanBackdropProps> = ({
  depth,
  surfaceMode,
  selectedBuddy,
  selectedSkin,
  activeArea,
  lastTier,
  plungeTrigger,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const areaObj = activeArea ? OCEAN_AREAS.find((a) => a.id === activeArea) : null;
  const visualTargetDepth = surfaceMode
    ? 0
    : Math.max(45, depth + (areaObj ? areaObj.startDepthVisual : 0));

  const targetDepthRef = useRef(visualTargetDepth);
  const currentDepthRef = useRef(visualTargetDepth);
  const plungeBurstRef = useRef(0);
  const prevTriggerRef = useRef(plungeTrigger);

  useEffect(() => {
    targetDepthRef.current = visualTargetDepth;
    if (reducedMotion) {
      currentDepthRef.current = visualTargetDepth;
    }
  }, [visualTargetDepth, reducedMotion]);

  useEffect(() => {
    if (plungeTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = plungeTrigger;
      plungeBurstRef.current = 1;
    }
  }, [plungeTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const skinObj = KRILL_SKINS.find((s) => s.id === selectedSkin) ?? KRILL_SKINS[0];

    const particles = Array.from({ length: 72 }, (_, i) => ({
      x: (i * 53 + 17) % 100,
      y: (i * 37 + 11) % 100,
      size: i % 5 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
      speed: 0.22 + (i % 6) * 0.09,
      biolum: i % 3 === 0,
    }));

    const clouds = [
      { x: 0.01, y: 0.08, scale: 9, speed: 4.5, alpha: 0.72 },
      { x: 0.36, y: 0.03, scale: 14, speed: 3.1, alpha: 0.88 },
      { x: 0.82, y: 0.04, scale: 12, speed: 3.8, alpha: 0.8 },
      { x: 0.62, y: 0.16, scale: 8, speed: 5.2, alpha: 0.55 },
    ];

    const ambientFish = Array.from({ length: 9 }, (_, i) => ({
      x: (i * 19 + 7) % 100,
      depth: 35 + i * 28,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 8 + (i % 4) * 4,
    }));

    // Depth-keyed fauna & landmarks across all 5 pelagic sections
    const landmarks = [
      { depth: 90, xRatio: 0.78, type: 'coral_school' },
      { depth: 170, xRatio: 0.2, type: 'turtle' },
      { depth: 420, xRatio: 0.8, type: 'jelly' },
      { depth: 780, xRatio: 0.22, type: 'jelly' },
      { depth: 1450, xRatio: 0.18, type: 'squid' },
      { depth: 2250, xRatio: 0.8, type: 'whale' },
      { depth: 3100, xRatio: 0.2, type: 'squid' },
      { depth: 3800, xRatio: 0.22, type: 'titanic' },
      { depth: 4650, xRatio: 0.8, type: 'angler' },
      { depth: 5450, xRatio: 0.2, type: 'vent' },
      { depth: 6600, xRatio: 0.76, type: 'oarfish' },
      { depth: 7800, xRatio: 0.24, type: 'vent' },
      { depth: 9400, xRatio: 0.74, type: 'oarfish' },
    ];

    // Wake bubbles trailing upward behind Pip the Krill during dives
    const wakeBubbles = Array.from({ length: 14 }, (_, i) => ({
      offsetX: ((i * 17) % 24) - 12,
      phase: (i / 14) * 1.0,
      size: i % 3 === 0 ? 5 : 3,
    }));

    let animId = 0;

    const render = (nowMs: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (
        canvas.width !== Math.floor(w * dpr) ||
        canvas.height !== Math.floor(h * dpr)
      ) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const diff = targetDepthRef.current - currentDepthRef.current;
      if (Math.abs(diff) > 0.35 && !reducedMotion) {
        currentDepthRef.current += diff * 0.055;
      } else {
        currentDepthRef.current = targetDepthRef.current;
      }

      if (plungeBurstRef.current > 0.01) {
        plungeBurstRef.current *= 0.952;
      } else {
        plungeBurstRef.current = 0;
      }

      const curDepth = currentDepthRef.current;
      const velocity = Math.min(1, Math.abs(diff) / 240);
      const t = reducedMotion ? 0 : nowMs / 1000;

      // Waterline Y position
      const pxPerMeterWorld = surfaceMode ? 1.75 : 0.42;
      const anchorY = surfaceMode ? Math.round(h * 0.615) : Math.round(h * 0.46);
      const waterlineY = surfaceMode
        ? Math.round(h * 0.615 - curDepth * 1.75)
        : Math.round(anchorY - curDepth * pxPerMeterWorld);

      // 1. Ocean Gradient Backdrop (transforms clearly across Sunlight -> Twilight -> Midnight -> Abyssal -> Hadal)
      const { top: waterTop, bottom: waterBot } = getWaterGradient(
        curDepth,
        activeArea,
        surfaceMode
      );
      const waterGrad = ctx.createLinearGradient(0, Math.max(0, waterlineY), 0, h);
      waterGrad.addColorStop(0, waterTop);
      waterGrad.addColorStop(1, waterBot);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Retro Sky, Sun Glow, Clouds, Pixel Boat & Rolling Waves (Surface + shallow start of dive)
      if (waterlineY > -140) {
        const skyHeight = Math.max(0, waterlineY + 26);
        const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(200, skyHeight));
        skyGrad.addColorStop(0, '#8ec0d6');
        skyGrad.addColorStop(0.45, '#c2dde8');
        skyGrad.addColorStop(0.86, '#e5f1f5');
        skyGrad.addColorStop(1, '#d1e5ed');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, skyHeight);

        const sunGrad = ctx.createRadialGradient(
          w * 0.85,
          Math.max(-40, waterlineY - h * 0.6),
          12,
          w * 0.85,
          Math.max(-40, waterlineY - h * 0.6),
          220
        );
        sunGrad.addColorStop(0, 'rgba(255, 248, 200, 0.55)');
        sunGrad.addColorStop(1, 'rgba(255, 248, 200, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, w, skyHeight);

        for (const c of clouds) {
          const cx = ((c.x * w + t * c.speed) % (w + 260)) - 140;
          const cy = waterlineY - h * (0.56 - c.y);
          if (cy > -90 && cy < waterlineY - 20) {
            drawPixelCloud(ctx, cx, cy, c.scale, c.alpha);
          }
        }

        const boatX = w * 0.305;
        const boatWave = Math.sin(t * 1.9 + boatX * 0.012) * 5;
        drawPixelBoat(ctx, boatX, waterlineY - 12 + boatWave, 4, t);

        ctx.beginPath();
        ctx.moveTo(0, waterlineY + 40);
        for (let x = 0; x <= w; x += 24) {
          const wy =
            waterlineY -
            2 +
            Math.sin(x * 0.008 - t * 1.4) * 7 +
            Math.cos(x * 0.02 + t) * 2;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(w, waterlineY + 80);
        ctx.lineTo(0, waterlineY + 80);
        ctx.closePath();
        ctx.fillStyle = '#0f304c';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, waterlineY + 60);
        for (let x = 0; x <= w; x += 20) {
          const wy =
            waterlineY +
            4 +
            Math.sin(x * 0.011 + t * 1.9) * 6 +
            Math.sin(x * 0.025 - t * 1.2) * 2;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(w, waterlineY + 120);
        ctx.lineTo(0, waterlineY + 120);
        ctx.closePath();
        ctx.fillStyle = waterTop;
        ctx.fill();
      }

      // 3. Sunlight Zone Diagonal God-Rays (0m - 650m)
      if (!surfaceMode && curDepth < 700) {
        const rayAlpha = Math.max(0, 1 - curDepth / 700) * 0.14;
        ctx.save();
        ctx.fillStyle = `rgba(186, 244, 255, ${rayAlpha.toFixed(3)})`;
        for (let i = 0; i < 6; i++) {
          const rx = w * (0.08 + i * 0.18) + Math.sin(t * 0.65 + i) * 26;
          ctx.beginPath();
          ctx.moveTo(rx, Math.max(0, waterlineY));
          ctx.lineTo(rx + 46, Math.max(0, waterlineY));
          ctx.lineTo(rx - 50, h);
          ctx.lineTo(rx - 115, h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Distinct Section Terrain & Biome Silhouettes
      if (!surfaceMode) {
        // Coral Reef Shelves (Sunlight Zone < 280m or Coral Reef area)
        if (curDepth < 280 || activeArea === 'coral_shallows') {
          const alpha = activeArea === 'coral_shallows' ? 0.26 : Math.max(0, 1 - curDepth / 280) * 0.24;
          ctx.fillStyle = `rgba(255, 79, 123, ${alpha.toFixed(2)})`;
          for (let i = 0; i < 6; i++) {
            const cy =
              (((i * 170 - curDepth * 0.55) % (h + 160)) + h + 160) % (h + 160) - 80;
            ctx.fillRect(0, Math.round(cy), 28 + (i % 3) * 14, 16);
            ctx.fillRect(w - 34 - (i % 2) * 14, Math.round(cy + 36), 34 + (i % 2) * 14, 16);
          }
        }

        // Swaying Kelp Fronds (Twilight Zone 180m - 1050m or Kelp area)
        if ((curDepth >= 180 && curDepth <= 1100) || activeArea === 'kelp_twilight') {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
          for (let side = 0; side < 2; side++) {
            const baseX = side === 0 ? 22 : w - 38;
            for (let y = 0; y < h; y += 22) {
              const sway = Math.round(Math.sin(t * 2.1 + y * 0.03 + side) * 9);
              ctx.fillRect(baseX + sway, y, 7, 20);
              ctx.fillRect(baseX + sway + (side === 0 ? 7 : -9), y + 6, 9, 6);
            }
          }
        }

        // Abyssal Hydrothermal Embers (Abyssal Zone 3800m - 6200m or Hydrothermal area)
        if ((curDepth >= 3800 && curDepth <= 6400) || activeArea === 'hydrothermal_abyss') {
          for (let i = 0; i < 18; i++) {
            const ex = (i * 97 + 40) % w;
            const ey = h - ((t * 52 + i * 63) % h);
            ctx.fillStyle =
              i % 2 === 0 ? 'rgba(251, 146, 60, 0.44)' : 'rgba(255, 79, 123, 0.34)';
            ctx.fillRect(Math.round(ex), Math.round(ey), 4, 4);
          }
        }

        // Narrowing Hadal Trench Rocky Canyon Walls (5,500m+ or Mariana Trench area)
        if (curDepth > 5400 || activeArea === 'mariana_trench') {
          const factor =
            activeArea === 'mariana_trench'
              ? 0.92
              : Math.min(1, (curDepth - 5400) / 1800);
          const wallW = Math.round(factor * Math.min(104, w * 0.095));
          ctx.fillStyle = '#02040b';
          for (let y = 0; y < h; y += 18) {
            const jl = Math.round(Math.sin((y + curDepth * 0.35) * 0.05) * 14);
            const jr = Math.round(Math.cos((y + curDepth * 0.35) * 0.05) * 14);
            ctx.fillRect(0, y, Math.max(10, wallW + jl), 18);
            ctx.fillRect(w - Math.max(10, wallW + jr), y, Math.max(10, wallW + jr), 18);
          }
        }
      }

      // 5. Horizontal Ocean Section Boundary Dividers (Sunlight / Twilight / Midnight / Abyssal / Hadal)
      if (!surfaceMode) {
        ctx.save();
        for (const zone of OCEAN_ZONES) {
          if (zone.minDepth === 0) continue;
          const zy = Math.round(anchorY + (zone.minDepth - curDepth) * pxPerMeterWorld);
          if (zy < -30 || zy > h + 30) continue;

          // Dashed full-width horizontal pelagic boundary line
          ctx.strokeStyle = zone.accentColor;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(0, zy);
          ctx.lineTo(w, zy);
          ctx.stroke();
          ctx.setLineDash([]);

          // Pelagic section title stamp sitting right on the boundary line
          ctx.globalAlpha = 0.85;
          ctx.font = '700 11px "Silkscreen", monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = zone.accentColor;
          const labelX = w > 1024 ? 175 : 22;
          ctx.fillText(
            `▼ ${zone.name.toUpperCase()} · ${zone.minDepth.toLocaleString()}M`,
            labelX,
            zy - 7
          );
        }
        ctx.restore();
      }

      // 6. Ambient Surface Fish
      for (const f of ambientFish) {
        const fy = waterlineY + f.depth * 2.2;
        if (fy < waterlineY + 18 || fy > h + 30) continue;
        const fx =
          (((f.x * 0.01 * w + t * f.speed * f.dir) % (w + 80)) + w + 80) % (w + 80) - 40;
        ctx.fillStyle = 'rgba(25, 58, 86, 0.42)';
        ctx.fillRect(Math.round(fx), Math.round(fy), 12, 5);
        ctx.fillRect(Math.round(fx + (f.dir > 0 ? -4 : 12)), Math.round(fy - 2), 4, 9);
      }

      // 7. Bubbles, Marine Snow & Bioluminescence
      for (const pt of particles) {
        const speedMult = 1 + velocity * 9 + plungeBurstRef.current * 6;
        const pyRaw =
          (pt.y * 0.01 * h - (t * 28 * pt.speed * speedMult + curDepth * 0.35)) % h;
        const py = pyRaw < 0 ? pyRaw + h : pyRaw;
        if (py < waterlineY + 12) continue;
        const pxPos = pt.x * 0.01 * w + Math.sin(t * 1.4 + pt.y) * 6;

        if (curDepth > 1000 && pt.biolum) {
          const pulse = 0.28 + 0.48 * Math.sin(t * 2.8 + pt.x);
          ctx.fillStyle =
            curDepth > 5500
              ? `rgba(255, 79, 123, ${pulse.toFixed(2)})`
              : curDepth > 3800
                ? `rgba(192, 132, 252, ${pulse.toFixed(2)})`
                : `rgba(67, 232, 255, ${pulse.toFixed(2)})`;
          ctx.fillRect(Math.round(pxPos), Math.round(py), pt.size, pt.size);
        } else {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.18)';
          ctx.fillRect(Math.round(pxPos), Math.round(py), pt.size, pt.size);
        }
      }

      // 8. Vertical Plunge Speed-Streaks during active drops
      if ((velocity > 0.12 || plungeBurstRef.current > 0.16) && !reducedMotion) {
        const streakAlpha = Math.min(0.5, velocity * 0.38 + plungeBurstRef.current * 0.34);
        ctx.fillStyle =
          lastTier === 'one_in_a_krillion'
            ? `rgba(255, 79, 123, ${streakAlpha.toFixed(2)})`
            : `rgba(67, 232, 255, ${streakAlpha.toFixed(2)})`;
        for (let i = 0; i < 16; i++) {
          const sx = (i * 113 + 31) % w;
          const sy = h - ((t * 640 + i * 97) % (h + 100));
          if (sy < waterlineY + 10) continue;
          ctx.fillRect(sx, Math.round(sy), 2, 28 + (i % 3) * 16);
        }
      }

      // 9. Depth-Keyed Ocean Fauna & Landmarks Scrolling Past
      if (!surfaceMode) {
        for (const lm of landmarks) {
          const ly = anchorY + (lm.depth - curDepth) * pxPerMeterWorld;
          if (ly < -90 || ly > h + 90) continue;
          const lx = lm.xRatio * w + Math.sin(t * 0.75 + lm.depth) * 18;
          drawSectionCreature(ctx, lm.type, lx, ly, t);
        }
      }

      // 10. Animated Pip the Krill + Rising Bubble Wake + Dive Buddy
      const krillX = surfaceMode ? w * 0.72 : w < 1024 ? w * 0.87 : w * 0.81;
      const krillBaseY = surfaceMode
        ? Math.min(h - 70, waterlineY + 125)
        : anchorY;
      const bobY = reducedMotion ? 0 : Math.sin(t * 2.9) * 7;
      const tilt = surfaceMode
        ? -0.1
        : Math.min(0.85, 0.18 + velocity * 0.65 + plungeBurstRef.current * 0.45);
      const glow =
        curDepth > 1800 || plungeBurstRef.current > 0.25
          ? lastTier === 'one_in_a_krillion'
            ? '#ff4f7b'
            : '#43e8ff'
          : null;

      // Rising bubble wake streaming upward above Pip the Krill during dives
      if (!surfaceMode && !reducedMotion) {
        const wakeIntensity = 0.35 + velocity * 0.65 + plungeBurstRef.current * 0.5;
        for (const b of wakeBubbles) {
          const cycle = (t * (0.9 + velocity * 2.2) + b.phase) % 1;
          const by = krillBaseY + bobY - 14 - cycle * (85 + velocity * 90);
          const bx = krillX + b.offsetX + Math.sin(t * 4 + b.phase * 10) * 5;
          ctx.fillStyle = `rgba(186, 244, 255, ${((1 - cycle) * 0.45 * wakeIntensity).toFixed(2)})`;
          ctx.fillRect(Math.round(bx), Math.round(by), b.size, b.size);
        }
      }

      drawPixelKrill(
        ctx,
        krillX,
        krillBaseY + bobY,
        surfaceMode ? 3.2 : 4.2,
        t,
        tilt,
        skinObj,
        glow
      );

      if (selectedBuddy !== 'krill') {
        drawBuddy(
          ctx,
          selectedBuddy,
          surfaceMode ? krillX + 58 : krillX - 24,
          krillBaseY + bobY + (surfaceMode ? 12 : 76),
          surfaceMode ? 2.6 : 3.2,
          t
        );
      }

      // 11. Authentic Right-Edge Vertical Depth Ruler + Milestone Ticks
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      const rulerStep = surfaceMode ? 100 : curDepth < 1200 ? 100 : 250;
      const rulerPxPerMeter = surfaceMode ? 2.4 : pxPerMeterWorld;
      const rulerAnchorY = surfaceMode ? waterlineY : anchorY;
      const minM = Math.max(
        0,
        Math.floor((curDepth - rulerAnchorY / rulerPxPerMeter) / rulerStep) * rulerStep
      );
      const maxM = curDepth + (h - rulerAnchorY) / rulerPxPerMeter + rulerStep;

      for (let m = minM; m <= maxM; m += rulerStep) {
        const y = Math.round(rulerAnchorY + (m - curDepth) * rulerPxPerMeter);
        if (y < 52 || y > h - 22) continue;
        ctx.fillStyle = 'rgba(164, 212, 238, 0.16)';
        ctx.fillRect(w - 16, y, 12, 1);
        ctx.fillStyle = 'rgba(164, 212, 238, 0.38)';
        ctx.fillText(m === 0 ? '0m' : `-${m.toLocaleString()}m`, w - 22, y + 3);
      }

      if (!surfaceMode) {
        for (const ms of OCEAN_MILESTONES) {
          const y = Math.round(rulerAnchorY + (ms.depth - curDepth) * rulerPxPerMeter);
          if (y < 60 || y > h - 30) continue;
          const passed = curDepth >= ms.depth;
          ctx.fillStyle = passed ? 'rgba(67, 232, 255, 0.45)' : 'rgba(148, 163, 184, 0.22)';
          ctx.fillRect(w - 148, y, 140, 1);
          ctx.fillStyle = passed ? '#43e8ff' : 'rgba(186, 216, 236, 0.55)';
          ctx.fillText(
            `${ms.shortLabel.toUpperCase()} -${ms.depth.toLocaleString()}m`,
            w - 18,
            y - 5
          );
        }
      }

      if (!reducedMotion) {
        animId = window.requestAnimationFrame(render);
      }
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [selectedBuddy, selectedSkin, activeArea, lastTier, surfaceMode, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 h-full w-full pixel-art"
      aria-hidden="true"
    />
  );
};
