import { fileURLToPath, pathToFileURL } from 'node:url';
// Writes public/gallery/meta.json: size, parts, sheets, what the laser does, job time and level of every ready design.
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
for (const k of ['window','document','localStorage','sessionStorage','Node','HTMLElement','Image','Blob','URL','navigator','getComputedStyle','DOMParser','XMLSerializer','File'])
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => { const s = String(u);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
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
const meta = {};
let n = 0, bad = [], idx = -1;
const [shard, shards] = (process.env.SHARD || '0/1').split('/').map(Number);
for (const sec of GALLERY) for (const it of sec.items) {
  if (only && !it.id.startsWith(only) && sec.id !== only) continue;
  if (++idx % shards !== shard) continue;
  if (process.env.SKIP_DONE && existsSync(outDir + it.id + '.png')) continue;
  $('#openGallery').click(); await wait(20);
  [...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === sec.id).click(); await wait(10);
  const before = $('#stats').textContent;
  w.document.querySelector(`#galBody .gtile[data-id="${it.id}"]`).click();
  await wait(120);
  for (let k = 0; k < 40 && $('#stats').textContent === before && $('#busy').hidden; k++) await wait(50);
  for (let k = 0; k < 200 && !$('#busy').hidden; k++) await wait(100);
  await wait(100);
  const d = globalThis.__designInfo?.();
  if (!d) { bad.push(it.id); continue; }
  meta[it.id] = [d.w, d.h, d.parts, d.sheets, (d.cut ? 'c' : '') + (d.eng ? 'e' : '') + (d.score ? 's' : '') + (d.photo ? 'p' : ''), d.secs, d.level];
  n++; if (n % 50 === 0) console.log(n, it.id);
}
await writeFile(process.env.OUT || pub + 'gallery/meta.json', JSON.stringify(meta));
console.log('made', n, 'missing', bad, 'errors', errs.slice(0, 10));
process.exit(0);
