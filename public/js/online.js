'use strict';
// ONLINE-MODUS: gleiche Oberfläche wie offline (Grafik, HUD, Steuerung, Panzer), nur rechnet der Server.
const SERVER = location.protocol === 'file:' ? 'https://playpanzer.onrender.com' : location.origin;
async function api(path, method = 'GET', data, extra = {}) {
  let token; try { token = localStorage.getItem('pp_token'); } catch (_) {}
  const r = await fetch(SERVER + path, { method, ...extra, body: data ? JSON.stringify(data) : undefined,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
  const out = await r.json();
  if (!r.ok) throw Object.assign(new Error(out.error || 'Fehler'), { status: r.status });
  return out;
}
const escHtml = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

const ONLINE_TXT = {
  de: ['Alle gegen alle', 'Kämpfe live gegen andere', 'Rangliste', 'Punkte', 'Siege', 'Noch keine Einträge. Sei der Erste!', 'Rangliste nicht erreichbar.', 'Melde dich an, damit deine Abschüsse in die Rangliste kommen.', 'Verbinde … (bis zu 1 Minute)', 'Server voll', 'Verbindung verloren', 'gewinnt!', 'Neustart in', 'Dieses Konto spielt schon.', 'Panzer gesperrt. Online brauchst du ein Konto, das ihn freigeschaltet hat.'],
  en: ['Free for all', 'Fight others live', 'Leaderboard', 'Points', 'Wins', 'No entries yet. Be the first!', 'Leaderboard unavailable.', 'Log in so your kills count for the leaderboard.', 'Connecting… (up to 1 minute)', 'Server full', 'Connection lost', 'wins!', 'Respawn in', 'This account is already playing.', 'Tank locked. Log in with an account that has unlocked it.'],
  es: ['Todos contra todos', 'Lucha en vivo', 'Clasificación', 'Puntos', 'Victorias', 'Aún no hay entradas. ¡Sé el primero!', 'Clasificación no disponible.', 'Inicia sesión para aparecer en la clasificación.', 'Conectando… (hasta 1 minuto)', 'Servidor lleno', 'Conexión perdida', '¡gana!', 'Reaparece en', 'Esta cuenta ya está jugando.', 'Tanque bloqueado. Usa una cuenta que lo haya desbloqueado.'],
  fr: ['Chacun pour soi', 'Combattez en direct', 'Classement', 'Points', 'Victoires', 'Aucune entrée. Soyez le premier !', 'Classement indisponible.', 'Connectez-vous pour figurer au classement.', 'Connexion… (jusqu’à 1 minute)', 'Serveur plein', 'Connexion perdue', 'gagne !', 'Retour dans', 'Ce compte joue déjà.', 'Char verrouillé. Utilisez un compte qui l’a débloqué.']
};
const ot = () => ONLINE_TXT[save.lang] || ONLINE_TXT.de;
for (const [l, x] of Object.entries(ONLINE_TXT)) I18N[l].modes.online = [x[0], x[1]];

function onlineHtml() {
  let u; try { u = localStorage.getItem('pp_token') && localStorage.getItem('pp_user'); } catch (_) {}
  setTimeout(loadRanking);
  const x = ot();
  return `<div class="setting-row"><span>Konto</span><span>${u ? escHtml(u) : 'Nicht angemeldet'}</span></div>
    ${u ? '' : `<div class="controls-hint">${x[7]}</div>`}
    <div style="display:flex;gap:6px;flex-wrap:wrap">${['ALPHA', 'BRAVO', 'CHARLIE'].map(n => `<button class="btn" style="flex:1" data-lobby="${n}" onclick="pickLobby(this)">${n}<small></small></button>`).join('')}</div>
    <input id="roomCode" maxlength="8" placeholder="Raumcode für Freunde (3–8 Zeichen, optional)" onkeydown="event.stopPropagation()" style="width:100%;padding:12px;font-size:16px">
    ${onlineCard('online', x[0], 'Jeder für sich: Wer zuerst 15 Abschüsse hat, gewinnt.')}
    ${onlineCard('team', '5 vs 5', 'Erobert die Flaggen A, B und C. 300 Punkte gewinnen.')}
    <div class="controls-hint">Online-Level von ${escHtml(tankName(save.online?.tank || 'scout_1'))}: ${save.onlineLv?.[save.online?.tank || 'scout_1'] || 1} / 20 (getrennt von offline)</div>
    <button class="btn" onclick="workshop()" style="width:100%">🔧 Online-Werkstatt</button>
    <div class="camos-box"><strong>${x[2]}</strong><div id="ranking">…</div></div>`;
}
async function loadRanking() {
  let html;
  try {
    const list = await api('/api/ranking'), x = ot();
    html = list.length ? list.map((r, i) => `<div class="setting-row"><span>${i + 1}. ${escHtml(r.name)}</span><span>${r.points} ${x[3]} · ${r.wins} ${x[4]} · K/D ${r.kills}/${r.deaths}</span></div>`).join('') : x[5];
  } catch (_) { html = ot()[6]; }
  const el = document.getElementById('ranking');
  if (el) el.innerHTML = html;
}

let net = null; // { ws, id, goal, state, timer, note }
function onlineStop() {
  if (!net) return;
  clearInterval(net.timer); net.ws.onclose = net.ws.onmessage = null; net.ws.close(); net = null;
}
let roomCode = '';
function onlineStart(team) {
  const field = document.getElementById('roomCode');
  if (field) roomCode = field.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  onlineStop(); ensureAudio();
  const spec = TANKS[save.tank] || TANKS.scout_1, hp = Math.round(Math.round(spec.hp * 0.7) * 1.15);
  G = { mode: 'online', team, wave: 1, score: 0, earned: 0, chain: 0, chainTimer: 0, shake: 0, recoil: 0, muzzle: 0, bossBanner: 0,
    paused: false, over: false, perkChoices: null,
    player: { x: WORLD_W / 2, y: WORLD_H / 2, r: spec.r, ang: 0, tur: 0, hp, maxHp: hp },
    enemies: [], bullets: [], barrels: [], walls: [], bushes: [], particles: [], rings: [], camX: WORLD_W / 2, camY: WORLD_H / 2 };
  G.ground = buildGround(MAPS[0]);
  G.map = 0;
  load = LT; hideMenu(); topbar.style.display = 'none'; hudBtns.style.display = 'flex';
  const ws = new WebSocket(SERVER.replace(/^http/, 'ws'));
  const n = net = { ws, note: ot()[8], score: [], sent: 0 };
  ws.onopen = async () => { await window.ppSync?.(); if (net !== n) return; let token; try { token = localStorage.getItem('pp_token'); } catch (_) {} ws.send(JSON.stringify({ t: 'join', mode: team ? 'team' : 'ffa', code: roomCode, tank: save.tank, camo: camoOf(save.tank), up: save.tup?.[save.tank], types: save.tune?.[save.tank], token })); };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome' || m.t === 'map') {
      if (m.id) n.id = m.id; n.goal = m.goal; n.note = ''; n.map = m.map;
      WORLD_W = m.w || 1800; WORLD_H = m.h || 1200; G.ground = buildGround(MAPS[(m.style || 0) % MAPS.length]);
      G.walls = m.walls; G.bushes = m.bushes; G.player.seen = false;
    }
    else if (['full', 'twice', 'locked'].includes(m.t)) n.note = ot()[{ full: 9, twice: 13, locked: 14 }[m.t]];
    else if (m.t === 's' && G?.mode === 'online') onlineState(m);
  };
  ws.onclose = () => { if (!n.note || n.note === ot()[8]) n.note = ot()[10]; G.enemies = []; G.bullets = []; };
  n.timer = setInterval(onlineInput, 50);
}
function onlineState(m) {
  const p = G.player, old = new Map(G.enemies.map(e => [e.id, e]));
  net.score = m.score; net.winner = m.winner;
  if (m.lv) {
    const id = G.tankId ||= save.tank;
    save.onlineLv ||= {};
    if (save.onlineLv[id] !== m.lv[0]) { save.onlineLv[id] = m.lv[0]; persist(); }
    net.lv = m.lv;
    save.onlineXp = m.tx;
  } roundInfo(m); net.dead = m.dead; net.team = m.team; net.pts = m.pts; G.flags = m.flags;
  G.enemies = [];
  for (const [id, x, y, ang, tur, hp, maxHp, tank, camo, name, safe, team] of m.p) {
    const spec = TANKS[tank] || TANKS.scout_1, look = { id, tankId: tank, camo: CAMOS[camo] ? camo : 'standard', name, safe, ally: team >= 0 && team === m.team, r: spec.r, col: team >= 0 && team === m.team ? '#3a7fb8' : '#b84a3a', hp, maxHp };
    if (id === net.id) {
      if (hp < p.hp) { G.hurt = 0.6; G.shake = Math.min(14, G.shake + 4); if (save.vib !== false) navigator.vibrate?.(30); }
      const jump = !p.seen || Math.hypot(x - p.x, y - p.y) > 200;
      Object.assign(p, { tx: x, ty: y, ta: ang, tt: tur, hp, maxHp, safe, seen: true });
      if (jump) Object.assign(p, { x, y, ang, tur });
    } else {
      const e = old.get(id) || { x, y, ang, tur };
      G.enemies.push(Object.assign(e, look, { tx: x, ty: y, ta: ang, tt: tur }));
    }
  }
  if (m.dead) p.hp = 0;
  if (m.b.some(b => b[6] === net.id && !net.firing)) sfx('shoot');
  net.firing = m.b.some(b => b[6] === net.id);
  G.bullets = m.b.map(([x, y, vx, vy, r, col, by]) => ({ x, y, vx, vy, r, col, fromPlayer: by === net.id }));
  for (const [x, y, radius, col] of m.booms) { G.rings.push({ x, y, r: 8, maxR: radius, life: 0.32, maxLife: 0.32, col }); sfx('boom'); }
}
// Dieselben Eingaben wie offline: Tasten, Maus, zwei Sticks, Zielhilfe
function onlineInput() {
  if (G?.mode !== 'online') return onlineStop();
  if (net.ws.readyState !== 1 || !net.id) return;
  const p = G.player;
  let mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), my = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (sticks.move) {
    const dx = sticks.move.x - sticks.move.ox, dy = sticks.move.y - sticks.move.oy, d = Math.hypot(dx, dy);
    if (d > 8) { mx = dx / Math.max(d, 40); my = dy / Math.max(d, 40); }
  }
  let fire = mouse.down || !!keys[' '], aim = p.tur, manual = false;
  if (sticks.aim) {
    const dx = sticks.aim.x - sticks.aim.ox, dy = sticks.aim.y - sticks.aim.oy;
    if (Math.hypot(dx, dy) > 10) { aim = Math.atan2(dy, dx); fire = true; manual = true; }
  }
  if (!manual && TOUCH) {
    const near = G.enemies.filter(e => !e.ally).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    aim = near ? Math.atan2(near.y - p.y, near.x - p.x) : p.ang;
  } else if (!manual) aim = Math.atan2((mouse.y - viewH / 2) / zoom() + G.camY - p.y, (mouse.x - viewW / 2) / zoom() + G.camX - p.x);
  G.lock = null;
  let best = 0.3;
  for (const e of opt('aim') ? G.enemies.filter(e => !e.ally) : []) {
    const a = Math.atan2(e.y - p.y, e.x - p.x), diff = Math.abs(Math.atan2(Math.sin(a - aim), Math.cos(a - aim)));
    if (Math.hypot(e.x - p.x, e.y - p.y) <= 700 && diff < best) { best = diff; G.lock = e; }
  }
  if (G.lock) aim = Math.atan2(G.lock.y - p.y, G.lock.x - p.x);
  if (touchFire) fire = true;
  if (G.paused || load > 0) { mx = my = 0; fire = false; }
  net.ws.send(JSON.stringify({ t: 'in', mx, my, a: aim, fire, ts: !!(opt('tank') && !sticks.move) }));
}
// Zwischen zwei Server-Paketen weich nachführen
function onlineUpdate(dt) {
  const p = G.player, k = Math.min(1, dt * 20);
  for (const o of [p, ...G.enemies]) {
    if (o.tx == null) continue;
    o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k;
    o.ang = turnTo(o.ang, o.ta, 7 * k); o.tur = turnTo(o.tur, o.tt, 7 * k);
  }
  for (const b of G.bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  G.rings = G.rings.filter(r => { r.life -= dt; r.r += (r.maxR - r.r) * k; return r.life > 0; });
  G.shake = Math.max(0, G.shake - dt * 38); G.hurt = Math.max(0, (G.hurt || 0) - dt);
  G.camX += (p.x + Math.cos(p.tur) * 70 - G.camX) * Math.min(1, dt * 5);
  G.camY += (p.y + Math.sin(p.tur) * 70 - G.camY) * Math.min(1, dt * 8);
  trails(dt);
}
function onlineHud() {
  drawXp(viewW, viewH);
  const p = G.player, hpW = Math.min(220, viewW * 0.42), part = Math.max(0, p.hp / p.maxHp), x = ot();
  box(14, 12, hpW + 4, 28, '#000c');
  box(16, 14, hpW * part, 24, part > 0.6 ? '#3fae4a' : part > 0.3 ? '#d98a00' : '#d63a30');
  X.strokeStyle = '#e4e6d688'; X.lineWidth = 1; X.strokeRect(14, 12, hpW + 4, 28);
  X.fillStyle = '#fff'; X.font = "700 18px 'Barlow Condensed', system-ui"; X.fillText(`HP ${Math.ceil(p.hp)} / ${p.maxHp}`, 24, 32);
  matchHud();
  if (G.team) teamHud(); else net?.score.forEach(([name, k, d, id], i) => { X.fillStyle = id === net.id ? '#ffae1a' : '#e4e6d6'; X.fillText(`${name}  ${k}/${net.goal}  †${d}`, 16, 62 + i * 20); });
  const big = net?.note || (net?.winner ? `${net.winner} ${x[11]}` : net?.dead ? `${x[12]} ${net.dead}` : '');
  if (big) { X.textAlign = 'center'; X.font = "30px 'Black Ops One', Impact"; X.fillStyle = '#ffae1a'; X.fillText(big, viewW / 2, viewH * 0.3); X.textAlign = 'left'; }
}

// In das normale Spiel einklinken
const offlineStart = startGame, offlineUpdate = update, offlineHud = drawHUD;
startGame = mode => {
  if (mode === 'online' || mode === 'team') return onlineStart(mode === 'team');
  onlineStop(); WORLD_W = 1800; WORLD_H = 1200; offlineStart(mode);
};
update = dt => (G?.mode === 'online' ? onlineUpdate(dt / (save.speed || .7)) : offlineUpdate(dt));
drawHUD = () => (G.mode === 'online' ? onlineHud() : offlineHud());

// Eigene Sicherheitsabfrage (confirm() ist auf veröffentlichten Seiten gesperrt)
function ask(text, yes) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:400;background:#000c;display:flex;align-items:center;justify-content:center;padding:16px;color:#e4e6d6';
  d.innerHTML = '<div class="card narrow" style="display:flex;flex-direction:column;gap:10px"><p></p><button class="btn primary">Ja</button><button class="btn">Abbrechen</button></div>';
  d.querySelector('p').textContent = text;
  const [j, n] = d.querySelectorAll('button');
  j.onclick = () => { d.remove(); yes(); };
  n.onclick = () => d.remove();
  document.body.appendChild(d);
}
// Spielstand als Text sichern und wieder laden
function backup() {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:350;background:#000c;display:flex;align-items:center;justify-content:center;padding:16px;color:#e4e6d6';
  d.innerHTML = '<div class="card narrow" style="display:flex;flex-direction:column;gap:10px"><p>Zum Sichern den Text kopieren und speichern. Zum Laden einen gesicherten Text einfügen.</p><textarea rows="6" style="width:100%;user-select:text;-webkit-user-select:text"></textarea><button class="btn primary">Diesen Text laden</button><button class="btn">Schließen</button></div>';
  const t = d.querySelector('textarea'), [load_, close] = d.querySelectorAll('button');
  t.value = JSON.stringify(save);
  t.onfocus = () => t.select();
  t.onkeydown = e => e.stopPropagation();
  close.onclick = () => d.remove();
  load_.onclick = () => {
    let data;
    try { data = JSON.parse(t.value); } catch (_) {}
    if (!data || !Array.isArray(data.unlockedTanks)) return d.querySelector('p').textContent = 'Das ist kein gültiger Spielstand. Füge den ganzen Text ein.';
    ask('Aktuellen Spielstand durch diesen ersetzen?', () => { window.ppLock = true; localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); location.reload(); });
  };
  document.body.appendChild(d);
}

const flagCol = o => ['#4aa8ff', '#ff5e57'][o] || '#e4e6d6';
// Flaggen und Teamringe in der Spielwelt
function drawFlags() {
  X.save(); X.lineWidth = 5; X.textAlign = 'center'; X.font = "700 34px 'Barlow Condensed', system-ui";
  G.flags.forEach(([x, y, o, v], i) => {
    X.strokeStyle = flagCol(o) + '88'; X.beginPath(); X.arc(x, y, 130, 0, TAU); X.stroke();
    X.strokeStyle = flagCol(v > 0 ? 1 : 0); X.beginPath(); X.arc(x, y, 118, -Math.PI / 2, -Math.PI / 2 + Math.abs(v) * TAU); X.stroke();
    box(x - 3, y - 70, 6, 80, '#222'); box(x + 3, y - 70, 52, 34, flagCol(o));
    X.fillStyle = '#111'; X.fillText('ABC'[i], x + 29, y - 42);
  });
  for (const e of G.enemies) { X.strokeStyle = e.ally ? '#4aa8ffaa' : '#ff5e57aa'; X.beginPath(); X.arc(e.x, e.y, e.r + 12, 0, TAU); X.stroke(); }
  X.restore();
}
// Punktestand, Flaggen und Minikarte
function teamHud() {
  if (!net?.pts) return;
  const cx = viewW / 2, small = viewH < 500, w = small ? 110 : 150, y = small ? 62 : 80;
  X.save(); X.textAlign = 'center'; X.font = "700 20px 'Barlow Condensed', system-ui";
  net.pts.forEach((v, t) => { box(16, y + t * 26, w, 22, '#000a'); box(16, y + t * 26, w * Math.min(1, v / net.goal), 22, flagCol(t) + 'aa'); X.fillStyle = '#fff'; X.fillText(`${t ? 'Rot' : 'Blau'} ${v}${t === net.team ? ' (du)' : ''}`, 16 + w / 2, y + 17 + t * 26); });
  G.flags.forEach(([, , o], i) => { X.fillStyle = flagCol(o); X.fillText('ABC'[i], 30 + i * 28, y + 72); });
  X.restore();
}

function roundInfo(m) {
  const now = performance.now();
  net.feed = (net.feed || []).filter(f => now - f[1] < 4000);
  for (const [a, b] of m.k || []) net.feed.push([`${a} ✖ ${b}`, now]);
  m.flags?.forEach(([, , o], i) => {
    if (net.owners && o >= 0 && net.owners[i] !== o) { net.feed.push([`Flagge ${'ABC'[i]} erobert: Team ${o ? 'Rot' : 'Blau'}`, now]); net.alert = [`${o === net.team ? 'Flagge erobert' : 'Flagge verloren'}: ${'ABC'[i]}`, o === net.team, now]; signal(o === net.team); }
  });
  if (m.hit) { net.hitAt = now; if (save.vib !== false) navigator.vibrate?.(12); }
  net.owners = m.flags?.map(f => f[2]);
  if (!m.end) net.paid = false;
  else if (!net.paid) {
    const me = m.end.find(r => r[5] === net.id);
    if (me) { net.reward = 20 + me[1] * 5 + me[3] * 15; save.credits += net.reward; persist(); net.paid = true; }
  }
  net.end = m.end;
}
const mapBox = () => { const w = net?.big ? Math.min(viewW * .8, viewH * .7 * WORLD_W / WORLD_H) : viewH < 500 ? 140 : 210, h = w * WORLD_H / WORLD_W; return { w, h, x: net?.big ? (viewW - w) / 2 : viewW - w - 12, y: net?.big ? (viewH - h) / 2 : 72 }; };
addEventListener('pointerdown', e => {
  if (G?.mode !== 'online' || !net || e.target.id !== 'c') return;
  const r = mapBox();
  if (net.big || e.clientX > r.x && e.clientX < r.x + r.w && e.clientY > r.y && e.clientY < r.y + r.h) net.big = !net.big;
});
function matchHud() {
  if (!net) return;
  const r = mapBox(), k = r.w / WORLD_W, p = G.player;
  const at = (x, y, s, col) => box(r.x + x * k - s / 2, r.y + y * k - s / 2, s, s, col);
  X.save(); box(r.x, r.y, r.w, r.h, '#0b0e0add');
  for (const w of G.walls) box(r.x + w.x * k, r.y + w.y * k, w.w * k, w.h * k, '#8a8a7a');
  for (const b of G.bushes) at(b.x, b.y, b.r * 2 * k, '#3f6b3a88');
  X.textAlign = 'center'; X.font = "700 14px 'Barlow Condensed', system-ui";
  (G.flags || []).forEach(([x, y, o], i) => { at(x, y, 14, flagCol(o)); X.fillStyle = '#000'; X.fillText('ABC'[i], r.x + x * k, r.y + y * k + 5); });
  for (const e of G.enemies) at(e.x, e.y, 6, e.ally ? '#4aa8ff' : '#ff5e57');
  at(p.x, p.y, 8, '#5cd65c');
  X.strokeStyle = '#fff6'; X.lineWidth = 1; X.strokeRect(r.x + (G.camX - viewW / 2 / zoom()) * k, r.y + (G.camY - viewH / 2 / zoom()) * k, viewW / zoom() * k, viewH / zoom() * k);
  // Pfeile zu Flaggen außerhalb des Bildes
  (G.flags || []).forEach(([x, y, o], i) => {
    const sx = (x - G.camX) * zoom(), sy = (y - G.camY) * zoom(), f = Math.min((viewW / 2 - 30) / Math.abs(sx), (viewH / 2 - 30) / Math.abs(sy));
    if (f < 1) { X.fillStyle = flagCol(o); X.font = "900 22px 'Barlow Condensed', system-ui"; X.fillText('ABC'[i] + ' ◆', viewW / 2 + sx * f, viewH / 2 + sy * f); }
  });
  X.fillStyle = '#fff'; X.font = "600 16px 'Barlow Condensed', system-ui";
  (net.feed || []).slice(-4).forEach(([t], i) => X.fillText(t, viewW / 2, viewH * .16 + i * 18));
  const now = performance.now();
  if (net.alert && now - net.alert[2] < 2200) { X.fillStyle = net.alert[1] ? '#4aa8ff' : '#ff5e57'; X.font = "28px 'Black Ops One', Impact"; X.fillText(net.alert[0], viewW / 2, viewH * .34); }
  if (now - net.hitAt < 160) { const cx = viewW / 2 + (p.x - G.camX) * zoom(), cy = viewH / 2 + (p.y - G.camY) * zoom(); X.fillStyle = '#fff'; X.font = "900 30px system-ui"; X.fillText('✕', cx + Math.cos(p.tur) * 80, cy + Math.sin(p.tur) * 80); }
  X.fillStyle = '#fff'; X.font = "600 16px 'Barlow Condensed', system-ui";
  if (net.lv) X.fillText(`Online-Level ${net.lv[0]} · ${net.lv[1]} EP`, viewW / 2, viewH - 30);
  if (roomCode) X.fillText('Raum ' + roomCode, viewW / 2, viewH - 12);
  if (net.end) {
    const w = Math.min(460, viewW - 20), x = (viewW - w) / 2, step = Math.min(24, (viewH - 110) / net.end.length);
    box(x, 20, w, 80 + step * net.end.length, '#0b0e0af2');
    X.fillStyle = '#ffae1a'; X.font = "26px 'Black Ops One', Impact"; X.fillText(`${net.winner} ${ot()[11]}`, viewW / 2, 50);
    X.font = `600 ${Math.min(17, step)}px 'Barlow Condensed', system-ui`;
    X.fillText(`Abschüsse / Tode / Flaggen · +${net.reward || 0} Münzen`, viewW / 2, 72);
    net.end.forEach(([name, kills, d, caps, team, id], i) => { X.fillStyle = id === net.id ? '#ffae1a' : team < 0 ? '#fff' : flagCol(team); X.fillText(`${name}   ${kills} / ${d} / ${caps}`, viewW / 2, 94 + i * step); });
  }
  X.restore();
}
// Handy: Feuerknopf zum Gedrückthalten
let touchFire = false;
if (TOUCH) {
  const b = document.createElement('button');
  b.textContent = 'FEUER'; b.id = 'fireBtn'; document.body.appendChild(b);
  b.onpointerdown = e => { e.preventDefault(); touchFire = true; };
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => { touchFire = false; };
  b.oncontextmenu = e => e.preventDefault();
  setInterval(() => { const on = G && !G.over && !G.paused && !G.perkChoices && load <= 0; b.style.display = on ? 'block' : 'none'; if (!on) touchFire = false; }, 200);
}

// Moduskarte mit Bild und Beschreibung
function onlineCard(mode, title, text) {
  const tank = (x, y, col, dir = 1) => `<g transform="translate(${x} ${y}) scale(${dir} 1)"><rect x="-22" y="6" width="44" height="10" rx="5" fill="#15170f"/><rect x="-18" y="-3" width="36" height="11" fill="${col}"/><rect x="-9" y="-12" width="19" height="10" rx="4" fill="${col}"/><rect x="8" y="-10" width="24" height="4" fill="${col}"/></g>`;
  const art = mode === 'team'
    ? [0, 1, 2].map(i => tank(36 + i * 12, 30 + i * 26, '#3a7fb8') + tank(284 - i * 12, 30 + i * 26, '#b83a2e', -1)).join('') + '<path d="M157 75V25h30l-7 10 7 10h-26v30z" fill="#ffae1a"/>'
    : tank(55, 30, '#d9a12b') + tank(265, 30, '#b83a2e', -1) + tank(70, 75, '#7d9654') + tank(250, 75, '#3a7fb8', -1) + '<path d="M160 25l8 18 20-6-12 16 16 13-22 1-2 21-10-18-18 10 8-20-18-9 21-4z" fill="#ffae1a"/>';
  return `<button class="btn" data-mode="${mode}" style="width:100%;padding:0;overflow:hidden;text-align:left"><svg viewBox="0 0 320 100" width="100%" style="display:block;max-height:130px;background:#2b3322">${art}</svg><span style="display:block;padding:8px 12px"><b style="font-size:20px">${title}</b><br><small>${text}</small></span></button>`;
}

// Öffentliche Lobbys: Auswahl füllt den Raumcode, Zahl zeigt die Spieler
function pickLobby(b) { document.getElementById('roomCode').value = b.dataset.lobby; document.querySelectorAll('[data-lobby]').forEach(x => x.classList.toggle('primary', x === b)); }
setInterval(async () => {
  const list = document.querySelectorAll('[data-lobby]');
  if (!list.length || document.hidden) return;
  try {
    const n = await (await fetch(SERVER + '/api/lobbies')).json();
    list.forEach(b => { b.querySelector('small').textContent = ` (${(n['t:' + b.dataset.lobby] || 0) + (n['f:' + b.dataset.lobby] || 0)})`; });
  } catch (_) {}
}, 5000);
// Im Hintergrund nach 30 s trennen: spart Datenvolumen und Serverzeit
let away;
document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) away = setTimeout(() => { if (G?.mode === 'online') { onlineStop(); G = null; menu(); } }, 30000); });
