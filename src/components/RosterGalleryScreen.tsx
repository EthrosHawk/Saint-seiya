import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  releaseUnusedCustomSprites,
  resolveCustomSpriteKey,
} from '../game/customFighterSprites';
import { getMovesetPreviewForFighter } from '../game/expandedMovesets';
import {
  EXPANDED_FIGHTER_LIST,
  ExpandedCategory,
  getExpandedRosterEntry,
  releaseExpandedFrameCache,
} from '../game/expandedRoster';
import { FIGHTER_LIST, FIGHTERS } from '../game/fighters';
import { soundEngine } from '../game/sound';
import { STORY_DATA, StorySaveState } from '../game/storyData';
import { FighterClothId, FighterId } from '../game/types';
import {
  FighterSpriteCanvas,
  getClothOptionsForBase,
  preloadClothForBase,
} from './FighterPreviewCanvas';

interface RosterGalleryScreenProps {
  storySave: StorySaveState;
  onBackToMenu: () => void;
}

type GalleryFilter = 'all' | ExpandedCategory;

const GALLERY_FILTERS: Array<{ id: GalleryFilter; label: string }> = [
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

interface GalleryEntry {
  key: string;
  name: string;
  title: string;
  constellation: string;
  clothName: string;
  quote: string;
  archetype: string;
  category: ExpandedCategory;
  baseId: FighterId;
  expandedId?: string;
  maxHp: number;
  unlocked: boolean;
  unlockRequirement: string;
}

export const RosterGalleryScreen: React.FC<RosterGalleryScreenProps> = ({
  storySave,
  onBackToMenu,
}) => {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [selectedKey, setSelectedKey] = useState<string>('seiya');
  const [previewCloth, setPreviewCloth] = useState<FighterClothId>('v1');

  const unlockedSet = useMemo(() => new Set(storySave.unlockedIds), [storySave.unlockedIds]);

  const unlockMap = useMemo(() => {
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

  const entries: GalleryEntry[] = useMemo(() => {
    const baseEntries: GalleryEntry[] = FIGHTER_LIST.map((f) => ({
      key: f.id,
      name: f.name,
      title: f.title,
      constellation: f.constellation,
      clothName: f.clothName,
      quote: f.quote,
      archetype: f.archetype,
      category: 'bronze',
      baseId: f.id,
      maxHp: f.stats.maxHp,
      unlocked: unlockedSet.has(f.id),
      unlockRequirement: 'Core Bronze Saint (Unlocked)',
    }));
    const expandedEntries: GalleryEntry[] = EXPANDED_FIGHTER_LIST.map((e) => ({
      key: e.id,
      name: e.name,
      title: e.title,
      constellation: e.constellation,
      clothName: e.clothName,
      quote: e.quote,
      archetype: e.archetype,
      category: e.category,
      baseId: e.baseSprite,
      expandedId: e.id,
      maxHp: e.maxHp ?? FIGHTERS[e.baseSprite].stats.maxHp,
      unlocked: unlockedSet.has(e.id),
      unlockRequirement: unlockMap.get(e.id) ?? 'Story Mode Campaign',
    }));
    return [...baseEntries, ...expandedEntries];
  }, [unlockedSet, unlockMap]);

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.category === filter);
  }, [entries, filter]);

  const selectedEntry =
    entries.find((e) => e.key === selectedKey) ?? entries[0];
  const expandedMeta = getExpandedRosterEntry(selectedEntry.expandedId);

  useEffect(() => {
    releaseUnusedCustomSprites([
      resolveCustomSpriteKey(selectedEntry.expandedId),
    ]);
    releaseExpandedFrameCache([selectedEntry.expandedId]);
  }, [selectedEntry.expandedId]);

  useEffect(() => {
    return () => {
      releaseUnusedCustomSprites([]);
      releaseExpandedFrameCache([]);
    };
  }, []);
  const movesetConfig = useMemo(() => {
    if (selectedEntry.expandedId) {
      return getMovesetPreviewForFighter(
        selectedEntry.baseId,
        selectedEntry.expandedId
      );
    }
    return FIGHTERS[selectedEntry.baseId];
  }, [selectedEntry]);

  const clothOptions = useMemo(
    () => getClothOptionsForBase(selectedEntry.baseId),
    [selectedEntry.baseId]
  );
  const clothIdx = Math.max(
    0,
    clothOptions.findIndex((c) => c.id === previewCloth)
  );
  const currentCloth = clothOptions[clothIdx] ?? clothOptions[0];

  const cycleCloth = (delta: number) => {
    soundEngine.playMenuMove();
    const nextIdx = (clothIdx + delta + clothOptions.length) % clothOptions.length;
    const next = clothOptions[nextIdx];
    preloadClothForBase(selectedEntry.baseId, next.id);
    setPreviewCloth(next.id);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#050814] via-[#0c142c] to-[#171210] text-slate-100 p-3 sm:p-5 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-amber-500/25 pb-3 shrink-0">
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
            <span>Main Menu</span>
          </button>
          <div>
            <p className="text-[10px] tracking-[0.24em] text-amber-300/90 font-semibold uppercase">
              Sanctuary Chronicles
            </p>
            <h1 className="font-sanctuary text-xl sm:text-2xl font-black text-white leading-tight">
              Roster Gallery
            </h1>
          </div>
        </div>
        <span className="text-xs font-semibold text-amber-200 tabular-nums">
          {entries.filter((e) => e.unlocked).length} / {entries.length} Saints Unlocked
        </span>
      </header>

      {/* Main Content */}
      <div className="flex-1 min-h-0 mt-3 grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-4 overflow-hidden">
        {/* Left List & Filters */}
        <section className="flex flex-col min-h-0 rounded-xl bg-slate-950/75 border border-slate-800 p-3">
          <div className="flex flex-wrap gap-1 mb-2.5 pb-2 border-b border-slate-800/80">
            {GALLERY_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  filter === f.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto touch-pan-y pr-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 content-start">
            {filtered.map((item) => {
              const selected = item.key === selectedEntry.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuMove();
                    setSelectedKey(item.key);
                    setPreviewCloth('v1');
                  }}
                  className={`flex flex-col items-center p-2 rounded-lg border text-center transition-all ${
                    selected
                      ? 'bg-slate-900 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                      : item.unlocked
                      ? 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                      : 'bg-slate-950/60 border-slate-800/60 opacity-65 hover:opacity-85'
                  }`}
                >
                  <FighterSpriteCanvas
                    fighterId={item.baseId}
                    expandedId={item.expandedId}
                    locked={!item.unlocked}
                    size={84}
                    thumbnailOnly={true}
                    className="w-14 h-14"
                  />
                  <span className="mt-1 w-full truncate text-[11px] font-semibold text-slate-200">
                    {item.unlocked ? item.name : 'Locked Saint'}
                  </span>
                  <span className="text-[9px] text-slate-400 truncate w-full">
                    {item.constellation}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Detail Inspection Card */}
        <section className="flex flex-col justify-between min-h-0 rounded-xl bg-slate-950/85 border border-amber-500/35 p-4 overflow-y-auto touch-pan-y">
          {selectedEntry.unlocked ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-2 shrink-0">
                  <FighterSpriteCanvas
                    fighterId={selectedEntry.baseId}
                    clothId={selectedEntry.expandedId ? 'v1' : previewCloth}
                    expandedId={selectedEntry.expandedId}
                    size={168}
                    className="w-28 h-28 sm:w-32 sm:h-32"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold tracking-widest uppercase text-amber-300">
                    {selectedEntry.constellation} · {selectedEntry.title}
                  </p>
                  <h2 className="font-sanctuary text-2xl font-black text-white leading-tight">
                    {selectedEntry.name}
                  </h2>
                  <p className="text-xs text-sky-300 font-semibold mt-0.5">
                    {selectedEntry.archetype}
                  </p>
                  <p className="text-xs italic text-slate-300 mt-1.5">
                    "{selectedEntry.quote}"
                  </p>
                </div>
              </div>

              {/* Cloth Viewer for Core Bronze Saints */}
              {!expandedMeta && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800">
                  <span className="text-xs font-semibold text-slate-400">
                    Cloth Preview:
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cycleCloth(-1)}
                      aria-label="Previous Cloth"
                      className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-bold text-amber-200 min-w-[120px] text-center">
                      {currentCloth.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleCloth(1)}
                      aria-label="Next Cloth"
                      className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold tabular-nums">
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 py-2">
                  <span className="text-[10px] text-slate-400 block">MAX HP</span>
                  <span className="text-amber-300 text-sm">{selectedEntry.maxHp}</span>
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 py-2">
                  <span className="text-[10px] text-slate-400 block">SPEED</span>
                  <span className="text-sky-300 text-sm">
                    {movesetConfig.stats.walkSpeedForward.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 py-2">
                  <span className="text-[10px] text-slate-400 block">COSMO GAIN</span>
                  <span className="text-emerald-300 text-sm">
                    {(movesetConfig.stats.cosmoGainMultiplier ?? 1).toFixed(2)}×
                  </span>
                </div>
              </div>

              {/* Canon Moveset List */}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
                <h3 className="text-xs font-bold tracking-wider uppercase text-slate-300">
                  Signature Techniques
                </h3>
                {movesetConfig.specials.map((sp) => (
                  <div
                    key={sp.id}
                    className="rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-amber-300">{sp.name}</span>
                      <span className="font-mono text-[11px] text-sky-300">
                        {sp.displayMotion}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{sp.description}</p>
                  </div>
                ))}
                <div className="rounded-lg bg-amber-950/25 border border-amber-400/40 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-amber-200 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>7th Sense Super: {movesetConfig.superMove.name}</span>
                    </span>
                    <span className="font-mono text-[11px] text-amber-300">
                      {movesetConfig.superMove.displayMotion}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {movesetConfig.superMove.description}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3">
              <FighterSpriteCanvas
                fighterId={selectedEntry.baseId}
                expandedId={selectedEntry.expandedId}
                locked={true}
                size={160}
                className="w-32 h-32"
              />
              <div className="flex items-center gap-1.5 text-amber-300 font-sanctuary text-xl font-bold">
                <Lock className="w-4 h-4" />
                <span>Sealed Warrior · {selectedEntry.constellation}</span>
              </div>
              <p className="text-xs text-slate-400 max-w-xs">
                Unlock Requirement:{' '}
                <span className="text-amber-200 font-semibold">
                  {selectedEntry.unlockRequirement}
                </span>
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
