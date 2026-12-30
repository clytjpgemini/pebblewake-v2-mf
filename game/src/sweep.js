// Dual-sweeper controller: broom heat, stamina, oscillation phase, frost-crystal spray particles,
// and authentic curling pullback state ("WHOA!") on fast take-outs or past the tee line.

import { SHEET, clamp } from './config.js';

export class SweepController {
  constructor() {
    this.active = false;
    this.heat = 0;
    this.stamina = 1.0;
    this.scrubPhase = 0;
    this.pullBack = false;
    this.particles = [];
    this.shockwaves = [];
    this.callout = '';
    this.calloutTimer = 0;
    this.calloutTeam = 'crimson';
  }

  resetForShot() {
    this.active = false;
    this.heat = 0;
    this.stamina = 1.0;
    this.scrubPhase = 0;
    this.pullBack = false;
    this.callout = '';
    this.calloutTimer = 0;
  }

  clearEffects() {
    this.particles = [];
    this.shockwaves = [];
  }

  triggerCallout(text, team = 'crimson', duration = 1.8) {
    this.callout = text;
    this.calloutTeam = team;
    this.calloutTimer = duration;
  }

  emitFrostSpray(x, y, vx, vy, count = 4, boost = 1.0) {
    const mag = Math.hypot(vx, vy) || 1;
    const dx = vx / mag;
    const dy = vy / mag;
    const nx = -dy;
    const ny = dx;

    for (let i = 0; i < count; i++) {
      const side = (Math.random() - 0.5) * 2;
      const spread = (24 + Math.random() * 68) * boost;
      this.particles.push({
        x: x + dx * 22 + nx * side * (6 + Math.random() * 10),
        y: y + dy * 22 + ny * side * (6 + Math.random() * 10),
        vx: nx * side * spread - dx * (8 + Math.random() * 24),
        vy: ny * side * spread - dy * (8 + Math.random() * 24),
        life: 0.25 + Math.random() * 0.4,
        maxLife: 0.65,
        size: 1.5 + Math.random() * 2.8,
        kind: Math.random() > 0.35 ? 'frost' : 'glint',
      });
    }
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  }

  emitImpactBurst(x, y, intensity = 0.85) {
    this.shockwaves.push({
      x,
      y,
      radius: SHEET.stoneR * 0.7,
      maxRadius: 68 + intensity * 64,
      life: 0.55,
      maxLife: 0.55,
      intensity,
    });
    const shardCount = Math.round(14 + intensity * 24);
    for (let i = 0; i < shardCount; i++) {
      const ang = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.3;
      const spd = 70 + Math.random() * 170 * intensity;
      this.particles.push({
        x: x + Math.cos(ang) * 10,
        y: y + Math.sin(ang) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        size: 2.0 + Math.random() * 3.4,
        kind: i % 3 === 0 ? 'spark' : 'frost',
      });
    }
  }

  update(dt, stone, wantSweep, scrubImpulse, iceMemory, isSliding) {
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
    }

    if (isSliding && stone && !stone.removed) {
      const speed = Math.hypot(stone.vx, stone.vy);
      const pastTee = stone.x > SHEET.teeX + 34;
      const sweepingAllowed = speed > 18 && !pastTee && this.stamina > 0.04;

      if (sweepingAllowed && (wantSweep || scrubImpulse > 0.05)) {
        this.active = true;
        this.pullBack = false;
        const effort = clamp((wantSweep ? 0.85 : 0) + scrubImpulse * 0.9, 0, 1);
        this.heat = clamp(this.heat + (effort * 2.8 - 0.7) * dt, 0, 1);
        this.stamina = clamp(this.stamina - effort * 0.16 * dt, 0, 1);
        this.scrubPhase += dt * (15 + effort * 12);

        if (iceMemory) {
          iceMemory.paintWake(stone.x, stone.y, stone.vx, stone.vy, this.heat, this.scrubPhase, true);
        }
        if (Math.random() < 0.72) {
          this.emitFrostSpray(stone.x, stone.y, stone.vx, stone.vy, 2, 0.7 + this.heat * 0.8);
        }
      } else {
        this.active = false;
        this.heat = clamp(this.heat - dt * 1.9, 0, 1);
        this.stamina = clamp(this.stamina + dt * 0.22, 0, 1);
        this.pullBack = speed > 15 && pastTee;
      }
    } else {
      this.active = false;
      this.heat = clamp(this.heat - dt * 2.5, 0, 1);
      this.stamina = clamp(this.stamina + dt * 0.35, 0, 1);
    }

    // Step particles & shockwaves
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.radius = SHEET.stoneR * 0.7 + (sw.maxRadius - SHEET.stoneR * 0.7) * prog;
    }
  }
}
