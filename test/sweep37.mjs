import { fileURLToPath, pathToFileURL } from 'node:url';
// Round 34 sweep: open every ready design, note the time, the size, warnings, and any empty or failed design.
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
const { GALLERY } = await import(pathToFileURL(pub + 'core/gallery.js').href);
const [part, of] = (process.argv[2] || '0/1').split('/').map(Number);
const out = [];
let i = -1;
for (const sec of GALLERY.filter(s => s.id === (process.env.SEC || s.id))) for (const it of sec.items) {
  if (++i % of !== part) continue;
  const e0 = errs.length, t0 = performance.now();
  $('#openGallery').click(); await wait(20);
  [...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === sec.id)?.click(); await wait(10);
  const tile = w.document.querySelector(`#galBody .gtile[data-id="${it.id}"]`);
  if (!tile) { out.push({ id: it.id, sec: sec.id, err: 'no tile' }); continue; }
  tile.click(); await wait(300);
  for (let k = 0; k < 600 && !$('#busy').hidden; k++) await wait(50);
  await wait(900); for (let k = 0; k < 600 && !$('#busy').hidden; k++) await wait(50);
  const ms = Math.round(performance.now() - t0 - 1210);
  const svg = $('#preview > svg'), empty = $('#preview .empty')?.textContent?.trim() || '';
  const warn = [...w.document.querySelectorAll('#warnings li:not(.note)')].map(l => l.textContent.trim());
  const paths = svg ? svg.querySelectorAll('path').length : 0;
  if (svg && process.env.PNG) { const { Resvg } = await import(process.env.RESVG); const x = svg.outerHTML.replace(/<svg /, '<svg xmlns="http://www.w3.org/2000/svg" '); try { (await import('node:fs')).writeFileSync(`${process.env.PNG}/${it.id}.png`, new Resvg(x, { fitTo: { mode: 'width', value: 700 }, background: '#ffffff' }).render().asPng()); } catch (e) { console.log('png', it.id, e.message); } }
  out.push({ id: it.id, sec: sec.id, ms, stats: $('#stats').textContent.replace(/\s+/g, ' ').slice(0, 90), paths, empty: svg ? '' : empty.slice(0, 120), warn, errs: errs.slice(e0).filter(x => !/scrollIntoView|getScreenCTM|createSVGPoint/.test(x)).map(x => x.slice(0, 160)) });
}
(await import('node:fs')).writeFileSync(`/tmp/edt/sweep-${part}.json`, JSON.stringify(out));
console.log('done', part, out.length);
process.exit(0);
