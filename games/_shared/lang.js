/* English / Arabic switcher shared by the whole site. English is the default; the choice is stored.
   Use: PurrLang([[english, arabic], ...]). Either side may be the page's original text.
   "{}" stands for a changing part (a name, a number). Text not in the list is left as it is. */
window.PurrLang = function (pairs, opts) {
  'use strict';
  let lang = 'en';
  try { lang = localStorage.getItem('purr_lang') === 'ar' ? 'ar' : 'en'; } catch (e) {}
  const norm = s => s.normalize('NFC').replace(/\s+/g, ' ').trim();
  const core = s => s.replace(/^[^\p{L}\p{N}(]+|[^\p{L}\p{N}.!?…:)]+$/gu, '');
  const to = lang === 'ar' ? 1 : 0, from = 1 - to, exact = new Map(), patterns = [];
  for (const p of pairs) {
    const src = norm(p[from]), out = p[to];
    if (src.includes('{}'))
      patterns.push([new RegExp('^' + src.split('{}').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.*?)') + '$'), out]);
    else {
      exact.set(src, out);
      const c = core(src);                                   // also match the text without its emoji
      if (c && c !== src && !exact.has(c)) exact.set(c, core(out));
    }
  }
  function tr(s, depth) {
    const key = norm(s);
    if (!key) return s;
    let out = exact.get(key);
    if (out === undefined) {
      const c = core(key);
      if (c !== key && exact.has(c)) out = key.replace(c, () => exact.get(c));
    }
    if (out === undefined) for (const [re, o] of patterns) {
      const m = key.match(re);
      // a reordering rule must not match its own output, or it would swap the words forever
      if (m && !(/\{\d\}/.test(o) && !m.slice(1).every(x => exact.has(x)))) { let i = 1; out = o.replace(/\{(\d?)\}/g, (x, n) => tr(m[n || i++], 1)); break; }
    }
    if (out === undefined && !depth) {
      const parts = key.split(/( — | · )/);
      if (parts.length > 1) { const t = parts.map(x => tr(x, 1)).join(''); if (t !== key) out = t; }
      else if (/^(— | · )|( —| ·)$/.test(key)) out = key.replace(/[^—·]+/, x => ' ' + tr(x.trim(), 1) + ' ').trim();
    }
    return out === undefined ? s : s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0];
  }
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  function walk(n) {
    if (n.nodeType === 3) { const t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    for (const a of ATTRS) if (n.hasAttribute(a)) { const v = n.getAttribute(a), t = tr(v); if (t !== v) n.setAttribute(a, t); }
    if (n.tagName === 'INPUT' && n.type === 'text' && n.value === n.defaultValue && n.value) n.defaultValue = n.value = tr(n.value);
    n.childNodes.forEach(walk);
  }
  function start() {
    const root = document.documentElement;
    root.lang = lang;
    // keepDir: games designed left-to-right keep their layout; only the words change
    if (!(opts && opts.keepDir)) root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    // in an unmirrored layout, let each line take its own direction so Arabic punctuation lands correctly
    if (lang === 'ar' && opts && opts.keepDir) document.head.appendChild(document.createElement('style')).textContent = 'body *{unicode-bidi:plaintext;letter-spacing:normal!important}';
    document.title = tr(document.title);
    walk(document.body);
    new MutationObserver(list => list.forEach(m => {
      if (m.type === 'childList') m.addedNodes.forEach(walk); else walk(m.target);
    })).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    const b = document.createElement('button');
    b.id = 'purr-lang'; b.type = 'button'; b.textContent = lang === 'ar' ? 'English' : 'العربية';
    b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;padding:6px 12px;border-radius:16px;border:1px solid #fff6;background:#000b;color:#fff;font:14px sans-serif;cursor:pointer';
    b.onclick = e => { e.stopPropagation(); try { localStorage.setItem('purr_lang', lang === 'ar' ? 'en' : 'ar'); } catch (x) {} location.reload(); };
    document.body.appendChild(b);
    // never sit on top of a game's own controls: move to the first free spot
    const SPOTS = [['left', 'bottom'], ['right', 'bottom'], ['left', 'top'], ['right', 'top'], ['left', '45%'], ['right', '45%']];
    const busy = () => {
      const r = b.getBoundingClientRect();
      return [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2], [r.left + r.width / 2, r.top + r.height / 2]]
        .some(([x, y]) => document.elementsFromPoint(x, y).some(el => el !== b && (el.closest('button, a, input, select, textarea, [onclick], [role="button"]') ||
          [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()))));
    };
    function place() {
      for (const [h, v] of SPOTS) {
        b.style.left = b.style.right = b.style.top = b.style.bottom = 'auto';
        b.style[h] = '8px';
        if (v === '45%') b.style.top = v; else b.style[v] = '8px';
        if (!busy()) { b.style.visibility = 'visible'; return; }
      }
      b.style.visibility = 'hidden';                       // every spot is in use on this screen
    }
    place(); addEventListener('resize', place); setInterval(place, 1000);
  }
  if (document.body && document.readyState !== 'loading') start(); else addEventListener('DOMContentLoaded', start);
  // text that games draw on a canvas
  const C = window.CanvasRenderingContext2D;
  const memo = new Map();
  if (C && lang === 'ar') for (const fn of ['fillText', 'strokeText', 'measureText']) {
    const f = C.prototype[fn];
    C.prototype[fn] = function (s, ...rest) {          // games redraw every frame, so remember results
      let o = memo.get(s);
      if (o === undefined) { if (memo.size > 2000) memo.clear(); memo.set(s, o = tr(String(s))); }
      if (fn === 'measureText' || !/[\u0600-\u06FF]/.test(o)) return f.call(this, o, ...rest);
      // draw Arabic right-to-left so punctuation lands correctly, without moving the anchor point
      const dir = this.direction, align = this.textAlign;
      if (align === 'start') this.textAlign = dir === 'rtl' ? 'right' : 'left';
      else if (align === 'end') this.textAlign = dir === 'rtl' ? 'left' : 'right';
      this.direction = 'rtl';
      f.call(this, o, ...rest);
      this.direction = dir; this.textAlign = align;
    };
  }
  const api = { lang, t: tr };
  for (const fn of ['alert', 'confirm']) { const f = window[fn].bind(window); window[fn] = s => f(tr(String(s))); }
  return api;
};
