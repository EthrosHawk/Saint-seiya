import {
  disposeCanvas,
  loadAssetImage,
  releaseImageElement,
} from './assetLoader';
import { FighterRuntime } from './types';

export type CustomSpriteKey =
  | 'ikki'
  | 'athena'
  | 'hades'
  | 'poseidon'
  | 'zeus'
  | 'apollo'
  | 'artemis'
  | 'thanatos'
  | 'hypnos'
  | 'loki'
  | 'kouga'
  | 'mars'
  | 'saturn'
  | 'saga'
  | 'shaka'
  | 'mu'
  | 'aldebaran'
  | 'deathmask'
  | 'aiolia'
  | 'dohko'
  | 'milo'
  | 'aiolos'
  | 'shura'
  | 'camus'
  | 'aphrodite'
  | 'jabu'
  | 'geki'
  | 'ichi'
  | 'nachi'
  | 'ban'
  | 'marin'
  | 'shaina'
  | 'misty'
  | 'algol'
  | 'algethi'
  | 'sirius'
  | 'dio'
  | 'jamian'
  | 'babel'
  | 'asterion'
  | 'moses'
  | 'siegfried'
  | 'hilda'
  | 'thor'
  | 'fenrir'
  | 'hagen'
  | 'mime'
  | 'alberich'
  | 'syd'
  | 'frodi'
  | 'kanon'
  | 'sorrento'
  | 'krishna'
  | 'io'
  | 'bian'
  | 'kasa'
  | 'isaac'
  | 'aiolia_god'
  | 'mu_god'
  | 'aldebaran_god'
  | 'rhadamanthys'
  | 'minos'
  | 'aiacos'
  | 'saga_god'
  | 'deathmask_god'
  | 'shaka_god'
  | 'dohko_god'
  | 'milo_god'
  | 'aiolos_god'
  | 'shura_god'
  | 'camus_god'
  | 'aphrodite_god';

export type CustomPoseId =
  | 'A0' // Idle stance (ready)
  | 'A1' // Idle stance (breathing/shift)
  | 'A2' // Walk forward
  | 'A3' // Walk back / guard ready
  | 'A4' // Light attack (jab/strike)
  | 'A5' // Heavy attack (extended lunge/slash)
  | 'A6' // Special / Cosmo burst pose
  | 'A7' // Hitstun / recoil
  | 'B0' // Crouch idle
  | 'B1' // Crouch light attack
  | 'B2' // Crouch heavy / sweep
  | 'B3' // Jump rise
  | 'B4' // Jump apex
  | 'B5' // Jump fall
  | 'B6' // Air attack
  | 'B7' // Block / guard
  | 'B8' // Knockdown / lying flat
  | 'B9'; // Victory pose

export interface CustomSpriteFrame {
  id: CustomPoseId;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
  scale: number;
}

export interface CustomSpritePoseTransform {
  poseId: CustomPoseId;
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
  rotateRad: number;
  afterimage: boolean;
  guardBarrier: boolean;
  hasNativeKnockdown: boolean;
}

interface RawCellSpec {
  id: CustomPoseId;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
  clearRects?: Array<{ x: number; y: number; w: number; h: number }>;
}

interface SheetBundleConfig {
  groundUrl: string;
  jumpCrouchUrl?: string;
  groundScale: number;
  jumpCrouchScale?: number;
  /** Original pixel width the raw cell specs were measured against (defaults to 2336). */
  groundOrigWidth?: number;
  jumpCrouchOrigWidth?: number;
  groundSpecs: RawCellSpec[];
  jumpCrouchSpecs?: RawCellSpec[];
}

export const CUSTOM_SPRITE_SHEET_URLS: Record<
  CustomSpriteKey,
  { ground: string; jumpCrouch?: string }
> = {
  ikki: {
    ground: './assets/sprites/ikki_ground.webp',
    jumpCrouch: './assets/sprites/ikki_jump_crouch.webp',
  },
  athena: {
    ground: './assets/sprites/athena_ground.webp',
    jumpCrouch: './assets/sprites/athena_jump_crouch.webp',
  },
  hades: {
    ground: './assets/sprites/hades_ground.webp',
    jumpCrouch: './assets/sprites/hades_jump_crouch.webp',
  },
  poseidon: {
    ground: './assets/sprites/poseidon_ground.webp',
  },
  zeus: {
    ground: './assets/sprites/zeus_ground.webp',
  },
  apollo: {
    ground: './assets/sprites/apollo_ground.webp',
  },
  artemis: {
    ground: './assets/sprites/artemis_ground.webp',
  },
  thanatos: {
    ground: './assets/sprites/thanatos_ground.webp',
  },
  hypnos: {
    ground: './assets/sprites/hypnos_ground.webp',
  },
  loki: {
    ground: './assets/sprites/loki_ground.webp',
  },
  kouga: {
    ground: './assets/sprites/kouga_ground.webp',
  },
  mars: {
    ground: './assets/sprites/mars_ground.webp',
  },
  saturn: {
    ground: './assets/sprites/saturn_ground.webp',
  },
  saga: {
    ground: './assets/sprites/saga_ground.webp',
  },
  shaka: {
    ground: './assets/sprites/shaka_ground.webp',
  },
  mu: {
    ground: './assets/sprites/mu_ground.webp',
  },
  aldebaran: {
    ground: './assets/sprites/aldebaran_ground.webp',
  },
  deathmask: {
    ground: './assets/sprites/deathmask_ground.webp',
  },
  aiolia: {
    ground: './assets/sprites/aiolia_ground.webp',
  },
  dohko: {
    ground: './assets/sprites/dohko_ground.webp',
  },
  milo: {
    ground: './assets/sprites/milo_ground.webp',
  },
  aiolos: {
    ground: './assets/sprites/aiolos_ground.webp',
  },
  shura: {
    ground: './assets/sprites/shura_ground.webp',
  },
  camus: {
    ground: './assets/sprites/camus_ground.webp',
  },
  aphrodite: {
    ground: './assets/sprites/aphrodite_ground.webp',
  },
  jabu: {
    ground: './assets/sprites/jabu_ground.webp',
  },
  geki: {
    ground: './assets/sprites/geki_ground.webp',
  },
  ichi: {
    ground: './assets/sprites/ichi_ground.webp',
  },
  nachi: {
    ground: './assets/sprites/nachi_ground.webp',
  },
  ban: {
    ground: './assets/sprites/ban_ground.webp',
  },
  marin: {
    ground: './assets/sprites/marin_ground.webp',
  },
  shaina: {
    ground: './assets/sprites/shaina_ground.webp',
  },
  misty: {
    ground: './assets/sprites/misty_ground.webp',
  },
  algol: {
    ground: './assets/sprites/algol_ground.webp',
  },
  algethi: {
    ground: './assets/sprites/algethi_ground.webp',
  },
  sirius: {
    ground: './assets/sprites/sirius_ground.webp',
  },
  dio: {
    ground: './assets/sprites/dio_ground.webp',
  },
  jamian: {
    ground: './assets/sprites/jamian_ground.webp',
  },
  babel: {
    ground: './assets/sprites/babel_ground.webp',
  },
  asterion: {
    ground: './assets/sprites/asterion_ground.webp',
  },
  moses: {
    ground: './assets/sprites/moses_ground.webp',
  },
  siegfried: {
    ground: './assets/sprites/siegfried_ground.webp',
  },
  hilda: {
    ground: './assets/sprites/hilda_ground.webp',
  },
  thor: {
    ground: './assets/sprites/thor_ground.webp',
  },
  fenrir: {
    ground: './assets/sprites/fenrir_ground.webp',
  },
  hagen: {
    ground: './assets/sprites/hagen_ground.webp',
  },
  mime: {
    ground: './assets/sprites/mime_ground.webp',
  },
  alberich: {
    ground: './assets/sprites/alberich_ground.webp',
  },
  syd: {
    ground: './assets/sprites/syd_ground.webp',
  },
  frodi: {
    ground: './assets/sprites/frodi_ground.webp',
  },
  kanon: {
    ground: './assets/sprites/kanon_ground.webp',
  },
  sorrento: {
    ground: './assets/sprites/sorrento_ground.webp',
  },
  krishna: {
    ground: './assets/sprites/krishna_ground.webp',
  },
  io: {
    ground: './assets/sprites/io_ground.webp',
  },
  bian: {
    ground: './assets/sprites/bian_ground.webp',
  },
  kasa: {
    ground: './assets/sprites/kasa_ground.webp',
  },
  isaac: {
    ground: './assets/sprites/isaac_ground.webp',
  },
  aiolia_god: {
    ground: './assets/sprites/aiolia_god_ground.webp',
  },
  mu_god: {
    ground: './assets/sprites/mu_god_ground.webp',
  },
  aldebaran_god: {
    ground: './assets/sprites/aldebaran_god_ground.webp',
  },
  rhadamanthys: {
    ground: './assets/sprites/rhadamanthys_ground.webp',
  },
  minos: {
    ground: './assets/sprites/minos_ground.webp',
  },
  aiacos: {
    ground: './assets/sprites/aiacos_ground.webp',
  },
  saga_god: {
    ground: './assets/sprites/saga_god_ground.webp',
  },
  deathmask_god: {
    ground: './assets/sprites/deathmask_god_ground.webp',
  },
  shaka_god: {
    ground: './assets/sprites/shaka_god_ground.webp',
  },
  dohko_god: {
    ground: './assets/sprites/dohko_god_ground.webp',
  },
  milo_god: {
    ground: './assets/sprites/milo_god_ground.webp',
  },
  aiolos_god: {
    ground: './assets/sprites/aiolos_god_ground.webp',
  },
  shura_god: {
    ground: './assets/sprites/shura_god_ground.webp',
  },
  camus_god: {
    ground: './assets/sprites/camus_god_ground.webp',
  },
  aphrodite_god: {
    ground: './assets/sprites/aphrodite_god_ground.webp',
  },
};

export function getCustomSpriteThumbnailUrl(key: CustomSpriteKey): string {
  return `./assets/sprites/thumbs/${key}.webp`;
}

const SHEET_CONFIGS: Record<CustomSpriteKey, SheetBundleConfig> = {
  ikki: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.ikki.ground,
    jumpCrouchUrl: CUSTOM_SPRITE_SHEET_URLS.ikki.jumpCrouch,
    groundScale: 298 / 368,
    jumpCrouchScale: 298 / 325,
    groundOrigWidth: 1200,
    jumpCrouchOrigWidth: 1376,
    groundSpecs: [
      { id: 'A0', sx: 24, sy: 56, sw: 239, sh: 368, anchorX: 128, anchorY: 366 },
      { id: 'A1', sx: 330, sy: 53, sw: 232, sh: 371, anchorX: 121, anchorY: 369 },
      { id: 'A2', sx: 620, sy: 54, sw: 231, sh: 369, anchorX: 127, anchorY: 367 },
      { id: 'A3', sx: 916, sy: 55, sw: 244, sh: 369, anchorX: 133, anchorY: 367 },
      { id: 'A4', sx: 15, sy: 505, sw: 282, sh: 363, anchorX: 126, anchorY: 361 },
      { id: 'A5', sx: 306, sy: 505, sw: 292, sh: 362, anchorX: 124, anchorY: 360 },
      { id: 'A6', sx: 605, sy: 491, sw: 282, sh: 377, anchorX: 145, anchorY: 375 },
      { id: 'A7', sx: 927, sy: 504, sw: 247, sh: 363, anchorX: 141, anchorY: 361 },
    ],
    jumpCrouchSpecs: [
      { id: 'B0', sx: 31, sy: 74, sw: 190, sh: 293, anchorX: 101, anchorY: 291 },
      { id: 'B1', sx: 281, sy: 99, sw: 260, sh: 265, anchorX: 107, anchorY: 263 },
      { id: 'B2', sx: 555, sy: 101, sw: 290, sh: 263, anchorX: 125, anchorY: 261 },
      { id: 'B3', sx: 876, sy: 24, sw: 186, sh: 337, anchorX: 83, anchorY: 335 },
      { id: 'B4', sx: 1136, sy: 6, sw: 192, sh: 328, anchorX: 68, anchorY: 326 },
      { id: 'B5', sx: 41, sy: 391, sw: 174, sh: 326, anchorX: 74, anchorY: 324 },
      { id: 'B6', sx: 279, sy: 392, sw: 236, sh: 322, anchorX: 102, anchorY: 320 },
      { id: 'B7', sx: 584, sy: 429, sw: 182, sh: 325, anchorX: 103, anchorY: 323 },
      { id: 'B8', sx: 811, sy: 648, sw: 311, sh: 106, anchorX: 167, anchorY: 104 },
      {
        id: 'B9',
        sx: 1088,
        sy: 391,
        sw: 265,
        sh: 363,
        anchorX: 112,
        anchorY: 361,
        clearRects: [{ x: 0, y: 648 - 391, w: 1124 - 1088, h: 363 - (648 - 391) }],
      },
    ],
  },
  athena: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.athena.ground,
    jumpCrouchUrl: CUSTOM_SPRITE_SHEET_URLS.athena.jumpCrouch,
    groundScale: 324 / 375,
    jumpCrouchScale: 282 / 274,
    groundOrigWidth: 1200,
    jumpCrouchOrigWidth: 1376,
    groundSpecs: [
      { id: 'A0', sx: 18, sy: 54, sw: 269, sh: 375, anchorX: 137, anchorY: 373 },
      { id: 'A1', sx: 316, sy: 54, sw: 257, sh: 375, anchorX: 133, anchorY: 373 },
      { id: 'A2', sx: 611, sy: 54, sw: 252, sh: 375, anchorX: 131, anchorY: 373 },
      { id: 'A3', sx: 907, sy: 101, sw: 245, sh: 325, anchorX: 141, anchorY: 323 },
      { id: 'A4', sx: 9, sy: 552, sw: 291, sh: 327, anchorX: 125, anchorY: 325 },
      { id: 'A5', sx: 300, sy: 523, sw: 300, sh: 355, anchorX: 144, anchorY: 353 },
      { id: 'A6', sx: 600, sy: 480, sw: 294, sh: 398, anchorX: 150, anchorY: 396 },
      { id: 'A7', sx: 913, sy: 538, sw: 271, sh: 340, anchorX: 153, anchorY: 338 },
    ],
    jumpCrouchSpecs: [
      { id: 'B0', sx: 18, sy: 70, sw: 206, sh: 281, anchorX: 119, anchorY: 279 },
      { id: 'B1', sx: 275, sy: 127, sw: 274, sh: 223, anchorX: 103, anchorY: 221 },
      { id: 'B2', sx: 557, sy: 122, sw: 264, sh: 233, anchorX: 139, anchorY: 231 },
      { id: 'B3', sx: 843, sy: 67, sw: 209, sh: 294, anchorX: 124, anchorY: 292 },
      { id: 'B4', sx: 1122, sy: 53, sw: 210, sh: 299, anchorX: 114, anchorY: 297 },
      { id: 'B5', sx: 26, sy: 440, sw: 249, sh: 283, anchorX: 112, anchorY: 281 },
      { id: 'B6', sx: 275, sy: 436, sw: 267, sh: 319, anchorX: 131, anchorY: 317 },
      { id: 'B7', sx: 566, sy: 481, sw: 226, sh: 274, anchorX: 128, anchorY: 272 },
      { id: 'B8', sx: 831, sy: 656, sw: 263, sh: 97, anchorX: 116, anchorY: 95 },
      { id: 'B9', sx: 1113, sy: 424, sw: 250, sh: 331, anchorX: 127, anchorY: 329 },
    ],
  },
  hades: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.hades.ground,
    jumpCrouchUrl: CUSTOM_SPRITE_SHEET_URLS.hades.jumpCrouch,
    groundScale: 350 / 402,
    jumpCrouchScale: 304 / 280,
    groundOrigWidth: 1200,
    jumpCrouchOrigWidth: 1376,
    groundSpecs: [
      { id: 'A0', sx: 7, sy: 27, sw: 281, sh: 402, anchorX: 141, anchorY: 400 },
      { id: 'A1', sx: 307, sy: 27, sw: 281, sh: 401, anchorX: 141, anchorY: 399 },
      { id: 'A2', sx: 605, sy: 26, sw: 278, sh: 404, anchorX: 146, anchorY: 402 },
      { id: 'A3', sx: 902, sy: 37, sw: 287, sh: 392, anchorX: 147, anchorY: 390 },
      { id: 'A4', sx: 1, sy: 523, sw: 298, sh: 369, anchorX: 141, anchorY: 367 },
      { id: 'A5', sx: 301, sy: 526, sw: 298, sh: 367, anchorX: 149, anchorY: 365 },
      { id: 'A6', sx: 601, sy: 456, sw: 298, sh: 437, anchorX: 153, anchorY: 435 },
      { id: 'A7', sx: 902, sy: 533, sw: 286, sh: 359, anchorX: 171, anchorY: 357 },
    ],
    jumpCrouchSpecs: [
      { id: 'B0', sx: 24, sy: 102, sw: 222, sh: 248, anchorX: 108, anchorY: 246 },
      { id: 'B1', sx: 279, sy: 102, sw: 266, sh: 248, anchorX: 109, anchorY: 246 },
      { id: 'B2', sx: 551, sy: 97, sw: 273, sh: 253, anchorX: 133, anchorY: 251 },
      { id: 'B3', sx: 842, sy: 2, sw: 221, sh: 348, anchorX: 104, anchorY: 346 },
      { id: 'B4', sx: 1108, sy: 1, sw: 256, sh: 333, anchorX: 120, anchorY: 331 },
      { id: 'B5', sx: 35, sy: 408, sw: 181, sh: 331, anchorX: 95, anchorY: 329 },
      { id: 'B6', sx: 282, sy: 396, sw: 266, sh: 330, anchorX: 115, anchorY: 328 },
      { id: 'B7', sx: 569, sy: 459, sw: 238, sh: 280, anchorX: 119, anchorY: 278 },
      { id: 'B8', sx: 829, sy: 644, sw: 267, sh: 90, anchorX: 115, anchorY: 88 },
      { id: 'B9', sx: 1112, sy: 388, sw: 248, sh: 351, anchorX: 122, anchorY: 349 },
    ],
  },
  poseidon: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.poseidon.ground,
    groundScale: 342 / 768,
    groundSpecs: [
      { id: 'A0', sx: 41, sy: 81, sw: 488, sh: 768, anchorX: 278, anchorY: 765 },
      { id: 'A1', sx: 630, sy: 87, sw: 446, sh: 761, anchorX: 230, anchorY: 758 },
      { id: 'A2', sx: 1187, sy: 130, sw: 536, sh: 717, anchorX: 277, anchorY: 714 },
      { id: 'A3', sx: 1767, sy: 143, sw: 534, sh: 703, anchorX: 276, anchorY: 700 },
      { id: 'A4', sx: 14, sy: 1061, sw: 556, sh: 652, anchorX: 253, anchorY: 649 },
      { id: 'A5', sx: 606, sy: 1033, sw: 548, sh: 679, anchorX: 258, anchorY: 676 },
      { id: 'A6', sx: 1173, sy: 965, sw: 561, sh: 775, anchorX: 289, anchorY: 772 },
      { id: 'A7', sx: 1778, sy: 1006, sw: 522, sh: 712, anchorX: 276, anchorY: 709 },
    ],
  },
  zeus: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.zeus.ground,
    groundScale: 346 / 735,
    groundSpecs: [
      { id: 'A0', sx: 34, sy: 94, sw: 479, sh: 735, anchorX: 242, anchorY: 732 },
      { id: 'A1', sx: 628, sy: 161, sw: 449, sh: 668, anchorX: 224, anchorY: 665 },
      { id: 'A2', sx: 1194, sy: 162, sw: 451, sh: 664, anchorX: 294, anchorY: 661 },
      { id: 'A3', sx: 1780, sy: 169, sw: 482, sh: 658, anchorX: 274, anchorY: 655 },
      { id: 'A4', sx: 22, sy: 1062, sw: 559, sh: 639, anchorX: 264, anchorY: 636 },
      { id: 'A5', sx: 587, sy: 992, sw: 578, sh: 748, anchorX: 301, anchorY: 745 },
      { id: 'A6', sx: 1171, sy: 992, sw: 578, sh: 709, anchorX: 269, anchorY: 706 },
      { id: 'A7', sx: 1789, sy: 1058, sw: 511, sh: 643, anchorX: 253, anchorY: 640 },
    ],
  },
  apollo: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.apollo.ground,
    groundScale: 310 / 656,
    groundSpecs: [
      { id: 'A0', sx: 31, sy: 139, sw: 479, sh: 656, anchorX: 265, anchorY: 653 },
      { id: 'A1', sx: 619, sy: 139, sw: 439, sh: 656, anchorX: 262, anchorY: 653 },
      { id: 'A2', sx: 1199, sy: 138, sw: 425, sh: 654, anchorX: 271, anchorY: 651 },
      { id: 'A3', sx: 1778, sy: 148, sw: 469, sh: 644, anchorX: 266, anchorY: 641 },
      { id: 'A4', sx: 15, sy: 1045, sw: 567, sh: 625, anchorX: 269, anchorY: 622 },
      { id: 'A5', sx: 597, sy: 1047, sw: 568, sh: 621, anchorX: 279, anchorY: 618 },
      { id: 'A6', sx: 1168, sy: 880, sw: 584, sh: 800, anchorX: 292, anchorY: 797 },
      { id: 'A7', sx: 1789, sy: 1040, sw: 501, sh: 632, anchorX: 288, anchorY: 629 },
    ],
  },
  artemis: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.artemis.ground,
    groundScale: 302 / 626,
    groundSpecs: [
      { id: 'A0', sx: 56, sy: 158, sw: 459, sh: 626, anchorX: 216, anchorY: 623 },
      { id: 'A1', sx: 640, sy: 158, sw: 458, sh: 627, anchorX: 213, anchorY: 623 },
      { id: 'A2', sx: 1204, sy: 159, sw: 483, sh: 623, anchorX: 288, anchorY: 619 },
      { id: 'A3', sx: 1793, sy: 166, sw: 493, sh: 612, anchorX: 252, anchorY: 609 },
      { id: 'A4', sx: 32, sy: 959, sw: 542, sh: 702, anchorX: 256, anchorY: 698 },
      { id: 'A5', sx: 593, sy: 966, sw: 561, sh: 692, anchorX: 244, anchorY: 688 },
      { id: 'A6', sx: 1179, sy: 891, sw: 565, sh: 772, anchorX: 291, anchorY: 766 },
      { id: 'A7', sx: 1795, sy: 1040, sw: 490, sh: 620, anchorX: 236, anchorY: 617 },
    ],
  },
  thanatos: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.thanatos.ground,
    groundScale: 348 / 700,
    groundSpecs: [
      { id: 'A0', sx: 23, sy: 140, sw: 516, sh: 700, anchorX: 263, anchorY: 697 },
      { id: 'A1', sx: 609, sy: 141, sw: 512, sh: 699, anchorX: 263, anchorY: 696 },
      { id: 'A2', sx: 1190, sy: 144, sw: 490, sh: 695, anchorX: 333, anchorY: 692 },
      { id: 'A3', sx: 1768, sy: 153, sw: 494, sh: 681, anchorX: 287, anchorY: 677 },
      { id: 'A4', sx: 15, sy: 1032, sw: 566, sh: 679, anchorX: 254, anchorY: 675 },
      { id: 'A5', sx: 595, sy: 996, sw: 570, sh: 715, anchorX: 248, anchorY: 711 },
      { id: 'A6', sx: 1172, sy: 945, sw: 577, sh: 767, anchorX: 251, anchorY: 763 },
      { id: 'A7', sx: 1774, sy: 1042, sw: 527, sh: 670, anchorX: 246, anchorY: 666 },
    ],
  },
  hypnos: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.hypnos.ground,
    groundScale: 342 / 682,
    groundSpecs: [
      { id: 'A0', sx: 32, sy: 163, sw: 490, sh: 682, anchorX: 256, anchorY: 678 },
      { id: 'A1', sx: 620, sy: 163, sw: 475, sh: 682, anchorX: 257, anchorY: 678 },
      { id: 'A2', sx: 1199, sy: 160, sw: 467, sh: 681, anchorX: 310, anchorY: 677 },
      { id: 'A3', sx: 1781, sy: 170, sw: 474, sh: 668, anchorX: 281, anchorY: 665 },
      { id: 'A4', sx: 21, sy: 1047, sw: 535, sh: 672, anchorX: 270, anchorY: 668 },
      { id: 'A5', sx: 604, sy: 1050, sw: 530, sh: 669, anchorX: 280, anchorY: 665 },
      { id: 'A6', sx: 1183, sy: 971, sw: 548, sh: 748, anchorX: 274, anchorY: 744 },
      { id: 'A7', sx: 1782, sy: 1052, sw: 527, sh: 667, anchorX: 256, anchorY: 663 },
    ],
  },
  loki: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.loki.ground,
    groundScale: 348 / 739,
    groundSpecs: [
      { id: 'A0', sx: 54, sy: 44, sw: 449, sh: 739, anchorX: 219, anchorY: 736 },
      { id: 'A1', sx: 630, sy: 40, sw: 460, sh: 744, anchorX: 226, anchorY: 740 },
      { id: 'A2', sx: 1212, sy: 109, sw: 487, sh: 672, anchorX: 289, anchorY: 669 },
      { id: 'A3', sx: 1782, sy: 149, sw: 523, sh: 631, anchorX: 246, anchorY: 628 },
      { id: 'A4', sx: 24, sy: 1034, sw: 560, sh: 624, anchorX: 259, anchorY: 620 },
      { id: 'A5', sx: 584, sy: 1012, sw: 584, sh: 644, anchorX: 248, anchorY: 640 },
      { id: 'A6', sx: 1168, sy: 934, sw: 584, sh: 722, anchorX: 280, anchorY: 718 },
      { id: 'A7', sx: 1752, sy: 967, sw: 519, sh: 692, anchorX: 336, anchorY: 688 },
    ],
  },
  kouga: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.kouga.ground,
    groundScale: 298 / 670,
    groundSpecs: [
      { id: 'A0', sx: 75, sy: 134, sw: 434, sh: 670, anchorX: 192, anchorY: 666 },
      { id: 'A1', sx: 659, sy: 134, sw: 432, sh: 670, anchorX: 193, anchorY: 667 },
      { id: 'A2', sx: 1259, sy: 137, sw: 407, sh: 659, anchorX: 293, anchorY: 656 },
      { id: 'A3', sx: 1819, sy: 135, sw: 439, sh: 669, anchorX: 201, anchorY: 665 },
      { id: 'A4', sx: 53, sy: 1013, sw: 497, sh: 659, anchorX: 204, anchorY: 656 },
      { id: 'A5', sx: 612, sy: 1023, sw: 552, sh: 649, anchorX: 208, anchorY: 646 },
      { id: 'A6', sx: 1184, sy: 912, sw: 564, sh: 774, anchorX: 195, anchorY: 758 },
      { id: 'A7', sx: 1757, sy: 1009, sw: 505, sh: 663, anchorX: 269, anchorY: 660 },
    ],
  },
  mars: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.mars.ground,
    groundScale: 334 / 708,
    groundSpecs: [
      { id: 'A0', sx: 25, sy: 92, sw: 509, sh: 708, anchorX: 246, anchorY: 704 },
      { id: 'A1', sx: 618, sy: 92, sw: 484, sh: 707, anchorX: 243, anchorY: 704 },
      { id: 'A2', sx: 1193, sy: 90, sw: 487, sh: 706, anchorX: 348, anchorY: 703 },
      { id: 'A3', sx: 1778, sy: 104, sw: 500, sh: 696, anchorX: 237, anchorY: 692 },
      { id: 'A4', sx: 17, sy: 998, sw: 550, sh: 677, anchorX: 221, anchorY: 673 },
      { id: 'A5', sx: 599, sy: 908, sw: 562, sh: 767, anchorX: 233, anchorY: 763 },
      { id: 'A6', sx: 1172, sy: 923, sw: 577, sh: 754, anchorX: 220, anchorY: 750 },
      { id: 'A7', sx: 1775, sy: 1000, sw: 527, sh: 675, anchorX: 173, anchorY: 672 },
    ],
  },
  saturn: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.saturn.ground,
    groundScale: 344 / 691,
    groundSpecs: [
      { id: 'A0', sx: 52, sy: 139, sw: 465, sh: 691, anchorX: 255, anchorY: 688 },
      { id: 'A1', sx: 635, sy: 137, sw: 466, sh: 693, anchorX: 255, anchorY: 690 },
      { id: 'A2', sx: 1206, sy: 135, sw: 494, sh: 692, anchorX: 308, anchorY: 688 },
      { id: 'A3', sx: 1787, sy: 159, sw: 483, sh: 668, anchorX: 239, anchorY: 664 },
      { id: 'A4', sx: 20, sy: 1049, sw: 548, sh: 645, anchorX: 228, anchorY: 642 },
      { id: 'A5', sx: 601, sy: 1021, sw: 558, sh: 672, anchorX: 239, anchorY: 668 },
      { id: 'A6', sx: 1182, sy: 1017, sw: 567, sh: 677, anchorX: 224, anchorY: 673 },
      { id: 'A7', sx: 1789, sy: 1047, sw: 509, sh: 647, anchorX: 232, anchorY: 644 },
    ],
  },
  saga: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.saga.ground,
    groundScale: 316 / 718,
    groundSpecs: [
      { id: 'A0', sx: 43, sy: 122, sw: 447, sh: 718, anchorX: 225, anchorY: 714 },
      { id: 'A1', sx: 631, sy: 121, sw: 437, sh: 719, anchorX: 225, anchorY: 715 },
      { id: 'A2', sx: 1195, sy: 120, sw: 467, sh: 718, anchorX: 350, anchorY: 713 },
      { id: 'A3', sx: 1783, sy: 134, sw: 491, sh: 705, anchorX: 237, anchorY: 701 },
      { id: 'A4', sx: 20, sy: 1020, sw: 543, sh: 692, anchorX: 239, anchorY: 688 },
      { id: 'A5', sx: 598, sy: 1031, sw: 550, sh: 678, anchorX: 271, anchorY: 674 },
      { id: 'A6', sx: 1182, sy: 1036, sw: 529, sh: 677, anchorX: 225, anchorY: 674 },
      { id: 'A7', sx: 1790, sy: 1016, sw: 510, sh: 696, anchorX: 177, anchorY: 693 },
    ],
  },
  shaka: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.shaka.ground,
    groundScale: 310 / 689,
    groundSpecs: [
      { id: 'A0', sx: 69, sy: 147, sw: 405, sh: 689, anchorX: 216, anchorY: 684 },
      { id: 'A1', sx: 652, sy: 148, sw: 405, sh: 688, anchorX: 215, anchorY: 683 },
      { id: 'A2', sx: 1209, sy: 148, sw: 416, sh: 684, anchorX: 302, anchorY: 680 },
      { id: 'A3', sx: 1787, sy: 161, sw: 477, sh: 666, anchorX: 249, anchorY: 661 },
      { id: 'A4', sx: 24, sy: 1048, sw: 557, sh: 656, anchorX: 238, anchorY: 651 },
      { id: 'A5', sx: 604, sy: 1040, sw: 560, sh: 663, anchorX: 242, anchorY: 659 },
      { id: 'A6', sx: 1190, sy: 1001, sw: 539, sh: 698, anchorX: 270, anchorY: 695 },
      { id: 'A7', sx: 1804, sy: 1029, sw: 493, sh: 675, anchorX: 248, anchorY: 671 },
    ],
  },
  mu: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.mu.ground,
    groundScale: 312 / 677,
    groundSpecs: [
      { id: 'A0', sx: 60, sy: 156, sw: 442, sh: 677, anchorX: 236, anchorY: 674 },
      { id: 'A1', sx: 643, sy: 157, sw: 420, sh: 677, anchorX: 232, anchorY: 673 },
      { id: 'A2', sx: 1200, sy: 157, sw: 446, sh: 676, anchorX: 282, anchorY: 673 },
      { id: 'A3', sx: 1789, sy: 176, sw: 465, sh: 657, anchorX: 258, anchorY: 654 },
      { id: 'A4', sx: 24, sy: 1058, sw: 550, sh: 650, anchorX: 258, anchorY: 647 },
      { id: 'A5', sx: 604, sy: 1035, sw: 548, sh: 672, anchorX: 258, anchorY: 669 },
      { id: 'A6', sx: 1186, sy: 1023, sw: 556, sh: 684, anchorX: 259, anchorY: 680 },
      { id: 'A7', sx: 1782, sy: 1051, sw: 510, sh: 656, anchorX: 286, anchorY: 652 },
    ],
  },
  aldebaran: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aldebaran.ground,
    groundScale: 354 / 722,
    groundSpecs: [
      { id: 'A0', sx: 63, sy: 100, sw: 429, sh: 722, anchorX: 240, anchorY: 719 },
      { id: 'A1', sx: 642, sy: 100, sw: 464, sh: 722, anchorX: 242, anchorY: 719 },
      { id: 'A2', sx: 1203, sy: 107, sw: 442, sh: 715, anchorX: 282, anchorY: 711 },
      { id: 'A3', sx: 1778, sy: 113, sw: 471, sh: 706, anchorX: 269, anchorY: 703 },
      { id: 'A4', sx: 13, sy: 994, sw: 557, sh: 693, anchorX: 274, anchorY: 690 },
      { id: 'A5', sx: 587, sy: 1011, sw: 560, sh: 665, anchorX: 253, anchorY: 661 },
      { id: 'A6', sx: 1171, sy: 996, sw: 578, sh: 721, anchorX: 281, anchorY: 716 },
      { id: 'A7', sx: 1780, sy: 1000, sw: 522, sh: 688, anchorX: 260, anchorY: 685 },
    ],
  },
  deathmask: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.deathmask.ground,
    groundScale: 318 / 739,
    groundSpecs: [
      { id: 'A0', sx: 29, sy: 97, sw: 491, sh: 739, anchorX: 271, anchorY: 736 },
      { id: 'A1', sx: 622, sy: 97, sw: 482, sh: 738, anchorX: 250, anchorY: 735 },
      { id: 'A2', sx: 1191, sy: 92, sw: 489, sh: 742, anchorX: 361, anchorY: 739 },
      { id: 'A3', sx: 1775, sy: 106, sw: 504, sh: 723, anchorX: 278, anchorY: 719 },
      { id: 'A4', sx: 15, sy: 983, sw: 553, sh: 726, anchorX: 280, anchorY: 723 },
      { id: 'A5', sx: 598, sy: 985, sw: 564, sh: 722, anchorX: 282, anchorY: 719 },
      { id: 'A6', sx: 1179, sy: 890, sw: 561, sh: 822, anchorX: 282, anchorY: 818 },
      { id: 'A7', sx: 1782, sy: 984, sw: 522, sh: 727, anchorX: 280, anchorY: 724 },
    ],
  },
  aiolia: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aiolia.ground,
    groundScale: 316 / 577,
    groundSpecs: [
      { id: 'A0', sx: 58, sy: 257, sw: 424, sh: 577, anchorX: 239, anchorY: 564 },
      { id: 'A1', sx: 636, sy: 256, sw: 425, sh: 578, anchorX: 240, anchorY: 565 },
      { id: 'A2', sx: 1222, sy: 250, sw: 397, sh: 585, anchorX: 243, anchorY: 569 },
      { id: 'A3', sx: 1791, sy: 257, sw: 424, sh: 575, anchorX: 253, anchorY: 562 },
      { id: 'A4', sx: 34, sy: 996, sw: 550, sh: 572, anchorX: 249, anchorY: 560 },
      { id: 'A5', sx: 584, sy: 927, sw: 584, sh: 636, anchorX: 243, anchorY: 624 },
      { id: 'A6', sx: 1178, sy: 872, sw: 576, sh: 709, anchorX: 245, anchorY: 686 },
      { id: 'A7', sx: 1791, sy: 991, sw: 475, sh: 585, anchorX: 271, anchorY: 571 },
    ],
  },
  dohko: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.dohko.ground,
    groundScale: 320 / 601,
    groundSpecs: [
      { id: 'A0', sx: 56, sy: 235, sw: 447, sh: 601, anchorX: 246, anchorY: 586 },
      { id: 'A1', sx: 635, sy: 235, sw: 448, sh: 601, anchorX: 243, anchorY: 586 },
      { id: 'A2', sx: 1196, sy: 248, sw: 470, sh: 587, anchorX: 283, anchorY: 577 },
      { id: 'A3', sx: 1786, sy: 243, sw: 458, sh: 586, anchorX: 255, anchorY: 571 },
      {
        id: 'A4',
        sx: 41,
        sy: 1024,
        sw: 642,
        sh: 595,
        anchorX: 251,
        anchorY: 581,
        clearRects: [{ x: 528, y: 221, w: 114, h: 374 }],
      },
      {
        id: 'A5',
        sx: 570,
        sy: 1027,
        sw: 644,
        sh: 588,
        anchorX: 264,
        anchorY: 573,
        clearRects: [
          { x: 0, y: 0, w: 114, h: 208 },
          { x: 568, y: 218, w: 76, h: 370 },
        ],
      },
      {
        id: 'A6',
        sx: 1138,
        sy: 971,
        sw: 660,
        sh: 648,
        anchorX: 328,
        anchorY: 632,
        clearRects: [{ x: 0, y: 0, w: 76, h: 259 }],
      },
      { id: 'A7', sx: 1825, sy: 1016, sw: 455, sh: 603, anchorX: 256, anchorY: 588 },
    ],
  },
  milo: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.milo.ground,
    groundScale: 334 / 652,
    groundSpecs: [
      { id: 'A0', sx: 61, sy: 176, sw: 441, sh: 652, anchorX: 243, anchorY: 636 },
      { id: 'A1', sx: 645, sy: 175, sw: 394, sh: 655, anchorX: 239, anchorY: 639 },
      { id: 'A2', sx: 1188, sy: 172, sw: 464, sh: 651, anchorX: 293, anchorY: 640 },
      { id: 'A3', sx: 1771, sy: 180, sw: 454, sh: 644, anchorX: 250, anchorY: 628 },
      {
        id: 'A4',
        sx: 44,
        sy: 983,
        sw: 558,
        sh: 639,
        anchorX: 256,
        anchorY: 623,
        clearRects: [{ x: 524, y: 337, w: 34, h: 302 }],
      },
      {
        id: 'A5',
        sx: 570,
        sy: 986,
        sw: 688,
        sh: 636,
        anchorX: 292,
        anchorY: 620,
        clearRects: [
          { x: 0, y: 0, w: 32, h: 214 },
          { x: 570, y: 259, w: 118, h: 377 },
        ],
      },
      {
        id: 'A6',
        sx: 1140,
        sy: 973,
        sw: 716,
        sh: 648,
        anchorX: 309,
        anchorY: 631,
        clearRects: [
          { x: 0, y: 0, w: 116, h: 212 },
          { x: 656, y: 257, w: 60, h: 391 },
        ],
      },
      {
        id: 'A7',
        sx: 1794,
        sy: 996,
        sw: 472,
        sh: 631,
        anchorX: 308,
        anchorY: 615,
        clearRects: [{ x: 0, y: 0, w: 64, h: 204 }],
      },
    ],
  },
  aiolos: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aiolos.ground,
    groundScale: 348 / 682,
    groundSpecs: [
      { id: 'A0', sx: 31, sy: 154, sw: 497, sh: 682, anchorX: 274, anchorY: 676 },
      { id: 'A1', sx: 614, sy: 230, sw: 490, sh: 606, anchorX: 263, anchorY: 600 },
      { id: 'A2', sx: 1192, sy: 219, sw: 510, sh: 616, anchorX: 268, anchorY: 610 },
      { id: 'A3', sx: 1785, sy: 123, sw: 504, sh: 713, anchorX: 232, anchorY: 707 },
      {
        id: 'A4',
        sx: 20,
        sy: 975,
        sw: 586,
        sh: 697,
        anchorX: 257,
        anchorY: 691,
        clearRects: [{ x: 564, y: 370, w: 22, h: 327 }],
      },
      {
        id: 'A5',
        sx: 591,
        sy: 953,
        sw: 577,
        sh: 723,
        anchorX: 248,
        anchorY: 716,
        clearRects: [{ x: 0, y: 132, w: 17, h: 210 }],
      },
      {
        id: 'A6',
        sx: 1168,
        sy: 924,
        sw: 670,
        sh: 752,
        anchorX: 260,
        anchorY: 746,
        clearRects: [{ x: 604, y: 406, w: 66, h: 346 }],
      },
      {
        id: 'A7',
        sx: 1777,
        sy: 1076,
        sw: 514,
        sh: 610,
        anchorX: 195,
        anchorY: 603,
        clearRects: [{ x: 0, y: 0, w: 61, h: 209 }],
      },
    ],
  },
  shura: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.shura.ground,
    groundScale: 342 / 722,
    groundSpecs: [
      { id: 'A0', sx: 50, sy: 111, sw: 465, sh: 722, anchorX: 259, anchorY: 716 },
      { id: 'A1', sx: 638, sy: 109, sw: 530, sh: 724, anchorX: 239, anchorY: 718 },
      { id: 'A2', sx: 1168, sy: 136, sw: 520, sh: 694, anchorX: 295, anchorY: 688 },
      { id: 'A3', sx: 1776, sy: 124, sw: 471, sh: 710, anchorX: 247, anchorY: 702 },
      { id: 'A4', sx: 43, sy: 953, sw: 505, sh: 710, anchorX: 259, anchorY: 704 },
      { id: 'A5', sx: 546, sy: 990, sw: 600, sh: 668, anchorX: 292, anchorY: 662 },
      {
        id: 'A6',
        sx: 1146,
        sy: 931,
        sw: 662,
        sh: 725,
        anchorX: 290,
        anchorY: 719,
        clearRects: [{ x: 642, y: 419, w: 20, h: 306 }],
      },
      {
        id: 'A7',
        sx: 1790,
        sy: 984,
        sw: 496,
        sh: 694,
        anchorX: 215,
        anchorY: 687,
        clearRects: [{ x: 0, y: 6, w: 18, h: 360 }],
      },
    ],
  },
  camus: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.camus.ground,
    groundScale: 318 / 605,
    groundSpecs: [
      { id: 'A0', sx: 55, sy: 221, sw: 443, sh: 609, anchorX: 242, anchorY: 598 },
      { id: 'A1', sx: 646, sy: 216, sw: 418, sh: 618, anchorX: 226, anchorY: 603 },
      { id: 'A2', sx: 1195, sy: 206, sw: 462, sh: 628, anchorX: 256, anchorY: 611 },
      { id: 'A3', sx: 1790, sy: 236, sw: 468, sh: 598, anchorX: 246, anchorY: 582 },
      { id: 'A4', sx: 30, sy: 1054, sw: 560, sh: 596, anchorX: 254, anchorY: 588 },
      {
        id: 'A5',
        sx: 590,
        sy: 1055,
        sw: 590,
        sh: 595,
        anchorX: 269,
        anchorY: 586,
        clearRects: [{ x: 566, y: 305, w: 24, h: 290 }],
      },
      {
        id: 'A6',
        sx: 1164,
        sy: 880,
        sw: 598,
        sh: 792,
        anchorX: 285,
        anchorY: 765,
        clearRects: [{ x: 0, y: 230, w: 16, h: 250 }],
      },
      { id: 'A7', sx: 1790, sy: 1051, sw: 500, sh: 609, anchorX: 313, anchorY: 595 },
    ],
  },
  aphrodite: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aphrodite.ground,
    groundScale: 316 / 620,
    groundSpecs: [
      { id: 'A0', sx: 75, sy: 214, sw: 391, sh: 620, anchorX: 217, anchorY: 612 },
      { id: 'A1', sx: 654, sy: 215, sw: 385, sh: 619, anchorX: 218, anchorY: 611 },
      { id: 'A2', sx: 1198, sy: 215, sw: 444, sh: 619, anchorX: 258, anchorY: 610 },
      { id: 'A3', sx: 1749, sy: 222, sw: 501, sh: 610, anchorX: 285, anchorY: 600 },
      {
        id: 'A4',
        sx: 33,
        sy: 1006,
        sw: 609,
        sh: 601,
        anchorX: 263,
        anchorY: 591,
        clearRects: [{ x: 521, y: 229, w: 88, h: 372 }],
      },
      {
        id: 'A5',
        sx: 558,
        sy: 989,
        sw: 630,
        sh: 614,
        anchorX: 283,
        anchorY: 608,
        clearRects: [
          { x: 0, y: 31, w: 86, h: 205 },
          { x: 560, y: 351, w: 70, h: 263 },
        ],
      },
      {
        id: 'A6',
        sx: 1116,
        sy: 889,
        sw: 683,
        sh: 719,
        anchorX: 306,
        anchorY: 711,
        clearRects: [
          { x: 0, y: 0, w: 58, h: 365 },
          { x: 668, y: 383, w: 15, h: 336 },
        ],
      },
      {
        id: 'A7',
        sx: 1797,
        sy: 1026,
        sw: 481,
        sh: 590,
        anchorX: 235,
        anchorY: 579,
        clearRects: [{ x: 0, y: 0, w: 9, h: 242 }],
      },
    ],
  },
  jabu: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.jabu.ground,
    groundScale: 326 / 667,
    groundSpecs: [
      { id: 'A0', sx: 86, sy: 159, sw: 420, sh: 667, anchorX: 208, anchorY: 661 },
      { id: 'A1', sx: 670, sy: 158, sw: 411, sh: 668, anchorX: 206, anchorY: 662 },
      { id: 'A2', sx: 1278, sy: 152, sw: 364, sh: 673, anchorX: 183, anchorY: 664 },
      { id: 'A3', sx: 1838, sy: 167, sw: 404, sh: 659, anchorX: 202, anchorY: 651 },
      { id: 'A4', sx: 71, sy: 1014, sw: 499, sh: 665, anchorX: 214, anchorY: 654 },
      { id: 'A5', sx: 584, sy: 979, sw: 506, sh: 663, anchorX: 280, anchorY: 657 },
      { id: 'A6', sx: 1176, sy: 990, sw: 567, sh: 676, anchorX: 260, anchorY: 670 },
      { id: 'A7', sx: 1822, sy: 969, sw: 444, sh: 708, anchorX: 250, anchorY: 700 },
    ],
  },
  geki: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.geki.ground,
    groundScale: 344 / 598,
    groundSpecs: [
      { id: 'A0', sx: 63, sy: 235, sw: 484, sh: 598, anchorX: 228, anchorY: 585 },
      { id: 'A1', sx: 654, sy: 222, sw: 468, sh: 612, anchorX: 219, anchorY: 598 },
      { id: 'A2', sx: 1246, sy: 207, sw: 428, sh: 625, anchorX: 207, anchorY: 604 },
      { id: 'A3', sx: 1806, sy: 238, sw: 454, sh: 596, anchorX: 229, anchorY: 584 },
      {
        id: 'A4',
        sx: 46,
        sy: 1006,
        sw: 496,
        sh: 582,
        anchorX: 234,
        anchorY: 573,
        clearRects: [{ x: 472, y: 404, w: 24, h: 178 }],
      },
      {
        id: 'A5',
        sx: 520,
        sy: 963,
        sw: 650,
        sh: 623,
        anchorX: 270,
        anchorY: 615,
        clearRects: [{ x: 588, y: 357, w: 62, h: 266 }],
      },
      {
        id: 'A6',
        sx: 1106,
        sy: 904,
        sw: 698,
        sh: 730,
        anchorX: 338,
        anchorY: 716,
        clearRects: [
          { x: 0, y: 116, w: 72, h: 295 },
          { x: 656, y: 136, w: 42, h: 295 },
        ],
      },
      {
        id: 'A7',
        sx: 1782,
        sy: 966,
        sw: 516,
        sh: 628,
        anchorX: 290,
        anchorY: 615,
        clearRects: [{ x: 0, y: 379, w: 24, h: 249 }],
      },
    ],
  },
  ichi: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.ichi.ground,
    groundScale: 312 / 675,
    groundSpecs: [
      { id: 'A0', sx: 78, sy: 151, sw: 428, sh: 675, anchorX: 205, anchorY: 668 },
      { id: 'A1', sx: 662, sy: 151, sw: 420, sh: 673, anchorX: 207, anchorY: 668 },
      { id: 'A2', sx: 1286, sy: 142, sw: 348, sh: 684, anchorX: 159, anchorY: 677 },
      { id: 'A3', sx: 1838, sy: 142, sw: 403, sh: 684, anchorX: 201, anchorY: 677 },
      { id: 'A4', sx: 46, sy: 1022, sw: 586, sh: 661, anchorX: 218, anchorY: 656 },
      { id: 'A5', sx: 632, sy: 1022, sw: 572, sh: 660, anchorX: 215, anchorY: 656 },
      { id: 'A6', sx: 1204, sy: 1023, sw: 597, sh: 661, anchorX: 220, anchorY: 657 },
      { id: 'A7', sx: 1830, sy: 1000, sw: 435, sh: 686, anchorX: 221, anchorY: 679 },
    ],
  },
  nachi: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.nachi.ground,
    groundScale: 306 / 627,
    groundSpecs: [
      { id: 'A0', sx: 69, sy: 200, sw: 453, sh: 627, anchorX: 226, anchorY: 621 },
      { id: 'A1', sx: 646, sy: 210, sw: 460, sh: 618, anchorX: 231, anchorY: 614 },
      { id: 'A2', sx: 1285, sy: 175, sw: 365, sh: 651, anchorX: 174, anchorY: 648 },
      { id: 'A3', sx: 1814, sy: 190, sw: 450, sh: 640, anchorX: 226, anchorY: 633 },
      { id: 'A4', sx: 50, sy: 1019, sw: 572, sh: 635, anchorX: 220, anchorY: 629 },
      {
        id: 'A5',
        sx: 622,
        sy: 1038,
        sw: 563,
        sh: 612,
        anchorX: 245,
        anchorY: 607,
        clearRects: [{ x: 506, y: 0, w: 57, h: 202 }],
      },
      {
        id: 'A6',
        sx: 1130,
        sy: 926,
        sw: 648,
        sh: 732,
        anchorX: 305,
        anchorY: 723,
        clearRects: [{ x: 0, y: 319, w: 56, h: 140 }],
      },
      { id: 'A7', sx: 1837, sy: 1002, sw: 429, sh: 653, anchorX: 213, anchorY: 648 },
    ],
  },
  ban: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.ban.ground,
    groundScale: 322 / 701,
    groundSpecs: [
      { id: 'A0', sx: 62, sy: 126, sw: 475, sh: 701, anchorX: 238, anchorY: 692 },
      { id: 'A1', sx: 657, sy: 126, sw: 449, sh: 702, anchorX: 223, anchorY: 692 },
      { id: 'A2', sx: 1262, sy: 110, sw: 394, sh: 719, anchorX: 202, anchorY: 708 },
      { id: 'A3', sx: 1811, sy: 129, sw: 450, sh: 702, anchorX: 228, anchorY: 689 },
      {
        id: 'A4',
        sx: 39,
        sy: 991,
        sw: 572,
        sh: 695,
        anchorX: 242,
        anchorY: 686,
        clearRects: [{ x: 509, y: 289, w: 63, h: 406 }],
      },
      {
        id: 'A5',
        sx: 550,
        sy: 1006,
        sw: 602,
        sh: 660,
        anchorX: 300,
        anchorY: 650,
        clearRects: [
          { x: 0, y: 14, w: 66, h: 255 },
          { x: 556, y: 314, w: 46, h: 346 },
        ],
      },
      { id: 'A6', sx: 1104, sy: 916, sw: 692, sh: 790, anchorX: 338, anchorY: 784 },
      { id: 'A7', sx: 1796, sy: 982, sw: 502, sh: 708, anchorX: 276, anchorY: 696 },
    ],
  },
  marin: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.marin.ground,
    groundScale: 310 / 689,
    groundSpecs: [
      { id: 'A0', sx: 86, sy: 138, sw: 418, sh: 689, anchorX: 209, anchorY: 683 },
      { id: 'A1', sx: 670, sy: 139, sw: 419, sh: 688, anchorX: 210, anchorY: 682 },
      { id: 'A2', sx: 1298, sy: 129, sw: 324, sh: 696, anchorX: 172, anchorY: 690 },
      { id: 'A3', sx: 1843, sy: 149, sw: 398, sh: 677, anchorX: 199, anchorY: 671 },
      { id: 'A4', sx: 80, sy: 1017, sw: 443, sh: 682, anchorX: 210, anchorY: 676 },
      { id: 'A5', sx: 603, sy: 1019, sw: 555, sh: 498, anchorX: 235, anchorY: 575 },
      { id: 'A6', sx: 1192, sy: 947, sw: 568, sh: 634, anchorX: 245, anchorY: 652 },
      { id: 'A7', sx: 1796, sy: 1022, sw: 460, sh: 678, anchorX: 245, anchorY: 672 },
    ],
  },
  shaina: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.shaina.ground,
    groundScale: 310 / 659,
    groundSpecs: [
      { id: 'A0', sx: 88, sy: 172, sw: 434, sh: 659, anchorX: 217, anchorY: 653 },
      { id: 'A1', sx: 668, sy: 176, sw: 436, sh: 656, anchorX: 218, anchorY: 650 },
      { id: 'A2', sx: 1298, sy: 153, sw: 339, sh: 678, anchorX: 171, anchorY: 672 },
      { id: 'A3', sx: 1837, sy: 174, sw: 414, sh: 657, anchorX: 207, anchorY: 651 },
      {
        id: 'A4',
        sx: 73,
        sy: 1021,
        sw: 575,
        sh: 660,
        anchorX: 221,
        anchorY: 654,
        clearRects: [{ x: 505, y: 380, w: 70, h: 280 }],
      },
      {
        id: 'A5',
        sx: 582,
        sy: 1046,
        sw: 624,
        sh: 633,
        anchorX: 270,
        anchorY: 627,
        clearRects: [
          { x: 0, y: 100, w: 68, h: 150 },
          { x: 568, y: 118, w: 56, h: 120 },
          { x: 582, y: 350, w: 42, h: 283 },
        ],
      },
      {
        id: 'A6',
        sx: 1152,
        sy: 934,
        sw: 676,
        sh: 747,
        anchorX: 295,
        anchorY: 741,
        clearRects: [{ x: 0, y: 316, w: 56, h: 128 }],
      },
      { id: 'A7', sx: 1852, sy: 982, sw: 413, sh: 699, anchorX: 206, anchorY: 693 },
    ],
  },
  misty: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.misty.ground,
    groundScale: 318 / 656,
    groundSpecs: [
      { id: 'A0', sx: 72, sy: 188, sw: 413, sh: 656, anchorX: 225, anchorY: 650 },
      { id: 'A1', sx: 651, sy: 188, sw: 402, sh: 655, anchorX: 225, anchorY: 649 },
      { id: 'A2', sx: 1182, sy: 187, sw: 409, sh: 655, anchorX: 245, anchorY: 649 },
      { id: 'A3', sx: 1737, sy: 196, sw: 527, sh: 643, anchorX: 242, anchorY: 637 },
      {
        id: 'A4',
        sx: 37,
        sy: 1004,
        sw: 642,
        sh: 630,
        anchorX: 248,
        anchorY: 624,
        clearRects: [{ x: 505, y: 244, w: 137, h: 386 }],
      },
      {
        id: 'A5',
        sx: 542,
        sy: 1020,
        sw: 634,
        sh: 614,
        anchorX: 300,
        anchorY: 608,
        clearRects: [
          { x: 0, y: 0, w: 140, h: 228 },
          { x: 546, y: 244, w: 88, h: 370 },
        ],
      },
      {
        id: 'A6',
        sx: 1090,
        sy: 916,
        sw: 766,
        sh: 719,
        anchorX: 335,
        anchorY: 713,
        clearRects: [
          { x: 0, y: 120, w: 86, h: 226 },
          { x: 700, y: 392, w: 66, h: 327 },
        ],
      },
      {
        id: 'A7',
        sx: 1790,
        sy: 999,
        sw: 482,
        sh: 637,
        anchorX: 268,
        anchorY: 631,
        clearRects: [
          { x: 0, y: 0, w: 80, h: 245 },
          { x: 0, y: 245, w: 48, h: 130 },
        ],
      },
    ],
  },
  algol: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.algol.ground,
    groundScale: 318 / 675,
    groundSpecs: [
      { id: 'A0', sx: 68, sy: 152, sw: 448, sh: 675, anchorX: 224, anchorY: 669 },
      { id: 'A1', sx: 686, sy: 137, sw: 387, sh: 693, anchorX: 190, anchorY: 687 },
      { id: 'A2', sx: 1285, sy: 133, sw: 363, sh: 697, anchorX: 177, anchorY: 691 },
      { id: 'A3', sx: 1827, sy: 155, sw: 420, sh: 673, anchorX: 210, anchorY: 667 },
      { id: 'A4', sx: 51, sy: 988, sw: 528, sh: 678, anchorX: 230, anchorY: 672 },
      { id: 'A5', sx: 605, sy: 1013, sw: 582, sh: 660, anchorX: 242, anchorY: 654 },
      {
        id: 'A6',
        sx: 1187,
        sy: 913,
        sw: 669,
        sh: 755,
        anchorX: 318,
        anchorY: 749,
        clearRects: [
          { x: 632, y: 316, w: 37, h: 105 },
          { x: 600, y: 445, w: 69, h: 310 },
        ],
      },
      {
        id: 'A7',
        sx: 1790,
        sy: 989,
        sw: 496,
        sh: 687,
        anchorX: 204,
        anchorY: 681,
        clearRects: [
          { x: 0, y: 0, w: 66, h: 252 },
          { x: 0, y: 252, w: 34, h: 100 },
        ],
      },
    ],
  },
  algethi: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.algethi.ground,
    groundScale: 344 / 660,
    groundSpecs: [
      { id: 'A0', sx: 68, sy: 157, sw: 466, sh: 660, anchorX: 227, anchorY: 654 },
      { id: 'A1', sx: 678, sy: 132, sw: 431, sh: 686, anchorX: 205, anchorY: 680 },
      { id: 'A2', sx: 1260, sy: 131, sw: 416, sh: 685, anchorX: 215, anchorY: 679 },
      { id: 'A3', sx: 1824, sy: 155, sw: 425, sh: 663, anchorX: 213, anchorY: 657 },
      {
        id: 'A4',
        sx: 56,
        sy: 1021,
        sw: 604,
        sh: 657,
        anchorX: 233,
        anchorY: 651,
        clearRects: [{ x: 556, y: 470, w: 48, h: 187 }],
      },
      {
        id: 'A5',
        sx: 616,
        sy: 944,
        sw: 503,
        sh: 733,
        anchorX: 258,
        anchorY: 727,
        clearRects: [{ x: 0, y: 170, w: 44, h: 120 }],
      },
      { id: 'A6', sx: 1218, sy: 949, sw: 513, sh: 728, anchorX: 239, anchorY: 722 },
      { id: 'A7', sx: 1788, sy: 1004, sw: 504, sh: 674, anchorX: 246, anchorY: 668 },
    ],
  },
  sirius: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.sirius.ground,
    groundScale: 320 / 635,
    groundSpecs: [
      { id: 'A0', sx: 91, sy: 189, sw: 413, sh: 635, anchorX: 206, anchorY: 629 },
      { id: 'A1', sx: 692, sy: 185, sw: 371, sh: 639, anchorX: 185, anchorY: 633 },
      { id: 'A2', sx: 1299, sy: 179, sw: 323, sh: 643, anchorX: 168, anchorY: 637 },
      { id: 'A3', sx: 1835, sy: 195, sw: 396, sh: 627, anchorX: 198, anchorY: 621 },
      { id: 'A4', sx: 67, sy: 1013, sw: 504, sh: 622, anchorX: 215, anchorY: 616 },
      { id: 'A5', sx: 609, sy: 1014, sw: 557, sh: 620, anchorX: 219, anchorY: 614 },
      { id: 'A6', sx: 1172, sy: 988, sw: 610, sh: 647, anchorX: 232, anchorY: 641 },
      { id: 'A7', sx: 1832, sy: 1004, sw: 427, sh: 631, anchorX: 227, anchorY: 625 },
    ],
  },
  dio: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.dio.ground,
    groundScale: 314 / 639,
    groundSpecs: [
      { id: 'A0', sx: 68, sy: 180, sw: 452, sh: 639, anchorX: 226, anchorY: 633 },
      { id: 'A1', sx: 675, sy: 164, sw: 410, sh: 655, anchorX: 205, anchorY: 649 },
      { id: 'A2', sx: 1267, sy: 177, sw: 373, sh: 636, anchorX: 197, anchorY: 630 },
      { id: 'A3', sx: 1828, sy: 174, sw: 429, sh: 641, anchorX: 214, anchorY: 635 },
      { id: 'A4', sx: 51, sy: 1023, sw: 520, sh: 624, anchorX: 245, anchorY: 618 },
      { id: 'A5', sx: 645, sy: 974, sw: 422, sh: 640, anchorX: 210, anchorY: 634 },
      { id: 'A6', sx: 1091, sy: 933, sw: 710, sh: 706, anchorX: 350, anchorY: 700 },
      { id: 'A7', sx: 1844, sy: 1002, sw: 424, sh: 646, anchorX: 214, anchorY: 640 },
    ],
  },
  jamian: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.jamian.ground,
    groundScale: 318 / 660,
    groundSpecs: [
      { id: 'A0', sx: 90, sy: 155, sw: 423, sh: 660, anchorX: 198, anchorY: 654 },
      { id: 'A1', sx: 675, sy: 155, sw: 400, sh: 660, anchorX: 199, anchorY: 654 },
      { id: 'A2', sx: 1283, sy: 158, sw: 363, sh: 655, anchorX: 177, anchorY: 649 },
      { id: 'A3', sx: 1848, sy: 152, sw: 390, sh: 662, anchorX: 195, anchorY: 656 },
      { id: 'A4', sx: 56, sy: 1008, sw: 542, sh: 661, anchorX: 218, anchorY: 655 },
      { id: 'A5', sx: 613, sy: 1007, sw: 536, sh: 662, anchorX: 222, anchorY: 656 },
      { id: 'A6', sx: 1151, sy: 908, sw: 646, sh: 761, anchorX: 263, anchorY: 755 },
      { id: 'A7', sx: 1836, sy: 1002, sw: 453, sh: 668, anchorX: 203, anchorY: 662 },
    ],
  },
  babel: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.babel.ground,
    groundScale: 320 / 625,
    groundSpecs: [
      { id: 'A0', sx: 43, sy: 211, sw: 481, sh: 625, anchorX: 266, anchorY: 619 },
      { id: 'A1', sx: 641, sy: 203, sw: 430, sh: 634, anchorX: 239, anchorY: 628 },
      { id: 'A2', sx: 1195, sy: 202, sw: 449, sh: 632, anchorX: 262, anchorY: 626 },
      { id: 'A3', sx: 1783, sy: 222, sw: 451, sh: 614, anchorX: 259, anchorY: 608 },
      {
        id: 'A4',
        sx: 32,
        sy: 1066,
        sw: 554,
        sh: 605,
        anchorX: 261,
        anchorY: 599,
        clearRects: [{ x: 526, y: 244, w: 28, h: 361 }],
      },
      {
        id: 'A5',
        sx: 562,
        sy: 1076,
        sw: 590,
        sh: 594,
        anchorX: 279,
        anchorY: 588,
        clearRects: [
          { x: 0, y: 40, w: 28, h: 196 },
          { x: 568, y: 0, w: 22, h: 120 },
          { x: 552, y: 210, w: 38, h: 384 },
        ],
      },
      {
        id: 'A6',
        sx: 1126,
        sy: 939,
        sw: 716,
        sh: 736,
        anchorX: 319,
        anchorY: 730,
        clearRects: [
          { x: 0, y: 204, w: 24, h: 136 },
          { x: 690, y: 275, w: 26, h: 461 },
        ],
      },
      {
        id: 'A7',
        sx: 1814,
        sy: 1045,
        sw: 477,
        sh: 630,
        anchorX: 270,
        anchorY: 624,
        clearRects: [{ x: 0, y: 0, w: 34, h: 192 }],
      },
    ],
  },
  asterion: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.asterion.ground,
    groundScale: 316 / 619,
    groundSpecs: [
      { id: 'A0', sx: 86, sy: 205, sw: 420, sh: 619, anchorX: 210, anchorY: 613 },
      { id: 'A1', sx: 670, sy: 204, sw: 420, sh: 620, anchorX: 210, anchorY: 614 },
      { id: 'A2', sx: 1307, sy: 188, sw: 316, sh: 634, anchorX: 163, anchorY: 628 },
      { id: 'A3', sx: 1846, sy: 212, sw: 382, sh: 612, anchorX: 191, anchorY: 606 },
      {
        id: 'A4',
        sx: 70,
        sy: 1011,
        sw: 526,
        sh: 605,
        anchorX: 218,
        anchorY: 599,
        clearRects: [{ x: 500, y: 380, w: 26, h: 225 }],
      },
      {
        id: 'A5',
        sx: 570,
        sy: 1032,
        sw: 582,
        sh: 578,
        anchorX: 291,
        anchorY: 572,
        clearRects: [{ x: 554, y: 495, w: 28, h: 83 }],
      },
      {
        id: 'A6',
        sx: 1122,
        sy: 937,
        sw: 774,
        sh: 678,
        anchorX: 287,
        anchorY: 672,
        clearRects: [
          { x: 0, y: 170, w: 28, h: 120 },
          { x: 676, y: 410, w: 98, h: 268 },
        ],
      },
      {
        id: 'A7',
        sx: 1802,
        sy: 1011,
        sw: 474,
        sh: 608,
        anchorX: 319,
        anchorY: 602,
        clearRects: [{ x: 0, y: 0, w: 102, h: 260 }],
      },
    ],
  },
  moses: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.moses.ground,
    groundScale: 342 / 654,
    groundSpecs: [
      { id: 'A0', sx: 68, sy: 175, sw: 452, sh: 654, anchorX: 226, anchorY: 648 },
      { id: 'A1', sx: 671, sy: 161, sw: 433, sh: 669, anchorX: 206, anchorY: 663 },
      { id: 'A2', sx: 1256, sy: 159, sw: 404, sh: 673, anchorX: 192, anchorY: 667 },
      { id: 'A3', sx: 1819, sy: 179, sw: 440, sh: 650, anchorX: 220, anchorY: 644 },
      {
        id: 'A4',
        sx: 49,
        sy: 1031,
        sw: 572,
        sh: 649,
        anchorX: 226,
        anchorY: 643,
        clearRects: [{ x: 550, y: 445, w: 22, h: 204 }],
      },
      { id: 'A5', sx: 616, sy: 936, sw: 524, sh: 736, anchorX: 245, anchorY: 730 },
      {
        id: 'A6',
        sx: 1168,
        sy: 862,
        sw: 676,
        sh: 842,
        anchorX: 256,
        anchorY: 836,
        clearRects: [{ x: 614, y: 266, w: 62, h: 576 }],
      },
      {
        id: 'A7',
        sx: 1780,
        sy: 990,
        sw: 506,
        sh: 690,
        anchorX: 295,
        anchorY: 684,
        clearRects: [{ x: 0, y: 0, w: 66, h: 140 }],
      },
    ],
  },
  siegfried: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.siegfried.ground,
    groundScale: 332 / 696,
    groundSpecs: [
      { id: 'A0', sx: 35, sy: 143, sw: 501, sh: 696, anchorX: 276, anchorY: 690 },
      { id: 'A1', sx: 639, sy: 137, sw: 410, sh: 703, anchorX: 243, anchorY: 697 },
      { id: 'A2', sx: 1187, sy: 136, sw: 460, sh: 701, anchorX: 268, anchorY: 695 },
      { id: 'A3', sx: 1784, sy: 151, sw: 488, sh: 685, anchorX: 265, anchorY: 679 },
      {
        id: 'A4',
        sx: 28,
        sy: 983,
        sw: 578,
        sh: 692,
        anchorX: 272,
        anchorY: 686,
        clearRects: [{ x: 534, y: 260, w: 44, h: 432 }],
      },
      {
        id: 'A5',
        sx: 562,
        sy: 992,
        sw: 642,
        sh: 681,
        anchorX: 300,
        anchorY: 675,
        clearRects: [
          { x: 0, y: 100, w: 46, h: 156 },
          { x: 600, y: 310, w: 42, h: 371 },
        ],
      },
      {
        id: 'A6',
        sx: 1162,
        sy: 975,
        sw: 646,
        sh: 700,
        anchorX: 300,
        anchorY: 694,
        clearRects: [
          { x: 0, y: 80, w: 44, h: 196 },
          { x: 626, y: 355, w: 20, h: 345 },
        ],
      },
      {
        id: 'A7',
        sx: 1786,
        sy: 1006,
        sw: 507,
        sh: 669,
        anchorX: 260,
        anchorY: 663,
        clearRects: [{ x: 0, y: 65, w: 24, h: 215 }],
      },
    ],
  },
  hilda: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.hilda.ground,
    groundScale: 306 / 575,
    groundSpecs: [
      { id: 'A0', sx: 77, sy: 113, sw: 472, sh: 724, anchorX: 249, anchorY: 718 },
      { id: 'A1', sx: 653, sy: 112, sw: 386, sh: 726, anchorX: 246, anchorY: 720 },
      { id: 'A2', sx: 1162, sy: 255, sw: 575, sh: 580, anchorX: 311, anchorY: 574 },
      { id: 'A3', sx: 1778, sy: 204, sw: 477, sh: 630, anchorX: 253, anchorY: 624 },
      {
        id: 'A4',
        sx: 45,
        sy: 1095,
        sw: 635,
        sh: 570,
        anchorX: 236,
        anchorY: 564,
        clearRects: [{ x: 510, y: 215, w: 125, h: 355 }],
      },
      {
        id: 'A5',
        sx: 553,
        sy: 1059,
        sw: 643,
        sh: 611,
        anchorX: 274,
        anchorY: 605,
        clearRects: [
          { x: 0, y: 40, w: 125, h: 210 },
          { x: 605, y: 80, w: 38, h: 120 },
          { x: 590, y: 360, w: 53, h: 251 },
        ],
      },
      {
        id: 'A6',
        sx: 1138,
        sy: 985,
        sw: 742,
        sh: 707,
        anchorX: 290,
        anchorY: 701,
        clearRects: [
          { x: 0, y: 240, w: 48, h: 170 },
          { x: 702, y: 340, w: 40, h: 367 },
        ],
      },
      {
        id: 'A7',
        sx: 1812,
        sy: 974,
        sw: 440,
        sh: 696,
        anchorX: 196,
        anchorY: 690,
        clearRects: [{ x: 0, y: 120, w: 72, h: 215 }],
      },
    ],
  },
  thor: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.thor.ground,
    groundScale: 368 / 569,
    groundSpecs: [
      { id: 'A0', sx: 98, sy: 256, sw: 516, sh: 569, anchorX: 194, anchorY: 563 },
      { id: 'A1', sx: 675, sy: 221, sw: 481, sh: 604, anchorX: 198, anchorY: 598 },
      { id: 'A2', sx: 1226, sy: 229, sw: 561, sh: 590, anchorX: 232, anchorY: 584 },
      { id: 'A3', sx: 1833, sy: 250, sw: 405, sh: 571, anchorX: 190, anchorY: 565 },
      {
        id: 'A4',
        sx: 58,
        sy: 1046,
        sw: 590,
        sh: 561,
        anchorX: 196,
        anchorY: 555,
        clearRects: [{ x: 546, y: 290, w: 44, h: 271 }],
      },
      {
        id: 'A5',
        sx: 604,
        sy: 945,
        sw: 516,
        sh: 658,
        anchorX: 196,
        anchorY: 652,
        clearRects: [
          { x: 0, y: 125, w: 38, h: 125 },
          { x: 422, y: 0, w: 94, h: 205 },
          { x: 454, y: 450, w: 62, h: 208 },
        ],
      },
      {
        id: 'A6',
        sx: 1028,
        sy: 894,
        sw: 774,
        sh: 751,
        anchorX: 361,
        anchorY: 730,
        clearRects: [
          { x: 0, y: 280, w: 96, h: 215 },
          { x: 716, y: 445, w: 58, h: 165 },
        ],
      },
      {
        id: 'A7',
        sx: 1742,
        sy: 998,
        sw: 560,
        sh: 611,
        anchorX: 315,
        anchorY: 605,
        clearRects: [{ x: 0, y: 120, w: 62, h: 212 }],
      },
    ],
  },
  fenrir: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.fenrir.ground,
    groundScale: 294 / 588,
    groundSpecs: [
      { id: 'A0', sx: 109, sy: 239, sw: 459, sh: 588, anchorX: 223, anchorY: 582 },
      { id: 'A1', sx: 672, sy: 234, sw: 430, sh: 593, anchorX: 215, anchorY: 587 },
      { id: 'A2', sx: 1209, sy: 286, sw: 520, sh: 535, anchorX: 243, anchorY: 529 },
      { id: 'A3', sx: 1808, sy: 221, sw: 406, sh: 606, anchorX: 203, anchorY: 600 },
      { id: 'A4', sx: 81, sy: 999, sw: 540, sh: 595, anchorX: 221, anchorY: 589 },
      {
        id: 'A5',
        sx: 644,
        sy: 1011,
        sw: 534,
        sh: 569,
        anchorX: 230,
        anchorY: 563,
        clearRects: [
          { x: 486, y: 0, w: 48, h: 120 },
          { x: 496, y: 375, w: 38, h: 194 },
        ],
      },
      {
        id: 'A6',
        sx: 1138,
        sy: 920,
        sw: 676,
        sh: 664,
        anchorX: 280,
        anchorY: 658,
        clearRects: [
          { x: 0, y: 155, w: 38, h: 215 },
          { x: 616, y: 505, w: 60, h: 159 },
        ],
      },
      {
        id: 'A7',
        sx: 1752,
        sy: 1005,
        sw: 509,
        sh: 591,
        anchorX: 281,
        anchorY: 585,
        clearRects: [{ x: 0, y: 0, w: 58, h: 325 }],
      },
    ],
  },
  hagen: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.hagen.ground,
    groundScale: 318 / 653,
    groundSpecs: [
      { id: 'A0', sx: 76, sy: 177, sw: 471, sh: 653, anchorX: 263, anchorY: 647 },
      { id: 'A1', sx: 659, sy: 171, sw: 408, sh: 661, anchorX: 228, anchorY: 655 },
      { id: 'A2', sx: 1172, sy: 171, sw: 449, sh: 654, anchorX: 268, anchorY: 648 },
      { id: 'A3', sx: 1753, sy: 190, sw: 462, sh: 641, anchorX: 256, anchorY: 635 },
      {
        id: 'A4',
        sx: 38,
        sy: 982,
        sw: 638,
        sh: 642,
        anchorX: 265,
        anchorY: 636,
        clearRects: [{ x: 514, y: 245, w: 124, h: 397 }],
      },
      {
        id: 'A5',
        sx: 552,
        sy: 998,
        sw: 648,
        sh: 619,
        anchorX: 296,
        anchorY: 613,
        clearRects: [
          { x: 0, y: 40, w: 120, h: 185 },
          { x: 580, y: 270, w: 68, h: 349 },
        ],
      },
      {
        id: 'A6',
        sx: 1122,
        sy: 936,
        sw: 696,
        sh: 696,
        anchorX: 316,
        anchorY: 690,
        clearRects: [
          { x: 0, y: 125, w: 72, h: 145 },
          { x: 656, y: 345, w: 40, h: 351 },
        ],
      },
      {
        id: 'A7',
        sx: 1776,
        sy: 980,
        sw: 488,
        sh: 645,
        anchorX: 284,
        anchorY: 639,
        clearRects: [{ x: 0, y: 80, w: 46, h: 200 }],
      },
    ],
  },
  mime: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.mime.ground,
    groundScale: 318 / 704,
    groundSpecs: [
      { id: 'A0', sx: 134, sy: 129, sw: 346, sh: 704, anchorX: 145, anchorY: 698 },
      { id: 'A1', sx: 724, sy: 131, sw: 337, sh: 702, anchorX: 138, anchorY: 696 },
      { id: 'A2', sx: 1276, sy: 128, sw: 371, sh: 704, anchorX: 196, anchorY: 698 },
      { id: 'A3', sx: 1842, sy: 152, sw: 391, sh: 677, anchorX: 195, anchorY: 671 },
      { id: 'A4', sx: 63, sy: 1003, sw: 498, sh: 677, anchorX: 224, anchorY: 671 },
      {
        id: 'A5',
        sx: 568,
        sy: 1002,
        sw: 580,
        sh: 677,
        anchorX: 282,
        anchorY: 671,
        clearRects: [{ x: 536, y: 170, w: 44, h: 280 }],
      },
      {
        id: 'A6',
        sx: 1102,
        sy: 888,
        sw: 716,
        sh: 794,
        anchorX: 322,
        anchorY: 788,
        clearRects: [{ x: 0, y: 150, w: 48, h: 125 }],
      },
      { id: 'A7', sx: 1837, sy: 986, sw: 409, sh: 697, anchorX: 173, anchorY: 691 },
    ],
  },
  alberich: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.alberich.ground,
    groundScale: 318 / 655,
    groundSpecs: [
      { id: 'A0', sx: 82, sy: 171, sw: 428, sh: 655, anchorX: 216, anchorY: 649 },
      { id: 'A1', sx: 668, sy: 154, sw: 399, sh: 672, anchorX: 207, anchorY: 666 },
      { id: 'A2', sx: 1261, sy: 152, sw: 387, sh: 674, anchorX: 201, anchorY: 668 },
      { id: 'A3', sx: 1836, sy: 167, sw: 415, sh: 657, anchorX: 202, anchorY: 651 },
      {
        id: 'A4',
        sx: 69,
        sy: 1042,
        sw: 587,
        sh: 636,
        anchorX: 215,
        anchorY: 630,
        clearRects: [{ x: 400, y: 265, w: 187, h: 371 }],
      },
      {
        id: 'A5',
        sx: 470,
        sy: 984,
        sw: 696,
        sh: 692,
        anchorX: 421,
        anchorY: 686,
        clearRects: [
          { x: 0, y: 40, w: 186, h: 255 },
          { x: 664, y: 420, w: 32, h: 272 },
        ],
      },
      {
        id: 'A6',
        sx: 1134,
        sy: 945,
        sw: 744,
        sh: 733,
        anchorX: 306,
        anchorY: 727,
        clearRects: [
          { x: 0, y: 75, w: 30, h: 320 },
          { x: 656, y: 540, w: 88, h: 193 },
        ],
      },
      {
        id: 'A7',
        sx: 1790,
        sy: 970,
        sw: 497,
        sh: 712,
        anchorX: 318,
        anchorY: 706,
        clearRects: [{ x: 0, y: 20, w: 84, h: 380 }],
      },
    ],
  },
  syd: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.syd.ground,
    groundScale: 318 / 672,
    groundSpecs: [
      { id: 'A0', sx: 59, sy: 153, sw: 467, sh: 672, anchorX: 232, anchorY: 665 },
      { id: 'A1', sx: 685, sy: 127, sw: 389, sh: 700, anchorX: 189, anchorY: 692 },
      { id: 'A2', sx: 1290, sy: 132, sw: 387, sh: 687, anchorX: 184, anchorY: 680 },
      { id: 'A3', sx: 1822, sy: 143, sw: 441, sh: 684, anchorX: 217, anchorY: 676 },
      {
        id: 'A4',
        sx: 48,
        sy: 1008,
        sw: 561,
        sh: 674,
        anchorX: 233,
        anchorY: 667,
        clearRects: [{ x: 510, y: 462, w: 84, h: 225 }],
      },
      {
        id: 'A5',
        sx: 563,
        sy: 1041,
        sw: 644,
        sh: 635,
        anchorX: 324,
        anchorY: 630,
        clearRects: [
          { x: 0, y: 69, w: 54, h: 160 },
          { x: 612, y: 0, w: 32, h: 250 },
          { x: 561, y: 369, w: 82, h: 285 },
        ],
      },
      {
        id: 'A6',
        sx: 1122,
        sy: 938,
        sw: 724,
        sh: 750,
        anchorX: 212,
        anchorY: 742,
        clearRects: [{ x: 2, y: 152, w: 46, h: 240 }],
      },
      { id: 'A7', sx: 1859, sy: 1004, sw: 437, sh: 684, anchorX: 211, anchorY: 676 },
    ],
  },
  frodi: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.frodi.ground,
    groundScale: 314 / 594,
    groundSpecs: [
      { id: 'A0', sx: 46, sy: 240, sw: 493, sh: 594, anchorX: 253, anchorY: 587 },
      { id: 'A1', sx: 660, sy: 216, sw: 411, sh: 618, anchorX: 219, anchorY: 611 },
      { id: 'A2', sx: 1182, sy: 212, sw: 484, sh: 619, anchorX: 274, anchorY: 612 },
      { id: 'A3', sx: 1810, sy: 131, sw: 452, sh: 703, anchorX: 212, anchorY: 696 },
      {
        id: 'A4',
        sx: 36,
        sy: 1031,
        sw: 566,
        sh: 579,
        anchorX: 244,
        anchorY: 571,
        clearRects: [{ x: 518, y: 229, w: 70, h: 380 }],
      },
      {
        id: 'A5',
        sx: 548,
        sy: 966,
        sw: 608,
        sh: 643,
        anchorX: 284,
        anchorY: 635,
        clearRects: [
          { x: 0, y: 40, w: 68, h: 255 },
          { x: 596, y: 284, w: 18, h: 160 },
        ],
      },
      {
        id: 'A6',
        sx: 1140,
        sy: 942,
        sw: 726,
        sh: 669,
        anchorX: 300,
        anchorY: 662,
        clearRects: [
          { x: 677, y: 0, w: 55, h: 175 },
          { x: 660, y: 353, w: 70, h: 345 },
        ],
      },
      {
        id: 'A7',
        sx: 1796,
        sy: 954,
        sw: 489,
        sh: 666,
        anchorX: 275,
        anchorY: 659,
        clearRects: [{ x: 2, y: 151, w: 68, h: 130 }],
      },
    ],
  },
  kanon: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.kanon.ground,
    groundScale: 320 / 687,
    groundSpecs: [
      { id: 'A0', sx: 63, sy: 151, sw: 444, sh: 687, anchorX: 232, anchorY: 678 },
      { id: 'A1', sx: 635, sy: 151, sw: 419, sh: 688, anchorX: 240, anchorY: 680 },
      { id: 'A2', sx: 1181, sy: 151, sw: 464, sh: 680, anchorX: 284, anchorY: 672 },
      { id: 'A3', sx: 1767, sy: 174, sw: 479, sh: 659, anchorX: 250, anchorY: 651 },
      {
        id: 'A4',
        sx: 34,
        sy: 1011,
        sw: 593,
        sh: 664,
        anchorX: 247,
        anchorY: 656,
        clearRects: [{ x: 531, y: 319, w: 80, h: 360 }],
      },
      {
        id: 'A5',
        sx: 572,
        sy: 998,
        sw: 595,
        sh: 678,
        anchorX: 261,
        anchorY: 669,
        clearRects: [
          { x: 0, y: 42, w: 58, h: 250 },
          { x: 538, y: 352, w: 58, h: 340 },
        ],
      },
      {
        id: 'A6',
        sx: 1117,
        sy: 880,
        sw: 729,
        sh: 796,
        anchorX: 320,
        anchorY: 788,
        clearRects: [
          { x: 0, y: 110, w: 48, h: 350 },
          { x: 693, y: 510, w: 36, h: 250 },
        ],
      },
      {
        id: 'A7',
        sx: 1810,
        sy: 1010,
        sw: 477,
        sh: 665,
        anchorX: 235,
        anchorY: 657,
        clearRects: [{ x: 2, y: 0, w: 38, h: 375 }],
      },
    ],
  },
  sorrento: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.sorrento.ground,
    groundScale: 318 / 611,
    groundSpecs: [
      { id: 'A0', sx: 88, sy: 223, sw: 472, sh: 611, anchorX: 236, anchorY: 604 },
      { id: 'A1', sx: 668, sy: 219, sw: 402, sh: 615, anchorX: 212, anchorY: 608 },
      { id: 'A2', sx: 1213, sy: 217, sw: 405, sh: 617, anchorX: 240, anchorY: 609 },
      { id: 'A3', sx: 1758, sy: 195, sw: 516, sh: 639, anchorX: 239, anchorY: 632 },
      {
        id: 'A4',
        sx: 53,
        sy: 1017,
        sw: 619,
        sh: 601,
        anchorX: 246,
        anchorY: 594,
        clearRects: [{ x: 545, y: 233, w: 92, h: 400 }],
      },
      {
        id: 'A5',
        sx: 596,
        sy: 1018,
        sw: 571,
        sh: 600,
        anchorX: 257,
        anchorY: 592,
        clearRects: [{ x: 2, y: 2, w: 74, h: 220 }],
      },
      {
        id: 'A6',
        sx: 1164,
        sy: 926,
        sw: 698,
        sh: 692,
        anchorX: 291,
        anchorY: 685,
        clearRects: [{ x: 608, y: 380, w: 92, h: 315 }],
      },
      {
        id: 'A7',
        sx: 1778,
        sy: 1025,
        sw: 510,
        sh: 606,
        anchorX: 254,
        anchorY: 599,
        clearRects: [{ x: 2, y: 0, w: 84, h: 265 }],
      },
    ],
  },
  krishna: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.krishna.ground,
    groundScale: 318 / 570,
    groundSpecs: [
      { id: 'A0', sx: 66, sy: 249, sw: 494, sh: 570, anchorX: 219, anchorY: 563 },
      { id: 'A1', sx: 655, sy: 239, sw: 487, sh: 583, anchorX: 198, anchorY: 575 },
      { id: 'A2', sx: 1191, sy: 248, sw: 545, sh: 568, anchorX: 246, anchorY: 561 },
      { id: 'A3', sx: 1787, sy: 239, sw: 500, sh: 579, anchorX: 223, anchorY: 571 },
      {
        id: 'A4',
        sx: 40,
        sy: 1053,
        sw: 620,
        sh: 508,
        anchorX: 218,
        anchorY: 500,
        clearRects: [{ x: 505, y: 162, w: 135, h: 405 }],
      },
      {
        id: 'A5',
        sx: 550,
        sy: 1074,
        sw: 622,
        sh: 486,
        anchorX: 244,
        anchorY: 479,
        clearRects: [{ x: 0, y: 6, w: 112, h: 135 }],
      },
      {
        id: 'A6',
        sx: 1138,
        sy: 890,
        sw: 716,
        sh: 706,
        anchorX: 327,
        anchorY: 685,
        clearRects: [
          { x: 0, y: 245, w: 32, h: 120 },
          { x: 672, y: 355, w: 46, h: 355 },
        ],
      },
      {
        id: 'A7',
        sx: 1808,
        sy: 927,
        sw: 461,
        sh: 643,
        anchorX: 251,
        anchorY: 635,
        clearRects: [{ x: 0, y: 100, w: 48, h: 310 }],
      },
    ],
  },
  io: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.io.ground,
    groundScale: 318 / 591,
    groundSpecs: [
      { id: 'A0', sx: 62, sy: 238, sw: 464, sh: 591, anchorX: 244, anchorY: 584 },
      { id: 'A1', sx: 659, sy: 224, sw: 415, sh: 604, anchorX: 221, anchorY: 597 },
      { id: 'A2', sx: 1199, sy: 231, sw: 462, sh: 596, anchorX: 257, anchorY: 588 },
      { id: 'A3', sx: 1797, sy: 233, sw: 449, sh: 594, anchorX: 234, anchorY: 587 },
      {
        id: 'A4',
        sx: 38,
        sy: 1014,
        sw: 548,
        sh: 572,
        anchorX: 233,
        anchorY: 563,
        clearRects: [{ x: 516, y: 211, w: 54, h: 395 }],
      },
      {
        id: 'A5',
        sx: 558,
        sy: 1025,
        sw: 582,
        sh: 552,
        anchorX: 274,
        anchorY: 545,
        clearRects: [
          { x: 0, y: 105, w: 32, h: 95 },
          { x: 546, y: 260, w: 36, h: 335 },
        ],
      },
      {
        id: 'A6',
        sx: 1106,
        sy: 922,
        sw: 724,
        sh: 663,
        anchorX: 326,
        anchorY: 654,
        clearRects: [{ x: 0, y: 213, w: 32, h: 145 }],
      },
      { id: 'A7', sx: 1838, sy: 1015, sw: 470, sh: 575, anchorX: 268, anchorY: 567 },
    ],
  },
  bian: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.bian.ground,
    groundScale: 318 / 650,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 45, sy: 190, sw: 517, sh: 650, anchorX: 266, anchorY: 642 },
      { id: 'A1', sx: 658, sy: 148, sw: 383, sh: 692, anchorX: 221, anchorY: 684 },
      { id: 'A2', sx: 1155, sy: 151, sw: 471, sh: 683, anchorX: 280, anchorY: 674 },
      { id: 'A3', sx: 1726, sy: 190, sw: 486, sh: 648, anchorX: 246, anchorY: 640 },
      {
        id: 'A4',
        sx: 30,
        sy: 1027,
        sw: 580,
        sh: 631,
        anchorX: 245,
        anchorY: 624,
        clearRects: [{ x: 515, y: 288, w: 88, h: 355 }],
      },
      {
        id: 'A5',
        sx: 550,
        sy: 958,
        sw: 558,
        sh: 697,
        anchorX: 262,
        anchorY: 689,
        clearRects: [
          { x: 0, y: 102, w: 66, h: 220 },
          { x: 500, y: 317, w: 60, h: 395 },
        ],
      },
      {
        id: 'A6',
        sx: 1046,
        sy: 938,
        sw: 766,
        sh: 732,
        anchorX: 322,
        anchorY: 717,
        clearRects: [
          { x: 2, y: 2, w: 58, h: 335 },
          { x: 712, y: 412, w: 56, h: 325 },
        ],
      },
      {
        id: 'A7',
        sx: 1758,
        sy: 1038,
        sw: 507,
        sh: 632,
        anchorX: 270,
        anchorY: 625,
        clearRects: [{ x: 2, y: 0, w: 54, h: 345 }],
      },
    ],
  },
  kasa: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.kasa.ground,
    groundScale: 318 / 641,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 52, sy: 264, sw: 474, sh: 568, anchorX: 249, anchorY: 557 },
      { id: 'A1', sx: 665, sy: 191, sw: 369, sh: 641, anchorX: 208, anchorY: 630 },
      { id: 'A2', sx: 1182, sy: 262, sw: 476, sh: 560, anchorX: 258, anchorY: 552 },
      { id: 'A3', sx: 1766, sy: 239, sw: 449, sh: 592, anchorX: 232, anchorY: 581 },
      {
        id: 'A4',
        sx: 35,
        sy: 1028,
        sw: 589,
        sh: 572,
        anchorX: 241,
        anchorY: 565,
        clearRects: [{ x: 525, y: 232, w: 86, h: 380 }],
      },
      {
        id: 'A5',
        sx: 564,
        sy: 1009,
        sw: 620,
        sh: 588,
        anchorX: 152,
        anchorY: 580,
        clearRects: [
          { x: 0, y: 91, w: 66, h: 150 },
          { x: 542, y: 286, w: 78, h: 345 },
        ],
      },
      {
        id: 'A6',
        sx: 1104,
        sy: 952,
        sw: 724,
        sh: 662,
        anchorX: 303,
        anchorY: 640,
        clearRects: [
          { x: 2, y: 58, w: 76, h: 260 },
          { x: 680, y: 338, w: 46, h: 350 },
        ],
      },
      {
        id: 'A7',
        sx: 1786,
        sy: 1010,
        sw: 485,
        sh: 598,
        anchorX: 270,
        anchorY: 589,
        clearRects: [{ x: 0, y: 0, w: 46, h: 295 }],
      },
    ],
  },
  isaac: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.isaac.ground,
    groundScale: 318 / 652,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 51, sy: 189, sw: 471, sh: 652, anchorX: 245, anchorY: 643 },
      { id: 'A1', sx: 644, sy: 158, sw: 390, sh: 686, anchorX: 221, anchorY: 676 },
      { id: 'A2', sx: 1175, sy: 166, sw: 432, sh: 668, anchorX: 268, anchorY: 661 },
      { id: 'A3', sx: 1751, sy: 198, sw: 463, sh: 643, anchorX: 237, anchorY: 634 },
      {
        id: 'A4',
        sx: 25,
        sy: 1019,
        sw: 589,
        sh: 635,
        anchorX: 240,
        anchorY: 627,
        clearRects: [{ x: 500, y: 276, w: 110, h: 375 }],
      },
      {
        id: 'A5',
        sx: 526,
        sy: 958,
        sw: 610,
        sh: 697,
        anchorX: 290,
        anchorY: 689,
        clearRects: [
          { x: 2, y: 102, w: 88, h: 215 },
          { x: 567, y: 387, w: 45, h: 325 },
        ],
      },
      {
        id: 'A6',
        sx: 1098,
        sy: 893,
        sw: 698,
        sh: 765,
        anchorX: 285,
        anchorY: 753,
        clearRects: [{ x: 662, y: 492, w: 38, h: 285 }],
      },
      {
        id: 'A7',
        sx: 1760,
        sy: 987,
        sw: 496,
        sh: 671,
        anchorX: 243,
        anchorY: 660,
        clearRects: [{ x: 2, y: 0, w: 36, h: 410 }],
      },
    ],
  },
  aiolia_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aiolia_god.ground,
    groundScale: 356 / 692,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 51, sy: 150, sw: 506, sh: 692, anchorX: 264, anchorY: 689 },
      { id: 'A1', sx: 630, sy: 143, sw: 426, sh: 703, anchorX: 256, anchorY: 698 },
      { id: 'A2', sx: 1202, sy: 139, sw: 418, sh: 702, anchorX: 263, anchorY: 698 },
      { id: 'A3', sx: 1750, sy: 164, sw: 520, sh: 678, anchorX: 248, anchorY: 675 },
      { id: 'A4', sx: 31, sy: 919, sw: 518, sh: 671, anchorX: 249, anchorY: 666 },
      { id: 'A5', sx: 578, sy: 918, sw: 566, sh: 668, anchorX: 256, anchorY: 665 },
      { id: 'A6', sx: 1148, sy: 906, sw: 583, sh: 690, anchorX: 275, anchorY: 678 },
      { id: 'A7', sx: 1766, sy: 961, sw: 528, sh: 633, anchorX: 225, anchorY: 629 },
    ],
  },
  mu_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.mu_god.ground,
    groundScale: 344 / 635,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 36, sy: 194, sw: 515, sh: 635, anchorX: 279, anchorY: 630 },
      { id: 'A1', sx: 631, sy: 162, sw: 432, sh: 668, anchorX: 251, anchorY: 665 },
      { id: 'A2', sx: 1175, sy: 160, sw: 458, sh: 670, anchorX: 271, anchorY: 666 },
      { id: 'A3', sx: 1719, sy: 184, sw: 549, sh: 641, anchorX: 264, anchorY: 638 },
      {
        id: 'A4',
        sx: 26,
        sy: 1039,
        sw: 581,
        sh: 619,
        anchorX: 253,
        anchorY: 614,
        clearRects: [{ x: 542, y: 251, w: 39, h: 320 }],
      },
      {
        id: 'A5',
        sx: 570,
        sy: 1009,
        sw: 573,
        sh: 650,
        anchorX: 258,
        anchorY: 646,
        clearRects: [
          { x: 0, y: 51, w: 40, h: 232 },
          { x: 556, y: 0, w: 17, h: 51 },
        ],
      },
      {
        id: 'A6',
        sx: 1132,
        sy: 892,
        sw: 644,
        sh: 769,
        anchorX: 298,
        anchorY: 764,
        clearRects: [{ x: 630, y: 214, w: 14, h: 420 }],
      },
      {
        id: 'A7',
        sx: 1762,
        sy: 1057,
        sw: 504,
        sh: 605,
        anchorX: 287,
        anchorY: 599,
        clearRects: [{ x: 0, y: 0, w: 16, h: 49 }],
      },
    ],
  },
  aldebaran_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aldebaran_god.ground,
    groundScale: 392 / 731,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 40, sy: 116, sw: 501, sh: 731, anchorX: 282, anchorY: 727 },
      { id: 'A1', sx: 608, sy: 111, sw: 488, sh: 735, anchorX: 281, anchorY: 732 },
      { id: 'A2', sx: 1175, sy: 112, sw: 466, sh: 732, anchorX: 269, anchorY: 728 },
      { id: 'A3', sx: 1704, sy: 130, sw: 561, sh: 712, anchorX: 266, anchorY: 709 },
      {
        id: 'A4',
        sx: 35,
        sy: 929,
        sw: 571,
        sh: 696,
        anchorX: 254,
        anchorY: 693,
        clearRects: [{ x: 543, y: 341, w: 28, h: 280 }],
      },
      {
        id: 'A5',
        sx: 580,
        sy: 927,
        sw: 573,
        sh: 695,
        anchorX: 263,
        anchorY: 690,
        clearRects: [
          { x: 0, y: 143, w: 26, h: 204 },
          { x: 532, y: 0, w: 41, h: 173 },
          { x: 532, y: 543, w: 41, h: 152 },
        ],
      },
      {
        id: 'A6',
        sx: 1114,
        sy: 904,
        sw: 643,
        sh: 738,
        anchorX: 291,
        anchorY: 734,
        clearRects: [{ x: 0, y: 198, w: 38, h: 220 }],
      },
      { id: 'A7', sx: 1775, sy: 1020, sw: 491, sh: 606, anchorX: 282, anchorY: 603 },
    ],
  },
  rhadamanthys: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.rhadamanthys.ground,
    groundScale: 344 / 660,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 37, sy: 154, sw: 483, sh: 660, anchorX: 261, anchorY: 655 },
      { id: 'A1', sx: 629, sy: 124, sw: 442, sh: 690, anchorX: 260, anchorY: 685 },
      { id: 'A2', sx: 1194, sy: 131, sw: 443, sh: 683, anchorX: 284, anchorY: 678 },
      { id: 'A3', sx: 1751, sy: 160, sw: 522, sh: 654, anchorX: 257, anchorY: 649 },
      { id: 'A4', sx: 23, sy: 1034, sw: 549, sh: 642, anchorX: 251, anchorY: 637 },
      { id: 'A5', sx: 578, sy: 966, sw: 574, sh: 709, anchorX: 246, anchorY: 704 },
      { id: 'A6', sx: 1152, sy: 921, sw: 579, sh: 754, anchorX: 288, anchorY: 749 },
      { id: 'A7', sx: 1748, sy: 1050, sw: 533, sh: 627, anchorX: 249, anchorY: 622 },
    ],
  },
  minos: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.minos.ground,
    groundScale: 336 / 675,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 19, sy: 143, sw: 507, sh: 675, anchorX: 288, anchorY: 670 },
      { id: 'A1', sx: 601, sy: 134, sw: 487, sh: 682, anchorX: 283, anchorY: 677 },
      { id: 'A2', sx: 1164, sy: 133, sw: 483, sh: 680, anchorX: 302, anchorY: 675 },
      { id: 'A3', sx: 1749, sy: 156, sw: 461, sh: 661, anchorX: 263, anchorY: 656 },
      { id: 'A4', sx: 9, sy: 1004, sw: 565, sh: 676, anchorX: 282, anchorY: 671 },
      { id: 'A5', sx: 574, sy: 1006, sw: 565, sh: 674, anchorX: 280, anchorY: 669 },
      { id: 'A6', sx: 1149, sy: 872, sw: 584, sh: 808, anchorX: 323, anchorY: 803 },
      { id: 'A7', sx: 1742, sy: 1035, sw: 549, sh: 647, anchorX: 239, anchorY: 642 },
    ],
  },
  aiacos: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aiacos.ground,
    groundScale: 336 / 684,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 28, sy: 139, sw: 506, sh: 684, anchorX: 279, anchorY: 679 },
      { id: 'A1', sx: 622, sy: 107, sw: 451, sh: 716, anchorX: 254, anchorY: 711 },
      { id: 'A2', sx: 1185, sy: 107, sw: 442, sh: 713, anchorX: 295, anchorY: 708 },
      { id: 'A3', sx: 1759, sy: 149, sw: 516, sh: 672, anchorX: 246, anchorY: 667 },
      { id: 'A4', sx: 23, sy: 1010, sw: 540, sh: 673, anchorX: 259, anchorY: 668 },
      { id: 'A5', sx: 599, sy: 1005, sw: 533, sh: 677, anchorX: 210, anchorY: 672 },
      { id: 'A6', sx: 1143, sy: 895, sw: 593, sh: 789, anchorX: 311, anchorY: 784 },
      { id: 'A7', sx: 1736, sy: 1025, sw: 548, sh: 661, anchorX: 312, anchorY: 656 },
    ],
  },
  saga_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.saga_god.ground,
    groundScale: 344 / 671,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 27, sy: 44, sw: 531, sh: 786, anchorX: 285, anchorY: 782 },
      { id: 'A1', sx: 619, sy: 163, sw: 443, sh: 671, anchorX: 264, anchorY: 666 },
      { id: 'A2', sx: 1154, sy: 155, sw: 467, sh: 668, anchorX: 315, anchorY: 664 },
      { id: 'A3', sx: 1743, sy: 194, sw: 534, sh: 633, anchorX: 256, anchorY: 629 },
      {
        id: 'A4',
        sx: 13,
        sy: 1041,
        sw: 606,
        sh: 648,
        anchorX: 264,
        anchorY: 644,
        clearRects: [{ x: 537, y: 224, w: 69, h: 320 }],
      },
      {
        id: 'A5',
        sx: 552,
        sy: 1048,
        sw: 591,
        sh: 634,
        anchorX: 292,
        anchorY: 630,
        clearRects: [
          { x: 0, y: 92, w: 66, h: 128 },
          { x: 570, y: 0, w: 21, h: 74 },
        ],
      },
      {
        id: 'A6',
        sx: 1124,
        sy: 896,
        sw: 651,
        sh: 796,
        anchorX: 314,
        anchorY: 792,
        clearRects: [{ x: 642, y: 274, w: 9, h: 250 }],
      },
      {
        id: 'A7',
        sx: 1766,
        sy: 1083,
        sw: 501,
        sh: 595,
        anchorX: 269,
        anchorY: 591,
        clearRects: [{ x: 0, y: 0, w: 12, h: 89 }],
      },
    ],
  },
  deathmask_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.deathmask_god.ground,
    groundScale: 392 / 792,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 26, sy: 78, sw: 518, sh: 756, anchorX: 275, anchorY: 752 },
      { id: 'A1', sx: 615, sy: 45, sw: 465, sh: 792, anchorX: 264, anchorY: 788 },
      { id: 'A2', sx: 1184, sy: 46, sw: 464, sh: 788, anchorX: 271, anchorY: 784 },
      { id: 'A3', sx: 1748, sy: 102, sw: 517, sh: 729, anchorX: 265, anchorY: 725 },
      { id: 'A4', sx: 22, sy: 956, sw: 533, sh: 742, anchorX: 261, anchorY: 738 },
      { id: 'A5', sx: 575, sy: 969, sw: 571, sh: 728, anchorX: 256, anchorY: 724 },
      { id: 'A6', sx: 1148, sy: 899, sw: 595, sh: 799, anchorX: 286, anchorY: 794 },
      { id: 'A7', sx: 1742, sy: 992, sw: 555, sh: 708, anchorX: 232, anchorY: 704 },
    ],
  },
  shaka_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.shaka_god.ground,
    groundScale: 360 / 698,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 35, sy: 117, sw: 494, sh: 718, anchorX: 258, anchorY: 696 },
      { id: 'A1', sx: 636, sy: 119, sw: 414, sh: 698, anchorX: 243, anchorY: 694 },
      { id: 'A2', sx: 1204, sy: 116, sw: 417, sh: 700, anchorX: 262, anchorY: 696 },
      { id: 'A3', sx: 1744, sy: 130, sw: 540, sh: 685, anchorX: 252, anchorY: 681 },
      {
        id: 'A4',
        sx: 31,
        sy: 1005,
        sw: 592,
        sh: 672,
        anchorX: 248,
        anchorY: 668,
        clearRects: [{ x: 533, y: 295, w: 59, h: 280 }],
      },
      {
        id: 'A5',
        sx: 566,
        sy: 1019,
        sw: 577,
        sh: 656,
        anchorX: 267,
        anchorY: 652,
        clearRects: [{ x: 0, y: 101, w: 56, h: 184 }],
      },
      {
        id: 'A6',
        sx: 1142,
        sy: 868,
        sw: 627,
        sh: 795,
        anchorX: 294,
        anchorY: 791,
        clearRects: [{ x: 620, y: 257, w: 7, h: 260 }],
      },
      { id: 'A7', sx: 1764, sy: 1036, sw: 500, sh: 642, anchorX: 317, anchorY: 638 },
    ],
  },
  dohko_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.dohko_god.ground,
    groundScale: 332 / 619,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 48, sy: 207, sw: 517, sh: 619, anchorX: 275, anchorY: 614 },
      { id: 'A1', sx: 646, sy: 164, sw: 402, sh: 663, anchorX: 232, anchorY: 658 },
      { id: 'A2', sx: 1175, sy: 164, sw: 429, sh: 663, anchorX: 285, anchorY: 658 },
      { id: 'A3', sx: 1740, sy: 210, sw: 485, sh: 616, anchorX: 262, anchorY: 611 },
      {
        id: 'A4',
        sx: 27,
        sy: 1048,
        sw: 591,
        sh: 609,
        anchorX: 245,
        anchorY: 604,
        clearRects: [{ x: 528, y: 272, w: 63, h: 337 }],
      },
      {
        id: 'A5',
        sx: 554,
        sy: 992,
        sw: 578,
        sh: 665,
        anchorX: 277,
        anchorY: 660,
        clearRects: [{ x: 0, y: 138, w: 66, h: 180 }],
      },
      {
        id: 'A6',
        sx: 1080,
        sy: 954,
        sw: 758,
        sh: 704,
        anchorX: 293,
        anchorY: 699,
        clearRects: [
          { x: 0, y: 100, w: 46, h: 270 },
          { x: 706, y: 306, w: 52, h: 398 },
        ],
      },
      {
        id: 'A7',
        sx: 1778,
        sy: 1048,
        sw: 517,
        sh: 612,
        anchorX: 251,
        anchorY: 607,
        clearRects: [
          { x: 0, y: 142, w: 62, h: 70 },
          { x: 0, y: 322, w: 47, h: 70 },
        ],
      },
    ],
  },
  milo_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.milo_god.ground,
    groundScale: 344 / 665,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 28, sy: 154, sw: 545, sh: 665, anchorX: 287, anchorY: 660 },
      { id: 'A1', sx: 626, sy: 120, sw: 445, sh: 699, anchorX: 259, anchorY: 694 },
      { id: 'A2', sx: 1175, sy: 135, sw: 450, sh: 675, anchorX: 308, anchorY: 670 },
      { id: 'A3', sx: 1745, sy: 171, sw: 488, sh: 647, anchorX: 268, anchorY: 642 },
      {
        id: 'A4',
        sx: 0,
        sy: 1042,
        sw: 604,
        sh: 633,
        anchorX: 282,
        anchorY: 628,
        clearRects: [{ x: 546, y: 263, w: 58, h: 370 }],
      },
      {
        id: 'A5',
        sx: 546,
        sy: 992,
        sw: 614,
        sh: 680,
        anchorX: 303,
        anchorY: 675,
        clearRects: [
          { x: 0, y: 188, w: 56, h: 105 },
          { x: 586, y: 0, w: 28, h: 203 },
          { x: 586, y: 388, w: 28, h: 220 },
        ],
      },
      {
        id: 'A6',
        sx: 1132,
        sy: 924,
        sw: 730,
        sh: 750,
        anchorX: 308,
        anchorY: 745,
        clearRects: [
          { x: 0, y: 286, w: 30, h: 120 },
          { x: 628, y: 331, w: 102, h: 345 },
        ],
      },
      {
        id: 'A7',
        sx: 1748,
        sy: 1052,
        sw: 539,
        sh: 626,
        anchorX: 237,
        anchorY: 621,
        clearRects: [{ x: 0, y: 68, w: 112, h: 130 }],
      },
    ],
  },
  aiolos_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aiolos_god.ground,
    groundScale: 344 / 654,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 0, sy: 99, sw: 617, sh: 726, anchorX: 296, anchorY: 721 },
      { id: 'A1', sx: 616, sy: 172, sw: 557, sh: 654, anchorX: 279, anchorY: 649 },
      { id: 'A2', sx: 1169, sy: 183, sw: 553, sh: 631, anchorX: 309, anchorY: 626 },
      { id: 'A3', sx: 1724, sy: 128, sw: 554, sh: 694, anchorX: 283, anchorY: 689 },
      {
        id: 'A4',
        sx: 0,
        sy: 974,
        sw: 630,
        sh: 708,
        anchorX: 286,
        anchorY: 703,
        clearRects: [{ x: 572, y: 274, w: 58, h: 422 }],
      },
      {
        id: 'A5',
        sx: 572,
        sy: 921,
        sw: 595,
        sh: 743,
        anchorX: 215,
        anchorY: 738,
        clearRects: [
          { x: 0, y: 257, w: 56, h: 62 },
          { x: 564, y: 0, w: 31, h: 189 },
          { x: 564, y: 429, w: 31, h: 200 },
        ],
      },
      {
        id: 'A6',
        sx: 1134,
        sy: 900,
        sw: 680,
        sh: 782,
        anchorX: 281,
        anchorY: 777,
        clearRects: [
          { x: 0, y: 240, w: 34, h: 170 },
          { x: 626, y: 310, w: 54, h: 390 },
        ],
      },
      {
        id: 'A7',
        sx: 1746,
        sy: 1079,
        sw: 536,
        sh: 598,
        anchorX: 233,
        anchorY: 593,
        clearRects: [{ x: 0, y: 0, w: 68, h: 116 }],
      },
    ],
  },
  shura_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.shura_god.ground,
    groundScale: 344 / 645,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 0, sy: 187, sw: 574, sh: 645, anchorX: 314, anchorY: 640 },
      { id: 'A1', sx: 627, sy: 139, sw: 450, sh: 695, anchorX: 267, anchorY: 690 },
      { id: 'A2', sx: 1169, sy: 142, sw: 444, sh: 688, anchorX: 298, anchorY: 683 },
      { id: 'A3', sx: 1722, sy: 157, sw: 552, sh: 676, anchorX: 283, anchorY: 671 },
      {
        id: 'A4',
        sx: 0,
        sy: 1054,
        sw: 590,
        sh: 631,
        anchorX: 296,
        anchorY: 626,
        clearRects: [
          { x: 530, y: 254, w: 60, h: 160 },
          { x: 568, y: 374, w: 22, h: 140 },
        ],
      },
      {
        id: 'A5',
        sx: 530,
        sy: 981,
        sw: 638,
        sh: 703,
        anchorX: 321,
        anchorY: 698,
        clearRects: [
          { x: 0, y: 169, w: 55, h: 85 },
          { x: 610, y: 0, w: 28, h: 160 },
          { x: 610, y: 299, w: 28, h: 185 },
        ],
      },
      {
        id: 'A6',
        sx: 1134,
        sy: 909,
        sw: 640,
        sh: 775,
        anchorX: 280,
        anchorY: 770,
        clearRects: [{ x: 0, y: 561, w: 34, h: 120 }],
      },
      { id: 'A7', sx: 1781, sy: 1065, sw: 495, sh: 623, anchorX: 264, anchorY: 618 },
    ],
  },
  camus_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.camus_god.ground,
    groundScale: 340 / 626,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 0, sy: 192, sw: 514, sh: 626, anchorX: 305, anchorY: 621 },
      { id: 'A1', sx: 612, sy: 182, sw: 435, sh: 636, anchorX: 271, anchorY: 631 },
      { id: 'A2', sx: 1177, sy: 181, sw: 438, sh: 638, anchorX: 289, anchorY: 633 },
      { id: 'A3', sx: 1744, sy: 201, sw: 498, sh: 615, anchorX: 262, anchorY: 610 },
      { id: 'A4', sx: 0, sy: 1067, sw: 570, sh: 608, anchorX: 285, anchorY: 603 },
      { id: 'A5', sx: 575, sy: 1063, sw: 585, sh: 612, anchorX: 267, anchorY: 607 },
      { id: 'A6', sx: 1156, sy: 877, sw: 561, sh: 823, anchorX: 281, anchorY: 818 },
      { id: 'A7', sx: 1747, sy: 1064, sw: 519, sh: 617, anchorX: 215, anchorY: 612 },
    ],
  },
  aphrodite_god: {
    groundUrl: CUSTOM_SPRITE_SHEET_URLS.aphrodite_god.ground,
    groundScale: 344 / 713,
    groundOrigWidth: 2304,
    groundSpecs: [
      { id: 'A0', sx: 47, sy: 109, sw: 483, sh: 713, anchorX: 254, anchorY: 708 },
      { id: 'A1', sx: 623, sy: 108, sw: 436, sh: 716, anchorX: 253, anchorY: 711 },
      { id: 'A2', sx: 1201, sy: 105, sw: 414, sh: 716, anchorX: 267, anchorY: 711 },
      { id: 'A3', sx: 1758, sy: 124, sw: 490, sh: 697, anchorX: 259, anchorY: 692 },
      {
        id: 'A4',
        sx: 29,
        sy: 975,
        sw: 557,
        sh: 709,
        anchorX: 252,
        anchorY: 704,
        clearRects: [{ x: 535, y: 355, w: 22, h: 245 }],
      },
      {
        id: 'A5',
        sx: 564,
        sy: 970,
        sw: 577,
        sh: 712,
        anchorX: 267,
        anchorY: 707,
        clearRects: [{ x: 0, y: 170, w: 26, h: 120 }],
      },
      { id: 'A6', sx: 1146, sy: 934, sw: 577, sh: 750, anchorX: 288, anchorY: 745 },
      { id: 'A7', sx: 1726, sy: 969, sw: 552, sh: 712, anchorX: 274, anchorY: 707 },
    ],
  },
};

interface SheetRuntimeStore {
  cache: Map<CustomPoseId, CustomSpriteFrame>;
  ready: boolean;
  sourceLoaded: boolean;
  promise: Promise<boolean> | null;
  listeners: Set<() => void>;
  lastUsedAt: number;
  generation: number;
}

const MAX_LOADED_CUSTOM_SHEETS = 3;
let accessTick = 0;
let pinnedCustomKeys = new Set<CustomSpriteKey>();

function createEmptyStore(): SheetRuntimeStore {
  return {
    cache: new Map(),
    ready: false,
    sourceLoaded: false,
    promise: null,
    listeners: new Set(),
    lastUsedAt: 0,
    generation: 0,
  };
}

const stores: Record<CustomSpriteKey, SheetRuntimeStore> = {
  ikki: createEmptyStore(),
  athena: createEmptyStore(),
  hades: createEmptyStore(),
  poseidon: createEmptyStore(),
  zeus: createEmptyStore(),
  apollo: createEmptyStore(),
  artemis: createEmptyStore(),
  thanatos: createEmptyStore(),
  hypnos: createEmptyStore(),
  loki: createEmptyStore(),
  kouga: createEmptyStore(),
  mars: createEmptyStore(),
  saturn: createEmptyStore(),
  saga: createEmptyStore(),
  shaka: createEmptyStore(),
  mu: createEmptyStore(),
  aldebaran: createEmptyStore(),
  deathmask: createEmptyStore(),
  aiolia: createEmptyStore(),
  dohko: createEmptyStore(),
  milo: createEmptyStore(),
  aiolos: createEmptyStore(),
  shura: createEmptyStore(),
  camus: createEmptyStore(),
  aphrodite: createEmptyStore(),
  jabu: createEmptyStore(),
  geki: createEmptyStore(),
  ichi: createEmptyStore(),
  nachi: createEmptyStore(),
  ban: createEmptyStore(),
  marin: createEmptyStore(),
  shaina: createEmptyStore(),
  misty: createEmptyStore(),
  algol: createEmptyStore(),
  algethi: createEmptyStore(),
  sirius: createEmptyStore(),
  dio: createEmptyStore(),
  jamian: createEmptyStore(),
  babel: createEmptyStore(),
  asterion: createEmptyStore(),
  moses: createEmptyStore(),
  siegfried: createEmptyStore(),
  hilda: createEmptyStore(),
  thor: createEmptyStore(),
  fenrir: createEmptyStore(),
  hagen: createEmptyStore(),
  mime: createEmptyStore(),
  alberich: createEmptyStore(),
  syd: createEmptyStore(),
  frodi: createEmptyStore(),
  kanon: createEmptyStore(),
  sorrento: createEmptyStore(),
  krishna: createEmptyStore(),
  io: createEmptyStore(),
  bian: createEmptyStore(),
  kasa: createEmptyStore(),
  isaac: createEmptyStore(),
  aiolia_god: createEmptyStore(),
  mu_god: createEmptyStore(),
  aldebaran_god: createEmptyStore(),
  rhadamanthys: createEmptyStore(),
  minos: createEmptyStore(),
  aiacos: createEmptyStore(),
  saga_god: createEmptyStore(),
  deathmask_god: createEmptyStore(),
  shaka_god: createEmptyStore(),
  dohko_god: createEmptyStore(),
  milo_god: createEmptyStore(),
  aiolos_god: createEmptyStore(),
  shura_god: createEmptyStore(),
  camus_god: createEmptyStore(),
  aphrodite_god: createEmptyStore(),
};

export function resolveCustomSpriteKey(
  expandedId?: string
): CustomSpriteKey | null {
  if (!expandedId) return null;
  if (
    expandedId === 'ikki' ||
    expandedId === 'ikki_bronze' ||
    expandedId === 'ikki_cloth_v1' ||
    expandedId === 'ikki_v2' ||
    expandedId === 'ikki_v3'
  ) {
    return 'ikki';
  }
  if (expandedId === 'athena' || expandedId === 'athena_god_cloth') {
    return 'athena';
  }
  if (expandedId === 'hades') {
    return 'hades';
  }
  if (expandedId === 'poseidon') {
    return 'poseidon';
  }
  if (expandedId === 'zeus') {
    return 'zeus';
  }
  if (expandedId === 'apollo') {
    return 'apollo';
  }
  if (expandedId === 'artemis') {
    return 'artemis';
  }
  if (expandedId === 'thanatos') {
    return 'thanatos';
  }
  if (expandedId === 'hypnos') {
    return 'hypnos';
  }
  if (expandedId === 'loki') {
    return 'loki';
  }
  if (expandedId === 'kouga') {
    return 'kouga';
  }
  if (expandedId === 'mars') {
    return 'mars';
  }
  if (expandedId === 'saturn') {
    return 'saturn';
  }
  if (expandedId === 'saga') {
    return 'saga';
  }
  if (expandedId === 'shaka') {
    return 'shaka';
  }
  if (expandedId === 'mu') {
    return 'mu';
  }
  if (expandedId === 'aldebaran') {
    return 'aldebaran';
  }
  if (expandedId === 'deathmask') {
    return 'deathmask';
  }
  if (expandedId === 'aiolia') {
    return 'aiolia';
  }
  if (expandedId === 'dohko') {
    return 'dohko';
  }
  if (expandedId === 'milo') {
    return 'milo';
  }
  if (expandedId === 'aiolos') {
    return 'aiolos';
  }
  if (expandedId === 'shura') {
    return 'shura';
  }
  if (expandedId === 'camus') {
    return 'camus';
  }
  if (expandedId === 'aphrodite') {
    return 'aphrodite';
  }
  if (expandedId === 'jabu') {
    return 'jabu';
  }
  if (expandedId === 'geki') {
    return 'geki';
  }
  if (expandedId === 'ichi') {
    return 'ichi';
  }
  if (expandedId === 'nachi') {
    return 'nachi';
  }
  if (expandedId === 'ban') {
    return 'ban';
  }
  if (expandedId === 'marin') {
    return 'marin';
  }
  if (expandedId === 'shaina') {
    return 'shaina';
  }
  if (expandedId === 'misty') {
    return 'misty';
  }
  if (expandedId === 'algol') {
    return 'algol';
  }
  if (expandedId === 'algethi') {
    return 'algethi';
  }
  if (expandedId === 'sirius') {
    return 'sirius';
  }
  if (expandedId === 'dio') {
    return 'dio';
  }
  if (expandedId === 'jamian') {
    return 'jamian';
  }
  if (expandedId === 'babel') {
    return 'babel';
  }
  if (expandedId === 'asterion') {
    return 'asterion';
  }
  if (expandedId === 'moses') {
    return 'moses';
  }
  if (expandedId === 'siegfried') {
    return 'siegfried';
  }
  if (expandedId === 'hilda') {
    return 'hilda';
  }
  if (expandedId === 'thor') {
    return 'thor';
  }
  if (expandedId === 'fenrir') {
    return 'fenrir';
  }
  if (expandedId === 'hagen') {
    return 'hagen';
  }
  if (expandedId === 'mime') {
    return 'mime';
  }
  if (expandedId === 'alberich') {
    return 'alberich';
  }
  if (expandedId === 'syd') {
    return 'syd';
  }
  if (expandedId === 'frodi') {
    return 'frodi';
  }
  if (expandedId === 'kanon') {
    return 'kanon';
  }
  if (expandedId === 'sorrento') {
    return 'sorrento';
  }
  if (expandedId === 'krishna') {
    return 'krishna';
  }
  if (expandedId === 'io') {
    return 'io';
  }
  if (expandedId === 'bian') {
    return 'bian';
  }
  if (expandedId === 'kasa') {
    return 'kasa';
  }
  if (expandedId === 'isaak' || expandedId === 'isaac') {
    return 'isaac';
  }
  if (expandedId === 'aiolia_divine_gold' || expandedId === 'aiolia_god') {
    return 'aiolia_god';
  }
  if (expandedId === 'mu_divine_gold' || expandedId === 'mu_god') {
    return 'mu_god';
  }
  if (
    expandedId === 'aldebaran_divine_gold' ||
    expandedId === 'aldebaran_god'
  ) {
    return 'aldebaran_god';
  }
  if (expandedId === 'radamanthys' || expandedId === 'rhadamanthys') {
    return 'rhadamanthys';
  }
  if (expandedId === 'minos') {
    return 'minos';
  }
  if (expandedId === 'aiacos') {
    return 'aiacos';
  }
  if (expandedId === 'saga_divine_gold' || expandedId === 'saga_god') {
    return 'saga_god';
  }
  if (
    expandedId === 'deathmask_divine_gold' ||
    expandedId === 'deathmask_god'
  ) {
    return 'deathmask_god';
  }
  if (expandedId === 'shaka_divine_gold' || expandedId === 'shaka_god') {
    return 'shaka_god';
  }
  if (expandedId === 'dohko_divine_gold' || expandedId === 'dohko_god') {
    return 'dohko_god';
  }
  if (expandedId === 'milo_divine_gold' || expandedId === 'milo_god') {
    return 'milo_god';
  }
  if (expandedId === 'aiolos_divine_gold' || expandedId === 'aiolos_god') {
    return 'aiolos_god';
  }
  if (expandedId === 'shura_divine_gold' || expandedId === 'shura_god') {
    return 'shura_god';
  }
  if (expandedId === 'camus_divine_gold' || expandedId === 'camus_god') {
    return 'camus_god';
  }
  if (
    expandedId === 'aphrodite_divine_gold' ||
    expandedId === 'aphrodite_god'
  ) {
    return 'aphrodite_god';
  }
  return null;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return loadAssetImage(url, { preferWebPSibling: true });
}

function sliceSheetIntoStore(
  store: SheetRuntimeStore,
  img: HTMLImageElement,
  specs: RawCellSpec[],
  scale: number,
  origWidth: number
): void {
  if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
    return;
  }
  const scaleRatio = origWidth > 0 ? img.naturalWidth / origWidth : 1;
  const renderScale = scale / scaleRatio;

  for (const spec of specs) {
    const sx = Math.max(0, Math.floor(spec.sx * scaleRatio));
    const sy = Math.max(0, Math.floor(spec.sy * scaleRatio));
    const sw = Math.max(
      1,
      Math.min(img.naturalWidth - sx, Math.ceil(spec.sw * scaleRatio))
    );
    const sh = Math.max(
      1,
      Math.min(img.naturalHeight - sy, Math.ceil(spec.sh * scaleRatio))
    );
    if (sw <= 0 || sh <= 0) continue;

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    try {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    } catch {
      canvas.width = 0;
      canvas.height = 0;
      continue;
    }

    if (spec.clearRects) {
      for (const rect of spec.clearRects) {
        ctx.clearRect(
          Math.floor(rect.x * scaleRatio),
          Math.floor(rect.y * scaleRatio),
          Math.ceil(rect.w * scaleRatio),
          Math.ceil(rect.h * scaleRatio)
        );
      }
    }

    store.cache.set(spec.id, {
      id: spec.id,
      canvas,
      width: sw,
      height: sh,
      anchorX: spec.anchorX * scaleRatio,
      anchorY: spec.anchorY * scaleRatio,
      scale: renderScale,
    });
  }
}

export function releaseCustomSpriteSheet(key: CustomSpriteKey): void {
  const store = stores[key];
  store.generation += 1;
  store.ready = false;
  store.sourceLoaded = false;
  store.promise = null;
  store.lastUsedAt = 0;
  for (const frame of store.cache.values()) {
    disposeCanvas(frame.canvas);
  }
  store.cache.clear();
}

/**
 * Releases every decoded custom sprite sheet NOT in keepKeys (and updates the active pinned set)
 * so only the currently selected fighters stay resident in GPU/Canvas VRAM.
 */
export function releaseUnusedCustomSprites(
  keepKeys: Array<CustomSpriteKey | null | undefined>
): void {
  const keepSet = new Set<CustomSpriteKey>();
  for (const k of keepKeys) {
    if (k) keepSet.add(k);
  }
  pinnedCustomKeys = keepSet;

  for (const key of Object.keys(stores) as CustomSpriteKey[]) {
    if (keepSet.has(key)) continue;
    const store = stores[key];
    if (store.cache.size > 0 || store.promise !== null || store.ready) {
      releaseCustomSpriteSheet(key);
    }
  }
}

function enforceCustomSpriteBudget(protectKey?: CustomSpriteKey): void {
  const loadedKeys = (Object.keys(stores) as CustomSpriteKey[]).filter(
    (k) => stores[k].cache.size > 0
  );
  if (loadedKeys.length <= MAX_LOADED_CUSTOM_SHEETS) return;

  const evictable = loadedKeys
    .filter((k) => k !== protectKey && !pinnedCustomKeys.has(k))
    .sort((a, b) => stores[a].lastUsedAt - stores[b].lastUsedAt);

  let remaining = loadedKeys.length;
  for (const victim of evictable) {
    if (remaining <= MAX_LOADED_CUSTOM_SHEETS) break;
    releaseCustomSpriteSheet(victim);
    remaining -= 1;
  }
}

export function ensureCustomSpriteSheetLoaded(
  key: CustomSpriteKey
): Promise<boolean> {
  const store = stores[key];
  const cfg = SHEET_CONFIGS[key];
  const expectedCount = cfg.jumpCrouchSpecs ? 18 : 8;
  store.lastUsedAt = ++accessTick;

  if (store.cache.size >= expectedCount) return Promise.resolve(true);
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }
  if (!store.promise) {
    const loadGen = store.generation;
    const tasks: Array<Promise<HTMLImageElement | null>> = [
      loadImage(cfg.groundUrl),
      cfg.jumpCrouchUrl ? loadImage(cfg.jumpCrouchUrl) : Promise.resolve(null),
    ];
    store.promise = Promise.all(tasks).then(([imgGround, imgJC]) => {
      try {
        // If this sheet was explicitly released while loading, discard decoded bitmaps immediately.
        if (store.generation !== loadGen) {
          return false;
        }
        if (imgGround && imgGround.complete && imgGround.naturalWidth > 0) {
          sliceSheetIntoStore(
            store,
            imgGround,
            cfg.groundSpecs,
            cfg.groundScale,
            cfg.groundOrigWidth ?? 2336
          );
          store.sourceLoaded = store.cache.size > 0;
          store.ready = store.sourceLoaded;
        }
        if (
          imgJC &&
          imgJC.complete &&
          imgJC.naturalWidth > 0 &&
          cfg.jumpCrouchSpecs &&
          cfg.jumpCrouchScale
        ) {
          sliceSheetIntoStore(
            store,
            imgJC,
            cfg.jumpCrouchSpecs,
            cfg.jumpCrouchScale,
            cfg.jumpCrouchOrigWidth ?? 1376
          );
        }
        if (store.cache.size > 0) {
          store.lastUsedAt = ++accessTick;
          enforceCustomSpriteBudget(key);
          store.listeners.forEach((fn) => fn());
          return true;
        }
        // Reset failed promise so future attempts can retry cleanly
        store.sourceLoaded = false;
        store.ready = false;
        store.promise = null;
        return false;
      } finally {
        // Always release temporary full-sheet HTMLImageElement bitmaps right after slicing
        releaseImageElement(imgGround);
        releaseImageElement(imgJC);
      }
    });
  }
  return store.promise;
}

export function isCustomSpriteSheetReady(key: CustomSpriteKey): boolean {
  const store = stores[key];
  return store.sourceLoaded && store.ready && store.cache.size > 0;
}

export function subscribeCustomSpriteReady(
  key: CustomSpriteKey,
  cb: () => void
): () => void {
  const store = stores[key];
  if (store.ready && store.cache.size > 0) {
    cb();
    return () => {};
  }
  store.listeners.add(cb);
  void ensureCustomSpriteSheetLoaded(key);
  return () => {
    store.listeners.delete(cb);
  };
}

export function getCustomSpritePose(
  key: CustomSpriteKey,
  poseId: CustomPoseId
): CustomSpriteFrame | null {
  const store = stores[key];
  if (store.cache.size === 0) {
    void ensureCustomSpriteSheetLoaded(key);
    return null;
  }
  store.lastUsedAt = ++accessTick;
  const frame = store.cache.get(poseId) ?? store.cache.get('A0') ?? null;
  if (!frame || frame.canvas.width === 0 || frame.canvas.height === 0) {
    return null;
  }
  return frame;
}

export function resolveCustomSpritePose(
  f: FighterRuntime,
  globalFrame: number,
  key?: CustomSpriteKey
): CustomSpritePoseTransform {
  const breathe = Math.sin(f.breathePhase);
  const hasJC = key ? Boolean(SHEET_CONFIGS[key].jumpCrouchSpecs) : true;

  if (f.state === 'knockdown' || f.state === 'ko') {
    if (hasJC) {
      return {
        poseId: 'B8',
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotateRad: 0,
        afterimage: false,
        guardBarrier: false,
        hasNativeKnockdown: true,
      };
    }
    return {
      poseId: 'A7',
      scaleX: 1,
      scaleY: 1,
      offsetX: 0,
      offsetY: 0,
      rotateRad: -Math.PI * 0.48,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: false,
    };
  }

  if (f.state === 'victory') {
    return {
      poseId: hasJC ? 'B9' : 'A6',
      scaleX: 1 + breathe * 0.012,
      scaleY: 1 + breathe * 0.015,
      offsetX: 0,
      offsetY: 0,
      rotateRad: 0,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: hasJC,
    };
  }

  if (f.state === 'hitstun') {
    const tremor = Math.sin(globalFrame * 2.2) * 3;
    return {
      poseId: 'A7',
      scaleX: 1,
      scaleY: 1,
      offsetX: -6 + tremor,
      offsetY: 0,
      rotateRad: -0.025,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: hasJC,
    };
  }

  if (
    f.state === 'blockstun' ||
    f.state === 'parry_success' ||
    (f.isBlocking && f.state !== 'attack')
  ) {
    return {
      poseId: hasJC ? (f.isCrouching ? 'B0' : 'B7') : 'A3',
      scaleX: !hasJC && f.isCrouching ? 1.05 : 1,
      scaleY: !hasJC && f.isCrouching ? 0.85 : 1,
      offsetX: f.state === 'blockstun' ? -4 : 0,
      offsetY: !hasJC && f.isCrouching ? 4 : 0,
      rotateRad: 0,
      afterimage: f.state === 'parry_success',
      guardBarrier: true,
      hasNativeKnockdown: hasJC,
    };
  }

  if (f.state === 'attack' && f.activeMove) {
    const m = f.activeMove;
    const isActive =
      f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
    const isHeavy = m.buttons[0] === 'HP' || m.buttons[0] === 'HK';

    if (f.y < -4 || m.category === 'air') {
      return {
        poseId: hasJC ? 'B6' : isHeavy ? 'A5' : 'A4',
        scaleX: isActive ? 1.04 : 1,
        scaleY: 1,
        offsetX: isActive ? 10 : 2,
        offsetY: 0,
        rotateRad: hasJC ? 0 : 0.06,
        afterimage: isActive,
        guardBarrier: false,
        hasNativeKnockdown: hasJC,
      };
    }

    if (m.category === 'super' || m.category === 'special') {
      return {
        poseId: 'A6',
        scaleX: isActive ? 1.05 : 1.01,
        scaleY: isActive ? 1.03 : 1,
        offsetX: isActive ? 12 : 2,
        offsetY: 0,
        rotateRad: 0,
        afterimage: isActive || m.category === 'super',
        guardBarrier: Boolean(m.isParry),
        hasNativeKnockdown: hasJC,
      };
    }

    if (m.category === 'crouch') {
      return {
        poseId: hasJC ? (isHeavy ? 'B2' : 'B1') : isHeavy ? 'A5' : 'A4',
        scaleX: isActive ? (hasJC ? 1.03 : 1.08) : hasJC ? 1 : 1.05,
        scaleY: hasJC ? 1 : 0.84,
        offsetX: isActive ? (isHeavy ? 10 : 6) : 0,
        offsetY: hasJC ? 0 : 4,
        rotateRad: 0,
        afterimage: isActive && isHeavy,
        guardBarrier: false,
        hasNativeKnockdown: hasJC,
      };
    }

    return {
      poseId: isHeavy ? 'A5' : 'A4',
      scaleX: isActive ? 1.04 : 1,
      scaleY: 1,
      offsetX: isActive ? (isHeavy ? 14 : 7) : 0,
      offsetY: 0,
      rotateRad: 0,
      afterimage: isActive && isHeavy,
      guardBarrier: false,
      hasNativeKnockdown: hasJC,
    };
  }

  if (f.state === 'jump' || f.y < -4) {
    if (hasJC) {
      const poseId: CustomPoseId =
        f.vy < -3.2 ? 'B3' : f.vy > 3.2 ? 'B5' : 'B4';
      return {
        poseId,
        scaleX: 1,
        scaleY: 1,
        offsetX: 0,
        offsetY: 0,
        rotateRad: 0,
        afterimage: false,
        guardBarrier: false,
        hasNativeKnockdown: true,
      };
    }
    const poseId: CustomPoseId =
      f.vy < -3.2 ? 'A2' : f.vy > 3.2 ? 'A3' : 'A0';
    return {
      poseId,
      scaleX: 0.98,
      scaleY: 1.02,
      offsetX: 0,
      offsetY: 0,
      rotateRad: f.vy < -3.2 ? -0.05 : f.vy > 3.2 ? 0.05 : 0,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: false,
    };
  }

  if (f.state === 'crouch' || f.isCrouching) {
    return {
      poseId: hasJC ? 'B0' : 'A3',
      scaleX: hasJC ? 1 : 1.06,
      scaleY: (hasJC ? 1 : 0.84) + breathe * 0.01,
      offsetX: 0,
      offsetY: hasJC ? 0 : 4,
      rotateRad: 0,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: hasJC,
    };
  }

  if (f.state === 'walk_f') {
    const stride = Math.floor(f.stateFrame / 9) % 2;
    return {
      poseId: stride === 0 ? 'A2' : 'A0',
      scaleX: 1,
      scaleY: 1,
      offsetX: 0,
      offsetY: stride === 0 ? -2 : 0,
      rotateRad: 0.012,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: hasJC,
    };
  }

  if (f.state === 'walk_b') {
    const stride = Math.floor(f.stateFrame / 10) % 2;
    return {
      poseId: stride === 0 ? 'A3' : 'A1',
      scaleX: 1,
      scaleY: 1,
      offsetX: 0,
      offsetY: stride === 0 ? -1 : 0,
      rotateRad: -0.01,
      afterimage: false,
      guardBarrier: false,
      hasNativeKnockdown: hasJC,
    };
  }

  // Idle stance alternating between A0 (ready) and A1 (breathing/shift)
  const idleShift = Math.sin(f.breathePhase) > 0.15;
  return {
    poseId: idleShift ? 'A1' : 'A0',
    scaleX: 1,
    scaleY: 1 + breathe * 0.008,
    offsetX: 0,
    offsetY: 0,
    rotateRad: 0,
    afterimage: false,
    guardBarrier: false,
    hasNativeKnockdown: hasJC,
  };
}
