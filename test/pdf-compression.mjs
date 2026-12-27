// Regression for PDF ASCII85Decode/FlateDecode filter chains. Independent
// ReportLab fixtures are checked in under samples; regenerate via the
// optional Python generator (ReportLab + PyMuPDF).
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { decodePDFASCII85, ASCII85LimitError } from '../public/core/pdf-ascii85.js';
import { importPDFVector } from '../public/core/importers.js';

const limit = 32 * 1024 * 1024;
const bytes = text => Buffer.from(text, 'latin1');
const decode = (text, max = 1000) => Buffer.from(decodePDFASCII85(bytes(text), max));
// These values were independently generated with Python base64.a85encode.
// Test every valid final tuple length, unsigned max value and z shorthand.
for (const [hex, encoded] of [
  ['', '~>'], ['ff', 'rr~>'], ['ffff', 's8N~>'], ['ffffff', 's8W*~>'],
  ['ffffffff', 's8W-!~>'], ['00000000', 'z~>'],
  ['0000000001020304deadbeefff', 'z!<N?+hQ=N\\rr~>'],
  ['000102030405060708090a0b0c0d0e0f', '!!*-\'"9eu7#RLhG$k3[W~>'],
]) assert.deepEqual(decode(encoded), Buffer.from(hex, 'hex'), hex);
assert.deepEqual(decode(' \t\r\n\f\0z \n rr~>\r\n'), Buffer.from('00000000ff', 'hex'));
for (const invalid of ['!', '!!!!!', '!~>', '!z~>', 'uuuuu~>', 'uu~>', 'v~>', 'y~>', '~x', '~ >', 'z~>junk', '<~z~>', 'z\x0b~>']) {
  assert.throws(() => decode(invalid), /Malformed PDF ASCII85/, JSON.stringify(invalid));
}
assert.throws(() => decode('z~>', 3), ASCII85LimitError);
assert.equal(decode('z~>', 4).length, 4);
assert.equal(decode('~>', 0).length, 0);

// Generate synthetic nested filters independently of decoder implementation.
function a85(input) {
  let s = '';
  for (let i=0; i<input.length; i+=4) {
    const n = Math.min(4,input.length-i);
    let v = 0;
    for (let j=0;j<4;j++) v = v*256 + (j<n?input[i+j]:0);
    if (n===4 && v===0) { s+='z'; continue; }
    const digits = new Array(5);
    for (let j=4;j>=0;j--) { digits[j] = String.fromCharCode(33+v%85); v=Math.floor(v/85); }
    s+=digits.slice(0,n+1).join('');
  }
  return bytes(s+'~>');
}
const content = bytes('0 0 10 10 re S\n20 10 5 15 re S\n');
function pdf(stream, filter) {
  return Buffer.concat([
    bytes('%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >> endobj\n4 0 obj << /Length '+stream.length+' /Filter '+filter+' >>\nstream\n'),
    stream, bytes('\nendstream\nendobj\n')
  ]);
}
const near = (a,b) => assert.ok(Math.abs(a-b)<.005,a+' != '+b);
const mm = 25.4/72;
for (const [stream, filter] of [
  [a85(content), '/ASCII85Decode'],
  [a85(deflateSync(content)), '[/ASCII85Decode /FlateDecode]'],
  [a85(deflateSync(content)), '[/A85 /Fl]'],
  [deflateSync(a85(content)), '[/FlateDecode /ASCII85Decode]'],
]) {
  const p = await importPDFVector(pdf(stream,filter));
  assert.equal(p.closedCount,2);assert.equal(p.openCount,0);
  near(p.w,25*mm);near(p.h,25*mm);
}
for (const malformed of ['!~>', '!z~>', 'uuuuu~>', '!!!!!', 'z~>bad']) {
  await assert.rejects(importPDFVector(pdf(bytes(malformed),'/ASCII85Decode')), /Malformed PDF ASCII85/);
}
await assert.rejects(importPDFVector(pdf(a85(content),'[/A85 null]')), /Malformed PDF filter chain/);
await assert.rejects(importPDFVector(pdf(a85(content),'[/A85 /DCTDecode]')), /compression/);
await assert.rejects(importPDFVector(pdf(bytes('~>'),'['+Array(9).fill('/A85').join(' ')+']')), /too complex/);

// Even well-formed ASCII85 may contain a truncated, corrupted or
// extra-data zlib stream. The new chain must not use lenient raw fallback.
const zipped = deflateSync(content);
const corrupt = Buffer.from(zipped);corrupt[corrupt.length-1] ^= 1;
for(const bad of [zipped.subarray(0,zipped.length-1), corrupt, Buffer.concat([zipped,bytes('junk')])]) {
  await assert.rejects(importPDFVector(pdf(a85(bad),'[/ASCII85Decode /FlateDecode]')), /Malformed PDF Flate/);
}

// Bound ASCII85 expansion itself; repeated z is especially compressive.
await assert.rejects(importPDFVector(pdf(bytes('z'.repeat(limit/4+1)+'~>'),'/ASCII85Decode')), /too complex/);
// Bound decompressed output and cumulative intermediate filter outputs.
const huge = Buffer.alloc(limit+1,32);
await assert.rejects(importPDFVector(pdf(a85(deflateSync(huge)),'[/A85 /Fl]')), /too complex/);
const firstStage = bytes('z'.repeat(7*1024*1024)+'~>'); // 7 MiB intermediate -> 28 MiB decoded, 35 MiB cumulative
await assert.rejects(importPDFVector(pdf(deflateSync(firstStage),'[/Fl /A85]')), /too complex/);

// Independently produced compressed PDFs: ordinary vector paths and nested
// ReportLab forms. Expected physical bounds come from PyMuPDF.
const sample = new URL('./samples/',import.meta.url);
const expected = JSON.parse(await readFile(new URL('reportlab-ascii85-expected.json',sample),'utf8'));
for(const [name,e] of Object.entries(expected)) {
  const p = await importPDFVector(await readFile(new URL(name+'.pdf',sample)));
  near(p.w,e.widthMM);near(p.h,e.heightMM);
  assert.equal(p.closedCount,e.closedCount);assert.equal(p.openCount,0);
  assert.doesNotMatch(p.svgText,/NaN|Infinity/);
}
console.log('PASS strict PDF ASCII85 tuples, filter order/aliases, malformed and cumulative expansion limits, independent ReportLab drawing/form geometry');
