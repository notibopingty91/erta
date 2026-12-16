import * as T from 'three';
import {cyl,leather,rubber,gold,steel} from './studio.js';
import {set} from './kit.js';

// Short procedural audio cue in listener coordinates. No contact or damage model.
let audio,noise;
export function sound(){
  if(!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  return audio;
}
function crack(point,power){
  const ctx=sound();if(!ctx)return;
  if(!noise){
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.145),ctx.sampleRate);
    const channel=noise.getChannelData(0);
    for(let i=0;i<channel.length;i++){
      const t=i/channel.length;
      channel[i]=(Math.random()*2-1)*(.85*Math.exp(-52*t)+.26*Math.exp(-6*t));
    }
  }
  const src=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createPanner();
  src.buffer=noise;gain.gain.value=.45*power;
  pan.positionX.value=point.x;pan.positionY.value=point.y;pan.positionZ.value=point.z;
  src.connect(gain).connect(pan).connect(ctx.destination);src.start();
  return src;
}
export function snap(ctx,model,panel){
  const {fly,camera,ray,slider,state}=ctx;
  cyl(model,leather,0,.033,0,.038,.41,.026);
  for(let j=0;j<10;j++)cyl(model,rubber,0,-.116+j*.032,0,.039-j*.001,.007);
  for(const y of [-.17,.218])cyl(model,gold,0,y,0,.042,.032);
  const links=Array.from({length:26},(_,j)=>{
    const part=cyl(model,j===25?steel:leather,0,0,0,.015-.0004*j,.035,.014-.0004*j,7);
    part.castShadow=false;return part;
  });
  const power=slider(panel,'Intensité','snapPower',10,100,75,'%');
  const log=document.createElement('small');panel.append(log);
  const center=new T.Vector3(),source=new T.Vector3(),local=new T.Vector3();
  let src,elapsed=1,speed=0,proximity=0,peak=0;
  function locate(){
    fly.body.localToWorld(center.set(.17,.48,0));
    ray.ray.at(Math.min(4.5,center.distanceTo(camera.position)),source);
    return source.distanceTo(center);
  }
  function bend(t,dock=false){
    let x=0,y=.235;
    const swing=Math.sin(Math.PI*t);
    model.rotation.z=-swing*(.34+.42*speed);
    for(let j=0;j<links.length;j++){
      const u=j/links.length;
      const a=dock?j*.52:1.9*u+.34+(.65+speed)*Math.sin(7*t-4*u)*swing+ctx.speed*.22*u;
      const dx=-.031*Math.sin(a),dy=.031*Math.cos(a);
      links[j].rotation.z=a;links[j].position.set(x+dx/2,y+dy/2,.01*u);
      x+=dx;y+=dy;
    }
  }
  return {id:'snap',name:'Fouet',icon:'M3 21l6-6m-2-2 4 4M9 15c12-12 8 6 12-4S8 0 7 6s5 5 6 2',
    help:'Clique dans l’air près de la mouche. Réflexe sonore approximatif, sans impact.',
    use(){
      const d=locate();
      elapsed=0;speed=ctx.speed;peak=0;
      const amplitude=power()/100;
      src?.stop();src=crack(local.copy(source).applyMatrix4(camera.matrixWorldInverse),amplitude);
      proximity=amplitude*Math.max(0,1-d/2.5);
      if(!proximity){ctx.send('stop');set(log,'Hors de portée auditive simulée.');return}
      ctx.send('snap',{power:proximity});
      set(log,'Écoute des 114 neurones auditifs…');
    },
    sample(t,m){
      if(!peak&&!t.total)set(log,'Aucune décharge auditive mesurée.');
      if(t.total<=peak)return;
      peak=t.total;
      const sensory=Math.min(1,t.hz/130);
      const motor=Math.min(1,(m.leg+m.wing)/6);
      state.jerk=Math.max(state.jerk,sensory*(.45+.55*motor));
      state.threat=performance.now()+450*sensory;
      set(log,t.count+' / '+t.n+' auditifs actifs · '+Math.round(t.hz)+' Hz · '+t.hot.map(([id,n])=>'▮'.repeat(Math.min(n,6))+' '+id).join('  '));
    },
    tick(dt){
      elapsed=Math.min(1,elapsed+Math.min(.10,dt)*(.98+speed*1.1));
      bend(elapsed);
      const distance=locate();
      return distance<2.5?'Audition · '+distance.toFixed(1)+' m':'';
    },
    stop(){src?.stop();elapsed=1;bend(0,true);set(log,'')}
  };
}
