import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { group,box,shadow,bake,attach,rnd,texture,steel,enamel,iron,gold,pi,V } from './studio.js';
import { basement } from './basement.js';
import { operatingTable,operatingLight,chair,shelves,cart,speakers } from './furniture.js';
import { sampleJar } from './brain.js';
import { specimen } from './specimen.js';

const $ = selector => document.querySelector(selector);
const canvas=$('#scene');
const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
if(!context) throw Error('WebGL 2 requis');
const debug=context.getExtension('WEBGL_debug_renderer_info');
const software=debug && /swiftshader|llvmpipe|software/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL));
const renderer=new T.WebGLRenderer({canvas,context});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.13;
const scene=new T.Scene();
scene.background=new T.Color(0x121c19);
scene.fog=new T.FogExp2(0x16241c,.064);
const env=texture(512,256,(c,w,h)=>{
  c.fillStyle='#19221e';c.fillRect(0,0,w,h);
  c.fillStyle='#514a3c';c.fillRect(0,145,w,111);
  c.fillStyle='#e3f7de';c.fillRect(105,52,224,29);c.fillRect(340,91,29,53);
  c.fillStyle='#ffbb77';c.fillRect(17,74,37,48);
});
env.mapping=T.EquirectangularReflectionMapping;
scene.environment=env;
const world=group(scene);
basement(world);
operatingLight(world);
chair(world);
shelves(world);
cart(world);
speakers(world);
const table=operatingTable(world);
const wings=specimen(table);
wings.forEach(pivot=>pivot.traverse(o=>o.userData.move=true));

const cabinet=group(world,2.139,0,-1.62);
cabinet.rotation.y=-.357;
box(cabinet,enamel,0,.52,0,1.406,1.04,1.04,.057);
box(cabinet,steel,0,1.033,0,1.474,.096,1.092,.024);
for(let i=0;i<3;i++){
  box(cabinet,iron,0,.141+i*.241,.526,1.32,.224,.04);
  box(cabinet,gold,0,.141+i*.241,.58,.366,.029,.109);
}
shadow(cabinet,0,.004,0,2.9,1.9);
sampleJar(cabinet);
bake(world);
scene.add(new T.HemisphereLight(0xc9e2d9,0x927752,.69));
const lamp=attach(scene,new T.SpotLight(0xe4ffc2,37,7,1.002,.7,1.68),[-.37,3.012,-.19]);
lamp.target=attach(scene,new T.Object3D(),[.215,.863,.114]);
lamp.castShadow=true;
lamp.shadow.mapSize.setScalar(1024);
lamp.shadow.bias=-.0004;
lamp.shadow.normalBias=.014;
lamp.shadow.camera.near=.20;
const lampFill=attach(scene,new T.PointLight(0xc9ffc7,3.3,4),[-.42,2.8,.12]);
attach(scene,new T.PointLight(0x99ecda,7.2,6),[-.44,2.35,-3.18]);
attach(scene,new T.PointLight(0xf69857,10.8,5.9),[-4.08,2.896,-1.156]);
attach(scene,new T.PointLight(0xff9f64,8.5,5.76),[3.442,2.131,2.309]);
attach(scene,new T.PointLight(0xadcbbc,3.33,6.58),[.61,2.066,2.681]);
const dustPositions=Float32Array.from({length:2100},(_,i)=>(rnd()-(i%3===1?0:.5))*(i%3===1?4.5:7.5));
const motes=new T.BufferGeometry();
motes.setAttribute('position',new T.BufferAttribute(dustPositions,3));
const dust=new T.Points(motes,new T.PointsMaterial({color:0xf9ffc9,size:.009,opacity:.38,transparent:true,depthWrite:false}));
scene.add(dust);

const camera=new T.PerspectiveCamera(48,1,.04,30);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enablePan=false;
controls.enableDamping=true;
controls.minDistance=.79;
controls.maxPolarAngle=pi*.576;
controls.minPolarAngle=.23;
const shots=[
  ['Vue d’ensemble',[1.37,2.377,4.031],[.105,1.607,0],54],
  ['La mouche',[1.706,2.099,1.62],[.184,1.53,.036],39],
  ['Instruments',[2.33,2.623,1.88],[2.4,1.17,.828],49],
  ['Le bocal',[1.651,1.935,.075],[2.139,1.61,-1.62],49]
];
let active=0, slide;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function change(index, instant=false) {
  active=(index+shots.length)%shots.length;
  const [name,from,to,fov]=shots[active];
  $('#view').textContent=name;
  $('#cam').textContent='CAM 0'+(active+1);
  $('#jar').hidden=active!==3;
  const mobile=camera.aspect<.93;
  const target=V(to);
  if(mobile && active===0)target.y-=.151;
  slide={start:performance.now(),duration:instant||reduced||software?0:680,
    from:camera.position.clone(),to:V(from),look:controls.target.clone(),target,
    initial:camera.fov,fov:fov+(mobile?Math.min(32,23/camera.aspect-12):0)};
  controls.enabled=false;
  dirty=true;
}
$('#prev').onclick=()=>change(active-1);
$('#next').onclick=()=>change(active+1);
addEventListener('keydown',e=>{
  if(e.target.matches('input')||$('dialog').open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='ArrowRight')change(active+1);
  if(e.key==='ArrowLeft')change(active-1);
  if(/^[1-4]$/.test(e.key))change(Number(e.key)-1);
});
function resize() {
  const budget=software?420000:2400000;
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  change(active,true);
}
let dirty=true;
if(software){
  controls.enableDamping=false;
  controls.addEventListener('change',()=>dirty=true);
  addEventListener('samplechange',()=>dirty=true);
  // Avoid costly derivative texture samples on CPU renderers.
  scene.traverse(o=>{
    if(o.material?.bumpMap)o.material.bumpMap=null;
    if(o.material?.map)o.material.map.anisotropy=1;
  });
}
addEventListener('resize',resize);
resize();

const start=performance.now();
let fence=null, lastDraw=0;
function render(now){
  const elapsed=(now-start)*.001;
  requestAnimationFrame(render);
  const stamp=new Date(elapsed*1000).toISOString().slice(11,19);
  if($('#clock').textContent!==stamp) $('#clock').textContent=stamp;
  if(software){
    if(fence){
      if(context.clientWaitSync(fence,0,0)===context.TIMEOUT_EXPIRED) return;
      context.deleteSync(fence);
      fence=null;
    }
    if(!dirty && (reduced || now-lastDraw<1800))return;
    dirty=false;
    lastDraw=now;
  }
  if(slide){
    const t=slide.duration?T.MathUtils.clamp((now-slide.start)/slide.duration,0,1):1;
    const s=t*t*(3-2*t);
    camera.position.lerpVectors(slide.from,slide.to,s);
    controls.target.lerpVectors(slide.look,slide.target,s);
    camera.fov=T.MathUtils.lerp(slide.initial,slide.fov,s);
    camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
    if(t===1){controls.enabled=true;slide=null}
  }else{
    // Keep every orbit inside the four walls and clear of the ceiling and floor.
    const aim=controls.target, dir=camera.position.clone().sub(aim).normalize();
    const bound=(key,lo,hi)=>dir[key] ? ((dir[key]>0?hi:lo)-aim[key])/dir[key] : Infinity;
    controls.maxDistance=Math.min(bound('x',-4.9,4.9),bound('y',.22,4.49),bound('z',-4.03,4.19));
    controls.update();
  }
  if(!reduced){
    dust.rotation.y=elapsed*.016;
    dust.position.y=.12*Math.sin(elapsed*.44);
    const pulse=.98+.017*Math.sin(elapsed*13)-.12*Math.pow(Math.max(0,Math.sin(elapsed*3.1)),48);
    lamp.intensity=37*pulse;
    lampFill.intensity=3.3*pulse;
    for(const wing of wings)wing.rotation.z=-.2+.036*Math.sin(elapsed*6);
  }
  renderer.render(scene,camera);
  if(software)fence=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
}
render(performance.now());
$('#state').hidden=true;
