export type FighterId = 'seiya' | 'shiryu' | 'hyoga' | 'shun';

export type SeiyaClothId =
  | 'v1'
  | 'v2_v3'
  | 'odin'
  | 'sagittarius'
  | 'divine'
  | 'olympus'
  | 'black_pegasus';

export type ShiryuClothId =
  | 'v1'
  | 'v2'
  | 'v3'
  | 'libra'
  | 'divine'
  | 'god'
  | 'surplice';

export type HyogaClothId =
  | 'v1'
  | 'v2'
  | 'v3'
  | 'aquarius'
  | 'divine'
  | 'olympus'
  | 'black_swan';

export type ShunClothId =
  | 'v1'
  | 'v2'
  | 'v3'
  | 'pisces'
  | 'divine'
  | 'olympus'
  | 'black_andromeda';

export type FighterClothId =
  | SeiyaClothId
  | ShiryuClothId
  | HyogaClothId
  | ShunClothId;

export type CosmoParticleShape =
  | 'orb'
  | 'flame'
  | 'icicle'
  | 'star'
  | 'lightning'
  | 'shadow'
  | 'petal';

export type AttackButton = 'LP' | 'HP' | 'LK' | 'HK';

export type MotionInput = 'NONE' | 'QCF' | 'DP' | 'QCB' | 'QCFx2';

export type HitType = 'high' | 'mid' | 'low' | 'overhead';

export type NumpadDirection = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface BoxRect {
  offsetX: number; // Relative to fighter center X, flipped by facing
  offsetY: number; // Relative to fighter feet Y (negative = up)
  width: number;
  height: number;
}

export type ProjectileStyle =
  | 'pegasus_meteor'
  | 'pegasus_comet'
  | 'dragon_wave'
  | 'hundred_dragons'
  | 'diamond_dust'
  | 'aurora_execution'
  | 'nebula_chain'
  | 'nebula_storm'
  | 'cosmo_orb'
  | 'arrow'
  | 'cosmo_beam'
  | 'rose_red'
  | 'rose_white'
  | 'rose_black'
  | 'harp_wave'
  | 'lightning'
  | 'fire_storm'
  | 'ice_crystal'
  | 'blade_slash'
  | 'feather_slash'
  | 'poison_mist'
  | 'shockwave'
  | 'spirit_wisp'
  | 'spear_lance'
  | 'starlight_ring'
  | 'scarlet_needle'
  | 'solar_flare';

export interface MoveDefinition {
  id: string;
  name: string;
  displayMotion?: string;
  motion: MotionInput;
  buttons: AttackButton[];
  category: 'normal' | 'crouch' | 'air' | 'special' | 'super';
  hitType: HitType;
  cancelable?: boolean;
  range?: number;
  cosmoCost: number;
  cosmoGainOnUse: number;
  cosmoGainOnHit: number;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  pushback: number;
  hitstop: number;
  knockdown: boolean;
  launchY: number;
  launchX: number;
  totalHits?: number;
  invincibleFrames?: number;
  invincibleWindow?: [number, number];
  counterWindow?: [number, number];
  freezeFrames?: number;
  reflectsProjectiles?: boolean;
  trackingStrike?: boolean;
  dashDistance?: number;
  cameraZoom?: number;
  cutInColor?: string;
  velocityX?: number;
  velocityY?: number;
  velocityStartFrame?: number;
  velocityEndFrame?: number;
  hitbox: BoxRect;
  multiHitInterval?: number;
  projectile?: {
    count: number;
    intervalFrames: number;
    speedX: number;
    spreadY: number;
    radius: number;
    damage: number;
    chipDamage: number;
    lifeFrames: number;
    freezeFrames?: number;
    style: ProjectileStyle;
  };
  isParry?: boolean;
  parryCounterDamage?: number;
  isCommandGrab?: boolean;
  armorFrames?: [number, number];
  poisonFrames?: number;
  slowFrames?: number;
  breaksGuard?: boolean;
  teleportAttack?: boolean;
  vfxStyle: string;
  description: string;
}

export interface ClothPalette {
  primary: string;
  primaryHighlight: string;
  primaryShadow: string;
  secondary: string;
  trim: string;
  skin: string;
  skinShadow: string;
  hair: string;
  tunic: string;
  cosmoCore: string;
  cosmoGlow: string;
  rimLight: string;
}

export interface FighterStats {
  maxHp: number;
  walkSpeedForward: number;
  walkSpeedBackward: number;
  jumpForce: number;
  jumpVelocityY: number;
  jumpVelocityX: number;
  gravity: number;
  cosmoGainMultiplier: number;
  hurtboxStand: BoxRect;
  hurtboxCrouch: BoxRect;
  hurtboxAir: BoxRect;
  pushWidth: number;
}

export interface FighterConfig {
  id: FighterId;
  name: string;
  title: string;
  constellation: string;
  clothName: string;
  quote: string;
  archetype: string;
  palette: ClothPalette;
  stats: FighterStats;
  normals: Record<string, MoveDefinition>;
  specials: MoveDefinition[];
  superMove: MoveDefinition;
}

export interface LockedRosterSlot {
  id: string;
  name: string;
  constellation: string;
  unlockRequirement: string;
  accentColor: string;
}

export interface RawInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  lp: boolean;
  hp: boolean;
  lk: boolean;
  hk: boolean;
  pause: boolean;
  ultimate?: boolean;
}

export interface InputHistoryFrame {
  frame: number;
  dir: NumpadDirection; // Facing-relative numpad direction (6 = forward, 4 = back)
  rawX: -1 | 0 | 1;
  rawY: -1 | 0 | 1;
  pressed: Partial<Record<AttackButton, boolean>>;
  held: Record<AttackButton, boolean>;
}

export type FighterActionState =
  | 'idle'
  | 'walk_f'
  | 'walk_b'
  | 'crouch'
  | 'jump'
  | 'attack'
  | 'hitstun'
  | 'blockstun'
  | 'knockdown'
  | 'wakeup'
  | 'parry_success'
  | 'victory'
  | 'ko';

export interface FighterRuntime {
  playerIndex: 0 | 1;
  config: FighterConfig;
  x: number;
  y: number; // 0 = ground level, negative = airborne
  vx: number;
  vy: number;
  facing: 1 | -1; // 1 = facing right, -1 = facing left
  hp: number;
  trailHp: number;
  cosmo: number; // 0 to 100
  roundsWon: number;
  state: FighterActionState;
  stateFrame: number;
  activeMove: MoveDefinition | null;
  moveFrame: number;
  moveHitIds: Set<number>;
  moveHitCount: number;
  lastMultiHitTick: number;
  stunFrames: number;
  freezeFrames: number;
  invulnFrames: number;
  flashFrames: number;
  flashColor: string;
  comboCount: number;
  comboDisplayTimer: number;
  isBlocking: boolean;
  isCrouching: boolean;
  superFlashFrames: number;
  hairWavePhase: number;
  breathePhase: number;
  aiCooldown: number;
  poisonFrames?: number;
  slowFrames?: number;
  clothId?: FighterClothId;
  expandedId?: string;
  awakeningUsedThisRound?: boolean;
}

export interface Projectile {
  id: number;
  ownerIndex: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  pushback: number;
  knockdown: boolean;
  freezeFrames?: number;
  lifeFrames: number;
  maxLife: number;
  style: ProjectileStyle;
  colorCore: string;
  colorGlow: string;
  hitsRemaining: number;
  hitCooldown: number;
}

export interface HitSpark {
  id: number;
  x: number;
  y: number;
  frame: number;
  maxFrames: number;
  type: 'hit' | 'heavy' | 'block' | 'parry' | 'super';
  color: string;
  angle: number;
  scale: number;
  dirX?: number;
  dirY?: number;
}

export interface CosmoParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape?: CosmoParticleShape;
  ownerIndex?: 0 | 1;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  frame: number;
  maxFrames: number;
}

export type MatchMode = '1p_ai' | 'local_2p' | 'practice' | 'online_2p';
export type AIDifficulty = 'practice' | 'easy' | 'normal' | 'hard';
export type PracticeDummyMode = 'idle' | 'crouch' | 'jump' | 'guard' | 'record' | 'playback';
export type TouchControlMode = 'auto' | 'always' | 'off';
export type ScreenView = 'title' | 'char_select' | 'story_select' | 'gallery' | 'online_lobby' | 'arena';

export interface PracticeInputHistoryEntry {
  id: number;
  dir: NumpadDirection;
  buttons: AttackButton[];
}

export type StageBackgroundId =
  | 'galaxian_coliseum'
  | 'sanctuary_cliffside'
  | 'sanctuary_gold_temple'
  | 'asgard_frozen_plains'
  | 'poseidon_underwater_pillar'
  | 'hades_elysium'
  | 'yggdrasil_asgard'
  | 'omega_babel_tower'
  | 'olympus_zeus_throne';

export type RoundPhase =
  | 'intro'
  | 'fight'
  | 'ko_slowmo'
  | 'round_over'
  | 'match_over';

export interface SuperCutInSnapshot {
  active: boolean;
  playerIndex: 0 | 1;
  fighterId: FighterId;
  clothId?: FighterClothId;
  expandedId?: string;
  fighterName: string;
  clothLabel?: string;
  constellation?: string;
  quote?: string;
  moveName: string;
  cutInColor: string;
  remainingFrames: number;
  totalFrames: number;
  isAwakening?: boolean;
}

export interface ArenaSnapshot {
  phase: RoundPhase;
  mode: MatchMode;
  roundNumber: number;
  roundsToWin?: number;
  timerSeconds: number;
  timerInfinite?: boolean;
  bannerText: string;
  bannerSubtext: string;
  bannerVariant?:
    | 'round'
    | 'fight'
    | 'ko'
    | 'cosmic_finish'
    | 'perfect'
    | 'victory'
    | 'draw';
  koFinishType?: 'normal' | 'super' | 'perfect' | 'double';
  koAccentColor?: string;
  superCutIn: SuperCutInSnapshot | null;
  winnerIndex: 0 | 1 | 'draw' | null;
  practiceDummyMode?: PracticeDummyMode;
  practiceRecordingActive?: boolean;
  practiceRecordedFrames?: number;
  inputHistory?: PracticeInputHistoryEntry[];
  p1: {
    id: FighterId;
    clothId?: FighterClothId;
    expandedId?: string;
    name: string;
    constellation: string;
    clothLabel?: string;
    cosmoColor: string;
    state: FighterActionState;
    hp: number;
    maxHp: number;
    trailHp: number;
    cosmo: number;
    awakeningReady: boolean;
    awakeningUsed: boolean;
    roundsWon: number;
    comboCount: number;
    comboDisplayTimer: number;
  };
  p2: {
    id: FighterId;
    clothId?: FighterClothId;
    expandedId?: string;
    name: string;
    constellation: string;
    clothLabel?: string;
    cosmoColor: string;
    state: FighterActionState;
    hp: number;
    maxHp: number;
    trailHp: number;
    cosmo: number;
    awakeningReady: boolean;
    awakeningUsed: boolean;
    roundsWon: number;
    comboCount: number;
    comboDisplayTimer: number;
  };
}
