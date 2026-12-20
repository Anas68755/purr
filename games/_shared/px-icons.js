/*! px-icons.js — shared pixel-icon library for the games in this repo.
 *  1113 icons (16x16) in one atlas (px-icons.png) + automatic "emoji -> pixel icon" skinning.
 *
 *  Use:   <script src="../_shared/px-icons.js"></script>            (anywhere in the page)
 *  API:   PX.html('sword', 24)            -> HTML string of an inline icon (size in px)
 *         PX.el('heart', 16)              -> DOM element
 *         PX.draw(ctx, 'crown', x, y, 32) -> draw on a canvas (top-left corner)
 *         PX.has(name) / PX.names / PX.map({'🍕':'item349'}) to add emoji mappings
 *  Auto:  every mapped emoji in the page text (and in canvas fillText when the text is just that emoji)
 *         is shown as a pixel icon. Opt-out per element with class "no-pxi".
 *         <script src="px-icons.js" data-auto="false"> disables auto-skinning, data-canvas="false" only the canvas part.
 *  Extra: window.PX_EXTRA = {'🍕':'item349'} before loading adds/overrides mappings.
 */
(function () {
  'use strict';
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/[^\/]*$/, '') : '../_shared/';
  var ATLAS = BASE + 'px-icons.png';
  var COLS = 34, ROWS = 33, T = 16;
  var NAMES = 'adrenaline,anchor,ancient.claw.bone,ancient.claws.bone,ancient.fang,ancient.fish.bone,ancient.key,ancient.necklace,ancient.paper,ancient.scale,ancient.skull,ancient.tooth,ancient.unknown.bone,antenna,anvil,arrow.tip,bag,balloon,bamboo,basket,battery2,battery_1,bear.trap,bee,bee.hive,bee.stops,black.pearl.ball,blinded.orc.eye,blood.or.red.paint,bloody.knife,blue.paint,blueprint,bolt,bomb,bone,bone.key,bone.necklace,book,book.and.feather,book2,bow1,bow2,bowl,box,box.of.bullets,box.of.shotgun.bullets,brain,branch,brick,bronze.coin,broom,brown.feather,bucket.of.lava,bucket.of.water,bullet,bullets,butcher.knife,cactus.branch,cactus.fruit,cactus1,cactus2,calculator,campfire,carryable.candle,cauldron,chainsaw,cheese.grinder,chess.castle,chess.elephant,chess.king,chess.queen,chess.soldier,chip5,chlorophyte,chlorophyte.ingot,chrimp2,claws.glove,closed.oyster,clover,coal,coal.ore,compass,cooked.tentacle,cooked_fish1,cotton.plant,crab,crate,credit.card,crossbow.charging.state,crossbow.normal.state,crowbar,crown,crushed.eye,crystal,crystal.ball,cursed.necklace,cyan.paint,damaged.mech.wing,demon.chest.bone,demon.claws,demon.fish,demon.necklace,demon.staff,demon.tail,demon.tail.bone,demon.wing,demon.wing.bone,demon2.eye,demonic.ingot,demonic.knife,demonic.ore,dice,disk,diving.helmet,dollar,domino,drop,drum,dynamite,electric.chip1,electric.chip2,electric.chip3,electric.chip4,electric.plug,electrical.socket,emerald.ore,emerald.paint,empty.bucket,empty.coffee.cup,empty.cup,explorer.bag,fallen.log.with.mushrooms,fang,fire.extinguisher,fish.badge,fish.bone,fishing.bait.hook1,fishing.hook.bait,fishing.hook.bait2,fishing.hook1,fishing.hook2,flame.sword,flint.and.steel.(lighter),flower1,flower10,flower2,flower3,flower4,flower5,flower6,flower7,flower8,flower9,flute,fly.insect,forest.necklace,forest.staff,frog.leg,frozen.knife,frozen.necklace,furious.eye,gift1,gift2,gingerman,gold.coin,gold.dust,gold.necklace,gold.ore,gold.string,golden.beetle,golden.electric.chip1,golden.electric.chip2,golden.electric.chip3,golden.electric.chip4,golden.eye,golden.fish,golden.hazelnut,golden.key,golden.paint,golden.ring,golden.seed,golden.shovel,grabling.hook,grave,green.feather,green.paint,green.string,half.burning.cigar,half.guitar1,half.guitar2,hazelnut,heart,hide,horn,horse.chess,ice.apple,ice.crossbow.charging.state,ice.crossbow.normal.state,ice.necklace,ice.ring,ice.staff,ice.sword,ink,ink.and.feather,iron,iron.coin,iron.key,iron.ore,iron.two.headed.axe,journal,key,kidney,knife,kunai,lantern,leaf1,leaf2,leaf3,letter,lifebuoy,light.bulb,light.staff,lipstick,little.bush,lobster,lock,lockpick.sword,lungs,magazine,mage.hat,mage.hat2,mage.hat3,mage.robe1,mage.robe2,mage.robe3,mage.robe4,magical.ring,meat.fork,mech.wing,mechanical.eye,medkit,microphone,molotov,monster.head,mother.board,mouth.with.tongue,musical.disk,musical.rattle,mythical.feather,nail.paint,ninja.star,normal.blue.eye,normal.brown.eye,normal.green.eye,normal.knife,normal.lime.eye,normal.magnet,normal.yellow.eye,obsidian.knife,ocarina,octopus,octopus.tentacle,old.grave,opened.letter,opened.oyster,orc.eye,oxygen.cylinders,pack.of.money,pan,paper,paperclip,photo,pickaxe,pigeon.head,pile.of.bones,pile.of.coins,pill,pine,pink.paint,pipe,piranha,piranha2,pizza.slicer,plate,pliers,pocket,poison.dagger,poison.vine,poo,pumpkin,quest.icon,rail,railcart,ram.chip,real.heart,red.feather,red.gloves,red.key,red.paint,resistor1,resistor_2,rope,ruby.necklace,ruby.ring,ruby.shovel,ruby.staff,samurai.sword,sand,sand.watch,santa.hat,scissors,screw,sd.card,sea.shell,seeds,shark.fin,shark.head.sword,shark.tail,shark1,shark2,shark3,sharp.tooth,sharp.tooth.knife,sharpened.bone,shotgun,shotgun.bullet1,shotgun.bullet2,shotgun.bullets1,shotgun.bullets2,shrimp,silver.coin,silver.ingot,skull,skull.badge,skull.staff,slime.ball,slingshot,small.bag,snake,sound.piece,sparkle,spider,spoon,squid,staff,star.staff,stick,stomach,stone.grinder,stone.necklace,stone.spear,string,suitcase,surgical.knife,switch.button,tape,tape.player,tongs,tongue,toolbox,tooth,toothbrush,torch,trophy,turtle,turtle.shell,umbrella,venom,video.tape,void.ingot,watch,water.flower,wheel,white.fish,winter.gloves,winter.hat,wolf.head,wood.planks,wooden.grinder,wooden.raft,wooden.shovel,worm,worm.on.fishing.hook,wrench,yellow.pain,item1,item2,item3,item4,item5,item6,item7,item8,item9,item10,item11,item12,item13,item16,item18,item19,item20,item21,item22,item23,item24,item25,item26,item27,item28,item29,item30,item31,item32,item33,item34,item35,item36,item37,item38,item39,item40,item41,item42,item43,item44,item45,item46,item47,item48,item49,item50,item51,item52,item53,item54,item55,item56,item57,item58,item59,item60,item61,item62,item63,item64,item65,item66,item67,item68,item69,item70,item71,item72,item73,item74,item75,item76,item77,item79,item81,item82,item83,item84,item85,item86,item87,item88,item89,item90,item91,item92,item93,item94,item95,item96,item97,item98,item99,item100,item101,item102,item103,item104,item105,item106,item107,item108,item109,item110,item111,item112,item113,item114,item115,item116,item117,item118,item119,item120,item121,item122,item123,item124,item125,item126,item127,item128,item129,item130,item131,item132,item133,item134,item135,item136,item137,item138,item139,item140,item141,item142,item143,item144,item145,item146,item153,item154,item155,item156,item157,item158,item159,item160,item161,item162,item163,item164,item165,item166,item167,item168,item169,item170,item171,item172,item173,item174,item175,item176,item177,item178,item179,item180,item181,item182,item183,item184,item185,item186,item187,item188,item189,item190,item191,item192,item193,item194,item195,item196,item197,item198,item199,item200,item201,item202,item203,item204,item205,item206,item207,item208,item209,item210,item211,item212,item213,item214,item215,item216,item217,item218,item219,item220,item221,item222,item223,item224,item225,item226,item227,item228,item229,item230,item231,item232,item233,item234,item235,item236,item237,item238,item239,item240,item241,item242,item243,item244,item245,item246,item247,item248,item249,item250,item251,item252,item253,item254,item255,item256,item257,item258,item259,item260,item261,item262,item263,item264,item265,item266,item267,item268,item269,item270,item271,item272,item273,item274,item275,item276,item277,item278,item279,item280,item281,item282,item283,item284,item285,item286,item287,item288,item289,item290,item291,item292,item293,item294,item295,item296,item297,item298,item299,item300,item301,item302,item303,item304,item305,item306,item307,item308,item309,item310,item311,item312,item313,item314,item315,item316,item317,item318,item319,item320,item321,item322,item323,item324,item325,item326,item327,item328,item329,item330,item331,item332,item333,item334,item335,item336,item337,item338,item339,item340,item341,item342,item343,item344,item345,item346,item347,item348,item349,item350,item351,item352,item353,item354,item355,item356,item357,item358,item359,item360,item361,item362,item363,item364,item365,item366,item367,item368,item369,item370,item371,item372,item373,item374,item375,item376,item377,item378,item379,item380,item381,item382,item383,item384,item385,item386,item387,item388,item389,item390,item391,item392,item393,item394,item395,item396,item397,item398,item399,item400,item401,item402,item403,item404,item405,item406,item407,item408,item409,item410,item411,item412,item413,item414,item415,item416,item417,item418,item419,item420,item421,item422,item423,item424,item425,item426,item427,item428,item429,item430,item431,item432,item433,item434,item435,item436,item437,item438,item439,item440,item441,item442,item443,item444,item445,item446,item447,item448,item449,item450,item451,item452,item453,item454,item455,item456,item457,item458,item459,item460,item461,item462,item463,item464,item465,item466,item467,item468,item469,item470,item471,item472,item473,item474,item475,item476,item477,item478,item479,item480,item481,item482,item483,item484,item485,item486,item487,item488,item489,item490,item491,item492,item493,item494,item495,item496,item497,item498,item499,item500,item501,item502,item503,item504,item505,item506,item507,item508,item509,item510,item511,item512,item513,item514,item515,item516,item517,item518,item520,item521,item522,item523,item524,item525,item526,item527,item528,item529,item530,item531,item532,item533,item534,item535,item536,item537,item538,item539,item540,item541,item542,item543,item544,item545,item546,item547,item548,item549,item550,item551,item552,item553,item554,item555,item556,item557,item558,item559,item560,item561,item562,item563,item564,item565,item566,item567,item568,item569,item571,item576,item577,item578,item580,item582,item583,item584,item585,item586,item587,item588,item589,item590,item591,item592,item593,item594,item595,item596,item597,item598,item599,item601,item602,item605,item606,item607,item608,item609,item610,item611,item612,item613,item614,item615,item616,item628,item631,item632,item633,item634,item635,item636,item637,item638,item639,item640,item643,item644,item646,item647,item648,item651,item652,item654,item655,item656,item657,item658,item664,item665,item666,item667,item668,item669,item676,item680,item681,item683,item684,item685,item735,item736,item738,item745,item750,item751,item753,item754,item755,item756,item761,item762,item763,item765,item767,item768,item770,item793,item794,item901,item902,item903,item905,item954,item955,item956,item957,item958,item959,item962,item963,item974,item982,item984,item985,item986,item989,item990,item991,item992,item1044,item1045,item1046,item1047,item1048,item1049,item1050,item1051,item1052,item1053,item1054,item1055,item1056,item1057,item1060,item1063,item1064,item1065,item1066,item1067,item1069,item1071,item1072,item1073,item1074,item1075,item1076,item1077,item1078,item1079,item1082,item1093,item1095,item1096,item1097,item1098,item1099,item1100,item1122,item1128,item1129,item1130,item1131,item1132,item1133,item1134,item1135,item1136,item1137,item1138,item1139,item1140,item1141,item1142,item1143,item1144,item1145,item1149,item1244'.split(',');
  var IDX = {}; for (var i = 0; i < NAMES.length; i++) IDX[NAMES[i]] = i;
  var EMOJI = {"💰": "pile.of.coins", "🪙": "gold.coin", "💵": "pack.of.money", "💸": "pack.of.money", "💎": "item551", "👑": "crown", "♛": "crown", "🏆": "trophy", "🏅": "item167", "🥇": "item169", "🥈": "item168", "🥉": "item166", "⭐": "item611", "★": "item611", "🌟": "item611", "☆": "item611", "✨": "sparkle", "✦": "sparkle", "✧": "sparkle", "💫": "sparkle", "💀": "skull", "☠": "skull", "🔥": "campfire", "⚡": "bolt", "⚔": "item4", "🗡": "item4", "🛡": "item199", "🔨": "item62", "⚒": "item62", "💣": "bomb", "💥": "dynamite", "❤": "heart", "💗": "heart", "💔": "heart", "🩸": "blood.or.red.paint", "❄": "item601", "👁": "normal.blue.eye", "👀": "normal.blue.eye", "🕯": "carryable.candle", "🪄": "light.staff", "🧙": "mage.hat", "🔮": "crystal.ball", "📖": "book", "📚": "book2", "📔": "journal", "🔑": "key", "🗝": "golden.key", "🔒": "lock", "🏰": "chess.castle", "🎲": "dice", "💧": "drop", "💡": "light.bulb", "🎁": "gift1", "📦": "crate", "🍀": "clover", "🌿": "leaf1", "🌲": "pine", "🌵": "cactus1", "🎒": "explorer.bag", "🧲": "normal.magnet", "🕷": "spider", "🦷": "tooth", "🐺": "wolf.head", "💾": "disk", "🗺": "blueprint", "🧭": "compass", "🔱": "item181", "🔫": "shotgun", "⚓": "anchor", "🐙": "octopus", "🦀": "crab", "🐢": "turtle", "🧠": "brain", "🍄": "item328", "🥕": "item326", "🍎": "item322", "☕": "empty.coffee.cup", "🐍": "snake", "🐝": "bee", "🧪": "item903", "⚗": "item902", "💊": "pill", "🩹": "medkit", "🪓": "item41", "🌳": "pine", "📜": "ancient.paper", "🌠": "sparkle", "🥚": "item527", "🕸": "item1244", "🕳": "void.ingot", "⚛": "golden.electric.chip1", "🎵": "ocarina", "🍬": "item615", "🐟": "golden.fish", "🌀": "item1141", "⛓": "rope", "🏹": "item153", "🪨": "brick", "🪵": "wood.planks", "🧱": "brick", "🔔": "drum", "🕰": "watch", "⌛": "sand.watch", "⏳": "sand.watch"};
  var autoDom = !(me && me.getAttribute('data-auto') === 'false');
  var autoCv = autoDom && !(me && me.getAttribute('data-canvas') === 'false');
  var img = new Image(), ready = false, waiters = [];
  img.onload = function () { ready = true; waiters.splice(0).forEach(function (f) { try { f(); } catch (e) {} }); };
  img.src = ATLAS;

  function norm(s) { return s.replace(/\uFE0F/g, ''); }
  function nameIdx(n) { return IDX.hasOwnProperty(n) ? IDX[n] : -1; }
  function addMap(o) {
    for (var k in o) if (o.hasOwnProperty(k)) { if (nameIdx(o[k]) >= 0) EMOJI[norm(k)] = o[k]; }
    buildRe();
  }
  var RE = null;
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function buildRe() {
    var keys = Object.keys(EMOJI).sort(function (a, b) { return b.length - a.length; });
    RE = new RegExp('(' + keys.map(function (k) { return Array.from(k).map(esc).join('\uFE0F?') + '\uFE0F?'; }).join('|') + ')', 'g');
  }
  if (window.PX_EXTRA) { for (var k0 in window.PX_EXTRA) EMOJI[norm(k0)] = window.PX_EXTRA[k0]; }
  buildRe();

  /* ---------- plain API ---------- */
  function pos(n) { var i = nameIdx(n); return i < 0 ? null : [(i % COLS), Math.floor(i / COLS)]; }
  function html(n, size) {
    var p = pos(n); if (!p) return '';
    var st = 'background-position:-' + p[0] + 'em -' + p[1] + 'em' + (size ? ';font-size:' + size + 'px' : '');
    return '<i class="pxi" role="img" aria-label="' + n + '" style="' + st + '"></i>';
  }
  function el(n, size) { var d = document.createElement('span'); d.innerHTML = html(n, size); return d.firstChild; }
  function draw(ctx, n, x, y, size) {
    var i = nameIdx(n); if (i < 0 || !ready) return false;
    var s = size || T, prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, (i % COLS) * T, Math.floor(i / COLS) * T, T, T, x, y, s, s);
    ctx.imageSmoothingEnabled = prev;
    return true;
  }

  /* ---------- CSS ---------- */
  var css = document.createElement('style');
  css.textContent = '.pxi{display:inline-block;width:1em;height:1em;vertical-align:-.16em;background:url("' + ATLAS +
    '") no-repeat;background-size:' + COLS + 'em ' + ROWS + 'em;image-rendering:pixelated;image-rendering:crisp-edges;' +
    'font-style:normal;line-height:1;flex:none}';
  (document.head || document.documentElement).appendChild(css);

  /* ---------- DOM skinning ---------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, TITLE: 1, NOSCRIPT: 1, CODE: 0 };
  function skipNode(n) {
    for (var p = n.parentNode; p && p.nodeType === 1; p = p.parentNode) {
      if (SKIP[p.nodeName] === 1) return true;
      if (p.classList && (p.classList.contains('no-pxi') || p.classList.contains('pxi'))) return true;
      if (p.isContentEditable) return true;
      if (p.namespaceURI && p.namespaceURI.indexOf('svg') >= 0) return true;   // never inject HTML into SVG <text>
    }
    return false;
  }
  function skinText(t) {
    var s = t.nodeValue; if (!s || !RE) return;
    RE.lastIndex = 0; if (!RE.test(s)) return;
    if (skipNode(t)) return;
    RE.lastIndex = 0;
    var frag = document.createDocumentFragment(), last = 0, m;
    while ((m = RE.exec(s))) {
      var name = EMOJI[norm(m[0])]; if (!name) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      var e = el(name); e.setAttribute('data-emoji', norm(m[0])); frag.appendChild(e);
      last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    if (t.parentNode) t.parentNode.replaceChild(frag, t);
  }
  function skin(root) {
    root = root || document.body; if (!root) return;
    if (root.nodeType === 3) { skinText(root); return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    for (var i = 0; i < list.length; i++) skinText(list[i]);
  }
  var mo = null;
  function observe() {
    if (mo || !window.MutationObserver) return;
    mo = new MutationObserver(function (muts) {
      mo.disconnect();
      try {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === 'characterData') skinText(m.target);
          else for (var j = 0; j < m.addedNodes.length; j++) skin(m.addedNodes[j]);
        }
      } catch (e) {}
      mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  function startDom() { try { skin(document.body); } catch (e) {} observe(); }
  if (autoDom) {
    if (document.body) startDom(); else document.addEventListener('DOMContentLoaded', startDom);
  }

  /* ---------- canvas skinning: fillText('🔥', x, y) -> pixel icon ---------- */
  if (autoCv && window.CanvasRenderingContext2D) {
    var P = CanvasRenderingContext2D.prototype, _fill = P.fillText, _stroke = P.strokeText;
    var single = function (t) {
      if (typeof t !== 'string' || t.length > 6 || t.charCodeAt(0) < 0x2190) return null;   // cheap reject for normal text
      var k = norm(t).trim(); return EMOJI.hasOwnProperty(k) ? EMOJI[k] : null;
    };
    var px = function (f) { var m = /(\d+(?:\.\d+)?)px/.exec(f); return m ? parseFloat(m[1]) : 0; };
    P.fillText = function (t, x, y) {
      if (ready) {
        var n = single(t), s = n && px(this.font);
        if (n && s) {
          var a = this.textAlign, b = this.textBaseline;
          var x0 = a === 'center' ? x - s / 2 : (a === 'right' || a === 'end') ? x - s : x;
          var y0 = b === 'middle' ? y - s / 2 : b === 'top' || b === 'hanging' ? y : b === 'bottom' ? y - s : y - s * 0.86;
          var r = s >= 12 ? Math.max(1, Math.round(s / 16)) * 16 : s;      // whole-number pixel scale = crisp pixels
          if (r !== s && Math.abs(r - s) / s <= 0.3) { x0 += (s - r) / 2; y0 += (s - r) / 2; s = r; }
          if (draw(this, n, x0, y0, s)) return;
        }
      }
      return _fill.apply(this, arguments);
    };
    P.strokeText = function (t) {
      if (ready && single(t) && px(this.font)) return;       // outline of an emoji: skip, the icon has its own outline
      return _stroke.apply(this, arguments);
    };
  }

  window.PX = {
    names: NAMES, has: function (n) { return nameIdx(n) >= 0; }, html: html, el: el, draw: draw,
    map: addMap, skin: skin, url: ATLAS, cols: COLS, rows: ROWS,
    ready: function (f) { if (ready) f(); else waiters.push(f); }
  };
})();
