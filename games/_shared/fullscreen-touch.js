/*! fullscreen-touch.js — shared helper: the first tap on a phone/tablet switches the game to fullscreen.
 *  <script src="../_shared/fullscreen-touch.js"></script>
 *  Options on the script tag:  data-lock="portrait" | "landscape"  (ask for an orientation once fullscreen; default: none)
 *                              data-off="true"                      (disable without removing the tag)
 *  Only touch-first devices are affected (primary pointer is a finger); desktop mouse clicks never trigger it.
 *  Browsers only allow fullscreen from a real gesture and iPhone Safari has no page fullscreen API
 *  (there it does nothing; "Add to Home Screen" is the iPhone way). It only ever tries once per page load. */
(function () {
  'use strict';
  var me = document.currentScript;
  if (me && me.getAttribute('data-off') === 'true') return;
  var lock = me && me.getAttribute('data-lock');
  var fingerFirst = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches
                                      : ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  if (!fingerFirst) return;
  function inFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function enter() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!req || inFs()) return;
    var p; try { p = req.call(el, { navigationUI: 'hide' }); } catch (e) { return; }
    Promise.resolve(p).then(function () {
      if (lock && screen.orientation && screen.orientation.lock) return screen.orientation.lock(lock).catch(function () {});
    }).then(function () { window.dispatchEvent(new Event('resize')); }, function () {});
  }
  function first() {
    window.removeEventListener('touchend', first, true); window.removeEventListener('click', first, true);
    enter();
  }
  window.addEventListener('touchend', first, true);   // touch screens accept fullscreen once the finger lifts
  window.addEventListener('click', first, true);      // fallback for browsers that only report a click
  function refit() { setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 150); }
  document.addEventListener('fullscreenchange', refit);
  document.addEventListener('webkitfullscreenchange', refit);
})();
