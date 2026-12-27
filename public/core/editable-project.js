// Versioned, local-only editable settings. No SVG paths, executable markup,
// uploaded pictures, URL inputs, machine commands, credentials or hidden app state.
export const EDITABLE_FORMAT = 'lasercutsvg-editable';
export const EDITABLE_VERSION = 1;
export const MAX_EDITABLE_BYTES = 128 * 1024;
const MODES = new Set(['engrave', 'cutout', 'stencil', 'score', 'layered', 'photo']);
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const exact = (v, keys) => record(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const safeString = (v, limit) => typeof v === 'string' && v.length <= limit && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
const fail = () => { throw new Error('Invalid editable project file.'); };
export function validateEditableProject(data, schemaFor, isFont) {
  if (!exact(data, ['format', 'version', 'source', 'mode', 'settings', 'lines'])) fail();
  if (data.format !== EDITABLE_FORMAT || data.version !== EDITABLE_VERSION) throw new Error('Unsupported editable project format or version.');
  if (!['text', 'project'].includes(data.source) || !MODES.has(data.mode) || (data.source === 'text' && data.mode === 'photo')) fail();
  if (!record(data.settings) || !Array.isArray(data.lines)) fail();
  const schema = schemaFor(data.source, data.settings);
  if (!(schema instanceof Map) || !exact(data.settings, [...schema.keys()])) fail();
  let totalText = 0;
  for (const [key, spec] of schema) {
    const value = data.settings[key];
    if (spec.kind === 'checkbox') { if (typeof value !== 'boolean') fail(); }
    else if (spec.kind === 'select') { if (!safeString(value, 100) || !spec.accept(value)) fail(); }
    else if (spec.kind === 'number') {
      if (!safeString(value, 24) || !/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) fail();
      const n = Number(value);
      if (!Number.isFinite(n) || n < spec.min || n > spec.max || (spec.step && Math.abs((n - spec.min) / spec.step - Math.round((n - spec.min) / spec.step)) > 1e-7)) fail();
    } else if (spec.kind === 'text') {
      if (!safeString(value, spec.max || 300) || /[<>]/.test(value)) fail();
      totalText += value.length;
    } else fail();
  }
  const rows = Number(data.settings.cpRows), cols = Number(data.settings.cpCols);
  if (totalText > 2000 || !['', 'one'].includes(data.settings.pieceMode) || !Number.isInteger(rows) || !Number.isInteger(cols) || rows * cols > 100) fail();
  if (data.source === 'project' && data.lines.length) fail();
  if (data.lines.length > 12) fail();
  let lineText = 0;
  for (const line of data.lines) {
    if (!exact(line, ['text', 'font', 'size']) || (!safeString(line.text, 160) || /[<>]/.test(line.text)) || !safeString(line.font, 100) || !isFont(line.font) || typeof line.size !== 'number' || !Number.isFinite(line.size) || line.size < 10 || line.size > 300) fail();
    lineText += line.text.length;
  }
  if (lineText > 500 || (data.source === 'text' && !data.lines.some(l => l.text.trim()) && !data.settings.motif)) fail();
  return data;
}
export function decodeEditableProject(text, schemaFor, isFont) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > MAX_EDITABLE_BYTES) throw new Error('Editable project file is too large.');
  let data;
  try { data = JSON.parse(text); } catch { fail(); }
  return validateEditableProject(data, schemaFor, isFont);
}
export function encodeEditableProject(data, schemaFor, isFont) {
  validateEditableProject(data, schemaFor, isFont);
  const text = JSON.stringify(data, null, 2) + '\n';
  if (new TextEncoder().encode(text).byteLength > MAX_EDITABLE_BYTES) throw new Error('Editable project file is too large.');
  return text;
}
