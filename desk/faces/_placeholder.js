/* QA faces for the desk shell — loaded only with ?dev=1. Three plain pages that print what the shell
   hands a face (ctx) and count lifecycle calls, so the contract can be checked by eye. Not a design. */
(function () {
  'use strict';
  if (!window.CCDesk) return;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(d) { return d ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '—'; }

  function make(id, order, zh, en, withSeconds) {
    var root, timeEl, infoEl, countEl, knob, last, raf = 0;
    var n = { update: 0, activate: 0, deactivate: 0 }, active = false;

    function counts() {
      countEl.textContent = 'update ×' + n.update + ' · activate ×' + n.activate + ' · deactivate ×' + n.deactivate +
        ' · scrub frames ×' + (n.scrubFrames || 0) + ' · ' + (active ? 'ACTIVE' : 'idle');
    }
    function frame() {
      var d = window.CCDesk.now();
      timeEl.textContent = hm(d) + ':' + pad(d.getSeconds());
      raf = requestAnimationFrame(frame);
    }

    window.CCDesk.registerFace({
      id: id, order: order, title: { zh: zh, en: en },
      mount: function (r) {
        root = r;
        r.innerHTML =
          '<div style="position:absolute;inset:0;padding:max(var(--safe),9cqh,56px) var(--safe) max(var(--safe),9cqh,48px);box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-3);text-align:center">' +
            '<div style="font:400 var(--type-caption)/1 var(--font-ui);letter-spacing:var(--tracking-caps);text-transform:uppercase;color:var(--ink-2)">' + en +
              ' <span lang="zh-CN" style="font-family:var(--font-zh-ui);letter-spacing:var(--tracking-zh);color:var(--accent)">' + zh + '</span></div>' +
            '<button type="button" data-t data-explain="clock" data-affordance="none" aria-label="The clock: what is this?" style="appearance:none;border:0;background:none;padding:0;font:300 clamp(56px,20cqmin,260px)/1 var(--font-display);font-variant-numeric:tabular-nums;color:var(--ink)"></button>' +
            '<div style="font:400 var(--type-caption)/1.4 var(--font-ui);color:var(--ink-2)">' +
              '<span role="button" tabindex="0" data-explain="light">light vector</span> · <span role="button" tabindex="0" data-explain="long">a long one</span> · ' +
              '<span role="button" tabindex="0" data-explain="nothing">no content</span></div>' +
            // Scrub strip: the full width is ±12 h around the real now. Pointer capture, role=slider, arrows = 15 min.
            '<div data-scrub role="slider" tabindex="0" aria-label="Scrub time, plus or minus twelve hours" aria-valuemin="-720" aria-valuemax="720" aria-valuenow="0" ' +
              'style="position:relative;width:min(70cqw,640px);height:44px;flex:none">' +
              '<i style="position:absolute;left:0;right:0;top:50%;height:1px;background:var(--hairline)"></i>' +
              '<i data-knob style="position:absolute;left:50%;top:50%;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;background:var(--ink)"></i></div>' +
            '<pre data-i style="margin:0;font:400 var(--type-caption)/1.7 ui-monospace,Menlo,monospace;color:var(--ink-2);white-space:pre-wrap"></pre>' +
            '<div data-c style="font:400 var(--type-micro)/1.4 ui-monospace,Menlo,monospace;color:var(--ink-2)"></div>' +
            (id === 'dev-c'
              ? '<div style="display:flex;align-items:flex-end;gap:var(--space-3);flex-wrap:wrap;justify-content:center">' +
                  [18.67, 32, 64, 133.34].map(function (px) { return '<span style="font-size:' + px + 'px">' + window.CCDesk.seal('望') + '</span>'; }).join('') +
                  [10, 20, 40, 71.43].map(function (px) { return '<span style="font-size:' + px + 'px">' + window.CCDesk.seal('冬至') + '</span>'; }).join('') +
                '</div>'
              : '<span style="font-size:var(--type-body)">' + window.CCDesk.seal(zh) + '</span>') +
          '</div>';
        timeEl = r.querySelector('[data-t]'); infoEl = r.querySelector('[data-i]'); countEl = r.querySelector('[data-c]');
        var strip = r.querySelector('[data-scrub]'), H12 = 12 * 3600000, held = null;
        knob = strip.querySelector('[data-knob]');
        function at(e) {
          var b = strip.getBoundingClientRect();
          var f = Math.max(-1, Math.min(1, (e.clientX - (b.left + b.width / 2)) / (b.width / 2)));
          window.CCDesk.scrub(new Date(window.CCDesk.realNow().getTime() + f * H12));
        }
        strip.addEventListener('pointerdown', function (e) { held = e.pointerId; strip.setPointerCapture(e.pointerId); at(e); });
        strip.addEventListener('pointermove', function (e) { if (held === e.pointerId) at(e); });
        var up = function (e) { if (held !== e.pointerId) return; held = null; window.CCDesk.scrubEnd(); };
        strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
        strip.addEventListener('keydown', function (e) {
          var cur = window.CCDesk.now().getTime() - window.CCDesk.realNow().getTime();
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            cur = Math.max(-H12, Math.min(H12, cur + (e.key === 'ArrowRight' ? 1 : -1) * 15 * 60000));
            window.CCDesk.scrub(new Date(window.CCDesk.realNow().getTime() + cur));
          } else if (e.key === 'Escape' || e.key === 'Home') { e.preventDefault(); window.CCDesk.scrubEnd(); }
        });
      },
      update: function (ctx) {
        n.update++;
        if (ctx.scrubbing) n.scrubFrames = (n.scrubFrames || 0) + 1;
        var off = (ctx.now - ctx.realNow) / 60000;
        knob.style.transform = 'translateX(' + (off / 720 * (knob.parentNode.clientWidth / 2)).toFixed(1) + 'px)';
        knob.parentNode.setAttribute('aria-valuenow', Math.round(off));
        knob.parentNode.setAttribute('aria-valuetext', (off >= 0 ? '+' : '−') + Math.abs(off / 60).toFixed(1) + ' hours');
        last = ctx;
        var cs = getComputedStyle(document.documentElement);
        if (!raf) timeEl.textContent = hm(ctx.now);
        infoEl.textContent =
          'now        ' + ctx.now.toString().slice(0, 24) + (ctx.scrubbing ? '  SCRUBBING (real ' + hm(ctx.realNow) + ')' : '') + '\n' +
          'location   ' + ctx.location.lat.toFixed(2) + ', ' + ctx.location.lon.toFixed(2) + ' (' + ctx.location.source + ')\n' +
          'sun        el ' + ctx.sun.elevation.toFixed(2) + '°  az ' + ctx.sun.azimuth.toFixed(1) + '°  ' + ctx.sun.phase + '  isUp ' + ctx.sun.isUp + '\n' +
          'rise/set   ' + hm(ctx.sun.sunrise) + ' / ' + hm(ctx.sun.sunset) + '\n' +
          'appearance ' + ctx.appearance + '   reducedMotion ' + ctx.reducedMotion + '   almanac ' + (ctx.almanac ? 'yes' : 'no') + '\n' +
          'light      x ' + cs.getPropertyValue('--light-x').trim() + '  y ' + cs.getPropertyValue('--light-y').trim() +
            '  strength ' + cs.getPropertyValue('--light-strength').trim() + '\n' +
          'accent     ' + cs.getPropertyValue('--accent').trim();
        counts();
      },
      // Explain content: plain strings, numbers from ctx. 'nothing' returns null → no sheet.
      explain: function (key, ctx) {
        if (key === 'nothing') return null;
        if (key === 'clock') return {
          eyebrow: 'Placeholder · the clock', titleZh: '时刻', titleEn: 'The time on show',
          lead: 'This is ctx.now, the minute the shell is showing: ' + hm(ctx.now) + '.',
          body: ['Drag the strip under it to scrub twelve hours either way. Let go and the time springs back to the real now, which is ' + hm(ctx.realNow) + '.'],
          facts: [{ label: 'Sunrise', value: hm(ctx.sun.sunrise), valueZh: '日出' }, { label: 'Sunset', value: hm(ctx.sun.sunset), valueZh: '日落' },
                  { label: 'Sun elevation', value: ctx.sun.elevation.toFixed(1) + '°' }]
        };
        if (key === 'light') return {
          eyebrow: 'Placeholder · light', titleZh: '光', titleEn: 'The light vector',
          lead: 'A unit vector pointing away from the sun across the page, refreshed every minute.',
          facts: [{ label: 'Appearance', value: ctx.appearance }, { label: 'Sun is up', value: String(ctx.sun.isUp) }]
        };
        return {
          eyebrow: 'Seasonal food · Zhejiang', titleZh: '不时不食', titleEn: 'Eat nothing out of season',
          lead: 'A long entry, written to check that the sheet scrolls inside itself and never pushes the page.',
          body: [
            'The phrase comes from the Analects, where Confucius is said not to eat what is out of season. It is still how people talk about food: every harvest has its weeks, and a dish tastes of the month it belongs to.',
            'On this screen a season entry shows one thing at a time: what it is, where it comes from and when its window opens and closes. The ruler under the name is the calendar year; the darker stretch is the window, and the mark is today.',
            'Windows move from year to year with the weather, and from farm to farm. Treat the dates as a guide and check locally before you travel for something. <b>This is not bold</b> — markup is escaped.'
          ],
          facts: [
            { label: 'Window', value: '15 Mar – 20 Apr', valueZh: '春分前后' }, { label: 'Peak', value: '28 Mar – 8 Apr' },
            { label: 'Region', value: 'Hangzhou, Zhejiang', valueZh: '杭州' }, { label: 'Today', value: hm(ctx.now) },
            { label: 'Days to the window', value: '97' }
          ],
          source: { name: 'Example Agriculture Bureau', url: 'https://example.org/source' },
          action: { label: 'See a partner page', url: 'https://example.org/partner', disclosure: 'Placeholder link for QA. A real entry would say here if the desk earns anything from it.' }
        };
      },
      activate: function () {
        n.activate++; active = true; counts();
        if (withSeconds && !raf) raf = requestAnimationFrame(frame);
      },
      deactivate: function () {
        n.deactivate++; active = false; counts();
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      },
      unmount: function () { if (raf) cancelAnimationFrame(raf); raf = 0; root = null; }
    });
  }

  make('dev-a', 91, '甲', 'Placeholder A', false);
  make('dev-b', 92, '乙', 'Placeholder B', true);   // runs its own rAF between activate and deactivate
  make('dev-c', 93, '丙', 'Placeholder C', false);
})();
