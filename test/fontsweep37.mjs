// Round 37: every font list of every project: picking another font must change the drawing (lists of empty words are named).
// Needs: npm i jsdom (or set JSDOM to its entry file). Usage: JSDOM=... node test/freein37.mjs
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html.replace(/<script[^>]*app\.js[^>]*><\/script>/, ''), { url: 'http://localhost/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'Node', 'HTMLElement', 'Image', 'Blob', 'URL', 'navigator', 'getComputedStyle', 'DOMParser', 'XMLSerializer', 'File', 'Event', 'CustomEvent'])
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
globalThis.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); globalThis.cancelAnimationFrame = h => clearTimeout(h);
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => { const s = String(u);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
  { const mm = s.match(/(?:^|\/)(i18n\/\w+\.json|gallery\/meta\.json|free\/pack\.json|free\/meta\.json)$/); if (mm) return new Response(await readFile(pub + mm[1])); }
  return realFetch(u, o); };
w.fetch = globalThis.fetch;
w.HTMLElement.prototype.scrollIntoView = function () {};
w.SVGElement.prototype.getScreenCTM = function () { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; } }; };
w.SVGElement.prototype.createSVGPoint = function () { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; };
const errs = []; w.addEventListener('error', e => errs.push(e.message));
process.on('unhandledRejection', e => errs.push('rej ' + (e?.stack || e)));
console.error = (...a) => { const t = a.map(String).join(' '); if (!/scrollIntoView|getScreenCTM|createSVGPoint|Not implemented/.test(t)) errs.push(t.slice(0, 300)); };
await import(pathToFileURL(pub + 'app.js').href);
const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(3000);
let bad = 0; const ok = (c, m) => { if (c) console.log('ok', m); else { console.log('FAIL', m); bad++; } };
const idle = async () => { await wait(250); for (let k = 0; k < 400 && !$('#busy').hidden; k++) await wait(50); await wait(900); for (let k = 0; k < 400 && !$('#busy').hidden; k++) await wait(50); await wait(200); };
const svgText = () => $('#preview > svg')?.outerHTML || '';
const setv = (id, v) => { const el = w.document.getElementById(id); el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
const project = async p => { $('.tab[data-src="project"]').click(); setv('project', p); await idle(); };


// every project: each font list that shows, switched to another font with the same letters, must change the drawing
const { FONTS } = await import(pathToFileURL(pub + 'core/text.js').href);
const only = process.argv[2] || '';
const projs = [...$('#project').options].map(o => o.value).filter(v => v && (!only || only.split(',').includes(v)));
const quiet = []; let tried = 0;
const ALT = { Latn: ['pacifico', 'cinzel'], Arab: ['lalezar', 'amiri'], Syrc: ['syrE', 'syriac'] };
$('.tab[data-src="project"]').click();
for (const p of projs) {
  setv('project', p); await idle();
  const sels = $$('#panel select.font-list').filter(el => !el.closest('[hidden]'));
  for (const sel of sels) {
    const cur = sel.value, sc = FONTS[cur]?.script || 'Latn';
    const alt = (ALT[sc] || ALT.Latn).find(k => k !== cur && FONTS[k]);
    const a = svgText(); setv(sel.id, alt); await idle(); const b = svgText(); tried++;
    if (a === b) quiet.push(`${p}:${sel.id} (${cur} -> ${alt})`);
    setv(sel.id, cur); await idle();
  }
  console.log(p, sels.length, 'font lists');
}
console.log('tried', tried, 'font lists; no change in', quiet.length);
console.log(quiet.join('\n'));
console.log(errs.slice(0, 10).join('\n'));
process.exit(0);
