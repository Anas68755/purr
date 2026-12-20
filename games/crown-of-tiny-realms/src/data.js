/* Crown of Tiny Realms - static game data: enemies, dialogue, maps. */
var G = globalThis.G = globalThis.G || {};
(function () {
'use strict';

/* ------------------------------------------------------------- atlases */
// ref format: 'x:n' where x = atlas letter, n = tile index
G.ATLAS = {
  d: { src: 'd', cols: 12, ts: 16 }, t: { src: 't', cols: 12, ts: 16 }, f: { src: 'f', cols: 12, ts: 16 },
  s: { src: 's', cols: 12, ts: 16 }, b: { src: 'b', cols: 18, ts: 16 }, m: { src: 'm', cols: 5, ts: 8 },
};

/* ------------------------------------------------------------- enemies */
const E = {
  // ---- crypt
  bat:     { ch: 'f', name: 'Cave Bat',     spr: 'd:120', hp: 4,  atk: 3, def: 0, xp: 3,  gold: 1,  ai: 'chase', sight: 6, speed: 2 },
  slime:   { ch: 'z', name: 'Slime',        spr: 'd:108', hp: 8,  atk: 3, def: 0, xp: 4,  gold: 2,  ai: 'chase', sight: 5, slow: 1 },
  rat:     { ch: 'r', name: 'Crypt Rat',    spr: 'd:124', hp: 5,  atk: 3, def: 0, xp: 3,  gold: 2,  ai: 'chase', sight: 5 },
  spider:  { ch: 's', name: 'Spider',       spr: 'd:122', hp: 8,  atk: 5, def: 0, xp: 6,  gold: 3,  ai: 'chase', sight: 4 },
  ghost:   { ch: 'e', name: 'Ghost',        spr: 'd:121', hp: 10, atk: 6, def: 1, xp: 9,  gold: 4,  ai: 'chase', sight: 5, slow: 1 },
  goblin:  { ch: 'n', name: 'Goblin',       spr: 'd:112', hp: 10, atk: 5, def: 1, xp: 7,  gold: 3,  ai: 'chase', sight: 6 },
  cyclops: { ch: 'o', name: 'Cyclops',      spr: 'd:109', hp: 20, atk: 7, def: 1, xp: 14, gold: 8,  ai: 'guard' },
  crab:    { ch: 'q', name: 'Rock Crab',    spr: 'd:110', hp: 12, atk: 6, def: 2, xp: 8,  gold: 5,  ai: 'patrol', axis: 'h' },
  mage:    { ch: 'j', name: 'Dark Mage',    spr: 'd:111', hp: 8,  atk: 6, def: 0, xp: 10, gold: 6,  ai: 'guard', range: 5 },
  mimic:   { ch: 'm', name: 'Mimic',        spr: 'd:92',  hp: 16, atk: 6, def: 1, xp: 12, gold: 15, ai: 'guard', disguise: true },
  warden:  { ch: '!', name: 'Hollow Warden', spr: 'd:97', hp: 42, atk: 8, def: 2, xp: 40, gold: 40, ai: 'chase', sight: 9, slow: 1, big: 1.5,
             boss: 'boss1', shard: 1, gear: 'vampire_blade', summon: { kind: 'bat', every: 4, max: 3 } },
  // ---- works
  botg:    { ch: 'g', name: 'Bolt Bot',     spr: 'f:110', hp: 14, atk: 6, def: 2, xp: 10, gold: 5,  ai: 'chase', sight: 6, slow: 1 },
  truck:   { ch: 't', name: 'Cargo Truck',  spr: 'f:98',  hp: 18, atk: 7, def: 3, xp: 12, gold: 6,  ai: 'patrol', axis: 'h' },
  truckv:  { ch: 'i', name: 'Cargo Truck',  spr: 'f:98',  hp: 18, atk: 7, def: 3, xp: 12, gold: 6,  ai: 'patrol', axis: 'v' },
  siren:   { ch: 'l', name: 'Alarm Turret', spr: 'f:129', hp: 10, atk: 6, def: 0, xp: 10, gold: 6,  ai: 'guard', range: 5 },
  gear:    { ch: 'G', name: 'Grinder Gear', spr: 'f:114', hp: 16, atk: 7, def: 4, xp: 11, gold: 5,  ai: 'guard' },
  foreman: { ch: '%', name: 'Iron Foreman', spr: 'f:120', hp: 56, atk: 9, def: 3, xp: 55, gold: 60, ai: 'chase', sight: 9, slow: 1, big: 1.5,
             boss: 'boss2', shard: 2, gear: 'ruby_ring', summon: { kind: 'botg', every: 5, max: 2 } },
  // ---- slopes
  yeti:    { ch: 'Y', name: 'Yeti',         spr: 's:78',  hp: 20, atk: 8, def: 2, xp: 16, gold: 8,  ai: 'chase', sight: 6, slow: 1 },
  skier:   { ch: 'K', name: 'Rogue Skier',  spr: 's:70',  hp: 12, atk: 7, def: 1, xp: 12, gold: 6,  ai: 'chase', sight: 7, speed: 2 },
  yetiking:{ ch: '&', name: 'Yeti King',    spr: 's:80',  hp: 70, atk: 11, def: 3, xp: 70, gold: 80, ai: 'chase', sight: 9, slow: 1, big: 1.5,
             boss: 'boss3', shard: 3, gear: 'samurai_sword', summon: { kind: 'skier', every: 5, max: 2 } },
  // ---- field
  soldier: { ch: 'S', name: 'Red Soldier',  spr: 'b:160', hp: 18, atk: 9, def: 3, xp: 16, gold: 8,  ai: 'chase', sight: 6 },
  rifle:   { ch: 'A', name: 'Orange Rifleman', spr: 'b:178', hp: 14, atk: 8, def: 1, xp: 14, gold: 8, ai: 'guard', range: 4 },
  guardsm: { ch: 'N', name: 'Blue Sentry',  spr: 'b:142', hp: 16, atk: 8, def: 3, xp: 14, gold: 8,  ai: 'patrol', axis: 'v' },
  tank:    { ch: 'Q', name: 'Iron Tank',    spr: 'b:151', hp: 32, atk: 11, def: 5, xp: 30, gold: 15, ai: 'chase', sight: 7, slow: 1 },
  warlord: { ch: '?', name: 'The Warlord',  spr: 'b:169', hp: 95, atk: 15, def: 5, xp: 150, gold: 200, ai: 'chase', sight: 12, slow: 1, big: 1.6,
             boss: 'boss4', shard: 4, gear: 'dragon_scale', summon: { kind: 'soldier', every: 4, max: 3 } },
};
G.ENEMIES = {}; G.ENEMIES_BY_CH = {};
Object.keys(E).forEach(k => {
  E[k].k = k;
  if (G.ENEMIES_BY_CH[E[k].ch]) throw new Error('duplicate enemy char ' + E[k].ch);
  G.ENEMIES[k] = E[k]; G.ENEMIES_BY_CH[E[k].ch] = E[k];
});

/* ------------------------------------------------------------ dialogue */
const D = G.DIALOG = {};
D.elder = S => {
  const n = G.shardCount(S);
  const L = n === 0 ? [
    'Welcome, traveller, to Pebble Village!',
    'The Crown of Tiny Realms has shattered into four Crown Shards, and monsters now guard each one.',
    'One lies in the Crypt to the west. One in the clanking Tiny Works to the east. One high on the icy Slopes up north-east. The fourth waits with the Warlord, beyond the south gate.',
    'Walk into things to push, fight and open them. Press Z to undo a step and R to restart a room. Puzzles reward patience, not haste.'
  ] : n < 3 ? [
    'You carry ' + n + ' shard' + (n > 1 ? 's' : '') + '. Splendid!',
    'The guard at the south gate will let you pass once you hold three. Spend your gold at Pip\'s stall before you go.'
  ] : [
    'Three shards! The crown is nearly whole.',
    'Speak to the guard at the south gate. The Warlord and the last shard are waiting in the Field.'
  ];
  return { lines: L };
};
D.merchant = S => ({ lines: ['Welcome to Pip\'s Wares! Gold for goods, friend.'], shop: true });
D.guard = S => {
  if (G.shardCount(S) >= 3) return { lines: ['Three Crown Shards... You have earned this.', 'The gate is open. Good fortune, hero.'], act: { removeNpc: 'guard' } };
  return { lines: ['Halt! The Warlord\'s Field is no place for the untested.', 'Bring me three Crown Shards (' + G.shardCount(S) + '/3 so far) and I will open the gate.'] };
};
D.farmer = S => ({ lines: [
  'My garden is full of treasure, but the gate only opens while a heavy stone rests on the glowing pad.',
  'Careful - a block pushed against a wall or into a corner can never be moved again. Press R if you get stuck!'] });
D.pip = S => S.flags.pip_gift ? { lines: ['Spikes hurt. Fill them with a block. Pits too!'] }
  : { lines: ['Psst! Take this potion, adventurer. Dungeons are full of pits and spikes - push blocks into them to make a safe path.'], act: [{ potions: 1 }, { flag: 'pip_gift' }] };
D.fountain = S => ({ lines: ['The fountain sparkles. You feel completely refreshed!'], act: 'heal' });
D.engineer = S => ({ lines: [
  'Conveyor belts carry everything - you, blocks, even monsters. Press Space to wait a turn and let the belts work.',
  'A block pushed onto a belt rides to the end. Spikes and pits swallow blocks and are filled in for good.'] });
D.ranger = S => ({ lines: [
  'On ice you slide until something stops you. Rocks and trees are your brakes.',
  'Snowmen slide too! A snowman on a pressure pad keeps the gate open for you.'] });
D.crypthint = S => ({ lines: ['Stone slabs sink into pits and spikes. Two pits need two slabs - plan the order.'] });
D.fieldhint = S => ({ lines: ['Capture every outpost to open the Warlord\'s fortress gate. Walk into a building to take it. Don\'t forget the flank route over the river!'] });

const SIGN = t => ({ key: 'sign', name: 'Sign', spr: 't:83', text: t });
D.sign = (S, e) => ({ lines: [e && e.text ? e.text : '...'] });

/* ------------------------------------------------------------ map builder */
function MB(w, h, fill) {
  const g = []; for (let y = 0; y < h; y++) g.push(new Array(w).fill(fill === undefined ? '#' : fill));
  const m = {
    w, h, g,
    set(x, y, c) { if (x < 0 || y < 0 || x >= w || y >= h) throw new Error('set oob ' + x + ',' + y); g[y][x] = c; return m; },
    rect(x, y, ww, hh, c) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) m.set(i, j, c === undefined ? '.' : c); return m; },
    hline(x1, x2, y, c) { for (let i = x1; i <= x2; i++) m.set(i, y, c); return m; },
    vline(x, y1, y2, c) { for (let j = y1; j <= y2; j++) m.set(x, j, c); return m; },
    stamp(x, y, rows) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ' ') m.set(x + i, y + j, r[i] === '_' ? ' ' : r[i]); }); return m; },
    at(x, y) { return g[y][x]; },
    rows() { return g.map(r => r.join('')); },
  };
  return m;
}
G.MB = MB;

const OBJ_BASE = '@OkLp$*CyuhB567890=';
function splitLayers(rows, extraObj) {
  const objs = new Set(OBJ_BASE.split('')); extraObj.forEach(c => objs.add(c));
  Object.keys(G.ENEMIES_BY_CH).forEach(c => objs.add(c));
  const T = [], O = [];
  rows.forEach(r => {
    let t = '', o = '';
    for (const c of r) { if (objs.has(c)) { t += '.'; o += c; } else { t += c; o += '.'; } }
    T.push(t); O.push(o);
  });
  return { T, O };
}
G.MAPS = {};
G.splitLayers = splitLayers;
function def(id, mb, o) {
  const extra = Object.keys(o.portals || {});
  const { T, O } = splitLayers(mb.rows ? mb.rows() : mb, extra);
  (o.under || []).forEach(([x, y, c]) => { T[y] = T[y].slice(0, x) + c + T[y].slice(x + 1); });
  G.MAPS[id] = Object.assign({ id, T, O }, o);
}

G.def = (...a) => def(...a);
/* ================================================================ VILLAGE */
(function village() {
  const W = 30, H = 24;
  const m = MB(W, H, '.');
  const V = []; for (let y = 0; y < H; y++) V.push(new Array(W).fill(null));
  const signs = [];
  // border of trees
  m.hline(0, W - 1, 0, '#').hline(0, W - 1, H - 1, '#').vline(0, 0, H - 1, '#').vline(W - 1, 0, H - 1, '#');
  // roads
  m.hline(1, 28, 11, ',').vline(15, 1, 22, ',').vline(28, 3, 11, ',');
  // pip's market square
  m.rect(14, 10, 3, 3, ',');
  const house = (x, y, w, grey, doorOff, doorRef) => {
    const roof1 = grey ? [48, 49, 50] : [52, 53, 54], roof2 = grey ? [60, 61, 62] : [64, 65, 66];
    const wall = grey ? [76, 77] : [72, 73], win = grey ? 88 : 84;
    for (let i = 0; i < w; i++) {
      const k = i === 0 ? 0 : (i === w - 1 ? 2 : 1);
      V[y][x + i] = 't:' + roof1[k]; V[y + 1][x + i] = 't:' + roof2[k];
      V[y + 2][x + i] = 't:' + (i === doorOff ? doorRef : (i % 2 === 0 ? win : wall[i % 2]));
      m.set(x + i, y, '['); m.set(x + i, y + 1, '['); m.set(x + i, y + 2, '[');
    }
  };
  house(5, 3, 4, false, 1, 85);            // elder's cottage, door at (6,5)
  house(21, 3, 4, true, 1, 89);            // pip's shop, door (22,5)
  house(21, 15, 4, false, 1, 85);          // farmer's house
  // works building (portal F is the door)
  for (let i = 0; i < 3; i++) {
    V[8][25 + i] = 't:' + [48, 49, 50][i]; V[9][25 + i] = 't:' + [60, 61, 62][i];
    m.set(25 + i, 8, '['); m.set(25 + i, 9, '[');
  }
  V[10][25] = 't:76'; m.set(25, 10, '['); V[10][27] = 't:77'; m.set(27, 10, '[');
  // crypt entrance: stone gatehouse
  for (let i = 0; i < 3; i++) { V[9][1 + i] = 't:' + [99, 100, 101][i]; m.set(1 + i, 9, '['); }
  V[10][1] = 't:126'; m.set(1, 10, '['); V[10][3] = 't:126'; m.set(3, 10, '[');
  // market stall decor
  const decor = (x, y, ref) => { V[y][x] = ref; m.set(x, y, '['); };
  decor(20, 6, 't:107'); decor(24, 6, 't:107'); decor(25, 6, 't:106');
  decor(18, 9, 't:131'); decor(12, 9, 't:130');
  decor(27, 15, 't:94'); decor(27, 16, 't:94');
  // citadel gate approach
  m.vline(14, 18, 22, ';').vline(16, 18, 22, ';');
  for (let y = 18; y <= 22; y++) { V[y][14] = null; V[y][16] = null; }
  decor(13, 20, 't:112'); decor(17, 20, 't:112'); // little stone pillars
  m.set(13, 20, '[');
  // garden (tutorial puzzle): fenced, gate at (9,17)
  m.hline(3, 9, 14, ';').hline(3, 9, 20, ';').vline(3, 14, 20, ';').vline(9, 14, 20, ';');
  m.set(9, 17, '1');
  m.set(13, 18, 'a');
  // objects
  const O = (x, y, c) => { if (m.at(x, y) === '#' || m.at(x, y) === '[') throw new Error('village obj on solid ' + x + ',' + y); m.set(x, y, c); };
  O(2, 11, 'E'); O(26, 10, 'F'); O(28, 3, 'H'); O(15, 21, 'I');
  O(6, 6, '5'); O(22, 6, '6'); O(15, 19, '7'); O(23, 18, '8'); O(16, 9, '0'); O(15, 12, '9');
  O(2, 12, '@'); // new-game start just south of the crypt gate
  // garden contents
  O(11, 16, 'O'); O(5, 17, 'C'); O(7, 19, 'p'); O(6, 15, '$'); O(8, 15, '$');
  const sign = (x, y, t) => { O(x, y, '='); signs.push({ x, y, t }); };
  sign(4, 12, 'THE CRYPT - West. Beware of bats! Push stone slabs into pits and spikes to make a path.');
  sign(24, 12, 'THE TINY WORKS - East. Conveyor belts carry everything. Wait with Space.');
  sign(27, 5, 'THE SLOPES - North-east by gondola. Ice makes you slide until something stops you.');
  sign(11, 13, 'Pebble Village. Fountain heals. Pip sells supplies. Farmer\'s garden: puzzle for treasure!');
  signs.sort((a, b) => a.y - b.y || a.x - b.x);
  // monsters in the meadow (very tame): a few rats near the garden for first XP
  O(12, 17, 'r');
  O(18, 14, 'r');
  // trees: deterministic clumps
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const keepClear = (x, y) => {
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const c = m.at(xx, yy); if (c !== '.' && c !== '#') return true;
    }
    return false;
  };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (m.at(x, y) !== '.' || keepClear(x, y)) continue;
    if (x >= 10 && x <= 20 && y >= 9 && y <= 14) continue;
    if (hash(x, y) < 0.14) m.set(x, y, '#');
  }
  def('village', m, {
    name: 'Pebble Village', style: 'village', V,
    portals: {
      E: { to: 'crypt1', at: 'U', spr: 'd:9' }, F: { to: 'works1', at: 'U', spr: 't:78' },
      H: { to: 'slope1', at: 'U', spr: 's:55' }, I: { to: 'field', at: 'U', spr: 't:112' },
    },
    npcs: {
      '5': { key: 'elder', name: 'Elder Oak', spr: 'd:84' }, '6': { key: 'merchant', name: 'Pip the Merchant', spr: 'd:87' },
      '7': { key: 'guard', name: 'Gate Guard', spr: 'd:96' }, '8': { key: 'farmer', name: 'Farmer Fenn', spr: 'd:86' },
      '0': { key: 'pip', name: 'Little Mina', spr: 'd:99' }, '9': { key: 'fountain', name: 'Fountain', spr: 'd:32' },
      '=': signs.map(s => Object.assign(SIGN(s.t))),
    },
    chests: [{ gold: 30, maxhp: 5 }],
    latch: ['a'],
  });
})();

/* ================================================================ CRYPT 1 */
(function () {
  const m = MB(24, 15, '#');
  m.rect(1, 1, 6, 6).rect(8, 1, 9, 7).rect(18, 2, 5, 4).rect(3, 7, 1, 3).rect(1, 10, 11, 4).rect(18, 7, 5, 7);
  m.set(7, 4, 'L').set(17, 4, '1').set(13, 6, 'a').set(20, 6, 'L');
  m.set(11, 3, 'O');
  m.set(2, 12, 'U').set(10, 11, 'k').set(7, 11, 'f').set(1, 13, 'p');
  m.set(2, 3, 'C').set(4, 4, 'z').set(16, 1, 'h');
  m.set(20, 3, 'k').set(19, 4, '$');
  m.set(21, 8, 'C').set(21, 13, 'D').set(19, 10, 'f').set(19, 12, '$').set(20, 12, 'r');
  m.set(9, 12, '5');
  def('crypt1', m, {
    name: 'The Crypt - Level 1', style: 'dungeon',
    portals: { U: { to: 'village', at: 'E', spr: 'd:18' }, D: { to: 'crypt2', at: 'U', spr: 'd:6' } },
    npcs: { '5': { key: 'crypthint', name: 'Old Gravestone', spr: 'd:65' } },
    chests: [{ gold: 25, gear: 'leather_vest' }, { potions: 2, gold: 15 }],
    latch: [],
  });
})();

/* ================================================================ CRYPT 2 */
(function () {
  const m = MB(26, 18, '#');
  m.rect(10, 1, 15, 7);               // boss hall
  m.rect(1, 9, 8, 8).rect(10, 9, 8, 8); // start room, pit room
  m.rect(19, 12, 6, 5).rect(19, 9, 6, 2); // plate room, vault
  m.set(14, 8, 'L').set(9, 13, '.').set(18, 13, '.');
  for (let y = 9; y <= 16; y++) m.set(12, y, 'w').set(13, y, 'w');
  m.hline(19, 24, 11, '#').set(22, 11, '1');
  m.set(11, 10, 'O').set(11, 13, 'O');
  m.set(21, 14, 'O').set(23, 15, 'a');
  m.set(24, 12, 'x').set(24, 13, 'x').set(24, 14, 'x');
  m.set(2, 15, 'U').set(5, 10, 'f').set(6, 14, 'f').set(7, 9, 'p');
  m.set(17, 10, 'j').set(16, 15, 's').set(23, 16, 'f');
  m.set(22, 10, 'k').set(20, 9, '$').set(24, 9, 'C');
  m.set(17, 3, '!').set(24, 1, 'C').set(10, 7, 'h').set(12, 5, 'q').set(11, 1, 'p');
  def('crypt2', m, {
    name: 'The Crypt - Level 2', style: 'dungeon',
    portals: { U: { to: 'crypt1', at: 'D', spr: 'd:18' } },
    chests: [{ gold: 40, maxhp: 5 }, { potions: 2, atk: 1, gear: 'hunter_knife' }],
    latch: [], shardN: 1,
  });
})();

/* ================================================================ WORKS 1 */
(function () {
  const m = MB(28, 17, '#');
  m.rect(1, 8, 4, 7);                       // start room x1..4,y8..14
  m.set(5, 11, '.');                         // doorway
  m.rect(6, 9, 13, 5);                       // ring hall x6..18, y9..13
  // ring belts
  for (let x = 6; x <= 17; x++) m.set(x, 9, '>');
  m.set(18, 9, 'v'); for (let y = 10; y <= 12; y++) m.set(18, y, 'v');
  m.set(18, 13, '<'); for (let x = 7; x <= 17; x++) m.set(x, 13, '<');
  m.set(6, 13, '^'); for (let y = 10; y <= 12; y++) m.set(6, y, '^');
  m.set(14, 8, 'a').set(10, 14, 'a');       // plates in alcoves
  m.set(10, 9, 'O').set(14, 13, 'O');       // blocks on the ring
  m.set(19, 12, '1');                        // gate to the east region
  // east region: chasm with two belt bridges
  m.rect(20, 8, 8, 8);
  for (let y = 8; y <= 15; y++) for (let x = 21; x <= 23; x++) m.set(x, y, 'w');
  for (let x = 21; x <= 23; x++) { m.set(x, 10, '>'); m.set(x, 13, '<'); }
  m.set(2, 11, 'U').set(3, 9, 'p').set(1, 14, 'C').set(2, 13, '5');
  m.set(26, 12, 'D').set(27, 8, 'C').set(25, 10, 'g').set(26, 14, 'l').set(24, 15, 'h').set(27, 11, '$');
  def('works1', m, {
    name: 'The Tiny Works - Floor 1', style: 'factory',
    portals: { U: { to: 'village', at: 'F', spr: 'f:116' }, D: { to: 'works2', at: 'U', spr: 'f:116' } },
    npcs: { '5': { key: 'engineer', name: 'Engineer', spr: 'd:98' } },
    chests: [{ gold: 30, gear: 'chain_mail' }, { gold: 20, def: 1, potions: 1 }],
    under: [[10, 9, '>'], [14, 13, '<']],
    latch: [],
  });
})();

/* ================================================================ WORKS 2 */
(function () {
  const m = MB(26, 18, '#');
  m.rect(1, 9, 15, 8);
  m.set(16, 12, 'x').set(17, 12, 'x').set(18, 12, 'L');
  m.rect(19, 9, 6, 8);
  for (let x = 8; x <= 15; x++) m.set(x, 12, '>');
  m.set(3, 10, 'O').set(6, 15, 'O').set(10, 10, 'O');
  m.set(2, 12, 'U').set(2, 15, 'k').set(4, 14, 'g').set(14, 10, 'l').set(8, 15, 'G').set(14, 16, 'C').set(1, 9, 'h');
  m.set(22, 12, '%').set(24, 9, 'C').set(19, 16, 'h').set(24, 16, 'p');
  def('works2', m, {
    name: 'The Tiny Works - Floor 2', style: 'factory',
    portals: { U: { to: 'works1', at: 'D', spr: 'f:116' } },
    chests: [{ gold: 35, atk: 1, gear: 'frost_brand' }, { gold: 50, potions: 2, maxhp: 5 }],
    latch: [], shardN: 2,
  });
})();

/* ================================================================ FIELD */
(function () {
  const W = 34, H = 22;
  const m = MB(W, H, '.');
  m.hline(0, W - 1, 0, '#').hline(0, W - 1, H - 1, '#').vline(0, 0, H - 1, '#').vline(W - 1, 0, H - 1, '#');
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x1b873593; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (hash(x, y) < 0.1) m.set(x, y, '#');
  // clear lanes around important spots
  const clear = (x, y, w, h) => m.rect(x, y, w, h);
  clear(1, 17, 6, 4); clear(6, 3, 4, 4); clear(6, 15, 5, 4); clear(19, 3, 5, 4); clear(11, 8, 7, 5); clear(10, 15, 4, 3);
  clear(18, 14, 5, 5);
  // river at x=14 with a bridge at y=10 (flank crossing at y=16 must be filled with a block)
  m.vline(14, 1, H - 2, 'w'); m.set(14, 10, '.');
  // fortress
  m.rect(27, 6, 6, 10, '#'); m.rect(28, 7, 4, 8);
  m.set(27, 10, '1');
  clear(23, 7, 4, 7);
  // objects
  m.set(2, 19, 'U');
  m.set(7, 4, 'B').set(7, 16, 'B').set(21, 4, 'B');
  m.set(11, 16, 'O');
  m.set(9, 6, 'S').set(6, 8, 'A').set(9, 12, 'N').set(4, 12, 'S').set(8, 13, 'A');
  m.set(8, 18, 'S').set(10, 17, 'A');
  m.set(12, 9, 'S').set(13, 11, 'A').set(16, 10, 'Q').set(17, 9, 'S');
  m.set(20, 6, 'A').set(22, 4, 'S').set(21, 8, 'N').set(19, 16, 'S').set(21, 17, 'A').set(23, 11, 'Q');
  m.set(25, 9, 'S').set(25, 12, 'S').set(24, 10, 'A');
  m.set(30, 10, '?').set(29, 8, 'S').set(29, 13, 'S').set(31, 14, 'C').set(31, 7, 'h');
  m.set(3, 18, 'p').set(5, 3, 'C').set(18, 5, 'h').set(12, 19, 'C').set(2, 17, '5').set(16, 16, 'p').set(22, 16, '$');
  def('field', m, {
    name: 'The Warlord\'s Field', style: 'battle',
    portals: { U: { to: 'village', at: 'I', spr: 'b:25' } },
    npcs: { '5': { key: 'fieldhint', name: 'Scout', spr: 'd:100' } },
    chests: [{ gold: 40, potions: 2, gear: 'briar_mail' }, { gold: 40, atk: 1, def: 1, gear: 'troll_heart' }, { gold: 100, maxhp: 10, potions: 1, gear: 'mage_robe' }],
    caps: [{ ch: 'a' }, { ch: 'a' }, { ch: 'a' }],
    latch: ['a'], shardN: 4,
  });
})();

})();
