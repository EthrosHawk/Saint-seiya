import {
  disposeCanvas,
  loadAssetImage,
  releaseImageElement,
} from './assetLoader';
import { getShiryuClothConfig, recolorShiryuSpriteCanvas } from './shiryuCloths';
import { ShiryuClothId } from './types';

export type ShiryuPoseId =
  | 'A0' // Idle guard with Dragon Shield
  | 'A1' // Walk stride
  | 'A2' // Standing jab
  | 'A3' // Emerald Cosmo straight / Excalibur thrust
  | 'A4' // High crescent kick
  | 'A5' // Rozan Sho Ryu Ha rising dragon uppercut
  | 'A6' // Hitstun recoil
  | 'A7' // Full emerald Cosmo victory burst
  | 'B0' // Coiled ready guard
  | 'B1' // Kneeling crouch guard
  | 'B2' // Crouching jab
  | 'B3' // Crouching low sweep
  | 'B4' // Pre-jump / dash coil anticipation
  | 'B5' // Raised Dragon Shield guard / parry
  | 'B6' // Mid-air ascending jump
  | 'B7' // Soaring flying dragon kick
  | 'B8' // Mid-air descending fall
  | 'B9'; // Landing brace / wakeup rise

export interface ShiryuSpriteFrame {
  id: ShiryuPoseId;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  scale: number;
}

interface RawCellSpec {
  id: ShiryuPoseId;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
  clearRects?: Array<{ x: number; y: number; w: number; h: number }>;
}

export const SHIRYU_PRIMARY_SHEET_URL =
  './assets/aistudio/1797515674490_d4076c72.png';
export const SHIRYU_TRANSITION_SHEET_URL =
  './assets/aistudio/1797515657252_e6dedef0.png';

// Matches Seiya's exact 1:1 pixel scale (~298px body height, ~308px to dragon horn tips)
const SHIRYU_UNIFORM_SCALE = 298 / 679;

// Sheet A (4x2 = 8 core combat poses, 2336x1752 RGBA)
const SHEET_A_SPECS: RawCellSpec[] = [
  { id: 'A0', sx: 74, sy: 118, sw: 442, sh: 704, anchorX: 215, anchorY: 702 },
  { id: 'A1', sx: 688, sy: 113, sw: 371, sh: 708, anchorX: 187, anchorY: 706 },
  { id: 'A2', sx: 1214, sy: 126, sw: 516, sh: 695, anchorX: 235, anchorY: 693 },
  { id: 'A3', sx: 1761, sy: 139, sw: 559, sh: 674, anchorX: 270, anchorY: 672 },
  { id: 'A4', sx: 27, sy: 997, sw: 619, sh: 693, anchorX: 254, anchorY: 691 },
  { id: 'A5', sx: 678, sy: 900, sw: 444, sh: 803, anchorX: 234, anchorY: 801 },
  { id: 'A6', sx: 1234, sy: 1006, sw: 452, sh: 694, anchorX: 224, anchorY: 691 },
  { id: 'A7', sx: 1795, sy: 900, sw: 480, sh: 801, anchorX: 234, anchorY: 799 },
];

// Sheet B (5x2 = 10 crouch/jump/sweep/shield/landing transition poses, 2336x1752 RGBA)
const SHEET_B_SPECS: RawCellSpec[] = [
  { id: 'B0', sx: 46, sy: 183, sw: 400, sh: 637, anchorX: 202, anchorY: 635 },
  { id: 'B1', sx: 497, sy: 292, sw: 368, sh: 517, anchorX: 200, anchorY: 515 },
  {
    id: 'B2',
    sx: 920,
    sy: 291,
    sw: 474,
    sh: 517,
    anchorX: 208,
    anchorY: 515,
    clearRects: [
      {
        x: 1388 - 920,
        y: 490 - 291,
        w: 474 - (1388 - 920),
        h: 517 - (490 - 291),
      },
    ],
  },
  {
    id: 'B3',
    sx: 1389,
    sy: 311,
    sw: 525,
    sh: 499,
    anchorX: 214,
    anchorY: 497,
    clearRects: [
      { x: 0, y: 0, w: 1412 - 1389 + 1, h: 488 - 311 + 1 },
      { x: 1860 - 1389, y: 0, w: 525 - (1860 - 1389), h: 600 - 311 + 1 },
    ],
  },
  {
    id: 'B4',
    sx: 1906,
    sy: 254,
    sw: 348,
    sh: 565,
    anchorX: 192,
    anchorY: 563,
    clearRects: [
      { x: 0, y: 600 - 254, w: 1925 - 1906 + 1, h: 565 - (600 - 254) },
    ],
  },
  { id: 'B5', sx: 63, sy: 978, sw: 364, sh: 703, anchorX: 207, anchorY: 701 },
  { id: 'B6', sx: 488, sy: 917, sw: 390, sh: 704, anchorX: 218, anchorY: 702 },
  {
    id: 'B7',
    sx: 925,
    sy: 966,
    sw: 540,
    sh: 576,
    anchorX: 262,
    anchorY: 574,
    clearRects: [
      { x: 1414 - 925, y: 0, w: 540 - (1414 - 925), h: 1370 - 966 + 1 },
    ],
  },
  {
    id: 'B8',
    sx: 1414,
    sy: 943,
    sw: 403,
    sh: 756,
    anchorX: 224,
    anchorY: 754,
    clearRects: [
      { x: 0, y: 1372 - 943, w: 1470 - 1414 + 1, h: 756 - (1372 - 943) },
    ],
  },
  { id: 'B9', sx: 1878, sy: 1098, sw: 391, sh: 607, anchorX: 199, anchorY: 605 },
];

const poseCache = new Map<ShiryuPoseId, ShiryuSpriteFrame>();
let primaryReady = false;
let loadPromise: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function sliceSpecs(img: HTMLImageElement, specs: RawCellSpec[]): void {
  for (const spec of specs) {
    const offscreen = document.createElement('canvas');
    offscreen.width = spec.sw;
    offscreen.height = spec.sh;
    const octx = offscreen.getContext('2d');
    if (octx) {
      octx.clearRect(0, 0, spec.sw, spec.sh);
      octx.drawImage(
        img,
        spec.sx,
        spec.sy,
        spec.sw,
        spec.sh,
        0,
        0,
        spec.sw,
        spec.sh
      );
      if (spec.clearRects) {
        for (const r of spec.clearRects) {
          octx.clearRect(r.x, r.y, r.w, r.h);
        }
      }
    }
    poseCache.set(spec.id, {
      id: spec.id,
      canvas: offscreen,
      width: spec.sw,
      height: spec.sh,
      anchorX: spec.anchorX,
      anchorY: spec.anchorY,
      scale: SHIRYU_UNIFORM_SCALE,
    });
  }
}

let loadGeneration = 0;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return loadAssetImage(url, { preferWebPSibling: true });
}

export function ensureShiryuSpriteSheetLoaded(): Promise<boolean> {
  if (poseCache.size >= 18) return Promise.resolve(true);
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (!loadPromise) {
    const gen = loadGeneration;
    loadPromise = Promise.all([
      loadImage(SHIRYU_PRIMARY_SHEET_URL),
      loadImage(SHIRYU_TRANSITION_SHEET_URL),
    ]).then(([imgA, imgB]) => {
      try {
        if (gen !== loadGeneration) return false;
        if (imgA) {
          sliceSpecs(imgA, SHEET_A_SPECS);
          primaryReady = true;
        }
        if (imgB) {
          sliceSpecs(imgB, SHEET_B_SPECS);
        }
        if (poseCache.size > 0) {
          listeners.forEach((fn) => fn());
          return true;
        }
        loadPromise = null;
        return false;
      } finally {
        releaseImageElement(imgA);
        releaseImageElement(imgB);
      }
    });
  }
  return loadPromise;
}

export function isShiryuSpriteSheetReady(): boolean {
  return primaryReady;
}

const shiryuClothPoseCache = new Map<string, ShiryuSpriteFrame>();

export function releaseShiryuSpriteSheet(
  keepBase: boolean,
  keepCloths?: Array<ShiryuClothId | undefined>
): void {
  const keepClothSet = new Set<string>();
  if (keepCloths) {
    for (const c of keepCloths) {
      if (c && c !== 'v1') keepClothSet.add(c);
    }
  }
  for (const [key, frame] of shiryuClothPoseCache.entries()) {
    const clothKey = key.split(':')[0];
    if (keepBase && keepClothSet.has(clothKey)) continue;
    disposeCanvas(frame.canvas);
    shiryuClothPoseCache.delete(key);
  }
  if (!keepBase) {
    loadGeneration += 1;
    primaryReady = false;
    loadPromise = null;
    for (const frame of poseCache.values()) {
      disposeCanvas(frame.canvas);
    }
    poseCache.clear();
  }
}

export function getShiryuPose(
  id: ShiryuPoseId,
  clothId: ShiryuClothId = 'v1'
): ShiryuSpriteFrame | null {
  if (poseCache.size === 0) {
    void ensureShiryuSpriteSheetLoaded();
    return null;
  }
  const base = poseCache.get(id) ?? poseCache.get('A0');
  if (!base) return null;
  if (!clothId || clothId === 'v1') return base;

  const cacheKey = `${clothId}:${base.id}`;
  const cached = shiryuClothPoseCache.get(cacheKey);
  if (cached) return cached;

  const clothCfg = getShiryuClothConfig(clothId);
  const recoloredCanvas = recolorShiryuSpriteCanvas(base.canvas, clothCfg);
  const frame: ShiryuSpriteFrame = {
    ...base,
    canvas: recoloredCanvas,
  };
  shiryuClothPoseCache.set(cacheKey, frame);
  return frame;
}

export function preloadShiryuCloth(clothId: ShiryuClothId): void {
  if (!clothId || clothId === 'v1') return;
  void ensureShiryuSpriteSheetLoaded().then((ok) => {
    if (!ok) return;
    for (const id of poseCache.keys()) {
      getShiryuPose(id, clothId);
    }
  });
}

export function subscribeShiryuSpriteReady(cb: () => void): () => void {
  if (primaryReady) {
    cb();
    return () => {};
  }
  listeners.add(cb);
  void ensureShiryuSpriteSheetLoaded();
  return () => {
    listeners.delete(cb);
  };
}
