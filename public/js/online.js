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
    <button class="btn primary" data-mode="online" style="width:100%">${x[0]}</button>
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
function onlineStart() {
  onlineStop(); ensureAudio();
  const spec = TANKS[save.tank] || TANKS.scout_1, hp = Math.round(Math.round(spec.hp * 0.7) * 1.15);
  G = { mode: 'online', wave: 1, score: 0, earned: 0, chain: 0, chainTimer: 0, shake: 0, recoil: 0, muzzle: 0, bossBanner: 0,
    paused: false, over: false, perkChoices: null,
    player: { x: WORLD_W / 2, y: WORLD_H / 2, r: spec.r, ang: 0, tur: 0, hp, maxHp: hp },
    enemies: [], bullets: [], barrels: [], walls: [], bushes: [], particles: [], rings: [], camX: WORLD_W / 2, camY: WORLD_H / 2 };
  G.ground = buildGround(MAPS[0]);
  G.map = 0;
  load = LT; hideMenu(); topbar.style.display = 'none'; hudBtns.style.display = 'flex';
  const ws = new WebSocket(SERVER.replace(/^http/, 'ws'));
  const n = net = { ws, note: ot()[8], score: [], sent: 0 };
  ws.onopen = async () => { await window.ppSync?.(); if (net !== n) return; let token; try { token = localStorage.getItem('pp_token'); } catch (_) {} ws.send(JSON.stringify({ t: 'join', tank: save.tank, camo: camoOf(save.tank), token })); };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome') { n.id = m.id; n.goal = m.goal; n.note = ''; G.walls = m.walls; G.bushes = m.bushes; }
    else if (['full', 'twice', 'locked'].includes(m.t)) n.note = ot()[{ full: 9, twice: 13, locked: 14 }[m.t]];
    else if (m.t === 's' && G?.mode === 'online') onlineState(m);
  };
  ws.onclose = () => { if (!n.note || n.note === ot()[8]) n.note = ot()[10]; G.enemies = []; G.bullets = []; };
  n.timer = setInterval(onlineInput, 50);
}
function onlineState(m) {
  const p = G.player, old = new Map(G.enemies.map(e => [e.id, e]));
  net.score = m.score; net.winner = m.winner; net.dead = m.dead;
  G.enemies = [];
  for (const [id, x, y, ang, tur, hp, maxHp, tank, camo, name, safe] of m.p) {
    const spec = TANKS[tank] || TANKS.scout_1, look = { id, tankId: tank, camo: CAMOS[camo] ? camo : 'standard', name, safe, r: spec.r, col: '#b84a3a', hp, maxHp };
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
    const near = G.enemies.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (near) aim = Math.atan2(near.y - p.y, near.x - p.x);
  } else if (!manual) aim = Math.atan2((mouse.y - viewH / 2) / zoom() + G.camY - p.y, (mouse.x - viewW / 2) / zoom() + G.camX - p.x);
  G.lock = null;
  let best = 0.3;
  for (const e of opt('aim') ? G.enemies : []) {
    const a = Math.atan2(e.y - p.y, e.x - p.x), diff = Math.abs(Math.atan2(Math.sin(a - aim), Math.cos(a - aim)));
    if (Math.hypot(e.x - p.x, e.y - p.y) <= 700 && diff < best) { best = diff; G.lock = e; }
  }
  if (G.lock) aim = Math.atan2(G.lock.y - p.y, G.lock.x - p.x);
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
  net?.score.forEach(([name, k, d, id], i) => { X.fillStyle = id === net.id ? '#ffae1a' : '#e4e6d6'; X.fillText(`${name}  ${k}/${net.goal}  †${d}`, 16, 62 + i * 20); });
  const big = net?.note || (net?.winner ? `${net.winner} ${x[11]}` : net?.dead ? `${x[12]} ${net.dead}` : '');
  if (big) { X.textAlign = 'center'; X.font = "30px 'Black Ops One', Impact"; X.fillStyle = '#ffae1a'; X.fillText(big, viewW / 2, viewH * 0.3); X.textAlign = 'left'; }
}

// In das normale Spiel einklinken
const offlineStart = startGame, offlineUpdate = update, offlineHud = drawHUD;
startGame = mode => (mode === 'online' ? onlineStart() : (onlineStop(), offlineStart(mode)));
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
