// Authentic Heritage Club hanging oak-and-brass scoreboard with exact end-by-end math.

import { TEAMS } from './config.js';
import { computeTotalsFromHistory } from './rules.js';

function hammerIconSvg() {
  return `<svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 13L9.5 5.5" stroke="#261604" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="7.5" y="1.5" width="7" height="4.2" rx="1" transform="rotate(45 11 3.6)" fill="#261604"/>
  </svg>`;
}

function crestSvg() {
  return `<svg viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="15" fill="#1e3c5e" stroke="#281606" stroke-width="1.5"/>
    <circle cx="18" cy="18" r="10" fill="#eef6fb"/>
    <circle cx="18" cy="18" r="5" fill="#aa2e3a"/>
    <circle cx="18" cy="18" r="2" fill="#f7df87"/>
    <path d="M6 25 Q18 19 30 25" fill="none" stroke="#6feaff" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

function renderPips(teamId, remaining) {
  const pips = [];
  for (let i = 0; i < 8; i++) {
    pips.push(`<span class="sb-pip ${i < remaining ? `full ${teamId}` : ''}"></span>`);
  }
  return pips.join('');
}

function renderEndCells(endHistory, currentEnd, totalEnds, isFinal) {
  const cells = [];
  for (let e = 1; e <= totalEnds; e++) {
    const rec = endHistory.find((h) => h.end === e);
    const isCurrent = !isFinal && e === currentEnd;
    let valHtml = '&middot;';
    let cls = '';
    if (rec) {
      if (rec.points === 0) {
        valHtml = '0';
        cls = 'blank';
      } else {
        valHtml = `+${rec.points}`;
        cls = rec.team;
      }
    }
    cells.push(
      `<div class="sb-end-cell ${isCurrent ? 'current' : ''}">` +
        `<span class="sb-end-num">${e}</span>` +
        `<span class="sb-end-val ${cls}">${valHtml}</span>` +
      `</div>`,
    );
  }
  return cells.join('');
}

export class ScoreboardView {
  constructor(rootEl, handlers) {
    this.root = rootEl;
    this.handlers = handlers;
    this.lastKey = '';
  }

  render(state) {
    const totals = computeTotalsFromHistory(state.endHistory);
    const isFinal = state.mode === 'match_over';
    const key = JSON.stringify([
      state.rink.id,
      state.modeLabel,
      totals.crimson,
      totals.amber,
      state.end,
      state.totalEnds,
      state.hammer,
      state.turnTeam,
      state.remainingCrimson,
      state.remainingAmber,
      state.endHistory,
      state.muted,
      isFinal,
    ]);
    if (key === this.lastKey) return;
    this.lastKey = key;

    const endLabel = isFinal ? `FINAL · ${state.totalEnds}E` : `END ${state.end} / ${state.totalEnds}`;

    this.root.innerHTML = `
      <div class="sb-brand">
        <div class="sb-crest">${crestSvg()}</div>
        <div class="sb-titles">
          <div class="sb-title">PEBBLEWAKE</div>
          <div class="sb-subtitle">${state.rink.name}</div>
          <div class="sb-mode-tag">${state.modeLabel}</div>
        </div>
      </div>

      <div class="sb-board" role="region" aria-label="Match Score">
        <div class="sb-team crimson ${!isFinal && state.turnTeam === 'crimson' ? 'active' : ''}">
          <div class="sb-score-box" data-testid="score-crimson">${totals.crimson}</div>
          <div class="sb-team-meta">
            <div class="sb-team-head">
              <span class="sb-dot crimson"></span>
              <span class="sb-name">${TEAMS.crimson.name}</span>
              ${state.hammer === 'crimson' ? `<span class="sb-hammer">${hammerIconSvg()}HAMMER</span>` : ''}
            </div>
            <div class="sb-pips" aria-label="Crimson stones remaining">${renderPips('crimson', state.remainingCrimson)}</div>
          </div>
        </div>

        <div class="sb-center">
          <div class="sb-end-plate" data-testid="end-plate">${endLabel}</div>
          <div class="sb-ends">${renderEndCells(state.endHistory, state.end, state.totalEnds, isFinal)}</div>
        </div>

        <div class="sb-team amber ${!isFinal && state.turnTeam === 'amber' ? 'active' : ''}">
          <div class="sb-team-meta">
            <div class="sb-team-head">
              ${state.hammer === 'amber' ? `<span class="sb-hammer">${hammerIconSvg()}HAMMER</span>` : ''}
              <span class="sb-name">${TEAMS.amber.name}</span>
              <span class="sb-dot amber"></span>
            </div>
            <div class="sb-pips" aria-label="Amber stones remaining">${renderPips('amber', state.remainingAmber)}</div>
          </div>
          <div class="sb-score-box" data-testid="score-amber">${totals.amber}</div>
        </div>
      </div>

      <div class="sb-actions">
        <button class="club-btn" data-act="rink">RINK</button>
        <button class="club-btn" data-act="clinic">CLINIC</button>
        <button class="club-btn" data-act="mode">MODE</button>
        <button class="club-btn" data-act="sound">${state.muted ? 'MUTE' : 'SFX'}</button>
        <button class="club-btn accent" data-act="help">?</button>
      </div>
    `;

    this.root.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-act');
        this.handlers[act]?.();
      });
    });
  }
}
