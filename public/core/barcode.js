// Code 128 barcodes (the common shop and stock barcode), our own encoder.
// Code B for letters, Code C (two digits per symbol) for runs of 4 or more digits.
// Each pattern is 6 widths (bar, space, bar, space, bar, space) in modules; the stop is 7 widths.
import { roundRectD, circleD, moveD } from './geom.js';
import { bboxOf } from './text.js';

const W = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 '
  + '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 '
  + '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 '
  + '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 '
  + '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 '
  + '114131 311141 411131 211412 211214 211232').split(' ');
const STOP = '2331112', START_B = 104, START_C = 105, TO_B = 100, TO_C = 99;

// symbol values for the text, or null when a letter can't be put in a barcode
export function code128Values(text) {
  const s = String(text);
  if (!s.length || [...s].some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126)) return null;
  const digitRun = i => { let j = i; while (j < s.length && s[j] >= '0' && s[j] <= '9') j++; return j - i; };
  const vals = [];
  let set = null, i = 0;
  // start in C when the text begins with 4+ digits (or is only an even run of digits)
  const r0 = digitRun(0);
  if (r0 >= 4 || (r0 === s.length && r0 % 2 === 0)) { set = 'C'; vals.push(START_C); } else { set = 'B'; vals.push(START_B); }
  while (i < s.length) {
    if (set === 'C') {
      const r = digitRun(i);
      if (r >= 2) { vals.push(+s.slice(i, i + 2)); i += 2; continue; }
      vals.push(TO_B); set = 'B';
    } else {
      const r = digitRun(i);
      // switch to C for a run of 4+ digits (6+ in the middle of the text is always worth it; 4 at the end too)
      if (r >= 4 && (r >= 6 || i + r === s.length || i === 0)) {
        if (r % 2) { vals.push(s.charCodeAt(i) - 32); i++; }
        vals.push(TO_C); set = 'C'; continue;
      }
      vals.push(s.charCodeAt(i) - 32); i++;
    }
  }
  let sum = vals[0];
  for (let k = 1; k < vals.length; k++) sum += vals[k] * k;
  vals.push(sum % 103);
  return vals;
}

// widths of every bar and space in modules, starting with a bar
export function code128Widths(text) {
  const vals = code128Values(text); if (!vals) return null;
  const out = [];
  for (const v of vals) for (const d of W[v]) out.push(+d);
  for (const d of STOP) out.push(+d);
  return out;
}

const f = v => +v.toFixed(3);
const r1 = v => Math.round(v * 10) / 10;
// the bars as rectangles in the box x0..x0+w, y0..y0+h (quiet zone of 10 modules each side inside the box)
export function barsPath(widths, x0, y0, w, h, quiet = 10) {
  const n = widths.reduce((a, b) => a + b, 0) + 2 * quiet, m = w / n;
  let x = x0 + quiet * m, d = '';
  widths.forEach((k, i) => { if (i % 2 === 0) d += `M${f(x)} ${f(y0)}H${f(x + k * m)}V${f(y0 + h)}H${f(x)}Z`; x += k * m; });
  return { d, module: m };
}

async function textDs(ctx, s, font) {
  if (!s || !String(s).trim()) return [];
  const t = await ctx.text(String(s).trim(), font);
  return Array.isArray(t?.d) ? t.d.filter(Boolean) : t?.d ? [t.d] : [];
}
function fitBox(ds, x0, y0, x1, y1) {
  const b = bboxOf(ds); if (!b || x1 - x0 <= 0 || y1 - y0 <= 0) return [];
  const k = Math.min((x1 - x0) / b.w, (y1 - y0) / b.h), w = b.w * k, h = b.h * k;
  return moveD(ds, x0 + (x1 - x0 - w) / 2 - b.x0 * k, y0 + (y1 - y0 - h) / 2 - b.y0 * k, k);
}

export const BAR_KINDS = { engrave: 'Just the barcode, to engrave on your own piece', plate: 'Label plate', tag: 'Hanging tag with a hole', keychain: 'Keychain', card: 'Business card' };

// opts: { content, kind, size (width mm), showText, top, bottom, font, holeD }
export async function barcodePieces(o = {}, ctx) {
  const content = String(o.content || '').trim();
  if (!content) return { message: 'Type what the barcode should hold, like a product number or a serial number.' };
  const widths = code128Widths(content);
  if (!widths) return { message: 'A barcode can hold English letters, digits and signs only (no Arabic, Kurdish or Sureth). Use a QR code for those.' };
  const kind = BAR_KINDS[o.kind] ? o.kind : (o.kind === 'sign' || o.kind === 'coaster' ? 'plate' : 'plate');
  const notes = [], warnings = [], steps = [];
  if (o.kind && !BAR_KINDS[o.kind]) notes.push('A barcode is long and flat, so it is made as a label plate here.');
  const font = o.font || 'poppins', holeD = o.holeD || 5;
  const [topDs, botDs, numDs] = [await textDs(ctx, o.top, font), await textDs(ctx, o.bottom, font), o.showText !== false ? await textDs(ctx, content, font) : []];
  const S = kind === 'card' ? 85.6 : Math.max(30, Math.min(380, +o.size || (kind === 'keychain' ? 55 : kind === 'engrave' ? 60 : 80)));
  const m = kind === 'engrave' ? 0 : Math.max(2.5, S * 0.05);
  const barW = kind === 'card' ? S - 8 : S - 2 * m, barH = Math.max(7, Math.min(60, barW * 0.32));
  const lh = Math.max(3.5, Math.min(10, barW * 0.08)), numH = Math.max(2.8, Math.min(7, barW * 0.06));
  const tab = kind === 'tag' || kind === 'keychain' ? holeD + 5 : 0;
  let y = m + tab;
  const eng = [];
  if (topDs.length) { eng.push(...fitBox(topDs, m + 1, y, S - m - 1, y + lh)); y += lh + 1.5; }
  const bx0 = kind === 'card' ? 4 : m, bars = barsPath(widths, bx0, y, barW, barH); y += barH;
  if (numDs.length) { y += 0.8; eng.push(...fitBox(numDs, bx0 + barW * 0.12, y, bx0 + barW * 0.88, y + numH)); y += numH; }
  if (botDs.length) { y += 1.5; eng.push(...fitBox(botDs, m + 1, y, S - m - 1, y + lh)); y += lh; }
  const H = kind === 'card' ? 54 : y + m;
  if (kind === 'card' && y > 50) warnings.push('The words do not all fit on a business card. Use fewer words.');
  const cut = [];
  let hang = null;
  if (kind === 'plate') cut.push(roundRectD(0, 0, S, H, Math.min(4, S * 0.05)));
  else if (kind === 'card') cut.push(roundRectD(0, 0, S, H, 3));
  else if (kind === 'tag' || kind === 'keychain') {
    hang = [S / 2, m + holeD / 2 + 1];
    cut.push(roundRectD(0, 0, S, H, Math.min(6, S * 0.1)), circleD(hang[0], hang[1], holeD / 2));
  }
  const piece = { name: 'barcode-' + kind, label: kind === 'engrave' ? `Barcode ${r1(barW)} × ${r1(H)} mm` : `${BAR_KINDS[kind].split(',')[0]} ${r1(S)} × ${r1(H)} mm`, w: S, h: H, cut, eng, engExact: [bars.d], res: 14 };
  if (hang) piece.hang = hang;
  notes.push(`Code 128 barcode, ${widths.length / 2 | 0} bars, the thinnest bar ${r1(bars.module * 100) / 100} mm.`);
  if (bars.module < 0.25) warnings.push(`The thinnest bar is only ${Math.round(bars.module * 100) / 100} mm, too thin to engrave cleanly. Make it wider or use fewer letters.`);
  else if (bars.module < 0.4) notes.push('The bars are thin: engrave slowly with a well focused laser, and test that a phone or scanner reads it before you make many.');
  steps.push('Engrave the bars first, then cut. Scan it with a phone barcode app or a shop scanner before you lift it off the bed.');
  if (kind === 'keychain' || kind === 'tag') steps.push(kind === 'keychain' ? 'Open a split key ring and turn it through the hole.' : 'Thread a string or ribbon through the hole.');
  return { parts: [piece], notes, warnings, steps, sizeText: `Barcode <b>${r1(barW)} × ${r1(barH)} mm</b>`, title: 'Barcode' };
}
