import { CosmoParticleShape, HyogaClothId } from './types';

export type HyogaOverlayType =
  | 'none'
  | 'frost_crest'
  | 'wings_hyoga_divine'
  | 'wings_hyoga_olympus';

type Rgb = [number, number, number];

export interface HyogaClothConfig {
  id: HyogaClothId;
  name: string;
  shortLabel: string;
  arcLabel: string;
  overlayLabel: string;
  swatchArmor: string;
  swatchCloth: string;
  cosmoCore: string;
  cosmoGlow: string;
  particleShape: CosmoParticleShape;
  overlay: HyogaOverlayType;
  armorRamp?: string[];
  trimRamp?: string[];
  auraRamp?: string[];
}

export const HYOGA_CLOTHS: Record<HyogaClothId, HyogaClothConfig> = {
  v1: {
    id: 'v1',
    name: 'Cygnus V1 (Standard)',
    shortLabel: 'V1 Classic',
    arcLabel: 'Sanctuary Arc',
    overlayLabel: 'Frost Crystal Aura',
    swatchArmor: '#e0f2fe',
    swatchCloth: '#38bdf8',
    cosmoCore: '#f0f9ff',
    cosmoGlow: '#38bdf8',
    particleShape: 'icicle',
    overlay: 'none',
  },
  v2: {
    id: 'v2',
    name: 'Cygnus V2 (Poseidon)',
    shortLabel: 'V2 Poseidon',
    arcLabel: 'Poseidon Arc',
    overlayLabel: 'Siberian Ice Crest',
    swatchArmor: '#bae6fd',
    swatchCloth: '#0284c7',
    cosmoCore: '#e0f2fe',
    cosmoGlow: '#0ea5e9',
    particleShape: 'icicle',
    overlay: 'frost_crest',
    armorRamp: ['#3a5b88', '#7fb3e8', '#d9eeff', '#ffffff'],
    trimRamp: ['#1e3a8a', '#0284c7', '#7dd3fc'],
    auraRamp: ['#0284c7', '#38bdf8', '#f0f9ff'],
  },
  v3: {
    id: 'v3',
    name: 'Cygnus V3 (Hades)',
    shortLabel: 'V3 Hades',
    arcLabel: 'Hades Sanctuary',
    overlayLabel: 'Absolute Zero Crest',
    swatchArmor: '#a5f3fc',
    swatchCloth: '#1e3a8a',
    cosmoCore: '#ecfeff',
    cosmoGlow: '#22d3ee',
    particleShape: 'icicle',
    overlay: 'frost_crest',
    armorRamp: ['#24467c', '#639ee6', '#ccebff', '#ffffff'],
    trimRamp: ['#1d4ed8', '#38bdf8', '#e0f2fe'],
    auraRamp: ['#0891b2', '#22d3ee', '#ecfeff'],
  },
  aquarius: {
    id: 'aquarius',
    name: 'Aquarius Gold Cloth',
    shortLabel: 'Aquarius',
    arcLabel: 'Gold Saint',
    overlayLabel: 'Aquarius Ice Glint',
    swatchArmor: '#F1C40F',
    swatchCloth: '#D4AC0D',
    cosmoCore: '#FEF9C3',
    cosmoGlow: '#F1C40F',
    particleShape: 'icicle',
    overlay: 'frost_crest',
    armorRamp: ['#7c3208', '#D4AC0D', '#F1C40F', '#FEF08A'],
    trimRamp: ['#0369a1', '#38bdf8', '#e0f2fe'],
    auraRamp: ['#D4AC0D', '#F1C40F', '#FEF9C3'],
  },
  divine: {
    id: 'divine',
    name: 'Cygnus Divine Cloth',
    shortLabel: 'Divine Cloth',
    arcLabel: 'Hades Elysion',
    overlayLabel: 'Frosted Celestial Wings',
    swatchArmor: '#cffafe',
    swatchCloth: '#fbbf24',
    cosmoCore: '#ffffff',
    cosmoGlow: '#60a5fa',
    particleShape: 'star',
    overlay: 'wings_hyoga_divine',
    armorRamp: ['#547aa3', '#9fd8f5', '#ecfeff', '#ffffff'],
    trimRamp: ['#b45309', '#facc15', '#fef9c3'],
    auraRamp: ['#38bdf8', '#bae6fd', '#ffffff'],
  },
  olympus: {
    id: 'olympus',
    name: 'Olympus Armor',
    shortLabel: 'Olympus',
    arcLabel: 'Zeus Arc',
    overlayLabel: 'Arctic Lightning Wings',
    swatchArmor: '#f8fafc',
    swatchCloth: '#2563eb',
    cosmoCore: '#ecfeff',
    cosmoGlow: '#22d3ee',
    particleShape: 'lightning',
    overlay: 'wings_hyoga_olympus',
    armorRamp: ['#64748b', '#cbd5e1', '#f1f5f9', '#ffffff'],
    trimRamp: ['#1d4ed8', '#0ea5e9', '#a5f3fc'],
    auraRamp: ['#0284c7', '#22d3ee', '#ffffff'],
  },
  black_swan: {
    id: 'black_swan',
    name: 'Black Swan',
    shortLabel: 'Black Swan',
    arcLabel: 'Shadow Saint',
    overlayLabel: 'Frost-Shadow Aura',
    swatchArmor: '#1e293b',
    swatchCloth: '#ef4444',
    cosmoCore: '#c7d2fe',
    cosmoGlow: '#6366f1',
    particleShape: 'shadow',
    overlay: 'none',
    armorRamp: ['#090d16', '#1e293b', '#334155', '#64748b'],
    trimRamp: ['#7f1d1d', '#ef4444', '#fca5a5'],
    auraRamp: ['#312e81', '#6366f1', '#c7d2fe'],
  },
};

export const HYOGA_CLOTH_LIST: HyogaClothConfig[] = [
  HYOGA_CLOTHS.v1,
  HYOGA_CLOTHS.v2,
  HYOGA_CLOTHS.v3,
  HYOGA_CLOTHS.aquarius,
  HYOGA_CLOTHS.divine,
  HYOGA_CLOTHS.olympus,
  HYOGA_CLOTHS.black_swan,
];

export function isHyogaClothId(id?: string): id is HyogaClothId {
  return Boolean(id && id in HYOGA_CLOTHS);
}

export function getHyogaClothConfig(id?: string): HyogaClothConfig {
  if (id && isHyogaClothId(id)) return HYOGA_CLOTHS[id];
  return HYOGA_CLOTHS.v1;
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
 * Offscreen Pixel-Replacement Shader for Cygnus Hyoga:
 * Recolors silver-white/ice-blue Cygnus Cloth armor, deep sapphire crest/belt trim,
 * and baked frost-blue Cosmo aura while preserving golden blonde hair (hue 34-62),
 * peach skin, eye sclera, and dark ink outlines.
 */
export function recolorHyogaSpriteCanvas(
  source: HTMLCanvasElement,
  cloth: HyogaClothConfig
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
  const trimRamp = cloth.trimRamp?.map(parseHex);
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

    // Preserve blonde hair & warm peach skin completely (r > b + 8)
    if (r > b + 8 && hue >= 4 && hue <= 64 && s >= 0.14 && l >= 0.24) {
      continue;
    }

    // 1. Baked Ice-Blue Cosmo Aura (A2, A3, A5, A7, B2, B7 frost mist & flares)
    if (
      auraRamp &&
      ((a < 238 && hue >= 172 && hue <= 232 && s >= 0.22) ||
        (hue >= 174 &&
          hue <= 216 &&
          s >= 0.56 &&
          (b - r >= 65 || g - r >= 48) &&
          l >= 0.44 &&
          l <= 0.92))
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.34) / 0.56)), 0.9);
      const [nr, ng, nb] = sampleRamp(auraRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 2. Deep Cobalt Brow Diadem & Belt Jewel Trim
    if (
      trimRamp &&
      hue >= 206 &&
      hue <= 246 &&
      s >= 0.36 &&
      l >= 0.18 &&
      l <= 0.52 &&
      b - r >= 44
    ) {
      const t = (l - 0.18) / 0.34;
      const [nr, ng, nb] = sampleRamp(trimRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 3. Silver-White / Ice-Blue Cygnus Armor & Undersuit (preserves dark ink l<0.20 & white eye sclera)
    if (
      armorRamp &&
      l >= 0.2 &&
      !(l > 0.96 && r >= b) &&
      ((hue >= 175 && hue <= 252 && s <= 0.56) || s <= 0.14)
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.2) / 0.72)), 0.9);
      const [nr, ng, nb] = sampleRamp(armorRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
    }
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}
