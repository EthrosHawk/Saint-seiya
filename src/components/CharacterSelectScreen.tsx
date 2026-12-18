import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Map as MapIcon,
  Music,
  Search,
  Shuffle,
  Sparkles,
  Swords,
  Wifi,
  X,
} from 'lucide-react';
import {
  releaseUnusedCustomSprites,
  resolveCustomSpriteKey,
} from '../game/customFighterSprites';
import { getMovesetPreviewForFighter } from '../game/expandedMovesets';
import {
  EXPANDED_FIGHTER_LIST,
  ExpandedCategory,
  ExpandedRosterEntry,
  getExpandedRosterEntry,
  releaseExpandedFrameCache,
} from '../game/expandedRoster';
import { FIGHTER_LIST, FIGHTERS } from '../game/fighters';
import { isHyogaClothId } from '../game/hyogaCloths';
import { releaseHyogaSpriteSheet } from '../game/hyogaSpriteSheet';
import { isSeiyaClothId } from '../game/seiyaCloths';
import { releaseSeiyaSpriteSheet } from '../game/seiyaSpriteSheet';
import { isShiryuClothId } from '../game/shiryuCloths';
import { releaseShiryuSpriteSheet } from '../game/shiryuSpriteSheet';
import { isShunClothId } from '../game/shunCloths';
import { releaseShunSpriteSheet } from '../game/shunSpriteSheet';
import { soundEngine } from '../game/sound';
import {
  STAGE_BACKDROP_IMAGES,
  preloadStageBackdrop,
} from '../game/stageRenderer';
import {
  STAGE_BACKGROUND_LABELS,
  STORY_DATA,
  StorySaveState,
} from '../game/storyData';
import {
  AIDifficulty,
  FighterClothId,
  FighterId,
  MatchMode,
  StageBackgroundId,
} from '../game/types';
import {
  CLOTH_STORY_TOKEN_MAP,
  FighterSpriteCanvas,
  getClothOptionsForBase,
  preloadClothForBase,
} from './FighterPreviewCanvas';

export interface OnlineCharSelectSyncProps {
  role: 'host' | 'client';
  p1Username: string;
  p2Username: string;
  p1Ready: boolean;
  p2Ready: boolean;
  p1CursorKey?: string;
  p2CursorKey?: string;
  pingMs: number | null;
  reconnecting?: boolean;
  roomLabel: string;
  onCursorHover: (key: string) => void;
  onToggleReady: () => void;
}

interface CharacterSelectScreenProps {
  mode: MatchMode;
  aiDifficulty: AIDifficulty;
  p1Id: FighterId;
  p2Id: FighterId;
  p1Cloth: FighterClothId;
  p2Cloth: FighterClothId;
  p1ExpandedId?: string;
  p2ExpandedId?: string;
  selectedStage: StageBackgroundId;
  storySave: StorySaveState;
  onlineSync?: OnlineCharSelectSyncProps;
  bgmEnabled?: boolean;
  muted?: boolean;
  onToggleBgm?: () => void;
  onModeChange: (m: MatchMode) => void;
  onDifficultyChange: (d: AIDifficulty) => void;
  onSelectP1: (id: FighterId, expandedId?: string) => void;
  onSelectP2: (id: FighterId, expandedId?: string) => void;
  onSelectP1Cloth: (c: FighterClothId) => void;
  onSelectP2Cloth: (c: FighterClothId) => void;
  onSelectStage: (stage: StageBackgroundId) => void;
  onStartMatch: () => void;
  onBackToMenu: () => void;
}

type GridFilter = 'all' | ExpandedCategory;

const FILTER_TABS: Array<{ id: GridFilter; label: string }> = [
  { id: 'all', label: 'All Saints' },
  { id: 'bronze', label: 'Bronze' },
  { id: 'black', label: 'Black' },
  { id: 'silver', label: 'Silver' },
  { id: 'gold', label: 'Gold' },
  { id: 'asgard', label: 'Asgard' },
  { id: 'poseidon', label: 'Poseidon' },
  { id: 'hades', label: 'Hades' },
  { id: 'divine_gold', label: 'Divine Gold' },
  { id: 'omega', label: 'Omega' },
  { id: 'olympus', label: 'Olympus' },
];

const ALL_STAGES = Object.keys(STAGE_BACKGROUND_LABELS) as StageBackgroundId[];

const STAGE_VISUAL_META: Record<
  StageBackgroundId,
  { saga: string; gradient: string; accent: string }
> = {
  sanctuary_gold_temple: {
    saga: 'Sanctuary',
    gradient: 'linear-gradient(180deg, #05091a 0%, #2b2c54 55%, #d97706 100%)',
    accent: '#fbbf24',
  },
  galaxian_coliseum: {
    saga: 'Galaxian Wars',
    gradient: 'linear-gradient(180deg, #040717 0%, #312e81 55%, #c026d3 100%)',
    accent: '#e879f9',
  },
  sanctuary_cliffside: {
    saga: 'Sanctuary',
    gradient: 'linear-gradient(180deg, #040814 0%, #334155 55%, #ea580c 100%)',
    accent: '#fb923c',
  },
  asgard_frozen_plains: {
    saga: 'Asgard',
    gradient: 'linear-gradient(180deg, #020817 0%, #0c2d48 55%, #67e8f9 100%)',
    accent: '#67e8f9',
  },
  poseidon_underwater_pillar: {
    saga: 'Poseidon',
    gradient: 'linear-gradient(180deg, #020a18 0%, #0c4a6e 55%, #38bdf8 100%)',
    accent: '#38bdf8',
  },
  hades_elysium: {
    saga: 'Hades',
    gradient: 'linear-gradient(180deg, #04020c 0%, #3b0764 55%, #be123c 100%)',
    accent: '#fb7185',
  },
  yggdrasil_asgard: {
    saga: 'Soul of Gold',
    gradient: 'linear-gradient(180deg, #020a12 0%, #064e3b 55%, #facc15 100%)',
    accent: '#fde047',
  },
  omega_babel_tower: {
    saga: 'Omega',
    gradient: 'linear-gradient(180deg, #030712 0%, #312e81 55%, #38bdf8 100%)',
    accent: '#60a5fa',
  },
  olympus_zeus_throne: {
    saga: 'Olympus',
    gradient: 'linear-gradient(180deg, #06081a 0%, #4338ca 55%, #fef08a 100%)',
    accent: '#fef08a',
  },
};

interface GridFighterItem {
  key: string;
  name: string;
  constellation: string;
  baseId: FighterId;
  expandedId?: string;
  category: ExpandedCategory;
  accentColor: string;
  unlocked: boolean;
  unlockHint?: string;
}

export const CharacterSelectScreen: React.FC<CharacterSelectScreenProps> = ({
  mode,
  aiDifficulty,
  p1Id,
  p2Id,
  p1Cloth,
  p2Cloth,
  p1ExpandedId,
  p2ExpandedId,
  selectedStage,
  storySave,
  onlineSync,
  bgmEnabled = true,
  muted = false,
  onToggleBgm,
  onModeChange,
  onDifficultyChange,
  onSelectP1,
  onSelectP2,
  onSelectP1Cloth,
  onSelectP2Cloth,
  onSelectStage,
  onStartMatch,
  onBackToMenu,
}) => {
  // Keep only the 2 currently highlighted P1/P2 sprite sheets & cloths decoded in VRAM
  useEffect(() => {
    const custom1 = resolveCustomSpriteKey(p1ExpandedId);
    const custom2 = resolveCustomSpriteKey(p2ExpandedId);
    releaseUnusedCustomSprites([custom1, custom2]);
    releaseExpandedFrameCache([p1ExpandedId, p2ExpandedId]);

    const p1Base = getExpandedRosterEntry(p1ExpandedId)?.baseSprite ?? p1Id;
    const p2Base = getExpandedRosterEntry(p2ExpandedId)?.baseSprite ?? p2Id;
    const needBase = (id: FighterId) =>
      (!custom1 && p1Base === id) || (!custom2 && p2Base === id);

    releaseSeiyaSpriteSheet(needBase('seiya'), [
      !custom1 && !p1ExpandedId && p1Base === 'seiya' && isSeiyaClothId(p1Cloth)
        ? p1Cloth
        : undefined,
      !custom2 && !p2ExpandedId && p2Base === 'seiya' && isSeiyaClothId(p2Cloth)
        ? p2Cloth
        : undefined,
    ]);
    releaseShiryuSpriteSheet(needBase('shiryu'), [
      !custom1 && !p1ExpandedId && p1Base === 'shiryu' && isShiryuClothId(p1Cloth)
        ? p1Cloth
        : undefined,
      !custom2 && !p2ExpandedId && p2Base === 'shiryu' && isShiryuClothId(p2Cloth)
        ? p2Cloth
        : undefined,
    ]);
    releaseHyogaSpriteSheet(needBase('hyoga'), [
      !custom1 && !p1ExpandedId && p1Base === 'hyoga' && isHyogaClothId(p1Cloth)
        ? p1Cloth
        : undefined,
      !custom2 && !p2ExpandedId && p2Base === 'hyoga' && isHyogaClothId(p2Cloth)
        ? p2Cloth
        : undefined,
    ]);
    releaseShunSpriteSheet(needBase('shun'), [
      !custom1 && !p1ExpandedId && p1Base === 'shun' && isShunClothId(p1Cloth)
        ? p1Cloth
        : undefined,
      !custom2 && !p2ExpandedId && p2Base === 'shun' && isShunClothId(p2Cloth)
        ? p2Cloth
        : undefined,
    ]);
  }, [p1Id, p2Id, p1Cloth, p2Cloth, p1ExpandedId, p2ExpandedId]);

  useEffect(() => {
    preloadStageBackdrop(selectedStage);
  }, [selectedStage]);
  const isOnline = Boolean(onlineSync);
  const myOnlineSlot: 0 | 1 = onlineSync?.role === 'client' ? 1 : 0;
  const myOnlineReady = onlineSync
    ? onlineSync.role === 'host'
      ? onlineSync.p1Ready
      : onlineSync.p2Ready
    : false;
  const [activeSlot, setActiveSlot] = useState<0 | 1>(isOnline ? myOnlineSlot : 0);
  const effectiveSlot: 0 | 1 = isOnline ? myOnlineSlot : activeSlot;
  const [filter, setFilter] = useState<GridFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stagePickerOpen, setStagePickerOpen] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<string>('');

  useEffect(() => {
    if (!stagePickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStagePickerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stagePickerOpen]);

  const unlockedSet = useMemo(() => new Set(storySave.unlockedIds), [storySave.unlockedIds]);

  const unlockHintMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const arc of STORY_DATA.arcs) {
      for (const b of arc.battles) {
        for (const u of b.unlocks) {
          if (!map.has(u)) {
            map.set(u, `${arc.title} · Defeat ${b.label}`);
          }
        }
      }
    }
    return map;
  }, []);

  const gridItems: GridFighterItem[] = useMemo(() => {
    const baseItems: GridFighterItem[] = FIGHTER_LIST.map((f) => ({
      key: f.id,
      name: f.name,
      constellation: f.constellation,
      baseId: f.id,
      category: 'bronze',
      accentColor: f.palette.cosmoGlow,
      unlocked: unlockedSet.has(f.id),
      unlockHint: 'Unlocked by default',
    }));

    const expandedItems: GridFighterItem[] = EXPANDED_FIGHTER_LIST.map(
      (e: ExpandedRosterEntry) => ({
        key: e.id,
        name: e.name,
        constellation: e.constellation,
        baseId: e.baseSprite,
        expandedId: e.id,
        category: e.category,
        accentColor: e.cosmoGlow,
        unlocked: unlockedSet.has(e.id),
        unlockHint: unlockHintMap.get(e.id) ?? 'Story Mode Unlock',
      })
    );

    return [...baseItems, ...expandedItems];
  }, [unlockedSet, unlockHintMap]);

  const unlockedByCategory = useMemo(() => {
    const counts = new Map<GridFilter, { unlocked: number; total: number }>();
    counts.set('all', {
      unlocked: gridItems.filter((i) => i.unlocked).length,
      total: gridItems.length,
    });
    for (const item of gridItems) {
      const prev = counts.get(item.category) ?? { unlocked: 0, total: 0 };
      counts.set(item.category, {
        unlocked: prev.unlocked + (item.unlocked ? 1 : 0),
        total: prev.total + 1,
      });
    }
    return counts;
  }, [gridItems]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const byCategory =
      filter === 'all'
        ? gridItems
        : gridItems.filter((item) => item.category === filter);
    const list = query
      ? byCategory.filter((item) => {
          if (item.unlocked) {
            return (
              item.name.toLowerCase().includes(query) ||
              item.constellation.toLowerCase().includes(query) ||
              item.category.replace('_', ' ').toLowerCase().includes(query)
            );
          }
          return (
            'locked saint'.includes(query) ||
            item.category.replace('_', ' ').toLowerCase().includes(query)
          );
        })
      : byCategory;
    const unlocked = list.filter((i) => i.unlocked);
    const locked = list.filter((i) => !i.unlocked);
    return [...unlocked, ...locked];
  }, [gridItems, filter, searchQuery]);

  const stageIdx = Math.max(0, ALL_STAGES.indexOf(selectedStage));
  const currentStageMeta = STAGE_VISUAL_META[selectedStage];
  const cycleStage = (delta: number) => {
    soundEngine.playMenuMove();
    const next = (stageIdx + delta + ALL_STAGES.length) % ALL_STAGES.length;
    onSelectStage(ALL_STAGES[next]);
  };

  const handlePickRandomStage = () => {
    if (onlineSync?.role === 'client') return;
    const candidates = ALL_STAGES.filter((s) => s !== selectedStage);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? ALL_STAGES[0];
    soundEngine.playMenuConfirm();
    onSelectStage(pick);
    setStagePickerOpen(false);
  };

  const handlePickGridItem = (
    item: GridFighterItem,
    forceSlot?: 0 | 1
  ) => {
    if (!item.unlocked) {
      soundEngine.playBlock();
      setLockedNotice(`${item.name} — ${item.unlockHint}`);
      return;
    }
    if (isOnline && myOnlineReady) {
      soundEngine.playBlock();
      setLockedNotice('Uncheck READY first to change your Saint.');
      return;
    }
    setLockedNotice('');
    soundEngine.playMenuConfirm();
    const targetSlot = isOnline ? myOnlineSlot : forceSlot ?? activeSlot;
    if (targetSlot === 0) {
      onSelectP1(item.baseId, item.expandedId);
    } else {
      onSelectP2(item.baseId, item.expandedId);
    }
  };

  const handlePickRandomFighter = () => {
    if (isOnline && myOnlineReady) {
      soundEngine.playBlock();
      setLockedNotice('Uncheck READY first to change your Saint.');
      return;
    }
    const unlockedInView = filteredItems.filter((item) => item.unlocked);
    const pool =
      unlockedInView.length > 0
        ? unlockedInView
        : gridItems.filter((item) => item.unlocked);
    if (pool.length === 0) return;
    const currentKey =
      effectiveSlot === 0 ? (p1ExpandedId ?? p1Id) : (p2ExpandedId ?? p2Id);
    const nonDuplicate =
      pool.length > 1 ? pool.filter((item) => item.key !== currentKey) : pool;
    const chosen = nonDuplicate[Math.floor(Math.random() * nonDuplicate.length)];
    if (chosen) {
      handlePickGridItem(chosen);
    }
  };

  const unlockedCount = unlockedByCategory.get('all')?.unlocked ?? 0;
  const p2ShortLabel =
    mode === 'online_2p' || mode === 'local_2p'
      ? 'P2'
      : mode === 'practice'
      ? 'DM'
      : 'CPU';
  const p2ActionLabel =
    mode === 'online_2p' || mode === 'local_2p'
      ? 'Assign P2'
      : mode === 'practice'
      ? 'Assign Dummy'
      : 'Assign CPU';

  const p1DisplayName = useMemo(() => {
    const exp = getExpandedRosterEntry(p1ExpandedId);
    return exp ? exp.name : FIGHTERS[p1Id].name;
  }, [p1Id, p1ExpandedId]);

  const p2DisplayName = useMemo(() => {
    const exp = getExpandedRosterEntry(p2ExpandedId);
    return exp ? exp.name : FIGHTERS[p2Id].name;
  }, [p2Id, p2ExpandedId]);

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#050814] via-[#0c142c] to-[#171210] text-slate-100 p-2.5 sm:p-4 overflow-hidden">
      {/* Top Arcade Select Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/25 pb-2 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuMove();
              onBackToMenu();
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Menu</span>
          </button>
          <div>
            <p className="text-[10px] tracking-[0.22em] text-amber-300/90 font-semibold uppercase">
              {onlineSync
                ? `Online Versus · ${onlineSync.roomLabel}`
                : mode === 'practice'
                ? 'Practice Lab · Select Fighters'
                : mode === 'local_2p'
                ? 'Versus Mode · Local 2P'
                : 'Versus Mode · 1P vs CPU'}
            </p>
            <h1 className="font-sanctuary text-lg sm:text-2xl font-black text-white leading-tight">
              Character Select
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onlineSync ? (
            <div className="flex items-center gap-2">
              {onlineSync.reconnecting && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/60 text-xs font-bold text-amber-200 animate-pulse">
                  Reconnecting...
                </span>
              )}
              <span className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-sky-400/50 text-xs font-mono font-bold text-sky-200 flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {onlineSync.pingMs !== null ? `${onlineSync.pingMs} ms` : 'Online'}
                </span>
              </span>
            </div>
          ) : (
            <>
              {mode !== 'practice' && (
                <div className="flex items-center p-1 bg-slate-950/85 border border-slate-700/80 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onModeChange('1p_ai')}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                      mode === '1p_ai'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    1P vs CPU
                  </button>
                  <button
                    type="button"
                    onClick={() => onModeChange('local_2p')}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                      mode === 'local_2p'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Local 2P
                  </button>
                </div>
              )}

              {mode === '1p_ai' && (
                <div className="flex items-center p-1 bg-slate-950/85 border border-slate-700/80 rounded-lg">
                  {(['easy', 'normal', 'hard'] as AIDifficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onDifficultyChange(d)}
                      className={`px-2.5 py-1.5 text-xs font-semibold capitalize rounded-md whitespace-nowrap transition-colors ${
                        aiDifficulty === d
                          ? d === 'hard'
                            ? 'bg-rose-400 text-slate-950'
                            : d === 'easy'
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-sky-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {onToggleBgm && (
            <button
              type="button"
              onClick={onToggleBgm}
              aria-label={bgmEnabled && !muted ? 'Disable Synth BGM' : 'Enable Synth BGM'}
              title={
                muted
                  ? 'Audio is muted in Settings'
                  : bgmEnabled
                  ? 'Synth BGM On (click to mute music)'
                  : 'Synth BGM Off (click to enable music)'
              }
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                bgmEnabled && !muted
                  ? 'bg-slate-900/90 border-amber-400/50 text-amber-200 hover:bg-slate-800'
                  : 'bg-slate-950/90 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Music className={`w-3.5 h-3.5 ${bgmEnabled && !muted ? 'text-amber-300' : 'text-slate-500'}`} />
              <span className="hidden sm:inline">{bgmEnabled && !muted ? 'BGM' : 'BGM Off'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main 3-Column Arcade Character Select Grid (Collision-Free Flex/Grid) */}
      <main className="relative z-10 flex-1 min-h-0 my-2.5 overflow-y-auto touch-pan-y lg:overflow-hidden grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_260px] xl:grid-cols-[296px_minmax(0,1fr)_296px] gap-3 items-stretch">
        {/* Left Column on Desktop (Below Roster on Mobile/Tablet): P1 Preview & Cloth Selector */}
        <FighterSlotPanel
          slotLabel={onlineSync ? `P1 · ${onlineSync.p1Username}` : 'PLAYER 1'}
          accent="sky"
          isActiveSlot={effectiveSlot === 0}
          fighterId={p1Id}
          clothId={p1Cloth}
          expandedId={p1ExpandedId}
          mirrored={false}
          unlockedSet={unlockedSet}
          readyState={onlineSync ? onlineSync.p1Ready : undefined}
          canEditCloth={!onlineSync || (onlineSync.role === 'host' && !onlineSync.p1Ready)}
          className="order-2 lg:order-1"
          onActivateSlot={() => {
            if (!isOnline) setActiveSlot(0);
          }}
          onSelectCloth={onSelectP1Cloth}
          onSwitchToBase={() => onSelectP1(p1Id, undefined)}
        />

        {/* Center Column (First on Mobile/Tablet): Central Roster Grid */}
        <section className="order-1 lg:order-2 flex flex-col min-h-[340px] lg:h-full lg:min-h-0 rounded-xl bg-slate-950/85 border border-amber-500/35 p-2.5 sm:p-3 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 shrink-0">
            {onlineSync ? (
              <div className="flex items-center gap-2 text-xs font-bold">
                <span
                  className={`px-2.5 py-1 rounded-md border ${
                    onlineSync.role === 'host'
                      ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                      : 'bg-emerald-400/20 border-emerald-400 text-emerald-200'
                  }`}
                >
                  You control {onlineSync.role === 'host' ? 'P1 (Host)' : 'P2 (Challenger)'}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 p-0.5 bg-slate-900 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuMove();
                    setActiveSlot(0);
                  }}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                    activeSlot === 0
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Assign P1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuMove();
                    setActiveSlot(1);
                  }}
                  className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                    activeSlot === 1
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p2ActionLabel}
                </button>
              </div>
            )}

            <span className="text-[11px] font-semibold text-amber-200/90 tabular-nums whitespace-nowrap">
              {unlockedCount} / {gridItems.length} Unlocked
            </span>
          </div>

          {/* Mobile/Tablet Quick Matchup Summary */}
          <div className="lg:hidden grid grid-cols-2 gap-2 mb-2 shrink-0 text-xs">
            <button
              type="button"
              onClick={() => {
                if (!isOnline) setActiveSlot(0);
              }}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                effectiveSlot === 0
                  ? 'bg-sky-950/60 border-sky-400 text-white'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300'
              }`}
            >
              <span className="text-[10px] font-black text-sky-300 shrink-0">
                {onlineSync ? (onlineSync.p1Ready ? 'P1 ✓' : 'P1') : 'P1'}
              </span>
              <span className="truncate font-semibold">{p1DisplayName}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isOnline) setActiveSlot(1);
              }}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                effectiveSlot === 1
                  ? 'bg-emerald-950/60 border-emerald-400 text-white'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300'
              }`}
            >
              <span className="text-[10px] font-black text-emerald-300 shrink-0">
                {onlineSync ? (onlineSync.p2Ready ? 'P2 ✓' : 'P2') : p2ShortLabel}
              </span>
              <span className="truncate font-semibold">{p2DisplayName}</span>
            </button>
          </div>

          {/* Active Assignment Prompt */}
          <p className="text-[11px] text-slate-300 mb-2 shrink-0">
            Choosing for{' '}
            <span
              className={
                effectiveSlot === 0
                  ? 'font-bold text-sky-300'
                  : 'font-bold text-emerald-300'
              }
            >
              {effectiveSlot === 0
                ? `${onlineSync ? onlineSync.p1Username : 'PLAYER 1'} (${p1DisplayName})`
                : `${
                    onlineSync
                      ? onlineSync.p2Username
                      : mode === 'local_2p'
                      ? 'PLAYER 2'
                      : mode === 'practice'
                      ? 'TRAINING DUMMY'
                      : 'CPU OPPONENT'
                  } (${p2DisplayName})`}
            </span>
            {!isOnline && (
              <span className="hidden sm:inline text-slate-400">
                {' '}
                · Select any unlocked portrait below (Shift+Click for {p2ShortLabel})
              </span>
            )}
          </p>

          {/* Compact Search + Random Fighter Strip */}
          <div className="flex items-center gap-2 mb-2 shrink-0">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Saint or constellation..."
                aria-label="Search Saint or constellation"
                className="w-full min-h-[34px] pl-8 pr-7 py-1 rounded-lg bg-slate-900/90 border border-slate-700/90 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/80"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handlePickRandomFighter}
              disabled={isOnline && myOnlineReady}
              title="Pick a random unlocked Saint for the active slot"
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-amber-400/40 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-300" />
              <span>Random</span>
            </button>
          </div>

          {/* Arc Filter Strip */}
          <div className="flex flex-wrap gap-1 mb-2 pb-2 border-b border-slate-800/80 shrink-0">
            {FILTER_TABS.map((tab) => {
              const counts = unlockedByCategory.get(tab.id);
              const unlockedInTab = counts?.unlocked ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuMove();
                    setFilter(tab.id);
                  }}
                  className={`px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    filter === tab.id
                      ? 'bg-amber-400 text-slate-950'
                      : unlockedInTab > 0
                      ? 'bg-slate-900 text-slate-200 hover:text-white border border-slate-700'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800/80'
                  }`}
                >
                  {tab.label}
                  {tab.id !== 'all' && unlockedInTab > 0 ? ` (${unlockedInTab})` : ''}
                </button>
              );
            })}
          </div>

          {/* Multi-Row Portrait Grid */}
          <div className="flex-1 min-h-0 max-h-[340px] lg:max-h-none overflow-y-auto touch-pan-y pr-1">
            {filteredItems.length === 0 ? (
              <div className="h-full min-h-[140px] flex flex-col items-center justify-center gap-2 text-center px-4 py-6">
                <p className="text-xs font-semibold text-slate-300">
                  No Saints matched “{searchQuery}”.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilter('all');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-xs font-semibold text-amber-200"
                >
                  Clear Filter
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-2">
              {filteredItems.map((item) => {
                const isP1Selected =
                  (item.expandedId && p1ExpandedId === item.expandedId) ||
                  (!item.expandedId && !p1ExpandedId && p1Id === item.baseId);
                const isP2Selected =
                  (item.expandedId && p2ExpandedId === item.expandedId) ||
                  (!item.expandedId && !p2ExpandedId && p2Id === item.baseId);

                const isP1Cursor =
                  onlineSync && onlineSync.p1CursorKey === item.key && !isP1Selected;
                const isP2Cursor =
                  onlineSync && onlineSync.p2CursorKey === item.key && !isP2Selected;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => {
                      if (onlineSync && item.unlocked && !myOnlineReady) {
                        onlineSync.onCursorHover(item.key);
                      }
                    }}
                    onClick={(e) =>
                      handlePickGridItem(item, e.shiftKey ? 1 : undefined)
                    }
                    onContextMenu={(e) => {
                      e.preventDefault();
                      handlePickGridItem(item, 1);
                    }}
                    title={
                      item.unlocked
                        ? `${item.name} · ${item.constellation}`
                        : `Locked: ${item.unlockHint}`
                    }
                    className={`group relative flex flex-col items-center p-1.5 rounded-lg border text-center transition-colors min-h-[104px] ${
                      !item.unlocked
                        ? 'bg-slate-950/65 border-slate-800/70 opacity-60 hover:opacity-85'
                        : isP1Selected && isP2Selected
                        ? 'bg-slate-900 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                        : isP1Selected
                        ? 'bg-sky-950/50 border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
                        : isP2Selected
                        ? 'bg-emerald-950/50 border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                        : isP1Cursor
                        ? 'bg-sky-950/25 border-sky-400/70 ring-1 ring-sky-400/50'
                        : isP2Cursor
                        ? 'bg-emerald-950/25 border-emerald-400/70 ring-1 ring-emerald-400/50'
                        : 'bg-slate-900/80 border-slate-700/80 hover:border-amber-400/80 hover:bg-slate-900'
                    }`}
                  >
                    {/* Dedicated top badge strip so badges never collide with character sprite */}
                    <div className="w-full h-4 flex items-center justify-between gap-1 mb-0.5 shrink-0 pointer-events-none">
                      {isP1Selected ? (
                        <span className="px-1 py-0.5 rounded bg-sky-400 text-slate-950 text-[9px] font-black leading-none whitespace-nowrap">
                          P1
                        </span>
                      ) : (
                        <span />
                      )}
                      {isP2Selected ? (
                        <span className="px-1 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black leading-none whitespace-nowrap">
                          {p2ShortLabel}
                        </span>
                      ) : null}
                    </div>

                    <FighterSpriteCanvas
                      fighterId={item.baseId}
                      clothId={
                        !item.expandedId
                          ? isP1Selected
                            ? p1Cloth
                            : isP2Selected
                            ? p2Cloth
                            : 'v1'
                          : 'v1'
                      }
                      expandedId={item.expandedId}
                      locked={!item.unlocked}
                      size={84}
                      thumbnailOnly={true}
                      className="w-14 h-14 sm:w-16 sm:h-16"
                    />
                    <span className="mt-1 w-full truncate text-[10px] font-semibold text-slate-200 leading-tight">
                      {item.unlocked ? item.name : 'Locked Saint'}
                    </span>
                  </button>
                );
              })}
            </div>
            )}
          </div>

          {lockedNotice && (
            <div className="mt-2 px-2.5 py-1.5 rounded bg-slate-900/95 border border-slate-700 text-[11px] text-amber-200 flex items-center gap-1.5 shrink-0">
              <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{lockedNotice}</span>
            </div>
          )}
        </section>

        {/* Right Column on Desktop: P2 / CPU / Dummy Preview & Cloth Selector */}
        <FighterSlotPanel
          slotLabel={
            onlineSync
              ? `P2 · ${onlineSync.p2Username}`
              : mode === 'local_2p'
              ? 'PLAYER 2'
              : mode === 'practice'
              ? 'TRAINING DUMMY'
              : 'CPU OPPONENT'
          }
          accent="emerald"
          isActiveSlot={effectiveSlot === 1}
          fighterId={p2Id}
          clothId={p2Cloth}
          expandedId={p2ExpandedId}
          mirrored={true}
          unlockedSet={unlockedSet}
          readyState={onlineSync ? onlineSync.p2Ready : undefined}
          canEditCloth={!onlineSync || (onlineSync.role === 'client' && !onlineSync.p2Ready)}
          className="order-3"
          onActivateSlot={() => {
            if (!isOnline) setActiveSlot(1);
          }}
          onSelectCloth={onSelectP2Cloth}
          onSwitchToBase={() => onSelectP2(p2Id, undefined)}
        />
      </main>

      {/* Bottom Stage Selector + Start Clash / Online Lock-In CTA */}
      <footer className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2.5 border-t border-amber-500/25 shrink-0">
        {/* Stage Selector (Host controls stage in Online mode) */}
        <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-700/85 rounded-lg p-1">
          <button
            type="button"
            disabled={onlineSync?.role === 'client'}
            onClick={() => cycleStage(-1)}
            aria-label="Previous Stage"
            className="min-w-[36px] min-h-[36px] rounded hover:bg-slate-800 disabled:opacity-35 text-amber-300 flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={onlineSync?.role === 'client'}
            onClick={() => {
              soundEngine.playMenuMove();
              setStagePickerOpen(true);
            }}
            className="group relative flex items-center gap-2.5 px-2.5 py-1 rounded-md hover:bg-slate-900 disabled:hover:bg-transparent disabled:cursor-default text-left min-w-[200px] sm:min-w-[232px] transition-colors"
          >
            <span
              aria-hidden="true"
              className="relative w-14 h-8 rounded border border-white/25 shrink-0 overflow-hidden shadow-inner"
              style={{ background: currentStageMeta.gradient }}
            >
              {STAGE_BACKDROP_IMAGES[selectedStage] && (
                <img
                  src={STAGE_BACKDROP_IMAGES[selectedStage]}
                  alt=""
                  className="w-full h-full object-cover object-bottom"
                />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] tracking-widest uppercase text-slate-400 font-semibold flex items-center gap-1">
                <span>
                  Stage {stageIdx + 1}/{ALL_STAGES.length} · {currentStageMeta.saga}
                </span>
                {onlineSync?.role === 'client' ? ' · Host' : ''}
              </p>
              <p className="text-xs sm:text-sm font-bold text-amber-200 group-hover:text-amber-100 truncate">
                {STAGE_BACKGROUND_LABELS[selectedStage]}
              </p>
            </div>
            {onlineSync?.role !== 'client' && (
              <MapIcon className="w-3.5 h-3.5 text-amber-300/80 group-hover:text-amber-200 shrink-0" />
            )}
          </button>
          <button
            type="button"
            disabled={onlineSync?.role === 'client'}
            onClick={() => cycleStage(1)}
            aria-label="Next Stage"
            className="min-w-[36px] min-h-[36px] rounded hover:bg-slate-800 disabled:opacity-35 text-amber-300 flex items-center justify-center shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {onlineSync ? (
          <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2.5">
            <span className="text-xs text-slate-300 font-semibold">
              {onlineSync.p1Ready && onlineSync.p2Ready
                ? 'Both Locked In — Launching Arena...'
                : myOnlineReady
                ? `Waiting for ${
                    onlineSync.role === 'host'
                      ? onlineSync.p2Username
                      : onlineSync.p1Username
                  } to Lock In...`
                : 'Pick your Saint & Cloth, then Lock In!'}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuConfirm();
                onlineSync.onToggleReady();
              }}
              className={`w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl font-sanctuary font-black text-base tracking-wider active:scale-95 transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
                myOnlineReady
                  ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_0_24px_rgba(52,211,153,0.5)]'
                  : 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.45)]'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>{myOnlineReady ? 'READY! (CANCEL)' : 'LOCK IN READY'}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuConfirm();
              onStartMatch();
            }}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-sanctuary font-black text-base tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.45)] active:scale-95 transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Swords className="w-5 h-5" />
            <span>{mode === 'practice' ? 'ENTER PRACTICE LAB' : 'START CLASH'}</span>
          </button>
        )}
      </footer>

      {/* Visual Stage Picker Modal */}
      {stagePickerOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-3 sm:p-5"
          onClick={() => setStagePickerOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-full rounded-xl bg-slate-900 border border-amber-400/50 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 shrink-0">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-amber-300/90 font-semibold">
                  Sanctuary Arenas
                </p>
                <h2 className="font-sanctuary text-lg sm:text-xl font-black text-white leading-tight">
                  Select Battle Stage
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePickRandomStage}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-300" />
                  <span>Random Stage</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStagePickerOpen(false)}
                  aria-label="Close Stage Select"
                  className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3 sm:p-4 overflow-y-auto touch-pan-y">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ALL_STAGES.map((stageId, idx) => {
                  const meta = STAGE_VISUAL_META[stageId];
                  const active = stageId === selectedStage;
                  return (
                    <button
                      key={stageId}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuConfirm();
                        onSelectStage(stageId);
                        setStagePickerOpen(false);
                      }}
                      className={`group relative flex flex-col rounded-lg overflow-hidden border text-left transition-all ${
                        active
                          ? 'border-amber-300 ring-1 ring-amber-300/60 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                          : 'border-slate-700/80 hover:border-amber-400/70'
                      }`}
                    >
                      <div
                        className="relative h-24 sm:h-28 w-full overflow-hidden"
                        style={{ background: meta.gradient }}
                      >
                        {STAGE_BACKDROP_IMAGES[stageId] && (
                          <img
                            src={STAGE_BACKDROP_IMAGES[stageId]}
                            alt={STAGE_BACKGROUND_LABELS[stageId]}
                            loading="lazy"
                            className="w-full h-full object-cover object-bottom transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        <div
                          className="absolute inset-x-0 bottom-0 h-6 opacity-85"
                          style={{
                            background:
                              'linear-gradient(180deg, transparent, rgba(2,6,23,0.92))',
                          }}
                        />
                        <span
                          className="absolute top-1.5 left-2 px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/15 text-[9px] font-bold tracking-widest uppercase backdrop-blur-[2px]"
                          style={{ color: meta.accent }}
                        >
                          {meta.saga}
                        </span>
                        <span className="absolute top-1.5 right-2 px-1.5 py-0.5 rounded bg-slate-950/70 text-[10px] font-mono font-bold text-white/90 drop-shadow">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-950/95">
                        <span className="text-xs font-bold text-slate-100 group-hover:text-amber-200 truncate">
                          {STAGE_BACKGROUND_LABELS[stageId]}
                        </span>
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const FighterSlotPanel: React.FC<{
  slotLabel: string;
  accent: 'sky' | 'emerald';
  isActiveSlot: boolean;
  fighterId: FighterId;
  clothId: FighterClothId;
  expandedId?: string;
  mirrored: boolean;
  unlockedSet: Set<string>;
  readyState?: boolean;
  canEditCloth?: boolean;
  className?: string;
  onActivateSlot: () => void;
  onSelectCloth: (c: FighterClothId) => void;
  onSwitchToBase: () => void;
}> = ({
  slotLabel,
  accent,
  isActiveSlot,
  fighterId,
  clothId,
  expandedId,
  mirrored,
  unlockedSet,
  readyState,
  canEditCloth = true,
  className = '',
  onActivateSlot,
  onSelectCloth,
  onSwitchToBase,
}) => {
  const expandedEntry = getExpandedRosterEntry(expandedId);
  const effectiveBaseId = expandedEntry ? expandedEntry.baseSprite : fighterId;
  const activeFighter = useMemo(() => {
    if (expandedEntry) {
      return getMovesetPreviewForFighter(effectiveBaseId, expandedEntry.id);
    }
    return FIGHTERS[effectiveBaseId];
  }, [expandedEntry, effectiveBaseId]);

  const clothOptions = useMemo(
    () => getClothOptionsForBase(effectiveBaseId),
    [effectiveBaseId]
  );
  const currentClothIdx = Math.max(
    0,
    clothOptions.findIndex((c) => c.id === clothId)
  );
  const currentCloth = clothOptions[currentClothIdx] ?? clothOptions[0];

  const cycleCloth = (delta: number) => {
    if (!canEditCloth) return;
    soundEngine.playMenuMove();
    const nextIdx = (currentClothIdx + delta + clothOptions.length) % clothOptions.length;
    const nextCloth = clothOptions[nextIdx];
    preloadClothForBase(effectiveBaseId, nextCloth.id);
    onSelectCloth(nextCloth.id);
  };

  const borderClass =
    readyState
      ? 'border-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.32)]'
      : accent === 'sky'
      ? isActiveSlot
        ? 'border-sky-400 shadow-[0_0_18px_rgba(56,189,248,0.22)]'
        : 'border-sky-400/35'
      : isActiveSlot
      ? 'border-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.22)]'
      : 'border-emerald-400/35';

  const clothToken = !expandedEntry
    ? CLOTH_STORY_TOKEN_MAP[effectiveBaseId]?.[currentCloth.id]
    : undefined;
  const clothStoryUnlocked = clothToken ? unlockedSet.has(clothToken) : true;

  return (
    <section
      onClick={onActivateSlot}
      className={`flex flex-col justify-between lg:h-full min-h-0 lg:overflow-y-auto touch-pan-y rounded-xl bg-slate-950/85 border p-2.5 sm:p-3 transition-colors cursor-pointer ${borderClass} ${className}`}
    >
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span
            className={`text-[11px] font-bold tracking-widest uppercase truncate ${
              accent === 'sky' ? 'text-sky-300' : 'text-emerald-300'
            }`}
          >
            {slotLabel}
          </span>
          {readyState !== undefined ? (
            <span
              className={`px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider uppercase shrink-0 ${
                readyState
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {readyState ? 'READY' : 'PICKING'}
            </span>
          ) : (
            <span className="text-[10px] text-slate-400 font-medium truncate">
              {expandedEntry ? expandedEntry.constellation : activeFighter.constellation}
            </span>
          )}
        </div>

        {/* Animated/Idle Sprite Preview Canvas */}
        <div className="relative flex flex-col items-center justify-center rounded-lg bg-slate-900/70 border border-slate-800/80 py-1.5 px-2 overflow-hidden">
          <FighterSpriteCanvas
            fighterId={effectiveBaseId}
            clothId={clothId}
            expandedId={expandedEntry?.id}
            mirrored={mirrored}
            size={156}
            className="w-24 h-24 xl:w-28 xl:h-28"
          />
          <h2 className="mt-1 font-sanctuary text-base xl:text-lg font-black text-white text-center truncate w-full leading-tight">
            {expandedEntry ? expandedEntry.name : activeFighter.name}
          </h2>
          <p className="text-[11px] text-amber-200/90 font-medium text-center truncate w-full">
            {expandedEntry ? expandedEntry.archetype : activeFighter.archetype}
          </p>
        </div>

        {/* Stats Row */}
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold tabular-nums">
          <div className="rounded bg-slate-900/80 border border-slate-800 py-1">
            <span className="text-slate-400 block">HP</span>
            <span className="text-amber-300 text-xs">
              {expandedEntry?.maxHp ?? activeFighter.stats.maxHp}
            </span>
          </div>
          <div className="rounded bg-slate-900/80 border border-slate-800 py-1">
            <span className="text-slate-400 block">SPD</span>
            <span className="text-sky-300 text-xs">
              {activeFighter.stats.walkSpeedForward.toFixed(1)}
            </span>
          </div>
          <div className="rounded bg-slate-900/80 border border-slate-800 py-1">
            <span className="text-slate-400 block">COSMO</span>
            <span className="text-emerald-300 text-xs">
              {(activeFighter.stats.cosmoGainMultiplier ?? 1).toFixed(2)}×
            </span>
          </div>
        </div>

        {/* Cloth / Palette Variant Selector */}
        <div className="mt-2 pt-2 border-t border-slate-800/80">
          <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-400 block mb-1">
            Cloth / Variant Selector
          </span>
          {expandedEntry ? (
            <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-200 truncate">
                  {expandedEntry.clothName}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  Signature Palette Active
                </p>
              </div>
              {canEditCloth && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playMenuMove();
                    onSwitchToBase();
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-sky-300 whitespace-nowrap shrink-0"
                >
                  Bronze Variants
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-1.5 px-1.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800">
              <button
                type="button"
                disabled={!canEditCloth}
                onClick={(e) => {
                  e.stopPropagation();
                  cycleCloth(-1);
                }}
                aria-label="Previous Cloth Variant"
                className="min-w-[34px] min-h-[34px] rounded hover:bg-slate-800 disabled:opacity-35 text-amber-300 flex items-center justify-center shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 min-w-0 justify-center">
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-xs border border-white/50 shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${currentCloth.swatchArmor} 55%, ${currentCloth.swatchCloth} 55%)`,
                  }}
                />
                <div className="min-w-0 text-center">
                  <p className="text-xs font-bold text-amber-200 truncate">
                    {currentCloth.shortLabel}
                  </p>
                  <p className="text-[9px] text-slate-400 truncate">
                    {clothStoryUnlocked ? 'Active Armor' : 'Arcade Preview'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!canEditCloth}
                onClick={(e) => {
                  e.stopPropagation();
                  cycleCloth(1);
                }}
                aria-label="Next Cloth Variant"
                className="min-w-[34px] min-h-[34px] rounded hover:bg-slate-800 disabled:opacity-35 text-amber-300 flex items-center justify-center shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Signature Specials & Super */}
      <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-col gap-1 text-[11px] shrink-0">
        {activeFighter.specials.map((sp) => (
          <div key={sp.id} className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-amber-300 font-semibold truncate">{sp.name}</span>
            <span className="font-mono text-[10px] text-slate-400 shrink-0">
              {sp.motion}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800/60 min-w-0">
          <span className="text-sky-300 font-bold flex items-center gap-1 min-w-0">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="truncate">{activeFighter.superMove.name}</span>
          </span>
          <span className="font-mono text-[10px] text-amber-300 shrink-0">
            QCF×2
          </span>
        </div>
      </div>
    </section>
  );
};
