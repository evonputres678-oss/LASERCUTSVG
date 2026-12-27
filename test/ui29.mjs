import { fileURLToPath, pathToFileURL } from 'node:url';
// Round 29 screen checks: ready-design filters and facts, About this design, Pieces, Steps (undo history), languages.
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
const idle = async () => { await wait(300); for (let k = 0; k < 200 && !$('#busy').hidden; k++) await wait(100); await wait(400); };
// ready designs: facts under each picture, a filter and an order
$('#openGallery').click(); await wait(300);
[...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === 'luna').click(); await wait(600);
const tiles = () => w.document.querySelectorAll('#galBody .gtile').length;
const all = tiles(); if (all !== 10) fail('luna tiles ' + all); else ok('luna section has 10 designs');
if (!w.document.querySelector('#galBody .gtile .gmeta')) fail('no facts under the pictures'); else ok('facts: ' + w.document.querySelector('#galBody .gtile .gmeta').textContent);
w.document.querySelector('#galBody [data-gf="one"]').click(); await wait(100);
const one = tiles(); if (!(one > 0 && one < all)) fail('one-piece filter ' + one); else ok(`one piece filter: ${one} of ${all}`);
w.document.querySelector('#galBody [data-gf="one"]').click(); await wait(100);
const so = $('#galSort'); so.value = 'quick'; so.dispatchEvent(new w.Event('change')); await wait(100); ok('sorted quickest first: ' + w.document.querySelector('#galBody .gtile span').textContent);
so.value = ''; so.dispatchEvent(new w.Event('change'));
// open the rose: the About box shows
w.document.querySelector('#galBody .gtile[data-id="ln-rose"]').click(); await idle();
const ab = $('#aboutLine'); if (!ab || ab.hidden) fail('About this design hidden'); else ok('about: ' + ab.textContent.replace(/\s+/g, ' ').slice(0, 160));
// change the size, then the Steps list can take it back
$('#lnSize').value = '300'; $('#lnSize').dispatchEvent(new w.Event('input', { bubbles: true })); await wait(900); await idle();
if ($('#histMenu').hidden) fail('steps menu hidden'); else ok('steps: ' + $('#histList').textContent.replace(/\s+/g, ' ').slice(0, 160));
const back = w.document.querySelector('#histList [data-hstep="origin"]') || w.document.querySelector('#histList [data-hstep]');
if (!back) fail('no step to go back to'); else { back.click(); await idle(); if ($('#lnSize').value !== '220') fail('size not back: ' + $('#lnSize').value); else ok('back to 220 mm'); }
// two pieces with jigsaw joints on a name design
$('#project').value = 'luna'; $('#lnKind').value = 'clock'; $('#lnKind').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
const before = $('#stats').textContent;
$('#pieceMode').value = 'two-puzzle'; $('#pieceMode').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
const after = $('#stats').textContent; if (!/sheets/.test(after)) fail('two pieces: ' + after); else ok('two pieces: ' + after.replace(/\s+/g, ' '));
$('#pieceMode').value = ''; $('#pieceMode').dispatchEvent(new w.Event('change', { bubbles: true })); await idle();
// languages: Kurdish and Turkish buttons
for (const l of ['ku', 'tr']) { w.document.querySelector(`[data-lang="${l}"]`).click(); await wait(800); ok(`${l}: dir=${w.document.documentElement.dir} search="${$('#qSearch')?.placeholder || ''}"`); }
w.document.querySelector('[data-lang="en"]').click(); await wait(300);
console.log(bad ? `ui29: ${bad} problems` : 'ui29: all good', errs.slice(0, 5));
process.exit(bad ? 1 : 0);
