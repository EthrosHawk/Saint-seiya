import { loadAssetImage, releaseImageElement } from './assetLoader';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, STAGE_WIDTH } from './engine';
import { cachedHexAlpha } from './projectileVfx';
import { StageBackgroundId } from './types';

export interface FloorReflectionInfo {
  x: number;
  y: number;
  cosmoColor: string;
  cosmoCore: string;
  intensity: number;
}

interface StageThemeColors {
  skyStops: [string, string, string, string, string, string];
  horizonCore: string;
  horizonMid: string;
  nebulaCore: string;
}

const STAGE_THEMES: Record<StageBackgroundId, StageThemeColors> = {
  sanctuary_gold_temple: {
    skyStops: ['#05091a', '#070d24', '#132048', '#2b2c54', '#7c3f23', '#d97706'],
    horizonCore: 'rgba(253, 224, 71, 0.36)',
    horizonMid: 'rgba(245, 158, 11, 0.24)',
    nebulaCore: 'rgba(99, 102, 241, 0.20)',
  },
  galaxian_coliseum: {
    skyStops: ['#040717', '#0a1230', '#1e295e', '#312e81', '#581c87', '#c026d3'],
    horizonCore: 'rgba(232, 121, 249, 0.34)',
    horizonMid: 'rgba(56, 189, 248, 0.22)',
    nebulaCore: 'rgba(168, 85, 247, 0.24)',
  },
  sanctuary_cliffside: {
    skyStops: ['#040814', '#081329', '#16284c', '#334155', '#92400e', '#ea580c'],
    horizonCore: 'rgba(251, 146, 60, 0.34)',
    horizonMid: 'rgba(245, 158, 11, 0.2)',
    nebulaCore: 'rgba(56, 189, 248, 0.16)',
  },
  asgard_frozen_plains: {
    skyStops: ['#020817', '#07182b', '#0c2d48', '#155e75', '#0e7490', '#67e8f9'],
    horizonCore: 'rgba(165, 243, 252, 0.34)',
    horizonMid: 'rgba(34, 211, 238, 0.22)',
    nebulaCore: 'rgba(16, 185, 129, 0.22)',
  },
  poseidon_underwater_pillar: {
    skyStops: ['#020a18', '#041c32', '#063252', '#0c4a6e', '#0284c7', '#38bdf8'],
    horizonCore: 'rgba(125, 211, 252, 0.36)',
    horizonMid: 'rgba(14, 165, 233, 0.22)',
    nebulaCore: 'rgba(6, 182, 212, 0.24)',
  },
  hades_elysium: {
    skyStops: ['#04020c', '#120524', '#240b42', '#3b0764', '#701a75', '#be123c'],
    horizonCore: 'rgba(251, 113, 133, 0.32)',
    horizonMid: 'rgba(168, 85, 247, 0.22)',
    nebulaCore: 'rgba(192, 38, 211, 0.22)',
  },
  yggdrasil_asgard: {
    skyStops: ['#020a12', '#072227', '#064e3b', '#047857', '#ca8a04', '#facc15'],
    horizonCore: 'rgba(253, 224, 71, 0.34)',
    horizonMid: 'rgba(52, 211, 153, 0.22)',
    nebulaCore: 'rgba(16, 185, 129, 0.24)',
  },
  omega_babel_tower: {
    skyStops: ['#030712', '#0f172a', '#1e1b4b', '#312e81', '#0284c7', '#38bdf8'],
    horizonCore: 'rgba(186, 230, 253, 0.34)',
    horizonMid: 'rgba(99, 102, 241, 0.22)',
    nebulaCore: 'rgba(56, 189, 248, 0.24)',
  },
  olympus_zeus_throne: {
    skyStops: ['#06081a', '#13163b', '#272a6b', '#4338ca', '#b45309', '#fef08a'],
    horizonCore: 'rgba(254, 249, 195, 0.44)',
    horizonMid: 'rgba(250, 204, 21, 0.28)',
    nebulaCore: 'rgba(129, 140, 248, 0.26)',
  },
};

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  tint: string;
}

const STARS: Star[] = Array.from({ length: 120 }, (_, i) => ({
  x: ((i * 197) % 1600) * 0.92,
  y: ((i * 79) % 310) + 10,
  r: i % 5 === 0 ? 1.9 : i % 2 === 0 ? 1.25 : 0.85,
  phase: i * 0.7,
  tint: i % 7 === 0 ? '#bae6fd' : i % 11 === 0 ? '#fde68a' : '#f8fafc',
}));

const MOTES = Array.from({ length: 32 }, (_, i) => ({
  baseX: (i * 173) % STAGE_WIDTH,
  baseY: 160 + ((i * 97) % 390),
  speed: 0.25 + (i % 4) * 0.14,
  size: 1.4 + (i % 3) * 0.9,
  phase: i * 1.3,
}));

const BRAZIER_POSITIONS = [215, 480, 765, 1055, 1340, 1615];

export interface SuperFocalPoint {
  x: number;
  y: number;
  facing: 1 | -1;
}

const SPEED_LINE_COUNT = 44;
const SPEED_LINE_COS = new Float32Array(SPEED_LINE_COUNT);
const SPEED_LINE_SIN = new Float32Array(SPEED_LINE_COUNT);
const SPEED_LINE_INNER = new Float32Array(SPEED_LINE_COUNT);
const SPEED_LINE_OUTER = new Float32Array(SPEED_LINE_COUNT);
for (let i = 0; i < SPEED_LINE_COUNT; i++) {
  const angle = (i / SPEED_LINE_COUNT) * Math.PI * 2;
  SPEED_LINE_COS[i] = Math.cos(angle);
  SPEED_LINE_SIN[i] = Math.sin(angle);
  SPEED_LINE_INNER[i] = 132 + ((i * 37) % 108);
  SPEED_LINE_OUTER[i] = 760 + ((i * 53) % 280);
}

const RISING_STREAK_COUNT = 18;
const RISING_STREAK_OFFX = new Float32Array(RISING_STREAK_COUNT);
const RISING_STREAK_SPEED = new Float32Array(RISING_STREAK_COUNT);
const RISING_STREAK_LEN = new Float32Array(RISING_STREAK_COUNT);
for (let i = 0; i < RISING_STREAK_COUNT; i++) {
  const spread = (i / (RISING_STREAK_COUNT - 1)) * 2 - 1;
  RISING_STREAK_OFFX[i] = spread * 145 + ((i * 19) % 23) - 11;
  RISING_STREAK_SPEED[i] = 14 + (i % 5) * 4.5;
  RISING_STREAK_LEN[i] = 52 + (i % 4) * 28;
}

export interface CombatSpectacleOptions {
  phase: 'intro' | 'fight' | 'ko_slowmo' | 'round_over' | 'match_over';
  phaseFrame: number;
  globalFrame: number;
  superFreezeFrames: number;
  superFreezeTotal: number;
  superColor: string;
  superFocal?: SuperFocalPoint | null;
  superAuraFade?: number;
  superAuraIsAwakening?: boolean;
  koFinishType: 'normal' | 'super' | 'perfect' | 'double';
  koScreenX: number;
  koScreenY: number;
  koAccentColor: string;
  lowHpTension: number;
}

export const STAGE_BACKDROP_IMAGES: Partial<Record<StageBackgroundId, string>> = {
  sanctuary_gold_temple: './assets/aistudio/1797612853779_9b7234b6.jpg',
  asgard_frozen_plains: './assets/aistudio/1797612859405_b5e38baf.jpg',
  poseidon_underwater_pillar: './assets/aistudio/1797612864421_bedd8b87.jpg',
  hades_elysium: './assets/aistudio/1797612865678_d3d3fa97.jpg',
  yggdrasil_asgard: './assets/aistudio/1797612874056_3d38a1a0.jpg',
};

interface StageBackdropCacheEntry {
  img: HTMLImageElement | null;
  loaded: boolean;
  failed: boolean;
  generation: number;
}

const stageBackdropCache = new Map<StageBackgroundId, StageBackdropCacheEntry>();
let stageBackdropGen = 0;

/**
 * Releases every decoded stage backdrop NOT matching keepStage so at most one
 * high-res 16:9 arena background texture stays resident in GPU/browser memory.
 */
export function releaseUnusedStageBackdrops(
  keepStage?: StageBackgroundId | null
): void {
  for (const [id, entry] of stageBackdropCache.entries()) {
    if (keepStage && id === keepStage) continue;
    entry.generation += 1;
    releaseImageElement(entry.img);
    entry.img = null;
    entry.loaded = false;
    stageBackdropCache.delete(id);
  }
}

export function preloadStageBackdrop(stageId: StageBackgroundId): void {
  releaseUnusedStageBackdrops(stageId);
  const url = STAGE_BACKDROP_IMAGES[stageId];
  if (!url || stageBackdropCache.has(stageId)) return;
  if (typeof Image === 'undefined') return;

  const gen = ++stageBackdropGen;
  const entry: StageBackdropCacheEntry = {
    img: null,
    loaded: false,
    failed: false,
    generation: gen,
  };
  stageBackdropCache.set(stageId, entry);

  void loadAssetImage(url, { preferWebPSibling: true }).then((img) => {
    // Discard decoded bitmap immediately if the user already switched stages or exited
    if (entry.generation !== gen || stageBackdropCache.get(stageId) !== entry) {
      releaseImageElement(img);
      return;
    }
    if (img && img.naturalWidth > 0) {
      entry.img = img;
      entry.loaded = true;
    } else {
      releaseImageElement(img);
      entry.failed = true;
    }
  });
}

function getLoadedStageBackdrop(
  stageId: StageBackgroundId
): HTMLImageElement | null {
  const url = STAGE_BACKDROP_IMAGES[stageId];
  if (!url) {
    if (stageBackdropCache.size > 0) {
      releaseUnusedStageBackdrops(null);
    }
    return null;
  }
  let entry = stageBackdropCache.get(stageId);
  if (!entry) {
    preloadStageBackdrop(stageId);
    entry = stageBackdropCache.get(stageId);
  }
  if (
    !entry ||
    entry.failed ||
    !entry.loaded ||
    !entry.img ||
    entry.img.naturalWidth <= 0
  ) {
    return null;
  }
  return entry.img;
}

function renderStageBackdropImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cameraX: number,
  globalFrame: number,
  reflections: FloorReflectionInfo[]
): void {
  const cw = ctx.canvas.width || CANVAS_WIDTH;
  const ch = ctx.canvas.height || CANVAS_HEIGHT;
  const viewScale = Math.min(cw / CANVAS_WIDTH, ch / CANVAS_HEIGHT) || 1;
  const visW = cw / viewScale;
  const visH = ch / viewScale;
  const visTop = -(visH - CANVAS_HEIGHT) * 0.5;
  const visBottom = visTop + visH;

  const bleed = 24;
  const targetW = visW + bleed * 2;
  const targetBottom = visBottom + bleed;
  const targetH = targetBottom - (visTop - bleed);

  const imgAspect = img.naturalWidth / img.naturalHeight;
  const maxCamOffset = Math.max(0, (STAGE_WIDTH - CANVAS_WIDTH) * 0.5);
  const normCam =
    maxCamOffset > 0
      ? Math.max(-1, Math.min(1, (cameraX - maxCamOffset) / maxCamOffset))
      : 0;
  const parallaxMax = maxCamOffset > 0 ? 36 : 0;

  // Full-bleed cover sizing with center-bottom alignment so the flat battle floor
  // stays cleanly lined up under GROUND_Y across all viewport aspect ratios.
  const minCoverW = targetW + parallaxMax * 2;
  let drawW = minCoverW;
  let drawH = drawW / imgAspect;
  if (drawH < targetH) {
    drawH = targetH;
    drawW = drawH * imgAspect;
  }

  const drawX = CANVAS_WIDTH * 0.5 - drawW * 0.5 - normCam * parallaxMax;
  const drawY = targetBottom - drawH;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Subtle floor Cosmo aura reflections anchored beneath the fighters' ground line
  if (reflections.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const ref of reflections) {
      const rx = ref.x - cameraX;
      const airAtten = Math.max(0.22, 1 - Math.max(0, -ref.y) / 260);
      const refAlpha = 0.2 * ref.intensity * airAtten;
      const rGrad = ctx.createRadialGradient(
        rx,
        GROUND_Y + 6,
        6,
        rx,
        GROUND_Y + 14,
        98
      );
      rGrad.addColorStop(0, hexAlpha(ref.cosmoCore, refAlpha));
      rGrad.addColorStop(0.48, hexAlpha(ref.cosmoColor, refAlpha * 0.72));
      rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.ellipse(rx, GROUND_Y + 12, 88, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Gentle drifting atmospheric motes over the backdrop
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < MOTES.length; i += 2) {
    const m = MOTES[i];
    const mx =
      ((m.baseX + globalFrame * m.speed - cameraX * 0.85) % CANVAS_WIDTH +
        CANVAS_WIDTH) %
      CANVAS_WIDTH;
    const my = m.baseY + Math.sin(globalFrame * 0.025 + m.phase) * 18;
    const alpha = 0.14 + 0.18 * Math.sin(globalFrame * 0.05 + m.phase);
    ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderSanctuaryStage(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  globalFrame: number,
  superFreezeFrames: number,
  superColor: string,
  reflections: FloorReflectionInfo[] = [],
  stageBackground: StageBackgroundId = 'sanctuary_gold_temple',
  superFocal?: SuperFocalPoint | null,
  superAuraFade = 0
): void {
  const spanX = -900;
  const spanW = CANVAS_WIDTH + 1800;
  const backdropImg = getLoadedStageBackdrop(stageBackground);

  if (backdropImg) {
    renderStageBackdropImage(ctx, backdropImg, cameraX, globalFrame, reflections);
  } else {
    const theme = STAGE_THEMES[stageBackground] ?? STAGE_THEMES.sanctuary_gold_temple;

    // 1. Deep Twilight/Indigo Sky transitioning to Golden-Amber Horizon
    const skyGrad = ctx.createLinearGradient(0, -300, 0, GROUND_Y);
  skyGrad.addColorStop(0, theme.skyStops[0]);
  skyGrad.addColorStop(0.2, theme.skyStops[1]);
  skyGrad.addColorStop(0.45, theme.skyStops[2]);
  skyGrad.addColorStop(0.7, theme.skyStops[3]);
  skyGrad.addColorStop(0.88, theme.skyStops[4]);
  skyGrad.addColorStop(1, theme.skyStops[5]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(spanX, -400, spanW, GROUND_Y + 400);

  // Warm Golden-Amber Horizon Sun/Temple Glow
  const horizonAmber = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.5 - cameraX * 0.06,
    GROUND_Y - 12,
    40,
    CANVAS_WIDTH * 0.5 - cameraX * 0.06,
    GROUND_Y - 12,
    820
  );
  horizonAmber.addColorStop(0, theme.horizonCore);
  horizonAmber.addColorStop(0.45, theme.horizonMid);
  horizonAmber.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = horizonAmber;
  ctx.fillRect(spanX, 140, spanW, GROUND_Y - 140);

  // Subtle upper cosmic nebula
  const nebulaGrad = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.45 - cameraX * 0.05,
    140,
    25,
    CANVAS_WIDTH * 0.45 - cameraX * 0.05,
    140,
    480
  );
  nebulaGrad.addColorStop(0, theme.nebulaCore);
  nebulaGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
  nebulaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = nebulaGrad;
  ctx.fillRect(spanX, -200, spanW, GROUND_Y + 200);

  // Twinkling Starfield (parallax 0.06)
  for (const s of STARS) {
    const sx = ((s.x - cameraX * 0.06) % CANVAS_WIDTH + CANVAS_WIDTH) % CANVAS_WIDTH;
    const twinkle = 0.45 + 0.55 * Math.sin(globalFrame * 0.04 + s.phase);
    ctx.globalAlpha = twinkle * (s.y < 230 ? 0.95 : 0.45);
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Pegasus & Draco subtle constellations
  drawConstellations(ctx, cameraX, globalFrame);

  // Sacred Sanctuary Moon
  const moonX = 970 - cameraX * 0.08;
  const moonY = 112;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 150);
  moonGlow.addColorStop(0, 'rgba(254, 243, 199, 0.42)');
  moonGlow.addColorStop(0.4, 'rgba(251, 191, 36, 0.12)');
  moonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 27, 0, Math.PI * 2);
  ctx.fill();

  // 2. Distant Mountains, Twelve Temples & Zodiac Fire Clock (parallax 0.20)
  ctx.save();
  ctx.translate(-cameraX * 0.2, 0);

  // Mountain Ridge bathed in twilight indigo & amber rim
  const mtnGrad = ctx.createLinearGradient(0, 240, 0, GROUND_Y);
  mtnGrad.addColorStop(0, '#1e2547');
  mtnGrad.addColorStop(1, '#3b2421');
  ctx.fillStyle = mtnGrad;
  ctx.beginPath();
  ctx.moveTo(-220, GROUND_Y);
  ctx.lineTo(-40, 320);
  ctx.lineTo(190, 375);
  ctx.lineTo(430, 268);
  ctx.lineTo(680, 350);
  ctx.lineTo(940, 246);
  ctx.lineTo(1210, 344);
  ctx.lineTo(1480, 262);
  ctx.lineTo(1750, 336);
  ctx.lineTo(2050, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Sanctuary Zodiac Fire Clock Tower
  const clockX = 940;
  const clockTop = 165;
  ctx.fillStyle = '#26233a';
  ctx.fillRect(clockX - 24, clockTop + 32, 48, 220);
  ctx.beginPath();
  ctx.arc(clockX, clockTop + 26, 32, 0, Math.PI * 2);
  ctx.fillStyle = '#2d2842';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const fx = clockX + Math.cos(a) * 23;
    const fy = clockTop + 26 + Math.sin(a) * 23;
    const flicker = 0.72 + 0.28 * Math.sin(globalFrame * 0.14 + i);
    ctx.fillStyle =
      i < 7
        ? `rgba(251, 191, 36, ${flicker})`
        : 'rgba(148, 163, 184, 0.35)';
    ctx.beginPath();
    ctx.arc(fx, fy, i < 7 ? 2.7 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant Parthenon Temple Silhouette
  ctx.fillStyle = '#2a2234';
  ctx.beginPath();
  ctx.moveTo(295, 318);
  ctx.lineTo(415, 276);
  ctx.lineTo(535, 318);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(310, 318, 210, 96);
  ctx.restore();

  // 2B. Rear Atmospheric Marble Colonnade Layer (parallax 0.36)
  ctx.save();
  ctx.translate(-cameraX * 0.36, 0);
  for (let x = 40; x <= 1850; x += 155) {
    ctx.fillStyle = 'rgba(71, 56, 54, 0.62)';
    ctx.fillRect(x - 16, 178, 32, GROUND_Y - 178);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.fillRect(x - 19, 174, 38, 8);
  }
  ctx.restore();

  // 3. Mid-ground Sanctuary Gold Temple Columns & Braziers (parallax 0.62)
  ctx.save();
  ctx.translate(-cameraX * 0.62, 0);

  // Rear temple stylobate steps
  const stepGrad = ctx.createLinearGradient(0, GROUND_Y - 48, 0, GROUND_Y);
  stepGrad.addColorStop(0, '#625245');
  stepGrad.addColorStop(0.5, '#463a31');
  stepGrad.addColorStop(1, '#2a221d');
  ctx.fillStyle = stepGrad;
  ctx.fillRect(-700, GROUND_Y - 46, STAGE_WIDTH + 1400, 46);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.38)';
  ctx.fillRect(-700, GROUND_Y - 46, STAGE_WIDTH + 1400, 2);

  // Temple Pediment / Architrave Beam
  const beamGrad = ctx.createLinearGradient(0, 54, 0, 118);
  beamGrad.addColorStop(0, '#5a4c40');
  beamGrad.addColorStop(0.55, '#42372e');
  beamGrad.addColorStop(1, '#27201b');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(-700, 56, STAGE_WIDTH + 1400, 58);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.fillRect(-700, 112, STAGE_WIDTH + 1400, 3);

  // Grand Fluted Marble Columns with Cracks & Warm Bounce Light
  const colPositions = [80, 345, 625, 910, 1195, 1475, 1755];
  for (let i = 0; i < colPositions.length; i++) {
    drawDoricColumn(ctx, colPositions[i], 114, GROUND_Y - 46, i);
  }

  // Flickering Fire Braziers with Rising Ember Particles
  for (let i = 0; i < BRAZIER_POSITIONS.length; i++) {
    drawTempleBrazier(
      ctx,
      BRAZIER_POSITIONS[i],
      GROUND_Y - 46,
      globalFrame + i * 21
    );
  }
  ctx.restore();

  // 4. Foreground Perspective Marble / Stone Fighting Floor (GROUND_Y = 562 downward)
  const floorHeight = CANVAS_HEIGHT - GROUND_Y + 500;
  const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + floorHeight);
  floorGrad.addColorStop(0, '#6e5e52');
  floorGrad.addColorStop(0.08, '#51453d');
  floorGrad.addColorStop(0.25, '#362e29');
  floorGrad.addColorStop(1, '#14110f');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(spanX, GROUND_Y, spanW, floorHeight);

  // Gold Sanctuary Threshold Inlay
  const goldLine = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 5);
  goldLine.addColorStop(0, '#fde68a');
  goldLine.addColorStop(0.5, '#f59e0b');
  goldLine.addColorStop(1, '#78350f');
  ctx.fillStyle = goldLine;
  ctx.fillRect(spanX, GROUND_Y, spanW, 4);

  // Perspective Marble Slab Grid + Subtle Stone Cracks
  ctx.save();
  const tileSpacing = 148;
  const worldCenter = cameraX + CANVAS_WIDTH * 0.5;
  const startTile = Math.floor((cameraX - 900) / tileSpacing) * tileSpacing;
  const endTile = cameraX + CANVAS_WIDTH + 900;

  for (let wx = startTile; wx <= endTile; wx += tileSpacing) {
    const topX = wx - cameraX;
    const bottomX = topX + (wx - worldCenter) * 0.55;

    ctx.strokeStyle = 'rgba(15, 12, 10, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topX, GROUND_Y + 4);
    ctx.lineTo(bottomX, CANVAS_HEIGHT + 220);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 244, 214, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(topX + 2, GROUND_Y + 4);
    ctx.lineTo(bottomX + 2, CANVAS_HEIGHT + 220);
    ctx.stroke();
  }

  // Horizontal perspective stone seams
  [GROUND_Y + 26, GROUND_Y + 62, GROUND_Y + 108, GROUND_Y + 168].forEach((hy, idx) => {
    ctx.strokeStyle = 'rgba(15, 12, 10, 0.45)';
    ctx.lineWidth = 1.5 + idx * 0.3;
    ctx.beginPath();
    ctx.moveTo(spanX, hy);
    ctx.lineTo(spanX + spanW, hy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 244, 214, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(spanX, hy + 1.5);
    ctx.lineTo(spanX + spanW, hy + 1.5);
    ctx.stroke();
  });
  ctx.restore();

  // Warm Ambient Brazier Bounce Light across Marble Floor
  const floorGlow = ctx.createRadialGradient(
    CANVAS_WIDTH * 0.5,
    GROUND_Y + 28,
    40,
    CANVAS_WIDTH * 0.5,
    GROUND_Y + 28,
    760
  );
  floorGlow.addColorStop(0, 'rgba(251, 191, 36, 0.18)');
  floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = floorGlow;
  ctx.fillRect(spanX, GROUND_Y, spanW, floorHeight);

  // Subtle Marble Reflections of Fighters' Cosmo Auras
  if (reflections.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(spanX, GROUND_Y + 4, spanW, floorHeight - 4);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';

    for (const ref of reflections) {
      const rx = ref.x - cameraX;
      const airAtten = Math.max(0.25, 1 - Math.max(0, -ref.y) / 260);
      const refAlpha = 0.24 * ref.intensity * airAtten;
      const rGrad = ctx.createRadialGradient(
        rx,
        GROUND_Y + 26,
        6,
        rx,
        GROUND_Y + 44,
        105
      );
      rGrad.addColorStop(0, hexAlpha(ref.cosmoCore, refAlpha));
      rGrad.addColorStop(0.45, hexAlpha(ref.cosmoColor, refAlpha * 0.75));
      rGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.ellipse(rx, GROUND_Y + 38, 92, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ambient Drifting Golden Sanctuary Dust Motes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const m of MOTES) {
    const mx =
      ((m.baseX + globalFrame * m.speed - cameraX * 0.9) % CANVAS_WIDTH +
        CANVAS_WIDTH) %
      CANVAS_WIDTH;
    const my = m.baseY + Math.sin(globalFrame * 0.025 + m.phase) * 18;
    const alpha = 0.22 + 0.28 * Math.sin(globalFrame * 0.05 + m.phase);
    ctx.fillStyle = `rgba(253, 224, 71, ${alpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  }

  // Anime Cosmic Dimension Shift, Speed Lines & Rising Cosmo Streaks during Super Freeze + active ~0.3s fade
  const activeAuraAmt = superFreezeFrames > 0 ? 1 : Math.max(0, Math.min(1, superAuraFade));
  if (activeAuraAmt > 0.005) {
    const fx = superFocal ? superFocal.x : CANVAS_WIDTH * 0.5;
    const fy = superFocal ? superFocal.y : CANVAS_HEIGHT * 0.48;
    const inFreeze = superFreezeFrames > 0;
    const elapsed = inFreeze ? Math.max(0, 28 - superFreezeFrames) : 28;
    const progress = Math.min(1, elapsed / 28);
    const dimScale = inFreeze ? 1 : activeAuraAmt * 0.72;
    const rayIntensity = inFreeze
      ? superFreezeFrames >= 10
        ? 1
        : 0.65 + (superFreezeFrames / 10) * 0.35
      : activeAuraAmt * 0.78;

    ctx.save();
    // 1. Deep Cosmic Dimension Veil behind active fighter (smoothly fades out after super ends)
    const dimGrad = ctx.createRadialGradient(fx, fy, 65, fx, fy, 920);
    dimGrad.addColorStop(0, cachedHexAlpha('#060c22', 0.34 * dimScale));
    dimGrad.addColorStop(0.42, cachedHexAlpha('#04081a', 0.68 * dimScale));
    dimGrad.addColorStop(1, cachedHexAlpha('#020410', 0.88 * dimScale));
    ctx.fillStyle = dimGrad;
    ctx.fillRect(spanX, -400, spanW, CANVAS_HEIGHT + 900);

    ctx.globalCompositeOperation = 'lighter';

    // 2. Cosmic Aura Nebula Halo centered on caster
    const haloR = (255 + Math.sin(globalFrame * 0.32) * 28) * (0.72 + activeAuraAmt * 0.28);
    const haloGrad = ctx.createRadialGradient(fx, fy, 12, fx, fy, haloR);
    haloGrad.addColorStop(0, cachedHexAlpha('#ffffff', 0.4 * activeAuraAmt));
    haloGrad.addColorStop(0.28, cachedHexAlpha(superColor, 0.38 * activeAuraAmt));
    haloGrad.addColorStop(0.65, cachedHexAlpha(superColor, 0.14 * activeAuraAmt));
    haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Rotating Sanctuary 12-House Celestial Ring behind caster
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(globalFrame * 0.035);
    const ringR = (128 + progress * 48) + (inFreeze ? 0 : (1 - activeAuraAmt) * 65);
    ctx.strokeStyle = cachedHexAlpha(superColor, 0.56 * activeAuraAmt);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = cachedHexAlpha('#fef08a', 0.46 * activeAuraAmt);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 12 zodiac star points on the Sanctuary ring
    for (let z = 0; z < 12; z++) {
      const a = (z / 12) * Math.PI * 2;
      const zx = Math.cos(a) * ringR;
      const zy = Math.sin(a) * ringR;
      ctx.fillStyle = cachedHexAlpha(z % 2 === 0 ? '#fef9c3' : superColor, activeAuraAmt);
      ctx.beginPath();
      ctx.arc(zx, zy, z % 3 === 0 ? 4.4 : 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Expanding Dual Energy Shockwave Rings on ignition
    if (inFreeze && elapsed < 18) {
      const st = elapsed / 18;
      const r1 = 42 + st * 470;
      ctx.strokeStyle = cachedHexAlpha(superColor, (1 - st) * 0.8);
      ctx.lineWidth = Math.max(1.5, (1 - st) * 9);
      ctx.beginPath();
      ctx.arc(fx, fy, r1, 0, Math.PI * 2);
      ctx.stroke();

      if (elapsed >= 3) {
        const st2 = (elapsed - 3) / 15;
        const r2 = 28 + st2 * 365;
        ctx.strokeStyle = cachedHexAlpha('#fef9c3', (1 - st2) * 0.72);
        ctx.lineWidth = Math.max(1, (1 - st2) * 5);
        ctx.beginPath();
        ctx.arc(fx, fy, r2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. Rising Vertical Cosmo Aura Streaks flanking the caster
    const groundBase = GROUND_Y + 12;
    const travelSpan = 420;
    for (let k = 0; k < RISING_STREAK_COUNT; k++) {
      const speed = RISING_STREAK_SPEED[k];
      const phase = ((globalFrame * speed + k * 79) % travelSpan) / travelSpan;
      const sx = fx + RISING_STREAK_OFFX[k] * (0.85 + Math.sin(globalFrame * 0.14 + k) * 0.15);
      const sy = groundBase - phase * travelSpan;
      const len = RISING_STREAK_LEN[k] * (0.7 + (1 - phase) * 0.6);
      const sAlpha = Math.sin(phase * Math.PI) * activeAuraAmt * (k % 3 === 0 ? 0.68 : 0.44);
      ctx.strokeStyle = k % 4 === 0 ? '#ffffff' : k % 2 === 0 ? '#fef08a' : superColor;
      ctx.globalAlpha = sAlpha;
      ctx.lineWidth = k % 4 === 0 ? 3.2 : 1.9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - len);
      ctx.stroke();
    }

    // 6. Crisp Radial Anime Speed Lines radiating from caster (precomputed trig tables)
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(globalFrame * 0.018);
    for (let i = 0; i < SPEED_LINE_COUNT; i++) {
      const pulseShift = ((globalFrame * 18 + i * 29) % 120) - 40;
      const innerR = SPEED_LINE_INNER[i] + pulseShift * 0.6;
      const outerR = SPEED_LINE_OUTER[i] + pulseShift * 1.4;
      ctx.strokeStyle = i % 4 === 0 ? '#ffffff' : i % 3 === 0 ? '#fef08a' : superColor;
      ctx.globalAlpha = (i % 2 === 0 ? 0.28 : 0.16) * rayIntensity;
      ctx.lineWidth = i % 4 === 0 ? 3.1 : i % 3 === 0 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(SPEED_LINE_COS[i] * innerR, SPEED_LINE_SIN[i] * innerR);
      ctx.lineTo(SPEED_LINE_COS[i] * outerR, SPEED_LINE_SIN[i] * outerR);
      ctx.stroke();
    }
    ctx.restore();

    // 7. Twinkling Cosmic Dimension Starfield Burst
    ctx.globalAlpha = 1;
    for (let s = 0; s < 26; s++) {
      const sx = ((s * 173 + globalFrame * 3) % (CANVAS_WIDTH + 200)) - 100;
      const sy = ((s * 97 + s * s * 7) % (GROUND_Y - 20)) + 16;
      const tw = (0.35 + 0.65 * Math.abs(Math.sin(globalFrame * 0.2 + s * 1.4))) * activeAuraAmt;
      ctx.fillStyle = s % 3 === 0 ? cachedHexAlpha('#fef08a', tw * 0.78) : cachedHexAlpha(superColor, tw * 0.65);
      const sz = s % 4 === 0 ? 3.2 : 1.9;
      ctx.beginPath();
      ctx.arc(sx, sy, sz, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawConstellations(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  globalFrame: number
): void {
  const pulse = 0.18 + 0.08 * Math.sin(globalFrame * 0.03);
  ctx.save();
  ctx.strokeStyle = `rgba(186, 230, 253, ${pulse})`;
  ctx.lineWidth = 1;

  const px = 260 - cameraX * 0.07;
  const pegasusPts: [number, number][] = [
    [px, 85],
    [px + 56, 76],
    [px + 62, 128],
    [px + 6, 134],
    [px + 56, 76],
    [px + 96, 54],
    [px + 6, 134],
    [px - 28, 168],
  ];
  ctx.beginPath();
  pegasusPts.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  const dx = 1040 - cameraX * 0.07;
  const dracoPts: [number, number][] = [
    [dx, 138],
    [dx + 38, 110],
    [dx + 72, 124],
    [dx + 64, 86],
    [dx + 105, 66],
    [dx + 144, 82],
  ];
  ctx.strokeStyle = `rgba(110, 231, 183, ${pulse})`;
  ctx.beginPath();
  dracoPts.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.restore();
}

function drawDoricColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  bottomY: number,
  index: number
): void {
  const width = 66;
  const left = x - width * 0.5;
  const height = bottomY - topY;

  // Warm travertine / marble column with golden bounce light
  const colGrad = ctx.createLinearGradient(left, 0, left + width, 0);
  colGrad.addColorStop(0, '#44382f');
  colGrad.addColorStop(0.24, '#b8a997');
  colGrad.addColorStop(0.48, '#8a7a6a');
  colGrad.addColorStop(0.82, '#4a3e35');
  colGrad.addColorStop(1, '#7c4d24');

  ctx.fillStyle = colGrad;
  ctx.fillRect(left, topY, width, height);

  // Fluting lines
  ctx.strokeStyle = 'rgba(20, 15, 12, 0.34)';
  ctx.lineWidth = 1.6;
  for (let f = -22; f <= 22; f += 9) {
    ctx.beginPath();
    ctx.moveTo(x + f, topY + 20);
    ctx.lineTo(x + f, bottomY - 14);
    ctx.stroke();
  }

  // Weathered marble cracks
  ctx.strokeStyle = 'rgba(18, 13, 10, 0.45)';
  ctx.lineWidth = 1.2;
  const crackY = topY + 95 + (index % 3) * 70;
  ctx.beginPath();
  ctx.moveTo(left + 12, crackY);
  ctx.lineTo(left + 26, crackY + 14);
  ctx.lineTo(left + 20, crackY + 28);
  ctx.stroke();

  // Capital & Base with gold Sanctuary trim
  ctx.fillStyle = '#8b7b6b';
  ctx.fillRect(left - 11, topY, width + 22, 18);
  ctx.fillRect(left - 9, bottomY - 14, width + 18, 14);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
  ctx.fillRect(left - 11, topY + 16, width + 22, 2.5);
}

function drawTempleBrazier(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  tick: number
): void {
  // Bronze tripod pedestal
  ctx.fillStyle = '#382a1e';
  ctx.fillRect(x - 16, floorY - 46, 32, 46);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(x - 30, floorY - 58);
  ctx.lineTo(x + 30, floorY - 58);
  ctx.lineTo(x + 19, floorY - 42);
  ctx.lineTo(x - 19, floorY - 42);
  ctx.closePath();
  ctx.fill();

  // Warm torchlight radial glow
  const glow = ctx.createRadialGradient(x, floorY - 76, 8, x, floorY - 76, 155);
  glow.addColorStop(0, 'rgba(251, 146, 60, 0.52)');
  glow.addColorStop(0.45, 'rgba(245, 158, 11, 0.18)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, floorY - 76, 155, 0, Math.PI * 2);
  ctx.fill();

  // Animated flame tongues
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(tick * 0.18 + i * 2.1) * 5;
    const h = 32 + Math.sin(tick * 0.24 + i) * 8;
    ctx.fillStyle =
      i === 0
        ? 'rgba(234, 88, 12, 0.85)'
        : i === 1
        ? 'rgba(251, 191, 36, 0.90)'
        : 'rgba(254, 249, 195, 0.95)';
    ctx.beginPath();
    ctx.moveTo(x - 13 + i * 3, floorY - 58);
    ctx.quadraticCurveTo(
      x + sway - 4,
      floorY - 58 - h * 0.6,
      x + sway,
      floorY - 58 - h
    );
    ctx.quadraticCurveTo(
      x + sway + 6,
      floorY - 58 - h * 0.6,
      x + 13 - i * 3,
      floorY - 58
    );
    ctx.closePath();
    ctx.fill();
  }

  // Rising Ember Particles from Brazier
  for (let e = 0; e < 5; e++) {
    const cycle = (tick * 0.9 + e * 14) % 70;
    const ex = x + Math.sin(cycle * 0.18 + e * 1.7) * 14;
    const ey = floorY - 68 - cycle * 1.45;
    const alpha = Math.max(0, 1 - cycle / 70);
    ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.9})`;
    ctx.beginPath();
    ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function hexAlpha(hex: string, alpha: number): string {
  return cachedHexAlpha(hex, alpha);
}

/**
 * Screen-space anime combat spectacle overlay rendered after fighters & particles:
 * - Super ignition flash flare (first 6 frames of Super Freeze)
 * - Dramatic KO Starburst, expanding shockwave rings & Cosmic Finish supernova sky flare
 * - Subtle low-HP final-stand peripheral vignette
 */
export function renderCombatSpectacleOverlay(
  ctx: CanvasRenderingContext2D,
  opts: CombatSpectacleOptions
): void {
  const {
    phase,
    phaseFrame,
    globalFrame,
    superFreezeFrames,
    superFreezeTotal,
    superColor,
    superFocal,
    superAuraFade = 0,
    superAuraIsAwakening = false,
    koFinishType,
    koScreenX,
    koScreenY,
    koAccentColor,
    lowHpTension,
  } = opts;

  ctx.save();

  // 1. 7th Sense Activation Beat: 8-frame Cosmo-tinted radial screen flash & anamorphic lens glint
  if (superFreezeFrames > 0) {
    const elapsed = Math.max(0, superFreezeTotal - superFreezeFrames);
    if (elapsed < 8) {
      const t = elapsed / 8;
      const flashAlpha = (1 - t) * (1 - t) * (superAuraIsAwakening ? 0.62 : 0.48);
      const fx = superFocal ? superFocal.x : CANVAS_WIDTH * 0.5;
      const fy = superFocal ? superFocal.y : CANVAS_HEIGHT * 0.48;
      ctx.globalCompositeOperation = 'lighter';

      // Full-frame Cosmo-tinted radial flash centered on caster
      const flare = ctx.createRadialGradient(fx, fy, 12, fx, fy, 880);
      flare.addColorStop(0, cachedHexAlpha('#ffffff', Math.min(0.95, flashAlpha * 1.45)));
      flare.addColorStop(0.28, cachedHexAlpha(superColor, flashAlpha * 0.95));
      flare.addColorStop(0.68, cachedHexAlpha(superColor, flashAlpha * 0.42));
      flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Horizontal anime anamorphic glint bar + crisp vertical cross glint on Awakening
      ctx.fillStyle = cachedHexAlpha('#ffffff', flashAlpha * 1.15);
      ctx.fillRect(0, fy - (superAuraIsAwakening ? 7 : 4.5), CANVAS_WIDTH, superAuraIsAwakening ? 14 : 9);
      if (superAuraIsAwakening && elapsed < 5) {
        const vt = 1 - elapsed / 5;
        ctx.fillStyle = cachedHexAlpha('#fef08a', vt * 0.48);
        ctx.fillRect(fx - 4, 0, 8, CANVAS_HEIGHT);
      }
    }
  } else if (superAuraFade > 0.01) {
    // Subtle pulsing Cosmo edge glow during active beam/super, fading out cleanly over ~0.3s
    const pulse = 0.72 + 0.28 * Math.sin(globalFrame * 0.35);
    ctx.globalCompositeOperation = 'lighter';
    const edge = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      390,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      820
    );
    edge.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edge.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
    edge.addColorStop(1, cachedHexAlpha(superColor, superAuraFade * pulse * 0.28));
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // 2. Dramatic KO Starburst & Cosmic Finish Supernova
  if (phase === 'ko_slowmo') {
    const clampedX = Math.max(120, Math.min(CANVAS_WIDTH - 120, koScreenX));
    const clampedY = Math.max(120, Math.min(CANVAS_HEIGHT - 120, koScreenY));
    const isSuperKO = koFinishType === 'super';

    // Crisp initial anime impact flash (frames 0..8)
    if (phaseFrame < 9) {
      const ft = 1 - phaseFrame / 9;
      ctx.fillStyle = isSuperKO
        ? `rgba(254, 249, 195, ${ft * 0.62})`
        : `rgba(255, 255, 255, ${ft * 0.48})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Cosmic Finish Supernova golden-crimson sky wash (frames 0..56)
    if (isSuperKO && phaseFrame < 58) {
      const st = Math.max(0, 1 - phaseFrame / 58);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const nova = ctx.createRadialGradient(
        clampedX,
        clampedY,
        24,
        clampedX,
        clampedY,
        980
      );
      nova.addColorStop(0, `rgba(255, 255, 255, ${st * 0.42})`);
      nova.addColorStop(0.24, hexAlpha(koAccentColor, st * 0.48));
      nova.addColorStop(0.58, `rgba(220, 38, 38, ${st * 0.22})`);
      nova.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = nova;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }

    // Radial Anime KO Starburst Rays from the finishing blow (frames 0..42)
    if (phaseFrame < 44) {
      const rt = Math.max(0, 1 - phaseFrame / 44);
      const rayCount = isSuperKO ? 44 : 32;
      ctx.save();
      ctx.translate(clampedX, clampedY);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < rayCount; i++) {
        const angle = (i / rayCount) * Math.PI * 2 + phaseFrame * 0.008;
        const inner = (isSuperKO ? 68 : 90) + phaseFrame * 4.5 + ((i * 29) % 55);
        const outer = 760 + ((i * 61) % 340);
        ctx.strokeStyle =
          i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#fde047' : koAccentColor;
        ctx.globalAlpha = rt * (i % 2 === 0 ? 0.48 : 0.28);
        ctx.lineWidth = i % 4 === 0 ? 4.2 : 2.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
        ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Expanding Triple Shockwave Rings centered on KO impact (frames 0..32)
    if (phaseFrame < 34) {
      const wt = phaseFrame / 34;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const r1 = 36 + wt * (isSuperKO ? 680 : 520);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - wt) * 0.85})`;
      ctx.lineWidth = Math.max(2, (1 - wt) * 12);
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, r1, 0, Math.PI * 2);
      ctx.stroke();

      const r2 = 22 + wt * (isSuperKO ? 510 : 390);
      ctx.strokeStyle = hexAlpha(koAccentColor, (1 - wt) * 0.8);
      ctx.lineWidth = Math.max(1.5, (1 - wt) * 8);
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, r2, 0, Math.PI * 2);
      ctx.stroke();

      if (isSuperKO) {
        const r3 = 14 + wt * 360;
        ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - wt) * 0.72})`;
        ctx.lineWidth = Math.max(1.2, (1 - wt) * 5);
        ctx.beginPath();
        ctx.arc(clampedX, clampedY, r3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Dramatic dark focus vignette framing the slow-mo KO
    const koVig = ctx.createRadialGradient(
      clampedX,
      clampedY,
      240,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      820
    );
    koVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    koVig.addColorStop(1, 'rgba(2, 6, 23, 0.52)');
    ctx.fillStyle = koVig;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // 3. Low-HP Final-Stand Peripheral Atmosphere (active fight only, never obscures center)
  if (phase === 'fight' && lowHpTension > 0.01 && superFreezeFrames === 0) {
    const pulse = 0.65 + 0.35 * Math.sin(globalFrame * 0.14);
    const alpha = Math.min(0.32, lowHpTension * 0.28 * pulse);
    const vig = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      360,
      CANVAS_WIDTH * 0.5,
      CANVAS_HEIGHT * 0.5,
      790
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.72, 'rgba(127, 29, 29, 0)');
    vig.addColorStop(1, `rgba(185, 28, 28, ${alpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  ctx.restore();
}
