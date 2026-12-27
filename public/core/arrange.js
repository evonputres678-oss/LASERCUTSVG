// Place the pieces of a split design on the laser bed: move each piece and turn it before saving.
// The placed sheet is one file with every piece where you put it. Our own code. (c) Doctor Saleem Andraws.
import { pathToRings } from './svgimport.js';

const f3 = v => +(+v).toFixed(3);
const fmt1 = v => Math.round(v * 10) / 10;

// size of a sheet once turned by r degrees (0, 90, 180, 270)
export function turnedSize(pv, r = 0) { return r % 180 ? { w: pv.Hmm, h: pv.Wmm } : { w: pv.Wmm, h: pv.Hmm }; }

// turn a point inside a w x h sheet, clockwise, then move it
function turnPt([x, y], r, w, h) {
  if (r === 90) return [h - y, x];
  if (r === 180) return [w - x, h - y];
  if (r === 270) return [y, w - x];
  return [x, y];
}
// path data turned and moved; the pieces are already straight lines, so rings keep them exact
export function placeD(d, { r = 0, x = 0, y = 0 }, w, h) {
  if (!d) return '';
  if (!r && /^[MLZmlz0-9.\s,eE+-]*$/.test(d) && !/[ml]/.test(d)) {
    // straight lines only: move the numbers directly, nothing else changes
    let i = 0; return d.replace(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi, n => f3(+n + (i++ % 2 ? y : x)));
  }
  return pathToRings(d, 0.02).filter(q => q.pts.length > 1).map(q => 'M' + q.pts.map(p => { const [u, v] = turnPt(p, r, w, h); return `${f3(u + x)} ${f3(v + y)}`; }).join('L') + (q.closed ? 'Z' : '')).join('');
}
export function turnedPreview(pv, r = 0) {
  if (!r) return pv;
  const w = pv.Wmm, h = pv.Hmm, t = d => placeD(d, { r }, w, h), s = turnedSize(pv, r);
  return { ...pv, Wmm: s.w, Hmm: s.h, eng: t(pv.eng), score: t(pv.score), cut: t(pv.cut), piece: t(pv.piece || ''), thin: '' };
}

// first places: in a row with a gap; if the row is wider than the bed and a column fits better, in a column
export function firstPlaces(sheets, bedW = 400, bedH = 400, gap = 1) {
  // each piece already has a little wood-free margin round it, so a 1 mm gap keeps them apart
  const row = {}, col = {}; let x = 0, y = 0, rowW = 0, rowH = 0, colW = 0, colH = 0;
  for (const s of sheets) {
    const { Wmm: w, Hmm: h } = s.preview;
    row[s.name] = { x, y: 0, r: 0 }; x += w + gap; rowW = x - gap; rowH = Math.max(rowH, h);
    col[s.name] = { x: 0, y, r: 0 }; y += h + gap; colH = y - gap; colW = Math.max(colW, w);
  }
  const over = (w, h) => Math.max(0, w - bedW) + Math.max(0, h - bedH);
  return over(rowW, rowH) <= over(colW, colH) ? row : col;
}

// the boxes of the pieces as placed
export function placedBoxes(sheets, places) {
  return sheets.map(s => { const p = places[s.name] || { x: 0, y: 0, r: 0 }, z = turnedSize(s.preview, p.r); return { name: s.name, x: p.x, y: p.y, w: z.w, h: z.h }; });
}
// do two placed pieces lie on each other? (a little touching at the edges is fine)
export function overlaps(boxes) {
  const o = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.x + a.w - 0.5 > b.x && b.x + b.w - 0.5 > a.x && a.y + a.h - 0.5 > b.y && b.y + b.h - 0.5 > a.y) o.push([a.name, b.name]);
  }
  return o;
}

// one sheet with every piece where it was placed; the file starts at the bed's top left corner
export function placedSheet(sheets, places, rule = 'evenodd') {
  const boxes = placedBoxes(sheets, places);
  const W = Math.max(1, ...boxes.map(b => b.x + b.w)), H = Math.max(1, ...boxes.map(b => b.y + b.h));
  const pv = { Wmm: W, Hmm: H, eng: '', score: '', cut: '', piece: '' };
  for (const s of sheets) {
    const p = places[s.name] || { x: 0, y: 0, r: 0 }, w = s.preview.Wmm, h = s.preview.Hmm;
    for (const k of ['eng', 'score', 'cut', 'piece']) pv[k] += placeD(s.preview[k] || '', p, w, h);
  }
  pv.engRule = sheets[0]?.preview?.engRule; pv.hatch = sheets[0]?.preview?.hatch;
  let g = '';
  if (pv.eng) g += `<g id="engrave" fill="#000000" stroke="none" fill-rule="${rule}"><path d="${pv.eng}"/></g>`;
  if (pv.score) g += `<g id="score" fill="none" stroke="#0000ff" stroke-width="0.1"><path d="${pv.score}"/></g>`;
  if (pv.cut) g += `<g id="cut" fill="none" stroke="#ff0000" stroke-width="0.1"><path d="${pv.cut}"/></g>`;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${fmt1(W)}mm" height="${fmt1(H)}mm" viewBox="0 0 ${fmt1(W)} ${fmt1(H)}">\n<title>Laser SVG Maker design</title>\n<desc>Made with Laser SVG Maker. Copyright (c) Doctor Saleem Andraws.</desc>\n<!-- Laser file: units mm. Red 0.1 mm stroke = cut, black fill = engrave, blue stroke = score. Pieces placed on the bed. Made with Laser SVG Maker, (c) Doctor Saleem Andraws. -->\n${g}\n</svg>\n`;
  return { name: 'placed', label: 'All pieces as placed', svg, preview: pv, parts: sheets.map(s => s.label || s.name) };
}
