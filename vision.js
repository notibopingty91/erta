import {Optic} from "./optic.mjs";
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
       'Lumière '+state.sight.flicker.toFixed(2)+' · couleur '+state.sight.color.toFixed(2),
       count+' points comparés · '+(d.fps||0).toFixed(1)+' paires/s',
       'Lecture GPU '+readMs.toFixed(2)+' ms · α=0 '+d.holes.join(' / '),
       'Envoi '+(h.visual||0)+' Hz · '+(h.origin||'en attente'),
       state.sample?.visualPath||'En attente du réseau'
     ].join('\n');
   }
 };
}
export function retina(renderer,scene,fly,state){
 const cameras=[0,1].map(()=>new T.PerspectiveCamera(110,1,.04,18));
 // Stack the views vertically. One GPU readback instead of two synchronous stalls.
 const target=new T.WebGLRenderTarget(60,120);
 target.scissorTest=true;
 const pixels=new Uint8Array(28800),eyes=[pixels.subarray(0,14400),pixels.subarray(14400)];
 const detector=new Optic();
 const p=new T.Vector3(),rot=new T.Quaternion(),offset=new T.Vector3(),center=new T.Vector3();
 const layer=document.createElement('canvas');
 layer.id='facets';layer.width=432;layer.height=212;document.querySelector('main').append(layer);
 const ctx=layer.getContext('2d'),debug=diagnostics(state);
 const hex=new Path2D(),facets=[];
 for(let i=0;i<6;i++)hex.lineTo(4*Math.sin(i*Math.PI/3),4*Math.cos(i*Math.PI/3));
 hex.closePath();
 for(let y=0;y<35;y++)for(let x=0;x<30;x++){
   const u=(x+.5+.5*(y%2))*6.93-104,v=y*6-102;
   if(u*u+v*v>9801)continue;
   facets.push({u,v,i:4*(Math.round(30+u*.25)+60*Math.round(30-v*.25))});
 }
 const gamma=Uint8Array.from({length:256},(_,i)=>Math.round(255*Math.sqrt(i/255)));
 let next=0;
 function capture(){
   fly.head.updateWorldMatrix(true,false);
   fly.head.getWorldPosition(p);fly.head.getWorldQuaternion(rot);
   const phones=fly.phones.visible,body=fly.body.visible;
   fly.body.visible=fly.phones.visible=false;
   const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
   renderer.shadowMap.autoUpdate=false;
   let readMs;
   try{
     for(let eye=0;eye<2;eye++){
       const cam=cameras[eye],side=eye*2-1;
       cam.position.copy(p).add(offset.set(.146,.039,side*.194).multiplyScalar(fly.body.scale.x).applyQuaternion(rot));
       cam.lookAt(offset.set(1,.02,side*.34).applyQuaternion(rot).add(cam.position));
       target.viewport.set(0,60*eye,60,60);
       target.scissor.copy(target.viewport);
       renderer.setRenderTarget(target);renderer.render(scene,cam);
     }
     const start=performance.now();
     renderer.readRenderTargetPixels(target,0,0,60,120,pixels);
     readMs=performance.now()-start;
   }finally{
     renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadows;
     fly.body.visible=body;fly.phones.visible=phones;
   }
   const mode=state.free?'room':state.screenActive?state.source:'';
   detector.begin(mode,state.imageRevision);
   if(state.eye)ctx.clearRect(0,0,432,212);
   for(let eye=0;eye<2;eye++){
     const rgba=eyes[eye],cam=cameras[eye];
     debug?.eye(eye,rgba,cam);
     if(state.free)detector.eye(eye,rgba);
     else{
       center.set(0,screenWall.y,screenWall.z).project(cam);
       detector.eye(eye,rgba,30+30*center.x,30+30*center.y);
     }
     if(state.eye)for(const {i,u,v} of facets){
       ctx.setTransform(1,0,0,1,108+216*eye+u,106+v);
       ctx.fillStyle='rgb('+gamma[rgba[i]]+','+gamma[rgba[i+1]]+','+gamma[rgba[i+2]]+')';
       ctx.fill(hex);
     }
   }
   ctx.resetTransform();
   const signal=state.sight=detector.finish();
   state.loom=signal.loom;state.optic=signal.optic;
   debug?.sample(detector.flow,detector.count,readMs);
 }
 if(debug)state.retina.capture=capture;
 return t=>{
   const show=!!state.eye;
   if(layer.hidden===show)layer.hidden=!show;
   if(!show&&!debug&&!state.free&&!state.screenActive){
     detector.begin('',0);state.optic=state.loom=0;state.sight=null;next=t;
     return;
   }
   if(t<next)return;
   const interval=show||state.screenActive?1/20:.25;
   next=Math.max(next+interval,t+interval*.5);
   capture();
 };
}
