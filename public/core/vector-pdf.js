// Printable vector-only drawing layout from the same millimetre paths used by
// geometry exports. PDF coordinates are points, with y up; the drawing data
// remains in mm with y down. No machine settings, raster images, scripts,
// metadata from user text, or external resources are written.
export const PT_PER_MM = 72 / 25.4;
const MAX_PAGE_MM = 5080; // traditional PDF page limit: 14400 points
const MAX_PAGES = 256, MAX_POINTS = 500_000;
const n = v => {
  if (!Number.isFinite(v)) throw new Error('Invalid vector PDF geometry');
  return String(+v.toFixed(6));
};
const validSize = v => Number.isFinite(v) && v > 0 && v <= MAX_PAGE_MM;
function drawing(job, budget) {
  if (!job || !validSize(job.W) || !validSize(job.H) || job.raster) throw new Error('Vector PDF needs a bounded drawing without a photo');
  const layers = [job.eng || [], job.score || [], job.cut || []];
  if (layers.some(l => !Array.isArray(l)) || !layers.some(l => l.length)) throw new Error('No vector geometry to save');
  const parts = [
    'q', `${PT_PER_MM.toFixed(10)} 0 0 -${PT_PER_MM.toFixed(10)} 0 ${n(job.H * PT_PER_MM)} cm`,
    '0.1 w', '1 J', '1 j',
  ];
  function subpath(r, fill) {
    if (!r || !Array.isArray(r.pts) || r.pts.length < (fill ? 3 : 2) || (fill && !r.closed)) throw new Error('Invalid vector PDF path');
    budget.n += r.pts.length;
    if (budget.n > MAX_POINTS) throw new Error('PDF contains too many vector points');
    for (let i = 0; i < r.pts.length; i++) {
      const pt = r.pts[i];
      if (!Array.isArray(pt) || pt.length !== 2 || pt.some(v => !Number.isFinite(v) || Math.abs(v) > MAX_PAGE_MM * 2)) throw new Error('Invalid vector PDF coordinate');
      parts.push(`${n(pt[0])} ${n(pt[1])} ${i ? 'l' : 'm'}`);
    }
    if (r.closed) parts.push('h');
  }
  if (layers[0].length) {
    parts.push('0 0 0 rg');
    for (const r of layers[0]) subpath(r, true);
    parts.push(job.engRule === 'nonzero' ? 'f' : 'f*');
  }
  for (const [i, color] of [[1,'0 0 1 RG'],[2,'1 0 0 RG']]) {
    if (!layers[i].length) continue;
    parts.push(color);
    for (const r of layers[i]) { subpath(r, false); parts.push('S'); }
  }
  parts.push('Q');
  return parts.join('\n') + '\n';
}

export function vectorPDF(jobs) {
  if (!Array.isArray(jobs) || !jobs.length || jobs.length > MAX_PAGES) throw new Error('Invalid number of PDF sheets');
  const budget = {n:0};
  const streams = jobs.map(job => drawing(job, budget));
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${jobs.length} /Kids [${jobs.map((_,i)=>3+i*2+' 0 R').join(' ')}] >>`,
  ];
  jobs.forEach((job,i)=>{
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(job.W*PT_PER_MM)} ${n(job.H*PT_PER_MM)}] /Resources << >> /Contents ${4+i*2} 0 R >>`);
    const s = streams[i];
    objects.push(`<< /Length ${s.length} >>\nstream\n${s}endstream`);
  });
  // Content and PDF syntax use only ASCII, so JS string lengths are exact
  // UTF-8 byte offsets. This yields a standard cross-reference table.
  const chunks = ['%PDF-1.4\n'];
  const offsets = [0]; let length = chunks[0].length;
  objects.forEach((obj,i)=>{
    offsets.push(length);
    const chunk = `${i+1} 0 obj\n${obj}\nendobj\n`;
    chunks.push(chunk); length += chunk.length;
  });
  chunks.push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const o of offsets.slice(1)) chunks.push(String(o).padStart(10,'0')+' 00000 n \n');
  chunks.push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`);
  return chunks.join('');
}
