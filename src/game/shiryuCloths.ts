import { CosmoParticleShape, ShiryuClothId } from './types';

export type ShiryuOverlayType =
  | 'shield_v1'
  | 'shield_jade'
  | 'libra_shields'
  | 'wings_dragon_divine'
  | 'wings_dragon_god'
  | 'wings_dragon_surplice';

type Rgb = [number, number, number];

export interface ShiryuClothConfig {
  id: ShiryuClothId;
  name: string;
  shortLabel: string;
  arcLabel: string;
  overlayLabel: string;
  swatchArmor: string;
  swatchCloth: string;
  cosmoCore: string;
  cosmoGlow: string;
  shieldRim: string;
  particleShape: CosmoParticleShape;
  overlay: ShiryuOverlayType;
  armorRamp?: string[];
  clothRamp?: string[];
  goldRamp?: string[];
  auraRamp?: string[];
}

export const SHIRYU_CLOTHS: Record<ShiryuClothId, ShiryuClothConfig> = {
  v1: {
    id: 'v1',
    name: 'Dragon V1 (Standard)',
    shortLabel: 'V1 Classic',
    arcLabel: 'Sanctuary Arc',
    overlayLabel: 'Dragon Shield',
    swatchArmor: '#34d399',
    swatchCloth: '#11423b',
    cosmoCore: '#d1fae5',
    cosmoGlow: '#10b981',
    shieldRim: '#34d399',
    particleShape: 'orb',
    overlay: 'shield_v1',
  },
  v2: {
    id: 'v2',
    name: 'Dragon V2 (Poseidon)',
    shortLabel: 'V2 Poseidon',
    arcLabel: 'Poseidon Arc',
    overlayLabel: 'Emerald Aegis',
    swatchArmor: '#10b981',
    swatchCloth: '#062c28',
    cosmoCore: '#a7f3d0',
    cosmoGlow: '#059669',
    shieldRim: '#6ee7b7',
    particleShape: 'orb',
    overlay: 'shield_jade',
    armorRamp: ['#043b2e', '#059669', '#34d399', '#d1fae5'],
    clothRamp: ['#021817', '#08332f', '#0f4c46', '#147a70'],
    goldRamp: ['#92400e', '#f59e0b', '#fef08a'],
    auraRamp: ['#047857', '#10b981', '#d1fae5'],
  },
  v3: {
    id: 'v3',
    name: 'Dragon V3 (Hades)',
    shortLabel: 'V3 Hades',
    arcLabel: 'Hades Sanctuary',
    overlayLabel: 'Jade Barrier',
    swatchArmor: '#6ee7b7',
    swatchCloth: '#0f172a',
    cosmoCore: '#ecfdf5',
    cosmoGlow: '#34d399',
    shieldRim: '#a7f3d0',
    particleShape: 'icicle',
    overlay: 'shield_jade',
    armorRamp: ['#064e3b', '#047857', '#2dd4bf', '#ccfbf1'],
    clothRamp: ['#060d18', '#0f1f2e', '#163840', '#1e4e52'],
    goldRamp: ['#b45309', '#fbbf24', '#fef9c3'],
    auraRamp: ['#059669', '#34d399', '#ecfdf5'],
  },
  libra: {
    id: 'libra',
    name: 'Libra Gold Cloth',
    shortLabel: 'Libra Gold',
    arcLabel: 'Gold Saint',
    overlayLabel: 'Libra Twin Shields',
    swatchArmor: '#F1C40F',
    swatchCloth: '#0c3b2e',
    cosmoCore: '#FEF08A',
    cosmoGlow: '#EAB308',
    shieldRim: '#FDE047',
    particleShape: 'flame',
    overlay: 'libra_shields',
    armorRamp: ['#7c3208', '#d97706', '#facc15', '#fef08a'],
    clothRamp: ['#05211a', '#0a3b30', '#115e4d', '#158068'],
    goldRamp: ['#92400e', '#f59e0b', '#fef9c3'],
    auraRamp: ['#059669', '#facc15', '#fef9c3'],
  },
  divine: {
    id: 'divine',
    name: 'Dragon Divine Cloth',
    shortLabel: 'Divine Cloth',
    arcLabel: 'Hades Elysion',
    overlayLabel: 'Celestial Dragon Wings',
    swatchArmor: '#a7f3d0',
    swatchCloth: '#0c2d27',
    cosmoCore: '#ecfdf5',
    cosmoGlow: '#34d399',
    shieldRim: '#fde68a',
    particleShape: 'star',
    overlay: 'wings_dragon_divine',
    armorRamp: ['#0f5c4d', '#34d399', '#a7f3d0', '#f0fdf4'],
    clothRamp: ['#071e1a', '#0f3830', '#155447', '#1f705f'],
    goldRamp: ['#b45309', '#fbbf24', '#fef9c3'],
    auraRamp: ['#10b981', '#6ee7b7', '#ffffff'],
  },
  god: {
    id: 'god',
    name: 'Dragon God Cloth (SoG)',
    shortLabel: 'God Cloth',
    arcLabel: 'Soul of Gold',
    overlayLabel: 'Golden Dragon Wings',
    swatchArmor: '#facc15',
    swatchCloth: '#064e3b',
    cosmoCore: '#fef9c3',
    cosmoGlow: '#fbbf24',
    shieldRim: '#34d399',
    particleShape: 'flame',
    overlay: 'wings_dragon_god',
    armorRamp: ['#6b4209', '#ca8a04', '#fde047', '#fefce8'],
    clothRamp: ['#042b22', '#064e3b', '#047857', '#10b981'],
    goldRamp: ['#047857', '#34d399', '#d1fae5'],
    auraRamp: ['#10b981', '#facc15', '#fef9c3'],
  },
  surplice: {
    id: 'surplice',
    name: 'Dragon Surplice',
    shortLabel: 'Surplice',
    arcLabel: 'Hades Specter',
    overlayLabel: 'Spectral Dragon Wings',
    swatchArmor: '#4c1d95',
    swatchCloth: '#0f172a',
    cosmoCore: '#e9d5ff',
    cosmoGlow: '#9333ea',
    shieldRim: '#c084fc',
    particleShape: 'shadow',
    overlay: 'wings_dragon_surplice',
    armorRamp: ['#0c0a1d', '#2e1065', '#5b21b6', '#a78bfa'],
    clothRamp: ['#030712', '#0f172a', '#1e1b4b', '#312e81'],
    goldRamp: ['#581c87', '#9333ea', '#e9d5ff'],
    auraRamp: ['#4c1d95', '#9333ea', '#d8b4fe'],
  },
};

export const SHIRYU_CLOTH_LIST: ShiryuClothConfig[] = [
  SHIRYU_CLOTHS.v1,
  SHIRYU_CLOTHS.v2,
  SHIRYU_CLOTHS.v3,
  SHIRYU_CLOTHS.libra,
  SHIRYU_CLOTHS.divine,
  SHIRYU_CLOTHS.god,
  SHIRYU_CLOTHS.surplice,
];

export function isShiryuClothId(id?: string): id is ShiryuClothId {
  return Boolean(id && id in SHIRYU_CLOTHS);
}

export function getShiryuClothConfig(id?: string): ShiryuClothConfig {
  if (id && isShiryuClothId(id)) return SHIRYU_CLOTHS[id];
  return SHIRYU_CLOTHS.v1;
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
 * Offscreen Pixel-Replacement Shader for Dragon Shiryu:
 * Isolates Shiryu's emerald-jade armor plates, dark sea-teal undersuit,
 * gold dragon crest/belt trim, and baked emerald Cosmo flames while preserving
 * skin, long dark hair (+ slate highlights), white wrist wraps, and dark ink lines.
 */
export function recolorShiryuSpriteCanvas(
  source: HTMLCanvasElement,
  cloth: ShiryuClothConfig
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

    // 1. Baked Emerald Cosmo Aura (A3, A5, A7 flames & translucent glow)
    if (
      auraRamp &&
      hue >= 122 &&
      hue <= 178 &&
      ((a < 238 && s >= 0.3) || (s >= 0.56 && l >= 0.46 && g - r >= 68))
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.34) / 0.52)), 0.9);
      const [nr, ng, nb] = sampleRamp(auraRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 2. Gold Dragon Diadem & Belt Buckle Trim
    if (
      goldRamp &&
      hue >= 33 &&
      hue <= 66 &&
      s >= 0.28 &&
      l >= 0.24 &&
      r > b + 18
    ) {
      const t = (l - 0.24) / 0.58;
      const [nr, ng, nb] = sampleRamp(goldRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 3. Dark Teal Undersuit & Leggings (hue 169..212, cool b >= g - 5, mid-dark value)
    if (
      clothRamp &&
      hue >= 169 &&
      hue <= 212 &&
      s >= 0.13 &&
      l >= 0.11 &&
      l <= 0.34 &&
      b >= g - 5
    ) {
      const t = (l - 0.11) / 0.23;
      const [nr, ng, nb] = sampleRamp(clothRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
      continue;
    }

    // 4. Jade-Green Dragon Cloth Armor Plates & Dragon Shield (preserves ink l<0.19, hair, skin, white wraps)
    if (
      armorRamp &&
      l >= 0.19 &&
      g > r + 10 &&
      ((hue >= 124 && hue <= 174 && s >= 0.14) ||
        (hue >= 174 && hue <= 185 && s >= 0.26 && l >= 0.25))
    ) {
      const t = Math.pow(Math.max(0, Math.min(1, (l - 0.19) / 0.62)), 0.9);
      const [nr, ng, nb] = sampleRamp(armorRamp, t);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
    }
  }

  octx.putImageData(imgData, 0, 0);
  return out;
}
