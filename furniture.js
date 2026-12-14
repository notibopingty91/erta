import * as T from 'three';
import { pi,sides,rnd,group,box,ball,cyl,ring,rod,panel,tube,paint,lit,halo,shadow,
  movable,texture,stencilled,steel,iron,silver,gold,rust,enamel,porcelain,leather,rubber } from './studio.js';

export function operatingTable(world) {
  const g=group(world);
  g.rotation.y=-.19;
  shadow(g,0,.005,0,5.6,3.8);
  box(g,iron,0,.09,0,1.63,.18,1.12,.07);
  box(g,steel,0,.211,0,1.48,.13,.99,.04);
  box(g,enamel,0,.54,0,.805,.63,.61,.05);
  for(let i=0;i<6;i++)box(g,iron,0,.32+i*.08,0,.836,.023,.63);
  cyl(g,steel,0,.843,0,.46,.17);
  box(g,iron,0,.934,0,3.28,.157,1.63,.047);
  for(const s of sides){
    rod(g,silver,[-1.59,.898,s*.862],[1.59,.898,s*.862],.03);
    for(let i=-1.5;i<1.6;i+=.3)box(g,rust,i,.926,s*.853,.063,.112,.063,.01);
    box(g,steel,s*1.231,1.026,0,.804,.108,1.771,.04);
    box(g,leather,s*1.392,1.084,0,.145,.024,1.78,.008);
    for(const z of sides){
      const hanging=box(g,leather,s*1.392,.815,z*.911,.146,.56,.035,.017);
      hanging.rotation.z=s*.07;
      for(let j=0;j<4;j++)ball(g,iron,s*1.38,.618+j*.065,z*.932,.014);
      box(g,gold,s*1.392,.963,z*.932,.18,.091,.032,.01);
      box(g,leather,s*1.392,.96,z*.953,.137,.057,.012);
    }
  }
  box(g,steel,0,1.026,0,1.633,.108,1.771,.039);
  ring(g,rust,.18,.586,.473,.23,.023);
  rod(g,steel,[.18,.586,.28],[.18,.586,.574],.044);
  for(let i=0;i<3;i++)rod(g,rust,[.18,.586,.473],[.18+.23*Math.cos(2*pi*i/3),.586+.23*Math.sin(2*pi*i/3),.473],.017);
  return g;
}

export function operatingLight(world) {
  const g=group(world,-.41,3.15,-.24);
  rod(g,enamel,[1.52,1.59,-.41],[1.52,.68,-.41],.095);
  rod(g,steel,[1.52,.68,-.41],[0,.54,0],.075);
  for(const x of [0,1.52])cyl(g,rust,x,.54+x*.09,-x*.27,.123,.23);
  rod(g,iron,[0,.54,0],[0,0,0],.072);
  const lamp=group(g);
  lamp.rotation.x=-.48;
  lamp.rotation.z=.21;
  cyl(lamp,enamel,0,.13,0,.796,.266,.494,64);
  cyl(lamp,iron,0,-.013,0,.776,.042,.776,64);
  ring(lamp,silver,0,.003,0,.785,.033).rotation.x=pi/2;
  for(let i=0;i<6;i++){
    const x=.49*Math.sin(i*pi/3),z=.49*Math.cos(i*pi/3);
    cyl(lamp,steel,x,-.055,z,.235,.082,.248);
    ring(lamp,gold,x,-.096,z,.207,.018).rotation.x=pi/2;
    ball(lamp,lit(0xe4ffb9),x,-.087,z,.19,.058,.19);
    halo(lamp,x,-.147,z,.9,0xc0ff80,.42);
  }
  cyl(lamp,silver,0,-.068,0,.128,.09);
  cyl(lamp,porcelain,0,-.157,0,.045,.21);
  halo(lamp,0,-.24,0,3.38,0xc3ff96,.24);
  return movable(lamp);
}

export function chair(world){
  const g=group(world,-2.99,0,.04);
  g.rotation.y=.72;
  shadow(g,0,.004,0,2.4,2.6);
  box(g,iron,0,.533,0,1.14,.18,1.05,.05);
  box(g,leather,0,.677,0,1.02,.16,.96,.066);
  box(g,leather,0,1.41,-.49,1.02,1.51,.22,.07).rotation.x=-.13;
  box(g,rubber,0,1.938,-.34,.677,.339,.223,.09);
  for(const s of sides){
    rod(g,rust,[s*.506,.44,-.37],[s*.506,2.22,-.58],.044);
    for(const t of sides)rod(g,rust,[s*.454,0,t*.44],[s*.454,.6,t*.382],.052);
    rod(g,rust,[s*.583,.41,.35],[s*.583,1.01,.35],.036);
    box(g,leather,s*.561,1,.022,.195,.112,.94,.04);
    box(g,rubber,s*.561,1.02,.202,.219,.156,.13,.03);
    box(g,gold,s*.561,1.095,.2,.107,.026,.076);
    box(g,leather,s*.297,1.36,-.315,.135,1.42,.045).rotation.x=-.13;
    box(g,gold,s*.297,1.44,-.281,.161,.128,.039);
  }
  box(g,rubber,0,1.14,-.27,1.115,.169,.065);
}

export const scents=[];
export function shelves(world) {
  const g=group(world,-3.39,0,-3.46);
  g.rotation.y=.145;
  shadow(g,0,.008,0,4.7,2.6);
  const fluids=[0x868049,0x6a6e45,0x978354,0x7d974e].map(c=>paint(c,.23,.13));
  const glass=paint(0xdbffdd,.16,.27,{opacity:.19,transparent:true,depthWrite:false});
  for(const s of sides)for(const t of sides)box(g,rust,s*1.289,1.56,t*.302,.062,3.12,.066);
  for(let row=0;row<5;row++){
    const y=.32+.652*row;
    box(g,enamel,0,y,0,2.63,.067,.71);
    for(let i=-3;i<=3;i++){
      const jar=group(g,i*.365,y+.034,rnd()*.18-.092);
      if(row===2&&(i===1||i===-1)){movable(jar);scents.push(jar)}
      const h=.29+rnd()*.263,r=.112+rnd()*.061;
      cyl(jar,glass,0,h*.5,0,r,h);
      cyl(jar,fluids[Math.floor(rnd()*4)],0,h*.39,0,r*.946,h*.753);
      cyl(jar,iron,0,h,0,r*.94,.056);
      ring(jar,silver,0,h-.031,0,r*.91,.009).rotation.x=pi/2;
      if(rnd()<.62)box(jar,porcelain,0,h*.415,r*.957,r*1.19,.087,.015);
      if(scents.includes(jar)){movable(jar);jar.userData.lid=jar.children[2]}
    }
  }
}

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
  box(tray,steel,.296,.012,-.048,.119,.022,.524);
  for(let i=0;i<23;i++)box(tray,silver,.226,.013,.18-.021*i,.029,.012,.014).rotation.y=.5;
  box(tray,leather,.295,.026,.314,.092,.049,.218,.019);
  const glass=paint(0xdbffed,.13,.28,{transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide});
  const syringes=['Calmant','Sensibilisant'].map((name,i)=>{
    const color=i?'#ffa551':'#6addff';
    const item=group(tray,.507+i*.202,.039,-.102);
    const fluid=lit(color);
    cyl(item,glass,0,0,0,.057,.322).rotation.x=pi/2;
    rod(item,fluid,[0,0,-.151],[0,0,.081],.041);
    rod(item,silver,[0,0,-.362],[0,0,-.148],.011);
    rod(item,iron,[0,0,.068],[0,0,.252],.023);
    for(let j=0;j<4;j++) ring(item,iron,0,0,-.112+.049*j,.058,.004);
    ring(item,silver,0,0,.151,.067,.012);
    cyl(item,fluid,0,0,.261,.064,.026).rotation.x=pi/2;
    halo(item,0,.05,0,.385,color,.39);
    stencilled(tray,i?'02':'01',.51+.202*i,.003,.195,.16,.087,'#0e201c',color).rotation.x=-pi/2;
    return movable(item);
  });
  for(let i=0;i<2;i++){
    const z=-.377-.083*i;
    box(tray,steel,-.308,.028,z,.598,.037,.048);
    for(const s of sides)box(tray,silver,-.308+.292*s,.069,z,.033,.112,.052);
    const coil=Array.from({length:92},(_,k)=>{
      const r=.045+k*.0015;
      return [.609+r*Math.cos(k*.27),.019+.015*i,.307+r*Math.sin(k*.27)];
    });
    tube(tray,i?leather:rubber,coil,.013,112);
    rod(tray,leather,[.42,.027+i*.027,.5],[.782,.028+i*.027,.445],.023);
  }
  return syringes;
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
