import {
  AttackButton,
  InputHistoryFrame,
  MotionInput,
  NumpadDirection,
  RawInputState,
} from './types';

export const INPUT_BUFFER_SIZE = 30;

export function emptyRawInput(): RawInputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    lp: false,
    hp: false,
    lk: false,
    hk: false,
    pause: false,
    ultimate: false,
  };
}

/**
 * Converts world-space directional inputs into facing-relative Street Fighter numpad notation:
 * 7 8 9 (Up-Back, Up, Up-Forward)
 * 4 5 6 (Back, Neutral, Forward)
 * 1 2 3 (Down-Back, Down, Down-Forward)
 */
export function toNumpadDirection(
  rawX: -1 | 0 | 1,
  rawY: -1 | 0 | 1,
  facing: 1 | -1
): NumpadDirection {
  const relX = rawX * facing; // +1 = forward, -1 = back
  const row = rawY === -1 ? 6 : rawY === 1 ? 0 : 3; // up=-1 => +6 (7,8,9), down=1 => +0 (1,2,3)
  const col = relX === 1 ? 3 : relX === -1 ? 1 : 2;
  return (row + col) as NumpadDirection;
}

export class InputBuffer {
  private frames: InputHistoryFrame[] = [];
  private prevHeld: Record<AttackButton, boolean> = {
    LP: false,
    HP: false,
    LK: false,
    HK: false,
  };
  private frameCounter = 0;

  reset(): void {
    this.frames = [];
    this.prevHeld = { LP: false, HP: false, LK: false, HK: false };
    this.frameCounter = 0;
  }

  push(raw: RawInputState, facing: 1 | -1): InputHistoryFrame {
    this.frameCounter++;
    const rawX: -1 | 0 | 1 =
      raw.left && !raw.right ? -1 : raw.right && !raw.left ? 1 : 0;
    const rawY: -1 | 0 | 1 =
      raw.up && !raw.down ? -1 : raw.down && !raw.up ? 1 : 0;

    const dir = toNumpadDirection(rawX, rawY, facing);

    const held: Record<AttackButton, boolean> = {
      LP: raw.lp,
      HP: raw.hp,
      LK: raw.lk,
      HK: raw.hk,
    };

    const pressed: Partial<Record<AttackButton, boolean>> = {
      LP: held.LP && !this.prevHeld.LP,
      HP: held.HP && !this.prevHeld.HP,
      LK: held.LK && !this.prevHeld.LK,
      HK: held.HK && !this.prevHeld.HK,
    };

    this.prevHeld = held;

    const entry: InputHistoryFrame = {
      frame: this.frameCounter,
      dir,
      rawX,
      rawY,
      pressed,
      held,
    };

    this.frames.push(entry);
    if (this.frames.length > INPUT_BUFFER_SIZE) {
      this.frames.shift();
    }

    return entry;
  }

  getLatest(): InputHistoryFrame | null {
    return this.frames.length > 0 ? this.frames[this.frames.length - 1] : null;
  }

  /**
   * Returns newly pressed buttons within the last 3 frames (buffer leniency).
   */
  getRecentlyPressedButtons(windowFrames = 3): AttackButton[] {
    const out: AttackButton[] = [];
    const start = Math.max(0, this.frames.length - windowFrames);
    const buttons: AttackButton[] = ['HP', 'HK', 'LP', 'LK'];
    for (const btn of buttons) {
      for (let i = this.frames.length - 1; i >= start; i--) {
        if (this.frames[i].pressed[btn]) {
          out.push(btn);
          break;
        }
      }
    }
    return out;
  }

  /**
   * Clears recent directional/button state after a special or super fires
   * so one motion does not double-trigger inside the button leniency window.
   */
  consumeBuffer(): void {
    for (const f of this.frames) {
      f.pressed = {};
      f.dir = 5;
    }
  }

  /**
   * Checks whether a sequence of numpad directions occurred in order within the 30-frame buffer.
   * Each step accepts a set of allowed directions (allowing slight diagonal leniency).
   */
  private matchesSequence(
    steps: NumpadDirection[][],
    maxWindow = INPUT_BUFFER_SIZE
  ): boolean {
    if (this.frames.length === 0) return false;
    const minIndex = Math.max(0, this.frames.length - maxWindow);
    let stepIdx = steps.length - 1;

    for (let i = this.frames.length - 1; i >= minIndex; i--) {
      const dir = this.frames[i].dir;
      if (steps[stepIdx].includes(dir)) {
        stepIdx--;
        if (stepIdx < 0) return true;
      }
    }
    return false;
  }

  hasMotion(motion: MotionInput): boolean {
    switch (motion) {
      case 'NONE':
        return true;
      case 'QCFx2':
        // ↓ ↘ → ↓ ↘ → within the 30-frame input buffer
        return (
          this.matchesSequence([[2], [3], [6], [2], [3], [6]], 30) ||
          this.matchesSequence([[2], [3, 6], [6], [2, 1], [3, 2], [6]], 30) ||
          this.matchesSequence([[2], [6], [2], [6]], 28)
        );
      case 'DP':
        // → ↓ ↘ (with leniency for → ↓ ↘ →)
        return (
          this.matchesSequence([[6], [2], [3]], 24) ||
          this.matchesSequence([[6], [2, 1], [3, 6]], 20)
        );
      case 'QCF':
        // ↓ ↘ →
        return (
          this.matchesSequence([[2], [3], [6]], 20) ||
          this.matchesSequence([[2], [6]], 14)
        );
      case 'QCB':
        // ↓ ↙ ←
        return (
          this.matchesSequence([[2], [1], [4]], 20) ||
          this.matchesSequence([[2], [4]], 14)
        );
      default:
        return false;
    }
  }
}

/**
 * Aggregates Keyboard, Touch Virtual Joystick/Buttons, and Gamepad API (navigator.getGamepads)
 * into clean RawInputState for P1 & P2.
 */
export class UnifiedInputManager {
  private keysDown = new Set<string>();
  private touchInput: RawInputState = emptyRawInput();
  private prevGamepadPause = false;
  private prevGamepadCancel = false;
  private prevKeyPause = false;
  public gamepadActive = false;
  public connectedGamepadCount = 0;

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ].includes(code)
    ) {
      e.preventDefault();
    }
    this.keysDown.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private handleBlur = () => {
    this.keysDown.clear();
  };

  attach(): () => void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    return () => {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('blur', this.handleBlur);
    };
  }

  setTouchState(partial: Partial<RawInputState>): void {
    this.touchInput = { ...this.touchInput, ...partial };
  }

  resetTouch(): void {
    this.touchInput = emptyRawInput();
  }

  private pollGamepad(index: number): {
    input: RawInputState;
    active: boolean;
    cancelPressed: boolean;
  } {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) {
      return { input: emptyRawInput(), active: false, cancelPressed: false };
    }
    const pads = navigator.getGamepads();
    const validPads: Gamepad[] = [];
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) validPads.push(p);
    }
    this.connectedGamepadCount = validPads.length;

    const pad = validPads[index];
    if (!pad) return { input: emptyRawInput(), active: false, cancelPressed: false };

    const deadzone = 0.34;
    const axX = pad.axes[0] ?? 0;
    const axY = pad.axes[1] ?? 0;

    const dUp = pad.buttons[12]?.pressed ?? false;
    const dDown = pad.buttons[13]?.pressed ?? false;
    const dLeft = pad.buttons[14]?.pressed ?? false;
    const dRight = pad.buttons[15]?.pressed ?? false;

    const up = dUp || axY < -deadzone;
    const down = dDown || axY > deadzone;
    const left = dLeft || axX < -deadzone;
    const right = dRight || axX > deadzone;

    // Standard Gamepad face buttons:
    // 2 (X/Square)=LP, 3 (Y/Triangle)=HP, 0 (A/Cross)=LK, 1 (B/Circle)=HK, 9 (Start)=Pause
    const lp = pad.buttons[2]?.pressed ?? false;
    const hp = (pad.buttons[3]?.pressed || pad.buttons[5]?.pressed) ?? false;
    const lk = pad.buttons[0]?.pressed ?? false;
    const cancelPressed = pad.buttons[1]?.pressed ?? false;
    const hk = (cancelPressed || pad.buttons[7]?.pressed) ?? false;
    const ultimate = (pad.buttons[4]?.pressed || pad.buttons[6]?.pressed) ?? false;
    const pause = pad.buttons[9]?.pressed ?? false;

    const anyActive = up || down || left || right || lp || hp || lk || hk || ultimate || pause;

    return {
      input: { up, down, left, right, lp, hp, lk, hk, pause, ultimate },
      active: anyActive,
      cancelPressed,
    };
  }

  readPlayerInputs(isLocal2P: boolean): {
    p1: RawInputState;
    p2: RawInputState;
    pauseTriggered: boolean;
    gamepadCancelTriggered: boolean;
    gamepadInUse: boolean;
  } {
    const k = this.keysDown;
    const gp0 = this.pollGamepad(0);
    const gp1 = this.pollGamepad(1);

    if (gp0.active || gp1.active) {
      this.gamepadActive = true;
    } else if (
      this.touchInput.up ||
      this.touchInput.down ||
      this.touchInput.left ||
      this.touchInput.right ||
      this.touchInput.lp ||
      this.touchInput.hp ||
      this.touchInput.lk ||
      this.touchInput.hk ||
      this.touchInput.ultimate
    ) {
      this.gamepadActive = false;
    } else if (this.connectedGamepadCount === 0) {
      this.gamepadActive = false;
    }

    // P1 Keyboard: WASD + J/K/U/I (U=LP, I=HP, J=LK, K=HK, L/O=7th Sense Awakening).
    // In 1P mode, Arrow keys also control P1 for convenience!
    const p1KbUp = k.has('KeyW') || (!isLocal2P && k.has('ArrowUp'));
    const p1KbDown = k.has('KeyS') || (!isLocal2P && k.has('ArrowDown'));
    const p1KbLeft = k.has('KeyA') || (!isLocal2P && k.has('ArrowLeft'));
    const p1KbRight = k.has('KeyD') || (!isLocal2P && k.has('ArrowRight'));

    const p1: RawInputState = {
      up: p1KbUp || this.touchInput.up || gp0.input.up,
      down: p1KbDown || this.touchInput.down || gp0.input.down,
      left: p1KbLeft || this.touchInput.left || gp0.input.left,
      right: p1KbRight || this.touchInput.right || gp0.input.right,
      lp: k.has('KeyU') || this.touchInput.lp || gp0.input.lp,
      hp: k.has('KeyI') || this.touchInput.hp || gp0.input.hp,
      lk: k.has('KeyJ') || this.touchInput.lk || gp0.input.lk,
      hk: k.has('KeyK') || this.touchInput.hk || gp0.input.hk,
      pause: false,
      ultimate:
        k.has('KeyL') ||
        k.has('KeyO') ||
        Boolean(this.touchInput.ultimate) ||
        Boolean(gp0.input.ultimate),
    };

    // P2 Keyboard (Local 2P): Arrow Keys + N/M/,/. or Numpad 4/5/1/2 (Numpad0 or / = Awakening)
    const p2: RawInputState = isLocal2P
      ? {
          up: k.has('ArrowUp') || gp1.input.up,
          down: k.has('ArrowDown') || gp1.input.down,
          left: k.has('ArrowLeft') || gp1.input.left,
          right: k.has('ArrowRight') || gp1.input.right,
          lp: k.has('Numpad4') || k.has('Comma') || gp1.input.lp,
          hp: k.has('Numpad5') || k.has('Period') || gp1.input.hp,
          lk: k.has('Numpad1') || k.has('KeyN') || gp1.input.lk,
          hk: k.has('Numpad2') || k.has('KeyM') || gp1.input.hk,
          pause: false,
          ultimate:
            k.has('Numpad0') ||
            k.has('Slash') ||
            Boolean(gp1.input.ultimate),
        }
      : emptyRawInput();

    const keyPauseNow = k.has('KeyP') || k.has('Escape');
    const gpPauseNow = gp0.input.pause || gp1.input.pause;
    const gpCancelNow = gp0.cancelPressed || gp1.cancelPressed;
    const pauseTriggered =
      (keyPauseNow && !this.prevKeyPause) ||
      (gpPauseNow && !this.prevGamepadPause);
    const gamepadCancelTriggered = gpCancelNow && !this.prevGamepadCancel;

    this.prevKeyPause = keyPauseNow;
    this.prevGamepadPause = gpPauseNow;
    this.prevGamepadCancel = gpCancelNow;

    return {
      p1,
      p2,
      pauseTriggered,
      gamepadCancelTriggered,
      gamepadInUse: this.gamepadActive || this.connectedGamepadCount > 0,
    };
  }
}
