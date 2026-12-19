import * as T from 'three';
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
 return t=>{
   layer.hidden=!state.eye;
   if(t-last<(state.eye ? .12 : .25))return;
   last=t;
   fly.head.updateWorldMatrix(true,false);
   fly.head.getWorldPosition(p);fly.head.getWorldQuaternion(rot);
   const was=fly.phones.visible;
   fly.body.visible=false;fly.phones.visible=false;
   const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
   renderer.shadowMap.autoUpdate=false;
   let flow=0,expansion=0,count=0;
   ctx.clearRect(0,0,432,212);
   try{
     for(let eye=0;eye<2;eye++){
       const side=eye*2-1;
       cam.position.copy(p).add(offset.set(.13,0,side*.12).applyQuaternion(rot));
       cam.lookAt(offset.set(1,.02,side*.68).applyQuaternion(rot).add(p));
       renderer.setRenderTarget(target);renderer.render(scene,cam);
       renderer.readRenderTargetPixels(target,0,0,60,60,rgba);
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
 };
}
