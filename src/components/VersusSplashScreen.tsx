import React, { useEffect, useRef } from 'react';
import { Swords } from 'lucide-react';
import { soundEngine } from '../game/sound';
import { STAGE_BACKDROP_IMAGES } from '../game/stageRenderer';
import { STAGE_BACKGROUND_LABELS } from '../game/storyData';
import { FighterClothId, FighterId, StageBackgroundId } from '../game/types';
import { FighterSpriteCanvas } from './FighterPreviewCanvas';

export interface VersusFighterInfo {
  id: FighterId;
  clothId: FighterClothId;
  expandedId?: string;
  name: string;
  clothLabel: string;
  constellation: string;
  quote: string;
  cosmoColor: string;
}

interface VersusSplashScreenProps {
  p1: VersusFighterInfo;
  p2: VersusFighterInfo;
  stageId: StageBackgroundId;
  matchLabel: string;
  subLabel?: string;
  onComplete: () => void;
}

const SPLASH_DURATION_MS = 2400;

export const VersusSplashScreen: React.FC<VersusSplashScreenProps> = ({
  p1,
  p2,
  stageId,
  matchLabel,
  subLabel,
  onComplete,
}) => {
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    soundEngine.playVersusImpact();
    const timer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    }, SPLASH_DURATION_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const stageImage = STAGE_BACKDROP_IMAGES[stageId];
  const stageLabel = STAGE_BACKGROUND_LABELS[stageId] ?? 'Sanctuary Arena';

  return (
    <div
      role="dialog"
      aria-label={`${p1.name} versus ${p2.name} at ${stageLabel}`}
      onClick={finish}
      className="fixed inset-0 z-50 w-screen h-screen overflow-hidden bg-[#040714] text-slate-100 select-none cursor-pointer flex flex-col justify-between"
    >
      {/* Full-bleed HD Stage Backdrop with Ken Burns motion */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 60%, rgba(30,58,138,0.55) 0%, rgba(15,23,42,0.88) 55%, #040714 100%)',
        }}
      >
        {stageImage && (
          <img
            src={stageImage}
            alt=""
            referrerPolicy="no-referrer"
            className="animate-stage-kenburns absolute inset-0 w-full h-full object-cover object-bottom opacity-65"
          />
        )}
        {/* Atmospheric Duel Clash Split Gradient */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(112deg, ${p1.cosmoColor}2e 0%, rgba(4,7,20,0.68) 44%, rgba(4,7,20,0.78) 56%, ${p2.cosmoColor}2e 100%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#040714] via-transparent to-[#040714]/85" />
        {/* Diagonal clash flash line */}
        <div
          className="hidden sm:block absolute inset-y-[-10%] left-1/2 -translate-x-1/2 w-[3px] rotate-[14deg] opacity-65"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, #fde68a 25%, #ffffff 50%, #f59e0b 75%, transparent 100%)',
            boxShadow: '0 0 28px rgba(251,191,36,0.85)',
          }}
        />
      </div>

      {/* Top Matchup Header */}
      <header className="relative z-10 flex flex-col items-center justify-center pt-5 sm:pt-7 px-4 text-center">
        <p className="text-[11px] sm:text-xs font-bold tracking-[0.34em] text-amber-300 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {matchLabel}
          {subLabel ? (
            <>
              <span className="mx-2 text-slate-400">·</span>
              <span className="text-sky-200">{subLabel}</span>
            </>
          ) : null}
        </p>
        <div className="mt-2 h-px w-56 sm:w-80 bg-gradient-to-r from-transparent via-amber-400/80 to-transparent" />
      </header>

      {/* Center Clash Stage: P1 vs P2 */}
      <main className="relative z-10 flex-1 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-2 px-4 sm:px-8 max-w-7xl w-full mx-auto min-h-0">
        {/* P1 Showcase */}
        <section className="animate-versus-left flex-1 min-w-0 flex flex-col items-center sm:items-start text-center sm:text-left">
          <div className="relative flex items-center justify-center sm:justify-start w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-56 h-56 sm:w-80 sm:h-80 rounded-full blur-3xl opacity-40"
              style={{
                background: `radial-gradient(circle, ${p1.cosmoColor} 0%, transparent 70%)`,
              }}
            />
            <FighterSpriteCanvas
              fighterId={p1.id}
              clothId={p1.clothId}
              expandedId={p1.expandedId}
              size={320}
              className="relative w-36 h-36 sm:w-64 sm:h-64 md:w-72 md:h-72 drop-shadow-[0_14px_32px_rgba(0,0,0,0.85)]"
            />
          </div>
          <div className="mt-1 sm:mt-2 max-w-md w-full">
            <p className="text-[11px] font-mono font-bold tracking-[0.26em] text-sky-300 uppercase">
              P1 · {p1.constellation || 'Sanctuary'}
            </p>
            <h2 className="font-sanctuary text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-wide leading-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] truncate">
              {p1.name}
            </h2>
            {p1.clothLabel && (
              <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide truncate">
                {p1.clothLabel}
              </p>
            )}
            {p1.quote && (
              <p className="hidden sm:block mt-1.5 text-xs italic text-slate-200/90 line-clamp-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                “{p1.quote}”
              </p>
            )}
          </div>
        </section>

        {/* Center VS Emblem */}
        <div className="animate-versus-badge shrink-0 flex flex-col items-center justify-center sm:mx-4 my-1 sm:my-0">
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute w-24 h-24 sm:w-36 sm:h-36 rounded-full blur-2xl opacity-60 bg-amber-400/50"
            />
            <span
              className="relative font-sanctuary text-5xl sm:text-7xl md:text-8xl font-black italic tracking-tighter leading-none bg-gradient-to-b from-white via-amber-200 to-amber-500 bg-clip-text text-transparent"
              style={{
                filter: 'drop-shadow(0 0 24px rgba(245,158,11,0.85)) drop-shadow(0 6px 12px rgba(0,0,0,0.95))',
              }}
            >
              VS
            </span>
          </div>
          <Swords className="mt-1 w-5 h-5 sm:w-6 sm:h-6 text-amber-300/90 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
        </div>

        {/* P2 Showcase */}
        <section className="animate-versus-right flex-1 min-w-0 flex flex-col items-center sm:items-end text-center sm:text-right">
          <div className="relative flex items-center justify-center sm:justify-end w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-56 h-56 sm:w-80 sm:h-80 rounded-full blur-3xl opacity-40"
              style={{
                background: `radial-gradient(circle, ${p2.cosmoColor} 0%, transparent 70%)`,
              }}
            />
            <FighterSpriteCanvas
              fighterId={p2.id}
              clothId={p2.clothId}
              expandedId={p2.expandedId}
              mirrored
              size={320}
              className="relative w-36 h-36 sm:w-64 sm:h-64 md:w-72 md:h-72 drop-shadow-[0_14px_32px_rgba(0,0,0,0.85)]"
            />
          </div>
          <div className="mt-1 sm:mt-2 max-w-md w-full">
            <p className="text-[11px] font-mono font-bold tracking-[0.26em] text-emerald-300 uppercase">
              {p2.constellation || 'Rival'} · P2
            </p>
            <h2 className="font-sanctuary text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-wide leading-tight drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] truncate">
              {p2.name}
            </h2>
            {p2.clothLabel && (
              <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide truncate">
                {p2.clothLabel}
              </p>
            )}
            {p2.quote && (
              <p className="hidden sm:block mt-1.5 text-xs italic text-slate-200/90 line-clamp-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                “{p2.quote}”
              </p>
            )}
          </div>
        </section>
      </main>

      {/* Bottom Stage Banner & Auto-Advance Progress */}
      <footer className="relative z-10 w-full px-4 sm:px-8 pb-4 sm:pb-6 flex flex-col gap-2.5 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-sanctuary font-bold tracking-[0.2em] uppercase text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] truncate">
            Arena · {stageLabel}
          </span>
          <span className="text-[11px] font-medium text-slate-300/90 whitespace-nowrap shrink-0">
            Click or Press Enter to Skip
          </span>
        </div>
        <div className="h-1 w-full bg-slate-800/80 overflow-hidden rounded-full">
          <div className="animate-versus-progress h-full w-full bg-gradient-to-r from-amber-300 via-yellow-200 to-sky-300" />
        </div>
      </footer>
    </div>
  );
};
