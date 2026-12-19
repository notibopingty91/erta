import assert from 'node:assert/strict';
import {Circuit} from '../circuit.mjs';
import {net} from './network.mjs';
import {Activity} from '../activity.js';
import {floor} from '../motion.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const read=path=>readFileSync(new URL('../data/'+path,import.meta.url));
const report=JSON.parse(read('full/report.json'));
const small=JSON.parse(gunzipSync(read('malecns-subset/cells.json.gz')));
const {get,n,ptr,to,weights}=net;
const ids=new Set(),sides=new Set(),groups={},degree=new Uint32Array(n);
const incoming=new Uint32Array(n),outgoing=new Uint32Array(n);
let maxWeight=0;
for(let i=0;i<n;i++){
  const id=get('bodyId',i),role=get('role',i);
  assert(Number.isSafeInteger(id)&&id>0&&!ids.has(id));ids.add(id);
  assert.equal(typeof get('type',i),'string');sides.add(get('somaSide',i));
  groups[role]=(groups[role]||0)+1;
  if(i<9140){
    assert.equal(small.rows[i][0],id);
    assert.equal(small.rows[i][1],get('type',i));
    assert.equal(role==='relay',i>=7140);
  }else assert.equal(role,'other');
  for(let j=ptr[i];j<ptr[i+1];j++){
    const b=to[j],w=weights[j];
    assert(b<n&&w>=5&&(j===ptr[i]||to[j-1]<b));
    maxWeight=Math.max(maxWeight,w);degree[i]++;degree[b]++;
    if(i<7140)incoming[b]=Math.max(incoming[b],w);
    if(b<7140)outgoing[i]=Math.max(outgoing[i],w);
  }
}
for(const [role,g] of Object.entries(report.groups))assert(g.count>0&&groups[role]===g.count);
const score=i=>Math.min(incoming[i],outgoing[i]);
for(let i=9141;i<n;i++){
  const delta=score(i-1)-score(i);
  assert(delta>0||delta===0&&(degree[i-1]>degree[i]||degree[i-1]===degree[i]&&get('bodyId',i-1)<get('bodyId',i)));
}
console.log('CSR',n,to.length,maxWeight,[...sides]);
for(const size of [7140,82303,n]){
  let first;
  for(let pass=0;pass<2;pass++){
    const c=new Circuit(net);c.resize(size);
    c.input={audio:1,visual:150,free:true,dust:true,drug:-1};
    assert(c.sign.every(v=>v>=-1&&v<=1));
    let peak=0;
    const start=performance.now(),rates=[];
    for(let i=0;i<20;i++){
      const r=c.advance(50);rates.push(r.hz);
      for(const field of [c.v,c.g])for(let j=0;j<size;j++)peak=Math.max(peak,Math.abs(field[j]));
    }
    assert.equal(c.now,1000);assert(Number.isFinite(peak));
    assert(c.gain.every(v=>v>=0&&v<=1));
    if(pass)assert.deepEqual(rates,first);
    first=rates;
    console.log(size,'ms with scans',Math.round(performance.now()-start),'peak',peak);
  }
}
// Simulate four hours of control transitions with seeded worker samples.
let seed=48;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const a=new Activity();
let sent=0;
a.worker={postMessage(m){
  if(m.type==='input'){sent++;assert(Number.isFinite(m.input.audio)&&Number.isFinite(m.input.visual))}
}};
a.n=7140;
for(let i=1;i<=288000;i++){
  const t=i*.05;
  if(i%80===0){
    switch(Math.floor(random()*9)){
      case 0:a.toggleFree(t);break;
      case 1:case 2:a.select(random()<.5?0:1);a.touch(t);break;
      case 3:a.cancel();break;
      case 4:a.lowered=!a.lowered;break;
      case 5:if(!a.free)a.speakers=!a.speakers;break;
      case 6:a.fed=performance.now()+50;break;
      case 7:a.threat=performance.now()+50;break;
      case 8:a.n=[7140,82303,n][i%3];break;
    }
  }
  const motion=a.effect===0?0:random()*5;
  a.observeMotor(motion,.05);
  a.sample={hz:[1,2,3,motion,4],wing:random()*8,leg:motion,touch:1,mouth:1};
  a.takeoff=random()<.01;
  a.tick(t,.05,{level:random(),bass:random(),peak:random()},true);
  const {x,y,z}=a.motion;
  assert(Math.abs(x)<=4.69&&Math.abs(z)<=3.84&&y>=floor(x,z)-1e-7&&y<=3.88);
  assert([...a.channels,...Object.values(a.flight),a.phase,a.sleep,a.jerk].every(Number.isFinite));
  assert.equal(sent,i);
}
console.log('4h fuzz',sent);
