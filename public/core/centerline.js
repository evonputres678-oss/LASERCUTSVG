// Centre-line tracing: one line down the middle of each stroke (like LaserGRBL's and Inkscape's
// centerline trace), for line drawings, signatures and handwriting that should be scored or engraved
// as single fast lines instead of outlines. Our own code: Zhang-Suen thinning, then the thin pixels
// are walked into polylines, short spurs dropped, and each line simplified.

// thin a 0/1 mask (W x H) inside the box b = {x0, y0, x1, y1}; returns a new mask
export function thin(mask, W, H, b) {
  const x0 = Math.max(1, b.x0 - 1), y0 = Math.max(1, b.y0 - 1), x1 = Math.min(W - 1, b.x1 + 1), y1 = Math.min(H - 1, b.y1 + 1);
  const m = Uint8Array.from(mask);
  const del = [];
  let changed = true, guard = 0;
  while (changed && guard++ < 400) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      del.length = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * W + x; if (!m[i]) continue;
        const p2 = m[i - W], p3 = m[i - W + 1], p4 = m[i + 1], p5 = m[i + W + 1], p6 = m[i + W], p7 = m[i + W - 1], p8 = m[i - 1], p9 = m[i - W - 1];
        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;
        const A = (!p2 && p3) + (!p3 && p4) + (!p4 && p5) + (!p5 && p6) + (!p6 && p7) + (!p7 && p8) + (!p8 && p9) + (!p9 && p2);
        if (A !== 1) continue;
        if (pass === 0 ? (p2 * p4 * p6 || p4 * p6 * p8) : (p2 * p4 * p8 || p2 * p6 * p8)) continue;
        del.push(i);
      }
      if (del.length) { changed = true; for (const i of del) m[i] = 0; }
    }
  }
  return m;
}

const NB = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]; // 4-neighbours first
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
// walk a thinned mask into polylines of pixel points. A pixel's kind comes from the number of
// separate neighbour groups around it: 1 = a line end, 3 or more = a junction, else a line.
export function walk(sk, W, H, b) {
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && sk[y * W + x] === 1;
  const T = new Uint8Array(W * H);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (on(x, y)) {
    let t = 0, n = 0;
    for (let k = 0; k < 8; k++) { const [dx, dy] = RING[k], [ex, ey] = RING[(k + 1) % 8]; if (on(x + dx, y + dy)) n++; if (!on(x + dx, y + dy) && on(x + ex, y + ey)) t++; }
    T[y * W + x] = n === 0 ? 0 : t === 0 ? 2 : t; // a full ring of neighbours counts as a line pixel
  }
  const J = (x, y) => T[y * W + x] >= 3;
  const vis = new Uint8Array(W * H), lines = [];
  const adj = (ax, ay, bx, by) => Math.abs(ax - bx) <= 1 && Math.abs(ay - by) <= 1;
  const trace = (sx, sy, nx, ny) => {
    const pts = [[sx, sy]];
    let px = sx, py = sy, x = nx, y = ny;
    for (let guard = 0; guard < 500000; guard++) {
      pts.push([x, y]);
      if ((x === sx && y === sy) || J(x, y) || T[y * W + x] === 1) break;
      vis[y * W + x] = 1;
      const cand = [];
      for (const [dx, dy] of NB) {
        const X = x + dx, Y = y + dy;
        if (!on(X, Y) || (X === px && Y === py)) continue;
        if (X === sx && Y === sy && pts.length > 3) { cand.push([X, Y, 0]); continue; }
        if (vis[Y * W + X]) continue;
        if (J(X, Y) && X === sx && Y === sy) continue;
        if (J(X, Y) && pts.length <= 2 && adj(X, Y, sx, sy) && J(sx, sy)) continue;
        cand.push([X, Y, J(X, Y) ? 0 : Math.abs(dx) + Math.abs(dy)]);
      }
      if (!cand.length) break;
      cand.sort((a, c) => a[2] - c[2]);
      const [X, Y] = cand[0];
      // staircase pixels next to both this pixel and the next one are part of the same line
      for (const [cx, cy] of cand.slice(1)) if (!J(cx, cy) && adj(cx, cy, X, Y)) vis[cy * W + cx] = 1;
      px = x; py = y; x = X; y = Y;
    }
    return pts;
  };
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    const i = y * W + x; if (!on(x, y) || T[i] !== 1 || vis[i]) continue;
    vis[i] = 1;
    for (const [dx, dy] of NB) if (on(x + dx, y + dy) && !vis[(y + dy) * W + x + dx]) { lines.push(trace(x, y, x + dx, y + dy)); break; }
  }
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    if (!on(x, y) || !J(x, y)) continue;
    for (const [dx, dy] of NB) { const X = x + dx, Y = y + dy; if (on(X, Y) && !vis[Y * W + X] && !J(X, Y)) lines.push(trace(x, y, X, Y)); }
  }
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    const i = y * W + x; if (!on(x, y) || vis[i] || J(x, y) || T[i] === 0) continue;
    vis[i] = 1;
    for (const [dx, dy] of NB) if (on(x + dx, y + dy) && !vis[(y + dy) * W + x + dx]) { const l = trace(x, y, x + dx, y + dy); if (l.length > 3) lines.push(l); break; }
  }
  return { lines, deg: T };
}

const len = l => { let s = 0; for (let k = 1; k < l.length; k++) s += Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1]); return s; };
// Douglas-Peucker
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let best = -1, bd = tol;
    const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1e-9;
    for (let k = a + 1; k < b; k++) { const d = Math.abs((bx - ax) * (ay - pts[k][1]) - (ax - pts[k][0]) * (by - ay)) / L; if (d > bd) { bd = d; best = k; } }
    if (best > 0) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return pts.filter((_, k) => keep[k]);
}
// light smoothing that keeps the ends in place
function smooth(pts, n = 2) {
  let p = pts;
  for (let it = 0; it < n; it++) p = p.map((q, k) => k === 0 || k === p.length - 1 ? q : [(p[k - 1][0] + 2 * q[0] + p[k + 1][0]) / 4, (p[k - 1][1] + 2 * q[1] + p[k + 1][1]) / 4]);
  return p;
}

// mask -> centre lines in px. spurPx: drop loose branches shorter than this; tolPx: simplify tolerance
export function centerLines(mask, W, H, b, { spurPx = 4, tolPx = 0.6 } = {}) {
  const sk = thin(mask, W, H, b);
  const { lines, deg } = walk(sk, W, H, b);
  const free = ([x, y]) => deg[y * W + x] === 1;
  // join pieces whose ends touch (thinning can leave a line in two or three pieces)
  const pool = lines.filter(l => l.length >= 2).map(l => l.slice());
  const near = (a, c) => Math.abs(a[0] - c[0]) <= 2.5 && Math.abs(a[1] - c[1]) <= 2.5;
  const isJunction = p => deg[p[1] * W + p[0]] >= 3;
  for (let merged = true; merged;) {
    merged = false;
    for (let a = 0; a < pool.length && !merged; a++) for (let c = a + 1; c < pool.length && !merged; c++) {
      const A = pool[a], C = pool[c], a0 = A[0], a1 = A[A.length - 1], c0 = C[0], c1 = C[C.length - 1];
      let J = null;
      if (near(a1, c0) && !isJunction(a1)) J = A.concat(C);
      else if (near(a1, c1) && !isJunction(a1)) J = A.concat(C.slice().reverse());
      else if (near(a0, c1) && !isJunction(a0)) J = C.concat(A);
      else if (near(a0, c0) && !isJunction(a0)) J = C.slice().reverse().concat(A);
      if (J) { pool[a] = J; pool.splice(c, 1); merged = true; }
    }
  }
  const out = [];
  for (const l of pool) {
    const L = len(l);
    if (L < 1.5) continue;
    if (L < spurPx && (free(l[0]) !== free(l[l.length - 1]))) continue; // a short twig off a line
    out.push(simplify(smooth(l), tolPx));
  }
  return out;
}

// polylines (px) -> an open SVG path in mm
export function linesToPath(lines, r, ox = 0, oy = 0) {
  const f = v => +v.toFixed(3);
  return lines.map(l => 'M' + l.map(([x, y]) => `${f((x + 0.5) / r + ox)} ${f((y + 0.5) / r + oy)}`).join('L')).join('');
}
export const linesLengthMM = (lines, r) => lines.reduce((s, l) => s + len(l), 0) / r;
