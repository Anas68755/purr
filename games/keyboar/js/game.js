
(function() {
    'use strict';

    // ---- عناصر DOM ----
    const keys = document.querySelectorAll('.key');
    const scoreDisplay = document.getElementById('scoreDisplay');
    const comboDisplay = document.getElementById('comboDisplay');
    const accuracyDisplay = document.getElementById('accuracyDisplay');
    const timerDisplay = document.getElementById('timerDisplay');
    const timerBar = document.getElementById('timerBar');
    const statusMsg = document.getElementById('statusMsg');
    const starsDisplay = document.getElementById('starsDisplay');
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
    const hall1 = document.getElementById('hall1');
    const hall2 = document.getElementById('hall2');
    const hall3 = document.getElementById('hall3');
    const diffBtns = document.querySelectorAll('.diff-btn[data-diff]');
    const styleBtns = document.querySelectorAll('.style-btn');

    // ---- حالة اللعبة ----
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let totalClicks = 0;
    let correctClicks = 0;
    let isPlaying = false;
    let isWaitingForClick = false;
    let activeKey = null;
    let gameTimer = null;
    let roundTimeout = null;
    let timeLeft = 30;
    let maxTime = 30;
    let difficulty = 'medium';
    let lightStyle = 'glow';

    // ---- new: modes, lives, special keys, daily challenge, achievements ----
    const DAILY_KEYS = 25, DAILY_TIME = 45;
    const livesStat = document.getElementById('livesStat'), livesDisplay = document.getElementById('livesDisplay');
    let mode = 'classic', lives = 1, hits = 0, qIndex = 0, resolved = 0, lightAt = 0, special = null, runLost = 0;
    let rnd = Math.random;
    function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function dateSeed() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
    const SPECIAL_ICON = { gold: ['item551', '💎'], ice: ['item601', '❄️'], bomb: ['bomb', '💣'] };
    const ACH_LIST = [
        { id: 'first', name: 'أول ضغطة', desc: 'اضغط زراً مضيئاً', icon: 'item4' },
        { id: 'combo10', name: 'سلسلة ١٠', desc: '١٠ ضغطات صحيحة متتالية', icon: 'campfire' },
        { id: 'combo25', name: 'لا يُوقَف', desc: '٢٥ ضغطة متتالية', icon: 'item611' },
        { id: 'score50', name: 'خمسون', desc: 'اجمع ٥٠ نقطة في لعبة', icon: 'pile.of.coins' },
        { id: 'score100', name: 'مئة', desc: 'اجمع ١٠٠ نقطة في لعبة', icon: 'item551' },
        { id: 'sharp', name: 'دقة عالية', desc: 'دقة ٩٥٪ أو أكثر (٣٠ ضغطة على الأقل)', icon: 'item199' },
        { id: 'gold', name: 'صيد ثمين', desc: 'اضغط مفتاحاً ذهبياً', icon: 'gold.coin' },
        { id: 'ice', name: 'وقت إضافي', desc: 'اضغط مفتاحاً جليدياً', icon: 'item601' },
        { id: 'bomb10', name: 'خبير متفجرات', desc: 'تجنّب ١٠ قنابل', icon: 'bomb', goal: 10 },
        { id: 'reflex', name: 'ردّ فعل البرق', desc: '٢٠ ضغطة أسرع من ٢٥٠ مللي ثانية', icon: 'bolt', goal: 20 },
        { id: 'expert30', name: 'نخبة الخبراء', desc: '٣٠ نقطة في مستوى خبير', icon: 'skull' },
        { id: 'daily', name: 'متحدي اليوم', desc: 'أكمل تحدي اليوم', icon: 'compass' },
        { id: 'perfect', name: 'بلا أخطاء', desc: 'أكمل تحدي اليوم بلا خسارة روح', icon: 'trophy' },
        { id: 'streak7', name: 'وفيّ', desc: 'أكمل تحدي اليوم ٧ أيام متتالية', icon: 'gift1', secret: true },
    ];
    const ACH = window.Achievements ? Achievements.create({ game: 'keyboar', title: 'الإنجازات', unlockedLabel: 'إنجاز جديد', secretLabel: 'إنجاز سري', list: ACH_LIST }) : { unlock() {}, set() {}, add() {}, has() { return false; }, openPanel() {} };
    const DAILY = window.Achievements ? Achievements.daily('keyboar') : { streak: 1, claimable: false, reward() { return false; } };
    const dailyKey = () => 'keyboarDaily:' + dateSeed();
    const readDailyBest = () => { try { return parseInt(localStorage.getItem(dailyKey()) || '0', 10) || 0; } catch (e) { return 0; } };
    function syncModeUI() {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
        livesStat.style.display = mode === 'classic' ? 'none' : '';
        const b = readDailyBest(); document.getElementById('modeDailyBtn').textContent = '📅 تحدي اليوم' + (b ? ' · ' + b : '');
        timerDisplay.textContent = mode === 'daily' ? DAILY_TIME : DIFFICULTY[difficulty].time;
    }
    function clearSpecial() {
        if (activeKey) { activeKey.classList.remove('sp-gold', 'sp-ice', 'sp-bomb'); const bd = activeKey.querySelector('.badge'); if (bd) bd.remove(); }
        special = null;
    }
    function pickSpecial() {
        if (hits < 4) return null;
        const r = rnd();
        return r < 0.10 ? 'gold' : r < 0.18 ? 'ice' : r < 0.27 ? 'bomb' : null;
    }
    function setLives(n) { lives = n; livesDisplay.textContent = n; }
    function loseLife(msg) {
        runLost++; combo = 0; comboDisplay.textContent = '0';
        setLives(lives - 1);
        statusMsg.textContent = msg; statusMsg.className = 'fail';
        if (lives <= 0) { endGame(false); return true; }
        return false;
    }
    // returns true when the Daily run is over
    function afterRound() {
        resolved++;
        if (mode === 'daily' && resolved >= DAILY_KEYS) { endGame(true, true); return true; }
        return false;
    }

    // ---- إعدادات الصعوبة ----
    const DIFFICULTY = {
        easy: { time: 40, baseSpeed: 1600, minSpeed: 600, decrease: 40 },
        medium: { time: 30, baseSpeed: 1300, minSpeed: 450, decrease: 50 },
        hard: { time: 20, baseSpeed: 900, minSpeed: 300, decrease: 60 },
        expert: { time: 15, baseSpeed: 600, minSpeed: 200, decrease: 70 }
    };

    // ---- أنماط الإضاءة ----
    const STYLES = {
        glow: 'active-glow',
        neon: 'active-neon',
        rainbow: 'active-rainbow'
    };

    // ---- أفضل النتائج ----
    let bestScores = [];
    try {
        const saved = JSON.parse(localStorage.getItem('neonKeyBestScores'));
        if (Array.isArray(saved)) bestScores = saved.filter(n => Number.isFinite(n));
    } catch (e) { /* corrupt or blocked storage: start fresh */ }

    // ---- تحديث لوحة الشرف ----
    function updateHallOfFame() {
        const sorted = [...bestScores].sort((a, b) => b - a);
        hall1.textContent = sorted[0] || '--';
        hall2.textContent = sorted[1] || '--';
        hall3.textContent = sorted[2] || '--';
    }
    updateHallOfFame();

    // ---- دالة حفظ النتيجة ----
    function saveScore(score) {
        bestScores.push(score);
        bestScores.sort((a, b) => b - a);
        if (bestScores.length > 3) bestScores = bestScores.slice(0, 3);
        try { localStorage.setItem('neonKeyBestScores', JSON.stringify(bestScores)); } catch (e) {}
        updateHallOfFame();
    }

    // ---- دالة تحديث النجوم ----
    function updateStars(score) {
        const stars = starsDisplay.querySelectorAll('span');
        let count = 0;
        if (score >= 10) count = 3;
        else if (score >= 5) count = 2;
        else if (score >= 1) count = 1;

        stars.forEach((s, i) => {
            s.className = i < count ? 'on' : 'off';
        });
    }

    // ---- دالة اختيار زر عشوائي ----
    function getRandomKey() {
        const allKeys = Array.from(keys);
        const available = allKeys.filter(k => k !== activeKey);
        return available[Math.floor(rnd() * available.length)];
    }

    // ---- دالة إضاءة زر ----
    function lightUpKey() {
        if (activeKey) {
            activeKey.classList.remove(STYLES[lightStyle]);
            clearSpecial();
        }
        rnd = mode === 'daily' ? mulberry32(dateSeed() * 1000 + qIndex) : Math.random;
        qIndex++;

        const newKey = getRandomKey();
        activeKey = newKey;
        newKey.classList.add(STYLES[lightStyle]);
        special = pickSpecial();
        if (special) {
            newKey.classList.add('sp-' + special);
            const [n, fb] = SPECIAL_ICON[special], bd = document.createElement('span'); bd.className = 'badge';
            bd.innerHTML = (window.PX && PX.has(n)) ? PX.html(n, 22) : fb; newKey.appendChild(bd);
        }

        statusMsg.textContent = special === 'bomb' ? `💣 قنبلة على ${newKey.dataset.key}! لا تضغطها` : `🔆 اضغط على: ${newKey.dataset.key}${special === 'gold' ? ' 💎' : special === 'ice' ? ' ❄️' : ''}`;
        statusMsg.className = 'waiting';
        isWaitingForClick = true; lightAt = performance.now();

        const diff = DIFFICULTY[difficulty];
        const timeLeft = Math.max(diff.minSpeed, diff.baseSpeed - (hits * diff.decrease));

        if (roundTimeout) clearTimeout(roundTimeout);
        roundTimeout = setTimeout(() => {
            if (!(isPlaying && isWaitingForClick)) return;
            if (special === 'bomb') handleBombDodged(); else handleMiss();
        }, special === 'bomb' ? Math.max(700, timeLeft) : timeLeft);
    }
    function handleBombDodged() {
        isWaitingForClick = false;
        hits++; score++; combo++; if (combo > maxCombo) maxCombo = combo;
        scoreDisplay.textContent = score; comboDisplay.textContent = combo;
        ACH.add('bomb10', 1);
        statusMsg.textContent = '💣 تجنبت القنبلة! +1'; statusMsg.className = 'success';
        clearSpecial(); if (activeKey) activeKey.classList.remove(STYLES[lightStyle]);
        if (afterRound()) return;
        setTimeout(() => { if (isPlaying && timeLeft > 0) lightUpKey(); }, 250);
    }
    function handleBombHit(keyElement) {
        isWaitingForClick = false; if (roundTimeout) clearTimeout(roundTimeout);
        keyElement.classList.remove(STYLES[lightStyle]); clearSpecial();
        if (mode === 'classic') { combo = 0; comboDisplay.textContent = '0'; statusMsg.textContent = `💥 ضغطت على القنبلة! النقاط: ${score}`; statusMsg.className = 'fail'; endGame(false); return; }
        if (loseLife('💥 ضغطت على القنبلة!')) return;
        if (afterRound()) return;
        setTimeout(() => { if (isPlaying && timeLeft > 0) lightUpKey(); }, 450);
    }

    // ---- دالة إنشاء انفجار نيون ----
    function createBurst(x, y) {
        const burst = document.createElement('div');
        burst.className = 'neon-burst';
        const size = 40 + Math.random() * 60;
        burst.style.width = size + 'px';
        burst.style.height = size + 'px';
        burst.style.left = (x - size/2) + 'px';
        burst.style.top = (y - size/2) + 'px';
        document.body.appendChild(burst);
        setTimeout(() => burst.remove(), 700);
    }

    // ---- دالة النجاح ----
    function handleSuccess(keyElement, event) {
        if (!isPlaying || !isWaitingForClick || keyElement !== activeKey) return;

        if (special === 'bomb') { handleBombHit(keyElement); return; }
        isWaitingForClick = false;
        if (roundTimeout) clearTimeout(roundTimeout);

        keyElement.classList.remove(STYLES[lightStyle]);

        const rt = performance.now() - lightAt, kind = special, mult = 1 + Math.floor(combo / 5);
        clearSpecial();
        hits++;
        score += mult + (kind === 'gold' ? 5 : 0);
        combo++;
        if (combo > maxCombo) maxCombo = combo;
        totalClicks++;
        correctClicks++;
        ACH.unlock('first'); if (combo >= 10) ACH.unlock('combo10'); if (combo >= 25) ACH.unlock('combo25');
        if (score >= 50) ACH.unlock('score50'); if (score >= 100) ACH.unlock('score100');
        if (rt < 250) ACH.add('reflex', 1);
        if (kind === 'gold') ACH.unlock('gold');
        if (kind === 'ice') { ACH.unlock('ice'); timeLeft = Math.min(timeLeft + 3, maxTime + 6); timerDisplay.textContent = timeLeft; timerBar.style.width = Math.min(100, timeLeft / maxTime * 100) + '%'; }

        scoreDisplay.textContent = score;
        comboDisplay.textContent = combo;
        accuracyDisplay.textContent = Math.round((correctClicks / totalClicks) * 100) + '%';

        keyElement.classList.add('hit');
        setTimeout(() => keyElement.classList.remove('hit'), 300);

        if (event) {
            createBurst(event.clientX || event.pageX, event.clientY || event.pageY);
        }

        if (kind === 'gold') {
            statusMsg.textContent = `💎 مفتاح ذهبي! +${mult + 5}`; statusMsg.className = 'combo';
        } else if (kind === 'ice') {
            statusMsg.textContent = '❄️ +٣ ثوانٍ!'; statusMsg.className = 'success';
        } else if (combo >= 3) {
            statusMsg.textContent = `🔥 سلسلة ${combo}! ×${mult} (+${mult})`;
            statusMsg.className = 'combo';
        } else {
            statusMsg.textContent = `✅ صحيح! (${score})`;
            statusMsg.className = 'success';
        }

        if (afterRound()) return;
        setTimeout(() => {
            if (isPlaying && timeLeft > 0) {
                lightUpKey();
            }
        }, 250);
    }

    // ---- دالة الفشل ----
    function handleMiss() {
        if (!isPlaying) return;
        isWaitingForClick = false;
        if (activeKey) {
            activeKey.classList.remove(STYLES[lightStyle]);
        }
        clearSpecial();
        combo = 0;
        comboDisplay.textContent = '0';
        if (mode === 'classic') {
            statusMsg.textContent = `❌ فاتك الزر! النقاط: ${score}`;
            statusMsg.className = 'fail';
            endGame(false);
            return;
        }
        if (loseLife('❌ فاتك الزر!')) return;
        if (afterRound()) return;
        setTimeout(() => { if (isPlaying && timeLeft > 0) lightUpKey(); }, 450);
    }

    // ---- دالة الضغط الخطأ ----
    function handleWrongPress(keyElement) {
        if (!isPlaying || !isWaitingForClick) return;
        combo = 0;
        comboDisplay.textContent = '0';
        totalClicks++;
        accuracyDisplay.textContent = Math.round((correctClicks / totalClicks) * 100) + '%';

        keyElement.style.background = 'rgba(255,0,0,0.3)';
        keyElement.style.borderColor = '#ff0000';
        setTimeout(() => {
            keyElement.style.background = '';
            keyElement.style.borderColor = '';
        }, 200);

        statusMsg.textContent = `❌ زر خاطئ! اضغط ${activeKey ? activeKey.dataset.key : '?'}`;
        statusMsg.className = 'fail';
        if (mode !== 'classic') loseLife(`❌ زر خاطئ! اضغط ${activeKey ? activeKey.dataset.key : '?'}`);
    }

    // ---- دالة إنهاء اللعبة ----
    function endGame(win = false, dailyComplete = false) {
        if (!isPlaying) return;
        isPlaying = false;
        isWaitingForClick = false;
        clearSpecial();

        if (roundTimeout) clearTimeout(roundTimeout);
        if (gameTimer) clearInterval(gameTimer);

        if (activeKey) {
            activeKey.classList.remove(STYLES[lightStyle]);
            activeKey = null;
        }

        startBtn.disabled = false;
        startBtn.textContent = '🔄 العب مرة أخرى';

        if (mode !== 'daily' && score > 0) saveScore(score);
        updateStars(score);
        if (totalClicks >= 30 && correctClicks / totalClicks >= 0.95) ACH.unlock('sharp');
        if (difficulty === 'expert' && score >= 30) ACH.unlock('expert30');
        if (mode === 'daily') {
            const prev = readDailyBest();
            if (score > prev) { try { localStorage.setItem(dailyKey(), String(score)); } catch (e) {} }
            if (dailyComplete) {
                ACH.unlock('daily'); if (runLost === 0) ACH.unlock('perfect');
                if (DAILY.claimable) { DAILY.reward(); if (DAILY.streak >= 7) ACH.unlock('streak7'); }
                statusMsg.textContent = `📅 اكتمل تحدي اليوم! النقاط: ${score} (الأفضل: ${Math.max(prev, score)}) · 🔥 ${DAILY.streak} يوم`;
                statusMsg.className = 'success'; syncModeUI(); return;
            }
            syncModeUI();
        }
        if (win) {
            statusMsg.textContent = `🎉 انتهى الوقت! النقاط: ${score} 🎉`;
            statusMsg.className = 'success';
        }
    }

    // ---- دالة بدء اللعبة ----
    function startGame() {
        if (isPlaying) return;

        score = 0;
        combo = 0;
        maxCombo = 0;
        totalClicks = 0;
        correctClicks = 0;
        hits = 0; qIndex = 0; resolved = 0; runLost = 0; special = null;
        setLives(mode === 'classic' ? 1 : 3);

        const diff = DIFFICULTY[difficulty];
        maxTime = mode === 'daily' ? DAILY_TIME : diff.time;
        timeLeft = maxTime;

        scoreDisplay.textContent = '0';
        comboDisplay.textContent = '0';
        accuracyDisplay.textContent = '0%';
        timerDisplay.textContent = maxTime;
        timerBar.style.width = '100%';
        timerBar.style.background = 'linear-gradient(90deg, #2efcff, #ff00cc)';

        if (activeKey) {
            activeKey.classList.remove(STYLES[lightStyle]);
            clearSpecial();
            activeKey = null;
        }
        if (roundTimeout) clearTimeout(roundTimeout);

        isPlaying = true;
        isWaitingForClick = false;

        startBtn.disabled = true;
        startBtn.textContent = '⏳ جاري اللعب...';

        statusMsg.textContent = '🎯 استعد...';
        statusMsg.className = '';

        starsDisplay.querySelectorAll('span').forEach(s => s.className = 'off');

        gameTimer = setInterval(() => {
            timeLeft--;
            timerDisplay.textContent = timeLeft;
            timerBar.style.width = (timeLeft / maxTime * 100) + '%';

            if (timeLeft <= 5) {
                timerBar.style.background = 'linear-gradient(90deg, #ff6b6b, #ff00cc)';
            }

            if (timeLeft <= 0) {
                clearInterval(gameTimer);
                endGame(true);
            }
        }, 1000);

        setTimeout(() => {
            if (isPlaying) {
                lightUpKey();
            }
        }, 500);
    }

    // ---- دالة إعادة التعيين ----
    function resetGame() {
        isPlaying = false;
        isWaitingForClick = false;

        if (roundTimeout) clearTimeout(roundTimeout);
        if (gameTimer) clearInterval(gameTimer);

        if (activeKey) {
            activeKey.classList.remove(STYLES[lightStyle]);
            clearSpecial();
            activeKey = null;
        }

        score = 0;
        combo = 0;
        maxCombo = 0;
        totalClicks = 0;
        correctClicks = 0;
        hits = 0; qIndex = 0; resolved = 0; runLost = 0; special = null;
        setLives(mode === 'classic' ? 1 : 3);

        const diff = DIFFICULTY[difficulty];
        maxTime = mode === 'daily' ? DAILY_TIME : diff.time;
        timeLeft = maxTime;

        scoreDisplay.textContent = '0';
        comboDisplay.textContent = '0';
        accuracyDisplay.textContent = '0%';
        timerDisplay.textContent = maxTime;
        timerBar.style.width = '100%';
        timerBar.style.background = 'linear-gradient(90deg, #2efcff, #ff00cc)';

        startBtn.disabled = false;
        startBtn.textContent = '🚀 بدء اللعبة';

        statusMsg.textContent = '🔄 تم إعادة التعيين';
        statusMsg.className = '';

        starsDisplay.querySelectorAll('span').forEach(s => s.className = 'off');

        keys.forEach(k => {
            k.style.background = '';
            k.style.borderColor = '';
            k.style.transform = '';
            k.classList.remove(STYLES[lightStyle], 'hit');
        });

        updateHallOfFame();
    }

    // ---- مستمعات الأحداث ----
    keys.forEach(key => {
        key.addEventListener('click', function(e) {
            if (!isPlaying) {
                statusMsg.textContent = '⚠️ اضغط "بدء" أولاً!';
                statusMsg.className = 'fail';
                return;
            }

            if (this === activeKey && isWaitingForClick) {
                handleSuccess(this, e);
            } else if (isWaitingForClick) {
                handleWrongPress(this);
            }
        });
    });

    document.addEventListener('keydown', function(e) {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const keyChar = e.key.toUpperCase();
        if (keyChar.length === 1 && keyChar >= 'A' && keyChar <= 'Z') {
            const keyElement = document.querySelector(`.key[data-key="${keyChar}"]`);
            if (keyElement) {
                keyElement.click();
                keyElement.style.transform = 'scale(0.9)';
                setTimeout(() => keyElement.style.transform = '', 100);
            }
        }
    });

    // ---- مستويات الصعوبة ----
    diffBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            if (isPlaying) return;
            diffBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            difficulty = this.dataset.diff;
            const diff = DIFFICULTY[difficulty];
            timerDisplay.textContent = diff.time;
            timerBar.style.width = '100%';
            resetGame();
        });
    });

    // ---- أنماط الإضاءة ----
    styleBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            styleBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            lightStyle = this.dataset.style;
            if (activeKey) {
                activeKey.classList.remove('active-glow', 'active-neon', 'active-rainbow');
                activeKey.classList.add(STYLES[lightStyle]);
            }
        });
    });

    startBtn.addEventListener('click', startGame);
    resetBtn.addEventListener('click', resetGame);
    document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', function () {
        if (isPlaying) return;
        mode = this.dataset.mode; resetGame(); syncModeUI();
    }));
    document.getElementById('achBtn').addEventListener('click', () => ACH.openPanel());
    syncModeUI();
    window.__keyboar = { startGame, resetGame, ACH, DAILY, get state() { return { mode, lives, score, combo, hits, isPlaying, special, resolved, qIndex, timeLeft, activeKey: activeKey && activeKey.dataset.key }; },
        press: k => document.querySelector('.key[data-key="' + k + '"]').click(), setMode: m => { mode = m; resetGame(); syncModeUI(); }, readDailyBest,
        forceSpecial: s => { special = s; }, DAILY_KEYS };

    const diff = DIFFICULTY[difficulty];
    timerDisplay.textContent = diff.time;
    timerBar.style.width = '100%';

})();
