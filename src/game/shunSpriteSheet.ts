import {
  disposeCanvas,
  loadAssetImage,
  releaseImageElement,
} from './assetLoader';
import { getShunClothConfig, recolorShunSpriteCanvas } from './shunCloths';
import { ShunClothId } from './types';

export type ShunPoseId =
  | 'A0' // Idle guard with Nebula Chains
  | 'A1' // Walk stride
  | 'A2' // Standing chain jab
  | 'A3' // Rose Cosmo straight punch
  | 'A4' // High crescent kick
  | 'A5' // Nebula Chain Square Spear thrust
  | 'A6' // Hitstun recoil
  | 'A7' // Full pink Cosmo victory burst
  | 'B0' // Coiled ready guard
  | 'B1' // Kneeling crouch guard
  | 'B2' // Crouching jab
  | 'B3' // Crouching chain sweep
  | 'B4' // Pre-jump / dash coil anticipation
  | 'B5' // Raised twin Nebula Chains (Rolling Defense / Thunder Wave / Storm)
  | 'B6' // Mid-air ascending jump
  | 'B7' // Soaring air dive kick
  | 'B8' // Mid-air descending fall
  | 'B9'; // Landing brace / wakeup rise

export interface ShunSpriteFrame {
  id: ShunPoseId;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  scale: number;
}

interface RawCellSpec {
  id: ShunPoseId;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
  clearRects?: Array<{ x: number; y: number; w: number; h: number }>;
}

export const SHUN_PRIMARY_SHEET_URL =
  './assets/aistudio/1797524119571_b1572c54.png';
export const SHUN_TRANSITION_SHEET_URL =
  './assets/aistudio/1797524129969_8e904070.png';

// Uniform scale calibrated to Seiya/Shiryu (~298px standing arena height at 720p)
const SHUN_UNIFORM_SCALE = 298 / 679;

// Sheet A (4x2 = 8 core combat poses, 2336x1752 RGBA)
const SHEET_A_SPECS: RawCellSpec[] = [
  { id: 'A0', sx: 74, sy: 131, sw: 442, sh: 691, anchorX: 216, anchorY: 689 },
  { id: 'A1', sx: 644, sy: 125, sw: 421, sh: 696, anchorX: 230, anchorY: 694 },
  { id: 'A2', sx: 1214, sy: 139, sw: 516, sh: 682, anchorX: 215, anchorY: 680 },
  { id: 'A3', sx: 1761, sy: 150, sw: 555, sh: 663, anchorX: 256, anchorY: 661 },
  {
    id: 'A4',
    sx: 42,
    sy: 1008,
    sw: 604,
    sh: 682,
    anchorX: 220,
    anchorY: 680,
    clearRects: [
      {
        x: 536 - 42,
        y: 1290 - 1008,
        w: 604 - (536 - 42),
        h: 682 - (1290 - 1008),
      },
    ],
  },
  {
    id: 'A5',
    sx: 536,
    sy: 1047,
    sw: 738,
    sh: 645,
    anchorX: 320,
    anchorY: 643,
    clearRects: [{ x: 0, y: 0, w: 646 - 536, h: 1290 - 1047 }],
  },
  { id: 'A6', sx: 1274, sy: 1000, sw: 421, sh: 700, anchorX: 188, anchorY: 698 },
  { id: 'A7', sx: 1813, sy: 913, sw: 450, sh: 788, anchorX: 224, anchorY: 786 },
];

// Sheet B (5x2 = 10 crouch/jump/sweep/chain-defense/landing transition poses, 2336x1752 RGBA)
const SHEET_B_SPECS: RawCellSpec[] = [
  { id: 'B0', sx: 50, sy: 177, sw: 385, sh: 633, anchorX: 190, anchorY: 631 },
  { id: 'B1', sx: 480, sy: 277, sw: 406, sh: 519, anchorX: 220, anchorY: 517 },
  {
    id: 'B2',
    sx: 922,
    sy: 268,
    sw: 484,
    sh: 528,
    anchorX: 219,
    anchorY: 526,
    clearRects: [
      {
        x: 1344 - 922,
        y: 530 - 268,
        w: 484 - (1344 - 922),
        h: 528 - (530 - 268),
      },
    ],
  },
  {
    id: 'B3',
    sx: 1344,
    sy: 271,
    sw: 575,
    sh: 522,
    anchorX: 249,
    anchorY: 520,
    clearRects: [{ x: 0, y: 0, w: 1408 - 1344, h: 528 - 271 }],
  },
  { id: 'B4', sx: 1919, sy: 218, sw: 358, sh: 596, anchorX: 175, anchorY: 594 },
  { id: 'B5', sx: 40, sy: 955, sw: 406, sh: 735, anchorX: 215, anchorY: 733 },
  { id: 'B6', sx: 473, sy: 916, sw: 421, sh: 744, anchorX: 216, anchorY: 742 },
  {
    id: 'B7',
    sx: 918,
    sy: 974,
    sw: 574,
    sh: 513,
    anchorX: 234,
    anchorY: 511,
    clearRects: [
      {
        x: 1416 - 918,
        y: 0,
        w: 574 - (1416 - 918),
        h: 1405 - 974,
      },
    ],
  },
  {
    id: 'B8',
    sx: 1419,
    sy: 1012,
    sw: 458,
    sh: 671,
    anchorX: 216,
    anchorY: 669,
    clearRects: [
      {
        x: 0,
        y: 1406 - 1012,
        w: 1495 - 1419,
        h: 671 - (1406 - 1012),
      },
      {
        x: 1814 - 1419,
        y: 1540 - 1012,
        w: 458 - (1814 - 1419),
        h: 671 - (1540 - 1012),
      },
    ],
  },
  {
    id: 'B9',
    sx: 1816,
    sy: 1215,
    sw: 466,
    sh: 480,
    anchorX: 258,
    anchorY: 478,
    clearRects: [{ x: 0, y: 0, w: 1882 - 1816, h: 1540 - 1215 }],
  },
];

const poseCache = new Map<ShunPoseId, ShunSpriteFrame>();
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
      scale: SHUN_UNIFORM_SCALE,
    });
  }
}

let loadGeneration = 0;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return loadAssetImage(url, { preferWebPSibling: true });
}

export function ensureShunSpriteSheetLoaded(): Promise<boolean> {
  if (poseCache.size >= 18) return Promise.resolve(true);
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (!loadPromise) {
    const gen = loadGeneration;
    loadPromise = Promise.all([
      loadImage(SHUN_PRIMARY_SHEET_URL),
      loadImage(SHUN_TRANSITION_SHEET_URL),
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

export function isShunSpriteSheetReady(): boolean {
  return primaryReady;
}

const shunClothPoseCache = new Map<string, ShunSpriteFrame>();

export function releaseShunSpriteSheet(
  keepBase: boolean,
  keepCloths?: Array<ShunClothId | undefined>
): void {
  const keepClothSet = new Set<string>();
  if (keepCloths) {
    for (const c of keepCloths) {
      if (c && c !== 'v1') keepClothSet.add(c);
    }
  }
  for (const [key, frame] of shunClothPoseCache.entries()) {
    const clothKey = key.split(':')[0];
    if (keepBase && keepClothSet.has(clothKey)) continue;
    disposeCanvas(frame.canvas);
    shunClothPoseCache.delete(key);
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

export function getShunPose(
  id: ShunPoseId,
  clothId: ShunClothId = 'v1'
): ShunSpriteFrame | null {
  if (poseCache.size === 0) {
    void ensureShunSpriteSheetLoaded();
    return null;
  }
  const base = poseCache.get(id) ?? poseCache.get('A0');
  if (!base) return null;
  if (!clothId || clothId === 'v1') return base;

  const cacheKey = `${clothId}:${base.id}`;
  const cached = shunClothPoseCache.get(cacheKey);
  if (cached) return cached;

  const clothCfg = getShunClothConfig(clothId);
  const recoloredCanvas = recolorShunSpriteCanvas(base.canvas, clothCfg);
  const frame: ShunSpriteFrame = {
    ...base,
    canvas: recoloredCanvas,
  };
  shunClothPoseCache.set(cacheKey, frame);
  return frame;
}

export function preloadShunCloth(clothId: ShunClothId): void {
  if (!clothId || clothId === 'v1') return;
  void ensureShunSpriteSheetLoaded().then((ok) => {
    if (!ok) return;
    for (const id of poseCache.keys()) {
      getShunPose(id, clothId);
    }
  });
}

export function subscribeShunSpriteReady(cb: () => void): () => void {
  if (primaryReady) {
    cb();
    return () => {};
  }
  listeners.add(cb);
  void ensureShunSpriteSheetLoaded();
  return () => {
    listeners.delete(cb);
  };
}
