// 120 Hz fixed-timestep curling physics engine:
// speed-dependent pebble drag, late-breaking asymmetric curl, persistent wake coupling,
// elastic granite collisions with spin transfer, calibrated inverse weight solver,
// and forward dual-line trajectory prediction.

import { PHYSICS, SHEET, clamp } from './config.js';

export function computeDragAccel(speed, rink, sweepHeat, wakeMelt) {
  // Real pebbled ice grabs slightly harder as the granite slows toward rest.
  const slowFactor = 1 + 0.34 / (1 + speed / 115);
  const sweepCut = 1 - PHYSICS.activeSweepDragBonus * rink.sweepPower * clamp(sweepHeat, 0, 1);
  const wakeCut = 1 - PHYSICS.wakeDragBonus * clamp(wakeMelt, 0, 1);
  return rink.drag * slowFactor * Math.max(0.54, sweepCut) * Math.max(0.64, wakeCut);
}

export function computeCurlAccel(speed, turnDir, rink, sweepHeat, wakeMelt) {
  // Curl builds late as forward velocity falls, staying physically grounded near stop.
  if (speed < 8 || turnDir === 0) return 0;
  const lateBreak = 0.42 + 0.92 * (1 - clamp(speed / 560, 0, 1));
  const sweepCut = 1 - PHYSICS.activeSweepCurlReduction * rink.sweepPower * clamp(sweepHeat, 0, 1);
  const wakeCut = 1 - PHYSICS.wakeCurlReduction * clamp(wakeMelt, 0, 1);
  return turnDir * rink.curl * lateBreak * Math.max(0.26, sweepCut) * Math.max(0.32, wakeCut);
}

export function stepStoneMotion(stone, dt, rink, sweepHeat, iceMemory, recordWake = false) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < PHYSICS.baseStopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.omega *= 0.85;
    return false;
  }

  const sample = iceMemory ? iceMemory.sample(stone.x, stone.y) : { melt: 0, frost: 0 };
  const dirX = stone.vx / speed;
  const dirY = stone.vy / speed;
  // Positive turnDir (+1 = in-turn clockwise) curls toward +Y (right of delivery direction).
  const rightX = -dirY;
  const rightY = dirX;

  const dragA = computeDragAccel(speed, rink, sweepHeat, sample.melt);
  const curlA = computeCurlAccel(speed, stone.turnDir, rink, sweepHeat, sample.melt);

  const nextSpeed = Math.max(0, speed - dragA * dt);
  stone.vx = dirX * nextSpeed + rightX * curlA * dt;
  stone.vy = dirY * nextSpeed + rightY * curlA * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;

  // Handle smoothly rotates with live angular speed, decaying softly with ice drag.
  const baseOmega = stone.turnDir * (1.25 + clamp(speed / 440, 0, 1.8));
  if (stone.hitSpin === 0) {
    stone.omega = baseOmega;
  } else {
    stone.omega *= Math.pow(0.985, dt * 60);
    if (Math.abs(stone.omega) < 0.08) stone.omega = 0;
  }
  stone.angle += stone.omega * dt;

  if (recordWake && iceMemory) {
    iceMemory.paintRunnerTrack(stone.x, stone.y, stone.vx, stone.vy, 0.25);
  }
  return true;
}

export function resolveStoneCollisions(stones, onImpact) {
  const minDist = SHEET.stoneR * 2;
  const impacts = [];

  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 0.0001 || dist >= minDist) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      a.x -= nx * (overlap * 0.502);
      a.y -= ny * (overlap * 0.502);
      b.x += nx * (overlap * 0.502);
      b.y += ny * (overlap * 0.502);

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal > 0) continue;

      const impulse = (-(1 + PHYSICS.restitution) * velAlongNormal) * 0.5;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;

      // Tangential spin coupling gives authentic cut-throw deflections.
      const tx = -ny;
      const ty = nx;
      const tangVel = rvx * tx + rvy * ty;
      const spinImpulse = tangVel * 0.08 + (a.omega - b.omega) * PHYSICS.spinTransfer;
      a.omega -= spinImpulse * 0.45;
      b.omega += spinImpulse * 0.45;
      a.hitSpin = 1;
      b.hitSpin = 1;
      b.turnDir = a.turnDir * (tangVel >= 0 ? 1 : -1) * 0.25;

      const intensity = clamp(Math.abs(velAlongNormal) / 560, 0.12, 1.0);
      const hit = {
        x: (a.x + b.x) * 0.5,
        y: (a.y + b.y) * 0.5,
        intensity,
        aId: a.id,
        bId: b.id,
        speed: Math.abs(velAlongNormal),
      };
      impacts.push(hit);
      if (onImpact) onImpact(hit);
    }
  }
  return impacts;
}

export function stepWorld(stones, dt, rink, activeStoneId, sweepHeat, iceMemory, onImpact) {
  let anyMoving = false;
  for (const s of stones) {
    if (s.removed) continue;
    const heat = s.id === activeStoneId ? sweepHeat : 0;
    const moving = stepStoneMotion(s, dt, rink, heat, iceMemory, s.id === activeStoneId);
    if (moving) anyMoving = true;
  }
  const impacts = resolveStoneCollisions(stones, onImpact);
  return { anyMoving, impacts };
}

// Simulate a single stone forward on the current ice grid (fast prediction / calibration).
export function predictStonePath(opts) {
  const {
    startX = SHEET.deliveryX,
    startY = SHEET.centerY,
    targetX = SHEET.teeX,
    targetY = SHEET.centerY,
    speed,
    turnDir,
    rink,
    sweepHeat = 0,
    iceMemory = null,
    stones = [],
    maxSteps = 950,
  } = opts;

  const angle = Math.atan2(targetY - startY, targetX - startX);
  const ghost = {
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    omega: turnDir * 1.6,
    turnDir,
    angle: 0,
    hitSpin: 0,
  };

  const pts = [{ x: ghost.x, y: ghost.y }];
  let wakeCarryPx = 0;
  let hitStone = null;
  const activeObstacles = stones.filter((s) => !s.removed);
  const dt = PHYSICS.fixedDt;

  for (let i = 0; i < maxSteps; i++) {
    const sample = iceMemory ? iceMemory.sample(ghost.x, ghost.y) : { melt: 0, frost: 0 };
    if (sample.melt > 0.14) wakeCarryPx += Math.hypot(ghost.vx, ghost.vy) * dt;
    const moving = stepStoneMotion(ghost, dt, rink, sweepHeat, iceMemory, false);
    if (i % 4 === 0 || !moving) {
      pts.push({ x: ghost.x, y: ghost.y, melt: sample.melt });
    }
    if (ghost.x > SHEET.bumperX + 20 || ghost.y < SHEET.topRail || ghost.y > SHEET.bottomRail) {
      break;
    }
    for (const obs of activeObstacles) {
      if (Math.hypot(ghost.x - obs.x, ghost.y - obs.y) <= SHEET.stoneR * 2) {
        hitStone = obs;
        pts.push({ x: ghost.x, y: ghost.y, impact: true });
        return {
          points: pts,
          finalX: ghost.x,
          finalY: ghost.y,
          hitStone,
          wakeCarryFt: Number((wakeCarryPx * SHEET.ftPerPx).toFixed(1)),
        };
      }
    }
    if (!moving) break;
  }

  return {
    points: pts,
    finalX: ghost.x,
    finalY: ghost.y,
    hitStone,
    wakeCarryFt: Number((wakeCarryPx * SHEET.ftPerPx).toFixed(1)),
  };
}

// Inverse weight solver: finds exact launch speed so a flat-ice unswept shot reaches targetDistPx.
export function solveLaunchSpeed(targetDistPx, rink) {
  let lo = PHYSICS.minLaunchSpeed;
  let hi = 920;
  for (let iter = 0; iter < 18; iter++) {
    const mid = (lo + hi) * 0.5;
    const ghost = { x: 0, y: 0, vx: mid, vy: 0, omega: 0, turnDir: 0, angle: 0, hitSpin: 0 };
    for (let s = 0; s < 1400; s++) {
      if (!stepStoneMotion(ghost, PHYSICS.fixedDt, rink, 0, null, false)) break;
      if (ghost.x > targetDistPx + 400) break;
    }
    if (ghost.x < targetDistPx) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

export function speedForWeightPct(pct, rink) {
  const clamped = clamp(pct, 0, 1);
  // Calibrated so 0.43 (DRAW TEE) reaches exact button pin (960 - 126 = 834px).
  const dist = 420 + clamped * 965;
  return solveLaunchSpeed(dist, rink);
}
