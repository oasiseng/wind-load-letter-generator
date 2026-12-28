// Tests for how wind_letter_generator.html reads and checks product ratings (v1.2). No dependencies.
// Run from the repository root:  node --test      (also runs wind-letter.test.js)
// Another copy of the page:      HTML_UNDER_TEST=/path/to/page.html node --test test/ratings.test.js
//
// The page's own <script> runs in Node's vm against a small stand-in for the DOM. Synthetic data only.
// "control" tests describe behaviour that was already right in v1.1; "fixed" tests fail on v1.1.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const FILE = path.resolve(process.env.HTML_UNDER_TEST || path.join(__dirname, '..', 'wind_letter_generator.html'));
const HTML = fs.readFileSync(FILE, 'utf8');
const RATING_BLOCK_SHA256 = '878b15d4830b00b58cf089bc373fbf2e07bd7c36ee1d57e57c1930dc09ad4d5c';   // same value in fl-window-worksheet/tests/worksheet.test.js

// Entry -> how it must be read. null = NEEDS REVIEW.
const READS = [
  ['+40/-30', 40, 30], ['-30/+40', 40, 30], ['+40/-40', 40, 40], ['-40/+40', 40, 40], ['±40', 40, 40], ['+/-40', 40, 40], ['+/- 40 psf', 40, 40],
  ['+45/-55 psf', 45, 55], ['+45 / -55 PSF', 45, 55], ['+ 45 / - 55', 45, 55], ['+45, -55', 45, 55], ['+45 -55', 45, 55], ['-55 +45', 45, 55],
  ['+45 psf / -55 psf', 45, 55], ['DP +45/-55', 45, 55], ['DP: -55/+45 psf', 45, 55], ['+45/\u221255', 45, 55], ['+45/\u201355', 45, 55], ['+24.3/-32.5', 24.3, 32.5], ['  +100/-120  ', 100, 120],
];
const REVIEWS = ['+40/+40', '-40/-40', 'TBD', 'see approval', '40', '+40', '-40', '40/40', '45/55', '45/-55', '+45/55', '45-55', '+45-55', '+45 - 55', 'DP50', 'DP-50', 'DP-50/+50',
  'FL12345 +40/-30', '+40/-40 FL12345', 'SH700 +40/-40', 'SH700 ±40', 'SH700 40', 'FL12345-R40', 'FL12345.1-R2', '+12345/-40', '+1000/-1000', '+40/-40/-30', '+40/-40 or +50/-50', '±40/±50', '+/-40/-50',
  '+0/-40', '±0', '+40/-', '+4O/-40', '+40,5/-50', '+40/-40 LRFD', '+40/-40 psf at 36x60', 'E330 +50/-60', '<b>+40/-40</b>', '++40/-40', '+1e3/-40'];

// ---------------------------------------------------------------- minimal DOM stand-in
const code = [...HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
const els = new Map();
const mk = () => ({ value: '', checked: false, innerHTML: '', textContent: '', style: {}, files: [], classList: { add() {}, remove() {} }, addEventListener() {}, appendChild() {} });
const el = id => { if (!els.has(id)) els.set(id, mk()); return els.get(id); };
const ctx = vm.createContext({ document: { getElementById: el, querySelectorAll: () => [], createElement: mk }, window: {}, confirm: () => true, console });
vm.runInContext(code, ctx, { filename: path.basename(FILE) });
const strip = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

// Base case: 150 mph, Exposure B, h 30 ft, slope 5 deg, 10 sq ft, Zone 5, ASD. Worked separately:
//   Kh = 2.41 (30/3280)^(2/7.5) = 0.6892; qh = 0.00256 x 0.6892 x 150^2 = 39.70 psf
//   GCp = 0.9 x (+1.0, -1.4), GCpi 0.18; p x 0.6 = +21.866 / -29.154 psf, printed +21.9 / -29.2
function letter(products, inputs) {
  const f = Object.assign({ f_V: 150, f_exp: 'B', f_h: 30, f_theta: 5, f_A: 10, f_Kzt: 1, f_Ke: 1, f_Kd: 0.85, f_encl: 'enclosed', f_zone: '5', f_basis: 'ASD', f_date: '2026-01-15' }, inputs);
  for (const [id, v] of Object.entries(f)) el(id).value = String(v);
  el('sys_windows').checked = true;
  ctx.__p = products.map(p => Object.assign({ system: 'Window', mfr: 'SYNTHETIC', model: 'SYNTHETIC', fl: 'FL-SYNTH', dp: '+40/-40', loadBasis: 'ASD' }, p));
  vm.runInContext('products = __p; render();', ctx);
  const html = el('letter').innerHTML, text = strip(html), m = text.match(/Approved Design Pressure[^:]*: (.*?) — (?:- )?(MEETS|DOES NOT MEET|NOT CHECKED)/);
  return { html, text, rendered: html.includes('letter-page'), listed: m && m[1].trim(), result: m && m[2],
    pages: (html.match(/class="letter-page/g) || []).length, marks: (html.match(/class="watermark"/g) || []).length,
    statements: STATEMENTS.filter(s => text.includes(s)).length };
}
const STATEMENTS = ['meet or exceed the required site-specific design pressures', 'is acceptable for use at the above-referenced project', 'comply with the required wind pressure criteria'];
const withheld = (l, name) => { assert.equal(l.statements, 0, name + ': approval statements'); assert.equal(l.marks, l.pages, name + ': every page marked'); };

// ================================================================ requirement (unchanged)
test('control: stated requirement +21.9 / -29.2 psf ASD, rounded up from +21.866 / -29.154', () => {
  const t = letter([{}]).text; assert.match(t, /Positive Design Pressure \(Zone 5, ASD\): \+21\.9 psf/); assert.match(t, /Negative Design Pressure \(Zone 5, ASD\): -29\.2 psf/);
});
test('control: zero or negative wind speed, height or area gives no letter', () => {
  for (const id of ['f_V', 'f_h', 'f_A']) for (const v of [0, -30]) assert.equal(letter([{}], { [id]: v }).rendered, false, id + ' ' + v);
});

// ================================================================ ratings
test('control: +40/-40 meets, equal to the requirement meets, 0.1 psf short does not', () => {
  for (const [dp, want] of [['+40/-40', 'MEETS'], ['+21.9/-29.2', 'MEETS'], ['+21.8/-29.2', 'DOES NOT MEET'], ['+21.9/-29.1', 'DOES NOT MEET'], ['+40/-25', 'DOES NOT MEET']]) assert.equal(letter([{ dp }]).result, want, dp);
});
test('control: an adequate product prints all statements and the seal box, no marks', () => {
  const l = letter([{}]); assert.equal(l.statements, 3); assert.equal(l.marks, 0); assert.equal(l.pages, 8);
  assert.match(l.text, /This letter certifies that/); assert.match(l.text, /PE Stamp/);
});
test('fixed: -25/+40 is +40 / -25, is printed that way, and does not meet', () => {
  const l = letter([{ dp: '-25/+40' }]); assert.equal(l.listed, '+40.0 / -25.0 psf'); assert.equal(l.result, 'DOES NOT MEET'); withheld(l, '-25/+40');
});
test('fixed: digits of a product number are never read as a pressure', () => {
  for (const dp of ['SH700 40', 'SH700 ±40', 'FL12345-R40']) { const l = letter([{ dp }]); assert.equal(l.result, 'NOT CHECKED', dp); assert.equal(l.listed, dp); withheld(l, dp); }
});
test('fixed: every readable form is read with the signs as typed', () => {
  for (const [dp, pos, neg] of READS) {
    const l = letter([{ dp }]), n = x => Number.isInteger(x) ? x + '.0' : x;
    assert.equal(l.listed, `+${n(pos)} / -${n(neg)} psf`, dp); assert.equal(l.result, pos >= 21.9 && neg >= 29.2 ? 'MEETS' : 'DOES NOT MEET', dp);
  }
});
test('fixed: anything else is NOT CHECKED and withholds the statements', () => {
  for (const dp of REVIEWS) { const l = letter([{ dp }]); assert.equal(l.result, 'NOT CHECKED', dp); withheld(l, dp); }
});
test('fixed: a converted rating is printed rounded down, so it never looks equal to a requirement it misses', () => {
  // 115 mph, h 15 ft, 20 sq ft: required +10.3 / -13.3. 17.1 x 0.6 = 10.26, 22.2 x 0.6 = 13.32
  const l = letter([{ dp: '+17.1/-22.2', loadBasis: 'LRFD' }], { f_V: 115, f_h: 15, f_A: 20 });
  assert.match(l.text, /ASD equivalent \(× 0\.6\): \+10\.26 \/ -13\.32 psf/); assert.match(l.text, /DOES NOT MEET required \+10\.3 \/ -13\.3 psf/);
});
test('control: an ASD rating against a strength-level letter is divided by 0.6', () => {
  // required at strength +36.44 / -48.59, printed +36.5 / -48.6; 29.2 / 0.6 = 48.67, 29.1 / 0.6 = 48.5
  assert.match(letter([{ dp: '+40/-29.2' }], { f_basis: 'LRFD' }).text, /MEETS required \+36\.5 \/ -48\.6 psf/);
  assert.match(letter([{ dp: '+40/-29.1' }], { f_basis: 'LRFD' }).text, /DOES NOT MEET required \+36\.5 \/ -48\.6 psf/);
});

// ================================================================ what depends on the check
test('fixed: page 1 and the seal box also wait for the check', () => {
  for (const list of [[{ dp: '+40/-25' }], [{ dp: 'TBD' }], [{}, { dp: 'TBD' }], []]) {
    const l = letter(list), name = JSON.stringify(list); withheld(l, name);
    assert.doesNotMatch(l.text, /This letter certifies|to verify that the submitted/, name); assert.match(l.text, /DRAFT, NOT A CERTIFICATION/, name);
    assert.doesNotMatch(l.text, /PE Stamp/, name); assert.match(l.text, /Not ready for a seal/, name);
  }
});
test('control: typed text is escaped in the letter', () => {
  const x = '<img src=x onerror=alert(1)>', l = letter([{ system: x, mfr: x, model: x, fl: x, dp: x }], { f_site: x, f_client: x, f_subject: x, f_sysCustom: x });
  assert.ok(!l.html.includes('<img')); assert.ok(l.html.includes('&lt;img'));
  for (const id of ['f_site', 'f_client', 'f_subject', 'f_sysCustom']) el(id).value = '';
});
test('fixed: a blank, zero or negative Kzt, Ke or Kd gives no letter, never a silent default', () => {
  for (const id of ['f_Kzt', 'f_Ke', 'f_Kd']) for (const v of ['', 0, -1]) assert.equal(letter([{}], { [id]: v }).rendered, false, `${id} "${v}"`);
});
test('fixed: the shared rating block is the agreed version', () => {
  const m = HTML.match(/\/\/ >>> SHARED RATING LOGIC[\s\S]*?\/\/ <<< SHARED RATING LOGIC <<</);
  assert.ok(m, 'shared block present'); assert.equal(crypto.createHash('sha256').update(m[0]).digest('hex'), RATING_BLOCK_SHA256);
});
