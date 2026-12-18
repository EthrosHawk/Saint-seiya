import React, { useEffect, useRef } from 'react';
import {
  BookOpen,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Sparkles,
  Wifi,
} from 'lucide-react';
import {
  ArenaSnapshot,
  FighterClothId,
  FighterId,
  NumpadDirection,
  PracticeDummyMode,
} from '../game/types';
import { FighterHudPortrait, HudPortraitMood } from './FighterHudPortrait';
import {
  getCustomSpritePose,
  getCustomSpriteThumbnailUrl,
  resolveCustomSpriteKey,
} from '../game/customFighterSprites';
import {
  getExpandedRecoloredFrame,
  getExpandedRosterEntry,
} from '../game/expandedRoster';
import { getHyogaPose } from '../game/hyogaSpriteSheet';
import { isHyogaClothId } from '../game/hyogaCloths';
import { getSeiyaPose } from '../game/seiyaSpriteSheet';
import { isSeiyaClothId } from '../game/seiyaCloths';
import { getShiryuPose } from '../game/shiryuSpriteSheet';
import { isShiryuClothId } from '../game/shiryuCloths';
import { getShunPose } from '../game/shunSpriteSheet';
import { isShunClothId } from '../game/shunCloths';

export interface OnlineHudMeta {
  p1Username: string;
  p2Username: string;
  pingMs: number | null;
  reconnecting: boolean;
  localRole: 'host' | 'client';
}

interface FightHUDProps {
  snapshot: ArenaSnapshot;
  isLocal2P: boolean;
  isFullscreen: boolean;
  bgmEnabled?: boolean;
  muted?: boolean;
  showPauseControl: boolean;
  onlineMeta?: OnlineHudMeta;
  onPauseClick: () => void;
  onOpenMoveList?: (playerIndex?: 0 | 1) => void;
  onToggleFullscreen: () => void;
  onToggleBgm?: () => void;
  onTriggerAwakening?: () => void;
  onSetPracticeDummyMode?: (mode: PracticeDummyMode) => void;
}

const DIR_GLYPHS: Record<NumpadDirection, string> = {
  1: '↙',
  2: '↓',
  3: '↘',
  4: '←',
  5: '•',
  6: '→',
  7: '↖',
  8: '↑',
  9: '↗',
};

const DUMMY_MODES: Array<{ id: PracticeDummyMode; label: string }> = [
  { id: 'idle', label: 'Idle' },
  { id: 'crouch', label: 'Crouch' },
  { id: 'jump', label: 'Jump' },
  { id: 'guard', label: 'Guard' },
  { id: 'record', label: 'Record' },
  { id: 'playback', label: 'Play' },
];

export const FightHUD: React.FC<FightHUDProps> = ({
  snapshot,
  isLocal2P,
  isFullscreen,
  bgmEnabled = true,
  muted = false,
  showPauseControl,
  onlineMeta,
  onPauseClick,
  onOpenMoveList,
  onToggleFullscreen,
  onToggleBgm,
  onTriggerAwakening,
  onSetPracticeDummyMode,
}) => {
  const isPractice = snapshot.mode === 'practice';
  const isInfiniteTimer = Boolean(isPractice || snapshot.timerInfinite);
  const roundsToWin = snapshot.roundsToWin ?? 2;
  const {
    p1,
    p2,
    timerSeconds,
    roundNumber,
    bannerText,
    bannerSubtext,
    bannerVariant,
    superCutIn,
  } = snapshot;

  const p1HpPct = Math.max(0, Math.min(100, (p1.hp / p1.maxHp) * 100));
  const p1TrailPct = Math.max(p1HpPct, Math.min(100, (p1.trailHp / p1.maxHp) * 100));
  const p2HpPct = Math.max(0, Math.min(100, (p2.hp / p2.maxHp) * 100));
  const p2TrailPct = Math.max(p2HpPct, Math.min(100, (p2.trailHp / p2.maxHp) * 100));

  const p1CosmoFull = p1.cosmo >= 100;
  const p2CosmoFull = p2.cosmo >= 100;
  const p1Danger = p1HpPct > 0 && p1HpPct < 25;
  const p2Danger = p2HpPct > 0 && p2HpPct < 25;
  const isCinemaMoment = Boolean(
    (superCutIn && superCutIn.active) || snapshot.phase === 'ko_slowmo'
  );

  const superThumbKey = superCutIn?.active
    ? resolveCustomSpriteKey(superCutIn.expandedId ?? superCutIn.fighterId)
    : null;
  const superThumbUrl = superThumbKey
    ? getCustomSpriteThumbnailUrl(superThumbKey)
    : null;

  const p1Mood: HudPortraitMood =
    p1.hp <= 0 || p1.state === 'ko'
      ? 'ko'
      : p1.state === 'hitstun' || p1.state === 'knockdown'
      ? 'hurt'
      : p1.awakeningReady
      ? 'awakening'
      : 'normal';

  const p2Mood: HudPortraitMood =
    p2.hp <= 0 || p2.state === 'ko'
      ? 'ko'
      : p2.state === 'hitstun' || p2.state === 'knockdown'
      ? 'hurt'
      : p2.awakeningReady
      ? 'awakening'
      : 'normal';

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-4 overflow-hidden">
      {/* Low-Health Dramatic Crimson Edge Vignette */}
      {!isPractice && (p1Danger || p2Danger) && snapshot.phase === 'fight' && (
        <div
          aria-hidden="true"
          className="animate-low-hp-vignette pointer-events-none fixed inset-0 z-0"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(220, 38, 38, 0.72)',
          }}
        />
      )}

      {/* Anime Widescreen Cinema Letterbox Bars on Super Cut-In & Dramatic KO */}
      {isCinemaMoment && (
        <>
          <div
            className="animate-letterbox-top pointer-events-none absolute inset-x-0 top-0 h-5 sm:h-7 bg-gradient-to-b from-black/95 via-slate-950/85 to-transparent border-b border-amber-400/25 z-0"
            aria-hidden="true"
          />
          <div
            className="animate-letterbox-bottom pointer-events-none absolute inset-x-0 bottom-0 h-6 sm:h-9 bg-gradient-to-t from-black/95 via-slate-950/90 to-transparent border-t border-amber-400/25 z-0"
            aria-hidden="true"
          />
        </>
      )}

      {/* Top Combat Bar: Portraits, Names, Health Bars, Timer + Controls, and Cosmo Gauges */}
      <div className="relative z-10 flex items-start gap-2 sm:gap-3.5 w-full">
        {/* Player 1 Side: Portrait Emblem + Health/Cosmo Stack */}
        <div className="flex-1 min-w-0 flex items-start gap-2 sm:gap-2.5">
          <FighterHudPortrait
            fighterId={p1.id}
            clothId={p1.clothId}
            expandedId={p1.expandedId}
            name={p1.name}
            constellation={p1.constellation}
            cosmoColor={p1.cosmoColor}
            side="left"
            mood={p1Mood}
            danger={p1Danger}
            onClick={
              showPauseControl && onOpenMoveList
                ? () => onOpenMoveList(0)
                : undefined
            }
            title={`View ${p1.name} Command List`}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            {/* Online Username Row */}
            {onlineMeta && (
              <div className="flex items-center gap-1.5 px-0.5 mb-0.5">
                <span className="text-[10px] sm:text-xs font-bold text-sky-300 truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {onlineMeta.p1Username}
                  {onlineMeta.localRole === 'host' ? ' (You)' : ''}
                </span>
              </div>
            )}

            {/* Name & Round Stars Row */}
            <div className="flex items-center justify-between gap-2 px-0.5 mb-1">
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span className="shrink-0 font-mono text-[10px] sm:text-[11px] font-bold tracking-wider text-sky-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  P1
                </span>
                <span className="text-slate-500 text-xs shrink-0" aria-hidden="true">
                  ·
                </span>
                <span className="font-sanctuary text-xs sm:text-sm md:text-base font-bold tracking-wide text-amber-100 truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                  {p1.name}
                  {p1.clothLabel ? (
                    <span className="text-amber-300/90 font-semibold"> · {p1.clothLabel}</span>
                  ) : null}
                </span>
              </div>
              <RoundStars
                won={p1.roundsWon}
                total={roundsToWin}
                align="right"
                showMatchPoint={!isPractice}
              />
            </div>

            {/* P1 Health Bar */}
            <div
              className={`relative h-5 sm:h-6 w-full bg-slate-950/90 border overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.7)] ${
                p1Danger
                  ? 'border-red-400/90 animate-danger-pulse'
                  : 'border-amber-400/65'
              }`}
            >
            <div
              className="absolute right-0 top-0 bottom-0 bg-red-600/90 transition-none"
              style={{ width: `${p1TrailPct}%` }}
            />
            <div
              className={`absolute right-0 top-0 bottom-0 ${
                p1HpPct < 25
                  ? 'bg-gradient-to-l from-amber-300 via-orange-500 to-red-600'
                  : 'bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-600'
              }`}
              style={{ width: `${p1HpPct}%` }}
            />
            <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
            <span className="absolute left-2 top-1/2 -translate-y-1/2 font-mono tabular-nums text-[10px] sm:text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] flex items-center gap-1.5">
              <span>{p1.hp} / {p1.maxHp}</span>
              {!isPractice && p1Danger && (
                <span className="text-[9px] sm:text-[10px] font-black tracking-widest text-rose-200 uppercase animate-pulse">
                  DANGER
                </span>
              )}
            </span>
          </div>

          {/* P1 Cosmo Gauge + Compact 7th Sense Awakening Overcharge Indicator */}
          <div className="mt-1.5 flex flex-col items-start w-[78%] sm:w-[70%] max-w-[340px]">
            <div
              className={`relative w-full h-2 sm:h-2.5 bg-slate-950/90 border overflow-hidden ${
                p1.awakeningReady
                  ? 'border-amber-200 animate-awakening-aura'
                  : p1CosmoFull
                  ? 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.7)]'
                  : 'border-sky-400/55'
              }`}
            >
              <div
                className={`h-full transition-none ${
                  p1CosmoFull
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-200 to-white'
                    : 'bg-gradient-to-r from-sky-700 via-sky-400 to-cyan-200'
                }`}
                style={{ width: `${Math.min(100, p1.cosmo)}%` }}
              />
              {p1CosmoFull && (
                <div
                  className="animate-cosmo-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="mt-1 w-full flex items-center justify-between gap-1.5 px-0.5">
              <span
                className={`text-[10px] font-mono tabular-nums font-bold leading-none tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                  p1CosmoFull ? 'text-amber-300' : 'text-sky-200'
                }`}
              >
                {p1CosmoFull
                  ? 'COSMO MAX · QCF×2'
                  : `COSMO ${Math.floor(p1.cosmo)}%`}
              </span>
              {p1.awakeningReady ? (
                onTriggerAwakening && !onlineMeta ? (
                  <button
                    type="button"
                    onClick={onTriggerAwakening}
                    className="pointer-events-auto animate-awakening-aura px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-slate-950 text-[9px] font-black tracking-wider uppercase leading-none flex items-center gap-1 active:scale-95 transition-transform"
                  >
                    <Sparkles className="w-2.5 h-2.5 shrink-0" />
                    <span>7TH SENSE [L]</span>
                  </button>
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400/25 border border-amber-300/80 text-amber-200 text-[9px] font-black tracking-wider uppercase leading-none">
                    7TH SENSE READY
                  </span>
                )
              ) : (
                <span
                  className={`text-[9px] font-mono font-bold tracking-wider uppercase leading-none ${
                    p1.awakeningUsed ? 'text-slate-500' : 'text-amber-200/75'
                  }`}
                >
                  {p1.awakeningUsed ? '7TH SPENT' : '7TH SEALED'}
                </span>
              )}
            </div>
          </div>
          </div>
        </div>

        {/* Center Sanctuary Timer + Clean Pause/Moves/Fullscreen Controls Underneath */}
        <div className="shrink-0 flex flex-col items-center gap-1.5">
          <div className="flex flex-col items-center justify-center px-2.5 sm:px-3.5 py-1 bg-slate-950/90 border border-amber-400/75 min-w-[64px] sm:min-w-[82px] shadow-[0_0_18px_rgba(245,158,11,0.3)]">
            <span className="text-[9px] sm:text-[10px] tracking-widest text-amber-300/90 font-semibold">
              {isPractice ? 'PRACTICE' : `ROUND ${roundNumber}`}
            </span>
            <span
              className={`font-mono tabular-nums text-xl sm:text-3xl font-black leading-none ${
                !isInfiniteTimer && timerSeconds <= 15 ? 'text-red-400' : 'text-amber-100'
              }`}
            >
              {isInfiniteTimer ? '∞' : String(timerSeconds).padStart(2, '0')}
            </span>
          </div>

          {onlineMeta && (
            <div
              className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold tabular-nums flex items-center gap-1 ${
                onlineMeta.reconnecting
                  ? 'bg-amber-950/90 border-amber-400 text-amber-200 animate-pulse'
                  : onlineMeta.pingMs === null
                  ? 'bg-slate-950/85 border-slate-700 text-slate-300'
                  : onlineMeta.pingMs < 60
                  ? 'bg-slate-950/85 border-emerald-400/60 text-emerald-300'
                  : onlineMeta.pingMs < 120
                  ? 'bg-slate-950/85 border-amber-400/60 text-amber-300'
                  : 'bg-slate-950/85 border-rose-400/60 text-rose-300'
              }`}
            >
              <Wifi className="w-3 h-3 shrink-0" />
              <span>
                {onlineMeta.reconnecting
                  ? 'RESYNC...'
                  : onlineMeta.pingMs !== null
                  ? `${onlineMeta.pingMs} ms`
                  : '-- ms'}
              </span>
            </div>
          )}

          {showPauseControl && (
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPauseClick}
                aria-label="Pause Game"
                className="min-h-[30px] px-2.5 py-1 rounded bg-slate-950/80 hover:bg-slate-900 border border-amber-400/45 text-amber-100 flex items-center gap-1 text-[10px] font-semibold tracking-wider active:scale-95 transition-colors whitespace-nowrap shrink-0"
              >
                <Pause className="w-3 h-3 text-amber-300" />
                <span>{onlineMeta ? 'MENU' : 'PAUSE'}</span>
              </button>
              {onOpenMoveList && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMoveList(onlineMeta?.localRole === 'client' ? 1 : 0)
                  }
                  aria-label="Open Command List"
                  title="Command List (Tab)"
                  className="min-h-[30px] px-2.5 py-1 rounded bg-slate-950/80 hover:bg-slate-900 border border-amber-400/45 text-amber-100 flex items-center gap-1 text-[10px] font-semibold tracking-wider active:scale-95 transition-colors whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3 h-3 text-amber-300" />
                  <span>MOVES</span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className="min-w-[30px] min-h-[30px] p-1.5 rounded bg-slate-950/75 hover:bg-slate-900 border border-amber-400/45 text-amber-200 flex items-center justify-center active:scale-95 transition-all"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3 h-3" />
                ) : (
                  <Maximize2 className="w-3 h-3" />
                )}
              </button>
              {onToggleBgm && (
                <button
                  type="button"
                  onClick={onToggleBgm}
                  aria-label={bgmEnabled && !muted ? 'Disable Synth BGM' : 'Enable Synth BGM'}
                  title={
                    muted
                      ? 'Audio is muted in Settings'
                      : bgmEnabled
                      ? 'Synth BGM On'
                      : 'Synth BGM Off'
                  }
                  className={`min-w-[30px] min-h-[30px] p-1.5 rounded bg-slate-950/75 hover:bg-slate-900 border flex items-center justify-center active:scale-95 transition-all ${
                    bgmEnabled && !muted
                      ? 'border-amber-400/45 text-amber-200'
                      : 'border-slate-700 text-slate-500'
                  }`}
                >
                  <Music className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Player 2 / CPU Side: Health/Cosmo Stack + Portrait Emblem */}
        <div className="flex-1 min-w-0 flex items-start gap-2 sm:gap-2.5">
          <div className="flex-1 min-w-0 flex flex-col items-end">
            {/* Online Username Row */}
            {onlineMeta && (
              <div className="flex items-center justify-end gap-1.5 px-0.5 mb-0.5 w-full">
                <span className="text-[10px] sm:text-xs font-bold text-emerald-300 truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {onlineMeta.p2Username}
                  {onlineMeta.localRole === 'client' ? ' (You)' : ''}
                </span>
              </div>
            )}

            {/* Round Stars & Name Row */}
            <div className="w-full flex items-center justify-between gap-2 px-0.5 mb-1">
              <RoundStars
                won={p2.roundsWon}
                total={roundsToWin}
                align="left"
                showMatchPoint={!isPractice}
              />
              <div className="flex items-baseline gap-1.5 min-w-0 justify-end">
                <span className="font-sanctuary text-xs sm:text-sm md:text-base font-bold tracking-wide text-amber-100 truncate drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                  {p2.name}
                  {p2.clothLabel ? (
                    <span className="text-amber-300/90 font-semibold"> · {p2.clothLabel}</span>
                  ) : null}
                </span>
                <span className="text-slate-500 text-xs shrink-0" aria-hidden="true">
                  ·
                </span>
                <span className="shrink-0 font-mono text-[10px] sm:text-[11px] font-bold tracking-wider text-emerald-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {isPractice ? 'DUMMY' : onlineMeta || isLocal2P ? 'P2' : 'CPU'}
                </span>
              </div>
            </div>

          {/* P2 Health Bar */}
          <div
            className={`relative h-5 sm:h-6 w-full bg-slate-950/90 border overflow-hidden shadow-[0_2px_12px_rgba(0,0,0,0.7)] ${
              p2Danger
                ? 'border-red-400/90 animate-danger-pulse'
                : 'border-amber-400/65'
            }`}
          >
            <div
              className="absolute left-0 top-0 bottom-0 bg-red-600/90 transition-none"
              style={{ width: `${p2TrailPct}%` }}
            />
            <div
              className={`absolute left-0 top-0 bottom-0 ${
                p2HpPct < 25
                  ? 'bg-gradient-to-r from-amber-300 via-orange-500 to-red-600'
                  : 'bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-600'
              }`}
              style={{ width: `${p2HpPct}%` }}
            />
            <div className="absolute inset-x-0 top-0 h-1 bg-white/25" />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 font-mono tabular-nums text-[10px] sm:text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] flex items-center gap-1.5">
              {!isPractice && p2Danger && (
                <span className="text-[9px] sm:text-[10px] font-black tracking-widest text-rose-200 uppercase animate-pulse">
                  DANGER
                </span>
              )}
              <span>{p2.hp} / {p2.maxHp}</span>
            </span>
          </div>

          {/* P2 Cosmo Gauge + Compact 7th Sense Awakening Overcharge Indicator */}
          <div className="mt-1.5 flex flex-col items-end w-[78%] sm:w-[70%] max-w-[340px]">
            <div
              className={`relative w-full h-2 sm:h-2.5 bg-slate-950/90 border overflow-hidden ${
                p2.awakeningReady
                  ? 'border-amber-200 animate-awakening-aura'
                  : p2CosmoFull
                  ? 'border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.7)]'
                  : 'border-emerald-400/55'
              }`}
            >
              <div
                className={`ml-auto h-full transition-none ${
                  p2CosmoFull
                    ? 'bg-gradient-to-l from-amber-400 via-yellow-200 to-white'
                    : 'bg-gradient-to-l from-emerald-700 via-emerald-400 to-teal-200'
                }`}
                style={{ width: `${Math.min(100, p2.cosmo)}%` }}
              />
              {p2CosmoFull && (
                <div
                  className="animate-cosmo-shimmer absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="mt-1 w-full flex items-center justify-between gap-1.5 px-0.5">
              {p2.awakeningReady ? (
                <span className="animate-awakening-aura px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-slate-950 text-[9px] font-black tracking-wider uppercase leading-none flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 shrink-0" />
                  <span>{isLocal2P ? '7TH SENSE [/]' : '7TH SENSE READY'}</span>
                </span>
              ) : (
                <span
                  className={`text-[9px] font-mono font-bold tracking-wider uppercase leading-none ${
                    p2.awakeningUsed ? 'text-slate-500' : 'text-amber-200/75'
                  }`}
                >
                  {p2.awakeningUsed ? '7TH SPENT' : '7TH SEALED'}
                </span>
              )}
              <span
                className={`text-[10px] font-mono tabular-nums font-bold leading-none tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                  p2CosmoFull ? 'text-amber-300' : 'text-emerald-200'
                }`}
              >
                {p2CosmoFull
                  ? 'COSMO MAX'
                  : `COSMO ${Math.floor(p2.cosmo)}%`}
              </span>
            </div>
          </div>
          </div>

          <FighterHudPortrait
            fighterId={p2.id}
            clothId={p2.clothId}
            expandedId={p2.expandedId}
            name={p2.name}
            constellation={p2.constellation}
            cosmoColor={p2.cosmoColor}
            side="right"
            mood={p2Mood}
            danger={p2Danger}
            onClick={
              showPauseControl && onOpenMoveList
                ? () => onOpenMoveList(1)
                : undefined
            }
            title={`View ${p2.name} Command List`}
          />
        </div>
      </div>

      {/* Practice Mode Controls Bar + Input History */}
      {isPractice && (
        <div className="relative flex flex-col items-center mt-1.5 gap-2">
          {onSetPracticeDummyMode && (
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 px-2 py-1 rounded-lg bg-slate-950/85 border border-emerald-400/45 shadow-lg">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 px-1">
                Dummy:
              </span>
              {DUMMY_MODES.map((dm) => {
                const active = snapshot.practiceDummyMode === dm.id;
                const disabled =
                  dm.id === 'playback' &&
                  (snapshot.practiceRecordedFrames ?? 0) === 0;
                return (
                  <button
                    key={dm.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSetPracticeDummyMode(dm.id)}
                    className={`px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap transition-colors ${
                      disabled
                        ? 'opacity-40 text-slate-500 cursor-not-allowed'
                        : active
                        ? dm.id === 'record'
                          ? 'bg-rose-500 text-white'
                          : 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-900 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {dm.id === 'record' && active ? 'REC (P1→Dummy)' : dm.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Middle Area: Combo Counters, Practice Input History, Super Cut-In Banner & Round Banners */}
      <div className="relative flex-1 flex items-center justify-center">
        {isPractice && snapshot.inputHistory && snapshot.inputHistory.length > 0 && (
          <div className="absolute left-0 sm:left-2 top-16 flex flex-col gap-1 bg-slate-950/85 border border-sky-400/35 rounded-lg px-2 py-1.5">
            <span className="text-[9px] font-bold tracking-widest uppercase text-sky-300">
              Input Log
            </span>
            {snapshot.inputHistory.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-1.5 font-mono text-[11px] leading-none"
              >
                <span className="w-4 text-center text-amber-300 font-bold">
                  {DIR_GLYPHS[entry.dir]}
                </span>
                {entry.buttons.length > 0 ? (
                  <span className="text-sky-200 font-bold">
                    {entry.buttons.join('+')}
                  </span>
                ) : (
                  <span className="text-slate-500">·</span>
                )}
              </div>
            ))}
          </div>
        )}
        {p1.comboCount >= 2 && p1.comboDisplayTimer > 0 && (
          <div className="absolute left-1 sm:left-3 top-4 flex flex-col items-start">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono tabular-nums text-3xl sm:text-5xl font-black text-sky-300 drop-shadow-[0_2px_8px_rgba(14,165,233,0.9)]">
                {p1.comboCount}
              </span>
              <span className="font-sanctuary text-sm sm:text-lg font-bold tracking-wider text-white drop-shadow">
                HITS
              </span>
            </div>
            {p1.comboCount >= 4 && (
              <span className="text-[11px] font-bold tracking-widest text-amber-300 drop-shadow">
                COSMIC CHAIN
              </span>
            )}
          </div>
        )}

        {p2.comboCount >= 2 && p2.comboDisplayTimer > 0 && (
          <div className="absolute right-1 sm:right-3 top-4 flex flex-col items-end">
            <div className="flex items-baseline gap-1.5">
              <span className="font-sanctuary text-sm sm:text-lg font-bold tracking-wider text-white drop-shadow">
                HITS
              </span>
              <span className="font-mono tabular-nums text-3xl sm:text-5xl font-black text-emerald-300 drop-shadow-[0_2px_8px_rgba(16,185,129,0.9)]">
                {p2.comboCount}
              </span>
            </div>
            {p2.comboCount >= 4 && (
              <span className="text-[11px] font-bold tracking-widest text-amber-300 drop-shadow">
                COSMIC CHAIN
              </span>
            )}
          </div>
        )}

        {/* 7th Sense Awakening Backdrop Dim + Sleek Diagonal Anime Cut-In Banner */}
        {superCutIn && superCutIn.active && superCutIn.isAwakening && (
          <>
            <div
              className="pointer-events-none fixed inset-0 z-10 bg-slate-950/70"
              aria-hidden="true"
            />
            <div
              key={`awakening-${superCutIn.playerIndex}-${superCutIn.moveName}`}
              className={`absolute z-20 inset-x-0 flex justify-center px-2 sm:px-8 ${
                superCutIn.playerIndex === 0
                  ? 'animate-awakening-left'
                  : 'animate-awakening-right'
              }`}
            >
              <div className="relative w-full max-w-5xl bg-gradient-to-r from-slate-950/96 via-[#241604]/95 to-slate-950/96 border-y-2 border-amber-300 px-4 sm:px-9 py-2.5 sm:py-3.5 overflow-hidden shadow-[0_0_54px_rgba(251,191,36,0.72),inset_0_0_36px_rgba(254,240,138,0.28),0_16px_40px_rgba(0,0,0,0.92)]">
                {/* Golden Manga Speed Lines */}
                <div
                  className="animate-speedlines absolute inset-0 pointer-events-none opacity-35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(180deg, transparent 0px, transparent 5px, rgba(251,191,36,0.55) 6px, transparent 7px, transparent 14px, rgba(254,249,195,0.5) 15px, transparent 16px)',
                    backgroundSize: '240px 22px',
                  }}
                />
                {/* Golden Cosmic Radial Halo behind Sprite */}
                <div
                  className="absolute inset-y-0 w-80 sm:w-[26rem] pointer-events-none opacity-75"
                  style={{
                    [superCutIn.playerIndex === 0 ? 'left' : 'right']: '-2rem',
                    background:
                      'radial-gradient(circle at center, rgba(254,240,138,0.9) 0%, rgba(245,158,11,0.45) 42%, transparent 74%)',
                  }}
                />
                {/* Diagonal Light Sweep */}
                <div
                  className="animate-cutin-sweep absolute inset-y-0 w-1/3 pointer-events-none opacity-75"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, #ffffff, #fde047, #f59e0b, transparent)',
                  }}
                />
                {/* Molten Gold Edge Accent Rail */}
                <div
                  className={`absolute top-0 bottom-0 w-3 sm:w-4 bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-600 shadow-[0_0_24px_rgba(251,191,36,0.95)] ${
                    superCutIn.playerIndex === 0 ? 'left-0' : 'right-0'
                  }`}
                />

                <div
                  className={`relative flex items-center gap-4 sm:gap-7 ${
                    superCutIn.playerIndex === 0
                      ? 'flex-row pl-3 sm:pl-5'
                      : 'flex-row-reverse pr-3 sm:pr-5'
                  }`}
                >
                  {/* Cropped Head/Torso Portrait directly from Existing Frame [6] Special (or [0] Idle) */}
                  <div
                    className={`relative shrink-0 w-24 h-20 sm:w-36 sm:h-28 overflow-hidden border-2 border-amber-200 bg-slate-950/90 animate-awakening-aura ${
                      superCutIn.playerIndex === 0
                        ? 'animate-cutin-portrait-left'
                        : 'animate-cutin-portrait-right'
                    }`}
                  >
                    <AwakeningSpriteCropCanvas
                      fighterId={superCutIn.fighterId}
                      clothId={superCutIn.clothId}
                      expandedId={superCutIn.expandedId}
                      mirrored={superCutIn.playerIndex === 1}
                    />
                  </div>

                  {/* Flashing 7TH SENSE / AWAKENING Title Stack */}
                  <div
                    className={`relative flex-1 min-w-0 flex flex-col animate-awakening-text ${
                      superCutIn.playerIndex === 0
                        ? 'items-start text-left'
                        : 'items-end text-right'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 ${
                        superCutIn.playerIndex === 1 ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span className="px-2.5 py-0.5 bg-gradient-to-r from-yellow-200 via-amber-300 to-amber-500 text-slate-950 text-[10px] sm:text-xs font-black tracking-[0.28em] uppercase shadow-[0_0_16px_rgba(251,191,36,0.9)]">
                        7TH SENSE
                      </span>
                      <span className="text-[10px] sm:text-xs font-bold tracking-[0.22em] text-amber-100 uppercase truncate">
                        {superCutIn.fighterName}
                        {superCutIn.clothLabel ? ` · ${superCutIn.clothLabel}` : ''}
                      </span>
                    </div>

                    <h2
                      className="mt-0.5 font-sanctuary text-3xl sm:text-5xl md:text-6xl font-black tracking-wider text-amber-200 uppercase leading-none"
                      style={{
                        textShadow:
                          '0 0 18px rgba(251,191,36,0.95), 0 3px 10px rgba(0,0,0,0.95)',
                      }}
                    >
                      AWAKENING
                    </h2>

                    <div
                      className="mt-1.5 h-1 w-52 sm:w-80 max-w-full"
                      style={{
                        background: `linear-gradient(${
                          superCutIn.playerIndex === 0 ? '90deg' : '270deg'
                        }, #ffffff, #fde047, #f59e0b, transparent)`,
                      }}
                    />

                    <p className="mt-1 text-xs sm:text-sm font-black tracking-[0.18em] uppercase text-amber-200 truncate max-w-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                      ✦ {superCutIn.moveName}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Bold Angled Anime Super Cut-In Banner with Portrait Slash & Speed Lines */}
        {superCutIn && superCutIn.active && !superCutIn.isAwakening && (
          <div
            key={`${superCutIn.playerIndex}-${superCutIn.moveName}`}
            className={`absolute z-20 inset-x-0 flex justify-center px-2 sm:px-6 ${
              superCutIn.playerIndex === 0
                ? 'animate-cutin-left'
                : 'animate-cutin-right'
            }`}
          >
            <div
              className="relative w-full max-w-5xl bg-gradient-to-r from-slate-950/95 via-[#09122b]/95 to-slate-950/95 border-y-2 px-4 sm:px-8 py-3 sm:py-4 overflow-hidden"
              style={{
                borderColor: superCutIn.cutInColor,
                boxShadow: `0 0 46px ${superCutIn.cutInColor}70, inset 0 0 34px ${superCutIn.cutInColor}28, 0 14px 36px rgba(0,0,0,0.9)`,
              }}
            >
              {/* Animated Manga Speed-Line Backdrop */}
              <div
                className="animate-speedlines absolute inset-0 pointer-events-none opacity-25"
                style={{
                  backgroundImage: `repeating-linear-gradient(180deg, transparent 0px, transparent 6px, ${superCutIn.cutInColor}66 7px, transparent 8px, transparent 15px, rgba(254,240,138,0.45) 16px, transparent 17px)`,
                  backgroundSize: '240px 24px',
                }}
              />
              {/* Radial Cosmo Burst behind Portrait Side */}
              <div
                className="absolute inset-y-0 w-72 sm:w-96 pointer-events-none opacity-45"
                style={{
                  [superCutIn.playerIndex === 0 ? 'left' : 'right']: '-2rem',
                  background: `radial-gradient(circle at center, ${superCutIn.cutInColor}bb 0%, ${superCutIn.cutInColor}22 48%, transparent 74%)`,
                }}
              />
              {/* Animated Light Sweep Across Cut-In */}
              <div
                className="animate-cutin-sweep absolute inset-y-0 w-1/3 pointer-events-none opacity-55"
                style={{
                  background: `linear-gradient(90deg, transparent, #fef08a, ${superCutIn.cutInColor}, transparent)`,
                }}
              />
              {/* Themed Side Accent Glow Bar */}
              <div
                className={`absolute top-0 bottom-0 w-2.5 sm:w-3.5 ${
                  superCutIn.playerIndex === 0 ? 'left-0' : 'right-0'
                }`}
                style={{
                  backgroundColor: superCutIn.cutInColor,
                  boxShadow: `0 0 22px ${superCutIn.cutInColor}`,
                }}
              />

              <div
                className={`relative flex items-center gap-3.5 sm:gap-6 ${
                  superCutIn.playerIndex === 0
                    ? 'flex-row pl-2.5 sm:pl-4'
                    : 'flex-row-reverse pr-2.5 sm:pr-4'
                }`}
              >
                {/* Fighter Portrait Cutout (Zero-VRAM WebP Thumb or Sanctuary Crest) */}
                <div
                  className={`relative shrink-0 w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 overflow-hidden border-2 bg-slate-950/90 flex items-center justify-center ${
                    superCutIn.playerIndex === 0
                      ? 'animate-cutin-portrait-left'
                      : 'animate-cutin-portrait-right'
                  }`}
                  style={{
                    borderColor: superCutIn.cutInColor,
                    boxShadow: `0 0 24px ${superCutIn.cutInColor}85, inset 0 0 18px ${superCutIn.cutInColor}45`,
                  }}
                >
                  <div
                    className="absolute inset-0 opacity-35"
                    style={{
                      background: `radial-gradient(circle at 50% 42%, ${superCutIn.cutInColor}, transparent 72%)`,
                    }}
                  />
                  {superThumbUrl ? (
                    <img
                      src={superThumbUrl}
                      alt={superCutIn.fighterName}
                      className={`relative w-[112%] h-[112%] object-contain object-top drop-shadow-[0_0_12px_rgba(255,255,255,0.65)] ${
                        superCutIn.playerIndex === 1 ? '-scale-x-100' : ''
                      }`}
                    />
                  ) : (
                    <div className="relative flex flex-col items-center justify-center text-center px-1">
                      <span
                        className="font-sanctuary text-3xl sm:text-5xl font-black leading-none drop-shadow-[0_0_14px_rgba(254,240,138,0.9)]"
                        style={{ color: '#fef08a' }}
                      >
                        ✦
                      </span>
                      <span className="mt-1 font-sanctuary text-[9px] sm:text-[11px] font-black tracking-[0.22em] text-amber-100 uppercase">
                        {superCutIn.constellation || superCutIn.fighterName}
                      </span>
                    </div>
                  )}
                </div>

                {/* Move Title, Seventh Sense Overdrive Eyebrow & Battle Quote */}
                <div
                  className={`relative flex-1 min-w-0 flex flex-col ${
                    superCutIn.playerIndex === 0
                      ? 'items-start text-left'
                      : 'items-end text-right'
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 ${
                      superCutIn.playerIndex === 1 ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span
                      className="px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-[0.26em] uppercase text-slate-950"
                      style={{
                        backgroundColor: superCutIn.cutInColor,
                        boxShadow: `0 0 12px ${superCutIn.cutInColor}`,
                      }}
                    >
                      7TH SENSE OVERDRIVE
                    </span>
                    <span className="text-[10px] sm:text-xs font-bold tracking-[0.22em] text-amber-200 uppercase truncate">
                      {superCutIn.fighterName}
                      {superCutIn.clothLabel ? ` · ${superCutIn.clothLabel}` : ''}
                    </span>
                  </div>

                  <h2
                    className="mt-1 font-sanctuary text-2xl sm:text-4xl md:text-5xl font-black tracking-wider text-white uppercase leading-tight drop-shadow-[0_4px_16px_rgba(0,0,0,0.98)]"
                    style={{
                      textShadow: `0 0 22px ${superCutIn.cutInColor}cc, 0 3px 10px rgba(0,0,0,0.95)`,
                    }}
                  >
                    {superCutIn.moveName}
                  </h2>

                  <div
                    className="mt-1.5 h-1.5 w-48 sm:w-80 max-w-full"
                    style={{
                      background: `linear-gradient(${
                        superCutIn.playerIndex === 0 ? '90deg' : '270deg'
                      }, #ffffff, ${superCutIn.cutInColor}, #fef08a, transparent)`,
                    }}
                  />

                  {superCutIn.quote && (
                    <p className="mt-1.5 text-[10px] sm:text-xs font-semibold italic tracking-wide text-sky-100/90 truncate max-w-full drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                      “{superCutIn.quote}”
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Sanctuary Gold & Navy Animated Round / Match / Cosmic Finish Presentation Banners */}
        {bannerText && !(superCutIn && superCutIn.active) && (
          <div
            key={`${bannerVariant ?? 'round'}-${bannerText}`}
            className="relative z-20 flex items-center justify-center"
          >
            {(bannerVariant === 'ko' ||
              bannerVariant === 'cosmic_finish' ||
              bannerVariant === 'perfect') && (
              <div
                aria-hidden="true"
                className={`animate-round-burst pointer-events-none absolute w-48 h-48 sm:w-64 sm:h-64 rounded-full border-4 ${
                  bannerVariant === 'cosmic_finish'
                    ? 'border-amber-300 shadow-[0_0_40px_rgba(251,191,36,0.9)]'
                    : bannerVariant === 'perfect'
                    ? 'border-yellow-200 shadow-[0_0_36px_rgba(250,204,21,0.85)]'
                    : 'border-rose-400 shadow-[0_0_36px_rgba(244,63,94,0.85)]'
                }`}
              />
            )}
            <div
              className={`relative overflow-hidden ${
                bannerVariant === 'cosmic_finish'
                  ? 'animate-banner-ko border-y-2 border-amber-200 bg-gradient-to-r from-slate-950/92 via-[#2b0918]/95 to-slate-950/92 px-10 sm:px-16 py-4 shadow-[0_0_54px_rgba(251,191,36,0.75)]'
                  : bannerVariant === 'fight'
                  ? 'animate-banner-fight border-y-2 border-amber-300 bg-gradient-to-r from-slate-950/90 via-[#0d1b3e]/95 to-slate-950/90 px-10 sm:px-14 py-3.5 shadow-[0_0_32px_rgba(245,158,11,0.55)]'
                  : bannerVariant === 'perfect'
                  ? 'animate-banner-snap border-y-2 border-yellow-300 bg-gradient-to-r from-slate-950/90 via-amber-950/90 to-slate-950/90 px-10 sm:px-14 py-3.5 shadow-[0_0_36px_rgba(250,204,21,0.65)]'
                  : bannerVariant === 'ko'
                  ? 'animate-banner-ko border-y-2 border-amber-400 bg-gradient-to-r from-slate-950/92 via-[#2b0b18]/94 to-slate-950/92 px-10 sm:px-16 py-4 shadow-[0_0_42px_rgba(239,68,68,0.68)]'
                  : 'animate-banner-snap border-y-2 border-amber-400/80 bg-gradient-to-r from-slate-950/88 via-[#0c1836]/92 to-slate-950/88 px-8 sm:px-12 py-3 shadow-[0_0_26px_rgba(245,158,11,0.38)]'
              } flex flex-col items-center text-center`}
            >
              {(bannerVariant === 'ko' || bannerVariant === 'cosmic_finish') && (
                <div
                  className="animate-cutin-sweep absolute inset-y-0 w-1/3 pointer-events-none opacity-60"
                  style={{
                    background:
                      bannerVariant === 'cosmic_finish'
                        ? 'linear-gradient(90deg, transparent, #fef08a, #f59e0b, transparent)'
                        : 'linear-gradient(90deg, transparent, #fde047, #ef4444, transparent)',
                  }}
                />
              )}
              <h2
                className={`relative font-sanctuary font-black tracking-wider ${
                  bannerVariant === 'cosmic_finish'
                    ? 'text-4xl sm:text-6xl md:text-7xl text-amber-200 drop-shadow-[0_0_28px_rgba(251,191,36,0.95)]'
                    : bannerVariant === 'fight'
                    ? 'text-4xl sm:text-6xl md:text-7xl text-amber-300 drop-shadow-[0_4px_20px_rgba(251,191,36,0.9)]'
                    : bannerVariant === 'perfect'
                    ? 'text-4xl sm:text-6xl text-yellow-200 drop-shadow-[0_4px_22px_rgba(250,204,21,0.95)]'
                    : bannerVariant === 'ko'
                    ? 'text-5xl sm:text-6xl md:text-7xl text-amber-200 drop-shadow-[0_4px_24px_rgba(239,68,68,0.92)]'
                    : 'text-3xl sm:text-5xl md:text-6xl text-amber-200 drop-shadow-[0_4px_18px_rgba(245,158,11,0.75)]'
                }`}
              >
                {bannerText}
              </h2>
              {bannerSubtext && (
                <p
                  className={`relative mt-1 text-xs sm:text-sm font-bold tracking-[0.26em] uppercase ${
                    bannerVariant === 'cosmic_finish'
                      ? 'text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                      : 'text-sky-200/95'
                  }`}
                >
                  {bannerSubtext}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="h-1" />
    </div>
  );
};

const AwakeningSpriteCropCanvas: React.FC<{
  fighterId: FighterId;
  clothId?: FighterClothId;
  expandedId?: string;
  mirrored: boolean;
}> = ({ fighterId, clothId = 'v1', expandedId, mirrored }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createRadialGradient(w * 0.5, h * 0.52, 6, w * 0.5, h * 0.52, w * 0.65);
    bg.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    bg.addColorStop(0.55, 'rgba(245, 158, 11, 0.22)');
    bg.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const expandedEntry = getExpandedRosterEntry(expandedId);
    const customKey = resolveCustomSpriteKey(expandedEntry?.id ?? expandedId);
    const baseId: FighterId = expandedEntry ? expandedEntry.baseSprite : fighterId;

    let frame: { canvas: HTMLCanvasElement; width: number; height: number } | null = null;
    if (customKey) {
      frame =
        getCustomSpritePose(customKey, 'A6') ??
        getCustomSpritePose(customKey, 'A0');
    } else if (baseId === 'seiya') {
      const cId = !expandedEntry && isSeiyaClothId(clothId) ? clothId : 'v1';
      frame = getSeiyaPose('A6', cId) ?? getSeiyaPose('A0', cId);
    } else if (baseId === 'shiryu') {
      const cId = !expandedEntry && isShiryuClothId(clothId) ? clothId : 'v1';
      frame = getShiryuPose('A6', cId) ?? getShiryuPose('A0', cId);
    } else if (baseId === 'hyoga') {
      const cId = !expandedEntry && isHyogaClothId(clothId) ? clothId : 'v1';
      frame = getHyogaPose('A6', cId) ?? getHyogaPose('A0', cId);
    } else {
      const cId = !expandedEntry && isShunClothId(clothId) ? clothId : 'v1';
      frame = getShunPose('A6', cId) ?? getShunPose('A0', cId);
    }

    if (frame && expandedEntry && !customKey) {
      frame = getExpandedRecoloredFrame(
        expandedEntry.id,
        frame as Parameters<typeof getExpandedRecoloredFrame>[1]
      );
    }

    if (!frame || frame.canvas.width === 0 || frame.canvas.height === 0) {
      return;
    }

    // Crop cleanly to the head and upper torso region (~58% top height) of the existing sprite frame
    const sw = frame.canvas.width;
    const sh = frame.canvas.height;
    const cropH = Math.max(1, Math.round(sh * 0.58));
    const cropW = Math.max(1, Math.round(sw * 0.86));
    const sx = Math.round((sw - cropW) * 0.5);
    const sy = 0;

    const scale = Math.max(w / cropW, h / cropH) * 1.06;
    const dw = cropW * scale;
    const dh = cropH * scale;
    const dx = (w - dw) * 0.5;
    const dy = (h - dh) * 0.22;

    ctx.save();
    if (mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.shadowColor = 'rgba(251, 191, 36, 0.85)';
    ctx.shadowBlur = 14;
    try {
      ctx.drawImage(frame.canvas, sx, sy, cropW, cropH, dx, dy, dw, dh);
    } catch {
      // Ignore transient canvas eviction
    }
    ctx.restore();
  }, [fighterId, clothId, expandedId, mirrored]);

  return (
    <canvas
      ref={canvasRef}
      width={192}
      height={148}
      className="relative w-full h-full block object-cover"
    />
  );
};

const RoundStars: React.FC<{
  won: number;
  total?: number;
  align: 'left' | 'right';
  showMatchPoint?: boolean;
}> = ({ won, total = 2, align, showMatchPoint = true }) => {
  const prevWonRef = useRef(won);
  const newlyWonIdx = won > prevWonRef.current ? won - 1 : -1;

  useEffect(() => {
    prevWonRef.current = won;
  }, [won]);

  const effectiveTotal = Math.max(2, total);
  const isMatchPoint = showMatchPoint && won === effectiveTotal - 1;
  const stars = Array.from({ length: effectiveTotal }, (_, i) => i);
  const ordered = align === 'right' ? [...stars].reverse() : stars;

  return (
    <div
      className={`shrink-0 flex items-center gap-1.5 ${
        align === 'left' ? 'flex-row-reverse' : 'flex-row'
      }`}
      aria-label={`Rounds won: ${won} of ${effectiveTotal}${isMatchPoint ? ' (Match Point)' : ''}`}
    >
      {isMatchPoint && (
        <span className="hidden md:inline font-mono text-[9px] font-black tracking-[0.16em] text-amber-300 uppercase drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] whitespace-nowrap">
          MATCH POINT
        </span>
      )}
      <div className="flex items-center gap-1.5">
        {ordered.map((idx) => {
          const active = idx < won;
          const justEarned = active && idx === newlyWonIdx;
          return (
            <span
              key={idx}
              className={`inline-block w-2.5 h-2.5 sm:w-3 sm:h-3 rotate-45 border ${
                justEarned ? 'animate-round-gem-pop' : ''
              } ${
                active
                  ? 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                  : 'bg-slate-900/80 border-slate-500/70'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
};
