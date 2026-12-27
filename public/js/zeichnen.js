'use strict';
  // --- ZEICHNEN (TOP-DOWN & EGO-PERSPEKTIVE) ---
  function draw() {
    if (G && save.shake === false) G.shake = 0;
    specBtn.style.display = G && !G.over && !G.paused && !G.perkChoices && load <= 0 && G.mode !== 'online' ? 'block' : 'none';
    if (G) { const sp = SPECIALS[save.tank] || SPECIALS.scout_1, t = G.cool > 0 ? `${sp[0]} (${Math.ceil(G.cool)} s)` : `${sp[0]}${TOUCH ? '' : ' [E]'}`; if (specBtn.textContent !== t) specBtn.textContent = t; }
    box(0, 0, viewW, viewH, '#0d100c');
    if (!G) {
      X.strokeStyle = '#ffae1a12';
      for (let x = 0; x < viewW; x += 64) { X.beginPath(); X.moveTo(x, 0); X.lineTo(x, viewH); X.stroke(); }
      for (let y = 0; y < viewH; y += 64) { X.beginPath(); X.moveTo(0, y); X.lineTo(viewW, y); X.stroke(); }
      return;
    }
    drawTopDown();
    weather();
    drawDamage();
    drawRadar();
    drawHUD();
    if (TOUCH) drawSticks();
  }

  function buildGround(map = curMap()) {
    const c = document.createElement('canvas'); c.width = WORLD_W; c.height = WORLD_H;
    const g = c.getContext('2d'), R = Math.random;
    const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const [, base, patch, road, , deco, kind] = map;
    rect(0, 0, WORLD_W, WORLD_H, base);
    for (let i = 0; i < 110; i++) dot(R() * WORLD_W, R() * WORLD_H, 20 + R() * 100, patch + '66');
    for (let i = 0; i < 6000; i++) rect(R() * WORLD_W, R() * WORLD_H, 3, 2, R() < 0.5 ? '#ffffff12' : '#00000035');
    const pool = { gras: '#2d6c8a', busch: '#1f5a55', tanne: '#bfe3f2', glut: '#ff5a1f', container: '#1f5f7a', kaktus: '#3a8a86' }[kind];
    if (pool) for (const [fx, fy] of [[.09, .5], [.91, .5], [.3, .88], [.7, .12]]) for (const [k, col] of [[1.18, '#0005'], [1, pool], [.6, '#ffffff18']]) { g.fillStyle = col; g.beginPath(); g.ellipse(fx * WORLD_W, fy * WORLD_H, 100 * k, 62 * k, fx * 3, 0, TAU); g.fill(); }
    g.lineCap = 'round';
    for (const [w, col] of [[140, '#0003'], [118, road], [70, '#ffffff0c']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-80, WORLD_H * .5); g.bezierCurveTo(WORLD_W * .3, WORLD_H * .2, WORLD_W * .7, WORLD_H * .8, WORLD_W + 80, WORLD_H * .5); g.moveTo(WORLD_W * .5, -80); g.bezierCurveTo(WORLD_W * .35, WORLD_H * .35, WORLD_W * .65, WORLD_H * .65, WORLD_W * .5, WORLD_H + 80); g.stroke(); }
    for (const [w, col] of [[90, '#0004'], [40, '#0006']]) { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(0, 0, WORLD_W, WORLD_H); }
    for (let i = 0; i < 170; i++) {
      const x = R() * WORLD_W, y = R() * WORLD_H, r = 8 + R() * 14;
      g.lineWidth = 4; g.strokeStyle = deco;
      if (kind === 'gras' || kind === 'busch') { for (let k = 0; k < (kind === 'busch' ? 7 : 3); k++) dot(x + R() * 24 - 12, y + R() * 24 - 12, r * (kind === 'busch' ? 0.8 : 0.3), deco + 'aa'); if (i % 4 === 0) dot(x, y, 3, '#e9d96a'); }
      else if (kind === 'kaktus') { if (i % 3) dot(x, y, r / 3, '#c2a46a'); else { rect(x - 4, y - r, 8, r * 2, deco); rect(x - 12, y - 4, 24, 6, deco); } }
      else if (kind === 'tanne') { for (const [k, col] of [[1.4, '#0004'], [1.2, deco], [0.75, '#2e6549'], [0.3, '#eef6fa']]) dot(x, y, r * k, col); }
      else if (kind === 'haus') { rect(x, y, r * 2, r * 1.4, '#14161888'); for (let k = 3; k < r * 2 - 4; k += 8) rect(x + k, y + 4, 4, 5, i % 2 ? deco : '#556'); }
      else if (kind === 'glut') { g.strokeStyle = '#ff5a1f99'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * 2, y + r); g.lineTo(x + r * 3, y - r); g.stroke(); dot(x, y, 4, deco); }
      else if (kind === 'container') { if (i % 3 === 0) { rect(x, y, 56, 26, ['#8a3b2e', '#2e5f8a', '#7a7a2e'][i % 9 / 3]); for (let k = 6; k < 56; k += 9) rect(x + k, y, 2, 26, '#0005'); } else dot(x, y, 4, '#1a1d20'); }
      else if (kind === 'schutt') { g.save(); g.translate(x, y); g.rotate(R() * TAU); rect(-r, -r / 3, r * 2, r / 1.5, deco + 'bb'); g.restore(); }
      else if (kind === 'krater') { dot(x, y, r * 1.4, '#8b8d95'); dot(x + 3, y + 3, r, deco); }
      else { g.strokeStyle = deco + '77'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * 4, y); g.lineTo(x + r * 4, y + r * 2); g.stroke(); dot(x, y, 4, i % 2 ? deco : '#ff4fd8'); }
    }
    return c;
  }

  let vig, vigKey;
  function drawDamage() {
    if (opt('fx')) {
      const key = viewW + 'x' + viewH;
      if (vigKey !== key) {
        vigKey = key;
        vig = X.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.4, viewW / 2, viewH / 2, Math.hypot(viewW, viewH) / 2);
        vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.45)');
      }
      X.fillStyle = vig; X.fillRect(0, 0, viewW, viewH);
    }
    if (!(G.hurt > 0)) return;
    const a = G.hurt / 0.6;
    const v = X.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.3, viewW / 2, viewH / 2, Math.hypot(viewW, viewH) / 2);
    v.addColorStop(0, 'rgba(220,30,20,0)'); v.addColorStop(1, `rgba(220,30,20,${0.6 * a})`);
    X.fillStyle = v; X.fillRect(0, 0, viewW, viewH);
    if (G.hurtDir != null) {
      X.save(); X.strokeStyle = `rgba(255,70,50,${a})`; X.lineWidth = 9;
      X.beginPath(); X.arc(viewW / 2, viewH / 2, 80, G.hurtDir - 0.4, G.hurtDir + 0.4); X.stroke(); X.restore();
    }
  }

  function drawFoe(e) {
    const r = e.r, oval = (x, y, a, b, c) => { X.fillStyle = c; X.beginPath(); X.ellipse(x, y, a, b, 0, 0, TAU); X.fill(); };
    X.save(); X.rotate(e.look === 'turret' || e.look === 'soldier' ? e.tur : e.ang);
    if (e.look === 'soldier') { oval(-2, 0, r * .6, r, '#56683a'); box(0, r * .25, r * 1.7, 4, '#222'); oval(1, 0, r * .55, r * .55, e.col); }
    else if (e.look === 'buggy') { for (const x of [-r, r * .45]) for (const y of [-r, r * .55]) box(x, y, r * .6, r * .45, '#111'); box(-r, -r * .6, r * 2, r * 1.2, e.col); box(-r * .3, -r * .45, r * .7, r * .9, '#223'); }
    else if (e.look === 'turret') { oval(0, 0, r * 1.3, r * 1.3, '#8a8466'); oval(0, 0, r, r, '#4a4f45'); box(0, -7, r * 2, 5, '#1b1d18'); box(0, 2, r * 2, 5, '#1b1d18'); oval(0, 0, r * .55, r * .55, e.col); }
    else if (e.look === 'heli') { box(-r * 2, -3, r * 2, 6, e.col); box(-r * 2.1, -r * .5, 5, r, '#222'); oval(0, 0, r, r * .55, e.col); oval(r * .45, 0, r * .4, r * .32, '#9fe8ff'); X.rotate(performance.now() / 40); for (let i = 0; i < 2; i++) { box(-r * 1.7, -2, r * 3.4, 4, '#ddda'); X.rotate(Math.PI / 2); } }
    else { const s = Math.sin(performance.now() / 110) * r * .25; for (const y of [-r, r * .55]) box(-r * .5 + (y < 0 ? s : -s), y, r, r * .45, '#333'); box(-r * .6, -r * .65, r * 1.2, r * 1.3, e.col); box(0, -r, r * 1.3, 5, '#1b1d18'); box(0, r - 5, r * 1.3, 5, '#1b1d18'); oval(r * .15, 0, r * .3, r * .3, '#ffdd55'); }
    X.restore();
  }
  function drawTopDown() {
    const sx = (Math.random() - 0.5) * (opt('shake') ? G.shake : 0), sy = (Math.random() - 0.5) * (opt('shake') ? G.shake : 0);
    X.save(); X.translate(viewW / 2, viewH / 2); X.scale(zoom(), zoom()); X.translate(sx - G.camX, sy - G.camY);
    if (G.mode === 'online' && G.player.safe) G.shield = 1; else if (G.mode === 'online') G.shield = 0;
    if (!G.ground) G.ground = buildGround();
    X.drawImage(G.ground, 0, 0);
    X.strokeStyle = '#ffae1a55'; X.lineWidth = 4; X.strokeRect(0, 0, WORLD_W, WORLD_H);
    for (const d of G.decals || []) { X.fillStyle = '#0007'; X.beginPath(); X.arc(d.x, d.y, d.r, 0, TAU); X.fill(); if (d.wreck) { box(d.x - d.r * .5, d.y - d.r * .35, d.r, d.r * .7, '#2b2a27'); box(d.x, d.y - 3, d.r * .9, 6, '#1a1916'); } }

    for (const t of G.tracks || []) {
      X.save(); X.translate(t.x, t.y); X.rotate(t.a); X.fillStyle = `rgba(0,0,0,${t.life * 0.07})`;
      X.fillRect(-5, -t.r * 0.75, 9, t.r * 0.26); X.fillRect(-5, t.r * 0.49, 9, t.r * 0.26); X.restore();
    }
    if (G.flags) drawFlags();
    for (const w of G.walls) {
      box(w.x + 14, w.y + 18, w.w, w.h, '#0006');
      // Höhe: Dach wird vom Bildmittelpunkt weg verschoben
      const lx = (w.x + w.w / 2 - G.camX) * .07, ly = (w.y + w.h / 2 - G.camY) * .07 - 10;
      const c = [[w.x, w.y], [w.x + w.w, w.y], [w.x + w.w, w.y + w.h], [w.x, w.y + w.h]];
      box(w.x, w.y, w.w, w.h, (MAPS[G.map] || curMap())[4]);
      c.forEach(([ax, ay], i) => { const [bx, by] = c[(i + 1) % 4]; X.beginPath(); X.moveTo(ax, ay); X.lineTo(bx, by); X.lineTo(bx + lx, by + ly); X.lineTo(ax + lx, ay + ly); X.closePath(); X.fillStyle = (MAPS[G.map] || curMap())[4]; X.fill(); X.fillStyle = i % 2 ? '#0006' : '#0003'; X.fill(); });
      X.save(); X.translate(lx, ly);
      box(w.x, w.y, w.w, w.h, (MAPS[G.map] || curMap())[4]);
      box(w.x + 5, w.y + 5, w.w - 10, w.h - 10, '#0004');
      const flat = w.w > w.h;
      for (let k = 26; k < (flat ? w.w : w.h); k += 26) box(flat ? w.x + k : w.x + 5, flat ? w.y + 5 : w.y + k, flat ? 2 : w.w - 10, flat ? w.h - 10 : 2, '#0005');
      for (const [dx, dy] of [[8, 8], [w.w - 12, 8], [8, w.h - 12], [w.w - 12, w.h - 12]]) box(w.x + dx, w.y + dy, 4, 4, '#aab39c');
      X.strokeStyle = '#ffffff44'; X.lineWidth = 2; X.strokeRect(w.x, w.y, w.w, w.h); X.restore();
    }
    for (const b of G.barrels) {
      X.save(); X.translate(b.x, b.y);
      X.fillStyle = b.fuse > 0 && Math.sin(performance.now() * 0.06) > 0 ? '#fff' : '#d63029';
      X.beginPath(); X.arc(0, 0, b.r, 0, TAU); X.fill();
      X.fillStyle = '#ffae1a'; X.beginPath(); X.arc(0, 0, b.r * 0.35, 0, TAU); X.fill();
      X.strokeStyle = '#5a100d'; X.lineWidth = 3; for (const k of [1, 0.68]) { X.beginPath(); X.arc(0, 0, b.r * k, 0, TAU); X.stroke(); }
      X.restore();
    }
    for (const rg of G.rings) { X.save(); X.strokeStyle = rg.col; X.globalAlpha = Math.max(0, rg.life / rg.maxLife); X.lineWidth = 5; X.beginPath(); X.arc(rg.x, rg.y, rg.r, 0, TAU); X.stroke(); X.restore(); }
    for (const e of G.enemies) {
      if (e.drone) { drawDrone(e.x, e.y, '#ff4fb0', e === G.lock); continue; }
      X.save(); X.translate(e.x, e.y); X.fillStyle = '#0006'; X.beginPath(); X.ellipse(e.look === 'heli' ? 30 : 8, e.look === 'heli' ? 40 : 11, e.r, e.r * .8, 0, 0, TAU); X.fill(); if (e.tankId) art(X, e.r, CAMOS[e.camo].col, e.tankId, e.ang, e.tur, e.camo); else if (e.look) drawFoe(e); else (noCrew = true), art(X, e.r, e.col, e.isBoss ? 'hvy_1' : ({ scout: 'scout_1', flanker: 'scout_4', bomber: 'spc_2', sniper: 'spc_1', shield: 'hvy_3', volley: 'spc_4', mine: 'med_2', hunter: 'med_5', colossus: 'hvy_2', kamikaze: 'scout_2' }[e.type] || 'med_1'), e.ang, e.tur, 'standard');
      { const bw = Math.max(34, e.r * 2), y = -e.r - 14; box(-bw / 2 - 1, y - 1, bw + 2, 9, '#000c'); box(-bw / 2, y, bw * Math.max(0, e.hp / e.maxHp), 7, e.isBoss ? '#ffae1a' : '#e8453c'); X.fillStyle = '#fff'; X.font = 'bold 12px sans-serif'; X.textAlign = 'center'; X.fillText(e.name || Math.ceil(e.hp), 0, y - 4);
        if (e.safe) { X.strokeStyle = '#7ee8ff'; X.lineWidth = 3; X.beginPath(); X.arc(0, 0, e.r * 1.6, 0, TAU); X.stroke(); } X.textAlign = 'left'; }
      if (e.flash > 0) { X.fillStyle = '#ffffffaa'; X.beginPath(); X.arc(0, 0, e.r, 0, TAU); X.fill(); }
      if (e === G.lock) { X.strokeStyle = '#ffe27a'; X.lineWidth = 3; X.setLineDash([9, 7]); X.beginPath(); X.arc(0, 0, e.r + 11, 0, TAU); X.stroke(); X.setLineDash([]); }
      X.restore();
    }
    X.save(); X.translate(G.player.x, G.player.y); art(X, G.player.r, CAMOS[camoOf(save.tank)].col, save.tank, G.player.ang, G.player.tur, camoOf(save.tank), tuneOf(save.tank)); X.restore();
    for (const b of G.bushes || []) {
      X.save(); X.translate(b.x, b.y); X.globalAlpha = Math.hypot(G.player.x - b.x, G.player.y - b.y) < b.r ? .55 : .93;
      for (let k = 0; k < 8; k++) { X.fillStyle = ['#2f6b2a', '#3f8435', '#265a24'][k % 3]; X.beginPath(); X.arc(Math.cos(k * .9) * b.r * .55, Math.sin(k * .9) * b.r * .55, b.r * .48, 0, TAU); X.fill(); }
      X.fillStyle = '#4c9a3e'; X.beginPath(); X.arc(0, 0, b.r * .5, 0, TAU); X.fill(); X.restore();
    }
    drawItems();
    if (G.shield > 0) { X.strokeStyle = '#7ee8ff'; X.lineWidth = 4; X.beginPath(); X.arc(G.player.x, G.player.y, G.player.r * 2, 0, TAU); X.stroke(); }
    if (G.smoke?.t > 0) for (let k = 0; k < 9; k++) { X.fillStyle = '#b9bdb566'; X.beginPath(); X.arc(G.smoke.x + Math.cos(k * 2.4) * k * 13, G.smoke.y + Math.sin(k * 2.4) * k * 13, 65, 0, TAU); X.fill(); }
    for (const bl of G.bullets) {
      const col = (bl.fromPlayer && save.shot) || bl.col || '#ffae1a';
      X.strokeStyle = col; X.lineCap = 'round'; X.lineWidth = bl.r; X.globalAlpha = 0.5;
      X.beginPath(); X.moveTo(bl.x - bl.vx * 0.035, bl.y - bl.vy * 0.035); X.lineTo(bl.x, bl.y); X.stroke(); X.globalAlpha = 1;
      
      X.fillStyle = col; X.beginPath(); X.arc(bl.x, bl.y, bl.r, 0, TAU); X.fill(); X.shadowBlur = 0;
    }
    if (opt('fx')) {
      X.save(); X.globalCompositeOperation = 'lighter';
      for (const rg of G.rings) { X.globalAlpha = Math.max(0, rg.life / rg.maxLife) * 0.35; X.fillStyle = rg.col; X.beginPath(); X.arc(rg.x, rg.y, rg.r, 0, TAU); X.fill(); }
      X.restore();
    }
    for (const pt of G.particles) { X.save(); X.globalAlpha = Math.max(0, pt.life / pt.maxLife); X.fillStyle = pt.col; X.beginPath(); X.arc(pt.x, pt.y, pt.r, 0, TAU); X.fill(); X.restore(); }
    X.save(); X.textAlign = 'center'; X.lineWidth = 4; X.strokeStyle = '#000c';
    for (const n of opt('nums') ? G.nums || [] : []) {
      X.globalAlpha = Math.min(1, n.life * 2.5); X.font = `bold ${n.me ? 24 : Math.min(28, 15 + n.v / 6)}px sans-serif`;
      const y = n.y - (0.8 - n.life) * 45, t = (n.me ? '-' : '') + n.v;
      X.strokeText(t, n.x, y); X.fillStyle = n.me ? '#ff4a3d' : '#ffe27a'; X.fillText(t, n.x, y);
    }
    X.restore();
    X.restore();
  }

  function drawRadar() {
    const rw = TOUCH ? 96 : 136, rh = TOUCH ? 64 : 90, rx = viewW - rw - 16, ry = TOUCH ? 72 : viewH - rh - 16;
    box(rx, ry, rw, rh, '#0b0e0acc');
    X.strokeStyle = '#ffae1a66'; X.strokeRect(rx, ry, rw, rh);
    for (const w of G.walls) box(rx + w.x / WORLD_W * rw, ry + w.y / WORLD_H * rh, w.w / WORLD_W * rw, w.h / WORLD_H * rh, '#8a8a7a');
    for (const b of G.barrels) { X.fillStyle = '#e8453c88'; X.fillRect(rx + (b.x / WORLD_W) * rw - 1, ry + (b.y / WORLD_H) * rh - 1, 2, 2); }
    for (const e of G.enemies) { X.fillStyle = e.isBoss ? '#ffae1a' : '#ff5e57'; X.beginPath(); X.arc(rx + (e.x / WORLD_W) * rw, ry + (e.y / WORLD_H) * rh, e.isBoss ? 4 : 2.5, 0, TAU); X.fill(); }
    X.fillStyle = '#5cd65c'; X.beginPath(); X.arc(rx + (G.player.x / WORLD_W) * rw, ry + (G.player.y / WORLD_H) * rh, 3.5, 0, TAU); X.fill();
  }

  function drawHUD() {
    drawXp(viewW, viewH);
    const tr = t(), p = G.player, hpW = Math.min(220, viewW * 0.42);
    const part = Math.max(0, p.hp / p.maxHp);
    box(14, 12, hpW + 4, 28, '#000c');
    box(16, 14, hpW * part, 24, part > 0.6 ? '#3fae4a' : part > 0.3 ? '#d98a00' : '#d63a30');
    for (let k = 1; k < 10; k++) box(16 + hpW * k / 10, 14, 1, 24, '#0006');
    X.strokeStyle = '#e4e6d688'; X.lineWidth = 1; X.strokeRect(14, 12, hpW + 4, 28);
    X.fillStyle = '#fff'; X.font = "700 18px 'Barlow Condensed', system-ui";
    X.fillText(`HP ${Math.ceil(p.hp)} / ${p.maxHp}`, 24, 32);
    X.fillStyle = '#ffae1a'; X.font = "700 17px 'Barlow Condensed', system-ui";
    const rightInfo = G.mode === 'rush' ? `${tr.hudTime}: ${Math.ceil(G.timeLeft)}s` : `${tr.hudWave} ${G.wave}`;
    X.fillText(`${rightInfo} · Gegner übrig: ${G.enemies.length + (G.mode === 'survival' ? G.toSpawn || 0 : 0)}`, 16, 58);
    X.fillStyle = '#e4e6d6';
    X.fillText(`${tr.hudScore}: ${G.score}`, 16, 80);
    drawMoney();
    if (G.chain >= 2 && G.chainTimer > 0) { X.textAlign = 'center'; X.font = "32px 'Black Ops One', Impact"; X.fillStyle = '#ffae1a'; X.fillText(`${tr.hudChain} x${G.chain}!`, viewW / 2, 74); X.textAlign = 'left'; }
    if (G.bossBanner > 0) { X.textAlign = 'center'; X.font = "38px 'Black Ops One', Impact"; X.fillStyle = '#e8453c'; X.fillText(tr.bossIncoming, viewW / 2, viewH * 0.22); if (G.bossName) X.fillText(G.bossName, viewW / 2, viewH * 0.22 + 44); X.textAlign = 'left'; }
  }

  // --- LADEBILDSCHIRM ---
  function loading() {
    const tr = t(), v = Math.min(1, Math.max(0, 1 - load / LT));
    box(0, 0, viewW, viewH, '#0d100c');
    if (logoImg.complete && logoImg.naturalWidth) { const w = Math.min(420, viewW * 0.85); X.drawImage(logoImg, (viewW - w) / 2, viewH * 0.12, w, w * 110 / 420); }
    X.save(); X.translate(viewW / 2, viewH * 0.45);
    X.strokeStyle = '#ffae1a44';
    for (const r of [90, 130]) { X.beginPath(); X.arc(0, 0, r, 0, TAU); X.stroke(); }
    art(X, 54, CAMOS[camoOf(save.tank)].col, save.tank, -0.4, -0.4 + Math.sin(v * 5) * 0.35, camoOf(save.tank));
    X.restore();
    X.textAlign = 'left'; X.fillStyle = '#e4e6d6'; X.font = "32px 'Black Ops One', Impact";
    X.fillText(G ? tr.modes[G.mode][0] : tr.title, 20, 48);
    if (G) { X.font = "20px system-ui"; X.fillText(`${tankName(save.tank)} · ${diff()[0]}`, 20, 78); }
    X.font = "18px 'Barlow Condensed', system-ui"; X.fillStyle = '#ffae1a';
    X.fillText(tr.tips[tip % tr.tips.length], 20, viewH - 62);
    box(20, viewH - 40, viewW - 40, 6, '#fff2'); box(20, viewH - 40, (viewW - 40) * v, 6, '#ffae1a');
    X.textAlign = 'right'; X.fillStyle = '#e4e6d6'; X.fillText(`${tr.loading} ${(v * 100) | 0} %`, viewW - 20, viewH - 14);
  }


