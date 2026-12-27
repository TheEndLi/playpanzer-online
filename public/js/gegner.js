'use strict';
  // Überleben: Stärke aus Panzer, Upgrades, Panzerlevel, Prestige, Shop und Spielerlevel (Anfänger = 1)
  function threat() {
    const d = TANKS[save.tank], base = TANKS.scout_1, dps = x => x.dmg * x.rof * x.multi;
    const tank = Math.pow(Math.sqrt(d.hp / base.hp * dps(d) / dps(base)), .6);
    const ups = Math.min(2, Object.keys(UPS).reduce((a, k) => a + lv(k), 0) / 100);
    const boosts = Object.values(save.boosts || {}).reduce((a, b) => a + b, 0) / 9;
    return Math.min(25, tank * (1 + 1.2 * ups) * (1 + .01 * (tankLv(save.tank) - 1)) * (1 + .08 * prOf(save.tank)) * (1 + .3 * boosts) * (1 + .008 * (pLevel() - 1)));
  }
  function spawnBot(isBoss = false) {
    const edge = (Math.random() * 4) | 0;
    let x = 90, y = 90;
    if (edge === 0) { x = 90 + Math.random() * (WORLD_W - 180); y = 70; }
    else if (edge === 1) { x = WORLD_W - 70; y = 90 + Math.random() * (WORLD_H - 180); }
    else if (edge === 2) { x = 90 + Math.random() * (WORLD_W - 180); y = WORLD_H - 70; }
    else { x = 70; y = 90 + Math.random() * (WORLD_H - 180); }

    const tpl = isBoss ? BOT_TYPES[8] : pickBotType();
    const scale = 1 + (G.wave - 1) * 0.12;
    const ramp = G.mode === 'survival' && !isBoss;
    const surv = G.mode === 'survival', T = surv ? threat() : 1;
    const w = G.wave - 1;
    if (ramp && !G.told) { G.told = true; if (T > 1.15) banner(`Gegnerstärke x${T.toFixed(1)}`, 3); }
    // Bosse wachsen bei starken Spielern deutlich stärker als normale Bots
    const bossT = T * (1 + Math.min(1.5, (T - 1) * .5));
    const hp = (isBoss ? 680 : tpl.hp) * (ramp ? 0.6 + w * 0.08 : scale) * (isBoss ? bossT : T);
    const spdMult = ramp ? Math.min(1.25, 0.65 + w * 0.035) : 1;
    const rofMult = ramp ? Math.min(1.4, 0.5 + w * 0.06) : 1;
    G.enemies.push({
      x, y, r: isBoss ? 38 : tpl.r, ang: 0, tur: 0,
      hp, maxHp: hp, spd: (isBoss ? 115 : tpl.spd) * spdMult, rof: tpl.rof * rofMult, cd: 0.7 + Math.random() * 1.2,
      dmg: (isBoss ? 24 : tpl.dmg) * (ramp ? 0.3 + w * 0.07 : 1 + w * 0.06) * Math.min(4, Math.sqrt(T)) * (isBoss && T > 1 ? 1.3 : 1),
      look: isBoss ? undefined : tpl.look, type: tpl.id, ai: tpl.ai, col: isBoss ? '#b82822' : tpl.col, isBoss
    });
    if (!isBoss && tpl.look === 'turret') { const e = G.enemies[G.enemies.length - 1]; for (let k = 0; k < 30; k++) { const tx = 120 + Math.random() * (WORLD_W - 240), ty = 120 + Math.random() * (WORLD_H - 240); if (!pointInWalls(tx, ty, e.r) && Math.hypot(tx - G.player.x, ty - G.player.y) > 380) { e.x = tx; e.y = ty; break; } } }
    { const e = G.enemies[G.enemies.length - 1]; e.hp = e.maxHp = e.maxHp * diff()[2]; e.dmg *= diff()[2]; }
    if (isBoss) {
      const open = BOSSES.findIndex((_, i) => !beaten().includes(i));
      const n = G.mode === 'survival' && open >= 0 ? open : (save.bossN || 0) % BOSSES.length, b = BOSSES[n], e = G.enemies[G.enemies.length - 1];
      save.bossN = n + 1; G.bossName = b ? b[0] : '';
      if (G.mode === 'survival') e.dmg *= Math.min(1, 0.5 + G.wave * 0.05);
      if (b) { e.kind = n; e.col = b[1]; e.hp = e.maxHp = e.maxHp * b[2]; e.skillCd = 3; }
    }
  }

  function spawnWave() {
    if (G.mode === 'survival') banner(G.wave % 5 === 0 ? `Welle ${G.wave}: Boss!` : `Welle ${G.wave}: ${3 + G.wave * 3} Gegner`, 2.5);
    const maxActive = maxActiveBots();
    if (G.mode === 'bossrush') {
      G.bossBanner = 2.4;
      spawnBot(true);
      while (G.enemies.length < maxActive) spawnBot(false);
      return;
    }
    if (G.mode === 'survival' && G.wave % 5 === 0) {
      G.bossBanner = 2.6;
      spawnBot(true);
    }
    if (G.mode === 'survival') {
      G.toSpawn = 3 + G.wave * 3;   // Welle 1: 6 Gegner, danach je 3 mehr
      G.toDrone = Math.min(20, G.wave - 1); G.droneT = 3;  // Drohnen: jede Welle eine mehr
      while (G.toSpawn > 0 && G.enemies.length < maxActive) { spawnBot(false); G.toSpawn--; }
      return;
    }
    while (G.enemies.length < maxActive) spawnBot(false);
  }

  function pointInWalls(x, y, r) {
    for (const w of G.walls) if (x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) return true;
    return false;
  }
  function resolveWalls(ent) {
    ent.x = Math.max(ent.r, Math.min(WORLD_W - ent.r, ent.x));
    ent.y = Math.max(ent.r, Math.min(WORLD_H - ent.r, ent.y));
    for (const w of G.walls) {
      const cx = Math.max(w.x, Math.min(ent.x, w.x + w.w)), cy = Math.max(w.y, Math.min(ent.y, w.y + w.h));
      const dx = ent.x - cx, dy = ent.y - cy, d = Math.hypot(dx, dy);
      if (d < ent.r && d > 0.0001) { ent.x += (dx / d) * (ent.r - d); ent.y += (dy / d) * (ent.r - d); }
    }
  }

  function areaBlast(x, y, radius, damage, col, hitPlayer) {
    G.rings.push({ x, y, r: 8, maxR: radius, life: 0.32, maxLife: 0.32, col });
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * TAU, s = 40 + Math.random() * 200;
      G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 3 + Math.random() * 4, life: 0.28 + Math.random() * 0.22, maxLife: 0.5, col });
    }
    for (const o of G.barrels) if (!o.dead && o.fuse <= 0 && Math.hypot(o.x - x, o.y - y) < radius) o.fuse = 0.14 + Math.random() * 0.12;
    for (const e of G.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < radius * (G.player.blast || 1) + e.r) { e.hp -= damage * (1 - Math.min(0.65, d / (radius + e.r))); G.score += 10; }
    }
    if (hitPlayer) {
      const dp = Math.hypot(G.player.x - x, G.player.y - y);
      if (dp < radius * 0.65) G.player.hp -= 10 * (1 - dp / (radius * 0.65));
    }
  }

  function explodeBarrel(b) {
    if (b.dead) return;
    b.dead = true;
    G.chain++; G.chainTimer = 1.8;
    G.shake = Math.min(22, G.shake + 9);
    sfx('boom');
    const mult = G.player.boomMult;
    areaBlast(b.x, b.y, 165 * mult, 130 * mult, '#ffae1a', true);
    const cBonus = 7 * Math.min(4, G.chain);
    G.earned += cBonus; save.credits += cBonus;
  }

  // --- UPDATE ---
  function update(dt) {
    if (!G || G.paused || G.over || G.perkChoices) return;
    const p = G.player, base = TANKS[save.tank] || TANKS.scout_1, gunT = partOf(save.tank, 'gunType');
    const spec = { ...base, multi: gunT.multi || base.multi, spread: gunT.spread || base.spread, pierce: gunT.pierce ?? base.pierce, blastR: gunT.blastR ?? base.blastR, wep: gunT.wep || base.wep };

    
    if (G.chainTimer > 0) { G.chainTimer -= dt; if (G.chainTimer <= 0) G.chain = 0; }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 38);
    if (G.recoil > 0) G.recoil = Math.max(0, G.recoil - dt * 32);
    if (G.muzzle > 0) G.muzzle = Math.max(0, G.muzzle - dt * 10);
    if (G.bossBanner > 0) G.bossBanner -= dt;

    const hp0 = G.player.hp;
    excite(dt);
    updateItems(dt);
    G.cool = Math.max(0, (G.cool || 0) - dt); G.shield = Math.max(0, (G.shield || 0) - dt);
    if (G.buff && (G.buff.t -= dt) <= 0) G.buff = null;
    if (G.smoke) G.smoke.t -= dt;
    let mx = 0, my = 0;
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (sticks.move) {
      const dx = sticks.move.x - sticks.move.ox, dy = sticks.move.y - sticks.move.oy, d = Math.hypot(dx, dy);
      if (d > 8) { mx = dx / Math.max(d, 40); my = dy / Math.max(d, 40); }
    }
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    G.frost = Math.max(0, (G.frost || 0) - dt);
    drive(p, spec, mx, my, G.frost > 0 ? dt * .5 : dt);
    resolveWalls(p);

    G.camX += (p.x + Math.cos(p.tur) * 70 - G.camX) * Math.min(1, dt * 5);
    G.camY += (p.y + Math.sin(p.tur) * 70 - G.camY) * Math.min(1, dt * 8);

    let firing = mouse.down || keys[' '];
    const oldTur = p.tur;
    if (sticks.aim) {
      const dx = sticks.aim.x - sticks.aim.ox, dy = sticks.aim.y - sticks.aim.oy;
      if (Math.hypot(dx, dy) > 10) { p.tur = Math.atan2(dy, dx); firing = true; }
    } else {
      if (TOUCH) {
        // Handy: ohne rechten Stick dreht der Turm zum nächsten sichtbaren Gegner
        const near = G.enemies.filter(e => sees(p, e)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        p.tur = near ? Math.atan2(near.y - p.y, near.x - p.x) : p.ang;
        if (touchFire) firing = true;
      } else p.tur = Math.atan2((mouse.y - viewH / 2) / zoom() + G.camY - p.y, (mouse.x - viewW / 2) / zoom() + G.camX - p.x);
    }

    // Zielhilfe: rastet auf den nächsten Gegner im Zielkegel ein
    G.lock = null;
    let best = 0.3;
    for (const e of opt('aim') ? G.enemies : []) {
      const dx = e.x - p.x, dy = e.y - p.y;
      if (Math.hypot(dx, dy) > 700) continue;
      const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.tur), Math.cos(Math.atan2(dy, dx) - p.tur)));
      if (diff < best) { best = diff; G.lock = e; }
    }
    if (G.lock) p.tur = Math.atan2(G.lock.y - p.y, G.lock.x - p.x);
    p.tur = turnTo(oldTur, p.tur, TURN[spec.cat] * 2.2 * (G.trav || 1) * dt);
    trails(dt);

    p.cd -= dt;
    if (firing && p.cd <= 0) {
      p.cd = 1 / (p.rof * p.rofMult * (G.buff?.rof || 1));
      if (luck('reload', .03)) p.cd *= .25;
      G.recoil = 14; G.muzzle = 1;
      const count = spec.multi + p.bonusShots + (luck('double', .08) ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const a = p.tur + (i - (count - 1) / 2) * spec.spread;
        G.bullets.push({
          x: p.x + Math.cos(a) * (p.r + 12), y: p.y + Math.sin(a) * (p.r + 12),
          vx: Math.cos(a) * p.bspd, vy: Math.sin(a) * p.bspd,
          dmg: p.dmg, fromPlayer: true, r: spec.wep === 'rail' ? 4.5 : 5.5,
          col: spec.accent, life: (spec.wep === 'rail' ? 0.9 : 1.5) * p.range,
          pierce: spec.pierce + (luck('pierce', .08) ? 1 : 0), blastR: (luck('ammo', .05) ? Math.max(70, spec.blastR) : spec.blastR) * p.boomMult, hit: [], rail: spec.wep === 'rail'
        });
      }
      sfx(spec.wep === 'rail' ? 'rail' : 'shoot');
    }

    for (const b of G.barrels) if (!b.dead && b.fuse > 0) { b.fuse -= dt; if (b.fuse <= 0) explodeBarrel(b); }
    G.barrels = G.barrels.filter(b => !b.dead);
    // Spieler-Tempo messen, Deckung prüfen (Schießen verrät dich kurz)
    const pv = { x: (p.x - (p.px ?? p.x)) / (dt || 1), y: (p.y - (p.py ?? p.y)) / (dt || 1) };
    p.px = p.x; p.py = p.y;
    if (G.bullets.some(b => b.fromPlayer && Math.hypot(b.x - p.x, b.y - p.y) < 110)) p.reveal = 1.2;
    else p.reveal = Math.max(0, (p.reveal || 0) - dt);
    const covered = inBush(p) && !p.reveal;

    // 10 Bot-Archetypen KI
    if (G.alert) G.alert.t -= dt;
    for (const e of G.enemies) {
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.tur = Math.atan2(dy, dx);
      if (e.drone) {
        if (e.stun > 0) { e.stun -= dt; continue; }
        const a = Math.atan2(dy, dx) + (d < 190 ? 1.6 : 0);
        e.x += Math.cos(a) * e.spd * dt; e.y += Math.sin(a) * e.spd * dt; e.ang = a; e.cd -= dt;
        if (e.cd <= 0 && d < 330) { e.cd = 2; G.bullets.push({ x: e.x, y: e.y, vx: dx / d * 300, vy: dy / d * 300, dmg: e.dmg, fromPlayer: false, r: 4, col: '#ff7bd0', life: 1.4 }); }
        continue;
      }
      const hidden = (G.smoke && G.smoke.t > 0 && Math.hypot(p.x - G.smoke.x, p.y - G.smoke.y) < 160) || (covered && d > 130);
      const flies = e.look === 'heli', visible = !hidden && (flies || sees(e, p));
      if (e.stun > 0) { e.stun -= dt; continue; }
      if (e.kind != null && !hidden) bossSkill(e, dt);
      if (e.isBoss) rage(e, dt);
      if (e.gold && flee(e, dt)) continue;
      e.side = e.side || (Math.random() < .5 ? 1 : -1);
      if (Math.random() < dt * .4) e.side *= -1;
      let moveAng = e.tur;
      // Gedächtnis und Funk: sieht ein Bot dich, erfahren es die anderen
      if (visible) { e.last = { x: p.x, y: p.y }; G.alert = { x: p.x, y: p.y, t: 4 }; }
      else if (!e.last && G.alert?.t > 0) e.last = { x: G.alert.x, y: G.alert.y };
      if (!visible && e.last && Math.hypot(e.last.x - e.x, e.last.y - e.y) < 60) e.last = null;
      if (!visible) moveAng = e.last ? Math.atan2(e.last.y - e.y, e.last.x - e.x) : e.ang + e.side * dt;
      else if (e.ai !== 'kamikaze' && visible) {
        if (e.hp < e.maxHp * .3 && !e.isBoss) moveAng = e.tur + Math.PI + e.side * .6;          // Rückzug
        else if (d < 220) moveAng = e.tur + e.side * 2.1;
        else if (d < 460) moveAng = e.tur + e.side * (e.ai === 'flank' ? 1.1 : 1.55);            // umkreisen
      }
      // Ab Welle 3 umzingeln die Bots den Spieler aus verschiedenen Richtungen
      e.slot = e.slot ?? Math.random() * TAU;
      if (visible && e.ai !== 'kamikaze' && d > 320 && (G.mode !== 'survival' || G.wave >= 3))
        moveAng = Math.atan2(p.y + Math.sin(e.slot) * 260 - e.y, p.x + Math.cos(e.slot) * 260 - e.x);
      // Angeschlagene Bots ziehen sich in den nächsten Busch zurück
      if (e.hp < e.maxHp * .3 && !e.isBoss && e.ai !== 'kamikaze') {
        const b = (G.bushes || []).filter(b => Math.hypot(b.x - p.x, b.y - p.y) > 250).sort((a, c) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(c.x - e.x, c.y - e.y))[0];
        if (b && Math.hypot(b.x - e.x, b.y - e.y) > 20) moveAng = Math.atan2(b.y - e.y, b.x - e.x);
      }
      // Geschossen ausweichen
      const danger = G.bullets.find(b => b.fromPlayer && Math.hypot(b.x - e.x, b.y - e.y) < 240 && (e.x - b.x) * b.vx + (e.y - b.y) * b.vy > 0);
      if (danger && e.ai !== 'kamikaze' && (G.mode !== 'survival' || G.wave >= 2)) moveAng = Math.atan2(danger.vy, danger.vx) + e.side * Math.PI / 2;
      if (!flies) moveAng = steer(e, moveAng);
      e.x += Math.cos(moveAng) * e.spd * 0.45 * dt;
      e.y += Math.sin(moveAng) * e.spd * 0.45 * dt;
      e.ang = moveAng;
      if (flies) { e.x = Math.max(e.r, Math.min(WORLD_W - e.r, e.x)); e.y = Math.max(e.r, Math.min(WORLD_H - e.r, e.y)); } else if (e.look !== 'turret') resolveWalls(e);

      if (e.ai === 'kamikaze' && d < e.r + p.r + 14) {
        p.hp -= e.dmg; e.hp = 0; areaBlast(e.x, e.y, 120, 40, '#ff5500', false); sfx('boom'); continue;
      }
      e.cd -= dt;
      if (e.cd <= 0 && d < 760 && visible) {
        const fly = d / (e.ai === 'rail' ? 780 : 390), skill = G.mode === 'survival' ? Math.max(0, Math.min(1, (G.wave - 2) * .2)) : 1;
        e.tur = Math.atan2(p.y + pv.y * fly * skill - e.y, p.x + pv.x * fly * skill - e.x);
        e.cd = (1 / e.rof) * (G.mode === 'survival' ? Math.max(.6, 1 - Math.max(0, G.wave - 2) * .04) : .75);
        if (e.ai === 'volley' || e.isBoss) {
          for (let k = -2; k <= 2; k++) {
            const a = e.tur + k * 0.2;
            G.bullets.push({ x: e.x + Math.cos(a) * (e.r + 8), y: e.y + Math.sin(a) * (e.r + 8), vx: Math.cos(a) * 350, vy: Math.sin(a) * 350, dmg: e.dmg, fromPlayer: false, r: 6, col: '#ff5e57', life: 2.2 });
          }
        } else {
          G.bullets.push({ x: e.x + Math.cos(e.tur) * (e.r + 8), y: e.y + Math.sin(e.tur) * (e.r + 8), vx: Math.cos(e.tur) * (e.ai === 'rail' ? 780 : 390), vy: Math.sin(e.tur) * (e.ai === 'rail' ? 780 : 390), dmg: e.dmg, fromPlayer: false, r: 5, col: '#ff5e57', life: 2.0 });
        }
      }
    }

    for (const bl of G.bullets) {
      bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt;
      if (bl.x < 0 || bl.x > WORLD_W || bl.y < 0 || bl.y > WORLD_H || pointInWalls(bl.x, bl.y, bl.r)) {
        if (bl.blastR > 0) areaBlast(bl.x, bl.y, bl.blastR, bl.dmg * 0.55, bl.col, false);
        bl.life = 0; continue;
      }
      for (const b of G.barrels) if (!b.dead && Math.hypot(bl.x - b.x, bl.y - b.y) < b.r + bl.r) { b.fuse = 0.05; if (!bl.rail) bl.life = 0; break; }
      if (bl.fromPlayer) {
        for (const e of G.enemies) {
          if (bl.hit && bl.hit.includes(e)) continue;
          if (Math.hypot(bl.x - e.x, bl.y - e.y) < e.r + bl.r) {
            e.hp -= hitDamage(e, bl.dmg);
            if (p.vamp > 0) p.hp = Math.min(p.maxHp, p.hp + p.vamp);
            if (bl.blastR > 0) areaBlast(bl.x, bl.y, bl.blastR, bl.dmg * 0.55, bl.col, false);
            if (bl.pierce > 0) { bl.pierce--; bl.hit.push(e); } else { bl.life = 0; break; }
          }
        }
      } else if (Math.hypot(bl.x - p.x, bl.y - p.y) < p.r + bl.r) {
        if (save.vib !== false) navigator.vibrate?.(40); p.hp -= bl.dmg; bl.life = 0; G.hurtDir = Math.atan2(-bl.vy, -bl.vx); G.shake = Math.min(14, G.shake + 4);
      }
    }
    G.bullets = G.bullets.filter(b => b.life > 0);

    if (G.shield > 0) p.hp = Math.max(p.hp, hp0);
    else if (G.dr && p.hp < hp0) p.hp = hp0 - (hp0 - p.hp) * (1 - G.dr);
    G.nums = (G.nums || []).filter(n => (n.life -= dt) > 0);
    for (const o of [p, ...G.enemies]) {
      const lost = (o.seenHp ?? o.maxHp) - o.hp;
      if (lost >= 1) {
        G.nums.push({ x: o.x + (Math.random() - 0.5) * 24, y: o.y - o.r, v: Math.round(lost), me: o === p, life: 0.8 });
        if (o === p) { G.hurt = 0.6; if (TOUCH && opt('shake')) navigator.vibrate?.(30); } else o.flash = 0.1;
      }
      o.seenHp = o.hp;
      if (o.flash > 0) o.flash -= dt;
    }
    G.hurt = Math.max(0, (G.hurt || 0) - dt);
    if (G.hurt === 0) G.hurtDir = null;

    const alive = [];
    for (const e of G.enemies) {
      if (e.gone) continue;
      if (e.hp <= 0) {
        const pts = e.isBoss ? 500 : 65 + G.wave * 10;
        const cr = (e.isBoss ? 300 : e.drone ? 8 : 10 + Math.min(25, Math.round(e.maxHp / 20))) * diff()[3];
        count('kills'); if (e.isBoss) count('bosses'); addXp(e.isBoss ? 250 : 10);
        if (e.isBoss && G.mode === 'survival' && e.kind != null && !beaten().includes(e.kind)) { save.beaten = [...beaten(), e.kind]; persist(); if (rushOpen()) banner('Boss-Rush freigeschaltet!', 4); }
        loot(e, Math.round(cr * (1 + 0.25 * (save.boosts.income || 0))));
        G.score += pts;
        G.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, r: e.r, life: 0.35, maxLife: 0.35, col: e.col });
        sfx('boom');
      } else alive.push(e);
    }
    G.enemies = alive;

    for (const pt of G.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
    G.particles = G.particles.filter(pt => pt.life > 0);
    for (const rg of G.rings) { rg.life -= dt; rg.r = rg.maxR * (1 - rg.life / rg.maxLife); }
    G.rings = G.rings.filter(rg => rg.life > 0);

    if (p.hp < hp0) G.hit = true;
    if (G.score > save.best) save.best = G.score;
    // Persistenz nicht in jedem Frame: regelmäßiges Autosave schont Speicher und Laufzeit.
    G.saveTimer = (G.saveTimer || 0) + dt;
    if (G.saveTimer >= 3) { persist(); G.saveTimer = 0; }

    if (p.hp <= 0) { p.hp = 0; G.over = true; showGameOverMenu(); return; }
    const maxActive = maxActiveBots();
    if (G.mode === 'survival') {
      if (G.toDrone > 0 && (G.droneT -= dt) <= 0) { G.droneT = 2.2; G.toDrone--; spawnDrone(); }
      if (G.toSpawn > 0 && G.enemies.filter(e => !e.drone).length < maxActive) { spawnBot(false); G.toSpawn--; }
      else if (G.toSpawn === 0 && G.toDrone === 0 && G.enemies.length === 0) {
        waveDone(); G.shield = Math.max(G.shield || 0, .6 * lv('plate'));
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * .25);
        G.wave++;
        checkpoint(() => { G.perkChoices = [...PERK_LIST].sort(() => Math.random() - 0.5).slice(0, 3); showPerkMenu(); });
      }
    } else if (G.mode !== 'story' && G.enemies.length < maxActive) {
      if (G.mode === 'bossrush' && G.enemies.length === 0) { waveDone(); G.shield = Math.max(G.shield || 0, .6 * lv('plate')); G.wave++; checkpoint(spawnWave); }
      else spawnBot(false);
    }
  }

