import { CosmoParticleShape, ShunClothId } from './types';

export type ShunOverlayType =
  | 'none'
  | 'nebula_halo'
  | 'wings_shun_divine'
  | 'wings_shun_olympus';

type Rgb = [number, number, number];

export interface ShunClothConfig {
  id: ShunClothId;
  name: string;
  shortLabel: string;
  arcLabel: string;
  overlayLabel: string;
  swatchArmor: string;
  swatchCloth: string;
  cosmoCore: string;
  cosmoGlow: string;
  particleShape: CosmoParticleShape;
  overlay: ShunOverlayType;
  armorRamp?: string[];
  clothRamp?: string[];
  silverRamp?: string[];
  auraRamp?: string[];
}

export const SHUN_CLOTHS: Record<ShunClothId, ShunClothConfig> = {
  v1: {
    id: 'v1',
    name: 'Andromeda V1 (Standard)',
    shortLabel: 'V1 Classic',
    arcLabel: 'Sanctuary Arc',
    overlayLabel: 'Swirling Nebula Chains',
    swatchArmor: '#f472b6',
    swatchCloth: '#be185d',
    cosmoCore: '#fdf2f8',
    cosmoGlow: '#ec4899',
    particleShape: 'star',
    overlay: 'none',
  },
  v2: {
    id: 'v2',
    name: 'Andromeda V2 (Poseidon)',
    shortLabel: 'V2 Poseidon',
    arcLabel: 'Poseidon Arc',
    overlayLabel: 'Crimson Nebula Halo',
    swatchArmor: '#fb7185',
    swatchCloth: '#9f1239',
    cosmoCore: '#ffe4e6',
    cosmoGlow: '#f43f5e',
    particleShape: 'star',
    overlay: 'nebula_halo',
    armorRamp: ['#6b142d', '#be185d', '#fb7185', '#ffe4e6'],
    clothRamp: ['#3b0714', '#881337', '#be123c', '#e11d48'],
    auraRamp: ['#be123c', '#f43f5e', '#ffe4e6'],
  },
  v3: {
    id: 'v3',
    name: 'Andromeda V3 (Hades)',
    shortLabel: 'V3 Hades',
    arcLabel: 'Hades Sanctuary',
    overlayLabel: 'Rose-Platinum Chains',
    swatchArmor: '#f9a8d4',
    swatchCloth: '#831843',
    cosmoCore: '#fdf2f8',
    cosmoGlow: '#f472b6',
    particleShape: 'star',
    overlay: 'nebula_halo',
    armorRamp: ['#701a4b', '#db2777', '#f9a8d4', '#fff1f2'],
    clothRamp: ['#3b0a26', '#701a4b', '#9d174d', '#db2777'],
    auraRamp: ['#db2777', '#f472b6', '#fdf2f8'],
  },
  pisces: {
    id: 'pisces',
    name: 'Pisces Gold Cloth',
    shortLabel: 'Pisces',
    arcLabel: 'Gold Saint',
    overlayLabel: 'Golden Rose Cosmo',
    swatchArmor: '#F1C40F',
    swatchCloth: '#E67E22',
    cosmoCore: '#FEF9C3',
    cosmoGlow: '#F1C40F',
    particleShape: 'petal',
    overlay: 'nebula_halo',
    armorRamp: ['#7c3208', '#E67E22', '#F1C40F', '#FEF08A'],
    clothRamp: ['#450a0a', '#7f1d1d', '#b91c1c', '#e11d48'],
    auraRamp: ['#E67E22', '#F1C40F', '#FEF9C3'],
  },
  divine: {
    id: 'divine',
    name: 'Andromeda Divine Cloth',
    shortLabel: 'Divine Cloth',
    arcLabel: 'Hades Elysion',
    overlayLabel: 'Divine Rose-Gold Wings',
    swatchArmor: '#fbcfe8',
    swatchCloth: '#a21caf',
    cosmoCore: '#fdf4ff',
    cosmoGlow: '#e879f9',
    particleShape: 'star',
    overlay: 'wings_shun_divine',
    armorRamp: ['#834d68', '#e2a3bd', '#fce7f3', '#fffbeb'],
    clothRamp: ['#4a044e', '#86198f', '#be185d', '#ec4899'],
    silverRamp: ['#64748b', '#cbd5e1', '#f8fafc'],
    auraRamp: ['#c026d3', '#f472b6', '#fdf4ff'],
  },
  olympus: {
    id: 'olympus',
    name: 'Olympus Armor',
    shortLabel: 'Olympus',
    arcLabel: 'Zeus Arc',
    overlayLabel: 'Amethyst Starlight Wings',
    swatchArmor: '#f3e8ff',
    swatchCloth: '#7e22ce',
    cosmoCore: '#fef08a',
    cosmoGlow: '#f472b6',
    particleShape: 'lightning',
    overlay: 'wings_shun_olympus',
    armorRamp: ['#6b4f82', '#d8b4fe', '#fae8ff', '#fef9c3'],
    clothRamp: ['#2e1065', '#581c87', '#7e22ce', '#c026d3'],
    silverRamp: ['#7c5e2b', '#eab308', '#fef9c3'],
    auraRamp: ['#9333ea', '#f472b6', '#fef08a'],
  },
  black_andromeda: {
    id: 'black_andromeda',
    name: 'Black Andromeda',
    shortLabel: 'Black Andromeda',
    arcLabel: 'Shadow Saint',
    overlayLabel: 'Dark Iron Chains',
    swatchArmor: '#3b0764',
    swatchCloth: '#0f172a',
    cosmoCore: '#fca5a5',
    cosmoGlow: '#dc2626',
    particleShape: 'shadow',
    overlay: 'none',
    armorRamp: ['#0d081a', '#2e1065', '#4c1d95', '#7c3aed'],
    clothRamp: ['#06070e', '#111827', '#1e1b4b', '#312e81'],
    silverRamp: ['#111827', '#334155', '#64748b'],
    auraRamp: ['#7f1d1d', '#dc2626', '#fca5a5'],
  },
};

export const SHUN_CLOTH_LIST: ShunClothConfig[] = [
  SHUN_CLOTHS.v1,
  SHUN_CLOTHS.v2,
  SHUN_CLOTHS.v3,
  SHUN_CLOTHS.pisces,
  SHUN_CLOTHS.divine,
  SHUN_CLOTHS.olympus,
  SHUN_CLOTHS.black_andromeda,
];

export function isShunClothId(id?: string): id is ShunClothId {
  return Boolean(id && id in SHUN_CLOTHS);
}

export function getShunClothConfig(id?: string): ShunClothConfig {
  if (id && isShunClothId(id)) return SHUN_CLOTHS[id];
  return SHUN_CLOTHS.v1;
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
 * Offscreen Pixel-Replacement Shader for Andromeda Shun:
 * Separates rose-pink armor plates, deeper magenta undersuit tights,
 * silver tiara/belt/Nebula Chains, and baked rose Cosmo aura while preserving
 * emerald-green hair (hue 85-178), warm peach skin (g > b + 2), and dark ink outlines.
 */
export function recolorShunSpriteCanvas(
  source: HTMLCanvasElement,
  cloth: ShunClothConfig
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
  const silverRamp = cloth.silverRamp?.map(parseHex);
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

    // Preserve Shun's emerald-green hair & warm peach skin completely
    if (hue >= 75 && hue <= 185 && g > r + 4) continue;
    if (r > g && g > b + 3 && hue >= 3 && hue <= 48 && l >= 0.2) continue;

    // 1. Baked Rose Cosmo Aura (A3, A5, A7 glow & sparks)
    if (
      auraRamp &&
      ((a < 238 && (hue >= 302 || hue <= 14) && s >= 0.2) ||
        (b >= g - 2 && r - g >= 72 && s >= 0.56 && l >= 0.66))
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.34) / 0.58)), 0.9);
      const [nr, ng, nb] = sampleRamp(auraRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 2. Silver Tiara, Belt Buckle & Nebula Chains
    if (
      silverRamp &&
      l >= 0.2 &&
      !(l > 0.95 && r >= b) &&
      s <= 0.19 &&
      Math.abs(r - b) <= 28
    ) {
      const t = (l - 0.2) / 0.72;
      const [nr, ng, nb] = sampleRamp(silverRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 3. Deeper Magenta-Rose Undersuit Tights (saturated rose-crimson, b >= g - 2)
    if (
      clothRamp &&
      b >= g - 2 &&
      (hue >= 305 || hue <= 10) &&
      s >= 0.46 &&
      l >= 0.18 &&
      l <= 0.66 &&
      r - g >= 82
    ) {
      const t = (l - 0.18) / 0.48;
      const [nr, ng, nb] = sampleRamp(clothRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 4. Metallic Rose-Pink Armor Plates (preserves dark ink l<0.18 & white eye sclera)
    if (
      armorRamp &&
      l >= 0.18 &&
      !(l > 0.95 && r >= b) &&
      b >= g - 3 &&
      r >= g + 10 &&
      (hue >= 295 || hue <= 14) &&
      s >= 0.15
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.18) / 0.74)), 0.9);
      const [nr, ng, nb] = sampleRamp(armorRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
    }
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}
