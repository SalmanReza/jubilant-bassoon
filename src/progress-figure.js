/* Today's progress figure.
   v5.9.0: 8 equal petals, 45 degrees apart, clockwise from the top in day order:
     Fajr, Duha, Dhuhr, Asr, Maghrib, Awwabin, Isha, Qiyam al-Layl.
   Ishraq and Duha are one prayer (Duha).
   Each waqt petal contains ONLY the bands for layers that actually exist for that waqt (SUNNAH_SLOTS / NAFL_SLOTS
   from prayer-layers.js — e.g. Fajr = 2 bands [Fard, Sunnah]; Asr = 2 bands [Fard, Nafl]; Dhuhr/Maghrib/Isha = 3 bands
   [Fard, Sunnah, Nafl]). Every petal — 1, 2, or 3 bands — spans the exact same radial range R0..R1 so the outer
   silhouette stays strictly circular.
   Duha and Awwabin are one voluntary petal each. Qiyam al-Layl has three bands, inner to outer: Witr, Tahajjud, Qiyam.
   Four colours only, one exact colour each per theme: Fard blue, Sunnah green, Nafl gold, Voluntary red
   (CSS variables --pf-fard, --pf-sunnah, --pf-nafl, --pf-vol, set by app.js from plate-theme.js).
   A finished cell is filled; an unfinished cell is an empty outline.
   Centre: only the five Fard, as a large count numeral (tabular digits, Bangla digits in Bangla) and five pips aimed
   at their waqt petals. At five of five the centre becomes a solid blue disc.
   Date-specific prayers (Tarawih, Eid prayer) keep their own seasonal layer: a thin ring of red blocks around the
   rosette, drawn only on days that have them.
   Pure helpers, no DOM. */
import { SUNNAH_SLOTS, NAFL_SLOTS } from './prayer-layers.js';

export const LAYER_ORDER = Object.freeze(['fard', 'sunnah', 'nafl', 'voluntary', 'seasonal']);
export const VIEWBOX = 300;
export const CENTER = 150;
export const WAQTS = Object.freeze(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
/** Petal order, clockwise from 12 o'clock (8 petals, 45° apart). */
export const PETALS = Object.freeze([
  ['waqt', 'fajr'],
  ['vol', 'duha'],
  ['waqt', 'dhuhr'],
  ['waqt', 'asr'],
  ['waqt', 'maghrib'],
  ['vol', 'awwabin'],
  ['waqt', 'isha'],
  ['vol', 'qiyam']
]);
export const PETAL_PITCH = 45;
export const PETAL_HALF_WIDTH = 17.5;
const R0 = 40, R1 = 124, BAND_GAP = 2.4, CELL_GAP = 1.8;
const NAMES = {
  fajr: ['Fajr', 'ফজর'], dhuhr: ['Dhuhr', 'যোহর'], asr: ['Asr', 'আসর'], maghrib: ['Maghrib', 'মাগরিব'], isha: ['Isha', 'ইশা'],
  duha: ['Duha', 'দুহা'], awwabin: ['Awwabin', 'আওয়াবিন'], qiyam: ['Qiyam al-Layl', 'কিয়ামুল লাইল'],
  qiyamSub: ['Witr · Tahajjud', 'বিতর · তাহাজ্জুদ'], witr: ['Witr', 'বিতর'], tahajjud: ['Tahajjud', 'তাহাজ্জুদ'],
  fard: ['Fard', 'ফরজ'], sunnah: ['Sunnah', 'সুন্নাত'], nafl: ['Nafl', 'নফল'], tarawih: ['Tarawih', 'তারাবিহ'], eid_prayer: ['Eid prayer', 'ঈদের নামাজ'],
  done: ['done', 'হয়েছে'], open: ['not yet', 'এখনো হয়নি']
};
export const petalName = (key, lang = 'en') => (NAMES[key] || [key, key])[lang === 'bn' ? 1 : 0];
const BN = '০১২৩৪৫৬৭৮৯';
export const localDigits = (value, lang = 'en') => (lang === 'bn' ? String(value).replace(/[0-9]/g, d => BN[d]) : String(value));
const RAD = Math.PI / 180;
const f = n => Number(n.toFixed(2));
const P = (deg, r) => [CENTER + r * Math.sin(deg * RAD), CENTER - r * Math.cos(deg * RAD)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** Annular sector from a0 to a1 degrees (clockwise from 12 o'clock), radii r0..r1. */
export function annularSector(r0, r1, a0, a1) {
  const big = a1 - a0 > 180 ? 1 : 0;
  const A = P(a0, r1), B = P(a1, r1), C = P(a1, r0), D = P(a0, r0);
  return 'M' + f(A[0]) + ',' + f(A[1]) + 'A' + f(r1) + ',' + f(r1) + ' 0 ' + big + ' 1 ' + f(B[0]) + ',' + f(B[1]) + 'L' + f(C[0]) + ',' + f(C[1]) + 'A' + f(r0) + ',' + f(r0) + ' 0 ' + big + ' 0 ' + f(D[0]) + ',' + f(D[1]) + 'Z';
}
/** Sunnah / Nafl slot keys of one waqt, in slot order. */
export const sunnahSlotsOf = waqt => SUNNAH_SLOTS.filter(s => s.prayer === waqt).map(s => s.key);
export const naflSlotsOf = waqt => NAFL_SLOTS.filter(s => s.prayer === waqt).map(s => s.key);

const asLayer = value => ({ done: Math.max(0, Math.floor(Number(value?.done) || 0)), total: Math.max(0, Math.floor(Number(value?.total) || 0)) });
/**
 * Good Job = all five Fard. Great Job / Alhamdulillah = every layer present that day is complete.
 */
export function progressSummary({ fard, sunnah, nafl, voluntary, seasonal } = {}) {
  const L = { fard: asLayer(fard), sunnah: asLayer(sunnah), nafl: asLayer(nafl), voluntary: asLayer(voluntary), seasonal: asLayer(seasonal) };
  const complete = {};
  for (const key of LAYER_ORDER) complete[key] = L[key].total > 0 && L[key].done >= L[key].total;
  const hasSeasonal = L.seasonal.total > 0;
  const fardDisc = L.fard.total === 5 && complete.fard;
  const reward = fardDisc && complete.sunnah && complete.nafl && complete.voluntary && (!hasSeasonal || complete.seasonal);
  return { layers: L, complete, hasSeasonal, fardDisc, good: fardDisc, great: reward, reward };
}
export const REWARD_TEXT = 'قَدْ أَفْلَحَ الْمُؤْمِنُونَ';

/** The state of every cell of the rosette from the day's layer flags. */
export function rosetteModel(flags = {}) {
  const list = key => (Array.isArray(flags[key]) ? flags[key].map(Boolean) : []);
  const fard = list('fard');
  const sunnah = list('sunnah'), nafl = list('nafl');
  const sunnahOf = key => { const i = SUNNAH_SLOTS.findIndex(s => s.key === key); return i >= 0 ? !!sunnah[i] : false; };
  const naflOf = key => { const i = NAFL_SLOTS.findIndex(s => s.key === key); return i >= 0 ? !!nafl[i] : false; };
  const vol = flags.vol || {};
  const petals = PETALS.map(([type, key]) => {
    if (type === 'waqt') {
      const wi = WAQTS.indexOf(key);
      const bands = [{ cat: 'fard', cells: [{ key: 'fard', done: !!fard[wi] }] }];
      const sSlots = sunnahSlotsOf(key);
      if (sSlots.length) bands.push({ cat: 'sunnah', cells: sSlots.map(k => ({ key: k, done: sunnahOf(k) })) });
      const nSlots = naflSlotsOf(key);
      if (nSlots.length) bands.push({ cat: 'nafl', cells: nSlots.map(k => ({ key: k, done: naflOf(k) })) });
      return { type, key, bands };
    }
    if (key === 'qiyam') return { type, key, bands: [
      { cat: 'voluntary', cells: [{ key: 'witr', done: !!vol.witr }] },
      { cat: 'voluntary', cells: [{ key: 'tahajjud', done: !!vol.tahajjud }] },
      { cat: 'voluntary', cells: [{ key: 'qiyam', done: !!vol.qiyam }] }] };
    const done = key === 'duha' ? !!(vol.duha || vol.ishraq) : !!vol[key];
    return { type, key, bands: [{ cat: 'voluntary', cells: [{ key, done }], whole: true }] };
  });
  const fardDone = fard.filter(Boolean).length;
  return { petals, fardDone, fardAll: fard.length === 5 && fardDone === 5, fard, seasonal: list('seasonal') };
}

function cell(d, cat, done) {
  return done ? '<path class="pfr-cell pfr-' + cat + ' done" d="' + d + '"/>' : '<path class="pfr-cell pfr-open" d="' + d + '"/>';
}

/**
 * Build the SVG markup for the rosette.
 * @param {object} flags {fard:boolean[5], sunnah:boolean[] (SUNNAH_SLOTS order), nafl:boolean[] (NAFL_SLOTS order),
 *   vol:{duha,awwabin,witr,tahajjud,qiyam}, seasonal:boolean[]}
 * @param {object} options {mini, lang, seasonalKeys}. Mini: no petal names on the figure; names show only on hover.
 */
export function figureSvg(flags = {}, options = {}) {
  const { mini = false } = options;
  const lang = options.lang === 'bn' ? 'bn' : 'en';
  const bn = lang === 'bn';
  const M = rosetteModel(flags);
  const k = mini ? 1.14 : 0.8; // petal scale about the centre: the labelled figure leaves room for names outside
  const R = r => r * k;
  const parts = [];
  const labels = [];
  M.petals.forEach((pt, i) => {
    const c = i * PETAL_PITCH, a0 = c - PETAL_HALF_WIDTH, a1 = c + PETAL_HALF_WIDTH;
    let g = '';
    const titleBits = [];
    if (pt.bands.length === 1 && pt.bands[0].whole) {
      const cl = pt.bands[0].cells[0];
      g += cell(annularSector(R(R0), R(R1), a0, a1), 'voluntary', cl.done);
      titleBits.push(petalName(pt.key, lang) + ': ' + petalName(cl.done ? 'done' : 'open', lang));
    } else {
      const nBands = pt.bands.length;
      const bandSpan = (R1 - R0) / nBands;
      pt.bands.forEach((band, li) => {
        // Every petal starts at exact inner radius R(R0) and reaches exact outer radius R(R1) for strict circularity
        const ra = R(R0 + li * bandSpan + (li > 0 ? BAND_GAP / 2 : 0));
        const rb = R(R0 + (li + 1) * bandSpan - (li < nBands - 1 ? BAND_GAP / 2 : 0));
        const m = band.cells.length;
        band.cells.forEach((cl, j) => {
          const b0 = a0 + (a1 - a0) * j / m + (j ? CELL_GAP / 2 : 0);
          const b1 = a0 + (a1 - a0) * (j + 1) / m - (j < m - 1 ? CELL_GAP / 2 : 0);
          g += cell(annularSector(ra, rb, b0, b1), band.cat, cl.done);
        });
        if (pt.type === 'waqt') {
          const n = band.cells.filter(x => x.done).length;
          titleBits.push(petalName(band.cat, lang) + ' ' + localDigits(n + '/' + band.cells.length, lang));
        } else {
          titleBits.push(petalName(band.cells[0].key, lang) + ': ' + petalName(band.cells[0].done ? 'done' : 'open', lang));
        }
      });
    }
    const title = petalName(pt.key, lang) + ' — ' + titleBits.join(' · ');
    parts.push('<g class="pfr-petal" data-petal="' + pt.key + '" data-name="' + esc(petalName(pt.key, lang)) + '" data-bands="' + pt.bands.length + '"><title>' + esc(title) + '</title>' + g + '</g>');
    if (!mini) {
      if (pt.type === 'waqt') {
        const [x, y] = P(c, 136);
        labels.push('<text class="pfr-label" x="' + f(x) + '" y="' + f(y) + '" font-size="' + (bn ? 11 : 10.5) + '" font-weight="650" text-anchor="middle" dominant-baseline="central">' + esc(petalName(pt.key, lang)) + '</text>');
      } else if (pt.key === 'qiyam') {
        let [x, y] = P(c, 138);
        const L0 = petalName('qiyam', lang), L1 = petalName('qiyamSub', lang);
        const w = Math.max(L0.length * (bn ? 6.0 : 5.2), L1.length * (bn ? 5.4 : 4.4)) + 4;
        x = Math.max(w / 2 + 2, Math.min(298 - w / 2, x));
        labels.push('<text class="pfr-label pfr-vol-label" x="' + f(x) + '" y="' + f(y - 5) + '" font-size="9.5" font-weight="650" text-anchor="middle" dominant-baseline="central">' + esc(L0) + '</text>');
        labels.push('<text class="pfr-label pfr-sub-label" x="' + f(x) + '" y="' + f(y + 6) + '" font-size="7.8" font-weight="600" text-anchor="middle" dominant-baseline="central">' + esc(L1) + '</text>');
      } else {
        const lab = petalName(pt.key, lang);
        const horiz = Math.abs(Math.sin(c * RAD)) > 0.3;
        let [x, y] = P(c, horiz ? 134 : 138);
        const w = lab.length * (bn ? 5.6 : 5.0) + 4;
        x = Math.max(w / 2 + 2, Math.min(298 - w / 2, x));
        labels.push('<text class="pfr-label pfr-vol-label" x="' + f(x) + '" y="' + f(y) + '" font-size="9.5" font-weight="600" text-anchor="middle" dominant-baseline="central">' + esc(lab) + '</text>');
      }
    }
  });
  // centre: the five Fard only
  const rc = R(36);
  let centre = '';
  if (M.fardAll) centre += '<circle class="pfr-disc" cx="150" cy="150" r="' + f(rc) + '"/>';
  WAQTS.forEach((w, i) => {
    const [x, y] = P(PETALS.findIndex(p => p[1] === w) * PETAL_PITCH, R(28.5));
    centre += M.fard[i] ? '<circle class="pfr-pip done" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(R(3.4)) + '"/>' : '<circle class="pfr-pip" cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(R(2.8)) + '"/>';
  });
  centre += '<text class="pfr-count" x="150" y="150" font-size="' + f(R(24)) + '" font-weight="750" text-anchor="middle" dominant-baseline="central">' + localDigits(M.fardDone, lang) + '</text>';
  if (!M.fardAll) centre += '<circle class="pfr-ring" cx="150" cy="150" r="' + f(rc) + '"/>';
  // seasonal layer: one red block per date-specific prayer, in a thin ring just outside the petals
  let seasonal = '';
  if (M.seasonal.length) {
    const inner = R(R1) + 4, outer = R(R1) + 9.5, n = M.seasonal.length, gap = n > 1 ? 6 : 0;
    const keys = Array.isArray(options.seasonalKeys) ? options.seasonalKeys : [];
    seasonal = '<g class="pfr-seasonal" data-layer="seasonal">' + M.seasonal.map((done, i) => {
      const span = 360 / n, s0 = -90 + i * span + gap / 2, s1 = -90 + (i + 1) * span - gap / 2;
      const d = n === 1 ? annularSector(inner, outer, 0, 179.99) + annularSector(inner, outer, 179.99, 359.98) : annularSector(inner, outer, s0 + 90, s1 + 90);
      const nm = keys[i] ? petalName(keys[i], lang) : '';
      return '<g class="pfr-season"><title>' + esc(nm) + '</title>' + (done ? '<path class="pfr-cell pfr-voluntary done" d="' + d + '"/>' : '<path class="pfr-cell pfr-open" d="' + d + '"/>') + '</g>';
    }).join('') + '</g>';
  }
  const cls = 'pf pf-rosette' + (mini ? ' pf-mini' : '') + (M.fardAll ? ' fard-disc' : '') + (M.seasonal.length ? ' has-seasonal' : '');
  return '<svg class="' + cls + '" viewBox="0 0 ' + VIEWBOX + ' ' + VIEWBOX + '" aria-hidden="true" focusable="false" shape-rendering="geometricPrecision" data-lang="' + lang + '">' + parts.join('') + seasonal + centre + labels.join('') + '</svg>';
}

/** The figure is rebuilt only when the day, a cell, the seasonal layer or the language changes. */
export function figureKey(day, flags = {}, options = {}) {
  const bits = ['fard', 'sunnah', 'nafl', 'voluntary', 'seasonal'].map(layer => (Array.isArray(flags[layer]) ? flags[layer].map(v => (v ? 1 : 0)).join('') : '-'));
  const vol = flags.vol ? ['duha', 'awwabin', 'witr', 'tahajjud', 'qiyam'].map(k => (k === 'duha' ? (flags.vol.duha || flags.vol.ishraq) : flags.vol[k]) ? 1 : 0).join('') : '-';
  return day + '|' + bits.join('/') + '|' + vol + '|' + (options.lang || 'en');
}

/** Which cells just turned on / which layers just completed between two renders. */
export function figureChanges(before = {}, after = {}) {
  const sweep = new Set();
  const closing = new Set();
  for (const layer of LAYER_ORDER) {
    const a = Array.isArray(before[layer]) ? before[layer] : [];
    const b = Array.isArray(after[layer]) ? after[layer] : [];
    b.forEach((done, index) => { if (done && !a[index]) sweep.add(layer + ':' + index); });
    const wasComplete = a.length > 0 && a.length === b.length && a.every(Boolean);
    if (b.length && b.every(Boolean) && !wasComplete) closing.add(layer);
  }
  return { sweep, closing };
}
