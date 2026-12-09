/* CCChina Desk — face `season` 时令 · In Season. 不时不食: every harvest and every outing has a place and a season.
   One thing at a time that is in season somewhere in China today, in three beats, always in this order:
   意境 (one line of mood) → 知识 (WHAT the name, WHERE the place line and a bare latitude/longitude locator, WHEN a
   twelve-month ruler carrying the item's window, its peak and today) → 去处 (a door; only ever inside the explain
   sheet, last, and only when a real one exists for where the reader is).

   Data: window.CC_SEASONAL (dist/desk/seasonal-data.js) = { checked, items: [{ id, kind, zh, pinyin, en, regionZh,
   regionEn, province, lat, lon, window: { from: 'MM-DD', to: 'MM-DD' }, peak?, lead, story, facts, source, caveat,
   v2: mood: { en, zh }, zhText: { lead, story, facts, caveat }, source.nameZh, links: { china, abroad } (Door =
   { label: { en, zh }, url, disclosure: { en, zh } }); v1: link: null }] }. Every v2 field is optional here: a
   missing mood leaves the old eyebrow and lead on the face, a missing zhText falls back to the English fields in
   the sheet. This file holds no content of its own: without the data the face is simply not available.

   Language: ctx.lang ('en' | 'zh'); until the shell provides it, ?lang= is read from the URL (ctx.lang wins).
   Profile: ctx.profile { place: 'china' | 'abroad' | null, interests: [] }; until the shell provides it, ?place=
   and ?interests= are read from the URL.

   Selection: items whose window holds the local civil date (windows may wrap the year), filtered by the reader's
   interests (ignored if that would leave nothing). Order: when the reader is in China and the location is a real
   one (geolocation or ?lat&lon — a time-zone guess is not a place), nearer first in 100 km steps; then items at
   their peak, then the ones that have most recently come into season. The hero is that list read round-robin
   (items within 600 km of such a reader get a second turn in each round), one step every 20 minutes of ctx.now (clock-derived: no timer, so any ?t= shows the same thing every time).

   The locator is deliberately NOT a map: a ruled frame of 73–135°E × 18–54°N with one dot. No borders are drawn.

   QA: ?card=1 (the current hero) or ?card=<item id> lays the share card over the page, so it can be looked at
   and screenshotted (1080 × 1350) without going through the share control. Harmless; never set in normal use. */
(function () {
  'use strict';
  if (!window.CCDesk) return;

  var BOX = { w: 73, e: 135, s: 18, n: 54 };
  var NEAR_KM = 600, STEP_MIN = 20;
  var DIM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var INTEREST = { food: 'food', place: 'places', custom: 'customs' };

  /* Every word the face itself says, in both languages. Item content comes from the data. */
  var STR = {
    en: {
      kind: {
        food:   { eyebrow: 'In season · Food',       until: 'In season until',      span: 'In season' },
        place:  { eyebrow: 'Worth the trip · Place', until: 'Worth the trip until', span: 'Best time' },
        custom: { eyebrow: 'Custom of the day',      until: 'Observed until',       span: 'Observed' }
      },
      near: 'near you', now: 'now', also: 'Also in season now',
      todayOnly: 'Today only', lastDay: 'Last day today',
      peakNow: 'peak now', peakFrom: 'peak from ', peakPast: 'past its peak', peak: 'Peak', today: 'Today',
      what: 'What it is', markAria: '时令 · 不时不食 — about this page',
      cardFoot: '时令 · In Season'
    },
    zh: {
      kind: {
        food:   { eyebrow: '当季 · 吃',   until: '当季至', span: '产季' },
        place:  { eyebrow: '当季 · 去处', until: '佳期至', span: '佳期' },
        custom: { eyebrow: '应节 · 节俗', until: '应节至', span: '节期' }
      },
      near: '离你不远', now: '今', also: '此时还有',
      todayOnly: '只在今天', lastDay: '今天是最后一天',
      peakNow: '正值盛期', peakFrom: '', peakPast: '盛期已过', peak: '盛期', today: '今天',
      what: '看它的来历', markAria: '时令 · 不时不食——关于这一页',
      cardFoot: '时令 · 不时不食'
    }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function num(v) { return typeof v === 'number' && isFinite(v); }
  function kindKey(it) { return STR.en.kind[it.kind] ? it.kind : 'food'; }
  function kindOf(it, L) { return STR[L].kind[kindKey(it)]; }

  /* ── Language and profile (ctx first; the URL only until the shell provides them) ── */
  function qs(name) {
    try { return new URLSearchParams(window.location.search).get(name); } catch (e) { return null; }
  }
  function langOf(ctx) {
    var l = ctx && ctx.lang;
    if (l === 'zh' || l === 'en') return l;
    return qs('lang') === 'zh' ? 'zh' : 'en';
  }
  function profileOf(ctx) {
    var p = ctx && ctx.profile, place = null, ints = null;
    if (p && typeof p === 'object') {
      place = p.place;
      ints = p.interests;
    } else {
      place = qs('place');
      var q = qs('interests');
      if (q != null) ints = q.split(',');
      if (place !== 'china' && place !== 'abroad') place = located(ctx) ? 'china' : null;   // what the shell's Auto will say
    }
    if (place !== 'china' && place !== 'abroad') place = null;
    if (Array.isArray(ints)) {
      ints = ints.map(function (s) { return String(s).trim().toLowerCase(); })
                 .filter(function (s) { return s === 'food' || s === 'places' || s === 'customs'; });
    } else ints = null;
    return { place: place, interests: ints };
  }

  /* ── 'MM-DD' arithmetic on a 365-day year (29 February counts as the 28th) ── */
  function parseMD(s) {
    var m = /^(\d{1,2})-(\d{1,2})$/.exec(String(s || ''));
    if (!m) return null;
    var mo = +m[1], d = +m[2];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    d = Math.min(d, DIM[mo - 1]);
    return { m: mo, d: d, ord: CUM[mo - 1] + d };          // ord 1..365
  }
  function span(w) {
    if (!w) return null;
    var a = parseMD(w.from), b = parseMD(w.to);
    if (!a || !b) return null;
    return { a: a, b: b, len: ((b.ord - a.ord + 365) % 365) + 1 };
  }
  function todayMD(now) { return parseMD((now.getMonth() + 1) + '-' + now.getDate()); }
  function fwd(from, to) { return (to - from + 365) % 365; }                 // days forward from one ord to another
  function inside(sp, t) { return !!sp && fwd(sp.a.ord, t.ord) < sp.len; }

  function approx(md, L) {                                                   // 'mid-April' · 「4月中旬」
    if (L === 'zh') return md.m + '月' + (md.d <= 10 ? '上旬' : md.d <= 20 ? '中旬' : '下旬');
    return (md.d <= 10 ? 'early ' : md.d <= 20 ? 'mid-' : 'late ') + MONTHS[md.m - 1];
  }
  function exact(md, L) { return L === 'zh' ? md.m + '月' + md.d + '日' : md.d + ' ' + MONTHS[md.m - 1]; }
  function rangeText(sp, L) {
    if (!sp) return '';
    if (sp.len === 1) return exact(sp.a, L);
    if (sp.len <= 21) return exact(sp.a, L) + ' – ' + exact(sp.b, L);
    var from = approx(sp.a, L), to = approx(sp.b, L);
    return from === to ? from : from + ' – ' + to;
  }

  /* ── Reading the data ── */
  function dataset() {
    var d = window.CC_SEASONAL;
    return d && Array.isArray(d.items) ? d : null;
  }
  function located(ctx) {                                                    // a real location inside the frame, or null
    var l = ctx && ctx.location;
    if (!l || (l.source !== 'geolocation' && l.source !== 'query')) return null;
    if (!num(l.lat) || !num(l.lon)) return null;
    if (l.lon < BOX.w || l.lon > BOX.e || l.lat < BOX.s || l.lat > BOX.n) return null;
    return l;
  }
  function km(aLat, aLon, bLat, bLon) {
    var r = Math.PI / 180, dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function nationwide(it) { return /^(nationwide|全国)/i.test(String(it.province || '')) || /^全国/.test(String(it.regionZh || '')); }

  /* The item's words in one language. Chinese falls back, field by field, to the English it has. */
  function str(v) { return typeof v === 'string' ? v : ''; }
  function list(v) { return Array.isArray(v) ? v : v ? [v] : []; }
  function moodOf(it, L) {
    var m = it.mood;
    if (typeof m === 'string') return L === 'en' ? m : '';
    return m && typeof m === 'object' ? str(m[L]).trim() : '';
  }
  function words(it, L) {
    var z = L === 'zh' && it.zhText && typeof it.zhText === 'object' ? it.zhText : {};
    var facts = Array.isArray(z.facts) && z.facts.length ? z.facts : it.facts;
    var story = list(z.story).length ? list(z.story) : list(it.story);
    return {
      name: L === 'zh' ? it.zh : (it.en || it.zh),
      region: L === 'zh' ? (it.regionZh || it.regionEn || '') : (it.regionEn || it.regionZh || ''),
      lead: str(z.lead) || str(it.lead),
      story: story.filter(function (s) { return typeof s === 'string' && s; }).slice(0, 3),
      facts: list(facts).filter(function (f) { return f && f.label && f.value != null; })
                        .map(function (f) { return { label: String(f.label), value: String(f.value) }; }),
      caveat: str(z.caveat) || str(it.caveat),
      source: it.source && it.source.name
        ? { name: String((L === 'zh' && it.source.nameZh) || it.source.name), url: it.source.url } : null
    };
  }

  /* One item with its computed state on a given day (in season or not). */
  function entry(it, t, me, prox) {
    var sp = span(it.window);
    if (!sp) return null;
    var pk = span(it.peak), on = inside(sp, t), wide = nationwide(it);
    var dist = me && num(it.lat) && num(it.lon) && !wide ? km(me.lat, me.lon, it.lat, it.lon) : null;
    return {
      item: it, span: sp, peak: pk, inSeason: on,
      inPeak: on && inside(pk, t),
      progress: sp.len > 1 ? fwd(sp.a.ord, t.ord) / (sp.len - 1) : 0,
      daysLeft: fwd(t.ord, sp.b.ord),
      dist: dist,
      near: prox && dist != null && dist <= NEAR_KM,
      rank: !prox ? 0 : wide ? 0 : dist == null ? 1e6 : Math.round(dist / 100)      // a nationwide custom is here too
    };
  }
  /* Everything in season on ctx.now's civil day, in show order. */
  function current(ctx) {
    var data = dataset();
    if (!data || !ctx || !ctx.now) return [];
    var t = todayMD(ctx.now), me = located(ctx), prof = profileOf(ctx), out = [];
    var prox = prof.place === 'china' && !!me;
    for (var i = 0; i < data.items.length; i++) {
      var it = data.items[i];
      if (!it || !it.id || !it.zh) continue;
      var e = entry(it, t, me, prox);
      if (e && e.inSeason) out.push(e);
    }
    if (prof.interests) {                                                    // 此人: only what they asked to see …
      var want = out.filter(function (e) { return prof.interests.indexOf(INTEREST[kindKey(e.item)]) >= 0; });
      if (want.length) out = want;                                           // … unless that leaves nothing
    }
    out.sort(function (x, y) {
      if (x.rank !== y.rank) return x.rank - y.rank;
      if (x.inPeak !== y.inPeak) return x.inPeak ? -1 : 1;
      if (x.progress !== y.progress) return x.progress - y.progress;
      return String(x.item.id) < String(y.item.id) ? -1 : 1;
    });
    return out;
  }
  function pick(ctx) {                                                       // { hero, others (≤ 3), all, t, lang, place }
    var all = current(ctx);
    if (!all.length) return null;
    var now = ctx.now, slot = Math.floor((now.getHours() * 60 + now.getMinutes()) / STEP_MIN);
    // 此地: what is near the reader takes a second turn in every round; everything still comes up.
    var near = all.filter(function (e) { return e.near; });
    var seq = near.length && near.length < all.length ? near.concat(all) : all;
    var hero = seq[slot % seq.length], others = [];
    for (var i = 0; i < all.length && others.length < 3; i++) if (all[i] !== hero) others.push(all[i]);   // the rest, best first
    return { hero: hero, others: others, all: all, t: todayMD(now), lang: langOf(ctx), place: profileOf(ctx).place };
  }

  /* "In season until mid-April · peak now" · 「当季至4月中旬 · 正值盛期」 */
  function untilText(e, L) {
    var S = STR[L], k = kindOf(e.item, L);
    if (!e.inSeason) return k.span + (L === 'zh' ? '：' : ' ') + rangeText(e.span, L);       // only the QA card can ask
    if (e.span.len === 1) return S.todayOnly;
    if (e.daysLeft === 0) return S.lastDay;
    var d = e.daysLeft <= 10 ? exact(e.span.b, L) : approx(e.span.b, L);
    return k.until + (L === 'zh' ? '' : ' ') + d;
  }
  function peakText(e, t, L) {
    var S = STR[L];
    if (!e.peak || !e.inSeason) return '';
    if (e.inPeak) return S.peakNow;
    if (fwd(t.ord, e.peak.a.ord) > e.daysLeft) return S.peakPast;
    return L === 'zh' ? approx(e.peak.a, L) + '起为盛期' : S.peakFrom + approx(e.peak.a, L);
  }

  /* ── Markup ── */
  /* The year ruler: twelve equal months. x of a date = (month − 1 + day fraction) / 12. */
  function xStart(md) { return (md.m - 1 + (md.d - 1) / DIM[md.m - 1]) / 12; }
  function xEnd(md) { return (md.m - 1 + md.d / DIM[md.m - 1]) / 12; }
  function xDay(md) { return (md.m - 1 + (md.d - 0.5) / DIM[md.m - 1]) / 12; }
  function runs(sp) {                                                        // [[from, to]] as fractions of the year
    if (!sp) return [];
    var a = xStart(sp.a), b = xEnd(sp.b);
    return sp.a.ord <= sp.b.ord ? [[a, b]] : [[a, 1], [0, b]];              // a window that wraps the year: two runs
  }
  function bars(sp, cls) {
    return runs(sp).map(function (r) {
      return '<i class="' + cls + '" style="left:' + (r[0] * 100).toFixed(3) + '%;width:' + ((r[1] - r[0]) * 100).toFixed(3) + '%"></i>';
    }).join('');
  }
  function rulerHTML(e, t, L) {
    var it = e.item, S = STR[L], h = '', i;
    for (i = 0; i <= 12; i++) h += '<i class="ss-tick" style="left:' + (i / 12 * 100).toFixed(3) + '%"></i>';
    h += bars(e.span, 'ss-win') + bars(e.peak, 'ss-peak');
    var x = xDay(t);
    var side = x < 0.04 ? ' is-first' : x > 0.96 ? ' is-last' : '';
    h += '<span class="ss-now' + side + '" style="left:' + (x * 100).toFixed(3) + '%"><b>' + S.now + '</b></span>';
    var months = '';
    for (i = 0; i < 12; i++) {
      months += '<span' + (i === t.m - 1 ? ' class="is-now"' : '') + '>' +
                (L === 'zh' ? (i + 1) + '<i>月</i>' : MONTHS[i].charAt(0) + '<i>' + MONTHS[i].slice(1, 3) + '</i>') + '</span>';
    }
    var k = kindOf(it, L), label = L === 'zh'
      ? it.zh + '：' + k.span + ' ' + rangeText(e.span, L) + (e.peak ? '，盛期 ' + rangeText(e.peak, L) : '') + '。今天是' + exact(t, L) + '。这把尺怎么读'
      : (it.en || it.zh) + ': ' + k.span.toLowerCase() + ' ' + rangeText(e.span, L) +
        (e.peak ? ', peak ' + rangeText(e.peak, L) : '') + '. Today is ' + exact(t, L) + '. How to read this ruler';
    return '<div class="ss-ruler" role="button" tabindex="0" data-explain="ruler" data-affordance="none" aria-label="' + esc(label) + '">' +
             '<div class="ss-scale" aria-hidden="true">' + h + '</div>' +
             '<div class="ss-months" aria-hidden="true">' + months + '</div>' +
           '</div>';
  }

  function px(lon) { return (lon - BOX.w) / (BOX.e - BOX.w) * 100; }
  function py(lat) { return (BOX.n - lat) / (BOX.n - BOX.s) * 100; }
  function coord(v, axis, L) {                                               // 22.9°N · 「北纬 22.9°」
    var a = Math.abs(v).toFixed(1) + '°';
    if (L === 'zh') return (axis === 'lat' ? (v >= 0 ? '北纬 ' : '南纬 ') : (v >= 0 ? '东经 ' : '西经 ')) + a;
    return a + (axis === 'lat' ? (v >= 0 ? 'N' : 'S') : (v >= 0 ? 'E' : 'W'));
  }
  function provinceZh(it) { return String(it.regionZh || '').split(/\s*[·・]\s*/)[0]; }      // 「广东 · 东莞樟木头」 → 广东
  /* The name as lines: only a break the data itself gives (「冬至 · 饺子与汤圆」) is used — names are never cut by guesswork. */
  function nameLines(zh) {
    var parts = String(zh).split(/\s+[·・]\s+/).filter(Boolean);
    return parts.length === 2 ? parts : [String(zh)];
  }
  function hasPlace(it) {
    if (nationwide(it)) return false;
    return num(it.lat) && num(it.lon) && it.lon >= BOX.w && it.lon <= BOX.e && it.lat >= BOX.s && it.lat <= BOX.n;
  }
  function locatorHTML(e, me, L) {
    var it = e.item;
    if (!hasPlace(it)) return '';
    var h = '', v;
    for (v = 80; v <= 130; v += 10) h += '<i class="ss-gt ss-gt-x" style="left:' + px(v).toFixed(2) + '%"></i>';   // meridians, every 10°
    for (v = 20; v <= 50; v += 10) h += '<i class="ss-gt ss-gt-y" style="top:' + py(v).toFixed(2) + '%"></i>';     // parallels
    var x = px(it.lon).toFixed(2), y = py(it.lat).toFixed(2);
    if (me) h += '<i class="ss-dot ss-dot-me" style="left:' + px(me.lon).toFixed(2) + '%;top:' + py(me.lat).toFixed(2) + '%"></i>';
    h += '<i class="ss-dot" style="left:' + x + '%;top:' + y + '%"></i>';
    var label = L === 'zh'
      ? (it.regionZh || it.zh) + '，' + coord(it.lat, 'lat', L) + '，' + coord(it.lon, 'lon', L) + '。这个框怎么读'
      : (it.regionEn || it.en || it.zh) + ' at ' + coord(it.lat, 'lat', L) + ', ' + coord(it.lon, 'lon', L) + '. How to read this locator';
    return '<div class="ss-loc" role="button" tabindex="0" data-explain="locator" data-affordance="none" aria-label="' + esc(label) + '">' +
             '<div class="ss-frame" aria-hidden="true">' + h + '</div>' +
             '<p class="ss-loc-n" aria-hidden="true"><span>' + BOX.n + '°N</span><span>' + BOX.s + '°N</span></p>' +
             '<p class="ss-loc-e" aria-hidden="true"><span>' + BOX.w + '°E</span><span>' + BOX.e + '°E</span></p>' +
           '</div>';
  }

  function sheetHTML(p, ctx) {
    var L = p.lang, S = STR[L], zh = L === 'zh';
    var e = p.hero, it = e.item, k = kindOf(it, L), me = located(ctx);
    var lines = nameLines(it.zh);
    var n = Math.max.apply(null, lines.map(function (l) { return Array.from(l).length; }).concat(2));
    var nameCls = 'ss-name' + (n >= 6 ? ' is-long' : '') + (lines.length > 1 ? ' is-two' : '');
    var peak = peakText(e, p.t, L), mood = moodOf(it, L);
    var lead = zh ? str(it.zhText && it.zhText.lead) : str(it.lead);   // the face never shows English in zh
    var sep = '<span class="ss-status-sep"> · </span>';
    var h = '';

    // 意境 first. With a mood line the face needs neither the label nor the sentence: the lead lives in the sheet.
    h += '<div class="ss-main">' +
           (mood
             ? '<p class="ss-mood">' + esc(mood) + '</p>'
             : '<p class="ss-eyebrow">' + esc(k.eyebrow) + '</p>') +
           '<div class="ss-figure">' +
             '<h2 class="' + nameCls + '" style="--ss-n:' + n + '" lang="zh-CN" role="button" tabindex="0" data-explain="hero" data-affordance="none"' +
               ' aria-label="' + esc(zh ? it.zh + '。' + S.what : it.zh + (it.en ? ', ' + it.en : '') + '. ' + S.what) + '">' +
               lines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</h2>' +
             '<span class="ss-mark" lang="zh-CN" role="button" tabindex="0" data-explain="face" aria-label="' + esc(S.markAria) + '">' +
               '时令<span class="ss-mark-more"> · 不时不食</span></span>' +
           '</div>' +
           (zh ? '' : '<p class="ss-en">' + esc(it.en || '') + (it.pinyin ? '<span class="ss-pinyin">' + esc(it.pinyin) + '</span>' : '') + '</p>') +
           '<div class="ss-place" role="button" tabindex="0" data-explain="hero" data-affordance="none" aria-label="' +
               esc(zh ? '在哪里：' + (it.regionZh || '') : 'Where: ' + (it.regionEn || it.regionZh || '')) + '">' +
             (it.regionZh ? '<p class="ss-place-zh" lang="zh-CN">' + esc(it.regionZh) + '</p>' : '') +
             (!zh && it.regionEn ? '<p class="ss-place-en">' + esc(it.regionEn) + '</p>' : '') +
           '</div>' +
           (!mood && lead ? '<p class="ss-lead">' + esc(lead) + '</p>' : '') +
         '</div>';

    h += '<div class="ss-when">' + rulerHTML(e, p.t, L) +
           '<p class="ss-status">' + esc(untilText(e, L)) +
             (peak ? sep + '<span class="' + (e.inPeak ? 'ss-status-peak' : '') + '">' + esc(peak) + '</span>' : '') +
             (e.near ? '<span class="ss-near">' + sep + esc(S.near) + '</span>' : '') +
           '</p>' +
         '</div>';

    var side = locatorHTML(e, me, L);
    if (p.others.length) {
      var li = '';
      for (var i = 0; i < p.others.length; i++) {
        var o = p.others[i].item;
        li += '<li><button type="button" class="ss-also-item" data-explain="item:' + esc(o.id) + '" data-affordance="none"' +
                ' aria-label="' + esc(zh ? o.zh + (o.regionZh ? '，' + o.regionZh : '') + '。' + S.what
                                         : (o.en || o.zh) + (o.regionEn ? ', ' + o.regionEn : '') + '. ' + S.what) + '">' +
                '<span class="ss-also-zh" lang="zh-CN">' + esc(o.zh) + '</span>' +
                (zh ? '' : '<span class="ss-also-en">' + esc(o.en || '') + '</span>') +
                '<span class="ss-also-where" lang="zh-CN">' + esc(provinceZh(o)) + '</span>' +
              '</button></li>';
      }
      side += '<div class="ss-also"><p class="ss-also-h">' + esc(S.also) + '</p><ul>' + li + '</ul></div>';
    }
    if (side) h += '<div class="ss-side">' + side + '</div>';
    return h;
  }

  /* ── Explain content: 意境 → 知识 → 去处 ── */
  /* The door: links[place] (v2), else the legacy `link`. Only a real http(s) URL ever becomes an action. */
  function doorOf(it, place, L) {
    var say = function (v) { return typeof v === 'string' ? v : v && typeof v === 'object' ? str(v[L]) || str(v.en) : ''; };
    var d = it.links && typeof it.links === 'object' ? it.links[place === 'china' ? 'china' : 'abroad'] : it.link;
    if (typeof d === 'string') d = { url: d };
    if (!d || typeof d !== 'object' || !/^https?:\/\//i.test(str(d.url))) return null;
    return {
      label: say(d.label) || (L === 'zh' ? '怎么去，或者去哪里找' : 'See how to go or where to find it'),
      url: d.url,
      disclosure: say(d.disclosure)
    };
  }
  function shareOf(e, ctx, L) {
    var it = e.item, mood = moodOf(it, L), now = ctx.now, t = todayMD(now);
    var accent = '';
    try { accent = ctx.almanac && ctx.almanac.termColor ? (ctx.almanac.termColor(now) || {}).hex || '' : ''; } catch (err) { accent = ''; }
    return {
      title: L === 'zh' ? it.zh : it.zh + (it.en ? ' · ' + it.en : ''),
      text: mood || words(it, L).lead,
      filename: 'ccchina-' + String(it.id).replace(/[^a-z0-9-]+/gi, '-') + '-' + L + '.png',
      draw: function (canvas) {
        return fontsReady().then(function () { drawCard(canvas, e, { lang: L, now: now, t: t, accent: accent }); });
      }
    };
  }
  function explainItem(e, ctx, p) {
    var L = p.lang, zh = L === 'zh', it = e.item, k = kindOf(it, L), S = STR[L];
    var w = words(it, L), mood = moodOf(it, L);
    var body = [];
    if (mood && w.lead) body.push(w.lead);                     // the mood opens; the lead becomes the first of the knowledge
    body = body.concat(w.story);
    if (w.caveat) body.push(w.caveat);
    var facts = w.facts.slice(0, 3), used = {};
    facts.forEach(function (f) { used[f.label.toLowerCase()] = true; });
    // The two computed rows. If the editor already used the plain label for something else, ours steps aside.
    var range = rangeText(e.span, L), peakR = e.peak ? rangeText(e.peak, L) : '';
    if (zh) {
      facts.push({ label: used[k.span] ? '本页时段' : k.span, value: range + (peakR ? '（盛期 ' + peakR + '）' : '') });
      if (it.regionZh) facts.push({ label: used['所在'] || used['地点'] ? '所在地' : '所在', value: it.regionZh });
    } else {
      facts.push({ label: used[k.span.toLowerCase()] || used.season ? 'Window shown' : k.span, value: range + (peakR ? ' (peak ' + peakR + ')' : '') });
      if (it.regionEn || it.regionZh) facts.push({ label: used.where ? 'Place' : 'Where', value: it.regionEn || '', valueZh: it.regionZh || '' });
    }
    var c = {
      eyebrow: k.eyebrow + (e.near ? ' · ' + S.near : ''),
      titleZh: it.zh,
      titleEn: zh ? '' : (it.en || ''),
      lead: mood || w.lead,
      body: body,
      facts: facts,
      share: shareOf(e, ctx, L)
    };
    if (w.source) c.source = w.source;
    var door = doorOf(it, p.place, L);
    if (door) c.action = door;
    return c;
  }
  function explainRuler(e, p) {
    var L = p.lang, t = p.t, it = e.item, w = words(it, L), k = kindOf(it, L), S = STR[L], peak = peakText(e, t, L);
    var wraps = e.span.a.ord > e.span.b.ord;
    var facts = [{ label: k.span, value: rangeText(e.span, L) }];
    if (e.peak) facts.push({ label: S.peak, value: rangeText(e.peak, L) });
    facts.push({ label: S.today, value: exact(t, L) });
    var c;
    if (L === 'zh') {
      c = {
        eyebrow: '怎么读',
        titleZh: '一年的尺',
        titleEn: '',
        lead: '十二格，从一月到十二月。粗线是它当令的时段，' + (e.peak ? '加重着色的一段是盛期，' : '') + '红色的一道是今天。',
        body: [
          it.zh + '：' + untilText(e, L) + (peak ? '，' + peak : '') + '。' +
            (wraps ? '它的时令跨过新年，所以线从尺的右端出去，又从左端接上。' : ''),
          w.caveat || '日期是常年的大概，不是准数：天气、海拔、各家的园子，每年都会让它早几天或晚几天。'
        ]
      };
    } else {
      c = {
        eyebrow: 'How to read it',
        titleZh: '时节',
        titleEn: 'The season, on a ruler of the year',
        lead: 'Twelve months, January to December. The line is this item’s season, ' + (e.peak ? 'the heavier coloured part its peak, ' : '') + 'and the red mark is today.',
        body: [
          w.name + ': ' + untilText(e, L).replace(/^./, function (ch) { return ch.toLowerCase(); }) + (peak ? ', ' + peak : '') + '.' +
            (wraps ? ' This season crosses the New Year, so its line runs off the right-hand end of the ruler and carries on from the left.' : ''),
          w.caveat || 'The dates are a guide, not a promise: weather, altitude and the grower move them a little every year.'
        ]
      };
    }
    c.facts = facts;
    if (w.source) c.source = w.source;
    return c;
  }
  function explainLocator(e, ctx, p) {
    var L = p.lang, it = e.item, me = located(ctx);
    if (!hasPlace(it)) return null;
    var far = me && e.dist != null ? (Math.round(e.dist / 10) * 10).toLocaleString('en-US') : '';
    if (L === 'zh') {
      return {
        eyebrow: '怎么读',
        titleZh: it.regionZh || it.zh,
        titleEn: '',
        lead: '实心的点是' + (it.regionZh || '这个地方') + '。这个框只是一张经纬网格，上北右东，不是地图。',
        body: [
          '框的范围是东经 ' + BOX.w + '° 到 ' + BOX.e + '°、北纬 ' + BOX.s + '° 到 ' + BOX.n + '°，每十度一条线。' +
            '点靠下是亚热带的南方，靠上是寒冷的北方；同一种果子南北能差出几个月上市，多半就因为这个。',
          me ? '空心的圆是你所在的位置。' : '在设置里给出位置后，只要你在框内，就会有一个空心圆标出你在哪里。'
        ],
        facts: [
          { label: '纬度', value: coord(it.lat, 'lat', L) },
          { label: '经度', value: coord(it.lon, 'lon', L) }
        ].concat(far ? [{ label: '离你', value: '约 ' + far + ' 公里' }] : [])
      };
    }
    return {
      eyebrow: 'How to read it',
      titleZh: it.regionZh || '',
      titleEn: it.regionEn || '',
      lead: 'The solid dot is ' + (it.regionEn || 'this place') + '. The frame is a bare grid of latitude and longitude — north at the top, east to the right — not a map.',
      body: [
        'It spans ' + BOX.w + '°E to ' + BOX.e + '°E and ' + BOX.s + '°N to ' + BOX.n + '°N, ruled every ten degrees. ' +
          'A dot low in the frame is the subtropical south, a dot high in it the cold north — which is most of why the same fruit is in season months apart.',
        me ? 'The open ring is where you are.' : 'Share a location in settings and an open ring shows where you are, when you are inside the frame.'
      ],
      facts: [
        { label: 'Latitude', value: coord(it.lat, 'lat', L) },
        { label: 'Longitude', value: coord(it.lon, 'lon', L) }
      ].concat(far ? [{ label: 'From you', value: 'about ' + far + ' km' }] : [])
    };
  }
  function explainFace(p) {
    var data = dataset(), total = data ? data.items.length : 0;
    if (p.lang === 'zh') {
      return {
        eyebrow: '关于这一页',
        titleZh: '不时不食',
        titleEn: '',
        lead: '「不时，不食」出自《论语·乡党》，记的是孔子吃饭的讲究。',
        body: [
          '这四个字历来有两种读法：一说不到吃饭的时辰不吃，一说不合时令的东西不吃。后来通行的是后一种，成了「吃东西要应季」的老话；推开去，出门看花看雪也一样，各有各的地方，各有各的时候。',
          '这一页每次只放一样此刻正当时的东西：是什么，在哪里，能到几时。每二十分钟换一样；点名字看它的来历，点尺子和经纬框看怎么读。',
          '条目是编辑挑的，每条都有出处，不是广告。时令随年份、天气、产地略有早晚，各条里都写明了会变的是什么。'
        ],
        facts: [
          { label: '今日当令', value: p.all.length + ' 条，共 ' + total + ' 条' },
          { label: '出处', value: '《论语·乡党》' }
        ].concat(data && data.checked ? [{ label: '资料核对于', value: String(data.checked) }] : [])
      };
    }
    return {
      eyebrow: 'About this page',
      titleZh: '不时不食',
      titleEn: 'Don’t eat what is out of season',
      lead: 'In China, eating and travelling by the season is an old habit: 不时不食 — don’t eat what is out of season.',
      body: [
        'This page shows one thing at a time that is in season somewhere in China today: its name, the place it belongs to, and how long the season lasts. It moves on to the next every twenty minutes; tap a name for its story.',
        'It is an editorial selection with sources, not advertising. Seasons shift with the year, the weather and the grower, so each entry says what varies.'
      ],
      facts: [
        { label: 'In season today', value: p.all.length + ' of ' + total + ' entries' },
        { label: 'The phrase', value: 'Analects, book 10', valueZh: '论语 · 乡党' }
      ].concat(data && data.checked ? [{ label: 'Sources last checked', value: String(data.checked) }] : [])
    };
  }

  /* ── The share card: 1080 × 1350, always the day palette. Mood, what, where, when; a wordmark and a seal. ── */
  var CARD = { w: 1080, h: 1350, m: 96, paper: '#f6f2e8', ink: '#23241f', ink2: '#6d6a60', ink3: '#8a867a',
               cinnabar: '#b83e30', hair: 'rgba(35,36,31,.14)' };
  var CJK = '⺀-鿿＀-￯';
  var TOKEN = new RegExp('\\s+|[' + CJK + ']|[^\\s' + CJK + ']+', 'g');
  var NO_START = '，。；：、！？」』）》’”,.;:!?)';

  function fontsReady() {
    try {
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) return document.fonts.ready.then(function () {}, function () {});
    } catch (e) { /* fall through */ }
    return Promise.resolve();
  }
  function fontVar(name, fallback) {
    try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; } catch (e) { return fallback; }
  }
  function track(c, v) { if ('letterSpacing' in c) c.letterSpacing = v + 'px'; }
  /* Break text into lines no wider than maxW: Latin at spaces, Chinese between characters, no line opening on a full stop. */
  function wrapText(c, text, maxW) {
    var toks = String(text).match(TOKEN) || [], out = [], cur = '';
    for (var i = 0; i < toks.length; i++) {
      var tk = toks[i], space = /^\s+$/.test(tk);
      if (space) { if (cur) cur += ' '; continue; }
      if (!cur.trim() || c.measureText((cur + tk).trim()).width <= maxW || NO_START.indexOf(tk.charAt(0)) >= 0) cur += tk;
      else { out.push(cur.trim()); cur = tk; }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  /* The same number of lines, but evened out: no last line of one stranded word. */
  function wrapBalanced(c, text, maxW) {
    var best = wrapText(c, text, maxW);
    if (best.length < 2) return best;
    for (var wd = maxW * .96; wd > maxW * .5; wd -= maxW * .04) {
      var tryL = wrapText(c, text, wd);
      if (tryL.length !== best.length) break;
      best = tryL;
    }
    return best;
  }
  function drawSeal(c, x, y, s, ch, zhFont) {                 // 白文: a paper-coloured character cut out of a cinnabar field
    var j = s * 0.022;                                        // a hand-cut edge, a breath off square; fixed, not random
    c.save();
    c.fillStyle = CARD.cinnabar;
    c.beginPath();
    c.moveTo(x + j, y + j * .4);
    c.lineTo(x + s - j * .6, y);
    c.lineTo(x + s, y + s - j);
    c.lineTo(x + j * .5, y + s - j * .2);
    c.closePath();
    c.fill();
    c.fillStyle = CARD.paper;
    track(c, 0);
    c.font = '900 ' + Math.round(s * 0.68) + 'px ' + zhFont;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    var m = c.measureText(ch);                                // centred on its ink, never scaled
    var l = num(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0;
    var r = num(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width;
    var a = num(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : s * .55;
    var d = num(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : s * .08;
    c.fillText(ch, x + (s - (r - l)) / 2 + l, y + (s - (a + d)) / 2 + a);
    c.restore();
  }
  function drawCard(canvas, e, o) {
    var W = CARD.w, H = CARD.h, M = CARD.m, x0 = M, x1 = W - M, cw = x1 - x0;
    canvas.width = W; canvas.height = H;
    var c = canvas.getContext('2d');
    if (!c) return;
    var L = o.lang === 'zh' ? 'zh' : 'en', zh = L === 'zh', S = STR[L];
    var it = e.item, w = words(it, L), k = kindOf(it, L), t = o.t;
    var F = {
      zh: fontVar('--font-zh-display', '"Songti SC", "STSong", "Noto Serif SC", serif'),
      serif: fontVar('--font-display', 'ui-serif, "New York", Georgia, "Songti SC", serif'),
      ui: fontVar('--font-ui', '-apple-system, "Helvetica Neue", "PingFang SC", sans-serif'),
      zhui: fontVar('--font-zh-ui', '"PingFang SC", sans-serif')
    };
    var label = function () { if (zh) { c.font = '500 24px ' + F.zhui; track(c, 6); } else { c.font = '500 21px ' + F.ui; track(c, 3.2); } };
    var up = function (s) { return zh ? s : s.toUpperCase(); };

    c.fillStyle = CARD.paper;
    c.fillRect(0, 0, W, H);
    c.textBaseline = 'alphabetic';

    /* running head: the kind on the left, the day on the right */
    var y = M + 20;
    c.fillStyle = CARD.ink2;
    label(); c.textAlign = 'left';
    c.fillText(up(k.eyebrow), x0, y);
    c.textAlign = 'right';
    var now = o.now;
    if (zh) track(c, 2.5);
    c.fillText(zh ? now.getFullYear() + '年' + exact(t, L) : up(exact(t, L) + ' ' + now.getFullYear()), x1 + (zh ? 2.5 : 3.2), y);
    c.textAlign = 'left';

    /* 意境 */
    var mood = moodOf(it, L) || w.lead;
    if (mood) {
      if (zh) { c.font = '500 44px ' + F.zh; track(c, 3); } else { c.font = 'italic 400 46px ' + F.serif; track(c, 0); }
      var ml = wrapBalanced(c, mood, cw * 0.92).slice(0, 3);
      c.fillStyle = CARD.ink2;
      y += 44;
      for (var i = 0; i < ml.length; i++) { y += 62; c.fillText(ml[i], x0, y); }
    }

    /* the name: the hero, as large as the measure allows */
    var lines = nameLines(it.zh);
    track(c, 0);
    c.font = '700 100px ' + F.zh;
    var w100 = 1;
    lines.forEach(function (l) { w100 = Math.max(w100, c.measureText(l).width + Array.from(l).length * 3); });
    var size = Math.floor(Math.min(lines.length > 1 ? 170 : 248, cw / w100 * 100));
    c.font = '700 ' + size + 'px ' + F.zh;
    track(c, size * 0.03);
    c.fillStyle = CARD.ink;
    y += 70 - size * 0.08;                                    // large type brings its own air above the strokes
    for (i = 0; i < lines.length; i++) {
      c.fillText(lines[i], x0 - size * 0.045, y + size * 0.88);
      y += size * (i < lines.length - 1 ? 1.1 : 1);
    }
    track(c, 0);
    if (!zh && it.en) {                                       // the gloss, one level down
      c.font = '400 46px ' + F.serif;
      y += 76;
      c.fillText(it.en, x0, y);
      var enW = c.measureText(it.en).width;
      if (it.pinyin) {
        c.font = '400 26px ' + F.ui; track(c, .6);
        if (x0 + enW + 26 + c.measureText(it.pinyin).width <= x1) { c.fillStyle = CARD.ink2; c.fillText(it.pinyin, x0 + enW + 26, y); }
        track(c, 0);
      }
    }

    /* where */
    if (it.regionZh) {
      c.fillStyle = CARD.ink;
      c.font = '600 42px ' + F.zh; track(c, 2.5);
      y += zh ? 96 : 92;
      c.fillText(it.regionZh, x0, y);
      track(c, 0);
    }
    if (!zh && it.regionEn) {
      c.fillStyle = CARD.ink2;
      c.font = '400 27px ' + F.ui; track(c, .3);
      y += 44;
      c.fillText(it.regionEn, x0, y);
      track(c, 0);
    }
    var topEnd = y + 14;

    /* the foot: seal and wordmark */
    var sealS = 58, footTop = H - M - sealS;
    drawSeal(c, x0, footTop, sealS, '时', F.zh);
    c.fillStyle = CARD.ink;
    c.font = '500 30px ' + F.serif; track(c, 1.2);
    c.textAlign = 'left';
    c.fillText('ccchina', x0 + sealS + 20, footTop + sealS * .5 + 10);
    c.fillStyle = CARD.ink2;
    c.font = '500 25px ' + F.zh; track(c, zh ? 4 : 1.5);
    c.textAlign = 'right';
    c.fillText(S.cardFoot, x1 + (zh ? 4 : 1.5), footTop + sealS * .5 + 10);
    c.textAlign = 'left'; track(c, 0);

    /* one or two facts at most, set as ruled rows; whatever the card already says elsewhere is left out */
    var skip = /^(season|in season|where|place|peak|best time|window|产季|佳期|节期|时节|所在|地点|盛期|产地)$/i;
    var LABW = zh ? 220 : 270;
    c.font = '400 27px ' + (zh ? F.zhui : F.ui);
    var rows = [];
    w.facts.forEach(function (f) {
      if (rows.length >= 2 || skip.test(f.label.trim())) return;
      var vl = wrapText(c, f.value, cw - LABW);
      if (vl.length <= 2) rows.push({ label: f.label, lines: vl, h: 50 + vl.length * 38 });
    });
    var status = untilText(e, L), peak = peakText(e, t, L);
    var RULER_H = 148;                                        // "now", scale, months, then the status line
    var bottomH = function () { var hh = RULER_H + 40; rows.forEach(function (r) { hh += r.h; }); return hh; };
    var footRule = footTop - 44;
    while (rows.length && footRule - bottomH() < topEnd + 44) rows.pop();     // the paper between the two groups is not negotiable

    /* when: the same twelve-month ruler as the face */
    var ry = footRule - bottomH() + 58;                       // the scale's baseline
    var X = function (f) { return x0 + f * cw; };
    c.fillStyle = CARD.ink3;
    c.fillRect(x0, ry, cw, 2);
    for (i = 0; i <= 12; i++) c.fillRect(Math.round(X(i / 12)) - (i === 12 ? 2 : i ? 1 : 0), ry - 12, 2, 12);
    c.fillStyle = CARD.ink;
    runs(e.span).forEach(function (r) { c.fillRect(X(r[0]), ry - 5, (r[1] - r[0]) * cw, 7); });
    c.fillStyle = o.accent || CARD.ink;
    runs(e.peak).forEach(function (r) { c.fillRect(X(r[0]), ry - 10, (r[1] - r[0]) * cw, 12); });
    var tx = X(xDay(t));
    c.fillStyle = CARD.cinnabar;
    c.fillRect(Math.round(tx) - 2, ry - 26, 4, 28);
    c.fillStyle = CARD.ink;
    c.font = '500 21px ' + (zh ? F.zhui : F.ui); track(c, zh ? 0 : 1);
    var nowW = c.measureText(S.now).width;
    c.fillText(S.now, Math.max(x0, Math.min(x1 - nowW, tx - nowW / 2)), ry - 36);
    c.textAlign = 'center';
    c.font = '400 21px ' + F.ui; track(c, 0);
    for (i = 0; i < 12; i++) {
      c.fillStyle = i === t.m - 1 ? CARD.ink : CARD.ink2;
      c.fillText(zh ? (i + 1) + '月' : MONTHS[i].slice(0, 3), X((i + .5) / 12), ry + 34);
    }
    c.textAlign = 'left';
    c.fillStyle = CARD.ink;
    c.font = '400 31px ' + (zh ? F.zhui : F.ui); track(c, zh ? 1 : 0);
    var sy = ry + 90;
    c.fillText(status, x0, sy);
    if (peak) {
      var sw = c.measureText(status).width;
      c.fillStyle = CARD.ink2;
      c.fillText(' · ' + peak, x0 + sw, sy);
    }
    track(c, 0);

    var fy = sy + 40;
    rows.forEach(function (r) {
      c.fillStyle = CARD.hair; c.fillRect(x0, fy, cw, 2);
      c.fillStyle = CARD.ink2;
      label(); if (!zh) { c.font = '500 19px ' + F.ui; }
      c.fillText(up(r.label), x0, fy + 25 + 30);
      track(c, 0);
      c.fillStyle = CARD.ink;
      c.font = '400 27px ' + (zh ? F.zhui : F.ui);
      r.lines.forEach(function (ln, n) { c.fillText(ln, x0 + LABW, fy + 25 + 31 + n * 38); });
      fy += r.h;
    });
    c.fillStyle = CARD.hair;
    c.fillRect(x0, footRule, cw, 2);
  }

  /* QA only: ?card=1 | <item id> lays the card over the page. */
  var qa = { el: null, key: '' };
  function qaCard(ctx, p) {
    var q = qs('card');
    if (!q || !ctx || !ctx.now) return;
    var L = langOf(ctx), t = todayMD(ctx.now), e = null, data = dataset();
    if (p) {
      e = p.hero;
      for (var i = 0; i < p.all.length; i++) if (String(p.all[i].item.id) === q) e = p.all[i];
    }
    if (data && (!e || (q !== '1' && String(e.item.id) !== q))) {
      for (var j = 0; j < data.items.length; j++) if (data.items[j] && String(data.items[j].id) === q) e = entry(data.items[j], t, null, false) || e;
    }
    if (!e) return;
    var key = [e.item.id, L, t.ord, ctx.now.getFullYear()].join('|');
    if (key === qa.key && qa.el) return;
    qa.key = key;
    if (!qa.el) {
      qa.el = document.createElement('div');
      qa.el.className = 'ss-cardqa';
      qa.el.appendChild(document.createElement('canvas'));
      document.body.appendChild(qa.el);
    }
    var canvas = qa.el.firstChild, share = shareOf(e, ctx, L);
    share.draw(canvas);
  }
  function qaDrop() {
    if (qa.el && qa.el.parentNode) qa.el.parentNode.removeChild(qa.el);
    qa.el = null; qa.key = '';
  }

  /* ── The face ── */
  var root = null, stage = null, sheet = null;
  var lastKey = '', lastHero = '', swapTimer = 0, pending = null;

  function keyOf(p, ctx) {
    var me = located(ctx), now = ctx.now;
    return [now.getFullYear(), now.getMonth(), now.getDate(), p.hero.item.id, p.lang, p.place || '-',
            p.hero.near ? 'n' : '',
            p.others.map(function (o) { return o.item.id; }).join(','),
            me ? me.lat.toFixed(2) + ',' + me.lon.toFixed(2) : '-',
            (dataset() || {}).checked || ''].join('|');
  }
  function paint(p, ctx) {
    sheet.innerHTML = sheetHTML(p, ctx);
    sheet.setAttribute('data-kind', kindKey(p.hero.item));
    sheet.setAttribute('data-lang', p.lang);
  }
  /* Fit, after every paint and every resize. If the sheet does not hold its content, things go in this order —
     the locator, then the list, then (only then) the name steps down a size. Nothing else ever shrinks. Last, the
     hung colophon may never be taller than the name it hangs on: beside small type only 时令 stays. */
  var STEPS = ['fit-1', 'fit-2', 'fit-3', 'fit-4'];
  function spills() {
    var box = sheet.getBoundingClientRect(), kids = sheet.children, main = null, when = null;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (!k.offsetWidth && !k.offsetHeight) continue;                 // display: none
      var r = k.getBoundingClientRect();
      if (r.top < box.top - 1 || r.bottom > box.bottom + 1) return true;
      if (k.classList.contains('ss-main')) main = r;
      if (k.classList.contains('ss-when')) when = r;
    }
    if (main && when && main.bottom > when.top + 1) return true;
    // a long name runs on across the paper: it must not reach the locator or the list
    var name = sheet.querySelector('.ss-name'), side = sheet.querySelector('.ss-side');
    if (name && side && side.offsetWidth) {
      var a = name.getBoundingClientRect(), b = (sheet.querySelector('.ss-loc') || side).getBoundingClientRect();
      if (!b.width) b = side.getBoundingClientRect();
      if (a.right > b.left && a.bottom > b.top - 8 && a.top < b.bottom) return true;
    }
    return false;
  }
  function fit() {
    if (!sheet || !sheet.firstChild) return;
    var i;
    for (i = 0; i < STEPS.length; i++) sheet.classList.remove(STEPS[i]);
    for (i = 0; i < STEPS.length && spills(); i++) sheet.classList.add(STEPS[i]);
    var name = sheet.querySelector('.ss-name'), mark = sheet.querySelector('.ss-mark');
    if (!name || !mark) return;
    mark.classList.remove('is-short');
    if (mark.offsetHeight > name.offsetHeight + 1) mark.classList.add('is-short');
  }
  function cancelSwap() {
    if (swapTimer) { clearTimeout(swapTimer); swapTimer = 0; }
    pending = null;
    if (sheet) sheet.classList.remove('is-leaving');
  }
  function finishSwap() {                              // a swap in flight lands at once
    var job = pending;
    cancelSwap();
    if (job && sheet) job();
  }

  window.CCDesk.registerFace({
    id: 'season',
    order: 15,
    title: { zh: '时令', en: 'In Season' },

    available: function (ctx) {
      try { return current(ctx).length > 0; } catch (e) { return false; }
    },

    mount: function (r) {
      root = r;
      root.innerHTML = '<div class="ss"><article class="ss-sheet"></article></div>';
      stage = root.firstChild;
      sheet = stage.firstChild;
      lastKey = ''; lastHero = '';
    },

    update: function (ctx) {
      if (!root || !ctx || !ctx.now) return;
      var p = pick(ctx);
      try { qaCard(ctx, p); } catch (err) { /* QA only */ }
      if (!p) {                                        // nothing in season (the shell drops the face at its next sync)
        cancelSwap();
        if (lastKey !== 'empty') { sheet.innerHTML = ''; lastKey = 'empty'; lastHero = ''; }
        return;
      }
      var key = keyOf(p, ctx);
      if (key === lastKey) { if (!swapTimer) fit(); return; }   // update() also runs on resize
      var hero = String(p.hero.item.id);
      var calm = lastHero && hero !== lastHero && ctx.active && !ctx.scrubbing && !document.hidden;
      lastKey = key; lastHero = hero;
      cancelSwap();
      if (!calm) { paint(p, ctx); fit(); return; }     // a change of language or profile repaints at once, too
      // The hero moves on: the old one fades out, the new one fades in (opacity only; see season.css).
      pending = function () { paint(p, ctx); fit(); };
      sheet.classList.add('is-leaving');
      swapTimer = setTimeout(function () {
        swapTimer = 0;
        var job = pending; pending = null;
        if (!sheet || !job) return;
        job();
        void sheet.offsetWidth;                        // the new content starts from the faded state
        sheet.classList.remove('is-leaving');
      }, ctx.reducedMotion ? 160 : 520);
    },

    explain: function (key, ctx) {
      var p = pick(ctx);
      if (!p) return null;
      key = String(key || '');
      if (key === 'hero') return explainItem(p.hero, ctx, p);
      if (key === 'ruler') return explainRuler(p.hero, p);
      if (key === 'locator') return explainLocator(p.hero, ctx, p);
      if (key === 'face') return explainFace(p);
      if (key.indexOf('item:') === 0) {
        var id = key.slice(5);
        for (var i = 0; i < p.all.length; i++) if (String(p.all[i].item.id) === id) return explainItem(p.all[i], ctx, p);
      }
      return null;
    },

    deactivate: function () {
      finishSwap();                                    // the face must be whole when it slides back in
    },

    unmount: function () {
      cancelSwap();
      qaDrop();
      if (root) root.innerHTML = '';
      root = stage = sheet = null;
      lastKey = ''; lastHero = '';
    }
  });
})();
