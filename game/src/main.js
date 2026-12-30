// Application bootstrap, 120 Hz fixed-timestep loop, UI wiring, and read-only inspection API.

import { PHYSICS } from './config.js';
import { SoundEngine } from './audio.js';
import { HudView } from './hud.js';
import { InputController } from './input.js';
import { MatchEngine } from './match.js';
import { SheetRenderer } from './renderer.js';
import { computeTotalsFromHistory } from './rules.js';
import { ScoreboardView } from './scoreboard.js';

function boot() {
  const cabinet = document.getElementById('cabinet');
  const canvas = document.getElementById('sheet-canvas');
  const scoreboardEl = document.getElementById('scoreboard');
  const deckEl = document.getElementById('control-deck');
  const overlayEl = document.getElementById('overlay-panel');
  const toastEl = document.getElementById('toast-banner');
  const modalBackdrop = document.getElementById('modal-backdrop');
  const modalCard = document.getElementById('modal-card');

  const sound = new SoundEngine();
  const renderer = new SheetRenderer(canvas);
  renderer.resize();

  let hud = null;
  const match = new MatchEngine(sound, (text, tone, dur) => hud?.showToast(text, tone, dur));

  const scoreboard = new ScoreboardView(scoreboardEl, {
    rink: () => hud.openModal('rink', match.rink.id, match.matchMode),
    clinic: () => hud.openModal('clinic', match.rink.id, match.matchMode),
    mode: () => hud.openModal('mode', match.rink.id, match.matchMode),
    sound: () => {
      sound.toggleMute();
      scoreboard.render(buildUiState());
    },
    help: () => hud.openModal('help', match.rink.id, match.matchMode),
  });

  hud = new HudView(deckEl, overlayEl, toastEl, modalBackdrop, modalCard, {
    setTurn: (d) => match.setTurn(d),
    setWeight: (pct) => match.setWeight(pct),
    primaryAction: () => match.primaryAction(),
    selectRink: (id) => {
      match.setRink(id);
      cabinet.setAttribute('data-rink', id);
      hud.showToast(`SHEET: ${match.rink.name}`, '', 2.2);
    },
    selectClinic: (id) => {
      match.loadClinic(id);
      cabinet.setAttribute('data-rink', match.rink.id);
    },
    selectMode: (m) => {
      match.startNewMatch(m, match.rink.id);
      cabinet.setAttribute('data-rink', match.rink.id);
    },
  });

  const input = new InputController(canvas, {
    unlockAudio: () => sound.unlock(),
    setTurn: (d) => match.setTurn(d),
    nudgeWeight: (dw) => match.nudgeWeight(dw),
    setAimY: (y) => match.setAimY(y),
    nudgeAim: (dy) => match.nudgeAim(dy),
    primaryAction: () => match.primaryAction(),
    isSliding: () => match.mode === 'sliding',
    isAiming: () => match.mode === 'aim',
    closeModal: () => hud.closeModal(),
    resetMatch: () => match.startNewMatch(match.matchMode, match.rink.id),
  });
  input.attach();

  window.addEventListener('resize', () => renderer.resize());
  modalBackdrop.addEventListener('click', (ev) => {
    if (ev.target === modalBackdrop) hud.closeModal();
  });

  function buildUiState() {
    return {
      ...match,
      muted: sound.muted,
      remainingCrimson: match.remainingCrimson,
      remainingAmber: match.remainingAmber,
      isAiTurn: match.isAiTurn,
      humanCanSweep: match.humanCanSweep,
    };
  }

  // Optional showcase query param for offline deterministic visual review.
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  if (scene) {
    match.loadShowcase(scene);
    cabinet.setAttribute('data-rink', match.rink.id);
  }

  let acc = 0;
  let lastTs = performance.now();
  let simTime = 0;

  function renderFrame() {
    const ui = buildUiState();
    renderer.render(ui, simTime);
    scoreboard.render(ui);
    hud.updateDeck(ui);
    hud.updateOverlay(ui);
  }

  function frame(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    acc += rawDt;
    const sample = input.sample(rawDt);

    while (acc >= PHYSICS.fixedDt) {
      match.step(PHYSICS.fixedDt, sample);
      acc -= PHYSICS.fixedDt;
      simTime += PHYSICS.fixedDt;
    }

    hud.tickToast(rawDt);
    renderFrame();
    requestAnimationFrame(frame);
  }

  renderFrame();
  requestAnimationFrame(frame);

  // Clean public inspection hook for offline verification.
  window.PEBBLEWAKE = {
    getState: () => ({
      mode: match.mode,
      rink: match.rink.id,
      end: match.end,
      totalEnds: match.totalEnds,
      hammer: match.hammer,
      turnTeam: match.turnTeam,
      totals: computeTotalsFromHistory(match.endHistory),
      endHistory: match.endHistory,
      stones: match.stones.map((s) => ({ id: s.id, team: s.team, x: Number(s.x.toFixed(1)), y: Number(s.y.toFixed(1)), removed: s.removed })),
      wakeStats: match.iceMemory.getWakeStats(),
      remainingCrimson: match.remainingCrimson,
      remainingAmber: match.remainingAmber,
    }),
    loadShowcase: (key) => {
      match.loadShowcase(key);
      cabinet.setAttribute('data-rink', match.rink.id);
      renderFrame();
    },
    setRink: (id) => {
      match.setRink(id);
      cabinet.setAttribute('data-rink', id);
      renderFrame();
    },
    loadClinic: (id) => {
      match.loadClinic(id);
      cabinet.setAttribute('data-rink', match.rink.id);
      renderFrame();
    },
    startMatch: (m) => {
      match.startNewMatch(m, match.rink.id);
      renderFrame();
    },
    throwNow: (aimY, weightPct, turnDir) => {
      match.setTurn(turnDir);
      match.setWeight(weightPct);
      match.setAimY(aimY);
      match.throwActiveStone();
    },
    stepTicks: (n, wantSweep = false) => {
      for (let i = 0; i < n; i++) {
        match.step(PHYSICS.fixedDt, { wantSweep, scrubImpulse: wantSweep ? 0.85 : 0 });
        simTime += PHYSICS.fixedDt;
      }
      renderFrame();
    },
  };
}

boot();
