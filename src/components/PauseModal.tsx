import React, { useState } from 'react';
import { BookOpen, Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { FIGHTER_LIST } from '../game/fighters';
import { FighterConfig } from '../game/types';

interface PauseModalProps {
  muted: boolean;
  isFullscreen: boolean;
  p1Config?: FighterConfig;
  p2Config?: FighterConfig;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
  onOpenMoveList?: (playerIndex?: 0 | 1) => void;
  onOpenMogo?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  isFullscreen,
  p1Config,
  p2Config,
  onToggleMute,
  onToggleFullscreen,
  onResume,
  onRestart,
  onQuitToTitle,
  onOpenMoveList,
  onOpenMogo,
}) => {
  const commandEntries: Array<{ key: string; label: string; config: FighterConfig }> = [];
  if (p1Config) {
    commandEntries.push({
      key: 'active_p1',
      label: `P1: ${p1Config.name}`,
      config: p1Config,
    });
  }
  if (p2Config) {
    commandEntries.push({
      key: 'active_p2',
      label: `P2: ${p2Config.name}`,
      config: p2Config,
    });
  }
  for (const f of FIGHTER_LIST) {
    if (
      (!p1Config || p1Config.name !== f.name) &&
      (!p2Config || p2Config.name !== f.name)
    ) {
      commandEntries.push({ key: f.id, label: f.name, config: f });
    }
  }

  const [commandKey, setCommandKey] = useState<string>(
    commandEntries[0]?.key ?? 'seiya'
  );
  const activeFighter =
    commandEntries.find((c) => c.key === commandKey)?.config ??
    commandEntries[0]?.config ??
    FIGHTER_LIST[0];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/82 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-xl bg-slate-900 border border-amber-400/50 p-5 sm:p-6 shadow-2xl flex flex-col gap-4 max-h-full overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-sanctuary text-xl sm:text-2xl font-bold text-amber-200">
              Match Paused
            </h2>
            <p className="text-xs text-slate-400">
              Saint Seiya: Cosmos Clash
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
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

            <button
              type="button"
              onClick={onToggleMute}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Sound Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-amber-300" />
                  <span>Sound On</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Command List */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <h3 className="text-xs font-semibold tracking-wider text-slate-300">
                Command List
              </h3>
              {onOpenMoveList && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMoveList(commandKey === 'active_p2' ? 1 : 0)
                  }
                  className="px-2.5 py-1 rounded-md bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-amber-200 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Full Frame Data</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1 p-0.5 bg-slate-950 rounded-lg border border-slate-800">
              {commandEntries.map((entry) => (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => setCommandKey(entry.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    commandKey === entry.key
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 bg-slate-950/70 border border-slate-800 rounded-lg p-3 text-xs">
            {activeFighter.specials.map((sp) => (
              <div
                key={sp.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-800/80 pb-2 last:border-b-0 last:pb-0"
              >
                <div>
                  <span className="font-semibold text-amber-300">
                    {sp.name}
                  </span>
                  <p className="text-[11px] text-slate-400">{sp.description}</p>
                </div>
                <span className="font-mono text-sky-300 whitespace-nowrap shrink-0">
                  {sp.displayMotion}
                </span>
              </div>
            ))}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-1 border-t border-amber-500/30">
              <div>
                <span className="font-semibold text-amber-200">
                  Super: {activeFighter.superMove.name}
                </span>
                <p className="text-[11px] text-slate-400">
                  Requires 100% Cosmo (or press HP + HK together).
                </p>
              </div>
              <span className="font-mono text-amber-300 whitespace-nowrap shrink-0">
                {activeFighter.superMove.displayMotion}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
          <div>
            {onOpenMogo && (
              <button
                type="button"
                onClick={onOpenMogo}
                className="px-2 py-1 rounded text-[11px] font-medium text-slate-500 hover:text-amber-300 transition-colors"
              >
                Mogo
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onQuitToTitle}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Title Screen
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-200 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
            >
              Restart Match
            </button>
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
            >
              Resume
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
