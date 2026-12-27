// Round 23: barcode (Code 128), name lists from a file and numbers, centre-line tracing, rubber stamp.
import { code128Values, code128Widths, barcodePieces } from '../public/core/barcode.js';
import { listFromText, numberList } from '../public/core/lists.js';
import { build } from '../public/core/pipeline.js';
const errs = [];
const ok = (c, m) => { if (!c) errs.push('FAIL ' + m); else console.log('ok', m); };
// barcode: decodes back and checksum holds
const P = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'.split(' ');
for (const t of ['SL-2026-0001', '1234567890', 'Saleem 7', '12345']) {
  const w = code128Widths(t), d = [];
  for (let i = 0; i + 6 <= w.length - 7; i += 6) d.push(P.indexOf(w.slice(i, i + 6).join('')));
  let set = d[0] === 105 ? 'C' : 'B', out = '', sum = d[0];
  for (let k = 1; k < d.length - 1; k++) { sum += d[k] * k; const x = d[k]; if (x === 100) { set = 'B'; continue; } if (x === 99) { set = 'C'; continue; } out += set === 'C' ? String(x).padStart(2, '0') : String.fromCharCode(x + 32); }
  ok(out === t && sum % 103 === d[d.length - 1] && w.slice(-7).join('') === '2331112', 'barcode decodes ' + t);
}
ok(code128Values('سليم') === null, 'barcode refuses Arabic letters');
const ctx = { text: async s => ({ d: [`M0 0H${s.length * 5}V10H0Z`] }) };
for (const kind of ['engrave', 'plate', 'tag', 'keychain', 'card']) {
  const r = await barcodePieces({ content: 'SL-2026-0001', kind, size: 80, top: 'Saleem Laser' }, ctx);
  ok(r.parts?.length === 1 && r.parts[0].engExact[0].length > 100 && r.parts[0].h > 10, 'barcode piece ' + kind + ' ' + r.parts[0].label);
}
// lists
ok(listFromText('\uFEFFName,Phone\nSaleem,0750\n"Andraws, S",1\n\nسليم;x').join('|') === 'Name|Saleem|Andraws, S|سليم', 'list from csv');
ok(numberList('Table', 1, 3).join('|') === 'Table 1|Table 2|Table 3', 'numbers with words');
ok(numberList('', 8, 10, true).join('|') === '08|09|10', 'numbers padded');
// a raster: a thick plus sign and a ring, 200 x 200 px at 5 px/mm
const Wp = 200, Hp = 200, gray = new Float32Array(Wp * Hp).fill(255);
for (let y = 0; y < Hp; y++) for (let x = 0; x < Wp; x++) {
  const plus = (Math.abs(x - 60) < 5 && y > 20 && y < 100) || (Math.abs(y - 60) < 5 && x > 20 && x < 100);
  const d = Math.hypot(x - 140, y - 140), ring = d > 30 && d < 40;
  const L = x < 120 && y > 130 && Math.abs(y - 170) < 4 && x > 20; // a line
  if (plus || ring || L) gray[y * Wp + x] = 0;
}
const input = { kind: 'raster', gray, wpx: Wp, hpx: Hp, w: 40, h: 40, pxPerMM: 5 };
const base = { threshold: 128, border: 'none', bed: { w: 400, h: 400 }, hole: { on: false } };
const cl = build(input, { ...base, mode: 'score', centerline: true });
const sc = cl.sheets[0].preview.score;
const nLines = (sc.match(/M/g) || []).length;
ok(sc && !/Z/.test(sc) && nLines >= 4 && nLines <= 12, 'centre lines: ' + nLines + ' open lines');
const st = build(input, { ...base, mode: 'engrave', stamp: true });
ok(st.sheets[0].preview.eng && st.sheets[0].preview.cut && st.warnings.some(w => /Rubber stamp/.test(w)), 'rubber stamp has background engraving and a border');
const pl = build(input, { ...base, mode: 'engrave' });
ok(pl.sheets[0].preview.eng !== st.sheets[0].preview.eng, 'stamp differs from plain engraving');
if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
console.log('extras23: all good');
