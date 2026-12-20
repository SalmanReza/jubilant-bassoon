/* v5.8.0 Sky Plate (final4 variation B, "Planetarium"), ported from the mockup. Pole at centre, stereographic to
   Dec −66.2° at the rim (the most southern sky that rises at Dhaka), sky turns with local sidereal time; 24 h clock ring
   with NOON on top. Astronomy only: no prayer data. On-plate text = hour numerals, NOON/MIDNIGHT, N/E/S/W. Everything
   else is in hover cards (data-tip), English or Bangla. Naked-eye objects only; stars to V 6.0 (Yale BSC5).
   Real-time fading from sky-brightness.js (Sun twilight, Moon phase and altitude, horizon extinction). */
import { RAD, norm, galToEq, toDate, localMidnight } from './sky-engine.js';
import { mix } from './plate-theme.js';
import * as TP from './sky-tips.js';
export const W = 1000, H = 1040, CX = 500, CY = 532, RP = 400, RIM = -66.2;
export const STAR_LIMIT = 6.0;
const K = Math.tan((90 - RIM) / 2 * RAD);
const f = v => (+v).toFixed(1);
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const tipA = L => ' data-tip="' + esc(L.join('\n')) + '"';
export function proj(Hd, dec, flip = false) { const r = RP * Math.tan((90 - dec) / 2 * RAD) / K; return [CX + (flip ? -1 : 1) * r * Math.sin(Hd * RAD), CY - r * Math.cos(Hd * RAD), r]; }
export function hdOf(alt, az, lat) { const a = alt * RAD, z = az * RAD, p = lat * RAD; const sd = Math.sin(p) * Math.sin(a) + Math.cos(p) * Math.cos(a) * Math.cos(z); const Hh = Math.atan2(-Math.sin(z) * Math.cos(a), Math.cos(p) * Math.sin(a) - Math.sin(p) * Math.cos(a) * Math.cos(z)); return [Hh / RAD, Math.asin(sd) / RAD]; }
const ringXY = (deg, r) => [CX + r * Math.sin(deg * RAD), CY - r * Math.cos(deg * RAD)];
const clockDeg = (h, flip = false) => (flip ? -1 : 1) * (h - 12) * 15;
function pathPts(pts, close) { let d = '', pen = false; for (const p of pts) { if (!p) { pen = false; continue; } d += (pen ? 'L' : 'M') + f(p[0]) + ',' + f(p[1]); pen = true; } return d + (close ? 'Z' : ''); }
const altCircle = (alt, lat, flip = false) => { const out = []; for (let az = 0; az <= 360; az += 2) { const [h, d] = hdOf(alt, az, lat); out.push(d < -88 ? null : proj(h, d, flip)); } return out; };
function txt(x, y, s, fs, w, fill, o = {}) { return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + fs + '" font-weight="' + w + '" fill="' + fill + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : ' text-anchor="middle"') + ' dominant-baseline="middle"' + (o.ls ? ' letter-spacing="' + o.ls + '"' : '') + (o.op ? ' opacity="' + o.op + '"' : '') + (o.rot != null ? ' transform="rotate(' + f(o.rot) + ' ' + f(x) + ' ' + f(y) + ')"' : '') + (o.style ? ' font-style="' + o.style + '"' : '') + (o.tip ? tipA(o.tip) : '') + '>' + esc(s) + '</text>'; }
const BND = '০১২৩৪৫৬৭৮৯', bnum = (s, lang) => lang === 'bn' ? String(s).replace(/[0-9]/g, d => BND[d]) : String(s);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Milky Way profile (our own): brightest and widest toward the galactic centre, a bump in Cygnus, thin toward the anticentre */
export function mwProfile(l) { const dl = Math.min(norm(l), 360 - norm(l)); const B = 0.28 + 0.72 * Math.exp(-((dl / 70) ** 2)) + 0.25 * Math.exp(-(((norm(l) - 75) / 22) ** 2)); const w = 4.5 + 9.5 * Math.exp(-((dl / 55) ** 2)) + 2 * Math.exp(-(((norm(l) - 75) / 25) ** 2)); return { B: Math.min(1, B), w }; }
export const STYLES = {
  A: { key: 'A', name: 'Hairline', bn: 'সূক্ষ্মরেখা', ring: 'hair', night: 'flat', mw: 'faint', star: { tint: 0, k: 0.85, glow: false, spikes: false }, conOp: .32, glow: .22, fade: false, paths: false },
  B: { key: 'B', name: 'Planetarium', bn: 'প্ল্যানেটেরিয়াম', ring: 'band', night: 'deep', mw: 'glow', star: { tint: .9, k: 1.08, glow: true, spikes: false }, conOp: .5, glow: .42, fade: false, paths: true },
  C: { key: 'C', name: 'Engraved Instrument', bn: 'খোদাই যন্ত্র', ring: 'engraved', night: 'steps', mw: 'stipple', star: { tint: .35, k: .95, glow: false, spikes: true }, conOp: .42, glow: .3, fade: false, paths: true, grid: true },
  D: { key: 'D', name: 'Soft Glass', bn: 'নরম কাচ', ring: 'dots', night: 'frost', mw: 'soft', star: { tint: .55, k: 1, glow: false, spikes: false }, conOp: .3, glow: .38, fade: true, paths: false }
};
/** build one plate. D = { N names, lines constellation-lines } ; o = { uid, lang, example: {kind, id}, title } */
export function plateSVG(S, T, st, D, o = {}) {
  const u = o.uid || 'p', lat = S.lat, lang = o.lang || 'en', ts = o.textScale || 1, flip = !!o.flipped; const N = D.N; const out = { starsXY: [] };
  const prj = (h, d) => proj(h, d, flip);
  const zen = prj(0, lat), nadir = prj(180, -lat), sun = S.now.sun;
  const sky = altCircle(0, lat, flip), skyD = pathPts(sky, true);
  let s = o.inner ? '' : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">';
  const sunXY = (() => { const [h, d] = hdOf(sun.alt, sun.az, lat); return prj(h, d); })();
  const glowA = st.glow * Math.max(0, Math.min(1, (sun.alt + 18) / 24));
  s += '<defs><clipPath id="' + u + 'pl"><circle cx="' + CX + '" cy="' + CY + '" r="' + RP + '"/></clipPath><clipPath id="' + u + 'sk"><path d="' + skyD + '"/></clipPath>' +
    '<radialGradient id="' + u + 'sg" gradientUnits="userSpaceOnUse" cx="' + f(zen[0]) + '" cy="' + f(zen[1]) + '" r="' + f(Math.hypot(zen[0] - CX, zen[1] - (CY + RP)) ) + '"><stop offset="0" stop-color="' + T.skyZen + '"/><stop offset="1" stop-color="' + T.skyHor + '"/></radialGradient>' +
    '<radialGradient id="' + u + 'sun" gradientUnits="userSpaceOnUse" cx="' + f(sunXY[0]) + '" cy="' + f(sunXY[1]) + '" r="300"><stop offset="0" stop-color="' + T.body.sun + '" stop-opacity="' + glowA.toFixed(3) + '"/><stop offset="1" stop-color="' + T.body.sun + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="' + u + 'ng" gradientUnits="userSpaceOnUse" cx="' + f(nadir[0]) + '" cy="' + f(nadir[1]) + '" r="' + (RP * 1.2) + '"><stop offset="0" stop-color="' + mix(T.ground, T.skyNightZen, .55) + '"/><stop offset="1" stop-color="' + T.ground + '"/></radialGradient>' +
    '<filter id="' + u + 'b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter><filter id="' + u + 'b2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter><filter id="' + u + 'b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="13"/></filter></defs>';
  if (!o.inner) s += '<rect width="' + W + '" height="' + H + '" fill="' + T.bg + '"/>';
  if (o.title === true) s += txt(36, 30, st.key + ' · ' + st.name, 15, 700, T.ink, { anchor: 'start' }) + txt(36, 50, 'Sky Plate · ' + T.name + ' theme', 11.5, 500, T.mute, { anchor: 'start' });
  /* ---- clock ring (structure only) ---- */
  const R1 = RP + 16, R2 = RP + 56; let ring = '';
  const hourLbl = h => h === 12 ? (lang === 'bn' ? N.elements.noon.bn : 'NOON') : h === 0 ? (lang === 'bn' ? N.elements.midnight.bn : 'MIDNIGHT') : bnum(String(h).padStart(2, '0'), lang);
  if (st.ring === 'band' || st.ring === 'engraved') ring += '<path d="M' + (CX - R2) + ',' + CY + 'a' + R2 + ',' + R2 + ' 0 1 0 ' + 2 * R2 + ',0a' + R2 + ',' + R2 + ' 0 1 0 ' + (-2 * R2) + ',0ZM' + (CX - R1) + ',' + CY + 'a' + R1 + ',' + R1 + ' 0 1 1 ' + 2 * R1 + ',0a' + R1 + ',' + R1 + ' 0 1 1 ' + (-2 * R1) + ',0Z" fill="' + (st.ring === 'band' ? T.band : T.face) + '" fill-rule="evenodd"/>';
  if (st.ring === 'dots') ring += '<circle cx="' + CX + '" cy="' + CY + '" r="' + (RP + 6) + '" fill="none" stroke="' + T.rim + '" stroke-opacity=".5" stroke-width="1"/>';
  else { for (const r of (st.ring === 'engraved' ? [RP, R1, R2, R2 + 5] : st.ring === 'band' ? [RP, R1, R2] : [RP, R1, R2])) ring += '<circle cx="' + CX + '" cy="' + CY + '" r="' + r + '" fill="none" stroke="' + T.rim + '" stroke-width="' + (st.ring === 'hair' ? .7 : st.ring === 'engraved' && r === R2 + 5 ? 2.2 : 1.1) + '"/>'; }
  /* degree ring: hour-angle scale (0-360°, 0 on the meridian) */
  if (st.ring !== 'dots') for (let d = 0; d < 360; d += st.ring === 'engraved' ? 1 : 5) { const L = d % 30 === 0 ? 10 : d % 10 === 0 ? 7 : d % 5 === 0 ? 4.5 : 2.5; const [x1, y1] = ringXY(d, RP), [x2, y2] = ringXY(d, RP + L); ring += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + (L >= 7 ? T.tick : T.tickMinor) + '" stroke-width="' + (st.ring === 'hair' ? .6 : .8) + '"/>'; }
  /* hour ticks */
  for (let m = 0; m < 1440; m += st.ring === 'engraved' ? 10 : 15) { const h = m / 60, deg = clockDeg(h, flip); const major = m % 60 === 0, half = m % 30 === 0;
    if (st.ring === 'dots') { if (!major) continue; const [x, y] = ringXY(deg, RP + 34); ring += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + (h % 6 === 0 ? 2.6 : 1.5) + '" fill="' + T.tick + '"/>'; continue; }
    const L = major ? (st.ring === 'hair' ? 7 : 9) : half ? 5 : 3; const [x1, y1] = ringXY(deg, R1), [x2, y2] = ringXY(deg, R1 + L); ring += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + (major ? T.tick : T.tickMinor) + '" stroke-width="' + (major ? 1.1 : .7) + '"/>'; }
  const show = st.ring === 'hair' || st.ring === 'dots' ? [0, 6, 12, 18] : [...Array(24).keys()];
  for (const h of show) { const deg = clockDeg(h, flip), big = h % 12 === 0; const rr = st.ring === 'dots' ? RP + 34 : (R1 + R2) / 2 + (ts > 1 ? 3 : 4); let [x, y] = ringXY(deg, rr);
    if (st.ring === 'dots' && !big) { [x, y] = ringXY(deg, RP + 34); x += (h === 6 ? 18 : -18); }
    if (st.ring === 'dots' && big) [x, y] = ringXY(deg, RP + 34 + (h === 12 ? 18 : -18) * (h === 12 ? 1 : -1));
    const lbl = hourLbl(h), rot = st.ring === 'engraved' ? (h > 6 && h < 18 ? deg : deg + 180) : null;
    if (st.ring === 'dots' && big) [x, y] = h === 12 ? [CX, CY - RP - 46] : [CX, CY + RP + 46];
    ring += txt(x, y, lbl, ts * (big ? 10.5 : st.ring === 'band' ? 11 : 10.5), big ? 700 : 500, big ? T.ink : T.mute, { ls: big ? 1.4 * ts : null, rot: rot != null && !big ? rot : null, tip: h === 12 ? TP.tipNoon(S, N) : h === 0 ? TP.tipMidnight(S, N) : null }); }
  /* now marker */
  { const hNow = (S.ms - localMidnight(S.ms)) / 3600000, deg = clockDeg(hNow, flip); const [a, b] = ringXY(deg, R1 + 1), [c, d] = ringXY(deg - 1.3, R1 + 11), [e, g] = ringXY(deg + 1.3, R1 + 11); const nowFill = T.bezelAccentMark || T.accentMark;
    if (st.ring === 'dots') { const [x, y] = ringXY(deg, RP + 34); ring += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="4.2" fill="' + nowFill + '"' + tipA(TP.tipNow(S, N)) + '/>'; }
    else ring += '<path d="M' + f(a) + ',' + f(b) + 'L' + f(c) + ',' + f(d) + 'L' + f(e) + ',' + f(g) + 'Z" fill="' + nowFill + '"' + tipA(TP.tipNow(S, N)) + '/>'; }
  /* ---- plate ---- */
  let pl = '<g clip-path="url(#' + u + 'pl)">';
  pl += '<circle cx="' + CX + '" cy="' + CY + '" r="' + RP + '" fill="' + (st.night === 'deep' ? 'url(#' + u + 'ng)' : st.night === 'frost' ? mix(T.ground, T.face, .45) : T.ground) + '"/>';
  if (st.night === 'steps') for (const [a, op] of [[-18, .07], [-12, .08], [-6, .1]]) pl += '<path d="' + pathPts(altCircle(a, lat, flip), true) + '" fill="' + T.tw + '" fill-opacity="' + op + '"/>';
  if (st.night === 'deep') pl += '<path d="' + pathPts(altCircle(-18, lat, flip), true) + '" fill="' + T.tw + '" fill-opacity=".06" filter="url(#' + u + 'b2)"/>';
  pl += '<path d="' + skyD + '" fill="url(#' + u + 'sg)"' + (st.night === 'frost' ? ' fill-opacity=".92"' : '') + '/>';
  pl += '<g clip-path="url(#' + u + 'sk)"><rect x="' + (CX - RP) + '" y="' + (CY - RP) + '" width="' + 2 * RP + '" height="' + 2 * RP + '" fill="url(#' + u + 'sun)"/></g>';
  /* Milky Way */
  const lstd = S.lst, P = S.P, mwCol = mix(T.star, '#ffffff', .2), mwK = 1;
  const mwPt = (l, b) => { const [ra, dec] = galToEq(l, b), [r2, d2] = toDate(ra, dec, P.jd, P); return d2 < -86 ? null : prj(norm(lstd - r2), d2); };
  let mwVis = '', mwCore = '', mwHit = '', stip = '';
  const cen = D.cen; const R = rng(7);
  for (let l = 0; l < 360; l += 6) { const { B, w } = mwProfile(l + 3); const pts = [], core = [];
    for (let k = 0; k <= 3; k++) pts.push(mwPt(l + k * 2, -w)); for (let k = 3; k >= 0; k--) pts.push(mwPt(l + k * 2, w));
    for (let k = 0; k <= 3; k++) core.push(mwPt(l + k * 2, -w * .4)); for (let k = 3; k >= 0; k--) core.push(mwPt(l + k * 2, w * .4));
    if (pts.some(p => !p)) continue; const d = pathPts(pts, true);
    const op = mwK * (st.mw === 'faint' ? .06 + .06 * B : st.mw === 'glow' ? .1 + .16 * B : st.mw === 'soft' ? .09 + .14 * B : 0);
    if (op) for (let k = 0; k < 6; k += 1.5) { const ll = l + k, pr = mwProfile(ll), c0 = mwPt(ll, 0), c1 = mwPt(ll, pr.w), c2 = mwPt(ll, -pr.w); if (!c0 || !c1 || !c2 || c0[2] > RP * 1.4) continue; const rad = (Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) + Math.hypot(c2[0] - c0[0], c2[1] - c0[1])) / 2; const cn = mwPt(ll + 1.5, 0); const sp = cn ? Math.max(1, Math.hypot(cn[0] - c0[0], cn[1] - c0[1])) : rad; const ov = Math.max(1, 1.6 * rad / sp), a1 = 1 - Math.pow(1 - Math.min(.9, op * pr.B / .9 + op * .1), 1 / ov);
      mwVis += '<circle cx="' + f(c0[0]) + '" cy="' + f(c0[1]) + '" r="' + f(rad) + '" fill-opacity="' + a1.toFixed(4) + '"/>'; if (st.mw !== 'faint') mwCore += '<circle cx="' + f(c0[0]) + '" cy="' + f(c0[1]) + '" r="' + f(rad * .42) + '" fill-opacity="' + (1 - Math.pow(1 - op * pr.B * .8, 1 / Math.max(1, ov * .42))).toFixed(4) + '"/>'; }
    if (st.mw === 'stipple') { const n = Math.round(22 * B * w / 8); for (let i = 0; i < n; i++) { const g = (R() + R() + R() - 1.5) / 1.5; const p = mwPt(l + R() * 6, g * w); if (p && p[2] < RP + 4) stip += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + (0.5 + R() * .5).toFixed(2) + '"/>'; } }
    const c = galToEq(l + 3, 0); let best = null, bd = 1e9; for (const [ab, v] of Object.entries(cen)) { const dd = Math.acos(Math.max(-1, Math.min(1, Math.sin(c[1] * RAD) * Math.sin(v[1] * RAD) + Math.cos(c[1] * RAD) * Math.cos(v[1] * RAD) * Math.cos((c[0] - v[0]) * RAD)))); if (dd < bd) { bd = dd; best = ab; } }
    mwHit += '<path class="mw" d="' + d + '" fill="#000" fill-opacity="0"' + tipA(TP.tipMW(S, l, l + 6, lang === 'bn' ? N.constellations[best].bn : N.constellations[best].en, N)) + '/>'; }
  if (mwVis) pl += '<g fill="' + mwCol + '" filter="url(#' + u + (st.mw === 'faint' ? 'b2' : st.mw === 'glow' ? 'b2' : 'b3') + ')">' + mwVis + '</g>';
  if (mwCore) pl += '<g fill="' + mwCol + '" filter="url(#' + u + (st.mw === 'glow' ? 'b1' : 'b2') + ')">' + mwCore + '</g>';
  if (stip) pl += '<g fill="' + mwCol + '" fill-opacity=".55">' + stip + '</g>';
  pl += '<g class="mwhit">' + mwHit + '</g>';
  /* grid (C): equator, almucantars 30/60, zenith mark */
  if (st.grid) { const eq = []; for (let h = 0; h <= 360; h += 3) eq.push(prj(h, 0)); pl += '<g' + tipA(TP.tipEq(S, N)) + '><path d="' + pathPts(eq, true) + '" fill="none" stroke="' + T.grid + '" stroke-width=".8" stroke-dasharray="1 3"/><path d="' + pathPts(eq, true) + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="8"/></g>';
    for (const a of [30, 60]) pl += '<path d="' + pathPts(altCircle(a, lat, flip), true) + '" fill="none" stroke="' + T.grid + '" stroke-width=".6" stroke-opacity=".7"/>';
    pl += '<g' + tipA(TP.tipZenith(S, N)) + '><path d="M' + f(zen[0] - 5) + ',' + f(zen[1]) + 'h10M' + f(zen[0]) + ',' + f(zen[1] - 5) + 'v10" stroke="' + T.tick + '" stroke-width="1"/><circle cx="' + f(zen[0]) + '" cy="' + f(zen[1]) + '" r="8" fill="#000" fill-opacity="0"/></g>'; }
  /* twilight lines */
  for (const a of [-6, -12, -18]) { const d = pathPts(altCircle(a, lat, flip)); pl += '<g class="tw"' + tipA(TP.tipTw(S, a, N)) + '><path d="' + d + '" fill="none" stroke="' + T.tw + '" stroke-width="' + (st.ring === 'hair' ? .7 : 1) + '" stroke-opacity="' + (a === -6 ? .75 : a === -12 ? .55 : .4) + '" stroke-dasharray="' + (a === -6 ? '5 4' : a === -12 ? '3 4' : '1.5 4') + '"/><path d="' + d + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="9"/></g>'; }
  /* v5.8.0 threshold circles (prayer-angle altitudes), hidden until a sky-panel tile is hovered */
  for (const t of o.thresholds || []) pl += '<path class="thr" data-thr="' + esc(t.key) + '" d="' + pathPts(altCircle(t.alt, lat, flip), true) + '" fill="none" stroke="' + T.accentMark + '" stroke-width="2.2" opacity="0"/>';
  /* constellation lines */
  const byHr = D.byHr; let con = '';
  const sxy = st2 => prj(norm(lstd - st2.ra), st2.dec);
  for (const [ab, segs] of Object.entries(D.lines.lines)) { let d = '', n = 0, vx = 0, vy = 0, vz = 0;
    for (const [a, b] of segs) { const A = byHr.get(a), B2 = byHr.get(b); if (!A || !B2) continue; for (const q of [A, B2]) { vx += Math.cos(q.alt * RAD) * Math.cos(q.az * RAD); vy += Math.cos(q.alt * RAD) * Math.sin(q.az * RAD); vz += Math.sin(q.alt * RAD); }
      if (A.dec < RIM - 3 || B2.dec < RIM - 3) continue; const p = sxy(A), q = sxy(B2); if (p[2] > RP * 1.15 && q[2] > RP * 1.15) continue; d += 'M' + f(p[0]) + ',' + f(p[1]) + 'L' + f(q[0]) + ',' + f(q[1]); n++; }
    if (!n) continue; const cAlt = Math.atan2(vz, Math.hypot(vx, vy)) / RAD, cAz = norm(Math.atan2(vy, vx) / RAD);
    con += '<g class="con"' + tipA(TP.tipCon(S, ab, segs.length, { alt: cAlt, az: cAz }, N)) + '><path d="' + d + '" stroke="' + T.con + '" stroke-opacity="' + (st.key === 'B' && T.conOp != null ? Math.max(st.conOp, T.conOp) : st.conOp) + '" stroke-width="' + (st.ring === 'hair' ? .6 : .85) + '" fill="none"/><path d="' + d + '" stroke="#000" stroke-opacity="0" stroke-width="8" fill="none"/></g>'; }
  pl += con;
  /* stars (V ≤ 6.0), faded by the live sky brightness; B−V colour returns as the sky darkens */
  const bins = new Map(); let glowS = '', spikes = '';
  for (let i = 0; i < S.stars.length; i++) { const x = S.stars[i]; if (x.v > STAR_LIMIT || x.dec < RIM - 0.5) continue; const p = sxy(x); if (p[2] > RP + 1) continue;
    const sc = .5 / Math.cos((90 - x.dec) / 2 * RAD) ** 2, q = Math.max(.62, Math.min(1.25, Math.sqrt(sc)));
    let r = st.star.k * q * Math.max(.4, .3 + (6.6 - x.v) * .4), op = x.v <= 3 ? 1 : 1 - (x.v - 3) / 3.5 * .74; if (x.v > 4.5) op *= Math.min(1, .35 + .65 * sc);
    if (x.alt < 0) op *= .38; else if (S.bright) op *= .12 + .88 * S.bright.visibility(x.v, x.alt, x.az);
    const tint = st.star.tint * (S.bright ? S.bright.colour : 1), col = tint > .02 ? T.starTint(Math.round((x.bv ?? .6) * 5) / 5, Math.round(tint * 10) / 10) : T.star;
    const key = col + '|' + (Math.round(op * 10) / 10); if (!bins.has(key)) bins.set(key, []); bins.get(key).push('<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + r.toFixed(2) + '"/>');
    if (st.star.glow && x.v < 2.2) glowS += '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + (r * 3.2).toFixed(1) + '" fill="' + col + '" fill-opacity="' + (.16 * op).toFixed(3) + '"/>';
    if (st.star.spikes && x.v < 1.6) { const L = r * 3.6; spikes += '<path d="M' + f(p[0] - L) + ',' + f(p[1]) + 'h' + f(2 * L) + 'M' + f(p[0]) + ',' + f(p[1] - L) + 'v' + f(2 * L) + '" stroke="' + col + '" stroke-opacity="' + (.7 * op).toFixed(2) + '" stroke-width=".7"/>'; }
    out.starsXY.push([+p[0].toFixed(1), +p[1].toFixed(1), i]); }
  pl += glowS + spikes; for (const [k, v] of bins) { const [c, op] = k.split('|'); pl += '<g fill="' + c + '" fill-opacity="' + op + '">' + v.join('') + '</g>'; }
  /* ecliptic */
  { const pts = S.ecliptic.map(e => e.dec < -88 ? null : prj(norm(lstd - e.ra), e.dec)); const d = pathPts(pts); pl += '<g class="ecl"' + tipA(TP.tipEcl(S, N)) + '><path d="' + d + '" fill="none" stroke="' + T.accentMark + '" stroke-opacity="' + (T.eclOp ?? .55) + '" stroke-width="' + (st.ring === 'hair' ? .7 : 1) + '" stroke-dasharray="6 5"/><path d="' + d + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="9"/></g>'; }
  /* sun / moon day paths */
  if (st.paths) for (const n of ['sun', 'moon']) { const r = proj(0, S.now[n].dec)[2]; pl += '<g' + tipA(TP.tipPath(S, n, N)) + '><circle cx="' + CX + '" cy="' + CY + '" r="' + f(r) + '" fill="none" stroke="' + T.body[n] + '" stroke-opacity=".28" stroke-width=".9" stroke-dasharray="2 5"/><circle cx="' + CX + '" cy="' + CY + '" r="' + f(r) + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="8"/></g>'; }
  /* horizon */
  pl += '<g class="hz"' + tipA(TP.tipHorizon(S, N)) + '><path d="' + skyD + '" fill="none" stroke="' + T.horizon + '" stroke-width="' + (st.ring === 'hair' ? 1 : st.ring === 'engraved' ? 1.6 : 1.4) + '"/><path d="' + skyD + '" fill="none" stroke="#000" stroke-opacity="0" stroke-width="10"/></g>';
  /* cardinal points */
  const CARD = lang === 'bn' ? { N: 'উ', E: 'পূ', S: 'দ', W: 'প' } : { N: 'N', E: 'E', S: 'S', W: 'W' };
  const cardCol = T.plateMute || T.mute;
  for (const [k, az] of [['N', 0], ['E', 90], ['W', 270]]) { const [h, d] = hdOf(0, az, lat), p = prj(h, d); const dx = p[0] - zen[0], dy = p[1] - zen[1], m = Math.hypot(dx, dy); pl += txt(p[0] + dx / m * 13 * ts, p[1] + dy / m * 13 * ts, CARD[k], 11 * ts, 700, cardCol); }
  pl += txt(CX, CY - RP + 26 * ts, CARD.S, 11 * ts, 700, cardCol);
  /* bodies */
  const bxy = {}; for (const n of ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn']) { const b = S.now[n], [h, d] = hdOf(b.alt, b.az, lat); bxy[n] = prj(h, d); }
  const SZ = { sun: 9, moon: 9.5, venus: 5, jupiter: 4.6, saturn: 4.2, mars: 3.9, mercury: 3.4 };
  for (const n of ['saturn', 'jupiter', 'mars', 'mercury', 'venus', 'moon', 'sun']) { const [x, y, r] = bxy[n]; if (r > RP + 6) continue; const b = S.now[n], dim = b.alt < 0 ? .5 : n === 'sun' || n === 'moon' || !S.bright ? 1 : +(.3 + .7 * S.bright.visibility(b.mag, b.alt, b.az)).toFixed(2), z = SZ[n];
    let g = '<g class="bd" opacity="' + dim + '"' + tipA(TP.tipBody(S, n, N)) + '>';
    if (n === 'sun') g += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + (z + 7) + '" fill="' + T.body.sun + '" fill-opacity=".22"/><circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + z + '" fill="' + T.body.sun + '"/>';
    else if (n === 'moon') { const k2 = b.illum, rx = Math.abs(z * (1 - 2 * k2)), sw = k2 < .5 ? 0 : 1, rot = Math.atan2(bxy.sun[1] - y, bxy.sun[0] - x) / RAD;
      g += '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(rot) + ')"><circle r="' + z + '" fill="' + T.moonDark + '" stroke="' + T.line + '" stroke-width=".8"/><path d="M0,' + (-z) + 'A' + z + ',' + z + ' 0 0 1 0,' + z + 'A' + f(rx) + ',' + z + ' 0 0 ' + sw + ' 0,' + (-z) + 'Z" fill="' + T.moonLit + '"/></g>'; }
    else { g += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + z + '" fill="' + T.body[n] + '" stroke="' + T.ground + '" stroke-width="1"/>'; if (n === 'saturn') g += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + (z + 3.6) + '" ry="1.6" fill="none" stroke="' + T.body.saturn + '" stroke-width="1"/>'; }
    g += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + (z + 6) + '" fill="#000" fill-opacity="0"/></g>'; pl += g; }
  pl += '</g>';
  if (st.night === 'frost') pl += '<circle cx="' + CX + '" cy="' + CY + '" r="' + (RP - 1) + '" fill="none" stroke="' + T.face + '" stroke-opacity=".5" stroke-width="3"/>';
  s += pl + ring;
  /* example hover card (pinned, labelled) */
  if (o.example) { const ex = o.example; let L, tx, ty;
    if (ex.kind === 'body') { L = TP.tipBody(S, ex.id, N); [tx, ty] = bxy[ex.id]; }
    else if (ex.kind === 'star') { const x = S.stars.find(q => q.hr === ex.id); L = TP.tipStar(S, x, N); [tx, ty] = sxy(x); }
    else if (ex.kind === 'mw') { const l = ex.id; const { w } = mwProfile(l); L = TP.tipMW(S, l, l + 6, ex.toward, N); [tx, ty] = mwPt(l + 3, 0); }
    else if (ex.kind === 'con') { const segs = D.lines.lines[ex.id]; const A = byHr.get(segs[0][0]); L = TP.tipCon(S, ex.id, segs.length, { alt: ex.alt, az: ex.az }, N); [tx, ty] = ex.xy; }
    s += card(T, L, tx, ty, Object.values(bxy).filter(p => p[2] < RP), lang); }
  if (!o.inner) s += '</svg>'; out.svg = s; return out;
}
const tw = (s, fs) => { let w = 0; for (const ch of String(s)) w += /[\u0980-\u09FF]/.test(ch) ? fs * .62 : /[A-Z0-9]/.test(ch) ? fs * .64 : fs * .54; return w; };
function card(T, L, tx, ty, avoid) { const fs = 12, lh = 17.5, Wc = Math.ceil(Math.max(...L.map((l, i) => tw(l, i ? fs : 13.5))) + 26), Hc = 30 + L.length * lh;
  let best = null; for (let dx = -Wc - 160; dx <= 160; dx += 10) for (let dy = -Hc - 140; dy <= 140; dy += 10) { const x = tx + dx, y = ty + dy;
    if (tx > x - 16 && tx < x + Wc + 16 && ty > y - 30 && ty < y + Hc + 16) continue;
    const cs = [[x, y - 18], [x + Wc, y - 18], [x, y + Hc], [x + Wc, y + Hc]]; if (cs.some(([a, b]) => Math.hypot(a - CX, b - CY) > RP - 6)) continue;
    let pen = 0; for (const p of avoid) if (p[0] > x - 14 && p[0] < x + Wc + 14 && p[1] > y - 32 && p[1] < y + Hc + 14) pen += 1000;
    const nx = Math.max(x, Math.min(tx, x + Wc)), ny = Math.max(y, Math.min(ty, y + Hc)); const sc = pen + Math.hypot(nx - tx, ny - ty); if (!best || sc < best.sc) best = { x, y, sc, nx, ny }; }
  if (!best) best = { x: CX - Wc / 2, y: CY + 60, nx: CX, ny: CY + 60 };
  const { x, y } = best; let s = '<g class="example">';
  s += '<line x1="' + f(tx) + '" y1="' + f(ty) + '" x2="' + f(best.nx) + '" y2="' + f(best.ny) + '" stroke="' + T.tipLine + '" stroke-width="1"/><circle cx="' + f(tx) + '" cy="' + f(ty) + '" r="11" fill="none" stroke="' + T.accentMark + '" stroke-width="1.3"/>';
  s += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + Wc + '" height="' + Hc + '" rx="9" fill="' + T.tip + '" fill-opacity=".97" stroke="' + T.tipLine + '"/>';
  s += txt(x + 2, y - 9, 'Example hover card · shown only on hover', 10.5, 500, T.tipMute, { anchor: 'start', style: 'italic' });
  L.forEach((l, i) => { s += txt(x + 13, y + 20 + i * lh, l, i ? fs : 13.5, i ? 500 : 700, i ? T.tipMute : T.tipInk, { anchor: 'start' }); });
  return s + '</g>'; }
/** precompute per-pack helpers: HR lookup of the live star list and constellation centroids (J2000) */
export function prepare(S, D) { D.byHr = new Map(S.stars.map(x => [x.hr, x])); if (!D.cen) { D.cen = {}; for (const [ab, segs] of Object.entries(D.lines.lines)) { let x = 0, y = 0, z = 0; for (const pr of segs) for (const h of pr) { const q = D.byHr.get(h); x += Math.cos(q.dec0 * RAD) * Math.cos(q.ra0 * RAD); y += Math.cos(q.dec0 * RAD) * Math.sin(q.ra0 * RAD); z += Math.sin(q.dec0 * RAD); } D.cen[ab] = [norm(Math.atan2(y, x) / RAD), Math.atan2(z, Math.hypot(x, y)) / RAD]; } } return D; }
