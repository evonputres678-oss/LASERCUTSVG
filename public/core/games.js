// Games, kids and home: eight makes that are popular on Pinterest boards of laser projects. Every drawing is our own,
// made here in code from simple shapes (ideas only, no pin, picture or file copied).
//  namepuzzle:   a child's name puzzle: the letters lift out of a board, with a backing board and holes for peg knobs
//  tictactoe:    a tic-tac-toe board with an engraved grid, and five X and five O pieces
//  maze:         a marble maze in three layers (base, maze, clear cover), or one board with the maze engraved
//  birdhouse:    a bird house with finger joints, a pointed front and back, a two-piece roof and a perch
//  coinbank:     a money box with finger joints, a coin slot in the lid and a press-in cap under it
//  pettag:       a pet tag (bone, round or heart) with a name and a phone number
//  dreamcatcher: a dream catcher: a ring with a wooden web, a middle (heart, star, tooth, cross, crescent or a name) and feathers
//  domino:       a double-six domino set: 28 tiles with engraved pips
// gameParts() returns raw project parts for finishProject() in core/projects.js.
import { parsePath, transformCmds, cmdsToD, flatten } from './geom.js';
import { bboxOf } from './text.js';
import { HT_HELPERS } from './hearttree.js';
import { MOTIFS } from './motifs.js';
import { fingerPanel, fingerBox } from './templates.js';

const { shapeText, fitInto } = HT_HELPERS;
const f1 = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;
const xf = (ds, m) => ds.map(d => cmdsToD(transformCmds(parsePath(d), m)));
const mv = (ds, dx, dy) => xf(ds, [1, 0, 0, 1, dx, dy]);
const poly = pts => 'M' + pts.map(([x, y]) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`).join('L') + 'Z';
const circ = (cx, cy, r, n = 48) => poly(Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]));
const ringD = (cx, cy, r1, r2, n = 120) => circ(cx, cy, r1, n) + poly(Array.from({ length: n }, (_, i) => [cx + r2 * Math.cos(-i / n * TAU), cy + r2 * Math.sin(-i / n * TAU)]));
const rect = (x0, y0, x1, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
function rrect(x0, y0, x1, y1, r, n = 8) {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2); const o = [];
  for (const [cx, cy, a0] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return poly(o);
}
const fit = (ds, x0, y0, w, h) => { const b = bboxOf(ds), k = Math.min(w / b.w, h / b.h); return xf(ds, [k, 0, 0, k, x0 + (w - b.w * k) / 2 - b.x0 * k, y0 + (h - b.h * k) / 2 - b.y0 * k]); };
const inPoly = (pts, x, y) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) r = !r; } return r; };
// inside a shape made of several rings (even-odd: a hole in a letter counts as outside)
const inside = (ds, x, y) => ds.flatMap(d => flatten(parsePath(d), 0.1)).filter(r => r.length > 2).reduce((n, r) => n + (inPoly(r, x, y) ? 1 : 0), 0) % 2 === 1;
// a thick line from a to b (a band with round ends), as separate pieces to union
function band(a, b, w) {
  const [ax, ay] = a, [bx, by] = b, L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * w / 2, ny = (bx - ax) / L * w / 2;
  return [poly([[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]), circ(ax, ay, w / 2, 16), circ(bx, by, w / 2, 16)];
}
function heartPts(cx, cy, s, n = 64) {
  const o = [], k = s / 32;
  for (let i = 0; i < n; i++) { const t = TAU * i / n; o.push([cx + 16 * Math.sin(t) ** 3 * k, cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k - 1.5 * k]); }
  return o;
}
async function words(eng, ctx, notes, s, font, box, maxH = Infinity) {
  s = String(s || '').trim(); if (!s) return null;
  const r = await shapeText(ctx, s, font, notes); if (!r) return null;
  const f = fitInto(r, box[0], box[1], box[2], box[3], maxH); eng.push(...f.ds); return f;
}
// the corner points of a path made only of straight lines
const ptsOf = d => (String(d).match(/-?\d+(\.\d+)?/g) || []).map(Number).reduce((o, v, i, a) => (i % 2 ? o : (o.push([v, a[i + 1]]), o)), []);

export const GM_KINDS = {
  namepuzzle: 'Name puzzle for a child', tictactoe: 'Tic-tac-toe game', maze: 'Marble maze', birdhouse: 'Bird house',
  coinbank: 'Money box with a coin slot', pettag: 'Pet tag (name and phone)', dreamcatcher: 'Dream catcher with feathers', domino: 'Domino set (28 tiles)',
};
export const GM_SHAPES = { bone: 'Bone', round: 'Round', heart: 'Heart' };
export const GM_PICS = { heart: 'Heart', star: 'Star', tooth: 'Tooth', cross: 'Cross', crescent: 'Crescent', words: 'The words (first line)' };
export const GM_HOWS = { ball: 'Marble maze in 3 layers', engrave: 'One board, maze engraved' };
// ready words and size for each kind (the user can change them)
export const GM_WORDS = {
  namepuzzle: { line1: 'Saleem', line2: '', size: 60 },
  tictactoe: { line1: 'Saleem', line2: '', size: 180 },
  maze: { line1: 'Saleem', line2: '', size: 160 },
  birdhouse: { line1: 'Saleem', line2: '', size: 130 },
  coinbank: { line1: 'Saleem', line2: 'My savings', size: 120 },
  pettag: { line1: 'My friend', line2: '07xx xxx xxxx', size: 38 },
  dreamcatcher: { line1: 'Saleem', line2: '', size: 180 },
  domino: { line1: '', line2: '', size: 44 },
};
export const GM_SIZE = {
  namepuzzle: ['Letter height (mm)', 35, 110], tictactoe: ['Board width (mm)', 120, 300], maze: ['Board width (mm)', 100, 300],
  birdhouse: ['Width (mm)', 100, 200], coinbank: ['Width (mm)', 80, 220], pettag: ['Width (mm)', 25, 60],
  dreamcatcher: ['Ring across (mm)', 110, 300], domino: ['Tile length (mm)', 30, 52],
};

// a maze: every cell joined to the next by one path only (depth-first, from a seed so the same seed gives the same maze)
function makeMaze(n, seed) {
  let s = (seed >>> 0) || 1; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const seen = Array.from({ length: n }, () => Array(n).fill(false)), links = [], stack = [[0, 0]]; seen[0][0] = true;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1], next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([u, v]) => u >= 0 && v >= 0 && u < n && v < n && !seen[v][u]);
    if (!next.length) { stack.pop(); continue; }
    const [u, v] = next[Math.floor(rnd() * next.length)]; seen[v][u] = true; links.push([x, y, u, v]); stack.push([u, v]);
  }
  return links;
}

export async function gameParts(opts = {}, ctx = {}) {
  const kind = GM_KINDS[opts.kind] ? opts.kind : 'namepuzzle';
  const t = clamp(+opts.t || 3, 1.5, 8), kerf = opts.kerf ?? 0.1, notes = [], warnings = [];
  const [, smin, smax] = GM_SIZE[kind], size = clamp(+opts.size || GM_WORDS[kind].size, smin, smax);
  const line1 = String(opts.line1 ?? '').trim(), line2 = String(opts.line2 ?? '').trim();
  const font = opts.font || 'alfa', font2 = opts.font2 || 'poppins', parts = [];
  let steps = [], sizeText = '', view = null;

  if (kind === 'namepuzzle') {
    const name = line1 || 'Saleem';
    let H = size, gap = Math.max(4, H * 0.08), m = Math.max(12, H * 0.25);
    const arabic = /[\u0600-\u06ff\u0700-\u074f]/.test(name);
    // one size for every letter: taken from the whole name, so small letters stay small
    const whole = await shapeText(ctx, name, font, notes);
    if (!whole) { warnings.push('Type a name for the puzzle.'); return { parts, notes, warnings, steps, sizeText, view, title: GM_KINDS[kind] }; }
    const pieces = [];
    if (arabic) pieces.push(whole); // joined letters: the word comes out as one piece, or a few where letters do not join
    else for (const ch of [...name]) { if (!ch.trim()) { pieces.push(null); continue; } const r = await shapeText(ctx, ch, font, notes); if (r) pieces.push(r); }
    // a long name: smaller letters so the board fits the bed
    const span = hh => { const kk = hh / whole.b.h; let w = 2 * Math.max(12, hh * 0.25) - Math.max(4, hh * 0.08); for (const r of pieces) w += r ? r.b.w * kk + Math.max(4, hh * 0.08) : hh * 0.3; return w; };
    if (span(H) > 396) { const was = H; while (H > 15 && span(H) > 396) H -= 1; gap = Math.max(4, H * 0.08); m = Math.max(12, H * 0.25); notes.push(`The letters are made ${f1(H)} mm high (not ${f1(was)} mm) so the puzzle fits the bed.`); }
    const k = H / whole.b.h, cut = [], eng = []; let x = m;
    for (const r of pieces) {
      if (!r) { x += H * 0.3; continue; }
      const ds = xf(r.d, [k, 0, 0, k, x - r.b.x0 * k, m - whole.b.y0 * k]);
      cut.push(...ds);
      if (opts.knobs) {
        // a 6 mm hole for a peg knob, at the middle of the letter if it is wood there, or nearby
        const b = bboxOf(ds), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
        const tries = [[cx, cy], [cx, b.y0 + b.h * 0.3], [cx, b.y0 + b.h * 0.7], [b.x0 + b.w * 0.3, cy], [b.x0 + b.w * 0.7, cy], [b.x0 + b.w * 0.25, b.y0 + b.h * 0.25], [b.x0 + b.w * 0.25, b.y0 + b.h * 0.75]];
        const ok = ([u, v]) => Array.from({ length: 12 }, (_, i) => [u + 4.5 * Math.cos(i / 6 * Math.PI), v + 4.5 * Math.sin(i / 6 * Math.PI)]).every(([p, q]) => inside(ds, p, q)) && inside(ds, u, v);
        const at = tries.find(ok); if (at) eng.push(circ(at[0], at[1], 3.05, 28)); // marked only: drilled or cut by choice below
      }
      x += r.b.w * k + gap;
    }
    const W = x - gap + m, BH = H + 2 * m, R = Math.min(14, m * 0.8);
    const knobHoles = opts.knobs ? eng.splice(0) : [];
    const board = { name: 'board', label: 'Board with the letters', w: f1(W), h: f1(BH), cut: [rrect(0, 0, W, BH, R), ...cut, ...knobHoles], eng: [], score: [] };
    const back = { name: 'backing', label: 'Backing board', w: f1(W), h: f1(BH), cut: [rrect(0, 0, W, BH, R)], eng: [], score: [] };
    if (line2) await words(back.eng, ctx, notes, line2, font2, [m, BH - m * 0.9, W - m, BH - m * 0.2]);
    parts.push(board, back);
    if (W > 400) warnings.push(`The puzzle is ${f1(W)} mm long, wider than the bed: make the letters smaller or the name shorter.`);
    notes.push('The letters are cut out of the board, so each letter is a puzzle piece that fits its own place. Pick a thick, bold font: thin letters break.');
    if (!arabic) notes.push('Small middle bits of letters like O, A, B and e come out loose: glue them onto the backing board in their place.');
    else notes.push('Joined Arabic letters come out as one piece. Check the spelling before cutting.');
    if (opts.knobs) notes.push('The 6 mm holes are for small wooden peg knobs (6 mm dowel, about 15 mm long), glued in so little hands can lift each letter.');
    steps = ['Cut the board with the letters and the backing board.', 'Glue the empty board onto the backing board, edges level. Keep the letters out.', opts.knobs ? 'Glue a short 6 mm dowel into the hole of each letter.' : 'Sand the letters so they lift out easily.', 'Paint the letters in bright colours with paint safe for children, then put them back in their places.'];
    view = { kind: 'iso', az: 0, el: 60, t, faces: [{ name: 'backing', o: [0, 0, t], u: [1, 0, 0], v: [0, 1, 0] }, { name: 'board', o: [0, 0, 2 * t], u: [1, 0, 0], v: [0, 1, 0] }] };
    sizeText = `${f1(W)} × ${f1(BH)} mm name puzzle, letters ${f1(H)} mm high`;
  } else if (kind === 'tictactoe') {
    const W = size, m = W * 0.1, band2 = line1 ? W * 0.16 : 0, H = W + band2, g = W - 2 * m, c = g / 3, lw = Math.max(1.6, W * 0.012);
    const board = { name: 'board', label: 'Board', w: f1(W), h: f1(H), cut: [rrect(0, 0, W, H, W * 0.06)], eng: [], score: [] };
    for (const i of [1, 2]) { board.eng.push(rrect(m + c * i - lw / 2, m, m + c * i + lw / 2, m + g, lw / 2)); board.eng.push(rrect(m, m + c * i - lw / 2, m + g, m + c * i + lw / 2, lw / 2)); }
    if (line1) await words(board.eng, ctx, notes, line1, font2, [m, W - m * 0.2, W - m, W + band2 - m * 0.5]);
    const p = c * 0.72, sp = p + 6, cutU = [], cut = [];
    for (let i = 0; i < 5; i++) {
      const x0 = i * sp, w = p * 0.24;
      cutU.push(...band([x0 + p * 0.14, p * 0.14], [x0 + p * 0.86, p * 0.86], w), ...band([x0 + p * 0.86, p * 0.14], [x0 + p * 0.14, p * 0.86], w));
      cut.push(ringD(x0 + p / 2, sp + p / 2, p / 2, p / 2 - p * 0.2, 72));
    }
    parts.push(board, { name: 'pieces', label: 'Five X and five O pieces', w: f1(5 * sp - 6), h: f1(sp + p), cutUnion: cutU, cut, eng: [], score: [], res: 20 });
    notes.push('Engrave the grid a little deeper (two passes) so it stands out. Paint the X pieces one colour and the O pieces another.');
    steps = ['Engrave the board, then cut it.', 'Cut the X and O pieces.', 'Sand, then paint or oil the pieces in two colours.'];
    sizeText = `${f1(W)} × ${f1(H)} mm tic-tac-toe board, pieces ${f1(p)} mm`;
  } else if (kind === 'maze') {
    const how = GM_HOWS[opts.how] ? opts.how : 'ball', W = size, n = clamp(Math.round(+opts.cells || 10), 5, 20);
    const m = Math.max(10, W * 0.07), c = (W - 2 * m) / n, w = Math.max(3, c * 0.3), pw = c - w, H = W + (line1 ? W * 0.12 : 0);
    if (pw < 6) warnings.push('The paths are very narrow: use fewer cells or a bigger board.');
    const links = makeMaze(n, +opts.seed || 7), cell = (i, j) => [m + i * c + w / 2, m + j * c + w / 2, m + (i + 1) * c - w / 2, m + (j + 1) * c - w / 2];
    const paths = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [a, b, x, y] = cell(i, j); paths.push(rect(a, b, x, y)); }
    for (const [x, y, u, v] of links) { const A = cell(x, y), B = cell(u, v); paths.push(rect(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3]))); }
    const [sa, sb, sx, sy] = cell(0, 0), [ea, eb, ex, ey] = cell(n - 1, n - 1);
    const startMark = circ((sa + sx) / 2, (sb + sy) / 2, pw * 0.22, 28), endMark = fit(MOTIFS.star.d, ea + pw * 0.15, eb + pw * 0.15, pw * 0.7, pw * 0.7);
    const R = Math.min(10, m * 0.8), outer = rrect(0, 0, W, H, R), holes = [[m / 2, m / 2], [W - m / 2, m / 2], [m / 2, H - m / 2], [W - m / 2, H - m / 2]].map(([x, y]) => circ(x, y, 1.65, 20));
    const nameBox = [m, W - m * 0.1, W - m, H - m * 0.4];
    if (how === 'engrave') {
      const p = { name: 'maze', label: 'Maze board', w: f1(W), h: f1(H), cut: [outer], eng: [...paths], engExact: [], score: [], res: 12 };
      p.eng.push(...fit(MOTIFS.star.d, ea + pw * 0.1, eb + pw * 0.1, pw * 0.8, pw * 0.8));
      if (line1) await words(p.eng, ctx, notes, line1, font2, nameBox);
      parts.push(p);
      notes.push('The paths are engraved dark. Start at the top left corner and find the way to the star with a finger or a pencil.');
      steps = ['Engrave the maze, then cut the board.', 'Seal it with oil or varnish.'];
      sizeText = `${f1(W)} × ${f1(H)} mm engraved maze, ${n} × ${n} cells`;
    } else {
      const base = { name: 'base', label: 'Base', w: f1(W), h: f1(H), cut: [outer, ...holes], eng: [startMark, ...endMark], score: [], res: 12 };
      if (line1) await words(base.eng, ctx, notes, line1, font2, nameBox);
      const mid = { name: 'maze', label: 'Maze layer', w: f1(W), h: f1(H), cut: [outer, ...holes], cutArt: paths, eng: [], score: [], res: 12 };
      const cover = { name: 'cover', label: 'Clear cover (acrylic)', w: f1(W), h: f1(H), cut: [outer, ...holes], eng: [], score: [] };
      parts.push(base, mid, cover);
      notes.push(`Use a marble or a steel ball about ${f1(Math.max(4, pw - 1.5))} mm across, and make the maze layer from wood as thick as the ball or a little thicker.`);
      notes.push('Cut the cover from 2 or 3 mm clear acrylic: peel the paper off only after cutting. The start is the circle, the end is the star.');
      notes.push('Change the maze number to get a new maze.');
      steps = ['Engrave the base, then cut the base and the maze layer from wood.', 'Cut the cover from clear acrylic.', 'Glue the maze layer onto the base, put the ball in, lay the cover on top.', 'Join the three layers with four 3 mm screws and nuts in the corner holes, or glue the cover on.'];
      view = { kind: 'iso', az: 20, el: 45, t, faces: [{ name: 'base', o: [0, 0, t], u: [1, 0, 0], v: [0, 1, 0] }, { name: 'maze', o: [0, 0, 2 * t], u: [1, 0, 0], v: [0, 1, 0] }] };
      sizeText = `${f1(W)} × ${f1(H)} mm marble maze, ${n} × ${n} cells, paths ${f1(pw)} mm`;
    }
  } else if (kind === 'birdhouse') {
    const X = size, Y = size, Z = Math.round(size * 1.05), apex = X / 2, hole = clamp(X * 0.25, 25, 38);
    const box = fingerBox({ X, Y, Z, t, kerf, bottom: true, top: false });
    // the front and back get a pointed top: the flat top edge of the finger panel becomes two slopes up to a point
    const gable = d => { const p = ptsOf(d); const i = p.findIndex((q, k) => k > 0 && Math.abs(q[1] - p[0][1]) < 0.01 && q[0] > X * 0.6); const out = [...p.slice(0, i), [X / 2, p[0][1] - apex], ...p.slice(i)]; return poly(out); };
    // shift the panels down so the point is at the top (y = 0); holes are placed in the shifted panel
    const doorY = apex + Z * 0.32;
    const front = { name: 'front', label: 'Front', w: f1(X), h: f1(Z + apex), cut: [...mv([gable(box.front.d)], 0, apex), circ(X / 2, doorY, hole / 2, 64), circ(X / 2, doorY + hole / 2 + 12, 3 + kerf / 2, 24)], eng: [], score: [] };
    const back = { name: 'back', label: 'Back', w: f1(X), h: f1(Z + apex), cut: [...mv([gable(box.back.d)], 0, apex), circ(X / 2, apex * 0.45, 2.6, 20)], eng: [], score: [] };
    if (line1) await words(front.eng, ctx, notes, line1, font, [X * 0.15, Z + apex - Z * 0.3, X * 0.85, Z + apex - Z * 0.08]);
    const slope = apex * Math.SQRT2, ov = 12;
    const roofA = { name: 'roof1', label: 'Roof, left', w: f1(slope + ov), h: f1(Y + 2 * t + 2 * ov), cut: [rect(0, 0, slope + ov, Y + 2 * t + 2 * ov)], eng: [], score: [] };
    const roofB = { name: 'roof2', label: 'Roof, right', w: f1(slope + ov + t), h: f1(Y + 2 * t + 2 * ov), cut: [rect(0, 0, slope + ov + t, Y + 2 * t + 2 * ov)], eng: [], score: [] };
    const floor = { name: 'floor', label: 'Floor', w: f1(X), h: f1(Y), cut: [box.bottom.d, ...[[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]].map(([a, b]) => circ(X * a, Y * b, 2.5, 16))], eng: [], score: [] };
    const sideL = { name: 'left', label: 'Left side', w: f1(Y), h: f1(Z), cut: [box.left.d], eng: [], score: [] };
    const sideR = { name: 'right', label: 'Right side', w: f1(Y), h: f1(Z), cut: [box.right.d], eng: [], score: [] };
    const perch = { name: 'perch', label: 'Perch', w: 50, h: 6, cut: [rrect(0, 0, 50, 6 - kerf, 1)], eng: [], score: [] };
    parts.push(front, back, sideL, sideR, floor, roofA, roofB, perch);
    notes.push(`The round door is ${f1(hole)} mm: about 28 mm suits sparrows and tits, 32 mm suits bigger birds.`);
    notes.push('Use outdoor plywood, and do not paint the inside. The four small holes in the floor let rain water out.');
    steps = ['Engrave the front, then cut all the pieces.', 'Join the front, back, sides and floor by their finger joints with outdoor wood glue.', 'Glue the two roof pieces on the slopes: the wider one overlaps the other at the top.', 'Glue the perch into the small hole under the door. Hang it by the hole in the back, out of the midday sun.'];
    const s2 = Math.SQRT1_2;
    view = { kind: 'iso', az: 30, el: 22, t, floor: [[0, 0], [X, 0], [X, Y], [0, Y]], faces: [
      { name: 'back', o: [0, t, Z + apex], u: [1, 0, 0], v: [0, 0, -1], shade: 0.3 },
      { name: 'left', o: [t, Y, Z], u: [0, -1, 0], v: [0, 0, -1], shade: 0.35 },
      { name: 'front', o: [0, Y, Z + apex], u: [1, 0, 0], v: [0, 0, -1] },
      { name: 'right', o: [X, Y, Z], u: [0, -1, 0], v: [0, 0, -1], shade: 0.16 },
      { name: 'roof1', o: [X / 2, Y + t + ov, Z + apex], u: [-s2, 0, -s2], v: [0, -1, 0], shade: 0.12 },
      { name: 'roof2', o: [X / 2, Y + t + ov, Z + apex + t], u: [s2, 0, -s2], v: [0, -1, 0], shade: 0.04 }] };
    sizeText = `${f1(X)} × ${f1(Y)} mm bird house, ${f1(Z + apex)} mm high`;
  } else if (kind === 'coinbank') {
    const X = size, Y = Math.round(size * 0.7), Z = Math.round(size * 0.8);
    const box = fingerBox({ X, Y, Z, t, kerf, bottom: true, top: true });
    const slotL = clamp(X * 0.35, 30, 45), plug = 40;
    const front = { name: 'front', label: 'Front', w: X, h: Z, cut: [box.front.d], eng: [], score: [] };
    await words(front.eng, ctx, notes, line1, font, [X * 0.12, Z * 0.18, X * 0.88, Z * 0.55]);
    await words(front.eng, ctx, notes, line2, font2, [X * 0.15, Z * 0.6, X * 0.85, Z * 0.8]);
    const lid = { name: 'lid', label: 'Lid with the coin slot', w: X, h: Y, cut: [box.top.d, rrect(X / 2 - slotL / 2, Y / 2 - 2.6, X / 2 + slotL / 2, Y / 2 + 2.6, 2.5)], eng: [], score: [] };
    const bottom = { name: 'bottom', label: 'Bottom with the round opening', w: X, h: Y, cut: [box.bottom.d, circ(X / 2, Y / 2, plug / 2, 90)], eng: [], score: [] };
    const capA = { name: 'cap1', label: 'Cap, outer disc', w: 52, h: 52, cut: [circ(26, 26, 26, 90)], eng: [], score: [] };
    const capB = { name: 'cap2', label: 'Cap, inner disc', w: f1(plug + 0.2), h: f1(plug + 0.2), cut: [circ((plug + 0.2) / 2, (plug + 0.2) / 2, (plug + 0.2 + kerf) / 2, 90)], eng: [], score: [] };
    parts.push(front, { name: 'back', label: 'Back', w: X, h: Z, cut: [box.back.d], eng: [], score: [] }, { name: 'left', label: 'Left side', w: Y, h: Z, cut: [box.left.d], eng: [], score: [] }, { name: 'right', label: 'Right side', w: Y, h: Z, cut: [box.right.d], eng: [], score: [] }, lid, bottom, capA, capB);
    if (X < Math.max(60, slotL + 20)) warnings.push('The box is small for the coin slot: make it wider.');
    notes.push(`The slot is ${f1(slotL)} × 5 mm, for coins and folded notes. The cap presses into the ${plug} mm opening under the box to take the money out.`);
    steps = ['Engrave the front, then cut all the pieces.', 'Glue the box together by its finger joints: front, back, sides, lid and bottom.', 'Glue the small cap disc in the middle of the big one. When dry, press it into the round opening under the box.', 'If the cap is loose, add a turn of tape round the small disc; if it is tight, sand it a little.'];
    view = { kind: 'box', t };
    sizeText = `${X} × ${Y} × ${Z} mm money box`;
  } else if (kind === 'pettag') {
    const shape = GM_SHAPES[opts.shape] ? opts.shape : 'bone', W = size;
    let p;
    if (shape === 'bone') {
      const H = W * 0.55, r = H * 0.29, hole = circ(r * 1.05, H / 2, 1.6, 20);
      p = { name: 'tag', label: 'Pet tag', w: f1(W), h: f1(H), cutUnion: [rect(r, H * 0.24, W - r, H * 0.76), circ(r, r, r), circ(r, H - r, r), circ(W - r, r, r), circ(W - r, H - r, r)], cut: [hole], eng: [], score: [], res: 32 };
      await words(p.eng, ctx, notes, line1, font, [W * 0.26, H * 0.24, W * 0.86, line2 ? H * 0.56 : H * 0.76]);
      await words(p.eng, ctx, notes, line2, font2, [W * 0.26, H * 0.58, W * 0.84, H * 0.74]);
    } else if (shape === 'round') {
      const r = W / 2, H = W + 6;
      p = { name: 'tag', label: 'Pet tag', w: f1(W), h: f1(H), cutUnion: [circ(r, r + 6, r, 96), circ(r, 5, 5, 32)], cut: [circ(r, 4.5, 1.6, 20)], eng: [ringD(r, r + 6, r - 1.6, r - 2.4)], score: [], res: 32 };
      await words(p.eng, ctx, notes, line1, font, [r - r * 0.7, r + 6 - r * 0.55, r + r * 0.7, line2 ? r + 6 + r * 0.05 : r + 6 + r * 0.4]);
      await words(p.eng, ctx, notes, line2, font2, [r - r * 0.62, r + 6 + r * 0.15, r + r * 0.62, r + 6 + r * 0.45]);
    } else {
      const hp = heartPts(W / 2, W * 0.5 + 3, W * 1.02), b = bboxOf([poly(hp)]);
      p = { name: 'tag', label: 'Pet tag', w: f1(W), h: f1(b.y1), cutUnion: [poly(hp), circ(W / 2, b.y0 + 3, 5, 32)], cut: [circ(W / 2, b.y0 + 2.5, 1.6, 20)], eng: [], score: [], res: 32 };
      await words(p.eng, ctx, notes, line1, font, [W * 0.18, b.y0 + b.h * 0.22, W * 0.82, line2 ? b.y0 + b.h * 0.5 : b.y0 + b.h * 0.62]);
      await words(p.eng, ctx, notes, line2, font2, [W * 0.24, b.y0 + b.h * 0.52, W * 0.76, b.y0 + b.h * 0.66]);
    }
    parts.push(p);
    notes.push('Cut the tag from 3 mm hard wood or 2 to 3 mm acrylic, and seal wood with varnish against water. Hang it on the collar with a split ring.');
    if (line2) notes.push('Check the phone number twice before engraving it.');
    steps = ['Engrave the name and the phone number, then cut the tag.', 'Sand the edges, seal the wood, and hang it on the collar with a split ring.'];
    sizeText = `${f1(p.w)} × ${f1(p.h)} mm pet tag`;
  } else if (kind === 'dreamcatcher') {
    const pic = GM_PICS[opts.pic] || MOTIFS[opts.pic]?.d ? opts.pic : 'heart', D = size, R = D / 2, bw = Math.max(4, D * 0.045), sw = Math.max(1.6, D * 0.011), cx = R, cy = R + 10;
    const rc = R * 0.2, U = [ringD(cx, cy, R, R - bw, 160), circ(cx, 5, 7, 32), rect(cx - 4, 5, cx + 4, cy - R + bw * 0.5)];
    // the web: eight spokes and three rows of strands that dip toward the middle, like a real dream catcher
    const N = 8, at = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    for (let i = 0; i < N; i++) U.push(...band(at(i / N * TAU, rc), at(i / N * TAU, R - bw * 0.5), sw));
    for (const f of [0.42, 0.62, 0.82]) {
      const r = rc + (R - bw - rc) * f;
      for (let i = 0; i < N; i++) {
        const a0 = (i + (f === 0.62 ? 0.5 : 0)) / N * TAU, a1 = a0 + TAU / N, pts = [];
        for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8, dip = 1 - 0.1 * Math.sin(Math.PI * k / 8); pts.push(at(a, r * dip)); }
        for (let k = 0; k < 8; k++) U.push(...band(pts[k], pts[k + 1], sw));
      }
    }
    const ring = { name: 'catcher', label: 'Dream catcher', w: f1(D), h: f1(D + 10), cutUnion: U, cut: [circ(cx, 5, 2.6, 20)], eng: [], score: [], res: 14 };
    // the middle: a disc with a picture cut through it, or the words engraved
    U.push(circ(cx, cy, rc + sw, 72));
    if (pic === 'words' && line1) { ring.eng.push(ringD(cx, cy, rc + sw - 1.2, rc + sw - 2)); await words(ring.eng, ctx, notes, line1, font, [cx - rc * 0.82, cy - rc * 0.4, cx + rc * 0.82, cy + rc * 0.4]); }
    else {
      const art = pic === 'crescent' ? MOTIFS.crescent?.d : MOTIFS[pic]?.d;
      if (art) ring.cutArt = fit(art, cx - rc * 0.62, cy - rc * 0.62, rc * 1.24, rc * 1.24);
    }
    // three holes under the ring for the feathers' strings
    const fa = [100, 90, 80].map(a => a * Math.PI / 180);
    for (const a of fa) { const [x, y] = at(a, R - bw / 2); ring.cut.push(circ(x, y, 1.1, 16)); }
    parts.push(ring);
    const FL = D * 0.42, FW = FL * 0.3;
    for (let k = 0; k < 3; k++) {
      const L = k === 1 ? FL : FL * 0.85, ww = k === 1 ? FW : FW * 0.85, pts = [];
      for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push([ww / 2 + ww / 2 * Math.sin(Math.PI * s) ** 0.8 * (1 - 0.25 * s), 6 + L * s]); }
      for (let i = 40; i >= 0; i--) { const s = i / 40; pts.push([ww / 2 - ww / 2 * Math.sin(Math.PI * s) ** 0.8 * (1 - 0.25 * s), 6 + L * s]); }
      const fe = { name: `feather${k + 1}`, label: `Feather ${k + 1}`, w: f1(ww), h: f1(L + 6), cutUnion: [poly(pts), circ(ww / 2, 4, 3.5, 24), rect(ww / 2 - 1.5, 4, ww / 2 + 1.5, 10)], cut: [circ(ww / 2, 4, 1.1, 16)], eng: [rect(ww / 2 - 0.5, 8, ww / 2 + 0.5, 6 + L * 0.96)], score: [], res: 20 };
      // little cuts into the sides, like the barbs of a feather
      for (let i = 1; i <= 6; i++) { const y = 6 + L * (0.18 + i * 0.11), side = i % 2 ? 1 : -1, x0 = ww / 2 + side * 0.8; fe.eng.push(...band([x0, y], [ww / 2 + side * ww * 0.38, y + L * 0.06], 0.7)); }
      parts.push(fe);
    }
    notes.push('The web strands are thin: cut it from good 3 mm birch plywood and lift it out gently. Hang the feathers on thread or thin cord through the three small holes.');
    steps = ['Engrave, then cut the dream catcher and the three feathers.', 'Tie each feather on 6 to 10 cm of thread or cord through the small holes, the longest in the middle.', 'Add a few beads on the threads if you like, and hang it by the top hole.'];
    sizeText = `${f1(D)} mm dream catcher with 3 feathers ${f1(FL)} mm long`;
  } else if (kind === 'domino') {
    const L = size, Wt = L / 2, gp = 2.5, cols = 7, rows = 4, r = Wt * 0.075, cut = [], eng = [];
    const spots = { 0: [], 1: [[0.5, 0.5]], 2: [[0.25, 0.25], [0.75, 0.75]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.25, 0.22], [0.75, 0.22], [0.25, 0.5], [0.75, 0.5], [0.25, 0.78], [0.75, 0.78]] };
    const tiles = []; for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) tiles.push([a, b]);
    tiles.forEach(([a, b], i) => {
      const x = (i % cols) * (Wt + gp), y = Math.floor(i / cols) * (L + gp);
      cut.push(rrect(x, y, x + Wt, y + L, Wt * 0.12));
      eng.push(rect(x + Wt * 0.15, y + L / 2 - 0.4, x + Wt * 0.85, y + L / 2 + 0.4));
      for (const [half, nn] of [[0, a], [1, b]]) for (const [u, v] of spots[nn]) eng.push(circ(x + u * Wt, y + half * L / 2 + v * L / 2, r, 20));
    });
    const W = cols * (Wt + gp) - gp, H = rows * (L + gp) - gp;
    parts.push({ name: 'tiles', label: 'Domino tiles (28)', w: f1(W), h: f1(H), cut, eng: [], engExact: eng, score: [] });
    notes.push('Engrave the pips a little deep (two passes), then fill them with paint and sand the top clean. Use 3 to 6 mm wood: thicker tiles stand better.');
    if (line1) notes.push('The words are not used for dominoes.');
    steps = ['Engrave the pips, then cut the 28 tiles.', 'Fill the pips with paint, let it dry, and sand the faces smooth.'];
    sizeText = `28 domino tiles, ${f1(Wt)} × ${f1(L)} mm each`;
  }
  for (const p of parts) if (p.w > 400 || p.h > 400) warnings.push(`${p.label} is ${p.w} × ${p.h} mm, bigger than the bed: make it smaller.`);
  if (+opts.size && +opts.size !== size) notes.push(`The size is kept between ${smin} and ${smax} mm for this design.`);
  if ((line1 || line2) && kind !== 'domino') notes.push('Check the spelling of every line before cutting, above all words typed in Arabic or Sureth.');
  return { parts, notes, warnings, steps, sizeText, view, title: GM_KINDS[kind] };
}
