// Edit the parts of a finished design before saving: pick a part, then move, turn, resize, flip, copy or delete it.
// A part is one closed outline with everything inside it (a letter with its holes, a cut piece, a shape).
// Engraving and score lines that sit on a cut piece go with that piece when it moves.
// Curves stay curves: each part's own path is moved by a matrix, nothing is traced again.
// Our own code. (c) Doctor Saleem Andraws.
import { parsePath, transformCmds, cmdsToD } from './geom.js';
import { pathToRings } from './svgimport.js';

const LAYERS = ['eng', 'score', 'cut', 'piece'];
const f3 = v => +(+v).toFixed(3);
const fmt1 = v => Math.round(v * 10) / 10;
const ID = [1, 0, 0, 1, 0, 0];

// ---------- matrices: x' = a x + c y + e, y' = b x + d y + f ----------
export const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
export function inv(M) { const [a, b, c, d, e, f] = M, k = a * d - b * c || 1e-12; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; }
const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
const isId = M => M.every((v, i) => Math.abs(v - ID[i]) < 1e-9);

// ---------- splitting a layer into its outlines ----------
const area = pts => { let s = 0; for (let i = 0, n = pts.length; i < n; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % n]; s += x1 * y2 - x2 * y1; } return s / 2; };
function inside(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const boxOf = pts => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };
const boxIn = (a, b) => a.x0 >= b.x0 - 1e-6 && a.y0 >= b.y0 - 1e-6 && a.x1 <= b.x1 + 1e-6 && a.y1 <= b.y1 + 1e-6;
const bArea = b => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);

// every subpath of a path, with its own commands (exact) and points (for picking)
export function subpathsOf(d) {
  if (!d) return [];
  const out = [];
  if (/^[MLHVQCZmlhvqcz0-9.\s,eE+-]*$/.test(d)) {
    let cur = null;
    for (const c of parsePath(d)) { if (c[0] === 'M' || !cur) { cur = [c[0] === 'M' ? c : ['M', 0, 0], ...(c[0] === 'M' ? [] : [c])]; out.push(cur); } else cur.push(c); }
    return out.map(cmds => {
      const ds = cmdsToD(cmds), r = pathToRings(ds, 0.1)[0] || { pts: [[cmds[0][1], cmds[0][2]]], closed: false };
      const closed = cmds[cmds.length - 1][0] === 'Z' && r.pts.length > 2;
      return { d: ds, cmds, pts: r.pts, closed, a: closed ? Math.abs(area(r.pts)) : 0, box: boxOf(r.pts) };
    });
  }
  // arcs and smooth curves: kept as fine straight lines
  return pathToRings(d, 0.02).filter(r => r.pts.length > 1).map(r => {
    const cmds = [['M', ...r.pts[0]], ...r.pts.slice(1).map(p => ['L', ...p]), ...(r.closed ? [['Z']] : [])];
    const closed = r.closed && r.pts.length > 2;
    return { d: cmdsToD(cmds), cmds, pts: r.pts, closed, a: closed ? Math.abs(area(r.pts)) : 0, box: boxOf(r.pts) };
  });
}

// which outline holds each outline: the smallest bigger closed outline round its first point
function parents(subs) {
  const order = subs.map((s, i) => i).filter(i => subs[i].closed).sort((i, j) => subs[i].a - subs[j].a);
  return subs.map((s, i) => {
    const [x, y] = s.pts[0];
    for (const j of order) {
      if (j === i || subs[j].a <= s.a + 1e-9) continue;
      if (!boxIn(s.box, subs[j].box)) continue;
      if (inside(x, y, subs[j].pts)) return j;
    }
    return -1;
  });
}

// ---------- the parts of one sheet ----------
// returns { items, byId, mirror, W, H, rule } or { tooBig: true }
export function partsOf(pv, { maxSubs = 8000 } = {}) {
  const W = pv.Wmm, H = pv.Hmm, mirror = !!pv.piece && pv.piece === pv.cut;
  const subs = {}; let n = 0;
  for (const L of LAYERS) { subs[L] = L === 'piece' && mirror ? [] : subpathsOf(pv[L] || ''); n += subs[L].length; }
  if (n > maxSubs) return { tooBig: true, count: n };
  const items = [];
  for (const L of LAYERS) {
    const S = subs[L]; if (!S.length) continue;
    const par = parents(S), dep = S.map(() => -1);
    const depth = i => { if (dep[i] >= 0) return dep[i]; let k = i, n = 0; while (par[k] >= 0 && n < 1e4) { k = par[k]; n++; } return (dep[i] = n); };
    // a part is an outline with the holes straight inside it; a part inside a hole is a part of its own
    // engraving the same way: a filled ring round the numbers of a clock leaves each number a part of its own
    const root = i => { let k = i; if (!S[k].closed && par[k] >= 0) k = par[k]; if (S[k].closed && depth(k) % 2 === 1) k = par[k]; return k; };
    const tops = S.map((s, i) => i).filter(i => root(i) === i);
    // outlines laid over each other (the copies that make bold letters, a shadow under a 3D letter) are one part
    const grp = new Map(tops.map(i => [i, i])), find = i => { while (grp.get(i) !== i) i = grp.get(i); return i; };
    if (L !== 'cut') {
      const ts = tops.slice().sort((i, j) => S[i].box.x0 - S[j].box.x0);
      for (let p = 0; p < ts.length; p++) {
        const A = S[ts[p]].box, aA = bArea(A);
        for (let q = p + 1; q < ts.length; q++) {
          const B = S[ts[q]].box; if (B.x0 > A.x1) break;
          const ix = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), iy = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
          if (ix <= 0 || iy <= 0) continue;
          const aB = bArea(B), lo = Math.min(aA, aB), hi = Math.max(aA, aB);
          if (ix * iy > 0.6 * Math.max(1e-9, lo) && lo > 0.1 * hi) { const r1 = find(ts[p]), r2 = find(ts[q]); if (r1 !== r2) grp.set(r2, r1); }
        }
      }
    }
    const byRoot = new Map();
    S.forEach((s, i) => { const g = find(root(i)); if (!byRoot.has(g)) byRoot.set(g, []); byRoot.get(g).push(i); });
    let k = 0;
    for (const [g, list] of byRoot) {
      const mine = list.map(i => S[i]), outer = list.filter(i => i === g && S[i].closed || (par[i] < 0 && S[i].closed)).map(i => S[i].pts);
      const b = mine.reduce((B, s) => ({ x0: Math.min(B.x0, s.box.x0), y0: Math.min(B.y0, s.box.y0), x1: Math.max(B.x1, s.box.x1), y1: Math.max(B.y1, s.box.y1) }), { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
      items.push({ id: `${L}${k++}`, kind: L, subs: mine, d: mine.map(s => s.d).join(''), box: b, c: [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], outer, owner: null, sel: true });
    }
  }
  // engraving, score lines and wood that sit on a cut piece belong to it
  const cuts = items.filter(it => it.kind === 'cut' && it.outer.length).sort((a, b) => bArea(a.box) - bArea(b.box));
  for (const it of items) {
    if (it.kind === 'cut') continue;
    const [x, y] = it.subs[0].pts[0];
    const o = cuts.find(c => boxIn(it.box, { x0: c.box.x0 - 0.01, y0: c.box.y0 - 0.01, x1: c.box.x1 + 0.01, y1: c.box.y1 + 0.01 }) && c.outer.some(p => inside(x, y, p)))
      || (it.kind === 'piece' ? cuts.find(c => Math.abs(c.box.x0 - it.box.x0) < 0.5 && Math.abs(c.box.y1 - it.box.y1) < 0.5 && Math.abs(c.box.x1 - it.box.x1) < 0.5) : null);
    if (o) { it.owner = o.id; if (it.kind === 'piece') it.sel = false; }
  }
  const byId = new Map(items.map(it => [it.id, it]));
  return { items, byId, mirror, W, H, rule: pv.engRule || 'evenodd', hatch: pv.hatch };
}

// ---------- the changes ----------
// E = { t: { id: { dx, dy, r, s, fx, del } }, copies: [{ id, src, owner }], n }
export const newEdits = () => ({ t: {}, copies: [], n: 0 });
export const hasEdits = E => !!E && (E.copies.length > 0 || Object.values(E.t).some(t => t.del || t.dx || t.dy || t.r || (t.s ?? 1) !== 1 || (t.fx ?? 1) !== 1));
const T = (E, id) => (E.t[id] ||= { dx: 0, dy: 0, r: 0, s: 1, fx: 1, del: false });
const baseOf = (P, E, id) => P.byId.get(id) || P.byId.get(E.copies.find(c => c.id === id)?.src);
const ownerOf = (P, E, id) => P.byId.get(id)?.owner ?? E.copies.find(c => c.id === id)?.owner ?? null;
function own(P, E, id) {
  const it = baseOf(P, E, id), t = E.t[id]; if (!it || !t) return ID;
  const [cx, cy] = it.c, rad = (t.r || 0) * Math.PI / 180, co = Math.cos(rad), si = Math.sin(rad), sx = (t.fx ?? 1) * (t.s ?? 1), sy = t.s ?? 1;
  const L = [co * sx, si * sx, -si * sy, co * sy];
  return [L[0], L[1], L[2], L[3], cx + (t.dx || 0) - (L[0] * cx + L[2] * cy), cy + (t.dy || 0) - (L[1] * cx + L[3] * cy)];
}
// where a part is drawn: its own change, after its piece's change
export function matrixOf(P, E, id) { const o = ownerOf(P, E, id), M = own(P, E, id); return o ? mul(matrixOf(P, E, o), M) : M; }
const gone = (P, E, id) => !!E.t[id]?.del || (ownerOf(P, E, id) ? gone(P, E, ownerOf(P, E, id)) : false);

// every part as it is now: [{ id, item, M, sel }], copies of a piece bring the engraving on it
export function instances(P, E) {
  const out = [];
  for (const it of P.items) if (!gone(P, E, it.id)) out.push({ id: it.id, item: it, M: matrixOf(P, E, it.id), sel: it.sel });
  for (const c of E.copies) {
    if (gone(P, E, c.id)) continue;
    const it = P.byId.get(c.src); if (!it) continue;
    const M = matrixOf(P, E, c.id); out.push({ id: c.id, item: it, M, sel: true });
    for (const f of P.items) if (f.owner === it.id && !E.t[f.id]?.del) out.push({ id: c.id + '/' + f.id, item: f, M: mul(M, own(P, E, f.id)), sel: false, of: c.id });
  }
  return out;
}
export const worldBox = (b, M) => { const q = [ap(M, b.x0, b.y0), ap(M, b.x1, b.y0), ap(M, b.x0, b.y1), ap(M, b.x1, b.y1)]; return boxOf(q); };
export function boxNow(P, E, id) { const it = baseOf(P, E, id); return it ? worldBox(it.box, matrixOf(P, E, id)) : null; }

// the part under a point: the smallest one whose box holds it (with a little room for thin lines)
export function hitTest(P, E, x, y, tol = 1.5) {
  // on the ink (or the wood) first, the smallest such part; a small part close to the finger wins over a big one under it
  let ink = null, near = null;
  for (const I of instances(P, E)) {
    if (!I.sel) continue;
    const M = I.M, k = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) || 1, [u, v] = ap(inv(M), x, y), b = I.item.box, t = tol / k;
    if (u < b.x0 - t || u > b.x1 + t || v < b.y0 - t || v > b.y1 + t) continue;
    const a = Math.max(1e-6, bArea(b) * k * k) + (I.item.kind === 'piece' ? 1e9 : 0);
    const on = I.item.subs.reduce((n, s) => n + (s.closed && inside(u, v, s.pts) ? 1 : 0), 0) % 2 === 1;
    if (on) { if (!ink || a < ink.a) ink = { id: I.id, a }; }
    else if (!near || a < near.a) near = { id: I.id, a };
  }
  if (ink && near && near.a < 0.05 * ink.a) return near.id;
  return (ink || near)?.id ?? null;
}

// a picked letter grows to its whole word or line: letters of the same kind side by side
export function wordOf(P, E, id) {
  const base = baseOf(P, E, id); if (!base) return [id];
  const own0 = ownerOf(P, E, id);
  const cand = instances(P, E).filter(I => I.sel && I.item.kind === base.kind && (ownerOf(P, E, I.id) ?? null) === (own0 ?? null)).map(I => ({ id: I.id, b: worldBox(I.item.box, I.M) }));
  const set = new Set([id]); let grew = true;
  while (grew) {
    grew = false;
    for (const c of cand) {
      if (set.has(c.id)) continue;
      for (const s of cand) {
        if (!set.has(s.id)) continue;
        const ha = s.b.y1 - s.b.y0, hb = c.b.y1 - c.b.y0, ov = Math.min(s.b.y1, c.b.y1) - Math.max(s.b.y0, c.b.y0);
        const gap = Math.max(0, Math.max(s.b.x0, c.b.x0) - Math.min(s.b.x1, c.b.x1));
        if (ha > 0 && hb > 0 && hb < 3 * ha && ha < 3 * hb && ov >= 0.4 * Math.min(ha, hb) && gap <= 0.7 * Math.max(ha, hb)) { set.add(c.id); grew = true; break; }
      }
    }
  }
  return [...set];
}

// parts whose piece is also picked move with the piece, not twice
const reduce = (P, E, ids) => ids.filter(id => { let o = ownerOf(P, E, id); while (o) { if (ids.includes(o)) return false; o = ownerOf(P, E, o); } return true; });
function pivot(P, E, ids) {
  const bs = ids.map(id => boxNow(P, E, id)).filter(Boolean); if (!bs.length) return [0, 0];
  return [(Math.min(...bs.map(b => b.x0)) + Math.max(...bs.map(b => b.x1))) / 2, (Math.min(...bs.map(b => b.y0)) + Math.max(...bs.map(b => b.y1))) / 2];
}
// a point and a step given on the bed, seen from inside the piece a part sits on
const local = (P, E, id) => { const o = ownerOf(P, E, id); return o ? matrixOf(P, E, o) : ID; };

export function moveParts(P, E, ids, dx, dy) {
  for (const id of reduce(P, E, ids)) {
    const Li = inv(local(P, E, id)), t = T(E, id);
    t.dx += Li[0] * dx + Li[2] * dy; t.dy += Li[1] * dx + Li[3] * dy;
  }
}
export function turnParts(P, E, ids, deg) {
  const R = reduce(P, E, ids), [px, py] = pivot(P, E, R);
  for (const id of R) {
    const Lo = local(P, E, id), Li = inv(Lo), [qx, qy] = ap(Li, px, py), det = Lo[0] * Lo[3] - Lo[1] * Lo[2];
    const a = (det < 0 ? -deg : deg), rad = a * Math.PI / 180, co = Math.cos(rad), si = Math.sin(rad);
    const it = baseOf(P, E, id), t = T(E, id), x = it.c[0] + t.dx - qx, y = it.c[1] + t.dy - qy;
    t.dx = qx + co * x - si * y - it.c[0]; t.dy = qy + si * x + co * y - it.c[1]; t.r = ((t.r + a) % 360 + 360) % 360;
  }
}
export function scaleParts(P, E, ids, k) {
  const R = reduce(P, E, ids), [px, py] = pivot(P, E, R);
  for (const id of R) {
    const [qx, qy] = ap(inv(local(P, E, id)), px, py), it = baseOf(P, E, id), t = T(E, id);
    t.dx = qx + k * (it.c[0] + t.dx - qx) - it.c[0]; t.dy = qy + k * (it.c[1] + t.dy - qy) - it.c[1]; t.s = Math.max(0.05, Math.min(20, t.s * k));
  }
}
export function flipParts(P, E, ids) {
  const R = reduce(P, E, ids), [px, py] = pivot(P, E, R);
  for (const id of R) {
    const [qx] = ap(inv(local(P, E, id)), px, py), it = baseOf(P, E, id), t = T(E, id);
    t.dx = 2 * qx - (it.c[0] + t.dx) - it.c[0]; t.r = (360 - t.r) % 360; t.fx = -(t.fx ?? 1);
  }
}
export function deleteParts(P, E, ids) { for (const id of ids) T(E, id).del = true; }
export function copyParts(P, E, ids, off = 8) {
  const made = [];
  for (const id of reduce(P, E, ids)) {
    const it = baseOf(P, E, id); if (!it) continue;
    const nid = 'c' + (++E.n), t0 = T(E, id);
    E.copies.push({ id: nid, src: it.id, owner: ownerOf(P, E, id) });
    E.t[nid] = { ...t0, del: false };
    made.push(nid);
  }
  moveParts(P, E, made, off, off);
  return made;
}

// ---------- the changed sheet ----------
export function applyEdits(pv, P, E) {
  const parts = { eng: [], score: [], cut: [], piece: [] };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const all = instances(P, E);
  for (const I of all) {
    const b = worldBox(I.item.box, I.M); x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1);
  }
  const sx = x0 < 0 ? 1 - x0 : 0, sy = y0 < 0 ? 1 - y0 : 0, S = [1, 0, 0, 1, sx, sy];
  for (const I of all) {
    const M = sx || sy ? mul(S, I.M) : I.M;
    parts[I.item.kind].push(isId(M) ? I.item.d : I.item.subs.map(s => cmdsToD(transformCmds(s.cmds, M))).join(''));
  }
  const W = Math.max(pv.Wmm + sx, isFinite(x1) ? x1 + sx + 1 : 0), H = Math.max(pv.Hmm + sy, isFinite(y1) ? y1 + sy + 1 : 0);
  const out = { ...pv, Wmm: f3(W), Hmm: f3(H), eng: parts.eng.join(''), score: parts.score.join(''), cut: parts.cut.join(''), thin: '' };
  out.piece = P.mirror ? out.cut : parts.piece.join('');
  return out;
}
export function svgOf(pv, rule = 'evenodd') {
  let g = '';
  if (pv.eng) g += `<g id="engrave" fill="#000000" stroke="none" fill-rule="${rule}"><path d="${pv.eng}"/></g>`;
  if (pv.score) g += `<g id="score" fill="none" stroke="#0000ff" stroke-width="0.1"><path d="${pv.score}"/></g>`;
  if (pv.cut) g += `<g id="cut" fill="none" stroke="#ff0000" stroke-width="0.1"><path d="${pv.cut}"/></g>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${fmt1(pv.Wmm)}mm" height="${fmt1(pv.Hmm)}mm" viewBox="0 0 ${fmt1(pv.Wmm)} ${fmt1(pv.Hmm)}">\n<title>Laser SVG Maker design</title>\n<desc>Made with Laser SVG Maker. Copyright (c) Doctor Saleem Andraws.</desc>\n<!-- Laser file: units mm. Red 0.1 mm stroke = cut, black fill = engrave, blue stroke = score. Parts edited by hand. Made with Laser SVG Maker, (c) Doctor Saleem Andraws. -->\n${g}\n</svg>\n`;
}
// how long the cut lines are, for the facts under the preview
export function cutLength(d) { let L = 0; for (const r of pathToRings(d || '', 0.1)) { for (let i = 1; i < r.pts.length; i++) L += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]); if (r.closed && r.pts.length > 2) L += Math.hypot(r.pts[0][0] - r.pts.at(-1)[0], r.pts[0][1] - r.pts.at(-1)[1]); } return L; }
