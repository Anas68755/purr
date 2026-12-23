/* Shadowrise: rendering, input, UI, sound and saves. Rules live in logic.js. */
(function () {
'use strict';
const D = SR_DATA, Sim = SR_Sim, TAU = Math.PI * 2, $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d'), ui = $('ui'), pad = $('pad');
const KEY = 'shadowrise:v2';
let save = { souls: 0, altar: {}, lang: 'en', sound: true, daily: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
let T, A, sim = null, screen = 'menu', W = 0, H = 0, Z = 2, fx = [], banner = null, joy = null, dash = false, nova = false;
const keys = {}, img = {};
for (const k of ['d', 't']) { img[k] = new Image(); img[k].src = 'assets/' + (k === 'd' ? 'dungeon' : 'town') + '.png'; }

const achLabel = () => save.lang === 'ar' ? 'الإنجازات' : 'Achievements';
function setLang() {
  T = D.TEXT[save.lang]; document.documentElement.dir = save.lang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.lang = save.lang;
  A = Achievements.create({ game: 'shadowrise', title: achLabel(), list: D.ACH.map(a => ({ id: a.id, icon: a.icon, goal: a.goal || undefined, name: T.ach[a.id][0], desc: T.ach[a.id][1] })) });
  $('dash').textContent = T.dash; $('nova').textContent = T.nova;
}

// ---- sound: tiny synth blips
let ac, lastS = {};
function beep(f, d, type, to, vol) {
  if (!save.sound) return; const now = performance.now(); if (now - (lastS[f] || 0) < 60) return; lastS[f] = now;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to || f, t + d);
    v.gain.setValueAtTime(vol || 0.04, t); v.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(v); v.connect(ac.destination); o.start(); o.stop(t + d);
  } catch (e) {}
}

// ---- screens
const icon = n => window.PX && PX.has(n) ? PX.html(n, 32) : '';
const btn = (a, label, off) => `<button data-a="${a}" ${off ? 'disabled' : ''}>${label}</button>`;
const card = (a, ic, title, sub, side, off) => `<button class="card" data-a="${a}" ${off ? 'disabled' : ''}>${icon(ic)}<span>${title}<small>${sub}</small></span><b>${side}</b></button>`;
function show(name) {
  screen = name; let h = '';
  pad.className = name === 'play' && matchMedia('(pointer:coarse)').matches ? 'on' : '';
  if (name === 'menu') {
    const d = save.daily.date === today() ? save.daily.best : 0;
    h = `<h1>${T.title}</h1><p>${T.subtitle}</p><p>${T.lore}</p>` + btn('play', T.play) + btn('daily', T.daily + (d ? ` (${T.bestDaily}: ${d})` : '')) +
      btn('altar', `${T.altar} (${save.souls} ${T.souls})`) + btn('ach', achLabel()) + btn('lang', T.lang) + btn('mute', `${T.mute}: ${save.sound ? '✓' : '✗'}`) +
      `<p>${T.streak}: ${Achievements.daily('shadowrise').streak}</p><p><small>${T.hint}</small></p>`;
  } else if (name === 'altar') {
    h = `<h1>${T.altar}</h1><p>${T.souls}: ${save.souls}</p>` + D.ALTAR.map((u, i) => {
      const l = save.altar[u.id] || 0, max = l >= u.max, c = u.cost[l];
      return card('buy' + i, u.icon, `${T.altarN[u.id]} ${l}/${u.max}`, T.altarD[u.id], max ? T.max : c, max || save.souls < c);
    }).join('') + btn('menu', T.menu);
  } else if (name === 'levelup') {
    h = `<h1>${T.levelup}</h1><p>${T.pick}</p>` + sim.choices.map((c, i) => {
      let ic = 'pile.of.coins', n = T.gold, s = T.goldD, tag = '';
      if (c.kind === 'heal') { ic = 'real.heart'; n = T.heal; s = T.healD; }
      else if (c.kind === 'passive') { ic = D.PASSIVES[c.id].icon; [n, s] = T.p[c.id]; tag = c.isNew ? T.newItem : T.lvl + ' ' + c.to; }
      else if (c.kind === 'weapon') { ic = D.WEAPONS[c.id].icon; [n, s] = T.w[c.id]; tag = c.isNew ? T.newItem : T.lvl + ' ' + c.to; }
      else if (c.kind === 'evolve') { const ev = D.WEAPONS[c.id].evo; ic = ev.icon; n = T.evo[ev.id]; s = T.w[c.id][0]; tag = T.evolve; }
      return card('pick' + i, ic, `${i + 1}. ${n}`, s, tag);
    }).join('') + btn('reroll', `${T.reroll} (${sim.rerolls})`, !sim.rerolls);
  } else if (name === 'pause') h = `<h1>${T.pause}</h1>` + btn('resume', T.resume) + btn('quit', T.quit);
  else if (name === 'end') {
    const r = sim.result;
    h = `<h1>${r.victory ? T.victory : T.dead}</h1><p>${T.reached}: ${T.stageNames[r.stage]}</p><p>${T.level} ${r.level} | ${T.kills} ${r.kills} | ${T.time} ${clock(r.time)}</p><p>${T.earned}: ${r.total}</p>` +
      btn(sim.daily ? 'daily' : 'play', T.again) + btn('menu', T.toMenu);
  }
  ui.innerHTML = `<div class="box">${h}</div>`; ui.className = name === 'play' ? '' : 'on'; ui.scrollTop = 0;
}
const today = () => new Date().toISOString().slice(0, 10);
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

function start(daily) {
  const meta = {}; if (!daily) for (const u of D.ALTAR) meta[u.id] = (save.altar[u.id] || 0) * u.per;   // daily is equal for everyone
  const seed = daily ? +today().replace(/-/g, '') : undefined;
  sim = new Sim({ daily, seed, meta, startWeapon: daily ? D.WEAPON_IDS[seed % D.WEAPON_IDS.length] : 'bolt' });
  fx = []; joy = null; dash = nova = false; resize(); show('play');
}
function finish(victory) {
  if (sim.result) return; const r = sim.result = sim.summary(victory);
  save.souls += r.total; A.add('souls500', r.total); A.add('dash50', sim.dashes);
  if (sim.daily) {
    if (save.daily.date !== today()) save.daily = { date: today(), best: 0 };
    save.daily.best = Math.max(save.daily.best, r.kills); A.unlock('daily');
  }
  const day = Achievements.daily('shadowrise'); if (day.claimable) day.reward();
  store(); show('end');
}
ui.addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.a); });
function act(a) {
  beep(520, 0.07);
  if (a === 'play' || a === 'daily') start(a === 'daily');
  else if (a === 'altar' || a === 'menu') show(a);
  else if (a === 'ach') A.openPanel();
  else if (a === 'lang') { save.lang = save.lang === 'en' ? 'ar' : 'en'; store(); setLang(); show('menu'); }
  else if (a === 'mute') { save.sound = !save.sound; store(); show('menu'); }
  else if (a === 'resume') show('play');
  else if (a === 'quit') finish(false);
  else if (a.startsWith('buy')) { const u = D.ALTAR[+a.slice(3)], l = save.altar[u.id] || 0; if (l < u.max && save.souls >= u.cost[l]) { save.souls -= u.cost[l]; save.altar[u.id] = l + 1; store(); show('altar'); } }
  else if (a === 'reroll') { if (sim.reroll()) show('levelup'); }
  else if (a.startsWith('pick') && sim.choose(+a.slice(4))) { if (sim.weapons.length >= D.MAX_WEAPONS) A.unlock('full'); joy = null; show(sim.state === 'levelup' ? 'levelup' : 'play'); }
}

// ---- input
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (screen === 'play') { if (e.code === 'Space' || e.code.startsWith('Shift')) { dash = true; e.preventDefault(); } if (e.code === 'KeyQ') nova = true; if (e.code === 'KeyP' || e.code === 'Escape') show('pause'); }
  else if (screen === 'pause' && (e.code === 'KeyP' || e.code === 'Escape')) show('play');
  else if (screen === 'levelup' && /^Digit[123]$/.test(e.code)) act('pick' + (e.code.slice(5) - 1));
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; joy = null; if (screen === 'play') show('pause'); });
cv.addEventListener('pointerdown', e => { if (!joy) joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
addEventListener('pointermove', e => { if (joy && e.pointerId === joy.id) { joy.dx = (e.clientX - joy.x) / 40; joy.dy = (e.clientY - joy.y) / 40; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (joy && e.pointerId === joy.id) joy = null; });
$('dash').addEventListener('pointerdown', () => { dash = true; });
$('nova').addEventListener('pointerdown', () => { nova = true; });
$('pause').addEventListener('click', () => show('pause'));
function resize() {
  const r = window.devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); g.imageSmoothingEnabled = false;
  Z = Math.max(1.6, Math.max(W, H) / 480); if (sim) sim.setView(W / Z / 2, H / Z / 2);
}
addEventListener('resize', resize);

// ---- events from the simulation
function handle(e) {
  const add = (o, life) => { if (fx.length < 160) fx.push(Object.assign(o, { life, max: life })); };
  switch (e.e) {
    case 'dmg': add({ k: 'num', x: e.x, y: e.y, v: e.v }, 0.5); break;
    case 'kill': beep(180, 0.06, 'square', 70, 0.025); A.unlock('kill1'); A.add('kill100', 1); A.add('kill1000', 1); break;
    case 'slash': add({ k: 'arc', x: e.x, y: e.y, dir: e.dir, r: e.range, arc: e.arc }, 0.16); break;
    case 'strike': add({ k: 'zap', x: e.x, y: e.y }, 0.18); beep(900, 0.08, 'sawtooth', 100); break;
    case 'nova': add({ k: 'ring', x: e.x, y: e.y, r: e.r }, 0.4); beep(80, 0.5, 'sawtooth', 600, 0.08); break;
    case 'shoot': beep(660, 0.05, 'triangle', 300, 0.02); break;
    case 'gem': beep(990, 0.04, 'sine', 1400, 0.03); break;
    case 'coin': beep(1200, 0.07); break;
    case 'potion': case 'chest': case 'magnet': beep(400, 0.25, 'triangle', 900, 0.08); break;
    case 'hurt': beep(140, 0.18, 'sawtooth', 60, 0.08); break;
    case 'level': beep(440, 0.3, 'square', 880); if (e.level >= 10) A.unlock('lvl10'); if (e.level >= 25) A.unlock('lvl25'); break;
    case 'evolve': A.unlock('evolve'); break;
    case 'stage': banner = { text: T.stageNames[e.stage], t: 3 }; if (e.stage >= 1) A.unlock('stage2'); if (e.stage >= 2) A.unlock('stage3'); break;
    case 'bossWarn': banner = { text: T.bossWarn, t: 3 }; beep(110, 0.9, 'sawtooth', 55, 0.1); break;
    case 'bossDead': banner = { text: T.cleared, t: 3 }; if (e.stage < 2) A.unlock('boss' + (e.stage + 1)); if (e.untouched) A.unlock('untouched'); break;
    case 'victory': A.unlock('win'); finish(true); break;
    case 'dead': finish(false); break;
    case 'choices': if (sim.state === 'levelup') { joy = null; show('levelup'); } break;
  }
}

// ---- drawing
const tints = {};
function tile(ref, tint) {
  const im = img[ref[0]], i = ref[1], sx = i % 12 * 16, sy = Math.floor(i / 12) * 16;
  if (!tint) return [im, sx, sy];
  const k = ref[0] + i + tint;
  if (!tints[k]) {
    if (!im.complete) return [im, sx, sy];
    const c = tints[k] = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
    x.drawImage(im, sx, sy, 16, 16, 0, 0, 16, 16); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = tint === '#ffffff' ? 0.85 : 0.45; x.fillStyle = tint; x.fillRect(0, 0, 16, 16);
  }
  return [tints[k], 0, 0];
}
function spr(ref, x, y, s, flip, tint) {
  const [im, sx, sy] = tile(ref, tint); if (!im.width) return;
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, sx, sy, 16, 16, -8 * s, -8 * s, 16 * s, 16 * s); g.restore();
}
const circle = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const pxi = (n, x, y, s) => { if (window.PX && PX.has(n)) PX.draw(g, n, x - s / 2, y - s / 2, s); else circle(x, y, s / 3, '#efe6d2'); };
const hash = (x, y) => (Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 7;
function text(s, x, y, size, color, align) {
  g.font = `${size}px 'Jersey 10',Cairo,monospace`; g.textAlign = align || 'center'; g.fillStyle = '#000'; g.fillText(s, x + 2, y + 2); g.fillStyle = color || '#efe6d2'; g.fillText(s, x, y);
}
function bar(x, y, w, h, f, c) { g.fillStyle = '#000a'; g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x, y, w * Math.max(0, Math.min(1, f)), h); }

function draw(dt) {
  g.fillStyle = '#17111f'; g.fillRect(0, 0, W, H); if (!sim) return;
  const p = sim.p, gr = sim.stageDef().ground, hw = W / Z / 2, hh = H / Z / 2;
  g.save(); g.translate(W / 2, H / 2); g.scale(Z, Z); g.translate(-p.x, -p.y);
  for (let y = Math.floor((p.y - hh) / 16); y <= (p.y + hh) / 16; y++) for (let x = Math.floor((p.x - hw) / 16); x <= (p.x + hw) / 16; x++) {
    const n = hash(x, y) % 100, ref = n < 3 ? gr.deco[hash(y, x) % gr.deco.length] : null;
    const base = n > 85 ? gr.alt[n % gr.alt.length] : gr.base, [im, sx, sy] = tile(base);
    if (im.width) g.drawImage(im, sx, sy, 16, 16, x * 16, y * 16, 16.3, 16.3);
    if (ref) spr(ref, x * 16 + 8, y * 16 + 8, 1);
  }
  for (const w of sim.weapons) if (w.id === 'miasma' && w.s) { g.globalAlpha = 0.18; circle(p.x, p.y, w.s.radius, '#7ddc4a'); g.globalAlpha = 1; }
  for (const q of sim.gems) circle(q.x, q.y, 2 + q.tier, ['#5fe0c4', '#8fa8ff', '#f2b84b'][q.tier]);
  for (const k of sim.pick) { if (k.t === 'chest') spr(D.SPR.chest, k.x, k.y, 1); else pxi(k.t === 'coin' ? 'pile.of.coins' : k.t === 'potion' ? 'real.heart' : 'normal.magnet', k.x, k.y, 10); }
  for (const e of sim.enemies) {
    g.globalAlpha = e.ai === 'ghost' ? 0.8 : 1;
    spr(D.SPR[e.spr], e.x, e.y, e.scale, e.face < 0, e.flash > 0 || (e.boss && e.state === 1) ? '#ffffff' : e.tint);
    if (e.elite) bar(e.x - 10, e.y - 16, 20, 2, e.hp / e.maxhp, '#f2b84b');
  }
  g.globalAlpha = p.inv > 0 && Math.floor(sim.t * 20) % 2 ? 0.4 : 1; spr(D.SPR.hero, p.x, p.y, 1.1, p.face < 0, p.hurtFlash > 0 ? '#ff3030' : null); g.globalAlpha = 1;
  for (const w of sim.weapons) if (w.id === 'skulls' && w.s) for (let k = 0; k < w.s.count; k++) { const a = sim.skullA + k / w.s.count * TAU; pxi('skull', p.x + Math.cos(a) * w.s.radius, p.y + Math.sin(a) * w.s.radius, 12); }
  for (const b of sim.pproj) { if (b.k === 'bone') pxi('bone', b.x, b.y, 14); else { circle(b.x, b.y, 4, '#8a5cff'); circle(b.x, b.y, 2, '#fff'); } }
  for (const b of sim.eproj) { circle(b.x, b.y, b.r + 1, '#000'); circle(b.x, b.y, b.r, b.kind === 'web' ? '#eee' : b.kind === 'orb' ? '#ff5ad0' : '#f2b84b'); }
  g.lineWidth = 4; for (const r of sim.rings) { g.strokeStyle = '#ff6a3d'; g.beginPath(); g.arc(r.x, r.y, r.r, 0, TAU); g.stroke(); }
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; if (screen === 'play') f.life -= dt; if (f.life <= 0) { fx.splice(i, 1); continue; }
    g.globalAlpha = f.life / f.max; g.lineWidth = 3; g.strokeStyle = '#d9c8ff';
    if (f.k === 'num') text(f.v, f.x, f.y - (f.max - f.life) * 20, 9);
    else if (f.k === 'arc') { g.beginPath(); g.arc(f.x, f.y, f.r * 0.8, f.dir - f.arc / 2, f.dir + f.arc / 2); g.stroke(); }
    else if (f.k === 'ring') { g.beginPath(); g.arc(f.x, f.y, f.r * (1 - f.life / f.max), 0, TAU); g.stroke(); }
    else { g.strokeStyle = '#ffe66b'; g.beginPath(); g.moveTo(f.x, f.y - 140); for (let k = 1; k < 7; k++) g.lineTo(f.x + (Math.random() - 0.5) * 14, f.y - 140 + k * 20); g.lineTo(f.x, f.y); g.stroke(); }
    g.globalAlpha = 1;
  }
  g.restore();
  // HUD
  bar(0, 0, W, 8, sim.xp / Sim.xpNeed(sim.level), '#5fe0c4'); bar(10, 16, 150, 12, p.hp / p.maxHp, '#e0475b'); bar(10, 32, 150, 6, sim.nova / Sim.NOVA_MAX, '#8a5cff');
  text(`${T.level} ${sim.level}  ${T.kills} ${sim.kills}  ${T.souls} ${sim.souls}`, 10, 58, 18, null, 'left'); text(clock(sim.t), W / 2, 30, 26);
  sim.weapons.forEach((w, i) => { const def = D.WEAPONS[w.id]; pxi(w.evo ? def.evo.icon : def.icon, 22 + i * 30, 76, 24); text(w.evo ? '★' : w.lv, 30 + i * 30, 94, 14); });
  if (sim.boss) { bar(W * 0.15, H - 130, W * 0.7, 10, sim.boss.hp / sim.boss.maxhp, '#e0475b'); text(T.bossNames[sim.boss.type], W / 2, H - 136, 20, '#f2b84b'); }
  if (banner && banner.t > 0) { if (screen === 'play') banner.t -= dt; text(banner.text, W / 2, H * 0.25, 30, '#f2b84b'); }
  if (joy && screen === 'play') { g.globalAlpha = 0.35; circle(joy.x, joy.y, 40, '#efe6d2'); const m = Math.max(1, Math.hypot(joy.dx, joy.dy)); circle(joy.x + joy.dx / m * 40, joy.y + joy.dy / m * 40, 18, '#fff'); g.globalAlpha = 1; }
}

let last = 0, acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; acc = screen === 'play' ? acc + dt : 0;
  while (acc >= 1 / 60 && screen === 'play') {
    acc -= 1 / 60;
    let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (joy && Math.hypot(joy.dx, joy.dy) > 0.2) { mx = joy.dx; my = joy.dy; }
    sim.step(1 / 60, { mx, my, dash, nova }); dash = nova = false;
    const ev = sim.events; sim.events = []; ev.forEach(handle);
  }
  if (sim) $('nova').className = sim.nova >= Sim.NOVA_MAX ? 'ready' : '';
  draw(dt); requestAnimationFrame(frame);
}
setLang(); resize(); show('menu'); requestAnimationFrame(frame);
window.__sr = { get sim() { return sim; }, act };
})();
