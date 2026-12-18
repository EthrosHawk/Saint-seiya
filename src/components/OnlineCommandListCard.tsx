import React, { useEffect, useState } from 'react';
import { Flag, Volume2, VolumeX, X } from 'lucide-react';
import { FighterConfig } from '../game/types';

interface OnlineCommandListCardProps {
  muted: boolean;
  localFighterConfig?: FighterConfig;
  onToggleMute: () => void;
  onClose: () => void;
  onForfeit: () => void;
}

const UNIVERSAL_SPECIALS = [
  {
    motionKey: 'QCF' as const,
    name: 'Quarter-Circle Forward',
    notation: '↓ ↘ → + Attack',
    role: 'Primary Special / Projectile',
  },
  {
    motionKey: 'DP' as const,
    name: 'DP / Z-Motion',
    notation: '→ ↓ ↘ + Attack',
    role: 'Rising / Anti-Air Special',
  },
  {
    motionKey: 'QCB' as const,
    name: 'Quarter-Circle Back',
    notation: '↓ ↙ ← + Attack',
    role: 'Advancing / Rush Special',
  },
];

export const OnlineCommandListCard: React.FC<OnlineCommandListCardProps> = ({
  muted,
  localFighterConfig,
  onToggleMute,
  onClose,
  onForfeit,
}) => {
  const [confirmForfeit, setConfirmForfeit] = useState(false);

  useEffect(() => {
    if (!confirmForfeit) return;
    const t = window.setTimeout(() => setConfirmForfeit(false), 4000);
    return () => window.clearTimeout(t);
  }, [confirmForfeit]);

  const getMoveNameForMotion = (motion: 'QCF' | 'DP' | 'QCB'): string | null => {
    if (!localFighterConfig) return null;
    const found = localFighterConfig.specials.find((s) => s.motion === motion);
    return found ? found.name : null;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[118px] sm:top-[132px] z-30 flex justify-center px-3">
      <div className="pointer-events-auto w-full max-w-[400px] rounded-xl bg-slate-950/72 backdrop-blur-md border border-amber-400/50 shadow-[0_8px_28px_rgba(0,0,0,0.6)] px-3 py-2.5 text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5">
          <div className="min-w-0 flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300 shrink-0">
              Live · Commands
            </span>
            {localFighterConfig && (
              <span className="text-[11px] font-semibold text-amber-200 truncate">
                · {localFighterConfig.name}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Command List"
            className="w-6 h-6 rounded-md bg-slate-800/85 hover:bg-slate-700 border border-slate-700/80 flex items-center justify-center text-slate-300 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Universal Special Inputs */}
        <div className="mt-1.5 flex flex-col gap-1 text-xs">
          {UNIVERSAL_SPECIALS.map((item) => {
            const fighterMove = getMoveNameForMotion(item.motionKey);
            return (
              <div
                key={item.motionKey}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/70 border border-slate-800/75 px-2.5 py-1"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-amber-200 leading-tight truncate">
                    {item.name}
                    {fighterMove && (
                      <span className="ml-1 text-[10px] font-medium text-sky-300">
                        · {fighterMove}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    {item.role}
                  </div>
                </div>
                <span className="font-mono text-[10px] font-bold text-sky-300 bg-slate-950/80 border border-sky-500/30 rounded px-1.5 py-0.5 whitespace-nowrap shrink-0">
                  {item.notation}
                </span>
              </div>
            );
          })}
        </div>

        {/* Compact Actions */}
        <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold whitespace-nowrap shrink-0"
            >
              Close <span className="opacity-70 font-mono text-[9px]">(Start/B)</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {muted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  <span>Unmute</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-amber-300" />
                  <span>Mute Audio</span>
                </>
              )}
            </button>
          </div>

          {confirmForfeit ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onForfeit}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                Confirm Forfeit
              </button>
              <button
                type="button"
                onClick={() => setConfirmForfeit(false)}
                className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmForfeit(true)}
              className="px-2.5 py-1.5 rounded-lg bg-rose-950/75 hover:bg-rose-900/85 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Forfeit Match</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
