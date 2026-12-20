import * as T from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import {screenWall} from './basement.js';
import { group,mesh } from './studio.js';
import {visualSource} from './visual-source.js';

export function projection(scene,camera,state) {
  const source=visualSource(state);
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
  // Use one depth-writing surface, with either the CSS opening or actual RGB pixels.
  const windowMaterial=mask.material;
  const image=new T.ShaderMaterial({
    blending:T.NoBlending,
    uniforms:{frame:{value:null},visiblePart:windowMaterial.uniforms.visiblePart,retinal:{value:false}},
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 coord;
      uniform float visiblePart;
      uniform sampler2D frame;
      uniform bool retinal;
      void main(){
        if(coord.y>visiblePart) discard;
        // The untagged input textures contain sRGB samples. Mark visible screen
        // fragments only in the offscreen RGBA8 retinal buffer.
        vec3 raw=texture2D(frame,coord).rgb;
        gl_FragColor=vec4(pow(raw,vec3(2.2)),retinal?254./255.:1.);
        #include <colorspace_fragment>
      }`
  });
  mask.onBeforeRender=renderer=>{
    image.uniforms.retinal.value=!!renderer.getRenderTarget();
    image.uniformsNeedUpdate=true;
  };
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
  return function update(heightFactor,t){
    const texture=source(t,heightFactor);
    host.classList.toggle('textured',!!texture);
    mask.material=texture?image:windowMaterial;
    image.uniforms.frame.value=texture;
    mask.material.uniforms.visiblePart.value=heightFactor;
    rig.position.y=y+height*(1-heightFactor);
    render();
  };
}
