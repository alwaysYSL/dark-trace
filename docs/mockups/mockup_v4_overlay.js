// Mockup v4 (Phase 2) overlay. Injected into the running game by tools/render_mockup_v4.cjs.
// Draws on a canvas above the game canvas: the guard's beam through the fog, guard icons, noise ring,
// throw aim and the Phase 2 HUD (same layout and style as mockup v3, HUD x1.25).
/* global window, document */
(function () {
  const P = { threat: '#b5473f', sound: '#c9a14a', info: '#5f93a8', hudText: '#d8d4c8', grey: '#9a978f' };
  const UI = 1.25;

  function raycast(segs, ox, oy, a, max) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = max;
    for (const [x1, y1, x2, y2] of segs) {
      const ex = x2 - x1, ey = y2 - y1, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((x1 - ox) * ey - (y1 - oy) * ex) / den, u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
      if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
    }
    return { x: ox + dx * best, y: oy + dy * best };
  }
  const poly = (segs, ox, oy, a0, a1, r, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(raycast(segs, ox, oy, a0 + (a1 - a0) * (i / n), r));
    return pts;
  };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

  window.drawMockup = function (spec) {
    const s = window.game.scene.getScene('Game'), cam = s.cameras.main;
    const W = window.innerWidth, H = window.innerHeight;
    const k = cam.zoom * window.innerWidth / window.game.scale.width;
    const scr = (x, y) => ({ x: (x - cam.worldView.x) * k, y: (y - cam.worldView.y) * k });
    let cv = document.getElementById('ov');
    if (!cv) {
      cv = document.createElement('canvas'); cv.id = 'ov';
      Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', pointerEvents: 'none', zIndex: 10 });
      document.body.appendChild(cv);
    }
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const p = s.player, gd = s.guard;
    const ps = scr(p.x, p.y), gs = scr(gd.x, gd.y);

    // guard beam, visible where the lit floor is in the player's line of sight
    if (spec.beam) {
      const half = 0.3, range = 340;
      const beam = poly(s.segs, gd.x, gd.y, gd.face - half, gd.face + half, range, 90);
      const sight = poly(s.segs, p.x, p.y, 0, Math.PI * 2, 1400, 720);
      g.save();
      g.beginPath(); sight.forEach((q, i) => { const v = scr(q.x, q.y); i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y); }); g.closePath(); g.clip();
      g.beginPath(); g.moveTo(gs.x, gs.y); beam.forEach((q) => { const v = scr(q.x, q.y); g.lineTo(v.x, v.y); }); g.closePath();
      const grd = g.createRadialGradient(gs.x, gs.y, 10, gs.x, gs.y, range * k);
      grd.addColorStop(0, 'rgba(255,214,150,0.34)'); grd.addColorStop(0.7, 'rgba(255,214,150,0.16)'); grd.addColorStop(1, 'rgba(255,214,150,0)');
      g.globalCompositeOperation = 'screen'; g.filter = 'blur(5px)'; g.fillStyle = grd; g.fill(); g.filter = 'none';
      g.restore();
    }

    // dashed sight line from the guard to what it noticed
    if (spec.noticed) {
      const t = scr(spec.noticed.x, spec.noticed.y);
      g.save(); g.setLineDash([6, 6]); g.strokeStyle = 'rgba(201,161,74,0.8)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(gs.x, gs.y - 10); g.lineTo(t.x, t.y); g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(201,161,74,0.9)'; g.beginPath(); g.arc(t.x, t.y, 16, 0, 7); g.stroke();
      g.restore();
    }

    // interactable highlight (e.g. the wardrobe the player can hide in)
    if (spec.highlight) {
      const r = spec.highlight, a0 = scr(r.x, r.y);
      g.save(); g.strokeStyle = 'rgba(95,147,168,0.9)'; g.lineWidth = 2.5; g.setLineDash([10, 6]);
      rr(g, a0.x - 4, a0.y - 4, r.w * k + 8, r.h * k + 8, 8); g.stroke(); g.restore();
    }

    // noise rings around the player
    if (spec.noise) {
      for (const [f, a] of [[1, 0.22], [0.72, 0.1]]) {
        g.strokeStyle = `rgba(216,212,200,${a})`; g.lineWidth = 2;
        g.beginPath(); g.arc(ps.x, ps.y, spec.noise * f * k, 0, 7); g.stroke();
      }
    }

    // throw aim: arc from the hand to the landing point
    if (spec.aim) {
      const t = scr(spec.aim.x, spec.aim.y), mx = (ps.x + t.x) / 2, my = (ps.y + t.y) / 2 - 90;
      g.save(); g.setLineDash([8, 7]); g.strokeStyle = 'rgba(216,212,200,0.85)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(ps.x, ps.y); g.quadraticCurveTo(mx, my, t.x, t.y); g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(201,161,74,0.9)'; g.lineWidth = 2.5; g.beginPath(); g.arc(t.x, t.y, 22 * k, 0, 7); g.stroke();
      g.fillStyle = 'rgba(201,161,74,0.18)'; g.fill();
      g.restore();
    }

    // guard icon ("?" filling with the meter, "!" in pursuit, grey "?" while searching)
    const icon = (x, y, kind, fill) => {
      g.save(); g.translate(x, y);
      g.fillStyle = 'rgba(8,8,8,0.7)'; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill();
      const col = kind === '!' ? P.threat : kind === 'search' ? P.grey : P.sound;
      g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
      g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const ch = kind === '!' ? '!' : '?';
      if (kind === '?') {
        g.fillStyle = 'rgba(201,161,74,0.3)'; g.fillText(ch, 0, 1);
        g.save(); g.beginPath(); g.rect(-20, 19 - 38 * fill, 40, 38 * fill); g.clip();
        g.fillStyle = col; g.fillText(ch, 0, 1); g.restore();
        // meter ring
        g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill); g.stroke();
      } else { g.fillStyle = col; g.fillText(ch, 0, 1); }
      g.restore();
    };
    if (spec.icon) {
      const onScreen = gs.x > 30 && gs.x < W - 30 && gs.y > 60 && gs.y < H - 30;
      if (onScreen) icon(gs.x, gs.y - 48 * k / 1.75, spec.icon.kind, spec.icon.fill);
      else {
        const m = 46, cx = Math.min(W - m, Math.max(m, gs.x)), cy = Math.min(H - m, Math.max(m + 70, gs.y));
        const a = Math.atan2(gs.y - cy, gs.x - cx);
        g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = spec.icon.kind === '!' ? P.threat : spec.icon.kind === 'search' ? P.grey : P.sound;
        g.beginPath(); g.moveTo(34, 0); g.lineTo(24, -8); g.lineTo(24, 8); g.closePath(); g.fill(); g.restore();
        icon(cx, cy, spec.icon.kind, spec.icon.fill);
      }
    }

    // edge pulse while in pursuit
    if (spec.danger) { g.strokeStyle = 'rgba(181,71,63,0.55)'; g.lineWidth = 26; g.strokeRect(0, 0, W, H); }

    // ---- HUD (mockup v3 layout, x1.25 from each corner)
    const h = spec.hud;
    const corner = (ax, ay, fn) => { g.save(); g.translate(ax, ay); g.scale(UI, UI); g.translate(-ax, -ay); fn(); g.restore(); };
    const bar = (x, y, w, v, col, label) => {
      g.fillStyle = 'rgba(0,0,0,0.55)'; rr(g, x, y, w, 12, 6); g.fill();
      g.fillStyle = col; rr(g, x + 2, y + 2, Math.max(0, (w - 4) * v), 8, 4); g.fill();
      g.fillStyle = P.hudText; g.font = '600 12px sans-serif'; g.textAlign = 'left'; g.fillText(label, x, y - 5);
    };
    corner(0, 0, () => { bar(28, 34, 180, h.health, '#a9544b', 'HEALTH'); bar(28, 70, 180, h.stamina, '#6e9a8f', 'STAMINA'); });
    corner(W / 2, 0, () => {
      g.fillStyle = 'rgba(0,0,0,0.5)'; rr(g, W / 2 - 170, 18, 340, 38, 8); g.fill();
      g.fillStyle = P.hudText; g.font = '600 15px sans-serif'; g.textAlign = 'center'; g.fillText(h.objective, W / 2, 42);
    });
    corner(0, H, () => {
      g.strokeStyle = 'rgba(216,212,200,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(150, H - 130, 78, 0, 7); g.stroke();
      const kx = h.joy ? h.joy[0] : 0, ky = h.joy ? h.joy[1] : 0;
      if (h.sprint) { g.strokeStyle = 'rgba(110,154,143,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(150, H - 130, 92, Math.atan2(ky, kx) - 0.5, Math.atan2(ky, kx) + 0.5); g.stroke(); }
      g.fillStyle = 'rgba(216,212,200,0.25)'; g.beginPath(); g.arc(150 + kx, H - 130 + ky, 32, 0, 7); g.fill();
    });
    corner(W, H, () => {
      const btn = (x, y, r, label, icon, accent, on) => {
        x = W - (1280 - x); y = H - (720 - y);
        g.fillStyle = on ? 'rgba(40,40,36,0.75)' : 'rgba(10,10,10,0.55)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.strokeStyle = accent || (on ? 'rgba(216,212,200,0.9)' : 'rgba(216,212,200,0.45)'); g.lineWidth = 3; g.stroke();
        g.save(); g.translate(x, y - 6); g.strokeStyle = g.fillStyle = accent || P.hudText; g.globalAlpha = on || accent ? 1 : 0.6; g.lineWidth = 3; icon(g); g.restore();
        g.fillStyle = accent || P.hudText; g.globalAlpha = on || accent ? 1 : 0.6; g.font = '700 11px sans-serif'; g.textAlign = 'center'; g.fillText(label, x, y + r - 14); g.globalAlpha = 1;
        return { x, y };
      };
      const hand = (q) => { q.beginPath(); q.moveTo(-12, -14); q.lineTo(-12, 4); q.quadraticCurveTo(-12, 14, 0, 14); q.quadraticCurveTo(12, 14, 12, 2); q.lineTo(12, -8); q.stroke(); q.beginPath(); q.moveTo(-4, -18); q.lineTo(-4, 2); q.moveTo(4, -16); q.lineTo(4, 2); q.stroke(); };
      const door = (q) => { q.strokeRect(-11, -16, 22, 30); q.beginPath(); q.moveTo(0, -16); q.lineTo(0, 14); q.stroke(); q.fillRect(-5, -2, 3, 4); q.fillRect(2, -2, 3, 4); };
      const it = h.interact;
      btn(1150, 600, 58, it.label, it.label === 'SEMBUNYI' ? door : hand, it.active ? P.info : null, false);
      btn(1030, 650, 38, 'JONGKOK', (q) => { q.beginPath(); q.arc(4, -12, 5, 0, 7); q.fill(); q.beginPath(); q.moveTo(2, -6); q.lineTo(-6, 4); q.lineTo(4, 6); q.lineTo(2, 14); q.moveTo(-6, 4); q.lineTo(-12, 12); q.stroke(); }, null, h.crouch);
      btn(1060, 535, 38, 'SENTER', (q) => { q.fillRect(-14, -5, 14, 10); q.beginPath(); q.moveTo(0, -5); q.lineTo(8, -9); q.lineTo(8, 9); q.lineTo(0, 5); q.fill(); if (h.flash) { q.globalAlpha = 0.6; q.beginPath(); q.moveTo(11, -6); q.lineTo(18, -10); q.moveTo(11, 0); q.lineTo(19, 0); q.moveTo(11, 6); q.lineTo(18, 10); q.stroke(); } }, null, h.flash);
      const lb = btn(1150, 482, 38, 'LEMPAR', (q) => { q.setLineDash([3, 4]); q.beginPath(); q.moveTo(-14, 10); q.quadraticCurveTo(0, -22, 14, 6); q.stroke(); q.setLineDash([]); q.save(); q.translate(-12, 6); q.rotate(-0.6); q.fillRect(-4, -8, 8, 14); q.fillRect(-2, -12, 4, 5); q.restore(); }, h.throwDrag ? P.sound : null, h.bottles > 0);
      if (h.throwDrag) {
        const fx = lb.x + h.throwDrag[0], fy = lb.y + h.throwDrag[1];
        g.strokeStyle = 'rgba(201,161,74,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(lb.x, lb.y); g.lineTo(fx, fy); g.stroke();
        g.fillStyle = 'rgba(216,212,200,0.35)'; g.beginPath(); g.arc(fx, fy, 22, 0, 7); g.fill();
      }
    });
    corner(W, 440, () => {
      for (let i = 0; i < 3; i++) { const y = 280 + i * 62; g.fillStyle = 'rgba(10,10,10,0.55)'; rr(g, W - 74, y, 52, 52, 8); g.fill(); g.strokeStyle = 'rgba(216,212,200,0.35)'; g.lineWidth = 2; g.stroke(); }
      if (h.bottles) {
        g.save(); g.translate(W - 48, 306); g.rotate(-0.7); g.fillStyle = '#6f8f77'; rr(g, -6, -12, 12, 22, 3); g.fill(); g.fillRect(-3, -18, 6, 7); g.restore();
        g.fillStyle = P.hudText; g.font = '700 11px sans-serif'; g.textAlign = 'right'; g.fillText('x' + h.bottles, W - 26, 326);
      }
    });
    g.textAlign = 'left'; g.font = '600 11px sans-serif'; g.fillStyle = 'rgba(216,212,200,0.5)';
    g.fillText('MOCKUP v4 (Phase 2) — ' + spec.tag, 28, H - 14);
  };
})();
