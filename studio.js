import * as T from 'three';
import {mobile} from './mobile.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const pi = Math.PI, sides = [-1, 1], V = a => new T.Vector3(...a);
let seed = 7462;
export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const paint = (color, roughness=.66, metalness=0, props={}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...props });
export const lit = color => new T.MeshBasicMaterial({color});
export function texture(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'), w,h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = mobile?1:4;
  return t;
}
export function attach(parent, item, xyz) {
  item.position.set(...xyz);
  parent.add(item);
  return item;
}
export const group = (parent,x=0,y=0,z=0) => attach(parent,new T.Group(),[x,y,z]);
export function mesh(parent, geometry, material, pos=[0,0,0]) {
  const m = attach(parent,new T.Mesh(geometry,material),pos);
  m.castShadow = !material.transparent && !material.isMeshBasicMaterial;
  m.receiveShadow = !material.transparent;
  return m;
}
export const box = (g,m,x,y,z,w,h,d,r=0) =>
  mesh(g,r ? new RoundedBoxGeometry(w,h,d,mobile?1:2,r) : new T.BoxGeometry(w,h,d),m,[x,y,z]);
export const panel = (g,m,x,y,z,w,h) => mesh(g,new T.PlaneGeometry(w,h),m,[x,y,z]);
export function ball(g,m,x,y,z,a,b=a,c=a) {
  const obj=mesh(g,new T.SphereGeometry(1,mobile?16:28,mobile?12:18),m,[x,y,z]);
  obj.scale.set(a,b,c);
  return obj;
}
export const cyl=(g,m,x,y,z,r,h,top=r,n=32) =>
  mesh(g,new T.CylinderGeometry(top,r,h,mobile?Math.min(n,18):n),m,[x,y,z]);
export function rod(g,m,a,b,r,r2=r,n=12) {
  const dir=V(b).sub(V(a));
  const obj=cyl(g,m,...V(a).lerp(V(b),.5).toArray(),r,dir.length(),r2,n);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  return obj;
}
export const ring=(g,m,x,y,z,r,t)=>mesh(g,new T.TorusGeometry(r,t,mobile?6:8,mobile?24:36),m,[x,y,z]);
export const tube=(g,m,points,r,n=28)=>mesh(g,new T.TubeGeometry(
  new T.CatmullRomCurve3(points.map(V)),n,r,8),m);

// Collapse static hardware by material to avoid hundreds of draw calls.
export function bake(root) {
  root.updateWorldMatrix(true,true);
  const batches = new Map(), inv=root.matrixWorld.clone().invert();
  root.traverse(o=>{
    if (!o.isMesh || o.material.transparent || o.userData.move) return;
    if (!batches.has(o.material)) batches.set(o.material,[]);
    batches.get(o.material).push(o);
  });
  for (const [material,items] of batches) {
    if (items.length < 3) continue;
    const geos=items.map(o=>{
      const geo=o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      o.removeFromParent();
      return geo;
    });
    mesh(root,mergeGeometries(geos),material);
  }
}

// Smears at different scales, mineral stains and scratches.
function patina(ctx,w,h,amount) {
  for (let k=0;k<4;k++){
    const layer=document.createElement('canvas');
    const size=8*4**k;
    layer.width=size;layer.height=size;
    const c=layer.getContext('2d'), data=c.createImageData(size,size);
    for(let i=0;i<data.data.length;i+=4){
      const f=rnd();
      data.data.set([f*95,f*83,f*60,255*(1-f)*amount*(k===3?.65:1)],i);
    }
    c.putImageData(data,0,0);
    ctx.drawImage(layer,0,0,w,h);
  }
}
function brushed(color,rust,rough,metal) {
  const map=texture(512,512,(c,w,h)=>{
    c.fillStyle=color;c.fillRect(0,0,w,h);
    patina(c,w,h,.25);
    for(let i=0;i<3200;i++){
      c.fillStyle=rnd()>.5?'#ffebc629':'#100d0b26';
      c.fillRect(rnd()*w,rnd()*h,rnd()*110,.3+rnd());
    }
    for(let i=0;i<rust;i++){
      const x=rnd()*w,y=rnd()*h,r=2+rnd()*23;
      for(let j=0;j<90;j++){
        c.fillStyle=['#7b37159c','#401d0bd0','#c061264f'][j%3];
        const a=rnd()*pi*2,d=rnd()*r;
        c.fillRect(x+Math.sin(a)*d,y+Math.cos(a)*d,rnd()*5,rnd()*4);
      }
    }
  });
  return paint(0xffffff,rough,metal,{map,bumpMap:map,bumpScale:.0018});
}
export const steel=brushed('#b8bcb3',12,.32,.72), rust=brushed('#7a6252',185,.65,.53),
  leather=brushed('#743c23',24,.67,.06), enamel=brushed('#637268',85,.48,.41),
  silver=paint(0xdbdad1,.23,.8), iron=paint(0x303530,.42,.64),
  gold=paint(0xc38b44,.33,.7), rubber=paint(0x181814,.68),
  porcelain=paint(0xe4dec6,.28,.13);

export function tileMap(floor) {
  const map=texture(1024,1024,(c,w,h)=>{
    c.fillStyle='#322d20';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128){
      c.fillStyle='hsl('+(42+rnd()*20)+', 15%, '+((floor?45:75)+rnd()*15)+'%)';
      c.fillRect(x+2,y+2,124,124);
      c.fillStyle='#ffffe888';c.fillRect(x+2,y+2,124,2);c.fillRect(x+2,y+3,2,122);
      if(rnd()<.48){
        let px=x, py=y+rnd()*128;
        c.beginPath();c.moveTo(px,py);
        for(let i=0;i<17;i++){
          px+=rnd()*10;py+=rnd()*22-11;
          c.lineTo(px,py);
          if(rnd()<.12){c.lineTo(px+9,py+18);c.lineTo(px+14,py+23);c.moveTo(px,py)}
        }
        c.strokeStyle='#372718aa';c.lineWidth=1.4;c.stroke();
      }
    }
    for(let j=0;j<125;j++){
      const x=w*rnd(),y=h*rnd(), r=25+rnd()*100;
      const grad=c.createRadialGradient(x,y,0,x,y,r);
      grad.addColorStop(0,j%3?'#26190877':'#64321185');grad.addColorStop(1,'#23180200');
      c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
      for(let i=0;i<65;i++){
        c.fillStyle=['#38190448','#241b0860','#6d340b50'][i%3];
        const u=x+(rnd()-.5)*r,v=y+(rnd()-.5)*r;
        c.fillRect(u,v,rnd()*5, rnd()*5);
        if(!floor&&i%7===0)c.fillRect(u,v,rnd()*4,rnd()*150);
      }
    }
    patina(c,w,h,.46);
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
export function radial(color) {
  return texture(128,128,c=>{
    const f=c.createRadialGradient(64,64,0,64,64,64);
    for(const [pos,a] of [[0,1],[.3,.55],[.65,.14],[1,0]])f.addColorStop(pos,'rgba('+color+','+a+')');
    c.fillStyle=f;c.fillRect(0,0,128,128);
  });
}
const dark=radial('0,0,0'), glow=radial('255,255,255');
export function shadow(g,x,y,z,w,d,opacity=.87) {
  const p=panel(g,new T.MeshBasicMaterial({map:dark,transparent:true,opacity,depthWrite:false}),x,y,z,w,d);
  p.rotation.x=-pi/2;
}
export function halo(g,x,y,z,size,color,opacity) {
  const sprite=attach(g,new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,
    opacity,blending:T.AdditiveBlending,depthWrite:false})),[x,y,z]);
  sprite.scale.setScalar(size);
  return sprite;
}
export function stencilled(g,text,x,y,z,w,h,bg='#18231c',ink='#e7e1ca'){
  const map=texture(512,128,(c,W,H)=>{
    c.fillStyle=bg;c.fillRect(0,0,W,H);
    c.fillStyle=ink;c.font='bold 92px monospace';c.textAlign='center';c.fillText(text,W/2,94,W*.92);
  });
  return panel(g,paint(0xffffff,.8,0,{map}),x,y,z,w,h);
}

export function movable(g) {
  g.traverse(o=>{ if(o.isMesh) o.userData.move=true; });
  return g;
}
