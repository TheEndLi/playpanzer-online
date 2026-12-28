'use strict';
// Playpanzer Online: Alle gegen alle. Der Server berechnet Bewegung, Treffer und Punkte.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const zlib = require('zlib'), zipped = new Map(), ips = new Map();
const database = require('./db'), makeApi = require('./api');
let api;
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css', '.png':'image/png', '.json':'application/json' };
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { p = '/'; }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (p === '/healthz') return res.end('ok'); // ohne Datenbankzugriff
  if (p === '/api/lobbies') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(Object.fromEntries([...rooms].map(([k, r]) => [k, [...r.players.values()].filter(x => !x.bot).length]))));
  }
  if (p.startsWith('/api/')) return api.handle(req, res, p);
  const file = path.join(ROOT, path.normalize(p === '/' ? 'index.html' : p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    // Komprimiert senden spart Render-Datenvolumen
    if (/\.(js|css|html|json)$/.test(file) && /gzip/.test(req.headers['accept-encoding'] || '')) { res.setHeader('Content-Encoding', 'gzip'); data = zipped.get(data.toString('base64', 0, 64) + data.length + file) || zipped.set(data.toString('base64', 0, 64) + data.length + file, zlib.gzipSync(data)).get(data.toString('base64', 0, 64) + data.length + file); }
    res.end(data);
  });
});

let W = 1800, H = 1200; const MAX = 8, GOAL = 15, SPEED = 0.7; // SPEED wie das Standard-Spieltempo im Offline-Modus
// Dieselben Werte wie in public/js/daten.js: [Klasse, Leben, Tempo, Feuerrate, Schaden, Geschosstempo, Rohre, Streuung, Durchschlag, Explosion, Radius, Farbe, Reichweite]
const TANKS = {
  scout_1:['recon',82,330,5.4,11,740,1,.08,0,0,18,'#ffe066',1.5], scout_5:['recon',102,360,2.3,48,1050,1,.04,3,0,18,'#38bdf8',.9],
  med_1:['medium',125,265,3.4,28,680,1,.1,0,0,22,'#ffae1a',1.5], med_3:['medium',145,245,2.6,32,630,1,.12,0,62,22,'#fb923c',1.5],
  hvy_3:['heavy',250,185,1.9,42,590,5,.3,0,45,27,'#e8453c',1.5], hvy_5:['heavy',320,165,1.7,88,620,6,.4,1,138,29,'#ff3b30',1.5],
  spc_3:['special',145,215,1.6,74,580,5,.36,0,115,23,'#fb7185',1.5], spc_4:['special',135,270,2,115,1260,2,.08,6,40,22,'#22d3ee',.9] };
const TURN = { recon: 2.6, medium: 2.0, heavy: 1.4, special: 1.7 };
// Karte "Grünland" wie im Offline-Modus (gespiegelt)
let WALLS = [[.18,.2,150,48],[.47,.18,52,120]].flatMap(([fx, fy, w, h]) => {
  const x = fx * W, y = fy * H; return [x, W - x - w].flatMap(a => [y, H - y - h].map(b => ({ x: a, y: b, w, h })));
});
let BUSHES = [[220,600],[1580,600],[900,180],[900,1020],[620,600],[1180,600],[420,420],[1380,780],[1380,420],[420,780]].map(([x, y]) => ({ x, y, r: 48 }));
let players = new Map(); let bullets = [], booms = [], nextId = 1, winner = '', winT = 0;

// 5 gegen 5: eigene Karten, drei Flaggen, Bots füllen freie Plätze
const WIN = 300;
const mapDef = (name, w, h, style, walls, bushes) => ({ name, w, h, style,
  walls: walls.flatMap(([fx, fy, a, b]) => [{ x: fx * w, y: fy * h, w: a, h: b }, { x: w - fx * w - a, y: h - fy * h - b, w: a, h: b }]),
  bushes: bushes.flatMap(([fx, fy]) => [{ x: fx * w, y: fy * h, r: 60 }, { x: w - fx * w, y: h - fy * h, r: 60 }]) });
const TMAPS = [
  mapDef('Grünland', 2800, 1900, 0, [[.22,.2,220,60],[.22,.7,220,60],[.38,.4,60,260],[.45,.14,70,200]], [[.3,.5],[.45,.35],[.18,.85]]),
  mapDef('Wüste', 3200, 1800, 1, [[.2,.3,70,300],[.33,.12,300,60],[.33,.75,300,60],[.44,.42,90,90]], [[.28,.55],[.4,.28]]),
  mapDef('Winterfront', 3000, 2100, 2, [[.2,.45,260,70],[.34,.22,70,280],[.34,.64,70,280],[.46,.3,240,60]], [[.25,.2],[.25,.8],[.42,.5]]),
  mapDef('Stadt', 2800, 2100, 3, [[.2,.15,180,180],[.2,.42,180,180],[.2,.72,180,180],[.37,.28,180,180],[.37,.6,180,180]], [[.33,.5],[.45,.12]]),
  mapDef('Vulkan', 3200, 2200, 4, [[.24,.24,160,160],[.24,.68,160,160],[.4,.46,200,70],[.47,.18,70,240]], [[.16,.5],[.35,.5],[.38,.14]])
];
const newRoom = team => ({ team, players: new Map(), bullets: [], booms: [], winner: '', winT: 0, W, H, WALLS, BUSHES, map: 0, flags: [], pts: [0, 0] });
let room;
const ffa = newRoom(false), tdm = newRoom(true);
function load(r) { room = r; ({ players, bullets, booms, winner, winT, W, H, WALLS, BUSHES } = r); }
function store() { Object.assign(room, { bullets, booms, winner, winT }); }
function setMap(r, i) {
  const m = TMAPS[i];
  Object.assign(r, { map: i, W: m.w, H: m.h, WALLS: m.walls, BUSHES: m.bushes, bullets: [], booms: [], winner: '', winT: 0, pts: [0, 0],
    flags: [[.5, .14], [.5, .5], [.5, .86]].map(([x, y]) => ({ x: x * m.w, y: y * m.h, v: 0, owner: -1 })) });
}
setMap(tdm, 0);
const rooms = new Map([['f:', ffa], ['t:', tdm]]);
function getRoom(team, code) {
  const key = (team ? 't:' : 'f:') + code;
  if (!rooms.has(key)) { const r = newRoom(team); r.code = code; if (team) setMap(r, 0); rooms.set(key, r); }
  return rooms.get(key);
}
const info = () => ({ walls: WALLS, bushes: BUSHES, goal: room.team ? WIN : GOAL, w: W, h: H, style: room.team ? TMAPS[room.map].style : 0, map: room.team ? TMAPS[room.map].name : '' });
// Online-Level 1–20 je Panzer: pro Level +2 % Leben und Schaden
const levelOf = xp => Math.min(20, 1 + Math.floor(Math.sqrt(xp / 100)));
const NEED = { scout_1: 0, scout_5: 500, med_1: 1500, med_3: 3000, hvy_3: 5000, hvy_5: 8000, spc_3: 12000, spc_4: 18000 };
// Ausbauten wie in der Offline-Werkstatt (Werte aus fortschritt.js und menue.js)
const GEAR = { fast: { dmg: .55, rof: 2 }, triple: { dmg: .6, multi: 3, spread: .16 }, blast: { dmg: 1.1, rof: .7, blastR: 75 }, rail: { dmg: 2.2, rof: .45, pierce: 4 },
  light: { hp: .85, spd: 1.15 }, comp: { hp: 1.35, spd: .9 }, react: { spd: .95 }, turbo: { spd: 1.15 }, jet: { spd: 1.3, hp: .9 } };
function equip(p, up, types) {
  const l = k => Math.max(0, Math.min(10, Math.floor(num(up?.[k]))));
  p.baseHp *= 1 + .07 * l('hp'); p.baseDmg *= 1 + .06 * l('dmg'); p.spd *= 1 + .03 * l('spd'); p.rof *= 1 + .04 * l('rof');
  for (const key of ['gunType', 'armorType', 'engineType']) {
    const m = Object.hasOwn(GEAR, types?.[key]) ? GEAR[types[key]] : {};
    p.baseHp *= m.hp || 1; p.baseDmg *= m.dmg || 1; p.spd *= m.spd || 1; p.rof *= m.rof || 1;
    if (m.multi) { p.multi = Math.max(p.multi, m.multi); p.spread = Math.max(p.spread, m.spread); }
    if (m.blastR) p.blast = Math.max(p.blast, m.blastR);
    if (m.pierce) p.pierce = Math.max(p.pierce, m.pierce);
  }
}
function boost(p) {
  const l = levelOf(p.xp), f = 1 + (l - 1) * .01;
  if (l === p.lvl) return;
  p.lvl = l; p.maxHp = Math.round(p.baseHp * f); p.dmg = p.baseDmg * f;
}
function gain(p, xp) {
  if (!p || p.bot) return;
  p.xp += xp; p.total += xp; boost(p);
  if (p.account) api.addXp(p.account, p.tank, xp);
}
function makePlayer(tank, extra) {
  const [cat, hp, spd, rof, dmg, bspd, multi, spread, pierce, blast, r, col, life] = TANKS[tank];
  const maxHp = Math.round(Math.round(hp * 0.7) * 1.15); // wie beim Start einer Offline-Runde
  return { id: nextId++, tank, camo: 'standard', cat, maxHp, spd, rof, dmg, bspd, multi, spread, pierce, blast, r, col, life,
    k: 0, d: 0, mx: 0, my: 0, aim: 0, ang: 0, tur: 0, fire: false, reveal: 0, dead: 0, ...extra };
}
// Jedes Team hat genau 5 Panzer: Menschen ersetzen Bots
function fillBots() {
  if (![...players.values()].some(p => !p.bot)) { players.clear(); return; }
  for (const team of [0, 1]) {
    const t = [...players.values()].filter(p => p.team === team), bots = t.filter(p => p.bot);
    for (let n = t.length; n > 5 && bots.length; n--) players.delete(bots.pop().id);
    for (let n = t.length; n < 5; n++) {
      const b = makePlayer(['med_1', 'med_3', 'scout_5'][n % 3], { bot: true, team, name: 'Bot ' + nextId, ws: null });
      players.set(b.id, b); spawn(b);
    }
  }
}
function think(p, dt) {
  let foe, fd = 650;
  for (const o of players.values()) {
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.team !== p.team && o.hp > 0 && d < fd && (o.reveal > 0 || d < 150 || !BUSHES.some(b => Math.hypot(o.x - b.x, o.y - b.y) < b.r))) { foe = o; fd = d; }
  }
  const guard = p.id % 5 < 2, want = room.flags.filter(f => guard === (f.owner === p.team)), list = want.length ? want : room.flags;
  if (p.hp < p.maxHp * .35) p.flee = true; else if (p.hp > p.maxHp * .8) p.flee = false;
  const f = p.flee ? { x: p.team ? W - 200 : 200, y: p.y } : list[p.id % list.length];
  const dx = f.x + (p.id % 3 - 1) * 60 - p.x, dy = f.y + (p.id % 5 - 2) * 30 - p.y;
  // Festgefahren? Kurz seitlich ausweichen
  if ((p.look = (p.look || 0) - dt) <= 0) {
    p.side = Math.hypot(p.x - p.lx, p.y - p.ly) < 25 && Math.hypot(dx, dy) > 120 ? (Math.random() < .5 ? -1.9 : 1.9) : 0;
    p.lx = p.x; p.ly = p.y; p.look = p.side ? .9 : .7;
  }
  let a = Math.atan2(dy, dx) + (p.side || 0);
  a += [0, .6, -.6, 1.2, -1.2, 1.9, -1.9].find(o => !hitWall(p.x + Math.cos(a + o) * 80, p.y + Math.sin(a + o) * 80, p.r)) || 0;
  const go = Math.hypot(dx, dy) > 90 ? .9 : 0;
  p.mx = Math.cos(a) * go; p.my = Math.sin(a) * go;
  p.aim = foe ? Math.atan2(foe.y - p.y, foe.x - p.x) + Math.sin(performance.now() / 300 + p.id) * .14 : a;
  p.fire = !!foe && fd < p.bspd * p.life * .9;
}
function capture(dt) {
  for (const f of room.flags) {
    let a = 0, b = 0;
    for (const p of players.values()) if (p.hp > 0 && Math.hypot(p.x - f.x, p.y - f.y) < 130) p.team ? b++ : a++;
    if (a && !b) f.v = Math.max(-1, f.v - dt * .2 * Math.min(3, a));
    if (b && !a) f.v = Math.min(1, f.v + dt * .2 * Math.min(3, b));
    const full = f.v <= -1 ? 0 : f.v >= 1 ? 1 : -1;
    if (full >= 0 && f.owner !== full) for (const p of players.values()) if (p.team === full && p.hp > 0 && Math.hypot(p.x - f.x, p.y - f.y) < 130) { p.caps = (p.caps || 0) + 1; gain(p, 50); }
    if (full >= 0) f.owner = full; else if (f.owner === 0 && f.v >= 0 || f.owner === 1 && f.v <= 0) f.owner = -1;
    if (f.owner >= 0) room.pts[f.owner] += dt;
  }
  const t = room.pts.findIndex(v => v >= WIN);
  if (t >= 0) { winner = 'Team ' + (t ? 'Rot' : 'Blau'); winT = 8; for (const p of players.values()) if (p.team === t) gain(p, 100); for (const p of players.values()) if (p.team === t && p.account && [...players.values()].some(o => !o.bot && o.team !== t)) api.count(p.account, 0, 0, 1); }
}

const hitWall = (x, y, r) => WALLS.some(w => x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h);
function resolveWalls(p) {
  p.x = Math.max(p.r, Math.min(W - p.r, p.x)); p.y = Math.max(p.r, Math.min(H - p.r, p.y));
  for (const w of WALLS) {
    const cx = Math.max(w.x, Math.min(p.x, w.x + w.w)), cy = Math.max(w.y, Math.min(p.y, w.y + w.h));
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
    if (d < p.r && d > 0.0001) { p.x += dx / d * (p.r - d); p.y += dy / d * (p.r - d); }
  }
}
function spawn(p) {
  let best = null, far = -1;
  for (let i = 0; i < 20; i++) {
    const x = p.team === undefined ? 60 + Math.random() * (W - 120) : (p.team ? W - 340 : 60) + Math.random() * 280, y = 60 + Math.random() * (H - 120);
    if (hitWall(x, y, p.r + 4)) continue;
    const d = Math.min(9999, ...[...players.values()].filter(o => o !== p && o.hp > 0).map(o => Math.hypot(o.x - x, o.y - y)));
    if (d > far) { far = d; best = [x, y]; }
  }
  [p.x, p.y] = best || [100, 100]; p.hp = p.maxHp; p.safe = 2; p.v = 0; p.cd = 0;
}
const num = v => (Number.isFinite(v) ? v : 0);
const turnTo = (a, b, max) => a + Math.max(-max, Math.min(max, Math.atan2(Math.sin(b - a), Math.cos(b - a))));
const short = (v, re, fallback) => (typeof v === 'string' && re.test(v) ? v : fallback);

// Freigeschaltete Panzer aus dem gespeicherten Spielstand; Gäste haben nur den Startpanzer
function unlockedTanks(account) {
  try {
    const list = JSON.parse(account.save).unlockedTanks;
    return Array.isArray(list) ? ['scout_1', ...list] : ['scout_1'];
  } catch { return ['scout_1']; }
}

function connect(wss) {
  wss.on('connection', (ws, req) => {
    // Schutz für die kleine Gratis-Instanz: Verbindungen und Nachrichten begrenzen
    const ip = String(req?.headers['x-forwarded-for'] || req?.socket.remoteAddress).split(',').pop().trim();
    ips.set(ip, (ips.get(ip) || 0) + 1);
    ws.on('close', () => ips.get(ip) > 1 ? ips.set(ip, ips.get(ip) - 1) : ips.delete(ip));
    ws.on('error', () => {});
    if (ips.get(ip) > 8 || wss.clients.size > 32) return ws.close(1013, 'voll');
    let count = 0, since = Date.now();
    let me = null, joining = false; ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('message', async raw => {
      if (Date.now() - since > 1000) { since = Date.now(); count = 0; }
      if (++count > 60) return;
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'join' && !me && !joining) {
        joining = true;
        const account = await api.bySession(m.token).catch(() => undefined);
        if (ws.readyState !== 1) return;
        load(getRoom(m.mode === 'team', short(m.code, /^[A-Z0-9]{3,8}$/, '')));
        if ([...players.values()].filter(p => !p.bot).length >= (room.team ? 10 : MAX)) return ws.send(JSON.stringify({ t: 'full' }));
        // Ein Konto kann nur einmal gleichzeitig spielen
        if (account && [...rooms.values()].flatMap(r => [...r.players.values()]).some(p => p.account === account.name)) return ws.send(JSON.stringify({ t: 'twice' }));
        const tank = Object.hasOwn(TANKS, m.tank) ? m.tank : 'scout_1';
        const total = account ? await api.total(account.name).catch(() => 0) : 0;
        if (ws.readyState !== 1) return;
        load(getRoom(m.mode === 'team', short(m.code, /^[A-Z0-9]{3,8}$/, '')));
        if (total < NEED[tank]) return ws.send(JSON.stringify({ t: 'locked' }));
        const xp = account ? await api.getXp(account.name, tank).catch(() => 0) : 0;
        if (ws.readyState !== 1) return;
        load(getRoom(m.mode === 'team', short(m.code, /^[A-Z0-9]{3,8}$/, '')));
        const humans = t => [...players.values()].filter(p => !p.bot && p.team === t).length;
        me = makePlayer(tank, { ws, account: account?.name, name: account ? account.shown : 'Gast ' + (100 + Math.floor(Math.random() * 900)),
          camo: short(m.camo, /^[a-z]{1,16}$/, 'standard'), room, team: room.team ? ((room.code && !/^(ALPHA|BRAVO|CHARLIE)$/.test(room.code) ? humans(0) < 5 : humans(0) <= humans(1)) ? 0 : 1) : undefined });
        Object.assign(me, { xp, total, baseHp: me.maxHp, baseDmg: me.dmg }); equip(me, m.up, m.types); boost(me);
        players.set(me.id, me); spawn(me); if (room.team) fillBots();
        joining = false;
        ws.send(JSON.stringify({ t: 'welcome', id: me.id, ...info() }));
      } else if (m.t === 'in' && me) {
        me.mx = Math.max(-1, Math.min(1, num(m.mx))); me.my = Math.max(-1, Math.min(1, num(m.my)));
        me.aim = num(m.a); me.fire = m.fire === true; me.tankSteer = m.ts === true;
      }
    });
    ws.on('close', () => { if (!me) return; load(me.room); players.delete(me.id); if (room.team) fillBots(); store(); });
  });
}

// Fahrphysik wie drive() in public/js/menue.js
function drive(p, dt) {
  const max = p.spd * 0.5, turn = TURN[p.cat];
  let gas = 0;
  if (p.tankSteer) { gas = -p.my * (p.my > 0 ? 0.5 : 1); p.ang += p.mx * turn * dt * (gas < 0 ? -1 : 1); }
  else if (Math.hypot(p.mx, p.my) > 0.1) {
    const want = Math.atan2(p.my, p.mx);
    p.ang = turnTo(p.ang, want, turn * dt);
    gas = Math.min(1, Math.hypot(p.mx, p.my)) * Math.max(0, Math.cos(want - p.ang));
  }
  const target = gas * max, rate = max * (Math.abs(target) > Math.abs(p.v) && target * p.v >= 0 ? 0.9 : 2.2) * dt;
  p.v += Math.max(-rate, Math.min(rate, target - p.v));
  p.x += Math.cos(p.ang) * p.v * dt; p.y += Math.sin(p.ang) * p.v * dt;
  resolveWalls(p);
}

function hurt(o, dmg, by) {
  if (o.safe > 0 || o.hp <= 0) return;
  o.hp -= dmg;
  const shooter = players.get(by); if (shooter && shooter !== o) shooter.hit = true;
  if (o.hp > 0) return;
  o.d++; o.dead = 3;
  const k = players.get(by), pvp = k && k !== o && !k.bot && !o.bot;
  if (k && k !== o) (room.feed ||= []).push([k.name, o.name]);
  if (pvp && o.account) api.count(o.account, 0, 1, 0);
  if (!k || k === o) return;
  k.k++;
  gain(k, o.bot ? 25 : 100);
  if (pvp && k.account) api.count(k.account, 1, 0, 0);
  if (!room.team && k.k >= GOAL && winT <= 0) { winner = k.name; winT = 6; if (k.account && players.size > 1) api.count(k.account, 0, 0, 1); }
}
function explode(b, skip) {
  if (!b.blast) return;
  booms.push([Math.round(b.x), Math.round(b.y), b.blast, b.col]);
  for (const o of players.values()) {
    if (o === skip || o.id === b.by || (b.team !== undefined && o.team === b.team)) continue;
    const d = Math.hypot(o.x - b.x, o.y - b.y);
    if (d < b.blast + o.r) hurt(o, b.dmg * 0.55 * (1 - Math.min(0.65, d / (b.blast + o.r))), b.by);
  }
}

function step(dt) {
  if (winT > 0) {
    if ((winT -= dt) <= 0) { winner = ''; if (room.team) { setMap(room, (room.map + 1) % TMAPS.length); load(room); for (const p of players.values()) if (p.ws?.readyState === 1) p.ws.send(JSON.stringify({ t: 'map', ...info() })); } for (const p of players.values()) { p.k = p.d = p.caps = 0; spawn(p); } bullets = []; }
    return;
  }
  dt *= SPEED;
  for (const p of players.values()) {
    if (p.hp <= 0) { if ((p.dead -= dt / SPEED) <= 0) spawn(p); continue; }
    if (p.bot) think(p, dt);
    if (room.team && (p.team ? p.x > W - 360 : p.x < 360)) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .15 * dt);
    drive(p, dt);
    p.tur = turnTo(p.tur, p.aim, TURN[p.cat] * 2.2 * dt);
    p.cd -= dt; p.safe -= dt; p.reveal -= dt;
    if (p.fire && p.cd <= 0) {
      p.cd = 1 / p.rof; p.reveal = 1.2; p.safe = 0;
      for (let i = 0; i < p.multi; i++) {
        const a = p.tur + (i - (p.multi - 1) / 2) * p.spread;
        bullets.push({ x: p.x + Math.cos(a) * (p.r + 12), y: p.y + Math.sin(a) * (p.r + 12), vx: Math.cos(a) * p.bspd, vy: Math.sin(a) * p.bspd,
          dmg: p.dmg, by: p.id, team: p.team, life: p.life, r: p.life < 1 ? 4.5 : 5.5, col: p.col, pierce: p.pierce, blast: p.blast, hit: new Set() });
      }
    }
  }
  for (const b of bullets) {
    for (let i = 0; i < 4 && b.life > 0; i++) { // Teilschritte, damit nichts durchfliegt
      b.x += b.vx * dt / 4; b.y += b.vy * dt / 4;
      if (b.x < 0 || b.x > W || b.y < 0 || b.y > H || hitWall(b.x, b.y, b.r)) { explode(b); b.life = 0; break; }
      for (const o of players.values()) {
        if (o.id === b.by || (b.team !== undefined && o.team === b.team) || o.hp <= 0 || b.hit.has(o.id) || Math.hypot(o.x - b.x, o.y - b.y) >= o.r + b.r) continue;
        b.hit.add(o.id); hurt(o, b.dmg, b.by); explode(b, o);
        if (b.pierce > 0) b.pierce--; else { b.life = 0; break; }
      }
    }
    b.life -= dt;
  }
  bullets = bullets.filter(b => b.life > 0);
  if (room.team) capture(dt / SPEED);
}
function send() {
  const all = [...players.values()], score = all.map(p => [p.name, p.k, p.d, p.id]).sort((a, b) => b[1] - a[1]);
  const inBush = p => BUSHES.some(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r);
  for (const me of all) {
    if (me.bot || me.ws.readyState !== 1 || me.ws.bufferedAmount > 65536) continue;
    // Versteckte Gegner werden gar nicht erst gesendet
    const see = all.filter(o => o.hp > 0 && (o === me || (room.team && o.team === me.team) || o.reveal > 0 || !inBush(o) || Math.hypot(o.x - me.x, o.y - me.y) < 150));
    me.ws.send(JSON.stringify({ t: 's', winner, score, dead: me.hp <= 0 ? Math.ceil(me.dead) : 0, booms,
      p: see.map(o => [o.id, Math.round(o.x), Math.round(o.y), +o.ang.toFixed(2), +o.tur.toFixed(2), Math.ceil(o.hp), o.maxHp, o.tank, o.camo, o.name, o.safe > 0 ? 1 : 0, o.team ?? -1]),
      k: room.feed || [], hit: me.hit ? 1 : 0, lv: [me.lvl, me.xp], tx: me.total, ...(winT > 0 && { end: all.map(p => [p.name, p.k, p.d, p.caps || 0, p.team ?? -1, p.id]).sort((a, b) => b[1] + b[3] - a[1] - a[3]) }),
      ...(room.team && { team: me.team, pts: room.pts.map(Math.floor), flags: room.flags.map(f => [f.x, f.y, f.owner, +f.v.toFixed(2)]) }),
      b: bullets.filter(b => Math.abs(b.x - me.x) < 1400 && Math.abs(b.y - me.y) < 1000).map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), b.r, b.col, b.by]) }));
    me.hit = false;
  }
  booms = []; room.feed = [];
}
async function main() {
  api = makeApi(await database.open());
  const wss = new WebSocketServer({ server, maxPayload: 512 });
  connect(wss);
  let tick = 0;
  setInterval(() => { const n = ++tick % 2 === 0; for (const [key, r] of rooms) { load(r); if (!players.size) { if (r.code) rooms.delete(key); continue; } step(1 / 30); if (n) send(); store(); } }, 1000 / 30);
  setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
  const port = process.env.PORT || 3000;
  server.listen(port, '0.0.0.0', () => console.log('Playpanzer läuft auf http://localhost:' + port));
}
main().catch(e => { console.error('Start fehlgeschlagen:', e.message); process.exit(1); });

// Vor dem Neustart durch Render noch offene EP sichern
process.on?.('SIGTERM', async () => { await api?.flush?.(); process.exit(0); });
