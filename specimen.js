import * as T from 'three';
import { group,mesh,paint,texture,ball,cyl,rod,box,tube,ring,shadow,pi,sides,rnd,
  bake,movable,V,leather,rubber,iron,silver,gold } from './studio.js';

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
  bake(pivot);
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
  const perch=group(table,0,1.08,0);
  const g=group(perch);
  const phones=group(perch), cable=group(perch);
  const legs=[], feelers=[], straps=[];
  const baseShadow=group(perch);
  const shell=paint(0x25312e,.33,.52), hair=paint(0x14150e), band=paint(0x594a29,.54,.42);
  const eye=compoundEye();
  shadow(baseShadow,0,.004,0,2.7,1.48);
  for(let i=0;i<7;i++){
    const r=Math.sqrt(1-((i-2.1)/4.3)**2);
    ball(g,i%2?shell:band,-.32-.113*i,.415-.019*i,0,.203,r*.272,r*.285);
  }
  ball(g,shell,.073,.475,0,.403,.337,.332);
  for(let i=0;i<240;i++){
    const a=rnd()*2*pi,b=rnd()*pi,x=Math.cos(a)*Math.sin(b),y=Math.cos(b),z=Math.sin(a)*Math.sin(b);
    rod(g,hair,[.073+x*.391,.475+y*.33,z*.32],[.052+x*.43,.49+y*.372,z*.369],.005,.0004,4);
  }
  bake(g);
  const head=group(g,.557,.535,0);
  ball(head,shell,0,0,0,.277,.29,.327);
  const wings=[];
  for(const s of sides){
    ball(head,eye,.146,.039,.194*s,.195,.228,.161).rotation.y=-s*.39;
    const antenna=group(head,.207,.11,.041*s);
    feelers.push(antenna);
    tube(antenna,hair,[[0,0,0],[.104,.095,.009*s],[.193,.135,.055*s]],.009);
    ball(antenna,band,.193,.135,.055*s,.014);
    ball(head,rubber,.23,-.123,.042*s,.082,.043,.039).rotation.z=-.59;
    // Three articulated leg pairs, with tarsi resting on the tabletop.
    for(const [i,x] of [-.22,.04,.28].entries()){
      const knee=[x+(i-1)*.33,.435-i*.03,s*(.432+.042*i)];
      const ankle=[x+(i-1)*.61,.055,s*(i===1?.71:.593)];
      const foot=[ankle[0]+(i-1)*.19-.045,.021,ankle[2]+s*.08];
      const leg=group(g,x,.337,s*.155);
      const shank=group(leg,-x,-.337,-s*.155);
      rod(shank,shell,[x,.337,s*.155],knee,.071,.047);
      ball(shank,band,...knee,.052);
      const shin=group(shank,...knee);
      const distal=group(shin,...knee.map(x=>-x));
      rod(distal,hair,knee,ankle,.042,.022);
      for(let j=0;j<6;j++){
        const p=knee.map((v,k)=>v+(ankle[k]-v)*(j+1)/7);
        rod(distal,hair,p,[p[0]-.04,p[1]-.041,p[2]+s*.045],.007,.001,4);
      }
      ball(distal,shell,...ankle,.033);
      rod(distal,rubber,ankle,foot,.026,.015);
      ball(distal,hair,...foot,.046,.017,.024);
      const mark=group(baseShadow);
      shadow(mark,0,.003,0,.23,.135);
      legs.push({leg,mark,shank,distal,shin,foot:V(foot),side:s,
        upper:V(knee).sub(leg.position),lower:V(foot).sub(V(knee))});
    }
    wings.push(wing(g,s));
    const cup=group(phones,-.095,.035,s*.341);
    cup.rotation.x=s*pi/2;
    cyl(cup,rubber,0,0,0,.204,.114);
    ring(cup,rubber,0,-.044,0,.157,.052).rotation.x=pi/2;
    cyl(cup,gold,0,.063,0,.186,.018);
    cyl(cup,iron,0,.104,0,.178,.065,.148);
    cyl(cup,rubber,0,.14,0,.12,.02);
    ring(cup,gold,0,.151,0,.103,.007).rotation.x=pi/2;
    for(let i=-2;i<=2;i++)box(cup,gold,i*.025,.154,0,.01,.006,.105-Math.abs(i)*.032);
    for(const v of sides)ball(cup,silver,v*.145,.111,0,.014);
    box(phones,silver,-.095,.231,s*.378,.081,.189,.035,.01);
    box(phones,rubber,-.095,.265,s*.378,.108,.089,.059,.01);
  }
  const arch=[[-.095,.263,-.38],[-.095,.417,-.26],[-.095,.47,0],[-.095,.417,.26],[-.095,.263,.38]];
  for(let i=-2;i<=2;i++)tube(phones,i===0?leather:rubber,arch.map(([x,y,z])=>[x+i*.024,y,z]),.027);
  tube(cable,rubber,[[.46,.394,.43],[.57,.14,.53],[.861,.021,.522],[1.21,.016,.68],[1.14,.005,.9],
    [1.01,-.14,.955],[.9,-.658,.93],[1.43,-1.03,.86],[2.16,-1.046,.52],[2.64,-.33,.191]],.015,86);
  for(const [x,h,r,w] of [[-.645,.664,.44,.143],[.059,.827,.425,.106]]){
    const hinge=group(perch,x,0,-r);
    const loop=group(hinge,-x,0,r);
    belt(loop,x,h,r,w);
    straps.push(hinge);
  }
  for(const part of [phones,...straps,...legs.map(({distal})=>distal)])bake(part);
  for(const {leg} of legs)leg.userData.sensor=5;
  for(const wing of wings)wing.userData.sensor=4;
  for(const antenna of feelers)antenna.userData.sensor=3;
  const mouth=group(head,.215,-.16,0);
  rod(mouth,band,[0,0,0],[.31,-.15,0],.033,.021);
  ball(mouth,paint(0x714338),.31,-.15,0,.05,.039,.046);
  const drop=ball(g,paint(0xffcf65,.13,.09,{emissive:0xcf6900,emissiveIntensity:.75}),
    .99,.22,.295,.073,.087,.073);
  const grains=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xf2e5ad,size:.021}));
  const dust=[];
  for(let i=0;i<80;i++){
    const a=2.4*i,b=(i%11)/11;
    dust.push(.08+.365*b*Math.cos(a),.475+.337*Math.sqrt(1-b*b),.33*b*Math.sin(a));
  }
  grains.geometry.setAttribute('position',new T.Float32BufferAttribute(dust,3));g.add(grains);
  movable(perch);
  phones.position.copy(head.position);
  const remoteLead=group(perch);
  tube(remoteLead,rubber,[[-1.28,.058,.48],[-1.48,.032,.72],[-1.51,-.14,.91],
    [-1.17,-.991,.984],[.434,-1.052,1.11],[2.16,-1.046,.52],[2.64,-.33,.191]],.015,78);
  movable(remoteLead);
  remoteLead.visible=false;
  const hover=V([0,0,0]);
  const start=head.position.clone();
  const parked=V([-1.165,.306,.32]);
  return {body:g,mouth,drop, phones, straps, wings, head, legs, feelers, animate(state){
    if(state.dead){g.position.set(state.flight.x,state.flight.y,state.flight.z);return}
    const {flight,angle,channels,sleep,phase,open,headset,watch}=state;
    const [hearing,vision,touch,motion,awake]=channels;
    const brush=state.brush||0,zone=state.brushZone;
    const flying=state.air, wingDrive=state.wing??motion, legDrive=state.leg??motion;
    grains.geometry.setDrawRange(0,Math.floor(80*(state.motion?.dust||0)));
    const seek=state.reach||0;
    drop.visible=state.drop>.035;
    drop.scale.set(.073,.087,.073).multiplyScalar(Math.max(.001,state.drop||0));
    mouth.scale.x=.12+.88*seek;mouth.scale.y=.35+.65*seek;
    const movement=(state.free?1:.36)*(1-.94*sleep);
    const jerk=state.jerk*movement;
    const twitch=movement*Math.sin(phase*2.7)*motion;
    hover.set(flight.x,flight.y+.088*jerk+.016*movement*motion*Math.sin(phase),flight.z);
    g.position.copy(hover);
    g.scale.setScalar(1-.66*open);
    g.rotation.set(.052*twitch+(state.motion?.bank||0)*flying,angle+.03*twitch,.047*jerk-.024*sleep);
    head.position.copy(start);
    head.position.x-=.113*(state.withdraw||0);
    head.position.y+=.029*twitch-.088*sleep+.018*awake;
    const visualResponse=vision*(1-.95*sleep);
    head.rotation.z=.21*watch+.105*visualResponse-.25*sleep+.11*twitch+.135*jerk+.39*(state.withdraw||0);
    const look=state.free?Math.atan2(.595+flight.z,Math.max(.4,1.58-flight.x))-angle:0;
    head.rotation.y=T.MathUtils.clamp(look,-.78,.78)*watch+.07*movement*hearing*Math.sin(phase);
    head.rotation.y=T.MathUtils.lerp(head.rotation.y,-.57,seek);
    head.rotation.z=T.MathUtils.lerp(head.rotation.z,0,seek);
    for(let i=0;i<2;i++){
      const sign=i===0?-1:1;
      wings[i].rotation.z=-.2+.49*sleep-.17*wingDrive;
      wings[i].rotation.x=sign*(.205+movement*Math.sin(phase*4.3)*(.028+wingDrive*.54+flying*.55));
      if(i===1&&state.sample?.song&&state.sample.wing>0)wings[i].rotation.x=1.5;
      feelers[i].rotation.z=movement*Math.sin(phase*3+i)*(.057+awake*.255+touch*.35)-.31*sleep;
      feelers[i].rotation.z+=visualResponse*(.33+.18*Math.sin(phase*2+i));
      if(zone==='wing')wings[i].rotation.y=sign*(.51-.44*brush);
      else wings[i].rotation.y=sign*.51;
      if(zone==='antenna'||zone==='head')feelers[i].rotation.z+=brush*.88;
      feelers[i].rotation.y=sign*movement*.14*Math.sin(phase);
      straps[i].rotation.x=-1.52*open;
      straps[i].scale.z=1-.94*open;
    }
    legs.forEach(({leg,mark,distal,shin,upper,lower,foot,side},i)=>{
      shin.quaternion.identity();leg.rotation.y=0;
      leg.rotation.x=side*(-.54*flying+.32*movement*legDrive*Math.sin(phase*2+i*2.35)-.18*jerk);
      leg.rotation.z=.16*movement*legDrive*Math.sin(phase+i);
      if(state.free&&state.motion){
        const m=state.motion,phase=m.stride+(i%2)*Math.PI;
        if(m.mode==='marche'){
          // Solve a two-link chain from the hip to the alternating tripod targets.
          const target=foot.clone().sub(leg.position);
          target.x+=.105*Math.cos(phase);
          target.y+=.105*Math.max(0,Math.sin(phase));
          const u=upper.length(),l=lower.length();
          const d=T.MathUtils.clamp(target.length(),Math.abs(u-l)+.001,u+l-.001);
          const axis=target.normalize(),along=(u*u+d*d-l*l)/(2*d);
          const up=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize();
          const knee=axis.clone().multiplyScalar(along).addScaledVector(up,Math.sqrt(Math.max(0,u*u-along*along)));
          const end=axis.multiplyScalar(d).sub(knee);
          leg.quaternion.setFromUnitVectors(upper.clone().normalize(),knee.normalize());
          shin.quaternion.setFromUnitVectors(lower.clone().normalize(),end.applyQuaternion(leg.quaternion.clone().invert()).normalize());
        }
        if(m.mode==='toilettage'&&i%3===2){
          leg.rotation.x=-side*(.98+.26*Math.sin(state.phase*6));leg.rotation.z=.6;
        }
      }
      if(brush>.01){
        if(zone==='leg')leg.rotation.x-=side*.52*brush;
        if((zone==='head'||zone==='antenna'||zone==='thorax')&&i%3===2){
          leg.rotation.x-=side*brush*(.81+.24*Math.sin(phase*6));leg.rotation.z+=.51*brush;
        }
      }
      distal.updateWorldMatrix(true,false);
      mark.position.copy(foot).applyMatrix4(distal.matrixWorld);
      baseShadow.worldToLocal(mark.position);
      mark.position.y=0;
    });
    baseShadow.visible=flight.y<.3 && Math.abs(flight.x)<.8 && Math.abs(flight.z)<.55;
    phones.position.copy(head.position).applyEuler(g.rotation).add(g.position).lerp(parked,1-headset);
    phones.position.y+=Math.sin(Math.PI*headset)*.84;
    phones.rotation.set(0,head.rotation.y*headset,head.rotation.z*headset+(1-headset)*1.57);
    cable.visible=headset>.5;
    remoteLead.visible=!cable.visible;
  }};
}
