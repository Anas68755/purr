// Hunter's Mastery: kills of each monster type are kept between runs; each milestone adds damage against it.
(function () {
  const STEPS = [100, 500, 2000], PER = 0.05;                 // +5% per rank, +15% at most
  const ids = new Map();
  const idOf = e => {
    if (!ids.size) for (const [k, d] of Object.entries(Data.ENEMIES)) ids.set(d, k);
    return e && ids.get(e.def);                               // bosses are not in the table
  };
  const kills = id => ((Meta.stats.hunt || {})[id] || 0);
  const rank = n => STEPS.filter(s => n >= s).length;

  const hit = Combat.hitEnemy;
  Combat.hitEnemy = function (e, raw, school, opts) {
    const id = e && e.active && idOf(e), r = id ? rank(kills(id)) : 0;
    return hit.call(this, e, r ? raw * (1 + PER * r) : raw, school, opts);
  };

  const kill = Combat.killEnemy;
  Combat.killEnemy = function (e, school, opts) {
    const id = e && e.active && idOf(e);                      // read before the pool takes it back
    const out = kill.call(this, e, school, opts);
    if (id) {
      const h = Meta.stats.hunt || (Meta.stats.hunt = {});
      h[id] = (h[id] || 0) + 1;
      AS.Save.mark();
    }
    return out;
  };

  const build = UI.buildCodex;
  UI.buildCodex = function () {
    build.apply(this, arguments);
    if (this._codexTab !== 'enemies') return;
    const ar = I18N.lang() === 'ar', cards = this.$('codex-grid').children;
    Object.keys(Data.ENEMIES).forEach((id, i) => {
      if (!cards[i] || !Meta.stats.enemiesSeen[id]) return;
      const n = kills(id), r = rank(n), next = STEPS[r];
      const d = document.createElement('div');
      d.className = 'ds hunt'; d.style.color = 'var(--gold)';
      d.textContent = (ar ? 'إتقان الصيد ' : 'Hunter ') + '●'.repeat(r) + '○'.repeat(3 - r) + ' · ' +
        (next ? n + '/' + next : n) + (r ? (ar ? ' · ضرر +' : ' · damage +') + Math.round(PER * r * 100) + '%' : '');
      cards[i].appendChild(d);
    });
  };
})();
