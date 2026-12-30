// 6 handcrafted tactical "Skip's Clinic" scenarios and exact heritage club staging setups.
// Every end-by-end history strictly obeys curling hammer handoff and exact arithmetic.

import { SHEET } from './config.js';

export const CLINIC_SCENARIOS = Object.freeze([
  {
    id: 'come-around',
    title: 'Come-Around Draw',
    badge: 'DRAW · IN-TURN',
    rinkId: 'loch',
    description: 'Curl Crimson smoothly past the front Amber guard along the lower wake to sit tucked behind cover on the 4-foot.',
    end: 4,
    totalEnds: 6,
    hammer: 'crimson',
    turnTeam: 'crimson',
    endHistory: [
      { end: 1, team: 'amber', points: 2 },
      { end: 2, team: 'crimson', points: 3 },
      { end: 3, team: 'amber', points: 1 },
    ],
    crimsonThrown: 6,
    amberThrown: 6,
    defaultTurn: 1,
    defaultWeightPct: 0.43,
    defaultAimY: 204,
    stones: [
      { id: 'c1', team: 'crimson', x: 716, y: 242, angle: 0.4 },
      { id: 'a1', team: 'amber', x: 752, y: 316, angle: 1.9 },
      { id: 'a2', team: 'amber', x: 936, y: 278, angle: 0.9 },
      { id: 'c2', team: 'crimson', x: 992, y: 228, angle: 2.2 },
      { id: 'a3', team: 'amber', x: 1004, y: 326, angle: 0.3 },
      { id: 'c3', team: 'crimson', x: 1054, y: 276, angle: 1.4 },
      { id: 'a4', team: 'amber', x: 882, y: 344, angle: 2.7 },
    ],
    wakes: [
      {
        team: 'amber',
        freshness: 0.32,
        points: [
          { x: 250, y: 332, heat: 0.72 },
          { x: 420, y: 342, heat: 0.78 },
          { x: 600, y: 348, heat: 0.8 },
          { x: 760, y: 345, heat: 0.7 },
          { x: 900, y: 326, heat: 0.6 },
        ],
      },
    ],
  },
  {
    id: 'split-double',
    title: 'Split-House Double',
    badge: 'TAKE-OUT · HIT',
    rinkId: 'skye',
    description: 'Two Amber counters sit staggered on the 4-foot. Unleash an 86% take-out into the nose-right pocket to spill both.',
    end: 5,
    totalEnds: 6,
    hammer: 'amber',
    turnTeam: 'crimson',
    endHistory: [
      { end: 1, team: 'amber', points: 2 },
      { end: 2, team: 'crimson', points: 2 },
      { end: 3, team: 'amber', points: 1 },
      { end: 4, team: 'crimson', points: 2 },
    ],
    crimsonThrown: 5,
    amberThrown: 5,
    defaultTurn: -1,
    defaultWeightPct: 0.86,
    defaultAimY: 268,
    stones: [
      { id: 'c1', team: 'crimson', x: 696, y: 196, angle: 0.8 },
      { id: 'a1', team: 'amber', x: 938, y: 262, angle: 1.2 },
      { id: 'a2', team: 'amber', x: 984, y: 298, angle: 2.5 },
      { id: 'c2', team: 'crimson', x: 998, y: 204, angle: 0.2 },
      { id: 'a3', team: 'amber', x: 1038, y: 222, angle: 1.6 },
    ],
    wakes: [
      {
        team: 'amber',
        freshness: 0.34,
        points: [
          { x: 240, y: 214, heat: 0.7 },
          { x: 480, y: 222, heat: 0.72 },
          { x: 700, y: 238, heat: 0.68 },
          { x: 890, y: 260, heat: 0.6 },
        ],
      },
    ],
  },
  {
    id: 'button-freeze',
    title: 'Button Freeze',
    badge: 'PRECISION · DRAW',
    rinkId: 'glenfarg',
    description: 'Nestle gently onto the front face of Amber’s pin stone on Glenfarg’s razor-keen championship ice.',
    end: 3,
    totalEnds: 6,
    hammer: 'crimson',
    turnTeam: 'crimson',
    endHistory: [
      { end: 1, team: 'crimson', points: 2 },
      { end: 2, team: 'amber', points: 2 },
    ],
    crimsonThrown: 4,
    amberThrown: 5,
    defaultTurn: 1,
    defaultWeightPct: 0.41,
    defaultAimY: 226,
    stones: [
      { id: 'a1', team: 'amber', x: 966, y: 278, angle: 1.1 },
      { id: 'a2', team: 'amber', x: 744, y: 266, angle: 2.0 },
      { id: 'c1', team: 'crimson', x: 912, y: 344, angle: 0.6 },
      { id: 'c2', team: 'crimson', x: 1020, y: 214, angle: 1.8 },
    ],
    wakes: [
      {
        team: 'amber',
        freshness: 0.4,
        points: [
          { x: 220, y: 242, heat: 0.74 },
          { x: 450, y: 252, heat: 0.8 },
          { x: 690, y: 262, heat: 0.76 },
          { x: 900, y: 274, heat: 0.7 },
        ],
      },
    ],
  },
  {
    id: 'runback-raise',
    title: 'Runback Raise',
    badge: 'PROMOTION · RAISE',
    rinkId: 'loch',
    description: 'Drive your own centerline guard straight back into the tee to eject Amber and stick for Shot Rock.',
    end: 4,
    totalEnds: 6,
    hammer: 'amber',
    turnTeam: 'crimson',
    endHistory: [
      { end: 1, team: 'crimson', points: 1 },
      { end: 2, team: 'amber', points: 2 },
      { end: 3, team: 'crimson', points: 2 },
    ],
    crimsonThrown: 5,
    amberThrown: 6,
    defaultTurn: 1,
    defaultWeightPct: 0.74,
    defaultAimY: 254,
    stones: [
      { id: 'c1', team: 'crimson', x: 738, y: 278, angle: 0.4 },
      { id: 'a1', team: 'amber', x: 954, y: 278, angle: 1.4 },
      { id: 'a2', team: 'amber', x: 924, y: 326, angle: 2.3 },
      { id: 'c2', team: 'crimson', x: 1030, y: 242, angle: 1.9 },
    ],
    wakes: [],
  },
  {
    id: 'burn-wake-steal',
    title: 'Burn-the-Wake Steal',
    badge: 'WAKE CARRY · DRAW',
    rinkId: 'loch',
    description: 'Cross two persistent melted wakes to carry dead-weight draw pace straight to the 4-foot without over-curling.',
    end: 3,
    totalEnds: 6,
    hammer: 'crimson',
    turnTeam: 'crimson',
    endHistory: [
      { end: 1, team: 'crimson', points: 2 },
      { end: 2, team: 'amber', points: 2 },
    ],
    crimsonThrown: 4,
    amberThrown: 5,
    defaultTurn: 1,
    defaultWeightPct: 0.43,
    defaultAimY: 212,
    stones: [
      { id: 'a1', team: 'amber', x: 704, y: 252, angle: 0.6 },
      { id: 'c1', team: 'crimson', x: 762, y: 324, angle: 2.1 },
      { id: 'a2', team: 'amber', x: 944, y: 294, angle: 1.5 },
      { id: 'a3', team: 'amber', x: 1008, y: 246, angle: 0.3 },
      { id: 'c2', team: 'crimson', x: 1044, y: 332, angle: 2.8 },
    ],
    wakes: [
      {
        team: 'crimson',
        freshness: 0.56,
        points: [
          { x: 210, y: 258, heat: 0.85 },
          { x: 390, y: 238, heat: 0.9 },
          { x: 580, y: 230, heat: 0.86 },
          { x: 780, y: 236, heat: 0.82 },
          { x: 940, y: 266, heat: 0.72 },
        ],
      },
      {
        team: 'amber',
        freshness: 0.36,
        points: [
          { x: 220, y: 306, heat: 0.75 },
          { x: 430, y: 318, heat: 0.8 },
          { x: 640, y: 318, heat: 0.72 },
          { x: 840, y: 304, heat: 0.66 },
          { x: 960, y: 292, heat: 0.6 },
        ],
      },
    ],
  },
  {
    id: 'blank-hammer',
    title: 'Blank-End Retain',
    badge: 'PEEL · HAMMER',
    rinkId: 'glenfarg',
    description: 'Holding the hammer in a tied end, peel the lone Amber stone out through the backline to keep last rock for next end.',
    end: 5,
    totalEnds: 6,
    hammer: 'crimson',
    turnTeam: 'crimson',
    endHistory: [
      { end: 1, team: 'amber', points: 1 },
      { end: 2, team: 'crimson', points: 2 },
      { end: 3, team: 'amber', points: 1 },
      { end: 4, team: 'crimson', points: 0 },
    ],
    crimsonThrown: 7,
    amberThrown: 8,
    defaultTurn: -1,
    defaultWeightPct: 0.96,
    defaultAimY: 282,
    stones: [
      { id: 'a1', team: 'amber', x: 964, y: 280, angle: 0.9 },
      { id: 'c1', team: 'crimson', x: 812, y: 158, angle: 1.7 },
    ],
    wakes: [],
  },
]);

export function makeStone(id, team, x, y, angle = 0) {
  return {
    id,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    angle,
    omega: 0,
    turnDir: 0,
    hitSpin: 0,
    removed: false,
    freshDelivered: false,
  };
}

export function getClinicScenario(id) {
  return CLINIC_SCENARIOS.find((s) => s.id === id) || CLINIC_SCENARIOS[0];
}

// Re-export sheet anchor for convenience.
export { SHEET };
