// Home, kitchen and garden: nine makes from ideas that are popular on laser blogs and public pins this winter
// (no pin or file copied), every drawing our own, made here in code from simple shapes.
//  board:    an engraved cutting or serving board (paddle, round or plain) with a family name, a border and a branch
//  house:    a house number plaque: raised numbers glued on a backing with the family name, or the numbers engraved
//  plants:   garden markers: one stake per plant, the name engraved on the top
//  seating:  a wedding seating chart: a title and one box for each table with the guests' names
//  welcome:  a round welcome sign with four swap shapes for the seasons and feasts, held with small magnets
//  eggs:     an Easter egg holder: a tray with egg holes on two legs, and a bunny at the back
//  chess:    a chess board with engraved squares, and 32 flat chess pieces
//  bottle:   a balancing bottle holder: a board with a hole for the neck that stands at an angle
//  door:     a door hanger with a name and a message
// homeParts() returns raw project parts for finishProject() in core/projects.js.
import { X6_HELP } from './xmas6.js';
import { MOTIFS } from './motifs.js';
import { bboxOf } from './text.js';
const { poly, circ, rect, rrect, fit, band, ell, starPts, words, holeBand, f1, clamp } = X6_HELP;
const TAU = Math.PI * 2;

export const HK_KINDS = {
  board: 'Engraved cutting or serving board', house: 'House number plaque', plants: 'Garden plant markers', seating: 'Wedding seating chart',
  welcome: 'Welcome sign with swap shapes', eggs: 'Easter egg holder with a bunny', chess: 'Chess board and pieces', bottle: 'Balancing bottle holder', door: 'Door hanger with a name',
};
export const HK_SHAPES = {
  board: { paddle: 'Paddle with a handle', round: 'Round with a handle', plain: 'Plain, with a hanging hole' },
  house: { raised: 'Numbers raised (glued on)', engraved: 'Numbers engraved' },
  plants: { tag: 'Tag', leaf: 'Leaf', round: 'Round' },
  welcome: { feasts: 'Feasts: tree, egg, star, heart', seasons: 'Seasons: snowflake, flower, tulip, bell' },
  eggs: { four: '4 eggs in a row', six: '6 eggs in two rows' },
  chess: { both: 'Board and pieces', board: 'Board only', pieces: 'Pieces only' },
};
export const HK_WORDS = {
  board: { line1: 'Saleem', line2: 'Est. 2026', list: '', size: 280 },
  house: { line1: '12', line2: 'Saleem', list: '', size: 260 },
  plants: { line1: '', line2: '', list: 'Mint, Basil, Thyme, Parsley', size: 60 },
  seating: { line1: 'Find your seat', line2: 'Saleem & My love', list: 'Table 1: Guest 1, Guest 2, Guest 3, Guest 4\nTable 2: Guest 1, Guest 2, Guest 3, Guest 4\nTable 3: Guest 1, Guest 2, Guest 3, Guest 4\nTable 4: Guest 1, Guest 2, Guest 3, Guest 4\nTable 5: Guest 1, Guest 2, Guest 3, Guest 4\nTable 6: Guest 1, Guest 2, Guest 3, Guest 4', size: 380 },
  welcome: { line1: 'Welcome', line2: 'Saleem', list: '', size: 280 },
  eggs: { line1: 'Saleem', line2: '', list: '', size: 220 },
  chess: { line1: 'Saleem', line2: '', list: '', size: 320 },
  bottle: { line1: 'Saleem', line2: '', list: '', size: 230 },
  door: { line1: 'Saleem', line2: 'Please knock', list: '', size: 110 },
};
export const HK_SIZE = { board: ['width', 160, 300], house: ['width', 160, 380], plants: ['tag width', 40, 100], seating: ['width', 240, 390], welcome: ['width', 180, 380], eggs: ['width', 180, 300], chess: ['board side', 200, 380], bottle: ['length', 180, 300], door: ['width', 80, 160] };

const leaf = (x, y, L, a, k = 0.22) => ell(x + Math.cos(a) * L / 2, y + Math.sin(a) * L / 2, L / 2, L * k, a, 40);
// a small branch: a gentle curve with leaves both sides, drawn for engraving
function branch(x0, x1, y, h) {
  const out = [], n = 24, pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [x0 + (x1 - x0) * u, y + Math.sin(u * Math.PI) * h * 0.25]; });
  for (let i = 1; i < pts.length; i++) out.push(...band(pts[i - 1], pts[i], Math.max(0.9, h * 0.06)));
  for (let i = 2; i < n; i += 3) { const [x, yy] = pts[i], s = i % 2 ? -1 : 1; out.push(leaf(x, yy, h * 0.9, s * 1.1 + (i < n / 2 ? -0.3 : 0.3) - Math.PI / 2 + Math.PI / 2 * (s < 0 ? 2 : 0))); }
  return out;
}
const parseList = s => String(s || '').split(/[\n,،]+/).map(x => x.trim()).filter(Boolean);
// one chess piece as shapes in a w-wide, h-tall box (engraving joins the overlaps)
function chessman(type, x, y, w, h) {
  const X = u => x + u * w, Y = v => y + v * h, o = [];
  o.push(rrect(X(0.18), Y(0.86), X(0.82), Y(0.97), w * 0.03), poly([[X(0.3), Y(0.6)], [X(0.7), Y(0.6)], [X(0.78), Y(0.87)], [X(0.22), Y(0.87)]]));
  if (type === 'pawn') o.push(circ(X(0.5), Y(0.42), w * 0.15, 40), rect(X(0.38), Y(0.55), X(0.62), Y(0.62)));
  else if (type === 'rook') { o.push(rect(X(0.32), Y(0.3), X(0.68), Y(0.62)), rect(X(0.26), Y(0.24), X(0.74), Y(0.33))); for (const u of [0.26, 0.44, 0.62]) o.push(rect(X(u), Y(0.14), X(u + 0.12), Y(0.26))); }
  else if (type === 'bishop') { o.push(ell(X(0.5), Y(0.4), w * 0.17, h * 0.2, 0, 40), circ(X(0.5), Y(0.15), w * 0.06, 24), rect(X(0.36), Y(0.55), X(0.64), Y(0.62))); }
  else if (type === 'queen') { o.push(poly([[X(0.24), Y(0.18)], [X(0.36), Y(0.34)], [X(0.5), Y(0.12)], [X(0.64), Y(0.34)], [X(0.76), Y(0.18)], [X(0.68), Y(0.62)], [X(0.32), Y(0.62)]])); for (const u of [0.24, 0.5, 0.76]) o.push(circ(X(u), Y(u === 0.5 ? 0.1 : 0.16), w * 0.05, 20)); }
  else if (type === 'king') { o.push(poly([[X(0.3), Y(0.28)], [X(0.7), Y(0.28)], [X(0.66), Y(0.62)], [X(0.34), Y(0.62)]]), rect(X(0.46), Y(0.04), X(0.54), Y(0.3)), rect(X(0.38), Y(0.1), X(0.62), Y(0.17))); }
  else if (type === 'knight') o.push(poly([[X(0.3), Y(0.62)], [X(0.34), Y(0.4)], [X(0.26), Y(0.42)], [X(0.2), Y(0.34)], [X(0.4), Y(0.14)], [X(0.46), Y(0.06)], [X(0.52), Y(0.14)], [X(0.68), Y(0.24)], [X(0.74), Y(0.44)], [X(0.7), Y(0.62)]]));
  return o;
}
const TYPES = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];
const SETS = { feasts: ['tree', 'fancyegg', 'star', 'heart'], seasons: ['snowflake', 'flower', 'tulip', 'bell'] };

export async function homeParts(opts = {}, ctx = {}) {
  const kind = HK_KINDS[opts.kind] ? opts.kind : 'board';
  const t = clamp(+opts.t || 3, 1.5, 8), kerf = opts.kerf ?? 0.1, notes = [], warnings = [];
  const [, smin, smax] = HK_SIZE[kind], size = clamp(+opts.size || HK_WORDS[kind].size, smin, smax);
  const line1 = String(opts.line1 ?? '').trim(), line2 = String(opts.line2 ?? '').trim();
  const font = opts.font || 'greatvibes', font2 = opts.font2 || 'cinzel', parts = [];
  const shapes = HK_SHAPES[kind], shape = shapes ? (shapes[opts.shape] ? opts.shape : Object.keys(shapes)[0]) : '';
  let steps = [], sizeText = '', view = null;

  if (kind === 'board') {
    const W = size, H = Math.round(W * (shape === 'round' ? 1 : 0.62)), eng = [], cut = [], U = [];
    let bx0 = 0, by0 = 0, bx1 = W, by1 = H, cx = W / 2, cy = H / 2;
    if (shape === 'round') {
      const R = W / 2; U.push(circ(R, R, R, 160), rrect(W - R * 0.2, R - R * 0.17, W + R * 0.5, R + R * 0.17, R * 0.17));
      cut.push(circ(W + R * 0.33, R, 5, 28)); eng.push(holeBand(circ(R, R, R - 6, 160), circ(R, R, R - 7.4, 160)));
      bx0 = R * 0.35; bx1 = W - R * 0.35; by0 = R * 0.45; by1 = W - R * 0.45;
    } else if (shape === 'paddle') {
      const hw = H * 0.3; U.push(rrect(0, 0, W, H, H * 0.12), rrect(W - 10, H / 2 - hw / 2, W + W * 0.3, H / 2 + hw / 2, hw / 2));
      cut.push(circ(W + W * 0.3 - hw / 2, H / 2, Math.min(6, hw * 0.25), 28)); eng.push(holeBand(rrect(6, 6, W - 6, H - 6, H * 0.09), rrect(7.4, 7.4, W - 7.4, H - 7.4, H * 0.085)));
      bx0 = W * 0.12; bx1 = W * 0.88; by0 = H * 0.16; by1 = H * 0.84;
    } else {
      U.push(rrect(0, 0, W, H, H * 0.1)); cut.push(circ(W / 2, 10, 4.5, 28));
      eng.push(holeBand(rrect(6, 18, W - 6, H - 6, H * 0.06), rrect(7.4, 19.4, W - 7.4, H - 7.4, H * 0.055)));
      bx0 = W * 0.12; bx1 = W * 0.88; by0 = H * 0.24; by1 = H * 0.86;
    }
    void cx; void cy;
    const bh = by1 - by0, bw = bx1 - bx0;
    await words(eng, ctx, notes, line1, font, [bx0, by0, bx1, by0 + bh * (line2 ? 0.55 : 0.7)]);
    eng.push(...branch(bx0 + bw * 0.25, bx1 - bw * 0.25, by0 + bh * (line2 ? 0.6 : 0.76), bh * 0.14));
    await words(eng, ctx, notes, line2, font2, [bx0 + bw * 0.2, by0 + bh * 0.8, bx1 - bw * 0.2, by1]);
    const p = { name: 'board', label: 'Board', w: f1(shape === 'plain' ? W : W * 1.3), h: f1(H), cutUnion: U, cut, eng, score: [], res: 14 };
    parts.push(p);
    notes.push('Use a hard wood such as beech, oak or bamboo, 8 mm or more, for a board you cut food on. Engrave the back if you cut on it every day.');
    notes.push('Oil the board with food-safe mineral oil after engraving.');
    steps = ['Engrave the name and the branch, then cut the board out (several passes for thick wood).', 'Sand the edges and oil the board.'];
    sizeText = `${f1(shape === 'plain' ? W : W * 1.3)} × ${f1(H)} mm board`;
  } else if (kind === 'house') {
    const W = size, H = Math.round(W * 0.5), num = line1 || '12';
    const back = { name: 'plaque', label: 'Plaque', w: f1(W), h: f1(H), cutUnion: [rrect(0, 0, W, H, H * 0.12)], cut: [circ(H * 0.12, H / 2, 2.4, 24), circ(W - H * 0.12, H / 2, 2.4, 24)], eng: [holeBand(rrect(5, 5, W - 5, H - 5, H * 0.1), rrect(6.4, 6.4, W - 6.4, H - 6.4, H * 0.095))], score: [], res: 14 };
    const nb = [W * 0.2, H * 0.1, W * 0.8, H * (line2 ? 0.68 : 0.88)];
    if (shape === 'engraved') await words(back.eng, ctx, notes, num, 'anton', nb);
    else {
      const ds = []; await words(ds, ctx, notes, num, 'anton', [0, 0, nb[2] - nb[0], nb[3] - nb[1]]);
      if (ds.length) {
        const b = bboxOf(ds), barH = Math.max(4, b.h * 0.08), ox = nb[0] + (nb[2] - nb[0] - b.w) / 2 - b.x0, oy = nb[1] + (nb[3] - nb[1] - b.h) / 2 - b.y0;
        const U = [...ds, rect(b.x0, b.y0 + b.h - barH * 0.6, b.x0 + b.w, b.y0 + b.h + barH * 0.4)];
        const fx0 = b.x0 + ox - 1.5, fy0 = b.y0 + oy - 1.5, fx1 = b.x0 + b.w + ox + 1.5, fy1 = b.y0 + b.h + barH * 0.4 + oy + 1.5;
        parts.push({ name: 'numbers', label: 'Numbers', w: f1(b.w), h: f1(b.h + barH * 0.4), cutUnion: U, cut: [], eng: [], score: [], res: 14, place: [f1(fx0 + 1.5), f1(fy0 + 1.5)] });
        view = { t };
        back.eng.push(holeBand(rect(fx0, fy0, fx1, fy1), rect(fx0 + 0.9, fy0 + 0.9, fx1 - 0.9, fy1 - 0.9)));
        notes.push('The numbers are joined by a thin bar along their feet, so they come out as one piece. Glue them on the plaque inside the engraved frame.');
      }
    }
    await words(back.eng, ctx, notes, line2, font2, [W * 0.18, H * 0.72, W * 0.82, H * 0.9]);
    parts.unshift(back);
    notes.push('For outside, use acrylic or outdoor plywood and seal the wood. The two holes are for screws (4 mm).');
    steps = shape === 'engraved' ? ['Engrave, then cut the plaque.', 'Seal it and screw it to the wall.'] : ['Engrave and cut the plaque, then cut the numbers (a contrasting wood or acrylic looks best).', 'Glue the numbers inside the frame, seal, and screw it to the wall.'];
    sizeText = `${f1(W)} × ${f1(H)} mm plaque`;
  } else if (kind === 'plants') {
    const W = size, list = parseList(opts.list).slice(0, 12), names = list.length ? list : ['Mint'], TH = shape === 'round' ? W : W * 0.5, L = W * 1.5;
    for (const [i, nm] of names.entries()) {
      let top;
      if (shape === 'round') top = circ(W / 2, W / 2, W / 2, 80);
      else if (shape === 'leaf') top = ell(W / 2, TH / 2 + 1, W / 2, TH / 2 + 1, 0, 80);
      else top = rrect(0, 0, W, TH, TH * 0.25);
      const sw = W * 0.22, spike = poly([[W / 2 - sw / 2, TH - 2], [W / 2 + sw / 2, TH - 2], [W / 2 + sw / 2, TH + L * 0.7], [W / 2, TH + L], [W / 2 - sw / 2, TH + L * 0.7]]);
      const p = { name: `marker${i + 1}`, label: nm, w: f1(W), h: f1(TH + L), cutUnion: [top, spike], cut: [], eng: [], score: [], res: 14 };
      const box = shape === 'round' ? [W * 0.15, W * 0.36, W * 0.85, W * 0.66] : [W * 0.22, TH * 0.2, W * 0.92, TH * 0.8];
      await words(p.eng, ctx, notes, nm, font, box);
      if (shape !== 'round') p.eng.push(leaf(W * 0.06, TH * 0.62, W * 0.16, -0.9, 0.3));
      if (shape === 'leaf') p.eng.push(...band([W * 0.5, TH + 1], [W * 0.5, TH * 0.86], 0.9));
      parts.push(p);
    }
    view = { t, layout: parts.map((p, i) => ({ name: p.name, x: i * W * 1.12, y: 0 })) };
    notes.push('Seal the markers with outdoor varnish so they last in wet soil. Bamboo plywood or acrylic lasts longest.');
    steps = ['Engrave, then cut all the markers.', 'Varnish them and push the spikes into the pots.'];
    sizeText = `${names.length} markers, ${f1(W)} × ${f1(TH + L)} mm each`;
  } else if (kind === 'seating') {
    const W = size, rows = parseList(String(opts.list || '').replace(/,/g, '\u0001')).map(r => r.split('\u0001'));
    const tables = String(opts.list || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 12).map(s => { const m = s.match(/^([^:]+):(.*)$/); return m ? { head: m[1].trim(), guests: m[2].split(/[,،]/).map(x => x.trim()).filter(Boolean).slice(0, 8) } : { head: s, guests: [] }; });
    void rows;
    const cols = tables.length <= 4 ? 2 : 3, nr = Math.max(1, Math.ceil(tables.length / cols)), mg = W * 0.05, top = W * 0.2;
    const cw = (W - mg * 2) / cols, maxG = Math.max(1, ...tables.map(tb => tb.guests.length)), ch = Math.max(cw * 0.75, (maxG + 1.6) * cw * 0.12), H = Math.min(390, Math.ceil(top + nr * ch + mg));
    const p = { name: 'board', label: 'Seating chart', w: f1(W), h: f1(H), cutUnion: [rrect(0, 0, W, H, 10)], cut: [circ(14, 14, 2.4, 24), circ(W - 14, 14, 2.4, 24)], eng: [holeBand(rrect(6, 6, W - 6, H - 6, 8), rrect(7.4, 7.4, W - 7.4, H - 7.4, 7.5))], score: [], res: 12 };
    await words(p.eng, ctx, notes, line1, font, [W * 0.18, mg * 0.8, W * 0.82, top * 0.68]);
    await words(p.eng, ctx, notes, line2, font2, [W * 0.3, top * 0.7, W * 0.7, top * 0.9]);
    const rh = Math.min(cw * 0.12, (Math.min(ch, (H - top - mg) / nr) - cw * 0.2) / (maxG + 1.4));
    for (const [i, tb] of tables.entries()) {
      const c = i % cols, r = Math.floor(i / cols), x = mg + c * cw, y = top + r * ((H - top - mg) / nr), bh = (H - top - mg) / nr;
      p.eng.push(holeBand(rrect(x + 3, y + 3, x + cw - 3, y + bh - 3, 6), rrect(x + 4, y + 4, x + cw - 4, y + bh - 4, 5.5)));
      await words(p.eng, ctx, notes, tb.head, font2, [x + cw * 0.15, y + 8, x + cw * 0.85, y + 8 + rh * 1.2]);
      for (const [g, nm] of tb.guests.entries()) await words(p.eng, ctx, notes, nm, 'poppins', [x + cw * 0.12, y + 10 + rh * (1.5 + g), x + cw * 0.88, y + 10 + rh * (2.3 + g)], rh * 0.62);
    }
    parts.push(p);
    if (tables.length > 12) warnings.push('Only the first 12 tables fit on one board.');
    notes.push('Write one table on each line: the table name, a colon, then the guests with commas between them.');
    steps = ['Engrave the chart (it takes a while), then cut the board.', 'Stand it on an easel at the door of the hall.'];
    sizeText = `${f1(W)} × ${f1(H)} mm seating chart, ${tables.length} tables`;
  } else if (kind === 'welcome') {
    const D = size, R = D / 2, S = D * 0.3, mr = 5;
    const sign = { name: 'sign', label: 'Welcome sign', w: f1(D), h: f1(D), cutUnion: [circ(R, R, R, 180)], cut: [circ(R - R * 0.35, R * 0.12 + 4, 2.4, 24), circ(R + R * 0.35, R * 0.12 + 4, 2.4, 24)], eng: [holeBand(circ(R, R, R - 5, 180), circ(R, R, R - 6.4, 180))], score: [], res: 14 };
    await words(sign.eng, ctx, notes, line1, font, [R * 0.25, R * 0.3, D - R * 0.25, R * 0.88]);
    await words(sign.eng, ctx, notes, line2, font2, [R * 0.4, R * 0.92, D - R * 0.4, R * 1.12]);
    // where the swap shape goes: a dotted ring with the magnet spot in the middle
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; sign.eng.push(circ(R + Math.cos(a) * S * 0.62, R * 1.5 + Math.sin(a) * S * 0.62, 0.9, 12)); }
    sign.eng.push(holeBand(circ(R, R * 1.5, mr + 0.7, 32), circ(R, R * 1.5, mr, 32)));
    parts.push(sign);
    for (const k of SETS[shape]) {
      const m = MOTIFS[k]; if (!m) continue;
      const d = fit(m.d, 0, 0, S, S), p = { name: `shape-${k}`, label: m.label || k, w: f1(S), h: f1(S), cutUnion: [...d, circ(S / 2, S / 2, S * 0.2, 40)], cut: [], eng: [], score: [], res: 16 };
      parts.push(p);
    }
    const sh = parts.slice(1);
    view = { t, layout: [{ name: 'sign', x: 0, y: 0 }, ...sh.map((p, i) => i === 0 ? { name: p.name, x: R - S / 2, y: R * 1.5 - S / 2 } : { name: p.name, x: D + 10, y: (i - 1) * (S + 8) })] };
    notes.push('Glue a 10 mm round magnet in the marked spot on the sign, and one on the back of each shape: change the shape for every season or feast.');
    notes.push('Hang the sign with a ribbon through the two top holes.');
    steps = ['Engrave and cut the sign, then cut the four shapes (paint them if you like).', 'Glue the magnets, then put this season\'s shape on the sign.'];
    sizeText = `${f1(D)} mm sign and four ${f1(S)} mm shapes`;
  } else if (kind === 'eggs') {
    const W = size, six = shape === 'six', n = six ? 3 : 4, D = six ? W * 0.55 : W * 0.32, hole = 30, legH = 28, tw = 12;
    const sw = t + 0.2 - kerf, tray = { name: 'tray', label: 'Tray', w: f1(W), h: f1(D), cutUnion: [rrect(0, 0, W, D, 8)], cut: [], eng: [], score: [], res: 14 };
    const gx = (W - 24) / n;
    for (let r = 0; r < (six ? 2 : 1); r++) for (let i = 0; i < n; i++) tray.cut.push(circ(12 + gx * (i + 0.5), six ? D * (0.3 + r * 0.42) : D * 0.55, hole / 2, 64));
    // slots: one along each short end for the legs, one at the back for the bunny
    for (const x of [6, W - 6]) for (const y of [D * 0.25, D * 0.75]) tray.cut.push(rect(x - sw / 2, y - (tw + 0.5 - kerf) / 2, x + sw / 2, y + (tw + 0.5 - kerf) / 2));
    const bw = Math.min(W * 0.35, 80), bunnyTab = bw * 0.3;
    tray.cut.push(rect(W / 2 - (bunnyTab + 0.5 - kerf) / 2, (six ? D * 0.07 : D * 0.14) - sw / 2, W / 2 + (bunnyTab + 0.5 - kerf) / 2, (six ? D * 0.07 : D * 0.14) + sw / 2));
    await words(tray.eng, ctx, notes, line2, font2, [W * 0.3, D * 0.86, W * 0.7, D * 0.97]);
    parts.push(tray);
    for (const s of [1, 2]) {
      const p = { name: `leg${s}`, label: `Leg ${s}`, w: f1(D), h: f1(legH + t), cutUnion: [rrect(0, t, D, t + legH, 4), rect(D * 0.25 - tw / 2, 0, D * 0.25 + tw / 2, t + 1), rect(D * 0.75 - tw / 2, 0, D * 0.75 + tw / 2, t + 1)], cut: [], eng: [], score: [], res: 14 };
      parts.push(p);
    }
    // the bunny: a head with two ears, a round body and a tab under it
    const B = bw, hx = B / 2, U = [ell(hx, B * 0.95, B * 0.42, B * 0.36), circ(hx, B * 0.52, B * 0.24, 60), ell(hx - B * 0.12, B * 0.2, B * 0.08, B * 0.22, -0.18), ell(hx + B * 0.12, B * 0.2, B * 0.08, B * 0.22, 0.18), rect(hx - bunnyTab / 2, B * 1.25, hx + bunnyTab / 2, B * 1.31 + t)];
    const be = [circ(hx - B * 0.08, B * 0.48, B * 0.025, 16), circ(hx + B * 0.08, B * 0.48, B * 0.025, 16), ell(hx, B * 0.57, B * 0.035, B * 0.025), ell(hx - B * 0.12, B * 0.2, B * 0.035, B * 0.15, -0.18), ell(hx + B * 0.12, B * 0.2, B * 0.035, B * 0.15, 0.18)];
    const bunny = { name: 'bunny', label: 'Bunny', w: f1(B), h: f1(B * 1.31 + t), cutUnion: U, cut: [], eng: be, score: [], res: 16 };
    await words(bunny.eng, ctx, notes, line1, font, [hx - B * 0.32, B * 0.82, hx + B * 0.32, B * 1.1]);
    parts.push(bunny);
    view = { t, layout: [{ name: 'bunny', x: W / 2 - B / 2, y: 0 }, { name: 'tray', x: 0, y: B * 1.2 }] };
    notes.push(`The holes are ${hole} mm: a hen's egg sits in them. The legs lift the tray ${legH} mm so the eggs do not touch the table.`);
    steps = ['Engrave, then cut the tray, the two legs and the bunny.', 'Push the leg tabs into the slots under the tray, and the bunny into the slot at the back. A drop of glue holds them.'];
    sizeText = `${f1(W)} × ${f1(D)} mm tray for ${six ? 6 : 4} eggs`;
  } else if (kind === 'chess') {
    const S = size, m = S * 0.07, sq = (S - 2 * m) / 8, P = Math.min(32, sq * 0.82);
    if (shape !== 'pieces') {
      const p = { name: 'board', label: 'Chess board', w: f1(S), h: f1(S), cutUnion: [rrect(0, 0, S, S, 8)], cut: [], eng: [holeBand(rect(m - 2.5, m - 2.5, S - m + 2.5, S - m + 2.5), rect(m - 1, m - 1, S - m + 1, S - m + 1))], score: [], res: 12 };
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) p.eng.push(rect(m + c * sq, m + r * sq, m + (c + 1) * sq, m + (r + 1) * sq));
      const files = 'abcdefgh';
      for (let c = 0; c < 8; c++) await words(p.eng, ctx, notes, files[c], 'poppins', [m + c * sq + sq * 0.35, S - m + 3, m + c * sq + sq * 0.65, S - 3], m * 0.45);
      for (let r = 0; r < 8; r++) await words(p.eng, ctx, notes, String(8 - r), 'poppins', [3, m + r * sq + sq * 0.35, m - 3, m + r * sq + sq * 0.65], m * 0.45);
      await words(p.eng, ctx, notes, line1, font, [S * 0.3, 2, S * 0.7, m - 2.5], m * 0.7);
      parts.push(p);
    }
    if (shape !== 'board') {
      const set = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook', ...Array(8).fill('pawn')];
      for (const side of ['light', 'dark']) for (const [i, ty] of set.entries()) {
        const p = { name: `${side}-${ty}-${i + 1}`, label: `${side === 'light' ? 'Light' : 'Dark'} ${ty}`, w: f1(P), h: f1(P), cut: [circ(P / 2, P / 2, P / 2, 64)], eng: chessman(ty, P * 0.2, P * 0.14, P * 0.6, P * 0.72), score: [] };
        if (side === 'dark') p.eng.push(holeBand(circ(P / 2, P / 2, P / 2 - 1.2, 64), circ(P / 2, P / 2, P / 2 - 3, 64)));
        parts.push(p);
      }
      notes.push('The dark pieces have an engraved ring round the edge. Paint or stain them dark for a clear set.');
    }
    void TYPES;
    if (shape === 'both') {
      const lay = [{ name: 'board', x: 0, y: 0 }], set = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook', ...Array(8).fill('pawn')];
      for (const [si, side] of ['dark', 'light'].entries()) for (const [i, ty] of set.entries()) { const c = i % 8, r = si ? 7 - Math.floor(i / 8) : Math.floor(i / 8); lay.push({ name: `${side}-${ty}-${i + 1}`, x: m + c * sq + (sq - P) / 2, y: m + r * sq + (sq - P) / 2 }); }
      view = { t, layout: lay };
    }
    steps = ['Engrave the board (the dark squares take the longest), then cut it.', 'Engrave and cut the 32 pieces, then stain the dark set.'];
    sizeText = shape === 'pieces' ? `32 pieces, ${f1(P)} mm each` : `${f1(S)} mm board${shape === 'both' ? ` and 32 pieces of ${f1(P)} mm` : ''}`;
  } else if (kind === 'bottle') {
    const L = size, w = Math.round(L * 0.28), hole = clamp(+opts.hole || 30, 24, 40), r = w / 2;
    const out = poly([...Array.from({ length: 25 }, (_, i) => { const a = Math.PI / 2 + i / 24 * Math.PI; return [r + r * Math.cos(a), r + r * Math.sin(a)]; }), [L, 0], [L - w, w]]);
    const p = { name: 'holder', label: 'Bottle holder', w: f1(L), h: f1(w), cutUnion: [out], cut: [circ(r + 2, r, hole / 2, 64)], eng: [], score: [], res: 14 };
    await words(p.eng, ctx, notes, line1, font, [r * 2 + 10, w * 0.18, L - w - 6, w * 0.82]);
    parts.push(p);
    notes.push(`The hole is ${hole} mm for the neck of the bottle. Push the neck through, then let it lean: the angled end stands on the table and the bottle seems to float.`);
    notes.push('Use 6 mm wood or more, and try it first over a soft cloth until you find the balance.');
    steps = ['Engrave, then cut the holder.', 'Push the bottle neck through the hole and stand it on the angled end.'];
    sizeText = `${f1(L)} × ${f1(w)} mm holder`;
  } else if (kind === 'door') {
    const W = size, H = W * 2.4, kr = Math.min(22, W * 0.2), ky = W * 0.32;
    // the outline runs up a slit from the knob hole to the top of the arch, so it slips over the handle
    const R = W / 2, hw = 2.5, aL = TAU - Math.acos(-hw / R), aR = TAU - Math.acos(hw / R), bL = -Math.PI / 2 - Math.asin(hw / kr), bR = -Math.PI / 2 + Math.asin(hw / kr), pts = [];
    const arc = (a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([R + R * Math.cos(a), R + R * Math.sin(a)]); } };
    arc(Math.PI, aL, 30);
    for (let i = 0; i <= 60; i++) { const b = bL - (TAU - (bR - bL)) * i / 60; pts.push([R + kr * Math.cos(b), ky + kr * Math.sin(b)]); }
    arc(aR, TAU, 30);
    pts.push([W, H - 10], [W - 10, H], [10, H], [0, H - 10]);
    const p = { name: 'hanger', label: 'Door hanger', w: f1(W), h: f1(H), cutUnion: [poly(pts)], cut: [], eng: [], score: [], res: 14 };
    p.eng.push(holeBand(poly([[6, W * 0.75], [W - 6, W * 0.75], [W - 6, H - 12], [W - 12, H - 6], [12, H - 6], [6, H - 12]]), poly([[7.4, W * 0.75 + 1.4], [W - 7.4, W * 0.75 + 1.4], [W - 7.4, H - 12.6], [W - 12.6, H - 7.4], [12.6, H - 7.4], [7.4, H - 12.6]])));
    await words(p.eng, ctx, notes, line1, font, [W * 0.12, W * 0.85, W * 0.88, H * 0.58]);
    await words(p.eng, ctx, notes, line2, font2, [W * 0.14, H * 0.64, W * 0.86, H * 0.84]);
    p.eng.push(...MOTIFS.star ? fit(MOTIFS.star.d, W / 2 - W * 0.06, H * 0.87, W * 0.12, W * 0.12) : []);
    parts.push(p);
    notes.push(`The hole is ${f1(kr * 2)} mm, with a slit so it slips over a door handle.`);
    steps = ['Engrave, then cut the hanger.', 'Slip it over the door handle.'];
    sizeText = `${f1(W)} × ${f1(H)} mm door hanger`;
  }
  void starPts;
  for (const p of parts) if (p.w > 400 || p.h > 400) warnings.push(`${p.label} is ${p.w} × ${p.h} mm, bigger than the bed: make it smaller.`);
  if (+opts.size && +opts.size !== size) notes.push(`The size is kept between ${smin} and ${smax} mm for this design.`);
  return { parts, notes, warnings, steps, sizeText, view, title: HK_KINDS[kind] };
}
