'use strict';
// Konten, Spielstände und Rangliste
const crypto = require('crypto'), { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const POINTS = 'kills * 10 + wins * 100';
const tries = new Map();
let ranks = {};
setInterval(() => tries.clear(), 10 * 60 * 1000).unref();

module.exports = db => {
  const bySession = async token => typeof token === 'string' && token
    ? (await db('SELECT a.* FROM sessions s JOIN accounts a ON a.name = s.name WHERE s.token = ?', [sha(token)]))[0] : undefined;

  const count = (name, kills, deaths, wins) =>
    db('UPDATE accounts SET kills = kills + ?, deaths = deaths + ?, wins = wins + ? WHERE name = ?', [kills, deaths, wins, name])
      .catch(e => console.error('Statistik:', e.message));

  const body = req => new Promise((ok, fail) => {
    let size = 0; const parts = [];
    req.on('data', d => { if ((size += d.length) > 200000) { req.destroy(); fail(new Error('zu groß')); } else parts.push(d); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts) || '{}') || {}); } catch (e) { fail(e); } });
    req.on('error', fail);
  });

  async function session(a) {
    const token = crypto.randomBytes(32).toString('hex');
    await db('INSERT INTO sessions (token, name) VALUES (?, ?)', [sha(token), a.name]);
    return { token, name: a.shown, save: a.save, rev: a.rev };
  }

  async function route(req, url) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (url === '/api/ranking' && req.method === 'GET') {
      if (Date.now() - (ranks.t || 0) > 300000) ranks = { t: Date.now(), rows: await db(`SELECT shown AS name, kills, deaths, wins, ${POINTS} AS points FROM accounts
        WHERE kills + wins > 0 ORDER BY points DESC, deaths ASC LIMIT 20`) };
      return [200, ranks.rows];
    }
    if ((url === '/api/register' || url === '/api/login') && req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
      tries.set(ip, (tries.get(ip) || 0) + 1);
      if (tries.get(ip) > 30) return [429, { error: 'Zu viele Versuche. Warte 10 Minuten.' }];
      const m = await body(req), shown = String(m.name || '').trim(), pass = String(m.password || ''), name = shown.toLowerCase();
      if (!/^[\p{L}\p{N} _-]{3,14}$/u.test(shown) || pass.length < 6 || pass.length > 100)
        return [400, { error: 'Name: 3 bis 14 Zeichen (Buchstaben, Zahlen). Passwort: mindestens 6 Zeichen.' }];
      let a = (await db('SELECT * FROM accounts WHERE name = ?', [name]))[0];
      if (url === '/api/register') {
        if (a) return [409, { error: 'Dieser Name ist schon vergeben.' }];
        const salt = crypto.randomBytes(16).toString('hex'), hash = (await scrypt(pass, salt, 32)).toString('hex');
        const save = typeof m.save === 'string' ? m.save : null;
        const rows = await db('INSERT INTO accounts (name, shown, salt, hash, save, rev) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (name) DO NOTHING RETURNING *', [name, shown, salt, hash, save]);
        if (!rows.length) return [409, { error: 'Dieser Name ist schon vergeben.' }];
        return [200, await session(rows[0])];
      }
      if (!a || !crypto.timingSafeEqual(await scrypt(pass, a.salt, 32), Buffer.from(a.hash, 'hex')))
        return [401, { error: 'Name oder Passwort ist falsch.' }];
      return [200, await session(a)];
    }
    const a = await bySession(token);
    if (!a) return [401, { error: 'Bitte neu anmelden.' }];
    if (url === '/api/me' && req.method === 'GET') return [200, { name: a.shown, save: a.save, rev: a.rev }];
    if (url === '/api/save' && req.method === 'PUT') {
      const m = await body(req);
      if (typeof m.save !== 'string') return [400, { error: 'Kein Spielstand.' }];
      const [r] = await db('UPDATE accounts SET save = ?, rev = rev + 1 WHERE name = ? RETURNING rev', [m.save, a.name]);
      return [200, { rev: r.rev }];
    }
    if (url === '/api/logout' && req.method === 'POST') {
      await db('DELETE FROM sessions WHERE token = ?', [sha(token)]);
      return [200, {}];
    }
    return [404, { error: 'Unbekannt' }];
  }

  async function handle(req, res, url) {
    // CORS, damit auch Playpanzer_direkt.html (als Datei geöffnet) sich anmelden kann
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    let status = 500, data = { error: 'Serverfehler' };
    try { [status, data] = await route(req, url); } catch (e) { console.error(e.message); }
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  }
  // Online-EP je Panzer, nur der Server schreibt sie
  // EP werden gesammelt und selten geschrieben, damit die Gratis-Datenbank schlafen kann
  const pending = new Map();
  const waiting = (name, tank) => [...pending.values()].filter(p => p.name === name && (!tank || p.tank === tank)).reduce((a, p) => a + p.xp, 0);
  const getXp = async (name, tank) => ((await db('SELECT xp FROM online_tanks WHERE name = ? AND tank = ?', [name, tank]))[0]?.xp || 0) + waiting(name, tank);
  const total = async name => Number((await db('SELECT SUM(xp) AS s FROM online_tanks WHERE name = ?', [name]))[0]?.s || 0) + waiting(name);
  const addXp = (name, tank, xp) => { const k = name + '|' + tank, p = pending.get(k) || { name, tank, xp: 0 }; p.xp += xp; pending.set(k, p); };
  const flush = async () => {
    for (const [k, p] of [...pending]) {
      pending.delete(k);
      await db('INSERT INTO online_tanks (name, tank, xp) VALUES (?, ?, ?) ON CONFLICT (name, tank) DO UPDATE SET xp = online_tanks.xp + excluded.xp', [p.name, p.tank, p.xp])
        .catch(e => { console.error('EP:', e.message); addXp(p.name, p.tank, p.xp); });
    }
  };
  setInterval(flush, 3 * 60 * 1000).unref();
  return { handle, bySession, count, getXp, addXp, total, flush };
};
