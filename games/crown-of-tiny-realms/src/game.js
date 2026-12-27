/* Crown of Tiny Realms - browser layer: rendering, input, UI, audio, saving */
(function () {
'use strict';
const G = window.G;
const TS = 48, VW = 16, VH = 11, SRC = 16, K = TS / SRC;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
cv.width = VW * TS; cv.height = VH * TS;

/* ------------------------------------------------------------- images */
const IMG = {};
function loadImages(cb) {
  const keys = Object.keys(window.IMGDATA); let n = keys.length;
  keys.forEach(k => { const im = new Image(); im.onload = () => { if (--n === 0) cb(); }; im.src = window.IMGDATA[k]; IMG[k] = im; });
}
const refCache = {};
function parseRef(ref) {
  let r = refCache[ref];
  if (!r) {
    const [a, n] = ref.split(':'); const A = G.ATLAS[a]; const i = +n;
    r = refCache[ref] = { im: a, sx: (i % A.cols) * A.ts, sy: ((i / A.cols) | 0) * A.ts, ts: A.ts };
  }
  return r;
}
function spr(c, ref, x, y, size, o) {
  const r = parseRef(ref); size = size || TS; o = o || {};
  const im = IMG[r.im];
  if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  if (o.rot || o.flip) {
    c.save(); c.translate(x + size / 2, y + size / 2);
    if (o.rot) c.rotate(o.rot * Math.PI / 2);
    if (o.flip) c.scale(-1, 1);
    c.drawImage(im, r.sx, r.sy, r.ts, r.ts, -size / 2, -size / 2, size, size);
    c.restore();
  } else c.drawImage(im, r.sx, r.sy, r.ts, r.ts, x, y, size, size);
  if (o.alpha !== undefined) c.globalAlpha = 1;
}
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function pick(arr, x, y, s) { return arr[(hash(x, y, s) * arr.length) | 0]; }

/* -------------------------------------------------------------- audio */
let actx = null, muted = false;
function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } return actx; }
function tone(f, d, type, vol, slide, delay) {
  if (muted) return; const a = audio(); if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
  g.gain.setValueAtTime(vol || 0.06, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
const SFX = {
  step() { tone(120 + Math.random() * 20, 0.05, 'triangle', 0.04); },
  bump() { tone(90, 0.06, 'square', 0.03); },
  hit() { tone(220, 0.12, 'sawtooth', 0.06, -150); },
  hurt() { tone(160, 0.25, 'sawtooth', 0.08, -110); },
  kill() { tone(300, 0.1, 'square', 0.06, 300); tone(450, 0.14, 'square', 0.05, 300, 0.08); },
  pickup() { tone(660, 0.07, 'square', 0.05); tone(990, 0.1, 'square', 0.05, 0, 0.06); },
  gate() { tone(110, 0.4, 'sawtooth', 0.06, 60); tone(80, 0.5, 'triangle', 0.06, 30, 0.1); },
  push() { tone(70, 0.1, 'triangle', 0.07, -20); },
  fill() { tone(200, 0.25, 'sine', 0.08, -150); },
  door() { tone(330, 0.1, 'square', 0.05); tone(250, 0.15, 'square', 0.05, 0, 0.08); },
  heal() { tone(520, 0.1, 'sine', 0.07); tone(780, 0.15, 'sine', 0.07, 0, 0.09); tone(1040, 0.2, 'sine', 0.06, 0, 0.18); },
  level() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.06, 0, i * 0.09)); },
  shard() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, 0, i * 0.1)); },
  dead() { tone(300, 0.6, 'sawtooth', 0.08, -250); },
  bolt() { tone(900, 0.12, 'square', 0.05, -600); },
  talk() { tone(400 + Math.random() * 80, 0.03, 'square', 0.025); },
  spike() { tone(500, 0.08, 'sawtooth', 0.05, -300); },
  buy() { tone(880, 0.06, 'square', 0.05); tone(1320, 0.08, 'square', 0.05, 0, 0.05); },
  summon() { tone(200, 0.3, 'sawtooth', 0.05, 200); },
};
const sfx = n => { try { (SFX[n] || (() => { }))(); } catch (e) { } };

/* ------------------------------------------------------------- state */
let S = null, mode = 'title', undo = [];
const vis = {};                  // entity id -> visual {x,y,...}
let pv = { x: 0, y: 0, hop: 0 };
let fx = { floats: [], parts: [], bolts: [], shake: 0, flash: 0, fade: 0 };
let camX = 0, camY = 0, lastT = performance.now(), timeAcc = 0;
let bannerT = 0, showMini = false;
let heldDir = null, heldTime = 0, moveCool = 0;
const SAVE_KEY = 'crown_of_tiny_realms_v1';

function mapOf() { return G.MAPS[S.map]; }
function persist() { return G.persistOf(S); }
function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ p: persist(), map: S.map, arrive: S.arrive })); } catch (e) { }
}
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

function enterMap(id, arrive, p, banner) {
  S = G.newState(id, p, arrive);
  undo = [];
  for (const k in vis) delete vis[k];
  pv = { x: S.p.x, y: S.p.y, hop: 0 };
  camX = pv.x - VW / 2 + 0.5; camY = pv.y - VH / 2 + 0.5;
  fx.floats = []; fx.parts = []; fx.bolts = [];
  if (banner !== false) showBanner(mapOf().name);
  saveGame(); refreshHud(); renderLog(true);
}
function showBanner(t) { const b = $('banner'); b.textContent = t; b.classList.add('show'); clearTimeout(showBanner.h); showBanner.h = setTimeout(() => b.classList.remove('show'), 2400); }

/* -------------------------------------------------------------- log */
const logLines = [];
function log(t, cls) { logLines.push({ t, cls }); if (logLines.length > 40) logLines.shift(); renderLog(); }
function renderLog(clear) {
  if (clear) logLines.length = 0;
  const el = $('log'); el.innerHTML = '';
  logLines.slice(-3).forEach(l => { const d = document.createElement('div'); d.textContent = l.t; if (l.cls) d.className = l.cls; el.appendChild(d); });
}

/* -------------------------------------------------------------- HUD */
function refreshHud() {
  if (!S) return;
  const H = S.hero;
  $('hpfill').style.width = Math.max(0, H.hp / H.maxhp * 100) + '%';
  $('hptext').textContent = H.hp + '/' + H.maxhp;
  $('xpfill').style.width = (H.xp / G.xpNeed(H.lvl) * 100) + '%';
  $('lvl').textContent = 'LV ' + H.lvl;
  $('atk').textContent = H.atk; $('def').textContent = H.def;
  $('gold').textContent = H.gold; $('keys').textContent = H.keys; $('pots').textContent = H.potions;
  $('zone').textContent = mapOf().name;
  const gems = $('gems').children;
  for (let i = 0; i < 4; i++) gems[i].classList.toggle('on', !!S.flags['shard' + (i + 1)]);
  $('obj').textContent = objective();
  checkAch();
}
function objective() {
  const n = G.shardCount(S);
  if (S.map === 'village') {
    if (n === 0) return 'Find the Crown Shards: Crypt (W), Works (E), Slopes (NE).';
    if (n < 3) return 'Shards ' + n + '/4. Seek the others, then the south gate.';
    if (n === 3) return 'Speak to the south gate guard: the Field awaits!';
  }
  if (S.map === 'field') return S.flags.boss4 ? 'Take the final Shard!' : 'Capture 3 outposts, open the fortress, defeat the Warlord.';
  return 'Crown Shards: ' + n + '/4';
}

/* ------------------------------------------------------------ dialog */
let dlg = null;
function portrait(el, ref) {
  el.width = 48; el.height = 48; const c = el.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 48, 48);
  if (ref) spr(c, ref, 0, 0, 48);
}
function openDialog(name, ref, lines, after) {
  mode = 'dialog'; heldDir = null;
  dlg = { lines: lines.slice(), i: 0, pos: 0, after, done: false };
  $('dname').textContent = name; portrait($('dport'), ref);
  $('dialog').classList.add('show');
  nextLine();
}
function nextLine() {
  if (dlg.i >= dlg.lines.length) { closeDialog(); return; }
  dlg.text = dlg.lines[dlg.i++]; if (window.purr) dlg.text = window.purr.t(dlg.text); dlg.pos = 0; dlg.done = false; $('dtext').textContent = '';
}
function dialogAdvance() {
  if (!dlg) return;
  if (!dlg.done) { dlg.pos = dlg.text.length; $('dtext').textContent = dlg.text; dlg.done = true; return; }
  nextLine();
}
function dialogTick(dt) {
  if (!dlg || dlg.done) return;
  const before = dlg.pos | 0; dlg.pos += dt * 55;
  const p = Math.min(dlg.text.length, dlg.pos | 0);
  if (p !== before && p % 3 === 0) sfx('talk');
  $('dtext').textContent = dlg.text.slice(0, p);
  if (p >= dlg.text.length) dlg.done = true;
}
function closeDialog() {
  $('dialog').classList.remove('show'); const a = dlg.after; dlg = null; mode = 'play'; if (a) a();
}
function talk(ev) {
  const e = S.ents.find(x => x.id === ev.id);
  const fn = G.DIALOG[ev.key]; if (!fn) return;
  const d = fn(S, e);
  const name = e ? (e.name || 'Someone') : 'Someone';
  openDialog(name, e && e.spr, d.lines, () => {
    if (d.act) { (Array.isArray(d.act) ? d.act : [d.act]).forEach(a => G.act(S, a)); S.ev = []; }
    if (d.act === 'heal') sfx('heal');
    refreshHud();
    if (d.shop) openShop();
    saveGame();
  });
}

/* -------------------------------------------------------------- shop */
let shopSel = 0, shopTab = 0;
const shopList = () => shopTab === 0 ? G.SHOP : G.ARMORY;
const pxi = (name, size) => (window.PX && PX.has(name)) ? PX.html(name, size) : '<span style="font-size:' + (size || 24) + 'px">?</span>';
function openShop() {
  mode = 'shop'; shopSel = 0; shopTab = 0; $('shop').classList.add('show'); renderShop();
}
function renderShop(note) {
  const box = $('shoplist'); box.innerHTML = '';
  $('tab0').classList.toggle('on', shopTab === 0); $('tab1').classList.toggle('on', shopTab === 1);
  shopList().forEach((it, i) => {
    const d = document.createElement('div');
    if (shopTab === 0) {
      const sold = it.once && S.flags['bought_' + it.id];
      d.className = 'shopitem' + (i === shopSel ? ' sel' : '') + (sold ? ' sold' : '');
      d.innerHTML = '<b>' + it.name + '</b><span>' + it.desc + '</span><em>' + (sold ? 'OWNED' : it.price + 'g') + '</em>';
    } else {
      const g = G.GEAR[it], owned = G.hasGear(S, it);
      d.className = 'shopitem' + (i === shopSel ? ' sel' : '') + (owned ? ' sold' : '');
      d.innerHTML = '<b class="ic">' + pxi(g.icon, 24) + g.name + '</b><span>' + g.slot.toUpperCase() + ' · ' + G.gearText(it, 0) + '</span><em>' + (owned ? 'OWNED' : g.price + 'g') + '</em>';
    }
    d.onclick = () => { shopSel = i; buyItem(); };
    box.appendChild(d);
  });
  $('shopgold').textContent = 'Gold: ' + S.hero.gold + '   Potions: ' + S.hero.potions + '   Keys: ' + S.hero.keys;
  $('shopnote').textContent = note || '↑↓ choose · ←→ tab · Enter/● buy · Esc/Leave to go';
}
function buyItem() {
  const list = shopList(), id = list[shopSel]; if (!id) return;
  const it = shopTab === 0 ? id : null;
  S.ev = [];
  const err = shopTab === 0 ? G.buy(S, it.id) : G.buyGear(S, id);
  const name = shopTab === 0 ? it.name : G.GEAR[id].name;
  if (err) { renderShop(err); sfx('bump'); } else { sfx('buy'); handleEvents(S.ev || []); S.ev = []; renderShop('Bought ' + name + '!'); refreshHud(); saveGame(); checkAch(); }
}
function closeShop() { $('shop').classList.remove('show'); mode = 'play'; heldDir = null; }
function shopMove(d) { const n = shopList().length; shopSel = (shopSel + d + n) % n; renderShop(); }
function shopTabTo(t) { shopTab = t; shopSel = 0; renderShop(); }
$('shopleave').onclick = closeShop;
$('tab0').onclick = () => shopTabTo(0); $('tab1').onclick = () => shopTabTo(1);

/* ---------------------------------------------------------------- bag */
let bagSel = 0;
const bagItems = () => S.hero.bag.slice().sort((a, b) => G.GAME_SLOT_ORDER.indexOf(G.GEAR[a].slot) - G.GAME_SLOT_ORDER.indexOf(G.GEAR[b].slot) || G.GEAR[b].tier - G.GEAR[a].tier);
G.GAME_SLOT_ORDER = ['weapon', 'armor', 'charm'];
function openBag() { if (mode !== 'play') return; mode = 'bag'; bagSel = 0; $('bag').classList.add('show'); renderBag(); }
function closeBag() { $('bag').classList.remove('show'); mode = 'play'; heldDir = null; refreshHud(); saveGame(); }
function renderBag(note) {
  const H = S.hero, items = bagItems();
  if (bagSel >= items.length) bagSel = Math.max(0, items.length - 1);
  $('baggold').textContent = 'Gold: ' + H.gold + '   ATK ' + H.atk + '   DEF ' + H.def + '   HP ' + H.maxhp;
  $('slots').innerHTML = G.GAME_SLOT_ORDER.map(sl => {
    const id = H.equip[sl], g = id && G.GEAR[id];
    return '<div class="slot" data-sl="' + sl + '">' + (g ? pxi(g.icon, 30) : '<span style="opacity:.3;font-size:24px">·</span>') +
      '<div><b>' + (g ? g.name + ((H.up[id] || 0) ? ' +' + H.up[id] : '') : '— empty —') + '</b>' + sl.toUpperCase() + '</div></div>';
  }).join('');
  $('slots').querySelectorAll('.slot').forEach(el => el.onclick = () => { const e = G.unequip(S, el.dataset.sl); if (!e) { sfx('buy'); refreshHud(); } renderBag(e || undefined); });
  $('baglist').innerHTML = items.length ? '' : '<div style="font-size:9px;color:#8a7fb0">Your bag is empty. Gear is found in chests, dropped by bosses and sold in Pip\'s Armory.</div>';
  items.forEach((id, i) => {
    const g = G.GEAR[id], eq = H.equip[g.slot] === id, lv = H.up[id] || 0;
    const d = document.createElement('div'); d.className = 'gi t' + g.tier + (i === bagSel ? ' sel' : '');
    d.innerHTML = pxi(g.icon, 28) + (eq ? '<span class="eq">E</span>' : '') + (lv ? '<span class="lv">+' + lv + '</span>' : '');
    d.onclick = () => { if (bagSel === i) bagToggle(); else { bagSel = i; renderBag(); } };
    $('baglist').appendChild(d);
  });
  const id = items[bagSel], act = $('bagact'), fg = $('bagforge');
  if (id) {
    const g = G.GEAR[id], lv = H.up[id] || 0, eq = H.equip[g.slot] === id, cost = G.forgeCost(S, id);
    const cur = G.equip ? H.equip[g.slot] : null;
    let cmp = '';
    if (!eq) { const old = cur ? G.GEAR[cur] : null; const dA = (g.atk || 0) - (old ? (old.atk || 0) : 0); const dD = (g.def || 0) - (old ? (old.def || 0) : 0);
      if (dA || dD) cmp = '<br>vs equipped: ' + (dA ? 'ATK ' + (dA > 0 ? '+' : '') + dA + ' ' : '') + (dD ? 'DEF ' + (dD > 0 ? '+' : '') + dD : ''); }
    $('bagdetail').innerHTML = '<b>' + g.name + (lv ? ' +' + lv : '') + '</b> — ' + g.slot + ' · tier ' + (g.tier + 1) + '<br>' + G.gearText(id, lv) + cmp;
    act.textContent = eq ? 'UNEQUIP' : 'EQUIP'; act.disabled = false;
    fg.textContent = lv >= G.FORGE_MAX ? 'FORGE MAX' : 'FORGE +' + (lv + 1) + ' (' + cost + 'g)'; fg.disabled = lv >= G.FORGE_MAX;
  } else { $('bagdetail').textContent = ''; act.disabled = true; fg.disabled = true; act.textContent = 'EQUIP'; fg.textContent = 'FORGE'; }
  $('bagnote').textContent = note || (G.canForge(S) ? 'The village forge is open: upgrade your gear (max +' + G.FORGE_MAX + ').' : 'Gear can only be forged at the village.');
}
function bagToggle() {
  const id = bagItems()[bagSel]; if (!id) return;
  const g = G.GEAR[id], eq = S.hero.equip[g.slot] === id;
  const err = eq ? G.unequip(S, g.slot) : G.equip(S, id);
  if (err) { sfx('bump'); renderBag(err); } else { sfx('buy'); refreshHud(); checkAch(); renderBag(eq ? g.name + ' removed.' : g.name + ' equipped.'); }
}
function bagForge() {
  const id = bagItems()[bagSel]; if (!id) return;
  S.ev = []; const err = G.forge(S, id);
  if (err) { sfx('bump'); renderBag(err); } else { handleEvents(S.ev); S.ev = []; refreshHud(); saveGame(); checkAch(); renderBag(G.GEAR[id].name + ' forged to +' + S.hero.up[id] + '!'); }
}
function bagMove(dx, dy) {
  const n = bagItems().length; if (!n) return;
  const cols = Math.max(1, Math.floor($('baglist').clientWidth / 52)) || 5;
  bagSel = Math.max(0, Math.min(n - 1, bagSel + dx + dy * cols)); renderBag();
}
$('bbag').onclick = () => { if (mode === 'play') openBag(); else if (mode === 'bag') closeBag(); };
$('bagact').onclick = bagToggle; $('bagforge').onclick = bagForge; $('bagclose').onclick = closeBag;

/* ------------------------------------------------------- achievements */
const ACH_LIST = [
  { id: 'first_blood', name: 'First Blood', desc: 'Defeat an enemy', icon: 'item4' },
  { id: 'slayer', name: 'Monster Hunter', desc: 'Defeat 60 enemies', icon: 'skull', goal: 60 },
  { id: 'warden', name: 'Warden Down', desc: 'Defeat the Hollow Warden', icon: 'ancient.skull' },
  { id: 'foreman', name: 'You\'re Fired', desc: 'Defeat the Iron Foreman', icon: 'anvil' },
  { id: 'yeti', name: 'Cold Reception', desc: 'Defeat the Yeti King', icon: 'item601' },
  { id: 'crown', name: 'Crown Reclaimed', desc: 'Finish the game', icon: 'crown' },
  { id: 'armed', name: 'Fully Equipped', desc: 'Equip a weapon, armour and charm', icon: 'item199' },
  { id: 'collector', name: 'Gear Collector', desc: 'Own 10 pieces of gear', icon: 'explorer.bag', goal: 10 },
  { id: 'armory', name: 'Armory Master', desc: 'Own every piece of gear', icon: 'chess.castle', goal: 20 },
  { id: 'forged', name: 'Master Smith', desc: 'Forge a piece of gear to +3', icon: 'item62' },
  { id: 'rich', name: 'Hoarder', desc: 'Hold 500 gold at once', icon: 'pile.of.coins', goal: 500 },
  { id: 'lvl10', name: 'Seasoned', desc: 'Reach level 10', icon: 'item611' },
  { id: 'gate', name: 'Open Sesame', desc: 'Open a puzzle gate', icon: 'key' },
  { id: 'outpost', name: 'Flag Planter', desc: 'Capture an outpost', icon: 'compass' },
  { id: 'vamp', name: 'Thirsty Blade', desc: 'Own the Vampire Blade', icon: 'bloody.knife', secret: true },
];
const ACH = window.Achievements ? Achievements.create({ game: 'crown', title: 'Achievements', list: ACH_LIST }) : { unlock() {}, set() {}, add() {}, openPanel() {}, has() { return false; } };
function checkAch() {
  if (!S) return; const H = S.hero;
  ACH.set('rich', H.gold); ACH.set('collector', H.bag.length); ACH.set('armory', H.bag.length);
  if (H.lvl >= 10) ACH.unlock('lvl10');
  if (H.equip.weapon && H.equip.armor && H.equip.charm) ACH.unlock('armed');
  if (Object.keys(H.up).some(k => H.up[k] >= G.FORGE_MAX)) ACH.unlock('forged');
  if (H.bag.indexOf('vampire_blade') >= 0) ACH.unlock('vamp');
}
$('bach').onclick = () => ACH.openPanel();

/* ---------------------------------------------------------- overlays */
function overlay(html, cls) { const o = $('overlay'); o.className = 'show ' + (cls || ''); o.innerHTML = html; }
function hideOverlay() { $('overlay').className = ''; $('overlay').innerHTML = ''; }

function spriteHtml(ref, px) {
  const r = parseRef(ref);
  return '<canvas class="sp" width="16" height="16" data-ref="' + ref + '" style="width:' + px + 'px;height:' + px + 'px"></canvas>';
}
function paintSprites() {
  document.querySelectorAll('canvas.sp').forEach(c => { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 16, 16); spr(x, c.dataset.ref, 0, 0, 16); });
}
function showTitle() {
  mode = 'title'; const sv = loadSave();
  overlay('<div class="title"><h1>CROWN OF<br>TINY REALMS</h1>' +
    '<div class="cast">' + ['d:85', 'd:84', 'd:97', 'f:110', 's:78', 'b:169'].map(r => spriteHtml(r, 56)).join('') + '</div>' +
    '<p class="sub">A puzzle adventure in four lands</p>' +
    '<div class="btns"><button id="bnew">New Game</button>' + (sv ? '<button id="bcont">Continue</button>' : '') + '<button id="bhelp">How to Play</button></div>' +
    '<p class="credit">Art: Kenney (CC0) - Tiny Town, Dungeon, Factory, Ski, Battle &amp; Minimap packs</p></div>', 'dark');
  paintSprites();
  $('bnew').onclick = newGame; if (sv) $('bcont').onclick = () => continueGame(sv); $('bhelp').onclick = showHelp;
}
function showHelp() {
  overlay('<div class="title help"><h2>HOW TO PLAY</h2><ul>' +
    '<li><b>Move</b> with arrows / WASD. Every step is one turn - enemies move after you.</li>' +
    '<li><b>Walk into</b> things: attack monsters, push blocks, open doors with keys, open chests, talk, capture outposts.</li>' +
    '<li><b>Blocks</b> fill pits and spikes for good, and hold pressure pads down to open gates of the same colour.</li>' +
    '<li><b>Ice</b> slides you (and blocks) until something stops you. <b>Belts</b> carry everything one tile per turn.</li>' +
    '<li><b>Z</b> undo &nbsp; <b>R</b> restart room &nbsp; <b>Space</b> wait &nbsp; <b>E</b> drink potion &nbsp; <b>M</b> map &nbsp; <b>N</b> sound</li>' +
    '<li><b>B</b> opens your <b>bag</b>: equip a weapon, armour and charm (each has perks like lifesteal, thorns or bonus gold). Upgrade gear up to +3 at the village forge.</li>' +
    '<li>Gear hides in chests, drops from bosses and is sold in the shop\'s <b>Armory</b> tab. <b>T</b> shows your achievements.</li>' +
    '<li>Collect all <b>4 Crown Shards</b> to restore the Crown.</li></ul>' +
    '<div class="btns"><button id="bback">Back</button></div></div>', 'dark');
  $('bback').onclick = showTitle;
}
function newGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  hideOverlay(); audio();
  enterMap('village', null, null, true);
  mode = 'play';
  openDialog('Narrator', 'd:84', [
    'Long ago the Crown of Tiny Realms kept four lands in harmony: the Crypt, the Tiny Works, the Slopes and the Warlord\'s Field.',
    'Then the Crown shattered. Four Crown Shards scattered, each guarded by a terrible foe.',
    'You are the only one brave enough to try. Speak to Elder Oak in the north-west cottage to begin.']);
}
function continueGame(sv) { hideOverlay(); audio(); enterMap(sv.map, sv.arrive, sv.p, true); mode = 'play'; }
function showDeath() {
  mode = 'dead'; sfx('dead');
  overlay('<div class="title small"><h2>YOU FELL...</h2><p>Press <b>Enter</b> to retry the room (you lose a quarter of your gold),<br>or <b>Z</b> to undo your last move.</p><div class="btns"><button id="bretry">Retry</button></div></div>', 'red');
  $('bretry').onclick = respawn;
}
function respawn() {
  const p = persist(); p.hero.hp = p.hero.maxhp; p.hero.gold = Math.floor(p.hero.gold * 0.75);
  hideOverlay(); enterMap(S.map, S.arrive, p, false); mode = 'play';
}
function showWin() {
  mode = 'win'; sfx('shard');
  setTimeout(() => {
    overlay('<div class="title"><h1>THE CROWN<br>IS WHOLE</h1><div class="cast">' + [1, 2, 3, 4].map(() => '<span class="gem on big"></span>').join('') + '</div>' +
      '<p class="sub">You restored the Crown of Tiny Realms!</p>' +
      '<p>Level ' + S.hero.lvl + ' &middot; ' + (S.flags.turns || 0) + ' turns &middot; ' + S.hero.gold + ' gold</p>' +
      '<p>Thank you for playing. The four lands are at peace.</p>' +
      '<div class="btns"><button id="bagain">Back to Title</button></div><p class="credit">Art: Kenney (CC0)</p></div>', 'dark');
    $('bagain').onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } showTitle(); };
  }, 900);
}

/* -------------------------------------------------------------- input */
const KEYMAP = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R' };
function doCmd(cmd) {
  if (mode !== 'play' || !S) return false;
  audio();
  const snap = G.clone(S);
  const t0 = S.turn;
  const ev = G.step(S, cmd);
  if (S.turn === t0) { handleEvents(ev); return false; }
  undo.push(snap); if (undo.length > 300) undo.shift();
  S.flags.turns = (S.flags.turns || 0) + 1;
  if (cmd !== 'W' && cmd !== 'P') pv.hop = 1;
  handleEvents(ev);
  afterTurn();
  return true;
}
function afterTurn() {
  refreshHud();
  if (S.portalTo) {
    const pt = S.portalTo; const p = persist();
    fx.fade = 1; mode = 'busy';
    setTimeout(() => { enterMap(pt.to, pt.at, p, true); mode = 'play'; }, 260);
    return;
  }
  if (S.dead) { setTimeout(() => { if (S.dead) showDeath(); }, 500); }
  else if (S.won) { showWin(); }
}
function doUndo() {
  if (!S || !(mode === 'play' || mode === 'dead')) return;
  if (!undo.length) { log('Nothing to undo.'); return; }
  if (mode === 'dead') { hideOverlay(); mode = 'play'; }
  S = undo.pop(); fx.floats = []; refreshHud(); sfx('bump'); log('Undid your last move.');
}
function doRestart() {
  if (!S || mode !== 'play') return;
  undo.push(G.clone(S));
  const old = S; const p = persist();
  S = G.newState(old.map, p, old.arrive);
  for (const k in vis) delete vis[k];
  pv = { x: S.p.x, y: S.p.y, hop: 0 };
  log('Room restarted. (Z undoes this.)'); refreshHud(); sfx('door');
}
function handleKey(e) {
  const k = e.key;
  if (mode === 'title' || mode === 'busy') return;
  if (mode === 'win') return;
  if (mode === 'dead') { if (k === 'Enter') respawn(); else if (k === 'z' || k === 'Z') doUndo(); return; }
  if (mode === 'dialog') { if (k === ' ' || k === 'Enter' || k === 'e' || k === 'E') { e.preventDefault(); dialogAdvance(); } return; }
  if (mode === 'bag') {
    e.preventDefault();
    if (k === 'ArrowLeft' || k === 'a') bagMove(-1, 0); else if (k === 'ArrowRight' || k === 'd') bagMove(1, 0);
    else if (k === 'ArrowUp' || k === 'w') bagMove(0, -1); else if (k === 'ArrowDown' || k === 's') bagMove(0, 1);
    else if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') bagToggle();
    else if (k === 'f' || k === 'F') bagForge();
    else if (k === 'Escape' || k === 'b' || k === 'B' || k === 'x' || k === 'X' || k === 'q' || k === 'Q' || k === 'Backspace') closeBag();
    return;
  }
  if (mode === 'shop') {
    const n = shopList().length;
    if (k === 'ArrowLeft' || k === 'a' || k === 'ArrowRight' || k === 'd' || k === 'Tab') { e.preventDefault(); shopTabTo(shopTab ? 0 : 1); return; }
    if (k === 'ArrowUp' || k === 'w') shopSel = (shopSel + n - 1) % n;
    else if (k === 'ArrowDown' || k === 's') shopSel = (shopSel + 1) % n;
    else if (k === 'Enter' || k === ' ') { buyItem(); return; }
    else if (k === 'Escape' || k === 'x' || k === 'X' || k === 'q' || k === 'Q' || k === 'Backspace') { e.preventDefault(); closeShop(); return; }
    e.preventDefault(); renderShop(); return;
  }
  if (KEYMAP[k]) { e.preventDefault(); if (!e.repeat) { heldDir = KEYMAP[k]; heldTime = 0; tryMove(heldDir, true); } return; }
  if (k === ' ') { e.preventDefault(); if (!e.repeat) doCmd('W'); }
  else if (k === 'z' || k === 'Z' || k === 'Backspace') { e.preventDefault(); doUndo(); }
  else if (k === 'r' || k === 'R') doRestart();
  else if (k === 'e' || k === 'E' || k === 'h' || k === 'H') doCmd('P');
  else if (k === 'b' || k === 'B' || k === 'i' || k === 'I') openBag();
  else if (k === 't' || k === 'T') ACH.openPanel();
  else if (k === 'm' || k === 'M') { showMini = !showMini; $('mini').style.display = showMini ? 'block' : 'none'; }
  else if (k === 'n' || k === 'N') toggleMute();
}
function tryMove(dir, first) {
  if (moveCool > 0) return;
  const dxv = Math.abs(pv.x - S.p.x) + Math.abs(pv.y - S.p.y);
  if (dxv > (first ? 0.9 : 0.6)) return;
  if (doCmd(dir)) moveCool = 0.07;
}
function toggleMute() { muted = !muted; $('bmute').textContent = muted ? '\u{1F507}' : '\u{1F50A}'; }
window.addEventListener('keydown', handleKey);
window.addEventListener('keyup', e => { if (KEYMAP[e.key] === heldDir) heldDir = null; });
// dialog click
$('dialog').addEventListener('click', dialogAdvance);
// touch / buttons
document.querySelectorAll('[data-cmd]').forEach(b => {
  const c = b.dataset.cmd;
  const down = ev => { ev.preventDefault(); if (mode === 'dialog') { dialogAdvance(); return; }
    if (mode === 'shop') {   // touch controls inside the shop: ▲▼ choose, ● buy, ◀ / UNDO / MAP / RESET leave
      if (c === 'U') shopMove(-1); else if (c === 'D') shopMove(1); else if (c === 'W') buyItem();
      else if (c === 'L') shopTabTo(0); else if (c === 'R') shopTabTo(1);
      else if (c === 'Z' || c === 'M' || c === 'RS') closeShop();
      return;
    }
    if (mode === 'bag') {   // touch pad in the bag: arrows move, ● equip/unequip, potion button forges, UNDO closes
      if (c === 'L') bagMove(-1, 0); else if (c === 'R') bagMove(1, 0); else if (c === 'U') bagMove(0, -1); else if (c === 'D') bagMove(0, 1);
      else if (c === 'W') bagToggle(); else if (c === 'P') bagForge(); else if (c === 'Z' || c === 'M' || c === 'RS') closeBag();
      return;
    } if (['U', 'D', 'L', 'R'].includes(c)) { heldDir = c; heldTime = 0; tryMove(c, true); } else if (c === 'W') doCmd('W'); else if (c === 'P') doCmd('P'); else if (c === 'Z') doUndo(); else if (c === 'RS') doRestart(); else if (c === 'M') { showMini = !showMini; $('mini').style.display = showMini ? 'block' : 'none'; } };
  const up = () => { if (heldDir === c) heldDir = null; };
  b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
});
$('bmute').onclick = toggleMute;
$('bpot').onclick = () => doCmd('P');
// swipe on canvas
(function () {
  let sx = 0, sy = 0, st = 0;
  cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = performance.now(); });
  cv.addEventListener('pointerup', e => {
    if (mode === 'dialog') { dialogAdvance(); return; }
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'), true);
  });
})();

/* ------------------------------------------------------------ events */
function addFloat(x, y, text, color) { fx.floats.push({ x, y, text, color: color || '#fff', t: 0 }); }
function burst(x, y, color, n, spd) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (0.5 + Math.random()) * (spd || 3); fx.parts.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 0.5 + Math.random() * 0.4, t: 0, color }); }
}
function handleEvents(ev) {
  for (const e of ev) {
    switch (e.e) {
      case 'msg': log(e.text); break;
      case 'talk': talk(e); break;
      case 'bump': sfx('bump'); break;
      case 'push': sfx('push'); break;
      case 'slide': break;
      case 'hit':
        if (e.who === 'enemy') { addFloat(e.x, e.y, '-' + e.dmg, '#fff'); burst(e.x, e.y, '#ffe38a', 6); sfx('hit'); const ent = S.ents.find(z => z.t === 'enemy' && z.x === e.x && z.y === e.y); if (ent) { vis[ent.id] = vis[ent.id] || { x: ent.x, y: ent.y }; vis[ent.id].flash = 0.15; } }
        else { addFloat(e.x, e.y, '-' + e.dmg, '#ff5d5d'); fx.flash = 0.35; fx.shake = 6; burst(e.x, e.y, '#ff5d5d', 8); sfx(e.kind === 'spikes' ? 'spike' : 'hurt'); }
        break;
      case 'lunge': { const ent = S.ents.find(z => z.t === 'enemy' && z.x === e.x && z.y === e.y); if (ent) { vis[ent.id] = vis[ent.id] || { x: ent.x, y: ent.y }; vis[ent.id].lunge = { dx: Math.sign(e.tx - e.x) * 0.4, dy: Math.sign(e.ty - e.y) * 0.4, t: 0 }; } break; }
      case 'bolt': fx.bolts.push(Object.assign({ t: 0 }, e)); sfx('bolt'); break;
      case 'kill': ACH.unlock('first_blood'); ACH.add('slayer', 1); burst(e.x, e.y, '#d8d8e8', 14, 4); sfx('kill'); if (e.xp) { addFloat(e.x, e.y - 0.4, '+' + e.xp + ' XP', '#8be9fd'); log(((G.ENEMIES[e.k] || {}).name || 'Foe') + ' defeated. +' + e.xp + ' XP, +' + e.gold + ' gold.'); } break;
      case 'boss': showBanner('BOSS DEFEATED!'); fx.shake = 12; { const m = { warden: 'warden', foreman: 'foreman', yetiking: 'yeti' }[e.k]; if (m) ACH.unlock(m); } break;
      case 'gear': sfx('level'); showBanner('NEW GEAR: ' + (G.GEAR[e.id] || {}).name); break;
      case 'forge': sfx('level'); showBanner('FORGED +' + e.lvl + '!'); break;
      case 'summon': burst(e.x, e.y, '#c77dff', 10); sfx('summon'); break;
      case 'reveal': sfx('hurt'); log('It was a mimic!', 'warn'); burst(e.x, e.y, '#ff8a5d', 8); break;
      case 'pickup': sfx(e.what === 'shard' ? 'shard' : 'pickup'); burst(e.x, e.y, e.what === 'shard' ? '#ffe96b' : '#ffd24d', e.what === 'shard' ? 24 : 8); if (e.what === 'coin') addFloat(e.x, e.y, '+' + e.v + 'g', '#ffd24d'); if (e.what === 'shard') showBanner('CROWN SHARD ' + e.n + '/4!'); break;
      case 'chest': sfx('pickup'); burst(e.x, e.y, '#ffd24d', 14); break;
      case 'door': sfx('door'); burst(e.x, e.y, '#c9a27a', 10); break;
      case 'capture': ACH.unlock('outpost'); sfx('level'); burst(e.x, e.y, '#4da6ff', 16); break;
      case 'gate': if (e.open) ACH.unlock('gate'); sfx('gate'); fx.shake = 4; log(e.open ? 'A gate rumbles open!' : 'A gate slams shut.'); break;
      case 'fill': sfx('fill'); burst(e.x, e.y, '#9a8a7a', 12); log('The block fills the gap.'); break;
      case 'heal': sfx('heal'); addFloat(e.x, e.y, '+' + (e.v > 90 ? 'HP' : e.v), '#6be37a'); break;
      case 'levelup': sfx('level'); showBanner('LEVEL ' + e.lvl + '!'); log('You reached level ' + e.lvl + '! Stronger and tougher.', 'good'); break;
      case 'dead': break;
      case 'win': ACH.unlock('crown'); break;
      case 'sfx': sfx(e.n); break;
    }
  }
  if (ev.length && !ev.some(e => e.e === 'bump' || e.e === 'hit' || e.e === 'talk')) { if (!ev.some(e => e.e === 'push')) sfx('step'); }
}

/* ------------------------------------------------------------- render */
const BG = { village: '#2f6b32', dungeon: '#120a1a', factory: '#16101a', ski: '#dbe9f5', battle: '#2f6b32' };
const CHCOL = { a: '#ff5d5d', b: '#4da6ff', c: '#6be37a', d: '#ffd24d' };
const GATECH = { '1': 'a', '2': 'b', '3': 'c', '4': 'd', '5': 'a', '6': 'b', '7': 'c', '8': 'd' };
const BLOCK = { village: 't:107', dungeon: 'd:65', factory: 'f:73', ski: 's:69', battle: 'd:65' };
const GATE = { village: 't:45', dungeon: 'd:67', factory: 'f:124', ski: 's:57', battle: 'b:25' };
const SHARDCOL = ['', '#c77dff', '#ffa94d', '#6ee7ff', '#ffe96b'];

function isFloorish(S, x, y) { const c = S.terr[y * S.w + x]; return x >= 0 && y >= 0 && x < S.w && y < S.h && c !== '#' && c !== ' ' && c !== ';' && c !== '['; }
function nearFloor(S, x, y) {
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= S.w || yy >= S.h) continue; if (isFloorish(S, xx, yy)) return true; }
  return false;
}
function drawPit(x, y, col, edge) {
  ctx.fillStyle = col; ctx.fillRect(x, y, TS, TS);
  ctx.fillStyle = edge; ctx.fillRect(x, y, TS, 7); ctx.fillRect(x, y, 5, TS);
  ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(x + 12, y + 24, 14, 3); ctx.fillRect(x + 28, y + 36, 10, 3);
}
function drawSpikes(x, y) {
  ctx.fillStyle = '#4a4458'; ctx.fillRect(x + 3, y + 3, TS - 6, TS - 6);
  ctx.fillStyle = '#d8dce8';
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const bx = x + 8 + i * 20, by = y + 8 + j * 20;
    ctx.beginPath(); ctx.moveTo(bx, by + 16); ctx.lineTo(bx + 8, by); ctx.lineTo(bx + 16, by + 16); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#8a90a8'; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const bx = x + 8 + i * 20, by = y + 8 + j * 20; ctx.beginPath(); ctx.moveTo(bx + 8, by); ctx.lineTo(bx + 16, by + 16); ctx.lineTo(bx + 8, by + 16); ctx.closePath(); ctx.fill(); }
}
function platePressed(x, y) {
  if (S.p.x === x && S.p.y === y) return true;
  return S.ents.some(e => e.x === x && e.y === y && (e.t === 'block' || e.t === 'enemy'));
}
function drawPlate(x, y, ch, pressed) {
  const c = CHCOL[ch];
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(x + 5, y + 7, TS - 10, TS - 10);
  ctx.fillStyle = pressed ? c : '#3a3446'; ctx.fillRect(x + 7, y + (pressed ? 11 : 8), TS - 14, TS - 16);
  ctx.fillStyle = pressed ? '#fff' : c; ctx.globalAlpha = pressed ? 0.35 : 1;
  ctx.fillRect(x + 12, y + 13, TS - 24, TS - 26); ctx.globalAlpha = 1;
  spr(ctx, 'd:60', x, y, TS, { alpha: 0.9 });
}
function drawGem(x, y, col, t) {
  const cx = x + TS / 2, cy = y + TS / 2 + Math.sin(t * 3) * 3;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 30); g.addColorStop(0, col + 'cc'); g.addColorStop(1, col + '00');
  ctx.fillStyle = g; ctx.fillRect(x - 10, y - 10, TS + 20, TS + 20);
  ctx.fillStyle = '#2a1a3a'; ctx.beginPath(); ctx.moveTo(cx, cy - 19); ctx.lineTo(cx + 14, cy - 2); ctx.lineTo(cx, cy + 18); ctx.lineTo(cx - 14, cy - 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx, cy - 15); ctx.lineTo(cx + 10, cy - 2); ctx.lineTo(cx, cy + 13); ctx.lineTo(cx - 10, cy - 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(cx - 2, cy - 12); ctx.lineTo(cx + 5, cy - 3); ctx.lineTo(cx - 2, cy - 3); ctx.closePath(); ctx.fill();
}

function drawGround(M, x, y, px, py, T) {
  const c = S.terr[y * S.w + x]; const st = M.style;
  const floorRef = () => {
    const h = hash(x, y);
    switch (st) {
      case 'village': case 'battle': { const a = st === 'village' ? 't' : 'b'; return a + ':' + (h < 0.05 ? 2 : h < 0.14 ? 1 : 0); }
      case 'dungeon': return 'd:' + (h < 0.88 ? 0 : h < 0.92 ? 1 : h < 0.96 ? 12 : 24);
      case 'factory': return 'f:' + (h < 0.8 ? 3 : h < 0.9 ? 32 : 33);
      case 'ski': return 's:0';
    }
  };
  const solidFill = st === 'dungeon' ? '#0d0714' : st === 'factory' ? '#100b14' : BG[st];
  if (c === ' ') { ctx.fillStyle = solidFill; ctx.fillRect(px, py, TS, TS); return; }
  if (c === '#') {
    if (st === 'dungeon') { if (nearFloor(S, x, y)) spr(ctx, pick(['d:57', 'd:58', 'd:59', 'd:57'], x, y), px, py); else { ctx.fillStyle = solidFill; ctx.fillRect(px, py, TS, TS); } }
    else if (st === 'factory') { if (nearFloor(S, x, y)) spr(ctx, pick(['f:72', 'f:84', 'f:72'], x, y), px, py); else { ctx.fillStyle = solidFill; ctx.fillRect(px, py, TS, TS); } }
    else if (st === 'village') { spr(ctx, 't:0', px, py); spr(ctx, pick(['t:4', 't:5', 't:16', 't:3', 't:4', 't:15'], x, y, 3), px, py); }
    else if (st === 'ski') { spr(ctx, 's:0', px, py); spr(ctx, pick(['s:6', 's:30', 's:18', 's:6', 's:30'], x, y, 3), px, py); }
    else if (st === 'battle') { spr(ctx, 'b:0', px, py); spr(ctx, pick(['b:94', 'b:112', 'b:94', 'b:5'], x, y, 3), px, py); }
    return;
  }
  if (c === ';') { spr(ctx, 't:0', px, py); const hz = S.terr[y * S.w + x - 1] === ';' || S.terr[y * S.w + x + 1] === ';'; spr(ctx, hz ? 't:81' : 't:47', px, py); return; }
  if (c === '[') { spr(ctx, 't:0', px, py); return; }
  // base floor
  if (c === ',') { spr(ctx, pick(['t:39', 't:40', 't:41', 't:25', 't:39'], x, y), px, py); return; }
  if (c === '~') { spr(ctx, pick(['s:27', 's:26', 's:38', 's:27'], x, y), px, py); ctx.fillStyle = 'rgba(160,210,255,.18)'; ctx.fillRect(px, py, TS, TS); return; }
  if (c === 'w') {
    if (st === 'battle') { spr(ctx, (Math.floor(T * 1.5) + x + y) % 2 ? 'b:37' : 'b:38', px, py); }
    else if (st === 'ski') drawPit(px, py, '#0e2a4a', '#5a86b8');
    else if (st === 'factory') drawPit(px, py, '#07050a', '#2c2433');
    else drawPit(px, py, '#07040c', '#2a1c36');
    return;
  }
  spr(ctx, floorRef(), px, py);
  if (BELT_ROT[c] !== undefined) {
    const off = ((T * 3) % 1) * TS;
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, TS, TS); ctx.clip();
    spr(ctx, 'f:37', px, py, TS, { rot: BELT_ROT[c] });
    ctx.fillStyle = 'rgba(255,200,60,.0)'; ctx.restore();
    // moving chevron hint
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, TS, TS); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.28)';
    const d = DIRV[c]; const o = (((T * 2.2) % 1) - 0.5) * TS;
    ctx.translate(px + TS / 2 + d[0] * o, py + TS / 2 + d[1] * o); ctx.rotate(Math.atan2(d[1], d[0]));
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -9); ctx.lineTo(-4, 9); ctx.closePath(); ctx.fill(); ctx.restore();
    return;
  }
  if (c === 'x') { drawSpikes(px, py); return; }
  if (c >= 'a' && c <= 'd') { drawPlate(px, py, c, platePressed(x, y)); return; }
  if (GATECH[c]) {
    const ch = GATECH[c];
    if (c <= '4') { spr(ctx, GATE[st], px, py); ctx.fillStyle = CHCOL[ch]; ctx.fillRect(px + TS / 2 - 5, py + TS / 2 - 5, 10, 10); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(px + TS / 2 - 5, py + TS / 2 - 5, 10, 10); }
    else { ctx.fillStyle = CHCOL[ch]; ctx.globalAlpha = 0.9; [[4, 4], [TS - 10, 4], [4, TS - 10], [TS - 10, TS - 10]].forEach(([a, b]) => ctx.fillRect(px + a, py + b, 6, 6)); ctx.globalAlpha = 1; }
  }
}
const BELT_ROT = { '>': 0, 'v': 1, '<': 2, '^': 3 };
const DIRV = { '>': [1, 0], 'v': [0, 1], '<': [-1, 0], '^': [0, -1] };

function entSprite(e, M) {
  switch (e.t) {
    case 'block': return BLOCK[M.style];
    case 'key': return 't:117'; case 'potion': return 'd:115'; case 'coin': return 't:93'; case 'heart': return 'b:195';
    case 'sword': return 'd:103'; case 'armor': return 'd:101';
    case 'door': return 'd:45';
    case 'chest': return e.open ? 'd:91' : 'd:89';
    case 'capture': return e.captured ? 'b:44' : 'b:8';
    case 'npc': return e.spr;
    case 'portal': return e.spr;
    case 'enemy': { const K = G.ENEMIES[e.k]; return e.hidden ? 'd:89' : K.spr; }
  }
  return null;
}
function drawShadow(cx, cy, w) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(cx, cy, w, w * 0.38, 0, 0, 6.283); ctx.fill(); }

function draw(T, dt) {
  const M = mapOf(); const st = M.style;
  ctx.imageSmoothingEnabled = false;
  // camera
  const tx = pv.x - VW / 2 + 0.5, ty = pv.y - VH / 2 + 0.5;
  camX += (tx - camX) * Math.min(1, dt * 10); camY += (ty - camY) * Math.min(1, dt * 10);
  let cx = S.w <= VW ? (S.w - VW) / 2 : Math.max(0, Math.min(S.w - VW, camX));
  let cy = S.h <= VH ? (S.h - VH) / 2 : Math.max(0, Math.min(S.h - VH, camY));
  let ox = -Math.round(cx * TS), oy = -Math.round(cy * TS);
  if (fx.shake > 0.1) { ox += Math.round((Math.random() - 0.5) * fx.shake); oy += Math.round((Math.random() - 0.5) * fx.shake); }
  ctx.fillStyle = BG[st]; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.save(); ctx.translate(ox, oy);
  const x0 = Math.max(0, Math.floor(cx) - 1), x1 = Math.min(S.w - 1, Math.ceil(cx + VW) + 1);
  const y0 = Math.max(0, Math.floor(cy) - 1), y1 = Math.min(S.h - 1, Math.ceil(cy + VH) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) drawGround(M, x, y, x * TS, y * TS, T);
  if (M.V) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const r = M.V[y][x]; if (r) spr(ctx, r, x * TS, y * TS); }
  // entities (sorted by visual y)
  const list = [];
  for (const e of S.ents) {
    let v = vis[e.id]; if (!v) v = vis[e.id] = { x: e.x, y: e.y };
    const k = Math.min(1, dt * 16); v.x += (e.x - v.x) * k; v.y += (e.y - v.y) * k;
    if (Math.abs(e.x - v.x) < 0.01) v.x = e.x; if (Math.abs(e.y - v.y) < 0.01) v.y = e.y;
    if (v.flash > 0) v.flash -= dt;
    if (v.lunge) { v.lunge.t += dt; if (v.lunge.t > 0.16) v.lunge = null; }
    list.push({ e, v, y: v.y });
  }
  list.push({ player: true, y: pv.y + 0.001 });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.player) { drawPlayer(T); continue; }
    const { e, v } = it;
    let px = v.x * TS, py = v.y * TS;
    if (px < -ox - TS * 2 || px > -ox + cv.width + TS || py < -oy - TS * 2 || py > -oy + cv.height + TS) continue;
    if (v.lunge) { const f = Math.sin(v.lunge.t / 0.16 * Math.PI); px += v.lunge.dx * TS * f; py += v.lunge.dy * TS * f; }
    if (e.t === 'shard') { drawGem(px, py, SHARDCOL[e.n] || '#fff', T); continue; }
    const ref = entSprite(e, M); if (!ref) continue;
    if (e.t === 'enemy') {
      const K = G.ENEMIES[e.k]; const sc = (K.big || 1) * TS;
      const bob = Math.sin(T * 5 + e.id) * 1.5;
      drawShadow(px + TS / 2, py + TS - 5, sc * 0.3);
      const dx = px - (sc - TS) / 2, dy = py - (sc - TS) * 0.85 + bob;
      spr(ctx, ref, dx, dy, sc, { flip: S.p.x < e.x && !e.hidden });
      if (v.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6; spr(ctx, ref, dx, dy, sc); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      if (!e.hidden && e.hp < K.hp) { ctx.fillStyle = '#000'; ctx.fillRect(dx + 6, py - 4 - (sc - TS) * 0.85, sc - 12, 6); ctx.fillStyle = '#e8483c'; ctx.fillRect(dx + 7, py - 3 - (sc - TS) * 0.85, (sc - 14) * e.hp / K.hp, 4); }
      continue;
    }
    if (e.t === 'portal') {
      const pulse = 0.5 + 0.5 * Math.sin(T * 3);
      ctx.fillStyle = 'rgba(255,240,150,' + (0.12 + 0.12 * pulse) + ')'; ctx.fillRect(px, py, TS, TS);
      spr(ctx, ref, px, py);
      ctx.fillStyle = '#ffe96b'; ctx.beginPath(); const ay = py - 6 + Math.sin(T * 4) * 3; ctx.moveTo(px + TS / 2, ay + 8); ctx.lineTo(px + TS / 2 - 6, ay); ctx.lineTo(px + TS / 2 + 6, ay); ctx.fill();
      continue;
    }
    if (e.t === 'block' || e.t === 'npc' || e.t === 'chest' || e.t === 'capture') drawShadow(px + TS / 2, py + TS - 6, TS * 0.32);
    if (e.t === 'key' || e.t === 'potion' || e.t === 'coin' || e.t === 'heart' || e.t === 'sword' || e.t === 'armor') {
      const b = Math.sin(T * 4 + e.id) * 3; drawShadow(px + TS / 2, py + TS - 8, 10); spr(ctx, ref, px, py + b - 2); continue;
    }
    spr(ctx, ref, px, py);
    if (e.t === 'npc' && e.key !== 'sign' && !e.noMark) { ctx.fillStyle = '#ffe96b'; ctx.font = 'bold 14px monospace'; ctx.fillText('!', px + TS - 12, py + 6 + Math.sin(T * 4) * 2); }
  }
  // effects
  for (const b of fx.bolts) { const a = 1 - b.t / 0.25; ctx.strokeStyle = 'rgba(255,230,120,' + a + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x1 * TS + TS / 2, b.y1 * TS + TS / 2); ctx.lineTo(b.x2 * TS + TS / 2, b.y2 * TS + TS / 2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 1.5; ctx.stroke(); }
  for (const p of fx.parts) { ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.color; ctx.fillRect(p.x * TS - 3, p.y * TS - 3, 6, 6); }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 18px "Press Start 2P", monospace'; ctx.textAlign = 'center';
  for (const f of fx.floats) { const a = Math.max(0, 1 - f.t / 0.9); ctx.globalAlpha = a; const fy = f.y * TS - f.t * 36; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.font = (f.text.length > 4 ? 11 : 15) + 'px "Press Start 2P", monospace'; ctx.strokeText(f.text, f.x * TS + TS / 2, fy); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x * TS + TS / 2, fy); }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  ctx.restore();
  // atmosphere
  if (st === 'dungeon' || st === 'factory') {
    const g = ctx.createRadialGradient(pv.x * TS + TS / 2 + ox, pv.y * TS + TS / 2 + oy, TS * 3, pv.x * TS + TS / 2 + ox, pv.y * TS + TS / 2 + oy, TS * 9);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,2,12,.62)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  }
  if (fx.flash > 0) { ctx.fillStyle = 'rgba(255,40,40,' + Math.min(0.4, fx.flash) + ')'; ctx.fillRect(0, 0, cv.width, cv.height); }
  if (fx.fade > 0) { ctx.fillStyle = 'rgba(0,0,0,' + fx.fade + ')'; ctx.fillRect(0, 0, cv.width, cv.height); }
}
function drawPlayer(T) {
  const px = pv.x * TS, py = pv.y * TS;
  const hop = pv.hop > 0 ? Math.sin(pv.hop * Math.PI) * 6 : 0;
  drawShadow(px + TS / 2, py + TS - 5, TS * 0.3);
  spr(ctx, 'd:85', px, py - hop - 2 + Math.sin(T * 3) * 1, TS, { flip: S.p.dir === 'L' });
  if (fx.flash > 0.05) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; spr(ctx, 'd:85', px, py - hop - 2, TS, { flip: S.p.dir === 'L' }); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
}

/* ------------------------------------------------------------ minimap */
const mini = $('mini'), mctx = mini.getContext('2d');
function drawMini() {
  if (!showMini || !S) return;
  const c = 7; mini.width = S.w * c; mini.height = S.h * c; mctx.imageSmoothingEnabled = false;
  mctx.fillStyle = 'rgba(8,6,16,.85)'; mctx.fillRect(0, 0, mini.width, mini.height);
  for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) {
    if (!S.seen[y * S.w + x]) continue; const t = S.terr[y * S.w + x];
    mctx.fillStyle = (t === '#' || t === '[' || t === ';') ? '#3a3350' : t === ' ' ? '#000' : t === 'w' ? '#0a1d3a' : t === '~' ? '#a8d4ff' : (t >= '1' && t <= '4') ? CHCOL[GATECH[t]] : (t >= 'a' && t <= 'd') ? CHCOL[t] : t === 'x' ? '#d85a5a' : '#6d6a88';
    mctx.fillRect(x * c, y * c, c, c);
  }
  const ic = (i, x, y) => { const A = G.ATLAS.m; mctx.drawImage(IMG.m, (i % A.cols) * 8, ((i / A.cols) | 0) * 8, 8, 8, x * c - 0.5, y * c - 0.5, c + 1, c + 1); };
  for (const e of S.ents) {
    if (!S.seen[e.y * S.w + e.x]) continue;
    if (e.t === 'enemy' && !e.hidden) ic(18, e.x, e.y);
    else if (e.t === 'portal') ic(19, e.x, e.y);
    else if (e.t === 'shard') { mctx.fillStyle = SHARDCOL[e.n]; mctx.fillRect(e.x * c, e.y * c, c, c); }
    else if (e.t === 'key' || e.t === 'chest' || e.t === 'potion' || e.t === 'coin' || e.t === 'heart') ic(15, e.x, e.y);
    else if (e.t === 'block') { mctx.fillStyle = '#c9a27a'; mctx.fillRect(e.x * c + 1, e.y * c + 1, c - 2, c - 2); }
    else if (e.t === 'npc') { mctx.fillStyle = '#6be37a'; mctx.fillRect(e.x * c + 2, e.y * c + 2, c - 4, c - 4); }
    else if (e.t === 'capture') { mctx.fillStyle = e.captured ? '#4da6ff' : '#ccc'; mctx.fillRect(e.x * c, e.y * c, c, c); }
  }
  ic(24, S.p.x, S.p.y);
}

/* ------------------------------------------------------------- loop */
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; timeAcc += dt;
  if (S) {
    // player visual follow
    const k = Math.min(1, dt * 18);
    pv.x += (S.p.x - pv.x) * k; pv.y += (S.p.y - pv.y) * k;
    if (Math.abs(pv.x - S.p.x) < 0.01) pv.x = S.p.x; if (Math.abs(pv.y - S.p.y) < 0.01) pv.y = S.p.y;
    if (pv.hop > 0) pv.hop = Math.max(0, pv.hop - dt * 7);
    moveCool = Math.max(0, moveCool - dt);
    if (heldDir && mode === 'play') { heldTime += dt; if (heldTime > 0.16) tryMove(heldDir, false); }
    fx.shake *= Math.pow(0.002, dt); fx.flash = Math.max(0, fx.flash - dt); fx.fade = Math.max(0, fx.fade - dt * 3);
    fx.floats.forEach(f => f.t += dt); fx.floats = fx.floats.filter(f => f.t < 0.9);
    fx.parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 6 * dt; }); fx.parts = fx.parts.filter(p => p.t < p.life);
    fx.bolts.forEach(b => b.t += dt); fx.bolts = fx.bolts.filter(b => b.t < 0.25);
    dialogTick(dt);
    draw(timeAcc, dt);
    drawMini();
  } else { ctx.fillStyle = '#120a1a'; ctx.fillRect(0, 0, cv.width, cv.height); }
  requestAnimationFrame(frame);
}

/* ----------------------------------------------------------- bootstrap */
function fit() {
  const stage = $('stage'); const maxW = Math.min(window.innerWidth - 8, 1000);
  const maxH = window.innerHeight - ($('hud').offsetHeight + $('log').offsetHeight + ($('touch').offsetHeight || 0) + 24);
  const w = Math.max(320, Math.min(maxW, maxH * VW / VH));
  stage.style.width = w + 'px';
}
window.addEventListener('resize', fit);
const IS_TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (IS_TOUCH) $('touch').classList.add('show');

/* ------------------------------------------- fullscreen on the first touch */
// Browsers only allow fullscreen from a real user gesture, so the first tap on the page
// (right after opening the link) switches the game to fullscreen and asks for portrait.
const LOCK_PORTRAIT = true;     // set to false to let the phone rotate freely
function inFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function enterFullscreen() {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  if (!req || inFullscreen()) return Promise.resolve(false);
  let p; try { p = req.call(el, { navigationUI: 'hide' }); } catch (e) { return Promise.resolve(false); }
  return Promise.resolve(p).then(() => {
    if (LOCK_PORTRAIT && screen.orientation && screen.orientation.lock) return screen.orientation.lock('portrait').catch(() => {});
  }).then(() => true, () => false);
}
const FINGER_FIRST = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : IS_TOUCH;   // phones/tablets, not touch laptops
if (FINGER_FIRST) {
  const first = () => {
    window.removeEventListener('touchend', first, true); window.removeEventListener('click', first, true);
    enterFullscreen().then(() => { fit(); setTimeout(fit, 250); });
  };
  window.addEventListener('touchend', first, true);   // touch screens accept fullscreen once the finger lifts
  window.addEventListener('click', first, true);      // fallback for browsers that only report a click
}
document.addEventListener('fullscreenchange', () => setTimeout(fit, 120));
document.addEventListener('webkitfullscreenchange', () => setTimeout(fit, 120));
window.__game = { openBag, closeBag, bagToggle, bagForge, bagMove, openShop, shopTabTo, buyItem, handleEvents, checkAch, ACH, get bagSel() { return bagSel; }, get shopTab() { return shopTab; }, get S() { return S; }, doCmd, enterMap, G, get mode() { return mode; }, newGame, setMode(m) { mode = m; } };
loadImages(() => { fit(); showTitle(); requestAnimationFrame(frame); setTimeout(fit, 300); });
})();
