import assert from 'node:assert/strict';
import {Activity} from '../activity.js';
const state=new Activity();
let input,count=0;
state.worker={postMessage(m){input=m.input;count++}};
state.n=7140;
state.sample={hz:[0,0,0,0,0],wing:0,leg:0,mouth:0};
const sound={level:.16,bass:.14,peak:.11};
for(let i=1;i<=200;i++){
  state.observeMotor(0,.05);
  state.tick(i*.05,.05,{level:0,bass:0,peak:0},false);
}
assert.equal(state.dead,false,'mort au repos');
state.lowered=true;
state.tick(11,.05,sound,true);
assert.ok(Math.abs(input.audio-.2149)<1e-6&&input.visual>=15);
state.effect=0;state.started=11;
for(let i=1;i<=180;i++){
  state.observeMotor(0,.05);
  state.tick(11+i*.05,.05,sound,true);
}
assert(state.dead);
const previous=count;
state.tick(21,.05,sound,true);
assert.ok(count>previous);
state.cancel();
assert(!state.dead&&!state.dying);
console.log('repos, reprise, calmant, entrées et réanimation OK');
