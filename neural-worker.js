import {Circuit,decode} from './circuit.mjs';

async function read(name){
  const res=await fetch('./data/malecns-subset/'+name);
  if(!res.ok)throw Error('HTTP '+res.status);
  const bytes=await res.arrayBuffer();
  // Some static servers already apply Content-Encoding: gzip.
  if(new Uint8Array(bytes)[0]!==31)return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
let c,interval,train=null,deadline;
async function load(small){
  const [json,raw]=await Promise.all([read('cells.json.gz'),read('network.csr.gz')]);
  const meta=JSON.parse(new TextDecoder().decode(json));
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
  if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==meta.sha256)
    throw Error('Empreinte CSR incorrecte');
  c=new Circuit(decode(meta,raw),small);
  postMessage({type:'ready',n:c.n});
  deadline=performance.now();
  interval=setInterval(pump,10);
}
function stimulate(id){
  c.stimulate(id);
  postMessage({type:'cue',id,step:train?.step});
}
function reward(){
  c.reward();
  postMessage({type:'sugar'});
}
function pump(){
  const time=performance.now();
  if(time-deadline>500)deadline=time-50;
  if(time<deadline)return;
  deadline+=50;
  if(train){
    const age=c.now-train.start;
    if(age%10000===0){train.step++;stimulate(train.id)}
    if(age%10000===2000)reward();
    if(age>=43000){train=null;postMessage({type:'done'})}
  }
  const r=c.advance(50);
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
  r.now=c.now;
  postMessage({type:'sample',...r});
}
onmessage=({data:m})=>{
  if(m.type==='load')load(m.small).catch(e=>postMessage({type:'failed',error:String(e)}));
  if(!c)return;
  switch(m.type){
    case 'input':c.input=m.input;break;
    case 'clear':train=null;c.clear();break;
    case 'train':train={id:m.id,start:c.now,step:0};break;
    case 'stop':train=null;break;
    case 'play':if(!train)stimulate(m.id);break;
    case 'reward':if(!train)reward();break;
  }
};
