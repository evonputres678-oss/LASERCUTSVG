import assert from 'node:assert/strict';
import { vectorPDF, PT_PER_MM } from '../public/core/vector-pdf.js';
import { writeFile } from 'node:fs/promises';
const rect=(x,y,w,h)=>({closed:true,pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
const line={closed:false,pts:[[5,7],[20,13]]};
const page1={W:80,H:50,eng:[rect(10,10,20,20),rect(15,15,10,10)],engRule:'evenodd',score:[line],cut:[rect(2,3,75,43)],raster:null};
const page2={W:33.3,H:72.5,eng:[rect(1,2,12,18)],engRule:'nonzero',score:[],cut:[rect(1,1,30,70)]};
const pdf=vectorPDF([page1,page2]);
assert.ok(pdf.startsWith('%PDF-1.4\n')&&pdf.endsWith('%%EOF\n'));
assert.match(pdf,/\/Count 2 \/Kids \[3 0 R 5 0 R\]/);
assert.match(pdf,/0 0 0 rg[\s\S]*f\*[\s\S]*0 0 1 RG[\s\S]*1 0 0 RG/);
assert.match(pdf,/0 0 0 rg[\s\S]*\nf\n/);
assert.equal(Buffer.byteLength(pdf),pdf.length);
const pages=[...pdf.matchAll(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/g)];
assert.equal(pages.length,2);
for(const [p,j] of [[pages[0],page1],[pages[1],page2]]) {
 assert.ok(Math.abs(+p[1]/PT_PER_MM-j.W)<0.00001);
 assert.ok(Math.abs(+p[2]/PT_PER_MM-j.H)<0.00001);
}
const xref=+pdf.match(/startxref\n(\d+)/)[1];
assert.equal(pdf.slice(xref,xref+4),'xref');
const rows=pdf.slice(xref).split('\n');
assert.equal(rows[1],'0 7');
for(let i=1;i<=6;i++) {
 const offset=+rows[2+i].slice(0,10);
 assert.ok(pdf.slice(offset).startsWith(i+' 0 obj\n'));
}
for (const [,len,content] of pdf.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)endstream/g)) assert.equal(Buffer.byteLength(content),+len);
for(const bad of [[],[{...page1,W:Infinity}],[{...page1,H:0}],[{...page1,W:5081}],[{...page1,raster:{pixels:[0]}}],[{...page1,cut:[{pts:[[0,0],[NaN,2]],closed:false}]}],[{W:20,H:20,cut:[],eng:[],score:[]}],[{...page1,eng:[line]}]]) assert.throws(()=>vectorPDF(bad));
assert.throws(()=>vectorPDF(Array(257).fill(page1)));
assert.throws(()=>vectorPDF([{...page1,cut:[{pts:Array(500001).fill([1,2]),closed:false}]}]));
if (process.env.PDF_FIXTURE) await writeFile(process.env.PDF_FIXTURE,pdf,'ascii');
console.log('PASS vector PDF page sizes, y-axis mapping, path colors/fill, xref byte offsets, stream lengths and malformed/oversized/photo rejection');
