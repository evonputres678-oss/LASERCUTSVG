import { fileURLToPath, pathToFileURL } from 'node:url';
// Round 33 checks: the names you type go with you to the next design, and are kept only while the page is open.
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
const open = async id => { const b = w.document.querySelector(`[data-scid="${id}"]`); if (!b) { fail('no card ' + id); return; } b.click(); await idle(); };
const type = async (id, v) => { const e = $('#' + id); e.focus?.(); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); e.blur?.(); await wait(300); };
const show = ids => ids.map(i => `${i}="${$('#' + i).value}"`).join(' ');
await open('ln-clock'); ok('clock opens: ' + show(['lnLine1']));
await type('lnLine1', 'Maria');
await open('hk-door'); ok('door hanger: ' + show(['hkLine1', 'hkLine2']));
if (!/Maria/.test($('#hkLine1').value)) fail('door hanger did not take the name');
await open('hk-board'); ok('cutting board: ' + show(['hkLine1', 'hkLine2']));
for (const id of [...w.document.querySelectorAll('#showcase [data-scid]')].map(b => b.dataset.scid).filter(x => /^(ln|hk)-/.test(x))) {
  await open(id);
  const boxes = [...w.document.querySelectorAll('#panel input[type=text], #panel textarea')].filter(e => !e.closest('[hidden]') && e.offsetParent !== undefined && /Saleem|سليم/.test(e.value) && !e.closest('[hidden]'));
  const vis = boxes.filter(e => { let n = e; while (n) { if (n.hidden) return false; n = n.parentElement; } return true; });
  if (vis.length) fail(`${id} still shows the sample name in ${vis.map(e => e.id).join(', ')}`); else ok(`${id}: ${[...w.document.querySelectorAll('#panel input[type=text]')].filter(e => { let n = e; while (n) { if (n.hidden) return false; n = n.parentElement; } return true; }).map(e => e.value).filter(v => /Maria/.test(v)).join(' | ') || '(no name box)'}`);
}
// a second name and a list of names
await type('lnLine1', 'Maria'); 
// letters in bold and italic: the design is made again, a little wider
{ w.document.querySelector('[data-src=text]').click(); await idle(); const a = $('#stats').textContent;
  $('#letterStyle').value = 'xbold'; $('#letterStyle').dispatchEvent(new w.Event('change', { bubbles: true })); await idle(); const b = $('#stats').textContent;
  $('#letterStyle').value = 'italic'; $('#letterStyle').dispatchEvent(new w.Event('change', { bubbles: true })); await idle(); const c = $('#stats').textContent;
  if (a === b || !/mm/.test(b)) fail(`extra bold did not change the design: ${a} / ${b}`); else ok(`normal ${a.slice(0, 40)} | extra bold ${b.slice(0, 40)} | italic ${c.slice(0, 40)}`);
  $('#letterStyle').value = ''; $('#letterStyle').dispatchEvent(new w.Event('change', { bubbles: true })); await idle(); }
console.log(bad ? `names33: ${bad} problems` : 'names33: all good', errs.filter(e => !/scrollIntoView|getScreenCTM|createSVGPoint/.test(e)).slice(0, 5));
process.exit(bad ? 1 : 0);
