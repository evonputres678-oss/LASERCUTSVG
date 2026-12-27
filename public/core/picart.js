// Picture crosses, engraving medallions and wall clocks.
// Crosses and clocks are cut as ONE piece of wood: the outline, a border and a scene of wood lines inside,
// every line about 2.5 mm wide or more and joined to the rest. Medallions are a round plate with an ornate
// frame and a picture ENGRAVED on it, with an optional banner of words; the picture can also be the user's
// own photo (Put my picture in it). Ideas came from pictures the user sent; every drawing is our own, made
// here in code from simple curves. Nothing is traced from pictures.
// picartParts() returns raw project parts for finishProject() in core/projects.js.
import { moveD, circleD, ellipseD } from './geom.js';
import { bboxOf, FONTS } from './text.js';
import { compose } from './xtrees.js';
import { S, ring, seg, paint, placeOps, opsBox, strengthen } from './lineart.js';
import { or, and, andNot, erode } from './mask.js';

const TAU = Math.PI * 2;
const f = v => +v.toFixed(2);

export const PA_KINDS = {
  // crosses (one piece)
  floral: 'Cross with a flowering vine and a lily',
  gothic: 'Gothic cathedral cross with a rose window',
  lighthouse: 'Cross with a lighthouse, a boat and waves',
  chapel: 'Cross with a mountain chapel and a path',
  celtic: 'Celtic cross with a braid and two birds',
  chalice: 'Cross with a chalice and wheat',
  olive: 'Cross as an olive tree under the moon',
  wildrose: 'Cross with wild roses and leaves',
  mother: 'Cross with a mother holding her baby',
  angel: 'Cross with an angel and open wings',
  draped: 'Wooden cross with a draped cloth',
  thorns: 'Cross with a crown of thorns and a rose',
  dove: 'Cross with a dove and rays of light',
  grapes: 'Cross with a grapevine',
  nativity: 'Cross with the star of Bethlehem and a stable',
  village: 'Cross with a hill village and the sunrise',
  violin: 'Violin wall art with music notes',
  // engraving medallions
  m_heart: 'Medallion: heart with flames and a cross',
  m_hourglass: 'Medallion: hourglass with a rose',
  m_virgin: 'Medallion: praying Virgin with stars',
  m_archangel: 'Medallion: wings, sword and shield',
  m_moon: 'Medallion: crescent moon, stars and roses',
  m_lily: 'Medallion: lilies',
  m_dove: 'Medallion: dove with rays',
  m_violin: 'Medallion: violin and music notes',
  m_photo: 'Medallion: ornate frame for your own photo',
  // Lord's Prayer crosses (engraved)
  p_trefoil: "Lord's Prayer cross with trefoil ends, a heart with rays and grapevines",
  p_celtic: "Lord's Prayer cross with a ring and braids",
  p_vine: "Lord's Prayer cross with a vine border and a dove",
  p_angels: "Lord's Prayer cross with praying angels",
  p_filigree: "Lord's Prayer cross with filigree scrolls",
  // wall clocks (one piece)
  c_tree: 'Wall clock: tree of life with birds',
  c_cabin: 'Wall clock: cabin by a lake in the mountains',
  c_peony: 'Wall clock: big peony flower',
  c_music: 'Wall clock: treble clef and music notes',
  c_dove: 'Wall clock: dove with an olive branch',
  c_scroll: 'Wall clock: scrolls and leaves',
};
export const PA_GROUP = k => k.startsWith('m_') ? 'medal' : k.startsWith('c_') ? 'clock' : k.startsWith('p_') ? 'prayer' : 'cross';
export const PA_FRAMES = { baroque: 'Scrolls and shells (baroque)', laurel: 'Laurel wreath', beads: 'Beads and rings', plain: 'Two plain rings' };
export const PA_NUMS = { arabic: '1 to 12', roman: 'Roman (I to XII)', eastern: 'Arabic-Indic (١ to ١٢)', four: 'Only 12, 3, 6 and 9' };
export const PA_HANG = { keyhole: 'Keyhole slot (screw)', hole: 'Round hole (nail or cord)', none: 'No hole' };
export const PA_WORDS = {
  m_heart: 'Saleem', m_hourglass: 'Memento Mori', m_virgin: 'Ave Maria', m_archangel: 'Saleem', m_moon: 'Saleem', m_lily: 'Saleem', m_dove: 'Peace', m_violin: 'Saleem', m_photo: 'Saleem',
  c_tree: '', c_cabin: '', c_peony: '', c_music: '', c_dove: '', c_scroll: '',
};
// size: the longer side (crosses) or the width (medallions, clocks), mm: min, max, default
export const PA_SIZE = { cross: [200, 390, 300], medal: [80, 390, 200], clock: [220, 390, 300], prayer: [220, 390, 340] };

// ---------------------------------------------------------------- small drawing helpers (drawing units)
const PD = pts => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
const C = (x, y, r) => circleD(x, y, r);
const E = (x, y, rx, ry) => ellipseD(x, y, rx, ry);
const rot = ([x, y], a, cx = 0, cy = 0) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
// a leaf from base (x, y), length len, width wid, pointing at angle a (radians, 0 = right)
function leaf(x, y, len, wid, a) {
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, tx = x + dx * len, ty = y + dy * len;
  const p = (u, v) => `${f(x + dx * u + nx * v)} ${f(y + dy * u + ny * v)}`;
  return `M${f(x)} ${f(y)}C${p(len * 0.3, wid * 0.62)} ${p(len * 0.72, wid * 0.42)} ${f(tx)} ${f(ty)}C${p(len * 0.72, -wid * 0.42)} ${p(len * 0.3, -wid * 0.62)} ${f(x)} ${f(y)}Z`;
}
// a spiral line from the centre outward
function spiral(cx, cy, r0, r1, turns, a0 = 0, dir = 1, n = 60) {
  const p = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * TAU * turns * t, r = r0 + (r1 - r0) * t; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return p;
}
const st = (p, w0, w1 = w0, shape) => ({ p, w0, w1, shape });
function starPts(x, y, r, ri, n = 5, a0 = -Math.PI / 2) {
  const p = []; for (let i = 0; i < 2 * n; i++) { const a = a0 + Math.PI * i / n, rr = i % 2 ? ri : r; p.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]); } return p;
}
const star = (x, y, r, n = 5, ri = 0.42) => PD(starPts(x, y, r, r * ri, n));
const spark = (x, y, r) => PD(starPts(x, y, r, r * 0.22, 4, 0));
// a pine tree standing on (x, y): tiers of a zig-zag cone and a short trunk
function pine(x, y, h, w) {
  const tiers = 4, pts = [[x, y - h]];
  for (let i = 1; i <= tiers; i++) { const yy = y - h + h * 0.82 * i / tiers, ww = w / 2 * i / tiers; pts.push([x + ww, yy], [x + ww * 0.45, yy - h * 0.05]); }
  pts.push([x + w * 0.06, y - h * 0.18], [x + w * 0.06, y], [x - w * 0.06, y], [x - w * 0.06, y - h * 0.18]);
  for (let i = tiers; i >= 1; i--) { const yy = y - h + h * 0.82 * i / tiers, ww = w / 2 * i / tiers; pts.push([x - ww * 0.45, yy - h * 0.05], [x - ww, yy]); }
  return PD(pts);
}
// a small bird sitting, facing right (flip: left), body about s long
function bird(x, y, s, flip = false) {
  const P = [[-0.55, 0.05], [-0.95, 0.32], [-0.62, 0.3], [-0.3, 0.32], [0.1, 0.3], [0.38, 0.12], [0.5, -0.12], [0.48, -0.3], [0.38, -0.4], [0.24, -0.4], [0.14, -0.3], [0.62, -0.26], [0.18, -0.2], [0.05, -0.06], [-0.2, -0.08], [-0.42, -0.02]];
  return PD(P.map(([u, v]) => [x + (flip ? -u : u) * s, y + v * s]));
}
// a flying dove, wings up, facing right (flip: left), size s
function dove(x, y, s, flip = false) {
  const P = [[-0.9, 0.1], [-0.55, 0.0], [-0.3, -0.05], [-0.45, -0.55], [-0.2, -0.95], [-0.05, -0.55], [0.05, -0.15], [0.15, -0.65], [0.45, -0.95], [0.38, -0.45], [0.25, -0.08], [0.45, -0.1], [0.62, -0.2], [0.78, -0.14], [0.66, -0.06], [0.55, 0.08], [0.3, 0.22], [-0.1, 0.26], [-0.55, 0.25], [-0.95, 0.4]];
  return PD(P.map(([u, v]) => [x + (flip ? -u : u) * s, y + v * s]));
}
// a heart with its point down, centre (x, y), width w
function heart(x, y, w) {
  const h = w * 0.92, k = w / 2;
  return `M${f(x)} ${f(y + h * 0.5)}C${f(x - k * 0.25)} ${f(y + h * 0.3)} ${f(x - k * 1.02)} ${f(y + h * 0.02)} ${f(x - k * 1.0)} ${f(y - h * 0.18)}C${f(x - k * 0.98)} ${f(y - h * 0.5)} ${f(x - k * 0.25)} ${f(y - h * 0.62)} ${f(x)} ${f(y - h * 0.28)}C${f(x + k * 0.25)} ${f(y - h * 0.62)} ${f(x + k * 0.98)} ${f(y - h * 0.5)} ${f(x + k * 1.0)} ${f(y - h * 0.18)}C${f(x + k * 1.02)} ${f(y + h * 0.02)} ${f(x + k * 0.25)} ${f(y + h * 0.3)} ${f(x)} ${f(y + h * 0.5)}Z`;
}
// a five-petal flower: petals as fills, the middle a ring of small holes
function flower5(x, y, r, a0 = 0, petals = 5) {
  const fill = [], cut = [], hole = [];
  for (let i = 0; i < petals; i++) { const a = a0 + TAU * i / petals - Math.PI / 2; fill.push(leafRound(x, y, r, r * 0.95, a)); cut.push(st([[x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3], [x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78]], 1.4, 0, 'leaf')); }
  hole.push(C(x, y, r * 0.3));
  return { fill, cut, hole, ink: [ring(x, y, r * 0.22, r * 0.22, 2.4)], dots: Array.from({ length: 8 }, (_, i) => C(x + Math.cos(TAU * i / 8) * r * 0.42, y + Math.sin(TAU * i / 8) * r * 0.42, r * 0.07)) };
}
// a round-ended petal from (x, y) outward
function leafRound(x, y, len, wid, a) {
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const p = (u, v) => `${f(x + dx * u + nx * v)} ${f(y + dy * u + ny * v)}`;
  return `M${f(x)} ${f(y)}C${p(len * 0.2, wid * 0.55)} ${p(len * 1.05, wid * 0.62)} ${p(len, 0)}C${p(len * 1.05, -wid * 0.62)} ${p(len * 0.2, -wid * 0.55)} ${f(x)} ${f(y)}Z`;
}
// a rose seen from above: a round flower with a spiral of cut petals
function rose(x, y, r) {
  return { fill: [C(x, y, r)], cut: [st(spiral(x, y, r * 0.12, r * 0.82, 2.2, 0, 1, 70), 1.5, 2.2), st([[x - r * 0.95, y + r * 0.2], [x - r * 0.4, y + r * 0.55], [x + r * 0.2, y + r * 0.78]], 1.4, 0, 'leaf')] };
}
// leaves along a polyline, alternating sides
function leavesAlong(pts, every, len, wid, side0 = 1, skip = 1) {
  const out = []; let acc = 0, side = side0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay); acc += l;
    if (acc >= every && i > skip) {
      acc = 0; const a = Math.atan2(by - ay, bx - ax) + side * 0.85; out.push(leaf(bx, by, len, wid, a)); side = -side;
    }
  }
  return out;
}
// a leafy vine along a path: stem, big leaves both sides (each with a cut vein) and curls now and then
function vine(d, w = 4, every = 10, len = 15, wid = 8.5, curls = 3) {
  const ink = S(d, w, Math.max(2.6, w * 0.65)), fill = [], cut = [], pts = samples(d);
  let acc = 0, side = 1, n = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc < every) continue;
    acc = 0; n++;
    const [x, y] = pts[i], dir = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), a = dir + side * 0.95, L = len * (0.8 + 0.35 * ((n * 7) % 3) / 2);
    if (curls && n % curls === 0) {
      const cx = x + Math.cos(a) * 8, cy = y + Math.sin(a) * 8;
      ink.push(st([[x, y], [cx, cy]], 2.6), st(spiral(cx + Math.cos(a) * 4.5, cy + Math.sin(a) * 4.5, 0.6, 4.5, 1.25, a + Math.PI, side), 2.6));
    } else {
      fill.push(leaf(x, y, L, wid, a));
      cut.push(st([[x + Math.cos(a) * L * 0.18, y + Math.sin(a) * L * 0.18], [x + Math.cos(a) * L * 0.8, y + Math.sin(a) * L * 0.8]], 1.3, 0, 'leaf'));
    }
    side = -side;
  }
  return { ink, fill, cut };
}
// a curve sampled into points (for leaves along it)
function samples(d) { return S(d, 1)[0]?.p || []; }
// a cloud: a row of bumps on a flat base
function cloud(x, y, w) {
  const r = w / 5, out = [];
  out.push(E(x, y, w / 2, r * 0.7));
  for (const [u, v, s] of [[-0.3, -0.25, 0.9], [0, -0.45, 1.15], [0.3, -0.25, 0.95], [-0.45, 0, 0.7], [0.45, 0, 0.75]]) out.push(C(x + u * w, y + v * r * 1.6, r * s));
  return out;
}
// sea: rows of wavy lines between x0 and x1
function waveRows(x0, x1, y0, y1, rows, amp = 2.2, len = 22, w = 2.6) {
  const out = [];
  for (let i = 0; i < rows; i++) {
    const y = y0 + (y1 - y0) * i / Math.max(1, rows - 1), p = [];
    for (let x = x0; x <= x1 + 0.1; x += 2) p.push([x, y + amp * Math.sin((x - x0) / len * TAU + i * 1.7)]);
    out.push(st(p, w));
  }
  return out;
}
// a breaking wave: a curl with a long back, from (x, y), size s, facing right (dir 1) or left (-1)
function curlWave(x, y, s, dir = 1) {
  const P = (u, v) => `${f(x + dir * u * s)} ${f(y + v * s)}`;
  const body = `M${P(-1, 0.4)}C${P(-0.6, 0.38)} ${P(-0.2, 0.1)} ${P(0.05, -0.35)}C${P(0.25, -0.7)} ${P(0.75, -0.72)} ${P(0.85, -0.38)}C${P(0.95, -0.05)} ${P(0.6, 0.1)} ${P(0.45, -0.12)}C${P(0.62, -0.2)} ${P(0.55, -0.42)} ${P(0.4, -0.38)}C${P(0.15, -0.3)} ${P(0.1, 0.1)} ${P(0.4, 0.3)}C${P(0.6, 0.42)} ${P(0.9, 0.42)} ${P(1, 0.4)}Z`;
  return { fill: [body], cut: [...S(`M${P(-0.75, 0.32)}C${P(-0.4, 0.25)} ${P(-0.1, 0.0)} ${P(0.1, -0.3)}`, 1.6, 0.6, 'leaf'), ...S(`M${P(-0.5, 0.38)}C${P(-0.2, 0.3)} ${P(0.05, 0.12)} ${P(0.18, -0.1)}`, 1.4, 0.4, 'leaf')] };
}
const merge = (...os) => { const o = { fill: [], hole: [], ink: [], cut: [] }; for (const x of os) for (const k of Object.keys(o)) if (x[k]) o[k].push(...x[k]); if (os.some(x => x.dots)) o.fill.push(...os.flatMap(x => x.dots || [])); return o; };
// a church: walls, a roof, a bell tower with a cross; door and windows open
function church(x, y, s) {
  const w = 34 * s, h = 22 * s, rh = 14 * s, tw = 10 * s;
  const fill = [PD([[x - w / 2, y], [x - w / 2, y - h], [x - w / 2 - 2 * s, y - h], [x - w / 6, y - h - rh], [x + w / 2 + 2 * s, y - h], [x + w / 2, y - h], [x + w / 2, y]]),
    PD([[x + w / 2 - tw - 2 * s, y - h], [x + w / 2 - tw - 2 * s, y - h - rh - 14 * s], [x + w / 2 - tw / 2 - 2 * s, y - h - rh - 22 * s], [x + w / 2 - 2 * s, y - h - rh - 14 * s], [x + w / 2 - 2 * s, y - h]])];
  const cx = x + w / 2 - tw / 2 - 2 * s, cy = y - h - rh - 22 * s;
  const ink = [seg(cx, cy, cx, cy - 10 * s, 2.6), seg(cx - 4 * s, cy - 6.5 * s, cx + 4 * s, cy - 6.5 * s, 2.6)];
  const hole = [`M${f(x - w / 6 - 4 * s)} ${f(y)}L${f(x - w / 6 - 4 * s)} ${f(y - 9 * s)}C${f(x - w / 6 - 4 * s)} ${f(y - 14 * s)} ${f(x - w / 6 + 4 * s)} ${f(y - 14 * s)} ${f(x - w / 6 + 4 * s)} ${f(y - 9 * s)}L${f(x - w / 6 + 4 * s)} ${f(y)}Z`,
    PD([[x - w / 2 + 3.5 * s, y - 9 * s], [x - w / 2 + 3.5 * s, y - 16 * s], [x - w / 2 + 8.5 * s, y - 16 * s], [x - w / 2 + 8.5 * s, y - 9 * s]]),
    `M${f(cx - 2.6 * s)} ${f(y - h - rh - 6 * s)}L${f(cx - 2.6 * s)} ${f(y - h - rh - 10 * s)}C${f(cx - 2.6 * s)} ${f(y - h - rh - 14 * s)} ${f(cx + 2.6 * s)} ${f(y - h - rh - 14 * s)} ${f(cx + 2.6 * s)} ${f(y - h - rh - 10 * s)}L${f(cx + 2.6 * s)} ${f(y - h - rh - 6 * s)}Z`];
  return { fill, ink, hole };
}
// a little house with a pitched roof and one window
function house(x, y, s) {
  return { fill: [PD([[x - 9 * s, y], [x - 9 * s, y - 10 * s], [x - 11 * s, y - 10 * s], [x, y - 19 * s], [x + 11 * s, y - 10 * s], [x + 9 * s, y - 10 * s], [x + 9 * s, y]])], hole: [PD([[x - 3 * s, y - 4 * s], [x - 3 * s, y - 9 * s], [x + 3 * s, y - 9 * s], [x + 3 * s, y - 4 * s]])] };
}
// wheat: a bent stem with kernels both sides, from (x, y) along angle a
function wheat(x, y, len, a, bend = 0.25) {
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20, aa = a + bend * t * t; pts.push([x + Math.cos(aa) * len * t, y + Math.sin(aa) * len * t]); }
  const fill = [];
  for (let i = 9; i < 20; i += 2) {
    const [px, py] = pts[i], [qx, qy] = pts[i + 1], dir = Math.atan2(qy - py, qx - px);
    fill.push(leaf(px, py, len * 0.16, len * 0.07, dir - 0.55), leaf(px, py, len * 0.16, len * 0.07, dir + 0.55));
  }
  const [ex, ey] = pts[20]; fill.push(leaf(pts[19][0], pts[19][1], len * 0.14, len * 0.06, Math.atan2(ey - pts[19][1], ex - pts[19][0])));
  return { ink: [st(pts, 2.6)], fill };
}
// a grape bunch hanging from (x, y)
function grapes(x, y, s) {
  const fill = [], rows = [3, 4, 3, 3, 2, 1];
  let yy = y + 4 * s;
  rows.forEach((n, i) => { for (let j = 0; j < n; j++) fill.push(C(x + (j - (n - 1) / 2) * 6.4 * s, yy, 3.3 * s)); yy += 5.6 * s; });
  fill.push(leaf(x + 1 * s, y + 1 * s, 16 * s, 12 * s, -0.5));
  return { fill, ink: [st([[x, y - 4 * s], [x, y + 4 * s]], 2.6)] };
}
// a treble clef as one long stroke, height h, centre (x, y)
function clef(x, y, h) {
  const k = h / 100;
  const d = `M${f(x + 6 * k)} ${f(y + 46 * k)}C${f(x + 10 * k)} ${f(y + 54 * k)} ${f(x - 6 * k)} ${f(y + 60 * k)} ${f(x - 10 * k)} ${f(y + 50 * k)}` +
    `M${f(x + 4 * k)} ${f(y + 48 * k)}L${f(x - 4 * k)} ${f(y - 30 * k)}C${f(x - 6 * k)} ${f(y - 46 * k)} ${f(x + 10 * k)} ${f(y - 56 * k)} ${f(x + 8 * k)} ${f(y - 38 * k)}` +
    `C${f(x + 6 * k)} ${f(y - 22 * k)} ${f(x - 24 * k)} ${f(y - 8 * k)} ${f(x - 22 * k)} ${f(y + 12 * k)}C${f(x - 20 * k)} ${f(y + 30 * k)} ${f(x + 16 * k)} ${f(y + 30 * k)} ${f(x + 16 * k)} ${f(y + 12 * k)}` +
    `C${f(x + 16 * k)} ${f(y - 2 * k)} ${f(x - 4 * k)} ${f(y - 2 * k)} ${f(x - 4 * k)} ${f(y + 10 * k)}`;
  return { ink: S(d, 4.2, 3), fill: [C(x - 8 * k, y + 50 * k, 5 * k)] };
}
// a music note: a head and a stem (and a flag)
function note(x, y, s, flag = true) {
  return { fill: [E(x, y, 4.2 * s, 3 * s)], ink: [seg(x + 3.6 * s, y - 1, x + 3.6 * s, y - 20 * s, 2.6), ...(flag ? S(`M${f(x + 3.6 * s)} ${f(y - 20 * s)}C${f(x + 9 * s)} ${f(y - 16 * s)} ${f(x + 10 * s)} ${f(y - 12 * s)} ${f(x + 8 * s)} ${f(y - 8 * s)}`, 2.6) : [])] };
}
function notes2(x, y, s) {
  return { fill: [E(x, y, 4.2 * s, 3 * s), E(x + 14 * s, y - 3 * s, 4.2 * s, 3 * s)], ink: [seg(x + 3.6 * s, y - 1, x + 3.6 * s, y - 20 * s, 2.6), seg(x + 17.6 * s, y - 4, x + 17.6 * s, y - 23 * s, 2.6), seg(x + 3.6 * s, y - 20 * s, x + 17.6 * s, y - 23 * s, 3.6)] };
}
// a violin body outline (path) centred at (x, y), height h
function violinD(x, y, h) {
  const k = h / 100, P = (u, v) => `${f(x + u * k)} ${f(y + v * k)}`;
  return `M${P(0, -40)}C${P(14, -40)} ${P(22, -36)} ${P(22, -26)}C${P(22, -18)} ${P(12, -16)} ${P(12, -8)}C${P(12, -1)} ${P(25, 4)} ${P(25, 20)}C${P(25, 36)} ${P(14, 42)} ${P(0, 42)}C${P(-14, 42)} ${P(-25, 36)} ${P(-25, 20)}C${P(-25, 4)} ${P(-12, -1)} ${P(-12, -8)}C${P(-12, -16)} ${P(-22, -18)} ${P(-22, -26)}C${P(-22, -36)} ${P(-14, -40)} ${P(0, -40)}Z`;
}
function fHole(x, y, h, flip = false) {
  const k = h / 100, s = flip ? -1 : 1, P = (u, v) => `${f(x + s * u * k)} ${f(y + v * k)}`;
  return [...S(`M${P(-3, -12)}C${P(3, -10)} ${P(-4, 0)} ${P(0, 4)}C${P(4, 8)} ${P(-3, 14)} ${P(3, 15)}`, 2.2, 2.2), ];
}

// ---------------------------------------------------------------- cross outlines (200 × 300 box)
// each returns a list of closed paths, grown inward by e (the window is outline(border))
const CX = 100, A = 34, AY0 = 72, AY1 = 140, MID = (AY0 + AY1) / 2;
function latin(e = 0, o = {}) {
  const a = o.a ?? A, y0 = o.ay0 ?? AY0, y1 = o.ay1 ?? AY1, T = (o.top ?? 0) + e, B = (o.bot ?? 300) - e, L = (o.left ?? 0) + e, R = (o.right ?? 200) - e;
  return [PD([[CX - a + e, T], [CX + a - e, T], [CX + a - e, y0 + e], [R, y0 + e], [R, y1 - e], [CX + a - e, y1 - e], [CX + a - e, B], [CX - a + e, B], [CX - a + e, y1 - e], [L, y1 - e], [L, y0 + e], [CX - a + e, y0 + e]])];
}
function flare(e = 0, fl = 12) {
  const a = A - 4;
  return [PD([[CX - a - fl + e * 1.2, e], [CX + a + fl - e * 1.2, e], [CX + a - e, AY0 + e], [200 - e, AY0 - fl + e * 1.2], [200 - e, AY1 + fl - e * 1.2], [CX + a - e, AY1 - e], [CX + a + fl * 1.4 - e * 1.2, 300 - e], [CX - a - fl * 1.4 + e * 1.2, 300 - e], [CX - a + e, AY1 - e], [e, AY1 + fl - e * 1.2], [e, AY0 - fl + e * 1.2], [CX - a + e, AY0 + e]])];
}
function budded(e = 0) {
  const r = A * 1.18 - e;
  return [...latin(e, { top: 22, bot: 278, left: 22, right: 178 }), C(CX, 32, r), C(CX, 268, r), C(32, MID, r), C(168, MID, r)];
}
function pointed(e = 0) {
  const a = A, p = 26, T = 22, B = 300, L = 22, R = 178, ee = e * 1.9;
  return [PD([[CX - a + e, T + e], [CX, T - p + ee], [CX + a - e, T + e], [CX + a - e, AY0 + e], [R - e, AY0 + e], [R + p - ee, MID], [R - e, AY1 - e], [CX + a - e, AY1 - e], [CX + a - e, B - e], [CX - a + e, B - e], [CX - a + e, AY1 - e], [L + e, AY1 - e], [L - p + ee, MID], [L + e, AY0 + e], [CX - a + e, AY0 + e]])];
}
function rough(e = 0) { // a cross of two rough beams, ends cut a little crooked
  const a = 30, y0 = 80, y1 = 136;
  return [PD([[CX - a + e, 6 + e], [CX - 8, 2 + e], [CX + 6, 8 + e], [CX + a - e, 3 + e], [CX + a - e, y0 + e], [194 - e, y0 - 2 + e], [198 - e, (y0 + y1) / 2], [192 - e, y1 + 1 - e], [CX + a - e, y1 - e], [CX + a - e, 296 - e], [CX + 6, 300 - e], [CX - 10, 294 - e], [CX - a + e, 298 - e], [CX - a + e, y1 - e], [4 + e, y1 + 2 - e], [2 + e, (y0 + y1) / 2 + 6], [6 + e, y0 + e], [CX - a + e, y0 + e]])];
}
const OUTLINES = { latin: e => latin(e), flare: e => flare(e), budded, pointed, rough, celtic: e => latin(e, { a: 28, ay0: 80, ay1: 136 }) };

// ---------------------------------------------------------------- the cross scenes
// each returns { outline, window: true|false, ops: [ ... ], extra: [ ... ] (drawn after the clip), hang: [x, y] }
const SCENE = {
  floral() {
    const st1 = 'M100 296C80 272 120 252 100 226C82 204 118 184 100 160C88 144 110 126 100 108C92 90 108 70 100 50C94 36 104 20 100 6';
    const st2 = 'M100 296C120 272 80 252 100 226C118 204 82 184 100 160C112 144 90 126 100 108';
    const armL = 'M100 108C84 94 66 120 48 104C36 94 22 104 6 102', armR = 'M100 108C116 94 134 120 152 104C164 94 178 104 194 102';
    const armL2 = 'M100 110C80 124 64 98 44 114C32 122 20 112 8 116', armR2 = 'M100 110C120 124 136 98 156 114C168 122 180 112 192 116';
    const parts = [vine(st1, 4.6, 9, 16, 9.5), vine(st2, 3.4, 11, 13, 8, 2), vine(armL, 3.6, 9, 13, 8), vine(armR, 3.6, 9, 13, 8), vine(armL2, 2.8, 12, 11, 7, 2), vine(armR2, 2.8, 12, 11, 7, 2)];
    const lily = { fill: [leaf(100, 196, 30, 13, -Math.PI / 2), leaf(100, 196, 27, 12, -Math.PI / 2 - 0.8), leaf(100, 196, 27, 12, -Math.PI / 2 + 0.8), leaf(100, 196, 20, 10, Math.PI / 2 - 1.9), leaf(100, 196, 20, 10, Math.PI / 2 + 1.9)], cut: [st([[100, 190], [100, 172]], 1.6, 0, 'leaf'), st([[96, 192], [82, 180]], 1.4, 0, 'leaf'), st([[104, 192], [118, 180]], 1.4, 0, 'leaf')] };
    const fl = flower5(100, 106, 22, 0.3), top = flower5(100, 40, 13, 0), r1 = rose(32, 108, 9), r2 = rose(168, 108, 9);
    return { outline: 'budded', ops: [merge(...parts), merge(lily), merge(fl), merge(top), merge(r1, r2)], hang: [100, 16] };
  },
  gothic() {
    const ink = [], hole = [], fill = [];
    // rose window at the crossing
    ink.push(ring(CX, MID, 30, 30, 4), ring(CX, MID, 9, 9, 3));
    for (let i = 0; i < 8; i++) { const a = TAU * i / 8; ink.push(seg(CX + 9 * Math.cos(a), MID + 9 * Math.sin(a), CX + 30 * Math.cos(a), MID + 30 * Math.sin(a), 2.6)); }
    for (let i = 0; i < 8; i++) { const a = TAU * (i + 0.5) / 8; fill.push(C(CX + 22 * Math.cos(a), MID + 22 * Math.sin(a), 3.2)); }
    // lancet arches down the stem, in the arms and in the head
    const arch = (x0, x1, yb, yt) => { const xm = (x0 + x1) / 2, w = x1 - x0; return S(`M${f(x0)} ${f(yb)}L${f(x0)} ${f(yt + w * 0.6)}C${f(x0)} ${f(yt + w * 0.2)} ${f(xm - w * 0.1)} ${f(yt + w * 0.05)} ${f(xm)} ${f(yt)}C${f(xm + w * 0.1)} ${f(yt + w * 0.05)} ${f(x1)} ${f(yt + w * 0.2)} ${f(x1)} ${f(yt + w * 0.6)}L${f(x1)} ${f(yb)}`, 2.8); };
    ink.push(...arch(80, 120, 272, 150), ...arch(88, 100, 262, 186), ...arch(100, 112, 262, 186), ...arch(84, 116, 66, 10));
    for (const x of [28, 52, 148, 172]) ink.push(...arch(x - 9, x + 9, 132, 84));
    ink.push(seg(72, 150, 72, 288, 3), seg(128, 150, 128, 288, 3), seg(66, 288, 134, 288, 4), seg(68, 278, 132, 278, 3));
    // trefoils
    for (const [x, y, r] of [[100, 32, 4], [100, 168, 3.6], [28, 98, 3], [52, 98, 3], [148, 98, 3], [172, 98, 3]]) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + TAU * i / 3; ink.push(ring(x + r * Math.cos(a), y + r * Math.sin(a), r * 0.75, r * 0.75, 2.4)); }
    // pinnacles on the head and the arm ends: small crosses
    const extra = { ink: [seg(CX, -14, CX, 2, 3), seg(CX - 6, -8, CX + 6, -8, 3), seg(-12, MID, 2, MID, 3), seg(-6, MID - 6, -6, MID + 6, 3), seg(198, MID, 212, MID, 3), seg(206, MID - 6, 206, MID + 6, 3)] };
    return { outline: 'pointed', ops: [{ ink, fill, hole }], extra: [extra], hang: [100, 34] };
  },
  lighthouse() {
    const fill = [], ink = [], hole = [], cut = [];
    // lighthouse on a rock at the top of the stem, beam to the right, a little house
    fill.push(PD([[86, 64], [90, 22], [104, 22], [108, 64]]), PD([[86, 22], [108, 22], [104, 14], [90, 14]]), C(97, 10, 3.4), PD([[70, 70], [80, 60], [118, 58], [130, 70]]));
    hole.push(PD([[91, 20], [91, 15.5], [103, 15.5], [103, 20]]));
    cut.push(st([[92, 34], [102, 34]], 1.6), st([[91, 48], [103, 48]], 1.6));
    ink.push(seg(108, 18, 134, 8, 2.8), seg(108, 18, 134, 26, 2.8));
    const h = house(118, 60, 0.9); fill.push(...h.fill); hole.push(...h.hole);
    // clouds along the top of the arms, the sea horizon
    for (const [x, y, w] of [[22, 80, 32], [60, 79, 26], [176, 80, 32], [142, 78, 24]]) fill.push(...cloud(x, y, w));
    ink.push(...waveRows(4, 196, 104, 130, 4, 1.6, 18, 2.6));
    // a sailing boat at the crossing
    fill.push(PD([[78, 110], [124, 110], [116, 120], [86, 120]]), PD([[101, 106], [101, 64], [128, 106]]), PD([[98, 106], [98, 74], [80, 106]]));
    cut.push(st([[105, 98], [118, 98]], 1.4, 0, 'leaf'), st([[90, 98], [96, 82]], 1.4, 0, 'leaf'));
    // big waves down the stem
    const w1 = curlWave(100, 170, 30, 1), w2 = curlWave(100, 214, 30, -1), w3 = curlWave(100, 258, 30, 1);
    ink.push(...waveRows(70, 130, 140, 150, 2, 2, 14, 2.6), ...waveRows(70, 130, 282, 292, 2, 2, 12, 2.6));
    return { outline: 'latin', ops: [{ fill, ink, hole, cut }, merge(w1), merge(w2), merge(w3)], hang: [100, 40] };
  },
  chapel() {
    const fill = [], ink = [], hole = [], cut = [];
    // the sky is open; the mountains, hills, trees and chapel are wood; the stem is the hillside with a path
    const sky = PD([[71, 5], [129, 5], [129, 77], [195, 77], [195, 124], [5, 124], [5, 77], [71, 77]]);
    fill.push(PD([[64, 72], [92, 8], [100, 20], [108, 4], [136, 72]]));
    cut.push(st([[92, 14], [86, 34], [90, 44]], 1.8, 0.6), st([[108, 10], [114, 30], [110, 42]], 1.8, 0.6), st([[100, 24], [100, 40]], 1.6, 0.4), st([[80, 50], [88, 62]], 1.6, 0.4), st([[120, 50], [114, 62]], 1.6, 0.4));
    fill.push(PD([[0, 122], [22, 94], [40, 106], [64, 86], [90, 118], [100, 140], [0, 140]]), PD([[200, 122], [178, 92], [160, 104], [136, 84], [110, 118], [100, 140], [200, 140]]));
    cut.push(st([[22, 98], [28, 108]], 1.6, 0.4), st([[178, 96], [172, 106]], 1.6, 0.4), st([[64, 90], [58, 104]], 1.6, 0.4), st([[136, 88], [142, 102]], 1.6, 0.4));
    for (const [x, y, h] of [[12, 128, 30], [30, 132, 24], [48, 126, 28], [152, 126, 28], [170, 132, 24], [188, 128, 30]]) { fill.push(pine(x, y, h, h * 0.55)); cut.push(...S(pine(x, y, h, h * 0.55), 1.5)); }
    const c = church(100, 134, 1.3); fill.push(...c.fill); ink.push(...c.ink); cut.push(...c.fill.flatMap(d => S(d, 1.7)));
    const path = 'M94 140C84 160 112 172 104 192C96 212 76 222 90 244C100 262 120 272 112 296L126 296C132 270 112 256 104 240C96 224 118 212 118 192C118 170 98 160 106 140Z';
    for (const [x, y] of [[80, 162], [120, 208], [78, 252], [124, 270], [82, 198], [118, 172], [86, 280], [122, 236]]) cut.push(st([[x - 5, y], [x - 2, y - 7]], 1.6, 0.4, 'leaf'), st([[x + 1, y], [x + 3, y - 8]], 1.6, 0.4, 'leaf'), st([[x + 5, y], [x + 8, y - 6]], 1.6, 0.4, 'leaf'));
    cut.push(...S('M70 176C76 172 80 172 84 176M116 256C122 252 126 252 130 256M72 226C78 222 82 222 86 226', 1.8, 0.6, 'leaf'));
    return { outline: 'latin', window: false, ops: [{ hole: [sky] }, { fill, cut }, { hole: [...c.hole, path] }, { fill: [E(106, 216, 4, 2.4), E(98, 256, 4, 2.4), E(116, 282, 4, 2.2), E(104, 168, 3.6, 2.2)], ink }], hang: [100, 46] };
  },
  celtic() {
    const ink = [], fill = [], cut = [];
    // the ring: a band with a running braid of slits
    const R = 58, ringOps = [{ fill: [C(CX, 108, R + 8)] }, { hole: [C(CX, 108, R - 8)] }];
    for (let i = 0; i < 28; i++) { const a = TAU * i / 28; cut.push(st([rot([CX + R - 4, 108], a + 0.04, CX, 108), rot([CX + R + 4, 108], a + 0.16, CX, 108)], 1.6, 0, 'leaf')); }
    // braid down the stem: two strands crossing
    for (let s = 0; s < 2; s++) { const p = []; for (let y = 136; y <= 292; y += 2) p.push([CX + 16 * Math.sin((y - 136) / 52 * TAU + s * Math.PI), y]); ink.push(st(p, 4.2)); }
    for (let y = 136 + 13; y < 292; y += 26) cut.push(st([[CX - 4, y - 3], [CX + 4, y + 3]], 1.8, 0, 'leaf'));
    // two birds face to face over the crossing, spirals in the arms and the head
    fill.push(bird(82, 104, 34, false), bird(118, 104, 34, true));
    for (const [x, y, d] of [[36, 108, 1], [164, 108, -1], [CX, 44, 1]]) { ink.push(st(spiral(x, y, 1, 12, 1.6, 0, d), 2.8), st(spiral(x, y, 1, 12, 1.6, Math.PI, d), 2.8)); }
    ink.push(seg(60, 108, 74, 108, 3), seg(126, 108, 140, 108, 3), seg(CX, 60, CX, 84, 3));
    return { outline: 'celtic', pre: ringOps, ops: [{ ink, fill }, { cut }], hang: [100, 18] };
  },
  chalice() {
    const fill = [], ink = [], hole = [], cut = [];
    // host with a cross above the cup
    ink.push(ring(CX, 66, 18, 18, 3.4), seg(CX, 54, CX, 78, 3.4), seg(CX - 8, 62, CX + 8, 62, 3.4));
    // the cup, knot, stem and foot
    fill.push('M72 88L128 88C126 112 116 124 106 128L104 140L112 146L108 152L104 152L104 210C104 222 116 232 132 242L132 252L68 252L68 242C84 232 96 222 96 210L96 152L92 152L88 146L96 140L94 128C84 124 74 112 72 88Z');
    for (let x = 80; x <= 120; x += 8) cut.push(st([[x, 94], [x + (CX - x) * 0.25, 118]], 2, 0.6, 'leaf'));
    cut.push(st([[74, 246], [126, 246]], 1.6), st([[100, 160], [100, 206]], 1.8, 0.6, 'leaf'));
    // wheat ears in the arms, leaves along the stem
    for (const [x, y, a, b] of [[86, 110, Math.PI + 0.2, -0.4], [86, 118, Math.PI + 0.45, -0.3], [114, 110, -0.2, 0.4], [114, 118, -0.45, 0.3]]) { const w = wheat(x, y, 80, a, b); fill.push(...w.fill); ink.push(...w.ink); }
    for (const [y, s] of [[170, 1], [196, -1], [222, 1]]) fill.push(leaf(96, y, 22, 9, Math.PI + 0.6 * s), leaf(104, y, 22, 9, -0.6 * s));
    fill.push(leaf(CX, 44, 26, 10, -Math.PI / 2), leaf(CX - 4, 46, 22, 9, -Math.PI / 2 - 0.6), leaf(CX + 4, 46, 22, 9, -Math.PI / 2 + 0.6));
    return { outline: 'flare', ops: [{ fill, ink }, { hole, cut }], hang: [100, 20] };
  },
  olive() {
    const ink = [], fill = [], cut = [];
    for (const s2 of [-1, 0, 1]) { const p = []; for (let y = 290; y >= 118; y -= 3) { const t = (290 - y) / 172; p.push([CX + s2 * 12 * (1 - t * 0.45) + 8 * Math.sin(t * 6 + s2 * 2), y]); } ink.push(st(p, 7, 4.6)); }
    ink.push(...S('M84 290C70 282 54 288 40 296M116 290C130 282 146 288 160 296M92 290C86 280 74 276 66 280M108 290C114 280 126 276 134 280', 4.4, 2.6));
    const br = ['M100 120C80 108 56 120 32 104C20 96 12 100 4 96', 'M100 120C120 108 144 120 168 104C180 96 188 100 196 96', 'M100 120C94 96 106 70 98 44C94 30 100 16 100 4',
      'M96 118C78 132 56 126 36 134C24 138 14 134 6 136', 'M104 118C122 132 144 126 164 134C176 138 186 134 194 136', 'M98 84C88 70 78 62 72 50', 'M102 76C112 62 120 56 128 46'];
    const parts = br.map((d, i) => vine(d, i < 3 ? 4.6 : 3, 8, i < 3 ? 13 : 11, 6, 0));
    // the moon and stars in the head
    fill.push('M114 22C110 34 116 46 128 48C122 54 112 56 104 52C94 46 92 34 98 26C102 20 108 18 114 18C112 20 112 20 114 22Z', spark(80, 26, 5), spark(86, 58, 3.6));
    // a kneeling figure in prayer on a rock at the crossing (a simple robed shape, no face)
    fill.push('M82 140C80 128 86 116 94 110C92 104 92 96 98 92C104 88 112 92 112 100C112 104 110 108 106 110C114 116 118 124 116 132L124 134L126 140Z', E(108, 94, 7.5, 8), E(104, 142, 24, 5));
    cut.push(...S('M92 120C96 126 100 132 104 136M100 114C104 120 110 126 114 130', 1.4, 0.4, 'leaf'));
    return { outline: 'latin', window: true, ops: [{ ink }, merge(...parts), { fill }, { cut }], hang: [100, 12] };
  },
  wildrose() {
    const fill = [], ink = [], cut = [];
    const vd = 'M100 296C80 272 120 252 100 228C80 204 120 184 100 160C88 146 96 130 100 120';
    ink.push(...S(vd, 4.6, 3.4));
    const vp = samples(vd);
    for (let i = 10; i < vp.length; i += 14) { const [x, y] = vp[i]; ink.push(st([[x, y], [x + (i % 28 ? 6 : -6), y - 4]], 2.6, 0.8)); }
    // serrated leaves: leaves with a cut middle rib
    for (const [x, y, a] of [[90, 248, Math.PI + 0.5], [110, 204, -0.5], [90, 176, Math.PI + 0.6], [112, 270, -0.4], [36, 96, Math.PI - 0.3], [164, 96, -0.3 + 0], [36, 120, Math.PI + 0.4], [164, 120, 0.4], [100, 40, -Math.PI / 2], [86, 50, -Math.PI / 2 - 0.7], [114, 50, -Math.PI / 2 + 0.7]]) {
      fill.push(leaf(x, y, 26, 13, a)); cut.push(st([[x + Math.cos(a) * 4, y + Math.sin(a) * 4], [x + Math.cos(a) * 21, y + Math.sin(a) * 21]], 1.4, 0, 'leaf'));
    }
    const vv = merge(vine('M100 120C80 104 60 120 40 106C30 100 18 104 6 104', 3.6, 10, 14, 8), vine('M100 120C120 104 140 120 160 106C170 100 182 104 194 104', 3.6, 10, 14, 8), vine('M100 120C92 100 108 80 100 60C96 48 102 34 100 20', 3.4, 10, 13, 7.5)); ink.push(...vv.ink); fill.push(...vv.fill); cut.push(...vv.cut);
    const r1 = flower5(76, 96, 22, 0.2), r2 = flower5(122, 110, 26, 0.6), bud = { fill: [leaf(150, 70, 18, 11, -1.1), leaf(150, 70, 10, 10, -1.6)] };
    ink.push(...S('M150 70C146 80 140 90 132 96', 2.6));
    return { outline: 'budded', ops: [{ ink, fill }, { cut }, merge(r1), merge(r2), merge(bud)], hang: [100, 18] };
  },
  mother() {
    const fill = [], ink = [], cut = [], hole = [];
    // halo behind the head
    ink.push(ring(98, 52, 30, 30, 3.4));
    // the mother: a veil over head and shoulders falling to a long robe
    fill.push('M98 26C112 26 120 38 120 52C122 60 128 66 134 74C150 94 140 130 132 160C126 200 130 250 140 296L60 296C70 250 74 200 68 160C60 130 50 96 66 74C72 66 76 60 76 52C76 38 84 26 98 26Z');
    hole.push(E(98, 52, 11, 14));
    // the baby wrapped in a blanket in her arms, head on her shoulder
    fill.push(E(92, 98, 9, 9));
    hole.push('M74 108C88 104 112 108 124 120C130 128 126 140 116 142C100 144 82 138 72 126C68 120 68 112 74 108Z');
    fill.push('M78 112C90 108 110 112 120 122C124 128 120 136 112 137C98 138 84 132 77 124C74 119 74 114 78 112Z');
    cut.push(...S('M84 116C94 118 104 122 112 130M86 124C96 126 104 128 110 134', 1.5, 0.6, 'leaf'));
    // folds of the robe
    cut.push(...S('M86 150C82 190 80 240 78 290M100 148C100 200 100 250 100 290M114 150C118 190 122 240 124 290M74 84C70 100 72 120 76 136M124 84C130 100 128 120 124 136', 1.8, 0.8, 'leaf'));
    // folds in the sleeves along the arms of the cross
    ink.push(...S('M8 100C30 94 50 98 66 104M8 116C30 112 50 116 70 120M192 100C170 94 150 98 134 104M192 116C170 112 150 116 130 120', 3, 2.6));
    return { outline: 'flare', ops: [{ ink }, { fill }, { hole }, { fill: fill.slice(1) , hole: [] }, { cut }], hang: [100, 14] };
  },
  angel() {
    const fill = [], ink = [], cut = [], hole = [];
    ink.push(ring(CX, 38, 20, 20, 3.4));
    fill.push(E(CX, 40, 10, 12));
    hole.push(E(CX, 41, 6.5, 8.5));
    // the robe down the stem, hands folded at the chest
    fill.push('M88 54C80 60 74 74 72 90C70 140 72 210 70 290L130 290C128 210 130 140 128 90C126 74 120 60 112 54C106 58 94 58 88 54Z');
    cut.push(...S('M84 120C82 170 82 230 80 286M100 116C100 170 100 230 100 286M116 120C118 170 118 230 120 286', 1.8, 0.8, 'leaf'));
    cut.push(...S('M88 92C94 100 106 100 112 92M90 100C96 104 104 104 110 100', 1.6, 0.6, 'leaf'));
    // two wings along the arms: three rows of long feathers reaching out, each with a cut vein
    for (const s2 of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const n = 7 - row, y0 = 80 + row * 16;
        for (let i = 0; i < n; i++) {
          const x = CX + s2 * (24 + i * 9), y = y0 + i * 2.2, a = (s2 > 0 ? 0 : Math.PI) + s2 * (0.35 + row * 0.18 + i * 0.03), L = 26 - row * 4 + i * 1.2;
          fill.push(leafRound(x, y, L, 9 - row, a)); cut.push(st([[x + Math.cos(a) * 4, y + Math.sin(a) * 4], [x + Math.cos(a) * L * 0.85, y + Math.sin(a) * L * 0.85]], 1.3, 0, 'leaf'));
        }
      }
      ink.push(...S(`M${CX + s2 * 18} 78C${CX + s2 * 50} 70 ${CX + s2 * 76} 72 ${CX + s2 * 98} 76`, 4.4, 2.6));
    }
    return { outline: 'latin', ops: [{ ink }, { fill: fill.slice(0, 2) }, { hole }, { fill: fill.slice(2) }, { cut }], hang: [100, 14] };
  },
  draped() {
    const fill = [], cut = [];
    // wood grain slits along both beams
    for (let x = 78; x <= 122; x += 9) cut.push(...S(`M${x} 14C${x + 3} 40 ${x - 3} 60 ${x} 78`, 1.6, 0.4, 'leaf'), ...S(`M${x} 150C${x + 4} 200 ${x - 4} 240 ${x} 290`, 1.6, 0.4, 'leaf'));
    for (let y = 90; y <= 128; y += 9) cut.push(...S(`M10 ${y}C30 ${y + 3} 50 ${y - 3} 68 ${y}`, 1.6, 0.4, 'leaf'), ...S(`M132 ${y}C150 ${y + 3} 170 ${y - 3} 190 ${y}`, 1.6, 0.4, 'leaf'));
    // the cloth: hung over the crossbar in a swag, ends falling down both sides, one end wrapped round the stem
    const cloth = 'M30 80C50 84 70 82 100 84C130 82 150 84 170 80C168 100 160 130 150 150C140 150 130 140 124 130C116 150 100 160 84 150C78 140 76 136 74 130C66 140 58 152 48 152C40 130 32 104 30 80Z';
    const tailL = 'M30 80C24 110 26 140 20 170C32 176 44 170 52 160C46 130 40 104 36 82Z';
    const tailR = 'M170 80C176 110 168 140 160 170C150 200 120 210 102 230C96 240 100 256 108 262C118 240 140 226 150 206C166 180 178 120 176 82Z';
    fill.push(cloth, tailL, tailR);
    const folds = 'M44 90C56 118 70 136 84 144M60 88C74 112 88 126 100 132M140 88C126 112 112 126 100 132M156 90C144 118 130 136 116 144M28 100C30 130 28 150 26 166M166 100C164 140 154 180 130 206';
    return { outline: 'rough', window: false, ops: [{ cut }, { fill }, { cut: [...S(folds, 2, 0.6, 'leaf'), ...S(cloth, 1.8), ...S(tailL, 1.8), ...S(tailR, 1.8)] }], hang: [100, 26] };
  },
  thorns() {
    const ink = [], hole = [], fill = [], cut = [];
    // the crown of thorns round the crossing: an open ring with two twisted branches and thorns
    hole.push(E(CX, 108, 74, 24));
    fill.push(E(CX, 108, 58, 12));
    for (let s = 0; s < 2; s++) { const p = []; for (let i = 0; i <= 90; i++) { const a = TAU * i / 90, r = 1 + 0.12 * Math.sin(a * 9 + s * Math.PI); p.push([CX + 66 * r * Math.cos(a), 108 + 18 * r * Math.sin(a)]); } ink.push(st(p, 3.2)); }
    for (let i = 0; i < 14; i++) { const a = TAU * i / 14 + 0.1, x = CX + 68 * Math.cos(a), y = 108 + 20 * Math.sin(a), ox = Math.cos(a), oy = Math.sin(a) * 1.6; ink.push(st([[x, y], [x + ox * 9 - oy * 2, y + oy * 6]], 3, 0.4)); }
    // a rose and leaves on the left arm, rays below, three nails down the stem
    const r = rose(26, 106, 11); fill.push(...r.fill); cut.push(...r.cut);
    fill.push(leaf(36, 98, 16, 8, -0.6), leaf(36, 114, 16, 8, 0.6));
    for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + (i - 3) * 0.16; cut.push(st([[CX + 30 * Math.cos(a), 140 + 18 * Math.sin(a)], [CX + 120 * Math.cos(a), 140 + 120 * Math.sin(a)]], 2.2, 0.6, 'leaf')); }
    for (let x = 76; x <= 124; x += 8) cut.push(...S(`M${x} 8C${x + 3} 30 ${x - 3} 50 ${x} 76`, 1.4, 0.4, 'leaf'), ...S(`M${x} 140C${x + 4} 190 ${x - 4} 240 ${x} 292`, 1.4, 0.4, 'leaf'));
    for (const y of [40, 268]) hole.push(PD([[CX - 3, y - 12], [CX + 3, y - 12], [CX + 1.6, y + 10], [CX, y + 14], [CX - 1.6, y + 10]]));
    return { outline: 'latin', window: false, ops: [{ hole }, { fill, ink }, { cut }], hang: [100, 20] };
  },
  dove() {
    const fill = [], ink = [], cut = [];
    for (let i = 0; i < 16; i++) { const a = TAU * i / 16; ink.push(seg(CX + 26 * Math.cos(a), 106 + 26 * Math.sin(a), CX + 160 * Math.cos(a), 106 + 160 * Math.sin(a), 2.8, 4)); }
    ink.push(ring(CX, 106, 24, 24, 3));
    fill.push(dove(CX, 112, 44, false));
    const br = vine('M126 122C140 132 150 148 152 168', 2.8, 7, 11, 5, 0); ink.push(...br.ink); fill.push(...br.fill);
    return { outline: 'flare', ops: [{ ink: ink.slice(0, 17) }, { hole: [C(CX, 106, 22)] }, { fill, ink: ink.slice(17) }], hang: [100, 16] };
  },
  grapes() {
    const fill = [], ink = [];
    const vineP = d => vine(d, 4.2, 12, 15, 10, 2);
    const vd = 'M100 296C84 270 116 250 100 226C84 204 116 184 100 160C88 144 112 128 100 108C88 88 112 66 100 46C94 34 100 20 100 8';
    const vv = merge(vineP(vd), vineP('M100 108C80 98 60 118 40 104C30 98 20 104 8 102'), vineP('M100 108C120 98 140 118 160 104C170 98 180 104 192 102')); ink.push(...vv.ink); fill.push(...vv.fill);
    for (const [x, y, s] of [[60, 112, 1], [140, 112, 1], [86, 180, 1.1], [114, 236, 1.1], [100, 56, 0.9]]) { const g = grapes(x, y, s); fill.push(...g.fill); ink.push(...g.ink); }
    for (const [x, y, d] of [[30, 90, -1], [170, 90, 1], [116, 150, 1], [84, 260, -1], [116, 30, 1]]) ink.push(st(spiral(x, y, 1, 8, 1.5, 0, d), 2.4));
    fill.push(leaf(100, 108, 22, 18, -Math.PI / 2), leaf(100, 108, 18, 14, Math.PI * 0.75), leaf(100, 108, 18, 14, Math.PI * 0.25));
    return { outline: 'budded', ops: [{ ink, fill }, { cut: vv.cut }], hang: [100, 18] };
  },
  nativity() {
    const fill = [], ink = [], hole = [], cut = [];
    const sky = PD([[71, 5], [129, 5], [129, 77], [195, 77], [195, 118], [5, 118], [5, 77], [71, 77]]);
    // the star with a long tail of light, in the open sky
    fill.push(PD(starPts(CX, 30, 20, 5, 4, -Math.PI / 2)), PD(starPts(CX, 30, 12, 4, 4, -Math.PI / 4)));
    for (let i = 0; i < 6; i++) ink.push(seg(CX, 48, CX + (i - 2.5) * 13, 80, 2.6));
    for (const [x, y, r] of [[78, 16, 3.4], [124, 50, 3], [30, 86, 4], [170, 86, 4], [54, 96, 3], [146, 96, 3]]) fill.push(spark(x, y, r));
    // the hills and the stable, wood; sheep and the manger cut out of the hill
    fill.push('M0 116C30 104 60 108 80 112L120 112C140 108 170 104 200 116L200 140L0 140Z');
    fill.push(PD([[52, 98], [100, 70], [148, 98], [140, 102], [100, 80], [60, 102]]));
    ink.push(seg(64, 100, 64, 118, 3.6), seg(136, 100, 136, 118, 3.6));
    const sheep = (x, y, s2) => [E(x, y, 11, 7), C(x + 11 * s2, y - 3, 4.2)];
    hole.push(...sheep(28, 126, 1), ...sheep(172, 126, -1), PD([[84, 132], [88, 122], [112, 122], [116, 132]]), E(CX, 104, 9, 6), C(CX - 10, 100, 4));
    fill.push(C(CX, 104, 3.2));
    // the stem: rolling hills with trees cut out, a winding path
    cut.push(...S('M66 170C80 160 120 160 134 170M66 214C84 204 116 204 134 214M66 258C84 248 116 248 134 258', 2, 0.6, 'leaf'));
    for (const [x, y] of [[82, 196], [118, 240], [84, 284], [118, 190], [80, 236]]) hole.push(pine(x, y, 20, 11));
    hole.push('M98 142C92 160 108 176 100 196C94 214 108 232 102 252C98 268 106 284 104 296L112 296C114 282 106 266 110 250C116 230 102 214 108 196C116 176 100 160 106 142Z');
    return { outline: 'latin', window: false, ops: [{ hole: [sky] }, { fill, ink }, { hole, cut }], hang: [100, 58] };
  },
  village() {
    const fill = [], ink = [], hole = [], cut = [];
    const sky = PD([[71, 5], [129, 5], [129, 77], [195, 77], [195, 110], [5, 110], [5, 77], [71, 77]]);
    // the sun rising behind the hill, its rays across the sky
    fill.push('M76 70C76 56 86 46 100 46C114 46 124 56 124 70Z');
    for (let i = 0; i < 9; i++) { const a = Math.PI + Math.PI * (i + 0.5) / 9; ink.push(seg(CX + 30 * Math.cos(a), 70 + 30 * Math.sin(a), CX + 64 * Math.cos(a), 70 + 64 * Math.sin(a), 2.8, 3.8)); }
    ink.push(seg(4, 70, 66, 70, 3), seg(134, 70, 196, 70, 3));
    for (const [x, y] of [[20, 86], [180, 86], [40, 94], [160, 94]]) fill.push(...cloud(x, y, 22));
    // the hill with houses and a church on the top; windows and doors cut out
    fill.push('M0 112C30 96 60 90 100 84C140 90 170 96 200 112L200 140L0 140Z');
    const c = church(100, 90, 0.95); fill.push(...c.fill); ink.push(...c.ink); hole.push(...c.hole);
    for (const [x, y, s2] of [[26, 122, 0.85], [50, 116, 0.9], [150, 116, 0.9], [174, 122, 0.85], [76, 126, 0.75], [124, 126, 0.75]]) { const h = house(x, y, s2); hole.push(PD([[x - 3 * s2, y - 4 * s2], [x - 3 * s2, y - 9 * s2], [x + 3 * s2, y - 9 * s2], [x + 3 * s2, y - 4 * s2]])); cut.push(...S(h.fill[0], 1.6)); }
    // the stem: terraces of fields, olive trees and a winding path
    cut.push(...S('M66 160C90 150 110 150 134 160M66 200C90 192 110 192 134 200M66 240C90 232 110 232 134 240M66 276C90 270 110 270 134 276', 2, 0.6, 'leaf'));
    for (const [x, y] of [[80, 180], [122, 220], [80, 262], [120, 182], [82, 222], [122, 262]]) { hole.push(C(x, y - 9, 6.4)); cut.push(st([[x, y - 4], [x, y + 4]], 1.8)); }
    hole.push('M96 140C90 160 112 176 102 196C94 214 112 232 104 252C98 268 110 284 106 296L114 296C118 280 108 266 112 250C120 230 102 214 110 196C120 176 100 160 104 140Z');
    return { outline: 'latin', window: false, ops: [{ hole: [sky] }, { fill, ink }, { hole, cut }], hang: [100, 20] };
  },
  violin() {
    const fill = [], ink = [], hole = [], cut = [];
    // scroll head and pegs, neck, the body; f-holes, strings and bridge; notes and a clef inside one side
    fill.push(violinD(CX, 200, 200));
    hole.push('M100 140C112 140 118 150 126 160C132 170 142 176 146 196C150 220 140 268 120 278C112 282 104 282 100 282Z');
    fill.push(PD([[93, 112], [107, 112], [104, 228], [96, 228]]), PD([[94, 116], [106, 116], [108, 28], [92, 28]]));
    fill.push(C(CX, 20, 9), C(CX, 8, 6));
    for (const y of [34, 48, 62]) fill.push(E(82, y, 7, 4.5), E(118, y, 7, 4.5));
    ink.push(seg(84, 34, 92, 34, 3), seg(84, 48, 92, 48, 3), seg(84, 62, 92, 62, 3), seg(108, 34, 116, 34, 3), seg(108, 48, 116, 48, 3), seg(108, 62, 116, 62, 3));
    ink.push(...fHole(76, 210, 200), seg(84, 230, 116, 230, 4), ...S('M92 252L100 282L108 252Z', 3));
    for (const x of [96.5, 99, 101, 103.5]) cut.push(st([[x, 34], [x, 226]], 1, 1));
    const cf = clef(124, 196, 64), n1 = note(130, 162, 1.1), n2 = notes2(116, 252, 1.1), n3 = note(136, 232, 1);
    ink.push(...waveRows(104, 146, 214, 214, 1, 3, 30, 2.6), ...waveRows(104, 140, 180, 180, 1, 3, 30, 2.6));
    return { outline: null, free: true, ops: [{ fill }, { hole }, { ink, cut }, merge(cf), merge(n1), merge(n2), merge(n3)], hang: [100, 8], w: 160, h: 300 };
  },
};

// ---------------------------------------------------------------- medallion art (engraved, inside a circle of radius 64 at 100,100)
const MC = 100;
function frameOps(kind) {
  const ink = [], fill = [], hole = [], cut = [];
  ink.push(ring(MC, MC, 97, 97, 4.4));
  if (kind === 'plain') { ink.push(ring(MC, MC, 88, 88, 2.4), ring(MC, MC, 84, 84, 1.4)); return [{ ink }]; }
  if (kind === 'beads') {
    ink.push(ring(MC, MC, 89, 89, 2.2), ring(MC, MC, 77, 77, 2.2));
    for (let i = 0; i < 56; i++) { const a = TAU * i / 56; fill.push(C(MC + 83 * Math.cos(a), MC + 83 * Math.sin(a), 2.6)); }
    for (let i = 0; i < 4; i++) { const a = TAU * i / 4 - Math.PI / 2; fill.push(C(MC + 83 * Math.cos(a), MC + 83 * Math.sin(a), 5.5)); hole.push(C(MC + 83 * Math.cos(a), MC + 83 * Math.sin(a), 2.6)); }
    return [{ ink, fill }, { hole }];
  }
  if (kind === 'laurel') {
    ink.push(ring(MC, MC, 91, 91, 1.8), ring(MC, MC, 72, 72, 1.8));
    for (const s of [-1, 1]) {
      const p = []; for (let i = 0; i <= 40; i++) { const a = Math.PI / 2 + s * (0.25 + i / 40 * (Math.PI - 0.55)); p.push([MC + 81 * Math.cos(a), MC + 81 * Math.sin(a)]); }
      ink.push(st(p, 2.4));
      for (let i = 2; i < 40; i += 3) { const [x, y] = p[i], [x2, y2] = p[i + 1], d = Math.atan2(y2 - y, x2 - x); fill.push(leaf(x, y, 13, 6, d - 0.6), leaf(x, y, 13, 6, d + 0.6)); }
    }
    fill.push(C(MC, MC + 81, 4.5)); ink.push(...S(`M${MC} ${MC + 81}C${MC - 8} ${MC + 88} ${MC - 14} ${MC + 92} ${MC - 18} ${MC + 92}M${MC} ${MC + 81}C${MC + 8} ${MC + 88} ${MC + 14} ${MC + 92} ${MC + 18} ${MC + 92}`, 2.6, 1.4));
    return [{ ink, fill }];
  }
  // baroque: a band of C-scrolls with leaves, a beaded inner ring, shells at top and bottom, rosettes at the sides
  ink.push(ring(MC, MC, 91, 91, 1.6), ring(MC, MC, 71, 71, 2.4));
  for (let i = 0; i < 64; i++) { const a = TAU * i / 64; fill.push(C(MC + 67.5 * Math.cos(a), MC + 67.5 * Math.sin(a), 1.1)); }
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n - Math.PI / 2 + Math.PI / n;
    if (i === n - 1 || i === 0 || i === n / 2 - 1 || i === n / 2) continue;
    const c = [MC + 81 * Math.cos(a), MC + 81 * Math.sin(a)], dir = i % 2 ? 1 : -1;
    ink.push(st(spiral(c[0], c[1], 0.6, 6.2, 1.15, a + Math.PI, dir, 40), 1.8, 2.4));
    const t = a + dir * 0.32, tip = [MC + 81 * Math.cos(t), MC + 81 * Math.sin(t)];
    fill.push(leaf(tip[0], tip[1], 9, 4.5, t + dir * Math.PI / 2), leaf(tip[0], tip[1], 8, 4, a + Math.PI / 2 * -dir));
  }
  for (const [ang, big] of [[-Math.PI / 2, 1], [Math.PI / 2, 1], [0, 0], [Math.PI, 0]]) {
    const x = MC + 81 * Math.cos(ang), y = MC + 81 * Math.sin(ang);
    if (big) { // a fan shell
      fill.push(C(x, y, 11)); hole.push(C(x, y, 9.2));
      for (let k = -3; k <= 3; k++) { const aa = ang + Math.PI + k * 0.34; fill.push(leaf(x - 6 * Math.cos(ang), y - 6 * Math.sin(ang), 13, 4.6, aa)); }
    } else { fill.push(C(x, y, 8.5)); hole.push(C(x, y, 6.6)); const fl = flower5(x, y, 5.6, 0); fill.push(...fl.fill.map(d => d)); hole.push(C(x, y, 1.6)); }
  }
  return [{ ink, fill }, { hole }];
}
// the centre pictures (inside radius ~64)
const MEDAL = {
  m_heart() {
    const fill = [heart(MC, 102, 70)], hole = [], ink = [], cut = [];
    // a band of thorns round the heart, flames and a cross on top, rays behind
    for (let i = 0; i < 24; i++) { const a = TAU * i / 24; ink.push(seg(MC + 40 * Math.cos(a), 98 + 40 * Math.sin(a), MC + 60 * Math.cos(a), 98 + 60 * Math.sin(a), 1.6, 0.6)); }
    hole.push(heart(MC, 102, 60));
    fill.push(heart(MC, 102, 54));
    hole.push(...[0, 1].map(s => { const p = []; for (let i = 0; i <= 40; i++) { const t = i / 40; p.push([MC - 30 + 60 * t, 96 + (s ? 5 : -1) + 3.4 * Math.sin(t * TAU * 3 + s * 2)]); } return PD([...p, ...p.slice().reverse().map(([x, y]) => [x, y + 2.4])]); }));
    fill.push(leaf(MC, 76, 20, 12, -Math.PI / 2), leaf(MC - 4, 76, 16, 9, -Math.PI / 2 - 0.5), leaf(MC + 4, 76, 16, 9, -Math.PI / 2 + 0.5));
    ink.push(seg(MC, 58, MC, 42, 3), seg(MC - 6, 48, MC + 6, 48, 3));
    cut.push(st([[MC - 14, 110], [MC, 130]], 2.2, 0.6, 'leaf'));
    return [{ ink }, { fill: fill.slice(0, 1) }, { hole }, { fill: fill.slice(1), ink: ink.slice(-2) }, { hole: [], cut }];
  },
  m_hourglass() {
    const fill = [], ink = [], hole = [];
    fill.push(PD([[64, 40], [136, 40], [136, 48], [64, 48]]), PD([[64, 152], [136, 152], [136, 160], [64, 160]]));
    ink.push(seg(70, 48, 70, 152, 4), seg(130, 48, 130, 152, 4));
    ink.push(...S('M80 48C80 80 96 92 98 100C96 108 80 120 80 152M120 48C120 80 104 92 102 100C104 108 120 120 120 152', 2.6));
    fill.push('M86 70C92 84 98 92 100 96C102 92 108 84 114 70Z', 'M82 150C84 136 94 128 100 126C106 128 116 136 118 150Z');
    ink.push(seg(100, 98, 100, 124, 1.6));
    const r = rose(62, 112, 13); fill.push(...r.fill);
    ink.push(...S('M62 124C70 140 96 150 140 150', 3, 2.2));
    fill.push(leaf(84, 140, 16, 7, 0.4), leaf(110, 148, 16, 7, -0.6));
    return [{ fill, ink }, { cut: r.cut, hole }];
  },
  m_virgin() {
    const fill = [], ink = [], hole = [], cut = [];
    ink.push(ring(MC, 62, 24, 24, 2.6));
    for (let i = 0; i < 12; i++) { const a = Math.PI + Math.PI * (i + 0.5) / 12; fill.push(star(MC + 34 * Math.cos(a), 62 + 34 * Math.sin(a), 3.6)); }
    // a veiled figure, hands together; the face is left light, with no features
    fill.push('M100 44C112 44 118 54 118 64C120 72 126 78 132 86C142 104 140 140 136 164L64 164C60 140 58 104 68 86C74 78 80 72 82 64C82 54 88 44 100 44Z');
    hole.push(E(MC, 64, 9, 11.5));
    hole.push('M94 98L100 84L106 98L104 112L96 112Z');
    cut.push(...S('M84 120C82 140 80 154 78 162M100 116C100 136 100 150 100 162M116 120C118 140 120 154 122 162M76 88C74 100 74 112 76 122M124 88C126 100 126 112 124 122', 1.6, 0.6, 'leaf'));
    const r1 = rose(70, 158, 8), r2 = rose(130, 158, 8);
    return [{ ink, fill }, { hole, cut }, { fill: [...r1.fill, ...r2.fill] }, { cut: [...r1.cut, ...r2.cut] }];
  },
  m_archangel() {
    const fill = [], ink = [], hole = [], cut = [];
    for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const x = MC + s * (14 + i * 6), y = 70 + row * 12 + i * 2, a = (s > 0 ? 0 : Math.PI) - s * (0.9 - i * 0.12 - row * 0.2);
      fill.push(leafRound(x, y, 30 - row * 6 - i * 1.2, 6.5, a));
    }
    // the shield with a cross, the sword raised behind it
    ink.push(seg(MC, 24, MC, 72, 4.2), seg(MC - 14, 70, MC + 14, 70, 4));
    fill.push(PD([[MC - 3, 24], [MC, 16], [MC + 3, 24]]));
    fill.push('M72 76L128 76C130 108 120 134 100 150C80 134 70 108 72 76Z');
    hole.push('M78 82L122 82C123 108 114 128 100 142C86 128 77 108 78 82Z');
    fill.push(PD([[96, 88], [104, 88], [104, 104], [116, 104], [116, 112], [104, 112], [104, 136], [96, 136], [96, 112], [84, 112], [84, 104], [96, 104]]));
    return [{ fill: fill.slice(0, 36) }, { ink, fill: fill.slice(36, 38) }, { hole }, { fill: fill.slice(38) }];
  },
  m_moon() {
    const fill = ['M84 44C70 58 66 84 76 106C86 128 110 140 134 136C122 150 100 156 80 148C56 138 42 112 46 86C50 64 66 48 84 44Z'];
    const cut = [st(spiral(64, 96, 1, 10, 1.2, 0, 1), 1.4)];
    for (const [x, y, r] of [[112, 58, 7], [132, 82, 5], [104, 92, 4], [140, 52, 3.4], [124, 112, 4]]) fill.push(star(x, y, r));
    const r1 = rose(110, 150, 10), r2 = rose(132, 142, 8);
    const ink = S('M96 160C104 158 110 156 116 152M140 136C150 128 152 118 150 110', 2.4, 1.4);
    fill.push(leaf(122, 160, 14, 6, 0.3), leaf(146, 126, 12, 6, -1.2));
    return [{ fill, ink }, { cut }, { fill: [...r1.fill, ...r2.fill] }, { cut: [...r1.cut, ...r2.cut] }];
  },
  m_lily() {
    const fill = [], ink = [], cut = [];
    for (const [x, y, a, s] of [[MC, 70, 0, 1], [76, 92, -0.4, 0.85], [124, 92, 0.4, 0.85]]) {
      for (const da of [-0.75, 0, 0.75]) fill.push(leaf(x, y + 12 * s, 26 * s, 11 * s, -Math.PI / 2 + a + da));
      for (const da of [-0.35, 0.35]) ink.push(seg(x, y + 8 * s, x + Math.cos(-Math.PI / 2 + a + da) * 18 * s, y + 8 * s + Math.sin(-Math.PI / 2 + a + da) * 18 * s, 1.2));
      ink.push(...S(`M${x} ${y + 12 * s}C${x - a * 20} ${y + 40} ${MC} ${130} ${MC} 156`, 2.6, 2));
    }
    for (const [y, s] of [[124, -1], [138, 1], [112, 1]]) fill.push(leaf(MC, y, 26, 8, -Math.PI / 2 + s * 1.0));
    return [{ fill, ink }, { cut }];
  },
  m_dove() {
    const ink = [], fill = [];
    for (let i = 0; i < 24; i++) { const a = TAU * i / 24; ink.push(seg(MC + 22 * Math.cos(a), 96 + 22 * Math.sin(a), MC + 62 * Math.cos(a), 96 + 62 * Math.sin(a), 1.8, 0.6)); }
    fill.push(dove(MC, 100, 36));
    ink.push(...S('M120 108C130 116 136 126 138 138', 2.2)); fill.push(leaf(128, 116, 12, 5, 0.3), leaf(134, 126, 12, 5, 1.3), leaf(136, 134, 10, 5, 0.6));
    return [{ ink }, { hole: [C(MC, 96, 20)] }, { fill }];
  },
  m_violin() {
    const fill = [violinD(88, 110, 110)], ink = [], hole = [];
    fill.push(PD([[85, 22], [91, 22], [91, 72], [85, 72]]), C(88, 18, 5));
    hole.push(...[0, 1].map(s => E(s ? 98 : 78, 116, 1.6, 8)));
    ink.push(seg(78, 130, 98, 130, 2));
    const cf = clef(136, 70, 40), n1 = note(140, 120, 0.8), n2 = notes2(124, 150, 0.8);
    ink.push(...waveRows(118, 160, 92, 92, 1, 2, 24, 1.4), ...waveRows(118, 160, 98, 98, 1, 2, 24, 1.4));
    return [{ fill }, { hole, ink: [] }, { cut: [86.6, 88, 89.4].map(x => st([[x, 30], [x, 128]], 0.6)) }, { ink }, merge(cf), merge(n1), merge(n2)];
  },
  m_photo() { return []; },
};

// ---------------------------------------------------------------- wall clocks (300 × 300, centre 150,150)
const K0 = 150;
const CLOCK = {
  c_tree() {
    const ink = [], fill = [];
    for (const s of [-1, 0, 1]) { const p = []; for (let y = 250; y >= 120; y -= 3) { const t = (250 - y) / 130; p.push([K0 + s * 9 * (1 - t * 0.6) + 4 * Math.sin(t * 5 + s), y]); } ink.push(st(p, 7, 5)); }
    const br = ['M150 140C130 120 96 126 76 104', 'M150 140C170 120 204 126 224 104', 'M150 130C140 104 118 88 110 64', 'M150 130C160 104 182 88 190 64', 'M150 126C150 100 150 80 150 56', 'M146 160C120 162 96 176 70 172', 'M154 160C180 162 204 176 230 172'];
    for (const d of br) { ink.push(...S(d, 5, 3)); fill.push(...leavesAlong(samples(d), 12, 14, 7.5)); }
    for (const [x, y, d] of [[96, 98, 1], [204, 98, -1], [112, 62, -1], [188, 62, 1], [72, 168, 1], [228, 168, -1]]) ink.push(st(spiral(x, y, 1, 9, 1.4, 0, d), 2.8));
    const roots = 'M150 250C130 254 110 252 90 260M150 250C170 254 190 252 210 260M146 248C134 262 124 270 116 284M154 248C166 262 176 270 184 284M150 250L150 290';
    ink.push(...S(roots, 5, 2.8));
    fill.push(bird(110, 116, 20, false), bird(190, 116, 20, true), bird(94, 160, 18, false), bird(206, 160, 18, true));
    return [{ ink, fill }];
  },
  c_cabin() {
    const fill = [], ink = [], hole = [], cut = [];
    fill.push(C(196, 86, 16)); hole.push(C(196, 86, 13));
    fill.push(spark(116, 74, 8), spark(92, 98, 5), spark(222, 118, 5));
    fill.push(PD([[52, 190], [96, 118], [118, 140], [150, 88], [186, 144], [206, 124], [248, 190]]));
    cut.push(st([[150, 94], [140, 116], [146, 128]], 2.2, 0.6), st([[150, 94], [160, 118]], 2, 0.6), st([[96, 124], [90, 142]], 2, 0.6), st([[206, 130], [212, 146]], 2, 0.6));
    for (const [x, y, h] of [[70, 214, 54], [92, 214, 40], [226, 214, 56], [206, 214, 42], [112, 206, 28], [190, 206, 30]]) fill.push(pine(x, y, h, h * 0.5));
    fill.push(PD([[118, 214], [118, 184], [112, 184], [150, 158], [188, 184], [182, 184], [182, 214]]), PD([[166, 178], [166, 164], [174, 164], [174, 184]]));
    hole.push(PD([[144, 214], [144, 194], [156, 194], [156, 214]]), PD([[126, 200], [126, 190], [138, 190], [138, 200]]), PD([[162, 200], [162, 190], [174, 190], [174, 200]]));
    ink.push(seg(132, 190, 132, 200, 1.6), seg(168, 190, 168, 200, 1.6), seg(126, 195, 138, 195, 1.6), seg(162, 195, 174, 195, 1.6));
    ink.push(seg(60, 216, 240, 216, 3.4), ...waveRows(70, 230, 226, 250, 4, 1.6, 16, 2.6));
    return [{ fill, ink: [] }, { hole }, { cut, ink }];
  },
  c_peony() {
    const fill = [], cut = [], ink = [];
    // layered petals round the centre, leaves behind
    for (const [x, y, a] of [[96, 196, 2.5], [204, 196, 0.6], [86, 120, -2.6], [214, 120, -0.5]]) { fill.push(leaf(K0 + (x - K0) * 0.4, K0 + (y - K0) * 0.4, 80, 34, a)); cut.push(st([[K0 + (x - K0) * 0.5, K0 + (y - K0) * 0.5], [x, y]], 1.8, 0, 'leaf')); }
    for (let ring2 = 0; ring2 < 3; ring2++) {
      const n = 9 - ring2 * 2, r = 70 - ring2 * 20;
      for (let i = 0; i < n; i++) { const a = TAU * i / n + ring2 * 0.4, pd = leafRound(K0, K0, r, r * 0.62, a); fill.push(pd); cut.push(...S(pd, 1.7)); cut.push(st([[K0 + Math.cos(a) * r * 0.45, K0 + Math.sin(a) * r * 0.45], [K0 + Math.cos(a) * r * 0.92, K0 + Math.sin(a) * r * 0.92]], 1.8, 0, 'leaf')); }
      if (ring2 < 2) ink.push(ring(K0, K0, r * 0.98, r * 0.98, 0.01));
    }
    cut.push(st(spiral(K0, K0, 14, 22, 0.8, 0, 1), 1.6));
    return [{ fill }, { cut }, { fill: [C(K0, K0, 16)] }];
  },
  c_music() {
    const cf = clef(K0 - 6, K0 + 6, 160), n1 = note(196, 112, 1.6), n2 = notes2(80, 198, 1.5), n3 = note(204, 206, 1.5), n4 = notes2(76, 112, 1.3);
    const staff = [];
    for (let i = 0; i < 5; i++) { const y = 140 + i * 9, p = []; for (let x = 56; x <= 244; x += 3) p.push([x, y + 10 * Math.sin((x - 56) / 188 * Math.PI * 1.6)]); staff.push(st(p, 2.6)); }
    return [{ ink: staff }, merge(cf), merge(n1), merge(n2), merge(n3), merge(n4)];
  },
  c_dove() {
    const fill = [dove(K0, 150, 64)], ink = [...S('M186 170C206 186 214 206 214 228', 4, 2.6)];
    for (const [x, y, a] of [[198, 180, 0.2], [206, 194, 1.5], [210, 206, 0.3], [212, 220, 1.6]]) fill.push(leaf(x, y, 18, 8, a));
    for (let i = 0; i < 18; i++) { const a = TAU * i / 18; ink.push(seg(K0 + 70 * Math.cos(a), K0 + 70 * Math.sin(a), K0 + 98 * Math.cos(a), K0 + 98 * Math.sin(a), 2.6, 3.6)); }
    return [{ ink, fill }];
  },
  c_scroll() {
    const ink = [], fill = [];
    for (let i = 0; i < 6; i++) {
      const a = TAU * i / 6;
      const p = spiral(K0 + 54 * Math.cos(a), K0 + 54 * Math.sin(a), 2, 26, 1.2, a + Math.PI, 1);
      ink.push(st(p, 3.4, 4.2)); fill.push(...leavesAlong(p, 14, 12, 6));
      ink.push(seg(K0 + 18 * Math.cos(a), K0 + 18 * Math.sin(a), K0 + 54 * Math.cos(a), K0 + 54 * Math.sin(a), 3.6));
    }
    ink.push(ring(K0, K0, 20, 20, 3.4));
    return [{ ink, fill }];
  },
};
const NUMS = {
  arabic: ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
  roman: ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'],
  eastern: ['١٢', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '١٠', '١١'],
};

// ---------------------------------------------------------------- text
const scriptOf = s => /[܀-ݏ]/.test(s) ? 'Syrc' : /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(s) ? 'Arab' : 'Latn';
function fontFor(s, font) {
  const sc = scriptOf(s);
  if (FONTS[font] && FONTS[font].script === sc) return font;
  return sc === 'Syrc' ? 'syriac' : sc === 'Arab' ? 'amiri' : (FONTS[font] ? font : 'cinzel');
}
async function fitText(ctx, s, font, [x0, y0, x1, y1]) {
  const r = await ctx.text(s, fontFor(s, font));
  const b = r.bbox || bboxOf(r.d);
  if (!b || !b.w) return [];
  const k = Math.min((x1 - x0) / b.w, (y1 - y0) / b.h);
  return moveD(r.d, (x0 + x1) / 2 - (b.x0 + b.w / 2) * k, (y0 + y1) / 2 - (b.y0 + b.h / 2) * k, k);
}
function keyholeD(x, y, r = 4.2) {
  const s = 2, a0 = Math.asin(s / r), pts = [[x - s, y - 9], [x + s, y - 9]];
  for (let i = 0; i <= 36; i++) { const a = -Math.PI / 2 + a0 + (TAU - 2 * a0) * i / 36; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
  return 'M' + pts.map(([px, py]) => `${f(px)} ${f(py)}`).join('L') + 'Z';
}
const clipFn = outline => (m, C2) => { let c = new Uint8Array(m.length); for (const d of outline) c = or(c, C2.raster([d])); return and(m, c); };

// ---------------------------------------------------------------- the parts
export async function picartParts(opts = {}, ctx = {}) {
  const kind = PA_KINDS[opts.kind] ? opts.kind : 'floral';
  const group = PA_GROUP(kind), [mn, mx, def] = PA_SIZE[group];
  const o = { size: def, hang: 'keyhole', words: '', font: 'cinzel', frame: 'baroque', nums: 'arabic', t: 3, kerf: 0.1, ...opts, kind };
  const notes = [], warnings = [], steps = [];
  let size = +o.size || def;
  if (size < mn) { size = mn; notes.push(`Size raised to ${mn} mm so every line stays strong enough to cut.`); }
  if (size > mx) { size = mx; notes.push(`Size limited to ${mx} mm to fit the 400 × 400 mm bed.`); }
  const hang = PA_HANG[o.hang] ? o.hang : 'keyhole';
  const words = String(o.words || '').trim();
  if (group === 'medal') return medalParts(kind, size, o, words, hang, ctx, notes, warnings, steps);
  if (group === 'clock') return clockParts(kind, size, o, words, ctx, notes, warnings, steps);
  if (group === 'prayer') return prayerParts(kind, size, o, hang, ctx, notes, warnings, steps);

  // ---- a cross (or the violin): one piece
  const sc = SCENE[kind]();
  const W = sc.w || 200, H = sc.h || 300, k = size / H, kw = Math.pow(k, 0.45);
  const outline = sc.outline ? OUTLINES[sc.outline](0) : null;
  const layers = [];
  if (outline) {
    const base = [...(sc.pre || []), ...outline.map(d => ({ fill: [d] }))];
    if (sc.window !== false) base.push(...OUTLINES[sc.outline](sc.outline === 'celtic' ? 6 : 5.5).map(d => ({ hole: [d] })));
    layers.push(...base);
  }
  const ops = placeOps([...layers, ...sc.ops], k, 0, 0, kw);
  const extra = placeOps(sc.extra || [], k, 0, 0, kw);
  const clip = outline ? [...outline, ...(sc.outline === 'celtic' ? [C(CX, 108, 66)] : [])] : null;
  const clipD = clip ? placeOps([{ fill: clip }], k, 0, 0)[0].fill : null;
  const post = [];
  const hp = sc.hang && hang !== 'none' ? [sc.hang[0] * k, sc.hang[1] * k] : null;
  if (hp) { post.push({ fill: [circleD(hp[0], hp[1] + (hang === 'keyhole' ? -2 : 0), hang === 'keyhole' ? 8.5 : 6.5)] }); post.push({ hole: [hang === 'keyhole' ? keyholeD(hp[0], hp[1] + 1) : circleD(hp[0], hp[1], 2.3)] }); }
  const all = [...ops, ...extra, ...post];
  const bb = opsBox(all);
  const dots = [circleD(bb.x0 - 1, bb.y0 - 1, 0.05), circleD(bb.x1 + 1, bb.y1 + 1, 0.05)];
  const res = Math.min(7, Math.max(4.5, Math.sqrt(4.2e6 / ((bb.w + 8) * (bb.h + 8)))));
  const c = compose([{ add: dots }, { fn: (m, C2) => {
    m = paint(ops, 1, 2.6)(m, C2);
    if (clipD) m = clipFn(clipD)(m, C2);
    m = paint([...extra, ...post], 1, 2.6)(m, C2);
    return strengthen(m, C2, 2.6);
  } }], { res, bridge: 2.6, minIsland: 3, minHole: 2.5, smooth: 0.2, pad: 3 });
  const part = { name: 'panel', label: PA_KINDS[kind], w: f(c.w), h: f(c.h), cut: [c.d], main: true };
  if (hp) part.hang = [hp[0] + c.dx, hp[1] + c.dy];
  if (words) {
    const eng = await fitText(ctx, words, o.font, kind === 'violin' ? [size * 0.36, size * 0.6, size * 0.47, size * 0.66] : [8, size * 0.9, c.w - 8, size * 0.9]);
    if (kind === 'violin' && eng.length) part.eng = moveD(eng, c.dx, c.dy);
    else if (words) notes.push('Words are not added on this design: the picture fills the cross. Use the Name & shapes tab for a name plate.');
  }
  notes.push(`Cut from ${o.t || 3} mm plywood or MDF. Every line is at least 2.5 mm wide and joined to the rest, so it comes out in one piece.`);
  notes.push('Our own drawing in the style of the pictures you sent, made here in code. Paint it black or gold and hang it about 5 mm off a light wall.');
  if (hang === 'keyhole') notes.push('One keyhole slot at the top: put a screw in the wall with its head 3 mm out and hang the piece on it.');
  steps.push('Cut the piece. Use air assist and slow down a little: there are many small windows.',
    'Lift it out gently and push out any piece left in a window from the back.',
    'Sand the back lightly, then paint or oil it.',
    hang === 'none' ? 'Fix it with double-sided pads or a little glue.' : 'Hang it on one screw or nail through the hole at the top.');
  return { parts: [part], notes, warnings, steps, sizeText: `${Math.round(c.w)} × ${Math.round(c.h)} mm, one piece` };
}

async function medalParts(kind, size, o, words, hang, ctx, notes, warnings, steps) {
  const k = size / 200, kw = Math.pow(k, 0.5);
  const art = [...frameOps(PA_FRAMES[o.frame] ? o.frame : 'baroque'), ...(MEDAL[kind]?.() || [])];
  // the banner: a ribbon at the bottom of the picture, its outline engraved, the words inside
  let box = null;
  if (words) {
    const y = 160, rib = `M44 ${y - 8}C70 ${y - 14} 130 ${y - 14} 156 ${y - 8}L154 ${y + 6}C130 ${y} 70 ${y} 46 ${y + 6}Z`;
    art.push({ hole: [rib] }, { ink: [...S(rib, 2), ...S(`M46 ${y - 8}L32 ${y - 4}L38 ${y + 2}L30 ${y + 10}L48 ${y + 6}M154 ${y - 8}L168 ${y - 4}L162 ${y + 2}L170 ${y + 10}L152 ${y + 6}`, 2)] });
    box = [54 * k, (y - 9) * k, 146 * k, (y + 3) * k];
  }
  const ops = placeOps(art, k, 0, 0, kw);
  const disc = circleD(100 * k, 100 * k, 100 * k);
  const hp = hang !== 'none' && size <= 160 ? [100 * k, 5.5] : null;
  const c = compose([{ add: [disc] }, ...(hp ? [{ sub: [circleD(hp[0], hp[1], 2)] }] : [])], {
    res: Math.min(8, Math.max(4.5, Math.sqrt(4e6 / (size * size)))), bridge: 2, minIsland: 1, minHole: 1, smooth: 0.15, pad: 2, trim: 0,
    engFn: (m, C2) => paint(ops, 1, 0.5)(new Uint8Array(m.length), C2),
  });
  const part = { name: 'medallion', label: PA_KINDS[kind], w: f(c.w), h: f(c.h), cut: [c.d], eng: c.engD ? [c.engD] : [], main: true };
  if (hp) part.hang = [hp[0] + c.dx, hp[1] + c.dy];
  if (box) part.eng.push(...moveD(await fitText(ctx, words, o.font, box), c.dx, c.dy));
  if (kind === 'm_photo') notes.push('The middle is left empty for your own photo: open "Put my picture in it" below, choose a photo and keep "Engrave the picture inside the piece".');
  notes.push(`Engrave on ${o.t || 3} mm plywood, slate or anodised aluminium, then cut the round edge. The frame is our own drawing in the baroque style of the pictures you sent.`);
  if (size > 160 && hang !== 'none') notes.push('For a big medallion, hang it on a sawtooth hanger glued on the back.');
  steps.push('Engrave first (the frame, the picture and the words), then cut the round edge.', 'Wipe the soot off with a damp cloth, then oil or varnish it.');
  return { parts: [part], notes, warnings, steps, sizeText: `${Math.round(c.w)} mm round medallion` };
}

async function clockParts(kind, size, o, words, ctx, notes, warnings, steps) {
  const k = size / 300, kw = Math.pow(k, 0.45);
  const nums = o.nums === 'four' ? NUMS.arabic.map((n, i) => i % 3 ? '' : n) : NUMS[o.nums] || NUMS.arabic;
  const rn = 124, hN = o.nums === 'roman' ? 22 : 30;
  const digits = [];
  for (let i = 0; i < 12; i++) {
    if (!nums[i]) continue;
    const a = -Math.PI / 2 + TAU * i / 12, x = K0 + rn * Math.cos(a), y = K0 + rn * Math.sin(a), bw = o.nums === 'roman' ? 40 : 34;
    digits.push(...await fitText(ctx, o.nums === 'eastern' ? [...nums[i]].reverse().join('') : nums[i], o.nums === 'eastern' ? 'amiri' : o.font, [x - bw / 2, y - hN / 2, x + bw / 2, y + hN / 2]));
  }
  const base = [{ fill: [C(K0, K0, 150)] }, { hole: [C(K0, K0, 143)] }];
  const bandInk = [ring(K0, K0, 102, 102, 5), ring(K0, K0, rn, rn, 2.8)];
  for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + TAU * (i + 0.5) / 12; bandInk.push(seg(K0 + 102 * Math.cos(a), K0 + 102 * Math.sin(a), K0 + 144 * Math.cos(a), K0 + 144 * Math.sin(a), 3)); }
  const scene = CLOCK[kind]();
  const ops = placeOps([...base, { ink: bandInk }, { hole: [C(K0, K0, 99.5)] }], k, 0, 0, kw), sops = placeOps(scene, k, 0, 0, kw);
  const dig = placeOps([{ fill: digits }], k, 0, 0, kw);
  // the middle: a round boss with the hole for the clock kit's shaft (8 mm), always this size
  const hub = [{ fill: [circleD(K0 * k, K0 * k, 13)] }, { hole: [circleD(K0 * k, K0 * k, 4.1)] }];
  const res = Math.min(6.5, Math.max(4.5, Math.sqrt(4.2e6 / ((size + 8) * (size + 8)))));
  const clipD = [circleD(K0 * k, K0 * k, 150 * k)];
  const c = compose([{ add: [circleD(K0 * k, K0 * k, 150 * k)] }, { fn: (m, C2) => {
    m = new Uint8Array(m.length);
    m = paint(ops, 1, 2.6)(m, C2);
    const inn = C2.raster([circleD(K0 * k, K0 * k, 101 * k)]), sc = paint(sops, 1, 2.6)(m.slice(), C2);
    for (let i = 0; i < m.length; i++) if (inn[i]) m[i] = sc[i];
    m = clipFn(clipD)(m, C2);
    m = paint([...dig, ...hub], 1, 2.6)(m, C2);
    return strengthen(m, C2, 2.6);
  } }], { res, bridge: 2.6, minIsland: 3, minHole: 2.5, smooth: 0.2, pad: 3 });
  const part = { name: 'clock', label: PA_KINDS[kind], w: f(c.w), h: f(c.h), cut: [c.d], main: true };
  if (words) { const e = await fitText(ctx, words, o.font, [K0 * k - 40 * k, 262 * k, K0 * k + 40 * k, 276 * k]); if (e.length) part.eng = moveD(e, c.dx, c.dy); }
  notes.push('The hole in the middle is 8.2 mm, for a standard quartz clock kit with an 8 mm shaft (hands and a battery box).');
  notes.push(`Cut from ${o.t || 3} mm plywood or MDF: the numbers, the rim and the picture are one piece. Our own drawing in the style of the clocks you sent.`);
  steps.push('Cut the clock face. Use air assist; there are many small windows.', 'Push out any piece left in a window, sand the back and paint or oil it.',
    'Push the clock kit\'s shaft through the middle hole from the back, tighten the nut, press on the hour hand at 12, then the minute and second hands.',
    'Hang it by the hook on the clock kit.');
  return { parts: [part], notes, warnings, steps, sizeText: `${Math.round(c.w)} mm wall clock, one piece` };
}

// ---------------------------------------------------------------- Lord's Prayer crosses (engraved plate, 200 × 340)
// The cut outline is the cross; inside, an engraved line follows the edge, ornaments fill the ends and the arms,
// the prayer is set in lines down the stem (above and below the middle picture) and "Amen" sits on the base.
export const PA_LANGS = { syriac: 'Sureth (Syriac)', arabic: 'Arabic', english: 'English' };
// Syriac: the Lord's Prayer as in the Peshitta (Matthew 6:9-13); Arabic and English as in the app's prayer crosses
export const PA_PRAYER = {
  syriac: 'ܐܒܘܢ ܕܒܫܡܝܐ ܢܬܩܕܫ ܫܡܟ ܬܐܬܐ ܡܠܟܘܬܟ ܢܗܘܐ ܨܒܝܢܟ ܐܝܟܢܐ ܕܒܫܡܝܐ ܐܦ ܒܐܪܥܐ ܗܒ ܠܢ ܠܚܡܐ ܕܣܘܢܩܢܢ ܝܘܡܢܐ ܘܫܒܘܩ ܠܢ ܚܘܒܝܢ ܐܝܟܢܐ ܕܐܦ ܚܢܢ ܫܒܩܢ ܠܚܝܒܝܢ ܘܠܐ ܬܥܠܢ ܠܢܣܝܘܢܐ ܐܠܐ ܦܨܢ ܡܢ ܒܝܫܐ ܡܛܠ ܕܕܝܠܟ ܗܝ ܡܠܟܘܬܐ ܘܚܝܠܐ ܘܬܫܒܘܚܬܐ ܠܥܠܡ ܥܠܡܝܢ',
  arabic: 'أبانا الذي في السماوات، ليتقدّس اسمك، ليأتِ ملكوتك، لتكن مشيئتك، كما في السماء كذلك على الأرض. خبزنا كفافنا أعطنا اليوم، واغفر لنا ذنوبنا كما نغفر نحن أيضاً للمذنبين إلينا، ولا تدخلنا في تجربة، لكن نجّنا من الشرير، لأن لك الملك والقوة والمجد إلى الأبد',
  english: 'Our Father, who art in heaven, hallowed be thy name; thy kingdom come; thy will be done on earth, as it is in heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against us. And lead us not into temptation; but deliver us from evil. For thine is the kingdom, the power, and the glory, for ever and ever.',
};
export const PA_AMEN = { syriac: 'ܐܡܝܢ', arabic: 'آمين', english: 'Amen' };
const PL = { s0: 62, s1: 138, a0: 120, a1: 190, top: 0, bot: 296 };
function prayerShapes(kind) {
  const { s0, s1, a0, a1 } = PL, my = (a0 + a1) / 2, plinth = PD([[44, 290], [156, 290], [156, 300], [162, 304], [162, 340], [38, 340], [38, 304], [44, 300]]);
  if (kind === 'p_trefoil') return { add: [PD([[s0, 34], [s1, 34], [s1, 296], [s0, 296]]), PD([[30, a0], [170, a0], [170, a1], [30, a1]]), C(100, 26, 26), C(73, 48, 18), C(127, 48, 18), C(24, my, 26), C(46, my - 27, 18), C(46, my + 27, 18), C(176, my, 26), C(154, my - 27, 18), C(154, my + 27, 18), plinth] };
  if (kind === 'p_celtic') return { add: [PD([[s0 + 2, 6], [s1 - 2, 6], [s1 - 2, 296], [s0 + 2, 296]]), PD([[6, a0 + 2], [194, a0 + 2], [194, a1 - 2], [6, a1 - 2]]), C(100, my, 80), plinth], sub: [C(100, my, 66)], readd: [PD([[s0 + 2, 6], [s1 - 2, 6], [s1 - 2, 296], [s0 + 2, 296]]), PD([[6, a0 + 2], [194, a0 + 2], [194, a1 - 2], [6, a1 - 2]])] };
  if (kind === 'p_vine') return { add: [PD([[s0 - 14, 4], [s1 + 14, 4], [s1, 40], [s1, a0], [180, a0 - 12], [198, a0 - 16], [198, a1 + 16], [180, a1 + 12], [s1, a1], [s1, 296], [s0, 296], [s0, a1], [20, a1 + 12], [2, a1 + 16], [2, a0 - 16], [20, a0 - 12], [s0, a0], [s0, 40]]), plinth] };
  if (kind === 'p_angels') return { add: [PD([[s0, 30], [100, 4], [s1, 30], [s1, a0], [176, a0], [200, my], [176, a1], [s1, a1], [s1, 296], [s0, 296], [s0, a1], [24, a1], [0, my], [24, a0], [s0, a0]]), plinth] };
  return { add: [PD([[s0, 30], [s1, 30], [s1, 296], [s0, 296]]), PD([[28, a0], [172, a0], [172, a1], [28, a1]]), C(100, 30, 30), C(30, my, 30), C(170, my, 30), plinth] };
}
// engraved ornaments in the ends, the arms and the middle
function prayerArt(kind) {
  const { a0, a1 } = PL, my = (a0 + a1) / 2, fill = [], ink = [], hole = [];
  const smallCross = (x, y, s) => { fill.push(PD([[x - 2.6 * s, y - 14 * s], [x + 2.6 * s, y - 14 * s], [x + 2.6 * s, y - 4 * s], [x + 9 * s, y - 4 * s], [x + 9 * s, y + 1.2 * s], [x + 2.6 * s, y + 1.2 * s], [x + 2.6 * s, y + 16 * s], [x - 2.6 * s, y + 16 * s], [x - 2.6 * s, y + 1.2 * s], [x - 9 * s, y + 1.2 * s], [x - 9 * s, y - 4 * s], [x - 2.6 * s, y - 4 * s]]), C(x, y - 15 * s, 3.4 * s), C(x + 10 * s, y - 1.4 * s, 3.4 * s), C(x - 10 * s, y - 1.4 * s, 3.4 * s), C(x, y + 17 * s, 3.4 * s)); };
  // the middle: a heart with flames and rays (trefoil, celtic, angels), a dove (vine) or a star (filigree)
  if (kind === 'p_vine') { fill.push(dove(100, my, 22)); for (let i = 0; i < 16; i++) { const a = TAU * i / 16; ink.push(seg(100 + 22 * Math.cos(a), my + 22 * Math.sin(a), 100 + 34 * Math.cos(a), my + 34 * Math.sin(a), 1.4, 0.4)); } }
  else if (kind === 'p_filigree') { fill.push(star(100, my, 20, 8, 0.5)); hole.push(star(100, my, 12, 8, 0.5)); fill.push(C(100, my, 5)); }
  else { fill.push(heart(100, my + 4, 26), leaf(100, my - 6, 12, 8, -Math.PI / 2)); for (let i = 0; i < 24; i++) { const a = TAU * i / 24; ink.push(seg(100 + 20 * Math.cos(a), my + 2 + 20 * Math.sin(a), 100 + (i % 2 ? 30 : 36) * Math.cos(a), my + 2 + (i % 2 ? 30 : 36) * Math.sin(a), 1.4, 0.4)); } ink.push(seg(100, my - 22, 100, my - 12, 1.6), seg(96, my - 18, 104, my - 18, 1.6)); }
  // the arms
  for (const s of [-1, 1]) {
    const x0 = 100 + s * 40, x1 = 100 + s * 86;
    if (kind === 'p_trefoil' || kind === 'p_vine') {
      const d = `M${x0} ${my + 10}C${x0 + s * 14} ${my - 16} ${x0 + s * 30} ${my + 16} ${x1} ${my - 10}`;
      ink.push(...S(d, 2, 1.2)); fill.push(...leavesAlong(samples(d), 9, 9, 4.4));
      const g = grapes(x0 + s * 26, my + 2, 0.65); fill.push(...g.fill); ink.push(...g.ink.map(q => ({ ...q, w0: 1.4, w1: 1.4 })));
      ink.push(st(spiral(x1 + s * 4, my + 14, 0.5, 5, 1.3, 0, s), 1.4));
    } else if (kind === 'p_celtic') {
      for (let k2 = 0; k2 < 2; k2++) { const p = []; for (let x = x0; s * (x1 - x) >= 0; x += s * 2) p.push([x, my + 9 * Math.sin((x - x0) / 30 * TAU + k2 * Math.PI)]); ink.push(st(p, 2.6)); }
      ink.push(...S(`M${x1 + s * 2} ${my - 12}C${x1 + s * 10} ${my - 12} ${x1 + s * 10} ${my + 12} ${x1 + s * 2} ${my + 12}`, 2));
    } else if (kind === 'p_angels') {
      // a kneeling angel facing the middle: a robed shape, a round head and a wing
      const ax = 100 + s * 62;
      fill.push(PD([[ax - 7, my + 26], [ax + 7, my + 26], [ax + 5, my + 2], [ax + s * 4, my - 8], [ax - s * 2, my - 8], [ax - 6, my + 2]]), C(ax + s * 1, my - 13, 5));
      fill.push(PD([[ax - s * 2, my - 6], [ax - s * 22, my - 22], [ax - s * 18, my - 6], [ax - s * 22, my + 4], [ax - s * 6, my + 10]]));
      ink.push(ring(ax + s * 1, my - 13, 8, 8, 1.2), seg(ax + s * 4, my - 2, ax + s * 10, my - 8, 2));
      ink.push(ring(100 + s * 88, my, 10, 10, 1.6)); smallCross(100 + s * 88, my, 0.42);
    } else {
      for (const [dx, dy, d2] of [[22, -12, 1], [22, 12, -1], [48, 0, 1]]) { ink.push(st(spiral(100 + s * (40 + dx), my + dy, 0.5, 9, 1.4, 0, d2 * s), 1.6)); fill.push(leaf(100 + s * (40 + dx), my + dy, 10, 4, s > 0 ? 0 : Math.PI)); }
      ink.push(ring(100 + s * 70, my, 8, 8, 1.4));
    }
  }
  // the top end: a small budded cross with leaves
  smallCross(100, kind === 'p_celtic' ? 26 : 30, 0.8);
  if (kind !== 'p_celtic') { fill.push(leaf(90, 44, 14, 6, Math.PI * 0.85), leaf(110, 44, 14, 6, Math.PI * 0.15)); }
  if (kind === 'p_celtic') { for (const q of [0, 1, 2, 3]) { const p = []; for (let i = 0; i <= 24; i++) { const a = q * Math.PI / 2 + 0.62 + (Math.PI / 2 - 1.24) * i / 24; p.push([100 + 73 * Math.cos(a), my + 73 * Math.sin(a)]); } ink.push(st(p, 1.4)); } for (let i = 0; i < 40; i++) { const a = TAU * i / 40, x = 100 + 73 * Math.cos(a), y = my + 73 * Math.sin(a); if (Math.abs(x - 100) < 44 || Math.abs(y - my) < 40) continue; ink.push(seg(100 + 69 * Math.cos(a), my + 69 * Math.sin(a), 100 + 77 * Math.cos(a + 0.1), my + 77 * Math.sin(a + 0.1), 1.2)); } }
  // the base: a frame round the Amen with corner curls
  ink.push(...S('M50 308L150 308L150 334L50 334Z', 1.6), ...S('M64 312L136 312L140 321L136 330L64 330L60 321Z', 1.4));
  for (const [x, y, d] of [[54, 313, 1], [146, 313, -1], [54, 329, -1], [146, 329, 1]]) ink.push(st(spiral(x, y, 0.4, 3.6, 1.2, 0, d), 1.2));
  return [{ fill, ink }, { hole }];
}
// set the words in lines that fill two boxes (above and below the middle)
async function setPrayer(ctx, text, font, boxes) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const wd = [];
  for (const w of words) { const r = await ctx.text(w, font); const b = r.bbox || bboxOf(r.d); wd.push(b ? b.w / 50 : 0.5 * w.length); }
  const sp = 0.28, gap = 1.45;
  const wrap = maxEm => { const lines = []; let cur = [], cw = 0; words.forEach((w, i) => { const add = (cur.length ? sp : 0) + wd[i]; if (cur.length && cw + add > maxEm) { lines.push(cur); cur = [w]; cw = wd[i]; } else { cur.push(w); cw += add; } }); if (cur.length) lines.push(cur); return lines; };
  let h = 14, lines = [], fits = [];
  for (; h > 2.2; h *= 0.95) {
    fits = boxes.map(b => Math.floor((b[3] - b[1] + h * (gap - 1)) / (h * gap)));
    lines = wrap((boxes[0][2] - boxes[0][0]) / h);
    if (fits.reduce((a, b) => a + b, 0) >= lines.length) break;
  }
  // share the lines between the boxes, by room
  const room = fits.reduce((a, b) => a + b, 0), out = [];
  let li = 0;
  for (let bi = 0; bi < boxes.length; bi++) {
    const b = boxes[bi], n = bi === boxes.length - 1 ? lines.length - li : Math.min(fits[bi], Math.round(lines.length * fits[bi] / room));
    const blockH = n * h * gap - h * (gap - 1), y0 = (b[1] + b[3]) / 2 - blockH / 2;
    for (let j = 0; j < n && li < lines.length; j++, li++) {
      const s = lines[li].join(' '), r = await ctx.text(s, font), bb = r.bbox || bboxOf(r.d); if (!bb) continue;
      const k = Math.min(h / 50, (b[2] - b[0]) / bb.w), cy = y0 + j * h * gap + h / 2;
      out.push(...moveD(r.d, (b[0] + b[2]) / 2 - (bb.x0 + bb.w / 2) * k, cy - (bb.y0 + bb.h / 2) * k, k));
    }
  }
  return out;
}
async function prayerParts(kind, size, o, hang, ctx, notes, warnings, steps) {
  const lang = PA_LANGS[o.lang] ? o.lang : 'syriac';
  const text = String(o.prayer || '').trim() || PA_PRAYER[lang];
  const font = lang === 'syriac' ? 'syriac' : lang === 'arabic' ? (FONTS[o.font]?.script === 'Arab' ? o.font : 'amiri') : (FONTS[o.font]?.script === 'Latn' ? o.font : 'cinzel');
  const k = size / 340, kw = Math.pow(k, 0.5);
  const sh = prayerShapes(kind), T = ds => placeOps([{ fill: ds }], k, 0, 0)[0].fill;
  const art = placeOps(prayerArt(kind), k, 0, 0, kw);
  const hp = hang === 'none' ? null : [100 * k, (kind === 'p_angels' ? 18 : 8) * k];
  const layers = [{ add: T(sh.add) }];
  if (sh.sub) layers.push({ sub: T(sh.sub) }, { add: T(sh.readd) });
  if (hp) layers.push({ sub: [hang === 'keyhole' ? keyholeD(hp[0], hp[1] + 4) : circleD(hp[0], hp[1] + 2, 2.3)] });
  const res = Math.min(7, Math.max(4.5, Math.sqrt(4.2e6 / (200 * k * size))));
  const c = compose(layers, {
    res, bridge: 2.6, minIsland: 3, minHole: 0.5, smooth: 0.15, pad: 2, trim: 0,
    engFn: (m, C2) => {
      const R = C2.res, e1 = erode(m, C2.W, C2.H, 3.4 * R), line1 = andNot(e1, erode(m, C2.W, C2.H, 4.8 * R)), line2 = andNot(erode(m, C2.W, C2.H, 6.4 * R), erode(m, C2.W, C2.H, 7.2 * R));
      let e = or(line1, line2);
      return paint(art, 1, 0.6)(e, C2);
    },
  });
  const { s0, s1, a0, a1 } = PL, my = (a0 + a1) / 2;
  const top = kind === 'p_celtic' ? 48 : 64;
  const boxes = [[(s0 + 12) * k, top * k, (s1 - 12) * k, (a0 - 4) * k], [(s0 + 12) * k, (a1 + 4) * k, (s1 - 12) * k, 284 * k]];
  const words = [...await setPrayer(ctx, text, font, boxes), ...await fitText(ctx, PA_AMEN[lang], font, [68 * k, 313 * k, 132 * k, 329 * k])];
  const part = { name: 'cross', label: PA_KINDS[kind], w: f(c.w), h: f(c.h), cut: [c.d], eng: [c.engD, ...moveD(words, c.dx, c.dy)].filter(Boolean), main: true };
  if (hp) part.hang = [hp[0] + c.dx, hp[1] + c.dy];
  notes.push(lang === 'syriac' ? 'The Syriac words are the Lord\'s Prayer as in the Peshitta, set with the app\'s East Syriac font. Please check the wording before you cut; you can type your own words in the box.'
    : lang === 'arabic' ? 'The Arabic words are the Lord\'s Prayer as used in many churches. Please check the wording before you cut; you can type your own words in the box.' : 'You can type your own words in the box.');
  notes.push('Our own drawing in the style of the prayer crosses you sent, made here in code. The letters are engraved; only the outline is cut.');
  if (size < 300) warnings.push('At this size the prayer letters are small (about ' + (Math.round(size / 340 * 6 * 10) / 10) + ' mm). Make the cross bigger, up to 390 mm, for clearer letters.');
  steps.push('Engrave first (the prayer, the border and the ornaments), then cut the outline.', 'Wipe off the soot, then oil or varnish it.', hang === 'none' ? 'Stand it on a shelf or glue a hanger on the back.' : 'Hang it on a screw through the slot at the top.');
  return { parts: [part], notes, warnings, steps, sizeText: `${Math.round(c.w)} × ${Math.round(c.h)} mm prayer cross` };
}
