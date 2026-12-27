'use strict';
// Playpanzer Online: Alle gegen alle. Der Server berechnet Bewegung, Treffer und Punkte.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const database = require('./db'), makeApi = require('./api');
let api;
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css', '.png':'image/png', '.json':'application/json' };
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { p = '/'; }
  if (p.startsWith('/api/')) return api.handle(req, res, p);
  const file = path.join(ROOT, path.normalize(p === '/' ? 'index.html' : p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const W = 1800, H = 1200, MAX = 8, GOAL = 15, SPEED = 0.7; // SPEED wie das Standard-Spieltempo im Offline-Modus
// Dieselben Werte wie in public/js/daten.js: [Klasse, Leben, Tempo, Feuerrate, Schaden, Geschosstempo, Rohre, Streuung, Durchschlag, Explosion, Radius, Farbe, Reichweite]
const TANKS = {
  scout_1:['recon',82,330,5.4,11,740,1,.08,0,0,18,'#ffe066',1.5], scout_5:['recon',102,360,2.3,48,1050,1,.04,3,0,18,'#38bdf8',.9],
  med_1:['medium',125,265,3.4,28,680,1,.1,0,0,22,'#ffae1a',1.5], med_3:['medium',145,245,2.6,32,630,1,.12,0,62,22,'#fb923c',1.5],
  hvy_3:['heavy',250,185,1.9,42,590,5,.3,0,45,27,'#e8453c',1.5], hvy_5:['heavy',320,165,1.7,88,620,6,.4,1,138,29,'#ff3b30',1.5],
  spc_3:['special',145,215,1.6,74,580,5,.36,0,115,23,'#fb7185',1.5], spc_4:['special',135,270,2,115,1260,2,.08,6,40,22,'#22d3ee',.9] };
const TURN = { recon: 2.6, medium: 2.0, heavy: 1.4, special: 1.7 };
// Karte "Grünland" wie im Offline-Modus (gespiegelt)
const WALLS = [[.18,.2,150,48],[.47,.18,52,120]].flatMap(([fx, fy, w, h]) => {
  const x = fx * W, y = fy * H; return [x, W - x - w].flatMap(a => [y, H - y - h].map(b => ({ x: a, y: b, w, h })));
});
const BUSHES = [[220,600],[1580,600],[900,180],[900,1020],[620,600],[1180,600],[420,420],[1380,780],[1380,420],[420,780]].map(([x, y]) => ({ x, y, r: 48 }));
const players = new Map(); let bullets = [], booms = [], nextId = 1, winner = '', winT = 0;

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
    const x = 60 + Math.random() * (W - 120), y = 60 + Math.random() * (H - 120);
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
  wss.on('connection', ws => {
    let me = null, joining = false; ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('message', async raw => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;
      if (m.t === 'join' && !me && !joining) {
        joining = true;
        const account = await api.bySession(m.token).catch(() => undefined);
        joining = false;
        if (ws.readyState !== 1) return;
        if (players.size >= MAX) return ws.send(JSON.stringify({ t: 'full' }));
        // Ein Konto kann nur einmal gleichzeitig spielen
        if (account && [...players.values()].some(p => p.account === account.name)) return ws.send(JSON.stringify({ t: 'twice' }));
        const tank = Object.hasOwn(TANKS, m.tank) ? m.tank : 'scout_1';
        if (!unlockedTanks(account).includes(tank)) return ws.send(JSON.stringify({ t: 'locked' }));
        const [cat, hp, spd, rof, dmg, bspd, multi, spread, pierce, blast, r, col, life] = TANKS[tank];
        const maxHp = Math.round(Math.round(hp * 0.7) * 1.15); // wie beim Start einer Offline-Runde
        me = { id: nextId++, ws, account: account?.name, name: account ? account.shown : 'Gast ' + (100 + Math.floor(Math.random() * 900)),
          tank, camo: short(m.camo, /^[a-z]{1,16}$/, 'standard'), cat, maxHp, spd, rof, dmg, bspd, multi, spread, pierce, blast, r, col, life,
          k: 0, d: 0, mx: 0, my: 0, aim: 0, ang: 0, tur: 0, fire: false, reveal: 0, dead: 0 };
        players.set(me.id, me); spawn(me);
        ws.send(JSON.stringify({ t: 'welcome', id: me.id, walls: WALLS, bushes: BUSHES, goal: GOAL }));
      } else if (m.t === 'in' && me) {
        me.mx = Math.max(-1, Math.min(1, num(m.mx))); me.my = Math.max(-1, Math.min(1, num(m.my)));
        me.aim = num(m.a); me.fire = m.fire === true; me.tankSteer = m.ts === true;
      }
    });
    ws.on('close', () => { if (me) players.delete(me.id); });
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
  if (o.hp > 0) return;
  o.d++; o.dead = 3;
  if (o.account) api.count(o.account, 0, 1, 0);
  const k = players.get(by);
  if (!k || k === o) return;
  k.k++;
  if (k.account) api.count(k.account, 1, 0, 0);
  if (k.k >= GOAL && winT <= 0) { winner = k.name; winT = 6; if (k.account) api.count(k.account, 0, 0, 1); }
}
function explode(b, skip) {
  if (!b.blast) return;
  booms.push([Math.round(b.x), Math.round(b.y), b.blast, b.col]);
  for (const o of players.values()) {
    if (o === skip || o.id === b.by) continue;
    const d = Math.hypot(o.x - b.x, o.y - b.y);
    if (d < b.blast + o.r) hurt(o, b.dmg * 0.55 * (1 - Math.min(0.65, d / (b.blast + o.r))), b.by);
  }
}

function step(dt) {
  if (winT > 0) {
    if ((winT -= dt) <= 0) { winner = ''; for (const p of players.values()) { p.k = p.d = 0; spawn(p); } bullets = []; }
    return;
  }
  dt *= SPEED;
  for (const p of players.values()) {
    if (p.hp <= 0) { if ((p.dead -= dt / SPEED) <= 0) spawn(p); continue; }
    drive(p, dt);
    p.tur = turnTo(p.tur, p.aim, TURN[p.cat] * 2.2 * dt);
    p.cd -= dt; p.safe -= dt; p.reveal -= dt;
    if (p.fire && p.cd <= 0) {
      p.cd = 1 / p.rof; p.reveal = 1.2; p.safe = 0;
      for (let i = 0; i < p.multi; i++) {
        const a = p.tur + (i - (p.multi - 1) / 2) * p.spread;
        bullets.push({ x: p.x + Math.cos(a) * (p.r + 12), y: p.y + Math.sin(a) * (p.r + 12), vx: Math.cos(a) * p.bspd, vy: Math.sin(a) * p.bspd,
          dmg: p.dmg, by: p.id, life: p.life, r: p.life < 1 ? 4.5 : 5.5, col: p.col, pierce: p.pierce, blast: p.blast, hit: new Set() });
      }
    }
  }
  for (const b of bullets) {
    for (let i = 0; i < 4 && b.life > 0; i++) { // Teilschritte, damit nichts durchfliegt
      b.x += b.vx * dt / 4; b.y += b.vy * dt / 4;
      if (b.x < 0 || b.x > W || b.y < 0 || b.y > H || hitWall(b.x, b.y, b.r)) { explode(b); b.life = 0; break; }
      for (const o of players.values()) {
        if (o.id === b.by || o.hp <= 0 || b.hit.has(o.id) || Math.hypot(o.x - b.x, o.y - b.y) >= o.r + b.r) continue;
        b.hit.add(o.id); hurt(o, b.dmg, b.by); explode(b, o);
        if (b.pierce > 0) b.pierce--; else { b.life = 0; break; }
      }
    }
    b.life -= dt;
  }
  bullets = bullets.filter(b => b.life > 0);
}
function send() {
  const all = [...players.values()], score = all.map(p => [p.name, p.k, p.d, p.id]).sort((a, b) => b[1] - a[1]);
  const inBush = p => BUSHES.some(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r);
  for (const me of all) {
    if (me.ws.readyState !== 1 || me.ws.bufferedAmount > 65536) continue;
    // Versteckte Gegner werden gar nicht erst gesendet
    const see = all.filter(o => o.hp > 0 && (o === me || o.reveal > 0 || !inBush(o) || Math.hypot(o.x - me.x, o.y - me.y) < 150));
    me.ws.send(JSON.stringify({ t: 's', winner, score, dead: me.hp <= 0 ? Math.ceil(me.dead) : 0, booms,
      p: see.map(o => [o.id, Math.round(o.x), Math.round(o.y), +o.ang.toFixed(2), +o.tur.toFixed(2), Math.ceil(o.hp), o.maxHp, o.tank, o.camo, o.name, o.safe > 0 ? 1 : 0]),
      b: bullets.map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), b.r, b.col, b.by]) }));
  }
  booms = [];
}
async function main() {
  api = makeApi(await database.open());
  const wss = new WebSocketServer({ server, maxPayload: 512 });
  connect(wss);
  let tick = 0;
  setInterval(() => { step(1 / 30); if (++tick % 2 === 0) send(); }, 1000 / 30);
  setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
  const port = process.env.PORT || 3000;
  server.listen(port, '0.0.0.0', () => console.log('Playpanzer läuft auf http://localhost:' + port));
}
main().catch(e => { console.error('Start fehlgeschlagen:', e.message); process.exit(1); });
