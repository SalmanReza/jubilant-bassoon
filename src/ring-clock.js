/* v5.8.0 clock: v4 variation 3 "Tiered steps". A 12-hour clock with a rolling 12-hour prayer ring that rotates with time.
   The main ring (28 px) shows the six waqts (Fajr, Duha, Dhuhr, Asr, Maghrib, Isha) and the three hatched forbidden
   notches (times from forbidden-times.js). The prayer events inside each waqt sit on at most two thin lanes inside it
   (lane 1 12.5 px, lane 2 7 px), with 2.6 px ink tick connectors at each parent waqt boundary.
   The ring shows [now, now + 12 h): it starts at the now line and runs clockwise once round; the last 50 minutes fade.
   No NOON or MIDNIGHT text. Labels are engraved and curved: centred along their arc and across the band thickness,
   upright (the path runs counter-clockwise on the lower half), measured in the active font so they fit or fall back
   to an initial, or are left to the hover card.
   Pure: no DOM. app.js passes the segments (from the prayer engine), the palette (plate-theme.js) and a text
   measurer that uses the app font. */
import { mix, ensureContrast, contrast } from './theme-contrast.js';

export const RC = Object.freeze({ W: 1000, C: 500, VIEW: '40 40 920 920', MAIN_R: 420, MAIN_W: 28, LANES: Object.freeze([[387, 399.5], [376.5, 383.5]]), FACE_R: 376, CONNECTOR_W: 2.6, FADE_MIN: 50 });
const C = RC.C, RAD = Math.PI / 180, H12 = 12 * 3600000, GAPD = 0.35;
const FS_MAIN = 10.5, FS_NEST = 8, FS_FB = 10;
const f = v => (+v).toFixed(1);
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const tipA = L => ' data-tip="' + esc(L.join('\n')) + '"';
export const P = (deg, r) => [C + r * Math.sin(deg * RAD), C - r * Math.cos(deg * RAD)];
const norm = d => ((d % 360) + 360) % 360;
const BND = '০১২৩৪৫৬৭৮৯';
export const dg = (s, lang) => (lang === 'bn' ? String(s).replace(/[0-9]/g, d => BND[d]) : String(s));
/** Angle on the 12-hour dial of a local time (ms since epoch). */
export function deg12(ms) { const d = new Date(ms); return ((d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000) / 43200 * 360; }
function sector(r0, r1, d0, d1) { let span = d1 - d0; if (span <= 0) span += 360; const A = P(d0, r1), B = P(d0 + span, r1), Cc = P(d0 + span, r0), D = P(d0, r0), big = span > 180 ? 1 : 0; return 'M' + f(A[0]) + ',' + f(A[1]) + 'A' + r1 + ',' + r1 + ' 0 ' + big + ' 1 ' + f(B[0]) + ',' + f(B[1]) + 'L' + f(Cc[0]) + ',' + f(Cc[1]) + 'A' + r0 + ',' + r0 + ' 0 ' + big + ' 0 ' + f(D[0]) + ',' + f(D[1]) + 'Z'; }
function arcPath(rr, a0, a1, rev) { const span = a1 - a0, big = span > 180 ? 1 : 0; const A = P(rev ? a1 : a0, rr), B = P(rev ? a0 : a1, rr); return 'M' + f(A[0]) + ',' + f(A[1]) + 'A' + f(rr) + ',' + f(rr) + ' 0 ' + big + ' ' + (rev ? 0 : 1) + ' ' + f(B[0]) + ',' + f(B[1]); }
export const onBottom = mid => { const m = norm(mid); return m > 90 && m < 270; };

export const NAMES = {
  fajr: ['Fajr', 'ফজর', 'Fard waqt', 'ফরজ ওয়াক্ত'], dhuhr: ['Dhuhr', 'যোহর', 'Fard waqt', 'ফরজ ওয়াক্ত'], asr: ['Asr', 'আসর', 'Fard waqt', 'ফরজ ওয়াক্ত'],
  maghrib: ['Maghrib', 'মাগরিব', 'Fard waqt', 'ফরজ ওয়াক্ত'], isha: ['Isha', 'ইশা', 'Fard waqt', 'ফরজ ওয়াক্ত'],
  morning: ['Duha (forenoon)', 'দুহা (পূর্বাহ্ণ)', 'No Fard waqt · Ishraq / Duha', 'ফরজ ওয়াক্ত নয় · ইশরাক / দুহা'],
  fbsunrise: ['Forbidden time · sunrise', 'নিষিদ্ধ সময় · সূর্যোদয়', 'Prayer not allowed', 'নামাজ নিষিদ্ধ'],
  fbzawal: ['Forbidden time · zawal', 'নিষিদ্ধ সময় · জাওয়াল', 'Prayer not allowed', 'নামাজ নিষিদ্ধ'],
  fbsunset: ['Forbidden time · before sunset', 'নিষিদ্ধ সময় · সূর্যাস্তের আগে', 'Prayer not allowed', 'নামাজ নিষিদ্ধ'],
  duha: ['Duha', 'দুহা'], awwabin: ['Awwabin', 'আওয়াবিন'], qiyam: ['Qiyam al-Layl', 'কিয়ামুল লাইল'], witr: ['Witr', 'বিতর'],
  tahajjud: ['Tahajjud (last third of the night)', 'তাহাজ্জুদ (রাতের শেষ তৃতীয়াংশ)'], tarawih: ['Tarawih', 'তারাবিহ'], eid_prayer: ['Eid prayer', 'ঈদের নামাজ'] };
const LB = { en: { start: 'Starts', end: 'Ends', inside: 'Inside this span:', now: 'Now', left: 'left', until: 'Starts in', h: 'h', m: 'min', at: 'At', act: 'open then' },
  bn: { start: 'শুরু', end: 'শেষ', inside: 'এই সময়ের ভেতরে:', now: 'এখন', left: 'বাকি', until: 'শুরু হতে বাকি', h: 'ঘণ্টা', m: 'মিনিট', at: 'সময়', act: 'তখন চালু' } };
/** Engraved labels: main ring (waqt and its initial), lanes (prayer events and a short form). */
export const LBL = {
  fajr: { en: 'Fajr', bn: 'ফজর', ab: ['F', 'ফ'] }, dhuhr: { en: 'Dhuhr', bn: 'যোহর', ab: ['D', 'যো'] }, asr: { en: 'Asr', bn: 'আসর', ab: ['A', 'আ'] },
  maghrib: { en: 'Maghrib', bn: 'মাগরিব', ab: ['M', 'মা'] }, isha: { en: 'Isha', bn: 'ইশা', ab: ['I', 'ই'] }, morning: { en: 'Duha', bn: 'দুহা', ab: ['Du', 'দু'] },
  duha: { en: 'Duha', bn: 'দুহা', ab: ['Du', 'দু'] },
  wq: { en: 'Witr · Qiyam', bn: 'বিতর · কিয়াম', ab: ['W · Q', 'বি · কি'] }, awwabin: { en: 'Awwabin', bn: 'আওয়াবিন', ab: ['A', 'আ'] },
  tahajjud: { en: 'Tahajjud', bn: 'তাহাজ্জুদ', ab: ['T', 'তা'] }, tarawih: { en: 'Tarawih', bn: 'তারাবিহ', ab: ['Ta', 'তা'] }, eid_prayer: { en: 'Eid', bn: 'ঈদ', ab: ['E', 'ঈ'] } };

/** Local 12-hour time as the app writes it: EN "6:13 PM"; BN day-period word first. */
export function bnDayPeriod(h) { h = ((Math.floor(h) % 24) + 24) % 24; return h >= 4 && h < 6 ? 'ভোর' : h >= 6 && h < 12 ? 'সকাল' : h >= 12 && h < 15 ? 'দুপুর' : h >= 15 && h < 18 ? 'বিকাল' : h >= 18 && h < 20 ? 'সন্ধ্যা' : 'রাত'; }
export function hm(ms, lang = 'en', clock = '12h') { const d = new Date(ms), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
  if (clock === '24h') return dg(String(h).padStart(2, '0') + ':' + m, lang);
  const h12 = h % 12 || 12; return lang === 'bn' ? bnDayPeriod(h) + ' ' + dg(h12 + ':' + m, 'bn') : h12 + ':' + m + (h < 12 ? ' AM' : ' PM'); }
function dur(ms, lang) { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), L = LB[lang]; return (h ? dg(h, lang) + ' ' + L.h + ' ' : '') + dg(m % 60, lang) + ' ' + L.m; }

/** The rolling window: pieces of segments inside [ms, ms + 12 h). */
export function windowPieces(ms, segments) { const end = ms + H12, out = []; for (const s of segments) { const a = Math.max(s.start, ms), b = Math.min(s.end, end); if (b - a > 1000) out.push({ ...s, a, b }); } return out.sort((x, y) => x.a - y.a); }
export function tipFor(s, ms, lang, clock) { const L = LB[lang], i = lang === 'bn' ? 1 : 0, n = NAMES[s.k] || [s.k, s.k];
  const out = [n[i] + (n[2 + i] ? ' · ' + n[2 + i] : ''), L.start + ' ' + hm(s.start, lang, clock) + ' · ' + L.end + ' ' + hm(s.end, lang, clock) + ' · ' + dur(s.end - s.start, lang)];
  if (s.inside && s.inside.length) { out.push(L.inside); for (const p of s.inside) { const on = ms >= p.start && ms < p.end; out.push((on ? '▸ ' : '  ') + (NAMES[p.k] || [p.k, p.k])[i] + ' · ' + hm(p.start, lang, clock) + ' – ' + hm(p.end, lang, clock)); } }
  if (ms >= s.start && ms < s.end) out.push(L.now + ' · ' + dur(s.end - ms, lang) + ' ' + L.left); else if (ms < s.start) out.push(L.until + ' ' + dur(s.start - ms, lang));
  return out; }

/** Engraved tone: the band colour moved toward black or white, whichever reaches >= 4.6:1 with the smaller move. */
export function engraveTone(band) { let best = null; for (const tgt of ['#000000', '#ffffff']) for (let t = 0; t <= 1.0001; t += 0.02) { const c = mix(band, tgt, t); if (contrast(c, band) >= 4.6) { if (!best || t < best.t) best = { c, t }; break; } } return best ? best.c : '#000000'; }
/** Lane tone: the parent band moved toward white (dark themes) or black (light) until it differs by >= 1.35:1, >= 3:1 on the background. */
export function subTone(band, T) { const tgt = T.dark ? '#ffffff' : '#000000'; let c = band;
  for (let t = 0.04; t <= 0.9; t += 0.02) { c = mix(band, tgt, t); if (contrast(c, band) >= 1.35) break; }
  for (let i = 0; i < 30 && contrast(c, T.bg) < 3.05; i++) c = mix(c, band, 0.25);
  return c; }
export function ringColours(T) { const blue = T.pr.fard; const tone = { morning: 0.12, fajr: 0.3, dhuhr: 0.65, asr: 0.48, maghrib: 0.82, isha: 1 };
  let light = mix(blue, '#ffffff', 0.62); for (let i = 0; i < 30 && contrast(light, T.bg) < 3.05; i++) light = mix(light, blue, 0.08);
  const hatchBg = T.dark ? mix(T.bg, T.ink, 0.1) : mix(T.bg, T.ink, 0.07);
  return { fard: k => mix(light, blue, tone[k] ?? 0.5), hatchBg, hatchLn: ensureContrast(T.mute, [hatchBg], 3) }; }

/**
 * The rolling prayer ring.
 * @param {number} ms now
 * @param {object} T palette (plate-theme.js palette())
 * @param {string} lang 'en' | 'bn'
 * @param {Array} segments [{k, start, end, fb?, inside?:[{k,start,end}]}] covering at least [ms, ms + 12 h)
 * @param {object} measure { width(text, fs, weight) -> user units, ink(text, fs, weight) -> {asc, desc} user units }
 */
export function rollingRing(ms, T, lang, segments, measure, o = {}) {
  const u = o.uid || 'rc', clock = o.clock || '12h';
  /* in the app the dial is drawn at 280-540 px, not the mockup's 1000 px: labels may be enlarged up to what the band holds */
  const LS = Math.max(1, Math.min(1.6, o.labelScale || 1)), fsMain = FS_MAIN * LS, fsNest = FS_NEST * Math.min(LS, 1.35), fsFb = FS_FB * LS, fsLane2 = 6.2 * Math.min(LS, 1.1);
  const K = ringColours(T), r = RC.MAIN_R, w = RC.MAIN_W, end = ms + H12, li = lang === 'bn' ? 1 : 0;
  const pieces = windowPieces(ms, segments);
  const fadeFrom = end - RC.FADE_MIN * 60000;
  const fadeOp = t => (t < fadeFrom ? 1 : Math.max(0.08, 1 - (t - fadeFrom) / (end - fadeFrom)));
  const textW = (s, fs, wt) => measure.width(s, fs, wt) + 0.04 * fs * [...s].length;
  const arcPx = (deg, rr) => deg * RAD * rr;
  let s = '', over = '', labels = '', nlab = 0;
  s += '<defs><pattern id="' + u + 'h" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="' + K.hatchBg + '"/><rect width="2" height="6" fill="' + K.hatchLn + '"/></pattern></defs>';
  const info = [], lab = [], subs = [];
  /* label on an arc, centred along it and across the band: the baseline sits so the ink box of this string in this
     font is centred on the band's centre line; on the lower half the path is reversed so the text stays upright */
  const labelText = (rr, a0, a1, str, fs, fill, weight, cls) => { const mid = (a0 + a1) / 2, rev = onBottom(mid); const ink = measure.ink(str, fs, weight); const shift = (ink.asc - ink.desc) / 2;
    const rb = rev ? rr + shift : rr - shift; const id = u + 'L' + (nlab++);
    return '<path id="' + id + '" d="' + arcPath(rb, a0, a1, rev) + '" fill="none"/><text class="' + cls + '" pointer-events="none" font-size="' + fs + '" font-weight="' + weight + '" letter-spacing="0.04em" fill="' + fill + '" text-anchor="middle" dominant-baseline="alphabetic"><textPath href="#' + id + '" startOffset="50%">' + esc(str) + '</textPath></text>'; };
  for (const p of pieces) { const d0 = deg12(p.a), span = (p.b - p.a) / H12 * 360, d1 = d0 + span; const g = Math.min(GAPD, span / 4);
    const cur = p.a <= ms && ms < p.b;
    const fill = p.fb ? 'url(#' + u + 'h)' : K.fard(p.k);
    const parts = []; if (p.b <= fadeFrom) parts.push([p.a, p.b, 1]); else { const step = 2 * 60000; let t = p.a; while (t < p.b) { const t2 = Math.min(p.b, t + step); parts.push([t, t2, fadeOp((t + t2) / 2)]); t = t2; } }
    let body = '';
    for (const [a, b, op] of parts) { const x0 = d0 + (a - p.a) / H12 * 360, x1 = d0 + (b - p.a) / H12 * 360; const ga = a === p.a ? g : 0, gb = b === p.b ? g : 0;
      body += '<path d="' + sector(r - w / 2, r + w / 2, x0 + ga, x1 - gb) + '" fill="' + fill + '"' + (op < 0.999 ? ' fill-opacity="' + op.toFixed(3) + '"' : '') + '/>'; }
    s += '<g class="seg rc-seg" data-k="' + p.k + '" data-start="' + p.start + '" data-end="' + p.end + '"' + tipA(tipFor(p, ms, lang, clock)) + '>' + body + '</g>';
    if (cur) over += '<path pointer-events="none" d="' + sector(r - w / 2, r + w / 2, d0 + g, d1 - g) + '" fill="none" stroke="' + T.ink + '" stroke-opacity=".85" stroke-width="1.4"/>';
    const band = p.fb ? K.hatchBg : K.fard(p.k);
    const ink = engraveTone(band);
    const degOf = t => d0 + (t - p.a) / H12 * 360;
    const visEnd = Math.min(p.b, fadeFrom);
    const put = (kind, a0, a1, rr, s0, fs, weight, fallback, fillC, key) => { if (a1 <= a0) return null; const avail = arcPx((a1 - a0) / H12 * 360, rr) - 2;
      let str = s0; if (avail < textW(s0, fs, weight) + 8) { if (fallback && avail >= textW(fallback, fs, weight) + 6) str = fallback; else { lab.push({ k: key || p.k, kind, text: s0, shown: false }); return null; } }
      labels += labelText(rr, degOf(a0), degOf(a1), str, fs, fillC, weight, kind === 'fb' ? 'lbl fblbl' : kind === 'sub' ? 'lbl sublbl' : 'lbl');
      lab.push({ k: key || p.k, kind, text: str, shown: true, a0: degOf(a0), a1: degOf(a1), rr }); return str; };
    if (p.fb) { const before = labels.length; const got = put('fb', p.a, visEnd, r, '⊘', fsFb, 700, null, T.ink);
      if (got) { const dm = degOf((p.a + visEnd) / 2), [mx, my] = P(dm, r); labels = labels.slice(0, before) + '<circle class="fbpad" pointer-events="none" cx="' + f(mx) + '" cy="' + f(my) + '" r="7.2" fill="' + K.hatchBg + '"/>' + labels.slice(before); } }
    else { const L = LBL[p.k] || { en: p.k, bn: p.k, ab: [null, null] }; put('main', p.a, visEnd, r, L[lang], fsMain, 650, L.ab[li], ink); }
    if (!p.fb) for (const q of p.inside || []) { const a = Math.max(q.start, p.a), b = Math.min(q.end, p.b); if (b - a < 60000) continue;
      const key = q.k === 'witr' || q.k === 'qiyam' ? 'wq' : q.k; if (subs.some(x => x.key === key && x.a === a && x.pk === p.k && x.pstart === p.start)) continue;
      subs.push({ key, k: q.k, a, b, p, pk: p.k, pstart: p.start, band, degOf }); }
    info.push({ k: p.k, a: p.a, b: p.b, d0, d1 }); }
  /* lanes: greedy packing in time order, at most two; an event that would need a third lane stays in the hover card */
  subs.sort((x, y) => x.a - y.a || x.b - y.b);
  const laneEnd = [];
  for (const e of subs) { let l = laneEnd.findIndex(t => t <= e.a); if (l < 0 && laneEnd.length < RC.LANES.length) { l = laneEnd.length; laneEnd.push(0); } e.lane = l; if (l >= 0) laneEnd[l] = e.b; }
  const drawn = subs.filter(e => e.lane >= 0);
  for (const e of drawn) { const [ri, ro] = RC.LANES[e.lane], rl = (ri + ro) / 2;
    const d0s = e.degOf(e.a), d1s = e.degOf(e.b), span = d1s - d0s; const g = Math.min(GAPD, span / 4);
    const sc = subTone(e.band, T);
    const parts = []; if (e.b <= fadeFrom) parts.push([e.a, e.b, 1]); else { const step = 2 * 60000; let t = e.a; while (t < e.b) { const t2 = Math.min(e.b, t + step); parts.push([t, t2, fadeOp((t + t2) / 2)]); t = t2; } }
    let body = ''; const active = ms >= e.a && ms < e.b;
    for (const [a, b, op] of parts) { const x0 = e.degOf(a), x1 = e.degOf(b); const ga = a === e.a ? g : 0, gb = b === e.b ? g : 0;
      body += '<path d="' + sector(ri, ro, x0 + ga, x1 - gb) + '" fill="' + sc + '"' + (op < 0.999 ? ' fill-opacity="' + op.toFixed(3) + '"' : '') + '/>'; }
    if (active) body += '<path pointer-events="none" d="' + sector(ri, ro, d0s + g, d1s - g) + '" fill="none" stroke="' + T.ink + '" stroke-opacity=".7" stroke-width="1"/>';
    const tipKey = e.key === 'wq' ? 'qiyam' : e.k;
    const ev = (e.p.inside || []).find(q => q.k === tipKey || (e.key === 'wq' && (q.k === 'qiyam' || q.k === 'witr'))) || { k: tipKey, start: e.a, end: e.b };
    const tl = tipFor({ k: tipKey, start: ev.start, end: ev.end }, ms, lang, clock); if (e.key === 'wq') tl[0] = (lang === 'bn' ? 'বিতর ও কিয়ামুল লাইল' : 'Witr and Qiyam al-Layl');
    s += '<g class="seg sub rc-sub" data-k="' + e.key + '" data-parent="' + e.pk + '" data-lane="' + (e.lane + 1) + '"' + tipA(tl) + '>' + body + '</g>';
    const ve = Math.min(e.b, fadeFrom);
    const avail = arcPx((ve - e.a) / H12 * 360, rl) - 2, L = LBL[e.key] || { en: e.key, bn: e.key, ab: [null, null] }; let str = L[lang];
    const fs = e.lane === 0 ? fsNest : fsLane2;
    if (avail < textW(str, fs, 600) + 8) { const ab = L.ab[li]; str = ab && avail >= textW(ab, fs, 600) + 6 ? ab : null; }
    if (ve > e.a && str) { labels += labelText(rl, d0s, e.degOf(ve), str, fs, engraveTone(sc), 600, 'lbl sublbl'); lab.push({ k: e.key, kind: 'sub', lane: e.lane + 1, text: str, shown: true, a0: d0s, a1: e.degOf(ve), rr: rl }); }
    else lab.push({ k: e.key, kind: 'sub', lane: e.lane + 1, text: L[lang], shown: false }); }
  /* tick connectors from the main ring inward to the lanes, at each parent waqt boundary that has lane events */
  const done = new Set();
  for (const e of drawn) for (const t of [e.p.start, e.p.end]) { if (t <= ms || t >= fadeFrom || done.has(e.pk + t)) continue; done.add(e.pk + t);
    const d = deg12(t), [x1, y1] = P(d, r - w / 2 + 1), [x2, y2] = P(d, RC.LANES[Math.max(0, laneEnd.length - 1)][0] - 1);
    over += '<line class="conn" pointer-events="none" x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + T.ink + '" stroke-width="' + RC.CONNECTOR_W + '" stroke-opacity=".95"/>'; }
  s += over + labels;
  /* now line: the window starts here (clockwise) and ends here after the fade */
  const innerR = laneEnd.length ? RC.LANES[laneEnd.length - 1][0] : r - w / 2;
  const dn = deg12(ms), A = P(dn, innerR - 8), B = P(dn, r + w / 2 + 9);
  s += '<line class="now" pointer-events="none" x1="' + f(A[0]) + '" y1="' + f(A[1]) + '" x2="' + f(B[0]) + '" y2="' + f(B[1]) + '" stroke="' + T.ink + '" stroke-width="2"/>';
  const tri = P(dn, r + w / 2 + 9), t1 = P(dn - 1.6, r + w / 2 + 17), t2 = P(dn + 1.6, r + w / 2 + 17);
  s += '<path class="now-tip" pointer-events="none" d="M' + f(tri[0]) + ',' + f(tri[1]) + 'L' + f(t1[0]) + ',' + f(t1[1]) + 'L' + f(t2[0]) + ',' + f(t2[1]) + 'Z" fill="' + T.ink + '"/>';
  return { svg: s, pieces: info, labels: lab, lanes: laneEnd.length, subs: drawn.map(e => ({ k: e.key, parent: e.pk, lane: e.lane + 1, a: e.a, b: e.b })) };
}

/** Dial: plain face, hairline minute ticks, numerals every hour (12, 3, 6, 9 larger). No NOON / MIDNIGHT. */
export function faceMarkup(T, lang) {
  let s = '<circle cx="' + C + '" cy="' + C + '" r="' + RC.FACE_R + '" fill="' + T.clockFace + '" stroke="' + T.rim + '" stroke-width="1"/>';
  for (let m = 0; m < 60; m++) { const d = m * 6, L = m % 5 === 0 ? 9 : 4.5; const a = P(d, RC.FACE_R), b = P(d, RC.FACE_R - L); s += '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" stroke="' + (m % 5 === 0 ? T.tick : T.tickMinor) + '" stroke-width="' + (m % 5 === 0 ? 0.9 : 0.6) + '"/>'; }
  for (let h = 0; h < 12; h++) { const n = h === 0 ? 12 : h, big = h % 3 === 0; const [x, y] = P(h * 30, big ? 344 : 346);
    s += '<text class="rc-num' + (big ? ' big' : '') + '" x="' + f(x) + '" y="' + f(y) + '" font-size="' + (big ? 19 : 14) + '" font-weight="' + (big ? 600 : 400) + '" fill="' + (big ? T.ink : T.mute) + '" text-anchor="middle" dominant-baseline="central" style="font-variant-numeric:tabular-nums">' + dg(n, lang) + '</text>'; }
  return s;
}
/** The hour pointer (12-hour angle) as a hairline from the centre area to the dial edge. */
export function handMarkup(ms, T) { const hd = deg12(ms), a = P(hd, 300), b = P(hd, 372); return '<line class="rc-hand" x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" stroke="' + T.accentMark + '" stroke-width="1.8"/>'; }

/**
 * Centre time block, laid out so it is exactly centred on the ring centre and never moves as digits tick:
 * every digit takes the same slot width (the widest digit of the font, so Bangla digits are fixed-width even when
 * the font is not tabular), each glyph is placed at the centre of its slot, and the block (time, then the side
 * column with AM/PM and seconds) is centred as a whole. Vertically the digits' ink box is centred on the ring centre.
 * @param {object} p {hm:string time, side:[top,bottom], above:string|null, dateLines:string[], measure}
 * @returns {Array} glyph records {cls, text, x, y, fs, weight, anchor}
 */
export function centreLayout(p) {
  const M = p.measure, out = [];
  const FS = p.fs || 82, SFS = p.sfs || 25, gap = FS * 0.13;
  const digitW = fs => Math.max(...'0123456789'.split('').map(d => M.width(d, fs, 300)), ...(p.lang === 'bn' ? '০১২৩৪৫৬৭৮৯'.split('').map(d => M.width(d, fs, 300)) : []));
  const isDigit = ch => /[0-9০-৯]/.test(ch);
  const slots = (str, fs, weight) => { const dw = digitW(fs); return [...str].map(ch => ({ ch, w: isDigit(ch) ? dw : M.width(ch, fs, weight) })); };
  const tSlots = slots(p.hm, FS, 300), tW = tSlots.reduce((a, s) => a + s.w, 0);
  const sideTexts = (p.side || []).filter(Boolean);
  const sideW = sideTexts.length ? Math.max(...sideTexts.map(t => slots(t, SFS, 500).reduce((a, s) => a + s.w, 0)), ...(p.sideAlt || []).map(t => slots(t, SFS, 500).reduce((a, s) => a + s.w, 0))) : 0;
  const total = tW + (sideW ? gap + sideW : 0);
  let x = C - total / 2;
  const digitInk = M.ink(p.lang === 'bn' ? '০১২৩৪৫৬৭৮৯' : '0123456789', FS, 300);
  const baseY = C + (digitInk.asc - digitInk.desc) / 2; // ink box of the digits centred on C
  for (const s of tSlots) { out.push({ cls: 'rc-time', text: s.ch, x: x + s.w / 2, y: baseY, fs: FS, weight: 300 }); x += s.w; }
  const timeBox = { x0: C - total / 2, x1: C - total / 2 + tW, y0: baseY - digitInk.asc, y1: baseY + digitInk.desc };
  if (sideW) { const sx = x + gap; const inkS = M.ink('0123456789AMP', SFS, 500);
    const rows = sideTexts.length === 2 ? [C - FS * 0.17, C + FS * 0.21] : [C];
    sideTexts.forEach((t, i) => { let xx = sx; for (const s of slots(t, SFS, 500)) { out.push({ cls: i === sideTexts.length - 1 && /[0-9০-৯]/.test(t) ? 'rc-sec' : 'rc-ampm', text: s.ch, x: xx + s.w / 2, y: rows[i] + (inkS.asc - inkS.desc) / 2, fs: SFS, weight: 500 }); xx += s.w; } }); }
  if (p.above) out.push({ cls: 'rc-period', text: p.above, x: C, y: C - FS * 0.68 - 10, fs: Math.round(FS * 0.33), weight: 500, whole: true });
  (p.dateLines || []).forEach((t, i) => out.push({ cls: i ? 'rc-hijri' : 'rc-greg', text: t, x: C, y: C + FS * 0.74 + 18 + i * Math.round(FS * 0.37), fs: i ? Math.round(FS * 0.23) : Math.round(FS * 0.26), weight: 500, whole: true }));
  return { glyphs: out, box: { x0: C - total / 2, x1: C + total / 2, width: total }, timeBox };
}
