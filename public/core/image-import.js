// Browser-side preflight for user-selected local pictures and drawing files.
// Vector conversion and native image decoding happen only after size checks.
// Keep the preflight budget lightweight so the drawing readers remain lazy.
export const MAX_VECTOR_BYTES = 20 * 1024 * 1024;

export const MAX_IMAGE_BYTES = 32 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 64_000_000;
const MAX_IMAGE_EDGE = 16384;
export const isSVGFile = file => /svg/i.test(file?.type || '') || /\.svg$/i.test(file?.name || '');

export function checkFileSize(file, vector = false) {
  if (!file || !Number.isFinite(file.size) || file.size <= 0) throw new Error('This file is empty or could not be opened.');
  if (file.size > (vector ? MAX_VECTOR_BYTES : MAX_IMAGE_BYTES)) throw new Error(vector
    ? 'This vector file is over 20 MB. Simplify or split it first.'
    : 'This picture is over 32 MB. Resize it first.');
}

export function checkImageDimensions(width, height) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error('This picture has invalid dimensions.');
  if (width > MAX_IMAGE_EDGE || height > MAX_IMAGE_EDGE || width * height > MAX_IMAGE_PIXELS)
    throw new Error('This picture is too large. Resize it to at most 16,384 pixels per side and under 64 million pixels.');
}

// Detect even a mislabeled SVG before constructing an object URL. Raster
// formats have binary signatures; an XML/HTML-looking text image must pass
// the SVG validator. PNG dimensions are available in the header, so reject
// oversized PNGs before asking the browser to allocate decoded pixels.
export async function inspectPictureFile(file) {
  if (isSVGFile(file)) { checkFileSize(file, true); return { svg: true }; }
  checkFileSize(file);
  const header = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  if (header.length >= 24 && [137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v) && [73,72,68,82].every((v,i)=>header[i+12]===v)) {
    const d = new DataView(header.buffer,header.byteOffset,header.byteLength);
    checkImageDimensions(d.getUint32(16),d.getUint32(20));
  }
  const startsText = /^\s*</.test(new TextDecoder().decode(header).replace(/^\uFEFF/,''));
  if (startsText) checkFileSize(file,true);
  return { svg: startsText };
}

// Explicit SVG display dimensions are known without rasterizing the document.
// A viewBox alone does not allocate pixels; native defaults still get checked
// after decoding. Absolute SVG/CSS units use 96 px per inch.
export function checkSVGImageSize(root) {
  const scale = { '':1, px:1, in:96, cm:96/2.54, mm:96/25.4, pt:96/72, pc:16, q:96/101.6 };
  const dimension = key => {
    const v = root.getAttribute(key);
    if (v == null || v === '') return null;
    const m = /^\s*([-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?)\s*([a-z]*)\s*$/i.exec(v);
    if (!m || !(m[2].toLowerCase() in scale)) return null;
    return Number(m[1]) * scale[m[2].toLowerCase()];
  };
  const width = dimension('width'), height = dimension('height');
  // If just one dimension is absolute, still enforce the edge limit.
  if (width != null || height != null) checkImageDimensions(width ?? 1, height ?? 1);
}
