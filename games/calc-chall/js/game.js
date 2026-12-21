(function(){
  // DOM elements
  const container = document.getElementById('gameContainer');
  const livesArea = document.getElementById('livesArea');
  const questionEl = document.getElementById('questionText');
  const scoreSpan = document.getElementById('score');
  const levelSpan = document.getElementById('level');
  const correctSpan = document.getElementById('correctCount');
  const highScoreSpan = document.getElementById('highScore');
  const calcDisplay = document.getElementById('calcDisplay');
  const messageDiv = document.getElementById('messageArea');
  const timerFill = document.getElementById('timerFill');
  const timerTextSpan = document.getElementById('timerText');
  const comboDisplay = document.getElementById('comboDisplay');
  const leaderboardDiv = document.getElementById('leaderboardList');

  // ---------- Leaderboard Management ----------
  let highScores = [];
  function loadScores() {
    try {
      let stored = localStorage.getItem('mathHighScores');
      if (stored) highScores = JSON.parse(stored);
      else highScores = [];
    } catch(e) { highScores = []; }
    highScores.sort((a,b) => b.score - a.score);
    updateLeaderboardDisplay();
  }
  function saveScores() {
    try { localStorage.setItem('mathHighScores', JSON.stringify(highScores.slice(0,10))); } catch(e) {}
  }
  function addScore(name, scoreValue) {
    if (!name.trim()) name = "Mystery Adventurer";
    highScores.push({ name: name.trim(), score: scoreValue });
    highScores.sort((a,b) => b.score - a.score);
    if (highScores.length > 10) highScores.pop();
    saveScores();
    updateLeaderboardDisplay();
  }
  function updateLeaderboardDisplay() {
    if (!leaderboardDiv) return;
    if (highScores.length === 0) {
      leaderboardDiv.innerHTML = '<div class="leaderboard-item">✨ No scores yet ✨</div>';
      return;
    }
    let html = '';
    highScores.forEach((item, idx) => {
      html += `<div class="leaderboard-item">
                  <span class="leaderboard-rank">${idx+1}</span>
                  <span>${escapeHtml(item.name)}</span>
                  <span>⭐ ${item.score}</span>
                </div>`;
    });
    leaderboardDiv.innerHTML = html;
  }
  function escapeHtml(str) {
    return str.replace(/[&<>]/g, function(m) {
      if (m === '&') return '&amp;';
      if (m === '<') return '&lt;';
      if (m === '>') return '&gt;';
      return m;
    });
  }
  function getCurrentHighScore() {
    if (highScores.length === 0) return 0;
    return highScores[0].score;
  }
  function updateHighScoreDisplay() {
    highScoreSpan.innerText = getCurrentHighScore();
  }

  // ---------- Game State ----------
  let lives = 5;
  let currentQuestion = { text: "", answer: 0 };
  let score = 0;
  let level = 1;
  let correctAnswers = 0;
  let combo = 1;
  let timer = 10.0;
  let timerInterval = null;
  let waitingForAnswer = false;
  // ----- new: modes, streak, power-ups, daily challenge, stats
  const DAILY_Q = 20, STREAK_FOR_POWERUP = 5, POWER_KINDS = ['time', 'skip', 'shield'];
  let mode = 'classic', answered = 0, qIndex = 0, streak = 0, runMistakes = 0, shieldOn = false;
  let powerups = { time: 0, skip: 0, shield: 0 };
  let rnd = Math.random;
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function dateSeed(now) { const d = new Date(now === undefined ? Date.now() : now); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  const ACH_LIST = [
    { id: 'first', name: 'First Sum', desc: 'Answer a question correctly', icon: 'item4' },
    { id: 'streak10', name: 'On Fire', desc: 'Answer 10 in a row', icon: 'campfire' },
    { id: 'streak25', name: 'Unstoppable', desc: 'Answer 25 in a row', icon: 'item611' },
    { id: 'level10', name: 'Mathlete', desc: 'Reach level 10', icon: 'crown' },
    { id: 'score1000', name: 'Four Digits', desc: 'Score 1,000 in one game', icon: 'pile.of.coins' },
    { id: 'score5000', name: 'High Roller', desc: 'Score 5,000 in one game', icon: 'item551' },
    { id: 'quick', name: 'Lightning Brain', desc: 'Answer 25 questions with 8+ seconds left', icon: 'bolt', goal: 25 },
    { id: 'power', name: 'Power Play', desc: 'Use a power-up', icon: 'adrenaline' },
    { id: 'saved', name: 'Close Call', desc: 'Block a mistake with the Shield', icon: 'item199' },
    { id: 'daily', name: 'Daily Grind', desc: 'Finish a Daily Challenge', icon: 'compass' },
    { id: 'perfect', name: 'Flawless', desc: 'Finish a Daily Challenge without a mistake', icon: 'trophy' },
    { id: 'streak7', name: 'Dedicated', desc: 'Finish the Daily Challenge 7 days in a row', icon: 'gift1', secret: true },
  ];
  const ACH = window.Achievements ? Achievements.create({ game: 'calc', title: 'Achievements', list: ACH_LIST }) : { unlock() {}, set() {}, add() {}, has() { return false; }, openPanel() {} };
  const DAILY = window.Achievements ? Achievements.daily('calc') : { streak: 1, day: 1, claimable: false, reward() { return false; } };
  const dailyBestKey = () => 'calcDailyBest:' + dateSeed();
  const readBest = () => { try { return parseInt(localStorage.getItem(dailyBestKey()) || '0', 10) || 0; } catch (e) { return 0; } };
  const POWER_ICON = { time: ['sand.watch', '⏳'], skip: ['ninja.star', '⏭'], shield: ['item199', '🛡'] };
  function paintPower() {
    POWER_KINDS.forEach(k => {
      const btn = document.getElementById({ time: 'pwTime', skip: 'pwSkip', shield: 'pwShield' }[k]);
      const [n, fb] = POWER_ICON[k];
      btn.querySelector('.ic').innerHTML = (window.PX && PX.has(n)) ? PX.html(n, 26) : fb;
      btn.querySelector('b').textContent = powerups[k];
      btn.disabled = !(powerups[k] > 0) || !gameActive;
      btn.classList.toggle('on', k === 'shield' && shieldOn);
    });
  }
  function awardPower() {
    const k = mode === 'daily' ? POWER_KINDS[(streak / STREAK_FOR_POWERUP - 1) % 3] : POWER_KINDS[Math.floor(Math.random() * 3)];
    powerups[k]++;
    paintPower();
    const b = document.getElementById({ time: 'pwTime', skip: 'pwSkip', shield: 'pwShield' }[k]); b.classList.remove('new'); void b.offsetWidth; b.classList.add('new');
    return k;
  }
  function nextQuestion() {
    waitingForAnswer = false; stopTimer(); generateQuestion(); startTimer(); waitingForAnswer = true;
    expression = "0"; currentValue = 0; updateDisplay();
  }
  function usePower(kind) {
    if (!gameActive || !waitingForAnswer || !(powerups[kind] > 0)) return false;
    if (kind === 'shield' && shieldOn) return false;
    powerups[kind]--; ACH.unlock('power');
    if (kind === 'time') { timerEnd = Math.min(timerEnd + 5000, Date.now() + 15000); messageDiv.innerHTML = '⏳ +5 seconds!'; }
    else if (kind === 'shield') { shieldOn = true; messageDiv.innerHTML = '🛡 Shield ready: the next mistake is free.'; }
    else { messageDiv.innerHTML = '⏭ Skipped. No penalty.'; answered++; if (checkDailyEnd()) { paintPower(); return true; } nextQuestion(); }
    paintPower(); return true;
  }
  function checkDailyEnd() {
    if (mode !== 'daily' || answered < DAILY_Q || !gameActive) return false;
    finishDaily(); return true;
  }
  function finishDaily() {
    gameActive = false; waitingForAnswer = false; stopTimer(); paintPower();
    const prev = readBest(), best = Math.max(prev, score);
    try { localStorage.setItem(dailyBestKey(), String(best)); } catch (e) {}
    ACH.unlock('daily'); if (runMistakes === 0) ACH.unlock('perfect');
    let firstToday = false;
    if (DAILY.claimable) { DAILY.reward(); firstToday = true; if (DAILY.streak >= 7) ACH.unlock('streak7'); }
    const overlay = document.createElement('div'); overlay.className = 'game-overlay';
    overlay.innerHTML = `<div class="game-over-text">📅 DAILY COMPLETE</div><div class="final-score">⭐ Score: ${score}${score > prev ? ' (new best!)' : ' | Best today: ' + best}</div>` +
      `<div class="final-score">🔥 Daily streak: ${DAILY.streak} day${DAILY.streak === 1 ? '' : 's'}${runMistakes === 0 ? ' · Flawless!' : ''}</div>` +
      `<button id="dailyAgain" class="restart-overlay-btn">↺ Try again</button><button id="dailyClassic" class="save-btn">Classic mode</button>`;
    container.style.position = 'relative'; container.appendChild(overlay);
    overlay.querySelector('#dailyAgain').onclick = () => { overlay.remove(); startMode('daily'); };
    overlay.querySelector('#dailyClassic').onclick = () => { overlay.remove(); startMode('classic'); };
    syncModeButtons();
  }
  function syncModeButtons() {
    document.getElementById('modeClassic').classList.toggle('on', mode === 'classic');
    const d = document.getElementById('modeDaily'); d.classList.toggle('on', mode === 'daily');
    const b = readBest(); d.textContent = 'Daily Challenge' + (b ? ' · best ' + b : '');
  }
  function startMode(m) {
    mode = m; document.querySelectorAll('.game-overlay').forEach(o => o.remove());
    fullReset(); syncModeButtons();
  }
  let gameActive = true;
  let expression = "0";
  let currentValue = 0;

  function updateLivesDisplay() {
    let heartsHtml = '';
    for (let i=0; i<5; i++) {
      heartsHtml += (i < lives) ? '❤️ ' : '🖤 ';
    }
    livesArea.innerHTML = heartsHtml;
  }

  let timerEnd = 0, hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && timerInterval) { timerEnd += Date.now() - hiddenAt; hiddenAt = 0; }
  });
  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimer() {
    if (!gameActive) return;
    stopTimer();
    timer = 10.0;
    timerEnd = Date.now() + 10000;
    updateTimerUI();
    timerInterval = setInterval(() => {
      if (!waitingForAnswer || !gameActive || document.hidden) return;
      timer = Math.max(0, (timerEnd - Date.now()) / 1000);
      if (timer <= 0) {
        timer = 0;
        updateTimerUI();
        if (waitingForAnswer && gameActive) {
          waitingForAnswer = false;
          stopTimer();
          loseLife("⏰ Time's up!");
        }
      } else {
        updateTimerUI();
        if (timer < 3) {
          document.querySelector('.timer-text').style.color = "#ff3333";
          document.querySelector('.timer-bar-fill').style.background = "linear-gradient(90deg, #ff6666, #ff0000)";
        } else {
          document.querySelector('.timer-text').style.color = "#ffaa66";
          document.querySelector('.timer-bar-fill').style.background = "linear-gradient(90deg, #facc15, #ff4d4d)";
        }
      }
    }, 100);
  }

  function updateTimerUI() {
    let percent = (timer / 10.0) * 100;
    timerFill.style.width = `${Math.max(0, percent)}%`;
    timerTextSpan.innerText = timer.toFixed(1);
  }

  function loseLife(reason) {
    if (!gameActive) return;
    if (shieldOn) {   // shield power-up: the mistake is free
      shieldOn = false; ACH.unlock('saved'); answered++;
      messageDiv.innerHTML = `🛡 Shield blocked it! ${reason}`;
      paintPower(); if (checkDailyEnd()) return;
      nextQuestion(); return;
    }
    streak = 0; runMistakes++; answered++;
    lives--;
    updateLivesDisplay();
    combo = 1;
    updateComboDisplay();
    container.classList.add('shake');
    setTimeout(() => container.classList.remove('shake'), 300);
    messageDiv.style.backgroundColor = "#4a0f0f";
    messageDiv.innerHTML = `❌ ${reason}! You lost a life. ${lives} lives left.`;
    setTimeout(() => messageDiv.style.backgroundColor = "", 1200);

    if (lives <= 0) {
      gameOver();
      return;
    }
    if (checkDailyEnd()) return;
    waitingForAnswer = false;
    stopTimer();
    generateQuestion();
    startTimer();
    waitingForAnswer = true;
    expression = "0";
    currentValue = 0;
    updateDisplay();
  }

  function gameOver() {
    gameActive = false; paintPower();
    waitingForAnswer = false;
    stopTimer();
    const overlay = document.createElement('div');
    overlay.className = 'game-overlay';
    overlay.innerHTML = `
      <div class="game-over-text">💀 GAME OVER 💀</div>
      <div class="final-score">⭐ Your score: ${score} | Level: ${level}</div>
      <input type="text" id="playerNameInput" class="name-input" placeholder="Enter your name" maxlength="15">
      <button id="saveScoreBtn" class="save-btn">💾 Save Score</button>
      <button id="overlayRestartBtn" class="restart-overlay-btn">🔥 Play Again 🔥</button>
    `;
    container.style.position = 'relative';
    container.appendChild(overlay);

    const saveBtn = overlay.querySelector('#saveScoreBtn');
    const restartBtn = overlay.querySelector('#overlayRestartBtn');
    const nameInput = overlay.querySelector('#playerNameInput');

    saveBtn.addEventListener('click', () => {
      if (saveBtn.disabled) return;
      let playerName = nameInput.value.trim();
      if (playerName === "") playerName = "Adventurer";
      addScore(playerName, score);
      updateHighScoreDisplay();
      saveBtn.disabled = true;
      saveBtn.innerText = "✓ Saved!";
    });

    restartBtn.addEventListener('click', () => {
      overlay.remove();
      fullReset();
    });
  }

  function handleCorrect() {
    let points = Math.floor(10 + level * 1.5 + (timer * 0.8) + (combo * 2));
    points = Math.max(5, points);
    score += points;
    correctAnswers++;
    streak++; answered++;
    ACH.unlock('first'); if (streak >= 10) ACH.unlock('streak10'); if (streak >= 25) ACH.unlock('streak25');
    if (timer >= 8) ACH.add('quick', 1);
    if (score >= 1000) ACH.unlock('score1000'); if (score >= 5000) ACH.unlock('score5000');
    combo++;
    if (combo > 12) combo = 12;
    updateComboDisplay();

    messageDiv.style.backgroundColor = "#1f5a2e";
    messageDiv.innerHTML = `✅ Correct! +${points} (Combo x${combo-1}) 🔥`;
    setTimeout(() => messageDiv.style.backgroundColor = "", 800);

    let newLevel = 1 + Math.floor(correctAnswers / 3);
    if (newLevel > level) {
      level = newLevel;
      messageDiv.innerHTML += ` 🎉 Level ${level}! 🎉`;
      container.style.borderColor = "#ffaa44";
      setTimeout(() => container.style.borderColor = "#ff5e3a", 300);
    }
    if (level >= 10) ACH.unlock('level10');
    if (streak % STREAK_FOR_POWERUP === 0) {
      const k = awardPower();
      messageDiv.innerHTML += ' · ' + { time: '⏳ +5s', skip: '⏭ Skip', shield: '🛡 Shield' }[k] + ' power-up earned!';
    }
    updateUI();
    if (score > getCurrentHighScore()) {
      updateHighScoreDisplay();
    }
    if (checkDailyEnd()) return;
    waitingForAnswer = false;
    stopTimer();
    generateQuestion();
    startTimer();
    waitingForAnswer = true;
    expression = "0";
    currentValue = 0;
    updateDisplay();
  }

  function generateQuestion() {
    if (mode === 'daily') rnd = mulberry32(dateSeed() * 1000 + qIndex); else rnd = Math.random;
    qIndex++;
    let maxNum = Math.min(25 + level * 6, 250);
    let useDivision = (level >= 4) && (rnd() < 0.25);
    let useMultiplication = (level >= 2) && (rnd() < 0.4);

    let a, b, answer, text;
    if (useDivision && level >= 4) {
      let divisor = Math.floor(rnd() * (Math.min(maxNum/3, 15))) + 2;
      let quotient = Math.floor(rnd() * (Math.min(maxNum/divisor, 15))) + 1;
      a = divisor * quotient;
      b = divisor;
      answer = quotient;
      text = `${a} ÷ ${b} = ?`;
    } else if (useMultiplication) {
      a = Math.floor(rnd() * (Math.min(maxNum/5, 12))) + 2;
      b = Math.floor(rnd() * (Math.min(maxNum/a, 12))) + 2;
      answer = a * b;
      text = `${a} × ${b} = ?`;
    } else {
      let isSubtraction = (rnd() > 0.5);
      if (isSubtraction) {
        a = Math.floor(rnd() * maxNum) + 10;
        b = Math.floor(rnd() * (a - 1)) + 1;
        answer = a - b;
        text = `${a} - ${b} = ?`;
      } else {
        a = Math.floor(rnd() * maxNum) + 1;
        b = Math.floor(rnd() * (maxNum - a + 5)) + 1;
        answer = a + b;
        text = `${a} + ${b} = ?`;
      }
    }
    currentQuestion = { text, answer };
    questionEl.innerText = text;
  }

  function updateComboDisplay() {
    comboDisplay.innerHTML = `🔥 Combo: x${combo}`;
    if (combo >= 5) comboDisplay.classList.add('combo-glow');
    else comboDisplay.classList.remove('combo-glow');
  }

  function updateUI() {
    scoreSpan.innerText = score;
    levelSpan.innerText = level;
    correctSpan.innerText = correctAnswers;
    updateHighScoreDisplay();
  }

  function checkAnswer() {
    if (!gameActive || !waitingForAnswer) return;
    let userAnswer = currentValue;
    if (isNaN(userAnswer)) {
      messageDiv.innerHTML = "⚠️ Please enter a valid number!";
      return;
    }
    let correct = currentQuestion.answer;
    if (Math.abs(userAnswer - correct) < 0.001) {
      handleCorrect();
    } else {
      waitingForAnswer = false;
      stopTimer();
      loseLife(`Wrong answer! Correct: ${correct}`);
    }
  }

  function fullReset() {
    gameActive = true;
    answered = 0; qIndex = 0; streak = 0; runMistakes = 0; shieldOn = false; powerups = { time: 0, skip: 0, shield: 0 };
    lives = mode === 'daily' ? 3 : 5;
    score = 0;
    level = 1;
    correctAnswers = 0;
    combo = 1;
    updateLivesDisplay();
    updateComboDisplay();
    updateUI();
    generateQuestion();
    waitingForAnswer = false;
    stopTimer();
    startTimer();
    waitingForAnswer = true;
    expression = "0";
    currentValue = 0;
    updateDisplay();
    messageDiv.innerHTML = mode === 'daily' ? `📅 Daily Challenge: ${DAILY_Q} questions, 3 lives. Same questions for everyone today!` : "🔥 New game! You have 5 lives. 🔥";
    paintPower();
    messageDiv.style.backgroundColor = "";
    container.classList.remove('shake');
  }

  // Calculator logic
  function evaluateExpression(expr) {
    try {
      const tokens = expr.replace(/×/g, '*').replace(/÷/g, '/').match(/\d+\.?\d*|\.\d+|[-+*/]|\S/g) || [];
      let i = 0;
      const unary = () => {
        if (tokens[i] === '-') { i++; return -unary(); }
        if (tokens[i] === '+') { i++; return unary(); }
        const t = tokens[i++];
        if (t === undefined || !/^(\d|\.\d)/.test(t)) throw 0;
        return parseFloat(t);
      };
      const term = () => {
        let v = unary();
        while (tokens[i] === '*' || tokens[i] === '/') v = tokens[i++] === '*' ? v * unary() : v / unary();
        return v;
      };
      const sum = () => {
        let v = term();
        while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + term() : v - term();
        return v;
      };
      const result = sum();
      if (i !== tokens.length) throw 0;
      return isFinite(result) ? result : NaN;
    } catch(e) { return NaN; }
  }

  function updateExpression(newExpr) {
    expression = newExpr;
    if (expression === "") expression = "0";
    let evaluated = evaluateExpression(expression);
    if (!isNaN(evaluated) && isFinite(evaluated)) currentValue = evaluated;
    else currentValue = 0;
    updateDisplay();
  }

  function updateDisplay() {
    calcDisplay.innerText = expression.length > 28 ? expression.slice(0,26)+"…" : expression;
  }

  // Button bindings
  function initButtons() {
    document.querySelectorAll('.calc-btn[data-value]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!gameActive) return;
        let val = btn.getAttribute('data-value');
        if (expression === "0") expression = val;
        else expression += val;
        updateExpression(expression);
      });
    });
    document.querySelectorAll('.calc-btn[data-op]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!gameActive) return;
        let op = btn.getAttribute('data-op');
        let last = expression.slice(-1);
        if ("+-*/".includes(last)) expression = expression.slice(0, -1);
        expression += op;
        updateExpression(expression);
      });
    });
    document.getElementById('clearBtn').addEventListener('click', () => {
      if (!gameActive) return;
      expression = "0";
      updateExpression(expression);
    });
    document.getElementById('clearAllBtn').addEventListener('click', () => {
      if (!gameActive) return;
      expression = "0";
      updateExpression(expression);
    });
    document.getElementById('backspaceBtn').addEventListener('click', () => {
      if (!gameActive) return;
      if (expression.length > 1) expression = expression.slice(0, -1);
      else expression = "0";
      updateExpression(expression);
    });
    document.getElementById('negativeBtn').addEventListener('click', () => {
      if (!gameActive) return;
      let val = currentValue;
      let newVal = -val;
      expression = newVal.toString();
      updateExpression(expression);
    });
    document.getElementById('equalsBtn').addEventListener('click', () => {
      if (!gameActive) return;
      checkAnswer();
    });
  }

  function initKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (!gameActive || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const k = e.key;
      if (k === 't' || k === 'T') { usePower('time'); return; }
      if (k === 's' || k === 'S') { usePower('skip'); return; }
      if (k === 'h' || k === 'H') { usePower('shield'); return; }
      let sel = null;
      if (/^[0-9]$/.test(k)) sel = `.calc-btn[data-value="${k}"]`;
      else if (k === '+' || k === '-' || k === '*' || k === '/') sel = `.calc-btn[data-op="${k}"]`;
      else if (k === 'Enter' || k === '=') sel = '#equalsBtn';
      else if (k === 'Backspace') sel = '#backspaceBtn';
      else if (k === 'Escape' || k === 'Delete') sel = '#clearBtn';
      if (!sel) return;
      const btn = document.querySelector(sel);
      if (btn) { e.preventDefault(); btn.click(); }
    });
  }
  function init() {
    loadScores();
    initButtons();
    initKeyboard();
    document.getElementById('modeClassic').onclick = () => startMode('classic');
    document.getElementById('modeDaily').onclick = () => startMode('daily');
    document.getElementById('btnAch').onclick = () => ACH.openPanel();
    document.getElementById('pwTime').onclick = () => usePower('time');
    document.getElementById('pwSkip').onclick = () => usePower('skip');
    document.getElementById('pwShield').onclick = () => usePower('shield');
    fullReset(); syncModeButtons();
  }
  window.__calc = { startMode, usePower, checkAnswer, ACH, DAILY, dateSeed, readBest, DAILY_Q,
    state: () => ({ mode, lives, score, level, streak, answered, powerups: Object.assign({}, powerups), shieldOn, gameActive, question: currentQuestion.text, answer: currentQuestion.answer, timerEnd }),
    answer: n => { currentValue = n; checkAnswer(); }, awardPower, setStreak: n => { streak = n; } };

  init();
})();
