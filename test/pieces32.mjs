import { fileURLToPath, pathToFileURL } from 'node:url';
// Round 32 checks: two pieces split left-right or top-bottom, placing the pieces on the bed, quick first look, long lists that fill when opened.
// Needs: npm i jsdom @resvg/resvg-js  (or set JSDOM / RESVG to their entry files).
// Usage: node test/gallery.mjs [section-or-id-prefix] [outDir]
// The pictures in public/gallery were then shrunk to 240 px (96-colour PNG).
const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const { Resvg } = await import(process.env.RESVG || '@resvg/resvg-js');
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const only = process.argv[2] || '';
const outDir = process.argv[3] || fileURLToPath(new URL('./out/gallery/', import.meta.url));
await mkdir(outDir, { recursive: true });
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html.replace(/<script[^>]*app\.js[^>]*><\/script>/, ''), { url: 'http://localhost/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window','document','localStorage','sessionStorage','Node','HTMLElement','Image','Blob','URL','navigator','getComputedStyle','DOMParser','XMLSerializer','File','Event','CustomEvent'])
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => { const s = String(u);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
  { const mm = s.match(/(?:^|\/)(i18n\/\w+\.json|gallery\/meta\.json)$/); if (mm) return new Response(await readFile(pub + mm[1])); }
  return realFetch(u, o); };
w.fetch = globalThis.fetch;
const errs = []; w.addEventListener('error', e => errs.push(e.message));
process.on('unhandledRejection', e => errs.push('rej ' + e.stack));
const origErr = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 300)); };
await import(pathToFileURL(pub + 'app.js').href);
const { GALLERY } = await import(pathToFileURL(pub + 'core/gallery.js').href);
const $ = s => w.document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(3000);
let bad = 0; const fail = m => { console.log('FAIL', m); bad++; }, ok = m => console.log('ok', m);
const idle = async () => { await wait(300); for (let k = 0; k < 300 && !$('#busy').hidden; k++) await wait(100); await wait(1200); for (let k = 0; k < 300 && !$('#busy').hidden; k++) await wait(100); await wait(300); };
// long lists hold one entry until opened
const opts = w.document.querySelectorAll('option').length; if (opts > 4000) fail('page has ' + opts + ' options'); else ok('page has ' + opts + ' options (was over 16,000)');
const ff = $('#wedFont'); const one = w.document.querySelectorAll('#wedFont option').length;
ff.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); const full = w.document.querySelectorAll('#wedFont option').length;
if (!(one <= 2 && full > 100)) fail(`font list ${one} then ${full}`); else ok(`font list holds ${one} until opened, then ${full}`);
const ff2 = $('#hkFont'); ff2.value = 'greatvibes'; if (ff2.value !== 'greatvibes') fail('setting a font on a closed list: ' + ff2.value); else ok('a closed list takes a new font: ' + ff2.value);
// a clock in two pieces
w.document.querySelector('[data-src=project]').click(); await wait(200); $('#project').value = 'luna'; $('#project').dispatchEvent(new w.Event('change', { bubbles: true })); $('#lnKind').value = 'clock'; $('#lnKind').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
$('#pieceMode').value = 'two-puzzle'; $('#pieceMode').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
if ($('#pieceDirRow').hidden) fail('split choice hidden'); else ok('split choice shows for two pieces');
const seg = () => [...w.document.querySelectorAll('#sheetSeg button')].map(b => b.textContent);
if (!seg()[0] || !/Place/.test(seg()[0])) fail('no Place tab: ' + seg()); else ok('tabs: ' + seg().join(' | '));
if (!/placed/i.test($('#download').textContent)) fail('download says ' + $('#download').textContent); else ok('download: ' + $('#download').textContent);
const svgOf = () => $('#preview > svg'); const g = () => svgOf()?.querySelectorAll('.arrp').length || 0;
if (g() < 2) fail('pieces to drag: ' + g()); else ok(g() + ' pieces to drag on the bed');
for (const d of ['lr', 'tb']) {
  $('#pieceDir').value = d; $('#pieceDir').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
  const ps = [...svgOf().querySelectorAll('.arrp > rect')].map(r => `${Math.round(+r.getAttribute('width'))}x${Math.round(+r.getAttribute('height'))}`);
  ok(`${d}: piece boxes ${ps.join(', ')}`);
  const [a, b] = ps.map(t => t.split('x').map(Number));
  if (d === 'lr' && !(a[0] < a[1] * 0.75)) fail('left-right pieces should be tall: ' + ps);
  if (d === 'tb' && !(a[0] > a[1] * 1.3)) fail('top-bottom pieces should be wide: ' + ps);
}
// turn a piece and check the file
svgOf().querySelector('.arrp').dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
const before = svgOf().querySelector('.arrp > rect').getAttribute('width');
if ($('#arrTurn').disabled) fail('turn button off after choosing a piece'); else { $('#arrTurn').click(); await wait(300); ok('turned a piece: width ' + before + ' -> ' + [...svgOf().querySelectorAll('.arrp')].find(x => x.classList.contains('on'))?.firstElementChild.getAttribute('width')); }
// the placed file
const { placedSheet, firstPlaces, overlaps, placedBoxes } = await import(pathToFileURL(pub + 'core/arrange.js').href);
const sh = [{ name: 'a', preview: { Wmm: 100, Hmm: 50, cut: 'M0 0L100 0L100 50L0 50Z', eng: '', score: '' } }, { name: 'b', preview: { Wmm: 100, Hmm: 50, cut: 'M0 0L100 0L100 50L0 50Z', eng: '', score: '' } }];
const pl = firstPlaces(sh, 300, 300); const f = placedSheet(sh, pl);
if (!/width="201mm"/.test(f.svg)) fail('row file ' + f.svg.slice(0, 200)); else ok('two 100 mm pieces in a row make a 201 mm file');
pl.b = { x: 20, y: 120, r: 90 }; const f2 = placedSheet(sh, pl);
if (!/height="220mm"/.test(f2.svg) || !/M70 120/.test(f2.preview.cut)) fail('moved and turned: ' + f2.svg.slice(f2.svg.indexOf('width'), f2.svg.indexOf('width') + 40) + ' ' + f2.preview.cut.slice(40, 120)); else ok('moved and turned piece lands where placed');
if (overlaps(placedBoxes(sh, { a: { x: 0, y: 0, r: 0 }, b: { x: 50, y: 10, r: 0 } })).length !== 1) fail('overlap not found'); else ok('pieces on each other are found');
$('#pieceMode').value = ''; $('#pieceMode').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
if (!$('#arrBar').hidden) fail('place bar still shows'); else ok('one piece again: place bar hidden');
console.log(bad ? `pieces32: ${bad} problems` : 'pieces32: all good', errs.filter(e => !/scrollIntoView|getScreenCTM/.test(e)).slice(0, 5));
process.exit(bad ? 1 : 0);
