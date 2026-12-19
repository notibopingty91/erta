import {Circuit} from '../circuit.mjs';
import {rustEngine} from '../rust-engine.mjs';
import {net} from './network.mjs';
import assert from 'node:assert/strict';
for(const size of [7140,net.n/2,net.n]){
  const c=new Circuit(net,false,process.env.ERTA_RUST?rustEngine(net):null);c.resize(size);
  const play=id=>{
    c.stimulate(id);
    const r=c.advance(800);
    assert.ok(r.hz[0]>0 && r.dn>0);
    const active=c.groups.KC.filter(i=>c.spikes[i]>0).length/c.groups.KC.length;

    assert.ok(active>=.05&&active<=.1);
    return r.result.index;
  };
  const training=[];
  for(let i=0;i<5;i++){
    training.push(play(0));
    c.advance(1200);
    c.reward();
    c.advance(350);
    for(const group of ['sugar','PAM'])assert.ok(c.groups[group].some(i=>c.spikes[i]));
    c.advance(7650);
  }
  assert.equal(c.now,50000);
  const probe=id=>{const x=play(id); c.advance(3200);return x};
  const b=probe(1),a=probe(0),extinction=Array.from({length:6},()=>probe(0));
  console.log(size,a,b,extinction);
  assert.ok(a>b+5 && a>training[0]+5);
  assert.ok(extinction.at(-1)<a-5);
  // Recondition so that reset is tested independently of extinction.
  play(0);c.advance(1200);c.reward();c.advance(8000);
  const beforeReset=probe(0);
  c.clear();
  assert.ok(c.gain.every(v=>v===1));
  const reset=probe(0);
  console.log({neurons:c.n,training,a,b,extinction,beforeReset,reset});
  assert.ok(reset<beforeReset-1 && Math.abs(reset-training[0])<1);
}
