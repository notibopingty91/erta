import * as T from 'three';
import {screenWall} from './basement.js';

function diagnostics(state){
 const panel=document.querySelector('#health');
 if(panel.hidden)return;
 const info=document.createElement('div'),raw=document.createElement('div');
 raw.id='retinas';
 panel.append(raw,info);
 const views=['Gauche','Droite'].map((name,i)=>{
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=60;canvas.id='raw'+i;
   canvas.setAttribute('aria-label','Rétine brute · '+name);
   raw.append(canvas);
   return canvas.getContext('2d');
 });
 const data=new ImageData(60,60),center=new T.Vector3();
 const d=state.retina={frame:0,holes:[0,0],center:[[],[]],readMs:0};
 let since=performance.now(),frames=0;
 return {
   eye(i,rgba,cam){
     // WebGL stores the bottom scan line first. Preserve the original alpha.
     for(let y=0;y<60;y++)data.data.set(rgba.subarray(y*240,y*240+240),(59-y)*240);
     views[i].putImageData(data,0,0);
     let holes=0;
     for(let j=3;j<rgba.length;j+=4)if(!rgba[j])holes++;
     d.holes[i]=holes;
     center.set(0,screenWall.y,screenWall.z).project(cam);
     d.center[i]=[Math.round(30+30*center.x),Math.round(30-30*center.y)];
   },
   sample(flow,count,readMs){
     const now=performance.now(),h=state.health;
     d.frame++;frames++;d.flow=flow;d.count=count;d.readMs=readMs;
     if(now-since>=1000){d.fps=frames*1000/(now-since);frames=0;since=now}
     info.textContent=[
       'optic '+state.optic+' · loom '+state.loom.toFixed(2)+' · flux '+flow.toFixed(1),
       count+' points comparés · '+(d.fps||0).toFixed(1)+' paires/s',
       'Lecture GPU '+readMs.toFixed(2)+' ms · α=0 '+d.holes.join(' / '),
       'Envoi '+(h.visual||0)+' Hz · '+(h.origin||'en attente')
     ].join('\n');
   }
 };
}
// Two small retinal images. Estimate radial shift by comparing local luminance patches.
export function retina(renderer,scene,fly,state){
 const cam=new T.PerspectiveCamera(110,1,0.04,18);
 const target=new T.WebGLRenderTarget(60,60);
 const rgba=new Uint8Array(60*60*4);
 const previous=[null,null];
 const scratch=[new Uint8Array(3600),new Uint8Array(3600)];
 const p=new T.Vector3(),rot=new T.Quaternion(),offset=new T.Vector3();
 const neighbors=[-60,-1,0,1,60];
 const layer=document.createElement('canvas');
 layer.id='facets';layer.width=432;layer.height=212;document.querySelector('main').append(layer);
 const ctx=layer.getContext('2d');
 let last=-1,rate=0;
 const hex=new Path2D();
 for(let i=0;i<6;i++)hex.lineTo(4*Math.sin(i*Math.PI/3),4*Math.cos(i*Math.PI/3));
 hex.closePath();
 const debug=diagnostics(state);
 function sample(t){
   layer.hidden=!state.eye;
   if(t-last<(state.eye ? .12 : .25))return;
   last=t;
   fly.head.updateWorldMatrix(true,false);
   fly.head.getWorldPosition(p);fly.head.getWorldQuaternion(rot);
   const was=fly.phones.visible;
   fly.body.visible=false;fly.phones.visible=false;
   const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
   renderer.shadowMap.autoUpdate=false;
   let flow=0,expansion=0,count=0,readMs=0;
   ctx.clearRect(0,0,432,212);
   try{
     for(let eye=0;eye<2;eye++){
       const side=eye*2-1;
       cam.position.copy(p).add(offset.set(.146,.039,side*.194).multiplyScalar(fly.body.scale.x).applyQuaternion(rot));
       cam.lookAt(offset.set(1,.02,side*.34).applyQuaternion(rot).add(cam.position));
       renderer.setRenderTarget(target);renderer.render(scene,cam);
       const start=performance.now();
       renderer.readRenderTargetPixels(target,0,0,60,60,rgba);
       readMs+=performance.now()-start;
       debug?.eye(eye,rgba,cam);
       const image=scratch[eye],prev=previous[eye];
       for(let i=0;i<3600;i++)image[i]=(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])/4;
       for(let y=0;y<35;y++)for(let x=0;x<30;x++){
         const u=(x+.5+.5*(y%2))*6.93-104,v=y*6-102;
         if(u*u+v*v>9801)continue;
         const i=Math.round(30+u*.25)+60*Math.round(30-v*.25);
         if(state.eye){
           ctx.setTransform(1,0,0,1,108+216*eye+u,106+v);
           ctx.fillStyle='rgb('+[0,1,2].map(j=>Math.min(255,Math.round(255*Math.sqrt(rgba[i*4+j]/255)))).join(',')+')';
           ctx.fill(hex);
         }
         if(!prev||Math.abs(image[i]-prev[i])<6)continue;
         let best=Infinity,dx=0,dy=0;
         for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
           const j=i+a+60*b;
           let cost=Math.abs(a)+Math.abs(b);
           for(const k of neighbors)cost+=Math.abs(image[i+k]-prev[j+k]);
           if(cost<best){best=cost;dx=-a;dy=-b}
         }
         flow+=Math.hypot(dx,dy);expansion+=(dx*u-dy*v)/Math.max(1,Math.hypot(u,v));count++;
       }
       previous[eye]=image;
       scratch[eye]=prev||new Uint8Array(3600);
     }
   }finally{
     ctx.resetTransform();renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadows;
     fly.body.visible=true;fly.phones.visible=was;
   }
   state.loom=count>30?Math.max(0,expansion/count):0;
   rate=Math.min(150,flow*.12+state.loom*170);
   state.optic=Math.ceil(rate);
   debug?.sample(flow,count,readMs);
 }
 if(debug)state.retina.capture=()=>{const t=last;sample(t+1);last=t};
 return sample;
}
