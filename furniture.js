import * as T from 'three';
import {syringes} from './syringes.js';
import { pi,sides,rnd,group,box,ball,cyl,ring,rod,tube,paint,lit,halo,shadow,
  movable,texture,stencilled,steel,iron,silver,gold,rust,enamel,leather,rubber } from './studio.js';

const walnut=paint(0x39271f,.55), graphite=paint(0x272321,.72);
const copper=paint(0xb67447,.36,.64);

export function chair(world){
  const g=group(world);
  const grain=texture(512,512,(c,w,h)=>{
    c.fillStyle='#543529';c.fillRect(0,0,w,h);
    for(let i=0;i<80000;i++){
      c.fillStyle=i%2?'#160a0733':'#e7b89021';
      c.fillRect(rnd()*w,rnd()*h,2,1);
    }
  });
  const hide=paint(0xffffff,.48,.04,{map:grain,bumpMap:grain,bumpScale:.0018});
  const welt=paint(0x88604a,.68);
  shadow(g,0,.023,0,4.5,4.7);
  box(g,graphite,0,.22,.11,2.4,.4,2.27,.1);
  box(g,hide,0,.548,.08,2.65,.47,2.54,.12);
  box(g,hide,0,.868,.01,2.07,.424,2.4,.167);
  const back=group(g,0,1.3,1.28);
  back.rotation.x=.13;
  box(back,hide,0,0,0,2.04,1.42,.45,.205);
  box(back,hide,0,.47,-.045,2.09,.49,.5,.195);
  for(const s of sides){
    box(g,hide,s*1.18,.79,.05,.444,1.07,2.42,.143);
    box(g,hide,s*1.18,1.306,.016,.493,.259,2.31,.119);
    tube(g,welt,[[s*1.4,1.26,-1],[s*1.425,1.26,-.77],[s*1.425,1.26,.82],[s*1.38,1.26,1.09]],.009);
    tube(back,welt,[[s*.87,-.57,.196],[s*.89,-.32,.206],[s*.89,.218,.204],[s*.88,.45,.205]],.009);
    tube(back,welt,[[s*.9,.405,.196],[s*.88,.61,.173],[s*.78,.69,.113],[0,.698,.088]],.009);
  }
  // The model's local +X points towards the screen.
  return group(world);
}

export const scents=[];
export function consoleUnit(world){
  const g=group(world,0,0,-3.69);
  box(g,graphite,0,.441,0,8.62,.782,.89,.02);
  box(g,walnut,0,.86,0,8.72,.071,.96,.019);
  for(let i=0;i<10;i++)box(g,paintDoor,(i-4.5)*.855,.466,.458,.84,.708,.044,.009);
  const projector=group(g,0,.909,.04);
  box(projector,silver,0,.142,0,.93,.275,.58,.033);
  box(projector,iron,0,.135,.29,.88,.231,.016,.015);
  for(let i=0;i<15;i++)box(projector,rubber,-.393+i*.027,.138,.311,.014,.159,.013);
  for(const [z,r,m] of [[.31,.108,silver],[.332,.092,rubber],[.345,.068,iron]])
    cyl(projector,m,.232,.145,z,r,.03).rotation.x=pi/2;
  ball(projector,steel,.212,.172,.371,.014);
  const lamp=group(g,-2.98,.9,.03);
  const marble=texture(256,256,(c,w,h)=>{
    c.fillStyle='#b59577';c.fillRect(0,0,w,h);
    for(let i=0;i<55;i++){
      const y=rnd()*h;
      c.strokeStyle=i%2?'#49362655':'#f1ceb76e';c.beginPath();
      for(let x=0;x<w;x+=5)c.lineTo(x,y+.24*x+6*Math.sin(x*.06)+3*rnd());
      c.stroke();
    }
  });
  cyl(lamp,paint(0xffffff,.32,0,{map:marble}),0,.191,0,.114,.38);
  cyl(lamp,copper,0,.42,0,.019,.13);
  const dome=new T.Mesh(new T.SphereGeometry(.362,48,18,0,2*pi,0,pi/2),paint(0x74513c,.33,.68));
  dome.scale.y=.74;dome.position.y=.488;lamp.add(dome);
  cyl(lamp,lit(0xffdfab),0,.485,0,.35,.013);
  ring(lamp,copper,0,.485,0,.36,.011).rotation.x=pi/2;
  halo(lamp,0,.42,.04,.95,0xffbf79,.28);
  const vase=group(g,-3.59,.897,.02);
  const ceramic=paint(0x896955,.76);
  ball(vase,ceramic,0,.19,0,.178,.207,.178);
  cyl(vase,ceramic,0,.365,0,.097,.117,.071);
  const leaf=paint(0xbd5924,.78);
  for(let i=0;i<11;i++){
    const dx=rnd()*.8-.43, dy=.75+rnd()*.64,dz=rnd()*.33-.16;
    rod(vase,walnut,[0,.388,0],[dx,dy,dz],.008,.003,6);
    for(let j=0;j<6;j++){
      const f=.54+j*.085,x=f*dx,y=.388+(dy-.388)*f,z=dz*f;
      const end=x+(j%2?1:-1)*(.05+.08*rnd());
      rod(vase,walnut,[x,y,z],[end,y+.093,z],.004,.002,5);
      ball(vase,leaf,end,y+.096,z,.019,.036,.014).rotation.z=j%2?-.69:.69;
    }
  }
  const tray=group(g,2.85,.905,.124);
  box(tray,walnut,0,.031,0,.968,.063,.425,.014);
  box(tray,copper,0,.063,.205,.96,.027,.014);
  const glass=paint(0xe7d2b7,.17,.1,{transparent:true,opacity:.32,depthWrite:false});
  for(const s of [-1,0,1]){
    const vial=group(tray,s*.249,.065,0);
    cyl(vial,glass,0,.123,0,.085,.244,.079);
    cyl(vial,s===0?copper:walnut,0,.079,0,.066,.148);
    const lid=group(vial,0,.257,0);
    cyl(lid,iron,0,0,0,.055,.055);
    ball(lid,rubber,0,.053,0,.032,.066,.032);
    if(s){vial.userData.lid=lid;scents.push(movable(vial))}
  }
  return movable(lamp);
}
const paintDoor=paint(0x3e322b,.58);

export function cart(world){
  const g=group(world,2.419,0,.829);
  g.rotation.y=-.32;
  shadow(g,0,.004,0,3,1.9);
  for(const y of [.342,1.14]){
    box(g,steel,0,y,0,1.68,.071,1.16,.031);
    for(const s of sides){
      box(g,silver,0,y+.045,s*.566,1.69,.048,.025);
      box(g,silver,s*.823,y+.045,0,.026,.048,1.15);
    }
  }
  for(const s of sides)for(const z of sides){
    cyl(g,steel,s*.787,.699,z*.518,.033,1.094);
    ring(g,rubber,s*.787,.102,z*.518,.081,.024);
  }
  tube(g,silver,[[-.795,1.16,-.536],[-.795,1.365,-.467],[-.795,1.37,0],[-.795,1.365,.466],[-.795,1.16,.536]],.026);
  for(let i=0;i<3;i++)box(g,i===1?enamel:rust,-.462+.46*i,.514,0,.407,.274,.83,.03);
  // Fixed theatre props on the instrument tray.
  const tray=group(g,0,1.196,0);
  for(let i=0;i<3;i++){
    const x=-.663+i*.148;
    cyl(tray,rust,x,0,.276,.022,.184).rotation.x=pi/2;
    tube(tray,silver,[[x,0,.236],[x,0,-.074],[x+.035,.012,-.178],[x+.08,.042,-.104]],.009);
  }
  for(let i=0;i<2;i++){
    const x=-.189+.258*i;
    for(const s of sides){
      ring(tray,silver,x+s*.05,.01,.284,.047,.01).rotation.x=pi/2;
      tube(tray,i?rust:silver,[[x+s*.05,.013,.235],[x,.02,.018],[x-s*.035,.024,-.129],[x-s*.02,.028,-.22]],.014);
    }
    ball(tray,gold,x,.036,.018,.021);
  }
  box(tray,steel,.271,.012,-.048,.119,.022,.524);
  for(let i=0;i<23;i++)box(tray,silver,.201,.013,.18-.021*i,.029,.012,.014).rotation.y=.5;
  box(tray,leather,.27,.026,.314,.092,.049,.218,.019);
  const glass=paint(0xdbffed,.13,.28,{transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide});
  const items=syringes.map(({name,color,key},i)=>{
    const x=.413+i*.159;
    const item=group(tray,x,.062,-.102);
    item.name=name;
    item.scale.set(.87,.87,1);
    const fluid=lit(color);
    cyl(item,glass,0,0,0,.057,.322).rotation.x=pi/2;
    const liquid=group(item,0,0,-.151);
    liquid.name='liquid';
    rod(liquid,fluid,[0,0,0],[0,0,.232],.041);
    rod(item,silver,[0,0,-.362],[0,0,-.148],.011);
    const plunger=group(item);
    plunger.name='plunger';
    rod(plunger,iron,[0,0,.068],[0,0,.252],.023);
    for(let j=0;j<4;j++) ring(item,iron,0,0,-.112+.049*j,.058,.004);
    ring(item,silver,0,0,.151,.067,.012);
    cyl(plunger,fluid,0,0,.261,.064,.026).rotation.x=pi/2;
    halo(item,0,.05,0,.29,color,.35);
    stencilled(tray,key,x,.003,.245,.144,.082,'#0e201c',color).rotation.x=-pi/2;
    return movable(item);
  });
  for(let i=0;i<2;i++){
    const z=-.377-.083*i;
    box(tray,steel,-.308,.028,z,.598,.037,.048);
    for(const s of sides)box(tray,silver,-.308+.292*s,.069,z,.033,.112,.052);
  }
  return items;
}

// Draw a copy in the player's view only, outside the two retinal renders.
export function syringeView(items){
  const layer=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.01,6);
  eye.position.z=2;
  layer.add(new T.HemisphereLight(0xfff8e6,0xa88b73,2));
  const light=new T.DirectionalLight(0xffefd7,2.4);
  light.position.set(-1,2,2);layer.add(light);
  const axis=new T.Vector3(.53,-.78,.43).normalize();
  const copies=[];
  return (renderer,state)=>{
    if(state.held<0&&state.effect<0)return;
    const age=performance.now()/1000-state.started;
    const injecting=state.held<0&&state.effect>=0&&age<.65;
    if((state.held<0&&!injecting)||state.kit?.held)return;
    const id=injecting?state.effect:state.held;
    if(!copies[id]){
      const model=items[id].clone();
      model.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);
      model.traverse(o=>{if(o.isSprite)o.visible=false});
      copies[id]={model,liquid:model.getObjectByName('liquid'),plunger:model.getObjectByName('plunger')};
      layer.add(model);
    }
    for(const entry of copies)if(entry)entry.model.visible=entry===copies[id];
    const {model,liquid,plunger}=copies[id];
    const scale=Math.min(.91,innerWidth/innerHeight*1.06);
    const push=injecting?T.MathUtils.smoothstep(age,.16,.43):0;
    const reach=injecting?T.MathUtils.smoothstep(age,0,.16)-T.MathUtils.smoothstep(age,.43,.65):0;
    plunger.position.z=-.095*push;
    liquid.scale.z=1-.095*push/.232;
    model.scale.set(.72,.72,1).multiplyScalar(scale);
    model.position.copy(axis).multiplyScalar(scale*(.54-.178*reach));
    if(injecting)model.position.y-=1.35*T.MathUtils.smoothstep(age,.46,.65);
    eye.right=innerWidth/innerHeight;eye.left=-eye.right;eye.updateProjectionMatrix();
    const clear=renderer.autoClear;renderer.autoClear=false;
    try{renderer.clearDepth();renderer.render(layer,eye)}finally{renderer.autoClear=clear}
  };
}

export function speakers(world){
  const cones=[];
  for(const s of sides){
    const g=group(world,s*3.66,0,-1.62);
    g.rotation.y=-s*.86;
    box(g,rubber,0,.862,0,.916,1.724,.624,.043);
    for(const y of [.493,1.189]){
      const r=y<1?.365:.24;
      ring(g,iron,0,y,.315,r,.041);
      ring(g,rust,0,y,.322,r+.048,.011);
      const cone=group(g,0,y,.287);
      ball(cone,iron,0,0,0,r,.96*r,.052);
      ball(cone,rubber,0,0,.032,r*.442,r*.442,.089);
      cones.push(movable(cone));
    }
    ball(g,lit(0xff9b54),-.333,1.544,.313,.02);
  }
  return cones;
}
