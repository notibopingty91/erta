import {chart} from './chart.js';
import * as T from 'three';
import {group,box,cyl,iron,rubber,steel,panel,lit} from './studio.js';

export function monitor(world) {
  const rack=group(world,-1.98,1.951,-.51);
  rack.rotation.y=.51;
  box(rack,iron,0,0,0,1.683,1.11,.152,.04);
  box(rack,rubber,0,0,.074,1.609,1.053,.046,.017);
  cyl(rack,steel,0,-1.159,-.037,.044,1.544);
  cyl(rack,iron,0,-1.91,-.037,.393,.082);
  box(rack,lit(0xc7fe85),.73,-.514,.1,.047,.013,.012);

  const canvas=document.querySelector('#scope');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const graph=panel(rack,new T.MeshBasicMaterial({map,toneMapped:false}),0,0,.099,1.54,.97);
  return {refresh:chart(canvas,map),graph};
}
