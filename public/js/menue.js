'use strict';
  // --- MENÜS ---
  function hideMenu() { M.style.display = 'none'; M.innerHTML = ''; }

  const TANK_NAMES = {
    recon: ['Wiesel 1', 'Fennek', 'Luchs A2', 'CV90', 'AMX-10 RC'],
    medium: ['T-34/85', 'M4 Sherman', 'Panther', 'Centurion', 'Leopard 1A5'],
    heavy: ['Tiger I', 'IS-2', 'M1A2 Abrams', 'Challenger 2', 'Leopard 2A7'],
    special: ['StuG III', 'M109 Paladin', 'PzH 2000', 'BM-21 Grad', 'T-14 Armata']
  };
  const tankName = id => { const d = TANKS[id] || TANKS.scout_1; return TANK_NAMES[d.cat][NAME_INDEX[TANK_DEFS.includes(d) ? d.id : 'scout_1']]; };

  // Werte: Boden, Fläche, Straße, Mauer, Deko, Deko-Art, Mauern [x, y, b, h] (ein Viertel, wird gespiegelt)
  const MAPS = [
    ['Grünland', '#1f2a1b', '#2c3a20', '#4a4030', '#4a5244', '#6f9a45', 'gras', [[.18,.2,150,48],[.47,.18,52,120]]],
    ['Wüste', '#7a6438', '#8f7745', '#66522e', '#a58a55', '#4f7a3a', 'kaktus', [[.22,.25,70,70],[.38,.12,120,40]]],
    ['Stadt', '#2b2d31', '#35383d', '#1d1f22', '#6b5a52', '#e8c25a', 'haus', [[.14,.16,190,120],[.33,.16,120,120],[.14,.36,190,60]]],
    ['Schnee', '#9fb1bb', '#c3d2da', '#7d8c95', '#5d6e78', '#1f4a36', 'tanne', [[.2,.22,130,50],[.42,.34,50,90]]],
    ['Dschungel', '#10231a', '#183222', '#3a2f1c', '#40382a', '#2f8a4a', 'busch', [[.16,.18,100,100],[.34,.34,100,50],[.45,.14,50,100]]],
    ['Vulkan', '#1c1412', '#2a1b16', '#e2541b', '#4b3a36', '#ff9a2a', 'glut', [[.25,.2,90,90],[.4,.38,80,40]]],
    ['Hafen', '#31434c', '#27617a', '#4c5359', '#a4532f', '#2f7f8f', 'container', [[.17,.2,160,60],[.17,.3,160,60],[.4,.18,60,160]]],
    ['Ruinen', '#3a352d', '#474035', '#2c2822', '#837a68', '#b3a98f', 'schutt', [[.18,.18,140,30],[.18,.18,30,140],[.38,.34,90,30]]],
    ['Mond', '#4a4b50', '#5c5d63', '#3a3b40', '#7c7e86', '#2c2d31', 'krater', [[.28,.28,80,80]]],
    ['Neon-Basis', '#0c0f1f', '#141a33', '#1b2450', '#263168', '#3df2e0', 'neon', [[.2,.2,200,30],[.2,.2,30,160],[.4,.38,100,30]]]
  ];
  const curMap = () => MAPS[save.map] || MAPS[0];

  function mapWalls(m) {
    const out = [];
    for (const [fx, fy, w, h] of m[7]) {
      const x = fx * WORLD_W, y = fy * WORLD_H;
      for (const X2 of [x, WORLD_W - x - w]) for (const Y2 of [y, WORLD_H - y - h]) out.push({ x: X2, y: Y2, w, h });
    }
    return out;
  }

  const DE = () => save.lang === 'de';
  const GOLD_PACKS = [[10, '0,99 €'], [55, '4,99 €'], [120, '9,99 €']];
  const BOOSTS = { armor: ['Panzerung +10 %', 'Armor +10%', 15], power: ['Feuerkraft +10 %', 'Firepower +10%', 18], income: ['Schrott +25 %', 'Scrap +25%', 20] };

  const today=()=>{const n=new Date();return Math.floor((n.getTime()-n.getTimezoneOffset()*6e4)/864e5);};
  const pics = {};
  function picture(key, emoji, tank, hue) {
    if (pics[key]) return pics[key];
    const c = document.createElement('canvas'); c.width = 320; c.height = 150; const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 320, 150); bg.addColorStop(0, `hsl(${hue},55%,30%)`); bg.addColorStop(1, '#10140f'); g.fillStyle = bg; g.fillRect(0, 0, 320, 150);
    g.fillStyle = '#ffffff0d'; for (let x = -150; x < 320; x += 36) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x + 150, 0); g.lineTo(x + 166, 0); g.lineTo(x + 16, 150); g.fill(); }
    if (tank) { g.save(); g.translate(115, 80); art(g, 36, '#7d9654', tank, -0.35, -0.35); g.restore(); }
    g.font = '64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, tank ? 248 : 160, 76);
    return pics[key] = c.toDataURL();
  }
  const img = src => `<img src="${src}" alt="" style="width:100%;border-radius:8px;display:block">`;
  const card=(title,text,attr,label,off,pic='')=>`<div style="border:1px solid #fff2;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;background:linear-gradient(160deg,#232c1f,#10140f);box-shadow:0 8px 20px #0007">${pic}<strong>${title}</strong><small>${text}</small><button class="btn primary" ${attr} style="margin-top:auto;font-size:15px${off?';opacity:.45':''}" ${off?'disabled':''}>${label}</button></div>`;
  function shopHtml() {
    const grid=h=>`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin:8px 0 14px">${h}</div>`;
    const got=(save.gift||0)>=today();
    const INFO={armor:'+10 % Leben je Stufe, für alle Panzer',power:'+10 % Schaden je Stufe, für alle Panzer',income:'+25 % Schrott je Abschuss und Stufe'};
    return `${statusMsg?`<div class="controls-hint">${statusMsg}</div>`:''}
      <strong>Tagesgeschenk</strong>${grid(card('150 Schrott','Einmal pro Tag. Jedes 7. Geschenk enthält 1 Sternkern.','data-gift="1"',got?'Morgen wieder':'Abholen',got,img(picture('gift','🎁',null,45))))}
      <strong>Dauerhafte Vorteile</strong>${grid(Object.entries(BOOSTS).map(([k,v])=>{const l=save.boosts[k]||0;return card(`${v[0]} (${l}/3)`,INFO[k]||'',`data-boost="${k}"`,l>=3?'Voll ausgebaut':`${ICONS.gem} ${v[2]}`,l>=3||save.gold<v[2],img(picture(k,{armor:'🛡️',power:'💥',income:'💰'}[k],{armor:'hvy_4',power:'spc_1',income:'scout_1'}[k],{armor:210,power:10,income:90}[k])));}).join(''))}
      <strong>Tauschen</strong>${grid(card('1000 Schrott','Für Upgrades und Panzer.','data-swap="1"',`${ICONS.gem} 5`,save.gold<5,img(picture('swap','🪙',null,190))))}`;
  }

  let shopAnim = 0;
  function animateShop() {
    cancelAnimationFrame(shopAnim);
    let prev = 0;
    (function step(ts = 0) {
      const list = M.querySelectorAll('canvas[data-anim]');
      if (!list.length || G) return;
      if (ts - prev > 50) { prev = ts; list.forEach(c => { const g = c.getContext('2d'); g.clearRect(0, 0, 320, 150); g.save(); g.translate(160, 76); art(g, 40, '#7d9654', save.tank, -0.35, -0.35, c.dataset.anim); g.restore(); }); }
      shopAnim = requestAnimationFrame(step);
    })();
  }
  function menuBackground(ts) {
    const s = ts / 1000;
    X.fillStyle = '#1a2317'; X.fillRect(0, 0, viewW, viewH);
    X.fillStyle = '#222d1d';
    for (let x = (s * 25) % 80 - 80; x < viewW; x += 80) for (let y = (s * 12) % 80 - 80; y < viewH; y += 80) X.fillRect(x, y, 40, 40);
    ['hvy_1', 'med_3', 'spc_5', 'scout_2', 'med_5'].forEach((id, i) => {
      const dir = i % 2 ? -1 : 1, span = viewW + 240, p = (s * (40 + i * 13) + i * 310) % span;
      const x = dir > 0 ? p - 120 : viewW + 120 - p, y = viewH * (0.1 + i * 0.2), a = dir > 0 ? 0 : Math.PI;
      X.save(); X.translate(x, y); art(X, 28, '#7d9654', id, a, a + Math.sin(s + i) * 0.5); X.restore();
      const f = (s * 1.3 + i * 0.37) % 1; X.fillStyle = `rgba(255,174,26,${1 - f})`; X.beginPath(); X.arc(x + dir * (60 + f * 160), y, 4, 0, TAU); X.fill();
    });
  }
  function bindShop() {
    const low = DE() ? 'Nicht genug Sternkerne' : 'Not enough star cores';
    const done = msg => { statusMsg = msg || ''; persist(); menu(); };
    M.querySelectorAll('[data-map]').forEach(el => el.onclick = () => { save.map = +el.dataset.map; done(); });
    M.querySelectorAll('[data-pack]').forEach(el => el.onclick = () => { done('Echtgeld-Kauf ist noch nicht verfügbar'); });
    M.querySelectorAll('[data-boost]').forEach(el => el.onclick = () => {
      const k = el.dataset.boost, l = save.boosts[k] || 0, cost = BOOSTS[k][2];
      if (l >= 3) return;
      if (save.gold < cost) return done(low);
      save.gold -= cost; save.boosts[k] = l + 1; sfx('perk'); done();
    });
    M.querySelectorAll('[data-scamo]').forEach(el => el.onclick = () => {
      const k = el.dataset.scamo;
      if (!save.unlockedCamos.includes(k)) { if (save.credits < CAMOS[k].cost) return done(DE() ? 'Nicht genug Schrott' : 'Not enough scrap'); save.credits -= CAMOS[k].cost; save.unlockedCamos.push(k); }
      save.camo = k; if (save.tune?.[save.tank]) delete save.tune[save.tank].camo; sfx('perk'); done();
    });
    animateShop();
    M.querySelectorAll('[data-gift]').forEach(el => el.onclick = () => { if ((save.gift || 0) >= today()) return; save.gift = today(); save.credits += 150; save.gifts = (save.gifts || 0) + 1; if (save.gifts % 7 === 0) save.gold += 1; sfx('perk'); done('Geschenk abgeholt'); });
    M.querySelectorAll('[data-swap]').forEach(el => el.onclick = () => {
      if (save.gold < 5) return done(low);
      save.gold -= 5; save.credits += 1000; sfx('perk'); done();
    });
  }

  const OPTS = { tank: ['Steuerung', 'Panzer (W/S Gas, A/D lenken)', 'Richtung (WASD)'], aim: ['Zielhilfe', 'An', 'Aus'], nums: ['Schadenszahlen', 'An', 'Aus'], shake: ['Bildwackeln', 'An', 'Aus'], fx: ['Grafikeffekte', 'Hoch', 'Niedrig'] };
  const opt = k => (save.opt || {})[k] !== false;
  const esc = v => String(v || '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const optsHtml = () => `<div class="setting-row"><span>Spielername</span><input id="nameInput" maxlength="16" value="${esc(save.name)}" class="icon-btn"></div>` +
    Object.entries(OPTS).map(([k, v]) => `<div class="setting-row"><span>${v[0]}</span><button class="icon-btn" data-opt="${k}">${v[opt(k) ? 1 : 2]}</button></div>`).join('');

  // Fahrphysik: Trägheit, Wannendrehung und Rückwärtsgang
  const turnTo = (a, b, max) => a + Math.max(-max, Math.min(max, Math.atan2(Math.sin(b - a), Math.cos(b - a))));
  const TURN = { recon: 2.6, medium: 2.0, heavy: 1.4, special: 1.7 };
  function drive(p, spec, mx, my, dt) {
    const max = p.spd * p.spdMult * 0.5 * (G.buff?.spd || 1), turn = TURN[spec.cat] * (G.turn || 1);
    let gas = 0;
    if (opt('tank') && !sticks.move) {
      gas = -my * (my > 0 ? 0.5 : 1);
      p.ang += mx * turn * dt * (gas < 0 ? -1 : 1);
    } else if (Math.hypot(mx, my) > 0.1) {
      const want = Math.atan2(my, mx);
      p.ang = turnTo(p.ang, want, turn * dt);
      gas = Math.min(1, Math.hypot(mx, my)) * Math.max(0, Math.cos(want - p.ang));
    }
    const target = gas * max, v = p.v || 0;
    const rate = max * (Math.abs(target) > Math.abs(v) && target * v >= 0 ? 0.9 : 2.2) * dt;
    p.v = v + Math.max(-rate, Math.min(rate, target - v));
    p.x += Math.cos(p.ang) * p.v * dt;
    p.y += Math.sin(p.ang) * p.v * dt;
  }

  // Kettenspuren und Abgasrauch
  function trails(dt) {
    if (!opt('fx')) { G.tracks = []; return; }
    G.tracks = (G.tracks || []).filter(t => (t.life -= dt) > 0);
    for (const o of [G.player, ...G.enemies]) {
      if (o.lx != null && Math.hypot(o.x - o.lx, o.y - o.ly) < 12) continue;
      G.tracks.push({ x: o.x, y: o.y, a: o.ang, r: o.r, life: 4 });
      if (o.lx != null && o === G.player) G.particles.push({ x: o.x - Math.cos(o.ang) * o.r, y: o.y - Math.sin(o.ang) * o.r, vx: (Math.random() - 0.5) * 30, vy: -20, r: 6, life: 0.7, maxLife: 0.7, col: '#9a968866' });
      o.lx = o.x; o.ly = o.y;
    }
  }

  const previews = [];
  function mapPreview(i) {
    if (previews[i]) return previews[i];
    const m = MAPS[i], c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * WORLD_H / WORLD_W);
    const g = c.getContext('2d'), k = c.width / WORLD_W;
    g.drawImage(buildGround(m), 0, 0, c.width, c.height);
    for (const w of mapWalls(m)) {
      g.fillStyle = '#0008'; g.fillRect(w.x * k + 2, w.y * k + 2, w.w * k, w.h * k);
      g.fillStyle = m[4]; g.fillRect(w.x * k, w.y * k, w.w * k, w.h * k);
    }
    return (previews[i] = c.toDataURL());
  }
  const mapsHtml = () => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin:12px 0">${MAPS.map((m, i) =>
    `<button class="camo-btn ${save.map === i ? 'active' : ''}" data-map="${i}" style="flex-direction:column;padding:8px;gap:6px;font-size:16px">
      <img src="${mapPreview(i)}" alt="${m[0]}" style="width:100%;border-radius:4px;display:block">${save.map === i ? '» ' : ''}${m[0]}</button>`).join('')}</div>`;

  const modeImgs = {};
  function modeImg(m) {
    if (modeImgs[m]) return modeImgs[m];
    const c = document.createElement('canvas'); c.width = 120; c.height = 80;
    const g = c.getContext('2d');
    const [bg, foes, barrels, boss] = { survival: ['#263a22', 3], chaos: ['#4a2418', 1, 7], bossrush: ['#2a1830', 0, 0, 1], rush: ['#1d3346', 2], skirmish: ['#4a4024', 2, 3] }[m] || ['#2b2f33', 2];
    g.fillStyle = bg; g.fillRect(0, 0, 120, 80);
    for (let k = 0; k < (barrels || 0); k++) { g.fillStyle = k % 2 ? '#ff9d1c' : '#d63029'; g.beginPath(); g.arc(45 + (k * 29) % 65, 12 + (k * 23) % 58, 6, 0, TAU); g.fill(); }
    const put = (x, y, r, col, id, a) => { g.save(); g.translate(x, y); art(g, r, col, id, a, a, 'standard'); g.restore(); };
    put(25, 54, 13, '#7d9654', 'med_1', -.4);
    for (let k = 0; k < foes; k++) put(92 - (k % 2) * 22, 16 + k * 24, 9, '#e8453c', 'scout_2', 2.7);
    if (boss) put(84, 32, 22, '#b82822', 'hvy_5', 2.7);
    if (m === 'rush') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(100, 62, 11, 0, TAU); g.moveTo(100, 54); g.lineTo(100, 62); g.lineTo(107, 62); g.stroke(); }
    return (modeImgs[m] = c.toDataURL());
  }

  const zoom = () => Math.max(0.5, Math.min(1, Math.min(viewW, viewH) / 800));
  function drawSticks() {
    const ring = (x, y, r, col) => { X.beginPath(); X.arc(x, y, r, 0, TAU); X.fillStyle = col; X.fill(); X.strokeStyle = '#ffffff66'; X.lineWidth = 2; X.stroke(); };
    for (const [k, fx, label] of [['move', 0.2, 'Fahren']]) {
      const st = sticks[k], ox = st ? st.ox : viewW * fx, oy = st ? st.oy : viewH - 100;
      let dx = st ? st.x - st.ox : 0, dy = st ? st.y - st.oy : 0;
      const d = Math.hypot(dx, dy); if (d > 50) { dx *= 50 / d; dy *= 50 / d; }
      ring(ox, oy, 56, '#ffffff14'); ring(ox + dx, oy + dy, 24, '#ffffff40');
      if (!st) { X.fillStyle = '#ffffffaa'; X.font = '13px sans-serif'; X.textAlign = 'center'; X.fillText(label, ox, oy + 76); X.textAlign = 'left'; }
    }
  }

  const LOGO_URL = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 110" width="420" height="110"><path d="M55 4l48 18v34c0 26-22 42-48 50C29 98 7 82 7 56V22z" fill="#2f3a26" stroke="#ffae1a" stroke-width="5"/><rect x="22" y="66" width="66" height="18" rx="9" fill="#11140f"/><g fill="#8a9378"><circle cx="34" cy="75" r="5"/><circle cx="50" cy="75" r="5"/><circle cx="66" cy="75" r="5"/><circle cx="78" cy="75" r="4"/></g><path d="M26 66l8-13h44l8 13z" fill="#7d9654"/><path d="M38 53l5-15h22l6 15z" fill="#93ad66"/><rect x="63" y="42" width="34" height="6" fill="#93ad66"/><rect x="94" y="40" width="7" height="10" fill="#ffae1a"/><g font-family="Impact, Arial Black, sans-serif" font-size="54"><text x="118" y="66" fill="#f4f1e4" textLength="120" lengthAdjust="spacingAndGlyphs">PLAY</text><text x="240" y="66" fill="#ffae1a" textLength="172" lengthAdjust="spacingAndGlyphs">PANZER</text></g><path d="M120 80h290l-12 8H120z" fill="#7d9654"/></svg>');
  const logoImg = document.createElement('img'); logoImg.src = LOGO_URL;
  function spawnDrone() {
    const x = Math.random() < .5 ? 40 : WORLD_W - 40, y = 40 + Math.random() * (WORLD_H - 80), hp = 14 + G.wave * 3;
    G.enemies.push({ drone: true, type: 'drone', x, y, r: 12, ang: 0, tur: 0, hp, maxHp: hp, spd: Math.min(170, 80 + G.wave * 6), cd: 2, dmg: 2 + G.wave * .5, col: '#ff4fb0' });
  }
  function drawDrone(x, y, col, locked) {
    const spin = performance.now() / 30;
    X.save(); X.translate(x, y); X.fillStyle = '#0005'; X.beginPath(); X.arc(14, 20, 9, 0, TAU); X.fill();
    X.strokeStyle = '#222'; X.lineWidth = 4; X.beginPath(); X.moveTo(-13, -13); X.lineTo(13, 13); X.moveTo(13, -13); X.lineTo(-13, 13); X.stroke();
    X.strokeStyle = '#ddd9'; X.lineWidth = 2;
    for (const [a, b] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) { X.beginPath(); X.moveTo(a - Math.cos(spin) * 8, b - Math.sin(spin) * 8); X.lineTo(a + Math.cos(spin) * 8, b + Math.sin(spin) * 8); X.stroke(); }
    X.fillStyle = col; X.beginPath(); X.arc(0, 0, 7, 0, TAU); X.fill();
    if (locked) { X.strokeStyle = '#ffe27a'; X.beginPath(); X.arc(0, 0, 24, 0, TAU); X.stroke(); }
    X.restore();
  }

  // Sammelobjekte: [Name, Farbe, Zeichen als Linienzug, Wirkung]
  const ITEMS = {
    repair: ['Reparatur', '#5cd65c', [[-7,0],[7,0],[0,0],[0,-7],[0,7]], p => { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .3); }],
    coin: ['+40 Schrott', '#f2b632', [[0,-7],[6,0],[0,7],[-6,0],[0,-7]], () => { save.credits += 40; G.earned += 40; }],
    gem: ['+2 Diamanten', '#4fd8f0', [[-7,-2],[-3,-6],[3,-6],[7,-2],[0,7],[-7,-2],[7,-2]], () => { if (Math.random() < .05) save.gold += 1; else save.credits += 40; }],
    shield: ['Schild', '#9ab6ff', [[-6,-6],[6,-6],[6,1],[0,7],[-6,1],[-6,-6]], () => { G.shield = 5; }],
    ammo: ['Schnellfeuer', '#ff8a3d', [[-5,7],[-5,-3],[0,-8],[5,-3],[5,7],[-5,7]], () => { G.buff = { t: 6, rof: 1.8 }; }],
    drone: ['Kampfdrohne', '#c084fc', [[-7,-7],[7,7],[0,0],[7,-7],[-7,7]], () => { G.ally = { t: 20, cd: 0, x: G.player.x, y: G.player.y }; }]
  };
  function updateItems(dt) {
    const p = G.player;
    G.items = G.items || []; G.itemT = (G.itemT ?? 3) - dt;
    if (G.itemT <= 0 && G.items.length < 5) {
      G.itemT = 7;
      const keys2 = ['repair', 'coin', 'coin', 'shield', 'ammo', 'drone'], type = Math.random() < .05 ? 'gem' : keys2[Math.random() * keys2.length | 0];
      const x = 90 + Math.random() * (WORLD_W - 180), y = 90 + Math.random() * (WORLD_H - 180);
      if (!pointInWalls(x, y, 20)) G.items.push({ type, x, y });
    }
    G.items = G.items.filter(it => {
      if (Math.hypot(it.x - p.x, it.y - p.y) > p.r + 18) return true;
      ITEMS[it.type][3](p); G.note = { text: ITEMS[it.type][0], t: 1.6 }; sfx('perk'); return false;
    });
    if (G.note) G.note.t -= dt;
    const a = G.ally;
    if (a && (a.t -= dt) > 0) {
      a.x += (p.x - 40 - a.x) * Math.min(1, dt * 4); a.y += (p.y - 40 - a.y) * Math.min(1, dt * 4);
      const e = G.enemies.find(o => Math.hypot(o.x - a.x, o.y - a.y) < 380);
      if ((a.cd -= dt) <= 0 && e) { a.cd = .5; const d = Math.hypot(e.x - a.x, e.y - a.y) || 1; G.bullets.push({ x: a.x, y: a.y, vx: (e.x - a.x) / d * 700, vy: (e.y - a.y) / d * 700, dmg: 12, fromPlayer: true, r: 4, col: '#c084fc', life: 1, pierce: 0, hit: [], blastR: 0 }); }
    } else G.ally = null;
  }
  function drawItems() {
    for (const it of G.items || []) {
      const [, col, pts] = ITEMS[it.type], y = it.y + Math.sin(performance.now() / 250 + it.x) * 3;
      X.save(); X.translate(it.x, y); X.fillStyle = '#10140ecc'; X.strokeStyle = col; X.lineWidth = 3;
      X.beginPath(); X.arc(0, 0, 16, 0, TAU); X.fill(); X.stroke();
      X.beginPath(); pts.forEach(([a, b]) => X.lineTo(a, b)); X.stroke(); X.restore();
    }
    if (G.ally) drawDrone(G.ally.x, G.ally.y, '#c084fc');
  }
  function drawMoney() {
    const y = 90, w = 92;
    [['coin', save.credits], ['gem', save.gold]].forEach(([type, val], i) => {
      const x = 16 + i * (w + 8), [, col, pts] = ITEMS[type];
      box(x, y, w, 26, '#000a');
      X.save(); X.translate(x + 14, y + 13); X.strokeStyle = col; X.lineWidth = 2.5; X.beginPath(); pts.forEach(([a, b]) => X.lineTo(a, b)); X.stroke(); X.restore();
      X.fillStyle = col; X.font = "700 16px 'Barlow Condensed', system-ui"; X.fillText(val, x + 30, y + 18);
    });
    if (G.note?.t > 0) { X.textAlign = 'center'; X.font = "700 22px system-ui"; X.fillStyle = '#fff'; X.fillText(G.note.text, viewW / 2, viewH * .3); X.textAlign = 'left'; }
  }

  const UPGRADES = {};
  const PARTS = { skirt: ['Kettenschürzen', 150], lights: ['Scheinwerfer', 100], stripes: ['Rennstreifen', 120], flag: ['Flagge', 80] };
  const NEONS = ['#3df2e0', '#ff4fd8', '#ffae1a', '#7cff5a'];
  const TYPES = {
    gunType: ['Kanonentyp', { std: ['Standard', {}], fast: ['Maschinenkanone', { dmg: .55, rof: 2 }], triple: ['Drillingskanone', { dmg: .6, multi: 3, spread: .16 }], blast: ['Sprengkanone', { dmg: 1.1, rof: .7, blastR: 75 }], rail: ['Railgun', { dmg: 2.2, rof: .45, pierce: 4, wep: 'rail' }] }],
    armorType: ['Panzerungstyp', { std: ['Stahl', {}], light: ['Leichtbau (-15 % Leben, +15 % Tempo)', { hp: .85, spd: 1.15 }], comp: ['Verbund (+35 % Leben, -10 % Tempo)', { hp: 1.35, spd: .9 }], react: ['Reaktiv (-25 % erlittener Schaden)', { dr: .25, spd: .95 }] }],
    engineType: ['Motortyp', { std: ['Diesel', {}], turbo: ['Turbodiesel (+15 % Tempo)', { spd: 1.15 }], jet: ['Gasturbine (+30 % Tempo, -10 % Leben)', { spd: 1.3, hp: .9 }], torque: ['Schwerlastgetriebe (+40 % Drehung)', { turn: 1.4 }] }]
  };
  const partOf = (id, k) => TYPES[k][1][tuneOf(id)[k] || 'std'][1];
  const tuneOf = id => (save.tune || {})[id] || {};
  const camoOf = id => tuneOf(id).camo || save.camo;
  let garage = null;

  function openGarage() {
    const id = save.tank, spec = TANKS[id], el = document.createElement('div');
    let ang = -0.5, drag = null, tab = 'ups0';
    el.className = 'garage';
    el.style.cssText = 'position:fixed;inset:0;z-index:100;background:#0b0d0a;color:#e4e6d6;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;gap:8px"><strong style="font-size:20px">Werkstatt: ${tankName(id)}</strong><span id="gMoney"></span><button class="icon-btn" id="gClose">Fertig</button></div>
      <div class="g-body"><div class="g-side"><div id="gTabs" style="display:flex;gap:6px;padding:8px 10px"></div><div id="gItems" style="display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px;padding:6px 10px 12px;overflow:auto"></div><div id="gStats"></div></div><canvas class="g-view" style="touch-action:none"></canvas></div>`;
    document.body.appendChild(el); garage = el;
    const cv = el.querySelector('canvas'), c = cv.getContext('2d');
    cv.onpointerdown = e => { drag = e.clientX; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (drag != null) { ang += (e.clientX - drag) * 0.012; drag = e.clientX; } };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; };
    const set = patch => { save.tune = { ...save.tune, [id]: { ...tuneOf(id), ...patch } }; persist(); };
    const pay = cost => { if (save.credits < cost) return false; save.credits -= cost; sfx('perk'); return true; };
    const btn = (key, label, on) => `<button class="camo-btn ${on ? 'active' : ''}" data-k="${key}">${label}</button>`;
    const shelf = list => `<div style="width:100%;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px">${list.join('')}</div>`;
    const effects = m => [['dmg', 'Schaden'], ['rof', 'Feuerrate'], ['hp', 'Leben'], ['spd', 'Tempo'], ['turn', 'Drehung']].filter(([k]) => m[k]).map(([k, n]) => `${m[k] > 1 ? '+' : ''}${Math.round((m[k] - 1) * 100)} % ${n}`).concat(m.dr ? [`-${m.dr * 100} % erlittener Schaden`] : [], m.multi ? [`${m.multi} Rohre`] : [], m.blastR ? ['Explosion'] : [], m.pierce ? ['Durchschlag'] : []).join('<br>') || 'Grundausstattung';
    const pic = (k, name, on, patch, info, cost) => `<button class="camo-btn ${on ? 'active' : ''}" data-k="${k}" style="flex-direction:column;align-items:center;gap:6px;padding:8px;text-align:center"><canvas data-pv='${JSON.stringify(patch)}' width="120" height="84" style="max-width:100%"></canvas><b>${name}</b><small>${info}</small><span>${on ? '✓ Eingebaut' : cost ? `${ICONS.coin} ${cost}` : 'Auswählen'}</span></button>`;
    const VIEWS = {
      gunType: [1.2, 0, 2.3, -0.35, 'Kanone'], armorType: [0, .55, 2.2, 0.25, 'Panzerung'], engineType: [-.9, 0, 2.5, 0.45, 'Motor'],
      ups0: [.9, 0, 1.8, -0.5, 'Turm & Kanone'], ups1: [0, .4, 1.6, 0.35, 'Wanne'], ups2: [-.8, 0, 1.8, 0.6, 'Heck'],
      parts: [0, 0, 1.4, -0.6, 'Anbauteile'], neon: [0, 0, 1.05, -0.8, 'Unterboden'], paint: [0, 0, 1.35, -0.5, 'Lackierung'], tasks: [0, 0, 1, -0.5, ''], driver: [-.1, 0, 2.6, -1.1, 'Fahrer'],
      skirt: [0, .65, 2.3, 0.15, 'Kettenschürzen'], lights: [1, 0, 2.5, -0.3, 'Scheinwerfer'], stripes: [0, 0, 2, -0.1, 'Rennstreifen'], flag: [-.9, .3, 2.3, 0.5, 'Flagge']
    };
    let view = VIEWS.ups0, goal = view[3];
    const cam = { x: 0, y: 0, z: 1 };
    const look = key => { view = VIEWS[key] || view; goal = view[3]; };
    function render(msg = '') {
      const t = tuneOf(id);
      el.querySelector('#gMoney').innerHTML = `${ICONS.coin} ${save.credits}`;
      el.querySelector('#gStats').innerHTML = Object.entries(UPGRADES).map(([k, v]) => `<div style="display:flex;gap:8px;font-size:13px;align-items:center"><span style="width:96px">${v[0]}</span>${[1,2,3,4,5].map(n => `<i style="flex:1;height:6px;background:${(t[k] || 0) >= n ? '#ffae1a' : '#333a2e'}"></i>`).join('')}</div>`).join('') + (msg ? `<div style="color:#ff8a3d">${msg}</div>` : '');
      const tabs = [['ups', 'Upgrades'], ...Object.entries(UPGRADES).map(([k, v]) => [k, v[0]]), ...Object.entries(TYPES).map(([k, v]) => [k, v[0]]), ['parts', 'Anbauteile'], ['neon', 'Neon'], ['paint', 'Lackierung'], ['driver', 'Fahrer']];
      const groups = [['Upgrades', [['ups0', 'Angriff'], ['ups1', 'Schutz'], ['ups2', 'Tempo & Spezial']]],
        ['Bauteile', tabs.filter(x => UPGRADES[x[0]] || TYPES[x[0]])],
        ['Aussehen', tabs.filter(x => ['parts', 'neon', 'paint', 'driver'].includes(x[0]))], ['Aufgaben', [['tasks', 'Aufgaben']]]].filter(g => !(window.ppOnline && g[0] === 'Aufgaben'));
      const grp = groups.find(g => g[1].some(x => x[0] === tab));
      const line = html => `<div style="display:flex;gap:6px;flex-wrap:wrap">${html}</div>`;
      el.querySelector('#gTabs').style.flexDirection = 'column';
      el.querySelector('#gTabs').innerHTML = line(groups.map(g => btn(g[1][0][0], `<b>${g[0]}</b>`, g === grp)).join('')) + (grp[1].length > 1 ? line(grp[1].map(([k, n]) => btn(k, n, k === tab)).join('')) : '');
      const l = t[tab] || 0, cost = 120 * (l + 1);
      const box = el.querySelector('#gItems'), top = box.scrollTop;
      const big = tab.startsWith('ups') || tab === 'tasks';
      box.style.maxHeight = big ? '56%' : '48%'; box.style.flexShrink = '0';
      el.querySelector('#gStats').style.display = 'none';
      const DL = { hat: 'Kopfbedeckung', hatColor: 'Farbe', skin: 'Hautton', shirt: 'Kleidung', extra: 'Gesicht' }, me = driverOf();
      box.innerHTML = tab === 'driver' ? Object.entries(DRIVER).map(([key, list]) => `<div style="width:100%"><b>${DL[key]}</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">${list.map(v => btn(`d:${key}:${v}`, v[0] === '#' ? `<span style="display:block;width:22px;height:22px;border-radius:50%;background:${v}"></span>` : v, me[key] === v)).join('')}</div></div>`).join('') : big ? `<div style="width:100%">${msg ? `<div class="controls-hint">${msg}</div>` : ''}${upHtml(tab)}</div>` :
        UPGRADES[tab] ? btn('up', l >= 5 ? 'Maximal ausgebaut' : `Stufe ${l + 1} einbauen (${UPGRADES[tab][1]}) · ${ICONS.coin} ${cost}`) :
        TYPES[tab] ? shelf(Object.entries(TYPES[tab][1]).map(([k, v]) => pic(k, v[0].split(' (')[0], (t[tab] || 'std') === k, { [tab]: k }, effects(v[1]), k === 'std' || t.own?.[tab + k] ? 0 : 300))) :
        tab === 'parts' ? shelf(Object.entries(PARTS).map(([k, v]) => pic(k, v[0], t[k], { [k]: true }, 'Nur Optik', t.own?.[k] ? 0 : v[1]))) :
        tab === 'neon' ? shelf([pic('', 'Aus', !t.neon, { neon: null }, 'Ohne Leuchten', 0), ...NEONS.map((n, i) => pic(n, ['Türkis', 'Pink', 'Orange', 'Grün'][i], t.neon === n, { neon: n }, 'Nur Optik', t.own?.[n] ? 0 : 200))]) :
        shelf(Object.keys(CAMOS).map(k => pic(k, tr.camos[k], camoOf(id) === k, { camo: k }, CAMOS[k].pattern === 'anim' ? 'Animiert' : 'Lackierung', save.unlockedCamos.includes(k) ? 0 : CAMOS[k].cost)));
      box.querySelectorAll('canvas[data-pv]').forEach(c2 => {
        const tune = { ...t, ...JSON.parse(c2.dataset.pv) }, camo = tune.camo || camoOf(id), x = c2.getContext('2d');
        x.translate(c2.width / 2, c2.height / 2); x.scale(1.7, 1.7); art(x, 24, CAMOS[camo].col, id, -0.5, -0.5, camo, tune);
      });
      el.querySelectorAll('#gTabs button').forEach(b => b.onclick = () => { tab = b.dataset.k; look(tab); render(); });
      box.scrollTop = top;
      el.querySelectorAll('#gItems button').forEach(b => b.onclick = () => {
        if (b.dataset.up) return render(buyUp(b.dataset.up));
        if (b.dataset.k.startsWith('d:')) { const [, key, v] = b.dataset.k.split(':'); save.driver = { ...driverOf(), [key]: v }; persist(); look('driver'); return render(); }
        const k = b.dataset.k, now = tuneOf(id), own = now.own || {};
        look(VIEWS[k] ? k : tab);
        if (k === 'up') { if (l >= 5) return; if (!pay(cost)) return render('Nicht genug Schrott'); set({ [tab]: l + 1 }); }
        else if (TYPES[tab]) {
          if (k !== 'std' && !own[tab + k] && !pay(300)) return render('Nicht genug Schrott');
          set({ own: { ...own, [tab + k]: true }, [tab]: k });
        }
        else if (tab === 'paint') {
          if (!save.unlockedCamos.includes(k)) { if (!pay(CAMOS[k].cost)) return render('Nicht genug Schrott'); save.unlockedCamos.push(k); }
          set({ camo: k });
        }
        else if (tab === 'neon' && !k) set({ neon: null });
        else {
          if (!own[k] && !pay(tab === 'neon' ? 200 : PARTS[k][1])) return render('Nicht genug Schrott');
          set({ own: { ...own, [k]: true }, ...(tab === 'neon' ? { neon: k } : { [k]: !now[k] }) });
        }
        render();
      });
    }
    const tr = t();
    el.querySelector('#gClose').onclick = () => { el.remove(); garage = null; menu(); };
    render();
    (function spin() {
      if (garage !== el) return;
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(w * d)) cv.width = Math.round(w * d);
      if (cv.height !== Math.round(h * d)) cv.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      c.fillStyle = '#20231f'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 48) for (let y = 0; y < h; y += 48) { c.fillStyle = (x + y) % 96 ? '#262a25' : '#1c1f1b'; c.fillRect(x, y, 47, 47); }
      const R = Math.min(w, h) * 0.4;
      const light = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, R * 2);
      light.addColorStop(0, '#fff3c044'); light.addColorStop(1, '#000b'); c.fillStyle = light; c.fillRect(0, 0, w, h);
      c.lineWidth = 8; c.strokeStyle = '#d9a520'; c.setLineDash([16, 12]); c.beginPath(); c.arc(w / 2, h / 2, R * 1.12, 0, TAU); c.stroke(); c.setLineDash([]);
      if (drag != null) goal = null;
      else if (goal != null) ang += Math.atan2(Math.sin(goal - ang), Math.cos(goal - ang)) * .07;
      // weiche Kamerafahrt zum gewählten Teil
      const [vx, vy, vz] = view, tx = (vx * Math.cos(ang) - vy * Math.sin(ang)) * 22, ty = (vx * Math.sin(ang) + vy * Math.cos(ang)) * 22;
      cam.x += (tx - cam.x) * .07; cam.y += (ty - cam.y) * .07; cam.z += (1 + (vz - 1) * .35 - cam.z) * .06;
      c.save(); c.translate(w / 2, h / 2); c.scale(R / 44 * cam.z, R / 44 * cam.z); c.translate(-cam.x, -cam.y);
      c.shadowColor = '#000'; c.shadowBlur = 30; c.fillStyle = '#0006'; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); c.shadowBlur = 0;
      art(c, 22, CAMOS[camoOf(id)].col, id, ang, ang, camoOf(id), tuneOf(id));
      c.restore();
      c.fillStyle = '#000a'; c.fillRect(0, 0, w, 22); c.fillRect(0, h - 22, w, 22);
      c.fillStyle = '#ffae1a'; c.textAlign = 'right'; c.font = "22px 'Black Ops One', Impact"; c.fillText(view[4], w - 14, h - 34);
      requestAnimationFrame(spin);
    })();
  }

  function dropOldTanks() {
    const gone = save.unlockedTanks.filter(id => !PAINT[id]);
    for (const id of gone) save.credits += (TANKS[id] || OLD_LOOKS[id])?.cost || 0;
    save.unlockedTanks = save.unlockedTanks.filter(id => PAINT[id]);
    if (!save.unlockedTanks.includes('scout_1')) save.unlockedTanks.push('scout_1');
    if (!PAINT[save.tank]) save.tank = 'scout_1';
    if (gone.length) persist();
  }

