/* CCChina Desk — face `moon` 月 · Tonight’s Moon.

   The hero is the Moon as it looks right now: an orthographic sphere shaded per pixel on a 2D canvas.
   - Albedo: ../assets/moon-surface.jpg — NASA SVS "CGI Moon Kit" LROC colour map, 1024 × 512, simple
     cylindrical (equirectangular), 0° longitude in the centre, east to the right, north up
     (see ../assets/moon-surface.sources.json). Near side faces the viewer; north is up for a northern
     observer, so Mare Imbrium sits upper left and Tycho lower centre.
   - Tilt (round 4): the Moon hangs differently by place and hour. almanac.moonSky() gives the position angle
     of the bright limb (the light is shaded from that direction, so the terminator leans as it really does)
     and the parallactic angle (the whole disc is turned by it in CSS, so the zenith is up). Near the equator
     a young crescent therefore lies like a bowl; south of the equator everything comes out upside down
     without a special case. Below the horizon it is drawn as it hangs when highest.
   - Light: the sun direction follows the true elongation, almanac.moon(now).phase, so the terminator is the
     correct ellipse. Shading is a Lommel-Seeliger / Lambert blend (a full Moon is a nearly flat disc, not a
     plastic ball), a soft limb, and faint earthshine near new moon.
   - Night: the disc is light on ink-black — pixels carry their brightness in alpha, so the dark side IS the
     paper. Day: the lit part is a cool pale reserve with the maria as soft grey, set off by a tight wash
     that hugs only the lit limb; the unlit limb is a hairline, so the whole disc always reads as a circle.
   The bitmap is painted only when the phase (every ~18 min), the size or the appearance changes — there is
   no periodic work.
   - Scrubbing (round 3): the ruler is a slider and the disc itself can be dragged; both call CCDesk.scrub().
     While ctx.scrubbing the disc is shaded into a small bitmap (FAST_PX across, a few ms) that is CSS-scaled;
     the full bitmap is painted once the scrub rests and the two cross-fade.
   - Language (round 4): ctx.lang 'en' | 'zh'. English keeps the Chinese term as the hero with a plain gloss;
     Chinese drops every gloss and is written on its own terms (see `langOf`, the two explain functions).
   - Scene (round 5): tapping the Moon pulls the camera back into a fixed Sun–Earth–Moon frame (see CAM below).
     The same disc rides its orbit, tidally locked (the texture turns once per orbit, so the seas pass out of
     sight and return); the Earth is a Blue Marble globe (clouds baked in) turning with sidereal time under the
     fixed sunlight; the Sun is an archival SDO contrast map turning in ~27 days. Scrubbing walks the Moon
     around the orbit on one continuous clock; "Back to Moon" returns.
   Nothing here claims libration, lunar parallax or photometry. */
(function () {
  'use strict';
  if (!window.CCDesk) return;

  var TAU = Math.PI * 2;
  var TEX_URL = new URL('../assets/moon-surface.jpg', document.baseURI).href;
  // A side view of the Earth–Sun line, from 18° above the ecliptic north side: low enough to read as a
  // side view, high enough that the far arc clears the (oversized) Earth — around last quarter the Moon
  // grazes the limb instead of vanishing behind the disc for days of the scrub.
  var CAM = { sinB: Math.sin(18 * TAU / 360), cosB: Math.cos(18 * TAU / 360) };
  var cameraMix = 0, cameraFrame = 0;
  // Device pixels across the disc. The 1k texture has nothing more to give beyond ~1400; phones, tablets and
  // small machines get a lighter bitmap.
  var LIGHT_DEVICE = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.hardwareConcurrency || 8) <= 4;
  var MAX_DISC_PX = LIGHT_DEVICE ? 900 : 1400;
  var FAST_PX = 440;                   // disc bitmap while scrubbing: small enough to shade inside a frame
  var DAY_MS = 864e5;
  var DAY_PAD = 0.12;                  // the day canvas is larger than the disc by this much on every side (for the wash)
  var PHASE_STEP = 0.0004;             // re-shade when the elongation moved ~0.15° (about every 18 minutes)

  // ── Texture ────────────────────────────────────────────────────────────────────────────────
  var tex = null;                      // { w, h, data: Uint8ClampedArray rgb }
  var texState = 'idle';               // idle | loading | ready | failed
  var texWaiters = [];

  function loadTexture(done) {
    if (texState === 'ready' || texState === 'failed') { done(); return; }
    texWaiters.push(done);
    if (texState === 'loading') return;
    texState = 'loading';
    var settled = false;
    function settle(ok) {
      if (settled) return;
      settled = true;
      texState = ok ? 'ready' : 'failed';
      var w = texWaiters; texWaiters = [];
      w.forEach(function (fn) { fn(); });
    }
    var img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      try {
        var c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        var g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        var src = g.getImageData(0, 0, c.width, c.height).data;
        tex = { w: c.width, h: c.height, data: sharpen(src, c.width, c.height) };
        settle(true);
      } catch (e) { tex = null; settle(false); }
    };
    img.onerror = function () { settle(false); };
    img.src = TEX_URL;
  }

  // Prepare the map. (1) A light unsharp mask: the 1k map is magnified ~2.5× on a large disc; this keeps
  // crater rims legible. It fades out towards the poles. (2) Near the poles an equirectangular row covers a
  // tiny circle of ground, so its texels are smeared east–west and show as radial streaks on the sphere:
  // each high-latitude row is box-blurred along longitude by the amount it is over-sampled.
  function sharpen(src, w, h) {
    var out = new Uint8ClampedArray(w * h * 3);
    var row = new Float32Array(w * 3), acc = new Float64Array(3);
    for (var y = 0; y < h; y++) {
      var y0 = y > 0 ? y - 1 : y, y1 = y < h - 1 ? y + 1 : y;
      var coslat = Math.cos(((y + 0.5) / h - 0.5) * Math.PI);
      var amount = 0.55 * Math.min(1, coslat * 1.6);
      for (var x = 0; x < w; x++) {
        var x0 = (x + w - 1) % w, x1 = (x + 1) % w;
        var i = (y * w + x) * 4;
        for (var k = 0; k < 3; k++) {
          var blur = (src[(y0 * w + x) * 4 + k] + src[(y1 * w + x) * 4 + k] + src[(y * w + x0) * 4 + k] + src[(y * w + x1) * 4 + k] +
            src[(y0 * w + x0) * 4 + k] + src[(y0 * w + x1) * 4 + k] + src[(y1 * w + x0) * 4 + k] + src[(y1 * w + x1) * 4 + k]) / 8;
          row[x * 3 + k] = src[i + k] + (src[i + k] - blur) * amount;
        }
      }
      var rad = Math.min(w >> 2, Math.round(0.5 * (1 / Math.max(coslat, 1e-3) - 1)));
      var o = y * w * 3;
      if (rad < 1) { for (var q = 0; q < w * 3; q++) out[o + q] = row[q]; continue; }
      var n = 2 * rad + 1;
      acc[0] = acc[1] = acc[2] = 0;
      for (var t = -rad; t <= rad; t++) { var xi = ((t % w) + w) % w; acc[0] += row[xi * 3]; acc[1] += row[xi * 3 + 1]; acc[2] += row[xi * 3 + 2]; }
      for (var xx = 0; xx < w; xx++) {
        out[o + xx * 3] = acc[0] / n; out[o + xx * 3 + 1] = acc[1] / n; out[o + xx * 3 + 2] = acc[2] / n;
        var drop = (((xx - rad) % w) + w) % w, add = (xx + rad + 1) % w;
        acc[0] += row[add * 3] - row[drop * 3]; acc[1] += row[add * 3 + 1] - row[drop * 3 + 1]; acc[2] += row[add * 3 + 2] - row[drop * 3 + 2];
      }
    }
    return out;
  }

  // ── Renderer ───────────────────────────────────────────────────────────────────────────────
  // albedo[] is the texture projected onto the disc for one size; shading reuses it for both appearances.
  // Two slots: 'full' (the resting bitmap) and 'fast' (the small one used while scrubbing).
  var albedos = { full: null, fast: null }, albedoKeys = { full: '', fast: '' };
  var frames = {};                            // one ImageData per appearance + slot, reused until the size changes

  function projectAlbedo(D, slot) {
    slot = slot || 'full';
    var yaw = cameraMix * (el.lunarLongitude || 0);
    var pitch = cameraMix * Math.asin(CAM.sinB);
    var sp = Math.sin(pitch), cp = Math.cos(pitch);
    var key = [D, texState, yaw.toFixed(5), pitch.toFixed(5)].join('|'), albedo = albedos[slot];
    if (albedo && albedoKeys[slot] === key) return albedo;
    var out = (albedo && albedo.length === D * D * 3) ? albedo : new Uint8ClampedArray(D * D * 3);
    var c = D / 2, R = D / 2 - 1.5;
    if (!tex) {
      out.fill(176);
    } else {
      var w = tex.w, h = tex.h, data = tex.data;
      for (var y = 0; y < D; y++) {
        var ny = (c - (y + 0.5)) / R;
        for (var x = 0; x < D; x++) {
          var nx = ((x + 0.5) - c) / R, r2 = nx * nx + ny * ny;
          if (r2 > 1.02) continue;
          var px = nx, py = ny, nz;
          if (r2 >= 0.9996) { var inv = 0.9998 / Math.sqrt(r2); px *= inv; py *= inv; nz = 0.02; }
          else nz = Math.sqrt(1 - r2);
          var u = (0.5 + (Math.atan2(px, nz * cp - py * sp) + yaw) / TAU) * w - 0.5;
          var v = (0.5 - Math.asin(clampN(py * cp + nz * sp, -1, 1)) / Math.PI) * h - 0.5;
          if (v < 0) v = 0; else if (v > h - 1) v = h - 1;          // clamp latitude: never read past a pole
          var u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0;
          var ua = ((u0 % w) + w) % w, ub = (ua + 1) % w;           // longitude wraps
          var va = v0, vb = va < h - 1 ? va + 1 : va;
          var a = (va * w + ua) * 3, b = (va * w + ub) * 3, d = (vb * w + ua) * 3, e = (vb * w + ub) * 3;
          var w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
          var o = (y * D + x) * 3;
          out[o] = data[a] * w00 + data[b] * w10 + data[d] * w01 + data[e] * w11;
          out[o + 1] = data[a + 1] * w00 + data[b + 1] * w10 + data[d + 1] * w01 + data[e + 1] * w11;
          out[o + 2] = data[a + 2] * w00 + data[b + 2] * w10 + data[d + 2] * w01 + data[e + 2] * w11;
        }
      }
    }
    albedos[slot] = out; albedoKeys[slot] = key;
    return out;
  }

  // Day palette. These mirror the day tokens (--ink #23241f, --ink-3 #8a867a) plus one cool paper-white; the
  // day canvas is only ever shown on day paper, and reading the tokens mid-transition would give night values.
  var DAY_INK = [35, 36, 31], DAY_LINE = [138, 134, 122], DAY_WHITE = [251, 252, 255];

  /* Shade the cached albedo into `canvas`. mode 'night' | 'day'. phase 0..1 (0 new, .5 full).
     Geometry: x right, y up, z towards the viewer; the sun sits at (sin E, 0, -cos E).
     The night bitmap is exactly the disc (D × D). The day bitmap has a margin P on every side for the wash. */
  var lightDir = null;                 // unit vector towards the Sun in the disc's own frame (x right, y up); null = along x
  function shade(canvas, D, alb, phase, mode, slot) {
    var night = mode !== 'day';
    var P = night ? 0 : Math.round(D * DAY_PAD), S = D + 2 * P;
    var fk = mode + (slot || 'full');
    var img = frames[fk];
    if (!img || img.width !== S) img = frames[fk] = new ImageData(S, S); else img.data.fill(0);
    var out = img.data;
    var E = TAU * phase, lx = Math.sin(E), lz = -Math.cos(E);
    var azimuth = lightDir ? Math.atan2(lightDir.y, lightDir.x) : (lx < 0 ? Math.PI : 0);
    // In the side view the sunlight always comes from the solar limb. The body turns
    // under that light independently of the position angle seen by an observer on Earth.
    if (cameraMix) {
      var polar = Math.acos(lz) * (1 - cameraMix) + Math.PI / 2 * cameraMix;
      lz = Math.cos(polar);
      lx = Math.sin(polar);
      azimuth += cameraMix * Math.atan2(Math.sin(Math.PI - azimuth), Math.cos(Math.PI - azimuth));
    }
    var lxx = Math.abs(lx) * Math.cos(azimuth), lyy = Math.abs(lx) * Math.sin(azimuth);
    var illum = (1 + lz) / 2;
    var c = S / 2, R = D / 2 - 1.5;
    // Earthshine: the dark limb glows by the light of a nearly full Earth — only worth showing near new moon.
    var earth = night ? 0.09 * Math.pow(1 - illum, 5) : 0;   // gone by first quarter, as to the eye
    // Width of the soft terminator in units of cos(incidence): a touch wider on small discs so it never aliases.
    var soft = Math.max(0.035, 3 / R);
    var rMax = night ? 1.02 : 1 + P / R;
    var rMax2 = rMax * rMax;
    var washSpan = P / R * 0.96;                              // the wash dies just inside the bitmap edge
    var lineHalf = Math.max(0.5, D / 900);                    // hairline: about one CSS pixel
    for (var Y = 0; Y < S; Y++) {
      var ny = (c - (Y + 0.5)) / R;
      for (var X = 0; X < S; X++) {
        var nx = ((X + 0.5) - c) / R, r2 = nx * nx + ny * ny;
        if (r2 > rMax2) continue;
        var r = Math.sqrt(r2);
        var p = (Y * S + X) * 4;
        var cov = (1 - r) * R + 0.5;                       // antialiased limb, in device pixels
        if (cov > 1) cov = 1;

        if (!night) {
          // How lit is the limb in this direction? (sampled a little inside the edge so a full moon is lit all round)
          var limb = r > 1e-6 ? ((nx * lxx + ny * lyy) / r) * 0.954 + 0.3 * lz : lz;
          limb = (limb + 0.06) / 0.3; limb = limb < 0 ? 0 : limb > 1 ? 1 : limb; limb = limb * limb * (3 - 2 * limb);
          // Hairline circle: firm where the Moon is unlit, a whisper where the reserve already draws the edge.
          // It is a soft edge a few pixels wide, not a ruled outline: a drawn ring made the day moon look like a
          // diagram next to the night one.
          var dl = Math.abs((r - 1) * R + lineHalf);       // the edge sits just inside the limb
          var line = 1 - dl / (lineHalf * 2.6); line = line < 0 ? 0 : line; line = line * line * (3 - 2 * line);
          var aLine = line * (0.3 - 0.22 * limb);
          if (cov <= 0) {
            // Outside the disc: a tight wash that hugs the lit limb only (烘托), gone within a fifth of a radius.
            var f = 1 - (r - 1) / washSpan; if (f < 0) f = 0;
            var aw = (1 - cameraMix) * 0.085 * limb * f * f * (3 - 2 * f) * f;
            if (aw < 0.002) continue;
            out[p] = DAY_INK[0]; out[p + 1] = DAY_INK[1]; out[p + 2] = DAY_INK[2]; out[p + 3] = 255 * aw;
            continue;
          }
        } else if (cov <= 0) continue;

        var mu = r2 < 1 ? Math.sqrt(1 - r2) : 0;           // cos(emission)
        var mu0 = nx * lxx + ny * lyy + mu * lz;                       // cos(incidence)
        var I = 0;
        if (mu0 > -soft) {
          var t = mu0 > 0 ? mu0 : 0;
          var edge = (mu0 + soft) / (2 * soft); edge = edge > 1 ? 1 : edge; edge = edge * edge * (3 - 2 * edge);
          var ls = 2 * t / (t + mu + 0.06);                // Lommel-Seeliger: flat full disc, bright crescent limb
          if (ls > 1.3) ls = 1.3;
          I = (0.74 * ls + 0.30 * t) * edge;
          I *= 0.86 + 0.14 * Math.sqrt(mu);                // soft limb darkening
        }
        var ax = X - P, ay = Y - P;
        if (ax < 0) ax = 0; else if (ax > D - 1) ax = D - 1;
        if (ay < 0) ay = 0; else if (ay > D - 1) ay = D - 1;
        var o = (ay * D + ax) * 3;
        var ar = alb[o] / 255, ag = alb[o + 1] / 255, ab = alb[o + 2] / 255;
        if (night) {
          // Mild contrast curve on the albedo, then exposure. The LROC map is a warm grey; keep that.
          var k = (1.42 + 0.4 * (1 - illum)) * I;          // the eye opens up for a thin crescent
          var cr = Math.pow(ar, 1.12) * k, cg = Math.pow(ag, 1.12) * k, cbl = Math.pow(ab, 1.12) * k;
          if (earth > 0) {
            var es = earth * (0.42 + 0.58 * mu) * (1 - (I > 1 ? 1 : I));
            cr += ar * es * 0.86; cg += ag * es * 0.94; cbl += ab * es * 1.06;   // earthlight is bluish
          }
          var m = cr > cg ? (cr > cbl ? cr : cbl) : (cg > cbl ? cg : cbl);
          if (m <= 0.002) continue;
          var al = m > 1 ? 1 : m;
          out[p] = 255 * cr / m; out[p + 1] = 255 * cg / m; out[p + 2] = 255 * cbl / m;
          out[p + 3] = 255 * al * cov;
        } else {
          // Day. Lit highlands: the cool reserve. Lit maria: a soft grey. Unlit: a breath of tone with the
          // faintest texture, so the terminator reads against it. All of it low contrast, none of it blurred.
          var lum = 0.3 * ar + 0.59 * ag + 0.11 * ab;
          var hi = (lum - 0.30) / 0.42; hi = hi < 0 ? 0 : hi > 1 ? 1 : hi;
          var Id = I * (1 + 0.5 * (1 - illum)); if (Id > 1) Id = 1;   // a thin crescent is all grazing light: lift it
          var aW = Id * (0.34 + 0.66 * hi) * 0.97;
          var aG = Id * (1 - hi) * 0.105 + (1 - Id) * (0.05 + 0.028 * (1 - hi));
          var sum = aW + aG + aLine;
          if (sum <= 0.002) continue;
          out[p] = (DAY_WHITE[0] * aW + DAY_INK[0] * aG + DAY_LINE[0] * aLine) / sum;
          out[p + 1] = (DAY_WHITE[1] * aW + DAY_INK[1] * aG + DAY_LINE[1] * aLine) / sum;
          out[p + 2] = (DAY_WHITE[2] * aW + DAY_INK[2] * aG + DAY_LINE[2] * aLine) / sum;
          var aa = aW + aG * (1 - aW); aa = aa + aLine * (1 - aa);
          out[p + 3] = 255 * (aa > 1 ? 1 : aa) * cov;
        }
      }
    }
    if (canvas.width !== S || canvas.height !== S) { canvas.width = S; canvas.height = S; }   // same task as the put: no blank frame
    canvas.getContext('2d').putImageData(img, 0, 0);
  }

  // ── Words ──────────────────────────────────────────────────────────────────────────────────
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayNum(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function ordinal(n) {
    var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function lunarDayZh(d) {
    var N = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    if (d <= 10) return '初' + N[d];
    if (d < 20) return '十' + N[d - 10];
    if (d === 20) return '二十';
    if (d < 30) return '廿' + N[d - 20];
    return '三十';
  }
  // Language: ctx.lang once the shell provides it; until then (and for QA) ?lang=zh|en; English otherwise.
  var urlLang;
  function langOf(ctx) {
    var l = ctx && ctx.lang;
    if (l !== 'en' && l !== 'zh') {
      if (urlLang === undefined) {
        try { urlLang = new URLSearchParams(location.search).get('lang') || ''; } catch (e) { urlLang = ''; }
      }
      l = urlLang;
    }
    return l === 'zh' ? 'zh' : 'en';
  }
  var MONTH_NUM_ZH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  function clock(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  // What comes next, 望 or 朔, counted in local civil days to the instant.
  function nextEvent(now, m) {
    var toFull = m.waxing;
    var days = toFull ? m.daysToFull : m.daysToNew;
    if (!(days >= 0)) return null;
    var when = new Date(now.getTime() + days * 864e5);
    return { full: toFull, n: dayNum(when) - dayNum(now), when: when };
  }
  // "Full moon (望) in 14 days" / "New moon (朔) tomorrow" · 「距望还有 14 天」/「明日朔」: [before, 望|朔, after]
  function nextParts(ev, lang) {
    var z = ev.full ? '望' : '朔';
    if (lang === 'zh') {
      return ev.n <= 0 ? ['今日 ' + clock(ev.when) + ' ', z, ''] : ev.n === 1 ? ['明日', z, ''] : ['距', z, '还有 ' + ev.n + ' 天'];
    }
    return [(ev.full ? 'Full moon' : 'New moon') + ' (', z,
      ') ' + (ev.n <= 0 ? 'today at ' + clock(ev.when) : ev.n === 1 ? 'tomorrow' : 'in ' + ev.n + ' days')];
  }

  // ── Face ───────────────────────────────────────────────────────────────────────────────────
  var root = null, el = {}, last = {}, rendered = { day: '', night: '' };
  var paintTimer = 0, restTimer = 0, settleTimer = 0, pointerDown = false, state = null, textureAsked = false;
  var lastCtx = null;                  // what the last update saw; explain() and the keys read it
  var fast = { on: false, fullPhase: -1 };
  var perf = { n: 0, shade: [] };      // shade timings of the scrub path (window.__moonPerf reads them in QA)

  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function zh(tag, cls, text) { var n = h(tag, cls, text); n.lang = 'zh-CN'; return n; }
  function control(node, key, quiet) {
    node.setAttribute('role', 'button'); node.tabIndex = 0;
    node.setAttribute('data-explain', key);
    if (quiet) node.setAttribute('data-affordance', 'none');
    return node;
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function buildOrbit() {
    var panel = h('section', 'mn-orbit');
    panel.id = 'mn-orbit-view';
    panel.inert = true;
    el.world = h('div', 'mn-world');
    el.orbitPath = document.createElementNS(SVG_NS, 'svg');
    el.orbitPath.setAttribute('class', 'mn-orbit-path');
    el.orbitPath.setAttribute('aria-hidden', 'true');
    el.pathFar = document.createElementNS(SVG_NS, 'path');
    el.pathFar.setAttribute('class', 'is-far');
    el.pathNear = document.createElementNS(SVG_NS, 'path');
    el.pathNear.setAttribute('class', 'is-near');
    [el.pathFar, el.pathNear].forEach(function (p) {
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', 'currentColor');
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      el.orbitPath.append(p);
    });
    el.sun = h('button', 'mn-sun');
    el.sun.type = 'button';
    el.sun.setAttribute('data-explain', 'sun');
    el.sunFace = h('canvas', 'mn-sun-face');
    el.sunFace.setAttribute('aria-hidden', 'true');
    el.sun.append(el.sunFace);
    el.earth = h('button', 'mn-earth');
    el.earth.type = 'button';
    el.earth.setAttribute('data-explain', 'earth');
    el.earthFace = h('canvas', 'mn-earth-face');
    el.earthFace.setAttribute('aria-hidden', 'true');
    el.earth.append(el.earthFace);
    el.world.append(el.orbitPath, el.sun, el.earth);
    el.observerLabel = h('button', 'mn-orbit-phase');
    el.observerLabel.type = 'button';
    el.observerLabel.setAttribute('data-explain', 'scene');
    el.orbitClose = h('button', 'mn-orbit-close');
    el.orbitClose.type = 'button';
    el.orbitClose.addEventListener('click', function () { setOrbit(false); el.orb.focus({ preventScroll: true }); });
    panel.append(el.world, el.observerLabel, el.orbitClose);
    return panel;
  }

  function moveCamera(open, instant) {
    cancelAnimationFrame(cameraFrame);
    cameraFrame = 0;
    var start = cameraMix, target = open ? 1 : 0;
    if (instant || lastCtx.reducedMotion || start === target) {
      cameraMix = target;
      paint(false);
      return;
    }
    var began = performance.now(), lastDraw = 0;
    function frame(now) {
      var t = Math.min(1, (now - began) / 950);
      if (t === 1 || now - lastDraw >= 32) {
        cameraMix = start + (target - start) * t * t * (3 - 2 * t);
        if (t === 1) cameraFrame = 0;
        paint(false);
        lastDraw = now;
      }
      if (t < 1) cameraFrame = requestAnimationFrame(frame);
    }
    cameraFrame = requestAnimationFrame(frame);
  }

  function setOrbit(open, instant) {
    if (el.orb.getAttribute('aria-expanded') === String(open)) return;
    if (open && state && lastCtx) {
      if (cameraMix === 0) el.lunarLongitude = null;
      measureOrbit();
      updateOrbit(state.moon);
      // Resolve the close-up camera before starting (or reversing) the transition.
      el.world.getBoundingClientRect();
    }
    el.wrap.classList.toggle('is-orbit', open);
    el.orb.setAttribute('aria-expanded', String(open));
    el.orbit.inert = !open;
    el.text.inert = open;
    if (!open && el.lunarLongitude != null) el.lunarLongitude = Math.atan2(Math.sin(el.lunarLongitude), Math.cos(el.lunarLongitude));
    if (lastCtx) { update(lastCtx); moveCamera(open, instant); }
  }

  function clampN(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // Measure the resting layout, never the animated bounds of the Moon. The frame is fixed: Earth right of
  // centre, Sun just outside the left edge. The orbit and controls fit inside the available area.
  function measureOrbit() {
    var w = el.world.clientWidth, hgt = el.world.clientHeight, orbW = el.orb.offsetWidth;
    if (!w || !hgt || !orbW) return;
    var key = w + 'x' + hgt + 'x' + orbW;
    if (el.geometry && el.geometry.key === key) return;
    var portrait = hgt > w;
    var ex = w * (portrait ? 0.56 : 0.58), ey = hgt * (portrait ? 0.58 : 0.50);
    // The field stops part-way across the photosphere. A broad limb at the edge gives
    // the sunlight a source while leaving the whole Earth–Moon orbit in the frame.
    var cap = w * (portrait ? 0.17 : 0.105);
    var halfChord = hgt * 0.48;
    var sunR = portrait ? w * 0.61 : Math.min(hgt * 0.64, (halfChord * halfChord + cap * cap) / (2 * cap));
    var sx = -el.orbit.offsetLeft - sunR + cap;
    var sy = hgt * (portrait ? 0.17 : 0.49);
    var span = Math.hypot(ex - sx, ey - sy), ux = (ex - sx) / span, uy = (ey - sy) / span;
    // Bound the projected orbit, including its inclination and the Moon's radius.
    var extentX = Math.hypot(ux, uy * 0.54) + 0.10;
    var extentY = Math.hypot(uy, ux * 0.54) + 0.10;
    var R = Math.min((Math.min(ex, w - ex) - 8) / extentX,
      (Math.min(ey, hgt - ey) - 8) / extentY, (span - sunR - 18) / 1.10);
    var earthD = clampN(R * 0.49, 38, 210);
    var moonD = clampN(earthD * 0.30, 21, 68);
    el.geometry = { key: key, ex: ex, ey: ey, R: R, ux: ux, uy: uy, earthD: earthD, sunD: 2 * sunR,
      moonScale: moonD / orbW,
      originX: el.stage.offsetLeft + el.stage.clientWidth / 2 - el.orbit.offsetLeft - el.world.offsetLeft,
      originY: el.stage.offsetTop + el.stage.clientHeight / 2 - el.orbit.offsetTop - el.world.offsetTop };
    var css = el.world.style;
    css.setProperty('--ex', ex + 'px'); css.setProperty('--ey', ey + 'px');
    css.setProperty('--sx', sx + 'px'); css.setProperty('--sy', sy + 'px');
    css.setProperty('--sun-size', (2 * sunR) + 'px');
    css.setProperty('--earth-size', earthD + 'px');
    el.orb.style.setProperty('--hit-size', Math.max(44 / el.geometry.moonScale, orbW) + 'px');
  }

  function projectMoon(g, angle, latitude) {
    var along = Math.cos(latitude), height = Math.sin(latitude), cross = along * Math.sin(angle);
    var a = -g.R * along * Math.cos(angle), b = g.R * (cross * CAM.sinB - height * CAM.cosB);
    var depth = cross * CAM.cosB + height * CAM.sinB;
    var perspective = 1 / (1 - .23 * depth);
    return {
      x: g.ex + (a * g.ux - b * g.uy) * perspective,
      y: g.ey + (a * g.uy + b * g.ux) * perspective,
      perspective: perspective, depth: depth
    };
  }

  function updateOrbit(moon) {
    var g = el.geometry;
    if (!g) return;
    var rad = TAU / 360;
    var angle = moon.phase * TAU;
    var node = angle - moon.argumentOfLatitude * rad;
    var pathKey = Math.round(node / rad);
    if (g.pathKey !== pathKey) {
      g.pathKey = pathKey;
      el.orbitPath.setAttribute('viewBox', '0 0 ' + el.world.clientWidth + ' ' + el.world.clientHeight);
      var near = '', far = '', prev = null;
      for (var i = 0; i <= 96; i++) {
        var th = i * TAU / 96;
        var lat = Math.atan(Math.tan(5.145 * rad) * Math.sin(th - node));
        var pt = projectMoon(g, th, lat);
        var coords = pt.x.toFixed(1) + ' ' + pt.y.toFixed(1);
        if (prev) {
          var seg = 'M' + prev + 'L' + coords;
          if (pt.depth >= 0) near += seg; else far += seg;
        }
        prev = coords;
      }
      el.pathNear.setAttribute('d', near);
      el.pathFar.setAttribute('d', far);
    }
    var pos = projectMoon(g, angle, moon.latitude * rad);
    var x = pos.x, y = pos.y, scale = g.moonScale * pos.perspective;
    el.wrap.classList.toggle('moon-behind', pos.depth < 0);
    // Zero longitude faces Earth. From this side camera the near side faces away at
    // first quarter; a full orbit reveals the full map without ever swapping textures.
    var longitude = Math.atan2(Math.sin(-angle - Math.PI / 2), Math.cos(-angle - Math.PI / 2));
    if (el.lunarLongitude != null) longitude += TAU * Math.round((el.lunarLongitude - longitude) / TAU);
    el.lunarLongitude = longitude;
    var css = el.world.style;
    css.setProperty('--mx', x.toFixed(2) + 'px');
    css.setProperty('--my', y.toFixed(2) + 'px');
    css.setProperty('--mr', (el.orb.offsetWidth * scale / 2).toFixed(2) + 'px');
    css.setProperty('--close-zoom', (1 / scale).toFixed(4));
    el.orb.style.setProperty('--far-scale', scale.toFixed(4));
    el.wrap.style.setProperty('--pan-x', (x - g.originX).toFixed(2) + 'px');
    el.wrap.style.setProperty('--pan-y', (y - g.originY).toFixed(2) + 'px');
  }

  // Both globes turn under a fixed light. Cache the surface coordinates and limb shading
  // for each pixel, so scrubbing usually just shifts longitude and samples the map.
  var maps = {};
  function surfaceMap(name) {
    if (maps[name]) return maps[name];
    var map = maps[name] = { ready: false };
    var image = new Image();
    image.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      map.pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      map.width = canvas.width; map.height = canvas.height; map.ready = true;
      if (root && lastCtx) lastCtx.requestUpdate();
    };
    image.src = new URL('../assets/' + name, document.baseURI).href;
    return map;
  }

  function globeProjection(canvas, map, size, pitch, roll, solar, night) {
    var g = el.geometry;
    var key = [size, pitch, roll, g.key, night].join('|');
    if (canvas.projection && canvas.projection.key === key) return canvas.projection;
    var count = size * size;
    canvas.width = canvas.height = size;
    var ctx = canvas.getContext('2d');
    var view = { key: key, ctx: ctx, frame: ctx.createImageData(size, size),
      u: new Float32Array(count), row: new Int32Array(count), gain: new Float32Array(count) };
    var cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    var R = (size - 1) / 2;
    for (var y = 0; y < size; y++) {
      var ny = (R - y) / R;
      for (var x = 0; x < size; x++) {
        var nx = (x - R) / R, r2 = nx * nx + ny * ny;
        if (r2 >= 1) continue;
        var i = y * size + x, z = Math.sqrt(1 - r2);
        var east = nx * cr - ny * sr, north = nx * sr + ny * cr;
        view.u[i] = (0.5 + Math.atan2(east, z * cp - north * sp) / TAU) * map.width;
        var lat = Math.asin(clampN(north * cp + z * sp, -1, 1));
        view.row[i] = clampN(Math.floor((0.5 - lat / Math.PI) * map.height), 0, map.height - 1) * map.width;
        var incidence = -nx * g.ux + ny * g.uy;
        var lit = clampN((incidence + .055) / .11, 0, 1);
        var cover = Math.min(1, (1 - Math.sqrt(r2)) * R + .5);
        view.gain[i] = solar ? .58 + .42 * Math.sqrt(z) :
          night ? .045 + lit * (.16 + .80 * Math.sqrt(Math.max(0, incidence))) : .85 + .15 * Math.max(0, incidence);
        view.frame.data[4*i + 3] = 255 * cover * (solar || night ? 1 : .065 + .89 * lit);
      }
    }
    canvas.projection = view;
    return view;
  }

  function drawGlobe(canvas, map, size, longitude, pitch, roll, solar) {
    if (!map.ready) return;
    var night = modeOf() === 'night';
    // Cache pole motion below 1/4°, less than one texel on these small globes.
    var step = TAU / 1440;
    var view = globeProjection(canvas, map, size, Math.round(pitch / step) * step, Math.round(roll / step) * step, solar, night);
    var w = map.width, pixels = map.pixels, dst = view.frame.data;
    var offset = ((longitude / TAU % 1 + 1) % 1) * w;
    if (view.offset != null && Math.abs(view.offset - offset) < .06) return;
    view.offset = offset;
    for (var i = 0; i < view.u.length; i++) {
      var p = 4 * i;
      if (!dst[p + 3]) continue;
      var u = (view.u[i] + offset) % w, col = Math.floor(u), f = u - col;
      var a = 4 * (view.row[i] + col), b = col + 1 < w ? a + 4 : a - 4 * (w - 1);
      var r = pixels[a] + (pixels[b] - pixels[a]) * f;
      var gain = view.gain[i];
      if (solar) {
        dst[p] = r * gain * (night ? 1.14 : 1.13);
        dst[p + 1] = r * gain * gain * (night ? 1.05 : 1.10);
        dst[p + 2] = r * gain * gain * gain * (night ? .88 : 1.02);
      } else {
        var green = pixels[a + 1] + (pixels[b + 1] - pixels[a + 1]) * f;
        var blue = pixels[a + 2] + (pixels[b + 2] - pixels[a + 2]) * f;
        if (!night) {
          var paper = 112 + .53 * (.26 * r + .64 * green + .10 * blue);
          r = paper + .10 * r; green = paper + .10 * green; blue = paper + .10 * blue;
        }
        dst[p] = r * gain; dst[p + 1] = green * gain; dst[p + 2] = blue * gain;
      }
    }
    view.ctx.putImageData(view.frame, 0, 0);
  }

  function paintOrbitBodies(ms) {
    var g = el.geometry;
    if (!g || !state) return;
    var d = ms / DAY_MS - 10957.5;  // days since J2000.0
    var rad = TAU / 360, tilt = 23.44 * rad;
    var mean = (357.528 + .9856003 * d) * rad;
    var sun = (280.460 + .9856474 * d + 1.915 * Math.sin(mean) + .020 * Math.sin(2 * mean)) * rad;
    // Camera direction in equatorial coordinates. Subtract Greenwich sidereal time
    // to find the geographic longitude facing the lens at this exact scrub instant.
    var vx = -Math.sin(sun) * CAM.cosB, vy = Math.cos(sun) * CAM.cosB;
    var dec = Math.asin(vy * Math.sin(tilt) + CAM.sinB * Math.cos(tilt));
    var ra = Math.atan2(vy * Math.cos(tilt) - CAM.sinB * Math.sin(tilt), vx);
    var greenwich = (280.46061837 + 360.98564736629 * d) * rad;
    var roll = Math.atan2(g.uy, g.ux);
    var pole = Math.atan2(-Math.sin(tilt) * Math.sin(sun),
      CAM.cosB * Math.cos(tilt) - CAM.sinB * Math.sin(tilt) * Math.cos(sun));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    drawGlobe(el.earthFace, surfaceMap('earth-map.jpg'), Math.min(LIGHT_DEVICE ? 224 : 280, Math.round(g.earthD * dpr)), ra - greenwich, dec, roll + pole, false);
    var solarTurn = -(ms / DAY_MS - 19853) * TAU / 27.2753;
    // Only a sliver of the Sun is in frame; its bitmap can stay well under the element size.
    drawGlobe(el.sunFace, surfaceMap('solar-map.webp'), Math.min(LIGHT_DEVICE ? 352 : 480, Math.round(g.sunD * dpr)), solarTurn, Math.asin(CAM.sinB), roll, true);
  }

  function build(r) {
    var wrap = h('div', 'mn');
    el.wrap = wrap;
    var stage = h('div', 'mn-stage');
    var orb = h('div', 'mn-orb');
    el.halo = h('div', 'mn-halo');
    el.night = h('canvas', 'mn-disc mn-disc-night'); el.day = h('canvas', 'mn-disc mn-disc-day');
    el.fast = h('canvas', 'mn-disc mn-disc-fast');
    [el.halo, el.night, el.day, el.fast].forEach(function (n) { n.setAttribute('aria-hidden', 'true'); });
    orb.setAttribute('role', 'button');
    orb.tabIndex = 0;
    orb.setAttribute('aria-controls', 'mn-orbit-view');
    orb.setAttribute('aria-expanded', 'false');
    orb.setAttribute('data-scrub', '');
    orb.append(el.halo, el.night, el.day, el.fast);
    stage.append(orb);
    el.stage = stage;
    el.orb = orb;

    var text = h('div', 'mn-text');
    el.text = text;
    el.orbit = buildOrbit();
    var head = h('div', 'mn-head');
    var title = h('h2', 'mn-title');
    el.title = control(zh('span', 'mn-title-text'), 'date', true);
    title.append(el.title);
    el.mark = control(h('span', 'mn-mark'), 'mark', true); el.mark.hidden = true;   // 朔 / 望 seal, or a quiet 晦
    head.append(title, el.mark);
    var info = h('div', 'mn-info');
    el.gloss = h('p', 'mn-gloss');
    el.phase = control(h('p', 'mn-phase'), 'phase', false);
    el.phaseZh = zh('span', 'mn-phase-zh'); el.phaseEn = h('span', 'mn-phase-en');
    el.phase.append(el.phaseZh, el.phaseEn);
    var illum = h('p', 'mn-illum');
    el.pct = control(h('span', 'mn-pct'), 'pct', true);
    el.illumLabel = h('span', 'mn-illum-label');
    illum.append(el.pct, el.illumLabel);
    el.next = h('p', 'mn-next');
    info.append(el.gloss, el.phase, illum, el.next);
    text.append(head, info);

    // The lunar-month ruler is a slider: drag it (or the Moon) to move through the month.
    el.ruler = h('div', 'mn-ruler'); el.ruler.hidden = true;
    el.ruler.setAttribute('role', 'slider'); el.ruler.tabIndex = 0;
    el.ruler.setAttribute('data-scrub', '');
    el.ruler.setAttribute('data-explain', 'ruler');
    el.ruler.setAttribute('data-affordance', 'none');
    el.ruler.setAttribute('aria-orientation', 'horizontal');
    el.ticks = h('div', 'mn-ticks');
    el.knob = h('span', 'mn-knob'); el.knob.setAttribute('aria-hidden', 'true');
    el.todayLabel = h('span', 'mn-tick-label is-today');
    el.todayZh = zh('span', 'mn-tick-zh'); el.todayEn = h('span', 'mn-tick-en');
    el.todayLabel.append(el.todayZh, el.todayEn);
    el.ruler.append(el.ticks, el.knob);
    wrap.append(stage, text, el.orbit, el.ruler);
    r.append(wrap);
  }

  function setText(node, value) { if (node.textContent !== value) node.textContent = value; }
  function setAttr(node, name, value) { if (node.getAttribute(name) !== value) node.setAttribute(name, value); }

  // The one mark under the title: the shared seal on the 朔 / 望 day, a quiet ink 晦 on the last day.
  function setMark(kind, lang) {
    if (last.mark === kind + lang) return;
    last.mark = kind + lang;
    var zhUi = lang === 'zh';
    el.mark.textContent = '';
    el.mark.className = 'mn-mark';
    var sealFn = window.CCDesk && window.CCDesk.seal;
    if ((kind === '朔' || kind === '望') && typeof sealFn === 'function') {
      var html = '';
      try { html = sealFn(kind) || ''; } catch (e) { html = ''; }
      if (html) {
        el.mark.innerHTML = html;
        el.mark.classList.add('is-seal');
        el.mark.setAttribute('aria-label', zhUi ? (kind === '朔' ? '朔，初一：这是什么？' : '望，月圆之日：这是什么？')
          : kind === '朔' ? '朔 shuò, new moon: what is this?' : '望 wàng, full moon: what is this?');
        el.mark.hidden = false;
        return;
      }
    }
    if (kind === '晦') {
      el.mark.append(zh('span', 'mn-hui', '晦'));
      el.mark.setAttribute('aria-label', zhUi ? '晦，月末最后一天：这是什么？' : '晦 huì, last day of the lunar month: what is this?');
      el.mark.hidden = false;
      return;
    }
    el.mark.hidden = true;
  }

  // 29 or 30 ticks, rebuilt only when the month changes; only 初一, 十五 and today carry words.
  function buildRuler(startMs, n, lang) {
    var key = startMs + '|' + n + '|' + lang;
    if (last.ruler === key) return false;
    last.ruler = key; last.today = 0;
    el.month = { startMs: startMs, n: n };
    el.ticks.textContent = '';
    el.tickEls = []; el.fixed = {};
    for (var d = 1; d <= n; d++) {
      var tick = h('span', 'mn-tick' + (d === 1 || d === 15 ? ' is-major' : ''));
      if (d === 1 || d === 15) {
        var label = h('span', 'mn-tick-label' + (d === 1 ? ' is-first' : ''));
        label.append(zh('span', 'mn-tick-zh', lunarDayZh(d)));
        if (lang !== 'zh') label.append(h('span', 'mn-tick-en', ordinal(d)));      // no gloss in Chinese
        tick.append(label);
        el.fixed[d] = label;
      }
      el.ticks.append(tick);
      el.tickEls.push(tick);
    }
    setAttr(el.ruler, 'aria-valuemin', '1');
    setAttr(el.ruler, 'aria-valuemax', String(n));
    return true;
  }
  // Move the highlight; touches the DOM only when the day changed.
  function setToday(today, lang) {
    if (last.today === today || !el.tickEls) return false;
    var n = el.tickEls.length, prev = last.today, i;
    var from = Math.max(1, Math.min(prev || 1, today) - 1), to = Math.min(n, Math.max(prev || n, today) + 1);
    for (i = from; i <= to; i++) {
      var c = 'mn-tick' + (i === 1 || i === 15 ? ' is-major' : '') + (i < today ? ' is-past' : '') + (i === today ? ' is-today' : '');
      if (el.tickEls[i - 1].className !== c) el.tickEls[i - 1].className = c;
    }
    last.today = today;
    setText(el.todayZh, lunarDayZh(today)); setText(el.todayEn, lang === 'zh' ? '' : ordinal(today));
    if (el.todayEn.hidden !== (lang === 'zh')) el.todayEn.hidden = lang === 'zh';
    el.todayLabel.className = 'mn-tick-label is-today' + (today <= 2 ? ' is-first' : today >= n - 1 ? ' is-last' : '');
    el.tickEls[today - 1].append(el.todayLabel);
    return true;
  }
  // Today's label wins: a fixed label (初一 or 十五) that would touch it steps aside.
  function settleLabels() {
    if (!el.fixed || el.ruler.hidden) return;
    var t = el.todayLabel.getBoundingClientRect(), gap = t.height * 0.9;
    for (var d in el.fixed) {
      var l = el.fixed[d];
      l.style.visibility = '';
      if (+d === last.today) { l.style.visibility = 'hidden'; continue; }
      var b = l.getBoundingClientRect();
      if (b.right + gap > t.left && b.left - gap < t.right) l.style.visibility = 'hidden';
    }
  }
  // The handle: on today's tick at rest, continuous under the finger while time is being scrubbed.
  function setKnob(pos) {
    if (!el.month) return;
    var n = el.month.n;
    pos = pos < 0 ? 0 : pos > n - 1 ? n - 1 : pos;
    if (!el.rulerW) el.rulerW = el.ticks.clientWidth;
    var tx = 'translate3d(' + (pos / (n - 1) * el.rulerW).toFixed(1) + 'px,0,0)';
    if (last.knob !== tx) { last.knob = tx; el.knob.style.transform = tx; }
  }

  function discPixels() {
    var css = el.orb.clientWidth;
    if (!css) return 0;
    if (cameraFrame) return Math.min(256, Math.round(css));
    if (cameraMix === 1 && el.geometry) css *= el.geometry.moonScale * 1.31;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    return Math.max(64, Math.min(MAX_DISC_PX, Math.round(css * dpr)));
  }
  function modeOf() { return state.appearance === 'day' ? 'day' : 'night'; }

  // Paint the full bitmap of the current appearance if anything it depends on changed.
  function paint(force, exactPhase) {
    if (!root || !state) return;
    var D = discPixels();
    if (!D) return;
    var mode = modeOf(), phase = exactPhase != null ? exactPhase : state.phaseQ;
    var key = D + '|' + phase + '|' + texState + '|' + state.chi + '|' + cameraMix.toFixed(3);
    if (!force && rendered[mode] === key) return;
    shade(mode === 'day' ? el.day : el.night, D, projectAlbedo(D, 'full'), phase, mode, 'full');
    rendered[mode] = key;
  }

  function schedulePaint() {
    var D = discPixels(), mode = modeOf();
    clearTimeout(paintTimer); paintTimer = 0;
    // Nothing on screen yet for this appearance: paint now.
    if (!rendered[mode]) { paint(false); return; }
    // Never paint under a finger or a moving pager: the old bitmap is still right (or merely scaled).
    if (pointerDown || (root && root.closest && root.closest('.desk-dragging'))) { paintTimer = setTimeout(retryPaint, 400); return; }
    // A new phase at the same size is immediate; a size change waits for the resize to settle — meanwhile the
    // old bitmap simply scales, so nothing flashes.
    if (rendered[mode].split('|')[0] === String(D)) { paint(false); return; }
    paintTimer = setTimeout(retryPaint, 140);
  }
  function retryPaint() { paintTimer = 0; if (root && state && !fast.on) schedulePaint(); }

  // ── Scrub rendering: a small bitmap per frame, the full one when time rests ────────────────
  function paintFast() {
    var D = Math.min(discPixels() || FAST_PX, FAST_PX), mode = modeOf();
    var t0 = performance.now();
    shade(el.fast, D, projectAlbedo(D, 'fast'), state.phase, mode, 'fast');
    var dt = performance.now() - t0;
    perf.n++; if (perf.shade.length < 4000) perf.shade.push(dt);
    perf.size = el.fast.width;
    if (last.fastMode !== mode) { last.fastMode = mode; el.fast.classList.toggle('is-day', mode === 'day'); }
    if (!fast.on) { fast.on = true; fast.fullPhase = -1; clearTimeout(settleTimer); el.orb.classList.remove('is-settling'); el.orb.classList.add('is-fast'); }
  }
  // Swap back to the full bitmap with a short cross-fade (no pop from soft to sharp).
  function showFull() {
    if (!fast.on) return;
    fast.on = false;
    el.orb.classList.add('is-settling');
    el.orb.classList.remove('is-fast');
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () { if (el.orb) el.orb.classList.remove('is-settling'); }, 420);
  }
  // Time has rested for a moment mid-scrub: draw this exact phase at full quality.
  function restPaint() {
    restTimer = 0;
    if (!root || !state || !fast.on) return;
    paint(true, state.phase);
    fast.fullPhase = state.phase;
    showFull();
  }

  // Where the Moon hangs for this observer at the instant the DISC is showing (its own clock while scrubbing).
  var heldChi = null;
  function skyFor(ctx) {
    var A = ctx.almanac, loc = ctx.location;
    if (!A || !A.moonSky || !loc || typeof loc.lat !== 'number') return null;
    try { return A.moonSky(ctx.scrubbing && discMs != null ? new Date(discMs) : ctx.now, loc.lat, loc.lon); } catch (e) { return null; }
  }

  // The quiet line above the phase, in Chinese: the lunar year and the month as an almanac prints it — 「丙午年 · 十一月大」
  // (大 = 30 days, 小 = 29). It adds what the title (冬月初四) does not already say.
  function lunarYearZh(ctx) {
    try {
      var g = ctx.almanac.ganzhi(ctx.now);
      return (g && g.yearByLunarNewYear && g.yearByLunarNewYear.yearZh) || '';   // the year turns at 春节 here, not at 立春
    } catch (e) { return ''; }
  }
  function monthNumZh(ld) { return (ld.leap ? '闰' : '') + (MONTH_NUM_ZH[ld.month - 1] || ld.month) + '月'; }
  function glossZh(ctx, ld) {
    var y = lunarYearZh(ctx);
    return (y ? y + '年 · ' : '') + monthNumZh(ld) + (ld.daysInMonth === 30 ? '大' : ld.daysInMonth === 29 ? '小' : '');
  }

  function update(ctx) {
    if (!root) return;
    lastCtx = ctx;
    var A = ctx.almanac, m = null, ld = null;
    try { if (A) { m = A.moon(ctx.now); ld = A.lunarDate(ctx.now); } } catch (e) { m = null; }
    if (!m || !(m.phase >= 0)) { root.firstChild.classList.remove('is-ready'); return; }

    var scrubbing = !!ctx.scrubbing;
    var lang = langOf(ctx), zhUi = lang === 'zh';
    if (last.lang !== lang) {
      // The language changed (or this is the first update): every static word is rewritten below because the
      // caches that guard them carry the language; these few have no other trigger.
      last.lang = lang; last.next = null;
      el.wrap.setAttribute('data-lang', lang);
      if (zhUi) el.wrap.lang = 'zh-CN'; else el.wrap.removeAttribute('lang');
      setText(el.illumLabel, zhUi ? '亮面' : 'illuminated');
      setAttr(el.ruler, 'aria-label', zhUi ? '农历日期' : 'Day of the lunar month');
      setAttr(el.orbit, 'aria-label', zhUi ? '日地月空间视图，大小与距离未按比例' : 'Sun, Earth and Moon. Sizes and distances not to scale.');
      setText(el.orbitClose, zhUi ? '返回月面' : 'Back to Moon');
      setAttr(el.sun, 'aria-label', zhUi ? '太阳：这是什么？' : 'The Sun: what is this?');
      setAttr(el.earth, 'aria-label', zhUi ? '地球：这是什么？' : 'The Earth: what is this?');
    }
    var south = ctx.location && ctx.location.lat < 0;
    var sky = skyFor(ctx);
    if (scrubbing && sky && heldChi != null) {
      // Same reason: keep the lit edge on the axis it had when the drag began, flipping sides only as waxing turns to waning.
      var side = Math.sin(sky.brightLimb * TAU / 360) < 0 ? 1 : -1, held = Math.sin(heldChi * TAU / 360) < 0 ? 1 : -1;
      sky = { brightLimb: side === held ? heldChi : (heldChi + 180) % 360, tilt: sky.tilt, isUp: sky.isUp };
    } else if (sky) heldChi = sky.brightLimb;
    // While a gesture runs the disc has its own, continuous clock (see "Scrub gestures").
    var md = m;
    if (scrubbing && discMs != null) { try { md = A.moon(new Date(discMs)) || m; } catch (e) { md = m; } }
    var phaseQ = Math.round(md.phase / PHASE_STEP) * PHASE_STEP % 1;
    state = { moon: md, phase: md.phase, phaseQ: phaseQ, appearance: ctx.appearance, south: south, chi: sky ? Math.round(sky.brightLimb) : -1 };
    // The Sun's direction in the disc's own (north-up, east-left) frame; the CSS turn below then puts the zenith up.
    lightDir = sky ? { x: -Math.sin(state.chi * TAU / 360), y: Math.cos(state.chi * TAU / 360) } : null;

    // Words (each write is skipped when nothing changed, so a scrub frame costs almost nothing here)
    setText(el.title, ld ? ld.label : m.nameZh);
    setMark(m.isShuoDay ? '朔' : m.isWangDay ? '望' : m.isHuiDay ? '晦' : '', lang);
    if (ld) {
      var month = ld.monthEn || ordinal(ld.month) + ' month';
      setText(el.gloss, zhUi ? glossZh(ctx, ld)
        : m.isHuiDay ? 'Last day (晦) of the ' + month : 'Day ' + ld.day + ' of the ' + month);
    }
    if (el.gloss.hidden !== !ld) el.gloss.hidden = !ld;
    setText(el.phaseZh, ld ? m.nameZh : '');
    if (el.phaseZh.hidden !== !ld) el.phaseZh.hidden = !ld;   // without a lunar date the phase name is already the title
    setText(el.phaseEn, zhUi ? '' : m.nameEn);
    var noPhase = zhUi && !ld;                                // Chinese, no lunar date: the title already says it
    if (el.phaseEn.hidden !== zhUi) el.phaseEn.hidden = zhUi;
    if (el.phase.hidden !== noPhase) el.phase.hidden = noPhase;
    var pct = m.illuminationPct;
    if (!(pct >= 0)) { pct = Math.round(m.illumination * 100); if (!m.isWangDay && pct > 99) pct = 99; }
    setText(el.pct, pct + '%');
    var orbitOpen = el.wrap.classList.contains('is-orbit');
    if (orbitOpen && !scrubbing) measureOrbit();
    if (orbitOpen) {
      updateOrbit(md);
      paintOrbitBodies(scrubbing && discMs != null ? discMs : ctx.now.getTime());
      setText(el.observerLabel, (zhUi ? '从地球上看 · ' + m.nameZh : 'From Earth · ' + m.nameEn) + ' · ' + pct + '%');
    }
    var ev = nextEvent(ctx.now, m), s = ev ? nextParts(ev, lang) : null;
    if (s) {
      var sig = s.join('|');
      if (last.next !== sig) {
        last.next = sig;
        el.next.textContent = '';
        el.next.append(s[0], zh('span', 'mn-next-zh', s[1]), s[2]);
      }
    }
    if (el.next.hidden !== !s) el.next.hidden = !s;

    // Ruler
    var showRuler = !!(ld && ld.daysInMonth);      // an unknown month length gets no ruler rather than a guess
    var relaid = false;
    if (showRuler) {
      var d0 = ctx.now, startMs = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - (ld.day - 1)).getTime();
      relaid = buildRuler(startMs, ld.daysInMonth, lang);
      relaid = setToday(ld.day, lang) || relaid;
    }
    if (el.ruler.hidden !== !showRuler) { el.ruler.hidden = !showRuler; relaid = true; }
    if (showRuler) {
      if (!scrubbing) el.rulerW = el.ticks.clientWidth;          // re-measure at rest (resize lands here)
      if (relaid || !scrubbing) settleLabels();
      if (discMs == null) setKnob(scrubbing ? (ctx.now.getTime() - el.month.startMs) / DAY_MS - dayFrac() : ld.day - 1);
      setAttr(el.ruler, 'aria-valuenow', String(ld.day));
      setAttr(el.ruler, 'aria-valuetext', ld.label + ' · ' + (zhUi ? m.nameZh : m.nameEn) + ' · ' + pct + '%');
    }
    if (el.ruler.classList.contains('is-scrubbing') !== scrubbing) el.ruler.classList.toggle('is-scrubbing', scrubbing);

    if (zhUi) {
      setAttr(el.orb, 'aria-label', '月亮：' + m.nameZh + '，亮面 ' + pct + '%。' + (orbitOpen ? '返回月面' : '拉远看日地月'));
      setAttr(el.title, 'aria-label', (ld ? '农历' + ld.label : m.nameZh) + '：这是什么？');
      setAttr(el.phase, 'aria-label', '月相 ' + m.nameZh + '：这是什么？');
      setAttr(el.pct, 'aria-label', '亮面 ' + pct + '%：这是什么？');
    } else {
      setAttr(el.orb, 'aria-label', 'The Moon: ' + m.nameEn + ', ' + pct + '% illuminated. ' + (orbitOpen ? 'Back to Moon' : 'Show Sun, Earth and Moon'));
      setAttr(el.title, 'aria-label', (ld ? ld.label + ', lunar date' : m.nameZh + ', ' + m.nameEn) + ': what is this?');
      setAttr(el.phase, 'aria-label', (ld ? m.nameZh + ' ' : '') + m.nameEn + ': what is this?');
      setAttr(el.pct, 'aria-label', pct + '% illuminated: what is this?');
    }

    // Disc
    var day = ctx.appearance === 'day';
    var mode = day ? 'day' : 'night';
    if (el.orb.dataset.mode !== mode) el.orb.dataset.mode = mode;
    // Turn the disc so the zenith is up. Keep the angle continuous (never spin the long way round).
    // While time is being dragged the turn is held: from one day to the next at the same hour the Moon is now up,
    // now down, now near the zenith, and following that made the disc spin and shake under the finger. Only the
    // light moves during a scrub; the true tilt comes back when time does.
    var tilt;
    if (orbitOpen && el.geometry) {
      tilt = Math.atan2(el.geometry.uy, el.geometry.ux) * 360 / TAU;
    } else {
      tilt = sky ? sky.tilt : (south ? 180 : 0);
      if (scrubbing && last.tilt != null) tilt = last.tilt;
    }
    if (last.tilt != null) tilt += 360 * Math.round((last.tilt - tilt) / 360);
    if (last.tilt !== tilt) { last.tilt = tilt; el.orb.style.setProperty('--mn-tilt', tilt.toFixed(1) + 'deg'); }
    var illum = md.illumination;
    // Halo follows the light: stronger when fuller, and leaning towards the lit limb.
    var lean = Math.abs(Math.sin(TAU * md.phase)) * (1 - illum);
    var ldx = lightDir ? lightDir.x : (md.phase < 0.5 ? 1 : -1), ldy = lightDir ? lightDir.y : 0, tr = tilt * TAU / 360;
    var hx = ldx * Math.cos(tr) + ldy * Math.sin(tr), hy = -ldx * Math.sin(tr) + ldy * Math.cos(tr);   // on screen, y up
    var ho = orbitOpen ? '0' : (0.12 + 0.88 * Math.pow(illum, 0.7)).toFixed(scrubbing ? 2 : 3), ht = 'translate(' + (lean * hx * 36).toFixed(1) + '%,' + (-lean * hy * 36).toFixed(1) + '%)';
    if (last.ho !== ho) { last.ho = ho; el.halo.style.opacity = ho; }
    if (last.ht !== ht) { last.ht = ht; el.halo.style.transform = ht; }

    if (texState === 'ready' || texState === 'failed') {
      if (orbitOpen && cameraMix === 1) {
        clearTimeout(restTimer); restTimer = 0;
        paint(false);
        showFull();
      } else if (scrubbing) {
        // A frame that did not move time (the keep-alive while a finger rests) keeps the full bitmap it earned.
        if (!(fast.fullPhase >= 0 && Math.abs(fast.fullPhase - md.phase) < 2e-5 && !fast.on)) {
          paintFast();
          clearTimeout(restTimer);
          restTimer = setTimeout(restPaint, 220);
        }
      } else {
        clearTimeout(restTimer); restTimer = 0;
        if (fast.on || fast.fullPhase >= 0) {
          // Back in real time: the resting bitmap is usually still the right one, so this is free.
          fast.fullPhase = -1;
          paint(false);
          showFull();
        } else schedulePaint();
      }
      root.firstChild.classList.add('is-ready');
    } else if (!textureAsked) {
      textureAsked = true;
      var requestUpdate = ctx.requestUpdate;
      loadTexture(function () {
        if (!root) return;
        rendered.day = rendered.night = '';
        // Paint straight away (do not wait for a frame: a throttled or hidden page may not give one soon).
        if (state) { paint(true); root.firstChild.classList.add('is-ready'); }
        requestUpdate();
      });
    }
  }

  // ── Scrub gestures ─────────────────────────────────────────────────────────────────────────
  // Ruler: absolute — the handle sits under the finger; past either end time keeps flowing into the next
  // month. Disc: relative — one lunar day per 3% of its width. Either way the time the DISC shows eases after
  // the finger (≈75 ms), which also turns a far press on the ruler into a sweep instead of a jump.
  //
  // Two clocks, on purpose. The disc follows the finger continuously (discMs), so the terminator sweeps. The
  // shell's clock — the running head, the lunar date, and above all the day / night appearance — is given
  // whole days from the real now (same time of day), because sweeping it continuously through a month flips
  // paper and ink dozens of times a second. When the finger rests, the disc settles onto the shell's time
  // (a detent on the day), so everything on screen agrees whenever it is still. Letting go walks back the
  // same way and only then hands over to CCDesk.scrubEnd().
  // The orbit view is the exception (see shellMs): there the shell takes the continuous time too, so the
  // Earth never "catches up" a part-turn when the finger pauses or the drag ends.
  var drag = null, follow = { raf: 0, last: 0 }, keep = 0, detent = 0, suppressClick = false;
  var discMs = null;                                     // continuous time on the disc while a gesture runs

  function scrubTo(ms) { var D = window.CCDesk; return !!(D && typeof D.scrub === 'function' && D.scrub(new Date(ms))); }
  function shownMs() { var D = window.CCDesk; return (D && D.now ? D.now() : new Date()).getTime(); }
  function realMs() { var D = window.CCDesk; return (D && D.realNow ? D.realNow() : D && D.now ? D.now() : new Date()).getTime(); }
  function curMs() { return discMs != null ? discMs : shownMs(); }
  function quant(ms) { var r = realMs(); return r + Math.round((ms - r) / DAY_MS) * DAY_MS; }
  function orbitView() { return !!(el.wrap && el.wrap.classList.contains('is-orbit')); }
  // The close view hands the shell whole days (same hour, so paper and date hold still); in the orbit view
  // the scene is the shell's whole subject, so Sun, Earth, Moon, ruler and label read one continuous time
  // (the shell freezes its own day/night appearance beyond ±18 h, so nothing flickers).
  function shellMs(ms) { return orbitView() ? ms : quant(ms); }
  function dayFrac() { var d = new Date(realMs()); return (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400; }

  function dragTarget(dt) {
    if (drag.kind === 'disc') return drag.t0 + (drag.x - drag.x0) / (0.03 * drag.w) * DAY_MS;
    var mo = el.month, x = drag.x - drag.left, W = drag.w;
    if (!mo) return drag.target;
    if (x >= 0 && x <= W) { drag.edge = 0; return mo.startMs + (x / W * (mo.n - 1) + dayFrac()) * DAY_MS; }
    var dir = x < 0 ? -1 : 1, over = x < 0 ? -x : x - W;
    var t = drag.target;
    if (drag.edge !== dir) {                             // just crossed the end: start from the last / first day
      drag.edge = dir;
      var edgeT = mo.startMs + ((dir > 0 ? mo.n - 1 : 0) + dayFrac()) * DAY_MS;
      t = dir > 0 ? Math.max(t, edgeT) : Math.min(t, edgeT);
    }
    var rate = Math.min(14, 1.5 + over / 8);             // days per second, faster the further out
    return t + dir * rate * dt * DAY_MS;
  }
  function followStep(ts) {
    follow.raf = 0;
    if (!drag || !drag.moved) return;
    var dt = Math.min(0.064, Math.max(0, (ts - follow.last) / 1000)); follow.last = ts;
    var back = drag.kind === 'return';
    drag.target = back ? realMs() : drag.resting ? drag.restT : dragTarget(dt);
    var gap = drag.target - drag.shown;
    if (Math.abs(gap) < (orbitView() ? 30000 : 1200000)) drag.shown = drag.target;  // twenty minutes of Moon is well under a pixel of terminator
    else drag.shown += gap * (1 - Math.exp(-dt / (back ? 0.085 : drag.resting ? 0.07 : 0.075)));
    discMs = drag.shown;
    if (el.month) setKnob((drag.shown - el.month.startMs) / DAY_MS - dayFrac());
    scrubTo(shellMs(drag.shown));                        // the shell re-runs update() for this frame
    var arrived = drag.shown === drag.target;
    if (back && arrived) { endGesture(); return; }
    if (arrived && !drag.edge) return;                   // still: nothing to do until the finger moves again
    follow.raf = requestAnimationFrame(followStep);
  }
  function kick() { if (!follow.raf) { follow.last = performance.now(); follow.raf = requestAnimationFrame(followStep); } }
  function endGesture() {
    drag = null; discMs = null;
    clearInterval(keep); keep = 0; clearTimeout(detent); detent = 0;
    if (follow.raf) { cancelAnimationFrame(follow.raf); follow.raf = 0; }
    if (window.CCDesk && window.CCDesk.scrubEnd) window.CCDesk.scrubEnd();
  }
  // Walk back to now along the same days, then give the clock back.
  function goHome() {
    clearInterval(keep); keep = 0; clearTimeout(detent); detent = 0;
    var from = curMs();
    if (lastCtx && lastCtx.reducedMotion || Math.abs(from - realMs()) < 60000) { endGesture(); return; }
    drag = { kind: 'return', moved: true, shown: from, target: realMs(), edge: 0 };
    kick();
  }

  function onScrubDown(e) {
    if ((drag && drag.kind !== 'return') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var isDisc = e.currentTarget === el.orb;
    var rect = (isDisc ? el.orb : el.ticks).getBoundingClientRect();
    if (!rect.width) return;
    var caught = !!drag;                                 // grabbed while it was on its way home: carry on from there
    var now = curMs();
    drag = { kind: isDisc ? 'disc' : 'ruler', node: e.currentTarget, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX,
             left: rect.left, w: isDisc ? el.orb.offsetWidth : rect.width, t0: now, target: now, shown: now, moved: false, edge: 0, resting: false, restT: 0, caught: caught };
    if (!isDisc) el.rulerW = rect.width;
    try { drag.node.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function onScrubMove(e) {
    if (!drag || drag.kind === 'return' || e.pointerId !== drag.id) return;
    drag.x = e.clientX;
    if (!drag.moved) {
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.abs(dx) < (drag.kind === 'disc' ? 6 : 4) || (drag.kind === 'disc' && Math.abs(dx) < Math.abs(dy))) return;
      drag.moved = true;
      if (drag.kind === 'disc') drag.x0 = e.clientX;     // no jump when the threshold is crossed
      clearInterval(keep);
      keep = setInterval(function () { if (drag && drag.moved) scrubTo(shellMs(drag.shown)); }, 3000);   // a resting finger is not "left alone"
    }
    // When the finger pauses, the disc settles onto the day the shell is showing (a detent), so the Moon,
    // the date and the running head agree whenever nothing is moving. Not in the orbit view: there the shell
    // already shares the continuous time, and a detent would visibly spin the Earth under a resting finger.
    drag.resting = false; clearTimeout(detent);
    detent = setTimeout(function () {
      detent = 0;
      if (drag && drag.kind !== 'return' && drag.moved && !drag.edge && !orbitView()) { drag.resting = true; drag.restT = quant(drag.target); kick(); }
    }, 110);
    kick();
  }
  function onScrubUp(e) {
    if (!drag || drag.kind === 'return' || e.pointerId !== drag.id) return;
    var moved = drag.moved, caught = drag.caught;
    try { drag.node.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved || caught) {
      if (moved) { suppressClick = true; setTimeout(function () { suppressClick = false; }, 80); }   // a drag is not a question
      goHome();
    } else drag = null;
  }
  function onScrubClick(e) {
    if (suppressClick) { suppressClick = false; e.stopPropagation(); e.preventDefault(); return; }
    if (e.currentTarget === el.orb) setOrbit(!el.wrap.classList.contains('is-orbit'));
  }
  function onScrubKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var D = window.CCDesk;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      var step = (e.shiftKey ? DAY_MS / 4 : DAY_MS) * (e.key === 'ArrowLeft' ? -1 : 1);
      if (drag) { drag = null; discMs = null; if (follow.raf) { cancelAnimationFrame(follow.raf); follow.raf = 0; } }
      scrubTo(shownMs() + step);                         // keys step the shell's clock exactly
    } else if (e.key === 'Escape') {
      if (lastCtx && lastCtx.scrubbing) { e.preventDefault(); goHome(); }
    } else if (e.key === 'Enter' || e.key === ' ') {
      // The pager leaves every key inside a scrub region to us, so the question is asked here.
      e.preventDefault();
      if (e.currentTarget === el.orb) { setOrbit(!el.wrap.classList.contains('is-orbit')); return; }
      var content = lastCtx ? explain(e.currentTarget.getAttribute('data-explain'), lastCtx) : null;
      if (content && D && typeof D.explain === 'function') D.explain(content);
    }
  }
  function bindScrub(node) {
    node.addEventListener('pointerdown', onScrubDown);
    node.addEventListener('pointermove', onScrubMove);
    node.addEventListener('pointerup', onScrubUp);
    node.addEventListener('pointercancel', onScrubUp);
    node.addEventListener('click', onScrubClick);
    node.addEventListener('keydown', onScrubKey);
  }

  // ── Explanations ───────────────────────────────────────────────────────────────────────────
  function when(d) {
    if (!d || isNaN(d.getTime())) return '';
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear() + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function dayOnly(d) {
    var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear();
  }
  var NASA_PHASES = { name: 'NASA — Moon phases', url: 'https://science.nasa.gov/moon/moon-phases/' };
  var HKO_CAL = { name: 'Hong Kong Observatory — the Chinese calendar', url: 'https://www.hko.gov.hk/en/gts/time/calendarinfo.htm' };
  // The names in the order the month meets them; `match` is what almanac.moon().nameZh says for that stretch.
  var NAMES = [
    { zh: '朔', py: 'shuò', en: 'the dark new moon, when the Moon stands between us and the Sun', match: '新月' },
    { zh: '蛾眉月', py: 'é méi yuè', en: '“moth-eyebrow”, the first thin crescent of the evening', match: '蛾眉月' },
    { zh: '上弦', py: 'shàng xián', en: '“upper bowstring”, the half moon of the first quarter', match: '上弦月' },
    { zh: '盈凸', py: 'yíng tū', en: 'the swelling gibbous moon', match: '盈凸月' },
    { zh: '望', py: 'wàng', en: '“gazing” — the full moon, facing the Sun across the sky', match: '满月' },
    { zh: '亏凸', py: 'kuī tū', en: 'the shrinking gibbous moon', match: '亏凸月' },
    { zh: '下弦', py: 'xià xián', en: '“lower bowstring”, the half moon of the last quarter', match: '下弦月' },
    { zh: '残月', py: 'cán yuè', en: 'the “remnant” crescent, seen before dawn', match: '残月' },
    { zh: '晦', py: 'huì', en: 'the dark last day of the month', match: '' }
  ];

  // Which way the lit edge faces on this screen, as one of eight directions (0 = right, counter-clockwise).
  var SIDES = { en: ['Right', 'Upper right', 'Top', 'Upper left', 'Left', 'Lower left', 'Bottom', 'Lower right'],
                zh: ['右', '右上', '上', '左上', '左', '左下', '下', '右下'] };
  function litSide(sky, m, south) {
    var chi = sky ? sky.brightLimb * TAU / 360 : null, tr = (sky ? sky.tilt : (south ? 180 : 0)) * TAU / 360;
    var ldx = chi != null ? -Math.sin(chi) : (m.phase < 0.5 ? 1 : -1), ldy = chi != null ? Math.cos(chi) : 0;
    var hx = ldx * Math.cos(tr) + ldy * Math.sin(tr), hy = -ldx * Math.sin(tr) + ldy * Math.cos(tr);
    return ((Math.round(Math.atan2(hy, hx) / (TAU / 8)) % 8) + 8) % 8;
  }
  // Chinese dates: 12月24日 09:28 (the year only when it is not this one).
  function dateZh(d, now) {
    if (!d || isNaN(d.getTime())) return '';
    return (now && d.getFullYear() !== now.getFullYear() ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function whenZh(d, now) { var s = dateZh(d, now); return s ? s + ' ' + clock(d) : ''; }
  var NASA_PHASES_ZH = { name: 'NASA · 月相（英文）', url: NASA_PHASES.url };
  var HKO_CAL_ZH = { name: '香港天文台 · 公历与农历', url: 'https://www.hko.gov.hk/sc/gts/time/calendarinfo.htm' };
  // The same nine names for a reader who already knows them: when and where each is seen.
  var NAMES_ZH = [
    { zh: '朔', say: '日月同升同落，整夜不见月', match: '新月' },
    { zh: '蛾眉月', say: '初三初四，日落后西边低空的一弯细月', match: '蛾眉月' },
    { zh: '上弦', say: '初七初八，半个月面，亮在西侧，上半夜可见', match: '上弦月' },
    { zh: '盈凸', say: '一晚比一晚圆', match: '盈凸月' },
    { zh: '望', say: '月满，日落时东升，整夜当空', match: '满月' },
    { zh: '亏凸', say: '圆过之后，升起一晚比一晚迟', match: '亏凸月' },
    { zh: '下弦', say: '廿二廿三，半个月面，亮在东侧，后半夜才升起', match: '下弦月' },
    { zh: '残月', say: '月底，黎明前东边低空的一弯', match: '残月' },
    { zh: '晦', say: '月末最后一天，不见月', match: '' }
  ];

  function explainZh(key, ctx, v) {
    var A = ctx.almanac, m = v.m, ld = v.ld, pct = v.pct, sky = v.sky, n = v.n, start = v.start, now = ctx.now;
    var lat = ctx.location && ctx.location.lat;
    var where = typeof lat === 'number' ? (lat < 0 ? '南纬 ' : '北纬 ') + Math.abs(lat).toFixed(0) + '°' : '你所在的纬度';
    var lunarFull = ld ? (lunarYearZh(ctx) ? lunarYearZh(ctx) + '年' : '') + ld.label : '';
    var size = n === 30 ? '月大' : n === 29 ? '月小' : '';
    var lastDay = n ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + n - 1) : null;
    function lunarFacts(list) { return list.filter(function (f) { return f.value; }); }

    if (key === 'disc') {
      return {
        eyebrow: '此刻的月亮',
        titleZh: m.nameZh, titleEn: '',
        lead: '月亮自己不发光，朝着太阳的那一半永远是亮的。月相不是地球的影子遮出来的（那是月食），而是月亮绕地球一圈，我们看到的亮面时多时少。',
        body: [
          '月亮在天上怎么「挂」，要看你站在哪里、此刻几点。记住一条就够：亮边永远指向太阳。所以在低纬度的傍晚，初三初四的月牙常像一只仰着的碗；越往北，它越是竖起来，像一弯钩；到了南半球，整个月面上下颠倒，上弦月亮的是左边。',
          '这块屏按' + where + ' 来画：' +
            (!sky ? '上方为北。'
              : sky.isUp ? '此刻月亮在地平线上，画的就是它在你那片天空里的倾斜。'
              : '此刻月亮在地平线下，就按它升到最高时的样子画。') +
            (m.isWangDay ? '今日是望，整面都亮。'
              : m.isShuoDay ? '今日是朔，亮面几乎全背着我们。'
              : m.waxing ? '现在是「盈」，一晚比一晚亮。' : '现在是「亏」，一晚比一晚暗。'),
          '在月面上横向拖动，或拖下方的日尺，看这一个月怎么走；松手，回到现在。'
        ],
        facts: lunarFacts([
          { label: '亮面', value: pct + '%' },
          { label: '月龄', value: m.ageDays >= 0 ? m.ageDays.toFixed(1) + ' 天' : '' },
          { label: '下次望', value: whenZh(v.nextFull, now) },
          { label: '下次朔', value: whenZh(v.nextNew, now) },
          { label: '月面底图', value: 'NASA 月球勘测轨道飞行器' }
        ]),
        source: NASA_PHASES_ZH
      };
    }
    if (key === 'date') {
      var body = ['从朔到下一次朔平均 29.53 天（朔望月），所以农历一个月不是 29 天就是 30 天：30 天叫月大，29 天叫月小。' +
        (n ? '本月是' + monthNumZh(ld) + (size ? size.charAt(1) : '') + '，共 ' + n + ' 天。' : '') +
        '哪个月大、哪个月小没有固定次序，要按每次合朔的实际时刻一个月一个月地算。',
        '推算以北京时间为准，国家标准 GB/T 33661-2017《农历的编算和颁行》写的就是这条规则：合朔所在的那一天为初一。'];
      if (ld.leap) body.push('闰月：十二个朔望月约 354 天，比一个回归年少 11 天左右，所以两三年要多加一个月，十九年七闰。加在哪里？不含中气的那个月定为闰月，沿用前一个月的名字。');
      var out = {
        eyebrow: '农历日期',
        titleZh: ld.label, titleEn: '',
        lead: '农历的月跟着月亮走，看日期就大致知道月亮的样子：初一不见月，初七初八上弦，十五十六月圆，廿二廿三下弦，月底只剩黎明前的一弯残月。',
        body: body,
        facts: lunarFacts([
          { label: '农历', value: lunarFull },
          { label: '本月天数', value: n ? n + ' 天' + (size ? '（' + size + '）' : '') : '' },
          { label: '初一', value: dateZh(start, now) },
          { label: n ? lunarDayZh(n) + '（月末）' : '', value: lastDay ? dateZh(lastDay, now) : '' }
        ])
      };
      if (v.hkoCovers) out.source = HKO_CAL_ZH;
      return out;
    }
    if (key === 'phase') {
      var hui = m.isHuiDay && !m.isShuoDay;
      var row = function (from, to) {
        return NAMES_ZH.slice(from, to).map(function (x) {
          var here = x.match === m.nameZh || (hui && x.zh === '晦');
          return (here ? '【' + x.zh + '】' : x.zh) + '，' + x.say;
        }).join('；') + '。';
      };
      return {
        eyebrow: '月相',
        titleZh: m.nameZh, titleEn: m.namePinyin || '',
        lead: '一个月里，月亮的每个样子都有名字。现在是' + m.nameZh + (hui ? '，又逢晦日' : '') + '，下面用【 】标出。朔、弦、望、晦是历法上的四个节点；盈凸、亏凸是现代天文的叫法。',
        body: [
          '由朔到望，是「盈」：' + row(0, 5),
          '由望到晦，是「亏」：' + row(5, 9),
          '「弦」是弓弦：半月一边弯、一边直，《释名》说它「若张弓施弦也」。分辨上弦、下弦有句口诀：上上上西西，下下下东东——上弦月出现在上半月的上半夜，在偏西的天空，亮的是西半边；下弦月反过来。'
        ],
        facts: [
          { label: '此刻', value: m.nameZh },
          { label: '亮面', value: pct + '%' },
          { label: '屏上亮边朝向', value: pct > 0 && pct < 100 ? SIDES.zh[litSide(sky, m, v.south)] : '' }
        ].filter(function (f) { return f.value; })
      };
    }
    if (key === 'mark') {
      if (m.isShuoDay || m.isWangDay) {
        var full = m.isWangDay && !m.isShuoDay;
        var inst = null, d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        try { inst = A.nextMoonPhase(d0, full ? 0.5 : 0); } catch (e) { inst = null; }
        return full ? {
          eyebrow: '印',
          titleZh: '望', titleEn: 'wàng',
          lead: '这方印只在月亮真正最圆的那一天出现。望，是月亮走到与太阳正相对的那一刻：日落月升，整夜当空。《释名》说：「日在东，月在西，遥相望也。」',
          body: ['「十五的月亮十六圆」是真的。初一由朔定死了，望却不一定落在十五：月亮的轨道是椭圆，从朔走到望，快则不到十四天，慢则十五天半有余，所以望多在十五、十六，偶尔在十四或十七。' +
            (ld ? '这个月的望在' + (ld.dayZh || lunarDayZh(ld.day)) + '。' : '')],
          facts: lunarFacts([{ label: '望的时刻', value: whenZh(inst, now) }, { label: '农历', value: lunarFull }])
        } : {
          eyebrow: '印',
          titleZh: '朔', titleEn: 'shuò',
          lead: '这方印只在合朔的那一天出现。朔，是月亮走到太阳和地球之间的那一刻：亮面全背着我们，月亮又与太阳同升同落，所以看不见。',
          body: [
            '初一为什么一定是朔？因为农历就是这样定的：合朔所在的那一天（按北京时间）就是初一。是先有朔，才有初一。若你不在东八区，本地合朔的日子可能与初一差一天，这方印跟着本地的合朔走。',
            '《释名》解「朔」：「苏也，月死复苏生也。」月光尽了，从这一天重新生出来。它的前一天，上个月的最后一天，叫晦。'
          ],
          facts: lunarFacts([{ label: '合朔时刻', value: whenZh(inst, now) }, { label: '农历', value: lunarFull }])
        };
      }
      if (m.isHuiDay) {
        return {
          eyebrow: '记号',
          titleZh: '晦', titleEn: 'huì',
          lead: '晦是农历每月的最后一天，廿九或三十。这天月亮离太阳太近，淹没在晨光里，看不见。下一次合朔，就是初一。',
          body: ['《释名》：「晦，灰也，火死为灰，月光尽似之也。」朔、弦、望、晦，古人用这四个字给一个月打节拍。'],
          facts: lunarFacts([{ label: '下次朔', value: whenZh(v.nextNew, now) }, { label: '农历', value: lunarFull }])
        };
      }
      return null;
    }
    if (key === 'pct') {
      var tomorrow = null;
      try { tomorrow = A.moon(new Date(now.getTime() + DAY_MS)).illuminationPct; } catch (e) { tomorrow = null; }
      var f2 = [{ label: '此刻', value: pct + '%' }, { label: '趋势', value: m.waxing ? '盈（渐圆）' : '亏（渐缺）' }];
      if (tomorrow >= 0) f2.push({ label: '明日此时', value: tomorrow + '%' });
      return {
        eyebrow: '亮面',
        titleZh: '亮面 ' + pct + '%', titleEn: '',
        lead: '我们看到的月面里，被太阳照亮的部分占多少：朔是 0%，上弦、下弦是 50%，望是 100%。',
        body: ['它算的是面积，不是日子过了几成，所以变化并不均匀：弦前后一天能变十来个百分点，朔、望附近却几乎不动——十四、十五、十六的月亮看上去都很圆，就是这个缘故。屏上只有望的当天才写 100%。'],
        facts: f2
      };
    }
    if (key === 'ruler') {
      if (!ld || !n) return null;
      var fullIn = null, fullDay = '';
      try {
        var f0 = A.nextMoonPhase(start, 0.5);
        if (f0.getTime() < start.getTime() + n * DAY_MS) { fullIn = f0; fullDay = (A.lunarDate(f0) || {}).dayZh || ''; }
      } catch (e) { fullIn = null; }
      var today = ld.dayZh || lunarDayZh(ld.day);
      return {
        eyebrow: '日尺',
        titleZh: ld.monthZh || '', titleEn: '',
        lead: '一格一天，这个月共 ' + n + ' 格。带颜色的那一格是今天（' + today + '），它左边颜色深些的，是已经过去的日子。',
        body: [
          '最左端是初一，朔；中间标着十五，望就在它附近，可能是十五，也可能是十六、十七。' + (fullDay ? '这个月的望在' + fullDay + '。' : ''),
          '沿着日尺拖，或直接拖月亮，看这一个月的盈亏；拖过两端，会接着走进上个月、下个月。松手，回到现在。键盘：← → 一次一天，加 Shift 一次六小时，Esc 返回。'
        ],
        facts: lunarFacts([
          { label: '今天', value: today + '（第 ' + ld.day + ' / ' + n + ' 天）' },
          { label: '初一', value: dateZh(start, now) },
          { label: '本月的望', value: fullIn ? whenZh(fullIn, now) : '' },
          { label: lunarDayZh(n) + '（月末）', value: dateZh(lastDay, now) }
        ])
      };
    }
    if (key === 'scene') {
      return {
        eyebrow: '日 · 地 · 月',
        titleZh: '月相从哪里来', titleEn: '',
        lead: '太阳在画面左侧，地球和月亮各有朝着它的一半是亮的。月亮此刻就在轨道上那一点：从地球看去，亮面占 ' + pct + '%，所以是' + m.nameZh + '。',
        body: [
          '月相不是地球的影子遮出来的。月亮绕地球一圈，走到地球和太阳之间，亮面背着我们，是朔；走到背后，亮面正对我们，是望；在侧面，就见半月。',
          '月亮走的白道和太阳走的黄道之间约有 5.1° 的夹角，朔时月亮通常从日地连线的上方或下方经过。正因如此，大多数的朔并没有日食，大多数的望也没有月食；只有朔或望恰好落在两道的交点附近，才会有食。',
          '慢慢拖动下方日尺，看大陆转过地球的晨昏线。月亮每绕地球一圈也自转一圈，同一面始终朝向地球；从旁边看，月海会转到背后，再从另一侧出现。画面里的大小和距离经过缩放。'
        ],
        facts: [
          { label: '此刻', value: m.nameZh + ' · ' + pct + '%' },
          { label: '白道对黄道', value: '约 5.1°' },
          { label: '朔望月', value: '约 29.53 天' },
          { label: '地月平均距离', value: '约 38.4 万公里' }
        ],
        source: NASA_PHASES_ZH
      };
    }
    if (key === 'sun') {
      return {
        eyebrow: '太阳',
        titleZh: '太阳', titleEn: '',
        lead: '月光就是月面反射的太阳光。这一屏里，地球的昼半球、月亮的亮面，都朝着左边的太阳——对上这一条，月相就说通了。',
        body: [
          '日面纹理取自 NASA 太阳动力学天文台的历史照片。拖动日尺，黑子会随日面转向边缘，再从视野中消失。这里用约 27 天一圈演示自转，黑子位置仅供演示。',
          '日地距离约 1.5 亿公里，差不多是地月距离的四百倍。为了同屏看清，这里把它拉到了近旁。'
        ],
        facts: [
          { label: '日地距离', value: '约 1.5 亿公里' },
          { label: '直径', value: '约为地球的 109 倍' },
          { label: '影像', value: 'NASA SDO/HMI' }
        ],
        source: { name: 'NASA · 太阳动力学天文台（英文）', url: 'https://sdo.gsfc.nasa.gov/' }
      };
    }
    if (key === 'earth') {
      return {
        eyebrow: '地球',
        titleZh: '地球', titleEn: '',
        lead: '你就站在这颗球上看月亮。它朝太阳的一面是白天，背着的一面是黑夜——和月亮的亮暗，是同一个道理。',
        body: [
          '影像是 NASA 的卫星合成图「蓝色弹珠」，这里按画面左侧的太阳重新打光：向日的一半亮着，背日的一半隐进夜色。地球随所选时刻自转，大洲依次转进白天；云层属于合成图本身，并不代表所选时刻的天气。',
          '月亮绕地球一圈约 27.3 天；但地球自己也在绕太阳走，月亮要再回到太阳的方向，从这次朔到下次朔是 29.53 天——农历的一个月，就是这个周期。'
        ],
        facts: [
          { label: '地月平均距离', value: '约 38.4 万公里' },
          { label: '恒星月', value: '约 27.3 天' },
          { label: '朔望月', value: '约 29.53 天' },
          { label: '影像', value: 'NASA Blue Marble' }
        ],
        source: { name: 'NASA · Blue Marble（英文）', url: 'https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/' }
      };
    }
    return null;
  }

  function explain(key, ctx) {
    var A = ctx && ctx.almanac, m = null, ld = null;
    try { if (A) { m = A.moon(ctx.now); ld = A.lunarDate(ctx.now); } } catch (e) { m = null; }
    if (!m) return null;
    var pct = m.illuminationPct;
    if (!(pct >= 0)) pct = Math.min(99, Math.round(m.illumination * 100));
    var sky = skyFor(ctx), lat = ctx.location && ctx.location.lat;
    var where = typeof lat === 'number' ? Math.abs(lat).toFixed(0) + '° ' + (lat < 0 ? 'south' : 'north') : 'your latitude';
    var age = m.ageDays >= 0 ? m.ageDays.toFixed(1) + ' days since new moon' : '';
    var nextFull = m.nextFull || new Date(ctx.now.getTime() + m.daysToFull * DAY_MS);
    var nextNew = m.nextNew || new Date(ctx.now.getTime() + m.daysToNew * DAY_MS);
    var n = ld && ld.daysInMonth;
    var start = ld ? new Date(ctx.now.getFullYear(), ctx.now.getMonth(), ctx.now.getDate() - (ld.day - 1)) : null;
    var hkoCovers = ctx.now.getFullYear() <= 2027;       // the HKO-derived table; later years come from the extension file
    if (key === 'date' && !ld) key = 'phase';            // without a lunar date the title shows the phase name
    var south = !!(ctx.location && ctx.location.lat < 0);
    if (langOf(ctx) === 'zh') {
      return explainZh(key, ctx, { m: m, ld: ld, pct: pct, sky: sky, n: n, start: start, nextFull: nextFull, nextNew: nextNew,
                                   hkoCovers: hkoCovers, south: south });
    }

    if (key === 'disc') {
      return {
        eyebrow: 'The Moon right now',
        titleZh: m.nameZh, titleEn: m.nameEn,
        lead: 'The Sun always lights one half of the Moon. As the Moon circles the Earth we see more or less of that lit half — that is all a phase is.',
        body: [
          'How it hangs depends on where you stand and on the hour. The lit edge always points at the Sun, so near the equator a young evening crescent lies on its back like a bowl, far to the north it stands up like a bracket, and south of the equator the whole Moon is the other way up. ' +
            'This screen is drawn for ' + where + ': ' +
            (!sky ? 'north is up.'
              : sky.isUp ? 'the Moon is above your horizon now, and this is how it is tilted in your sky.'
              : 'the Moon is below your horizon now, so it is drawn as it hangs when it is highest.') +
            (m.isWangDay ? ' Today it is full, so its whole face is lit.'
              : m.isShuoDay ? ' Today is the new moon, so almost none of the lit half faces us.'
              : ' It is ' + (m.waxing ? 'waxing: the light grows night by night.' : 'waning: the light shrinks night by night.')),
          'Drag across the Moon, or along the ruler of days below it, to watch the month pass. Let go and it returns to now.'
        ],
        facts: [
          { label: 'Illuminated', value: pct + '%' },
          { label: 'Age', value: age },
          { label: 'Next full moon', value: when(nextFull), valueZh: '望' },
          { label: 'Next new moon', value: when(nextNew), valueZh: '朔' },
          { label: 'Surface map', value: 'NASA Lunar Reconnaissance Orbiter' }
        ],
        source: NASA_PHASES
      };
    }
    if (key === 'date') {
      var body = ['This month has ' + (n ? n + ' days' : '29 or 30 days') + '. One new moon to the next takes about 29½ days, so a lunar month is 29 or 30 whole days — the date is also roughly the Moon’s age.'];
      if (ld.leap) body.push('闰 marks a leap month. Twelve lunar months fall about eleven days short of a solar year, so an extra month is added every two or three years to keep the calendar in step with the seasons; it repeats the number of the month before it.');
      var facts = [{ label: 'Lunar date', value: 'Day ' + ld.day + ' of the ' + (ld.monthEn || ordinal(ld.month) + ' month'), valueZh: ld.label }];
      if (n) facts.push({ label: 'Days in this month', value: String(n) });
      facts.push({ label: 'Month began', value: dayOnly(start), valueZh: '初一' });
      if (n) facts.push({ label: 'Last day', value: dayOnly(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n - 1)), valueZh: lunarDayZh(n) });
      var out = {
        eyebrow: 'Lunar date',
        titleZh: ld.label, titleEn: 'Day ' + ld.day + ' of the ' + (ld.monthEn || ordinal(ld.month) + ' month'),
        lead: 'A Chinese month begins on the day of the new moon (朔), so the date follows the Moon: 初一 is dark, the middle of the month is full, and the last days are a thin crescent before dawn.',
        body: body, facts: facts
      };
      if (hkoCovers) out.source = HKO_CAL;
      return out;
    }
    if (key === 'phase') {
      var hui = m.isHuiDay && !m.isShuoDay;
      function row(from, to) {
        return NAMES.slice(from, to).map(function (x) {
          var here = x.match === m.nameZh || (hui && x.zh === '晦');
          return (here ? '【' + x.zh + '】' : x.zh) + ' ' + x.py + ', ' + x.en + (here ? ' — now' : '');
        }).join('; ') + '.';
      }
      return {
        eyebrow: 'Phase of the Moon',
        titleZh: m.nameZh, titleEn: m.nameEn,
        lead: 'Chinese names the Moon’s shapes as the month passes. Right now it is ' + m.nameZh + (m.namePinyin ? ' (' + m.namePinyin + ')' : '') + ': ' + m.nameEn.toLowerCase() + (hui ? ', on 晦, the last day of the month' : '') + '. The current name is marked 【 】 below.',
        body: ['Growing: ' + row(0, 5), 'Shrinking: ' + row(5, 9)],
        facts: [
          { label: 'Now', value: m.nameEn, valueZh: m.nameZh },
          { label: 'Illuminated', value: pct + '%' },
          { label: 'Lit side here', value: pct > 0 && pct < 100 ? SIDES.en[litSide(sky, m, south)] : '' }
        ].filter(function (f) { return f.value; })
      };
    }
    if (key === 'mark') {
      if (m.isShuoDay || m.isWangDay) {
        var full = m.isWangDay && !m.isShuoDay;
        var frac = full ? 0.5 : 0, inst = null, d0 = new Date(ctx.now.getFullYear(), ctx.now.getMonth(), ctx.now.getDate());
        try { inst = A.nextMoonPhase(d0, frac); } catch (e) { inst = null; }
        return {
          eyebrow: 'The seal',
          titleZh: full ? '望' : '朔', titleEn: full ? 'wàng — full moon' : 'shuò — new moon',
          lead: full
            ? 'The seal appears only on the day the Moon is exactly full — when it stands opposite the Sun and rises as the Sun sets.'
            : 'The seal appears only on the day of the new moon — when the Moon passes between us and the Sun and cannot be seen. That day is 初一, the first of the lunar month.',
          body: [full
            ? 'The full moon does not always fall on 十五: it comes most often on 十五 or 十六, and sometimes on 十七.'
            : 'The day before it, the last of the old month, is called 晦 (huì).'],
          facts: [
            { label: full ? 'Exactly full' : 'Exactly new', value: when(inst) },
            { label: 'Lunar date', value: ld ? 'Day ' + ld.day : '', valueZh: ld ? ld.label : '' }
          ].filter(function (f) { return f.value || f.valueZh; })
        };
      }
      if (m.isHuiDay) {
        return {
          eyebrow: 'The mark',
          titleZh: '晦', titleEn: 'huì — the last day of the lunar month',
          lead: 'On the last day of a lunar month the Moon is too close to the Sun to be seen. 晦 means dark or obscure; tomorrow is 朔, the new moon, and 初一.',
          body: [],
          facts: [
            { label: 'Next new moon', value: when(nextNew), valueZh: '朔' },
            { label: 'Lunar date', value: ld ? 'Day ' + ld.day : '', valueZh: ld ? ld.label : '' }
          ].filter(function (f) { return f.value || f.valueZh; })
        };
      }
      return null;
    }
    if (key === 'pct') {
      var tomorrow = null;
      try { tomorrow = A.moon(new Date(ctx.now.getTime() + DAY_MS)).illuminationPct; } catch (e) { tomorrow = null; }
      var f2 = [{ label: 'Illuminated now', value: pct + '%' }, { label: 'Trend', value: m.waxing ? 'Waxing (growing)' : 'Waning (shrinking)' }];
      if (tomorrow >= 0) f2.push({ label: 'This time tomorrow', value: tomorrow + '%' });
      return {
        eyebrow: 'Illumination',
        titleEn: pct + '% illuminated',
        lead: 'This is how much of the Moon’s face, as we see it, is in sunlight: 0% at new moon, about 50% at the two half moons (弦), 100% at full.',
        body: ['It is the share of the disc’s area, so it changes fastest around the half moons and slowly near new and full. 100% is shown only on the day of the full moon (望).'],
        facts: f2
      };
    }
    if (key === 'ruler') {
      if (!ld || !n) return null;
      var fullIn = null;
      try {
        var f0 = A.nextMoonPhase(start, 0.5);
        if (f0.getTime() < start.getTime() + n * DAY_MS) fullIn = f0;
      } catch (e) { fullIn = null; }
      var f3 = [
        { label: 'Today', value: 'Day ' + ld.day + ' of ' + n, valueZh: ld.dayZh || lunarDayZh(ld.day) },
        { label: 'Month began', value: dayOnly(start), valueZh: '初一' }
      ];
      if (fullIn) f3.push({ label: 'Full moon this month', value: when(fullIn), valueZh: '望' });
      f3.push({ label: 'Last day', value: dayOnly(new Date(start.getFullYear(), start.getMonth(), start.getDate() + n - 1)), valueZh: lunarDayZh(n) });
      return {
        eyebrow: 'The ruler of days',
        titleZh: ld.monthZh || '', titleEn: 'This lunar month, day by day',
        lead: 'Each tick is one day of this lunar month — ' + n + ' of them. The coloured tick is today, ' + (ld.dayZh || lunarDayZh(ld.day)) + '; the darker ticks to its left are the days already gone.',
        body: [
          '初一, at the left end, is the day of the new moon; the full moon falls around 十五–十七, in the middle.',
          'Drag along the ruler — or across the Moon itself — to watch the month pass, and keep going past either end for the months before and after. Let go and it returns to now. On a keyboard: ← → move one day, with Shift a quarter of a day, Esc returns.'
        ],
        facts: f3
      };
    }
    if (key === 'scene') {
      return {
        eyebrow: 'Sun · Earth · Moon',
        titleZh: '日 · 地 · 月', titleEn: 'Where the phase comes from',
        lead: 'The Sun, over on the left, lights one half of the Earth and one half of the Moon. The Moon stands at that point of its orbit: from Earth we see ' + pct + '% of its disc in sunlight — ' + m.nameEn.toLowerCase() + '.',
        body: [
          'A phase is not the Earth’s shadow. As the Moon circles the Earth we simply see its lit half from a changing angle: between Earth and Sun it is new, opposite the Sun it is full, side-on it is a half moon.',
          'The Moon’s orbit is tilted about 5.1° against the Earth’s path around the Sun, so at new moon it usually passes above or below the Earth–Sun line — which is why most months bring no eclipse at all.',
          'Drag the ruler slowly to see continents cross into daylight. The Moon turns once each orbit, keeping one face towards Earth. From this side view, lunar seas pass out of sight and return. Sizes and distances are compressed.'
        ],
        facts: [
          { label: 'Now', value: m.nameEn + ' · ' + pct + '%', valueZh: m.nameZh },
          { label: 'Orbit tilt', value: 'about 5.1°' },
          { label: 'New moon to new moon', value: 'about 29.53 days', valueZh: '朔望月' },
          { label: 'Earth–Moon distance', value: 'about 384,400 km on average' }
        ],
        source: NASA_PHASES
      };
    }
    if (key === 'sun') {
      return {
        eyebrow: 'The Sun',
        titleZh: '日', titleEn: 'The Sun',
        lead: 'Moonlight is sunlight, reflected. Everything in this view agrees on one thing: the Earth’s day side and the Moon’s lit side both face the Sun on the left.',
        body: [
          'The surface uses an archival NASA Solar Dynamics Observatory image. Drag the ruler to carry sunspots towards the limb and out of sight. Their motion illustrates a roughly 27-day rotation.',
          'The real Sun is about 150 million kilometres away, near four hundred times the distance to the Moon; it is brought close here so all three fit on one screen.'
        ],
        facts: [
          { label: 'Distance', value: 'about 150 million km (1 au)' },
          { label: 'Diameter', value: 'about 109 Earths' },
          { label: 'Image', value: 'NASA SDO/HMI' }
        ],
        source: { name: 'NASA — Solar Dynamics Observatory', url: 'https://sdo.gsfc.nasa.gov/' }
      };
    }
    if (key === 'earth') {
      return {
        eyebrow: 'The Earth',
        titleZh: '地球', titleEn: 'The Earth',
        lead: 'This is where you stand watching the Moon. The half facing the Sun has daylight; the half turned away has night — the same rule that shapes the Moon’s phases.',
        body: [
          'The image is NASA’s Blue Marble satellite composite, lit here from the Sun on the left: the sunward half shows, the far half falls into night. The globe turns with the chosen moment, carrying continents into daylight; the clouds belong to the composite, not to that moment’s weather.',
          'The Moon circles the Earth in about 27.3 days; because the Earth is meanwhile moving around the Sun, catching the Sun’s direction again — new moon to new moon — takes 29.53 days. That cycle is the Chinese month.'
        ],
        facts: [
          { label: 'Earth–Moon distance', value: 'about 384,400 km on average' },
          { label: 'One orbit (sidereal)', value: 'about 27.3 days' },
          { label: 'New moon to new moon', value: 'about 29.53 days', valueZh: '朔望月' },
          { label: 'Image', value: 'NASA Blue Marble' }
        ],
        source: { name: 'NASA — The Blue Marble', url: 'https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/' }
      };
    }
    return null;
  }

  function onDown() { pointerDown = true; }
  function onUp() { pointerDown = false; }
  function onOrbitKey(e) {
    if (e.key !== 'Escape' || e.defaultPrevented || !el.wrap.classList.contains('is-orbit')) return;
    e.preventDefault();
    setOrbit(false);
    el.orb.focus({ preventScroll: true });
  }

  window.CCDesk.registerFace({
    id: 'moon',
    order: 30,
    title: { zh: '月', en: 'Tonight’s Moon' },
    mount: function (r) {
      root = r; el = {}; last = {}; rendered = { day: '', night: '' }; state = null; textureAsked = false; lastCtx = null;
      fast.on = false; fast.fullPhase = -1; drag = null; discMs = null;
      build(r);
      bindScrub(el.orb); bindScrub(el.ruler);
      // Warm the orbit maps once the page has settled, so the first pullback has an Earth and a Sun.
      setTimeout(function () { if (root) { surfaceMap('earth-map.jpg'); surfaceMap('solar-map.webp'); } }, 2500);
      r.addEventListener('pointerdown', onDown, { passive: true });
      r.addEventListener('keydown', onOrbitKey);
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      window.__moonPerf = perf;
    },
    update: update,
    explain: explain,
    deactivate: function () {
      // Leaving the face mid-gesture: drop it (the shell has already put time back).
      if (follow.raf) { cancelAnimationFrame(follow.raf); follow.raf = 0; }
      clearInterval(keep); keep = 0; clearTimeout(detent); detent = 0; drag = null; discMs = null;
      if (root) setOrbit(false, true);
      cancelAnimationFrame(cameraFrame); cameraFrame = 0; cameraMix = 0;
    },
    unmount: function () {
      cancelAnimationFrame(cameraFrame); cameraFrame = 0; cameraMix = 0;
      clearTimeout(paintTimer); clearTimeout(restTimer); clearTimeout(settleTimer); clearInterval(keep);
      paintTimer = restTimer = settleTimer = keep = 0; clearTimeout(detent); detent = 0; pointerDown = false; drag = null; discMs = null;
      if (follow.raf) { cancelAnimationFrame(follow.raf); follow.raf = 0; }
      if (root) {
        root.removeEventListener('pointerdown', onDown);
        root.removeEventListener('keydown', onOrbitKey);
      }
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (root) root.textContent = '';
      root = null; el = {}; state = null; lastCtx = null;
      albedos.full = albedos.fast = null; albedoKeys.full = albedoKeys.fast = ''; frames = {};
    }
  });
})();
