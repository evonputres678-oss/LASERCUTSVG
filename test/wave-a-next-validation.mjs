// Verify the expanded ready-design collection; regenerate its original thumbnails
// and job metadata through the actual editor, without a Cloudflare/AI call.
// Check: node test/studio-gallery.mjs
// Render: JSDOM=/path/to/jsdom/lib/api.js RESVG=/path/to/resvg/index.js \
//         node test/studio-gallery.mjs --render [output-directory]
// Parallel renders: set SHARD=0/4, 1/4 etc. and use distinct output directories.
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { GALLERY, FRESH_IDS } from '../public/core/gallery.js';
import { WAVE_A_NEXT } from '../public/core/gallery-wave-a-next.js';
import { bboxOf } from '../public/core/text.js';
const STUDIO_IDS = WAVE_A_NEXT.map(row => row[2]);
const overrides = new Map(WAVE_A_NEXT.map(row => [row[2], row[4]]));

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const all = GALLERY.flatMap(sec => sec.items.map(it => ({ sec, it })));
const newItems = all.filter(({ it }) => STUDIO_IDS.includes(it.id));
assert.equal(new Set(all.map(({ it }) => it.id)).size, all.length, 'every gallery ID is unique');
assert.equal(newItems.length, STUDIO_IDS.length, 'all studio items are present');
assert.equal(new Set(newItems.map(({ it }) => JSON.stringify(it.set))).size, newItems.length, 'studio presets are distinct');
assert.ok(STUDIO_IDS.every(id => FRESH_IDS.includes(id)), 'studio designs lead the fresh collection');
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
  for (const lang of ['ar','ku','fr','tr']) {
    const titles = {...JSON.parse(await readFile(pub + 'i18n/' + lang + '.json', 'utf8')),...JSON.parse(await readFile(pub + 'i18n/' + lang + '_studio.json', 'utf8'))};
    assert.ok(newItems.every(({ it }) => typeof titles[it.title] === 'string' && titles[it.title].trim()), 'missing wave A next title translations: ' + lang);
  }
  console.log('Verified', newItems.length, 'wave A next designs in', all.length, 'total designs (presets, metadata, PNG thumbnails and title translations).');
  process.exit(0);
}

const { JSDOM } = await import(process.env.JSDOM || 'jsdom');
const { Resvg } = await import(process.env.RESVG || '@resvg/resvg-js');
const [shard, shards] = (process.env.SHARD || '0/1').split('/').map(Number);
assert.ok(Number.isInteger(shard) && Number.isInteger(shards) && shard >= 0 && shard < shards);
const output = (process.argv[3] || fileURLToPath(new URL('./out/studio-gallery', import.meta.url))).replace(/\/$/, '') + '/';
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
const downloads = [];
w.claude = { use: async () => ({ save: async data => downloads.push(data) }) };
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
const meta = {}, warnings = {}, exports = {};
async function getExport(selector, extension) {
  const start = downloads.length, button = $(selector);
  assert.ok(button && !button.disabled, selector + ' export not ready');
  button.click();
  const end = Date.now() + 60000;
  while (downloads.length === start && Date.now() < end) await delay(30);
  assert.equal(downloads.length, start + 1, selector + ': expected a single selected sheet file');
  const out = downloads[start]; assert.ok(out.filename.endsWith(extension), 'bad filename ' + out.filename);
  assert.ok(typeof out.data === 'string' && out.data.length > 150 && !/NaN|Infinity/.test(out.data), 'invalid ' + out.filename);
  // The save handler has finished writing this file; discard the captured data after inspection.
  downloads.length = 0;
  return out.data;
}
function xml(s, root) {
  const x = new w.DOMParser().parseFromString(s, 'application/xml');
  assert.equal(x.documentElement.localName, root);
  assert.ok(!x.querySelector('parsererror'), 'invalid XML for ' + root);
  return x.documentElement;
}
function verifySVG(s) {
  const root = xml(s, 'svg'), W = parseFloat(root.getAttribute('width')), H = parseFloat(root.getAttribute('height'));
  assert.match(root.getAttribute('width'), /^\d+(?:\.\d+)?mm$/);
  assert.match(root.getAttribute('height'), /^\d+(?:\.\d+)?mm$/);
  assert.ok(W > 0 && H > 0 && W <= 400.01 && H <= 400.01, 'sheet dimensions beyond 400mm default bed');
  const paths = [...root.querySelectorAll('path')];
  assert.ok(paths.length > 0 && root.querySelector('g[id="cut"] path'), 'missing cut geometry');
  const box = bboxOf(paths.map(p => p.getAttribute('d')));
  assert.ok(box && Object.values(box).every(Number.isFinite), 'non-finite path bounds');
  assert.ok(box.w > 0 && box.h > 0);
  assert.ok(box.x0 >= -.5 && box.y0 >= -.5 && box.x1 <= W + .5 && box.y1 <= H + .5, 'paths outside bed ' + JSON.stringify(box));
}
function verifyDXF(s) {
  assert.ok(s.includes('$ACADVER') && /AC1009/.test(s) && /SECTION\r?\n2\r?\nENTITIES/.test(s));
  assert.match(s, /(?:POLYLINE|LINE)\r?\n8\r?\n(?:CUT|ENGRAVE|SCORE)/);
  assert.match(s, /0\r?\nEOF\s*$/);
}
function verifyLBRN(s) {
  const root = xml(s, 'LightBurnProject');
  assert.ok(root.querySelector('CutSetting') && root.querySelector('Shape[Type="Path"]'));
}

const focus = new Set((process.env.FOCUS || '').split(',').filter(Boolean));
const selected = newItems.filter(({ it }, i) => (!focus.size || focus.has(it.id)) && i % shards === shard);
for (const { sec, it } of selected) {
  $('#openGallery').click();
  await delay(10);
  const tab = [...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === sec.id);
  assert.ok(tab, 'missing gallery tab: ' + sec.id); tab.click();
  const card = w.document.querySelector('#galBody .gtile[data-id="' + it.id + '"]');
  assert.ok(card, 'missing gallery card: ' + it.id); card.click();
  await ready();
  assert.equal($('#project').value, it.set.project, it.id + ': incorrect project');
  for (const [key, expected] of Object.entries(overrides.get(it.id))) {
    const field = w.document.getElementById(key);
    assert.ok(field, it.id + ': missing field ' + key);
    assert.equal(field.type === 'checkbox' ? field.checked : field.value, typeof expected === 'boolean' ? expected : String(expected), it.id + ': incorrect field ' + key);
  }
  // Real export clicks force full-quality geometry; validate every sheet stays on
  // the default 400 mm machine bed. DXF and LightBurn formats checked per sheet.
  $('#viewSeg button[data-view="laser"]').click();
  let initialInfo = globalThis.__designInfo?.();
  assert.ok(initialInfo?.sheets > 0, it.id + ': no sheets to export');
  const nSheets = initialInfo.sheets;
  for(let sheet = 0; sheet < nSheets; sheet++) {
    if (nSheets > 1) {
      const b = $('#sheetSeg button[data-i="' + sheet + '"]'); assert.ok(b, 'sheet button ' + sheet + ' missing'); b.click();
    }
    verifySVG(await getExport('#download', '.svg'));
    verifyDXF(await getExport('#saveDxf', '.dxf'));
    verifyLBRN(await getExport('#saveLbrn', '.lbrn2'));
  }
  exports[it.id] = { svg: nSheets, dxf: nSheets, lightburn: nSheets };
  $('#viewSeg button[data-view="final"]').click();
  const d = globalThis.__designInfo?.();
  assert.ok(d && d.w > 0 && d.h > 0 && d.parts > 0 && d.sheets > 0, it.id + ': no generated design');
  const svg = $('#preview svg');
  assert.ok(svg && !/NaN|Infinity/.test(svg.outerHTML), it.id + ': malformed finished drawing');
  const png = new Resvg(svg.outerHTML, { fitTo: { mode: 'width', value: 240 }, font: { loadSystemFonts: true } }).render().asPng();
  await writeFile(output + it.id + '.png', png);
  meta[it.id] = [d.w, d.h, d.parts, d.sheets, (d.cut ? 'c' : '') + (d.eng ? 'e' : '') + (d.score ? 's' : '') + (d.photo ? 'p' : ''), d.secs, d.level];
  const warn = [...w.document.querySelectorAll('#warnings li:not(.note)')].map(x => x.textContent);
  if (warn.length) warnings[it.id] = warn;
  console.log(it.id, JSON.stringify(meta[it.id]), 'EXPORTS=' + nSheets * 3, warn.length ? 'WARN ' + warn.join(' / ') : '');
}
await writeFile(output + 'studio-meta.json', JSON.stringify(meta));
await writeFile(output + 'studio-warnings.json', JSON.stringify(warnings));
await writeFile(output + 'studio-exports.json', JSON.stringify(exports));
console.error = printErr;
assert.equal(errs.length, 0, errs.slice(0, 10).join('\n'));
console.log('Rendered', selected.length, 'studio designs; no browser errors.');
process.exit(0);
