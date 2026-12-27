// Portable Unicode text for SVG/LightBurn XML and exported file names.
// Keep the actual scripts (Arabic, Sureth, Kurdish, accents, emoji) intact.
export function xmlText(value) {
  return Array.from(String(value ?? ''), ch => {
    const cp = ch.codePointAt(0);
    return cp === 9 || cp === 10 || cp === 13 ||
      (cp >= 0x20 && cp <= 0xd7ff) || (cp >= 0xe000 && cp <= 0xfffd) ||
      (cp >= 0x10000 && cp <= 0x10ffff) ? ch : '\ufffd';
  }).join('');
}
export function xmlAttr(value) {
  return xmlText(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
export function xmlComment(value) {
  // XML forbids any pair of adjacent hyphens in a comment, including a
  // longer run such as three hyphens. Never alter the engraved design.
  return xmlText(value).replace(/-{2,}/g, '-').replace(/-$/, '- ');
}

export function safeFilePart(value, { maxChars = Infinity, dashSpaces = false, fallback = 'laser' } = {}) {
  const invalid = dashSpaces ? /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069\\/:*?"<>|\s]+/g :
    /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069\\/:*?"<>|]/g;
  let name = String(value ?? '').replace(invalid, '-');
  name = xmlText(name).normalize('NFC');
  // Do not split a supplementary Unicode character halfway. The old
  // UTF-16 slice could make the ZIP manifest differ from its actual entry.
  if (Number.isFinite(maxChars)) name = Array.from(name).slice(0, maxChars).join('');
  name = name.replace(/[. ]+$/, '');
  if (!name || name === '.' || name === '..') name = fallback;
  if (/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name)) name = 'laser-' + name;
  return name;
}

// The first sheet keeps the familiar operation IDs. Combined SVG layouts
// require distinct IDs for the other sheets; the operation colors/paths do
// not change, and separate-sheet exports still keep the original layer IDs.
export function sheetOperationIds(body, index) {
  return index > 0 ? body.replace(/(\s)id="(engrave|score|cut)"/g, (_, sp, id) => `${sp}id="${id}-sheet-${index + 1}"`) : body;
}
