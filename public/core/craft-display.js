// Original parametric craft-display projects, drawn from scratch in millimetres.
// Exact cut contours (including all joints and holes) are retained by finishProject;
// editable text uses the application's font-shaping/engraving pipeline.
// No imported artwork or external models. (c) Doctor Saleem Andraws.
import { X6_HELP } from './xmas6.js';
const { poly, circ, rect, rrect, words } = X6_HELP;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const finite = (v, fallback) => v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fallback;
const mm = x => Math.round(x * 100) / 100;
const shownMM = x => Math.round(x * 10) / 10;
const msg = v => Array.from(String(v ?? '').trim()).slice(0, 160).join('');
const setOf = v => String(v || '').split(/[\n,،]+/).map(msg).filter(Boolean);
const rectangle = (cx, cy, w, h) => rect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
const floor = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]];
const makePart = (name, label, w, h, outline, holes = []) => ({
  name, label, w: mm(w), h: mm(h), cut: [outline, ...holes], eng: [], score: [], res: 16
});

// A tab cut from sheet stock is kerf narrower in its plane; a through-slot
// is kerf wider. Across the sheet the tab's thickness is measured, not cut.
// Compensate the two axes independently; leave a small measured-fit allowance.
export const physicalFit = (t, kerf, nominalLength, clearance = 0.2) => ({
  across: mm(t + clearance - kerf),
  along: mm(nominalLength + clearance - 2 * kerf)
});

function settings(opts, sizeRange, countRange, defSize, defCount) {
  const t = mm(clamp(finite(opts.t, 3), 1, 10));
  const kerf = mm(clamp(finite(opts.kerf, 0.1), 0, 0.5));
  const size = mm(clamp(finite(opts.size, defSize), ...sizeRange));
  const count = clamp(Math.round(finite(opts.count, defCount)), ...countRange);
  const notes = [], warnings = [];
  if (finite(opts.size, size) !== size) notes.push(`The design size is limited to ${sizeRange[0]}–${sizeRange[1]} mm.`);
  if (Math.abs(finite(opts.t, t) - t) > 0.01) warnings.push('Material thickness must be between 1 and 10 mm.');
  if (Math.abs(finite(opts.kerf, kerf) - kerf) > 0.01) warnings.push('Kerf must be between 0 and 0.5 mm.');
  if (finite(opts.count, count) !== count) notes.push(`The number is limited to ${countRange[0]}–${countRange[1]} for this design.`);
  return { t, kerf, size, count, notes, warnings, line1: msg(opts.line1), line2: msg(opts.line2), font: opts.font || 'cinzel', font2: opts.font2 || 'poppins' };
}

// Chamfered but completely connected panel, with any flat-bottom tabs in
// the actual contour (no overlapping union paths or stray cuts in the bed).
function tabPanel(w, h, t, tabXs = [], tabWidth = 0, c = 6) {
  const p = [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h]];
  for (const x of [...tabXs].sort((a, b) => b - a)) {
    p.push([x + tabWidth / 2, h], [x + tabWidth / 2, h + t],
      [x - tabWidth / 2, h + t], [x - tabWidth / 2, h]);
  }
  p.push([c, h], [0, h - c], [0, c]);
  return poly(p);
}

function basePlate(name, w, d, t, kerf, centres, y, tw) {
  const fit = physicalFit(t, kerf, tw, 0.25);
  return makePart(name, 'Slotted base', w, d, rrect(0, 0, w, d, 5),
    centres.map(x => rectangle(x, y, fit.along, fit.across)));
}

function wallHole(x, y, kerf) {
  // 4.5 mm finished mounting holes, appropriate for light-duty mounting only.
  return circ(x, y, (4.5 - kerf) / 2, 40);
}

// A panel of independent rectangular slots and matching removable L-pegs.
// The hole grid reserves clear header, edge and floor zones and recalculates
// its pitch, minimum bridges and capacity from the actual material thickness.
// Stand and wall editions share exactly the same peg geometry.
export async function pegDisplayParts(opts = {}, ctx = {}) {
  const s = settings(opts, [140, 300], [0, 24], 210, 9);
  const { t, kerf, size: W, notes, warnings, line1, line2, font, font2 } = s;
  const desk = opts.shape !== 'pegwall';
  const H = mm(W * (desk ? 0.82 : 0.9));
  const corner = Math.min(9, Math.max(5, t));
  const tabWidth = mm(Math.max(18, Math.min(36, W * 0.14)));
  const tabXs = [W * 0.23, W * 0.77];
  const margin = Math.max(14, 2.25 * t + 3);
  const headerH = Math.max(34, H * 0.27);
  const tabH = mm(Math.max(8, t * 1.6));
  const fit = physicalFit(t, kerf, tabH, 0.12);
  // Keep generous intact ribs even on the thickest permitted board. A slightly
  // wider centre-to-centre pitch also leaves room between hanging products.
  const pitchX = Math.max(30, fit.across + 2 * Math.max(4, 1.4 * t));
  const pitchY = Math.max(30, fit.along + 2 * Math.max(4, 1.4 * t));
  const gridWidth = W - 2 * margin - fit.across;
  const gridHeight = H - margin - headerH - fit.along;
  const cols = Math.max(1, Math.floor(gridWidth / pitchX) + 1);
  const rows = Math.max(1, Math.floor(gridHeight / pitchY) + 1);
  const firstX = W / 2 - (cols - 1) * pitchX / 2;
  const firstY = (headerH + H - margin) / 2 - (rows - 1) * pitchY / 2;
  const grid = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    grid.push([mm(firstX + c * pitchX), mm(firstY + r * pitchY)]);
  const pegCount = Math.min(s.count, grid.length);
  if (pegCount < s.count) notes.push(`This panel has ${grid.length} slots, so it includes ${pegCount} removable pegs.`);

  const holes = grid.map(([x, y]) => rectangle(x, y, fit.across, fit.along));
  if (!desk) holes.unshift(...[margin / 2 + 3, W - margin / 2 - 3].map(x => wallHole(x, margin / 2 + 3, kerf)));
  const panel = makePart('peg-panel', 'Display panel', W, H + (desk ? t : 0),
    tabPanel(W, H, t, desk ? tabXs : [], tabWidth, corner), holes);
  const textLeft = Math.max(margin + 2, W * 0.12);
  const titleTop = desk ? 6 : Math.max(15, margin / 2 + 6);
  const titleEnd = line2 ? headerH * 0.63 + (desk ? 0 : 4) : headerH - 5;
  await words(panel.eng, ctx, notes, line1, font, [textLeft, titleTop, W - textLeft, Math.max(titleTop + 4, titleEnd)]);
  await words(panel.eng, ctx, notes, line2, font2, [textLeft, Math.max(titleTop + 6, titleEnd + 2), W - textLeft, headerH - 4], Math.max(4, headerH * 0.18));
  const parts = [panel];
  let baseW = W, baseD = 0, panelX = 0, panelY = 0, z = 0;
  const faces = [];
  if (desk) {
    baseW = mm(W + 2 * Math.max(5, t));
    baseD = mm(Math.max(60, H * 0.55, 5 * t));
    panelX = (baseW - W) / 2;
    const slotY = baseD * 0.43;
    panelY = slotY + t / 2;
    z = t;
    parts.push(basePlate('peg-base', baseW, baseD, t, kerf, tabXs.map(x => x + panelX), slotY, tabWidth));
    faces.push({ name: 'peg-base', o: [0, 0, t], u: [1, 0, 0], v: [0, 1, 0], shade: 0.04 });
  }
  faces.push({ name: 'peg-panel', o: [panelX, panelY, H + z], u: [1, 0, 0], v: [0, 0, -1], clip: [0, 0, W, H] });

  // The front peg shoulder rests against the panel; the narrow rear tab
  // passes through the board. The upturned nose helps keep light loops on.
  const depth = mm(t + 0.3), shoulder = Math.max(3.4, t * 0.55);
  const pegH = mm(tabH + 2 * shoulder), length = mm(depth + Math.max(28, Math.min(48, W * 0.16)));
  const out = poly([[0, shoulder], [depth, shoulder], [depth, 0], [depth + 4, 0],
    [length - 9, 2.6], [length - 6, 0], [length - 2, 0], [length, 2.2],
    [length, pegH - 3], [length - 3, pegH], [depth, pegH],
    [depth, shoulder + tabH], [0, shoulder + tabH]]);
  // Preview populates the most central slots, farthest first, so pegs do
  // not hide the other columns. The finished export always has every slot.
  const chosen = [...grid].sort((a, b) => {
    const q = p => ((p[0] - W / 2) / W) ** 2 + ((p[1] - (headerH + H - margin) / 2) / H) ** 2;
    return q(a) - q(b) || a[1] - b[1] || a[0] - b[0];
  }).slice(0, pegCount).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let i = 0; i < pegCount; i++) {
    const p = makePart('peg-' + (i + 1), 'Removable peg ' + (i + 1), length, pegH, out);
    parts.push(p);
    const [x, y] = chosen[i];
    faces.push({ name: p.name, o: [panelX + x + t / 2, panelY - depth, H + z - y + pegH / 2],
      u: [0, 1, 0], v: [0, 0, -1], shade: 0.12, clip: [depth, 0, length, pegH] });
  }

  notes.push('Designed for light jewelry, key rings, ribbons and craft accessories, not heavy tools.');
  if (t < 3) notes.push('For a sturdy display, prefer measured 3 mm or thicker plywood or laser-safe opaque acrylic.');
  notes.push('Measure the actual sheet thickness and kerf, then cut one peg and test the fit before cutting the whole set. Slots use Thickness and Kerf.');
  if (!desk) notes.push('Mount through the two holes using suitable screws and spacers behind the panel; leave room for the peg tabs. Hardware is not included.');
  const steps = ['Engrave the header first, then cut the panel, removable pegs and any base.',
    desk ? 'Fit the panel tabs into the base and secure with suitable adhesive if needed.' : 'Fit the panel to a secure wall with suitable hardware and spacers behind it.',
    'Check one peg in a slot, lightly sand if needed, and insert the remaining pegs wherever useful.',
    'Place only light accessories on the pegs; test stability before use.'];
  return { parts, notes, warnings, steps, sizeText: `${shownMM(W)} × ${shownMM(H)} mm display, ${grid.length} slots and ${pegCount} removable pegs`,
    title: 'Modular pegboard display', view: { kind: 'iso', az: 20, el: 12, t, ...(desk ? { floor: floor(baseW, baseD) } : {}), faces } };
}

// A reusable label holder. The front and spacer are one-piece U-shaped rails,
// each with different channel width. The insert slides from the open top and
// can be swapped without re-cutting the holder. A wall edition has matching
// mounting holes through all three layers; the desk edition has a slotted base.
export async function labelRailParts(opts = {}, ctx = {}) {
  const s = settings(opts, [75, 160], [1, 6], 110, 1);
  const { t, kerf, size: cardW, count, notes, warnings, line1, line2, font, font2 } = s;
  const desk = opts.shape !== 'railwall';
  const names = setOf(opts.list);
  if (names.length > 16) notes.push('The first 16 label names are included to keep the job manageable.');
  const labels = names.length ? names.slice(0, 16) : ['New label'];
  const cardH = mm(Math.max(30, cardW * 0.37));
  const side = mm(Math.max(13, t * 1.75 + 5));
  const bottom = mm(Math.max(12, t + 7));
  const W = mm(cardW + side * 2);
  // Card projects 5 mm above the open top so fingers can lift it.
  const H = mm(cardH + bottom - 5);
  const tw = Math.max(14, Math.min(25, cardW * 0.18));
  const tabXs = [W * 0.24, W * 0.76];
  const clearance = 0.6;
  // Slot and insert are both cut along x: channel expands by kerf,
  // card shrinks by kerf. Use only the needed clearance, not twice the gap.
  const channelW = mm(cardW + clearance - 2 * kerf);
  const chL = (W - channelW) / 2, chR = W - chL;
  // Opening is narrower than the card by 4 mm each side; no outer
  // profile overlaps and no fragile sliver is left behind.
  const overlap = 4;
  const openL = side + overlap, openR = W - openL;
  const openBottom = H - bottom - 3.2;
  const corner = 4;
  const mounting = desk ? [] : [side / 2, W - side / 2].map(x => wallHole(x, H / 2, kerf));
  const railOutline = (a, b, y) => poly([[0, 0], [a, 0], [a, y], [b, y], [b, 0], [W, 0],
    [W, H - corner], [W - corner, H], [corner, H], [0, H - corner]]);
  const parts = [];
  const faces = [];
  const D = desk ? mm(Math.max(42, t * 5 + 18)) : 0;
  const backW = desk ? W + 8 : W;
  const baseX = desk ? 4 : 0;
  const baseSlotY = desk ? D * 0.34 : 0;
  const backY = desk ? baseSlotY + t / 2 : t;
  const z = desk ? t : 0;
  for (let i = 0; i < count; i++) {
    const n = i + 1;
    const back = makePart('rail-back-' + n, 'Holder back ' + n, W, H + (desk ? t : 0),
      tabPanel(W, H, t, desk ? tabXs : [], tw, corner), mounting);
    const spacer = makePart('rail-spacer-' + n, 'Open-top channel ' + n, W, H,
      railOutline(chL, chR, H - bottom), mounting);
    const front = makePart('rail-front-' + n, 'Front retaining rail ' + n, W, H,
      railOutline(openL, openR, openBottom), mounting);
    await words(front.eng, ctx, notes, line1, font, [side + 2, H - bottom + 3, W - side - 2, H - 3], 5.5);
    parts.push(back, spacer, front);
    if (desk) parts.push(basePlate('rail-base-' + n, backW, D, t, kerf, tabXs.map(x => x + baseX), baseSlotY, tw));
  }
  for (const [i, label] of labels.entries()) {
    const card = makePart('rail-card-' + (i + 1), 'Insert ' + (i + 1), cardW, cardH, rrect(0, 0, cardW, cardH, 2));
    // All engraving stays in the visible opening, away from the side retainers
    // and bottom rail. The top 5 mm protrudes for easy removal.
    const end = line2 ? cardH * 0.6 : cardH - 7;
    await words(card.eng, ctx, notes, label, font, [overlap + 5, 8, cardW - overlap - 5, end]);
    await words(card.eng, ctx, notes, line2, font2, [overlap + 5, end + 2, cardW - overlap - 5, cardH - 6], Math.max(4, cardH * 0.2));
    parts.push(card);
  }
  // Preview the first two assembled holders and up to two spare inserts;
  // all requested holders and cards are still included in the cut export.
  const showCount = Math.min(count, labels.length, 2);
  const upright = (name, x, y, h, shade = 0, clip) => ({
    name, o: [x, y, h], u: [1, 0, 0], v: [0, 0, -1], shade, ...(clip ? { clip } : {})
  });
  for (let i = 0; i < showCount; i++) {
    const n = i + 1, dx = i * (backW + 10), ox = dx + baseX;
    if (desk) faces.push({ name: 'rail-base-' + n, o: [dx, 0, t], u: [1, 0, 0], v: [0, 1, 0], shade: 0.06 });
    faces.push(upright('rail-back-' + n, ox, backY, H + z, 0.16, [0, 0, W, H]));
    faces.push(upright('rail-spacer-' + n, ox, backY + t, H + z, 0.08));
    faces.push(upright('rail-card-' + n, ox + side, backY + t, H + z + 5));
    faces.push(upright('rail-front-' + n, ox, backY + 2 * t, H + z));
  }
  for (let i = showCount; i < Math.min(labels.length, showCount + 2); i++) {
    const j = i - showCount, dx = showCount * (backW + 10) + 14;
    faces.push(upright('rail-card-' + (i + 1), dx + j * (cardW * 0.16), backY + j * (t + 5), cardH + z - j * 5));
  }
  notes.push('The open-top channel holds a replaceable insert. Cut all pieces from the same measured sheet thickness and keep glue out of the channel.');
  notes.push('Cut and test one insert first. If it binds, lightly sand the edges or add a thin spacer between layers.');
  if (!desk) notes.push('The wall-style holders include aligned mounting holes in all three layers. Use suitable hardware for a secure mount.');
  const steps = ['Engrave the names and holder titles before cutting each piece.',
    'Glue the back, channel and front retaining rail together with the top opening clear. Align all edges and keep glue out of the sliding channel.',
    desk ? 'Fit the two tabs of each holder into its matching base; glue the joint if needed.' : 'Affix each holder securely through its mounting holes.',
    'Slide a label in from the open top. Lift it out to replace it whenever the name changes.'];
  return { parts, notes, warnings, steps, title: 'Reusable slide-in label holder',
    sizeText: `${count} holder sets, ${labels.length} inserts (${shownMM(cardW)} × ${shownMM(cardH)} mm)`,
    view: { kind: 'iso', az: 13, el: 15, t, ...(desk ? { floor: floor(showCount * (backW + 10) - 10, D) } : {}), faces } };
}
