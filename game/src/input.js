// Mouse + keyboard controller for aiming, turn toggling, weight dialing, throwing, and sweeping.

import { CANVAS_H, CANVAS_W, SHEET, clamp } from './config.js';

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.keys = new Set();
    this.pointerSweep = false;
    this.scrubImpulse = 0;
    this.lastScrubX = null;
    this.bound = false;
  }

  attach() {
    if (this.bound) return;
    this.bound = true;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.cb.unlockAudio();

      if (e.code === 'Escape') {
        this.cb.closeModal();
        return;
      }
      if (e.code === 'KeyQ') this.cb.setTurn(-1);
      if (e.code === 'KeyE') this.cb.setTurn(1);
      if (e.code === 'KeyW') this.cb.nudgeWeight(0.03);
      if (e.code === 'KeyS') this.cb.nudgeWeight(-0.03);
      if (e.code === 'KeyR') this.cb.resetMatch();

      if (e.code === 'KeyA' || e.code === 'KeyD' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        this.scrubImpulse = Math.min(1.0, this.scrubImpulse + 0.55);
      }

      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
        if (!this.cb.isSliding()) {
          this.cb.primaryAction();
        }
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    const toCanvas = (ev) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * CANVAS_W,
        y: ((ev.clientY - rect.top) / rect.height) * CANVAS_H,
      };
    };

    this.canvas.addEventListener('pointerdown', (ev) => {
      this.cb.unlockAudio();
      const pt = toCanvas(ev);
      if (this.cb.isSliding()) {
        this.pointerSweep = true;
        this.lastScrubX = pt.x;
      } else {
        this.cb.setAimY(clamp(pt.y, SHEET.topRail + 34, SHEET.bottomRail - 34));
      }
    });

    this.canvas.addEventListener('pointermove', (ev) => {
      const pt = toCanvas(ev);
      if (this.cb.isSliding()) {
        if (this.lastScrubX !== null) {
          const delta = Math.abs(pt.x - this.lastScrubX);
          if (delta > 3) this.scrubImpulse = Math.min(1.0, this.scrubImpulse + delta * 0.018);
        }
        this.lastScrubX = pt.x;
      } else if (ev.buttons === 1 || this.cb.isAiming()) {
        this.cb.setAimY(clamp(pt.y, SHEET.topRail + 34, SHEET.bottomRail - 34));
      }
    });

    window.addEventListener('pointerup', () => {
      this.pointerSweep = false;
      this.lastScrubX = null;
    });

    this.canvas.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      this.cb.unlockAudio();
      this.cb.nudgeWeight(ev.deltaY < 0 ? 0.025 : -0.025);
    }, { passive: false });
  }

  sample(dt) {
    if (this.keys.has('ArrowUp')) this.cb.nudgeAim(-150 * dt);
    if (this.keys.has('ArrowDown')) this.cb.nudgeAim(150 * dt);
    this.scrubImpulse = Math.max(0, this.scrubImpulse - dt * 2.4);
    const wantSweep = this.keys.has('Space') || this.pointerSweep;
    return { wantSweep, scrubImpulse: this.scrubImpulse };
  }
}
