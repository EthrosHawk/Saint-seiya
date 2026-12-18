import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Dices,
  Globe,
  KeyRound,
  Loader2,
  Radio,
  Settings,
  Shield,
  Swords,
  UserCheck,
  UserX,
  Wifi,
} from 'lucide-react';
import {
  formatPrivateRoomId,
  OnlineMatchSettings,
  OnlineSessionSnapshot,
  PUBLIC_SLOT_COUNT,
} from '../game/multiplayer';
import { generateFourDigitPin } from '../game/netProfile';
import { soundEngine } from '../game/sound';
import { STAGE_BACKGROUND_LABELS } from '../game/storyData';
import { AIDifficulty, StageBackgroundId } from '../game/types';

interface OnlineLobbyScreenProps {
  session: OnlineSessionSnapshot;
  onHostPrivate: (pin: string, settings: OnlineMatchSettings) => void;
  onJoinPrivate: (pin: string) => void;
  onHostPublic: (settings: OnlineMatchSettings) => void;
  onJoinPublic: () => void;
  onUpdateHostSettings: (settings: OnlineMatchSettings) => void;
  onKickChallenger: () => void;
  onProceedToCharSelect: () => void;
  onCancelSession: () => void;
  onOpenSettings: () => void;
  onChangeUsername: () => void;
  onBackToMenu: () => void;
}

type LobbyTab = 'host_private' | 'join_private' | 'public';

const ALL_STAGES = Object.keys(STAGE_BACKGROUND_LABELS) as StageBackgroundId[];

export const OnlineLobbyScreen: React.FC<OnlineLobbyScreenProps> = ({
  session,
  onHostPrivate,
  onJoinPrivate,
  onHostPublic,
  onJoinPublic,
  onUpdateHostSettings,
  onKickChallenger,
  onProceedToCharSelect,
  onCancelSession,
  onOpenSettings,
  onChangeUsername,
  onBackToMenu,
}) => {
  const [tab, setTab] = useState<LobbyTab>('host_private');
  const [hostPin, setHostPin] = useState<string>(() => generateFourDigitPin());
  const [joinPin, setJoinPin] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [draftSettings, setDraftSettings] = useState<OnlineMatchSettings>(
    session.settings
  );

  const activeSettings =
    session.role === 'host' || session.connected ? session.settings : draftSettings;

  const updateSetting = <K extends keyof OnlineMatchSettings>(
    key: K,
    val: OnlineMatchSettings[K]
  ) => {
    soundEngine.playMenuMove();
    const next = { ...activeSettings, [key]: val };
    setDraftSettings(next);
    if (session.role === 'host') {
      onUpdateHostSettings(next);
    }
  };

  const handleCopyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in some embedded frames
    }
  };

  const isBusy =
    session.phase === 'connecting' ||
    session.phase === 'waiting_private' ||
    session.phase === 'waiting_public' ||
    session.phase === 'scanning_public' ||
    session.phase === 'connected_lobby';

  const pingColor =
    session.pingMs === null
      ? 'text-slate-400 border-slate-700'
      : session.pingMs < 60
      ? 'text-emerald-300 border-emerald-400/50 bg-emerald-500/10'
      : session.pingMs < 120
      ? 'text-amber-300 border-amber-400/50 bg-amber-500/10'
      : 'text-rose-300 border-rose-400/50 bg-rose-500/10';

  return (
    <div className="relative w-full h-full flex flex-col bg-gradient-to-b from-[#040714] via-[#0a132c] to-[#140e12] text-slate-100 p-3 sm:p-5 overflow-y-auto">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-amber-500/30 shrink-0 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuMove();
              onCancelSession();
              onBackToMenu();
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            <span>Main Menu</span>
          </button>
          <div>
            <p className="text-[10px] font-bold tracking-[0.24em] uppercase text-sky-300 flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5" />
              <span>PeerJS P2P · Wi-Fi / Hotspot / Online</span>
            </p>
            <h1 className="font-sanctuary text-xl sm:text-2xl font-black text-white leading-tight">
              Sanctuary Online Arena
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onChangeUsername}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-amber-400/40 text-xs font-semibold text-amber-200 flex items-center gap-1.5"
          >
            <Shield className="w-3.5 h-3.5 text-amber-300" />
            <span>{session.localUsername}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            title="Network & TURN Relay Settings"
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden sm:inline">TURN / Net</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col gap-4 my-4 max-w-5xl w-full mx-auto">
        {/* Mode Switcher Tabs (disabled while actively connected in a room) */}
        <div className="grid grid-cols-3 gap-2 p-1.5 rounded-xl bg-slate-950/85 border border-slate-800">
          {[
            {
              id: 'host_private' as LobbyTab,
              label: 'Host Private (PIN)',
              icon: <KeyRound className="w-4 h-4" />,
            },
            {
              id: 'join_private' as LobbyTab,
              label: 'Join Private (PIN)',
              icon: <Radio className="w-4 h-4" />,
            },
            {
              id: 'public' as LobbyTab,
              label: 'Public Match',
              icon: <Globe className="w-4 h-4" />,
            },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={isBusy && !active}
                onClick={() => {
                  soundEngine.playMenuMove();
                  setTab(t.id);
                }}
                className={`min-h-[44px] px-2.5 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 shadow'
                    : isBusy
                    ? 'opacity-40 text-slate-500 cursor-not-allowed'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Error / Troubleshooting Banner */}
        {session.errorMessage && (
          <div className="rounded-xl bg-rose-950/60 border border-rose-500/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-100 leading-relaxed">
                <p className="font-bold text-rose-300 uppercase tracking-wider text-[11px]">
                  Connection Notice
                </p>
                <p className="mt-0.5">{session.errorMessage}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {session.noPublicHostsFound && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuConfirm();
                    onHostPublic(draftSettings);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap"
                >
                  Host Public Match Instead
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 whitespace-nowrap"
              >
                TURN Settings
              </button>
            </div>
          </div>
        )}

        {/* CONNECTED PRIVATE LOBBY VIEW (Both Host & Client once joined) */}
        {session.phase === 'connected_lobby' ? (
          <div className="rounded-2xl bg-slate-950/90 border border-amber-400/50 p-5 shadow-2xl flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-emerald-300">
                  Connected · Room PIN {session.roomPin}
                </p>
                <h2 className="font-sanctuary text-2xl font-black text-white">
                  Sanctuary Duel Lobby
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold tabular-nums ${pingColor}`}
                >
                  {session.pingMs !== null ? `${session.pingMs} ms` : 'Ping...'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuMove();
                    onCancelSession();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  Leave Room
                </button>
              </div>
            </div>

            {/* P1 (Host) vs P2 (Challenger) Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-sky-950/35 border border-sky-400/50 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-sky-500/20 border border-sky-400/60 flex items-center justify-center text-sky-300 font-black shrink-0">
                    P1
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                      Room Host (Authoritative)
                    </p>
                    <p className="font-sanctuary text-lg font-black text-white truncate">
                      {session.role === 'host'
                        ? session.localUsername
                        : session.remoteUsername}
                    </p>
                  </div>
                </div>
                <span className="px-2 py-1 rounded bg-sky-400/20 border border-sky-400/40 text-[10px] font-bold text-sky-200 uppercase">
                  HOST
                </span>
              </div>

              <div className="rounded-xl bg-emerald-950/35 border border-emerald-400/50 p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/60 flex items-center justify-center text-emerald-300 font-black shrink-0">
                    P2
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-300 flex items-center gap-1">
                      <UserCheck className="w-3 h-3" />
                      <span>Challenger Connected</span>
                    </p>
                    <p className="font-sanctuary text-lg font-black text-white truncate">
                      {session.role === 'host'
                        ? session.remoteUsername
                        : session.localUsername}
                    </p>
                  </div>
                </div>
                {session.role === 'host' && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuMove();
                      onKickChallenger();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span>Kick Player</span>
                  </button>
                )}
              </div>
            </div>

            {/* Match Rules Summary (Editable by Host, Synced Live to Client) */}
            <MatchSettingsPanel
              settings={activeSettings}
              editable={session.role === 'host'}
              onChange={updateSetting}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
              {session.role === 'host' ? (
                <>
                  <p className="text-xs text-slate-400">
                    Both players will select their Saints and Cloth variants on the next screen.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuConfirm();
                      onProceedToCharSelect();
                    }}
                    className="min-h-[46px] px-7 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-sanctuary font-black text-sm tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.45)] flex items-center gap-2"
                  >
                    <Swords className="w-4 h-4" />
                    <span>PROCEED TO CHARACTER SELECT</span>
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-center gap-2 py-2 text-sm font-semibold text-amber-200">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Waiting for {session.remoteUsername} to open Character Select...</span>
                </div>
              )}
            </div>
          </div>
        ) : tab === 'host_private' ? (
          /* ==================== HOST PRIVATE TAB ==================== */
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-4">
            <div className="rounded-2xl bg-slate-950/85 border border-amber-400/40 p-5 flex flex-col gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-amber-300">
                  Private Wi-Fi / Online Room
                </p>
                <h2 className="font-sanctuary text-xl font-black text-white">
                  Host Private Game (4-Digit PIN)
                </h2>
              </div>

              {session.phase === 'waiting_private' || session.phase === 'connecting' ? (
                <div className="rounded-xl bg-slate-900/90 border border-amber-400/50 p-5 text-center flex flex-col items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.24em] text-sky-300">
                    {session.phase === 'connecting'
                      ? 'Registering Sanctuary Room...'
                      : 'Share This 4-Digit PIN'}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-5xl sm:text-6xl font-black tracking-[0.22em] text-amber-300 drop-shadow-[0_0_20px_rgba(251,191,36,0.45)]">
                      {session.roomPin}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    Peer ID: {formatPrivateRoomId(session.roomPin)}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => handleCopyPin(session.roomPin)}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-xs font-bold text-amber-200 flex items-center gap-1.5"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-400" />
                          <span>PIN Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copy PIN</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuMove();
                        onCancelSession();
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-xs font-bold text-rose-200"
                    >
                      Cancel Room
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-sky-200 mt-1">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Waiting for challenger to connect...</span>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="host-pin-input"
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block mb-1.5"
                    >
                      Choose or Randomize 4-Digit Room PIN
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="host-pin-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={hostPin}
                        onChange={(e) =>
                          setHostPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                        }
                        className="w-36 min-h-[48px] px-3 rounded-xl bg-slate-900 border border-amber-400/50 focus:border-amber-300 focus:outline-none text-center font-mono text-2xl font-black tracking-[0.25em] text-amber-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuMove();
                          setHostPin(generateFourDigitPin());
                        }}
                        className="min-h-[48px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-200 flex items-center gap-1.5"
                      >
                        <Dices className="w-4 h-4" />
                        <span>Random</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyPin(hostPin.padStart(4, '0'))}
                        className="min-h-[48px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                      >
                        {copied ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                        <span className="hidden sm:inline">
                          {copied ? 'Copied' : 'Copy'}
                        </span>
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] font-mono text-slate-400">
                      Room ID: {formatPrivateRoomId(hostPin || '0000')}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={hostPin.length !== 4}
                    onClick={() => {
                      soundEngine.playMenuConfirm();
                      onHostPrivate(hostPin, draftSettings);
                    }}
                    className="min-h-[50px] w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-45 text-slate-950 font-sanctuary font-black text-base tracking-wider shadow-[0_0_24px_rgba(245,158,11,0.4)] flex items-center justify-center gap-2"
                  >
                    <Wifi className="w-5 h-5" />
                    <span>OPEN PRIVATE SANCTUARY ROOM</span>
                  </button>
                </>
              )}
            </div>

            <MatchSettingsPanel
              settings={activeSettings}
              editable={true}
              onChange={updateSetting}
            />
          </div>
        ) : tab === 'join_private' ? (
          /* ==================== JOIN PRIVATE TAB ==================== */
          <div className="max-w-lg w-full mx-auto rounded-2xl bg-slate-950/85 border border-sky-400/45 p-6 flex flex-col gap-4 shadow-2xl">
            <div className="text-center">
              <p className="text-[10px] font-bold tracking-[0.24em] uppercase text-sky-300">
                Direct P2P Connection
              </p>
              <h2 className="font-sanctuary text-2xl font-black text-white mt-0.5">
                Join Private Game
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter the Host&apos;s 4-digit Room PIN to connect over Wi-Fi, Hotspot, or 5G.
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 my-1">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={joinPin}
                onChange={(e) =>
                  setJoinPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                placeholder="0000"
                className="w-56 min-h-[64px] px-4 rounded-xl bg-slate-900 border-2 border-sky-400/60 focus:border-amber-400 focus:outline-none text-center font-mono text-4xl font-black tracking-[0.3em] text-white placeholder:text-slate-600"
              />
              {joinPin.length === 4 && (
                <p className="text-[11px] font-mono text-sky-300">
                  Target: {formatPrivateRoomId(joinPin)}
                </p>
              )}
            </div>

            {session.phase === 'connecting' ? (
              <div className="flex flex-col items-center gap-3 py-2">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                  <Loader2 className="w-5 h-5 animate-spin text-amber-300" />
                  <span>Connecting to PIN {session.roomPin} (10s timeout)...</span>
                </div>
                <button
                  type="button"
                  onClick={onCancelSession}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={joinPin.length !== 4}
                onClick={() => {
                  soundEngine.playMenuConfirm();
                  onJoinPrivate(joinPin);
                }}
                className="min-h-[50px] w-full rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 hover:from-sky-300 hover:to-cyan-200 disabled:opacity-45 text-slate-950 font-sanctuary font-black text-base tracking-wider shadow-[0_0_22px_rgba(56,189,248,0.4)] flex items-center justify-center gap-2"
              >
                <Radio className="w-5 h-5" />
                <span>CONNECT TO ROOM</span>
              </button>
            )}
          </div>
        ) : (
          /* ==================== PUBLIC MATCH TAB ==================== */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Host Public Card */}
            <div className="rounded-2xl bg-slate-950/85 border border-amber-400/45 p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-amber-300">
                  Open Sanctuary Queue (Slots 0–9)
                </p>
                <h2 className="font-sanctuary text-xl font-black text-white mt-0.5">
                  Host Public Game
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Claims the first open public Sanctuary arena (`sscc-public-0`–`9`) and immediately launches Character Select when any challenger joins.
                </p>
              </div>

              {session.phase === 'waiting_public' ? (
                <div className="rounded-xl bg-amber-400/10 border border-amber-400/50 p-4 text-center flex flex-col items-center gap-2.5">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-300" />
                  <p className="font-sanctuary text-base font-black text-amber-200">
                    Waiting for challenger...
                  </p>
                  <p className="text-[11px] font-mono text-slate-300">
                    Public Arena Slot #{session.publicSlot} Active
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuMove();
                      onCancelSession();
                    }}
                    className="mt-1 px-4 py-2 rounded-lg bg-rose-950/75 hover:bg-rose-900 border border-rose-500/50 text-xs font-bold text-rose-200"
                  >
                    Cancel Public Lobby
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={session.phase === 'scanning_public' || session.phase === 'connecting'}
                  onClick={() => {
                    soundEngine.playMenuConfirm();
                    onHostPublic(draftSettings);
                  }}
                  className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 disabled:opacity-45 text-slate-950 font-sanctuary font-black text-sm tracking-wider flex items-center justify-center gap-2"
                >
                  <Globe className="w-4 h-4" />
                  <span>HOST PUBLIC MATCH</span>
                </button>
              )}
            </div>

            {/* Join Public Card */}
            <div className="rounded-2xl bg-slate-950/85 border border-emerald-400/45 p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-emerald-300">
                  Instant Matchmaking
                </p>
                <h2 className="font-sanctuary text-xl font-black text-white mt-0.5">
                  Join Public Game
                </h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Automatically scans `sscc-public-0` through `sscc-public-9` to find an open host waiting for a match and joins immediately.
                </p>
              </div>

              {session.phase === 'scanning_public' ? (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/50 p-4 text-center flex flex-col items-center gap-2.5">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-300" />
                  <p className="font-sanctuary text-base font-black text-emerald-200">
                    Scanning Sanctuary Arenas...
                  </p>
                  <p className="text-xs font-mono text-slate-300 tabular-nums">
                    Checking Slot {(session.scanningSlot ?? 0) + 1} / {PUBLIC_SLOT_COUNT}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMenuMove();
                      onCancelSession();
                    }}
                    className="mt-1 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                  >
                    Cancel Scan
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={session.phase === 'waiting_public' || session.phase === 'connecting'}
                    onClick={() => {
                      soundEngine.playMenuConfirm();
                      onJoinPublic();
                    }}
                    className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 disabled:opacity-45 text-slate-950 font-sanctuary font-black text-sm tracking-wider flex items-center justify-center gap-2"
                  >
                    <Swords className="w-4 h-4" />
                    <span>AUTO-JOIN PUBLIC MATCH</span>
                  </button>
                  {session.noPublicHostsFound && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuConfirm();
                        onHostPublic(draftSettings);
                      }}
                      className="min-h-[42px] w-full rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/60 text-amber-200 text-xs font-bold"
                    >
                      Host Public Match Instead
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

const MatchSettingsPanel: React.FC<{
  settings: OnlineMatchSettings;
  editable: boolean;
  onChange: <K extends keyof OnlineMatchSettings>(
    key: K,
    val: OnlineMatchSettings[K]
  ) => void;
}> = ({ settings, editable, onChange }) => {
  return (
    <div className="rounded-2xl bg-slate-950/85 border border-slate-800 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-amber-300">
          Match Ruleset
        </p>
        {!editable && (
          <span className="text-[10px] font-semibold text-slate-400">
            Controlled by Host
          </span>
        )}
      </div>

      {/* Match Format */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-300">Match Format</span>
        <div className="flex items-center p-1 bg-slate-900 rounded-lg border border-slate-800">
          {([2, 3] as const).map((r) => (
            <button
              key={r}
              type="button"
              disabled={!editable}
              onClick={() => onChange('roundsToWin', r)}
              className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                settings.roundsToWin === r
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white disabled:opacity-60'
              }`}
            >
              {r === 2 ? 'Best of 3' : 'Best of 5'}
            </button>
          ))}
        </div>
      </div>

      {/* Round Timer */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-300">Round Timer</span>
        <div className="flex items-center p-1 bg-slate-900 rounded-lg border border-slate-800">
          {([60, 99, 0] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              disabled={!editable}
              onClick={() => onChange('timerSeconds', sec)}
              className={`px-2.5 py-1 rounded text-xs font-bold transition-colors ${
                settings.timerSeconds === sec
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white disabled:opacity-60'
              }`}
            >
              {sec === 0 ? '∞' : `${sec}s`}
            </button>
          ))}
        </div>
      </div>

      {/* Stage */}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-slate-300">Sanctuary Stage</span>
        <select
          disabled={!editable}
          value={settings.stage}
          onChange={(e) => onChange('stage', e.target.value as StageBackgroundId)}
          className="min-h-[38px] px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-amber-200 focus:outline-none focus:border-amber-400 disabled:opacity-70"
        >
          {ALL_STAGES.map((st) => (
            <option key={st} value={st}>
              {STAGE_BACKGROUND_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {/* Ruleset / Difficulty Tier */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-300">Cosmo Ruleset</span>
        <div className="flex items-center p-1 bg-slate-900 rounded-lg border border-slate-800">
          {(['easy', 'normal', 'hard'] as AIDifficulty[]).map((d) => (
            <button
              key={d}
              type="button"
              disabled={!editable}
              onClick={() => onChange('difficulty', d)}
              className={`px-2.5 py-1 rounded text-xs font-bold capitalize transition-colors ${
                settings.difficulty === d
                  ? 'bg-purple-400 text-slate-950'
                  : 'text-slate-300 hover:text-white disabled:opacity-60'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
