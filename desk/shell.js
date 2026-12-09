/* CCChina Desk — shell. Owns: clock (with QA time travel), location, sun, appearance, light, accent,
   face lifecycle, the spring pager, the disappearing chrome, settings, wake lock, fullscreen, burn-in drift.
   the running head, the seal, the explain sheet (with its share card), the scrubbing clock,
   the language ('en' | 'zh') and the profile (place + interests).
   Public surface: window.CCDesk = { registerFace, start, now, realNow, go, faces, seal,
                                     explain, explainClose, scrub, scrubEnd,
                                     lang, pick, profile, version }.
   ctx (given to every face): { now, realNow, scrubbing, almanac, location, sun, appearance, reducedMotion,
                                lang, profile: { place, interests }, active, requestUpdate }.
   QA query params: ?t= ?speed= ?lat=&lon= ?appearance=day|night ?motion=reduce ?drift= ?dev ?face=
                    ?lang=en|zh ?place=china|abroad ?interests=food,places,customs
                    ?open=settings | ?open=explain:<key>   (opens that sheet after load, for screenshots). */
(function () {
  'use strict';
  if (window.CCDesk && window.CCDesk.version) return;

  var doc = document;
  var html = doc.documentElement;
  var qs = new URLSearchParams(location.search);
  var STORE_KEY = 'ccdesk.v1';
  var PAPER = { day: '#f6f2e8', night: '#0d0e0c' };   // mirrors --paper in tokens.css, for <meta theme-color>
  var RAD = Math.PI / 180;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smoothstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function escHtml(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (ch) { return '&#' + ch.charCodeAt(0) + ';'; }); }
  function el(tag, cls, attrs) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // ── Persistent settings ────────────────────────────────────────────────────────────────
  var store = {};
  try { store = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); } catch (e) { store = {}; }
  if (!store || typeof store !== 'object' || Array.isArray(store)) store = {};   // "5", null, [] … are not settings
  function hashId() {                                    // a malformed escape (#%zz) must not take the desk down
    var h = location.hash.replace(/^#/, '');
    try { return decodeURIComponent(h); } catch (e) { return ''; }
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {} }

  // ── Language: ?lang › the stored choice (auto | en | zh) › navigator.language ──────────
  var qaLang = /^(en|zh)$/.test(qs.get('lang') || '') ? qs.get('lang') : null;       // QA, never persisted
  function resolveLang() {
    if (qaLang) return qaLang;
    if (store.lang === 'en' || store.lang === 'zh') return store.lang;
    var n = '';
    try { n = (navigator.languages && navigator.languages[0]) || navigator.language || ''; } catch (e) {}
    return /^zh\b/i.test(n) ? 'zh' : 'en';
  }
  var lang = resolveLang();
  function markLang() { html.setAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en'); html.setAttribute('data-lang', lang); }
  markLang();                                            // before any face script runs
  function pick(obj) {                                   // { en, zh } → the current language, falling back to en
    if (obj == null) return '';
    if (typeof obj !== 'object') return String(obj);
    var v = obj[lang];
    if (v == null || v === '') v = obj.en;
    return v == null ? '' : v;
  }
  // Every word the shell itself says. Faces own theirs.
  var S = {
    en: {
      appearance: 'Appearance', auto: 'Auto', day: 'Day', night: 'Night',
      wake: 'Keep screen awake', wakeNote: 'The system is not allowing it right now. Retrying.', full: 'Full screen',
      location: 'Location', locAuto: 'Auto', locGeo: 'Use my location',
      language: 'Language', iam: 'I am', inChina: 'In China', elsewhere: 'Elsewhere',
      showMe: 'Show me', food: 'Food', places: 'Places', customs: 'Customs',
      back: 'Back to the calendar', settings: 'Settings', sheet: 'Desk settings', faces: 'Faces', close: 'Close',
      preview: 'Preview', previewLong: 'Preview · release to return', previewLabel: 'Preview — return to now',
      coach: 'Tap anything to learn what it is', empty: 'Nothing on the desk yet.',
      source: 'Source: ', share: 'Share this card', shareSaved: 'Saved as an image.', shareFailed: 'The card could not be made.',
      locDevice: 'from this device', locQuery: 'set by the link', locZone: 'estimated from your time zone',
      geoAsking: 'Asking this device…', geoSilent: 'No answer from this device. Nothing changed.',
      geoFailed: 'Location unavailable — using your time zone.'
    },
    zh: {
      appearance: '外观', auto: '自动', day: '昼', night: '夜',
      wake: '屏幕常亮', wakeNote: '系统暂时不允许，稍后再试。', full: '全屏',
      location: '位置', locAuto: '按时区', locGeo: '本机定位',
      language: '语言', iam: '我在', inChina: '在中国', elsewhere: '在海外',
      showMe: '想看', food: '吃', places: '去处', customs: '节俗',
      back: '返回日历', settings: '设置', sheet: '摆台设置', faces: '表盘', close: '关闭',
      preview: '预览', previewLong: '预览 · 松手返回', previewLabel: '预览，回到现在',
      coach: '点按任意处，看看它是什么', empty: '案上暂无一物',
      source: '来源：', share: '分享这张卡片', shareSaved: '已存为图片。', shareFailed: '卡片没能生成。',
      locDevice: '来自本设备', locQuery: '由链接指定', locZone: '按时区估算',
      geoAsking: '正在询问本设备…', geoSilent: '本设备没有回应，未作更改。',
      geoFailed: '无法定位，改按时区估算。'
    }
  };
  function tr(k) { var v = S[lang][k]; return v == null ? S.en[k] : v; }
  var WEEK_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  // ── Profile: 此地 (in mainland China or not) and 此人 (what they care for). localStorage only. ──
  var INTERESTS = ['food', 'places', 'customs'];
  var qaPlace = /^(china|abroad)$/.test(qs.get('place') || '') ? qs.get('place') : null;
  var qaInterests = qs.has('interests') ? cleanInterests(String(qs.get('interests')).split(',')) : null;
  function cleanInterests(list) {                        // known ids, canonical order; none at all means all
    var got = INTERESTS.filter(function (id) {
      return Array.isArray(list) && list.some(function (x) { return String(x).trim().toLowerCase() === id; });
    });
    return got.length ? got : INTERESTS.slice();
  }
  var PRC_ZONE = /^Asia\/(Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)$|^PRC$/;
  function autoPlace(loc) {
    if (!loc) return null;
    // A location guessed from the time zone is only a longitude: UTC+8…+9 would put Tokyo, Seoul, Manila and
    // Singapore "in China". When the zone's name is all we really know, the name decides.
    if (loc.source === 'timezone') {
      var zone = '';
      try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      if (zone) return PRC_ZONE.test(zone) ? 'china' : 'abroad';
    }
    return loc.lon >= 73 && loc.lon <= 135 && loc.lat >= 18 && loc.lat <= 54 ? 'china' : 'abroad';   // rough mainland box
  }
  function computeProfile() {
    var place = qaPlace || (store.place === 'china' || store.place === 'abroad' ? store.place : autoPlace(state.location));
    return { place: place, interests: qaInterests ? qaInterests.slice() : cleanInterests(store.interests) };
  }
  function profileCopy() {
    var p = state.profile || computeProfile();
    return { place: p.place, interests: p.interests.slice() };
  }

  // ── Clock: real, frozen (?t=) or accelerated (?speed=) ─────────────────────────────────
  var clock = (function () {
    var raw = qs.get('t'), t = null;
    if (raw) {
      if (/^\d{4}-\d\d-\d\d$/.test(raw)) raw += 'T00:00';          // date-only would otherwise parse as UTC
      var d = new Date(raw);                                       // no offset → LOCAL time, per spec
      if (!isNaN(d)) t = d;
    }
    var speed = parseFloat(qs.get('speed'));
    var hasSpeed = isFinite(speed) && speed >= 0;
    var frozen = (!!t && !hasSpeed) || (hasSpeed && speed === 0);
    var simulated = !!t || hasSpeed;
    var baseSim = t ? t.getTime() : Date.now();
    var baseReal = Date.now();
    return {
      frozen: frozen,
      speed: simulated && hasSpeed ? speed : 1,
      ms: function () {
        if (!simulated) return Date.now();
        if (frozen) return baseSim;
        return baseSim + (Date.now() - baseReal) * speed;
      }
    };
  })();

  // ── Sun: compact NOAA solar position (fallback when CCAlmanac.sun is not there yet) ────
  function noaaSun(date, lat, lon) {
    var jd = date.getTime() / 86400000 + 2440587.5;
    var T = (jd - 2451545) / 36525;
    var L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
            Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * RAD) * 0.000289;
    var omega = 125.04 - 1934.136 * T;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD);
    var eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 +
              0.00256 * Math.cos(omega * RAD);
    var decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD));       // radians
    var y = Math.pow(Math.tan(eps * RAD / 2), 2);
    var eqTime = 4 / RAD * (y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD) +
      4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) - 0.5 * y * y * Math.sin(4 * L0 * RAD) -
      1.25 * e * e * Math.sin(2 * M * RAD));                                  // minutes
    var utcMin = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
    var tst = ((utcMin + eqTime + 4 * lon) % 1440 + 1440) % 1440;             // true solar time, minutes
    var ha = (tst / 4 - 180) * RAD;                                           // hour angle, 0 at solar noon
    var phi = lat * RAD;
    var cosZen = clamp(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha), -1, 1);
    var elevation = 90 - Math.acos(cosZen) / RAD;
    var azimuth = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) / RAD + 540) % 360;
    var solarNoon = new Date(date.getTime() - (tst - 720) * 60000);
    var cosH0 = (Math.cos(90.833 * RAD) - Math.sin(phi) * Math.sin(decl)) / (Math.cos(phi) * Math.cos(decl));
    var sunrise = null, sunset = null;
    if (cosH0 > -1 && cosH0 < 1) {
      var half = Math.acos(cosH0) / RAD * 4 * 60000;
      sunrise = new Date(solarNoon.getTime() - half);
      sunset = new Date(solarNoon.getTime() + half);
    }
    var phase = elevation < -6 ? 'night' : elevation >= 6 ? 'day' : (ha < 0 ? 'dawn' : 'dusk');
    return { elevation: elevation, azimuth: azimuth, phase: phase, sunrise: sunrise, sunset: sunset, solarNoon: solarNoon };
  }
  function computeSun(date, loc) {
    var A = window.CCAlmanac;
    if (A && typeof A.sun === 'function') {
      try {
        var s = A.sun(date, loc.lat, loc.lon);
        if (s && isFinite(s.elevation) && isFinite(s.azimuth)) {
          if (!s.phase) s.phase = noaaSun(date, loc.lat, loc.lon).phase;
          return withIsUp(s, date);
        }
      } catch (e) { /* fall through to the internal calculation */ }
    }
    return withIsUp(noaaSun(date, loc.lat, loc.lon), date);
  }
  // ONE definition of daytime for every face: between sunrise and sunset. (`phase` only says 'day' above +6°.)
  function withIsUp(s, date) {
    var byHorizon = s.elevation > -0.833, up = byHorizon;
    if (s.sunrise && s.sunset && !isNaN(s.sunrise) && !isNaN(s.sunset)) {
      up = date >= s.sunrise && date < s.sunset;
      if (up !== byHorizon && Math.abs(s.elevation + 0.833) > 3) up = byHorizon;   // rise/set belong to another day
    }
    s.isUp = up;
    return s;
  }

  // ── Location: ?lat&lon › cached geolocation (only if the user asked) › timezone guess ──
  function resolveLocation(date) {
    var qlat = parseFloat(qs.get('lat')), qlon = parseFloat(qs.get('lon'));
    if (isFinite(qlat) && isFinite(qlon)) return { lat: clamp(qlat, -90, 90), lon: clamp(qlon, -180, 180), source: 'query' };
    var g = store.geo;
    if (store.locMode === 'geo' && g && isFinite(g.lat) && isFinite(g.lon)) return { lat: g.lat, lon: g.lon, source: 'geolocation' };
    return timezoneGuess(date);
  }
  // No permission needed: longitude from the zone's STANDARD offset (so it does not jump 15° with DST), and the
  // hemisphere from which half of the year carries DST, or from the zone's name.
  var SOUTHERN = /^(Australia\/|Antarctica\/|Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate|Norfolk|Rarotonga|Tahiti|Easter|Port_Moresby|Guadalcanal|Pago_Pago|Niue)|America\/(Sao_Paulo|Argentina\/|Buenos_Aires|Cordoba|Santiago|Punta_Arenas|Montevideo|Asuncion|La_Paz|Lima|Bahia|Campo_Grande|Cuiaba|Porto_Velho|Rio_Branco|Recife|Maceio)|Africa\/(Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Blantyre|Luanda|Lubumbashi|Dar_es_Salaam)|Indian\/(Mauritius|Reunion|Antananarivo)|Atlantic\/(Stanley|St_Helena))/;
  var tzCache = null;
  function timezoneGuess(date) {
    var y = date.getFullYear();
    if (!tzCache || tzCache.y !== y) {
      var jan = new Date(y, 0, 1).getTimezoneOffset(), jul = new Date(y, 6, 1).getTimezoneOffset();
      var zone = '';
      try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      tzCache = { y: y, std: Math.max(jan, jul), south: jan < jul || SOUTHERN.test(zone) };
    }
    return { lat: tzCache.south ? -35 : 35, lon: clamp(-tzCache.std / 4, -180, 180), source: 'timezone' };
  }

  // ── Shared state behind every ctx ──────────────────────────────────────────────────────
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var forceReduce = qs.get('motion') === 'reduce';                  // QA helper
  var forcedAppearance = /^(day|night)$/.test(qs.get('appearance') || '') ? qs.get('appearance') : null;
  var state = {
    now: new Date(clock.ms()), location: null, sun: null, appearance: null,
    reducedMotion: forceReduce || !!(mqReduce && mqReduce.matches), dayKey: '', profile: null
  };
  var autoAppearance = null;       // last automatic verdict, kept for hysteresis
  var appearanceAt = -1e9;         // performance.now() of the last appearance change
  var started = false;
  var ui = {};                     // DOM handles

  // ── Faces ──────────────────────────────────────────────────────────────────────────────
  var registry = [];               // every registered face: { def, root, mounted, active, queued, requestUpdate }
  var pages = [];                  // mounted faces, in display order
  var wantId = null;               // face asked for by URL / storage, honoured when it shows up
  var syncQueued = false, syncDeferred = false, firstSyncDone = false;

  function safe(entry, method, arg1, arg2) {
    var fn = entry.def[method];
    if (typeof fn !== 'function') return undefined;
    try { return fn.call(entry.def, arg1, arg2); }
    catch (err) { console.error('[CCDesk] face "' + entry.def.id + '" ' + method + '() threw', err); return undefined; }
  }
  function ctxFor(entry) {
    return {
      now: new Date(state.now.getTime()),
      realNow: new Date(clock.ms()),                     // differs from `now` only while scrubbing
      scrubbing: scrub.active,
      almanac: window.CCAlmanac || null,
      location: { lat: state.location.lat, lon: state.location.lon, source: state.location.source },
      sun: state.sun,
      appearance: state.appearance,
      reducedMotion: state.reducedMotion,
      lang: lang,
      profile: profileCopy(),
      active: !!(entry && entry.active),
      requestUpdate: entry ? entry.requestUpdate : function () {}
    };
  }
  function registerFace(def) {
    if (!def || !def.id || typeof def.mount !== 'function') { console.error('[CCDesk] registerFace needs { id, mount }'); return; }
    for (var i = 0; i < registry.length; i++) if (registry[i].def.id === def.id) { console.warn('[CCDesk] face "' + def.id + '" is already registered'); return; }
    var entry = { def: def, root: null, mounted: false, active: false, queued: false, requestUpdate: null };
    entry.requestUpdate = function () {
      if (entry.queued || !entry.mounted) return;
      entry.queued = true;
      requestAnimationFrame(function () {
        entry.queued = false;
        if (entry.mounted && !doc.hidden) { snapshotTime(); safe(entry, 'update', ctxFor(entry)); }
      });
    };
    registry.push(entry);
    if (started && !syncQueued) {
      syncQueued = true;
      requestAnimationFrame(function () { syncQueued = false; syncFaces(); });
    }
  }

  // Mount what is available, unmount what stopped being available, rebuild order + dots.
  function syncFaces() {
    if (ptr && ptr.engaged) { syncDeferred = true; return; }   // never pull the page from under a finger
    syncDeferred = false;
    var currentId = pages[pager.index] ? pages[pager.index].def.id : null;
    registry.sort(function (a, b) { return (a.def.order || 0) - (b.def.order || 0); });
    var verdict = registry.map(function (entry) {
      return typeof entry.def.available === 'function' ? safe(entry, 'available', ctxFor(entry)) !== false : true;
    });
    var changed = registry.some(function (entry, i) { return verdict[i] !== entry.mounted; });
    if (firstSyncDone && !changed) return;               // same set (the usual midnight): leave pager and dots alone
    var next = [];
    registry.forEach(function (entry, n) {
      var ok = verdict[n];
      if (ok && !entry.mounted) {
        entry.root = el('section', 'desk-face', { 'data-face': entry.def.id, 'aria-label': faceName(entry) });
        ui.track.appendChild(entry.root);                // in the DOM first, so container queries resolve in mount()
        entry.mounted = true;
        try {
          entry.def.mount(entry.root, ctxFor(entry));
          safe(entry, 'update', ctxFor(entry));
        } catch (err) {
          console.error('[CCDesk] face "' + entry.def.id + '" mount() threw', err);
          entry.root.remove(); entry.root = null; entry.mounted = false;
        }
      } else if (!ok && entry.mounted) {
        if (entry.active) { entry.active = false; safe(entry, 'deactivate'); }
        safe(entry, 'unmount');
        entry.root.remove(); entry.root = null; entry.mounted = false;
      }
      if (entry.mounted) next.push(entry);
    });
    pages = next;
    pages.forEach(function (entry, i) {
      entry.root.style.setProperty('--i', i);
      ui.track.appendChild(entry.root);                  // keep DOM order = visual order
    });
    buildDots();
    ui.empty.hidden = pages.length > 0;

    var idx = indexOfId(currentId), wanted = wantId;
    if (wantId !== null && indexOfId(wantId) >= 0) idx = indexOfId(wantId);
    wantId = null;                                       // asked once; a face that turns up months later does not steal the desk
    if (idx < 0) idx = clamp(pager.index, 0, Math.max(0, pages.length - 1));
    pager.stop();
    pager.index = idx; pager.pos = idx; pager.target = idx; pager.vel = 0;
    pager.render();
    syncActive();
    // Hash and storage follow whenever the face on show is not the one they name (it was unmounted, or never came).
    var nowId = pages[idx] ? pages[idx].def.id : null;
    if (nowId && nowId !== currentId && (currentId !== null || (wanted !== null && wanted !== nowId))) persistFace();
    firstSyncDone = true;
  }
  function faceName(entry) { return pick(entry.def.title) || entry.def.id; }
  function indexOfId(id) {
    for (var i = 0; i < pages.length; i++) if (pages[i].def.id === id) return i;
    return -1;
  }
  // Exactly one face is active: the one the pager is on (or heading to), and only while the page is visible.
  function syncActive() {
    var want = (started && !doc.hidden) ? pages[pager.index] : null;
    registry.forEach(function (entry) {
      if (entry.active && entry !== want) { entry.active = false; safe(entry, 'deactivate'); }
    });
    if (want && !want.active) { want.active = true; safe(want, 'activate', ctxFor(want)); }
  }
  function updateFaces() {
    pages.forEach(function (entry) { safe(entry, 'update', ctxFor(entry)); });
  }

  // ── The minute: recompute everything derived from time, then tell the faces ────────────
  function snapshotTime() { state.now = new Date(clock.ms() + scrub.offset); }
  function dayKeyOf(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  // refresh(true) is the per-frame version used while scrubbing: only the face on show is updated, nothing is
  // persisted, and the face set is left alone even if the scrubbed time crosses midnight.
  function refresh(scrubFrame) {
    scrubFrame = scrubFrame === true;
    snapshotTime();
    state.location = resolveLocation(state.now);
    state.profile = computeProfile();
    state.sun = computeSun(state.now, state.location);

    // While scrubbing, day/night follows the hand only near today: within ±18 h of the real now, never during
    // the spring home, and at most one change per 500 ms. Further out (a sweep across weeks would strobe at
    // every sunset) the appearance and the light are held as they were; scrubFinish() then sets the real ones.
    var held = scrub.active && state.appearance !== null &&
      (scrub.returning || Math.abs(scrub.offset) > 18 * 3600000 || performance.now() - appearanceAt < 500);
    var e = state.sun.elevation;      // Auto: day while the sun is above −4°, ±0.5° of hysteresis
    if (!held) autoAppearance = autoAppearance === 'day' ? (e < -4.5 ? 'night' : 'day')
                   : autoAppearance === 'night' ? (e > -3.5 ? 'day' : 'night')
                   : (e > -4 ? 'day' : 'night');
    var pref = forcedAppearance || store.appearance;
    var appearance = pref === 'day' || pref === 'night' ? pref : autoAppearance;
    if (appearance !== state.appearance) {
      state.appearance = appearance;
      appearanceAt = performance.now();
      html.setAttribute('data-appearance', appearance);
      var meta = doc.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', PAPER[appearance]);
      if (!scrub.active && store.lastAppearance !== appearance) { store.lastAppearance = appearance; save(); }
    }
    if (!held) applyLight();
    applyAccent();

    var key = dayKeyOf(state.now);
    if (!scrub.active && key !== state.dayKey) { state.dayKey = key; if (started) syncFaces(); }   // availability is re-asked daily
    renderHead();
    if (scrubFrame) {
      var shown = pages[pager.index];
      if (shown) safe(shown, 'update', ctxFor(shown));
      return;
    }
    if (started) updateFaces();
    if (ui.status) renderLocationStatus();
    syncWake(true);                                      // a lock the system took away is asked for again each minute
  }

  // ── Scrubbing: a face drags the clock, the shell owns it ───────────────────────────────
  // `offset` is (time on show − the clock's time), so it works the same over the real clock, ?t= and ?speed=.
  // While active: minute ticks are off, the face on show gets update() once per frame, appearance/light/accent
  // follow live. scrubEnd() springs the offset back to 0 (critically damped, ≈0.7 s), passing through the times
  // in between; a new scrub() simply takes over mid-return.
  var scrub = { active: false, returning: false, offset: 0, vel: 0, span: 0, raf: 0, last: 0, dirty: false, idle: 0, cool: 0 };
  var SCRUB_W = 14;                                      // rad/s
  function scrubTo(date) {
    var t = date instanceof Date ? date.getTime() : +date;
    if (!started || !isFinite(t) || doc.hidden || explain.open) return false;
    if (!scrub.active) {
      scrub.active = true;
      clearTimeout(tickTimer); clearTimeout(scrub.cool);
      html.classList.add('desk-scrubbing');
    }
    scrub.returning = false; scrub.vel = 0;
    scrub.offset = t - clock.ms();
    scrub.dirty = true;
    clearTimeout(scrub.idle);
    scrub.idle = setTimeout(scrubEnd, 6000);             // left alone for 6 s: go home
    wake();
    if (!scrub.raf) { scrub.last = performance.now(); scrub.raf = requestAnimationFrame(scrubLoop); }
    return true;
  }
  function scrubEnd() {
    if (!scrub.active || scrub.returning) return;
    clearTimeout(scrub.idle);
    if (state.reducedMotion || doc.hidden) { scrubFinish(); return; }
    scrub.returning = true; scrub.vel = 0; scrub.span = Math.abs(scrub.offset);
    if (!scrub.raf) { scrub.last = performance.now(); scrub.raf = requestAnimationFrame(scrubLoop); }
  }
  function scrubFinish() {
    if (scrub.raf) { cancelAnimationFrame(scrub.raf); scrub.raf = 0; }
    clearTimeout(scrub.idle);
    scrub.active = false; scrub.returning = false; scrub.offset = 0; scrub.vel = 0; scrub.dirty = false;
    autoAppearance = null;                               // a fresh verdict for the real time, no stale hysteresis
    clearTimeout(scrub.cool);
    scrub.cool = setTimeout(function () { if (!scrub.active) html.classList.remove('desk-scrubbing'); }, 450);
    try { refresh(); } finally { scheduleTick(); }       // every face hears that time is real again
  }
  function scrubLoop(t) {
    scrub.raf = 0;
    if (!scrub.active) return;
    var dt = clamp((t - scrub.last) / 1000, 0, 0.064); scrub.last = t;
    if (scrub.returning) {
      var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (var i = 0; i < n; i++) {
        scrub.vel += (-SCRUB_W * SCRUB_W * scrub.offset - 2 * SCRUB_W * scrub.vel) * h;
        scrub.offset += scrub.vel * h;
      }
      if (Math.abs(scrub.offset) < Math.max(500, scrub.span * 0.0002)) { scrubFinish(); return; }
      scrub.dirty = true;
    }
    if (scrub.dirty) { scrub.dirty = false; try { refresh(true); } catch (err) { console.error('[CCDesk] scrub frame failed', err); } }
    scrub.raf = requestAnimationFrame(scrubLoop);
  }

  // ── Running head: TUESDAY · 8 DECEMBER 2026   10:30 — fixed above the pager, drifts with the stage ──
  var headFmt = null, headKey = '';
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function renderHead() {
    if (!ui.head) return;
    var d = state.now;
    if (!headFmt) {
      try {
        headFmt = {
          wd: new Intl.DateTimeFormat('en-GB', { weekday: 'long' }), wds: new Intl.DateTimeFormat('en-GB', { weekday: 'short' }),
          mo: new Intl.DateTimeFormat('en-GB', { month: 'long' }), mos: new Intl.DateTimeFormat('en-GB', { month: 'short' })
        };
      } catch (e) { headFmt = {}; }
    }
    var f = function (k, fallback) { try { return headFmt[k].format(d); } catch (e) { return fallback; } };
    var iso = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + 'T' + two(d.getHours()) + ':' + two(d.getMinutes());
    var key = iso + '|' + ui.head.clientWidth + '|' + scrub.active + '|' + lang;
    if (key === headKey) return;
    headKey = key;
    if (ui.headTag.hidden === scrub.active) ui.headTag.hidden = !scrub.active;
    var long, short;
    if (lang === 'zh') {                                 // 2026年12月9日 周三 › 12月9日 周三
      short = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEK_ZH[d.getDay()];
      long = d.getFullYear() + '年' + short;
    } else {
      long = f('wd', '') + ' · ' + d.getDate() + ' ' + f('mo', two(d.getMonth() + 1)) + ' ' + d.getFullYear();
      short = f('wds', '') + ' · ' + d.getDate() + ' ' + f('mos', two(d.getMonth() + 1)) + ' ' + d.getFullYear();
    }
    ui.headTime.setAttribute('datetime', iso);
    ui.headClock.textContent = two(d.getHours()) + ':' + two(d.getMinutes());
    ui.headDate.textContent = long;
    if (scrub.active) ui.headTag.textContent = tr('previewLong');
    // Narrow screens: first the date goes short, then the preview tag does. Nothing is ever clipped mid-word.
    if (ui.head.scrollWidth > ui.head.clientWidth + 1) ui.headDate.textContent = short;
    if (scrub.active && ui.head.scrollWidth > ui.head.clientWidth + 1) ui.headTag.textContent = tr('preview');
  }

  // ── The seal: one component for every face ─────────────────────────────────────────────
  // 白文: paper-coloured characters in a cinnabar field. One character → square (height 1.5em); two → upright
  // rectangle 100 × 185 (height 2.8em), stacked, never squeezed. The outline is cut by hand: corners worn by
  // different amounts, edges bowed a hair — derived from the text, so the same seal is always the same stone.
  function seal(text) {
    var chars = Array.from(String(text == null ? '' : text).replace(/\s+/g, '')).slice(0, 2);
    if (!chars.length) return '';
    var W = 100, H = chars.length === 2 ? 185 : 100;
    var seed = 2166136261;
    chars.join('').split('').forEach(function (c) { seed = Math.imul(seed ^ c.charCodeAt(0), 16777619); });
    function rnd() {                                     // mulberry32
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    function j(a) { return (rnd() * 2 - 1) * a; }
    function n2(v) { return (Math.round(v * 100) / 100).toString(); }
    var m = 2.6;
    var c = [[m, m], [W - m, m], [W - m, H - m], [m, H - m]].map(function (p) { return [p[0] + j(1.4), p[1] + j(1.4)]; });
    var worn = Math.floor(rnd() * 4);
    var r = c.map(function (_, i) { return i === worn ? 4.6 + rnd() * 2.2 : 0.9 + rnd() * 1.7; });   // crisp corners, one knocked
    var d = '';
    for (var i = 0; i < 4; i++) {
      var a = c[i], b = c[(i + 1) % 4], bb = c[(i + 2) % 4];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
      var sx = a[0] + ux * r[i], sy = a[1] + uy * r[i];
      var ex = b[0] - ux * r[(i + 1) % 4], ey = b[1] - uy * r[(i + 1) % 4];
      var bow1 = j(1.5), bow2 = j(1.5);                // perpendicular wobble of the cut, in 1/100 of the width
      var c1x = sx + (ex - sx) * 0.3 - uy * bow1, c1y = sy + (ey - sy) * 0.3 + ux * bow1;
      var c2x = sx + (ex - sx) * 0.7 - uy * bow2, c2y = sy + (ey - sy) * 0.7 + ux * bow2;
      var len2 = Math.hypot(bb[0] - b[0], bb[1] - b[1]), vx = (bb[0] - b[0]) / len2, vy = (bb[1] - b[1]) / len2;
      var nx = b[0] + vx * r[(i + 1) % 4], ny = b[1] + vy * r[(i + 1) % 4];
      var pull = (i + 1) % 4 === worn ? 0.7 + rnd() * 0.25 : 0.1 + rnd() * 0.35;   // the knocked corner is nearly a flat chip
      var qx = b[0] + ((ex + nx) / 2 - b[0]) * pull, qy = b[1] + ((ey + ny) / 2 - b[1]) * pull;
      if (i === 0) d += 'M' + n2(sx) + ' ' + n2(sy);
      d += 'C' + n2(c1x) + ' ' + n2(c1y) + ' ' + n2(c2x) + ' ' + n2(c2y) + ' ' + n2(ex) + ' ' + n2(ey) +
           'Q' + n2(qx) + ' ' + n2(qy) + ' ' + n2(nx) + ' ' + n2(ny);
    }
    d += 'Z';
    var esc = function (t) { return t.replace(/[&<>"']/g, function (ch) { return '&#' + ch.charCodeAt(0) + ';'; }); };
    var label = esc(chars.join(''));
    var centres = chars.length === 2 ? [SEAL.y2a, SEAL.y2b] : [SEAL.y1];
    var glyphs = chars.map(function (ch, k) {
      return '<text x="' + n2(50 + j(0.5)) + '" y="' + n2(centres[k] + SEAL.size * SEAL.baseline + j(0.5)) + '" font-size="' + SEAL.size +
             '" text-anchor="middle" font-weight="900" fill="var(--paper)">' + esc(ch) + '</text>';
    }).join('');
    return '<svg class="desk-seal" data-chars="' + chars.length + '" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
           label + '" lang="zh-CN"><path d="' + d + '" fill="var(--cinnabar)"/>' + glyphs + '</svg>';
  }
  // Glyph box: 68/100 of the seal's width, so the red margin (留红) is ≈16 on every side and ≈15 between two
  // characters. `baseline` moves the alphabetic baseline so a Songti glyph sits optically centred on `y`.
  var SEAL = { size: 68, baseline: 0.372, y1: 50, y2a: 51.5, y2b: 133.5 };

  var tickTimer = 0;
  function scheduleTick() {
    clearTimeout(tickTimer);
    if (doc.hidden || clock.frozen || scrub.active) return;   // scrubFinish() reschedules
    var now = clock.ms();
    var boundary = Math.floor(now / 60000) * 60000 + 60000;       // next minute of the (simulated) clock
    var delay = (boundary - now) / clock.speed;
    if (clock.speed > 1) delay = Math.max(delay, 200);            // fast-forward: at most 5 updates a second
    tickTimer = setTimeout(function () {
      try { refresh(); } finally { scheduleTick(); }     // one bad minute must not stop the clock
    }, Math.min(delay + 15, 0x7fffffff));
  }
  // After system sleep a timer can fire late (or not at all): every 5 s, check the minute on show is the real one.
  function watchdog() {
    if (!started || doc.hidden || clock.frozen || clock.speed !== 1 || scrub.active) return;
    if (Math.floor(clock.ms() / 60000) !== Math.floor(state.now.getTime() / 60000)) {
      try { refresh(); } finally { scheduleTick(); }
    }
  }

  // ── Light and accent ───────────────────────────────────────────────────────────────────
  // Convention: the page is a sheet seen by someone facing south. Morning sun (east) is on the left, so light
  // travels left→right (x > 0); afternoon light travels right→left. Light always falls downward (y > 0), steeply
  // at noon and raking at sunrise/sunset. At night the vector eases to a still lamp just right of overhead and
  // --light-strength goes to 0.
  function applyLight() {
    var e = state.sun.elevation, a = state.sun.azimuth;
    var x = Math.sin(a * RAD) * Math.cos(e * RAD);
    var y = 0.25 + 0.75 * Math.max(0, Math.sin(e * RAD));
    var k = smoothstep(0, -12, e);
    x = x * (1 - k) + (-0.3) * k;
    y = y * (1 - k) + 0.95 * k;
    var len = Math.sqrt(x * x + y * y) || 1; x /= len; y /= len;
    var strength = smoothstep(-6, 30, e);
    html.style.setProperty('--light-x', x.toFixed(4));
    html.style.setProperty('--light-y', y.toFixed(4));
    html.style.setProperty('--light-strength', strength.toFixed(4));
    if (ui.lightDay) {
      // The wash's bright edge is its top; rotate so "down the gradient" runs along the light vector.
      ui.lightDay.style.transform = 'rotate(' + (Math.atan2(-x, y) / RAD).toFixed(2) + 'deg)';
      ui.lightDay.style.opacity = state.appearance === 'day' ? (0.3 + 0.7 * strength).toFixed(3) : '0';
    }
  }
  function applyAccent() {
    var A = window.CCAlmanac;
    if (!A || typeof A.termColor !== 'function') return;          // no almanac yet → token default stays
    try {
      var c = A.termColor(state.now);
      var hex = c && (state.appearance === 'night' ? (c.hexNight || c.hex) : c.hex);
      if (hex) html.style.setProperty('--accent', hex);
    } catch (e) {}
  }

  // ── Pager: 1:1 drag, rubber band, velocity hand-off into a damped spring ───────────────
  // Positions are in PAGES (0 = first face), velocities in pages/second, so a resize needs no fix-up.
  var SPRING_KEYS  = { response: 0.40, damping: 1.0 };   // keyboard / dots: critically damped, no overshoot
  var SPRING_FLICK = { response: 0.42, damping: 0.92 };  // after a drag: the gesture carried momentum
  var pager = {
    pos: 0, vel: 0, target: 0, index: 0, W: 1, raf: 0, last: 0, k: 0, c: 0, fade: false,
    measure: function () { pager.W = Math.max(1, ui.pager.clientWidth); },
    max: function () { return Math.max(0, pages.length - 1); },
    render: function () {
      if (!pager.fade) ui.track.style.transform = 'translate3d(' + (-pager.pos * pager.W).toFixed(2) + 'px,0,0)';
      var shown = clamp(Math.round(pager.pos), 0, pager.max());
      for (var i = 0; i < pages.length; i++) {
        var r = pages[i].root;
        r.classList.toggle('is-near', Math.abs(i - pager.pos) < 0.9995);
        r.classList.toggle('is-current', i === pager.index);
        if (i === pager.index) r.removeAttribute('inert'); else r.setAttribute('inert', '');
        if (ui.dotEls[i]) ui.dotEls[i].setAttribute('aria-current', i === (pager.fade ? pager.index : shown) ? 'true' : 'false');
      }
    },
    stop: function () { if (pager.raf) { cancelAnimationFrame(pager.raf); pager.raf = 0; } },
    // Spring toward `target`. Velocity is kept unless given, so re-targeting mid-flight is seamless.
    spring: function (target, v0, cfg) {
      pager.target = target;
      if (typeof v0 === 'number') pager.vel = v0;
      var w = 2 * Math.PI / cfg.response;                 // mass = 1 → k = ω², c = 2ζω
      pager.k = w * w; pager.c = 2 * cfg.damping * w;
      if (!pager.raf) { pager.last = performance.now(); pager.raf = requestAnimationFrame(pager.step); }
    },
    step: function (t) {
      pager.raf = 0;
      var dt = clamp((t - pager.last) / 1000, 0, 0.064); pager.last = t;
      var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;      // ≤4 ms sub-steps, semi-implicit Euler
      for (var i = 0; i < n; i++) {
        pager.vel += (-pager.k * (pager.pos - pager.target) - pager.c * pager.vel) * h;
        pager.pos += pager.vel * h;
      }
      if (Math.abs(pager.pos - pager.target) * pager.W < 0.4 && Math.abs(pager.vel) * pager.W < 6) {
        pager.pos = pager.target; pager.vel = 0; pager.render();   // at rest: land exactly on the pixel
        return;
      }
      pager.render();
      pager.raf = requestAnimationFrame(pager.step);
    }
  };
  // iOS rubber band: the further past the edge, the less the page follows.
  function band(over) { return over * pager.W * 0.55 / (pager.W + 0.55 * Math.abs(over)); }          // px → px
  function unband(shown) {                              // exact inverse, so a page caught past the edge does not jump
    var room = pager.W - Math.abs(shown);
    return room > 1 ? shown * pager.W / (0.55 * room) : shown * 40;
  }
  function rawToPos(raw) {
    var max = pager.max();
    if (raw < 0) return band(raw * pager.W) / pager.W;
    if (raw > max) return max + band((raw - max) * pager.W) / pager.W;
    return raw;
  }
  function posToRaw(pos) {
    var max = pager.max();
    if (pos < 0) return unband(pos * pager.W) / pager.W;
    if (pos > max) return max + unband((pos - max) * pager.W) / pager.W;
    return pos;
  }

  function persistFace() {
    var entry = pages[pager.index];
    if (!entry) return;
    store.face = entry.def.id; save();
    try { history.replaceState(null, '', location.pathname + location.search + '#' + entry.def.id); } catch (e) {}
  }
  // Commit to a page: activation, dots, hash and storage switch NOW; the picture follows on the spring.
  function setIndex(i, userInitiated) {
    i = clamp(i, 0, pager.max());
    if (userInitiated) wantId = null;
    if (i === pager.index) return;
    if (scrub.active) scrubFinish();                     // the new face starts in real time
    pager.index = i;
    persistFace();
    syncActive();
    if (explain.open) explainClose(false);
  }
  function go(where, opts) {
    opts = opts || {};
    var i = typeof where === 'number' ? where : indexOfId(String(where));
    if (i < 0 || !pages.length) return false;
    i = clamp(i, 0, pager.max());
    setIndex(i, opts.user !== false);
    if (pager.fade || opts.animate === false) {
      pager.stop(); pager.pos = pager.target = i; pager.vel = 0; pager.render();
    } else {
      pager.spring(i, undefined, SPRING_KEYS);
    }
    return true;
  }
  function step(dir) {
    if (!pages.length) return;
    var to = pager.index + dir;
    if (to < 0 || to > pager.max()) {                    // nothing there: a small elastic nudge says so
      if (!pager.fade) pager.spring(pager.index, pager.vel + dir * 1.3, SPRING_KEYS);
      return;
    }
    go(to);
  }

  // Pointer tracking
  var ptr = null, suppressClickUntil = 0;
  function engage(e) {
    ptr.engaged = true;
    ptr.anchorX = e.clientX;                             // from here on the page is glued to the finger
    ptr.rawStart = posToRaw(pager.pos);
    ptr.origin = clamp(Math.round(pager.pos), 0, pager.max());
    ptr.samples = [{ t: e.timeStamp, x: e.clientX }];
    pager.stop(); pager.vel = 0;
    try { ui.pager.setPointerCapture(e.pointerId); } catch (err) {}
    html.classList.add('desk-dragging');
  }
  // Let go of a pointer whose `pointerup` never arrived (system gesture, lost capture, tab switch). Touch ids
  // are not reused, so without this one lost event would end swiping for good.
  function dropPointer() {
    if (!ptr) return;
    var p = ptr; ptr = null;
    if (p.engaged) {
      html.classList.remove('desk-dragging');
      try { ui.pager.releasePointerCapture(p.id); } catch (err) {}
      var to = clamp(Math.round(pager.pos), 0, pager.max());
      setIndex(to, true);
      if (pager.fade) { pager.pos = pager.target = pager.index; pager.render(); }
      else pager.spring(pager.index, 0, SPRING_KEYS);
    }
    if (syncDeferred) setTimeout(syncFaces, 700);
  }
  function onPointerDown(e) {
    if (ptr && (e.isPrimary || performance.now() - ptr.seen > 1500)) dropPointer();
    if (ptr || !pages.length) return;                    // one finger owns the pager
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (explain.open || inScrub(e.target)) return;       // not ours — and since no pointer is adopted here, a scrub
                                                         // drag that wanders off its element can never start paging
    ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, engaged: false, seen: performance.now() };
    pager.measure();
    if (pager.raf && !pager.fade) engage(e);             // caught mid-flight: pick it up exactly where it is
  }
  function onPointerMove(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    ptr.seen = performance.now();
    if (!ptr.engaged) {
      var dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) engage(e);
      else if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) { ptr = null; return; }   // vertical: not ours
      else return;
    }
    ptr.samples.push({ t: e.timeStamp, x: e.clientX });
    while (ptr.samples.length > 2 && e.timeStamp - ptr.samples[0].t > 100) ptr.samples.shift();
    if (pager.fade) return;                              // reduced motion: we only read the swipe
    pager.pos = rawToPos(ptr.rawStart - (e.clientX - ptr.anchorX) / pager.W);
    pager.render();
  }
  function onPointerUp(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    var p = ptr; ptr = null;
    if (!p.engaged) return;
    html.classList.remove('desk-dragging');
    try { ui.pager.releasePointerCapture(e.pointerId); } catch (err) {}
    suppressClickUntil = e.timeStamp + 60;
    if (syncDeferred) setTimeout(syncFaces, 700);        // the face set changed mid-drag: apply once this settle is done

    // Release velocity from the last ~100 ms of movement; a finger that paused has none.
    var s = p.samples, first = s[0], last = s[s.length - 1], vpx = 0;
    if (e.type !== 'pointercancel' && last.t - first.t > 4 && e.timeStamp - last.t < 90) vpx = (last.x - first.x) / (last.t - first.t) * 1000;
    var v = -vpx / pager.W;                              // pages/s, positive = toward the next face

    if (pager.fade) {
      var moved = p.anchorX - e.clientX;
      if (Math.abs(vpx) > 350) step(v > 0 ? 1 : -1);
      else if (Math.abs(moved) > 56) step(moved > 0 ? 1 : -1);
      return;
    }
    // A flick decides by the SIGN of its velocity; a slow release by where the page is. Never more than one
    // page from where the drag began — this is paging, not scrolling.
    var target = Math.abs(vpx) > 320 ? (v > 0 ? Math.floor(pager.pos) + 1 : Math.ceil(pager.pos) - 1) : Math.round(pager.pos);
    target = clamp(clamp(target, p.origin - 1, p.origin + 1), 0, pager.max());
    setIndex(target, true);
    // The spring starts at the finger's velocity. Only a violent flick released right next to its target is
    // trimmed: v − ω·d is what turns into overshoot, and 1.4 pages/s of it is ≈3% of a page — a breath, not a
    // glimpse of the face after next.
    var d = target - pager.pos, w = 2 * Math.PI / SPRING_FLICK.response, dir = d < 0 ? -1 : 1;
    v = clamp(v, -14, 14);
    if (v * dir > w * Math.abs(d) + 1.4) v = dir * (w * Math.abs(d) + 1.4);
    pager.spring(target, v, SPRING_FLICK);
  }

  // Wheel / trackpad: one horizontal swipe = one page, however long its inertia tail is.
  var wheel = { acc: 0, locked: false, quiet: 0 };
  function inScrub(t) { return !!(t && t.closest && t.closest('[data-scrub]')); }
  function onWheel(e) {
    wake();
    if (sheetOpen && ui.sheet.contains(e.target)) return;
    if (explain.open) { if (!ui.explain.contains(e.target)) e.preventDefault(); return; }   // the sheet scrolls; nothing pages
    if (inScrub(e.target)) return;
    var dx = e.deltaX, dy = e.deltaY;
    if (e.shiftKey && dx === 0) { dx = dy; dy = 0; }
    if (Math.abs(dx) <= Math.abs(dy)) return;
    e.preventDefault();                                  // keep the browser's back/forward swipe out of it
    if (e.deltaMode === 1) dx *= 30;
    clearTimeout(wheel.quiet);
    wheel.quiet = setTimeout(function () { wheel.locked = false; wheel.acc = 0; }, 170);
    if (wheel.locked) return;
    wheel.acc += dx;
    if (Math.abs(wheel.acc) > 36) { wheel.locked = true; step(wheel.acc > 0 ? 1 : -1); wheel.acc = 0; }
  }

  function onKeyDown(e) {
    onUserWake();
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (sheetOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(true); }
      else if (e.key === 'Tab') trapTab(e);
      return;                                            // arrows belong to the sheet's controls while it is open
    }
    if (explain.open) {
      if (e.key === 'Escape') { e.preventDefault(); explainClose(true); }
      else if (e.key === 'Tab') explainTrapTab(e);
      return;                                            // no paging under an open explanation
    }
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (inScrub(t)) return;                              // arrows, Home/End, digits and Escape belong to the slider
    if ((e.key === 'Enter' || e.key === ' ') && explainFromEvent(e)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(pager.max()); }
    else if (/^[1-9]$/.test(e.key) && +e.key <= pages.length) { e.preventDefault(); go(+e.key - 1); }
  }

  function setMotionMode() {
    pager.fade = state.reducedMotion;
    ui.pager.classList.toggle('is-fade', pager.fade);
    ui.stage.classList.toggle('no-motion', state.reducedMotion);
    pager.stop(); pager.pos = pager.target = pager.index; pager.vel = 0;
    pager.render();
  }

  // ── Chrome: dots + settings affordance, gone after 4 s of stillness ────────────────────
  var idleTimer = 0, lastPt = { x: -1, y: -1 }, sheetOpen = false;
  function wake(ms) {
    html.classList.remove('desk-idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(goIdle, ms || 4000);
  }
  function goIdle() {
    if (sheetOpen || explain.open || scrub.active) { idleTimer = setTimeout(goIdle, 1000); return; }   // suspended, not cancelled
    html.classList.add('desk-idle');
    if (coach.on) { coach.on = false; setTimeout(function () { if (!coach.on) ui.coach.hidden = true; }, 950); }
  }
  // One-time coach line. Shown a few seconds after the very first load, and once more the first time the user
  // wakes the chrome; then never again (flag in the settings store). It lives in the chrome, so it fades with it.
  var coach = { on: false, shows: 0 };
  function coachShow() {
    if (store.coached || coach.on || sheetOpen || explain.open || !ui.track.querySelector('[data-explain]')) return false;
    coach.on = true; coach.shows++;
    ui.coach.hidden = false;
    if (coach.shows >= 2) { store.coached = true; save(); }
    return true;
  }
  function onUserWake() {
    var wasIdle = html.classList.contains('desk-idle');
    wake();
    if (wasIdle && coach.shows === 1) coachShow();
  }

  // ── Explain: tap a thing, read what it is ──────────────────────────────────────────────
  // Faces mark elements with data-explain="key" and provide explain(key, ctx) → content. The shell owns the
  // sheet: a right-hand column in landscape, a bottom sheet (drag down to dismiss) in portrait. Nothing pauses.
  var explain = { open: false, p: 0, v: 0, target: 0, raf: 0, last: 0, trigger: null, mode: 'side', drag: null, hideTimer: 0 };
  var EXPLAIN_W = 2 * Math.PI / 0.36;                    // critically damped, response 0.36 s

  function explainFromEvent(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-explain]') : null;
    var entry = pages[pager.index];
    if (!t || !entry || !entry.root || !entry.root.contains(t)) return false;
    if (e.type === 'keydown' && /^(BUTTON|A|INPUT|SUMMARY)$/.test(t.tagName)) return false;   // these click themselves
    if (e.type === 'click' && explain.swallowClick) { explain.swallowClick = false; return false; }
    if (scrub.active && !scrub.returning) return false;  // the end of a scrub drag is not a question
    var content = safe(entry, 'explain', t.getAttribute('data-explain'), ctxFor(entry));
    if (!content || typeof content !== 'object') return false;
    e.preventDefault();
    return explainOpen(content, t);
  }
  function safeUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u) ? u : ''; }
  function explainOpen(content, trigger) {
    if (!started || !content || typeof content !== 'object') return false;
    if (sheetOpen) closeSheet(false);
    if (scrub.active) scrubFinish();
    // In `zh` the whole sheet is Chinese (lang on the sheet itself; titleEn, if a face uses it, is pinyin).
    // In `en` the sheet is English and only the …Zh fields are marked as Chinese.
    var c = content, h = '', isZh = lang === 'zh';
    var zhAttr = isZh ? '' : ' lang="zh-CN"';
    ui.explain.setAttribute('lang', isZh ? 'zh-CN' : 'en');
    ui.explainClose.setAttribute('aria-label', tr('close'));
    if (c.eyebrow) h += '<p class="desk-explain-eyebrow">' + escHtml(c.eyebrow) + '</p>';
    if (c.titleZh) h += '<h2 class="desk-explain-zh" id="desk-explain-title"' + zhAttr + '>' + escHtml(c.titleZh) + '</h2>';
    if (c.titleEn) h += '<p class="desk-explain-en"' + (c.titleZh ? '' : ' id="desk-explain-title"') + (isZh ? ' lang="zh-Latn"' : '') + '>' + escHtml(c.titleEn) + '</p>';
    ui.explainTitle.innerHTML = h;
    h = '';
    if (c.lead) h += '<p class="desk-explain-lead">' + escHtml(c.lead) + '</p>';
    (Array.isArray(c.body) ? c.body : c.body ? [c.body] : []).slice(0, 6).forEach(function (para) { if (para) h += '<p>' + escHtml(para) + '</p>'; });
    var facts = (Array.isArray(c.facts) ? c.facts : []).filter(function (f) { return f && (f.label || f.value); }).slice(0, 8);
    if (facts.length) {
      h += '<dl class="desk-explain-facts">' + facts.map(function (f) {
        return '<div><dt>' + escHtml(f.label) + '</dt><dd>' + escHtml(f.value) +
               (f.valueZh ? ' <span class="desk-explain-gloss"' + zhAttr + '>' + escHtml(f.valueZh) + '</span>' : '') + '</dd></div>';
      }).join('') + '</dl>';
    }
    var share = c.share && typeof c.share === 'object' && typeof c.share.draw === 'function' ? c.share : null;
    if (share) {                                         // one quiet text control; the face paints the card
      h += '<p class="desk-explain-share"><button type="button" data-share>' + escHtml(tr('share')) + '</button>' +
           '<span class="desk-explain-status" role="status" aria-live="polite"></span></p>';
    }
    if (c.source && c.source.name) {
      var su = safeUrl(c.source.url);
      h += '<p class="desk-explain-source">' + escHtml(tr('source')) + (su ? '<a href="' + escHtml(su) + '" target="_blank" rel="noopener noreferrer">' + escHtml(c.source.name) + '</a>' : escHtml(c.source.name)) + '</p>';
    }
    if (c.action && c.action.label && safeUrl(c.action.url)) {     // the one place a way out to commerce may appear
      h += '<p class="desk-explain-action"><a href="' + escHtml(safeUrl(c.action.url)) + '" target="_blank" rel="noopener noreferrer">' + escHtml(c.action.label) + '</a>' +
           (c.action.disclosure ? '<small>' + escHtml(c.action.disclosure) + '</small>' : '') + '</p>';
    }
    ui.explainBody.innerHTML = h;
    ui.explainBody.scrollTop = 0;
    shareAttach(share);
    ui.explain.setAttribute('aria-labelledby', 'desk-explain-title');

    if (!explain.open) explain.trigger = trigger && trigger.focus ? trigger : doc.activeElement;
    explain.open = true;
    explain.mode = getComputedStyle(ui.explain).getPropertyValue('--explain-mode').trim() === 'bottom' ? 'bottom' : 'side';
    clearTimeout(explain.hideTimer);
    if (ui.explain.hidden) { ui.explain.hidden = false; explainRender(); }   // first frame already off-screen
    ui.explain.removeAttribute('inert');
    html.classList.add('desk-explaining');
    if (!store.coached) { store.coached = true; save(); }           // they found it; no need to be told
    if (coach.on) { coach.on = false; ui.coach.hidden = true; }
    dropPointer();
    explainSpring(1, undefined);
    wake();
    ui.explain.focus({ preventScroll: true });
    return true;
  }
  function explainClose(restoreFocus, v0) {
    if (!explain.open) return;
    explain.open = false;
    html.classList.remove('desk-explaining');
    ui.explain.setAttribute('inert', '');
    var t = explain.trigger; explain.trigger = null;
    if (restoreFocus !== false && t && t.isConnected && t.focus && !t.closest('[inert]')) {
      t.focus({ preventScroll: true });
      // Closed by a tap outside: the tap itself then moves focus to <body>. Put it back once it has.
      setTimeout(function () {
        if (!explain.open && (doc.activeElement === doc.body || !doc.activeElement) && t.isConnected) t.focus({ preventScroll: true });
      }, 0);
    }
    else if (ui.explain.contains(doc.activeElement)) doc.activeElement.blur();
    explainSpring(0, v0);
    wake();
  }
  function explainRender() {
    var p = explain.p, q = clamp(p, 0, 1), node = ui.explain;
    if (state.reducedMotion) { node.style.transform = 'none'; node.style.opacity = q.toFixed(3); }
    else {
      var off = ((1 - Math.min(p, 1.04)) * 100).toFixed(3) + '%';
      node.style.transform = explain.mode === 'bottom' ? 'translate3d(0,' + off + ',0)' : 'translate3d(' + off + ',0,0)';
      node.style.opacity = '';
    }
    ui.stage.style.opacity = q > 0.001 ? (1 - 0.32 * q).toFixed(3) : '';   // the face stays, a little quieter
  }
  function explainSettled() {
    if (explain.target === 0) { ui.explain.hidden = true; ui.explainBody.innerHTML = ''; explain.share = null; }
  }

  // ── Share card: the face paints a canvas, the shell turns it into a PNG and hands it over ──
  // Nothing leaves without the user's own tap. The system share sheet when it takes files, otherwise a plain
  // download. The picture is prepared shortly after the sheet opens so the tap itself can go straight to
  // navigator.share (Safari forgets the user gesture if too much happens in between).
  function shareAttach(def) {
    explain.share = null;
    var btn = ui.explainBody.querySelector('[data-share]');
    if (!def || !btn) return;
    var sh = explain.share = { def: def, building: null, busy: false };
    var status = btn.parentNode.querySelector('.desk-explain-status');
    btn.addEventListener('click', function () { shareRun(sh, btn, status); });
    setTimeout(function () { if (explain.share === sh && explain.open) shareBuild(sh).catch(function () {}); }, 700);
  }
  function shareBuild(sh) {
    if (sh.building) return sh.building;
    var job = sh.building = new Promise(function (resolve, reject) {
      var cv = doc.createElement('canvas');
      cv.width = 1080; cv.height = 1350;                 // 4:5; the face may resize it
      Promise.resolve().then(function () { return sh.def.draw(cv); }).then(function () {
        // toBlob() is scheduled at the browser's leisure and can sit for seconds on a busy or backgrounded
        // page; after 1.2 s the same picture is encoded synchronously instead.
        var late = setTimeout(function () {
          try {
            var bin = atob(cv.toDataURL('image/png').split(',')[1] || ''), bytes = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            if (bytes.length) resolve(new Blob([bytes], { type: 'image/png' })); else reject(new Error('empty card'));
          } catch (err) { reject(err); }
        }, 1200);
        cv.toBlob(function (b) { clearTimeout(late); if (b) resolve(b); else reject(new Error('empty card')); }, 'image/png');
      }).catch(reject);
    });
    job.catch(function () { if (sh.building === job) sh.building = null; });   // a failed card may be tried again
    return job;
  }
  function shareDownload(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = el('a', '', { href: url, download: name });
    a.style.display = 'none';
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return 'saved';
  }
  function shareRun(sh, btn, status) {
    if (sh.busy) return;
    sh.busy = true;
    btn.setAttribute('aria-busy', 'true');
    status.textContent = '';
    var name = String(sh.def.filename || 'ccchina-card').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').replace(/\.png$/i, '').slice(0, 80) + '.png';
    shareBuild(sh).then(function (blob) {
      var file = null, ok = false;
      try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
      try { ok = !!(file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { ok = false; }
      if (!ok) return shareDownload(blob, name);
      var data = { files: [file] };
      if (sh.def.title) data.title = String(sh.def.title);
      if (sh.def.text) data.text = String(sh.def.text);
      return navigator.share(data).then(function () { return 'shared'; }, function (err) {
        if (err && err.name === 'AbortError') return 'cancelled';          // they changed their mind: say nothing
        return shareDownload(blob, name);                                  // the system refused: the file, then
      });
    }).then(function (how) {
      if (how === 'saved') status.textContent = tr('shareSaved');
    }, function (err) {
      console.error('[CCDesk] share card failed', err);
      status.textContent = tr('shareFailed');
    }).then(function () { sh.busy = false; btn.removeAttribute('aria-busy'); });
  }
  function explainSpring(target, v0) {
    explain.target = target;
    if (typeof v0 === 'number') explain.v = v0;
    if (state.reducedMotion) {                           // fade, driven by a CSS transition on opacity
      if (explain.raf) { cancelAnimationFrame(explain.raf); explain.raf = 0; }
      if (target === 1) { explain.p = 0; explainRender(); void ui.explain.offsetWidth; }
      explain.p = target; explain.v = 0; explainRender();
      clearTimeout(explain.hideTimer);
      if (target === 0) explain.hideTimer = setTimeout(function () { if (!explain.open) explainSettled(); }, 240);
      return;
    }
    if (!explain.raf) { explain.last = performance.now(); explain.raf = requestAnimationFrame(explainStep); }
  }
  function explainStep(t) {
    explain.raf = 0;
    var dt = clamp((t - explain.last) / 1000, 0, 0.064); explain.last = t;
    var n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (var i = 0; i < n; i++) {
      explain.v += (-EXPLAIN_W * EXPLAIN_W * (explain.p - explain.target) - 2 * EXPLAIN_W * explain.v) * h;
      explain.p += explain.v * h;
    }
    if (Math.abs(explain.p - explain.target) < 0.0008 && Math.abs(explain.v) < 0.02) {
      explain.p = explain.target; explain.v = 0; explainRender(); explainSettled();
      return;
    }
    explainRender();
    explain.raf = requestAnimationFrame(explainStep);
  }
  function explainTrapTab(e) {
    var stops = Array.prototype.slice.call(ui.explain.querySelectorAll('button, a[href], [tabindex="0"]'));
    if (!stops.length) { e.preventDefault(); return; }
    var i = stops.indexOf(doc.activeElement);
    e.preventDefault();
    stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus({ preventScroll: true });
  }
  // Portrait: the sheet's head is a handle. It tracks the finger 1:1, resists being pulled up past open, and on
  // release either falls shut or springs back — decided by velocity first, position second.
  function explainDragDown(e) {
    if (explain.mode !== 'bottom' || !explain.open || explain.drag || state.reducedMotion) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest && e.target.closest('button, a')) return;
    explain.drag = { id: e.pointerId, y0: e.clientY, p0: explain.p, h: Math.max(1, ui.explain.offsetHeight), moved: false, samples: [{ t: e.timeStamp, y: e.clientY }] };
    if (explain.raf) { cancelAnimationFrame(explain.raf); explain.raf = 0; }
    explain.v = 0;
    try { ui.explainHead.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function explainDragMove(e) {
    var d = explain.drag;
    if (!d || e.pointerId !== d.id) return;
    var dy = e.clientY - d.y0;
    if (!d.moved && Math.abs(dy) < 4) return;
    d.moved = true;
    d.samples.push({ t: e.timeStamp, y: e.clientY });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > 100) d.samples.shift();
    var p = d.p0 - dy / d.h;
    if (p > 1) { var over = (p - 1) * d.h; p = 1 + (over * d.h * 0.55 / (d.h + 0.55 * over)) / d.h * 0.25; }   // a firm ceiling
    explain.p = Math.max(p, 0);
    explainRender();
  }
  function explainDragUp(e) {
    var d = explain.drag;
    if (!d || e.pointerId !== d.id) return;
    explain.drag = null;
    try { ui.explainHead.releasePointerCapture(e.pointerId); } catch (err) {}
    if (!d.moved) return;
    var s = d.samples, a = s[0], b = s[s.length - 1], vy = 0;
    if (e.type !== 'pointercancel' && b.t - a.t > 4 && e.timeStamp - b.t < 90) vy = (b.y - a.y) / (b.t - a.t) * 1000;   // px/s, down is +
    var v = clamp(-vy / d.h, -12, 12);
    if (vy > 500 || (vy > -200 && explain.p < 0.6)) explainClose(true, v);
    else explainSpring(1, Math.min(v, 2));
  }
  function onAnyPointerMove(e) {
    // Browsers re-fire mousemove when content moves under a still cursor; only real travel counts.
    if (e.screenX === lastPt.x && e.screenY === lastPt.y) return;
    lastPt.x = e.screenX; lastPt.y = e.screenY;
    onUserWake();
  }
  function buildDots() {
    ui.dots.textContent = '';
    ui.dotEls = [];
    ui.dots.hidden = pages.length < 2;
    pages.forEach(function (entry, i) {
      var b = el('button', 'desk-dot', { type: 'button', 'aria-label': faceName(entry) });
      b.addEventListener('click', function () { go(i); });
      ui.dots.appendChild(b);
      ui.dotEls.push(b);
    });
  }

  // ── Settings sheet ─────────────────────────────────────────────────────────────────────
  var canWake = 'wakeLock' in navigator;
  var canFull = !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  var canGeo = 'geolocation' in navigator;

  // In `en` every label keeps its small Chinese twin (the pattern the sheet has always had); in `zh` it is
  // Chinese only. Rows run: who is looking (language, place, interests, location), then the screen itself.
  function lab(k) { return lang === 'zh' ? S.zh[k] : S.en[k] + '<small lang="zh-CN">' + S.zh[k] + '</small>'; }
  function seg(name, value, k, type) {
    return '<label><input class="desk-sr" type="' + (type || 'radio') + '" name="' + name + '" value="' + value + '"><span>' +
           (typeof k === 'string' ? lab(k) : k.html) + '</span></label>';
  }
  function group(k, name, inner, extra) {
    return '<fieldset class="desk-row is-stack">' +
      '<legend class="desk-sr">' + tr(k) + '</legend>' +
      '<div class="desk-label" aria-hidden="true">' + lab(k) + '</div>' +
      '<div class="desk-seg' + (name === 'desk-interest' ? ' is-multi' : name === 'desk-place' ? ' is-fit' : '') + '">' + inner + '</div>' + (extra || '') +
    '</fieldset>';
  }
  function buildSheet() {
    var s = ui.sheet;
    s.setAttribute('aria-label', tr('sheet'));
    s.innerHTML = '<div class="desk-rows">' +
      group('language', 'desk-lang',
        seg('desk-lang', 'auto', 'auto') + seg('desk-lang', 'en', { html: '<span lang="en">English</span>' }) +
        seg('desk-lang', 'zh', { html: '<span lang="zh-CN">中文</span>' })) +
      group('iam', 'desk-place', seg('desk-place', 'auto', 'auto') + seg('desk-place', 'china', 'inChina') + seg('desk-place', 'abroad', 'elsewhere')) +
      group('showMe', 'desk-interest',
        seg('desk-interest', 'food', 'food', 'checkbox') + seg('desk-interest', 'places', 'places', 'checkbox') + seg('desk-interest', 'customs', 'customs', 'checkbox')) +
      group('location', 'desk-location',
        seg('desk-location', 'auto', 'locAuto') + (canGeo ? seg('desk-location', 'geo', 'locGeo') : ''),
        '<p class="desk-status" data-location-status role="status" aria-live="polite"></p>') +
      group('appearance', 'desk-appearance', seg('desk-appearance', 'auto', 'auto') + seg('desk-appearance', 'day', 'day') + seg('desk-appearance', 'night', 'night')) +
      '<label class="desk-row" data-row="wake"><span class="desk-label">' + lab('wake') +
        '<span class="desk-status" data-wake-note role="status" hidden>' + tr('wakeNote') + '</span></span>' +
        '<input class="desk-sr" type="checkbox" role="switch" data-set="wake"><span class="desk-switch" aria-hidden="true"></span></label>' +
      '<label class="desk-row" data-row="full"><span class="desk-label">' + lab('full') + '</span>' +
        '<input class="desk-sr" type="checkbox" role="switch" data-set="full"><span class="desk-switch" aria-hidden="true"></span></label>' +
      '<div class="desk-row"><a href="../#today">' + lab('back') + '</a></div>' +
      '</div>';
    ui.status = s.querySelector('[data-location-status]');
    ui.wakeBox = s.querySelector('[data-set="wake"]');
    ui.wakeNote = s.querySelector('[data-wake-note]');
    ui.fullBox = s.querySelector('[data-set="full"]');
    s.querySelector('[data-row="wake"]').hidden = !canWake;
    s.querySelector('[data-row="full"]').hidden = !canFull;
    syncSheet();
  }
  function onSheetChange(e) {
    var t = e.target;
    if (t.name === 'desk-appearance') {
      forcedAppearance = null;                           // an explicit choice outranks ?appearance=
      store.appearance = t.value; save(); refresh();
    } else if (t.name === 'desk-lang') {
      qaLang = null;                                     // … and ?lang=
      store.lang = t.value; save(); applyLang();
    } else if (t.name === 'desk-place') {
      qaPlace = null;
      store.place = t.value; save(); refresh();          // refresh() recomputes the profile and tells every face
    } else if (t.name === 'desk-interest') {
      qaInterests = null;
      var on = Array.prototype.filter.call(ui.sheet.querySelectorAll('input[name="desk-interest"]'), function (n) { return n.checked; })
        .map(function (n) { return n.value; });
      store.interests = cleanInterests(on); save();      // the last one switched off means "everything" again
      syncSheet(); refresh();
    } else if (t.name === 'desk-location') {
      if (t.value === 'geo') requestGeo();
      else { store.locMode = 'auto'; save(); locationNote = ''; refresh(); }
    } else if (t === ui.wakeBox) {
      store.wake = t.checked; save(); syncWake();
    } else if (t === ui.fullBox) {
      toggleFullscreen(t.checked);
    }
  }
  // The language changed: every word the shell owns is rewritten in place, then every face hears about it.
  function applyLang() {
    var next = resolveLang();
    if (next === lang) return;
    lang = next;
    markLang();
    if (!started) return;
    if (explain.open) explainClose(false);               // its words were written in the other language
    localiseChrome();
    headKey = ''; renderHead();
    updateFaces();
  }
  function localiseChrome() {
    ui.headTag.setAttribute('aria-label', tr('previewLabel'));
    ui.headTag.textContent = tr('previewLong');
    ui.empty.textContent = tr('empty');
    ui.coach.textContent = tr('coach');
    ui.dots.setAttribute('aria-label', tr('faces'));
    ui.settingsBtn.setAttribute('aria-label', tr('settings'));
    ui.explainClose.setAttribute('aria-label', tr('close'));
    registry.forEach(function (entry) { if (entry.root) entry.root.setAttribute('aria-label', faceName(entry)); });
    pages.forEach(function (entry, i) { if (ui.dotEls[i]) ui.dotEls[i].setAttribute('aria-label', faceName(entry)); });
    // The sheet is rebuilt; whoever had the focus inside it gets it back on the same control.
    var a = doc.activeElement, had = a && ui.sheet.contains(a) ? { name: a.name, value: a.value, set: a.getAttribute('data-set'), link: a.tagName === 'A' } : null;
    var top = ui.sheet.scrollTop;
    buildSheet();
    ui.sheet.scrollTop = top;
    if (had) {
      var again = had.set ? ui.sheet.querySelector('[data-set="' + had.set + '"]')
        : had.link ? ui.sheet.querySelector('a')
        : ui.sheet.querySelector('input[name="' + had.name + '"][value="' + had.value + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  }
  function check(name, value) {
    var r = ui.sheet.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (r) r.checked = true;
  }
  function syncSheet() {
    var pref = forcedAppearance || store.appearance;
    check('desk-appearance', pref === 'day' || pref === 'night' ? pref : 'auto');
    check('desk-location', store.locMode === 'geo' && store.geo ? 'geo' : 'auto');
    check('desk-lang', qaLang || (store.lang === 'en' || store.lang === 'zh' ? store.lang : 'auto'));
    check('desk-place', qaPlace || (store.place === 'china' || store.place === 'abroad' ? store.place : 'auto'));
    var liked = qaInterests || cleanInterests(store.interests);
    Array.prototype.forEach.call(ui.sheet.querySelectorAll('input[name="desk-interest"]'), function (n) { n.checked = liked.indexOf(n.value) >= 0; });
    ui.wakeBox.checked = store.wake !== false;
    renderWake();
    ui.fullBox.checked = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    renderLocationStatus();
  }
  var locationNote = '';                                 // a key into S, shown instead of the coordinates
  function renderLocationStatus() {
    var l = state.location;
    if (!l) return;
    var where = Math.abs(l.lat).toFixed(1) + '°' + (l.lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(l.lon).toFixed(1) + '°' + (l.lon >= 0 ? 'E' : 'W');
    var how = tr(l.source === 'geolocation' ? 'locDevice' : l.source === 'query' ? 'locQuery' : 'locZone');
    var text = locationNote ? tr(locationNote) : (where + ' · ' + how);
    if (ui.status.textContent !== text) ui.status.textContent = text;
  }
  // The ONLY place that can raise the browser's location prompt — and only from the user's own click.
  function requestGeo() {
    var prevMode = store.locMode, settled = false;
    locationNote = 'geoAsking'; renderLocationStatus();
    // Browsers never call back when the prompt is simply dismissed; after 20 s we put things back ourselves.
    var giveUp = setTimeout(function () {
      if (settled) return;
      settled = true;
      store.locMode = prevMode === 'geo' && store.geo ? 'geo' : 'auto'; save();
      locationNote = ''; syncSheet(); refresh();
      locationNote = 'geoSilent'; renderLocationStatus(); locationNote = '';
    }, 20000);
    navigator.geolocation.getCurrentPosition(function (p) {
      if (settled) return;
      settled = true; clearTimeout(giveUp);
      store.geo = { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100, at: Date.now() };
      store.locMode = 'geo'; save();
      locationNote = ''; syncSheet(); refresh();
    }, function () {
      if (settled) return;
      settled = true; clearTimeout(giveUp);
      store.locMode = 'auto'; save();
      syncSheet();
      locationNote = 'geoFailed'; renderLocationStatus();
      locationNote = '';
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 86400000 });
  }

  var lastFocus = null;
  function openSheet() {
    if (sheetOpen) return;
    sheetOpen = true;
    lastFocus = doc.activeElement;
    syncSheet();
    ui.sheet.classList.add('is-open');
    ui.sheet.removeAttribute('inert');
    ui.settingsBtn.setAttribute('aria-expanded', 'true');
    wake();
    var first = ui.sheet.querySelector('input:checked') || ui.sheet.querySelector('input, a');
    if (first) first.focus({ preventScroll: true });
  }
  function closeSheet(restoreFocus) {
    if (!sheetOpen) return;
    sheetOpen = false;
    ui.sheet.classList.remove('is-open');
    ui.sheet.setAttribute('inert', '');
    ui.settingsBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) ui.settingsBtn.focus({ preventScroll: true });
    wake();
  }
  function trapTab(e) {
    // Focus cycles through the sheet's controls and its button; a radio group is a single stop.
    var stops = Array.prototype.filter.call(ui.sheet.querySelectorAll('input, a[href]'), function (n) {
      if (n.closest('[hidden]')) return false;
      if (n.type === 'radio' && !n.checked) return false;
      return true;
    });
    stops.push(ui.settingsBtn);
    var i = stops.indexOf(doc.activeElement);
    e.preventDefault();
    var nextStop = stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length] || stops[0];
    nextStop.focus({ preventScroll: true });
  }

  // ── Wake lock and fullscreen ───────────────────────────────────────────────────────────
  // Called from start, every refresh (each minute), every pointerdown and every visibility change, so a lock the
  // system released or refused is asked for again without anyone having to open settings.
  var wakeSentinel = null, wakePending = false, wakeRefused = false, wakeAsked = 0;
  function syncWake(patient) {
    if (!canWake) return;
    var want = store.wake !== false && !doc.hidden;
    if (want && !wakeSentinel && !wakePending && !(patient && Date.now() - wakeAsked < 30000)) {
      wakePending = true; wakeAsked = Date.now();
      var req;
      try { req = navigator.wakeLock.request('screen'); } catch (e) { req = Promise.reject(e); }
      req.then(function (s) {
        wakePending = false; wakeSentinel = s; wakeRefused = false;
        s.addEventListener('release', function () { if (wakeSentinel === s) wakeSentinel = null; renderWake(); });
        renderWake();
        if (store.wake === false || doc.hidden) syncWake();
      }, function () { wakePending = false; wakeRefused = true; renderWake(); });   // battery saver, policy, no gesture yet
    } else if (!want && wakeSentinel) {
      var s = wakeSentinel; wakeSentinel = null;
      s.release().catch(function () {});
    }
    if (!want) wakeRefused = false;
    renderWake();
  }
  function renderWake() {                                // the switch is the wish; the note is the truth
    if (!ui.wakeNote) return;
    var failing = store.wake !== false && !wakeSentinel && wakeRefused;
    if (ui.wakeNote.hidden === failing) ui.wakeNote.hidden = !failing;
  }
  function toggleFullscreen(on) {
    try {
      var p;
      if (on) p = html.requestFullscreen ? html.requestFullscreen({ navigationUI: 'hide' }) : html.webkitRequestFullscreen();
      else if (doc.fullscreenElement || doc.webkitFullscreenElement) p = doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen();
      if (p && p.catch) p.catch(function () { syncSheet(); });
    } catch (e) { syncSheet(); }
  }

  // ── Burn-in care: a 3:4 Lissajous, a pixel or so every few minutes ─────────────────────
  var driftTimer = 0, driftN = 0;
  var driftEvery = Math.max(5, parseFloat(qs.get('drift')) || 180) * 1000;   // ?drift=<seconds> for QA, never under 5 s
  function driftStep() {
    driftN++;
    var a = driftN * 2 * Math.PI / 47, dpr = window.devicePixelRatio || 1;
    var x = Math.round(3 * Math.sin(3 * a) * dpr) / dpr, y = Math.round(2 * Math.sin(4 * a) * dpr) / dpr;
    ui.stage.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  }
  function scheduleDrift() {
    clearInterval(driftTimer);
    if (!doc.hidden) driftTimer = setInterval(driftStep, driftEvery);
  }

  // ── Visibility: everything stops while nobody can see it ───────────────────────────────
  function onVisibility() {
    dropPointer();
    if (scrub.active) scrubFinish();
    if (doc.hidden) {
      clearTimeout(tickTimer); clearInterval(driftTimer);
      if (pager.raf) { pager.stop(); pager.pos = pager.target; pager.vel = 0; pager.render(); }
      syncActive();                                      // deactivates the visible face
    } else {
      try { refresh(); }                                 // update() first, with fresh time …
      finally { syncActive(); scheduleTick(); scheduleDrift(); }   // … then activate()
    }
    syncWake();
  }

  // ── Start ──────────────────────────────────────────────────────────────────────────────
  function start() {
    if (started) return;
    var host = doc.getElementById('desk') || doc.body.appendChild(el('main', 'desk', { id: 'desk' }));
    host.classList.add('desk');

    ui.light = host.appendChild(el('div', 'desk-light', { 'aria-hidden': 'true' }));
    ui.lightDay = ui.light.appendChild(el('div', 'desk-light-day'));
    ui.light.appendChild(el('div', 'desk-light-night'));
    host.appendChild(el('div', 'desk-grain', { 'aria-hidden': 'true' }));
    ui.stage = host.appendChild(el('div', 'desk-stage'));
    ui.pager = ui.stage.appendChild(el('div', 'desk-pager'));
    ui.track = ui.pager.appendChild(el('div', 'desk-track'));
    ui.head = ui.stage.appendChild(el('header', 'desk-head'));
    ui.headTime = ui.head.appendChild(el('time'));
    ui.headDate = ui.headTime.appendChild(el('span', 'desk-head-date'));
    ui.headClock = ui.headTime.appendChild(el('span', 'desk-head-clock'));
    ui.headTag = ui.head.appendChild(el('button', 'desk-head-preview', { type: 'button', hidden: '' }));
    ui.headTag.addEventListener('click', scrubEnd);
    ui.empty = host.appendChild(el('p', 'desk-empty'));
    ui.chrome = host.appendChild(el('div', 'desk-chrome'));
    ui.dots = ui.chrome.appendChild(el('nav', 'desk-dots'));
    ui.dotEls = [];
    ui.settingsBtn = ui.chrome.appendChild(el('button', 'desk-settings-btn', {
      type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 'desk-sheet'
    }));
    ui.settingsBtn.innerHTML = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">' +
      '<path d="M2 5.5h5.2M11.2 5.5H16M2 12.5h2.8M8.8 12.5H16"/><circle cx="9.2" cy="5.5" r="2"/><circle cx="6.8" cy="12.5" r="2"/></svg>';
    ui.sheet = ui.chrome.appendChild(el('div', 'desk-sheet', { id: 'desk-sheet', role: 'dialog', 'aria-modal': 'true', inert: '' }));
    ui.sheet.addEventListener('change', onSheetChange);

    ui.coach = ui.chrome.appendChild(el('p', 'desk-coach', { hidden: '' }));
    ui.explain = host.appendChild(el('aside', 'desk-explain', { role: 'dialog', 'aria-modal': 'true', tabindex: '-1', hidden: '', inert: '' }));
    ui.explainHead = ui.explain.appendChild(el('div', 'desk-explain-head'));
    ui.explainHead.appendChild(el('span', 'desk-explain-grab', { 'aria-hidden': 'true' }));
    ui.explainTitle = ui.explainHead.appendChild(el('div', 'desk-explain-title'));
    ui.explainClose = ui.explainHead.appendChild(el('button', 'desk-explain-close', { type: 'button' }));
    ui.explainClose.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>';
    ui.explainBody = ui.explain.appendChild(el('div', 'desk-explain-body', { tabindex: '0' }));
    ui.explainClose.addEventListener('click', function () { explainClose(true); });
    ui.explainHead.addEventListener('pointerdown', explainDragDown);
    ui.explainHead.addEventListener('pointermove', explainDragMove);
    ui.explainHead.addEventListener('pointerup', explainDragUp);
    ui.explainHead.addEventListener('pointercancel', explainDragUp);
    ui.track.addEventListener('click', explainFromEvent);   // runs after the pager's capture-phase drag filter

    pager.measure();
    refresh();                                           // state, appearance, light, accent — before any face mounts
    localiseChrome();                                    // every word of the chrome, and the settings sheet

    wantId = qs.get('face') || hashId() || (typeof store.face === 'string' ? store.face : null) || null;

    started = true;
    setMotionMode();
    if (qs.has('dev')) {                                 // QA faces: the first sync waits for them so #dev-b can open
      var dev = el('script', '', { src: 'faces/_placeholder.js' });
      dev.onload = dev.onerror = function () { syncFaces(); };
      doc.head.appendChild(dev);
      ui.empty.hidden = true;
    } else {
      syncFaces();
    }

    // Input
    ui.pager.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    ui.pager.addEventListener('dragstart', function (e) { e.preventDefault(); });
    ui.pager.addEventListener('click', function (e) {    // a drag is not a click on whatever it ended over
      if (e.timeStamp < suppressClickUntil) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointermove', onAnyPointerMove, { passive: true });
    window.addEventListener('pointerdown', function (e) {
      onUserWake();
      syncWake();                                        // a touch is a user gesture: the best moment to re-ask
      // Tapping outside the sheet only dismisses it. Without this the same tap's click would land on whatever
      // explainable thing sat underneath and open a new sheet, which reads as "it will not close".
      explain.swallowClick = false;
      if (explain.open && !ui.explain.contains(e.target)) { explainClose(true); explain.swallowClick = true; }
      if (sheetOpen && !ui.sheet.contains(e.target) && !ui.settingsBtn.contains(e.target)) closeSheet(false);
    }, true);
    ui.settingsBtn.addEventListener('click', function () { if (sheetOpen) closeSheet(true); else openSheet(); });

    window.addEventListener('blur', dropPointer);
    window.addEventListener('hashchange', function () {
      var id = hashId();
      if (id && indexOfId(id) >= 0 && indexOfId(id) !== pager.index) go(id);
    });
    var resizeQueued = false;
    window.addEventListener('resize', function () {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () {
        resizeQueued = false;
        pager.measure(); pager.render();
        if (explain.open || explain.p > 0) {
          explain.mode = getComputedStyle(ui.explain).getPropertyValue('--explain-mode').trim() === 'bottom' ? 'bottom' : 'side';
          explainRender();
        }
        snapshotTime(); renderHead(); updateFaces();
      });
    });
    window.addEventListener('languagechange', applyLang);   // only matters while the choice is Auto
    doc.addEventListener('visibilitychange', onVisibility);
    doc.addEventListener('fullscreenchange', syncSheet);
    doc.addEventListener('webkitfullscreenchange', syncSheet);
    if (mqReduce) {
      var onReduce = function () {
        state.reducedMotion = forceReduce || mqReduce.matches;
        setMotionMode(); refresh();
      };
      if (mqReduce.addEventListener) mqReduce.addEventListener('change', onReduce); else if (mqReduce.addListener) mqReduce.addListener(onReduce);
    }

    scheduleTick();
    scheduleDrift();
    setInterval(watchdog, 5000);
    syncWake();
    wake();
    if (!store.coached) setTimeout(function () { if (coachShow()) wake(6000); }, 2600);
    // QA: ?open=settings, or ?open=explain:<key> (the active face's explain(key); bare ?open=explain takes the
    // first explainable element). For screenshots of the sheets: the explain sheet arrives already settled, and
    // nothing that is stored changes.
    var qaOpen = qs.get('open') || '';
    if (qaOpen) setTimeout(function () {
      if (qaOpen === 'settings') { openSheet(); return; }
      var m = /^explain(?::(.*))?$/.exec(qaOpen), entry = pages[pager.index];
      if (!m || !entry || !entry.root) return;
      var node = null;
      if (m[1]) { try { node = entry.root.querySelector('[data-explain="' + m[1].replace(/["\\]/g, '\\$&') + '"]'); } catch (e) {} }
      else node = entry.root.querySelector('[data-explain]');
      var key = m[1] || (node && node.getAttribute('data-explain'));
      var content = key ? safe(entry, 'explain', key, ctxFor(entry)) : null;
      if (content && explainOpen(content, node) && !state.reducedMotion) {
        explain.p = 1; explain.v = 0; explainRender();   // already settled: headless captures cannot wait for a spring
      }
    }, 400);
    // Colour transitions switch on only after the first real paint.
    requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add('desk-ready'); }); });
  }

  window.CCDesk = {
    version: 1,
    registerFace: registerFace,
    start: start,
    now: function () { return new Date(clock.ms() + scrub.offset); },   // the time on show (scrubbed or not)
    realNow: function () { return new Date(clock.ms()); },
    explain: function (content) { return explainOpen(content, doc.activeElement); },
    explainClose: function () { explainClose(true); },
    scrub: scrubTo,
    scrubEnd: scrubEnd,
    go: function (idOrIndex) { return go(idOrIndex); },
    faces: function () { return pages.map(function (p) { return p.def.id; }); },
    seal: seal,
    lang: function () { return lang; },                  // 'en' | 'zh'
    pick: pick,                                          // pick({ en, zh }) → the string for the current language
    profile: profileCopy                                 // { place: 'china' | 'abroad' | null, interests: [...] }
  };
})();
