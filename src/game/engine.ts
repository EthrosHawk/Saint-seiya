import {
  ensureCustomSpriteSheetLoaded,
  releaseUnusedCustomSprites,
  resolveCustomSpriteKey,
} from './customFighterSprites';
import {
  getExpandedRosterEntry,
  releaseExpandedFrameCache,
  resolveFighterConfigForId,
} from './expandedRoster';
import { FIGHTERS } from './fighters';
import { getHyogaClothConfig, isHyogaClothId } from './hyogaCloths';
import {
  ensureHyogaSpriteSheetLoaded,
  preloadHyogaCloth,
  releaseHyogaSpriteSheet,
} from './hyogaSpriteSheet';
import { emptyRawInput, InputBuffer } from './inputBuffer';
import { getSeiyaClothConfig, isSeiyaClothId } from './seiyaCloths';
import {
  ensureSeiyaSpriteSheetLoaded,
  preloadSeiyaCloth,
  releaseSeiyaSpriteSheet,
} from './seiyaSpriteSheet';
import { getShiryuClothConfig, isShiryuClothId } from './shiryuCloths';
import {
  ensureShiryuSpriteSheetLoaded,
  preloadShiryuCloth,
  releaseShiryuSpriteSheet,
} from './shiryuSpriteSheet';
import { getShunClothConfig, isShunClothId } from './shunCloths';
import {
  ensureShunSpriteSheetLoaded,
  preloadShunCloth,
  releaseShunSpriteSheet,
} from './shunSpriteSheet';
import { soundEngine } from './sound';
import { NetEngineState, NetFighterSnapshot } from './multiplayer';
import {
  getTrailParticleShapeForProjectile,
  isSuperProjectileStyle,
} from './projectileVfx';
import {
  AIDifficulty,
  ArenaSnapshot,
  AttackButton,
  BoxRect,
  CosmoParticle,
  FighterClothId,
  FighterConfig,
  FighterId,
  FighterRuntime,
  FloatingCallout,
  HitSpark,
  MatchMode,
  MoveDefinition,
  NumpadDirection,
  PracticeDummyMode,
  PracticeInputHistoryEntry,
  Projectile,
  RawInputState,
  RoundPhase,
} from './types';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const STAGE_WIDTH = CANVAS_WIDTH;
export const GROUND_Y = 562;
export const FIGHTER_SCALE = 1.65;
export const STAGE_MARGIN = 92;
export const MAX_FIGHTER_SEPARATION = STAGE_WIDTH - STAGE_MARGIN * 2;
export const SUPER_FREEZE_TOTAL = 28;
export const AWAKENING_FREEZE_TOTAL = 24;
export const MAX_PARTICLES_PER_FIGHTER = 38;
export const MAX_TOTAL_PARTICLES = 78;

interface WorldBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function toWorldBox(f: FighterRuntime, rect: BoxRect): WorldBox {
  const cx = f.x + rect.offsetX * FIGHTER_SCALE * f.facing;
  const halfW = rect.width * FIGHTER_SCALE * 0.5;
  const top = GROUND_Y + f.y + rect.offsetY * FIGHTER_SCALE;
  return {
    left: cx - halfW,
    right: cx + halfW,
    top,
    bottom: top + rect.height * FIGHTER_SCALE,
  };
}

function boxesOverlap(a: WorldBox, b: WorldBox): boolean {
  return (
    a.left < b.right &&
    a.right > b.left &&
    a.top < b.bottom &&
    a.bottom > b.top
  );
}

export class FightingEngine {
  public fighters: [FighterRuntime, FighterRuntime];
  public inputBuffers: [InputBuffer, InputBuffer] = [
    new InputBuffer(),
    new InputBuffer(),
  ];
  public projectiles: Projectile[] = [];
  public hitSparks: HitSpark[] = [];
  public particles: CosmoParticle[] = [];
  public callouts: FloatingCallout[] = [];

  public mode: MatchMode;
  public aiDifficulty: AIDifficulty;
  public cameraX = (STAGE_WIDTH - CANVAS_WIDTH) * 0.5;
  public cameraZoom = 1;
  public shakeIntensity = 0;
  public shakeDirX = 0;
  public shakeDirY = 0;
  public hitStopFrames = 0;
  public hitStopAttackerIndex: 0 | 1 | null = null;
  public hitStopDefenderIndex: 0 | 1 | null = null;
  public superFreezeFrames = 0;
  public superFreezeTotal = SUPER_FREEZE_TOTAL;
  public superFreezeOwner: 0 | 1 | null = null;
  public superFreezeTitle = '';
  public superFreezeColor = '#38bdf8';
  public superFreezeIsAwakening = false;
  // Purely visual aura/backdrop fade & escalation tracking (never synced or affecting frame data)
  public superAuraFade = 0;
  public superAuraOwner: 0 | 1 | null = null;
  public superAuraColor = '#38bdf8';
  public superAuraIsAwakening = false;
  private superComboHits = 0;
  private prevUltimateHeld: [boolean, boolean] = [false, false];

  public phase: RoundPhase = 'intro';
  public phaseFrame = 0;
  public roundNumber = 1;
  public roundsToWin = 2;
  public roundTimerSeconds = 99;
  public timerFrames = 99 * 60;
  public globalFrame = 0;
  public winnerIndex: 0 | 1 | 'draw' | null = null;
  public isPerfectRound = false;
  public koFinishType: 'normal' | 'super' | 'perfect' | 'double' = 'normal';
  public koImpactX = STAGE_WIDTH * 0.5;
  public koImpactY = GROUND_Y - 140;
  public koAccentColor = '#f59e0b';
  private lastHitWasSuper = false;
  private lastHitImpactX = STAGE_WIDTH * 0.5;
  private lastHitImpactY = GROUND_Y - 140;
  private lastHitAccentColor = '#f59e0b';
  private lastNetHitSparkId = 0;
  private lastNetSuperFreeze = 0;
  private lastNetPhase: RoundPhase = 'intro';

  private nextEntityId = 1;
  private koSlowmoAcc = 0;
  private particlePool: CosmoParticle[] = [];
  public practiceDummyMode: PracticeDummyMode = 'idle';
  private practiceRegenCooldown = 0;
  private practiceRecordedInputs: RawInputState[] = [];
  private practicePlaybackIndex = 0;
  private practiceJumpTicker = 0;
  private practiceInputHistory: PracticeInputHistoryEntry[] = [];
  private lastRecordedHistoryDir: NumpadDirection = 5;
  private pendingProjectiles: Array<{
    ownerIndex: 0 | 1;
    move: MoveDefinition;
    remaining: number;
    cooldown: number;
    index: number;
  }> = [];

  constructor(
    p1Id: FighterId,
    p2Id: FighterId,
    mode: MatchMode,
    aiDifficulty: AIDifficulty = 'normal',
    p1Cloth: FighterClothId = 'v1',
    p2Cloth: FighterClothId = 'v1',
    p1ExpandedId?: string,
    p2ExpandedId?: string,
    options?: { roundsToWin?: number; roundTimerSeconds?: number }
  ) {
    this.mode = mode;
    this.aiDifficulty = aiDifficulty;
    this.roundsToWin = options?.roundsToWin ?? 2;
    this.roundTimerSeconds = options?.roundTimerSeconds ?? 99;
    const p1Entry = getExpandedRosterEntry(p1ExpandedId);
    const p2Entry = getExpandedRosterEntry(p2ExpandedId);
    const resolvedP1Id: FighterId = p1Entry ? p1Entry.baseSprite : p1Id;
    const resolvedP2Id: FighterId = p2Entry ? p2Entry.baseSprite : p2Id;
    releaseUnusedCustomSprites([
      resolveCustomSpriteKey(p1Entry?.id),
      resolveCustomSpriteKey(p2Entry?.id),
    ]);
    releaseExpandedFrameCache([p1Entry?.id, p2Entry?.id]);
    this.preloadAssetsForFighter(resolvedP1Id, p1Cloth, p1Entry?.id);
    this.preloadAssetsForFighter(resolvedP2Id, p2Cloth, p2Entry?.id);

    this.fighters = [
      this.createFighterRuntime(
        0,
        resolveFighterConfigForId(resolvedP1Id, p1ExpandedId),
        p1Cloth,
        p1Entry ? p1Entry.id : undefined
      ),
      this.createFighterRuntime(
        1,
        resolveFighterConfigForId(resolvedP2Id, p2ExpandedId),
        p2Cloth,
        p2Entry ? p2Entry.id : undefined
      ),
    ];
    this.resetRound(1, true);
  }

  private preloadAssetsForFighter(
    baseId: FighterId,
    clothId: FighterClothId,
    expandedId?: string
  ): void {
    const customKey = resolveCustomSpriteKey(expandedId);
    if (customKey) {
      void ensureCustomSpriteSheetLoaded(customKey);
      return;
    }
    if (baseId === 'seiya') {
      void ensureSeiyaSpriteSheetLoaded();
      if (isSeiyaClothId(clothId)) preloadSeiyaCloth(clothId);
    } else if (baseId === 'shiryu') {
      void ensureShiryuSpriteSheetLoaded();
      if (isShiryuClothId(clothId)) preloadShiryuCloth(clothId);
    } else if (baseId === 'hyoga') {
      void ensureHyogaSpriteSheetLoaded();
      if (isHyogaClothId(clothId)) preloadHyogaCloth(clothId);
    } else if (baseId === 'shun') {
      void ensureShunSpriteSheetLoaded();
      if (isShunClothId(clothId)) preloadShunCloth(clothId);
    }
  }

  private getCosmoThemeForFighter(f: FighterRuntime) {
    const expanded = getExpandedRosterEntry(f.expandedId);
    if (expanded) {
      return {
        cosmoCore: expanded.cosmoCore,
        cosmoGlow: expanded.cosmoGlow,
        particleShape: expanded.particleShape,
      };
    }
    if (f.config.id === 'seiya' && f.clothId) {
      const cloth = getSeiyaClothConfig(f.clothId);
      return {
        cosmoCore: cloth.cosmoCore,
        cosmoGlow: cloth.cosmoGlow,
        particleShape: cloth.particleShape,
      };
    }
    if (f.config.id === 'shiryu' && f.clothId) {
      const cloth = getShiryuClothConfig(f.clothId);
      return {
        cosmoCore: cloth.cosmoCore,
        cosmoGlow: cloth.cosmoGlow,
        particleShape: cloth.particleShape,
      };
    }
    if (f.config.id === 'hyoga') {
      const cloth = getHyogaClothConfig(f.clothId);
      return {
        cosmoCore: cloth.cosmoCore,
        cosmoGlow: cloth.cosmoGlow,
        particleShape: cloth.particleShape,
      };
    }
    if (f.config.id === 'shun') {
      const cloth = getShunClothConfig(f.clothId);
      return {
        cosmoCore: cloth.cosmoCore,
        cosmoGlow: cloth.cosmoGlow,
        particleShape: cloth.particleShape,
      };
    }
    return {
      cosmoCore: f.config.palette.cosmoCore,
      cosmoGlow: f.config.palette.cosmoGlow,
      particleShape: 'orb' as const,
    };
  }

  private createFighterRuntime(
    playerIndex: 0 | 1,
    config: FighterConfig,
    clothId: FighterClothId = 'v1',
    expandedId?: string
  ): FighterRuntime {
    const resolvedClothId: FighterClothId | undefined =
      config.id === 'seiya'
        ? isSeiyaClothId(clothId)
          ? clothId
          : 'v1'
        : config.id === 'shiryu'
        ? isShiryuClothId(clothId)
          ? clothId
          : 'v1'
        : config.id === 'hyoga'
        ? isHyogaClothId(clothId)
          ? clothId
          : 'v1'
        : config.id === 'shun'
        ? isShunClothId(clothId)
          ? clothId
          : 'v1'
        : undefined;
    return {
      playerIndex,
      config,
      clothId: resolvedClothId,
      expandedId,
      x: playerIndex === 0 ? STAGE_WIDTH * 0.5 - 220 : STAGE_WIDTH * 0.5 + 220,
      y: 0,
      vx: 0,
      vy: 0,
      facing: playerIndex === 0 ? 1 : -1,
      hp: config.stats.maxHp,
      trailHp: config.stats.maxHp,
      cosmo: 0,
      roundsWon: 0,
      state: 'idle',
      stateFrame: 0,
      activeMove: null,
      moveFrame: 0,
      moveHitIds: new Set<number>(),
      moveHitCount: 0,
      lastMultiHitTick: -999,
      stunFrames: 0,
      freezeFrames: 0,
      invulnFrames: 0,
      flashFrames: 0,
      flashColor: '#ffffff',
      comboCount: 0,
      comboDisplayTimer: 0,
      isBlocking: false,
      isCrouching: false,
      superFlashFrames: 0,
      hairWavePhase: playerIndex * 1.4,
      breathePhase: playerIndex * 2.1,
      aiCooldown: 0,
      awakeningUsedThisRound: false,
    };
  }

  public resetMatch(
    p1Id?: FighterId,
    p2Id?: FighterId,
    mode?: MatchMode,
    aiDifficulty?: AIDifficulty,
    p1Cloth?: FighterClothId,
    p2Cloth?: FighterClothId,
    p1ExpandedId?: string,
    p2ExpandedId?: string,
    options?: { roundsToWin?: number; roundTimerSeconds?: number }
  ): void {
    if (mode) this.mode = mode;
    if (aiDifficulty) this.aiDifficulty = aiDifficulty;
    if (options?.roundsToWin !== undefined) this.roundsToWin = options.roundsToWin;
    if (options?.roundTimerSeconds !== undefined) {
      this.roundTimerSeconds = options.roundTimerSeconds;
    }
    const nextExp1 = p1ExpandedId !== undefined ? p1ExpandedId : this.fighters[0].expandedId;
    const nextExp2 = p2ExpandedId !== undefined ? p2ExpandedId : this.fighters[1].expandedId;
    const p1Entry = getExpandedRosterEntry(nextExp1);
    const p2Entry = getExpandedRosterEntry(nextExp2);
    const base1: FighterId = p1Entry
      ? p1Entry.baseSprite
      : p1Id ?? this.fighters[0].config.id;
    const base2: FighterId = p2Entry
      ? p2Entry.baseSprite
      : p2Id ?? this.fighters[1].config.id;
    const f1 = p1Entry
      ? resolveFighterConfigForId(base1, p1Entry.id)
      : p1Id
      ? FIGHTERS[p1Id]
      : this.fighters[0].config;
    const f2 = p2Entry
      ? resolveFighterConfigForId(base2, p2Entry.id)
      : p2Id
      ? FIGHTERS[p2Id]
      : this.fighters[1].config;
    const c1 = p1Cloth ?? this.fighters[0].clothId ?? 'v1';
    const c2 = p2Cloth ?? this.fighters[1].clothId ?? 'v1';
    const custom1 = resolveCustomSpriteKey(p1Entry?.id);
    const custom2 = resolveCustomSpriteKey(p2Entry?.id);
    releaseUnusedCustomSprites([custom1, custom2]);
    releaseExpandedFrameCache([p1Entry?.id, p2Entry?.id]);
    const needBase = (id: FighterId) =>
      (!custom1 && f1.id === id) || (!custom2 && f2.id === id);
    releaseSeiyaSpriteSheet(needBase('seiya'), [
      !custom1 && f1.id === 'seiya' && isSeiyaClothId(c1) ? c1 : undefined,
      !custom2 && f2.id === 'seiya' && isSeiyaClothId(c2) ? c2 : undefined,
    ]);
    releaseShiryuSpriteSheet(needBase('shiryu'), [
      !custom1 && f1.id === 'shiryu' && isShiryuClothId(c1) ? c1 : undefined,
      !custom2 && f2.id === 'shiryu' && isShiryuClothId(c2) ? c2 : undefined,
    ]);
    releaseHyogaSpriteSheet(needBase('hyoga'), [
      !custom1 && f1.id === 'hyoga' && isHyogaClothId(c1) ? c1 : undefined,
      !custom2 && f2.id === 'hyoga' && isHyogaClothId(c2) ? c2 : undefined,
    ]);
    releaseShunSpriteSheet(needBase('shun'), [
      !custom1 && f1.id === 'shun' && isShunClothId(c1) ? c1 : undefined,
      !custom2 && f2.id === 'shun' && isShunClothId(c2) ? c2 : undefined,
    ]);
    this.preloadAssetsForFighter(f1.id, c1, p1Entry?.id);
    this.preloadAssetsForFighter(f2.id, c2, p2Entry?.id);
    this.fighters = [
      this.createFighterRuntime(0, f1, c1, p1Entry ? p1Entry.id : undefined),
      this.createFighterRuntime(1, f2, c2, p2Entry ? p2Entry.id : undefined),
    ];
    this.winnerIndex = null;
    this.resetRound(1, true);
  }

  private resetRound(roundNum: number, resetCosmo: boolean): void {
    this.roundNumber = roundNum;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.timerFrames =
      this.roundTimerSeconds > 0 ? this.roundTimerSeconds * 60 : 99 * 60;
    this.hitStopFrames = 0;
    this.hitStopAttackerIndex = null;
    this.hitStopDefenderIndex = null;
    this.superFreezeFrames = 0;
    this.superFreezeOwner = null;
    this.superFreezeColor = '#38bdf8';
    this.superFreezeIsAwakening = false;
    this.superAuraFade = 0;
    this.superAuraOwner = null;
    this.superAuraColor = '#38bdf8';
    this.superAuraIsAwakening = false;
    this.superComboHits = 0;
    this.prevUltimateHeld = [false, false];
    this.cameraZoom = 1;
    this.shakeIntensity = 0;
    this.shakeDirX = 0;
    this.shakeDirY = 0;
    this.koSlowmoAcc = 0;
    this.isPerfectRound = false;
    this.koFinishType = 'normal';
    this.koImpactX = STAGE_WIDTH * 0.5;
    this.koImpactY = GROUND_Y - 140;
    this.koAccentColor = '#f59e0b';
    this.lastHitWasSuper = false;
    this.lastHitImpactX = STAGE_WIDTH * 0.5;
    this.lastHitImpactY = GROUND_Y - 140;
    this.lastHitAccentColor = '#f59e0b';
    this.projectiles = [];
    this.hitSparks = [];
    while (this.particles.length > 0) {
      const p = this.particles.pop();
      if (p) this.particlePool.push(p);
    }
    this.callouts = [];
    this.pendingProjectiles = [];
    this.inputBuffers[0].reset();
    this.inputBuffers[1].reset();

    this.practiceRegenCooldown = 0;
    this.practicePlaybackIndex = 0;
    this.practiceInputHistory = [];
    this.lastRecordedHistoryDir = 5;

    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i];
      const cosmoKeep = this.mode === 'practice' ? 100 : resetCosmo ? 0 : f.cosmo;
      const roundsKeep = resetCosmo ? 0 : f.roundsWon;
      f.x = i === 0 ? STAGE_WIDTH * 0.5 - 220 : STAGE_WIDTH * 0.5 + 220;
      f.y = 0;
      f.vx = 0;
      f.vy = 0;
      f.facing = i === 0 ? 1 : -1;
      f.hp = f.config.stats.maxHp;
      f.trailHp = f.config.stats.maxHp;
      f.cosmo = cosmoKeep;
      f.roundsWon = roundsKeep;
      f.state = 'idle';
      f.stateFrame = 0;
      f.activeMove = null;
      f.moveFrame = 0;
      f.moveHitIds.clear();
      f.moveHitCount = 0;
      f.stunFrames = 0;
      f.freezeFrames = 0;
      f.invulnFrames = 0;
      f.flashFrames = 0;
      f.comboCount = 0;
      f.comboDisplayTimer = 0;
      f.isBlocking = false;
      f.isCrouching = false;
      f.superFlashFrames = 0;
      f.poisonFrames = 0;
      f.slowFrames = 0;
      f.aiCooldown = 15;
      f.awakeningUsedThisRound = false;
    }

    if (this.mode === 'practice') {
      this.phase = 'fight';
    }

    this.cameraX = (STAGE_WIDTH - CANVAS_WIDTH) * 0.5;
    if (this.mode !== 'practice') {
      soundEngine.playRoundBell(false);
    }
  }

  public setPracticeDummyMode(nextMode: PracticeDummyMode): void {
    this.practiceDummyMode = nextMode;
    if (nextMode === 'record') {
      this.practiceRecordedInputs = [];
      this.practicePlaybackIndex = 0;
    } else if (nextMode === 'playback') {
      this.practicePlaybackIndex = 0;
    }
  }

  public step(p1Raw: RawInputState, p2Raw: RawInputState): void {
    this.globalFrame++;
    this.phaseFrame++;

    // Decay directional camera shake
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity * 0.82 - 0.35);
      if (this.shakeIntensity <= 0.1) {
        this.shakeIntensity = 0;
        this.shakeDirX = 0;
        this.shakeDirY = 0;
      }
    }

    // Update particles & sparks even during hitstop for crisp visual feedback
    this.updateSparksAndCallouts();

    // Super / 7th Sense Awakening freeze dramatic pause & camera zoom
    if (this.superFreezeFrames > 0) {
      this.superFreezeFrames--;
      const owner = this.fighters[this.superFreezeOwner ?? 0];
      const elapsed = this.superFreezeTotal - this.superFreezeFrames;
      const targetZoom = owner.activeMove?.cameraZoom ?? 1.35;
      this.cameraZoom += (targetZoom - this.cameraZoom) * 0.25;
      this.superAuraFade = 1;
      this.superAuraOwner = owner.playerIndex;
      this.superAuraColor = this.superFreezeColor;
      this.superAuraIsAwakening = this.superFreezeIsAwakening;
      // Activation beat pulse during first 8 frames
      if (elapsed <= 8 && elapsed % 2 === 1) {
        this.triggerShake(this.superFreezeIsAwakening ? 6.2 : 4.8, owner.facing, -0.18);
      }
      if (this.superFreezeIsAwakening) {
        this.spawnGoldenAwakeningBurst(owner, 3);
      } else {
        this.spawnCosmoAura(owner, 3);
      }
      return;
    }

    // Track whether the caster is actively channeling a super or has an active super/beam projectile
    const superActiveOwner =
      this.superAuraOwner !== null ? this.fighters[this.superAuraOwner] : null;
    const holdingSuper =
      superActiveOwner !== null &&
      superActiveOwner.state === 'attack' &&
      superActiveOwner.activeMove?.category === 'super';
    let hasActiveSuperProj = false;
    if (superActiveOwner !== null) {
      for (let i = 0; i < this.projectiles.length; i++) {
        const pr = this.projectiles[i];
        if (pr.ownerIndex === superActiveOwner.playerIndex && isSuperProjectileStyle(pr.style)) {
          hasActiveSuperProj = true;
          break;
        }
      }
    }

    if (holdingSuper || hasActiveSuperProj) {
      this.superAuraFade = Math.min(1, this.superAuraFade + 0.14);
      if (superActiveOwner) {
        // Soft directional rumble scaled to active beam/super duration
        if (this.globalFrame % 4 === 0) {
          this.triggerShake(holdingSuper ? 3.8 : 2.9, superActiveOwner.facing, -0.12);
        }
        if (this.globalFrame % 3 === 0) {
          if (this.superAuraIsAwakening) {
            this.spawnGoldenAwakeningBurst(superActiveOwner, 2);
          } else {
            this.spawnCosmoAura(superActiveOwner, 2);
          }
        }
      }
    } else if (this.superAuraFade > 0) {
      // Smoothly fade aura, speed lines, and stage dimming back to normal over ~0.3s (18 frames)
      this.superAuraFade = Math.max(0, this.superAuraFade - 1 / 18);
      if (this.superAuraFade === 0) {
        this.superAuraOwner = null;
        this.superComboHits = 0;
      }
    }

    // Smoothly return cameraZoom back to 1.0 after super cut-in
    const desiredZoom = holdingSuper
      ? 1 + ((superActiveOwner?.activeMove?.cameraZoom ?? 1.35) - 1) * 0.32
      : 1;
    this.cameraZoom += (desiredZoom - this.cameraZoom) * 0.1;
    if (Math.abs(this.cameraZoom - 1) < 0.002 && desiredZoom === 1) {
      this.cameraZoom = 1;
    }

    // Hit-stop freeze frames
    if (this.hitStopFrames > 0) {
      this.hitStopFrames--;
      if (this.hitStopFrames === 0) {
        this.hitStopAttackerIndex = null;
        this.hitStopDefenderIndex = null;
      }
      return;
    }

    // Phase state machine
    if (this.phase === 'intro') {
      this.updateAmbientFighters();
      if (this.phaseFrame === 52) {
        soundEngine.playRoundBell(false);
      }
      if (this.phaseFrame >= 96) {
        this.phase = 'fight';
        this.phaseFrame = 0;
      }
      return;
    }

    if (this.phase === 'ko_slowmo') {
      // Purely visual cinematic camera zoom-in during dramatic KO slow-mo
      const targetKoZoom =
        this.phaseFrame < 40
          ? this.koFinishType === 'super'
            ? 1.15
            : 1.1
          : 1;
      this.cameraZoom += (targetKoZoom - this.cameraZoom) * 0.14;
      if (this.phaseFrame < 26 && this.phaseFrame % 4 === 0) {
        const koTarget = this.fighters[0].hp <= 0 ? this.fighters[0] : this.fighters[1];
        this.spawnCosmoAura(koTarget, 2);
      }

      // Dramatic 0.35x speed slow-motion KO for ~1 second before victory pose
      this.koSlowmoAcc += 0.35;
      if (this.koSlowmoAcc >= 1) {
        this.koSlowmoAcc -= 1;
        this.stepFighterPhysicsOnly(0);
        this.stepFighterPhysicsOnly(1);
        this.resolveFighterPushback();
        this.updateProjectiles();
      }
      if (this.phaseFrame >= 64) {
        this.concludeRound();
      }
      return;
    }

    if (this.phase === 'round_over') {
      this.updateAmbientFighters();
      if (this.phaseFrame >= 115) {
        if (
          this.fighters[0].roundsWon >= this.roundsToWin ||
          this.fighters[1].roundsWon >= this.roundsToWin
        ) {
          this.phase = 'match_over';
          this.phaseFrame = 0;
          this.winnerIndex =
            this.fighters[0].roundsWon > this.fighters[1].roundsWon ? 0 : 1;
        } else {
          this.resetRound(this.roundNumber + 1, false);
        }
      }
      return;
    }

    if (this.phase === 'match_over') {
      this.updateAmbientFighters();
      return;
    }

    // Active fighting phase!
    if (
      this.mode !== 'practice' &&
      this.roundTimerSeconds > 0 &&
      this.timerFrames > 0
    ) {
      this.timerFrames--;
      if (this.timerFrames === 0) {
        this.triggerTimeOver();
        return;
      }
    }

    // Resolve P1 and P2 inputs (Practice dummy & Record/Playback aware)
    let resolvedP1 = p1Raw;
    let resolvedP2 = p2Raw;
    if (this.mode === '1p_ai') {
      resolvedP2 = this.computeAIInput();
    } else if (this.mode === 'practice') {
      if (this.practiceDummyMode === 'record') {
        resolvedP1 = emptyRawInput();
        resolvedP2 = { ...p1Raw };
        this.practiceRecordedInputs.push({ ...p1Raw });
        if (this.practiceRecordedInputs.length >= 360) {
          this.practiceDummyMode = 'playback';
          this.practicePlaybackIndex = 0;
        }
      } else {
        resolvedP2 = this.computePracticeDummyInput(p1Raw);
      }
    }

    // Push inputs to 30-frame buffers
    this.inputBuffers[0].push(resolvedP1, this.fighters[0].facing);
    this.inputBuffers[1].push(resolvedP2, this.fighters[1].facing);

    // Record P1 input history tape in Practice Mode
    if (this.mode === 'practice') {
      this.recordPracticeInputHistory();
    }

    // Step both fighters
    this.stepFighter(0, resolvedP1);
    this.stepFighter(1, resolvedP2);

    // Resolve body pushbox collision & stage boundaries
    this.resolveFighterPushback();

    // Update auto-facing when grounded and not attacking/knocked down
    this.updateAutoFacing();

    // Process pending multi-projectile bursts (e.g., Ryu Sei Ken / Hundred Dragons)
    this.processPendingProjectiles();

    // Update active projectiles
    this.updateProjectiles();

    // Resolve attacks vs hurtboxes & projectile collisions
    this.resolveCombatHits();

    // Update camera smoothly
    this.updateCamera();

    // Practice Mode: Infinite HP/Cosmo regeneration after combo ends, never KOs
    if (this.mode === 'practice') {
      if (this.practiceRegenCooldown > 0) {
        this.practiceRegenCooldown--;
      }
      for (const f of this.fighters) {
        if (f.hp < 1) f.hp = 1;
        if (f.state !== 'attack' && f.cosmo < 100) {
          f.cosmo = Math.min(100, f.cosmo + 2.5);
        }
        if (
          this.practiceRegenCooldown === 0 &&
          f.hp < f.config.stats.maxHp &&
          f.state !== 'hitstun' &&
          f.state !== 'knockdown' &&
          f.state !== 'wakeup'
        ) {
          f.hp = Math.min(f.config.stats.maxHp, f.hp + 20);
          f.poisonFrames = 0;
          f.slowFrames = 0;
        }
      }
    } else {
      // Check KO condition
      if (this.fighters[0].hp <= 0 || this.fighters[1].hp <= 0) {
        this.triggerKO();
      }
    }
  }

  private updateAmbientFighters(): void {
    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i];
      f.stateFrame++;
      f.breathePhase += 0.06;
      f.hairWavePhase += 0.08;
      if (f.trailHp > f.hp) {
        f.trailHp = Math.max(f.hp, f.trailHp - 3.5);
      }
      if (f.y < 0 || f.vy !== 0) {
        f.vy += f.config.stats.gravity;
        f.y += f.vy;
        if (f.y >= 0) {
          f.y = 0;
          f.vy = 0;
          f.vx = 0;
        }
      }
      if (f.cosmo >= 100 || f.state === 'victory') {
        this.spawnCosmoAura(f, 1);
      }
    }
  }

  private stepFighterPhysicsOnly(idx: 0 | 1): void {
    const f = this.fighters[idx];
    f.stateFrame++;
    f.hairWavePhase += 0.1;
    if (f.trailHp > f.hp) {
      f.trailHp = Math.max(f.hp, f.trailHp - 2.5);
    }
    if (f.y < 0 || f.vy !== 0) {
      f.vy += f.config.stats.gravity;
      f.y += f.vy;
      if (f.y >= 0) {
        f.y = 0;
        f.vy = 0;
        f.vx *= 0.45;
      }
    } else {
      f.vx *= 0.82;
    }
    f.x += f.vx;
    this.clampFighterToArena(f);
  }

  private stepFighter(idx: 0 | 1, raw: RawInputState): void {
    const f = this.fighters[idx];
    const opp = this.fighters[idx === 0 ? 1 : 0];
    const buf = this.inputBuffers[idx];
    const latest = buf.getLatest();
    if (!latest) return;

    const ultimatePressed = Boolean(raw.ultimate) && !this.prevUltimateHeld[idx];
    this.prevUltimateHeld[idx] = Boolean(raw.ultimate);

    f.stateFrame++;
    f.breathePhase += 0.065;
    f.hairWavePhase += 0.095;
    if (f.invulnFrames > 0) f.invulnFrames--;
    if (f.flashFrames > 0) f.flashFrames--;
    if (f.superFlashFrames > 0) f.superFlashFrames--;
    if (f.poisonFrames && f.poisonFrames > 0) {
      f.poisonFrames--;
      if (this.globalFrame % 28 === 0 && f.hp > 1) {
        f.hp = Math.max(1, f.hp - 4);
        this.pushPooledParticle(
          f.x + (Math.random() - 0.5) * 60,
          GROUND_Y + f.y - 160,
          0,
          -1.6,
          4.5,
          0.9,
          20,
          '#c026d3',
          'orb',
          f.playerIndex
        );
      }
    }
    if (f.slowFrames && f.slowFrames > 0) {
      f.slowFrames--;
    }
    if (f.comboDisplayTimer > 0) {
      f.comboDisplayTimer--;
      if (f.comboDisplayTimer === 0) f.comboCount = 0;
    }

    // Smooth red damage trail
    if (f.trailHp > f.hp) {
      f.trailHp = Math.max(f.hp, f.trailHp - 3.2);
    }

    // Passive Cosmo aura when full
    if (f.cosmo >= 100 && this.globalFrame % 2 === 0) {
      this.spawnCosmoAura(f, 1);
    }

    const holdingBack = latest.rawX * f.facing < 0;
    const holdingForward = latest.rawX * f.facing > 0;
    const holdingDown = raw.down;
    const holdingUp = raw.up;

    // Reset combo counter on opponent when this fighter exits hitstun/knockdown
    const isHitOrDown =
      f.state === 'hitstun' ||
      f.state === 'knockdown' ||
      f.state === 'ko';
    if (!isHitOrDown && opp.comboCount > 0 && opp.comboDisplayTimer <= 135) {
      // Keep display timer running briefly, but new hits won't chain
    }

    // 1. Knockdown & Wakeup
    if (f.state === 'knockdown') {
      if (f.y < 0 || f.vy !== 0) {
        f.vy += f.config.stats.gravity;
        f.y += f.vy;
        f.x += f.vx;
        if (f.y >= 0) {
          f.y = 0;
          f.vy = 0;
          f.vx *= 0.4;
          this.shakeIntensity = Math.max(this.shakeIntensity, 5);
          this.spawnHitSpark(f.x, GROUND_Y - 10, 'block', '#cbd5e1', 0.9);
        }
      } else {
        f.vx *= 0.8;
        f.x += f.vx;
        f.stunFrames--;
        if (f.stunFrames <= 0) {
          f.state = 'wakeup';
          f.stateFrame = 0;
          f.invulnFrames = 14;
          f.stunFrames = 12;
        }
      }
      this.clampFighterToArena(f);
      return;
    }

    if (f.state === 'wakeup') {
      f.stunFrames--;
      if (f.stunFrames <= 0) {
        f.state = 'idle';
        f.stateFrame = 0;
        opp.comboCount = 0;
      }
      return;
    }

    // 1.5 Frozen Ice Bind (Hyoga Diamond Dust / Koliso)
    if (f.freezeFrames > 0) {
      f.freezeFrames--;
      f.isBlocking = false;
      f.activeMove = null;
      if (f.y < 0 || f.vy !== 0) {
        f.vy += f.config.stats.gravity * 0.65;
        f.y += f.vy;
        if (f.y >= 0) {
          f.y = 0;
          f.vy = 0;
        }
      }
      f.vx *= 0.72;
      f.x += f.vx;
      if (f.stunFrames > 0) f.stunFrames--;
      if (f.freezeFrames <= 0 && f.stunFrames <= 0 && f.y >= 0) {
        f.state = 'idle';
        f.stateFrame = 0;
      }
      this.clampFighterToArena(f);
      return;
    }

    // 2. Hitstun / Blockstun / Parry success
    if (f.state === 'hitstun' || f.state === 'blockstun') {
      f.isBlocking = f.state === 'blockstun';
      if (f.y < 0 || f.vy !== 0) {
        f.vy += f.config.stats.gravity;
        f.y += f.vy;
        if (f.y >= 0) {
          f.y = 0;
          f.vy = 0;
        }
      }
      f.vx *= 0.84;
      f.x += f.vx;
      f.stunFrames--;
      if (f.stunFrames <= 0 && f.y >= 0) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.isBlocking = false;
        if (opp.comboCount > 0) {
          opp.comboDisplayTimer = Math.min(opp.comboDisplayTimer, 75);
        }
      }
      this.clampFighterToArena(f);
      return;
    }

    if (f.state === 'parry_success') {
      f.stunFrames--;
      f.vx *= 0.85;
      f.x += f.vx;
      if (f.stunFrames <= 0) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.activeMove = null;
      }
      this.clampFighterToArena(f);
      return;
    }

    // 3. Active Attack State
    if (f.state === 'attack' && f.activeMove) {
      f.moveFrame++;
      const m = f.activeMove;

      // Teleport attack mid-startup behind/near opponent
      if (
        m.teleportAttack &&
        f.moveFrame === Math.max(2, Math.floor(m.startup * 0.7))
      ) {
        this.spawnHitSpark(f.x, GROUND_Y + f.y - 160, 'parry', '#c084fc', 1.15);
        const destX = opp.x + opp.facing * 122;
        f.x = Math.max(STAGE_MARGIN, Math.min(STAGE_WIDTH - STAGE_MARGIN, destX));
        f.facing = opp.x >= f.x ? 1 : -1;
        this.spawnHitSpark(f.x, GROUND_Y + f.y - 160, 'parry', '#fde047', 1.15);
      }

      // Apply move velocity / dashDistance window
      const velStart = m.velocityStartFrame ?? 1;
      const velEnd = m.velocityEndFrame ?? m.startup + m.active;
      if (
        (m.velocityX !== undefined || m.dashDistance !== undefined) &&
        f.moveFrame >= velStart &&
        f.moveFrame <= velEnd
      ) {
        const dashVel =
          m.dashDistance !== undefined
            ? m.dashDistance / Math.max(1, velEnd - velStart + 1)
            : (m.velocityX ?? 0);
        f.vx = dashVel * f.facing;
      } else if (f.y === 0) {
        f.vx *= 0.78;
      }

      if (m.velocityY !== undefined && f.moveFrame === velStart) {
        f.vy = m.velocityY;
      }

      // Airborne physics during air/rising attacks (slightly snappier descent after apex)
      if (f.y < 0 || f.vy !== 0) {
        const grav = f.vy > 0 ? f.config.stats.gravity * 1.18 : f.config.stats.gravity;
        f.vy += grav;
        f.y += f.vy;
        if (f.y >= 0) {
          f.y = 0;
          f.vy = 0;
          f.vx = 0;
          // Air normals cancel on landing
          if (m.category === 'air') {
            f.state = 'idle';
            f.stateFrame = 0;
            f.activeMove = null;
            f.moveFrame = 0;
            return;
          }
        }
      }

      f.x += f.vx;
      this.clampFighterToArena(f);

      // Special Cancel check: if a cancelable normal hit/blocked, allow canceling into 7th Sense Awakening, Special, or Super
      if (m.cancelable && f.moveHitIds.size > 0) {
        if (ultimatePressed && this.triggerAwakening(idx)) {
          return;
        }
        const canceledMove = this.checkSpecialOrSuperInput(f, buf);
        if (canceledMove) {
          buf.consumeBuffer();
          this.startMove(f, canceledMove);
          return;
        }
      }

      // Spawn Cosmo / Golden Awakening particles during specials/supers
      if (m.id.startsWith('awakening_')) {
        if (f.moveFrame === m.startup) {
          this.triggerShake(6.5, f.facing, -0.18);
          this.spawnGoldenAwakeningBurst(f, 10);
        } else if (f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active) {
          this.spawnGoldenAwakeningBurst(f, 2);
        } else {
          this.spawnCosmoAura(f, 2);
        }
      } else if (m.category === 'special' || m.category === 'super') {
        this.spawnCosmoAura(f, m.category === 'super' ? 3 : 1);
      }

      // End of move
      const totalFrames = m.startup + m.active + m.recovery;
      if (f.moveFrame >= totalFrames) {
        f.activeMove = null;
        f.moveFrame = 0;
        f.state = f.y < 0 ? 'jump' : holdingDown ? 'crouch' : 'idle';
        f.stateFrame = 0;
      }
      return;
    }

    // 4. Airborne State (not attacking)
    if (f.y < 0 || f.vy < 0) {
      f.state = 'jump';
      f.isCrouching = false;
      f.isBlocking = false;

      // Air attack check
      const pressed = buf.getRecentlyPressedButtons(3);
      if (pressed.length > 0) {
        const airMove = this.findNormalMove(f, 'air', pressed[0]);
        if (airMove) {
          this.startMove(f, airMove);
          return;
        }
      }

      const grav = f.vy > 0 ? f.config.stats.gravity * 1.18 : f.config.stats.gravity;
      f.vy += grav;
      f.y += f.vy;
      f.x += f.vx;
      if (f.y >= 0) {
        f.y = 0;
        f.vy = 0;
        f.vx = 0;
        f.state = holdingDown ? 'crouch' : 'idle';
        f.stateFrame = 0;
      }
      this.clampFighterToArena(f);
      return;
    }

    // 5. Grounded Neutral / Walk / Crouch
    // Check 7th Sense Awakening ultimate trigger first
    if (ultimatePressed && this.triggerAwakening(idx)) {
      return;
    }

    // Check Specials & Super
    const specialOrSuper = this.checkSpecialOrSuperInput(f, buf);
    if (specialOrSuper) {
      buf.consumeBuffer();
      this.startMove(f, specialOrSuper);
      return;
    }

    // Check Normal Attacks
    const pressed = buf.getRecentlyPressedButtons(3);
    if (pressed.length > 0) {
      const cat = holdingDown ? 'crouch' : 'normal';
      const normalMove = this.findNormalMove(f, cat, pressed[0]);
      if (normalMove) {
        this.startMove(f, normalMove);
        return;
      }
    }

    // Check Jump
    if (holdingUp) {
      f.vy = f.config.stats.jumpVelocityY;
      f.vx =
        latest.rawX !== 0 ? latest.rawX * f.config.stats.jumpVelocityX : 0;
      f.y = -1;
      f.state = 'jump';
      f.stateFrame = 0;
      f.isCrouching = false;
      f.isBlocking = false;
      return;
    }

    // Crouch / Walk / Idle
    f.isCrouching = holdingDown;
    // Proximity guard: holding back acts as guard ready
    f.isBlocking = holdingBack;
    const speedScale = f.slowFrames && f.slowFrames > 0 ? 0.56 : 1;

    if (holdingDown) {
      f.vx *= 0.56;
      if (Math.abs(f.vx) < 0.2) f.vx = 0;
      f.state = 'crouch';
    } else if (holdingForward) {
      const targetVx = f.config.stats.walkSpeedForward * speedScale * f.facing;
      f.vx += (targetVx - f.vx) * 0.44;
      if (Math.abs(targetVx - f.vx) < 0.15) f.vx = targetVx;
      f.state = 'walk_f';
      // Forward approach builds tiny Cosmo scaled by multiplier
      if (this.globalFrame % 10 === 0) {
        this.awardCosmo(f, 0.35);
      }
    } else if (holdingBack) {
      const targetVx = -f.config.stats.walkSpeedBackward * speedScale * f.facing;
      f.vx += (targetVx - f.vx) * 0.42;
      if (Math.abs(targetVx - f.vx) < 0.15) f.vx = targetVx;
      f.state = 'walk_b';
    } else {
      f.vx *= 0.58;
      if (Math.abs(f.vx) < 0.2) f.vx = 0;
      f.state = 'idle';
    }

    f.x += f.vx;
    this.clampFighterToArena(f);
  }

  private checkSpecialOrSuperInput(
    f: FighterRuntime,
    buf: InputBuffer
  ): MoveDefinition | null {
    const pressed = buf.getRecentlyPressedButtons(4);
    if (pressed.length === 0) return null;

    // 1. Check Super (QCFx2 + button, requires 100 Cosmo)
    const sup = f.config.superMove;
    if (
      f.cosmo >= sup.cosmoCost &&
      buf.hasMotion(sup.motion) &&
      pressed.some((b) => sup.buttons.includes(b))
    ) {
      return sup;
    }

    // Also allow LP+HP+LK? No, stick to clean motion + button, plus simultaneous HP+HK shortcut when Cosmo = 100 for mobile friendliness!
    const latest = buf.getLatest();
    if (
      f.cosmo >= sup.cosmoCost &&
      latest &&
      latest.held.HP &&
      latest.held.HK &&
      (latest.pressed.HP || latest.pressed.HK)
    ) {
      return sup;
    }

    // 2. Check Specials (DP prioritized over QCF so →↓↘ doesn't accidentally fire QCF)
    const priorityOrder = ['DP', 'QCB', 'QCF'];
    const sortedSpecials = [...f.config.specials].sort(
      (a, b) =>
        priorityOrder.indexOf(a.motion) - priorityOrder.indexOf(b.motion)
    );

    for (const sp of sortedSpecials) {
      if (
        f.cosmo >= sp.cosmoCost &&
        buf.hasMotion(sp.motion) &&
        pressed.some((b) => sp.buttons.includes(b))
      ) {
        return sp;
      }
    }

    return null;
  }

  private findNormalMove(
    f: FighterRuntime,
    category: 'normal' | 'crouch' | 'air',
    btn: AttackButton
  ): MoveDefinition | null {
    const prefix =
      category === 'normal' ? 'stand' : category === 'crouch' ? 'crouch' : 'air';
    const key = `${prefix}_${btn}`;
    return f.config.normals[key] ?? null;
  }

  private awardCosmo(f: FighterRuntime, baseAmount: number): void {
    if (baseAmount <= 0) return;
    const gain = baseAmount * f.config.stats.cosmoGainMultiplier;
    f.cosmo = Math.min(100, f.cosmo + gain);
  }

  private isMoveInvincible(f: FighterRuntime): boolean {
    if (f.invulnFrames > 0) return true;
    if (f.state === 'attack' && f.activeMove?.invincibleWindow) {
      const [start, end] = f.activeMove.invincibleWindow;
      return f.moveFrame >= start && f.moveFrame <= end;
    }
    return false;
  }

  private buildAwakeningUltimateMove(f: FighterRuntime): MoveDefinition {
    const base =
      f.config.specials.find((s) => !s.isParry && !s.isCommandGrab) ??
      f.config.specials[0] ??
      f.config.superMove;
    const isMultiHit = Boolean(base.multiHitInterval || (base.totalHits ?? 1) > 1);
    const boostedDamage = base.projectile
      ? Math.round(base.damage * 1.45)
      : isMultiHit
      ? Math.round(base.damage * 1.42)
      : Math.max(185, Math.round(base.damage * 1.48));
    const expandedBox: BoxRect = {
      offsetX: base.hitbox.offsetX + 18,
      offsetY: Math.round(base.hitbox.offsetY - base.hitbox.height * 0.12),
      width: Math.round(base.hitbox.width * 1.42),
      height: Math.round(base.hitbox.height * 1.26),
    };
    return {
      ...base,
      id: `awakening_${base.id}`,
      category: 'super',
      cosmoCost: 100,
      cosmoGainOnUse: 0,
      cosmoGainOnHit: 0,
      startup: Math.max(4, base.startup - 1),
      active: base.active + 6,
      damage: boostedDamage,
      chipDamage: Math.max(14, Math.round((base.chipDamage || 8) * 1.6)),
      hitstun: Math.max(base.hitstun + 6, 26),
      blockstun: Math.max(base.blockstun + 4, 18),
      pushback: Math.round(base.pushback * 1.2),
      hitstop: Math.max(base.hitstop, 10),
      knockdown: true,
      launchY: Math.min(base.launchY || -9.5, -10.2),
      launchX: Math.max(base.launchX || 6.4, 7.0),
      invincibleWindow: [0, base.startup + 5],
      range: base.range ? Math.round(base.range * 1.35) : undefined,
      cameraZoom: 1.32,
      cutInColor: '#fbbf24',
      hitbox: expandedBox,
      projectile: base.projectile
        ? {
            ...base.projectile,
            count: base.projectile.count + 2,
            speedX: Number((base.projectile.speedX * 1.12).toFixed(2)),
            radius: Math.round(base.projectile.radius * 1.28),
            damage: Math.round(base.projectile.damage * 1.42),
            chipDamage: Math.max(6, Math.round(base.projectile.chipDamage * 1.5)),
          }
        : undefined,
    };
  }

  public canTriggerAwakening(playerIndex: 0 | 1): boolean {
    if (this.phase !== 'fight' || this.superFreezeFrames > 0) return false;
    const f = this.fighters[playerIndex];
    if (f.cosmo < 100 || f.awakeningUsedThisRound) return false;
    if (f.y !== 0) return false;
    const inNeutral =
      f.state === 'idle' ||
      f.state === 'walk_f' ||
      f.state === 'walk_b' ||
      f.state === 'crouch';
    const inCancelableHit =
      f.state === 'attack' &&
      Boolean(f.activeMove?.cancelable) &&
      f.moveHitIds.size > 0;
    return inNeutral || inCancelableHit;
  }

  public triggerAwakening(playerIndex: 0 | 1): boolean {
    if (!this.canTriggerAwakening(playerIndex)) return false;
    const f = this.fighters[playerIndex];
    if (this.mode !== 'practice') {
      f.awakeningUsedThisRound = true;
    }
    this.inputBuffers[playerIndex].consumeBuffer();
    const ultimateMove = this.buildAwakeningUltimateMove(f);
    this.startMove(f, ultimateMove, true);
    return true;
  }

  public startMove(
    f: FighterRuntime,
    move: MoveDefinition,
    isAwakening = false
  ): void {
    f.state = 'attack';
    f.stateFrame = 0;
    f.activeMove = move;
    f.moveFrame = 0;
    f.moveHitIds.clear();
    f.moveHitCount = 0;
    f.lastMultiHitTick = -999;
    f.isBlocking = false;
    f.isCrouching = move.category === 'crouch';

    if (!move.invincibleWindow && move.invincibleFrames) {
      f.invulnFrames = Math.max(f.invulnFrames, move.invincibleFrames);
    }

    if (move.cosmoCost > 0) {
      f.cosmo = Math.max(0, f.cosmo - move.cosmoCost);
    }
    if (move.cosmoGainOnUse > 0) {
      this.awardCosmo(f, move.cosmoGainOnUse);
    }

    const cosmoTheme = this.getCosmoThemeForFighter(f);
    if (isAwakening) {
      this.superFreezeFrames = AWAKENING_FREEZE_TOTAL;
      this.superFreezeTotal = AWAKENING_FREEZE_TOTAL;
      this.superFreezeOwner = f.playerIndex;
      this.superFreezeTitle = move.name;
      this.superFreezeColor = '#fbbf24';
      this.superFreezeIsAwakening = true;
      this.superAuraFade = 1;
      this.superAuraOwner = f.playerIndex;
      this.superAuraColor = '#fbbf24';
      this.superAuraIsAwakening = true;
      this.superComboHits = 0;
      this.cameraZoom = move.cameraZoom ?? 1.32;
      f.superFlashFrames = 40;
      this.triggerShake(8.8, f.facing, -0.25);
      this.spawnGoldenAwakeningBurst(f, 20);
      this.spawnHitSpark(
        f.x,
        GROUND_Y + f.y - 165,
        'super',
        '#fde047',
        1.9,
        f.facing,
        -0.2
      );
      soundEngine.playAwakeningActivate();
    } else if (move.category === 'super') {
      this.superFreezeFrames = SUPER_FREEZE_TOTAL;
      this.superFreezeTotal = SUPER_FREEZE_TOTAL;
      this.superFreezeOwner = f.playerIndex;
      this.superFreezeTitle = move.name;
      this.superFreezeColor = move.cutInColor ?? cosmoTheme.cosmoGlow;
      this.superFreezeIsAwakening = false;
      this.superAuraFade = 1;
      this.superAuraOwner = f.playerIndex;
      this.superAuraColor = this.superFreezeColor;
      this.superAuraIsAwakening = false;
      this.superComboHits = 0;
      this.cameraZoom = move.cameraZoom ?? 1.35;
      f.superFlashFrames = 32;
      this.triggerShake(6.5, f.facing, -0.18);
      this.spawnCosmoAura(f, 14);
      this.spawnHitSpark(
        f.x,
        GROUND_Y + f.y - 165,
        'super',
        this.superFreezeColor,
        1.65,
        f.facing,
        -0.15
      );
      soundEngine.playSuperActivate();
    } else if (move.category === 'special') {
      soundEngine.playSpecial(move.vfxStyle);
      this.addCallout(
        f.x,
        GROUND_Y + f.y - 308,
        move.name,
        undefined,
        cosmoTheme.cosmoGlow
      );
    } else {
      soundEngine.playSwing(move.buttons[0] === 'HP' || move.buttons[0] === 'HK');
    }

    // Queue projectile barrage if defined
    if (move.projectile) {
      this.pendingProjectiles.push({
        ownerIndex: f.playerIndex,
        move,
        remaining: move.projectile.count,
        cooldown: move.startup,
        index: 0,
      });
    }
  }

  private processPendingProjectiles(): void {
    for (let i = this.pendingProjectiles.length - 1; i >= 0; i--) {
      const p = this.pendingProjectiles[i];
      const owner = this.fighters[p.ownerIndex];
      // Cancel pending shots if owner got hit
      if (owner.state === 'hitstun' || owner.state === 'knockdown' || owner.state === 'ko') {
        this.pendingProjectiles.splice(i, 1);
        continue;
      }
      p.cooldown--;
      if (p.cooldown <= 0) {
        const spec = p.move.projectile!;
        const spreadOffset =
          ((p.index % 3) - 1) * spec.spreadY + (Math.random() - 0.5) * 14;
        const proj: Projectile = {
          id: this.nextEntityId++,
          ownerIndex: p.ownerIndex,
          x: owner.x + owner.facing * 98,
          y: GROUND_Y + owner.y - 196 + spreadOffset,
          vx: owner.facing * (spec.speedX + (p.index % 2) * 1.1),
          vy: (Math.random() - 0.5) * 0.65,
          radius: spec.radius * 1.2,
          damage: spec.damage,
          chipDamage: spec.chipDamage,
          hitstun: p.move.hitstun,
          blockstun: p.move.blockstun,
          pushback: p.move.pushback,
          knockdown: p.move.category === 'super' && p.remaining === 1,
          freezeFrames: spec.freezeFrames ?? p.move.freezeFrames,
          lifeFrames: spec.lifeFrames,
          maxLife: spec.lifeFrames,
          style: spec.style,
          colorCore: this.getCosmoThemeForFighter(owner).cosmoCore,
          colorGlow: this.getCosmoThemeForFighter(owner).cosmoGlow,
          hitsRemaining: p.move.category === 'super' ? 2 : 1,
          hitCooldown: 0,
        };
        this.projectiles.push(proj);
        if (p.index % 2 === 0) {
          soundEngine.playSwing(false);
        }
        p.remaining--;
        p.index++;
        p.cooldown = spec.intervalFrames;
        if (p.remaining <= 0) {
          this.pendingProjectiles.splice(i, 1);
        }
      }
    }
  }

  private updateProjectiles(): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx;
      pr.y += pr.vy;
      pr.lifeFrames--;
      if (pr.hitCooldown > 0) pr.hitCooldown--;

      // Trail particles (pooled) — matched to signature projectile archetype
      if (this.globalFrame % 2 === 0) {
        this.pushPooledParticle(
          pr.x - pr.vx * 0.4,
          pr.y + (Math.random() - 0.5) * 10,
          -pr.vx * 0.12,
          (Math.random() - 0.5) * 1.2,
          pr.radius * 0.32,
          0.85,
          14,
          pr.colorGlow,
          getTrailParticleShapeForProjectile(pr.style),
          pr.ownerIndex
        );
      }

      if (
        pr.lifeFrames <= 0 ||
        pr.x < -120 ||
        pr.x > STAGE_WIDTH + 120 ||
        pr.hitsRemaining <= 0
      ) {
        this.projectiles.splice(i, 1);
      }
    }

    // Projectile vs Projectile clash
    for (let i = 0; i < this.projectiles.length; i++) {
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const a = this.projectiles[i];
        const b = this.projectiles[j];
        if (a.ownerIndex === b.ownerIndex) continue;
        if (a.hitsRemaining <= 0 || b.hitsRemaining <= 0) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < a.radius + b.radius) {
          a.hitsRemaining--;
          b.hitsRemaining--;
          this.spawnHitSpark(
            (a.x + b.x) * 0.5,
            (a.y + b.y) * 0.5,
            'block',
            '#fde047',
            1.1
          );
          soundEngine.playBlock();
        }
      }
    }
  }

  private getHurtbox(f: FighterRuntime): BoxRect {
    if (f.y < 0) return f.config.stats.hurtboxAir;
    if (f.isCrouching || f.state === 'crouch') return f.config.stats.hurtboxCrouch;
    return f.config.stats.hurtboxStand;
  }

  private resolveCombatHits(): void {
    // 1. Melee attacks
    for (let attackerIdx = 0; attackerIdx < 2; attackerIdx++) {
      const attacker = this.fighters[attackerIdx as 0 | 1];
      const defender = this.fighters[(attackerIdx === 0 ? 1 : 0) as 0 | 1];
      const move = attacker.activeMove;
      if (!move || attacker.state !== 'attack') continue;
      if (move.isParry) continue; // Parry only triggers defensively

      const inActive =
        attacker.moveFrame >= move.startup &&
        attacker.moveFrame < move.startup + move.active;
      if (!inActive) continue;

      const maxHits = move.totalHits ?? (move.multiHitInterval ? 99 : 1);
      if (attacker.moveHitCount >= maxHits) continue;

      // Multi-hit support for specials / supers
      if (move.multiHitInterval) {
        if (attacker.moveFrame - attacker.lastMultiHitTick < move.multiHitInterval) {
          continue;
        }
      } else if (attacker.moveHitIds.has(defender.playerIndex)) {
        continue;
      }

      if (
        this.isMoveInvincible(defender) ||
        defender.state === 'knockdown' ||
        defender.state === 'ko'
      ) {
        continue;
      }

      let hitWorld = toWorldBox(attacker, move.hitbox);
      const hurtWorld = toWorldBox(defender, this.getHurtbox(defender));

      // Tracking strike (e.g., Shun Thunder Wave): hunts opponent anywhere within range
      if (move.trackingStrike) {
        const reachWorld = (move.range ?? 300) * FIGHTER_SCALE;
        const dist = Math.abs(defender.x - attacker.x);
        if (dist <= reachWorld) {
          hitWorld = {
            left: defender.x - 68,
            right: defender.x + 68,
            top: hurtWorld.top - 36,
            bottom: hurtWorld.bottom + 18,
          };
        }
      }

      if (boxesOverlap(hitWorld, hurtWorld)) {
        attacker.moveHitIds.add(defender.playerIndex);
        attacker.moveHitCount++;
        attacker.lastMultiHitTick = attacker.moveFrame;

        const sparkX =
          (Math.max(hitWorld.left, hurtWorld.left) +
            Math.min(hitWorld.right, hurtWorld.right)) *
          0.5;
        const sparkY =
          (Math.max(hitWorld.top, hurtWorld.top) +
            Math.min(hitWorld.bottom, hurtWorld.bottom)) *
          0.5;

        this.applyStrikeToDefender(attacker, defender, move, sparkX, sparkY);
      }
    }

    // 2. Projectiles vs Defenders
    for (const pr of this.projectiles) {
      if (pr.hitsRemaining <= 0 || pr.hitCooldown > 0) continue;
      const attacker = this.fighters[pr.ownerIndex];
      const defender = this.fighters[pr.ownerIndex === 0 ? 1 : 0];
      if (
        this.isMoveInvincible(defender) ||
        defender.state === 'knockdown' ||
        defender.state === 'ko'
      ) {
        continue;
      }

      const hurt = toWorldBox(defender, this.getHurtbox(defender));
      const projBox: WorldBox = {
        left: pr.x - pr.radius,
        right: pr.x + pr.radius,
        top: pr.y - pr.radius,
        bottom: pr.y + pr.radius,
      };

      if (boxesOverlap(projBox, hurt)) {
        // Check Rolling Defense Projectile Reflection!
        if (
          defender.state === 'attack' &&
          defender.activeMove?.reflectsProjectiles &&
          defender.moveFrame >= defender.activeMove.startup &&
          defender.moveFrame <
            defender.activeMove.startup + defender.activeMove.active
        ) {
          const reflectTheme = this.getCosmoThemeForFighter(defender);
          pr.ownerIndex = defender.playerIndex;
          pr.vx = -pr.vx * 1.15;
          pr.vy = -pr.vy;
          pr.lifeFrames = Math.max(pr.lifeFrames, 68);
          pr.hitCooldown = 4;
          pr.colorCore = reflectTheme.cosmoCore;
          pr.colorGlow = reflectTheme.cosmoGlow;
          this.awardCosmo(defender, 12);
          this.triggerHitStop(7, attacker.playerIndex, defender.playerIndex);
          this.triggerShake(7.5, defender.facing, -0.2);
          defender.flashFrames = 10;
          defender.flashColor = '#fde047';
          this.spawnHitSpark(pr.x, pr.y, 'parry', '#fde047', 1.4, defender.facing, 0);
          soundEngine.playParry();
          this.addCallout(
            defender.x,
            GROUND_Y + defender.y - 308,
            'PARRY!',
            'ROLLING DEFENSE REFLECT',
            '#fde047'
          );
          continue;
        }

        pr.hitsRemaining--;
        pr.hitCooldown = 5;

        // Check Dragon Shield Parry!
        if (this.tryParry(defender, attacker, pr.x, pr.y)) {
          continue;
        }

        const blocked = this.canBlock(defender, 'mid');
        if (blocked) {
          defender.hp = Math.max(0, defender.hp - pr.chipDamage);
          this.awardCosmo(defender, 4);
          this.awardCosmo(attacker, 2);
          defender.state = 'blockstun';
          defender.stateFrame = 0;
          defender.stunFrames = pr.blockstun;
          defender.vx = -defender.facing * (pr.pushback * 0.28);
          defender.activeMove = null;
          this.triggerHitStop(3, attacker.playerIndex, defender.playerIndex);
          this.triggerShake(2.4, attacker.facing, 0.1);
          this.spawnHitSpark(pr.x, pr.y, 'block', '#93c5fd', 1.0, attacker.facing, 0);
          soundEngine.playBlock();
        } else {
          const isSuperProj = isSuperProjectileStyle(pr.style);
          this.registerHitOnDefender(
            attacker,
            defender,
            pr.damage,
            pr.hitstun,
            pr.pushback,
            pr.knockdown,
            pr.knockdown ? -9.5 : 0,
            pr.knockdown ? 5 : 0,
            isSuperProj ? 3 : 3,
            pr.x,
            pr.y,
            isSuperProj ? 'super' : 'hit',
            pr.colorGlow,
            pr.freezeFrames,
            true
          );
        }
      }
    }
  }

  private tryParry(
    defender: FighterRuntime,
    attacker: FighterRuntime,
    sparkX: number,
    sparkY: number
  ): boolean {
    if (defender.state === 'attack' && defender.activeMove?.isParry) {
      const m = defender.activeMove;
      const [winStart, winEnd] = m.counterWindow ?? [
        m.startup,
        m.startup + m.active,
      ];
      if (defender.moveFrame >= winStart && defender.moveFrame <= winEnd) {
        const counterDmg = m.parryCounterDamage ?? 100;
        const parryTheme = this.getCosmoThemeForFighter(defender);
        defender.state = 'parry_success';
        defender.stateFrame = 0;
        defender.stunFrames = 14;
        defender.invulnFrames = 18;
        this.awardCosmo(defender, m.cosmoGainOnHit || 24);
        defender.flashFrames = 12;
        defender.flashColor = '#fde047';

        this.triggerHitStop(9, attacker.playerIndex, defender.playerIndex);
        this.triggerShake(11.5, defender.facing, -0.35);
        this.spawnHitSpark(sparkX, sparkY, 'parry', '#fde047', 1.65, defender.facing, -0.2);
        soundEngine.playParry();
        const isShun = defender.config.id === 'shun';
        this.addCallout(
          defender.x,
          GROUND_Y + defender.y - 308,
          'PARRY!',
          isShun ? 'ROLLING DEFENSE' : 'DRAGON SHIELD',
          '#fde047'
        );

        // If attacker is within counter shockwave/chain range, blast them!
        const counterReach = isShun ? 360 : 280;
        const dist = Math.abs(attacker.x - defender.x);
        if (dist < counterReach && !this.isMoveInvincible(attacker)) {
          this.registerHitOnDefender(
            defender,
            attacker,
            counterDmg,
            24,
            44,
            m.knockdown,
            -8.5,
            6.8,
            8,
            attacker.x,
            GROUND_Y + attacker.y - 175,
            'heavy',
            parryTheme.cosmoGlow
          );
        }
        return true;
      }
    }
    return false;
  }

  private canBlock(defender: FighterRuntime, hitType: MoveDefinition['hitType']): boolean {
    if (defender.y < 0 || defender.freezeFrames > 0) return false; // No air block or frozen block
    if (defender.state === 'attack' || defender.state === 'hitstun' || defender.state === 'knockdown') {
      return false;
    }
    const buf = this.inputBuffers[defender.playerIndex];
    const latest = buf.getLatest();
    if (!latest) return false;
    const holdingBack = latest.rawX * defender.facing < 0;
    if (!holdingBack && defender.state !== 'blockstun') return false;

    const crouching = defender.isCrouching || latest.rawY === 1;
    if (hitType === 'low') return crouching;
    if (hitType === 'overhead') return !crouching;
    return true; // high / mid blocked either way
  }

  private applyStrikeToDefender(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    move: MoveDefinition,
    sparkX: number,
    sparkY: number
  ): void {
    // Check Dragon Shield / Crystal Wall Parry first!
    if (!move.isCommandGrab && this.tryParry(defender, attacker, sparkX, sparkY)) {
      return;
    }

    // Command Grab: unblockable against grounded targets
    if (move.isCommandGrab && defender.y < -25) {
      return;
    }

    // Hyper Armor check: absorb strike cleanly without hitstun
    if (
      !move.isCommandGrab &&
      defender.state === 'attack' &&
      defender.activeMove?.armorFrames
    ) {
      const [armStart, armEnd] = defender.activeMove.armorFrames;
      if (defender.moveFrame >= armStart && defender.moveFrame <= armEnd) {
        const armorDmg = Math.max(1, Math.round(move.damage * 0.4));
        defender.hp = Math.max(this.mode === 'practice' ? 1 : 0, defender.hp - armorDmg);
        defender.flashFrames = 6;
        defender.flashColor = '#fbbf24';
        this.triggerHitStop(3, attacker.playerIndex, defender.playerIndex);
        this.spawnHitSpark(sparkX, sparkY, 'parry', '#fbbf24', 1.15);
        soundEngine.playBlock();
        this.addCallout(
          defender.x,
          GROUND_Y + defender.y - 295,
          'HYPER ARMOR!',
          undefined,
          '#fbbf24'
        );
        return;
      }
    }

    const blocked = !move.isCommandGrab && this.canBlock(defender, move.hitType);
    if (blocked && move.breaksGuard) {
      // Guard Crush!
      const crushDmg = Math.max(1, Math.round(move.damage * 0.65));
      this.addCallout(
        defender.x,
        GROUND_Y + defender.y - 306,
        'GUARD BREAK!',
        undefined,
        '#f43f5e'
      );
      this.registerHitOnDefender(
        attacker,
        defender,
        crushDmg,
        Math.max(26, move.hitstun + 8),
        move.pushback * 1.15,
        false,
        0,
        0,
        10,
        sparkX,
        sparkY,
        'heavy',
        '#f43f5e',
        move.freezeFrames,
        false,
        move.poisonFrames,
        move.slowFrames
      );
      return;
    }

    if (blocked) {
      defender.hp = Math.max(
        this.mode === 'practice' ? 1 : 0,
        defender.hp - move.chipDamage
      );
      this.awardCosmo(defender, 5);
      this.awardCosmo(attacker, 3);
      defender.state = 'blockstun';
      defender.stateFrame = 0;
      defender.stunFrames = move.blockstun;
      defender.vx = -defender.facing * (move.pushback * 0.3);
      defender.activeMove = null;
      const isHeavyBlock =
        move.category === 'super' ||
        move.category === 'special' ||
        move.buttons[0] === 'HP' ||
        move.buttons[0] === 'HK';
      this.triggerHitStop(
        isHeavyBlock ? 4 : 2,
        attacker.playerIndex,
        defender.playerIndex
      );
      this.triggerShake(isHeavyBlock ? 3.8 : 2.0, attacker.facing, 0.1);
      this.spawnHitSpark(sparkX, sparkY, 'block', '#93c5fd', 1.0, attacker.facing, 0);
      soundEngine.playBlock();
      return;
    }

    if (move.isCommandGrab) {
      this.addCallout(
        defender.x,
        GROUND_Y + defender.y - 306,
        'GRAB!',
        move.name.toUpperCase(),
        '#fb923c'
      );
    }

    const isHeavy =
      move.category === 'super' ||
      move.category === 'special' ||
      move.buttons[0] === 'HP' ||
      move.buttons[0] === 'HK';

    this.awardCosmo(attacker, move.cosmoGainOnHit);

    const isFinalMultiHit =
      !move.totalHits || attacker.moveHitCount >= move.totalHits;
    const shouldKnockdown = (move.knockdown && isFinalMultiHit) || Boolean(move.isCommandGrab);
    const isMultiHitOrSuper =
      (move.totalHits ?? 1) > 1 || move.category === 'super';
    const impactHitstop =
      move.category === 'super'
        ? isMultiHitOrSuper
          ? 7
          : 9
        : move.category === 'special'
        ? move.multiHitInterval
          ? 5
          : 8
        : isHeavy
        ? 6
        : 3;

    this.registerHitOnDefender(
      attacker,
      defender,
      move.damage,
      move.hitstun,
      move.pushback,
      shouldKnockdown,
      shouldKnockdown ? move.launchY : 0,
      shouldKnockdown ? move.launchX : 0,
      impactHitstop,
      sparkX,
      sparkY,
      move.category === 'super' ? 'super' : isHeavy ? 'heavy' : 'hit',
      this.getCosmoThemeForFighter(attacker).cosmoGlow,
      move.freezeFrames,
      isMultiHitOrSuper,
      move.poisonFrames,
      move.slowFrames
    );
  }

  private registerHitOnDefender(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    baseDamage: number,
    hitstun: number,
    pushback: number,
    knockdown: boolean,
    launchY: number,
    launchX: number,
    hitstop: number,
    sparkX: number,
    sparkY: number,
    sparkType: HitSpark['type'],
    sparkColor: string,
    freezeFrames = 0,
    isBarrageOrMultiHit = false,
    poisonFrames = 0,
    slowFrames = 0
  ): void {
    // Combo tracking & classic Street Fighter combo scaling
    const wasDefenderAttacking = defender.state === 'attack';
    const wasInCombo =
      defender.state === 'hitstun' ||
      (defender.state === 'knockdown' && defender.y < 0);

    if (wasInCombo) {
      attacker.comboCount++;
    } else {
      attacker.comboCount = 1;
    }
    attacker.comboDisplayTimer = 140;
    if (this.mode === 'practice') {
      this.practiceRegenCooldown = 78;
    }

    // Gentle scaling for multi-hit specials/supers + Difficulty multiplier when AI attacks
    const scaleStep = isBarrageOrMultiHit ? 0.015 : 0.08;
    const minScale = isBarrageOrMultiHit ? 0.85 : 0.45;
    const scale = Math.max(minScale, 1 - (attacker.comboCount - 1) * scaleStep);
    const counterBonus = wasDefenderAttacking && !isBarrageOrMultiHit ? 1.15 : 1;
    const diffMultiplier =
      this.mode === '1p_ai' && attacker.playerIndex === 1
        ? this.aiDifficulty === 'easy'
          ? 0.78
          : this.aiDifficulty === 'hard'
          ? 1.08
          : 1.0
        : 1.0;
    const finalDmg = Math.max(
      1,
      Math.round(baseDamage * scale * counterBonus * diffMultiplier)
    );

    defender.hp = Math.max(
      this.mode === 'practice' ? 1 : 0,
      defender.hp - finalDmg
    );
    this.awardCosmo(defender, 7);
    defender.activeMove = null;
    defender.moveFrame = 0;
    defender.isBlocking = false;
    const isCounter = wasDefenderAttacking && !isBarrageOrMultiHit;
    defender.flashFrames = isCounter ? 10 : freezeFrames > 0 ? 10 : 7;
    defender.flashColor = isCounter
      ? '#fde047'
      : freezeFrames > 0
      ? '#a5f3fc'
      : '#ffffff';

    if (poisonFrames > 0) {
      const wasPoisoned = (defender.poisonFrames ?? 0) > 0;
      defender.poisonFrames = Math.max(defender.poisonFrames ?? 0, poisonFrames);
      if (!wasPoisoned) {
        this.addCallout(
          defender.x,
          GROUND_Y + defender.y - 280,
          'POISONED!',
          undefined,
          '#c084fc'
        );
      }
    }
    if (slowFrames > 0) {
      const wasSlowed = (defender.slowFrames ?? 0) > 0;
      defender.slowFrames = Math.max(defender.slowFrames ?? 0, slowFrames);
      if (!wasSlowed) {
        this.addCallout(
          defender.x,
          GROUND_Y + defender.y - 265,
          'SLOWED!',
          undefined,
          '#60a5fa'
        );
      }
    }

    if (isCounter) {
      this.addCallout(
        defender.x,
        GROUND_Y + defender.y - 310,
        'COUNTER!',
        undefined,
        '#fde047'
      );
    }

    if (freezeFrames > 0 && !knockdown && defender.hp > 0) {
      const wasFrozen = defender.freezeFrames > 0;
      defender.freezeFrames = Math.max(defender.freezeFrames, freezeFrames);
      defender.state = 'hitstun';
      defender.stateFrame = 0;
      defender.stunFrames = Math.max(hitstun, freezeFrames);
      defender.vx = -defender.facing * (pushback * 0.18);
      if (!wasFrozen) {
        this.addCallout(
          defender.x,
          GROUND_Y + defender.y - 295,
          'FROZEN!',
          undefined,
          '#67e8f9'
        );
      }
    } else if (knockdown || (defender.hp <= 0 && this.mode !== 'practice') || defender.y < 0) {
      defender.freezeFrames = 0;
      defender.state = 'knockdown';
      defender.stateFrame = 0;
      defender.vy = launchY !== 0 ? launchY : -7.5;
      defender.vx = -defender.facing * (launchX !== 0 ? launchX : 5.2);
      if (defender.y === 0) defender.y = -2;
      defender.stunFrames = 26;
    } else {
      defender.state = 'hitstun';
      defender.stateFrame = 0;
      defender.stunFrames = hitstun;
      defender.vx = -defender.facing * (pushback * 0.34);
    }

    // Corner pushback: if defender is pinned to wall, push attacker back slightly
    if (
      defender.x <= STAGE_MARGIN + 20 ||
      defender.x >= STAGE_WIDTH - STAGE_MARGIN - 20
    ) {
      attacker.vx = -attacker.facing * (pushback * 0.16);
    }

    const isSuperImpact =
      sparkType === 'super' || attacker.activeMove?.category === 'super';
    if (isSuperImpact) {
      this.superComboHits = Math.min(12, this.superComboHits + 1);
    }
    const escalationBoost = isSuperImpact ? this.superComboHits * 0.06 : 0;
    const totalHitstop = isCounter ? hitstop + 2 : hitstop;
    this.triggerHitStop(totalHitstop, attacker.playerIndex, defender.playerIndex);
    const shake =
      sparkType === 'super'
        ? 11.8 + Math.min(4.2, this.superComboHits * 0.45)
        : knockdown
        ? 10.5
        : sparkType === 'heavy'
        ? 7.0
        : 3.2;
    const shakeBiasY = launchY < -5 ? -0.7 : 0.2;
    this.triggerShake(shake, attacker.facing, shakeBiasY);
    this.lastHitWasSuper = isSuperImpact;
    this.lastHitImpactX = sparkX;
    this.lastHitImpactY = sparkY;
    this.lastHitAccentColor = sparkColor;

    this.spawnHitSpark(
      sparkX,
      sparkY,
      isCounter ? 'parry' : sparkType,
      isCounter ? '#fde047' : sparkColor,
      sparkType === 'super'
        ? 1.52 + escalationBoost
        : sparkType === 'heavy'
        ? 1.25
        : 0.92,
      attacker.facing,
      shakeBiasY
    );
    if (isSuperImpact && this.superComboHits % 2 === 0) {
      this.pushPooledParticle(
        sparkX,
        sparkY,
        attacker.facing * (3.2 + Math.random() * 3.8),
        (Math.random() - 0.5) * 5.2,
        5.5 + Math.random() * 3.5,
        0.95,
        16,
        sparkColor,
        'star',
        attacker.playerIndex
      );
    }
    if (isCounter) {
      soundEngine.playCounterHit();
    } else {
      soundEngine.playHit(sparkType === 'heavy' || sparkType === 'super');
    }
  }

  private resolveFighterPushback(): void {
    const [f1, f2] = this.fighters;
    const minDist =
      (f1.config.stats.pushWidth + f2.config.stats.pushWidth) *
      0.5 *
      FIGHTER_SCALE;
    const dx = f2.x - f1.x;
    const absDx = Math.abs(dx);
    const bothNearGround = Math.abs(f1.y - f2.y) < 155;

    if (bothNearGround && absDx < minDist) {
      const overlap = (minDist - absDx) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      f1.x -= dir * overlap;
      f2.x += dir * overlap;

      // If one fighter hits the arena wall, push the remaining overlap off the other fighter
      if (f1.x < STAGE_MARGIN) {
        const extra = STAGE_MARGIN - f1.x;
        f1.x = STAGE_MARGIN;
        f2.x += extra;
      } else if (f1.x > STAGE_WIDTH - STAGE_MARGIN) {
        const extra = f1.x - (STAGE_WIDTH - STAGE_MARGIN);
        f1.x = STAGE_WIDTH - STAGE_MARGIN;
        f2.x -= extra;
      }
      if (f2.x < STAGE_MARGIN) {
        const extra = STAGE_MARGIN - f2.x;
        f2.x = STAGE_MARGIN;
        f1.x += extra;
      } else if (f2.x > STAGE_WIDTH - STAGE_MARGIN) {
        const extra = f2.x - (STAGE_WIDTH - STAGE_MARGIN);
        f2.x = STAGE_WIDTH - STAGE_MARGIN;
        f1.x -= extra;
      }
    }

    // Keep within max separation without pulling a stationary opponent
    const sep = Math.abs(f2.x - f1.x);
    if (sep > MAX_FIGHTER_SEPARATION) {
      const excess = sep - MAX_FIGHTER_SEPARATION;
      const f1OnLeft = f1.x < f2.x;
      const f1MovingOut = f1OnLeft ? f1.vx < -0.01 : f1.vx > 0.01;
      const f2MovingOut = f1OnLeft ? f2.vx > 0.01 : f2.vx < -0.01;

      if (f1MovingOut && !f2MovingOut) {
        f1.x += f1OnLeft ? excess : -excess;
      } else if (f2MovingOut && !f1MovingOut) {
        f2.x += f1OnLeft ? -excess : excess;
      } else {
        const half = excess * 0.5;
        f1.x += f1OnLeft ? half : -half;
        f2.x += f1OnLeft ? -half : half;
      }
    }

    this.clampFighterToArena(f1);
    this.clampFighterToArena(f2);
  }

  private clampFighterToArena(f: FighterRuntime): void {
    if (f.x < STAGE_MARGIN) f.x = STAGE_MARGIN;
    if (f.x > STAGE_WIDTH - STAGE_MARGIN) f.x = STAGE_WIDTH - STAGE_MARGIN;
  }

  private updateAutoFacing(): void {
    const [f1, f2] = this.fighters;
    const canTurn = (f: FighterRuntime) =>
      f.y === 0 &&
      (f.state === 'idle' ||
        f.state === 'walk_f' ||
        f.state === 'walk_b' ||
        f.state === 'crouch');

    if (Math.abs(f2.x - f1.x) > 8) {
      if (canTurn(f1)) f1.facing = f2.x >= f1.x ? 1 : -1;
      if (canTurn(f2)) f2.facing = f1.x >= f2.x ? 1 : -1;
    }
  }

  private updateCamera(): void {
    const midX = (this.fighters[0].x + this.fighters[1].x) * 0.5;
    const targetCam = Math.max(
      0,
      Math.min(STAGE_WIDTH - CANVAS_WIDTH, midX - CANVAS_WIDTH * 0.5)
    );
    this.cameraX += (targetCam - this.cameraX) * 0.16;
  }

  private triggerHitStop(
    frames: number,
    attackerIdx: 0 | 1,
    defenderIdx: 0 | 1
  ): void {
    if (frames >= this.hitStopFrames) {
      this.hitStopFrames = frames;
      this.hitStopAttackerIndex = attackerIdx;
      this.hitStopDefenderIndex = defenderIdx;
    }
  }

  private triggerShake(intensity: number, dirX: number, dirY: number): void {
    if (intensity >= this.shakeIntensity) {
      this.shakeIntensity = intensity;
      this.shakeDirX = dirX;
      this.shakeDirY = dirY;
    }
  }

  private triggerKO(): void {
    this.phase = 'ko_slowmo';
    this.phaseFrame = 0;
    this.koSlowmoAcc = 0;
    const [p1, p2] = this.fighters;
    const bothDown = p1.hp <= 0 && p2.hp <= 0;
    const winner = p1.hp > p2.hp ? p1 : p2;
    const loser = p1.hp <= 0 ? p1 : p2;
    const isSuperFinish =
      !bothDown &&
      (this.lastHitWasSuper ||
        winner.activeMove?.category === 'super' ||
        winner.superFlashFrames > 0);
    const isPerfect = !bothDown && winner.hp >= winner.config.stats.maxHp;

    this.koFinishType = bothDown
      ? 'double'
      : isSuperFinish
      ? 'super'
      : isPerfect
      ? 'perfect'
      : 'normal';
    this.koImpactX = this.lastHitImpactX || loser.x;
    this.koImpactY = this.lastHitImpactY || GROUND_Y + loser.y - 140;
    this.koAccentColor = isSuperFinish
      ? this.getCosmoThemeForFighter(winner).cosmoGlow
      : this.lastHitAccentColor || '#f59e0b';

    this.triggerHitStop(12, 0, 1);
    this.triggerShake(15, 1, -0.5);
    this.spawnHitSpark(
      this.koImpactX,
      this.koImpactY,
      'super',
      this.koAccentColor,
      isSuperFinish ? 2.15 : 1.7,
      winner.facing,
      -0.3
    );
    this.spawnCosmoAura(loser, isSuperFinish ? 14 : 9);
    soundEngine.playKOImpact(isSuperFinish);
    for (const f of this.fighters) {
      if (f.hp <= 0) {
        f.state = 'knockdown';
        f.vy = -9.5;
        f.vx = -f.facing * 6;
        if (f.y === 0) f.y = -2;
      }
    }
  }

  private triggerTimeOver(): void {
    this.concludeRound();
  }

  private concludeRound(): void {
    const [p1, p2] = this.fighters;
    this.phase = 'round_over';
    this.phaseFrame = 0;
    this.isPerfectRound = false;

    const p1Ratio = p1.hp / p1.config.stats.maxHp;
    const p2Ratio = p2.hp / p2.config.stats.maxHp;

    if (Math.abs(p1Ratio - p2Ratio) < 0.0001) {
      this.winnerIndex = 'draw';
      if (p1.roundsWon < 1) p1.roundsWon++;
      if (p2.roundsWon < 1) p2.roundsWon++;
    } else if (p1Ratio > p2Ratio) {
      p1.roundsWon++;
      p1.state = 'victory';
      p2.state = 'ko';
      this.winnerIndex = 0;
      this.isPerfectRound = p1.hp >= p1.config.stats.maxHp;
    } else {
      p2.roundsWon++;
      p2.state = 'victory';
      p1.state = 'ko';
      this.winnerIndex = 1;
      this.isPerfectRound = p2.hp >= p2.config.stats.maxHp;
    }
  }

  private spawnHitSpark(
    x: number,
    y: number,
    type: HitSpark['type'],
    color: string,
    scale: number,
    dirX = 1,
    dirY = 0
  ): void {
    this.hitSparks.push({
      id: this.nextEntityId++,
      x,
      y,
      frame: 0,
      maxFrames: type === 'super' ? 18 : type === 'parry' ? 16 : 12,
      type,
      color,
      angle: Math.random() * Math.PI * 2,
      scale,
      dirX,
      dirY,
    });
  }

  private pushPooledParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    alpha: number,
    maxLife: number,
    color: string,
    shape: CosmoParticle['shape'],
    ownerIndex?: 0 | 1
  ): void {
    // Mobile 60 FPS safeguard: cap particles per fighter and recycle pooled objects
    if (ownerIndex !== undefined) {
      let ownerCount = 0;
      let oldestIdx = -1;
      for (let i = 0; i < this.particles.length; i++) {
        if (this.particles[i].ownerIndex === ownerIndex) {
          ownerCount++;
          if (oldestIdx === -1) oldestIdx = i;
        }
      }
      if (ownerCount >= MAX_PARTICLES_PER_FIGHTER && oldestIdx !== -1) {
        const recycled = this.particles[oldestIdx];
        recycled.x = x;
        recycled.y = y;
        recycled.vx = vx;
        recycled.vy = vy;
        recycled.size = size;
        recycled.alpha = alpha;
        recycled.life = 0;
        recycled.maxLife = maxLife;
        recycled.color = color;
        recycled.shape = shape;
        recycled.ownerIndex = ownerIndex;
        return;
      }
    }

    if (this.particles.length >= MAX_TOTAL_PARTICLES) {
      const oldest = this.particles.shift();
      if (oldest) {
        oldest.x = x;
        oldest.y = y;
        oldest.vx = vx;
        oldest.vy = vy;
        oldest.size = size;
        oldest.alpha = alpha;
        oldest.life = 0;
        oldest.maxLife = maxLife;
        oldest.color = color;
        oldest.shape = shape;
        oldest.ownerIndex = ownerIndex;
        this.particles.push(oldest);
        return;
      }
    }

    const p = this.particlePool.pop() ?? {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      alpha: 1,
      life: 0,
      maxLife: 24,
      color,
      shape,
      ownerIndex,
    };
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.alpha = alpha;
    p.life = 0;
    p.maxLife = maxLife;
    p.color = color;
    p.shape = shape;
    p.ownerIndex = ownerIndex;
    this.particles.push(p);
  }

  private spawnCosmoAura(f: FighterRuntime, count: number): void {
    const cosmoTheme = this.getCosmoThemeForFighter(f);
    for (let i = 0; i < count; i++) {
      this.pushPooledParticle(
        f.x + (Math.random() - 0.5) * 112,
        GROUND_Y + f.y - Math.random() * 255,
        (Math.random() - 0.5) * 1.8,
        -2.0 - Math.random() * 3.1,
        3.2 + Math.random() * 5.2,
        0.92,
        22 + Math.floor(Math.random() * 16),
        Math.random() > 0.35 ? cosmoTheme.cosmoGlow : cosmoTheme.cosmoCore,
        cosmoTheme.particleShape,
        f.playerIndex
      );
    }
  }

  private spawnGoldenAwakeningBurst(f: FighterRuntime, count: number): void {
    const palette = ['#fef08a', '#fbbf24', '#f59e0b', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.4 + Math.random() * 5.8;
      this.pushPooledParticle(
        f.x + (Math.random() - 0.5) * 90,
        GROUND_Y + f.y - 60 - Math.random() * 190,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 1.8,
        4.2 + Math.random() * 5.8,
        0.98,
        20 + Math.floor(Math.random() * 16),
        palette[i % palette.length],
        i % 2 === 0 ? 'star' : 'orb',
        f.playerIndex
      );
    }
  }

  private addCallout(
    x: number,
    y: number,
    text: string,
    subtext: string | undefined,
    color: string
  ): void {
    this.callouts.push({
      id: this.nextEntityId++,
      x,
      y,
      text,
      subtext,
      color,
      frame: 0,
      maxFrames: 46,
    });
  }

  private updateSparksAndCallouts(): void {
    for (let i = this.hitSparks.length - 1; i >= 0; i--) {
      this.hitSparks[i].frame++;
      if (this.hitSparks[i].frame >= this.hitSparks[i].maxFrames) {
        this.hitSparks.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life++;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (p.life >= p.maxLife) {
        const lastIdx = this.particles.length - 1;
        if (i !== lastIdx) {
          this.particles[i] = this.particles[lastIdx];
        }
        const dead = this.particles.pop();
        if (dead && this.particlePool.length < MAX_TOTAL_PARTICLES * 2) {
          this.particlePool.push(dead);
        }
      }
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.frame++;
      c.y -= 0.55;
      if (c.frame >= c.maxFrames) {
        this.callouts.splice(i, 1);
      }
    }
  }

  private recordPracticeInputHistory(): void {
    const latest = this.inputBuffers[0].getLatest();
    if (!latest) return;
    const btns: AttackButton[] = (['LP', 'HP', 'LK', 'HK'] as AttackButton[]).filter(
      (b) => latest.pressed[b]
    );
    const dirChanged = latest.dir !== this.lastRecordedHistoryDir;
    this.lastRecordedHistoryDir = latest.dir;
    if (btns.length === 0 && (!dirChanged || latest.dir === 5)) {
      return;
    }
    this.practiceInputHistory.unshift({
      id: this.nextEntityId++,
      dir: latest.dir,
      buttons: btns,
    });
    if (this.practiceInputHistory.length > 14) {
      this.practiceInputHistory.length = 14;
    }
  }

  private computePracticeDummyInput(p1Raw: RawInputState): RawInputState {
    const dummy = this.fighters[1];
    const p1 = this.fighters[0];
    const out = emptyRawInput();

    if (this.practiceDummyMode === 'crouch') {
      out.down = true;
      return out;
    }

    if (this.practiceDummyMode === 'jump') {
      this.practiceJumpTicker++;
      if (dummy.y === 0 && this.practiceJumpTicker % 68 === 0) {
        out.up = true;
      }
      return out;
    }

    if (this.practiceDummyMode === 'guard') {
      if (dummy.facing === 1) out.left = true;
      else out.right = true;
      if (p1Raw.down || p1.isCrouching) {
        out.down = true;
      }
      return out;
    }

    if (this.practiceDummyMode === 'playback' && this.practiceRecordedInputs.length > 0) {
      const frameInput = this.practiceRecordedInputs[this.practicePlaybackIndex];
      this.practicePlaybackIndex =
        (this.practicePlaybackIndex + 1) % this.practiceRecordedInputs.length;
      return { ...frameInput };
    }

    return out;
  }

  /**
   * Tactical AI opponent for 1P vs AI mode across Easy / Normal / Hard.
   * Uses real input buffer / motion execution rules just like a human player.
   */
  private computeAIInput(): RawInputState {
    if (this.aiDifficulty === 'practice') {
      return emptyRawInput();
    }

    const ai = this.fighters[1];
    const p1 = this.fighters[0];
    const out = emptyRawInput();

    const dx = p1.x - ai.x;
    const dist = Math.abs(dx);
    const dirToP1 = dx >= 0 ? 1 : -1;
    const isEasy = this.aiDifficulty === 'easy';
    const isHard = this.aiDifficulty === 'hard';

    if (ai.aiCooldown > 0) ai.aiCooldown--;

    // 0. Hard AI special-cancels hit normals into Specials or Super!
    if (
      isHard &&
      ai.state === 'attack' &&
      ai.activeMove?.cancelable &&
      ai.moveHitIds.size > 0
    ) {
      if (ai.cosmo >= 100 && Math.random() < 0.45) {
        this.startMove(ai, ai.config.superMove);
        ai.aiCooldown = 36;
        return out;
      }
      const cancelSpec = ai.config.specials.find((s) => !s.isParry);
      if (cancelSpec && Math.random() < 0.65) {
        this.startMove(ai, cancelSpec);
        ai.aiCooldown = 26;
        return out;
      }
    }

    // 1. Defensive reaction to incoming projectile or close attack
    const incomingProj = this.projectiles.some(
      (pr) =>
        pr.ownerIndex === 0 &&
        Math.abs(pr.x - ai.x) < 230 &&
        Math.sign(pr.vx) === Math.sign(ai.x - pr.x)
    );

    const blockChance = isHard ? 0.86 : isEasy ? 0.24 : 0.56;
    const p1AttackingClose =
      p1.state === 'attack' && dist < 215 && Math.random() < blockChance;

    if ((incomingProj && Math.random() < (isEasy ? 0.35 : 0.92)) || p1AttackingClose) {
      const parryMove = ai.config.specials.find((s) => s.isParry);
      const parryRate = isHard ? 0.32 : isEasy ? 0.03 : 0.14;
      if (
        parryMove &&
        ai.aiCooldown === 0 &&
        Math.random() < parryRate &&
        ai.state !== 'attack'
      ) {
        this.startMove(ai, parryMove);
        ai.aiCooldown = isHard ? 28 : 38;
        return out;
      }

      // Hold back to guard
      if (ai.facing === 1) out.left = true;
      else out.right = true;
      if (p1.isCrouching) out.down = true;
      return out;
    }

    // 2. Anti-air when P1 jumps in close
    const antiAirChance = isHard ? 0.44 : isEasy ? 0.04 : 0.16;
    if (
      p1.y < -45 &&
      dist < 225 &&
      ai.aiCooldown === 0 &&
      ai.y === 0 &&
      ai.state !== 'attack' &&
      Math.random() < antiAirChance
    ) {
      const dpMove = ai.config.specials.find((s) => s.motion === 'DP');
      if (dpMove) {
        this.startMove(ai, dpMove);
        ai.aiCooldown = isHard ? 24 : 34;
        return out;
      }
    }

    // 3. Use 7th Sense Awakening or Super when Cosmo is 100% and in good range
    const superChance = isHard ? 0.26 : isEasy ? 0.04 : 0.11;
    if (
      ai.cosmo >= 100 &&
      dist < 480 &&
      ai.aiCooldown === 0 &&
      ai.y === 0 &&
      ai.state !== 'attack' &&
      Math.random() < superChance
    ) {
      if (!ai.awakeningUsedThisRound && !isEasy && Math.random() < 0.55) {
        this.triggerAwakening(1);
      } else {
        this.startMove(ai, ai.config.superMove);
      }
      ai.aiCooldown = isHard ? 38 : 52;
      return out;
    }

    // 4. Mid/Far spacing & specials
    if (dist > 300) {
      const projChance = isHard ? 0.09 : isEasy ? 0.018 : 0.042;
      if (
        ai.aiCooldown === 0 &&
        ai.y === 0 &&
        ai.state !== 'attack' &&
        Math.random() < projChance
      ) {
        const qcfMove = ai.config.specials.find((s) => s.motion === 'QCF');
        if (qcfMove) {
          this.startMove(ai, qcfMove);
          ai.aiCooldown = isHard ? 30 : isEasy ? 54 : 42;
          return out;
        }
      }
      if (dirToP1 > 0) out.right = true;
      else out.left = true;
      if (Math.random() < (isEasy ? 0.006 : 0.014)) out.up = true;
      return out;
    }

    // 5. Close range combat
    if (dist <= 172 && ai.aiCooldown === 0 && ai.state !== 'attack') {
      const roll = Math.random();
      if (roll < 0.26) {
        out.lp = true;
      } else if (roll < 0.48) {
        out.down = true;
        out.lk = true;
      } else if (roll < 0.66) {
        out.hp = true;
      } else if (roll < 0.8) {
        out.down = true;
        out.hk = true;
      } else if (!isEasy) {
        const specMove =
          ai.config.specials.find((s) => s.motion === 'QCB' && !s.isParry) ??
          ai.config.specials.find((s) => !s.isParry);
        if (specMove) {
          this.startMove(ai, specMove);
        } else {
          out.hk = true;
        }
      } else {
        out.lk = true;
      }
      ai.aiCooldown = isHard ? 12 : isEasy ? 34 : 22;
      return out;
    }

    // Walk in or micro-step back
    if (dist > 140) {
      if (dirToP1 > 0) out.right = true;
      else out.left = true;
    } else if (Math.random() < 0.35) {
      if (dirToP1 > 0) out.left = true;
      else out.right = true;
    }

    return out;
  }

  public getSnapshot(): ArenaSnapshot {
    const [p1, p2] = this.fighters;
    let bannerText = '';
    let bannerSubtext = '';
    let bannerVariant: ArenaSnapshot['bannerVariant'];

    if (this.phase === 'intro') {
      if (this.phaseFrame < 52) {
        bannerText = `ROUND ${this.roundNumber}`;
        bannerSubtext = 'SANCTUARY TWELVE TEMPLES';
        bannerVariant = 'round';
      } else {
        bannerText = 'FIGHT!';
        bannerSubtext = 'BURN YOUR COSMO';
        bannerVariant = 'fight';
      }
    } else if (this.phase === 'ko_slowmo') {
      if (this.koFinishType === 'super') {
        bannerText = 'COSMIC FINISH!';
        bannerSubtext = 'SEVENTH SENSE OVERDRIVE';
        bannerVariant = 'cosmic_finish';
      } else if (this.koFinishType === 'double') {
        bannerText = 'DOUBLE K.O.!';
        bannerSubtext = 'CLASH OF COSMOS';
        bannerVariant = 'ko';
      } else {
        bannerText = 'K.O.!';
        bannerSubtext = 'COSMO EXTINGUISHED';
        bannerVariant = 'ko';
      }
    } else if (this.phase === 'round_over') {
      if (this.winnerIndex === 'draw') {
        bannerText = 'DOUBLE K.O.';
        bannerSubtext = 'DRAW ROUND';
        bannerVariant = 'draw';
      } else if (this.winnerIndex !== null) {
        const winner = this.fighters[this.winnerIndex];
        if (this.isPerfectRound) {
          bannerText = 'PERFECT!';
          bannerSubtext = `${winner.config.name.toUpperCase()} · VICTORY`;
          bannerVariant = 'perfect';
        } else {
          bannerText = 'VICTORY';
          bannerSubtext =
            this.timerFrames === 0
              ? `${winner.config.name.toUpperCase()} · TIME OVER`
              : winner.config.name.toUpperCase();
          bannerVariant = 'victory';
        }
      }
    }

    const getClothLabel = (f: FighterRuntime) => {
      const expanded = getExpandedRosterEntry(f.expandedId);
      if (expanded) return expanded.clothName;
      if (!f.clothId || f.clothId === 'v1') return undefined;
      if (f.config.id === 'seiya') return getSeiyaClothConfig(f.clothId).shortLabel;
      if (f.config.id === 'shiryu') return getShiryuClothConfig(f.clothId).shortLabel;
      if (f.config.id === 'hyoga') return getHyogaClothConfig(f.clothId).shortLabel;
      return getShunClothConfig(f.clothId).shortLabel;
    };

    const superOwner =
      this.superFreezeFrames > 0 && this.superFreezeOwner !== null
        ? this.fighters[this.superFreezeOwner]
        : null;

    const superCutIn = superOwner
      ? {
          active: true,
          playerIndex: superOwner.playerIndex,
          fighterId: superOwner.config.id,
          clothId: superOwner.clothId,
          expandedId: superOwner.expandedId,
          fighterName: superOwner.config.name,
          clothLabel: getClothLabel(superOwner),
          constellation: superOwner.config.constellation,
          quote: superOwner.config.quote,
          moveName: this.superFreezeTitle,
          cutInColor: this.superFreezeColor,
          remainingFrames: this.superFreezeFrames,
          totalFrames: this.superFreezeTotal,
          isAwakening: this.superFreezeIsAwakening,
        }
      : null;

    return {
      phase: this.phase,
      mode: this.mode,
      roundNumber: this.roundNumber,
      roundsToWin: this.roundsToWin,
      timerSeconds: Math.ceil(this.timerFrames / 60),
      timerInfinite: this.mode === 'practice' || this.roundTimerSeconds === 0,
      bannerText,
      bannerSubtext,
      bannerVariant,
      koFinishType: this.koFinishType,
      koAccentColor: this.koAccentColor,
      superCutIn,
      winnerIndex: this.winnerIndex,
      practiceDummyMode:
        this.mode === 'practice' ? this.practiceDummyMode : undefined,
      practiceRecordingActive:
        this.mode === 'practice' && this.practiceDummyMode === 'record',
      practiceRecordedFrames:
        this.mode === 'practice' ? this.practiceRecordedInputs.length : undefined,
      inputHistory:
        this.mode === 'practice' ? [...this.practiceInputHistory] : undefined,
      p1: {
        id: p1.config.id,
        clothId: p1.clothId,
        expandedId: p1.expandedId,
        name: p1.config.name,
        constellation: p1.config.constellation,
        clothLabel: getClothLabel(p1),
        cosmoColor:
          getExpandedRosterEntry(p1.expandedId)?.cosmoGlow ??
          p1.config.palette.cosmoGlow,
        state: p1.state,
        hp: p1.hp,
        maxHp: p1.config.stats.maxHp,
        trailHp: p1.trailHp,
        cosmo: p1.cosmo,
        awakeningReady: p1.cosmo >= 100 && !p1.awakeningUsedThisRound,
        awakeningUsed: Boolean(p1.awakeningUsedThisRound),
        roundsWon: p1.roundsWon,
        comboCount: p1.comboCount,
        comboDisplayTimer: p1.comboDisplayTimer,
      },
      p2: {
        id: p2.config.id,
        clothId: p2.clothId,
        expandedId: p2.expandedId,
        name: p2.config.name,
        constellation: p2.config.constellation,
        clothLabel: getClothLabel(p2),
        cosmoColor:
          getExpandedRosterEntry(p2.expandedId)?.cosmoGlow ??
          p2.config.palette.cosmoGlow,
        state: p2.state,
        hp: p2.hp,
        maxHp: p2.config.stats.maxHp,
        trailHp: p2.trailHp,
        cosmo: p2.cosmo,
        awakeningReady: p2.cosmo >= 100 && !p2.awakeningUsedThisRound,
        awakeningUsed: Boolean(p2.awakeningUsedThisRound),
        roundsWon: p2.roundsWon,
        comboCount: p2.comboCount,
        comboDisplayTimer: p2.comboDisplayTimer,
      },
    };
  }

  private resolveMoveById(
    config: FighterConfig,
    moveId: string | null
  ): MoveDefinition | null {
    if (!moveId) return null;
    if (moveId.startsWith('awakening_')) {
      const baseId = moveId.slice('awakening_'.length);
      const base =
        config.specials.find((sp) => sp.id === baseId) ??
        config.specials[0] ??
        config.superMove;
      return {
        ...base,
        id: moveId,
        category: 'super',
      };
    }
    if (config.superMove.id === moveId) return config.superMove;
    for (const sp of config.specials) {
      if (sp.id === moveId) return sp;
    }
    for (const key of Object.keys(config.normals)) {
      if (config.normals[key].id === moveId) return config.normals[key];
    }
    return null;
  }

  public triggerRemoteSuperIfReady(playerIndex: 0 | 1): void {
    if (this.phase !== 'fight') return;
    const f = this.fighters[playerIndex];
    if (
      f.cosmo >= f.config.superMove.cosmoCost &&
      f.y === 0 &&
      (f.state === 'idle' ||
        f.state === 'walk_f' ||
        f.state === 'walk_b' ||
        f.state === 'crouch')
    ) {
      this.startMove(f, f.config.superMove);
    }
  }

  public exportNetState(): NetEngineState {
    const packFighter = (f: FighterRuntime): NetFighterSnapshot => ({
      x: Math.round(f.x * 10) / 10,
      y: Math.round(f.y * 10) / 10,
      vx: Math.round(f.vx * 100) / 100,
      vy: Math.round(f.vy * 100) / 100,
      facing: f.facing,
      hp: Math.round(f.hp),
      trailHp: Math.round(f.trailHp),
      cosmo: Math.round(f.cosmo * 10) / 10,
      roundsWon: f.roundsWon,
      state: f.state,
      stateFrame: f.stateFrame,
      moveId: f.activeMove ? f.activeMove.id : null,
      moveFrame: f.moveFrame,
      stunFrames: f.stunFrames,
      freezeFrames: f.freezeFrames,
      invulnFrames: f.invulnFrames,
      flashFrames: f.flashFrames,
      flashColor: f.flashColor,
      comboCount: f.comboCount,
      comboDisplayTimer: f.comboDisplayTimer,
      isBlocking: f.isBlocking,
      isCrouching: f.isCrouching,
      superFlashFrames: f.superFlashFrames,
      poisonFrames: f.poisonFrames ?? 0,
      slowFrames: f.slowFrames ?? 0,
    });

    return {
      globalFrame: this.globalFrame,
      phase: this.phase,
      phaseFrame: this.phaseFrame,
      roundNumber: this.roundNumber,
      timerFrames: this.timerFrames,
      roundsToWin: this.roundsToWin,
      winnerIndex: this.winnerIndex,
      isPerfectRound: this.isPerfectRound,
      cameraX: Math.round(this.cameraX * 10) / 10,
      cameraZoom: Math.round(this.cameraZoom * 1000) / 1000,
      shakeIntensity: Math.round(this.shakeIntensity * 10) / 10,
      shakeDirX: this.shakeDirX,
      shakeDirY: this.shakeDirY,
      hitStopFrames: this.hitStopFrames,
      hitStopAttackerIndex: this.hitStopAttackerIndex,
      hitStopDefenderIndex: this.hitStopDefenderIndex,
      superFreezeFrames: this.superFreezeFrames,
      superFreezeTotal: this.superFreezeTotal,
      superFreezeOwner: this.superFreezeOwner,
      superFreezeTitle: this.superFreezeTitle,
      superFreezeColor: this.superFreezeColor,
      fighters: [packFighter(this.fighters[0]), packFighter(this.fighters[1])],
      projectiles: this.projectiles.map((p) => ({ ...p })),
      hitSparks: this.hitSparks.map((s) => ({ ...s })),
      callouts: this.callouts.map((c) => ({ ...c })),
    };
  }

  public applyNetState(snap: NetEngineState, snapInstant = false): void {
    // Trigger client-side SFX on key state transitions
    if (snap.superFreezeFrames > 0 && this.lastNetSuperFreeze === 0) {
      soundEngine.playSuperActivate();
    }
    this.lastNetSuperFreeze = snap.superFreezeFrames;

    if (snap.phase !== this.lastNetPhase) {
      if (snap.phase === 'intro' || snap.phase === 'fight') {
        soundEngine.playRoundBell(false);
      } else if (snap.phase === 'ko_slowmo') {
        const s0 = snap.fighters[0];
        const s1 = snap.fighters[1];
        const bothDown = s0.hp <= 0 && s1.hp <= 0;
        const winnerIdx: 0 | 1 = s0.hp >= s1.hp ? 0 : 1;
        const loserSrc = s0.hp <= 0 ? s0 : s1;
        const winnerSrc = snap.fighters[winnerIdx];
        const winnerFighter = this.fighters[winnerIdx];
        const isSuperFinish =
          !bothDown &&
          (winnerSrc.superFlashFrames > 0 ||
            winnerSrc.moveId === winnerFighter.config.superMove.id);
        this.koFinishType = bothDown
          ? 'double'
          : isSuperFinish
          ? 'super'
          : 'normal';
        this.koImpactX = loserSrc.x;
        this.koImpactY = GROUND_Y + loserSrc.y - 140;
        this.koAccentColor = isSuperFinish
          ? this.getCosmoThemeForFighter(winnerFighter).cosmoGlow
          : '#f59e0b';
        soundEngine.playKOImpact(isSuperFinish);
      }
      this.lastNetPhase = snap.phase;
    }

    for (const sp of snap.hitSparks) {
      if (sp.id > this.lastNetHitSparkId) {
        this.lastNetHitSparkId = sp.id;
        if (sp.type === 'block' || sp.type === 'parry') {
          soundEngine.playBlock();
        } else {
          soundEngine.playHit(sp.type === 'heavy' || sp.type === 'super');
        }
      }
    }

    this.globalFrame = snap.globalFrame;
    this.phase = snap.phase;
    this.phaseFrame = snap.phaseFrame;
    this.roundNumber = snap.roundNumber;
    this.timerFrames = snap.timerFrames;
    this.roundsToWin = snap.roundsToWin;
    this.winnerIndex = snap.winnerIndex;
    this.isPerfectRound = snap.isPerfectRound;

    const camDiff = Math.abs(snap.cameraX - this.cameraX);
    this.cameraX =
      snapInstant || camDiff > 160
        ? snap.cameraX
        : this.cameraX + (snap.cameraX - this.cameraX) * 0.58;
    this.cameraZoom = snap.cameraZoom;
    this.shakeIntensity = snap.shakeIntensity;
    this.shakeDirX = snap.shakeDirX;
    this.shakeDirY = snap.shakeDirY;
    this.hitStopFrames = snap.hitStopFrames;
    this.hitStopAttackerIndex = snap.hitStopAttackerIndex;
    this.hitStopDefenderIndex = snap.hitStopDefenderIndex;
    this.superFreezeFrames = snap.superFreezeFrames;
    this.superFreezeTotal = snap.superFreezeTotal;
    this.superFreezeOwner = snap.superFreezeOwner;
    this.superFreezeTitle = snap.superFreezeTitle;
    this.superFreezeColor = snap.superFreezeColor;

    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i];
      const src = snap.fighters[i];
      const dist = Math.hypot(src.x - f.x, src.y - f.y);
      if (snapInstant || dist > 140) {
        f.x = src.x;
        f.y = src.y;
      } else {
        f.x += (src.x - f.x) * 0.62;
        f.y += (src.y - f.y) * 0.62;
      }
      f.vx = src.vx;
      f.vy = src.vy;
      f.facing = src.facing;
      f.hp = src.hp;
      f.trailHp = src.trailHp;
      f.cosmo = src.cosmo;
      f.roundsWon = src.roundsWon;
      f.state = src.state;
      f.stateFrame = src.stateFrame;
      f.activeMove = this.resolveMoveById(f.config, src.moveId);
      f.moveFrame = src.moveFrame;
      f.stunFrames = src.stunFrames;
      f.freezeFrames = src.freezeFrames;
      f.invulnFrames = src.invulnFrames;
      f.flashFrames = src.flashFrames;
      f.flashColor = src.flashColor;
      f.comboCount = src.comboCount;
      f.comboDisplayTimer = src.comboDisplayTimer;
      f.isBlocking = src.isBlocking;
      f.isCrouching = src.isCrouching;
      f.superFlashFrames = src.superFlashFrames;
      f.poisonFrames = src.poisonFrames;
      f.slowFrames = src.slowFrames;
    }

    this.projectiles = snap.projectiles.map((p) => ({ ...p }));
    this.hitSparks = snap.hitSparks.map((s) => ({ ...s }));
    this.callouts = snap.callouts.map((c) => ({ ...c }));
  }

  public stepClientVisuals(): void {
    for (const f of this.fighters) {
      f.breathePhase += 0.08;
      f.hairWavePhase += 0.11;
      // Subtle velocity-guided extrapolation between 30–60 Hz snapshots
      if (this.hitStopFrames === 0 && this.superFreezeFrames === 0) {
        f.x = Math.max(
          STAGE_MARGIN,
          Math.min(STAGE_WIDTH - STAGE_MARGIN, f.x + f.vx * 0.35)
        );
      }
      if (f.cosmo >= 100 || f.state === 'attack') {
        if (Math.random() < 0.35) {
          this.spawnCosmoAura(f, 1);
        }
      }
    }
    this.updateSparksAndCallouts();
  }
}
