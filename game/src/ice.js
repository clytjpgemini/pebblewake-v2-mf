// Persistent 2D Ice-Condition Grid and organic melted-pebble wake history.
// Sweeping melts a glistening low-friction film over the pebble that persists
// across the entire end and cools gently into a re-frosted glassy sheen.

import { CANVAS_W, PHYSICS, SHEET, clamp } from './config.js';

export class IceMemory {
  constructor() {
    this.cellW = PHYSICS.wakeCellX;
    this.cellH = PHYSICS.wakeCellY;
    this.cols = Math.ceil(CANVAS_W / this.cellW);
    this.rows = Math.ceil((SHEET.bottomRail - SHEET.topRail) / this.cellH);
    const size = this.cols * this.rows;

    // Melt intensity (0 = fresh pebble, 1 = gleaming wet-ice wake).
    this.melt = new Float32Array(size);
    // Residual frost-film sheen after partial cooling.
    this.frost = new Float32Array(size);
    // Timestamp (in seconds) when the cell was last scrubbed.
    this.lastStamp = new Float32Array(size);

    // Rich polyline stroke records for organic wet-ice wake rendering.
    this.wakes = [];
    this.activeWake = null;
    this.clock = 0;
    this.shotWakeCarryPx = 0;
    this.peakMeltSeen = 0;
  }

  reset() {
    this.melt.fill(0);
    this.frost.fill(0);
    this.lastStamp.fill(-10);
    this.wakes = [];
    this.activeWake = null;
    this.clock = 0;
    this.shotWakeCarryPx = 0;
    this.peakMeltSeen = 0;
  }

  beginShot(stoneId, team) {
    this.shotWakeCarryPx = 0;
    this.peakMeltSeen = 0;
    const wake = {
      id: `w-${this.wakes.length + 1}`,
      stoneId,
      team,
      createdAt: this.clock,
      freshness: 1.0,
      points: [],
    };
    this.activeWake = wake;
    this.wakes.push(wake);
    if (this.wakes.length > 10) this.wakes.shift();
    return wake;
  }

  endShot() {
    this.activeWake = null;
  }

  ageWakesForNextShot(persistFactor = 0.94) {
    const n = this.melt.length;
    for (let i = 0; i < n; i++) {
      this.melt[i] *= persistFactor;
      this.frost[i] = Math.max(this.frost[i] * 0.96, this.melt[i] * 0.65);
      if (this.melt[i] < 0.015) this.melt[i] = 0;
    }
    for (const w of this.wakes) {
      w.freshness *= 0.62;
    }
  }

  tick(dt) {
    this.clock += dt;
    // Gentle real-time refrosting decay keeps older wakes glassy rather than vanishing.
    const cool = Math.pow(0.996, dt * 60);
    const n = this.melt.length;
    for (let i = 0; i < n; i++) {
      if (this.melt[i] > 0.001) {
        const dtStamp = this.clock - this.lastStamp[i];
        if (dtStamp > 0.6) {
          this.melt[i] *= cool;
          this.frost[i] = Math.max(this.frost[i], this.melt[i] * 0.58);
        }
      }
    }
  }

  indexOf(x, y) {
    const cx = clamp(Math.floor(x / this.cellW), 0, this.cols - 1);
    const cy = clamp(Math.floor((y - SHEET.topRail) / this.cellH), 0, this.rows - 1);
    return cy * this.cols + cx;
  }

  sample(x, y) {
    if (x < SHEET.leftWall || x > SHEET.rightWall || y < SHEET.topRail || y > SHEET.bottomRail) {
      return { melt: 0, frost: 0 };
    }
    const idx = this.indexOf(x, y);
    return {
      melt: this.melt[idx],
      frost: this.frost[idx],
    };
  }

  paintWake(x, y, vx, vy, heat, scrubPhase, recordPoint = true) {
    const mag = Math.hypot(vx, vy) || 1;
    const dx = vx / mag;
    const dy = vy / mag;
    const nx = -dy;
    const ny = dx;

    // Brush slightly ahead of the stone's running band.
    const px = x + dx * 18;
    const py = y + dy * 18;
    const power = clamp(heat, 0, 1);

    const cx0 = Math.floor(px / this.cellW);
    const cy0 = Math.floor((py - SHEET.topRail) / this.cellH);
    for (let oy = -2; oy <= 2; oy++) {
      for (let ox = -2; ox <= 2; ox++) {
        const cx = cx0 + ox;
        const cy = cy0 + oy;
        if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) continue;
        const dist = Math.hypot(ox, oy);
        if (dist > 2.15) continue;
        const falloff = 1 - dist / 2.2;
        const idx = cy * this.cols + cx;
        const nextMelt = clamp(this.melt[idx] + falloff * (0.28 + power * 0.42), 0, 1);
        this.melt[idx] = nextMelt;
        this.frost[idx] = Math.max(this.frost[idx], nextMelt * 0.55);
        this.lastStamp[idx] = this.clock;
      }
    }

    if (power > this.peakMeltSeen) this.peakMeltSeen = power;

    if (recordPoint && this.activeWake) {
      const pts = this.activeWake.points;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(px - last.x, py - last.y) >= 4.5) {
        const wobble = Math.sin(scrubPhase * 1.4) * (1.5 + power * 2.5);
        pts.push({
          x: px,
          y: py,
          nx,
          ny,
          dx,
          dy,
          heat: power,
          phase: scrubPhase,
          width: 11 + power * 10 + Math.abs(wobble) * 0.5,
          wobble,
        });
      }
    }
  }

  // Record a subtle running-band track even when unswept so players see polish paths.
  paintRunnerTrack(x, y, vx, vy, strength = 0.2) {
    const idx = this.indexOf(x, y);
    if (this.melt[idx] > 0.14) {
      this.shotWakeCarryPx += Math.hypot(vx, vy) * PHYSICS.fixedDt;
    }
    this.melt[idx] = Math.max(this.melt[idx], strength * 0.18);
  }

  // Smooth dense Catmull-Rom interpolation for organic wet-ice wake curves.
  buildSmoothPoints(controlPts, stepPx = 5.5) {
    if (controlPts.length < 2) return [];
    const dense = [];
    const n = controlPts.length;
    const sample = (i) => controlPts[clamp(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++) {
      const p0 = sample(i - 1);
      const p1 = sample(i);
      const p2 = sample(i + 1);
      const p3 = sample(i + 2);
      const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const steps = Math.max(4, Math.ceil(segLen / stepPx));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
        const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
        const h = (p1.heat ?? 0.78) + ((p2.heat ?? 0.78) - (p1.heat ?? 0.78)) * t;
        const w = (p1.width ?? (12 + h * 11)) + ((p2.width ?? (12 + h * 11)) - (p1.width ?? (12 + h * 11))) * t;
        dense.push({ x, y, heat: h, width: w });
      }
    }
    const last = controlPts[n - 1];
    dense.push({ x: last.x, y: last.y, heat: last.heat ?? 0.78, width: last.width ?? 18 });
    return dense;
  }

  stampSyntheticWake(points, team, freshness = 0.36, baseMelt = 0.62) {
    const smooth = this.buildSmoothPoints(points, 5.5);
    const wake = {
      id: `w-pre-${this.wakes.length + 1}`,
      stoneId: null,
      team,
      createdAt: this.clock - (1 - freshness) * 18,
      freshness,
      points: [],
    };
    for (let i = 0; i < smooth.length; i++) {
      const cur = smooth[i];
      const prev = smooth[Math.max(0, i - 1)];
      const next = smooth[Math.min(smooth.length - 1, i + 1)];
      const dxRaw = next.x - prev.x;
      const dyRaw = next.y - prev.y;
      const len = Math.hypot(dxRaw, dyRaw) || 1;
      const dx = dxRaw / len;
      const dy = dyRaw / len;
      const nx = -dy;
      const ny = dx;
      const heat = cur.heat;
      const phase = i * 0.58;
      wake.points.push({
        x: cur.x,
        y: cur.y,
        nx,
        ny,
        dx,
        dy,
        heat,
        phase,
        width: cur.width + Math.sin(phase * 0.7) * 1.4,
        wobble: Math.sin(phase * 0.5) * (1.2 + heat * 1.6),
      });
      if (i % 3 === 0) {
        const cx0 = Math.floor(cur.x / this.cellW);
        const cy0 = Math.floor((cur.y - SHEET.topRail) / this.cellH);
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            const cx = cx0 + ox;
            const cy = cy0 + oy;
            if (cx < 0 || cx >= this.cols || cy < 0 || cy >= this.rows) continue;
            const falloff = 1 - Math.hypot(ox, oy) / 2.0;
            const idx = cy * this.cols + cx;
            this.melt[idx] = Math.max(this.melt[idx], baseMelt * heat * falloff);
            this.frost[idx] = Math.max(this.frost[idx], baseMelt * 0.7 * falloff);
            this.lastStamp[idx] = wake.createdAt;
          }
        }
      }
    }
    this.wakes.push(wake);
    return wake;
  }

  getWakeStats() {
    let activeCells = 0;
    let sumMelt = 0;
    for (let i = 0; i < this.melt.length; i++) {
      if (this.melt[i] > 0.08) {
        activeCells++;
        sumMelt += this.melt[i];
      }
    }
    const coveragePct = Math.min(99, Math.round((activeCells / this.melt.length) * 100));
    const avgMelt = activeCells > 0 ? sumMelt / activeCells : 0;
    return {
      coveragePct,
      avgMelt,
      wakeCount: this.wakes.length,
      carryFeet: Number((this.shotWakeCarryPx * SHEET.ftPerPx).toFixed(1)),
    };
  }
}
