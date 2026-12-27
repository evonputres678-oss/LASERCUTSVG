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
for (const id of ['hk-door', 'ln-clock', 'hk-board']) {
  await open(id);
  const btn = $('#editParts'); if (btn.disabled) { fail(id + ': Edit parts is off'); continue; }
  btn.click(); await idle();
  if ($('#peBar').hidden) { fail(id + ': edit bar not shown; toast: ' + ($('#toast')?.textContent || '') + ' errs ' + errs.slice(-2).join(' / ')); continue; }
  const gs = [...w.document.querySelectorAll('#preview > svg [data-i]')];
  ok(`${id}: ${gs.length} parts drawn, ${$('#peMsg').textContent}`);
  // tap the middle of the first engraved part and drag it 20 mm right
  const eg = gs.find(g => /^eng/.test(g.dataset.i)) || gs[0];
  const d = eg.querySelector('path').getAttribute('d'), m = d.match(/-?\d+\.?\d*/g).map(Number), x = m[0], y = m[1];
  // pick by the box of the part
  const xs = m.filter((v, i) => i % 2 === 0), ys = m.filter((v, i) => i % 2 === 1), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  ptr('pointerdown', cx, cy); ptr('pointermove', cx + 10, cy); ptr('pointermove', cx + 20, cy); ptr('pointerup', cx + 20, cy);
  await wait(200);
  const picked = $('#peMsg').textContent;
  if (!/picked/.test(picked)) fail(id + ': tap did not pick a part: ' + picked); else ok(id + ': ' + picked);
  const g2 = [...w.document.querySelectorAll('#preview > svg [data-i]')].find(g => /matrix\(1 0 0 1 20(\.\d+)? 0\)/.test(g.getAttribute('transform')));
  const tf = g2?.getAttribute('transform') || 'none moved'; eg.dataset.i = g2?.dataset.i || eg.dataset.i; const movedId = g2?.dataset.i;
  if (!/matrix\(1 0 0 1 20(\.\d+)? 0\)/.test(tf)) fail(id + ': part did not move 20 mm: ' + tf); else ok(id + ': moved ' + tf);
  // turn, bigger, flip, copy, whole word, then delete and undo
  $('#peWord').click(); await wait(50); ok(id + ' whole word: ' + $('#peMsg').textContent);
  $('#peRight').click(); $('#peBig').click(); $('#peFlip').click(); await wait(50);
  const n0 = w.document.querySelectorAll('#preview > svg [data-i]').length;
  $('#peCopy').click(); await wait(50);
  const n1 = w.document.querySelectorAll('#preview > svg [data-i]').length;
  if (n1 <= n0) fail(`${id}: copy did not add parts ${n0} -> ${n1}`); else ok(`${id}: copy ${n0} -> ${n1}`);
  $('#peDel').click(); await wait(50);
  const n2 = w.document.querySelectorAll('#preview > svg [data-i]').length;
  if (n2 >= n1) fail(`${id}: delete did not remove ${n1} -> ${n2}`); else ok(`${id}: delete ${n1} -> ${n2}`);
  $('#peUndo').click(); await wait(50);
  if (w.document.querySelectorAll('#preview > svg [data-i]').length !== n1) fail(id + ': undo did not bring the copy back'); else ok(id + ': undo works');
  $('#peDone').click(); await idle();
  if (!$('#peBar').hidden) fail(id + ': bar still shown after Done');
  // the file has the changes
  const st = $('#stats').textContent;
  const res = w.__lsmState?.() ;
  ok(id + ': after Done ' + st.slice(0, 80));
  // open again: changes are still there
  $('#editParts').click(); await idle();
  const tf3 = [...w.document.querySelectorAll('#preview > svg [data-i]')].find(g => g.dataset.i === movedId)?.getAttribute('transform') || '';
  if (/matrix\(1 0 0 1 0 0\)/.test(tf3)) fail(id + ': changes lost when opening again'); else ok(id + ': changes kept: ' + tf3);
  $('#peReset').click(); await wait(50);
  const tf4 = [...w.document.querySelectorAll('#preview > svg [data-i]')].find(g => g.dataset.i === movedId)?.getAttribute('transform') || '';
  if (!/matrix\(1 0 0 1 0 0\)/.test(tf4)) fail(id + ': Put all back did not: ' + tf4); else ok(id + ': put all back');
  $('#peDone').click(); await idle();
}
console.log(bad ? `editparts34: ${bad} problems` : 'editparts34: all good', errs.filter(e => !/scrollIntoView/.test(e)).slice(0, 5));
process.exit(bad ? 1 : 0);
