/* CCChina Desk — almanac engine (window.CCAlmanac / module.exports)
 *
 * Pure functions, no dependencies. Every Date passed in is an absolute instant; "day"-level lookups use
 * the Date's LOCAL civil fields (getFullYear/getMonth/getDate). Solar-term instants are absolute; the
 * DAY a term belongs to is the Beijing-time (UTC+8) calendar date of its instant — the convention of
 * the official Chinese calendar — and that date is then compared with the user's local civil date.
 *
 * Astronomy
 *   Sun   : truncated VSOP87 (the Earth series printed in Meeus, "Astronomical Algorithms" App. III),
 *           FK5 correction, 4-term nutation, aberration. Solar terms are the instants at which the
 *           apparent geocentric longitude reaches k x 15 deg, solved by Newton iteration.
 *   DeltaT: Espenak & Meeus polynomials (a few seconds of uncertainty; far below our 2-minute target).
 *   Moon  : Meeus ch. 47 mean elements + the 32 largest periodic terms in longitude; phase is the
 *           geocentric elongation Moon - Sun. New/full instants are good to a few minutes.
 *   Sun position / rise / set: same solar series -> RA/Dec -> hour angle (NOAA-style refraction,
 *           standard -0.833 deg horizon).
 */
(function () {
  'use strict';

  var RAD = Math.PI / 180;
  var DAY_MS = 86400000;
  var BEIJING_OFFSET_MS = 8 * 3600000;

  function mod(a, n) { return ((a % n) + n) % n; }
  function norm360(d) { return mod(d, 360); }
  function norm180(d) { d = mod(d, 360); return d > 180 ? d - 360 : d; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // ---------------------------------------------------------------- time scales
  function jdFromMs(ms) { return ms / DAY_MS + 2440587.5; }
  function msFromJd(jd) { return (jd - 2440587.5) * DAY_MS; }

  /** DeltaT = TT - UT in seconds (Espenak & Meeus 2006 polynomials; coarse parabola far from now). */
  function deltaT(yearFraction) {
    var y = yearFraction, t;
    if (y >= 2005 && y < 2050) { t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
    if (y >= 1986 && y < 2005) {
      t = y - 2000;
      return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t +
        0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
    }
    if (y >= 2050 && y < 2150) {
      return -20 + 32 * Math.pow((y - 1820) / 100, 2) - 0.5628 * (2150 - y);
    }
    t = (y - 1820) / 100;
    return -20 + 32 * t * t;
  }
  function yearFractionOfJd(jd) { return 2000 + (jd - 2451544.5) / 365.2425; }
  function jdeFromJd(jd) { return jd + deltaT(yearFractionOfJd(jd)) / 86400; }
  function jdFromJde(jde) { return jde - deltaT(yearFractionOfJd(jde)) / 86400; }

  // ---------------------------------------------------------------- civil-day helpers
  /** Serial day number of the Date's LOCAL civil date (days since 1970-01-01, timezone-free). */
  function localDayNum(date) {
    return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
  }
  /** Serial day number of the Beijing-time (UTC+8) civil date of an instant. */
  function beijingDayNum(date) {
    return Math.floor((date.getTime() + BEIJING_OFFSET_MS) / DAY_MS);
  }
  /** Local midnight Date for a serial day number. */
  function localDateFromDayNum(n) {
    var u = new Date(n * DAY_MS);
    return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
  }
  function isoFromDayNum(n) {
    var u = new Date(n * DAY_MS);
    return u.getUTCFullYear() + '-' + pad2(u.getUTCMonth() + 1) + '-' + pad2(u.getUTCDate());
  }
  function localKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  // ---------------------------------------------------------------- Sun: truncated VSOP87 (Earth)
  // Each row: A (1e-8 rad), B (rad), C (rad / Julian millennium). Heliocentric longitude L and radius R.
  var VSOP_L = [
    [
      175347046, 0, 0,
      3341656, 4.6692568, 6283.07585,
      34894, 4.6261, 12566.1517,
      3497, 2.7441, 5753.3849,
      3418, 2.8289, 3.5231,
      3136, 3.6277, 77713.7715,
      2676, 4.4181, 7860.4194,
      2343, 6.1352, 3930.2097,
      1324, 0.7425, 11506.7698,
      1273, 2.0371, 529.691,
      1199, 1.1096, 1577.3435,
      990, 5.233, 5884.927,
      902, 2.045, 26.298,
      857, 3.508, 398.149,
      780, 1.179, 5223.694,
      753, 2.533, 5507.553,
      505, 4.583, 18849.228,
      492, 4.205, 775.523,
      357, 2.92, 0.067,
      317, 5.849, 11790.629,
      284, 1.899, 796.298,
      271, 0.315, 10977.079,
      243, 0.345, 5486.778,
      206, 4.806, 2544.314,
      205, 1.869, 5573.143,
      202, 2.458, 6069.777,
      156, 0.833, 213.299,
      132, 3.411, 2942.463,
      126, 1.083, 20.775,
      115, 0.645, 0.98,
      103, 0.636, 4694.003,
      102, 0.976, 15720.839,
      102, 4.267, 7.114,
      99, 6.21, 2146.17,
      98, 0.68, 155.42,
      86, 5.98, 161000.69,
      85, 1.3, 6275.96,
      85, 3.67, 71430.7,
      80, 1.81, 17260.15,
      79, 3.04, 12036.46,
      75, 1.76, 5088.63,
      74, 3.5, 3154.69,
      74, 4.68, 801.82,
      70, 0.83, 9437.76,
      62, 3.98, 8827.39,
      61, 1.82, 7084.9,
      57, 2.78, 6286.6,
      56, 4.39, 14143.5,
      56, 3.47, 6279.55,
      52, 0.19, 12139.55,
      52, 1.33, 1748.02,
      51, 0.28, 5856.48,
      49, 0.49, 1194.45,
      41, 5.37, 8429.24,
      41, 2.4, 19651.05,
      39, 6.17, 10447.39,
      37, 6.04, 10213.29,
      37, 2.57, 1059.38,
      36, 1.71, 2352.87,
      36, 1.78, 6812.77,
      33, 0.59, 17789.85,
      30, 0.44, 83996.85,
      30, 2.74, 1349.87,
      25, 3.16, 4690.48
    ],
    [
      628331966747, 0, 0,
      206059, 2.678235, 6283.07585,
      4303, 2.6351, 12566.1517,
      425, 1.59, 3.523,
      119, 5.796, 26.298,
      109, 2.966, 1577.344,
      93, 2.59, 18849.23,
      72, 1.14, 529.69,
      68, 1.87, 398.15,
      67, 4.41, 5507.55,
      59, 2.89, 5223.69,
      56, 2.17, 155.42,
      45, 0.4, 796.3,
      36, 0.47, 775.52,
      29, 2.65, 7.11,
      21, 5.34, 0.98,
      19, 1.85, 5486.78,
      19, 4.97, 213.3,
      17, 2.99, 6275.96,
      16, 0.03, 2544.31,
      16, 1.43, 2146.17,
      15, 1.21, 10977.08,
      12, 2.83, 1748.02,
      12, 3.26, 5088.63,
      12, 5.27, 1194.45,
      12, 2.08, 4694,
      11, 0.77, 553.57,
      10, 1.3, 6286.6,
      10, 4.24, 1349.87,
      9, 2.7, 242.73,
      9, 5.64, 951.72,
      8, 5.3, 2352.87,
      6, 2.65, 9437.76,
      6, 4.67, 4690.48
    ],
    [
      52919, 0, 0,
      8720, 1.0721, 6283.0758,
      309, 0.867, 12566.152,
      27, 0.05, 3.52,
      16, 5.19, 26.3,
      16, 3.68, 155.42,
      10, 0.76, 18849.23,
      9, 2.06, 77713.77,
      7, 0.83, 775.52,
      5, 4.66, 1577.34,
      4, 1.03, 7.11,
      4, 3.44, 5573.14,
      3, 5.14, 796.3,
      3, 6.05, 5507.55,
      3, 1.19, 242.73,
      3, 6.12, 529.69,
      3, 0.31, 398.15,
      3, 2.28, 553.57,
      2, 4.38, 5223.69,
      2, 3.75, 0.98
    ],
    [
      289, 5.844, 6283.076,
      35, 0, 0,
      17, 5.49, 12566.15,
      3, 5.2, 155.42,
      1, 4.72, 3.52,
      1, 5.3, 18849.23,
      1, 5.97, 242.73
    ],
    [
      114, 3.142, 0,
      8, 4.13, 6283.08,
      1, 3.84, 12566.15
    ],
    [
      1, 3.14, 0
    ]
  ];
  var VSOP_R = [
    [
      100013989, 0, 0,
      1670700, 3.0984635, 6283.07585,
      13956, 3.05525, 12566.1517,
      3084, 5.1985, 77713.7715,
      1628, 1.1739, 5753.3849,
      1576, 2.8469, 7860.4194,
      925, 5.453, 11506.77,
      542, 4.564, 3930.21,
      472, 3.661, 5884.927,
      346, 0.964, 5507.553,
      329, 5.9, 5223.694,
      307, 0.299, 5573.143,
      243, 4.273, 11790.629,
      212, 5.847, 1577.344,
      186, 5.022, 10977.079,
      175, 3.012, 18849.228
    ],
    [
      103019, 1.10749, 6283.07585,
      1721, 1.0644, 12566.1517,
      702, 3.142, 0
    ],
    [
      4359, 5.7846, 6283.0758,
      124, 5.579, 12566.152
    ]
  ];
  function vsopSum(series, tau) {
    var total = 0, tp = 1;
    for (var n = 0; n < series.length; n++) {
      var s = series[n], sum = 0;
      for (var k = 0; k < s.length; k += 3) sum += s[k] * Math.cos(s[k + 1] + s[k + 2] * tau);
      total += sum * tp;
      tp *= tau;
    }
    return total / 1e8;
  }

  /** Nutation in longitude / obliquity (arcsec) and mean obliquity (deg). Meeus ch. 22, 4 largest terms. */
  function nutation(T) {
    var om = (125.04452 - 1934.136261 * T) * RAD;
    var L = (280.4665 + 36000.7698 * T) * RAD;
    var Lm = (218.3165 + 481267.8813 * T) * RAD;
    var dpsi = -17.20 * Math.sin(om) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * om);
    var deps = 9.20 * Math.cos(om) + 0.57 * Math.cos(2 * L) + 0.10 * Math.cos(2 * Lm) - 0.09 * Math.cos(2 * om);
    var eps0 = 23 + 26 / 60 + (21.448 - 46.8150 * T - 0.00059 * T * T + 0.001813 * T * T * T) / 3600;
    return { dpsi: dpsi, deps: deps, eps: eps0 + deps / 3600 };
  }

  /** Sun's geocentric longitude at a JDE (TT). Returns degrees: apparent, and mean-equinox-of-date (no nutation). */
  function sunLongitude(jde) {
    var tau = (jde - 2451545) / 365250;
    var T = tau * 10;
    var Lrad = vsopSum(VSOP_L, tau);
    var R = vsopSum(VSOP_R, tau);
    var theta = Lrad / RAD + 180;          // geocentric = heliocentric + 180
    theta -= 0.09033 / 3600;               // VSOP dynamical equinox -> FK5
    var nut = nutation(T);
    var aberr = -20.4898 / R / 3600;
    return {
      apparent: norm360(theta + nut.dpsi / 3600 + aberr),
      ofDate: norm360(theta + aberr),
      R: R, T: T, nut: nut
    };
  }

  // ---------------------------------------------------------------- 24 solar terms
  // index 0 = 小寒 (first term of the Gregorian year) ... 23 = 冬至. Longitude = 285 + 15 * index (mod 360).
  // English names: one scheme throughout — Minor/Major for the 小/大 pairs (Cold, Heat, Snow); none is "official".
  var TERM_DEFS = [
    ['小寒', 'Xiǎohán', 'Minor Cold'],
    ['大寒', 'Dàhán', 'Major Cold'],
    ['立春', 'Lìchūn', 'Start of Spring'],
    ['雨水', 'Yǔshuǐ', 'Rain Water'],
    ['惊蛰', 'Jīngzhé', 'Awakening of Insects'],
    ['春分', 'Chūnfēn', 'Spring Equinox'],
    ['清明', 'Qīngmíng', 'Clear and Bright'],
    ['谷雨', 'Gǔyǔ', 'Grain Rain'],
    ['立夏', 'Lìxià', 'Start of Summer'],
    ['小满', 'Xiǎomǎn', 'Grain Buds'],
    ['芒种', 'Mángzhòng', 'Grain in Ear'],
    ['夏至', 'Xiàzhì', 'Summer Solstice'],
    ['小暑', 'Xiǎoshǔ', 'Minor Heat'],
    ['大暑', 'Dàshǔ', 'Major Heat'],
    ['立秋', 'Lìqiū', 'Start of Autumn'],
    ['处暑', 'Chǔshǔ', 'End of Heat'],
    ['白露', 'Báilù', 'White Dew'],
    ['秋分', 'Qiūfēn', 'Autumn Equinox'],
    ['寒露', 'Hánlù', 'Cold Dew'],
    ['霜降', 'Shuāngjiàng', 'Frost Descends'],
    ['立冬', 'Lìdōng', 'Start of Winter'],
    ['小雪', 'Xiǎoxuě', 'Minor Snow'],
    ['大雪', 'Dàxuě', 'Major Snow'],
    ['冬至', 'Dōngzhì', 'Winter Solstice']
  ];

  var termCache = {};
  function termsInternal(year) {
    if (termCache[year]) return termCache[year];
    var jan1 = jdFromMs(Date.UTC(year, 0, 1));
    var out = [];
    for (var i = 0; i < 24; i++) {
      var target = (285 + 15 * i) % 360;
      var jde = jan1 + 4.6 + i * 15.2184;
      for (var it = 0; it < 12; it++) {
        var d = norm180(target - sunLongitude(jde).apparent);
        jde += d * 365.2422 / 360;
        if (Math.abs(d) < 1e-8) break;
      }
      var instant = new Date(Math.round(msFromJd(jdFromJde(jde))));
      var bj = beijingDayNum(instant);
      out.push({
        index: i, zh: TERM_DEFS[i][0], pinyin: TERM_DEFS[i][1], en: TERM_DEFS[i][2],
        longitude: target, instantMs: instant.getTime(), dayNum: bj
      });
    }
    termCache[year] = out;
    return out;
  }
  function publicTerm(t) {
    return {
      index: t.index, zh: t.zh, pinyin: t.pinyin, en: t.en,
      instant: new Date(t.instantMs),
      longitude: t.longitude,
      dateBeijing: isoFromDayNum(t.dayNum),      // 'YYYY-MM-DD', the term's calendar day (UTC+8)
      dayStart: localDateFromDayNum(t.dayNum)    // local midnight of that same calendar date
    };
  }

  /** All 24 terms whose instants fall in the given Gregorian year (calendar order, 小寒 first). */
  function solarTerms(year) { return termsInternal(year).map(publicTerm); }

  /** Internal: the term in force on a local civil day number, and the next one. */
  function termAtDay(n, year) {
    var list = termsInternal(year - 1).slice(22).concat(termsInternal(year), termsInternal(year + 1).slice(0, 2));
    var k = 0;
    for (var i = 0; i < list.length; i++) { if (list[i].dayNum <= n) k = i; else break; }
    return { cur: list[k], next: list[k + 1] };
  }

  /**
   * The solar term in force on the Date's local civil day.
   * dayInTerm: 1 on the term's calendar day. daysToNext: whole days until the next term's calendar day.
   * progress: fraction of the way between the two term INSTANTS (clamped 0..1).
   */
  function currentTerm(date) {
    var n = localDayNum(date);
    var r = termAtDay(n, date.getFullYear());
    return {
      term: publicTerm(r.cur),
      next: publicTerm(r.next),
      dayInTerm: n - r.cur.dayNum + 1,
      daysToNext: r.next.dayNum - n,
      lengthDays: r.next.dayNum - r.cur.dayNum,
      progress: clamp01((date.getTime() - r.cur.instantMs) / (r.next.instantMs - r.cur.instantMs))
    };
  }

  // ---------------------------------------------------------------- 七十二候 (72 pentads)
  // Sequence of 《逸周书·时训解》 as fixed in 《月令七十二候集解》 (元·吴澄), in simplified characters, starting at
  // 立春. Each term has three 候: days 1-5, 6-10, and day 11 until the day before the next term (5 or 6 days).
  // Where the transmitted texts differ we follow the reading most often printed today; variants:
  //   雨水二候 候雁北 (also 鸿雁来) · 小暑三候 鹰始鸷 (also 鹰始挚 / 鹰始击 / 鹰乃学习)
  //   秋分二候 蛰虫坯户 (also 培户 / 坏户; 坯 is read péi here) · 小雪二候 天气上升地气下降 (also 上腾)
  //   小寒三候 雉始雊 (also 雉雊) · 大寒初候 鸡始乳 (also 鸡乳) · 大暑初候 腐草为萤 (also 腐草化为萤)
  // Readings: 华 = huā (flower), 见 = xiàn (appear), 乡 = xiàng (向, to face), 为 = wéi.
  // English glosses are literal on purpose; several lines describe folk-biological "transformations".
  var PENTADS = [
    // 立春
    ['东风解冻', 'dōng fēng jiě dòng', 'East wind thaws the ice'],
    ['蛰虫始振', 'zhé chóng shǐ zhèn', 'Hibernating insects begin to stir'],
    ['鱼陟负冰', 'yú zhì fù bīng', 'Fish rise up under the ice'],
    // 雨水
    ['獭祭鱼', 'tǎ jì yú', 'Otters lay out their fish'],
    ['候雁北', 'hòu yàn běi', 'Wild geese fly north'],
    ['草木萌动', 'cǎo mù méng dòng', 'Plants begin to sprout'],
    // 惊蛰
    ['桃始华', 'táo shǐ huā', 'Peach trees begin to blossom'],
    ['仓庚鸣', 'cāng gēng míng', 'Orioles sing'],
    ['鹰化为鸠', 'yīng huà wéi jiū', 'Hawks turn into cuckoos'],
    // 春分
    ['玄鸟至', 'xuán niǎo zhì', 'Swallows arrive'],
    ['雷乃发声', 'léi nǎi fā shēng', 'Thunder begins to sound'],
    ['始电', 'shǐ diàn', 'Lightning begins'],
    // 清明
    ['桐始华', 'tóng shǐ huā', 'Paulownia begins to flower'],
    ['田鼠化为鴽', 'tián shǔ huà wéi rú', 'Voles turn into quails'],
    ['虹始见', 'hóng shǐ xiàn', 'Rainbows begin to appear'],
    // 谷雨
    ['萍始生', 'píng shǐ shēng', 'Duckweed begins to grow'],
    ['鸣鸠拂其羽', 'míng jiū fú qí yǔ', 'Cuckoos preen their feathers'],
    ['戴胜降于桑', 'dài shèng jiàng yú sāng', 'Hoopoes alight on the mulberry'],
    // 立夏
    ['蝼蝈鸣', 'lóu guō míng', 'Mole crickets call'],
    ['蚯蚓出', 'qiū yǐn chū', 'Earthworms come out'],
    ['王瓜生', 'wáng guā shēng', 'Snake gourd vines grow'],
    // 小满
    ['苦菜秀', 'kǔ cài xiù', 'Sow thistle comes into flower'],
    ['靡草死', 'mǐ cǎo sǐ', 'Slender grasses wither'],
    ['麦秋至', 'mài qiū zhì', 'Wheat ripens for harvest'],
    // 芒种
    ['螳螂生', 'táng láng shēng', 'Mantises hatch'],
    ['鵙始鸣', 'jú shǐ míng', 'Shrikes begin to call'],
    ['反舌无声', 'fǎn shé wú shēng', 'The mocking blackbird falls silent'],
    // 夏至
    ['鹿角解', 'lù jiǎo jiě', 'Deer shed their antlers'],
    ['蜩始鸣', 'tiáo shǐ míng', 'Cicadas begin to sing'],
    ['半夏生', 'bàn xià shēng', 'Pinellia sprouts'],
    // 小暑
    ['温风至', 'wēn fēng zhì', 'Warm winds arrive'],
    ['蟋蟀居壁', 'xī shuài jū bì', 'Crickets shelter in the walls'],
    ['鹰始鸷', 'yīng shǐ zhì', 'Young hawks learn to strike'],
    // 大暑
    ['腐草为萤', 'fǔ cǎo wéi yíng', 'Rotting grass turns into fireflies'],
    ['土润溽暑', 'tǔ rùn rù shǔ', 'Earth is damp, air is sultry'],
    ['大雨时行', 'dà yǔ shí xíng', 'Heavy rains come and go'],
    // 立秋
    ['凉风至', 'liáng fēng zhì', 'Cool winds arrive'],
    ['白露降', 'bái lù jiàng', 'White dew falls'],
    ['寒蝉鸣', 'hán chán míng', 'Autumn cicadas sing'],
    // 处暑
    ['鹰乃祭鸟', 'yīng nǎi jì niǎo', 'Hawks lay out their catch'],
    ['天地始肃', 'tiān dì shǐ sù', 'Heaven and earth turn austere'],
    ['禾乃登', 'hé nǎi dēng', 'Grain ripens'],
    // 白露
    ['鸿雁来', 'hóng yàn lái', 'Wild geese arrive'],
    ['玄鸟归', 'xuán niǎo guī', 'Swallows depart'],
    ['群鸟养羞', 'qún niǎo yǎng xiū', 'Birds store up food'],
    // 秋分
    ['雷始收声', 'léi shǐ shōu shēng', 'Thunder falls silent'],
    ['蛰虫坯户', 'zhé chóng péi hù', 'Insects seal their burrows'],
    ['水始涸', 'shuǐ shǐ hé', 'Waters begin to dry up'],
    // 寒露
    ['鸿雁来宾', 'hóng yàn lái bīn', 'The last geese arrive as guests'],
    ['雀入大水为蛤', 'què rù dà shuǐ wéi gé', 'Sparrows enter the sea and become clams'],
    ['菊有黄华', 'jú yǒu huáng huā', 'Chrysanthemums bloom yellow'],
    // 霜降
    ['豺乃祭兽', 'chái nǎi jì shòu', 'Dholes lay out their prey'],
    ['草木黄落', 'cǎo mù huáng luò', 'Leaves yellow and fall'],
    ['蛰虫咸俯', 'zhé chóng xián fǔ', 'Insects all lie dormant'],
    // 立冬
    ['水始冰', 'shuǐ shǐ bīng', 'Water begins to freeze'],
    ['地始冻', 'dì shǐ dòng', 'The ground begins to freeze'],
    ['雉入大水为蜃', 'zhì rù dà shuǐ wéi shèn', 'Pheasants enter the sea and become giant clams'],
    // 小雪
    ['虹藏不见', 'hóng cáng bù xiàn', 'Rainbows hide from sight'],
    ['天气上升地气下降', 'tiān qì shàng shēng dì qì xià jiàng', 'Sky qi rises, earth qi sinks'],
    ['闭塞而成冬', 'bì sè ér chéng dōng', 'All closes up and winter sets in'],
    // 大雪
    ['鹖鴠不鸣', 'hé dàn bù míng', 'The hédàn bird falls silent'],
    ['虎始交', 'hǔ shǐ jiāo', 'Tigers begin to mate'],
    ['荔挺出', 'lì tǐng chū', 'The lì iris sprouts'],
    // 冬至
    ['蚯蚓结', 'qiū yǐn jié', 'Earthworms curl up'],
    ['麋角解', 'mí jiǎo jiě', 'Milu deer shed their antlers'],
    ['水泉动', 'shuǐ quán dòng', 'Springs begin to stir'],
    // 小寒
    ['雁北乡', 'yàn běi xiàng', 'Geese turn north'],
    ['鹊始巢', 'què shǐ cháo', 'Magpies begin to nest'],
    ['雉始雊', 'zhì shǐ gòu', 'Pheasants begin to call'],
    // 大寒
    ['鸡始乳', 'jī shǐ rǔ', 'Hens begin to brood'],
    ['征鸟厉疾', 'zhēng niǎo lì jí', 'Birds of prey fly fierce and fast'],
    ['水泽腹坚', 'shuǐ zé fù jiān', 'Ice is solid to the heart of the lakes']
  ];
  var ORDINAL_ZH = ['初候', '二候', '三候'];
  var ORDINAL_EN = ['First pentad', 'Second pentad', 'Third pentad'];

  /**
   * The 候 in force on the Date's local civil day.
   * index 0 = 立春初候 … 71 = 大寒三候. start/end are LOCAL midnights: start of the pentad's first day and
   * start of the day after its last day (end is exclusive). dayInPentad is 1-based.
   */
  function pentad(date) {
    var n = localDayNum(date);
    var r = termAtDay(n, date.getFullYear());
    var dayInTerm = n - r.cur.dayNum + 1;
    var ord = dayInTerm <= 5 ? 0 : dayInTerm <= 10 ? 1 : 2;
    var startNum = r.cur.dayNum + ord * 5;
    var endNum = ord === 2 ? r.next.dayNum : startNum + 5;
    var idx = mod(r.cur.index - 2, 24) * 3 + ord;
    var p = PENTADS[idx];
    return {
      index: idx, zh: p[0], pinyin: p[1], en: p[2],
      ordinal: ord + 1, ordinalZh: ORDINAL_ZH[ord], ordinalEn: ORDINAL_EN[ord],
      term: publicTerm(r.cur),
      start: localDateFromDayNum(startNum),
      end: localDateFromDayNum(endNum),
      dayInPentad: n - startNum + 1,
      lengthDays: endNum - startNum
    };
  }

  // ---------------------------------------------------------------- 时辰 (12 double-hours)
  // 子时 runs 23:00–01:00 local clock time, then every two hours. Aliases are the Han-dynasty "十二时" names.
  var SHICHEN = [
    ['子', 'zǐ', '鼠', 'Rat', '夜半', 'yè bàn', 'Midnight'],
    ['丑', 'chǒu', '牛', 'Ox', '鸡鸣', 'jī míng', 'Cockcrow'],
    ['寅', 'yín', '虎', 'Tiger', '平旦', 'píng dàn', 'Daybreak'],
    ['卯', 'mǎo', '兔', 'Rabbit', '日出', 'rì chū', 'Sunrise'],
    ['辰', 'chén', '龙', 'Dragon', '食时', 'shí shí', 'Breakfast time'],
    ['巳', 'sì', '蛇', 'Snake', '隅中', 'yú zhōng', 'Mid-morning'],
    ['午', 'wǔ', '马', 'Horse', '日中', 'rì zhōng', 'Midday'],
    ['未', 'wèi', '羊', 'Goat', '日昳', 'rì dié', 'Sun past its height'],
    ['申', 'shēn', '猴', 'Monkey', '晡时', 'bū shí', 'Supper time'],
    ['酉', 'yǒu', '鸡', 'Rooster', '日入', 'rì rù', 'Sunset'],
    ['戌', 'xū', '狗', 'Dog', '黄昏', 'huáng hūn', 'Dusk'],
    ['亥', 'hài', '猪', 'Pig', '人定', 'rén dìng', 'All at rest']
  ];
  var CN_NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  var KE_CLASSIC = ['初刻', '一刻', '二刻', '三刻'];

  /**
   * 时辰 for the Date's local clock time.
   *
   * Convention (documented because sources differ):
   *  - Each 时辰 has two halves of one clock hour: 初 (first, e.g. 子初 = 23:00–24:00) and 正 (second,
   *    e.g. 子正 = 00:00–01:00) — the Qing 时宪历 system that maps one 时辰 onto two Western hours.
   *  - Each half has four 刻 of 15 minutes (96 刻 a day, also the Qing system).
   *  - `ke` (1..8) counts the quarter we are IN across the whole 时辰; `keInHalf` (1..4) within the half.
   *  - `labelZh` is ordinal — "the Nth quarter of this half": 23:00–23:15 = 子初一刻, 23:15–23:30 = 子初二刻,
   *    … 00:15–00:30 = 子正二刻, 00:45–01:00 = 子正四刻. It names the quarter currently elapsing.
   *  - `labelClassicZh` is the historical clock-point naming, which counts quarters COMPLETED: the first
   *    quarter is 初刻, then 一刻, 二刻, 三刻 (23:00 = 子初初刻, 23:15 = 子初一刻, 00:00 = 子正初刻).
   *    Use this one if the display is meant to read like a traditional almanac clock.
   */
  function shichen(date) {
    var h = date.getHours();
    var minutes = h * 60 + date.getMinutes() + date.getSeconds() / 60 + date.getMilliseconds() / 60000;
    var m = mod(minutes + 60, 1440);              // minutes since 23:00
    var idx = Math.floor(m / 120);
    var within = m - idx * 120;                   // 0..120
    var hoursInto = within >= 60 ? 1 : 0;
    var half = hoursInto ? '正' : '初';
    var ke = Math.min(8, Math.floor(within / 15) + 1);
    var keInHalf = ke - hoursInto * 4;
    var s = SHICHEN[idx];
    var start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h - hoursInto, 0, 0, 0);
    var end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h - hoursInto + 2, 0, 0, 0);
    return {
      index: idx, zh: s[0], nameZh: s[0] + '时', pinyin: s[1],
      animalZh: s[2], animalEn: s[3],
      aliasZh: s[4], aliasPinyin: s[5], aliasEn: s[6],
      start: start, end: end,
      progress: clamp01(within / 120),
      half: half, halfEn: hoursInto ? 'second half' : 'first half',
      ke: ke, keInHalf: keInHalf,
      labelZh: s[0] + half + CN_NUM[keInHalf] + '刻',
      labelClassicZh: s[0] + half + KE_CLASSIC[keInHalf - 1]
    };
  }

  // ---------------------------------------------------------------- Moon
  var SYNODIC = 29.530588861;
  // D, M, M', F multipliers and coefficient (1e-6 deg) — Meeus table 47.A, the 32 largest longitude terms.
  var MOON_L = [
    0, 0, 1, 0, 6288774,
    2, 0, -1, 0, 1274027,
    2, 0, 0, 0, 658314,
    0, 0, 2, 0, 213618,
    0, 1, 0, 0, -185116,
    0, 0, 0, 2, -114332,
    2, 0, -2, 0, 58793,
    2, -1, -1, 0, 57066,
    2, 0, 1, 0, 53322,
    2, -1, 0, 0, 45758,
    0, 1, -1, 0, -40923,
    1, 0, 0, 0, -34720,
    0, 1, 1, 0, -30383,
    2, 0, 0, -2, 15327,
    0, 0, 1, 2, -12528,
    0, 0, 1, -2, 10980,
    4, 0, -1, 0, 10675,
    0, 0, 3, 0, 10034,
    4, 0, -2, 0, 8548,
    2, 1, -1, 0, -7888,
    2, 1, 0, 0, -6766,
    1, 0, -1, 0, -5163,
    1, 1, 0, 0, 4987,
    2, -1, 1, 0, 4036,
    2, 0, 2, 0, 3994,
    4, 0, 0, 0, 3861,
    2, 0, -3, 0, 3665,
    0, 1, -2, 0, -2689,
    2, 0, -1, 2, -2602,
    2, -1, -2, 0, 2390,
    1, 0, 1, 0, -2348,
    2, -2, 0, 0, 2236
  ];
  /** Moon's geocentric longitude, mean equinox of date (deg), at a JDE. */
  function moonLongitude(jde) {
    var T = (jde - 2451545) / 36525, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    var Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
    var D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000) * RAD;
    var M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000) * RAD;
    var Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000) * RAD;
    var F = (93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000) * RAD;
    var E = 1 - 0.002516 * T - 0.0000074 * T2;
    var sum = 0;
    for (var k = 0; k < MOON_L.length; k += 5) {
      var mMul = MOON_L[k + 1];
      var e = mMul === 0 ? 1 : (Math.abs(mMul) === 1 ? E : E * E);
      sum += MOON_L[k + 4] * e * Math.sin(MOON_L[k] * D + mMul * M + MOON_L[k + 2] * Mp + MOON_L[k + 3] * F);
    }
    var A1 = (119.75 + 131.849 * T) * RAD, A2 = (53.09 + 479264.290 * T) * RAD;
    sum += 3958 * Math.sin(A1) + 1962 * Math.sin(Lp * RAD - F) + 318 * Math.sin(A2);
    // Ecliptic latitude, 10 largest terms of Meeus table 47.B (good to ~0.02°). Used for illumination and the orbital view.
    var lat = 5128122 * Math.sin(F) + 280602 * Math.sin(Mp + F) + 277693 * Math.sin(Mp - F) +
      173237 * Math.sin(2 * D - F) + 55413 * Math.sin(2 * D - Mp + F) + 46271 * Math.sin(2 * D - Mp - F) +
      32573 * Math.sin(2 * D + F) + 17198 * Math.sin(2 * Mp + F) + 9266 * Math.sin(2 * D + Mp - F) +
      8822 * Math.sin(2 * Mp - F);
    moonLongitude.lastLatitude = lat / 1e6;
    moonLongitude.lastArgument = norm360(F / RAD + sum / 1e6); // longitude from the mean ascending node
    return norm360(Lp + sum / 1e6);
  }
  /** Lit fraction of the disc at a UT Julian day, from the true angular separation (longitude AND latitude). */
  function illuminationAtJd(jd) {
    var jde = jdeFromJd(jd);
    var dl = (moonLongitude(jde) - sunLongitude(jde).ofDate) * RAD;
    var cosPsi = Math.cos(moonLongitude.lastLatitude * RAD) * Math.cos(dl);
    return (1 - cosPsi) / 2;
  }
  /** Elongation Moon - Sun in degrees, 0..360 (0 new, 180 full), at a UT Julian day. */
  function elongationAtJd(jd) {
    var jde = jdeFromJd(jd);
    return norm360(moonLongitude(jde) - sunLongitude(jde).ofDate);
  }
  function solveElongation(jdGuess, targetDeg) {
    var jd = jdGuess;
    for (var i = 0; i < 12; i++) {
      var d = norm180(targetDeg - elongationAtJd(jd));
      jd += d / 12.190749;
      if (Math.abs(d) < 1e-6) break;
    }
    return jd;
  }
  /** Next instant (>= date) at which the phase fraction (0 new, .25 first quarter, .5 full, .75 last) occurs. */
  function nextMoonPhase(date, fraction) {
    var jd = jdFromMs(date.getTime()), target = norm360(fraction * 360);
    var ahead = norm360(target - elongationAtJd(jd));
    var r = solveElongation(jd + ahead / 12.190749, target);
    if (r < jd - 1e-6) r = solveElongation(r + SYNODIC, target);
    return new Date(Math.round(msFromJd(r)));
  }
  /** Most recent instant (<= date) at which the phase fraction occurred. */
  function prevMoonPhase(date, fraction) {
    var jd = jdFromMs(date.getTime()), target = norm360(fraction * 360);
    var behind = norm360(elongationAtJd(jd) - target);
    var r = solveElongation(jd - behind / 12.190749, target);
    if (r > jd + 1e-6) r = solveElongation(r - SYNODIC, target);
    return new Date(Math.round(msFromJd(r)));
  }

  // Phase names — eight names, chosen by the Moon's elongation from the Sun (0° new, 180° full) except
  // for 新月 and 满月, which are tied to the civil day:
  //
  //   新月  New moon                 the local civil day that contains the 朔 instant (isShuoDay)
  //   蛾眉月 Thin waxing crescent     0° – 50°      (up to ~18% lit; roughly 初二–初四)
  //   上弦月 Nearing first quarter    50° – 78°     (~18–40% lit; roughly 初五–初六)
  //   上弦月 First quarter            78° – 102°    (~40–60% lit; the half moon, 初七–初八)
  //   盈凸月 Waxing gibbous           102° – 180°
  //   满月  Full moon                the local civil day that contains the 望 instant (isWangDay)
  //   亏凸月 Waning gibbous           180° – 258°
  //   下弦月 Last quarter             258° – 282°   (~60–40% lit; the half moon, 廿二–廿三)
  //   下弦月 Past last quarter        282° – 310°   (~40–18% lit)
  //   残月  Thin waning crescent     310° – 360°   (under ~18% lit, up to and including the 晦 day)
  //
  // The 18–40% band: Chinese has no separate everyday word for a "fat crescent". 蛾眉月 ("moth-eyebrow
  // moon") properly means the thin sliver, so the broadening crescent is named for the 弦 it is closing on
  // (or leaving) — 上弦月 / 下弦月 — and the English label says "Nearing first quarter" / "Past last
  // quarter" so nobody is told a 25% moon is a half moon. This is an editorial choice.
  // `classicalZh` is 朔 on the 朔 day and 望 on the 望 day, otherwise null: the day before 朔 is 晦, not 朔.
  var MOON_NAMES = [
    ['新月', 'xīn yuè', 'New moon'],
    ['蛾眉月', 'é méi yuè', 'Thin waxing crescent'],
    ['上弦月', 'shàng xián yuè', 'Nearing first quarter'],
    ['上弦月', 'shàng xián yuè', 'First quarter'],
    ['盈凸月', 'yíng tū yuè', 'Waxing gibbous'],
    ['满月', 'mǎn yuè', 'Full moon'],
    ['亏凸月', 'kuī tū yuè', 'Waning gibbous'],
    ['下弦月', 'xià xián yuè', 'Last quarter'],
    ['下弦月', 'xià xián yuè', 'Past last quarter'],
    ['残月', 'cán yuè', 'Thin waning crescent']
  ];
  var MOON_THRESHOLDS = { crescent: 50, quarterFrom: 78, quarterTo: 102 };   // degrees of elongation, mirrored
  function moonNameIndex(elong, isShuoDay, isWangDay) {
    if (isShuoDay) return 0;
    if (isWangDay) return 5;
    var T = MOON_THRESHOLDS;
    if (elong < T.crescent) return 1;
    if (elong < T.quarterFrom) return 2;
    if (elong < T.quarterTo) return 3;
    if (elong < 180) return 4;
    if (elong < 360 - T.quarterTo) return 6;
    if (elong < 360 - T.quarterFrom) return 7;
    if (elong < 360 - T.crescent) return 8;
    return 9;
  }

  /**
   * Moon at an instant.
   *   phase         elongation / 360 (0 new, .5 full).
   *   illumination  lit fraction of the disc from the true Sun–Moon separation, including the Moon's
   *                 ecliptic latitude — so it is not exactly 1 at most full moons and not 0 at most new moons.
   *   illuminationPct  integer percent that is safe to print: 100 only on the 望 day, 0 only on the 朔 day
   *                 (otherwise clamped to 1…99).
   *   ageDays       days since the last new moon; daysToFull / daysToNew: fractional days to the next one.
   *   isShuoDay / isWangDay  true only on the LOCAL civil day that contains the new / full moon instant.
   *   isHuiDay      true on the last day (晦) of the lunar month by the lunar table for the local civil day;
   *                 false when it is not, or when the table does not cover the date.
   */
  function moon(date) {
    var jd = jdFromMs(date.getTime());
    var elong = elongationAtJd(jd);
    var lastNew = prevMoonPhase(date, 0);
    var nextNew = nextMoonPhase(date, 0);
    var nextFull = nextMoonPhase(date, 0.5);
    var n = localDayNum(date);
    var dayStart = localDateFromDayNum(n), dayEnd = localDateFromDayNum(n + 1);
    var isShuoDay = nextMoonPhase(dayStart, 0).getTime() < dayEnd.getTime();
    var isWangDay = nextMoonPhase(dayStart, 0.5).getTime() < dayEnd.getTime();
    var tomorrow = lunarLookup(n + 1);
    var isHuiDay = !!(lunarLookup(n) && tomorrow && tomorrow[1] === 1);
    var nm = MOON_NAMES[moonNameIndex(elong, isShuoDay, isWangDay)];
    var illum = illuminationAtJd(jd);
    var pct = Math.round(illum * 100);
    if (!isWangDay && pct > 99) pct = 99;
    if (!isShuoDay && pct < 1) pct = 1;
    return {
      phase: elong / 360,
      elongation: elong,
      latitude: moonLongitude.lastLatitude,
      argumentOfLatitude: moonLongitude.lastArgument,
      illumination: illum,
      illuminationPct: pct,
      ageDays: (date.getTime() - lastNew.getTime()) / DAY_MS,
      waxing: elong < 180,
      nameZh: nm[0], namePinyin: nm[1], nameEn: nm[2],
      classicalZh: isShuoDay ? '朔' : isWangDay ? '望' : null,
      isShuoDay: isShuoDay, isWangDay: isWangDay, isHuiDay: isHuiDay,
      daysToFull: (nextFull.getTime() - date.getTime()) / DAY_MS,
      daysToNew: (nextNew.getTime() - date.getTime()) / DAY_MS,
      lastNew: lastNew, nextNew: nextNew, nextFull: nextFull
    };
  }

  // ---------------------------------------------------------------- 农历 date (table lookup)
  var LUNAR_MONTH_ZH = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  var LUNAR_MONTH_EN = ['1st month', '2nd month', '3rd month', '4th month', '5th month', '6th month',
    '7th month', '8th month', '9th month', '10th month', '11th month', '12th month'];
  function lunarDayZh(d) {
    if (d <= 10) return '初' + CN_NUM[d];
    if (d < 20) return '十' + CN_NUM[d - 10];
    if (d === 20) return '二十';
    if (d < 30) return '廿' + CN_NUM[d - 20];
    return '三十';
  }
  var lunarOverride = null, lunarExtOverride = null;
  function globalTable(name) {
    if (typeof window !== 'undefined' && window[name]) return window[name];
    if (typeof globalThis !== 'undefined' && globalThis[name]) return globalThis[name];
    return null;
  }
  /** Tests / non-browser hosts can inject the tables: base {"YYYY-MM-DD":[m,d]} and ext {…:[m,d,leap01]}. */
  function setLunarData(table, ext) {
    lunarOverride = table || null;
    if (arguments.length > 1) lunarExtOverride = ext || null;
  }
  /** [month, day, leap01] for a serial day number, from CC_LUNAR first, then CC_LUNAR_EXT; null if unknown. */
  function lunarLookup(n) {
    var key = isoFromDayNum(n);
    var base = lunarOverride || globalTable('CC_LUNAR');
    var hit = base && base[key];
    if (!hit) { var ext = lunarExtOverride || globalTable('CC_LUNAR_EXT'); hit = ext && ext[key]; }
    return hit ? [hit[0], hit[1], hit[2] ? 1 : 0] : null;
  }

  /**
   * Lunar (农历) date of the Date's local civil day, read from the HKO-derived tables CC_LUNAR
   * (2026–2027) and CC_LUNAR_EXT (2028 onward). Returns null outside their coverage.
   * leap: true inside a leap month, whose name is prefixed 闰 (闰五月). daysInMonth (29 | 30) is null only
   * when the month runs past the edge of the tables. 冬月 / 腊月 are the customary names of months 11 / 12.
   */
  function lunarDate(date) {
    var n = localDayNum(date);
    var hit = lunarLookup(n);
    if (!hit) return null;
    var month = hit[0], day = hit[1], leap = hit[2] === 1;
    var first = n - (day - 1);
    var daysInMonth = null;
    var firstHit = lunarLookup(first);
    if (firstHit && firstHit[0] === month && firstHit[1] === 1 && firstHit[2] === hit[2]) {
      var d30 = lunarLookup(first + 29), after = lunarLookup(first + 30);
      if (d30 && d30[1] === 1) daysInMonth = 29;
      else if (d30 && d30[1] === 30 && after && after[1] === 1) daysInMonth = 30;
    }
    var monthZh = (leap ? '闰' : '') + LUNAR_MONTH_ZH[month - 1];
    return {
      month: month, day: day, leap: leap,
      monthZh: monthZh, monthEn: (leap ? 'leap ' : '') + LUNAR_MONTH_EN[month - 1],
      dayZh: lunarDayZh(day),
      label: monthZh + lunarDayZh(day),
      daysInMonth: daysInMonth
    };
  }

  // ---------------------------------------------------------------- 节日 (festivals)
  // Lunar festivals are matched on the lunar table (never in a leap month); 清明 and 冬至 are the days of
  // those solar terms. `en` is the usual English name (or the romanised one where English has none),
  // `note` a short plain gloss.
  var LUNAR_FESTIVALS = [
    [1, 1, 'chunjie', '春节', 'chūn jié', 'Spring Festival', "Lunar New Year's Day"],
    [1, 15, 'yuanxiao', '元宵', 'yuán xiāo', 'Lantern Festival', 'First full moon of the lunar year'],
    [2, 2, 'longtaitou', '龙抬头', 'lóng tái tóu', 'Longtaitou', 'The dragon raises its head'],
    [5, 5, 'duanwu', '端午', 'duān wǔ', 'Dragon Boat Festival', 'Fifth day of the fifth month'],
    [7, 7, 'qixi', '七夕', 'qī xī', 'Qixi', 'Seventh night of the seventh month'],
    [7, 15, 'zhongyuan', '中元', 'zhōng yuán', 'Zhongyuan', 'Ghost Festival'],
    [8, 15, 'zhongqiu', '中秋', 'zhōng qiū', 'Mid-Autumn Festival', 'Full moon of the eighth month'],
    [9, 9, 'chongyang', '重阳', 'chóng yáng', 'Double Ninth', 'Ninth day of the ninth month'],
    [12, 8, 'laba', '腊八', 'là bā', 'Laba', 'Eighth day of the twelfth month'],
    // 小年: 腊月廿三 is the northern date; much of the south keeps 廿四. We mark only the 23rd and say so.
    [12, 23, 'xiaonian', '小年', 'xiǎo nián', 'Xiaonian', 'Little New Year (northern date)']
  ];
  function festivalObj(id, zh, pinyin, en, note) { return { id: id, zh: zh, pinyin: pinyin, en: en, note: note }; }
  /**
   * Festival on the Date's local civil day, or null. 除夕 is the LAST day of 腊月 (the 29th or the 30th,
   * found by looking at the next day in the lunar table). When a lunar festival and a term-day festival
   * fall on the same day the lunar one is returned. Lunar festivals need the lunar table; outside its
   * coverage only 清明 and 冬至 can be returned.
   */
  function festival(date) {
    var n = localDayNum(date);
    var hit = lunarLookup(n);
    if (hit && !hit[2]) {
      var next = lunarLookup(n + 1);
      if (hit[0] === 12 && next && next[0] === 1 && next[1] === 1 && !next[2]) {
        return festivalObj('chuxi', '除夕', 'chú xī', 'Chuxi', "Lunar New Year's Eve");
      }
      for (var i = 0; i < LUNAR_FESTIVALS.length; i++) {
        var f = LUNAR_FESTIVALS[i];
        if (f[0] === hit[0] && f[1] === hit[1]) return festivalObj(f[2], f[3], f[4], f[5], f[6]);
      }
    }
    var t = termAtDay(n, date.getFullYear()).cur;
    if (t.dayNum === n) {
      if (t.index === 6) return festivalObj('qingming', '清明', 'qīng míng', 'Qingming', 'Tomb-sweeping day');
      if (t.index === 23) return festivalObj('dongzhi', '冬至', 'dōng zhì', 'Winter Solstice', 'Longest night of the year');
    }
    return null;
  }

  // ---------------------------------------------------------------- 干支
  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var STEMS_PY = ['jiǎ', 'yǐ', 'bǐng', 'dīng', 'wù', 'jǐ', 'gēng', 'xīn', 'rén', 'guǐ'];
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var BRANCHES_PY = ['zǐ', 'chǒu', 'yín', 'mǎo', 'chén', 'sì', 'wǔ', 'wèi', 'shēn', 'yǒu', 'xū', 'hài'];
  var ZODIAC_ZH = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  var ZODIAC_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

  /**
   * 干支 of the year and the day.
   *
   * YEAR — convention used here: the 干支 year (and the zodiac animal that goes with it) switches at the
   * exact INSTANT of 立春, the rule of the 干支历 / 四柱 tradition, as the product brief asks. Note the other
   * convention in everyday use: most people (and most printed calendars) change the year and the zodiac
   * animal on Lunar New Year's Day (正月初一). The two differ for the days between 立春 and 春节 — e.g. from
   * 立春 on 2027-02-04 the engine already says 丁未 / Goat, while Lunar New Year is 2027-02-06.
   * `yearByLunarNewYear` carries the popular-convention answer when the lunar table covers the date.
   * Anchor: 1984 = 甲子.
   *
   * DAY — a continuous 60-day count, switching at LOCAL civil midnight (not at 23:00 子初, the 早子时 rule
   * some almanacs use). Anchors: 2000-01-01 = 戊午 and 1949-10-01 = 甲子 (both satisfied by the formula
   * (JDN + 49) mod 60, where JDN is the Julian day number of the civil date).
   */
  function ganzhi(date) {
    var y = date.getFullYear();
    var lichun = termsInternal(y)[2].instantMs;
    var gy = date.getTime() < lichun ? y - 1 : y;
    var yi = mod(gy - 4, 60);
    var n = localDayNum(date);
    var di = mod(n + 2440588 + 49, 60);            // JDN of 1970-01-01 is 2440588
    var out = {
      year: gy,
      yearZh: STEMS[yi % 10] + BRANCHES[yi % 12],
      yearPinyin: STEMS_PY[yi % 10] + ' ' + BRANCHES_PY[yi % 12],
      zodiacZh: ZODIAC_ZH[yi % 12], zodiacEn: ZODIAC_EN[yi % 12],
      dayZh: STEMS[di % 10] + BRANCHES[di % 12],
      dayPinyin: STEMS_PY[di % 10] + ' ' + BRANCHES_PY[di % 12],
      yearByLunarNewYear: null
    };
    var ld = lunarDate(date);
    if (ld) {
      // Lunar months 11–12 seen in Jan/Feb still belong to the previous lunar year.
      var ly = (date.getMonth() < 3 && ld.month >= 11) ? y - 1 : y;
      var li = mod(ly - 4, 60);
      out.yearByLunarNewYear = {
        year: ly, yearZh: STEMS[li % 10] + BRANCHES[li % 12],
        zodiacZh: ZODIAC_ZH[li % 12], zodiacEn: ZODIAC_EN[li % 12]
      };
    }
    return out;
  }

  // ---------------------------------------------------------------- Sun position
  function sunEquatorial(jd, lonDeg) {
    var s = sunLongitude(jdeFromJd(jd));
    var eps = s.nut.eps * RAD, lam = s.apparent * RAD;
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / RAD;
    var dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var Tu = (jd - 2451545) / 36525;
    var gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * Tu * Tu;
    var gast = gmst + s.nut.dpsi / 3600 * Math.cos(eps);
    return { H: norm180(gast + lonDeg - ra), dec: dec };   // H: local hour angle, deg, west positive
  }
  function refractionDeg(h) {        // NOAA piecewise approximation, h = geometric elevation in degrees
    if (h > 85) return 0;
    var te = Math.tan(h * RAD), r;
    if (h > 5) r = 58.1 / te - 0.07 / (te * te * te) + 0.000086 / Math.pow(te, 5);
    else if (h > -0.575) r = 1735 + h * (-518.2 + h * (103.4 + h * (-12.79 + h * 0.711)));
    else r = -20.774 / te;
    return r / 3600;
  }
  var SUN_H0 = -0.833;               // standard rise/set altitude: refraction 34' + semi-diameter 16'

  /**
   * Sun for an observer at lat/lon (degrees, east and north positive) at the given instant.
   * elevation: apparent (refraction-corrected) altitude in degrees; azimuth: 0 = N, clockwise.
   * solarNoon / sunrise / sunset belong to the Date's LOCAL civil day (the transit nearest 12:00 local
   * clock time, and the rise/set either side of it); sunrise/sunset are null in polar day or polar night.
   * phase: 'night' below -6° (civil twilight), 'dawn' / 'dusk' from -6° to +6° before / after solar noon,
   * otherwise 'day'.
   */
  function sun(date, lat, lon) {
    if (typeof lat !== 'number' || isNaN(lat)) lat = 39.9042;     // default: Beijing
    if (typeof lon !== 'number' || isNaN(lon)) lon = 116.4074;
    var phi = lat * RAD;
    var jd = jdFromMs(date.getTime());
    var p = sunEquatorial(jd, lon);
    var Hr = p.H * RAD;
    var sinAlt = Math.sin(phi) * Math.sin(p.dec) + Math.cos(phi) * Math.cos(p.dec) * Math.cos(Hr);
    var geo = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
    var elevation = geo + refractionDeg(geo);
    var azimuth = norm360(Math.atan2(Math.sin(Hr), Math.cos(Hr) * Math.sin(phi) - Math.tan(p.dec) * Math.cos(phi)) / RAD + 180);

    var tn = jdFromMs(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0).getTime());
    for (var i = 0; i < 4; i++) tn -= sunEquatorial(tn, lon).H / 360.9856;
    function horizon(sign) {
      var t = tn + sign * 0.25;
      for (var k = 0; k < 6; k++) {
        var q = sunEquatorial(t, lon);
        var c = (Math.sin(SUN_H0 * RAD) - Math.sin(phi) * Math.sin(q.dec)) / (Math.cos(phi) * Math.cos(q.dec));
        if (c > 1 || c < -1 || isNaN(c)) return null;
        var H0 = Math.acos(c) / RAD;
        t += norm180(sign * H0 - q.H) / 360.9856;
      }
      return new Date(Math.round(msFromJd(t)));
    }
    var phase = elevation < -6 ? 'night' : elevation < 6 ? (p.H < 0 ? 'dawn' : 'dusk') : 'day';
    return {
      elevation: elevation, azimuth: azimuth,
      sunrise: horizon(-1), sunset: horizon(1),
      solarNoon: new Date(Math.round(msFromJd(tn))),
      phase: phase,
      declination: p.dec / RAD, hourAngle: p.H
    };
  }

  // ---------------------------------------------------------------- Moon in the observer's sky
  /**
   * How the Moon hangs in the sky for an observer at lat/lon (degrees, north and east positive).
   *   altitude     geocentric altitude in degrees (no parallax or refraction: it can be ~1° off at the horizon)
   *   isUp         altitude > 0
   *   brightLimb   position angle of the middle of the lit edge, degrees from celestial north through east
   *                (Meeus ch. 48). About 270 for a waxing Moon and 90 for a waning one, give or take ~25°.
   *   parallactic  position angle of the zenith, same convention (Meeus ch. 14). 0 when the Moon is due
   *                south on the meridian, negative while it is rising, positive while it is setting.
   *   tilt         the parallactic angle to DRAW with: the real one while the Moon is up; otherwise the one it
   *                will have at its highest (0 if it passes south of the zenith, 180 if north).
   * Seen with the zenith up, the lit edge points (brightLimb - tilt) degrees anticlockwise from straight up.
   */
  function moonSky(date, lat, lon) {
    if (typeof lat !== 'number' || isNaN(lat)) lat = 39.9042;
    if (typeof lon !== 'number' || isNaN(lon)) lon = 116.4074;
    var jd = jdFromMs(date.getTime()), jde = jdeFromJd(jd);
    var s = sunLongitude(jde);
    var eps = s.nut.eps * RAD;
    var lam = (moonLongitude(jde) + s.nut.dpsi / 3600) * RAD, bet = moonLongitude.lastLatitude * RAD;
    var ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps), Math.cos(lam));
    var dec = Math.asin(Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam));
    var ls = s.apparent * RAD;
    var ras = Math.atan2(Math.cos(eps) * Math.sin(ls), Math.cos(ls)), decs = Math.asin(Math.sin(eps) * Math.sin(ls));
    var Tu = (jd - 2451545) / 36525;
    var gast = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * Tu * Tu + s.nut.dpsi / 3600 * Math.cos(eps);
    var H = norm180(gast + lon - ra / RAD) * RAD, phi = lat * RAD;
    var sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
    var alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
    var da = ras - ra;
    var chi = Math.atan2(Math.cos(decs) * Math.sin(da), Math.sin(decs) * Math.cos(dec) - Math.cos(decs) * Math.sin(dec) * Math.cos(da)) / RAD;
    var q = Math.atan2(Math.sin(H), Math.tan(phi) * Math.cos(dec) - Math.sin(dec) * Math.cos(H)) / RAD;
    var up = alt > 0;
    return {
      altitude: alt, isUp: up, declination: dec / RAD, hourAngle: H / RAD,
      brightLimb: norm360(chi), parallactic: q,
      tilt: up ? q : (phi >= dec ? 0 : 180)
    };
  }

  // ---------------------------------------------------------------- 九九消寒
  var NINE_ZH = ['一九', '二九', '三九', '四九', '五九', '六九', '七九', '八九', '九九'];

  /**
   * 数九 — the eighty-one days of winter, nine "nines", counted from 冬至.
   *
   * Day 1 (一九 day 1) is the civil day whose date equals the Beijing-time date of the 冬至 instant
   * (this is the common "冬至起九" rule; a minority tradition starts on the first 壬 day after 冬至).
   *
   * Windows, by the Date's local civil day:
   *   'during' — from 冬至 day through the 81st day (ends around 12 March).
   *   'before' — from 立冬 day (early November, the start of winter) until the day before 冬至.
   *   'after'  — from the day after the 81st day until the day before the next 立冬.
   * Fields:
   *   dongzhi     local midnight of the 冬至 day this state refers to: the coming one ('before'), the
   *               current count's ('during'), or the count just finished ('after').
   *   daysUntil   whole days until the NEXT 冬至 day (0 while 'during').
   *   end         local midnight after the 81st day (exclusive end); lastDay = local midnight of day 81.
   *   nextDongzhi local midnight of the next 冬至 day that has not started yet ('during': next winter's).
   */
  function xiaohan(date) {
    var n = localDayNum(date), y = date.getFullYear();
    var dPrev = termsInternal(y - 1)[23].dayNum;
    var dCur = termsInternal(y)[23].dayNum;
    var dNext = termsInternal(y + 1)[23].dayNum;
    var state, base, upcoming;
    if (n >= dCur) { state = 'during'; base = dCur; upcoming = dNext; }
    else if (n < dPrev + 81) { state = 'during'; base = dPrev; upcoming = dCur; }
    else if (n >= termsInternal(y)[20].dayNum) { state = 'before'; base = dCur; upcoming = dCur; }
    else { state = 'after'; base = dPrev; upcoming = dCur; }
    var dayIndex = state === 'during' ? n - base + 1 : null;
    var nine = dayIndex ? Math.floor((dayIndex - 1) / 9) + 1 : null;
    return {
      state: state,
      dongzhi: localDateFromDayNum(base),
      daysUntil: state === 'during' ? 0 : upcoming - n,
      dayIndex: dayIndex,
      nine: nine,
      dayInNine: dayIndex ? ((dayIndex - 1) % 9) + 1 : null,
      nineZh: nine ? NINE_ZH[nine - 1] : null,
      end: localDateFromDayNum(base + 81),
      lastDay: localDateFromDayNum(base + 80),
      nextDongzhi: localDateFromDayNum(upcoming)
    };
  }

  // ---------------------------------------------------------------- 节气色 (term colours)
  // OUR OWN EDITORIAL SELECTION: one traditional Chinese colour name per solar term, chosen by this team
  // for seasonal fit (the note after each row says why). It is not taken from, and does not follow, the
  // term-to-colour scheme of any book or published palette. The names are genuine traditional colour
  // words; traditional names have no canonical sRGB value, so `hex` / `hexNight` are our renderings,
  // tuned to work as an accent (contrast >= 3:1) on paper #f6f2e8 and on ink-black #0d0e0c. Pale colours
  // (月白, 天青, 缃色, 藕荷 …) are therefore deepened on paper and shown closer to their true value at night.
  // The last column, `hexTrue`, is the tone itself with no contrast adjustment — for swatches, never for
  // text. These follow the commonly circulated modern sRGB approximations of each name (月白 a very pale
  // blue-white, 缃色 a light yellow, 天青 a pale sky celadon, 藕荷 a pale pinkish lilac …).
  var TERM_COLORS = [
    ['黛蓝', 'dài lán', 'Indigo slate', '#425066', '#8fa3bf', '#425066'],        // 小寒 — far hills in deep winter
    ['玄青', 'xuán qīng', 'Blue-black', '#3d3b4f', '#9a97b8', '#3d3b4f'],         // 大寒 — the darkest of the year
    ['葱绿', 'cōng lǜ', 'Scallion green', '#5a8a1f', '#a6d05a', '#9ed900'],       // 立春 — first tender shoots
    ['天青', 'tiān qīng', 'Sky blue-green', '#3f8791', '#9fd0d4', '#bcdde0'],     // 雨水 — the sky after rain
    ['桃红', 'táo hóng', 'Peach-blossom pink', '#c9506b', '#f2909f', '#f47983'],  // 惊蛰 — 桃始华
    ['竹青', 'zhú qīng', 'Bamboo green', '#5f7f4c', '#9dbb85', '#789262'],        // 春分 — new bamboo
    ['艾绿', 'ài lǜ', 'Mugwort green', '#4f8a70', '#a4d6bf', '#a4e2c6'],          // 清明 — mugwort for 青团
    ['丁香', 'dīng xiāng', 'Lilac', '#8a63a8', '#c9a8e0', '#cca4e3'],             // 谷雨 — late-spring blossom
    ['石绿', 'shí lǜ', 'Malachite green', '#1f7f6c', '#57bfa6', '#1e9e7a'],       // 立夏 — full leaf
    ['缃色', 'xiāng sè', 'Pale silk yellow', '#9a7612', '#f0c84a', '#f0c239'],    // 小满 — wheat turning
    ['梅子青', 'méi zǐ qīng', 'Green-plum celadon', '#4d8a6a', '#a9d3b5', '#a5cdb0'], // 芒种 — plums and plum rains
    ['石榴红', 'shí liú hóng', 'Pomegranate red', '#c63a22', '#f2674a', '#f20c00'],   // 夏至 — pomegranate in flower
    ['藕荷', 'ǒu hé', 'Lotus mauve', '#a0627f', '#e0b3c6', '#e4c6d0'],            // 小暑 — lotus ponds
    ['胭脂', 'yān zhī', 'Rouge red', '#9d2933', '#e0626c', '#9d2933'],            // 大暑 — the height of heat
    ['秋香', 'qiū xiāng', 'Autumn olive-yellow', '#8a7410', '#d9b93a', '#d9b611'], // 立秋 — first yellowing
    ['藤黄', 'téng huáng', 'Gamboge yellow', '#a66a00', '#ffb61e', '#ffb61e'],    // 处暑 — 禾乃登, ripe grain
    ['月白', 'yuè bái', 'Moon white', '#4f8496', '#d6ecf0', '#d6ecf0'],           // 白露 — dew under the moon
    ['琥珀', 'hǔ pò', 'Amber', '#a85a1c', '#e09548', '#ca6924'],                  // 秋分 — osmanthus and low sun
    ['绛紫', 'jiàng zǐ', 'Crimson purple', '#8c4356', '#c9869a', '#8c4356'],      // 寒露 — late-autumn foliage
    ['赭石', 'zhě shí', 'Ochre brown', '#845a33', '#c79463', '#845a33'],          // 霜降 — 草木黄落
    ['鸦青', 'yā qīng', 'Crow blue-black', '#424c50', '#93a3a8', '#424c50'],      // 立冬 — bare branches
    ['苍色', 'cāng sè', 'Ash blue-grey', '#5a6f73', '#9fb3b6', '#75878a'],        // 小雪 — overcast sky
    ['霁蓝', 'jì lán', 'Clearing-sky blue', '#24468f', '#7f9be0', '#24468f'],     // 大雪 — sky clearing after snow
    ['花青', 'huā qīng', 'Indigo', '#1f3f73', '#7d9fd6', '#003472']               // 冬至 — the longest night
  ];
  /** Accent colour of the solar term in force on the Date's local civil day (our editorial pick). */
  function termColor(date) {
    var t = termAtDay(localDayNum(date), date.getFullYear()).cur;
    var c = TERM_COLORS[t.index];
    return { zh: c[0], pinyin: c[1], en: c[2], hex: c[3], hexNight: c[4], hexTrue: c[5], termZh: t.zh, termIndex: t.index };
  }

  // ---------------------------------------------------------------- export
  var api = {
    solarTerms: solarTerms,
    currentTerm: currentTerm,
    pentad: pentad,
    shichen: shichen,
    moon: moon,
    moonSky: moonSky,
    lunarDate: lunarDate,
    ganzhi: ganzhi,
    sun: sun,
    xiaohan: xiaohan,
    termColor: termColor,
    festival: festival,
    // extras (beyond the contract)
    nextMoonPhase: nextMoonPhase,
    prevMoonPhase: prevMoonPhase,
    setLunarData: setLunarData,
    deltaT: deltaT,
    data: {
      terms: TERM_DEFS.map(function (t, i) { return { index: i, zh: t[0], pinyin: t[1], en: t[2] }; }),
      pentads: PENTADS.map(function (p, i) {
        return { index: i, zh: p[0], pinyin: p[1], en: p[2], termIndex: (Math.floor(i / 3) + 2) % 24, ordinal: (i % 3) + 1 };
      }),
      shichen: SHICHEN.map(function (s, i) {
        return { index: i, zh: s[0], nameZh: s[0] + '时', pinyin: s[1], animalZh: s[2], animalEn: s[3],
          aliasZh: s[4], aliasPinyin: s[5], aliasEn: s[6], startHour: (23 + 2 * i) % 24 };
      }),
      moonPhases: MOON_NAMES.map(function (m) { return { zh: m[0], pinyin: m[1], en: m[2] }; }),
      moonThresholds: MOON_THRESHOLDS,
      festivals: LUNAR_FESTIVALS.map(function (f) { return { month: f[0], day: f[1], id: f[2], zh: f[3], pinyin: f[4], en: f[5], note: f[6] }; }),
      termColors: TERM_COLORS.map(function (c, i) {
        return { termIndex: i, termZh: TERM_DEFS[i][0], zh: c[0], pinyin: c[1], en: c[2], hex: c[3], hexNight: c[4], hexTrue: c[5] };
      }),
      nines: NINE_ZH.slice()
    }
  };

  if (typeof window !== 'undefined') window.CCAlmanac = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
