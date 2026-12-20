import assert from 'node:assert/strict';
import {Optic} from '../optic.mjs';
import {Circuit} from '../circuit.mjs';
import {rustEngine} from '../rust-engine.mjs';
import {net} from './network.mjs';
const detector=new Optic();
let revision=0;
const rgb=[[255,0,0],[0,255,0],[0,0,255]];
function frame(paint,alpha=254){
  const image=new Uint8Array(14400);
  for(let y=0;y<60;y++)for(let x=0;x<60;x++){
    const i=4*(x+y*60);
    image.set(paint(x,y),i);image[i+3]=alpha;
  }
  detector.begin('screen',++revision);
  for(let eye=0;eye<2;eye++)detector.eye(eye,image);
  const s=detector.finish();
  return {...s,dirs:Array.from(s.dirs)};
}
const gray=()=>[95,95,95],black=()=>[0,0,0],white=()=>[255,255,255];
frame(gray);assert.equal(frame(gray).optic,0);
const blink=frame(white);
assert(blink.flicker>.8&&blink.motion===0&&!blink.loom);
frame(black,255);assert.equal(frame(white,255).optic,0,'opaque occluder');
const bars=d=>x=>rgb[Math.floor((x+60-d)/10)%3];
frame(bars(0));
const move=frame(bars(6));
assert(move.motion>.8&&move.color>.8&&move.optic>90);
assert(move.dirs[0]&&move.dirs[1]&&move.dirs[4]&&move.dirs[5]);
assert.equal(frame(bars(6)).optic,0);
const square=k=>(x,y)=>Math.abs(x-30)<k&&Math.abs(y-30)<k?white():black();
frame(square(7));const grow=frame(square(12));
assert(grow.loom>.35,'expansion '+grow.loom);
assert(frame(square(7)).loom<.1);
console.log({move,blink,grow});
for(const size of [7140,9140,82303,net.n]){
  const c=new Circuit(net,false,rustEngine(net));
  c.resize(size);
  const {groups}=c.vision;
  assert.equal(groups.LPLC2.length,185);
  assert.equal(groups.LC4.length,126);assert.equal(groups.LC11.length,143);
  assert.deepEqual(['a','b','c','d'].flatMap(x=>[groups['T4'+x].length,groups['T5'+x].length]),
   [1684,1664,1690,1715,1778,1720,1709,1620]);
  const step=(s,ms=400)=>{
    c.input={visual:s?.optic||0,retinal:s,drug:0};
    return c.advance(ms);
  };
  const rest=step(null),r=step(move);
  assert.equal(rest.hz[1],0);
  assert(r.hz[1]>5&&r.dn>rest.dn&&r.hz[3]>rest.hz[3]);
  const spikes=type=>groups[type].reduce((v,i)=>v+(i<size?c.spikes[i]:0),0);
  if(size>9140){
    for(const type of ['T4a','T4b','T5a','T5b','LC4','LC11'])assert(spikes(type)>0,type);
  }else assert(c.vision.proxy&&spikes('LPLC2')>0);
  const rush=step(grow);
  assert(spikes('LPLC2')>0&&rush.giant>0);
  step(null,1200);assert(step(null).hz[1]<2);
  console.log(size,'Vision',r.hz[1],'DN',r.dn,'moteurs',r.hz[3],'DNp01 expansion',rush.giant);
}
