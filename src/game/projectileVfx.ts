import { CosmoParticleShape, Projectile, ProjectileStyle } from './types';

// Small cached rgba string lookup so requestAnimationFrame avoids repeated hex parsing & string concat
const RGBA_CACHE = new Map<string, string>();
const MAX_RGBA_CACHE = 512;

export function cachedHexAlpha(hex: string, alpha: number): string {
  const q = Math.round(alpha * 20) * 5; // 5% alpha buckets for high cache hit rate
  const key = `${hex}|${q}`;
  const hit = RGBA_CACHE.get(key);
  if (hit !== undefined) return hit;

  const clean = hex.replace('#', '');
  let out: string;
  if (clean.length !== 6) {
    out = `rgba(255,255,255,${q / 100})`;
  } else {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    out = `rgba(${r},${g},${b},${q / 100})`;
  }
  if (RGBA_CACHE.size >= MAX_RGBA_CACHE) {
    RGBA_CACHE.clear();
  }
  RGBA_CACHE.set(key, out);
  return out;
}

// Precomputed unit-circle trig points for zero-allocation crystal/star/rose polygons
const HEX_COS = [0, 1, 2, 3, 4, 5].map((i) => Math.cos((i * Math.PI) / 3));
const HEX_SIN = [0, 1, 2, 3, 4, 5].map((i) => Math.sin((i * Math.PI) / 3));
const ROSE_PETAL_ANGLES = [0, 1, 2, 3, 4].map((i) => (i * Math.PI * 2) / 5);

const SUPER_PROJECTILE_STYLES = new Set<ProjectileStyle>([
  'pegasus_comet',
  'hundred_dragons',
  'aurora_execution',
  'nebula_storm',
  'solar_flare',
  'cosmo_beam',
  'starlight_ring',
]);

export function isSuperProjectileStyle(style: ProjectileStyle): boolean {
  return SUPER_PROJECTILE_STYLES.has(style);
}

export function getTrailParticleShapeForProjectile(
  style: ProjectileStyle
): CosmoParticleShape {
  switch (style) {
    case 'rose_red':
    case 'rose_white':
    case 'rose_black':
      return 'petal';
    case 'diamond_dust':
    case 'aurora_execution':
    case 'ice_crystal':
      return 'icicle';
    case 'lightning':
    case 'scarlet_needle':
      return 'lightning';
    case 'fire_storm':
    case 'solar_flare':
    case 'pegasus_comet':
      return 'flame';
    case 'starlight_ring':
    case 'arrow':
    case 'spear_lance':
    case 'harp_wave':
    case 'pegasus_meteor':
      return 'star';
    case 'poison_mist':
    case 'spirit_wisp':
    case 'feather_slash':
      return 'shadow';
    default:
      return 'orb';
  }
}

function drawLayeredOrb(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number,
  tailLen: number,
  isComet: boolean
): void {
  // Trailing speed streaks
  const speedGrad = ctx.createLinearGradient(sx, sy, sx - dir * tailLen, sy);
  speedGrad.addColorStop(0, cachedHexAlpha(core, 0.85));
  speedGrad.addColorStop(0.35, cachedHexAlpha(glow, 0.55));
  speedGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = speedGrad;
  ctx.beginPath();
  ctx.moveTo(sx, sy - r * 0.68);
  ctx.quadraticCurveTo(sx - dir * tailLen * 0.45, sy - r * 0.25, sx - dir * tailLen, sy);
  ctx.quadraticCurveTo(sx - dir * tailLen * 0.45, sy + r * 0.25, sx, sy + r * 0.68);
  ctx.closePath();
  ctx.fill();

  // Crisp motion speed lines flanking the orb
  ctx.strokeStyle = cachedHexAlpha(core, 0.72);
  ctx.lineWidth = isComet ? 2.2 : 1.5;
  for (let k = -1; k <= 1; k += 2) {
    const offY = k * r * 0.62;
    const wave = Math.sin(globalFrame * 0.4 + id + k) * 4;
    ctx.beginPath();
    ctx.moveTo(sx - dir * r * 0.3, sy + offY);
    ctx.lineTo(sx - dir * (tailLen * 0.78), sy + offY * 0.4 + wave);
    ctx.stroke();
  }

  // Outer corona ring
  const pulse = 0.92 + 0.1 * Math.sin(globalFrame * 0.38 + id);
  ctx.strokeStyle = cachedHexAlpha(glow, 0.8);
  ctx.lineWidth = isComet ? 3.2 : 2.1;
  ctx.beginPath();
  ctx.arc(sx, sy, r * (isComet ? 1.05 : 0.92) * pulse, 0, Math.PI * 2);
  ctx.stroke();

  if (isComet) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(globalFrame * 0.22 + id);
    ctx.strokeStyle = cachedHexAlpha('#fef08a', 0.85);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.48, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Layered radial plasma sphere
  const sphere = ctx.createRadialGradient(sx + dir * r * 0.16, sy - r * 0.12, r * 0.08, sx, sy, r * 0.88);
  sphere.addColorStop(0, '#ffffff');
  sphere.addColorStop(0.32, core);
  sphere.addColorStop(0.72, cachedHexAlpha(glow, 0.85));
  sphere.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
}

function drawDragonHeadWave(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number,
  isSuper: boolean
): void {
  const segCount = isSuper ? 8 : 6;
  const segStep = isSuper ? 17 : 14;

  // Undulating layered energy body
  ctx.lineCap = 'round';
  ctx.strokeStyle = cachedHexAlpha(glow, 0.65);
  ctx.lineWidth = r * (isSuper ? 1.15 : 0.92);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  for (let s = 1; s <= segCount; s++) {
    const tx = sx - dir * s * segStep;
    const ty = sy + Math.sin(globalFrame * 0.42 + s * 0.85 + id) * (isSuper ? 16 : 10);
    ctx.lineTo(tx, ty);
  }
  ctx.stroke();

  ctx.strokeStyle = cachedHexAlpha(core, 0.92);
  ctx.lineWidth = r * (isSuper ? 0.5 : 0.38);
  ctx.stroke();

  // Flowing mane fins along spine
  ctx.strokeStyle = cachedHexAlpha('#fef08a', 0.78);
  ctx.lineWidth = 2;
  for (let s = 1; s <= 4; s++) {
    const tx = sx - dir * s * segStep;
    const ty = sy + Math.sin(globalFrame * 0.42 + s * 0.85 + id) * (isSuper ? 16 : 10);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - dir * 12, ty - 11);
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - dir * 12, ty + 11);
    ctx.stroke();
  }

  // Sculpted glowing Dragon snout & twin horns
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);

  const headGrad = ctx.createRadialGradient(2, 0, 2, 0, 0, r * 1.25);
  headGrad.addColorStop(0, '#ffffff');
  headGrad.addColorStop(0.42, '#fef08a');
  headGrad.addColorStop(0.85, cachedHexAlpha(glow, 0.85));
  headGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(r * 1.28, -r * 0.08);
  ctx.quadraticCurveTo(r * 0.45, -r * 0.78, -r * 0.72, -r * 0.52);
  ctx.lineTo(-r * 0.35, 0);
  ctx.lineTo(-r * 0.72, r * 0.52);
  ctx.quadraticCurveTo(r * 0.45, r * 0.78, r * 1.28, r * 0.08);
  ctx.closePath();
  ctx.fill();

  // Back-swept dragon horns
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-r * 0.1, -r * 0.42);
  ctx.lineTo(-r * 1.05, -r * 0.98);
  ctx.moveTo(-r * 0.1, r * 0.42);
  ctx.lineTo(-r * 1.05, r * 0.98);
  ctx.stroke();

  // Glowing dragon eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(r * 0.35, -r * 0.18, Math.max(2.5, r * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCosmoBeam(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  const beamLen = 205 + r * 2.5;
  const oscOuter = 1 + Math.sin(globalFrame * 0.44 + id) * 0.16;
  const oscMid = 1 + Math.sin(globalFrame * 0.56 + id + 1.4) * 0.14;
  const beamH = r * 1.24 * oscOuter;
  const midH = r * 0.72 * oscMid;
  const tailX = sx - dir * beamLen;
  const headX = sx + dir * r * 0.58;

  // Layer 1: Outer pulsing glow corona
  const corona = ctx.createLinearGradient(headX, sy, tailX, sy);
  corona.addColorStop(0, cachedHexAlpha(glow, 0.88));
  corona.addColorStop(0.28, cachedHexAlpha(glow, 0.62));
  corona.addColorStop(0.75, cachedHexAlpha(glow, 0.24));
  corona.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.moveTo(headX, sy - beamH * 0.82);
  ctx.lineTo(tailX, sy - beamH * 0.28);
  ctx.lineTo(tailX, sy + beamH * 0.28);
  ctx.lineTo(headX, sy + beamH * 0.82);
  ctx.closePath();
  ctx.fill();

  // Layer 2: Saturated mid-energy channel
  const mid = ctx.createLinearGradient(headX, sy, tailX, sy);
  mid.addColorStop(0, cachedHexAlpha(core, 0.96));
  mid.addColorStop(0.45, cachedHexAlpha(core, 0.8));
  mid.addColorStop(0.85, cachedHexAlpha(glow, 0.36));
  mid.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.moveTo(headX, sy - midH * 0.66);
  ctx.lineTo(sx - dir * beamLen * 0.94, sy - midH * 0.16);
  ctx.lineTo(sx - dir * beamLen * 0.94, sy + midH * 0.16);
  ctx.lineTo(headX, sy + midH * 0.66);
  ctx.closePath();
  ctx.fill();

  // Dual spiraling energy helixes wrapping along the beam axis
  const helixSteps = 12;
  const helixAmp = r * 0.68 * oscOuter;
  for (let strand = 0; strand < 2; strand++) {
    const phaseOff = strand * Math.PI;
    ctx.strokeStyle = strand === 0 ? '#ffffff' : cachedHexAlpha(core, 0.92);
    ctx.lineWidth = strand === 0 ? Math.max(2, r * 0.11) : Math.max(2.6, r * 0.15);
    ctx.beginPath();
    for (let s = 0; s <= helixSteps; s++) {
      const f = s / helixSteps;
      const hx = headX - dir * f * beamLen * 0.9;
      const hy =
        sy +
        Math.sin(f * Math.PI * 3.8 - globalFrame * 0.55 + id + phaseOff) *
          helixAmp *
          (1 - f * 0.58);
      if (s === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.stroke();
  }

  // Layer 3: Bright white-hot core lance
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(4.5, r * 0.42 * oscMid);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx + dir * r * 0.72, sy);
  ctx.lineTo(sx - dir * beamLen * 0.86, sy);
  ctx.stroke();

  // 4 Traveling concentric energy pulse rings along the beam axis
  for (let k = 0; k < 4; k++) {
    const phase = (globalFrame * 0.085 + k * 0.25 + id * 0.13) % 1;
    const rx = sx - dir * (phase * beamLen * 0.78);
    ctx.strokeStyle = cachedHexAlpha(k % 2 === 0 ? '#ffffff' : core, (1 - phase) * 0.92);
    ctx.lineWidth = Math.max(1.6, (1 - phase) * 3.4);
    ctx.beginPath();
    ctx.ellipse(rx, sy, r * 0.3, r * (0.76 + phase * 0.48), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Flaring muzzle burst at origin/lead head (corona sphere + 8 radial spikes)
  const muzzleX = sx + dir * r * 0.28;
  const muzzleR = r * 1.48 * oscOuter;
  const head = ctx.createRadialGradient(muzzleX, sy, 2, muzzleX, sy, muzzleR);
  head.addColorStop(0, '#ffffff');
  head.addColorStop(0.32, core);
  head.addColorStop(0.68, cachedHexAlpha(glow, 0.55));
  head.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.arc(muzzleX, sy, muzzleR, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(muzzleX, sy);
  ctx.rotate(globalFrame * 0.14 + id);
  ctx.strokeStyle = '#ffffff';
  for (let sp = 0; sp < 8; sp++) {
    const a = (sp * Math.PI) / 4;
    const len = sp % 2 === 0 ? r * 1.72 * oscMid : r * 1.08;
    ctx.lineWidth = sp % 2 === 0 ? 2.8 : 1.7;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNebulaChainProjectile(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  const linkCount = 8;
  const linkSpacing = 17;

  // Soft chain aura spine
  ctx.strokeStyle = cachedHexAlpha(glow, 0.55);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  for (let i = 1; i <= linkCount; i++) {
    const lx = sx - dir * i * linkSpacing;
    const ly = sy + Math.sin(globalFrame * 0.45 + i * 0.9 + id) * 7;
    ctx.lineTo(lx, ly);
  }
  ctx.stroke();

  // Alternating segmented metallic oval links
  for (let i = 0; i <= linkCount; i++) {
    const lx = sx - dir * i * linkSpacing;
    const ly = sy + Math.sin(globalFrame * 0.45 + i * 0.9 + id) * 7;
    const prevX = sx - dir * (i - 1) * linkSpacing;
    const prevY = sy + Math.sin(globalFrame * 0.45 + (i - 1) * 0.9 + id) * 7;
    const ang = Math.atan2(ly - prevY, lx - prevX);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    const flat = i % 2 === 0;
    ctx.strokeStyle = flat ? '#f8fafc' : core;
    ctx.lineWidth = flat ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, flat ? 9 : 6, flat ? 4.8 : 2.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Andromeda Circular/Spiked Chain tip (ornate rounded crescent + spike, NOT a flat triangle)
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = cachedHexAlpha(glow, 0.72);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, -Math.PI * 0.85, Math.PI * 0.85);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Forward hooked chain spike
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(r * 1.18, 0);
  ctx.quadraticCurveTo(r * 0.55, -r * 0.36, r * 0.25, -r * 0.55);
  ctx.lineTo(r * 0.42, 0);
  ctx.lineTo(r * 0.25, r * 0.55);
  ctx.quadraticCurveTo(r * 0.55, r * 0.36, r * 1.18, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNebulaStorm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  ctx.save();
  ctx.translate(sx, sy);

  // Swirling cosmic vortex arms
  for (let arm = 0; arm < 4; arm++) {
    const baseA = globalFrame * 0.19 + (arm * Math.PI) / 2 + id;
    ctx.strokeStyle = arm % 2 === 0 ? core : cachedHexAlpha(glow, 0.9);
    ctx.lineWidth = arm % 2 === 0 ? 3.2 : 2.2;
    ctx.beginPath();
    for (let s = 0; s <= 10; s++) {
      const f = s / 10;
      const rad = r * (0.28 + f * 1.05);
      const a = baseA + f * 2.1;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad * 0.65;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Eye of the storm
  const eye = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.72);
  eye.addColorStop(0, '#ffffff');
  eye.addColorStop(0.5, core);
  eye.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eye;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoseProjectile(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  variant: 'red' | 'white' | 'black',
  globalFrame: number,
  id: number
): void {
  const outerCol =
    variant === 'white'
      ? '#f8fafc'
      : variant === 'black'
      ? '#312e81'
      : '#f43f5e';
  const midCol =
    variant === 'white'
      ? '#fda4af'
      : variant === 'black'
      ? '#eab308'
      : '#fb7185';
  const coreCol =
    variant === 'white'
      ? '#e11d48'
      : variant === 'black'
      ? '#fef08a'
      : '#ffe4e6';
  const trailCol =
    variant === 'white'
      ? '#ffe4e6'
      : variant === 'black'
      ? '#a855f7'
      : '#fb7185';

  // Silky petal wake ribbon
  const wakeLen = 96;
  const wake = ctx.createLinearGradient(sx, sy, sx - dir * wakeLen, sy);
  wake.addColorStop(0, cachedHexAlpha(trailCol, 0.72));
  wake.addColorStop(0.55, cachedHexAlpha(outerCol, 0.32));
  wake.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wake;
  ctx.beginPath();
  ctx.moveTo(sx, sy - r * 0.48);
  ctx.quadraticCurveTo(
    sx - dir * wakeLen * 0.5,
    sy + Math.sin(globalFrame * 0.35 + id) * 14,
    sx - dir * wakeLen,
    sy
  );
  ctx.quadraticCurveTo(
    sx - dir * wakeLen * 0.5,
    sy - r * 0.3 + Math.sin(globalFrame * 0.35 + id) * 14,
    sx,
    sy + r * 0.48
  );
  ctx.closePath();
  ctx.fill();

  // Drifting trailing petals
  for (let p = 1; p <= 3; p++) {
    const px = sx - dir * p * 24;
    const py = sy + Math.sin(globalFrame * 0.3 + p * 1.4 + id) * (8 + p * 2.5);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(globalFrame * 0.22 + p * 1.7 + id);
    ctx.fillStyle = p % 2 === 0 ? midCol : outerCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Spinning layered rose blossom
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(globalFrame * 0.2 + id);

  // Outer 5 petals
  ctx.fillStyle = outerCol;
  for (let i = 0; i < 5; i++) {
    const a = ROSE_PETAL_ANGLES[i];
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 0.48, 0, r * 0.5, r * 0.36, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Inner rotated 5 petals
  ctx.rotate(0.62);
  ctx.fillStyle = midCol;
  for (let i = 0; i < 5; i++) {
    const a = ROSE_PETAL_ANGLES[i];
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 0.28, 0, r * 0.34, r * 0.24, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bud core spiral
  ctx.fillStyle = coreCol;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0.4, Math.PI * 1.65);
  ctx.stroke();

  ctx.restore();
}

function drawHarpWave(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  // Vibrating glowing harmonic chords trailing behind
  const chordLen = 110;
  for (let s = -1; s <= 1; s++) {
    ctx.strokeStyle = s === 0 ? '#ffffff' : cachedHexAlpha(s < 0 ? core : glow, 0.85);
    ctx.lineWidth = s === 0 ? 2.6 : 1.9;
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) {
      const f = k / 10;
      const px = sx - dir * f * chordLen;
      const env = Math.sin(f * Math.PI);
      const py =
        sy +
        s * r * 0.42 +
        Math.sin(globalFrame * 0.65 + k * 1.1 + id + s * 1.5) * env * 9;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Expanding sonic crescent arcs leading forward
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  for (let a = 0; a < 3; a++) {
    const arcR = r * (0.55 + a * 0.32);
    ctx.strokeStyle = a === 2 ? '#ffffff' : cachedHexAlpha(a === 1 ? core : glow, 0.9);
    ctx.lineWidth = a === 2 ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.arc(-r * 0.25 + a * 5, 0, arcR, -0.95, 0.95);
    ctx.stroke();
  }

  // Stylized glowing eighth note glyph inside the wave
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(-2, 4, 4.5, 3.3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(2, 3);
  ctx.lineTo(2, -10);
  ctx.quadraticCurveTo(9, -8, 10, -2);
  ctx.stroke();
  ctx.restore();
}

function drawEnergyArrow(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  // Reserved STRICTLY for true bow/arrow saints (Aiolos & Artemis)
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);

  const shaftLen = Math.max(66, r * 3.1);
  // Solar/Lunar wake
  const wake = ctx.createLinearGradient(r * 1.4, 0, -shaftLen * 1.25, 0);
  wake.addColorStop(0, '#ffffff');
  wake.addColorStop(0.25, cachedHexAlpha(core, 0.9));
  wake.addColorStop(0.7, cachedHexAlpha(glow, 0.42));
  wake.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wake;
  ctx.beginPath();
  ctx.moveTo(r * 1.35, 0);
  ctx.lineTo(-shaftLen * 1.25, -r * 0.48);
  ctx.lineTo(-shaftLen * 0.95, 0);
  ctx.lineTo(-shaftLen * 1.25, r * 0.48);
  ctx.closePath();
  ctx.fill();

  // Glowing feathered fletching
  ctx.strokeStyle = core;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-shaftLen * 0.72, 0);
  ctx.lineTo(-shaftLen * 0.96, -r * 0.45);
  ctx.moveTo(-shaftLen * 0.72, 0);
  ctx.lineTo(-shaftLen * 0.96, r * 0.45);
  ctx.moveTo(-shaftLen * 0.56, 0);
  ctx.lineTo(-shaftLen * 0.78, -r * 0.36);
  ctx.moveTo(-shaftLen * 0.56, 0);
  ctx.lineTo(-shaftLen * 0.78, r * 0.36);
  ctx.stroke();

  // Energy shaft
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-shaftLen * 0.88, 0);
  ctx.lineTo(r * 0.85, 0);
  ctx.stroke();

  // Razor-sharp Sagittarius / Lunar broadhead
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(r * 1.48, 0);
  ctx.lineTo(r * 0.25, -r * 0.48);
  ctx.lineTo(r * 0.48, 0);
  ctx.lineTo(r * 0.25, r * 0.48);
  ctx.closePath();
  ctx.fill();

  // Subtle shimmering halo ring around arrowhead
  const ringR = r * (0.48 + 0.14 * Math.sin(globalFrame * 0.45 + id));
  ctx.strokeStyle = cachedHexAlpha(glow, 0.85);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(r * 0.32, 0, ringR * 0.35, ringR, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawIceCrystal(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number,
  isSuper: boolean
): void {
  const tailLen = isSuper ? 148 : 94;
  const mist = ctx.createLinearGradient(sx, sy, sx - dir * tailLen, sy);
  mist.addColorStop(0, cachedHexAlpha(core, 0.9));
  mist.addColorStop(0.45, cachedHexAlpha(glow, 0.52));
  mist.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mist;
  ctx.beginPath();
  ctx.moveTo(sx, sy - r * 0.72);
  ctx.lineTo(sx - dir * tailLen, sy);
  ctx.lineTo(sx, sy + r * 0.72);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(globalFrame * 0.14 + id);

  // Translucent hexagonal diamond body
  ctx.fillStyle = cachedHexAlpha(glow, 0.48);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = isSuper ? 2.6 : 1.9;
  const hexR = r * (isSuper ? 0.98 : 0.82);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const px = HEX_COS[i] * hexR;
    const py = HEX_SIN[i] * hexR;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6-point snowflake facets & cross ticks
  const arm = r * (isSuper ? 1.28 : 1.05);
  ctx.lineWidth = isSuper ? 2.8 : 2.0;
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    ctx.moveTo(arm * 0.62, -r * 0.22);
    ctx.lineTo(arm * 0.78, 0);
    ctx.lineTo(arm * 0.62, r * 0.22);
    ctx.moveTo(-arm * 0.62, -r * 0.22);
    ctx.lineTo(-arm * 0.78, 0);
    ctx.lineTo(-arm * 0.62, r * 0.22);
    ctx.stroke();
  }

  ctx.fillStyle = '#f0f9ff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  const segs = 7;
  const span = 128;

  // Dual electric arcs snapping forward
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? cachedHexAlpha(glow, 0.92) : '#ffffff';
    ctx.lineWidth = pass === 0 ? Math.max(5.5, r * 0.42) : Math.max(2.1, r * 0.14);
    ctx.lineJoin = 'bevel';
    ctx.beginPath();
    ctx.moveTo(sx + dir * r * 0.7, sy);
    for (let s = 1; s <= segs; s++) {
      const f = s / segs;
      const jitter =
        Math.sin(globalFrame * 1.6 + s * 3.1 + id * 2.3 + pass * 1.2) *
        (1 - f * 0.35) *
        r *
        0.72;
      ctx.lineTo(sx + dir * (r * 0.65 - f * span), sy + jitter);
    }
    ctx.stroke();
  }

  // Leading electric discharge orb
  const orb = ctx.createRadialGradient(sx + dir * r * 0.3, sy, 2, sx + dir * r * 0.3, sy, r * 0.95);
  orb.addColorStop(0, '#ffffff');
  orb.addColorStop(0.55, cachedHexAlpha(core, 0.92));
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(sx + dir * r * 0.3, sy, r * 0.95, 0, Math.PI * 2);
  ctx.fill();
}

function drawFireStorm(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  const tailLen = 116;
  // Roaring flame ribbon wake
  const fireGrad = ctx.createLinearGradient(sx + dir * r, sy, sx - dir * tailLen, sy);
  fireGrad.addColorStop(0, '#fef9c3');
  fireGrad.addColorStop(0.32, cachedHexAlpha(core, 0.92));
  fireGrad.addColorStop(0.7, cachedHexAlpha(glow, 0.65));
  fireGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fireGrad;
  ctx.beginPath();
  ctx.moveTo(sx + dir * r * 0.9, sy);
  const w1 = Math.sin(globalFrame * 0.55 + id) * r * 0.35;
  const w2 = Math.cos(globalFrame * 0.45 + id) * r * 0.35;
  ctx.bezierCurveTo(
    sx + dir * r * 0.2,
    sy - r * 1.15 + w1,
    sx - dir * tailLen * 0.55,
    sy - r * 0.72 + w2,
    sx - dir * tailLen,
    sy
  );
  ctx.bezierCurveTo(
    sx - dir * tailLen * 0.55,
    sy + r * 0.72 - w1,
    sx + dir * r * 0.2,
    sy + r * 1.15 - w2,
    sx + dir * r * 0.9,
    sy
  );
  ctx.closePath();
  ctx.fill();

  // White-hot licking inner tongues
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.72, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(sx + dir * r * 0.14, sy, r * 0.36, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBladeSlash(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);

  // Outer energy crescent wake
  const grad = ctx.createLinearGradient(r * 0.9, 0, -r * 1.8, 0);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, cachedHexAlpha(core, 0.92));
  grad.addColorStop(0.78, cachedHexAlpha(glow, 0.55));
  grad.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(-r * 0.65, 0, r * 1.48, -1.05, 1.05);
  ctx.arc(-r * 1.05, 0, r * 1.15, 0.95, -0.95, true);
  ctx.closePath();
  ctx.fill();

  // Crisp glowing leading razor edge
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(-r * 0.65, 0, r * 1.46, -0.98, 0.98);
  ctx.stroke();

  ctx.restore();
}

function drawFeatherSlash(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(globalFrame * 0.25 + id) * 0.14);

  // Winged slipstream
  const wake = ctx.createLinearGradient(r, 0, -r * 3.1, 0);
  wake.addColorStop(0, cachedHexAlpha(core, 0.85));
  wake.addColorStop(0.55, cachedHexAlpha(glow, 0.42));
  wake.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wake;
  ctx.beginPath();
  ctx.moveTo(r * 0.9, 0);
  ctx.lineTo(-r * 3.1, -r * 0.52);
  ctx.lineTo(-r * 2.5, 0);
  ctx.lineTo(-r * 3.1, r * 0.52);
  ctx.closePath();
  ctx.fill();

  // 3 stacked razor plume feathers
  for (let k = -1; k <= 1; k++) {
    ctx.save();
    ctx.translate(k * -6, k * r * 0.32);
    ctx.rotate(k * 0.18);
    ctx.fillStyle = k === 0 ? '#ffffff' : core;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.quadraticCurveTo(0, -r * 0.34, -r * 1.15, 0);
    ctx.quadraticCurveTo(0, r * 0.34, r * 1.15, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = cachedHexAlpha(glow, 0.9);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r * 1.0, 0);
    ctx.lineTo(r * 1.0, 0);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawPoisonMist(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  // Billowing toxic / hypnotic miasma puffs
  for (let k = 0; k < 4; k++) {
    const offX = -dir * k * r * 0.52;
    const offY = Math.sin(globalFrame * 0.22 + k * 1.6 + id) * r * 0.32;
    const puffR = r * (0.98 - k * 0.14);
    const puff = ctx.createRadialGradient(
      sx + offX,
      sy + offY,
      2,
      sx + offX,
      sy + offY,
      puffR
    );
    puff.addColorStop(0, cachedHexAlpha(k === 0 ? core : glow, 0.72));
    puff.addColorStop(0.55, cachedHexAlpha(glow, 0.36));
    puff.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = puff;
    ctx.beginPath();
    ctx.arc(sx + offX, sy + offY, puffR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sharp venom bubbles / droplets inside cloud
  ctx.fillStyle = core;
  for (let b = 0; b < 3; b++) {
    const bx = sx - dir * b * 14 + Math.cos(globalFrame * 0.3 + b + id) * 6;
    const by = sy + Math.sin(globalFrame * 0.35 + b * 2.1 + id) * r * 0.45;
    ctx.beginPath();
    ctx.arc(bx, by, 3.2 - b * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShockwave(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);

  // Stacked kinetic pressure rings
  for (let k = 0; k < 3; k++) {
    const shift = -k * 16;
    const scaleY = 1.25 - k * 0.18;
    const alpha = 0.92 - k * 0.25;
    ctx.strokeStyle = k === 0 ? '#ffffff' : cachedHexAlpha(glow, alpha);
    ctx.lineWidth = k === 0 ? 4.4 : 2.8;
    ctx.beginPath();
    ctx.ellipse(shift, 0, r * 0.42, r * scaleY, 0, -Math.PI * 0.65, Math.PI * 0.65);
    ctx.stroke();
  }

  // Ground dust/energy echo streaks
  const pulse = 0.8 + 0.2 * Math.sin(globalFrame * 0.4 + id);
  ctx.fillStyle = cachedHexAlpha(core, 0.72 * pulse);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.58, r * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpiritWisp(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  // Spectral drifting soul tail
  ctx.strokeStyle = cachedHexAlpha(glow, 0.75);
  ctx.lineWidth = r * 0.58;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  for (let s = 1; s <= 5; s++) {
    const tx = sx - dir * s * 15;
    const ty = sy + Math.sin(globalFrame * 0.34 + s * 1.1 + id) * (8 + s * 1.6);
    ctx.lineTo(tx, ty);
  }
  ctx.stroke();

  // Eerie ghostly head with inner flame core
  const wispGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, r * 1.05);
  wispGrad.addColorStop(0, '#ffffff');
  wispGrad.addColorStop(0.42, core);
  wispGrad.addColorStop(0.82, cachedHexAlpha(glow, 0.55));
  wispGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wispGrad;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Twin spectral eye slits
  ctx.fillStyle = cachedHexAlpha('#0f172a', 0.55);
  ctx.beginPath();
  ctx.ellipse(sx + dir * r * 0.22, sy - r * 0.14, 3.2, 1.8, -0.3 * dir, 0, Math.PI * 2);
  ctx.ellipse(sx - dir * r * 0.12, sy - r * 0.14, 3.2, 1.8, 0.3 * dir, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpearLance(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);

  const shaftLen = Math.max(82, r * 3.8);
  const aura = ctx.createLinearGradient(r * 1.3, 0, -shaftLen, 0);
  aura.addColorStop(0, '#ffffff');
  aura.addColorStop(0.32, cachedHexAlpha(core, 0.85));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.moveTo(r * 1.3, 0);
  ctx.lineTo(-shaftLen, -r * 0.42);
  ctx.lineTo(-shaftLen, r * 0.42);
  ctx.closePath();
  ctx.fill();

  // Energy shaft
  ctx.strokeStyle = core;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-shaftLen * 0.92, 0);
  ctx.lineTo(r * 0.55, 0);
  ctx.stroke();

  // Cross-guard / Trident tines hint
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(r * 0.15, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.55, -r * 0.35, r * 0.85, -r * 0.42);
  ctx.moveTo(r * 0.15, r * 0.48);
  ctx.quadraticCurveTo(r * 0.55, r * 0.35, r * 0.85, r * 0.42);
  ctx.stroke();

  // Long diamond spearhead
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(r * 1.65, 0);
  ctx.lineTo(r * 0.3, -r * 0.32);
  ctx.lineTo(-r * 0.05, 0);
  ctx.lineTo(r * 0.3, r * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStarlightRing(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(globalFrame * 0.16 + id);

  // Outer celestial halo ring
  ctx.strokeStyle = cachedHexAlpha(glow, 0.92);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
  ctx.stroke();

  // Tilted orbital ring
  ctx.strokeStyle = cachedHexAlpha(core, 0.9);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.32, r * 0.44, 0.45, 0, Math.PI * 2);
  ctx.stroke();

  // 4-point star flare core
  ctx.fillStyle = '#ffffff';
  const sOut = r * 0.92;
  const sIn = r * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, -sOut);
  ctx.lineTo(sIn, -sIn);
  ctx.lineTo(sOut, 0);
  ctx.lineTo(sIn, sIn);
  ctx.lineTo(0, sOut);
  ctx.lineTo(-sIn, sIn);
  ctx.lineTo(-sOut, 0);
  ctx.lineTo(-sIn, -sIn);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawScarletNeedle(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  dir: number,
  core: string,
  glow: string
): void {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dir, 1);

  const len = Math.max(74, r * 3.4);
  const beam = ctx.createLinearGradient(r * 1.4, 0, -len, 0);
  beam.addColorStop(0, '#ffffff');
  beam.addColorStop(0.25, core);
  beam.addColorStop(0.65, cachedHexAlpha(glow, 0.72));
  beam.addColorStop(1, 'rgba(0,0,0,0)');

  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(r * 1.5, 0);
  ctx.lineTo(-len, -r * 0.24);
  ctx.lineTo(-len, r * 0.24);
  ctx.closePath();
  ctx.fill();

  // Razor-thin piercing needle core
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-len * 0.85, 0);
  ctx.lineTo(r * 1.55, 0);
  ctx.stroke();

  // Crossed crimson star flare at impact tip
  ctx.strokeStyle = core;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(r * 0.9, -r * 0.55);
  ctx.lineTo(r * 0.9, r * 0.55);
  ctx.stroke();

  ctx.restore();
}

function drawSolarFlare(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  core: string,
  glow: string,
  globalFrame: number,
  id: number
): void {
  const pulse = 1 + Math.sin(globalFrame * 0.34 + id) * 0.14;
  ctx.save();
  ctx.translate(sx, sy);

  // Layer 1: Outer pulsing solar corona halo
  const outer = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.9 * pulse);
  outer.addColorStop(0, cachedHexAlpha(core, 0.85));
  outer.addColorStop(0.45, cachedHexAlpha(glow, 0.52));
  outer.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(globalFrame * 0.12 + id);

  // 12-spike pulsing corona burst
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const isMajor = i % 3 === 0;
    const len = r * (isMajor ? 1.82 : i % 2 === 0 ? 1.42 : 1.08) * pulse;
    ctx.strokeStyle = isMajor ? '#ffffff' : cachedHexAlpha(core, 0.94);
    ctx.lineWidth = isMajor ? 3.2 : 2.1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }

  // Layer 2: Saturated eclipse ring + inner counter-ring
  ctx.strokeStyle = cachedHexAlpha(glow, 0.94);
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98 * pulse, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = cachedHexAlpha(core, 0.92);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.34 * pulse, r * 0.42, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  // Layer 3: White-hot solar core
  const orb = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 0.94);
  orb.addColorStop(0, '#ffffff');
  orb.addColorStop(0.38, core);
  orb.addColorStop(0.82, cachedHexAlpha(glow, 0.65));
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderProjectileEffects(
  ctx: CanvasRenderingContext2D,
  projectiles: Projectile[],
  cameraX: number,
  globalFrame: number
): void {
  if (projectiles.length === 0) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < projectiles.length; i++) {
    const pr = projectiles[i];
    const sx = pr.x - cameraX;
    const sy = pr.y;
    const dir = pr.vx >= 0 ? 1 : -1;
    const r = pr.radius;

    // Soft additive base halo behind every projectile
    const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, r * 2.15);
    glow.addColorStop(0, cachedHexAlpha(pr.colorCore, 0.85));
    glow.addColorStop(0.45, cachedHexAlpha(pr.colorGlow, 0.62));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 2.15, 0, Math.PI * 2);
    ctx.fill();

    switch (pr.style) {
      case 'hundred_dragons':
        drawDragonHeadWave(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, true);
        break;
      case 'dragon_wave':
        drawDragonHeadWave(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, false);
        break;
      case 'diamond_dust':
        drawIceCrystal(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, false);
        break;
      case 'aurora_execution':
        drawIceCrystal(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, true);
        break;
      case 'ice_crystal':
        drawIceCrystal(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, false);
        break;
      case 'nebula_chain':
        drawNebulaChainProjectile(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'nebula_storm':
        drawNebulaStorm(ctx, sx, sy, r, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'pegasus_comet':
        drawLayeredOrb(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, 134, true);
        break;
      case 'pegasus_meteor':
        drawLayeredOrb(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, 98, false);
        break;
      case 'cosmo_beam':
        drawCosmoBeam(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'rose_red':
        drawRoseProjectile(ctx, sx, sy, r, dir, 'red', globalFrame, pr.id);
        break;
      case 'rose_white':
        drawRoseProjectile(ctx, sx, sy, r, dir, 'white', globalFrame, pr.id);
        break;
      case 'rose_black':
        drawRoseProjectile(ctx, sx, sy, r, dir, 'black', globalFrame, pr.id);
        break;
      case 'harp_wave':
        drawHarpWave(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'arrow':
        // STRICTLY for true bow/arrow saints (Aiolos & Artemis)
        drawEnergyArrow(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'lightning':
        drawLightningBolt(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'fire_storm':
        drawFireStorm(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'blade_slash':
        drawBladeSlash(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow);
        break;
      case 'feather_slash':
        drawFeatherSlash(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'poison_mist':
        drawPoisonMist(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'shockwave':
        drawShockwave(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'spirit_wisp':
        drawSpiritWisp(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'spear_lance':
        drawSpearLance(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow);
        break;
      case 'starlight_ring':
        drawStarlightRing(ctx, sx, sy, r, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'scarlet_needle':
        drawScarletNeedle(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow);
        break;
      case 'solar_flare':
        drawSolarFlare(ctx, sx, sy, r, pr.colorCore, pr.colorGlow, globalFrame, pr.id);
        break;
      case 'cosmo_orb':
      default:
        // Safe non-arrow default: crisp layered Cosmo energy sphere
        drawLayeredOrb(ctx, sx, sy, r, dir, pr.colorCore, pr.colorGlow, globalFrame, pr.id, 92, false);
        break;
    }
  }

  ctx.restore();
}
