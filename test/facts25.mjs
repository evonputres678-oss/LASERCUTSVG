// Round 25: size in mm and cm, starting laser settings, WhatsApp order link, My recent designs.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const pub = fileURLToPath(new URL('../public/', import.meta.url));
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html.replace(/<script[^>]*app\.js[^>]*><\/script>/, ''), { url: 'http://localhost/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'Node', 'HTMLElement', 'Image', 'Blob', 'URL', 'navigator', 'getComputedStyle', 'DOMParser', 'XMLSerializer', 'File'])
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => { const s = String(u);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
  return realFetch(u, o); };
w.fetch = globalThis.fetch;
const saved = [];
w.URL.createObjectURL = b => { saved.push(b); return 'blob:x'; }; w.URL.revokeObjectURL = () => {}; if (globalThis.URL !== w.URL) globalThis.URL.revokeObjectURL ??= () => {};
w.HTMLAnchorElement.prototype.click = function () { saved.push(this.download); };
const errs = []; w.addEventListener('error', e => errs.push(e.message));
process.on('unhandledRejection', e => errs.push('rej ' + e.stack));
const origErr = console.error; console.error = (...a) => errs.push(a.map(String).join(' ').slice(0, 300));
await import(pathToFileURL(pub + 'app.js').href);
const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
await wait(3000);
const ok = (c, m) => { if (!c) errs.push('FAIL ' + m); else console.log('ok', m); };
$('#openGallery').click(); await wait(30);
[...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === 'love').click(); await wait(20);
w.document.querySelector('#galBody .gtile[data-id="lv-heartnames"]').click();
await wait(600);
for (let k = 0; k < 100 && !$('#busy').hidden; k++) await wait(100);
await wait(300);
ok(!$('#dlSize').hidden && /mm/.test($('#dlSize').textContent) && /cm/.test($('#dlSize').textContent), 'size in mm and cm: ' + $('#dlSize').textContent);
ok(!$('#setLine').hidden && /Cut \d+ mm\/min/.test($('#setLine').textContent) && /Wood 3 mm/.test($('#setLine').textContent), 'starting settings: ' + $('#setLine').textContent.slice(0, 140));
const wa = $('#waLine a').href;
ok(wa.startsWith('https://wa.me/9647507816500?text=') && /order a custom laser design/.test(decodeURIComponent(wa)), 'WhatsApp link with the design: ' + decodeURIComponent(wa).slice(30));
$('#download').click(); await wait(4000);
ok((w.sessionStorage.getItem('laser-recent-mine') || '').includes('vals'), 'recent design kept for the visit');
ok(w.localStorage.length === 0, 'nothing in localStorage');
const errs2 = errs.filter(e => !/Could not load|fetch failed|ECONNREFUSED|getContext|Not implemented/.test(e));
if (errs2.length) { console.log(errs2.join('\n')); process.exit(1); }
console.log('facts25: all good'); process.exit(0);
