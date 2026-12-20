import {net} from './network.mjs';
import {Circuit} from '../circuit.mjs';
import {rustEngine} from '../rust-engine.mjs';
const c=new Circuit(net,false,rustEngine(net));
for(const visual of [0,15,45,75,90,100,125,150]){
c.input={drug:0,visual,audio:.25};
let rows=[];
for(let j=0;j<20;j++){const r=c.advance(50);rows.push([r.hz[1],r.dn,r.giant,r.hz[3]])}
console.log(visual,rows[0].map((_,i)=>(rows.reduce((s,v)=>s+v[i],0)/rows.length).toFixed(2)),rows.map(r=>r[0].toFixed(1)).join(' '));
}
