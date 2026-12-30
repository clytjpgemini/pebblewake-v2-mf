// Bottom timber control deck, calibrated shot weight gauge, summary overlay, and club modals.
import { CLINIC_SCENARIOS } from './scenarios.js';
import { RINKS, WEIGHT_BANDS, clamp } from './config.js';
import { computeTotalsFromHistory } from './rules.js';

export function nearestWeightBand(pct) {
  return WEIGHT_BANDS.reduce((best, b) => (Math.abs(b.pct - pct) < Math.abs(best.pct - pct) ? b : best), WEIGHT_BANDS[0]);
}

export class HudView {
  constructor(deckEl, overlayEl, toastEl, modalBackdropEl, modalCardEl, handlers) {
    Object.assign(this, { deckEl, overlayEl, toastEl, modalBackdrop: modalBackdropEl, modalCard: modalCardEl, handlers });
    this.builtDeck = false;
    this.toastTimer = 0;
  }

  ensureDeck() {
    if (this.builtDeck) return;
    this.builtDeck = true;
    const ticks = WEIGHT_BANDS.map((b) => `<span data-band="${b.id}">${b.label}</span>`).join('');
    this.deckEl.innerHTML =
      `<div class="dk-section"><div class="dk-label">HANDLE<br/>TURN</div>` +
      `<button class="turn-btn" id="btn-turn-in" title="In-Turn (E)">↻ IN</button>` +
      `<button class="turn-btn" id="btn-turn-out" title="Out-Turn (Q)">↺ OUT</button></div>` +
      `<div class="dk-section dk-weight"><div class="wg-top"><span class="dk-label">CALIBRATED SHOT WEIGHT (WHEEL / W-S)</span>` +
      `<span class="wg-readout" id="wg-readout">DRAW (TEE) · 43%</span></div>` +
      `<div class="wg-track" id="wg-track"><div class="wg-marker" id="wg-marker" style="left:43%"></div></div>` +
      `<div class="wg-ticks" id="wg-ticks">${ticks}</div></div>` +
      `<div class="dk-section dk-wake"><span class="dk-label">ICE MEMORY WAKE</span>` +
      `<span class="wake-stat" id="wake-stat">MELT 0% · 0 WAKES</span><span class="wake-sub" id="wake-sub">CARRY +0.0ft</span></div>` +
      `<div class="dk-section dk-sweep"><div class="sw-wrap"><div style="display:flex;justify-content:space-between;align-items:center;">` +
      `<span class="dk-label">BROOM HEAT</span><span class="dk-label" id="sw-pct" style="color:#8beeff">0%</span></div>` +
      `<div class="sw-bar"><div class="sw-fill" id="sw-fill" style="width:0%"></div></div>` +
      `<span class="dk-label" style="font-size:8px;opacity:.8">SPACE / A-D SCRUB</span></div>` +
      `<button class="deliver-btn" id="btn-deliver">THROW</button></div>`;
    this.deckEl.querySelector('#btn-turn-in').addEventListener('click', () => this.handlers.setTurn(1));
    this.deckEl.querySelector('#btn-turn-out').addEventListener('click', () => this.handlers.setTurn(-1));
    this.deckEl.querySelector('#btn-deliver').addEventListener('click', () => this.handlers.primaryAction());
    const track = this.deckEl.querySelector('#wg-track');
    const apply = (ev) => {
      const r = track.getBoundingClientRect();
      this.handlers.setWeight(clamp((ev.clientX - r.left) / r.width, 0, 1));
    };
    let drag = false;
    track.addEventListener('pointerdown', (e) => { drag = true; track.setPointerCapture(e.pointerId); apply(e); });
    track.addEventListener('pointermove', (e) => { if (drag) apply(e); });
    track.addEventListener('pointerup', () => { drag = false; });
  }

  updateDeck(state) {
    this.ensureDeck();
    const q = (s) => this.deckEl.querySelector(s);
    q('#btn-turn-in').classList.toggle('active', state.turnDir === 1);
    q('#btn-turn-out').classList.toggle('active', state.turnDir === -1);
    const band = nearestWeightBand(state.weightPct);
    q('#wg-readout').textContent = `${band.label} · ${Math.round(state.weightPct * 100)}%`;
    q('#wg-marker').style.left = `${(state.weightPct * 100).toFixed(1)}%`;
    this.deckEl.querySelectorAll('#wg-ticks span').forEach((el) => el.classList.toggle('active', el.dataset.band === band.id));
    const st = state.iceMemory.getWakeStats();
    q('#wake-stat').textContent = `MELT ${st.coveragePct}% · ${st.wakeCount} ${st.wakeCount === 1 ? 'WAKE' : 'WAKES'}`;
    const carry = state.prediction?.wakeCarryFt ?? st.carryFeet;
    q('#wake-sub').textContent = carry > 0.1 ? `WAKE CARRY +${carry.toFixed(1)}ft` : 'PEBBLE FRESH';
    const heat = Math.round(state.sweepCtrl.heat * 100);
    q('#sw-pct').textContent = `${heat}%`;
    q('#sw-fill').style.width = `${state.mode === 'sliding' ? Math.max(heat, Math.round(state.sweepCtrl.stamina * 12)) : 0}%`;
    const btn = q('#btn-deliver');
    const isSlide = state.mode === 'sliding';
    btn.classList.toggle('sweeping', isSlide);
    if (isSlide) { btn.textContent = state.sweepCtrl.active ? 'SWEEP!' : 'HOLD SWEEP'; btn.disabled = !state.humanCanSweep; }
    else if (state.mode === 'end_over') { btn.textContent = 'NEXT END'; btn.disabled = false; }
    else if (state.mode === 'match_over') { btn.textContent = 'NEW MATCH'; btn.disabled = false; }
    else { btn.textContent = state.isAiTurn ? 'AI SKIP...' : 'THROW'; btn.disabled = Boolean(state.isAiTurn); }
  }

  showToast(text, tone = '', duration = 2.6) {
    if (!text) { this.toastEl.classList.add('hidden'); this.toastTimer = 0; return; }
    this.toastEl.textContent = text;
    this.toastEl.className = `toast-banner ${tone}`.trim();
    this.toastTimer = duration;
  }

  tickToast(dt) {
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) this.toastEl.classList.add('hidden');
  }

  updateOverlay(state) {
    if (state.mode !== 'end_over' && state.mode !== 'match_over') { this.overlayEl.classList.add('hidden'); return; }
    const totals = computeTotalsFromHistory(state.endHistory);
    const isFinal = state.mode === 'match_over';
    const winner = isFinal ? (totals.crimson >= totals.amber ? 'crimson' : 'amber') : state.measure?.winner;
    const title = isFinal
      ? (totals.crimson === totals.amber ? 'TIE GAME · EXTRA END!' : `${winner.toUpperCase()} WINS WITH HAMMER`)
      : (state.measure?.points > 0 ? `${winner.toUpperCase()} SCORES +${state.measure.points}` : 'BLANK END · HAMMER RETAINED');
    const rows = (state.measure?.counting || []).slice(0, 2).map((c, i) => `<div class="ov-mrow win"><span>#${i + 1} ${c.team.toUpperCase()}</span><span>${c.centerCm.toFixed(1)} cm</span></div>`);
    if (state.measure?.challenger) rows.push(`<div class="ov-mrow"><span>OUT ${state.measure.challenger.team.toUpperCase()}</span><span>${state.measure.challenger.centerCm.toFixed(1)} cm</span></div>`);
    const detail = isFinal && state.measure?.marginCm > 0
      ? `Decided by ${state.measure.marginCm.toFixed(1)} cm on the golden brass caliper.`
      : isFinal ? `${state.totalEnds} ends complete across ${state.rink.name}.` : `Next end Hammer goes to ${state.hammer.toUpperCase()}.`;
    this.overlayEl.classList.remove('hidden');
    this.overlayEl.innerHTML =
      `<div class="ov-kicker">${isFinal ? 'FINAL HAMMER RESULT' : `END ${state.end} MEASURED`}</div>` +
      `<div class="ov-title">${title}</div>` +
      `<div class="ov-scores"><div class="ov-team-score"><span class="ov-team-label">CRIMSON</span><span class="ov-num crimson">${totals.crimson}</span></div>` +
      `<span class="ov-dash">–</span><div class="ov-team-score"><span class="ov-team-label">AMBER</span><span class="ov-num amber">${totals.amber}</span></div></div>` +
      `<div class="ov-measures">${rows.join('')}</div><div class="ov-detail">${detail}</div>` +
      `<div class="ov-btns"><button class="club-btn accent" id="ov-primary">${isFinal ? 'PLAY AGAIN' : 'NEXT END'}</button>` +
      `<button class="club-btn" id="ov-clinic">CLINIC</button></div>`;
    this.overlayEl.querySelector('#ov-primary').addEventListener('click', () => this.handlers.primaryAction());
    this.overlayEl.querySelector('#ov-clinic').addEventListener('click', () => this.openModal('clinic'));
  }

  openModal(kind, activeRinkId = 'loch', activeMode = '6end') {
    this.modalBackdrop.classList.remove('hidden');
    const modes = [
      { id: '6end', label: '6-End Championship', desc: 'Classic bonspiel match vs tactical AI Skip.' },
      { id: '4end', label: '4-End Quick Bonspiel', desc: 'Brisk four-end shootout with hammer strategy.' },
      { id: 'hotseat', label: '2-Player Hotseat', desc: 'Pass keyboard & mouse between Crimson and Amber.' },
    ];
    let title = 'PEBBLEWAKE · CONTROLS & RULES';
    let body = `<div class="help-cols"><div><p><strong>Aim &amp; Throw:</strong> Move mouse or press <kbd>↑</kbd>/<kbd>↓</kbd> to aim Skip's broom. Scroll or <kbd>W</kbd>/<kbd>S</kbd> sets weight. Toggle <kbd>Q</kbd>/<kbd>E</kbd> for handle turn. Press <kbd>Space</kbd> or <strong>THROW</strong>.</p><p><strong>Persistent Ice Memory:</strong> Hold <kbd>Space</kbd> or tap <kbd>A</kbd>/<kbd>D</kbd> while sliding to melt a glistening low-friction wake that straightens curl and carries subsequent shots.</p></div><div><p><strong>5-Rock FGZ:</strong> First 5 stones cannot remove opponent guards between the far hog line and tee line (outside the house). Violations restore the guard and remove the shooter.</p><p><strong>Hammer:</strong> Last-rock holder scores last. Scoring forfeits Hammer next end; a blank end retains it.</p></div></div>`;
    if (kind === 'rink') {
      title = 'SELECT HERITAGE RINK';
      body = `<div class="modal-grid">${RINKS.map((r) => `<button class="modal-tile ${r.id === activeRinkId ? 'active' : ''}" data-pick-rink="${r.id}"><h3>${r.name}</h3><p><strong>${r.tag}</strong><br/>${r.subtitle}</p></button>`).join('')}</div>`;
    } else if (kind === 'clinic') {
      title = "SKIP'S CLINIC — TACTICAL SCENARIOS";
      body = `<div class="modal-grid">${CLINIC_SCENARIOS.map((sc) => `<button class="modal-tile" data-pick-clinic="${sc.id}"><h3>${sc.title}</h3><p><strong>${sc.badge}</strong><br/>${sc.description}</p></button>`).join('')}</div>`;
    } else if (kind === 'mode') {
      title = 'MATCH FORMAT';
      body = `<div class="modal-grid">${modes.map((m) => `<button class="modal-tile ${m.id === activeMode ? 'active' : ''}" data-pick-mode="${m.id}"><h3>${m.label}</h3><p>${m.desc}</p></button>`).join('')}</div>`;
    }
    this.modalCard.innerHTML = `<div class="modal-head"><h2>${title}</h2><button class="club-btn" id="modal-close">CLOSE</button></div>${body}`;
    this.modalCard.querySelector('#modal-close').addEventListener('click', () => this.closeModal());
    this.modalCard.querySelectorAll('[data-pick-rink]').forEach((b) => b.addEventListener('click', () => { this.handlers.selectRink(b.dataset.pickRink); this.closeModal(); }));
    this.modalCard.querySelectorAll('[data-pick-clinic]').forEach((b) => b.addEventListener('click', () => { this.handlers.selectClinic(b.dataset.pickClinic); this.closeModal(); }));
    this.modalCard.querySelectorAll('[data-pick-mode]').forEach((b) => b.addEventListener('click', () => { this.handlers.selectMode(b.dataset.pickMode); this.closeModal(); }));
  }

  closeModal() { this.modalBackdrop.classList.add('hidden'); }
}
