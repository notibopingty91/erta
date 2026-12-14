import {Motion,floor} from '../motion.mjs';
import {Circuit} from '../circuit.mjs';
import {net} from './network.mjs';
import assert from 'node:assert/strict';
for(const size of [7140,82303,net.n]){
 const c=new Circuit(net);c.resize(size);
 c.input={visual:150,audio:1,drug:0};c.reward();
 const r=c.advance(500);
 console.log(size,r.giant,r.wing,r.mouth);
 assert.ok(r.giant&&r.wing&&r.mouth);
 const m=new Motion(),seen=new Set();
 for(let i=0;i<36000;i++){
   const on=i%480<200;
   m.step(1/60,{...r,giant:on?r.giant:0,leg:3,wing:on?20:0,loom:i%317===0?1:0});
   seen.add(m.mode);
   assert.ok(m.y>=floor(m.x,m.z)&&m.y<=3.88&&Math.abs(m.x)<=4.69&&Math.abs(m.z)<=3.84);
   assert.ok(Math.hypot(m.vx,m.vy,m.vz)<=4.2);
 }
 assert.ok(seen.has('vol')&&seen.has('marche'));console.log([...seen]);
}
