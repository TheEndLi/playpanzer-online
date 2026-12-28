'use strict';
// Datenbank: PostgreSQL, wenn DATABASE_URL gesetzt ist, sonst eine SQLite-Datei (playpanzer.db).
const path = require('path');

async function open() {
  let run;
  if (process.env.DATABASE_URL) {
    const { Pool } = require('pg');
    const url = process.env.DATABASE_URL;
    const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10000, connectionTimeoutMillis: 15000, ssl: /localhost|127\.0\.0\.1|sslmode=disable/.test(url) ? false : { rejectUnauthorized: false } });
    pool.on('error', e => console.error('Datenbank:', e.message));
    run = async (sql, args = []) => { let i = 0; return (await pool.query(sql.replace(/\?/g, () => '$' + ++i), args)).rows; };
  } else {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(process.env.DB_FILE || path.join(__dirname, 'playpanzer.db'));
    run = async (sql, args = []) => db.prepare(sql).all(...args);
    console.log('Hinweis: ohne DATABASE_URL wird eine lokale SQLite-Datei benutzt.');
  }
  await run(`CREATE TABLE IF NOT EXISTS accounts (
    name TEXT PRIMARY KEY, shown TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL,
    save TEXT, rev INTEGER NOT NULL DEFAULT 0,
    kills INTEGER NOT NULL DEFAULT 0, deaths INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0)`);
  await run('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL)');
  await run('CREATE TABLE IF NOT EXISTS online_tanks (name TEXT NOT NULL, tank TEXT NOT NULL, xp INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (name, tank))');
  return run;
}
module.exports = { open };
