// Tests for almanac.js — run: node almanac.test.mjs   (exits non-zero on failure)
// The main run pins TZ to Asia/Shanghai; a child run repeats the timezone-sensitive checks in New York.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const CHILD = process.env.CC_ALMANAC_CHILD === '1';
if (!CHILD) process.env.TZ = 'Asia/Shanghai';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const A = require('./almanac.js');

// lunar-data.js assigns window.CC_LUNAR — evaluate it against a fake window.
const fakeWindow = {};
vm.runInNewContext(readFileSync(join(here, '..', 'lunar-data.js'), 'utf8'), { window: fakeWindow });
vm.runInNewContext(readFileSync(join(here, 'lunar-ext.js'), 'utf8'), { window: fakeWindow });
const LUNAR = fakeWindow.CC_LUNAR;
const LUNAR_EXT = fakeWindow.CC_LUNAR_EXT;
A.setLunarData(LUNAR, LUNAR_EXT);

let passed = 0, failed = 0;
const notes = [];
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + String(e && e.message).split('\n').join('\n       ')); }
}
const local = (y, m, d, h = 12, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s);
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const beijingDate = (d) => new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10);

// ------------------------------------------------------------------ timezone-sensitive subset (also run in child)
function tzChecks(label) {
  test(`[${label}] pentad by local civil date: 2026-12-08 = 大雪 初候 鹖鴠不鸣`, () => {
    const p = A.pentad(local(2026, 12, 8, 9));
    assert.equal(p.term.zh, '大雪'); assert.equal(p.ordinalZh, '初候'); assert.equal(p.zh, '鹖鴠不鸣');
    assert.equal(p.dayInPentad, 2); assert.equal(iso(p.start), '2026-12-07'); assert.equal(iso(p.end), '2026-12-12');
  });
  test(`[${label}] pentad: 2026-12-22 = 冬至 初候 蚯蚓结 (any hour of the local day)`, () => {
    for (const h of [0, 12, 23]) {
      const p = A.pentad(local(2026, 12, 22, h));
      assert.equal(p.term.zh, '冬至'); assert.equal(p.ordinal, 1); assert.equal(p.zh, '蚯蚓结'); assert.equal(p.dayInPentad, 1);
    }
    assert.equal(A.pentad(local(2026, 12, 21, 23, 59)).zh, '荔挺出');
  });
  test(`[${label}] 时辰 boundaries`, () => {
    assert.equal(A.shichen(local(2026, 12, 8, 22, 59)).zh, '亥');
    assert.equal(A.shichen(local(2026, 12, 8, 23, 0)).zh, '子');
    assert.equal(A.shichen(local(2026, 12, 9, 0, 59)).zh, '子');
    assert.equal(A.shichen(local(2026, 12, 9, 1, 0)).zh, '丑');
    const s = A.shichen(local(2026, 12, 9, 0, 20));
    assert.equal(s.start.getHours(), 23); assert.equal(iso(s.start), '2026-12-08');
    assert.equal(s.end.getHours(), 1); assert.equal(iso(s.end), '2026-12-09');
  });
  test(`[${label}] 九九: 2026-12-21 before / 12-22 一九 day 1 / 12-31 二九 day 1 / day 81 / day after`, () => {
    let x = A.xiaohan(local(2026, 12, 21));
    assert.equal(x.state, 'before'); assert.equal(x.daysUntil, 1); assert.equal(x.dayIndex, null);
    assert.equal(iso(x.dongzhi), '2026-12-22');
    x = A.xiaohan(local(2026, 12, 22, 0, 0));
    assert.equal(x.state, 'during'); assert.equal(x.dayIndex, 1); assert.equal(x.nine, 1); assert.equal(x.dayInNine, 1);
    assert.equal(x.nineZh, '一九'); assert.equal(x.daysUntil, 0);
    x = A.xiaohan(local(2026, 12, 31));
    assert.equal(x.dayIndex, 10); assert.equal(x.nineZh, '二九'); assert.equal(x.dayInNine, 1);
    x = A.xiaohan(local(2027, 3, 12, 23, 30));
    assert.equal(x.state, 'during'); assert.equal(x.dayIndex, 81); assert.equal(x.nineZh, '九九'); assert.equal(x.dayInNine, 9);
    assert.equal(iso(x.dongzhi), '2026-12-22'); assert.equal(iso(x.lastDay), '2027-03-12'); assert.equal(iso(x.end), '2027-03-13');
    x = A.xiaohan(local(2027, 3, 13, 0, 0));
    assert.equal(x.state, 'after'); assert.equal(x.dayIndex, null); assert.equal(x.nineZh, null);
    assert.equal(iso(x.dongzhi), '2026-12-22'); assert.equal(iso(x.nextDongzhi), '2027-12-22');
  });
  test(`[${label}] lunarDate by local key + 干支 day`, () => {
    const l = A.lunarDate(local(2026, 12, 8, 23, 30));
    assert.deepEqual([l.month, l.day], Array.from(LUNAR['2026-12-08']));
    assert.equal(A.ganzhi(local(2000, 1, 1, 0, 0)).dayZh, '戊午');
    assert.equal(A.ganzhi(local(2000, 1, 1, 23, 59)).dayZh, '戊午');
    assert.equal(A.ganzhi(local(1949, 10, 1)).dayZh, '甲子');
  });
}

function tzChecks2(label) {
  test(`[${label}] festival by local civil day (除夕 on a 29-day 腊月, 春节, 元宵)`, () => {
    for (const h of [0, 12, 23]) {
      assert.equal(A.festival(local(2027, 2, 5, h)).zh, '除夕');
      assert.equal(A.festival(local(2027, 2, 6, h)).zh, '春节');
      assert.equal(A.festival(local(2027, 2, 20, h)).zh, '元宵');
      assert.equal(A.festival(local(2026, 12, 22, h)).zh, '冬至');
      assert.equal(A.festival(local(2026, 12, 8, h)), null);
    }
  });
  test(`[${label}] lunarDate leap month by local key`, () => {
    const l = A.lunarDate(local(2028, 6, 23, 23, 59));
    assert.deepEqual([l.month, l.day, l.leap, l.label], [5, 1, true, '闰五月初一']);
    assert.equal(A.moon(local(2028, 6, 22, 12)).isHuiDay, true);
  });
}

if (CHILD) {
  console.log('child run, TZ=' + process.env.TZ);
  tzChecks(process.env.TZ);
  tzChecks2(process.env.TZ);
  console.log(`child: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

// ------------------------------------------------------------------ contract shape
console.log('contract');
test('all contract functions exist', () => {
  for (const k of ['solarTerms', 'currentTerm', 'pentad', 'shichen', 'moon', 'lunarDate', 'ganzhi', 'sun', 'xiaohan', 'termColor', 'festival']) {
    assert.equal(typeof A[k], 'function', k);
  }
});

// ------------------------------------------------------------------ solar terms
console.log('solar terms');
// Hong Kong Observatory Gregorian-Lunar conversion tables T2024e…T2035e.txt (solar-term column), fetched
// 2026-12-08 from https://www.hko.gov.hk/en/gts/time/calendar/text/files/T<year>e.txt. MMDD, 小寒 … 冬至.
const HKO = {
  2024: '0106 0120 0204 0219 0305 0320 0404 0419 0505 0520 0605 0621 0706 0722 0807 0822 0907 0922 1008 1023 1107 1122 1206 1221',
  2025: '0105 0120 0203 0218 0305 0320 0404 0420 0505 0521 0605 0621 0707 0722 0807 0823 0907 0923 1008 1023 1107 1122 1207 1221',
  2026: '0105 0120 0204 0218 0305 0320 0405 0420 0505 0521 0605 0621 0707 0723 0807 0823 0907 0923 1008 1023 1107 1122 1207 1222',
  2027: '0105 0120 0204 0219 0306 0321 0405 0420 0506 0521 0606 0621 0707 0723 0808 0823 0908 0923 1008 1023 1107 1122 1207 1222',
  2028: '0106 0120 0204 0219 0305 0320 0404 0419 0505 0520 0605 0621 0706 0722 0807 0822 0907 0922 1008 1023 1107 1122 1206 1221',
  2029: '0105 0120 0203 0218 0305 0320 0404 0420 0505 0521 0605 0621 0707 0722 0807 0823 0907 0923 1008 1023 1107 1122 1207 1221',
  2030: '0105 0120 0204 0218 0305 0320 0405 0420 0505 0521 0605 0621 0707 0723 0807 0823 0907 0923 1008 1023 1107 1122 1207 1222',
  2031: '0105 0120 0204 0219 0306 0321 0405 0420 0506 0521 0606 0621 0707 0723 0808 0823 0908 0923 1008 1023 1107 1122 1207 1222',
  2032: '0106 0120 0204 0219 0305 0320 0404 0419 0505 0520 0605 0621 0706 0722 0807 0822 0907 0922 1008 1023 1107 1122 1206 1221',
  2033: '0105 0120 0203 0218 0305 0320 0404 0420 0505 0521 0605 0621 0707 0722 0807 0823 0907 0923 1008 1023 1107 1122 1207 1221',
  2034: '0105 0120 0204 0218 0305 0320 0405 0420 0505 0521 0605 0621 0707 0723 0807 0823 0907 0923 1008 1023 1107 1122 1207 1222',
  2035: '0105 0120 0204 0219 0306 0321 0405 0420 0505 0521 0606 0621 0707 0723 0807 0823 0908 0923 1008 1023 1107 1122 1207 1222'
};
const TERM_ORDER = '小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至'.split(' ');

test('24 terms per year, in order, longitudes 285° + 15°·index, instants ascending', () => {
  const t = A.solarTerms(2026);
  assert.equal(t.length, 24);
  t.forEach((x, i) => {
    assert.equal(x.index, i); assert.equal(x.zh, TERM_ORDER[i]); assert.equal(x.longitude, (285 + 15 * i) % 360);
    assert.ok(x.instant instanceof Date && x.pinyin && x.en);
    assert.equal(x.instant.getUTCFullYear() === 2026 || beijingDate(x.instant).startsWith('2026'), true);
    if (i) assert.ok(x.instant > t[i - 1].instant);
  });
});
test('English names: Minor/Major scheme; round-2 wording corrections', () => {
  const en = Object.fromEntries(A.data.terms.map((t) => [t.zh, t.en]));
  assert.deepEqual([en['小寒'], en['大寒'], en['小暑'], en['大暑'], en['小雪'], en['大雪']],
    ['Minor Cold', 'Major Cold', 'Minor Heat', 'Major Heat', 'Minor Snow', 'Major Snow']);
  assert.equal(A.currentTerm(local(2026, 12, 8)).term.en, 'Major Snow');
  const P = Object.fromEntries(A.data.pentads.map((p) => [p.zh, p]));
  assert.equal(P['靡草死'].pinyin, 'mǐ cǎo sǐ');
  assert.equal(P['麋角解'].en, 'Milu deer shed their antlers');
  assert.equal(P['鹖鴠不鸣'].en, 'The hédàn bird falls silent');
  assert.equal(P['荔挺出'].en, 'The lì iris sprouts');
  const S = Object.fromEntries(A.data.shichen.map((x) => [x.aliasZh, x.aliasEn]));
  assert.equal(S['晡时'], 'Supper time'); assert.equal(S['食时'], 'Breakfast time');
});
test('dates named in the task brief (UTC+8)', () => {
  const d26 = Object.fromEntries(A.solarTerms(2026).map((t) => [t.zh, t.dateBeijing]));
  const d27 = Object.fromEntries(A.solarTerms(2027).map((t) => [t.zh, t.dateBeijing]));
  assert.equal(d26['立春'], '2026-02-04'); assert.equal(d26['春分'], '2026-03-20'); assert.equal(d26['清明'], '2026-04-05');
  assert.equal(d26['夏至'], '2026-06-21'); assert.equal(d26['秋分'], '2026-09-23');
  assert.equal(d26['大雪'], '2026-12-07'); assert.equal(d26['冬至'], '2026-12-22');   // cited from HKO in dist/data.js
  assert.equal(d27['立春'], '2027-02-04'); assert.equal(d27['冬至'], '2027-12-22');
});
test('every term date 2024–2035 equals the Hong Kong Observatory table (288 terms)', () => {
  let minMargin = Infinity, tight = '';
  for (const y of Object.keys(HKO)) {
    const want = HKO[y].split(' ');
    A.solarTerms(+y).forEach((t, i) => {
      assert.equal(t.dateBeijing, `${y}-${want[i].slice(0, 2)}-${want[i].slice(2)}`, `${y} ${t.zh}`);
      const ms = (t.instant.getTime() + 8 * 3600e3) % 864e5;
      const margin = Math.min(ms, 864e5 - ms) / 60000;
      if (margin < minMargin) { minMargin = margin; tight = `${y} ${t.zh} ${t.instant.toISOString()}`; }
    });
  }
  notes.push(`solar terms: 288/288 dates match HKO; closest instant to a Beijing midnight is ${minMargin.toFixed(1)} min (${tight})`);
  assert.ok(minMargin > 2.5, 'a term instant sits inside the engine error budget of a date boundary: ' + tight);
});
test('equinox / solstice instants within 2 minutes of published UTC times', () => {
  // Published to the minute (USNO / timeanddate-style almanac values, quoted from memory, not re-fetched).
  const ref = {
    2024: ['03-20T03:06', '06-20T20:51', '09-22T12:44', '12-21T09:21'],
    2025: ['03-20T09:01', '06-21T02:42', '09-22T18:19', '12-21T15:03'],
    2026: ['03-20T14:46', '06-21T08:24', '09-23T00:05', '12-21T20:50'],
    2027: ['03-20T20:25', '06-21T14:11', '09-23T06:02', '12-22T02:42']
  };
  let worst = 0;
  for (const y of Object.keys(ref)) {
    const t = A.solarTerms(+y);
    [5, 11, 17, 23].forEach((idx, k) => {
      const want = new Date(`${y}-${ref[y][k]}:00Z`);
      const err = Math.abs(t[idx].instant - want) / 1000;
      worst = Math.max(worst, err);
      assert.ok(err < 120, `${y} ${t[idx].zh}: ${t[idx].instant.toISOString()} vs ${want.toISOString()}`);
    });
  }
  notes.push(`solar terms: worst |error| vs 16 minute-rounded equinox/solstice instants = ${worst.toFixed(0)} s`);
});
test('currentTerm: day counts, next term, progress', () => {
  const c = A.currentTerm(local(2026, 12, 8));
  assert.equal(c.term.zh, '大雪'); assert.equal(c.next.zh, '冬至');
  assert.equal(c.dayInTerm, 2); assert.equal(c.daysToNext, 14);
  assert.ok(c.progress > 0 && c.progress < 1);
  const j = A.currentTerm(local(2027, 1, 2));          // across the Gregorian new year
  assert.equal(j.term.zh, '冬至'); assert.equal(j.next.zh, '小寒'); assert.equal(j.dayInTerm, 12);
  const first = A.currentTerm(local(2026, 12, 7, 0, 0)); // term day starts at local midnight, before the instant
  assert.equal(first.term.zh, '大雪'); assert.equal(first.dayInTerm, 1); assert.equal(first.progress, 0);
});

// ------------------------------------------------------------------ pentads
console.log('七十二候');
test('72 pentads, unique, with pinyin and English, in canonical order', () => {
  const P = A.data.pentads;
  assert.equal(P.length, 72);
  assert.equal(new Set(P.map((p) => p.zh)).size, 72);
  assert.equal(new Set(P.map((p) => p.en)).size, 72);
  for (const p of P) {
    assert.ok(/^[一-鿿]{2,8}$/.test(p.zh), p.zh);
    assert.ok(p.pinyin && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(p.pinyin), p.zh + ' pinyin');
    assert.equal(p.pinyin.split(' ').length, p.zh.length, p.zh + ' one syllable per character');
    assert.ok(p.en.length > 5, p.zh);
  }
  const at = (term, n) => P[((TERM_ORDER.indexOf(term) - 2 + 24) % 24) * 3 + n].zh;
  assert.deepEqual([at('立春', 0), at('立春', 1), at('立春', 2)], ['东风解冻', '蛰虫始振', '鱼陟负冰']);
  assert.deepEqual([at('大雪', 0), at('大雪', 1), at('大雪', 2)], ['鹖鴠不鸣', '虎始交', '荔挺出']);
  assert.deepEqual([at('冬至', 0), at('冬至', 1), at('冬至', 2)], ['蚯蚓结', '麋角解', '水泉动']);
  assert.deepEqual([at('春分', 0), at('夏至', 0), at('秋分', 0)], ['玄鸟至', '鹿角解', '雷始收声']);
  assert.deepEqual([at('清明', 2), at('芒种', 0), at('白露', 0), at('寒露', 0)], ['虹始见', '螳螂生', '鸿雁来', '鸿雁来宾']);
  assert.equal(P[71].zh, '水泽腹坚'); assert.equal(P[0].termIndex, 2); assert.equal(P[71].termIndex, 1);
});
test('pentad split 1–5 / 6–10 / 11–end, contiguous over 2026–2027', () => {
  let prev = null; const seen = new Set();
  for (let d = local(2026, 1, 1); d < local(2028, 1, 1); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
    const p = A.pentad(d), c = A.currentTerm(d);
    assert.equal(p.term.zh, c.term.zh);
    assert.equal(p.ordinal, c.dayInTerm <= 5 ? 1 : c.dayInTerm <= 10 ? 2 : 3, iso(d));
    assert.ok(p.dayInPentad >= 1 && p.dayInPentad <= p.lengthDays && p.lengthDays >= 4 && p.lengthDays <= 7, iso(d) + ' len ' + p.lengthDays);
    assert.ok(p.start <= d && d < p.end);
    if (prev && prev.index !== p.index) {
      assert.equal(p.index, (prev.index + 1) % 72, iso(d)); assert.equal(p.dayInPentad, 1);
      assert.equal(prev.end.getTime(), p.start.getTime());
    }
    seen.add(p.index); prev = p;
  }
  assert.equal(seen.size, 72);
});
test('pentad spot checks', () => {
  assert.equal(A.pentad(local(2026, 2, 4)).zh, '东风解冻');
  assert.equal(A.pentad(local(2026, 12, 12)).zh, '虎始交');
  assert.equal(A.pentad(local(2026, 12, 17)).zh, '荔挺出');
  assert.equal(A.pentad(local(2026, 12, 27)).zh, '麋角解');
  assert.equal(A.pentad(local(2027, 1, 1)).zh, '水泉动');
  assert.equal(A.pentad(local(2027, 1, 5)).zh, '雁北乡');
});

// ------------------------------------------------------------------ 时辰
console.log('时辰');
test('12 时辰 with animals and aliases', () => {
  const S = A.data.shichen;
  assert.deepEqual(S.map((s) => s.zh).join(''), '子丑寅卯辰巳午未申酉戌亥');
  assert.deepEqual(S.map((s) => s.animalZh).join(''), '鼠牛虎兔龙蛇马羊猴鸡狗猪');
  assert.deepEqual(S.map((s) => s.aliasZh), ['夜半', '鸡鸣', '平旦', '日出', '食时', '隅中', '日中', '日昳', '晡时', '日入', '黄昏', '人定']);
  S.forEach((s, i) => { assert.equal(s.startHour, (23 + 2 * i) % 24); assert.ok(s.aliasEn && s.animalEn && s.pinyin); });
});
test('初/正, 刻 and labels', () => {
  const at = (h, m, s = 0) => A.shichen(local(2026, 12, 8, h, m, s));
  let s = at(23, 0); assert.deepEqual([s.half, s.ke, s.keInHalf, s.labelZh, s.labelClassicZh, s.progress], ['初', 1, 1, '子初一刻', '子初初刻', 0]);
  s = at(23, 14, 59); assert.equal(s.labelZh, '子初一刻');
  s = at(23, 15); assert.deepEqual([s.ke, s.labelZh, s.labelClassicZh], [2, '子初二刻', '子初一刻']);
  s = at(0, 20); assert.deepEqual([s.half, s.ke, s.keInHalf, s.labelZh, s.nameZh, s.aliasZh], ['正', 6, 2, '子正二刻', '子时', '夜半']);
  s = at(0, 59, 59); assert.deepEqual([s.ke, s.labelZh], [8, '子正四刻']); assert.ok(s.progress > 0.99 && s.progress < 1);
  s = at(12, 0); assert.deepEqual([s.zh, s.half, s.labelZh, s.animalEn, s.progress], ['午', '正', '午正一刻', 'Horse', 0.5]);
  s = at(11, 0); assert.deepEqual([s.zh, s.half, s.index], ['午', '初', 6]);
  for (let h = 0; h < 24; h++) for (const m of [0, 7, 15, 44, 59]) {
    s = at(h, m);
    assert.equal(s.index, Math.floor(((h + 1) % 24) / 2));
    assert.ok(s.start <= local(2026, 12, 8, h, m) && local(2026, 12, 8, h, m) < s.end);
    assert.equal(s.end - s.start, 7200000);
    assert.ok(s.ke >= 1 && s.ke <= 8 && s.keInHalf >= 1 && s.keInHalf <= 4);
  }
});

// ------------------------------------------------------------------ moon
console.log('moon');
test('lunar day 1 contains a computed new moon (Beijing date) — every month in lunar-data.js', () => {
  const keys = Object.keys(LUNAR).filter((k) => LUNAR[k][1] === 1);
  assert.ok(keys.length >= 24);
  let worstPhase = 0, minMargin = Infinity, worstKey = '', tightNm = '';
  for (const k of keys) {
    const noon = new Date(k + 'T12:00:00+08:00');
    const before = A.prevMoonPhase(noon, 0), after = A.nextMoonPhase(noon, 0);
    const nm = (noon - before) < (after - noon) ? before : after;
    assert.equal(beijingDate(nm), k, `new moon ${nm.toISOString()} should fall on ${k} (UTC+8)`);
    const ms = (nm.getTime() + 8 * 3600e3) % 864e5;
    const mg = Math.min(ms, 864e5 - ms) / 60000; if (mg < minMargin) { minMargin = mg; tightNm = nm.toISOString(); }
    const ph = A.moon(noon).phase, dev = Math.min(ph, 1 - ph);
    if (dev > worstPhase) { worstPhase = dev; worstKey = k; }
    assert.ok(dev < 0.02, `${k} phase at Beijing noon = ${ph}`);
  }
  notes.push(`moon: ${keys.length} lunar day-1 dates all contain the computed new moon; closest new moon to a Beijing midnight = ${minMargin.toFixed(1)} min (${tightNm}); worst phase at noon of day 1 = ${worstPhase.toFixed(4)} from 0 (${worstKey})`);
});
test('lunar day 15/16 is near full (phase ≈ 0.5)', () => {
  let worst15 = 0, worstBest = 0, n = 0;
  for (const k of Object.keys(LUNAR).filter((x) => LUNAR[x][1] === 15)) {
    const noon15 = new Date(k + 'T12:00:00+08:00');
    const d15 = Math.abs(A.moon(noon15).phase - 0.5);
    const d16 = Math.abs(A.moon(new Date(noon15.getTime() + 864e5)).phase - 0.5);
    worst15 = Math.max(worst15, d15); worstBest = Math.max(worstBest, Math.min(d15, d16)); n++;
    assert.ok(Math.min(d15, d16) < 0.05, `${k}: ${d15} / ${d16}`);   // the full moon can fall as late as day 17
    assert.ok(A.moon(noon15).illumination > 0.93, k);
  }
  notes.push(`moon: ${n} months — worst |phase−0.5| at noon of day 15 = ${worst15.toFixed(4)}; taking the nearer of day 15/16 = ${worstBest.toFixed(4)}`);
});
test('known lunation instants (within 15 minutes)', () => {
  // New moon 2026-02-17 12:01 UTC (annular eclipse), full moon 2026-03-03 11:38 UTC (total lunar eclipse),
  // new moon 2026-08-12 17:37 UTC (total solar eclipse) — published values quoted from memory.
  const checks = [['2026-02-16T00:00Z', 0, '2026-02-17T12:01Z'], ['2026-03-01T00:00Z', 0.5, '2026-03-03T11:38Z'], ['2026-08-10T00:00Z', 0, '2026-08-12T17:37Z']];
  let worst = 0;
  for (const [from, frac, want] of checks) {
    const got = A.nextMoonPhase(new Date(from), frac);
    const err = Math.abs(got - new Date(want)) / 60000; worst = Math.max(worst, err);
    assert.ok(err < 15, `${got.toISOString()} vs ${want}`);
  }
  notes.push(`moon: worst |error| vs 3 published new/full instants = ${worst.toFixed(1)} min`);
});
test('moon object consistency', () => {
  const names = new Set();
  for (let t = Date.UTC(2026, 10, 1); t < Date.UTC(2027, 0, 5); t += 3 * 3600e3) {
    const d = new Date(t), m = A.moon(d);
    assert.ok(m.phase >= 0 && m.phase < 1 && m.illumination >= 0 && m.illumination <= 1);
    assert.equal(m.waxing, m.phase < 0.5);
    assert.ok(m.ageDays >= 0 && m.ageDays < 29.9 && m.daysToNew > 0 && m.daysToNew < 29.9 && m.daysToFull > 0 && m.daysToFull < 29.9);
    assert.ok(Math.abs(m.ageDays + m.daysToNew - 29.53) < 0.4);
    assert.ok(Math.abs(m.ageDays / 29.53 - m.phase) < 0.06);     // elliptical orbit: phase is not linear in age
    names.add(m.nameZh);
  }
  assert.deepEqual([...names].sort(), ['新月', '蛾眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'].sort());
});
test('朔 / 望 / 晦 day flags and classicalZh (Asia/Shanghai)', () => {
  let m = A.moon(local(2026, 12, 8, 21, 0));                 // 十月三十, the evening before 朔
  assert.deepEqual([m.isShuoDay, m.isHuiDay, m.classicalZh, m.nameZh], [false, true, null, '残月']);
  assert.equal(m.illuminationPct, 1);
  for (const h of [0, 9, 23]) {
    m = A.moon(local(2026, 12, 9, h, 0));                    // 冬月初一
    assert.deepEqual([m.isShuoDay, m.isWangDay, m.isHuiDay, m.classicalZh, m.nameZh, m.nameEn], [true, false, false, '朔', '新月', 'New moon']);
    m = A.moon(local(2026, 12, 24, h, 0));                   // 望 at 09:28 UTC+8
    assert.deepEqual([m.isWangDay, m.isShuoDay, m.classicalZh, m.nameZh, m.nameEn], [true, false, '望', '满月', 'Full moon']);
  }
  assert.equal(beijingDate(A.nextMoonPhase(local(2026, 12, 20), 0.5)), '2026-12-24');
  for (const d of [local(2026, 12, 23, 0), local(2026, 12, 23, 23, 59), local(2026, 12, 25, 0, 0), local(2026, 12, 10, 0, 0)]) {
    m = A.moon(d);
    assert.equal(m.isWangDay, false); assert.equal(m.isShuoDay, false); assert.equal(m.classicalZh, null);
    assert.ok(m.nameZh !== '满月' && m.nameZh !== '新月');
  }
  // exactly one 朔 day and one 望 day per lunation, and they agree with lunar day 1 in UTC+8
  let shuo = 0, wang = 0, hui = 0;
  for (let d = local(2026, 1, 1); d < local(2031, 1, 1); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
    const x = A.moon(d), l = A.lunarDate(d);
    if (x.isShuoDay) { shuo++; assert.equal(l.day, 1, iso(d)); }
    if (l.day === 1) assert.equal(x.isShuoDay, true, iso(d));
    if (x.isWangDay) { wang++; assert.ok(l.day >= 14 && l.day <= 17, iso(d) + ' 望 on lunar day ' + l.day); }
    if (x.isHuiDay) { hui++; assert.ok(l.day === 29 || l.day === 30); assert.equal(A.lunarDate(new Date(d.getTime() + 864e5)).day, 1); }
  }
  assert.ok(shuo === 61 || shuo === 62, 'shuo ' + shuo); assert.ok(Math.abs(wang - shuo) <= 1); assert.ok(Math.abs(hui - shuo) <= 1);
});
test('illumination: never printable as 100% outside the 望 day, never 0% outside the 朔 day', () => {
  let maxOff = 0, maxFull = 0, n995 = 0;
  for (let t = local(2026, 1, 1, 0).getTime(); t < local(2028, 1, 1, 0).getTime(); t += 3600e3) {
    const m = A.moon(new Date(t));
    assert.equal(Number.isInteger(m.illuminationPct), true);
    if (!m.isWangDay) { assert.ok(m.illuminationPct <= 99, new Date(t).toISOString()); maxOff = Math.max(maxOff, m.illumination); }
    else maxFull = Math.max(maxFull, m.illumination);
    if (!m.isShuoDay) assert.ok(m.illuminationPct >= 1, new Date(t).toISOString());
    if (m.illumination >= 0.995) { n995++; assert.ok(Math.min(m.daysToFull, 29.53 - m.daysToFull) < 0.75, 'lit ≥ 99.5% more than 18 h from 望: ' + new Date(t).toISOString()); }
    assert.ok(Math.abs(m.illumination - (1 - Math.cos(m.elongation * Math.PI / 180)) / 2) < 0.004);   // latitude term is small
  }
  const eve = A.moon(local(2026, 12, 23, 21, 0));
  assert.ok(eve.illumination < 0.995 && eve.illuminationPct === 99);
  notes.push(`moon: raw illumination peaks at ${maxFull.toFixed(4)} on 望 days and ${maxOff.toFixed(4)} on other days (2026–27, hourly); illuminationPct stays ≤ 99 off the 望 day`);
});
test('phase-name thresholds (elongation 50° / 78° / 102°, mirrored)', () => {
  assert.deepEqual(A.data.moonThresholds, { crescent: 50, quarterFrom: 78, quarterTo: 102 });
  const lit = (deg) => (1 - Math.cos(deg * Math.PI / 180)) / 2;
  assert.ok(Math.abs(lit(50) - 0.18) < 0.01 && Math.abs(lit(78) - 0.40) < 0.01 && Math.abs(lit(102) - 0.60) < 0.01);
  const seen = {};
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 2 * 3600e3) {
    const m = A.moon(new Date(t)), e = m.elongation, key = m.nameZh + '|' + m.nameEn;
    seen[key] = true;
    if (m.isShuoDay) { assert.equal(m.nameZh, '新月'); continue; }
    if (m.isWangDay) { assert.equal(m.nameZh, '满月'); continue; }
    const want = e < 50 ? ['蛾眉月', 'Thin waxing crescent'] : e < 78 ? ['上弦月', 'Nearing first quarter'] : e < 102 ? ['上弦月', 'First quarter']
      : e < 180 ? ['盈凸月', 'Waxing gibbous'] : e < 258 ? ['亏凸月', 'Waning gibbous'] : e < 282 ? ['下弦月', 'Last quarter']
      : e < 310 ? ['下弦月', 'Past last quarter'] : ['残月', 'Thin waning crescent'];
    assert.deepEqual([m.nameZh, m.nameEn], want, new Date(t).toISOString() + ' e=' + e);
    if (m.nameZh === '蛾眉月' || m.nameZh === '残月') assert.ok(m.illumination < 0.19, m.nameZh + ' at ' + m.illumination);
    if (m.nameEn === 'First quarter' || m.nameEn === 'Last quarter') assert.ok(m.illumination > 0.38 && m.illumination < 0.62);
  }
  assert.equal(Object.keys(seen).length, 10);
  // the reviewer's case: 初八 at ~40% lit must not be 蛾眉月
  const chuba = A.moon(local(2026, 12, 16, 20, 0));
  assert.equal(A.lunarDate(local(2026, 12, 16)).dayZh, '初八'); assert.equal(chuba.nameZh, '上弦月');
  const fq = A.moon(A.nextMoonPhase(local(2026, 12, 10), 0.25));
  assert.deepEqual([fq.nameZh, fq.nameEn], ['上弦月', 'First quarter']); assert.ok(Math.abs(fq.illumination - 0.5) < 0.01);
  const lq = A.moon(A.nextMoonPhase(local(2026, 12, 25), 0.75));
  assert.deepEqual([lq.nameZh, lq.nameEn], ['下弦月', 'Last quarter']);
});

// ------------------------------------------------------------------ lunar date + ganzhi
console.log('农历 / 干支');
test('lunarDate labels and month length', () => {
  const l = A.lunarDate(local(2027, 2, 6));
  assert.deepEqual([l.month, l.day, l.monthZh, l.dayZh, l.label], [1, 1, '正月', '初一', '正月初一']);
  const t = A.lunarDate(local(2026, 12, 8));
  assert.deepEqual([t.month, t.day], Array.from(LUNAR['2026-12-08']));
  assert.equal(t.label, t.monthZh + t.dayZh);
  assert.ok(t.daysInMonth === 29 || t.daysInMonth === 30);
  assert.equal(A.lunarDate(local(2026, 1, 1)).daysInMonth, null);      // month started before coverage
  assert.equal(A.lunarDate(local(2025, 12, 31)), null); assert.equal(A.lunarDate(local(2036, 1, 1)), null);
  assert.equal(t.leap, false);
  const zh = (m, d) => { const k = Object.keys(LUNAR).find((x) => LUNAR[x][0] === m && LUNAR[x][1] === d); const r = A.lunarDate(new Date(k + 'T12:00:00')); return r.label; };
  assert.equal(zh(11, 10), '冬月初十'); assert.equal(zh(12, 20), '腊月二十'); assert.equal(zh(8, 15), '八月十五');
  assert.equal(zh(5, 21), '五月廿一'); assert.equal(zh(3, 11), '三月十一');
  // every month length in the table is 29 or 30 and agrees with the next day-1
  for (const k of Object.keys(LUNAR)) {
    const r = A.lunarDate(new Date(k + 'T12:00:00'));
    if (r.daysInMonth !== null) { assert.ok(r.day <= r.daysInMonth); assert.ok(r.daysInMonth === 29 || r.daysInMonth === 30); }
  }
});
test('干支 year switches at the 立春 instant; zodiac; day anchors', () => {
  const g = A.ganzhi(local(2026, 12, 8));
  assert.deepEqual([g.yearZh, g.zodiacZh, g.zodiacEn], ['丙午', '马', 'Horse']);
  const lichun27 = A.solarTerms(2027)[2].instant;
  assert.equal(A.ganzhi(new Date(lichun27.getTime() - 60000)).yearZh, '丙午');
  const after = A.ganzhi(new Date(lichun27.getTime() + 60000));
  assert.deepEqual([after.yearZh, after.zodiacZh, after.zodiacEn], ['丁未', '羊', 'Goat']);
  assert.equal(after.yearByLunarNewYear.yearZh, '丙午');                 // 春节 2027 is Feb 6
  assert.equal(A.ganzhi(local(2027, 2, 6)).yearByLunarNewYear.yearZh, '丁未');
  assert.equal(A.ganzhi(local(2026, 1, 15)).yearZh, '乙巳'); assert.equal(A.ganzhi(local(2026, 1, 15)).zodiacEn, 'Snake');
  assert.equal(A.ganzhi(local(2026, 2, 16)).yearByLunarNewYear.yearZh, '乙巳');
  assert.equal(A.ganzhi(local(2026, 2, 17)).yearByLunarNewYear.yearZh, '丙午');
  assert.equal(A.ganzhi(local(1984, 6, 1)).yearZh, '甲子'); assert.equal(A.ganzhi(local(2024, 6, 1)).yearZh, '甲辰');
  // 60-day cycle is continuous
  const a = A.ganzhi(local(2026, 12, 8)).dayZh, b = A.ganzhi(local(2027, 2, 6)).dayZh;
  assert.equal(a, b); assert.notEqual(a, A.ganzhi(local(2026, 12, 9)).dayZh);
});

// ------------------------------------------------------------------ extended lunar table
console.log('lunar-ext / festivals');
const dayIter = function* (from, to) { for (let t = Date.parse(from + 'T00:00:00Z'); t <= Date.parse(to + 'T00:00:00Z'); t += 864e5) yield new Date(t).toISOString().slice(0, 10); };
test('lunar-ext.js: contiguous 2028-01-01 … ≥2030-12-31, well-formed, continues lunar-data.js', () => {
  const keys = Object.keys(LUNAR_EXT).sort();
  assert.equal(keys[0], '2028-01-01'); assert.ok(keys[keys.length - 1] >= '2030-12-31');
  let n = 0, prev = [LUNAR['2027-12-31'][0], LUNAR['2027-12-31'][1], 0];
  for (const k of dayIter('2028-01-01', keys[keys.length - 1])) {
    const v = LUNAR_EXT[k]; n++;
    assert.ok(v && v.length === 3, k);
    assert.ok(v[0] >= 1 && v[0] <= 12 && v[1] >= 1 && v[1] <= 30 && (v[2] === 0 || v[2] === 1), k);
    if (v[1] === 1) {
      assert.ok(prev[1] === 29 || prev[1] === 30, k);
      if (v[2]) assert.equal(v[0], prev[0], k + ' leap month repeats the month number');
      else assert.equal(v[0], prev[0] % 12 + 1, k);
    } else { assert.equal(v[1], prev[1] + 1, k); assert.equal(v[0], prev[0], k); assert.equal(v[2], prev[2], k); }
    prev = v;
  }
  assert.equal(n, keys.length);
  for (const k of keys) assert.equal(LUNAR[k], undefined);
  notes.push(`lunar-ext: ${keys.length} days, ${keys[0]} … ${keys[keys.length - 1]}`);
});
test('every lunar month start 2026–ext end is the Beijing date of a computed new moon', () => {
  let months = 0, minMargin = Infinity, tight = '';
  const all = { ...LUNAR, ...LUNAR_EXT };
  for (const k of Object.keys(all)) {
    if (all[k][1] !== 1) continue;
    const noon = new Date(k + 'T12:00:00+08:00');
    const before = A.prevMoonPhase(noon, 0), after = A.nextMoonPhase(noon, 0);
    const nm = (noon - before) < (after - noon) ? before : after;
    assert.equal(beijingDate(nm), k, `new moon ${nm.toISOString()} vs month start ${k}`);
    const ms = (nm.getTime() + 8 * 3600e3) % 864e5, mg = Math.min(ms, 864e5 - ms) / 60000;
    if (mg < minMargin) { minMargin = mg; tight = nm.toISOString(); }
    months++;
  }
  // and no computed new moon is missing from the tables
  let count = 0;
  for (let d = new Date('2026-01-01T00:00:00+08:00'), end = new Date('2036-01-01T00:00:00+08:00'); ;) {
    d = A.nextMoonPhase(new Date(d.getTime() + 864e5), 0); if (d >= end) break;
    count++; assert.equal(all[beijingDate(d)][1], 1, d.toISOString());
  }
  assert.equal(count, months);
  notes.push(`lunar tables: ${months} month starts 2026–2035 all equal the Beijing date of the computed new moon; tightest = ${minMargin.toFixed(1)} min from midnight (${tight})`);
});
test('leap months: 闰五月 2028 (also 闰三月 2031, 闰冬月 2033) — and they contain no 中气', () => {
  const leapStarts = Object.keys(LUNAR_EXT).filter((k) => LUNAR_EXT[k][2] === 1 && LUNAR_EXT[k][1] === 1);
  assert.deepEqual(leapStarts.slice(0, 3), ['2028-06-23', '2031-04-22', '2033-12-22']);
  const a = A.lunarDate(local(2028, 6, 22)), b = A.lunarDate(local(2028, 6, 23)), c = A.lunarDate(local(2028, 7, 21)), d = A.lunarDate(local(2028, 7, 22));
  assert.deepEqual([a.label, a.leap, a.daysInMonth], ['五月三十', false, 30]);
  assert.deepEqual([b.label, b.leap, b.monthZh, b.daysInMonth], ['闰五月初一', true, '闰五月', 29]);
  assert.deepEqual([c.label, c.leap], ['闰五月廿九', true]);
  assert.deepEqual([d.label, d.leap], ['六月初一', false]);
  // The defining rule: a leap month holds no 中气 (odd-index term: 大寒, 雨水, 春分 …). Check with our own terms.
  for (const start of leapStarts) {
    const len = A.lunarDate(new Date(start + 'T12:00:00')).daysInMonth, y = +start.slice(0, 4);
    const from = Date.parse(start + 'T00:00:00Z'), to = from + len * 864e5;
    for (const t of [...A.solarTerms(y), ...A.solarTerms(y + 1)]) {
      const day = Date.parse(t.dateBeijing + 'T00:00:00Z');
      if (day >= from && day < to) assert.equal(t.index % 2, 0, `${start}: leap month contains 中气 ${t.zh}`);
    }
  }
});
test('lunarDate: daysInMonth known across the 2027/2028 seam and everywhere except the table edges', () => {
  assert.equal(A.lunarDate(local(2027, 12, 31)).daysInMonth, 29);     // 腊月 2027-12-28 … 2028-01-25
  assert.deepEqual([A.lunarDate(local(2028, 1, 1)).label, A.lunarDate(local(2028, 1, 1)).daysInMonth], ['腊月初五', 29]);
  let unknown = 0;
  for (const k of dayIter('2026-01-01', '2030-12-31')) {
    const r = A.lunarDate(new Date(k + 'T12:00:00'));
    assert.ok(r, k); assert.equal(typeof r.leap, 'boolean');
    if (r.daysInMonth === null) { unknown++; assert.ok(k < '2026-01-19', k); } else assert.ok(r.day <= r.daysInMonth);
  }
  assert.equal(unknown, 18);
});
test('yearByLunarNewYear in the extended years', () => {
  assert.equal(A.ganzhi(local(2028, 1, 25)).yearByLunarNewYear.yearZh, '丁未');
  assert.deepEqual([A.ganzhi(local(2028, 1, 26)).yearByLunarNewYear.yearZh, A.ganzhi(local(2028, 1, 26)).yearByLunarNewYear.zodiacEn], ['戊申', 'Monkey']);
  assert.equal(A.ganzhi(local(2030, 2, 2)).yearByLunarNewYear.yearZh, '己酉');
  assert.deepEqual([A.ganzhi(local(2030, 2, 3)).yearByLunarNewYear.yearZh, A.ganzhi(local(2030, 2, 3)).yearByLunarNewYear.zodiacZh], ['庚戌', '狗']);
  assert.equal(A.ganzhi(local(2034, 1, 10)).yearByLunarNewYear.yearZh, '癸丑');     // inside 闰冬月 of the 2033 lunar year
});
test('festivals 2026–2030', () => {
  const f = (y, m, d) => { const x = A.festival(local(y, m, d)); return x ? x.zh : null; };
  // 2027: Lunar New Year Feb 6 (HKO, also cited in dist/data.js); 腊月 of the 丙午 year has 29 days
  assert.equal(A.lunarDate(local(2027, 2, 5)).label, '腊月廿九');
  assert.deepEqual(A.festival(local(2027, 2, 5)), { id: 'chuxi', zh: '除夕', pinyin: 'chú xī', en: 'Chuxi', note: "Lunar New Year's Eve" });
  assert.equal(f(2027, 2, 4), null);                                   // 腊月廿八 is not 除夕
  assert.equal(A.festival(local(2027, 2, 6)).id, 'chunjie'); assert.equal(A.festival(local(2027, 2, 20)).id, 'yuanxiao');
  assert.equal(f(2030, 2, 2), '除夕'); assert.equal(A.lunarDate(local(2030, 2, 2)).label, '腊月三十'); assert.equal(f(2030, 2, 1), null);
  assert.equal(f(2028, 1, 25), '除夕'); assert.equal(f(2028, 1, 26), '春节');     // across the table seam
  assert.equal(f(2026, 2, 16), '除夕'); assert.equal(f(2026, 2, 17), '春节'); assert.equal(f(2026, 3, 3), '元宵');
  assert.equal(f(2026, 4, 5), '清明'); assert.equal(f(2026, 6, 19), '端午'); assert.equal(f(2026, 8, 19), '七夕');
  assert.equal(f(2026, 8, 27), '中元'); assert.equal(f(2026, 9, 25), '中秋'); assert.equal(f(2026, 10, 18), '重阳');
  assert.equal(f(2026, 12, 22), '冬至'); assert.equal(f(2027, 1, 15), '腊八');
  assert.equal(f(2028, 5, 28), '端午'); assert.equal(f(2028, 6, 27), null);       // 闰五月初五 is not 端午
  // every festival object is complete; each lunar festival occurs once per lunar year
  const count = {};
  for (const k of dayIter('2026-02-17', '2030-02-02')) {
    const x = A.festival(new Date(k + 'T12:00:00'));
    if (!x) continue;
    for (const key of ['id', 'zh', 'pinyin', 'en', 'note']) assert.ok(typeof x[key] === 'string' && x[key].length > 1, k + ' ' + key);
    count[x.zh] = (count[x.zh] || 0) + 1;
  }
  for (const zh of ['除夕', '春节', '元宵', '清明', '端午', '七夕', '中元', '中秋', '重阳', '腊八', '冬至']) assert.equal(count[zh], 4, zh + ' ' + count[zh]);
  // a lunar festival wins over a term-day festival on the same day (synthetic table: 清明 2026-04-05 as 五月初五)
  A.setLunarData({ '2026-04-05': [5, 5], '2026-04-06': [5, 6] }, null);
  assert.equal(A.festival(local(2026, 4, 5)).zh, '端午');
  A.setLunarData(null, null);
  assert.equal(A.festival(local(2027, 2, 6)), null);                    // no lunar data → no lunar festival
  assert.equal(A.festival(local(2026, 4, 5)).zh, '清明');                // term-day festivals still work
  assert.equal(A.moon(local(2026, 12, 8)).isHuiDay, false);
  A.setLunarData(LUNAR, LUNAR_EXT);
});

// ------------------------------------------------------------------ sun
console.log('sun');
const BJ = [39.9042, 116.4074];
test('Beijing solstice noon elevation, noon azimuth, rise/set', () => {
  const s = A.sun(local(2026, 6, 21, 12), ...BJ);
  const noon = A.sun(s.solarNoon, ...BJ);
  assert.ok(Math.abs(noon.elevation - (90 - BJ[0] + 23.436)) < 0.1, 'summer noon elevation ' + noon.elevation);
  assert.ok(Math.abs(noon.azimuth - 180) < 0.2);
  assert.ok(Math.abs(s.solarNoon - new Date('2026-06-21T12:16:00+08:00')) < 3 * 60000, s.solarNoon.toISOString());
  const w = A.sun(local(2026, 12, 22, 12), ...BJ), wn = A.sun(w.solarNoon, ...BJ);
  assert.ok(Math.abs(wn.elevation - (90 - BJ[0] - 23.436)) < 0.1, 'winter noon elevation ' + wn.elevation);
  // Beijing, winter solstice: sunrise ≈ 07:33, sunset ≈ 16:53 CST (published almanac values, ±3 min)
  assert.ok(Math.abs(w.sunrise - new Date('2026-12-22T07:33:00+08:00')) < 3 * 60000, w.sunrise.toISOString());
  assert.ok(Math.abs(w.sunset - new Date('2026-12-22T16:53:00+08:00')) < 3 * 60000, w.sunset.toISOString());
  // Beijing, summer solstice: sunrise ≈ 04:46, sunset ≈ 19:46 CST
  assert.ok(Math.abs(s.sunrise - new Date('2026-06-21T04:46:00+08:00')) < 3 * 60000, s.sunrise.toISOString());
  assert.ok(Math.abs(s.sunset - new Date('2026-06-21T19:46:00+08:00')) < 3 * 60000, s.sunset.toISOString());
  notes.push(`sun: Beijing noon elevation ${noon.elevation.toFixed(2)}° (summer solstice) / ${wn.elevation.toFixed(2)}° (winter solstice); 2026-12-22 rise ${w.sunrise.toTimeString().slice(0, 5)} set ${w.sunset.toTimeString().slice(0, 5)}; 2026-06-21 rise ${s.sunrise.toTimeString().slice(0, 5)} set ${s.sunset.toTimeString().slice(0, 5)}`);
});
test('elevation at computed sunrise/sunset is the horizon; phases; azimuth east→west', () => {
  for (const [y, m, d] of [[2026, 3, 20], [2026, 6, 21], [2026, 9, 23], [2026, 12, 22]]) {
    const s = A.sun(local(y, m, d, 12), ...BJ);
    const r = A.sun(s.sunrise, ...BJ), t = A.sun(s.sunset, ...BJ);
    // geometric centre is at -0.833°; the NOAA refraction model lifts that to about -0.44° apparent
    assert.ok(r.elevation > -0.6 && r.elevation < 0 && t.elevation > -0.6 && t.elevation < 0, `${r.elevation} ${t.elevation}`);
    assert.ok(r.azimuth > 55 && r.azimuth < 125 && t.azimuth > 235 && t.azimuth < 305);
    assert.equal(r.phase, 'dawn'); assert.equal(t.phase, 'dusk');
    assert.equal(A.sun(s.solarNoon, ...BJ).phase, 'day');
    assert.equal(A.sun(local(y, m, d, 0, 30), ...BJ).phase, 'night');
    assert.equal(iso(s.sunrise), iso(s.solarNoon)); assert.equal(iso(s.sunset), iso(s.solarNoon));
  }
  const eq = A.sun(local(2026, 3, 20, 12), ...BJ), e1 = A.sun(eq.sunrise, ...BJ);
  assert.ok(Math.abs(e1.azimuth - 90) < 1.5, 'equinox sunrise due east: ' + e1.azimuth);
});
test('polar day / polar night give null sunrise and sunset', () => {
  const tromso = [69.6492, 18.9553];
  const dec = A.sun(new Date('2026-12-22T11:00:00Z'), ...tromso);
  assert.equal(dec.sunrise, null); assert.equal(dec.sunset, null); assert.ok(dec.elevation < 0);
  const jun = A.sun(new Date('2026-06-21T23:00:00Z'), ...tromso);
  assert.equal(jun.sunrise, null); assert.equal(jun.sunset, null); assert.ok(jun.elevation > 0);
  assert.ok(jun.solarNoon instanceof Date);
});

// ------------------------------------------------------------------ xiaohan windows
console.log('九九');
test('before / during / after windows through a whole year', () => {
  assert.equal(A.xiaohan(local(2026, 11, 6)).state, 'after');           // day before 立冬
  const b = A.xiaohan(local(2026, 11, 7));                               // 立冬
  assert.equal(b.state, 'before'); assert.equal(b.daysUntil, 45);
  assert.equal(A.xiaohan(local(2026, 7, 1)).state, 'after'); assert.equal(iso(A.xiaohan(local(2026, 7, 1)).dongzhi), '2025-12-21');
  const jan = A.xiaohan(local(2026, 1, 1));
  assert.deepEqual([jan.state, jan.dayIndex, jan.nineZh, jan.dayInNine], ['during', 12, '二九', 3]);
  let prev = null;
  for (let d = local(2026, 12, 22); d <= local(2027, 3, 12); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) {
    const x = A.xiaohan(d);
    assert.equal(x.state, 'during'); assert.equal(x.nine, Math.ceil(x.dayIndex / 9)); assert.equal((x.nine - 1) * 9 + x.dayInNine, x.dayIndex);
    if (prev) assert.equal(x.dayIndex, prev + 1);
    prev = x.dayIndex;
  }
  assert.equal(prev, 81);
});

// ------------------------------------------------------------------ colours
console.log('节气色');
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
test('24 unique traditional colour names, contrast ≥ 3:1 on paper and on ink', () => {
  const C = A.data.termColors;
  assert.equal(C.length, 24);
  assert.equal(new Set(C.map((c) => c.zh)).size, 24); assert.equal(new Set(C.map((c) => c.hex)).size, 24);
  let minDay = Infinity, minNight = Infinity;
  C.forEach((c, i) => {
    assert.equal(c.termZh, TERM_ORDER[i]);
    assert.ok(/^#[0-9a-f]{6}$/.test(c.hex) && /^#[0-9a-f]{6}$/.test(c.hexNight), c.zh);
    assert.ok(c.pinyin && c.en);
    const d = contrast(c.hex, '#f6f2e8'), n = contrast(c.hexNight, '#0d0e0c');
    minDay = Math.min(minDay, d); minNight = Math.min(minNight, n);
    assert.ok(/^#[0-9a-f]{6}$/.test(c.hexTrue), c.zh + ' hexTrue');
    assert.ok(d >= 3, `${c.zh} ${c.hex} on paper = ${d.toFixed(2)}`);
    assert.ok(n >= 3, `${c.zh} ${c.hexNight} on ink = ${n.toFixed(2)}`);
  });
  notes.push(`colours: min contrast on paper #f6f2e8 = ${minDay.toFixed(2)}:1, on ink #0d0e0c = ${minNight.toFixed(2)}:1`);
});
test('hexTrue is the real tone: pale names are pale, and the accent keeps its hue', () => {
  const C = Object.fromEntries(A.data.termColors.map((c) => [c.zh, c]));
  for (const zh of ['月白', '天青', '藕荷', '艾绿', '梅子青']) assert.ok(lum(C[zh].hexTrue) > 0.5, zh + ' should be pale: ' + lum(C[zh].hexTrue));
  assert.ok(lum(C['缃色'].hexTrue) > 0.5 && lum(C['月白'].hexTrue) > 0.75);
  const hue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1e-9;
    return ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; };
  for (const c of A.data.termColors) {
    const dh = Math.abs(hue(c.hex) - hue(c.hexTrue)), diff = Math.min(dh, 360 - dh);
    assert.ok(diff < 30, `${c.zh}: accent hue ${hue(c.hex).toFixed(0)} vs true ${hue(c.hexTrue).toFixed(0)}`);
  }
  assert.equal(A.termColor(local(2026, 12, 8)).hexTrue, C['霁蓝'].hexTrue);
});
test('termColor follows the current term', () => {
  const c = A.termColor(local(2026, 12, 8));
  assert.equal(c.termZh, '大雪'); assert.equal(c.zh, A.data.termColors[22].zh);
  assert.equal(A.termColor(local(2026, 12, 22)).termZh, '冬至');
  assert.equal(A.termColor(local(2026, 2, 4)).termZh, '立春');
});

// ------------------------------------------------------------------ the Moon's tilt in the sky
console.log('moon in the sky');
test('a young evening crescent is a bowl in the tropics, leans right in the north and left in the south', () => {
  // 12 December 2026, about an hour after local sunset, Moon three days old and low in the west.
  const up = (lat, lon, utc) => { const k = A.moonSky(new Date(utc), lat, lon); return { k, a: ((k.brightLimb - k.tilt) % 360 + 360) % 360 }; };
  const sz = up(22.54, 114.06, Date.UTC(2026, 11, 12, 10, 45));     // Shenzhen 18:45
  const ld = up(51.5, -0.12, Date.UTC(2026, 11, 12, 16, 45));       // London 16:45
  const sy = up(-33.87, 151.21, Date.UTC(2026, 11, 12, 9, 45));     // Sydney 20:45
  for (const o of [sz, ld, sy]) assert.ok(o.k.isUp, 'moon should be up: ' + o.k.altitude);
  // angle is measured anticlockwise from straight up: 180 = lit edge straight down, 270 = right, 90 = left
  assert.ok(sz.a > 180 && sz.a < 225, 'Shenzhen ' + sz.a);
  assert.ok(ld.a > 215 && ld.a < 270, 'London ' + ld.a);
  assert.ok(sy.a > 90 && sy.a < 170, 'Sydney ' + sy.a);
  notes.push('lit edge, degrees anticlockwise from up: Shenzhen ' + sz.a.toFixed(0) + ', London ' + ld.a.toFixed(0) + ', Sydney ' + sy.a.toFixed(0));
});
test('below the horizon the tilt is the one at its highest; the bright limb stays near 270 / 90', () => {
  const k = A.moonSky(new Date(Date.UTC(2026, 11, 12, 20, 0)), 22.54, 114.06);   // Shenzhen 04:00, crescent long set
  assert.equal(k.isUp, false); assert.equal(k.tilt, 0);
  assert.equal(A.moonSky(new Date(Date.UTC(2026, 11, 12, 20, 0)), -60, 114.06).isUp ? 180 : A.moonSky(new Date(Date.UTC(2026, 11, 12, 20, 0)), -60, 114.06).tilt, 180);
  assert.ok(Math.abs(k.brightLimb - 270) < 35, String(k.brightLimb));
  const w = A.moonSky(new Date(Date.UTC(2026, 11, 30, 20, 0)), 22.54, 114.06);   // waning
  assert.ok(Math.abs(w.brightLimb - 90) < 35, String(w.brightLimb));
});

// ------------------------------------------------------------------ timezone-sensitive subset here + in another zone
console.log('local-civil-day behaviour');
tzChecks('Asia/Shanghai');
tzChecks2('Asia/Shanghai');
test('same checks pass with TZ=America/New_York and TZ=Pacific/Kiritimati (child processes)', () => {
  for (const tz of ['America/New_York', 'Pacific/Kiritimati']) {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, TZ: tz, CC_ALMANAC_CHILD: '1' }, encoding: 'utf8' });
    assert.equal(r.status, 0, tz + '\n' + r.stdout + r.stderr);
  }
});

console.log('\nmeasured');
for (const n of notes) console.log('  ' + n);
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
