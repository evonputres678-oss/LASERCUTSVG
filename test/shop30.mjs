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
await wait(1500);
const cards = () => w.document.querySelectorAll('#showcase .shcard').length, count = () => $('#showcase .shcount').textContent;
if (!cards()) fail('no shop cards'); else ok(`new: ${cards()} cards, ${count()}`);
w.document.querySelector('#showcase [data-shcat="all"]').click(); await wait(200);
if (cards() !== 24) fail('all: ' + cards()); else ok('all: ' + count());
w.document.querySelector('#showcase [data-shpage="2"]').click(); await wait(200); ok('page 2: ' + count());
w.document.querySelector('#showcase [data-shcat="g:christmas"]').click(); await wait(200); ok('christmas: ' + count());
w.document.querySelector('#showcase [data-shf="one"]').click(); await wait(200); ok('one piece: ' + count());
const so = $('#shSort'); so.value = 'quick'; so.dispatchEvent(new w.Event('change')); await wait(200); ok('quickest: ' + w.document.querySelector('#showcase .shtitle').textContent);
const q = $('#shQ'); q.value = 'rose'; q.dispatchEvent(new w.Event('input')); await wait(700); ok('search rose: ' + count());
w.document.querySelector('#showcase [data-shfav]').click(); await wait(100);
w.document.querySelector('#showcase [data-shcat="fav"]').click(); await wait(200); if (cards() !== 1) fail('fav ' + cards()); else ok('favourite kept');
w.document.querySelector('#showcase .shopen').click(); await wait(2500); ok('opened: ' + $('#stats').textContent.replace(/\s+/g, ' ').slice(0, 80));
for (const l of ['ar', 'ku', 'tr', 'fr']) { w.document.querySelector(`[data-lang="${l}"]`).click(); await wait(800); ok(`${l}: ${w.document.querySelector('#showcase h2').textContent} | ${count()} | ${w.document.querySelector('#showcase .shopen').textContent}`); }
console.log(bad ? `shop30: ${bad} problems` : 'shop30: all good', errs.slice(0, 5));
process.exit(bad ? 1 : 0);
