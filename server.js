'use strict';
// Playpanzer Online: Alle gegen alle. Der Server berechnet Bewegung, Treffer und Punkte.
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css', '.png':'image/png', '.json':'application/json' };
const server = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { p = '/'; }
  const file = path.join(ROOT, path.normalize(p === '/' ? 'index.html' : p));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const W = 1800, H = 1200, MAX = 8, GOAL = 15;
// Online sind die Panzer ausgeglichen, Upgrades zählen nicht: [Leben, Tempo, Schaden, Pause, Geschosstempo]
const TANKS = { scout:[85,270,16,.28,760], medium:[120,220,30,.5,700], heavy:[170,170,48,.85,620] };
const WALLS = [[380,250,220,50],[1200,250,220,50],[380,900,220,50],[1200,900,220,50],[870,450,60,300]];
const BUSHES = [[220,600],[1580,600],[900,180],[900,1020],[620,600],[1180,600]].map(([x, y]) => ({ x, y, r: 60 }));
const players = new Map(); let bullets = [], nextId = 1, winner = '', winT = 0;

const hitWall = (x, y, r) => x < r || y < r || x > W - r || y > H - r ||
  WALLS.some(([a, b, w, h]) => Math.hypot(x - Math.max(a, Math.min(x, a + w)), y - Math.max(b, Math.min(y, b + h))) < r);
function spawn(p) {
  let best = null, far = -1;
  for (let i = 0; i < 20; i++) {
    const x = 60 + Math.random() * (W - 120), y = 60 + Math.random() * (H - 120);
    if (hitWall(x, y, 26)) continue;
    const d = Math.min(9999, ...[...players.values()].filter(o => o !== p && o.hp > 0).map(o => Math.hypot(o.x - x, o.y - y)));
    if (d > far) { far = d; best = [x, y]; }
  }
  [p.x, p.y] = best || [100, 100]; p.hp = TANKS[p.tank][0]; p.safe = 2;
}
const num = v => (Number.isFinite(v) ? v : 0);
const wss = new WebSocketServer({ server, maxPayload: 512 });
wss.on('connection', ws => {
  let me = null; ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !me) {
      if (players.size >= MAX) return ws.send(JSON.stringify({ t: 'full' }));
      me = { id: nextId++, ws, name: String(m.name || '').replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 14) || 'Panzer',
        tank: Object.hasOwn(TANKS, m.tank) ? m.tank : 'medium', k: 0, d: 0, mx: 0, my: 0, a: 0, fire: false, cd: 0, reveal: 0, dead: 0 };
      players.set(me.id, me); spawn(me);
      ws.send(JSON.stringify({ t: 'welcome', id: me.id, W, H, walls: WALLS, bushes: BUSHES, goal: GOAL }));
    } else if (m.t === 'in' && me) {
      me.mx = num(m.mx); me.my = num(m.my); me.a = num(m.a); me.fire = m.fire === true;
    }
  });
  ws.on('close', () => { if (me) players.delete(me.id); });
});

function step(dt) {
  if (winT > 0 && (winT -= dt) <= 0) { winner = ''; for (const p of players.values()) { p.k = p.d = 0; spawn(p); } bullets = []; }
  if (winT > 0) return;
  for (const p of players.values()) {
    if (p.hp <= 0) { if ((p.dead -= dt) <= 0) spawn(p); continue; }
    const [, spd, dmg, pause, v] = TANKS[p.tank], len = Math.max(1, Math.hypot(p.mx, p.my));
    const nx = p.x + p.mx / len * spd * dt, ny = p.y + p.my / len * spd * dt;
    if (!hitWall(nx, p.y, 22)) p.x = nx;
    if (!hitWall(p.x, ny, 22)) p.y = ny;
    p.cd -= dt; p.safe -= dt; p.reveal -= dt;
    if (p.fire && p.cd <= 0) {
      p.cd = pause; p.reveal = 1.2; p.safe = 0;
      bullets.push({ x: p.x, y: p.y, vx: Math.cos(p.a) * v, vy: Math.sin(p.a) * v, dmg, by: p.id, life: 1.3 });
    }
  }
  for (const b of bullets) {
    for (let i = 0; i < 3 && b.life > 0; i++) { // Teilschritte, damit nichts durchfliegt
      b.x += b.vx * dt / 3; b.y += b.vy * dt / 3;
      if (hitWall(b.x, b.y, 5)) { b.life = 0; break; }
      const o = [...players.values()].find(o => o.id !== b.by && o.hp > 0 && Math.hypot(o.x - b.x, o.y - b.y) < 27);
      if (!o) continue;
      b.life = 0;
      if (o.safe > 0) break;
      o.hp -= b.dmg;
      if (o.hp <= 0) {
        o.d++; o.dead = 3;
        const k = players.get(b.by);
        if (k && ++k.k >= GOAL) { winner = k.name; winT = 6; }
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
    me.ws.send(JSON.stringify({ t: 's', winner, score, dead: me.hp <= 0 ? Math.ceil(me.dead) : 0,
      p: see.map(o => [o.id, Math.round(o.x), Math.round(o.y), +o.a.toFixed(2), Math.round(o.hp / TANKS[o.tank][0] * 100), o.tank, o.name, o.safe > 0 ? 1 : 0]),
      b: bullets.map(b => [Math.round(b.x), Math.round(b.y)]) }));
  }
}
let tick = 0;
setInterval(() => { step(1 / 30); if (++tick % 2 === 0) send(); }, 1000 / 30);
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
server.listen(process.env.PORT || 3000, '0.0.0.0');
