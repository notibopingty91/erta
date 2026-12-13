import * as T from 'three';
import { pi,sides,rnd,group,box,ball,cyl,ring,rod,panel,tube,paint,lit,halo,texture,
  stencilled,steel,iron,silver,gold,rust,enamel,rubber,tileMap } from './studio.js';

function door(world) {
  const door=group(world,-5.015,0,-1.961);
  door.rotation.y=pi/2;
  box(door,iron,0,1.595,0,2.273,3.19,.168);
  box(door,rust,0,1.546,.111,2.062,3.08,.157,.039);
  for(const s of sides){
    box(door,iron,s*.818,1.467,.217,.084,2.852,.046);
    for(let i=0;i<10;i++)ball(door,steel,s*.821,.154+.297*i,.238,.031);
    for(const y of [.501,2.511])box(door,steel,1.01,y,.217,.152,.39,.166);
  }
  box(door,iron,0,2.283,.21,1.046,.6,.114);
  for(let i=0;i<10;i++)box(door,enamel,0,2.044+i*.052,.293,.916,.02,.031);
  stencilled(door,'B - 07',0,1.756,.201,.85,.247);
  tube(door,silver,[[-.602,1.369,.189],[-.602,1.318,.34],[-.602,.925,.346],[-.602,.889,.192]],.034);
  box(door,iron,0,3.37,.094,.681,.191,.171);
  box(door,lit(0xff7c3d),0,3.37,.193,.515,.101,.038);
  halo(door,0,3.37,.243,1.5,0xff682b,.46);
}

function lightbox(world) {
  const g=group(world,-.303,2.415,-4.105);
  box(g,rust,0,0,0,2.935,1.518,.149,.032);
  const map=texture(1024,512,(c,w,h)=>{
    c.fillStyle='#b8d7bb';c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){
      c.save();c.translate(i*248+139,239+rnd()*24);c.rotate((rnd()-.5)*.084);
      c.fillStyle='#0a2621';c.fillRect(-116,-194,232,388);
      c.strokeStyle='#c2f0cf9a'; c.lineCap='round';
      c.shadowColor='#ddffde';c.shadowBlur=12;
      function bone(x,y,a,b,start=0,end=2*pi,width=6,rot=0){
        c.lineWidth=width;c.beginPath();c.ellipse(x,y,a,b,rot,start,end);c.stroke();
      }
      if(i===1){
        bone(0,-37,83,106,0,pi*2,9);
        bone(0,37,63,93,.13,3,7);
        for(const s of sides){
          bone(s*35,12,25,24);bone(s*9,48,5,14);
          bone(s*38,-68,37,52,2,4,3);
        }
        for(let j=0;j<10;j++)bone(-31+j*7,94,2,8,0,pi*2,3);
      }else{
        for(let j=0;j<21;j++)bone(i===3?29*Math.sin(j*.23):0,-161+j*16,11,6,0,2*pi,4);
        for(const s of sides)for(let k=0;k<10;k++){
          c.save();c.scale(s,1);
          if(i===3)bone(41,98,33,66,0,pi*2,1,-.459+k*.011);
          else bone(5,-124+k*25,58+37*Math.sin(k*.26),31,4.76,7.66,6,.391);
          c.restore();
        }
      }
      c.restore();
    }
    for(let i=0;i<18000;i++){
      c.fillStyle=rnd()>.5?'#ffffff18':'#0106041d';c.fillRect(w*rnd(),h*rnd(),2,2);
    }
  });
  panel(g,new T.MeshBasicMaterial({map}),0,0,.079,2.787,1.397);
  for(let i=0;i<8;i++)box(g,iron,-1.184+i*.341,.65,.092,.068,.168,.04);
  halo(g,0,0,.144,4.7,0x77ffd1,.135);
  box(g,enamel,0,-1.891,.219,3.13,1.033,.718,.025);
  box(g,steel,0,-1.33,.251,3.23,.118,.818,.019);
  for(let x=-1.24;x<1.46;x+=.625)for(let y=-2.21;y<-1.39;y+=.331){
    box(g,iron,x,y,.593,.59,.312,.049);
    box(g,enamel,x,y,.625,.573,.29,.045);
    box(g,silver,x,y,.696,.228,.027,.077);
  }
  for(const x of [-1.352,-1.039,1.198,1.43]){
    cyl(g,rust,x,-1.109,.38,.089,.323);
    cyl(g,iron,x,-.92,.38,.047,.067);
  }
}

function curtain(world){
  const g=group(world,1.945,0,-3.124);
  g.rotation.y=-.64;
  rod(g,steel,[-.981,3.891,0],[1.3,3.891,0],.03);
  const material=paint(0x9ca99e,.235,.25,{side:T.DoubleSide,transparent:true,opacity:.57,depthWrite:false});
  for(let j=0;j<10;j++){
    const x=-.854+j*.213;
    ring(g,rust,x,3.838,0,.092,.014).rotation.y=pi/2;
    const geo=new T.PlaneGeometry(.246,3.47,12,24);
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=i%13/12,v=Math.floor(i/13)/24;
      const tear=j===2||j===6?.816*Math.pow(1-u,3):0;
      pos.setXYZ(i,pos.getX(i)+Math.sin(4*v+j)*.04, pos.getY(i)+v**6*(tear+.163*rnd()),
        .094*Math.cos(u*2*pi)+.052*Math.sin(6*v+u*3)+rnd()*.015);
    }
    geo.computeVertexNormals();
    const sheet=new T.Mesh(geo,material);
    sheet.position.set(x,2.045,.04*j);
    g.add(sheet);
  }
}

export function basement(world){
  const tile=tileMap(false);
  const floor=tileMap(true);
  function wall(x,y,z,w,h,ry,rx=0) {
    const map=(rx?floor:tile).clone();
    map.repeat.set(w/3.08,h/3.08);
    const m=paint(rx?0x99978c:0xe9dfcc,rx?.34:.59,.1,{map,bumpMap:map,bumpScale:.005});
    const p=panel(world,m,x,y,z,w,h);
    p.rotation.set(rx,ry,0);
    p.castShadow=false;
  }
  wall(0,0,0,10.4,8.6,0,-pi/2);
  for(const s of sides){
    wall(0,2.35,s*4.28,10.4,4.7,s>0?pi:0);
    wall(s*5.16,2.35,0,8.6,4.7,-s*pi/2);
    box(world,iron,0,.121,s*4.218,10.27,.242,.11);
    box(world,iron,s*5.086,.12,0,.125,.24,8.561);
  }
  box(world,enamel,0,4.76,0,10.32,.132,8.56);
  for(let i=0;i<5;i++){
    const z=-3.94+i*1.72;
    box(world,iron,0,4.606,z,10.312,.221,.214);
    rod(world,i%2?rust:enamel,[-5,4.294,z],[5,4.294,z],.085);
    for(let x=-4;x<5;x+=1.392)rod(world,iron,[x,4.294,z],[x+.084,4.294,z],.128);
  }
  for(const x of [-4.94,-4.589,-2.016,1.313,3.779,4.2]){
    tube(world,rust,[[x,0,-4.08],[x,3.319,-4.08],[x,3.938,-3.826],[x,4.104,-2.986],[x,4.104,4.246]],.086);
    for(let i=0;i<5;i++)cyl(world,iron,x,.544+i*.728,-4.08,.119,.09);
    ring(world,rust,x,1.3,-3.898,.176,.027);
  }
  for(const [x,z,n] of [[-2.37,1.26,16],[-2.08,1.11,12],[2.67,-.301,13],[3.3,-2,18],[-3.195,-1.71,21],[-1.954,-2.462,17],[2.944,1.537,10]]){
    const chain=group(world,x,4.63,z);
    for(let i=0;i<n;i++){
      const link=ring(chain,i%3?iron:rust,0,-i*.137,0,.064,.017);
      link.rotation.y=i%2?1.39:.24;
      link.scale.y=1.48;
    }
  }
  door(world);
  lightbox(world);
  curtain(world);
}
