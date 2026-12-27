// Name lists: read a .txt or .csv file (first column), or count numbers in order with words before them.
export function listFromText(txt) {
  return String(txt || '').replace(/^\uFEFF/, '').split(/\r?\n/).map(line => {
    const m = line.match(/^\s*"((?:[^"]|"")*)"/); // first cell, quoted or not
    const cell = m ? m[1].replace(/""/g, '"') : line.split(/[,;\t]/)[0];
    return cell.trim();
  }).filter(Boolean).slice(0, 200);
}
export function numberList(prefix, from, to, pad) {
  const a = Math.round(+from || 1), b = Math.round(+to || a), step = b >= a ? 1 : -1, out = [];
  const width = pad ? String(Math.max(Math.abs(a), Math.abs(b))).length : 0;
  for (let n = a; step > 0 ? n <= b : n >= b; n += step) { out.push((prefix ? prefix + ' ' : '') + String(n).padStart(width, '0')); if (out.length >= 200) break; }
  return out;
}
