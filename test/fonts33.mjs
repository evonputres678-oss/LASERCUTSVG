// Round 33 checks: every new font shapes words in its languages, and the Bold, Extra bold and Italic letter styles.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const T = await import(pathToFileURL(pub + 'core/text.js').href);
const eng = await T.initText(pathToFileURL(pub + 'vendor/harfbuzz/index.mjs').href, pub + 'fonts/', async p => (await readFile(p)).buffer);
let bad = 0; const fail = m => { console.log('FAIL', m); bad++; };
const SAMPLE = { en: 'Saleem 2026', fr: 'Noël élève', tr: 'Işığı çiğ', kmr: 'Şêrîn çû', ar: 'سليم اندراوس', ku: 'دهۆک ڕێ' };
const src = await readFile(pub + 'core/text.js', 'utf8');
const newKeys = src.slice(src.indexOf('// round 33')).match(/^\s+(\w+): \{ file:/gm).map(x => x.trim().split(':')[0]);
for (const k of newKeys) {
  const f = await eng.font(k), info = T.FONTS[k];
  for (const l of info.langs) {
    const r = T.shape(f, SAMPLE[l], 20);
    if (!r.d.length || !(r.width > 5)) fail(`${k} ${l}: nothing drawn`);
  }
}
console.log('fonts checked:', newKeys.length, 'total fonts:', Object.keys(T.FONTS).length);
const uses = {}; for (const k of Object.keys(T.FONTS)) for (const u of T.fontUse(k)) uses[u] = (uses[u] || 0) + 1;
console.log('by use:', JSON.stringify(uses));
for (const u of ['script', '3d', 'outline', 'print', 'italic']) if (!(uses[u] >= 3)) fail('few fonts marked ' + u);
const f = await eng.font('poppins');
T.setLetterStyle(''); const n = T.shape(f, 'Saleem', 20).bbox;
T.setLetterStyle('bold'); const b = T.shape(f, 'Saleem', 20).bbox;
T.setLetterStyle('xbold'); const x = T.shape(f, 'Saleem', 20).bbox;
T.setLetterStyle('italic'); const i = T.shape(f, 'Saleem', 20).bbox;
T.setLetterStyle('');
console.log(`widths normal ${n.w.toFixed(1)}, bold ${b.w.toFixed(1)}, extra bold ${x.w.toFixed(1)}, italic ${i.w.toFixed(1)} (x1 ${n.x1.toFixed(1)} -> ${i.x1.toFixed(1)})`);
if (!(b.w > n.w && x.w > b.w)) fail('bold not thicker');
if (!(i.x1 > n.x1 + 1)) fail('italic not slanted');
console.log(bad ? `fonts33: ${bad} problems` : 'fonts33: all good');
process.exit(bad ? 1 : 0);
