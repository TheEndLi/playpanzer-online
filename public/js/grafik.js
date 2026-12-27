'use strict';
  // --- CANVAS & AUDIO ---
  const C = document.getElementById('c');
  const X = C.getContext('2d');
  const M = document.getElementById('menu');
  const topbar = document.getElementById('topbar');
  const hudBtns = document.getElementById('hud-btns');
  const soundToggleTop = document.getElementById('soundToggleTop');
  const soundToggleHud = document.getElementById('soundToggleHud');
  const pauseBtn = document.getElementById('pauseBtn');

  let viewW = 800, viewH = 600, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    viewW = window.innerWidth; viewH = window.innerHeight;
    C.width = Math.floor(viewW * dpr); C.height = Math.floor(viewH * dpr);
    X.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) {}
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  }
  function sfx(type) {
    if (type === 'shoot' || type === 'rail') return cannon(type === 'rail');
    if (save.muted || !audioCtx) return;
    try {
      const now = audioCtx.currentTime, osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.connect(g); g.connect(audioCtx.destination);
      if (type === 'shoot') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(280, now); osc.frequency.exponentialRampToValueAtTime(65, now + 0.09); g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09); osc.start(now); osc.stop(now + 0.095); }
      else if (type === 'rail') { osc.type = 'square'; osc.frequency.setValueAtTime(720, now); osc.frequency.exponentialRampToValueAtTime(90, now + 0.22); g.gain.setValueAtTime(0.1, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22); osc.start(now); osc.stop(now + 0.23); }
      else if (type === 'boom') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(115, now); osc.frequency.exponentialRampToValueAtTime(24, now + 0.34); g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.35); osc.start(now); osc.stop(now + 0.36); }
      else if (type === 'perk') { osc.type = 'sine'; osc.frequency.setValueAtTime(440, now); osc.frequency.setValueAtTime(660, now + 0.07); g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2); osc.start(now); osc.stop(now + 0.21); }
    } catch (_) {}
  }

  function updateSoundIcons() {
    const ic = save.muted ? ICONS.off : ICONS.on;
    soundToggleTop.innerHTML = ic; soundToggleHud.innerHTML = ic;
  }
  function toggleSound() { save.muted = !save.muted; persist(); updateSoundIcons(); if (!G && currentTab === 'settings') menu(); }
  soundToggleTop.onclick = toggleSound; soundToggleHud.onclick = toggleSound;
  updateSoundIcons();

  // --- ZEICHNEN MIT TARNUNG ---
  function box(x, y, w, h, col) { X.fillStyle = col; X.fillRect(x, y, w, h); }

  function drawCamoFill(ctx, w, h, camoId, baseCol) {
    const cm = CAMOS[camoId] || CAMOS.standard;
    ctx.fillStyle = camoId === 'standard' ? baseCol : cm.col;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    if (camoId === 'standard') return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    const time = performance.now() / 1000, c = cm.stripe;
    const blob = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, x, 0, TAU); ctx.fill(); };
    const at = (i, m) => ((i * m) % 1 - 0.5);
    if (CAMOS[camoId].pattern === 'anim') {
      if (camoId === 'lava') for (let i = 0; i < 9; i++) blob(at(i + 1, .618) * w, at(i + 1, .387) * h, w * (.09 + .06 * Math.sin(time * 3 + i)), i % 2 ? '#ff6a00' : '#ffc400');
      else if (camoId === 'galaxy') for (let i = 1; i < 30; i++) { ctx.globalAlpha = .5 + .5 * Math.sin(time * 4 + i); ctx.fillStyle = i % 4 ? c : '#ff7ad9'; ctx.fillRect((((i * .618 + time * .08) % 1) - .5) * w, at(i, .387) * h, 2, 2); ctx.globalAlpha = 1; }
      else if (camoId === 'blitz') { ctx.strokeStyle = c; ctx.lineWidth = 1.6; for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(-w / 2 + i * w / 6, (k - 1) * h * .3 + Math.sin(time * 14 + i * 2.7 + k * 4) * h * .16); ctx.stroke(); } }
      else for (let i = 0; i < 8; i++) { ctx.fillStyle = `hsl(${(time * 120 + i * 45) % 360},90%,55%)`; ctx.fillRect(-w / 2 + i * w / 8, -h / 2, w / 8 + 1, h); }
    }
    else if (camoId === 'nato') { for (let i = 1; i < 12; i++) blob(at(i, .618) * w, at(i, .387) * h, w * .17, i % 2 ? c : '#6b4a2c'); }
    else if (camoId === 'desert' || camoId === 'urban') { for (let i = 1; i < 60; i++) { ctx.fillStyle = i % 3 ? c : '#ffffff55'; ctx.fillRect(Math.round(at(i, .618) * w / 4) * 4, Math.round(at(i, .387) * h / 4) * 4, 4, 4); } }
    else if (camoId === 'arctic' || camoId === 'flame') {
      for (let x = -w; x < w; x += 9) { ctx.fillStyle = camoId === 'flame' ? `hsl(${30 + 20 * Math.sin(time * 6 + x)},100%,55%)` : c; ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x + 5, -h / 2); ctx.lineTo(x + 12 + (camoId === 'flame' ? Math.sin(time * 8 + x) * 4 : 0), h / 5); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 4, h / 2); ctx.lineTo(x + 9, h / 2); ctx.lineTo(x + 14, -h / 6); ctx.fill(); }
    } else {
      for (let x = -w / 2, i = 0; x < w / 2 + 6; x += 8, i++) for (let y = -h / 2 + (i % 2) * 4; y < h / 2 + 6; y += 8) {
        ctx.strokeStyle = camoId === 'hex' ? `hsl(${170 + 50 * Math.sin(time * 3 + x / 9)},90%,65%)` : c + '88'; ctx.lineWidth = 1.2;
        ctx.beginPath(); for (let k = 0; k < 7; k++) ctx.lineTo(x + Math.cos(k * TAU / 6) * 4.5, y + Math.sin(k * TAU / 6) * 4.5); ctx.stroke();
      }
    }
    const gx = ((time * 0.6) % 2 - 1) * w;
    ctx.fillStyle = '#ffffff30'; ctx.beginPath(); ctx.moveTo(gx, -h / 2); ctx.lineTo(gx + 7, -h / 2); ctx.lineTo(gx - 3, h / 2); ctx.lineTo(gx - 10, h / 2); ctx.fill();
    ctx.restore();
  }

  const TOUCH = !!window.matchMedia?.('(pointer: coarse)')?.matches;
  const LOOKS = {
    scout_1:[1.05,.7,'box',.45,.2,.6,.09,1,'',0], scout_2:[1.55,.8,'round',.6,0,1.0,.1,1,'antenna'], scout_3:[1.7,.9,'round',.75,.05,.9,.09,3,''],
    scout_4:[1.75,.85,'wedge',.8,-.15,1.3,.12,1,'skirt'], scout_5:[1.7,.8,'round',.7,-.1,1.35,.17,1,'wheels'],
    med_1:[1.45,1.05,'round',.95,.3,.95,.17,1,'tank'], med_2:[1.5,1.05,'round',.95,0,.85,.2,1,'star'], med_3:[1.85,1.0,'box',.8,-.25,1.7,.13,1,'skirt'],
    med_4:[1.75,.95,'round',.9,0,1.25,.14,2,'bins'], med_5:[1.7,1.05,'wedge',.85,0,1.3,.17,1,'antenna'],
    hvy_1:[1.75,1.2,'box',.95,.05,1.4,.22,1,'wide'], hvy_2:[1.8,1.15,'round',1.0,.25,1.45,.27,1,'tank'], hvy_3:[2.0,1.3,'wedge',1.3,-.05,1.3,.22,1,'bins'],
    hvy_4:[2.0,1.1,'box',1.1,-.15,1.55,.19,1,'skirt'], hvy_5:[2.2,1.15,'arrow',1.15,-.1,1.85,.2,1,'skirt'],
    spc_1:[1.65,.95,'casemate',.95,.15,1.1,.19,1,''], spc_2:[1.7,1.1,'box',1.25,-.3,1.3,.24,1,''], spc_3:[1.9,1.15,'box',1.4,-.45,2.2,.19,1,'bins'],
    spc_4:[2.1,.85,'rack',1.15,-.4,.8,.08,6,'truck'], spc_5:[1.95,1.15,'arrow',.85,-.2,1.6,.18,1,'cage']
  };

  const PAINT = { scout_1: '#b59a62', scout_5: '#4f7f86', med_1: '#4f7a34', med_3: '#c2a24a', hvy_3: '#cdb894', hvy_5: '#33472c', spc_3: '#6d7480', spc_4: '#7a4a38' };
  let noCrew = false;
  const DRIVER = { hat: ['Helm', 'Kappe', 'Kopfhörer', 'Haare'], hatColor: ['#4f6b34', '#c0392b', '#2563eb', '#ffae1a', '#222222', '#e879f9'], skin: ['#f6d3b3', '#e0ac7e', '#b97a4f', '#8a5533', '#5a3521'], shirt: ['#5c6b3a', '#1f3a5f', '#7a1f1f', '#333333', '#d97706'], extra: ['Ohne', 'Brille', 'Bart'] };
  const driverOf = () => ({ hat: 'Helm', hatColor: '#4f6b34', skin: '#e0ac7e', shirt: '#5c6b3a', extra: 'Brille', ...(save.driver || {}) });
  // Figur von oben, die aus der Turmluke schaut (Blickrichtung +x)
  function driver(ctx, r, x) {
    const d = driverOf(), u = r * .3;
    const oval = (ox, oy, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + ox * u, oy * u, rx * u, ry * u, 0, 0, TAU); ctx.fill(); };
    oval(0, 0, 1.45, 1.45, '#11130e'); oval(0, 0, 1.15, 1.15, '#2e3328');
    oval(-.1, 0, .65, 1.25, d.shirt); oval(.55, -.95, .3, .3, d.skin); oval(.55, .95, .3, .3, d.skin);
    oval(.15, 0, .78, .74, d.skin);
    if (d.extra === 'Bart') oval(.72, 0, .34, .5, '#4a2f1b');
    if (d.hat === 'Helm') { oval(0, 0, .85, .85, d.hatColor); oval(-.15, -.2, .35, .28, '#ffffff33'); }
    else if (d.hat === 'Kappe') { oval(.55, 0, .65, .42, '#111'); oval(0, 0, .72, .72, d.hatColor); }
    else if (d.hat === 'Kopfhörer') { oval(0, 0, .6, .7, '#4a2f1b'); ctx.fillStyle = d.hatColor; ctx.fillRect(x - u * .15, -u * .8, u * .3, u * 1.6); oval(0, -.8, .35, .25, d.hatColor); oval(0, .8, .35, .25, d.hatColor); }
    else oval(-.12, 0, .72, .76, d.hatColor);
    if (d.extra === 'Brille') for (const y of [-.3, .3]) oval(.74, y, .14, .22, '#7df9ff');
  }
  function art(ctx, r, col, tankId, bodyAng, turAng, camoId = 'standard', tune = {}) {
    const spec = TANKS[tankId] || OLD_LOOKS[tankId] || TANKS.scout_1, acc = spec.accent || '#ffae1a';
    const [len, wid, shape, ts, off, bl, bw, n, extra] = LOOKS[tankId] || LOOKS[spec.id] || LOOKS.med_1;
    const L = r * len, W = r * wid;
    if (camoId === 'standard' && col === CAMOS.standard.col && PAINT[tankId]) col = PAINT[tankId];
    const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const poly = pts => { ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x * r, y * r)); ctx.closePath(); };
    ctx.save(); ctx.rotate(bodyAng);
    if (tune.neon) { ctx.shadowColor = tune.neon; ctx.shadowBlur = r; ctx.fillStyle = tune.neon + '88'; ctx.fillRect(-L * .55, -W * .7, L * 1.1, W * 1.4); ctx.shadowBlur = 0; }
    const th = r * (extra === 'wide' ? .42 : .28);
    for (const y of [-W / 2 - th * .7, W / 2 - th * .3]) {
      if (extra === 'truck') { for (const x of [-.45, -.2, .32]) box(x * L, y, L * .18, th, '#111'); continue; }
      box(-L * .55, y, L * 1.1, th, '#1b1e1a');
      for (let x = -L * .52; x < L * .5; x += r * .2) box(x, y, r * .08, th, '#555b4d');
    }
    drawCamoFill(ctx, L, W, camoId, col);
    ctx.strokeStyle = '#0d100c'; ctx.lineWidth = Math.max(1.2, r * .06); ctx.strokeRect(-L / 2, -W / 2, L, W);
    box(-L / 2, -W / 2, L, W * .25, '#ffffff22'); box(-L / 2, W * .25, L, W * .25, '#0004');
    box(L / 2 - r * .18, -W * .25, r * .12, W * .5, acc);
    if (tune.armorType === 'comp') for (const y of [-W / 2 - r * .16, W / 2]) box(-L * .5, y, L, r * .16, '#6f7764');
    if (tune.armorType === 'react') for (let k = 0; k < 6; k++) for (const y of [-W / 2, W / 2 - r * .16]) box(-L * .46 + k * L * .16, y, L * .12, r * .16, '#b4bb9c');
    if (tune.engineType === 'turbo' || tune.engineType === 'jet') for (const y of [-W * .3, W * .14]) box(-L / 2 - r * .25, y, r * .28, W * .16, tune.engineType === 'jet' ? '#ff8a3d' : '#999');
    if (tune.engineType === 'torque') for (const y of [-W / 2 - r * .1, W / 2 - r * .1]) box(-L * .5, y, r * .3, r * .2, '#ffae1a');
    if (tune.stripes) for (const y of [-.18, .08]) box(-L / 2, y * W, L, W * .1, '#f4f1e4cc');
    if (tune.skirt) for (let k = 0; k < 6; k++) for (const y of [-W / 2 - r * .34, W / 2 + r * .2]) box(-L * .52 + k * L * .175, y, L * .16, r * .14, '#8b9378');
    if (tune.lights) for (const y of [-W * .4, W * .28]) { box(L / 2 - r * .04, y, r * .12, W * .12, '#fff6b0'); box(L / 2 + r * .08, y - r * .04, r * .5, W * .12 + r * .08, '#fff6b02a'); }
    if (extra === 'skirt') for (let k = 0; k < 5; k++) for (const y of [-W / 2 - r * .1, W / 2 - r * .04]) box(-L * .48 + k * L * .195, y, L * .17, r * .14, '#3d4436');
    if (extra === 'tank') for (const y of [-.3, .08]) box(-L / 2 - r * .22, y * r, r * .22, r * .24, '#5a4a30');
    if (extra === 'wheels') for (const x of [-.3, 0, .3]) for (const y of [-.62, .62]) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x * L, y * W, r * .15, 0, TAU); ctx.fill(); }
    if (extra === 'truck') box(L * .24, -W / 2, L * .24, W, '#39413a');
    const dot = (x, y, rad, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); };
    // Kettenabdeckungen, schräge Bugplatte, Motorgitter, Scheinwerfer, Luke, Nieten
    for (const y of [-W / 2 - r * .1, W / 2 - r * .06]) { box(-L * .53, y, L * 1.06, r * .16, '#0006'); for (let k = 0; k < 4; k++) box(-L * .5 + k * L * .26, y, L * .22, r * .12, col); }
    ctx.fillStyle = '#ffffff2e'; ctx.beginPath(); ctx.moveTo(L * .5, -W * .46); ctx.lineTo(L * .28, -W * .3); ctx.lineTo(L * .28, W * .3); ctx.lineTo(L * .5, W * .46); ctx.fill();
    box(-L * .46, -W * .3, L * .24, W * .6, '#141710'); for (let k = 0; k < 5; k++) box(-L * .45 + k * L * .048, -W * .27, L * .018, W * .54, '#59604f');
    for (const y of [-W * .38, W * .38]) { dot(L * .45, y, r * .085, '#222'); dot(L * .46, y, r * .05, '#fff3a8'); dot(-L * .44, y, r * .045, '#ff4438'); }
    dot(L * .2, -W * .2, r * .13, '#0007'); dot(L * .2, -W * .2, r * .09, col);
    for (let k = 0; k < 7; k++) for (const y of [-W * .43, W * .43]) dot(-L * .42 + k * L * .13, y, r * .028, '#11130e');
    ctx.restore();

    ctx.save(); ctx.rotate(turAng); ctx.translate(off * r, 0);
    const g = tune.gunType, tubes = g === 'triple' ? 3 : g === 'fast' ? 2 : n, thick = bw * (g === 'blast' ? 1.9 : g === 'fast' ? .65 : 1);
    if (g === 'rail') box(0, -r * .2, bl * r * 1.15, r * .4, '#3df2e066');
    for (let k = 0; k < tubes; k++) {
      const y = (k - (tubes - 1) / 2) * r * (tubes > 3 ? .13 : .2);
      box(0, y - thick * r / 2, bl * r, thick * r, '#2a2e28');
      box(bl * r - r * .12, y - thick * r * .75, r * .14, thick * r * 1.5, '#15170f');
    }
    const h = ts / 2;
    if (shape === 'round') { ctx.beginPath(); ctx.ellipse(0, 0, h * r * 1.05, h * r * .9, 0, 0, TAU); }
    else if (shape === 'wedge') poly([[h, -h * .4], [h * .4, -h], [-h, -h * .8], [-h, h * .8], [h * .4, h], [h, h * .4]]);
    else if (shape === 'arrow') poly([[h * 1.3, 0], [0, -h], [-h * 1.2, -h * .7], [-h * 1.2, h * .7], [0, h]]);
    else if (shape === 'casemate') poly([[h, -h * .5], [h, h * .5], [-h, h], [-h, -h]]);
    else poly([[h, -h * .8], [h, h * .8], [-h, h * .8], [-h, -h * .8]]);
    ctx.save(); ctx.clip(); drawCamoFill(ctx, ts * r * 2.6, ts * r * 2.6, camoId, col); ctx.restore();
    ctx.strokeStyle = '#0d100c'; ctx.lineWidth = Math.max(1, r * .06); ctx.stroke();
    if (shape === 'rack') for (let k = -2; k <= 2; k++) box(-h * r, k * r * .17 - r * .05, ts * r, r * .1, '#161812');
    else { ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.arc(-h * r * .35, -h * r * .3, r * .14, 0, TAU); ctx.fill(); }
    if (extra === 'star') { box(-r * .05, r * .05, r * .2, r * .2, '#eee'); }
    if (extra === 'bins') box(-h * r * 1.4, -h * r * .7, h * r * .45, ts * r * .7, '#454d3c');
    if (extra === 'antenna') { ctx.strokeStyle = '#111'; ctx.beginPath(); ctx.moveTo(-h * r, h * r * .5); ctx.lineTo(-r * 1.2, r * .8); ctx.stroke(); }
    if (extra === 'cage') { ctx.strokeStyle = '#bbb8'; ctx.strokeRect(-h * r, -h * r, ts * r, ts * r); }
    dot(h * r * .85, 0, r * .17, '#20241b'); // Blende
    if (g !== 'fast' && tubes < 3) for (let k = 0; k < tubes; k++) { const y = (k - (tubes - 1) / 2) * r * .2; box(bl * r * .55, y - thick * r * .7, r * .3, thick * r * 1.4, col); box(bl * r + r * .02, y - thick * r * .6, r * .1, thick * r * 1.2, acc); }
    ctx.strokeStyle = '#ffffff44'; ctx.lineWidth = r * .04; ctx.beginPath(); ctx.arc(-h * r * .15, 0, h * r * .6, 2.2, 4.1); ctx.stroke();
    for (const y of [-h * r * .62, h * r * .62]) { dot(h * r * .2, y, r * .07, '#15170f'); box(h * r * .2, y - r * .03, r * .2, r * .06, '#15170f'); }
    if (!noCrew) driver(ctx, r, -h * r * .2);
    noCrew = false;
    if (tune.flag) { const wave = Math.sin(performance.now() / 150) * r * .08; ctx.strokeStyle = '#ddd'; ctx.lineWidth = r * .05; ctx.beginPath(); ctx.moveTo(-h * r * .7, h * r * .5); ctx.lineTo(-r * 1.3, r * .7); ctx.stroke(); ctx.fillStyle = '#ffae1a'; ctx.beginPath(); ctx.moveTo(-r * 1.3, r * .7); ctx.lineTo(-r * 1.75, r * .65 + wave); ctx.lineTo(-r * 1.4, r * 1.05); ctx.fill(); }
    ctx.restore();
  }

  // --- 20 SPEZIALFÄHIGKEITEN: [Name, Abklingzeit, Wirkung] ---
  const shot = (a, dmg, o = {}) => { const p = G.player, v = o.v || 800; G.bullets.push({ x: p.x + Math.cos(a) * (p.r + 8), y: p.y + Math.sin(a) * (p.r + 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg, fromPlayer: true, r: o.r || 6, col: o.col || '#7ee8ff', life: 1.6, pierce: o.pierce || 0, hit: [], blastR: o.blast || 0 }); };
  const fan = (n, step, dmg, o) => { for (let k = 0; k < n; k++) shot(G.player.tur + (k - (n - 1) / 2) * step, dmg, o); };
  const buff = o => { G.buff = o; };
  const heal = f => { const p = G.player; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * f); };
  const stun = (t, range = 420) => { for (const e of G.enemies) if (Math.hypot(e.x - G.player.x, e.y - G.player.y) < range) e.stun = t; G.rings.push({ x: G.player.x, y: G.player.y, r: 0, maxR: range, life: 0.5, maxLife: 0.5, col: '#7ee8ff' }); };
  const strike = (n, spread, dmg) => { const p = G.player, t = G.lock || { x: p.x + Math.cos(p.tur) * 320, y: p.y + Math.sin(p.tur) * 320 }; for (let k = 0; k < n; k++) areaBlast(t.x + (Math.random() - .5) * spread, t.y + (Math.random() - .5) * spread, 90, dmg, '#ff9d1c', false); G.shake = 14; sfx('boom'); };
  const smoke = t => { G.smoke = { x: G.player.x, y: G.player.y, t }; };
  const SPECIALS = {
    scout_1: ['Turbo', 9, () => buff({ t: 3, spd: 1.9 })], scout_2: ['Nebelwerfer', 14, () => smoke(5)],
    scout_3: ['Aufklärungsblitz', 14, () => stun(2.5)], scout_4: ['Schnellfeuer', 14, () => buff({ t: 4, rof: 2.2 })], scout_5: ['Rundumschlag', 12, () => fan(12, TAU / 12, 30)],
    med_1: ['Sturmangriff', 14, () => buff({ t: 4, spd: 1.5, rof: 1.5 })], med_2: ['Feldreparatur', 18, () => heal(.35)], med_3: ['Panzerbrecher', 10, () => shot(G.player.tur, 160, { pierce: 6, r: 9, v: 1200, col: '#fff' })],
    med_4: ['Doppelsalve', 11, () => { fan(5, .1, 35); fan(4, .14, 35, { v: 600 }); }], med_5: ['Sprenggranate', 11, () => shot(G.player.tur, 120, { blast: 150, r: 10, col: '#ff9d1c' })],
    hvy_1: ['Stahlfront', 18, () => { G.shield = 4; }], hvy_2: ['Schockgranate', 15, () => { stun(2, 300); shot(G.player.tur, 130, { blast: 100, r: 10 }); }], hvy_3: ['Uranpfeil', 11, () => shot(G.player.tur, 260, { pierce: 4, v: 1500, col: '#baff6a' })],
    hvy_4: ['Verbundpanzerung', 20, () => { G.shield = 3; heal(.2); }], hvy_5: ['Trophy-Abwehr', 16, () => { G.shield = 5; G.bullets = G.bullets.filter(b => b.fromPlayer); }],
    spc_1: ['Hinterhalt', 16, () => { smoke(3); buff({ t: 3, rof: 1.8 }); }], spc_2: ['Artillerieschlag', 14, () => strike(3, 110, 90)], spc_3: ['Feuerwalze', 18, () => strike(7, 320, 80)],
    spc_4: ['Raketenregen', 14, () => fan(16, .06, 40, { blast: 60, v: 650, col: '#ff6a3d' })], spc_5: ['Automatiksystem', 16, () => { for (const e of G.enemies) shot(Math.atan2(e.y - G.player.y, e.x - G.player.x), 90, { v: 1100 }); }]
  };
  function useSpecial() {
    if (!G || G.over || G.paused || G.perkChoices || load > 0 || G.cool > 0) return;
    const sp = SPECIALS[save.tank] || SPECIALS.scout_1;
    sp[2](); G.cool = sp[1] * (1 - .04 * lv('special')); sfx('perk');
  }
  const specBtn = document.createElement('button');
  specBtn.className = 'icon-btn';
  specBtn.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:5;display:none;font-size:16px;padding:12px 18px';
  if (TOUCH) { specBtn.style.left = 'auto'; specBtn.style.transform = 'none'; specBtn.style.right = '12px'; specBtn.style.bottom = 'calc(190px + env(safe-area-inset-bottom,0px))'; }
  specBtn.onclick = () => { useSpecial(); specBtn.blur(); };
  document.body.appendChild(specBtn);
  window.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'e') useSpecial(); if ((k === 'escape' || k === 'p') && G && load <= 0 && !document.getElementById('dev')) pauseBtn.click(); });

  // --- SCHLAUE BOTS ---
  function sees(a, b) {
    for (let k = 1; k < 12; k++) if (pointInWalls(a.x + (b.x - a.x) * k / 12, a.y + (b.y - a.y) * k / 12, 4)) return false;
    return true;
  }
  function steer(e, want) {
    for (const o of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
      const a = want + o, x = e.x + Math.cos(a) * 60, y = e.y + Math.sin(a) * 60;
      if (x > 30 && y > 30 && x < WORLD_W - 30 && y < WORLD_H - 30 && !pointInWalls(x, y, e.r)) return a;
    }
    return want;
  }

