// Match state machine: turns, 5-rock FGZ, AI Skip, hammer handoff, clinic & showcase states.
import { SHEET, clamp, getRinkById, oppositeTeam } from './config.js';
import { IceMemory } from './ice.js';
import { predictStonePath, speedForWeightPct, stepWorld } from './physics.js';
import { evaluateFgzViolation, isHogLineViolation, isOutOfBounds, measureHouse, nextHammerTeam, snapshotFgzStones } from './rules.js';
import { getClinicScenario, makeStone } from './scenarios.js';
import { chooseAiShot } from './skip_ai.js';
import { SweepController } from './sweep.js';

const st = (id, t, x, y, a = 0) => makeStone(id, t, x, y, a);
const wp = (arr) => arr.map(([x, y, heat = 0.78, width]) => ({ x, y, heat, ...(width ? { width } : {}) }));
const eh = (...pairs) => pairs.map(([team, points], i) => ({ end: i + 1, team, points }));

export class MatchEngine {
  constructor(sound, onToast) {
    this.sound = sound; this.onToast = onToast;
    this.rink = getRinkById('loch'); this.iceMemory = new IceMemory(); this.sweepCtrl = new SweepController();
    this.matchMode = '6end'; this.modeLabel = '6-End Championship'; this.totalEnds = 6;
    this.end = 1; this.hammer = 'amber'; this.turnTeam = 'crimson'; this.endHistory = [];
    this.crimsonThrown = 0; this.amberThrown = 0; this.stones = []; this.activeStone = null;
    this.preShotSnapshot = []; this.mode = 'aim'; this.aimY = SHEET.centerY - 58; this.turnDir = 1;
    this.weightPct = 0.43; this.skipHint = "LINE'S GOOD"; this.skipTargetX = SHEET.teeX - 18;
    this.aiThinkTimer = 0; this.aiTargetSweep = 0; this.shotImpactsCount = 0; this.settleTimer = 0;
    this.caliperProgress = 0; this.showCaliper = false; this.showSweepers = false;
    this.freezeShowcase = false; this.motionTrails = null; this.measure = measureHouse([]); this.prediction = null;
    this.startNewMatch('6end', 'loch');
  }

  get remainingCrimson() { return Math.max(0, SHEET.stonesPerTeam - this.crimsonThrown); }
  get remainingAmber() { return Math.max(0, SHEET.stonesPerTeam - this.amberThrown); }
  get isAiTurn() { return this.matchMode !== 'hotseat' && this.turnTeam === 'amber' && this.mode === 'aim'; }
  get humanCanSweep() { return this.mode === 'sliding' && this.activeStone && (this.matchMode === 'hotseat' || this.activeStone.team === 'crimson'); }

  setRink(id) { this.freezeShowcase = false; this.rink = getRinkById(id); this.refreshPrediction(); }

  startNewMatch(matchMode = this.matchMode, rinkId = this.rink.id) {
    this.matchMode = matchMode;
    this.totalEnds = matchMode === '4end' ? 4 : 6;
    this.modeLabel = matchMode === 'hotseat' ? '2-Player Hotseat · 6 Ends' : matchMode === '4end' ? '4-End Quick Bonspiel' : '6-End Championship';
    this.rink = getRinkById(rinkId); this.end = 1; this.hammer = 'amber'; this.endHistory = [];
    this.startEnd(); this.sound.playBrassBell(); this.onToast(`${this.rink.name} · END 1 BEGINS`, '', 2.4);
  }

  startEnd() {
    this.stones = []; this.crimsonThrown = 0; this.amberThrown = 0; this.activeStone = null;
    this.iceMemory.reset(); this.sweepCtrl.resetForShot(); this.sweepCtrl.clearEffects();
    this.showCaliper = false; this.showSweepers = false; this.freezeShowcase = false; this.motionTrails = null;
    this.caliperProgress = 0; this.turnTeam = oppositeTeam(this.hammer); this.mode = 'aim';
    this.weightPct = 0.43; this.turnDir = 1; this.aimY = SHEET.centerY - 48;
    this.skipHint = this.end === 1 ? 'DRAW THE BUTTON' : 'HOLD CENTER';
    this.spawnHackStone(); this.measure = measureHouse(this.stones); this.refreshPrediction();
  }

  spawnHackStone() {
    const n = this.turnTeam === 'crimson' ? this.crimsonThrown + 1 : this.amberThrown + 1;
    this.activeStone = st(`${this.turnTeam[0]}-${this.end}-${n}`, this.turnTeam, SHEET.deliveryX, SHEET.centerY, 0);
    this.stones.push(this.activeStone);
  }

  loadClinic(id) {
    const sc = getClinicScenario(id);
    this.rink = getRinkById(sc.rinkId); this.modeLabel = `Clinic: ${sc.title}`;
    this.end = sc.end; this.totalEnds = sc.totalEnds; this.hammer = sc.hammer; this.turnTeam = sc.turnTeam;
    this.endHistory = sc.endHistory.map((e) => ({ ...e }));
    this.crimsonThrown = sc.crimsonThrown; this.amberThrown = sc.amberThrown;
    this.iceMemory.reset(); this.sweepCtrl.resetForShot(); this.sweepCtrl.clearEffects();
    this.showCaliper = false; this.showSweepers = false; this.freezeShowcase = false; this.motionTrails = null;
    this.stones = sc.stones.map((s) => st(s.id, s.team, s.x, s.y, s.angle));
    for (const w of sc.wakes) this.iceMemory.stampSyntheticWake(w.points, w.team, w.freshness, 0.72);
    this.turnDir = sc.defaultTurn; this.weightPct = sc.defaultWeightPct; this.aimY = sc.defaultAimY;
    this.skipHint = sc.badge; this.mode = 'aim';
    this.spawnHackStone(); this.measure = measureHouse(this.stones); this.refreshPrediction();
    this.onToast(`${sc.title.toUpperCase()} — ${sc.badge}`, sc.turnTeam, 3.0);
  }

  loadShowcase(key) {
    this.iceMemory.reset(); this.sweepCtrl.resetForShot(); this.sweepCtrl.clearEffects();
    this.showCaliper = false; this.showSweepers = false; this.motionTrails = null; this.prediction = null;
    this.freezeShowcase = true; this.totalEnds = 6;
    if (key === 'cover') {
      this.rink = getRinkById('loch'); this.modeLabel = '6-End Championship';
      this.end = 4; this.hammer = 'crimson'; this.turnTeam = 'crimson';
      this.endHistory = eh(['amber', 2], ['crimson', 3], ['amber', 1]);
      this.stones = [st('ga1', 'amber', 724, 248, 0.6), st('gc1', 'crimson', 686, 336, 2.2), st('ha2', 'amber', 930, 294, 1.3), st('hc2', 'crimson', 974, 260, 0.4), st('ha3', 'amber', 1022, 334, 2.7), st('hc3', 'crimson', 1038, 224, 1.9), st('ha4', 'amber', 892, 356, 0.9)];
      this.iceMemory.stampSyntheticWake(wp([[185, 318, 0.72], [350, 344, 0.78], [525, 362, 0.8], [695, 366, 0.75], [855, 358, 0.68]]), 'amber', 0.34, 0.58);
      const act = st('act-c4', 'crimson', 626, 206, 1.1);
      Object.assign(act, { vx: 285, vy: 26, turnDir: 1, omega: 2.0 });
      this.stones.push(act); this.activeStone = act; this.crimsonThrown = 4; this.amberThrown = 4;
      this.iceMemory.stampSyntheticWake(wp([[158, 266, 0.68, 12], [245, 244, 0.84, 14], [338, 224, 0.92, 16], [432, 210, 0.96, 18], [528, 204, 1, 20], [620, 206, 1, 21], [660, 210, 0.96, 19]]), 'crimson', 1, 0.92);
      Object.assign(this, { aimY: 212, skipTargetX: 918, turnDir: 1, weightPct: 0.43, showSweepers: true, mode: 'sliding' });
      Object.assign(this.sweepCtrl, { active: true, heat: 0.86, scrubPhase: 2.4, callout: 'HURRY HARD!', calloutTimer: 99 });
      this.sweepCtrl.emitFrostSpray(626, 206, 285, 26, 36, 1.25);
      this.prediction = { unswept: predictStonePath({ startX: 626, startY: 206, targetX: 930, targetY: 266, speed: 315, turnDir: 1, rink: this.rink }), swept: null, wakeCarryFt: 8.6 };
      this.measure = measureHouse(this.stones); this.onToast('', '', 0);
    } else if (key === 'aim') {
      this.rink = getRinkById('loch'); this.modeLabel = '6-End Championship';
      this.end = 3; this.hammer = 'crimson'; this.turnTeam = 'crimson';
      this.endHistory = eh(['crimson', 2], ['amber', 2]);
      this.stones = [st('a1', 'amber', 694, 266, 0.7), st('a2', 'amber', 748, 336, 1.5), st('c1', 'crimson', 874, 348, 2.2), st('a3', 'amber', 954, 294, 0.3), st('c2', 'crimson', 1020, 236, 1.1), st('a4', 'amber', 1044, 322, 2.8), st('c3', 'crimson', 990, 190, 0.6)];
      this.crimsonThrown = 3; this.amberThrown = 4;
      this.iceMemory.stampSyntheticWake(wp([[180, 244, 0.8], [340, 222, 0.88], [515, 210, 0.9], [690, 212, 0.82], [860, 234, 0.7]]), 'crimson', 0.58, 0.74);
      this.iceMemory.stampSyntheticWake(wp([[190, 312, 0.7], [390, 330, 0.75], [610, 334, 0.72], [825, 324, 0.65]]), 'amber', 0.34, 0.55);
      Object.assign(this, { turnDir: 1, weightPct: 0.43, aimY: 172, skipTargetX: 918, skipHint: 'RIDE THE WAKE', mode: 'aim' });
      this.spawnHackStone(); this.measure = measureHouse(this.stones); this.refreshPrediction();
      this.prediction.wakeCarryFt = 9.4; this.onToast('', '', 0);
    } else if (key === 'clash') {
      this.rink = getRinkById('skye'); this.modeLabel = 'Outdoor Twilight Bonspiel';
      this.end = 5; this.hammer = 'amber'; this.turnTeam = 'crimson';
      this.endHistory = eh(['amber', 2], ['crimson', 2], ['amber', 1], ['crimson', 2]);
      const cOut = st('c-out', 'crimson', 1244, 140, 0.2); cOut.removed = true;
      const sh = st('act-c3', 'crimson', 928, 266, 1.8); Object.assign(sh, { vx: 110, vy: -26, turnDir: -1, omega: -1.6 });
      this.stones = [st('c1', 'crimson', 688, 198, 0.5), st('c2', 'crimson', 986, 206, 2), st('af1', 'amber', 1034, 242, 1.4), st('af2', 'amber', 1072, 318, 2.6), st('ao', 'amber', 1106, 368, 0.8), cOut, sh];
      this.activeStone = sh; this.crimsonThrown = 5; this.amberThrown = 5;
      this.iceMemory.stampSyntheticWake(wp([[170, 274, 0.72, 12], [320, 266, 0.86, 15], [470, 262, 0.94, 18], [620, 260, 0.98, 20], [770, 262, 0.94, 20], [896, 265, 0.88, 18]]), 'crimson', 0.96, 0.9);
      Object.assign(this.sweepCtrl, { pullBack: true, callout: 'WHOA!', calloutTimer: 99 });
      this.sweepCtrl.emitImpactBurst(962, 272, 1); this.sweepCtrl.emitImpactBurst(1018, 294, 0.92);
      Object.assign(this.sweepCtrl.shockwaves[0], { radius: 48, life: 0.48 });
      Object.assign(this.sweepCtrl.shockwaves[1], { radius: 38, life: 0.46 });
      this.motionTrails = [{ x0: 966, y0: 266, x1: 1034, y1: 242 }, { x0: 992, y0: 288, x1: 1072, y1: 318 }, { x0: 1018, y0: 320, x1: 1106, y1: 368 }];
      Object.assign(this, { showSweepers: true, aimY: 266, skipTargetX: 950, weightPct: 0.86, turnDir: -1, mode: 'sliding' });
      this.measure = measureHouse(this.stones); this.onToast('DOUBLE TAKE-OUT · SHOT ROCK', 'crimson', 10);
    } else if (key === 'measure') {
      this.rink = getRinkById('loch'); this.modeLabel = '6-End Championship';
      this.end = 6; this.hammer = 'crimson'; this.turnTeam = 'crimson';
      this.endHistory = eh(['crimson', 2], ['amber', 2], ['crimson', 2], ['amber', 1], ['amber', 1], ['crimson', 2]);
      this.stones = [st('cw1', 'crimson', 949.1, 267.1, 0.8), st('cw2', 'crimson', 995.9, 291.1, 2.1), st('ao1', 'amber', 936.6, 311.4, 1.4), st('ao2', 'amber', 1044, 214, 0.5), st('cg', 'crimson', 734, 250, 2.7), st('ag', 'amber', 762, 336, 1)];
      this.crimsonThrown = 8; this.amberThrown = 8;
      this.iceMemory.stampSyntheticWake(wp([[180, 214, 0.78], [380, 208, 0.88], [580, 218, 0.86], [780, 242, 0.76], [922, 266, 0.65]]), 'crimson', 0.74, 0.76);
      this.iceMemory.stampSyntheticWake(wp([[200, 344, 0.72], [440, 358, 0.8], [680, 354, 0.75], [896, 320, 0.62]]), 'amber', 0.42, 0.6);
      this.measure = measureHouse(this.stones);
      Object.assign(this, { showCaliper: true, caliperProgress: 1, mode: 'match_over', aimY: 266, skipTargetX: 950 });
      this.onToast('', '', 0);
    }
  }

  setTurn(dir) { if (this.mode === 'aim') { this.freezeShowcase = false; this.turnDir = dir === 0 ? 0 : dir > 0 ? 1 : -1; this.sound.playClick(); this.refreshPrediction(); } }
  setWeight(pct) { if (this.mode === 'aim') { this.freezeShowcase = false; this.weightPct = clamp(pct, 0, 1); this.refreshPrediction(); } }
  nudgeWeight(d) { this.setWeight(this.weightPct + d); }
  setAimY(y) { if (this.mode === 'aim') { this.freezeShowcase = false; this.aimY = clamp(y, SHEET.topRail + 34, SHEET.bottomRail - 34); this.refreshPrediction(); } }
  nudgeAim(d) { this.setAimY(this.aimY + d); }

  refreshPrediction() {
    if (this.mode !== 'aim') { this.prediction = null; return; }
    const speed = speedForWeightPct(this.weightPct, this.rink);
    const others = this.stones.filter((s) => s.id !== this.activeStone?.id);
    const base = { targetX: SHEET.teeX, targetY: this.aimY, speed, turnDir: this.turnDir, rink: this.rink, iceMemory: this.iceMemory, stones: others };
    const unswept = predictStonePath({ ...base, sweepHeat: 0 });
    const swept = predictStonePath({ ...base, sweepHeat: 0.78 });
    this.skipTargetX = SHEET.teeX - 18;
    this.prediction = { unswept, swept, wakeCarryFt: Math.max(unswept.wakeCarryFt, swept.wakeCarryFt) };
  }

  throwActiveStone() {
    if (this.mode !== 'aim' || !this.activeStone) return;
    this.freezeShowcase = false; this.motionTrails = null;
    this.preShotSnapshot = snapshotFgzStones(this.stones.filter((s) => s.id !== this.activeStone.id));
    this.shotImpactsCount = 0;
    const speed = speedForWeightPct(this.weightPct, this.rink);
    const ang = Math.atan2(this.aimY - this.activeStone.y, SHEET.teeX - this.activeStone.x);
    Object.assign(this.activeStone, { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, turnDir: this.turnDir, omega: this.turnDir * 1.8, hitSpin: 0 });
    if (this.turnTeam === 'crimson') this.crimsonThrown++; else this.amberThrown++;
    this.iceMemory.ageWakesForNextShot(this.rink.wakePersist);
    this.iceMemory.beginShot(this.activeStone.id, this.activeStone.team);
    this.sweepCtrl.resetForShot();
    this.sweepCtrl.triggerCallout(this.weightPct > 0.72 ? 'UP WEIGHT!' : 'CLEAN!', this.activeStone.team, 1.5);
    this.mode = 'sliding'; this.prediction = null; this.sound.playClick();
  }

  primaryAction() {
    if (this.mode === 'aim' && !this.isAiTurn) this.throwActiveStone();
    else if (this.mode === 'end_over') { this.end++; this.startEnd(); this.sound.playBrassBell(); }
    else if (this.mode === 'match_over') this.startNewMatch(this.matchMode, this.rink.id);
  }

  step(dt, inputSample) {
    if (this.freezeShowcase) return;
    this.iceMemory.tick(dt);
    if (this.mode === 'aim' && this.isAiTurn) {
      if ((this.aiThinkTimer += dt) > 0.75) {
        this.aiThinkTimer = 0;
        const plan = chooseAiShot({ stones: this.stones, team: this.turnTeam, rink: this.rink, iceMemory: this.iceMemory, hammer: this.hammer, rocksThrownInEnd: this.crimsonThrown + this.amberThrown });
        Object.assign(this, { aimY: plan.aimY, turnDir: plan.turnDir, weightPct: plan.weightPct, aiTargetSweep: plan.sweepStrategy });
        this.throwActiveStone();
      }
      return;
    }
    if (this.mode === 'sliding') {
      const wantSweep = this.humanCanSweep ? inputSample.wantSweep : (this.aiTargetSweep > 0.4 && this.activeStone && this.activeStone.x < SHEET.teeX - 30);
      this.sweepCtrl.update(dt, this.activeStone, wantSweep, this.humanCanSweep ? inputSample.scrubImpulse : 0, this.iceMemory, true);
      if (this.sweepCtrl.active && Math.random() < 0.04) this.sweepCtrl.triggerCallout('HURRY HARD!', this.activeStone.team, 0.9);
      else if (this.sweepCtrl.pullBack && this.sweepCtrl.calloutTimer <= 0) this.sweepCtrl.triggerCallout('WHOA!', this.activeStone.team, 0.9);
      const { anyMoving } = stepWorld(this.stones, dt, this.rink, this.activeStone?.id ?? null, this.sweepCtrl.heat, this.iceMemory, (hit) => {
        this.shotImpactsCount++; this.sweepCtrl.emitImpactBurst(hit.x, hit.y, hit.intensity); this.sound.playGraniteClack(hit.intensity);
        if (this.shotImpactsCount >= 2) this.onToast('DOUBLE TAKE-OUT · SHOT ROCK', this.activeStone?.team ?? '', 2.4);
      });
      for (const s of this.stones) if (!s.removed && isOutOfBounds(s)) { s.removed = true; s.vx = 0; s.vy = 0; }
      const spd = this.activeStone ? Math.hypot(this.activeStone.vx, this.activeStone.vy) : 0;
      this.sound.updateSlideAudio(spd, this.sweepCtrl.heat, this.sweepCtrl.scrubPhase);
      this.measure = measureHouse(this.stones);
      if (!anyMoving && (this.settleTimer += dt) > 0.35) { this.settleTimer = 0; this.finishShot(); }
      else if (anyMoving) this.settleTimer = 0;
      return;
    }
    this.sound.updateSlideAudio(0, 0, 0);
    this.sweepCtrl.update(dt, null, false, 0, this.iceMemory, false);
    if (this.showCaliper && this.caliperProgress < 1) this.caliperProgress = Math.min(1, this.caliperProgress + dt * 2.1);
  }

  finishShot() {
    this.iceMemory.endShot();
    const rocksThrown = this.crimsonThrown + this.amberThrown, shooter = this.activeStone;
    if (shooter && !shooter.removed && isHogLineViolation(shooter)) {
      shooter.removed = true; this.onToast('HOG LINE VIOLATION · STONE REMOVED', shooter.team, 2.6);
    }
    if (shooter) {
      const fgz = evaluateFgzViolation(this.preShotSnapshot, this.stones, shooter.id, rocksThrown);
      if (fgz.violated) {
        shooter.removed = true;
        for (const snap of fgz.restored) {
          const live = this.stones.find((s) => s.id === snap.id);
          if (live) Object.assign(live, { removed: false, x: snap.x, y: snap.y, vx: 0, vy: 0 });
        }
        this.onToast('FGZ VIOLATION · GUARD RESTORED', shooter.team, 3.0);
      }
    }
    this.measure = measureHouse(this.stones); this.showSweepers = false;
    if (this.crimsonThrown >= SHEET.stonesPerTeam && this.amberThrown >= SHEET.stonesPerTeam) { this.finishEnd(); return; }
    this.turnTeam = oppositeTeam(this.turnTeam); this.mode = 'aim';
    this.spawnHackStone(); this.refreshPrediction();
  }

  finishEnd() {
    this.measure = measureHouse(this.stones);
    this.showCaliper = this.measure.allInHouse.length > 0; this.caliperProgress = 0;
    const rec = { end: this.end, team: this.measure.winner ?? this.hammer, points: this.measure.points };
    this.endHistory.push(rec);
    this.hammer = nextHammerTeam(this.hammer, this.measure.winner, this.measure.points);
    this.sound.playBrassBell();
    if (this.end >= this.totalEnds) { this.mode = 'match_over'; this.onToast('FINAL MEASURE COMPLETE', '', 3.5); }
    else { this.mode = 'end_over'; this.onToast(rec.points > 0 ? `END ${this.end}: ${rec.team.toUpperCase()} +${rec.points}` : `END ${this.end}: BLANK END`, rec.team, 3.2); }
  }
}
