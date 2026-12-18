import {
  getCustomSpritePose,
  isCustomSpriteSheetReady,
  resolveCustomSpriteKey,
  resolveCustomSpritePose,
} from './customFighterSprites';
import { FIGHTER_SCALE, GROUND_Y } from './engine';
import {
  getExpandedRecoloredFrame,
  getExpandedRosterEntry,
} from './expandedRoster';
import {
  getHyogaClothConfig,
  HyogaClothConfig,
  isHyogaClothId,
} from './hyogaCloths';
import { getHyogaPose, HyogaPoseId } from './hyogaSpriteSheet';
import {
  getSeiyaClothConfig,
  isSeiyaClothId,
  SeiyaClothConfig,
} from './seiyaCloths';
import {
  getSeiyaPose,
  SeiyaPoseId,
  SeiyaSpriteFrame,
} from './seiyaSpriteSheet';
import {
  getShiryuClothConfig,
  isShiryuClothId,
  ShiryuClothConfig,
} from './shiryuCloths';
import { getShiryuPose, ShiryuPoseId } from './shiryuSpriteSheet';
import {
  getShunClothConfig,
  isShunClothId,
  ShunClothConfig,
} from './shunCloths';
import { getShunPose, ShunPoseId } from './shunSpriteSheet';
import {
  cachedHexAlpha,
  renderProjectileEffects,
} from './projectileVfx';
import {
  CosmoParticle,
  FighterRuntime,
  FloatingCallout,
  HitSpark,
  Projectile,
} from './types';

interface PoseAngles {
  hipY: number;
  torsoTilt: number;
  headTilt: number;
  frontShoulder: number;
  frontElbow: number;
  backShoulder: number;
  backElbow: number;
  frontHip: number;
  frontKnee: number;
  backHip: number;
  backKnee: number;
  knockdownAngle: number;
  shieldGuard: boolean;
  fistBlur: boolean;
  fistCosmoFlare: boolean;
  expression: 'focused' | 'shout' | 'pain';
  auraIntensity: number;
}

function solvePose(f: FighterRuntime): PoseAngles {
  const b = Math.sin(f.breathePhase);
  const pose: PoseAngles = {
    hipY: -86 + b * 2.0,
    torsoTilt: 0.1,
    headTilt: -0.04,
    frontShoulder: -0.58 + b * 0.04,
    frontElbow: -1.32,
    backShoulder: -0.96 - b * 0.04,
    backElbow: -1.42,
    frontHip: 0.44,
    frontKnee: 0.46,
    backHip: -0.4,
    backKnee: 0.36,
    knockdownAngle: 0,
    shieldGuard: false,
    fistBlur: false,
    fistCosmoFlare: false,
    expression: 'focused',
    auraIntensity: f.cosmo >= 100 ? 0.95 : 0.12,
  };

  if (f.state === 'walk_f' || f.state === 'walk_b') {
    const dir = f.state === 'walk_f' ? 1 : -1;
    const cycle = Math.sin(f.stateFrame * 0.22 * dir);
    pose.hipY = -86 + Math.abs(cycle) * 2.2;
    pose.torsoTilt = f.state === 'walk_f' ? 0.16 : 0.03;
    pose.frontHip = cycle * 0.52 + 0.14;
    pose.frontKnee = Math.max(0.16, -cycle * 0.52 + 0.38);
    pose.backHip = -cycle * 0.52 - 0.12;
    pose.backKnee = Math.max(0.16, cycle * 0.52 + 0.36);
    pose.frontShoulder = -0.55 + cycle * 0.22;
    pose.backShoulder = -0.88 - cycle * 0.22;
  } else if (f.state === 'crouch') {
    pose.hipY = -55 + b * 1.4;
    pose.torsoTilt = 0.26;
    pose.frontHip = 0.98;
    pose.frontKnee = 1.18;
    pose.backHip = -0.46;
    pose.backKnee = 1.26;
    pose.frontShoulder = -0.72;
    pose.frontElbow = -1.32;
  } else if (f.state === 'jump') {
    pose.hipY = -82;
    pose.torsoTilt = 0.2;
    pose.frontHip = 0.88;
    pose.frontKnee = 1.08;
    pose.backHip = -0.24;
    pose.backKnee = 0.95;
    pose.frontShoulder = -0.95;
    pose.frontElbow = -1.16;
    pose.backShoulder = -0.44;
  } else if (f.state === 'blockstun' || (f.isBlocking && f.state !== 'attack')) {
    pose.hipY = f.isCrouching ? -57 : -84;
    pose.torsoTilt = -0.05;
    pose.frontShoulder = -1.28;
    pose.frontElbow = -1.48;
    pose.backShoulder = -1.38;
    pose.backElbow = -1.44;
    pose.shieldGuard = f.config.id === 'shiryu';
  } else if (f.state === 'hitstun') {
    pose.hipY = -82;
    pose.torsoTilt = -0.34;
    pose.headTilt = -0.24;
    pose.frontShoulder = 0.34;
    pose.frontElbow = -0.55;
    pose.backShoulder = 0.62;
    pose.backElbow = -0.35;
    pose.expression = 'pain';
  } else if (f.state === 'knockdown' || f.state === 'ko') {
    pose.hipY = -18;
    pose.knockdownAngle = -Math.PI * 0.48;
    pose.frontHip = 0.15;
    pose.frontKnee = 0.25;
    pose.backHip = -0.1;
    pose.backKnee = 0.2;
    pose.expression = 'pain';
  } else if (f.state === 'parry_success') {
    pose.hipY = -84;
    pose.torsoTilt = 0.06;
    pose.frontShoulder = -1.36;
    pose.frontElbow = -0.45;
    pose.shieldGuard = true;
    pose.auraIntensity = 1.25;
    pose.expression = 'shout';
  } else if (f.state === 'victory') {
    pose.hipY = -88;
    pose.torsoTilt = -0.03;
    pose.frontShoulder = -2.42;
    pose.frontElbow = -0.35;
    pose.backShoulder = 0.42;
    pose.backElbow = -1.25;
    pose.auraIntensity = 1.15;
    pose.expression = 'shout';
  } else if (f.state === 'attack' && f.activeMove) {
    const m = f.activeMove;
    const active =
      f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
    const ext = active ? 1 : f.moveFrame < m.startup ? 0.3 : 0.45;
    pose.expression = 'shout';

    if (m.isParry) {
      pose.hipY = -82;
      pose.torsoTilt = 0.05;
      pose.frontShoulder = -1.42;
      pose.frontElbow = -0.55;
      pose.backShoulder = -0.5;
      pose.shieldGuard = true;
      pose.auraIntensity = 0.95;
    } else if (m.vfxStyle === 'ryu_sei_ken' || m.vfxStyle === 'seiya_super') {
      pose.hipY = -82;
      pose.torsoTilt = 0.28;
      pose.frontShoulder = -1.5 + Math.sin(f.moveFrame * 1.4) * 0.22;
      pose.frontElbow = -0.08;
      pose.backShoulder = -1.4 + Math.cos(f.moveFrame * 1.4) * 0.22;
      pose.backElbow = -0.14;
      pose.fistBlur = active;
      pose.fistCosmoFlare = true;
      pose.auraIntensity = m.category === 'super' ? 1.45 : 1.0;
    } else if (m.vfxStyle === 'shiryu_super') {
      pose.hipY = -84;
      pose.torsoTilt = 0.24;
      pose.frontShoulder = -1.5;
      pose.frontElbow = -0.08;
      pose.backShoulder = -1.36;
      pose.backElbow = -0.12;
      pose.fistCosmoFlare = true;
      pose.auraIntensity = 1.45;
    } else if (m.vfxStyle === 'aurora_execution') {
      // Iconic Aquarius / Cygnus clasped-hands overhead/forward Absolute Zero stance
      pose.hipY = -84;
      pose.torsoTilt = 0.22;
      pose.frontShoulder = f.moveFrame < m.startup ? -2.45 : -1.88;
      pose.frontElbow = -0.22;
      pose.backShoulder = f.moveFrame < m.startup ? -2.55 : -1.98;
      pose.backElbow = -0.18;
      pose.fistCosmoFlare = true;
      pose.auraIntensity = 1.5;
    } else if (m.vfxStyle === 'diamond_dust') {
      pose.hipY = -84;
      pose.torsoTilt = 0.24;
      pose.frontShoulder = -1.54 * ext - 0.5 * (1 - ext);
      pose.frontElbow = -0.14;
      pose.backShoulder = -1.35 * ext - 0.8 * (1 - ext);
      pose.backElbow = -0.18;
      pose.fistCosmoFlare = active;
      pose.auraIntensity = 1.15;
    } else if (m.vfxStyle === 'rolling_defense') {
      pose.hipY = -82;
      pose.torsoTilt = 0.04;
      pose.frontShoulder = -1.25 + Math.sin(f.moveFrame * 0.7) * 0.25;
      pose.frontElbow = -0.82;
      pose.backShoulder = -1.45 - Math.sin(f.moveFrame * 0.7) * 0.25;
      pose.backElbow = -0.65;
      pose.auraIntensity = 1.15;
    } else if (m.vfxStyle === 'nebula_chain' || m.vfxStyle === 'chain_whip') {
      const crouch = m.category === 'crouch';
      pose.hipY = crouch ? -56 : -84;
      pose.torsoTilt = crouch ? 0.22 : 0.26 * ext;
      pose.frontShoulder = -1.52 * ext - 0.45 * (1 - ext);
      pose.frontElbow = -0.05 * ext - 1.0 * (1 - ext);
      pose.backShoulder = 0.24;
      pose.backElbow = -1.35;
      pose.fistCosmoFlare = active;
      pose.auraIntensity = m.category === 'special' ? 1.05 : 0.6;
    } else if (m.vfxStyle === 'nebula_storm') {
      pose.hipY = -86;
      pose.torsoTilt = -0.08;
      pose.frontShoulder = -2.35;
      pose.frontElbow = -0.25;
      pose.backShoulder = -2.18;
      pose.backElbow = -0.28;
      pose.fistCosmoFlare = true;
      pose.auraIntensity = 1.5;
    } else if (m.motion === 'DP' || m.id.includes('crouch_hp')) {
      pose.hipY = -88;
      pose.torsoTilt = -0.1;
      pose.frontShoulder = -2.65 * ext - 0.3 * (1 - ext);
      pose.frontElbow = -0.25;
      pose.frontHip = 0.72;
      pose.frontKnee = 0.95;
      pose.fistCosmoFlare = active;
      pose.auraIntensity = 1.15;
    } else if (m.id.includes('crouch_hk')) {
      pose.hipY = -44;
      pose.torsoTilt = -0.35;
      pose.frontHip = 1.48 * ext;
      pose.frontKnee = 0.1;
      pose.backHip = -0.6;
      pose.backKnee = 1.2;
    } else if (m.buttons[0] === 'LP' || m.buttons[0] === 'HP') {
      const crouch = m.category === 'crouch';
      pose.hipY = crouch ? -56 : -84;
      pose.torsoTilt = crouch ? 0.28 : 0.24 * ext;
      pose.frontShoulder = -1.5 * ext - 0.4 * (1 - ext);
      pose.frontElbow = -0.06 * ext - 1.1 * (1 - ext);
      pose.backShoulder = 0.28;
      pose.backElbow = -1.45;
      pose.fistCosmoFlare = active && m.buttons[0] === 'HP';
      if (m.category === 'air') {
        pose.frontHip = 0.7;
        pose.frontKnee = 0.85;
      }
    } else {
      const crouch = m.category === 'crouch';
      pose.hipY = crouch ? -54 : -86;
      pose.torsoTilt = crouch ? -0.14 : -0.22 * ext;
      pose.frontHip = (m.buttons[0] === 'HK' ? 1.62 : 1.32) * ext;
      pose.frontKnee = 0.08 * ext + 0.9 * (1 - ext);
      pose.backHip = -0.24;
      pose.backKnee = crouch ? 1.15 : 0.22;
      pose.frontShoulder = -0.4;
      pose.backShoulder = 0.5;
      if (m.motion === 'QCF' || m.motion === 'QCB') {
        pose.auraIntensity = 1.0;
      }
    }
  }

  return pose;
}

/**
 * Sprite-Sheet Matched Cel-Shaded Material Tokens
 */
function getCelTheme(f: FighterRuntime) {
  const expanded = getExpandedRosterEntry(f.expandedId);
  const isSeiya = f.config.id === 'seiya';
  if (isSeiya) {
    const cloth = getSeiyaClothConfig(f.clothId);
    return {
      ink: '#1b2438',
      armorBase: '#dce6f4',
      armorLight: '#f8fbff',
      armorShadow: '#889ec0',
      armorDeep: '#566c90',
      suitBase: '#b82127',
      suitLight: '#d83a3f',
      suitShadow: '#6d1016',
      goldLight: '#fef08a',
      goldBase: '#eab308',
      goldShadow: '#a16207',
      skinLight: '#f7cfb0',
      skinShadow: '#cd916b',
      hairBase: '#45281a',
      hairLight: '#6b422d',
      hairShadow: '#26140c',
      eyeIris: '#78350f',
      armband: '#b82127',
      cosmoCore: expanded ? expanded.cosmoCore : cloth.cosmoCore,
      cosmoGlow: expanded ? expanded.cosmoGlow : cloth.cosmoGlow,
    };
  }
  if (f.config.id === 'hyoga') {
    const hyogaCloth = getHyogaClothConfig(f.clothId);
    return {
      ink: '#172554',
      armorBase: '#dceeff',
      armorLight: '#ffffff',
      armorShadow: '#7db4e0',
      armorDeep: '#386ca3',
      suitBase: '#1d3a7a',
      suitLight: '#2851a8',
      suitShadow: '#0f1f4a',
      goldLight: '#fef08a',
      goldBase: '#38bdf8',
      goldShadow: '#0284c7',
      skinLight: '#f6ccb0',
      skinShadow: '#cc906c',
      hairBase: '#eab308',
      hairLight: '#fef08a',
      hairShadow: '#a16207',
      eyeIris: '#0284c7',
      armband: '#2563eb',
      cosmoCore: expanded ? expanded.cosmoCore : hyogaCloth.cosmoCore,
      cosmoGlow: expanded ? expanded.cosmoGlow : hyogaCloth.cosmoGlow,
    };
  }
  if (f.config.id === 'shun') {
    const shunCloth = getShunClothConfig(f.clothId);
    return {
      ink: '#4a044e',
      armorBase: '#f472b6',
      armorLight: '#fce7f3',
      armorShadow: '#db2777',
      armorDeep: '#831843',
      suitBase: '#166534',
      suitLight: '#22c55e',
      suitShadow: '#052e16',
      goldLight: '#fef08a',
      goldBase: '#f59e0b',
      goldShadow: '#b45309',
      skinLight: '#f6cab0',
      skinShadow: '#c78a68',
      hairBase: '#78350f',
      hairLight: '#b45309',
      hairShadow: '#451a03',
      eyeIris: '#059669',
      armband: '#be185d',
      cosmoCore: expanded ? expanded.cosmoCore : shunCloth.cosmoCore,
      cosmoGlow: expanded ? expanded.cosmoGlow : shunCloth.cosmoGlow,
    };
  }
  const shiryuCloth = getShiryuClothConfig(f.clothId);
  return {
    ink: '#0d2b22',
    armorBase: '#34d399',
    armorLight: '#d1fae5',
    armorShadow: '#059669',
    armorDeep: '#064e3b',
    suitBase: '#11423b',
    suitLight: '#1c5e54',
    suitShadow: '#072420',
    goldLight: '#fef08a',
    goldBase: '#eab308',
    goldShadow: '#a16207',
    skinLight: '#f5cba8',
    skinShadow: '#c78963',
    hairBase: '#111827',
    hairLight: '#334155',
    hairShadow: '#020617',
    eyeIris: '#065f46',
    armband: '#0f766e',
    cosmoCore: expanded ? expanded.cosmoCore : shiryuCloth.cosmoCore,
    cosmoGlow: expanded ? expanded.cosmoGlow : shiryuCloth.cosmoGlow,
  };
}

interface FighterMotionJuice {
  lastFrame: number;
  prevX: number;
  prevY: number;
  prevVx: number;
  prevVy: number;
  landingSquash: number;
  takeoffStretch: number;
  leanAngle: number;
  ghostTimer: number;
  ghostHead: number;
  ghostX: Float32Array;
  ghostY: Float32Array;
  ghostFacing: Int8Array;
  ghostAlpha: Float32Array;
  ghostLean: Float32Array;
  ghostScaleX: Float32Array;
  ghostScaleY: Float32Array;
  // Smooth procedural Cosmo aura state & capped rising ember pool (zero per-frame allocations)
  prevCosmo: number;
  cosmoChargeHold: number;
  auraLevel: number;
  auraPhase: number;
  emberSpawnAccum: number;
  emberCursor: number;
  emberActive: Uint8Array;
  emberX: Float32Array;
  emberY: Float32Array;
  emberVx: Float32Array;
  emberVy: Float32Array;
  emberSize: Float32Array;
  emberLife: Float32Array;
  emberMaxLife: Float32Array;
  emberPhase: Float32Array;
  emberIsCore: Uint8Array;
}

const GHOST_SLOTS = 3;
const MAX_DUST_PUFFS = 28;
const MAX_AURA_EMBERS = 24;

// Precomputed ribbon descriptors (zero per-frame allocation)
const AURA_OUTER_COUNT = 10;
const AURA_OUTER_X = new Float32Array([-0.92, -0.7, -0.48, -0.26, -0.06, 0.14, 0.34, 0.56, 0.76, 0.94]);
const AURA_OUTER_W = new Float32Array([0.34, 0.42, 0.46, 0.5, 0.54, 0.52, 0.48, 0.44, 0.38, 0.32]);
const AURA_OUTER_H = new Float32Array([0.62, 0.78, 0.92, 1.02, 1.12, 1.06, 0.94, 0.82, 0.72, 0.58]);
const AURA_OUTER_PHASE = new Float32Array([0.2, 1.45, 2.7, 3.85, 5.1, 0.85, 2.15, 3.4, 4.65, 5.9]);
const AURA_OUTER_FREQ = new Float32Array([1.15, 0.95, 1.25, 1.05, 1.32, 1.08, 1.22, 0.98, 1.18, 1.12]);
const AURA_OUTER_LEAN = new Float32Array([-0.22, -0.14, -0.08, -0.03, 0.01, 0.03, 0.07, 0.13, 0.19, 0.24]);

const AURA_INNER_COUNT = 8;
const AURA_INNER_X = new Float32Array([-0.68, -0.46, -0.24, -0.05, 0.15, 0.36, 0.54, 0.7]);
const AURA_INNER_W = new Float32Array([0.22, 0.28, 0.32, 0.36, 0.34, 0.3, 0.26, 0.2]);
const AURA_INNER_H = new Float32Array([0.58, 0.78, 0.94, 1.08, 0.98, 0.84, 0.72, 0.54]);
const AURA_INNER_PHASE = new Float32Array([0.6, 2.1, 3.55, 4.9, 1.25, 2.8, 4.15, 5.55]);
const AURA_INNER_FREQ = new Float32Array([1.45, 1.62, 1.38, 1.72, 1.54, 1.42, 1.66, 1.5]);

interface DustPuff {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  shade: string;
}

const DUST_POOL: DustPuff[] = Array.from({ length: MAX_DUST_PUFFS }, () => ({
  active: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  radius: 8,
  life: 0,
  maxLife: 18,
  shade: '#e2e8f0',
}));
let dustCursor = 0;
let dustLastFrame = -1;

function spawnDustPuff(
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius: number,
  maxLife: number,
  shade: string
): void {
  const p = DUST_POOL[dustCursor];
  dustCursor = (dustCursor + 1) % MAX_DUST_PUFFS;
  p.active = true;
  p.x = x;
  p.y = y;
  p.vx = vx;
  p.vy = vy;
  p.radius = radius;
  p.life = 0;
  p.maxLife = maxLife;
  p.shade = shade;
}

function updateAndDrawDustPool(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  globalFrame: number
): void {
  const shouldStep = globalFrame !== dustLastFrame;
  if (shouldStep) dustLastFrame = globalFrame;

  ctx.save();
  for (let i = 0; i < MAX_DUST_PUFFS; i++) {
    const p = DUST_POOL[i];
    if (!p.active) continue;
    if (shouldStep) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.88;
      p.vy *= 0.9;
      p.life++;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
    }
    const t = p.life / p.maxLife;
    const alpha = (1 - t) * 0.44;
    const r = p.radius * (0.72 + t * 1.15);
    const px = p.x - cameraX;
    ctx.fillStyle = cachedHexAlpha(p.shade, alpha);
    ctx.beginPath();
    ctx.ellipse(px, p.y, r * 1.35, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function makeMotionJuice(): FighterMotionJuice {
  return {
    lastFrame: -1,
    prevX: 0,
    prevY: 0,
    prevVx: 0,
    prevVy: 0,
    landingSquash: 0,
    takeoffStretch: 0,
    leanAngle: 0,
    ghostTimer: 0,
    ghostHead: 0,
    ghostX: new Float32Array(GHOST_SLOTS),
    ghostY: new Float32Array(GHOST_SLOTS),
    ghostFacing: new Int8Array(GHOST_SLOTS),
    ghostAlpha: new Float32Array(GHOST_SLOTS),
    ghostLean: new Float32Array(GHOST_SLOTS),
    ghostScaleX: new Float32Array(GHOST_SLOTS),
    ghostScaleY: new Float32Array(GHOST_SLOTS),
    prevCosmo: 0,
    cosmoChargeHold: 0,
    auraLevel: 0.18,
    auraPhase: 0,
    emberSpawnAccum: 0,
    emberCursor: 0,
    emberActive: new Uint8Array(MAX_AURA_EMBERS),
    emberX: new Float32Array(MAX_AURA_EMBERS),
    emberY: new Float32Array(MAX_AURA_EMBERS),
    emberVx: new Float32Array(MAX_AURA_EMBERS),
    emberVy: new Float32Array(MAX_AURA_EMBERS),
    emberSize: new Float32Array(MAX_AURA_EMBERS),
    emberLife: new Float32Array(MAX_AURA_EMBERS),
    emberMaxLife: new Float32Array(MAX_AURA_EMBERS),
    emberPhase: new Float32Array(MAX_AURA_EMBERS),
    emberIsCore: new Uint8Array(MAX_AURA_EMBERS),
  };
}

const FIGHTER_MOTION_POOL: [FighterMotionJuice, FighterMotionJuice] = [
  makeMotionJuice(),
  makeMotionJuice(),
];

export function renderFighter(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cameraX: number,
  globalFrame: number,
  isHitstopTremble = false,
  superAuraLevel = 0,
  isAwakeningAura = false
): void {
  const baseSx = f.x - cameraX;
  const trembleX = isHitstopTremble
    ? Math.sin(globalFrame * 2.7 + f.playerIndex * 1.9) * 3.5
    : 0;
  const trembleY = isHitstopTremble
    ? Math.cos(globalFrame * 3.1 + f.playerIndex * 1.1) * 1.6
    : 0;
  const sx = baseSx + trembleX;
  const sy = GROUND_Y + f.y + trembleY;
  const theme = getCelTheme(f);
  const pose = solvePose(f);

  // 0. Update procedural motion juice (squash/stretch, lean, afterimages, grounded dust)
  const mj = FIGHTER_MOTION_POOL[f.playerIndex];
  const isNewFrame = globalFrame !== mj.lastFrame;
  if (isNewFrame) {
    const isResetJump =
      mj.lastFrame < 0 ||
      globalFrame < mj.lastFrame ||
      Math.abs(f.x - mj.prevX) > 220;
    if (isResetJump) {
      mj.landingSquash = 0;
      mj.takeoffStretch = 0;
      mj.leanAngle = 0;
      mj.ghostTimer = 0;
      mj.ghostAlpha.fill(0);
      mj.prevCosmo = f.cosmo;
      mj.cosmoChargeHold = 0;
      mj.auraLevel = f.cosmo >= 100 ? 0.92 : 0.18;
      mj.emberSpawnAccum = 0;
      mj.emberActive.fill(0);
    } else {
      // Jump takeoff stretch + foot dust
      if (mj.prevY >= -1 && f.y < -1 && f.vy < -2) {
        mj.takeoffStretch = 1;
        mj.landingSquash = 0;
        for (let k = -1; k <= 1; k += 2) {
          spawnDustPuff(f.x + k * 16, GROUND_Y + 1, k * 2.4, -0.5, 11, 16, '#e2e8f0');
          spawnDustPuff(f.x + k * 26, GROUND_Y + 2, k * 3.6, -0.25, 8, 13, '#cbd5e1');
        }
      }
      // Landing impact squash + foot dust
      if (mj.prevY < -4 && f.y >= 0) {
        const impact = Math.min(1.4, Math.max(0.65, Math.abs(mj.prevVy) / 12));
        mj.landingSquash = Math.min(1.2, impact);
        mj.takeoffStretch = 0;
        const puffs = impact > 1.05 ? 3 : 2;
        for (let side = -1; side <= 1; side += 2) {
          for (let k = 0; k < puffs; k++) {
            spawnDustPuff(
              f.x + side * (12 + k * 12),
              GROUND_Y + 1,
              side * (2.6 + k * 1.4) * impact,
              -0.4 - k * 0.18,
              (10 + k * 2) * impact,
              15 + k * 3,
              k === 0 ? '#f1f5f9' : '#cbd5e1'
            );
          }
        }
      }
      // Dash start dust
      if (
        f.y >= 0 &&
        Math.abs(f.vx) >= 7.2 &&
        Math.abs(mj.prevVx) < 6.0
      ) {
        const backDir = f.vx >= 0 ? -1 : 1;
        for (let k = 0; k < 3; k++) {
          spawnDustPuff(
            f.x + backDir * (14 + k * 10),
            GROUND_Y + 1,
            backDir * (2.8 + k * 1.3),
            -0.35 - k * 0.2,
            9 + k * 2,
            14 + k * 2,
            '#e2e8f0'
          );
        }
      }
      // Quick direction reversal skid dust
      if (
        f.y >= 0 &&
        mj.prevVx * f.vx < -0.5 &&
        Math.abs(mj.prevVx) > 2.2
      ) {
        const skidDir = mj.prevVx >= 0 ? 1 : -1;
        for (let k = 0; k < 3; k++) {
          spawnDustPuff(
            f.x + skidDir * (10 + k * 8),
            GROUND_Y + 1,
            skidDir * (2.1 + k * 1.1),
            -0.35,
            8 + k * 1.5,
            12 + k * 2,
            '#e2e8f0'
          );
        }
      }

      // Smooth recovery: landing squash over ~0.12s (7.5 frames), takeoff stretch springs toward apex
      if (mj.landingSquash > 0) {
        mj.landingSquash = Math.max(0, mj.landingSquash - 1 / 7.5);
      }
      if (mj.takeoffStretch > 0) {
        const apexDecay = f.y < 0 && f.vy < 0 ? 0.14 : 0.24;
        mj.takeoffStretch = Math.max(0, mj.takeoffStretch - apexDecay);
      }

      // Subtle forward lean scaled to horizontal velocity
      const targetLean =
        pose.knockdownAngle !== 0
          ? 0
          : Math.max(-0.088, Math.min(0.088, f.vx * 0.0115));
      mj.leanAngle += (targetLean - mj.leanAngle) * 0.28;

      // Update fading Cosmo afterimage ghosts
      for (let g = 0; g < GHOST_SLOTS; g++) {
        if (mj.ghostAlpha[g] > 0) {
          mj.ghostAlpha[g] = Math.max(0, mj.ghostAlpha[g] - 0.048);
        }
      }
      const wantsGhost =
        pose.knockdownAngle === 0 &&
        (Math.abs(f.vx) >= 7.2 ||
          Boolean(f.activeMove?.dashDistance) ||
          (f.y < 0 && f.vy < -3.5));
      if (wantsGhost) {
        mj.ghostTimer++;
        if (mj.ghostTimer >= 3) {
          mj.ghostTimer = 0;
          const slot = mj.ghostHead;
          mj.ghostHead = (mj.ghostHead + 1) % GHOST_SLOTS;
          mj.ghostX[slot] = f.x;
          mj.ghostY[slot] = f.y;
          mj.ghostFacing[slot] = f.facing;
          mj.ghostAlpha[slot] = 0.34;
          mj.ghostLean[slot] = mj.leanAngle;
          mj.ghostScaleX[slot] = 1 - mj.takeoffStretch * 0.09 + mj.landingSquash * 0.12;
          mj.ghostScaleY[slot] = 1 + mj.takeoffStretch * 0.11 - mj.landingSquash * 0.12;
        }
      } else {
        mj.ghostTimer = 2;
      }
      // Update Cosmo aura intensity, continuous phase, and rising embers (zero allocations)
      const cosmoDelta = f.cosmo - mj.prevCosmo;
      mj.prevCosmo = f.cosmo;
      if (cosmoDelta > 0.2 && f.cosmo < 100) {
        mj.cosmoChargeHold = 18;
      } else if (mj.cosmoChargeHold > 0) {
        mj.cosmoChargeHold--;
      }

      const isSuperOrAwake =
        superAuraLevel > 0.05 ||
        f.superFlashFrames > 0 ||
        (f.state === 'attack' && f.activeMove?.category === 'super');
      const isChargingOrSpecial =
        mj.cosmoChargeHold > 0 ||
        (f.state === 'attack' && f.activeMove?.category === 'special') ||
        f.state === 'parry_success';
      const isFullCosmo = f.cosmo >= 100;

      let targetAura = 0;
      if (f.state !== 'ko' && pose.knockdownAngle === 0) {
        const gaugeBase = 0.16 + (Math.min(100, Math.max(0, f.cosmo)) / 100) * 0.24;
        targetAura = Math.max(gaugeBase, pose.auraIntensity > 0.35 ? Math.min(0.92, pose.auraIntensity * 0.7) : 0);
        if (isChargingOrSpecial) {
          targetAura = Math.max(targetAura, 0.76);
        }
        if (isFullCosmo || f.state === 'victory') {
          targetAura = Math.max(targetAura, 1.05);
        }
        if (isSuperOrAwake) {
          targetAura = Math.max(targetAura, 1.25 + superAuraLevel * 0.35);
        }
      }
      const auraLerp = targetAura > mj.auraLevel ? 0.18 : 0.1;
      mj.auraLevel += (targetAura - mj.auraLevel) * auraLerp;
      if (mj.auraLevel < 0.01 && targetAura === 0) mj.auraLevel = 0;

      // Continuous phase advance so flicker speeds up smoothly without jumps
      mj.auraPhase += 0.1 + mj.auraLevel * 0.14 + (isAwakeningAura && superAuraLevel > 0.1 ? 0.08 : 0);

      // Step existing rising Cosmo embers
      for (let i = 0; i < MAX_AURA_EMBERS; i++) {
        if (mj.emberActive[i] === 0) continue;
        mj.emberLife[i] += 1;
        if (mj.emberLife[i] >= mj.emberMaxLife[i]) {
          mj.emberActive[i] = 0;
          continue;
        }
        mj.emberPhase[i] += 0.18 + mj.auraLevel * 0.08;
        mj.emberX[i] += mj.emberVx[i] + Math.sin(mj.emberPhase[i]) * 0.65;
        mj.emberY[i] += mj.emberVy[i];
      }

      // Emit new rising embers scaled cleanly to aura intensity
      if (mj.auraLevel > 0.12 && f.state !== 'ko') {
        const emitRate =
          mj.auraLevel >= 1.2
            ? 1.15
            : mj.auraLevel >= 0.95
            ? 0.72
            : mj.auraLevel >= 0.6
            ? 0.42
            : 0.15;
        mj.emberSpawnAccum += emitRate;
        while (mj.emberSpawnAccum >= 1) {
          mj.emberSpawnAccum -= 1;
          const slot = mj.emberCursor;
          mj.emberCursor = (mj.emberCursor + 1) % MAX_AURA_EMBERS;
          const spreadX = (58 + mj.auraLevel * 30) * (Math.random() - 0.5) * 2;
          const speedBoost = 1 + mj.auraLevel * 0.95;
          mj.emberActive[slot] = 1;
          mj.emberX[slot] = f.x + spreadX;
          mj.emberY[slot] = GROUND_Y + f.y - 6 - Math.random() * 140;
          mj.emberVx[slot] = (Math.random() - 0.5) * 0.9;
          mj.emberVy[slot] = -(1.8 + Math.random() * 2.6) * speedBoost;
          mj.emberSize[slot] = 2.0 + Math.random() * (2.6 + mj.auraLevel * 1.4);
          mj.emberLife[slot] = 0;
          mj.emberMaxLife[slot] = 18 + Math.floor(Math.random() * 18);
          mj.emberPhase[slot] = Math.random() * Math.PI * 2;
          mj.emberIsCore[slot] = Math.random() < 0.38 ? 1 : 0;
        }
      }
    }

    mj.lastFrame = globalFrame;
    mj.prevX = f.x;
    mj.prevY = f.y;
    mj.prevVx = f.vx;
    mj.prevVy = f.vy;
  }

  // Compute bottom-center-pivoted squash/stretch + idle breathing
  const isIdleBreath =
    f.y >= 0 &&
    pose.knockdownAngle === 0 &&
    (f.state === 'idle' || f.state === 'crouch');
  const breathWave = isIdleBreath ? Math.sin(f.breathePhase * 1.15) * 0.018 : 0;
  const landScaleX = mj.landingSquash * 0.14;
  const landScaleY = mj.landingSquash * 0.14;
  const jumpScaleX = mj.takeoffStretch * 0.1;
  const jumpScaleY = mj.takeoffStretch * 0.12;
  const bodyScaleX = 1 + landScaleX - jumpScaleX - breathWave * 0.65;
  const bodyScaleY = 1 - landScaleY + jumpScaleY + breathWave;
  const bodyLean = mj.leanAngle;

  // 1. Dynamic Altitude-Scaled Contact Shadow directly beneath feet
  const jumpHeight = Math.max(0, -f.y);
  const shadowScale = Math.max(0.32, 1 - jumpHeight / 285);
  const shadowAlpha = Math.max(0.2, 0.84 - jumpHeight / 330);
  const shadowRadius = 96 + Math.min(28, jumpHeight * 0.09);
  ctx.save();
  ctx.translate(baseSx, GROUND_Y + 3);
  ctx.scale(shadowScale, shadowScale * 0.27);
  const shGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, shadowRadius);
  shGrad.addColorStop(0, `rgba(0, 0, 0, ${shadowAlpha})`);
  shGrad.addColorStop(0.58, `rgba(0, 0, 0, ${shadowAlpha * 0.48})`);
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.arc(0, 0, shadowRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (jumpHeight < 14 && pose.knockdownAngle === 0) {
    ctx.save();
    const footAlpha = 0.65 * Math.max(0, 1 - jumpHeight / 14);
    ctx.fillStyle = `rgba(0, 0, 0, ${footAlpha})`;
    ctx.beginPath();
    ctx.ellipse(baseSx - f.facing * 26, GROUND_Y + 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(baseSx + f.facing * 28, GROUND_Y + 2, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ground contact dust puffs (takeoff, landing, dash start, reversal skid)
  updateAndDrawDustPool(ctx, cameraX, globalFrame);

  // Resolve sprite pose early so aura boost matches A7 dash/special silhouettes cleanly
  const spritePose =
    f.config.id === 'seiya'
      ? resolveSeiyaSpritePose(f, pose, globalFrame)
      : f.config.id === 'shiryu'
      ? resolveShiryuSpritePose(f, pose, globalFrame)
      : f.config.id === 'hyoga'
      ? resolveHyogaSpritePose(f, pose, globalFrame)
      : f.config.id === 'shun'
      ? resolveShunSpritePose(f, pose, globalFrame)
      : null;

  const isAwakeFlare =
    isAwakeningAura &&
    (superAuraLevel > 0.08 || f.superFlashFrames > 0);
  const poseAuraScale = spritePose?.poseId === 'A7' ? 0.72 : 1;
  const effectiveAura = mj.auraLevel * poseAuraScale;

  // 1b. Softly pulsing elliptical Cosmo ground pressure ring (scales with gauge, charge & Awakening)
  if (effectiveAura > 0.14 && f.state !== 'ko') {
    drawCosmoGroundPressureRing(
      ctx,
      baseSx,
      GROUND_Y + 2,
      effectiveAura,
      jumpHeight,
      theme,
      mj.auraPhase,
      f.playerIndex,
      isAwakeFlare
    );
  }

  // 2. Multi-Layered Anime Cosmo Silhouette & rising sparks behind the fighter sprite
  if (effectiveAura > 0.08 && f.state !== 'ko') {
    drawLayeredCosmoAura(
      ctx,
      sx,
      sy,
      effectiveAura,
      theme,
      mj,
      cameraX,
      f.isCrouching && f.y >= 0,
      isAwakeFlare
    );
  }

  // 2a. Translucent Cosmo-tinted motion afterimage ghosts (dashes, backdashes, jump ascents)
  for (let g = 0; g < GHOST_SLOTS; g++) {
    const ga = mj.ghostAlpha[g];
    if (ga <= 0.01) continue;
    const gx = mj.ghostX[g] - cameraX;
    const gy = GROUND_Y + mj.ghostY[g];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(gx, gy);
    ctx.rotate(mj.ghostLean[g]);
    ctx.scale(mj.ghostScaleX[g], mj.ghostScaleY[g]);
    const gGrad = ctx.createRadialGradient(0, -142, 16, 0, -142, 128);
    gGrad.addColorStop(0, cachedHexAlpha(theme.cosmoCore, ga * 0.72));
    gGrad.addColorStop(0.45, cachedHexAlpha(theme.cosmoGlow, ga * 0.48));
    gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gGrad;
    ctx.beginPath();
    ctx.ellipse(0, -140, 56, 128, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2b. Apply bottom-center foot-pivot transform strictly inside save/finally restore
  // so P1 and P2 transforms never bleed and sprites never float above the floor.
  ctx.save();
  try {
    ctx.translate(sx, sy);
    if (bodyLean !== 0) ctx.rotate(bodyLean);
    ctx.scale(bodyScaleX, bodyScaleY);
    ctx.translate(-sx, -sy);

  // Strict mutually exclusive body renderer:
  // (1) Loaded custom sprite sheet -> (2) Core 4 / expanded recolor sprite sheet -> (3) Procedural cel-shaded fallback
  const customSpriteKey = resolveCustomSpriteKey(f.expandedId ?? f.config.id);
  const customPose = customSpriteKey
    ? resolveCustomSpritePose(f, globalFrame, customSpriteKey)
    : null;
  const customFrame =
    customSpriteKey && customPose
      ? getCustomSpritePose(customSpriteKey, customPose.poseId)
      : null;
  const hasLoadedCustomSprite = Boolean(
    customSpriteKey &&
      isCustomSpriteSheetReady(customSpriteKey) &&
      customPose &&
      customFrame &&
      customFrame.canvas.width > 0 &&
      customFrame.canvas.height > 0
  );

  if (hasLoadedCustomSprite && customSpriteKey && customPose && customFrame) {
    if (customPose.poseId === 'A6') {
      const pulse = 0.92 + 0.08 * Math.sin(globalFrame * 0.25);
      if (customSpriteKey === 'apollo') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const sunY = sy - 178;
          const sunGrad = ctx.createRadialGradient(
            sx,
            sunY,
            18,
            sx,
            sunY,
            176 * pulse
          );
          sunGrad.addColorStop(0, 'rgba(255, 250, 205, 0.52)');
          sunGrad.addColorStop(0.45, 'rgba(251, 146, 60, 0.34)');
          sunGrad.addColorStop(0.78, 'rgba(220, 38, 38, 0.14)');
          sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = sunGrad;
          ctx.beginPath();
          ctx.arc(sx, sunY, 176 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'artemis') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const moonY = sy - 168;
          const moonGrad = ctx.createRadialGradient(
            sx,
            moonY,
            16,
            sx,
            moonY,
            162 * pulse
          );
          moonGrad.addColorStop(0, 'rgba(236, 254, 255, 0.44)');
          moonGrad.addColorStop(0.48, 'rgba(103, 232, 249, 0.26)');
          moonGrad.addColorStop(0.8, 'rgba(148, 163, 184, 0.10)');
          moonGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = moonGrad;
          ctx.beginPath();
          ctx.arc(sx, moonY, 162 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'thanatos') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const deathY = sy - 172;
          const deathGrad = ctx.createRadialGradient(
            sx,
            deathY,
            14,
            sx,
            deathY,
            168 * pulse
          );
          deathGrad.addColorStop(0, 'rgba(216, 180, 254, 0.36)');
          deathGrad.addColorStop(0.45, 'rgba(107, 33, 168, 0.28)');
          deathGrad.addColorStop(0.82, 'rgba(30, 27, 75, 0.14)');
          deathGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = deathGrad;
          ctx.beginPath();
          ctx.arc(sx, deathY, 168 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'hypnos') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const dreamY = sy - 172;
          const dreamGrad = ctx.createRadialGradient(
            sx,
            dreamY,
            16,
            sx,
            dreamY,
            166 * pulse
          );
          dreamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.40)');
          dreamGrad.addColorStop(0.5, 'rgba(192, 132, 252, 0.26)');
          dreamGrad.addColorStop(0.82, 'rgba(147, 51, 234, 0.10)');
          dreamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = dreamGrad;
          ctx.beginPath();
          ctx.arc(sx, dreamY, 166 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'loki') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const chaosY = sy - 170;
          const chaosGrad = ctx.createRadialGradient(
            sx,
            chaosY,
            16,
            sx,
            chaosY,
            172 * pulse
          );
          chaosGrad.addColorStop(0, 'rgba(245, 208, 254, 0.36)');
          chaosGrad.addColorStop(0.46, 'rgba(220, 38, 38, 0.28)');
          chaosGrad.addColorStop(0.82, 'rgba(88, 28, 135, 0.14)');
          chaosGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = chaosGrad;
          ctx.beginPath();
          ctx.arc(sx, chaosY, 172 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'kouga') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const lightY = sy - 160;
          const lightGrad = ctx.createRadialGradient(
            sx,
            lightY,
            14,
            sx,
            lightY,
            164 * pulse
          );
          lightGrad.addColorStop(0, 'rgba(236, 254, 255, 0.46)');
          lightGrad.addColorStop(0.48, 'rgba(56, 189, 248, 0.28)');
          lightGrad.addColorStop(0.82, 'rgba(14, 165, 233, 0.10)');
          lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = lightGrad;
          ctx.beginPath();
          ctx.arc(sx, lightY, 164 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'mars') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const warY = sy - 174;
          const warGrad = ctx.createRadialGradient(
            sx,
            warY,
            18,
            sx,
            warY,
            176 * pulse
          );
          warGrad.addColorStop(0, 'rgba(254, 215, 170, 0.42)');
          warGrad.addColorStop(0.45, 'rgba(239, 68, 68, 0.32)');
          warGrad.addColorStop(0.82, 'rgba(127, 29, 29, 0.14)');
          warGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = warGrad;
          ctx.beginPath();
          ctx.arc(sx, warY, 176 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'saturn') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const chronoY = sy - 172;
          const chronoGrad = ctx.createRadialGradient(
            sx,
            chronoY,
            16,
            sx,
            chronoY,
            174 * pulse
          );
          chronoGrad.addColorStop(0, 'rgba(253, 224, 71, 0.38)');
          chronoGrad.addColorStop(0.48, 'rgba(147, 51, 234, 0.28)');
          chronoGrad.addColorStop(0.82, 'rgba(67, 56, 202, 0.12)');
          chronoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = chronoGrad;
          ctx.beginPath();
          ctx.arc(sx, chronoY, 174 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'saga') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const galY = sy - 172;
          const galGrad = ctx.createRadialGradient(
            sx,
            galY,
            18,
            sx,
            galY,
            178 * pulse
          );
          galGrad.addColorStop(0, 'rgba(254, 240, 138, 0.44)');
          galGrad.addColorStop(0.46, 'rgba(99, 102, 241, 0.30)');
          galGrad.addColorStop(0.82, 'rgba(49, 46, 129, 0.14)');
          galGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = galGrad;
          ctx.beginPath();
          ctx.arc(sx, galY, 178 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'shaka') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const lotusY = sy - 170;
          const lotusGrad = ctx.createRadialGradient(
            sx,
            lotusY,
            16,
            sx,
            lotusY,
            178 * pulse
          );
          lotusGrad.addColorStop(0, 'rgba(254, 249, 195, 0.50)');
          lotusGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.28)');
          lotusGrad.addColorStop(0.84, 'rgba(217, 119, 6, 0.10)');
          lotusGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = lotusGrad;
          ctx.beginPath();
          ctx.arc(sx, lotusY, 178 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'mu') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const starY = sy - 168;
          const starGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            starY,
            16,
            sx + f.facing * 42,
            starY,
            174 * pulse
          );
          starGrad.addColorStop(0, 'rgba(254, 249, 195, 0.46)');
          starGrad.addColorStop(0.48, 'rgba(192, 132, 252, 0.30)');
          starGrad.addColorStop(0.84, 'rgba(126, 34, 206, 0.12)');
          starGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = starGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, starY, 174 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aldebaran') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hornY = sy - 178;
          const hornGrad = ctx.createRadialGradient(
            sx + f.facing * 36,
            hornY,
            18,
            sx + f.facing * 36,
            hornY,
            190 * pulse
          );
          hornGrad.addColorStop(0, 'rgba(254, 240, 138, 0.50)');
          hornGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.32)');
          hornGrad.addColorStop(0.85, 'rgba(180, 83, 9, 0.12)');
          hornGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = hornGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 36, hornY, 190 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'deathmask') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const soulY = sy - 170;
          const soulGrad = ctx.createRadialGradient(
            sx,
            soulY,
            16,
            sx,
            soulY,
            182 * pulse
          );
          soulGrad.addColorStop(0, 'rgba(196, 181, 253, 0.44)');
          soulGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.28)');
          soulGrad.addColorStop(0.85, 'rgba(76, 29, 149, 0.14)');
          soulGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = soulGrad;
          ctx.beginPath();
          ctx.arc(sx, soulY, 182 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aiolia') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const plasmaY = sy - 172;
          const plasmaGrad = ctx.createRadialGradient(
            sx + f.facing * 48,
            plasmaY,
            18,
            sx + f.facing * 48,
            plasmaY,
            196 * pulse
          );
          plasmaGrad.addColorStop(0, 'rgba(254, 249, 195, 0.54)');
          plasmaGrad.addColorStop(0.48, 'rgba(250, 204, 21, 0.34)');
          plasmaGrad.addColorStop(0.84, 'rgba(234, 179, 8, 0.12)');
          plasmaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = plasmaGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 48, plasmaY, 196 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'dohko') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const dragonY = sy - 168;
          const dragonGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            dragonY,
            16,
            sx + f.facing * 42,
            dragonY,
            190 * pulse
          );
          dragonGrad.addColorStop(0, 'rgba(209, 250, 229, 0.48)');
          dragonGrad.addColorStop(0.46, 'rgba(16, 185, 129, 0.32)');
          dragonGrad.addColorStop(0.82, 'rgba(234, 179, 8, 0.14)');
          dragonGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = dragonGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, dragonY, 190 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'milo') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const antaresY = sy - 170;
          const antaresGrad = ctx.createRadialGradient(
            sx + f.facing * 56,
            antaresY,
            16,
            sx + f.facing * 56,
            antaresY,
            188 * pulse
          );
          antaresGrad.addColorStop(0, 'rgba(255, 228, 230, 0.50)');
          antaresGrad.addColorStop(0.48, 'rgba(244, 63, 94, 0.34)');
          antaresGrad.addColorStop(0.84, 'rgba(190, 18, 60, 0.14)');
          antaresGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = antaresGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 56, antaresY, 188 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aiolos') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const arrowY = sy - 178;
          const arrowGrad = ctx.createRadialGradient(
            sx + f.facing * 54,
            arrowY,
            18,
            sx + f.facing * 54,
            arrowY,
            204 * pulse
          );
          arrowGrad.addColorStop(0, 'rgba(254, 249, 195, 0.54)');
          arrowGrad.addColorStop(0.48, 'rgba(250, 204, 21, 0.34)');
          arrowGrad.addColorStop(0.84, 'rgba(217, 119, 6, 0.12)');
          arrowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = arrowGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 54, arrowY, 204 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'shura') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const excaliburY = sy - 176;
          const excaliburGrad = ctx.createRadialGradient(
            sx + f.facing * 58,
            excaliburY,
            16,
            sx + f.facing * 58,
            excaliburY,
            198 * pulse
          );
          excaliburGrad.addColorStop(0, 'rgba(254, 252, 232, 0.52)');
          excaliburGrad.addColorStop(0.46, 'rgba(250, 204, 21, 0.34)');
          excaliburGrad.addColorStop(0.84, 'rgba(234, 179, 8, 0.12)');
          excaliburGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = excaliburGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 58, excaliburY, 198 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'camus') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const auroraY = sy - 184;
          const auroraGrad = ctx.createRadialGradient(
            sx + f.facing * 44,
            auroraY,
            18,
            sx + f.facing * 44,
            auroraY,
            202 * pulse
          );
          auroraGrad.addColorStop(0, 'rgba(224, 242, 254, 0.54)');
          auroraGrad.addColorStop(0.48, 'rgba(56, 189, 248, 0.34)');
          auroraGrad.addColorStop(0.84, 'rgba(2, 132, 199, 0.14)');
          auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = auroraGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 44, auroraY, 202 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aphrodite') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const roseY = sy - 178;
          const roseGrad = ctx.createRadialGradient(
            sx + f.facing * 38,
            roseY,
            18,
            sx + f.facing * 38,
            roseY,
            198 * pulse
          );
          roseGrad.addColorStop(0, 'rgba(255, 228, 230, 0.52)');
          roseGrad.addColorStop(0.48, 'rgba(244, 63, 94, 0.34)');
          roseGrad.addColorStop(0.84, 'rgba(251, 191, 36, 0.14)');
          roseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = roseGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 38, roseY, 198 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'jabu') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const gallopY = sy - 166;
          const gallopGrad = ctx.createRadialGradient(
            sx + f.facing * 52,
            gallopY,
            16,
            sx + f.facing * 52,
            gallopY,
            192 * pulse
          );
          gallopGrad.addColorStop(0, 'rgba(243, 232, 255, 0.54)');
          gallopGrad.addColorStop(0.48, 'rgba(168, 85, 247, 0.34)');
          gallopGrad.addColorStop(0.84, 'rgba(126, 34, 206, 0.14)');
          gallopGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = gallopGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 52, gallopY, 192 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'geki') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const bearY = sy - 196;
          const bearGrad = ctx.createRadialGradient(
            sx + f.facing * 12,
            bearY,
            22,
            sx + f.facing * 12,
            bearY,
            218 * pulse
          );
          bearGrad.addColorStop(0, 'rgba(254, 243, 199, 0.52)');
          bearGrad.addColorStop(0.48, 'rgba(245, 158, 11, 0.34)');
          bearGrad.addColorStop(0.84, 'rgba(180, 83, 9, 0.14)');
          bearGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = bearGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 12, bearY, 218 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'ichi') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const venomY = sy - 168;
          const venomGrad = ctx.createRadialGradient(
            sx + f.facing * 54,
            venomY,
            16,
            sx + f.facing * 54,
            venomY,
            192 * pulse
          );
          venomGrad.addColorStop(0, 'rgba(220, 252, 231, 0.48)');
          venomGrad.addColorStop(0.46, 'rgba(34, 197, 94, 0.34)');
          venomGrad.addColorStop(0.84, 'rgba(147, 51, 234, 0.16)');
          venomGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = venomGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 54, venomY, 192 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'nachi') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const wolfY = sy - 182;
          const wolfGrad = ctx.createRadialGradient(
            sx + f.facing * 32,
            wolfY,
            18,
            sx + f.facing * 32,
            wolfY,
            208 * pulse
          );
          wolfGrad.addColorStop(0, 'rgba(224, 242, 254, 0.54)');
          wolfGrad.addColorStop(0.48, 'rgba(56, 189, 248, 0.34)');
          wolfGrad.addColorStop(0.84, 'rgba(14, 165, 233, 0.14)');
          wolfGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = wolfGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 32, wolfY, 208 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'ban') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const lionY = sy - 184;
          const lionGrad = ctx.createRadialGradient(
            sx + f.facing * 8,
            lionY,
            20,
            sx + f.facing * 8,
            lionY,
            212 * pulse
          );
          lionGrad.addColorStop(0, 'rgba(254, 243, 199, 0.54)');
          lionGrad.addColorStop(0.46, 'rgba(249, 115, 22, 0.36)');
          lionGrad.addColorStop(0.84, 'rgba(220, 38, 38, 0.14)');
          lionGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = lionGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 8, lionY, 212 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'marin') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const eagleY = sy - 178;
          const eagleGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            eagleY,
            16,
            sx + f.facing * 64,
            eagleY,
            196 * pulse
          );
          eagleGrad.addColorStop(0, 'rgba(248, 250, 252, 0.54)');
          eagleGrad.addColorStop(0.48, 'rgba(186, 230, 253, 0.34)');
          eagleGrad.addColorStop(0.84, 'rgba(148, 163, 184, 0.14)');
          eagleGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = eagleGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, eagleY, 196 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'shaina') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const cobraY = sy - 178;
          const cobraGrad = ctx.createRadialGradient(
            sx + f.facing * 58,
            cobraY,
            18,
            sx + f.facing * 58,
            cobraY,
            210 * pulse
          );
          cobraGrad.addColorStop(0, 'rgba(243, 232, 255, 0.56)');
          cobraGrad.addColorStop(0.46, 'rgba(192, 132, 252, 0.36)');
          cobraGrad.addColorStop(0.84, 'rgba(126, 34, 206, 0.16)');
          cobraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = cobraGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 58, cobraY, 210 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'misty') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const vortexY = sy - 186;
          const vortexGrad = ctx.createRadialGradient(
            sx + f.facing * 76,
            vortexY,
            18,
            sx + f.facing * 76,
            vortexY,
            208 * pulse
          );
          vortexGrad.addColorStop(0, 'rgba(236, 254, 255, 0.54)');
          vortexGrad.addColorStop(0.48, 'rgba(103, 232, 249, 0.34)');
          vortexGrad.addColorStop(0.84, 'rgba(148, 163, 184, 0.14)');
          vortexGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = vortexGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 76, vortexY, 208 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'algol') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const medusaY = sy - 188;
          const medusaGrad = ctx.createRadialGradient(
            sx + f.facing * 56,
            medusaY,
            18,
            sx + f.facing * 56,
            medusaY,
            214 * pulse
          );
          medusaGrad.addColorStop(0, 'rgba(220, 252, 231, 0.58)');
          medusaGrad.addColorStop(0.46, 'rgba(74, 222, 128, 0.36)');
          medusaGrad.addColorStop(0.84, 'rgba(21, 128, 61, 0.16)');
          medusaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = medusaGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 56, medusaY, 214 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'algethi') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const crushY = sy - 196;
          const crushGrad = ctx.createRadialGradient(
            sx + f.facing * 44,
            crushY,
            20,
            sx + f.facing * 44,
            crushY,
            212 * pulse
          );
          crushGrad.addColorStop(0, 'rgba(254, 243, 199, 0.52)');
          crushGrad.addColorStop(0.48, 'rgba(245, 158, 11, 0.34)');
          crushGrad.addColorStop(0.84, 'rgba(148, 163, 184, 0.16)');
          crushGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = crushGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 44, crushY, 212 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'sirius') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const smashY = sy - 178;
          const smashGrad = ctx.createRadialGradient(
            sx + f.facing * 72,
            smashY,
            18,
            sx + f.facing * 72,
            smashY,
            206 * pulse
          );
          smashGrad.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
          smashGrad.addColorStop(0.48, 'rgba(56, 189, 248, 0.36)');
          smashGrad.addColorStop(0.84, 'rgba(2, 132, 199, 0.16)');
          smashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = smashGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 72, smashY, 206 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'dio') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const flyY = sy - 182;
          const flyGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            flyY,
            18,
            sx + f.facing * 42,
            flyY,
            210 * pulse
          );
          flyGrad.addColorStop(0, 'rgba(243, 232, 255, 0.56)');
          flyGrad.addColorStop(0.46, 'rgba(192, 132, 252, 0.34)');
          flyGrad.addColorStop(0.84, 'rgba(148, 163, 184, 0.14)');
          flyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = flyGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, flyY, 210 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'jamian') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const crowY = sy - 188;
          const crowGrad = ctx.createRadialGradient(
            sx + f.facing * 48,
            crowY,
            18,
            sx + f.facing * 48,
            crowY,
            210 * pulse
          );
          crowGrad.addColorStop(0, 'rgba(226, 232, 240, 0.42)');
          crowGrad.addColorStop(0.46, 'rgba(124, 58, 237, 0.30)');
          crowGrad.addColorStop(0.84, 'rgba(30, 27, 75, 0.16)');
          crowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = crowGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 48, crowY, 210 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'babel') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const fireY = sy - 188;
          const fireGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            fireY,
            20,
            sx + f.facing * 64,
            fireY,
            220 * pulse
          );
          fireGrad.addColorStop(0, 'rgba(254, 243, 199, 0.58)');
          fireGrad.addColorStop(0.46, 'rgba(249, 115, 22, 0.38)');
          fireGrad.addColorStop(0.84, 'rgba(220, 38, 38, 0.16)');
          fireGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = fireGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, fireY, 220 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'asterion') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const ghostY = sy - 178;
          const ghostGrad = ctx.createRadialGradient(
            sx + f.facing * 52,
            ghostY,
            18,
            sx + f.facing * 52,
            ghostY,
            212 * pulse
          );
          ghostGrad.addColorStop(0, 'rgba(224, 242, 254, 0.52)');
          ghostGrad.addColorStop(0.48, 'rgba(125, 211, 252, 0.32)');
          ghostGrad.addColorStop(0.84, 'rgba(148, 163, 184, 0.14)');
          ghostGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = ghostGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 52, ghostY, 212 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'moses') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hydroY = sy - 204;
          const hydroGrad = ctx.createRadialGradient(
            sx + f.facing * 68,
            hydroY,
            20,
            sx + f.facing * 68,
            hydroY,
            222 * pulse
          );
          hydroGrad.addColorStop(0, 'rgba(236, 254, 255, 0.58)');
          hydroGrad.addColorStop(0.46, 'rgba(34, 211, 238, 0.36)');
          hydroGrad.addColorStop(0.84, 'rgba(2, 132, 199, 0.16)');
          hydroGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = hydroGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 68, hydroY, 222 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'siegfried') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const blizzardY = sy - 186;
          const blizzardGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            blizzardY,
            18,
            sx + f.facing * 64,
            blizzardY,
            214 * pulse
          );
          blizzardGrad.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
          blizzardGrad.addColorStop(0.46, 'rgba(56, 189, 248, 0.36)');
          blizzardGrad.addColorStop(0.84, 'rgba(220, 38, 38, 0.14)');
          blizzardGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = blizzardGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, blizzardY, 214 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'hilda') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const nibelungY = sy - 186;
          const nibelungGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            nibelungY,
            18,
            sx + f.facing * 64,
            nibelungY,
            218 * pulse
          );
          nibelungGrad.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
          nibelungGrad.addColorStop(0.46, 'rgba(147, 51, 234, 0.36)');
          nibelungGrad.addColorStop(0.84, 'rgba(56, 189, 248, 0.16)');
          nibelungGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = nibelungGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, nibelungY, 218 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'thor') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const serpentY = sy - 216;
          const serpentGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            serpentY,
            24,
            sx + f.facing * 42,
            serpentY,
            238 * pulse
          );
          serpentGrad.addColorStop(0, 'rgba(236, 252, 203, 0.58)');
          serpentGrad.addColorStop(0.46, 'rgba(74, 222, 128, 0.36)');
          serpentGrad.addColorStop(0.84, 'rgba(234, 179, 8, 0.16)');
          serpentGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = serpentGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, serpentY, 238 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'fenrir') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const packY = sy - 168;
          const packGrad = ctx.createRadialGradient(
            sx + f.facing * 36,
            packY,
            18,
            sx + f.facing * 36,
            packY,
            214 * pulse
          );
          packGrad.addColorStop(0, 'rgba(224, 242, 254, 0.54)');
          packGrad.addColorStop(0.48, 'rgba(139, 92, 246, 0.34)');
          packGrad.addColorStop(0.84, 'rgba(56, 189, 248, 0.16)');
          packGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = packGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 36, packY, 214 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'hagen') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const ardentY = sy - 186;
          const ardentGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            ardentY,
            18,
            sx + f.facing * 64,
            ardentY,
            218 * pulse
          );
          ardentGrad.addColorStop(0, 'rgba(254, 243, 199, 0.56)');
          ardentGrad.addColorStop(0.46, 'rgba(249, 115, 22, 0.36)');
          ardentGrad.addColorStop(0.84, 'rgba(56, 189, 248, 0.18)');
          ardentGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = ardentGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, ardentY, 218 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'mime') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const harpY = sy - 194;
          const harpGrad = ctx.createRadialGradient(
            sx + f.facing * 24,
            harpY,
            20,
            sx + f.facing * 24,
            harpY,
            224 * pulse
          );
          harpGrad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
          harpGrad.addColorStop(0.48, 'rgba(250, 204, 21, 0.34)');
          harpGrad.addColorStop(0.84, 'rgba(234, 88, 12, 0.14)');
          harpGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = harpGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 24, harpY, 224 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'alberich') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const prismY = sy - 188;
          const prismGrad = ctx.createRadialGradient(
            sx + f.facing * 60,
            prismY,
            18,
            sx + f.facing * 60,
            prismY,
            218 * pulse
          );
          prismGrad.addColorStop(0, 'rgba(243, 232, 255, 0.58)');
          prismGrad.addColorStop(0.46, 'rgba(168, 85, 247, 0.36)');
          prismGrad.addColorStop(0.84, 'rgba(34, 197, 94, 0.16)');
          prismGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = prismGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 60, prismY, 218 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'syd') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const clawY = sy - 196;
          const clawGrad = ctx.createRadialGradient(
            sx + f.facing * 56,
            clawY,
            20,
            sx + f.facing * 56,
            clawY,
            224 * pulse
          );
          clawGrad.addColorStop(0, 'rgba(240, 249, 255, 0.56)');
          clawGrad.addColorStop(0.46, 'rgba(125, 211, 252, 0.36)');
          clawGrad.addColorStop(0.84, 'rgba(52, 211, 153, 0.14)');
          clawGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = clawGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 56, clawY, 224 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'frodi') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const boarY = sy - 186;
          const boarGrad = ctx.createRadialGradient(
            sx + f.facing * 58,
            boarY,
            20,
            sx + f.facing * 58,
            boarY,
            222 * pulse
          );
          boarGrad.addColorStop(0, 'rgba(254, 249, 195, 0.60)');
          boarGrad.addColorStop(0.46, 'rgba(251, 146, 60, 0.38)');
          boarGrad.addColorStop(0.84, 'rgba(234, 179, 8, 0.16)');
          boarGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = boarGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 58, boarY, 222 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'kanon') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const triY = sy - 196;
          const triGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            triY,
            22,
            sx + f.facing * 64,
            triY,
            232 * pulse
          );
          triGrad.addColorStop(0, 'rgba(254, 243, 199, 0.60)');
          triGrad.addColorStop(0.46, 'rgba(245, 158, 11, 0.36)');
          triGrad.addColorStop(0.82, 'rgba(139, 92, 246, 0.22)');
          triGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = triGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, triY, 232 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'sorrento') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const symY = sy - 194;
          const symGrad = ctx.createRadialGradient(
            sx + f.facing * 54,
            symY,
            20,
            sx + f.facing * 54,
            symY,
            226 * pulse
          );
          symGrad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
          symGrad.addColorStop(0.45, 'rgba(192, 132, 252, 0.34)');
          symGrad.addColorStop(0.82, 'rgba(250, 204, 21, 0.16)');
          symGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = symGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 54, symY, 226 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'krishna') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const mahaY = sy - 208;
          const mahaGrad = ctx.createRadialGradient(
            sx + f.facing * 18,
            mahaY,
            26,
            sx + f.facing * 18,
            mahaY,
            246 * pulse
          );
          mahaGrad.addColorStop(0, 'rgba(255, 251, 235, 0.64)');
          mahaGrad.addColorStop(0.48, 'rgba(251, 191, 36, 0.40)');
          mahaGrad.addColorStop(0.84, 'rgba(245, 158, 11, 0.18)');
          mahaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = mahaGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 18, mahaY, 246 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'io') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const tornY = sy - 188;
          const tornGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            tornY,
            22,
            sx + f.facing * 64,
            tornY,
            234 * pulse
          );
          tornGrad.addColorStop(0, 'rgba(254, 249, 195, 0.60)');
          tornGrad.addColorStop(0.46, 'rgba(250, 204, 21, 0.36)');
          tornGrad.addColorStop(0.84, 'rgba(234, 88, 12, 0.16)');
          tornGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = tornGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, tornY, 234 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'bian') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const galeY = sy - 190;
          const galeGrad = ctx.createRadialGradient(
            sx + f.facing * 68,
            galeY,
            22,
            sx + f.facing * 68,
            galeY,
            234 * pulse
          );
          galeGrad.addColorStop(0, 'rgba(254, 252, 232, 0.58)');
          galeGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.34)');
          galeGrad.addColorStop(0.82, 'rgba(103, 232, 249, 0.18)');
          galeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = galeGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 68, galeY, 234 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'kasa') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const shockY = sy - 186;
          const shockGrad = ctx.createRadialGradient(
            sx + f.facing * 62,
            shockY,
            20,
            sx + f.facing * 62,
            shockY,
            228 * pulse
          );
          shockGrad.addColorStop(0, 'rgba(245, 243, 255, 0.60)');
          shockGrad.addColorStop(0.46, 'rgba(139, 92, 246, 0.38)');
          shockGrad.addColorStop(0.84, 'rgba(99, 102, 241, 0.18)');
          shockGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = shockGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 62, shockY, 228 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'isaac') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const auroraY = sy - 196;
          const auroraGrad = ctx.createRadialGradient(
            sx + f.facing * 56,
            auroraY,
            22,
            sx + f.facing * 56,
            auroraY,
            236 * pulse
          );
          auroraGrad.addColorStop(0, 'rgba(224, 242, 254, 0.60)');
          auroraGrad.addColorStop(0.42, 'rgba(56, 189, 248, 0.36)');
          auroraGrad.addColorStop(0.76, 'rgba(167, 139, 250, 0.22)');
          auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = auroraGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 56, auroraY, 236 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aiolia_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const plasmaY = sy - 192;
          const plasmaGrad = ctx.createRadialGradient(
            sx + f.facing * 64,
            plasmaY,
            22,
            sx + f.facing * 64,
            plasmaY,
            246 * pulse
          );
          plasmaGrad.addColorStop(0, 'rgba(255, 251, 235, 0.62)');
          plasmaGrad.addColorStop(0.42, 'rgba(253, 224, 71, 0.38)');
          plasmaGrad.addColorStop(0.78, 'rgba(245, 158, 11, 0.18)');
          plasmaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = plasmaGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 64, plasmaY, 246 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'mu_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const starY = sy - 208;
          const starGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            starY,
            24,
            sx + f.facing * 42,
            starY,
            242 * pulse
          );
          starGrad.addColorStop(0, 'rgba(254, 249, 195, 0.62)');
          starGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.36)');
          starGrad.addColorStop(0.8, 'rgba(192, 132, 252, 0.20)');
          starGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = starGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, starY, 242 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aldebaran_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hornY = sy - 204;
          const hornGrad = ctx.createRadialGradient(
            sx + f.facing * 72,
            hornY,
            24,
            sx + f.facing * 72,
            hornY,
            252 * pulse
          );
          hornGrad.addColorStop(0, 'rgba(255, 251, 235, 0.64)');
          hornGrad.addColorStop(0.44, 'rgba(245, 158, 11, 0.40)');
          hornGrad.addColorStop(0.82, 'rgba(217, 119, 6, 0.20)');
          hornGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = hornGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 72, hornY, 252 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'rhadamanthys') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const wyvernY = sy - 188;
          const wyvernGrad = ctx.createRadialGradient(
            sx,
            wyvernY,
            24,
            sx,
            wyvernY,
            248 * pulse
          );
          wyvernGrad.addColorStop(0, 'rgba(245, 208, 254, 0.56)');
          wyvernGrad.addColorStop(0.45, 'rgba(168, 85, 247, 0.38)');
          wyvernGrad.addColorStop(0.82, 'rgba(107, 33, 168, 0.20)');
          wyvernGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = wyvernGrad;
          ctx.beginPath();
          ctx.arc(sx, wyvernY, 248 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'minos') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const threadY = sy - 196;
          const threadGrad = ctx.createRadialGradient(
            sx,
            threadY,
            22,
            sx,
            threadY,
            242 * pulse
          );
          threadGrad.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
          threadGrad.addColorStop(0.44, 'rgba(96, 165, 250, 0.36)');
          threadGrad.addColorStop(0.8, 'rgba(139, 92, 246, 0.22)');
          threadGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = threadGrad;
          ctx.beginPath();
          ctx.arc(sx, threadY, 242 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aiacos') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const vortexY = sy - 198;
          const vortexGrad = ctx.createRadialGradient(
            sx + f.facing * 54,
            vortexY,
            20,
            sx + f.facing * 54,
            vortexY,
            244 * pulse
          );
          vortexGrad.addColorStop(0, 'rgba(254, 205, 211, 0.56)');
          vortexGrad.addColorStop(0.44, 'rgba(225, 29, 72, 0.38)');
          vortexGrad.addColorStop(0.8, 'rgba(126, 34, 206, 0.22)');
          vortexGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = vortexGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 54, vortexY, 244 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'saga_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const galaxyY = sy - 208;
          const galaxyGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            galaxyY,
            24,
            sx + f.facing * 42,
            galaxyY,
            258 * pulse
          );
          galaxyGrad.addColorStop(0, 'rgba(254, 249, 195, 0.62)');
          galaxyGrad.addColorStop(0.4, 'rgba(192, 132, 252, 0.38)');
          galaxyGrad.addColorStop(0.78, 'rgba(59, 130, 246, 0.22)');
          galaxyGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = galaxyGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, galaxyY, 258 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'deathmask_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const spiritY = sy - 196;
          const spiritGrad = ctx.createRadialGradient(
            sx + f.facing * 26,
            spiritY,
            22,
            sx + f.facing * 26,
            spiritY,
            248 * pulse
          );
          spiritGrad.addColorStop(0, 'rgba(254, 240, 138, 0.56)');
          spiritGrad.addColorStop(0.44, 'rgba(168, 85, 247, 0.38)');
          spiritGrad.addColorStop(0.82, 'rgba(88, 28, 135, 0.22)');
          spiritGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = spiritGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 26, spiritY, 248 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'shaka_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const lotusY = sy - 210;
          const lotusGrad = ctx.createRadialGradient(
            sx,
            lotusY,
            26,
            sx,
            lotusY,
            266 * pulse
          );
          lotusGrad.addColorStop(0, 'rgba(255, 251, 235, 0.64)');
          lotusGrad.addColorStop(0.45, 'rgba(254, 240, 138, 0.40)');
          lotusGrad.addColorStop(0.82, 'rgba(245, 158, 11, 0.20)');
          lotusGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = lotusGrad;
          ctx.beginPath();
          ctx.arc(sx, lotusY, 266 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'dohko_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const dragonY = sy - 196;
          const dragonGrad = ctx.createRadialGradient(
            sx + f.facing * 56,
            dragonY,
            24,
            sx + f.facing * 56,
            dragonY,
            262 * pulse
          );
          dragonGrad.addColorStop(0, 'rgba(254, 249, 195, 0.60)');
          dragonGrad.addColorStop(0.45, 'rgba(52, 211, 153, 0.36)');
          dragonGrad.addColorStop(0.82, 'rgba(56, 189, 248, 0.20)');
          dragonGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = dragonGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 56, dragonY, 262 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'milo_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const antaresY = sy - 198;
          const antaresGrad = ctx.createRadialGradient(
            sx + f.facing * 52,
            antaresY,
            22,
            sx + f.facing * 52,
            antaresY,
            258 * pulse
          );
          antaresGrad.addColorStop(0, 'rgba(255, 241, 242, 0.62)');
          antaresGrad.addColorStop(0.42, 'rgba(244, 63, 94, 0.42)');
          antaresGrad.addColorStop(0.82, 'rgba(225, 29, 72, 0.22)');
          antaresGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = antaresGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 52, antaresY, 258 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aiolos_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const arrowY = sy - 208;
          const arrowGrad = ctx.createRadialGradient(
            sx + f.facing * 44,
            arrowY,
            24,
            sx + f.facing * 44,
            arrowY,
            264 * pulse
          );
          arrowGrad.addColorStop(0, 'rgba(255, 251, 235, 0.64)');
          arrowGrad.addColorStop(0.45, 'rgba(250, 204, 21, 0.42)');
          arrowGrad.addColorStop(0.82, 'rgba(245, 158, 11, 0.22)');
          arrowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = arrowGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 44, arrowY, 264 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'shura_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const bladeY = sy - 196;
          const bladeGrad = ctx.createRadialGradient(
            sx + f.facing * 42,
            bladeY,
            24,
            sx + f.facing * 42,
            bladeY,
            260 * pulse
          );
          bladeGrad.addColorStop(0, 'rgba(236, 253, 245, 0.62)');
          bladeGrad.addColorStop(0.45, 'rgba(74, 222, 128, 0.40)');
          bladeGrad.addColorStop(0.82, 'rgba(16, 185, 129, 0.22)');
          bladeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = bladeGrad;
          ctx.beginPath();
          ctx.arc(sx + f.facing * 42, bladeY, 260 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'camus_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const auroraY = sy - 216;
          const auroraGrad = ctx.createRadialGradient(
            sx,
            auroraY,
            24,
            sx,
            auroraY,
            266 * pulse
          );
          auroraGrad.addColorStop(0, 'rgba(240, 249, 255, 0.64)');
          auroraGrad.addColorStop(0.44, 'rgba(56, 189, 248, 0.40)');
          auroraGrad.addColorStop(0.82, 'rgba(14, 165, 233, 0.22)');
          auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = auroraGrad;
          ctx.beginPath();
          ctx.arc(sx, auroraY, 266 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (customSpriteKey === 'aphrodite_god') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const roseY = sy - 204;
          const roseGrad = ctx.createRadialGradient(
            sx,
            roseY,
            24,
            sx,
            roseY,
            262 * pulse
          );
          roseGrad.addColorStop(0, 'rgba(255, 241, 242, 0.60)');
          roseGrad.addColorStop(0.45, 'rgba(251, 113, 133, 0.40)');
          roseGrad.addColorStop(0.82, 'rgba(225, 29, 72, 0.20)');
          roseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = roseGrad;
          ctx.beginPath();
          ctx.arc(sx, roseY, 262 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
    }
    renderSeiyaSprite(
      ctx,
      f,
      pose,
      theme,
      customFrame,
      customPose,
      sx,
      sy,
      globalFrame,
      true
    );
    return;
  } else if (spritePose) {
    const expanded = getExpandedRosterEntry(f.expandedId);
    if (expanded) {
      const baseFrame =
        expanded.baseSprite === 'seiya'
          ? getSeiyaPose(spritePose.poseId, 'v1')
          : expanded.baseSprite === 'shiryu'
          ? getShiryuPose(spritePose.poseId as ShiryuPoseId, 'v1')
          : expanded.baseSprite === 'hyoga'
          ? getHyogaPose(spritePose.poseId as HyogaPoseId, 'v1')
          : getShunPose(spritePose.poseId as ShunPoseId, 'v1');
      if (baseFrame && baseFrame.canvas.width > 0 && baseFrame.canvas.height > 0) {
        const recolored = getExpandedRecoloredFrame(expanded.id, baseFrame);
        renderSeiyaSprite(ctx, f, pose, theme, recolored, spritePose, sx, sy, globalFrame, false);
        return;
      }
    } else {
      const seiyaClothId = isSeiyaClothId(f.clothId) ? f.clothId : 'v1';
      const shiryuClothId = isShiryuClothId(f.clothId) ? f.clothId : 'v1';
      const hyogaClothId = isHyogaClothId(f.clothId) ? f.clothId : 'v1';
      const shunClothId = isShunClothId(f.clothId) ? f.clothId : 'v1';
      const frame =
        f.config.id === 'seiya'
          ? getSeiyaPose(spritePose.poseId, seiyaClothId)
          : f.config.id === 'shiryu'
          ? getShiryuPose(spritePose.poseId as ShiryuPoseId, shiryuClothId)
          : f.config.id === 'hyoga'
          ? getHyogaPose(spritePose.poseId as HyogaPoseId, hyogaClothId)
          : getShunPose(spritePose.poseId as ShunPoseId, shunClothId);
      if (frame && frame.canvas.width > 0 && frame.canvas.height > 0) {
        renderSeiyaSprite(ctx, f, pose, theme, frame, spritePose, sx, sy, globalFrame, false);
        return;
      }
    }
  }

  // 3. Fallback Cel-Shaded 2D Anime Fighting Sprite Rig (rendered ONLY when no sprite sheet exists or while still loading)
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(f.facing * FIGHTER_SCALE, FIGHTER_SCALE);

  if (pose.knockdownAngle !== 0) {
    ctx.translate(0, -14);
    ctx.rotate(pose.knockdownAngle);
    ctx.translate(0, 86);
  }

  if (f.invulnFrames > 0 && globalFrame % 4 < 2 && f.state !== 'attack') {
    ctx.globalAlpha = 0.72;
  }

  const hipX = 0;
  const hipY = pose.hipY;
  const shoulderX = hipX + Math.sin(pose.torsoTilt) * 52;
  const shoulderY = hipY - Math.cos(pose.torsoTilt) * 52;

  // Back Leg
  drawCelArmoredLeg(
    ctx,
    hipX - 7,
    hipY + 4,
    pose.backHip,
    pose.backKnee,
    theme,
    true
  );

  // Back Arm
  drawCelArmoredArm(
    ctx,
    shoulderX - 11,
    shoulderY + 7,
    pose.backShoulder,
    pose.backElbow,
    theme,
    true,
    false,
    f.config.id === 'shun',
    false
  );

  // Flowing Back Hair (Shiryu / Hyoga / Shun) behind shoulders
  if (f.config.id === 'shiryu') {
    drawShiryuBackHair(ctx, shoulderX, shoulderY, pose.torsoTilt, f, theme, globalFrame);
  } else if (f.config.id === 'hyoga' || f.config.id === 'shun') {
    drawShoulderLocks(ctx, shoulderX, shoulderY, pose.torsoTilt, f, theme, globalFrame);
  }

  // Multi-plated Bronze Cloth Torso + Segmented Tassets + Swept Pauldrons
  drawCelTorso(ctx, hipX, hipY, pose.torsoTilt, theme, f.config.id);

  // Front Leg
  drawCelArmoredLeg(
    ctx,
    hipX + 8,
    hipY + 4,
    pose.frontHip,
    pose.frontKnee,
    theme,
    false
  );

  // Expressive Cel-Shaded Anime Head, Hair, Helmet & Constellation Crest
  const headX = shoulderX + Math.sin(pose.torsoTilt) * 16;
  const headY = shoulderY - Math.cos(pose.torsoTilt) * 16;
  drawCelHeadAndHelm(
    ctx,
    headX,
    headY,
    pose.torsoTilt + pose.headTilt,
    theme,
    f.config.id,
    f,
    pose.expression,
    globalFrame
  );

  // Front Arm (with Cosmo fist flare, Dragon Shield, or Nebula Chains)
  drawCelArmoredArm(
    ctx,
    shoulderX + 9,
    shoulderY + 7,
    pose.frontShoulder,
    pose.frontElbow,
    theme,
    false,
    f.config.id === 'shiryu',
    f.config.id === 'shun',
    pose.fistCosmoFlare
  );

  // Shun's Rolling Defense Orbital Barrier or Guard Barrier for Cel Rig
  if (
    (f.state === 'blockstun' || (f.isBlocking && f.state !== 'attack')) &&
    f.config.id === 'shun'
  ) {
    drawRollingDefenseBarrier(ctx, f.isCrouching, theme, globalFrame, 0.72);
  } else if (f.state === 'parry_success' && f.config.id === 'shun') {
    drawRollingDefenseBarrier(ctx, f.isCrouching, theme, globalFrame, 1.25);
  }

  // Active Special Attack Aura Effects attached to fighter
  if (f.state === 'attack' && f.activeMove) {
    drawMoveBodyVFX(ctx, f, pose, theme, globalFrame);
  }

  if (f.flashFrames > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hexAlpha(f.flashColor, 0.42);
    ctx.beginPath();
    ctx.ellipse(0, hipY - 12, 34, 78, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  } finally {
    ctx.restore();
  }
}

export function renderCelFighterPreview(
  ctx: CanvasRenderingContext2D,
  fighter: FighterRuntime['config'],
  width: number,
  height: number
): void {
  const mockRuntime: FighterRuntime = {
    playerIndex: 0,
    config: fighter,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: fighter.stats.maxHp,
    trailHp: fighter.stats.maxHp,
    cosmo: 80,
    roundsWon: 0,
    state: 'idle',
    stateFrame: 0,
    activeMove: null,
    moveFrame: 0,
    moveHitIds: new Set<number>(),
    moveHitCount: 0,
    lastMultiHitTick: -999,
    stunFrames: 0,
    freezeFrames: 0,
    invulnFrames: 0,
    flashFrames: 0,
    flashColor: '#ffffff',
    comboCount: 0,
    comboDisplayTimer: 0,
    isBlocking: false,
    isCrouching: false,
    superFlashFrames: 0,
    hairWavePhase: 0,
    breathePhase: 0.3,
    aiCooldown: 0,
  };
  const theme = getCelTheme(mockRuntime);
  const pose = solvePose(mockRuntime);
  const hipX = 0;
  const hipY = pose.hipY;
  const shoulderX = hipX + Math.sin(pose.torsoTilt) * 52;
  const shoulderY = hipY - Math.cos(pose.torsoTilt) * 52;
  const headX = shoulderX + Math.sin(pose.torsoTilt) * 16;
  const headY = shoulderY - Math.cos(pose.torsoTilt) * 16;

  ctx.save();
  ctx.translate(width * 0.5, height - 8);
  const scale = (height - 16) / 186;
  ctx.scale(scale, scale);

  drawCelArmoredLeg(ctx, hipX - 7, hipY + 4, pose.backHip, pose.backKnee, theme, true);
  drawCelArmoredArm(
    ctx,
    shoulderX - 11,
    shoulderY + 7,
    pose.backShoulder,
    pose.backElbow,
    theme,
    true,
    false,
    fighter.id === 'shun',
    false
  );
  if (fighter.id === 'hyoga' || fighter.id === 'shun') {
    drawShoulderLocks(ctx, shoulderX, shoulderY, pose.torsoTilt, mockRuntime, theme, 12);
  }
  drawCelTorso(ctx, hipX, hipY, pose.torsoTilt, theme, fighter.id);
  drawCelArmoredLeg(ctx, hipX + 8, hipY + 4, pose.frontHip, pose.frontKnee, theme, false);
  drawCelHeadAndHelm(
    ctx,
    headX,
    headY,
    pose.torsoTilt + pose.headTilt,
    theme,
    fighter.id,
    mockRuntime,
    'focused',
    12
  );
  drawCelArmoredArm(
    ctx,
    shoulderX + 9,
    shoulderY + 7,
    pose.frontShoulder,
    pose.frontElbow,
    theme,
    false,
    fighter.id === 'shiryu',
    fighter.id === 'shun',
    false
  );
  ctx.restore();
}

interface SeiyaSpritePose {
  poseId: SeiyaPoseId;
  scaleX: number;
  scaleY: number;
  rotateRad: number;
  offsetX: number;
  offsetY: number;
  guardBarrier: boolean;
  afterimage: boolean;
}

interface VisualTransitionTracker {
  lastGlobalFrame: number;
  prevState: FighterRuntime['state'];
  wasAirborne: boolean;
  landingTimer: number;
  standFromCrouchTimer: number;
}

const transitionTrackers = new WeakMap<FighterRuntime, VisualTransitionTracker>();

function updateVisualTransitions(
  f: FighterRuntime,
  globalFrame: number
): VisualTransitionTracker {
  let tr = transitionTrackers.get(f);
  if (!tr) {
    tr = {
      lastGlobalFrame: globalFrame,
      prevState: f.state,
      wasAirborne: f.y < -4,
      landingTimer: 0,
      standFromCrouchTimer: 0,
    };
    transitionTrackers.set(f, tr);
    return tr;
  }

  if (tr.lastGlobalFrame === globalFrame) {
    return tr;
  }

  const isAirborne = f.y < -4;
  if (tr.wasAirborne && !isAirborne && f.state !== 'knockdown' && f.state !== 'ko') {
    tr.landingTimer = 7;
  } else if (tr.landingTimer > 0) {
    tr.landingTimer--;
  }

  if (tr.prevState === 'crouch' && f.state === 'idle') {
    tr.standFromCrouchTimer = 4;
  } else if (tr.standFromCrouchTimer > 0) {
    tr.standFromCrouchTimer--;
  }

  if (isAirborne || f.state === 'attack' || f.state === 'hitstun' || f.state === 'knockdown') {
    tr.landingTimer = 0;
  }

  tr.wasAirborne = isAirborne;
  tr.prevState = f.state;
  tr.lastGlobalFrame = globalFrame;
  return tr;
}

function resolveSeiyaSpritePose(
  f: FighterRuntime,
  _pose: PoseAngles,
  globalFrame: number
): SeiyaSpritePose {
  const tr = updateVisualTransitions(f, globalFrame);
  const b = Math.sin(f.breathePhase);
  const res: SeiyaSpritePose = {
    poseId: 'A0',
    scaleX: 1 - b * 0.005,
    scaleY: 1 + b * 0.01,
    rotateRad: 0,
    offsetX: 0,
    offsetY: 0,
    guardBarrier: false,
    afterimage: false,
  };

  if (f.state === 'walk_f') {
    // 4-beat forward advance cycle: A0 -> B0 -> A1 -> B4
    const cycle: SeiyaPoseId[] = ['A0', 'B0', 'A1', 'B4'];
    const beat = Math.floor(f.stateFrame / 7) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.24)) * 2.5;
    return res;
  }

  if (f.state === 'walk_b') {
    // 4-beat guard step back: B0 -> A1 -> A0 -> B0
    const cycle: SeiyaPoseId[] = ['B0', 'A1', 'A0', 'B0'];
    const beat = Math.floor(f.stateFrame / 8) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.22)) * 2;
    return res;
  }

  if (f.state === 'crouch') {
    res.poseId = f.stateFrame <= 2 ? 'B4' : 'B1';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'jump') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.stateFrame <= 2 && f.vy < 0) {
      res.poseId = 'B4';
    } else if (f.vy < 3.6) {
      res.poseId = 'B6';
      res.rotateRad = -0.03;
    } else {
      res.poseId = 'B8';
      res.rotateRad = 0.04;
    }
    return res;
  }

  if (f.state === 'blockstun' || (f.isBlocking && f.state !== 'attack')) {
    res.poseId = f.isCrouching ? 'B1' : 'B0';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.state === 'blockstun' && f.stateFrame < 5 ? -3 : 0;
    res.guardBarrier = true;
    return res;
  }

  if (f.state === 'hitstun') {
    res.poseId = f.y < -16 ? 'B8' : 'A6';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.stateFrame < 8 ? Math.sin(f.stateFrame * 2.2) * 3.5 : 0;
    res.rotateRad = f.y < -16 ? -0.18 : -0.04;
    return res;
  }

  if (f.state === 'knockdown' || f.state === 'ko') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.y < -8) {
      res.poseId = 'B8';
      res.rotateRad = -0.58;
    } else {
      res.poseId = 'A6';
      res.rotateRad = -Math.PI * 0.47;
    }
    return res;
  }

  if (f.state === 'wakeup') {
    res.poseId = f.stateFrame < 6 ? 'B1' : 'B9';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'parry_success') {
    res.poseId = f.stateFrame < 4 ? 'B9' : 'B5';
    res.scaleX = 1.02;
    res.scaleY = 1.02;
    res.guardBarrier = true;
    res.afterimage = true;
    return res;
  }

  if (f.state === 'victory') {
    res.poseId = f.stateFrame < 10 ? 'B5' : 'A7';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'attack' && f.activeMove) {
    const m = f.activeMove;
    const isStartup = f.moveFrame < m.startup;
    const isActive =
      f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
    const isEarlyRec =
      f.moveFrame >= m.startup + m.active &&
      f.moveFrame < m.startup + m.active + Math.ceil(m.recovery * 0.45);
    res.scaleX = 1;
    res.scaleY = 1;

    if (m.vfxStyle === 'ryu_sei_ken') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B4' : 'B0';
      } else if (isActive) {
        const seq: SeiyaPoseId[] = ['A3', 'A2', 'A5', 'A3'];
        res.poseId = seq[Math.floor(f.moveFrame / 3) % seq.length];
        res.offsetX = 8 + Math.sin(f.moveFrame * 1.6) * 4;
        res.afterimage = true;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }

    if (m.vfxStyle === 'seiya_super') {
      if (f.moveFrame < 11) {
        res.poseId = 'A7';
      } else if (f.moveFrame < 17) {
        res.poseId = 'B5';
        res.offsetX = 6;
        res.afterimage = true;
      } else if (isActive) {
        res.poseId = Math.floor(f.moveFrame / 3) % 2 === 0 ? 'A5' : 'A3';
        res.offsetX = 12;
        res.afterimage = true;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }

    if (m.vfxStyle === 'suisei_ken' || m.motion === 'DP') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive) {
        res.poseId = f.moveFrame < m.startup + 6 ? 'B5' : 'A5';
        res.rotateRad = f.moveFrame < m.startup + 6 ? -0.14 : -0.34;
        res.offsetX = 8;
        res.offsetY = -6;
        res.afterimage = true;
      } else {
        res.poseId = f.y < -12 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.id === 'seiya_crouch_hp') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B5';
        res.rotateRad = -0.12;
        res.offsetX = 4;
      } else {
        res.poseId = 'B1';
      }
      return res;
    }

    if (m.id === 'seiya_crouch_hk') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B1' : 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B3';
        res.offsetX = 6;
      } else {
        res.poseId = 'B1';
      }
      return res;
    }

    if (m.id === 'seiya_crouch_lk') {
      res.poseId = isStartup ? 'B1' : isActive || isEarlyRec ? 'B3' : 'B1';
      return res;
    }

    if (m.id === 'seiya_crouch_lp') {
      res.poseId = isStartup && f.moveFrame < 2 ? 'B1' : isActive || isEarlyRec ? 'B2' : 'B1';
      return res;
    }

    if (m.id === 'seiya_air_lp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A2' : 'B8';
      if (res.poseId === 'A2') res.rotateRad = 0.14;
      return res;
    }

    if (m.id === 'seiya_air_hp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A3' : 'B8';
      if (res.poseId === 'A3') res.rotateRad = 0.16;
      return res;
    }

    if (
      m.id === 'seiya_air_lk' ||
      m.id === 'seiya_air_hk' ||
      m.vfxStyle === 'comet_dash'
    ) {
      if (isStartup) {
        res.poseId = m.vfxStyle === 'comet_dash' ? 'B4' : 'B6';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B7';
        if (m.vfxStyle === 'comet_dash') {
          res.afterimage = true;
          res.offsetX = 8;
        }
      } else {
        res.poseId = f.y < -10 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.buttons[0] === 'LP') {
      res.poseId = isStartup && f.moveFrame < 2 ? 'B0' : isActive || isEarlyRec ? 'A2' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HP') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B4' : 'B0';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A3';
        res.offsetX = 6;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }
    if (m.buttons[0] === 'LK') {
      res.poseId = isStartup ? 'A1' : isActive || isEarlyRec ? 'A4' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HK') {
      if (isStartup) {
        res.poseId = f.moveFrame < 5 ? 'B4' : 'A1';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A4';
        res.offsetX = 6;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }
  }

  // Idle transitions: landing brace -> coil -> breathing idle (A0 <-> B0)
  if (tr.landingTimer > 0) {
    res.poseId = tr.landingTimer > 2 ? 'B9' : 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (tr.standFromCrouchTimer > 0) {
    res.poseId = 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  // Subtle living idle cycle between classic guard (A0) and coiled guard (B0)
  res.poseId = Math.sin(f.breathePhase) < -0.58 ? 'B0' : 'A0';
  return res;
}

function resolveShiryuSpritePose(
  f: FighterRuntime,
  _pose: PoseAngles,
  globalFrame: number
): SeiyaSpritePose {
  const tr = updateVisualTransitions(f, globalFrame);
  const b = Math.sin(f.breathePhase);
  const res: SeiyaSpritePose = {
    poseId: 'A0',
    scaleX: 1 - b * 0.005,
    scaleY: 1 + b * 0.01,
    rotateRad: 0,
    offsetX: 0,
    offsetY: 0,
    guardBarrier: false,
    afterimage: false,
  };

  if (f.state === 'walk_f') {
    const cycle: ShiryuPoseId[] = ['A0', 'B0', 'A1', 'B4'];
    const beat = Math.floor(f.stateFrame / 7) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.24)) * 2.5;
    return res;
  }

  if (f.state === 'walk_b') {
    const cycle: ShiryuPoseId[] = ['B0', 'A1', 'A0', 'B0'];
    const beat = Math.floor(f.stateFrame / 8) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.22)) * 2;
    return res;
  }

  if (f.state === 'crouch') {
    res.poseId = f.stateFrame <= 2 ? 'B4' : 'B1';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'jump') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.stateFrame <= 2 && f.vy < 0) {
      res.poseId = 'B4';
    } else if (f.vy < 3.6) {
      res.poseId = 'B6';
      res.rotateRad = -0.03;
    } else {
      res.poseId = 'B8';
      res.rotateRad = 0.04;
    }
    return res;
  }

  if (f.state === 'blockstun' || (f.isBlocking && f.state !== 'attack')) {
    // Shiryu guards standing with his Dragon Shield (B5) or crouching (B1)
    res.poseId = f.isCrouching ? 'B1' : 'B5';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.state === 'blockstun' && f.stateFrame < 5 ? -3 : 0;
    res.guardBarrier = true;
    return res;
  }

  if (f.state === 'hitstun') {
    res.poseId = f.y < -16 ? 'B8' : 'A6';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.stateFrame < 8 ? Math.sin(f.stateFrame * 2.2) * 3.5 : 0;
    res.rotateRad = f.y < -16 ? -0.18 : -0.04;
    return res;
  }

  if (f.state === 'knockdown' || f.state === 'ko') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.y < -8) {
      res.poseId = 'B8';
      res.rotateRad = -0.58;
    } else {
      res.poseId = 'A6';
      res.rotateRad = -Math.PI * 0.47;
    }
    return res;
  }

  if (f.state === 'wakeup') {
    res.poseId = f.stateFrame < 6 ? 'B1' : 'B9';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'parry_success') {
    res.poseId = 'B5';
    res.scaleX = 1.03;
    res.scaleY = 1.03;
    res.guardBarrier = true;
    res.afterimage = true;
    return res;
  }

  if (f.state === 'victory') {
    res.poseId = f.stateFrame < 10 ? 'B5' : 'A7';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'attack' && f.activeMove) {
    const m = f.activeMove;
    const isStartup = f.moveFrame < m.startup;
    const isActive =
      f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
    const isEarlyRec =
      f.moveFrame >= m.startup + m.active &&
      f.moveFrame < m.startup + m.active + Math.ceil(m.recovery * 0.45);
    res.scaleX = 1;
    res.scaleY = 1;

    if (m.isParry || m.vfxStyle === 'dragon_shield') {
      res.poseId = 'B5';
      res.guardBarrier = true;
      return res;
    }

    if (m.vfxStyle === 'sho_ryu_ha' || m.motion === 'DP') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive) {
        res.poseId = 'A5';
        res.offsetX = 4;
        res.afterimage = true;
      } else {
        res.poseId = f.y < -12 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.vfxStyle === 'dragon_flight') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B7';
        res.offsetX = 8;
        res.afterimage = true;
      } else {
        res.poseId = f.y < -10 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.vfxStyle === 'shiryu_super') {
      if (f.moveFrame < 11) {
        res.poseId = 'A7';
      } else if (f.moveFrame < 17) {
        res.poseId = 'A5';
        res.afterimage = true;
      } else if (isActive) {
        res.poseId = Math.floor(f.moveFrame / 4) % 2 === 0 ? 'A3' : 'A5';
        res.offsetX = 10;
        res.afterimage = true;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }

    if (m.id === 'shiryu_crouch_hp') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A5';
        res.offsetX = 4;
      } else {
        res.poseId = 'B1';
      }
      return res;
    }

    if (m.id === 'shiryu_crouch_hk') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B1' : 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B3';
        res.offsetX = 6;
      } else {
        res.poseId = 'B1';
      }
      return res;
    }

    if (m.id === 'shiryu_crouch_lk') {
      res.poseId = isStartup ? 'B1' : isActive || isEarlyRec ? 'B3' : 'B1';
      return res;
    }

    if (m.id === 'shiryu_crouch_lp') {
      res.poseId =
        isStartup && f.moveFrame < 2 ? 'B1' : isActive || isEarlyRec ? 'B2' : 'B1';
      return res;
    }

    if (m.id === 'shiryu_air_lp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A2' : 'B8';
      if (res.poseId === 'A2') res.rotateRad = 0.14;
      return res;
    }

    if (m.id === 'shiryu_air_hp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A3' : 'B8';
      if (res.poseId === 'A3') res.rotateRad = 0.16;
      return res;
    }

    if (m.id === 'shiryu_air_lk' || m.id === 'shiryu_air_hk') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'B7' : 'B8';
      return res;
    }

    if (m.buttons[0] === 'LP') {
      res.poseId =
        isStartup && f.moveFrame < 2 ? 'B0' : isActive || isEarlyRec ? 'A2' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HP') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B4' : 'B0';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A3';
        res.offsetX = 6;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }
    if (m.buttons[0] === 'LK') {
      res.poseId = isStartup ? 'A1' : isActive || isEarlyRec ? 'A4' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HK') {
      if (isStartup) {
        res.poseId = f.moveFrame < 5 ? 'B4' : 'A1';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A4';
        res.offsetX = 6;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }
  }

  if (tr.landingTimer > 0) {
    res.poseId = tr.landingTimer > 2 ? 'B9' : 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (tr.standFromCrouchTimer > 0) {
    res.poseId = 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  res.poseId = Math.sin(f.breathePhase) < -0.58 ? 'B0' : 'A0';
  return res;
}

function resolveHyogaSpritePose(
  f: FighterRuntime,
  _pose: PoseAngles,
  globalFrame: number
): SeiyaSpritePose {
  const tr = updateVisualTransitions(f, globalFrame);
  const b = Math.sin(f.breathePhase);
  const res: SeiyaSpritePose = {
    poseId: 'A0',
    scaleX: 1 - b * 0.005,
    scaleY: 1 + b * 0.01,
    rotateRad: 0,
    offsetX: 0,
    offsetY: 0,
    guardBarrier: false,
    afterimage: false,
  };

  if (f.state === 'walk_f') {
    const cycle: SeiyaPoseId[] = ['A0', 'B0', 'A1', 'B4'];
    const beat = Math.floor(f.stateFrame / 7) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.24)) * 2.5;
    return res;
  }

  if (f.state === 'walk_b') {
    const cycle: SeiyaPoseId[] = ['B0', 'A1', 'A0', 'B0'];
    const beat = Math.floor(f.stateFrame / 8) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.22)) * 2;
    return res;
  }

  if (f.state === 'crouch') {
    res.poseId = f.stateFrame <= 2 ? 'B4' : 'B1';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'jump') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.stateFrame <= 2 && f.vy < 0) {
      res.poseId = 'B4';
    } else if (f.vy < 3.6) {
      res.poseId = 'B6';
      res.rotateRad = -0.03;
    } else {
      res.poseId = 'B8';
      res.rotateRad = 0.04;
    }
    return res;
  }

  if (f.state === 'blockstun' || (f.isBlocking && f.state !== 'attack')) {
    res.poseId = f.isCrouching ? 'B1' : 'B0';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.state === 'blockstun' && f.stateFrame < 5 ? -3 : 0;
    res.guardBarrier = true;
    return res;
  }

  if (f.state === 'hitstun') {
    res.poseId = f.y < -16 ? 'B8' : 'A6';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.stateFrame < 8 ? Math.sin(f.stateFrame * 2.2) * 3.5 : 0;
    res.rotateRad = f.y < -16 ? -0.18 : -0.04;
    return res;
  }

  if (f.state === 'knockdown' || f.state === 'ko') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.y < -8) {
      res.poseId = 'B8';
      res.rotateRad = -0.58;
    } else {
      res.poseId = 'A6';
      res.rotateRad = -Math.PI * 0.47;
    }
    return res;
  }

  if (f.state === 'wakeup') {
    res.poseId = f.stateFrame < 6 ? 'B1' : 'B9';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'victory') {
    res.poseId = f.stateFrame < 10 ? 'B5' : 'A7';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'attack' && f.activeMove) {
    const m = f.activeMove;
    const isStartup = f.moveFrame < m.startup;
    const isActive =
      f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
    const isEarlyRec =
      f.moveFrame >= m.startup + m.active &&
      f.moveFrame < m.startup + m.active + Math.ceil(m.recovery * 0.45);
    res.scaleX = 1;
    res.scaleY = 1;

    if (m.vfxStyle === 'aurora_execution') {
      // Iconic overhead clasped hands (B5) -> Absolute Zero torrent blast (A5)
      if (f.moveFrame < m.startup) {
        res.poseId = 'B5';
      } else if (isActive) {
        res.poseId = 'A5';
        res.offsetX = 10;
        res.afterimage = true;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }

    if (m.vfxStyle === 'diamond_dust') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A5';
        res.offsetX = 8;
        res.afterimage = isActive;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }

    if (m.vfxStyle === 'aurora_thunder' || m.motion === 'DP') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive) {
        res.poseId = f.moveFrame < m.startup + 6 ? 'B5' : 'A7';
        res.rotateRad = -0.14;
        res.offsetX = 6;
        res.afterimage = true;
      } else {
        res.poseId = f.y < -12 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.vfxStyle === 'kalitso_ring') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B7';
        res.offsetX = 8;
        res.afterimage = true;
      } else {
        res.poseId = f.y < -10 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.id === 'hyoga_crouch_hp') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B5';
        res.offsetX = 4;
      } else {
        res.poseId = 'B1';
      }
      return res;
    }

    if (m.id === 'hyoga_crouch_hk' || m.id === 'hyoga_crouch_lk') {
      res.poseId = isStartup ? 'B1' : isActive || isEarlyRec ? 'B3' : 'B1';
      if (res.poseId === 'B3' && m.id === 'hyoga_crouch_hk') res.offsetX = 6;
      return res;
    }

    if (m.id === 'hyoga_crouch_lp') {
      res.poseId =
        isStartup && f.moveFrame < 2 ? 'B1' : isActive || isEarlyRec ? 'B2' : 'B1';
      return res;
    }

    if (m.id === 'hyoga_air_lp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A2' : 'B8';
      if (res.poseId === 'A2') res.rotateRad = 0.14;
      return res;
    }

    if (m.id === 'hyoga_air_hp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A3' : 'B8';
      if (res.poseId === 'A3') res.rotateRad = 0.14;
      return res;
    }

    if (m.id === 'hyoga_air_lk' || m.id === 'hyoga_air_hk') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'B7' : 'B8';
      return res;
    }

    if (m.buttons[0] === 'LP') {
      res.poseId =
        isStartup && f.moveFrame < 2 ? 'B0' : isActive || isEarlyRec ? 'A2' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HP') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B4' : 'B0';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A3';
        res.offsetX = 6;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }
    if (m.buttons[0] === 'LK') {
      res.poseId = isStartup ? 'A1' : isActive || isEarlyRec ? 'A4' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HK') {
      if (isStartup) {
        res.poseId = f.moveFrame < 5 ? 'B4' : 'A1';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A4';
        res.offsetX = 6;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }
  }

  if (tr.landingTimer > 0) {
    res.poseId = tr.landingTimer > 2 ? 'B9' : 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (tr.standFromCrouchTimer > 0) {
    res.poseId = 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  res.poseId = Math.sin(f.breathePhase) < -0.58 ? 'B0' : 'A0';
  return res;
}

function resolveShunSpritePose(
  f: FighterRuntime,
  _pose: PoseAngles,
  globalFrame: number
): SeiyaSpritePose {
  const tr = updateVisualTransitions(f, globalFrame);
  const b = Math.sin(f.breathePhase);
  const res: SeiyaSpritePose = {
    poseId: 'A0',
    scaleX: 1 - b * 0.005,
    scaleY: 1 + b * 0.01,
    rotateRad: 0,
    offsetX: 0,
    offsetY: 0,
    guardBarrier: false,
    afterimage: false,
  };

  if (f.state === 'walk_f') {
    const cycle: SeiyaPoseId[] = ['A0', 'B0', 'A1', 'B4'];
    const beat = Math.floor(f.stateFrame / 7) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.24)) * 2.5;
    return res;
  }

  if (f.state === 'walk_b') {
    const cycle: SeiyaPoseId[] = ['B0', 'A1', 'A0', 'B0'];
    const beat = Math.floor(f.stateFrame / 8) % cycle.length;
    res.poseId = cycle[beat];
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetY = -Math.abs(Math.sin(f.stateFrame * 0.22)) * 2;
    return res;
  }

  if (f.state === 'crouch') {
    res.poseId = f.stateFrame <= 2 ? 'B4' : 'B1';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'jump') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.stateFrame <= 2 && f.vy < 0) {
      res.poseId = 'B4';
    } else if (f.vy < 3.6) {
      res.poseId = 'B6';
      res.rotateRad = -0.03;
    } else {
      res.poseId = 'B8';
      res.rotateRad = 0.04;
    }
    return res;
  }

  if (f.state === 'blockstun' || (f.isBlocking && f.state !== 'attack')) {
    res.poseId = f.isCrouching ? 'B1' : 'B0';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.state === 'blockstun' && f.stateFrame < 5 ? -3 : 0;
    res.guardBarrier = true;
    return res;
  }

  if (f.state === 'hitstun') {
    res.poseId = f.y < -16 ? 'B8' : 'A6';
    res.scaleX = 1;
    res.scaleY = 1;
    res.offsetX = f.stateFrame < 8 ? Math.sin(f.stateFrame * 2.2) * 3.5 : 0;
    res.rotateRad = f.y < -16 ? -0.18 : -0.04;
    return res;
  }

  if (f.state === 'knockdown' || f.state === 'ko') {
    res.scaleX = 1;
    res.scaleY = 1;
    if (f.y < -8) {
      res.poseId = 'B8';
      res.rotateRad = -0.58;
    } else {
      res.poseId = 'A6';
      res.rotateRad = -Math.PI * 0.47;
    }
    return res;
  }

  if (f.state === 'wakeup') {
    res.poseId = f.stateFrame < 6 ? 'B1' : 'B9';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'parry_success') {
    res.poseId = 'B5';
    res.scaleX = 1.03;
    res.scaleY = 1.03;
    res.guardBarrier = true;
    res.afterimage = true;
    return res;
  }

  if (f.state === 'victory') {
    res.poseId = f.stateFrame < 10 ? 'B5' : 'A7';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (f.state === 'attack' && f.activeMove) {
    const m = f.activeMove;
    const isStartup = f.moveFrame < m.startup;
    const isActive =
      f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
    const isEarlyRec =
      f.moveFrame >= m.startup + m.active &&
      f.moveFrame < m.startup + m.active + Math.ceil(m.recovery * 0.45);
    res.scaleX = 1;
    res.scaleY = 1;

    if (m.isParry || m.vfxStyle === 'rolling_defense') {
      res.poseId = 'B5';
      res.guardBarrier = true;
      res.afterimage = isActive;
      return res;
    }

    if (m.vfxStyle === 'nebula_chain') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A5';
        res.offsetX = 10;
        res.afterimage = isActive;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }

    if (m.vfxStyle === 'thunder_wave' || m.motion === 'DP') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive) {
        res.poseId = f.moveFrame < m.startup + 6 ? 'B5' : 'A5';
        res.rotateRad = -0.14;
        res.offsetX = 8;
        res.afterimage = true;
      } else {
        res.poseId = f.y < -12 ? 'B8' : 'B9';
      }
      return res;
    }

    if (m.vfxStyle === 'nebula_storm') {
      if (f.moveFrame < 11) {
        res.poseId = 'A7';
      } else if (f.moveFrame < 20) {
        res.poseId = 'B5';
        res.afterimage = true;
      } else if (isActive) {
        res.poseId = Math.floor(f.moveFrame / 4) % 2 === 0 ? 'B5' : 'A5';
        res.offsetX = 8;
        res.afterimage = true;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }

    if (m.id === 'shun_crouch_hp') {
      if (isStartup) {
        res.poseId = 'B4';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'B5';
        res.offsetX = 4;
      } else {
        res.poseId = 'B1';
      }
      return res;
    }

    if (m.id === 'shun_crouch_hk' || m.id === 'shun_crouch_lk') {
      res.poseId = isStartup ? 'B1' : isActive || isEarlyRec ? 'B3' : 'B1';
      if (res.poseId === 'B3' && m.id === 'shun_crouch_hk') res.offsetX = 6;
      return res;
    }

    if (m.id === 'shun_crouch_lp') {
      res.poseId =
        isStartup && f.moveFrame < 2 ? 'B1' : isActive || isEarlyRec ? 'B2' : 'B1';
      return res;
    }

    if (m.id === 'shun_air_lp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A2' : 'B8';
      if (res.poseId === 'A2') res.rotateRad = 0.14;
      return res;
    }

    if (m.id === 'shun_air_hp') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'A5' : 'B8';
      if (res.poseId === 'A5') res.rotateRad = 0.12;
      return res;
    }

    if (m.id === 'shun_air_lk' || m.id === 'shun_air_hk') {
      res.poseId = isStartup ? 'B6' : isActive || isEarlyRec ? 'B7' : 'B8';
      return res;
    }

    if (m.buttons[0] === 'LP') {
      res.poseId =
        isStartup && f.moveFrame < 2 ? 'B0' : isActive || isEarlyRec ? 'A2' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HP') {
      if (isStartup) {
        res.poseId = f.moveFrame < 4 ? 'B4' : 'B0';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A5';
        res.offsetX = 8;
      } else {
        res.poseId = 'B0';
      }
      return res;
    }
    if (m.buttons[0] === 'LK') {
      res.poseId = isStartup ? 'A1' : isActive || isEarlyRec ? 'A4' : 'B0';
      return res;
    }
    if (m.buttons[0] === 'HK') {
      if (isStartup) {
        res.poseId = f.moveFrame < 5 ? 'B4' : 'A1';
      } else if (isActive || isEarlyRec) {
        res.poseId = 'A4';
        res.offsetX = 6;
      } else {
        res.poseId = 'B9';
      }
      return res;
    }
  }

  if (tr.landingTimer > 0) {
    res.poseId = tr.landingTimer > 2 ? 'B9' : 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  if (tr.standFromCrouchTimer > 0) {
    res.poseId = 'B4';
    res.scaleX = 1;
    res.scaleY = 1;
    return res;
  }

  res.poseId = Math.sin(f.breathePhase) < -0.58 ? 'B0' : 'A0';
  return res;
}

function renderSeiyaSprite(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  pose: PoseAngles,
  theme: CelTheme,
  frame: Omit<SeiyaSpriteFrame, 'id'>,
  sp: SeiyaSpritePose & { hasNativeKnockdown?: boolean },
  sx: number,
  sy: number,
  globalFrame: number,
  isCustomDedicatedSheet = false
): void {
  if (!frame?.canvas || frame.canvas.width === 0 || frame.canvas.height === 0) {
    return;
  }
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(f.facing, 1);

  if (f.invulnFrames > 0 && globalFrame % 4 < 2 && f.state !== 'attack') {
    ctx.globalAlpha = 0.72;
  }

  const drawW = frame.width * frame.scale;
  const drawH = frame.height * frame.scale;
  const anchorDrawX = frame.anchorX * frame.scale;
  const anchorDrawY = frame.anchorY * frame.scale;
  const expanded = getExpandedRosterEntry(f.expandedId);
  const isSeiya = !expanded && f.config.id === 'seiya';
  const isShiryu = !expanded && f.config.id === 'shiryu';
  const isHyoga = !expanded && f.config.id === 'hyoga';
  const isShun = !expanded && f.config.id === 'shun';
  const cloth = isSeiya ? getSeiyaClothConfig(f.clothId) : null;
  const shiryuCloth = isShiryu ? getShiryuClothConfig(f.clothId) : null;
  const hyogaCloth = isHyoga ? getHyogaClothConfig(f.clothId) : null;
  const shunCloth = isShun ? getShunClothConfig(f.clothId) : null;
  const activeClothCfg = cloth ?? shiryuCloth ?? hyogaCloth ?? shunCloth;
  const barrierCore = expanded
    ? expanded.cosmoCore
    : activeClothCfg
    ? activeClothCfg.cosmoCore
    : theme.cosmoCore;
  const barrierGlow = expanded
    ? expanded.cosmoGlow
    : activeClothCfg
    ? activeClothCfg.cosmoGlow
    : theme.cosmoGlow;

  const showDynamicAfterimage =
    pose.knockdownAngle === 0 &&
    (sp.afterimage ||
      Math.abs(f.vx) >= 7.2 ||
      Boolean(f.activeMove?.dashDistance) ||
      (f.y < 0 && f.vy < -3.5));
  if (showDynamicAfterimage) {
    const ghostCount = sp.afterimage || Math.abs(f.vx) >= 7.2 ? 3 : 2;
    const stepX = f.vx !== 0 ? -Math.sign(f.vx) * f.facing * Math.min(24, Math.max(12, Math.abs(f.vx) * 2.2)) : -18;
    const stepY = f.y < 0 && f.vy < -3.5 ? Math.min(18, Math.abs(f.vy) * 1.4) : 0;
    for (let g = ghostCount; g >= 1; g--) {
      ctx.save();
      ctx.globalAlpha = g === 1 ? 0.28 : g === 2 ? 0.16 : 0.09;
      ctx.translate(sp.offsetX + g * stepX, sp.offsetY + g * stepY);
      ctx.rotate(sp.rotateRad);
      ctx.scale(sp.scaleX, sp.scaleY);
      try {
        ctx.drawImage(frame.canvas, -anchorDrawX, -anchorDrawY, drawW, drawH);
      } catch {
        // Skip frame if canvas surface was reclaimed
      }
      ctx.restore();
    }
  }

  ctx.save();
  if (pose.knockdownAngle !== 0 && !sp.hasNativeKnockdown) {
    ctx.translate(0, -24);
    ctx.rotate(sp.rotateRad);
    try {
      ctx.drawImage(
        frame.canvas,
        -anchorDrawX,
        -anchorDrawY * 0.56,
        drawW,
        drawH
      );
    } catch {
      // Skip frame if canvas surface was reclaimed
    }
  } else {
    ctx.translate(sp.offsetX, sp.offsetY);
    ctx.rotate(sp.rotateRad);
    ctx.scale(sp.scaleX, sp.scaleY);

    // Modular Procedural Overlays for Expanded Story Mode Saints & Gods (skipped for dedicated custom sheets with painted wings)
    if (!isCustomDedicatedSheet && expanded && expanded.overlay !== 'none') {
      if (
        expanded.overlay === 'cape' ||
        expanded.overlay === 'wings_gold' ||
        expanded.overlay === 'wings_divine' ||
        expanded.overlay === 'wings_olympus'
      ) {
        drawSeiyaBackOverlay(
          ctx,
          f,
          {
            ...getSeiyaClothConfig('v1'),
            id: 'divine',
            cosmoCore: expanded.cosmoCore,
            cosmoGlow: expanded.cosmoGlow,
            overlay: expanded.overlay,
          },
          anchorDrawY,
          globalFrame
        );
      } else {
        drawShiryuBackOverlay(
          ctx,
          f,
          {
            ...getShiryuClothConfig('v1'),
            id: 'divine',
            cosmoCore: expanded.cosmoCore,
            cosmoGlow: expanded.cosmoGlow,
            shieldRim: expanded.palette.trim,
            overlay: expanded.overlay,
          },
          anchorDrawY,
          globalFrame
        );
      }
    }

    // Modular Procedural Overlays behind Seiya's back (Wings / Odin Cape) — never layered onto custom sheets
    if (!isCustomDedicatedSheet && cloth && cloth.overlay !== 'none') {
      drawSeiyaBackOverlay(ctx, f, cloth, anchorDrawY, globalFrame);
    }

    // Modular Procedural Overlays behind Shiryu's back (Dragon Wings / Libra Shields)
    if (!isCustomDedicatedSheet && shiryuCloth) {
      drawShiryuBackOverlay(ctx, f, shiryuCloth, anchorDrawY, globalFrame);
    }

    // Modular Procedural Overlays behind Hyoga's back (Frosted Celestial Wings / Frost Crest)
    if (!isCustomDedicatedSheet && hyogaCloth && hyogaCloth.overlay !== 'none') {
      drawHyogaBackOverlay(ctx, f, hyogaCloth, anchorDrawY, globalFrame);
    }

    // Modular Procedural Overlays behind Shun's back (Divine Rose-Gold Wings / Nebula Halo)
    if (!isCustomDedicatedSheet && shunCloth && shunCloth.overlay !== 'none') {
      drawShunBackOverlay(ctx, f, shunCloth, anchorDrawY, globalFrame);
    }

    try {
      ctx.drawImage(frame.canvas, -anchorDrawX, -anchorDrawY, drawW, drawH);
    } catch {
      // Skip frame if canvas surface was reclaimed
    }

    // Front Libra shoulder targe / glowing shield crest for Shiryu
    if (!isCustomDedicatedSheet && shiryuCloth) {
      drawShiryuFrontAttachment(ctx, f, shiryuCloth, anchorDrawY, sp, globalFrame);
    }
  }
  ctx.restore();

  if (sp.guardBarrier) {
    if (!isCustomDedicatedSheet && shiryuCloth) {
      drawShiryuShieldBarrier(ctx, f, shiryuCloth, globalFrame);
    } else if (!isCustomDedicatedSheet && isShun) {
      ctx.save();
      ctx.scale(FIGHTER_SCALE, FIGHTER_SCALE);
      const intensity =
        f.state === 'parry_success' || f.activeMove?.vfxStyle === 'rolling_defense'
          ? 1.2
          : 0.78;
      drawRollingDefenseBarrier(ctx, f.isCrouching, theme, globalFrame, intensity);
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const guardH = f.isCrouching ? 135 : 195;
      const guardY = f.isCrouching ? -88 : -148;
      const gGrad = ctx.createRadialGradient(54, guardY, 6, 54, guardY, 82);
      gGrad.addColorStop(0, hexAlpha(barrierCore, 0.55));
      gGrad.addColorStop(0.55, hexAlpha(barrierGlow, 0.28));
      gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.ellipse(54, guardY, 36, guardH * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hexAlpha(barrierCore, 0.88);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(54, guardY, 24, guardH * 0.46, 0, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (f.state === 'attack' && f.activeMove) {
    ctx.save();
    ctx.scale(FIGHTER_SCALE, FIGHTER_SCALE);
    drawMoveBodyVFX(ctx, f, pose, theme, globalFrame);
    ctx.restore();
  }

  if (f.freezeFrames > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const prismPulse = 0.8 + 0.2 * Math.sin(globalFrame * 0.4);
    const iceGrad = ctx.createLinearGradient(-72, -280, 72, 0);
    iceGrad.addColorStop(0, `rgba(224, 242, 254, ${0.42 * prismPulse})`);
    iceGrad.addColorStop(0.5, `rgba(103, 232, 249, ${0.28 * prismPulse})`);
    iceGrad.addColorStop(1, `rgba(56, 189, 248, ${0.45 * prismPulse})`);
    ctx.fillStyle = iceGrad;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -296);
    ctx.lineTo(66, -210);
    ctx.lineTo(74, -40);
    ctx.lineTo(38, 0);
    ctx.lineTo(-42, 0);
    ctx.lineTo(-74, -52);
    ctx.lineTo(-64, -214);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner ice fracture lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-48, -205);
    ctx.lineTo(18, -138);
    ctx.lineTo(-22, -72);
    ctx.moveTo(46, -180);
    ctx.lineTo(-8, -110);
    ctx.stroke();
    ctx.restore();
  }

  if (f.flashFrames > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fGrad = ctx.createRadialGradient(0, -148, 12, 0, -148, 130);
    fGrad.addColorStop(0, hexAlpha(f.flashColor, 0.55));
    fGrad.addColorStop(0.55, hexAlpha(f.flashColor, 0.22));
    fGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.ellipse(0, -148, 86, 145, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function computeOverlayDynamics(f: FighterRuntime, globalFrame: number) {
  const tr = transitionTrackers.get(f);
  const landingFactor =
    tr && tr.landingTimer > 0 ? Math.sin((tr.landingTimer / 7) * Math.PI) : 0;
  const speedRatio = Math.min(1.6, Math.abs(f.vx) / 6);
  const airborneBoost = f.y < -8 ? 0.35 : 0;
  const attackBoost = f.state === 'attack' ? 0.28 : 0;
  const cosmoBoost = f.cosmo >= 100 || f.state === 'victory' ? 0.26 : 0;
  const dashPull = Math.max(-0.22, Math.min(0.28, f.vx * f.facing * 0.022));
  const vyTilt = Math.max(-0.24, Math.min(0.26, -f.vy * 0.018));
  const flutter =
    Math.sin(globalFrame * (0.12 + airborneBoost * 0.14 + speedRatio * 0.04)) *
    (0.08 +
      airborneBoost * 0.12 +
      attackBoost * 0.08 +
      speedRatio * 0.04 +
      landingFactor * 0.09);
  const spread =
    1 +
    airborneBoost * 0.22 +
    attackBoost * 0.15 +
    cosmoBoost * 0.18 +
    landingFactor * 0.12;
  return {
    speedRatio,
    airborneBoost,
    attackBoost,
    cosmoBoost,
    dashPull,
    vyTilt,
    flutter,
    spread,
    landingFactor,
  };
}

function drawSeiyaBackOverlay(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cloth: SeiyaClothConfig,
  anchorDrawY: number,
  globalFrame: number
): void {
  const shoulderY = -anchorDrawY * (f.isCrouching ? 0.66 : 0.72);
  const shoulderX = -10;
  const dyn = computeOverlayDynamics(f, globalFrame);

  if (cloth.overlay === 'cape') {
    // Flowing Odin Robe Blue-Velvet Back Cape with wind, jump, dash & landing physics
    const flutter =
      Math.sin(globalFrame * (0.14 + dyn.speedRatio * 0.05) + f.x * 0.02) *
      (14 + dyn.speedRatio * 5 + dyn.landingFactor * 10);
    const tailPull =
      -34 -
      dyn.speedRatio * 50 -
      (f.vx * f.facing > 0 ? 24 : -10) -
      dyn.landingFactor * 18 +
      flutter * 0.52;
    const liftY =
      Math.max(-42, Math.min(22, -f.vy * 2.1)) - dyn.landingFactor * 24;
    const hemY = Math.min(
      -10,
      shoulderY + 195 - dyn.airborneBoost * 45 + liftY
    );

    ctx.save();
    // Outer cape shadow fold
    const capeGrad = ctx.createLinearGradient(
      shoulderX,
      shoulderY,
      shoulderX + tailPull - 45,
      hemY
    );
    capeGrad.addColorStop(0, '#1e3a8a');
    capeGrad.addColorStop(0.55, '#172554');
    capeGrad.addColorStop(1, '#0c1638');

    ctx.fillStyle = capeGrad;
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(shoulderX + 12, shoulderY - 4);
    ctx.bezierCurveTo(
      shoulderX - 24 + tailPull * 0.35,
      shoulderY + 54,
      shoulderX + tailPull - 30,
      hemY - 54,
      shoulderX + tailPull - 58,
      hemY
    );
    ctx.quadraticCurveTo(
      shoulderX + tailPull * 0.45,
      hemY + 10 + flutter * 0.35,
      shoulderX + 16,
      hemY - 16
    );
    ctx.bezierCurveTo(
      shoulderX + 10,
      shoulderY + 70,
      shoulderX + 16,
      shoulderY + 25,
      shoulderX + 12,
      shoulderY - 4
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cobalt highlight fold
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.moveTo(shoulderX + 4, shoulderY + 4);
    ctx.quadraticCurveTo(
      shoulderX + tailPull * 0.42,
      shoulderY + 95,
      shoulderX + tailPull - 26,
      hemY - 8
    );
    ctx.quadraticCurveTo(
      shoulderX + tailPull * 0.25,
      shoulderY + 80,
      shoulderX - 4,
      shoulderY + 18
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  // Sweeping Wings (Sagittarius Gold / Divine Platinum / Olympus Lightning)
  const flap = dyn.flutter;
  const spread = dyn.spread;
  const velocityAngle = dyn.vyTilt * 0.55 - dyn.dashPull * 0.65 - dyn.landingFactor * 0.14;

  const isGold = cloth.overlay === 'wings_gold';
  const isDivine = cloth.overlay === 'wings_divine';
  const isOlympus = cloth.overlay === 'wings_olympus';

  const drawSingleWing = (side: 'back' | 'front') => {
    ctx.save();
    const ox = side === 'back' ? shoulderX + 12 : shoulderX - 4;
    const oy = shoulderY + (side === 'back' ? 2 : 6) + dyn.landingFactor * 4;
    ctx.translate(ox, oy);

    if (side === 'back') {
      ctx.scale(0.84 * spread, 0.88 * spread);
      ctx.rotate(-0.22 + flap * 0.8 + velocityAngle * 0.8);
      ctx.globalAlpha = 0.86;
    } else {
      ctx.scale(spread, spread);
      ctx.rotate(-0.08 - flap + velocityAngle);
    }

    // Soft additive wing aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wGlow = ctx.createRadialGradient(-74, -36, 10, -74, -36, 125);
    wGlow.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.32));
    wGlow.addColorStop(0.55, hexAlpha(cloth.cosmoGlow, 0.18));
    wGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wGlow;
    ctx.beginPath();
    ctx.ellipse(-74, -30, 118, 72, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const plumeCount = isGold ? 6 : 7;
    for (let i = 0; i < plumeCount; i++) {
      const t = i / (plumeCount - 1);
      const ang = -0.78 + t * 1.15;
      const len = (146 - t * 48) * (isDivine ? 1.1 : 1);
      const thick = 22 - t * 6;

      ctx.save();
      ctx.rotate(ang);

      const grad = ctx.createLinearGradient(0, 0, -len, 0);
      if (isGold) {
        grad.addColorStop(0, '#E67E22');
        grad.addColorStop(0.45, '#F1C40F');
        grad.addColorStop(1, '#FEE180');
        ctx.strokeStyle = '#78350f';
      } else if (isDivine) {
        grad.addColorStop(0, '#cbd5e1');
        grad.addColorStop(0.55, '#f8fafc');
        grad.addColorStop(1, '#fef9c3');
        ctx.strokeStyle = '#64748b';
      } else {
        grad.addColorStop(0, '#4f46e5');
        grad.addColorStop(0.45, '#e0e7ff');
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = '#312e81';
      }

      ctx.fillStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -thick * 0.45);
      ctx.quadraticCurveTo(-len * 0.52, -thick * 0.85, -len, -thick * 0.1);
      ctx.quadraticCurveTo(-len * 0.55, thick * 0.72, 0, thick * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Feather vane spine highlight
      ctx.strokeStyle = isOlympus
        ? '#facc15'
        : isDivine
        ? '#fde68a'
        : '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-len * 0.84, -1);
      ctx.stroke();

      ctx.restore();
    }

    // Olympus electric-gold lightning arc across the wing
    if (isOlympus) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      const j = (globalFrame % 6) * 2;
      ctx.lineTo(-52, -38 + j);
      ctx.lineTo(-82, -24 - j * 0.5);
      ctx.lineTo(-126, -54 + j * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  drawSingleWing('back');
  drawSingleWing('front');
}

function drawShiryuBackOverlay(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cloth: ShiryuClothConfig,
  anchorDrawY: number,
  globalFrame: number
): void {
  const shoulderY = -anchorDrawY * (f.isCrouching ? 0.64 : 0.72);
  const shoulderX = -12;
  const dyn = computeOverlayDynamics(f, globalFrame);
  const attackBoost = dyn.attackBoost;
  const cosmoBoost = dyn.cosmoBoost;

  // Libra Gold Cloth: Iconic Twin Golden Libra Shields + Golden Spear/Halberd Halo behind back
  if (cloth.overlay === 'libra_shields') {
    const hover = Math.sin(globalFrame * 0.08) * 3.5 + dyn.vyTilt * 10 + dyn.landingFactor * 5;
    ctx.save();
    // Subtle golden Libra weapon halo spokes behind shoulders
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexAlpha('#fde047', 0.36 + cosmoBoost * 0.4);
    ctx.lineWidth = 2.2;
    for (let s = -2; s <= 2; s++) {
      if (s === 0) continue;
      const ang = -Math.PI * 0.5 + s * 0.38 - dyn.dashPull * 0.35;
      ctx.beginPath();
      ctx.moveTo(shoulderX + 6, shoulderY + 4);
      ctx.lineTo(
        shoulderX + 6 + Math.cos(ang) * 96,
        shoulderY + 4 + Math.sin(ang) * 96
      );
      ctx.stroke();
    }
    ctx.restore();

    // Rear Libra Golden Round Shield mounted over back shoulder
    drawLibraGoldenDiscShield(
      ctx,
      shoulderX - 24 - dyn.dashPull * 18,
      shoulderY - 12 + hover * 0.6,
      31,
      -0.25 - dyn.dashPull * 0.4,
      cloth
    );
    ctx.restore();
    return;
  }

  // Standard / V2 / V3: Dynamic emerald dragon-crest energy fins when surging or attacking
  if (cloth.overlay === 'shield_v1' || cloth.overlay === 'shield_jade') {
    if (f.cosmo < 65 && f.state !== 'attack' && f.state !== 'victory') return;
    const surge = Math.min(1, 0.35 + attackBoost + cosmoBoost);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const ang = -0.7 + i * 0.38 + Math.sin(globalFrame * 0.14 + i) * 0.06 + dyn.vyTilt * 0.4;
      const len = 58 - i * 10;
      ctx.save();
      ctx.translate(shoulderX, shoulderY + i * 10);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(0, 0, -len, 0);
      grad.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.45 * surge));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.quadraticCurveTo(-len * 0.6, -11, -len, 0);
      ctx.quadraticCurveTo(-len * 0.6, 8, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Dragon Wings (Divine Celestial Jade / Soul of Gold / Hades Surplice Spectral)
  const isDivine = cloth.overlay === 'wings_dragon_divine';
  const isGod = cloth.overlay === 'wings_dragon_god';
  const isSurplice = cloth.overlay === 'wings_dragon_surplice';

  const flap = dyn.flutter;
  const spread = dyn.spread;
  const velocityAngle = dyn.vyTilt * 0.55 - dyn.dashPull * 0.65 - dyn.landingFactor * 0.14;

  const drawDragonWing = (side: 'back' | 'front') => {
    ctx.save();
    const ox = side === 'back' ? shoulderX + 14 : shoulderX - 4;
    const oy = shoulderY + (side === 'back' ? 0 : 8) + dyn.landingFactor * 4;
    ctx.translate(ox, oy);

    if (side === 'back') {
      ctx.scale(0.84 * spread, 0.86 * spread);
      ctx.rotate(-0.24 + flap * 0.85 + velocityAngle * 0.8);
      ctx.globalAlpha = 0.86;
    } else {
      ctx.scale(spread, spread);
      ctx.rotate(-0.08 - flap + velocityAngle);
    }

    // Dragon wing energy aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wGlow = ctx.createRadialGradient(-78, -32, 10, -78, -32, 132);
    wGlow.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.34));
    wGlow.addColorStop(0.55, hexAlpha(cloth.cosmoGlow, 0.18));
    wGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wGlow;
    ctx.beginPath();
    ctx.ellipse(-78, -28, 126, 76, -0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sculpted draconic wing web + armored finger spines
    const spineAngles = isSurplice
      ? [-0.88, -0.45, -0.05, 0.34, 0.72]
      : [-0.82, -0.44, -0.08, 0.28, 0.64];
    const spineLengths = [148, 142, 126, 104, 82];

    const tipPoints: Array<{ x: number; y: number }> = spineAngles.map((ang, i) => ({
      x: -Math.cos(ang) * spineLengths[i],
      y: Math.sin(ang) * spineLengths[i] - 26,
    }));

    // Translucent scalloped wing membrane between dragon spines
    const memGrad = ctx.createLinearGradient(0, -10, -140, 30);
    if (isGod) {
      memGrad.addColorStop(0, 'rgba(202, 138, 4, 0.88)');
      memGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.82)');
      memGrad.addColorStop(1, 'rgba(52, 211, 153, 0.62)');
    } else if (isDivine) {
      memGrad.addColorStop(0, 'rgba(16, 185, 129, 0.88)');
      memGrad.addColorStop(0.55, 'rgba(167, 243, 208, 0.86)');
      memGrad.addColorStop(1, 'rgba(240, 253, 244, 0.82)');
    } else {
      memGrad.addColorStop(0, 'rgba(15, 10, 30, 0.94)');
      memGrad.addColorStop(0.55, 'rgba(76, 29, 149, 0.88)');
      memGrad.addColorStop(1, 'rgba(147, 51, 234, 0.72)');
    }

    ctx.fillStyle = memGrad;
    ctx.strokeStyle = isGod ? '#78350f' : isDivine ? '#065f46' : '#1e1b4b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(tipPoints[0].x * 0.5, tipPoints[0].y - 18, tipPoints[0].x, tipPoints[0].y);
    for (let i = 0; i < tipPoints.length - 1; i++) {
      const a = tipPoints[i];
      const b = tipPoints[i + 1];
      const cx = (a.x + b.x) * 0.42;
      const cy = (a.y + b.y) * 0.5 + 8;
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
    }
    ctx.quadraticCurveTo(-24, 34, 0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored Dragon Wing Spines & Clawed Wing Joint
    for (let i = 0; i < tipPoints.length; i++) {
      const tp = tipPoints[i];
      ctx.strokeStyle = isGod
        ? '#fef08a'
        : isDivine
        ? '#fde68a'
        : '#c084fc';
      ctx.lineWidth = i === 0 ? 4.2 : 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -2 + i * 2.5);
      ctx.quadraticCurveTo(tp.x * 0.5, tp.y * 0.58 - 4, tp.x, tp.y);
      ctx.stroke();
    }

    // Dragon Wing Crest Horn / Gem at Wing Elbow
    ctx.fillStyle = isGod ? '#34d399' : isDivine ? '#fbbf24' : '#a855f7';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-18, -16, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  drawDragonWing('back');
  drawDragonWing('front');
}

function drawHyogaBackOverlay(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cloth: HyogaClothConfig,
  anchorDrawY: number,
  globalFrame: number
): void {
  const shoulderY = -anchorDrawY * (f.isCrouching ? 0.65 : 0.72);
  const shoulderX = -10;
  const dyn = computeOverlayDynamics(f, globalFrame);
  const attackBoost = dyn.attackBoost;
  const cosmoBoost = dyn.cosmoBoost;

  if (cloth.overlay === 'frost_crest') {
    if (f.cosmo < 55 && f.state !== 'attack' && f.state !== 'victory') return;
    const surge = Math.min(1, 0.38 + attackBoost + cosmoBoost);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const ang = -0.82 + i * 0.42 + Math.sin(globalFrame * 0.14 + i) * 0.06 + dyn.vyTilt * 0.38;
      const len = 64 - i * 8;
      ctx.save();
      ctx.translate(shoulderX, shoulderY + i * 8);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(0, 0, -len, 0);
      grad.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.48 * surge));
      grad.addColorStop(0.55, hexAlpha(cloth.cosmoGlow, 0.32 * surge));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-len * 0.65, -10);
      ctx.lineTo(-len, 0);
      ctx.lineTo(-len * 0.65, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Cygnus Divine (Frosted Celestial Swan Wings) / Olympus (Arctic Lightning Swan Wings)
  const isDivine = cloth.overlay === 'wings_hyoga_divine';
  const isOlympus = cloth.overlay === 'wings_hyoga_olympus';
  if (!isDivine && !isOlympus) return;

  const flap = dyn.flutter;
  const spread = dyn.spread;
  const velocityAngle = dyn.vyTilt * 0.55 - dyn.dashPull * 0.65 - dyn.landingFactor * 0.14;

  const drawCygnusWing = (side: 'back' | 'front') => {
    ctx.save();
    const ox = side === 'back' ? shoulderX + 12 : shoulderX - 4;
    const oy = shoulderY + (side === 'back' ? 2 : 7) + dyn.landingFactor * 4;
    ctx.translate(ox, oy);

    if (side === 'back') {
      ctx.scale(0.84 * spread, 0.88 * spread);
      ctx.rotate(-0.22 + flap * 0.85 + velocityAngle * 0.8);
      ctx.globalAlpha = 0.86;
    } else {
      ctx.scale(spread, spread);
      ctx.rotate(-0.08 - flap + velocityAngle);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wGlow = ctx.createRadialGradient(-76, -34, 10, -76, -34, 128);
    wGlow.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.34));
    wGlow.addColorStop(0.55, hexAlpha(cloth.cosmoGlow, 0.2));
    wGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wGlow;
    ctx.beginPath();
    ctx.ellipse(-76, -30, 120, 74, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const plumeCount = 7;
    for (let i = 0; i < plumeCount; i++) {
      const t = i / (plumeCount - 1);
      const ang = -0.82 + t * 1.18;
      const len = (152 - t * 48) * (isDivine ? 1.08 : 1.02);
      const thick = 21 - t * 5.5;

      ctx.save();
      ctx.rotate(ang);

      const grad = ctx.createLinearGradient(0, 0, -len, 0);
      if (isDivine) {
        grad.addColorStop(0, '#7dd3fc');
        grad.addColorStop(0.45, '#e0f2fe');
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = '#0284c7';
      } else {
        grad.addColorStop(0, '#2563eb');
        grad.addColorStop(0.48, '#bae6fd');
        grad.addColorStop(1, '#ffffff');
        ctx.strokeStyle = '#1d4ed8';
      }

      ctx.fillStyle = grad;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -thick * 0.42);
      ctx.quadraticCurveTo(-len * 0.56, -thick * 0.84, -len, 0);
      ctx.quadraticCurveTo(-len * 0.52, thick * 0.7, 0, thick * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isDivine ? '#fef08a' : '#22d3ee';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-len * 0.84, -1);
      ctx.stroke();

      ctx.restore();
    }

    if (isOlympus) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      const j = (globalFrame % 6) * 2.2;
      ctx.lineTo(-54, -40 + j);
      ctx.lineTo(-86, -24 - j * 0.5);
      ctx.lineTo(-132, -56 + j * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  drawCygnusWing('back');
  drawCygnusWing('front');
}

function drawShunBackOverlay(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cloth: ShunClothConfig,
  anchorDrawY: number,
  globalFrame: number
): void {
  const shoulderY = -anchorDrawY * (f.isCrouching ? 0.65 : 0.72);
  const shoulderX = -10;
  const dyn = computeOverlayDynamics(f, globalFrame);
  const attackBoost = dyn.attackBoost;
  const cosmoBoost = dyn.cosmoBoost;

  if (cloth.overlay === 'nebula_halo') {
    if (f.cosmo < 55 && f.state !== 'attack' && f.state !== 'victory') return;
    const surge = Math.min(1, 0.4 + attackBoost + cosmoBoost);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(-dyn.dashPull * 12, shoulderY + 12 + dyn.vyTilt * 10);
    const spin = globalFrame * 0.08;
    ctx.strokeStyle = hexAlpha(cloth.cosmoGlow, 0.52 * surge);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 56, spin, spin + Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = hexAlpha(cloth.cosmoCore, 0.62 * surge);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 44, -spin * 1.2, -spin * 1.2 + Math.PI * 1.2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Andromeda Divine (Glowing Rose-Gold Celestial Wings) / Olympus (Amethyst Starlight Wings)
  const isDivine = cloth.overlay === 'wings_shun_divine';
  const isOlympus = cloth.overlay === 'wings_shun_olympus';
  if (!isDivine && !isOlympus) return;

  const flap = dyn.flutter;
  const spread = dyn.spread;
  const velocityAngle = dyn.vyTilt * 0.55 - dyn.dashPull * 0.65 - dyn.landingFactor * 0.14;

  const drawAndromedaWing = (side: 'back' | 'front') => {
    ctx.save();
    const ox = side === 'back' ? shoulderX + 12 : shoulderX - 4;
    const oy = shoulderY + (side === 'back' ? 2 : 7) + dyn.landingFactor * 4;
    ctx.translate(ox, oy);

    if (side === 'back') {
      ctx.scale(0.84 * spread, 0.88 * spread);
      ctx.rotate(-0.22 + flap * 0.85 + velocityAngle * 0.8);
      ctx.globalAlpha = 0.86;
    } else {
      ctx.scale(spread, spread);
      ctx.rotate(-0.08 - flap + velocityAngle);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wGlow = ctx.createRadialGradient(-74, -34, 10, -74, -34, 126);
    wGlow.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.34));
    wGlow.addColorStop(0.55, hexAlpha(cloth.cosmoGlow, 0.22));
    wGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wGlow;
    ctx.beginPath();
    ctx.ellipse(-74, -30, 118, 72, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const plumeCount = 7;
    for (let i = 0; i < plumeCount; i++) {
      const t = i / (plumeCount - 1);
      const ang = -0.8 + t * 1.15;
      const len = (148 - t * 46) * (isDivine ? 1.08 : 1.04);
      const thick = 21 - t * 5.5;

      ctx.save();
      ctx.rotate(ang);

      const grad = ctx.createLinearGradient(0, 0, -len, 0);
      if (isDivine) {
        grad.addColorStop(0, '#c026d3');
        grad.addColorStop(0.45, '#fbcfe8');
        grad.addColorStop(1, '#fffbeb');
        ctx.strokeStyle = '#86198f';
      } else {
        grad.addColorStop(0, '#6b21a8');
        grad.addColorStop(0.48, '#f0abfc');
        grad.addColorStop(1, '#fef9c3');
        ctx.strokeStyle = '#4c1d95';
      }

      ctx.fillStyle = grad;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -thick * 0.44);
      ctx.quadraticCurveTo(-len * 0.54, -thick * 0.85, -len, -thick * 0.08);
      ctx.quadraticCurveTo(-len * 0.54, thick * 0.72, 0, thick * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isDivine ? '#fde68a' : '#fef08a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-len * 0.84, -1);
      ctx.stroke();

      ctx.restore();
    }

    if (isOlympus) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      const j = (globalFrame % 6) * 2;
      ctx.lineTo(-52, -36 + j);
      ctx.lineTo(-84, -22 - j * 0.5);
      ctx.lineTo(-128, -52 + j * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  drawAndromedaWing('back');
  drawAndromedaWing('front');
}

function drawLibraGoldenDiscShield(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  tilt: number,
  cloth: ShiryuClothConfig
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 2, 0, 0, radius);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.55, '#facc15');
  grad.addColorStop(1, '#92400e');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.72, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner embossed gold ring & emerald center jewel
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.48, radius * 0.68, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = cloth.cosmoGlow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawShiryuFrontAttachment(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cloth: ShiryuClothConfig,
  anchorDrawY: number,
  sp: SeiyaSpritePose,
  globalFrame: number
): void {
  const shoulderY = -anchorDrawY * (f.isCrouching ? 0.64 : 0.72);

  // Libra Gold Cloth: Second Golden Libra Shield mounted on the front shoulder / hip targe
  if (cloth.overlay === 'libra_shields') {
    drawLibraGoldenDiscShield(ctx, 18, shoulderY + 12, 20, 0.2, cloth);
  }

  // Subtle glowing Dragon Shield rim halo on high-Cosmo / special moves / parry
  const showCrest =
    sp.guardBarrier ||
    f.cosmo >= 100 ||
    (f.state === 'attack' &&
      (f.activeMove?.category === 'special' || f.activeMove?.category === 'super'));
  if (!showCrest) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.85 + 0.15 * Math.sin(globalFrame * 0.3);
  const shieldX = 36;
  const shieldY = f.isCrouching ? -88 : -148;
  const halo = ctx.createRadialGradient(shieldX, shieldY, 4, shieldX, shieldY, 34 * pulse);
  halo.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.38));
  halo.addColorStop(0.6, hexAlpha(cloth.shieldRim, 0.22));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(shieldX, shieldY, 34 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShiryuShieldBarrier(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  cloth: ShiryuClothConfig,
  globalFrame: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const guardH = f.isCrouching ? 140 : 204;
  const guardY = f.isCrouching ? -88 : -148;
  const pulse = 0.92 + 0.08 * Math.sin(globalFrame * 0.4);
  const cx = 56;

  // Radial emerald / gold / amethyst Aegis bloom
  const gGrad = ctx.createRadialGradient(cx, guardY, 8, cx, guardY, 92);
  gGrad.addColorStop(0, hexAlpha(cloth.cosmoCore, 0.62));
  gGrad.addColorStop(0.55, hexAlpha(cloth.cosmoGlow, 0.34));
  gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gGrad;
  ctx.beginPath();
  ctx.ellipse(cx, guardY, 42 * pulse, guardH * 0.56 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer sculpted Dragon Shield Energy Arc
  ctx.strokeStyle = hexAlpha(cloth.shieldRim, 0.92);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(cx, guardY, 28, guardH * 0.48, 0, -Math.PI * 0.48, Math.PI * 0.48);
  ctx.stroke();

  // Inner concentric shield ring & dragon-scale facets
  ctx.strokeStyle = hexAlpha(cloth.cosmoCore, 0.78);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(cx - 3, guardY, 19, guardH * 0.32, 0, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();

  for (let k = -2; k <= 2; k++) {
    const sy = guardY + k * (guardH * 0.14);
    const sx = cx + 22 - Math.abs(k) * 4;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy);
    ctx.lineTo(sx, sy - 9);
    ctx.lineTo(sx + 8, sy);
    ctx.lineTo(sx, sy + 9);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

type CelTheme = ReturnType<typeof getCelTheme>;

function drawCosmoGroundPressureRing(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  level: number,
  jumpHeight: number,
  theme: CelTheme,
  phase: number,
  playerIndex: number,
  isAwakening: boolean
): void {
  const heightFade = Math.max(0.22, 1 - jumpHeight / 260);
  const clamped = Math.min(1.55, level);
  const primary = isAwakening ? '#f59e0b' : theme.cosmoGlow;
  const secondary = isAwakening ? '#fef08a' : theme.cosmoCore;
  const pulse = 0.9 + 0.1 * Math.sin(phase * 0.95 + playerIndex * 1.4);
  const radius = (74 + clamped * 56) * pulse;
  const alphaScale = Math.min(1, 0.24 + clamped * 0.52) * heightFade;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(sx, groundY);
  ctx.scale(1, 0.25);

  // Soft elliptical floor energy pool
  const floorGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, radius * 1.12);
  floorGrad.addColorStop(0, cachedHexAlpha(secondary, 0.48 * alphaScale));
  floorGrad.addColorStop(0.45, cachedHexAlpha(primary, 0.34 * alphaScale));
  floorGrad.addColorStop(0.78, cachedHexAlpha(primary, 0.12 * alphaScale));
  floorGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.12, 0, Math.PI * 2);
  ctx.fill();

  // Inner softly pulsing elliptical rim
  ctx.strokeStyle = cachedHexAlpha(secondary, 0.62 * alphaScale);
  ctx.lineWidth = 2.0 + clamped * 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Expanding pressure wave ring (widens smoothly with charge / 100% / 7th Sense)
  const waveT = (phase * 0.22 + playerIndex * 0.37) % 1;
  const waveR = radius * (0.52 + waveT * 0.78);
  const waveA = (1 - waveT) * 0.72 * alphaScale;
  if (waveA > 0.03) {
    ctx.strokeStyle = cachedHexAlpha(primary, waveA);
    ctx.lineWidth = 1.8 + (1 - waveT) * (1.8 + clamped * 1.2);
    ctx.beginPath();
    ctx.arc(0, 0, waveR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Secondary staggered outer pressure ring at high Cosmo / charging / Awakening
  if (clamped >= 0.68) {
    const wave2T = (waveT + 0.5) % 1;
    const wave2R = radius * (0.58 + wave2T * 0.85);
    const wave2A = (1 - wave2T) * 0.58 * alphaScale;
    ctx.strokeStyle = cachedHexAlpha(secondary, wave2A);
    ctx.lineWidth = 1.4 + (1 - wave2T) * 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, wave2R, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLayeredCosmoAura(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  level: number,
  theme: CelTheme,
  mj: FighterMotionJuice,
  cameraX: number,
  isCrouching: boolean,
  isAwakening: boolean
): void {
  const clamped = Math.min(1.6, level);
  const vis = Math.min(1, 0.16 + clamped * 0.72);
  const phase = mj.auraPhase;
  const primary = isAwakening ? '#f59e0b' : theme.cosmoGlow;
  const secondary = isAwakening ? '#fef08a' : theme.cosmoCore;

  const heightScale = (isCrouching ? 0.78 : 1) * (0.76 + clamped * 0.34);
  const widthScale = (isCrouching ? 1.08 : 1) * (0.82 + clamped * 0.28);
  const auraH = 196 * FIGHTER_SCALE * heightScale;
  const auraW = 78 * FIGHTER_SCALE * widthScale;
  const torsoY = sy - auraH * 0.48;
  const breath = 0.94 + 0.06 * Math.sin(phase * 0.85);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // --- Layer 1: Outer radial glow halo expanding around torso & shoulders ---
  ctx.save();
  ctx.translate(sx, torsoY);
  ctx.scale(1, 1.32);
  const haloR = auraW * 1.48 * breath;
  const haloGrad = ctx.createRadialGradient(0, 0, haloR * 0.1, 0, 0, haloR);
  haloGrad.addColorStop(0, cachedHexAlpha(secondary, 0.34 * vis));
  haloGrad.addColorStop(0.42, cachedHexAlpha(primary, 0.28 * vis));
  haloGrad.addColorStop(0.76, cachedHexAlpha(primary, 0.1 * vis));
  haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- Layer 2a: Outer upward-flowing bezier flame ribbons (primary Cosmo color) ---
  const baseY = sy - 8;
  for (let i = 0; i < AURA_OUTER_COUNT; i++) {
    const p = phase * AURA_OUTER_FREQ[i] + AURA_OUTER_PHASE[i];
    const flicker = 0.86 + 0.14 * Math.sin(p) + 0.07 * Math.cos(p * 2.1);
    const sway = Math.sin(p * 0.78) * (10 + clamped * 8);
    const lean = AURA_OUTER_LEAN[i] * auraW * 0.95;
    const h = auraH * AURA_OUTER_H[i] * flicker;
    const halfW = auraW * AURA_OUTER_W[i] * (0.85 + 0.15 * Math.cos(p * 1.1));
    const bx = sx + AURA_OUTER_X[i] * auraW * 0.78;
    const tipX = bx - lean * 0.55 + sway * 1.05;
    const tipY = baseY - h;

    const ribGrad = ctx.createLinearGradient(bx, baseY, tipX, tipY);
    ribGrad.addColorStop(0, cachedHexAlpha(primary, 0.38 * vis));
    ribGrad.addColorStop(0.48, cachedHexAlpha(primary, 0.26 * vis));
    ribGrad.addColorStop(0.84, cachedHexAlpha(secondary, 0.14 * vis));
    ribGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ribGrad;

    ctx.beginPath();
    ctx.moveTo(bx - halfW * 0.78, baseY);
    ctx.bezierCurveTo(
      bx - halfW * 1.18 + sway * 0.25,
      baseY - h * 0.3,
      bx - halfW * 0.42 + lean * 0.2 + sway * 0.75,
      baseY - h * 0.68,
      tipX,
      tipY
    );
    ctx.bezierCurveTo(
      bx + halfW * 0.48 + lean * 0.18 + sway * 0.62,
      baseY - h * 0.66,
      bx + halfW * 1.08 + sway * 0.22,
      baseY - h * 0.3,
      bx + halfW * 0.78,
      baseY
    );
    ctx.closePath();
    ctx.fill();
  }

  // --- Layer 2b: Faster jagged inner Cosmo tongues (secondary Cosmo color) ---
  for (let i = 0; i < AURA_INNER_COUNT; i++) {
    const p = phase * AURA_INNER_FREQ[i] + AURA_INNER_PHASE[i];
    const surge = 0.84 + 0.16 * Math.sin(p) + 0.09 * Math.sin(p * 2.35);
    const sway = Math.cos(p * 0.9) * (7 + clamped * 6);
    const h = auraH * AURA_INNER_H[i] * surge * 0.92;
    const halfW = auraW * AURA_INNER_W[i];
    const bx = sx + AURA_INNER_X[i] * auraW * 0.62;
    const tipX = bx + sway * 0.9;
    const tipY = baseY - h;

    const tongueGrad = ctx.createLinearGradient(bx, baseY, tipX, tipY);
    tongueGrad.addColorStop(0, cachedHexAlpha(secondary, 0.44 * vis));
    tongueGrad.addColorStop(0.55, cachedHexAlpha(secondary, 0.24 * vis));
    tongueGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tongueGrad;

    // Slight jagged anime edge kink mid-rise
    const kinkX = Math.sin(p * 1.7) * (6 + clamped * 4);
    ctx.beginPath();
    ctx.moveTo(bx - halfW * 0.72, baseY - 4);
    ctx.quadraticCurveTo(
      bx - halfW * 1.05 + kinkX * 0.5,
      baseY - h * 0.36,
      bx - halfW * 0.28 + sway * 0.65,
      baseY - h * 0.64
    );
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(bx + halfW * 0.36 + sway * 0.55 - kinkX * 0.35, baseY - h * 0.6);
    ctx.quadraticCurveTo(
      bx + halfW * 0.95 + kinkX * 0.4,
      baseY - h * 0.32,
      bx + halfW * 0.72,
      baseY - 4
    );
    ctx.closePath();
    ctx.fill();
  }

  // --- Layer 3: Inner white-hot rim right behind the fighter's core ---
  ctx.save();
  const coreFlicker = 0.92 + 0.08 * Math.sin(phase * 1.85);
  ctx.translate(sx, sy - auraH * 0.44);
  ctx.scale(1, 1.65);
  const coreR = auraW * 0.76 * coreFlicker;
  const coreGrad = ctx.createRadialGradient(0, 0, coreR * 0.08, 0, 0, coreR);
  coreGrad.addColorStop(0, cachedHexAlpha('#ffffff', 0.52 * vis));
  coreGrad.addColorStop(0.32, cachedHexAlpha(secondary, 0.42 * vis));
  coreGrad.addColorStop(0.68, cachedHexAlpha(primary, 0.2 * vis));
  coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sharp rising core rim flame spikes hugging head & shoulders
  const rimAlpha = (0.34 + (clamped >= 1 ? 0.24 : 0)) * vis;
  if (rimAlpha > 0.08) {
    ctx.fillStyle = cachedHexAlpha('#ffffff', rimAlpha);
    for (let i = 0; i < 4; i++) {
      const p = phase * (1.75 + i * 0.2) + i * 1.6;
      const ox = (i - 1.5) * auraW * 0.26;
      const rh = auraH * (0.68 + 0.18 * Math.sin(p)) * (isCrouching ? 0.92 : 1);
      const sw = Math.cos(p * 1.1) * 8;
      ctx.beginPath();
      ctx.moveTo(sx + ox - 9, baseY - auraH * 0.14);
      ctx.quadraticCurveTo(
        sx + ox - 14 + sw * 0.4,
        baseY - rh * 0.55,
        sx + ox + sw,
        baseY - rh
      );
      ctx.quadraticCurveTo(
        sx + ox + 12 + sw * 0.4,
        baseY - rh * 0.52,
        sx + ox + 9,
        baseY - auraH * 0.14
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  // --- Layer 4: Rising Cosmo embers / sparks floating upward around the fighter ---
  for (let i = 0; i < MAX_AURA_EMBERS; i++) {
    if (mj.emberActive[i] === 0) continue;
    const t = mj.emberLife[i] / mj.emberMaxLife[i];
    const fade = Math.sin(t * Math.PI);
    const eAlpha = fade * (0.48 + 0.42 * vis);
    if (eAlpha <= 0.03) continue;
    const ex = mj.emberX[i] - cameraX;
    const ey = mj.emberY[i];
    const sz = mj.emberSize[i] * (1 - t * 0.45);
    const color = mj.emberIsCore[i] === 1 ? '#ffffff' : secondary;

    // Soft outer halo dot
    ctx.fillStyle = cachedHexAlpha(primary, eAlpha * 0.45);
    ctx.beginPath();
    ctx.arc(ex, ey, sz * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Elongated upward-streaking spark core
    ctx.fillStyle = cachedHexAlpha(color, eAlpha);
    ctx.beginPath();
    ctx.ellipse(
      ex,
      ey,
      sz * 0.58,
      sz * (1.2 + clamped * 0.9),
      mj.emberVx[i] * 0.08,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.restore();
}

function drawCelTorso(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  tilt: number,
  t: CelTheme,
  fighterId: string
): void {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(tilt);

  // 1. Fitted Crimson / Jade Tunic & Midriff with Crisp Cel Shadow
  ctx.fillStyle = t.suitBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-14.5, 2);
  ctx.bezierCurveTo(-15, -16, -23, -36, -23, -53);
  ctx.quadraticCurveTo(0, -57, 24, -52);
  ctx.bezierCurveTo(23, -34, 16, -15, 15, 2);
  ctx.closePath();
  ctx.fill();

  // Cel shadow along left/lower torso
  ctx.fillStyle = t.suitShadow;
  ctx.beginPath();
  ctx.moveTo(-14.5, 2);
  ctx.bezierCurveTo(-15, -14, -21, -34, -22, -48);
  ctx.lineTo(-9, -46);
  ctx.bezierCurveTo(-8, -28, -5, -12, -4, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Sculpted Multi-Plated V2 Bronze Cloth Chest Cuirass
  ctx.fillStyle = t.armorBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-21, -52);
  ctx.lineTo(-9, -42);
  ctx.lineTo(3, -40);
  ctx.lineTo(15, -42);
  ctx.lineTo(24, -51);
  ctx.bezierCurveTo(25, -39, 21, -26, 15, -18);
  ctx.lineTo(3, -15);
  ctx.lineTo(-14, -19);
  ctx.bezierCurveTo(-20, -28, -22, -40, -21, -52);
  ctx.closePath();
  ctx.fill();

  // Crisp Cel Shadow on Lower & Back Pectoral Half
  ctx.fillStyle = t.armorShadow;
  ctx.beginPath();
  ctx.moveTo(-21, -52);
  ctx.lineTo(-9, -42);
  ctx.lineTo(3, -40);
  ctx.lineTo(3, -15);
  ctx.lineTo(-14, -19);
  ctx.bezierCurveTo(-20, -28, -22, -40, -21, -52);
  ctx.closePath();
  ctx.fill();

  // Sharp White Anime Specular Highlight on Front Chest Plate
  ctx.fillStyle = t.armorLight;
  ctx.beginPath();
  ctx.moveTo(6, -39);
  ctx.lineTo(18, -45);
  ctx.quadraticCurveTo(22, -37, 17, -28);
  ctx.lineTo(7, -27);
  ctx.closePath();
  ctx.fill();

  // Outer Ink Outline + Interlocking V-Seam Lines (distinctive V2 Cloth look!)
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-21, -52);
  ctx.lineTo(-9, -42);
  ctx.lineTo(3, -40);
  ctx.lineTo(15, -42);
  ctx.lineTo(24, -51);
  ctx.bezierCurveTo(25, -39, 21, -26, 15, -18);
  ctx.lineTo(3, -15);
  ctx.lineTo(-14, -19);
  ctx.bezierCurveTo(-20, -28, -22, -40, -21, -52);
  ctx.stroke();

  // Center & rib plate armor seams
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(3, -40);
  ctx.lineTo(3, -15);
  ctx.moveTo(-17, -30);
  ctx.lineTo(3, -24);
  ctx.lineTo(20, -30);
  ctx.moveTo(-15, -24);
  ctx.lineTo(3, -19);
  ctx.lineTo(17, -24);
  ctx.stroke();

  // Opponent-facing Cosmo Rim-Light along front chest
  ctx.strokeStyle = hexAlpha(t.cosmoGlow, 0.9);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(23.5, -50);
  ctx.bezierCurveTo(24.5, -39, 21, -27, 15, -19);
  ctx.stroke();

  // 3. Winged Gold Belt Buckle & Segmented Hip Tassets (exact sprite sheet motif!)
  // Metallic belt band
  ctx.fillStyle = t.armorBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(-17, -14, 34, 6.5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Segmented Layered Hip Tassets (left & right hip armor plates)
  drawHipTasset(ctx, -18, -8, -1, t);
  drawHipTasset(ctx, 18, -8, 1, t);

  // Iconic Belt Emblem (Fighter-specific motif)
  ctx.fillStyle = t.goldBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(2, -16);
  ctx.lineTo(10, -14);
  ctx.lineTo(7, -8);
  ctx.lineTo(2, -5.5);
  ctx.lineTo(-4, -8);
  ctx.lineTo(-7, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fighterId === 'hyoga' ? '#ffffff' : fighterId === 'shun' ? '#fbcfe8' : t.goldLight;
  ctx.beginPath();
  ctx.arc(2, -11, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 4. Broad Sweeping Layered Shoulder Pauldrons
  drawCelPauldron(ctx, -20, -52, -1, t, fighterId);
  drawCelPauldron(ctx, 21, -51, 1, t, fighterId);

  ctx.restore();
}

function drawHipTasset(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: 1 | -1,
  t: CelTheme
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(dir, 1);

  ctx.fillStyle = dir === 1 ? t.armorBase : t.armorShadow;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(3, -1);
  ctx.bezierCurveTo(8, 8, 9, 17, 6, 23);
  ctx.lineTo(-6, 19);
  ctx.quadraticCurveTo(-11, 10, -10, 0);
  ctx.closePath();
  ctx.fill();

  // Specular edge on front tasset
  if (dir === 1) {
    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(-2, 2);
    ctx.lineTo(3, 1);
    ctx.lineTo(5, 16);
    ctx.lineTo(0, 15);
    ctx.closePath();
    ctx.fill();
  }

  ctx.stroke();
  // Tasset segment line
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-8, 10);
  ctx.lineTo(6, 11);
  ctx.stroke();

  ctx.restore();
}

function drawCelPauldron(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: 1 | -1,
  t: CelTheme,
  fighterId: string
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(dir, 1);

  // Broad sweeping shoulder plate extending cleanly past deltoid
  ctx.fillStyle = dir === 1 ? t.armorBase : t.armorShadow;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  if (fighterId === 'seiya') {
    ctx.bezierCurveTo(4, -10, 19, -11, 27, -7);
    ctx.quadraticCurveTo(19, 3, 11, 8);
  } else if (fighterId === 'hyoga') {
    // Cygnus upturned swan-wing frost pauldron
    ctx.bezierCurveTo(3, -11, 17, -15, 29, -13);
    ctx.lineTo(23, -3);
    ctx.quadraticCurveTo(17, 4, 10, 8);
  } else if (fighterId === 'shun') {
    // Andromeda sleek layered rose-armor pauldron
    ctx.bezierCurveTo(3, -10, 16, -10, 24, -6);
    ctx.quadraticCurveTo(18, 4, 9, 8);
  } else {
    ctx.bezierCurveTo(5, -13, 20, -14, 28, -8);
    ctx.quadraticCurveTo(18, 4, 10, 9);
  }
  ctx.quadraticCurveTo(0, 10, -9, 5);
  ctx.closePath();
  ctx.fill();

  // Upper cel highlight ridge
  ctx.fillStyle = t.armorLight;
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.quadraticCurveTo(10, -8, fighterId === 'shun' ? 21 : 24, fighterId === 'hyoga' ? -10 : -6);
  ctx.lineTo(18, -1);
  ctx.quadraticCurveTo(6, -2, -5, 1);
  ctx.closePath();
  ctx.fill();

  // Outer outline + inner tier line
  ctx.stroke();
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-6, 1);
  ctx.quadraticCurveTo(8, 1, 18, -1);
  ctx.stroke();

  // Andromeda Shun shoulder chain-housing ring accent
  if (fighterId === 'shun') {
    ctx.fillStyle = t.goldBase;
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(6, 1, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (dir === 1) {
    ctx.strokeStyle = hexAlpha(t.cosmoGlow, 0.9);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(6, -8);
    ctx.quadraticCurveTo(18, -9, fighterId === 'shun' ? 23 : 26, fighterId === 'hyoga' ? -11 : -6.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCelArmoredLeg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hipAngle: number,
  kneeAngle: number,
  t: CelTheme,
  isBack: boolean
): void {
  const thighLen = 42;
  const shinLen = 42;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(hipAngle);
  if (isBack) ctx.globalAlpha *= 0.9;

  // Muscular Fitted Trousers Thigh with Cel Shadow Fold
  ctx.fillStyle = isBack ? t.suitShadow : t.suitBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-9.5, -2);
  ctx.bezierCurveTo(-12, 13, -10, 29, -6.5, thighLen + 2);
  ctx.lineTo(6.5, thighLen + 2);
  ctx.bezierCurveTo(11.5, 25, 12.5, 11, 9.5, -2);
  ctx.closePath();
  ctx.fill();

  if (!isBack) {
    // Cel shadow along inner/back edge of thigh
    ctx.fillStyle = t.suitShadow;
    ctx.beginPath();
    ctx.moveTo(-9.5, -2);
    ctx.bezierCurveTo(-12, 13, -10, 29, -6.5, thighLen + 2);
    ctx.lineTo(-1, thighLen + 2);
    ctx.bezierCurveTo(-3, 25, -4, 12, -2, -2);
    ctx.closePath();
    ctx.fill();

    // Crisp quad highlight
    ctx.fillStyle = t.suitLight;
    ctx.beginPath();
    ctx.ellipse(3.5, 16, 3.2, 12, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.stroke();

  // Knee & Contoured Cel-Shaded Shin Greaves
  ctx.translate(0, thighLen);
  ctx.rotate(kneeAngle);

  ctx.fillStyle = isBack ? t.armorShadow : t.armorBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(-7.5, -2);
  ctx.bezierCurveTo(-10.5, 11, -9, 25, -5.5, shinLen - 2);
  ctx.lineTo(6, shinLen - 2);
  ctx.bezierCurveTo(9.5, 22, 9, 9, 7.5, -2);
  ctx.closePath();
  ctx.fill();

  if (!isBack) {
    ctx.fillStyle = t.armorShadow;
    ctx.beginPath();
    ctx.moveTo(-7.5, -2);
    ctx.bezierCurveTo(-10.5, 11, -9, 25, -5.5, shinLen - 2);
    ctx.lineTo(-1, shinLen - 2);
    ctx.bezierCurveTo(-2, 22, -3, 9, -2, -2);
    ctx.closePath();
    ctx.fill();

    // Crisp specular streak down shin
    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(2, 3);
    ctx.lineTo(6.5, 3);
    ctx.lineTo(4.8, shinLen - 5);
    ctx.lineTo(1.5, shinLen - 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.stroke();

  // Pointed Diamond Knee Guard
  ctx.fillStyle = isBack ? t.armorShadow : t.armorLight;
  ctx.beginPath();
  ctx.moveTo(-4, -3);
  ctx.lineTo(3, -10.5);
  ctx.lineTo(9.5, -2);
  ctx.lineTo(6.5, 7);
  ctx.lineTo(-3.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Winged Ankle Spur (signature Pegasus/Dragon greave wing!)
  ctx.fillStyle = t.armorBase;
  ctx.beginPath();
  ctx.moveTo(-6, shinLen - 4);
  ctx.lineTo(-14, shinLen - 16);
  ctx.quadraticCurveTo(-7, shinLen - 10, -4, shinLen - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted Armored Boot
  ctx.fillStyle = isBack ? t.armorShadow : t.armorBase;
  ctx.beginPath();
  ctx.moveTo(-6, shinLen - 3);
  ctx.quadraticCurveTo(4, shinLen - 5, 15.5, shinLen + 1.5);
  ctx.quadraticCurveTo(18, shinLen + 6, 15, shinLen + 8.5);
  ctx.lineTo(-8, shinLen + 8.5);
  ctx.quadraticCurveTo(-9, shinLen + 2, -6, shinLen - 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!isBack) {
    ctx.strokeStyle = hexAlpha(t.cosmoGlow, 0.85);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.bezierCurveTo(9, 14, 7.5, 28, 6, shinLen - 3);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCelArmoredArm(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shoulderAngle: number,
  elbowAngle: number,
  t: CelTheme,
  isBack: boolean,
  hasDragonShield: boolean,
  hasNebulaChain: boolean,
  fistCosmoFlare: boolean
): void {
  const upperLen = 30;
  const foreLen = 28;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(shoulderAngle);
  if (isBack) ctx.globalAlpha *= 0.9;

  // Muscular Bare Upper Arm with Cel Shadow
  ctx.fillStyle = isBack ? t.skinShadow : t.skinLight;
  ctx.strokeStyle = '#6b422c';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-6.2, -2);
  ctx.bezierCurveTo(-8.2, 10, -7, 21, -4.5, upperLen + 1);
  ctx.lineTo(4.5, upperLen + 1);
  ctx.bezierCurveTo(8, 20, 8.5, 8, 6.2, -2);
  ctx.closePath();
  ctx.fill();

  if (!isBack) {
    ctx.fillStyle = t.skinShadow;
    ctx.beginPath();
    ctx.moveTo(-6.2, -2);
    ctx.bezierCurveTo(-8, 10, -7, 21, -4.5, upperLen + 1);
    ctx.lineTo(-0.5, upperLen + 1);
    ctx.bezierCurveTo(-2, 14, -2, 6, -1.5, -2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.stroke();

  // Iconic Red / Jade Bicep Armband (matches sprite sheet!)
  ctx.fillStyle = t.armband;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.roundRect(-7.2, 9, 14.4, 5.5, 1.5);
  ctx.fill();
  ctx.stroke();

  // Contoured Forearm Bracer
  ctx.translate(0, upperLen);
  ctx.rotate(elbowAngle);

  ctx.fillStyle = isBack ? t.armorShadow : t.armorBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-6.5, -3);
  ctx.lineTo(0, -7);
  ctx.lineTo(7, -1);
  ctx.bezierCurveTo(8, 10, 6.5, 20, 5, foreLen);
  ctx.lineTo(-4.8, foreLen);
  ctx.bezierCurveTo(-7, 18, -7.5, 8, -6.5, -3);
  ctx.closePath();
  ctx.fill();

  if (!isBack) {
    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(1.5, -2);
    ctx.lineTo(6.2, 0);
    ctx.lineTo(4.6, foreLen - 2);
    ctx.lineTo(1, foreLen - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.stroke();

  // Iconic Dragon Shield on Shiryu's Forearm
  if (hasDragonShield) {
    ctx.save();
    ctx.translate(6, foreLen * 0.46);
    ctx.fillStyle = t.armorBase;
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.5, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner cel shadow crescent & gold dragon relief
    ctx.fillStyle = t.armorShadow;
    ctx.beginPath();
    ctx.ellipse(-2, 2, 8, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = t.goldBase;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 17.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 6, 0.3, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = t.goldLight;
    ctx.beginPath();
    ctx.arc(2, -4, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Coiled Nebula Chains wrapped around Andromeda Shun's Forearms
  if (hasNebulaChain) {
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      const ry = 5 + ring * 7.5;
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.ellipse(0.5, ry, 8.2, 2.8, 0.14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(0.5, ry, 7.8, 2.4, 0.14, -0.3, Math.PI + 0.3);
      ctx.stroke();
    }

    // Hanging Square (front) or Circular (back) Nebula Chain head near wrist
    ctx.fillStyle = '#fce7f3';
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 1;
    if (!isBack) {
      ctx.beginPath();
      ctx.moveTo(4, foreLen - 2);
      ctx.lineTo(12, foreLen + 2);
      ctx.lineTo(3, foreLen + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-5, foreLen + 2, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Clenched Armored Fist with Knuckles
  ctx.save();
  ctx.translate(0.5, foreLen + 4);
  ctx.fillStyle = isBack ? t.armorShadow : t.armorBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(5.5, -4);
  ctx.lineTo(8.2, 1);
  ctx.lineTo(7, 6.5);
  ctx.lineTo(-4.5, 7);
  ctx.lineTo(-7, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Knuckle highlights
  ctx.strokeStyle = t.armorLight;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(2, -1.8);
  ctx.lineTo(6.8, -1);
  ctx.moveTo(2.5, 1.5);
  ctx.lineTo(7.2, 2);
  ctx.moveTo(2, 4.5);
  ctx.lineTo(6.4, 5);
  ctx.stroke();

  // Fist Cosmo Energy Flare (like Frame 3 & Frame 5 of reference sheet!)
  if (fistCosmoFlare) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flare = ctx.createRadialGradient(2, 2, 2, 2, 2, 26);
    flare.addColorStop(0, '#ffffff');
    flare.addColorStop(0.35, hexAlpha(t.cosmoCore, 0.9));
    flare.addColorStop(0.7, hexAlpha(t.cosmoGlow, 0.55));
    flare.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(2, 2, 26, 0, Math.PI * 2);
    ctx.fill();

    // Streaming wind streaks backward
    ctx.strokeStyle = hexAlpha(t.cosmoGlow, 0.75);
    ctx.lineWidth = 2.2;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(2, s * 6);
      ctx.lineTo(-6, -28 + s * 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

function drawShiryuBackHair(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  tilt: number,
  f: FighterRuntime,
  t: CelTheme,
  globalFrame: number
): void {
  const wave = Math.sin(f.hairWavePhase + globalFrame * 0.045) * 7;
  const speedLag = Math.max(-12, Math.min(12, -f.vx * f.facing));

  ctx.save();
  ctx.translate(shoulderX - 6, shoulderY - 12);
  ctx.rotate(tilt);

  ctx.fillStyle = t.hairBase;
  ctx.strokeStyle = t.hairShadow;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.bezierCurveTo(
    -14,
    22,
    -28 + speedLag * 0.5,
    40 + wave * 0.4,
    -38 + wave + speedLag,
    72
  );
  ctx.lineTo(-22 + wave * 0.6 + speedLag * 0.6, 56);
  ctx.lineTo(-24 + wave * 0.8 + speedLag * 0.7, 74);
  ctx.quadraticCurveTo(-12, 52, -3, 44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = t.hairLight;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, 8);
  ctx.quadraticCurveTo(-18, 30, -26 + wave * 0.5, 56);
  ctx.stroke();
  ctx.restore();
}

function drawShoulderLocks(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  tilt: number,
  f: FighterRuntime,
  t: CelTheme,
  globalFrame: number
): void {
  const wave = Math.sin(f.hairWavePhase + globalFrame * 0.06) * 4.5;
  const speedLag = Math.max(-9, Math.min(9, -f.vx * f.facing * 0.8));

  ctx.save();
  ctx.translate(shoulderX - 5, shoulderY - 12);
  ctx.rotate(tilt);

  ctx.fillStyle = t.hairBase;
  ctx.strokeStyle = t.hairShadow;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  if (f.config.id === 'hyoga') {
    // Layered blonde Siberian hair locks sweeping to upper back
    ctx.bezierCurveTo(-11, 10, -20 + speedLag * 0.4, 20 + wave * 0.25, -24 + wave + speedLag, 34);
    ctx.lineTo(-14 + wave * 0.6 + speedLag * 0.5, 28);
    ctx.lineTo(-16 + wave * 0.7 + speedLag * 0.6, 38);
    ctx.quadraticCurveTo(-7, 25, -2, 21);
  } else {
    // Flowing chestnut shoulder-length Andromeda locks
    ctx.bezierCurveTo(-12, 12, -22 + speedLag * 0.4, 26 + wave * 0.3, -27 + wave + speedLag, 44);
    ctx.lineTo(-16 + wave * 0.6 + speedLag * 0.5, 36);
    ctx.lineTo(-17 + wave * 0.7 + speedLag * 0.6, 46);
    ctx.quadraticCurveTo(-8, 32, -2, 24);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = t.hairLight;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.quadraticCurveTo(-14, 18, -18 + wave * 0.45, 30);
  ctx.stroke();
  ctx.restore();
}

function drawRollingDefenseBarrier(
  ctx: CanvasRenderingContext2D,
  isCrouching: boolean,
  t: CelTheme,
  globalFrame: number,
  intensity: number
): void {
  const cy = isCrouching ? -62 : -96;
  const cx = 14;
  const rx = 56 * Math.min(1.18, 0.92 + intensity * 0.14);
  const ry = (isCrouching ? 62 : 84) * Math.min(1.18, 0.92 + intensity * 0.14);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Inner Andromeda Nebula Rose Dome Glow
  const domeGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, ry * 1.1);
  domeGrad.addColorStop(0, hexAlpha(t.cosmoCore, 0.18 * intensity));
  domeGrad.addColorStop(0.65, hexAlpha(t.cosmoGlow, 0.32 * intensity));
  domeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 1.15, ry * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric High-Speed Spinning Circular Chain Rings
  const ringCount = 3;
  for (let r = 0; r < ringCount; r++) {
    const tilt = -0.35 + r * 0.38;
    const spin = globalFrame * (0.28 + r * 0.08) * (r % 2 === 0 ? 1 : -1);
    const scaleR = 0.78 + r * 0.14;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    ctx.strokeStyle = hexAlpha(r === 1 ? t.cosmoCore : t.cosmoGlow, 0.78);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * scaleR, ry * scaleR * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Metallic chain links orbiting along ellipse
    const links = 14;
    for (let i = 0; i < links; i++) {
      const a = spin + (i / links) * Math.PI * 2;
      const lx = Math.cos(a) * rx * scaleR;
      const ly = Math.sin(a) * ry * scaleR * 0.62;
      ctx.fillStyle = i % 2 === 0 ? t.cosmoCore : t.cosmoGlow;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 4.2, 2.3, a + Math.PI * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Revolving Circular Chain Tip on outermost ring
    if (r === 2) {
      const ta = spin * 1.15;
      const tx = Math.cos(ta) * rx * scaleR;
      const ty = Math.sin(ta) * ry * scaleR * 0.62;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(tx, ty, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawCelHeadAndHelm(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilt: number,
  t: CelTheme,
  fighterId: string,
  f: FighterRuntime,
  expression: PoseAngles['expression'],
  globalFrame: number
): void {
  const wave = Math.sin(f.hairWavePhase + globalFrame * 0.07) * 3.5;
  const speedLag = Math.max(-7, Math.min(7, -f.vx * f.facing * 0.6));

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Sculpted Neck with Cel Shadow
  ctx.fillStyle = t.skinShadow;
  ctx.strokeStyle = '#6b422c';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-5.5, 3);
  ctx.lineTo(-4.5, -7);
  ctx.lineTo(5.5, -7);
  ctx.lineTo(4.5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive Anime Face (clean 3/4 profile matching sprite sheet!)
  ctx.fillStyle = t.skinLight;
  ctx.strokeStyle = '#6b422c';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-11.5, -18);
  ctx.quadraticCurveTo(-12.5, -27, 2.5, -27);
  ctx.lineTo(12, -18.5);
  ctx.lineTo(14.2, -13);
  ctx.lineTo(12, -11.5);
  ctx.lineTo(12.2, -7);
  ctx.lineTo(9.2, -3);
  ctx.quadraticCurveTo(1, -2, -6.5, -6.5);
  ctx.quadraticCurveTo(-12, -11, -11.5, -18);
  ctx.closePath();
  ctx.fill();

  // Cel shadow along jawline & under helmet
  ctx.fillStyle = t.skinShadow;
  ctx.beginPath();
  ctx.moveTo(-11.5, -18);
  ctx.quadraticCurveTo(-11.5, -10, -6.5, -6.5);
  ctx.quadraticCurveTo(1, -2, 9.2, -3);
  ctx.lineTo(6, -5.5);
  ctx.quadraticCurveTo(-4, -8, -7, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive Anime Eyes, Brows & Mouth
  ctx.fillStyle = t.hairShadow;
  ctx.beginPath();
  ctx.moveTo(2.5, -17.5);
  ctx.lineTo(11, -15.6);
  ctx.lineTo(10.6, -14.3);
  ctx.lineTo(2.5, -16.2);
  ctx.closePath();
  ctx.fill();

  if (expression === 'pain') {
    // Tight wincing eye + open shout
    ctx.strokeStyle = t.hairShadow;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(3.5, -14);
    ctx.lineTo(9.5, -13);
    ctx.lineTo(4.5, -11.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(7.0, -13.2, 3.4, 2.0, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.eyeIris;
    ctx.beginPath();
    ctx.arc(7.8, -13.2, 1.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(7.9, -13.2, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(8.3, -14.2, 1.0, 1.0);
  }

  if (expression === 'shout' || expression === 'pain') {
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#6b422c';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(9.6, -7.2, 2.3, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7c4d35';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(8.2, -7.6);
    ctx.lineTo(11.4, -7.9);
    ctx.stroke();
  }

  // Rich Layered Spiky Anime Hair
  ctx.fillStyle = t.hairBase;
  ctx.strokeStyle = t.hairShadow;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  if (fighterId === 'seiya') {
    ctx.moveTo(-12.5, -9);
    ctx.lineTo(-20 + speedLag * 0.4, -13 + wave * 0.3);
    ctx.lineTo(-13.5, -18.5);
    ctx.lineTo(-22 + speedLag * 0.3, -25 + wave * 0.25);
    ctx.lineTo(-10, -24.5);
    ctx.lineTo(-12, -33.5);
    ctx.lineTo(-2, -28);
    ctx.lineTo(2, -36);
    ctx.lineTo(7, -27);
    ctx.lineTo(14.5, -31);
    ctx.lineTo(10.5, -22);
    ctx.lineTo(15.5, -19.5);
    ctx.lineTo(10.5, -17.5);
    ctx.lineTo(4, -20);
    ctx.lineTo(0, -11);
    ctx.lineTo(-5, -16);
    ctx.closePath();
  } else if (fighterId === 'hyoga') {
    // Hyoga's swept golden blonde bangs & spiky back silhouette
    ctx.moveTo(-13, -7);
    ctx.lineTo(-19 + speedLag * 0.35, -14 + wave * 0.25);
    ctx.lineTo(-14, -22);
    ctx.quadraticCurveTo(-11, -30, 3, -30);
    ctx.lineTo(11, -28);
    ctx.lineTo(15, -20);
    ctx.lineTo(11, -11);
    ctx.lineTo(7.5, -17);
    ctx.lineTo(3, -10.5);
    ctx.lineTo(-1, -17);
    ctx.lineTo(-6, -8);
    ctx.closePath();
  } else if (fighterId === 'shun') {
    // Shun's layered chestnut bangs & soft side locks
    ctx.moveTo(-13.5, -6);
    ctx.quadraticCurveTo(-18 + speedLag * 0.3, -18, -11, -27);
    ctx.quadraticCurveTo(2, -31, 13, -25);
    ctx.lineTo(14.5, -16);
    ctx.lineTo(9.5, -11);
    ctx.lineTo(6.5, -17);
    ctx.lineTo(2, -10);
    ctx.lineTo(-2, -16.5);
    ctx.lineTo(-7, -7.5);
    ctx.closePath();
  } else {
    ctx.moveTo(-13, -8);
    ctx.quadraticCurveTo(-15, -28, 2.5, -29);
    ctx.quadraticCurveTo(13.5, -27, 13, -17);
    ctx.lineTo(5, -19);
    ctx.lineTo(3, -10);
    ctx.lineTo(-1, -16);
    ctx.lineTo(-6, -8);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Warm hair cel highlight streak
  ctx.strokeStyle = t.hairLight;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7, -26);
  ctx.lineTo(1, -29);
  ctx.lineTo(7, -25);
  ctx.stroke();

  // Sculpted Cloth Helmet / Tiara
  ctx.fillStyle = t.armorBase;
  ctx.strokeStyle = t.ink;
  ctx.lineWidth = 1.05;

  if (fighterId === 'seiya') {
    // Tiara Brow Band
    ctx.beginPath();
    ctx.moveTo(-12.5, -18.5);
    ctx.lineTo(12.5, -18);
    ctx.lineTo(11, -23.5);
    ctx.quadraticCurveTo(0, -25, -11.5, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Winged Side Ear-Guards
    ctx.fillStyle = t.armorBase;
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(-12, -23);
    ctx.bezierCurveTo(-17, -29, -22, -33, -25.5, -35.5);
    ctx.quadraticCurveTo(-19, -25, -16, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(-12, -21);
    ctx.lineTo(-22, -32);
    ctx.lineTo(-16, -20);
    ctx.closePath();
    ctx.fill();

    // Twin-Antler Golden Pegasus Forehead Crest
    ctx.fillStyle = t.goldBase;
    ctx.strokeStyle = t.ink;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(5.5, -19.5);
    ctx.quadraticCurveTo(3, -27, 0.5, -32.5);
    ctx.quadraticCurveTo(4.5, -28, 7.5, -22.5);
    ctx.quadraticCurveTo(10.5, -28, 13.5, -33);
    ctx.quadraticCurveTo(12.5, -25.5, 9.5, -19.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = t.goldLight;
    ctx.beginPath();
    ctx.arc(7.5, -21, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (fighterId === 'hyoga') {
    // Cygnus Brow Band
    ctx.beginPath();
    ctx.moveTo(-12.5, -18.5);
    ctx.lineTo(12.5, -18.2);
    ctx.lineTo(11, -24);
    ctx.quadraticCurveTo(0, -25.5, -11.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Swept Swan Wing Side Plates
    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(-7, -17);
    ctx.lineTo(-13, -24);
    ctx.bezierCurveTo(-19, -31, -25, -34, -27, -36);
    ctx.quadraticCurveTo(-20, -23, -15, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iconic Cygnus Swan Neck & Head Crest curving forward
    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(4, -21);
    ctx.bezierCurveTo(6, -31, 11, -39, 17, -37);
    ctx.lineTo(20, -34.5);
    ctx.lineTo(15, -33.5);
    ctx.bezierCurveTo(12, -31, 10, -25, 9.5, -19.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red Cygnus Eye Jewel on Swan Crest
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(14.5, -35.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (fighterId === 'shun') {
    // Andromeda Rose-Pink Crown Band
    ctx.beginPath();
    ctx.moveTo(-12.5, -18.5);
    ctx.lineTo(12.5, -18);
    ctx.lineTo(10.5, -24);
    ctx.quadraticCurveTo(0, -25.5, -11, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek Andromeda Winged Side Ear-Guards
    ctx.fillStyle = t.armorLight;
    ctx.beginPath();
    ctx.moveTo(-7, -17);
    ctx.lineTo(-14, -25);
    ctx.lineTo(-22, -31);
    ctx.quadraticCurveTo(-17, -21, -14, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center Andromeda Jewel & Twin Rose Fins
    ctx.fillStyle = t.goldBase;
    ctx.beginPath();
    ctx.moveTo(6, -19);
    ctx.lineTo(8.5, -29);
    ctx.lineTo(11, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(8.5, -21, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sculpted Dragon Helmet Crown + Golden Horn Crest
    ctx.beginPath();
    ctx.moveTo(-12.5, -18.5);
    ctx.lineTo(12.5, -18);
    ctx.lineTo(10, -25.5);
    ctx.quadraticCurveTo(-1, -27, -11.5, -24.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = t.goldBase;
    ctx.beginPath();
    ctx.moveTo(3, -22);
    ctx.bezierCurveTo(10, -28, 15, -34, 18.5, -38.5);
    ctx.quadraticCurveTo(14, -27, 10.5, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawMoveBodyVFX(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  pose: PoseAngles,
  t: CelTheme,
  globalFrame: number
): void {
  const m = f.activeMove!;
  const active =
    f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;

  if (m.vfxStyle === 'rolling_defense') {
    drawRollingDefenseBarrier(ctx, f.isCrouching, t, globalFrame, active ? 1.2 : 0.85);
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (m.isParry && active) {
    const pulse = 0.78 + 0.22 * Math.sin(globalFrame * 0.45);
    const shieldGrad = ctx.createRadialGradient(42, -104, 8, 42, -104, 68);
    shieldGrad.addColorStop(0, hexAlpha(t.cosmoCore, 0.78));
    shieldGrad.addColorStop(0.55, hexAlpha(t.cosmoGlow, 0.45));
    shieldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shieldGrad;
    ctx.beginPath();
    ctx.ellipse(42, -104, 34 * pulse, 64 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(42, -104, 24, 52, 0, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  }

  if ((m.vfxStyle === 'sho_ryu_ha' || m.vfxStyle === 'suisei_ken') && active) {
    const spiralGrad = ctx.createLinearGradient(0, -10, 48, -210);
    spiralGrad.addColorStop(0, hexAlpha(t.cosmoGlow, 0.1));
    spiralGrad.addColorStop(0.5, hexAlpha(t.cosmoGlow, 0.78));
    spiralGrad.addColorStop(1, hexAlpha(t.cosmoCore, 0.95));
    ctx.strokeStyle = spiralGrad;
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) {
      const px = 22 + Math.sin(k * 0.9 + globalFrame * 0.5) * 26;
      const py = -20 - k * 11;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Cygnus Hyoga: Aurora Execution (clasped-hand Absolute Zero torrent)
  if (m.vfxStyle === 'aurora_execution') {
    const pulse = 0.85 + 0.15 * Math.sin(globalFrame * 0.45);
    const originX = active ? 52 : 28;
    const originY = active ? -128 : -162;
    const orb = ctx.createRadialGradient(originX, originY, 4, originX, originY, 54 * pulse);
    orb.addColorStop(0, '#ffffff');
    orb.addColorStop(0.4, hexAlpha(t.cosmoCore, 0.92));
    orb.addColorStop(0.75, hexAlpha(t.cosmoGlow, 0.5));
    orb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(originX, originY, 54 * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (active) {
      const beamGrad = ctx.createLinearGradient(originX, originY, originX + 185, originY);
      beamGrad.addColorStop(0, hexAlpha(t.cosmoCore, 0.95));
      beamGrad.addColorStop(0.42, hexAlpha(t.cosmoGlow, 0.75));
      beamGrad.addColorStop(1, hexAlpha(t.cosmoGlow, 0));
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(originX, originY - 14);
      ctx.lineTo(originX + 185, originY - 46);
      ctx.lineTo(originX + 185, originY + 46);
      ctx.lineTo(originX, originY + 14);
      ctx.closePath();
      ctx.fill();

      // Rotating 6-point Siberian ice stars inside the beam
      ctx.strokeStyle = t.cosmoCore;
      ctx.lineWidth = 2.0;
      for (let s = 0; s < 3; s++) {
        const sx = originX + 42 + s * 46;
        const sy = originY + Math.sin(globalFrame * 0.4 + s * 1.8) * 14;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(globalFrame * 0.14 + s);
        for (let r = 0; r < 3; r++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-12, 0);
          ctx.lineTo(12, 0);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Cygnus Hyoga: Diamond Dust frost spray
  if (m.vfxStyle === 'diamond_dust' && active) {
    const sprayGrad = ctx.createLinearGradient(44, -120, 145, -120);
    sprayGrad.addColorStop(0, hexAlpha(t.cosmoCore, 0.88));
    sprayGrad.addColorStop(0.5, hexAlpha(t.cosmoGlow, 0.58));
    sprayGrad.addColorStop(1, hexAlpha(t.cosmoGlow, 0));
    ctx.fillStyle = sprayGrad;
    ctx.beginPath();
    ctx.moveTo(44, -124);
    ctx.lineTo(145, -158);
    ctx.lineTo(145, -86);
    ctx.lineTo(44, -112);
    ctx.closePath();
    ctx.fill();
  }

  // Cygnus Hyoga: Aurora Thunder Attack rising cryo vortex
  if (m.vfxStyle === 'aurora_thunder' && active) {
    ctx.strokeStyle = t.cosmoGlow;
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let k = 0; k <= 14; k++) {
      const px = 18 + Math.cos(k * 0.85 + globalFrame * 0.55) * 28;
      const py = -22 - k * 12;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Cygnus Hyoga: Kalitso Ring freezing spiral rings
  if (m.vfxStyle === 'kalitso_ring' && active) {
    ctx.strokeStyle = t.cosmoGlow;
    ctx.lineWidth = 3.2;
    for (let r = 0; r < 3; r++) {
      const ry = -45 - r * 34;
      const rx = 44 + ((globalFrame * 4 + r * 12) % 24);
      ctx.beginPath();
      ctx.ellipse(22, ry, rx, 11, -0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Signature extending melee VFX: Segmented Chains, Roses, Vibrating Harp Strings, Electric Claws & Blade Arcs
  if (
    (m.vfxStyle === 'chain_whip' ||
      m.vfxStyle === 'nebula_chain' ||
      m.vfxStyle === 'thunder_wave' ||
      m.vfxStyle === 'rose_vine' ||
      m.vfxStyle === 'harp_strings' ||
      m.vfxStyle === 'blade_slash') &&
    active
  ) {
    const isCrouch = m.category === 'crouch';
    const isAntiAir = m.id === 'shun_crouch_hp';
    const isThunder = m.vfxStyle === 'thunder_wave';
    const isRose = m.vfxStyle === 'rose_vine' || m.id.includes('rose');
    const isHarp =
      m.vfxStyle === 'harp_strings' ||
      m.id.includes('mime_') ||
      m.id.includes('sorrento_') ||
      m.id.includes('minos_');
    const isBlade = m.vfxStyle === 'blade_slash';
    const isNebulaSpecial = m.vfxStyle === 'nebula_chain';
    const startX = 48;
    const startY = isCrouch ? -74 : -118;
    const endX = isAntiAir ? 92 : isThunder ? 186 : isNebulaSpecial ? 210 : 170;
    const endY = isAntiAir ? -198 : isCrouch && !isThunder ? -26 : isThunder ? -156 : -118;

    if (isBlade) {
      // Sweeping glowing blade crescent slash
      const bladeGrad = ctx.createLinearGradient(startX, startY - 60, endX, startY + 60);
      bladeGrad.addColorStop(0, '#ffffff');
      bladeGrad.addColorStop(0.45, t.cosmoCore);
      bladeGrad.addColorStop(1, cachedHexAlpha(t.cosmoGlow, 0.25));
      ctx.strokeStyle = bladeGrad;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(startX + 18, startY, 118, -0.92, 0.78);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(startX + 18, startY, 120, -0.84, 0.7);
      ctx.stroke();
    } else if (isRose) {
      // Thorny rose vine + spinning dark/crimson blossoms
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      const segs = 10;
      for (let i = 1; i <= segs; i++) {
        const frac = i / segs;
        const px = startX + (endX - startX) * frac;
        const py =
          startY +
          (endY - startY) * frac +
          Math.sin(frac * Math.PI * 3 + globalFrame * 0.5) * 9;
        ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (let b = 0; b < 3; b++) {
        const frac = 0.42 + b * 0.28;
        const bx = startX + (endX - startX) * frac;
        const by =
          startY +
          (endY - startY) * frac +
          Math.sin(frac * Math.PI * 3 + globalFrame * 0.5) * 9;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(globalFrame * 0.24 + b);
        const petalCol = m.id.includes('piranha') ? '#eab308' : '#fb7185';
        const innerCol = m.id.includes('piranha') ? '#312e81' : '#ffe4e6';
        ctx.fillStyle = petalCol;
        for (let p = 0; p < 5; p++) {
          ctx.rotate((Math.PI * 2) / 5);
          ctx.beginPath();
          ctx.ellipse(7, 0, 7, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = innerCol;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (isHarp) {
      // Glowing vibrating musical strings / marionette threads + sonic arcs
      for (let s = -1; s <= 1; s++) {
        ctx.strokeStyle = s === 0 ? '#ffffff' : t.cosmoCore;
        ctx.lineWidth = s === 0 ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.moveTo(startX, startY + s * 10);
        const segs = 12;
        for (let i = 1; i <= segs; i++) {
          const frac = i / segs;
          const px = startX + (endX - startX) * frac;
          const py =
            startY +
            s * (10 + frac * 12) +
            (endY - startY) * frac +
            Math.sin(frac * Math.PI * 4 + globalFrame * 0.78 + s * 1.4) *
              Math.sin(frac * Math.PI) *
              10;
          ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = t.cosmoGlow;
      ctx.lineWidth = 2.6;
      for (let arc = 0; arc < 2; arc++) {
        ctx.beginPath();
        ctx.arc(endX - 18 + arc * 14, endY, 18 + arc * 10, -0.95, 0.95);
        ctx.stroke();
      }
    } else if (isThunder) {
      // Jagged electric lightning arc (no flat triangle!)
      const segs = 10;
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? t.cosmoGlow : '#fef08a';
        ctx.lineWidth = pass === 0 ? 7.0 : 2.6;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        for (let i = 1; i <= segs; i++) {
          const frac = i / segs;
          const jitter =
            i === segs
              ? 0
              : Math.sin(globalFrame * 1.4 + i * 2.9 + pass) * 18;
          ctx.lineTo(
            startX + (endX - startX) * frac,
            startY + (endY - startY) * frac + jitter
          );
        }
        ctx.stroke();
      }
      const tipOrb = ctx.createRadialGradient(endX, endY, 2, endX, endY, 24);
      tipOrb.addColorStop(0, '#ffffff');
      tipOrb.addColorStop(0.5, '#fde047');
      tipOrb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = tipOrb;
      ctx.beginPath();
      ctx.arc(endX, endY, 24, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Segmented metallic oval Nebula Chain links + ornate curved hook tip
      const segs = 11;
      let prevX = startX;
      let prevY = startY;
      ctx.strokeStyle = cachedHexAlpha(t.cosmoGlow, 0.52);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      for (let i = 1; i <= segs; i++) {
        const frac = i / segs;
        const px = startX + (endX - startX) * frac;
        const py =
          startY +
          (endY - startY) * frac +
          Math.sin(frac * Math.PI * 3 + globalFrame * 0.58) * 7;
        ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (let i = 1; i <= segs; i++) {
        const frac = i / segs;
        const lx = startX + (endX - startX) * frac;
        const ly =
          startY +
          (endY - startY) * frac +
          Math.sin(frac * Math.PI * 3 + globalFrame * 0.58) * 7;
        const ang = Math.atan2(ly - prevY, lx - prevX);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang);
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : t.cosmoCore;
        ctx.lineWidth = i % 2 === 0 ? 2.6 : 2.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, i % 2 === 0 ? 8 : 5.5, i % 2 === 0 ? 4.2 : 2.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        prevX = lx;
        prevY = ly;
      }

      // Hooked circular/spiked Andromeda chain tip
      ctx.save();
      ctx.translate(endX, endY);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = cachedHexAlpha(t.cosmoGlow, 0.72);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 10, -Math.PI * 0.85, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.quadraticCurveTo(8, -5, 4, -8);
      ctx.lineTo(6, 0);
      ctx.lineTo(4, 8);
      ctx.quadraticCurveTo(8, 5, 16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Andromeda Shun: Nebula Storm super vortex
  if (m.vfxStyle === 'nebula_storm') {
    const cx = 12;
    const cy = -98;
    const stormGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 120);
    stormGrad.addColorStop(0, hexAlpha(t.cosmoCore, 0.72));
    stormGrad.addColorStop(0.5, hexAlpha(t.cosmoGlow, 0.44));
    stormGrad.addColorStop(1, hexAlpha(t.cosmoGlow, 0));
    ctx.fillStyle = stormGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = t.cosmoCore;
    ctx.lineWidth = 3.5;
    for (let arc = 0; arc < 4; arc++) {
      const rot = globalFrame * 0.25 + (arc * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 48 + arc * 16, rot, rot + 1.8);
      ctx.stroke();
    }
  }

  if (pose.fistBlur) {
    for (let i = 0; i < 6; i++) {
      const fy = -135 + ((i * 23 + globalFrame * 9) % 56) - 28;
      const fx = 55 + ((i * 19 + globalFrame * 13) % 45);
      ctx.fillStyle = hexAlpha(t.cosmoCore, 0.65);
      ctx.beginPath();
      ctx.ellipse(fx, fy, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (
    m.category !== 'special' &&
    m.category !== 'super' &&
    active &&
    (m.buttons[0] === 'HP' || m.buttons[0] === 'HK')
  ) {
    ctx.strokeStyle = hexAlpha(t.cosmoGlow, 0.55);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(36, -110, 58, -0.75, 0.55);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: Projectile[],
  cameraX: number,
  globalFrame: number
): void {
  renderProjectileEffects(ctx, projectiles, cameraX, globalFrame);
}

export function renderParticlesAndSparks(
  ctx: CanvasRenderingContext2D,
  particles: CosmoParticle[],
  sparks: HitSpark[],
  callouts: FloatingCallout[],
  cameraX: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const p of particles) {
    const px = p.x - cameraX;
    const py = p.y;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;

    if (p.shape === 'icicle') {
      ctx.beginPath();
      ctx.moveTo(px, py - p.size * 1.7);
      ctx.lineTo(px + p.size * 0.65, py);
      ctx.lineTo(px, py + p.size * 1.3);
      ctx.lineTo(px - p.size * 0.65, py);
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'flame') {
      ctx.beginPath();
      ctx.moveTo(px, py - p.size * 1.8);
      ctx.quadraticCurveTo(px + p.size, py, px, py + p.size);
      ctx.quadraticCurveTo(px - p.size, py, px, py - p.size * 1.8);
      ctx.fill();
    } else if (p.shape === 'star') {
      const rOuter = p.size * 1.5;
      const rInner = p.size * 0.35;
      ctx.beginPath();
      ctx.moveTo(px, py - rOuter);
      ctx.lineTo(px + rInner, py - rInner);
      ctx.lineTo(px + rOuter, py);
      ctx.lineTo(px + rInner, py + rInner);
      ctx.lineTo(px, py + rOuter);
      ctx.lineTo(px - rInner, py + rInner);
      ctx.lineTo(px - rOuter, py);
      ctx.lineTo(px - rInner, py - rInner);
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'lightning') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.2, p.size * 0.38);
      ctx.beginPath();
      ctx.moveTo(px - p.size * 0.4, py + p.size * 1.2);
      ctx.lineTo(px + p.size * 0.5, py);
      ctx.lineTo(px - p.size * 0.3, py - p.size * 0.4);
      ctx.lineTo(px + p.size * 0.6, py - p.size * 1.6);
      ctx.stroke();
    } else if (p.shape === 'shadow') {
      ctx.beginPath();
      ctx.moveTo(px, py - p.size * 1.5);
      ctx.lineTo(px + p.size * 0.8, py - p.size * 0.2);
      ctx.lineTo(px - p.size * 0.2, py + p.size * 1.2);
      ctx.lineTo(px - p.size * 0.9, py - p.size * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'petal') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.life * 0.16);
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.4);
      ctx.quadraticCurveTo(p.size * 1.35, -p.size * 0.2, 0, p.size * 1.25);
      ctx.quadraticCurveTo(-p.size * 1.15, -p.size * 0.25, 0, -p.size * 1.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const sp of sparks) {
    const t = sp.frame / sp.maxFrames;
    const alpha = Math.max(0, 1 - t);
    const sx = sp.x - cameraX;
    const sy = sp.y;
    const radius = (26 + t * 72) * sp.scale;
    const dirAngle =
      sp.dirX !== undefined && sp.dirY !== undefined
        ? Math.atan2(sp.dirY, sp.dirX)
        : sp.angle;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = alpha;

    if (sp.type === 'block') {
      // Blocked Hit: Hexagonal Cosmo Guard Barrier + circular ripple + sharp metallic deflect sparks
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = Math.max(1.5, (1 - t) * 4.5);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = Math.max(1.3, (1 - t) * 3.2);
      const hexR = radius * 0.56;
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const ha = (h / 6) * Math.PI * 2 + Math.PI / 6;
        const hx = Math.cos(ha) * hexR;
        const hy = Math.sin(ha) * hexR;
        if (h === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = dirAngle + Math.PI + (i - 2.5) * 0.42 + sp.angle * 0.15;
        const r0 = radius * 0.46;
        const r1 = radius * (0.85 + (i % 2) * 0.25);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }
    } else if (sp.type === 'parry') {
      // Counter Hit / Parry: Dual radiant gold shockwave rings + crisp 4-point star flare
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(2.2, (1 - t) * 6.5);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.4, (1 - t) * 3.8);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.58, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fef9c3';
      const starR = radius * 1.24;
      const starIn = radius * 0.19;
      ctx.beginPath();
      ctx.moveTo(0, -starR);
      ctx.lineTo(starIn, -starIn);
      ctx.lineTo(starR, 0);
      ctx.lineTo(starIn, starIn);
      ctx.lineTo(0, starR);
      ctx.lineTo(-starIn, starIn);
      ctx.lineTo(-starR, 0);
      ctx.lineTo(-starIn, -starIn);
      ctx.closePath();
      ctx.fill();

      ctx.rotate(sp.angle);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      for (let r = 0; r < 12; r++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(radius * 0.26, 0);
        ctx.lineTo(radius * (r % 2 === 0 ? 1.24 : 0.8), 0);
        ctx.stroke();
      }
    } else {
      // Clean Hit (Light / Heavy / Super): Crisp radial anime impact lines + dual shockwave + slash flare
      if (t < 0.5) {
        const flashR = radius * (0.54 - t * 0.45);
        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, Math.max(6, flashR));
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.5, '#fde047');
        coreGrad.addColorStop(0.82, hexAlpha(sp.color, 0.55));
        coreGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(6, flashR), 0, Math.PI * 2);
        ctx.fill();
      }

      if (sp.type === 'heavy' || sp.type === 'super') {
        if (sp.type === 'super') {
          // Outer expanding shockwave ring for 7th Sense / Ultimate impact punch
          ctx.strokeStyle = cachedHexAlpha(sp.color, 0.72);
          ctx.lineWidth = Math.max(1.4, (1 - t) * 4.2);
          ctx.beginPath();
          ctx.arc(0, 0, radius * (0.98 + t * 0.48), 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.strokeStyle = sp.color;
        ctx.lineWidth = Math.max(1.6, (1 - t) * 5.8);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.74, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp white inner shockwave ring
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, (1 - t) * 3.4);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.46, 0, Math.PI * 2);
        ctx.stroke();

        // Elongated anime directional impact cross-flare
        ctx.save();
        ctx.rotate(dirAngle);
        const slashLen = radius * (sp.type === 'super' ? 1.85 : 1.25);
        const slashW = Math.max(2, (1 - t) * (sp.type === 'super' ? 11 : 7));
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-slashLen * 0.65, 0);
        ctx.quadraticCurveTo(0, -slashW, slashLen, 0);
        ctx.quadraticCurveTo(0, slashW, -slashLen * 0.65, 0);
        ctx.closePath();
        ctx.fill();

        if (sp.type === 'super') {
          ctx.rotate(Math.PI * 0.5);
          ctx.fillStyle = cachedHexAlpha('#fef08a', 0.88);
          const crossLen = radius * 1.25;
          const crossW = Math.max(1.5, (1 - t) * 6.5);
          ctx.beginPath();
          ctx.moveTo(-crossLen, 0);
          ctx.quadraticCurveTo(0, -crossW, crossLen, 0);
          ctx.quadraticCurveTo(0, crossW, -crossLen, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      const rays = sp.type === 'super' ? 20 : sp.type === 'heavy' ? 12 : 7;
      for (let r = 0; r < rays; r++) {
        const a = dirAngle + ((r - (rays - 1) * 0.5) / rays) * (Math.PI * 1.65) + sp.angle * 0.2;
        const inner = radius * (0.18 + (r % 2) * 0.08);
        const outer = radius * (r % 2 === 0 ? 1.28 : 0.78);
        ctx.strokeStyle = r % 3 === 0 ? '#ffffff' : r % 2 === 0 ? '#fde047' : sp.color;
        ctx.lineWidth = r % 2 === 0 ? Math.max(1.8, (1 - t) * 4.4) : Math.max(1.1, (1 - t) * 2.6);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  for (const c of callouts) {
    const t = c.frame / c.maxFrames;
    const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
    ctx.globalAlpha = alpha;
    const cx = c.x - cameraX;
    ctx.font = '700 20px "Palatino Linotype", Georgia, serif';
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.94)';
    ctx.lineWidth = 4.5;
    ctx.strokeText(c.text, cx, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, cx, c.y);

    if (c.subtext) {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.strokeText(c.subtext, cx, c.y + 16);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(c.subtext, cx, c.y + 16);
    }
  }
  ctx.restore();
}

function hexAlpha(hex: string, alpha: number): string {
  return cachedHexAlpha(hex, alpha);
}
