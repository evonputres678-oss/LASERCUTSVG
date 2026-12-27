// Verify that imported drawings are self-contained, static SVG documents.
// DOMParser is used only with XML; the app never inserts the source document
// into its HTML. Raw originals may be downloaded again, so reject active or
// linked content before keeping a file instead of relying on image sandboxing.
export const SVG_NS = 'http://www.w3.org/2000/svg';
export const MAX_SVG_BYTES = 20 * 1024 * 1024;
const MAX_XML_ELEMENTS = 100_000;
const active = new Set(['script', 'foreignObject', 'animate', 'animateMotion', 'animateTransform', 'set']);
const cssAttrs = new Set(['style', 'fill', 'stroke', 'clip-path', 'mask', 'filter', 'marker', 'marker-start', 'marker-mid', 'marker-end', 'cursor', 'color-profile']);
const externalError = () => new Error('This SVG references outside content. Embed the images or export a self-contained SVG first.');
const activeError = () => new Error('This SVG contains interactive content. Export a plain SVG or PNG first.');
const rasterData = v => /^data:image\/(?:png|jpeg|gif|webp|bmp);base64,[a-z0-9+/=\s]+$/i.test(v);
const localRef = v => /^#[^\s<>]+$/.test(v);
const isLink = (name, v) => localRef(v) || ((name === 'image' || name === 'feImage') && rasterData(v));

function checkCss(value) {
  // CSS escapes can hide a URL/import token. Static drawing CSS does not need
  // escaped resource names; refuse ambiguous CSS instead of decoding it.
  const s = String(value).replace(/\/\*[\s\S]*?\*\//g, '');
  if (/\\|@\s*import\b|(?:image(?:-set)?|cross-fade|paint)\s*\(/i.test(s)) throw externalError();
  for (const m of s.matchAll(/url\s*\(\s*([^)]*)\)/gi)) {
    let url = m[1].trim();
    if ((url[0] === '"' || url[0] === "'") && url.at(-1) === url[0]) url = url.slice(1, -1).trim();
    if (!localRef(url) && !rasterData(url)) throw externalError();
  }
}

// Legacy editors emit the standard external SVG DTD declaration. Remove a
// simple declaration (no declarations/entities inside) before XML parsing.
// Internal subsets, arbitrary declarations and stylesheet PIs aren't required
// for vector geometry and must not reach the parser.
function stripPreamble(raw) {
  let s = raw.replace(/^\uFEFF/, '');
  s = s.replace(/<!DOCTYPE\s+svg(?:\s+(?:PUBLIC\s+(?:"[^"]*"|'[^']*')\s+(?:"[^"]*"|'[^']*')|SYSTEM\s+(?:"[^"]*"|'[^']*')))?\s*>/i, '');
  if (/<!DOCTYPE\b|<!ENTITY\b|<\?xml-stylesheet\b/i.test(s)) throw externalError();
  return s;
}

export function parseSafeSVG(text) {
  const raw = String(text);
  if (raw.length > MAX_SVG_BYTES) throw new Error('This SVG file is over 20 MB. Simplify or split it first.');
  let source = stripPreamble(raw);
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml'), root = doc.documentElement;
  if (!root || root.localName !== 'svg' || (root.namespaceURI && root.namespaceURI !== SVG_NS) || doc.getElementsByTagName('parsererror').length) throw new Error('This does not look like an SVG file.');
  const elements = doc.getElementsByTagName('*');
  if (elements.length > MAX_XML_ELEMENTS) throw new Error('This SVG has too many elements. Simplify or split it first.');
  for (const el of elements) {
    // Check every element including metadata wrappers (a namespace switch
    // must not create a path to active/linked content).
    const name = el.localName;
    if (active.has(name)) throw activeError();
    for (const attr of el.attributes) {
      const k = attr.localName, v = attr.value.trim();
      if (/^on/i.test(k) && !attr.namespaceURI) throw activeError();
      if (k === 'base' && attr.namespaceURI === 'http://www.w3.org/XML/1998/namespace' && v) throw externalError();
      if ((k === 'href' || k === 'src') && v && !isLink(name, v)) throw externalError();
      if (cssAttrs.has(k)) checkCss(v);
    }
    if (name === 'style') checkCss(el.textContent || '');
  }
  // Some hand-written SVGs omit the namespace; retain shape-reader support,
  // and give the image decoder a proper SVG namespace in the saved copy.
  if (!root.namespaceURI) {
    const preamble = /^(?:\s+|<\?[^?]*\?>|<!--[\s\S]*?-->)*<svg(?=\s|\/?>)/.exec(source);
    if (preamble) {
      const i = preamble[0].length;
      if (root.hasAttribute('xmlns')) {
        // Replace an explicit empty namespace, not another occurrence in a
        // comment or descendant's attribute.
        const tail = source.slice(i), end = /^(?:[^>"']|"[^"]*"|'[^']*')*>/.exec(tail);
        if (end) source = source.slice(0, i) + end[0].replace(/\s+xmlns\s*=\s*(?:""|'')/, ' xmlns="' + SVG_NS + '"') + tail.slice(end[0].length);
      } else source = source.slice(0, i) + ' xmlns="' + SVG_NS + '"' + source.slice(i);
    }
  }
  return { doc, root, source };
}
