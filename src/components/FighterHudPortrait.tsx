import React, { useEffect, useRef, useState } from 'react';
import {
  getCustomSpritePose,
  getCustomSpriteThumbnailUrl,
  isCustomSpriteSheetReady,
  resolveCustomSpriteKey,
} from '../game/customFighterSprites';
import {
  getExpandedRecoloredFrame,
  getExpandedRosterEntry,
} from '../game/expandedRoster';
import { getHyogaPose, isHyogaSpriteSheetReady } from '../game/hyogaSpriteSheet';
import { isHyogaClothId } from '../game/hyogaCloths';
import { getSeiyaPose, isSeiyaSpriteSheetReady } from '../game/seiyaSpriteSheet';
import { isSeiyaClothId } from '../game/seiyaCloths';
import { getShiryuPose, isShiryuSpriteSheetReady } from '../game/shiryuSpriteSheet';
import { isShiryuClothId } from '../game/shiryuCloths';
import { getShunPose, isShunSpriteSheetReady } from '../game/shunSpriteSheet';
import { isShunClothId } from '../game/shunCloths';
import { FighterClothId, FighterId } from '../game/types';

export type HudPortraitMood = 'normal' | 'hurt' | 'awakening' | 'ko';

interface FighterHudPortraitProps {
  fighterId: FighterId;
  clothId?: FighterClothId;
  expandedId?: string;
  name: string;
  constellation: string;
  cosmoColor: string;
  side: 'left' | 'right';
  mood?: HudPortraitMood;
  danger?: boolean;
  size?: 'hud' | 'drawer';
  onClick?: () => void;
  title?: string;
}

function resolvePortraitFrame(
  fighterId: FighterId,
  clothId: FighterClothId | undefined,
  expandedId: string | undefined,
  poseKey: 'A0' | 'A7'
): { canvas: HTMLCanvasElement; width: number; height: number } | null {
  const expandedEntry = getExpandedRosterEntry(expandedId);
  const customKey = resolveCustomSpriteKey(expandedEntry?.id ?? expandedId);
  const baseId: FighterId = expandedEntry ? expandedEntry.baseSprite : fighterId;

  let frame: { canvas: HTMLCanvasElement; width: number; height: number } | null = null;
  if (customKey) {
    if (!isCustomSpriteSheetReady(customKey)) return null;
    frame =
      getCustomSpritePose(customKey, poseKey) ??
      getCustomSpritePose(customKey, 'A0');
  } else if (baseId === 'seiya') {
    const cId = !expandedEntry && isSeiyaClothId(clothId) ? clothId : 'v1';
    if (!isSeiyaSpriteSheetReady()) return null;
    frame = getSeiyaPose(poseKey, cId) ?? getSeiyaPose('A0', cId);
  } else if (baseId === 'shiryu') {
    const cId = !expandedEntry && isShiryuClothId(clothId) ? clothId : 'v1';
    if (!isShiryuSpriteSheetReady()) return null;
    frame = getShiryuPose(poseKey, cId) ?? getShiryuPose('A0', cId);
  } else if (baseId === 'hyoga') {
    const cId = !expandedEntry && isHyogaClothId(clothId) ? clothId : 'v1';
    if (!isHyogaSpriteSheetReady()) return null;
    frame = getHyogaPose(poseKey, cId) ?? getHyogaPose('A0', cId);
  } else {
    const cId = !expandedEntry && isShunClothId(clothId) ? clothId : 'v1';
    if (!isShunSpriteSheetReady()) return null;
    frame = getShunPose(poseKey, cId) ?? getShunPose('A0', cId);
  }

  if (frame && expandedEntry && !customKey) {
    frame = getExpandedRecoloredFrame(
      expandedEntry.id,
      frame as Parameters<typeof getExpandedRecoloredFrame>[1]
    );
  }

  if (!frame || frame.canvas.width === 0 || frame.canvas.height === 0) {
    return null;
  }
  return frame;
}

const FighterHudPortraitInner: React.FC<FighterHudPortraitProps> = ({
  fighterId,
  clothId,
  expandedId,
  name,
  constellation,
  cosmoColor,
  side,
  mood = 'normal',
  danger = false,
  size = 'hud',
  onClick,
  title,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasCanvasFrame, setHasCanvasFrame] = useState(false);

  const expandedEntry = getExpandedRosterEntry(expandedId);
  const customKey = resolveCustomSpriteKey(expandedEntry?.id ?? expandedId);
  const thumbUrl = customKey ? getCustomSpriteThumbnailUrl(customKey) : null;
  const poseKey: 'A0' | 'A7' = mood === 'hurt' || mood === 'ko' ? 'A7' : 'A0';
  const mirrored = side === 'right';

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | null = null;
    let attempts = 0;

    const drawPortrait = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const frame = resolvePortraitFrame(fighterId, clothId, expandedId, poseKey);
      if (!frame) {
        setHasCanvasFrame(false);
        if (attempts < 14) {
          attempts++;
          retryTimer = window.setTimeout(drawPortrait, 140);
        }
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric cosmo glow behind the cropped bust
      const bg = ctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        4,
        w * 0.5,
        h * 0.5,
        w * 0.68
      );
      if (mood === 'awakening') {
        bg.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
        bg.addColorStop(0.55, 'rgba(245, 158, 11, 0.24)');
        bg.addColorStop(1, 'rgba(2, 6, 23, 0)');
      } else if (mood === 'hurt' || danger) {
        bg.addColorStop(0, 'rgba(248, 113, 113, 0.36)');
        bg.addColorStop(0.6, 'rgba(127, 29, 29, 0.16)');
        bg.addColorStop(1, 'rgba(2, 6, 23, 0)');
      } else {
        bg.addColorStop(0, `${cosmoColor}55`);
        bg.addColorStop(0.62, `${cosmoColor}18`);
        bg.addColorStop(1, 'rgba(2, 6, 23, 0)');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Crop head and upper torso (~54% height, 80% centered width)
      const sw = frame.canvas.width;
      const sh = frame.canvas.height;
      const cropH = Math.max(1, Math.round(sh * 0.54));
      const cropW = Math.max(1, Math.round(sw * 0.8));
      const sx = Math.round((sw - cropW) * 0.5);
      const sy = 0;

      const scale = Math.max(w / cropW, h / cropH) * 1.06;
      const dw = cropW * scale;
      const dh = cropH * scale;
      const dx = (w - dw) * 0.5;
      const dy = (h - dh) * 0.14;

      ctx.save();
      if (mirrored) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      try {
        ctx.drawImage(frame.canvas, sx, sy, cropW, cropH, dx, dy, dw, dh);
        setHasCanvasFrame(true);
      } catch {
        setHasCanvasFrame(false);
      }
      ctx.restore();
    };

    drawPortrait();

    return () => {
      cancelled = true;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
    };
  }, [fighterId, clothId, expandedId, poseKey, mirrored, mood, danger, cosmoColor]);

  const borderClass =
    mood === 'ko'
      ? 'border-slate-600/80'
      : mood === 'hurt'
      ? 'border-rose-400'
      : mood === 'awakening'
      ? 'border-amber-200 animate-awakening-aura'
      : danger
      ? 'border-red-400/90'
      : side === 'left'
      ? 'border-amber-400/75'
      : 'border-amber-400/75';

  const cornerAccent =
    side === 'left'
      ? 'bg-sky-400/90'
      : 'bg-emerald-400/90';

  const sizeClass =
    size === 'drawer'
      ? 'w-14 h-14 sm:w-16 sm:h-16'
      : 'w-11 h-11 sm:w-14 sm:h-14 md:w-[62px] md:h-[62px]';

  const content = (
    <>
      {/* Subtle dark metallic interior */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-slate-900/95 via-slate-950/95 to-black"
        aria-hidden="true"
      />

      {/* Cropped bust canvas from active fighter sprite */}
      <canvas
        ref={canvasRef}
        width={112}
        height={112}
        className={`relative w-full h-full block object-cover transition-opacity duration-150 ${
          hasCanvasFrame ? 'opacity-100' : 'opacity-0'
        } ${mood === 'ko' ? 'grayscale opacity-50' : ''}`}
      />

      {/* Instant fallback thumbnail or constellation monogram before canvas decode */}
      {!hasCanvasFrame && (
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className={`w-[120%] h-[120%] object-cover object-top select-none ${
                mirrored ? '-scale-x-100' : ''
              } ${mood === 'ko' ? 'grayscale opacity-50' : ''}`}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-1">
              <span
                className="font-sanctuary text-lg sm:text-xl font-black leading-none"
                style={{ color: cosmoColor }}
              >
                {name.slice(0, 1).toUpperCase()}
              </span>
              <span className="mt-0.5 text-[7px] font-bold tracking-wider uppercase text-amber-200/80 truncate max-w-full">
                {constellation.slice(0, 6)}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Subtle corner side mark */}
      <span
        className={`absolute top-0 ${
          side === 'left' ? 'left-0' : 'right-0'
        } w-2 h-0.5 ${cornerAccent}`}
        aria-hidden="true"
      />
      <span
        className={`absolute top-0 ${
          side === 'left' ? 'left-0' : 'right-0'
        } w-0.5 h-2 ${cornerAccent}`}
        aria-hidden="true"
      />

      {/* Non-hue-only state text overlays */}
      {mood === 'ko' && (
        <div className="absolute inset-0 bg-slate-950/65 flex items-center justify-center">
          <span className="font-sanctuary text-[11px] sm:text-xs font-black tracking-widest text-rose-300">
            K.O.
          </span>
        </div>
      )}

      {mood === 'awakening' && size === 'hud' && (
        <div className="absolute inset-x-0 bottom-0 bg-slate-950/85 border-t border-amber-300/70 py-0.5 text-center">
          <span className="block text-[8px] font-black tracking-widest text-amber-200 leading-none">
            7TH
          </span>
        </div>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title ?? `Open ${name} Command List`}
        aria-label={title ?? `Open ${name} Command List`}
        className={`pointer-events-auto relative shrink-0 ${sizeClass} overflow-hidden border ${borderClass} bg-slate-950 shadow-[0_2px_12px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-95 transition-transform ${
          mood === 'hurt' ? 'translate-y-[1px]' : ''
        }`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`relative shrink-0 ${sizeClass} overflow-hidden border ${borderClass} bg-slate-950 shadow-[0_2px_10px_rgba(0,0,0,0.7)]`}
      aria-hidden="true"
    >
      {content}
    </div>
  );
};

export const FighterHudPortrait = React.memo(FighterHudPortraitInner);
