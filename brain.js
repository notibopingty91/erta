import * as T from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { paint,group,cyl,ring,halo,stencilled,steel,iron,gold,lit,pi } from './studio.js';

export function sampleJar(g) {
  const vessel=group(g,0,1.08,0);
  const glass=paint(0xadebd6,.12,.17,{transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide});
  cyl(vessel,iron,0,.06,0,.414,.12);
  cyl(vessel,lit(0x82ffcd),0,.129,0,.366,.022);
  cyl(vessel,glass,0,.595,0,.361,.906);
  cyl(vessel,steel,0,1.07,0,.38,.09);
  cyl(vessel,iron,0,1.139,0,.31,.05);
  for(const y of [.177,.98,1.04])ring(vessel,gold,0,y,0,.364,.014).rotation.x=pi/2;
  halo(vessel,0,.25,0,1.48,0x4effc3,.3);
  const light=new T.PointLight(0x77ffd4,1.2,1.7);
  light.position.y=.24;
  vessel.add(light);
  stencilled(vessel,'JRC 2018',0,-.092,.55,.49,.112);
  const label=document.querySelector('#sample');
  const material=paint(0xffc19b,.49,.1,{side:T.DoubleSide});
  let current;
  const values={value:[0,0,0,0,0]};
  // Five artificial strips in model coordinates, purely for the game.
  const extent=new T.Vector2();
  material.onBeforeCompile=shader=>{
    shader.uniforms.activity=values;
    shader.uniforms.extent={value:extent};
    shader.vertexShader='varying float region; uniform vec2 extent;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nregion=clamp((position.x-extent.x)/extent.y,0.,.9999)*5.;'
    );
    shader.fragmentShader='varying float region; uniform float activity[5];\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      int zone=int(floor(region));
      vec3 hue=zone==0?vec3(.16,1.,.55):zone==1?vec3(.72,.2,1.):zone==2?vec3(1.,.3,.05):
        zone==3?vec3(.04,.44,1.):vec3(.61,1.,.08);
      totalEmissiveRadiance+=hue*activity[zone]*(.4+1.6*sin(fract(region)*3.14159));`
    );
  };
  function show(model){
    const bounds=new T.Box3().setFromObject(model);
    const sphere=bounds.getBoundingSphere(new T.Sphere());
    if(!Number.isFinite(sphere.radius) || sphere.radius<=0) throw Error('OBJ vide');
    extent.set(bounds.min.x,Math.max(.0001,bounds.max.x-bounds.min.x));
    model.traverse(o=>{
      if(!o.isMesh) return;
      if(!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      o.material=material;
    });
    model.scale.setScalar(.32/sphere.radius);
    model.position.copy(sphere.center).multiplyScalar(-model.scale.x);
    model.position.y+=.59;
    current?.removeFromParent();
    current?.traverse(o=>o.geometry?.dispose());
    current=model;
    vessel.add(model);
    dispatchEvent(new Event('samplechange'));
  }
  const input=document.querySelector('#obj');
  let revision=0;
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file) return;
    const token=++revision;
    label.textContent='Lecture…';
    try {
      const text=await file.text();
      if(token!==revision)return;
      show(new OBJLoader().parse(text));
      label.textContent='OBJ local';
    } catch { label.textContent='OBJ illisible'; }
    finally { input.value=''; }
  };
  document.querySelector('#open-obj').onclick=()=>input.click();
  // Pages builds this inventory with Jekyll. An empty jar never requests a missing model.
  fetch('./assets.txt').then(r=>r.text()).then(async list=>{
    if(list.trim()!=='cerveau.obj' || revision) return;
    label.textContent='Chargement…';
    const model=await new OBJLoader().loadAsync('./cerveau.obj');
    if(revision) return;
    show(model);
    label.textContent='JRC2018Unisex';
  }).catch(()=>{if(!revision)label.textContent='Modèle indisponible'});
  return channels=>{values.value=channels};
}
