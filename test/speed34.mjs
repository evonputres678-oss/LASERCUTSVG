import { fileURLToPath, pathToFileURL } from 'node:url';
// Round 34: how long a design takes to make again after a change (words, font, size, letters, pieces).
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
const busyWait = async () => { const t0 = performance.now(); await wait(20); for (let k = 0; k < 3000 && (!$('#busy').hidden); k++) await wait(10); return performance.now() - t0; };
// time from the change until the design is drawn at full quality (the quick first look and the sharp pass)
async function timeIt(label, act) {
  const t0 = performance.now(); act();
  let first = 0; const svg0 = $('#preview').innerHTML;
  for (let k = 0; k < 6000; k++) { await wait(5); if (!first && $('#preview').innerHTML !== svg0) first = performance.now() - t0; if (first && $('#busy').hidden && performance.now() - t0 > first + 900) break; }
  // wait for the sharp pass to finish too
  let last = performance.now(), html = $('#preview').innerHTML;
  for (let k = 0; k < 600; k++) { await wait(10); if ($('#preview').innerHTML !== html) { html = $('#preview').innerHTML; last = performance.now(); } if (performance.now() - last > 1200 && $('#busy').hidden) break; }
  const full = last - t0;
  console.log(`${label.padEnd(34)} first look ${String(Math.round(first)).padStart(5)} ms   full ${String(Math.round(full)).padStart(5)} ms`);
  return { first, full };
}
const set = (id, v, ev = 'input') => { const e = $('#' + id); e.value = v; e.dispatchEvent(new w.Event(ev, { bubbles: true })); };
w.document.querySelector('[data-src=text]').click(); await idle();
const lt = () => w.document.querySelectorAll('#lines .ltext');
await timeIt('name: type a word', () => { const e = lt()[1]; e.value = 'Alqosh Duhok'; e.dispatchEvent(new w.Event('input', { bubbles: true })); });
await timeIt('name: width 120 -> 200 mm', () => set('width', '200'));
await timeIt('name: letters bold', () => set('letterStyle', 'bold', 'change'));
await timeIt('name: one piece', () => set('pieceMode', 'one', 'change'));
await timeIt('name: two pieces, jigsaw', () => set('pieceMode', 'two-puzzle', 'change'));
await timeIt('name: back to as designed', () => set('pieceMode', '', 'change'));
await timeIt('name: cut-out', () => w.document.querySelector('[data-mode=cutout]')?.click());
await open('hk-door');
await timeIt('door hanger: change the name', () => set('hkLine1', 'Saleem Andraws'));
await timeIt('door hanger: width', () => set('width', '140'));
await open('ln-clock');
await timeIt('ornate clock: change the name', () => set('lnLine1', 'Saleem'));
await timeIt('ornate clock: two pieces', () => set('pieceMode', 'two-puzzle', 'change'));
console.log('errors', errs.filter(e => !/scrollIntoView/.test(e)).slice(0, 3));
process.exit(0);
