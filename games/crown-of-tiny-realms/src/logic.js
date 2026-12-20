/* Crown of Tiny Realms - pure game logic (no DOM). Works in browser and node. */
var G = globalThis.G = globalThis.G || {};
(function () {
'use strict';

const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const OPP = { U: 'D', D: 'U', L: 'R', R: 'L' };
// terrain an entity can stand on: floor, path, ice, belts, spikes, plates, OPEN gates (5-8)
const WALK = new Set('.,~^v<>xabcd5678'.split(''));
const BELT = { '^': 'U', 'v': 'D', '<': 'L', '>': 'R' };
const CHS = ['a', 'b', 'c', 'd'];
const GATE_CLOSED = { '1': 'a', '2': 'b', '3': 'c', '4': 'd' };
const GATE_OPEN = { '5': 'a', '6': 'b', '7': 'c', '8': 'd' };
const PICKUP = new Set(['key', 'potion', 'coin', 'heart', 'sword', 'armor', 'shard']);
G.DIR = D; G.OPP = OPP; G.WALK = WALK; G.PICKUP = PICKUP;

const NPC_CH = '567890=';
const ITEM_CH = { k: 'key', p: 'potion', '$': 'coin', '*': 'shard', y: 'sword', u: 'armor', h: 'heart' };

/* ---------------------------------------------------------------- helpers */
function inb(S, x, y) { return x >= 0 && y >= 0 && x < S.w && y < S.h; }
function T(S, x, y) { return inb(S, x, y) ? S.terr[y * S.w + x] : ' '; }
function setT(S, x, y, c) { S.terr[y * S.w + x] = c; }
function entAt(S, x, y) {
  const es = S.ents;
  for (let i = 0; i < es.length; i++) { const e = es[i]; if (e.x === x && e.y === y) return e; }
  return null;
}
function occ(S, x, y) { return (S.p.x === x && S.p.y === y) || entAt(S, x, y) !== null; }
function removeEnt(S, e) { const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1); }
function take(S, e) { if (e.key) S.taken[e.key] = 1; }
function emit(S, o) { if (S.ev) S.ev.push(o); }
function msg(S, text) { emit(S, { e: 'msg', text }); }
function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }

/* ------------------------------------------------------------ state setup */
G.newHero = function () {
  return { hp: 30, maxhp: 30, atk: 5, def: 1, lvl: 1, xp: 0, gold: 10, keys: 0, potions: 1,
           equip: { weapon: null, armor: null, charm: null }, bag: [], up: {}, gb: {} };
};

G.xpNeed = function (lvl) { return 8 + 6 * lvl; };

// Build a runtime state for a map. persist = {hero, flags, taken}
G.newState = function (mapId, persist, arrive) {
  const M = G.MAPS[mapId];
  if (!M) throw new Error('no map ' + mapId);
  const h = M.T.length, w = M.T[0].length;
  const S = {
    map: mapId, w, h, terr: [], ents: [], nextId: 1, turn: 0,
    p: { x: 1, y: 1, dir: 'D' },
    hero: persist && persist.hero ? cloneHero(persist.hero) : G.newHero(),
    flags: persist && persist.flags ? Object.assign({}, persist.flags) : {},
    taken: persist && persist.taken ? Object.assign({}, persist.taken) : {},
    latched: {}, plates: { a: [], b: [], c: [], d: [] }, gates: { a: [], b: [], c: [], d: [] },
    hasBelts: false, arrive: arrive || null, portalTo: null, dead: false, won: false,
    seen: new Uint8Array(w * h), ev: [],
  };
  const chestList = (M.chests || []).slice();
  const capList = (M.caps || []).slice();
  let startSet = false;
  const npcIdx = {};
  for (let y = 0; y < h; y++) {
    const trow = M.T[y], orow = M.O ? M.O[y] : null;
    if (trow.length !== w) throw new Error(mapId + ' T row ' + y + ' width ' + trow.length + ' != ' + w);
    if (orow && orow.length !== w) throw new Error(mapId + ' O row ' + y + ' width ' + orow.length + ' != ' + w);
    for (let x = 0; x < w; x++) {
      const tc = trow[x];
      S.terr.push(tc);
      if (BELT[tc]) S.hasBelts = true;
      if (CHS.indexOf(tc) >= 0) S.plates[tc].push([x, y]);
      if (GATE_CLOSED[tc]) S.gates[GATE_CLOSED[tc]].push([x, y]);
      if (!orow) continue;
      const oc = orow[x];
      if (oc === '.' || oc === ' ') continue;
      const key = mapId + ':' + x + ',' + y + ':' + oc;
      const base = { id: S.nextId++, x, y, key };
      if (oc === '@') {
        if (!arrive) { S.p.x = x; S.p.y = y; startSet = true; }
        continue;
      }
      if (S.taken[key]) {
        if (NPC_CH.indexOf(oc) >= 0 && Array.isArray(M.npcs && M.npcs[oc])) npcIdx[oc] = (npcIdx[oc] || 0) + 1;
        // consumed in an earlier visit
        if (oc === 'C') { // opened chest stays as scenery
          const c = chestList.shift();
          S.ents.push(Object.assign(base, { t: 'chest', open: true, c }));
        } else if (oc === 'B') {
          const cd = capList.shift() || {};
          S.ents.push(Object.assign(base, { t: 'capture', ch: cd.ch || 'a', captured: true }));
        } else if (G.ENEMIES_BY_CH[oc] && G.ENEMIES_BY_CH[oc].boss) {
          // boss already beaten: make sure its shard is still obtainable
          const BK = G.ENEMIES_BY_CH[oc];
          if (!S.flags['shard' + BK.shard]) S.ents.push({ id: S.nextId++, t: 'shard', x, y, n: BK.shard, key: mapId + ':boss:' + BK.boss });
        }
        continue;
      }
      if (M.portals && M.portals[oc]) {
        const pd = M.portals[oc];
        S.ents.push(Object.assign(base, { t: 'portal', ch: oc, to: pd.to, at: pd.at, spr: pd.spr, label: pd.label }));
        if (arrive && arrive === oc) { S.p.x = x; S.p.y = y; startSet = true; }
        continue;
      }
      if (NPC_CH.indexOf(oc) >= 0) {
        let nd = M.npcs && M.npcs[oc];
        if (Array.isArray(nd)) { npcIdx[oc] = (npcIdx[oc] || 0); nd = nd[npcIdx[oc]++]; }
        if (!nd) throw new Error(mapId + ': no npc def for ' + oc);
        S.ents.push(Object.assign(base, { t: 'npc', key: nd.key, name: nd.name, spr: nd.spr, text: nd.text }));
        continue;
      }
      if (ITEM_CH[oc]) {
        const t = ITEM_CH[oc];
        const e = Object.assign(base, { t });
        if (t === 'shard') e.n = (M.shardN || 1);
        S.ents.push(e);
        continue;
      }
      switch (oc) {
        case 'O': S.ents.push(Object.assign(base, { t: 'block' })); break;
        case 'L': S.ents.push(Object.assign(base, { t: 'door' })); break;
        case 'C': {
          const c = chestList.shift() || { gold: 15 };
          S.ents.push(Object.assign(base, { t: 'chest', open: false, c }));
          break;
        }
        case 'B': {
          const cd = capList.shift() || {};
          S.ents.push(Object.assign(base, { t: 'capture', ch: cd.ch || 'a', captured: false }));
          break;
        }
        default: {
          const K = G.ENEMIES_BY_CH[oc];
          if (!K) throw new Error(mapId + ': unknown object char "' + oc + '" at ' + x + ',' + y);
          S.ents.push(Object.assign(base, { t: 'enemy', k: K.k, hp: K.hp, dir: K.axis === 'v' ? 'D' : 'R', cd: 0, sc: 0, hidden: !!K.disguise }));
        }
      }
    }
  }
  if (!startSet) {
    // arrive char not found: fall back to first portal / '@'
    const pe = S.ents.find(e => e.t === 'portal');
    if (pe) { S.p.x = pe.x; S.p.y = pe.y; } else throw new Error(mapId + ': no start');
  }
  // persistent latches
  CHS.forEach(ch => { if (S.taken['latch:' + mapId + ':' + ch]) S.latched[ch] = true; });
  updateGates(S, true);
  reveal(S);
  return S;
};

G.clone = function (S) {
  return {
    map: S.map, w: S.w, h: S.h, terr: S.terr.slice(), ents: S.ents.map(e => Object.assign({}, e)),
    nextId: S.nextId, turn: S.turn, p: Object.assign({}, S.p), hero: cloneHero(S.hero),
    flags: Object.assign({}, S.flags), taken: Object.assign({}, S.taken), latched: Object.assign({}, S.latched),
    plates: S.plates, gates: S.gates, hasBelts: S.hasBelts, arrive: S.arrive, portalTo: S.portalTo,
    dead: S.dead, won: S.won, seen: S.seen.slice(), ev: [],
  };
};

G.persistOf = function (S) {
  return { hero: cloneHero(S.hero), flags: Object.assign({}, S.flags), taken: Object.assign({}, S.taken) };
};

function reveal(S) {
  const r = 5;
  for (let y = S.p.y - r; y <= S.p.y + r; y++) for (let x = S.p.x - r; x <= S.p.x + r; x++) {
    if (inb(S, x, y) && Math.abs(x - S.p.x) + Math.abs(y - S.p.y) <= r + 1) S.seen[y * S.w + x] = 1;
  }
}

/* ------------------------------------------------------- gates and plates */
function pressed(S, x, y) {
  if (S.p.x === x && S.p.y === y) return true;
  const e = entAt(S, x, y);
  return !!e && (e.t === 'block' || e.t === 'enemy');
}
function channelActive(S, ch) {
  if (S.latched[ch]) return true;
  const pl = S.plates[ch];
  const caps = S.ents.filter(e => e.t === 'capture' && e.ch === ch);
  if (pl.length + caps.length === 0) return false;
  for (const [x, y] of pl) if (!pressed(S, x, y)) return false;
  for (const c of caps) if (!c.captured) return false;
  return true;
}
function heldByBlocks(S, ch) {
  const pl = S.plates[ch];
  for (const [x, y] of pl) { const e = entAt(S, x, y); if (!e || e.t !== 'block') return false; }
  return true; // (outpost captures are permanent on their own)
}
function updateGates(S, silent) {
  const M = G.MAPS[S.map];
  for (const ch of CHS) {
    const gs = S.gates[ch];
    if (!gs.length) continue;
    const act = channelActive(S, ch);
    // Puzzle gates stay open for good once solved, so the hero can never be locked out/in after
    // returning to a room. Plates only count when blocks (not the hero or monsters) hold them down,
    // so stepping on a plate yourself is still not a shortcut.
    if (act && !S.latched[ch] && ((M.latch && M.latch.indexOf(ch) >= 0) || heldByBlocks(S, ch))) {
      S.latched[ch] = true; S.taken['latch:' + S.map + ':' + ch] = 1;
    }
    let changed = 0;
    for (const [x, y] of gs) {
      const c = T(S, x, y);
      const isOpen = !!GATE_OPEN[c];
      if (act && !isOpen) { setT(S, x, y, String(CHS.indexOf(ch) + 5)); changed = 1; }
      else if (!act && isOpen && !occ(S, x, y)) { setT(S, x, y, String(CHS.indexOf(ch) + 1)); changed = -1; }
    }
    if (changed && !silent) emit(S, { e: 'gate', ch, open: changed > 0 });
  }
}
G.updateGates = updateGates;

/* ------------------------------------------------------------ pushing etc */
function fillCell(S, x, y) {
  setT(S, x, y, '.');
  emit(S, { e: 'fill', x, y });
}

// place a block that just got shoved into (x,y); handles pits/spikes/ice
function placeBlock(S, b, x, y, dir) {
  b.x = x; b.y = y;
  let t = T(S, x, y);
  if (t === 'w' || t === 'x') { removeEnt(S, b); fillCell(S, x, y); return; }
  if (t === '~') {
    const [dx, dy] = D[dir];
    for (let i = 0; i < 60; i++) {
      const nx = b.x + dx, ny = b.y + dy;
      const nt = T(S, nx, ny);
      if (!(WALK.has(nt) || nt === 'w')) break;
      if (occ(S, nx, ny)) break;
      b.x = nx; b.y = ny;
      if (nt === 'w' || nt === 'x') { removeEnt(S, b); fillCell(S, nx, ny); return; }
      if (nt !== '~') break;
    }
  }
}
function pushBlock(S, b, dir) {
  const [dx, dy] = D[dir];
  const x2 = b.x + dx, y2 = b.y + dy;
  if (!inb(S, x2, y2)) return false;
  const t2 = T(S, x2, y2);
  if (!(WALK.has(t2) || t2 === 'w')) return false;
  if (occ(S, x2, y2)) return false;
  placeBlock(S, b, x2, y2, dir);
  emit(S, { e: 'push', x: b.x, y: b.y });
  return true;
}


/* ------------------------------------------------------------------ gear */
// slot: weapon | armor | charm.  tier 0-3 drives the forge price and the rarity colour.
// stats: atk/def/maxhp.  perks: goldfind & xp (fractions), lifesteal (hp per kill), thorns (dmg to melee attackers), regen (hp every 8 turns)
// icon = name in games/_shared/px-icons (pixel icon pack)
G.GEAR = {
  bone_club:     { slot: 'weapon', name: 'Bone Club',      icon: 'bone',          tier: 0, atk: 1, price: 20 },
  hunter_knife:  { slot: 'weapon', name: 'Hunter Knife',   icon: 'normal.knife',  tier: 1, atk: 2, goldfind: 0.15 },
  steel_sword:   { slot: 'weapon', name: 'Steel Sword',    icon: 'item4',         tier: 1, atk: 3, price: 95 },
  frost_brand:   { slot: 'weapon', name: 'Frost Brand',    icon: 'ice.sword',     tier: 2, atk: 3, def: 1 },
  vampire_blade: { slot: 'weapon', name: 'Vampire Blade',  icon: 'bloody.knife',  tier: 2, atk: 3, lifesteal: 2 },
  flame_sword:   { slot: 'weapon', name: 'Flame Sword',    icon: 'flame.sword',   tier: 3, atk: 6, price: 300 },
  samurai_sword: { slot: 'weapon', name: 'Samurai Sword',  icon: 'samurai.sword', tier: 3, atk: 5, xp: 0.2 },
  leather_vest:  { slot: 'armor',  name: 'Leather Vest',   icon: 'item221',       tier: 0, def: 1 },
  chain_mail:    { slot: 'armor',  name: 'Chainmail',      icon: 'item224',       tier: 1, def: 2 },
  mage_robe:     { slot: 'armor',  name: 'Mage Robe',      icon: 'mage.robe1',    tier: 1, def: 1, maxhp: 10 },
  knight_plate:  { slot: 'armor',  name: 'Knight Plate',   icon: 'item222',       tier: 2, def: 4, price: 150 },
  briar_mail:    { slot: 'armor',  name: 'Briar Mail',     icon: 'item230',       tier: 2, def: 2, thorns: 2 },
  dragon_scale:  { slot: 'armor',  name: 'Dragon Scale',   icon: 'item223',       tier: 3, def: 6, maxhp: 10 },
  clover:        { slot: 'charm',  name: 'Lucky Clover',   icon: 'clover',        tier: 1, goldfind: 0.25, price: 45 },
  fang:          { slot: 'charm',  name: 'Vampire Fang',   icon: 'fang',          tier: 1, lifesteal: 1, price: 80 },
  golden_ring:   { slot: 'charm',  name: 'Gold Ring',      icon: 'golden.ring',   tier: 1, maxhp: 8, price: 70 },
  ruby_ring:     { slot: 'charm',  name: 'Ruby Ring',      icon: 'ruby.ring',     tier: 2, atk: 2 },
  frost_ring:    { slot: 'charm',  name: 'Frost Ring',     icon: 'ice.ring',      tier: 2, def: 2, price: 140 },
  troll_heart:   { slot: 'charm',  name: 'Troll Heart',    icon: 'real.heart',    tier: 2, regen: 1 },
  sage_amulet:   { slot: 'charm',  name: 'Sage Amulet',    icon: 'ancient.necklace', tier: 1, xp: 0.25, price: 100 },
};
G.GEAR_SLOTS = ['weapon', 'armor', 'charm'];
G.FORGE_MAX = 3;
G.ARMORY = Object.keys(G.GEAR).filter(id => G.GEAR[id].price).sort((a, b) => G.GEAR[a].price - G.GEAR[b].price);

function cloneHero(h) {
  const c = Object.assign({}, h);
  c.equip = Object.assign({ weapon: null, armor: null, charm: null }, h.equip);
  c.bag = (h.bag || []).slice();
  c.up = Object.assign({}, h.up);
  c.gb = Object.assign({}, h.gb);
  return c;
}
// the +N from the forge adds to the item's main stat
function gearLevelBonus(g, lvl) {
  if (!lvl) return {};
  if (g.slot === 'weapon') return { atk: lvl };
  if (g.slot === 'armor') return { def: lvl };
  return g.atk ? { atk: lvl } : g.def ? { def: lvl } : { maxhp: 3 * lvl };
}
G.gearBonus = function (H) {
  const b = { atk: 0, def: 0, maxhp: 0, goldfind: 0, xp: 0, lifesteal: 0, thorns: 0, regen: 0 };
  for (const slot of G.GEAR_SLOTS) {
    const id = H.equip && H.equip[slot]; const g = id && G.GEAR[id]; if (!g) continue;
    const lb = gearLevelBonus(g, (H.up && H.up[id]) || 0);
    for (const k in b) b[k] += (g[k] || 0) + (lb[k] || 0);
  }
  return b;
};
// recompute hero stats after the equipment changed (gear bonuses live inside atk/def/maxhp)
G.applyGear = function (S) {
  const H = S.hero, old = H.gb || {}, nb = G.gearBonus(H);
  H.atk += nb.atk - (old.atk || 0); H.def += nb.def - (old.def || 0);
  const dm = nb.maxhp - (old.maxhp || 0);
  H.maxhp += dm; H.hp = Math.max(1, Math.min(H.maxhp, H.hp + Math.max(0, dm)));
  H.gb = nb;
};
G.hasGear = (S, id) => S.hero.bag.indexOf(id) >= 0;
G.addGear = function (S, id, how) {
  const g = G.GEAR[id]; if (!g) return 'none';
  if (S.hero.bag.indexOf(id) >= 0) { const gold = 15 + 15 * g.tier; S.hero.gold += gold; msg(S, g.name + ' (duplicate) sold for ' + gold + ' gold.'); return 'dup'; }
  S.hero.bag.push(id);
  emit(S, { e: 'gear', id, how: how || 'found' });
  msg(S, 'You found ' + g.name + '!');
  const slot = S.hero.equip[g.slot];
  if (!slot) { S.hero.equip[g.slot] = id; G.applyGear(S); msg(S, g.name + ' equipped.'); }
  return 'new';
};
G.equip = function (S, id) {
  const g = G.GEAR[id]; if (!g || S.hero.bag.indexOf(id) < 0) return 'You do not own that.';
  S.hero.equip[g.slot] = id; G.applyGear(S); return null;
};
G.unequip = function (S, slot) {
  if (!S.hero.equip[slot]) return 'Nothing equipped.';
  S.hero.equip[slot] = null; G.applyGear(S); return null;
};
G.canForge = S => S.map === 'village';
G.forgeCost = function (S, id) {
  const g = G.GEAR[id], lvl = (S.hero.up && S.hero.up[id]) || 0;
  return lvl >= G.FORGE_MAX ? 0 : (25 + 20 * g.tier) * (lvl + 1);
};
G.forge = function (S, id) {
  const g = G.GEAR[id]; if (!g || S.hero.bag.indexOf(id) < 0) return 'You do not own that.';
  if (!G.canForge(S)) return 'Only the village forge can upgrade gear.';
  const lvl = S.hero.up[id] || 0; if (lvl >= G.FORGE_MAX) return 'Already at +' + G.FORGE_MAX + '.';
  const c = G.forgeCost(S, id); if (S.hero.gold < c) return 'Need ' + c + ' gold.';
  S.hero.gold -= c; S.hero.up[id] = lvl + 1; G.applyGear(S);
  emit(S, { e: 'forge', id, lvl: lvl + 1 });
  return null;
};
G.gearText = function (id, lvl) {
  const g = G.GEAR[id], lb = gearLevelBonus(g, lvl || 0), p = [];
  const atk = (g.atk || 0) + (lb.atk || 0), def = (g.def || 0) + (lb.def || 0), hp = (g.maxhp || 0) + (lb.maxhp || 0);
  if (atk) p.push('ATK +' + atk); if (def) p.push('DEF +' + def); if (hp) p.push('HP +' + hp);
  if (g.goldfind) p.push('+' + Math.round(g.goldfind * 100) + '% gold');
  if (g.xp) p.push('+' + Math.round(g.xp * 100) + '% XP');
  if (g.lifesteal) p.push('heal ' + g.lifesteal + ' per kill');
  if (g.thorns) p.push('thorns ' + g.thorns);
  if (g.regen) p.push('regen ' + g.regen + ' / 8 turns');
  return p.join(' · ');
};

/* ----------------------------------------------------------------- combat */
function heroDmgTo(S, K) { return Math.max(1, S.hero.atk - K.def); }
function enemyDmg(S, K) { return Math.max(1, K.atk - S.hero.def); }

function gainXp(S, n) {
  const H = S.hero; H.xp += n;
  while (H.xp >= G.xpNeed(H.lvl) && H.lvl < 20) {
    H.xp -= G.xpNeed(H.lvl); H.lvl++; H.maxhp += 5; H.hp = Math.min(H.maxhp, H.hp + 10); H.atk += 1;
    if (H.lvl % 2 === 0) H.def += 1;
    emit(S, { e: 'levelup', lvl: H.lvl });
  }
}

function killEnemy(S, e) {
  const K = G.ENEMIES[e.k];
  removeEnt(S, e);
  if (!K.respawn) take(S, e);
  const gb = S.hero.gb || {};
  const gold = e.minion ? 0 : Math.round(K.gold * (1 + (gb.goldfind || 0))), xp = e.minion ? 0 : Math.round(K.xp * (1 + (gb.xp || 0)));
  S.hero.gold += gold;
  if (gb.lifesteal && !e.minion && S.hero.hp > 0) {
    const h = Math.min(gb.lifesteal, S.hero.maxhp - S.hero.hp);
    if (h > 0) { S.hero.hp += h; emit(S, { e: 'heal', x: S.p.x, y: S.p.y, v: h }); }
  }
  emit(S, { e: 'kill', x: e.x, y: e.y, k: e.k, gold, xp, boss: !!K.boss });
  gainXp(S, xp);
  if (K.boss) {
    S.flags[K.boss] = 1;
    S.ents.push({ id: S.nextId++, t: 'shard', x: e.x, y: e.y, n: K.shard, key: S.map + ':boss:' + K.boss });
    // minions vanish with the boss
    S.ents.filter(m => m.t === 'enemy' && m.minion).forEach(m => { removeEnt(S, m); emit(S, { e: 'kill', x: m.x, y: m.y, k: m.k, gold: 0, xp: 0 }); });
    emit(S, { e: 'boss', k: e.k });
    if (K.gear) G.addGear(S, K.gear, 'boss');
  } else if (K.drop && !e.minion) {
    S.ents.push({ id: S.nextId++, t: K.drop, x: e.x, y: e.y, key: undefined });
  }
}

function attackEnemy(S, e) {
  const K = G.ENEMIES[e.k];
  if (e.hidden) { e.hidden = false; }
  const dmg = heroDmgTo(S, K);
  e.hp -= dmg;
  emit(S, { e: 'hit', x: e.x, y: e.y, dmg, who: 'enemy', k: e.k });
  if (e.hp <= 0) killEnemy(S, e);
}

function hurtHero(S, dmg, from, kind) {
  S.hero.hp -= dmg;
  emit(S, { e: 'hit', x: S.p.x, y: S.p.y, dmg, who: 'hero', from, kind });
  if (S.hero.hp <= 0) { S.hero.hp = 0; S.dead = true; emit(S, { e: 'dead' }); return; }
  const th = S.hero.gb && S.hero.gb.thorns;
  if (th && kind === 'melee' && from && from.t === 'enemy' && S.ents.indexOf(from) >= 0) {   // briar mail bites back
    from.hp -= th; emit(S, { e: 'hit', x: from.x, y: from.y, dmg: th, who: 'enemy', k: from.k });
    if (from.hp <= 0) killEnemy(S, from);
  }
}

/* ----------------------------------------------------------- player moves */
function arrive(S) {
  const p = S.p;
  const e = entAt(S, p.x, p.y);
  if (e) {
    switch (e.t) {
      case 'key': S.hero.keys++; removeEnt(S, e); take(S, e); emit(S, { e: 'pickup', what: 'key', x: p.x, y: p.y }); msg(S, 'Picked up a key.'); break;
      case 'potion': S.hero.potions++; removeEnt(S, e); take(S, e); emit(S, { e: 'pickup', what: 'potion', x: p.x, y: p.y }); msg(S, 'Found a healing potion.'); break;
      case 'coin': { const v = e.v || 5; S.hero.gold += v; removeEnt(S, e); take(S, e); emit(S, { e: 'pickup', what: 'coin', v, x: p.x, y: p.y }); break; }
      case 'heart': S.hero.hp = Math.min(S.hero.maxhp, S.hero.hp + 12); removeEnt(S, e); take(S, e); emit(S, { e: 'pickup', what: 'heart', x: p.x, y: p.y }); msg(S, 'A warm heart restores 12 HP.'); break;
      case 'sword': S.hero.atk += 2; removeEnt(S, e); take(S, e); emit(S, { e: 'pickup', what: 'sword', x: p.x, y: p.y }); msg(S, 'A sharper blade! ATK +2.'); break;
      case 'armor': S.hero.def += 2; removeEnt(S, e); take(S, e); emit(S, { e: 'pickup', what: 'armor', x: p.x, y: p.y }); msg(S, 'Sturdy armour! DEF +2.'); break;
      case 'shard': {
        S.flags['shard' + e.n] = 1; removeEnt(S, e); take(S, e);
        emit(S, { e: 'pickup', what: 'shard', n: e.n, x: p.x, y: p.y });
        const cnt = [1, 2, 3, 4].filter(n => S.flags['shard' + n]).length;
        msg(S, 'You found a Crown Shard! (' + cnt + '/4)');
        if (cnt === 4) { S.won = true; emit(S, { e: 'win' }); }
        break;
      }
      case 'portal': S.portalTo = { to: e.to, at: e.at }; break;
    }
  }
  if (T(S, p.x, p.y) === 'x' && !S.dead) {
    hurtHero(S, 3, null, 'spikes');
    emit(S, { e: 'sfx', n: 'spike' });
  }
}

function movePlayerTo(S, x, y, dir) {
  S.p.x = x; S.p.y = y;
  const [dx, dy] = D[dir];
  for (let i = 0; i < 60; i++) {
    arrive(S);
    if (S.dead || S.portalTo) break;
    if (T(S, S.p.x, S.p.y) !== '~') break;
    const nx = S.p.x + dx, ny = S.p.y + dy;
    if (!inb(S, nx, ny) || !WALK.has(T(S, nx, ny))) break;
    const e = entAt(S, nx, ny);
    if (e && !PICKUP.has(e.t) && e.t !== 'portal') break;
    S.p.x = nx; S.p.y = ny;
    emit(S, { e: 'slide' });
  }
}

function playerMove(S, dir) {
  const [dx, dy] = D[dir];
  const p = S.p; p.dir = dir;
  const nx = p.x + dx, ny = p.y + dy;
  if (!inb(S, nx, ny)) return false;
  const t = T(S, nx, ny);
  const e = entAt(S, nx, ny);
  if (e) {
    switch (e.t) {
      case 'enemy': attackEnemy(S, e); return true;
      case 'npc': emit(S, { e: 'talk', key: e.key, id: e.id }); return false;
      case 'block':
        if (!pushBlock(S, e, dir)) { emit(S, { e: 'bump' }); return false; }
        movePlayerTo(S, nx, ny, dir); return true;
      case 'door':
        if (S.hero.keys > 0) {
          S.hero.keys--; removeEnt(S, e); take(S, e);
          emit(S, { e: 'door', x: nx, y: ny }); msg(S, 'The key turns. The door swings open.');
          return true;
        }
        msg(S, 'Locked. You need a key.'); emit(S, { e: 'bump' }); return false;
      case 'chest': openChest(S, e); return true;
      case 'capture': captureBuilding(S, e); return true;
      default: break; // pickups / portals are walkable
    }
  }
  if (!WALK.has(t)) { emit(S, { e: 'bump' }); return false; }
  movePlayerTo(S, nx, ny, dir);
  return true;
}

function openChest(S, e) {
  if (e.open) { msg(S, 'The chest is empty.'); return; }
  e.open = true; take(S, e);
  const c = e.c || { gold: 10 };
  const H = S.hero; const parts = [];
  if (c.gold) { H.gold += c.gold; parts.push(c.gold + ' gold'); }
  if (c.potions) { H.potions += c.potions; parts.push(c.potions + ' potion' + (c.potions > 1 ? 's' : '')); }
  if (c.keys) { H.keys += c.keys; parts.push(c.keys + ' key' + (c.keys > 1 ? 's' : '')); }
  if (c.gear) { G.addGear(S, c.gear, 'chest'); parts.push((G.GEAR[c.gear] || {}).name || 'gear'); }
  if (c.atk) { H.atk += c.atk; parts.push('ATK +' + c.atk); }
  if (c.def) { H.def += c.def; parts.push('DEF +' + c.def); }
  if (c.maxhp) { H.maxhp += c.maxhp; H.hp += c.maxhp; parts.push('Max HP +' + c.maxhp); }
  emit(S, { e: 'chest', x: e.x, y: e.y });
  msg(S, 'Chest: ' + (parts.join(', ') || 'dust') + '.');
}

function captureBuilding(S, e) {
  if (e.captured) { msg(S, 'Already yours.'); return; }
  e.captured = true; take(S, e);
  S.hero.gold += 10;
  emit(S, { e: 'capture', x: e.x, y: e.y });
  msg(S, 'Outpost captured! +10 gold.');
}

function usePotion(S) {
  const H = S.hero;
  if (H.potions <= 0) { msg(S, 'No potions left.'); return false; }
  if (H.hp >= H.maxhp) { msg(S, 'You are already at full health.'); return false; }
  H.potions--; H.hp = Math.min(H.maxhp, H.hp + 20);
  emit(S, { e: 'heal', x: S.p.x, y: S.p.y, v: 20 });
  return true;
}

/* ---------------------------------------------------------------- belts */
function beltPhase(S) {
  if (!S.hasBelts) return;
  const movers = [];
  if (BELT[T(S, S.p.x, S.p.y)]) movers.push({ k: 'p', done: false });
  for (const e of S.ents) if ((e.t === 'block' || e.t === 'enemy') && BELT[T(S, e.x, e.y)]) movers.push({ k: 'e', e, done: false });
  if (!movers.length) return;
  for (let pass = 0; pass < 5; pass++) {
    let any = false;
    for (const m of movers) {
      if (m.done) continue;
      const cur = m.k === 'p' ? S.p : m.e;
      const bd = BELT[T(S, cur.x, cur.y)];
      if (!bd) continue;
      const [dx, dy] = D[bd];
      const nx = cur.x + dx, ny = cur.y + dy;
      const nt = T(S, nx, ny);
      if (m.k === 'p') {
        if (!WALK.has(nt)) continue;
        const e2 = entAt(S, nx, ny);
        if (e2 && !PICKUP.has(e2.t) && e2.t !== 'portal') continue;
        S.p.x = nx; S.p.y = ny; m.done = true; any = true;
        arrive(S);
        if (S.dead || S.portalTo) return;
      } else {
        const isBlock = m.e.t === 'block';
        if (!(WALK.has(nt) || (isBlock && nt === 'w'))) continue;
        if (!isBlock && nt === 'x') continue;
        if (occ(S, nx, ny)) continue;
        m.e.x = nx; m.e.y = ny; m.done = true; any = true;
        if (isBlock && (nt === 'w' || nt === 'x')) { removeEnt(S, m.e); fillCell(S, nx, ny); }
      }
    }
    if (!any) break;
  }
}

/* -------------------------------------------------------------- enemy AI */
function freeForEnemy(S, x, y) {
  if (!inb(S, x, y)) return false;
  const t = T(S, x, y);
  if (!WALK.has(t) || t === 'x') return false;
  return !occ(S, x, y);
}

// BFS: first step toward the hero (cells adjacent to hero count as goal)
function stepToward(S, e, maxR) {
  const w = S.w;
  const start = e.y * w + e.x;
  const prev = new Map(); prev.set(start, -1);
  let frontier = [start];
  let goal = -1;
  for (let r = 0; r < maxR && frontier.length && goal < 0; r++) {
    const next = [];
    for (const c of frontier) {
      const cx = c % w, cy = (c / w) | 0;
      for (const k in D) {
        const nx = cx + D[k][0], ny = cy + D[k][1];
        if (!inb(S, nx, ny)) continue;
        const ni = ny * w + nx;
        if (prev.has(ni)) continue;
        if (nx === S.p.x && ny === S.p.y) { prev.set(ni, c); goal = ni; break; }
        if (!freeForEnemy(S, nx, ny)) continue;
        prev.set(ni, c); next.push(ni);
      }
      if (goal >= 0) break;
    }
    frontier = next;
  }
  if (goal < 0) return null;
  let c = goal, pc = prev.get(c);
  while (pc !== start && pc !== -1) { c = pc; pc = prev.get(c); }
  if (pc === -1) return null; // already adjacent
  return [c % w, (c / w) | 0];
}

function losClear(S, x1, y1, x2, y2) {
  const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
  let x = x1 + dx, y = y1 + dy;
  while (x !== x2 || y !== y2) {
    const t = T(S, x, y);
    if (!(WALK.has(t) || t === 'w')) return false;
    if (entAt(S, x, y)) return false;
    x += dx; y += dy;
  }
  return true;
}

function spawnMinion(S, e, K) {
  const sm = K.summon;
  const cnt = S.ents.filter(m => m.t === 'enemy' && m.minion).length;
  if (cnt >= sm.max) return;
  const cand = [];
  for (const k in D) { const nx = e.x + D[k][0], ny = e.y + D[k][1]; if (freeForEnemy(S, nx, ny)) cand.push([nx, ny]); }
  if (!cand.length) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = e.x + dx, ny = e.y + dy; if (freeForEnemy(S, nx, ny)) cand.push([nx, ny]); }
  }
  if (!cand.length) return;
  cand.sort((a, b) => (Math.abs(a[0] - S.p.x) + Math.abs(a[1] - S.p.y)) - (Math.abs(b[0] - S.p.x) + Math.abs(b[1] - S.p.y)));
  const [nx, ny] = cand[S.turn % Math.min(2, cand.length)];
  const MK = G.ENEMIES[sm.kind];
  S.ents.push({ id: S.nextId++, t: 'enemy', k: sm.kind, x: nx, y: ny, hp: MK.hp, dir: 'R', cd: 0, sc: 0, minion: true });
  emit(S, { e: 'summon', x: nx, y: ny });
}

function enemyAct(S, e) {
  const K = G.ENEMIES[e.k];
  const d = dist(e, S.p);
  if (e.hidden) {
    if (d <= 1) { e.hidden = false; emit(S, { e: 'reveal', x: e.x, y: e.y }); } else return;
  }
  if (K.summon && d <= (K.sight || 9)) {
    e.sc++;
    if (e.sc % K.summon.every === 0) { spawnMinion(S, e, K); return; }
  }
  // ranged attack
  if (K.range && (e.x === S.p.x || e.y === S.p.y) && d <= K.range && d > 1 && losClear(S, e.x, e.y, S.p.x, S.p.y)) {
    emit(S, { e: 'bolt', x1: e.x, y1: e.y, x2: S.p.x, y2: S.p.y });
    hurtHero(S, enemyDmg(S, K), e, 'bolt');
    return;
  }
  if (K.slow) { e.cd = (e.cd || 0) + 1; if (e.cd % 2 === 1) return; } // slow = acts every other turn
  if (d === 1) { hurtHero(S, enemyDmg(S, K), e, 'melee'); emit(S, { e: 'lunge', x: e.x, y: e.y, tx: S.p.x, ty: S.p.y }); return; }
  if (K.ai === 'guard') return;
  if (K.ai === 'patrol') {
    for (let tries = 0; tries < 2; tries++) {
      const [dx, dy] = D[e.dir];
      const nx = e.x + dx, ny = e.y + dy;
      if (freeForEnemy(S, nx, ny)) { e.x = nx; e.y = ny; return; }
      e.dir = OPP[e.dir];
    }
    return;
  }
  if (K.ai === 'chase') {
    if (d > (K.sight || 6)) return;
    const steps = K.speed || 1;
    for (let s = 0; s < steps; s++) {
      if (dist(e, S.p) === 1) { if (s > 0) { hurtHero(S, enemyDmg(S, K), e, 'melee'); emit(S, { e: 'lunge', x: e.x, y: e.y, tx: S.p.x, ty: S.p.y }); } break; }
      const nxt = stepToward(S, e, 16);
      if (!nxt) break;
      e.x = nxt[0]; e.y = nxt[1];
    }
  }
}

function enemyPhase(S) {
  const list = S.ents.filter(e => e.t === 'enemy');
  for (const e of list) {
    if (S.ents.indexOf(e) < 0) continue;
    enemyAct(S, e);
    if (S.dead) break;
  }
}

/* --------------------------------------------------------------- the turn */
G.step = function (S, cmd) {
  S.ev = [];
  if (S.dead || S.won || S.portalTo) return S.ev;
  let acted = false;
  if (cmd === 'W') acted = true;
  else if (cmd === 'P') acted = usePotion(S);
  else if (D[cmd]) acted = playerMove(S, cmd);
  if (!acted) return S.ev;
  S.turn++;
  const rg = S.hero.gb && S.hero.gb.regen;
  if (rg && S.turn % 8 === 0 && S.hero.hp > 0 && S.hero.hp < S.hero.maxhp) {
    const h = Math.min(rg, S.hero.maxhp - S.hero.hp); S.hero.hp += h; emit(S, { e: 'heal', x: S.p.x, y: S.p.y, v: h });
  }
  if (!S.dead && !S.portalTo) beltPhase(S);
  updateGates(S);
  if (!S.dead && !S.portalTo) enemyPhase(S);
  updateGates(S);
  reveal(S);
  S.acted = true;
  return S.ev;
};

/* ------------------------------------------------------------- shop etc. */
G.SHOP = [
  { id: 'potion', name: 'Healing Potion', desc: 'Restores 20 HP', price: 12, apply(S) { S.hero.potions++; } },
  { id: 'sword', name: 'Iron Sword', desc: 'ATK +2 (one time)', price: 40, once: true, apply(S) { S.hero.atk += 2; } },
  { id: 'shield', name: 'Oak Shield', desc: 'DEF +2 (one time)', price: 40, once: true, apply(S) { S.hero.def += 2; } },
  { id: 'key', name: 'Spare Key', desc: 'Opens one locked door', price: 25, apply(S) { S.hero.keys++; } },
  { id: 'elixir', name: 'Hearty Elixir', desc: 'Max HP +10 (one time)', price: 70, once: true, apply(S) { S.hero.maxhp += 10; S.hero.hp += 10; } },
];
G.buyGear = function (S, id) {
  const g = G.GEAR[id]; if (!g || !g.price) return 'no such item';
  if (S.hero.bag.indexOf(id) >= 0) return 'Sold out - you already own that.';
  if (S.hero.gold < g.price) return 'Not enough gold.';
  S.hero.gold -= g.price; G.addGear(S, id, 'shop'); return null;
};
G.buy = function (S, id) {
  const it = G.SHOP.find(i => i.id === id);
  if (!it) return 'no such item';
  if (it.once && S.flags['bought_' + id]) return 'Sold out - you already own that.';
  if (S.hero.gold < it.price) return 'Not enough gold.';
  S.hero.gold -= it.price; it.apply(S);
  if (it.once) S.flags['bought_' + id] = 1;
  return null;
};

// run a dialog action returned by G.talk()
G.act = function (S, a) {
  if (!a) return;
  if (a === 'heal') { S.hero.hp = S.hero.maxhp; emit(S, { e: 'heal', x: S.p.x, y: S.p.y, v: 99 }); }
  else if (a.removeNpc) {
    const e = S.ents.find(n => n.t === 'npc' && n.key === a.removeNpc);
    if (e) { removeEnt(S, e); take(S, e); }
  } else if (a.flag) S.flags[a.flag] = 1;
  else if (a.gold) S.hero.gold += a.gold;
  else if (a.potions) S.hero.potions += a.potions;
};

G.shardCount = function (S) { return [1, 2, 3, 4].filter(n => S.flags['shard' + n]).length; };

})();
