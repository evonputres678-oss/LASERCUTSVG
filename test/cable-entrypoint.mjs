// Verify the expanded ready-design collection; regenerate its original thumbnails
// and job metadata through the actual editor, without a Cloudflare/AI call.
// Check: node test/cable-gallery.mjs
// Render: JSDOM=/path/to/jsdom/lib/api.js RESVG=/path/to/resvg/index.js \
//         node test/cable-gallery.mjs --render [output-directory]
// Parallel renders: set SHARD=0/4, 1/4 etc. and use distinct output directories.
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { GALLERY, STUDIO_IDS, FRESH_IDS } from '../public/core/gallery.js';

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const all = GALLERY.flatMap(sec => sec.items.map(it => ({ sec, it })));
const newItems = all.filter(({ it }) => it.id.startsWith("wg4-"));
assert.equal(new Set(all.map(({ it }) => it.id)).size, all.length, 'every gallery ID is unique');
assert.equal(newItems.length, 7);
assert.equal(new Set(newItems.map(({ it }) => JSON.stringify(it.set))).size, newItems.length, 'studio presets are distinct');
assert.ok(STUDIO_IDS.every((id, i) => FRESH_IDS[i] === id), 'studio designs lead the fresh collection');
const oldPresets = new Set(all.filter(({ it }) => !STUDIO_IDS.includes(it.id)).map(({ it }) => JSON.stringify(it.set)));
for (const { it } of newItems) {
  assert.ok(it.title?.trim() && it.set.project, it.id + ': title and project required');
  assert.ok(!oldPresets.has(JSON.stringify(it.set)), it.id + ': duplicate of an old preset');
}

if (!process.argv.includes('--render')) {
  const meta = JSON.parse(await readFile(pub + 'gallery/meta.json', 'utf8'));
  for (const { it } of newItems) {
    const m = meta[it.id];
    assert.ok(m && m.length === 7, it.id + ': job metadata required');
    assert.ok(m.slice(0, 4).every(n => Number.isFinite(n) && n > 0), it.id + ': positive dimensions, parts and sheets required');
    assert.ok(typeof m[4] === 'string' && /[cesp]/.test(m[4]), it.id + ': operations required');
    assert.ok(Number.isFinite(m[5]) && m[5] >= 0, it.id + ': valid duration required');
    assert.ok(['easy', 'medium', 'more'].includes(m[6]), it.id + ': valid difficulty required');
    const png = await readFile(pub + 'gallery/' + it.id + '.png');
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', it.id + ': valid PNG required');
    assert.equal(png.readUInt32BE(16), 240, it.id + ': 240px thumbnail width required');
    assert.ok(png.readUInt32BE(20) > 0, it.id + ': positive height required');
  }
  console.log('Verified', newItems.length, 'studio designs in', all.length, 'total designs (presets, metadata and PNG thumbnails).');
  process.exit(0);
}

const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const { Resvg } = await import(process.env.RESVG || '@resvg/resvg-js');
const [shard, shards] = (process.env.SHARD || '0/1').split('/').map(Number);
assert.ok(Number.isInteger(shard) && Number.isInteger(shards) && shard >= 0 && shard < shards);
const output = (process.argv[3] || fileURLToPath(new URL('./out/cable-gallery', import.meta.url))).replace(/\/$/, '') + '/';
await mkdir(output, { recursive: true });
const html = await readFile(pub + 'index.html', 'utf8');
const dom = new JSDOM(html.replace(/<script[^>]*app\.js[^>]*><\/script>/, ''), { url: 'http://localhost/', pretendToBeVisual: true });
const w = dom.window;
for (const k of ['window', 'document', 'localStorage', 'sessionStorage', 'Node', 'HTMLElement', 'Image', 'Blob', 'URL', 'navigator', 'getComputedStyle', 'DOMParser', 'XMLSerializer', 'File', 'Event', 'CustomEvent']) {
  try { globalThis[k] = k === 'window' ? w : w[k]; } catch {}
}
w.HTMLElement.prototype.scrollIntoView = function () {};
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
globalThis.addEventListener = w.addEventListener.bind(w);
globalThis.removeEventListener = w.removeEventListener.bind(w);
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  const s = String(url);
  if (s.includes('/api/health')) return new Response('{"ok":true,"ai":false,"google":null}');
  if (s.startsWith('file:')) return new Response(await readFile(fileURLToPath(s)));
  const local = s.match(/(?:^|\/)(i18n\/\w+\.json|gallery\/meta\.json|free\/meta\.json)$/);
  if (local) return new Response(await readFile(pub + local[1]));
  return realFetch(url, opts);
};
w.fetch = globalThis.fetch;
const errs = [];
w.addEventListener('error', e => errs.push(e.message));
process.on('unhandledRejection', e => errs.push(String(e?.stack || e)));
const printErr = console.error;
console.error = (...a) => errs.push(a.map(String).join(' ').slice(0, 500));
await import(pathToFileURL(pub + 'app.js').href);
const $ = s => w.document.querySelector(s);
const delay = ms => new Promise(r => setTimeout(r, ms));
async function ready() {
  const end = Date.now() + 60000;
  // Full-quality refinement starts after 700ms; allow it to complete too.
  await delay(1100);
  while ((!$('#busy').hidden || $('#preview').getAttribute('aria-busy') === 'true') && Date.now() < end) await delay(100);
  assert.ok($('#busy').hidden, 'build timed out');
}
await ready();
$('#viewSeg button[data-view="final"]').click();
const meta = {}, warnings = {};
const selected = newItems.filter((_, i) => i % shards === shard);
for (const { sec, it } of selected) {
  $('#openGallery').click();
  await delay(10);
  const tab = [...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === sec.id);
  assert.ok(tab, 'missing gallery tab: ' + sec.id); tab.click();
  const card = w.document.querySelector('#galBody .gtile[data-id="' + it.id + '"]');
  assert.ok(card, 'missing gallery card: ' + it.id); card.click();
  await ready();
  assert.equal($('#project').value, it.set.project, it.id + ': incorrect project');
  const d = globalThis.__designInfo?.();
  assert.ok(d && d.w > 0 && d.h > 0 && d.parts > 0 && d.sheets > 0, it.id + ': no generated design');
  const svg = $('#preview svg');
  assert.ok(svg && !/NaN|Infinity/.test(svg.outerHTML), it.id + ': malformed finished drawing');
  const png = new Resvg(svg.outerHTML, { fitTo: { mode: 'width', value: 240 }, font: { loadSystemFonts: true } }).render().asPng();
  await writeFile(output + it.id + '.png', png);
  meta[it.id] = [d.w, d.h, d.parts, d.sheets, (d.cut ? 'c' : '') + (d.eng ? 'e' : '') + (d.score ? 's' : '') + (d.photo ? 'p' : ''), d.secs, d.level];
  const warn = [...w.document.querySelectorAll('#warnings li:not(.note)')].map(x => x.textContent);
  if (warn.length) warnings[it.id] = warn;
  console.log(it.id, JSON.stringify(meta[it.id]), warn.length ? 'WARN ' + warn.join(' / ') : '');
}
// Exercise shape choice, form bounds, user names and all locales in the real DOM.
const set = (id,val,kind='change') => { const el=$('#'+id); el.value=String(val); el.dispatchEvent(new w.Event(kind,{bubbles:true})); };
set('wkKind','cablekit'); await ready();
assert.equal($('#wkCount').min,'3');
assert.equal($('#wkCount').max,'8');
assert.equal($('#wkSize').min,'3');
assert.equal($('#wkSize').max,'12');
for(const id of ['wkShape','wkLine1','wkLine2','wkList','wkCount','wkSize','wkFont2'])assert.ok(!$('#'+id).closest('label').hidden,id+' visible for cable kit');
set('wkShape','cabletags');set('wkCount',3,'input');set('wkList','Camera, Audio\nUSB','input');await ready();
assert.equal(globalThis.__designInfo().parts,3,'tags-only has three tags');
set('wkShape','cabledesk');await ready();assert.equal(globalThis.__designInfo().parts,5,'desk has comb, base, three tags');
set('wkShape','cablewall');await ready();assert.equal(globalThis.__designInfo().parts,4,'wall has comb and three tags');
const {setLang} = await import(pathToFileURL(pub+'core/i18n.js').href);
for(const lang of ['ar','ku','fr','tr']){
 await setLang(lang); await delay(100);
 assert.equal(w.document.documentElement.dir,['ar','ku'].includes(lang)?'rtl':'ltr');
 assert.notEqual($('#wkCountLab').textContent,'Cable positions (and matching tags)');
 assert.notEqual($('#wkSizeLab').textContent,'Largest cable diameter (mm)');
}
await setLang('en');
assert.equal($('#wkCountLab').textContent,'Cable positions (and matching tags)');
console.log('Editor cable style, bounds, conditional fields, user list and four translated locales passed.');
await writeFile(output + 'studio-meta.json', JSON.stringify(meta));
await writeFile(output + 'studio-warnings.json', JSON.stringify(warnings));
console.error = printErr;
assert.equal(errs.length, 0, errs.slice(0, 10).join('\n'));
console.log('Rendered', selected.length, 'studio designs; no browser errors.');
process.exit(0);
