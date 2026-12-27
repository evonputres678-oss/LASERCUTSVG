// Roses, filigree and keepsakes: six makes from the ideas Saleem sent (gift and wedding pieces popular on laser pages),
// every drawing our own, made here in code from simple shapes (nothing traced or copied).
//  rose:     a rose on a long stem with leaves and a heart, standing in an oval base
//  dovecross: a filigree cross: a frame with two doves, two hearts and a vine down the stem, one piece
//  clock:    an ornate clock face with Roman numbers and a scroll edge, a hole for a clock movement
//  topper:   a tree-top star with a name, and a stem with slots to tie it to the tree
//  garland:  a name garland: one flag per letter (pennant, heart or round) with two holes for the string
//  weddate:  a round wedding-day plaque: names, the month calendar with a heart round the day, two rings
import { X6_HELP } from './xmas6.js';
import { MOTIFS } from './motifs.js';
import { bboxOf } from './text.js';
const { xf, poly, circPts, circ, ringD, rect, rrect, fit, band, ell, starPts, words, slotBase, loop, holeBand, f1, clamp } = X6_HELP;
const TAU = Math.PI * 2;

export const LN_KINDS = {
  rose: 'Rose on a heart stem (stands in a base)', dovecross: 'Filigree cross with doves and hearts', clock: 'Ornate clock face (Roman numbers)',
  topper: 'Tree-top star with a name', garland: 'Name garland (one flag per letter)', weddate: 'Wedding day plaque (calendar with a heart on the date)',
};
export const LN_HOWS = { engrave: 'Engraved', cut: 'Cut through' };
export const LN_SHAPES = { pennant: 'Pennant flags', heart: 'Hearts', round: 'Round' };
export const LN_WORDS = {
  rose: { line1: 'Saleem', line2: '', size: 220 }, dovecross: { line1: '', line2: '', size: 200 }, clock: { line1: 'Saleem', line2: '', size: 260 },
  topper: { line1: 'Saleem', line2: '2026', size: 150 }, garland: { line1: 'SALEEM', line2: '', size: 90 }, weddate: { line1: 'Saleem & My love', line2: 'Our wedding day', size: 220 },
};
export const LN_SIZE = { rose: ['height', 140, 380], dovecross: ['height', 120, 380], clock: ['width', 160, 380], topper: ['height', 100, 260], garland: ['flag height', 60, 160], weddate: ['width', 160, 380] };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// a smooth line as a chain of round-ended bands (for stems, vines and spirals)
const stroke = (pts, w) => { const o = []; for (let i = 1; i < pts.length; i++) o.push(...band(pts[i - 1], pts[i], w)); return o; };
const leaf = (x, y, L, a) => ell(x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2, L / 2, L * 0.2, a, 40);
const heartAt = (cx, cy, w) => fit(MOTIFS.heart.d, cx - w / 2, cy - w * 0.45, w, w * 0.9);

// a rose head: a cup and petals as one outline, with a spiral and petal lines inside
function roseHead(cx, cy, r) {
  const outline = [ell(cx, cy + r * 0.1, r * 0.85, r * 0.7), ell(cx - r * 0.55, cy + r * 0.05, r * 0.42, r * 0.58, 0.45), ell(cx + r * 0.55, cy + r * 0.05, r * 0.42, r * 0.58, -0.45),
    ell(cx - r * 0.28, cy - r * 0.5, r * 0.42, r * 0.36, -0.35), ell(cx + r * 0.28, cy - r * 0.5, r * 0.42, r * 0.36, 0.35), ell(cx, cy + r * 0.5, r * 0.7, r * 0.4)];
  const sp = [], turns = 2.1, n = 60, w = Math.max(0.9, r * 0.045);
  for (let i = 0; i <= n; i++) { const t = i / n, a = -1.2 + t * turns * TAU, rr = r * (0.06 + 0.42 * t); sp.push([cx + rr * Math.cos(a), cy - r * 0.12 + rr * 0.8 * Math.sin(a)]); }
  const arc = (x, y, rx, ry, a0, a1) => Array.from({ length: 20 }, (_, i) => { const a = a0 + (a1 - a0) * i / 19; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
  const lines = [...stroke(sp, w), ...stroke(arc(cx - r * 0.05, cy + r * 0.05, r * 0.72, r * 0.55, 2.5, 3.9), w), ...stroke(arc(cx + r * 0.05, cy + r * 0.05, r * 0.72, r * 0.55, -0.75, 0.65), w),
    ...stroke(arc(cx, cy + r * 0.25, r * 0.55, r * 0.35, 0.4, 2.75), w)];
  return { outline, lines };
}
// C-scroll lobes round a circle, for the clock's ornate edge
function scrollEdge(cx, cy, R, n = 8) {
  const out = [], holes = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU - Math.PI / 2, big = i % 2 === 0, L = R * (big ? 0.28 : 0.16), x = cx + Math.cos(a) * (R + L * 0.35), y = cy + Math.sin(a) * (R + L * 0.35);
    out.push(ell(x, y, L * 0.75, L * (big ? 0.62 : 0.5), a + Math.PI / 2, 40));
    for (const s of [-1, 1]) { const b = a + s * (big ? 0.2 : 0.12), x2 = cx + Math.cos(b) * (R + L * 0.25), y2 = cy + Math.sin(b) * (R + L * 0.25); out.push(circ(x2, y2, L * 0.42, 28)); holes.push(circ(x2, y2, L * 0.16, 20)); }
    if (big) holes.push(ell(x + Math.cos(a) * L * 0.12, y + Math.sin(a) * L * 0.12, L * 0.3, L * 0.14, a + Math.PI / 2, 28));
  }
  return { out, holes };
}

export async function lunaParts(opts = {}, ctx = {}) {
  const kind = LN_KINDS[opts.kind] ? opts.kind : 'rose';
  const t = clamp(+opts.t || 3, 1.5, 8), kerf = opts.kerf ?? 0.1, notes = [], warnings = [];
  const [, smin, smax] = LN_SIZE[kind], size = clamp(+opts.size || LN_WORDS[kind].size, smin, smax);
  const line1 = String(opts.line1 ?? '').trim(), line2 = String(opts.line2 ?? '').trim();
  const font = opts.font || 'greatvibes', font2 = opts.font2 || 'cinzel', how = LN_HOWS[opts.how] ? opts.how : 'engrave', parts = [];
  let steps = [], sizeText = '', view = null;

  if (kind === 'rose') {
    const H = size, r = H * 0.17, cx = H * 0.26, cy = r * 1.05, sw = Math.max(4.5, H * 0.022), tabW = Math.max(14, H * 0.08);
    const U = [], eng = [], cut = [];
    const rh = roseHead(cx, cy, r); U.push(...rh.outline);
    if (how === 'cut') cut.push(...rh.lines.filter((_, i) => i % 3 === 0)); // the slits are the bands themselves
    else eng.push(...rh.lines);
    // the stem: a gentle S from under the rose to the base
    const stem = Array.from({ length: 30 }, (_, i) => { const u = i / 29; return [cx + Math.sin(u * Math.PI * 1.6) * H * 0.04, cy + r * 0.7 + u * (H - cy - r * 0.7)]; });
    U.push(...stroke(stem, sw));
    const at = u => stem[Math.round(u * 29)];
    for (const [u, a, L] of [[0.18, -0.6, r * 1.1], [0.32, Math.PI + 0.55, r * 1.0], [0.62, -0.35, r * 0.7]]) {
      const [x, y] = at(u); U.push(leaf(x, y, L, a));
      const m = [x + Math.cos(a) * L * 0.1, y + Math.sin(a) * L * 0.1], e = [x + Math.cos(a) * L * 0.85, y + Math.sin(a) * L * 0.85];
      (how === 'cut' ? cut : eng).push(...band(m, e, Math.max(0.9, H * 0.004)));
    }
    // a heart frame on the stem, with the name in it
    const [hx, hy] = at(0.45), hw = r * 1.6;
    U.push(holeBand(heartAt(hx, hy, hw)[0], heartAt(hx, hy + hw * 0.02, hw - Math.max(7, hw * 0.16))[0]));
    U.push(rect(cx - tabW / 2, H - 1, cx + tabW / 2, H + t));
    const W = cx * 2;
    const p = { name: 'rose', label: 'Rose', w: f1(W), h: f1(H + t), cutUnion: U, cutArt: how === 'cut' ? cut : undefined, cut: [], eng, score: [], res: 16 };
    const BW = Math.max(80, W * 1.15), BD = Math.max(45, H * 0.22);
    const base = { name: 'base', label: 'Oval base', w: f1(BW), h: f1(BD), cut: [ell(BW / 2, BD / 2, BW / 2, BD / 2, 0, 96)], eng: [ell(BW / 2, BD / 2, BW / 2 - 3, BD / 2 - 3, 0, 96) + ell(BW / 2, BD / 2, BW / 2 - 4, BD / 2 - 4, 0, 96).replace(/^M/, 'M')], score: [] };
    base.eng = [holeBand(ell(BW / 2, BD / 2, BW / 2 - 3, BD / 2 - 3, 0, 96), ell(BW / 2, BD / 2, BW / 2 - 4.1, BD / 2 - 4.1, 0, 96))];
    base.cut.push(...slotBase(BW, BD, [[BW / 2, BD * 0.42, tabW]], t, kerf).slice(1));
    await words(base.eng, ctx, notes, line1, font, [BW * 0.2, BD * 0.56, BW * 0.8, BD * 0.88]);
    parts.push(p, base);
    view = { kind: 'stand', t, front: 'rose', base: 'base', tab: [f1(cx), f1(H)], slot: [f1(BW / 2), f1(BD * 0.42)] };
    notes.push('A rose that never fades: paint the head red and the leaves green, or leave the wood natural.');
    steps = ['Engrave, then cut the rose and the base.', 'Push the tab under the stem into the slot of the base and glue it.'];
    sizeText = `${f1(W)} × ${f1(H)} mm rose on a ${f1(BW)} × ${f1(BD)} mm base`;
  } else if (kind === 'dovecross') {
    const H = size, W = H * 0.72, bw = H * 0.26, ay = H * 0.2, ah = bw, fr = Math.max(3.5, H * 0.022), cx = W / 2, top = 9;
    const pts = [[cx - bw / 2, top], [cx + bw / 2, top], [cx + bw / 2, top + ay], [W, top + ay], [W, top + ay + ah], [cx + bw / 2, top + ay + ah], [cx + bw / 2, top + H - 9], [cx - bw / 2, top + H - 9], [cx - bw / 2, top + ay + ah], [0, top + ay + ah], [0, top + ay], [cx - bw / 2, top + ay]];
    const inner = pts.map(([x, y]) => [x + (x <= cx - bw / 2 + 0.01 ? (x === 0 ? fr : fr) : x >= cx + bw / 2 - 0.01 ? -fr : 0), y]);
    // the inner opening: the same cross, the frame width in from every side
    const ip = [[cx - bw / 2 + fr, top + fr], [cx + bw / 2 - fr, top + fr], [cx + bw / 2 - fr, top + ay + fr], [W - fr, top + ay + fr], [W - fr, top + ay + ah - fr], [cx + bw / 2 - fr, top + ay + ah - fr], [cx + bw / 2 - fr, top + H - 9 - fr], [cx - bw / 2 + fr, top + H - 9 - fr], [cx - bw / 2 + fr, top + ay + ah - fr], [fr, top + ay + ah - fr], [fr, top + ay + fr], [cx - bw / 2 + fr, top + ay + fr]];
    void inner;
    const U = [holeBand(poly(pts), poly(ip))], L = loop(cx, 0); U.push(L.tab);
    const o = 0.9; // art reaches 0.9 mm into the frame so it is joined to it
    const armW = cx - bw / 2 - fr, y0 = top + ay + fr - o, y1 = top + ay + ah - fr + o;
    // a small solid cross in the middle
    const c = bw - 2 * fr, mx = cx, my = top + ay + ah / 2;
    U.push(rect(mx - c * 0.12, top + fr - o, mx + c * 0.12, top + ay + ah - fr + o), rect(cx - bw / 2 + fr - o, my - c * 0.12, cx + bw / 2 - fr + o, my + c * 0.12));
    // doves facing the middle, hearts at the arm ends
    // a rail along both arms; the doves sit on it facing the middle, a heart at each end
    U.push(...band([fr - o, my + ah * 0.18], [W - fr + o, my + ah * 0.18], Math.max(2.2, H * 0.011)));
    let dv = fit(MOTIFS.dove.d.slice(0, 1), fr + armW * 0.34, y0 + 1, armW * 0.62, my + ah * 0.18 - y0 - 1);
    { const b = bboxOf(dv); dv = xf(dv, [1, 0, 0, 1, 0, my + ah * 0.18 + 0.6 - (b.y0 + b.h)]); }
    U.push(...xf(dv, [-1, 0, 0, 1, W, 0]), ...dv);
    for (const s of [0, 1]) { const hx = s ? W - fr - armW * 0.16 : fr + armW * 0.16; U.push(...heartAt(hx, my, armW * 0.28)); U.push(...band([hx, y0], [hx, y1], 2.2)); }
    // a vine with leaves down the stem
    const sx0 = cx - bw / 2 + fr, sx1 = cx + bw / 2 - fr, sy0 = top + ay + ah - fr, sy1 = top + H - 9 - fr, vine = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40; vine.push([cx + Math.sin(u * TAU * 2.5) * (sx1 - sx0) * 0.38, sy0 - o + u * (sy1 - sy0 + 2 * o)]); }
    U.push(...stroke(vine, Math.max(2.2, H * 0.012)));
    for (let i = 1; i < 10; i++) { const [x, y] = vine[i * 4], s = i % 2 ? 1 : -1; U.push(leaf(x, y, (sx1 - sx0) * 0.34, s > 0 ? -0.5 : Math.PI + 0.5)); }
    for (const yy of [sy0 + 1, sy1 - 1]) U.push(...band([sx0 - o, yy], [sx1 + o, yy], 2));
    const p = { name: 'cross', label: 'Cross', w: f1(W), h: f1(H + top), cutUnion: U, cut: [L.hole], eng: [], score: [], res: 18 };
    parts.push(p);
    notes.push('Everything inside the frame is joined to it, so the cross comes out as one piece. Hang it from the top hole.');
    steps = ['Cut the cross (no engraving needed).', 'Sand lightly and tie a ribbon through the top hole.'];
    sizeText = `${f1(W)} × ${f1(H)} mm filigree cross`;
  } else if (kind === 'clock') {
    const D = size, R = D * 0.36, cx = D / 2, cy = D / 2;
    const se = scrollEdge(cx, cy, R, 8);
    const U = [circ(cx, cy, R, 160), ...se.out], eng = [holeBand(circ(cx, cy, R - 3, 160), circ(cx, cy, R - 4.2, 160))], cutArt = [...se.holes];
    const nums = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU - Math.PI / 2, x = cx + Math.cos(a) * R * 0.76, y = cy + Math.sin(a) * R * 0.76, bh = R * 0.17, bw = R * (nums[i].length > 2 ? 0.3 : 0.22);
      const tmp = [];
      await words(tmp, ctx, notes, nums[i], font2, [x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2]);
      (how === 'cut' ? cutArt : eng).push(...tmp);
      eng.push(circ(cx + Math.cos(a + TAU / 24) * R * 0.9, cy + Math.sin(a + TAU / 24) * R * 0.9, Math.max(0.8, R * 0.012), 16));
    }
    await words(eng, ctx, notes, line1, font, [cx - R * 0.42, cy + R * 0.22, cx + R * 0.42, cy + R * 0.45]);
    const p = { name: 'clock', label: 'Clock face', w: f1(D), h: f1(D), cutUnion: U, cutArt, cut: [circ(cx, cy, 4.25, 32)], eng, score: [], res: 14 };
    parts.push(p);
    notes.push('The middle hole is 8.5 mm, for a common quartz clock movement with a long shaft. Check your movement before cutting.');
    steps = ['Engrave, then cut the clock face.', 'Push the clock movement through the middle hole from the back and fit the hands.'];
    sizeText = `${f1(D)} mm clock face`;
  } else if (kind === 'topper') {
    const S = size * 0.62, cx = S / 2 + 2, cy = S / 2 + 2, stemW = S * 0.2, stemH = size - S * 0.9;
    const star = poly(starPts(cx, cy, S / 2, S * 0.21));
    const U = [star, rrect(cx - stemW / 2, cy + S * 0.2, cx + stemW / 2, cy + S * 0.2 + stemH, 3)], eng = [], cut = [];
    eng.push(holeBand(poly(starPts(cx, cy, S / 2 - 3, S * 0.21 - 1.6)), poly(starPts(cx, cy, S / 2 - 4.2, S * 0.21 - 2.4))));
    eng.push(holeBand(circ(cx, cy, S * 0.19, 80), circ(cx, cy, S * 0.175, 80)));
    await words(eng, ctx, notes, line1, font, [cx - S * 0.16, cy - S * 0.08, cx + S * 0.16, cy + S * 0.06]);
    await words(eng, ctx, notes, line2, font2, [cx - S * 0.1, cy + S * 0.07, cx + S * 0.1, cy + S * 0.14]);
    const y0 = cy + S * 0.2 + stemH * 0.3;
    for (const yy of [y0, y0 + stemH * 0.35]) for (const s of [-1, 1]) cut.push(rrect(cx + s * stemW * 0.22 - 1.6, yy, cx + s * stemW * 0.22 + 1.6, yy + 5.5, 1));
    const p = { name: 'topper', label: 'Tree-top star', w: f1(S + 4), h: f1(cy + S * 0.2 + stemH + 1), cutUnion: U, cut, eng, score: [], res: 16 };
    parts.push(p);
    notes.push('Tie the stem to the top of the tree with two cable ties or a ribbon through the slots.');
    steps = ['Engrave, then cut the star.', 'Paint it gold if you like, then tie the stem to the top of the tree.'];
    sizeText = `${f1(S + 4)} × ${f1(p.h)} mm tree-top star`;
  } else if (kind === 'garland') {
    const H = size, W = H * 0.8, shape = LN_SHAPES[opts.shape] ? opts.shape : 'pennant';
    const letters = [...(line1 || 'SALEEM').replace(/\s+/g, '')].slice(0, 16);
    for (const [i, ch] of letters.entries()) {
      let out;
      if (shape === 'heart') out = heartAt(W / 2, H / 2, W)[0];
      else if (shape === 'round') out = circ(W / 2, W / 2, W / 2, 96);
      else out = poly([[0, 0], [W, 0], [W, H * 0.72], [W / 2, H], [0, H * 0.72]]);
      const hy = shape === 'heart' ? H * 0.24 : shape === 'round' ? W * 0.18 : 6;
      const p = { name: `flag${i + 1}`, label: `Flag ${i + 1}`, w: f1(W), h: f1(shape === 'round' ? W : H), cut: [out, circ(W * 0.2, hy, 1.8, 20), circ(W * 0.8, hy, 1.8, 20)], eng: [], score: [] };
      const box = shape === 'round' ? [W * 0.25, W * 0.3, W * 0.75, W * 0.8] : shape === 'heart' ? [W * 0.3, H * 0.28, W * 0.7, H * 0.66] : [W * 0.22, H * 0.16, W * 0.78, H * 0.66];
      const tmp = []; await words(tmp, ctx, notes, ch, font2, box);
      if (how === 'cut') p.cut.push(...tmp); else p.eng.push(...tmp);
      parts.push(p);
    }
    if (how === 'cut') notes.push('With the letters cut through, the middles of A, B, D, O, P, Q and R fall out: use a stencil font if you want to keep them.');
    notes.push('Thread a ribbon or twine through the two holes of every flag, in order.');
    steps = ['Engrave, then cut all the flags.', 'Thread a ribbon through the holes, letter by letter.'];
    sizeText = `${letters.length} flags, ${f1(W)} × ${f1(H)} mm each`;
  } else if (kind === 'weddate') {
    const D = size, R = D / 2, cx = R, cy = R + 8, Lp = loop(cx, 0);
    const p = { name: 'plaque', label: 'Plaque', w: f1(D), h: f1(D + 8), cutUnion: [circ(cx, cy, R, 160), Lp.tab], cut: [Lp.hole], eng: [holeBand(circ(cx, cy, R - 3, 160), circ(cx, cy, R - 4.2, 160))], score: [], res: 16 };
    const m = String(opts.date || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), Y = m ? +m[1] : 2026, M = m ? clamp(+m[2], 1, 12) : 5, Dd = m ? +m[3] : 16;
    const days = new Date(Y, M, 0).getDate(), day = clamp(Dd, 1, days), first = (new Date(Y, M - 1, 1).getDay() + 6) % 7;
    await words(p.eng, ctx, notes, line1, font, [cx - R * 0.66, cy - R * 0.78, cx + R * 0.66, cy - R * 0.5]);
    await words(p.eng, ctx, notes, `${MONTHS[M - 1]} ${Y}`, font2, [cx - R * 0.4, cy - R * 0.44, cx + R * 0.4, cy - R * 0.32]);
    const gx = cx - R * 0.6, gw = R * 1.2, cw = gw / 7, gy = cy - R * 0.29, rh = R * 0.105;
    const heads = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    for (let c = 0; c < 7; c++) await words(p.eng, ctx, notes, heads[c], font2, [gx + c * cw + cw * 0.1, gy, gx + (c + 1) * cw - cw * 0.1, gy + rh * 0.5], rh * 0.32);
    for (let d = 1; d <= days; d++) {
      const k = first + d - 1, r = Math.floor(k / 7), c = k % 7, x = gx + c * cw, y = gy + rh * 0.75 + r * rh;
      await words(p.eng, ctx, notes, String(d), 'poppins', [x + cw * 0.15, y + rh * 0.2, x + cw * 0.85, y + rh * 0.74], rh * 0.45);
      if (d === day) { const hw = cw * 1.25; p.eng.push(holeBand(heartAt(x + cw / 2, y + rh * 0.47, hw)[0], heartAt(x + cw / 2, y + rh * 0.47 + 0.15, hw - 2.4)[0])); }
    }
    for (const s of [-1, 1]) p.eng.push(ringD(cx + s * R * 0.065, cy + R * 0.72, R * 0.09, R * 0.09 - 1.4, 60));
    await words(p.eng, ctx, notes, line2, font, [cx - R * 0.55, cy + R * 0.46, cx + R * 0.55, cy + R * 0.59]);
    parts.push(p);
    notes.push('The heart goes round the wedding day you chose. The month and day names are in English.');
    steps = ['Engrave, then cut the plaque.', 'Hang it with a ribbon through the top hole, or stand it on a small easel.'];
    sizeText = `${f1(D)} mm wedding day plaque`;
  }
  for (const p of parts) if (p.w > 400 || p.h > 400) warnings.push(`${p.label} is ${p.w} × ${p.h} mm, bigger than the bed: make it smaller.`);
  if (+opts.size && +opts.size !== size) notes.push(`The size is kept between ${smin} and ${smax} mm for this design.`);
  return { parts, notes, warnings, steps, sizeText, view, title: LN_KINDS[kind] };
}
void circPts; void rect;
