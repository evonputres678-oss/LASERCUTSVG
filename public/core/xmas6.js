// More Christmas and New Year: eight makes from ideas that are popular this season (public pins and laser blogs),
// every drawing our own, made here in code from simple shapes (nothing traced or copied).
//  village:    a round ornament with Alqosh (or Rabban Hormizd, a church, the Church of the East cross) and a name in Sureth
//  signpost:   a "North Pole" style signpost that stands in a base: arrows with place names (Bethlehem, Alqosh, Duhok...)
//  truck:      an old truck carrying a Christmas tree, one piece, a name on the door
//  catmoon:    a cat asleep on a crescent moon with stars, one piece
//  suncatcher: a stained-glass ornament: a wooden lattice with open windows and a coloured acrylic disc behind
//  coasters:   four Christmas coasters (snowflake, tree, star, deer) with an engraved name
//  newyear:    a New Year sign "Goodbye 2026, Hello 2027" with a clock at midnight, standing in a base
//  babyfirst:  a baby's first Christmas ornament with two little footprints and the year
// xmas6Parts() returns raw project parts for finishProject() in core/projects.js.
import { parsePath, transformCmds, cmdsToD, flatten } from './geom.js';
import { bboxOf } from './text.js';
import { HT_HELPERS } from './hearttree.js';
import { MOTIFS } from './motifs.js';
import { offsetIn } from './luban.js';

const { shapeText, fitInto } = HT_HELPERS;
const f1 = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const xf = (ds, m) => ds.map(d => cmdsToD(transformCmds(parsePath(d), m)));
const poly = pts => 'M' + pts.map(([x, y]) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`).join('L') + 'Z';
const circPts = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]);
const circ = (cx, cy, r, n = 48) => poly(circPts(cx, cy, r, n));
const ringD = (cx, cy, r1, r2, n = 120) => circ(cx, cy, r1, n) + poly(circPts(cx, cy, r2, n).reverse());
const rect = (x0, y0, x1, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
function rrect(x0, y0, x1, y1, r, n = 8) {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); const o = [];
  for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return poly(o);
}
const fit = (ds, x0, y0, w, h) => { const b = bboxOf(ds), k = Math.min(w / b.w, h / b.h); return xf(ds, [k, 0, 0, k, x0 + (w - b.w * k) / 2 - b.x0 * k, y0 + (h - b.h * k) / 2 - b.y0 * k]); };
function band(a, b, w) {
  const [ax, ay] = a, [bx, by] = b, L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * w / 2, ny = (bx - ax) / L * w / 2;
  return [poly([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]), circ(ax, ay, w / 2, 16), circ(bx, by, w / 2, 16)];
}
const ell = (cx, cy, rx, ry, a = 0, n = 48) => poly(Array.from({ length: n }, (_, i) => { const t = i / n * TAU, x = rx * Math.cos(t), y = ry * Math.sin(t); return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; }));
function starPts(cx, cy, R, r, n = 5, a0 = -Math.PI / 2) { const o = []; for (let i = 0; i < 2 * n; i++) { const a = a0 + i * Math.PI / n, q = i % 2 ? r : R; o.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return o; }
async function words(eng, ctx, notes, s, font, box, maxH = Infinity) {
  s = String(s || '').trim(); if (!s) return null;
  // Arabic words with numbers: shape each word on its own and set them right to left, so a year keeps its digit order
  const r = /[\u0600-\u06ff]/.test(s) && /[0-9\u0660-\u0669]/.test(s) ? await rtlRun(ctx, s, font, notes) : await shapeText(ctx, s, font, notes); if (!r) return null;
  const f = fitInto(r, box[0], box[1], box[2], box[3], maxH); eng.push(...f.ds); return f;
}
async function rtlRun(ctx, s, font, notes) {
  const toks = s.split(/\s+/).filter(Boolean), shaped = [];
  for (const w of toks) { const r = await shapeText(ctx, w, font, notes); if (r) shaped.push(r); }
  if (!shaped.length) return null;
  const sp = Math.max(...shaped.map(r => r.b.h)) * 0.3, d = []; let x = 0;
  for (const r of shaped.reverse()) { d.push(...xf(r.d, [1, 0, 0, 1, x - r.b.x0, 0])); x += r.b.w + sp; }
  return { d, b: bboxOf(d) };
}
// a plate with tabs under its flat bottom, and the base with the slot for it
function slotBase(w, d, slots, t, kerf) {
  const sw = t + 0.2 - kerf, cut = [rrect(0, 0, w, d, 6)];
  for (const [cx, cy, L] of slots) cut.push(rect(cx - (L + 0.5 - kerf) / 2, cy - sw / 2, cx + (L + 0.5 - kerf) / 2, cy + sw / 2));
  return cut;
}
// a hanging loop on top of a round piece: a little round tab with a hole
const loop = (cx, y) => ({ tab: circ(cx, y + 4, 5.5, 32), hole: circ(cx, y + 3.6, 1.8, 20) });
// a baby's footprint (sole and five toes), pointing up, about s mm long
function foot(cx, cy, s, right) {
  const m = right ? 1 : -1, out = [ell(cx, cy + s * 0.12, s * 0.2, s * 0.36, m * 0.12)];
  const toes = [[-0.16, -0.36, 0.085], [-0.04, -0.42, 0.07], [0.06, -0.41, 0.06], [0.14, -0.37, 0.05], [0.2, -0.3, 0.045]];
  for (const [x, y, r] of toes) out.push(circ(cx + m * x * s, cy + y * s, r * s, 20));
  return out;
}

export const X6_KINDS = {
  village: 'Alqosh ornament with a name in Sureth', signpost: 'Signpost with place names (North Pole style)', truck: 'Old truck carrying a tree',
  catmoon: 'Cat asleep on the moon', suncatcher: 'Stained-glass ornament (acrylic behind)', coasters: 'Christmas coasters (set of 4)',
  newyear: 'New Year sign with a clock at midnight', babyfirst: "Baby's first Christmas ornament",
};
export const X6_PICS = { alqosh: 'Alqosh village', rabban: 'Rabban Hormizd Monastery', eastcross: 'Church of the East cross', church: 'Church', bethlehem: 'Star of Bethlehem' };
export const X6_SHAPES = { round: 'Round', star: 'Star', tree: 'Christmas tree', square: 'Square' };
export const X6_HOWS = { engrave: 'Picture engraved', cut: 'Picture cut through' };
export const X6_WORDS = {
  village: { line1: 'ܐܠܩܘܫ', line2: 'Alqosh 2026', lines: '', size: 90 },
  signpost: { line1: '', line2: '', lines: 'North Pole\nBethlehem\nAlqosh\nDuhok', size: 200 },
  truck: { line1: 'Saleem', line2: '', lines: '', size: 120 },
  catmoon: { line1: '', line2: '', lines: '', size: 100 },
  suncatcher: { line1: '', line2: '', lines: '', size: 100 },
  coasters: { line1: 'Saleem', line2: '', lines: '', size: 95 },
  newyear: { line1: 'Goodbye 2026', line2: 'Hello 2027', lines: '', size: 180 },
  babyfirst: { line1: "Baby's first Christmas", line2: '2026', lines: '', size: 90 },
};
export const X6_SIZE = {
  village: ['Across (mm)', 60, 160], signpost: ['Height (mm)', 120, 320], truck: ['Width (mm)', 110, 250], catmoon: ['Height (mm)', 80, 220],
  suncatcher: ['Across (mm)', 60, 220], coasters: ['Across (mm)', 70, 120], newyear: ['Height (mm)', 120, 320], babyfirst: ['Across (mm)', 60, 140],
};

export async function xmas6Parts(opts = {}, ctx = {}) {
  const kind = X6_KINDS[opts.kind] ? opts.kind : 'village';
  const t = clamp(+opts.t || 3, 1.5, 8), kerf = opts.kerf ?? 0.1, notes = [], warnings = [];
  const [, smin, smax] = X6_SIZE[kind], size = clamp(+opts.size || X6_WORDS[kind].size, smin, smax);
  const line1 = String(opts.line1 ?? '').trim(), line2 = String(opts.line2 ?? '').trim();
  const font = opts.font || 'syrE', font2 = opts.font2 || 'cinzel', parts = [];
  let steps = [], sizeText = '', view = null;

  if (kind === 'village') {
    const D = size, R = D / 2, cy = R + 8, pic = X6_PICS[opts.pic] || MOTIFS[opts.pic]?.d ? opts.pic : 'alqosh', how = X6_HOWS[opts.how] ? opts.how : 'engrave', L = loop(R, 0);
    const p = { name: 'ornament', label: 'Ornament', w: f1(D), h: f1(D + 8), cutUnion: [circ(R, cy, R, 120), L.tab], cut: [L.hole], eng: [ringD(R, cy, R - 2.2, R - 3.2)], score: [], res: 20 };
    const art = fit(MOTIFS[pic].d, R - R * 0.62, cy - R * 0.78, R * 1.24, R * (line2 ? 0.74 : 0.82));
    if (how === 'cut') { p.cutArt = art; notes.push('With the picture cut through, small windows inside the picture fall out. Hang it where light comes from behind.'); }
    else p.eng.push(...art);
    await words(p.eng, ctx, notes, line1, font, [R - R * 0.66, cy + R * 0.1, R + R * 0.66, cy + R * (line2 ? 0.46 : 0.6)]);
    await words(p.eng, ctx, notes, line2, font2, [R - R * 0.5, cy + R * 0.5, R + R * 0.5, cy + R * 0.72]);
    parts.push(p);
    if (/[\u0700-\u074f]/.test(line1)) notes.push('The Sureth words are typed as you wrote them. Check the spelling before cutting.');
    steps = ['Engrave, then cut the ornament.', 'Tie a ribbon or a thin cord through the top hole.'];
    sizeText = `${f1(D)} mm round ornament`;
  } else if (kind === 'signpost') {
    const H = size, list = String(opts.lines || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 6);
    if (!list.length) list.push('North Pole');
    const pw = Math.max(8, H * 0.06), cx = H * 0.32, top = H * 0.12, bh = Math.max(14, H * 0.1), gap = bh * 0.35, aw = H * 0.3, tabW = Math.min(30, pw * 3);
    const U = [rect(cx - pw / 2, top, cx + pw / 2, H)], eng = [];
    // a star on top
    U.push(poly(starPts(cx, top - H * 0.02, H * 0.08, H * 0.035)));
    let y = top + H * 0.1;
    const boards = [];
    list.forEach((s, i) => {
      const right = i % 2 === 0, x0 = right ? cx - pw * 0.3 : cx - aw + pw * 0.3, x1 = right ? cx + aw - pw * 0.3 : cx + pw * 0.3, tip = bh * 0.5;
      const pts = right ? [[x0, y], [x1 - tip, y], [x1, y + bh / 2], [x1 - tip, y + bh], [x0, y + bh]] : [[x1, y], [x1, y + bh], [x0 + tip, y + bh], [x0, y + bh / 2], [x0 + tip, y]];
      U.push(poly(pts)); boards.push({ s, x0: right ? x0 + pw * 0.7 : x0 + tip * 0.8, x1: right ? x1 - tip * 0.9 : x1 - pw * 0.7, y });
      y += bh + gap;
    });
    if (y > H * 0.9) warnings.push('Too many arrows for this height: make the post taller or use fewer lines.');
    // a tab under the post for the base
    U.push(rect(cx - tabW / 2, H, cx + tabW / 2, H + t));
    const W = Math.max(cx + aw, cx * 2);
    const post = { name: 'post', label: 'Signpost', w: f1(W), h: f1(H + t), cutUnion: U, cut: [], eng, score: [], res: 14 };
    for (const b of boards) await words(eng, ctx, notes, b.s, font2, [b.x0 + 1.5, b.y + bh * 0.18, b.x1 - 1.5, b.y + bh * 0.82]);
    // a wood grain line on the post
    eng.push(rect(cx - 0.4, top + H * 0.08, cx + 0.4, H - 6));
    const BW = Math.max(70, aw * 1.3), BD = Math.max(45, H * 0.28);
    const base = { name: 'base', label: 'Base', w: f1(BW), h: f1(BD), cut: slotBase(BW, BD, [[BW / 2, BD / 2, tabW]], t, kerf), eng: [], score: [] };
    await words(base.eng, ctx, notes, line1, font2, [8, BD * 0.66, BW - 8, BD * 0.9]);
    parts.push(post, base);
    view = { kind: 'stand', t, front: 'post', base: 'base', tab: [f1(cx), f1(H)], slot: [f1(BW / 2), f1(BD / 2)] };
    notes.push('Type one place or name on each line: arrows point right and left in turn. Paint the arrows in red, green and white for an old street-sign look.');
    steps = ['Engrave, then cut the signpost and the base.', 'Push the tab under the post into the slot of the base and glue it.'];
    sizeText = `${f1(W)} × ${f1(H)} mm signpost with ${list.length} arrows`;
  } else if (kind === 'truck') {
    const W = size, k = W / 120, U = [], eng = [], cut = [];
    const S = (x, y) => [x * k, y * k];
    // body of the truck: bed, cab, bonnet, bumper, then wheels; a tree on the bed with a star
    U.push(poly([S(6, 58), S(70, 58), S(70, 40), S(84, 40), S(92, 26), S(100, 26), S(100, 44), S(114, 46), S(116, 58), S(118, 58), S(118, 66), S(4, 66), S(4, 58)].map(p => p)));
    U.push(poly([S(8, 58), S(68, 58), S(68, 50), S(8, 50)]));
    for (const [x0, w, h, y0] of [[14, 50, 18, 50], [20, 38, 16, 36], [26, 26, 14, 24], [32, 14, 12, 14]]) U.push(poly([S(x0, y0), S(x0 + w, y0), S(x0 + w / 2, y0 - h)]));
    U.push(poly(starPts(39 * k, 3.5 * k, 5 * k, 2.2 * k)));
    for (const wx of [28, 98]) { U.push(circ(wx * k, 66 * k, 10 * k, 48)); eng.push(ringD(wx * k, 66 * k, 6.5 * k, 5 * k, 48)); cut.push(circ(wx * k, 66 * k, 2.2 * k, 20)); }
    cut.push(rrect(92 * k, 29.5 * k, 98 * k, 38 * k, 1.2 * k)); // cab window
    U.push(circ(39 * k, 3.5 * k - 3, 3.5, 24)); cut.push(circ(39 * k, 3.5 * k - 3, 1.5, 16)); // hanging loop above the star
    eng.push(rect(70 * k, 40 * k, 71 * k, 58 * k), rect(84 * k, 44 * k, 99 * k, 45 * k));
    // baubles on the tree
    for (const [x, y] of [[30, 44], [46, 40], [36, 32], [42, 22], [34, 46], [48, 48]]) eng.push(circ(x * k, y * k, 1.6 * k, 16));
    const p = { name: 'truck', label: 'Truck with a tree', w: f1(W), h: f1(76 * k), cutUnion: U, cut, eng, score: [], res: 16 };
    await words(eng, ctx, notes, line1, font2, [72 * k, 47 * k, 113 * k, 56 * k]);
    parts.push(p);
    notes.push('Paint the truck red and the tree green, or leave the wood plain. Hang it by the loop over the star, or stand it on a shelf.');
    steps = ['Engrave, then cut the truck.', 'Paint it if you like and tie a ribbon through the hole over the star.'];
    sizeText = `${f1(W)} × ${f1(76 * k)} mm truck ornament`;
  } else if (kind === 'catmoon') {
    const H = size, k = H / 100, U = [], eng = [], S = v => v * k;
    // the crescent: a big disc minus a shifted disc, drawn as one outline
    // the crescent: the big disc minus a smaller disc set up and to the right, between the two points where the circles cross
    const [c1x, c1y, r1, c2x, c2y, r2] = [46, 54, 44, 62, 48, 36], dx = c2x - c1x, dy = c2y - c1y, dd = Math.hypot(dx, dy);
    const aa = (r1 * r1 - r2 * r2 + dd * dd) / (2 * dd), hh = Math.sqrt(r1 * r1 - aa * aa), mx = c1x + aa * dx / dd, my = c1y + aa * dy / dd;
    const P = [[mx + hh * dy / dd, my - hh * dx / dd], [mx - hh * dy / dd, my + hh * dx / dd]];
    const ang = (cx, cy, q) => Math.atan2(q[1] - cy, q[0] - cx);
    let o0 = ang(c1x, c1y, P[0]), o1 = ang(c1x, c1y, P[1]); while (o1 <= o0) o1 += TAU;
    // the outer arc goes the long way round, away from the small disc
    const span = o1 - o0, outerArc = [], innerArc = [];
    const mid = o0 + span / 2, farSide = Math.hypot(c1x + r1 * Math.cos(mid) - c2x, c1y + r1 * Math.sin(mid) - c2y) > r2;
    const [s0, s1] = farSide ? [o0, o1] : [o1, o0 + TAU];
    for (let i = 0; i <= 60; i++) { const a = s0 + (s1 - s0) * i / 60; outerArc.push([S(c1x + r1 * Math.cos(a)), S(c1y + r1 * Math.sin(a))]); }
    let i0 = ang(c2x, c2y, outerArc.length ? [outerArc[60][0] / k, outerArc[60][1] / k] : P[1]), i1 = ang(c2x, c2y, [outerArc[0][0] / k, outerArc[0][1] / k]);
    // the inner arc runs back inside the big disc
    let d = i1 - i0; while (d > 0) d -= TAU; if (Math.hypot(c2x + r2 * Math.cos(i0 + d / 2) - c1x, c2y + r2 * Math.sin(i0 + d / 2) - c1y) > r1) d += TAU;
    for (let i = 1; i < 60; i++) { const a = i0 + d * i / 60; innerArc.push([S(c2x + r2 * Math.cos(a)), S(c2y + r2 * Math.sin(a))]); }
    const moon = [...outerArc, ...innerArc];
    U.push(poly(moon));
    // the cat lies along the inside of the moon's lower horn: body, head, ears and a tail hanging down
    U.push(ell(S(46), S(80), S(20), S(9), -0.12), circ(S(64), S(73), S(8), 40));
    U.push(poly([[S(58), S(68)], [S(60), S(60)], [S(65), S(66)]]), poly([[S(65), S(66)], [S(70), S(60)], [S(71), S(69)]]));
    U.push(...band([S(31), S(83)], [S(22), S(92)], S(4)), ...band([S(22), S(92)], [S(25), S(99)], S(4)));
    eng.push(...band([S(60), S(74)], [S(63), S(74.5)], S(0.9)), ...band([S(66), S(74.5)], [S(69), S(74)], S(0.9)));
    // stars beside the moon, joined to it by thin rays so the piece stays one
    for (const [x, y, r] of [[82, 22, 7], [92, 44, 5]]) U.push(poly(starPts(S(x), S(y), S(r), S(r * 0.45))));
    U.push(...band([S(42), S(12.5)], [S(82), S(22)], S(2.6)), ...band([S(82), S(22)], [S(92), S(44)], S(2.6)));
    U.push(circ(S(30), S(10) - 2, 4, 24), ...band([S(30), S(10)], [S(32), S(16)], S(4)));
    const p = { name: 'moon', label: 'Cat on the moon', w: f1(S(100)), h: f1(S(104)), cutUnion: U, cut: [circ(S(30), S(10) - 2, 1.6, 16)], eng, score: [], res: 16 };
    await words(eng, ctx, notes, line1, font2, [S(10), S(40), S(30), S(62)]);
    parts.push(p);
    notes.push('A sweet ornament for a child\'s room as well as the tree. Paint the moon gold and the cat black or grey.');
    steps = ['Cut the ornament (engrave the closed eyes first).', 'Hang it by the small hole at the top of the moon.'];
    sizeText = `${f1(p.w)} × ${f1(p.h)} mm cat and moon ornament`;
  } else if (kind === 'suncatcher') {
    const shape = X6_SHAPES[opts.shape] ? opts.shape : 'round', D = size, R = D / 2, cx = R, cy = R + 8, lw = Math.max(1.8, D * 0.022);
    let outerPts;
    if (shape === 'star') outerPts = starPts(cx, cy + R * 0.06, R, R * 0.5, 5);
    else if (shape === 'tree') outerPts = [[cx, cy - R], [cx + R * 0.45, cy - R * 0.3], [cx + R * 0.3, cy - R * 0.3], [cx + R * 0.72, cy + R * 0.35], [cx + R * 0.5, cy + R * 0.35], [cx + R * 0.95, cy + R * 0.85], [cx + R * 0.12, cy + R * 0.85], [cx + R * 0.12, cy + R], [cx - R * 0.12, cy + R], [cx - R * 0.12, cy + R * 0.85], [cx - R * 0.95, cy + R * 0.85], [cx - R * 0.5, cy + R * 0.35], [cx - R * 0.72, cy + R * 0.35], [cx - R * 0.3, cy - R * 0.3], [cx - R * 0.45, cy - R * 0.3]];
    else if (shape === 'square') outerPts = [[cx - R, cy - R], [cx + R, cy - R], [cx + R, cy + R], [cx - R, cy + R]];
    else outerPts = circPts(cx, cy, R, 120);
    const outer = poly(outerPts), b0 = bboxOf([outer]), topY = b0.y0, L = loop(cx, topY - 8);
    const fw = Math.max(3, D * 0.04), inner = shape === 'round' ? circ(cx, cy, R - fw, 120) : shape === 'square' ? rect(cx - R + fw, cy - R + fw, cx + R - fw, cy + R - fw) : offsetIn([outer], fw);
    const lattice = [];
    // spokes from the middle to every corner, and a smaller copy of the shape as a ring of panes
    const inner2 = shape === 'square' ? circPts(cx, cy, R * 0.5, 4).map(([x, y]) => [x, y]) : outerPts.map(([x, y]) => [cx + (x - cx) * 0.5, cy + (y - cy) * 0.5]);
    const spokesTo = shape === 'round' ? circPts(cx, cy, R, 8) : shape === 'square' ? [...outerPts, [cx, cy - R], [cx + R, cy], [cx, cy + R], [cx - R, cy]] : outerPts;
    for (const q of spokesTo) lattice.push(...band([cx, cy], q, lw));
    for (let i = 0; i < inner2.length; i++) lattice.push(...band(inner2[i], inner2[(i + 1) % inner2.length], lw));
    lattice.push(circ(cx, cy, Math.max(4, R * 0.12), 40));
    if (shape === 'round') for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + TAU / 32; lattice.push(...band([cx + R * 0.5 * Math.cos(a), cy + R * 0.5 * Math.sin(a)], [cx + R * Math.cos(a), cy + R * Math.sin(a)], lw)); }
    // the wood: a frame band round the edge plus the lattice lines; the open windows between them let the light through
    const p = { name: 'lattice', label: 'Wooden lattice', w: f1(b0.x1 - b0.x0), h: f1(b0.y1 - topY + 8), cutUnion: [inner ? holeBand(outer, inner) : outer, ...lattice, L.tab], cut: [L.hole], eng: [], score: [], res: 20 };
    const back = { name: 'colour', label: 'Coloured acrylic behind', w: p.w, h: f1(b0.y1 - b0.y0), cut: [xf([outer], [1, 0, 0, 1, 0, -topY])[0]], eng: [], score: [] };
    parts.push(p, back);
    notes.push('Cut the lattice from 3 mm wood and the second piece from coloured or frosted 2 to 3 mm acrylic. Glue the acrylic behind the lattice: the light shines through the windows like stained glass.');
    steps = ['Cut the wooden lattice and the coloured acrylic piece.', 'Glue the acrylic behind the lattice with a few drops of clear glue.', 'Hang it in a window or on the tree.'];
    sizeText = `${f1(p.w)} × ${f1(p.h)} mm stained-glass ornament`;
  } else if (kind === 'coasters') {
    const D = size, R = D / 2, sq = opts.shape === 'square', pics = ['snowflake', 'tree', 'bethlehem', 'reindeer'];
    for (const [i, pic] of pics.entries()) {
      const p = { name: `coaster${i + 1}`, label: `Coaster ${i + 1}`, w: D, h: D, cut: [sq ? rrect(0, 0, D, D, D * 0.12) : circ(R, R, R, 120)], eng: [sq ? rrect(4, 4, D - 4, D - 4, D * 0.1) + reverseD(rrect(5.2, 5.2, D - 5.2, D - 5.2, D * 0.09)) : ringD(R, R, R - 4, R - 5.2)], score: [] };
      p.eng.push(...fit(MOTIFS[pic].d, R - R * 0.48, R - R * (line1 ? 0.6 : 0.5), R * 0.96, R * (line1 ? 0.86 : 1)));
      await words(p.eng, ctx, notes, line1, font2, [R - R * 0.5, R + R * 0.36, R + R * 0.5, R + R * 0.6]);
      parts.push(p);
    }
    notes.push('Cut coasters from 3 to 6 mm wood, cork or slate (engrave only on slate). Seal wood with food-safe oil or varnish against wet glasses.');
    steps = ['Engrave, then cut the four coasters.', 'Sand lightly and seal them.'];
    sizeText = `4 coasters, ${D} mm across`;
  } else if (kind === 'newyear') {
    const H = size, W = H * 0.75, tabW = Math.min(60, W * 0.4), r = W / 2, pts = [];
    for (let i = 0; i <= 40; i++) { const a = Math.PI + Math.PI * i / 40; pts.push([r + r * Math.cos(a), r + r * Math.sin(a) * 0.7]); }
    pts.push([W, H], [r + tabW / 2, H], [r + tabW / 2, H + t], [r - tabW / 2, H + t], [r - tabW / 2, H], [0, H]);
    const plate = { name: 'plate', label: 'Sign', w: f1(W), h: f1(H + t), cut: [poly(pts)], eng: [], score: [], res: 14 };
    // the clock at midnight: a ring, twelve marks, both hands nearly on twelve
    const cr = W * 0.23, cx = r, cy = H * 0.33;
    plate.eng.push(ringD(cx, cy, cr, cr - Math.max(1.6, W * 0.012)));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2, l = i % 3 ? 0.1 : 0.18; plate.eng.push(...band([cx + cr * 0.86 * Math.cos(a), cy + cr * 0.86 * Math.sin(a)], [cx + cr * (0.86 - l) * Math.cos(a), cy + cr * (0.86 - l) * Math.sin(a)], Math.max(1, W * 0.01))); }
    plate.eng.push(...band([cx, cy], [cx + cr * 0.05, cy - cr * 0.5], Math.max(1.6, W * 0.016)), ...band([cx, cy], [cx - cr * 0.07, cy - cr * 0.72], Math.max(1.2, W * 0.011)), circ(cx, cy, Math.max(1.6, W * 0.015), 20));
    // little stars and confetti around the clock
    for (const [x, y, s] of [[0.12, 0.4, 0.045], [0.88, 0.38, 0.05], [0.2, 0.5, 0.03], [0.8, 0.5, 0.03], [0.1, 0.5, 0.025], [0.9, 0.48, 0.025]]) plate.eng.push(poly(starPts(W * x, H * y, W * s, W * s * 0.42)));
    plate.eng.push(rrect(W * 0.08, H * 0.92, W * 0.92, H * 0.94, 0.6));
    await words(plate.eng, ctx, notes, line1, font2, [W * 0.12, H * 0.56, W * 0.88, H * 0.7]);
    await words(plate.eng, ctx, notes, line2, font, [W * 0.08, H * 0.72, W * 0.92, H * 0.9]);
    const BW = W * 0.9, BD = Math.max(45, H * 0.28);
    const base = { name: 'base', label: 'Base', w: f1(BW), h: f1(BD), cut: slotBase(BW, BD, [[BW / 2, BD * 0.45, tabW]], t, kerf), eng: [], score: [] };
    parts.push(plate, base);
    view = { kind: 'stand', t, front: 'plate', base: 'base', tab: [f1(W / 2), f1(H)], slot: [f1(BW / 2), f1(BD * 0.45)] };
    notes.push('Change the years for any New Year. Gold paint in the engraving looks festive.');
    steps = ['Engrave, then cut the sign and the base.', 'Push the tab of the sign into the slot of the base and glue it.'];
    sizeText = `${f1(W)} × ${f1(H)} mm New Year sign on a ${f1(BW)} × ${f1(BD)} mm base`;
  } else if (kind === 'babyfirst') {
    const D = size, R = D / 2, cy = R + 8, L = loop(R, 0);
    const p = { name: 'ornament', label: 'Ornament', w: f1(D), h: f1(D + 8), cutUnion: [circ(R, cy, R, 120), L.tab], cut: [L.hole], eng: [ringD(R, cy, R - 2.2, R - 3.2)], score: [], res: 20 };
    await words(p.eng, ctx, notes, line1, font2, [R - R * 0.72, cy - R * 0.62, R + R * 0.72, cy - R * 0.22]);
    p.eng.push(...foot(R - R * 0.2, cy + R * 0.12, R * 0.42, false), ...foot(R + R * 0.2, cy + R * 0.06, R * 0.42, true));
    await words(p.eng, ctx, notes, line2, font2, [R - R * 0.4, cy + R * 0.46, R + R * 0.4, cy + R * 0.7]);
    parts.push(p);
    if (/[\u0600-\u06ff]/.test(line1)) notes.push('Check the Arabic wording before cutting.');
    steps = ['Engrave, then cut the ornament.', 'Tie a ribbon through the top hole.'];
    sizeText = `${f1(D)} mm round ornament`;
  }
  for (const p of parts) if (p.w > 400 || p.h > 400) warnings.push(`${p.label} is ${p.w} × ${p.h} mm, bigger than the bed: make it smaller.`);
  if (+opts.size && +opts.size !== size) notes.push(`The size is kept between ${smin} and ${smax} mm for this design.`);
  return { parts, notes, warnings, steps, sizeText, view, title: X6_KINDS[kind] };
}
// a band between an outline and a smaller outline inside it: the inner one runs the other way, so it is a hole
function holeBand(outer, inner) {
  const area = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return a; };
  const o = flatten(parsePath(outer), 0.05).filter(r => r.length > 2)[0], ins = flatten(parsePath(inner), 0.05).filter(r => r.length > 2);
  const so = Math.sign(area(o));
  return poly(o) + ins.map(r => poly(Math.sign(area(r)) === so ? r.slice().reverse() : r)).join('');
}
// the same closed outline run the other way (so it reads as a hole)
function reverseD(d) {
  return flatten(parsePath(d), 0.05).filter(r => r.length > 2).map(r => poly(r.slice().reverse())).join('');
}
export const X6_HELP = { xf, poly, circPts, circ, ringD, rect, rrect, fit, band, ell, starPts, words, slotBase, loop, holeBand, reverseD, f1, clamp, shapeText, fitInto };
