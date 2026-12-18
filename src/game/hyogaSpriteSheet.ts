import {
  disposeCanvas,
  loadAssetImage,
  releaseImageElement,
} from './assetLoader';
import { getHyogaClothConfig, recolorHyogaSpriteCanvas } from './hyogaCloths';
import { HyogaClothId } from './types';

export type HyogaPoseId =
  | 'A0' // Idle guard
  | 'A1' // Walk stride
  | 'A2' // Standing jab
  | 'A3' // Freezing straight punch
  | 'A4' // High crescent kick
  | 'A5' // Twin-hand Diamond Dust / Aurora blast
  | 'A6' // Hitstun recoil
  | 'A7' // Full ice Cosmo victory burst
  | 'B0' // Coiled ready guard
  | 'B1' // Kneeling crouch guard
  | 'B2' // Crouching jab
  | 'B3' // Crouching sweep kick
  | 'B4' // Pre-jump / dash coil anticipation
  | 'B5' // Overhead raised/clasped arms (Aurora Execution / DP)
  | 'B6' // Mid-air ascending jump
  | 'B7' // Flying frost kick (Air HK / Kalitso)
  | 'B8' // Mid-air descending fall
  | 'B9'; // Landing brace / wakeup rise

export interface HyogaSpriteFrame {
  id: HyogaPoseId;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  scale: number;
}

interface RawCellSpec {
  id: HyogaPoseId;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
  clearRects?: Array<{ x: number; y: number; w: number; h: number }>;
}

export const HYOGA_PRIMARY_SHEET_URL =
  './assets/aistudio/1797524110948_2d55df3f.png';
export const HYOGA_TRANSITION_SHEET_URL =
  './assets/aistudio/1797524096440_0b6322b7.png';

// Uniform scale calibrated to Seiya/Shiryu (~298px standing arena height at 720p)
const HYOGA_UNIFORM_SCALE = 298 / 679;

// Sheet A (4x2 = 8 core combat poses, 2336x1752 RGBA)
const SHEET_A_SPECS: RawCellSpec[] = [
  { id: 'A0', sx: 74, sy: 127, sw: 442, sh: 695, anchorX: 218, anchorY: 693 },
  { id: 'A1', sx: 689, sy: 121, sw: 370, sh: 700, anchorX: 185, anchorY: 698 },
  {
    id: 'A2',
    sx: 1214,
    sy: 135,
    sw: 548,
    sh: 686,
    anchorX: 218,
    anchorY: 684,
    clearRects: [
      {
        x: 1756 - 1214,
        y: 700 - 135,
        w: 548 - (1756 - 1214),
        h: 686 - (700 - 135),
      },
    ],
  },
  {
    id: 'A3',
    sx: 1761,
    sy: 150,
    sw: 559,
    sh: 663,
    anchorX: 268,
    anchorY: 661,
    clearRects: [{ x: 0, y: 0, w: 1785 - 1761, h: 400 - 150 }],
  },
  {
    id: 'A4',
    sx: 50,
    sy: 1003,
    sw: 597,
    sh: 687,
    anchorX: 216,
    anchorY: 685,
    clearRects: [
      {
        x: 584 - 50,
        y: 1200 - 1003,
        w: 597 - (584 - 50),
        h: 687 - (1200 - 1003),
      },
    ],
  },
  {
    id: 'A5',
    sx: 584,
    sy: 1041,
    sw: 639,
    sh: 651,
    anchorX: 316,
    anchorY: 649,
    clearRects: [{ x: 0, y: 0, w: 648 - 584, h: 1202 - 1041 }],
  },
  { id: 'A6', sx: 1266, sy: 1006, sw: 420, sh: 694, anchorX: 192, anchorY: 692 },
  { id: 'A7', sx: 1812, sy: 904, sw: 453, sh: 797, anchorX: 218, anchorY: 795 },
];

// Sheet B (5x2 = 10 crouch/jump/sweep/aurora/landing transition poses, 2336x1752 RGBA)
const SHEET_B_SPECS: RawCellSpec[] = [
  { id: 'B0', sx: 74, sy: 128, sw: 442, sh: 694, anchorX: 218, anchorY: 692 },
  { id: 'B1', sx: 567, sy: 258, sw: 340, sh: 543, anchorX: 159, anchorY: 541 },
  {
    id: 'B2',
    sx: 965,
    sy: 260,
    sw: 493,
    sh: 542,
    anchorX: 210,
    anchorY: 540,
    clearRects: [
      {
        x: 1378 - 965,
        y: 472 - 260,
        w: 493 - (1378 - 965),
        h: 542 - (472 - 260),
      },
    ],
  },
  {
    id: 'B3',
    sx: 1380,
    sy: 285,
    sw: 515,
    sh: 518,
    anchorX: 232,
    anchorY: 516,
    clearRects: [
      { x: 0, y: 0, w: 1456 - 1380, h: 468 - 285 },
      { x: 1829 - 1380, y: 0, w: 515 - (1829 - 1380), h: 636 - 285 },
    ],
  },
  {
    id: 'B4',
    sx: 1830,
    sy: 229,
    sw: 419,
    sh: 588,
    anchorX: 244,
    anchorY: 586,
    clearRects: [{ x: 0, y: 640 - 229, w: 1875 - 1830, h: 112 }],
  },
  { id: 'B5', sx: 72, sy: 925, sw: 376, sh: 758, anchorX: 204, anchorY: 756 },
  { id: 'B6', sx: 514, sy: 904, sw: 358, sh: 723, anchorX: 194, anchorY: 721 },
  {
    id: 'B7',
    sx: 933,
    sy: 949,
    sw: 635,
    sh: 616,
    anchorX: 267,
    anchorY: 614,
    clearRects: [
      {
        x: 1404 - 933,
        y: 0,
        w: 635 - (1404 - 933),
        h: 1332 - 949,
      },
    ],
  },
  {
    id: 'B8',
    sx: 1404,
    sy: 981,
    sw: 455,
    sh: 694,
    anchorX: 260,
    anchorY: 692,
    clearRects: [
      {
        x: 0,
        y: 1332 - 981,
        w: 1522 - 1404,
        h: 694 - (1332 - 981),
      },
    ],
  },
  { id: 'B9', sx: 1859, sy: 1180, sw: 430, sh: 510, anchorX: 212, anchorY: 508 },
];

const poseCache = new Map<HyogaPoseId, HyogaSpriteFrame>();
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
      scale: HYOGA_UNIFORM_SCALE,
    });
  }
}

let loadGeneration = 0;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return loadAssetImage(url, { preferWebPSibling: true });
}

export function ensureHyogaSpriteSheetLoaded(): Promise<boolean> {
  if (poseCache.size >= 18) return Promise.resolve(true);
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (!loadPromise) {
    const gen = loadGeneration;
    loadPromise = Promise.all([
      loadImage(HYOGA_PRIMARY_SHEET_URL),
      loadImage(HYOGA_TRANSITION_SHEET_URL),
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

export function isHyogaSpriteSheetReady(): boolean {
  return primaryReady;
}

const hyogaClothPoseCache = new Map<string, HyogaSpriteFrame>();

export function releaseHyogaSpriteSheet(
  keepBase: boolean,
  keepCloths?: Array<HyogaClothId | undefined>
): void {
  const keepClothSet = new Set<string>();
  if (keepCloths) {
    for (const c of keepCloths) {
      if (c && c !== 'v1') keepClothSet.add(c);
    }
  }
  for (const [key, frame] of hyogaClothPoseCache.entries()) {
    const clothKey = key.split(':')[0];
    if (keepBase && keepClothSet.has(clothKey)) continue;
    disposeCanvas(frame.canvas);
    hyogaClothPoseCache.delete(key);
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

export function getHyogaPose(
  id: HyogaPoseId,
  clothId: HyogaClothId = 'v1'
): HyogaSpriteFrame | null {
  if (poseCache.size === 0) {
    void ensureHyogaSpriteSheetLoaded();
    return null;
  }
  const base = poseCache.get(id) ?? poseCache.get('A0');
  if (!base) return null;
  if (!clothId || clothId === 'v1') return base;

  const cacheKey = `${clothId}:${base.id}`;
  const cached = hyogaClothPoseCache.get(cacheKey);
  if (cached) return cached;

  const clothCfg = getHyogaClothConfig(clothId);
  const recoloredCanvas = recolorHyogaSpriteCanvas(base.canvas, clothCfg);
  const frame: HyogaSpriteFrame = {
    ...base,
    canvas: recoloredCanvas,
  };
  hyogaClothPoseCache.set(cacheKey, frame);
  return frame;
}

export function preloadHyogaCloth(clothId: HyogaClothId): void {
  if (!clothId || clothId === 'v1') return;
  void ensureHyogaSpriteSheetLoaded().then((ok) => {
    if (!ok) return;
    for (const id of poseCache.keys()) {
      getHyogaPose(id, clothId);
    }
  });
}

export function subscribeHyogaSpriteReady(cb: () => void): () => void {
  if (primaryReady) {
    cb();
    return () => {};
  }
  listeners.add(cb);
  void ensureHyogaSpriteSheetLoaded();
  return () => {
    listeners.delete(cb);
  };
}
