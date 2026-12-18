import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  ensureCustomSpriteSheetLoaded,
  getCustomSpritePose,
  getCustomSpriteThumbnailUrl,
  isCustomSpriteSheetReady,
  resolveCustomSpriteKey,
  subscribeCustomSpriteReady,
} from '../game/customFighterSprites';
import {
  getExpandedRecoloredFrame,
  getExpandedRosterEntry,
  resolveFighterConfigForId,
} from '../game/expandedRoster';
import { FIGHTERS } from '../game/fighters';
import { renderCelFighterPreview } from '../game/fighterRenderer';
import {
  getHyogaClothConfig,
  HYOGA_CLOTH_LIST,
  isHyogaClothId,
} from '../game/hyogaCloths';
import {
  ensureHyogaSpriteSheetLoaded,
  getHyogaPose,
  isHyogaSpriteSheetReady,
  preloadHyogaCloth,
  subscribeHyogaSpriteReady,
} from '../game/hyogaSpriteSheet';
import {
  getSeiyaClothConfig,
  isSeiyaClothId,
  SEIYA_CLOTH_LIST,
} from '../game/seiyaCloths';
import {
  ensureSeiyaSpriteSheetLoaded,
  getSeiyaSpriteFrame,
  isSeiyaSpriteSheetReady,
  preloadSeiyaCloth,
  subscribeSeiyaSpriteReady,
} from '../game/seiyaSpriteSheet';
import {
  getShiryuClothConfig,
  isShiryuClothId,
  SHIRYU_CLOTH_LIST,
} from '../game/shiryuCloths';
import {
  ensureShiryuSpriteSheetLoaded,
  getShiryuPose,
  isShiryuSpriteSheetReady,
  preloadShiryuCloth,
  subscribeShiryuSpriteReady,
} from '../game/shiryuSpriteSheet';
import {
  getShunClothConfig,
  isShunClothId,
  SHUN_CLOTH_LIST,
} from '../game/shunCloths';
import {
  ensureShunSpriteSheetLoaded,
  getShunPose,
  isShunSpriteSheetReady,
  preloadShunCloth,
  subscribeShunSpriteReady,
} from '../game/shunSpriteSheet';
import { FighterClothId, FighterId } from '../game/types';

export const CLOTH_STORY_TOKEN_MAP: Record<string, Record<string, string>> = {
  seiya: {
    v2_v3: 'seiya_v2',
    odin: 'seiya_odin_robe',
    sagittarius: 'seiya_gold_sagittarius',
    divine: 'seiya_divine_cloth',
    olympus: 'seiya_olympus_armor',
    black_pegasus: 'black_pegasus',
  },
  shiryu: {
    v2: 'shiryu_v2',
    v3: 'shiryu_v3',
    libra: 'shiryu_gold_libra',
    divine: 'shiryu_divine_cloth',
    god: 'shiryu_olympus_armor',
    surplice: 'black_dragon',
  },
  hyoga: {
    v2: 'hyoga_v2',
    v3: 'hyoga_v3',
    aquarius: 'hyoga_gold_aquarius',
    divine: 'hyoga_divine_cloth',
    olympus: 'hyoga_olympus_armor',
    black_swan: 'black_swan',
  },
  shun: {
    v2: 'shun_v2',
    v3: 'shun_v3',
    pisces: 'shun_gold_pisces',
    divine: 'shun_divine_cloth',
    olympus: 'shun_olympus_armor',
    black_andromeda: 'black_andromeda',
  },
};

export interface SimpleClothOption {
  id: FighterClothId;
  shortLabel: string;
  name: string;
  swatchArmor: string;
  swatchCloth: string;
  cosmoGlow: string;
}

export function getClothOptionsForBase(baseId: FighterId): SimpleClothOption[] {
  if (baseId === 'seiya') {
    return SEIYA_CLOTH_LIST.map((c) => ({
      id: c.id,
      shortLabel: c.shortLabel,
      name: c.name,
      swatchArmor: c.swatchArmor,
      swatchCloth: c.swatchCloth,
      cosmoGlow: c.cosmoGlow,
    }));
  }
  if (baseId === 'shiryu') {
    return SHIRYU_CLOTH_LIST.map((c) => ({
      id: c.id,
      shortLabel: c.shortLabel,
      name: c.name,
      swatchArmor: c.swatchArmor,
      swatchCloth: c.swatchCloth,
      cosmoGlow: c.cosmoGlow,
    }));
  }
  if (baseId === 'hyoga') {
    return HYOGA_CLOTH_LIST.map((c) => ({
      id: c.id,
      shortLabel: c.shortLabel,
      name: c.name,
      swatchArmor: c.swatchArmor,
      swatchCloth: c.swatchCloth,
      cosmoGlow: c.cosmoGlow,
    }));
  }
  return SHUN_CLOTH_LIST.map((c) => ({
    id: c.id,
    shortLabel: c.shortLabel,
    name: c.name,
    swatchArmor: c.swatchArmor,
    swatchCloth: c.swatchCloth,
    cosmoGlow: c.cosmoGlow,
  }));
}

export function preloadClothForBase(baseId: FighterId, clothId: FighterClothId): void {
  if (baseId === 'seiya' && isSeiyaClothId(clothId)) preloadSeiyaCloth(clothId);
  else if (baseId === 'shiryu' && isShiryuClothId(clothId)) preloadShiryuCloth(clothId);
  else if (baseId === 'hyoga' && isHyogaClothId(clothId)) preloadHyogaCloth(clothId);
  else if (baseId === 'shun' && isShunClothId(clothId)) preloadShunCloth(clothId);
}

interface FighterSpriteCanvasProps {
  fighterId: FighterId;
  clothId?: FighterClothId;
  expandedId?: string;
  mirrored?: boolean;
  locked?: boolean;
  size?: number;
  thumbnailOnly?: boolean;
  className?: string;
}

export const FighterSpriteCanvas: React.FC<FighterSpriteCanvasProps> = ({
  fighterId,
  clothId = 'v1',
  expandedId,
  mirrored = false,
  locked = false,
  size = 160,
  thumbnailOnly = false,
  className = '',
}) => {
  const expandedEntry = getExpandedRosterEntry(expandedId);
  const customKey = resolveCustomSpriteKey(expandedEntry?.id ?? expandedId);
  const useStaticThumb = Boolean(customKey) && (thumbnailOnly || size <= 96);
  const baseId = expandedEntry ? expandedEntry.baseSprite : fighterId;
  const isSeiya = baseId === 'seiya';
  const isShiryu = baseId === 'shiryu';
  const isHyoga = baseId === 'hyoga';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const checkReady = () =>
    useStaticThumb
      ? true
      : customKey
      ? isCustomSpriteSheetReady(customKey)
      : isSeiya
      ? isSeiyaSpriteSheetReady()
      : isShiryu
      ? isShiryuSpriteSheetReady()
      : isHyoga
      ? isHyogaSpriteSheetReady()
      : isShunSpriteSheetReady();

  const [spriteReady, setSpriteReady] = useState<boolean>(checkReady);

  useEffect(() => {
    if (useStaticThumb) {
      setSpriteReady(true);
      return;
    }
    setSpriteReady(checkReady());
    if (customKey) {
      void ensureCustomSpriteSheetLoaded(customKey);
      return subscribeCustomSpriteReady(customKey, () => setSpriteReady(true));
    }
    if (isSeiya) {
      void ensureSeiyaSpriteSheetLoaded();
      return subscribeSeiyaSpriteReady(() => setSpriteReady(true));
    }
    if (isShiryu) {
      void ensureShiryuSpriteSheetLoaded();
      return subscribeShiryuSpriteReady(() => setSpriteReady(true));
    }
    if (isHyoga) {
      void ensureHyogaSpriteSheetLoaded();
      return subscribeHyogaSpriteReady(() => setSpriteReady(true));
    }
    void ensureShunSpriteSheetLoaded();
    return subscribeShunSpriteReady(() => setSpriteReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseId, customKey, useStaticThumb]);

  useEffect(() => {
    if (useStaticThumb) return;
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const fighter = expandedEntry
      ? resolveFighterConfigForId(baseId, expandedEntry.id)
      : FIGHTERS[baseId];

    if (!spriteReady) {
      if (!locked) {
        renderCelFighterPreview(ctx, fighter, w, h);
      }
      return;
    }

    const seiyaId = isSeiyaClothId(clothId) ? clothId : 'v1';
    const shiryuId = isShiryuClothId(clothId) ? clothId : 'v1';
    const hyogaId = isHyogaClothId(clothId) ? clothId : 'v1';
    const shunId = isShunClothId(clothId) ? clothId : 'v1';

    let frame: {
      canvas: HTMLCanvasElement;
      width: number;
      height: number;
    } | null = customKey
      ? getCustomSpritePose(customKey, 'A0')
      : expandedEntry
      ? isSeiya
        ? getSeiyaSpriteFrame(0, 'v1')
        : isShiryu
        ? getShiryuPose('A0', 'v1')
        : isHyoga
        ? getHyogaPose('A0', 'v1')
        : getShunPose('A0', 'v1')
      : isSeiya
      ? getSeiyaSpriteFrame(0, seiyaId)
      : isShiryu
      ? getShiryuPose('A0', shiryuId)
      : isHyoga
      ? getHyogaPose('A0', hyogaId)
      : getShunPose('A0', shunId);

    if (frame && expandedEntry && !customKey) {
      frame = getExpandedRecoloredFrame(
        expandedEntry.id,
        frame as Parameters<typeof getExpandedRecoloredFrame>[1]
      );
    }

    const hasLoadedFrame = Boolean(
      frame && frame.canvas && frame.canvas.width > 0 && frame.canvas.height > 0
    );

    if (!hasLoadedFrame || !frame) {
      if (!locked) {
        renderCelFighterPreview(ctx, fighter, w, h);
      }
      return;
    }

    const seiyaCloth = !expandedEntry && isSeiya ? getSeiyaClothConfig(seiyaId) : null;
    const shiryuCloth = !expandedEntry && isShiryu ? getShiryuClothConfig(shiryuId) : null;
    const hyogaCloth = !expandedEntry && isHyoga ? getHyogaClothConfig(hyogaId) : null;
    const shunCloth =
      !expandedEntry && !isSeiya && !isShiryu && !isHyoga
        ? getShunClothConfig(shunId)
        : null;

    const glowColor =
      expandedEntry?.cosmoGlow ??
      seiyaCloth?.cosmoGlow ??
      shiryuCloth?.cosmoGlow ??
      hyogaCloth?.cosmoGlow ??
      shunCloth?.cosmoGlow ??
      fighter.palette.cosmoGlow;

    if (!locked) {
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.56, 6, w * 0.5, h * 0.56, w * 0.48);
      bg.addColorStop(0, `${glowColor}44`);
      bg.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.save();
    if (mirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    if (locked) {
      ctx.filter = 'brightness(0.1) contrast(1.4)';
    } else if (!customKey) {
      const overlayTag =
        expandedEntry?.overlay ??
        seiyaCloth?.overlay ??
        shiryuCloth?.overlay ??
        hyogaCloth?.overlay ??
        shunCloth?.overlay ??
        'none';
      const sc = w / 128;

      if (overlayTag === 'cape') {
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 1.5 * sc;
        ctx.beginPath();
        ctx.moveTo(48 * sc, 38 * sc);
        ctx.quadraticCurveTo(22 * sc, 74 * sc, 14 * sc, 118 * sc);
        ctx.lineTo(54 * sc, 114 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (overlayTag.startsWith('wings')) {
        ctx.save();
        ctx.translate(48 * sc, 52 * sc);
        ctx.fillStyle =
          overlayTag === 'wings_gold' || overlayTag === 'wings_dragon_god'
            ? '#F1C40F'
            : overlayTag === 'wings_dragon_surplice'
            ? '#312e81'
            : '#f8fafc';
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 1.2 * sc;
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate(-0.6 + i * 0.35);
          ctx.beginPath();
          ctx.moveTo(0, -4 * sc);
          ctx.quadraticCurveTo(-24 * sc, -10 * sc, (-44 + i * 5) * sc, 0);
          ctx.quadraticCurveTo(-24 * sc, 8 * sc, 0, 4 * sc);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      } else if (overlayTag === 'libra_shields') {
        ctx.save();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.4 * sc;
        ctx.beginPath();
        ctx.ellipse(36 * sc, 46 * sc, 12 * sc, 16 * sc, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (frame.canvas.width > 0 && frame.canvas.height > 0) {
      const pad = w * 0.05;
      const fitScale = Math.min(
        (w - pad * 2) / frame.width,
        (h - pad * 2) / frame.height
      );
      const dw = frame.width * fitScale;
      const dh = frame.height * fitScale;
      try {
        ctx.drawImage(frame.canvas, (w - dw) / 2, h - dh - 2, dw, dh);
      } catch {
        // Ignore if backing canvas was evicted mid-render
      }
    }
    ctx.restore();
  }, [baseId, clothId, customKey, expandedEntry, mirrored, locked, spriteReady, isSeiya, isShiryu, isHyoga, size, useStaticThumb]);

  if (useStaticThumb && customKey) {
    const glowColor = expandedEntry?.cosmoGlow ?? FIGHTERS[baseId].palette.cosmoGlow;
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden shrink-0 pointer-events-none ${className}`}
        style={
          !locked
            ? {
                background: `radial-gradient(circle at 50% 56%, ${glowColor}38 0%, rgba(15, 23, 42, 0) 72%)`,
              }
            : undefined
        }
      >
        <img
          src={getCustomSpriteThumbnailUrl(customKey)}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          aria-hidden={locked}
          className={`w-full h-full block object-contain select-none ${
            mirrored ? '-scale-x-100' : ''
          }`}
          style={locked ? { filter: 'brightness(0.1) contrast(1.4)' } : undefined}
        />
        {locked && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-6 h-6 rounded-full bg-slate-950/85 border border-slate-600/80 flex items-center justify-center shadow">
              <Lock className="w-3.5 h-3.5 text-slate-300" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden shrink-0 pointer-events-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        aria-hidden={locked}
        className="w-full h-full block object-contain"
      />
      {locked && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-6 h-6 rounded-full bg-slate-950/85 border border-slate-600/80 flex items-center justify-center shadow">
            <Lock className="w-3.5 h-3.5 text-slate-300" />
          </div>
        </div>
      )}
    </div>
  );
};
