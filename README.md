# 🐱 Gam Lub (purr)

**A playful universe of browser games, dealt as a tarot deck.** The homepage fans out 26 tarot cards — every card hides a game. Flip one to see your fate, then tap the same card again to enter it. From quick puzzles to arcade action, there is always another game to try.

[Play Gam Lub](https://anas68755.github.io/purr/)

## Draw a card

- **First click flips the card.** It lifts out of the fan, turns face up, and reveals the game hidden behind it.
- **Second click on the same card enters the game.** Clicking a different card simply selects that one instead.
- Cards whose games you already entered are remembered in your browser (`localStorage` key `tarot.visited`).
- One file, zero dependencies: the Tarot Hub is a single `index.html` with inline CSS and vanilla JavaScript.

## The collection (26 games)

Truth or Dare (330+ English and 300+ Arabic prompts) · Chalky · Chess Cards · Horror game · Void Breaker · Calc Chall · Purr Clicker · Clash Kingdoms · Catch The Cat · Misprint Run · Lumen Rift · Tik Tak Toe · Civilization Evo · الساحر الناجي (Survivor AR) · Shadowrise EN · CyberHack Sim · Russian Roulette · 2048 · Lanternbound · Neon Monopoly X · Keyboar · Echo Cartographer · Bat in the Shadows · Gloopy Meadow · Lamplighter Deep · Crown of Tiny Realms

## Made for easy play

- Play directly in your browser — no installation required.
- Game progress, high scores, and saves are stored in your browser with `localStorage` and stay on that device.
- Clash Kingdoms can additionally sync its save to a free Supabase project (see `games/clash/CLOUD_SETUP.md`); without configuration the game runs fully offline.
- Gloopy Meadow's "Play together" runs on a free Supabase Realtime relay, so co-op needs no server of your own (`games/gloopy/js/net_supa.js`).
- Some games load external libraries or fonts — for example three.js in `games/novaib.html` — which require an internet connection.

## Project structure

Each game lives in its own folder under `games/<name>/` with a separate `index.html`, stylesheet, and scripts, so files stay small and easy to edit. Four games are single standalone HTML files instead:

```
index.html     the Tarot Hub — 26 cards fanned into a deck
chalky.html    the Chalky chalkboard toy, standalone at the repo root
games/
  2048/  bat-in-the-shadows/  cack/  calc-chall/  chard/  clash/  crown-of-tiny-realms/
  echo/  gloopy/  horror/  keyboar/  lamplighter-deep/  lanternbound/  monopoly/
  purch/  purr-clicker/  revolver/  survivor/  survivor-ar/  tiktak/  truda/  voidbreaker/
  _shared/    shared runtime (docs: games/_shared/PIXEL-ICONS.md):
              px-icons.png + px-icons.js · 1113 pixel icons with emoji skinning
              achievements.js · fullscreen-touch.js · cloud.js (Supabase cloud kit)
  chalky.html · lumen.html · misprint.html    standalone single-file games
  novaib.html  "The Chained Heart" — a three.js dark-fantasy scene whose
               orbiting orbs lead back into the games
```

---

## العربية

**عالم ممتع لألعاب المتصفح، يُوزَّع الآن كبطاقات تاروت.** تنشر الصفحة الرئيسة ٢٦ بطاقة تاروت كمروحة — خلف كل بطاقة لعبة. اقلب البطاقة لترى مصيرك، ثم اضغط البطاقة نفسها مرة ثانية لتدخل اللعبة.

[العب Gam Lub](https://anas68755.github.io/purr/)

### اسحب بطاقة

- **النقرة الأولى تقلب البطاقة:** ترتفع من المروحة وتستدير لوجهها وتكشف اللعبة خلفها.
- **النقرة الثانية على البطاقة نفسها تدخل اللعبة.** الضغط على بطاقة أخرى يختارها بدلًا منها.
- تتذكّر الصفحة البطاقات التي دخلت ألعابها في متصفحك (مفتاح `tarot.visited` في `localStorage`).
- ملف واحد بلا اعتماديات: كومة التاروت هي `index.html` واحد بـ CSS و JavaScript مضمّنين.

### مجموعة الألعاب (٢٦ لعبة)

حقيقة أم جرأة (أكثر من ٣٣٠ سؤالًا بالإنجليزية و٣٠٠ بالعربية) · تشالكي · بطاقات الشطرنج · الممر النفسي · محطم الفراغ · لعبة الحساب · نقرة القط · ممالك الصراع · أمسك القطة · رحلة الطبعة الخاطئة · صدع النور (لومن ريفت) · إكس-أوه · محاكي تطور الحضارة · الساحر الناجي · Shadowrise بالإنجليزية · محاكي الاختراق الإلكتروني · الروليت الروسية · ٢٠٤٨ · المقيَّد بالفانوس · مونوبولي نيون إكس · اختبار سرعة الكتابة · رسام خرائط الصدى · الخفاش في الظلال · مرج غلوبي · وقّاد المصابيح في الأعماق · تاج الممالك الصغيرة

### تجربة لعب سهلة

- العب مباشرةً في المتصفح دون تثبيت.
- يُحفَظ التقدم وأعلى النتائج وملفات الحفظ في `localStorage` وتبقى على الجهاز نفسه.
- تستطيع «ممالك الصراع» مزامنة الحفظ مع مشروع Supabase مجاني (راجع `games/clash/CLOUD_SETUP.md`)، وبدون الإعداد تعمل اللعبة أوفلاين تمامًا.
- خاصية «العب معًا» في «مرج غلوبي» تعمل عبر مرحل Supabase Realtime مجاني فلا تحتاج خادمًا خاصًا (`games/gloopy/js/net_supa.js`).
- بعض الألعاب تحمّل مكتبات أو خطوطًا خارجية — مثل three.js في `games/novaib.html` — وتحتاج اتصالًا بالإنترنت.

## بنية المشروع

كل لعبة لها مجلدها الخاص تحت `games/<name>/` بملف `index.html` وملفات أنماط وسكربتات منفصلة، وأربع ألعاب هي ملفات HTML مفردة:

```
index.html     كومة التاروت — ٢٦ بطاقة منشورة كمروحة
chalky.html    لعبة رجال الطباشير، متوفرة كملف مستقل في جذر المستودع
games/
  2048/  bat-in-the-shadows/  cack/  calc-chall/  chard/  clash/  crown-of-tiny-realms/
  echo/  gloopy/  horror/  keyboar/  lamplighter-deep/  lanternbound/  monopoly/
  purch/  purr-clicker/  revolver/  survivor/  survivor-ar/  tiktak/  truda/  voidbreaker/
  _shared/    المشغّل المشترك (الشرح في games/_shared/PIXEL-ICONS.md):
              px-icons.png + px-icons.js · ١١١٣ أيقونة بكسلية مع تحويل تلقائي للإيموجي
              achievements.js · fullscreen-touch.js · cloud.js (عدّة Supabase السحابية)
  chalky.html · lumen.html · misprint.html    ألعاب مفردة الملف
  novaib.html  «القلب المقيَّد» — مشهد فانتازيا مظلم بـ three.js تدور حوله كرات تقود إلى الألعاب
```

## Icon pack permission (to do)

The shared icons in `games/_shared/px-icons.png` — 1113 pixel icons (16×16) in one atlas, skinned onto emoji automatically by `px-icons.js` — are **not yet cleared**. The extra tiles are from Kenney "Tiny" packs (CC0: free to publish and sell). The rest of the pack was supplied by the repo owner, so keep its license file next to the atlas if it has one, and do not sell a build that includes the atlas until the source is confirmed.

1. **Find the source** of each group of icons (download history, the original `k.zip`, a reverse image search).
2. **Check the license** allows: publishing in a public repo, commercial use and changes. "Free to download" alone is not enough.
3. **Keep proof:** save the license file or the author's reply in `games/_shared/licenses/`.
4. **Record it** in the table below, with any credit the author asks for.
5. **If a source can't be found,** replace those icons before selling.

| Icons | Source link | License | Credit required | Proof file |
|---|---|---|---|---|
| Kenney "Tiny" pack extras | https://kenney.nl/ | CC0 | No | |
| Owner-supplied pack (list the groups) | (to find) | (to confirm) | (unknown) | |
