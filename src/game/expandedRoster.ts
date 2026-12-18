import { applyExpandedMoveset } from './expandedMovesets';
import { FIGHTERS } from './fighters';
import { recolorHyogaSpriteCanvas } from './hyogaCloths';
import { recolorSpriteCanvas } from './seiyaCloths';
import { SeiyaSpriteFrame } from './seiyaSpriteSheet';
import { recolorShiryuSpriteCanvas } from './shiryuCloths';
import { recolorShunSpriteCanvas } from './shunCloths';
import {
  ClothPalette,
  CosmoParticleShape,
  FighterConfig,
  FighterId,
} from './types';

export type ExpandedOverlayType =
  | 'none'
  | 'cape'
  | 'wings_gold'
  | 'wings_divine'
  | 'wings_olympus'
  | 'libra_shields'
  | 'wings_dragon_surplice'
  | 'wings_dragon_god';

export type ExpandedCategory =
  | 'bronze'
  | 'black'
  | 'silver'
  | 'gold'
  | 'asgard'
  | 'poseidon'
  | 'hades'
  | 'divine_gold'
  | 'omega'
  | 'olympus'
  | 'variant';

export interface ExpandedRosterEntry {
  id: string;
  name: string;
  title: string;
  constellation: string;
  clothName: string;
  quote: string;
  archetype: string;
  category: ExpandedCategory;
  /** Which of the 4 custom Bronze sprite sheets & combat movesets this character reuses */
  baseSprite: FighterId;
  /** Whether this ID represents a selectable fighter vs. a Cloth variant unlock token */
  isPlayableFighter: boolean;
  maxHp?: number;
  cosmoCore: string;
  cosmoGlow: string;
  particleShape: CosmoParticleShape;
  overlay: ExpandedOverlayType;
  armorRamp: string[];
  clothRamp: string[];
  accentRamp: string[];
  auraRamp: string[];
  palette: ClothPalette;
}

interface RosterSeed {
  id: string;
  name: string;
  title: string;
  constellation: string;
  clothName: string;
  quote: string;
  archetype: string;
  category: ExpandedCategory;
  baseSprite: FighterId;
  isPlayableFighter?: boolean;
  maxHp?: number;
  cosmoCore: string;
  cosmoGlow: string;
  particleShape?: CosmoParticleShape;
  overlay?: ExpandedOverlayType;
  armorRamp: string[];
  clothRamp: string[];
  accentRamp?: string[];
  auraRamp?: string[];
}

function makePalette(seed: RosterSeed): ClothPalette {
  const armor = seed.armorRamp;
  const cloth = seed.clothRamp;
  const accent = seed.accentRamp ?? ['#92400e', '#eab308', '#fef08a'];
  return {
    primary: armor[2] ?? armor[1] ?? '#cbd5e1',
    primaryHighlight: armor[3] ?? armor[2] ?? '#ffffff',
    primaryShadow: armor[0] ?? '#1e293b',
    secondary: accent[1] ?? '#facc15',
    trim: accent[2] ?? '#fef08a',
    skin: '#f5caa9',
    skinShadow: '#c78c68',
    hair: '#1e293b',
    tunic: cloth[1] ?? cloth[0] ?? '#0f172a',
    cosmoCore: seed.cosmoCore,
    cosmoGlow: seed.cosmoGlow,
    rimLight: seed.cosmoCore,
  };
}

function buildEntry(seed: RosterSeed): ExpandedRosterEntry {
  return {
    id: seed.id,
    name: seed.name,
    title: seed.title,
    constellation: seed.constellation,
    clothName: seed.clothName,
    quote: seed.quote,
    archetype: seed.archetype,
    category: seed.category,
    baseSprite: seed.baseSprite,
    isPlayableFighter: seed.isPlayableFighter ?? true,
    maxHp: seed.maxHp,
    cosmoCore: seed.cosmoCore,
    cosmoGlow: seed.cosmoGlow,
    particleShape: seed.particleShape ?? 'orb',
    overlay: seed.overlay ?? 'none',
    armorRamp: seed.armorRamp,
    clothRamp: seed.clothRamp,
    accentRamp: seed.accentRamp ?? ['#92400e', '#eab308', '#fef08a'],
    auraRamp: seed.auraRamp ?? [seed.cosmoGlow, seed.cosmoCore, '#ffffff'],
    palette: makePalette(seed),
  };
}

const GOLD_ARMOR_RAMP = ['#7c3208', '#d97706', '#facc15', '#fef08a'];
const DIVINE_GOLD_ARMOR_RAMP = ['#92400e', '#f59e0b', '#fde047', '#ffffff'];
const SILVER_ARMOR_RAMP = ['#334155', '#64748b', '#cbd5e1', '#f8fafc'];
const SCALES_ARMOR_RAMP = ['#78350f', '#b45309', '#f59e0b', '#fde68a'];
const SURPLICE_ARMOR_RAMP = ['#090614', '#3b0764', '#6d28d9', '#c4b5fd'];

const RAW_SEEDS: RosterSeed[] = [
  // === Extra Bronze Saints ===
  {
    id: 'jabu',
    name: 'Unicorn Jabu',
    title: 'Bronze Saint of Monoceros',
    constellation: 'Monoceros',
    clothName: 'Unicorn Bronze Cloth',
    quote: 'Witness the charging horn of the Unicorn!',
    archetype: 'Rushdown Striker',
    category: 'bronze',
    baseSprite: 'seiya',
    maxHp: 960,
    cosmoCore: '#f5d0fe',
    cosmoGlow: '#c026d3',
    particleShape: 'orb',
    armorRamp: ['#3b0764', '#7e22ce', '#d8b4fe', '#fae8ff'],
    clothRamp: ['#1e1b4b', '#4c1d95', '#7e22ce', '#a855f7'],
  },
  {
    id: 'geki',
    name: 'Bear Geki',
    title: 'Bronze Saint of Ursa Major',
    constellation: 'Ursa Major',
    clothName: 'Bear Bronze Cloth',
    quote: 'No fighter escapes my Hanging Bear crush!',
    archetype: 'Power Grappler',
    category: 'bronze',
    baseSprite: 'shiryu',
    maxHp: 1120,
    cosmoCore: '#fde68a',
    cosmoGlow: '#d97706',
    particleShape: 'flame',
    armorRamp: ['#451a03', '#78350f', '#b45309', '#f59e0b'],
    clothRamp: ['#292524', '#44403c', '#78716c', '#a8a29e'],
  },
  {
    id: 'ichi',
    name: 'Hydra Ichi',
    title: 'Bronze Saint of Hydra',
    constellation: 'Hydra',
    clothName: 'Hydra Bronze Cloth',
    quote: 'Venomous Hydra Fangs strike from every angle!',
    archetype: 'Cryo / Venom Trickster',
    category: 'bronze',
    baseSprite: 'hyoga',
    maxHp: 940,
    cosmoCore: '#bbf7d0',
    cosmoGlow: '#10b981',
    particleShape: 'shadow',
    armorRamp: ['#064e3b', '#047857', '#34d399', '#a7f3d0'],
    clothRamp: ['#0f172a', '#1e293b', '#334155', '#475569'],
  },
  {
    id: 'nachi',
    name: 'Wolf Nachi',
    title: 'Bronze Saint of Lupus',
    constellation: 'Lupus',
    clothName: 'Wolf Bronze Cloth',
    quote: 'Dead Howling tears straight through enemy defenses!',
    archetype: 'Swift Rushdown',
    category: 'bronze',
    baseSprite: 'seiya',
    maxHp: 950,
    cosmoCore: '#cbd5e1',
    cosmoGlow: '#3b82f6',
    particleShape: 'orb',
    armorRamp: ['#1e293b', '#334155', '#64748b', '#cbd5e1'],
    clothRamp: ['#450a0a', '#7f1d1d', '#991b1b', '#dc2626'],
  },
  {
    id: 'ban',
    name: 'Lionet Ban',
    title: 'Bronze Saint of Leo Minor',
    constellation: 'Leo Minor',
    clothName: 'Lionet Bronze Cloth',
    quote: 'Feel the blazing roar of Lionet Bomber!',
    archetype: 'Heavy Brawler',
    category: 'bronze',
    baseSprite: 'shiryu',
    maxHp: 1050,
    cosmoCore: '#fed7aa',
    cosmoGlow: '#ea580c',
    particleShape: 'flame',
    armorRamp: ['#7c2d12', '#c2410c', '#ea580c', '#fdba74'],
    clothRamp: ['#451a03', '#78350f', '#92400e', '#b45309'],
  },
  {
    id: 'ikki_bronze',
    name: 'Phoenix Ikki',
    title: 'Bronze Saint of Phoenix',
    constellation: 'Phoenix',
    clothName: 'Phoenix Bronze Cloth',
    quote: 'From the ashes of Death Queen Island, the Phoenix rises eternally!',
    archetype: 'Relentless Flame / Revival',
    category: 'bronze',
    baseSprite: 'seiya',
    maxHp: 1060,
    cosmoCore: '#fef08a',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#4c1d95', '#991b1b', '#ef4444', '#fb923c'],
    clothRamp: ['#1e1b4b', '#312e81', '#1d4ed8', '#3b82f6'],
    accentRamp: ['#b45309', '#f59e0b', '#fef08a'],
    auraRamp: ['#dc2626', '#f97316', '#fef08a'],
  },
  {
    id: 'ikki',
    name: 'Phoenix Ikki',
    title: 'Bronze Saint of Phoenix',
    constellation: 'Phoenix',
    clothName: 'Phoenix V1 Cloth',
    quote: 'Hoyoku Tensho! Rise, wings of the immortal Phoenix!',
    archetype: 'Relentless Flame / Revival',
    category: 'bronze',
    baseSprite: 'seiya',
    maxHp: 1060,
    cosmoCore: '#fef08a',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#4c1d95', '#991b1b', '#ef4444', '#fb923c'],
    clothRamp: ['#1e1b4b', '#312e81', '#1d4ed8', '#3b82f6'],
    accentRamp: ['#b45309', '#f59e0b', '#fef08a'],
    auraRamp: ['#dc2626', '#f97316', '#fef08a'],
  },

  // === Black Saints ===
  {
    id: 'black_pegasus',
    name: 'Black Pegasus',
    title: 'Shadow Saint of Death Queen',
    constellation: 'Dark Pegasus',
    clothName: 'Black Pegasus Cloth',
    quote: 'Every Black Meteor spreads the creeping Black Death!',
    archetype: 'Corrupt Rushdown',
    category: 'black',
    baseSprite: 'seiya',
    maxHp: 980,
    cosmoCore: '#d8b4fe',
    cosmoGlow: '#9333ea',
    particleShape: 'shadow',
    armorRamp: ['#090d16', '#1e293b', '#334155', '#64748b'],
    clothRamp: ['#050814', '#0f172a', '#172554', '#1e3a8a'],
    accentRamp: ['#4c1d95', '#7e22ce', '#c084fc'],
    auraRamp: ['#3b0764', '#9333ea', '#e9d5ff'],
  },
  {
    id: 'black_dragon',
    name: 'Black Dragon',
    title: 'Shadow Saint of Death Queen',
    constellation: 'Dark Draco',
    clothName: 'Black Dragon Cloth',
    quote: 'Darkness consumes even the roar of Rozan!',
    archetype: 'Shadow Power Counter',
    category: 'black',
    baseSprite: 'shiryu',
    maxHp: 1080,
    cosmoCore: '#e9d5ff',
    cosmoGlow: '#7e22ce',
    particleShape: 'shadow',
    overlay: 'wings_dragon_surplice',
    armorRamp: ['#090d16', '#1e1b4b', '#312e81', '#6366f1'],
    clothRamp: ['#030712', '#0f172a', '#1e293b', '#334155'],
  },
  {
    id: 'black_swan',
    name: 'Black Swan',
    title: 'Shadow Saint of Death Queen',
    constellation: 'Dark Cygnus',
    clothName: 'Black Swan Cloth',
    quote: 'Black Blizzard freezes light itself!',
    archetype: 'Shadow Cryo Zoner',
    category: 'black',
    baseSprite: 'hyoga',
    maxHp: 980,
    cosmoCore: '#c7d2fe',
    cosmoGlow: '#6366f1',
    particleShape: 'shadow',
    armorRamp: ['#090d16', '#1e293b', '#334155', '#64748b'],
    clothRamp: ['#7f1d1d', '#991b1b', '#ef4444', '#fca5a5'],
  },
  {
    id: 'black_andromeda',
    name: 'Black Andromeda',
    title: 'Shadow Saint of Death Queen',
    constellation: 'Dark Andromeda',
    clothName: 'Black Andromeda Cloth',
    quote: 'Serpents of iron fangs bind my prey!',
    archetype: 'Shadow Chain Zoner',
    category: 'black',
    baseSprite: 'shun',
    maxHp: 960,
    cosmoCore: '#fca5a5',
    cosmoGlow: '#dc2626',
    particleShape: 'shadow',
    armorRamp: ['#0d081a', '#2e1065', '#4c1d95', '#7c3aed'],
    clothRamp: ['#06070e', '#111827', '#1e1b4b', '#312e81'],
  },

  // === Silver Saints ===
  {
    id: 'misty',
    name: 'Lizard Misty',
    title: 'Silver Saint of Lacerta',
    constellation: 'Lacerta',
    clothName: 'Lizard Silver Cloth',
    quote: 'Not a single speck of dust may touch my flawless Silver Cloth!',
    archetype: 'Barrier Zoner',
    category: 'silver',
    baseSprite: 'hyoga',
    maxHp: 1020,
    cosmoCore: '#fce7f3',
    cosmoGlow: '#e879f9',
    particleShape: 'star',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#701a75', '#a21caf', '#d946ef', '#f5d0fe'],
  },
  {
    id: 'shaina',
    name: 'Ophiuchus Shaina',
    title: 'Silver Saint of Ophiuchus',
    constellation: 'Ophiuchus',
    clothName: 'Ophiuchus Silver Cloth',
    quote: 'Thunder Claw strikes faster than the eye can follow!',
    archetype: 'Lightning Whip Striker',
    category: 'silver',
    baseSprite: 'shun',
    maxHp: 1020,
    cosmoCore: '#ddd6fe',
    cosmoGlow: '#8b5cf6',
    particleShape: 'lightning',
    armorRamp: ['#14532d', '#15803d', '#86efac', '#f8fafc'],
    clothRamp: ['#3b0764', '#581c87', '#7e22ce', '#a855f7'],
  },
  {
    id: 'marin',
    name: 'Eagle Marin',
    title: 'Silver Saint of Aquila',
    constellation: 'Aquila',
    clothName: 'Eagle Silver Cloth',
    quote: 'Rise higher than the wind, Eagle Toe Flash!',
    archetype: 'Acrobatic Rushdown',
    category: 'silver',
    baseSprite: 'seiya',
    maxHp: 1040,
    cosmoCore: '#e0f2fe',
    cosmoGlow: '#0ea5e9',
    particleShape: 'orb',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#881337', '#be123c', '#e11d48', '#fb7185'],
  },
  {
    id: 'algol',
    name: 'Perseus Algol',
    title: 'Silver Saint of Perseus',
    constellation: 'Perseus',
    clothName: 'Perseus Silver Cloth',
    quote: 'Gaze upon the Medusa Shield and turn to stone!',
    archetype: 'Shield Counter',
    category: 'silver',
    baseSprite: 'shiryu',
    maxHp: 1060,
    cosmoCore: '#d8b4fe',
    cosmoGlow: '#7c3aed',
    particleShape: 'shadow',
    overlay: 'libra_shields',
    armorRamp: ['#312e81', '#4f46e5', '#a5b4fc', '#f8fafc'],
    clothRamp: ['#111827', '#1f2937', '#374151', '#4b5563'],
  },
  {
    id: 'algethi',
    name: 'Heracles Algethi',
    title: 'Silver Saint of Hercules',
    constellation: 'Hercules',
    clothName: 'Heracles Silver Cloth',
    quote: 'Kornephoros crushes Bronze Saints like twigs!',
    archetype: 'Heavy Bruiser',
    category: 'silver',
    baseSprite: 'shiryu',
    maxHp: 1120,
    cosmoCore: '#fed7aa',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    armorRamp: ['#475569', '#64748b', '#94a3b8', '#e2e8f0'],
    clothRamp: ['#7c2d12', '#9a3412', '#c2410c', '#ea580c'],
  },
  {
    id: 'sirius',
    name: 'Canis Major Sirius',
    title: 'Silver Saint of Canis Major',
    constellation: 'Canis Major',
    clothName: 'Canis Major Silver Cloth',
    quote: 'Great Mountain Smasher leaves nothing standing!',
    archetype: 'Balanced Striker',
    category: 'silver',
    baseSprite: 'seiya',
    maxHp: 1040,
    cosmoCore: '#bae6fd',
    cosmoGlow: '#38bdf8',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#1e3a8a', '#1d4ed8', '#2563eb', '#60a5fa'],
  },
  {
    id: 'dio',
    name: 'Musca Dio',
    title: 'Silver Saint of Musca',
    constellation: 'Musca',
    clothName: 'Musca Silver Cloth',
    quote: 'Dead End Fly sends enemies spinning skyward!',
    archetype: 'Aerial Striker',
    category: 'silver',
    baseSprite: 'hyoga',
    maxHp: 1000,
    cosmoCore: '#d9f99d',
    cosmoGlow: '#84cc16',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#365314', '#4d7c0f', '#65a30d', '#a3e635'],
  },
  {
    id: 'jamian',
    name: 'Crow Jamian',
    title: 'Silver Saint of Corvus',
    constellation: 'Corvus',
    clothName: 'Crow Silver Cloth',
    quote: 'Black Wing Shaft shrouds the battlefield in shadow!',
    archetype: 'Shadow Trickster',
    category: 'silver',
    baseSprite: 'shun',
    maxHp: 1000,
    cosmoCore: '#e2e8f0',
    cosmoGlow: '#64748b',
    particleShape: 'shadow',
    armorRamp: ['#1e293b', '#475569', '#94a3b8', '#e2e8f0'],
    clothRamp: ['#090d16', '#1e1b4b', '#312e81', '#4338ca'],
  },
  {
    id: 'babel',
    name: 'Centaurus Babel',
    title: 'Silver Saint of Centaurus',
    constellation: 'Centaurus',
    clothName: 'Centaurus Silver Cloth',
    quote: 'Photia Roufihtra engulfs the Sanctuary in crimson fire!',
    archetype: 'Flame Zoner',
    category: 'silver',
    baseSprite: 'seiya',
    maxHp: 1040,
    cosmoCore: '#fef08a',
    cosmoGlow: '#ef4444',
    particleShape: 'flame',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#7f1d1d', '#b91c1c', '#ef4444', '#f87171'],
  },
  {
    id: 'asterion',
    name: 'Hound Asterion',
    title: 'Silver Saint of Canes Venatici',
    constellation: 'Canes Venatici',
    clothName: 'Hound Silver Cloth',
    quote: 'I read your heart before your fist even moves—Million Ghost Attack!',
    archetype: 'Mind Reader Zoner',
    category: 'silver',
    baseSprite: 'hyoga',
    maxHp: 1030,
    cosmoCore: '#e0e7ff',
    cosmoGlow: '#6366f1',
    particleShape: 'star',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#312e81', '#4338ca', '#4f46e5', '#818cf8'],
  },
  {
    id: 'moses',
    name: 'Whale Moses',
    title: 'Silver Saint of Cetus',
    constellation: 'Cetus',
    clothName: 'Whale Silver Cloth',
    quote: 'Kaitos Spouting Bomber erupts like a tidal wave!',
    archetype: 'Power Wave Fighter',
    category: 'silver',
    baseSprite: 'shiryu',
    maxHp: 1120,
    cosmoCore: '#a5f3fc',
    cosmoGlow: '#06b6d4',
    armorRamp: ['#164e63', '#0e7490', '#67e8f9', '#ecfeff'],
    clothRamp: ['#0f172a', '#1e293b', '#334155', '#475569'],
  },

  // === 12 Gold Saints ===
  {
    id: 'mu',
    name: 'Aries Mu',
    title: 'Gold Saint of Aries',
    constellation: 'Aries',
    clothName: 'Aries Gold Cloth',
    quote: 'Crystal Wall reflects all malice—feel Starlight Extinction!',
    archetype: 'Telekinetic Zoner',
    category: 'gold',
    baseSprite: 'shun',
    maxHp: 1120,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#facc15',
    particleShape: 'star',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#581c87', '#7e22ce', '#a855f7', '#d8b4fe'],
  },
  {
    id: 'aldebaran',
    name: 'Taurus Aldebaran',
    title: 'Gold Saint of Taurus',
    constellation: 'Taurus',
    clothName: 'Taurus Gold Cloth',
    quote: 'Endure the speed-of-light Great Horn if you dare!',
    archetype: 'Gold Juggernaut',
    category: 'gold',
    baseSprite: 'shiryu',
    maxHp: 1260,
    cosmoCore: '#fef08a',
    cosmoGlow: '#f59e0b',
    particleShape: 'flame',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#450a0a', '#7f1d1d', '#991b1b', '#b91c1c'],
  },
  {
    id: 'saga',
    name: 'Gemini Saga',
    title: 'Gold Saint of Gemini',
    constellation: 'Gemini',
    clothName: 'Gemini Gold Cloth',
    quote: 'Galaxian Explosion shatters stars and galaxies alike!',
    archetype: 'Cosmic Destroyer',
    category: 'gold',
    baseSprite: 'seiya',
    maxHp: 1180,
    cosmoCore: '#fef08a',
    cosmoGlow: '#6366f1',
    particleShape: 'star',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#1e1b4b', '#312e81', '#4c1d95', '#7c3aed'],
  },
  {
    id: 'deathmask',
    name: 'Cancer Deathmask',
    title: 'Gold Saint of Cancer',
    constellation: 'Cancer',
    clothName: 'Cancer Gold Cloth',
    quote: 'Sekishiki Meikai Ha casts souls straight into Yomotsu!',
    archetype: 'Spectral Striker',
    category: 'gold',
    baseSprite: 'shiryu',
    maxHp: 1120,
    cosmoCore: '#c4b5fd',
    cosmoGlow: '#7c3aed',
    particleShape: 'shadow',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#111827', '#1e293b', '#334155', '#475569'],
  },
  {
    id: 'aiolia',
    name: 'Leo Aiolia',
    title: 'Gold Saint of Leo',
    constellation: 'Leo',
    clothName: 'Leo Gold Cloth',
    quote: 'One hundred million speed-of-light punches—Lightning Plasma!',
    archetype: 'Light-Speed Rushdown',
    category: 'gold',
    baseSprite: 'seiya',
    maxHp: 1140,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#eab308',
    particleShape: 'lightning',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#7c2d12', '#9a3412', '#b45309', '#d97706'],
  },
  {
    id: 'shaka',
    name: 'Virgo Shaka',
    title: 'Closest Man to God',
    constellation: 'Virgo',
    clothName: 'Virgo Gold Cloth',
    quote: 'Tenbu Horin seals every sense into Nirvana!',
    archetype: 'Enlightened Zoner',
    category: 'gold',
    baseSprite: 'shun',
    maxHp: 1180,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#facc15',
    particleShape: 'petal',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#854d0e', '#ca8a04', '#eab308', '#fef08a'],
  },
  {
    id: 'dohko',
    name: 'Libra Dohko',
    title: 'Grand Master of Rozan',
    constellation: 'Libra',
    clothName: 'Libra Gold Cloth',
    quote: 'The Twelve Weapons of Libra judge true justice—Rozan Hyaku Ryu Ha!',
    archetype: 'Grandmaster Counter',
    category: 'gold',
    baseSprite: 'shiryu',
    maxHp: 1180,
    cosmoCore: '#fef08a',
    cosmoGlow: '#10b981',
    particleShape: 'flame',
    overlay: 'libra_shields',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#064e3b', '#047857', '#059669', '#10b981'],
  },
  {
    id: 'milo',
    name: 'Scorpio Milo',
    title: 'Gold Saint of Scorpio',
    constellation: 'Scorpio',
    clothName: 'Scorpio Gold Cloth',
    quote: 'Fifteen crimson stings of Scarlet Needle Antares!',
    archetype: 'Precision Piercer',
    category: 'gold',
    baseSprite: 'hyoga',
    maxHp: 1120,
    cosmoCore: '#fecaca',
    cosmoGlow: '#ef4444',
    particleShape: 'flame',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#7f1d1d', '#991b1b', '#dc2626', '#f87171'],
  },
  {
    id: 'aiolos',
    name: 'Sagittarius Aiolos',
    title: 'Gold Saint of Sagittarius',
    constellation: 'Sagittarius',
    clothName: 'Sagittarius Gold Cloth',
    quote: 'I entrust Athena to the young Saints—Atomic Thunderbolt!',
    archetype: 'Winged Light-Speed Hero',
    category: 'gold',
    baseSprite: 'seiya',
    maxHp: 1180,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#F1C40F',
    particleShape: 'star',
    overlay: 'wings_gold',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#7f1d1d', '#b91c1c', '#dc2626', '#ef4444'],
  },
  {
    id: 'shura',
    name: 'Capricorn Shura',
    title: 'Gold Saint of Capricorn',
    constellation: 'Capricorn',
    clothName: 'Capricorn Gold Cloth',
    quote: 'Excalibur cleaves steel, cloth, and stone alike!',
    archetype: 'Blade Slasher',
    category: 'gold',
    baseSprite: 'shiryu',
    maxHp: 1140,
    cosmoCore: '#fef08a',
    cosmoGlow: '#fbbf24',
    particleShape: 'lightning',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#0f172a', '#1e293b', '#14532d', '#15803d'],
  },
  {
    id: 'camus',
    name: 'Aquarius Camus',
    title: 'Gold Saint of Aquarius',
    constellation: 'Aquarius',
    clothName: 'Aquarius Gold Cloth',
    quote: 'Freezing Coffin seals the storm at Absolute Zero!',
    archetype: 'Absolute Zero Master',
    category: 'gold',
    baseSprite: 'hyoga',
    maxHp: 1140,
    cosmoCore: '#ecfeff',
    cosmoGlow: '#38bdf8',
    particleShape: 'icicle',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#0c4a6e', '#0369a1', '#0284c7', '#38bdf8'],
  },
  {
    id: 'aphrodite',
    name: 'Pisces Aphrodite',
    title: 'Gold Saint of Pisces',
    constellation: 'Pisces',
    clothName: 'Pisces Gold Cloth',
    quote: 'Bloody Rose pierces the heart in radiant beauty!',
    archetype: 'Rose Zoner',
    category: 'gold',
    baseSprite: 'shun',
    maxHp: 1120,
    cosmoCore: '#fbcfe8',
    cosmoGlow: '#f43f5e',
    particleShape: 'petal',
    overlay: 'cape',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#881337', '#be123c', '#e11d48', '#fb7185'],
  },

  // === Asgard God Warriors & Hilda ===
  {
    id: 'thor',
    name: 'Phecda Thor',
    title: 'Gamma Robe God Warrior',
    constellation: 'Phecda',
    clothName: 'Phecda God Robe',
    quote: 'Mjolnir Hammer crushes the ice beneath Asgard!',
    archetype: 'Titan Bruiser',
    category: 'asgard',
    baseSprite: 'shiryu',
    maxHp: 1220,
    cosmoCore: '#bae6fd',
    cosmoGlow: '#2563eb',
    armorRamp: ['#1e3a8a', '#1d4ed8', '#60a5fa', '#dbeafe'],
    clothRamp: ['#1e293b', '#334155', '#475569', '#64748b'],
  },
  {
    id: 'fenrir',
    name: 'Alioth Fenrir',
    title: 'Epsilon Robe God Warrior',
    constellation: 'Alioth',
    clothName: 'Alioth God Robe',
    quote: 'Wolf Cruelty Claw rips through every defense!',
    archetype: 'Feral Rushdown',
    category: 'asgard',
    baseSprite: 'seiya',
    maxHp: 1060,
    cosmoCore: '#a5f3fc',
    cosmoGlow: '#06b6d4',
    armorRamp: ['#155e75', '#0e7490', '#22d3ee', '#cffafe'],
    clothRamp: ['#1e293b', '#334155', '#475569', '#64748b'],
  },
  {
    id: 'hagen',
    name: 'Merak Hagen',
    title: 'Beta Robe God Warrior',
    constellation: 'Merak',
    clothName: 'Merak God Robe',
    quote: 'Feel both blazing magma and freezing frost—Great Ardent Pressure!',
    archetype: 'Frost & Flame Hybrid',
    category: 'asgard',
    baseSprite: 'hyoga',
    maxHp: 1080,
    cosmoCore: '#fed7aa',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    armorRamp: ['#7c2d12', '#ea580c', '#94a3b8', '#e0f2fe'],
    clothRamp: ['#1e3a8a', '#7f1d1d', '#b91c1c', '#ef4444'],
  },
  {
    id: 'mime',
    name: 'Benetnasch Mime',
    title: 'Eta Robe God Warrior',
    constellation: 'Benetnasch',
    clothName: 'Benetnasch God Robe',
    quote: 'Stringer Requiem plays the final melody of your soul!',
    archetype: 'Illusion String Zoner',
    category: 'asgard',
    baseSprite: 'shun',
    maxHp: 1080,
    cosmoCore: '#f5d0fe',
    cosmoGlow: '#e11d48',
    particleShape: 'star',
    armorRamp: ['#881337', '#be123c', '#f43f5e', '#fda4af'],
    clothRamp: ['#312e81', '#4c1d95', '#6d28d9', '#8b5cf6'],
  },
  {
    id: 'alberich',
    name: 'Megrez Alberich',
    title: 'Delta Robe God Warrior',
    constellation: 'Megrez',
    clothName: 'Megrez God Robe',
    quote: 'Amethyst Shield entombs all foes inside living crystal!',
    archetype: 'Crystal Trap Tactician',
    category: 'asgard',
    baseSprite: 'hyoga',
    maxHp: 1060,
    cosmoCore: '#e9d5ff',
    cosmoGlow: '#9333ea',
    particleShape: 'icicle',
    armorRamp: ['#3b0764', '#6b21a8', '#a855f7', '#e9d5ff'],
    clothRamp: ['#1e1b4b', '#312e81', '#4338ca', '#6366f1'],
  },
  {
    id: 'syd',
    name: 'Mizar Syd',
    title: 'Zeta Robe God Warrior',
    constellation: 'Mizar',
    clothName: 'Zeta Mizar God Robe',
    quote: 'Viking Tiger Claw freezes the very air!',
    archetype: 'Frost Claw Striker',
    category: 'asgard',
    baseSprite: 'hyoga',
    maxHp: 1080,
    cosmoCore: '#a7f3d0',
    cosmoGlow: '#10b981',
    particleShape: 'icicle',
    armorRamp: ['#064e3b', '#047857', '#34d399', '#a7f3d0'],
    clothRamp: ['#0f172a', '#1e293b', '#334155', '#475569'],
  },
  {
    id: 'bud',
    name: 'Alcor Bud',
    title: 'Shadow Zeta God Warrior',
    constellation: 'Alcor',
    clothName: 'Alcor Shadow God Robe',
    quote: 'Shadow Viking Tiger Claw strikes from Syd’s shadow!',
    archetype: 'Twin Shadow Striker',
    category: 'asgard',
    baseSprite: 'hyoga',
    maxHp: 1100,
    cosmoCore: '#f8fafc',
    cosmoGlow: '#94a3b8',
    particleShape: 'icicle',
    armorRamp: SILVER_ARMOR_RAMP,
    clothRamp: ['#090d16', '#1e293b', '#334155', '#64748b'],
  },
  {
    id: 'siegfried',
    name: 'Dubhe Siegfried',
    title: 'Alpha Robe God Warrior',
    constellation: 'Dubhe',
    clothName: 'Dubhe Alpha God Robe',
    quote: 'Dragon Bravest Blizzard honors Odin and Hilda!',
    archetype: 'Invulnerable Dragon Champion',
    category: 'asgard',
    baseSprite: 'shiryu',
    maxHp: 1200,
    cosmoCore: '#fde68a',
    cosmoGlow: '#38bdf8',
    particleShape: 'icicle',
    overlay: 'cape',
    armorRamp: ['#1e3a8a', '#2563eb', '#93c5fd', '#fef08a'],
    clothRamp: ['#450a0a', '#7f1d1d', '#991b1b', '#dc2626'],
  },
  {
    id: 'hilda',
    name: 'Hilda of Polaris',
    title: 'Odin’s Ground Representative',
    constellation: 'Polaris',
    clothName: 'Nibelungen Regalia',
    quote: 'Kneel before the frozen wrath of Asgard and the Nibelungen Ring!',
    archetype: 'Asgard Sovereign',
    category: 'asgard',
    baseSprite: 'shun',
    maxHp: 1220,
    cosmoCore: '#e9d5ff',
    cosmoGlow: '#a855f7',
    particleShape: 'star',
    overlay: 'cape',
    armorRamp: ['#4c1d95', '#7e22ce', '#cbd5e1', '#f8fafc'],
    clothRamp: ['#1e1b4b', '#312e81', '#581c87', '#7e22ce'],
  },

  // === Poseidon Mariners & Emperor Poseidon ===
  {
    id: 'bian',
    name: 'Sea Horse Bian',
    title: 'North Pacific Pillar General',
    constellation: 'Sea Horse',
    clothName: 'Sea Horse Scale',
    quote: 'God Breath blows away Bronze Saints in one gust!',
    archetype: 'Wind Barrier General',
    category: 'poseidon',
    baseSprite: 'seiya',
    maxHp: 1080,
    cosmoCore: '#fef08a',
    cosmoGlow: '#38bdf8',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#0c4a6e', '#0369a1', '#0284c7', '#38bdf8'],
  },
  {
    id: 'io',
    name: 'Scylla Io',
    title: 'South Pacific Pillar General',
    constellation: 'Scylla',
    clothName: 'Scylla Scale',
    quote: 'Big Tornado unleashes all six beasts of Scylla!',
    archetype: 'Multi-Beast Striker',
    category: 'poseidon',
    baseSprite: 'shiryu',
    maxHp: 1090,
    cosmoCore: '#fde68a',
    cosmoGlow: '#f59e0b',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#7c2d12', '#9a3412', '#b45309', '#d97706'],
  },
  {
    id: 'krishna',
    name: 'Chrysaor Krishna',
    title: 'Indian Ocean Pillar General',
    constellation: 'Chrysaor',
    clothName: 'Chrysaor Scale',
    quote: 'Maha Roshini pierces illusions with golden Kundalini light!',
    archetype: 'Golden Lance Counter',
    category: 'poseidon',
    baseSprite: 'shiryu',
    maxHp: 1120,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#f59e0b',
    particleShape: 'lightning',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#7f1d1d', '#991b1b', '#b91c1c', '#dc2626'],
  },
  {
    id: 'kasa',
    name: 'Lyumnades Kasa',
    title: 'Antarctic Ocean Pillar General',
    constellation: 'Lyumnades',
    clothName: 'Lyumnades Scale',
    quote: 'Salamander Shock strikes when your guard drops!',
    archetype: 'Deceptive Zoner',
    category: 'poseidon',
    baseSprite: 'hyoga',
    maxHp: 1060,
    cosmoCore: '#a5f3fc',
    cosmoGlow: '#06b6d4',
    particleShape: 'lightning',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#134e4a', '#0f766e', '#0d9488', '#14b8a6'],
  },
  {
    id: 'isaak',
    name: 'Kraken Isaak',
    title: 'Arctic Ocean Pillar General',
    constellation: 'Kraken',
    clothName: 'Kraken Scale',
    quote: 'Aurora Borealis freezes the cowardice out of your heart!',
    archetype: 'Cryo Mariner',
    category: 'poseidon',
    baseSprite: 'hyoga',
    maxHp: 1120,
    cosmoCore: '#e0f2fe',
    cosmoGlow: '#0284c7',
    particleShape: 'icicle',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#1e3a8a', '#1d4ed8', '#2563eb', '#3b82f6'],
  },
  {
    id: 'sorrento',
    name: 'Siren Sorrento',
    title: 'South Atlantic Pillar General',
    constellation: 'Siren',
    clothName: 'Siren Scale',
    quote: 'Dead End Symphony lulls warriors into eternal sleep!',
    archetype: 'Symphonic Zoner',
    category: 'poseidon',
    baseSprite: 'shun',
    maxHp: 1140,
    cosmoCore: '#fde68a',
    cosmoGlow: '#a855f7',
    particleShape: 'star',
    overlay: 'wings_gold',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#4c1d95', '#6d28d9', '#7c3aed', '#a78bfa'],
  },
  {
    id: 'kanon',
    name: 'Sea Dragon Kanon',
    title: 'North Atlantic Pillar General',
    constellation: 'Sea Dragon / Gemini',
    clothName: 'Sea Dragon Scale',
    quote: 'Golden Triangle banishes foes across dimensions!',
    archetype: 'Dimensional Powerhouse',
    category: 'poseidon',
    baseSprite: 'seiya',
    maxHp: 1180,
    cosmoCore: '#fed7aa',
    cosmoGlow: '#f59e0b',
    particleShape: 'star',
    overlay: 'cape',
    armorRamp: SCALES_ARMOR_RAMP,
    clothRamp: ['#1e1b4b', '#312e81', '#1e3a8a', '#2563eb'],
  },
  {
    id: 'poseidon',
    name: 'Poseidon (Julian Solo)',
    title: 'Emperor of the Seas',
    constellation: 'Poseidon',
    clothName: 'Poseidon Divine Scale',
    quote: 'Flood the surface world and bow before the Emperor of the Oceans!',
    archetype: 'Oceanic Deity',
    category: 'poseidon',
    baseSprite: 'seiya',
    maxHp: 1320,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#0ea5e9',
    particleShape: 'lightning',
    overlay: 'cape',
    armorRamp: DIVINE_GOLD_ARMOR_RAMP,
    clothRamp: ['#0c4a6e', '#0369a1', '#0284c7', '#38bdf8'],
  },

  // === Hades Specters, Judges & Underworld Gods ===
  {
    id: 'radamanthys',
    name: 'Wyvern Radamanthys',
    title: 'Judge of the Underworld',
    constellation: 'Wyvern',
    clothName: 'Wyvern Surplice',
    quote: 'Greatest Caution crushes rebellious Saints to dust!',
    archetype: 'Wyvern Powerhouse',
    category: 'hades',
    baseSprite: 'shiryu',
    maxHp: 1200,
    cosmoCore: '#e9d5ff',
    cosmoGlow: '#9333ea',
    particleShape: 'shadow',
    overlay: 'wings_dragon_surplice',
    armorRamp: SURPLICE_ARMOR_RAMP,
    clothRamp: ['#030712', '#111827', '#1f2937', '#374151'],
  },
  {
    id: 'minos',
    name: 'Griffon Minos',
    title: 'Judge of the Underworld',
    constellation: 'Griffon',
    clothName: 'Griffon Surplice',
    quote: 'Cosmic Marionation bends every limb to my command!',
    archetype: 'Thread Control Zoner',
    category: 'hades',
    baseSprite: 'shun',
    maxHp: 1180,
    cosmoCore: '#ddd6fe',
    cosmoGlow: '#7c3aed',
    particleShape: 'shadow',
    overlay: 'wings_olympus',
    armorRamp: SURPLICE_ARMOR_RAMP,
    clothRamp: ['#090d16', '#1e1b4b', '#312e81', '#4c1d95'],
  },
  {
    id: 'aiacos',
    name: 'Garuda Aiacos',
    title: 'Judge of the Underworld',
    constellation: 'Garuda',
    clothName: 'Garuda Surplice',
    quote: 'Galactica Illusion sends foes plummeting from heaven!',
    archetype: 'Aerial Surplice Striker',
    category: 'hades',
    baseSprite: 'seiya',
    maxHp: 1180,
    cosmoCore: '#fbcfe8',
    cosmoGlow: '#db2777',
    particleShape: 'shadow',
    overlay: 'wings_olympus',
    armorRamp: SURPLICE_ARMOR_RAMP,
    clothRamp: ['#4c0519', '#881337', '#9f1239', '#be123c'],
  },
  {
    id: 'thanatos',
    name: 'Thanatos (God of Death)',
    title: 'God of Death · Elysion',
    constellation: 'Thanatos',
    clothName: 'Thanatos Divine Surplice',
    quote: 'Terrible Providence extinguishes every mortal spark!',
    archetype: 'Death God Destroyer',
    category: 'hades',
    baseSprite: 'seiya',
    maxHp: 1320,
    cosmoCore: '#d8b4fe',
    cosmoGlow: '#6b21a8',
    particleShape: 'shadow',
    overlay: 'wings_dragon_surplice',
    armorRamp: ['#090614', '#312e81', '#6d28d9', '#cbd5e1'],
    clothRamp: ['#020617', '#0f172a', '#1e1b4b', '#4c1d95'],
  },
  {
    id: 'hypnos',
    name: 'Hypnos (God of Sleep)',
    title: 'God of Sleep · Elysion',
    constellation: 'Hypnos',
    clothName: 'Hypnos Divine Surplice',
    quote: 'Eternal Drowsiness seals your eyes forevermore!',
    archetype: 'Slumber Zoner',
    category: 'hades',
    baseSprite: 'hyoga',
    maxHp: 1300,
    cosmoCore: '#fef08a',
    cosmoGlow: '#c084fc',
    particleShape: 'star',
    overlay: 'wings_gold',
    armorRamp: ['#3b0764', '#92400e', '#eab308', '#fef08a'],
    clothRamp: ['#090d16', '#1e1b4b', '#312e81', '#4c1d95'],
  },
  {
    id: 'hades',
    name: 'Hades (Emperor of the Underworld)',
    title: 'King of the Underworld',
    constellation: 'Hades',
    clothName: 'Hades Divine Surplice',
    quote: 'Greatest Eclipse shrouds the entire world in eternal darkness!',
    archetype: 'Underworld Emperor',
    category: 'hades',
    baseSprite: 'shiryu',
    maxHp: 1420,
    cosmoCore: '#fda4af',
    cosmoGlow: '#be123c',
    particleShape: 'shadow',
    overlay: 'wings_dragon_god',
    armorRamp: ['#090614', '#312e81', '#64748b', '#e2e8f0'],
    clothRamp: ['#450a0a', '#7f1d1d', '#9f1239', '#e11d48'],
  },

  // === Soul of Gold God Warriors & Divine Golds ===
  {
    id: 'frodi',
    name: 'Gullinbursti Frodi',
    title: 'Asgard God Warrior',
    constellation: 'Gullinbursti',
    clothName: 'Gullinbursti God Robe',
    quote: 'Sieg-Schwert cleaves the frozen air of Yggdrasil!',
    archetype: 'Valiant Sword Striker',
    category: 'asgard',
    baseSprite: 'seiya',
    maxHp: 1120,
    cosmoCore: '#fef08a',
    cosmoGlow: '#ef4444',
    armorRamp: ['#7f1d1d', '#b91c1c', '#f59e0b', '#fef08a'],
    clothRamp: ['#1e293b', '#334155', '#475569', '#64748b'],
  },
  {
    id: 'loki',
    name: 'God Loki (Final)',
    title: 'False God of Yggdrasil',
    constellation: 'Loki',
    clothName: 'Gungnir Divine Armor',
    quote: 'Bow before the spear Gungnir and the rebirth of Yggdrasil!',
    archetype: 'Divine Trickster Boss',
    category: 'asgard',
    baseSprite: 'shiryu',
    maxHp: 1400,
    cosmoCore: '#f5d0fe',
    cosmoGlow: '#dc2626',
    particleShape: 'lightning',
    overlay: 'wings_dragon_god',
    armorRamp: ['#450a0a', '#7f1d1d', '#b45309', '#facc15'],
    clothRamp: ['#090614', '#1e1b4b', '#312e81', '#4c1d95'],
  },

  // === Omega ===
  {
    id: 'kouga',
    name: 'Pegasus Kouga',
    title: 'New Generation Pegasus Saint',
    constellation: 'Pegasus',
    clothName: 'Pegasus Omega Cloth',
    quote: 'Light of Cosmo—Pegasus Senko Ken!',
    archetype: 'Light Rushdown',
    category: 'omega',
    baseSprite: 'seiya',
    maxHp: 1020,
    cosmoCore: '#ecfeff',
    cosmoGlow: '#38bdf8',
    particleShape: 'star',
    armorRamp: ['#38bdf8', '#cbd5e1', '#f8fafc', '#ffffff'],
    clothRamp: ['#991b1b', '#dc2626', '#ef4444', '#f87171'],
  },
  {
    id: 'mars',
    name: 'Mars (God of War)',
    title: 'Ruler of Planet Mars',
    constellation: 'Mars',
    clothName: 'Mars Crimson Galaxy Armor',
    quote: 'Rubellus Sidus Gungnir burns away the old sanctuary!',
    archetype: 'Crimson Flame God',
    category: 'omega',
    baseSprite: 'shiryu',
    maxHp: 1320,
    cosmoCore: '#fed7aa',
    cosmoGlow: '#ef4444',
    particleShape: 'flame',
    overlay: 'cape',
    armorRamp: ['#450a0a', '#991b1b', '#dc2626', '#f97316'],
    clothRamp: ['#090614', '#1e1b4b', '#312e81', '#4c1d95'],
  },
  {
    id: 'saturn',
    name: 'Saturn (God of Time)',
    title: 'Lord of Chronos',
    constellation: 'Saturn',
    clothName: 'Chronotector Sovereign',
    quote: 'Time itself kneels before the Chrono Execution!',
    archetype: 'Temporal God',
    category: 'omega',
    baseSprite: 'hyoga',
    maxHp: 1420,
    cosmoCore: '#fde047',
    cosmoGlow: '#9333ea',
    particleShape: 'star',
    overlay: 'wings_olympus',
    armorRamp: ['#312e81', '#4f46e5', '#cbd5e1', '#ffffff'],
    clothRamp: ['#090d16', '#1e1b4b', '#312e81', '#4338ca'],
  },

  // === The Zeus Chapter (Olympus) & Athena God Cloth ===
  {
    id: 'artemis',
    name: 'Artemis (Goddess of the Moon)',
    title: 'Olympian Goddess of the Moon',
    constellation: 'Luna',
    clothName: 'Lunar Kamui Regalia',
    quote: 'Bathe in the pure silver judgement of the Moon!',
    archetype: 'Lunar Zoner',
    category: 'olympus',
    baseSprite: 'hyoga',
    maxHp: 1340,
    cosmoCore: '#ecfeff',
    cosmoGlow: '#67e8f9',
    particleShape: 'star',
    overlay: 'wings_divine',
    armorRamp: ['#475569', '#94a3b8', '#e0f2fe', '#ffffff'],
    clothRamp: ['#0e7490', '#0284c7', '#38bdf8', '#bae6fd'],
  },
  {
    id: 'apollo',
    name: 'Apollo (God of the Sun)',
    title: 'Olympian God of the Sun',
    constellation: 'Sol',
    clothName: 'Solar Kamui Regalia',
    quote: 'No mortal miracle endures beneath the blinding Sun of Olympus!',
    archetype: 'Solar Sovereign',
    category: 'olympus',
    baseSprite: 'seiya',
    maxHp: 1400,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#b45309', '#f59e0b', '#fde047', '#ffffff'],
    clothRamp: ['#7f1d1d', '#b91c1c', '#ef4444', '#fb923c'],
  },
  {
    id: 'zeus',
    name: 'Zeus (King of Olympus)',
    title: 'Supreme Sovereign of Olympus',
    constellation: 'Olympus',
    clothName: 'Zeus Supreme Kamui',
    quote: 'Feel the celestial thunderbolt that rules heaven and earth!',
    archetype: 'Supreme Thunder God',
    category: 'olympus',
    baseSprite: 'shiryu',
    maxHp: 1500,
    cosmoCore: '#ffffff',
    cosmoGlow: '#fde047',
    particleShape: 'lightning',
    overlay: 'wings_olympus',
    armorRamp: ['#4338ca', '#cbd5e1', '#f8fafc', '#ffffff'],
    clothRamp: ['#1e1b4b', '#312e81', '#4f46e5', '#818cf8'],
  },
  {
    id: 'athena',
    name: 'Athena (Saori Kido)',
    title: 'Goddess of Wisdom & Justice',
    constellation: 'Athena',
    clothName: 'Athena Sacred Robe',
    quote: 'Believe in love, justice, and the infinite Cosmo within humanity!',
    archetype: 'Divine Light / Winged Guardian',
    category: 'olympus',
    baseSprite: 'shun',
    maxHp: 1360,
    cosmoCore: '#ffffff',
    cosmoGlow: '#fde047',
    particleShape: 'star',
    overlay: 'wings_divine',
    armorRamp: ['#cbd5e1', '#f1f5f9', '#f8fafc', '#ffffff'],
    clothRamp: ['#6b21a8', '#9333ea', '#e9d5ff', '#ffffff'],
    accentRamp: ['#b45309', '#facc15', '#fef9c3'],
    auraRamp: ['#fbbf24', '#fef08a', '#ffffff'],
  },
  {
    id: 'athena_god_cloth',
    name: 'Athena (God Cloth)',
    title: 'Goddess of Wisdom · God Cloth',
    constellation: 'Nike & Aegis',
    clothName: 'Athena Kamui God Cloth',
    quote: 'With the Staff of Nike and Shield of Aegis, radiant light banishes all darkness!',
    archetype: 'Ultimate Divine God Cloth',
    category: 'olympus',
    baseSprite: 'shun',
    maxHp: 1450,
    cosmoCore: '#ffffff',
    cosmoGlow: '#fde047',
    particleShape: 'star',
    overlay: 'wings_divine',
    armorRamp: ['#cbd5e1', '#f8fafc', '#fef08a', '#ffffff'],
    clothRamp: ['#7e22ce', '#a855f7', '#f5d0fe', '#ffffff'],
    accentRamp: ['#b45309', '#facc15', '#fef9c3'],
    auraRamp: ['#f59e0b', '#fef08a', '#ffffff'],
  },
];

// === Divine Gold Soul of Gold Forms & Ikki / Bronze Variant Tokens ===
const DIVINE_GOLD_SPECS: Array<{
  id: string;
  name: string;
  constellation: string;
  baseSprite: FighterId;
  suitRamp: string[];
  cosmoGlow: string;
}> = [
  { id: 'mu_divine_gold', name: 'Aries Mu (Divine Gold)', constellation: 'Aries', baseSprite: 'shun', suitRamp: ['#581c87', '#7e22ce', '#a855f7'], cosmoGlow: '#facc15' },
  { id: 'aldebaran_divine_gold', name: 'Taurus Aldebaran (Divine Gold)', constellation: 'Taurus', baseSprite: 'shiryu', suitRamp: ['#450a0a', '#7f1d1d', '#b91c1c'], cosmoGlow: '#f59e0b' },
  { id: 'saga_divine_gold', name: 'Gemini Saga (Divine Gold)', constellation: 'Gemini', baseSprite: 'seiya', suitRamp: ['#1e1b4b', '#312e81', '#6d28d9'], cosmoGlow: '#c084fc' },
  { id: 'deathmask_divine_gold', name: 'Cancer Deathmask (Divine Gold)', constellation: 'Cancer', baseSprite: 'shiryu', suitRamp: ['#111827', '#1e293b', '#475569'], cosmoGlow: '#a855f7' },
  { id: 'aiolia_divine_gold', name: 'Leo Aiolia (Divine Gold)', constellation: 'Leo', baseSprite: 'seiya', suitRamp: ['#7c2d12', '#9a3412', '#d97706'], cosmoGlow: '#fde047' },
  { id: 'shaka_divine_gold', name: 'Virgo Shaka (Divine Gold)', constellation: 'Virgo', baseSprite: 'shun', suitRamp: ['#854d0e', '#ca8a04', '#eab308'], cosmoGlow: '#fef08a' },
  { id: 'dohko_divine_gold', name: 'Libra Dohko (Divine Gold)', constellation: 'Libra', baseSprite: 'shiryu', suitRamp: ['#064e3b', '#047857', '#10b981'], cosmoGlow: '#34d399' },
  { id: 'milo_divine_gold', name: 'Scorpio Milo (Divine Gold)', constellation: 'Scorpio', baseSprite: 'hyoga', suitRamp: ['#7f1d1d', '#991b1b', '#dc2626'], cosmoGlow: '#fb7185' },
  { id: 'aiolos_divine_gold', name: 'Sagittarius Aiolos (Divine Gold)', constellation: 'Sagittarius', baseSprite: 'seiya', suitRamp: ['#7f1d1d', '#b91c1c', '#ef4444'], cosmoGlow: '#fde047' },
  { id: 'shura_divine_gold', name: 'Capricorn Shura (Divine Gold)', constellation: 'Capricorn', baseSprite: 'shiryu', suitRamp: ['#0f172a', '#14532d', '#15803d'], cosmoGlow: '#facc15' },
  { id: 'camus_divine_gold', name: 'Aquarius Camus (Divine Gold)', constellation: 'Aquarius', baseSprite: 'hyoga', suitRamp: ['#0c4a6e', '#0369a1', '#0284c7'], cosmoGlow: '#38bdf8' },
  { id: 'aphrodite_divine_gold', name: 'Pisces Aphrodite (Divine Gold)', constellation: 'Pisces', baseSprite: 'shun', suitRamp: ['#881337', '#be123c', '#f43f5e'], cosmoGlow: '#fb7185' },
];

for (const dg of DIVINE_GOLD_SPECS) {
  RAW_SEEDS.push({
    id: dg.id,
    name: dg.name,
    title: 'Soul of Gold · Divine Cloth',
    constellation: dg.constellation,
    clothName: `${dg.constellation} God Cloth`,
    quote: 'Awakened by Athena’s tears—burn to the limits of Yggdrasil!',
    archetype: 'Winged Divine Gold Saint',
    category: 'divine_gold',
    baseSprite: dg.baseSprite,
    isPlayableFighter: true,
    maxHp: 1240,
    cosmoCore: '#ffffff',
    cosmoGlow: dg.cosmoGlow,
    particleShape: 'star',
    overlay: 'wings_gold',
    armorRamp: DIVINE_GOLD_ARMOR_RAMP,
    clothRamp: dg.suitRamp,
    auraRamp: ['#f59e0b', '#fef08a', '#ffffff'],
  });
}

// === Ikki Tiers ===
const IKKI_VARIANTS: RosterSeed[] = [
  {
    id: 'ikki_cloth_v1',
    name: 'Phoenix Ikki (V1)',
    title: 'Bronze Saint of Phoenix',
    constellation: 'Phoenix',
    clothName: 'Phoenix V1 Bronze Cloth',
    quote: 'Even shattered to ashes, the Phoenix returns!',
    archetype: 'Phoenix Cloth Unlock',
    category: 'variant',
    baseSprite: 'seiya',
    isPlayableFighter: false,
    cosmoCore: '#fef08a',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#4c1d95', '#991b1b', '#ef4444', '#fb923c'],
    clothRamp: ['#1e1b4b', '#312e81', '#1d4ed8', '#3b82f6'],
  },
  {
    id: 'ikki_v2',
    name: 'Phoenix Ikki (V2)',
    title: 'Bronze Saint of Phoenix',
    constellation: 'Phoenix',
    clothName: 'Phoenix V2 Cloth',
    quote: 'Tempered by Gold Saint blood—feel my Phoenix Wings!',
    archetype: 'Phoenix V2 Cloth',
    category: 'variant',
    baseSprite: 'seiya',
    isPlayableFighter: true,
    maxHp: 1100,
    cosmoCore: '#fef08a',
    cosmoGlow: '#f97316',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#7c2d12', '#c2410c', '#f97316', '#fde047'],
    clothRamp: ['#1e1b4b', '#312e81', '#2563eb', '#60a5fa'],
  },
  {
    id: 'ikki_v3',
    name: 'Phoenix Ikki (V3)',
    title: 'Bronze Saint of Phoenix',
    constellation: 'Phoenix',
    clothName: 'Phoenix V3 Cloth',
    quote: 'Hades’ darkness cannot quench the Phoenix fire!',
    archetype: 'Phoenix V3 Cloth',
    category: 'variant',
    baseSprite: 'seiya',
    isPlayableFighter: true,
    maxHp: 1140,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#ea580c',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: ['#991b1b', '#dc2626', '#fb923c', '#fef08a'],
    clothRamp: ['#090d16', '#1e1b4b', '#1d4ed8', '#38bdf8'],
  },
  {
    id: 'ikki_gold_virgo',
    name: 'Virgo Ikki (Gold Cloth)',
    title: 'Gold Cloth Inheritor · Virgo',
    constellation: 'Virgo',
    clothName: 'Virgo Gold Cloth (Ikki)',
    quote: 'Borrowing Shaka’s Golden Cloth to pierce Elysion!',
    archetype: 'Virgo Gold Phoenix',
    category: 'variant',
    baseSprite: 'seiya',
    isPlayableFighter: true,
    maxHp: 1220,
    cosmoCore: '#fef9c3',
    cosmoGlow: '#F1C40F',
    particleShape: 'flame',
    overlay: 'wings_gold',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#450a0a', '#7f1d1d', '#b91c1c', '#dc2626'],
  },
  {
    id: 'ikki_divine_cloth',
    name: 'Phoenix Ikki (Divine Cloth)',
    title: 'Hades Elysion · Divine Cloth',
    constellation: 'Phoenix',
    clothName: 'Phoenix God Cloth',
    quote: 'Divine Phoenix flames burn brighter than the Underworld itself!',
    archetype: 'Divine Phoenix',
    category: 'variant',
    baseSprite: 'seiya',
    isPlayableFighter: true,
    maxHp: 1320,
    cosmoCore: '#ffffff',
    cosmoGlow: '#fb923c',
    particleShape: 'star',
    overlay: 'wings_divine',
    armorRamp: ['#9a3412', '#f59e0b', '#fef08a', '#ffffff'],
    clothRamp: ['#3b0764', '#6b21a8', '#9f1239', '#e11d48'],
  },
  {
    id: 'ikki_olympus_armor',
    name: 'Phoenix Ikki (Olympus)',
    title: 'Zeus Arc · Olympus Armor',
    constellation: 'Phoenix',
    clothName: 'Phoenix Olympus Armor',
    quote: 'Even the gods of Olympus cannot extinguish these wings!',
    archetype: 'Olympus Phoenix',
    category: 'variant',
    baseSprite: 'seiya',
    isPlayableFighter: true,
    maxHp: 1360,
    cosmoCore: '#fef08a',
    cosmoGlow: '#a855f7',
    particleShape: 'lightning',
    overlay: 'wings_olympus',
    armorRamp: ['#4f46e5', '#f59e0b', '#fef08a', '#ffffff'],
    clothRamp: ['#130f40', '#312e81', '#881337', '#be123c'],
  },
];

// === Bronze Cloth Variant Token Registrations (keeps all StoryData unlock IDs known) ===
const VARIANT_TOKEN_SPECS: Array<{
  id: string;
  name: string;
  baseSprite: FighterId;
  clothName: string;
  cosmoGlow: string;
  overlay?: ExpandedOverlayType;
}> = [
  { id: 'seiya_v2', name: 'Seiya V2 Chrome', baseSprite: 'seiya', clothName: 'Pegasus V2 Cloth', cosmoGlow: '#0ea5e9' },
  { id: 'seiya_v3', name: 'Seiya V3 Cloth', baseSprite: 'seiya', clothName: 'Pegasus V3 Cloth', cosmoGlow: '#38bdf8' },
  { id: 'seiya_v3_hint', name: 'Pegasus V3 Awakening', baseSprite: 'seiya', clothName: 'Sanctuary Silver Boon', cosmoGlow: '#38bdf8' },
  { id: 'seiya_odin_robe', name: 'Seiya (Odin Robe)', baseSprite: 'seiya', clothName: 'Odin Robe', cosmoGlow: '#22d3ee', overlay: 'cape' },
  { id: 'seiya_gold_sagittarius', name: 'Sagittarius Seiya', baseSprite: 'seiya', clothName: 'Sagittarius Gold Cloth', cosmoGlow: '#F1C40F', overlay: 'wings_gold' },
  { id: 'seiya_divine_cloth', name: 'Seiya (Divine Cloth)', baseSprite: 'seiya', clothName: 'Pegasus Divine Cloth', cosmoGlow: '#93c5fd', overlay: 'wings_divine' },
  { id: 'seiya_olympus_armor', name: 'Seiya (Olympus Armor)', baseSprite: 'seiya', clothName: 'Pegasus Olympus Armor', cosmoGlow: '#818cf8', overlay: 'wings_olympus' },
  { id: 'shiryu_v2', name: 'Shiryu V2 Cloth', baseSprite: 'shiryu', clothName: 'Dragon V2 Cloth', cosmoGlow: '#10b981' },
  { id: 'shiryu_v3', name: 'Shiryu V3 Cloth', baseSprite: 'shiryu', clothName: 'Dragon V3 Cloth', cosmoGlow: '#34d399' },
  { id: 'shiryu_gold_libra', name: 'Libra Shiryu', baseSprite: 'shiryu', clothName: 'Libra Gold Cloth', cosmoGlow: '#facc15', overlay: 'libra_shields' },
  { id: 'shiryu_divine_cloth', name: 'Shiryu (Divine Cloth)', baseSprite: 'shiryu', clothName: 'Dragon Divine Cloth', cosmoGlow: '#6ee7b7', overlay: 'wings_divine' },
  { id: 'shiryu_olympus_armor', name: 'Shiryu (Olympus Armor)', baseSprite: 'shiryu', clothName: 'Dragon Olympus Armor', cosmoGlow: '#facc15', overlay: 'wings_dragon_god' },
  { id: 'hyoga_v2', name: 'Hyoga V2 Cloth', baseSprite: 'hyoga', clothName: 'Cygnus V2 Cloth', cosmoGlow: '#38bdf8' },
  { id: 'hyoga_v3', name: 'Hyoga V3 Cloth', baseSprite: 'hyoga', clothName: 'Cygnus V3 Cloth', cosmoGlow: '#7dd3fc' },
  { id: 'hyoga_gold_aquarius', name: 'Aquarius Hyoga', baseSprite: 'hyoga', clothName: 'Aquarius Gold Cloth', cosmoGlow: '#F1C40F' },
  { id: 'hyoga_divine_cloth', name: 'Hyoga (Divine Cloth)', baseSprite: 'hyoga', clothName: 'Cygnus Divine Cloth', cosmoGlow: '#67e8f9', overlay: 'wings_divine' },
  { id: 'hyoga_olympus_armor', name: 'Hyoga (Olympus Armor)', baseSprite: 'hyoga', clothName: 'Cygnus Olympus Armor', cosmoGlow: '#38bdf8', overlay: 'wings_olympus' },
  { id: 'shun_v2', name: 'Shun V2 Cloth', baseSprite: 'shun', clothName: 'Andromeda V2 Cloth', cosmoGlow: '#ec4899' },
  { id: 'shun_v3', name: 'Shun V3 Cloth', baseSprite: 'shun', clothName: 'Andromeda V3 Cloth', cosmoGlow: '#f472b6' },
  { id: 'shun_gold_pisces', name: 'Pisces Shun', baseSprite: 'shun', clothName: 'Pisces Gold Cloth', cosmoGlow: '#F1C40F' },
  { id: 'shun_divine_cloth', name: 'Shun (Divine Cloth)', baseSprite: 'shun', clothName: 'Andromeda Divine Cloth', cosmoGlow: '#f9a8d4', overlay: 'wings_divine' },
  { id: 'shun_olympus_armor', name: 'Shun (Olympus Armor)', baseSprite: 'shun', clothName: 'Andromeda Olympus Armor', cosmoGlow: '#d8b4fe', overlay: 'wings_olympus' },
];

for (const vt of VARIANT_TOKEN_SPECS) {
  RAW_SEEDS.push({
    id: vt.id,
    name: vt.name,
    title: 'Cloth Variant Unlock',
    constellation: FIGHTERS[vt.baseSprite].constellation,
    clothName: vt.clothName,
    quote: FIGHTERS[vt.baseSprite].quote,
    archetype: 'Story Unlock Cloth',
    category: 'variant',
    baseSprite: vt.baseSprite,
    isPlayableFighter: false,
    cosmoCore: '#ffffff',
    cosmoGlow: vt.cosmoGlow,
    overlay: vt.overlay ?? 'none',
    armorRamp: GOLD_ARMOR_RAMP,
    clothRamp: ['#1e293b', '#334155', '#475569', '#64748b'],
  });
}

for (const ik of IKKI_VARIANTS) {
  RAW_SEEDS.push(ik);
}

export const EXPANDED_ROSTER_CATALOG: Record<string, ExpandedRosterEntry> =
  Object.fromEntries(RAW_SEEDS.map((seed) => [seed.id, buildEntry(seed)]));

export const EXPANDED_FIGHTER_LIST: ExpandedRosterEntry[] = RAW_SEEDS.filter(
  (s) => s.isPlayableFighter !== false
).map((s) => EXPANDED_ROSTER_CATALOG[s.id]);

export function getExpandedRosterEntry(
  id?: string
): ExpandedRosterEntry | null {
  if (!id) return null;
  return EXPANDED_ROSTER_CATALOG[id] ?? null;
}

export function getUnlockDisplayName(id: string): string {
  if (id === 'seiya') return FIGHTERS.seiya.name;
  if (id === 'shiryu') return FIGHTERS.shiryu.name;
  if (id === 'hyoga') return FIGHTERS.hyoga.name;
  if (id === 'shun') return FIGHTERS.shun.name;
  return EXPANDED_ROSTER_CATALOG[id]?.name ?? id;
}

/**
 * Resolves a playable FighterConfig for any Story Mode opponent or unlocked fighter ID,
 * keeping `config.id` as the base Bronze Saint (`seiya` | `shiryu` | `hyoga` | `shun`)
 * so all existing sprite slicing, grounding, flip logic, and 60 FPS frame data run cleanly.
 */
export function resolveFighterConfigForId(
  fighterId: FighterId,
  expandedId?: string
): FighterConfig {
  const entry = getExpandedRosterEntry(expandedId);
  if (!entry) return FIGHTERS[fighterId];

  const base = FIGHTERS[entry.baseSprite];
  const merged: FighterConfig = {
    ...base,
    name: entry.name,
    title: entry.title,
    constellation: entry.constellation,
    clothName: entry.clothName,
    quote: entry.quote,
    archetype: entry.archetype,
    palette: entry.palette,
    stats: {
      ...base.stats,
      maxHp: entry.maxHp ?? base.stats.maxHp,
    },
  };
  return applyExpandedMoveset(base, entry.id, merged);
}

/**
 * Offscreen pixel-replacement cache for expanded roster characters reusing the closest
 * Bronze Saint's v1 sprite sheet without touching the base Cloth caches.
 */
const MAX_EXPANDED_FRAME_CACHE = 40;
const expandedFrameCache = new Map<string, SeiyaSpriteFrame>();

export function releaseExpandedFrameCache(
  keepExpandedIds?: Array<string | undefined>
): void {
  const keepSet = new Set<string>();
  if (keepExpandedIds) {
    for (const id of keepExpandedIds) {
      if (id) keepSet.add(id);
    }
  }
  for (const [key, frame] of expandedFrameCache.entries()) {
    const ownerId = key.split(':')[0];
    if (keepSet.has(ownerId)) continue;
    try {
      frame.canvas.width = 0;
      frame.canvas.height = 0;
    } catch {
      // Ignore cleanup errors
    }
    expandedFrameCache.delete(key);
  }
}

export function getExpandedRecoloredFrame(
  expandedId: string,
  baseFrame: SeiyaSpriteFrame
): SeiyaSpriteFrame {
  const entry = EXPANDED_ROSTER_CATALOG[expandedId];
  if (!entry) return baseFrame;
  if (!baseFrame.canvas || baseFrame.canvas.width === 0 || baseFrame.canvas.height === 0) {
    return baseFrame;
  }

  const key = `${expandedId}:${baseFrame.id}`;
  const cached = expandedFrameCache.get(key);
  if (cached && cached.canvas.width > 0 && cached.canvas.height > 0) {
    // Refresh LRU order
    expandedFrameCache.delete(key);
    expandedFrameCache.set(key, cached);
    return cached;
  }

  let recoloredCanvas = baseFrame.canvas;
  if (entry.baseSprite === 'seiya') {
    recoloredCanvas = recolorSpriteCanvas(baseFrame.canvas, {
      id: 'divine',
      name: entry.clothName,
      shortLabel: entry.name,
      arcLabel: entry.title,
      swatchArmor: entry.palette.primary,
      swatchCloth: entry.palette.tunic,
      cosmoCore: entry.cosmoCore,
      cosmoGlow: entry.cosmoGlow,
      particleShape: entry.particleShape,
      overlay: 'none',
      armorRamp: entry.armorRamp,
      clothRamp: entry.clothRamp,
      goldRamp: entry.accentRamp,
      auraRamp: entry.auraRamp,
    });
  } else if (entry.baseSprite === 'shiryu') {
    recoloredCanvas = recolorShiryuSpriteCanvas(baseFrame.canvas, {
      id: 'divine',
      name: entry.clothName,
      shortLabel: entry.name,
      arcLabel: entry.title,
      overlayLabel: entry.clothName,
      swatchArmor: entry.palette.primary,
      swatchCloth: entry.palette.tunic,
      cosmoCore: entry.cosmoCore,
      cosmoGlow: entry.cosmoGlow,
      shieldRim: entry.palette.trim,
      particleShape: entry.particleShape,
      overlay: 'shield_v1',
      armorRamp: entry.armorRamp,
      clothRamp: entry.clothRamp,
      goldRamp: entry.accentRamp,
      auraRamp: entry.auraRamp,
    });
  } else if (entry.baseSprite === 'hyoga') {
    recoloredCanvas = recolorHyogaSpriteCanvas(baseFrame.canvas, {
      id: 'divine',
      name: entry.clothName,
      shortLabel: entry.name,
      arcLabel: entry.title,
      overlayLabel: entry.clothName,
      swatchArmor: entry.palette.primary,
      swatchCloth: entry.palette.tunic,
      cosmoCore: entry.cosmoCore,
      cosmoGlow: entry.cosmoGlow,
      particleShape: entry.particleShape,
      overlay: 'none',
      armorRamp: entry.armorRamp,
      trimRamp: entry.clothRamp,
      auraRamp: entry.auraRamp,
    });
  } else {
    recoloredCanvas = recolorShunSpriteCanvas(baseFrame.canvas, {
      id: 'divine',
      name: entry.clothName,
      shortLabel: entry.name,
      arcLabel: entry.title,
      overlayLabel: entry.clothName,
      swatchArmor: entry.palette.primary,
      swatchCloth: entry.palette.tunic,
      cosmoCore: entry.cosmoCore,
      cosmoGlow: entry.cosmoGlow,
      particleShape: entry.particleShape,
      overlay: 'none',
      armorRamp: entry.armorRamp,
      clothRamp: entry.clothRamp,
      silverRamp: entry.accentRamp,
      auraRamp: entry.auraRamp,
    });
  }

  const out: SeiyaSpriteFrame = {
    ...baseFrame,
    canvas: recoloredCanvas,
  };
  expandedFrameCache.set(key, out);
  while (expandedFrameCache.size > MAX_EXPANDED_FRAME_CACHE) {
    const oldestKey = expandedFrameCache.keys().next().value;
    if (!oldestKey) break;
    const evicted = expandedFrameCache.get(oldestKey);
    if (evicted && evicted.canvas !== baseFrame.canvas) {
      try {
        evicted.canvas.width = 0;
        evicted.canvas.height = 0;
      } catch {
        // Ignore cleanup errors
      }
    }
    expandedFrameCache.delete(oldestKey);
  }
  return out;
}
