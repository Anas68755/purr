# Shared pixel icons & touch fullscreen

## `px-icons.js` + `px-icons.png`
1113 pixel icons (16x16) in one atlas, plus automatic "emoji -> pixel icon" skinning.

```html
<script src="../_shared/px-icons.js"></script>
```

* Every **mapped emoji** in page text, and in canvas `fillText('🔥', ...)` when the text is only that emoji, is shown as a pixel icon.
  Unmapped emoji, input values, `<title>`, SVG text and anything inside `.no-pxi` are left alone.
* Per-game overrides: `<script>window.PX_EXTRA = {'🐟':'golden.fish'}</script>` before the library.
* API: `PX.html('crown', 24)` (inline icon), `PX.el(name, size)`, `PX.draw(ctx, name, x, y, size)`, `PX.has(name)`, `PX.names`, `PX.map({...})`.
* Switches on the script tag: `data-auto="false"` (API only), `data-canvas="false"` (no canvas hook).
* Icon names are the file names of the pack (`sword` pack items are numbered, e.g. `item4`, `item199`), plus four custom icons: `bolt`, `drop`, `sparkle`, `trophy`.

Used by: menu, survivor-ar, survivor, purr-clicker, tiktak, clash, keyboar, calc-chall, revolver, bat-in-the-shadows.

## `fullscreen-touch.js`
The first tap on a phone/tablet switches the page to fullscreen (once per page load; never on desktop mouse clicks).
`data-lock="portrait|landscape"` optionally asks for an orientation, `data-off="true"` disables it.
iPhone Safari has no page-fullscreen API, so there it does nothing (use "Add to Home Screen").

Used by: survivor-ar, survivor, voidbreaker, purch, tiktak, echo, bat-in-the-shadows.

## `achievements.js`
Achievements (toast + panel, optional progress goals, secret ones) and a daily-streak helper. Everything lives in `localStorage` (`ach:<game>`, `daily:<game>`).

```js
const A = Achievements.create({ game:'crown', list:[{ id:'first', name:'First Blood', desc:'Defeat an enemy', icon:'item4' },
                                                     { id:'rich', name:'Hoarder', desc:'Hold 500 gold', icon:'pile.of.coins', goal:500 }] });
A.unlock('first'); A.set('rich', gold); A.add('kills'); A.openPanel();
const d = Achievements.daily('purr');   // { streak, day (1-7), claimable (live), reward() }
```
Used by: crown-of-tiny-realms, purr-clicker, calc-chall.

## Credits
Icon pack: supplied by the repo owner (please keep its license file next to the atlas if it has one). Extra tiles: Kenney "Tiny" packs (CC0).
