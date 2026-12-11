// `window.storage` is an artifact-only API. Outside it, fall back to localStorage so
// best time, leaderboard, mute setting, and lifetime catches actually persist.
if (!window.storage) {
  window.storage = {
    async get(k) { const v = localStorage.getItem('purch:' + k); if (v === null) throw new Error('not found'); return { key: k, value: v }; },
    async set(k, v) { localStorage.setItem('purch:' + k, v); return { key: k, value: v }; }
  };
}
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let W, H;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', () => {
  resize();
  if (cat) {
    cat.x = Math.max(cat.size, Math.min(W - cat.size, cat.x));
    cat.y = Math.max(cat.size, Math.min(H - cat.size, cat.y));
  }
});
resize();

// Detect a fine pointer (mouse) vs touch-only device, for cursor styling
const hasFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
if (hasFinePointer) {
  document.body.classList.add('has-fine-pointer');
} else {
  document.getElementById('cursor').classList.add('hidden-cursor');
}

// ---------- Persistent storage helpers ----------
const StorageAPI = {
  async getBestTime() {
    try {
      const r = await window.storage.get('best-time');
      return r ? parseFloat(r.value) : null;
    } catch (e) { return null; }
  },
  async setBestTime(v) {
    try { await window.storage.set('best-time', String(v)); } catch (e) {}
  },
  async getLeaderboard() {
    try {
      const r = await window.storage.get('leaderboard');
      return r ? JSON.parse(r.value) : [];
    } catch (e) { return []; }
  },
  async setLeaderboard(arr) {
    try { await window.storage.set('leaderboard', JSON.stringify(arr)); } catch (e) {}
  },
  async getMuted() {
    try {
      const r = await window.storage.get('muted');
      return r ? r.value === 'true' : false;
    } catch (e) { return false; }
  },
  async setMuted(v) {
    try { await window.storage.set('muted', String(v)); } catch (e) {}
  },
  async getLifetimeCatches() {
    try {
      const r = await window.storage.get('lifetime-catches');
      return r ? parseInt(r.value, 10) || 0 : 0;
    } catch (e) { return 0; }
  },
  async setLifetimeCatches(v) {
    try { await window.storage.set('lifetime-catches', String(v)); } catch (e) {}
  }
};

// Procedural Audio Manager
class AudioManager {
  constructor() { this.ctx = null; this.enabled = false; this.muted = false; }
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.4;
      this.master.connect(this.ctx.destination);
      this.enabled = true;
    } catch(e) { this.enabled = false; }
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.4;
  }
  blip(freq, dur, type='sine', vol=0.2) {
    if(!this.enabled) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, this.ctx.currentTime);
    g.gain.setValueAtTime(vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.master);
    o.start(); o.stop(this.ctx.currentTime + dur);
  }
  sweep(f1, f2, dur, type='sine', vol=0.2) {
    if(!this.enabled) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, this.ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(f2, this.ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g); g.connect(this.master);
    o.start(); o.stop(this.ctx.currentTime + dur);
  }
  noise(dur, vol=0.15, filt=1000) {
    if(!this.enabled) return;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0; i<d.length; i++) d[i] = Math.random()*2-1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=filt;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start();
  }
  playMiss() { this.sweep(200, 50, 0.15, 'sawtooth', 0.15); }
  playCatch() { this.blip(800, 0.1, 'square', 0.2); setTimeout(()=>this.blip(1200, 0.15, 'sine', 0.2), 80); }
  playRun() { this.noise(0.05, 0.05, 2000); }
  playWall() { this.blip(100, 0.1, 'square', 0.08); }
  playMeow() { this.sweep(400, 600, 0.2, 'triangle', 0.15); setTimeout(()=>this.sweep(600, 400, 0.3, 'triangle', 0.15), 150); }
  playLevelUp() { this.blip(500, 0.08, 'sine', 0.15); setTimeout(()=>this.blip(700, 0.08, 'sine', 0.15), 90); setTimeout(()=>this.blip(1000, 0.15, 'sine', 0.18), 180); }
}
const audio = new AudioManager();

// Input (unified mouse + touch)
const mouse = { x: W/2, y: H/2, active: false };
const cursorEl = document.getElementById('cursor');

function moveCursorTo(x, y) {
  mouse.x = x; mouse.y = y;
  if (hasFinePointer) {
    cursorEl.style.left = x + 'px';
    cursorEl.style.top = y + 'px';
  }
}

window.addEventListener('mousemove', e => moveCursorTo(e.clientX, e.clientY));

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.changedTouches[0];
  moveCursorTo(t.clientX, t.clientY);
  handlePointerDown(t.clientX, t.clientY);
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  const t = e.changedTouches[0];
  moveCursorTo(t.clientX, t.clientY);
}, { passive: false });

canvas.addEventListener('touchend', e => {
  e.preventDefault();
  cursorEl.classList.remove('active');
}, { passive: false });

// Game State
let gameState = 'menu';
let startTime = 0;
let misses = 0;
let catches = 0;
let combo = 0;
let bestCombo = 0;
let lifetimeCatches = 0;
let screenShake = 0;
let hitStop = 0;
let bestTime = null;
let leaderboard = [];

const startScreen = document.getElementById('startScreen');
const startTitle = document.getElementById('startTitle');
const startSubtitle = document.getElementById('startSubtitle');
const startBtn = document.getElementById('startBtn');
const catchStat = document.getElementById('catchStat');
const missStat = document.getElementById('missStat');
const comboStat = document.getElementById('comboStat');
const comboCard = document.getElementById('comboCard');
const speedStat = document.getElementById('speedStat');
const bestTimeStat = document.getElementById('bestTimeStat');
const floatLayer = document.getElementById('floatLayer');
const leaderboardList = document.getElementById('leaderboardList');
const lifetimeStat = document.getElementById('lifetimeStat');
const muteBtn = document.getElementById('muteBtn');
const endBtn = document.getElementById('endBtn');
const toastEl = document.getElementById('toast');
const liveTimer = document.getElementById('liveTimer');

function renderLeaderboard() {
  if (!leaderboard.length) {
    leaderboardList.innerHTML = '<div class="leaderboard-empty">No catches recorded yet</div>';
    return;
  }
  leaderboardList.innerHTML = leaderboard
    .slice(0, 5)
    .map((t, i) => `<div class="leaderboard-row"><span class="rank">#${i + 1}</span><span>${t.toFixed(2)}s</span></div>`)
    .join('');
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 1400);
}

// Load persisted state before allowing play
(async () => {
  const [bt, lb, muted, life] = await Promise.all([
    StorageAPI.getBestTime(),
    StorageAPI.getLeaderboard(),
    StorageAPI.getMuted(),
    StorageAPI.getLifetimeCatches()
  ]);
  bestTime = bt;
  leaderboard = lb;
  lifetimeCatches = life || 0;
  if (bestTime) bestTimeStat.textContent = bestTime.toFixed(2) + 's';
  lifetimeStat.textContent = `Lifetime catches: ${lifetimeCatches}`;
  renderLeaderboard();
  audio.setMuted(muted);
  muteBtn.textContent = muted ? '🔇' : '🔊';
})();

async function toggleMute() {
  const newMuted = !audio.muted;
  audio.setMuted(newMuted);
  muteBtn.textContent = newMuted ? '🔇' : '🔊';
  await StorageAPI.setMuted(newMuted);
}

muteBtn.addEventListener('click', toggleMute);

startBtn.addEventListener('click', startGame);

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = performance.now();
  else if (hiddenAt) { startTime += performance.now() - hiddenAt; hiddenAt = 0; }
});

function endHunt() {
  if (gameState !== 'playing') return;
  gameState = 'menu';
  liveTimer.classList.add('hidden');
  if (catches > 0) {
    startSubtitle.textContent = `You caught ${catches} cat${catches === 1 ? '' : 's'} (${misses} miss${misses === 1 ? '' : 'es'}) with a best combo of ${bestCombo}. He's already resetting his fur for round two.`;
  } else {
    startSubtitle.textContent = `An elite hunter. He will kite, dodge, and dash away from your cursor (or finger). Wait for him to tire out, then strike. Every catch he respawns a little faster — how long can you keep up?`;
  }
  startScreen.classList.remove('hidden');
}

endBtn.addEventListener('click', endHunt);

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    endHunt();
  } else if (e.key === 'Enter' || e.key === ' ') {
    if (gameState === 'menu') {
      e.preventDefault();
      startGame();
    }
  } else if (e.key.toLowerCase() === 'm') {
    toggleMute();
  }
});

function startGame() {
  audio.init();
  startScreen.classList.add('hidden');
  gameState = 'playing';
  startTime = performance.now();
  misses = 0;
  catches = 0;
  combo = 0;
  bestCombo = 0;
  catchStat.textContent = '0';
  missStat.textContent = '0';
  comboStat.textContent = '0';
  speedStat.textContent = '1.0x';
  liveTimer.classList.remove('hidden');
  liveTimer.textContent = '0.00s';
  cat.reset(0);
}

// Cat Entity
class Cat {
  constructor() { this.reset(1); }

  reset(catchCount = 0) {
    this.speedMul = Math.min(1 + catchCount * 0.07, 1.9);
    this.staminaMul = Math.max(1 - catchCount * 0.04, 0.55);

    // Spawn away from the player's cursor
    let attempts = 0;
    do {
      this.x = Math.random() * (W - 200) + 100;
      this.y = Math.random() * (H - 200) + 100;
      attempts++;
    } while (Math.hypot(this.x - mouse.x, this.y - mouse.y) < 260 && attempts < 20);
    this.x = Math.max(100, Math.min(W - 100, this.x));
    this.y = Math.max(100, Math.min(H - 100, this.y));

    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.targetAngle = 0;
    this.state = 'idle';
    this.stamina = 100;
    this.animTime = 0;
    this.smugTime = 0;
    this.size = 38;
    this.particles = [];
    this.afterimages = [];
    this.dashCool = 3;
    this.dashTime = 0;
    this.jukeCool = 1.5 + Math.random() * 1.5;
    this.jukeTime = 0;
    this.jukeDir = 1;
  }

  update(dt) {
    this.animTime += dt;
    const dx = mouse.x - this.x;
    const dy = mouse.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (this.state === 'caught') {
      this.vx *= 0.85; this.vy *= 0.85;
      return;
    }

    // State Machine
    if (dist < 450) {
      if (this.state === 'idle') this.state = 'alert';
      if (this.state === 'alert' && dist < 350) this.state = 'run';
    } else {
      if (this.state !== 'caught') this.state = 'idle';
    }

    // Dash Logic
    this.dashCool -= dt;
    if (this.dashTime <= 0 && this.dashCool <= 0 && this.state === 'run' && this.stamina > 40 && dist < 300) {
      this.dashTime = 0.15;
      this.dashCool = 2.5 + Math.random() * 1.5;
      audio.playRun();
      for(let i=0; i<6; i++) {
        this.particles.push({
          type: 'dash',
          x: this.x - Math.cos(this.angle) * 15,
          y: this.y - Math.sin(this.angle) * 15,
          vx: (Math.random() - 0.5) * 300,
          vy: (Math.random() - 0.5) * 300,
          life: 0.3, maxLife: 0.3
        });
      }
    }
    if (this.dashTime > 0) this.dashTime -= dt;

    // Juke Logic — sudden sideways dodge when the player gets close
    this.jukeCool -= dt;
    if (this.jukeTime <= 0 && this.jukeCool <= 0 && this.state === 'run' && this.stamina > 30 && dist < 320) {
      this.jukeTime = 0.18;
      this.jukeDir = Math.random() < 0.5 ? 1 : -1;
      this.jukeCool = 1.4 + Math.random() * 1.8;
      audio.playRun();
      for(let i=0; i<4; i++) {
        this.particles.push({
          type: 'dash',
          x: this.x + (Math.random() - 0.5) * 10,
          y: this.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 220,
          vy: (Math.random() - 0.5) * 220,
          life: 0.25, maxLife: 0.25
        });
      }
    }
    if (this.jukeTime > 0) this.jukeTime -= dt;

    // Stamina Logic
    if (this.state === 'run') {
      this.stamina -= dt * (this.dashTime > 0 ? 50 : 18) * (2 - this.staminaMul);
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.state = 'tired';
      }
    } else if (this.state === 'tired') {
      this.stamina += dt * 20 * this.staminaMul;
      if (this.stamina > 50) this.state = 'run';
    } else {
      this.stamina += dt * 35;
      if (this.stamina > 100) this.stamina = 100;
    }

    // Boid-style Steering AI
    if (this.state === 'run' || this.state === 'tired') {
      let fleeX = 0, fleeY = 0;
      if (dist < 400) {
        fleeX = -dx / dist;
        fleeY = -dy / dist;
      }

      if (dist > 150 && dist < 400) {
        const perpX = -fleeY, perpY = fleeX;
        const circleDir = Math.sin(this.animTime * 0.8) > 0 ? 1 : -1;
        fleeX = fleeX * 0.5 + perpX * 0.5 * circleDir;
        fleeY = fleeY * 0.5 + perpY * 0.5 * circleDir;
      }

      // Apply juke steering
      if (this.jukeTime > 0) {
        const perpX = -fleeY, perpY = fleeX;
        fleeX = fleeX * 0.25 + perpX * this.jukeDir * 0.9;
        fleeY = fleeY * 0.25 + perpY * this.jukeDir * 0.9;
      }

      const wallMargin = 180;
      let wallAvoidX = 0, wallAvoidY = 0;
      if (this.x < wallMargin) wallAvoidX += (wallMargin - this.x) / wallMargin;
      if (this.x > W - wallMargin) wallAvoidX -= (this.x - (W - wallMargin)) / wallMargin;
      if (this.y < wallMargin) wallAvoidY += (wallMargin - this.y) / wallMargin;
      if (this.y > H - wallMargin) wallAvoidY -= (this.y - (H - wallMargin)) / wallMargin;

      let steerX = fleeX + wallAvoidX * 3.0;
      let steerY = fleeY + wallAvoidY * 3.0;
      const steerLen = Math.hypot(steerX, steerY) || 1;
      steerX /= steerLen;
      steerY /= steerLen;

      let maxSpeed = (this.state === 'tired' ? 420 : 850) * this.speedMul;
      if (this.dashTime > 0) maxSpeed = 1050 * this.speedMul;
      if (this.jukeTime > 0) maxSpeed *= 1.15;
      const accel = 4000;

      this.vx += steerX * accel * dt;
      this.vy += steerY * accel * dt;

      const speed = Math.hypot(this.vx, this.vy);
      if (speed > maxSpeed) {
        this.vx = (this.vx / speed) * maxSpeed;
        this.vy = (this.vy / speed) * maxSpeed;
      }

      this.targetAngle = Math.atan2(this.vy, this.vx);

      if (this.dashTime > 0 || this.jukeTime > 0 || speed > 800) {
        this.afterimages.push({x: this.x, y: this.y, angle: this.angle, life: 0.25, maxLife: 0.25});
      }

      if (Math.random() < 0.4 && this.dashTime <= 0) {
        this.particles.push({
          type: 'dust',
          x: this.x - Math.cos(this.targetAngle) * 15,
          y: this.y - Math.sin(this.targetAngle) * 15 + 10,
          vx: (Math.random() - 0.5) * 60,
          vy: -Math.random() * 40,
          life: 0.5, maxLife: 0.5
        });
      }
    } else {
      this.vx *= 0.85;
      this.vy *= 0.85;
      this.targetAngle = Math.atan2(dy, dx);
    }

    if (this.state === 'tired' && Math.random() < 0.15) {
      this.particles.push({
        type: 'sweat',
        x: this.x + Math.cos(this.angle) * 10,
        y: this.y + Math.sin(this.angle) * 10 - 15,
        vx: (Math.random() - 0.5) * 50,
        vy: -50,
        life: 0.8, maxLife: 0.8
      });
    }

    let angleDiff = this.targetAngle - this.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.angle += angleDiff * 0.2;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    let hitWall = false;
    if (this.x < this.size) { this.x = this.size; this.vx = Math.abs(this.vx) * 0.5; hitWall = true; }
    if (this.x > W - this.size) { this.x = W - this.size; this.vx = -Math.abs(this.vx) * 0.5; hitWall = true; }
    if (this.y < this.size) { this.y = this.size; this.vy = Math.abs(this.vy) * 0.5; hitWall = true; }
    if (this.y > H - this.size) { this.y = H - this.size; this.vy = -Math.abs(this.vy) * 0.5; hitWall = true; }
    if (hitWall && Math.hypot(this.vx, this.vy) > 300) {
      audio.playWall();
      screenShake = Math.max(screenShake, 6);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'dust') { p.vy += 100 * dt; p.vx *= 0.9; }
      if (p.type === 'sweat') { p.vy += 150 * dt; }
      if (p.type === 'dash') { p.vx *= 0.85; p.vy *= 0.85; }
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    if (this.smugTime > 0) this.smugTime -= dt;
  }

  drawCatShape(ctx, alpha = 1) {
    ctx.globalAlpha = alpha;

    let scaleX = 1, scaleY = 1;
    let lean = 0;

    if (this.state === 'run') {
      lean = -0.25;
      const bob = Math.sin(this.animTime * 22) * 0.06;
      scaleY = 1 + bob; scaleX = 1 - bob;
    } else if (this.state === 'tired') {
      lean = -0.4; scaleY = 0.85; scaleX = 1.15;
    } else if (this.state === 'caught') {
      scaleY = 0.5; scaleX = 1.5;
    } else {
      const breath = Math.sin(this.animTime * 2) * 0.03;
      scaleY = 1 + breath; scaleX = 1 - breath;
    }

    ctx.rotate(lean);
    ctx.scale(scaleX, scaleY);

    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    const tailWag = Math.sin(this.animTime * (this.state === 'run' ? 18 : 3)) * 18;
    ctx.quadraticCurveTo(-35, tailWag, -45, tailWag * 1.5);
    ctx.stroke();

    if (this.state === 'run' || this.state === 'tired') {
      const legCycle = Math.sin(this.animTime * 22);
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.ellipse(-8, 12, 7, 14 + legCycle * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyGrad = ctx.createRadialGradient(-5, -5, 5, 0, 0, 25);
    bodyGrad.addColorStop(0, '#f39c12');
    bodyGrad.addColorStop(1, '#d35400');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 25, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fdebd0';
    ctx.beginPath();
    ctx.ellipse(6, 4, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.state === 'run' || this.state === 'tired') {
      const legCycle = Math.sin(this.animTime * 22 + Math.PI);
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.ellipse(18, 12, 7, 14 + legCycle * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.ellipse(18, 12, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const headGrad = ctx.createRadialGradient(15, -5, 2, 20, 0, 16);
    headGrad.addColorStop(0, '#f39c12');
    headGrad.addColorStop(1, '#d35400');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(22, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d35400';
    ctx.beginPath(); ctx.moveTo(15, -12); ctx.lineTo(28, -22); ctx.lineTo(28, -5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(15, 12); ctx.lineTo(28, 22); ctx.lineTo(28, 5); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#ff8c5a';
    ctx.beginPath(); ctx.moveTo(18, -12); ctx.lineTo(25, -18); ctx.lineTo(25, -8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18, 12); ctx.lineTo(25, 18); ctx.lineTo(25, 8); ctx.closePath(); ctx.fill();

    if (this.state === 'caught') {
      ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(24, -6); ctx.lineTo(30, -2); ctx.moveTo(30, -6); ctx.lineTo(24, -2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24, 2); ctx.lineTo(30, 6); ctx.moveTo(30, 2); ctx.lineTo(24, 6); ctx.stroke();
    } else if (this.smugTime > 0) {
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.moveTo(30, -5); ctx.lineTo(34, -1); ctx.lineTo(30, 3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(30, 5); ctx.lineTo(34, 9); ctx.lineTo(30, 13); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(32, 2, 3, 0, Math.PI); ctx.stroke();
    } else {
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(27, -4, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(27, 4, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(28, -5, 1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(28, 3, 1, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#ff8c5a';
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(36, -1.5); ctx.lineTo(36, 1.5); ctx.closePath(); ctx.fill();

      if (this.state === 'run' || this.state === 'tired') {
        ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(36, 3, 3, 0, Math.PI); ctx.stroke();
      }
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(32, -2); ctx.lineTo(44, -4); ctx.moveTo(32, 2); ctx.lineTo(44, 4); ctx.stroke();

    ctx.globalAlpha = 1;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y + 18);
    ctx.scale(1, 0.3);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 20 * (this.state === 'caught' ? 1.5 : 1), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      if (p.type === 'dust') {
        ctx.fillStyle = `rgba(200, 180, 150, ${alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5 * alpha, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'sweat') {
        ctx.fillStyle = `rgba(100, 200, 255, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 2 * alpha, 4 * alpha, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'dash') {
        ctx.fillStyle = `rgba(255, 200, 100, ${alpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const img of this.afterimages) {
      ctx.save();
      ctx.translate(img.x, img.y);
      ctx.rotate(img.angle);
      this.drawCatShape(ctx, (img.life / img.maxLife) * 0.4);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    this.drawCatShape(ctx);
    ctx.restore();

    if (this.state !== 'idle' && this.state !== 'caught') {
      const barW = 50;
      const barH = 6;
      const bx = this.x - barW / 2;
      const by = this.y - 40;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      ctx.fillStyle = this.stamina < 30 ? '#ff4d4d' : (this.stamina < 60 ? '#ffc857' : '#5eead4');
      ctx.fillRect(bx, by, barW * (this.stamina / 100), barH);
    }

    if (this.state === 'alert') {
      ctx.fillStyle = '#ff4d4d';
      ctx.font = 'bold 28px Fredoka';
      ctx.textAlign = 'center';
      ctx.fillText('!', this.x, this.y - 50);
    }
    if (this.state === 'tired') {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 24px Fredoka';
      ctx.textAlign = 'center';
      ctx.fillText('Z', this.x + 20, this.y - 40 - Math.sin(this.animTime * 4) * 5);
    }
  }

  isClicked(x, y) {
    return Math.hypot(x - this.x, y - this.y) < 32;
  }

  onMissed() {
    this.smugTime = 0.6;
  }
}

const cat = new Cat();

// Background starfield
const stars = Array.from({ length: 70 }, () => ({
  x: Math.random(), y: Math.random(),
  r: Math.random() * 1.4 + 0.3,
  phase: Math.random() * Math.PI * 2,
  speed: Math.random() * 0.6 + 0.2
}));

function handlePointerDown(x, y) {
  if (gameState !== 'playing') return;
  cursorEl.classList.add('active');

  if (cat.isClicked(x, y)) {
    cat.state = 'caught';
    audio.playCatch();
    audio.playMeow();
    screenShake = 25;
    hitStop = 0.1;
    const timeTaken = (performance.now() - startTime) / 1000;

    catches++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);
    catchStat.textContent = catches;
    comboStat.textContent = combo;
    speedStat.textContent = cat.speedMul.toFixed(2) + 'x';

    // Combo card pulse
    comboCard.classList.remove('pulse');
    void comboCard.offsetWidth;
    comboCard.classList.add('pulse');
    setTimeout(() => comboCard.classList.remove('pulse'), 350);

    // Lifetime catches
    lifetimeCatches++;
    StorageAPI.setLifetimeCatches(lifetimeCatches);
    lifetimeStat.textContent = `Lifetime catches: ${lifetimeCatches}`;

    // Floating text
    const el = document.createElement('div');
    el.className = 'float-text';
    el.style.left = x + 'px';
    el.style.top = (y - 20) + 'px';
    el.style.color = '#5eead4';
    let msg = `Caught! ${timeTaken.toFixed(2)}s`;
    if (combo >= 2) msg += ` 🔥x${combo}`;
    el.textContent = msg;
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 800);

    // Persist best / leaderboard
    (async () => {
      let newBest = false;
      if (!bestTime || timeTaken < bestTime) {
        bestTime = timeTaken;
        newBest = true;
        await StorageAPI.setBestTime(bestTime);
        bestTimeStat.textContent = bestTime.toFixed(2) + 's';
      }
      leaderboard.push(timeTaken);
      leaderboard.sort((a, b) => a - b);
      leaderboard = leaderboard.slice(0, 5);
      await StorageAPI.setLeaderboard(leaderboard);
      renderLeaderboard();
      if (newBest) showToast('New personal best!');
    })();

    if ([3, 5, 10].includes(combo)) audio.playLevelUp();

    // Let the catch animation play, then set a faster cat loose
    setTimeout(() => {
      if (gameState === 'playing') {
        startTime = performance.now();
        cat.reset(catches);
      }
    }, 650);
  } else {
    misses++;
    const hadCombo = combo > 0;
    combo = 0;
    missStat.textContent = misses;
    comboStat.textContent = '0';
    cat.onMissed();
    audio.playMiss();
    screenShake = 4;

    const el = document.createElement('div');
    el.className = 'float-text';
    el.style.left = x + 'px';
    el.style.top = (y - 20) + 'px';
    el.style.color = '#ff4d4d';
    el.textContent = hadCombo ? 'Miss! Combo lost' : 'Miss!';
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }
}

canvas.addEventListener('mousedown', (e) => {
  cursorEl.classList.add('active');
  handlePointerDown(e.clientX, e.clientY);
});

canvas.addEventListener('mouseup', () => {
  cursorEl.classList.remove('active');
});

// Main Loop
let lastTime = performance.now();
function loop(now) {
  let dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (hitStop > 0) {
    hitStop -= dt;
    dt = 0;
  }

  let shakeX = 0, shakeY = 0;
  if (screenShake > 0) {
    shakeX = (Math.random() - 0.5) * screenShake;
    shakeY = (Math.random() - 0.5) * screenShake;
    screenShake *= 0.9;
    if (screenShake < 0.1) screenShake = 0;
  }

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Starfield
  const t = now / 1000;
  for (const s of stars) {
    const twinkle = 0.35 + 0.35 * Math.sin(t * s.speed + s.phase);
    ctx.fillStyle = `rgba(255,255,255,${twinkle * 0.5})`;
    ctx.beginPath();
    ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Background Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < W; i += 60) { ctx.moveTo(i, 0); ctx.lineTo(i, H); }
  for (let j = 0; j < H; j += 60) { ctx.moveTo(0, j); ctx.lineTo(W, j); }
  ctx.stroke();

  if (gameState === 'playing') {
    cat.update(dt);
    liveTimer.textContent = ((now - startTime) / 1000).toFixed(2) + 's';
    liveTimer.classList.remove('hidden');
  } else {
    liveTimer.classList.add('hidden');
  }

  cat.draw(ctx);
  ctx.restore();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
