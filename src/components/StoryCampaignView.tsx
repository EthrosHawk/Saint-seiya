import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Swords,
} from 'lucide-react';
import {
  EXPANDED_FIGHTER_LIST,
  getExpandedRosterEntry,
  getUnlockDisplayName,
} from '../game/expandedRoster';
import { FIGHTER_LIST, FIGHTERS } from '../game/fighters';
import { soundEngine } from '../game/sound';
import {
  STAGE_BACKGROUND_LABELS,
  STORY_DATA,
  StoryBattleDefinition,
  StorySaveState,
  TOTAL_STORY_BATTLES,
} from '../game/storyData';
import {
  AIDifficulty,
  FighterClothId,
  FighterId,
  StageBackgroundId,
} from '../game/types';
import {
  FighterSpriteCanvas,
  getClothOptionsForBase,
  preloadClothForBase,
} from './FighterPreviewCanvas';

interface StoryCampaignViewProps {
  p1Id: FighterId;
  p1Cloth: FighterClothId;
  p1ExpandedId?: string;
  aiDifficulty: AIDifficulty;
  storySave: StorySaveState;
  onDifficultyChange: (d: AIDifficulty) => void;
  onSelectP1: (id: FighterId, expandedId?: string) => void;
  onSelectP1Cloth: (c: FighterClothId) => void;
  onStartStoryBattle: (
    arcId: string,
    battle: StoryBattleDefinition,
    stageBackground: StageBackgroundId
  ) => void;
  onBackToMenu: () => void;
}

export const StoryCampaignView: React.FC<StoryCampaignViewProps> = ({
  p1Id,
  p1Cloth,
  p1ExpandedId,
  aiDifficulty,
  storySave,
  onDifficultyChange,
  onSelectP1,
  onSelectP1Cloth,
  onStartStoryBattle,
  onBackToMenu,
}) => {
  const [selectedArcId, setSelectedArcId] = useState<string>(STORY_DATA.arcs[0].id);

  const unlockedSet = useMemo(() => new Set(storySave.unlockedIds), [storySave.unlockedIds]);
  const clearedSet = useMemo(
    () => new Set(storySave.clearedBattleIds),
    [storySave.clearedBattleIds]
  );

  const selectedArc =
    STORY_DATA.arcs.find((a) => a.id === selectedArcId) ?? STORY_DATA.arcs[0];

  const unlockedBaseFighters = FIGHTER_LIST.filter((f) => unlockedSet.has(f.id));
  const unlockedExpandedFighters = EXPANDED_FIGHTER_LIST.filter((e) =>
    unlockedSet.has(e.id)
  );

  const activeExpanded = getExpandedRosterEntry(p1ExpandedId);
  const activeBaseId = activeExpanded ? activeExpanded.baseSprite : p1Id;
  const clothOptions = getClothOptionsForBase(activeBaseId);
  const currentClothIdx = Math.max(
    0,
    clothOptions.findIndex((c) => c.id === p1Cloth)
  );
  const currentCloth = clothOptions[currentClothIdx] ?? clothOptions[0];

  const cycleCloth = (delta: number) => {
    soundEngine.playMenuMove();
    const nextIdx = (currentClothIdx + delta + clothOptions.length) % clothOptions.length;
    const next = clothOptions[nextIdx];
    preloadClothForBase(activeBaseId, next.id);
    onSelectP1Cloth(next.id);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#050814] via-[#0c142c] to-[#171210] text-slate-100 p-3 sm:p-5 overflow-hidden">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-amber-500/25 pb-3 shrink-0">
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
              9-Arc Sanctuary Campaign
            </p>
            <h1 className="font-sanctuary text-xl sm:text-2xl font-black text-white leading-tight">
              Story Mode · {storySave.clearedBattleIds.length}/{TOTAL_STORY_BATTLES} Cleared
            </h1>
          </div>
        </div>

        {/* Difficulty Toggle */}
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
      </header>

      {/* Hero Bar + 9-Arc Browser */}
      <div className="flex-1 min-h-0 mt-3 grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-3.5 overflow-hidden">
        {/* Left: Active P1 Story Champion & Arc List */}
        <aside className="flex flex-col gap-3 min-h-0 overflow-hidden">
          <div className="rounded-xl bg-slate-950/80 border border-sky-400/50 p-3 shrink-0">
            <div className="flex items-center gap-3">
              <FighterSpriteCanvas
                fighterId={activeBaseId}
                clothId={p1Cloth}
                expandedId={activeExpanded?.id}
                size={112}
                className="w-16 h-16 rounded-lg bg-slate-900 border border-slate-800 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-wider uppercase text-sky-300">
                  Selected Hero
                </p>
                <p className="font-sanctuary text-base font-black text-white truncate">
                  {activeExpanded ? activeExpanded.name : FIGHTERS[p1Id].name}
                </p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {unlockedBaseFighters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuMove();
                        onSelectP1(f.id, undefined);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                        !activeExpanded && p1Id === f.id
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-700'
                      }`}
                    >
                      {f.constellation}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex flex-col gap-1.5">
              {!activeExpanded ? (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-900/80 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => cycleCloth(-1)}
                    aria-label="Previous Cloth"
                    className="p-1 rounded hover:bg-slate-800 text-amber-300"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-semibold text-amber-200 truncate">
                    {currentCloth.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => cycleCloth(1)}
                    aria-label="Next Cloth"
                    className="p-1 rounded hover:bg-slate-800 text-amber-300"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : null}

              {unlockedExpandedFighters.length > 0 && (
                <select
                  aria-label="Choose Unlocked Story Fighter"
                  value={activeExpanded?.id ?? ''}
                  onChange={(e) => {
                    const entry = getExpandedRosterEntry(e.target.value);
                    if (entry) onSelectP1(entry.baseSprite, entry.id);
                    else onSelectP1(p1Id, undefined);
                  }}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-amber-400/50 text-xs font-semibold text-amber-200"
                >
                  <option value="">
                    Or Select Story Unlock ({unlockedExpandedFighters.length})
                  </option>
                  {unlockedExpandedFighters.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* 10 Story Arc Selector */}
          <div className="flex-1 min-h-0 rounded-xl bg-slate-950/75 border border-slate-800 p-2.5 overflow-y-auto flex flex-col gap-1.5">
            {STORY_DATA.arcs.map((arc) => {
              const arcCleared = arc.battles.filter((b) => clearedSet.has(b.id)).length;
              const isSelected = arc.id === selectedArc.id;
              return (
                <button
                  key={arc.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuMove();
                    setSelectedArcId(arc.id);
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors ${
                    isSelected
                      ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[10px] text-amber-300/80 font-bold block">
                      ARC {arc.order}
                    </span>
                    <span className="text-xs font-bold truncate block">{arc.title}</span>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                    {arcCleared}/{arc.battles.length}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Active Arc Battles */}
        <section className="flex flex-col min-h-0 rounded-xl bg-slate-950/80 border border-amber-500/35 p-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800 shrink-0">
            <div>
              <h2 className="font-sanctuary text-xl font-black text-amber-200">
                Arc {selectedArc.order}: {selectedArc.title}
              </h2>
              <p className="text-xs text-slate-400">
                Stage: {STAGE_BACKGROUND_LABELS[selectedArc.stageBackground]}
              </p>
            </div>
            {selectedArc.arcClearReward && (
              <p className="text-[11px] text-sky-300 font-semibold">
                Arc Clear Bonus:{' '}
                {selectedArc.arcClearReward.variants.map(getUnlockDisplayName).join(', ')}
              </p>
            )}
          </div>

          <div className="flex-1 min-h-0 mt-3 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-2.5 content-start">
            {selectedArc.battles.map((battle, idx) => {
              const isCleared = clearedSet.has(battle.id);
              const oppEntry = getExpandedRosterEntry(battle.opponentId);
              return (
                <div
                  key={battle.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    isCleared
                      ? 'bg-emerald-950/20 border-emerald-500/40'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {oppEntry && (
                      <FighterSpriteCanvas
                        fighterId={oppEntry.baseSprite}
                        expandedId={oppEntry.id}
                        size={76}
                        className="w-12 h-12 rounded bg-slate-950/80 border border-slate-800 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold text-amber-300">
                          STAGE {idx + 1}
                        </span>
                        {isCleared && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white truncate">
                        {battle.label}
                      </h3>
                      <p className="text-[10px] text-slate-400 truncate">
                        Unlocks: {battle.unlocks.map(getUnlockDisplayName).join(', ')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuConfirm();
                      onStartStoryBattle(
                        selectedArc.id,
                        battle,
                        selectedArc.stageBackground
                      );
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>{isCleared ? 'Replay' : 'Fight'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
