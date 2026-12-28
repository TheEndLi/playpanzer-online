'use strict';
// KAMPAGNE "Operation Eiserner Keil" und ONLINE-WERKSTATT
const MISSIONS = [
  ['Der Durchbruch', 'Stoße durch die Verteidigungslinie zum Ausgang. Mindestens 3 deiner 6 Panzer müssen ankommen. Nebenziele: 2 Geschütze, Hügel, beschädigter Panzer. Nach 4 Minuten kommt Verstärkung.', 0],
  ['Die brennende Straße', 'Stoppe den Konvoi nach Karskow. Schieße Transporter an, bis sie halten, und fahre heran, um sie zu erbeuten (mindestens 2). Zerstörte sind verloren.', 0],
  ['Stahl im Morgengrauen', 'Vernichte den Kommandopanzer und halte das Hauptquartier 5 Minuten. Sichere die 3 Treibstofflager. Ein fast zerstörter Kommandopanzer kann zur Aufgabe gezwungen werden.', 3]
];
function overlay(html) {
  document.getElementById('ovl')?.remove();
  const d = document.createElement('div'); d.id = 'ovl';
  d.style.cssText = 'position:fixed;inset:0;z-index:300;background:#0b0d0af5;overflow:auto;padding:16px;color:#e4e6d6';
  d.innerHTML = `<div style="max-width:520px;margin:auto;display:flex;flex-direction:column;gap:8px">${html}<button class="btn" data-x>Zurück</button></div>`;
  d.querySelector('[data-x]').onclick = () => d.remove();
  document.body.appendChild(d); return d;
}
const op = () => (save.op ||= { m: 0, allies: [1, 1, 1, 1, 1], arty: 2, supply: 0, radio: false, recon: false });
function campaign() {
  if (!op().seen) { op().seen = true; persist(); setTimeout(() => cut(SCENES.intro)); }
  const d = overlay('<h2>Operation Eiserner Keil</h2><p>Spätherbst an der Grenze. Du führst eine Panzerkompanie nach Karskow.</p>'
    + MISSIONS.map(([n], i) => `<button class="btn ${i === op().m ? 'primary' : ''}" data-m="${i}" ${i > op().m ? 'disabled style="opacity:.4"' : ''}>${i + 1}. ${n}</button>`).join('')
    + '<button class="btn" data-new>Kampagne neu beginnen</button>');
  d.querySelectorAll('[data-m]').forEach(b => b.onclick = () => briefing(+b.dataset.m));
  d.querySelector('[data-new]').onclick = () => { delete save.op; persist(); campaign(); };
}
function briefing(i) {
  setTimeout(() => cut(SCENES.pre[i]));
  const d = overlay(`<h2>${MISSIONS[i][0]}</h2><p>${MISSIONS[i][1]}</p><p>Artillerie übrig: ${op().arty}</p>`
    + (i === 1 ? '<button class="btn primary" data-go="0">Straße: direkter Angriff</button><button class="btn primary" data-go="1">Sumpf: Hinterhalt, ein Panzer bleibt stecken</button>' : '<button class="btn primary" data-go="0">Ausrücken</button>'));
  d.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { d.remove(); startMission(i, +b.dataset.go); });
}
function foe(x, y, hp, extra = {}) {
  spawnBot(false); const e = G.enemies[G.enemies.length - 1];
  Object.assign(e, { x, y, hp, maxHp: hp, look: undefined, ...extra }); return e;
}
const gun = (x, y) => foe(x, y, 140, { look: 'turret', spd: 0, gun: true });
const wave = (x, y, n, hp = 90) => { for (let i = 0; i < n; i++) foe(x + i % 2 * 90, y + (i - n / 2) * 90, hp); };
const beforeStory = startGame;
function startMission(i, swamp = 0) {
  beforeStory('survival');
  WORLD_W = i === 2 ? 2800 : 3600; WORLD_H = i === 2 ? 2000 : 1300;
  const map = MISSIONS[i][2], H = WORLD_H, o = op(), p = G.player;
  Object.assign(G, { mode: 'story', story: i, map, ground: buildGround(MAPS[map]), walls: mapWalls(MAPS[map]), enemies: [], toSpawn: 0, toDrone: 0, wave: 2 + i, clock: 0, cp: null, flags: [], spots: [], trucks: [], lost: 0, late: false, swamp });
  p.x = 150; p.y = H / 2; G.camX = p.x; G.camY = p.y;
  const hp = p.maxHp;
  G.allies = o.allies.map((r, n) => ({ n, x: 60 + n % 2 * 80, y: H / 2 + (n - 2) * 75, hp: hp * r, max: hp, cd: n * .3, r: 20, ang: 0, repair: n === 4 }));
  if (swamp) G.allies[0].hp = 0;
  const spot = (id, x, y, label, need) => G.spots.push({ id, x, y, label, need, t: 0 });
  if (i === 0) {
    gun(1500, 350); gun(2300, 950); wave(1200, 650, 3, 60); wave(2000, 500, 4, 45); wave(2900, 650, 1, 220);
    spot('hill', 1800, 200, 'Hügel', 8); spot('wreck', 1100, 1100, 'Havarie', 3); spot('exit', 3450, 650, 'Ausgang', .1);
  } else if (i === 1) {
    for (let n = 0; n < 4; n++) G.trucks.push(foe(900 - n * 150, H / 2, 200, { spd: 0, dmg: 0, col: n ? '#c9a227' : '#4aa8ff', truck: true, radio: n === 0 }));
    wave(1100, 450, swamp ? 2 : 4); wave(1900, 800, 2, 180); gun(2900, 400);
  } else {
    wave(900, 700, 4, 130); wave(1600, 1300, 2, 280); gun(1400, 600); gun(2100, 1400);
    spawnBot(true); G.boss = G.enemies[G.enemies.length - 1]; Object.assign(G.boss, { x: 2500, y: 1000 }); wave(2350, 1000, 2, 180);
    spot('hq', 2300, 500, 'Hauptquartier', 300); spot('fuel', 700, 300, 'Lager 1', 5); spot('fuel', 1400, 1700, 'Lager 2', 5); spot('fuel', 2000, 250, 'Lager 3', 5);
    p.hp = Math.min(p.maxHp, p.hp + o.supply * 20); for (const a of G.allies) if (a.hp > 0) a.hp = Math.min(a.max, a.hp + o.supply * 40);
  }
}
startGame = mode => mode !== 'story' ? beforeStory(mode) : G?.mode === 'story' ? startMission(G.story, G.swamp) : campaign();
const alive = () => 1 + G.allies.filter(a => a.hp > 0).length;
function finish(title, text, won = true) {
  if (G.over) return; G.over = true;
  const i = G.story, o = op();
  if (won) {
    o.m = Math.max(o.m, Math.min(2, i + 1)); o.allies = G.allies.map(a => Math.max(.25 * (a.hp > 0), a.hp / a.max));
    save.credits += 300 + i * 200;
  }
  persist();
  const d = overlay(`<h2>${title}</h2><p>${text}</p><p>${alive()} von 6 Panzern überlebt.</p>`);
  d.querySelector('[data-x]').onclick = () => { d.remove(); menu(); campaign(); };
  if (won && i < 2) {
    const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = 'Weiter zur nächsten Mission';
    b.onclick = () => { d.remove(); startMission(i + 1); cut(SCENES.pre[i + 1]); };
    d.querySelector('[data-x]').before(b);
  }
  cut(won ? SCENES.end[title] || SCENES.post[i] : SCENES.lost);
}
function ending(dead) {
  const hq = G.spots.find(s => s.id === 'hq'), held = hq.t >= hq.need;
  if (!dead) return finish('Teilerfolg', 'Der Nachschub ist unterbrochen, der Kommandopanzer entkommt.');
  if (held && alive() >= 3) finish('Entscheidender Sieg', 'Kommandopanzer ausgeschaltet, Hauptquartier gehalten.');
  else finish('Knappes Ergebnis', 'Der Kommandopanzer ist ausgeschaltet, der Sektor aber nicht gesichert.');
}
function artillery() {
  const o = op(), t = G.lock || G.enemies.slice().sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0];
  if (!t || o.arty < 1) return;
  o.arty--; persist(); G.shake = 14; sfx('boom');
  for (const e of G.enemies) if (!e.truck && Math.hypot(e.x - t.x, e.y - t.y) < 260) e.hp -= 300;
  G.rings.push({ x: t.x, y: t.y, r: 10, maxR: 260, life: .5, maxLife: .5, col: '#ffae1a' });
}
function checkpointStory() {
  const p = G.player, n = G.spots.filter(s => s.t >= s.need).length + G.trucks.filter(t => t.done).length + Math.floor((G.kills || 0) / 6);
  if (!G.cp) { G.cp = { x: p.x, y: p.y }; G.prog = 0; }
  if (n <= G.prog) return;
  G.prog = n; G.cp = { x: p.x, y: p.y };
  G.perkChoices = [...PERK_LIST].sort(() => Math.random() - .5).slice(0, 3); showPerkMenu();
}
const baseOver = showGameOverMenu, baseWave = spawnWave;
spawnWave = () => { if (G.mode !== 'story') baseWave(); };
showGameOverMenu = () => {
  if (G.mode !== 'story' || !G.cp) return baseOver();
  G.over = false; Object.assign(G.player, { hp: G.player.maxHp, x: G.cp.x, y: G.cp.y });
  G.bullets = []; G.shield = 3; banner('Letzter Kontrollpunkt');
};
function storyStep(dt) {
  const p = G.player, i = G.story, o = op(); G.clock += dt;
  checkpointStory(); if (G.perkChoices) return;
  for (const a of G.allies) {
    if (a.hp <= 0) continue;
    const gx = p.x - 90 - (a.n % 2) * 80, gy = p.y + (a.n - 2) * 70, d = Math.hypot(gx - a.x, gy - a.y);
    if (d > 30) { a.ang = Math.atan2(gy - a.y, gx - a.x); const v = Math.min(d, 150 * dt); a.x += Math.cos(a.ang) * v; a.y += Math.sin(a.ang) * v; resolveWalls(a); }
    if (a.repair) { if (Math.hypot(p.x - a.x, p.y - a.y) < 200) p.hp = Math.min(p.maxHp, p.hp + 4 * dt); }
    else if ((a.cd -= dt) <= 0) {
      const e = G.enemies.find(e => !e.truck && Math.hypot(e.x - a.x, e.y - a.y) < 450);
      if (e) { a.cd = 1.6; const w = Math.atan2(e.y - a.y, e.x - a.x); G.bullets.push({ x: a.x, y: a.y, vx: Math.cos(w) * 600, vy: Math.sin(w) * 600, dmg: 18, fromPlayer: true, r: 4, col: '#4aa8ff', life: .9, hit: [] }); }
    }
    for (const b of G.bullets) if (!b.fromPlayer && b.life > 0 && Math.hypot(b.x - a.x, b.y - a.y) < a.r + b.r) { a.hp -= b.dmg; b.life = 0; }
  }
  for (const s of G.spots) {
    const near = Math.hypot(p.x - s.x, p.y - s.y) < 130;
    if (near && s.t < s.need && (s.t += dt) >= s.need) {
      if (s.id === 'hill') { o.recon = true; banner('Aufklärung gesichert'); }
      if (s.id === 'wreck') { const a = G.allies.find(a => a.hp < a.max); if (a) a.hp = a.max; banner('Panzer gerettet'); }
      if (s.id === 'fuel') { save.credits += 100; banner('Treibstofflager gesichert'); }
      if (s.id === 'exit') {
        const n = 1 + G.allies.filter(a => a.hp > 0 && Math.hypot(a.x - s.x, a.y - s.y) < 450).length;
        if (n < 3) s.t = 0;
        else { const guns = !G.enemies.some(e => e.gun); if (guns) save.credits += 150; finish('Durchbruch geschafft', guns ? 'Beide Geschütze zerstört.' : 'Die Linie ist durchbrochen.'); }
      }
    }
  }
  if (i === 0 && !G.late && G.clock > 240) { G.late = true; wave(3100, 650, 4); cut(SCENES.reinforce); }
  if (i === 1) {
    for (const t of G.trucks) {
      if (t.done) continue;
      if (!G.enemies.includes(t)) { t.done = true; G.lost++; }
      else if (t.hp > t.maxHp * .4) { t.x += 22 * dt; if (t.x > WORLD_W - 80) return finish('Konvoi entkommen', 'Versuche es noch einmal.', false); }
      else if (Math.hypot(p.x - t.x, p.y - t.y) < 110) { t.done = t.got = true; if (t.radio) o.radio = true; G.enemies.splice(G.enemies.indexOf(t), 1); t.radio ? cut(SCENES.radio) : banner('Transporter erbeutet'); }
    }
    const got = G.trucks.filter(t => t.got).length;
    if (G.lost > 2) return finish('Zu viel zerstört', 'Zwei Transporter musst du erbeuten.', false);
    if (G.trucks.every(t => t.done) && got >= 2) { o.supply = got; if (G.clock < 1200) save.credits += 150; finish('Konvoi gestoppt', `${got} Fahrzeuge erbeutet.`); }
  }
  if (i === 2) {
    if (!G.late && G.clock > (o.radio ? 360 : 180)) { G.late = true; wave(2700, 1500, 5, 150); cut(SCENES.reserve); }
    const b = G.boss, hq = G.spots[0];
    if (G.enemies.includes(b) && b.hp < b.maxHp * .15) { b.spd = 0; b.dmg = 0; if (Math.hypot(p.x - b.x, p.y - b.y) < 140) { G.enemies.splice(G.enemies.indexOf(b), 1); save.credits += 250; cut(SCENES.surrender); } }
    G.dead = !G.enemies.includes(b);
    if (G.dead && hq.t >= hq.need) ending(true);
  }
}
const storyUpdate = update, storyHud = drawHUD, flagsDraw = drawFlags;
update = dt => { storyUpdate(dt); if (G?.mode === 'story' && !G.over && !G.paused) storyStep(dt); };
drawFlags = () => {
  if (G.mode !== 'story') return flagsDraw();
  X.save(); X.textAlign = 'center'; X.font = "700 24px 'Barlow Condensed', system-ui"; X.lineWidth = 4;
  for (const s of G.spots) { X.strokeStyle = X.fillStyle = s.t >= s.need ? '#5cd65c' : '#ffae1a'; X.beginPath(); X.arc(s.x, s.y, 130, 0, TAU); X.stroke(); X.fillText(s.label, s.x, s.y - 140); }
  for (const a of G.allies) if (a.hp > 0) {
    const id = a.repair ? 'med_3' : a.n ? 'med_1' : 'hvy_3';
    X.save(); X.translate(a.x, a.y); art(X, a.r, CAMOS.nato.col, id, a.ang, a.ang, 'nato'); X.restore();
    box(a.x - 22, a.y - 34, 44 * a.hp / a.max, 5, '#5cd65c');
  }
  X.restore();
};
drawHUD = () => {
  storyHud();
  if (G?.mode !== 'story') return;
  const hq = G.spots.find(s => s.id === 'hq');
  const info = G.story === 0 ? `Kompanie ${alive()}/6, erreiche den Ausgang` : G.story === 1 ? `Erbeutet ${G.trucks.filter(t => t.got).length}/2` : `HQ ${Math.floor(hq.t)}/300 s, Kommandopanzer ${G.dead ? 'ausgeschaltet' : 'aktiv'}`;
  X.save(); X.textAlign = 'center'; X.fillStyle = '#ffae1a'; X.font = "700 20px 'Barlow Condensed', system-ui"; X.fillText(info, viewW / 2, 62);
  // Wegweiser zum nächsten offenen Ziel
  const t = G.spots.find(s => s.t < s.need) || G.trucks.find(t => !t.done) || G.boss;
  if (t) { const a = Math.atan2(t.y - G.player.y, t.x - G.player.x); X.fillText('◆', viewW / 2 + Math.cos(a) * 110, viewH / 2 + Math.sin(a) * 110); }
  X.restore();
};
// Knöpfe: Artillerie und Rückzug
const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;left:12px;top:60px;z-index:70;display:none;gap:6px;flex-direction:column';
bar.innerHTML = '<button class="btn"></button><button class="btn">Rückzug</button>';
document.body.appendChild(bar);
const [artyBtn, backBtn] = bar.children;
artyBtn.onclick = artillery;
backBtn.onclick = () => G.story === 2 ? ending(G.dead) : finish('Rückzug', 'Die Mission ist gescheitert.', false);
setInterval(() => { const on = G?.mode === 'story' && !G.over && !G.paused; bar.style.display = on ? 'flex' : 'none'; if (on) artyBtn.textContent = `Artillerie (${op().arty})`; }, 250);


// ZWISCHENSEQUENZEN: [Bild, Sprecher, Text]
const SCENES = {
  intro: [['map', 'Lagebericht', 'Spätherbst an der Grenze. Der Gegner sammelt seine Panzer für einen Gegenangriff.'], ['convoy', 'Aufklärung', 'Treibstoff und Munition rollen über die Stadt Karskow an die Front.'], ['tanks', 'Oberst Brandt', 'Kommandant, Ihre Kompanie bricht durch, kappt den Nachschub und nimmt das Hauptquartier.']],
  pre: [[['tanks', 'Feldwebel Kaya', 'Sechs Panzer, vollgetankt. Vor uns liegen Geschütze und Straßensperren.']],
    [['convoy', 'Aufklärung', 'Der Konvoi ist unterwegs. Ein blauer Wagen führt ihn: der Funkwagen.']],
    [['city', 'Oberst Brandt', 'Der Morgen graut über Karskow. Ihr Kommandopanzer wartet. Bringen Sie es zu Ende.']]],
  post: [[['fire', 'Feldwebel Kaya', 'Die Linie ist offen! Aber hören Sie das? Motoren auf der Landstraße.']],
    [['city', 'Oberst Brandt', 'Ohne Nachschub sitzen sie in Karskow fest. Jetzt oder nie.']]],
  reinforce: [['convoy', 'Feldwebel Kaya', 'Verstärkung von Osten! Wir müssen zum Ausgang!']],
  radio: [['radio', 'Funker Sommer', 'Funkwagen gesichert. Wir kennen ihre Frequenzen und die Position des Kommandopanzers.']],
  reserve: [['city', 'Funker Sommer', 'Ihre Reserve ist da! Alle Geschütze bereit!']],
  surrender: [['radio', 'Gegnerischer Kommandant', 'Feuer einstellen. Meine Ketten sind zerstört. Ich ergebe mich.']],
  lost: [['fire', 'Oberst Brandt', 'Zurückziehen und neu formieren. Wir versuchen es noch einmal.']],
  end: {
    'Entscheidender Sieg': [['city', 'Oberst Brandt', 'Karskow ist unser. Der Gegenangriff findet nicht statt.'], ['tanks', 'Feldwebel Kaya', 'Motoren aus, Leute. Wir haben es geschafft.']],
    'Knappes Ergebnis': [['fire', 'Oberst Brandt', 'Ihr Kommandant ist geschlagen, doch um die Stadt wird weiter gekämpft.']],
    'Teilerfolg': [['convoy', 'Funker Sommer', 'Der Kommandopanzer ist entkommen. Wir sehen ihn wieder.']]
  }
};
function cut(scenes) {
  if (!scenes) return;
  document.getElementById('cut')?.remove();
  const run = G && !G.paused && !G.over ? G : null; if (run) run.paused = true;
  const SOUND = { map: 'TAP TAP!', tanks: 'BRUMMM!', convoy: 'RATTER!', city: 'WUMMM!', fire: 'KRAWUMM!', radio: 'KRRZZT!' };
  // Einzelne Funksprüche bekommen davor ein Action-Panel
  const list = scenes.length === 1 ? [[scenes[0][0], '', ''], scenes[0]] : scenes;
  const scene = (a, who) => `<image href="${comicImage(a, who)}" width="320" height="200"/><rect width="320" height="200" fill="url(#dots)"/>`;
  const d = document.createElement('div'); d.id = 'cut';
  d.style.cssText = 'position:fixed;inset:0;z-index:500;background:#1a1712;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:10px';
  d.innerHTML = '<style>#cut .page{margin:auto;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;background:#fdf6e3;padding:10px;max-width:900px}#cut .pn{position:relative;width:min(420px,100%,75vh);border:4px solid #111;color:#111;font:700 16px "Comic Sans MS","Comic Neue","Chalkboard SE",cursive;animation:pop .25s}#cut svg{display:block;width:100%}#cut .bub{position:relative;margin:6px;padding:8px 12px;background:#fff;border:3px solid #111;border-radius:18px}#cut .bub:before{content:"";position:absolute;left:44px;top:-13px;border:6px solid transparent;border-bottom-color:#111}#cut .snd{position:absolute;right:8px;top:8px;transform:rotate(-8deg);font:900 30px Impact,sans-serif;color:#ffd23f;-webkit-text-stroke:2px #111}@keyframes pop{from{transform:scale(.6);opacity:0}}</style><div class="page"><svg width="0" height="0" style="position:absolute"><defs><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.8" fill="#0003"/></pattern></defs></svg></div><div style="display:flex;gap:8px;justify-content:center;position:sticky;bottom:0"><button class="btn primary">Weiter</button><button class="btn">Überspringen</button></div>';
  document.body.appendChild(d);
  const page = d.querySelector('.page'), [next, skip] = d.querySelectorAll('button');
  let n = 0;
  const add = () => {
    const [a, who, text] = list[n++], p = document.createElement('div'); p.className = 'pn';
    p.innerHTML = `<svg viewBox="0 0 320 200">${scene(a, who)}</svg>${!who || n === 1 ? `<span class="snd">${SOUND[a]}</span>` : ''}${who ? `<div class="bub"><small>${who}:</small><br>${text}</div>` : ''}`;
    page.appendChild(p); p.scrollIntoView({ block: 'nearest' });
  };
  const close = () => { d.remove(); if (run) run.paused = false; };
  next.onclick = () => n < list.length ? add() : close();
  skip.onclick = close;
  add();
}

// ONLINE-PROFIL: eigene Panzer, Münzen und Ausbauten; dieselbe Werkstatt wie offline
const KEYS = ['credits', 'gold', 'tank', 'camo', 'tune', 'tup', 'up', 'st', 'unlockedTanks', 'unlockedCamos'];
const NEED = { scout_1: 0, scout_5: 500, med_1: 1500, med_3: 3000, hvy_3: 5000, hvy_5: 8000, spc_3: 12000, spc_4: 18000 };
const pick = () => Object.fromEntries(KEYS.map(k => [k, save[k]]));
let offlineData = null;
const basePersist = persist;
persist = () => {
  if (!offlineData) return basePersist();
  const cur = pick(); Object.assign(save, offlineData); save.online = cur; basePersist(); Object.assign(save, cur);
};
function enterOnline() {
  if (offlineData) return;
  offlineData = pick(); window.ppOnline = true;
  const xp = save.onlineXp || 0;
  Object.assign(save, { credits: 0, gold: 0, tank: 'scout_1', camo: 'standard', tune: {}, tup: {}, unlockedCamos: ['standard'], ...save.online,
    up: {}, st: { wave: Math.floor(xp / 500), bosses: Math.floor(xp / 3000), kills: 0, waves: 0, rounds: 0 },
    unlockedTanks: Object.keys(NEED).filter(id => xp >= NEED[id]) });
}
function leaveOnline() {
  if (!offlineData) return;
  save.online = pick(); Object.assign(save, offlineData); offlineData = null; window.ppOnline = false; basePersist();
}
const baseStart = startGame, baseMenu = menu;
startGame = mode => { if (mode === 'online' || mode === 'team') enterOnline(); else leaveOnline(); baseStart(mode); };
menu = (...args) => { leaveOnline(); return baseMenu(...args); };
function workshop() {
  const xp = save.onlineXp || 0, cur = save.online?.tank || 'scout_1';
  const d = overlay(`<h2>Online-Werkstatt</h2><p>${xp} Online-EP. Panzer schaltest du nur durch Erfolge online frei.</p>`
    + Object.keys(NEED).map(id => `<button class="btn ${id === cur ? 'primary' : ''}" data-t="${id}" ${xp < NEED[id] ? 'disabled style="opacity:.4"' : ''}>${tankName(id)} · Level ${save.onlineLv?.[id] || 1}${xp < NEED[id] ? ` (ab ${NEED[id]} EP)` : ''}</button>`).join(''));
  d.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { d.remove(); enterOnline(); save.tank = b.dataset.t; persist(); openGarage(); });
}

// Comicbild: Karte, Panzer und Fahrer so wie im Gefecht
const grounds = {};
function comicImage(a, who) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 400;
  const g = c.getContext('2d'), map = { map: 0, tanks: 0, convoy: 1, city: 3, fire: 4, radio: 2 }[a];
  g.drawImage(grounds[map] ||= buildGround(MAPS[map]), 300, 300, 640, 400, 0, 0, 640, 400);
  const tank = (x, y, id, camo, ang, r = 42) => { g.save(); g.translate(x, y); art(g, r, CAMOS[camo].col, id, ang, ang, camo, id === save.tank ? tuneOf(id) : {}); g.restore(); };
  const boom = (x, y, r) => [['#d63a30', 1], ['#ffae1a', .65], ['#fff3b0', .3]].forEach(([col, k]) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 18; i++) { const q = i * .349, d = r * k * (i % 2 ? .6 : 1.2); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); } g.fill(); });
  const own = camoOf(save.tank);
  if (a === 'tanks') { tank(250, 110, 'med_1', 'nato', 0); tank(420, 210, save.tank, own, 0, 58); tank(250, 310, 'med_3', 'nato', 0); }
  if (a === 'convoy') for (let i = 0; i < 3; i++) tank(150 + i * 180, 200, i === 2 ? 'spc_3' : 'med_3', i === 2 ? 'arctic' : 'desert', 0);
  if (a === 'city') { g.fillStyle = '#4a4650'; for (const [x, y] of [[40, 40], [230, 30], [480, 50], [520, 280]]) g.fillRect(x, y, 100, 90); tank(380, 210, 'hvy_5', 'carbon', 3.1, 64); tank(150, 310, save.tank, own, -.5); }
  if (a === 'fire') { boom(430, 150, 90); tank(220, 260, save.tank, own, -.55, 58); boom(130, 90, 45); }
  if (a === 'radio') { tank(400, 220, 'spc_3', 'arctic', 3.14, 58); g.strokeStyle = '#4aa8ff'; g.lineWidth = 6; for (const r of [60, 100, 140]) { g.beginPath(); g.arc(400, 220, r, 0, TAU); g.stroke(); } }
  if (a === 'map') { g.setLineDash([22, 14]); g.strokeStyle = '#c0271d'; g.lineWidth = 12; g.beginPath(); g.moveTo(90, 320); g.quadraticCurveTo(260, 60, 520, 120); g.stroke(); tank(90, 320, save.tank, own, -.8); tank(530, 120, 'hvy_5', 'carbon', 2.5); }
  if (who) {
    const foe = who.startsWith('Gegner'), mine = save.driver;
    save.driver = { hat: who.startsWith('Oberst') ? 'Kappe' : who.includes('Funker') ? 'Kopfhörer' : 'Helm', hatColor: foe ? '#8d3027' : '#4f6b34', skin: '#e0ac7e', shirt: foe ? '#5a1f1a' : '#5c6b3a', extra: foe ? 'Bart' : 'Brille' };
    g.fillStyle = '#fdf6e3'; g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.arc(90, 300, 82, 0, TAU); g.fill(); g.stroke();
    g.save(); g.translate(90, 300); g.rotate(Math.PI / 2); driver(g, 150, 0); g.restore();
    save.driver = mine;
  }
  return c.toDataURL();
}
// Lobby: der gewählte Panzer dreht sich auf einem Podest
let lobbyAng = 0;
function lobbyLoop() {
  const c = document.getElementById('lobbyTank');
  if (c && !G) {
    const g = c.getContext('2d'), id = save.tank, camo = camoOf(id);
    lobbyAng += .008; g.clearRect(0, 0, 320, 300);
    g.fillStyle = '#0008'; g.beginPath(); g.ellipse(160, 180, 150, 80, 0, 0, TAU); g.fill();
    g.strokeStyle = '#ffae1a'; g.lineWidth = 4; g.stroke();
    g.save(); g.translate(160, 160); g.scale(1, .65); art(g, 62, CAMOS[camo].col, id, lobbyAng, lobbyAng, camo, tuneOf(id)); g.restore();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = "700 24px 'Barlow Condensed', system-ui"; g.fillText(tankName(id), 160, 290);
  }
  requestAnimationFrame(lobbyLoop);
}
lobbyLoop();
