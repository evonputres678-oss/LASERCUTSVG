// Round 37: the free files inside every section (Pick by picture, picture lists, start screen) and fonts in every section.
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

// 1. start screen: a Free shapes category with all 936, free cards inside the matching sections, and in search
for (let k = 0; k < 60 && !$$('#showcase [data-shcat="g:free"]').length; k++) await wait(100);
const freeCat = $('#showcase [data-shcat="g:free"]');
ok(freeCat && /936/.test(freeCat.textContent), 'start screen Free shapes category: ' + freeCat?.textContent);
freeCat.click(); for (let k = 0; k < 80 && !$('#showcase .shfx'); k++) await wait(100);
ok($$('#showcase .shfx').length === 24 && /of 936/.test($('#showcase .shcount').textContent), 'free cards, page 1: ' + $('#showcase .shcount').textContent);
const faithBtn = $('#showcase [data-shcat="g:faith"]'); const faithN = +faithBtn.querySelector('em').textContent;
faithBtn.click(); await wait(200);
const pages = Math.ceil(faithN / 24); if (pages > 1) { $(`#showcase [data-shpage="${pages}"]`)?.click(); await wait(200); }
ok($$('#showcase .shfx').length > 0, `faith section shows free faith shapes (count ${faithN})`);
$('#showcase #shQ').value = 'dove'; $('#showcase #shQ').dispatchEvent(new w.Event('input')); await wait(600);
ok($$('#showcase .shfx').some(c => /dove/i.test(c.textContent)), 'start screen search finds free doves');
// Make it: the free shape becomes the design
const fxId = $('#showcase .shfx [data-shfx]').dataset.shfx; $('#showcase .shfx .shopen').click(); await idle();
ok($('#motif').value === 'free:' + fxId && /mm/.test($('#stats').textContent), 'start screen Make it opens the free shape: ' + $('#motif').value);

// 2. Pick by picture in a project's shape list shows the free files and puts the picked one on the project
await project('ornament');
const pick = $('#ornMotif').nextElementSibling; ok(pick?.classList.contains('pick'), 'ornament picture list has Pick by picture');
pick.click(); await wait(50);
ok(!!$('#dlgTabs [data-g="fx"]'), 'Free files tab in the shape window');
$('#dlgTabs [data-g="fx"]').click(); for (let k = 0; k < 60 && !$('#libFxTiles [data-fxk]'); k++) await wait(100);
ok($$('#libFxTiles [data-fxk]').length === 150, 'free tiles shown: ' + $$('#libFxTiles [data-fxk]').length);
$('#libFxQ').value = 'snowman'; $('#libFxQ').dispatchEvent(new w.Event('input')); await wait(50);
const snow = $('#libFxTiles [data-fxk]'); ok(!!snow, 'search snowman in the shape window: ' + $('#libFxCount').textContent);
const before = svgText(); snow.click(); await idle();
ok($('#ornMotif').value === 'free:' + snow.dataset.fxk && svgText() !== before && svgText().length > 500, 'ornament now has the free snowman: ' + $('#ornMotif').value);
// the free shape is now in every other shape list too
ok([...$('#tisMotif').options].some(o => o.value === 'free:' + snow.dataset.fxk), 'tissue box picture list has it too');

// 3. the picture lists of single makes take free shapes: night light, dream catcher, ornament, desk stand
const one = async (proj, kindId, kind, listId) => {
  await project(proj); if (kindId) { setv(kindId, kind); await idle(); }
  const sel = $('#' + listId); ok(sel.nextElementSibling?.classList.contains('pick'), listId + ' has Pick by picture');
  const b0 = svgText();
  sel.nextElementSibling.click(); await wait(50); $('#dlgTabs [data-g="fx"]').click(); await wait(100);
  $('#libFxQ').value = 'cat'; $('#libFxQ').dispatchEvent(new w.Event('input')); await wait(30);
  const t = $('#libFxTiles [data-fxk]'); t.click(); await idle();
  ok(sel.value === 'free:' + t.dataset.fxk && svgText() !== b0 && !$('#preview .empty'), `${proj}/${kind}: free shape drawn (${sel.value})`);
};
await one('makers', 'mkKind', 'nightlight', 'mkPic');
await one('games', 'gmKind', 'dreamcatcher', 'gmPic');
await one('xmas6', 'x6Kind', 'village', 'x6Pic');
await one('office', 'ofDesign', 'nameplate', 'ofDeco');

// 4. the Free designs window: Add keeps the words of the name design
$('.tab[data-src="text"]').click(); await wait(50); if (!$('#lines .ltext')) { $('#addLine').click(); await wait(30); }
w.document.querySelector('#lines .ltext').value = 'Saleem'; w.document.querySelector('#lines .ltext').dispatchEvent(new w.Event('input', { bubbles: true }));
$('#quick [data-free]').click(); for (let k = 0; k < 60 && !$('#fxGrid [data-fxadd]'); k++) await wait(100);
const addId = $('#fxGrid [data-fxadd]').dataset.fxadd; $('#fxGrid [data-fxadd]').click(); await idle();
ok($('#motif').value === 'free:' + addId && $('#lines .ltext')?.value === 'Saleem', 'Add puts the shape beside the words: ' + $('#motif').value);

// 5. fonts in every section: the new font lists change the drawing
const fontChanges = async (proj, setup, fontId, alt) => {
  await project(proj); for (const [k, v] of setup) { const el = w.document.getElementById(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); }
  await idle(); const a = svgText();
  setv(fontId, alt); await idle(); const b = svgText();
  ok(a && b && a !== b, `${proj}: ${fontId} changes the drawing`);
};
await fontChanges('birth', [['birthName', 'Sally'], ['birthDate', '2015-04-12'], ['birthLine', 'Happy birthday']], 'birthFont2', 'pacifico');
await fontChanges('birth', [], 'birthLineFont', 'cinzel');
await fontChanges('starsign', [['starName', 'Saleem'], ['starShowName', true]], 'starFont', 'cinzel');
await fontChanges('starsign', [], 'starFont2', 'pacifico');
await fontChanges('tags', [['tagNames', 'Sally\nSireen'], ['tagLine2', 'Christmas 2026']], 'tagFont2', 'lobster');
// Arabic words in the extra line get a font that has Arabic letters
await project('birth'); { const el = $('#birthLine'); el.value = 'عيد ميلاد سعيد'; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); } await idle();
ok(/Arab/.test((await import(pathToFileURL(pub + 'core/text.js').href)).FONTS[$('#birthLineFont').value]?.script || ''), 'Arabic extra line switches to an Arabic font: ' + $('#birthLineFont').value);

console.log(errs.length ? errs.join('\n') : 'no page errors');
console.log(bad || errs.length ? `freein37: ${bad} failed` : 'freein37: all good');
process.exit(bad || errs.length ? 1 : 0);
