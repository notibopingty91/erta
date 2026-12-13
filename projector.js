import * as T from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { group,box,cyl,mesh,iron,steel,rubber,pi } from './studio.js';

export function projection(scene,camera) {
  const host=document.querySelector('#projection');
  const css=new CSS3DRenderer({element:host});
  const layer=new T.Scene();
  const screen=new CSS3DObject(document.querySelector('#screen'));
  layer.add(screen);
  const width=2.175,height=width*9/16;
  screen.scale.setScalar(width/960);
  const rig=group(scene,2.205,5.63,-.189);
  rig.rotation.y=-.975;
  box(rig,rubber,0,0,-.041,width+.066,height+.045,.07);
  cyl(rig,steel,0,-height*.5-.031,0,.033,width+.157).rotation.z=pi/2;
  const housing=group(scene,rig.position.x,4.355,rig.position.z);
  housing.rotation.copy(rig.rotation);
  box(housing,iron,0,0,0,width+.254,.219,.248,.041);
  const roll=box(rig,rubber,0,1.71,-.045,width,.1,.041);
  // Cut an alpha window at the true depth of the screen. Foreground meshes still occlude it.
  const mask=mesh(rig,new T.PlaneGeometry(width,height),new T.ShaderMaterial({
    blending:T.NoBlending,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
  }));
  mask.castShadow=false;
  screen.rotation.copy(rig.rotation);
  function size(){css.setSize(innerWidth,innerHeight)}
  size();
  addEventListener('resize',size);
  // CSS3DRenderer attaches the empty div only once, before the first iframe exists.
  function render(){
    screen.position.copy(rig.position);
    const gap=Math.max(.001,4.36-rig.position.y-height/2);
    roll.scale.y=gap*10;
    roll.position.y=height/2+gap/2;
    roll.visible=gap>.01;
    rig.visible=rig.position.y<5.12;
    css.render(layer,camera);
  }
  render();
  document.querySelector('#play').disabled=false;
  return function update(heightFactor){
    rig.position.y=5.63-3.29*heightFactor;
    render();
  };
}
