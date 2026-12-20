import {scents} from './furniture.js';
import {learning} from './learning.js';
import * as T from 'three';
import {Activity,effects} from './activity.js';
import {Listening} from './audio.js';
import {video,nativeView} from './player.js';
import {touchControls} from './mobile.js';

const $=s=>document.querySelector(s);
const setText=(selector,txt)=>{const el=$(selector);if(el.textContent!==txt)el.textContent=txt};
const clamp=T.MathUtils.clamp;
const time=()=>performance.now()/1000;
const shortcuts={
  KeyT:'follow',KeyN:'learning',Digit3:'choose',Digit4:'cue',Digit5:'sugar',Digit6:'train',Digit7:'probe',Digit8:'erase',Digit9:'size',
  KeyE:'touch', Digit1:'calm', Digit2:'sens', KeyX:'cancel', KeyF:'release', KeyC:'route',
  KeyV:'lower', KeyL:'listen', KeyM:'show-scope',KeyO:'open-obj', KeyR:'max', KeyB:'buzz',
  KeyH:'info',KeyP:'full', KeyJ:'stop',KeyK:'pause',KeyY:'preview',KeyG:'move'
};

// Oriented rectangular footprints, expanded by the player's radius.
const solids=[
  [0,.14,1.43,1.44,0],[2.419,.829,.85,.58,-.32],
  [-3.18,-.77,.85,.11,.51],[2.73,-1.15,.75,.56,-.357],
  [0,-3.69,4.36,.48,0],[3.66,-1.62,.48,.33,-.86],[-3.66,-1.62,.48,.33,.86]
];
export function walk(pos,dx,dz) {
  function allowed(x,z){
    if(Math.abs(x)>4.69||Math.abs(z)>3.92)return false;
    return !solids.some(([cx,cz,w,d,angle])=>{
      const c=Math.cos(angle),s=Math.sin(angle);
      return Math.abs((x-cx)*c-(z-cz)*s)<w+.205 && Math.abs((x-cx)*s+(z-cz)*c)<d+.205;
    });
  }
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065));
  for(let i=0;i<steps;i++){
    if(allowed(pos.x+dx/steps,pos.z))pos.x+=dx/steps;
    if(allowed(pos.x,pos.z+dz/steps))pos.z+=dz/steps;
  }
}
export function game(camera,fly,items,graph) {
  const state=new Activity(), ears=new Listening();
  const axis=touchControls();
  learning(state);
  const canvas=$('#scene'),keys=new Set(), pad=new Set();
  const ray=new T.Raycaster();
  const locked=()=>document.pointerLockElement===canvas;
  const preview=()=>$('#projection').classList.contains('preview');
  const tip=(text,duration=2100)=>{
    setText('#notice',text);
    clearTimeout(tip.id);
    tip.id=setTimeout(()=>setText('#notice',''),duration);
  };
  const freePointer=()=>{if(locked())document.exitPointerLock()};
  function capture(){
    if(!canvas.requestPointerLock){tip('Fais glisser pour regarder autour de toi.');return}
    canvas.focus();
    try {canvas.requestPointerLock()?.catch(()=>tip('Clique à nouveau pour viser.'))}
    catch {tip('Capture indisponible. Fais glisser pour regarder.')}
  }
  $('#lock').onclick=()=>locked()?freePointer():capture();
  let drag=null;
  const reset=()=>{keys.clear();pad.clear();drag=null};
  document.addEventListener('pointerlockchange',()=>{
    reset();
    document.body.classList.toggle('locked',locked());
    $('#lock').innerHTML=locked()?'Libérer la souris <kbd>Échap</kbd>':'Jouer <kbd>Clic</kbd>';
  });
  document.addEventListener('pointerlockerror',()=>tip('Clique dans la salle ou fais glisser pour regarder.'));
  addEventListener('blur',reset);
  addEventListener('pagehide',()=>ears.stop());
  document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea,dialog'))reset()});
  document.addEventListener('keydown',e=>{
    if(e.code==='Escape'){
      freePointer();
      nativeView(false);
      if(e.target.matches('input'))e.target.blur();
      return;
    }
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]')||$('dialog').open)return;
    if(preview() && e.code!=='KeyY')return;
    if(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
      keys.add(e.code);
      e.preventDefault();
      return;
    }
    const action=shortcuts[e.code];
    if(!action||e.repeat)return;
    const button=$('#'+action);
    if(button.closest('#lab')&&$('#lab').hidden)$('#learning').click();
    if(button.closest('[hidden]'))return;
    e.preventDefault();
    if(['info','listen','open-obj','preview'].includes(action))freePointer();
    button.click();
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  $('#move').onclick=()=>{
    $('#pad').hidden=!$('#pad').hidden;
    pad.clear();
    $('#move').setAttribute('aria-pressed',String(!$('#pad').hidden));
  };
  let run=false;
  $('#move').addEventListener('click',()=>{
    if($('#pad').hidden){run=false;$('[data-dir="ShiftLeft"]').setAttribute('aria-pressed','false')}
  });
  for(const button of document.querySelectorAll('[data-dir]')){
    const code=button.dataset.dir;
    if(code==='ShiftLeft'){
      button.onclick=()=>{run=!run;button.setAttribute('aria-pressed',String(run))};
      continue;
    }
    button.onpointerdown=e=>{
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pad.add(code);
    };
    button.onlostpointercapture=()=>pad.delete(code);
    button.onclick=e=>{
      if(!e.detail){pad.add(code);setTimeout(()=>pad.delete(code),150)}
    };
  }
  function look(dx,dy){
    camera.rotation.y-=dx*.0023;
    camera.rotation.x=clamp(camera.rotation.x-dy*.0023,-1.42,1.38);
    camera.updateMatrixWorld();
  }
  document.addEventListener('mousemove',e=>{if(locked())look(e.movementX,e.movementY)});

  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    if(locked()){interact(0,0);return}
    if(drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||locked())return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.abs(dx)+Math.abs(dy)<4)return;
    drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;
    look(dx*1.7,dy*1.7);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const click=!drag.moved;
    drag=null;
    if(!click||locked())return;
    if(state.kit?.held||e.pointerType==='touch') interact(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
    else if(!state.kit?.pick(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight))capture();
  };
  const targets=[...items,fly.body,fly.phones,graph,...scents];
  let part=3;
  function hit(x,y){
    ray.setFromCamera({x,y},camera);
    let best=-1,nearest=Infinity;
    targets.forEach((g,i)=>{
      if(!g.visible)return;
      g.updateWorldMatrix(true,true);
      const result=ray.intersectObject(g,true).find(h=>!h.object.isSprite);
      if(result && result.distance<nearest){
        nearest=result.distance;best=i;
        let object=result.object;
        while(object&&!object.userData.sensor)object=object.parent;
        part=object?.userData.sensor??3;
      }
    });
    return best;
  }
  function interact(x,y){
    if(state.kit?.held)return state.kit.use(x,y);
    if(state.kit?.pick(x,y))return;
    const target=hit(x,y);
    if(target>=5){
      const jar=scents[target-5],lid=jar.userData.lid;
      if(!jar.userData.open){
        if(!state.smell)return;
        jar.userData.open=true;lid.position.y+=.12;state.smell(target+1);
        tip(target===5?'DM1':'VA2');
        setTimeout(()=>{lid.position.y-=.12;jar.userData.open=false},3000);
      }
      return;
    }
    if(target===2&&state.free&&state.held===-1)return $('#release').click();
    if(target===2||target===3)return touch(part);
    if(target>=0)$('#'+['calm','sens','touch','touch','show-scope'][target]).click();
  }
  function choose(i){
    state.kit?.stow();
    state.select(i);
    items.forEach((g,j)=>g.visible=state.held!==j);
    tip(state.held===-1?'Seringue reposée':effects[i]+' en main · Clique sur la mouche');
  }
  $('#calm').onclick=()=>choose(0);
  $('#sens').onclick=()=>choose(1);
  $('#touch').onclick=()=>touch(locked()&&hit(0,0)===2?part:3);
  function touch(zone){
    const held=state.held;
    state.touch(time(),zone);
    items.forEach(g=>g.visible=true);
    if(held!==-1)tip(effects[held]+' · Effet en cours');
    else tip(['Antenne','Aile','Patte'][zone-3],550);
  };
  $('#cancel').onclick=()=>{
    state.cancel();
    items.forEach(g=>g.visible=true);
    tip('Retour au calme');
  };
  $('#release').onclick=()=>{
    state.toggleFree(time());
    tip(state.free?'Mouche libérée · Enceintes actives':'Retour sur la table');
  };
  $('#route').onclick=()=>{
    if(state.free){tip('Attache la mouche pour remettre le casque.');return}
    state.speakers=!state.speakers;
    tip(state.speakers?'Enceintes actives':'Casque actif');
  };
  $('#lower').onclick=()=>{state.lowered=!state.lowered;nativeView(false)};
  $('#show-scope').onclick=()=>{
    if(!$('#lab').hidden&&matchMedia('(max-width:760px),(max-height:635px)').matches)$('#learning').click();
    $('#readout').hidden=!$('#readout').hidden;
    $('#show-scope').setAttribute('aria-pressed',String(!$('#readout').hidden));
  };
  $('#obj').addEventListener('change',()=>{if($('#readout').hidden)$('#show-scope').click()});
  $('#listen').onclick=()=>ears.toggle();
  const pressed=code=>keys.has(code)||pad.has(code);
  let next=0;
  function tick(dt){
    const now=time();
    if(!preview() && !$('dialog').open){
      const f=Number(pressed('KeyW'))-Number(pressed('KeyS'))+axis.forward;
      const r=Number(pressed('KeyD'))-Number(pressed('KeyA'))+axis.right;
      const angle=camera.rotation.y;
      const speed=(pressed('ShiftLeft')||pressed('ShiftRight')||run?4.1:1.85)*dt/Math.max(1,Math.hypot(f,r));
      if(f||r){
        // The camera clears the headrest behind the chair and lowers beside it.
        const rear=clamp((camera.position.z-1.9)/2,0,1);
        const center=clamp(2.4-Math.abs(camera.position.x),0,1);
        camera.position.y=2.246+1.414*rear*center;
      }
      if(f||r)walk(camera.position,(r*Math.cos(angle)-f*Math.sin(angle))*speed,(-f*Math.cos(angle)-r*Math.sin(angle))*speed);
    }
    camera.updateMatrixWorld();
    const sound=ears.sample(now,video.playing,video.volume);
    state.sound=sound;
    state.tick(now,dt,sound,video.playing);
    if(now<next)return;
    next=now+.07;
    const held=state.held, name=held===-1?'Toucher':'Injecter';
    const target=locked()&&!state.kit?.held?hit(0,0):-1;
    if(!state.kit?.held)setText('#prompt',target<0?'':['Calmant','Sensibilisant',name,name,'Moniteur','Bocal DM1','Bocal VA2'][target]);
    setText('#touch span',name);
    const status=state.dead?'Morte · simulation':state.dying?'Atterrissage final':!state.free?'Attachée':state.motion?.mode||'Libre';
    setText('#condition',status+(state.speakers?' · Enceintes':' · Casque'));
    setText('#release span',state.free?'Attacher':'Libérer');
    setText('#route span',state.speakers?'Casque':'Enceintes');
    $('#route').disabled=state.free;
    setText('#lower span',state.lowered?'Relever l’écran':'Baisser l’écran');
    for(const [id,value] of [['calm',held===0],['sens',held===1],['lower',state.lowered],['release',state.free],['listen',!!ears.capture]]){
      $('#'+id).setAttribute('aria-pressed',String(value));
    }
    $('#effect').hidden=!state.dead&&held===-1 && state.effect===-1;
    setText('#cancel',state.dead?'Réanimer · X':'Annuler · X');
    const active=state.effect<0?'':effects[state.effect]+' · '+Math.ceil(state.remaining)+' s';
    setText('#effect span',state.dead?'Immobilisée':held>=0?effects[held]+' en main':active);
    setText('#listen span',ears.capture?'Arrêter l’écoute':ears.pending?'En attente…':'Écouter l’onglet');
    setText('#audio-mode',ears.capture?'audio analysé':'audio simulé');
    const pct=v=>Math.round(v*100)+' %';
    setText('#metrics','Niveau '+pct(sound.level)+' · Basses '+pct(sound.bass)+' · Pic '+pct(sound.peak));
  }
  return {state,tick};
}
