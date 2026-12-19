import {Signals} from './signals.mjs';
import {Circuit,decode} from './circuit.mjs';

async function read(name){
  const res=await fetch('./data/malecns-subset/'+name);
  if(!res.ok)throw Error('HTTP '+res.status);
  const bytes=await res.arrayBuffer();
  // Some static servers already apply Content-Encoding: gzip.
  if(new Uint8Array(bytes)[0]!==31)return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
let c,interval,train=null,deadline,loading=false,paused=false;
let mode='Auto',target=Infinity,readyAt=0,good=0,lastChange=0,blocked=[],busy=0,windowStart=0,loadRatio=0,eligible=false;
const progress=value=>postMessage({type:'progress',value});
async function full(){
  const report=await (await fetch('./data/full/report.json')).json();
  const total=report.csrBytes+report.jsonBytes;
  let loaded=0;
  async function part(name){
    const res=await fetch('./data/full/'+name);
    if(!res.ok)throw Error('HTTP '+res.status);
    const bytes=await res.arrayBuffer();
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==report.hashes[name])throw Error('Intégrité '+name);
    loaded+=bytes.byteLength;progress(loaded/total*.95);
    return bytes;
  }
  const inflate=chunks=>new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const json=await inflate([await part('cells.json.gz')]);
  const raw=await inflate(await Promise.all(report.parts.map(part)));
  return [json,raw];
}
async function load(light){
  let bytes;
  try{if(!light)bytes=await full()}catch(e){postMessage({type:'warning',error:String(e)})}
  const [json,raw]=bytes||await Promise.all([read('cells.json.gz'),read('network.csr.gz')]);
  const meta=JSON.parse(new TextDecoder().decode(json));
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
  if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==meta.sha256)
    throw Error('Empreinte CSR incorrecte');
  const net=decode(meta,raw);
  let engine=null;
  try{
    const {rustEngine}=await import('./rust-engine.mjs');
    engine=rustEngine(net);
  }catch(e){
    postMessage({type:'engineFallback',error:String(e)});
  }
  const next=new Circuit(net,false,engine);
  if(c){
    if(c.edge.length!==next.edge.length)throw Error('Mémoire incompatible');
    for(let i=0;i<c.edge.length;i++){
      if(c.source[i]!==next.source[i]||c.net.to[c.edge[i]]!==net.to[next.edge[i]])
        throw Error('Ordre des connexions apprises incompatible');
      next.gain[next.edge[i]]=c.gain[c.edge[i]];
    }
    next.now=c.now;next.input=c.input;next.last.set(c.last);next.trial=c.trial;next.result=c.result;
    next.sugarEnd=c.sugarEnd;next.punishing=c.punishing;next.mod.set(c.mod);
    next.songEnd=c.songEnd;next.silent.set(c.silent);next.forced=c.forced;
    next.inspect=c.inspect;
  }
  c=next;
  c.signals=new Signals(c,postMessage.bind(self));
  c.resize(mode==='Léger'?9140:Math.min(target,c.net.n));
  readyAt=windowStart=performance.now();busy=0;
  progress(1);
  postMessage({type:'ready',n:c.n,max:c.net.n,engine:engine?'Rust/Wasm':'JavaScript'});
  if(interval)return;
  deadline=performance.now();
  interval=setInterval(pump,10);
}
function stimulate(id){
  c.stimulate(id);
  postMessage({type:'cue',id,step:train?.step});
}
function reward(negative=false){
  c.reward(negative);
  postMessage({type:negative?'punishment':'sugar'});
}
function adapt(fps,lag=false){
  const t=performance.now();
  if(!eligible||mode!=='Auto'||t-readyAt<3000||t-lastChange<2000){good=0;return}
  let k=c.n;
  blocked=blocked.filter(x=>x.until>t);
  if((fps<30&&loadRatio>.5)||lag){
    blocked.push({k,until:t+60000});k*=fps<20?.6:.85;good=0;
  }else if(fps>=45&&loadRatio<.6){
    good||=t;
    if(t-good>=5000)k=Math.min(k*1.1,...blocked.map(x=>x.k-1));
  }else good=0;
  const before=c.n;
  c.resize(k);
  if(c.n!==before){lastChange=t;good=0}
}
function pump(){
  if(paused)return;
  const time=performance.now();
  if(time-deadline>250&&loadRatio>.8)adapt(29,true);
  if(time<deadline)return;
  deadline+=50;
  if(train){
    const age=c.now-train.start;
    if(age%10000===0){train.step++;stimulate(train.steps?.[train.step-1]?.[0]??train.id)}
    if(age%10000===2000){
      const val=train.steps?.[train.step-1]?.[1]??1;
      if(val)reward(val<0);
    }
    if(age>=(train.steps?.length??5)*10000-7000){train=null;postMessage({type:'done'})}
  }
  const r=c.advance(50);
  if(c.signals.ids)r.tool=c.signals.read(!!train);
  if(c.inspect){
    const fired=[];
    for(let i=0;i<c.n;i++)if(c.spikes[i])fired.push(i,c.spikes[i]);
    r.fired=Uint32Array.from(fired);
  }
  const top=[];
  for(let i=0;i<c.n;i++){
    if(!c.spikes[i]||top.length===3&&c.spikes[i]<=c.spikes[top[2]])continue;
    let j=top.length;
    while(j&&c.spikes[top[j-1]]<c.spikes[i])j--;
    top.splice(j,0,i);
    if(top.length>3)top.pop();
  }
  r.top=top.slice(0,3).map(i=>{
    const {get}=c.net;
    return [get('type',i)||'non typé',get('bodyId',i),c.spikes[i]*20];
  });
  const end=performance.now();
  busy+=end-time;
  if(end-windowStart>=1000){loadRatio=busy/(end-windowStart);busy=0;windowStart=end}
  r.now=c.now;r.busy=loadRatio;r.n=c.n;
  postMessage({type:'sample',...r});
}
async function ensureNetwork(){
  if(loading)return;
  loading=true;
  const light=mode==='Léger';
  try{
    await load(light);
  }catch(error){
    postMessage({type:c?'warning':'failed',error:String(error)});
  }finally{loading=false}
  if(light&&c&&mode!=='Léger')ensureNetwork();
}
function sendAtlas(){
  const {columns,get,n}=c.net;
  postMessage({type:'atlas',xyz:columns.xyz,ids:columns.bodyId,
    regions:Array.from({length:n},(_,i)=>get('superclass',i)),types:Array.from({length:n},(_,i)=>get('type',i)),sides:Array.from({length:n},(_,i)=>get('somaSide',i))});
}
onmessage=({data:m})=>{
  if(m.type==='pause'){
    paused=m.hidden;
    if(!paused){deadline=windowStart=performance.now();busy=0;good=0}
    return;
  }
  if(m.type==='load'||m.type==='mode'){
    mode=m.mode;target=m.k||Infinity;good=0;
    if(!c||c.net.n===9140&&mode!=='Léger'){
      ensureNetwork();
    }else c.resize(mode==='Léger'?9140:Math.min(target,c.net.n));
    return;
  }
  if(m.type==='frame'){eligible=m.valid;if(c)adapt(m.fps);return}
  if(!c)return;
  const {ptr,to,get,weights}=c.net;
  const note=text=>postMessage({type:'note',text});
  switch(m.type){
    case 'instrument':c.signals.command(m.id);break;
    case 'inspect':
      c.inspect=m.id;
      if(m.id)sendAtlas();
      break;
    case 'cell':{
      const i=m.id,partners=[];
      for(let j=ptr[i];j<ptr[i+1]&&to[j]<c.n;j++)partners.push(j);
      const best=partners.sort((a,b)=>weights[b]-weights[a]).slice(0,4);
      note([get('type',i)||'Sans type',get('bodyId',i),get('consensus_nt',i)||'NT inconnu',
        ...best.map(j=>'→ '+(get('type',to[j])||get('bodyId',to[j]))+' ×'+weights[j])].join(' · '));break;
    }
    case 'memory':postMessage({type:'memory',data:Array.from(c.edge,j=>c.gain[j]),id:m.id});break;
    case 'restore':
      if(!Array.isArray(m.id)||m.id.length!==c.edge.length||!m.id.every(x=>Number.isFinite(x)&&x>=0&&x<=1))return note('Mémoire incompatible');
      train=null;c.clear();c.edge.forEach((j,k)=>c.gain[j]=m.id[k]);postMessage({type:'done'});note('Mémoire restaurée');break;
    case 'perturb':note(c.perturb(m.id.type,m.id.action)+' neurones ciblés');break;
    case 'song':c.songEnd=c.now+1800;break;
    case 'punish':reward(true);break;
    case 'protocol':train={steps:m.id,start:c.now,step:0};break;
    case 'input':c.input=m.input;break;
    case 'clear':train=null;c.clear();break;
    case 'train':train={id:m.id,start:c.now,step:0};break;
    case 'stop':train=null;break;
    case 'play':if(!train)stimulate(m.id);break;
    case 'reward':if(!train)reward();break;
  }
};
