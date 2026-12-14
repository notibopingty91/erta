import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {decode} from '../circuit.mjs';
const read=name=>readFileSync(new URL('../data/full/'+name,import.meta.url));
const report=JSON.parse(read('report.json'));
function checked(name){
  const buf=read(name);
  assert.equal(createHash('sha256').update(buf).digest('hex'),report.hashes[name]);
  return buf;
}
const bytes=gunzipSync(Buffer.concat(report.parts.map(checked)));
const meta=JSON.parse(gunzipSync(checked('cells.json.gz')));
assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.sha256);
export const net=decode(meta,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
assert.equal(net.n,report.neurons);
assert.equal(net.to.length,report.pairs);
assert.equal(net.weights.reduce((x,y)=>x+y,0),report.synapses);
