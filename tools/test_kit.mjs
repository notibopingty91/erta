import assert from 'node:assert/strict';
import {Inventory} from '../inventory.mjs';
let hand='',active='',stopped=0;
const rack=new Inventory(()=>{active='';stopped++});
for(const id of ['snap','probe','bitter','feather']){
  rack.add({id,take(){hand=id},use(){active=hand},put(){assert.equal(active,'');hand=''}});
  rack.select(id);assert.equal(hand,id);rack.use();assert.equal(active,id);
}
rack.stow();rack.use();
assert.equal(hand,'');assert.equal(active,'');assert.equal(stopped,4);
assert.throws(()=>rack.select('missing'));
console.log('Inventory OK');
import {Signals} from '../signals.mjs';
import {net} from './network.mjs';
import {Circuit} from '../circuit.mjs';
for(const size of [7140,9140,net.n]){
  const c=new Circuit(net);c.resize(size);
  const s=new Signals(c);
  c.advance(600);
  s.command({op:'snap',power:.8,epoch:1});
  const r=c.advance(50),a=s.read();
  assert.equal(a.n,114);assert.ok(a.count&&r.hz[0]>0);
  assert.ok(a.hot.every(([id])=>c.groups.auditory.some(i=>net.get('bodyId',i)===id)));
  console.log(size,'auditory',a.count,'spikes',a.total,'wing',r.wing,'leg',r.leg);
  s.command({op:'stop'});assert.equal(c.instrument,null);assert.equal(s.read(),undefined);
}
