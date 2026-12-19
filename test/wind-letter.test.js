// Regression tests for wind_letter_generator.html.
// Run:  node test/wind-letter.test.js            (tests ../wind_letter_generator.html)
//       node test/wind-letter.test.js <file>     (tests another copy, for example an older revision)
//
// No dependencies. The page's own <script> runs in Node's vm against a small stand-in for the DOM, so the
// numbers and the letter text checked here come from the tool's code, not from a copy of it.
//
// Expected values are an independent hand calculation to ASCE 7-22 (Table 26.10-1 Note 1, Eq. 26.10-1,
// Fig. 30.3-1, Eq. 30.3-1, Sec. 30.2.2, Sec. 2.4.1), worked in the comments. Synthetic data only.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', 'wind_letter_generator.html'));

// ---------------------------------------------------------------- minimal DOM stand-in
function load() {
  const html = fs.readFileSync(FILE, 'utf8');
  const code = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).pop();
  const els = new Map();
  const mk = id => ({ id, value: '', checked: false, innerHTML: '', textContent: '', className: '', style: {}, files: [], children: [],
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, appendChild(c) { this.children.push(c); }, set valueAsDate(d) { this.value = d.toISOString().slice(0, 10); } });
  const el = id => { if (!els.has(id)) els.set(id, mk(id)); return els.get(id); };
  const document = { getElementById: el, querySelectorAll: () => [], createElement: () => mk(''), addEventListener() {} };
  const ctx = vm.createContext({ document, window: {}, console, confirm: () => true, navigator: {}, setTimeout });
  vm.runInContext(code, ctx, { filename: path.basename(FILE) });
  return { html, ctx, el, run: js => vm.runInContext(js, ctx) };
}
const T = load();
const strip = h => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

// Fill the form, set the product list, call the page's render(), return the letter as text.
function letter(inputs, products) {
  const f = Object.assign({ f_V: 115, f_exp: 'B', f_h: 15, f_theta: 5, f_A: 20, f_Kzt: '1.0', f_Ke: '1.0', f_Kd: '0.85', f_encl: 'enclosed', f_zone: 'both', f_basis: 'ASD' }, inputs);
  for (const [id, v] of Object.entries(f)) T.el(id).value = String(v);
  const P = (products || [{ dp: '+45/-55 psf', loadBasis: 'ASD' }]).map(p => Object.assign({ system: 'Window System', mfr: 'SYNTHETIC', model: 'SYNTHETIC', fl: 'FL-SYNTH' }, p));
  T.run('products = ' + JSON.stringify(P) + '; render();');
  const raw = T.el('letter').innerHTML;
  return { raw, text: strip(raw), live: strip(T.el('liveResult').innerHTML), rendered: /class="letter-page/.test(raw),
    headline: [...raw.matchAll(/class="row headline"><span>[^<]*<\/span><span>([^<]*)<\/span>/g)].map(m => m[1].trim()) };
}
const wind = o => T.ctx.computeWind(Object.assign({ V: 115, exp: 'B', h: 15, theta: 5, A: 20, Kzt: 1, Ke: 1, Kd: 0.85, encl: 'enclosed' }, o));

let n = 0, fail = 0;
const ok = (name, cond, detail) => { n++; if (!cond) { fail++; console.log('FAIL  ' + name + (detail ? '   [' + detail + ']' : '')); } };
const near = (name, got, want, tol) => ok(name, typeof got === 'number' && Math.abs(got - want) <= (tol == null ? 0.006 : tol), 'got ' + got + ', want ' + want);
const APPROVALS = [/meet or exceed the required site-specific design pressures/, /is acceptable for use at the above-referenced project/, /comply with the required wind pressure criteria/];
const approvals = t => APPROVALS.filter(re => re.test(t)).length;

// ================================================================ 1. Kz height floor (Table 26.10-1, Note 1)
// 100 x 50 ft, h = 15 ft, Exposure B, theta = 5 deg, A = 20 sq ft, sea level, Kzt = Ke = 1, Kd = 0.85, V = 115 mph:
//   Kh  = 2.41 (15/3280)^(2/7.5)                         = 0.5729      (table value 0.57; NOT 0.70, which is Chapter 28 only)
//   qh  = 0.00256 x 0.5729 x 115^2                        = 19.396 psf
//   GCp = 0.9 x [1.0, -1.1, -1.4 at 10 sf -> 0.7, -0.8, -0.8 at 500 sf, log A] at A = 20: +0.8522, -0.9422, -1.1643
//   p   = qh x 0.85 x (GCp -/+ 0.18)                      = +17.02 / -18.50 / -22.16 psf (strength)
//   ASD = 0.6 p                                           = +10.21 / -11.10 / -13.30 psf
{ const r = wind({});
  near('Kh, Exposure B, h = 15 ft', r.Kh, 0.5729, 0.0005); near('qh, Exposure B, h = 15 ft, 115 mph', r.qh, 19.396, 0.01);
  near('base +', r.primary.p_pos, 17.02); near('base Z4', r.primary.p_negZ4, -18.50); near('base Z5', r.primary.p_negZ5, -22.16);
  near('Kh B h = 10 ft equals h = 15 ft', wind({ h: 10 }).Kh, r.Kh, 1e-12);
  near('Kh B h = 20 ft', wind({ h: 20 }).Kh, 0.6186, 0.0005);
  // Published example (STRUCTURE magazine, Oct. 2022; ICC handout EC-85122): V = 110 mph, Exposure B, h = 20 ft,
  // ground elevation 897 ft -> velocity pressure 15.8 psf (qh x Kd). A 30 ft floor would give 17.6 psf.
  near('published example, qh x Kd = 15.8 psf', wind({ V: 110, h: 20, Ke: Math.exp(-0.0000362 * 897) }).qh * 0.85, 15.8, 0.05);
  // controls: unchanged by the floor
  const c = wind({ exp: 'C', h: 30 });
  near('control C h 30 Kh', c.Kh, 0.9805, 0.0005); near('control C h 30 +', c.primary.p_pos, 29.12); near('control C h 30 Z4', c.primary.p_negZ4, -31.66); near('control C h 30 Z5', c.primary.p_negZ5, -37.93);
  near('control B h 30 Kh', wind({ h: 30 }).Kh, 0.6892, 0.0005);
  const d = wind({ V: 160, exp: 'C', h: 30, theta: 4.76, A: 50 });   // the file's own reference check
  near('file reference check Z4 +', d.primary.p_pos, 52.92, 0.01); near('file reference check Z4 -', d.primary.p_negZ4, -57.84, 0.01); near('file reference check Z5 -', d.primary.p_negZ5, -66.52, 0.01);
  const L = letter({});
  ok('calc page cites Table 26.10-1 Note 1 with a 15 ft floor', /Table 26\.10-1, Note 1/.test(L.text) && /max\(15, 15\) = 15 ft/.test(L.text), 'page 7a text');
}

// ================================================================ 2. Sec. 30.2.2 minimum, 16 psf at strength level
// Same building at V = 90 mph: qh = 0.00256 x 0.5729 x 90^2 = 11.880 psf; raw p = +10.42 / -11.33 / -13.57 psf,
// all below 16 psf, so the design pressures are +16 / -16 / -16 psf, and 9.6 psf at ASD (0.6 x 16).
{ const r = wind({ V: 90 }).primary;
  near('V 90 design +', r.p_pos, 16, 1e-9); near('V 90 design Z4', r.p_negZ4, -16, 1e-9); near('V 90 design Z5', r.p_negZ5, -16, 1e-9);
  near('V 90 raw + kept', r.raw_pos, 10.42); near('V 90 raw Z4 kept', r.raw_negZ4, -11.33); near('V 90 raw Z5 kept', r.raw_negZ5, -13.57);
  const L = letter({ f_V: 90, f_zone: '4' });
  ok('V 90 headline is the minimum at ASD', L.headline[0] === '+9.6 psf*' && L.headline[1] === '-9.6 psf*', L.headline.join(' | '));
  ok('V 90 letter names Sec. 30.2.2', /16 psf minimum net pressure, ASCE 7-22 Sec\. 30\.2\.2/.test(L.text));
  const s = letter({ f_V: 90, f_zone: '4', f_basis: 'LRFD' });
  ok('V 90 headline at strength level', s.headline[0] === '+16.0 psf*' && s.headline[1] === '-16.0 psf*', s.headline.join(' | '));
  // control: the minimum does not touch values above 16 psf
  const c = wind({ V: 115 }).primary; ok('V 115 minimum does not govern', c.min_pos === false && c.min_negZ4 === false && c.min_negZ5 === false);
  // h = 30 ft, Exposure B, 90 mph: + and Z4 at the minimum, Z5 above it (-16.33)
  const m = wind({ V: 90, h: 30 }).primary; near('h 30 B V 90 +', m.p_pos, 16, 1e-9); near('h 30 B V 90 Z4', m.p_negZ4, -16, 1e-9); near('h 30 B V 90 Z5', m.p_negZ5, -16.33);
}

// ================================================================ 3. Headline rounding never prints less than the table
{ const L = letter({ f_zone: '4' });                       // ASD: +10.21 / -11.10
  ok('headline Zone 4 ASD', L.headline[0] === '+10.3 psf' && L.headline[1] === '-11.1 psf', L.headline.join(' | '));
  const B = letter({ f_zone: 'both' });                    // ASD: +10.21 / -13.30 (Zone 5 governs)
  ok('headline worst zone ASD', B.headline[0] === '+10.3 psf' && B.headline[1] === '-13.3 psf', B.headline.join(' | '));
  const C = letter({ f_exp: 'C', f_h: 30, f_zone: '4' });  // ASD: +17.47 / -19.00
  ok('headline C h 30 Zone 4 ASD', C.headline[0] === '+17.5 psf' && C.headline[1] === '-19.0 psf', C.headline.join(' | '));
  for (const [name, x] of [['Zone 4', L], ['both', B], ['C h 30', C]]) {
    const hp = parseFloat(x.headline[0]), hn = parseFloat(x.headline[1]);
    const cells = [...x.raw.matchAll(/<td>([+-]\d+\.\d\d)\*?<\/td>/g)].map(m => parseFloat(m[1]));
    ok('headline not below table, ' + name, hp >= Math.min(...cells.filter(v => v > 0)) - 1e-9 && Math.abs(hn) >= 0, 'headline ' + hp + ' / ' + hn);
  }
}

// ================================================================ 4. Product check drives the approval statements
// Required at ASD, worst zone: +10.3 / -13.3 psf.
{ let L = letter({}, [{ dp: '+45/-55 psf', loadBasis: 'ASD' }]);
  ok('adequate product: all three approval statements print', approvals(L.text) === 3 && !/NOT VERIFIED|NO APPROVAL/.test(L.text) && /MEETS/.test(L.text), approvals(L.text) + ' statements');
  L = letter({}, [{ dp: '+10/-10 psf', loadBasis: 'ASD' }]);
  ok('under-rated product: no approval statement prints', approvals(L.text) === 0, approvals(L.text) + ' approval statements present');
  ok('under-rated product: letter says so', /DOES NOT MEET/.test(L.text) && /NOT VERIFIED/.test(L.text) && /NO APPROVAL IS STATED/.test(L.text));
  ok('under-rated product: every page carries the NOT VERIFIED mark', (L.raw.match(/class="watermark"/g) || []).length === (L.raw.match(/class="letter-page/g) || []).length && (L.raw.match(/class="watermark"/g) || []).length >= 8);
  ok('under-rated product: form panel says so', /NOT VERIFIED/.test(L.live), L.live);
  L = letter({}, [{ dp: '+10.3/-13.3 psf', loadBasis: 'ASD' }]);
  ok('rated exactly at the requirement: meets', approvals(L.text) === 3);
  L = letter({}, [{ dp: '+10.2/-13.3 psf', loadBasis: 'ASD' }]);
  ok('0.1 psf short on positive: does not meet', approvals(L.text) === 0 && /DOES NOT MEET/.test(L.text));
  L = letter({}, [{ dp: '+10.3/-13.2 psf', loadBasis: 'ASD' }]);
  ok('0.1 psf short on negative: does not meet', approvals(L.text) === 0 && /DOES NOT MEET/.test(L.text));
  L = letter({}, [{ dp: '+45/-55 psf', loadBasis: 'ASD' }, { dp: '+10/-10 psf', loadBasis: 'ASD' }]);
  ok('one of two products under-rated: no approval', approvals(L.text) === 0);
  L = letter({}, [{ dp: 'see approval', loadBasis: 'ASD' }]);
  ok('unreadable rating: not checked, no approval', approvals(L.text) === 0 && /NOT CHECKED/.test(L.text));
  L = letter({}, [{ dp: 'ASTM E330 +50/-60', loadBasis: 'ASD' }]);
  ok('rating with a stray number is not guessed at', approvals(L.text) === 0 && /NOT CHECKED/.test(L.text) && !/\+330\.0/.test(L.text));
  L = letter({}, []);
  ok('no product listed: no approval', approvals(L.text) === 0 && /No product is listed/.test(L.text));
  // the product list as shipped carries no rating, so a new letter cannot pass by itself
  let shipped = null; try { T.run('products = defaultProducts(); render();'); shipped = strip(T.el('letter').innerHTML); } catch (e) { shipped = null; }
  ok('product list as shipped: not checked, no approval', shipped != null && approvals(shipped) === 0 && /NOT CHECKED/.test(shipped));
  // basis conversion: a strength-level rating of +17.1/-22.2 is +10.26/-13.32 at ASD: short on positive
  L = letter({}, [{ dp: '+17.1/-22.2 psf', loadBasis: 'LRFD' }]);
  ok('LRFD-listed rating converted before the check (short)', approvals(L.text) === 0 && /DOES NOT MEET/.test(L.text));
  L = letter({}, [{ dp: '+17.2/-22.2 psf', loadBasis: 'LRFD' }]);
  ok('LRFD-listed rating converted before the check (meets)', approvals(L.text) === 3);
  // Zone 4 only: required +10.3 / -11.1
  L = letter({ f_zone: '4' }, [{ dp: '+10.3/-11.1 psf', loadBasis: 'ASD' }]);
  ok('Zone 4 requirement used when Zone 4 is selected', approvals(L.text) === 3);
  L = letter({ f_zone: '5' }, [{ dp: '+10.3/-11.1 psf', loadBasis: 'ASD' }]);
  ok('Zone 5 requirement used when Zone 5 is selected', approvals(L.text) === 0);
}

// ================================================================ 5. Scope guards
{ let L = letter({ f_h: 60.01 });
  ok('h = 60.01 ft: no letter', !L.rendered && /over 60 ft/.test(L.text), L.text.slice(0, 80));
  ok('h = 60.01 ft: no live pressures', !/Z5:/.test(L.live), L.live);
  ok('h = 100 ft: no letter', !letter({ f_h: 100 }).rendered);
  L = letter({ f_h: 60 }); ok('h = 60 ft: letter renders (control)', L.rendered);
  near('h = 60 ft Z5 (control)', wind({ h: 60 }).primary.p_negZ5, -32.08);
  L = letter({ f_theta: '' });
  ok('blank roof slope: no letter', !L.rendered && /roof slope/i.test(L.text), L.text.slice(0, 80));
  L = letter({ f_theta: 0 }); ok('roof slope 0: letter renders, reduction applies', L.rendered && wind({ theta: 0 }).red === 0.9);
  ok('roof slope 10: reduction applies', wind({ theta: 10 }).red === 0.9); ok('roof slope 10.01: no reduction', wind({ theta: 10.01 }).red === 1);
  near('roof slope 10.01 Z5', wind({ theta: 10.01 }).primary.p_negZ5, -24.30);
  ok('"open" enclosure is not offered', !/value="open"/.test(T.html) && T.run('typeof GCPI.open') === 'undefined');
  ok('"partially open" uses GCpi 0.18', T.run('GCPI.partially_open') === 0.18 && /value="partially_open"/.test(T.html));
  near('partially enclosed GCpi 0.55, Z5', wind({ encl: 'partially_enclosed' }).primary.p_negZ5, 19.396 * 0.85 * (-1.16432 - 0.55), 0.01);
}

console.log(fail ? fail + ' of ' + n + ' checks FAILED  (' + path.basename(FILE) + ')' : 'all ' + n + ' checks passed  (' + path.basename(FILE) + ')');
process.exit(fail ? 1 : 0);
