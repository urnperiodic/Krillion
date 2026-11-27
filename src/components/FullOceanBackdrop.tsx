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
  summaryMode?: boolean;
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
  { depth: 0, top: { r: 10, g: 58, b: 84 }, bottom: { r: 5, g: 26, b: 44 } },
  { depth: 200, top: { r: 7, g: 31, b: 54 }, bottom: { r: 4, g: 16, b: 32 } },
  { depth: 600, top: { r: 6, g: 18, b: 34 }, bottom: { r: 4, g: 11, b: 22 } },
  { depth: 1200, top: { r: 6, g: 16, b: 31 }, bottom: { r: 3, g: 9, b: 19 } },
  { depth: 4000, top: { r: 4, g: 10, b: 22 }, bottom: { r: 2, g: 5, b: 12 } },
  { depth: 6000, top: { r: 4, g: 6, b: 16 }, bottom: { r: 1, g: 2, b: 7 } },
  { depth: 11000, top: { r: 2, g: 2, b: 8 }, bottom: { r: 0, g: 1, b: 4 } },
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
    return { top: 'rgb(7, 24, 40)', bottom: 'rgb(3, 10, 20)' };
  }
  if (areaId) {
    const area = OCEAN_AREAS.find((a) => a.id === areaId);
    if (area) {
      const darkFactor = Math.max(0.32, 0.72 - depth / 15000);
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
  const rock = Math.sin(t * 1.9) * 0.04;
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

  p(-12, 0, 24, 3, '#0d1b2a');
  p(-10, 3, 20, 2, '#091420');
  p(-13, -1, 4, 2, '#0d1b2a');
  p(9, -1, 4, 2, '#0d1b2a');
  p(-4, -6, 10, 6, '#122438');
  p(-2, -5, 2, 2, '#cde6f0');
  p(2, -5, 2, 2, '#cde6f0');
  p(-5, -7, 12, 1, '#0d1b2a');
  p(0, -19, 1.5, 12, '#0d1b2a');
  const wave = Math.sin(t * 5.2) > 0 ? 1 : 0;
  p(-7, -18, 7, 3, '#ff4f7b');
  p(-9, -17 + wave, 3, 2, '#ff4f7b');
  p(-5, -18, 4, 1, '#ff7a9b');

  ctx.restore();
}

function drawGlowingKrill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  px: number,
  t: number,
  divingTilt: number,
  skin: { primary: string; highlight: string; shadow: string }
) {
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  // Signature neon coral-pink radial glow behind Krill (exact match to screenshots 1, 2 & 4!)
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, px * 11);
  halo.addColorStop(0, `${skin.primary}66`);
  halo.addColorStop(0.45, `${skin.primary}22`);
  halo.addColorStop(1, 'rgba(255, 79, 123, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, px * 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(divingTilt);

  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round((x - 8) * px),
      Math.round((y - 8) * px),
      Math.round(w * px),
      Math.round(h * px)
    );
  };

  // Curved glowing pixel krill silhouette matching screenshots
  p(2, 1, 3, 1, skin.highlight);
  p(5, 2, 2, 1, skin.primary);
  p(3, 3, 2, 1, skin.highlight);
  p(6, 3, 4, 2, skin.primary);
  p(7, 3, 2, 1, skin.highlight);
  p(7, 4, 1, 1, '#04111f');
  p(9, 4, 3, 3, skin.primary);
  p(10, 5, 2, 2, skin.highlight);
  p(9, 7, 3, 3, skin.primary);
  p(8, 9, 3, 2, skin.shadow);
  p(6, 10, 3, 2, skin.primary);
  p(4, 10, 2, 2, skin.shadow);
  p(2, 9, 2, 2, skin.primary);
  p(1, 11, 2, 1, skin.highlight);

  // Subtle wiggling swimmerets
  const leg = Math.sin(t * 14) > 0 ? 1 : 0;
  p(6, 6 + leg, 2, 1, skin.highlight);
  p(6, 8 + (1 - leg), 2, 1, skin.highlight);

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
  } else if (buddy === 'moon_jelly') {
    p(2, 2, 8, 4, '#43e8ff');
    p(3, 2, 6, 2, '#ccf7ff');
    const w = Math.sin(t * 5) > 0 ? 1 : 0;
    p(3, 6, 1, 4 + w, '#7dd3fc');
    p(6, 6, 1, 5 - w, '#43e8ff');
    p(8, 6, 1, 4 + w, '#7dd3fc');
  } else if (buddy === 'giant_squid') {
    p(4, 1, 4, 6, '#ff4b5c');
    p(3, 2, 6, 2, '#e11d48');
    p(4, 5, 1, 1, '#ffffff');
    p(7, 5, 1, 1, '#ffffff');
    p(3, 7, 1, 4, '#ff4b5c');
    p(6, 7, 1, 5, '#ff4b5c');
  } else if (buddy === 'dumbo_octopus') {
    p(1, 3, 2, 2, '#fdba74');
    p(9, 3, 2, 2, '#fdba74');
    p(3, 2, 6, 7, '#fb923c');
    p(4, 5, 1, 1, '#04111f');
    p(7, 5, 1, 1, '#04111f');
  } else if (buddy === 'anglerfish') {
    p(7, 1, 3, 1, '#94a3b8');
    p(9, 2, 2, 2, '#43e8ff');
    p(2, 4, 7, 6, '#7e22ce');
    p(7, 5, 1, 1, '#fef08a');
  } else if (buddy === 'coelacanth') {
    p(2, 4, 8, 5, '#10b981');
    p(0, 5, 2, 3, '#34d399');
    p(8, 5, 1, 1, '#fef08a');
  } else if (buddy === 'leviathan') {
    p(7, 1, 2, 2, '#ff4f7b');
    p(6, 3, 4, 2, '#43e8ff');
    p(3, 5, 4, 2, '#0ea5e9');
    p(1, 7, 4, 2, '#43e8ff');
  }
  ctx.restore();
}

/** Draws towering dark pixel rock spires framing left & right edges (like screenshot 2!) */
function drawSeamountSpire(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  topY: number,
  bottomY: number,
  baseWidth: number,
  color: string
) {
  ctx.fillStyle = color;
  const step = 10;
  const height = Math.max(20, bottomY - topY);
  for (let y = Math.round(topY); y < bottomY; y += step) {
    const progress = (y - topY) / height;
    const width = Math.max(
      14,
      Math.round(baseWidth * (0.24 + 0.76 * Math.pow(progress, 0.72)))
    );
    const jitter = Math.round(Math.sin(y * 0.08 + baseX) * 6);
    ctx.fillRect(Math.round(baseX - width / 2 + jitter), y, width, step + 1);
  }
}

/** Draws subtle 16-bit checkerboard pixel dithering band between depth layers */
function drawDitherBand(
  ctx: CanvasRenderingContext2D,
  w: number,
  yCenter: number,
  color: string
) {
  ctx.fillStyle = color;
  const cell = 6;
  const startY = Math.round(yCenter - 24);
  for (let row = 0; row < 8; row++) {
    const y = startY + row * cell;
    const density = row === 0 || row === 7 ? 4 : row === 1 || row === 6 ? 3 : 2;
    for (let x = (row % 2) * cell; x < w; x += cell * density) {
      ctx.fillRect(x, y, 4, 4);
    }
  }
}

export const FullOceanBackdrop: React.FC<FullOceanBackdropProps> = ({
  depth,
  surfaceMode,
  summaryMode = false,
  selectedBuddy,
  selectedSkin,
  activeArea,
  lastTier,
  plungeTrigger,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const areaObj = activeArea ? OCEAN_AREAS.find((a) => a.id === activeArea) : null;
  const showSurfaceScene = surfaceMode || summaryMode;
  const visualTargetDepth = showSurfaceScene
    ? 0
    : Math.max(60, depth + (areaObj ? areaObj.startDepthVisual : 0));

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

    const specks = Array.from({ length: 95 }, (_, i) => ({
      x: (i * 47 + 13) % 100,
      y: (i * 31 + 7) % 100,
      size: i % 7 === 0 ? 3 : 2,
      speed: 0.14 + (i % 5) * 0.06,
      cyan: i % 4 === 0,
    }));

    const clouds = [
      { x: 0.01, y: 0.08, scale: 9, speed: 4.5, alpha: 0.72 },
      { x: 0.36, y: 0.03, scale: 14, speed: 3.1, alpha: 0.88 },
      { x: 0.82, y: 0.04, scale: 12, speed: 3.8, alpha: 0.8 },
      { x: 0.62, y: 0.16, scale: 8, speed: 5.2, alpha: 0.55 },
    ];

    const ambientFish = Array.from({ length: 8 }, (_, i) => ({
      x: (i * 23 + 11) % 100,
      depth: 80 + i * 240,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 9 + (i % 3) * 5,
    }));

    // Repeating towering seamount spires at varied depths along left/right flanks
    const spires = [
      { depth: 360, side: 'left', xRatio: 0.15, width: 110, height: 420 },
      { depth: 620, side: 'right', xRatio: 0.82, width: 130, height: 480 },
      { depth: 1220, side: 'left', xRatio: 0.17, width: 135, height: 540 },
      { depth: 1280, side: 'right', xRatio: 0.8, width: 145, height: 500 },
      { depth: 2150, side: 'left', xRatio: 0.14, width: 150, height: 560 },
      { depth: 2750, side: 'right', xRatio: 0.83, width: 140, height: 520 },
      { depth: 3800, side: 'left', xRatio: 0.19, width: 160, height: 460 },
      { depth: 4700, side: 'right', xRatio: 0.81, width: 155, height: 540 },
      { depth: 6200, side: 'left', xRatio: 0.15, width: 165, height: 600 },
      { depth: 7400, side: 'right', xRatio: 0.84, width: 165, height: 600 },
    ];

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
        currentDepthRef.current += diff * 0.058;
      } else {
        currentDepthRef.current = targetDepthRef.current;
      }

      if (plungeBurstRef.current > 0.01) {
        plungeBurstRef.current *= 0.945;
      } else {
        plungeBurstRef.current = 0;
      }

      const curDepth = currentDepthRef.current;
      const velocity = Math.min(1, Math.abs(diff) / 240);
      const t = reducedMotion ? 0 : nowMs / 1000;

      // Exact Krillion ruler scale: ~2.1px per meter during diving so -600m to -800m spans viewport cleanly!
      const pxPerMeterDive = 2.05;
      const anchorY = showSurfaceScene ? Math.round(h * 0.615) : Math.round(h * 0.41);
      const waterlineY = showSurfaceScene
        ? Math.round(h * 0.615)
        : Math.round(anchorY - curDepth * pxPerMeterDive);

      // 1. Deep Ocean Gradient Backdrop
      const { top: waterTop, bottom: waterBot } = getWaterGradient(
        curDepth,
        activeArea,
        showSurfaceScene
      );
      const waterGrad = ctx.createLinearGradient(0, Math.max(0, waterlineY), 0, h);
      waterGrad.addColorStop(0, waterTop);
      waterGrad.addColorStop(1, waterBot);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Retro Sky, Sun Glow, Clouds, Pixel Boat & Rolling Waves (Surface + Summary + Shallow start)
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

      // 3. Underwater Pixel Dither Bands, Rock Spires & Giant Kelp Silhouettes (exact Screenshot 2 look!)
      if (!showSurfaceScene) {
        // Horizontal 16-bit dither transitions every 300m
        const firstBand = Math.max(200, Math.floor((curDepth - 300) / 300) * 300);
        for (let bm = firstBand; bm <= curDepth + 400; bm += 300) {
          const by = Math.round(anchorY + (bm - curDepth) * pxPerMeterDive);
          if (by < -40 || by > h + 40) continue;
          drawDitherBand(ctx, w, by, 'rgba(2, 7, 16, 0.36)');
        }

        // Towering dark rock spires flanking left & right edges
        for (const sp of spires) {
          const topY = anchorY + (sp.depth - curDepth) * pxPerMeterDive - 140;
          const bottomY = topY + sp.height;
          if (bottomY < -50 || topY > h + 50) continue;
          drawSeamountSpire(
            ctx,
            sp.xRatio * w,
            topY,
            bottomY,
            sp.width,
            'rgba(4, 10, 21, 0.72)'
          );
        }

        // Giant swaying dark silhouette kelp along far left & far right edges
        ctx.fillStyle = 'rgba(3, 8, 17, 0.78)';
        for (let side = 0; side < 2; side++) {
          const baseX = side === 0 ? 48 : w - 62;
          for (let y = -20; y < h + 40; y += 16) {
            const worldY = y + curDepth * 0.6;
            const sway = Math.round(Math.sin(t * 1.25 + worldY * 0.016 + side * 2) * 18);
            ctx.fillRect(baseX + sway, y, 16, 17);
            if (((Math.floor(worldY / 16) + side) % 3) === 0) {
              ctx.fillRect(
                baseX + sway + (side === 0 ? 14 : -18),
                y + 4,
                18,
                8
              );
            }
          }
        }

        // Faint dotted cyan bioluminescent contour wave near bottom (like Screenshot 1!)
        const waveYBase = h * 0.84;
        ctx.fillStyle = 'rgba(67, 232, 255, 0.28)';
        for (let i = 0; i < 18; i++) {
          const wx = w * 0.14 + (i / 17) * (w * 0.72);
          const wy = waveYBase + Math.sin(i * 0.65 + t * 0.8 + curDepth * 0.004) * 14;
          ctx.fillRect(Math.round(wx), Math.round(wy), 3, 3);
        }

        // Horizontal Ocean Section Boundary Dividers (Sunlight / Twilight / Midnight / Abyssal / Hadal)
        ctx.save();
        for (const zone of OCEAN_ZONES) {
          if (zone.minDepth === 0) continue;
          const zy = Math.round(anchorY + (zone.minDepth - curDepth) * pxPerMeterDive);
          if (zy < -30 || zy > h + 30) continue;

          ctx.strokeStyle = zone.accentColor;
          ctx.globalAlpha = 0.34;
          ctx.lineWidth = 1;
          ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.moveTo(0, zy);
          ctx.lineTo(w - 64, zy);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.globalAlpha = 0.72;
          ctx.font = '700 10px "Silkscreen", monospace';
          ctx.textAlign = 'left';
          ctx.fillStyle = zone.accentColor;
          ctx.fillText(
            `▼ ${zone.name.toUpperCase()} · -${zone.minDepth.toLocaleString()}M`,
            28,
            zy - 7
          );
        }
        ctx.restore();
      }

      // 4. Ambient Dark Fish Silhouettes
      for (const f of ambientFish) {
        const fy = showSurfaceScene
          ? waterlineY + 60 + (f.depth % 180)
          : anchorY + (f.depth - curDepth) * 0.85;
        if (fy < Math.max(40, waterlineY + 18) || fy > h - 20) continue;
        const fx =
          (((f.x * 0.01 * w + t * f.speed * f.dir) % (w + 80)) + w + 80) % (w + 80) - 40;
        ctx.fillStyle = 'rgba(4, 11, 22, 0.72)';
        ctx.fillRect(Math.round(fx), Math.round(fy), 14, 6);
        ctx.fillRect(Math.round(fx + (f.dir > 0 ? -5 : 14)), Math.round(fy - 2), 5, 10);
      }

      // 5. Fine Marine Snow & Bioluminescent Specks
      for (const pt of specks) {
        const speedMult = 1 + velocity * 10 + plungeBurstRef.current * 6;
        const pyRaw =
          (pt.y * 0.01 * h - (t * 20 * pt.speed * speedMult + curDepth * 0.55)) % h;
        const py = pyRaw < 0 ? pyRaw + h : pyRaw;
        if (py < waterlineY + 12) continue;
        const pxPos = pt.x * 0.01 * w + Math.sin(t * 1.1 + pt.y) * 4;
        ctx.fillStyle = pt.cyan
          ? 'rgba(67, 232, 255, 0.28)'
          : 'rgba(205, 228, 244, 0.2)';
        ctx.fillRect(Math.round(pxPos), Math.round(py), pt.size, pt.size);
      }

      // 6. Vertical Plunge Speed-Streaks during active drops
      if ((velocity > 0.14 || plungeBurstRef.current > 0.18) && !reducedMotion && !showSurfaceScene) {
        const streakAlpha = Math.min(0.42, velocity * 0.34 + plungeBurstRef.current * 0.3);
        ctx.fillStyle =
          lastTier === 'one_in_a_krillion' || lastTier === 'rare'
            ? `rgba(255, 79, 123, ${streakAlpha.toFixed(2)})`
            : `rgba(67, 232, 255, ${streakAlpha.toFixed(2)})`;
        for (let i = 0; i < 14; i++) {
          const sx = (i * 113 + 31) % w;
          const sy = h - ((t * 680 + i * 97) % (h + 100));
          if (sy < waterlineY + 10) continue;
          ctx.fillRect(sx, Math.round(sy), 2, 26 + (i % 3) * 14);
        }
      }

      // 7. Glowing Pink Pip the Krill + Hollow Rising Pixel Bubbles (Exact Screenshot 1, 2 & 4 placement!)
      const krillX = summaryMode
        ? w * 0.82
        : surfaceMode
          ? w * 0.72
          : w < 768
            ? w * 0.12
            : w * 0.16;
      const krillBaseY = summaryMode
        ? h * 0.17
        : surfaceMode
          ? Math.min(h - 70, waterlineY + 125)
          : h * 0.28;
      const bobY = reducedMotion ? 0 : Math.sin(t * 2.5) * 6;
      const tilt = showSurfaceScene
        ? 0
        : Math.min(0.65, velocity * 0.55 + plungeBurstRef.current * 0.35);

      // Hollow circular bubbles floating above Pip (exact match to Screenshots 1 & 2!)
      if (!showSurfaceScene && !reducedMotion) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 1.5;
        for (let b = 0; b < 2; b++) {
          const cycle = (t * 0.35 + b * 0.52) % 1;
          const bx = krillX + 16 + Math.sin(t * 2 + b * 4) * 8 + b * 14;
          const by = krillBaseY + bobY - 22 - cycle * 150;
          ctx.globalAlpha = (1 - cycle) * 0.75;
          ctx.beginPath();
          ctx.arc(Math.round(bx), Math.round(by), b === 0 ? 3 : 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      drawGlowingKrill(
        ctx,
        krillX,
        krillBaseY + bobY,
        showSurfaceScene ? 2.6 : 2.8,
        t,
        tilt,
        skinObj
      );

      if (selectedBuddy !== 'krill' && !summaryMode) {
        drawBuddy(
          ctx,
          selectedBuddy,
          surfaceMode ? krillX + 54 : krillX + 8,
          krillBaseY + bobY + (surfaceMode ? 12 : 56),
          2.6,
          t
        );
      }

      // 8. Authentic Krillion Right-Edge Continuous Depth Ruler + Pink "YOU ──" Needle!
      if (!summaryMode) {
        const axisX = w - 7;
        ctx.fillStyle = 'rgba(148, 184, 210, 0.22)';
        ctx.fillRect(axisX, 0, 1, h);

        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';

        const tickStep = showSurfaceScene ? 25 : 20;
        const labelStep = showSurfaceScene ? 100 : 100;
        const rulerPxPerM = showSurfaceScene ? 2.4 : pxPerMeterDive;
        const rulerAnchor = showSurfaceScene ? waterlineY : anchorY;

        const minM = Math.max(
          0,
          Math.floor((curDepth - rulerAnchor / rulerPxPerM) / tickStep) * tickStep
        );
        const maxM = curDepth + (h - rulerAnchor) / rulerPxPerM + tickStep;

        for (let m = minM; m <= maxM; m += tickStep) {
          const y = Math.round(rulerAnchor + (m - curDepth) * rulerPxPerM);
          if (y < 6 || y > h - 6) continue;
          const isMajor = m % labelStep === 0;
          ctx.fillStyle = isMajor
            ? 'rgba(148, 184, 210, 0.36)'
            : 'rgba(148, 184, 210, 0.16)';
          ctx.fillRect(axisX - (isMajor ? 10 : 5), y, isMajor ? 10 : 5, 1);

          if (isMajor && Math.abs(y - rulerAnchor) > 14) {
            ctx.fillStyle = 'rgba(130, 166, 192, 0.48)';
            ctx.fillText(
              m === 0 ? '0m' : `-${m.toLocaleString()}m`,
              axisX - 14,
              y + 3
            );
          }
        }

        // Glowing Pink "YOU ──" Live Depth Needle (exact Screenshots 1 & 2!)
        if (!showSurfaceScene) {
          ctx.fillStyle = '#ff4f7b';
          ctx.fillRect(axisX - 16, anchorY, 16, 1.5);
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#ff4f7b';
          ctx.fillText('YOU', axisX - 20, anchorY + 3);

          // Subtle milestone ticks on right edge
          for (const ms of OCEAN_MILESTONES) {
            const my = Math.round(anchorY + (ms.depth - curDepth) * rulerPxPerM);
            if (my < 32 || my > h - 24 || Math.abs(my - anchorY) < 16) continue;
            ctx.fillStyle = 'rgba(67, 232, 255, 0.45)';
            ctx.fillRect(axisX - 18, my, 18, 1);
            ctx.fillStyle = 'rgba(67, 232, 255, 0.72)';
            ctx.fillText(ms.shortLabel.toUpperCase(), axisX - 22, my + 3);
          }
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
  }, [
    selectedBuddy,
    selectedSkin,
    activeArea,
    lastTier,
    surfaceMode,
    summaryMode,
    reducedMotion,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 h-full w-full pixel-art"
      aria-hidden="true"
    />
  );
};
