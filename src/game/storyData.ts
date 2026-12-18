import { StageBackgroundId } from './types';

export interface StoryBattleDefinition {
  id: string;
  opponentId: string;
  label: string;
  unlocks: string[];
}

export interface StoryArcDefinition {
  id: string;
  order: number;
  title: string;
  stageBackground: StageBackgroundId;
  battles: StoryBattleDefinition[];
  arcClearReward?: {
    variants: string[];
  };
}

export interface StoryDataSchema {
  schemaVersion: string;
  unlockRules: {
    onBattleWin: 'unlockOpponent';
    persistTo: 'localStorage';
    storageKey: string;
  };
  arcs: StoryArcDefinition[];
}

export const STORY_DATA: StoryDataSchema = {
  schemaVersion: '1.1.0',
  unlockRules: {
    onBattleWin: 'unlockOpponent',
    persistTo: 'localStorage',
    storageKey: 'saint_seiya_cosmos_clash_save',
  },
  arcs: [
    {
      id: 'arc_01_galaxian_wars',
      order: 1,
      title: 'Galaxian Wars',
      stageBackground: 'galaxian_coliseum',
      battles: [
        { id: 'gw_01', opponentId: 'jabu', label: 'Unicorn Jabu', unlocks: ['jabu'] },
        { id: 'gw_02', opponentId: 'geki', label: 'Bear Geki', unlocks: ['geki'] },
        { id: 'gw_03', opponentId: 'ichi', label: 'Hydra Ichi', unlocks: ['ichi'] },
        { id: 'gw_04', opponentId: 'nachi', label: 'Wolf Nachi', unlocks: ['nachi'] },
        { id: 'gw_05', opponentId: 'ban', label: 'Lionet Ban', unlocks: ['ban'] },
        { id: 'gw_06', opponentId: 'ikki_bronze', label: 'Phoenix Ikki', unlocks: ['ikki', 'ikki_cloth_v1'] },
        {
          id: 'gw_07',
          opponentId: 'black_pegasus',
          label: 'Black Pegasus',
          unlocks: ['black_pegasus', 'black_dragon', 'black_swan', 'black_andromeda'],
        },
      ],
      arcClearReward: {
        variants: ['seiya_v2', 'shiryu_v2', 'hyoga_v2', 'shun_v2', 'ikki_v2'],
      },
    },
    {
      id: 'arc_02_silver_saints',
      order: 2,
      title: 'Silver Saints',
      stageBackground: 'sanctuary_cliffside',
      battles: [
        { id: 'ss_01', opponentId: 'misty', label: 'Lizard Misty', unlocks: ['misty'] },
        { id: 'ss_02', opponentId: 'shaina', label: 'Ophiuchus Shaina', unlocks: ['shaina'] },
        { id: 'ss_03', opponentId: 'marin', label: 'Eagle Marin', unlocks: ['marin'] },
        { id: 'ss_04', opponentId: 'algol', label: 'Perseus Algol', unlocks: ['algol'] },
        { id: 'ss_05', opponentId: 'algethi', label: 'Heracles Algethi', unlocks: ['algethi'] },
        { id: 'ss_06', opponentId: 'sirius', label: 'Canis Major Sirius', unlocks: ['sirius'] },
        { id: 'ss_07', opponentId: 'dio', label: 'Musca Dio', unlocks: ['dio'] },
        { id: 'ss_08', opponentId: 'jamian', label: 'Crow Jamian', unlocks: ['jamian'] },
        { id: 'ss_09', opponentId: 'babel', label: 'Centaurus Babel', unlocks: ['babel'] },
        { id: 'ss_10', opponentId: 'asterion', label: 'Hound Asterion', unlocks: ['asterion'] },
        { id: 'ss_11', opponentId: 'moses', label: 'Whale Moses', unlocks: ['moses'] },
      ],
      arcClearReward: { variants: ['seiya_v3_hint'] },
    },
    {
      id: 'arc_03_gold_temples',
      order: 3,
      title: '12 Gold Temples',
      stageBackground: 'sanctuary_gold_temple',
      battles: [
        { id: 'gt_01', opponentId: 'mu', label: 'Aries Mu', unlocks: ['mu'] },
        { id: 'gt_02', opponentId: 'aldebaran', label: 'Taurus Aldebaran', unlocks: ['aldebaran'] },
        { id: 'gt_03', opponentId: 'saga', label: 'Gemini Saga', unlocks: ['saga'] },
        { id: 'gt_04', opponentId: 'deathmask', label: 'Cancer Deathmask', unlocks: ['deathmask'] },
        { id: 'gt_05', opponentId: 'aiolia', label: 'Leo Aiolia', unlocks: ['aiolia'] },
        { id: 'gt_06', opponentId: 'shaka', label: 'Virgo Shaka', unlocks: ['shaka'] },
        { id: 'gt_07', opponentId: 'dohko', label: 'Libra Dohko', unlocks: ['dohko'] },
        { id: 'gt_08', opponentId: 'milo', label: 'Scorpio Milo', unlocks: ['milo'] },
        { id: 'gt_09', opponentId: 'aiolos', label: 'Sagittarius Aiolos', unlocks: ['aiolos'] },
        { id: 'gt_10', opponentId: 'shura', label: 'Capricorn Shura', unlocks: ['shura'] },
        { id: 'gt_11', opponentId: 'camus', label: 'Aquarius Camus', unlocks: ['camus'] },
        { id: 'gt_12', opponentId: 'aphrodite', label: 'Pisces Aphrodite', unlocks: ['aphrodite'] },
      ],
    },
    {
      id: 'arc_04_asgard',
      order: 4,
      title: 'Asgard',
      stageBackground: 'asgard_frozen_plains',
      battles: [
        { id: 'as_01', opponentId: 'thor', label: 'Phecda Thor', unlocks: ['thor'] },
        { id: 'as_02', opponentId: 'fenrir', label: 'Alioth Fenrir', unlocks: ['fenrir'] },
        { id: 'as_03', opponentId: 'hagen', label: 'Merak Hagen', unlocks: ['hagen'] },
        { id: 'as_04', opponentId: 'mime', label: 'Benetnasch Mime', unlocks: ['mime'] },
        { id: 'as_05', opponentId: 'alberich', label: 'Megrez Alberich', unlocks: ['alberich'] },
        { id: 'as_06', opponentId: 'syd', label: 'Mizar Syd', unlocks: ['syd', 'bud'] },
        { id: 'as_07', opponentId: 'siegfried', label: 'Dubhe Siegfried', unlocks: ['siegfried'] },
        { id: 'as_08', opponentId: 'hilda', label: 'Hilda of Polaris', unlocks: ['hilda', 'seiya_odin_robe'] },
      ],
    },
    {
      id: 'arc_05_poseidon',
      order: 5,
      title: 'Poseidon',
      stageBackground: 'poseidon_underwater_pillar',
      battles: [
        { id: 'po_01', opponentId: 'bian', label: 'Sea Horse Bian', unlocks: ['bian'] },
        { id: 'po_02', opponentId: 'io', label: 'Scylla Io', unlocks: ['io'] },
        { id: 'po_03', opponentId: 'krishna', label: 'Chrysaor Krishna', unlocks: ['krishna'] },
        { id: 'po_04', opponentId: 'kasa', label: 'Lyumnades Kasa', unlocks: ['kasa'] },
        { id: 'po_05', opponentId: 'isaak', label: 'Kraken Isaak', unlocks: ['isaak'] },
        { id: 'po_06', opponentId: 'sorrento', label: 'Siren Sorrento', unlocks: ['sorrento'] },
        { id: 'po_07', opponentId: 'kanon', label: 'Sea Dragon Kanon', unlocks: ['kanon'] },
        {
          id: 'po_08',
          opponentId: 'poseidon',
          label: 'Poseidon (Julian Solo)',
          unlocks: [
            'poseidon',
            'seiya_gold_sagittarius',
            'shiryu_gold_libra',
            'hyoga_gold_aquarius',
            'shun_gold_pisces',
            'ikki_gold_virgo',
          ],
        },
      ],
    },
    {
      id: 'arc_06_hades',
      order: 6,
      title: 'Hades',
      stageBackground: 'hades_elysium',
      battles: [
        {
          id: 'ha_01',
          opponentId: 'radamanthys',
          label: 'Wyvern Radamanthys',
          unlocks: ['radamanthys', 'seiya_v3', 'shiryu_v3', 'hyoga_v3', 'shun_v3', 'ikki_v3'],
        },
        { id: 'ha_02', opponentId: 'minos', label: 'Griffon Minos', unlocks: ['minos'] },
        { id: 'ha_03', opponentId: 'aiacos', label: 'Garuda Aiacos', unlocks: ['aiacos'] },
        {
          id: 'ha_04',
          opponentId: 'thanatos',
          label: 'Thanatos (God of Death)',
          unlocks: [
            'thanatos',
            'seiya_divine_cloth',
            'shiryu_divine_cloth',
            'hyoga_divine_cloth',
            'shun_divine_cloth',
          ],
        },
        {
          id: 'ha_05',
          opponentId: 'hypnos',
          label: 'Hypnos (God of Sleep)',
          unlocks: ['hypnos', 'ikki_divine_cloth'],
        },
        {
          id: 'ha_06',
          opponentId: 'hades',
          label: 'Hades (Emperor of the Underworld)',
          unlocks: ['hades', 'athena', 'athena_god_cloth'],
        },
      ],
    },
    {
      id: 'arc_07_soul_of_gold',
      order: 7,
      title: 'Soul of Gold',
      stageBackground: 'yggdrasil_asgard',
      battles: [
        { id: 'sog_01', opponentId: 'aiolia', label: 'Aiolia vs. Frodi', unlocks: ['aiolia_divine_gold', 'frodi'] },
        { id: 'sog_02', opponentId: 'aldebaran', label: 'Aldebaran vs. Heracles', unlocks: ['aldebaran_divine_gold'] },
        { id: 'sog_03', opponentId: 'mu', label: 'Mu vs. Fafner', unlocks: ['mu_divine_gold'] },
        { id: 'sog_04', opponentId: 'deathmask', label: 'Deathmask vs. Fafner', unlocks: ['deathmask_divine_gold'] },
        { id: 'sog_05', opponentId: 'camus', label: 'Camus vs. Surtr', unlocks: ['camus_divine_gold'] },
        { id: 'sog_06', opponentId: 'milo', label: 'Milo vs. Surtr', unlocks: ['milo_divine_gold'] },
        { id: 'sog_07', opponentId: 'shura', label: 'Shura vs. Camus', unlocks: ['shura_divine_gold'] },
        { id: 'sog_08', opponentId: 'aphrodite', label: 'Aphrodite vs. Andreas', unlocks: ['aphrodite_divine_gold'] },
        { id: 'sog_09', opponentId: 'shaka', label: 'Shaka vs. Baldr', unlocks: ['shaka_divine_gold'] },
        { id: 'sog_10', opponentId: 'dohko', label: 'Dohko vs. Utgarda', unlocks: ['dohko_divine_gold'] },
        { id: 'sog_11', opponentId: 'saga', label: 'Saga vs. Sigmund', unlocks: ['saga_divine_gold'] },
        { id: 'sog_12', opponentId: 'loki', label: 'God Loki (Final)', unlocks: ['loki', 'aiolos_divine_gold'] },
      ],
    },
    {
      id: 'arc_08_omega',
      order: 8,
      title: 'Saint Seiya Omega',
      stageBackground: 'omega_babel_tower',
      battles: [
        { id: 'om_01', opponentId: 'kouga', label: 'Pegasus Kouga', unlocks: ['kouga'] },
        { id: 'om_02', opponentId: 'mars', label: 'Mars (God of War)', unlocks: ['mars'] },
        { id: 'om_03', opponentId: 'saturn', label: 'Saturn (God of Time)', unlocks: ['saturn'] },
      ],
    },
    {
      id: 'arc_10_zeus_chapter',
      order: 9,
      title: 'The Zeus Chapter (Olympus)',
      stageBackground: 'olympus_zeus_throne',
      battles: [
        { id: 'ze_01', opponentId: 'artemis', label: 'Artemis (Goddess of the Moon)', unlocks: ['artemis'] },
        {
          id: 'ze_02',
          opponentId: 'apollo',
          label: 'Apollo (God of the Sun)',
          unlocks: [
            'apollo',
            'seiya_olympus_armor',
            'shiryu_olympus_armor',
            'hyoga_olympus_armor',
            'shun_olympus_armor',
            'ikki_olympus_armor',
          ],
        },
        { id: 'ze_03', opponentId: 'zeus', label: 'Zeus (King of Olympus)', unlocks: ['zeus'] },
        {
          id: 'ze_04',
          opponentId: 'athena_god_cloth',
          label: 'Athena (Saori Kido - God Cloth)',
          unlocks: ['athena', 'athena_god_cloth'],
        },
      ],
    },
  ],
};

export interface StorySaveState {
  version: string;
  clearedBattleIds: string[];
  unlockedIds: string[];
  updatedAt: number;
}

export const DEFAULT_UNLOCKED_IDS = ['seiya', 'shiryu', 'hyoga', 'shun'];

export const ALL_STORY_UNLOCKABLE_IDS: string[] = Array.from(
  new Set([
    ...DEFAULT_UNLOCKED_IDS,
    ...STORY_DATA.arcs.flatMap((arc) => [
      ...arc.battles.flatMap((b) => [b.opponentId, ...b.unlocks]),
      ...(arc.arcClearReward?.variants ?? []),
    ]),
  ])
);

export const ALL_STORY_BATTLES: Array<{
  arc: StoryArcDefinition;
  battle: StoryBattleDefinition;
}> = STORY_DATA.arcs.flatMap((arc) =>
  arc.battles.map((battle) => ({ arc, battle }))
);

export const TOTAL_STORY_BATTLES = ALL_STORY_BATTLES.length;

export function findStoryBattle(battleId: string): {
  arc: StoryArcDefinition;
  battle: StoryBattleDefinition;
} | null {
  for (const entry of ALL_STORY_BATTLES) {
    if (entry.battle.id === battleId) return entry;
  }
  return null;
}

export function getNextStoryBattle(
  afterBattleId?: string
): { arc: StoryArcDefinition; battle: StoryBattleDefinition } | null {
  if (!afterBattleId) return ALL_STORY_BATTLES[0] ?? null;
  const idx = ALL_STORY_BATTLES.findIndex((b) => b.battle.id === afterBattleId);
  if (idx < 0 || idx + 1 >= ALL_STORY_BATTLES.length) return null;
  return ALL_STORY_BATTLES[idx + 1];
}

export function loadStorySave(): StorySaveState {
  const fallback: StorySaveState = {
    version: STORY_DATA.schemaVersion,
    clearedBattleIds: [],
    unlockedIds: [...DEFAULT_UNLOCKED_IDS],
    updatedAt: 0,
  };
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORY_DATA.unlockRules.storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StorySaveState>;
    const removedIds = new Set(['lc_01', 'lc_02', 'lc_03', 'tenma', 'albafica', 'kagaho', 'alone', 'hades_alone']);
    const clearedBattleIds = Array.isArray(parsed.clearedBattleIds)
      ? Array.from(
          new Set(
            parsed.clearedBattleIds.filter(
              (s): s is string => typeof s === 'string' && !removedIds.has(s)
            )
          )
        )
      : [];
    const unlockedIds = Array.isArray(parsed.unlockedIds)
      ? Array.from(
          new Set(
            parsed.unlockedIds.filter(
              (s): s is string => typeof s === 'string' && !removedIds.has(s)
            )
          )
        )
      : [...DEFAULT_UNLOCKED_IDS];
    return {
      version: STORY_DATA.schemaVersion,
      clearedBattleIds,
      unlockedIds,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return fallback;
  }
}

export function persistStorySave(save: StorySaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORY_DATA.unlockRules.storageKey,
      JSON.stringify(save)
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function recordStoryBattleVictory(battleId: string): {
  save: StorySaveState;
  newlyUnlocked: string[];
} {
  const current = loadStorySave();
  const found = findStoryBattle(battleId);
  if (!found) {
    return { save: current, newlyUnlocked: [] };
  }

  const prevUnlocked = new Set(current.unlockedIds);
  const clearedSet = new Set(current.clearedBattleIds);
  clearedSet.add(battleId);

  const unlockedSet = new Set(prevUnlocked);
  for (const id of found.battle.unlocks) {
    unlockedSet.add(id);
  }

  // Check if entire arc is now cleared to grant arcClearReward variants
  if (found.arc.arcClearReward?.variants) {
    const arcComplete = found.arc.battles.every((b) => clearedSet.has(b.id));
    if (arcComplete) {
      for (const variantId of found.arc.arcClearReward.variants) {
        unlockedSet.add(variantId);
      }
    }
  }

  const newlyUnlocked = Array.from(unlockedSet).filter(
    (id) => !prevUnlocked.has(id)
  );

  const nextSave: StorySaveState = {
    version: STORY_DATA.schemaVersion,
    clearedBattleIds: Array.from(clearedSet),
    unlockedIds: Array.from(unlockedSet),
    updatedAt: Date.now(),
  };
  persistStorySave(nextSave);
  return { save: nextSave, newlyUnlocked };
}

export function isStoryUnlockReady(id: string, save: StorySaveState): boolean {
  return save.unlockedIds.includes(id);
}

export const STAGE_BACKGROUND_LABELS: Record<StageBackgroundId, string> = {
  galaxian_coliseum: 'Galaxian Coliseum',
  sanctuary_cliffside: 'Sanctuary Cliffside',
  sanctuary_gold_temple: 'Twelve Gold Temples',
  asgard_frozen_plains: 'Asgard Frozen Plains',
  poseidon_underwater_pillar: 'Poseidon Sea Pillar',
  hades_elysium: 'Hades Elysium',
  yggdrasil_asgard: 'Yggdrasil Asgard',
  omega_babel_tower: 'Omega Babel Tower',
  olympus_zeus_throne: 'Olympus Zeus Throne',
};
