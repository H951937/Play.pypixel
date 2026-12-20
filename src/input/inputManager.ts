import { InputState } from '../types/game';

/**
 * Unified Desktop + Mobile Touch Input Controller.
 * Separates continuous held movement/sprint from edge-triggered actions (kick, place, interact)
 * and clears held keys on window blur.
 */
export class InputManager {
  private keys = new Set<string>();
  private actionQueued = false;
  private placeQueued = false;
  private interactQueued = false;
  private hotbarSlot = 1; // 0: blocks, 1: sword/kick, 2: kb, 3: apple

  // FIFA-style charged shooting (hold Kick/Space/LeftClick -> release to shoot)
  private holdToShoot = false;
  private chargingAction = false;
  private chargeStartMs = 0;
  private readonly chargeDurationMs = 820;
  private queuedShotPower: number | undefined = undefined;

  // Virtual joystick vector (-1..1) from mobile touch controls
  public joyX = 0;
  public joyY = 0;
  public touchSprint = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  public setHoldToShoot(enabled: boolean): void {
    if (this.holdToShoot === enabled) return;
    this.holdToShoot = enabled;
    if (!enabled) {
      this.cancelActionCharge();
    }
  }

  public isChargingAction(): boolean {
    return this.chargingAction;
  }

  public getShotChargeRatio(): number {
    if (!this.chargingAction || this.chargeStartMs <= 0) return 0;
    const elapsed = Math.max(0, performance.now() - this.chargeStartMs);
    return Math.max(0.06, Math.min(1, elapsed / this.chargeDurationMs));
  }

  public startActionCharge(): void {
    if (!this.holdToShoot) {
      this.actionQueued = true;
      return;
    }
    if (!this.chargingAction) {
      this.chargingAction = true;
      this.chargeStartMs = performance.now();
    }
  }

  public releaseActionCharge(): void {
    if (!this.chargingAction) return;
    const ratio = this.getShotChargeRatio();
    this.chargingAction = false;
    this.chargeStartMs = 0;
    this.queuedShotPower = ratio;
    this.actionQueued = true;
  }

  public cancelActionCharge(): void {
    this.chargingAction = false;
    this.chargeStartMs = 0;
    this.queuedShotPower = undefined;
  }

  private onBlur = (): void => {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.touchSprint = false;
    this.cancelActionCharge();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    // Ignore typing inside input fields
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    if (!this.keys.has(code)) {
      if (code === 'Space' || code === 'KeyJ') {
        if (this.holdToShoot) {
          this.startActionCharge();
        } else {
          this.actionQueued = true;
        }
      }
      if (code === 'KeyQ' || code === 'KeyB') {
        this.placeQueued = true;
      }
      if (code === 'KeyE' || code === 'KeyF') {
        this.interactQueued = true;
      }
      if (code === 'Digit1') this.hotbarSlot = 0;
      if (code === 'Digit2') this.hotbarSlot = 1;
      if (code === 'Digit3') this.hotbarSlot = 2;
      if (code === 'Digit4') this.hotbarSlot = 3;
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.delete(code);
    if (code === 'Space' || code === 'KeyJ') {
      if (this.chargingAction && !this.keys.has('Space') && !this.keys.has('KeyJ')) {
        this.releaseActionCharge();
      }
    }
  };

  public triggerAction(): void {
    this.actionQueued = true;
  }

  public triggerPlace(): void {
    this.placeQueued = true;
  }

  public triggerInteract(): void {
    this.interactQueued = true;
  }

  public setHotbarSlot(slot: number): void {
    this.hotbarSlot = slot;
  }

  public clear(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.touchSprint = false;
    this.actionQueued = false;
    this.placeQueued = false;
    this.interactQueued = false;
    this.cancelActionCharge();
  }

  public consumeInput(): InputState {
    let mx = this.joyX;
    let my = this.joyY;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;

    const sprint =
      this.touchSprint ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyK');

    const state: InputState = {
      moveX: Math.max(-1, Math.min(1, mx)),
      moveY: Math.max(-1, Math.min(1, my)),
      sprint,
      actionJustPressed: this.actionQueued,
      ...(this.queuedShotPower !== undefined ? { shotPower: this.queuedShotPower } : {}),
      placeJustPressed: this.placeQueued,
      interactJustPressed: this.interactQueued,
      hotbarSlot: this.hotbarSlot,
    };

    this.actionQueued = false;
    this.queuedShotPower = undefined;
    this.placeQueued = false;
    this.interactQueued = false;
    return state;
  }
}
