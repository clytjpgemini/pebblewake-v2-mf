// Sheet dimensions, physics constants, team palettes, weight presets, and heritage rinks.

export const CANVAS_W = 1280;
export const CANVAS_H = 556;

export const SHEET = Object.freeze({
  topRail: 86,
  bottomRail: 470,
  leftWall: 58,
  rightWall: 1218,
  centerY: 278,
  hackLineX: 96,
  deliveryX: 126,
  nearHogX: 300,
  farHogX: 560,
  teeX: 960,
  backX: 1130,
  bumperX: 1218,
  houseR12: 168,
  houseR8: 112,
  houseR4: 56,
  buttonR: 20,
  stoneR: 20,
  stonesPerTeam: 8,
  fgzMaxRocks: 5,
  // Real-world conversion for authentic caliper measures (12-ft house radius = 1.829 m = 182.9 cm).
  cmPerPx: 182.9 / 168,
  ftPerPx: 12 / 168,
});

export const PHYSICS = Object.freeze({
  fixedDt: 1 / 120,
  restitution: 0.88,
  spinTransfer: 0.24,
  baseStopSpeed: 4.2,
  minLaunchSpeed: 290,
  maxLaunchSpeed: 840,
  maxAimYOffset: 158,
  wakeCellX: 16,
  wakeCellY: 16,
  wakeDragBonus: 0.30,
  wakeCurlReduction: 0.42,
  activeSweepDragBonus: 0.36,
  activeSweepCurlReduction: 0.44,
});

export const TEAMS = Object.freeze({
  crimson: {
    id: 'crimson',
    name: 'CRIMSON',
    short: 'CRM',
    club: 'Cairn Thistle',
    handle: '#e6302a',
    handleHi: '#ff8a84',
    handleLo: '#7e120e',
    sweater: '#a72424',
    trim: '#f3d8a0',
    tartan: '#6d1616',
    collar: '#d89b42',
    ringGlow: 'rgba(235, 65, 55, 0.55)',
  },
  amber: {
    id: 'amber',
    name: 'AMBER',
    short: 'AMB',
    club: 'Brae Heather',
    handle: '#f2b705',
    handleHi: '#ffea86',
    handleLo: '#875c02',
    sweater: '#b9830a',
    trim: '#fff1c9',
    tartan: '#314d3d',
    collar: '#d4a63a',
    ringGlow: 'rgba(244, 196, 48, 0.58)',
  },
});

// Calibrated target X positions for the 7 weight bands along the horizontal sheet.
export const WEIGHT_BANDS = Object.freeze([
  { id: 'guard', label: 'GUARD', targetX: 690, pct: 0.08, desc: 'Short front protection in the FGZ' },
  { id: 'top12', label: 'TOP 12', targetX: 816, pct: 0.25, desc: 'Front edge of the outer ring' },
  { id: 'draw', label: 'DRAW (TEE)', targetX: 960, pct: 0.43, desc: 'Pinpoint button draw weight' },
  { id: 'back8', label: 'BACK 8', targetX: 1054, pct: 0.57, desc: 'Deep cover behind the tee line' },
  { id: 'hitroll', label: 'HIT & ROLL', targetX: 1185, pct: 0.72, desc: 'Bump & settle behind cover' },
  { id: 'takeout', label: 'TAKE-OUT', targetX: 1410, pct: 0.86, desc: 'Cleanly remove opponent granite' },
  { id: 'peel', label: 'PEEL', targetX: 1760, pct: 1.0, desc: 'Clear guards with heavy pace' },
]);

export const RINKS = Object.freeze([
  {
    id: 'loch',
    name: 'LOCH CAIRN HALL',
    short: 'Loch Cairn',
    tag: 'Indoor Heritage Timber Club',
    subtitle: 'Balanced Pebble · Medium Curl',
    drag: 160,
    curl: 42,
    sweepPower: 1.0,
    wakePersist: 0.94,
    iceBase: '#d8e9f2',
    iceEdge: '#b8d4e4',
    iceGlow: 'rgba(255, 224, 152, 0.22)',
    ring12: '#23568a',
    ring8: '#eef6fb',
    ring4: '#aa2e3a',
    button: '#f7f1de',
    lineColor: 'rgba(34, 62, 86, 0.34)',
    hogColor: '#a6262f',
    deckTop: '#4f301b',
    deckBottom: '#341e11',
    ambientWarmth: 0.16,
    lightType: 'sconce',
  },
  {
    id: 'skye',
    name: 'SKYE FROST TARN',
    short: 'Skye Frost',
    tag: 'Outdoor Twilight Bonspiel',
    subtitle: 'Keen Ice · Heavy Late Curl',
    drag: 144,
    curl: 54,
    sweepPower: 1.12,
    wakePersist: 0.97,
    iceBase: '#bcd7eb',
    iceEdge: '#94b9d6',
    iceGlow: 'rgba(255, 174, 88, 0.26)',
    ring12: '#1a4971',
    ring8: '#e3f0f8',
    ring4: '#9d2d46',
    button: '#edf4f9',
    lineColor: 'rgba(25, 58, 86, 0.4)',
    hogColor: '#b5372b',
    deckTop: '#24313d',
    deckBottom: '#16202b',
    ambientWarmth: 0.22,
    lightType: 'torch',
  },
  {
    id: 'glenfarg',
    name: 'GLENFARG CHAMPIONSHIP',
    short: 'Glenfarg',
    tag: 'Arena Championship Sheet',
    subtitle: 'Ultra-Fast Ice · High Sweep Sensitivity',
    drag: 132,
    curl: 48,
    sweepPower: 1.28,
    wakePersist: 0.92,
    iceBase: '#e4f0f7',
    iceEdge: '#c8dfec',
    iceGlow: 'rgba(182, 224, 255, 0.24)',
    ring12: '#1c4f91',
    ring8: '#f5fafe',
    ring4: '#b82834',
    button: '#fbf8ed',
    lineColor: 'rgba(30, 58, 92, 0.3)',
    hogColor: '#c22932',
    deckTop: '#2a3039',
    deckBottom: '#1a1f26',
    ambientWarmth: 0.08,
    lightType: 'spot',
  },
]);

export function getRinkById(id) {
  return RINKS.find((r) => r.id === id) || RINKS[0];
}

export function oppositeTeam(teamId) {
  return teamId === 'crimson' ? 'amber' : 'crimson';
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
