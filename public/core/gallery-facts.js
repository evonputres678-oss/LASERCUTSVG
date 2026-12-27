// Gallery facts are a separate, cacheable manifest. A bad response should never
// prevent browsing or inject unvalidated values into the card markup.
const LEVELS = new Set(['easy', 'medium', 'more']);
export function validGalleryFact(m) {
  return Array.isArray(m) && m.length === 7 &&
    m.slice(0,4).every(n => Number.isFinite(n) && n > 0) &&
    Number.isInteger(m[2]) && Number.isInteger(m[3]) &&
    typeof m[4] === 'string' && /^[cesp]+$/.test(m[4]) &&
    Number.isFinite(m[5]) && m[5] >= 0 && LEVELS.has(m[6]);
}
export function parseGalleryFacts(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid gallery details');
  const result = Object.create(null);
  for (const [id, m] of Object.entries(value)) {
    if (/^[a-z0-9][a-z0-9-]*$/i.test(id) && validGalleryFact(m)) result[id] = m;
  }
  if (!Object.keys(result).length) throw new Error('Empty gallery details');
  return result;
}
export function galleryFactMatches(m, filter) {
  if (!filter) return true;
  if (!m) return false;
  const [w,h,parts,sheets,does,secs] = m, size = Math.max(w,h);
  switch (filter) {
    case 'quick': return secs < 900 && !does.includes('p');
    case 'one': return parts === 1;
    case 'parts': return parts > 1;
    case 'sheet1': return sheets === 1;
    case 'sheetmany': return sheets > 1;
    // A score line or photo/area engraving is not "cut only".
    case 'cut': return does === 'c';
    case 'eng': return does.includes('e') || does.includes('p');
    case 'engonly': return /[ep]/.test(does) && !/[cs]/.test(does);
    case 'score': return does.includes('s');
    case 'small': return size < 150;
    case 'big': return size > 250;
    default: return true;
  }
}
