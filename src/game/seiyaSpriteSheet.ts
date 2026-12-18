import {
  disposeCanvas,
  loadAssetImage,
  releaseImageElement,
} from './assetLoader';
import { getSeiyaClothConfig, recolorSpriteCanvas } from './seiyaCloths';
import { SeiyaClothId } from './types';

export type SeiyaPoseId =
  | 'A0' // Idle guard
  | 'A1' // Walk stride
  | 'A2' // Standing jab
  | 'A3' // Cosmo straight punch
  | 'A4' // High roundhouse kick
  | 'A5' // Deep forward Cosmo lunge punch
  | 'A6' // Hitstun recoil
  | 'A7' // Full Cosmo victory burst
  | 'B0' // Coiled ready guard
  | 'B1' // Kneeling crouch guard
  | 'B2' // Crouching jab
  | 'B3' // Crouching sweep kick
  | 'B4' // Pre-jump / dash coil anticipation
  | 'B5' // Rising double-fist power burst
  | 'B6' // Mid-air ascending jump
  | 'B7' // Flying air kick
  | 'B8' // Mid-air descending fall
  | 'B9'; // Landing brace / wakeup rise

export type SeiyaSpriteFrameIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface SeiyaSpriteFrame {
  id: SeiyaPoseId;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  scale: number;
}

interface RawCellSpec {
  id: SeiyaPoseId;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
  clearRects?: Array<{ x: number; y: number; w: number; h: number }>;
}

export const SEIYA_PRIMARY_SHEET_URL =
  './assets/aistudio/1797513406340_0bc39ad2.png';
export const SEIYA_TRANSITION_SHEET_URL =
  './assets/aistudio/1797514294307_8f1a2091.png';

// Uniform scale calibrated to Dragon Shiryu's ~298px standing arena height (720p logical canvas)
const SEIYA_UNIFORM_SCALE = 298 / 679;

// Sheet A (4x2 = 8 core combat poses, 2336x1752 RGBA)
const SHEET_A_SPECS: RawCellSpec[] = [
  { id: 'A0', sx: 74, sy: 141, sw: 442, sh: 681, anchorX: 207, anchorY: 679 },
  { id: 'A1', sx: 689, sy: 137, sw: 370, sh: 684, anchorX: 189, anchorY: 682 },
  { id: 'A2', sx: 1215, sy: 148, sw: 515, sh: 673, anchorX: 234, anchorY: 671 },
  { id: 'A3', sx: 1761, sy: 162, sw: 560, sh: 651, anchorX: 275, anchorY: 649 },
  {
    id: 'A4',
    sx: 50,
    sy: 1011,
    sw: 596,
    sh: 679,
    anchorX: 204,
    anchorY: 677,
    clearRects: [
      { x: 560 - 50, y: 1202 - 1011, w: 596 - (560 - 50), h: 679 - (1202 - 1011) },
    ],
  },
  {
    id: 'A5',
    sx: 562,
    sy: 1049,
    sw: 676,
    sh: 643,
    anchorX: 320,
    anchorY: 641,
    clearRects: [{ x: 0, y: 0, w: 652 - 562 + 1, h: 1200 - 1049 + 1 }],
  },
  { id: 'A6', sx: 1266, sy: 1008, sw: 421, sh: 692, anchorX: 161, anchorY: 689 },
  { id: 'A7', sx: 1797, sy: 892, sw: 477, sh: 816, anchorX: 258, anchorY: 807 },
];

// Sheet B (5x2 = 10 crouch/jump/sweep/landing transition poses, 2336x1752 RGBA)
const SHEET_B_SPECS: RawCellSpec[] = [
  { id: 'B0', sx: 66, sy: 190, sw: 405, sh: 633, anchorX: 195, anchorY: 631 },
  { id: 'B1', sx: 529, sy: 290, sw: 354, sh: 515, anchorX: 166, anchorY: 512 },
  {
    id: 'B2',
    sx: 941,
    sy: 276,
    sw: 453,
    sh: 528,
    anchorX: 160,
    anchorY: 525,
    clearRects: [
      {
        x: 1340 - 941,
        y: 485 - 276,
        w: 453 - (1340 - 941),
        h: 528 - (485 - 276),
      },
    ],
  },
  {
    id: 'B3',
    sx: 1364,
    sy: 373,
    sw: 551,
    sh: 452,
    anchorX: 203,
    anchorY: 450,
    clearRects: [
      { x: 1840 - 1364, y: 0, w: 551 - (1840 - 1364), h: 620 - 373 + 1 },
      { x: 0, y: 0, w: 1405 - 1364 + 1, h: 485 - 373 + 1 },
    ],
  },
  {
    id: 'B4',
    sx: 1897,
    sy: 263,
    sw: 370,
    sh: 562,
    anchorX: 213,
    anchorY: 560,
    clearRects: [
      { x: 0, y: 620 - 263, w: 1930 - 1897 + 1, h: 562 - (620 - 263) },
    ],
  },
  { id: 'B5', sx: 74, sy: 969, sw: 361, sh: 719, anchorX: 190, anchorY: 717 },
  { id: 'B6', sx: 500, sy: 923, sw: 359, sh: 704, anchorX: 186, anchorY: 702 },
  {
    id: 'B7',
    sx: 900,
    sy: 974,
    sw: 561,
    sh: 553,
    anchorX: 204,
    anchorY: 551,
    clearRects: [
      { x: 1365 - 900, y: 0, w: 561 - (1365 - 900), h: 1345 - 974 + 1 },
    ],
  },
  {
    id: 'B8',
    sx: 1369,
    sy: 981,
    sw: 477,
    sh: 670,
    anchorX: 228,
    anchorY: 668,
    clearRects: [
      { x: 0, y: 1345 - 981, w: 1475 - 1369 + 1, h: 670 - (1345 - 981) },
    ],
  },
  { id: 'B9', sx: 1883, sy: 1110, sw: 384, sh: 591, anchorX: 191, anchorY: 588 },
];

const poseCache = new Map<SeiyaPoseId, SeiyaSpriteFrame>();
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
      scale: SEIYA_UNIFORM_SCALE,
    });
  }
}

let loadGeneration = 0;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return loadAssetImage(url, { preferWebPSibling: true });
}

export function ensureSeiyaSpriteSheetLoaded(): Promise<boolean> {
  if (poseCache.size >= 18) return Promise.resolve(true);
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (!loadPromise) {
    const gen = loadGeneration;
    loadPromise = Promise.all([
      loadImage(SEIYA_PRIMARY_SHEET_URL),
      loadImage(SEIYA_TRANSITION_SHEET_URL),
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

export function isSeiyaSpriteSheetReady(): boolean {
  return primaryReady;
}

const clothPoseCache = new Map<string, SeiyaSpriteFrame>();

export function releaseSeiyaSpriteSheet(
  keepBase: boolean,
  keepCloths?: Array<SeiyaClothId | undefined>
): void {
  const keepClothSet = new Set<string>();
  if (keepCloths) {
    for (const c of keepCloths) {
      if (c && c !== 'v1') keepClothSet.add(c);
    }
  }
  for (const [key, frame] of clothPoseCache.entries()) {
    const clothKey = key.split(':')[0];
    if (keepBase && keepClothSet.has(clothKey)) continue;
    disposeCanvas(frame.canvas);
    clothPoseCache.delete(key);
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

export function getSeiyaPose(
  id: SeiyaPoseId,
  clothId: SeiyaClothId = 'v1'
): SeiyaSpriteFrame | null {
  if (poseCache.size === 0) {
    void ensureSeiyaSpriteSheetLoaded();
    return null;
  }
  const base = poseCache.get(id) ?? poseCache.get('A0');
  if (!base) return null;
  if (!clothId || clothId === 'v1') return base;

  const cacheKey = `${clothId}:${base.id}`;
  const cached = clothPoseCache.get(cacheKey);
  if (cached) return cached;

  const clothCfg = getSeiyaClothConfig(clothId);
  const recoloredCanvas = recolorSpriteCanvas(base.canvas, clothCfg);
  const frame: SeiyaSpriteFrame = {
    ...base,
    canvas: recoloredCanvas,
  };
  clothPoseCache.set(cacheKey, frame);
  return frame;
}

export function preloadSeiyaCloth(clothId: SeiyaClothId): void {
  if (!clothId || clothId === 'v1') return;
  void ensureSeiyaSpriteSheetLoaded().then((ok) => {
    if (!ok) return;
    for (const id of poseCache.keys()) {
      getSeiyaPose(id, clothId);
    }
  });
}

export function getSeiyaSpriteFrame(
  index: SeiyaSpriteFrameIndex,
  clothId: SeiyaClothId = 'v1'
): SeiyaSpriteFrame | null {
  return getSeiyaPose(`A${index}` as SeiyaPoseId, clothId);
}

export function subscribeSeiyaSpriteReady(cb: () => void): () => void {
  if (primaryReady) {
    cb();
    return () => {};
  }
  listeners.add(cb);
  void ensureSeiyaSpriteSheetLoaded();
  return () => {
    listeners.delete(cb);
  };
}
