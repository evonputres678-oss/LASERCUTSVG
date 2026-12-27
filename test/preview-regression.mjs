// Run: npm install --no-save jsdom ; node test/preview-regression.mjs
// A delayed in-process worker exercises the same app entry point, real geometry builders and export handler.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from '../public/core/pipeline.js';
import { finishProject } from '../public/core/projects.js';
const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window','document','localStorage','sessionStorage','Node','HTMLElement','Image','Blob','URL','navigator','getComputedStyle','DOMParser','XMLSerializer','File','Event','CustomEvent']) {
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
}
w.HTMLElement.prototype.scrollIntoView = () => {};
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const originalFetch = globalThis.fetch, requests = [];
globalThis.fetch = async (u, o) => {
  const s = String(u); requests.push(s);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
  const m = s.match(/(?:^|\/)(i18n\/\w+\.json|gallery\/meta\.json|free\/(?:meta|pack)\.json)$/);
  if (m) return new Response(await readFile(pub + m[1]));
  return originalFetch(u,o);
};
w.fetch = globalThis.fetch;
const downloads = [];
w.claude = { use: async () => ({ save: async d => downloads.push(d) }) };
let hold = false, releaseHeld = null, pending = 0;
globalThis.Worker = class {
  postMessage({ id, input, opts }) {
    pending++;
    const finish = () => {
      try {
        const res = input.kind === 'project' ? finishProject(input, opts) : build(input, opts);
        this.onmessage({ data: { id, res } });
      } catch (e) { this.onmessage({data:{id,error:String(e)}}); }
      finally { pending--; }
    };
    if (hold) { hold=false; releaseHeld=finish; }
    else setTimeout(finish, 35);
  }
  terminate() {}
};
const errors = [];
w.addEventListener('error', e => errors.push(e.message));
w.localStorage.setItem('laser-dashboard-mode', 'workshop');
w.localStorage.setItem('laser-svg-maker-v1', 'should be deleted');
w.localStorage.setItem('unrelated-app-data', 'keep this');
await import(pathToFileURL(pub + 'app.js').href);
assert.equal(w.localStorage.getItem('laser-dashboard-mode'), 'workshop');
assert.equal(w.localStorage.getItem('laser-svg-maker-v1'), null);
assert.equal(w.localStorage.getItem('unrelated-app-data'), 'keep this');
const $ = s => w.document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r,ms));
async function until(fn, label, ms=15000) {
  const end = Date.now()+ms;
  while (Date.now()<end) { if(fn()) return; await sleep(30); }
  assert.fail('Timed out: '+label);
}
const ready = () => $('#preview').getAttribute('aria-busy') === 'false' && !$('#download').disabled && pending === 0;
const settle = async () => { await until(ready,'preview ready'); await sleep(1000); await until(ready,'full quality ready'); };
await settle();
await until(()=>$('#showcase .shcard') && $('#showcase [data-shcat="featured"]'),'gallery');
assert.equal($('#showcase [data-shcat="featured"]').getAttribute('aria-pressed'),'true');
assert.ok(new Set([...w.document.querySelectorAll('.shgrid .shsec')].map(x=>x.textContent)).size >= 7);
assert.equal(requests.some(s=>s.includes('free/pack.json')),false,'must not fetch large free pack on home');
console.log('PASS featured gallery and lazy free library');
$('#showcase [data-shcat="g:faith"]').click();
const open = id => { const b=$(`#showcase [data-scid="${id}"]`); assert.ok(b,'template '+id); b.click(); };
open('pa-floral'); await settle();
assert.match($('#dlSize').textContent,/216\.3 × 316\.3 mm/);
assert.match($('#dlSum').textContent,/216\.3 × 316\.3 mm/);
$('#download').click(); await until(()=>downloads.length===1,'first SVG');
assert.ok(downloads[0].filename.startsWith('picture-art-'));
const first=downloads[0].data;
hold=true; open('pa-gothic');
assert.equal($('#preview').getAttribute('aria-busy'),'true');
assert.equal($('#download').disabled,true);
assert.equal($('#saveDxf').disabled,true);
assert.equal($('#savePdf').disabled,true);
assert.equal($('#savePdfAll').disabled,true);
assert.equal($('#stepsDl').disabled,true);
assert.equal($('#dlSize').hidden,true);
$('#download').click(); await sleep(60); assert.equal(downloads.length,1);
await until(()=>!!releaseHeld,'delayed second build');
open('pa-lighthouse'); releaseHeld();
assert.equal($('#preview').getAttribute('aria-busy'),'true','old worker must not commit');
assert.equal($('#download').disabled,true);
await settle();
assert.equal($('#preview').getAttribute('aria-busy'),'false');
assert.ok(!$('#dlSize').hidden);
assert.notEqual($('#dlSize').textContent,'216.3 × 316.3 mm');
$('#download').click(); await until(()=>downloads.length===2,'new SVG');
assert.ok(downloads[1].filename.includes('lighthouse'));
assert.notEqual(downloads[1].data,first);
assert.match(downloads[1].data,/<svg[^>]*width="400mm"[^>]*height="400mm"/);
console.log('PASS stale result rejected, export disabled until current preview, correct new SVG and filename');
$('#showcase [data-shcat="g:free"]').click();
await until(()=>requests.some(s=>s.includes('free/pack.json')),'free pack requested on demand');
await until(()=>$('#showcase .shfx'),'free shape rendered');
console.log('PASS free library still loads when requested');
assert.deepEqual(errors,[]);
dom.window.close();
console.log('preview-regression: all checks passed');
process.exit(0);
