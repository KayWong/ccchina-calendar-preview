/* CCChina Desk — face `day` 今日. One leaf of a tear-off calendar, reduced to its essence:
   the day-of-month numeral, a colophon hung on its shoulder (干支 year · zodiac, lunar date, the day's
   干支, and — when there is one — the festival or 朔/望), the shared cinnabar seal carrying the solar term,
   and a season line (term · pentad) over a hairline ruler of the term's days.

   Year name: the displayed 干支 year follows the popular convention — it changes at Lunar New Year
   (正月初一), via `ganzhi().yearByLunarNewYear`. Where the lunar table has no entry that field is null and
   we fall back to the almanac's 立春-based year, which differs only between 立春 and the New Year.

   Note column, one entry at most, in this order: festival (`almanac.festival`), else the first day of a
   solar term, else 朔 / 望 — taken from `almanac.moon(noon).isShuoDay / isWangDay`, the civil day that holds
   the instant, never from lunar day 1 / 15, so this face and the moon face always agree.

   Round 3: every mark explains itself (`data-explain` + `explain(key, ctx)`), and the term ruler is a real
   scrubber (`data-scrub`, role="slider"): one tick = one day, drag or ← → to look ahead, release to return.
   The leaf's elements are built once and filled in place, so the ruler keeps pointer capture and focus while
   the day under it changes. While scrubbing the leaf flips with a quick fade — never the midnight tear-off.

   Round 4: two complete languages. `ctx.lang` ('en' | 'zh') decides; until the shell supplies it, `?lang=`
   is read as a fallback. English is the face as it was: Chinese terms with a plain English gloss. Chinese
   drops every gloss — the colophon already says it — and spends the freed line on reading the ruler
   (大雪第 3 天，距冬至还有 13 天); the colour's gloss becomes the image it was chosen for. Explanations are
   written separately for each language (explainEn / explainZh), not translated.

   The weekday / date / time line is the shell's running head; this face keeps the top band clear.
   At local midnight, while this face is the visible one, the old leaf is torn off (see day.css). */
(function () {
  'use strict';
  if (!window.CCDesk) return;
  var CCDesk = window.CCDesk;

  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December'];
  var ORDINAL_EN = { 1: 'first pentad', 2: 'second pentad', 3: 'third pentad' };
  var STEMS = '甲乙丙丁戊己庚辛壬癸', BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
  var NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lowerFirst(s) { s = String(s || ''); return s.charAt(0).toLowerCase() + s.slice(1); }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNum(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds()); }
  function attempt(fn) { try { return fn(); } catch (e) { return null; } }
  function dm(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()]; }                    // 8 December
  function dmy(d) { return dm(d) + ' ' + d.getFullYear(); }                              // 8 December 2026
  function wdm(d) { return WEEKDAYS[d.getDay()] + ' ' + dm(d); }                         // Tuesday 8 December
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  // Chinese dates: 12月9日 · 12月9日 周三 · 2026年12月9日
  var ZWD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  function zmd(d) { return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function zmdw(d) { return zmd(d) + ' ' + ZWD[d.getDay()]; }
  function zymd(d) { return d.getFullYear() + '年' + zmd(d); }
  /* The language on show. `ctx.lang` wins whenever the shell defines it; `?lang=` covers the time before. */
  var urlLang = attempt(function () { return new URLSearchParams(location.search).get('lang'); });
  function langOf(ctx) {
    var l = ctx && ctx.lang;
    if (l !== 'en' && l !== 'zh') l = urlLang;
    return l === 'zh' ? 'zh' : 'en';
  }
  /* 'Chuxi' is just 'chú xī' again: when the English name is only a romanisation, the note says more. */
  function bare(s) { return String(s || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase(); }
  function festivalGloss(f) {
    if (f.en && bare(f.en) !== bare(f.pinyin)) return f.en;
    return f.note || f.en || '';
  }
  /* Position 1…60 of a stem-branch pair in the sexagenary cycle (甲子 = 1), or 0. */
  function cyclePos(zh) {
    var s = STEMS.indexOf(String(zh || '').charAt(0)), b = BRANCHES.indexOf(String(zh || '').charAt(1));
    if (s < 0 || b < 0) return 0;
    return ((6 * s - 5 * b) % 60 + 60) % 60 + 1;
  }

  // ── what the leaf says today (shared by the render and by explain) ────────────────────
  function compute(now, A) {
    var noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    var has = function (name) { return A && typeof A[name] === 'function'; };
    var m = { now: now, noon: noon, A: A };
    m.term = has('currentTerm') && attempt(function () { return A.currentTerm(now); }) || null;
    m.pent = has('pentad') && attempt(function () { return A.pentad(now); }) || null;
    m.lunar = has('lunarDate') && attempt(function () { return A.lunarDate(now); }) || null;
    m.gz = has('ganzhi') && attempt(function () { return A.ganzhi(now); }) || null;
    m.colour = has('termColor') && attempt(function () { return A.termColor(now); }) || null;
    m.fest = has('festival') && attempt(function () { return A.festival(now); }) || null;
    m.moon = has('moon') && attempt(function () { return A.moon(noon); }) || null;
    m.year = m.gz ? (m.gz.yearByLunarNewYear || m.gz) : null;
    m.yearByNewYear = !!(m.gz && m.gz.yearByLunarNewYear);
    m.total = m.term ? Math.max(m.term.dayInTerm, m.term.dayInTerm + m.term.daysToNext - 1) : 0;
    // The note column: one entry at most.
    m.note = null;
    if (m.fest && m.fest.zh) m.note = { kind: 'festival', zh: m.fest.zh, en: festivalGloss(m.fest) };
    else if (m.term && m.term.dayInTerm === 1) m.note = { kind: 'term', zh: m.term.term.zh, en: m.term.term.en + ' begins' };
    else if (m.moon && m.moon.isShuoDay) m.note = { kind: 'shuo', zh: '朔', en: 'new moon' };
    else if (m.moon && m.moon.isWangDay) m.note = { kind: 'wang', zh: '望', en: 'full moon' };
    return m;
  }

  var root = null, stage = null, leaf = null, el = {};
  var lastKey = '', lastLang = '', lastDayNum = 0, sealMissing = false, tearing = null;
  var wasScrubbing = false, lastFlip = 0, lastCtx = null;

  var DOT = '<i class="day-dot" aria-hidden="true"></i>';
  function ctl(key, label, extra) {       // attributes of an explainable control
    return ' role="button" tabindex="0" data-explain="' + key + '" aria-label="' + esc(label) + '"' + (extra || '');
  }

  /* English phrases joined by " · ". Each separator is its own element so that fitWraps() can turn the one
     that would end a line into the line break itself — a wrapped line never ends on a dangling dot. */
  function phrases(list) {
    return '<span class="day-seg">' + list.join('</span><span class="day-sep"> · </span><span class="day-seg">') + '</span>';
  }

  var SKELETON =
    '<div class="day-main">' +
      '<div class="day-figure">' +
        '<div class="day-num" data-part="num"' + ctl('date', '', ' data-affordance="none"') + '></div>' +
        '<div class="day-colophon" data-part="colophon" lang="zh-CN"></div>' +
      '</div>' +
      '<p class="day-gloss" data-part="gloss" data-fit></p>' +
    '</div>' +
    '<footer class="day-season" data-part="season">' +
      '<p class="day-season-zh" data-part="seasonZh" lang="zh-CN"></p>' +
      '<p class="day-season-en" data-part="seasonEn" data-fit></p>' +
      '<div class="day-ruler" data-part="ruler" data-scrub data-explain="ruler" data-affordance="none" role="slider" tabindex="0" aria-orientation="horizontal"></div>' +
      '<p class="day-colour" data-part="colour"' + ctl('colour', '') + '></p>' +
    '</footer>';

  function set(node, html) { if (node.__h !== html) { node.__h = html; node.innerHTML = html; } }

  /* Fill the leaf in place. Runs once a day — or once per day passed while the ruler is dragged. */
  function render(now, A, lang) {
    var m = compute(now, A), term = m.term, pent = m.pent, lunar = m.lunar, gz = m.gz, year = m.year;
    var zh = lang === 'zh';
    var NOTE_ZH = { festival: '节日', term: '今日交节', shuo: '朔日', wang: '望日' };

    stage.setAttribute('data-lang', lang);
    el.num.textContent = now.getDate();
    el.num.setAttribute('aria-label', zh ? '今天的日期，这一页上都有什么' : 'Today’s date — what this page shows');
    el.colour.setAttribute('aria-label', zh ? '这个节气的颜色' : 'The colour of this solar term');

    // ── colophon: columns read right to left — year, date, (note) ──
    var gloss = [], colYear = '', colDate = '', colNote = '';
    if (year && year.yearZh) {
      colYear = '<span class="day-col day-col-year"' + ctl('year', year.yearZh + (zh ? '年，岁次与生肖' : '年, the year’s name and animal')) + '>' +
                esc(year.yearZh) + DOT + esc(year.zodiacZh) + '年</span>';
      if (year.zodiacEn) gloss.push('Year of the ' + esc(year.zodiacEn));
    }
    if (lunar) {
      // `label` already carries 闰 for a leap month (闰五月初九); `monthEn` reads "leap 5th month".
      colDate += '<span class="day-col-lunar"' + ctl('lunar', lunar.label + (zh ? '，农历日期' : ', the lunar date')) + '>' + esc(lunar.label) + '</span>';
      gloss.push('lunar ' + esc(lunar.monthEn) + ', day ' + lunar.day);
    }
    if (gz && gz.dayZh) {
      colDate += '<span class="day-col-gz"' + ctl('gzday', gz.dayZh + (zh ? '日，这一天的干支' : '日, the day’s name in the sixty-day cycle')) + '>' + esc(gz.dayZh) + '日</span>';
      if (gz.dayPinyin) gloss.push(esc(gz.dayPinyin) + ' day');
    }
    if (m.note) {
      colNote = '<span class="day-col day-col-note"' + ctl(m.note.kind === 'term' ? 'term' : 'note', zh ? m.note.zh + '，' + NOTE_ZH[m.note.kind] : m.note.zh + ', ' + m.note.en) + '>' + esc(m.note.zh) + '</span>';
      if (m.note.en) gloss.push(esc(m.note.en));
    }
    if (gloss.length) gloss[0] = gloss[0].charAt(0).toUpperCase() + gloss[0].slice(1);
    if (zh) gloss = [];                       // the colophon is already in the reader's language: nothing to gloss

    // The one cinnabar mark: the shell's shared seal, carrying the solar term.
    var seal = '';
    sealMissing = typeof CCDesk.seal !== 'function';
    if (term && !sealMissing) seal = attempt(function () { return CCDesk.seal(term.term.zh); }) || '';

    set(el.colophon,
      '<div class="day-col-a">' + colYear +
        (seal ? '<span class="day-seal"' + ctl('term', term.term.zh + (zh ? '，当前的节气' : ', the current solar term'), ' data-affordance="none"') + '>' + seal + '</span>' : '') +
      '</div>' +
      (colDate ? '<div class="day-col day-col-date">' + colDate + '</div>' : '') +
      colNote);
    set(el.gloss, gloss.length ? phrases(gloss) : '');
    el.gloss.hidden = !gloss.length;

    // ── the season line, the term ruler, the term colour ──
    el.season.hidden = !(term && pent);
    if (term && pent) {
      set(el.seasonZh,
        '<span' + ctl('term', term.term.zh + (zh ? '，当前的节气' : ', the current solar term')) + '>' + esc(term.term.zh) + '</span>' + DOT +
        '<span' + ctl('pentad', zh ? pent.ordinalZh + '，' + pent.zh + '，当前的候' : pent.ordinalZh + ' ' + pent.zh + ', the current five-day pentad') + '>' + esc(pent.ordinalZh) + DOT + esc(pent.zh) + '</span>');
      if (zh) {
        // No gloss to give: the line reads the ruler instead. Two clauses; it may break only between them.
        var here = term.dayInTerm === 1 ? '今日' + esc(term.term.zh) : esc(term.term.zh) + '第\u2009' + term.dayInTerm + '\u2009天';
        var ahead = !term.next ? '' : term.daysToNext === 1 ? '明日' + esc(term.next.zh) : '距' + esc(term.next.zh) + '还有\u2009' + term.daysToNext + '\u2009天';
        set(el.seasonEn, '<span class="day-seg">' + here + (ahead ? '，</span><span class="day-seg">' + ahead : '') + '</span>');
      } else {
        set(el.seasonEn, phrases([esc(term.term.en), ORDINAL_EN[pent.ordinal], esc(lowerFirst(pent.en))]));
      }

      var ticks = '';
      for (var i = 1; i <= m.total; i++) {
        var cls = i < term.dayInTerm ? 'is-past' : i === term.dayInTerm ? 'is-today' : 'is-future';
        if ((i - 1) % 5 === 0 && i <= 11) cls += ' is-pentad';   // days 1, 6, 11 open the three pentads
        ticks += '<i class="' + cls + '"></i>';
      }
      set(el.ruler, ticks);
      el.ruler.setAttribute('aria-label', zh ? term.term.zh + '的每一天，拖动或用方向键前后翻看' : 'Days of ' + term.term.en + ' — drag or use the arrow keys to look ahead');
      el.ruler.setAttribute('aria-valuemin', '1');
      el.ruler.setAttribute('aria-valuemax', String(m.total));
      el.ruler.setAttribute('aria-valuenow', String(term.dayInTerm));
      el.ruler.setAttribute('aria-valuetext', (zh ? zmdw(now) : wdm(now)) + (lunar ? (zh ? '，' : ' · ') + lunar.label : ''));

      var colour = m.colour;
      el.colour.hidden = !colour;
      if (colour) {
        var hex = /^#[0-9a-f]{3,8}$/i.test(colour.hexTrue || '') ? colour.hexTrue : '';
        set(el.colour,
          '<i class="day-swatch" aria-hidden="true"' + (hex ? ' style="background:' + hex + '"' : '') + '></i>' +
          '<span class="day-colour-zh" lang="zh-CN">' + esc(colour.zh) + '</span>' +
          (zh ? (COLOUR_NOTES_ZH[colour.termIndex] ? '<span class="day-colour-en">' + COLOUR_NOTES_ZH[colour.termIndex] + '</span>' : '')
              : '<span class="day-colour-en">' + esc(colour.pinyin) + (colour.en ? ', ' + esc(lowerFirst(colour.en)) : '') + '</span>'));
      }
    }
  }

  /* Where a phrase line wraps, the separator at the break becomes the break. Cheap: a handful of nodes. */
  function fitWraps(scope) {
    if (!scope) return;
    var lines = scope.querySelectorAll('[data-fit]');
    for (var i = 0; i < lines.length; i++) {
      var seps = lines[i].querySelectorAll('.day-sep'), j;
      for (j = 0; j < seps.length; j++) seps[j].classList.remove('is-break');
      // Left to right: making one separator a break can only pull later phrases up, never push them down.
      for (j = 0; j < seps.length; j++) {
        var a = seps[j].previousElementSibling, b = seps[j].nextElementSibling;
        if (a && b && b.offsetTop > a.offsetTop + 2) seps[j].classList.add('is-break');
      }
    }
  }

  // ── midnight ──────────────────────────────────────────────────────────────────────────
  function endTear() {
    if (!tearing) return;
    if (tearing.parentNode) tearing.parentNode.removeChild(tearing);
    tearing = null;
    if (leaf) leaf.classList.remove('is-arriving', 'is-fading-in');
  }

  /* The old leaf (a clone, still showing yesterday) is laid over the new one and let go. */
  function tear(oldLeaf, reduced) {
    endTear();
    tearing = oldLeaf;
    oldLeaf.classList.add(reduced ? 'day-leaf--fading' : 'day-leaf--torn');
    oldLeaf.setAttribute('aria-hidden', 'true');
    oldLeaf.setAttribute('inert', '');
    stage.appendChild(oldLeaf);
    leaf.classList.add(reduced ? 'is-fading-in' : 'is-arriving');
    var done = false, mine = oldLeaf;
    function finish(e) {
      if (done || (e && e.target !== mine)) return;
      done = true;
      if (tearing === mine) endTear();
    }
    oldLeaf.addEventListener('animationend', finish);
    oldLeaf.addEventListener('animationcancel', finish);
    setTimeout(finish, 1600);            // belt and braces: a hidden tab never fires animationend
  }

  /* While the ruler is dragged the leaf simply changes, with a breath of a fade (≤ 110 ms) so the eye
     registers a new leaf. Throttled: during the spring-back whole weeks pass in a few frames. */
  function flip(reduced) {
    if (reduced || !el.main || !el.main.animate) return;
    var t = performance.now();
    if (t - lastFlip < 120) return;
    lastFlip = t;
    var frames = [{ opacity: .5 }, { opacity: 1 }], opt = { duration: 110, easing: 'ease-out' };
    el.main.animate(frames, opt);
    el.seasonZh.animate(frames, opt); el.seasonEn.animate(frames, opt); el.colour.animate(frames, opt);
  }

  // ── the ruler as a scrubber: one tick = one day ───────────────────────────────────────
  var drag = null, swallowClick = false;
  function tickPitch() {
    var t = el.ruler.children;
    if (t.length > 1) {
      var a = t[0].getBoundingClientRect(), b = t[t.length - 1].getBoundingClientRect();
      var p = ((b.left + b.width / 2) - (a.left + a.width / 2)) / (t.length - 1);
      if (p > 1) return p;
    }
    return 12;
  }
  function onRulerDown(e) {
    if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, x0: e.clientX, pitch: tickPitch(), base: CCDesk.now(), off: 0, moved: false };
    try { el.ruler.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function onRulerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) < 4) return;        // a tap is a question, not a drag
    var off = Math.round(dx / drag.pitch);              // the detent: whole days only
    if (drag.moved && off === drag.off) return;
    drag.moved = true; drag.off = off;
    if (typeof CCDesk.scrub === 'function') CCDesk.scrub(addDays(drag.base, off));
  }
  function onRulerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var moved = drag.moved;
    drag = null;
    try { el.ruler.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved) {
      swallowClick = true; setTimeout(function () { swallowClick = false; }, 400);
      if (typeof CCDesk.scrubEnd === 'function') CCDesk.scrubEnd();
    }
  }
  function onRulerClick(e) {             // the click that ends a drag is not a request for the explanation
    if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); }
  }
  function onRulerKey(e) {
    var step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 :
               e.key === 'PageUp' ? 5 : e.key === 'PageDown' ? -5 : 0;
    if (step) {
      e.preventDefault();
      if (typeof CCDesk.scrub === 'function') CCDesk.scrub(addDays(CCDesk.now(), step));
    } else if (e.key === 'Escape' || e.key === 'Home') {
      e.preventDefault();
      if (typeof CCDesk.scrubEnd === 'function') CCDesk.scrubEnd();
    } else if (e.key === 'Enter' || e.key === ' ') {     // the shell leaves keys inside a slider to the face
      e.preventDefault();
      var c = lastCtx && explainFor('ruler', lastCtx);
      if (c && typeof CCDesk.explain === 'function') CCDesk.explain(c);
    }
  }

  // ── explanations ──────────────────────────────────────────────────────────────────────
  /* One plain sentence per solar term, by almanac index (0 = 小寒 … 23 = 冬至). */
  var TERM_NOTES = [
    'The cold deepens; across much of China the coldest days of the year fall around now.',
    'The last of the 24 terms: the depth of winter, just before spring is counted in again.',
    'The traditional beginning of spring and of the yearly round of terms — though it rarely feels like spring yet.',
    'Snow gives way to rain, and the ground begins to soften.',
    'Spring thunder is said to wake the creatures that slept through the winter.',
    'Day and night are equal; from here the days are the longer half.',
    'Clear air and new green. It is also the day families tend their ancestors’ graves.',
    'The rain that the young grain needs; the last term of spring.',
    'Summer begins on the calendar, and growth is at full speed.',
    'The grain is filling out but is not yet ripe — “a little full”.',
    'The term of bearded grain: wheat is cut and rice is planted, the busiest weeks of the farming year.',
    'The longest day of the year in the northern hemisphere.',
    'The heat builds, but the worst of it is still to come.',
    'Usually the hottest stretch of the year.',
    'Autumn begins on the calendar, though the heat tends to linger.',
    'The heat begins to withdraw.',
    'Nights are cool enough for dew to settle white on the grass.',
    'Day and night are equal again; from here the nights are the longer half.',
    'The dew turns cold; autumn is well along.',
    'The first frosts; the last term of autumn.',
    'Winter begins on the calendar.',
    'Cold enough, in the north, for the first light snow.',
    'Snow grows heavier and more likely to settle. The name describes the season on the Yellow River plain, not a forecast for where you are.',
    'The shortest day and longest night in the northern hemisphere; from tomorrow the light returns.'
  ];
  /* Why we paired each colour with its term (the almanac's own notes), by term index. */
  var COLOUR_NOTES = [
    'far hills in deep winter', 'the darkest days of the year', 'the first tender shoots', 'the sky after rain',
    'peach blossom, which opens in this term', 'new bamboo', 'mugwort, picked now for green rice cakes (青团)', 'late-spring blossom',
    'trees in full leaf', 'wheat turning yellow', 'green plums and the plum rains', 'pomegranate in flower',
    'lotus ponds', 'the height of the heat', 'the first yellowing of leaves', 'ripe grain',
    'dew under the moon', 'osmanthus and low sun', 'late-autumn foliage', 'grass and leaves turned brown',
    'bare branches', 'an overcast sky', 'the sky clearing after snow', 'the longest night'
  ];
  /* A few pentad names need a word of help. Only what the old texts themselves say. */
  var PENTAD_NOTES = {
    '鹖鴠不鸣': 'The 鹖鴠 (hédàn) is a bird of the old texts whose identity is no longer certain; it was said to call through the night until the deep cold silenced it.',
    '獭祭鱼': 'Otters were seen laying their catch out on the bank, as if setting out an offering.',
    '鹰化为鸠': 'An old belief: in spring the hawk was thought to change into a gentler bird.',
    '田鼠化为鴽': 'An old belief that one creature turned into another as the season changed.',
    '腐草为萤': 'Fireflies were once believed to be born from rotting grass.',
    '雀入大水为蛤': 'When the sparrows disappeared in late autumn, people supposed they had gone into the sea and become clams.',
    '雉入大水为蜃': 'Like the sparrows a month earlier, pheasants were supposed to go into the water and change shape.',
    '鹰乃祭鸟': 'Hawks were seen leaving their kill laid out, as if making an offering.',
    '豺乃祭兽': 'Dholes (wild dogs) were seen leaving their kill laid out, as if making an offering.',
    '蚯蚓结': 'Earthworms were thought to curl into knots underground in the cold.',
    '半夏生': '半夏 (pinellia), whose name means “midsummer”, is a herb of damp ground used in Chinese medicine.',
    '鸿雁来宾': 'The geese that arrive last were called “guests” of those already settled.',
    '天气上升地气下降': 'In the old picture of the year, the breath of sky and earth draw apart and stop mixing, and so the world goes quiet.'
  };
  var FESTIVALS = {
    chuxi: ['The last night of the lunar year.',
      'Families gather for the reunion dinner (年夜饭), and many stay up past midnight to see the old year out (守岁). It falls on the 29th or the 30th of the twelfth month, whichever is that month’s last day.'],
    chunjie: ['Lunar New Year’s Day — the first day of the first lunar month.',
      'It is the biggest holiday of the Chinese year. People go home, visit relatives, give children red envelopes (红包) and wish each other a good year. The season traditionally runs until the Lantern Festival on the 15th.'],
    yuanxiao: ['The 15th of the first month: the first full moon of the lunar year.',
      'It closes the New Year season. People go out in the evening to see lanterns and eat sweet rice-flour dumplings, called 元宵 in the north and 汤圆 in the south.'],
    longtaitou: ['The 2nd of the second month — “the dragon raises its head”.',
      'In folk tradition the dragon, bringer of rain, wakes as spring farming begins. Many people get a haircut today for luck.'],
    qingming: ['A solar term that is also a festival.',
      'Families visit and tidy their ancestors’ graves (扫墓) and make offerings. It is also a day to walk out into the new green (踏青).'],
    duanwu: ['The 5th of the fifth month.',
      'Dragon boats race and people eat 粽子, sticky rice wrapped in leaves. The day is popularly linked to the poet Qu Yuan (屈原).'],
    qixi: ['The seventh night of the seventh month.',
      'In the old story the Weaver Girl and the Cowherd (织女 and 牛郎 — the stars Vega and Altair), parted by the Milky Way, meet once a year tonight on a bridge of magpies.'],
    zhongyuan: ['The 15th of the seventh month, a day for remembering the dead.',
      'Families make offerings to their ancestors. In many places paper offerings are burned and lanterns are set afloat on the water.'],
    zhongqiu: ['The 15th of the eighth month: the full moon at the middle of autumn.',
      'Families gather in the evening to look at the moon and share mooncakes (月饼).'],
    chongyang: ['The 9th of the ninth month — “double ninth”.',
      'Nine is the yang number, and here it comes twice. The customs are to climb to a high place and to admire chrysanthemums; today it is also a day for honouring older people.'],
    laba: ['The 8th of the twelfth month.',
      'People eat 腊八粥, a porridge of mixed grains, beans and dried fruit. It begins the run-up to the New Year.'],
    dongzhi: ['The winter solstice is a festival as well as a solar term.',
      'Families eat together — dumplings in the north, 汤圆 in much of the south. It also starts the count of “nine nines” (数九): 81 days to see the winter out, which the 消寒 face of this desk keeps.'],
    xiaonian: ['“Little New Year”, about a week before the New Year.',
      'It is the day the Kitchen God (灶王爷) is sent off to report on the household, and the start of the New Year cleaning. We mark the northern date, the 23rd; much of the south keeps the 24th.']
  };

  /* First day of the lunar year around `from`: dir −1 = this year's, +1 = next year's. */
  function lunarNewYear(A, from, dir) {
    for (var i = dir < 0 ? 0 : 1; i <= 400; i++) {
      var d = addDays(from, dir * i), l = attempt(function () { return A.lunarDate(d); });
      if (!l) return null;
      if (l.month === 1 && l.day === 1 && !l.leap) return d;
    }
    return null;
  }

  function explainFor(key, ctx) {
    if (!ctx || !ctx.now) return null;
    return langOf(ctx) === 'zh' ? explainZh(key, ctx) : explainEn(key, ctx);
  }

  function explainEn(key, ctx) {
    var A = ctx.almanac || null, now = ctx.now, m = compute(now, A);
    var term = m.term, pent = m.pent, lunar = m.lunar, gz = m.gz, year = m.year, c, facts, body;

    if (key === 'date') {
      facts = [{ label: 'Gregorian', value: WEEKDAYS[now.getDay()] + ', ' + dmy(now) }];
      if (lunar) facts.push({ label: 'Lunar', value: lunar.monthEn + ', day ' + lunar.day, valueZh: lunar.label });
      if (year && year.yearZh) facts.push({ label: 'Year', value: 'Year of the ' + year.zodiacEn, valueZh: year.yearZh + '年' });
      if (term) facts.push({ label: 'Solar term', value: term.term.en + ', day ' + term.dayInTerm + ' of ' + m.total, valueZh: term.term.zh });
      return {
        eyebrow: 'Today', titleZh: '今日', titleEn: dmy(now),
        lead: 'One leaf of a Chinese tear-off calendar, pared down.',
        body: [
          'The large figure is the day of the month in the everyday Gregorian calendar. Everything around it is what a Chinese calendar leaf adds: the year’s name and animal, the date by the moon, the day’s own name in a sixty-day cycle, and where we are in the solar year.',
          'The red seal names the current solar term; the line below gives the five-day “pentad” within it, and the ruler counts the term’s days. Tap any of them to learn more. At midnight the leaf tears off.'
        ],
        facts: facts
      };
    }

    if (key === 'lunar') {
      if (!lunar) return null;
      body = ['The traditional Chinese calendar follows both moon and sun. Each month begins on the day of the new moon and lasts 29 or 30 days, so the day number is close to the moon’s age — full around the 15th.',
              'Twelve such months fall about eleven days short of the solar year, so a leap month (闰月) is added seven times in every nineteen years to keep the months in step with the seasons.'];
      if (lunar.leap) body.push('This is one of them: ' + lunar.monthZh + ' repeats the ' + NTH[lunar.month] + ' month, and takes its number.');
      else if (lunar.month === 1) body.push('The first month is called 正月 (zhēng yuè) rather than “一月”.');
      else if (lunar.month === 11) body.push('The 11th month is commonly called 冬月, the “winter month”.');
      else if (lunar.month === 12) body.push('The 12th month is commonly called 腊月 (là yuè), the last before the New Year.');
      facts = [{ label: 'Today', value: lunar.monthEn + ', day ' + lunar.day, valueZh: lunar.label }];
      if (lunar.daysInMonth) facts.push({ label: 'This month', value: lunar.daysInMonth + ' days — a ' + (lunar.daysInMonth === 30 ? '“long” month' : '“short” month'), valueZh: lunar.daysInMonth === 30 ? '大月' : '小月' });
      if (m.moon && m.moon.nextFull && m.moon.nextNew) {
        var nf = m.moon.nextFull < m.moon.nextNew;
        facts.push({ label: nf ? 'Next full moon' : 'Next new moon', value: dm(nf ? m.moon.nextFull : m.moon.nextNew), valueZh: nf ? '望' : '朔' });
      }
      return { eyebrow: 'Lunar date', titleZh: lunar.label, titleEn: 'Day ' + lunar.day + ' of the ' + lunar.monthEn,
               lead: 'The date by the moon.', body: body, facts: facts };
    }

    if (key === 'year') {
      if (!year || !year.yearZh) return null;
      var s = STEMS.indexOf(year.yearZh.charAt(0)), b = BRANCHES.indexOf(year.yearZh.charAt(1)), pos = cyclePos(year.yearZh);
      body = ['Years are named by pairing ten Heavenly Stems (天干) with twelve Earthly Branches (地支). The pairs come round every sixty years.' +
              (s >= 0 && b >= 0 ? ' ' + year.yearZh.charAt(0) + ' is the ' + NTH[s + 1] + ' stem and ' + year.yearZh.charAt(1) + ' the ' + NTH[b + 1] + ' branch.' : ''),
              'Each branch also has an animal, and ' + year.yearZh.charAt(1) + ' is the ' + year.zodiacEn + ' — so this is ' + year.yearZh + '年, a Year of the ' + year.zodiacEn + '.',
              m.yearByNewYear
                ? 'We change the name at Lunar New Year (正月初一), as most people do. Traditional almanacs change it at the solar term 立春, Start of Spring, which falls a few weeks either side.'
                : 'For this date we have no lunar table, so the year is counted from the solar term 立春, Start of Spring, as traditional almanacs do.'];
      facts = [{ label: 'Year', value: year.yearPinyin || (gz && gz.year === year.year ? gz.yearPinyin : '') || '', valueZh: year.yearZh },
               { label: 'Animal', value: year.zodiacEn, valueZh: year.zodiacZh }];
      if (!facts[0].value) facts[0].value = 'Year of the ' + year.zodiacEn;
      if (pos) facts.push({ label: 'In the cycle', value: 'Year ' + pos + ' of 60' });
      if (A && lunar && m.yearByNewYear) {
        var began = lunarNewYear(A, now, -1), next = lunarNewYear(A, now, 1);
        if (began) facts.push({ label: 'Began', value: dmy(began) });
        if (next) {
          var ny = attempt(function () { return A.ganzhi(next).yearByLunarNewYear; });
          facts.push({ label: 'Next year', value: dmy(next) + (ny ? ' — ' + ny.zodiacEn : ''), valueZh: ny ? ny.yearZh : undefined });
        }
      }
      return { eyebrow: 'Year', titleZh: year.yearZh + ' · ' + year.zodiacZh + '年', titleEn: 'Year of the ' + year.zodiacEn,
               lead: 'The year’s name in the sixty-year cycle, and its animal.', body: body, facts: facts };
    }

    if (key === 'gzday') {
      if (!gz || !gz.dayZh) return null;
      var dpos = cyclePos(gz.dayZh);
      facts = [{ label: 'Today', value: gz.dayPinyin || '', valueZh: gz.dayZh + '日' }];
      if (dpos) {
        facts.push({ label: 'In the cycle', value: 'Day ' + dpos + ' of 60' });
        facts.push({ label: 'Next 甲子', value: dm(addDays(now, 61 - dpos)) + ' — the count starts again' });
      }
      return {
        eyebrow: 'Day name', titleZh: gz.dayZh + '日', titleEn: (gz.dayPinyin ? gz.dayPinyin + ' day' : 'Day in the sixty-day cycle'),
        lead: 'Days have names too.',
        body: [
          'The same sixty stem-and-branch pairs that name the years also count the days, one after another, in a cycle that has run without a break for well over two thousand years.',
          'Traditional almanacs hang their day-by-day advice on this name. This page only shows it, as every real calendar leaf does.'
        ],
        facts: facts
      };
    }

    if (key === 'note') {
      if (!m.note) return null;
      if (m.note.kind === 'term') return explainEn('term', ctx);
      if (m.note.kind === 'festival') {
        var f = m.fest, copy = FESTIVALS[f.id];
        facts = [];
        if (lunar) facts.push({ label: 'Lunar date', value: lunar.monthEn + ', day ' + lunar.day, valueZh: lunar.label });
        facts.push({ label: 'This year', value: WEEKDAYS[now.getDay()] + ', ' + dmy(now) });
        if (f.pinyin) facts.push({ label: 'Said', value: f.pinyin });
        return { eyebrow: 'Festival', titleZh: f.zh, titleEn: festivalGloss(f),
                 lead: copy ? copy[0] : (f.note || ''), body: copy ? [copy[1]] : [], facts: facts };
      }
      var isShuo = m.note.kind === 'shuo';
      var inst = A && attempt(function () { return A.prevMoonPhase(addDays(m.noon, 1), isShuo ? 0 : 0.5); });
      facts = [];
      if (inst && dayKey(inst) === dayKey(now)) facts.push({ label: isShuo ? 'New moon' : 'Full moon', value: hm(inst) + ' local time' });
      if (lunar) facts.push({ label: 'Lunar date', value: lunar.monthEn + ', day ' + lunar.day, valueZh: lunar.label });
      return isShuo
        ? { eyebrow: 'Moon', titleZh: '朔', titleEn: 'New moon (shuò)',
            lead: 'The day of the new moon.',
            body: ['The moon passes between us and the sun today and cannot be seen. In the Chinese calendar the day of the new moon is always the first day of a lunar month.'],
            facts: facts }
        : { eyebrow: 'Moon', titleZh: '望', titleEn: 'Full moon (wàng)',
            lead: 'The day of the full moon.',
            body: ['The moon stands opposite the sun today, fully lit. Because the moon’s speed varies along its orbit, the full moon usually falls on the 15th or 16th of the lunar month rather than always on the 15th. The Moon face of this desk shows it.'],
            facts: facts };
    }

    if (key === 'term') {
      if (!term) return null;
      var t = term.term, last = term.next && term.next.dayStart ? addDays(term.next.dayStart, -1) : null;
      facts = [];
      if (t.instant) facts.push({ label: 'Began', value: dm(t.instant) + ', ' + hm(t.instant) + ' local time' });
      facts.push({ label: 'Today', value: 'Day ' + term.dayInTerm + ' of ' + m.total });
      if (t.dayStart && last) facts.push({ label: 'Runs', value: dm(t.dayStart) + ' – ' + dmy(last) });
      if (term.next) facts.push({ label: 'Next', value: term.next.en + ', ' + dm(term.next.dayStart || term.next.instant), valueZh: term.next.zh });
      if (typeof t.longitude === 'number') facts.push({ label: 'Sun at', value: t.longitude + '° along its yearly path' });
      return {
        eyebrow: 'Solar term', titleZh: t.zh, titleEn: t.en + (t.pinyin ? ' · ' + t.pinyin : ''),
        lead: TERM_NOTES[t.index] || '',
        body: [
          'The 24 solar terms (二十四节气) cut the sun’s yearly path into 24 equal steps of 15°, each lasting about fifteen days. They were worked out to tell farmers on the Yellow River plain when to sow and harvest, and they still set the rhythm of the Chinese year alongside the lunar months.',
          'On this page the red seal carries the term’s name, and the ruler at the foot counts its days.'
        ],
        facts: facts,
        source: { name: 'UNESCO Intangible Cultural Heritage — The Twenty-Four Solar Terms', url: 'https://ich.unesco.org/en/RL/00647' }
      };
    }

    if (key === 'pentad') {
      if (!pent) return null;
      body = ['Each solar term is split into three pentads (候) of about five days — 72 in the year (七十二候). Each is named for something to watch for: a bird arriving, a flower opening, water freezing.',
              'This one, ' + pent.zh + ', reads “' + lowerFirst(pent.en) + '”.' + (PENTAD_NOTES[pent.zh] ? ' ' + PENTAD_NOTES[pent.zh] : ''),
              'The names describe the Yellow River plain more than two thousand years ago, so read them as poetry with a date on it rather than a forecast.'];
      facts = [{ label: 'Pentad', value: pent.ordinalEn ? pent.ordinalEn + ' of ' + (term ? term.term.en : 'the term') : ORDINAL_EN[pent.ordinal], valueZh: pent.ordinalZh }];
      if (pent.pinyin) facts.push({ label: 'Said', value: pent.pinyin });
      if (pent.start && pent.end) facts.push({ label: 'Runs', value: dm(pent.start) + ' – ' + dm(addDays(pent.end, -1)) });
      if (pent.dayInPentad) facts.push({ label: 'Today', value: 'Day ' + pent.dayInPentad + ' of ' + (pent.lengthDays || 5) });
      if (typeof pent.index === 'number') facts.push({ label: 'In the year', value: 'Pentad ' + (pent.index + 1) + ' of 72, counted from Start of Spring' });
      return { eyebrow: 'Pentad · 七十二候', titleZh: pent.zh, titleEn: pent.en, lead: 'Five days with a name of their own.', body: body, facts: facts };
    }

    if (key === 'ruler') {
      if (!term) return null;
      facts = [{ label: 'Today', value: 'Day ' + term.dayInTerm + ' of ' + m.total }];
      if (pent) facts.push({ label: 'Pentad', value: lowerFirst(pent.en), valueZh: pent.ordinalZh });
      if (term.next) facts.push({ label: 'Next term', value: term.next.en + ' in ' + plural(term.daysToNext, 'day') + ', on ' + dm(term.next.dayStart || term.next.instant), valueZh: term.next.zh });
      return {
        eyebrow: 'How to read it', titleZh: term.term.zh, titleEn: 'The days of ' + term.term.en,
        lead: 'Each tick is one day of the current solar term.',
        body: [
          'There are ' + m.total + ' of them this time. The coloured tick is today; darker ticks are days already gone, lighter ones are still to come. The taller ticks begin each of the term’s three five-day pentads.',
          'Drag along the ruler, or use the ← → keys, to look ahead or back a day at a time — the whole leaf follows. Let go and it returns to today.'
        ],
        facts: facts
      };
    }

    if (key === 'colour') {
      c = m.colour;
      if (!c) return null;
      var why = COLOUR_NOTES[c.termIndex];
      return {
        eyebrow: 'Colour of the term', titleZh: c.zh, titleEn: c.en + (c.pinyin ? ' · ' + c.pinyin : ''),
        lead: 'A traditional colour name, chosen for ' + (term ? term.term.en : 'this term') + '.',
        body: [
          c.zh + ' is one of the old Chinese names for colours — names taken from pigments, dyes, plants and weather. ' + (why ? 'We chose it for ' + (c.termZh || 'this term') + ' because it recalls ' + why + '.' : ''),
          'The pairing of one colour with each solar term is our own editorial pick, not an old rule, and such names have no single exact shade. The dot shows the tone; a version adjusted for contrast tints today’s tick and the other faces.'
        ],
        facts: [{ label: 'Name', value: c.pinyin + ' — ' + lowerFirst(c.en), valueZh: c.zh },
                { label: 'Term', value: term ? term.term.en : '', valueZh: c.termZh }]
      };
    }
    return null;
  }

  // ── 中文说明：为已经知道节气、农历、干支是什么的读者写，不是英文的译文 ─────────────────
  /* 每个节气一句，按历书序号（0 = 小寒 … 23 = 冬至）。引文只取《月令七十二候集解》里确知的句子。 */
  var TERM_NOTES_ZH = [
    '俗话说「小寒胜大寒」：许多地方一年里最冷的几天其实落在小寒，正当「三九」前后。',
    '二十四节气的最后一个。冷到了头，再过半个月就是立春。',
    '《月令七十二候集解》：「立，建始也。」二十四节气从这里起头，虽然多数地方离真正暖起来还早。',
    '降水由雪转雨，冻土开始松动。',
    '春雷始动，在土里蛰伏过冬的虫子被惊醒。它原本叫「启蛰」，汉代为避景帝刘启的名讳才改叫惊蛰。',
    '昼夜平分。此后北半球昼长夜短。',
    '天清地明，草木新绿。它是节气，也是扫墓踏青的节日。',
    '春季的最后一个节气，取「雨生百谷」之意，正是播种、移苗、采茶的时候。',
    '历法上的夏天从这里开始，万物长得最快。',
    '《月令七十二候集解》：「物至于此小得盈满。」北方的麦粒开始灌浆，还没有熟透。',
    '有芒的麦子该收，有芒的稻子该种，是一年里农事最忙的时候。',
    '北半球白昼最长的一天。此后白天渐短，天却还要再热一阵。',
    '暑气上来了，但还没到最热的时候。',
    '通常是一年里最热的一段，正当三伏的中伏前后。',
    '历法上的秋天开始，暑热往往还要拖上一阵，俗称「秋老虎」。',
    '《月令七十二候集解》：「处，止也，暑气至此而止矣。」',
    '夜里凉到水汽凝成露珠，清晨草叶上一片白。',
    '昼夜再次平分。此后北半球夜长昼短。',
    '露水更凉，快要凝成霜，秋意已深。',
    '初霜出现，秋季的最后一个节气。',
    '历法上的冬天开始。《月令七十二候集解》：「冬，终也，万物收藏也。」',
    '《月令七十二候集解》：「小者，未盛之辞。」北方开始下雪，但还不大。',
    '《月令七十二候集解》：「大者，盛也。至此而雪盛矣。」说的是黄河流域的时令，不是你所在地的天气预报。',
    '北半球白昼最短、黑夜最长的一天。从明天起，白天一点点变长。'
  ];
  /* 每个节气的颜色让人想到什么：既是表盘上色名后面的那半句，也是说明里的理由。 */
  var COLOUR_NOTES_ZH = [
    '深冬的远山', '岁末最深的夜色', '初生的嫩芽', '雨后的天色',
    '初开的桃花', '新竹', '做青团的艾草', '暮春的丁香花',
    '满树的浓叶', '将黄的麦子', '青梅与梅雨', '盛开的石榴花',
    '夏日的荷塘', '最盛的暑气', '初黄的叶子', '成熟的谷子',
    '月下的露水', '桂花与斜阳', '深秋的叶色', '枯黄的草木',
    '落尽叶子的枝桠', '阴沉的天', '雪后放晴的天', '最长的夜'
  ];
  var PENTAD_NOTES_ZH = {
    '鹖鴠不鸣': '鹖鴠读作 hé dàn。旧注说它是夜里鸣叫、盼着天亮的鸟，也有人认为就是寒号虫；究竟是什么，今天已难确指。这一候是说，天冷到连它也不叫了。',
    '獭祭鱼': '水獭捕到鱼，常一条条摆在岸边，古人看着像在陈列祭品。后来「獭祭」也用来形容写文章罗列典故。',
    '鹰化为鸠': '古人以为到了春天，鹰会变成性情温和的鸠。这是一种「化生」的想象，不是实情。',
    '田鼠化为鴽': '鴽读作 rú，是鹌鹑一类的小鸟。古人以为田鼠到暮春会变成它，和「鹰化为鸠」是同一类想象。',
    '腐草为萤': '萤火虫把卵产在水边的草根烂叶里，夏夜从中飞出，古人便以为是腐草变的。',
    '雀入大水为蛤': '「大水」指海。深秋雀鸟少见了，古人便说它们入海变成了蛤。',
    '雉入大水为蜃': '蜃是大蛤。和一个月前的「雀入大水为蛤」同理：入冬后野鸡少见了，便说是入海化成了蜃。',
    '鹰乃祭鸟': '鹰捕到鸟，先摆着不吃，古人看作是在祭祀。',
    '豺乃祭兽': '豺把捕到的猎物陈列在地，古人看作是在祭祀，和「獭祭鱼」「鹰乃祭鸟」是同一类观察。',
    '蚯蚓结': '古人认为冬至时阳气虽然初生，阴气仍盛，土里的蚯蚓还蜷缩着，像打了结的绳子。',
    '半夏生': '半夏是一味药草，长在潮湿的田边，夏天过半时出苗，因此得名。',
    '鸿雁来宾': '先到的雁是主，后到的是宾。寒露时来的，是最后一批南下的大雁。',
    '天气上升地气下降': '《礼记·月令》说孟冬之月「天气上腾，地气下降，天地不通，闭塞而成冬」，这一候的名字由此而来。'
  };
  var FESTIVALS_ZH = {
    chuxi: ['农历一年的最后一夜。',
      '「除」是除旧的意思，旧岁到这一夜为止。一家人吃年夜饭，守岁到子时。腊月是大月，除夕就在三十；是小月，就在二十九，所以有些年份没有「年三十」。'],
    chunjie: ['正月初一，农历新年的第一天。',
      '古时叫元日、元旦，王安石《元日》写的「爆竹声中一岁除，春风送暖入屠苏」就是这一天。民国改用公历以后，「元旦」让给了公历 1 月 1 日，正月初一才改称春节。拜年、压岁钱、走亲戚，年要过到正月十五才算完。'],
    yuanxiao: ['正月十五，新年里第一个月圆之夜。',
      '又叫上元节、灯节。辛弃疾《青玉案·元夕》的「东风夜放花千树」，写的就是这一夜的灯火。北方滚元宵，南方包汤圆，做法不同，取的都是团圆的意思。过了今天，年就算过完了。'],
    longtaitou: ['二月初二，俗称「龙抬头」。',
      '「龙」指东方苍龙七宿：仲春时节，龙角（角宿）在黄昏后从东方地平线升起，所以说龙抬头。这时雨水渐多，春耕开始。民间有在这天理发的习俗，吃什么各地讲究不同。'],
    qingming: ['既是节气，也是节日。',
      '清明与更早的寒食、上巳日子相近，后来三者的习俗合到了一起：扫墓祭祖，也出门踏青。杜牧《清明》的「清明时节雨纷纷」，说的是江南这时候的天气。'],
    duanwu: ['五月初五，又叫端阳、重五。',
      '吃粽子，赛龙舟，门上挂艾草和菖蒲。纪念屈原是流传最广的说法，吴地也有纪念伍子胥的讲法。旧时把仲夏五月看作要避毒祛病的月份，许多习俗是从这里来的。'],
    qixi: ['七月初七的夜晚。',
      '牛郎织女隔着银河，一年只在鹊桥上见这一面；秦观《鹊桥仙》的「金风玉露一相逢，便胜却人间无数」写的就是今夜。旧时又叫乞巧节，女子在这一晚对月穿针，向织女乞巧。'],
    zhongyuan: ['七月十五，祭祖和追念亡人的日子。',
      '道教称中元，佛教称盂兰盆，民间俗称七月半。各家祭祖，许多地方烧纸、放河灯。哪天过、怎么过，各地不一样，有的地方过十四。'],
    zhongqiu: ['八月十五，秋天正中的月圆之夜。',
      '一家人赏月、吃月饼。苏轼《水调歌头》的「但愿人长久，千里共婵娟」，是丙辰年中秋写给弟弟苏辙的。月亮最圆的那一刻不一定在十五，常常落在十六，可以到「月」那一屏去看。'],
    chongyang: ['九月初九，两个九相重。',
      '《易》以九为阳数，月和日都逢九，所以叫重阳。习俗是登高、赏菊、佩茱萸，王维《九月九日忆山东兄弟》里有「遥知兄弟登高处，遍插茱萸少一人」。如今这一天也是老年节。'],
    laba: ['腊月初八。',
      '喝腊八粥，用各种米、豆和干果熬成；北方还在这天泡腊八蒜。佛教以这一天为佛成道日，寺院施粥的习俗由此而来。俗话说「过了腊八就是年」，年的准备从今天开始。'],
    dongzhi: ['冬至是节气，也是节日，旧时有「冬至大如年」的说法。',
      '北方吃饺子，南方许多地方吃汤圆。杜甫《小至》里说「冬至阳生春又来」：白昼从今天起一点点变长。也是从今天开始「数九」，九九八十一天数完，冬天就过去了。这张摆台的「消寒」一屏记的就是它。'],
    xiaonian: ['腊月二十三，北方的小年。',
      '这一天祭灶，送灶王爷上天，也开始扫尘、备年货。北方多过二十三，南方多过二十四，还有些地方另有日子；这里标的是北方的日期。']
  };

  function explainZh(key, ctx) {
    var A = ctx.almanac || null, now = ctx.now, m = compute(now, A);
    var term = m.term, pent = m.pent, lunar = m.lunar, gz = m.gz, year = m.year, c, facts, body;
    var dayOf = function () { return '第 ' + term.dayInTerm + ' 天，共 ' + m.total + ' 天'; };

    if (key === 'date') {
      facts = [{ label: '公历', value: zymd(now) + ' ' + ZWD[now.getDay()] }];
      if (lunar) facts.push({ label: '农历', value: lunar.label });
      if (year && year.yearZh) facts.push({ label: '岁次', value: year.yearZh + '年，' + year.zodiacZh + '年' });
      if (term) facts.push({ label: '节气', value: term.term.zh + dayOf() });
      return {
        eyebrow: '今日', titleZh: zmdw(now), titleEn: '',
        lead: '一页撕历，只留下最要紧的几样。',
        body: [
          '大字是公历的日。旁边竖排的，是老日历每一页上都有的内容：右起第一列是干支纪年和生肖，第二列是农历月日和当天的干支；遇上节日、交节或朔望，左边会多出一列。',
          '朱印里是当前的节气。下面一行是节气里的「候」，五天一换；那排细线是这个节气的每一天，可以左右拖动，往前往后看。每一样都可以点开。到了午夜，这一页会自己撕掉。'
        ],
        facts: facts
      };
    }

    if (key === 'lunar') {
      if (!lunar) return null;
      body = ['农历的月以朔为初一，也就是日月合朔、看不见月亮的那一天。一个朔望月平均约 29.53 天，所以月分大小：大月 30 天，小月 29 天。哪个月大、哪个月小并不固定，要逐月推算。日子大致就是月龄，十五前后月圆。',
              '十二个朔望月比一个回归年短约 11 天，于是十九年里要添七个闰月。规则大体从汉代《太初历》定下：不含中气的那个月作闰月，沿用上个月的月名。所以农历其实是阴阳合历，月份跟着月亮，季节跟着太阳。'];
      if (lunar.leap) body.push('眼下正是一个闰月。');
      else if (lunar.month === 1) body.push('一月不叫「一月」，叫正月。');
      else if (lunar.month === 11) body.push('十一月俗称冬月；按置闰的规则，冬至总落在这个月里。');
      else if (lunar.month === 12) body.push('十二月俗称腊月，得名于年终的腊祭。');
      facts = [{ label: '今日', value: lunar.label }];
      if (lunar.daysInMonth) facts.push({ label: '本月', value: (lunar.daysInMonth === 30 ? '大月，' : '小月，') + lunar.daysInMonth + ' 天' });
      if (m.moon && m.moon.nextFull && m.moon.nextNew) {
        var nf = m.moon.nextFull < m.moon.nextNew;
        facts.push({ label: nf ? '下一次望' : '下一次朔', value: zmd(nf ? m.moon.nextFull : m.moon.nextNew) });
      }
      return { eyebrow: '农历', titleZh: lunar.label, titleEn: '', lead: '按月亮记的日子。', body: body, facts: facts };
    }

    if (key === 'year') {
      if (!year || !year.yearZh) return null;
      var st = year.yearZh.charAt(0), br = year.yearZh.charAt(1);
      var s = STEMS.indexOf(st), b = BRANCHES.indexOf(br), pos = cyclePos(year.yearZh);
      body = ['十天干配十二地支，六十年一轮。' +
              (s >= 0 && b >= 0 ? st + '是天干第 ' + (s + 1) + ' 位，' + br + '是地支第 ' + (b + 1) + ' 位。' : '') +
              '用干支纪年，一般认为从东汉元和二年（公元 85 年）起成为定制，一直排到今天。',
              '十二地支各配一种动物，' + br + '配' + year.zodiacZh + '，所以' + year.yearZh + '年就是' + year.zodiacZh + '年。这套配法，东汉王充的《论衡》里已有记载。',
              m.yearByNewYear
                ? '这里按民间的习惯，在正月初一换年。讲究的历书则以立春为界，两者前后差几天到几周，所以正月前后出生的人，属相有时会有两种说法。'
                : '这一天没有农历数据，年份按立春换算，和传统历书一致。'];
      facts = [{ label: '干支', value: year.yearZh + '年' }, { label: '生肖', value: year.zodiacZh }];
      if (pos) facts.push({ label: '六十甲子', value: '第 ' + pos + ' 位' });
      if (A && lunar && m.yearByNewYear) {
        var began = lunarNewYear(A, now, -1), next = lunarNewYear(A, now, 1);
        if (began) facts.push({ label: '始于', value: zymd(began) });
        if (next) {
          var ny = attempt(function () { return A.ganzhi(next).yearByLunarNewYear; });
          facts.push({ label: '下一年', value: (ny ? ny.yearZh + ny.zodiacZh + '年，' : '') + zymd(next) });
        }
      }
      return { eyebrow: '岁次', titleZh: year.yearZh + ' · ' + year.zodiacZh + '年', titleEn: '',
               lead: '这一年在六十甲子里的名字，和它的生肖。', body: body, facts: facts };
    }

    if (key === 'gzday') {
      if (!gz || !gz.dayZh) return null;
      var dpos = cyclePos(gz.dayZh);
      facts = [{ label: '今日', value: gz.dayZh + '日' }];
      if (dpos) {
        facts.push({ label: '六十甲子', value: '第 ' + dpos + ' 位' });
        facts.push({ label: '下一个甲子日', value: zmd(addDays(now, 61 - dpos)) });
      }
      return {
        eyebrow: '干支纪日', titleZh: gz.dayZh + '日', titleEn: gz.dayPinyin || '',
        lead: '每一天也有自己的干支。',
        body: [
          '纪年的那六十对干支，同样用来一天接一天地记日。殷商甲骨上已经这样记日；史书里的干支日从春秋时期起可以连续推排，两千多年没有断过，改朝换历也不受影响。',
          '所以古书里写「某月甲子」，今天还查得出是哪一天。三伏从夏至后第三个庚日算起，旧历书上的宜忌也都挂在日干支上。这一页只把它照实写出来，不讲宜忌。'
        ],
        facts: facts
      };
    }

    if (key === 'note') {
      if (!m.note) return null;
      if (m.note.kind === 'term') return explainZh('term', ctx);
      if (m.note.kind === 'festival') {
        var f = m.fest, copy = FESTIVALS_ZH[f.id];
        facts = [];
        if (lunar) facts.push({ label: '农历', value: lunar.label });
        facts.push({ label: '今年', value: zymd(now) + ' ' + ZWD[now.getDay()] });
        return { eyebrow: '节日', titleZh: f.zh, titleEn: '', lead: copy ? copy[0] : '', body: copy ? [copy[1]] : [], facts: facts };
      }
      var isShuo = m.note.kind === 'shuo';
      var inst = A && attempt(function () { return A.prevMoonPhase(addDays(m.noon, 1), isShuo ? 0 : 0.5); });
      facts = [];
      if (inst && dayKey(inst) === dayKey(now)) facts.push({ label: isShuo ? '合朔' : '望', value: hm(inst) + '（当地时间）' });
      if (lunar) facts.push({ label: '农历', value: lunar.label });
      return isShuo
        ? { eyebrow: '月相', titleZh: '朔', titleEn: 'shuò',
            lead: '日月合朔的这一天。',
            body: ['朔是月亮走到太阳和地球之间的那一刻，背光的一面朝着我们，整夜看不见。农历以含朔的这一天为初一，所以这一栏出现「朔」时，旁边一定是初一。',
                   '朔是算出来的，不是看出来的。唐代起改用「定朔」，把日月运行的快慢也算进去，此后才会有接连几个大月或小月的情形。'],
            facts: facts }
        : { eyebrow: '月相', titleZh: '望', titleEn: 'wàng',
            lead: '月亮最圆的这一天。',
            body: ['望是月亮和太阳隔着地球相对的那一刻，朝着我们的一面整个受光。月亮在椭圆轨道上走得时快时慢，从朔到望并不总是十五天，望多落在十五或十六，偶尔到十七，这就是「十五的月亮十六圆」。',
                   '这里的「望」只标在含有那一刻的当天，和「月」那一屏一致。'],
            facts: facts };
    }

    if (key === 'term') {
      if (!term) return null;
      var t = term.term, last = term.next && term.next.dayStart ? addDays(term.next.dayStart, -1) : null;
      facts = [];
      if (t.instant) facts.push({ label: '交节', value: zmd(t.instant) + ' ' + hm(t.instant) + '（当地时间）' });
      facts.push({ label: '今日', value: dayOf() });
      if (t.dayStart && last) facts.push({ label: '起止', value: zmd(t.dayStart) + ' – ' + zmd(last) });
      if (term.next) facts.push({ label: '下一个', value: term.next.zh + '，' + zmd(term.next.dayStart || term.next.instant) });
      if (typeof t.longitude === 'number') facts.push({ label: '太阳黄经', value: t.longitude + '°' });
      return {
        eyebrow: '节气', titleZh: t.zh, titleEn: '',
        lead: TERM_NOTES_ZH[t.index] || '',
        body: [
          '二十四节气把太阳在黄道上走的一圈分成二十四段，每段 15°。全部名目在西汉《淮南子·天文训》里已经齐备，汉武帝太初元年（公元前 104 年）的《太初历》把它正式编进了历法。',
          '早先是把一年的日数平分（平气），清代《时宪历》起改按太阳的实际位置来定（定气），所以相邻两个节气相隔 14 到 16 天不等。在这一页上，朱印里是节气的名字，底下那排细线是它的每一天。'
        ],
        facts: facts,
        source: { name: '联合国教科文组织人类非物质文化遗产代表作名录：二十四节气', url: 'https://ich.unesco.org/en/RL/00647' }
      };
    }

    if (key === 'pentad') {
      if (!pent) return null;
      body = ['一个节气分三候，一年七十二候，每一候用一种物候来命名：鸟来了，花开了，水结冰了。这套名目见于《逸周书·时训解》，《礼记·月令》里也有大致相同的记载；现在通行的解释多出自《月令七十二候集解》。'];
      if (PENTAD_NOTES_ZH[pent.zh]) body.push(PENTAD_NOTES_ZH[pent.zh]);
      body.push('候应写的是两千多年前黄河流域的所见，有些还带着古人的想象。当作带日期的诗来读就好，不必拿来对天气。');
      facts = [{ label: '候', value: (term ? term.term.zh : '') + pent.ordinalZh }];
      if (pent.start && pent.end) facts.push({ label: '起止', value: zmd(pent.start) + ' – ' + zmd(addDays(pent.end, -1)) });
      if (pent.dayInPentad) facts.push({ label: '今日', value: '第 ' + pent.dayInPentad + ' 天，共 ' + (pent.lengthDays || 5) + ' 天' });
      if (typeof pent.index === 'number') facts.push({ label: '全年', value: '第 ' + (pent.index + 1) + ' 候，自立春起算' });
      return { eyebrow: '七十二候', titleZh: pent.zh, titleEn: pent.pinyin || '', lead: '五天为一候，各有一个名字。', body: body, facts: facts };
    }

    if (key === 'ruler') {
      if (!term) return null;
      facts = [{ label: '今日', value: dayOf() }];
      if (pent) facts.push({ label: '候', value: pent.ordinalZh + '，' + pent.zh });
      if (term.next) facts.push({ label: '下一个节气', value: term.next.zh + '，' + zmd(term.next.dayStart || term.next.instant) + '，还有 ' + term.daysToNext + ' 天' });
      return {
        eyebrow: '怎么读', titleZh: term.term.zh + '的每一天', titleEn: '',
        lead: '一根细线是这个节气里的一天。',
        body: [
          '这一回共 ' + m.total + ' 天。带颜色的那根是今天，颜色深的已经过去，浅的还没到；三根长线是三候各自的第一天。',
          '按住左右拖，或者用 ← → 键，可以一天一天往前往后翻，整页都跟着变。松手就回到今天。'
        ],
        facts: facts
      };
    }

    if (key === 'colour') {
      c = m.colour;
      if (!c) return null;
      var why = COLOUR_NOTES_ZH[c.termIndex], tz = c.termZh || (term ? term.term.zh : '这个节气');
      return {
        eyebrow: '节气色', titleZh: c.zh, titleEn: c.pinyin || '',
        lead: '给' + tz + '配的一种传统色。',
        body: [
          c.zh + '是传统色名。这类名字多取自颜料、染料、草木和天色。' + (why ? '配给' + tz + '，是因为它让人想到' + why + '。' : ''),
          '一个节气配一种颜色，是我们自己的编辑选择，并非古制；传统色名也没有唯一的标准色值。圆点是它的本色；今天那根刻度线和其他几屏上用的，是为了看得清而调过的版本。'
        ],
        facts: [{ label: '色名', value: c.zh }, { label: '节气', value: tz }]
      };
    }
    return null;
  }

  CCDesk.registerFace({
    id: 'day',
    order: 10,
    title: { zh: '今日', en: 'Today' },

    mount: function (r) {
      root = r;
      root.innerHTML = '<div class="day-stage"><article class="day-leaf">' + SKELETON + '</article></div>';
      stage = root.firstChild;
      leaf = stage.firstChild;
      el = { main: leaf.querySelector('.day-main') };
      var parts = leaf.querySelectorAll('[data-part]');
      for (var i = 0; i < parts.length; i++) el[parts[i].getAttribute('data-part')] = parts[i];
      el.ruler.addEventListener('pointerdown', onRulerDown);
      el.ruler.addEventListener('pointermove', onRulerMove);
      el.ruler.addEventListener('pointerup', onRulerUp);
      el.ruler.addEventListener('pointercancel', onRulerUp);
      el.ruler.addEventListener('click', onRulerClick);
      el.ruler.addEventListener('keydown', onRulerKey);
      lastKey = ''; lastLang = ''; tearing = null; sealMissing = false; wasScrubbing = false; drag = null; lastCtx = null;
    },

    update: function (ctx) {
      if (!root || !ctx || !ctx.now) return;
      lastCtx = ctx;
      var now = ctx.now, key = dayKey(now), n = dayNum(now), scrubbing = !!ctx.scrubbing;
      // Re-render on a new day — and once more if the shell's seal was not there yet the first time.
      var sealLate = sealMissing && typeof CCDesk.seal === 'function';
      var lang = langOf(ctx), relang = lang !== lastLang;     // a new language rewrites every word on the leaf
      var changed = key !== lastKey || sealLate || relang;
      if (changed) {
        // The tear-off belongs to real midnight only: never to a scrubbed day, nor to the return from one.
        var turnedOver = lastKey && !relang && n === lastDayNum + 1 && !scrubbing && !wasScrubbing && ctx.active && !document.hidden;
        var old = turnedOver ? leaf.cloneNode(true) : null;
        if (scrubbing || wasScrubbing) endTear();
        render(now, ctx.almanac || null, lang);
        lastKey = key; lastDayNum = n; lastLang = lang;
        if (old) tear(old, !!ctx.reducedMotion);
        else if (scrubbing) flip(!!ctx.reducedMotion);
        else if (!sealLate) endTear();
      }
      if (changed || !scrubbing) fitWraps(leaf);        // update() also runs on resize; per-frame scrub calls stop here
      wasScrubbing = scrubbing;
    },

    explain: function (key, ctx) { return explainFor(key, ctx); },

    deactivate: function () { endTear(); drag = null; },

    unmount: function () {
      endTear();
      if (root) root.innerHTML = '';
      root = stage = leaf = null; el = {};
      lastKey = ''; lastLang = ''; drag = null; lastCtx = null;
    }
  });
})();
