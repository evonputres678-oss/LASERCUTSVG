import assert from 'node:assert/strict';
import { EDITABLE_FORMAT, EDITABLE_VERSION, MAX_EDITABLE_BYTES, encodeEditableProject, decodeEditableProject } from '../public/core/editable-project.js';
const schema = (source, settings) => {
  assert.equal(source, 'text');
  return new Map([
    ['pieceMode',{kind:'select',accept:v=>['','one'].includes(v)}],
    ['cpRows',{kind:'number',min:1,max:30}],['cpCols',{kind:'number',min:1,max:30}],
    ['width',{kind:'number',min:10,max:1000}], ['motif',{kind:'select',accept:v=>['','heart'].includes(v)}],
    ['holeOn',{kind:'checkbox'}], ['extraText',{kind:'text',max:10}],
  ]);
};
const font = value => value==='lobster';
const original = { format:EDITABLE_FORMAT,version:EDITABLE_VERSION,source:'text',mode:'engrave',
  settings:{pieceMode:'',cpRows:'1',cpCols:'1',width:'100',motif:'',holeOn:false,extraText:'a'},
  lines:[{text:'Hello',font:'lobster',size:100}] };
const encoded=encodeEditableProject(original,schema,font);
assert.deepEqual(decodeEditableProject(encoded,schema,font),original);
for (const edit of [
  d=>d.version=2, d=>d.format='SVG', d=>d.source='image', d=>d.mode='photo',
  d=>d.extra=true, d=>d.settings.constructor='bad', d=>delete d.settings.width,
  d=>d.settings.width='Infinity',d=>d.settings.width='1e6',d=>d.settings.width='0',
  d=>d.settings.holeOn='false',d=>d.settings.extraText='<b>',
  d=>d.settings.cpRows='30', // paired below with exceeding 100 copies
  d=>d.settings.cpRows='2.5',
  d=>d.lines[0].font='not-a-font',d=>d.lines[0].size=301,d=>d.lines[0].text='<svg>',
  d=>d.lines[0].unknown=0,
]) {
  const d=structuredClone(original);edit(d);
  if(d.settings.cpRows==='30')d.settings.cpCols='30';
  assert.throws(()=>decodeEditableProject(JSON.stringify(d),schema,font));
}
assert.throws(()=>decodeEditableProject('invalid JSON',schema,font),/Invalid/);
assert.throws(()=>decodeEditableProject('x'.repeat(MAX_EDITABLE_BYTES+1),schema,font),/too large/);
assert.throws(()=>decodeEditableProject('{"format":"lasercutsvg-editable","version":1,"source":"text","mode":"engrave","settings":{"__proto__":{}},"lines":[]}',schema,font));
console.log('PASS versioned editable JSON codec, exact fields, types, bounds and size validation');
