import { CosmoParticleShape, SeiyaClothId } from './types';

export type SeiyaOverlayType =
  | 'none'
  | 'cape'
  | 'wings_gold'
  | 'wings_divine'
  | 'wings_olympus';

type Rgb = [number, number, number];

export interface SeiyaClothConfig {
  id: SeiyaClothId;
  name: string;
  shortLabel: string;
  arcLabel: string;
  swatchArmor: string;
  swatchCloth: string;
  cosmoCore: string;
  cosmoGlow: string;
  particleShape: CosmoParticleShape;
  overlay: SeiyaOverlayType;
  // Multi-stop metallic/fabric color ramps (shadow -> mid -> highlight)
  armorRamp?: string[];
  clothRamp?: string[];
  goldRamp?: string[];
  auraRamp?: string[];
}

export const SEIYA_CLOTHS: Record<SeiyaClothId, SeiyaClothConfig> = {
  v1: {
    id: 'v1',
    name: 'Pegasus V1 (Standard)',
    shortLabel: 'V1 Classic',
    arcLabel: 'Sanctuary Arc',
    swatchArmor: '#dbeafe',
    swatchCloth: '#b91c1c',
    cosmoCore: '#e0f2fe',
    cosmoGlow: '#38bdf8',
    particleShape: 'orb',
    overlay: 'none',
  },
  v2_v3: {
    id: 'v2_v3',
    name: 'Pegasus V2 / V3 Chrome',
    shortLabel: 'V2 / V3',
    arcLabel: 'Poseidon / Hades',
    swatchArmor: '#bae6fd',
    swatchCloth: '#9f1239',
    cosmoCore: '#e0f2fe',
    cosmoGlow: '#0ea5e9',
    particleShape: 'orb',
    overlay: 'none',
    armorRamp: ['#466289', '#8bb4e6', '#dbeafe', '#ffffff'],
    clothRamp: ['#3b0714', '#881337', '#be123c', '#e11d48'],
    goldRamp: ['#92400e', '#eab308', '#fef08a'],
    auraRamp: ['#0284c7', '#38bdf8', '#e0f2fe'],
  },
  odin: {
    id: 'odin',
    name: 'Odin Robe',
    shortLabel: 'Odin Robe',
    arcLabel: 'Asgard Arc',
    swatchArmor: '#38bdf8',
    swatchCloth: '#1e293b',
    cosmoCore: '#ecfeff',
    cosmoGlow: '#22d3ee',
    particleShape: 'icicle',
    overlay: 'cape',
    armorRamp: ['#173673', '#2563eb', '#38bdf8', '#e0f7ff'],
    clothRamp: ['#0b132b', '#172554', '#1e3a8a', '#334155'],
    goldRamp: ['#0891b2', '#67e8f9', '#ffffff'],
    auraRamp: ['#0891b2', '#22d3ee', '#ecfeff'],
  },
  sagittarius: {
    id: 'sagittarius',
    name: 'Sagittarius Gold Cloth',
    shortLabel: 'Sagittarius',
    arcLabel: 'Gold Saint',
    swatchArmor: '#F1C40F',
    swatchCloth: '#991b1b',
    cosmoCore: '#FEE180',
    cosmoGlow: '#F1C40F',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#7c3208', '#E67E22', '#F1C40F', '#FEE180'],
    clothRamp: ['#450a0a', '#7f1d1d', '#b91c1c', '#dc2626'],
    goldRamp: ['#92400e', '#F1C40F', '#FEE180'],
    auraRamp: ['#E67E22', '#F1C40F', '#FEE180'],
  },
  divine: {
    id: 'divine',
    name: 'Divine God Cloth',
    shortLabel: 'Divine Cloth',
    arcLabel: 'Hades Elysion',
    swatchArmor: '#f8fafc',
    swatchCloth: '#6b21a8',
    cosmoCore: '#ffffff',
    cosmoGlow: '#93c5fd',
    particleShape: 'star',
    overlay: 'wings_divine',
    armorRamp: ['#7e8ba3', '#cbd5e1', '#f1f5f9', '#ffffff'],
    clothRamp: ['#3b0764', '#6b21a8', '#881337', '#be185d'],
    goldRamp: ['#b45309', '#fbbf24', '#fef9c3'],
    auraRamp: ['#60a5fa', '#bae6fd', '#ffffff'],
  },
  olympus: {
    id: 'olympus',
    name: 'Olympus Armor',
    shortLabel: 'Olympus',
    arcLabel: 'Zeus Arc',
    swatchArmor: '#e0e7ff',
    swatchCloth: '#312e81',
    cosmoCore: '#fef08a',
    cosmoGlow: '#818cf8',
    particleShape: 'lightning',
    overlay: 'wings_olympus',
    armorRamp: ['#4f46e5', '#94a3b8', '#e0e7ff', '#ffffff'],
    clothRamp: ['#130f40', '#1e1b4b', '#312e81', '#4338ca'],
    goldRamp: ['#ca8a04', '#facc15', '#fef9c3'],
    auraRamp: ['#4f46e5', '#818cf8', '#fef08a'],
  },
  black_pegasus: {
    id: 'black_pegasus',
    name: 'Black Pegasus',
    shortLabel: 'Black Pegasus',
    arcLabel: 'Shadow Saint',
    swatchArmor: '#334155',
    swatchCloth: '#0f172a',
    cosmoCore: '#d8b4fe',
    cosmoGlow: '#9333ea',
    particleShape: 'shadow',
    overlay: 'none',
    armorRamp: ['#090d16', '#1e293b', '#334155', '#64748b'],
    clothRamp: ['#050814', '#0f172a', '#172554', '#1e3a8a'],
    goldRamp: ['#4c1d95', '#7e22ce', '#c084fc'],
    auraRamp: ['#3b0764', '#9333ea', '#e9d5ff'],
  },
};

export const SEIYA_CLOTH_LIST: SeiyaClothConfig[] = [
  SEIYA_CLOTHS.v1,
  SEIYA_CLOTHS.v2_v3,
  SEIYA_CLOTHS.odin,
  SEIYA_CLOTHS.sagittarius,
  SEIYA_CLOTHS.divine,
  SEIYA_CLOTHS.olympus,
  SEIYA_CLOTHS.black_pegasus,
];

export function isSeiyaClothId(id?: string): id is SeiyaClothId {
  return Boolean(id && id in SEIYA_CLOTHS);
}

export function getSeiyaClothConfig(id?: string): SeiyaClothConfig {
  if (id && isSeiyaClothId(id)) return SEIYA_CLOTHS[id];
  return SEIYA_CLOTHS.v1;
}

const hexRgbCache = new Map<string, Rgb>();

function parseHex(hex: string): Rgb {
  const cached = hexRgbCache.get(hex);
  if (cached) return cached;
  const clean = hex.replace('#', '');
  const rgb: Rgb = [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
  hexRgbCache.set(hex, rgb);
  return rgb;
}

function sampleRamp(ramp: Rgb[], tRaw: number): Rgb {
  const t = Math.max(0, Math.min(1, tRaw));
  const scaled = t * (ramp.length - 1);
  const idx = Math.min(ramp.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = ramp[idx];
  const b = ramp[idx + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * frac),
    Math.round(a[1] + (b[1] - a[1]) * frac),
    Math.round(a[2] + (b[2] - a[2]) * frac),
  ];
}

/**
 * Offscreen Pixel-Replacement Shader:
 * Classifies each pixel by HSL/channel separation (armor silver, crimson undersuit,
 * gold trim, baked blue Cosmo aura, while preserving skin, hair, eyes, and dark ink lines)
 * and maps luminance smoothly through the variant's multi-stop metallic/cloth color ramps.
 */
export function recolorSpriteCanvas(
  source: HTMLCanvasElement,
  cloth: SeiyaClothConfig
): HTMLCanvasElement {
  if (cloth.id === 'v1') return source;

  const w = source.width;
  const h = source.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;

  const sctx = source.getContext('2d');
  const octx = out.getContext('2d');
  if (!sctx || !octx) return source;

  const imgData = sctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const armorRamp = cloth.armorRamp?.map(parseHex);
  const clothRamp = cloth.clothRamp?.map(parseHex);
  const goldRamp = cloth.goldRamp?.map(parseHex);
  const auraRamp = cloth.auraRamp?.map(parseHex);

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 6) continue;

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = rn > gn ? (rn > bn ? rn : bn) : gn > bn ? gn : bn;
    const min = rn < gn ? (rn < bn ? rn : bn) : gn < bn ? gn : bn;
    const d = max - min;
    const l = (max + min) * 0.5;
    const s = d === 0 ? 0 : l > 0.5 ? d / (2 - max - min) : d / (max + min);

    let hue = 0;
    if (d !== 0) {
      if (max === rn) hue = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
      else if (max === gn) hue = ((bn - rn) / d + 2) * 60;
      else hue = ((rn - gn) / d + 4) * 60;
    }

    // 1. Baked Cyan/Blue Cosmo Aura (A3, A5, A7 flames & glow)
    if (auraRamp && hue >= 170 && hue <= 235 && s >= 0.4 && b - r >= 22) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.35) / 0.58)), 0.92);
      const [nr, ng, nb] = sampleRamp(auraRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 2. Existing Gold Crown/Belt Crest
    if (goldRamp && hue >= 33 && hue <= 64 && s >= 0.35 && l >= 0.28 && r > b + 24) {
      const t = (l - 0.28) / 0.56;
      const [nr, ng, nb] = sampleRamp(goldRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 3. Red Undersuit & Armbands (g ≈ b cleanly isolates red suit from warm skin)
    if (
      clothRamp &&
      r - (g > b ? g : b) >= 18 &&
      Math.abs(g - b) <= 24 &&
      (hue >= 328 || hue <= 14) &&
      s >= 0.2
    ) {
      const t = (l - 0.14) / 0.42;
      const [nr, ng, nb] = sampleRamp(clothRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 4. Silver / White Bronze Armor Plates (preserves dark ink outlines l<0.21 & neutral eye sclera)
    if (
      armorRamp &&
      l >= 0.21 &&
      !(l > 0.96 && r >= b) &&
      ((hue >= 175 && hue <= 255 && s <= 0.45) || s <= 0.14)
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.22) / 0.72)), 0.9);
      const [nr, ng, nb] = sampleRamp(armorRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
    }
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}
