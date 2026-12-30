// Main 2D overhead curling renderer: pebbled ice, R=168 house, organic persistent wakes,
// Ailsa Craig granite stones, dual sweepers, Skip target broom, and Golden Brass Biter Caliper.
import { CANVAS_H, CANVAS_W, SHEET, TEAMS, clamp } from './config.js';
import { PavilionRenderer } from './pavilion.js';

function seededRng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export class SheetRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pavilion = new PavilionRenderer();
    this.iceCache = new Map();
    this.graniteSprite = this.buildGraniteSprite();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(CANVAS_W * dpr), th = Math.round(CANVAS_H * dpr);
    if (this.canvas.width !== tw || this.canvas.height !== th) { this.canvas.width = tw; this.canvas.height = th; }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  buildGraniteSprite() {
    const size = SHEET.stoneR * 2 + 8, c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d'), cx = size / 2, cy = size / 2, R = SHEET.stoneR, rng = seededRng(7731);
    const outer = ctx.createRadialGradient(cx - 5, cy - 5, 4, cx, cy, R);
    outer.addColorStop(0, '#9ba6b0'); outer.addColorStop(0.55, '#59636c'); outer.addColorStop(1, '#262d34');
    ctx.fillStyle = outer; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
    const band = ctx.createRadialGradient(cx - 4, cy - 4, R * 0.62, cx, cy, R - 1.5);
    band.addColorStop(0, '#cfd8df'); band.addColorStop(0.7, '#eef3f7'); band.addColorStop(1, '#8b97a2');
    ctx.strokeStyle = band; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.arc(cx, cy, R - 3.6, 0, 6.283); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - 5.4, 0, 6.283); ctx.clip();
    const cap = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, R - 4);
    cap.addColorStop(0, '#6a747e'); cap.addColorStop(0.65, '#414a53'); cap.addColorStop(1, '#20262c');
    ctx.fillStyle = cap; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    for (let i = 0; i < 180; i++) {
      const ang = rng() * 6.283, rad = Math.sqrt(rng()) * (R - 5), lum = rng();
      ctx.fillStyle = lum > 0.66 ? `rgba(218,228,236,${0.22 + rng() * 0.3})` : lum > 0.3 ? `rgba(128,140,152,${0.22 + rng() * 0.25})` : `rgba(18,22,28,${0.38 + rng() * 0.3})`;
      ctx.fillRect(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 1.3 + rng() * 1.1, 1.3 + rng() * 1.1);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.78)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, R - 3.3, Math.PI * 1.05, Math.PI * 1.56); ctx.stroke();
    return c;
  }

  getIceCanvas(rink) {
    if (this.iceCache.has(rink.id)) return this.iceCache.get(rink.id);
    const c = document.createElement('canvas'); c.width = CANVAS_W; c.height = CANVAS_H;
    const ctx = c.getContext('2d'), rng = seededRng(rink.id === 'skye' ? 303 : rink.id === 'glenfarg' ? 505 : 101);
    const x0 = SHEET.leftWall, w = SHEET.rightWall - x0, y0 = SHEET.topRail, h = SHEET.bottomRail - y0;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, rink.iceEdge); g.addColorStop(0.18, rink.iceBase);
    g.addColorStop(0.5, rink.id === 'skye' ? '#cce3f3' : '#eff7fb');
    g.addColorStop(0.82, rink.iceBase); g.addColorStop(1, rink.iceEdge);
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(110,152,184,.06)';
      ctx.fillRect(x0, y0 + rng() * h, w, 1 + rng() * 3.5);
    }
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,.28)' : 'rgba(105,146,178,.12)';
      ctx.fillRect(x0 + rng() * w, y0 + rng() * h, 1.3, 1.3);
    }
    if (rink.id === 'skye') {
      ctx.strokeStyle = 'rgba(240,250,255,.34)'; ctx.lineWidth = 1;
      for (let v = 0; v < 14; v++) {
        let vx = x0 + rng() * w, vy = y0 + rng() * h;
        ctx.beginPath(); ctx.moveTo(vx, vy);
        for (let k = 0; k < 6; k++) ctx.lineTo((vx += (rng() - 0.3) * 42), (vy += (rng() - 0.5) * 28));
        ctx.stroke();
      }
      for (let b = 0; b < 85; b++) {
        ctx.fillStyle = `rgba(245,252,255,${0.22 + rng() * 0.32})`;
        ctx.beginPath(); ctx.arc(x0 + rng() * w, y0 + rng() * h, 1 + rng() * 2.5, 0, 6.283); ctx.fill();
      }
    }
    this.paintMarkings(ctx, rink);
    this.iceCache.set(rink.id, c);
    return c;
  }

  paintMarkings(ctx, rink) {
    const cy = SHEET.centerY, hx = SHEET.teeX, fgzW = hx - SHEET.houseR12 - SHEET.farHogX;
    ctx.save();
    ctx.fillStyle = rink.id === 'skye' ? 'rgba(110,165,206,.09)' : 'rgba(46,108,152,.06)';
    ctx.fillRect(SHEET.farHogX, SHEET.topRail + 4, fgzW, SHEET.bottomRail - SHEET.topRail - 8);
    ctx.setLineDash([7, 6]); ctx.strokeStyle = 'rgba(42,82,118,.25)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(SHEET.farHogX + 2, SHEET.topRail + 8, fgzW - 4, SHEET.bottomRail - SHEET.topRail - 16);
    ctx.setLineDash([]); ctx.font = 'bold 10px "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = 'rgba(32,68,98,.5)'; ctx.textAlign = 'center';
    ctx.fillText('FREE GUARD ZONE · 5-ROCK RULE', SHEET.farHogX + fgzW * 0.5, SHEET.topRail + 22);
    ctx.restore();

    for (const [r, col] of [[SHEET.houseR12, rink.ring12], [SHEET.houseR8, rink.ring8], [SHEET.houseR4, rink.ring4], [SHEET.buttonR, rink.button]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx, cy, r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(16,30,44,.26)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.strokeStyle = rink.lineColor; ctx.lineWidth = 1.8; ctx.beginPath();
    ctx.moveTo(SHEET.hackLineX, cy); ctx.lineTo(SHEET.backX, cy);
    ctx.moveTo(hx, SHEET.topRail); ctx.lineTo(hx, SHEET.bottomRail);
    ctx.moveTo(SHEET.backX, SHEET.topRail); ctx.lineTo(SHEET.backX, SHEET.bottomRail);
    ctx.moveTo(SHEET.hackLineX, cy - 42); ctx.lineTo(SHEET.hackLineX, cy + 42); ctx.stroke();
    for (const x of [SHEET.nearHogX, SHEET.farHogX]) {
      ctx.fillStyle = rink.hogColor; ctx.fillRect(x - 4.5, SHEET.topRail, 9, SHEET.bottomRail - SHEET.topRail);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x - 1.5, SHEET.topRail, 2.5, SHEET.bottomRail - SHEET.topRail);
    }
    ctx.fillStyle = '#c49732'; ctx.beginPath(); ctx.arc(hx, cy, 4.2, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#332208'; ctx.lineWidth = 1; ctx.stroke();
    const sheen = ctx.createLinearGradient(SHEET.leftWall, SHEET.topRail, SHEET.rightWall, SHEET.bottomRail);
    sheen.addColorStop(0, 'rgba(255,255,255,.14)'); sheen.addColorStop(0.5, 'rgba(255,255,255,.03)'); sheen.addColorStop(1, 'rgba(220,240,255,.11)');
    ctx.fillStyle = sheen; ctx.fillRect(SHEET.leftWall, SHEET.topRail, SHEET.rightWall - SHEET.leftWall, SHEET.bottomRail - SHEET.topRail);
    ctx.fillStyle = 'rgba(30,56,78,.25)';
    for (const x of [210, 395, 475]) { ctx.beginPath(); ctx.moveTo(x, cy - 5); ctx.lineTo(x + 6, cy); ctx.lineTo(x, cy + 5); ctx.fill(); }
    for (const hy of [cy - 18, cy + 18]) {
      ctx.fillStyle = '#1b1d20'; ctx.fillRect(SHEET.hackLineX - 10, hy - 7, 16, 14);
      ctx.fillStyle = '#343a40'; ctx.fillRect(SHEET.hackLineX - 8, hy - 5, 10, 10);
    }
  }

  drawBrushWakes(ctx, iceMemory, time) {
    if (!iceMemory || !iceMemory.wakes.length) return;
    const trace = (pts, off = 0) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + p.nx * off, p.y + p.ny * off) : ctx.lineTo(p.x + p.nx * off, p.y + p.ny * off)));
    };
    for (const wake of iceMemory.wakes) {
      const pts = wake.points;
      if (pts.length < 3) continue;
      const fresh = clamp(wake.freshness, 0.24, 1.0), isFresh = fresh > 0.65;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      trace(pts); ctx.strokeStyle = isFresh ? 'rgba(246,252,255,.42)' : 'rgba(235,246,254,.24)'; ctx.lineWidth = isFresh ? 34 : 26; ctx.stroke();
      for (const s of [-1, 1]) {
        trace(pts, s * (isFresh ? 12.5 : 10));
        ctx.strokeStyle = isFresh ? 'rgba(255,255,255,.56)' : 'rgba(240,248,255,.28)';
        ctx.lineWidth = isFresh ? 5.2 : 3.6; ctx.stroke();
      }
      trace(pts); ctx.strokeStyle = isFresh ? `rgba(14,92,162,${0.34 + fresh * 0.22})` : `rgba(82,138,182,${0.14 + fresh * 0.16})`; ctx.lineWidth = isFresh ? 20 : 15; ctx.stroke();
      trace(pts); ctx.strokeStyle = isFresh ? 'rgba(34,140,214,.42)' : 'rgba(130,178,212,.2)'; ctx.lineWidth = isFresh ? 11.5 : 8.5; ctx.stroke();
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i], env = Math.sin(clamp(i / pts.length, 0, 1) * Math.PI);
        const span = (isFresh ? 9.5 : 7) * (0.45 + 0.55 * env) * (0.72 + p.heat * 0.34), tilt = Math.sin(p.phase * 1.45) * 4.2;
        const tx = p.nx * span + p.dx * tilt, ty = p.ny * span + p.dy * tilt;
        ctx.strokeStyle = isFresh ? `rgba(182,238,255,${0.26 + (i % 2 ? 0.08 : 0.2)})` : `rgba(222,242,252,${0.14 + (i % 2 ? 0.03 : 0.1)})`;
        ctx.lineWidth = isFresh ? 1.85 : 1.25;
        ctx.beginPath(); ctx.moveTo(p.x - tx, p.y - ty); ctx.lineTo(p.x + tx, p.y + ty); ctx.stroke();
        if (i % 2 === 0) {
          const dist = (isFresh ? 13 : 10) + Math.abs(((i * 37) % 11) - 5) * 0.85, side = i % 4 === 0 ? 1 : -1;
          ctx.fillStyle = `rgba(255,255,255,${isFresh ? 0.72 : 0.36})`;
          ctx.beginPath(); ctx.arc(p.x + p.nx * side * dist, p.y + p.ny * side * dist, 0.9 + ((i * 13) % 4) * 0.38, 0, 6.283); ctx.fill();
        }
      }
      trace(pts, -3.5); ctx.strokeStyle = isFresh ? 'rgba(232,250,255,.72)' : 'rgba(236,248,255,.34)'; ctx.lineWidth = isFresh ? 1.9 : 1.1; ctx.stroke();
      trace(pts, 4.2); ctx.strokeStyle = isFresh ? 'rgba(138,224,255,.44)' : 'rgba(198,228,246,.18)'; ctx.lineWidth = 1.2; ctx.stroke();
      if (isFresh) {
        for (let i = 4; i < pts.length; i += 9) {
          const p = pts[i], tw = 0.55 + 0.45 * Math.sin(time * 5 + i * 0.9);
          const gx = p.x + p.nx * Math.sin(i * 2.1) * 6, gy = p.y + p.ny * Math.sin(i * 2.1) * 6;
          ctx.fillStyle = `rgba(255,255,255,${tw * 0.9})`;
          ctx.beginPath(); ctx.moveTo(gx, gy - 3.2); ctx.lineTo(gx + 1, gy - 1); ctx.lineTo(gx + 3.2, gy); ctx.lineTo(gx + 1, gy + 1);
          ctx.lineTo(gx, gy + 3.2); ctx.lineTo(gx - 1, gy + 1); ctx.lineTo(gx - 3.2, gy); ctx.lineTo(gx - 1, gy - 1); ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  drawPredictions(ctx, unswept, swept, wakeCarryFt) {
    if (!unswept || unswept.points.length < 2) return;
    const strokePts = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y))); ctx.stroke(); };
    ctx.save(); ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(28,48,72,.52)'; ctx.lineWidth = 3.2; strokePts(unswept.points);
    ctx.strokeStyle = 'rgba(255,224,126,.88)'; ctx.lineWidth = 1.8; strokePts(unswept.points);
    ctx.setLineDash([]);
    if (swept && swept.points.length >= 2) {
      ctx.strokeStyle = 'rgba(18,130,188,.55)'; ctx.lineWidth = 5.4; strokePts(swept.points);
      ctx.strokeStyle = '#6feaff'; ctx.lineWidth = 2.4; strokePts(swept.points);
      const end = swept.points[swept.points.length - 1];
      ctx.strokeStyle = '#1891c2'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR - 1, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      const mid = unswept.points[Math.floor(unswept.points.length * 0.56)];
      if (mid && mid.x > 280) {
        ctx.font = 'bold 9.5px "Cascadia Mono", Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(18,30,42,.86)'; ctx.fillRect(mid.x - 42, mid.y + 12, 84, 15);
        ctx.strokeStyle = 'rgba(255,224,126,.75)'; ctx.lineWidth = 1; ctx.strokeRect(mid.x - 42, mid.y + 12, 84, 15);
        ctx.fillStyle = '#ffe594'; ctx.fillText('UNSWEPT CURL', mid.x, mid.y + 22.5);
      }
      if (wakeCarryFt > 0.3 && swept.points.length > 10) {
        const wPt = swept.points[Math.floor(swept.points.length * 0.38)];
        if (wPt && wPt.x > 280) {
          const tag = `WAKE CARRY · +${wakeCarryFt.toFixed(1)}ft`;
          ctx.font = 'bold 9.5px "Cascadia Mono", Consolas, monospace';
          const tw = ctx.measureText(tag).width + 12;
          ctx.fillStyle = 'rgba(10,44,68,.9)'; ctx.fillRect(wPt.x - tw / 2, wPt.y - 29, tw, 16);
          ctx.strokeStyle = '#5ee0ff'; ctx.lineWidth = 1; ctx.strokeRect(wPt.x - tw / 2, wPt.y - 29, tw, 16);
          ctx.fillStyle = '#d4f7ff'; ctx.textAlign = 'center'; ctx.fillText(tag, wPt.x, wPt.y - 18);
        }
      }
    }
    ctx.restore();
  }

  drawStone(ctx, stone, isShot = false, isActive = false) {
    if (stone.removed) return;
    const pal = TEAMS[stone.team], R = SHEET.stoneR, sz = this.graniteSprite.width;
    ctx.save(); ctx.translate(stone.x, stone.y);
    if (isShot) {
      const h = ctx.createRadialGradient(0, 0, R - 2, 0, 0, R + 12);
      h.addColorStop(0, 'rgba(255,224,96,.72)'); h.addColorStop(0.65, 'rgba(244,188,22,.25)'); h.addColorStop(1, 'rgba(244,188,22,0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(0, 0, R + 12, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#ffe57a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R + 3.5, 0, 6.283); ctx.stroke();
    } else if (isActive) {
      ctx.strokeStyle = 'rgba(116,232,255,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R + 3.5, 0, 6.283); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(14,24,34,.38)'; ctx.beginPath(); ctx.ellipse(3.5, 4.8, R + 0.5, R - 0.5, 0, 0, 6.283); ctx.fill();
    ctx.save(); ctx.rotate(stone.angle * 0.45); ctx.drawImage(this.graniteSprite, -sz / 2, -sz / 2); ctx.restore();
    ctx.save(); ctx.rotate(stone.angle);
    ctx.fillStyle = '#d3a53a'; ctx.beginPath(); ctx.arc(0, 0, 10.6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#3a2709'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = pal.handle; ctx.beginPath(); ctx.arc(0, 0, 8.6, 0, 6.283); ctx.fill();
    ctx.fillStyle = pal.handleLo; ctx.fillRect(-11.5, -3.2, 21.5, 7.2);
    ctx.fillStyle = pal.handle; ctx.fillRect(-11.5, -4, 21.5, 6.2);
    ctx.fillStyle = pal.handleHi; ctx.fillRect(-9.5, -3.2, 16.5, 2.2);
    ctx.fillStyle = '#f5eedc'; ctx.beginPath(); ctx.arc(-7.6, -0.5, 1.8, 0, 6.283); ctx.fill();
    ctx.restore();
    if (isShot) {
      ctx.font = 'bold 8px "Cascadia Mono", Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#241604'; ctx.fillRect(-15, -R - 14, 30, 11);
      ctx.strokeStyle = '#ffe57a'; ctx.lineWidth = 1; ctx.strokeRect(-15, -R - 14, 30, 11);
      ctx.fillStyle = '#ffec9c'; ctx.fillText('SHOT', 0, -R - 6);
    }
    ctx.restore();
  }

  drawDualSweepers(ctx, stone, teamId, sweepCtrl, time) {
    if (!stone || stone.removed) return;
    const pal = TEAMS[teamId], spd = Math.hypot(stone.vx, stone.vy);
    const scrub = sweepCtrl.active, pull = sweepCtrl.pullBack;
    const osc = scrub ? Math.sin(sweepCtrl.scrubPhase) : Math.sin(time * 2.2) * 0.15;
    ctx.save(); ctx.translate(stone.x, stone.y); ctx.rotate(spd > 10 ? Math.atan2(stone.vy, stone.vx) : 0);
    for (const side of [-1, 1]) {
      const sx = pull ? 22 : 30 + (scrub ? osc * 3.8 * side : 0), sy = side * (41 + (pull ? 22 : 0));
      const bx = pull ? 42 : 31 + (scrub ? osc * 9.5 : 0), by = pull ? side * 42 : side * (3 - osc * 6.5);
      ctx.strokeStyle = 'rgba(12,22,32,.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx - 5, sy * 0.72 + 4); ctx.lineTo(bx + 2, by + 4); ctx.stroke();
      ctx.strokeStyle = side < 0 ? '#d29a52' : '#303942'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx - 6, sy * 0.72); ctx.lineTo(bx, by); ctx.stroke();
      ctx.save(); ctx.translate(bx, by); ctx.rotate(side * 0.25);
      ctx.fillStyle = scrub ? '#e7f8ff' : '#d2a237'; ctx.fillRect(-6, -11.5, 12, 23);
      ctx.fillStyle = pal.handle; ctx.fillRect(-4, -9.5, 8, 19); ctx.restore();
      ctx.fillStyle = 'rgba(12,20,30,.3)'; ctx.beginPath(); ctx.ellipse(sx + 3.5, sy + 4.5, 12.5, 18.5, -side * 0.35, 0, 6.283); ctx.fill();
      ctx.strokeStyle = pal.sweater; ctx.lineWidth = 7.5; ctx.beginPath();
      ctx.moveTo(sx, sy - side * 9); ctx.lineTo(sx - 2, sy * 0.62); ctx.moveTo(sx + 5, sy - side * 4); ctx.lineTo(sx + 6, sy * 0.72); ctx.stroke();
      ctx.fillStyle = '#2b211b'; ctx.beginPath(); ctx.arc(sx - 2, sy * 0.62, 3.2, 0, 6.283); ctx.arc(sx + 6, sy * 0.72, 3.2, 0, 6.283); ctx.fill();
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(-side * 0.45);
      ctx.fillStyle = pal.sweater; ctx.beginPath(); ctx.ellipse(0, 0, 12, 18.5, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = pal.tartan; ctx.beginPath(); ctx.arc(3, 0, 8.6, 0, 6.283); ctx.fill();
      ctx.strokeStyle = pal.trim; ctx.stroke();
      ctx.fillStyle = '#fff3d4'; ctx.beginPath(); ctx.arc(-2.2, 0, 3.2, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawSkipWithBroom(ctx, teamId, tx, ty, callout, time) {
    const pal = TEAMS[teamId], sx = SHEET.backX + 34, sy = clamp(ty, SHEET.topRail + 44, SHEET.bottomRail - 44);
    const bx = clamp(tx, SHEET.farHogX + 55, SHEET.backX - 18), by = clamp(ty, SHEET.topRail + 36, SHEET.bottomRail - 36);
    ctx.save();
    ctx.strokeStyle = pal.ringGlow; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(bx, by, 13, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(18,28,38,.25)'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(sx - 6, sy + 4); ctx.lineTo(bx + 2, by + 4); ctx.stroke();
    ctx.strokeStyle = '#d39f58'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(sx - 8, sy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(by - sy, bx - sx) + Math.PI / 2);
    ctx.fillStyle = pal.handle; ctx.fillRect(-10, -4, 20, 8); ctx.strokeStyle = '#241508'; ctx.lineWidth = 1.2; ctx.strokeRect(-10, -4, 20, 8); ctx.restore();
    ctx.translate(sx, sy + Math.sin(time * 2.1) * 1.4);
    ctx.fillStyle = 'rgba(10,18,26,.35)'; ctx.beginPath(); ctx.ellipse(3, 4, 12, 18, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = pal.sweater; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(-14, -4); ctx.moveTo(-2, 10); ctx.lineTo(-12, 2); ctx.stroke();
    ctx.fillStyle = pal.sweater; ctx.beginPath(); ctx.ellipse(0, 0, 11.5, 17.5, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = pal.tartan; ctx.fillRect(6, -3, 11, 5.5);
    ctx.beginPath(); ctx.arc(-2, 0, 8.2, 0, 6.283); ctx.fill(); ctx.strokeStyle = pal.collar; ctx.lineWidth = 1.6; ctx.stroke();
    if (callout) {
      ctx.font = 'bold 10.5px Georgia, serif';
      const tw = ctx.measureText(callout).width + 18, cx = -tw - 14;
      ctx.fillStyle = '#faf3e0'; ctx.strokeStyle = '#9c7224'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(cx, -44, tw, 24, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#241404'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(callout, cx + tw / 2, -31.5);
    }
    ctx.restore();
  }

  drawBrassCaliper(ctx, measure, revealT = 1) {
    if (!measure?.allInHouse?.length) return;
    const bx = SHEET.teeX, by = SHEET.centerY;
    const targets = [...measure.counting.slice(0, 2)];
    if (measure.challenger) targets.push(measure.challenger);
    const offs = [{ dx: -102, dy: -74 }, { dx: 112, dy: 52 }, { dx: -104, dy: 86 }];
    ctx.save();
    ctx.fillStyle = '#e7c258'; ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#2e1d06'; ctx.lineWidth = 1.6; ctx.stroke();
    targets.forEach((e, idx) => {
      const s = e.stone, dx = s.x - bx, dy = s.y - by, dist = Math.hypot(dx, dy), len = dist * clamp(revealT, 0, 1);
      const win = idx < measure.counting.length;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.atan2(dy, dx));
      const g = ctx.createLinearGradient(0, -4, 0, 4);
      g.addColorStop(0, win ? '#fce48f' : '#d6b479'); g.addColorStop(0.5, win ? '#c49022' : '#967642'); g.addColorStop(1, '#5a3d0a');
      ctx.fillStyle = g; ctx.fillRect(0, -3.5, len, 7); ctx.strokeStyle = 'rgba(30,18,5,.8)'; ctx.lineWidth = 1; ctx.strokeRect(0, -3.5, len, 7);
      ctx.strokeStyle = 'rgba(30,18,5,.65)';
      for (let t = 14; t < len - 6; t += 12) { ctx.beginPath(); ctx.moveTo(t, -3); ctx.lineTo(t, 0.5); ctx.stroke(); }
      ctx.fillStyle = win ? '#ffe582' : '#f0d8a8'; ctx.beginPath(); ctx.arc(len, 0, 4.2, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore();
      const off = offs[idx] || { dx: 80, dy: 0 }, lx = bx + off.dx, ly = by + off.dy;
      const lbl = `${e.centerCm.toFixed(1)} cm${win ? '' : ' (OUT)'}`;
      ctx.strokeStyle = win ? 'rgba(245,206,88,.75)' : 'rgba(178,196,212,.75)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(lx, ly); ctx.stroke();
      ctx.font = 'bold 10.5px "Cascadia Mono", Consolas, monospace';
      const tw = ctx.measureText(lbl).width + 12;
      ctx.fillStyle = win ? 'rgba(34,21,8,.95)' : 'rgba(24,32,42,.94)'; ctx.strokeStyle = win ? '#f5ce58' : '#b2c4d4'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly - 10, tw, 20, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = win ? '#ffe89c' : '#d5e4f0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, lx, ly + 0.5);
    });
    ctx.restore();
  }

  drawParticlesAndWaves(ctx, sweepCtrl) {
    for (const sw of sweepCtrl.shockwaves) {
      const a = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = `rgba(255,244,198,${a * 0.85})`; ctx.lineWidth = 4.5 * a + 1;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.radius, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = `rgba(98,226,255,${a * 0.6})`; ctx.lineWidth = 2.2 * a;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.radius * 0.72, 0, 6.283); ctx.stroke();
    }
    for (const p of sweepCtrl.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.kind === 'spark' ? `rgba(255,228,122,${a})` : p.kind === 'glint' ? `rgba(176,244,255,${a * 0.95})` : `rgba(255,255,255,${a * 0.88})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.6), 0, 6.283); ctx.fill();
    }
  }

  render(state, time) {
    const ctx = this.ctx, { rink, iceMemory, stones, sweepCtrl, activeStone, measure, prediction, mode } = state;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.pavilion.drawBackdrop(ctx, rink);
    ctx.drawImage(this.getIceCanvas(rink), 0, 0);
    this.drawBrushWakes(ctx, iceMemory, time);
    if (prediction && (mode === 'aim' || mode === 'sliding')) this.drawPredictions(ctx, prediction.unswept, mode === 'aim' ? prediction.swept : null, prediction.wakeCarryFt);
    if (state.motionTrails) {
      for (const tr of state.motionTrails) {
        const g = ctx.createLinearGradient(tr.x0, tr.y0, tr.x1, tr.y1);
        g.addColorStop(0, 'rgba(255,224,128,0)'); g.addColorStop(1, 'rgba(255,224,128,.55)');
        ctx.strokeStyle = g; ctx.lineWidth = SHEET.stoneR * 1.35; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tr.x0, tr.y0); ctx.lineTo(tr.x1, tr.y1); ctx.stroke();
      }
    }
    const shotId = measure?.shotRock?.id ?? null;
    for (const s of stones) this.drawStone(ctx, s, s.id === shotId, activeStone && s.id === activeStone.id);
    if (activeStone && !activeStone.removed && (mode === 'sliding' || state.showSweepers)) this.drawDualSweepers(ctx, activeStone, activeStone.team, sweepCtrl, time);
    const call = sweepCtrl.calloutTimer > 0 ? sweepCtrl.callout : (mode === 'aim' ? state.skipHint || '' : '');
    this.drawSkipWithBroom(ctx, state.turnTeam, state.skipTargetX ?? SHEET.teeX - 18, state.aimY ?? SHEET.centerY, call, time);
    this.drawParticlesAndWaves(ctx, sweepCtrl);
    if (state.showCaliper && measure) this.drawBrassCaliper(ctx, measure, state.caliperProgress ?? 1);
    const fx = activeStone && !activeStone.removed ? activeStone.x : SHEET.teeX;
    const fy = activeStone && !activeStone.removed ? activeStone.y : SHEET.centerY;
    this.pavilion.drawDynamicAtmosphere(ctx, rink, time, fx, fy, stones, state.remainingCrimson, state.remainingAmber);
    this.pavilion.drawLightPools(ctx, rink, time);
  }
}
