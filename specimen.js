import * as T from 'three';
import { group,mesh,paint,texture,ball,cyl,rod,box,tube,ring,shadow,pi,sides,rnd,
  leather,rubber,iron,silver,gold } from './studio.js';

function compoundEye() {
  const map=texture(512,512,c=>{
    c.fillStyle='#530403';c.fillRect(0,0,512,512);
    for(let i=0;i<48;i++)for(let j=0;j<32;j++){
      c.fillStyle='hsl('+(3+rnd()*6)+',94%,'+(35+rnd()*18)+'%)';
      c.beginPath();c.ellipse(512*(i+(j%2)*.5)/48,16*j,5,8,0,0,2*pi);c.fill();
    }
  });
  return paint(0xff9080,.28,.16,{map,bumpMap:map,bumpScale:.0015,emissive:0x9b0300,emissiveMap:map,emissiveIntensity:.67});
}

function wing(g,side) {
  const pivot=group(g,.04,.68,side*.12);
  pivot.rotation.y=side*.51;
  pivot.rotation.z=-.2;
  pivot.rotation.x=side*.205;
  pivot.scale.z=side;
  const outline=[[0,0,0],[-.31,0,-.08],[-.92,0,-.11],[-1.28,0,-.035],
    [-1.4,0,.1],[-1.28,0,.24],[-.94,0,.29],[-.53,0,.22],[-.18,0,.12],[0,0,0]];
  const perimeter=new T.CatmullRomCurve3(outline.map(a=>new T.Vector3(...a))).getPoints(80);
  const surface=new T.Shape(perimeter.map(v=>new T.Vector2(v.x,v.z)));
  const film=paint(0xbde3de,.21,.4,{side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false});
  mesh(pivot,new T.ShapeGeometry(surface),film).rotation.x=pi/2;
  const vein=paint(0x788365,.45,.43);
  tube(pivot,vein,outline,.008,70);
  for(const [x,z,z1] of [[-1.29,-.025,-.04],[-1.4,.1,.047],[-1.23,.25,.128],[-.86,.28,.155]]){
    tube(pivot,vein,[[0,0,0],[-.47,0,z1],[-.73,0,z1+.02],[x,0,z]],.004);
  }
  rod(pivot,vein,[-.73,0,-.02],[-.78,0,.08],.005);
  rod(pivot,vein,[-.98,0,.08],[-1,0,.207],.005);
  return pivot;
}

function belt(g,x,h,r,width) {
  // A leather arch over the specimen, anchored at the edges of the steel tray.
  const path=[];
  for(let i=0;i<=40;i++){
    const angle=i/40*pi;
    path.push([x,h*Math.sin(angle),r*Math.cos(angle)]);
  }
  const pos=[],uv=[],index=[];
  path.forEach(([px,y,z],i)=>{
    for(const s of sides){pos.push(px+s*width/2,y,z);uv.push(s>0?1:0,i/40)}
    const a=2*i;
    if(i)index.push(a-2,a-1,a,a,a-1,a+1);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  const mat=leather.clone();mat.side=T.DoubleSide;
  mesh(g,geo,mat);
  for(const s of sides){
    tube(g,rubber,path.map(([u,v,w])=>[u+width*s/2,v,w]),.008,42);
    box(g,iron,x,.025,s*r,width+.066,.05,.075,.012);
    const buckle=group(g,x,h*.49,s*r*.883);
    buckle.rotation.x=-s*.48;
    for(const j of sides) {
      box(buckle,gold,j*width*.55,0,0,.013,.126,.024);
      box(buckle,gold,0,j*.06,0,width+.02,.014,.024);
    }
    for(let j=0;j<3;j++) ball(g,iron,x,h*Math.sin(.69+j*.107),s*(r+.006)*Math.cos(.69+j*.107),.012);
  }
}

export function specimen(table) {
  const g=group(table,0,1.08,0);
  const shell=paint(0x25312e,.33,.52), hair=paint(0x14150e), band=paint(0x594a29,.54,.42);
  const eye=compoundEye();
  shadow(g,0,.004,0,2.7,1.48);
  for(let i=0;i<7;i++){
    const r=Math.sqrt(1-((i-2.1)/4.3)**2);
    ball(g,i%2?shell:band,-.32-.113*i,.415-.019*i,0,.203,r*.272,r*.285);
  }
  ball(g,shell,.073,.475,0,.403,.337,.332);
  for(let i=0;i<240;i++){
    const a=rnd()*2*pi,b=rnd()*pi,x=Math.cos(a)*Math.sin(b),y=Math.cos(b),z=Math.sin(a)*Math.sin(b);
    rod(g,hair,[.073+x*.391,.475+y*.33,z*.32],[.052+x*.43,.49+y*.372,z*.369],.005,.0004,4);
  }
  const head=group(g,.557,.535,0);
  ball(head,shell,0,0,0,.277,.29,.327);
  const wings=[];
  for(const s of sides){
    ball(head,eye,.146,.039,.194*s,.195,.228,.161).rotation.y=-s*.39;
    tube(head,hair,[[.207,.11,.041*s],[.311,.205,.05*s],[.4,.245,.096*s]],.009);
    ball(head,band,.4,.245,.096*s,.014);
    ball(head,rubber,.23,-.123,.042*s,.082,.043,.039).rotation.z=-.59;
    // Three articulated leg pairs, with tarsi resting on the tabletop.
    for(const [i,x] of [-.22,.04,.28].entries()){
      const knee=[x+(i-1)*.33,.435-i*.03,s*(.432+.042*i)];
      const ankle=[x+(i-1)*.61,.055,s*(i===1?.71:.593)];
      const foot=[ankle[0]+(i-1)*.19-.045,.021,ankle[2]+s*.08];
      rod(g,shell,[x,.337,s*.155],knee,.071,.047);
      ball(g,band,...knee,.052);
      rod(g,hair,knee,ankle,.042,.022);
      for(let j=0;j<6;j++){
        const p=knee.map((v,k)=>v+(ankle[k]-v)*(j+1)/7);
        rod(g,hair,p,[p[0]-.04,p[1]-.041,p[2]+s*.045],.007,.001,4);
      }
      ball(g,shell,...ankle,.033);
      rod(g,rubber,ankle,foot,.026,.015);
      ball(g,hair,...foot,.046,.017,.024);
      shadow(g,foot[0],.003,foot[2],.23,.135);
    }
    wings.push(wing(g,s));
    const cup=group(head,-.095,.035,s*.341);
    cup.rotation.x=s*pi/2;
    cyl(cup,rubber,0,0,0,.204,.114);
    ring(cup,rubber,0,-.044,0,.157,.052).rotation.x=pi/2;
    cyl(cup,gold,0,.063,0,.186,.018);
    cyl(cup,iron,0,.104,0,.178,.065,.148);
    cyl(cup,rubber,0,.14,0,.12,.02);
    ring(cup,gold,0,.151,0,.103,.007).rotation.x=pi/2;
    for(let i=-2;i<=2;i++)box(cup,gold,i*.025,.154,0,.01,.006,.105-Math.abs(i)*.032);
    for(const v of sides)ball(cup,silver,v*.145,.111,0,.014);
    box(head,silver,-.095,.231,s*.378,.081,.189,.035,.01);
    box(head,rubber,-.095,.265,s*.378,.108,.089,.059,.01);
  }
  const arch=[[-.095,.263,-.38],[-.095,.417,-.26],[-.095,.47,0],[-.095,.417,.26],[-.095,.263,.38]];
  for(let i=-2;i<=2;i++)tube(head,i===0?leather:rubber,arch.map(([x,y,z])=>[x+i*.024,y,z]),.027);
  tube(g,rubber,[[.46,.394,.43],[.57,.14,.53],[.861,.021,.522],[1.21,.016,.68],[1.14,.005,.9],
    [1.01,-.14,.955],[.9,-.658,.93],[1.43,-1.03,.86],[2.16,-1.046,.52],[2.64,-.33,.191]],.015,86);
  belt(g,-.645,.647,.44,.143);
  belt(g,.059,.812,.425,.106);
  return wings;
}
