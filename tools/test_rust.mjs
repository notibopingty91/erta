import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {net} from './network.mjs';
import {Circuit,decode} from '../circuit.mjs';
import {Signals} from '../signals.mjs';
import {rustEngine} from '../rust-engine.mjs';

const read=name=>gunzipSync(readFileSync(new URL('../data/malecns-subset/'+name,import.meta.url)));
const light=decode(JSON.parse(read('cells.json.gz')),Uint8Array.from(read('network.csr.gz')).buffer);
for(const graph of [light,net]){
  const js=new Circuit(graph),wasm=new Circuit(graph,false,rustEngine(graph));
  const both=fn=>{fn(js);fn(wasm)};
  both(c=>c.signals=new Signals(c));
  const check=ms=>{
    assert.deepEqual(wasm.advance(ms),js.advance(ms));
    assert.deepEqual(wasm.signals.read(),js.signals.read());
    for(const key of ['v','g','last','spikes','until','gain','count','live','stamp'])
      assert.deepEqual(wasm[key],js[key],key+' differs at '+js.now);
  };
  for(const size of [7140,graph.n>>1,graph.n,7140]){
    both(c=>{c.resize(size);c.input={audio:.7,visual:45,free:true,drug:0}});
    check(150);
    both(c=>c.input.drug=2.4);check(50);
    both(c=>c.input.drug=-1);check(50);
    both(c=>{c.input={drug:0,visual:120,retinal:{motion:.7,flicker:.35,color:.9,loom:.52,
      dirs:[.5,.9,0,.2,0,.1,.3,.2]}}});
    check(50);
    both(c=>{c.input={audio:0,visual:0,drug:0};c.perturb('DNp01','force');
      c.signals.command({op:'electrode',group:'DNp01'});
      c.signals.command({op:'inhibit',power:.6,ms:75})});
    check(50);check(50);
    both(c=>{c.signals.stop();c.perturb('','normal')});
  }
  both(c=>c.stimulate(0));check(800);check(1200);
  both(c=>c.reward());check(350);check(4000);
  assert(wasm.gain.some(x=>x<1));
  both(c=>{c.resize(graph.n);c.stimulate(1)});check(800);
  both(c=>c.clear());check(500);
  console.log('JS = Rust/Wasm',graph.n,wasm.now,'ms');
}
