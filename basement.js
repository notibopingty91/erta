import * as T from 'three';
import {group,mesh,box,cyl,paint,lit,texture,pi,halo,iron} from './studio.js';

export const screenWall={width:5.76,y:2.68,z:-4.04};
export const spots=[-2.36,0,2.36];
let seed=910;
function noise(){seed=seed*16807%2147483647;return seed/2147483647}

function surface(color,contrast,roughness,planks=false){
  const map=texture(1024,1024,(ctx,w,h)=>{
    const image=ctx.createImageData(w,h);
    const pixels=image.data;
    const tones=Array.from({length:32},()=>noise()*21-10);
    for(let x=0;x<w;x++){
      const board=Math.floor(x/32);
      for(let y=0;y<h;y++){
        const i=4*(y*w+x);
        let value=contrast*(noise()-.5);
        if(planks){
          const grain=x+.8*Math.sin(.017*y+board)+.45*Math.sin(.03*y+x*.05);
          value+=tones[board]+4*Math.sin(grain*3)+2*Math.sin(grain*8);
          if(x%32===0||(y+board*113)%256===0)value-=32;
        }else value+=5*((x%2)+(y%2)-1)+4*Math.cos(x*.17)*Math.sin(y*.16);
        for(let k=0;k<3;k++)pixels[i+k]=color[k]+value;
        pixels[i+3]=255;
      }
    }
    ctx.putImageData(image,0,0);
  });
  return paint(0xffffff,roughness,0,{map,bumpMap:map,bumpScale:.003});
}

function velvet(world){
  const fabric=surface([91,81,73],24,1);
  fabric.side=T.DoubleSide;
  const folds=new T.PlaneGeometry(8.48,4.52,384,12);
  const pos=folds.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i),v=pos.getY(i);
    const phase=u*18+.2*Math.sin(4*u)+.07*v;
    pos.setZ(i,(.11-.009*v)*Math.sin(phase)+.027*Math.sin(phase*2));
  }
  folds.computeVertexNormals();
  mesh(world,folds,fabric,[-4.91,2.29,0]).rotation.y=pi/2;
  box(world,lit(0xffaf65),-4.77,.028,0,.026,.015,8.35);
}

export function basement(world){
  const fabric=surface([85,77,72],32,.97);
  const joint=paint(0x282320);
  const oak=surface([97,64,43],14,.49,true);
  box(world,oak,0,-.045,0,10.4,.09,8.8);
  box(world,joint,0,.006,.56,6.38,.012,5.98);
  box(world,surface([122,108,97],75,1),0,.015,.56,6.31,.012,5.91);
  box(world,paint(0x514942),0,4.64,0,10.4,.12,8.8);
  for(const [x,z,yaw,width,count] of [[0,-4.27,0,10.4,8],[5.12,0,-pi/2,8.64,4],[0,4.27,pi,10.4,7]]){
    const wall=group(world,x,0,z);
    wall.rotation.y=yaw;
    box(wall,joint,0,2.3,-.08,width,4.6,.16);
    const span=width/count;
    for(let i=0;i<count;i++){
      const center=(i+.5)*span-width/2;
      for(let j=0;j<3;j++)
        box(wall,fabric,center,.84+1.5*j,.031,span-.014,1.485,.069,.012);
    }
    box(wall,joint,0,.06,.05,width,.12,.08);
  }
  velvet(world);
  const {width,y,z}=screenWall,height=width*9/16;
  box(world,paint(0x151414),0,y,z-.064,width+.16,height+.16,.113,.018);
  box(world,paint(0xc8c6c1,.98,0,{emissive:0x393532}),0,y,z,width,height,.018);
  for(const x of spots){
    cyl(world,iron,x,4.561,-2.62,.118,.043);
    cyl(world,lit(0xffedd4),x,4.535,-2.62,.088,.012);
    halo(world,x,4.516,-2.62,.54,0xffcb93,.21);
  }
}
