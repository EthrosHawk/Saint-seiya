import { FIGHTERS } from './fighters';
import { FighterConfig, FighterStats, MoveDefinition } from './types';

export interface ExpandedMovesetSpec {
  statMods?: Partial<
    Pick<
      FighterStats,
      'walkSpeedForward' | 'walkSpeedBackward' | 'cosmoGainMultiplier'
    >
  >;
  specials: [MoveDefinition, MoveDefinition, MoveDefinition];
  superMove: MoveDefinition;
}

type ProjStyle = NonNullable<MoveDefinition['projectile']>['style'];

function makeProjectileBarrage(
  id: string,
  name: string,
  description: string,
  style: ProjStyle,
  vfxStyle: string,
  opts?: {
    startup?: number;
    active?: number;
    recovery?: number;
    count?: number;
    interval?: number;
    speedX?: number;
    spreadY?: number;
    radius?: number;
    damage?: number;
    chipDamage?: number;
    lifeFrames?: number;
    freezeFrames?: number;
    poisonFrames?: number;
    slowFrames?: number;
    breaksGuard?: boolean;
    cosmoGainOnUse?: number;
    cosmoGainOnHit?: number;
    motion?: 'QCF' | 'DP' | 'QCB';
  }
): MoveDefinition {
  const motion = opts?.motion ?? 'QCF';
  const buttons: MoveDefinition['buttons'] = motion === 'QCB' ? ['LK', 'HK'] : ['LP', 'HP'];
  return {
    id,
    name,
    displayMotion:
      motion === 'QCF'
        ? '↓↘→ + P (QCF)'
        : motion === 'DP'
        ? '→↓↘ + HP (DP)'
        : '↓↙← + K (QCB)',
    motion,
    buttons,
    category: 'special',
    hitType: 'mid',
    range: 420,
    cosmoCost: 0,
    cosmoGainOnUse: opts?.cosmoGainOnUse ?? 8,
    cosmoGainOnHit: opts?.cosmoGainOnHit ?? 6,
    startup: opts?.startup ?? 11,
    active: opts?.active ?? 16,
    recovery: opts?.recovery ?? 20,
    damage: opts?.damage ?? 28,
    chipDamage: opts?.chipDamage ?? 5,
    hitstun: 16,
    blockstun: 12,
    pushback: 22,
    hitstop: 4,
    knockdown: false,
    launchY: 0,
    launchX: 0,
    freezeFrames: opts?.freezeFrames,
    poisonFrames: opts?.poisonFrames,
    slowFrames: opts?.slowFrames,
    breaksGuard: opts?.breaksGuard,
    hitbox: { offsetX: 88, offsetY: -146, width: 118, height: 116 },
    projectile: {
      count: opts?.count ?? 4,
      intervalFrames: opts?.interval ?? 4,
      speedX: opts?.speedX ?? 14.2,
      spreadY: opts?.spreadY ?? 22,
      radius: opts?.radius ?? 20,
      damage: opts?.damage ?? 28,
      chipDamage: opts?.chipDamage ?? 5,
      lifeFrames: opts?.lifeFrames ?? 74,
      freezeFrames: opts?.freezeFrames,
      style,
    },
    vfxStyle,
    description,
  };
}

function makeStrike(
  id: string,
  name: string,
  motion: 'QCF' | 'DP' | 'QCB',
  vfxStyle: string,
  description: string,
  opts?: {
    startup?: number;
    active?: number;
    recovery?: number;
    damage?: number;
    chipDamage?: number;
    hitstun?: number;
    blockstun?: number;
    pushback?: number;
    knockdown?: boolean;
    launchY?: number;
    launchX?: number;
    range?: number;
    totalHits?: number;
    multiHitInterval?: number;
    dashDistance?: number;
    velocityY?: number;
    invincibleWindow?: [number, number];
    armorFrames?: [number, number];
    isCommandGrab?: boolean;
    isParry?: boolean;
    parryCounterDamage?: number;
    reflectsProjectiles?: boolean;
    trackingStrike?: boolean;
    teleportAttack?: boolean;
    freezeFrames?: number;
    poisonFrames?: number;
    slowFrames?: number;
    breaksGuard?: boolean;
    hitType?: MoveDefinition['hitType'];
    cosmoGainOnUse?: number;
    cosmoGainOnHit?: number;
  }
): MoveDefinition {
  const buttons: MoveDefinition['buttons'] =
    motion === 'DP' ? ['HP'] : motion === 'QCB' ? ['LK', 'HK'] : ['LP', 'HP'];
  const range = opts?.range ?? 150;
  return {
    id,
    name,
    displayMotion:
      motion === 'QCF'
        ? '↓↘→ + P (QCF)'
        : motion === 'DP'
        ? '→↓↘ + HP (DP)'
        : '↓↙← + K (QCB)',
    motion,
    buttons,
    category: 'special',
    hitType: opts?.hitType ?? 'mid',
    range,
    cosmoCost: 0,
    cosmoGainOnUse: opts?.cosmoGainOnUse ?? 9,
    cosmoGainOnHit: opts?.cosmoGainOnHit ?? 10,
    startup: opts?.startup ?? 10,
    active: opts?.active ?? 10,
    recovery: opts?.recovery ?? 21,
    damage: opts?.damage ?? 108,
    chipDamage: opts?.chipDamage ?? 15,
    hitstun: opts?.hitstun ?? 22,
    blockstun: opts?.blockstun ?? 14,
    pushback: opts?.pushback ?? 34,
    hitstop: 8,
    knockdown: opts?.knockdown ?? true,
    launchY: opts?.launchY ?? -9.5,
    launchX: opts?.launchX ?? 6.2,
    totalHits: opts?.totalHits,
    multiHitInterval: opts?.multiHitInterval,
    dashDistance: opts?.dashDistance,
    velocityY: opts?.velocityY,
    invincibleWindow: opts?.invincibleWindow,
    armorFrames: opts?.armorFrames,
    isCommandGrab: opts?.isCommandGrab,
    isParry: opts?.isParry,
    parryCounterDamage: opts?.parryCounterDamage,
    reflectsProjectiles: opts?.reflectsProjectiles,
    trackingStrike: opts?.trackingStrike,
    teleportAttack: opts?.teleportAttack,
    freezeFrames: opts?.freezeFrames,
    poisonFrames: opts?.poisonFrames,
    slowFrames: opts?.slowFrames,
    breaksGuard: opts?.breaksGuard,
    hitbox: {
      offsetX: Math.min(180, Math.max(28, range * 0.62)),
      offsetY: -164,
      width: Math.max(115, Math.min(260, range)),
      height: 144,
    },
    vfxStyle,
    description,
  };
}

function makeSuper(
  id: string,
  name: string,
  cutInColor: string,
  style: ProjStyle,
  vfxStyle: string,
  description: string,
  opts?: {
    count?: number;
    interval?: number;
    speedX?: number;
    spreadY?: number;
    radius?: number;
    damage?: number;
    chipDamage?: number;
    freezeFrames?: number;
    poisonFrames?: number;
    slowFrames?: number;
    breaksGuard?: boolean;
    cameraZoom?: number;
    meleeDash?: number;
  }
): MoveDefinition {
  const isMeleeDash = opts?.meleeDash !== undefined;
  return {
    id,
    name,
    displayMotion: '↓↘→↓↘→ + P (QCFx2)',
    motion: 'QCFx2',
    buttons: ['LP', 'HP'],
    category: 'super',
    hitType: 'mid',
    cosmoCost: 100,
    cosmoGainOnUse: 0,
    cosmoGainOnHit: 0,
    startup: 9,
    active: isMeleeDash ? 28 : 40,
    recovery: 26,
    damage: opts?.damage ?? (isMeleeDash ? 88 : 30),
    chipDamage: opts?.chipDamage ?? (isMeleeDash ? 14 : 5),
    hitstun: 28,
    blockstun: 18,
    pushback: 26,
    hitstop: 5,
    knockdown: true,
    launchY: -11.5,
    launchX: 8.6,
    totalHits: isMeleeDash ? 4 : opts?.count ?? 12,
    multiHitInterval: isMeleeDash ? 6 : undefined,
    invincibleFrames: 20,
    invincibleWindow: [1, 20],
    dashDistance: opts?.meleeDash,
    cameraZoom: opts?.cameraZoom ?? 1.4,
    cutInColor,
    freezeFrames: opts?.freezeFrames,
    poisonFrames: opts?.poisonFrames,
    slowFrames: opts?.slowFrames,
    breaksGuard: opts?.breaksGuard,
    hitbox: {
      offsetX: isMeleeDash ? 112 : 92,
      offsetY: -162,
      width: isMeleeDash ? 186 : 150,
      height: 140,
    },
    projectile: isMeleeDash
      ? undefined
      : {
          count: opts?.count ?? 12,
          intervalFrames: opts?.interval ?? 3,
          speedX: opts?.speedX ?? 16.5,
          spreadY: opts?.spreadY ?? 36,
          radius: opts?.radius ?? 26,
          damage: opts?.damage ?? 30,
          chipDamage: opts?.chipDamage ?? 5,
          lifeFrames: 86,
          freezeFrames: opts?.freezeFrames,
          style,
        },
    vfxStyle,
    description,
  };
}

export const EXPANDED_MOVESETS: Record<string, ExpandedMovesetSpec> = {
  // === GALAXIAN WARS & EXTRA BRONZE SAINTS ===
  jabu: {
    statMods: { walkSpeedForward: 5.5, walkSpeedBackward: 4.5 },
    specials: [
      makeStrike('jabu_gallop', 'Unicorn Gallop', 'QCF', 'comet_dash', 'Rapid leaping knee-and-fist rush across the coliseum.', {
        startup: 8,
        active: 14,
        damage: 96,
        totalHits: 3,
        multiHitInterval: 4,
        dashDistance: 210,
      }),
      makeStrike('jabu_horn_upper', 'Monoceros Rising Horn', 'DP', 'suisei_ken', 'Invincible rising knee anti-air strike.', {
        startup: 5,
        active: 12,
        damage: 112,
        velocityY: -11.5,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('jabu_hoof_volley', 'Stardust Hoof Volley', 'Hurls violet Cosmo shockwaves.', 'cosmo_orb', 'ryu_sei_ken', {
        motion: 'QCB',
        count: 4,
        damage: 24,
      }),
    ],
    superMove: makeSuper('jabu_super', 'Unicorn Cosmic Stampede', '#c026d3', 'shockwave', 'seiya_super', 'Blazing violet-crimson Unicorn barrage.', {
      count: 10,
      damage: 30,
    }),
  },

  geki: {
    statMods: { walkSpeedForward: 4.0, walkSpeedBackward: 3.4 },
    specials: [
      makeStrike('geki_bear_hug', 'Hanging Bear', 'QCB', 'dragon_flight', 'Unblockable command grab that crushes the foe’s ribs before slamming them.', {
        startup: 9,
        active: 8,
        recovery: 24,
        damage: 145,
        range: 142,
        isCommandGrab: true,
        dashDistance: 90,
      }),
      makeStrike('geki_arm_crush', 'Ursa Major Lariat', 'QCF', 'sho_ryu_ha', 'Armored charging haymaker that absorbs a single strike.', {
        startup: 12,
        active: 10,
        damage: 118,
        armorFrames: [3, 14],
        dashDistance: 135,
      }),
      makeStrike('geki_earth_heave', 'Mountain Breaker', 'DP', 'dragon_flight', 'Anti-air double-handed slam.', {
        startup: 9,
        active: 10,
        damage: 120,
        velocityY: -10,
      }),
    ],
    superMove: makeSuper('geki_super', 'Great Bear Bone Crusher', '#ea580c', 'shockwave', 'shiryu_super', 'Armored titan rush ending in an earth-shaking slam.', {
      meleeDash: 240,
      damage: 92,
    }),
  },

  ichi: {
    statMods: { walkSpeedForward: 4.7, walkSpeedBackward: 4.3 },
    specials: [
      makeProjectileBarrage('ichi_venom_fang', 'Venomous Hydra Fang', 'Fires poisoned Hydra claws that inflict lingering DoT.', 'poison_mist', 'ryu_sei_ken', {
        count: 3,
        damage: 26,
        poisonFrames: 180,
      }),
      makeStrike('ichi_serpent_lash', 'Hydra Claw Rend', 'DP', 'thunder_wave', 'Tracking poison claw strike from mid-range.', {
        damage: 95,
        range: 240,
        trackingStrike: true,
        poisonFrames: 150,
      }),
      makeStrike('ichi_fang_spin', 'Toxic Coil Guard', 'QCB', 'rolling_defense', 'Spinning venom barrier that deflects projectiles.', {
        startup: 5,
        active: 18,
        damage: 32,
        totalHits: 3,
        multiHitInterval: 5,
        reflectsProjectiles: true,
      }),
    ],
    superMove: makeSuper('ichi_super', 'Nine-Headed Hydra Fangs', '#22c55e', 'poison_mist', 'seiya_super', 'Relentless venomous barrage coating the enemy in Hydra toxin.', {
      count: 11,
      damage: 26,
      poisonFrames: 240,
    }),
  },

  nachi: {
    statMods: { walkSpeedForward: 5.4, walkSpeedBackward: 4.6 },
    specials: [
      makeStrike('nachi_dead_howl', 'Dead Howl', 'QCF', 'suisei_ken', 'Sonic wolf-claw shockwave rush.', {
        startup: 8,
        active: 12,
        damage: 108,
        dashDistance: 175,
        breaksGuard: true,
      }),
      makeStrike('nachi_fang_leap', 'Lupus Fang Leap', 'DP', 'suisei_ken', 'Invincible rising wolf slash.', {
        startup: 5,
        active: 12,
        damage: 114,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('nachi_howl_wave', 'Moonlight Howl', 'Sends crescent sonic blades forward.', 'shockwave', 'ryu_sei_ken', {
        motion: 'QCB',
        count: 3,
        damage: 34,
      }),
    ],
    superMove: makeSuper('nachi_super', 'Crimson Wolf Dead Howl', '#ef4444', 'blade_slash', 'seiya_super', 'Full-speed Crimson Howl blast.', {
      count: 9,
      damage: 34,
    }),
  },

  ban: {
    statMods: { walkSpeedForward: 4.6, walkSpeedBackward: 3.9 },
    specials: [
      makeStrike('ban_lionet_bomber', 'Lionet Bomber', 'QCF', 'comet_dash', 'Explosive armored shoulder tackle into blazing uppercut.', {
        startup: 10,
        active: 12,
        damage: 122,
        armorFrames: [3, 12],
        dashDistance: 190,
      }),
      makeStrike('ban_flame_upper', 'Blazing Mane Upper', 'DP', 'sho_ryu_ha', 'Fiery anti-air uppercut.', {
        startup: 6,
        active: 12,
        damage: 115,
        velocityY: -11.8,
        invincibleWindow: [1, 9],
      }),
      makeProjectileBarrage('ban_ember_roar', 'Lionet Roar Wave', 'Fires searing crimson shockwaves.', 'fire_storm', 'ryu_sei_ken', {
        motion: 'QCB',
        count: 3,
        damage: 34,
      }),
    ],
    superMove: makeSuper('ban_super', 'Super Lionet Bomber', '#f97316', 'fire_storm', 'shiryu_super', 'Blazing solar charge engulfing the arena.', {
      meleeDash: 260,
      damage: 90,
    }),
  },

  ikki_bronze: {
    statMods: { walkSpeedForward: 5.2, walkSpeedBackward: 4.4, cosmoGainMultiplier: 1.15 },
    specials: [
      makeProjectileBarrage('ikki_hoyoku_tensho', 'Hoyoku Tensho', 'Unleashes scorching Phoenix wings and flame blasts.', 'fire_storm', 'ryu_sei_ken', {
        startup: 11,
        count: 4,
        interval: 4,
        speedX: 15.8,
        damage: 32,
      }),
      makeStrike('ikki_genma_ken', 'Phoenix Genma Ken', 'QCB', 'comet_dash', 'Psychic illusion strike that shatters guard and induces brief daze.', {
        startup: 9,
        active: 10,
        damage: 88,
        range: 195,
        breaksGuard: true,
        slowFrames: 90,
        dashDistance: 130,
      }),
      makeStrike('ikki_crimson_ascent', 'Phoenix Ash Rising', 'DP', 'suisei_ken', 'Invincible flaming Phoenix uppercut.', {
        startup: 5,
        active: 14,
        damage: 120,
        velocityY: -13,
        invincibleWindow: [1, 11],
      }),
    ],
    superMove: makeSuper('ikki_bronze_super', 'Supreme Hoyoku Tensho', '#f97316', 'fire_storm', 'seiya_super', 'Immortal Phoenix flame storm incinerating everything in front.', {
      count: 13,
      damage: 28,
      cameraZoom: 1.44,
    }),
  },

  // === BLACK SAINTS ===
  black_pegasus: {
    statMods: { walkSpeedForward: 5.6, walkSpeedBackward: 4.7 },
    specials: [
      makeProjectileBarrage('bp_black_meteor', 'Black Meteor Fist', 'Launches toxic Death Queen meteors that inflict Black Death poison.', 'cosmo_orb', 'ryu_sei_ken', {
        count: 5,
        damage: 24,
        poisonFrames: 180,
      }),
      makeStrike('bp_shadow_comet', 'Shadow Comet Rush', 'DP', 'suisei_ken', 'Ruthless shadow dive strike.', {
        startup: 6,
        active: 13,
        damage: 116,
        velocityY: -12,
        invincibleWindow: [1, 9],
        poisonFrames: 120,
      }),
      makeStrike('bp_dark_lunge', 'Eclipse Breaker', 'QCB', 'comet_dash', 'High-speed guard-crushing lunge.', {
        startup: 10,
        active: 11,
        damage: 104,
        dashDistance: 195,
        breaksGuard: true,
      }),
    ],
    superMove: makeSuper('bp_super', 'Black Death Meteor Storm', '#9333ea', 'poison_mist', 'seiya_super', 'Barrage of poisoned black meteors.', {
      count: 12,
      damage: 28,
      poisonFrames: 220,
    }),
  },

  black_dragon: {
    statMods: { walkSpeedForward: 4.7, walkSpeedBackward: 4.1 },
    specials: [
      makeStrike('bd_blind_fang', 'Shadow Dragon Fang', 'QCF', 'sho_ryu_ha', 'Ferocious rising dark-dragon uppercut.', {
        startup: 9,
        active: 11,
        damage: 118,
        dashDistance: 130,
      }),
      makeStrike('bd_abyss_shield', 'Obsidian Dragon Parry', 'QCB', 'dragon_shield', 'Dark shield counter-stance.', {
        startup: 3,
        active: 16,
        damage: 0,
        isParry: true,
        parryCounterDamage: 125,
      }),
      makeStrike('bd_twin_assault', 'Darkness Rising Dragon', 'DP', 'dragon_flight', 'Invincible dark dragon upper.', {
        startup: 6,
        active: 14,
        damage: 124,
        velocityY: -12.5,
        invincibleWindow: [1, 11],
      }),
    ],
    superMove: makeSuper('bd_super', 'Abyssal Hundred Dragons', '#dc2626', 'hundred_dragons', 'shiryu_super', 'Unleashes sinister crimson-shadow dragons.', {
      count: 10,
      damage: 34,
    }),
  },

  black_swan: {
    statMods: { walkSpeedForward: 4.5, walkSpeedBackward: 4.3 },
    specials: [
      makeProjectileBarrage('bs_black_blizzard', 'Black Blizzard', 'Fires dark frost shards that freeze briefly.', 'ice_crystal', 'diamond_dust', {
        count: 4,
        damage: 26,
        freezeFrames: 42,
      }),
      makeStrike('bs_shadow_ring', 'Dark Ice Ring', 'QCB', 'kalitso_ring', 'Binds the foe in black ice.', {
        damage: 86,
        range: 240,
        freezeFrames: 55,
      }),
      makeStrike('bs_crow_dive', 'Black Swan Ascent', 'DP', 'aurora_thunder', 'Dark frost rising strike.', {
        startup: 6,
        active: 13,
        damage: 116,
        velocityY: -12,
        invincibleWindow: [1, 9],
      }),
    ],
    superMove: makeSuper('bs_super', 'Absolute Dark Zero', '#6366f1', 'aurora_execution', 'aurora_execution', 'Torrent of obsidian frost.', {
      count: 10,
      damage: 32,
      freezeFrames: 24,
    }),
  },

  black_andromeda: {
    statMods: { walkSpeedForward: 4.3, walkSpeedBackward: 4.4 },
    specials: [
      makeStrike('ba_black_fang', 'Black Fang Chain', 'QCF', 'nebula_chain', 'Venomous spiked serpent chains striking across mid-screen.', {
        damage: 64,
        range: 260,
        totalHits: 2,
        multiHitInterval: 5,
        poisonFrames: 160,
      }),
      makeStrike('ba_serpent_coil', 'Darkness Viper Coil', 'QCB', 'rolling_defense', 'Spinning shadow-chain barrier.', {
        startup: 5,
        active: 18,
        damage: 34,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
      makeStrike('ba_viper_bite', 'Serpent Strike', 'DP', 'thunder_wave', 'Tracking black chain lash.', {
        damage: 126,
        range: 300,
        trackingStrike: true,
      }),
    ],
    superMove: makeSuper('ba_super', 'Black Serpent Tempest', '#a855f7', 'nebula_storm', 'nebula_storm', 'Deadly cyclone of black venomous chains.', {
      count: 13,
      damage: 25,
      poisonFrames: 180,
    }),
  },

  // === SILVER SAINTS ===
  misty: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.15 },
    specials: [
      makeStrike('misty_mavrou_trypa', 'Mavrou Trypa', 'QCF', 'comet_dash', 'High-pressure air vortex thrust.', {
        startup: 9,
        active: 12,
        damage: 112,
        dashDistance: 170,
        breaksGuard: true,
      }),
      makeStrike('misty_wind_barrier', 'Aero Whirlwind Barrier', 'QCB', 'rolling_defense', 'High-speed air current dome that reflects every projectile.', {
        startup: 4,
        active: 22,
        damage: 36,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
      makeStrike('misty_gale_rise', 'Silver Gale Ascent', 'DP', 'suisei_ken', 'Invincible rising cyclone strike.', {
        startup: 5,
        active: 12,
        damage: 110,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('misty_super', 'Grand Mavrou Trypa', '#e2e8f0', 'shockwave', 'seiya_super', 'Cataclysmic Silver hurricane vortex.', {
      count: 12,
      damage: 28,
    }),
  },

  shaina: {
    statMods: { walkSpeedForward: 5.5, walkSpeedBackward: 4.9 },
    specials: [
      makeStrike('shaina_thunder_claw', 'Thunder Claw', 'QCF', 'thunder_wave', 'Electrified serpent claw slash.', {
        startup: 7,
        active: 10,
        damage: 114,
        range: 240,
        trackingStrike: true,
      }),
      makeStrike('shaina_cobra_ascend', 'Ophiuchus Strike', 'DP', 'suisei_ken', 'Lightning-fast aerial cobra kick.', {
        startup: 5,
        active: 12,
        damage: 116,
        velocityY: -12.8,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('shaina_spark', 'Serpent Volt', 'Fires sharp lightning arcs.', 'lightning', 'thunder_wave', {
        motion: 'QCB',
        count: 4,
        damage: 28,
      }),
    ],
    superMove: makeSuper('shaina_super', 'Tempest Thunder Claw', '#a855f7', 'lightning', 'thunder_wave', '10,000-volt Ophiuchus claw blitz.', {
      count: 13,
      damage: 26,
    }),
  },

  marin: {
    statMods: { walkSpeedForward: 5.6, walkSpeedBackward: 5.0 },
    specials: [
      makeProjectileBarrage('marin_eagle_toe', 'Eagle Toe Flash', 'Aerial kick shockwave volley.', 'feather_slash', 'ryu_sei_ken', {
        count: 5,
        damage: 26,
      }),
      makeStrike('marin_meteor_kick', 'Eagle Meteor Kick', 'DP', 'suisei_ken', 'Crisp invincible rising crescent kick.', {
        startup: 5,
        active: 13,
        damage: 116,
        velocityY: -13,
        invincibleWindow: [1, 10],
      }),
      makeStrike('marin_illusion', 'Sanctuary Mirage Counter', 'QCB', 'dragon_shield', 'Acrobatic deflection counter.', {
        startup: 4,
        active: 16,
        damage: 0,
        isParry: true,
        parryCounterDamage: 118,
      }),
    ],
    superMove: makeSuper('marin_super', 'Crimson Eagle Flash', '#fb7185', 'feather_slash', 'seiya_super', 'Supersonic Eagle dive-kick barrage.', {
      count: 11,
      damage: 31,
    }),
  },

  algol: {
    statMods: { walkSpeedForward: 4.4, walkSpeedBackward: 4.2 },
    specials: [
      makeStrike('algol_medusa_shield', 'Medusa Shield Gaze', 'QCB', 'dragon_shield', 'Unleashes petrifying light that freezes attackers on parry!', {
        startup: 4,
        active: 20,
        damage: 0,
        isParry: true,
        parryCounterDamage: 120,
        reflectsProjectiles: true,
        freezeFrames: 72,
      }),
      makeStrike('algol_ras_alghul', 'Ras Al Ghul Gorgonio', 'QCF', 'sho_ryu_ha', 'Spinning gorgon kick combo that turns targets to stone briefly.', {
        startup: 9,
        active: 12,
        damage: 108,
        freezeFrames: 60,
        dashDistance: 150,
      }),
      makeStrike('algol_gorgon_rise', 'Perseus Gorgon Ascent', 'DP', 'dragon_flight', 'Rising petrifying knee strike.', {
        startup: 6,
        active: 12,
        damage: 114,
        velocityY: -11.5,
        invincibleWindow: [1, 9],
      }),
    ],
    superMove: makeSuper('algol_super', 'Gorgon Petrification Ray', '#64748b', 'cosmo_beam', 'shiryu_super', 'Blinding Medusa light beam turning foes to stone.', {
      count: 10,
      damage: 33,
      freezeFrames: 30,
    }),
  },

  algethi: {
    statMods: { walkSpeedForward: 3.9, walkSpeedBackward: 3.4 },
    specials: [
      makeStrike('algethi_kornephoros', 'Kornephoros', 'QCF', 'sho_ryu_ha', 'Armored colossal uppercut launch.', {
        startup: 12,
        active: 11,
        damage: 132,
        armorFrames: [2, 13],
        dashDistance: 135,
      }),
      makeStrike('algethi_bear_press', 'Heracles Crush', 'QCB', 'dragon_flight', 'Unblockable heavy grapple slam.', {
        startup: 10,
        active: 8,
        damage: 148,
        range: 146,
        isCommandGrab: true,
      }),
      makeStrike('algethi_giant_upper', 'Titan Breaker', 'DP', 'dragon_flight', 'Armored skyward smash.', {
        startup: 8,
        active: 12,
        damage: 124,
        velocityY: -11,
        armorFrames: [2, 9],
      }),
    ],
    superMove: makeSuper('algethi_super', 'Supreme Kornephoros', '#eab308', 'shockwave', 'shiryu_super', 'Hercules-grade seismic rush.', {
      meleeDash: 250,
      damage: 94,
    }),
  },

  sirius: {
    statMods: { walkSpeedForward: 5.2, walkSpeedBackward: 4.5 },
    specials: [
      makeStrike('sirius_great_mountain', 'Great Mountain Smasher', 'QCF', 'comet_dash', 'Silver-claw lunging smash.', {
        startup: 9,
        active: 12,
        damage: 115,
        dashDistance: 185,
      }),
      makeStrike('sirius_hound_upper', 'Canis Rising Fang', 'DP', 'suisei_ken', 'Invincible rising hound uppercut.', {
        startup: 6,
        active: 12,
        damage: 112,
        velocityY: -12,
        invincibleWindow: [1, 9],
      }),
      makeProjectileBarrage('sirius_star_fang', 'Sirius Pulse', 'Fires sharp silver shockwaves.', 'cosmo_orb', 'ryu_sei_ken', {
        motion: 'QCB',
        count: 4,
        damage: 27,
      }),
    ],
    superMove: makeSuper('sirius_super', 'Great Mountain Overdrive', '#38bdf8', 'shockwave', 'seiya_super', 'Blazing Canis Major rush.', {
      count: 11,
      damage: 30,
    }),
  },

  dio: {
    statMods: { walkSpeedForward: 5.3, walkSpeedBackward: 4.8 },
    specials: [
      makeStrike('dio_dead_end_fly', 'Dead End Fly', 'DP', 'suisei_ken', 'Whirling aerial dive grab that slams from above.', {
        startup: 6,
        active: 14,
        damage: 118,
        velocityY: -13,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('dio_sonic_wing', 'Musca Wing Buzz', 'Fires rapid buzzing shockwaves.', 'feather_slash', 'diamond_dust', {
        count: 4,
        damage: 26,
      }),
      makeStrike('dio_sting_dash', 'Swarm Dive', 'QCB', 'comet_dash', 'Fast cross-arena dart strike.', {
        startup: 8,
        active: 11,
        damage: 102,
        dashDistance: 195,
      }),
    ],
    superMove: makeSuper('dio_super', 'Abyssal Dead End Fly', '#94a3b8', 'feather_slash', 'aurora_execution', 'Relentless high-altitude Musca dive storm.', {
      count: 10,
      damage: 31,
    }),
  },

  jamian: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.6 },
    specials: [
      makeProjectileBarrage('jamian_black_wing_shaft', 'Black Wing Shaft', 'Summons a murder of razor crow feathers.', 'feather_slash', 'ryu_sei_ken', {
        count: 5,
        damage: 24,
        slowFrames: 90,
      }),
      makeStrike('jamian_feather_bind', 'Crow Flock Swarm', 'QCB', 'kalitso_ring', 'Encircles the opponent in blinding feathers.', {
        damage: 88,
        range: 250,
        slowFrames: 110,
      }),
      makeStrike('jamian_beak_dive', 'Raven Swoop', 'DP', 'suisei_ken', 'Diving aerial claw slash.', {
        startup: 6,
        active: 13,
        damage: 110,
        velocityY: -12,
        invincibleWindow: [1, 9],
      }),
    ],
    superMove: makeSuper('jamian_super', 'Abyssal Black Wing Shaft', '#6b7280', 'feather_slash', 'seiya_super', 'Sky-darkening storm of razor crow feathers.', {
      count: 13,
      damage: 26,
      slowFrames: 140,
    }),
  },

  babel: {
    statMods: { walkSpeedForward: 4.6, walkSpeedBackward: 4.2 },
    specials: [
      makeProjectileBarrage('babel_photia_rouphihtra', 'Photia Rouphihtra', 'Unleashes scorching Centaurus fireballs.', 'fire_storm', 'ryu_sei_ken', {
        count: 4,
        damage: 30,
      }),
      makeStrike('babel_flame_pillar', 'Crimson Flame Vortex', 'DP', 'sho_ryu_ha', 'Erupting fire pillar anti-air.', {
        startup: 6,
        active: 14,
        damage: 120,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
      makeStrike('babel_cinder_burst', 'Cinder Guard Crush', 'QCB', 'comet_dash', 'Explosive flame palm that breaks guard.', {
        startup: 10,
        active: 10,
        damage: 106,
        dashDistance: 145,
        breaksGuard: true,
      }),
    ],
    superMove: makeSuper('babel_super', 'Infernal Photia Rouphihtra', '#f97316', 'fire_storm', 'seiya_super', 'Hellfire inferno engulfing the arena.', {
      count: 12,
      damage: 30,
    }),
  },

  asterion: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('asterion_million_ghost', 'Million Ghost Attack', 'Creates illusionary doubles firing psychic strikes.', 'spirit_wisp', 'ryu_sei_ken', {
        count: 5,
        damage: 25,
      }),
      makeStrike('asterion_mind_read', 'Mind Read Counter', 'QCB', 'dragon_shield', 'Anticipates the opponent’s next strike for an instant counter.', {
        startup: 3,
        active: 20,
        damage: 0,
        isParry: true,
        parryCounterDamage: 126,
      }),
      makeStrike('asterion_phantom_rise', 'Phantom Hound Strike', 'DP', 'suisei_ken', 'Teleporting uppercut feint.', {
        startup: 7,
        active: 12,
        damage: 114,
        velocityY: -11.5,
        teleportAttack: true,
      }),
    ],
    superMove: makeSuper('asterion_super', 'Illusionary Million Ghosts', '#cbd5e1', 'spirit_wisp', 'seiya_super', 'Telepathic mirage barrage from all angles.', {
      count: 12,
      damage: 29,
    }),
  },

  moses: {
    statMods: { walkSpeedForward: 4.1, walkSpeedBackward: 3.6 },
    specials: [
      makeStrike('moses_kaitos_spouting', 'Kaitos Spouting Bomber', 'QCF', 'dragon_flight', 'Massive upward throw that sends the opponent flying.', {
        startup: 10,
        active: 9,
        damage: 138,
        range: 148,
        isCommandGrab: true,
        launchY: -14,
      }),
      makeStrike('moses_whale_breach', 'Tidal Breach Lariat', 'DP', 'sho_ryu_ha', 'Armored crashing shoulder blow.', {
        startup: 8,
        active: 12,
        damage: 122,
        velocityY: -11,
        armorFrames: [2, 10],
      }),
      makeProjectileBarrage('moses_tidal_wave', 'Cetus Surge', 'Sends pressurized ocean waves.', 'shockwave', 'ryu_sei_ken', {
        motion: 'QCB',
        count: 3,
        damage: 34,
      }),
    ],
    superMove: makeSuper('moses_super', 'Abyssal Kaitos Bomber', '#0ea5e9', 'shockwave', 'shiryu_super', 'Crushing whale-breach barrage.', {
      meleeDash: 240,
      damage: 92,
    }),
  },

  // === 12 GOLD SAINTS (+ DIVINE GOLD VARIANTS) ===
  mu: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.25 },
    specials: [
      makeStrike('mu_crystal_wall', 'Crystal Wall', 'QCB', 'rolling_defense', 'Psychic diamond barrier that reflects all projectiles and counters melee pressure.', {
        startup: 4,
        active: 24,
        damage: 42,
        totalHits: 3,
        multiHitInterval: 7,
        reflectsProjectiles: true,
        isParry: true,
        parryCounterDamage: 125,
      }),
      makeProjectileBarrage('mu_starlight_extinction', 'Starlight Extinction', 'Floods the screen with blinding cosmic starlight.', 'starlight_ring', 'ryu_sei_ken', {
        count: 5,
        damage: 30,
        slowFrames: 75,
      }),
      makeStrike('mu_psychic_teleport', 'Aries Teleport Strike', 'DP', 'thunder_wave', 'Teleports behind the foe and strikes with telekinetic force.', {
        startup: 8,
        active: 10,
        damage: 120,
        teleportAttack: true,
        trackingStrike: true,
      }),
    ],
    superMove: makeSuper('mu_super', 'Stardust Revolution', '#e879f9', 'starlight_ring', 'seiya_super', 'Collapses the cosmos into a torrent of golden starlight.', {
      count: 15,
      damage: 27,
      cameraZoom: 1.46,
    }),
  },

  aldebaran: {
    statMods: { walkSpeedForward: 4.0, walkSpeedBackward: 3.4, cosmoGainMultiplier: 1.1 },
    specials: [
      makeStrike('aldebaran_great_horn', 'Great Horn', 'QCF', 'sho_ryu_ha', 'Iaijutsu stance golden shockwave with hyper armor.', {
        startup: 12,
        active: 12,
        damage: 145,
        armorFrames: [2, 14],
        dashDistance: 175,
        breaksGuard: true,
      }),
      makeStrike('aldebaran_taurus_ram', 'Golden Bull Charge', 'DP', 'dragon_flight', 'Armored rising bull tackle.', {
        startup: 8,
        active: 13,
        damage: 128,
        velocityY: -11,
        armorFrames: [2, 11],
      }),
      makeStrike('aldebaran_earth_slam', 'Titan’s Throw', 'QCB', 'dragon_flight', 'Unblockable command grab slam.', {
        startup: 9,
        active: 8,
        damage: 155,
        range: 150,
        isCommandGrab: true,
      }),
    ],
    superMove: makeSuper('aldebaran_super', 'Supreme Great Horn', '#f59e0b', 'shockwave', 'shiryu_super', 'Shatters the earth with pure Seventh Sense Taurus might.', {
      meleeDash: 280,
      damage: 104,
      breaksGuard: true,
      cameraZoom: 1.46,
    }),
  },

  saga: {
    statMods: { walkSpeedForward: 5.2, walkSpeedBackward: 4.6, cosmoGainMultiplier: 1.25 },
    specials: [
      makeProjectileBarrage('saga_another_dimension', 'Another Dimension', 'Tears open dimensional rifts that distort enemy movement.', 'starlight_ring', 'ryu_sei_ken', {
        count: 4,
        damage: 34,
        slowFrames: 110,
      }),
      makeStrike('saga_genro_maou_ken', 'Genro Maou Ken', 'QCB', 'comet_dash', 'Demonic mind-illusion strike that shatters guard and slows foe.', {
        startup: 9,
        active: 11,
        damage: 105,
        dashDistance: 165,
        breaksGuard: true,
        slowFrames: 120,
      }),
      makeStrike('saga_gemini_flash', 'Gemini Sovereign Ascent', 'DP', 'suisei_ken', 'Invincible golden-void uppercut.', {
        startup: 5,
        active: 14,
        damage: 128,
        velocityY: -12.5,
        invincibleWindow: [1, 11],
      }),
    ],
    superMove: makeSuper('saga_super', 'Galaxian Explosion', '#a855f7', 'solar_flare', 'seiya_super', 'Detonates galaxies with crushing cosmic force!', {
      count: 14,
      damage: 30,
      cameraZoom: 1.5,
    }),
  },

  deathmask: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.4, cosmoGainMultiplier: 1.15 },
    specials: [
      makeProjectileBarrage('deathmask_sekishiki', 'Sekishiki Meikai Ha', 'Releases ghostly underworld flames that drain strength.', 'spirit_wisp', 'ryu_sei_ken', {
        count: 4,
        damage: 31,
        poisonFrames: 160,
      }),
      makeStrike('deathmask_spirit_grasp', 'Yomotsu Soul Rip', 'QCB', 'dragon_flight', 'Unblockable underworld soul slam.', {
        startup: 10,
        active: 8,
        damage: 138,
        range: 148,
        isCommandGrab: true,
      }),
      makeStrike('deathmask_hell_rise', 'Cancer Phantom Ascent', 'DP', 'sho_ryu_ha', 'Rising spectral soul eruption.', {
        startup: 6,
        active: 13,
        damage: 120,
        velocityY: -12,
        invincibleWindow: [1, 9],
      }),
    ],
    superMove: makeSuper('deathmask_super', 'Grand Sekishiki Meikai Ha', '#6366f1', 'spirit_wisp', 'shiryu_super', 'Opens the gates to the Hill of Yomotsu.', {
      count: 11,
      damage: 34,
      poisonFrames: 200,
      cameraZoom: 1.44,
    }),
  },

  aiolia: {
    statMods: { walkSpeedForward: 5.8, walkSpeedBackward: 4.9, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('aiolia_lightning_plasma', 'Lightning Plasma', 'Fires a blinding 100-million-punch web of golden lightning.', 'lightning', 'thunder_wave', {
        startup: 9,
        count: 6,
        interval: 2,
        speedX: 18,
        damage: 23,
      }),
      makeStrike('aiolia_lightning_bolt', 'Lightning Bolt', 'DP', 'suisei_ken', 'Single devastating golden fist at light speed.', {
        startup: 6,
        active: 12,
        damage: 132,
        dashDistance: 170,
        breaksGuard: true,
        invincibleWindow: [1, 8],
      }),
      makeStrike('aiolia_leo_fang', 'Leo Fang Flash', 'QCB', 'comet_dash', 'Lightspeed dash strike.', {
        startup: 7,
        active: 10,
        damage: 108,
        dashDistance: 215,
      }),
    ],
    superMove: makeSuper('aiolia_super', 'Supreme Lightning Plasma', '#facc15', 'lightning', 'seiya_super', 'Fills the entire Sanctuary with lightspeed golden beams.', {
      count: 16,
      interval: 2,
      speedX: 19,
      damage: 25,
      cameraZoom: 1.46,
    }),
  },

  shaka: {
    statMods: { walkSpeedForward: 4.6, walkSpeedBackward: 4.6, cosmoGainMultiplier: 1.35 },
    specials: [
      makeStrike('shaka_khan', 'Ohm & Khan Barrier', 'QCB', 'rolling_defense', 'Sacred golden mantra dome reflecting every projectile.', {
        startup: 4,
        active: 24,
        damage: 44,
        totalHits: 3,
        multiHitInterval: 7,
        reflectsProjectiles: true,
        isParry: true,
        parryCounterDamage: 128,
      }),
      makeProjectileBarrage('shaka_rikudo', 'Rikudo Rinne', 'Manifests the Six Realms of Samsara to crush enemy spirit.', 'starlight_ring', 'ryu_sei_ken', {
        count: 5,
        damage: 30,
        slowFrames: 110,
      }),
      makeStrike('shaka_tenma_kofuku', 'Tenma Kofuku', 'DP', 'thunder_wave', 'Golden lotus enlightenment blast tracking across the arena.', {
        startup: 10,
        active: 12,
        damage: 136,
        range: 340,
        trackingStrike: true,
      }),
    ],
    superMove: makeSuper('shaka_super', 'Tenbu Horin', '#fde047', 'starlight_ring', 'seiya_super', 'Opens Shaka’s eyes, stripping the opponent’s senses in an inescapable nirvana!', {
      count: 16,
      damage: 26,
      slowFrames: 180,
      breaksGuard: true,
      cameraZoom: 1.5,
    }),
  },

  dohko: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.5, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('dohko_sho_ryu', 'Rozan Sho Ryu Ha', 'Unleashes the original Rozan Rising Dragon wave.', 'dragon_wave', 'sho_ryu_ha', {
        count: 4,
        damage: 34,
      }),
      makeStrike('dohko_libra_shield', 'Libra Gold Shield', 'QCB', 'dragon_shield', 'Master-level golden shield parry.', {
        startup: 3,
        active: 19,
        damage: 0,
        isParry: true,
        parryCounterDamage: 134,
        reflectsProjectiles: true,
      }),
      makeStrike('dohko_tiger_dragon', 'Rozan Ryu Hi Sho', 'DP', 'dragon_flight', 'Invincible twin-tiger and dragon ascent.', {
        startup: 5,
        active: 14,
        damage: 128,
        velocityY: -12.5,
        invincibleWindow: [1, 11],
      }),
    ],
    superMove: makeSuper('dohko_super', 'Rozan Hyaku Ryu Ha', '#10b981', 'hundred_dragons', 'shiryu_super', 'Summons One Hundred Golden-Emerald Dragons!', {
      count: 12,
      damage: 34,
      cameraZoom: 1.46,
    }),
  },

  milo: {
    statMods: { walkSpeedForward: 5.5, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('milo_scarlet_needle', 'Scarlet Needle', 'Pierces nerves with crimson light-speed needles, inflicting lingering sting.', 'scarlet_needle', 'ryu_sei_ken', {
        count: 5,
        interval: 3,
        speedX: 18,
        damage: 25,
        poisonFrames: 180,
      }),
      makeStrike('milo_restriction', 'Restriction', 'QCB', 'kalitso_ring', 'Paralyzes the opponent’s nervous system with psychic waves.', {
        startup: 8,
        active: 10,
        damage: 90,
        range: 270,
        freezeFrames: 68,
        slowFrames: 120,
      }),
      makeStrike('milo_needle_dash', 'Crimson Scorpion Pierce', 'DP', 'aurora_thunder', 'Piercing scarlet dash thrust.', {
        startup: 6,
        active: 12,
        damage: 124,
        dashDistance: 185,
        poisonFrames: 140,
      }),
    ],
    superMove: makeSuper('milo_super', 'Scarlet Needle: Antares', '#fb7185', 'scarlet_needle', 'seiya_super', 'Fires all fifteen Scarlet Needles culminating in Antares!', {
      count: 15,
      interval: 2,
      damage: 26,
      poisonFrames: 240,
      cameraZoom: 1.48,
    }),
  },

  aiolos: {
    statMods: { walkSpeedForward: 5.6, walkSpeedBackward: 4.9, cosmoGainMultiplier: 1.25 },
    specials: [
      makeProjectileBarrage('aiolos_atomic_thunderbolt', 'Atomic Thunderbolt', 'Unleashes explosive golden orbs of Sagittarius Cosmo.', 'lightning', 'ryu_sei_ken', {
        count: 5,
        damage: 28,
      }),
      makeStrike('aiolos_golden_dash', 'Sagittarius Wing Charge', 'QCB', 'comet_dash', 'Winged golden blitz strike.', {
        startup: 8,
        active: 12,
        damage: 118,
        dashDistance: 215,
      }),
      makeStrike('aiolos_sky_bolt', 'Heavenly Thunderbolt', 'DP', 'suisei_ken', 'Invincible rising golden punch.', {
        startup: 5,
        active: 13,
        damage: 126,
        velocityY: -12.8,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('aiolos_super', 'Golden Arrow of Sagittarius', '#fde047', 'arrow', 'seiya_super', 'Draws the Golden Bow to pierce through any darkness!', {
      count: 12,
      speedX: 20,
      damage: 34,
      breaksGuard: true,
      cameraZoom: 1.48,
    }),
  },

  shura: {
    statMods: { walkSpeedForward: 5.4, walkSpeedBackward: 4.7, cosmoGainMultiplier: 1.15 },
    specials: [
      makeStrike('shura_excalibur', 'Excalibur', 'QCF', 'blade_slash', 'Sacred sword-hand slash that cleaves straight through enemy guard!', {
        startup: 8,
        active: 10,
        damage: 128,
        range: 210,
        breaksGuard: true,
        dashDistance: 145,
      }),
      makeStrike('shura_jumping_stone', 'Jumping Stone', 'QCB', 'dragon_flight', 'Parry-counter throw flipping attackers violently.', {
        startup: 4,
        active: 18,
        damage: 0,
        isParry: true,
        parryCounterDamage: 135,
      }),
      makeStrike('shura_sky_cleave', 'Excalibur Rising Slash', 'DP', 'blade_slash', 'Invincible vertical blade uppercut.', {
        startup: 5,
        active: 13,
        damage: 126,
        velocityY: -12.5,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('shura_super', 'Excalibur X-Slash', '#34d399', 'blade_slash', 'shiryu_super', 'Cross-dimensional twin Excalibur slashes.', {
      meleeDash: 265,
      damage: 98,
      breaksGuard: true,
      cameraZoom: 1.46,
    }),
  },

  camus: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.7, cosmoGainMultiplier: 1.25 },
    specials: [
      makeProjectileBarrage('camus_diamond_dust', 'Diamond Dust', 'Master-level absolute cold wave freezing enemies on impact.', 'ice_crystal', 'diamond_dust', {
        count: 5,
        damage: 28,
        freezeFrames: 55,
      }),
      makeStrike('camus_freezing_coffin', 'Freezing Coffin', 'QCB', 'kalitso_ring', 'Encases opponents in eternal sanctuary ice.', {
        startup: 9,
        active: 10,
        damage: 105,
        range: 260,
        freezeFrames: 95,
      }),
      makeStrike('camus_aurora_rise', 'Aquarius Glacier Burst', 'DP', 'aurora_thunder', 'Rising sub-zero ice spire.', {
        startup: 6,
        active: 13,
        damage: 124,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('camus_super', 'Aurora Execution', '#38bdf8', 'aurora_execution', 'aurora_execution', 'True Absolute Zero (-273.15°C) torrent!', {
      count: 11,
      damage: 34,
      freezeFrames: 36,
      cameraZoom: 1.48,
    }),
  },

  aphrodite: {
    statMods: { walkSpeedForward: 4.9, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('aphrodite_royal_demon', 'Royal Demon Rose', 'Scatters crimson poisoned roses that drain vitality.', 'rose_red', 'rose_vine', {
        count: 5,
        damage: 25,
        poisonFrames: 210,
      }),
      makeStrike('aphrodite_piranha_rose', 'Piranha Rose', 'QCF', 'rose_vine', 'Black thorny roses that devour enemy armor and break guard.', {
        startup: 9,
        active: 11,
        damage: 118,
        range: 260,
        trackingStrike: true,
        breaksGuard: true,
      }),
      makeStrike('aphrodite_bloody_rose', 'Bloody Rose Guard', 'QCB', 'rolling_defense', 'Swirling crimson petals reflecting projectiles.', {
        startup: 4,
        active: 20,
        damage: 38,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
    ],
    superMove: makeSuper('aphrodite_super', 'Bloody Rose Requiem', '#f43f5e', 'rose_white', 'rose_vine', 'Fires the lethal White Bloody Rose straight to the enemy’s heart.', {
      count: 14,
      damage: 28,
      poisonFrames: 240,
      breaksGuard: true,
      cameraZoom: 1.46,
    }),
  },

  // === ASGARD GOD WARRIORS ===
  thor: {
    statMods: { walkSpeedForward: 3.9, walkSpeedBackward: 3.4 },
    specials: [
      makeStrike('thor_mjolnir_hammer', 'Mjolnir Hammer', 'QCF', 'sho_ryu_ha', 'Armored twin-axe shockwave smash.', {
        startup: 12,
        active: 12,
        damage: 140,
        armorFrames: [2, 13],
        dashDistance: 150,
      }),
      makeStrike('thor_titanic_hercules', 'Titanic Hercules', 'QCB', 'dragon_flight', 'Massive overhead command slam.', {
        startup: 10,
        active: 8,
        damage: 152,
        range: 152,
        isCommandGrab: true,
      }),
      makeProjectileBarrage('thor_axe_wave', 'Phecda Twin Crescent', 'Hurls golden axe wind blades.', 'blade_slash', 'ryu_sei_ken', {
        motion: 'DP',
        count: 2,
        damage: 55,
      }),
    ],
    superMove: makeSuper('thor_super', 'Titan Mjolnir Tempest', '#a855f7', 'lightning', 'shiryu_super', 'Colossal Asgardian thunder strike.', {
      meleeDash: 260,
      damage: 100,
      breaksGuard: true,
    }),
  },

  fenrir: {
    statMods: { walkSpeedForward: 6.0, walkSpeedBackward: 5.0 },
    specials: [
      makeStrike('fenrir_wolf_cruelty', 'Wolf Cruelty Claw', 'QCF', 'comet_dash', 'Ferocious tearing wolf rush.', {
        startup: 7,
        active: 13,
        damage: 108,
        totalHits: 3,
        multiHitInterval: 4,
        dashDistance: 215,
      }),
      makeStrike('fenrir_fang_leap', 'Alioth Pack Leap', 'DP', 'suisei_ken', 'Invincible leaping wolf slash.', {
        startup: 5,
        active: 12,
        damage: 116,
        velocityY: -13,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('fenrir_pack_howl', 'Northern Pack Fang', 'Launches frost-claw slashes.', 'ice_crystal', 'diamond_dust', {
        motion: 'QCB',
        count: 4,
        damage: 27,
      }),
    ],
    superMove: makeSuper('fenrir_super', 'Northern Murder Wolf Claw', '#60a5fa', 'blade_slash', 'seiya_super', 'Relentless wolf-pack claw frenzy.', {
      count: 13,
      damage: 28,
    }),
  },

  hagen: {
    statMods: { walkSpeedForward: 4.9, walkSpeedBackward: 4.5 },
    specials: [
      makeProjectileBarrage('hagen_universe_freezing', 'Universe Freezing', 'Blasts glacial frost waves.', 'ice_crystal', 'diamond_dust', {
        count: 4,
        damage: 28,
        freezeFrames: 45,
      }),
      makeStrike('hagen_great_ardent', 'Great Ardent Pressure', 'DP', 'sho_ryu_ha', 'Erupts magma-hot Asgard flame upward.', {
        startup: 6,
        active: 14,
        damage: 126,
        velocityY: -12,
        invincibleWindow: [1, 9],
      }),
      makeStrike('hagen_dual_burst', 'Ice & Magma Clash', 'QCB', 'comet_dash', 'Surging elemental rush breaking guard.', {
        startup: 9,
        active: 11,
        damage: 110,
        dashDistance: 170,
        breaksGuard: true,
      }),
    ],
    superMove: makeSuper('hagen_super', 'Merak Magma & Frost Storm', '#f97316', 'fire_storm', 'aurora_execution', 'Fuses blazing magma and absolute cold.', {
      count: 12,
      damage: 32,
      freezeFrames: 24,
    }),
  },

  mime: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.25 },
    specials: [
      makeStrike('mime_stringer_requiem', 'Stringer Requiem', 'QCF', 'harp_strings', 'Lethal musical lyre strings binding across mid-screen.', {
        damage: 66,
        range: 270,
        totalHits: 2,
        multiHitInterval: 5,
        slowFrames: 95,
      }),
      makeStrike('mime_illusion_harp', 'Benetnasch Mirage', 'QCB', 'rolling_defense', 'Illusionary lyre barrier reflecting projectiles.', {
        startup: 4,
        active: 20,
        damage: 36,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
      makeStrike('mime_sonic_chord', 'Phantom Chord', 'DP', 'harp_strings', 'Tracking light-speed string strike.', {
        damage: 128,
        range: 310,
        trackingStrike: true,
      }),
    ],
    superMove: makeSuper('mime_super', 'Final Stringer Requiem', '#f43f5e', 'harp_wave', 'harp_strings', 'Fatal golden-crimson melody tearing the opponent apart.', {
      count: 15,
      damage: 25,
      slowFrames: 140,
    }),
  },

  alberich: {
    statMods: { walkSpeedForward: 4.7, walkSpeedBackward: 4.6, cosmoGainMultiplier: 1.2 },
    specials: [
      makeStrike('alberich_amethyst_shield', 'Amethyst Shield', 'QCB', 'kalitso_ring', 'Encases enemies inside an amethyst crystal coffin.', {
        startup: 9,
        active: 10,
        damage: 102,
        range: 250,
        freezeFrames: 82,
      }),
      makeStrike('alberich_flame_sword', 'Sword of Fire', 'DP', 'blade_slash', 'Guard-breaking flaming blade slash.', {
        startup: 7,
        active: 12,
        damage: 126,
        breaksGuard: true,
        dashDistance: 140,
      }),
      makeProjectileBarrage('alberich_nature_unity', 'Nature Unity', 'Commands forest spirits and amethyst shards.', 'ice_crystal', 'diamond_dust', {
        count: 4,
        damage: 28,
      }),
    ],
    superMove: makeSuper('alberich_super', 'Grand Nature Unity', '#a855f7', 'ice_crystal', 'aurora_execution', 'Shattering amethyst storm.', {
      count: 12,
      damage: 31,
      freezeFrames: 26,
    }),
  },

  syd: {
    statMods: { walkSpeedForward: 5.5, walkSpeedBackward: 4.8 },
    specials: [
      makeStrike('syd_viking_tiger', 'Viking Tiger Claw', 'QCF', 'aurora_thunder', 'Freezing tiger-claw slash.', {
        startup: 8,
        active: 11,
        damage: 118,
        dashDistance: 170,
        freezeFrames: 36,
      }),
      makeProjectileBarrage('syd_blue_impulse', 'Blue Impulse', 'Unleashes emerald-blue spheres of Mizar Cosmo.', 'cosmo_orb', 'diamond_dust', {
        motion: 'QCB',
        count: 4,
        damage: 29,
      }),
      makeStrike('syd_tiger_ascend', 'Mizar Fang Ascent', 'DP', 'aurora_thunder', 'Invincible rising frost claw.', {
        startup: 5,
        active: 12,
        damage: 118,
        velocityY: -12.5,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('syd_super', 'Supreme Blue Impulse', '#10b981', 'cosmo_orb', 'aurora_execution', 'Devastating Mizar frost spheres.', {
      count: 11,
      damage: 32,
      freezeFrames: 24,
    }),
  },

  bud: {
    statMods: { walkSpeedForward: 5.7, walkSpeedBackward: 5.0 },
    specials: [
      makeStrike('bud_shadow_tiger', 'Shadow Viking Tiger Claw', 'QCF', 'aurora_thunder', 'Phantom twin-claw strike emerging from Syd’s shadow.', {
        startup: 7,
        active: 11,
        damage: 122,
        teleportAttack: true,
      }),
      makeProjectileBarrage('bud_shadow_impulse', 'Alcor Shadow Impulse', 'Fires blinding silver-white frost spheres.', 'cosmo_orb', 'diamond_dust', {
        motion: 'QCB',
        count: 4,
        damage: 30,
      }),
      makeStrike('bud_alcor_rise', 'Alcor White Fang', 'DP', 'aurora_thunder', 'Invincible phantom claw uppercut.', {
        startup: 5,
        active: 12,
        damage: 120,
        velocityY: -12.5,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('bud_super', 'Twin Mizar & Alcor Impulse', '#e2e8f0', 'cosmo_orb', 'aurora_execution', 'Simultaneous twin-star shadow assault.', {
      count: 12,
      damage: 31,
      freezeFrames: 24,
    }),
  },

  siegfried: {
    statMods: { walkSpeedForward: 5.1, walkSpeedBackward: 4.5, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('siegfried_odin_sword', 'Odin Sword', 'Tears open the earth with golden dragon-slayer slashes.', 'blade_slash', 'blade_slash', {
        count: 4,
        damage: 35,
        breaksGuard: true,
      }),
      makeStrike('siegfried_dragon_bravest', 'Dragon Bravest Blizzard', 'DP', 'dragon_flight', 'Armored invincible two-headed dragon ascent.', {
        startup: 6,
        active: 14,
        damage: 136,
        velocityY: -12.8,
        armorFrames: [2, 12],
        invincibleWindow: [1, 8],
      }),
      makeStrike('siegfried_nibelung_guard', 'Immortal Fafnir Guard', 'QCB', 'dragon_shield', 'Invulnerable dragon-blood counter.', {
        startup: 3,
        active: 18,
        damage: 0,
        isParry: true,
        parryCounterDamage: 140,
      }),
    ],
    superMove: makeSuper('siegfried_super', 'Supreme Dragon Bravest Blizzard', '#38bdf8', 'hundred_dragons', 'shiryu_super', 'Unleashes the full might of Asgard’s greatest hero!', {
      count: 12,
      damage: 35,
      breaksGuard: true,
      cameraZoom: 1.48,
    }),
  },

  hilda: {
    statMods: { walkSpeedForward: 4.5, walkSpeedBackward: 4.6, cosmoGainMultiplier: 1.3 },
    specials: [
      makeStrike('hilda_nibelung_ring', 'Nibelung Ring Curse', 'DP', 'thunder_wave', 'Dark sovereign lightning beam tracking across the arena.', {
        startup: 10,
        active: 12,
        damage: 128,
        range: 340,
        trackingStrike: true,
        slowFrames: 110,
      }),
      makeStrike('hilda_polaris_barrier', 'Polaris Sovereign Ward', 'QCB', 'rolling_defense', 'Imperial Cosmo shield reflecting incoming projectiles.', {
        startup: 4,
        active: 22,
        damage: 40,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
      makeProjectileBarrage('hilda_arctic_decree', 'Arctic Spear Volley', 'Summons cursed golden spears.', 'spear_lance', 'ryu_sei_ken', {
        count: 5,
        damage: 27,
      }),
    ],
    superMove: makeSuper('hilda_super', 'Wrath of the Nibelung Ring', '#c026d3', 'starlight_ring', 'seiya_super', 'Channels Odin’s dark sovereignty into a cosmic storm.', {
      count: 15,
      damage: 27,
      slowFrames: 140,
      cameraZoom: 1.48,
    }),
  },

  frodi: {
    statMods: { walkSpeedForward: 5.4, walkSpeedBackward: 4.7 },
    specials: [
      makeStrike('frodi_wildschwein', 'Wildschwein', 'QCF', 'comet_dash', 'Sacred crimson-blade rush.', {
        startup: 8,
        active: 12,
        damage: 122,
        dashDistance: 190,
        breaksGuard: true,
      }),
      makeStrike('frodi_sieg_schwert', 'Sieg Schwert', 'DP', 'suisei_ken', 'Spinning invincible greatsword ascent.', {
        startup: 6,
        active: 13,
        damage: 126,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('frodi_gullinbursti', 'Gullinbursti Slash', 'Hurls flying golden sword arcs.', 'blade_slash', 'blade_slash', {
        motion: 'QCB',
        count: 4,
        damage: 30,
      }),
    ],
    superMove: makeSuper('frodi_super', 'Sovereign Wildschwein', '#ef4444', 'blade_slash', 'blade_slash', 'Sacred Asgardian greatsword barrage.', {
      count: 12,
      damage: 32,
      breaksGuard: true,
    }),
  },

  loki: {
    statMods: { walkSpeedForward: 5.3, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.3 },
    specials: [
      makeProjectileBarrage('loki_gungnir_spear', 'False Gungnir Spear', 'Hurls cursed crimson divine spears.', 'spear_lance', 'sho_ryu_ha', {
        count: 5,
        damage: 31,
        breaksGuard: true,
      }),
      makeStrike('loki_yggdrasil_root', 'Yggdrasil Serpent Bind', 'QCB', 'dragon_shield', 'Cursed counter absorbing attacks.', {
        startup: 4,
        active: 18,
        damage: 0,
        isParry: true,
        parryCounterDamage: 140,
      }),
      makeStrike('loki_deceit_warp', 'Trickster God Strike', 'DP', 'dragon_flight', 'Teleports behind foes with an inescapable slash.', {
        startup: 8,
        active: 12,
        damage: 132,
        teleportAttack: true,
      }),
    ],
    superMove: makeSuper('loki_super', 'Ragnarok Gungnir Cataclysm', '#dc2626', 'spear_lance', 'shiryu_super', 'Fires the False God Spear of Ragnarok!', {
      count: 12,
      damage: 36,
      breaksGuard: true,
      cameraZoom: 1.5,
    }),
  },

  // === POSEIDON GENERALS & EMPEROR ===
  bian: {
    statMods: { walkSpeedForward: 5.3, walkSpeedBackward: 4.7 },
    specials: [
      makeStrike('bian_rising_billows', 'Rising Billows', 'DP', 'suisei_ken', 'Supersonic air current pillar launching opponents skyward.', {
        startup: 6,
        active: 14,
        damage: 122,
        velocityY: -13.5,
        invincibleWindow: [1, 10],
      }),
      makeStrike('bian_god_breath', 'God Breath Air Wall', 'QCB', 'comet_dash', 'Cyclone gust wall reflecting and crushing foes.', {
        startup: 5,
        active: 18,
        damage: 105,
        reflectsProjectiles: true,
        dashDistance: 130,
      }),
      makeProjectileBarrage('bian_sea_gale', 'North Pacific Gale', 'Fires high-pressure air blades.', 'shockwave', 'ryu_sei_ken', {
        count: 4,
        damage: 29,
      }),
    ],
    superMove: makeSuper('bian_super', 'God Breath Tornado', '#06b6d4', 'shockwave', 'seiya_super', 'Devastating oceanic cyclone torrent.', {
      count: 12,
      damage: 32,
    }),
  },

  io: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.5, cosmoGainMultiplier: 1.15 },
    specials: [
      makeStrike('io_six_beasts', 'Six Beasts of Scylla', 'QCF', 'sho_ryu_ha', 'Unleashes Eagle Claw, Queen Bee, and Grizzly Bear in sequence.', {
        startup: 8,
        active: 16,
        damage: 44,
        totalHits: 3,
        multiHitInterval: 5,
        dashDistance: 175,
      }),
      makeStrike('io_vampire_bind', 'Vampire Inhale', 'QCB', 'dragon_flight', 'Command grapple draining life force.', {
        startup: 9,
        active: 8,
        damage: 136,
        range: 146,
        isCommandGrab: true,
      }),
      makeProjectileBarrage('io_queen_bee', 'Queen Bee Stinger', 'Fires venomous golden stingers.', 'scarlet_needle', 'ryu_sei_ken', {
        motion: 'DP',
        count: 4,
        damage: 26,
        poisonFrames: 140,
      }),
    ],
    superMove: makeSuper('io_super', 'Big Tornado of Scylla', '#f59e0b', 'shockwave', 'shiryu_super', 'Summons all Six Beasts inside an oceanic maelstrom!', {
      count: 11,
      damage: 33,
    }),
  },

  krishna: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.5, cosmoGainMultiplier: 1.2 },
    specials: [
      makeStrike('krishna_golden_lance', 'Flashing Lancer', 'QCF', 'sho_ryu_ha', 'Sacred Golden Spear thrust piercing straight through shields!', {
        startup: 9,
        active: 11,
        damage: 130,
        range: 225,
        breaksGuard: true,
        dashDistance: 160,
      }),
      makeStrike('krishna_maha_roshini', 'Maha Roshini', 'QCB', 'dragon_shield', 'Blinding chakra barrier parrying attacks and slowing foes.', {
        startup: 4,
        active: 20,
        damage: 0,
        isParry: true,
        parryCounterDamage: 135,
        slowFrames: 95,
      }),
      makeStrike('krishna_chakra_rise', 'Chrysaor Spear Ascent', 'DP', 'dragon_flight', 'Invincible spinning golden lance.', {
        startup: 6,
        active: 13,
        damage: 124,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('krishna_super', 'Kundalini Maha Roshini', '#fde047', 'cosmo_beam', 'shiryu_super', 'Awakens all seven Chakras in a blinding golden explosion!', {
      count: 12,
      damage: 34,
      breaksGuard: true,
      cameraZoom: 1.46,
    }),
  },

  kasa: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.9, cosmoGainMultiplier: 1.2 },
    specials: [
      makeStrike('kasa_salamander_shock', 'Salamander Shock', 'QCF', 'aurora_thunder', 'High-voltage ambush surge.', {
        startup: 8,
        active: 12,
        damage: 118,
        teleportAttack: true,
      }),
      makeStrike('kasa_phantom_lure', 'Heart Mirage Counter', 'QCB', 'kalitso_ring', 'Freezes deceived opponents in place.', {
        startup: 7,
        active: 12,
        damage: 96,
        range: 250,
        freezeFrames: 75,
      }),
      makeProjectileBarrage('kasa_volt_wave', 'Lyumnades Mirage Bolt', 'Fires deceptive shock orbs.', 'lightning', 'thunder_wave', {
        motion: 'DP',
        count: 4,
        damage: 28,
      }),
    ],
    superMove: makeSuper('kasa_super', 'Abyssal Salamander Shock', '#10b981', 'lightning', 'aurora_execution', 'Blinding mirage lightning torrent.', {
      count: 11,
      damage: 32,
      freezeFrames: 24,
    }),
  },

  isaak: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.7, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('isaak_aurora_borealis', 'Aurora Borealis', 'Siberian glacial wave inherited alongside Hyoga.', 'ice_crystal', 'diamond_dust', {
        count: 5,
        damage: 29,
        freezeFrames: 50,
      }),
      makeStrike('isaak_kraken_surge', 'Kraken Abyssal Crush', 'DP', 'aurora_thunder', 'Frozen rising ocean surge.', {
        startup: 6,
        active: 13,
        damage: 124,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
      makeStrike('isaak_ice_ring', 'Arctic Abyss Ring', 'QCB', 'kalitso_ring', 'Traps targets in deep-sea ice.', {
        startup: 8,
        active: 10,
        damage: 96,
        range: 255,
        freezeFrames: 82,
      }),
    ],
    superMove: makeSuper('isaak_super', 'Grand Aurora Borealis', '#0ea5e9', 'aurora_execution', 'aurora_execution', 'Deep-sea sub-zero cataclysm.', {
      count: 11,
      damage: 33,
      freezeFrames: 32,
    }),
  },

  sorrento: {
    statMods: { walkSpeedForward: 4.7, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.25 },
    specials: [
      makeProjectileBarrage('sorrento_dead_end_symphony', 'Dead End Symphony', 'Plays a lethal flute melody that drains stamina and slows foes.', 'harp_wave', 'harp_strings', {
        count: 5,
        damage: 27,
        slowFrames: 140,
      }),
      makeStrike('sorrento_sound_barrier', 'Siren Echo Barrier', 'QCB', 'rolling_defense', 'Harmonic resonance reflecting projectiles.', {
        startup: 4,
        active: 22,
        damage: 38,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
      makeStrike('sorrento_dead_end_climax', 'Dead End Climax', 'DP', 'harp_strings', 'Sonic piercing note hunting the target.', {
        damage: 132,
        range: 330,
        trackingStrike: true,
        breaksGuard: true,
      }),
    ],
    superMove: makeSuper('sorrento_super', 'Eternal Dead End Climax', '#f472b6', 'harp_wave', 'harp_strings', 'Symphonic waves shattering armor and senses alike!', {
      count: 15,
      damage: 27,
      slowFrames: 180,
      cameraZoom: 1.46,
    }),
  },

  kanon: {
    statMods: { walkSpeedForward: 5.4, walkSpeedBackward: 4.7, cosmoGainMultiplier: 1.25 },
    specials: [
      makeProjectileBarrage('kanon_golden_triangle', 'Golden Triangle', 'Banishes the opponent across the Atlantic Sea Triangle, slowing recovery.', 'starlight_ring', 'ryu_sei_ken', {
        count: 4,
        damage: 34,
        slowFrames: 115,
      }),
      makeStrike('kanon_phantom_strike', 'Sea Dragon Shadow', 'DP', 'suisei_ken', 'Teleports behind foes for a ruthless twin-soul uppercut.', {
        startup: 7,
        active: 12,
        damage: 128,
        teleportAttack: true,
      }),
      makeStrike('kanon_demon_fist', 'Dragon’s Temptation', 'QCB', 'comet_dash', 'Guard-shattering cosmic blow.', {
        startup: 9,
        active: 11,
        damage: 112,
        dashDistance: 175,
        breaksGuard: true,
      }),
    ],
    superMove: makeSuper('kanon_super', 'Sea Dragon Galaxian Explosion', '#3b82f6', 'solar_flare', 'seiya_super', 'Equals Saga’s Galaxian Explosion in devastating cosmic intensity!', {
      count: 14,
      damage: 31,
      cameraZoom: 1.5,
    }),
  },

  poseidon: {
    statMods: { walkSpeedForward: 4.9, walkSpeedBackward: 4.6, cosmoGainMultiplier: 1.35 },
    specials: [
      makeProjectileBarrage('poseidon_trident_tempest', 'Trident Storm', 'Summons golden tidal spears from the Marine Empire.', 'spear_lance', 'ryu_sei_ken', {
        count: 5,
        damage: 32,
        breaksGuard: true,
      }),
      makeStrike('poseidon_divine_reflect', 'Emperor’s Mirror Wave', 'QCB', 'comet_dash', 'Divine repulsion wave reflecting enemy attacks back violently.', {
        startup: 4,
        active: 22,
        damage: 120,
        reflectsProjectiles: true,
        isParry: true,
        parryCounterDamage: 148,
      }),
      makeStrike('poseidon_tidal_surge', 'Maelstrom Ascent', 'DP', 'suisei_ken', 'Rising trident lightning strike.', {
        startup: 6,
        active: 14,
        damage: 134,
        velocityY: -12.5,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('poseidon_super', 'Wrath of the Sea Emperor', '#0ea5e9', 'cosmo_beam', 'seiya_super', 'Unleashes the infinite abyssal tsunami of Julian Solo!', {
      count: 15,
      damage: 31,
      breaksGuard: true,
      cameraZoom: 1.52,
    }),
  },

  // === HADES ARC JUDGES & GODS ===
  radamanthys: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.3, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('rada_greatest_caution', 'Greatest Caution', 'Blasts explosive violet-crimson underworld shockwaves.', 'shockwave', 'sho_ryu_ha', {
        count: 5,
        damage: 31,
        breaksGuard: true,
      }),
      makeStrike('rada_wyvern_crush', 'Wyvern Armor Charge', 'DP', 'dragon_flight', 'Hyper-armored Judge smash.', {
        startup: 7,
        active: 13,
        damage: 134,
        velocityY: -12,
        armorFrames: [2, 12],
      }),
      makeStrike('rada_hell_throw', 'Underworld Verdict', 'QCB', 'dragon_flight', 'Unblockable command slam.', {
        startup: 10,
        active: 8,
        damage: 150,
        range: 148,
        isCommandGrab: true,
      }),
    ],
    superMove: makeSuper('rada_super', 'Supreme Greatest Caution', '#c026d3', 'shockwave', 'shiryu_super', 'Annihilating barrage from the Wyvern Judge of Hell!', {
      count: 12,
      damage: 35,
      breaksGuard: true,
      cameraZoom: 1.48,
    }),
  },

  minos: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.7, cosmoGainMultiplier: 1.25 },
    specials: [
      makeStrike('minos_cosmic_marionette', 'Cosmic Marionettion', 'DP', 'harp_strings', 'Ensnares opponents in invisible puppet strings, locking and slamming them!', {
        startup: 9,
        active: 12,
        damage: 126,
        range: 320,
        trackingStrike: true,
        freezeFrames: 68,
      }),
      makeStrike('minos_puppet_ward', 'Griffon Thread Guard', 'QCB', 'rolling_defense', 'Invisible thread veil reflecting projectiles.', {
        startup: 4,
        active: 22,
        damage: 40,
        totalHits: 3,
        multiHitInterval: 6,
        reflectsProjectiles: true,
      }),
      makeStrike('minos_thread_lash', 'Marionette Snap', 'QCF', 'harp_strings', 'Long-range spectral thread lash.', {
        damage: 72,
        range: 270,
        totalHits: 2,
        multiHitInterval: 5,
      }),
    ],
    superMove: makeSuper('minos_super', 'Grand Cosmic Marionettion', '#818cf8', 'harp_wave', 'harp_strings', 'Twists the foe’s body into total submission!', {
      count: 15,
      damage: 27,
      freezeFrames: 30,
      cameraZoom: 1.48,
    }),
  },

  aiacos: {
    statMods: { walkSpeedForward: 5.7, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.2 },
    specials: [
      makeStrike('aiacos_garuda_flap', 'Garuda Flap', 'QCF', 'comet_dash', 'Launches the target high before slamming them onto the X mark.', {
        startup: 8,
        active: 12,
        damage: 130,
        dashDistance: 195,
        launchY: -13.5,
      }),
      makeStrike('aiacos_galactic_illusion', 'Galactic Illusion', 'DP', 'suisei_ken', 'Dazzling eye-crest shockwave erupting upward.', {
        startup: 6,
        active: 13,
        damage: 128,
        velocityY: -12.8,
        invincibleWindow: [1, 10],
      }),
      makeProjectileBarrage('aiacos_black_gale', 'Garuda Flame Gale', 'Fires purple underworld shockwaves.', 'feather_slash', 'ryu_sei_ken', {
        motion: 'QCB',
        count: 4,
        damage: 30,
      }),
    ],
    superMove: makeSuper('aiacos_super', 'Cataclysmic Galactic Illusion', '#a855f7', 'fire_storm', 'seiya_super', 'Scorching Underworld eye storm!', {
      count: 13,
      damage: 31,
      cameraZoom: 1.48,
    }),
  },

  thanatos: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.35 },
    specials: [
      makeProjectileBarrage('thanatos_terrible_providence', 'Terrible Providence', 'Unleashes deathly cosmic judgment across the arena.', 'spirit_wisp', 'ryu_sei_ken', {
        count: 5,
        damage: 34,
        breaksGuard: true,
      }),
      makeStrike('thanatos_death_warp', 'God of Death Ambush', 'DP', 'suisei_ken', 'Instant divine teleport strike.', {
        startup: 7,
        active: 12,
        damage: 136,
        teleportAttack: true,
      }),
      makeStrike('thanatos_mortal_curse', 'Elysian Execution', 'QCB', 'comet_dash', 'Lethal necrotic burst.', {
        startup: 9,
        active: 11,
        damage: 120,
        dashDistance: 175,
        poisonFrames: 200,
      }),
    ],
    superMove: makeSuper('thanatos_super', 'Divine Terrible Providence', '#94a3b8', 'solar_flare', 'seiya_super', 'Judgment of the Twin God of Death!', {
      count: 14,
      damage: 33,
      breaksGuard: true,
      cameraZoom: 1.52,
    }),
  },

  hypnos: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.35 },
    specials: [
      makeStrike('hypnos_eternal_drowsiness', 'Eternal Drowsiness', 'QCB', 'kalitso_ring', 'Plunges the opponent into deep cosmic slumber!', {
        startup: 8,
        active: 12,
        damage: 108,
        range: 280,
        freezeFrames: 95,
        slowFrames: 180,
      }),
      makeProjectileBarrage('hypnos_dream_mist', 'Hypnotic Elysium Mist', 'Fires slumbrous golden waves.', 'poison_mist', 'diamond_dust', {
        count: 4,
        damage: 30,
        slowFrames: 150,
      }),
      makeStrike('hypnos_slumber_rise', 'Twin God Ascent', 'DP', 'aurora_thunder', 'Serene invincible counter-rise.', {
        startup: 6,
        active: 13,
        damage: 128,
        velocityY: -12,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('hypnos_super', 'Infinite Eternal Drowsiness', '#fbbf24', 'starlight_ring', 'aurora_execution', 'Seals the opponent inside timeless Elysian sleep!', {
      count: 12,
      damage: 34,
      freezeFrames: 40,
      slowFrames: 220,
      cameraZoom: 1.52,
    }),
  },

  hades: {
    statMods: { walkSpeedForward: 5.1, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.4 },
    specials: [
      makeStrike('hades_invisible_sword', 'Sword of Hades', 'QCF', 'blade_slash', 'Dark divine blade slash that pierces armor and inflicts curse.', {
        startup: 8,
        active: 12,
        damage: 142,
        range: 230,
        breaksGuard: true,
        dashDistance: 170,
        poisonFrames: 180,
      }),
      makeStrike('hades_greatest_eclipse', 'Greatest Eclipse Counter', 'QCB', 'dragon_shield', 'Absolute underworld barrier reflecting and punishing every assault.', {
        startup: 3,
        active: 22,
        damage: 0,
        isParry: true,
        parryCounterDamage: 155,
        reflectsProjectiles: true,
      }),
      makeStrike('hades_underworld_warp', 'Emperor of Death Strike', 'DP', 'dragon_flight', 'Teleports through shadow to cleave upward.', {
        startup: 7,
        active: 13,
        damage: 138,
        teleportAttack: true,
        velocityY: -11,
      }),
    ],
    superMove: makeSuper('hades_super', 'Greatest Eclipse Judgment', '#7c3aed', 'solar_flare', 'shiryu_super', 'Aligns all nine planets into eternal darkness to erase all life!', {
      count: 14,
      damage: 34,
      breaksGuard: true,
      cameraZoom: 1.55,
    }),
  },

  // === OMEGA ===
  kouga: {
    statMods: { walkSpeedForward: 5.9, walkSpeedBackward: 4.9, cosmoGainMultiplier: 1.2 },
    specials: [
      makeProjectileBarrage('kouga_ryu_sei', 'Pegasus Senko Ken', 'Fires radiant Light-Cosmo meteors.', 'cosmo_orb', 'ryu_sei_ken', {
        count: 6,
        interval: 3,
        damage: 24,
      }),
      makeStrike('kouga_suisei', 'Pegasus Suisei Ken (Omega)', 'DP', 'suisei_ken', 'Invincible shining meteor uppercut.', {
        startup: 5,
        active: 14,
        damage: 124,
        velocityY: -13,
        invincibleWindow: [1, 10],
      }),
      makeStrike('kouga_flash_dash', 'Light-Speed Blitz', 'QCB', 'comet_dash', 'Sudden radiant flash rush.', {
        startup: 7,
        active: 11,
        damage: 108,
        dashDistance: 215,
      }),
    ],
    superMove: makeSuper('kouga_super', 'Omega Pegasus Ryusei Ken', '#fde047', 'solar_flare', 'seiya_super', 'Burns Omega Light Cosmo into a blinding comet!', {
      count: 13,
      damage: 30,
      cameraZoom: 1.46,
    }),
  },

  mars: {
    statMods: { walkSpeedForward: 4.9, walkSpeedBackward: 4.4, cosmoGainMultiplier: 1.3 },
    specials: [
      makeProjectileBarrage('mars_ruber_sidus', 'Ruber Sidus Storm', 'Launches volcanic dark-fire meteors.', 'fire_storm', 'sho_ryu_ha', {
        count: 5,
        damage: 32,
        breaksGuard: true,
      }),
      makeStrike('mars_god_armor', 'Planet of War Surge', 'DP', 'dragon_flight', 'Hyper-armored crimson inferno smash.', {
        startup: 7,
        active: 13,
        damage: 135,
        velocityY: -12,
        armorFrames: [2, 12],
      }),
      makeStrike('mars_flame_grasp', 'Ares Cataclysm', 'QCB', 'dragon_flight', 'Unblockable war-god slam.', {
        startup: 9,
        active: 8,
        damage: 148,
        range: 148,
        isCommandGrab: true,
      }),
    ],
    superMove: makeSuper('mars_super', 'Crimson Galaxy Cataclysm', '#ef4444', 'fire_storm', 'shiryu_super', 'Scorches the cosmos with the God of War’s Dark Fire!', {
      count: 12,
      damage: 35,
      breaksGuard: true,
      cameraZoom: 1.48,
    }),
  },

  saturn: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.8, cosmoGainMultiplier: 1.4 },
    specials: [
      makeStrike('saturn_chronotector', 'Chrono Eternal Freeze', 'QCB', 'kalitso_ring', 'Halts time itself around the opponent!', {
        startup: 8,
        active: 12,
        damage: 112,
        range: 280,
        freezeFrames: 95,
        slowFrames: 180,
      }),
      makeProjectileBarrage('saturn_time_scythe', 'Eidolon Chrono Edge', 'Hurls time-warping cosmic scythes.', 'blade_slash', 'blade_slash', {
        count: 5,
        damage: 30,
        slowFrames: 140,
      }),
      makeStrike('saturn_eternal_rise', 'Lord of Time Ascent', 'DP', 'blade_slash', 'Invincible temporal scythe slash.', {
        startup: 5,
        active: 13,
        damage: 132,
        velocityY: -12.5,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('saturn_super', 'Chrono Conclusion Eternity', '#93c5fd', 'starlight_ring', 'aurora_execution', 'Suspends all time to judge the human race!', {
      count: 13,
      damage: 33,
      freezeFrames: 42,
      slowFrames: 240,
      cameraZoom: 1.54,
    }),
  },

  // === OLYMPUS & ATHENA ===
  artemis: {
    statMods: { walkSpeedForward: 5.1, walkSpeedBackward: 5.0, cosmoGainMultiplier: 1.35 },
    specials: [
      makeProjectileBarrage('artemis_lunar_arrows', 'Silver Moon Volleys', 'Fires piercing silver lunar arrows.', 'arrow', 'diamond_dust', {
        count: 5,
        speedX: 18,
        damage: 30,
        freezeFrames: 42,
      }),
      makeStrike('artemis_moonlight_veil', 'Lunar Eclipse Ward', 'QCB', 'kalitso_ring', 'Freezes mortal aggression inside serene moonlight.', {
        startup: 7,
        active: 12,
        damage: 105,
        range: 270,
        freezeFrames: 80,
      }),
      makeStrike('artemis_crescent_ascent', 'Crescent Judgment', 'DP', 'aurora_thunder', 'Invincible silver lunar flash.', {
        startup: 5,
        active: 13,
        damage: 128,
        velocityY: -12.5,
        invincibleWindow: [1, 10],
      }),
    ],
    superMove: makeSuper('artemis_super', 'Moonlight Sovereign Decree', '#38bdf8', 'arrow', 'aurora_execution', 'Bathes the arena in transcendent lunar judgment!', {
      count: 12,
      damage: 34,
      freezeFrames: 34,
      cameraZoom: 1.5,
    }),
  },

  apollo: {
    statMods: { walkSpeedForward: 5.2, walkSpeedBackward: 4.9, cosmoGainMultiplier: 1.4 },
    specials: [
      makeProjectileBarrage('apollo_solar_corona', 'Solar God Decree', 'Fires blinding solar flares with overwhelming force.', 'solar_flare', 'ryu_sei_ken', {
        count: 5,
        damage: 34,
        breaksGuard: true,
      }),
      makeStrike('apollo_sun_flash', 'Phoebus Obliteration', 'DP', 'suisei_ken', 'Invincible blinding solar ascent.', {
        startup: 5,
        active: 14,
        damage: 136,
        velocityY: -12.8,
        invincibleWindow: [1, 11],
      }),
      makeStrike('apollo_chariot_rush', 'Golden Sun Blitz', 'QCB', 'comet_dash', 'Lightspeed solar charge.', {
        startup: 8,
        active: 11,
        damage: 122,
        dashDistance: 215,
      }),
    ],
    superMove: makeSuper('apollo_super', 'Genesis Sun Eradication', '#fbbf24', 'solar_flare', 'seiya_super', 'Resets the heavens in pure, blinding Olympian sunlight!', {
      count: 15,
      damage: 32,
      breaksGuard: true,
      cameraZoom: 1.54,
    }),
  },

  zeus: {
    statMods: { walkSpeedForward: 5.0, walkSpeedBackward: 4.7, cosmoGainMultiplier: 1.45 },
    specials: [
      makeProjectileBarrage('zeus_keraunos', 'Keraunos Thunderbolt', 'Hurls primeval Olympian lightning bolts that shatter guards.', 'lightning', 'thunder_wave', {
        count: 5,
        speedX: 19,
        damage: 35,
        breaksGuard: true,
      }),
      makeStrike('zeus_sky_authority', 'King of Heaven Parry', 'QCB', 'dragon_shield', 'Divine authority counter striking down mortals.', {
        startup: 3,
        active: 22,
        damage: 0,
        isParry: true,
        parryCounterDamage: 160,
        reflectsProjectiles: true,
      }),
      makeStrike('zeus_olympian_wrath', 'Olympus Thunder Ascent', 'DP', 'dragon_flight', 'Armored invincible thunderbolt slam.', {
        startup: 6,
        active: 14,
        damage: 144,
        velocityY: -12.8,
        armorFrames: [2, 12],
      }),
    ],
    superMove: makeSuper('zeus_super', 'Judgment of Olympus: Keraunos', '#fde047', 'lightning', 'shiryu_super', 'Summons the supreme lightning of the King of the Gods!', {
      count: 14,
      damage: 36,
      breaksGuard: true,
      cameraZoom: 1.56,
    }),
  },

  athena: {
    statMods: { walkSpeedForward: 4.8, walkSpeedBackward: 4.9, cosmoGainMultiplier: 1.35 },
    specials: [
      makeStrike('athena_aegis_shield', 'Shield of Aegis', 'QCB', 'rolling_defense', 'Sacred Shield of Justice reflecting every attack and projectile!', {
        startup: 4,
        active: 24,
        damage: 42,
        totalHits: 3,
        multiHitInterval: 7,
        reflectsProjectiles: true,
        isParry: true,
        parryCounterDamage: 132,
      }),
      makeProjectileBarrage('athena_nike_staff', 'Golden Staff of Nike', 'Sends waves of sacred golden light.', 'cosmo_beam', 'ryu_sei_ken', {
        count: 5,
        damage: 30,
      }),
      makeStrike('athena_divine_mercy', 'Goddess Light Strike', 'DP', 'thunder_wave', 'Tracking golden judgment beam.', {
        damage: 130,
        range: 330,
        trackingStrike: true,
      }),
    ],
    superMove: makeSuper('athena_super', 'Athena’s Sacred Cosmo', '#fcd34d', 'starlight_ring', 'seiya_super', 'Unleashes Athena’s boundless love and divine justice!', {
      count: 15,
      damage: 29,
      cameraZoom: 1.5,
    }),
  },

  athena_god_cloth: {
    statMods: { walkSpeedForward: 5.1, walkSpeedBackward: 5.1, cosmoGainMultiplier: 1.45 },
    specials: [
      makeStrike('athena_god_aegis', 'Divine Shield of Aegis', 'QCB', 'rolling_defense', 'Ultimate Olympian Shield repelling even gods.', {
        startup: 3,
        active: 26,
        damage: 48,
        totalHits: 3,
        multiHitInterval: 7,
        reflectsProjectiles: true,
        isParry: true,
        parryCounterDamage: 150,
      }),
      makeProjectileBarrage('athena_god_nike', 'Nike Judgment Lance', 'Fires piercing divine beams of gold.', 'cosmo_beam', 'ryu_sei_ken', {
        count: 6,
        damage: 30,
        breaksGuard: true,
      }),
      makeStrike('athena_god_ascension', 'Sanctuary Light Beam', 'DP', 'thunder_wave', 'Heavenly tracking pillar of light.', {
        damage: 140,
        range: 350,
        trackingStrike: true,
        breaksGuard: true,
      }),
    ],
    superMove: makeSuper('athena_god_super', 'Divine Miracle of Athena', '#fef08a', 'solar_flare', 'seiya_super', 'Awakens the Supreme God Cloth to pierce the heart of darkness!', {
      count: 16,
      damage: 30,
      breaksGuard: true,
      cameraZoom: 1.56,
    }),
  },
};

// Map Ikki Cloth Variants & 12 Divine Gold Variants cleanly onto their base canon movesets with slight Cosmo bonuses
const IKKI_VARIANT_IDS = [
  'ikki',
  'ikki_v2',
  'ikki_v3',
  'ikki_gold_virgo',
  'ikki_divine_cloth',
  'ikki_olympus_armor',
];

for (const ikId of IKKI_VARIANT_IDS) {
  EXPANDED_MOVESETS[ikId] = {
    ...EXPANDED_MOVESETS.ikki_bronze,
    statMods: {
      walkSpeedForward: 5.4,
      walkSpeedBackward: 4.5,
      cosmoGainMultiplier: ikId.includes('divine') || ikId.includes('olympus') ? 1.3 : 1.2,
    },
  };
}

const DIVINE_GOLD_BASE_MAP: Array<[string, string]> = [
  ['mu_divine_gold', 'mu'],
  ['aldebaran_divine_gold', 'aldebaran'],
  ['saga_divine_gold', 'saga'],
  ['deathmask_divine_gold', 'deathmask'],
  ['aiolia_divine_gold', 'aiolia'],
  ['shaka_divine_gold', 'shaka'],
  ['dohko_divine_gold', 'dohko'],
  ['milo_divine_gold', 'milo'],
  ['aiolos_divine_gold', 'aiolos'],
  ['shura_divine_gold', 'shura'],
  ['camus_divine_gold', 'camus'],
  ['aphrodite_divine_gold', 'aphrodite'],
];

for (const [divId, baseGoldId] of DIVINE_GOLD_BASE_MAP) {
  const src = EXPANDED_MOVESETS[baseGoldId];
  if (src) {
    EXPANDED_MOVESETS[divId] = {
      ...src,
      statMods: {
        ...src.statMods,
        cosmoGainMultiplier: (src.statMods?.cosmoGainMultiplier ?? 1.2) + 0.12,
      },
      superMove: {
        ...src.superMove,
        name: `${src.superMove.name} (Divine Gold)`,
        cameraZoom: (src.superMove.cameraZoom ?? 1.44) + 0.06,
      },
    };
  }
}

export function applyExpandedMoveset(
  base: FighterConfig,
  expandedId: string,
  resolved: FighterConfig
): FighterConfig {
  const spec = EXPANDED_MOVESETS[expandedId];
  if (!spec) {
    return resolved;
  }
  return {
    ...resolved,
    stats: {
      ...resolved.stats,
      walkSpeedForward: spec.statMods?.walkSpeedForward ?? base.stats.walkSpeedForward,
      walkSpeedBackward: spec.statMods?.walkSpeedBackward ?? base.stats.walkSpeedBackward,
      cosmoGainMultiplier: spec.statMods?.cosmoGainMultiplier ?? base.stats.cosmoGainMultiplier,
    },
    specials: spec.specials,
    superMove: spec.superMove,
  };
}

export function getMovesetPreviewForFighter(
  id: FighterConfig['id'],
  expandedId?: string
): FighterConfig {
  const base = FIGHTERS[id];
  if (!expandedId) return base;
  return applyExpandedMoveset(base, expandedId, base);
}
