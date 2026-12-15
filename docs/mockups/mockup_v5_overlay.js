// Mockup v5 (Phase 3 HUD, GDD v2.0). Injected into the running game by tools/render_mockup_v5.cjs.
// The real game HUD stays; this canvas adds what Phase 3 brings: the location escalation indicator,
// the AKSI button that only appears near something, LUMPUHKAN / HABISI behind an unaware NPC,
// the phone icon above an NPC who is calling, and the hold ring. Also draws the options panel.
/* global window, document */
(function () {
  const P = { threat: '#b5473f', sound: '#c9a14a', warn: '#d07a3a', info: '#5f93a8', text: '#d8d4c8', grey: '#9a978f', police: '#4f7fc4' };
  // escalation levels (GDD 5.6)
  const LEVELS = [
    { name: 'TENANG', col: P.grey },
    { name: 'CURIGA', col: P.sound },
    { name: 'WASPADA', col: P.warn },
    { name: 'POLISI DIPANGGIL', col: P.threat },
    { name: 'POLISI DI LOKASI', col: P.threat },
  ];
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const font = (px, w = 700) => `${w} ${px}px sans-serif`;

  // ---- escalation indicator, option 1: five segments under the objective, name + reason below
  function escBar(g, cx, y, level, u, o = {}) {
    const L = LEVELS[level], n = 5, sw = 36 * u, sh = 7 * u, gap = 5 * u, w = n * sw + (n - 1) * gap, x0 = cx - w / 2;
    g.fillStyle = 'rgba(0,0,0,0.5)'; rr(g, x0 - 12 * u, y - 10 * u, w + 24 * u, (o.countdown ? 50 : 42) * u, 8 * u); g.fill();
    for (let i = 0; i < n; i++) {
      // filled up to the level, in the level's colour; at "police on site" the last segment is police blue
      g.fillStyle = i > level ? 'rgba(216,212,200,0.18)' : level === 4 && i === 4 ? P.police : L.col;
      rr(g, x0 + i * (sw + gap), y, sw, sh, 3 * u); g.fill();
    }
    g.font = font(13 * u); g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillStyle = L.col;
    let label = L.name;
    if (o.countdown) label += `  ·  ${o.countdown}`;
    g.fillText(label, cx, y + 13 * u);
    if (level >= 3) {   // siren dot(s)
      const sx = cx - g.measureText(label).width / 2 - 12 * u, sy = y + 20 * u;
      g.fillStyle = P.threat; g.beginPath(); g.arc(sx, sy, 4 * u, 0, 7); g.fill();
      if (level === 4) { g.fillStyle = P.police; g.beginPath(); g.arc(sx - 10 * u, sy, 4 * u, 0, 7); g.fill(); }
    }
  }

  // ---- option 2: a compact badge to the left of the objective
  function escBadge(g, x, cy, level, u, o = {}) {
    const L = LEVELS[level];
    g.font = font(13 * u);
    const label = o.countdown ? `${L.name}  ${o.countdown}` : L.name, w = g.measureText(label).width + 44 * u, h = 30 * u;
    g.fillStyle = 'rgba(0,0,0,0.55)'; rr(g, x - w, cy - h / 2, w, h, h / 2); g.fill();
    g.strokeStyle = L.col; g.lineWidth = 2 * u; rr(g, x - w, cy - h / 2, w, h, h / 2); g.stroke();
    // house icon with a fill level
    const ix = x - w + 17 * u, iy = cy;
    g.strokeStyle = L.col; g.lineWidth = 2 * u; g.beginPath();
    g.moveTo(ix - 7 * u, iy - 1 * u); g.lineTo(ix, iy - 8 * u); g.lineTo(ix + 7 * u, iy - 1 * u); g.lineTo(ix + 7 * u, iy + 7 * u); g.lineTo(ix - 7 * u, iy + 7 * u); g.closePath(); g.stroke();
    g.fillStyle = L.col; const fh = 14 * u * (level / 4); g.fillRect(ix - 6 * u, iy + 6 * u - fh * 0.9, 12 * u, fh * 0.9);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = L.col; g.fillText(label, ix + 13 * u, cy + 1 * u);
  }

  // ---- round action buttons (same style as the game HUD: dark fill, thin ring, icon, label)
  function button(g, x, y, r, label, col, icon, u, o = {}) {
    g.fillStyle = 'rgba(10,10,10,0.55)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = col; g.lineWidth = 3 * u; g.globalAlpha = 0.95; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1;
    if (o.hold !== undefined) {   // hold progress
      g.strokeStyle = P.text; g.lineWidth = 6 * u; g.beginPath(); g.arc(x, y, r + 7 * u, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.hold); g.stroke();
    }
    icon(g, x, y - r * 0.18, u * r / 72, col);
    g.font = font((r > 60 ? 15 : 13) * u); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col;
    g.fillText(label, x, y + r * 0.62);
  }
  const icons = {
    bulb(g, x, y, k, col) {
      g.strokeStyle = col; g.lineWidth = 3.5 * k; g.beginPath(); g.arc(x, y - 4 * k, 12 * k, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
      g.beginPath(); g.moveTo(x - 6 * k, y + 8 * k); g.lineTo(x + 6 * k, y + 8 * k); g.moveTo(x - 5 * k, y + 13 * k); g.lineTo(x + 5 * k, y + 13 * k); g.stroke();
      g.beginPath(); g.moveTo(x - 7 * k, y + 4 * k); g.lineTo(x - 6 * k, y + 8 * k); g.moveTo(x + 7 * k, y + 4 * k); g.lineTo(x + 6 * k, y + 8 * k); g.stroke();
    },
    grab(g, x, y, k, col) {   // two hands closing
      g.strokeStyle = col; g.lineWidth = 3.5 * k; g.lineCap = 'round';
      g.beginPath(); g.arc(x, y, 13 * k, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
      g.beginPath(); g.arc(x, y, 13 * k, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      g.beginPath(); g.moveTo(x - 17 * k, y - 9 * k); g.lineTo(x - 9 * k, y - 4 * k); g.moveTo(x + 17 * k, y - 9 * k); g.lineTo(x + 9 * k, y - 4 * k); g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(x, y, 4 * k, 0, 7); g.fill(); g.lineCap = 'butt';
    },
    knife(g, x, y, k, col) {
      g.fillStyle = col; g.beginPath(); g.moveTo(x - 14 * k, y + 12 * k); g.lineTo(x + 12 * k, y - 14 * k); g.lineTo(x + 8 * k, y - 4 * k); g.lineTo(x - 9 * k, y + 15 * k); g.closePath(); g.fill();
      g.fillRect(x - 18 * k, y + 10 * k, 8 * k, 8 * k);
    },
    none() {},
    switch(g, x, y, k, col) {   // wall switch
      g.strokeStyle = col; g.lineWidth = 3 * k; rr(g, x - 9 * k, y - 13 * k, 18 * k, 26 * k, 3 * k); g.stroke();
      g.fillStyle = col; rr(g, x - 4 * k, y - 8 * k, 8 * k, 9 * k, 2 * k); g.fill();
    },
    phone(g, x, y, k, col) {
      g.strokeStyle = col; g.lineWidth = 3 * k; g.lineCap = 'round'; g.beginPath();
      g.moveTo(x - 9 * k, y - 9 * k); g.quadraticCurveTo(x - 12 * k, y + 2 * k, x - 2 * k, y + 10 * k); g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(x - 9 * k, y - 9 * k, 3.4 * k, 0, 7); g.arc(x - 2 * k, y + 10 * k, 3.4 * k, 0, 7); g.fill();
      for (let i = 1; i <= 2; i++) { g.beginPath(); g.arc(x - 6 * k, y - 4 * k, (5 + i * 4) * k, -0.9, 0.3); g.stroke(); }
      g.lineCap = 'butt';
    },
  };

  /** NPC calling the police: phone icon in a circle above the head + progress bar (8 s call, GDD 5.7) */
  function phoneIcon(g, x, y, prog, u) {
    g.fillStyle = 'rgba(8,8,8,0.78)'; g.beginPath(); g.arc(x, y, 16 * u, 0, 7); g.fill();
    g.strokeStyle = P.threat; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, 16 * u, 0, 7); g.stroke();
    icons.phone(g, x + 2 * u, y, 0.8 * u, P.threat);
    const bw = 40 * u;
    g.fillStyle = 'rgba(0,0,0,0.6)'; rr(g, x - bw / 2, y + 21 * u, bw, 6 * u, 3 * u); g.fill();
    g.fillStyle = P.threat; rr(g, x - bw / 2, y + 21 * u, bw * prog, 6 * u, 3 * u); g.fill();
  }

  /** Where a takedown is possible: faint arc on the floor behind the NPC (screen space). */
  function backArc(g, x, y, face, r, u) {
    g.strokeStyle = P.info; g.globalAlpha = 0.55; g.lineWidth = 3 * u; g.setLineDash([6 * u, 5 * u]);
    g.beginPath(); g.arc(x, y, r, face + Math.PI - 0.9, face + Math.PI + 0.9); g.stroke();
    g.setLineDash([]); g.globalAlpha = 1;
  }

  function overlay() {
    let cv = document.getElementById('ov5');
    if (!cv) {
      cv = document.createElement('canvas'); cv.id = 'ov5';
      Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', pointerEvents: 'none', zIndex: 10 });
      document.body.appendChild(cv);
    }
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    return cv.getContext('2d');
  }

  /** One game frame. spec: { level, countdown, aksi: {label, icon, hold}, habisi: {hold}, phone: {npc, prog}, back: npc } */
  window.drawMockupV5 = function (spec) {
    const s = window.game.scene.getScene('Game'), cam = s.cameras.main;
    const W = window.innerWidth, H = window.innerHeight, u = H / 720;
    const k = cam.zoom * W / window.game.scale.width;
    const scr = (p) => ({ x: (p.x - cam.worldView.x) * k, y: (p.y - cam.worldView.y) * k });
    const g = overlay();
    if (spec.switchAt) {   // the wall switch next to the door, outlined like other interactables
      const q = scr(spec.switchAt), r = 12 * k;
      g.fillStyle = '#e8e2d2'; rr(g, q.x - 5 * k, q.y - 8 * k, 10 * k, 16 * k, 2 * k); g.fill();
      g.strokeStyle = P.info; g.lineWidth = 2.5 * u; rr(g, q.x - r, q.y - r * 1.3, r * 2, r * 2.6, 5 * k); g.stroke();
    }
    if (spec.chased) {
      g.font = font(30 * u); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d04a3f';
      g.fillText('DIKEJAR!', W / 2, 150 * u);
    }
    if (spec.back) { const q = scr(spec.back); backArc(g, q.x, q.y, spec.back.face, 46 * k, u); }
    if (spec.phone) { const q = scr(spec.phone.npc); phoneIcon(g, q.x, q.y - 44 * k, spec.phone.prog, u); }
    escBar(g, W / 2, 84 * u, spec.level, u, { countdown: spec.countdown });
    // AKSI: only when there is something in reach (GDD 4.3). LEMPAR's slot becomes HABISI behind an NPC.
    const ax = W - 162 * u, ay = H - 150 * u, tx = W - 162 * u, ty = H - 297 * u;
    if (spec.aksi) button(g, ax, ay, 72 * u, spec.aksi.label, P.info, icons[spec.aksi.icon], u, { hold: spec.aksi.hold });
    if (spec.habisi) {
      g.fillStyle = '#060606'; g.beginPath(); g.arc(tx, ty, 50 * u, 0, 7); g.fill();   // covers LEMPAR in this slot
      button(g, tx, ty, 47 * u, 'HABISI', P.threat, icons.knife, u, { hold: spec.habisi.hold });
    }
  };

  /** Options panel: escalation indicator 1 vs 2 at every level, takedown buttons A vs B. */
  window.drawOptionsV5 = function () {
    const g = overlay(), W = window.innerWidth, H = window.innerHeight, u = 1;
    g.fillStyle = '#0b0d10'; g.fillRect(0, 0, W, H);
    g.fillStyle = P.text; g.textAlign = 'left'; g.textBaseline = 'top';
    g.font = font(20); g.fillText('E: pilihan indikator eskalasi dan tombol serangan', 40, 24);
    g.font = font(15); g.fillStyle = P.grey;
    g.fillText('Indikator 1: lima segmen di bawah objektif', 40, 70);
    g.fillText('Indikator 2: lencana kecil di kiri objektif', 470, 70);
    for (let i = 0; i < 5; i++) {
      const cd = i === 3 ? '0:42' : undefined, y = 108 + i * 54;
      escBar(g, 240, y, i, u, { countdown: cd });
      escBadge(g, 820, y + 12, i, u, { countdown: cd });
    }
    // takedown buttons
    g.fillStyle = P.grey; g.font = font(15);
    g.fillText('Tombol A: HABISI di tempat LEMPAR (LEMPAR hilang sementara)', 40, 378);
    g.fillText('Tombol B: satu tombol AKSI. Tahan = LUMPUHKAN,', 660, 378);
    g.fillText('tahan + geser ke atas = HABISI', 660, 398);
    const base = (x, y) => {   // the other buttons, dimmed, for position reference
      g.globalAlpha = 0.35;
      button(g, x - 113, y - 80, 47, 'SENTER', P.text, icons.bulb, u);
      button(g, x - 150, y + 62, 47, 'JONGKOK', P.text, icons.none, u);
      g.globalAlpha = 1;
    };
    base(380, 600);
    button(g, 380, 600, 72, 'LUMPUHKAN', P.info, icons.grab, u, { hold: 0.55 });
    button(g, 380, 453 + 0, 47, 'HABISI', P.threat, icons.knife, u);
    base(1000, 600);
    button(g, 1000, 600, 72, 'LUMPUHKAN', P.info, icons.grab, u, { hold: 0.55 });
    g.strokeStyle = P.threat; g.lineWidth = 3; g.setLineDash([6, 5]);
    g.beginPath(); g.moveTo(1000, 520); g.lineTo(1000, 470); g.stroke(); g.setLineDash([]);
    g.fillStyle = P.threat; g.beginPath(); g.moveTo(990, 474); g.lineTo(1010, 474); g.lineTo(1000, 460); g.closePath(); g.fill();
    g.font = font(13); g.textAlign = 'left'; g.fillText('geser ke atas: HABISI', 1014, 480);
  };
})();
