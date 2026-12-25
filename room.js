import {context,software} from "./graphics.js";
import {installHealth} from './health.js';
import {mobile} from './mobile.js';
import {retina} from './vision.js';
import * as T from 'three';
import { game } from './game.js';
import { projection } from './projector.js';
import { monitor } from './monitor.js';
import { group,box,shadow,bake,attach,rnd,texture,steel,iron,gold,pi } from './studio.js';
import { basement,spots } from './basement.js';
import { chair,consoleUnit,cart,speakers,scents,syringeView } from './furniture.js';
import { sampleJar } from './brain.js';
import { specimen } from './specimen.js';

const $ = selector => document.querySelector(selector);
const canvas=$('#scene');
const renderer=new T.WebGLRenderer({canvas,context,alpha:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=!mobile;
renderer.shadowMap.needsUpdate=true;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.13;
const scene=new T.Scene();
scene.background=new T.Color(0x211c19);
scene.fog=new T.FogExp2(0x413731,.035);
const env=texture(512,256,(c,w,h)=>{
  c.fillStyle='#342d29';c.fillRect(0,0,w,h);
  c.fillStyle='#514a3c';c.fillRect(0,145,w,111);
  c.fillStyle='#ffebd4';c.fillRect(105,52,224,29);c.fillRect(340,91,29,53);
  c.fillStyle='#ffbb77';c.fillRect(17,74,37,48);
});
env.mapping=T.EquirectangularReflectionMapping;
scene.environment=env;
const world=group(scene);
basement(world);
const fixture=consoleUnit(world);
const seat=chair(world);
seat.rotation.y=pi/2;
const items=cart(world);
const drawSyringe=syringeView(items);
const cones=speakers(world);
const scope=monitor(group(world,-1.2,0,-.26));
const fly=specimen(seat);

const cabinet=group(world,2.73,0,-1.15);
cabinet.rotation.y=-.357;
box(cabinet,new T.MeshStandardMaterial({color:0x41312a}),0,.52,0,1.406,1.04,1.04,.057);
box(cabinet,steel,0,1.033,0,1.474,.096,1.092,.024);
for(let i=0;i<3;i++){
  box(cabinet,iron,0,.141+i*.241,.526,1.32,.224,.04);
  box(cabinet,gold,0,.141+i*.241,.58,.366,.029,.109);
}
shadow(cabinet,0,.004,0,2.9,1.9);
const lightBrain=sampleJar(cabinet);
cabinet.traverse(o=>{
  if(o.isPointLight||o.isSprite)(o.color||o.material.color).set(0xffbc75);
  if(o.material?.color.getHex()===0x82ffcd)o.material.color.set(0xffcc84);
});
bake(world);
scene.add(new T.HemisphereLight(0xfff1de,0xd1ae92,1.56));
const lamp=attach(scene,new T.SpotLight(0xffe6cc,15,7,1.23,.86,1.68),[.15,4.48,-.35]);
lamp.target=attach(scene,new T.Object3D(),[.215,.863,.114]);
lamp.castShadow=true;
lamp.shadow.mapSize.setScalar(software||mobile?512:1024);
lamp.shadow.bias=-.0004;
lamp.shadow.normalBias=.014;
lamp.shadow.camera.near=.20;
const lampFill=attach(scene,new T.PointLight(0xffb665,3.9,2.8),[-2.98,1.32,-3.55]);
for(const x of spots){
  const down=attach(scene,new T.SpotLight(0xffebd8,6,6,.64,.92,1.55),[x,4.52,-2.62]);
  down.target=attach(scene,new T.Object3D(),[x,1.94,-4.18]);
}
attach(scene,new T.PointLight(0xffad5c,10.6,4.9),[-4.34,.19,-1.34]);
attach(scene,new T.PointLight(0xffdbb6,12,6.7),[2.97,3.61,2.92]);
const dustPositions=Float32Array.from({length:450},(_,i)=>(rnd()-(i%3===1?0:.5))*(i%3===1?4.5:7.5));
const motes=new T.BufferGeometry();
motes.setAttribute('position',new T.BufferAttribute(dustPositions,3));
const dust=new T.Points(motes,new T.PointsMaterial({color:0xffe3be,size:.009,opacity:.38,transparent:true,depthWrite:false}));
scene.add(dust);

const camera=new T.PerspectiveCamera(59,1,.04,30);
camera.position.set(0,3.66,3.90);
camera.rotation.order='YXZ';
camera.lookAt(0,2.58,0);
const {tick,state}=game(camera,fly,items,scope.graph);
const screen=projection(scene,camera,state);
installHealth(state,canvas);
async function optional(name){
  let timer;
  try{
    return await Promise.race([
      import('./'+name+'.js'),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Délai dépassé')),5000)})
    ]);
  }catch(e){state.health.report(name+'.js',e);return null}
  finally{clearTimeout(timer)}
}
const [lab,kitModule,...tools]=await Promise.all(['lab','kit','snap','probe','bitter','feather'].map(optional));
try{lab?.instruments(state,canvas,scents)}catch(e){state.health.report('lab.js',e)}
if(!$('#eye')){
  $('#openLab').disabled=true;
  $('#facetsToggle').onclick=()=>{
    state.eye=!state.eye;
    $('#facetsToggle').setAttribute('aria-pressed',String(state.eye));
  };
}
let kit;
const installers=[tools[0]?.snap,tools[1]?.probe,tools[2]?.bitter,tools[3]?.feather].filter(Boolean);
try{
  if(installers.length)kit=kitModule?.instrumentsKit(scene,camera,state,fly,renderer,installers);
}catch(e){state.health.report('kit.js',e)}

const eyes=retina(renderer,scene,fly,state);
let saved=null;
$('#follow').onclick=()=>{
  if(saved){camera.position.copy(saved.position);camera.quaternion.copy(saved.quaternion);saved=null}
  else saved=camera.clone();
  $('#follow').setAttribute('aria-pressed',String(!!saved));
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ceiling=mobile?720000:2100000;
let budget=software?340000:mobile?480000:ceiling;
function resize() {
  renderer.setPixelRatio(Math.min(mobile?1.35:1.65,devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.fov=64+Math.max(0,Math.min(31,27/camera.aspect-24));
  camera.updateProjectionMatrix();
}
if(software||mobile){
  // Keep the lights and shadow receivers, simplify specular shading on CPU-only devices.
  const surfaces=new Map();
  scene.traverse(o=>{
    const m=o.material;
    if(!m?.isMeshStandardMaterial)return;
    if(m.map)m.map.anisotropy=1;
    if(!surfaces.has(m)){
      surfaces.set(m,new T.MeshPhongMaterial({
        vertexColors:m.vertexColors,color:m.color.clone().multiplyScalar(.68),map:m.map,side:m.side,
        specular:new T.Color().setScalar(.055+.3*m.metalness),
        shininess:Math.round(18+88*(1-m.roughness)),transparent:m.transparent,
        opacity:m.opacity,depthWrite:m.depthWrite,emissive:m.emissive,emissiveMap:m.emissiveMap,
        emissiveIntensity:m.emissiveIntensity
      }));
    }
    o.material=surfaces.get(m);
  });
}
addEventListener('resize',resize);
resize();

const start=performance.now();
let frames=0, measured=start,invalid=start+3000,stable=0;
for(const event of ['resize','fullscreenchange','visibilitychange','blur','focus']){
  addEventListener(event,()=>{invalid=performance.now()+2500;stable=0;state.worker?.postMessage({type:'frame',valid:false})});
}
let last=start, fence=null, travel=0,nextShadow=0;
if(mobile)document.addEventListener('visibilitychange',()=>{
  state.worker?.postMessage({type:'pause',hidden:document.hidden});
  last=measured=performance.now();frames=0;
});
function render(now){
  const elapsed=Math.max(0,(now-start)/1000);
  const dt=T.MathUtils.clamp((now-last)/1000,0,.32);
  last=now;
  tick(dt);
  const stamp=new Date(elapsed*1000).toISOString().slice(11,19);
  if($('#clock').textContent!==stamp) $('#clock').textContent=stamp;
  travel=T.MathUtils.clamp(travel+(state.lowered?1:-1)*dt*.82,0,1);

  if(fence){
    if(context.clientWaitSync(fence,0,0)===context.TIMEOUT_EXPIRED){
      requestAnimationFrame(render);
      return;
    }
    context.deleteSync(fence);
  }
  lightBrain(state.channels);
  seat.rotation.y=pi/2-(pi/2+.19)*state.open;
  fly.animate(state);
  scope.refresh(elapsed,state,fly);
  if(state.cinema){
    const t=elapsed*.32;
    const target=[new T.Vector3(state.motion.x,state.motion.y+.3,state.motion.z),
      new T.Vector3(-3.18,1.95,-.77),new T.Vector3(-3.39,1.7,-3.46)][Math.floor(elapsed/8)%3];
    camera.position.lerp(target.clone().add(new T.Vector3(.82*Math.sin(t),.4,1.85)),1-Math.exp(-dt*1.6));
    camera.lookAt(target);
  }else if(saved){
    const {x,y,z,yaw}=state.motion;
    camera.position.lerp(new T.Vector3(x-1.6*Math.cos(yaw),y+1,z+1.6*Math.sin(yaw))
      .clamp(new T.Vector3(-4.9,.2,-4),new T.Vector3(4.9,4.4,4)),1-Math.exp(-dt*5));
    camera.lookAt(x,y+.22,z);
  }
  screen(T.MathUtils.smoothstep(travel,0,1),elapsed);
  const vibration=state.shake*Math.sin(elapsed*43);
  for(const cone of cones)cone.position.z=.287+.062*vibration;
  if(!reduced){
    dust.rotation.y+=dt*(.016+state.channels[4]*.07);
    dust.position.x=.067*vibration;
    dust.position.y=.12*Math.sin(elapsed*.44)+.052*vibration;
    fixture.rotation.z=vibration*.039;
    fixture.position.x=-2.98+vibration*.026;
    const pulse=.98+.017*Math.sin(elapsed*13)-.12*Math.pow(Math.max(0,Math.sin(elapsed*3.1)),48);
    lamp.intensity=15*pulse+vibration*2;
    lampFill.intensity=3.9*pulse;
  }
  eyes(elapsed);
  if(mobile&&now>=nextShadow){
    renderer.shadowMap.needsUpdate=true;
    nextShadow=now+(state.free?65:120);
  }
  renderer.render(scene,camera);
  drawSyringe(renderer,state);
  try{kit?.render(dt,elapsed)}
  catch(e){
    state.health.report('kit.js',e);
    try{kit.stow()}catch(stop){state.health.report('Rangement',stop)}
    kit=state.kit=null;
    $('#inventory').disabled=true;
    $('#kit').hidden=true;
  }
  if(state.photo){state.photo();state.photo=null}
  frames++;
  if(now-measured>=2000){
    const fps=frames*1000/(now-measured);
    state.fps=fps.toFixed(1);
    const valid=now>invalid&&!document.hidden&&document.hasFocus()&&!document.fullscreenElement;
    state.worker?.postMessage({type:'frame',fps,valid});
    if(valid&&state.n&&state.mode==='Auto'&&fps>=30&&state.sample?.busy<.6){
      if(stable===state.n)try{localStorage.setItem('stableK',state.limit=stable)}catch(e){state.health.report('Stockage',e)}
      stable=state.n;
    }else stable=0;
    // Adjust fill cost only on GPU, retaining full-resolution controls and charts.
    if(!software&&!document.hidden&&elapsed>4){
      const pixels=canvas.width*canvas.height;
      const next=fps<30?Math.max(mobile?180000:500000,Math.min(budget,pixels)*.76):fps>45?Math.min(ceiling,budget*1.14):budget;
      if(next!==budget){budget=next;resize()}
    }
    frames=0;measured=now;
  }
  if(software)fence=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
  requestAnimationFrame(render);
}
render(performance.now());
$('#state').hidden=true;

export {camera,state,fly,items,cones,fixture,dust,renderer,scope};
