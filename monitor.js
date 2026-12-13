import * as T from 'three';
import {group,box,cyl,iron,rubber,steel,panel,lit} from './studio.js';

const lines=['Audition','Vision','Toucher','Mouvement','Éveil'];
const colors=['#8afcd1','#d6acf9','#ffb17a','#77cfff','#c8f589'];
export function monitor(world) {
  const rack=group(world,-1.98,1.951,-.51);
  rack.rotation.y=.51;
  box(rack,iron,0,0,0,1.683,1.11,.152,.04);
  box(rack,rubber,0,0,.074,1.609,1.053,.046,.017);
  cyl(rack,steel,0,-1.159,-.037,.044,1.544);
  cyl(rack,iron,0,-1.91,-.037,.393,.082);
  box(rack,lit(0xc7fe85),.73,-.514,.1,.047,.013,.012);

  const canvas=document.querySelector('#scope');
  const ctx=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const graph=panel(rack,new T.MeshBasicMaterial({map,toneMapped:false}),0,0,.099,1.54,.97);
  const history=lines.map(()=>new Float32Array(126));
  let next=0;
  function refresh(t,channels) {
    if(t<next)return;
    next=t+.065;
    ctx.fillStyle='#06150f';ctx.fillRect(0,0,760,480);
    ctx.font='bold 30px monospace';ctx.fillStyle='#ddffe3';
    ctx.fillText('ACTIVITÉ SIMULÉE',29,46);
    ctx.fillStyle='#b8f384';ctx.font='22px monospace';
    ctx.fillText('●  ERTA / 07',561,44);
    ctx.fillStyle='#1b3c2a';
    for(let i=0;i<32;i++)ctx.fillRect(204+i*14,71,1,394);
    for(let i=0;i<21;i++)ctx.fillRect(204,70+i*19.7,442,1);
    history.forEach((row,i)=>{
      row.copyWithin(0,1);
      const value=channels[i];
      row[row.length-1]=value*(.86+.12*Math.sin(t*21+i))+.023*Math.sin(t*8+i*2);
      const y=110+i*79;
      ctx.fillStyle=ctx.strokeStyle=colors[i];
      ctx.font='bold 25px monospace';ctx.fillText(lines[i],24,y+9);
      ctx.fillText(String(Math.round(value*100)).padStart(3,' ')+'%',673,y+9);
      ctx.beginPath();ctx.lineWidth=3.6;
      row.forEach((v,j)=>ctx.lineTo(204+j*3.53,y+19-v*49));
      ctx.stroke();
    });
    map.needsUpdate=true;
    canvas.setAttribute('aria-label',lines.map((l,i)=>l+' '+Math.round(channels[i]*100)+' %').join(', '));
  }
  return {refresh,graph};
}
