// Official curling rules: 5-rock Free Guard Zone, hog/back removal, exact scoring, hammer handoff.

import { SHEET, oppositeTeam } from './config.js';

export function stoneDistanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.centerY);
}

export function stoneEdgeDistanceToButton(stone) {
  return stoneDistanceToButton(stone) - SHEET.stoneR;
}

export function isInsideHouse(stone) {
  return stoneEdgeDistanceToButton(stone) <= SHEET.houseR12;
}

export function isBiter(stone) {
  const edge = stoneEdgeDistanceToButton(stone);
  return edge <= SHEET.houseR12 && edge >= SHEET.houseR12 - 14;
}

export function isInFreeGuardZone(stone) {
  if (stone.removed) return false;
  if (stone.x + SHEET.stoneR <= SHEET.farHogX) return false;
  if (stone.x >= SHEET.teeX) return false;
  return !isInsideHouse(stone);
}

export function isHogLineViolation(stone) {
  return stone.x + SHEET.stoneR < SHEET.farHogX;
}

export function isOutOfBounds(stone) {
  return (
    stone.x - SHEET.stoneR > SHEET.backX ||
    stone.y - SHEET.stoneR < SHEET.topRail ||
    stone.y + SHEET.stoneR > SHEET.bottomRail
  );
}

// Compute exact sorted house ranking by edge-to-button distance.
export function measureHouse(stones) {
  const inHouse = stones
    .filter((s) => !s.removed && isInsideHouse(s))
    .map((s) => {
      const centerDistPx = stoneDistanceToButton(s);
      const edgeDistPx = Math.max(0, centerDistPx - SHEET.stoneR);
      return {
        stone: s,
        id: s.id,
        team: s.team,
        centerDistPx,
        edgeDistPx,
        centerCm: Number((centerDistPx * SHEET.cmPerPx).toFixed(1)),
        edgeCm: Number((edgeDistPx * SHEET.cmPerPx).toFixed(1)),
        biter: isBiter(s),
      };
    })
    .sort((a, b) => a.centerDistPx - b.centerDistPx);

  if (inHouse.length === 0) {
    return {
      winner: null,
      points: 0,
      shotRock: null,
      counting: [],
      challenger: null,
      allInHouse: [],
      marginCm: 0,
    };
  }

  const winner = inHouse[0].team;
  const counting = [];
  let challenger = null;

  for (const entry of inHouse) {
    if (entry.team === winner) {
      counting.push(entry);
    } else {
      challenger = entry;
      break;
    }
  }

  const marginCm = challenger
    ? Number((challenger.centerCm - counting[counting.length - 1].centerCm).toFixed(1))
    : 0;

  return {
    winner,
    points: counting.length,
    shotRock: inHouse[0],
    counting,
    challenger,
    allInHouse: inHouse,
    marginCm,
  };
}

// Official hammer handoff:
// - If a team scores, the non-scoring team receives hammer next end.
// - If the end is blanked (0 points), hammer stays with the current hammer holder.
export function nextHammerTeam(currentHammer, scoringTeam, points) {
  if (!scoringTeam || points <= 0) return currentHammer;
  return oppositeTeam(scoringTeam);
}

// Check 5-rock Free Guard Zone violation after a shot settles.
export function evaluateFgzViolation(preSnapshot, stones, shooterId, rocksThrownInEnd) {
  if (rocksThrownInEnd > SHEET.fgzMaxRocks) return { violated: false, restored: [] };

  const shooter = stones.find((s) => s.id === shooterId);
  if (!shooter) return { violated: false, restored: [] };
  const shooterTeam = shooter.team;

  const restored = [];
  for (const snap of preSnapshot) {
    if (snap.team === shooterTeam) continue;
    if (!snap.wasFgz) continue;
    const live = stones.find((s) => s.id === snap.id);
    if (!live || live.removed) {
      restored.push(snap);
    }
  }

  return {
    violated: restored.length > 0,
    restored,
  };
}

export function snapshotFgzStones(stones) {
  return stones.map((s) => ({
    id: s.id,
    team: s.team,
    x: s.x,
    y: s.y,
    angle: s.angle,
    removed: s.removed,
    wasFgz: isInFreeGuardZone(s),
  }));
}

// Calculate exact totals from end history (single source of truth for scoreboard).
export function computeTotalsFromHistory(endHistory) {
  let crimson = 0;
  let amber = 0;
  for (const entry of endHistory) {
    if (!entry) continue;
    if (entry.team === 'crimson') crimson += entry.points;
    if (entry.team === 'amber') amber += entry.points;
  }
  return { crimson, amber };
}
