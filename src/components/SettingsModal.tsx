import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Gamepad2,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  User,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { TurnRelayConfig } from '../game/netProfile';
import {
  AIDifficulty,
  TouchControlMode,
} from '../game/types';

interface SettingsModalProps {
  muted: boolean;
  bgmEnabled: boolean;
  isFullscreen: boolean;
  touchMode: TouchControlMode;
  aiDifficulty: AIDifficulty;
  username: string;
  turnConfig: TurnRelayConfig;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onToggleFullscreen: () => void;
  onTouchModeChange: (mode: TouchControlMode) => void;
  onDifficultyChange: (diff: AIDifficulty) => void;
  onChangeUsername: () => void;
  onSaveTurnConfig: (cfg: TurnRelayConfig) => void;
  onResetProgress: () => void;
  onOpenMogo: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  muted,
  bgmEnabled,
  isFullscreen,
  touchMode,
  aiDifficulty,
  username,
  turnConfig,
  onToggleMute,
  onToggleBgm,
  onToggleFullscreen,
  onTouchModeChange,
  onDifficultyChange,
  onChangeUsername,
  onSaveTurnConfig,
  onResetProgress,
  onOpenMogo,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [turnOpen, setTurnOpen] = useState(false);
  const [turnDraft, setTurnDraft] = useState<TurnRelayConfig>(turnConfig);
  const [turnSavedNotice, setTurnSavedNotice] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl bg-slate-900 border border-amber-400/50 p-5 sm:p-6 shadow-2xl flex flex-col gap-4 max-h-full overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-sanctuary text-xl font-bold text-amber-200">
              Settings
            </h2>
            <p className="text-xs text-slate-400">
              Sanctuary Arena Configuration
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3.5 text-sm">
          {/* Player Username */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div className="min-w-0">
              <p className="font-semibold text-slate-100 flex items-center gap-1.5">
                <User className="w-4 h-4 text-amber-300" />
                <span>Player Profile</span>
              </p>
              <p className="text-xs text-amber-200 font-semibold truncate">
                {username || 'Not Set'}
              </p>
            </div>
            <button
              type="button"
              onClick={onChangeUsername}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/40 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0"
            >
              Change Username
            </button>
          </div>

          {/* Audio */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-100">Sound Effects</p>
              <p className="text-xs text-slate-400">
                Synthesized impact hits, bells, and Cosmo bursts
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-amber-300" />
                  <span>Audio On</span>
                </>
              )}
            </button>
          </div>

          {/* Synth Soundtrack (BGM) */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-100">Synth Soundtrack (BGM)</p>
              <p className="text-xs text-slate-400">
                Per-saga arcade synth themes across menus and arenas
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleBgm}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Music
                className={`w-4 h-4 ${
                  bgmEnabled && !muted ? 'text-amber-300' : 'text-slate-500'
                }`}
              />
              <span>
                {muted
                  ? bgmEnabled
                    ? 'On (Muted)'
                    : 'BGM Off'
                  : bgmEnabled
                  ? 'BGM On'
                  : 'BGM Off'}
              </span>
            </button>
          </div>

          {/* Touch Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-100 flex items-center gap-1.5">
                <Gamepad2 className="w-4 h-4 text-sky-300" />
                <span>On-Screen Touch Controls</span>
              </p>
              <p className="text-xs text-slate-400">
                Virtual 8-way arcade stick and 4 attack buttons
              </p>
            </div>
            <div className="flex items-center p-1 bg-slate-900 rounded-lg border border-slate-800 shrink-0">
              {(['auto', 'always', 'off'] as TouchControlMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onTouchModeChange(m)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                    touchMode === m
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* AI Difficulty */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-100">Default AI Difficulty</p>
              <p className="text-xs text-slate-400">
                Controls CPU reaction speed, blocking, and combo cancels
              </p>
            </div>
            <div className="flex items-center p-1 bg-slate-900 rounded-lg border border-slate-800 shrink-0">
              {(['easy', 'normal', 'hard'] as AIDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDifficultyChange(d)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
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
          </div>

          {/* Display */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-100">Fullscreen Mode</p>
              <p className="text-xs text-slate-400">
                Expand Sanctuary Arena to fill the display
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-4 h-4 text-amber-300" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4 text-amber-300" />
                  <span>Fullscreen</span>
                </>
              )}
            </button>
          </div>

          {/* Collapsible Advanced Network (TURN Relay) */}
          <div className="rounded-lg bg-slate-950/75 border border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setTurnOpen((o) => !o)}
              className="w-full flex items-center justify-between gap-2 p-3 text-left hover:bg-slate-900/60 transition-colors"
            >
              <div>
                <p className="font-semibold text-slate-100 flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-cyan-300" />
                  <span>Advanced Network (TURN Relay)</span>
                </p>
                <p className="text-xs text-slate-400">
                  {turnConfig.enabled && turnConfig.url
                    ? 'Custom TURN relay enabled for strict NAT traversal'
                    : 'Optional relay for strict 5G/corporate firewalls (4 public STUN servers active)'}
                </p>
              </div>
              {turnOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {turnOpen && (
              <div className="p-3 pt-1 border-t border-slate-800/80 flex flex-col gap-2.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={turnDraft.enabled}
                    onChange={(e) =>
                      setTurnDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                    }
                    className="rounded accent-amber-400"
                  />
                  <span>Enable Custom TURN Relay Server</span>
                </label>

                <input
                  type="text"
                  value={turnDraft.url}
                  onChange={(e) =>
                    setTurnDraft((prev) => ({ ...prev, url: e.target.value }))
                  }
                  placeholder="turn:relay.example.com:3478"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={turnDraft.username}
                    onChange={(e) =>
                      setTurnDraft((prev) => ({ ...prev, username: e.target.value }))
                    }
                    placeholder="TURN Username"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <input
                    type="password"
                    value={turnDraft.credential}
                    onChange={(e) =>
                      setTurnDraft((prev) => ({ ...prev, credential: e.target.value }))
                    }
                    placeholder="TURN Credential"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-emerald-300 font-semibold">
                    {turnSavedNotice ? 'TURN settings saved!' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveTurnConfig(turnDraft);
                      setTurnSavedNotice(true);
                      window.setTimeout(() => setTurnSavedNotice(false), 1800);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold"
                  >
                    Save TURN Config
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Reset Progress */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-slate-950/75 border border-slate-800">
            <div>
              <p className="font-semibold text-slate-100">Story Mode Save Data</p>
              <p className="text-xs text-slate-400">
                Reset campaign clears and re-lock bonus fighters
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/50 text-xs font-semibold text-rose-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Progress</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-md bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white whitespace-nowrap"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenMogo();
            }}
            className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-500 hover:text-amber-300 flex items-center gap-1.5 transition-colors"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Mogo</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
