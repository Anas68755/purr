/* Shadowrise simulation (no DOM). Deterministic for a given seed + inputs. */
(function (root) {
  'use strict';
  const D = (typeof require !== 'undefined' && typeof module !== 'undefined') ? require('./data.js') : root.SR_DATA;
  const TAU = Math.PI * 2, PR = 5;                   // player radius
  const NOVA_MAX = 50, DASH_CD = 2.2, DASH_T = 0.18, DASH_SPEED = 330;

  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const xpNeed = l => Math.floor(3 + 3 * l + 0.3 * l * l);
  const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

  class Sim {
    constructor(opts) {
      opts = opts || {};
      const meta = this.meta = Object.assign({ hp: 0, might: 0, speed: 0, xp: 0, magnet: 0, greed: 0, reroll: 0, revive: 0 }, opts.meta);
      this.seed = opts.seed === undefined ? (Math.random() * 4294967296) >>> 0 : opts.seed;
      this.rand = mulberry32(this.seed);
      this.daily = !!opts.daily; this.viewHW = opts.viewHW || 320; this.viewHH = opts.viewHH || 180; this.viewR = Math.hypot(this.viewHW, this.viewHH); this.god = !!opts.god;
      this.t = 0; this.stage = opts.stage || 0; this.stageT = 0; this.state = 'play'; this.clearT = 0;
      this.nextId = 1; this.events = [];
      this.kills = 0; this.soulsF = 0; this.level = 1; this.xp = 0; this.pending = 0; this.choices = null; this.chestPending = 0;
      this.nova = 0; this.dashes = 0; this.rerolls = 1 + meta.reroll; this.revives = meta.revive;
      this.p = { x: 0, y: 0, vx: 0, vy: 0, hp: 100, maxHp: 100, face: 1, aimX: 1, aimY: 0, inv: 0, dashT: 0, dashCd: 0, dashX: 0, dashY: 0, moving: false, hurtFlash: 0 };
      this.weapons = []; this.passives = {};
      this.enemies = []; this.pproj = []; this.eproj = []; this.gems = []; this.pick = []; this.rings = [];
      this.spawnAcc = 0; this.nextElite = 35; this.boss = null; this.bossSpawned = false; this.bossHurt = false; this.bossesKilled = 0;
      this.cells = new Array(64 * 64); for (let i = 0; i < this.cells.length; i++) this.cells[i] = [];
      this.skullA = 0; this.evolved = [];
      this.recalc(true);
      this.p.hp = this.p.maxHp;
      this.addWeapon(opts.startWeapon || 'bolt');
      this.startStage(this.stage, true);
    }

    // ------------------------------------------------------------ helpers
    emit(e) { this.events.push(e); }
    get souls() { return Math.floor(this.soulsF); }
    wdef(id) { return D.WEAPONS[id]; }
    stageDef() { return D.STAGES[this.stage]; }
    recalc(init) {
      const pa = this.passives, m = this.meta, p = this.p;
      this.might = 1 + 0.12 * (pa.might || 0) + m.might;
      this.cdMul = Math.max(0.4, 1 - 0.07 * (pa.haste || 0));
      const oldMax = p.maxHp; p.maxHp = 100 + m.hp + 20 * (pa.vigor || 0);
      if (!init && p.maxHp > oldMax) p.hp += p.maxHp - oldMax;
      this.speed = 85 * (1 + 0.08 * (pa.swift || 0) + m.speed);
      this.magnetR = 58 * (1 + 0.3 * (pa.magnet || 0) + m.magnet);
      this.xpMul = 1 + 0.12 * (pa.growth || 0) + m.xp;
      this.armor = pa.armor || 0; this.regen = 0.5 * (pa.regen || 0); this.soulMul = 1 + m.greed;
    }
    wstats(w) {
      const def = D.WEAPONS[w.id], s = Object.assign({}, def.base);
      for (let i = 0; i < w.lv - 1; i++) Object.assign(s, def.lv[i]);
      if (w.evo) Object.assign(s, def.evo.over);
      return s;
    }
    addWeapon(id) { this.weapons.push({ id, lv: 1, evo: false, t: 0.3 + this.rand() * 0.3 }); }
    findW(id) { return this.weapons.find(w => w.id === id); }

    // ------------------------------------------------------------ stages
    startStage(i, first) {
      this.stage = i; this.stageT = 0; this.bossSpawned = false; this.boss = null; this.nextElite = 35; this.spawnAcc = 0; this.bossHurt = false;
      this.state = 'play';
      if (!first) { this.p.hp = Math.min(this.p.maxHp, this.p.hp + this.p.maxHp * 0.3); this.enemies.length = 0; this.eproj.length = 0; this.rings.length = 0; }
      this.emit({ e: 'stage', stage: i });
    }
    pickType() {
      const rows = this.stageDef().table; let row = rows[0];
      for (const r of rows) if (this.stageT >= r[0]) row = r;
      const w = row[1]; let sum = 0; for (const k in w) sum += w[k];
      let x = this.rand() * sum; for (const k in w) { x -= w[k]; if (x < 0) return k; }
      return Object.keys(w)[0];
    }
    makeEnemy(type, x, y, opts) {
      const B = D.BOSSES[type], T = B || D.ENEMIES[type], st = this.stageDef();
      const scale = B ? 1 : st.hpMul * (1 + 0.4 * Math.min(this.stageT, D.STAGE_LEN) / D.STAGE_LEN) * (opts && opts.hpMul || 1);
      const hp = Math.round(T.hp * scale);
      const e = { id: this.nextId++, type, spr: T.spr, x, y, vx: 0, vy: 0, kx: 0, ky: 0, hp, maxhp: hp, spd: T.spd * (opts && opts.spd || 1), dmg: T.dmg, r: T.r, xp: T.xp, ai: B ? 'boss' : T.ai,
        armor: T.armor || 0, flash: 0, slow: 0, slowF: 0, skT: 0, t: this.rand() * 3, cd: T.rate ? 1 + this.rand() : 0, dir: this.rand() * TAU, elite: !!(opts && opts.elite), boss: !!B, scale: B ? B.scale : (opts && opts.scale) || 1, tint: B ? B.tint : (opts && opts.tint) || null, face: 1, state: 0, st: 0 };
      if (B) { e.abil = B.abilities.map((a, i) => ({ id: a, t: 2.5 + i * 1.7, cd: ({ web: 4, brood: 8, slam: 5, wail: 9, charge: 5.5, guard: 10, volley: 6.5 })[a] || 6 })); e.name = type; }
      return e;
    }
    setView(hw, hh) { this.viewHW = hw; this.viewHH = hh; this.viewR = Math.hypot(hw, hh); }
    edgePoint(margin) {                                           // a point just outside the visible rectangle
      const a = this.rand() * TAU, c = Math.cos(a), s = Math.sin(a);
      const t = Math.min((this.viewHW + margin) / (Math.abs(c) || 1e-6), (this.viewHH + margin) / (Math.abs(s) || 1e-6));
      return [this.p.x + c * t, this.p.y + s * t];
    }
    spawnAround(type, opts) {
      const q = this.edgePoint(14 + this.rand() * 26);
      const e = this.makeEnemy(type, q[0], q[1], opts);
      this.enemies.push(e); return e;
    }
    spawnBoss() {
      const B = this.stageDef().boss; this.bossSpawned = true;
      const q = this.edgePoint(30); const e = this.makeEnemy(B, q[0], q[1]); this.enemies.push(e); this.boss = e;
      this.emit({ e: 'bossWarn', boss: B });
    }

    // ------------------------------------------------------------ spatial grid
    buildGrid() {
      const cells = this.cells; for (let i = 0; i < cells.length; i++) cells[i].length = 0;
      const E = this.enemies;
      for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.dead) continue; cells[(((e.x / 32) | 0) & 63) + (((e.y / 32) | 0) & 63) * 64].push(e); }
    }
    near(x, y, r, fn) {
      const cx0 = Math.floor((x - r) / 32), cx1 = Math.floor((x + r) / 32), cy0 = Math.floor((y - r) / 32), cy1 = Math.floor((y + r) / 32), r2 = r * r;
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
        const c = this.cells[(cx & 63) + (cy & 63) * 64];
        for (let i = 0; i < c.length; i++) { const e = c[i]; if (!e.dead && dist2(x, y, e.x, e.y) <= (r + e.r) * (r + e.r)) fn(e); }
      }
    }
    nearest(x, y, maxD) {
      let best = null, bd = maxD * maxD; const E = this.enemies;
      for (let i = 0; i < E.length; i++) { const e = E[i]; if (e.dead) continue; const d = dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      return best;
    }

    // ------------------------------------------------------------ damage
    hurtEnemy(e, dmg, kx, ky, kb) {
      if (e.dead) return;
      dmg = Math.max(1, Math.round(dmg * this.might) - e.armor);
      e.hp -= dmg; e.flash = 0.09;
      if (kb && !e.boss) { e.kx += kx * kb; e.ky += ky * kb; }
      this.emit({ e: 'dmg', x: e.x, y: e.y - e.r, v: dmg, boss: e.boss });
      if (e.hp <= 0) this.killEnemy(e);
    }
    killEnemy(e) {
      if (e.dead) return; e.dead = true; this.kills++;
      this.emit({ e: 'kill', x: e.x, y: e.y, boss: e.boss, elite: e.elite, type: e.type });
      this.nova = Math.min(NOVA_MAX, this.nova + (e.boss ? 20 : e.elite ? 5 : 1));
      const tier = e.xp >= 40 ? 2 : e.xp >= 8 ? 1 : 0;
      if (e.boss) { for (let i = 0; i < 14; i++) this.gems.push({ x: e.x + (this.rand() - 0.5) * 50, y: e.y + (this.rand() - 0.5) * 50, v: Math.ceil(e.xp / 14), tier: 2, mag: false }); }
      else if (e.xp > 0) this.gems.push({ x: e.x + (this.rand() - 0.5) * 6, y: e.y + (this.rand() - 0.5) * 6, v: e.xp * (e.elite ? 4 : 1), tier, mag: false });
      const r = this.rand();
      if (e.boss || e.elite) this.pick.push({ t: 'chest', x: e.x, y: e.y });
      if (r < 0.12 + (e.elite ? 1 : 0)) this.pick.push({ t: 'coin', x: e.x + (this.rand() - 0.5) * 10, y: e.y + (this.rand() - 0.5) * 10 });
      else if (r > 0.994) this.pick.push({ t: 'potion', x: e.x, y: e.y });
      else if (r > 0.9885) this.pick.push({ t: 'magnet', x: e.x, y: e.y });
      if (e === this.boss) this.onBossDead(e);
    }
    onBossDead(e) {
      this.bossesKilled++; this.boss = null;
      this.emit({ e: 'bossDead', boss: e.type, untouched: !this.bossHurt, stage: this.stage });
      for (const o of this.enemies) if (o !== e && !o.dead) { o.dead = true; this.gems.push({ x: o.x, y: o.y, v: Math.max(1, o.xp), tier: 0, mag: true }); }
      for (const g of this.gems) g.mag = true;
      this.eproj.length = 0; this.rings.length = 0;
      this.state = 'stageclear'; this.clearT = 3.2;
    }
    hurtPlayer(dmg) {
      const p = this.p; if (p.inv > 0 || this.state === 'dead') return;
      dmg = Math.max(1, Math.round(dmg * this.stageDef().dmgMul) - this.armor);
      if (this.god) dmg = 0;
      p.hp -= dmg; p.inv = 0.65; p.hurtFlash = 0.25; if (this.boss) this.bossHurt = true;
      this.emit({ e: 'hurt', v: dmg });
      if (p.hp <= 0) {
        if (this.revives > 0) { this.revives--; p.hp = Math.ceil(p.maxHp * 0.5); p.inv = 2; this.emit({ e: 'revive' }); this.doNova(true); }
        else { p.hp = 0; this.state = 'dead'; this.emit({ e: 'dead' }); }
      }
    }
    addXp(v) { this.xp += v * this.xpMul; while (this.xp >= xpNeed(this.level)) { this.xp -= xpNeed(this.level); this.level++; this.pending++; this.emit({ e: 'level', level: this.level }); } }

    // ------------------------------------------------------------ level-up choices
    rollChoices() {
      const c = [], evo = [], up = [], fresh = [];
      for (const w of this.weapons) {
        const def = D.WEAPONS[w.id];
        if (w.lv >= D.MAX_LEVEL && !w.evo && (this.passives[def.evo.pair] || 0) >= 1) evo.push({ kind: 'evolve', id: w.id });
        else if (w.lv < D.MAX_LEVEL) up.push({ kind: 'weapon', id: w.id, to: w.lv + 1 });
      }
      for (const id in this.passives) if (this.passives[id] < D.PASSIVE_MAX) up.push({ kind: 'passive', id, to: this.passives[id] + 1 });
      if (this.weapons.length < D.MAX_WEAPONS) for (const id of D.WEAPON_IDS) if (!this.findW(id)) fresh.push({ kind: 'weapon', id, to: 1, isNew: true });
      if (Object.keys(this.passives).length < D.MAX_PASSIVES) for (const id of D.PASSIVE_IDS) if (!(id in this.passives)) fresh.push({ kind: 'passive', id, to: 1, isNew: true });
      for (const x of evo) c.push(x);
      const pool = up.concat(up, fresh);                              // upgrades are likelier than new items
      while (c.length < 3 && pool.length) {
        const i = Math.floor(this.rand() * pool.length), pick = pool[i];
        for (let j = pool.length - 1; j >= 0; j--) if (pool[j].kind === pick.kind && pool[j].id === pick.id) pool.splice(j, 1);
        c.push(pick);
      }
      const fb = [{ kind: 'heal' }, { kind: 'gold' }]; let k = 0;
      while (c.length < 3) c.push(fb[k++ % 2]);
      return c.slice(0, 3);
    }
    openChoices() { this.choices = this.rollChoices(); this.state = 'levelup'; this.emit({ e: 'choices' }); }
    reroll() { if (this.state !== 'levelup' || this.rerolls <= 0) return false; this.rerolls--; this.choices = this.rollChoices(); return true; }
    choose(i) {
      if (this.state !== 'levelup' || !this.choices || !this.choices[i]) return false;
      const c = this.choices[i];
      if (c.kind === 'weapon') { if (c.isNew) this.addWeapon(c.id); else this.findW(c.id).lv++; }
      else if (c.kind === 'passive') { this.passives[c.id] = (this.passives[c.id] || 0) + 1; this.recalc(); }
      else if (c.kind === 'evolve') { const w = this.findW(c.id); w.evo = true; this.evolved.push(c.id); this.emit({ e: 'evolve', id: c.id }); }
      else if (c.kind === 'heal') this.p.hp = Math.min(this.p.maxHp, this.p.hp + this.p.maxHp * 0.4);
      else if (c.kind === 'gold') this.soulsF += 30 * this.soulMul;
      this.choices = null;
      if (this.chestPending > 0) this.chestPending--; else if (this.pending > 0) this.pending--;
      this.state = 'play'; if (this.chestPending > 0 || this.pending > 0) this.openChoices();
      return true;
    }

    // ------------------------------------------------------------ nova
    doNova(free) {
      if (!free) { if (this.nova < NOVA_MAX) return false; this.nova = 0; }
      const p = this.p, R = 150;
      this.emit({ e: 'nova', x: p.x, y: p.y, r: R });
      for (const e of this.enemies) if (!e.dead) { const d = Math.sqrt(dist2(p.x, p.y, e.x, e.y)); if (d < R + e.r) { const k = d > 0.1 ? 1 / d : 0; this.hurtEnemy(e, 45 + this.level * 2, (e.x - p.x) * k, (e.y - p.y) * k, 260); } }
      this.eproj.length = 0; if (!free) this.nova = 0; return true;
    }

    // ------------------------------------------------------------ main step
    step(dt, input) {
      if (this.state === 'levelup' || this.state === 'dead' || this.state === 'victory') return;
      input = input || {};
      if (this.state === 'stageclear') { this.clearT -= dt; this.updatePickups(dt); this.cleanup(); if (this.clearT <= 0) { if (this.stage >= D.STAGES.length - 1) { this.state = 'victory'; this.emit({ e: 'victory' }); } else this.startStage(this.stage + 1); } return; }
      this.t += dt; this.stageT += dt;
      this.updatePlayer(dt, input);
      this.spawnWaves(dt);
      this.updateEnemies(dt);
      this.buildGrid();
      this.updateWeapons(dt);
      this.updateProjectiles(dt);
      this.updateRings(dt);
      this.updatePickups(dt);
      if (input.nova) this.doNova(false);
      this.cleanup();
      if (this.pending > 0 && this.state === 'play') this.openChoices();
    }
    cleanup() {
      const E = this.enemies; let j = 0; for (let i = 0; i < E.length; i++) if (!E[i].dead) E[j++] = E[i]; E.length = j;
    }
    updatePlayer(dt, input) {
      const p = this.p;
      let mx = input.mx || 0, my = input.my || 0; const m = Math.hypot(mx, my);
      if (m > 1) { mx /= m; my /= m; }
      p.moving = m > 0.05;
      if (p.moving) { p.aimX = mx / (m > 1 ? 1 : m || 1); p.aimY = my / (m > 1 ? 1 : m || 1); if (Math.abs(mx) > 0.1) p.face = mx > 0 ? 1 : -1; }
      p.dashCd = Math.max(0, p.dashCd - dt); p.inv = Math.max(0, p.inv - dt); p.hurtFlash = Math.max(0, p.hurtFlash - dt);
      if (input.dash && p.dashCd <= 0 && p.dashT <= 0) {
        p.dashT = DASH_T; p.dashCd = DASH_CD; p.inv = Math.max(p.inv, DASH_T + 0.12); this.dashes++;
        const dm = p.moving ? Math.hypot(mx, my) : 0; p.dashX = dm ? mx / dm : p.face; p.dashY = dm ? my / dm : 0; this.emit({ e: 'dash', x: p.x, y: p.y });
      }
      if (p.dashT > 0) { p.dashT -= dt; p.x += p.dashX * DASH_SPEED * dt; p.y += p.dashY * DASH_SPEED * dt; }
      else { p.x += mx * this.speed * dt; p.y += my * this.speed * dt; }
      if (this.regen > 0) p.hp = Math.min(p.maxHp, p.hp + this.regen * dt);
    }
    spawnWaves(dt) {
      const st = this.stageDef();
      if (!this.bossSpawned && this.stageT >= D.STAGE_LEN) this.spawnBoss();
      if (!this.bossSpawned && this.stageT >= this.nextElite) {
        this.nextElite += 35; const type = this.pickType();
        this.spawnAround(type, { elite: true, hpMul: 3.2, scale: 1.5, tint: '#e0b030', spd: 1.0 }); this.emit({ e: 'elite' });
      }
      let rate = (1.3 + 0.045 * this.stageT) * st.rate; if (this.t < 10) rate *= 0.8; if (this.bossSpawned) rate *= 0.4;
      this.spawnAcc += rate * dt;
      while (this.spawnAcc >= 1) { this.spawnAcc -= 1; if (this.enemies.length < D.MAX_ENEMIES) this.spawnAround(this.pickType()); }
    }
    updateEnemies(dt) {
      const p = this.p, E = this.enemies, st = this.stageDef(), far2 = (this.viewR * 2.4) * (this.viewR * 2.4);
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; if (e.dead) continue;
        e.flash = Math.max(0, e.flash - dt); e.skT = Math.max(0, e.skT - dt); e.slow = Math.max(0, e.slow - dt); e.t += dt;
        let dx = p.x - e.x, dy = p.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        if (!e.boss && d * d > far2) {                                  // keep the horde on you: re-enter from the edge
          const q = this.edgePoint(14 + this.rand() * 26); e.x = q[0]; e.y = q[1]; continue;
        }
        let sp = e.spd * (e.slow > 0 ? 1 - e.slowF : 1), vx = dx, vy = dy;
        switch (e.ai) {
          case 'swoop': { const s = Math.sin(e.t * 5) * 0.8; vx = dx - dy * s; vy = dy + dx * s; break; }
          case 'zigzag': { const s = Math.sin(e.t * 4 + e.id) * 0.9; vx = dx - dy * s; vy = dy + dx * s; break; }
          case 'ranged': {
            const T = D.ENEMIES[e.type];
            if (d < T.range - 10) { vx = -dx; vy = -dy; } else if (d < T.range + 10) { vx = vy = 0; }
            e.cd -= dt; if (e.cd <= 0 && d < T.range + 60) { e.cd = T.rate; this.eproj.push({ x: e.x, y: e.y, vx: dx * 95, vy: dy * 95, dmg: e.dmg, life: 4, r: 3, kind: T.shot }); }
            break;
          }
          case 'charger': {
            if (e.state === 0) { if (e.t > 2.2 && d < 160) { e.state = 1; e.st = 0.5; e.dir = Math.atan2(dy, dx); } }
            else if (e.state === 1) { sp = 0; vx = vy = 0; e.st -= dt; if (e.st <= 0) { e.state = 2; e.st = 0.5; } }
            else { sp = 175; vx = Math.cos(e.dir); vy = Math.sin(e.dir); e.st -= dt; if (e.st <= 0) { e.state = 0; e.t = 0; } }
            break;
          }
          case 'boss': this.updateBoss(e, dt, dx, dy, d); sp = e.state === 2 ? 0 : sp; vx = e.state === 2 ? Math.cos(e.dir) : dx; vy = e.state === 2 ? Math.sin(e.dir) : dy; if (e.state === 1) { sp = 0; } if (e.state === 2) sp = 250; break;
        }
        e.x += vx * sp * dt + e.kx * dt; e.y += vy * sp * dt + e.ky * dt;
        const kd = Math.exp(-9 * dt); e.kx *= kd; e.ky *= kd;
        if (Math.abs(vx) > 0.2) e.face = vx > 0 ? 1 : -1;
        if (d < e.r + PR) {                                              // contact damage
          this.hurtPlayer(e.boss ? e.dmg * (e.state === 2 ? 1.6 : 1) : e.dmg);
          if (!e.boss) { e.kx -= dx * 60; e.ky -= dy * 60; }
        }
      }
      // light separation (grid is from last frame, fine for crowds)
      for (let i = 0; i < E.length; i++) {
        const e = E[i]; if (e.dead || e.ai === 'ghost' || e.boss) continue;
        const c = this.cells[(((e.x / 32) | 0) & 63) + (((e.y / 32) | 0) & 63) * 64]; let n = 0;
        for (let j = 0; j < c.length && n < 6; j++) {
          const o = c[j]; if (o === e || o.dead || o.boss) continue;
          const ox = e.x - o.x, oy = e.y - o.y, dd = ox * ox + oy * oy, rr = (e.r + o.r) * 0.9;
          if (dd < rr * rr && dd > 0.01) { const k = (rr - Math.sqrt(dd)) * 0.5 / Math.sqrt(dd); e.x += ox * k; e.y += oy * k; n++; }
        }
      }
    }
    updateBoss(e, dt, dx, dy, d) {
      for (const a of e.abil) {
        a.t -= dt; if (a.t > 0 || e.state !== 0) continue; a.t = a.cd;
        const st = this.stageDef();
        if (a.id === 'web') { for (let i = 0; i < 10; i++) { const an = i / 10 * TAU + e.t; this.eproj.push({ x: e.x, y: e.y, vx: Math.cos(an) * 70, vy: Math.sin(an) * 70, dmg: e.dmg * 0.6, life: 5, r: 4, kind: 'web' }); } this.emit({ e: 'bossAct', id: 'web' }); }
        else if (a.id === 'brood') { for (let i = 0; i < 6; i++) { const m = this.makeEnemy('spider', e.x + (this.rand() - 0.5) * 50, e.y + (this.rand() - 0.5) * 50); m.xp = 0; this.enemies.push(m); } this.emit({ e: 'bossAct', id: 'brood' }); }
        else if (a.id === 'slam') { this.rings.push({ x: e.x, y: e.y, r: 8, max: 135, spd: 120, dmg: e.dmg * 0.9, hit: false }); this.emit({ e: 'bossAct', id: 'slam' }); }
        else if (a.id === 'wail') { for (let i = 0; i < 5; i++) { const m = this.makeEnemy('ghost', e.x + (this.rand() - 0.5) * 70, e.y + (this.rand() - 0.5) * 70); m.xp = 0; this.enemies.push(m); } this.emit({ e: 'bossAct', id: 'wail' }); }
        else if (a.id === 'guard') { for (let i = 0; i < 4; i++) { const m = this.makeEnemy('knight', e.x + (this.rand() - 0.5) * 70, e.y + (this.rand() - 0.5) * 70); m.xp = 0; this.enemies.push(m); } this.emit({ e: 'bossAct', id: 'guard' }); }
        else if (a.id === 'volley') { const base = Math.atan2(dy, dx); for (let i = -3; i <= 3; i++) { const an = base + i * 0.2; this.eproj.push({ x: e.x, y: e.y, vx: Math.cos(an) * 125, vy: Math.sin(an) * 125, dmg: e.dmg * 0.7, life: 4, r: 3, kind: 'spear' }); } this.emit({ e: 'bossAct', id: 'volley' }); }
        else if (a.id === 'charge') { e.state = 1; e.st = 0.8; e.dir = Math.atan2(dy, dx); this.emit({ e: 'bossAct', id: 'charge' }); }
      }
      if (e.state === 1) { e.st -= dt; e.dir = Math.atan2(dy, dx); if (e.st <= 0) { e.state = 2; e.st = 0.65; } }
      else if (e.state === 2) { e.st -= dt; if (e.st <= 0) e.state = 0; }
    }
    updateRings(dt) {
      const p = this.p;
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const g = this.rings[i]; g.r += g.spd * dt;
        if (!g.hit) { const d = Math.sqrt(dist2(p.x, p.y, g.x, g.y)); if (Math.abs(d - g.r) < 7 && p.inv <= 0) { g.hit = true; this.hurtPlayer(g.dmg); } }
        if (g.r >= g.max) this.rings.splice(i, 1);
      }
    }

    // ------------------------------------------------------------ weapons
    updateWeapons(dt) {
      const p = this.p;
      for (const w of this.weapons) {
        const s = this.wstats(w), id = w.id;
        if (id === 'skulls') { this.skullA += s.spin * dt; w.s = s; this.skullHits(s, dt); continue; }
        if (id === 'miasma') { w.t -= dt; w.s = s; if (w.t <= 0) { w.t = s.tick * this.cdMul; this.near(p.x, p.y, s.radius, e => { this.hurtEnemy(e, s.dmg, 0, 0, 0); e.slow = 0.6; e.slowF = s.slow; }); this.emit({ e: 'miasma', r: s.radius }); } continue; }
        w.t -= dt; if (w.t > 0) continue;
        if (id === 'claws') {
          const t = this.nearest(p.x, p.y, s.range + 40); if (!t) { w.t = 0.1; continue; }
          w.t = s.cd * this.cdMul; const base = Math.atan2(t.y - p.y, t.x - p.x);
          for (let k = 0; k < s.count; k++) {
            const dir = base + (k % 2 ? Math.PI : 0), cx = Math.cos(dir), cy = Math.sin(dir);
            this.emit({ e: 'slash', x: p.x, y: p.y, dir, range: s.range, arc: s.arc, big: w.evo });
            this.near(p.x, p.y, s.range, e => { const ang = Math.atan2(e.y - p.y, e.x - p.x); let da = Math.abs(((ang - dir + Math.PI * 3) % TAU) - Math.PI); if (da <= s.arc / 2 + 0.01 || s.arc > 6) this.hurtEnemy(e, s.dmg, Math.cos(ang), Math.sin(ang), 150); });
          }
        } else if (id === 'bolt') {
          const t = this.nearest(p.x, p.y, 320); if (!t) { w.t = 0.1; continue; }
          w.t = s.cd * this.cdMul; const base = Math.atan2(t.y - p.y, t.x - p.x), spread = 0.16;
          for (let k = 0; k < s.count; k++) { const an = base + (k - (s.count - 1) / 2) * spread; this.pproj.push({ k: 'bolt', x: p.x, y: p.y, vx: Math.cos(an) * s.speed, vy: Math.sin(an) * s.speed, dmg: s.dmg, pierce: s.pierce, life: 1.6, r: 4, hit: [] }); }
          this.emit({ e: 'shoot' });
        } else if (id === 'bone') {
          const t = this.nearest(p.x, p.y, 260); w.t = s.cd * this.cdMul; const base = t ? Math.atan2(t.y - p.y, t.x - p.x) : (p.face > 0 ? 0 : Math.PI);
          for (let k = 0; k < s.count; k++) { const an = base + (k - (s.count - 1) / 2) * 0.45; this.pproj.push({ k: 'bone', x: p.x, y: p.y, vx: Math.cos(an) * s.speed, vy: Math.sin(an) * s.speed, dmg: s.dmg, dist: s.dist, go: 0, back: false, r: 6, hitT: {}, life: 6, spin: 0 }); }
        } else if (id === 'lightning') {
          const R = this.viewR * 0.75; const cand = this.enemies.filter(e => !e.dead && dist2(p.x, p.y, e.x, e.y) < R * R);
          if (!cand.length) { w.t = 0.15; continue; }
          w.t = s.cd * this.cdMul;
          for (let k = 0; k < s.count && cand.length; k++) {
            const i = Math.floor(this.rand() * cand.length), t = cand.splice(i, 1)[0];
            this.emit({ e: 'strike', x: t.x, y: t.y, fromX: t.x, fromY: t.y - 140 });
            this.near(t.x, t.y, 20, e => this.hurtEnemy(e, s.dmg, 0, 0, 0));
          }
        }
      }
    }
    skullHits(s, dt) {
      const p = this.p;
      for (let k = 0; k < s.count; k++) {
        const a = this.skullA + k / s.count * TAU, x = p.x + Math.cos(a) * s.radius, y = p.y + Math.sin(a) * s.radius;
        this.near(x, y, 7, e => { if (e.skT <= 0) { e.skT = 0.4; this.hurtEnemy(e, s.dmg, Math.cos(a), Math.sin(a), 90); } });
      }
    }
    updateProjectiles(dt) {
      const p = this.p, P = this.pproj;
      for (let i = P.length - 1; i >= 0; i--) {
        const b = P[i]; b.life -= dt; let dead = b.life <= 0;
        if (b.k === 'bolt') {
          b.x += b.vx * dt; b.y += b.vy * dt;
          this.near(b.x, b.y, b.r, e => { if (dead || b.hit.indexOf(e.id) >= 0) return; b.hit.push(e.id); this.hurtEnemy(e, b.dmg, b.vx / 240, b.vy / 240, 100); if (--b.pierce < 0) dead = true; });
        } else if (b.k === 'bone') {
          b.spin += dt * 14;
          if (!b.back) { b.x += b.vx * dt; b.y += b.vy * dt; b.go += Math.hypot(b.vx, b.vy) * dt; if (b.go >= b.dist) b.back = true; }
          else { const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1; const sp = Math.hypot(b.vx, b.vy) * 1.15; b.x += dx / d * sp * dt; b.y += dy / d * sp * dt; if (d < 8) dead = true; }
          this.near(b.x, b.y, b.r, e => { if ((b.hitT[e.id] || 0) > this.t) return; b.hitT[e.id] = this.t + 0.45; this.hurtEnemy(e, b.dmg, 0, 0, 0); });
        }
        if (dead) P.splice(i, 1);
      }
      const Q = this.eproj;
      for (let i = Q.length - 1; i >= 0; i--) {
        const b = Q[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (dist2(b.x, b.y, p.x, p.y) < (b.r + PR) * (b.r + PR)) { this.hurtPlayer(b.dmg); Q.splice(i, 1); continue; }
        if (b.life <= 0) Q.splice(i, 1);
      }
    }

    // ------------------------------------------------------------ pickups
    updatePickups(dt) {
      const p = this.p, R = this.magnetR, R2 = R * R;
      const G = this.gems;
      for (let i = G.length - 1; i >= 0; i--) {
        const g = G[i], d2 = dist2(p.x, p.y, g.x, g.y);
        g.age = (g.age || 0) + dt; if (g.age > 5) g.mag = true;           // unclaimed souls drift home
        if (!g.mag && d2 < R2) g.mag = true;
        if (g.mag) { const d = Math.sqrt(d2) || 1; g.sp = Math.min(520, (g.sp || 80) + 900 * dt); g.x += (p.x - g.x) / d * g.sp * dt; g.y += (p.y - g.y) / d * g.sp * dt; }
        if (d2 < 49) { this.addXp(g.v); this.emit({ e: 'gem', tier: g.tier }); G.splice(i, 1); }
      }
      const K = this.pick;
      for (let i = K.length - 1; i >= 0; i--) {
        const k = K[i], d2 = dist2(p.x, p.y, k.x, k.y);
        if (k.t === 'coin' && d2 < R2) { const d = Math.sqrt(d2) || 1; k.x += (p.x - k.x) / d * 300 * dt; k.y += (p.y - k.y) / d * 300 * dt; }
        if (d2 < (k.t === 'chest' ? 100 : 64)) {
          if (k.t === 'coin') { this.soulsF += this.soulMul; this.emit({ e: 'coin' }); }
          else if (k.t === 'potion') { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3); this.emit({ e: 'potion' }); }
          else if (k.t === 'magnet') { for (const g of G) g.mag = true; this.emit({ e: 'magnet' }); }
          else if (k.t === 'chest') { this.chestPending++; this.emit({ e: 'chest' }); }
          K.splice(i, 1);
        }
      }
      if (this.chestPending > 0 && this.state === 'play') this.openChoices();
    }
    summary(victory) {
      const bonus = (this.stage) * 20 + (victory ? 120 : 0);
      return { kills: this.kills, time: this.t, level: this.level, stage: this.stage, souls: this.souls, bonus, total: this.souls + bonus, victory: !!victory };
    }
  }
  Sim.xpNeed = xpNeed; Sim.NOVA_MAX = NOVA_MAX; Sim.DASH_CD = DASH_CD; Sim.PR = PR; Sim.mulberry32 = mulberry32;
  if (typeof module !== 'undefined' && module.exports) module.exports = Sim; else root.SR_Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
