import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Dumbbell,
  Maximize2,
  Minimize2,
  Settings,
  Shield,
  Swords,
  User,
  Volume2,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import { EXPANDED_FIGHTER_LIST, getExpandedRosterEntry } from '../game/expandedRoster';
import { FIGHTER_LIST, FIGHTERS } from '../game/fighters';
import { soundEngine } from '../game/sound';
import { STAGE_BACKDROP_IMAGES } from '../game/stageRenderer';
import {
  STAGE_BACKGROUND_LABELS,
  STORY_DATA,
  StorySaveState,
  TOTAL_STORY_BATTLES,
} from '../game/storyData';
import {
  AIDifficulty,
  FighterClothId,
  FighterId,
  MatchMode,
  StageBackgroundId,
} from '../game/types';
import { FighterSpriteCanvas } from './FighterPreviewCanvas';

interface TitleScreenProps {
  mode: MatchMode;
  aiDifficulty: AIDifficulty;
  p1Id: FighterId;
  p1Cloth: FighterClothId;
  p1ExpandedId?: string;
  selectedStage: StageBackgroundId;
  storySave: StorySaveState;
  muted: boolean;
  isFullscreen: boolean;
  username: string;
  onDifficultyChange: (d: AIDifficulty) => void;
  onStageChange: (stage: StageBackgroundId) => void;
  onQuickFight: (stage: StageBackgroundId, subMode: '1p_ai' | 'local_2p') => void;
  onOpenStoryMode: () => void;
  onOpenVersusMode: (subMode: '1p_ai' | 'local_2p') => void;
  onOpenOnlineMode: () => void;
  onOpenPracticeMode: () => void;
  onOpenGallery: () => void;
  onOpenSettings: () => void;
  onChangeUsername: () => void;
  onOpenMogo: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

type MenuActionId = 'story' | 'versus' | 'online' | 'practice' | 'gallery' | 'settings';

const HD_STAGE_IDS: StageBackgroundId[] = [
  'sanctuary_gold_temple',
  'asgard_frozen_plains',
  'poseidon_underwater_pillar',
  'hades_elysium',
  'yggdrasil_asgard',
];

const SHORT_STAGE_LABELS: Record<StageBackgroundId, string> = {
  sanctuary_gold_temple: 'Sanctuary',
  asgard_frozen_plains: 'Asgard',
  poseidon_underwater_pillar: 'Poseidon',
  hades_elysium: 'Elysium',
  yggdrasil_asgard: 'Yggdrasil',
  galaxian_coliseum: 'Coliseum',
  sanctuary_cliffside: 'Cliffside',
  omega_babel_tower: 'Babel Tower',
  olympus_zeus_throne: 'Olympus',
};

const CAROUSEL_INTERVAL_MS = 7000;

export const TitleScreen: React.FC<TitleScreenProps> = ({
  mode,
  aiDifficulty,
  p1Id,
  p1Cloth,
  p1ExpandedId,
  selectedStage,
  storySave,
  muted,
  isFullscreen,
  username,
  onDifficultyChange,
  onStageChange,
  onQuickFight,
  onOpenStoryMode,
  onOpenVersusMode,
  onOpenOnlineMode,
  onOpenPracticeMode,
  onOpenGallery,
  onOpenSettings,
  onChangeUsername,
  onOpenMogo,
  onToggleMute,
  onToggleFullscreen,
}) => {
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [versusSubMode, setVersusSubMode] = useState<'1p_ai' | 'local_2p'>(
    mode === 'local_2p' ? 'local_2p' : '1p_ai'
  );
  const [stageIndex, setStageIndex] = useState(() => {
    const found = HD_STAGE_IDS.indexOf(selectedStage);
    return found >= 0 ? found : 0;
  });
  const titleTapCountRef = useRef(0);
  const titleTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (titleTapTimerRef.current !== null) {
        window.clearTimeout(titleTapTimerRef.current);
      }
    };
  }, []);

  // Rotate live HD 16:9 stage backdrop smoothly every 7s
  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % HD_STAGE_IDS.length);
    }, CAROUSEL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [stageIndex]);

  const activeStageId = HD_STAGE_IDS[stageIndex] ?? 'sanctuary_gold_temple';

  const handleSelectStagePreview = (idx: number) => {
    soundEngine.playMenuMove();
    setStageIndex(idx);
    onStageChange(HD_STAGE_IDS[idx]);
  };

  const handleSecretTitleTap = () => {
    titleTapCountRef.current += 1;
    if (titleTapTimerRef.current !== null) {
      window.clearTimeout(titleTapTimerRef.current);
    }
    if (titleTapCountRef.current >= 3) {
      titleTapCountRef.current = 0;
      titleTapTimerRef.current = null;
      onOpenMogo();
      return;
    }
    titleTapTimerRef.current = window.setTimeout(() => {
      titleTapCountRef.current = 0;
      titleTapTimerRef.current = null;
    }, 1500);
  };

  const unlockedCount =
    FIGHTER_LIST.filter((f) => storySave.unlockedIds.includes(f.id)).length +
    EXPANDED_FIGHTER_LIST.filter((e) => storySave.unlockedIds.includes(e.id)).length;
  const totalRosterCount = FIGHTER_LIST.length + EXPANDED_FIGHTER_LIST.length;

  const menuItems: Array<{
    id: MenuActionId;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    accent: string;
    onSelect: () => void;
  }> = [
    {
      id: 'story',
      label: 'STORY MODE',
      subtitle: `9-Arc Campaign · ${storySave.clearedBattleIds.length}/${TOTAL_STORY_BATTLES} Cleared`,
      icon: <Shield className="w-5 h-5" />,
      accent: 'from-amber-400/30 via-amber-500/15 to-slate-950/60 border-amber-400/80 text-amber-200',
      onSelect: () => onOpenStoryMode(),
    },
    {
      id: 'versus',
      label: 'VERSUS MODE',
      subtitle:
        versusSubMode === 'local_2p'
          ? 'Local 2-Player Sanctuary Duel'
          : `1P vs CPU (${aiDifficulty.toUpperCase()})`,
      icon: <Swords className="w-5 h-5" />,
      accent: 'from-sky-400/30 via-sky-500/15 to-slate-950/60 border-sky-400/80 text-sky-200',
      onSelect: () => onOpenVersusMode(versusSubMode),
    },
    {
      id: 'online',
      label: 'ONLINE / WI-FI VERSUS',
      subtitle: 'Multi-Device PeerJS · 4-Digit PIN & Public Matchmaking',
      icon: <Wifi className="w-5 h-5" />,
      accent: 'from-cyan-400/30 via-indigo-500/18 to-slate-950/60 border-cyan-400/80 text-cyan-200',
      onSelect: () => onOpenOnlineMode(),
    },
    {
      id: 'practice',
      label: 'PRACTICE MODE',
      subtitle: 'Infinite HP & Cosmo · Dummy AI & Input Tape',
      icon: <Dumbbell className="w-5 h-5" />,
      accent: 'from-emerald-400/30 via-emerald-500/15 to-slate-950/60 border-emerald-400/80 text-emerald-200',
      onSelect: () => onOpenPracticeMode(),
    },
    {
      id: 'gallery',
      label: 'ROSTER GALLERY',
      subtitle: `Saints & Cloth Encyclopedia · ${unlockedCount}/${totalRosterCount} Unlocked`,
      icon: <BookOpen className="w-5 h-5" />,
      accent: 'from-purple-400/30 via-purple-500/15 to-slate-950/60 border-purple-400/80 text-purple-200',
      onSelect: () => onOpenGallery(),
    },
    {
      id: 'settings',
      label: 'SETTINGS',
      subtitle: 'Audio · Touch Controls · Difficulty · Save Data',
      icon: <Settings className="w-5 h-5" />,
      accent: 'from-slate-400/25 via-slate-500/15 to-slate-950/60 border-slate-400/80 text-slate-200',
      onSelect: () => onOpenSettings(),
    },
  ];

  // Keyboard Up / Down / Enter navigation on Main Menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        soundEngine.playMenuMove();
        setFocusedIndex((prev) => (prev + 1) % menuItems.length);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        soundEngine.playMenuMove();
        setFocusedIndex((prev) => (prev - 1 + menuItems.length) % menuItems.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        const target = e.target as HTMLElement | null;
        if (target && target.tagName === 'BUTTON') return;
        e.preventDefault();
        soundEngine.playMenuConfirm();
        menuItems[focusedIndex]?.onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedIndex, versusSubMode, aiDifficulty]);

  const activeExpanded = getExpandedRosterEntry(p1ExpandedId);
  const heroName = activeExpanded ? activeExpanded.name : FIGHTERS[p1Id].name;
  const heroTitle = activeExpanded ? activeExpanded.clothName : FIGHTERS[p1Id].clothName;
  const heroConstellation = activeExpanded
    ? activeExpanded.constellation
    : FIGHTERS[p1Id].constellation;
  const heroQuote = activeExpanded ? activeExpanded.quote : FIGHTERS[p1Id].quote;
  const heroCosmoColor = activeExpanded
    ? activeExpanded.cosmoGlow
    : FIGHTERS[p1Id].palette.cosmoGlow;

  return (
    <div className="relative w-full h-full flex flex-col justify-between bg-[#040714] text-slate-100 p-4 sm:p-6 md:p-8 overflow-y-auto">
      {/* Live Rotating Full-Bleed HD 16:9 Stage Backdrop Carousel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 60% 40%, rgba(30,58,138,0.45) 0%, #040714 78%)',
        }}
      >
        {HD_STAGE_IDS.map((stageId, idx) => {
          const imgUrl = STAGE_BACKDROP_IMAGES[stageId];
          if (!imgUrl) return null;
          const isActive = idx === stageIndex;
          return (
            <img
              key={stageId}
              src={imgUrl}
              alt=""
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover object-bottom transition-opacity duration-1000 ${
                isActive ? 'opacity-70 animate-stage-kenburns' : 'opacity-0'
              }`}
            />
          );
        })}

        {/* Directional atmospheric scrim: keeps menu crisp on left while letting arena shine on right */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(100deg, rgba(4,7,20,0.92) 0%, rgba(4,7,20,0.74) 44%, rgba(4,7,20,0.42) 72%, rgba(4,7,20,0.68) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040714]/95 via-transparent to-[#040714]/80" />
      </div>

      {/* Top Utility Strip */}
      <header className="relative z-10 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleSecretTitleTap}
          className="text-[11px] tracking-[0.26em] text-amber-300/95 font-semibold uppercase select-none cursor-default text-left drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
        >
          Sanctuary Twelve Temples · v{STORY_DATA.schemaVersion}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onChangeUsername}
            title="Change Username"
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-xs hover:bg-slate-900 border border-amber-400/45 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5 text-amber-300" />
            <span className="max-w-[110px] truncate">{username || 'Set Name'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-xs hover:bg-slate-900 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio On'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-950/75 backdrop-blur-xs hover:bg-slate-900 border border-slate-700/80 text-xs font-semibold text-amber-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? 'Exit Full' : 'Fullscreen'}
            </span>
          </button>
        </div>
      </header>

      {/* Center Stage: Title Logo + Main Menu Navigation + Hero Showcase & Quick Fight */}
      <main className="relative z-10 flex-1 flex flex-col justify-center my-3 sm:my-4 max-w-6xl w-full mx-auto">
        {/* Blazing Title Emblem (3-tap secret Mogo trigger preserved) */}
        <div
          onClick={handleSecretTitleTap}
          className="mb-5 sm:mb-7 text-center lg:text-left select-none cursor-default"
        >
          <p className="text-xs sm:text-sm font-bold tracking-[0.34em] text-sky-300 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            Burn Your Seventh Sense
          </p>
          <h1 className="mt-1 font-sanctuary text-4xl sm:text-5xl md:text-6xl font-black tracking-wide text-white leading-none drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
            SAINT SEIYA:{' '}
            <span className="bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
              COSMOS CLASH
            </span>
          </h1>
          <div className="mt-3 mx-auto lg:mx-0 h-0.5 w-64 sm:w-96 bg-gradient-to-r from-amber-400 via-sky-300 to-transparent" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-6 items-center">
          {/* Arcade Menu Options */}
          <nav aria-label="Main Menu" className="flex flex-col gap-2">
            {menuItems.map((item, idx) => {
              const focused = idx === focusedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => {
                    if (focusedIndex !== idx) {
                      soundEngine.playMenuMove();
                      setFocusedIndex(idx);
                    }
                  }}
                  onClick={() => {
                    soundEngine.playMenuConfirm();
                    item.onSelect();
                  }}
                  className={`group relative min-h-[58px] px-4 sm:px-5 py-2.5 rounded-xl border text-left transition-all backdrop-blur-xs flex items-center justify-between gap-3 ${
                    focused
                      ? `bg-gradient-to-r ${item.accent} shadow-[0_8px_28px_rgba(0,0,0,0.65)] translate-x-1`
                      : 'bg-slate-950/65 border-slate-700/75 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                        focused
                          ? 'bg-slate-950/80 border-current'
                          : 'bg-slate-900/80 border-slate-700 text-slate-400'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <span className="font-sanctuary text-base sm:text-lg font-black tracking-wider block leading-tight text-white">
                        {item.label}
                      </span>
                      <span className="text-xs text-slate-300/95 block truncate mt-0.5">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-5 h-5 shrink-0 transition-transform ${
                      focused ? 'translate-x-1 text-amber-300' : 'text-slate-500'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right Hero Showcase Panel with Instant Quick Fight */}
          <aside className="rounded-2xl bg-slate-950/75 backdrop-blur-md border border-amber-400/40 p-4 sm:p-5 flex flex-col gap-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
            <div className="flex flex-col sm:flex-row lg:flex-col items-center gap-3.5">
              <div className="relative flex items-center justify-center shrink-0 w-full sm:w-44 lg:w-full h-40 sm:h-44 lg:h-48">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-44 h-44 rounded-full blur-3xl opacity-45"
                  style={{
                    background: `radial-gradient(circle, ${heroCosmoColor} 0%, transparent 70%)`,
                  }}
                />
                <FighterSpriteCanvas
                  fighterId={p1Id}
                  clothId={p1Cloth}
                  expandedId={p1ExpandedId}
                  size={240}
                  className="relative w-40 h-40 lg:w-48 lg:h-48 drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]"
                />
              </div>

              <div className="min-w-0 w-full text-center sm:text-left lg:text-center">
                <p className="text-[10px] font-bold tracking-[0.26em] uppercase text-amber-300">
                  Active Champion · {heroConstellation}
                </p>
                <h2 className="mt-0.5 font-sanctuary text-2xl font-black text-white truncate">
                  {heroName}
                </h2>
                <p className="text-xs text-sky-300 font-semibold truncate">
                  {heroTitle}
                  <span className="mx-1.5 text-slate-500">·</span>
                  <span className="text-amber-200/90 tabular-nums">
                    {unlockedCount}/{totalRosterCount} Unlocked
                  </span>
                </p>
                {heroQuote && (
                  <p className="mt-1.5 text-xs italic text-slate-300/90 line-clamp-2">
                    “{heroQuote}”
                  </p>
                )}
              </div>
            </div>

            {/* Instant Quick Fight Primary CTA */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuConfirm();
                onQuickFight(activeStageId, versusSubMode);
              }}
              className="group min-h-[50px] w-full px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-sanctuary text-base sm:text-lg font-black tracking-wider uppercase shadow-[0_6px_26px_rgba(245,158,11,0.45)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Zap className="w-5 h-5 fill-slate-950 shrink-0 transition-transform group-hover:scale-110" />
              <span>Quick Fight</span>
              <span className="text-xs font-sans font-extrabold tracking-normal opacity-80 hidden sm:inline">
                · {SHORT_STAGE_LABELS[activeStageId]}
              </span>
            </button>

            {/* Quick Versus Format & Difficulty Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-800/80">
              <div>
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block mb-1">
                  Versus Format
                </span>
                <div className="flex items-center p-1 bg-slate-900/90 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuMove();
                      setVersusSubMode('1p_ai');
                    }}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                      versusSubMode === '1p_ai'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    1P vs CPU
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuMove();
                      setVersusSubMode('local_2p');
                    }}
                    className={`flex-1 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${
                      versusSubMode === 'local_2p'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Local 2P
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block mb-1">
                  AI Difficulty
                </span>
                <div className="flex items-center p-1 bg-slate-900/90 rounded-lg border border-slate-800">
                  {(['easy', 'normal', 'hard'] as AIDifficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuMove();
                        onDifficultyChange(d);
                      }}
                      className={`flex-1 py-1.5 rounded-md text-xs font-bold capitalize whitespace-nowrap transition-colors ${
                        aiDifficulty === d
                          ? d === 'hard'
                            ? 'bg-rose-400 text-slate-950'
                            : d === 'easy'
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Bottom Live Stage Backdrop Switcher & Controls Hint */}
      <footer className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-700/60">
        <div
          role="tablist"
          aria-label="Preview Arena Backdrop"
          className="flex items-center gap-1 overflow-x-auto pb-0.5"
        >
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-amber-300/90 mr-1.5 whitespace-nowrap shrink-0">
            Arena
          </span>
          {HD_STAGE_IDS.map((stageId, idx) => {
            const active = idx === stageIndex;
            return (
              <button
                key={stageId}
                type="button"
                role="tab"
                aria-selected={active}
                title={STAGE_BACKGROUND_LABELS[stageId]}
                onClick={() => handleSelectStagePreview(idx)}
                className={`px-2.5 py-1.5 text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-amber-400 text-amber-200 bg-slate-950/60'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {SHORT_STAGE_LABELS[stageId]}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-300/80 whitespace-nowrap shrink-0 hidden md:inline">
          WASD + U/I/J/K · Arrows + Numpad 1–4 · ↓↘→ + P Special
        </span>
      </footer>
    </div>
  );
};
