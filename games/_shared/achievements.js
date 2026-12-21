/*! achievements.js — shared achievements + daily streak for the games in this repo.
 *
 *  <script src="../_shared/px-icons.js"></script>      (optional: pixel icons; falls back to the text in `icon`)
 *  <script src="../_shared/achievements.js"></script>
 *
 *  const A = Achievements.create({
 *    game: 'crown',                       // storage key: localStorage['ach:crown']
 *    title: 'Achievements',
 *    list: [ { id:'first', name:'First Blood', desc:'Defeat an enemy', icon:'item4' },
 *            { id:'rich',  name:'Hoarder', desc:'Hold 500 gold', icon:'pile.of.coins', goal:500 } ],   // goal => progress bar
 *  });
 *  A.unlock('first');   A.set('rich', gold);   A.add('kills', 1);   A.has('first');   A.count();   A.openPanel();
 *
 *  const d = Achievements.daily('purr');   // { streak, day, claimable, reward(): marks as claimed, nextIn }
 *  Everything is stored in localStorage and fails soft when storage is unavailable.
 */
(function () {
  'use strict';
  var LS = null; try { LS = window.localStorage; LS.getItem('x'); } catch (e) { LS = null; }
  var mem = {};
  function read(k) { try { var s = LS ? LS.getItem(k) : mem[k]; return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function write(k, v) { try { var s = JSON.stringify(v); if (LS) LS.setItem(k, s); else mem[k] = s; } catch (e) { mem[k] = JSON.stringify(v); } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var st = document.createElement('style');
    st.textContent =
      '.ach-toast-wrap{position:fixed;left:0;right:0;top:calc(10px + env(safe-area-inset-top,0px));display:flex;flex-direction:column;align-items:center;gap:8px;z-index:99999;pointer-events:none}' +
      '.ach-toast{display:flex;align-items:center;gap:10px;max-width:92vw;padding:9px 14px 9px 10px;background:#1b1630;color:#fff;border:3px solid #f6c945;box-shadow:0 4px 0 #0008,0 0 18px #f6c94555;font:600 13px/1.25 system-ui,sans-serif;transform:translateY(-140%);opacity:0;transition:transform .35s cubic-bezier(.2,1.3,.4,1),opacity .25s}' +
      '.ach-toast.on{transform:none;opacity:1}.ach-toast .ai{font-size:30px;min-width:30px;text-align:center}.ach-toast small{display:block;color:#f6c945;font-size:10px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:2px}.ach-toast b{display:block;font-size:14px}.ach-toast span.d{opacity:.75;font-weight:400;font-size:12px}' +
      '.ach-panel{position:fixed;inset:0;z-index:99998;display:none;align-items:center;justify-content:center;background:#000a;padding:12px}.ach-panel.on{display:flex}' +
      '.ach-box{width:min(560px,100%);max-height:88vh;display:flex;flex-direction:column;background:#1b1630;color:#fff;border:3px solid #f6c945;box-shadow:0 8px 0 #0008;font:14px/1.3 system-ui,sans-serif}' +
      '.ach-head{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:2px solid #f6c94555}.ach-head h3{margin:0;font-size:15px;color:#f6c945}.ach-head button{font:inherit;color:#fff;background:#2c2350;border:2px solid #f6c945;padding:5px 12px;cursor:pointer}' +
      '.ach-bar{height:6px;background:#0007;margin:0 14px 8px}.ach-bar i{display:block;height:100%;background:#f6c945}' +
      '.ach-list{overflow:auto;padding:4px 10px 12px;display:grid;gap:6px}' +
      '.ach-row{display:flex;gap:10px;align-items:center;padding:8px 10px;background:#2a2148;border:2px solid #3b3166}.ach-row.done{border-color:#f6c945;background:#33285a}.ach-row.lock .ai{filter:grayscale(1) brightness(.55)}.ach-row.lock .n,.ach-row.lock .d{opacity:.6}' +
      '.ach-row .ai{font-size:28px;min-width:28px;text-align:center}.ach-row .n{font-weight:700}.ach-row .d{font-size:12px;opacity:.8}.ach-row .p{margin-top:4px;height:5px;background:#0007}.ach-row .p i{display:block;height:100%;background:#7be07b}.ach-row .t{margin-left:auto;font-size:11px;opacity:.7;white-space:nowrap}';
    document.head.appendChild(st);
  }
  function icon(ic, size) {
    if (window.PX && PX.has && PX.has(ic)) return PX.html(ic, size || 28);
    return esc(ic || '★');
  }

  function create(opts) {
    css();
    var key = 'ach:' + opts.game, byId = {};
    opts.list.forEach(function (a) { byId[a.id] = a; });
    var st = read(key) || { done: {}, prog: {} };
    var listeners = [], queue = [], showing = false, wrap = null, panel = null;
    function persist() { write(key, st); }
    function toast(a) {
      queue.push(a); if (!showing) next();
    }
    function next() {
      var a = queue.shift(); if (!a) { showing = false; return; }
      showing = true;
      if (!wrap) { wrap = document.createElement('div'); wrap.className = 'ach-toast-wrap'; document.body.appendChild(wrap); }
      var t = document.createElement('div'); t.className = 'ach-toast';
      t.innerHTML = '<div class="ai">' + icon(a.icon, 30) + '</div><div><small>' + esc(opts.unlockedLabel || 'Achievement unlocked') + '</small><b>' + esc(a.name) + '</b><span class="d">' + esc(a.desc || '') + '</span></div>';
      wrap.appendChild(t);
      setTimeout(function () { t.classList.add('on'); }, 30);
      setTimeout(function () { t.classList.remove('on'); }, 3400);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); next(); }, 3800);
    }
    var api = {
      has: function (id) { return !!st.done[id]; },
      get: function (id) { return st.prog[id] || 0; },
      count: function () { return Object.keys(st.done).filter(function (i) { return byId[i]; }).length; },
      total: function () { return opts.list.length; },
      unlock: function (id) {
        var a = byId[id]; if (!a || st.done[id]) return false;
        st.done[id] = Date.now(); if (a.goal) st.prog[id] = a.goal; persist();
        toast(a); listeners.forEach(function (f) { try { f(a); } catch (e) { } }); render(); return true;
      },
      set: function (id, v) {
        var a = byId[id]; if (!a || st.done[id]) return false;
        if (v > (st.prog[id] || 0)) { st.prog[id] = v; persist(); }
        if (a.goal && v >= a.goal) return api.unlock(id);
        return false;
      },
      add: function (id, d) { return api.set(id, (st.prog[id] || 0) + (d === undefined ? 1 : d)); },
      onUnlock: function (f) { listeners.push(f); },
      reset: function () { st = { done: {}, prog: {} }; persist(); render(); },
      openPanel: function () { build(); render(); panel.classList.add('on'); },
      closePanel: function () { if (panel) panel.classList.remove('on'); },
    };
    function build() {
      if (panel) return;
      panel = document.createElement('div'); panel.className = 'ach-panel';
      panel.innerHTML = '<div class="ach-box"><div class="ach-head"><h3></h3><button type="button">✕</button></div><div class="ach-bar"><i></i></div><div class="ach-list"></div></div>';
      panel.addEventListener('click', function (e) { if (e.target === panel) api.closePanel(); });
      panel.querySelector('button').onclick = api.closePanel;
      document.body.appendChild(panel);
    }
    function render() {
      if (!panel) return;
      panel.querySelector('h3').textContent = (opts.title || 'Achievements') + ' — ' + api.count() + '/' + api.total();
      panel.querySelector('.ach-bar i').style.width = (100 * api.count() / Math.max(1, api.total())) + '%';
      panel.querySelector('.ach-list').innerHTML = opts.list.map(function (a) {
        var done = !!st.done[a.id], p = st.prog[a.id] || 0, secret = a.secret && !done;
        return '<div class="ach-row ' + (done ? 'done' : 'lock') + '"><div class="ai">' + icon(secret ? 'lock' : a.icon, 28) + '</div><div style="flex:1"><div class="n">' +
          esc(secret ? '???' : a.name) + '</div><div class="d">' + esc(secret ? (opts.secretLabel || 'Secret achievement') : (a.desc || '')) + '</div>' +
          (a.goal && !done ? '<div class="p"><i style="width:' + Math.min(100, 100 * p / a.goal) + '%"></i></div>' : '') +
          '</div><div class="t">' + (a.goal && !done ? p + ' / ' + a.goal : (done ? '✓' : '')) + '</div></div>';
      }).join('');
    }
    return api;
  }

  /* ---------- daily streak ---------- */
  function dayNum(now) { var d = new Date(now); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  function daily(game, now) {
    var key = 'daily:' + game, st = read(key) || { last: -1, streak: 0, claimed: -1 };
    var today = dayNum(now === undefined ? Date.now() : now);
    if (st.last !== today) {
      st.streak = (st.last === today - 1) ? st.streak + 1 : 1;
      st.last = today; write(key, st);
    }
    return {
      streak: st.streak, day: ((st.streak - 1) % 7) + 1,
      get claimable() { return st.claimed !== today; },   // live: turns false right after reward()
      reward: function () { if (st.claimed === today) return false; st.claimed = today; write(key, st); return true; },
    };
  }

  window.Achievements = { create: create, daily: daily };
})();
