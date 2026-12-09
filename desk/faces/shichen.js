/* CCChina Desk — face `shichen` 时辰 · The Twelve Hours.
   A 24-hour dial, one revolution a day, drawn south-up like a Chinese sundial: 午 (noon) at the top,
   子 (midnight) at the bottom, travelling clockwise — so the morning climbs the LEFT side (east, where the
   sun rises when you face south), and the afternoon descends on the right.
   One cinnabar mark (the sun / moon dot), one gold mark (the arc of today's daylight). */
(function () {
  'use strict';
  if (!window.CCDesk) return;

  var NS = 'http://www.w3.org/2000/svg';
  var BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

  // Dial geometry, in viewBox units (the dial is 1000 across, centre at 0,0).
  var R_CHAR = 458;                 // centre line of the twelve branch characters
  var R_SCALE = 412;                // outer end of every tick
  var TICK_FINE = 11, TICK_HALF = 20, TICK_LONG = 32;
  var R_TRACK = 352;                // the dot's own track; today's daylight is laid on it in gold
  var R_TAIL = 272;                 // where the radial hairline has faded to nothing
  var R_BAND = 388, R_DAYHIT = 326, R_LABEL = 336;

  // The classical label counts quarters COMPLETED since the half began (初刻, 一刻, 二刻, 三刻).
  var KE_PAST = ['', 'one quarter past', 'two quarters past', 'three quarters past'];
  var KE_PAST_ZH = ['', '一刻', '二刻', '三刻'];
  var ORDINALS_ZH = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  var TICK_MS = 1000;               // the dot moves 0.01° every 2.4 s: a one-second timer is plenty

  var root, els = null, timer = 0, active = false, reduced = false, mounts = 0;
  var sun = null, sunAt = null;     // last ctx.sun and the almanac, kept for the timer
  var lastCtx = null;               // for keyboard-opened explanations
  var shown = fresh();
  var drag = null;                  // the scrub gesture in progress
  var lang = 'en';                  // 'en' | 'zh': the language the face is currently written in

  /** ctx.lang wins when the shell provides it; until then ?lang=zh is honoured so the face can be checked. */
  function langOf(ctx) {
    var l = ctx && ctx.lang;
    if (l === 'zh' || l === 'en') return l;
    if (window.CCDesk && typeof window.CCDesk.lang === 'function') {
      try { l = window.CCDesk.lang(); if (l === 'zh' || l === 'en') return l; } catch (e) {}
    }
    try { return new URLSearchParams(window.location.search).get('lang') === 'zh' ? 'zh' : 'en'; } catch (e2) { return 'en'; }
  }
  function branchLabel(i) {
    var h0 = (23 + 2 * i) % 24, a = pad(h0) + ':00', b = pad((h0 + 2) % 24) + ':00';
    return lang === 'zh' ? BRANCHES[i] + '时，' + a + ' 至 ' + b : BRANCHES[i] + '时, ' + a + ' to ' + b;
  }

  function fresh() { return { lang: '', index: -1, minute: -1, angle: NaN, body: '', arc: '', mode: '', rise: '', set: '', riseDeg: NaN, setDeg: NaN, near: '', scrub: false }; }

  function svg(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dayHours(d) {
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 + d.getMilliseconds() / 3600000;
  }
  /** Clock hours → degrees clockwise from the top of the dial (12:00 → 0°, 18:00 → 90°, 06:00 → 270°). */
  function angleOf(hours) { return (((hours - 12) * 15) % 360 + 360) % 360; }
  function polar(r, deg) {
    var a = deg * Math.PI / 180;
    return [r * Math.sin(a), -r * Math.cos(a)];
  }
  function f(n) { return (Math.round(n * 100) / 100).toString(); }

  // ── Build ────────────────────────────────────────────────────────────────────────────────
  function buildDial() {
    var uid = 'sc' + (++mounts) + '-' + Math.random().toString(36).slice(2, 7);   // ids unique per mount
    var tailId = uid + '-tail', gapId = uid + '-gap';
    var s = svg('svg', { viewBox: '-500 -500 1000 1000', role: 'group', 'aria-label': 'The twelve double-hours' });
    s.setAttribute('class', 'sc-svg');

    var defs = svg('defs', {});
    // The hairline from the dot towards the centre: strongest at the track, gone before the characters.
    var grad = svg('linearGradient', { id: tailId, gradientUnits: 'userSpaceOnUse', x1: 0, y1: -R_TRACK, x2: 0, y2: -R_TAIL });
    var g0 = svg('stop', { offset: '0' }); g0.setAttribute('class', 'sc-tail-a');
    var g1 = svg('stop', { offset: '1' }); g1.setAttribute('class', 'sc-tail-b');
    grad.appendChild(g0); grad.appendChild(g1); defs.appendChild(grad);
    // The track is interrupted around the dot, so the moon ring stays hollow and the sun sits clear of the wire.
    var mask = svg('mask', { id: gapId, maskUnits: 'userSpaceOnUse', x: -500, y: -500, width: 1000, height: 1000 });
    mask.appendChild(svg('rect', { x: -500, y: -500, width: 1000, height: 1000, fill: '#fff' }));
    var gap = svg('circle', { cx: 0, cy: -R_TRACK, r: 24, fill: '#000' });
    gap.setAttribute('class', 'sc-gap');
    mask.appendChild(gap); defs.appendChild(mask);
    s.appendChild(defs);

    // Scale: 96 刻. Every 4th is an hour; odd hours are 时辰 boundaries (long), even hours the 初/正 turn (medium).
    var ticks = [];                                   // ticks[i] = the nine ticks bounding and inside 时辰 i
    for (var b = 0; b < 12; b++) ticks.push([]);
    var scale = svg('g', { 'aria-hidden': 'true' }); scale.setAttribute('class', 'sc-scale');
    for (var q = 0; q < 96; q++) {
      var hours = q / 4;
      var kind = q % 4 !== 0 ? 'fine' : (hours % 2 === 1 ? 'long' : 'half');
      var len = kind === 'fine' ? TICK_FINE : kind === 'half' ? TICK_HALF : TICK_LONG;
      var deg = angleOf(hours);
      var p1 = polar(R_SCALE, deg), p2 = polar(R_SCALE - len, deg);
      var t = svg('line', { x1: f(p1[0]), y1: f(p1[1]), x2: f(p2[0]), y2: f(p2[1]) });
      t.setAttribute('class', 'sc-tick sc-tick--' + kind);
      scale.appendChild(t);
      var m = (q * 15 + 60) % 1440;                   // minutes since 23:00
      var idx = Math.floor(m / 120);
      ticks[idx].push(t);
      if (m % 120 === 0) ticks[(idx + 11) % 12].push(t);   // a boundary tick closes the previous 时辰 too
    }
    s.appendChild(scale);

    // Track, with today's daylight laid over it.
    // Tapping the arc explains it. The target lies just inside the track, clear of the scale band used for scrubbing.
    var dayHit = svg('path', { d: '', 'data-explain': 'arc', 'data-affordance': 'none', 'aria-hidden': 'true' });
    dayHit.setAttribute('class', 'sc-day-hit');
    s.appendChild(dayHit);
    // The scale band is a second handle: drag anywhere on it to turn the day (relative, never a jump).
    var band = svg('circle', { cx: 0, cy: 0, r: R_BAND, 'data-scrub': '', 'aria-hidden': 'true' });
    band.setAttribute('class', 'sc-band');
    s.appendChild(band);
    var rail = svg('g', { mask: 'url(#' + gapId + ')', 'aria-hidden': 'true' });
    var track = svg('circle', { cx: 0, cy: 0, r: R_TRACK }); track.setAttribute('class', 'sc-track');
    rail.appendChild(track);
    var day = svg('path', { d: '' }); day.setAttribute('class', 'sc-daylight');
    rail.appendChild(day);
    s.appendChild(rail);

    // Twelve branches, upright. Two layers each so the highlight can cross-fade on opacity alone.
    var branches = [];
    var ring = svg('g', {}); ring.setAttribute('class', 'sc-branches'); ring.setAttribute('lang', 'zh-CN');
    for (var i = 0; i < 12; i++) {
      var c = polar(R_CHAR, 180 + i * 30);
      var g = svg('g', { transform: 'translate(' + f(c[0]) + ' ' + f(c[1]) + ')' });
      g.setAttribute('class', 'sc-branch');
      g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0');
      g.setAttribute('data-explain', 'b' + i); g.setAttribute('data-affordance', 'none');
      g.setAttribute('aria-label', branchLabel(i));
      var hit = svg('circle', { cx: 0, cy: 0, r: 40 }); hit.setAttribute('class', 'sc-branch-hit');
      g.appendChild(hit);
      var rest = svg('text', { 'text-anchor': 'middle', dy: '0.36em' }); rest.setAttribute('class', 'sc-branch-rest');
      var now = svg('text', { 'text-anchor': 'middle', dy: '0.36em' }); now.setAttribute('class', 'sc-branch-now');
      rest.textContent = BRANCHES[i]; now.textContent = BRANCHES[i];
      g.appendChild(rest); g.appendChild(now);
      ring.appendChild(g); branches.push(g);
    }
    s.appendChild(ring);

    // The hand: a dot on the track and a fading hairline towards the centre. Rotated as one group.
    var hand = svg('g', { 'aria-hidden': 'true' }); hand.setAttribute('class', 'sc-hand');
    var tail = svg('line', { x1: 0, y1: -(R_TRACK - 24), x2: 0, y2: -R_TAIL, stroke: 'url(#' + tailId + ')' });
    tail.setAttribute('class', 'sc-tail');
    var sunDot = svg('circle', { cx: 0, cy: -R_TRACK, r: 11 }); sunDot.setAttribute('class', 'sc-sun');
    var moonDot = svg('circle', { cx: 0, cy: -R_TRACK, r: 9.5 }); moonDot.setAttribute('class', 'sc-moon');
    hand.appendChild(tail); hand.appendChild(sunDot); hand.appendChild(moonDot);
    s.appendChild(hand);

    return { svg: s, ticks: ticks, branches: branches, day: day, dayHit: dayHit, band: band, hand: hand, gap: gap };
  }

  /** A slot holding one line of text that can cross-dissolve to the next (two stacked layers). */
  function makeSlot(cls, lang) {
    var slot = document.createElement('div');
    slot.className = 'sc-slot ' + cls;
    var a = document.createElement('span'), b = document.createElement('span');
    a.className = 'sc-slot-layer'; b.className = 'sc-slot-layer';
    b.setAttribute('aria-hidden', 'true');
    if (lang) { a.lang = lang; b.lang = lang; }
    slot.appendChild(a); slot.appendChild(b);
    return { el: slot, cur: a, old: b, text: null, anims: [] };
  }
  function setSlot(slot, text, animate, drift) {
    if (slot.text === text) return;
    var first = slot.text === null;
    var previous = slot.text;
    slot.text = text;
    slot.anims.forEach(function (an) { try { an.cancel(); } catch (e) {} });
    slot.anims = [];
    slot.cur.textContent = text;
    slot.old.textContent = '';
    if (first || !animate || typeof slot.cur.animate !== 'function') return;
    slot.old.textContent = previous;
    var move = reduced ? 0 : drift;
    var dur = reduced ? 240 : 1100;
    var ease = 'cubic-bezier(.22, 1, .36, 1)';
    // The old line lifts away and softens; the new one rises into place a beat later, like ink settling.
    var out = slot.old.animate(
      [{ opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
       { opacity: 0, transform: 'translateY(' + (-move) + 'em)', filter: 'blur(' + (move ? 6 : 0) + 'px)' }],
      { duration: dur * 0.6, easing: ease, fill: 'both' });
    var inn = slot.cur.animate(
      [{ opacity: 0, transform: 'translateY(' + move + 'em)', filter: 'blur(' + (move ? 6 : 0) + 'px)' },
       { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' }],
      { duration: dur, delay: reduced ? 0 : dur * 0.12, easing: ease, fill: 'both' });
    out.onfinish = function () { slot.old.textContent = ''; };
    slot.anims = [out, inn];
  }

  function el(tag, cls, lang) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (lang) n.lang = lang;
    return n;
  }

  function button(n, key, label, plain) {
    n.setAttribute('role', 'button'); n.setAttribute('tabindex', '0');
    n.setAttribute('data-explain', key);
    if (plain) n.setAttribute('data-affordance', 'none');
    if (label) n.setAttribute('aria-label', label);
    return n;
  }

  function mount(r) {
    root = r;
    var wrap = el('div', 'sc');
    var dial = el('div', 'sc-dial');
    var d = buildDial();
    dial.appendChild(d.svg);

    // Sunrise and sunset, written at the two ends of the gold arc.
    var rise = button(el('span', 'sc-sunlabel'), 'arc', '', false);
    var set = button(el('span', 'sc-sunlabel'), 'arc', '', false);
    dial.appendChild(rise); dial.appendChild(set);

    var core = el('div', 'sc-core');
    var eyebrow = makeSlot('sc-eyebrow', null);
    var hero = makeSlot('sc-hero', 'zh-CN');
    button(hero.el, 'hero', '', true);
    var range = button(el('p', 'sc-range'), 'b0', '', true);
    core.appendChild(eyebrow.el); core.appendChild(hero.el); core.appendChild(range);
    dial.appendChild(core);

    // The handle: an HTML target (never under 44 px) riding on the cinnabar dot.
    var knob = el('div', 'sc-knob');
    knob.setAttribute('data-scrub', ''); knob.setAttribute('data-explain', 'dot'); knob.setAttribute('data-affordance', 'none');
    knob.setAttribute('role', 'slider'); knob.setAttribute('tabindex', '0');
    knob.setAttribute('aria-label', 'Time of day. Drag, or use the arrow keys, to look at another hour');
    knob.setAttribute('aria-valuemin', '0'); knob.setAttribute('aria-valuemax', '1439');
    dial.appendChild(knob);

    var notes = el('div', 'sc-notes');
    var ke = el('p', 'sc-ke');
    var keZh = button(el('span', 'sc-ke-zh', 'zh-CN'), 'ke', '', false), keEn = el('span', 'sc-ke-en');
    var keLead = el('span', 'sc-ke-lead'), keHalf = el('span', 'sc-ke-half', 'zh-CN'), keRest = el('span', 'sc-ke-rest');
    keEn.appendChild(keLead); keEn.appendChild(keHalf); keEn.appendChild(keRest);
    ke.appendChild(keZh); ke.appendChild(keEn);
    var alias = makeSlot('sc-alias', null);
    button(alias.el, 'b0', '', false);
    var time = el('p', 'sc-time');
    var timeTag = el('span', 'sc-time-tag'), timeVal = el('span', 'sc-time-val');
    time.appendChild(timeTag); time.appendChild(timeVal);
    notes.appendChild(ke); notes.appendChild(alias.el); notes.appendChild(time);

    wrap.appendChild(dial); wrap.appendChild(notes);
    r.appendChild(wrap);

    els = { wrap: wrap, dial: dial, d: d, eyebrow: eyebrow, hero: hero, range: range, keZh: keZh, keEn: keEn, keLead: keLead, keHalf: keHalf,
            keRest: keRest, alias: alias, time: time, timeTag: timeTag, timeVal: timeVal, knob: knob, rise: rise, set: set, notes: notes };
    shown = fresh();
    bindScrub(knob, true);
    bindScrub(d.band, false);
  }

  // ── Scrub: the dot (and the scale band) turn the day ───────────────────────────────────
  function pointerAngle(e, c) { return Math.atan2(e.clientX - c.x, -(e.clientY - c.y)) * 180 / Math.PI; }
  function bindScrub(node, isKnob) {
    node.addEventListener('pointerdown', function (e) {
      if (drag || (e.pointerType === 'mouse' && e.button !== 0) || !els) return;
      var rc = els.dial.getBoundingClientRect();
      var c = { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 };
      drag = { id: e.pointerId, node: node, c: c, last: pointerAngle(e, c), turned: 0, base: window.CCDesk.now().getTime(),
               x0: e.clientX, y0: e.clientY, moved: false };
      try { node.setPointerCapture(e.pointerId); } catch (err) {}
    });
    node.addEventListener('pointermove', function (e) {
      if (!drag || drag.id !== e.pointerId || drag.node !== node) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 4) return;   // a tap is a question, not a drag
        drag.moved = true;
        drag.last = pointerAngle(e, drag.c);
        drag.base = window.CCDesk.now().getTime();
      }
      var a = pointerAngle(e, drag.c);
      var step = a - drag.last;
      step -= Math.round(step / 360) * 360;            // shortest way round: turns accumulate, midnight is just another point
      drag.turned += step; drag.last = a;
      window.CCDesk.scrub(new Date(drag.base + drag.turned / 360 * 86400000));
    });
    function end(e) {
      if (!drag || drag.id !== e.pointerId || drag.node !== node) return;
      var moved = drag.moved;
      drag = null;
      try { node.releasePointerCapture(e.pointerId); } catch (err) {}
      if (moved) { node._scDragged = true; window.CCDesk.scrubEnd(); setTimeout(function () { node._scDragged = false; }, 0); }
    }
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
    node.addEventListener('click', function (e) {      // the release of a drag is not a tap on the dot
      if (node._scDragged) { node._scDragged = false; e.stopPropagation(); e.preventDefault(); }
    });
    if (!isKnob) return;
    node.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var dir = (e.key === 'ArrowRight' || e.key === 'ArrowUp') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowDown') ? -1 : 0;
      if (dir) {
        e.preventDefault();
        window.CCDesk.scrub(new Date(window.CCDesk.now().getTime() + dir * (e.shiftKey ? 120 : 15) * 60000));   // one 刻, or one 时辰
      } else if (e.key === 'Escape') {
        e.preventDefault(); window.CCDesk.scrubEnd();
      } else if ((e.key === 'Enter' || e.key === ' ') && lastCtx && typeof window.CCDesk.explain === 'function') {
        e.preventDefault();
        var c = explain('dot', lastCtx);
        if (c) window.CCDesk.explain(c);
      }
    });
  }

  // ── Language: every static word on the face, rewritten when ctx.lang changes ────────────
  function applyLang(next) {
    if (!els || next === shown.lang) return false;
    lang = next; shown.lang = next;
    var zh = lang === 'zh', tag = zh ? 'zh-CN' : null;
    els.wrap.classList.toggle('sc--zh', zh);
    [els.wrap, els.eyebrow.cur, els.eyebrow.old, els.keEn].forEach(function (n) {
      if (tag) n.lang = tag; else n.removeAttribute('lang');
    });
    els.d.svg.setAttribute('aria-label', zh ? '十二时辰' : 'The twelve double-hours');
    els.d.branches.forEach(function (g, i) { g.setAttribute('aria-label', branchLabel(i)); });
    els.knob.setAttribute('aria-label', zh ? '一天中的时刻。拖动，或用方向键，看别的时辰'
      : 'Time of day. Drag, or use the arrow keys, to look at another hour');
    // Everything below is rewritten by the next drawDaylight / renderText.
    shown.minute = -1; shown.mode = ''; shown.rise = null; shown.set = null; shown.labels = -1;
    return true;
  }

  // ── Render ───────────────────────────────────────────────────────────────────────────────
  function isDaytime(now) {
    if (sun && typeof sun.isUp === 'boolean') return sun.isUp;
    if (sun && sun.sunrise && sun.sunset) {
      var h = dayHours(now), a = dayHours(sun.sunrise), b = dayHours(sun.sunset);
      return a <= b ? (h >= a && h < b) : (h >= a || h < b);
    }
    return !!sun && sun.phase !== 'night';
  }

  function apart(a, b) { if (isNaN(b)) return 999; var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
  function placeLabel(node, deg) {
    var p = polar(R_LABEL, deg), a = deg * Math.PI / 180;
    node.style.left = f(50 + p[0] / 10) + '%'; node.style.top = f(50 + p[1] / 10) + '%';
    // Hang the text inward from its point: to the right of a point on the left side, below one at the top, and so on.
    node.style.transform = 'translate(' + f(-(1 + Math.sin(a)) * 50) + '%,' + f(-(1 - Math.cos(a)) * 50) + '%)';
    node.style.textAlign = Math.sin(a) < -0.3 ? 'left' : Math.sin(a) > 0.3 ? 'right' : 'center';   // matters only for a two-line label
  }
  function sunLabel(node, word, time) {
    node.textContent = '';
    if (!time) return;
    if (word) { var w = el('span', 'sc-sunword', 'zh-CN'); w.textContent = word; node.appendChild(w); }
    node.appendChild(document.createTextNode(time));
  }
  /** Hide a sunrise / sunset label that would touch the centre text (small dials, long summer days). */
  function fitLabels() {
    if (!els) return;
    var blocks = [els.hero.el, els.eyebrow.el, els.range, els.notes].map(function (n) { return n.getBoundingClientRect(); });
    var crowded = false;
    [els.rise, els.set].forEach(function (n) {
      if (n.hidden) return;
      var r = n.getBoundingClientRect();           // the label's own padding is the clearance
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) { crowded = true; break; }
      }
    });
    // Both or neither: one lone time at one end of the arc explains nothing.
    els.rise.classList.toggle('is-crowded', crowded); els.set.classList.toggle('is-crowded', crowded);
  }

  function placeHand(now, force) {
    if (!els) return;
    var deg = angleOf(dayHours(now));
    if (!isNaN(shown.angle)) deg += Math.round((shown.angle - deg) / 360) * 360;   // stay continuous through midnight
    var delta = Math.abs(deg - shown.angle);
    if (force || !(delta < 0.01)) {                    // ~0.06 px on a 4K dial: do not repaint for less
      // At real speed a step is invisible. Only when time is being run fast (?speed=) is a step large enough
      // to see, and then CSS carries the dot across the second; nothing animates otherwise.
      var glide = !force && !reduced && delta > 0.05 && delta < 6;
      shown.angle = deg;
      var tf = 'rotate(' + deg.toFixed(3) + 'deg)';
      var tr = glide ? 'transform ' + TICK_MS + 'ms linear' : 'none';
      els.d.hand.style.transition = tr; els.d.gap.style.transition = tr; els.knob.style.transition = tr;
      els.d.hand.style.transform = tf; els.d.gap.style.transform = tf;
      els.knob.style.transform = tf + ' translateY(calc(var(--sc-d) * ' + (-R_TRACK / 1000) + '))';
      // A time label steps aside while the dot passes over its end of the arc.
      var near = (apart(deg, shown.riseDeg) < 5 ? 'r' : '') + (apart(deg, shown.setDeg) < 5 ? 's' : '');
      if (near !== shown.near) {
        shown.near = near;
        els.rise.classList.toggle('is-near', near.indexOf('r') >= 0);
        els.set.classList.toggle('is-near', near.indexOf('s') >= 0);
      }
    }
    var body = isDaytime(now) ? 'sun' : 'moon';
    if (body !== shown.body) { shown.body = body; els.d.svg.setAttribute('data-body', body); }
  }

  function drawDaylight(ctx) {
    var d = '', dh = '', rise = '', set = '';
    var s = ctx.sun;
    if (s && s.sunrise && s.sunset) {
      var a = angleOf(dayHours(s.sunrise)), b = angleOf(dayHours(s.sunset));
      var span = ((b - a) % 360 + 360) % 360;
      if (span > 0.5) {
        var p1 = polar(R_TRACK, a), p2 = polar(R_TRACK, b);
        d = 'M' + f(p1[0]) + ' ' + f(p1[1]) + 'A' + R_TRACK + ' ' + R_TRACK + ' 0 ' + (span > 180 ? 1 : 0) + ' 1 ' + f(p2[0]) + ' ' + f(p2[1]);
        var h1 = polar(R_DAYHIT, a), h2 = polar(R_DAYHIT, b);
        dh = 'M' + f(h1[0]) + ' ' + f(h1[1]) + 'A' + R_DAYHIT + ' ' + R_DAYHIT + ' 0 ' + (span > 180 ? 1 : 0) + ' 1 ' + f(h2[0]) + ' ' + f(h2[1]);
        if (span > 20) { rise = hm(s.sunrise); set = hm(s.sunset); }   // a sliver of a day has no room for two labels
        if (rise !== shown.rise || set !== shown.set) {
          placeLabel(els.rise, a); placeLabel(els.set, b);
          shown.riseDeg = a; shown.setDeg = b;
        }
      }
    } else if (s && ctx.almanac && typeof ctx.almanac.sun === 'function' && ctx.location) {
      // No rise or set today. If the sun is up at local noon it never sets (midnight sun): the whole track is day.
      try {
        var noon = new Date(ctx.now.getFullYear(), ctx.now.getMonth(), ctx.now.getDate(), 12, 0, 0, 0);
        var at = s.solarNoon instanceof Date ? s.solarNoon : noon;
        if (ctx.almanac.sun(at, ctx.location.lat, ctx.location.lon).elevation > 0) {
          d = 'M0 ' + (-R_TRACK) + 'A' + R_TRACK + ' ' + R_TRACK + ' 0 1 1 0 ' + R_TRACK + 'A' + R_TRACK + ' ' + R_TRACK + ' 0 1 1 0 ' + (-R_TRACK);
        }
      } catch (e) { d = ''; }
    }
    if (d !== shown.arc) {
      shown.arc = d;
      els.d.day.setAttribute('d', d);
      els.d.day.style.display = d ? '' : 'none';
      if (!dh && d) dh = d;                              // midnight sun: the whole ring answers
      els.d.dayHit.setAttribute('d', dh);
      els.d.dayHit.style.display = dh ? '' : 'none';
    }
    if (rise !== shown.rise || set !== shown.set) {
      shown.rise = rise; shown.set = set;
      if (!rise) { shown.riseDeg = NaN; shown.setDeg = NaN; }
      var zh = lang === 'zh';
      // English writes the two times bare. Chinese names them, the word set over the time so the label is no wider.
      sunLabel(els.rise, zh ? '日出' : '', rise); sunLabel(els.set, zh ? '日落' : '', set);
      els.rise.hidden = !rise; els.set.hidden = !set;
      els.rise.setAttribute('aria-label', (zh ? '日出 ' : 'Sunrise ') + rise); els.set.setAttribute('aria-label', (zh ? '日落 ' : 'Sunset ') + set);
    }
  }

  function renderText(now, almanac, animate, scrubbing) {
    if (!els || !almanac || typeof almanac.shichen !== 'function') return;
    var mode = scrubbing ? 'preview' : 'now';
    var zhFace = lang === 'zh';
    if (mode !== shown.mode) { shown.mode = mode; els.timeTag.textContent = zhFace ? (scrubbing ? '预览' : '此刻') : mode; }
    var minute = Math.floor(now.getTime() / 60000);
    if (minute === shown.minute) return;
    shown.minute = minute;

    var sc = almanac.shichen(now);
    if (!sc) return;

    if (sc.index !== shown.index) {
      var prev = shown.index;
      shown.index = sc.index;
      if (prev >= 0) {
        els.d.branches[prev].classList.remove('is-now');
        els.d.ticks[prev].forEach(function (t) { t.classList.remove('is-now'); });
      }
      els.d.branches[sc.index].classList.add('is-now');
      els.d.ticks[sc.index].forEach(function (t) { t.classList.add('is-now'); });
    }
    if (sc.index + lang !== shown.labels) {
      shown.labels = sc.index + lang;
      // name → which two hours → exactly now
      var h0 = (23 + 2 * sc.index) % 24, from = pad(h0) + ':00', to = pad((h0 + 2) % 24) + ':00';
      els.range.textContent = from + ' – ' + to;
      els.range.setAttribute('data-explain', 'b' + sc.index);
      els.range.setAttribute('aria-label', zhFace ? sc.nameZh + '：' + from + ' 至 ' + to : sc.nameZh + ' runs from ' + from + ' to ' + to);
      els.alias.el.setAttribute('data-explain', 'b' + sc.index);
      els.hero.el.setAttribute('aria-label', zhFace ? sc.nameZh + '，古称' + sc.aliasZh + '。什么是时辰？'
        : sc.nameZh + ', hour of the ' + sc.animalEn + '. What is a 时辰?');
    }
    setSlot(els.hero, sc.nameZh, animate, 0.14);
    // en: the animal above, the old name below. zh: the old name above (it says what the hour looks like), branch and animal below.
    setSlot(els.eyebrow, zhFace ? '古称' + sc.aliasZh : 'Hour of the ' + sc.animalEn, animate, 0);
    setAlias(sc, animate);

    // 刻: nothing flashy — the label simply reads the new quarter.
    var k = Math.max(1, Math.min(4, sc.keInHalf || 1));
    var qStart = new Date(now.getTime());
    qStart.setMinutes(Math.floor(now.getMinutes() / 15) * 15, 0, 0);
    var qEnd = new Date(qStart.getTime() + 15 * 60000);
    var zh = sc.labelClassicZh || sc.labelZh || '';
    if (els.keZh.textContent !== zh) els.keZh.textContent = zh;
    // Gloss, e.g. 申正一刻 → "one quarter past 申正 (16:00) · 16:15–16:30"; 初刻 → "the opening quarter of 申正 · 16:00–16:15".
    var halfZh = sc.zh + sc.half;
    var halfStart = new Date(qStart.getTime()); halfStart.setMinutes(0, 0, 0);
    var range = ' · ' + hm(qStart) + '–' + hm(qEnd);
    var lead = k === 1 ? 'the opening quarter of ' : KE_PAST[k - 1] + ' ';
    var rest = k === 1 ? range : ' (' + hm(halfStart) + ')' + range;
    if (zhFace) {                                    // 酉正 18:00 起，已过二刻 · 18:30 – 18:45
      range = ' · ' + hm(qStart) + ' – ' + hm(qEnd);
      lead = '';
      rest = k === 1 ? '的头一刻' + range : ' ' + hm(halfStart) + ' 起，已过' + KE_PAST_ZH[k - 1] + range;
    }
    if (els.keLead.textContent !== lead) els.keLead.textContent = lead;
    if (els.keHalf.textContent !== halfZh) els.keHalf.textContent = halfZh;
    if (els.keRest.textContent !== rest) els.keRest.textContent = rest;

    var t = hm(now);
    if (els.timeVal.textContent !== t) els.timeVal.textContent = t;
    els.knob.setAttribute('aria-valuenow', String(now.getHours() * 60 + now.getMinutes()));
    els.knob.setAttribute('aria-valuetext', t + ' · ' + zh);
  }

  function setAlias(sc, animate) {
    var slot = els.alias;
    var zhFace = lang === 'zh';
    var key = lang + '|' + sc.aliasZh + '|' + sc.aliasEn;
    if (slot.text === key) return;
    // Build both layers by hand so the Chinese keeps its own lang + font inside the dissolving line.
    var previousHTML = slot.cur.innerHTML;
    var first = slot.text === null;
    slot.text = key;
    slot.anims.forEach(function (an) { try { an.cancel(); } catch (e) {} });
    slot.anims = [];
    slot.cur.textContent = '';
    var zh = el('span', 'sc-alias-zh', 'zh-CN'); zh.textContent = zhFace ? '地支第' + ORDINALS_ZH[sc.index] : sc.aliasZh;
    var en = el('span', 'sc-alias-en', zhFace ? 'zh-CN' : null); en.textContent = zhFace ? '属' + sc.animalZh : sc.aliasEn;
    slot.cur.appendChild(zh); slot.cur.appendChild(en);
    slot.old.textContent = '';
    if (first || !animate || typeof slot.cur.animate !== 'function') return;
    slot.old.innerHTML = previousHTML;
    var ease = 'cubic-bezier(.22, 1, .36, 1)';
    var out = slot.old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 200 : 500, easing: ease, fill: 'both' });
    var inn = slot.cur.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 240 : 900, delay: reduced ? 0 : 200, easing: ease, fill: 'both' });
    out.onfinish = function () { slot.old.textContent = ''; };
    slot.anims = [out, inn];
  }

  function update(ctx) {
    if (!els) return;
    reduced = !!ctx.reducedMotion;
    sun = ctx.sun || null;
    sunAt = ctx.almanac || null;
    lastCtx = ctx;
    var scrubbing = !!ctx.scrubbing;
    if (scrubbing !== shown.scrub) { shown.scrub = scrubbing; els.wrap.classList.toggle('is-scrub', scrubbing); }
    var relang = applyLang(langOf(ctx));
    drawDaylight(ctx);
    // While the day is being turned by hand the centre swaps at once: no cross-dissolve to wait for. Nor on a change of language.
    renderText(ctx.now, ctx.almanac, active && !document.hidden && !scrubbing && !relang, scrubbing);
    placeHand(ctx.now, !timer || scrubbing);
    if (!scrubbing) fitLabels();
  }

  // ── Explain: what each mark is, and how to read it here ────────────────────────────────
  // One or two plain facts per hour. The old names are the Han-dynasty "twelve periods"; each sentence only
  // unpacks what the name itself says, or a usage that survives in the language.
  var HOUR_NOTES = [
    'The first of the twelve, straddling midnight. The traditional day turns over inside this hour, and its old name simply means “the middle of the night”.',
    'The dead of night. Its old name means “cockcrow”, for the first roosters, well before any light.',
    'The last of the night. The old name means “level dawn”: the sky begins to pale before the sun is up.',
    'The hour of sunrise. Imperial officials answered roll-call at this hour, and a roll-call is still called “checking the mao” in Chinese.',
    'The old name means “mealtime”. In early China, when most people ate two meals a day, the morning meal came in this hour.',
    'Mid-morning, with the sun climbing toward its height. The old name describes exactly that: the sun nearing the middle of the sky.',
    'The sun at its highest. This is the wu in the modern Chinese words for morning and afternoon, which literally mean “before wu” and “after wu”.',
    'Early afternoon. The old name says the sun has passed its height and begun to lean west.',
    'Late afternoon. The old name marks the second of the two daily meals of early China, eaten in this hour.',
    'The hour of sunset — the old name means “the sun goes in”. An ancient song has it that people work at sunrise and rest at sunset.',
    'Dusk. The old name, “yellow dusk”, is still the everyday Chinese word for twilight.',
    'The last hour of the day. The old name means “people settle”: the household goes quiet and goes to bed.'
  ];
  var ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

  function hourRange(i) { var h = (23 + 2 * i) % 24; return [pad(h) + ':00', pad((h + 1) % 24) + ':00', pad((h + 2) % 24) + ':00']; }
  function placeWords(loc) {
    var src = loc && loc.source;
    return src === 'geolocation' ? 'your device’s location'
      : src === 'timezone' ? 'an approximate place guessed from your time zone'
      : src === 'query' ? 'the place given in the page address'
      : 'the place you set';
  }

  // ── 中文讲解：读者知道有时辰这回事，往下讲一层——古称、出处、当时人做什么、盘上怎么读。 ──────────
  // 只写有把握的：引文都注明出处，拿不准的说法（如各时辰配生肖的缘由）一概不写。
  var HOUR_NOTES_ZH = [
    ['古称夜半，又叫子夜，十二时辰之首。',
     '子时横跨两天：前一半子初从 23:00 起，后一半子正从 0:00 起，子正就是今天说的零点。一天究竟从子初还是子正算起，历来两说并存，所以旧时推算日子还有「夜子时」「早子时」之分。夜里打更，三更落在子时，「三更半夜」说的就是它。'],
    ['古称鸡鸣，天还全黑，头一遍鸡叫的时候，夜里的四更。',
     '《孟子·尽心上》：「鸡鸣而起，孳孳为善者，舜之徒也。」古人拿鸡鸣即起当作勤勉的标准。'],
    ['古称平旦，天将亮而太阳未出，夜里的最后一更。',
     '《孟子·告子上》讲「平旦之气」，说的是人在清晨、还没和外物打交道时的那一点清明。俗话「一日之计在于寅」，指的也是这个时辰。'],
    ['古称日出，太阳露头的时候。',
     '旧时官署在卯时开始办公，先按名册点名，叫「点卯」，到场应名叫「应卯」，这两个词至今还用来说按时报到。实际的日出随季节和地方而变：盘上金色弧线的起点，才是今天此地的日出。'],
    ['古称食时，吃早饭的时候。',
     '先秦两汉通常一日两餐，头一顿在这个时辰，叫朝食。成语「灭此朝食」出自《左传·成公二年》，齐顷公说「余姑翦灭此而朝食」：打完这一仗再吃早饭。'],
    ['古称隅中，太阳升向中天、将到未到的时候。',
     '隅中这个名字见于《淮南子·天文训》。三月初三的「上巳」用的也是这个巳字，不过那是用地支纪日，和纪时不是一回事。'],
    ['古称日中，太阳最高的时候。',
     '上午、下午、中午都从这个午字来：午时之前为上，之后为下。午正从 12:00 起，就是今天说的正午。《周易·系辞下》有「日中为市」，说古人在正午聚集交易。'],
    ['古称日昳，太阳过了中天，开始偏西。',
     '「昳」读 dié，是日头偏斜的意思，也写作「日跌」。一天里气温最高的一段通常落在这个时辰，比太阳最高的正午要晚一些。'],
    ['古称晡时，吃第二顿饭的时候。',
     '「晡」读 bū。一日两餐的年代，第二顿在这个时辰，叫晡食，也写作「餔」。按今天的钟点，那是下午三点到五点，比现在的晚饭早得多。'],
    ['古称日入，太阳落山的时候。',
     '相传为上古歌谣的《击壤歌》唱「日出而作，日入而息」。一出一入，对着卯、酉两个时辰；在这张盘上它们一左一右，隔着圆心相望。实际的日落随季节和地方而变：金色弧线的终点，才是今天此地的日落。'],
    ['古称黄昏，天色将黑未黑，夜里的头一更。',
     '「黄昏」至今还是日常用语。古代婚礼在黄昏举行，《仪礼》里这一篇就叫《士昏礼》，「婚」字本来写作「昏」。'],
    ['古称人定，夜深人静、都安歇下来的时候，一天的最后一个时辰，夜里的二更。',
     '《孔雀东南飞》：「奄奄黄昏后，寂寂人定初。」黄昏、人定连着说，正是戌、亥两个时辰相接。']
  ];
  var GENG_ZH = { 10: '一更', 11: '二更', 0: '三更', 1: '四更', 2: '五更' };

  function placeWordsZh(loc) {
    var src = loc && loc.source;
    return src === 'geolocation' ? '设备定位'
      : src === 'timezone' ? '由时区估计的大致位置'
      : src === 'query' ? '网址里给定的地点'
      : '你设定的地点';
  }

  function explainZh(key, ctx, sc, list, m) {
    var now = ctx.now;

    if (m && list && list[+m[1]]) {
      var i = +m[1], b = list[i], r = hourRange(i), isNow = i === sc.index;
      var facts = [
        { label: '时段', value: r[0] + ' – ' + r[2] },
        { label: b.zh + '初', value: r[0] + ' – ' + r[1] },
        { label: b.zh + '正', value: r[1] + ' – ' + r[2] },
        { label: '古称', value: b.aliasZh + '（' + b.aliasPinyin + '）' },
        { label: '生肖', value: b.animalZh }
      ];
      if (GENG_ZH[i]) facts.push({ label: '更次', value: GENG_ZH[i] });
      return {
        eyebrow: '十二时辰之' + ORDINALS_ZH[i],
        titleZh: b.nameZh,
        titleEn: b.pinyin + ' shí',
        lead: r[0] + ' 至 ' + r[2] + (isNow ? '，正是此刻。' : '。') + HOUR_NOTES_ZH[i][0],
        body: [
          HOUR_NOTES_ZH[i][1],
          '和其余十一个时辰一样，' + b.nameZh + '合今天两个小时，分初、正两半：' + b.zh + '初从 ' + r[0] + ' 起，' + b.zh + '正从 ' + r[1] + ' 起。盘上「' + b.zh + '」字旁、两根长刻度之间的那一段就是它，中间稍短的一根是初、正之交。'
        ],
        facts: facts
      };
    }

    if (key === 'hero') {
      var hr = hourRange(sc.index);
      return {
        eyebrow: '怎么读这张盘',
        titleZh: '时辰',
        titleEn: '',
        lead: '一天十二时辰，一个时辰合今天两个小时。此刻是' + sc.nameZh + '，' + hr[0] + ' 至 ' + hr[2] + '。',
        body: [
          '十二时辰以十二地支为名，和纪年的子丑寅卯是同一套字，汉代已经通行。每个时辰另有一个说天色、说人事的古称，从夜半、鸡鸣一路到黄昏、人定。子时跨午夜，午时跨正午。后来每个时辰又分初、正两半，一半正是今天的一个钟头，「小时」的本义就是小的时辰。',
          '这张盘转一圈是一天。午在上、子在下，如同面南而立：太阳从左手的东方升起，所以上午在左，下午在右。最细的刻度是刻，一刻十五分钟；长刻度分开十二个时辰，稍短的一根是初、正之交。',
          '红点是此刻。拖着它绕盘走，可以看别的时辰，松手就回到现在。点盘上任何一个字，看那个时辰的讲解。'
        ],
        facts: [
          { label: '此刻', value: sc.nameZh + ' · 古称' + sc.aliasZh },
          { label: '时段', value: hr[0] + ' – ' + hr[2] },
          { label: '初正', value: sc.zh + sc.half + '，' + (sc.half === '正' ? hr[1] : hr[0]) + ' 起' },
          { label: '一日', value: '十二时辰 · 九十六刻' }
        ]
      };
    }

    if (key === 'ke') {
      var q0 = new Date(now.getTime()); q0.setMinutes(Math.floor(now.getMinutes() / 15) * 15, 0, 0);
      var q1 = new Date(q0.getTime() + 15 * 60000);
      var k = Math.max(1, Math.min(4, sc.keInHalf || 1));
      var h0 = new Date(q0.getTime()); h0.setMinutes(0, 0, 0);
      return {
        eyebrow: '时辰下面那一行',
        titleZh: '刻',
        titleEn: '',
        lead: '刻是比时辰更细的一级。这一行写的是此刻所在的那一刻：' + hm(q0) + ' 至 ' + hm(q1) + '。',
        body: [
          '刻的名字来自漏刻：铜壶滴水，壶里立一支带刻度的箭，看水面到了哪一格。古代长期把一昼夜分成一百刻，一刻合今天 14 分 24 秒；一百刻配十二时辰除不尽，一个时辰是八刻又三分之一。',
          '历史上也有过改成一百二十刻、九十六刻的短暂尝试。到清初颁行《时宪历》，才定为一日九十六刻：一刻十五分钟，一小时四刻，一个时辰八刻。今天说「三点一刻」「一刻钟」，用的就是这个刻。',
          '读法是数已经过完的刻：每半个时辰的头十五分钟叫初刻，往后依次是一刻、二刻、三刻。盘上最细的刻度就是刻，一圈正好九十六格。'
        ],
        facts: [
          { label: sc.labelClassicZh || '此刻', value: hm(q0) + ' – ' + hm(q1) },
          { label: sc.zh + sc.half, value: hm(h0) + ' 起' },
          { label: '已过', value: k === 1 ? '还没有，正在初刻' : KE_PAST_ZH[k - 1] },
          { label: '一日', value: '九十六刻，每刻十五分钟' }
        ]
      };
    }

    if (key === 'arc') {
      var s = ctx.sun;
      if (!s) return null;
      var where = placeWordsZh(ctx.location);
      if (s.sunrise && s.sunset) {
        var mins = Math.round((((s.sunset - s.sunrise) / 60000) % 1440 + 1440) % 1440);
        var len = Math.floor(mins / 60) + ' 小时 ' + (mins % 60) + ' 分';
        return {
          eyebrow: '金色的弧',
          titleZh: '昼',
          titleEn: '',
          lead: '金弧是今天此地的白昼：' + hm(s.sunrise) + ' 日出，' + hm(s.sunset) + ' 日落，昼长 ' + len + '。',
          body: [
            '它和红点走在同一条轨道上，一眼能看出一天里有多少是亮的、此刻走到了哪里。红点在金弧上是实心的，离开金弧就变成空心的小环。',
            '弧随节气伸缩：夏至最长，冬至最短，春分、秋分前后昼夜大致等长。古人说卯时日出、酉时日入，是取其大概；实际的时刻要看季节和所在的地方。',
            '时刻按' + where + '推算，可以在角落的设置里改地点。'
          ],
          facts: [
            { label: '日出', value: hm(s.sunrise) },
            { label: '日落', value: hm(s.sunset) },
            { label: '昼长', value: len },
            { label: '地点', value: where }
          ]
        };
      }
      return {
        eyebrow: '金色的环',
        titleZh: '昼',
        titleEn: '',
        lead: '今天此地太阳不落，所以整圈都是金色。',
        body: ['平常金色只盖住日出到日落的那一段。时刻按' + where + '推算，可以在设置里改地点。'],
        facts: [{ label: '地点', value: where }]
      };
    }

    if (key === 'dot') {
      var up = isDaytime(now);
      return {
        eyebrow: '红点',
        titleZh: ctx.scrubbing ? '所看的时刻' : '此刻',
        titleEn: '',
        lead: '红点就是此刻。它一天绕盘一周，正午过顶，午夜过底。',
        body: [
          '太阳在天上时它是实心的；日落之后变成空心的小环，算是一枚小月亮。',
          '拖着它绕盘走，可以看一天里别的时刻；也可以选中它用方向键：按一下走一刻，按住 Shift 走一个时辰。松手就回到现在。'
        ],
        facts: [
          { label: '时间', value: hm(now) },
          { label: '时辰', value: sc.nameZh + ' · ' + (sc.labelClassicZh || '') },
          { label: '太阳', value: up ? '在天上' : '已落' }
        ]
      };
    }
    return null;
  }

  function explain(key, ctx) {
    if (!ctx || !ctx.almanac || typeof ctx.almanac.shichen !== 'function') return null;
    var now = ctx.now, sc = ctx.almanac.shichen(now);
    if (!sc) return null;
    var list = ctx.almanac.data && ctx.almanac.data.shichen;
    var m = /^b(\d+)$/.exec(key || '');
    if (langOf(ctx) === 'zh') return explainZh(key, ctx, sc, list, m);

    if (m && list && list[+m[1]]) {
      var i = +m[1], b = list[i], r = hourRange(i), isNow = i === sc.index;
      var cap = b.aliasEn;
      return {
        eyebrow: 'The ' + ORDINALS[i] + ' of the twelve hours',
        titleZh: b.nameZh,
        titleEn: 'Hour of the ' + b.animalEn + ' · ' + b.pinyin + ' shí',
        lead: r[0] + ' to ' + r[2] + (isNow ? ' — the hour it is now.' : '.') + ' ' + HOUR_NOTES[i],
        body: [
          'Like every one of the twelve it lasts two modern hours and has two halves: the first from ' + r[0] + ', the second from ' + r[1] + '.',
          'The ' + b.animalEn.toLowerCase() + ' belongs to it because hours and years are named with the same twelve signs: this hour and the Year of the ' + b.animalEn + ' share one character. On the dial it is the stretch of scale beside that character, between two long ticks.'
        ],
        facts: [
          { label: 'Hours', value: r[0] + ' – ' + r[2] },
          { label: 'First half', value: r[0] + ' – ' + r[1], valueZh: b.zh + '初' },
          { label: 'Second half', value: r[1] + ' – ' + r[2], valueZh: b.zh + '正' },
          { label: 'Animal', value: b.animalEn, valueZh: b.animalZh },
          { label: 'Old name', value: cap + ' (' + b.aliasPinyin + ')', valueZh: b.aliasZh }
        ]
      };
    }

    if (key === 'hero') {
      var hr = hourRange(sc.index);
      return {
        eyebrow: 'How to read this dial',
        titleZh: '时辰',
        titleEn: 'Shichen · the twelve double-hours',
        lead: 'Before clocks counted to twenty-four, China divided the day into twelve shichen of two hours each. Right now it is the hour of the ' + sc.animalEn + ', ' + hr[0] + ' to ' + hr[2] + '.',
        body: [
          'The twelve are named after the Earthly Branches, the same twelve signs that name the years, and have been in use since the Han dynasty. The first straddles midnight and the seventh straddles noon. Each has a first half and a second half of one hour each — and the modern Chinese word for an hour still means “small shi”.',
          'One turn of this dial is one day. Noon is at the top and midnight at the bottom, as on a sundial read facing south, so the morning climbs the left side and the afternoon comes down the right. The finest ticks are quarter-hours, the long ones divide the twelve hours.',
          'The red dot is now. Drag it around the ring to see any other hour, then let go and it returns. Tap any character on the ring to read about that hour.'
        ],
        facts: [
          { label: 'Now', value: 'Hour of the ' + sc.animalEn, valueZh: sc.nameZh },
          { label: 'Runs', value: hr[0] + ' – ' + hr[2] },
          { label: 'Half', value: sc.half === '正' ? 'second half, from ' + hr[1] : 'first half, from ' + hr[0], valueZh: sc.zh + sc.half },
          { label: 'In a day', value: '12 double-hours · 96 quarters' }
        ]
      };
    }

    if (key === 'ke') {
      var q0 = new Date(now.getTime()); q0.setMinutes(Math.floor(now.getMinutes() / 15) * 15, 0, 0);
      var q1 = new Date(q0.getTime() + 15 * 60000);
      var k = Math.max(1, Math.min(4, sc.keInHalf || 1));
      var done = ['none yet — this is the opening quarter', 'one', 'two', 'three'][k - 1];
      return {
        eyebrow: 'The line under the hours',
        titleZh: '刻',
        titleEn: 'Ke · the quarter-hour',
        lead: 'A ke is a quarter of an hour. The label names the quarter you are in: right now ' + hm(q0) + ' to ' + hm(q1) + '.',
        body: [
          'Each half of a double-hour holds four quarters, and they are counted by how many have already passed. The first fifteen minutes are the “opening quarter”; after that come one quarter, two quarters and three quarters.',
          'For most of Chinese history a day was cut into 100 ke, which never divided evenly into twelve hours. The Qing calendar settled on 96, four to the hour, and the word is still used: “a quarter past three” in Chinese is three o’clock and one ke.',
          'On the dial the finest ticks are these quarters — 96 of them around the ring.'
        ],
        facts: [
          { label: 'Now', value: hm(q0) + ' – ' + hm(q1), valueZh: sc.labelClassicZh || '' },
          { label: 'Half', value: sc.half === '正' ? 'second half' : 'first half', valueZh: sc.zh + sc.half },
          { label: 'Quarters passed', value: done },
          { label: 'In a day', value: '96 quarters of 15 minutes' }
        ]
      };
    }

    if (key === 'arc') {
      var s = ctx.sun;
      if (!s) return null;
      var where = placeWords(ctx.location);
      if (s.sunrise && s.sunset) {
        var mins = Math.round((((s.sunset - s.sunrise) / 60000) % 1440 + 1440) % 1440);
        var len = Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min';
        return {
          eyebrow: 'The gold arc',
          titleZh: '昼',
          titleEn: 'Today’s daylight',
          lead: 'The gold arc is today’s daylight where you are: from sunrise at ' + hm(s.sunrise) + ' to sunset at ' + hm(s.sunset) + ', ' + len + ' in all.',
          body: [
            'It lies on the same track the red dot travels, so you can see how much of the day is lit and where in it you are. The dot is solid while it rides the gold and a hollow ring once it has left it.',
            'The arc grows and shrinks with the seasons: longest at the summer solstice, shortest at the winter solstice.',
            'The times are worked out for ' + where + '. You can change the place in settings, the control in the corner.'
          ],
          facts: [
            { label: 'Sunrise', value: hm(s.sunrise) },
            { label: 'Sunset', value: hm(s.sunset) },
            { label: 'Daylight', value: len },
            { label: 'Place', value: where }
          ]
        };
      }
      return {
        eyebrow: 'The gold ring',
        titleZh: '昼',
        titleEn: 'Today’s daylight',
        lead: 'The sun does not set today where you are, so the whole track is gold.',
        body: ['On other days the gold covers only the stretch from sunrise to sunset. The times are worked out for ' + where + '; you can change the place in settings.'],
        facts: [{ label: 'Place', value: where }]
      };
    }

    if (key === 'dot') {
      var up = isDaytime(now);
      return {
        eyebrow: 'The red dot',
        titleZh: '此刻',
        titleEn: ctx.scrubbing ? 'The time on show' : 'Now',
        lead: 'The dot is the present moment. It goes once around the dial each day, passing noon at the top and midnight at the bottom.',
        body: [
          'It is solid while the sun is up and becomes a hollow ring, a small moon, once the sun has set.',
          'Drag it around the ring to look at any other time of day, or focus it and use the arrow keys: one press is a quarter-hour, with Shift a whole double-hour. Let go and it returns to now.'
        ],
        facts: [
          { label: 'Time', value: hm(now) },
          { label: 'Hour', value: 'Hour of the ' + sc.animalEn, valueZh: sc.nameZh },
          { label: 'Sun', value: up ? 'up' : 'down' }
        ]
      };
    }
    return null;
  }

  // ── Tick: once a second while this face is the visible one ─────────────────────────────
  function tick() {
    var now = window.CCDesk.now();
    if (!(now instanceof Date)) now = new Date(now);
    placeHand(now, false);
    // Belt and braces: if a minute turned before the shell's tick reached us, read it now.
    if (Math.floor(now.getTime() / 60000) !== shown.minute) renderText(now, sunAt, true, shown.scrub);
  }
  function stop() { if (timer) { clearInterval(timer); timer = 0; } }

  window.CCDesk.registerFace({
    id: 'shichen',
    order: 20,
    title: { zh: '时辰', en: 'The Twelve Hours' },
    mount: mount,
    update: update,
    explain: explain,
    activate: function (ctx) {
      active = true;
      if (ctx) { reduced = !!ctx.reducedMotion; sun = ctx.sun || sun; sunAt = ctx.almanac || sunAt; }
      if (!timer) { timer = setInterval(tick, TICK_MS); tick(); }
    },
    deactivate: function () { active = false; stop(); },
    unmount: function () { stop(); active = false; drag = null; lastCtx = null; els = null; root = null; }
  });
})();
