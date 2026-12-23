/* Shadowrise: The Monster's Path - game data (no DOM). Shared by logic.js (simulation) and game.js (rendering/UI). */
(function (root) {
  'use strict';
  const D = {};
  D.VERSION = 2;
  D.STAGE_LEN = 120;          // seconds of waves before the boss arrives
  D.MAX_ENEMIES = 300;
  D.MAX_WEAPONS = 6; D.MAX_PASSIVES = 6; D.MAX_LEVEL = 6; D.PASSIVE_MAX = 5;

  // sprite refs: ['d'|'t', tileIndex]  (d = Kenney Tiny Dungeon, t = Kenney Tiny Town; 12 tiles per row, 16px)
  D.SPR = {
    hero: ['d', 86], slime: ['d', 108], bat: ['d', 120], ghost: ['d', 121], spider: ['d', 122], scorpion: ['d', 123], wolf: ['d', 124],
    ogre: ['d', 109], demon: ['d', 110], cultist: ['d', 111], soldier: ['d', 98], knight: ['d', 96], kingKnight: ['d', 97], archer: ['d', 88],
    chest: ['d', 89], mimic: ['d', 92],
  };

  // ---------------------------------------------------------------- enemies
  // ai: chase | swoop | zigzag | ghost | ranged | charger | boss
  D.ENEMIES = {
    slime:    { spr: 'slime',    hp: 5,   spd: 38, dmg: 5,  xp: 1,  r: 6, ai: 'chase' },
    bat:      { spr: 'bat',      hp: 3,   spd: 72, dmg: 4,  xp: 1,  r: 5, ai: 'swoop' },
    spider:   { spr: 'spider',   hp: 7,  spd: 62, dmg: 6,  xp: 2,  r: 6, ai: 'zigzag' },
    ghost:    { spr: 'ghost',    hp: 10,  spd: 40, dmg: 7,  xp: 3,  r: 7, ai: 'ghost' },
    scorpion: { spr: 'scorpion', hp: 12,  spd: 50, dmg: 8,  xp: 3,  r: 6, ai: 'chase' },
    wolf:     { spr: 'wolf',     hp: 10,  spd: 72, dmg: 8,  xp: 3,  r: 6, ai: 'zigzag' },
    cultist:  { spr: 'cultist',  hp: 8,  spd: 34, dmg: 7,  xp: 4,  r: 6, ai: 'ranged', range: 105, rate: 2.3, shot: 'orb' },
    demon:    { spr: 'demon',    hp: 22,  spd: 48, dmg: 10, xp: 6,  r: 7, ai: 'charger' },
    ogre:     { spr: 'ogre',     hp: 58,  spd: 30, dmg: 14, xp: 12, r: 9, ai: 'chase' },
    soldier:  { spr: 'soldier',  hp: 16,  spd: 46, dmg: 9,  xp: 5,  r: 6, ai: 'chase' },
    archer:   { spr: 'archer',   hp: 11,  spd: 38, dmg: 8,  xp: 5,  r: 6, ai: 'ranged', range: 125, rate: 1.9, shot: 'arrow' },
    knight:   { spr: 'knight',   hp: 40,  spd: 36, dmg: 12, xp: 9,  r: 7, ai: 'chase', armor: 2 },
  };
  D.BOSSES = {
    broodmother: { spr: 'spider',     tint: '#a02828', scale: 3,   hp: 700, spd: 36, dmg: 14, r: 17, xp: 120, abilities: ['web', 'brood'] },
    gravelord:   { spr: 'ogre',       tint: '#5a4a9a', scale: 3,   hp: 1600, spd: 30, dmg: 18, r: 18, xp: 200, abilities: ['slam', 'wail'] },
    king:        { spr: 'kingKnight', tint: '#e0b030', scale: 2.6, hp: 3000, spd: 42, dmg: 22, r: 17, xp: 400, abilities: ['charge', 'guard', 'volley'] },
  };

  // ---------------------------------------------------------------- stages
  // table: [from-second, [weighted types]]  (the last row whose from <= t is used)
  D.STAGES = [
    { id: 'woods', boss: 'broodmother', hpMul: 1.0, dmgMul: 1.0, rate: 1.0,
      ground: { base: ['t', 0], alt: [['t', 1], ['t', 2]], deco: [['t', 4], ['t', 16], ['t', 28], ['t', 3], ['t', 5], ['t', 29]], tint: null },
      table: [[0, { slime: 6, bat: 2 }], [25, { slime: 5, bat: 3, spider: 2 }], [55, { slime: 3, bat: 3, spider: 3, wolf: 2 }], [85, { spider: 3, wolf: 3, bat: 3, scorpion: 2, cultist: 1 }]] },
    { id: 'crypt', boss: 'gravelord', hpMul: 1.9, dmgMul: 1.25, rate: 1.25,
      ground: { base: ['d', 0], alt: [['d', 1], ['d', 12]], deco: [['d', 64], ['d', 65], ['d', 24], ['d', 63], ['d', 66]], tint: null },
      table: [[0, { ghost: 4, scorpion: 3, bat: 3 }], [25, { ghost: 4, cultist: 2, scorpion: 3, demon: 1 }], [55, { ghost: 4, demon: 2, cultist: 2, ogre: 1, wolf: 2 }], [85, { demon: 3, ogre: 2, ghost: 4, cultist: 3 }]] },
    { id: 'citadel', boss: 'king', hpMul: 3.2, dmgMul: 1.55, rate: 1.5,
      ground: { base: ['d', 48], alt: [['d', 49], ['d', 50], ['d', 42]], deco: [['d', 29], ['d', 64], ['d', 74], ['d', 73]], tint: null },
      table: [[0, { soldier: 5, archer: 3, knight: 1 }], [25, { soldier: 4, archer: 3, knight: 2, demon: 1 }], [55, { soldier: 3, archer: 3, knight: 3, demon: 2 }], [85, { knight: 4, archer: 4, soldier: 3, ogre: 1, demon: 2 }]] },
  ];

  // ---------------------------------------------------------------- weapons
  // lv[i] = stat overrides applied cumulatively from level i+2 (level 1 = base); evo = overrides at level 6 + paired passive
  D.WEAPONS = {
    claws:     { icon: 'item4',  base: { dmg: 11, cd: 1.1, range: 34, arc: 2.1, count: 1 },
                 lv: [{ dmg: 14 }, { cd: 0.9 }, { count: 2 }, { range: 44, dmg: 18 }, { cd: 0.7, arc: 2.8 }],
                 evo: { id: 'reaper', icon: 'samurai.sword', pair: 'might', over: { dmg: 34, arc: 6.28, range: 58, count: 2, cd: 0.6 } } },
    bolt:      { icon: 'item3', base: { dmg: 8, cd: 0.85, speed: 230, pierce: 1, count: 1 },
                 lv: [{ dmg: 11 }, { count: 2 }, { pierce: 2, cd: 0.7 }, { count: 3, dmg: 14 }, { pierce: 3, cd: 0.55 }],
                 evo: { id: 'voidlance', icon: 'void.ingot', pair: 'haste', over: { dmg: 24, count: 4, pierce: 6, speed: 300, cd: 0.5 } } },
    skulls:    { icon: 'skull', base: { dmg: 6, count: 2, radius: 34, spin: 2.6 },
                 lv: [{ count: 3 }, { dmg: 9 }, { radius: 42, count: 4 }, { dmg: 12, spin: 3.4 }, { count: 5 }],
                 evo: { id: 'soulring', icon: 'ancient.skull', pair: 'vigor', over: { dmg: 20, count: 8, radius: 52, spin: 4 } } },
    bone:      { icon: 'bone', base: { dmg: 13, cd: 1.7, dist: 90, speed: 200, count: 1 },
                 lv: [{ dmg: 17 }, { count: 2 }, { dist: 120, cd: 1.4 }, { dmg: 22, count: 3 }, { cd: 1.1 }],
                 evo: { id: 'bonestorm', icon: 'fish.bone', pair: 'swift', over: { dmg: 30, count: 5, dist: 150, cd: 1.0 } } },
    miasma:    { icon: 'venom', base: { dmg: 4, tick: 0.5, radius: 44, slow: 0.3 },
                 lv: [{ radius: 54 }, { dmg: 6 }, { radius: 66, slow: 0.45 }, { dmg: 9 }, { tick: 0.35 }],
                 evo: { id: 'plague', icon: 'item1129', pair: 'regen', over: { dmg: 16, radius: 96, tick: 0.3, slow: 0.6 } } },
    lightning: { icon: 'bolt', base: { dmg: 16, cd: 1.7, count: 1 },
                 lv: [{ count: 2 }, { dmg: 22 }, { count: 3, cd: 1.4 }, { dmg: 30 }, { count: 4, cd: 1.1 }],
                 evo: { id: 'tempest', icon: 'item611', pair: 'growth', over: { dmg: 55, count: 7, cd: 0.9 } } },
  };
  D.WEAPON_IDS = Object.keys(D.WEAPONS);

  // ---------------------------------------------------------------- passives (per level)
  D.PASSIVES = {
    might:  { icon: 'item62',       per: 0.12, desc: '+12% damage' },
    haste:  { icon: 'adrenaline',   per: 0.07, desc: '-7% cooldowns' },
    vigor:  { icon: 'real.heart',   per: 20,   desc: '+20 max HP' },
    swift:  { icon: 'item1052',     per: 0.08, desc: '+8% move speed' },
    magnet: { icon: 'normal.magnet', per: 0.30, desc: '+30% pickup range' },
    growth: { icon: 'item611',      per: 0.12, desc: '+12% XP' },
    armor:  { icon: 'item199',      per: 1,    desc: '-1 damage taken' },
    regen:  { icon: 'clover',       per: 0.5,  desc: '+0.5 HP / second' },
  };
  D.PASSIVE_IDS = Object.keys(D.PASSIVES);

  // ---------------------------------------------------------------- Shadow Altar (permanent upgrades, bought with souls)
  D.ALTAR = [
    { id: 'hp',     icon: 'real.heart',     max: 5, cost: [30, 60, 110, 180, 280], per: 10,   desc: '+10 max HP' },
    { id: 'might',  icon: 'item62',         max: 5, cost: [40, 80, 140, 220, 340], per: 0.05, desc: '+5% damage' },
    { id: 'speed',  icon: 'item1052',       max: 4, cost: [30, 70, 130, 210],      per: 0.04, desc: '+4% move speed' },
    { id: 'xp',     icon: 'item611',        max: 5, cost: [35, 70, 120, 190, 290], per: 0.06, desc: '+6% XP' },
    { id: 'magnet', icon: 'normal.magnet',  max: 3, cost: [30, 80, 160],           per: 0.15, desc: '+15% pickup range' },
    { id: 'greed',  icon: 'pile.of.coins',  max: 5, cost: [40, 90, 150, 230, 340], per: 0.10, desc: '+10% souls' },
    { id: 'reroll', icon: 'dice',           max: 3, cost: [60, 140, 260],          per: 1,    desc: '+1 reroll per run' },
    { id: 'revive', icon: 'crown',          max: 2, cost: [500, 1100],             per: 1,    desc: '+1 revive per run' },
  ];

  // ---------------------------------------------------------------- achievements
  D.ACH = [
    { id: 'kill1', icon: 'item4', goal: 0 }, { id: 'kill100', icon: 'skull', goal: 100 }, { id: 'kill1000', icon: 'ancient.skull', goal: 1000 },
    { id: 'lvl10', icon: 'item611', goal: 0 }, { id: 'lvl25', icon: 'crown', goal: 0 }, { id: 'stage2', icon: 'chess.castle', goal: 0 },
    { id: 'stage3', icon: 'compass', goal: 0 }, { id: 'boss1', icon: 'spider', goal: 0 }, { id: 'boss2', icon: 'item199', goal: 0 },
    { id: 'win', icon: 'trophy', goal: 0 }, { id: 'evolve', icon: 'item1129', goal: 0 }, { id: 'full', icon: 'explorer.bag', goal: 0 },
    { id: 'dash50', icon: 'item1052', goal: 50 }, { id: 'souls500', icon: 'pile.of.coins', goal: 500 }, { id: 'daily', icon: 'gift1', goal: 0 },
    { id: 'untouched', icon: 'clover', goal: 0 },
  ];

  // ---------------------------------------------------------------- text (en / ar)
  D.TEXT = {
    en: {
      title: 'SHADOWRISE', subtitle: "The Monster's Path",
      lore: "You are Grimm, a shadowborn goblin forged in darkness. The Monster King has sent you to train: slay the creatures of the wild, survive the hordes of the three realms and crush the King of Humans and his golden knights.",
      play: 'PLAY', daily: 'DAILY RUN', altar: 'SHADOW ALTAR', ach: 'ACHIEVEMENTS', lang: 'العربية', mute: 'SOUND', resume: 'RESUME', quit: 'QUIT RUN', menu: 'MENU', pause: 'PAUSED',
      souls: 'Souls', level: 'LV', time: 'Time', kills: 'Kills', stage: 'Stage',
      levelup: 'LEVEL UP!', pick: 'Choose an upgrade', reroll: 'Reroll', evolve: 'EVOLVE', newItem: 'NEW', lvl: 'Lv',
      heal: 'Roast Meat', healD: 'Restore 40% of your health', gold: 'Soul Cache', goldD: '+30 souls',
      dead: 'YOU DIED', victory: 'THE KING HAS FALLEN', again: 'PLAY AGAIN', toMenu: 'MAIN MENU', earned: 'Souls earned', reached: 'Reached', bestDaily: 'Best daily', streak: 'Daily streak',
      boss: 'BOSS', bossWarn: 'A BOSS APPROACHES!', cleared: 'STAGE CLEARED', nova: 'NOVA', dash: 'DASH', buy: 'BUY', max: 'MAX', need: 'Need more souls',
      hint: 'WASD / Arrows / Left stick: move · Space/Shift: dash · Q: Shadow Nova · P/Esc: pause · attacks are automatic',
      stageNames: ['The Whispering Woods', 'The Sunken Crypt', "The King's Citadel"],
      bossNames: { broodmother: 'The Broodmother', gravelord: 'The Gravelord', king: 'King of Humans' },
      w: { claws: ['Shadow Claws', 'Slash nearby enemies'], bolt: ['Shadow Bolt', 'Piercing bolts at the nearest foe'], skulls: ['Orbiting Skulls', 'Skulls circle around you'],
           bone: ['Bone Boomerang', 'Throw bones that come back'], miasma: ['Curse Cloud', 'Poison aura that slows enemies'], lightning: ['Chain Lightning', 'Strike random enemies'] },
      evo: { reaper: 'Reaper Scythe', voidlance: 'Void Lance', soulring: 'Soul Ring', bonestorm: 'Bone Storm', plague: 'Plague Aura', tempest: 'Tempest' },
      p: { might: ['Dark Might', '+12% damage'], haste: ['Haste', '-7% cooldowns'], vigor: ['Vigor', '+20 max HP'], swift: ['Swiftness', '+8% move speed'],
           magnet: ['Soul Magnet', '+30% pickup range'], growth: ['Growth', '+12% XP'], armor: ['Iron Skin', '-1 damage taken'], regen: ['Regeneration', '+0.5 HP / second'] },
      altarD: { hp: '+10 max HP', might: '+5% damage', speed: '+4% move speed', xp: '+6% XP', magnet: '+15% pickup range', greed: '+10% souls', reroll: '+1 reroll per run', revive: '+1 revive per run' },
      altarN: { hp: 'Thick Hide', might: 'Dark Pact', speed: 'Fleet Claws', xp: 'Ancient Lessons', magnet: 'Soul Pull', greed: 'Greed', reroll: 'Second Chances', revive: 'Undying' },
      ach: {
        kill1: ['First Blood', 'Defeat an enemy'], kill100: ['Slayer', 'Defeat 100 enemies in total'], kill1000: ['Horde Breaker', 'Defeat 1,000 enemies in total'],
        lvl10: ['Rising Shadow', 'Reach level 10 in a run'], lvl25: ['Shadow King', 'Reach level 25 in a run'], stage2: ['Into the Crypt', 'Reach stage 2'], stage3: ['Siege', 'Reach stage 3'],
        boss1: ['Spider Queen Down', 'Defeat the Broodmother'], boss2: ['Gravedigger', 'Defeat the Gravelord'], win: ['The Monster Wins', 'Defeat the King of Humans'],
        evolve: ['Awakened', 'Evolve a weapon'], full: ['Fully Armed', 'Hold 6 weapons in one run'], dash50: ['Slippery', 'Dash 50 times in total'], souls500: ['Soul Hoarder', 'Collect 500 souls in total'],
        daily: ['Daily Dread', 'Finish a Daily Run'], untouched: ['Untouchable', 'Defeat a boss without taking damage'],
      },
    },
    ar: {
      title: 'شادوورايز', subtitle: 'طريق الوحش',
      lore: 'أنت غريم، غوبلن وُلد من الظلام. أرسلك ملك الوحوش للتدريب: اقتل مخلوقات البرية، وانجُ من حشود الممالك الثلاث، واسحق ملك البشر وفرسانه الذهبيين.',
      play: 'العب', daily: 'تحدي اليوم', altar: 'مذبح الظلال', ach: 'الإنجازات', lang: 'English', mute: 'الصوت', resume: 'متابعة', quit: 'إنهاء الجولة', menu: 'القائمة', pause: 'إيقاف مؤقت',
      souls: 'الأرواح', level: 'مس', time: 'الوقت', kills: 'القتلى', stage: 'المرحلة',
      levelup: 'ارتقيت!', pick: 'اختر تطويراً', reroll: 'إعادة', evolve: 'تطوّر', newItem: 'جديد', lvl: 'مس',
      heal: 'لحم مشوي', healD: 'استعد ٤٠٪ من صحتك', gold: 'كنز الأرواح', goldD: '+٣٠ روحاً',
      dead: 'لقد متّ', victory: 'سقط الملك', again: 'العب مجدداً', toMenu: 'القائمة الرئيسية', earned: 'الأرواح المكتسبة', reached: 'وصلت إلى', bestDaily: 'أفضل نتيجة اليوم', streak: 'تتابع الأيام',
      boss: 'زعيم', bossWarn: 'زعيم يقترب!', cleared: 'اكتملت المرحلة', nova: 'نوفا', dash: 'اندفاع', buy: 'شراء', max: 'الحد الأقصى', need: 'تحتاج أرواحاً أكثر',
      hint: 'الأسهم / WASD / العصا: حركة · مسافة/Shift: اندفاع · Q: نوفا الظلال · P/Esc: إيقاف · الهجوم تلقائي',
      stageNames: ['الغابة الهامسة', 'السرداب الغارق', 'قلعة الملك'],
      bossNames: { broodmother: 'أم العناكب', gravelord: 'سيد القبور', king: 'ملك البشر' },
      w: { claws: ['مخالب الظل', 'اضرب الأعداء القريبين'], bolt: ['سهم الظل', 'سهام نافذة نحو أقرب عدو'], skulls: ['جماجم دوّارة', 'جماجم تدور حولك'],
           bone: ['عظمة مرتدة', 'ارمِ عظاماً تعود إليك'], miasma: ['سحابة اللعنة', 'هالة سامّة تبطئ الأعداء'], lightning: ['برق متسلسل', 'اصعق أعداء عشوائيين'] },
      evo: { reaper: 'منجل الحصاد', voidlance: 'رمح الفراغ', soulring: 'حلقة الأرواح', bonestorm: 'عاصفة العظام', plague: 'هالة الطاعون', tempest: 'العاصفة' },
      p: { might: ['قوة الظلام', '+١٢٪ ضرر'], haste: ['السرعة', '-٧٪ زمن الانتظار'], vigor: ['العزم', '+٢٠ صحة قصوى'], swift: ['الخفة', '+٨٪ سرعة الحركة'],
           magnet: ['مغناطيس الأرواح', '+٣٠٪ مدى الجمع'], growth: ['النمو', '+١٢٪ خبرة'], armor: ['جلد حديدي', '-١ ضرر مستلم'], regen: ['التجدد', '+٠٫٥ صحة في الثانية'] },
      altarD: { hp: '+١٠ صحة قصوى', might: '+٥٪ ضرر', speed: '+٤٪ سرعة', xp: '+٦٪ خبرة', magnet: '+١٥٪ مدى الجمع', greed: '+١٠٪ أرواح', reroll: '+١ إعادة لكل جولة', revive: '+١ إحياء لكل جولة' },
      altarN: { hp: 'جلد سميك', might: 'عهد الظلام', speed: 'مخالب رشيقة', xp: 'دروس قديمة', magnet: 'سحب الأرواح', greed: 'الجشع', reroll: 'فرص ثانية', revive: 'الخالد' },
      ach: {
        kill1: ['أول دماء', 'اقتل عدواً'], kill100: ['القاتل', 'اقتل ١٠٠ عدو في المجموع'], kill1000: ['كاسر الحشود', 'اقتل ١٠٠٠ عدو في المجموع'],
        lvl10: ['ظل صاعد', 'ابلغ المستوى ١٠ في جولة'], lvl25: ['ملك الظلال', 'ابلغ المستوى ٢٥ في جولة'], stage2: ['إلى السرداب', 'ابلغ المرحلة ٢'], stage3: ['الحصار', 'ابلغ المرحلة ٣'],
        boss1: ['سقوط ملكة العناكب', 'اهزم أم العناكب'], boss2: ['حفّار القبور', 'اهزم سيد القبور'], win: ['انتصر الوحش', 'اهزم ملك البشر'],
        evolve: ['اليقظة', 'طوّر سلاحاً'], full: ['مدجّج بالسلاح', 'امتلك ٦ أسلحة في جولة'], dash50: ['زلق', 'اندفع ٥٠ مرة في المجموع'], souls500: ['مكتنز الأرواح', 'اجمع ٥٠٠ روح في المجموع'],
        daily: ['رعب اليوم', 'أنهِ تحدي اليوم'], untouched: ['لا يُلمَس', 'اهزم زعيماً دون أن تتضرر'],
      },
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.SR_DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
