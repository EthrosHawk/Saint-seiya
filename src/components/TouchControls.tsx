import React, { useCallback, useRef, useState } from 'react';
import { RawInputState } from '../game/types';

interface TouchControlsProps {
  onTouchChange: (partial: Partial<RawInputState>) => void;
  gamepadActive: boolean;
  touchMode?: 'auto' | 'always' | 'off';
  awakeningReady?: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onTouchChange,
  gamepadActive,
  touchMode = 'auto',
  awakeningReady = false,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activeStickPointer = useRef<number | null>(null);
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stickPressed, setStickPressed] = useState(false);
  const [activeDirs, setActiveDirs] = useState({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [pressedButtons, setPressedButtons] = useState({
    lp: false,
    hp: false,
    lk: false,
    hk: false,
    ultimate: false,
  });
  const [touchOverrideVisible, setTouchOverrideVisible] = useState(false);

  const updateStickFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = stickRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxRadius = rect.width * 0.35;

      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > maxRadius) {
        const scale = maxRadius / dist;
        dx *= scale;
        dy *= scale;
      }

      setKnobPos({ x: dx, y: dy });

      const deadzone = rect.width * 0.14;
      let up = false;
      let down = false;
      let left = false;
      let right = false;

      if (dist >= deadzone) {
        const angle = Math.atan2(dy, dx);
        const deg = (angle * 180) / Math.PI;
        if (deg > -157.5 && deg < -22.5) up = true;
        if (deg > 22.5 && deg < 157.5) down = true;
        if (deg > -67.5 && deg < 67.5) right = true;
        if (deg > 112.5 || deg < -112.5) left = true;
      }

      setActiveDirs({ up, down, left, right });
      onTouchChange({ up, down, left, right });
    },
    [onTouchChange]
  );

  const releaseStick = useCallback(() => {
    activeStickPointer.current = null;
    setStickPressed(false);
    setKnobPos({ x: 0, y: 0 });
    setActiveDirs({ up: false, down: false, left: false, right: false });
    onTouchChange({ up: false, down: false, left: false, right: false });
  }, [onTouchChange]);

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setTouchOverrideVisible(true);
    setStickPressed(true);
    activeStickPointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeStickPointer.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeStickPointer.current !== e.pointerId) return;
    e.preventDefault();
    releaseStick();
  };

  const bindAttackButton = (key: 'lp' | 'hp' | 'lk' | 'hk' | 'ultimate') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setTouchOverrideVisible(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      setPressedButtons((prev) => ({ ...prev, [key]: true }));
      onTouchChange({ [key]: true });
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setPressedButtons((prev) => ({ ...prev, [key]: false }));
      onTouchChange({ [key]: false });
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setPressedButtons((prev) => ({ ...prev, [key]: false }));
      onTouchChange({ [key]: false });
    },
  });

  const dimmedByGamepad =
    touchMode !== 'always' && gamepadActive && !touchOverrideVisible;
  const idleOpacity =
    touchMode === 'always'
      ? 'opacity-70'
      : dimmedByGamepad
      ? 'opacity-20'
      : 'opacity-40';

  if (touchMode === 'off') {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 flex items-end justify-between p-2 sm:p-3">
      {/* Left Edge: Compact Translucent 8-Way Virtual Joystick */}
      <div
        ref={stickRef}
        onPointerDown={handleStickPointerDown}
        onPointerMove={handleStickPointerMove}
        onPointerUp={handleStickPointerUp}
        onPointerCancel={handleStickPointerUp}
        role="application"
        aria-label="8-way Virtual Joystick"
        className={`pointer-events-auto touch-none relative w-20 h-20 sm:w-26 sm:h-26 rounded-full bg-slate-950/60 border border-amber-300/45 will-change-transform flex items-center justify-center shadow-[0_2px_14px_rgba(0,0,0,0.55)] transition-opacity duration-150 ${
          stickPressed ? 'opacity-85' : idleOpacity
        }`}
      >
        <div className="absolute inset-1.5 rounded-full border border-white/15" />
        <span
          className={`absolute top-1 text-[8px] font-bold ${
            activeDirs.up ? 'text-amber-300' : 'text-slate-300/60'
          }`}
        >
          ▲
        </span>
        <span
          className={`absolute bottom-1 text-[8px] font-bold ${
            activeDirs.down ? 'text-amber-300' : 'text-slate-300/60'
          }`}
        >
          ▼
        </span>
        <span
          className={`absolute left-1.5 text-[8px] font-bold ${
            activeDirs.left ? 'text-amber-300' : 'text-slate-300/60'
          }`}
        >
          ◀
        </span>
        <span
          className={`absolute right-1.5 text-[8px] font-bold ${
            activeDirs.right ? 'text-amber-300' : 'text-slate-300/60'
          }`}
        >
          ▶
        </span>

        {/* Compact Joystick Knob */}
        <div
          className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 border border-white/75 shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
          style={{
            transform: `translate3d(${knobPos.x}px, ${knobPos.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Edge: Compact 7th Sense Awakening Trigger + 4 Action Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <button
          type="button"
          {...bindAttackButton('ultimate')}
          aria-label="7th Sense Awakening Ultimate"
          className={`touch-none px-2.5 h-7 sm:h-8 rounded-full border font-black text-[10px] tracking-wider uppercase flex items-center justify-center gap-1 will-change-transform transition-all ${
            pressedButtons.ultimate
              ? 'opacity-100 scale-95 bg-white text-slate-950 border-amber-200 shadow-[0_0_20px_rgba(254,240,138,0.95)]'
              : awakeningReady
              ? 'opacity-95 animate-awakening-aura bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 text-slate-950 border-white'
              : `${idleOpacity} bg-slate-950/55 text-amber-200/70 border-amber-400/35`
          }`}
        >
          <span>✦ 7TH</span>
          <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline text-[8px] font-bold opacity-75">
            L
          </span>
        </button>

        <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
          <button
            type="button"
            {...bindAttackButton('lp')}
            aria-label="Light Punch"
            className={`touch-none w-10 h-10 sm:w-11 sm:h-11 rounded-full border font-bold text-[11px] sm:text-xs tracking-wide flex flex-col items-center justify-center will-change-transform transition-all ${
              pressedButtons.lp
                ? 'opacity-90 scale-90 bg-sky-400 text-slate-950 border-white shadow-[0_0_16px_rgba(56,189,248,0.85)]'
                : `${idleOpacity} bg-slate-950/60 text-sky-200 border-sky-300/60`
            }`}
          >
            <span>LP</span>
            <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline text-[8px] font-normal opacity-55 leading-none">
              U
            </span>
          </button>

          <button
            type="button"
            {...bindAttackButton('hp')}
            aria-label="Heavy Punch"
            className={`touch-none w-10 h-10 sm:w-11 sm:h-11 rounded-full border font-bold text-[11px] sm:text-xs tracking-wide flex flex-col items-center justify-center will-change-transform transition-all ${
              pressedButtons.hp
                ? 'opacity-90 scale-90 bg-amber-400 text-slate-950 border-white shadow-[0_0_16px_rgba(251,191,36,0.85)]'
                : `${idleOpacity} bg-slate-950/60 text-amber-200 border-amber-300/65`
            }`}
          >
            <span>HP</span>
            <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline text-[8px] font-normal opacity-55 leading-none">
              I
            </span>
          </button>

          <button
            type="button"
            {...bindAttackButton('lk')}
            aria-label="Light Kick"
            className={`touch-none w-10 h-10 sm:w-11 sm:h-11 rounded-full border font-bold text-[11px] sm:text-xs tracking-wide flex flex-col items-center justify-center will-change-transform transition-all ${
              pressedButtons.lk
                ? 'opacity-90 scale-90 bg-emerald-400 text-slate-950 border-white shadow-[0_0_16px_rgba(52,211,153,0.85)]'
                : `${idleOpacity} bg-slate-950/60 text-emerald-200 border-emerald-300/60`
            }`}
          >
            <span>LK</span>
            <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline text-[8px] font-normal opacity-55 leading-none">
              J
            </span>
          </button>

          <button
            type="button"
            {...bindAttackButton('hk')}
            aria-label="Heavy Kick"
            className={`touch-none w-10 h-10 sm:w-11 sm:h-11 rounded-full border font-bold text-[11px] sm:text-xs tracking-wide flex flex-col items-center justify-center will-change-transform transition-all ${
              pressedButtons.hk
                ? 'opacity-90 scale-90 bg-rose-400 text-slate-950 border-white shadow-[0_0_16px_rgba(251,113,133,0.85)]'
                : `${idleOpacity} bg-slate-950/60 text-rose-200 border-rose-300/65`
            }`}
          >
            <span>HK</span>
            <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline text-[8px] font-normal opacity-55 leading-none">
              K
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
