// Architectural overhead pavilion renderer for all 3 Heritage Rinks.
import { CANVAS_H, CANVAS_W, SHEET, TEAMS } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class PavilionRenderer {
  constructor() {
    this.cache = new Map();
    this.spectators = this.buildSpectatorLayout();
    this.steamMugs = [{ x: 356, y: 63 }, { x: 792, y: 63 }, { x: 422, y: 493 }, { x: 1038, y: 493 }];
  }

  buildSpectatorLayout() {
    const rng = mulberry32(4217);
    const hats = ['#7f2424', '#265341', '#c78c24', '#314d6d', '#6e3f5b', '#d4ccb8', '#455159', '#944a21'];
    const coats = ['#3b2c25', '#2a3946', '#4a3228', '#334232', '#523b3b', '#3f3d37', '#25313c', '#57412b'];
    const xs = [165, 224, 272, 362, 414, 488, 536, 636, 688, 760, 814, 888, 938, 1018, 1072, 1138];
    const list = [];
    for (const side of ['top', 'bottom']) {
      for (const baseX of xs) {
        if (rng() < 0.14) continue;
        list.push({
          side, x: baseX + (rng() - 0.5) * 14, y: side === 'top' ? 28 + rng() * 10 : 520 + rng() * 10,
          hat: hats[Math.floor(rng() * hats.length)], coat: coats[Math.floor(rng() * coats.length)],
          scarf: rng() > 0.35 ? hats[Math.floor(rng() * hats.length)] : null,
          phase: rng() * Math.PI * 2, scale: 0.92 + rng() * 0.18, hasPom: rng() > 0.25,
        });
      }
    }
    return list;
  }

  getLayer(rink) {
    if (this.cache.has(rink.id)) return this.cache.get(rink.id);
    const c = document.createElement('canvas');
    c.width = CANVAS_W; c.height = CANVAS_H;
    const ctx = c.getContext('2d');
    if (rink.id === 'loch') this.paintLochCairn(ctx);
    else if (rink.id === 'skye') this.paintSkyeFrost(ctx);
    else this.paintGlenfarg(ctx);
    this.paintSideEnds(ctx, rink);
    this.paintBrassPlaques(ctx);
    this.cache.set(rink.id, c);
    return c;
  }

  paintOakPlanks(ctx, y0, y1, base, dark, seed) {
    const rng = mulberry32(seed);
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, dark); g.addColorStop(0.5, base); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.fillRect(0, y0, CANVAS_W, y1 - y0);
    for (let y = y0; y < y1; y += 14) {
      const tint = rng() * 0.08 - 0.04;
      ctx.fillStyle = tint > 0 ? `rgba(255,215,165,${tint})` : `rgba(0,0,0,${-tint * 1.4})`;
      ctx.fillRect(0, y, CANVAS_W, 13);
      ctx.fillStyle = 'rgba(18,8,3,.45)'; ctx.fillRect(0, y + 13, CANVAS_W, 1.2);
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = `rgba(24,10,4,${0.08 + rng() * 0.1})`;
        ctx.fillRect(rng() * CANVAS_W, y + 2 + rng() * 10, 40 + rng() * 90, 1.2);
      }
      for (let x = Math.floor(rng() * 120); x < CANVAS_W; x += 140 + Math.floor(rng() * 80)) {
        ctx.fillStyle = 'rgba(16,7,2,.55)'; ctx.fillRect(x, y, 1.2, 14);
        ctx.fillStyle = 'rgba(202,158,68,.55)';
        ctx.beginPath(); ctx.arc(x - 4, y + 4, 1.2, 0, 6.283); ctx.arc(x + 4, y + 10, 1.2, 0, 6.283); ctx.fill();
      }
    }
  }

  paintLochCairn(ctx) {
    this.paintOakPlanks(ctx, 0, SHEET.topRail, '#5c3820', '#2d1a0d', 101);
    this.paintOakPlanks(ctx, SHEET.bottomRail, CANVAS_H, '#57341d', '#28160b', 202);
    for (const [y0, y1] of [[24, 48], [506, 530]]) {
      const bg = ctx.createLinearGradient(0, y0, 0, y1);
      bg.addColorStop(0, '#784c2b'); bg.addColorStop(0.5, '#59351d'); bg.addColorStop(1, '#3b2111');
      ctx.fillStyle = bg; ctx.fillRect(128, y0, 1044, y1 - y0);
      ctx.strokeStyle = 'rgba(24,11,4,.65)'; ctx.lineWidth = 1.5; ctx.strokeRect(128, y0, 1044, y1 - y0);
      ctx.fillStyle = 'rgba(122,34,34,.42)'; ctx.fillRect(136, y0 + 4, 1028, y1 - y0 - 8);
    }
    for (const [x, y] of [[208, 492], [512, 492], [564, 62]]) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#2d1b0f'; ctx.fillRect(-38, -6, 76, 12);
      ctx.strokeStyle = '#c4983f'; ctx.lineWidth = 1; ctx.strokeRect(-38, -6, 76, 12);
      for (let i = 0; i < 3; i++) {
        const bx = -24 + i * 24;
        ctx.strokeStyle = '#c9975c'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx - 12, -2 + i * 1.5); ctx.lineTo(bx + 18, 2 - i * 1.5); ctx.stroke();
        ctx.fillStyle = i === 1 ? '#b22a26' : '#d2a22a'; ctx.fillRect(bx + 14, -4, 9, 8);
      }
      ctx.restore();
    }
    for (const m of this.steamMugs) {
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(m.x + 1.5, m.y + 1.5, 5.5, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#e7dfcb'; ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#4a2613'; ctx.beginPath(); ctx.arc(m.x, m.y, 3.3, 0, 6.283); ctx.fill();
    }
    this.paintInnerRails(ctx, '#6e4324', '#c99e46');
  }

  paintSkyeFrost(ctx) {
    const rng = mulberry32(909);
    for (const [y0, y1] of [[0, SHEET.topRail], [SHEET.bottomRail, CANVAS_H]]) {
      const top = y0 === 0;
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, top ? '#0c1622' : '#1b2b3d'); g.addColorStop(1, top ? '#1c2c3e' : '#0a121c');
      ctx.fillStyle = g; ctx.fillRect(0, y0, CANVAS_W, y1 - y0);
      const base = top ? y1 - 8 : y0 + 8;
      ctx.beginPath(); ctx.moveTo(0, top ? y0 : y1);
      for (let x = 0; x <= CANVAS_W; x += 24) {
        ctx.lineTo(x, top ? base - 24 + Math.sin(x * 0.017) * 7 + Math.cos(x * 0.041) * 4 : base + 24 + Math.sin(x * 0.017 + 2.1) * 7 + Math.cos(x * 0.041) * 4);
      }
      ctx.lineTo(CANVAS_W, top ? y0 : y1); ctx.closePath();
      const sg = ctx.createLinearGradient(0, top ? y0 : y1, 0, base);
      sg.addColorStop(0, 'rgba(130,162,196,.25)'); sg.addColorStop(0.5, 'rgba(196,220,240,.45)'); sg.addColorStop(1, 'rgba(224,238,250,.62)');
      ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = 'rgba(242,250,255,.4)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= CANVAS_W; x += 18) {
        const ry = (top ? y1 - 24 : y0 + 24) + Math.sin(x * 0.023 + (top ? 1.1 : 3.4)) * 5;
        if (x === 0) ctx.moveTo(x, ry); else ctx.lineTo(x, ry);
      }
      ctx.stroke();
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.2 + rng() * 0.45})`;
        ctx.fillRect(rng() * CANVAS_W, y0 + rng() * (y1 - y0 - 12), 1.6, 1.6);
      }
    }
    ctx.fillStyle = '#2d241e'; ctx.fillRect(58, 69, CANVAS_W - 116, 17); ctx.fillRect(58, SHEET.bottomRail, CANVAS_W - 116, 17);
    ctx.fillStyle = 'rgba(232,244,255,.65)';
    for (let x = 86; x < CANVAS_W - 86; x += 64) {
      ctx.beginPath(); ctx.ellipse(x, 70, 14 + rng() * 14, 2.8, 0, 0, 6.283);
      ctx.ellipse(x + 22, SHEET.bottomRail + 16, 16 + rng() * 14, 2.8, 0, 0, 6.283); ctx.fill();
    }
    for (const [bx, by, br] of [[96, 22, 22], [1168, 26, 26], [1182, 526, 24], [108, 522, 20]]) {
      ctx.fillStyle = '#364452'; ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.68, 0.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(224,240,252,.52)'; ctx.beginPath(); ctx.ellipse(bx - 4, by - 5, br * 0.58, br * 0.3, 0.1, 0, 6.283); ctx.fill();
    }
    for (const [cx, cy, rad] of [[18, 12, 82], [1254, 14, 88], [20, 540, 82], [1256, 542, 88]]) {
      for (let i = 0; i < 12; i++) {
        const len = rad * (0.68 + rng() * 0.48);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i / 12) * 6.283 + rng() * 0.35);
        ctx.strokeStyle = i % 2 ? '#1d4537' : '#143028'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
        ctx.strokeStyle = '#285a47'; ctx.lineWidth = 2;
        for (let d = 8; d < len; d += 6.5) {
          ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d - 5, -9); ctx.moveTo(d, 0); ctx.lineTo(d - 5, 9); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(232,246,255,.78)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(len * 0.56, -2); ctx.lineTo(len + 2, 0); ctx.stroke();
        ctx.restore();
      }
    }
    this.paintInnerRails(ctx, '#384654', '#7ea3bf');
  }

  paintGlenfarg(ctx) {
    for (const [y0, y1] of [[0, SHEET.topRail], [SHEET.bottomRail, CANVAS_H]]) {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, '#181e27'); g.addColorStop(0.65, '#262f3b'); g.addColorStop(1, '#1a2029');
      ctx.fillStyle = g; ctx.fillRect(0, y0, CANVAS_W, y1 - y0);
      ctx.fillStyle = '#381e28'; ctx.fillRect(108, y0 === 0 ? 16 : 504, 1072, 34);
      ctx.strokeStyle = 'rgba(182,200,224,.2)'; ctx.lineWidth = 1.5;
      for (let x = 132; x < 1170; x += 44) ctx.strokeRect(x, y0 === 0 ? 20 : 508, 36, 26);
      ctx.fillStyle = '#4e2c1d'; ctx.fillRect(58, y0 === 0 ? 64 : SHEET.bottomRail + 4, CANVAS_W - 116, 18);
    }
    this.paintInnerRails(ctx, '#473026', '#c2cedb');
  }

  paintInnerRails(ctx, wood, trim) {
    for (const [y, dir] of [[SHEET.topRail - 10, 1], [SHEET.bottomRail, -1]]) {
      ctx.fillStyle = wood; ctx.fillRect(SHEET.leftWall - 6, y, SHEET.rightWall - SHEET.leftWall + 12, 10);
      ctx.fillStyle = trim; ctx.fillRect(SHEET.leftWall - 6, dir > 0 ? SHEET.topRail - 2.5 : SHEET.bottomRail, SHEET.rightWall - SHEET.leftWall + 12, 2.5);
    }
    for (const [yA, yB] of [[SHEET.topRail, SHEET.topRail + 14], [SHEET.bottomRail, SHEET.bottomRail - 14]]) {
      const sh = ctx.createLinearGradient(0, yA, 0, yB);
      sh.addColorStop(0, 'rgba(8,16,24,.34)'); sh.addColorStop(1, 'rgba(8,16,24,0)');
      ctx.fillStyle = sh; ctx.fillRect(SHEET.leftWall, Math.min(yA, yB), SHEET.rightWall - SHEET.leftWall, 14);
    }
  }

  paintSideEnds(ctx, rink) {
    const skye = rink.id === 'skye';
    const lg = ctx.createLinearGradient(0, 0, SHEET.leftWall, 0);
    lg.addColorStop(0, skye ? '#121c27' : '#26170e'); lg.addColorStop(1, skye ? '#2c3d4e' : '#52321c');
    ctx.fillStyle = lg; ctx.fillRect(0, SHEET.topRail - 12, SHEET.leftWall, SHEET.bottomRail - SHEET.topRail + 24);
    ctx.fillStyle = '#c29940'; ctx.fillRect(SHEET.leftWall - 3, SHEET.topRail - 10, 3, SHEET.bottomRail - SHEET.topRail + 20);
    ctx.fillStyle = 'rgba(14,22,18,.72)'; ctx.strokeStyle = 'rgba(202,158,68,.45)'; ctx.lineWidth = 1.5;
    for (const ty of [SHEET.topRail + 18, SHEET.bottomRail - 158]) { ctx.fillRect(9, ty, 40, 140); ctx.strokeRect(9, ty, 40, 140); }
    ctx.fillStyle = skye ? '#182430' : '#26170e';
    ctx.fillRect(SHEET.bumperX, SHEET.topRail - 12, CANVAS_W - SHEET.bumperX, SHEET.bottomRail - SHEET.topRail + 24);
    const bg = ctx.createLinearGradient(SHEET.bumperX, 0, SHEET.bumperX + 18, 0);
    bg.addColorStop(0, '#184230'); bg.addColorStop(0.5, '#256046'); bg.addColorStop(1, '#0e281d');
    ctx.fillStyle = bg; ctx.fillRect(SHEET.bumperX, SHEET.topRail - 2, 17, SHEET.bottomRail - SHEET.topRail + 4);
    ctx.strokeStyle = 'rgba(222,190,110,.5)'; ctx.lineWidth = 1;
    for (let y = SHEET.topRail + 16; y < SHEET.bottomRail - 8; y += 28) { ctx.beginPath(); ctx.moveTo(SHEET.bumperX + 3, y); ctx.lineTo(SHEET.bumperX + 14, y); ctx.stroke(); }
    ctx.fillStyle = 'rgba(12,16,14,.8)'; ctx.fillRect(SHEET.bumperX + 21, SHEET.topRail + 10, 34, SHEET.bottomRail - SHEET.topRail - 20);
    ctx.strokeStyle = 'rgba(202,158,68,.42)'; ctx.strokeRect(SHEET.bumperX + 21, SHEET.topRail + 10, 34, SHEET.bottomRail - SHEET.topRail - 20);
  }

  paintBrassPlaques(ctx) {
    const plaques = [
      { x: SHEET.hackLineX, label: 'HACK' }, { x: SHEET.nearHogX, label: 'HOG' },
      { x: 676, label: 'FGZ · 5-ROCK' }, { x: SHEET.teeX, label: 'TEE' }, { x: SHEET.backX, label: 'BACK' },
    ];
    ctx.font = 'bold 8.5px "Cascadia Mono", Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of plaques) {
      const w = Math.max(40, ctx.measureText(p.label).width + 12);
      for (const y of [SHEET.topRail - 8.5, SHEET.bottomRail + 8.5]) {
        const g = ctx.createLinearGradient(p.x, y - 5.5, p.x, y + 5.5);
        g.addColorStop(0, '#f6de8a'); g.addColorStop(1, '#9d7120');
        ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, y - 5.5, w, 11);
        ctx.strokeStyle = '#2d1c06'; ctx.lineWidth = 0.9; ctx.strokeRect(p.x - w / 2, y - 5.5, w, 11);
        ctx.fillStyle = '#1f1305'; ctx.fillText(p.label, p.x, y + 0.5);
      }
    }
  }

  drawBackdrop(ctx, rink) { ctx.drawImage(this.getLayer(rink), 0, 0); }

  drawDynamicAtmosphere(ctx, rink, time, focusX, focusY, stones, remC, remA) {
    const mini = (x, y, team) => {
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(x + 1.5, y + 2, 11.5, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#737d85'; ctx.beginPath(); ctx.arc(x, y, 11.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#d3dce2'; ctx.beginPath(); ctx.arc(x, y, 9.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#4c545b'; ctx.beginPath(); ctx.arc(x, y, 7.6, 0, 6.283); ctx.fill();
      ctx.fillStyle = TEAMS[team].handle; ctx.fillRect(x - 5.5, y - 2, 11, 4);
    };
    for (let i = 0; i < Math.min(5, remC); i++) mini(29, SHEET.topRail + 34 + i * 26, 'crimson');
    for (let i = 0; i < Math.min(5, remA); i++) mini(29, SHEET.bottomRail - 34 - i * 26, 'amber');
    stones.filter((s) => s.removed).slice(0, 12).forEach((s, i) => mini(SHEET.bumperX + 38, SHEET.topRail + 28 + i * 28, s.team));

    for (const sp of this.spectators) {
      const sway = Math.sin(time * 1.4 + sp.phase) * 0.8;
      ctx.save();
      ctx.translate(sp.x + sway * 0.4, sp.y + (sp.side === 'top' ? sway * 0.5 : -sway * 0.5));
      ctx.scale(sp.scale, sp.scale);
      ctx.rotate(Math.atan2(focusY - sp.y, focusX - sp.x));
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(-1, 2, 8.5, 13.5, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = sp.coat; ctx.beginPath(); ctx.ellipse(-2, 0, 8, 13, 0, 0, 6.283); ctx.fill();
      if (sp.scarf) { ctx.fillStyle = sp.scarf; ctx.beginPath(); ctx.ellipse(2, 0, 4.5, 8.2, 0, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = sp.hat; ctx.beginPath(); ctx.arc(1.5, 0, 6.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(3, -1.8, 3.2, 0, 6.283); ctx.fill();
      if (sp.hasPom) { ctx.fillStyle = '#efe6d0'; ctx.beginPath(); ctx.arc(-1.6, 0, 2.3, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
    if (rink.id === 'loch') {
      ctx.strokeStyle = 'rgba(255,245,225,.28)'; ctx.lineWidth = 1.6;
      for (const m of this.steamMugs) {
        const rise = (time * 9 + m.x) % 14;
        ctx.beginPath(); ctx.moveTo(m.x, m.y - 2);
        ctx.quadraticCurveTo(m.x + Math.sin(time * 2 + m.x) * 4, m.y - rise * 0.6, m.x - 2, m.y - rise); ctx.stroke();
      }
    }
  }

  drawLightPools(ctx, rink, time) {
    const xs = [180, 415, 575, 815, 1055];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    xs.forEach((lx, i) => {
      const flick = rink.lightType === 'torch' ? 0.88 + Math.sin(time * 7.5 + i * 1.9) * 0.12 : 0.96 + Math.sin(time * 2.1 + i) * 0.04;
      for (const ly of [SHEET.topRail - 10, SHEET.bottomRail + 10]) {
        const r = rink.lightType === 'torch' ? 116 : rink.lightType === 'spot' ? 132 : 108;
        const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, r);
        if (rink.lightType === 'sconce') { g.addColorStop(0, `rgba(255,204,112,${0.32 * flick})`); g.addColorStop(0.32, `rgba(255,178,82,${0.14 * flick})`); g.addColorStop(1, 'rgba(255,160,60,0)'); }
        else if (rink.lightType === 'torch') { g.addColorStop(0, `rgba(255,152,56,${0.42 * flick})`); g.addColorStop(0.28, `rgba(255,110,32,${0.18 * flick})`); g.addColorStop(1, 'rgba(255,90,20,0)'); }
        else { g.addColorStop(0, `rgba(205,232,255,${0.2 * flick})`); g.addColorStop(0.5, `rgba(145,198,255,${0.07 * flick})`); g.addColorStop(1, 'rgba(130,185,255,0)'); }
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, r, 0, 6.283); ctx.fill();
      }
    });
    ctx.restore();
    xs.forEach((lx, i) => {
      for (const ly of [SHEET.topRail - 10, SHEET.bottomRail + 10]) {
        if (rink.lightType === 'torch') {
          ctx.fillStyle = '#291f1a'; ctx.beginPath(); ctx.arc(lx, ly, 6.5, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#ffbe4a'; ctx.beginPath(); ctx.arc(lx, ly, 3.8 + Math.sin(time * 9 + i) * 0.7, 0, 6.283); ctx.fill();
        } else if (rink.lightType === 'sconce') {
          ctx.fillStyle = '#5e4219'; ctx.beginPath(); ctx.arc(lx, ly, 5.2, 0, 6.283); ctx.fill();
          ctx.fillStyle = '#ffe59c'; ctx.beginPath(); ctx.arc(lx, ly, 2.8, 0, 6.283); ctx.fill();
        }
      }
    });
  }
}
