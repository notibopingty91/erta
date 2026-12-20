// No Three.js imports here, including transitive ones.
import {Activity,effects} from './activity.js';
import {Listening} from './audio.js';
import {installHealth} from './health.js';
import {learning} from './learning.js';
import {video,openLocal} from './player.js';
import {chart} from './chart.js';

const $=id=>document.getElementById(id);
export let state;
export function recover(){
  const root=document.querySelector('main');
  root.classList.add('flat');
  delete root.dataset.panel;
  $('diagnosisTitle').textContent='Mode 2D · '+$('diagnosisTitle').textContent+' · Diagnostic';
  const scope=$('scope'),refresh=chart(scope);
  const ears=new Listening();
  state=new Activity();
  installHealth(state,$('scene'));
  learning(state);
  $('readout').hidden=false;
  $('visionMode').textContent='Moniteur 2D · vision 3D inactive';
  $('learning').click();
  $('openLab').disabled=true;
  import('./lab.js').then(({instruments})=>{
    instruments(state,scope);
    $('eye').closest('details').hidden=true;
    $('openLab').disabled=false;
  }).catch(e=>state.health.report('lab.js',e));

  const host=$('projection');
  if(!host.contains($('screen')))host.append($('screen'));
  $('visionNote').textContent='Lecteur 2D · YouTube ou fichier local';
  $('play').disabled=false;
  $('pickVideo').onclick=()=>$('localVideo').click();
  $('localVideo').onchange=e=>{
    if(e.target.files[0])openLocal(e.target.files[0]);
    e.target.value='';
  };
  video.onSource=()=>{
    host.querySelector('video')?.remove();
    if(video.local){
      video.local.controls=true;
      host.append(video.local);
    }
    host.hidden=!video.loaded;
  };
  video.onSource();
  $('listen').onclick=()=>ears.toggle();
  addEventListener('pagehide',()=>ears.stop());
  $('calm').onclick=()=>state.select(0);
  $('sens').onclick=()=>state.select(1);
  $('cancel').onclick=()=>state.cancel();
  $('touch').onclick=()=>state.touch(performance.now()/1000);
  const commands={KeyE:'touch',KeyL:'listen',KeyK:'pause',KeyR:'max',KeyJ:'stop',KeyX:'cancel',
    Digit1:'calm',Digit2:'sens',Digit3:'choose',Digit4:'cue',Digit5:'sugar',Digit6:'train',
    Digit7:'probe',Digit8:'erase',Digit9:'size',KeyN:'learning'};
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]')||document.querySelector('dialog').open)return;
    const id=commands[e.code];
    if(id&&!$(id).closest('[hidden]')){$(id).click();e.preventDefault()}
  });
  let last=performance.now(),next=last;
  function tick(now){
    const t=now/1000,sound=ears.sample(t,video.playing,video.volume);
    state.tick(t,Math.min(.32,(now-last)/1000),sound,video.playing);
    last=now;refresh(t,state);
    if(now>=next){
      next=now+100;
      $('clock').textContent=new Date(now).toISOString().slice(11,19);
      $('condition').textContent=state.dead?'Morte · simulation':'Simulation 2D';
      $('effect').hidden=!state.dead&&state.held===-1&&state.effect===-1;
      $('effect').querySelector('span').textContent=state.dead?'Immobilisée':state.held>=0?effects[state.held]+' en main':(effects[state.effect]||'')+' '+Math.ceil(state.remaining)+' s';
      $('cancel').textContent=state.dead?'Réanimer · X':'Annuler · X';
      $('touch').querySelector('span').textContent=state.held>=0?'Injecter':'Toucher';
      $('listen').querySelector('span').textContent=ears.capture?'Arrêter l’écoute':ears.pending?'En attente…':'Écouter l’onglet';
      $('audio-mode').textContent=ears.capture?'audio analysé':'audio simulé';
      $('metrics').textContent='Niveau '+Math.round(sound.level*100)+' % · Basses '+Math.round(sound.bass*100)+' % · Pic '+Math.round(sound.peak*100)+' %';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
