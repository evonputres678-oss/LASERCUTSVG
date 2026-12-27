// Make a design one piece (loose parts joined to the rest by small wood bridges) or two pieces (cut in half, with joints).
import { pathToRings } from './svgimport.js';
import { cleanPaths } from './projects.js';
import { splitResult, contentBox } from './bedtools.js';
import { moveD } from './geom.js';
import { placedSheet } from './arrange.js';

const area = pts => { let a = 0; for (let i = 0, n = pts.length; i < n; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % n]; a += x1 * y2 - x2 * y1; } return a / 2; };
function inside([x, y], pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const ringD = pts => 'M' + pts.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L') + 'Z';
const sample = (pts, n) => { if (pts.length <= n) return pts; const st = pts.length / n, o = []; for (let i = 0; i < pts.length; i += st) o.push(pts[Math.floor(i)]); return o; };
function bridgeD([ax, ay], [bx, by], w) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy * w / 2, ny = ux * w / 2, e = 1.2;
  const a = [ax - ux * e, ay - uy * e], b = [bx + ux * e, by + uy * e];
  return ringD([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]);
}

// The loose pieces of one sheet: rings at an even depth start a piece, the rings directly inside are its holes.
function allRings(cutD) {
  const rings = pathToRings(cutD || '', 0.05).filter(r => r.closed && r.pts.length > 2).map(r => ({ pts: r.pts, a: Math.abs(area(r.pts)) }));
  for (const r of rings) r.depth = rings.filter(o => o !== r && o.a > r.a && inside(r.pts[0], o.pts)).length;
  return rings;
}
function piecesOf(cutD) {
  const rings = allRings(cutD);
  const outers = rings.filter(r => r.depth % 2 === 0);
  return outers.map(o => ({ ring: o, edge: [o, ...rings.filter(h => h.depth === o.depth + 1 && inside(h.pts[0], o.pts))] }));
}

// One piece: each loose part gets a bridge to the nearest part already joined, then everything is traced as one outline.
export function joinIntoOne(res, { width = 3 } = {}) {
  if (!res?.sheets?.length || res.photo) return res;
  if (res.kind === 'project' && res.pieces?.length > 1) return { ...res, notes: [...(res.notes || []), 'This project is made of separate parts on purpose, so One piece leaves it as it is.'] };
  let joined = 0;
  const sheets = res.sheets.map(s => {
    const pv = s.preview || {}; if (!pv.cut) return s;
    const ps = piecesOf(pv.cut); if (ps.length < 2) return s;
    ps.sort((a, b) => b.ring.a - a.ring.a);
    const pts = ps.map(p => sample(p.edge.flatMap(r => sample(r.pts, 80)), 240));
    const done = [0], todo = new Set(ps.map((_, i) => i).slice(1)), bridges = [];
    while (todo.size) {
      let best = null;
      for (const i of todo) for (const j of done) for (const a of pts[i]) for (const b of pts[j]) {
        const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; if (!best || d < best.d) best = { d, i, a, b };
      }
      if (!best) break;
      bridges.push(bridgeD(best.a, best.b, width)); todo.delete(best.i); done.push(best.i);
    }
    // rings turned so pieces run one way and holes the other: holes stay holes, bridges fill across them
    const oriented = ps.flatMap(p => p.edge).length ? allRings(pv.cut).map(r => ringD((area(r.pts) > 0) === (r.depth % 2 === 0) ? r.pts : r.pts.slice().reverse())).join('') : pv.cut;
    const all = cleanPaths([oriented, ...bridges.map(b => b)], 'cutout', 14);
    if (!all) return s;
    joined += ps.length - 1;
    return { ...s, preview: { ...pv, cut: all, piece: pv.piece ? all : pv.piece } };
  });
  if (!joined) return { ...res, notes: [...(res.notes || []), 'It is already one piece.'] };
  return { ...res, sheets, stats: { ...res.stats, parts: 1 }, notes: [...(res.notes || []), `${joined} loose parts are joined to the rest with small bridges, so it comes out of the laser as one piece. Sand the bridges smooth if you like.`] };
}

// Two pieces: cut across the longer side, joined by jigsaw joints, butterfly keys or a plate glued on the back.
// dir: 'lr' left and right pieces (a cut from top to bottom), 'tb' top and bottom pieces, or '' along the longer side.
export function splitInTwo(res, { joint = 'puzzle', kerf = 0.1, dir = '' } = {}) {
  if (!res?.sheets?.length) return res;
  // a project's sheet can be the size of the bed: cut the design itself in half, not the empty sheet round it
  const tight = res.sheets.map(s => {
    const pv = s.preview; if (!pv?.Wmm) return s;
    const b = contentBox(pv), m = 1;
    if (b.w + 2 * m >= pv.Wmm - 2 && b.h + 2 * m >= pv.Hmm - 2) return s;
    const dx = m - b.x0, dy = m - b.y0, mv = d => d ? moveD([d], dx, dy)[0] : d;
    const p2 = { ...pv, Wmm: b.w + 2 * m, Hmm: b.h + 2 * m, eng: mv(pv.eng), score: mv(pv.score), cut: mv(pv.cut), piece: mv(pv.piece), thin: mv(pv.thin) };
    return { ...s, preview: p2, svg: placedSheet([{ name: s.name, preview: p2 }], { [s.name]: { x: 0, y: 0, r: 0 } }, pv.engRule || 'evenodd').svg };
  });
  res = { ...res, sheets: tight };
  let W = 0, H = 0; for (const s of res.sheets) { W = Math.max(W, s.preview?.Wmm || 0); H = Math.max(H, s.preview?.Hmm || 0); }
  if (!W || !H) return res;
  const wide = dir === 'lr' ? true : dir === 'tb' ? false : W >= H, pad = joint === 'puzzle' ? 16 : 1;
  const maxW = wide ? W / 2 + 2 * pad + 6 : W + 4 * pad + 40, maxH = wide ? H + 4 * pad + 40 : H / 2 + 2 * pad + 6;
  const out = splitResult(res, { maxW, maxH, joint, numbers: true, kerf });
  return { ...out, notes: [...(out.notes || []), wide ? 'Made as two pieces, left and right: cut them, then join the halves.' : 'Made as two pieces, top and bottom: cut them, then join the halves.'] };
}
