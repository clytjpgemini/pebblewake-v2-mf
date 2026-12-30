// Tactical Skip AI: evaluates draws, come-arounds, guards, freezes, take-outs,
// and hammer-retention blanks using real forward physics simulation and wake reads.

import { SHEET, clamp, oppositeTeam } from './config.js';
import { predictStonePath, speedForWeightPct } from './physics.js';
import { isInFreeGuardZone, measureHouse } from './rules.js';

export function chooseAiShot({ stones, team, rink, iceMemory, hammer, rocksThrownInEnd }) {
  const opponent = oppositeTeam(team);
  const measure = measureHouse(stones);
  const fgzActive = rocksThrownInEnd < SHEET.fgzMaxRocks;

  const candidates = [];

  // 1) Take-outs against counting opponent stones (respecting 5-rock FGZ rule).
  const oppThreats = stones.filter(
    (s) => !s.removed && s.team === opponent && !(fgzActive && isInFreeGuardZone(s)),
  );
  for (const target of oppThreats.slice(0, 3)) {
    const distToBtn = Math.hypot(target.x - SHEET.teeX, target.y - SHEET.centerY);
    const weightPct = distToBtn < 90 ? 0.85 : 0.78;
    const speed = speedForWeightPct(weightPct, rink);
    for (const turnDir of [1, -1]) {
      const aimOffset = -turnDir * (rink.curl * 0.34);
      const targetY = clamp(target.y + aimOffset, SHEET.topRail + 38, SHEET.bottomRail - 38);
      candidates.push({
        label: 'TAKE-OUT',
        aimY: targetY,
        weightPct,
        turnDir,
        speed,
        score: (distToBtn < 120 ? 110 : 72) + (measure.winner === opponent ? 38 : 0),
      });
    }
  }

  // 2) Button draws & come-arounds.
  for (const aimDelta of [-72, -36, 0, 36, 72]) {
    for (const turnDir of [1, -1]) {
      const weightPct = 0.43;
      const aimY = clamp(SHEET.centerY + aimDelta, SHEET.topRail + 44, SHEET.bottomRail - 44);
      candidates.push({
        label: 'DRAW (TEE)',
        aimY,
        weightPct,
        turnDir,
        speed: speedForWeightPct(weightPct, rink),
        score: 82 + (hammer === team ? 16 : 6),
      });
    }
  }

  // 3) Front guard if we already hold shot rock or early end.
  if (rocksThrownInEnd <= 4 || measure.winner === team) {
    for (const aimY of [246, 278, 310]) {
      candidates.push({
        label: 'GUARD',
        aimY,
        weightPct: 0.14,
        turnDir: aimY <= 278 ? 1 : -1,
        speed: speedForWeightPct(0.14, rink),
        score: measure.winner === team ? 96 : 60,
      });
    }
  }

  let best = candidates[0];
  let bestScore = -1e9;

  for (const cand of candidates) {
    const sim = predictStonePath({
      targetX: SHEET.teeX,
      targetY: cand.aimY,
      speed: cand.speed,
      turnDir: cand.turnDir,
      rink,
      sweepHeat: 0.25,
      iceMemory,
      stones,
    });

    let score = cand.score + sim.wakeCarryFt * 0.7;
    if (cand.label === 'TAKE-OUT') {
      if (sim.hitStone && sim.hitStone.team === opponent) {
        score += 52;
      } else if (sim.hitStone && sim.hitStone.team === team) {
        score -= 65;
      } else {
        score -= 40;
      }
    } else if (cand.label === 'DRAW (TEE)') {
      if (!sim.hitStone) {
        const d = Math.hypot(sim.finalX - SHEET.teeX, sim.finalY - SHEET.centerY);
        score += Math.max(0, 72 - d * 0.52);
      } else {
        score -= 22;
      }
    } else if (cand.label === 'GUARD') {
      if (sim.finalX > SHEET.farHogX + 35 && sim.finalX < SHEET.teeX - SHEET.houseR12 + 12) {
        score += 24;
      }
    }

    // Small controlled tie-break jitter for lively variety.
    score += Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = {
        ...cand,
        sweepStrategy: sim.wakeCarryFt > 2 ? 0.55 : 0.35,
      };
    }
  }

  return best;
}
