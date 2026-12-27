// Integration regression: every new studio preset opens in the real editor and exports
// selected sheets as SVG, DXF and LightBurn. No cloud/AI calls or physical laser.
// Run: SHARD=0/4 node test/studio-collection-exports.mjs --render test/out/shard-0
// Repeat the other shards; defaults to 1 shard (all new presets).
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { GALLERY, NEW_COLLECTION_IDS, NEXT_COLLECTION_IDS, MORNING_COLLECTION_IDS, LATE_COLLECTION_IDS, FINAL_COLLECTION_IDS, STUDIO_IDS, FRESH_IDS } from '../public/core/gallery.js';
import { WAVE_A } from '../public/core/gallery-wave-a.js';
import { WAVE_B } from '../public/core/gallery-wave-b.js';
import { PATTERN_WAVE } from '../public/core/gallery-wave-patterns.js';
import { LOOM_ITEMS } from '../public/core/gallery-loom.js';
import { WAVE_B_FINAL } from '../public/core/gallery-wave-b-final.js';
import { WAVE_A_FINAL } from '../public/core/gallery-wave-a-final.js';
import { PATTERN_WAVE_SEVENTH } from '../public/core/gallery-wave-patterns-seventh.js';
import { DIVIDER_ITEMS } from '../public/core/gallery-divider.js';
import { PATTERN_WAVE_SIXTH } from '../public/core/gallery-wave-patterns-sixth.js';
import { WAVE_A_CELEBRATIONS } from '../public/core/gallery-wave-a-celebrations.js';
import { WAVE_B_LATE } from '../public/core/gallery-wave-b-late.js';
import { PATTERN_WAVE_FIFTH } from '../public/core/gallery-wave-patterns-fifth.js';
import { RISER_ITEMS } from '../public/core/gallery-riser.js';
import { GEOMETRY_ITEMS } from '../public/core/gallery-geometry.js';
import { WAVE_A_MORNING } from '../public/core/gallery-wave-a-morning.js';
import { WAVE_B_NEXT } from '../public/core/gallery-wave-b-next.js';
import { WAVE_A_NEXT } from '../public/core/gallery-wave-a-next.js';
import { PATTERN_WAVE_NEXT } from '../public/core/gallery-wave-patterns-next.js';
import { CABLE_ITEMS } from '../public/core/gallery-cable.js';
const overridesById = new Map([...WAVE_A,...WAVE_B,...PATTERN_WAVE,...WAVE_A_NEXT,...PATTERN_WAVE_NEXT,...WAVE_A_MORNING,...WAVE_B_NEXT,...PATTERN_WAVE_FIFTH,...WAVE_A_CELEBRATIONS,...WAVE_B_LATE,...PATTERN_WAVE_SIXTH,...WAVE_A_FINAL,...PATTERN_WAVE_SEVENTH,...WAVE_B_FINAL].map(row => [row[2],row[4]]));
for(const item of [...GEOMETRY_ITEMS,...CABLE_ITEMS,...RISER_ITEMS,...DIVIDER_ITEMS,...LOOM_ITEMS]) overridesById.set(item.id,item.set);

const pub = fileURLToPath(new URL('../public/', import.meta.url));
const all = GALLERY.flatMap(sec => sec.items.map(it => ({ sec, it })));
const newItems = all.filter(({ it }) => STUDIO_IDS.includes(it.id));
assert.equal(new Set(all.map(({ it }) => it.id)).size, all.length, 'every gallery ID is unique');
assert.equal(newItems.length, STUDIO_IDS.length, 'all studio items are present');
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
w.claude = {use: async () => ({save: async d => downloads.push(d)})};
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
let sheetTotal=0, exportTotal=0, pdfTotal=0;
// An explicit list lets us re-audit older presets or future waves through the
// same real editor/export path. Reject typos instead of silently testing nothing.
const auditIds = process.env.AUDIT_IDS?.split(',').map(v => v.trim()).filter(Boolean);
if (auditIds) for (const id of auditIds) assert.ok(all.some(({it}) => it.id === id), 'unknown audit preset '+id);
const selected = (auditIds
  ? all.filter(({it}) => auditIds.includes(it.id))
  : newItems.filter(({it}) => (process.env.WAVE === 'final' ? FINAL_COLLECTION_IDS : process.env.WAVE === 'late' ? LATE_COLLECTION_IDS : process.env.WAVE === 'morning' ? MORNING_COLLECTION_IDS : process.env.WAVE === 'next' ? NEXT_COLLECTION_IDS : NEW_COLLECTION_IDS).includes(it.id))
).filter((_, i) => i % shards === shard);
for (const { sec, it } of selected) {
  $('#openGallery').click();
  await delay(10);
  const tab = [...w.document.querySelectorAll('#galTabs .gtab')].find(b => b.dataset.g === sec.id);
  assert.ok(tab, 'missing gallery tab: ' + sec.id); tab.click();
  const card = w.document.querySelector('#galBody .gtile[data-id="' + it.id + '"]');
  assert.ok(card, 'missing gallery card: ' + it.id); card.click();
  await ready();
  assert.equal($('#project').value, it.set.project, it.id + ': incorrect project');
  for(const [id,value] of Object.entries(overridesById.get(it.id) || {})) {
    const field = w.document.getElementById(id);
    assert.ok(field,it.id+': unmapped editor field '+id);
    const got = field.type === 'checkbox' ? field.checked : field.value;
    assert.equal(String(got),String(value),it.id+': preset value not applied for '+id);
  }

  const d = globalThis.__designInfo?.();
  assert.ok(d && d.w > 0 && d.h > 0 && d.parts > 0 && d.sheets > 0, it.id + ': no generated design');
  const svg = $('#preview svg');
  assert.ok(svg && !/NaN|Infinity/.test(svg.outerHTML), it.id + ': malformed finished drawing');
  meta[it.id] = [d.w, d.h, d.parts, d.sheets, (d.cut ? 'c' : '') + (d.eng ? 'e' : '') + (d.score ? 's' : '') + (d.photo ? 'p' : ''), d.secs, d.level];
  const warn = [...w.document.querySelectorAll('#warnings li:not(.note)')].map(x => x.textContent);
  if (warn.length) warnings[it.id] = warn;

  assert.equal(warn.length, 0, it.id + ': severe warning: ' + warn.join('; '));
  const selectSheets = Array.from(w.document.querySelectorAll('#sheetSeg button[data-i]')).filter(b => +b.dataset.i >= 0);
  const nSheets = d.sheets; sheetTotal += nSheets;
  if (nSheets > 1) assert.equal(selectSheets.length,nSheets,it.id+': sheet selectors');
  for(let i=0; i<nSheets; i++) {
    if (nSheets > 1) $('#sheetSeg button[data-i="' + i + '"]').click();
    const formats = [['#download','svg'],['#saveDxf','dxf'],['#saveLbrn','lbrn2']];
    if (process.env.PDF === '1' && !d.photo) formats.push(['#savePdf','pdf']);
    let svgMM;
    for(const [selector,ext] of formats){
      assert.ok(!$(selector).disabled, it.id + ': export disabled ' + ext);
      const before = downloads.length; $(selector).click();
      const stop = Date.now() + 60000;
      while (downloads.length === before && Date.now() < stop) await delay(20);
      assert.equal(downloads.length,before+1,it.id+': missing '+ext);
      const {filename,data} = downloads.pop();
      assert.ok(filename.endsWith('.'+ext) && typeof data==='string' && data.length>100,it.id+': empty/wrong '+ext);
      assert.ok(!/(?:NaN|Infinity)/.test(data),it.id+': invalid '+ext);
      if (ext==='svg') {
        const xml=new w.DOMParser().parseFromString(data,'image/svg+xml');
        assert.equal(xml.documentElement.localName,'svg',it.id+': bad SVG XML');
        assert.ok(!xml.querySelector('parsererror') && xml.querySelector('path'),it.id+': SVG paths');
        assert.match(xml.documentElement.getAttribute('width'),/^[\d.]+mm$/,it.id+': SVG physical units');
        svgMM = ['width','height'].map(k=>parseFloat(xml.documentElement.getAttribute(k)));
      } else if(ext==='dxf') {
        assert.match(data,/SECTION[\s\S]*ENTITIES[\s\S]*(?:POLYLINE|LINE)[\s\S]*EOF\s*$/,it.id+': DXF geometry');
      } else if(ext==='pdf') {
        assert.match(data,/^%PDF-1\.4[\s\S]*%%EOF\s*$/,it.id+': PDF structure');
        const box=data.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
        assert.ok(box && svgMM && [1,2].every((k,i)=>Math.abs(+box[k]*25.4/72-svgMM[i])<.005),it.id+': PDF page dimension matches SVG');
        assert.match(data,/0 0 1 RG|1 0 0 RG|0 0 0 rg/,it.id+': PDF paths');
        if (process.env.PDF_FIXTURES === '1') {
          await writeFile(output+it.id+'-sheet-'+(i+1)+'.pdf',data,'ascii');
          await writeFile(output+it.id+'-sheet-'+(i+1)+'.pdf-size.json',JSON.stringify(svgMM));
        }
        pdfTotal++;
      } else {
        const xml=new w.DOMParser().parseFromString(data,'application/xml');
        assert.equal(xml.documentElement.localName,'LightBurnProject',it.id+': bad LightBurn XML');
        assert.ok(!xml.querySelector('parsererror') && xml.querySelector('Shape[Type=Path]') && xml.querySelector('CutSetting'),it.id+': LightBurn geometry');
      }
      if(ext !== 'pdf') exportTotal++;
      if (ext !== 'svg') await delay(450); // the app's multi-file handler waits 400ms
    }
  }
  console.log(it.id, JSON.stringify(meta[it.id]), 'PASS SVG/DXF/LBRN2', nSheets+' sheet(s)');

}
await writeFile(output + 'studio-meta.json', JSON.stringify(meta));
await writeFile(output + 'studio-warnings.json', JSON.stringify(warnings));
await writeFile(output + 'export-summary.json', JSON.stringify({designs:selected.length,sheets:sheetTotal,exports:exportTotal,pdfLayouts:pdfTotal}));
console.error = printErr;
assert.equal(errs.length, 0, errs.slice(0, 10).join('\n'));
console.log('Verified', selected.length, 'studio designs and every sheet in three formats;',pdfTotal,'optional PDF layouts; no browser errors.');
process.exit(0);
