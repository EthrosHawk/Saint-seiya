import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { FightHUD } from './components/FightHUD';
import { MogoModal } from './components/MogoModal';
import { MoveListDrawer } from './components/MoveListDrawer';
import { OnlineCommandListCard } from './components/OnlineCommandListCard';
import { OnlineLobbyScreen } from './components/OnlineLobbyScreen';
import { PauseModal } from './components/PauseModal';
import { RosterGalleryScreen } from './components/RosterGalleryScreen';
import { SettingsModal } from './components/SettingsModal';
import { StoryCampaignView } from './components/StoryCampaignView';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { UsernameModal } from './components/UsernameModal';
import {
  VersusFighterInfo,
  VersusSplashScreen,
} from './components/VersusSplashScreen';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FightingEngine,
  GROUND_Y,
} from './game/engine';
import { releaseUnusedCustomSprites } from './game/customFighterSprites';
import {
  EXPANDED_FIGHTER_LIST,
  getExpandedRosterEntry,
  getUnlockDisplayName,
  releaseExpandedFrameCache,
} from './game/expandedRoster';
import { FIGHTER_LIST, FIGHTERS } from './game/fighters';
import {
  renderFighter,
  renderParticlesAndSparks,
  renderProjectiles,
} from './game/fighterRenderer';
import { getHyogaClothConfig, isHyogaClothId } from './game/hyogaCloths';
import { releaseHyogaSpriteSheet } from './game/hyogaSpriteSheet';
import { UnifiedInputManager } from './game/inputBuffer';
import {
  CompactInputPacket,
  FighterSelectionPayload,
  NetEngineState,
  OnlineMatchSettings,
  OnlineSessionSnapshot,
  PeerMultiplayerManager,
} from './game/multiplayer';
import {
  loadSavedUsername,
  loadTurnConfig,
  saveTurnConfig,
  saveUsername,
  TurnRelayConfig,
} from './game/netProfile';
import { getSeiyaClothConfig, isSeiyaClothId } from './game/seiyaCloths';
import { releaseSeiyaSpriteSheet } from './game/seiyaSpriteSheet';
import { getShiryuClothConfig, isShiryuClothId } from './game/shiryuCloths';
import { releaseShiryuSpriteSheet } from './game/shiryuSpriteSheet';
import { getShunClothConfig, isShunClothId } from './game/shunCloths';
import { releaseShunSpriteSheet } from './game/shunSpriteSheet';
import { getBgmThemeForStage, soundEngine } from './game/sound';
import {
  CombatSpectacleOptions,
  FloorReflectionInfo,
  preloadStageBackdrop,
  releaseUnusedStageBackdrops,
  renderCombatSpectacleOverlay,
  renderSanctuaryStage,
  SuperFocalPoint,
} from './game/stageRenderer';
import {
  DEFAULT_UNLOCKED_IDS,
  getNextStoryBattle,
  loadStorySave,
  persistStorySave,
  recordStoryBattleVictory,
  STORY_DATA,
  StoryBattleDefinition,
  StorySaveState,
} from './game/storyData';
import {
  AIDifficulty,
  ArenaSnapshot,
  FighterClothId,
  FighterId,
  MatchMode,
  PracticeDummyMode,
  RawInputState,
  ScreenView,
  StageBackgroundId,
  TouchControlMode,
} from './game/types';

const INITIAL_ONLINE_SESSION: OnlineSessionSnapshot = {
  role: null,
  phase: 'idle',
  isPublic: false,
  roomPin: '1234',
  publicSlot: null,
  scanningSlot: null,
  noPublicHostsFound: false,
  localUsername: 'BronzeSaint',
  remoteUsername: '',
  pingMs: null,
  connected: false,
  reconnecting: false,
  errorMessage: '',
  settings: {
    roundsToWin: 2,
    timerSeconds: 99,
    stage: 'sanctuary_gold_temple',
    difficulty: 'normal',
  },
  p1Selection: {
    fighterId: 'seiya',
    clothId: 'v1',
    ready: false,
  },
  p2Selection: {
    fighterId: 'shiryu',
    clothId: 'v1',
    ready: false,
  },
  localRematchReady: false,
  remoteRematchReady: false,
};

const NEUTRAL_REMOTE_INPUT: CompactInputPacket = {
  seq: 0,
  left: false,
  right: false,
  up: false,
  down: false,
  lp: false,
  hp: false,
  lk: false,
  hk: false,
  block: false,
  superBtn: false,
};

interface ActiveStoryBattle {
  arcId: string;
  battle: StoryBattleDefinition;
  stageBackground: StageBackgroundId;
}

interface ActiveVersusSplash {
  p1: VersusFighterInfo;
  p2: VersusFighterInfo;
  stageId: StageBackgroundId;
  matchLabel: string;
  subLabel?: string;
}

function buildVersusFighterInfo(
  id: FighterId,
  clothId: FighterClothId,
  expandedId?: string
): VersusFighterInfo {
  const expanded = getExpandedRosterEntry(expandedId);
  if (expanded) {
    return {
      id,
      clothId,
      expandedId: expanded.id,
      name: expanded.name,
      clothLabel: expanded.clothName,
      constellation: expanded.constellation,
      quote: expanded.quote,
      cosmoColor: expanded.cosmoGlow,
    };
  }
  const base = FIGHTERS[id];
  const clothCfg =
    id === 'seiya'
      ? getSeiyaClothConfig(clothId)
      : id === 'shiryu'
      ? getShiryuClothConfig(clothId)
      : id === 'hyoga'
      ? getHyogaClothConfig(clothId)
      : getShunClothConfig(clothId);
  return {
    id,
    clothId,
    name: base.name,
    clothLabel: clothCfg.name || base.clothName,
    constellation: base.constellation,
    quote: base.quote,
    cosmoColor: clothCfg.cosmoGlow || base.palette.cosmoGlow,
  };
}

function releaseAllMenuTextures(): void {
  releaseUnusedCustomSprites([]);
  releaseExpandedFrameCache([]);
  releaseSeiyaSpriteSheet(false);
  releaseShiryuSpriteSheet(false);
  releaseHyogaSpriteSheet(false);
  releaseShunSpriteSheet(false);
  releaseUnusedStageBackdrops(null);
}

function getFighterCosmoGlow(
  id: FighterId,
  clothId: FighterClothId | undefined,
  expandedId: string | undefined,
  fallbackGlow: string
): string {
  const expanded = getExpandedRosterEntry(expandedId);
  if (expanded) return expanded.cosmoGlow;
  if (!clothId) return fallbackGlow;
  if (id === 'seiya') return getSeiyaClothConfig(clothId).cosmoGlow;
  if (id === 'shiryu') return getShiryuClothConfig(clothId).cosmoGlow;
  if (id === 'hyoga') return getHyogaClothConfig(clothId).cosmoGlow;
  return getShunClothConfig(clothId).cosmoGlow;
}

function getFighterCosmoCore(
  id: FighterId,
  clothId: FighterClothId | undefined,
  expandedId: string | undefined,
  fallbackCore: string
): string {
  const expanded = getExpandedRosterEntry(expandedId);
  if (expanded) return expanded.cosmoCore;
  if (!clothId) return fallbackCore;
  if (id === 'seiya') return getSeiyaClothConfig(clothId).cosmoCore;
  if (id === 'shiryu') return getShiryuClothConfig(clothId).cosmoCore;
  if (id === 'hyoga') return getHyogaClothConfig(clothId).cosmoCore;
  return getShunClothConfig(clothId).cosmoCore;
}

const SETTINGS_STORAGE_KEY = 'saint_seiya_cosmos_clash_settings';

interface PersistedSettings {
  muted: boolean;
  bgmEnabled: boolean;
  touchMode: TouchControlMode;
  aiDifficulty: AIDifficulty;
}

function loadSettings(): PersistedSettings {
  const fallback: PersistedSettings = {
    muted: false,
    bgmEnabled: true,
    touchMode: 'auto',
    aiDifficulty: 'normal',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedSettings>;
    const diff =
      parsed.aiDifficulty === 'easy' ||
      parsed.aiDifficulty === 'normal' ||
      parsed.aiDifficulty === 'hard'
        ? parsed.aiDifficulty
        : 'normal';
    const touchMode: TouchControlMode =
      parsed.touchMode === 'always' ||
      parsed.touchMode === 'off' ||
      parsed.touchMode === 'auto'
        ? parsed.touchMode
        : 'auto';
    return {
      muted: Boolean(parsed.muted),
      bgmEnabled: parsed.bgmEnabled !== undefined ? Boolean(parsed.bgmEnabled) : true,
      touchMode,
      aiDifficulty: diff,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialSettings = useRef(loadSettings()).current;
  const [screen, setScreen] = useState<ScreenView>('title');
  const [mode, setMode] = useState<MatchMode>('1p_ai');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>(
    initialSettings.aiDifficulty
  );
  const [selectedStage, setSelectedStage] = useState<StageBackgroundId>(
    'sanctuary_gold_temple'
  );
  const [p1Id, setP1Id] = useState<FighterId>('seiya');
  const [p2Id, setP2Id] = useState<FighterId>('shiryu');
  const [p1Cloth, setP1Cloth] = useState<FighterClothId>('v1');
  const [p2Cloth, setP2Cloth] = useState<FighterClothId>('v1');
  const [p1ExpandedId, setP1ExpandedId] = useState<string | undefined>(undefined);
  const [p2ExpandedId, setP2ExpandedId] = useState<string | undefined>(undefined);
  const [storySave, setStorySave] = useState<StorySaveState>(() => loadStorySave());
  const [activeStoryBattle, setActiveStoryBattle] =
    useState<ActiveStoryBattle | null>(null);
  const [versusSplash, setVersusSplash] = useState<ActiveVersusSplash | null>(null);
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [moveListOpen, setMoveListOpen] = useState(false);
  const [moveListTarget, setMoveListTarget] = useState<0 | 1>(0);
  const [onlineCommandCardOpen, setOnlineCommandCardOpen] = useState(false);
  const [mogoOpen, setMogoOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState(initialSettings.muted);
  const [bgmEnabled, setBgmEnabled] = useState(initialSettings.bgmEnabled);
  const [touchMode, setTouchMode] = useState<TouchControlMode>(
    initialSettings.touchMode
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gamepadActive, setGamepadActive] = useState(false);
  const [snapshot, setSnapshot] = useState<ArenaSnapshot | null>(null);

  // Online Multiplayer & Profile State
  const [username, setUsername] = useState<string>(() => loadSavedUsername());
  const [usernameModalOpen, setUsernameModalOpen] = useState<boolean>(
    () => !loadSavedUsername()
  );
  const [turnConfig, setTurnConfig] = useState<TurnRelayConfig>(() =>
    loadTurnConfig()
  );
  const [onlineSession, setOnlineSession] = useState<OnlineSessionSnapshot>(() => ({
    ...INITIAL_ONLINE_SESSION,
    localUsername: loadSavedUsername() || 'BronzeSaint',
  }));

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FightingEngine | null>(null);
  const inputManagerRef = useRef<UnifiedInputManager>(new UnifiedInputManager());
  const effectivePaused =
    paused || Boolean(versusSplash) || (moveListOpen && mode !== 'online_2p');
  const pausedRef = useRef(effectivePaused);
  pausedRef.current = effectivePaused;
  const versusSplashRef = useRef(Boolean(versusSplash));
  versusSplashRef.current = Boolean(versusSplash);
  const moveListOpenRef = useRef(moveListOpen);
  moveListOpenRef.current = moveListOpen;
  const onlineCommandCardOpenRef = useRef(onlineCommandCardOpen);
  onlineCommandCardOpenRef.current = onlineCommandCardOpen;
  const activeStageRef = useRef<StageBackgroundId>('sanctuary_gold_temple');
  activeStageRef.current =
    activeStoryBattle?.stageBackground ?? selectedStage;
  const victoryRecordedRef = useRef(false);

  const mpRef = useRef<PeerMultiplayerManager | null>(null);
  const onlineSessionRef = useRef<OnlineSessionSnapshot>(onlineSession);
  onlineSessionRef.current = onlineSession;
  const remoteInputRef = useRef<CompactInputPacket>({ ...NEUTRAL_REMOTE_INPUT });
  const pendingNetStateRef = useRef<NetEngineState | null>(null);

  const launchOnlineEngine = useCallback(
    (
      p1Sel: FighterSelectionPayload,
      p2Sel: FighterSelectionPayload,
      settings: OnlineMatchSettings
    ) => {
      soundEngine.unlock();
      victoryRecordedRef.current = false;
      setActiveStoryBattle(null);
      setNewlyUnlockedIds([]);
      setMode('online_2p');
      setSelectedStage(settings.stage);
      setP1Id(p1Sel.fighterId);
      setP1Cloth(p1Sel.clothId);
      setP1ExpandedId(p1Sel.expandedId);
      setP2Id(p2Sel.fighterId);
      setP2Cloth(p2Sel.clothId);
      setP2ExpandedId(p2Sel.expandedId);

      remoteInputRef.current = { ...NEUTRAL_REMOTE_INPUT };
      pendingNetStateRef.current = null;

      const engine = new FightingEngine(
        p1Sel.fighterId,
        p2Sel.fighterId,
        'online_2p',
        settings.difficulty,
        p1Sel.clothId,
        p2Sel.clothId,
        p1Sel.expandedId,
        p2Sel.expandedId,
        {
          roundsToWin: settings.roundsToWin,
          roundTimerSeconds: settings.timerSeconds,
        }
      );
      engineRef.current = engine;
      inputManagerRef.current.resetTouch();
      setPaused(false);
      setOnlineCommandCardOpen(false);
      setSnapshot(engine.getSnapshot());
      setScreen('arena');
    },
    []
  );

  useEffect(() => {
    if (screen !== 'arena' || snapshot?.phase === 'match_over') {
      setOnlineCommandCardOpen(false);
    }
  }, [screen, snapshot?.phase]);

  // Initialize PeerJS multiplayer manager once
  useEffect(() => {
    const mp = new PeerMultiplayerManager({
      onSessionChange: (snap) => {
        onlineSessionRef.current = snap;
        setOnlineSession(snap);
        if (snap.role === 'host') {
          setP2Id(snap.p2Selection.fighterId);
          setP2Cloth(snap.p2Selection.clothId);
          setP2ExpandedId(snap.p2Selection.expandedId);
        } else if (snap.role === 'client') {
          setP1Id(snap.p1Selection.fighterId);
          setP1Cloth(snap.p1Selection.clothId);
          setP1ExpandedId(snap.p1Selection.expandedId);
          setSelectedStage(snap.settings.stage);
        }
      },
      onEnterCharSelect: (settings) => {
        setMode('online_2p');
        setSelectedStage(settings.stage);
        setPaused(false);
        setScreen('char_select');
      },
      onStartMatch: (p1Sel, p2Sel, settings) => {
        launchOnlineEngine(p1Sel, p2Sel, settings);
      },
      onRemoteInput: (input) => {
        remoteInputRef.current = input;
      },
      onRemoteEngineState: (state) => {
        pendingNetStateRef.current = state;
      },
      onRequestEngineStateForResync: () => {
        return engineRef.current?.exportNetState();
      },
      onFullResync: (targetScreen, settings, p1Sel, p2Sel, engineState) => {
        setSelectedStage(settings.stage);
        setP1Id(p1Sel.fighterId);
        setP1Cloth(p1Sel.clothId);
        setP1ExpandedId(p1Sel.expandedId);
        setP2Id(p2Sel.fighterId);
        setP2Cloth(p2Sel.clothId);
        setP2ExpandedId(p2Sel.expandedId);

        if (targetScreen === 'arena') {
          if (
            !engineRef.current ||
            engineRef.current.mode !== 'online_2p' ||
            engineRef.current.fighters[0].config.id !== p1Sel.fighterId ||
            engineRef.current.fighters[1].config.id !== p2Sel.fighterId
          ) {
            launchOnlineEngine(p1Sel, p2Sel, settings);
          }
          if (engineState && engineRef.current) {
            engineRef.current.applyNetState(engineState, true);
            setSnapshot(engineRef.current.getSnapshot());
          }
          setScreen('arena');
        } else if (targetScreen === 'char_select') {
          setMode('online_2p');
          setPaused(false);
          setScreen('char_select');
        } else {
          setPaused(false);
          setScreen('online_lobby');
        }
      },
      onBothRematchConfirmed: () => {
        if (onlineSessionRef.current.role === 'host') {
          mp.hostBroadcastStartMatch();
        }
      },
      onReturnToCharSelect: () => {
        setPaused(false);
        setMode('online_2p');
        setScreen('char_select');
      },
      onKickedOrDisconnected: () => {
        setPaused(false);
        setMode('1p_ai');
        setScreen('online_lobby');
      },
    });

    mp.setLocalUsername(loadSavedUsername() || 'BronzeSaint');
    mp.setTurnConfig(loadTurnConfig());
    mpRef.current = mp;
    setOnlineSession(mp.getSnapshot());

    return () => {
      mp.destroy();
      mpRef.current = null;
    };
  }, [launchOnlineEngine]);

  useEffect(() => {
    mpRef.current?.setLocalUsername(username || 'BronzeSaint');
  }, [username]);

  useEffect(() => {
    mpRef.current?.setTurnConfig(turnConfig);
  }, [turnConfig]);

  useEffect(() => {
    soundEngine.muted = muted;
  }, [muted]);

  useEffect(() => {
    soundEngine.setBgmEnabled(bgmEnabled);
  }, [bgmEnabled]);

  useEffect(() => {
    soundEngine.setBgmDucked(effectivePaused);
  }, [effectivePaused]);

  useEffect(() => {
    if (screen !== 'arena' || snapshot?.phase === 'match_over') {
      setMoveListOpen(false);
    }
  }, [screen, snapshot?.phase]);

  useEffect(() => {
    if (screen !== 'arena') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Tab') return;
      if (versusSplashRef.current) return;
      if (snapshot?.phase === 'match_over') return;
      if (moveListOpenRef.current) return;
      e.preventDefault();
      setPaused(false);
      setOnlineCommandCardOpen(false);
      setMoveListTarget(
        mode === 'online_2p' && onlineSessionRef.current.role === 'client'
          ? 1
          : 0
      );
      setMoveListOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, mode, snapshot?.phase]);

  useEffect(() => {
    const theme =
      screen === 'arena'
        ? getBgmThemeForStage(activeStoryBattle?.stageBackground ?? selectedStage)
        : 'menu';
    soundEngine.setBgmTheme(theme);
  }, [screen, activeStoryBattle, selectedStage]);

  useEffect(() => {
    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
    ];
    const cleanup = () => {
      for (const evt of events) {
        window.removeEventListener(evt, unlockAudio);
      }
    };
    const unlockAudio = () => {
      soundEngine.unlock();
      cleanup();
    };
    for (const evt of events) {
      window.addEventListener(evt, unlockAudio, { passive: true });
    }
    return cleanup;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ muted, bgmEnabled, touchMode, aiDifficulty })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [muted, bgmEnabled, touchMode, aiDifficulty]);

  useEffect(() => {
    const detach = inputManagerRef.current.attach();
    return detach;
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  // Record Story Mode unlocks into localStorage when P1 wins a Story Battle
  useEffect(() => {
    if (
      screen === 'arena' &&
      activeStoryBattle &&
      snapshot?.phase === 'match_over' &&
      snapshot.winnerIndex === 0 &&
      !victoryRecordedRef.current
    ) {
      victoryRecordedRef.current = true;
      const result = recordStoryBattleVictory(activeStoryBattle.battle.id);
      setStorySave(result.save);
      setNewlyUnlockedIds(result.newlyUnlocked);
    }
  }, [screen, activeStoryBattle, snapshot]);

  // Keep canvas buffer synced to full viewport size
  useEffect(() => {
    const container = rootRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || screen !== 'arena') return;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(container.clientWidth * dpr));
      const h = Math.max(1, Math.round(container.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => {
      ro.disconnect();
      // Reclaim GPU canvas backing store when leaving the battle arena
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [screen]);

  const handleToggleFullscreen = useCallback(async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void>;
    };
    const el = (rootRef.current ?? document.documentElement) as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };

    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      // Ignore if embedded frame blocks OS fullscreen
    }
  }, []);

  const startMatch = useCallback(() => {
    soundEngine.unlock();
    victoryRecordedRef.current = false;
    setActiveStoryBattle(null);
    setNewlyUnlockedIds([]);
    const resolvedDiff: AIDifficulty =
      mode === 'practice' ? 'practice' : aiDifficulty;
    const engine = new FightingEngine(
      p1Id,
      p2Id,
      mode,
      resolvedDiff,
      p1Cloth,
      p2Cloth,
      p1ExpandedId,
      p2ExpandedId
    );
    preloadStageBackdrop(selectedStage);
    engineRef.current = engine;
    inputManagerRef.current.resetTouch();
    setPaused(false);
    setSnapshot(engine.getSnapshot());
    if (mode !== 'practice') {
      setVersusSplash({
        p1: buildVersusFighterInfo(p1Id, p1Cloth, p1ExpandedId),
        p2: buildVersusFighterInfo(p2Id, p2Cloth, p2ExpandedId),
        stageId: selectedStage,
        matchLabel: mode === 'local_2p' ? 'VERSUS DUEL' : 'ARCADE VERSUS',
        subLabel:
          mode === 'local_2p'
            ? 'LOCAL 2P'
            : `CPU · ${resolvedDiff.toUpperCase()}`,
      });
    } else {
      setVersusSplash(null);
    }
    setScreen('arena');
  }, [
    p1Id,
    p2Id,
    mode,
    aiDifficulty,
    p1Cloth,
    p2Cloth,
    p1ExpandedId,
    p2ExpandedId,
    selectedStage,
  ]);

  const handleQuickFight = useCallback(
    (stageId: StageBackgroundId, subMode: '1p_ai' | 'local_2p') => {
      soundEngine.unlock();
      victoryRecordedRef.current = false;
      setActiveStoryBattle(null);
      setNewlyUnlockedIds([]);

      const unlocked = new Set(storySave.unlockedIds);
      const candidates: Array<{
        id: FighterId;
        clothId: FighterClothId;
        expandedId?: string;
      }> = [];
      for (const f of FIGHTER_LIST) {
        if (unlocked.has(f.id)) {
          candidates.push({ id: f.id, clothId: 'v1' });
        }
      }
      for (const e of EXPANDED_FIGHTER_LIST) {
        if (e.isPlayableFighter && unlocked.has(e.id)) {
          candidates.push({
            id: e.baseSprite,
            clothId: 'v1',
            expandedId: e.id,
          });
        }
      }
      const p1Key = p1ExpandedId ?? p1Id;
      const nonMirror = candidates.filter(
        (c) => (c.expandedId ?? c.id) !== p1Key
      );
      const pool = nonMirror.length > 0 ? nonMirror : candidates;
      const rival =
        pool[Math.floor(Math.random() * pool.length)] ?? {
          id: p2Id,
          clothId: p2Cloth,
          expandedId: p2ExpandedId,
        };

      const resolvedDiff: AIDifficulty =
        aiDifficulty === 'practice' ? 'normal' : aiDifficulty;

      setMode(subMode);
      setSelectedStage(stageId);
      setP2Id(rival.id);
      setP2Cloth(rival.clothId);
      setP2ExpandedId(rival.expandedId);

      preloadStageBackdrop(stageId);
      const engine = new FightingEngine(
        p1Id,
        rival.id,
        subMode,
        resolvedDiff,
        p1Cloth,
        rival.clothId,
        p1ExpandedId,
        rival.expandedId
      );
      engineRef.current = engine;
      inputManagerRef.current.resetTouch();
      setPaused(false);
      setSnapshot(engine.getSnapshot());
      setVersusSplash({
        p1: buildVersusFighterInfo(p1Id, p1Cloth, p1ExpandedId),
        p2: buildVersusFighterInfo(rival.id, rival.clothId, rival.expandedId),
        stageId,
        matchLabel: 'QUICK FIGHT',
        subLabel:
          subMode === 'local_2p'
            ? 'LOCAL 2P'
            : `CPU · ${resolvedDiff.toUpperCase()}`,
      });
      setScreen('arena');
    },
    [
      storySave.unlockedIds,
      p1Id,
      p1Cloth,
      p1ExpandedId,
      p2Id,
      p2Cloth,
      p2ExpandedId,
      aiDifficulty,
    ]
  );

  const handleStartStoryBattle = useCallback(
    (
      arcId: string,
      battle: StoryBattleDefinition,
      stageBackground: StageBackgroundId
    ) => {
      soundEngine.unlock();
      victoryRecordedRef.current = false;
      setNewlyUnlockedIds([]);
      const oppEntry = getExpandedRosterEntry(battle.opponentId);
      const oppBaseId: FighterId = oppEntry ? oppEntry.baseSprite : 'seiya';
      const oppExpanded = oppEntry ? oppEntry.id : battle.opponentId;
      const resolvedDiff: AIDifficulty =
        aiDifficulty === 'practice' ? 'normal' : aiDifficulty;

      setMode('1p_ai');
      setActiveStoryBattle({ arcId, battle, stageBackground });
      preloadStageBackdrop(stageBackground);

      const engine = new FightingEngine(
        p1Id,
        oppBaseId,
        '1p_ai',
        resolvedDiff,
        p1Cloth,
        'v1',
        p1ExpandedId,
        oppExpanded
      );
      engineRef.current = engine;
      inputManagerRef.current.resetTouch();
      setPaused(false);
      setSnapshot(engine.getSnapshot());
      setVersusSplash({
        p1: buildVersusFighterInfo(p1Id, p1Cloth, p1ExpandedId),
        p2: buildVersusFighterInfo(oppBaseId, 'v1', oppExpanded),
        stageId: stageBackground,
        matchLabel: 'STORY MODE',
        subLabel: battle.label.toUpperCase(),
      });
      setScreen('arena');
    },
    [p1Id, p1Cloth, p1ExpandedId, aiDifficulty]
  );

  const handleRestartMatch = useCallback(() => {
    if (mode === 'online_2p') {
      if (onlineSessionRef.current.role === 'host') {
        mpRef.current?.hostBroadcastStartMatch();
      } else {
        setPaused(false);
      }
      return;
    }
    soundEngine.unlock();
    victoryRecordedRef.current = false;
    setNewlyUnlockedIds([]);
    if (engineRef.current) {
      const resolvedDiff: AIDifficulty =
        mode === 'practice'
          ? 'practice'
          : aiDifficulty === 'practice'
          ? 'normal'
          : aiDifficulty;
      if (activeStoryBattle) {
        const oppEntry = getExpandedRosterEntry(activeStoryBattle.battle.opponentId);
        const oppBaseId: FighterId = oppEntry ? oppEntry.baseSprite : 'seiya';
        engineRef.current.resetMatch(
          p1Id,
          oppBaseId,
          '1p_ai',
          resolvedDiff,
          p1Cloth,
          'v1',
          p1ExpandedId,
          activeStoryBattle.battle.opponentId
        );
      } else {
        engineRef.current.resetMatch(
          p1Id,
          p2Id,
          mode,
          resolvedDiff,
          p1Cloth,
          p2Cloth,
          p1ExpandedId,
          p2ExpandedId
        );
      }
      setSnapshot(engineRef.current.getSnapshot());
    }
    setPaused(false);
  }, [
    activeStoryBattle,
    p1Id,
    p2Id,
    mode,
    aiDifficulty,
    p1Cloth,
    p2Cloth,
    p1ExpandedId,
    p2ExpandedId,
  ]);

  const handleQuitToTitle = useCallback(() => {
    if (mode === 'online_2p' || onlineSessionRef.current.role !== null) {
      mpRef.current?.sendPostMatchLeave();
      setMode('1p_ai');
    }
    setVersusSplash(null);
    setPaused(false);
    releaseAllMenuTextures();
    setScreen('title');
  }, [mode]);

  useEffect(() => {
    if (screen === 'title' || screen === 'online_lobby') {
      releaseAllMenuTextures();
    }
  }, [screen]);

  const handleSaveUsername = useCallback((nextName: string) => {
    const saved = saveUsername(nextName);
    setUsername(saved);
    mpRef.current?.setLocalUsername(saved);
    setUsernameModalOpen(false);
  }, []);

  const handleSaveTurnConfig = useCallback((cfg: TurnRelayConfig) => {
    saveTurnConfig(cfg);
    setTurnConfig(cfg);
    mpRef.current?.setTurnConfig(cfg);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.muted = next;
      if (!next) {
        soundEngine.unlock();
      }
      return next;
    });
  }, []);

  const handleToggleBgm = useCallback(() => {
    soundEngine.unlock();
    setBgmEnabled((prev) => !prev);
  }, []);

  const validateClothForFighter = (id: FighterId, prev: FighterClothId): FighterClothId => {
    if (id === 'seiya') return isSeiyaClothId(prev) ? prev : 'v1';
    if (id === 'shiryu') return isShiryuClothId(prev) ? prev : 'v1';
    if (id === 'hyoga') return isHyogaClothId(prev) ? prev : 'v1';
    return isShunClothId(prev) ? prev : 'v1';
  };

  const handleSelectP1 = useCallback(
    (id: FighterId, expandedId?: string) => {
      const nextCloth = validateClothForFighter(id, p1Cloth);
      setP1Id(id);
      setP1ExpandedId(expandedId);
      setP1Cloth(nextCloth);
      if (mode === 'online_2p' && onlineSessionRef.current.role === 'host') {
        mpRef.current?.sendSelectionUpdate({
          fighterId: id,
          clothId: nextCloth,
          expandedId,
          cursorKey: expandedId ?? id,
          ready: false,
        });
      }
    },
    [mode, p1Cloth]
  );

  const handleSelectP2 = useCallback(
    (id: FighterId, expandedId?: string) => {
      const nextCloth = validateClothForFighter(id, p2Cloth);
      setP2Id(id);
      setP2ExpandedId(expandedId);
      setP2Cloth(nextCloth);
      if (mode === 'online_2p' && onlineSessionRef.current.role === 'client') {
        mpRef.current?.sendSelectionUpdate({
          fighterId: id,
          clothId: nextCloth,
          expandedId,
          cursorKey: expandedId ?? id,
          ready: false,
        });
      }
    },
    [mode, p2Cloth]
  );

  const handleSelectP1Cloth = useCallback(
    (cloth: FighterClothId) => {
      setP1Cloth(cloth);
      if (mode === 'online_2p' && onlineSessionRef.current.role === 'host') {
        mpRef.current?.sendSelectionUpdate({
          fighterId: p1Id,
          clothId: cloth,
          expandedId: p1ExpandedId,
          cursorKey: onlineSessionRef.current.p1Selection.cursorKey ?? (p1ExpandedId ?? p1Id),
          ready: false,
        });
      }
    },
    [mode, p1Id, p1ExpandedId]
  );

  const handleSelectP2Cloth = useCallback(
    (cloth: FighterClothId) => {
      setP2Cloth(cloth);
      if (mode === 'online_2p' && onlineSessionRef.current.role === 'client') {
        mpRef.current?.sendSelectionUpdate({
          fighterId: p2Id,
          clothId: cloth,
          expandedId: p2ExpandedId,
          cursorKey: onlineSessionRef.current.p2Selection.cursorKey ?? (p2ExpandedId ?? p2Id),
          ready: false,
        });
      }
    },
    [mode, p2Id, p2ExpandedId]
  );

  const handleSelectStage = useCallback(
    (stage: StageBackgroundId) => {
      setSelectedStage(stage);
      if (mode === 'online_2p' && onlineSessionRef.current.role === 'host') {
        mpRef.current?.updateHostSettings({
          ...onlineSessionRef.current.settings,
          stage,
        });
      }
    },
    [mode]
  );

  const handleOnlineCursorHover = useCallback(
    (key: string) => {
      const role = onlineSessionRef.current.role;
      if (mode !== 'online_2p' || !role) return;
      if (role === 'host') {
        mpRef.current?.sendSelectionUpdate({
          fighterId: p1Id,
          clothId: p1Cloth,
          expandedId: p1ExpandedId,
          cursorKey: key,
          ready: onlineSessionRef.current.p1Selection.ready,
        });
      } else {
        mpRef.current?.sendSelectionUpdate({
          fighterId: p2Id,
          clothId: p2Cloth,
          expandedId: p2ExpandedId,
          cursorKey: key,
          ready: onlineSessionRef.current.p2Selection.ready,
        });
      }
    },
    [mode, p1Id, p1Cloth, p1ExpandedId, p2Id, p2Cloth, p2ExpandedId]
  );

  const handleOnlineToggleReady = useCallback(() => {
    const role = onlineSessionRef.current.role;
    if (mode !== 'online_2p' || !role) return;
    if (role === 'host') {
      mpRef.current?.sendSelectionUpdate({
        fighterId: p1Id,
        clothId: p1Cloth,
        expandedId: p1ExpandedId,
        cursorKey: onlineSessionRef.current.p1Selection.cursorKey ?? (p1ExpandedId ?? p1Id),
        ready: !onlineSessionRef.current.p1Selection.ready,
      });
    } else {
      mpRef.current?.sendSelectionUpdate({
        fighterId: p2Id,
        clothId: p2Cloth,
        expandedId: p2ExpandedId,
        cursorKey: onlineSessionRef.current.p2Selection.cursorKey ?? (p2ExpandedId ?? p2Id),
        ready: !onlineSessionRef.current.p2Selection.ready,
      });
    }
  }, [mode, p1Id, p1Cloth, p1ExpandedId, p2Id, p2Cloth, p2ExpandedId]);

  const handleTouchChange = useCallback((partial: Partial<RawInputState>) => {
    soundEngine.unlock();
    inputManagerRef.current.setTouchState(partial);
  }, []);

  const handleTriggerP1Awakening = useCallback(() => {
    soundEngine.unlock();
    engineRef.current?.triggerAwakening(0);
  }, []);

  const handleSetPracticeDummyMode = useCallback((nextMode: PracticeDummyMode) => {
    if (!engineRef.current) return;
    engineRef.current.setPracticeDummyMode(nextMode);
    setSnapshot(engineRef.current.getSnapshot());
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh: StorySaveState = {
      version: STORY_DATA.schemaVersion,
      clearedBattleIds: [],
      unlockedIds: [...DEFAULT_UNLOCKED_IDS],
      updatedAt: Date.now(),
    };
    persistStorySave(fresh);
    setStorySave(fresh);
    setP1ExpandedId(undefined);
    setP2ExpandedId(undefined);
    setP1Id('seiya');
    setP2Id('shiryu');
    setP1Cloth('v1');
    setP2Cloth('v1');
  }, []);

  const handleSaveMogo = useCallback(
    (nextSave: StorySaveState) => {
      setStorySave(nextSave);
      setMogoOpen(false);

      const unlocked = new Set(nextSave.unlockedIds);
      const firstUnlockedBase = FIGHTER_LIST.find((f) => unlocked.has(f.id));
      const firstUnlockedExpanded = EXPANDED_FIGHTER_LIST.find((e) =>
        unlocked.has(e.id)
      );

      if (p1ExpandedId && !unlocked.has(p1ExpandedId)) {
        if (firstUnlockedBase) {
          handleSelectP1(firstUnlockedBase.id, undefined);
        } else if (firstUnlockedExpanded) {
          handleSelectP1(firstUnlockedExpanded.baseSprite, firstUnlockedExpanded.id);
        } else {
          setP1ExpandedId(undefined);
        }
      } else if (!p1ExpandedId && !unlocked.has(p1Id)) {
        if (firstUnlockedBase) {
          handleSelectP1(firstUnlockedBase.id, undefined);
        } else if (firstUnlockedExpanded) {
          handleSelectP1(firstUnlockedExpanded.baseSprite, firstUnlockedExpanded.id);
        }
      }

      if (p2ExpandedId && !unlocked.has(p2ExpandedId)) {
        if (firstUnlockedBase) {
          handleSelectP2(firstUnlockedBase.id, undefined);
        } else if (firstUnlockedExpanded) {
          handleSelectP2(firstUnlockedExpanded.baseSprite, firstUnlockedExpanded.id);
        } else {
          setP2ExpandedId(undefined);
        }
      } else if (!p2ExpandedId && !unlocked.has(p2Id)) {
        if (firstUnlockedBase) {
          handleSelectP2(firstUnlockedBase.id, undefined);
        } else if (firstUnlockedExpanded) {
          handleSelectP2(firstUnlockedExpanded.baseSprite, firstUnlockedExpanded.id);
        }
      }
    },
    [p1Id, p2Id, p1ExpandedId, p2ExpandedId, handleSelectP1, handleSelectP2]
  );

  // Fixed 60 FPS Simulation + Render Loop
  useEffect(() => {
    if (screen !== 'arena') return;

    const FIXED_DT = 1000 / 60;
    let lastTime = performance.now();
    let accumulator = 0;
    let rafId = 0;
    let hudTick = 0;

    let lastNetPhase = '';
    let lastClientInputMask = -1;

    // Pre-allocated scratch buffers so requestAnimationFrame performs zero heap allocations per frame
    const p2RemoteScratch: RawInputState = {
      left: false,
      right: false,
      up: false,
      down: false,
      lp: false,
      hp: false,
      lk: false,
      hk: false,
      pause: false,
    };
    const reflectionsScratch: [FloorReflectionInfo, FloorReflectionInfo] = [
      { x: 0, y: 0, cosmoColor: '#38bdf8', cosmoCore: '#ffffff', intensity: 0.65 },
      { x: 0, y: 0, cosmoColor: '#38bdf8', cosmoCore: '#ffffff', intensity: 0.65 },
    ];
    const superFocalScratch: SuperFocalPoint = { x: 0, y: 0, facing: 1 };
    const spectacleOptsScratch: CombatSpectacleOptions = {
      phase: 'fight',
      phaseFrame: 0,
      globalFrame: 0,
      superFreezeFrames: 0,
      superFreezeTotal: 28,
      superColor: '#38bdf8',
      superFocal: null,
      koFinishType: 'normal',
      koScreenX: 0,
      koScreenY: 0,
      koAccentColor: '#fbbf24',
      lowHpTension: 0,
    };
    let cachedCanvas: HTMLCanvasElement | null = null;
    let cachedCtx: CanvasRenderingContext2D | null = null;

    const loop = (now: number) => {
      const rawDt = Math.max(0, (now - lastTime) * 0.001);
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;
      accumulator += dt * 1000;

      const engine = engineRef.current;
      const inputMgr = inputManagerRef.current;

      if (engine) {
        while (accumulator >= FIXED_DT) {
          if (engine.mode === 'online_2p') {
            const role = onlineSessionRef.current.role;
            const {
              p1: localInput,
              pauseTriggered,
              gamepadCancelTriggered,
              gamepadInUse,
            } = inputMgr.readPlayerInputs(false);

            if (pauseTriggered && engine.phase !== 'match_over') {
              setOnlineCommandCardOpen((open) => !open);
            } else if (gamepadCancelTriggered && onlineCommandCardOpenRef.current) {
              setOnlineCommandCardOpen(false);
            }

            if (hudTick % 12 === 0) {
              setGamepadActive(gamepadInUse);
            }

            if (role === 'host') {
              const r = remoteInputRef.current;
              const p2Facing = engine.fighters[1].facing;
              p2RemoteScratch.left = r.left || (r.block && p2Facing === 1);
              p2RemoteScratch.right = r.right || (r.block && p2Facing === -1);
              p2RemoteScratch.up = r.up;
              p2RemoteScratch.down = r.down;
              p2RemoteScratch.lp = r.lp;
              p2RemoteScratch.hp = r.hp;
              p2RemoteScratch.lk = r.lk;
              p2RemoteScratch.hk = r.hk;
              p2RemoteScratch.pause = false;
              if (r.superBtn) {
                engine.triggerRemoteSuperIfReady(1);
              }
              engine.step(localInput, p2RemoteScratch);

              const phaseChanged = engine.phase !== lastNetPhase;
              lastNetPhase = engine.phase;
              const isHighImpact =
                phaseChanged ||
                engine.hitStopFrames > 0 ||
                engine.superFreezeFrames > 0;
              if (isHighImpact || hudTick % 2 === 0) {
                mpRef.current?.broadcastHostEngineState(engine.exportNetState());
              }
            } else if (role === 'client') {
              const p2Facing = engine.fighters[1].facing;
              const isBlockHeld =
                p2Facing === 1 ? localInput.left : localInput.right;
              const isSuperMacro = localInput.lp && localInput.hp;
              const mask =
                (localInput.left ? 1 : 0) |
                (localInput.right ? 2 : 0) |
                (localInput.up ? 4 : 0) |
                (localInput.down ? 8 : 0) |
                (localInput.lp ? 16 : 0) |
                (localInput.hp ? 32 : 0) |
                (localInput.lk ? 64 : 0) |
                (localInput.hk ? 128 : 0) |
                (isBlockHeld ? 256 : 0) |
                (isSuperMacro ? 512 : 0);

              if (mask !== lastClientInputMask || hudTick % 2 === 0) {
                lastClientInputMask = mask;
                mpRef.current?.sendClientInput({
                  left: localInput.left,
                  right: localInput.right,
                  up: localInput.up,
                  down: localInput.down,
                  lp: localInput.lp,
                  hp: localInput.hp,
                  lk: localInput.lk,
                  hk: localInput.hk,
                  block: isBlockHeld,
                  superBtn: isSuperMacro,
                });
              }

              if (pendingNetStateRef.current) {
                engine.applyNetState(pendingNetStateRef.current, false);
                pendingNetStateRef.current = null;
              }
              engine.stepClientVisuals();
            }
          } else {
            // Existing offline 60 FPS loop (Local Versus, Story, Practice) — untouched
            const { p1, p2, pauseTriggered, gamepadInUse } =
              inputMgr.readPlayerInputs(engine.mode === 'local_2p');

            if (
              pauseTriggered &&
              !versusSplashRef.current &&
              engine.phase !== 'match_over'
            ) {
              if (moveListOpenRef.current) {
                setMoveListOpen(false);
              } else {
                setPaused((p) => !p);
              }
            }

            if (hudTick % 12 === 0) {
              setGamepadActive(gamepadInUse);
            }

            if (!pausedRef.current) {
              engine.step(p1, p2);
            }
          }

          accumulator -= FIXED_DT;
          hudTick++;
        }

        const canvas = canvasRef.current;
        if (canvas) {
          if (canvas !== cachedCanvas) {
            cachedCanvas = canvas;
            cachedCtx = canvas.getContext('2d', { alpha: false });
          }
          const ctx = cachedCtx;
          if (ctx && canvas.width > 0 && canvas.height > 0) {
            const cw = canvas.width;
            const ch = canvas.height;
            const scale = Math.min(cw / CANVAS_WIDTH, ch / CANVAS_HEIGHT);
            const offsetX = (cw - CANVAS_WIDTH * scale) * 0.5;
            const offsetY = (ch - CANVAS_HEIGHT * scale) * 0.5;

            let shakeX = 0;
            let shakeY = 0;
            if (engine.shakeIntensity > 0.2 && !pausedRef.current) {
              const osc = engine.globalFrame % 2 === 0 ? 1 : -1;
              const dirBias = 0.68;
              shakeX =
                (engine.shakeDirX * osc * dirBias +
                  (Math.random() - 0.5) * 0.65) *
                engine.shakeIntensity *
                1.65 *
                scale;
              shakeY =
                (engine.shakeDirY * osc * dirBias +
                  (Math.random() - 0.5) * 0.65) *
                engine.shakeIntensity *
                1.65 *
                scale;
            }

            const f1 = engine.fighters[0];
            const f2 = engine.fighters[1];
            const activeOwnerIdx =
              engine.superFreezeOwner !== null
                ? engine.superFreezeOwner
                : engine.superAuraOwner;
            const superOwner =
              activeOwnerIdx !== null ? engine.fighters[activeOwnerIdx] : null;
            const zoom = engine.cameraZoom || 1;
            const midFightersX = (f1.x + f2.x) * 0.5 - engine.cameraX;
            const rawFocusX =
              zoom > 1.001
                ? engine.phase === 'ko_slowmo'
                  ? engine.koImpactX - engine.cameraX
                  : superOwner
                  ? midFightersX * 0.72 + (superOwner.x - engine.cameraX) * 0.28
                  : midFightersX
                : CANVAS_WIDTH * 0.5;
            const focusX = Math.max(
              CANVAS_WIDTH * 0.18,
              Math.min(CANVAS_WIDTH * 0.82, rawFocusX)
            );
            const focusY =
              engine.phase === 'ko_slowmo'
                ? Math.max(
                    CANVAS_HEIGHT * 0.36,
                    Math.min(CANVAS_HEIGHT * 0.7, engine.koImpactY)
                  )
                : CANVAS_HEIGHT * 0.62;

            // Reset canvas transform & compositing state cleanly every frame
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';

            ctx.save();
            ctx.setTransform(scale, 0, 0, scale, offsetX + shakeX, offsetY + shakeY);
            if (zoom > 1.001) {
              ctx.translate(focusX, focusY);
              ctx.scale(zoom, zoom);
              ctx.translate(-focusX, -focusY);
            }

            const superClothColor =
              (engine.superFreezeFrames > 0 ? engine.superFreezeColor : engine.superAuraColor) ||
              engine.superFreezeColor ||
              (superOwner
                ? getFighterCosmoGlow(
                    superOwner.config.id,
                    superOwner.clothId,
                    superOwner.expandedId,
                    superOwner.config.palette.cosmoGlow
                  )
                : '#38bdf8');

            const ref0 = reflectionsScratch[0];
            ref0.x = f1.x;
            ref0.y = f1.y;
            ref0.cosmoColor = getFighterCosmoGlow(
              f1.config.id,
              f1.clothId,
              f1.expandedId,
              f1.config.palette.cosmoGlow
            );
            ref0.cosmoCore = getFighterCosmoCore(
              f1.config.id,
              f1.clothId,
              f1.expandedId,
              f1.config.palette.cosmoCore
            );
            ref0.intensity = f1.cosmo >= 100 || f1.state === 'attack' ? 1.15 : 0.65;

            const ref1 = reflectionsScratch[1];
            ref1.x = f2.x;
            ref1.y = f2.y;
            ref1.cosmoColor = getFighterCosmoGlow(
              f2.config.id,
              f2.clothId,
              f2.expandedId,
              f2.config.palette.cosmoGlow
            );
            ref1.cosmoCore = getFighterCosmoCore(
              f2.config.id,
              f2.clothId,
              f2.expandedId,
              f2.config.palette.cosmoCore
            );
            ref1.intensity = f2.cosmo >= 100 || f2.state === 'attack' ? 1.15 : 0.65;

            let superFocal: SuperFocalPoint | null = null;
            if (superOwner) {
              superFocalScratch.x = superOwner.x - engine.cameraX;
              superFocalScratch.y = GROUND_Y + superOwner.y - 165;
              superFocalScratch.facing = superOwner.facing;
              superFocal = superFocalScratch;
            }

            renderSanctuaryStage(
              ctx,
              engine.cameraX,
              engine.globalFrame,
              engine.superFreezeFrames,
              superClothColor,
              reflectionsScratch,
              activeStageRef.current,
              superFocal,
              engine.superAuraFade
            );

            const drawF1First = !(f1.state === 'attack' && f2.state !== 'attack');
            const firstFighter = drawF1First ? f1 : f2;
            const secondFighter = drawF1First ? f2 : f1;
            const inActivationBeat =
              engine.superFreezeFrames > 0 &&
              engine.superFreezeTotal - engine.superFreezeFrames < 8;
            const firstTremble =
              (engine.hitStopFrames > 0 &&
                (firstFighter.playerIndex === engine.hitStopAttackerIndex ||
                  firstFighter.playerIndex === engine.hitStopDefenderIndex)) ||
              (inActivationBeat && firstFighter.playerIndex === engine.superFreezeOwner);
            const firstSuperAura =
              engine.superAuraOwner === firstFighter.playerIndex
                ? engine.superAuraFade
                : 0;
            renderFighter(
              ctx,
              firstFighter,
              engine.cameraX,
              engine.globalFrame,
              firstTremble,
              firstSuperAura,
              firstSuperAura > 0 && engine.superAuraIsAwakening
            );
            const secondTremble =
              (engine.hitStopFrames > 0 &&
                (secondFighter.playerIndex === engine.hitStopAttackerIndex ||
                  secondFighter.playerIndex === engine.hitStopDefenderIndex)) ||
              (inActivationBeat && secondFighter.playerIndex === engine.superFreezeOwner);
            const secondSuperAura =
              engine.superAuraOwner === secondFighter.playerIndex
                ? engine.superAuraFade
                : 0;
            renderFighter(
              ctx,
              secondFighter,
              engine.cameraX,
              engine.globalFrame,
              secondTremble,
              secondSuperAura,
              secondSuperAura > 0 && engine.superAuraIsAwakening
            );

            renderProjectiles(
              ctx,
              engine.projectiles,
              engine.cameraX,
              engine.globalFrame
            );

            renderParticlesAndSparks(
              ctx,
              engine.particles,
              engine.hitSparks,
              engine.callouts,
              engine.cameraX
            );

            ctx.restore();

            // Screen-space anime combat spectacle overlay (KO starburst, Super ignition flash, low-HP atmosphere)
            ctx.save();
            ctx.setTransform(scale, 0, 0, scale, offsetX + shakeX, offsetY + shakeY);
            const minHpRatio =
              engine.mode === 'practice'
                ? 1
                : Math.min(
                    f1.hp / f1.config.stats.maxHp,
                    f2.hp / f2.config.stats.maxHp
                  );
            const lowHpTension =
              minHpRatio > 0 && minHpRatio < 0.24
                ? (0.24 - minHpRatio) / 0.24
                : 0;
            spectacleOptsScratch.phase = engine.phase;
            spectacleOptsScratch.phaseFrame = engine.phaseFrame;
            spectacleOptsScratch.globalFrame = engine.globalFrame;
            spectacleOptsScratch.superFreezeFrames = engine.superFreezeFrames;
            spectacleOptsScratch.superFreezeTotal = engine.superFreezeTotal;
            spectacleOptsScratch.superColor = superClothColor;
            spectacleOptsScratch.superFocal = superFocal;
            spectacleOptsScratch.superAuraFade = engine.superAuraFade;
            spectacleOptsScratch.superAuraIsAwakening =
              engine.superFreezeFrames > 0
                ? engine.superFreezeIsAwakening
                : engine.superAuraIsAwakening;
            spectacleOptsScratch.koFinishType = engine.koFinishType;
            spectacleOptsScratch.koScreenX = engine.koImpactX - engine.cameraX;
            spectacleOptsScratch.koScreenY = engine.koImpactY;
            spectacleOptsScratch.koAccentColor = engine.koAccentColor;
            spectacleOptsScratch.lowHpTension = lowHpTension;
            renderCombatSpectacleOverlay(ctx, spectacleOptsScratch);
            ctx.restore();

            // Guarantee clean baseline transform for next frame
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
          }
        }

        if (hudTick % 2 === 0) {
          setSnapshot(engine.getSnapshot());
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [screen]);

  const matchWinner =
    snapshot?.phase === 'match_over' &&
    snapshot.winnerIndex !== null &&
    snapshot.winnerIndex !== 'draw'
      ? snapshot.winnerIndex === 0
        ? snapshot.p1
        : snapshot.p2
      : null;

  const nextStoryEntry = activeStoryBattle
    ? getNextStoryBattle(activeStoryBattle.battle.id)
    : null;

  const isOnlineMatch = mode === 'online_2p' && onlineSession.role !== null;
  const onlineP1Username =
    onlineSession.role === 'host'
      ? onlineSession.localUsername
      : onlineSession.remoteUsername || 'Host';
  const onlineP2Username =
    onlineSession.role === 'client'
      ? onlineSession.localUsername
      : onlineSession.remoteUsername || 'Challenger';
  const onlineWinnerUsername =
    isOnlineMatch && snapshot?.phase === 'match_over'
      ? snapshot.winnerIndex === 0
        ? onlineP1Username
        : snapshot.winnerIndex === 1
        ? onlineP2Username
        : null
      : null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 w-screen h-screen bg-[#04060d] overflow-hidden select-none"
    >
      {screen === 'title' ? (
        <TitleScreen
          mode={mode}
          aiDifficulty={aiDifficulty}
          p1Id={p1Id}
          p1Cloth={p1Cloth}
          p1ExpandedId={p1ExpandedId}
          selectedStage={selectedStage}
          storySave={storySave}
          muted={muted}
          isFullscreen={isFullscreen}
          username={username || 'BronzeSaint'}
          onDifficultyChange={setAiDifficulty}
          onStageChange={setSelectedStage}
          onQuickFight={handleQuickFight}
          onOpenStoryMode={() => {
            setMode('1p_ai');
            setScreen('story_select');
          }}
          onOpenVersusMode={(subMode) => {
            setMode(subMode);
            setScreen('char_select');
          }}
          onOpenOnlineMode={() => {
            if (!username) {
              setUsernameModalOpen(true);
            }
            mpRef.current?.setInitialSelections(
              { fighterId: p1Id, clothId: p1Cloth, expandedId: p1ExpandedId, ready: false },
              { fighterId: p2Id, clothId: p2Cloth, expandedId: p2ExpandedId, ready: false },
              { stage: selectedStage, difficulty: aiDifficulty }
            );
            setScreen('online_lobby');
          }}
          onOpenPracticeMode={() => {
            setMode('practice');
            setScreen('char_select');
          }}
          onOpenGallery={() => setScreen('gallery')}
          onOpenSettings={() => setSettingsOpen(true)}
          onChangeUsername={() => setUsernameModalOpen(true)}
          onOpenMogo={() => setMogoOpen(true)}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
        />
      ) : screen === 'online_lobby' ? (
        <OnlineLobbyScreen
          session={onlineSession}
          onHostPrivate={(pin, settings) => {
            mpRef.current?.setInitialSelections(
              { fighterId: p1Id, clothId: p1Cloth, expandedId: p1ExpandedId, ready: false },
              { fighterId: p2Id, clothId: p2Cloth, expandedId: p2ExpandedId, ready: false },
              settings
            );
            mpRef.current?.hostPrivateGame(pin, settings);
          }}
          onJoinPrivate={(pin) => {
            mpRef.current?.setInitialSelections(
              { fighterId: p1Id, clothId: p1Cloth, expandedId: p1ExpandedId, ready: false },
              { fighterId: p2Id, clothId: p2Cloth, expandedId: p2ExpandedId, ready: false }
            );
            mpRef.current?.joinPrivateGame(pin);
          }}
          onHostPublic={(settings) => {
            mpRef.current?.setInitialSelections(
              { fighterId: p1Id, clothId: p1Cloth, expandedId: p1ExpandedId, ready: false },
              { fighterId: p2Id, clothId: p2Cloth, expandedId: p2ExpandedId, ready: false },
              settings
            );
            mpRef.current?.hostPublicGame(settings);
          }}
          onJoinPublic={() => {
            mpRef.current?.setInitialSelections(
              { fighterId: p1Id, clothId: p1Cloth, expandedId: p1ExpandedId, ready: false },
              { fighterId: p2Id, clothId: p2Cloth, expandedId: p2ExpandedId, ready: false }
            );
            mpRef.current?.joinPublicGame();
          }}
          onUpdateHostSettings={(settings) => {
            setSelectedStage(settings.stage);
            mpRef.current?.updateHostSettings(settings);
          }}
          onKickChallenger={() => mpRef.current?.kickChallenger()}
          onProceedToCharSelect={() => mpRef.current?.hostProceedToCharSelect()}
          onCancelSession={() => mpRef.current?.disconnect()}
          onOpenSettings={() => setSettingsOpen(true)}
          onChangeUsername={() => setUsernameModalOpen(true)}
          onBackToMenu={() => {
            mpRef.current?.disconnect();
            setMode('1p_ai');
            setScreen('title');
          }}
        />
      ) : screen === 'char_select' ? (
        <CharacterSelectScreen
          mode={mode}
          aiDifficulty={aiDifficulty}
          p1Id={p1Id}
          p2Id={p2Id}
          p1Cloth={p1Cloth}
          p2Cloth={p2Cloth}
          p1ExpandedId={p1ExpandedId}
          p2ExpandedId={p2ExpandedId}
          selectedStage={selectedStage}
          storySave={storySave}
          bgmEnabled={bgmEnabled}
          muted={muted}
          onToggleBgm={handleToggleBgm}
          onlineSync={
            isOnlineMatch && onlineSession.role
              ? {
                  role: onlineSession.role,
                  p1Username: onlineP1Username,
                  p2Username: onlineP2Username,
                  p1Ready: onlineSession.p1Selection.ready,
                  p2Ready: onlineSession.p2Selection.ready,
                  p1CursorKey: onlineSession.p1Selection.cursorKey,
                  p2CursorKey: onlineSession.p2Selection.cursorKey,
                  pingMs: onlineSession.pingMs,
                  reconnecting: onlineSession.reconnecting,
                  roomLabel: onlineSession.isPublic
                    ? `PUBLIC ARENA #${onlineSession.publicSlot ?? 0}`
                    : `PIN ${onlineSession.roomPin}`,
                  onCursorHover: handleOnlineCursorHover,
                  onToggleReady: handleOnlineToggleReady,
                }
              : undefined
          }
          onModeChange={setMode}
          onDifficultyChange={setAiDifficulty}
          onSelectP1={handleSelectP1}
          onSelectP2={handleSelectP2}
          onSelectP1Cloth={handleSelectP1Cloth}
          onSelectP2Cloth={handleSelectP2Cloth}
          onSelectStage={handleSelectStage}
          onStartMatch={
            isOnlineMatch
              ? () => {
                  if (onlineSession.role === 'host') {
                    mpRef.current?.hostBroadcastStartMatch();
                  }
                }
              : startMatch
          }
          onBackToMenu={() => {
            if (isOnlineMatch) {
              mpRef.current?.sendPostMatchLeave();
              setMode('1p_ai');
              setScreen('online_lobby');
            } else {
              setScreen('title');
            }
          }}
        />
      ) : screen === 'story_select' ? (
        <StoryCampaignView
          p1Id={p1Id}
          p1Cloth={p1Cloth}
          p1ExpandedId={p1ExpandedId}
          aiDifficulty={aiDifficulty}
          storySave={storySave}
          onDifficultyChange={setAiDifficulty}
          onSelectP1={handleSelectP1}
          onSelectP1Cloth={setP1Cloth}
          onStartStoryBattle={handleStartStoryBattle}
          onBackToMenu={() => setScreen('title')}
        />
      ) : screen === 'gallery' ? (
        <RosterGalleryScreen
          storySave={storySave}
          onBackToMenu={() => setScreen('title')}
        />
      ) : (
        <>
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="w-full h-full block"
          />

          {snapshot && !versusSplash && (
            <FightHUD
              snapshot={snapshot}
              isLocal2P={mode === 'local_2p'}
              isFullscreen={isFullscreen}
              bgmEnabled={bgmEnabled}
              muted={muted}
              showPauseControl={
                snapshot.phase !== 'match_over' &&
                !moveListOpen &&
                (isOnlineMatch || !paused)
              }
              onlineMeta={
                isOnlineMatch && onlineSession.role
                  ? {
                      p1Username: onlineP1Username,
                      p2Username: onlineP2Username,
                      pingMs: onlineSession.pingMs,
                      reconnecting: onlineSession.reconnecting,
                      localRole: onlineSession.role,
                    }
                  : undefined
              }
              onPauseClick={() => {
                setMoveListOpen(false);
                if (isOnlineMatch) {
                  setOnlineCommandCardOpen((open) => !open);
                } else {
                  setPaused(true);
                }
              }}
              onOpenMoveList={(targetIdx) => {
                setPaused(false);
                setOnlineCommandCardOpen(false);
                setMoveListTarget(targetIdx ?? 0);
                setMoveListOpen(true);
              }}
              onToggleFullscreen={handleToggleFullscreen}
              onToggleBgm={handleToggleBgm}
              onTriggerAwakening={!isOnlineMatch ? handleTriggerP1Awakening : undefined}
              onSetPracticeDummyMode={handleSetPracticeDummyMode}
            />
          )}

          {snapshot?.phase !== 'match_over' &&
            !versusSplash &&
            !moveListOpen &&
            (isOnlineMatch || !paused) && (
              <TouchControls
                onTouchChange={handleTouchChange}
                gamepadActive={gamepadActive}
                touchMode={touchMode}
                awakeningReady={Boolean(!isOnlineMatch && snapshot?.p1.awakeningReady)}
              />
            )}

          {versusSplash && (
            <VersusSplashScreen
              p1={versusSplash.p1}
              p2={versusSplash.p2}
              stageId={versusSplash.stageId}
              matchLabel={versusSplash.matchLabel}
              subLabel={versusSplash.subLabel}
              onComplete={() => setVersusSplash(null)}
            />
          )}

          {moveListOpen &&
            snapshot &&
            snapshot.phase !== 'match_over' &&
            engineRef.current && (
              <MoveListDrawer
                p1={{
                  playerIndex: 0,
                  slotLabel: 'P1',
                  config: engineRef.current.fighters[0].config,
                  clothId: snapshot.p1.clothId,
                  expandedId: snapshot.p1.expandedId,
                  clothLabel: snapshot.p1.clothLabel,
                  cosmoColor: snapshot.p1.cosmoColor,
                }}
                p2={{
                  playerIndex: 1,
                  slotLabel:
                    snapshot.mode === 'practice'
                      ? 'Dummy'
                      : isOnlineMatch || mode === 'local_2p'
                      ? 'P2'
                      : 'CPU',
                  config: engineRef.current.fighters[1].config,
                  clothId: snapshot.p2.clothId,
                  expandedId: snapshot.p2.expandedId,
                  clothLabel: snapshot.p2.clothLabel,
                  cosmoColor: snapshot.p2.cosmoColor,
                }}
                initialPlayerIndex={moveListTarget}
                isLocal2P={mode === 'local_2p'}
                isOnlineMatch={isOnlineMatch}
                onClose={() => setMoveListOpen(false)}
              />
            )}

          {isOnlineMatch &&
            onlineCommandCardOpen &&
            !moveListOpen &&
            snapshot?.phase !== 'match_over' && (
              <OnlineCommandListCard
                muted={muted}
                localFighterConfig={
                  onlineSession.role === 'client'
                    ? engineRef.current?.fighters[1].config
                    : engineRef.current?.fighters[0].config
                }
                onToggleMute={handleToggleMute}
                onClose={() => setOnlineCommandCardOpen(false)}
                onForfeit={() => {
                  setOnlineCommandCardOpen(false);
                  handleQuitToTitle();
                }}
              />
            )}

          {!isOnlineMatch && paused && !moveListOpen && (
            <PauseModal
              muted={muted}
              isFullscreen={isFullscreen}
              p1Config={engineRef.current?.fighters[0].config}
              p2Config={engineRef.current?.fighters[1].config}
              onToggleMute={handleToggleMute}
              onToggleFullscreen={handleToggleFullscreen}
              onResume={() => setPaused(false)}
              onRestart={handleRestartMatch}
              onQuitToTitle={handleQuitToTitle}
              onOpenMoveList={(targetIdx) => {
                setPaused(false);
                setMoveListTarget(targetIdx ?? 0);
                setMoveListOpen(true);
              }}
              onOpenMogo={() => setMogoOpen(true)}
            />
          )}

          {snapshot?.phase === 'match_over' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
              <div className="w-full max-w-md rounded-xl bg-slate-900 border border-amber-400/60 p-6 text-center shadow-2xl">
                <p className="text-xs font-semibold tracking-[0.22em] text-amber-300">
                  {activeStoryBattle
                    ? `STORY MODE · ${activeStoryBattle.battle.label.toUpperCase()}`
                    : isOnlineMatch
                    ? `ONLINE MATCH · BEST OF ${(snapshot.roundsToWin ?? 2) === 3 ? 5 : 3}`
                    : 'MATCH COMPLETE · BEST OF 3'}
                </p>
                <h2 className="mt-2 font-sanctuary text-3xl sm:text-4xl font-black text-white">
                  {matchWinner ? `${matchWinner.name} Wins` : 'Double Knock Out'}
                </h2>
                {onlineWinnerUsername && (
                  <p className="mt-1 text-sm font-bold text-sky-300">
                    Victor: {onlineWinnerUsername}
                  </p>
                )}
                <p className="mt-1 text-sm text-slate-300 tabular-nums">
                  {isOnlineMatch
                    ? `${onlineP1Username} ${snapshot.p1.roundsWon} — ${snapshot.p2.roundsWon} ${onlineP2Username}`
                    : `Score: ${snapshot.p1.roundsWon} — ${snapshot.p2.roundsWon}`}
                </p>

                {activeStoryBattle &&
                  snapshot.winnerIndex === 0 &&
                  newlyUnlockedIds.length > 0 && (
                    <div className="mt-4 rounded-lg bg-amber-400/10 border border-amber-400/40 px-3 py-2 text-xs text-amber-200">
                      <span className="font-bold uppercase tracking-wider text-amber-300">
                        Unlocked:{' '}
                      </span>
                      {newlyUnlockedIds.map(getUnlockDisplayName).join(', ')}
                    </div>
                  )}

                {isOnlineMatch ? (
                  <div className="mt-6 flex flex-col gap-2.5">
                    {onlineSession.remoteRematchReady && !onlineSession.localRematchReady && (
                      <p className="text-xs font-bold text-emerald-300 animate-pulse">
                        {onlineSession.remoteUsername || 'Opponent'} wants a Rematch!
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => mpRef.current?.sendPostMatchRematchToggle()}
                        className={`px-5 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 transition ${
                          onlineSession.localRematchReady
                            ? 'bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/30'
                            : onlineSession.remoteRematchReady
                            ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        }`}
                      >
                        {onlineSession.localRematchReady
                          ? 'Rematch Ready · Waiting...'
                          : onlineSession.remoteRematchReady
                          ? 'Accept Rematch'
                          : 'Rematch'}
                      </button>
                      <button
                        type="button"
                        onClick={() => mpRef.current?.sendPostMatchCharSelect()}
                        className="px-4 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold whitespace-nowrap shrink-0"
                      >
                        Character Select
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          mpRef.current?.sendPostMatchLeave();
                          setMode('1p_ai');
                          setScreen('title');
                        }}
                        className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-slate-200 hover:text-rose-100 text-sm font-semibold whitespace-nowrap shrink-0"
                      >
                        Leave Lobby
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleQuitToTitle}
                      className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      Title Screen
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartMatch}
                      className="px-5 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold whitespace-nowrap shrink-0"
                    >
                      Rematch
                    </button>
                    {activeStoryBattle &&
                      snapshot.winnerIndex === 0 &&
                      nextStoryEntry && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStartStoryBattle(
                              nextStoryEntry.arc.id,
                              nextStoryEntry.battle,
                              nextStoryEntry.arc.stageBackground
                            )
                          }
                          className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold whitespace-nowrap shrink-0"
                        >
                          Next: {nextStoryEntry.battle.label}
                        </button>
                      )}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {settingsOpen && (
        <SettingsModal
          muted={muted}
          bgmEnabled={bgmEnabled}
          isFullscreen={isFullscreen}
          touchMode={touchMode}
          aiDifficulty={aiDifficulty}
          username={username || 'BronzeSaint'}
          turnConfig={turnConfig}
          onToggleMute={handleToggleMute}
          onToggleBgm={handleToggleBgm}
          onToggleFullscreen={handleToggleFullscreen}
          onTouchModeChange={setTouchMode}
          onDifficultyChange={setAiDifficulty}
          onChangeUsername={() => setUsernameModalOpen(true)}
          onSaveTurnConfig={handleSaveTurnConfig}
          onResetProgress={handleResetProgress}
          onOpenMogo={() => setMogoOpen(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {usernameModalOpen && (
        <UsernameModal
          initialUsername={username}
          required={!username}
          onSave={handleSaveUsername}
          onClose={!username ? undefined : () => setUsernameModalOpen(false)}
        />
      )}

      {mogoOpen && (
        <MogoModal
          storySave={storySave}
          onSaveAndClose={handleSaveMogo}
          onClose={() => setMogoOpen(false)}
        />
      )}
    </div>
  );
}
