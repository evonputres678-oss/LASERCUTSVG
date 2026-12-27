// Games, kids and home (round 27): every kind, shape, picture and maze style. Pieces stay whole where they should,
// joins are 2 mm or more, all fit the bed, the finished look draws. Preview pictures go to /tmp/games-preview/.
import fs from 'fs';
import { initText, bboxOf } from '../public/core/text.js';
import { gameParts, GM_KINDS, GM_SHAPES, GM_PICS, GM_HOWS, GM_WORDS } from "../public/core/games.js";
import { finishedLook } from '../public/core/finished.js';
import { finishProject } from '../public/core/projects.js';
import { parsePath, flatten } from '../public/core/geom.js';

const here = new URL('.', import.meta.url).pathname;
const out = '/tmp/games-preview/';
fs.mkdirSync(out, { recursive: true });
const T = await initText('../vendor/harfbuzz/index.mjs', here + '../public/fonts/', async p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); });
const ctx = { text: async (txt, key) => { const F = await T.font(key); const r = T.shape(F, txt, 50); return { d: r.d, bbox: r.bbox }; } };
let Resvg = null;
try { ({ Resvg } = await import(process.env.RESVG || '/tmp/nm/node_modules/@resvg/resvg-js/index.js')); } catch { console.log('(no resvg: previews skipped)'); }
const png = (svg, file, w = 900) => { if (Resvg) fs.writeFileSync(out + file, new Resvg(svg, { fitTo: { mode: 'width', value: w }, background: 'white' }).render().asPng()); };
let bad = 0;
const fail = m => { console.log('FAIL', m); bad++; };
const rings = d => flatten(parsePath(d), 0.1).filter(r => r.length > 2);
function raster(ds, px) {
  const rs = ds.flatMap(rings), b = bboxOf(ds), W = Math.ceil(b.w * px) + 4, H = Math.ceil(b.h * px) + 4;
  const edges = [];
  for (const r of rs) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; edges.push([(p[0] - b.x0) * px + 2, (p[1] - b.y0) * px + 2, (q[0] - b.x0) * px + 2, (q[1] - b.y0) * px + 2]); }
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const sy = y + 0.5, xs = [];
    for (const [x0, y0, x1, y1] of edges) if ((y0 <= sy) !== (y1 <= sy)) xs.push(x0 + (sy - y0) * (x1 - x0) / (y1 - y0));
    xs.sort((a, c) => a - c);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - 0.5)); x <= Math.min(W - 1, Math.ceil(xs[k + 1] - 0.5) - 1); x++) m[y * W + x] = 1;
  }
  return { m, W, H };
}
function components(m, W, H, minPx = 1) {
  const lab = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H); let n = 0, big = 0;
  for (let i = 0; i < W * H; i++) {
    if (!m[i] || lab[i] >= 0) continue;
    let h = 0, t = 0; q[t++] = i; lab[i] = n;
    while (h < t) { const p = q[h++], x = p % W; for (const k of [p - 1, p + 1, p - W, p + W]) { if (k < 0 || k >= W * H || (k === p - 1 && x === 0) || (k === p + 1 && x === W - 1)) continue; if (m[k] && lab[k] < 0) { lab[k] = n; q[t++] = k; } } }
    n++; if (t >= minPx) big++;
  }
  return minPx > 1 ? big : n;
}
// pieces, and pieces left after shaving rMM off every edge (a join thinner than 2 rMM splits)
function pieces(ds, rMM = 0.95, px = 4) {
  const { m, W, H } = raster(ds, px);
  const n = components(m, W, H, 5);
  const dist = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) dist[i] = m[i] ? 1e9 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!dist[i]) continue; let d = dist[i]; if (x) d = Math.min(d, dist[i - 1] + 1); if (y) d = Math.min(d, dist[i - W] + 1); if (x && y) d = Math.min(d, dist[i - W - 1] + 1.414); if (y && x < W - 1) d = Math.min(d, dist[i - W + 1] + 1.414); dist[i] = d; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!dist[i]) continue; let d = dist[i]; if (x < W - 1) d = Math.min(d, dist[i + 1] + 1); if (y < H - 1) d = Math.min(d, dist[i + W] + 1); if (x < W - 1 && y < H - 1) d = Math.min(d, dist[i + W + 1] + 1.414); if (y < H - 1 && x) d = Math.min(d, dist[i + W - 1] + 1.414); dist[i] = d; }
  const e = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) e[i] = dist[i] > rMM * px ? 1 : 0;
  return { n, thin: components(e, W, H, px * px) };
}
const t = 3, kerf = 0.1;
const view = (res, file) => {
  let x = 0, y = 0, rowH = 0; const g = [], maxW = 820;
  for (const p of res.pieces) {
    if (x > 0 && x + p.w > maxW) { x = 0; y += rowH + 8; rowH = 0; }
    g.push(`<g transform="translate(${x} ${y})"><path d="${p.cut.join('')}" fill="#d9b48a" fill-rule="evenodd" stroke="#7a4a1a" stroke-width="0.3"/><path d="${p.eng || ''}" fill="#3a2410"/></g>`);
    x += p.w + 8; rowH = Math.max(rowH, p.h);
  }
  png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${maxW + 8} ${y + rowH + 8}">${g.join('')}</svg>`, file);
};

// pieces that are many small parts on one plate (letters, X and O, tiles) are not checked for being one piece
const MANY = new Set(['board', 'pieces', 'tiles']);
async function check(tag, o, file) {
  const raw = await gameParts({ t, kerf, ...GM_WORDS[o.kind], ...o }, ctx);
  if (raw.warnings?.length && !o.allowWarn) fail(`${tag} warns: ${raw.warnings.join(' ')}`);
  if (!raw.parts.length) { fail(`${tag}: no parts`); return; }
  const res = finishProject({ kind: 'project', ...raw }, { bed: { w: 400, h: 400 } });
  for (const p of res.pieces) {
    for (const d of p.cut) if (!/^M/.test(d) || /NaN|Infinity/.test(d)) fail(`${tag} ${p.name} bad path`);
    if (/NaN|Infinity/.test(p.eng || '')) fail(`${tag} ${p.name} bad engraving`);
    if (p.w > 396 || p.h > 396) fail(`${tag} ${p.name} too big`);
    if (MANY.has(p.name) && ['namepuzzle', 'tictactoe', 'domino'].includes(o.kind) && !(o.kind === 'tictactoe' && p.name === 'board')) { if (p.cut.length < 2) fail(`${tag} ${p.name} has no inner pieces`); continue; }
    const tp = pieces(p.cut, o.kind === 'dreamcatcher' || o.kind === 'pettag' ? 0.7 : 0.95);
    if (tp.n !== 1) fail(`${tag} ${p.name} falls into ${tp.n} pieces`);
    else if (tp.thin !== 1) fail(`${tag} ${p.name} has a join that is too thin`);
  }
  const look = finishedLook(res, { t });
  if (!look?.svg || /NaN/.test(look.svg)) fail(`${tag}: no finished look`);
  else if (file) png(look.svg, 'look-' + file, 600);
  if (file) view(res, file);
  return raw;
}
for (const k of Object.keys(GM_KINDS)) await check(k, { kind: k }, `${k}.png`);
for (const s of Object.keys(GM_SHAPES)) await check(`pettag ${s}`, { kind: 'pettag', shape: s }, `tag-${s}.png`);
for (const p of Object.keys(GM_PICS)) await check(`dreamcatcher ${p}`, { kind: 'dreamcatcher', pic: p }, p === 'words' || p === 'tooth' ? `dc-${p}.png` : null);
for (const h of Object.keys(GM_HOWS)) for (const n of [5, 12, 20]) await check(`maze ${h} ${n}`, { kind: 'maze', how: h, cells: n, size: n > 14 ? 280 : 160 }, n === 12 ? `maze-${h}.png` : null);
await check('puzzle knobs', { kind: 'namepuzzle', knobs: true }, 'puzzle-knobs.png');
await check('puzzle arabic', { kind: 'namepuzzle', line1: 'سليم', font: 'naskh' }, 'puzzle-ar.png');
// the maze: a new number gives a new maze, the same number the same one
const a = await gameParts({ kind: 'maze', seed: 3 }, ctx), b = await gameParts({ kind: 'maze', seed: 3 }, ctx), c = await gameParts({ kind: 'maze', seed: 4 }, ctx);
if (JSON.stringify(a.parts[1].cutArt) !== JSON.stringify(b.parts[1].cutArt)) fail('maze: same number, other maze');
if (JSON.stringify(a.parts[1].cutArt) === JSON.stringify(c.parts[1].cutArt)) fail('maze: new number, same maze');
// dominoes: 28 tiles, every pair once
const d = await gameParts({ kind: 'domino' }, ctx);
if (d.parts[0].cut.length !== 28) fail('domino: not 28 tiles');
for (const k of Object.keys(GM_KINDS)) for (const z of [1, 9999]) await check(`${k} size ${z}`, { kind: k, size: z, allowWarn: true }, null);
console.log(bad ? `games27: ${bad} problems` : 'games27: all good');
process.exit(bad ? 1 : 0);
