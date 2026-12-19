import * as T from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import {screenWall} from './basement.js';
import { group,mesh } from './studio.js';

export function projection(scene,camera) {
  const host=document.querySelector('#projection');
  const css=new CSS3DRenderer({element:host});
  const layer=new T.Scene();
  const screen=new CSS3DObject(document.querySelector('#screen'));
  layer.add(screen);
  const {width,y,z}=screenWall;
  const height=width*9/16;
  screen.scale.setScalar(width/960);
  const rig=group(scene,0,y+height,z+.023);
  // Cut an alpha window at the true depth of the screen. Foreground meshes still occlude it.
  const mask=mesh(rig,new T.PlaneGeometry(width,height),new T.ShaderMaterial({
    blending:T.NoBlending,
    uniforms:{visiblePart:{value:0}},
    vertexShader:'varying float v; void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float v; uniform float visiblePart; void main(){if(v>visiblePart) discard;gl_FragColor=vec4(0.);}'
  }));
  mask.castShadow=false;
  screen.rotation.copy(rig.rotation);
  function size(){css.setSize(innerWidth,innerHeight)}
  size();
  addEventListener('resize',size);
  // CSS3DRenderer attaches the empty div only once, before the first iframe exists.
  function render(){
    screen.position.copy(rig.position);
    rig.visible=rig.position.y<y+height;
    css.render(layer,camera);
  }
  render();
  document.querySelector('#play').disabled=false;
  return function update(heightFactor){
    mask.material.uniforms.visiblePart.value=heightFactor;
    rig.position.y=y+height*(1-heightFactor);
    render();
  };
}
