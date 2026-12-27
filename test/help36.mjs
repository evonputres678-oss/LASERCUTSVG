import { fileURLToPath, pathToFileURL } from 'node:url';
// Round 34 checks: pick any part of a design, then move, turn, resize, flip, copy or delete it before saving.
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
// jsdom has no screen: one screen pixel is one mm
w.SVGElement.prototype.getScreenCTM = function () { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; } }; };
w.SVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; };
await import(pathToFileURL(pub + 'app.js').href);
const $ = s => w.document.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(3000);
let bad = 0; const fail = m => { console.log('FAIL', m); bad++; }, ok = m => console.log('ok', m);
const idle = async () => { await wait(300); for (let k = 0; k < 300 && !$('#busy').hidden; k++) await wait(100); await wait(1200); for (let k = 0; k < 300 && !$('#busy').hidden; k++) await wait(100); await wait(300); };
const open = async id => { const b = w.document.querySelector(`[data-scid="${id}"]`); if (!b) { fail('no card ' + id); return; } b.click(); await idle(); };
const ptr = (type, x, y, el) => { const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }); (el || $('#preview > svg')).dispatchEvent(e); };
const svgOut = async () => { let t = ''; const real = w.URL.createObjectURL; return t; };
const cutOf = () => (w.document.querySelector('#preview > svg')?.innerHTML.match(/stroke="#e00000"/g) || []).length;
await wait(500);
const hb = [...w.document.querySelectorAll('.helpbtn')].map(b => b.dataset.help);
console.log('help buttons', hb);
const allOk = ['shop', 'start', 'make', 'fine', 'stage'].every(k => hb.includes(k));
for (const k of ['shop', 'start', 'make', 'fine', 'stage']) {
  w.document.querySelector(`.helpbtn[data-help="${k}"]`).click(); await wait(30);
  const d = w.document.querySelector('#helpDlg');
  const n = d.querySelectorAll('.helpsteps li').length;
  console.log(k, d.hasAttribute('open'), $('#helpTitle').textContent, n);
  if (!d.hasAttribute('open') || n < 3) { console.log('help36: FAIL', k); process.exit(1); }
  $('#helpClose').click(); await wait(10);
}
console.log('shhow', w.document.querySelectorAll('.shhow li').length);
console.log(allOk ? 'help36: all good' : 'help36: FAIL buttons', errs.filter(e => !/scrollIntoView|getScreenCTM|createSVGPoint/.test(e)).slice(0, 3));
process.exit(allOk ? 0 : 1);
