/* CCChina Desk — face `xiaohan` 九九消寒 (Counting Out the Cold).
   九九消寒图 after 《帝京景物略》: one branch of plain plum blossom, nine blossoms × nine petals = 81 petals,
   one petal coloured per day from the Winter Solstice. Blossom k is 「k九」; its petals fill outer ring first
   (days 1–5, clockwise from the top), then the inner four (days 6–9).

   The drawing is ink painting translated into vector, generated once per layout from a fixed skeleton and a
   fixed seed, so it never changes:
   · every stroke is laid in three semi-transparent passes (wet edge, body, dark core) → 浓淡 inside the stroke;
     old wood is driest and palest, new shoots wettest and blackest; overlaps at joints darken like real ink;
   · old wood is built from separate angular strokes, each with a pressed start (顿笔) and a blunt, frayed end,
     with 飞白 streaks masked along the stroke; young shoots are single straight springy strokes that lift;
   · blossoms are 圈梅: each petal circled with a broken thick-thin ink line, hidden lines removed by geometry
     (no knock-out, wood shows through unpainted petals); the cinnabar is a 没骨 wash that pools at one edge. */
(function () {
  'use strict';
  if (!window.CCDesk) return;

  var TAU = Math.PI * 2;
  var NINES = ['一九', '二九', '三九', '四九', '五九', '六九', '七九', '八九', '九九'];
  var ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'];
  var DIGIT = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December'];
  var QUOTE = ['日冬至', '画素梅一枝', '为瓣八十有一', '日染一瓣', '瓣尽而九九出', '则春深矣'];
  var QUOTE_EN = 'Draw a plum branch of eighty-one petals and colour one a day; when all are painted, spring is deep.';
  var CITE = 'Liu Tong & Yu Yizheng, <i>Dijing jingwu lüe</i>, 1635';

  var CITE_ZH = '明《帝京景物略》';
  var WEEK_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  // Language: ctx.lang ('en' | 'zh') wins when the shell provides it; until then ?lang= is honoured for QA.
  var lang = 'en', qsLang = null;
  try { qsLang = new URLSearchParams(window.location.search).get('lang'); } catch (e) {}
  function langOf(ctx) {
    var l = ctx && ctx.lang;
    if (l !== 'en' && l !== 'zh') l = qsLang;
    return l === 'zh' ? 'zh' : 'en';
  }

  function zhNum(n) {            // 1..99
    if (n < 10) return DIGIT[n];
    var t = Math.floor(n / 10), o = n % 10;
    return (t > 1 ? DIGIT[t] : '') + '十' + DIGIT[o];
  }
  function dayNum(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }

  // ------------------------------------------------------------------ the count
  function status(ctx) {
    if (!ctx || !ctx.almanac || typeof ctx.almanac.xiaohan !== 'function' || !ctx.now) return null;
    var x;
    try { x = ctx.almanac.xiaohan(ctx.now); } catch (e) { return null; }
    if (!x) return null;
    if (x.state === 'before') return { state: 'before', painted: 0, today: 0, x: x };
    if (x.state === 'during') return { state: 'during', painted: x.dayIndex, today: x.dayIndex, x: x };
    var since = dayNum(ctx.now) - dayNum(x.end);          // 0 on the first day after day 81
    if (since >= 0 && since < 15) return { state: 'after', painted: 81, today: 0, x: x };
    return null;
  }

  // ------------------------------------------------------------------ skeleton (landscape space 1600×1000)
  // k: 'old' wood | 'mid' | 'young' shoot. p: points. w: [start, end] brush width. end: 'blunt' | 'lift'.
  // bow: sideways spring of a two-point shoot (fraction of its length). behind: index of the stroke it passes behind.
  // Old wood is a 之 of separate straight strokes that overshoot each other at the joints.
  var STROKES = [
    { k: 'old', p: [[1620, 1012], [1500, 860]], w: [72, 62], end: 'blunt', bow: 0.02 },            // 0 trunk
    { k: 'old', p: [[1508, 880], [1454, 632]], w: [60, 49], end: 'blunt', bow: -0.02 },            // 1 stands up
    { k: 'old', p: [[1478, 652], [1186, 590]], w: [47, 36], end: 'blunt', bow: 0.025 },            // 2 breaks left (横斜)
    { k: 'old', p: [[1208, 606], [1118, 436]], w: [34, 26], end: 'blunt', bow: -0.02 },            // 3 up again
    { k: 'old', p: [[1136, 452], [928, 522]], w: [25, 17], end: 'blunt', bow: 0.03 },              // 4 folds down-left
    { k: 'old', p: [[946, 514], [878, 438]], w: [15, 11], end: 'blunt', bow: 0 },                  // 5 broken stub
    { k: 'mid', p: [[1458, 660], [1480, 480], [1452, 318]], w: [21, 12], end: 'blunt' },           // 6 Y1 rises
    { k: 'young', p: [[1456, 334], [1410, 150]], w: [10, 5], end: 'lift', bow: 0.03 },             // 7 Y1b
    { k: 'young', p: [[1126, 456], [1100, 126]], w: [11, 4.5], end: 'lift', bow: -0.03 },          // 8 Y2 the long bare shoot
    { k: 'young', p: [[1034, 490], [900, 250]], w: [9.5, 4.5], end: 'lift', bow: 0.03 },           // 9 Y3
    { k: 'young', p: [[886, 448], [690, 380]], w: [8.5, 4], end: 'lift', bow: -0.05 },             // 10 Y4
    { k: 'young', p: [[936, 520], [820, 676]], w: [8.5, 4.5], end: 'lift', bow: 0.05 },            // 11 Y5 hangs
    { k: 'young', p: [[1486, 800], [1250, 470]], w: [11, 5], end: 'lift', bow: 0.02, behind: 2 }   // 12 Y6 crosses behind
  ];
  // buds: paired ovals hugging a shoot: [stroke, t, side]
  var BUDS = [[7, 0.55, 1], [7, 0.86, -1], [8, 0.3, -1], [8, 0.62, 1], [8, 0.84, -1], [9, 0.8, 1], [9, 0.94, -1],
    [10, 0.55, 1], [11, 0.5, -1], [6, 0.72, -1], [12, 0.3, -1]];
  // nine blossoms in order of time: [x, y, radius, label°, squash (1 = frontal, <1 = three-quarter view), label° in portrait, x and y in portrait (if the blossom moves)]
  var BLOSSOMS = [[1552, 752, 47, 270, 1], [1408, 468, 53, 235, 1, 90], [1510, 362, 41, 300, 0.7, 270], [1210, 432, 46, 270, 1],
    [1030, 350, 52, 270, 1], [870, 300, 40, 270, 0.72], [786, 352, 45, 270, 1, 90, 792, 474], [652, 366, 37, 180, 0.7, 270],
    [790, 724, 47, 180, 1]];

  var LAYOUTS = {
    landscape: { w: 1600, h: 1000, k: 1, line: 1, map: function (x, y) { return [x - 40, y]; } },
    portrait: { w: 1000, h: 1400, k: 1.32, line: 1.45, map: function (x, y) { return [(x - 570) * 0.92, y * 1.4 - 24]; } }
  };

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function f(n) { return Math.round(n * 10) / 10; }

  // Catmull-Rom through points → cubic Béziers. `k` < 1 keeps corners tighter.
  function spline(P, closed, k) {
    var n = P.length, d = 'M' + f(P[0][0]) + ' ' + f(P[0][1]), i, last = closed ? n : n - 1;
    k = (k == null ? 1 : k) / 6;
    function at(j) { return closed ? P[(j + n) % n] : P[Math.max(0, Math.min(n - 1, j))]; }
    for (i = 0; i < last; i++) {
      var p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      d += 'C' + f(p1[0] + (p2[0] - p0[0]) * k) + ' ' + f(p1[1] + (p2[1] - p0[1]) * k) + ' ' +
        f(p2[0] - (p3[0] - p1[0]) * k) + ' ' + f(p2[1] - (p3[1] - p1[1]) * k) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + (closed ? 'Z' : '');
  }

  // smooth low-frequency noise, one value per sample
  function wobble(n, step, amp, rnd) {
    var out = [], a = (rnd() - 0.5) * 2, b = (rnd() - 0.5) * 2, i;
    for (i = 0; i < n; i++) {
      var u = (i % step) / step;
      if (i && u === 0) { a = b; b = (rnd() - 0.5) * 2; }
      var s = u * u * (3 - 2 * u);
      out.push((a + (b - a) * s) * amp);
    }
    return out;
  }

  // Centre line of a stroke, sampled every ~11 units, with tangent/normal and brush width at each sample.
  function lay(spec, map, rnd, wk) {
    var P = spec.p.map(function (q) { return map(q[0], q[1]); }), S = [], i, j;
    if (P.length === 2) {
      var dx = P[1][0] - P[0][0], dy = P[1][1] - P[0][1], len = Math.hypot(dx, dy), bow = (spec.bow || 0) * len;
      var cx = (P[0][0] + P[1][0]) / 2 - dy / len * bow * 2, cy = (P[0][1] + P[1][1]) / 2 + dx / len * bow * 2;
      var n = Math.max(6, Math.round(len / 11));
      for (i = 0; i <= n; i++) {
        var t = i / n, m = 1 - t;
        S.push({ x: m * m * P[0][0] + 2 * m * t * cx + t * t * P[1][0], y: m * m * P[0][1] + 2 * m * t * cy + t * t * P[1][1] });
      }
    } else {
      S.push({ x: P[0][0], y: P[0][1] });
      for (i = 1; i < P.length; i++) {
        var A = P[i - 1], B = P[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]), k = Math.max(2, Math.round(L / 11));
        for (j = 1; j <= k; j++) S.push({ x: A[0] + (B[0] - A[0]) * j / k, y: A[1] + (B[1] - A[1]) * j / k });
      }
    }
    var total = 0;
    S[0].s = 0;
    for (i = 1; i < S.length; i++) { total += Math.hypot(S[i].x - S[i - 1].x, S[i].y - S[i - 1].y); S[i].s = total; }
    var w0 = spec.w[0] * (wk || 1), w1 = spec.w[1] * (wk || 1), N = S.length;
    var ja = wobble(N, 4, 1, rnd), jb = wobble(N, 5, 1, rnd), jc = wobble(N, 7, 1, rnd);
    for (i = 0; i < N; i++) {
      var q0 = S[Math.max(0, i - 1)], q1 = S[Math.min(N - 1, i + 1)], dl = Math.hypot(q1.x - q0.x, q1.y - q0.y) || 1;
      S[i].tx = (q1.x - q0.x) / dl; S[i].ty = (q1.y - q0.y) / dl; S[i].nx = -S[i].ty; S[i].ny = S[i].tx;
      var tt = S[i].s / total, w = w0 + (w1 - w0) * tt;
      w *= 1 - 0.1 * Math.sin(Math.PI * tt);                                   // the brush lifts in travel
      w += w0 * (spec.k === 'old' ? 0.08 : 0.24) * Math.exp(-Math.pow(S[i].s / (w0 * 0.7 + 5), 2));         // 顿笔: pressed start
      if (spec.end === 'lift') {
        var tail = Math.max(26, w1 * 5), u = total - S[i].s;
        if (u < tail) w *= 0.34 + 0.66 * Math.pow(u / tail, 0.75);             // lifted, not a needle
      }
      if (spec.k === 'old') w *= (0.66 + 0.34 * Math.min(1, S[i].s / (w0 * 0.55))) * (0.74 + 0.26 * Math.min(1, (total - S[i].s) / (w1 * 0.7)));   // old wood: the brush enters, then bears down
      w *= 1 + jc[i] * 0.07;
      S[i].w = w; S[i].t = tt;
      var rough = spec.k === 'old' ? 0.11 : 0.05;
      S[i].a = ja[i] * Math.min(4.5, w * rough); S[i].b = jb[i] * Math.min(2.6, w * rough * 0.6);
    }
    S.total = total;
    return S;
  }

  // A filled ribbon along samples i0..i1. scale = share of the brush width, shift = sideways (fraction of width).
  function ribbon(S, i0, i1, scale, shift, capS, capE, rnd) {
    var Lp = [], Rp = [], i, s;
    for (i = i0; i <= i1; i++) {
      s = S[i];
      var h = s.w * scale / 2, sh = s.w * shift, e = rnd ? (rnd() - 0.5) * Math.min(1.4, s.w * 0.04) : 0;
      Lp.push([s.x + s.nx * (sh + h + s.a * scale + e), s.y + s.ny * (sh + h + s.a * scale + e)]);
      Rp.push([s.x + s.nx * (sh - h - s.b * scale), s.y + s.ny * (sh - h - s.b * scale)]);
    }
    var pts = [], a = S[i0], b = S[i1];
    if (capS) pts.push([a.x + a.nx * a.w * shift - a.tx * a.w * scale * capS, a.y + a.ny * a.w * shift - a.ty * a.w * scale * capS]);
    pts = pts.concat(Lp);
    if (capE) pts.push([b.x + b.nx * b.w * shift + b.tx * b.w * scale * capE, b.y + b.ny * b.w * shift + b.ty * b.w * scale * capE]);
    return spline(pts.concat(Rp.reverse()), true, 0.62);
  }

  // 飞白: a streak of bare paper along the stroke. open = it runs out through the end of the stroke (a frayed end).
  function streak(S, i0, i1, off, th, open) {
    var up = [], down = [], i;
    for (i = i0; i <= i1; i++) {
      var s = S[i], t = (i - i0) / (i1 - i0 || 1), o = off * s.w;
      var h = (open ? Math.pow(t, 1.3) : Math.sin(Math.PI * Math.pow(t, 0.8))) * th * s.w;
      up.push([s.x + s.nx * (o + h), s.y + s.ny * (o + h)]);
      down.push([s.x + s.nx * (o - h), s.y + s.ny * (o - h)]);
    }
    if (open) { var e = S[i1]; up.push([e.x + e.nx * off * e.w + e.tx * e.w, e.y + e.ny * off * e.w + e.ty * e.w]); }
    return spline(up.concat(down.reverse()), true, 0.7);
  }

  function inside(p, poly) {
    var c = false, i, j;
    for (i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function polyD(P) { return spline(P, true, 1); }

  // One petal: a hand-drawn round, a touch narrower toward the blossom's heart.
  function petalPts(cx, cy, r, ang, rnd, aff, n) {
    var pts = [], k, p1 = rnd() * TAU, p2 = rnd() * TAU, ca = Math.cos(ang), sa = Math.sin(ang);
    var e1 = 0.04 + rnd() * 0.05, e2 = 0.02 + rnd() * 0.035, wide = 0.94 + rnd() * 0.16;
    for (k = 0; k < n; k++) {
      var th = k / n * TAU;
      var rad = r * (1 + e1 * Math.sin(2 * th + p1) + e2 * Math.sin(3 * th + p2));
      var u = Math.cos(th) * rad * 0.94, v = Math.sin(th) * rad * wide * (1 + 0.12 * Math.cos(th));
      pts.push(aff(cx + u * ca - v * sa, cy + u * sa + v * ca));
    }
    return pts;
  }

  // A blossom: outer ring of five, inner ring of four, each ring overlapping in turn like a double plum.
  function blossom(bx, by, R, squash, stem, line, rnd) {
    var rot = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
    var cax = Math.cos(stem), sax = Math.sin(stem);
    function aff(x, y) {                       // three-quarter view: foreshortened along the stem axis
      var dx = x - bx, dy = y - by, u = (dx * cax + dy * sax) * squash, v = -dx * sax + dy * cax;
      return [bx + u * cax - v * sax, by + u * sax + v * cax];
    }
    var petals = [], i, j, k;
    function add(ang, d, r, inner) {
      var cx = bx + Math.cos(ang) * d, cy = by + Math.sin(ang) * d, seed = Math.floor(rnd() * 1e9);
      var poly = petalPts(cx, cy, r, ang, rng(seed), aff, 30);
      var pa = rnd() * TAU, pd = r * (0.3 + rnd() * 0.12);
      var c = aff(cx, cy), pc = aff(cx + Math.cos(pa) * pd, cy + Math.sin(pa) * pd);
      var over = petalPts(cx + (rnd() - 0.5) * r * 0.12, cy + (rnd() - 0.5) * r * 0.12, r * 1.05, ang, rng(seed + 3), aff, 14);
      var pool = poly.filter(function (_, q) { return q % 2 === 0; }).map(function (p) {
        return [pc[0] + (p[0] - c[0]) * 0.62, pc[1] + (p[1] - c[1]) * 0.62];
      });
      petals.push({
        inner: inner, poly: poly, wash: polyD(over), pool: polyD(pool), c: c, r: r,
        base: aff(cx - Math.cos(ang) * r * 0.95, cy - Math.sin(ang) * r * 0.95), far: r * 2.3,
        tone: 0.5 + rnd() * 0.24, thick: rnd() * TAU, gap: Math.floor(rnd() * 30), front: [], lines: []
      });
    }
    for (i = 0; i < 5; i++) add(rot + i * TAU / 5 + (rnd() - 0.5) * 0.14, R * 0.6, R * (0.385 + rnd() * 0.05), false);
    var rot2 = rot + Math.PI / 4 + (rnd() - 0.5) * 0.6;
    for (i = 0; i < 4; i++) add(rot2 + i * TAU / 4 + (rnd() - 0.5) * 0.18, R * 0.3, R * (0.275 + rnd() * 0.04), true);

    // which petals lie in front of which (later = nearer the eye)
    for (i = 0; i < 9; i++) for (j = i + 1; j < 9; j++) {
      var hit = petals[i].poly.some(function (p) { return inside(p, petals[j].poly); }) ||
        petals[j].poly.some(function (p) { return inside(p, petals[i].poly); });
      if (hit) petals[i].front.push(j);
    }
    // 圈: the visible part of each petal's contour, as broken thick-thin ink lines
    var lw = (1.15 + R / 46) * line;
    for (i = 0; i < 9; i++) {
      var pt = petals[i], n = pt.poly.length, vis = [];
      for (k = 0; k < n; k++) {
        var hidden = pt.front.some(function (q) { return inside(pt.poly[k], petals[q].poly); });
        vis.push(!hidden && k !== pt.gap && k !== (pt.gap + 1) % n);
      }
      var start = 0;
      while (start < n && vis[start]) start++;
      if (start === n) start = 0;
      var run = [];
      for (k = 1; k <= n; k++) {
        var idx = (start + k) % n;
        if (vis[idx]) run.push(idx);
        if (!vis[idx] || k === n) { if (run.length >= 3) pt.lines.push(run); run = []; }
      }
      pt.lines = pt.lines.map(function (r) {
        var S = r.map(function (q, m) {
          var p = pt.poly[q], a = pt.poly[(q - 1 + n) % n], b = pt.poly[(q + 1) % n], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          var th = lw * (0.42 + 0.58 * (0.5 + 0.5 * Math.cos(q / n * TAU - pt.thick))) * (0.85 + rnd() * 0.3);
          th *= Math.min(1, (m + 0.5) / 2.2, (r.length - m - 0.5) / 2.2);
          return { x: p[0], y: p[1], tx: (b[0] - a[0]) / dl, ty: (b[1] - a[1]) / dl, nx: -(b[1] - a[1]) / dl, ny: (b[0] - a[0]) / dl, w: th, a: 0, b: 0 };
        });
        return ribbon(S, 0, S.length - 1, 1, 0, 0.6, 0.6);
      });
    }
    // stamens: fine lines tipped with dots, fanned from the heart (shifted back in three-quarter view)
    var heart = aff(bx + cax * R * (1 - squash) * 0.5, by + sax * R * (1 - squash) * 0.5), stamens = [], m = 10, s0 = rnd() * TAU;
    for (i = 0; i < m; i++) {
      var sa2 = s0 + i / m * TAU + (rnd() - 0.5) * 0.4, sl = R * (0.2 + rnd() * 0.17);
      var tip = aff(bx + Math.cos(sa2) * sl, by + Math.sin(sa2) * sl);
      stamens.push({ a: heart, b: tip, r: (0.95 + rnd() * 0.5) * line });
    }
    return { x: bx, y: by, R: R, petals: petals, stamens: stamens, heart: heart };
  }

  var cache = {};
  function scene(name) {
    if (cache[name]) return cache[name];
    var L = LAYOUTS[name], rnd = rng(0x9A81), i, j;
    var S = STROKES.map(function (sp) { return lay(sp, L.map, rnd, sp.k === 'old' ? L.line : Math.sqrt(L.line) * 1.06); });
    var wood = { behind: [], wash: [], old: [], young: [], dry: [], dots: [] };

    function passes(Sx, kind, i0, i1, capS, capE) {
      // [share of width, sideways shift, opacity]: wet edge, body, dark core
      var P = kind === 'old' ? [[1, 0, 0.3], [0.74, 0.07, 0.3], [0.4, 0.17, 0.3]]
        : kind === 'mid' ? [[1, 0, 0.4], [0.72, 0.07, 0.42], [0.4, 0.14, 0.4]]
        : [[1, 0, 0.52], [0.7, 0.06, 0.62], [0.36, 0.1, 0.5]];
      return P.map(function (p, q) {
        var a = i0, b = i1;
        if (q === 2) { a = Math.min(b - 2, i0 + Math.round((i1 - i0) * 0.03)); b = Math.max(a + 2, i1 - Math.round((i1 - i0) * 0.1)); }
        return { d: ribbon(Sx, a, b, p[0], p[1], capS, capE, q ? rnd : null), o: p[2] };
      });
    }

    STROKES.forEach(function (sp, si) {
      var Sx = S[si], n = Sx.length - 1, capE = sp.end === 'lift' ? 0.9 : 0.16;
      if (sp.behind != null) {                                   // break the stroke where it passes behind old wood
        var F = S[sp.behind], runs = [], run = null;
        Sx.forEach(function (s, q) {
          var near = F.some(function (g) { return Math.hypot(g.x - s.x, g.y - s.y) < g.w * 0.42; });
          if (!near) { if (!run) { run = [q, q]; runs.push(run); } run[1] = q; } else run = null;
        });
        runs.forEach(function (r, q) {
          if (r[1] - r[0] < 3) return;
          wood.behind = wood.behind.concat(passes(Sx, sp.k, r[0], r[1], q ? 0.2 : 0.3, r[1] === n ? capE : 0.2));
        });
        return;
      }
      if (sp.k !== 'old') { passes(Sx, sp.k, 0, n, 0.3, capE).forEach(function (p) { wood.young.push(p); }); return; }
      // old wood: a pale wet wash, a ragged body, then dark bristle streaks and streaks of bare paper (飞白)
      wood.wash.push({ d: ribbon(Sx, 0, n, 1.08, 0, 0.34, 0.3, null), o: 0.3 });
      wood.old.push({ d: ribbon(Sx, 0, n, 0.86, 0.02, 0.36, 0.3, rnd), o: 0.5, c: 'xh-body' });
      var a, b, count = 6 + Math.floor(rnd() * 3);
      for (j = 0; j < count; j++) {
        a = Math.floor(n * 0.8 * rnd()); b = Math.min(n, a + Math.floor(8 + rnd() * 18));
        wood.old.push({ d: streak(Sx, a, b, 0.12 + (rnd() - 0.5) * 0.62, 0.04 + rnd() * 0.07, false), o: 0.3 + rnd() * 0.3, c: 'xh-core' });
      }
      count = 8 + Math.floor(rnd() * 3);
      for (j = 0; j < count; j++) {                              // 飞白 gathers toward the end of the stroke, on the dry side
        a = Math.floor(n * (0.08 + 0.62 * Math.pow(rnd(), 0.8))); b = Math.min(n, a + Math.floor(5 + rnd() * 12));
        wood.dry.push({ d: streak(Sx, a, b, -0.06 + (rnd() - 0.5) * 0.74, 0.018 + rnd() * 0.04, false), o: 0.6 + rnd() * 0.4 });
      }
      for (j = 0; j < 3; j++) {
        wood.dry.push({ d: streak(Sx, n - 3 - Math.floor(rnd() * 5), n, (rnd() - 0.5) * 0.7, 0.03 + rnd() * 0.04, true), o: 1 });
      }
    });

    BUDS.forEach(function (b) {
      var Sx = S[b[0]], q = Math.round(b[1] * (Sx.length - 1)), s = Sx[q], k;
      for (k = 0; k < 2; k++) {
        var r = (k ? 3.1 : 4.3) * (0.9 + rnd() * 0.25) * Math.sqrt(L.line), along = k ? 7.5 * Math.sqrt(L.line) : 0;
        var off = s.w / 2 + r * 0.62;
        wood.dots.push({ x: s.x + s.tx * along + s.nx * b[2] * off, y: s.y + s.ty * along + s.ny * b[2] * off,
          rx: r * 1.08, ry: r * 0.84, rot: Math.atan2(s.ny * b[2], s.nx * b[2]) * 180 / Math.PI + (rnd() - 0.5) * 40 });
      }
    });

    var blossoms = [];
    BLOSSOMS.forEach(function (b, bi) {
      var pt = name === 'portrait' && b[6] != null, q = L.map(pt ? b[6] : b[0], pt ? b[7] : b[1]), R = b[2] * L.k, best = null, bd = 1e9;
      S.forEach(function (Sx) { Sx.forEach(function (s) { var d = Math.hypot(s.x - q[0], s.y - q[1]) - s.w / 2; if (d < bd) { bd = d; best = s; } }); });
      var stem = Math.atan2(best.y - q[1], best.x - q[0]);
      var bl = blossom(q[0], q[1], R, b[4], stem, L.line, rng(0x51 + bi * 977));
      // calyx and pedicel: where the flower sits on the wood
      var rim = R * b[4] * 0.9, cs = Math.cos(stem), sn = Math.sin(stem), reach = Math.max(rim + 5, bd + 2);
      var ped = lay({ p: [[q[0] + cs * (rim - 2), q[1] + sn * (rim - 2)], [q[0] + cs * reach, q[1] + sn * reach]], w: [4.4 * L.line, 3.6 * L.line], end: 'blunt', k: 'young' },
        function (x, y) { return [x, y]; }, rnd);
      if (reach - rim > 6) wood.young.push({ d: ribbon(ped, 0, ped.length - 1, 1, 0, 0.3, 0.2), o: 0.8 });
      [-1, 1].forEach(function (side) {
        var a = stem + side * (0.42 + (1 - b[4]) * 0.5), r = 3.8 * Math.sqrt(L.line) * (0.9 + rnd() * 0.3);
        wood.dots.push({ x: q[0] + Math.cos(a) * (rim + r * 1.1), y: q[1] + Math.sin(a) * (rim + r * 1.1), rx: r * 1.15, ry: r * 0.8,
          rot: a * 180 / Math.PI + 90 });
      });
      var la = (name === 'portrait' && b[5] != null ? b[5] : b[3]) * Math.PI / 180;
      bl.label = [q[0] + Math.cos(la) * (R + 8 * L.k), q[1] + Math.sin(la) * (R + 8 * L.k), Math.cos(la), Math.sin(la)];
      blossoms.push(bl);
    });
    cache[name] = { L: L, wood: wood, blossoms: blossoms };
    return cache[name];
  }

  function svgMarkup(name) {
    var sc = scene(name), L = sc.L, o = [], i, j, b, p, box = 'x="0" y="0" width="' + L.w + '" height="' + L.h + '"';
    function paths(list) { list.forEach(function (q) { o.push('<path' + (q.c ? ' class="' + q.c + '"' : '') + ' fill-opacity="' + q.o + '" d="' + q.d + '"/>'); }); }
    o.push('<svg class="xh-svg" viewBox="0 0 ' + L.w + ' ' + L.h + '" role="img" aria-labelledby="xh-desc" focusable="false">');
    o.push('<desc id="xh-desc"></desc><defs>');
    // the hair of the brush and the tooth of the paper: a static, small displacement of every contour
    o.push('<filter id="xh-f-wood" filterUnits="userSpaceOnUse" ' + box + ' color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="11" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + f(5.5 * L.line) + '" xChannelSelector="R" yChannelSelector="G"/></filter>');
    o.push('<filter id="xh-f-line" filterUnits="userSpaceOnUse" ' + box + ' color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="1" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + f(2.2 * L.line) + '" xChannelSelector="R" yChannelSelector="G"/></filter>');
    o.push('<filter id="xh-f-wash" filterUnits="userSpaceOnUse" ' + box + ' color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="23" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + f(9 * L.line) + '" xChannelSelector="R" yChannelSelector="G"/>' +
      '<feGaussianBlur stdDeviation="' + f(1.5 * L.line) + '"/></filter>');
    o.push('<mask id="xh-m-dry" maskUnits="userSpaceOnUse" ' + box + '><rect width="' + L.w + '" height="' + L.h + '" fill="#fff"/><g fill="#000">');
    paths(sc.wood.dry);
    o.push('</g></mask>');
    for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) {           // "everything except petal j" — hides washes behind nearer petals
      o.push('<clipPath id="xh-x' + i + j + '"><path clip-rule="evenodd" d="M-99-99H' + (L.w + 99) + 'V' + (L.h + 99) + 'H-99Z' +
        polyD(sc.blossoms[i].petals[j].poly) + '"/></clipPath>');
    }
    o.push('<clipPath id="xh-c-bloom"><path/></clipPath></defs>');

    o.push('<g class="xh-wood xh-wet"><g filter="url(#xh-f-wash)" mask="url(#xh-m-dry)">');
    paths(sc.wood.wash);
    o.push('</g></g><g class="xh-wood" filter="url(#xh-f-wood)"><g>');
    paths(sc.wood.behind);
    o.push('</g><g mask="url(#xh-m-dry)">');
    paths(sc.wood.old);
    o.push('</g><g>');
    paths(sc.wood.young);
    sc.wood.dots.forEach(function (d) {
      o.push('<ellipse fill-opacity=".86" cx="' + f(d.x) + '" cy="' + f(d.y) + '" rx="' + f(d.rx) + '" ry="' + f(d.ry) +
        '" transform="rotate(' + f(d.rot) + ' ' + f(d.x) + ' ' + f(d.y) + ')"/>');
    });
    o.push('</g></g>');

    o.push('<g class="xh-washes">');
    for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) {
      p = sc.blossoms[i].petals[j];
      var open = '', close = '';
      p.front.forEach(function (q) { open += '<g clip-path="url(#xh-x' + i + q + ')">'; close += '</g>'; });
      o.push(open + '<g class="xh-w" data-n="' + (i * 9 + j + 1) + '" style="--tone:' + f(p.tone * 100) / 100 + '">' +
        '<path class="xh-w-base" d="' + p.wash + '"/><path class="xh-w-pool" d="' + p.pool + '"/></g>' + close);
    }
    o.push('</g><g class="xh-lines" filter="url(#xh-f-line)">');
    for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) sc.blossoms[i].petals[j].lines.forEach(function (d) { o.push('<path d="' + d + '"/>'); });
    o.push('</g><g class="xh-stamens">');
    for (i = 0; i < 9; i++) {
      b = sc.blossoms[i];
      b.stamens.forEach(function (st) {
        o.push('<path stroke-width="' + f(0.75 * L.line) + '" d="M' + f(b.heart[0]) + ' ' + f(b.heart[1]) + 'L' + f(st.b[0]) + ' ' + f(st.b[1]) + '"/>' +
          '<circle cx="' + f(st.b[0]) + '" cy="' + f(st.b[1]) + '" r="' + f(st.r) + '"/>');
      });
    }
    o.push('</g><g class="xh-ticks">');                      // a missed day: a small ink tick in the empty petal
    for (i = 0; i < 9; i++) for (j = 0; j < 9; j++) {
      p = sc.blossoms[i].petals[j];
      var tk = p.r * 0.2;
      o.push('<path class="xh-tick" data-n="' + (i * 9 + j + 1) + '" data-on="0" stroke-width="' + f(1.5 * L.line) + '" d="M' + f(p.c[0] - tk) + ' ' + f(p.c[1] + tk * 0.5) +
        'L' + f(p.c[0] + tk) + ' ' + f(p.c[1] - tk * 0.5) + '"/>');
    }
    o.push('</g><path class="xh-ring" data-on="0" stroke-width="' + f(1.6 * L.line) + '" d=""/></svg>');
    for (i = 0; i < 9; i++) {
      b = sc.blossoms[i];
      o.push('<button type="button" class="xh-hit" tabindex="-1" data-affordance="none" data-explain="nine-' + (i + 1) + '" style="left:' + f(b.x / L.w * 1000) / 10 +
        '%;top:' + f(b.y / L.h * 1000) / 10 + '%;--d:' + f(b.R * 2 / L.w * 1000) / 10 + '%"></button>');
    }
    for (i = 0; i < 9; i++) {
      b = sc.blossoms[i];
      o.push('<button type="button" class="xh-nine" lang="zh-CN" data-explain="nine-' + (i + 1) + '" data-k="' + (i + 1) + '" style="--x:' + f(b.label[0] / L.w * 1000) / 10 +
        '%;top:' + f(b.label[1] / L.h * 1000) / 10 + '%;--dx:' + f(b.label[2] * 100) / 100 + ';--dy:' + f(b.label[3] * 100) / 100 + '">' + NINES[i] + '</button>');
    }
    return o.join('');
  }

  // ------------------------------------------------------------------ the ritual: you paint one petal a day
  // localStorage[STORE] = { "<winter>": { p: { "<day 1..81>": "YYYY-MM-DD" | "~YYYY-MM-DD" } } }
  //   winter = ISO date of that winter's 冬至 (prefixed "qa:" when the page runs on ?t= / ?speed= time, so QA never
  //   touches a real painting). A value is the date the petal was painted; "~" marks petals filled in for the
  //   user on first run in the middle of a count. Painted on its own day → full wash; otherwise 补染, lighter.
  var STORE = 'ccdesk.xiaohan.v1', QA = false, mem = {};
  try { QA = /[?&](t|speed)=/.test(window.location.search); } catch (e) {}
  function iso(d) { return d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1) + '-' + (d.getDate() < 10 ? '0' : '') + d.getDate(); }
  function dayDate(x, n) { var d = new Date(x.dongzhi.getTime()); d.setDate(d.getDate() + n - 1); return d; }
  function readAll() {
    var o = null;
    try { o = JSON.parse(window.localStorage.getItem(STORE) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
    Object.keys(mem).forEach(function (k) { if (!o[k]) o[k] = mem[k]; });     // storage refused the write: keep the session's
    return o;
  }
  function readWinter(wk) {
    var rec = readAll()[wk], p = {}, k;
    if (!rec || typeof rec !== 'object' || !rec.p || typeof rec.p !== 'object') return null;
    for (k in rec.p) {
      var n = +k;
      if (n === Math.floor(n) && n >= 1 && n <= 81 && typeof rec.p[k] === 'string' && /^~?\d{4}-\d{2}-\d{2}$/.test(rec.p[k])) p[n] = rec.p[k];
    }
    return { p: p };
  }
  function writeWinter(wk, rec) {
    mem[wk] = rec;
    try {
      var all = readAll(), keys;
      all[wk] = rec;
      keys = Object.keys(all).sort();
      while (keys.length > 6) delete all[keys.shift()];                       // a few winters are plenty
      window.localStorage.setItem(STORE, JSON.stringify(all));
      delete mem[wk];
    } catch (e) {}
  }

  // Everything the face needs to draw: the count, the painting so far, and whether it may be painted now.
  function ritual(ctx) {
    var st = status(ctx);
    if (!st) return null;
    var x = st.x, real = ctx.realNow || ctx.now;
    st.readOnly = !!ctx.scrubbing || dayNum(ctx.now) !== dayNum(real);      // a preview of another day is never written
    st.wk = (QA ? 'qa:' : '') + iso(x.dongzhi);
    st.limit = st.state === 'during' ? x.dayIndex : st.state === 'after' ? 81 : 0;
    var rec = st.state === 'before' ? null : readWinter(st.wk);
    if (!rec && st.state !== 'before') {
      rec = { p: {} };
      // first run in the middle of a count: no reproachful blanks — earlier days are filled in, pale, once
      var upto = st.state === 'during' ? x.dayIndex - 1 : 81, n;
      for (n = 1; n <= upto; n++) rec.p[n] = '~' + iso(ctx.now);
      if (!st.readOnly) writeWinter(st.wk, rec);
    }
    st.rec = rec || { p: {} };
    st.kind = []; st.hand = 0; st.late = 0; st.missed = 0; st.filled = 0;
    for (var d = 1; d <= 81; d++) {
      var v = st.rec.p[d], k;
      if (d > st.limit) k = 'future';
      else if (v) {
        k = v === iso(dayDate(x, d)) ? 'full' : 'late';
        if (v.charAt(0) === '~') st.filled++; else { st.hand++; if (k === 'late') st.late++; }
      } else if (st.state === 'during' && d === x.dayIndex) k = 'open';
      else if (st.readOnly) k = 'late';                                      // hypothetical view: shown as it would be caught up
      else { k = 'missed'; st.missed++; }
      st.kind[d] = k;
    }
    st.todayDone = st.state === 'during' && (st.kind[x.dayIndex] === 'full' || st.kind[x.dayIndex] === 'late');
    return st;
  }
  function canPaint(st, n) {
    return !!st && !st.readOnly && n >= 1 && n <= st.limit && (st.kind[n] === 'open' || st.kind[n] === 'missed');
  }

  // ------------------------------------------------------------------ face
  var root = null, el = {}, layout = '', paintKey = '', textKey = '', active = false, reduced = false, small = false;
  var bloomAnims = [], bloomN = 0;

  function petalOf(n) {              // n = 1..81 → geometry of that day's petal in the current layout
    var sc = scene(layout);
    return sc.blossoms[Math.floor((n - 1) / 9)].petals[(n - 1) % 9];
  }

  function stopBloom() {
    bloomAnims.forEach(function (a) { try { a.onfinish = null; a.cancel(); } catch (e) {} });
    bloomAnims = [];
    if (root && el.art) {
      var g = el.art.querySelector('.xh-blooming'), w = el.art.querySelector('.xh-w.is-blooming');
      if (g) g.parentNode.removeChild(g);
      if (w) w.classList.remove('is-blooming');
    }
    bloomN = 0;
  }

  // A petal the user has just painted takes the colour: the wash spreads from the petal's base outward, then pools.
  function playBloom(n) {
    stopBloom();
    if (!root || reduced || !active) return;
    var svg = el.art.querySelector('svg'), w = svg && svg.querySelector('.xh-w[data-n="' + n + '"]');
    if (!w || typeof w.animate !== 'function') return;
    var p = petalOf(n), NS = 'http://www.w3.org/2000/svg', late = w.getAttribute('data-s') === 'late';
    svg.querySelector('#xh-c-bloom path').setAttribute('d', p.wash);
    var g = document.createElementNS(NS, 'g'), c = document.createElementNS(NS, 'circle'), pl = document.createElementNS(NS, 'path');
    g.setAttribute('class', 'xh-blooming' + (late ? ' is-late' : w.classList.contains('is-today') ? ' is-today' : ''));
    g.setAttribute('clip-path', 'url(#xh-c-bloom)');
    c.setAttribute('class', 'xh-bloom'); c.setAttribute('cx', f(p.base[0])); c.setAttribute('cy', f(p.base[1])); c.setAttribute('r', f(p.far));
    pl.setAttribute('class', 'xh-w-pool'); pl.setAttribute('d', p.pool);
    g.appendChild(c); g.appendChild(pl);
    w.parentNode.insertBefore(g, w.nextSibling);
    w.classList.add('is-blooming');
    bloomN = n;
    try {
      // A wash soaking into paper: quick to take, slow to reach the rim. (A spring would finish in a third of the time.)
      var a = c.animate(
        [{ transform: 'scale(.08)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'scale(1)', opacity: 1 }],
        { duration: 1300, easing: 'cubic-bezier(.25, .5, .3, 1)', fill: 'backwards' });
      var b = pl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 700, easing: 'ease-out', fill: 'backwards' });
      bloomAnims = [a, b];
      b.onfinish = stopBloom;
    } catch (e) { stopBloom(); }
  }

  function paint(st) {
    var svg = el.art.querySelector('svg');
    if (!svg) return;
    var x = st.x, today = st.state === 'during' ? x.dayIndex : 0, i, n, h = [];
    var washes = svg.querySelectorAll('.xh-w'), ticks = svg.querySelectorAll('.xh-tick');
    for (i = 0; i < washes.length; i++) {
      n = +washes[i].getAttribute('data-n');
      var k = st.kind[n];
      washes[i].setAttribute('data-s', k === 'full' || k === 'late' ? k : 'none');
      washes[i].classList.toggle('is-today', n === today && k === 'full');
    }
    for (i = 0; i < ticks.length; i++) ticks[i].setAttribute('data-on', st.kind[+ticks[i].getAttribute('data-n')] === 'missed' ? '1' : '0');
    var ring = svg.querySelector('.xh-ring'), open = today && st.kind[today] === 'open';
    ring.setAttribute('d', open ? polyD(petalOf(today).poly) : '');
    ring.setAttribute('data-on', open && !st.readOnly ? '1' : '0');

    // controls. Large faces: today's petal and each missed petal are buttons. Small faces: the whole blossom is.
    var sc = scene(layout), L = sc.L, hits = el.art.querySelectorAll('.xh-hit');
    for (i = 0; i < hits.length; i++) {
      var kk = i + 1, mine = small && !st.readOnly && today && Math.ceil(today / 9) === kk && open;
      hits[i].tabIndex = mine ? 0 : -1;
      hits[i].setAttribute('aria-label', lang === 'zh' ? (mine ? '染今日一瓣' : NINES[i])
        : mine ? 'Paint today’s petal · 染今日一瓣' : NINES[i] + ' · the ' + ORD[i].toLowerCase() + ' nine');
    }
    if (!small && !st.readOnly) {
      for (n = 1; n <= st.limit; n++) {
        if (st.kind[n] !== 'open' && st.kind[n] !== 'missed') continue;
        var p = petalOf(n), isT = st.kind[n] === 'open';
        h.push('<button type="button" class="' + (isT ? 'xh-paint' : 'xh-late') + '" data-affordance="none" data-explain="' +
          (isT ? 'paint' : 'late-' + n) + '" aria-label="' + (lang === 'zh' ? (isT ? '染今日一瓣' : '补染第 ' + n + ' 日')
            : isT ? 'Paint today’s petal · 染今日一瓣' : 'Paint day ' + n + ' late · 补染') +
          '" style="left:' + f(p.c[0] / L.w * 1000) / 10 + '%;top:' + f(p.c[1] / L.h * 1000) / 10 + '%;--d:' + f(p.r * 2 / L.w * 1000) / 10 + '%"></button>');
      }
    }
    el.ctl.innerHTML = h.join('');
    var labels = el.art.querySelectorAll('.xh-nine');
    for (i = 0; i < labels.length; i++) {
      labels[i].classList.toggle('is-now', st.state === 'during' && +labels[i].getAttribute('data-k') === x.nine);
    }
    var desc = svg.querySelector('desc');
    if (desc) {
      var done = 0;
      for (n = 1; n <= 81; n++) if (st.kind[n] === 'full' || st.kind[n] === 'late') done++;
      desc.textContent = lang === 'zh' ? '一枝墨梅，九朵花，每朵九瓣；八十一瓣中已染 ' + done + ' 瓣。'
        : 'An ink plum branch with nine blossoms of nine petals each; ' + done + ' of 81 petals are painted.';
    }
  }

  function fmtDate(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }
  function fmtDateZh(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function num(v) { return '<span class="xh-num">' + v + '</span>'; }
  function dateZhHtml(d) { return num(d.getMonth() + 1) + '月' + num(d.getDate()) + '日'; }

  // The words that do not depend on the count. Rebuilt whenever the language changes.
  function staticText() {
    var zh = lang === 'zh';
    el.wrap.setAttribute('data-lang', lang);
    el.titleBtn.setAttribute('aria-label', zh ? '九九消寒图，这是什么？' : '九九消寒图 — what is this?');
    el.cite.textContent = CITE_ZH;            // the inscription's own signature column, shown in zh only
    el.quoteEn.innerHTML = zh ? '' : QUOTE_EN + '<span class="xh-cite">' + CITE + '</span>';
    el.quoteEn.hidden = zh;
    el.eyebrow.textContent = zh ? '数九消寒' : 'Counting Out the Cold';
    el.what.textContent = zh ? '素梅一枝 · 日染一瓣 · 瓣尽春来' : 'Plum blossom · one petal a day until spring';
  }

  // zh: the same four lines, written in Chinese — no gloss; the caption carries the plain day count instead.
  function textZh(st) {
    var x = st.x, zh, gloss, line, note = '';
    if (st.state === 'before') {
      var d = x.daysUntil;
      zh = d <= 1 ? '<span>明日冬至</span>' : '<span>距冬至</span><span>' + zhNum(d) + '日</span>';
      gloss = dateZhHtml(x.dongzhi) + ' ' + WEEK_ZH[x.dongzhi.getDay()];
      line = '冬至那天，第一瓣由你来染。';
    } else if (st.state === 'during') {
      var left = 81 - x.dayIndex;
      zh = '<span>' + x.nineZh + '</span><i>·</i><span>第' + zhNum(x.dayInNine) + '日</span>';
      gloss = '第\u2009' + num(x.dayIndex) + '\u2009日 · 共\u2009' + num(81) + '\u2009日';
      line = left === 0 ? '末一瓣 <span class="xh-rest">· 明日出九</span>'
        : '余\u2009' + num(left) + '\u2009日 <span class="xh-rest">· ' + dateZhHtml(x.end) + '出九</span>';
      if (st.readOnly) note = '';
      else if (!st.todayDone) note = '染今日一瓣';
      else if (left === 0) note = '亲手染了\u2009' + num(st.hand) + '\u2009瓣 · 共\u2009' + num(81) + '\u2009瓣';
      else note = '今日已染';
    } else {
      zh = '<span>九九已尽</span><i>·</i><span>春深矣</span>';
      gloss = dateZhHtml(x.end) + '出九';
      line = st.missed ? '九九数完，春天到了。' : '八十一瓣染尽，春天到了。';
      if (st.hand) note = '亲手染了\u2009' + num(st.hand) + '\u2009瓣 · 共\u2009' + num(81) + '\u2009瓣';
    }
    el.count.innerHTML = zh; el.gloss.innerHTML = gloss; el.line.innerHTML = line;
    el.note.innerHTML = note; el.note.hidden = !note;
    el.count.setAttribute('aria-label', el.count.textContent + '，' + el.gloss.textContent + '。这一行怎么读？');
  }

  function text(st) {
    if (lang === 'zh') return textZh(st);
    var x = st.x, zh, gloss, line, note = '';
    if (st.state === 'before') {
      var d = x.daysUntil;
      zh = d <= 1 ? '<span>明日冬至</span>' : '<span>距冬至</span><span>' + zhNum(d) + '日</span>';
      gloss = d <= 1 ? 'Winter Solstice tomorrow' : 'Winter Solstice in ' + num(d) + ' days';
      line = 'On the Winter Solstice, ' + num(x.dongzhi.getDate()) + ' ' + MONTHS[x.dongzhi.getMonth()] + ', the first petal is yours to paint.';
    } else if (st.state === 'during') {
      var left = 81 - x.dayIndex;
      zh = '<span>' + x.nineZh + '</span><i>·</i><span>第' + zhNum(x.dayInNine) + '日</span>';
      gloss = ORD[x.nine - 1] + ' nine · day ' + num(x.dayInNine);
      line = 'Day ' + num(x.dayIndex) + ' of 81 · ' +
        (left === 0 ? 'the last petal <span class="xh-rest" lang="zh-CN">末一瓣</span>'
          : num(left) + ' ' + (left === 1 ? 'day' : 'days') + ' left <span class="xh-rest" lang="zh-CN">余' + zhNum(left) + '日</span>');
      if (st.readOnly) note = '';
      else if (!st.todayDone) note = 'Paint today’s petal <span lang="zh-CN">染今日一瓣</span>';
      else if (left === 0) note = 'You painted ' + num(st.hand) + ' of 81 by hand.';
      else note = '<span lang="zh-CN">今日已染</span> Painted today';
    } else {
      zh = '<span>九九已尽</span><i>·</i><span>春深矣</span>';
      gloss = 'The nine nines are over';
      line = st.missed ? 'The count is done. Spring is here.' : 'All eighty-one petals are painted. Spring is here.';
      if (st.hand) note = 'You painted ' + num(st.hand) + ' of 81 by hand.';
    }
    el.count.innerHTML = zh; el.gloss.innerHTML = gloss; el.line.innerHTML = line;
    el.note.innerHTML = note; el.note.hidden = !note;
    el.count.setAttribute('aria-label', el.count.textContent + ' — ' + el.gloss.textContent + '. What does this mean?');
  }

  function draw(ctx) {
    if (!root) return null;
    reduced = !!ctx.reducedMotion;
    var want0 = langOf(ctx);
    if (want0 !== lang || !el.wrap.hasAttribute('data-lang')) {               // language changed: every word is rebuilt
      lang = want0; paintKey = ''; textKey = '';
      staticText();
    }
    var st = ritual(ctx);
    el.wrap.hidden = !st;
    if (!st) return null;
    var w = root.clientWidth, h = root.clientHeight;
    var want = (w && h && w < h) ? 'portrait' : 'landscape';
    small = !!(w && h) && Math.min(w, h) < 480;                               // phones: cut words, never shrink them
    el.wrap.toggleAttribute('data-small', small);
    el.wrap.toggleAttribute('data-still', reduced);
    var rebuilt = false;
    if (want !== layout) {
      stopBloom();
      layout = want;
      el.wrap.setAttribute('data-layout', layout);
      el.art.innerHTML = svgMarkup(layout) + '<div class="xh-ctl"></div>';
      el.ctl = el.art.querySelector('.xh-ctl');
      rebuilt = true;
    }
    var key = st.state + ':' + st.kind.join('').replace(/future/g, '.').replace(/full/g, 'F').replace(/late/g, 'l').replace(/missed/g, 'm').replace(/open/g, 'o') +
      ':' + (st.readOnly ? 'r' : 'w') + (small ? 's' : 'L') + lang;
    if (rebuilt || key !== paintKey) {
      if (bloomN && st.kind[bloomN] !== 'full' && st.kind[bloomN] !== 'late') stopBloom();
      paintKey = key;
      el.wrap.setAttribute('data-state', st.state);
      paint(st);
    }
    var tkey = key + ':' + (st.x.daysUntil || 0) + ':' + st.hand;
    if (tkey !== textKey) { textKey = tkey; text(st); }
    return st;
  }

  // The user paints petal n. Returns true if it was painted.
  function paintDay(n, ctx) {
    var st = ritual(ctx);
    if (!canPaint(st, n)) return false;
    st.rec.p[n] = iso(ctx.now);                 // today's own petal gets today's date → full wash; any other is 补染
    writeWinter(st.wk, st.rec);
    draw(ctx);
    playBloom(n);
    return true;
  }

  // ------------------------------------------------------------------ explain
  var RHYME = [
    ['一九二九不出手', 'in the first and second nines, hands stay in your sleeves'],
    ['三九四九冰上走', 'in the third and fourth nines, you can walk on the ice'],
    ['五九六九沿河看柳', 'in the fifth and sixth nines, look for the willows along the river'],
    ['七九河开，八九雁来', 'in the seventh nine the rivers open; in the eighth the wild geese come back'],
    ['九九加一九，耕牛遍地走', 'nine nines and one nine more, and oxen are ploughing in every field']
  ];
  function span(a, b) {
    return a.getMonth() === b.getMonth() ? a.getDate() + '–' + fmtDate(b) : fmtDate(a) + ' – ' + fmtDate(b);
  }
  function explainTitle(st) {
    var x = st.x, facts = [
      { label: 'Winter Solstice', value: fmtDate(x.dongzhi) + ' ' + x.dongzhi.getFullYear(), valueZh: '冬至' },
      { label: 'Day 81', value: fmtDate(dayDate(x, 81)) + ' ' + dayDate(x, 81).getFullYear() }
    ];
    if (st.state === 'during') facts.push({ label: 'Today', value: 'Day ' + x.dayIndex + ' of 81', valueZh: x.nineZh + '第' + zhNum(x.dayInNine) + '日' });
    if (st.state !== 'before') facts.push({ label: 'Painted by hand', value: st.hand + ' of 81' });
    return {
      eyebrow: 'Counting Out the Cold',
      titleZh: '九九消寒图',
      titleEn: 'The nine-nines chart for seeing out the cold',
      lead: 'A plum branch with 81 petals. From the Winter Solstice you paint one petal a day; when the last one is painted, winter is over.',
      body: [
        '数九 (shǔ jiǔ), “counting the nines”, starts on the day of the Winter Solstice — ' + fmtDate(x.dongzhi) + ' this winter — and runs for nine periods of nine days, 81 days in all. On this branch each blossom is one nine and each of its nine petals is one day: the outer five first, clockwise from the top, then the inner four.',
        'The plum-branch chart is recorded in Dijing jingwu lüe 《帝京景物略》 (1635), Liu Tong and Yu Yizheng’s account of Beijing: draw one branch of plain plum blossom with eighty-one petals and colour a petal each day. The other classic form is a line of nine characters of nine strokes each, 「亭前垂柳珍重待春風」 — “the willow by the pavilion waits, with care, for the spring wind” — filled in one stroke a day.',
        'The flower is 梅花, plum blossom (Prunus mume), which opens on bare wood in late winter. It is not 腊梅, wintersweet (Chimonanthus praecox) — a different shrub with waxy yellow flowers that also blooms in the cold.'
      ],
      facts: facts,
      source: { name: '《帝京景物略》 Dijing jingwu lüe (1635), on Chinese Wikisource', url: 'https://zh.wikisource.org/wiki/帝京景物略' }
    };
  }
  function explainNine(st, k) {
    var x = st.x, a = dayDate(x, (k - 1) * 9 + 1), b = dayDate(x, k * 9), r = RHYME[Math.min(4, Math.floor((k - 1) / 2))];
    var done = 0, missed = 0, n, where;
    for (n = (k - 1) * 9 + 1; n <= k * 9; n++) { if (st.kind[n] === 'full' || st.kind[n] === 'late') done++; if (st.kind[n] === 'missed') missed++; }
    if (st.state === 'during' && x.nine === k) where = 'This is the nine we are in: today is its day ' + x.dayInNine + '.';
    else if (st.state === 'after' || (st.state === 'during' && x.nine > k)) where = 'This nine is over.';
    else where = 'This nine is still to come.';
    var third = 'Its nine petals are its nine days, the outer five first, clockwise from the top, then the inner four. ' +
      (st.state === 'before' ? 'None can be painted until the count begins.'
        : done + ' of 9 ' + (done === 1 ? 'is' : 'are') + ' painted' + (missed ? '; ' + missed + ' missed ' + (missed === 1 ? 'day is' : 'days are') + ' marked with a small ink tick and can still be filled in, paler.' : '.'));
    return {
      eyebrow: 'The ' + ORD[k - 1].toLowerCase() + ' nine',
      titleZh: NINES[k - 1],
      titleEn: 'Days ' + ((k - 1) * 9 + 1) + '–' + (k * 9) + ' of 81',
      lead: span(a, b) + '. ' + where,
      body: [
        'The folk rhyme 九九歌, the “song of the nines”, gives this stretch the line 「' + r[0] + '」 — “' + r[1] + '”.',
        'The rhyme belongs to north China, and its wording changes from region to region; further south the same nines are milder and the lines are different.',
        third
      ],
      facts: [
        { label: 'Dates', value: span(a, b) },
        { label: 'Days of the count', value: ((k - 1) * 9 + 1) + '–' + (k * 9) },
        { label: 'Painted', value: done + ' of 9' }
      ]
    };
  }
  function explainCount(st, ctx) {
    var x = st.x, last = dayDate(x, 81), body, facts, lichun = null;
    try {
      var ts = ctx.almanac.solarTerms(last.getFullYear());
      if (ts && ts[2] && ts[2].zh === '立春') lichun = ts[2].instant;
    } catch (e) {}
    var spring = 'The count ends on ' + fmtDate(last) + '. That is the end of the nines, not a solar term' +
      (lichun ? ': 立春, the Start of Spring, falls earlier, on ' + fmtDate(lichun) + ', while the count is still running.' : '.');
    if (st.state === 'before') {
      body = ['The count has not started. It begins on the day of the Winter Solstice, 冬至, ' + fmtDate(x.dongzhi) + ', which is day 1 of the first nine, 一九.',
        'From then the line reads as two numbers: which nine, then which day of that nine — for example 三九 · 第四日, “third nine, day 4”, is day 22 of 81.', spring];
      facts = [{ label: 'Starts', value: fmtDate(x.dongzhi), valueZh: '冬至' }, { label: 'In', value: x.daysUntil + (x.daysUntil === 1 ? ' day' : ' days') }, { label: 'Ends', value: fmtDate(last) }];
    } else if (st.state === 'during') {
      body = [x.nineZh + ' · 第' + zhNum(x.dayInNine) + '日 means the ' + ORD[x.nine - 1].toLowerCase() + ' nine, day ' + x.dayInNine + '. ' +
          (x.nine - 1) + ' × 9 + ' + x.dayInNine + ' = day ' + x.dayIndex + ' of the 81, counting the Winter Solstice (' + fmtDate(x.dongzhi) + ') as day 1.',
        (81 - x.dayIndex) + (81 - x.dayIndex === 1 ? ' day is' : ' days are') + ' left after today. On the branch, the blossom labelled ' + x.nineZh + ' is the current one.', spring];
      facts = [{ label: 'Today', value: 'Day ' + x.dayIndex + ' of 81' }, { label: 'Left', value: (81 - x.dayIndex) + ' days', valueZh: '余' + (81 - x.dayIndex ? zhNum(81 - x.dayIndex) : '零') + '日' },
        { label: 'Started', value: fmtDate(x.dongzhi), valueZh: '冬至' }, { label: 'Ends', value: fmtDate(last) }];
    } else {
      body = ['九九已尽 means “the nine nines are used up”: all 81 days from the Winter Solstice (' + fmtDate(x.dongzhi) + ') to ' + fmtDate(last) + ' have passed.',
        '春深矣, “spring is deep”, is how the 1635 description ends: when the petals are done the nines are over and spring has arrived.'];
      facts = [{ label: 'Started', value: fmtDate(x.dongzhi), valueZh: '冬至' }, { label: 'Ended', value: fmtDate(last) }, { label: 'Painted by hand', value: st.hand + ' of 81' }];
    }
    return { eyebrow: 'How to read the count', titleZh: el.count.textContent, titleEn: el.gloss.textContent,
      lead: 'Two numbers: which of the nine nines, then which day of that nine.', body: body, facts: facts };
  }
  function explainToday(st) {
    var x = st.x, lead, facts = [];
    if (st.state === 'before') lead = 'Nothing to paint yet. The first petal is yours on the Winter Solstice, ' + fmtDate(x.dongzhi) + '.';
    else if (st.state === 'after') lead = 'The count is over. Petals you missed can still be filled in.';
    else if (st.todayDone) lead = 'Today’s petal is painted. Tomorrow’s opens at midnight.';
    else lead = 'Today’s petal is the one with the faint red ring, on the blossom labelled ' + x.nineZh + '. ' + (small ? 'Tap that blossom' : 'Tap it') + ' and it takes the colour.';
    if (st.state !== 'before') {
      facts = [{ label: 'Painted by hand', value: st.hand + ' of 81' }, { label: 'Of those, filled in late', value: String(st.late), valueZh: '补染' }, { label: 'Missed so far', value: String(st.missed) }];
      if (st.filled) facts.push({ label: 'Filled in for you at first run', value: String(st.filled) });
    }
    return {
      eyebrow: 'The daily petal', titleZh: '染今日一瓣', titleEn: 'Paint today’s petal', lead: lead,
      body: [
        'One petal a day is the whole custom: the chart only gets finished if someone keeps turning up. So this desk does not fill petals by itself — a petal is painted when you paint it, and only today’s or an earlier one. Tomorrow’s cannot be painted early.',
        'A day you miss stays an empty outline with a small ink tick. ' + (small ? 'Tap its blossom' : 'Tap it') + ' later to fill it in — 补染, “painting it late” — and it takes a paler wash, so the branch keeps an honest record of the days you were there.',
        'The painting is stored on this device only, one painting per winter.'
      ],
      facts: facts
    };
  }

  // ---- 中文说明：不是译文。默认读者知道节气和数九，往深一层讲出处、用法，以及这块屏怎么读。
  var RHYME_ZH = ['一九二九不出手', '三九四九冰上走', '五九六九沿河看柳', '七九河开，八九雁来', '九九加一九，耕牛遍地走'];
  function spanZh(a, b) {
    return fmtDateZh(a) + ' – ' + (a.getMonth() === b.getMonth() ? b.getDate() + '日' : fmtDateZh(b));
  }
  function explainTitleZh(st) {
    var x = st.x, last = dayDate(x, 81), facts = [
      { label: '冬至', value: fmtDateZh(x.dongzhi) + ' ' + WEEK_ZH[x.dongzhi.getDay()] },
      { label: '九九末日', value: fmtDateZh(last) + ' ' + WEEK_ZH[last.getDay()] }
    ];
    if (st.state === 'during') facts.push({ label: '今天', value: x.nineZh + '第' + zhNum(x.dayInNine) + '日（第 ' + x.dayIndex + ' 日）' });
    if (st.state !== 'before') facts.push({ label: '亲手染', value: st.hand + ' / 81 瓣' });
    return {
      eyebrow: '数九消寒',
      titleZh: '九九消寒图',
      titleEn: '',
      lead: '一枝素梅，九朵花，每朵九瓣，共八十一瓣。从冬至起一天染一瓣，染完，九九也就数完了。',
      body: [
        '梅花这一式见于明末刘侗、于奕正的《帝京景物略》：「日冬至，画素梅一枝，为瓣八十有一，日染一瓣，瓣尽而九九出，则春深矣，曰九九消寒图。」' +
          (small ? '' : '画旁题的就是这一句。') + '更早，元人杨允孚的《滦京杂咏》已经写到贴在窗间的「九九图」，每天用胭脂涂一圈。',
        '数九从冬至当天数起，九天为一「九」，数满九个九，共八十一天；这个冬天是 ' + fmtDateZh(x.dongzhi) + ' 到 ' + fmtDateZh(last) +
          '。南朝《荆楚岁时记》里已有从冬至数九九八十一日为寒尽的说法。各地的《九九歌》把每一九的冷暖编成口诀，北方、江南、西南的词句各不相同。',
        '消寒图不止梅花一式。「写九」是双钩描出「亭前垂柳珍重待春風」九个字，按旧时写法每字九笔，一天填一笔，相传出自清道光年间的宫中。民间还有画八十一个圈的，涂圈时顺手记下当天的阴晴风雪。',
        '在这块屏上：每朵花是一个「九」，花旁标着一九到九九；一朵之内先染外圈五瓣，从上方起顺时针，再染里圈四瓣。当天那一瓣有一圈淡淡的朱红，' +
          (small ? '点那朵花' : '点它') + '就染上；漏掉的日子留一道小墨痕，可以补染，颜色淡一层。'
      ],
      facts: facts,
      source: { name: '《帝京景物略》（1635），维基文库', url: 'https://zh.wikisource.org/wiki/帝京景物略' }
    };
  }
  function explainNineZh(st, k) {
    var x = st.x, a = dayDate(x, (k - 1) * 9 + 1), b = dayDate(x, k * 9), r = RHYME_ZH[Math.min(4, Math.floor((k - 1) / 2))];
    var done = 0, missed = 0, n, where;
    for (n = (k - 1) * 9 + 1; n <= k * 9; n++) { if (st.kind[n] === 'full' || st.kind[n] === 'late') done++; if (st.kind[n] === 'missed') missed++; }
    if (st.state === 'during' && x.nine === k) where = '眼下正在这一九，今天是第' + zhNum(x.dayInNine) + '日。';
    else if (st.state === 'after' || (st.state === 'during' && x.nine > k)) where = '这一九已经过完。';
    else where = '这一九还没到。';
    return {
      eyebrow: '数九 · 第 ' + ((k - 1) * 9 + 1) + '–' + (k * 9) + ' 日',
      titleZh: NINES[k - 1],
      titleEn: '',
      lead: spanZh(a, b) + '。' + where,
      body: [
        '北京一带流传的《九九歌》里，这一段是「' + r + '」。全首是：' + RHYME_ZH.join('，') + '。' +
          (k === 3 ? '俗话又说「冷在三九」，一年里最冷的日子多半落在这几天。' : ''),
        '这是华北的说法，照的是黄河流域的物候。各地版本不同，江南、岭南另有一套词句，冷暖也对不上北方的节拍，所以只当它是一方水土的经验，不是全国通用的时刻表。',
        '这朵花的九瓣就是这九天：先外圈五瓣，从上方起顺时针，再里圈四瓣。' +
          (st.state === 'before' ? '数九开始之前不能染。'
            : '已染 ' + done + ' 瓣' + (missed ? '；漏了 ' + missed + ' 天，各留一道小墨痕，还可以补染，颜色淡一层。' : '。'))
      ],
      facts: [
        { label: '日期', value: spanZh(a, b) },
        { label: '数九', value: '第 ' + ((k - 1) * 9 + 1) + '–' + (k * 9) + ' 日' },
        { label: '已染', value: done + ' / 9 瓣' }
      ]
    };
  }
  function explainCountZh(st, ctx) {
    var x = st.x, last = dayDate(x, 81), body, facts, spring = '九九数到 ' + fmtDateZh(last) + ' 为止，次日「出九」。出九不是节气。';
    try {
      var ts = ctx.almanac.solarTerms(last.getFullYear());
      if (ts && ts[2] && ts[2].zh === '立春') {
        var li = ts[2].instant, idx = dayNum(li) - dayNum(x.dongzhi) + 1;
        if (idx >= 1 && idx <= 81) {
          spring += '立春在 ' + fmtDateZh(li) + '，落在' + NINES[Math.floor((idx - 1) / 9)] + '第' + zhNum((idx - 1) % 9 + 1) +
            '日，那时还在数九里；俗话「春打六九头」，说的就是立春总在五九、六九之交。';
        }
      }
    } catch (e) {}
    if (st.state === 'before') {
      body = ['还没开始数。数九从冬至当天算起，这个冬天的冬至是 ' + fmtDateZh(x.dongzhi) + '，那天就是一九第一日。',
        '开始以后，这一行读作两个数：第几个九，这一九里的第几天。比如「三九 · 第四日」，2 × 9 + 4，是第 22 日。', spring];
      facts = [{ label: '起', value: fmtDateZh(x.dongzhi) + ' 冬至' }, { label: '还有', value: x.daysUntil + ' 天' }, { label: '止', value: fmtDateZh(last) }];
    } else if (st.state === 'during') {
      body = ['「' + x.nineZh + ' · 第' + zhNum(x.dayInNine) + '日」是第' + zhNum(x.nine) + '个九的第' + zhNum(x.dayInNine) + '天：' +
          (x.nine - 1) + ' × 9 + ' + x.dayInNine + '，是八十一天里的第 ' + x.dayIndex + ' 日，冬至（' + fmtDateZh(x.dongzhi) + '）算第 1 日。',
        (81 - x.dayIndex === 0 ? '今天是最后一天。' : '今天之后还剩 ' + (81 - x.dayIndex) + ' 天。') + '枝上标着「' + x.nineZh + '」的那朵花，就是眼下这一九。', spring];
      facts = [{ label: '今天', value: '第 ' + x.dayIndex + ' 日 · 共 81 日' }, { label: '还剩', value: (81 - x.dayIndex) + ' 天' },
        { label: '起', value: fmtDateZh(x.dongzhi) + ' 冬至' }, { label: '止', value: fmtDateZh(last) }];
    } else {
      body = ['「九九已尽」是说从冬至（' + fmtDateZh(x.dongzhi) + '）到 ' + fmtDateZh(last) + ' 的八十一天都数完了，俗称「出九」。',
        '「春深矣」是《帝京景物略》那句话的收尾：瓣尽而九九出，则春深矣。'];
      facts = [{ label: '起', value: fmtDateZh(x.dongzhi) + ' 冬至' }, { label: '止', value: fmtDateZh(last) }, { label: '亲手染', value: st.hand + ' / 81 瓣' }];
    }
    return { eyebrow: '这一行怎么读', titleZh: el.count.textContent, titleEn: '',
      lead: st.state === 'after' ? '八十一天数完了。' : '两个数：先是第几个九，再是这一九里的第几天。', body: body, facts: facts };
  }
  function explainTodayZh(st) {
    var x = st.x, lead, facts = [];
    if (st.state === 'before') lead = '现在还没有可染的。第一瓣在冬至那天，' + fmtDateZh(x.dongzhi) + '。';
    else if (st.state === 'after') lead = '九九已经数完。漏掉的花瓣仍然可以补染。';
    else if (st.todayDone) lead = '今天这一瓣已经染了。明天的要过了午夜才能染。';
    else lead = '今天这一瓣带一圈淡淡的朱红，在标着「' + x.nineZh + '」的那朵花上。' + (small ? '点那朵花' : '点它') + '，就染上了。';
    if (st.state !== 'before') {
      facts = [{ label: '亲手染', value: st.hand + ' / 81 瓣' }, { label: '其中补染', value: st.late + ' 瓣' }, { label: '漏而未补', value: st.missed + ' 瓣' }];
      if (st.filled) facts.push({ label: '初次打开时代染', value: st.filled + ' 瓣' });
    }
    return {
      eyebrow: '每天一瓣', titleZh: '染今日一瓣', titleEn: '', lead: lead,
      body: [
        '消寒图的意思全在「日染一瓣」：得有人天天来，它才画得完。所以这块屏不会替你染，你点了才算；只能染今天和以前的，明天的不能提前。',
        '漏掉的一天留着空圈和一道小墨痕。回头' + (small ? '点那朵花' : '点它') + '可以补染，颜色淡一层，这样一枝梅花如实记着哪些天你来过。',
        '这幅画只存在这台设备上，一个冬天一幅。'
      ],
      facts: facts
    };
  }

  window.CCDesk.registerFace({
    id: 'xiaohan',
    order: 40,
    title: { zh: '消寒', en: 'Counting Out the Cold' },

    available: function (ctx) { return !!status(ctx); },

    mount: function (r) {
      root = r; layout = ''; paintKey = ''; textKey = '';
      r.innerHTML =
        '<div class="xh">' +
          '<div class="xh-art"></div>' +
          '<div class="xh-copy">' +
            '<div class="xh-source">' +
              '<div class="xh-inscription" lang="zh-CN">' +
                '<h2 class="xh-title"><button type="button" data-explain="title">九九消寒图</button></h2>' +
                '<p class="xh-quote">' + QUOTE.map(function (q) { return '<span>' + q + '</span>'; }).join('') + '</p>' +
                '<p class="xh-cite-zh"></p>' +
              '</div>' +
              '<p class="xh-quote-en"></p>' +
            '</div>' +
            '<div class="xh-now">' +
              '<p class="xh-eyebrow"></p>' +
              '<p class="xh-what"><button type="button" data-explain="title"></button></p>' +
              '<p class="xh-count" lang="zh-CN" role="button" tabindex="0" data-explain="count" data-affordance="none"></p>' +
              '<p class="xh-gloss"></p>' +
              '<p class="xh-line"></p>' +
              '<p class="xh-note" hidden role="button" tabindex="0" data-explain="today"></p>' +
            '</div>' +
          '</div>' +
        '</div>';
      el = {
        wrap: r.querySelector('.xh'), art: r.querySelector('.xh-art'), count: r.querySelector('.xh-count'),
        gloss: r.querySelector('.xh-gloss'), line: r.querySelector('.xh-line'), note: r.querySelector('.xh-note'), ctl: null,
        titleBtn: r.querySelector('.xh-title button'), cite: r.querySelector('.xh-cite-zh'), quoteEn: r.querySelector('.xh-quote-en'),
        eyebrow: r.querySelector('.xh-eyebrow'), what: r.querySelector('.xh-what button')
      };
    },

    update: function (ctx) { draw(ctx); },

    // Taps arrive here through the shell's explain layer. Painting is an answer too: it returns null (no sheet).
    explain: function (key, ctx) {
      var st = ritual(ctx), m, n, k, zh = langOf(ctx) === 'zh';
      if (!st) return null;
      var eTitle = zh ? explainTitleZh : explainTitle, eCount = zh ? explainCountZh : explainCount,
        eToday = zh ? explainTodayZh : explainToday, eNine = zh ? explainNineZh : explainNine;
      if (key === 'title') return eTitle(st);
      if (key === 'count') return eCount(st, ctx);
      if (key === 'today') return eToday(st);
      if (key === 'paint') return paintDay(st.x.dayIndex, ctx) ? null : eToday(st);
      if ((m = /^late-(\d+)$/.exec(key))) { n = +m[1]; return paintDay(n, ctx) ? null : eNine(st, Math.ceil(n / 9)); }
      if ((m = /^nine-(\d)$/.exec(key))) {
        k = +m[1];
        if (small && !st.readOnly) {             // small faces: the blossom is the brush target — today's petal first, then the earliest missed one
          var first = (k - 1) * 9 + 1, pick = 0;
          if (st.state === 'during' && st.x.nine === k && st.kind[st.x.dayIndex] === 'open') pick = st.x.dayIndex;
          else for (n = first; n < first + 9 && !pick; n++) if (st.kind[n] === 'missed') pick = n;
          if (pick && paintDay(pick, ctx)) return null;
        }
        return eNine(st, k);
      }
      return null;
    },

    activate: function (ctx) { active = true; reduced = !!(ctx && ctx.reducedMotion); },
    deactivate: function () { active = false; stopBloom(); },
    unmount: function () { stopBloom(); root = null; el = {}; layout = ''; paintKey = ''; textKey = ''; active = false; }
  });
})();
