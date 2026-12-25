import assert from 'node:assert/strict';
import {Activity} from '../activity.js';
import {Circuit} from '../circuit.mjs';
import {rustEngine} from '../rust-engine.mjs';
import {net} from './network.mjs';

const state=new Activity();
let input;
const silence={level:0,bass:0,peak:0};
state.n=7140;
state.worker={postMessage(m){if(m.type==='input')input=m.input}};
function step(t,sound=silence){
  state.tick(t,.05,sound,false);
  return input.stimulant;
}
state.select(2);
assert.equal(step(1),0);
state.select(2);
assert.equal(state.held,-1);
state.select(2);state.touch(2);
assert.equal(state.held,-1);
assert.equal(state.effect,2);
assert.equal(step(2),0);
assert.equal(step(3.5),.5);
assert.equal(step(5),1);
assert.equal(input.drug,0);
const full={...input};
assert.equal(step(64.5),.5);
assert.equal(step(66),0);
assert.equal(state.effect,-1);
state.select(2);state.touch(70);
assert.equal(step(74),1);
state.select(0);state.touch(75);
assert.equal(step(79),0);
assert.equal(input.drug,2.4);
state.select(1);state.touch(80);
assert.equal(step(84),0);
assert.equal(input.drug,-1);
state.select(2);state.touch(85);
assert.equal(step(89),1);
state.cancel();
assert.equal(step(90),0);
assert.equal(state.remaining,0);
assert.equal(input.drug,0);
const stopped={...input};
for(const size of [7140,82303,net.n]){
  for(const rust of [false,true]){
    const c=new Circuit(net,false,rust?rustEngine(net):null);
    c.resize(size);
    c.input=stopped;
    assert.equal(c.advance(1350).hz[3],0);
    c.input=full;
    const on=c.advance(1350);
    assert(on.leg>4&&on.wing>0&&on.hz[3]>3);
    assert.equal(on.hz[0],0);
    c.input=stopped;
    c.advance(1350);
    const off=c.advance(1350);
    assert.equal(off.leg,0);
    assert.equal(off.hz[3],0);
    c.input={...full,audio:.3};
    const sound=c.advance(1350);
    assert(sound.leg>on.leg);
    console.log(rust?'Rust':'JS',size,'motricité',on.hz[3],'arrêt',off.hz[3],'pattes avec son',sound.leg);
  }
}
