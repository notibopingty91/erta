import * as T from 'three';
import {cyl,mesh,porcelain,gold,paint} from './studio.js';
import {set} from './kit.js';

const labels={antenna:'Antennes',wing:'Ailes',leg:'Pattes',head:'Tête',thorax:'Thorax'};
// Reuse one buffer for the two vanes and their pale central shaft.
function plume(model){
  const n=32,geo=new T.BufferGeometry(),indices=[];
  const xyz=new T.BufferAttribute(new Float32Array(12*(n+1)),3);
  const colors=[];
  for(let i=0;i<=n;i++){
    const j=i*4;
    for(let k=0;k<4;k++){
      if(i&&k)indices.push(j+k-5,j+k-1,j+k,j+k,j+k-4,j+k-5);
      if(k===1||k===2)colors.push(.96,.91,.77);
      else if(i%5===0)colors.push(.09,.27,.25);
      else colors.push(.23+i*.009,.61,.53);
    }
  }
  geo.setAttribute('position',xyz);geo.setIndex(indices);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const vane=mesh(model,geo,paint(0xffffff,.69,.07,{side:T.DoubleSide,vertexColors:true}));
  vane.frustumCulled=false;vane.castShadow=false;
  return bend=>{
    for(let i=0;i<=n;i++){
      const u=i/n,w=.112*Math.pow(Math.sin(Math.PI*u),.7)*(i%7===4?.65:1);
      const x=.023*Math.sin(u*4)+bend*u*u;
      for(let j=0;j<4;j++){
        const edge=j===0||j===3;
        xyz.setXYZ(i*4+j,x+(j===0?-w*.74:j===3?w:(j-1.5)*.009),
          .179+.53*u+(edge?w*.29:0)-Math.abs(bend)*u*u*.51,edge?-.016:.006);
      }
    }
    xyz.needsUpdate=true;geo.computeVertexNormals();
  };
}

// A padded volume follows each joint in world space, including during flight.
export function feather(ctx,model,panel){
  const {fly,ray,slider,state,send}=ctx;
  cyl(model,porcelain,0,.032,0,.02,.405,.009);
  for(const y of [.09,.128,.145])cyl(model,gold,0,y,0,.021,.011);
  const bend=plume(model);
  const power=slider(panel,'Intensité','touchPower',5,100,80,'%');
  const speed=slider(panel,'Vitesse','brushSpeed',1,10,5);
  const duration=slider(panel,'Contact','touchTime',.1,3,.6,' s',.1);
  const info=document.createElement('small');panel.append(info);
  const sensors=[];
  function segment(zone,parent,a,b,r){
    sensors.push({zone,parent,a:new T.Vector3(...a),b:new T.Vector3(...b),r2:r*r});
  }
  for(const f of fly.feelers)segment('antenna',f,[.035,.035,0],[.202,.14,.035*Math.sign(f.position.z)],.063);
  for(const f of fly.wings)segment('wing',f,[-.24,0,.022],[-1.28,0,.113],.135);
  for(const {leg,upper,distal,foot,lower} of fly.legs){
    segment('leg',leg,[0,0,0],upper.toArray(),.063);
    segment('leg',distal,foot.clone().sub(lower).toArray(),foot.toArray(),.062);
  }
  segment('head',fly.head,[0,0,-.08],[.08,.015,.1],.296);
  segment('thorax',fly.body,[-.014,.48,0],[.147,.48,0],.333);
  const a=new T.Vector3(),b=new T.Vector3(),onRay=new T.Vector3();
  function find(){
    let best=6,zone;
    for(const s of sensors){
      a.copy(s.a).applyMatrix4(s.parent.matrixWorld);b.copy(s.b).applyMatrix4(s.parent.matrixWorld);
      const d2=ray.ray.distanceSqToSegment(a,b,onRay);
      if(d2>s.r2)continue;
      const d=onRay.distanceTo(ray.ray.origin)-Math.sqrt(s.r2-d2);
      if(d<best){best=d;zone=s.zone}
    }
    return zone;
  }
  let zone,bending=0,held=0,peak=0;
  return {id:'feather',name:'Plume',icon:'M3 21 17 7M7 17C2 4 17 2 21 3c0 3 0 6-3 9l-5 1 3 1q-3 5-9 3',
    help:'Vise une zone et clique pour un contact temporisé. Les mouvements sont des approximations.',
    use(){
      zone=find();peak=0;
      if(!zone){held=0;send('stop');set(info,'Hors contact · vise la mouche à moins de 6 m.');return}
      held=duration();
      send('feather',{zone,ms:Math.round(held*1000),power:power()/100,hz:50+8*speed()+Math.round(30*ctx.speed)});
      set(info,labels[zone]+' · lecture des décharges…');
    },
    tick(dt,t){
      const target=find();
      held=Math.max(0,held-Math.min(.05,dt));
      if(held&&zone!==target){send('stop');held=0}
      bending+=((held ? .15:ctx.speed*.048)-bending)*(1-Math.exp(-dt*17));
      model.rotation.z=.052*Math.sin(t*(3+speed()))+bending*.31;
      bend(bending);
      return labels[target];
    },
    sample(t,m){
      if(t.total<peak)return;
      peak=t.total;
      const rate=Math.min(1,t.hz/130);
      const motor=Math.min(1,(m.leg+m.wing)*.4);
      if(rate){
        state.brush=rate*(.55+.45*motor);state.brushZone=t.zone;
        if(rate>.45)state.threat=performance.now()+360;
      }
      set(info,labels[t.zone]+' · '+t.source+' · '+t.count+'/'+t.n+' actifs · '+Math.round(t.hz)+' Hz');
    },
    stop(){held=bending=0;bend(0);set(info,'')}
  };
}
