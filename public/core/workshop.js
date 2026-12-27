// Workshop ideas: nine makes from idea lists on laser blogs (xTool's 120 projects, Voxelase's engraving ideas),
// no file or picture copied: every drawing is our own, made here in code from simple shapes.
//  guestbook: a heart guest book box: a front with a heart window and a drop slot, spacers, a back and small hearts to sign
//  earrings:  an earring stand: a panel full of small holes on a foot that slots across it
//  tokens:    Easter egg hunt tokens: round or egg-shaped coins with a number
//  picks:     guitar picks with a name or a word on each
//  wine:      a wine bottle and two glasses holder: a board with a hole for the neck and two slots for the stems
//  trophy:    a trophy plaque (shield, star or round) that stands in a slotted base
//  wreath:    a paper-cut heart wreath in one piece
//  bowtie:    a bow tie with initials, with two slots for the strap (leather or thin wood)
//  pantry:    pantry jar labels, one for each word
// workshopParts() returns raw project parts for finishProject() in core/projects.js.
import { pegDisplayParts, labelRailParts } from './craft-display.js';
import { handLoomParts } from './hand-loom.js';
import { drawerDividerParts } from './drawer-divider.js';
import { tierDisplayParts } from './tier-display.js';
import { cableOrganizerParts } from './cable-organizer.js';
import { X6_HELP } from './xmas6.js';
const { poly, circ, rect, rrect, band, ell, starPts, words, holeBand, f1, clamp } = X6_HELP;
const TAU = Math.PI * 2;

export const WK_KINDS = {
  guestbook: 'Heart guest book box', earrings: 'Earring stand', tokens: 'Egg hunt tokens', picks: 'Guitar picks with names',
  wine: 'Wine bottle and glasses holder', trophy: 'Trophy plaque on a stand', wreath: 'Paper-cut heart wreath', bowtie: 'Bow tie with initials', pantry: 'Pantry jar labels',
  pegdisplay: 'Modular pegboard display', labelrail: 'Reusable slide-in label holder', cablekit: 'Cable comb and soft-tie tag kit', tierdisplay: 'Modular tiered market display', drawerdivider: 'Measured drawer divider grid', handloom: 'Hand weaving frame kit',
};
export const WK_SHAPES = {
  tokens: { round: 'Round coin', egg: 'Egg shape' },
  trophy: { shield: 'Shield', star: 'Star', round: 'Round' },
  pegdisplay: { pegdesk: 'Desktop pegboard on slotted base', pegwall: 'Wall pegboard with mounting holes' },
  labelrail: { raildesk: 'Countertop holder on slotted base', railwall: 'Wall holder with mounting holes' },
  handloom: { loomsquare: 'Square coaster weaving frame', loomportrait: 'Tall bookmark weaving frame', loomchunky: 'Wide frame for chunky yarn' },
  drawerdivider: { dividerequal: 'Equal grid compartments', dividerwidefront: 'Wider front row', dividerwideleft: 'Wider left column' },
  tierdisplay: { risercards: 'Card and stationery shelves', risergoods: 'Deep shelves for small goods', risermini: 'Compact miniature display' },
  cablekit: { cabledesk: 'Desktop comb and tags', cablewall: 'Wall comb and tags', cabletags: 'Soft-tie tags only' },
  pantry: { plain: 'Plain label to glue on', tag: 'Tag with a hole for twine', oval: 'Oval label' },
};
export const WK_WORDS = {
  guestbook: { line1: 'Saleem', line2: 'Our guest book', list: '', count: 30, size: 260 },
  earrings: { line1: 'Saleem', line2: '', list: '', count: 0, size: 160 },
  tokens: { line1: 'Happy Easter', line2: '', list: '', count: 12, size: 40 },
  picks: { line1: '', line2: '', list: 'Saleem, Rock on, 2026, Play it', count: 0, size: 30 },
  wine: { line1: 'Saleem', line2: 'Cheers', list: '', count: 0, size: 320 },
  trophy: { line1: 'Champion', line2: 'Saleem', list: '2026', count: 0, size: 180 },
  wreath: { line1: 'Saleem', line2: '', list: '', count: 16, size: 280 },
  bowtie: { line1: 'SA', line2: '', list: '', count: 0, size: 110 },
  pegdisplay: { line1: 'Maker Market', line2: 'Handmade accessories', list: '', count: 9, size: 210 },
  labelrail: { line1: 'Today', line2: '', list: 'Coffee, Tea, Cocoa', count: 1, size: 110 },
  handloom: { line1: 'Little weaver', line2: 'Made by hand', list: '', count: 18, size: 180 },
  drawerdivider: { line1: 'Crafts, Supplies', line2: 'Paper, Ribbon, Tags', list: '', count: 4, size: 260, depth: 220, height: 45, rows: 3 },
  tierdisplay: { line1: 'Maker Market', line2: 'Handmade with care', list: 'New arrivals, Favorites, Gifts', count: 3, size: 215 },
  cablekit: { line1: 'Cable station', line2: '', list: 'USB-C, Audio, Camera, Printer, Tablet', count: 5, size: 6 },
  pantry: { line1: '', line2: '', list: 'Sugar, Rice, Tea, Coffee, Flour, Salt', count: 0, size: 90 },
};
export const WK_SIZE = { guestbook: ['width', 180, 380], earrings: ['width', 100, 250], tokens: ['token width', 25, 70], picks: ['pick width', 24, 40], wine: ['length', 240, 390], trophy: ['height', 100, 260], wreath: ['width', 160, 380], bowtie: ['width', 80, 150], pantry: ['label width', 50, 160], pegdisplay: ['panel width', 140, 300], labelrail: ['insert width', 75, 160], cablekit: ['largest cable diameter', 3, 12], tierdisplay: ['display width', 140, 300], drawerdivider: ['inside drawer width', 100, 360], handloom: ['loom frame width', 120, 280] };
export const WK_COUNT = { guestbook: ['Small hearts to sign', 0, 80], tokens: ['How many tokens', 1, 40], wreath: ['How many hearts', 10, 24], pegdisplay: ['Removable pegs', 0, 24], labelrail: ['Holder sets', 1, 6], cablekit: ['Cable positions (and matching tags)', 3, 8], tierdisplay: ['Shelf levels', 2, 4], drawerdivider: ['Columns', 2, 6], handloom: ['Paired warp slots', 4, 32] };

const parseList = s => String(s || '').split(/[\n,،]+/).map(x => x.trim()).filter(Boolean);
// a heart, w wide, its top at y0: the classic heart curve, sampled
function heartPts(cx, y0, w, n = 120) {
  const raw = Array.from({ length: n }, (_, i) => { const t = i / n * TAU; return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
  const xs = raw.map(p => p[0]), ys = raw.map(p => p[1]), mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), k = w / (mxx - mnx);
  return raw.map(([x, y]) => [cx + x * k, y0 + (y - mny) * k]);
}
const heartH = w => { const p = heartPts(0, 0, w); return Math.max(...p.map(q => q[1])); };
const heart = (cx, y0, w, n) => poly(heartPts(cx, y0, w, n));
// convex hull of a set of points (monotone chain), used for rounded shapes made of circles
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const ringPts = (cx, cy, r, n = 24) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * TAU), cy + r * Math.sin(i / n * TAU)]);
// a zigzag band across an egg, for decoration
function zigzag(x0, x1, y, h, n, w) { const o = []; for (let i = 0; i < n; i++) { const a = [x0 + (x1 - x0) * i / n, y + (i % 2 ? h : -h) / 2], b = [x0 + (x1 - x0) * (i + 1) / n, y + (i % 2 ? -h : h) / 2]; o.push(...band(a, b, w)); } return o; }

export async function workshopParts(opts = {}, ctx = {}) {
  if (opts.kind === 'pegdisplay') return pegDisplayParts(opts, ctx);
  if (opts.kind === 'labelrail') return labelRailParts(opts, ctx);
  if (opts.kind === 'handloom') return handLoomParts(opts, ctx);
  if (opts.kind === 'drawerdivider') return drawerDividerParts(opts, ctx);
  if (opts.kind === 'tierdisplay') return tierDisplayParts(opts, ctx);
  if (opts.kind === 'cablekit') return cableOrganizerParts(opts, ctx);
  const kind = WK_KINDS[opts.kind] ? opts.kind : 'guestbook';
  const t = clamp(+opts.t || 3, 1.5, 8), kerf = opts.kerf ?? 0.1, notes = [], warnings = [];
  const [, smin, smax] = WK_SIZE[kind], size = clamp(+opts.size || WK_WORDS[kind].size, smin, smax);
  const cnt = WK_COUNT[kind], count = cnt ? clamp(Math.round(+opts.count || WK_WORDS[kind].count), cnt[1], cnt[2]) : 0;
  const line1 = String(opts.line1 ?? '').trim(), line2 = String(opts.line2 ?? '').trim(), list = parseList(opts.list);
  const font = opts.font || 'greatvibes', font2 = opts.font2 || 'cinzel', parts = [];
  const shapes = WK_SHAPES[kind], shape = shapes ? (shapes[opts.shape] ? opts.shape : Object.keys(shapes)[0]) : '';
  const sw = t + 0.2 - kerf;
  let steps = [], sizeText = '', view = null;

  if (kind === 'guestbook') {
    const W = size, H = heartH(W), cx = W / 2, ww = W * 0.44, wy = H * 0.27, sp = W * 0.72, spy = H * 0.12;
    const front = { name: 'front', label: 'Front', w: f1(W), h: f1(H), cutUnion: [heart(cx, 0, W, 160)], cut: [heart(cx, wy, ww, 120)], eng: [], score: [], res: 14 };
    front.eng.push(holeBand(heart(cx, 6, W - 12, 160), heart(cx, 7.4, W - 14.8, 160)));
    const ty = wy + heartH(ww) + H * 0.02;
    await words(front.eng, ctx, notes, line1, font, [W * 0.32, ty, W * 0.68, ty + H * 0.08]);
    await words(front.eng, ctx, notes, line2, font2, [W * 0.38, ty + H * 0.085, W * 0.62, ty + H * 0.12]);
    parts.push(front);
    parts.push({ name: 'window', label: 'Window (clear acrylic)', w: f1(ww + 12), h: f1(heartH(ww + 12)), cutUnion: [heart((ww + 12) / 2, 0, ww + 12, 120)], cut: [], eng: [], score: [], res: 14 });
    // the spacers are open at the top dip, so the small hearts drop in between the front and the back
    for (const i of [1, 2, 3]) parts.push({ name: `spacer${i}`, label: `Spacer ${i}`, w: f1(W), h: f1(H), cutUnion: [heart(cx, 0, W, 160)], cut: [heart(cx, spy, sp, 140), rect(cx - W * 0.13, -1, cx + W * 0.13, spy + heartH(sp) * 0.3)], eng: [], score: [], res: 14 });
    const back = { name: 'back', label: 'Back', w: f1(W), h: f1(H), cutUnion: [heart(cx, 0, W, 160)], cut: [circ(cx - W * 0.22, H * 0.2, 2.4, 24), circ(cx + W * 0.22, H * 0.2, 2.4, 24)], eng: [], score: [], res: 14 };
    parts.push(back);
    const hw = 40;
    for (let i = 0; i < count; i++) parts.push({ name: `heart${i + 1}`, label: `Small heart ${i + 1}`, w: hw, h: f1(heartH(hw)), cutUnion: [heart(hw / 2, 0, hw, 60)], cut: [], eng: [], score: [], res: 14 });
    notes.push(`Guests write on the ${count} small hearts and drop them through the opening at the top, between the front and the back. They pile up behind the heart window.`);
    notes.push('Cut the window from 2 or 3 mm clear acrylic and glue it behind the front. The three spacers make the box deep enough for the hearts.');
    steps = ['Engrave and cut the front, then cut the window, the three spacers, the back and the small hearts.', 'Glue the window behind the front, then glue front, spacers and back together in a stack.', 'Put the box on the guest table with a pen.'];
    sizeText = `${f1(W)} × ${f1(H)} mm heart box and ${count} small hearts`;
  } else if (kind === 'earrings') {
    const W = size, H = W * 1.25, F = Math.round(H * 0.3), r = W / 2, pitch = 9;
    const pts = [[0, H], [0, r], ...Array.from({ length: 41 }, (_, i) => { const a = Math.PI + i / 40 * Math.PI; return [r + r * Math.cos(a), r + r * Math.sin(a)]; }), [W, r], [W, H]];
    const panel = { name: 'panel', label: 'Panel', w: f1(W), h: f1(H), cutUnion: [poly(pts)], cut: [rect(W / 2 - sw / 2, H - F / 2, W / 2 + sw / 2, H + 1)], eng: [], score: [], res: 14 };
    // a grid of 2 mm holes for the earring hooks, kept inside the outline and above the slot
    for (let y = r * 0.55; y < H - F * 0.75; y += pitch) for (let x = 10; x < W - 9; x += pitch) {
      const inArch = y > r || Math.hypot(x - r, y - r) < r - 8;
      if (inArch && !(y > H - F * 0.95 && Math.abs(x - W / 2) < 10)) panel.cut.push(circ(x, y, 1.1, 12));
    }
    await words(panel.eng, ctx, notes, line1, font, [W * 0.25, r * 0.16, W * 0.75, r * 0.48]);
    parts.push(panel);
    const FL = Math.round(W * 0.75), foot = { name: 'foot', label: 'Foot', w: FL, h: F, cutUnion: [rrect(0, 0, FL, F, F * 0.3)], cut: [rect(FL / 2 - sw / 2, -1, FL / 2 + sw / 2, F / 2)], eng: [], score: [], res: 14 };
    parts.push(foot);
    view = { t, layout: [{ name: 'panel', x: 0, y: 0 }, { name: 'foot', x: W + 10, y: H - F }] };
    notes.push('The panel and the foot slot together in a cross, so the stand needs no glue. Clear or coloured acrylic looks best.');
    steps = ['Engrave and cut the panel, then cut the foot.', 'Slide the slot of the foot over the slot of the panel.', 'Hang earrings through the small holes.'];
    sizeText = `${f1(W)} × ${f1(H)} mm earring stand`;
  } else if (kind === 'tokens') {
    const D = size, n = count, egg = shape === 'egg', Hh = egg ? D * 1.3 : D, cols = Math.min(n, 6);
    for (let i = 0; i < n; i++) {
      const out = egg ? poly(Array.from({ length: 80 }, (_, k) => { const a = k / 80 * TAU, s = Math.sin(a); return [D / 2 + D / 2 * Math.cos(a), Hh * 0.55 + Hh * 0.45 * s * (s < 0 ? 1.12 : 1) - (s < 0 ? 0 : 0)]; })) : circ(D / 2, D / 2, D / 2, 80);
      const p = { name: `token${i + 1}`, label: `Token ${i + 1}`, w: f1(D), h: f1(Hh), cutUnion: [out], cut: [], eng: [], score: [], res: 14 };
      if (egg) { p.eng.push(...zigzag(D * 0.12, D * 0.88, Hh * 0.33, D * 0.08, 8, 1.1), ...zigzag(D * 0.1, D * 0.9, Hh * 0.8, D * 0.08, 8, 1.1)); await words(p.eng, ctx, notes, String(i + 1), 'anton', [D * 0.22, Hh * 0.42, D * 0.78, Hh * 0.72]); }
      else {
        p.eng.push(holeBand(circ(D / 2, D / 2, D / 2 - 2, 80), circ(D / 2, D / 2, D / 2 - 3, 80)));
        p.eng.push(ell(D / 2, D * 0.24, D * 0.07, D * 0.09));
        await words(p.eng, ctx, notes, String(i + 1), 'anton', [D * 0.28, D * 0.36, D * 0.72, D * 0.7]);
        await words(p.eng, ctx, notes, line1, 'poppins', [D * 0.2, D * 0.74, D * 0.8, D * 0.86]);
      }
      parts.push(p);
    }
    view = { t, layout: parts.map((p, i) => ({ name: p.name, x: (i % cols) * (D + 6), y: Math.floor(i / cols) * (Hh + 6) })) };
    notes.push('Hide the numbered tokens round the house or garden. Each number can win a small prize: write the list on paper.');
    steps = ['Engrave and cut all the tokens.', 'Paint them in bright colours, then hide them.'];
    sizeText = `${n} tokens, ${f1(D)} mm`;
  } else if (kind === 'picks') {
    const S = size, names = list.length ? list.slice(0, 16) : ['Saleem'];
    for (const [i, nm] of names.entries()) {
      const pts = hull([...ringPts(S * 0.22, S * 0.22, S * 0.22, 28), ...ringPts(S * 0.78, S * 0.22, S * 0.22, 28), ...ringPts(S / 2, S * 1.02, S * 0.08, 16)]);
      const p = { name: `pick${i + 1}`, label: nm, w: f1(S), h: f1(S * 1.1), cutUnion: [poly(pts)], cut: [], eng: [], score: [], res: 16 };
      await words(p.eng, ctx, notes, nm, font, [S * 0.16, S * 0.26, S * 0.84, S * 0.56]);
      parts.push(p);
    }
    view = { t, layout: parts.map((p, i) => ({ name: p.name, x: (i % 6) * (S + 5), y: Math.floor(i / 6) * (S * 1.1 + 5) })) };
    notes.push('Cut picks from 1 mm acrylic or wood veneer, or engrave only on bought picks. Never cut PVC or vinyl: the smoke harms you and the laser.');
    steps = ['Set the material thickness to 1 mm, then engrave and cut the picks.', 'Sand the edges smooth.'];
    sizeText = `${names.length} picks, ${f1(S)} mm`;
  } else if (kind === 'wine') {
    const L = size, w = Math.round(L * 0.3), neck = 30, sl = 11, gh = 16;
    const p = { name: 'holder', label: 'Wine holder', w: f1(L), h: f1(w), cutUnion: [rrect(0, 0, L, w, w / 2)], cut: [circ(w / 2, w / 2, neck / 2, 64)], eng: [], score: [], res: 14 };
    // two keyhole slots open to the long edges, for the stems of the glasses
    for (const [y0, dir] of [[0, 1], [w, -1]]) {
      const gx = L - w * 0.55, gy = y0 + dir * w * 0.3;
      p.cut.push(circ(gx, gy, gh / 2, 40), rect(gx - sl / 2, Math.min(y0, gy) - 1, gx + sl / 2, Math.max(y0, gy) + 1));
    }
    await words(p.eng, ctx, notes, line1, font, [w * 1.05, w * 0.18, L - w * 1.05, w * 0.6]);
    await words(p.eng, ctx, notes, line2, font2, [w * 1.15, w * 0.64, L - w * 1.15, w * 0.84]);
    parts.push(p);
    notes.push(`The ${neck} mm hole takes the neck of the bottle, and each glass hangs upside down in a slot by its stem. Use 12 mm wood, or cut it twice in 6 mm and glue the two together.`);
    notes.push('The bottle balances the glasses: try it over a soft cloth first.');
    steps = ['Engrave and cut the holder (twice if you glue two layers).', 'Push the bottle neck through the hole and slide the two glasses into the slots.'];
    sizeText = `${f1(L)} × ${f1(w)} mm holder`;
  } else if (kind === 'trophy') {
    const H = size, W = Math.round(H * 0.75), tabW = Math.round(W * 0.35), cx = W / 2;
    let out, inner, in2;
    if (shape === 'star') { const R = W / 2; out = poly(starPts(cx, R, R, R * 0.5, 5)); inner = poly(starPts(cx, R, R - 6, R * 0.5 - 4, 5)); in2 = poly(starPts(cx, R, R - 7.6, R * 0.5 - 5, 5)); }
    else if (shape === 'round') { out = circ(cx, W / 2, W / 2, 140); inner = circ(cx, W / 2, W / 2 - 6, 140); in2 = circ(cx, W / 2, W / 2 - 7.4, 140); }
    else {
      const sp = (m) => [[m, m], [W - m, m], [W - m, H * 0.5], ...Array.from({ length: 17 }, (_, i) => { const a = i / 16; return [W - m - (W / 2 - m) * a, H * 0.5 + (H * 0.88 - m - H * 0.5) * Math.sin(a * Math.PI / 2)]; }), ...Array.from({ length: 16 }, (_, i) => { const a = 1 - (i + 1) / 16; return [m + (W / 2 - m) * a, H * 0.5 + (H * 0.88 - m - H * 0.5) * Math.sin(a * Math.PI / 2)]; })];
      out = poly(sp(0)); inner = poly(sp(6)); in2 = poly(sp(7.4));
    }
    const ph = shape === 'shield' ? H * 0.88 : shape === 'star' ? W * 0.9 : W, by = shape === 'star' ? W * 0.72 : ph - 2;
    const plate = { name: 'plaque', label: 'Plaque', w: f1(W), h: f1(ph + t), cutUnion: [out, rect(cx - tabW / 2, by - 4, cx + tabW / 2, ph + t)], cut: [], eng: [holeBand(inner, in2)], score: [], res: 14 };
    const big = shape === 'star' ? [W * 0.3, W * 0.34, W * 0.7, W * 0.5] : [W * 0.16, ph * 0.14, W * 0.84, ph * 0.4];
    await words(plate.eng, ctx, notes, line1, font2, big);
    await words(plate.eng, ctx, notes, line2, font, shape === 'star' ? [W * 0.34, W * 0.51, W * 0.66, W * 0.6] : [W * 0.2, ph * 0.44, W * 0.8, ph * 0.62]);
    await words(plate.eng, ctx, notes, list[0] || '', 'poppins', shape === 'star' ? [W * 0.42, W * 0.61, W * 0.58, W * 0.67] : [W * 0.36, ph * 0.64, W * 0.64, ph * 0.72]);
    if (shape === 'shield') plate.eng.push(poly(starPts(cx, ph * 0.08, W * 0.05, W * 0.022, 5)));
    parts.push(plate);
    const BW = Math.round(W * 0.95), BD = Math.round(W * 0.45);
    parts.push({ name: 'base', label: 'Base', w: BW, h: BD, cutUnion: [rrect(0, 0, BW, BD, 6)], cut: [rect(BW / 2 - (tabW + 0.5 - kerf) / 2, BD / 2 - sw / 2, BW / 2 + (tabW + 0.5 - kerf) / 2, BD / 2 + sw / 2)], eng: [], score: [], res: 14 });
    notes.push('The tab under the plaque goes through the slot in the base. A drop of glue holds it upright. Two bases glued together make it steadier.');
    steps = ['Engrave and cut the plaque, then cut the base.', 'Push the tab into the slot and glue it.'];
    sizeText = `${f1(W)} × ${f1(ph)} mm ${shape} plaque on a ${BW} mm base`;
  } else if (kind === 'wreath') {
    const D = size, R = D / 2, n = count, hw = D * 0.2, rr = R - hw * 0.62, U = [], cut = [];
    U.push(holeBand(circ(R, R, rr + 3, 160), circ(R, R, rr - 3, 160)));
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU - Math.PI / 2, x = R + rr * Math.cos(a), y = R + rr * Math.sin(a), rot = a + Math.PI / 2;
      const pts = heartPts(0, -heartH(hw) / 2, hw, 80).map(([px, py]) => [x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]);
      U.push(poly(pts));
      const win = heartPts(0, -heartH(hw * 0.45) / 2 - hw * 0.04, hw * 0.45, 48).map(([px, py]) => [x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]);
      cut.push(poly(win));
    }
    const bw = D * 0.42, bh = D * 0.1, by = R + rr - bh / 2 + hw * 0.1;
    if (line1) U.push(rrect(R - bw / 2, by, R + bw / 2, by + bh, bh * 0.3));
    const p = { name: 'wreath', label: 'Heart wreath', w: f1(D), h: f1(D), cutUnion: U, cut, eng: [], score: [], res: 16 };
    if (line1) await words(p.eng, ctx, notes, line1, font, [R - bw * 0.42, by + bh * 0.14, R + bw * 0.42, by + bh * 0.86]);
    p.cut.push(circ(R, R - rr - hw * 0.05, 2.2, 20));
    parts.push(p);
    notes.push('Cut it from thick card (300 g), kraft paper or 1.5 mm wood. Every heart touches the ring, so the wreath comes out in one piece.');
    steps = ['Set the material to card or thin wood, then cut the wreath.', 'Hang it by the small hole at the top with a ribbon.'];
    sizeText = `${f1(D)} mm wreath of ${n} hearts`;
  } else if (kind === 'bowtie') {
    const W = size, H = W * 0.5, kw = W * 0.16, k0 = W / 2 - kw / 2, k1 = W / 2 + kw / 2;
    const wing = s => { const x0 = s < 0 ? k0 : k1, xe = s < 0 ? 0 : W; return poly([[x0, H * 0.25], [x0 + s * W * 0.12, H * 0.08], [xe - s * W * 0.04, 0], [xe, H * 0.06], [xe - s * W * 0.06, H * 0.5], [xe, H * 0.94], [xe - s * W * 0.04, H], [x0 + s * W * 0.12, H * 0.92], [x0, H * 0.75]]); };
    const U = [wing(-1), wing(1), rrect(k0, H * 0.18, k1, H * 0.82, kw * 0.25)];
    const p = { name: 'bowtie', label: 'Bow tie', w: f1(W), h: f1(H), cutUnion: U, cut: [], eng: [], score: [], res: 16 };
    // strap slots on each side of the knot, and folds drawn on the wings
    for (const x of [k0 - 4, k1 + 4]) p.cut.push(rrect(x - 1.5, H * 0.3, x + 1.5, H * 0.7, 1.2));
    for (const s of [-1, 1]) { const x0 = s < 0 ? k0 - 10 : k1 + 10, xe = s < 0 ? W * 0.1 : W * 0.9; p.eng.push(...band([x0, H * 0.38], [xe, H * 0.2], 0.9), ...band([x0, H * 0.62], [xe, H * 0.8], 0.9)); }
    await words(p.eng, ctx, notes, line1, font2, [k0 + 2, H * 0.32, k1 - 2, H * 0.68]);
    parts.push(p);
    notes.push('Use 2 mm vegetable-tanned leather or 1.5 mm wood veneer. Thread an elastic strap through the two slots behind the knot.');
    steps = ['Engrave the initials and the folds, then cut the bow tie.', 'Thread the strap through the slots.'];
    sizeText = `${f1(W)} × ${f1(H)} mm bow tie`;
  } else if (kind === 'pantry') {
    const W = size, H = Math.round(W * (shape === 'oval' ? 0.55 : 0.4)), names = list.length ? list.slice(0, 24) : ['Sugar'];
    for (const [i, nm] of names.entries()) {
      const out = shape === 'oval' ? ell(W / 2, H / 2, W / 2, H / 2, 0, 90) : rrect(0, 0, W, H, H * 0.22);
      const p = { name: `label${i + 1}`, label: nm, w: f1(W), h: f1(H), cutUnion: [out], cut: shape === 'tag' ? [circ(H * 0.32, H / 2, 2.2, 20)] : [], eng: [], score: [], res: 14 };
      p.eng.push(holeBand(shape === 'oval' ? ell(W / 2, H / 2, W / 2 - 3, H / 2 - 3, 0, 90) : rrect(3, 3, W - 3, H - 3, H * 0.18), shape === 'oval' ? ell(W / 2, H / 2, W / 2 - 4, H / 2 - 4, 0, 90) : rrect(4, 4, W - 4, H - 4, H * 0.16)));
      const x0 = shape === 'tag' ? H * 0.6 : W * 0.12;
      await words(p.eng, ctx, notes, nm, font, [x0, H * 0.2, W - W * 0.1, H * 0.8]);
      parts.push(p);
    }
    view = { t, layout: parts.map((p, i) => ({ name: p.name, x: (i % 3) * (W + 6), y: Math.floor(i / 3) * (H + 6) })) };
    notes.push(shape === 'tag' ? 'Tie each tag round the neck of its jar with twine.' : 'Glue each label on its jar, or use thin wood with a sticky back.');
    steps = ['Engrave and cut all the labels.', 'Fix each label on its jar.'];
    sizeText = `${names.length} labels, ${f1(W)} × ${f1(H)} mm`;
  }
  for (const p of parts) if (p.w > 400 || p.h > 400) warnings.push(`${p.label} is ${p.w} × ${p.h} mm, bigger than the bed: make it smaller.`);
  if (+opts.size && +opts.size !== size) notes.push(`The size is kept between ${smin} and ${smax} mm for this design.`);
  return { parts, notes, warnings, steps, sizeText, view, title: WK_KINDS[kind] };
}
