import * as T from 'three';
import {video,openLocal,nativeView} from './player.js';

const $=id=>document.getElementById(id);
const rgb=['#ef202f','#13ed35','#152bff'];
export function visualSource(state){
  const canvas=document.createElement('canvas');
  const w=canvas.width=640,h=canvas.height=360;
  const ctx=canvas.getContext('2d',{alpha:false});
  const texture=new T.CanvasTexture(canvas);
  texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;
  const select=$('source'),freeze=$('freeze'),status=$('visionMode');
  let kind='youtube',local=null,time=0,last=0,paused=false,dirty=true;
  const change=value=>{
    if(local&&local.image!==video.local){local.dispose();local=null}
    if(video.local&&!local)local=new T.VideoTexture(video.local);
    select.querySelector('[value=local]').disabled=!local;
    select.value=kind=value;
    nativeView(false);
    time=0;paused=false;dirty=true;
    freeze.hidden=!['bars','blink','square','checker'].includes(value);
    freeze.textContent='Figer';
    $('visionNote').textContent=value==='youtube'?'Vision YouTube indisponible. Choisis une mire, un fichier ou Audio → image.':
      value==='audio'?'Approximation sonore · énergie et pics, sans pixels YouTube.':
      value==='local'?'Fichier local · aucun envoi.':'Mire de test · V pour relever l’écran.';
    if(value!=='youtube')state.lowered=true;
    state.source=kind;
    select.blur();
  };
  video.onSource=value=>change(value==='youtube'&&kind==='audio'&&video.loaded?'audio':value);
  select.onchange=()=>change(select.value);
  $('facetsToggle').onclick=()=>$('eye')?.click();
  $('pickVideo').onclick=()=>$('localVideo').click();
  $('localVideo').onchange=e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(file)openLocal(file);
  };
  freeze.onclick=()=>{
    paused=!paused;
    freeze.textContent=paused?'Défiler':'Figer';
  };
  change(kind);

  function rect(color,x=0,y=0,width=w,height=h){
    ctx.fillStyle=color;ctx.fillRect(x,y,width,height);
  }
  function draw(){
    if(kind==='bars'){
      const stripe=40,offset=Math.floor(time*183)%(stripe*3);
      for(let i=-3;i<16;i++)rect(rgb[(i+3)%3],i*stripe+offset,0,stripe,h);
    }else if(kind==='blink'){
      rect(time%1<.5?'#ddd':'#383838');
    }else if(kind==='square'){
      const side=12+330*(time%2/2)**2;
      rect('#191919');rect('#fff',(w-side)/2,(h-side)/2,side,side);
    }else if(kind==='checker'){
      rect('#222');
      for(let x=-2;x<10;x++)for(let y=0;y<6;y++)if((x+y)%2===0)
        rect('#eee',64*x+Math.floor(time*132)%128,64*y,64,64);
    }else if(kind==='audio'){
      const s=state.sound||{level:0,bass:0,peak:0};
      rect('#111a18');
      for(let i=0;i<20;i++){
        const a=Math.min(1,s.level+s.bass*(1-i/20)+s.peak*(.5+.5*Math.sin(i+time*8)));
        rect(i%3?'#a2ef8a':'#ffa467',i*32+4,(1-a)*180,24,360*a);
      }
    }else rect('#888');
    texture.needsUpdate=true;
  }
  return (t,part)=>{
    const dt=Math.max(0,Math.min(.15,t-last));
    last=t;
    if(!paused)time+=dt;
    // Keep the last decoded frame across a loop boundary or buffering.
    if(local?.image.readyState>=2)local.userData.ready=true;
    const available=kind==='local'?local?.userData.ready:kind!=='youtube';
    const active=state.lowered&&part>0&&available;
    const label=!state.lowered?'Écran relevé':!available?(kind==='youtube'?'Vision YouTube indisponible':'Chargement vidéo…'):
      kind==='audio'?'Vision : simulée · approximation':'Vision : réelle · '+(kind==='local'?'fichier':'mire');
    if(status.textContent!==label){
      status.textContent=label;status.dataset.simulated=String(kind==='audio'||!available);
    }
    state.screenActive=!!active;
    if(kind==='youtube')return null;
    if(kind==='local'){
      state.imageRevision=local.image.currentTime;
      return available?local:null;
    }
    if(part>0&&(dirty||!paused&&kind!=='gray')){draw();dirty=false}
    state.imageRevision=texture.version;
    return texture;
  };
}
