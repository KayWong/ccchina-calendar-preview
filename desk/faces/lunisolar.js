/* CCChina Desk — face `lunisolar` 阴阳合历 · Sun Year, Moon Year.

   One idea: the Sun's year is 365.2422 days, twelve months of the Moon are 354.37, so the lunar year never
   closes on the solar one — it falls about 11 days short, and every two or three years a thirteenth month
   (闰月) is added. The hero is one dial that shows exactly that.

   - Outer circle: the Sun's year, FIXED like a clock face. 冬至 at the bottom, 夏至 at the top, clockwise
     (the layout of old Chinese year diagrams: 子 / north / winter below). 24 solar terms at even 15° steps;
     the twelve 中气 are the long ticks that reach inward to the months, the twelve 节 are short.
   - Inner coil: ONE lunar year, 春节 to the eve of the next 春节, as 12 or 13 arcs from 初一 to 初一 at their
     true places against the Sun. It is drawn as a very shallow spiral, so a 354-day year visibly stops short
     of its own beginning (a dotted bridge marks the missing days) and a 384-day year visibly overruns it and
     tucks inside. The leap month is the one arc no long tick reaches; it is the face's one use of gold.
   - Time → angle is piecewise linear between the true solar-term instants, so a tick, a month boundary and
     the line for today all sit on one honest scale. Month boundaries are Beijing midnights of the table's
     初一 days; a 中气 belongs to the month whose days contain its Beijing date — the calendar's own rule.
   - Which month is leap comes from the lunar TABLE (Hong Kong Observatory), never from a rule applied here:
     2033–34 is the known hard case (several months hold no 中气, only 闰冬月 is leap) and the sheet says so.
   - Scrubbing: turn the dial. One full turn is one solar year; the line for today follows the finger
     continuously, the shell's clock moves in whole days (same reason as the moon face: no day/night flicker).
     The coil is re-laid only when the lunar year changes, and then slides to its new place.
   Outside the lunar tables (complete lunar years 2026 … early 2035) the Sun's circle stays and the coil is
   simply absent, with a line that says so. */
(function () {
  'use strict';
  if (!window.CCDesk) return;

  var NS = 'http://www.w3.org/2000/svg';
  var DAY = 864e5, BJ = 8 * 3600e3;
  var SOLAR = 365.2422, SYNODIC = 29.530588;
  var DEG = Math.PI / 180;
  // Dial geometry in viewBox units (the box is 1000 across, centre 0,0).
  var RO = 386;            // the Sun's circle
  var RL = 322;            // the coil's radius at 春节
  var PITCH = 30;          // how far the coil moves inward per full turn
  var GAP = 0.65;          // degrees trimmed from each end of a month arc
  var LABEL_IN = 50;       // month names sit this far inside their arc
  var MONTH_SHORT = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  var MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var ANCHORS = { 23: 1, 5: 1, 11: 1, 17: 1 };   // 冬至 春分 夏至 秋分: always named on the dial

  // ── Small helpers ──────────────────────────────────────────────────────────────────────────
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function zhEl(tag, cls, text) { var n = h(tag, cls, text); n.lang = 'zh-CN'; return n; }
  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function control(node, key, quiet) {
    node.setAttribute('role', 'button'); node.tabIndex = 0;
    node.setAttribute('data-explain', key);
    if (quiet) node.setAttribute('data-affordance', 'none');
    return node;
  }
  function setText(node, value) { if (node.textContent !== value) node.textContent = value; }
  function setAttr(node, name, value) { if (node.getAttribute(name) !== value) node.setAttribute(name, value); }
  function setHidden(node, v) { if (node.hidden !== v) node.hidden = v; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function norm180(d) { d = mod(d, 360); return d > 180 ? d - 360 : d; }
  function f1(n) { return n.toFixed(1); }

  function dayNumOf(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); }
  function dateOfDayNum(n) { var u = new Date(n * DAY); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); }
  function bjMidnight(n) { return n * DAY - BJ; }            // the instant a Beijing civil day begins
  function isoDayNum(iso) { var p = iso.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / DAY); }

  function getLang(ctx) {
    var l = ctx && ctx.lang;
    if (l !== 'en' && l !== 'zh') {
      l = 'en';
      try { var q = new URLSearchParams(location.search).get('lang'); if (q === 'zh' || q === 'en') l = q; } catch (e) {}
    }
    return l;
  }
  // Dates as words. `n` is a serial day number of a civil date.
  function fmtDay(n, lang, withYear) {
    var u = new Date(n * DAY), y = u.getUTCFullYear(), m = u.getUTCMonth(), d = u.getUTCDate();
    if (lang === 'zh') return (withYear ? y + ' 年 ' : '') + (m + 1) + ' 月 ' + d + ' 日';
    return d + ' ' + MON_EN[m] + (withYear ? ' ' + y : '');
  }
  function fmtInstant(date, lang) {
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    var t = p(date.getHours()) + ':' + p(date.getMinutes());
    return fmtDay(dayNumOf(date), lang, true) + (lang === 'zh' ? ' ' : ', ') + t;
  }
  function num(n, digits) {                                   // 6939.6 → "6,939.60"
    var s = n.toFixed(digits == null ? 0 : digits).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return s.join('.');
  }
  function ordinal(n) {
    var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // ── The Sun's scale: instant ↔ absolute angle ──────────────────────────────────────────────
  // Absolute angle: 360 × Y at the 冬至 of December Y−1, +15 per solar term. Dial angle = absolute mod 360,
  // measured clockwise from the bottom. Between two term instants time maps linearly.
  var spans = {};
  function spanOf(A, Y) {
    if (spans[Y]) return spans[Y];
    var prev = A.solarTerms(Y - 1)[23], cur = A.solarTerms(Y), next = A.solarTerms(Y + 1)[0];
    var ms = [prev.instant.getTime()], i;
    for (i = 0; i < 24; i++) ms.push(cur[i].instant.getTime());
    ms.push(next.instant.getTime());
    return (spans[Y] = { ms: ms, terms: cur });
  }
  function absAngle(A, t) {
    var Y = new Date(t + BJ).getUTCFullYear(), s = spanOf(A, Y);
    if (t < s.ms[0]) { Y--; s = spanOf(A, Y); }
    var k = 0;
    while (k < 24 && s.ms[k + 1] <= t) k++;
    return 360 * Y + 15 * (k + (t - s.ms[k]) / (s.ms[k + 1] - s.ms[k]));
  }
  function timeOfAbs(A, ab) {
    var Y = Math.floor(ab / 360), s = spanOf(A, Y), x = (ab - 360 * Y) / 15;
    var k = Math.min(24, Math.floor(x));
    return s.ms[k] + (x - k) * (s.ms[k + 1] - s.ms[k]);
  }
  function termAngle(i) { return (15 * (i + 1)) % 360; }      // dial angle of term i (0 = 小寒 … 23 = 冬至)
  function polar(r, a) { var t = a * DEG; return [-r * Math.sin(t), r * Math.cos(t)]; }

  // ── The lunar year, from the table ─────────────────────────────────────────────────────────
  var years = {}, lastYear = null;
  function lunarAt(A, n) { try { return A.lunarDate(dateOfDayNum(n)); } catch (e) { return null; } }

  /* The lunar year that contains civil day n, or null when the tables do not hold all of it.
     { start, end (day numbers of this 春节 and the next), days, months: [{ month, leap, zh, en, start, n,
       a1, a2 (degrees past 春节), zq: [{ index, zh, en, day }] }], a0 (absolute angle of 春节), total (degrees),
       leap: month | null, name: { yearZh, zodiacZh, zodiacEn, year } } */
  function lunarYear(A, n) {
    if (lastYear && n >= lastYear.start && n < lastYear.end) return lastYear;
    var l = lunarAt(A, n);
    if (!l) return null;
    var first = n - (l.day - 1), guard = 0;
    while (!(l.month === 1 && !l.leap)) {
      var p = lunarAt(A, first - 1);
      if (!p || ++guard > 14) return null;
      first = first - 1 - (p.day - 1); l = p;
    }
    if (years[first] !== undefined) return years[first] && (lastYear = years[first]);
    years[first] = null;
    var months = [], cur = first;
    for (;;) {
      var m = lunarAt(A, cur);
      if (!m || !m.daysInMonth || m.day !== 1) return null;
      if (months.length && m.month === 1 && !m.leap) break;
      if (months.length >= 13) return null;
      months.push({ month: m.month, leap: !!m.leap, zh: m.monthZh, en: m.monthEn, start: cur, n: m.daysInMonth, zq: [] });
      cur += m.daysInMonth;
    }
    var yr = { start: first, end: cur, days: cur - first, months: months, leap: null };
    yr.a0 = absAngle(A, bjMidnight(first));
    months.forEach(function (mo) {
      mo.a1 = absAngle(A, bjMidnight(mo.start)) - yr.a0;
      mo.a2 = absAngle(A, bjMidnight(mo.start + mo.n)) - yr.a0;
      if (mo.leap) yr.leap = mo;
    });
    yr.total = months[months.length - 1].a2;
    // Which 中气 fall inside which month (by Beijing date, as the calendar itself decides).
    var gy = dateOfDayNum(first).getFullYear();
    [gy, gy + 1].forEach(function (Y) {
      spanOf(A, Y).terms.forEach(function (t) {
        if (t.index % 2 !== 1) return;
        var dn = isoDayNum(t.dateBeijing);
        for (var i = 0; i < months.length; i++) {
          if (dn >= months[i].start && dn < months[i].start + months[i].n) { months[i].zq.push({ index: t.index, zh: t.zh, en: t.en, day: dn, instant: t.instant }); break; }
        }
      });
    });
    var g = null;
    try { g = A.ganzhi(new Date(dateOfDayNum(first + 120).getTime() + 12 * 3600e3)); } catch (e) { g = null; }
    yr.name = g && g.yearByLunarNewYear ? g.yearByLunarNewYear : null;
    yr.drift = yr.days - SOLAR;
    return (lastYear = years[first] = yr);
  }
  // The next leap month after this lunar year, as far as the tables reach.
  function nextLeap(A, yr) {
    if (yr.nextLeap !== undefined) return yr.nextLeap;
    var y = yr, out = null;
    for (var i = 0; i < 6 && !out; i++) {
      y = lunarYear(A, y.end);
      if (!y) break;
      if (y.leap) out = { month: y.leap, year: y };
    }
    lastYear = yr;
    return (yr.nextLeap = out);
  }
  // Every 春节 the tables know (complete lunar years start at each but the last). Scanned once, on demand.
  var coverage;
  function covered(A) {
    if (coverage !== undefined) return coverage;
    var list = [], y0 = null, y1 = null, y;
    for (y = 1990; y <= 2110; y++) {
      if (lunarAt(A, Math.round(Date.UTC(y, 6, 1) / DAY))) { if (y0 == null) y0 = y; y1 = y; }
    }
    if (y0 != null) {
      for (var n = Math.round(Date.UTC(y0, 0, 1) / DAY), end = Math.round(Date.UTC(y1, 11, 31) / DAY); n <= end;) {
        var l = lunarAt(A, n);
        if (!l) { n++; continue; }
        if (l.month === 1 && !l.leap && l.day === 1) { list.push(n); n += 350; }
        else n += l.month === 1 && !l.leap ? 1 : (l.daysInMonth ? l.daysInMonth - l.day + 1 : 1);
      }
    }
    return (coverage = list.length > 1 ? { first: list[0], last: list[list.length - 1], cny: list } : null);
  }
  // The 冬至 days on either side of civil day n: { prev, next } as day numbers (prev ≤ n < next).
  function dongzhiAround(A, n) {
    var y = dateOfDayNum(n).getFullYear();
    var d = isoDayNum(spanOf(A, y).terms[23].dateBeijing);
    if (n >= d) return { prev: d, next: isoDayNum(spanOf(A, y + 1).terms[23].dateBeijing) };
    return { prev: isoDayNum(spanOf(A, y - 1).terms[23].dateBeijing), next: d };
  }

  // ── Build ──────────────────────────────────────────────────────────────────────────────────
  var root = null, el = {}, last = {}, lastCtx = null, lang = 'en', shownYear = null;

  function coilR(rel) { return RL - PITCH * rel / 360; }
  function coilPath(a0, r1, r2) {
    var steps = Math.max(2, Math.ceil((r2 - r1) / 3)), s = '';
    for (var i = 0; i <= steps; i++) {
      var rel = r1 + (r2 - r1) * i / steps, p = polar(coilR(rel), a0 + rel);
      s += (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]);
    }
    return s;
  }

  function build(r) {
    var wrap = h('div', 'ls');
    var stage = h('div', 'ls-stage');
    var box = h('div', 'ls-box');
    var dial = h('div', 'ls-dial');
    dial.setAttribute('data-scrub', '');
    dial.setAttribute('role', 'group');

    var s = svg('svg', { viewBox: '-500 -500 1000 1000', 'aria-hidden': 'true', 'class': 'ls-svg' });
    // Hit band first (lowest): the whole ring region turns time and, tapped, explains the dial.
    var band = svg('circle', { r: (RO + 30 + RL - PITCH - 40) / 2, 'class': 'ls-band', 'data-explain': 'ring', 'data-affordance': 'none' });
    band.style.strokeWidth = String(RO + 30 - (RL - PITCH - 40));
    s.append(band);

    // The Sun's circle and its 24 terms.
    var solar = svg('g', { 'class': 'ls-solar' });
    solar.append(svg('circle', { r: RO, 'class': 'ls-track' }));
    el.ticks = []; el.spokes = [];
    for (var i = 0; i < 24; i++) {
      var a = termAngle(i), zq = i % 2 === 1;
      var p1 = polar(RO, a), p2 = polar(RO - (zq ? 17 : 9), a);
      if (zq) {
        var sp = svg('line', { 'class': 'ls-spoke' });
        solar.append(sp); el.spokes[i] = sp;
      }
      var t = svg('line', { x1: f1(p1[0]), y1: f1(p1[1]), x2: f1(p2[0]), y2: f1(p2[1]), 'class': 'ls-tick' + (zq ? ' is-zq' : '') });
      solar.append(t); el.ticks[i] = t;
    }
    s.append(solar);

    // The coil: 13 month arcs (the 13th is used only in a leap year), the bridge over the missing days, 春节.
    el.lunar = svg('g', { 'class': 'ls-lunar' });
    el.bridge = svg('path', { 'class': 'ls-bridge' });
    el.lunar.append(el.bridge);
    el.arcs = []; el.arcHits = [];
    for (var m = 0; m < 13; m++) {
      var arc = svg('path', { 'class': 'ls-arc' });
      el.lunar.append(arc); el.arcs.push(arc);
    }
    el.cny = svg('circle', { r: 9, 'class': 'ls-cny' });
    el.lunar.append(el.cny);
    s.append(el.lunar);

    // Today: one line across both scales.
    el.hand = svg('g', { 'class': 'ls-hand' });
    el.handLine = svg('line', { x1: 0, x2: 0, 'class': 'ls-hand-line' });
    el.hand.append(el.handLine);
    s.append(el.hand);

    // Hit targets (invisible, generous), above the band.
    var hits = svg('g', { 'class': 'ls-hits' });
    el.termHits = [];
    for (var k = 0; k < 24; k++) {
      var ta = termAngle(k), q1 = polar(RO + 6, ta - 7.2), q2 = polar(RO + 6, ta + 7.2);
      var th = svg('path', { d: 'M' + f1(q1[0]) + ' ' + f1(q1[1]) + 'A' + (RO + 6) + ' ' + (RO + 6) + ' 0 0 1 ' + f1(q2[0]) + ' ' + f1(q2[1]),
        'class': 'ls-hit ls-hit-term', 'data-explain': 't' + k, 'data-affordance': 'none' });
      hits.append(th); el.termHits.push(th);
    }
    el.hitsLunar = svg('g', { 'class': 'ls-lunar' });
    for (m = 0; m < 13; m++) {
      var ah = svg('path', { 'class': 'ls-hit ls-hit-arc', 'data-explain': 'm' + m, 'data-affordance': 'none' });
      el.hitsLunar.append(ah); el.arcHits.push(ah);
    }
    el.bridgeHit = svg('path', { 'class': 'ls-hit ls-hit-arc', 'data-explain': 'drift', 'data-affordance': 'none' });
    el.cnyHit = svg('circle', { r: 30, 'class': 'ls-hit ls-hit-dot', 'data-explain': 'cny', 'data-affordance': 'none' });
    el.hitsLunar.append(el.bridgeHit, el.cnyHit);
    hits.append(el.hitsLunar);
    s.append(hits);
    dial.append(s);

    // Words on the dial are HTML, so they keep the type scale whatever the dial's size.
    el.labels = h('div', 'ls-labels');
    el.termLabels = {};
    [23, 5, 11, 17].forEach(function (i) { el.termLabels[i] = makeTermLabel(i, true); el.labels.append(el.termLabels[i].node); });
    el.nowLabel = makeTermLabel(-1, false);
    el.labels.append(el.nowLabel.node);
    el.monthLabels = [];
    el.months = h('div', 'ls-months');
    for (m = 0; m < 13; m++) {
      var ml = control(zhEl('span', 'ls-mlabel'), 'm' + m, true);
      ml.full = h('span', 'ls-m-full'); ml.short = h('span', 'ls-m-short');
      ml.append(ml.full, ml.short);
      el.months.append(ml); el.monthLabels.push(ml);
    }
    el.cnyLabel = control(zhEl('span', 'ls-cny-label', '春节'), 'cny', true);
    el.months.append(el.cnyLabel);
    el.labels.append(el.months);
    // The handle on the line for today: the slider itself. It comes before the names in the DOM so a keyboard
    // reaches it first; CSS keeps it on top.
    el.knob = h('div', 'ls-knob');
    el.knob.setAttribute('role', 'slider'); el.knob.tabIndex = 0;
    el.knob.setAttribute('data-explain', 'today'); el.knob.setAttribute('data-affordance', 'none');
    el.knob.setAttribute('aria-valuemin', '1');
    dial.append(el.knob, el.labels);
    el.dial = dial; el.box = box;

    // Centre: which lunar year the coil is.
    el.core = control(h('div', 'ls-core'), 'year', true);
    el.coreZh = zhEl('span', 'ls-core-zh'); el.coreSub = h('span', 'ls-core-sub');
    el.core.append(el.coreZh, el.coreSub);
    box.append(dial, el.core);
    stage.append(box);

    // The quiet column.
    var text = h('div', 'ls-text');
    var head = h('div', 'ls-head');
    var title = h('h2', 'ls-title');
    el.title = control(zhEl('span', 'ls-title-text'), 'date', true);
    title.append(el.title);
    el.mark = control(h('span', 'ls-mark'), 'cny', true); el.mark.hidden = true;
    head.append(title, el.mark);
    var info = h('div', 'ls-info');
    el.gloss = h('p', 'ls-gloss');
    el.sun = control(h('p', 'ls-row'), 'sun', false);
    el.moon = control(h('p', 'ls-row'), 'moon', false);
    el.drift = control(h('p', 'ls-drift'), 'drift', true);
    el.driftNum = h('span', 'ls-num'); el.driftLabel = h('span', 'ls-drift-label');
    el.drift.append(el.driftNum, el.driftLabel);
    el.leap = control(h('p', 'ls-leap'), 'leap', false);
    el.note = control(h('p', 'ls-note'), 'nodata', false); el.note.hidden = true;
    info.append(el.gloss, el.sun, el.moon, el.drift, el.leap, el.note);
    text.append(head, info);
    el.head = head;

    wrap.append(stage, text);
    r.append(wrap);
    el.wrap = wrap;
  }

  function makeTermLabel(i, anchor) {
    var node = control(h('span', 'ls-term' + (anchor ? ' is-anchor' : '')), 't' + i, true);
    var o = { node: node, zh: zhEl('span', 'ls-term-zh'), en: h('span', 'ls-term-en'), index: i };
    node.append(o.zh, o.en);
    if (anchor) placeTermLabel(o, i);
    return o;
  }
  function placeTermLabel(o, i) {
    var a = termAngle(i), p = polar(RO + 16, a), u = polar(1, a);
    o.node.style.left = f1(50 + p[0] / 10) + '%'; o.node.style.top = f1(50 + p[1] / 10) + '%';
    o.node.style.setProperty('--ux', u[0].toFixed(3)); o.node.style.setProperty('--uy', u[1].toFixed(3));
    o.node.setAttribute('data-explain', 't' + i);
    o.index = i;
  }

  // ── Words ──────────────────────────────────────────────────────────────────────────────────
  // A row of the column: a label and one or two segments. Parts: 'text', { n: number }, { zh: '冬至' }, { gl: 'gloss' }.
  function setRow(node, key, label, segs) {
    var sig = lang + '|' + label + JSON.stringify(segs);
    if (last[key] === sig) return;
    last[key] = sig;
    node.textContent = '';
    var lab = h('span', 'ls-row-label', label);
    if (lang === 'zh') lab.lang = 'zh-CN';
    var val = h('span', 'ls-row-val');
    segs.forEach(function (seg) {
      var sn = h('span', 'ls-seg');
      seg.forEach(function (part) {
        if (typeof part === 'string') sn.append(part);
        else if (part.n != null) sn.append(h('span', 'ls-n', String(part.n)));
        else if (part.zh) sn.append(zhEl('span', 'ls-zh', part.zh));
        else if (part.gl) sn.append(h('span', 'ls-gl', part.gl));
      });
      val.append(sn);
    });
    node.append(lab, val);
  }

  function setMark(on) {
    if (last.mark === on) return;
    last.mark = on;
    el.mark.textContent = '';
    if (on) {
      var fn = window.CCDesk && window.CCDesk.seal, html = '';
      try { html = typeof fn === 'function' ? fn('春节') || '' : ''; } catch (e) { html = ''; }
      if (html) { el.mark.innerHTML = html; el.mark.hidden = false; return; }
    }
    el.mark.hidden = true;
  }

  // ── Lay the coil for one lunar year (only when the year changes) ───────────────────────────
  function layYear(A, yr, animate) {
    var prev = shownYear;
    shownYear = yr;
    last.month = -1;
    var i;
    if (!yr) {
      el.wrap.classList.add('is-nodata');
      for (i = 0; i < 12; i++) spokeTo(i * 2 + 1, RL + 8);
      return;
    }
    el.wrap.classList.remove('is-nodata');
    var a0 = mod(yr.a0, 360), n = yr.months.length;
    for (i = 0; i < 13; i++) {
      var arc = el.arcs[i], hit = el.arcHits[i], lab = el.monthLabels[i];
      if (i >= n) { arc.setAttribute('d', ''); hit.setAttribute('d', ''); lab.hidden = true; continue; }
      var mo = yr.months[i], d = coilPath(a0, mo.a1 + GAP, mo.a2 - GAP);
      arc.setAttribute('d', d); hit.setAttribute('d', d);
      arc.setAttribute('class', 'ls-arc' + (mo.leap ? ' is-leap' : ''));
      // The name sits where this arc is the only turn of the coil (a 13-month year overlaps its own start).
      var lo = Math.max(mo.a1, yr.total - 360), hi = Math.min(mo.a2, 360);
      var mid = hi - lo > 6 ? (lo + hi) / 2 : (mo.a1 + mo.a2) / 2, p = polar(coilR(mid) - LABEL_IN, a0 + mid);
      lab.hidden = false;
      lab.style.left = f1(50 + p[0] / 10) + '%'; lab.style.top = f1(50 + p[1] / 10) + '%';
      setText(lab.full, mo.zh); setText(lab.short, mo.leap ? '闰' : MONTH_SHORT[mo.month - 1]);
      lab.className = 'ls-mlabel' + (mo.leap ? ' is-leap' : '');
    }
    // The missing days of an ordinary year: a dotted bridge from the last day to where the Sun comes round.
    var open = yr.total < 360 - 2 * GAP;
    var bd = open ? coilPath(a0, yr.total + GAP, 360 - GAP) : '';
    el.bridge.setAttribute('d', bd); el.bridgeHit.setAttribute('d', bd);
    var c = polar(RL, a0);
    el.cny.setAttribute('cx', f1(c[0])); el.cny.setAttribute('cy', f1(c[1]));
    el.cnyHit.setAttribute('cx', f1(c[0])); el.cnyHit.setAttribute('cy', f1(c[1]));
    // 春节 is named in the band between the rings, on the side of its dot that is clear of the long ticks at 30° and 60°.
    var clear = function (x) { return Math.min(Math.abs(x - 30), Math.abs(x - 60)); };
    yr.cnyLabelAt = clear(a0 - 5) >= clear(a0 + 5) ? a0 - 5 : a0 + 5;
    var cl = polar((RO + RL) / 2 + 3, yr.cnyLabelAt);
    el.cnyLabel.style.left = f1(50 + cl[0] / 10) + '%'; el.cnyLabel.style.top = f1(50 + cl[1] / 10) + '%';
    // Each long tick runs in to the month that holds it (the innermost turn of the coil at that angle).
    for (i = 0; i < 12; i++) {
      var ti = i * 2 + 1, rel = mod(termAngle(ti) - a0, 360);
      if (rel + 360 <= yr.total) rel += 360;
      spokeTo(ti, coilR(rel) + 9);
    }
    // Slide from where the old year lay to where the new one lies (春节 walks back, or jumps forward).
    if (animate && prev && prev !== yr && (prev.end === yr.start || yr.end === prev.start)) {
      var delta = norm180(mod(prev.a0, 360) - a0);
      [el.lunar, el.hitsLunar].forEach(function (g) {
        g.style.transition = 'none'; g.style.transform = 'rotate(' + delta.toFixed(2) + 'deg)';
      });
      el.months.style.transition = 'none'; el.months.style.opacity = '0';
      el.lunar.getBoundingClientRect();
      [el.lunar, el.hitsLunar].forEach(function (g) { g.style.transition = ''; g.style.transform = ''; });
      el.months.style.transition = ''; el.months.style.opacity = '';
    }
  }
  function spokeTo(ti, r) {
    var a = termAngle(ti), p1 = polar(RO - 17, a), p2 = polar(r, a), sp = el.spokes[ti];
    sp.setAttribute('x1', f1(p1[0])); sp.setAttribute('y1', f1(p1[1]));
    sp.setAttribute('x2', f1(p2[0])); sp.setAttribute('y2', f1(p2[1]));
  }

  // The line for today and its handle. `ms` may run ahead of the shell's whole-day clock while a finger turns the dial.
  function setHand(A, ms) {
    var ab = absAngle(A, ms), a = mod(ab, 360), yr = shownYear, inner = RL - 8;
    if (yr) {
      var rel = ab - yr.a0;
      rel = rel < 0 ? 0 : rel > yr.total ? yr.total : rel;
      inner = coilR(rel) - 15;
    }
    if (!el.boxW) el.boxW = el.box.clientWidth;
    var key = a.toFixed(2) + '|' + inner.toFixed(0) + '|' + el.boxW;
    if (last.hand === key) return;
    last.hand = key;
    el.hand.setAttribute('transform', 'rotate(' + a.toFixed(2) + ')');
    // The line for today passes over 春节's name for a few days a year: the name steps aside.
    var near = !!yr && Math.abs(norm180(a - yr.cnyLabelAt)) < 6.5;
    if (last.cnyNear !== near) { last.cnyNear = near; el.cnyLabel.classList.toggle('is-near', near); }
    el.handLine.setAttribute('y1', String(RO)); el.handLine.setAttribute('y2', inner.toFixed(0));
    var p = polar(RO * el.boxW / 1000, a);
    el.knob.style.transform = 'translate3d(' + f1(p[0]) + 'px,' + f1(p[1]) + 'px,0)';
  }

  // ── Update ─────────────────────────────────────────────────────────────────────────────────
  function facts(ctx) {
    // Everything the words need for ctx.now. Returns null without an almanac.
    var A = ctx && ctx.almanac;
    if (!A) return null;
    var now = ctx.now, n = dayNumOf(now), o = { A: A, n: n };
    try {
      o.ld = A.lunarDate(now);
      o.yr = lunarYear(A, n);
      o.ct = A.currentTerm(now);
      o.dz = dongzhiAround(A, n);
      o.fest = A.festival(now);
    } catch (e) { return null; }
    o.suiDay = n - o.dz.prev + 1; o.suiLen = o.dz.next - o.dz.prev; o.toDz = o.dz.next - n;
    if (o.yr) {
      o.yearDay = n - o.yr.start + 1; o.toCny = o.yr.end - n;
      o.mi = 0;
      for (var i = 0; i < o.yr.months.length; i++) if (n >= o.yr.months[i].start) o.mi = i;
      o.driftDays = Math.round(Math.abs(o.yr.drift));
      o.short = o.yr.drift < 0;
    }
    return o;
  }

  function update(ctx) {
    if (!root) return;
    lastCtx = ctx;
    var A = ctx.almanac;
    if (!A) return;
    var newLang = getLang(ctx), langChanged = newLang !== lang || !last.langSet;
    lang = newLang; last.langSet = true;
    var scrubbing = !!ctx.scrubbing;
    if (el.wrap.classList.contains('is-scrub') !== scrubbing) el.wrap.classList.toggle('is-scrub', scrubbing);
    if (!scrubbing) el.boxW = el.box.clientWidth;             // re-measure at rest (resize lands here)

    var n = dayNumOf(ctx.now);
    if (!langChanged && last.day === n) {                      // same civil day: only the line can have moved
      setHand(A, drag && handMs != null ? handMs : ctx.now.getTime());
      return;
    }
    var f = facts(ctx);
    if (!f) return;
    last.day = n;
    var zh = lang === 'zh', yr = f.yr;

    if (yr !== shownYear || !last.laid) { layYear(A, yr, !!last.laid && !ctx.reducedMotion); last.laid = true; }
    last.hand = '';
    setHand(A, drag && handMs != null ? handMs : ctx.now.getTime());

    // Solar terms: the current one takes the accent; if it is not one of the four anchors it gets a label of its own.
    var ci = f.ct.term.index;
    if (last.term !== ci || langChanged) {
      last.term = ci;
      for (var i = 0; i < 24; i++) {
        var cls = 'ls-tick' + (i % 2 === 1 ? ' is-zq' : '') + (i === ci ? ' is-now' : '');
        if (el.ticks[i].getAttribute('class') !== cls) el.ticks[i].setAttribute('class', cls);
      }
      var terms = A.data.terms;
      [23, 5, 11, 17].forEach(function (ai) {
        var o = el.termLabels[ai];
        setText(o.zh, terms[ai].zh); setText(o.en, zh ? '' : terms[ai].en);
        o.node.classList.toggle('is-now', ai === ci);
        // A neighbouring current-term label needs the room: the anchor keeps its name and drops its gloss.
        o.node.classList.toggle('is-tight', Math.abs(norm180(termAngle(ai) - termAngle(ci))) === 15);
        setAttr(o.node, 'aria-label', zh ? terms[ai].zh + '：这是什么？' : terms[ai].zh + ', ' + terms[ai].en + ': what is this?');
      });
      var nl = el.nowLabel;
      if (ANCHORS[ci]) nl.node.hidden = true;
      else {
        nl.node.hidden = false;
        placeTermLabel(nl, ci);
        setText(nl.zh, terms[ci].zh); setText(nl.en, zh ? '' : terms[ci].en);
        nl.node.className = 'ls-term is-now';
        setAttr(nl.node, 'aria-label', zh ? '当前节气' + terms[ci].zh + '：这是什么？' : 'Current solar term ' + terms[ci].zh + ', ' + terms[ci].en + ': what is this?');
      }
    }

    // The coil's current month.
    var mi = yr ? f.mi : -1;
    if (last.month !== mi || langChanged) {
      last.month = mi;
      for (var k = 0; k < 13; k++) {
        var mo = yr && yr.months[k];
        if (!mo) continue;
        var ac = 'ls-arc' + (mo.leap ? ' is-leap' : '') + (k === mi ? ' is-now' : '');
        if (el.arcs[k].getAttribute('class') !== ac) el.arcs[k].setAttribute('class', ac);
        el.monthLabels[k].classList.toggle('is-now', k === mi);
        setAttr(el.monthLabels[k], 'aria-label', zh
          ? mo.zh + '，' + mo.n + ' 天' + (mo.leap ? '，闰月' : '') + '：这是什么？'
          : mo.zh + ', ' + mo.en + ', ' + mo.n + ' days' + (mo.leap ? ', the leap month' : '') + ': what is this?');
      }
    }

    // Centre.
    if (yr && yr.name) {
      setText(el.coreZh, yr.name.yearZh + '年');
      var gy = dateOfDayNum(yr.start).getFullYear();
      var span = gy + '–' + String(gy + 1).slice(2);
      el.coreSub.textContent = '';
      if (zh) { el.coreSub.lang = 'zh-CN'; el.coreSub.append(yr.name.zodiacZh + '年 · ' + span); }
      else { el.coreSub.removeAttribute('lang'); el.coreSub.append(h('span', 'ls-core-en', 'Year of the ' + yr.name.zodiacEn), h('span', 'ls-core-span', span)); }
      setAttr(el.core, 'aria-label', zh ? '农历' + yr.name.yearZh + '年：这是什么？' : 'Lunar year ' + yr.name.yearZh + ', Year of the ' + yr.name.zodiacEn + ': what is this?');
    }
    setHidden(el.core, !(yr && yr.name));

    // Column.
    var ld = f.ld, T = A.data.terms;
    setText(el.title, ld ? ld.label : f.ct.term.zh);
    setAttr(el.title, 'data-explain', ld ? 'date' : 't' + ci);
    setAttr(el.title, 'aria-label', zh ? (ld ? '农历' + ld.label : f.ct.term.zh) + '：这是什么？' : (ld ? ld.label + ', lunar date' : f.ct.term.zh + ', ' + f.ct.term.en) + ': what is this?');
    setMark(!!(f.fest && f.fest.id === 'chunjie'));
    if (el.gloss.lang !== (zh ? 'zh-CN' : '')) { if (zh) el.gloss.lang = 'zh-CN'; else el.gloss.removeAttribute('lang'); }
    if (zh) setText(el.gloss, yr && yr.name ? '农历' + yr.name.yearZh + '年' : f.ct.term.zh + ' · ' + T[f.ct.next.index].zh + '将至');
    else setText(el.gloss, ld ? 'Day ' + ld.day + ' of the ' + ld.monthEn : f.ct.term.en);

    var dzToday = f.suiDay === 1, cnyToday = yr && f.yearDay === 1;
    setRow(el.sun, 'sun', zh ? '太阳' : 'Sun', zh
      ? [['第 ', { n: f.suiDay }, ' / ' + f.suiLen + ' 日'], dzToday ? ['今日冬至'] : ['距冬至 ', { n: f.toDz }, ' 日']]
      : [['Day ', { n: f.suiDay }, ' of ' + f.suiLen], dzToday ? [{ zh: '冬至' }, { gl: ' Winter Solstice' }, ' today'] : [{ n: f.toDz }, f.toDz === 1 ? ' day to ' : ' days to ', { zh: '冬至' }, { gl: ' Winter Solstice' }]]);
    setAttr(el.sun, 'aria-label', zh ? '太阳年：冬至起第 ' + f.suiDay + ' 日，距冬至 ' + f.toDz + ' 日。这是什么？' : 'Sun’s year: day ' + f.suiDay + ' of ' + f.suiLen + ', ' + f.toDz + ' days to the winter solstice. What is this?');
    if (yr) {
      setRow(el.moon, 'moon', zh ? '月亮' : 'Moon', zh
        ? [['第 ', { n: f.yearDay }, ' / ' + yr.days + ' 日'], cnyToday ? ['今日春节'] : ['距春节 ', { n: f.toCny }, ' 日']]
        : [['Day ', { n: f.yearDay }, ' of ' + yr.days], cnyToday ? [{ zh: '春节' }, { gl: ' Spring Festival' }, ' today'] : [{ n: f.toCny }, f.toCny === 1 ? ' day to ' : ' days to ', { zh: '春节' }, { gl: ' Spring Festival' }]]);
      setAttr(el.moon, 'aria-label', zh ? '农历年：第 ' + f.yearDay + ' 日，共 ' + yr.days + ' 日，距春节 ' + f.toCny + ' 日。这是什么？' : 'Moon’s year: day ' + f.yearDay + ' of ' + yr.days + ', ' + f.toCny + ' days to Spring Festival. What is this?');
      setText(el.driftNum, String(f.driftDays));
      if (zh) { el.driftLabel.lang = 'zh-CN'; setText(el.driftLabel, f.short ? '日 · 农历年短于太阳年' : '日 · 农历年长于太阳年'); }
      else { el.driftLabel.removeAttribute('lang'); setText(el.driftLabel, f.driftDays === 1 ? (f.short ? 'day short of the Sun' : 'day past the Sun') : (f.short ? 'days short of the Sun' : 'days past the Sun')); }
      setAttr(el.drift, 'aria-label', zh ? '这个农历年比太阳年' + (f.short ? '短 ' : '长 ') + f.driftDays + ' 日：为什么？' : 'This lunar year is ' + f.driftDays + ' days ' + (f.short ? 'shorter' : 'longer') + ' than the Sun’s year: why?');
      // Leap line.
      var sig = lang + '|' + yr.start, nx = yr.leap ? null : nextLeap(A, yr);
      if (last.leap !== sig) {
        last.leap = sig;
        el.leap.textContent = '';
        if (zh) el.leap.lang = 'zh-CN'; else el.leap.removeAttribute('lang');
        if (yr.leap) {
          if (zh) el.leap.append('今年' + yr.leap.zh + '，全年十三个月。');
          else el.leap.append('A leap year: ', zhEl('span', 'ls-zh', yr.leap.zh), ' makes thirteen months.');
        } else if (zh) {
          el.leap.append('今年无闰月。' + (nx ? '下一个是 ' + dateOfDayNum(nx.month.start).getFullYear() + ' 年' + nx.month.zh + '。' : ''));
        } else {
          el.leap.append('No leap month this year.');
          if (nx) el.leap.append(' Next: ', zhEl('span', 'ls-zh', nx.month.zh), ', ' + dateOfDayNum(nx.month.start).getFullYear() + '.');
        }
        setAttr(el.leap, 'aria-label', zh ? '闰月：这是什么？' : 'Leap month: what is this?');
      }
    }
    setHidden(el.moon, !yr); setHidden(el.drift, !yr); setHidden(el.leap, !yr);
    setHidden(el.note, !!yr);
    if (!yr) {
      var cov = covered(A), msg;
      if (zh) msg = cov ? '此日无完整农历数据。本机农历表覆盖 ' + fmtDay(cov.first, 'zh', true) + '至 ' + fmtDay(cov.last - 1, 'zh', true) + '。' : '本机没有农历数据。';
      else msg = cov ? 'No lunar data for this date. The tables on this device run from ' + fmtDay(cov.first, 'en', true) + ' to ' + fmtDay(cov.last - 1, 'en', true) + '.' : 'No lunar data on this device.';
      setText(el.note, msg);
      if (zh) el.note.lang = 'zh-CN'; else el.note.removeAttribute('lang');
    }

    // Accessible names for the dial and its slider.
    var termName = zh ? f.ct.term.zh : f.ct.term.zh + ' ' + f.ct.term.en;
    setAttr(el.dial, 'aria-label', zh ? '年盘：外圈二十四节气，内圈农历各月' : 'Year dial: the Sun’s 24 solar terms outside, the lunar months inside');
    setAttr(el.knob, 'aria-label', zh ? '今日在年盘上的位置，可拖动预览' : 'Today on the year dial; drag or use arrow keys to preview other days');
    setAttr(el.knob, 'aria-valuemax', String(yr ? yr.days : f.suiLen));
    setAttr(el.knob, 'aria-valuenow', String(yr ? f.yearDay : f.suiDay));
    setAttr(el.knob, 'aria-valuetext', zh
      ? (ld ? '农历' + ld.label + '，' : '') + termName + (yr ? '，农历年第 ' + f.yearDay + ' 日' : '')
      : (ld ? ld.label + ', day ' + ld.day + ' of the ' + ld.monthEn + '; ' : '') + termName + (yr ? '; day ' + f.yearDay + ' of ' + yr.days + ' in the lunar year' : ''));
    setAttr(el.cnyLabel, 'aria-label', zh ? '春节：为什么每年日子不同？' : '春节, Spring Festival: why does it move?');
    setAttr(el.mark, 'aria-label', zh ? '春节：这是什么？' : '春节, Spring Festival: what is this?');
    setAttr(el.note, 'aria-label', zh ? '无农历数据：为什么？' : 'No lunar data: why?');
  }

  // ── Scrub: turn the dial ───────────────────────────────────────────────────────────────────
  var drag = null, handMs = null, keep = 0, suppressClick = false;
  function desk() { return window.CCDesk; }
  function scrubTo(ms) { var D = desk(); return !!(D && typeof D.scrub === 'function' && D.scrub(new Date(ms))); }
  function shownMs() { var D = desk(); return D && D.now ? D.now().getTime() : (lastCtx ? lastCtx.now.getTime() : 0); }
  function realMs() { var D = desk(); return D && D.realNow ? D.realNow().getTime() : shownMs(); }
  function quant(ms) { var r = realMs(); return r + Math.round((ms - r) / DAY) * DAY; }   // whole days from now: same hour, no day/night flicker
  function pointerAngle(e) {
    var r = drag.rect;
    return Math.atan2(-(e.clientX - (r.left + r.width / 2)), e.clientY - (r.top + r.height / 2)) / DEG;
  }
  function endDrag(returnHome) {
    clearInterval(keep); keep = 0;
    drag = null; handMs = null;
    if (returnHome && desk() && desk().scrubEnd) desk().scrubEnd();
  }
  function onDown(e) {
    if ((drag && drag.moved) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var A = lastCtx && lastCtx.almanac;
    if (!A) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, rect: el.box.getBoundingClientRect(), moved: false, acc: 0, phi: 0, abs0: 0 };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var A = lastCtx && lastCtx.almanac;
    if (!A) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 6) return;
      // The gesture is a turn: from here on the dial follows the finger's angle, wherever it was grabbed.
      drag.moved = true;
      drag.phi = pointerAngle(e);
      drag.abs0 = absAngle(A, shownMs());
      try { el.dial.setPointerCapture(e.pointerId); } catch (err) {}
      clearInterval(keep);
      keep = setInterval(function () { if (drag && drag.moved && handMs != null) scrubTo(quant(handMs)); }, 3000);   // a resting finger is not "left alone"
    }
    var phi = pointerAngle(e);
    drag.acc += norm180(phi - drag.phi); drag.phi = phi;
    handMs = timeOfAbs(A, drag.abs0 + drag.acc);
    setHand(A, handMs);                                       // 1:1 under the finger, this frame
    scrubTo(quant(handMs));                                   // the shell's clock follows in whole days
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var moved = drag.moved;
    try { el.dial.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved) { suppressClick = true; setTimeout(function () { suppressClick = false; }, 80); }   // a turn is not a question
    endDrag(moved);
  }
  function onClickCapture(e) { if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); } }
  // One lunar month on, keeping the day of the month where it exists.
  function monthStep(A, ms, dir) {
    var n = dayNumOf(new Date(ms)), l = lunarAt(A, n);
    if (!l || !l.daysInMonth) return ms + dir * 30 * DAY;
    var first = n - (l.day - 1), target;
    if (dir > 0) {
      var nx = lunarAt(A, first + l.daysInMonth);
      if (!nx) return ms + 30 * DAY;
      target = first + l.daysInMonth + Math.min(l.day, nx.daysInMonth || 29) - 1;
    } else {
      var pv = lunarAt(A, first - 1);
      if (!pv) return ms - 30 * DAY;
      target = first - pv.day + Math.min(l.day, pv.day) - 1;
    }
    return ms + (target - n) * DAY;
  }
  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var A = lastCtx && lastCtx.almanac, D = desk(), k = e.key;
    if (!A) return;
    var fwd = k === 'ArrowRight' || k === 'ArrowUp' || k === 'PageUp', back = k === 'ArrowLeft' || k === 'ArrowDown' || k === 'PageDown';
    if (fwd || back) {
      e.preventDefault();
      if (drag) endDrag(false);
      var dir = fwd ? 1 : -1, t = shownMs();
      if (k === 'PageUp' || k === 'PageDown') t = e.shiftKey ? timeOfAbs(A, absAngle(A, t) + dir * 360) : monthStep(A, t, dir);
      else t += dir * DAY;
      scrubTo(quant(t));
    } else if (k === 'Escape') {
      if (lastCtx && lastCtx.scrubbing) { e.preventDefault(); endDrag(true); }
    } else if (k === 'Enter' || k === ' ') {
      // The pager leaves every key inside a scrub region to the face, so the question is asked here.
      var t2 = e.target && e.target.closest ? e.target.closest('[data-explain]') : null;
      if (!t2) return;
      e.preventDefault();
      var content = lastCtx ? explain(t2.getAttribute('data-explain'), lastCtx) : null;
      if (content && D && typeof D.explain === 'function') D.explain(content);
    }
  }

  // ── Explanations (written per language, not translated) ────────────────────────────────────
  var HKO = {
    en: { name: 'Hong Kong Observatory — the Chinese calendar', url: 'https://www.hko.gov.hk/en/gts/time/calendarinfo.htm' },
    zh: { name: '香港天文台 · 历法资料', url: 'https://www.hko.gov.hk/tc/gts/time/calendarinfo.htm' }
  };
  function termIntervals(A, year) {                           // shortest and longest gap between terms this year, in days
    var s = spanOf(A, year), lo = 99, hi = 0;
    for (var i = 0; i < 25; i++) { var d = (s.ms[i + 1] - s.ms[i]) / DAY; if (d < lo) lo = d; if (d > hi) hi = d; }
    return { lo: lo, hi: hi };
  }
  // Months of this lunar year that hold no 中气 without being the leap month, or two of them (the hard cases).
  function oddMonths(yr) {
    var none = [], two = [];
    yr.months.forEach(function (m) { if (!m.leap && !m.zq.length) none.push(m); if (m.zq.length > 1) two.push(m); });
    return { none: none, two: two };
  }

  function explain(key, ctx) {
    var f = facts(ctx);
    if (!f) return null;
    var A = f.A, zh = getLang(ctx) === 'zh', L = zh ? 'zh' : 'en', yr = f.yr, ld = f.ld, T = A.data.terms;
    var src = HKO[L];
    var D = function (n, y) { return fmtDay(n, L, y !== false); };
    var m12 = 12 * SYNODIC, y19 = 19 * SOLAR, m235 = 235 * SYNODIC;
    var metonHours = Math.abs(m235 - y19) * 24;
    if (!yr && /^(m\d+|cny|drift|leap|moon|year)$/.test(key)) key = 'nodata';
    if (key === 'date' && !ld) key = 't' + f.ct.term.index;

    var yearName = yr && yr.name ? yr.name.yearZh + '年' : '';
    var leapOdd = yr ? oddMonths(yr) : null;
    var nx = yr && !yr.leap ? nextLeap(A, yr) : null;
    var overText = yr ? (zh
      ? (f.short ? '十二个月走完还差 ' + f.driftDays + ' 天，内圈末尾那段虚线就是这几天' : '十三个月比太阳年多出 ' + f.driftDays + ' 天，内圈末尾越过了起点，收进自己的开头里面')
      : (f.short ? 'this year the twelve months end ' + f.driftDays + ' days before the Sun comes round — the dotted stretch' : 'this year thirteen months overrun the circle by ' + f.driftDays + ' days and tuck inside their own beginning')) : '';

    if (key === 'ring') {
      if (zh) return {
        eyebrow: '怎么看这个盘', titleZh: '阴阳合历',
        lead: '农历不是纯阴历：月份跟月亮走，年和节气跟太阳走。这个盘把一个农历年放在太阳的一周里对照着看。',
        body: [
          '外圈是太阳年，固定不动：冬至在下，夏至在上，顺时针走，是旧式年图「子在下、午在上」的摆法。二十四道刻线是二十四节气，每 15° 黄经一道；向内伸到月份上的十二道长线是中气，短的是节气。',
          yr ? '内圈是这个农历年的各月，从朔日到下一个朔日，按真实日期落在太阳年上。它从朱红的一点（春节）起，略向内收成一圈螺线，所以合不上：' + overText + '。' : '此日不在本机农历表的范围内，所以只画了外圈。',
          '直线是今天。沿着圆环拖动可以拨动时间，转一整圈是一年，看月份怎样相对太阳滑动；松手回到现在。键盘：← → 一天，Page Up / Down 一个农历月，加 Shift 一年，Esc 返回。'
        ],
        facts: yr ? [
          { label: '农历年', value: yearName + ' · ' + D(yr.start) + '至 ' + D(yr.end - 1) },
          { label: '月数', value: yr.months.length + ' 个月' },
          { label: '全年', value: yr.days + ' 日' },
          { label: '回归年', value: SOLAR + ' 日' }
        ] : [{ label: '回归年', value: SOLAR + ' 日' }],
        source: src
      };
      return {
        eyebrow: 'How to read this', titleZh: '阴阳合历', titleEn: 'Two calendars on one dial',
        lead: 'The Chinese calendar keeps two clocks at once: the Sun for the seasons and the Moon for the months. This dial lays one lunar year against one trip of the Sun.',
        body: [
          'The outer circle is the Sun’s year, fixed like a clock face: winter solstice (冬至) at the bottom, summer solstice at the top, running clockwise, as on old Chinese year diagrams. Its 24 ticks are the solar terms, one for every 15° of the Sun’s path. The twelve long ones that reach inward are the 中气, the “principal” terms.',
          yr ? 'The inner arcs are this lunar year’s months, each from one new moon to the next, placed where they really fall. They start at the red dot — 春节, Lunar New Year — and coil very slightly inward so you can see that they do not close: ' + overText + '.' : 'This date lies outside the lunar tables on this device, so only the Sun’s circle is drawn.',
          'The straight line is today. Drag around the ring to turn time — one full turn is a year — and watch the months slide against the Sun. Let go and it returns to now. Keys: ← → one day, Page Up / Down one lunar month (with Shift, a year), Esc returns.'
        ],
        facts: yr ? [
          { label: 'Lunar year', value: D(yr.start) + ' – ' + D(yr.end - 1), valueZh: yearName },
          { label: 'Months', value: String(yr.months.length) },
          { label: 'Length', value: yr.days + ' days' },
          { label: 'The Sun’s year', value: SOLAR + ' days' }
        ] : [{ label: 'The Sun’s year', value: SOLAR + ' days' }],
        source: src
      };
    }

    if (/^m\d+$/.test(key)) {
      var mo = yr.months[+key.slice(1)];
      if (!mo) return null;
      var z = mo.zq[0], shuo = null;
      try { shuo = A.nextMoonPhase(new Date(bjMidnight(mo.start)), 0); if (shuo.getTime() >= bjMidnight(mo.start + 1)) shuo = null; } catch (e) { shuo = null; }
      var here = yr.months[f.mi] === mo;
      if (zh) {
        var pz = mo.zq.length > 1
          ? '这段弧上有两道长线：' + mo.zq.map(function (x) { return x.zh + '（' + D(x.day, false) + '）'; }).join('、') + '。一个月里含两个中气很少见，只在冬天太阳走得快、中气挨得近时出现。'
          : z ? '这段弧上有一道长线：' + z.zh + '，在 ' + D(z.day, false) + '。平常每个月都含一个中气，月序也由它定：含冬至的月必是十一月，含雨水的是正月。'
          : mo.leap ? '没有长线落在这段弧上：这个月里没有中气，所以它是闰月。闰月不另起名，跟前一个月同号，' + mo.zh.slice(1) + '之后就是' + mo.zh + '，这一年便有十三个月。'
          : '这段弧上也没有长线，它却不是闰月。置闰先看冬至到下一个冬至之间有几个朔日：有十三个才需要闰，而且只闰其中第一个无中气的月。这是历表上有名的难例，本盘一律以历表为准。';
        return {
          eyebrow: here ? '本月' : '农历月', titleZh: mo.zh,
          lead: '农历的月从朔日（看不见月亮的那天）起，到下一个朔日的前一天止。朔望月平均 ' + SYNODIC.toFixed(2) + ' 日，所以月有大小：大月 30 日，小月 29 日。这个月从 ' + D(mo.start) + '起，共 ' + mo.n + ' 日，是' + (mo.n === 30 ? '大月' : '小月') + '。',
          body: [pz],
          facts: [
            { label: '初一', value: D(mo.start) },
            { label: '末日', value: D(mo.start + mo.n - 1) },
            { label: '中气', value: mo.zq.length ? mo.zq.map(function (x) { return x.zh + ' ' + D(x.day, false); }).join('，') : '无' }
          ].concat(shuo ? [{ label: '合朔（本地时间）', value: fmtInstant(shuo, 'zh') }] : []),
          source: src
        };
      }
      var pe = mo.zq.length > 1
        ? 'Two long ticks reach this arc: ' + mo.zq.map(function (x) { return x.zh + ' (' + x.en + ', ' + D(x.day, false) + ')'; }).join(' and ') + '. That is rare, and only happens in winter, when the Sun moves fastest and the principal terms crowd together.'
        : z ? 'One long tick reaches this arc: ' + z.zh + ' (' + z.en + ') on ' + D(z.day, false) + '. Every ordinary month holds one such 中气, and it decides the month’s number — the month with the winter solstice is always the 11th.'
        : mo.leap ? 'No long tick reaches this arc: no 中气 falls inside it. That is exactly what makes it the leap month (闰月). It takes the number of the month before it, with 闰 in front, and the year gets thirteen months.'
        : 'No long tick reaches this arc either, yet it is not the leap month. The rule first counts the new moons from one winter solstice to the next; only when there are thirteen is a month made leap, and then only the first one without a 中气. This is a known hard case, and the dial follows the published tables.';
      return {
        eyebrow: here ? 'This month' : 'Lunar month', titleZh: mo.zh, titleEn: mo.en + ' · ' + mo.n + ' days',
        lead: 'A Chinese month runs from the day of one new moon (朔) to the day before the next. The Moon’s cycle averages ' + SYNODIC.toFixed(2) + ' days, so a month has 29 or 30. This one began on ' + D(mo.start) + ' and has ' + mo.n + '.',
        body: [pe],
        facts: [
          { label: 'First day', value: D(mo.start), valueZh: '初一' },
          { label: 'Last day', value: D(mo.start + mo.n - 1) },
          { label: 'Principal term', value: mo.zq.length ? mo.zq.map(function (x) { return x.en + ', ' + D(x.day, false); }).join('; ') : 'none', valueZh: mo.zq.length ? mo.zq.map(function (x) { return x.zh; }).join(' ') : '' }
        ].concat(shuo ? [{ label: 'New moon (your time)', value: fmtInstant(shuo, 'en'), valueZh: '朔' }] : []),
        source: src
      };
    }

    if (/^t-?\d+$/.test(key)) {
      var ti = +key.slice(1);
      if (!(ti >= 0 && ti < 24)) ti = f.ct.term.index;
      // The occurrence nearest to the day on show.
      var y0 = ctx.now.getFullYear(), best = null;
      [y0 - 1, y0, y0 + 1].forEach(function (Y) {
        var t = spanOf(A, Y).terms[ti];
        if (!best || Math.abs(t.instant - ctx.now) < Math.abs(best.instant - ctx.now)) best = t;
      });
      var isZq = ti % 2 === 1, nextT = T[(ti + 1) % 24], iv = termIntervals(A, best.instant.getFullYear());
      var lon = (285 + 15 * ti) % 360, cur = ti === f.ct.term.index;
      var holder = null;
      if (yr && isZq) yr.months.forEach(function (m) { m.zq.forEach(function (x) { if (x.index === ti && !holder) holder = m; }); });
      if (zh) return {
        eyebrow: cur ? '当前节气' : (isZq ? '中气' : '节气'), titleZh: T[ti].zh, titleEn: best.pinyin,
        lead: '二十四节气按太阳在黄道上的位置来分，每 15° 一个，' + T[ti].zh + '是太阳到达黄经 ' + lon + '° 的那一刻，这一次在 ' + fmtInstant(best.instant, 'zh') + '（本地时间）。',
        body: [
          isZq
            ? T[ti].zh + '是十二中气之一，盘上画成伸向内圈的长线。中气是定月的依据：《汉书·律历志》说「朔不得中，是谓闰月」，一个月里没有中气，才是闰月。' + (holder ? '这一次它落在' + holder.zh + '里。' : '')
            : T[ti].zh + '是十二节气（狭义的「节」）之一，盘上是短线，排在两个中气之间。节是干支历月份的起点，比如立春起寅月；置闰只看中气，不看节。',
          '盘上节气按 15° 等分，日数却不均匀：这一年相邻两个节气最短隔 ' + iv.lo.toFixed(1) + ' 日，最长隔 ' + iv.hi.toFixed(1) + ' 日。冬天地球离太阳近、走得快，节气就挤；夏天则疏。清代《时宪历》起改用这种按实际位置划分的「定气」，沿用至今。'
        ],
        facts: [
          { label: '交节时刻', value: fmtInstant(best.instant, 'zh') },
          { label: '太阳黄经', value: lon + '°' },
          { label: '类别', value: isZq ? '中气' : '节气（节）' },
          { label: '下一个', value: nextT.zh }
        ]
      };
      return {
        eyebrow: cur ? 'The current solar term' : 'Solar term', titleZh: T[ti].zh, titleEn: best.pinyin + ' — ' + T[ti].en,
        lead: 'The 24 solar terms (节气) divide the Sun’s yearly path into steps of 15°, about 15 days each. They belong to the Sun alone, so each falls on nearly the same date every year. ' + T[ti].zh + ' is the moment the Sun reaches ' + lon + '°: this time, ' + fmtInstant(best.instant, 'en') + ' your time.',
        body: [
          isZq
            ? T[ti].zh + ' is one of the twelve 中气 (zhōngqì, “principal terms”) — the long ticks. They anchor the months: an ordinary lunar month contains exactly one, and a month that contains none becomes a leap month.' + (holder ? ' This one falls in ' + holder.zh + ' (the ' + holder.en + ').' : '')
            : T[ti].zh + ' is one of the twelve 节 (jié, “sectional terms”) — the short ticks, which fall between the long ones. They open the solar months of the old farming calendar; they play no part in deciding leap months.',
          'On the dial the terms sit at even 15° steps. In days they are not quite even: this year the gaps run from ' + iv.lo.toFixed(1) + ' to ' + iv.hi.toFixed(1) + ' days, because the Earth moves fastest in January and slowest in July.'
        ],
        facts: [
          { label: 'Begins', value: fmtInstant(best.instant, 'en') },
          { label: 'Sun’s longitude', value: lon + '°' },
          { label: 'Kind', value: isZq ? 'Principal term' : 'Sectional term', valueZh: isZq ? '中气' : '节' },
          { label: 'Next term', value: nextT.en, valueZh: nextT.zh }
        ]
      };
    }

    if (key === 'cny') {
      var cov = covered(A), lo = null, hi = null;
      if (cov) cov.cny.forEach(function (n) {
        var dt = dateOfDayNum(n), doy = dt.getMonth() * 31 + dt.getDate();
        if (!lo || doy < lo.doy) lo = { doy: doy, n: n };
        if (!hi || doy > hi.doy) hi = { doy: doy, n: n };
      });
      var shift = Math.round(Math.abs(yr.drift)), y1 = dateOfDayNum(cov ? cov.first : yr.start).getFullYear(), y2 = dateOfDayNum(cov ? cov.last : yr.end).getFullYear();
      if (zh) return {
        eyebrow: '朱红的一点', titleZh: '春节', titleEn: '正月初一',
        lead: '朱点是正月初一：这一年在 ' + D(yr.start) + '，下一年在 ' + D(yr.end) + '，' + (f.short ? '早了 ' : '晚了 ') + shift + ' 天。',
        body: [
          '春节在公历里不固定，是因为月份跟月亮、盘面跟太阳。十二个朔望月约 354 日，比回归年短约 11 日，所以春节一年比一年早；等到加进一个闰月，又一下子晚十九天上下。',
          '按现行规则，冬至必在十一月，春节通常是冬至后的第二个朔日（中间遇到闰十一月、闰十二月则是第三个），所以它大致落在 1 月 21 日到 2 月 20 日之间。拖动圆环走过几年，可以看见朱点一步步退回去，再跳向前。'
        ],
        facts: [
          { label: yearName + '春节', value: D(yr.start) },
          { label: '下一个春节', value: D(yr.end) },
          { label: '相差', value: (f.short ? '提早 ' : '推迟 ') + shift + ' 日' }
        ].concat(lo && hi ? [{ label: y1 + '–' + y2 + ' 年间', value: '最早 ' + D(lo.n) + '，最晚 ' + D(hi.n) }] : []),
        source: src
      };
      return {
        eyebrow: 'The red dot', titleZh: '春节', titleEn: 'Chūnjié — Spring Festival, Lunar New Year',
        lead: 'The red dot is the first day of the first month: ' + D(yr.start) + ' for this lunar year, and ' + D(yr.end) + ' for the next — ' + shift + ' days ' + (f.short ? 'earlier' : 'later') + '.',
        body: [
          'It moves because the months follow the Moon while the dial follows the Sun. Twelve lunar months are about 354 days, so each New Year comes about 11 days earlier than the last — until a leap month is added and it jumps about 19 days later.',
          'Under the current rules it is normally the second new moon after the winter solstice (the third when a leap month falls in between), which keeps it between about 21 January and 20 February. Drag the ring through a few years and watch the dot walk back and jump forward.'
        ],
        facts: [
          { label: 'This lunar year', value: D(yr.start), valueZh: yearName },
          { label: 'The next', value: D(yr.end) },
          { label: 'Shift', value: shift + ' days ' + (f.short ? 'earlier' : 'later') }
        ].concat(lo && hi ? [{ label: 'In ' + y1 + '–' + y2, value: 'earliest ' + D(lo.n) + ', latest ' + D(hi.n) }] : []),
        source: src
      };
    }

    if (key === 'drift') {
      var nM = yr.months.length;
      if (zh) return {
        eyebrow: f.short ? '差的那几天' : '多出的那几天', titleZh: (f.short ? '短 ' : '长 ') + f.driftDays + ' 日',
        lead: '这个农历年有 ' + nM + ' 个月、' + yr.days + ' 日；太阳回到原位要 ' + SOLAR + ' 日。' + (f.short ? '所以农历年早 ' + f.driftDays + ' 天走完，就是盘上那段虚线。' : '所以它比太阳年多 ' + f.driftDays + ' 天，在盘上越过了自己的起点。'),
        body: [
          '《尚书·尧典》里已经说「期三百有六旬有六日，以闰月定四时成岁」。一个朔望月平均 ' + SYNODIC.toFixed(2) + ' 日，十二个月是 ' + m12.toFixed(2) + ' 日，每年比回归年少约 ' + (SOLAR - m12).toFixed(1) + ' 日；不管它的话，三年就差出一个月，正月会慢慢挪到夏天。办法是差额攒够一个月就加一个闰月。',
          '古人的经验数是「十九年七闰」，十九年为一章：19 个回归年是 ' + num(y19, 2) + ' 日，235 个朔望月是 ' + num(m235, 2) + ' 日，只差约 ' + metonHours.toFixed(0) + ' 小时。希腊人叫它默冬章。它是很好的近似，不是定律；南北朝以后的历法已不再死守章法，今天的闰月是逐月推算朔和中气得出的。'
        ],
        facts: [
          { label: '这个农历年', value: yr.days + ' 日（' + nM + ' 个月）' },
          { label: '回归年', value: SOLAR + ' 日' },
          { label: '十二个朔望月', value: m12.toFixed(2) + ' 日' },
          { label: '19 年 / 235 月', value: num(y19, 2) + ' / ' + num(m235, 2) + ' 日' }
        ]
      };
      return {
        eyebrow: f.short ? 'The gap' : 'The overrun', titleEn: f.driftDays + ' days ' + (f.short ? 'short' : 'past') + ' of the Sun',
        lead: 'This lunar year has ' + nM + ' months and ' + yr.days + ' days. The Sun takes ' + SOLAR + ' days to come round, ' + (f.short ? 'so the Moon’s year ends ' + f.driftDays + ' days early — the dotted stretch on the dial.' : 'so the Moon’s year runs ' + f.driftDays + ' days past it — on the dial it overlaps its own start.'),
        body: [
          'A lunar month averages ' + SYNODIC.toFixed(2) + ' days, so twelve make ' + m12.toFixed(2) + ' — about ' + (SOLAR - m12).toFixed(1) + ' days fewer than the Sun’s year. Left alone, the months would drift through the seasons by a month every three years. The Chinese calendar instead adds a thirteenth month whenever the shortfall has grown to a whole month.',
          'The old rule of thumb is 十九年七闰, seven leap months in nineteen years: 19 solar years are ' + num(y19, 2) + ' days and 235 lunar months are ' + num(m235, 2) + ', only about ' + metonHours.toFixed(0) + ' hours apart. Greek astronomy knows it as the Metonic cycle. It is a close approximation, not a law — today each leap month is found by calculating the actual new moons and solar terms.'
        ],
        facts: [
          { label: 'This lunar year', value: yr.days + ' days (' + nM + ' months)' },
          { label: 'The Sun’s year', value: SOLAR + ' days' },
          { label: 'Twelve lunar months', value: m12.toFixed(2) + ' days' },
          { label: '19 years / 235 months', value: num(y19, 2) + ' / ' + num(m235, 2) + ' days' }
        ]
      };
    }

    if (key === 'leap') {
      var lm = yr.leap, hard = leapOdd.none.length || leapOdd.two.length;
      var hardYear = dateOfDayNum(yr.start).getFullYear() === 2033;       // the one historical remark below is about that year only
      var listNone = leapOdd.none.map(function (m) { return m.zh; }).join(zh ? '、' : ', ');
      // The leap months the tables hold from here on.
      var upcoming = [], y = yr;
      for (var gi = 0; gi < 9 && y; gi++) { if (y.leap) upcoming.push(dateOfDayNum(y.leap.start).getFullYear() + (zh ? ' 年' : ' ') + y.leap.zh); y = lunarYear(A, y.end); }
      lastYear = yr;
      if (zh) return {
        eyebrow: '闰月', titleZh: lm ? lm.zh : '无中气置闰',
        lead: lm
          ? '这一年有闰月：' + lm.zh + '，就是盘上泥金色的那段弧，从 ' + D(lm.start) + '到 ' + D(lm.start + lm.n - 1) + '，没有一道长线落在它上面。'
          : '这一年没有闰月：十二段弧各有一道长线。' + (nx ? '下一个闰月是 ' + dateOfDayNum(nx.month.start).getFullYear() + ' 年的' + nx.month.zh + '。' : ''),
        body: [
          '置闰的规矩叫「无中气置闰」，从汉武帝太初历（公元前 104 年）用起。《左传·文公元年》讲先王正时「履端于始，举正于中，归余于终」，早先闰月放在年终；太初历以后改为哪个月没有中气就闰哪个月。十二中气之间相隔 30° 黄经，平均约 30.4 日，朔望月只有约 29.5 日，所以隔一阵就有一个月正好夹在两个中气之间。',
          '说得更准一点（现行国家标准《农历的编算和颁行》）：冬至所在的月定为十一月；从这个十一月到下一个十一月之前，若有十三个月，其中第一个不含中气的月为闰月，沿用前一个月的月序。',
          hard ? '这一年正好是难例：' + (listNone ? listNone + '里没有中气，却不是闰月。因为只有两个冬至之间排了十三个月时才置闰，而且只闰其中头一个无中气的月' + (lm ? '，就是' + lm.zh : '') + '。' : '有的月里挤进了两个中气，无中气的月就不止一个，只有头一个算闰。') + (hardYear ? '旧时有的万年历曾把 2033 年误排成闰七月。' : '') + '本盘以香港天文台历表为准，不自行推算。' : ''
        ].filter(Boolean),
        facts: [
          { label: '这一年', value: lm ? lm.zh + '，共 13 个月' : '无闰，共 12 个月' }
        ].concat(upcoming.length ? [{ label: '历表中的闰月', value: upcoming.join('，') }] : []),
        source: src
      };
      return {
        eyebrow: 'Leap month', titleZh: lm ? lm.zh : '闰月', titleEn: lm ? 'the ' + lm.en : 'rùnyuè — the leap month',
        lead: lm
          ? 'This lunar year has a leap month, ' + lm.zh + ' — the gold arc. It runs from ' + D(lm.start) + ' to ' + D(lm.start + lm.n - 1) + ', and no long tick reaches it.'
          : 'This lunar year has no leap month: each of the twelve arcs is met by one long tick.' + (nx ? ' The next leap month is ' + nx.month.zh + ', in ' + dateOfDayNum(nx.month.start).getFullYear() + '.' : ''),
        body: [
          'The rule is 无中气置闰: the month with no 中气 is the leap month. The twelve 中气 (the long ticks) are 30° of the Sun’s path apart, about 30.4 days on average; a lunar month is only about 29.5. So now and then a whole month slips in between two of them.',
          'More exactly: the month holding the winter solstice is always the 11th. If thirteen new moons fall from one such month to the next, the first month in that stretch with no 中气 repeats the number of the month before it, with 闰 in front.',
          hard ? 'This year is a hard case. ' + (listNone ? listNone + ' holds no 中气 and is still an ordinary month: a leap month is added only when thirteen months fall between two winter-solstice months, and then only the first empty one counts' + (lm ? ' — here ' + lm.zh : '') + '. ' : 'Two 中气 crowd into one month here, so more than one month is left empty; only the first counts. ') + (hardYear ? 'Some older printed almanacs got 2033 wrong. ' : '') + 'This dial follows the Hong Kong Observatory tables rather than its own arithmetic.' : ''
        ].filter(Boolean),
        facts: [
          { label: 'This year', value: lm ? '13 months' : '12 months, no leap', valueZh: lm ? lm.zh : '' }
        ].concat(upcoming.length ? [{ label: 'Leap months in the tables', value: upcoming.join(' · ') }] : []),
        source: src
      };
    }

    if (key === 'today') {
      var tn = f.ct.term;
      if (zh) return {
        eyebrow: '这条线', titleZh: ld ? ld.label : tn.zh,
        lead: '直线是今天。它压在外圈的位置是太阳的日子，压在内圈的位置是月亮的日子。',
        body: [
          '按太阳：冬至起第 ' + f.suiDay + ' 日，节气在' + tn.zh + '，距下一个冬至 ' + f.toDz + ' 日。' + (yr && ld ? '按月亮：' + ld.label + '，是这个农历年的第 ' + f.yearDay + ' 日，全年 ' + yr.days + ' 日。' : ''),
          '线头上的小圆环是把手：拖着它，或拖圆环上任何一处，都可以拨动时间；松手回到现在。'
        ],
        facts: [
          { label: '节气', value: tn.zh },
          { label: '太阳年', value: '第 ' + f.suiDay + ' / ' + f.suiLen + ' 日' }
        ].concat(yr ? [{ label: '农历年', value: '第 ' + f.yearDay + ' / ' + yr.days + ' 日' }] : [])
      };
      return {
        eyebrow: 'The line', titleZh: ld ? ld.label : tn.zh, titleEn: 'Today, on both calendars',
        lead: 'The line marks today. Where it meets the outer circle is the Sun’s date; where it crosses the inner arcs is the Moon’s.',
        body: [
          'By the Sun it is day ' + f.suiDay + ' of ' + f.suiLen + ' since the winter solstice, in the solar term ' + tn.zh + ' (' + tn.en + ').' + (yr && ld ? ' By the Moon it is ' + ld.label + ', day ' + ld.day + ' of the ' + ld.monthEn + ' and day ' + f.yearDay + ' of this ' + yr.days + '-day lunar year.' : ''),
          'The small ring at its tip is a handle: drag it, or anywhere along the dial, to turn time. Let go and it returns to now.'
        ],
        facts: [
          { label: 'Solar term', value: tn.en, valueZh: tn.zh },
          { label: 'Sun’s year', value: 'day ' + f.suiDay + ' of ' + f.suiLen }
        ].concat(yr ? [{ label: 'Moon’s year', value: 'day ' + f.yearDay + ' of ' + yr.days }] : [])
      };
    }

    if (key === 'date') {
      var mo2 = yr ? yr.months[f.mi] : null;
      if (zh) return {
        eyebrow: '农历日期', titleZh: ld.label,
        lead: '农历的日子跟着月相：初一是朔，看不见月亮；十五、十六前后月圆；月末只剩黎明前的一弯残月。',
        body: [
          '月名里正月是岁首，十一月俗称冬月，十二月称腊月，其余按数字叫。闰月跟前一个月同号，前面加「闰」字。' + (ld.daysInMonth ? '这个月共 ' + ld.daysInMonth + ' 日。' : ''),
          '在盘上，今天的直线穿过内圈加粗的那段弧，就是这个月。'
        ],
        facts: [
          { label: '农历', value: (yearName ? yearName : '') + ld.label }
        ].concat(mo2 ? [{ label: '本月', value: D(mo2.start) + '至 ' + D(mo2.start + mo2.n - 1) }, { label: '农历年第几日', value: f.yearDay + ' / ' + yr.days }] : []),
        source: src
      };
      return {
        eyebrow: 'Lunar date', titleZh: ld.label, titleEn: 'Day ' + ld.day + ' of the ' + ld.monthEn,
        lead: 'The date by the Moon. 初一, the 1st, is the day of the new moon; the middle of the month is full; the last days are a thin crescent before dawn.',
        body: [
          'Month names: the first is 正月, the eleventh is 冬月 (“winter month”), the twelfth 腊月; the others are simply numbered. A leap month repeats the number before it with 闰 in front.' + (ld.daysInMonth ? ' This month has ' + ld.daysInMonth + ' days.' : ''),
          'On the dial, the line for today crosses the heavier arc of the inner ring: that is this month.'
        ],
        facts: [
          { label: 'Lunar date', value: 'Day ' + ld.day + ' of the ' + ld.monthEn, valueZh: ld.label }
        ].concat(mo2 ? [{ label: 'This month', value: D(mo2.start) + ' – ' + D(mo2.start + mo2.n - 1) }, { label: 'Day of the lunar year', value: f.yearDay + ' of ' + yr.days }] : []),
        source: src
      };
    }

    if (key === 'sun') {
      var tn2 = f.ct.term;
      if (zh) return {
        eyebrow: '太阳的一年', titleZh: '岁', titleEn: 'suì',
        lead: '从冬至到下一个冬至，古人叫「岁」。郑玄注《周礼》说：「中数曰岁，朔数曰年。」按中气数出来的是岁，按朔日数出来的是年。岁长 365 或 366 日，平均 ' + SOLAR + ' 日，寒暑、农时、二十四节气都跟它走。',
        body: [
          '今天是冬至后的第 ' + f.suiDay + ' 日，节气在' + tn2.zh + '；' + (f.suiDay === 1 ? '今天就是冬至。' : '下一个冬至在 ' + D(f.dz.next) + '，还有 ' + f.toDz + ' 日。'),
          '盘上的外圈就是这一岁，今天的直线每年绕它一周。'
        ],
        facts: [
          { label: '上一个冬至', value: D(f.dz.prev) },
          { label: '下一个冬至', value: D(f.dz.next) },
          { label: '这一岁', value: f.suiLen + ' 日' },
          { label: '当前节气', value: tn2.zh }
        ]
      };
      return {
        eyebrow: 'The Sun’s year', titleZh: '岁', titleEn: 'suì — solstice to solstice',
        lead: 'Counted from one winter solstice (冬至) to the next: the shortest day back to the shortest day, 365 or 366 days, ' + SOLAR + ' on average. The seasons, the farming year and the 24 solar terms all follow it.',
        body: [
          'Today is day ' + f.suiDay + ' of ' + f.suiLen + ', in the solar term ' + tn2.zh + ' (' + tn2.en + '). ' + (f.suiDay === 1 ? 'Today is the winter solstice.' : 'The next winter solstice is on ' + D(f.dz.next) + ', in ' + plural(f.toDz, 'day', 'days') + '.'),
          'On the dial this is the outer circle; the line for today travels once around it each year.'
        ],
        facts: [
          { label: 'Last winter solstice', value: D(f.dz.prev) },
          { label: 'Next winter solstice', value: D(f.dz.next), valueZh: '冬至' },
          { label: 'This year’s length', value: f.suiLen + ' days' },
          { label: 'Current term', value: tn2.en, valueZh: tn2.zh }
        ]
      };
    }

    if (key === 'moon') {
      if (zh) return {
        eyebrow: '月亮的一年', titleZh: '年', titleEn: 'nián',
        lead: '从正月初一到下一个正月初一。平年十二个月，353 到 355 日；闰年十三个月，383 到 385 日。',
        body: [
          '一个月从朔到朔，叫朔望月，平均 ' + SYNODIC.toFixed(2) + ' 日，所以月分大小，三十日或二十九日，哪个月大哪个月小要逐月推算，并无定式。',
          '今天是这一年的第 ' + f.yearDay + ' 日，全年 ' + yr.days + ' 日；' + (f.yearDay === 1 ? '今天就是春节。' : '下一个春节在 ' + D(yr.end) + '，还有 ' + f.toCny + ' 日。'),
          '盘上的内圈就是这一年：每段弧一个月，朱点是春节。'
        ],
        facts: [
          { label: '春节', value: D(yr.start) },
          { label: '下一个春节', value: D(yr.end) },
          { label: '月数', value: yr.months.length + ' 个月' + (yr.leap ? '（' + yr.leap.zh + '）' : '') },
          { label: '全年', value: yr.days + ' 日' }
        ]
      };
      return {
        eyebrow: 'The Moon’s year', titleZh: '年', titleEn: 'nián — New Year to New Year',
        lead: 'Counted in months of the Moon, from one 春节 (Spring Festival) to the next: twelve months and 353–355 days in an ordinary year, thirteen months and 383–385 days in a leap year.',
        body: [
          'A month runs from new moon to new moon. That cycle, the 朔望月 (shuòwàng yuè, synodic month), averages ' + SYNODIC.toFixed(2) + ' days, so months have 29 or 30 days, in no fixed pattern.',
          'Today is day ' + f.yearDay + ' of ' + yr.days + '. ' + (f.yearDay === 1 ? 'Today is 春节.' : '春节 comes on ' + D(yr.end) + ', in ' + plural(f.toCny, 'day', 'days') + '.'),
          'On the dial this is the inner ring: one arc per month, starting at the red dot.'
        ],
        facts: [
          { label: 'Began', value: D(yr.start), valueZh: '春节' },
          { label: 'Next 春节', value: D(yr.end) },
          { label: 'Months', value: String(yr.months.length), valueZh: yr.leap ? yr.leap.zh : '' },
          { label: 'Length', value: yr.days + ' days' }
        ]
      };
    }

    if (key === 'year') {
      if (!yr.name) return null;
      if (zh) return {
        eyebrow: '这个农历年', titleZh: yearName,
        lead: '盘上内圈画的是' + yearName + '：' + D(yr.start) + '至 ' + D(yr.end - 1) + '，' + yr.months.length + ' 个月，' + yr.days + ' 日。',
        body: [
          '年名用干支，六十年一轮，地支各配一个生肖，' + yr.name.yearZh.charAt(1) + '属' + yr.name.zodiacZh + '。这里按民间通行的算法，在正月初一换年；干支历、四柱则以立春为界，两者在立春和春节之间会差几天。'
        ],
        facts: [
          { label: '干支', value: yr.name.yearZh },
          { label: '生肖', value: yr.name.zodiacZh },
          { label: '月数', value: yr.months.length + ' 个月' },
          { label: '日数', value: yr.days + ' 日' }
        ]
      };
      return {
        eyebrow: 'This lunar year', titleZh: yearName, titleEn: 'Year of the ' + yr.name.zodiacEn,
        lead: 'The inner ring is the lunar year ' + yr.name.yearZh + ': ' + D(yr.start) + ' to ' + D(yr.end - 1) + ', ' + yr.months.length + ' months, ' + yr.days + ' days.',
        body: [
          'Years are named by a sixty-year cycle of paired characters (干支, stems and branches), and each branch has an animal. Here the name changes on 春节, the everyday convention; almanacs that reckon by solar terms change it at 立春 (Start of Spring), a few days away.'
        ],
        facts: [
          { label: 'Name', value: 'Year of the ' + yr.name.zodiacEn, valueZh: yr.name.yearZh },
          { label: 'Months', value: String(yr.months.length) },
          { label: 'Days', value: String(yr.days) }
        ]
      };
    }

    if (key === 'nodata') {
      var c2 = covered(A);
      if (zh) return {
        eyebrow: '没有数据', titleZh: '农历表到此为止',
        lead: '农历月份要逐月推算朔和中气，本机用的是香港天文台公布的历表，不在表内的日子不作猜测。',
        body: [c2 ? '历表覆盖的完整农历年从 ' + D(c2.first) + '到 ' + D(c2.last - 1) + '。这之外，盘上只画太阳的一圈：节气是按天文算法现算的，哪一年都有。' : '本机没有可用的农历表。'],
        facts: [],
        source: src
      };
      return {
        eyebrow: 'No data', titleEn: 'The lunar tables end here',
        lead: 'Lunar months have to be worked out new moon by new moon. This display reads them from tables published by the Hong Kong Observatory and does not guess beyond them.',
        body: [c2 ? 'The tables hold complete lunar years from ' + D(c2.first) + ' to ' + D(c2.last - 1) + '. Outside that, the dial shows only the Sun’s circle: the solar terms are computed astronomically and exist for any year.' : 'No lunar table is available on this device.'],
        facts: [],
        source: src
      };
    }
    return null;
  }

  window.CCDesk.registerFace({
    id: 'lunisolar',
    order: 35,
    title: { zh: '阴阳合历', en: 'Sun Year, Moon Year' },
    mount: function (r) {
      root = r; el = {}; last = {}; lastCtx = null; shownYear = null; drag = null; handMs = null;
      build(r);
      el.dial.addEventListener('pointerdown', onDown);
      el.dial.addEventListener('pointermove', onMove);
      el.dial.addEventListener('pointerup', onUp);
      el.dial.addEventListener('pointercancel', onUp);
      el.dial.addEventListener('click', onClickCapture, true);
      el.dial.addEventListener('keydown', onKey);
    },
    update: update,
    explain: explain,
    deactivate: function () { clearInterval(keep); keep = 0; drag = null; handMs = null; },   // the shell has already put time back
    unmount: function () {
      clearInterval(keep); keep = 0; drag = null; handMs = null;
      if (root) root.textContent = '';
      root = null; el = {}; last = {}; lastCtx = null; shownYear = null;
    }
  });

  // QA hook: the pure parts, for node checks (no DOM involved).
  window.__lunisolar = { lunarYear: lunarYear, absAngle: absAngle, timeOfAbs: timeOfAbs, oddMonths: oddMonths, covered: covered, explain: explain, facts: facts };
})();
