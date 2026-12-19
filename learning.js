import {mobile} from './mobile.js';
const $=id=>document.getElementById(id);
const names=['A · Pulsations graves','B · Tonalité médium','C · Train d’impulsions',
  'D · Antenne','E · Aile','F · Patte','G · DM1','H · VA2'];
let context;
function unlock(){
  if(!globalThis.AudioContext)return;
  context??=new AudioContext();
  if(context.state==='suspended')context.resume();
}
function synth(id){
  if(id>=3||!context)return;
  const [frequency,interval,duration]=[[85,.25,.12],[440,1,.8],[950,.09,.035]][id];
  for(let t=0;t<.8;t+=interval){
    const start=context.currentTime+t, stop=start+Math.min(duration,.8-t);
    const osc=context.createOscillator(),gain=context.createGain();
    osc.frequency.value=frequency;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.055,start+.006);
    gain.gain.linearRampToValueAtTime(0,stop);
    osc.connect(gain).connect(context.destination);
    osc.start(start);osc.stop(stop);
  }
}
export function learning(state){
  state.unlock=unlock;
  let selected=0;
  state.mode=mobile?'Léger':'Auto';
  state.limit=164606;
  try{state.limit=Number(localStorage.getItem('stableK'))||164606;
    const pref=localStorage.getItem('light');
    if(pref!==null)state.mode=pref==='1'?'Léger':'Auto';
  }catch(e){state.health.report('Stockage',e)}
  const display=()=>{
    if(!state.n)return;
    $('network').textContent='Neurones '+state.n.toLocaleString('fr-FR')+' sur 164 606 · '+(state.fps||'—')+' fps · '+state.mode;
    $('network').title=state.engine+' · Calcul '+Math.round((state.sample?.busy||0)*100)+' %';
  };
  setInterval(display,400);
  const set=text=>$('protocol').textContent=text;
  function refresh(){
    $('choose').querySelector('span').textContent=names[selected];
    $('size').querySelector('span').textContent=state.mode;
    $('train').querySelector('span').textContent=state.training?'Arrêter':'Entraîner ×5';
    for(const id of ['choose','cue','sugar','probe','erase','train']){
      $(id).disabled=!state.n||(state.training&&!['erase','train'].includes(id));
    }
  }
  function notify(m){
    state.labMessage?.(m);
    switch(m.type){
      case 'progress':$('loading').value=m.value;$('loading').hidden=m.value===1;return;
      case 'warning':state.mode='Léger';$('limit').hidden=true;$('loading').title=m.error;break;
      case 'ready':
        $('limit').max=m.max;$('limit').value=m.n;
        $('network').textContent='MaleCNS · '+m.n.toLocaleString('fr-FR')+' neurones';
        set('Prêt · Choisis un stimulus');break;
      case 'failed':
        $('network').textContent='Repli · modèle fictif';
        set('Données indisponibles. Change de taille pour réessayer.');
        $('network').title=m.error;break;
      case 'cue':
        synth(m.id);
        set((m.step?m.step+'/5 · ':'')+names[m.id]);
        $('score').textContent='Mesure en cours…';break;
      case 'result':
        $('score').textContent=names[m.id][0]+' · Attraction '+m.index.toFixed(2)+' Hz';
        $('score').title='MBON + '+m.plus.toFixed(2)+' Hz / MBON − '+m.minus.toFixed(2)+' Hz';break;
      case 'sugar':set('Sucre · '+(state.training?'Entraînement en cours':'Goutte déposée'));break;
      case 'done':state.training=false;set('Fin · Teste sans sucre');break;
    }
    refresh();
  }
  function connect(){
    $('network').textContent='Chargement MaleCNS…';
    $('score').textContent='Attraction —';
    set('Validation des données…');
    state.connect(false,notify);refresh();
  }
  $('learning').onclick=()=>{
    $('lab').hidden=!$('lab').hidden;
    $('learning').setAttribute('aria-expanded',String(!$('lab').hidden));
    if(!$('lab').hidden){
      document.exitPointerLock?.();
      if(!$('readout').hidden&&matchMedia('(max-width:760px),(max-height:635px)').matches)$('show-scope').click();
    }
  };
  function configure(){
    if(!state.worker)return connect();
    $('limit').hidden=state.mode!=='Manuel';
    if(state.max===9140&&state.mode!=='Léger'){
      $('loading').value=0;$('loading').hidden=false;
      set('Chargement du réseau complet…');
    }
    if(state.mode==='Manuel')$('limit').value=state.n;
    try{localStorage.setItem('light',state.mode==='Léger'?'1':'0')}catch(e){state.health.report('Stockage',e)}
    state.worker.postMessage({type:'mode',mode:state.mode,k:state.mode==='Manuel'?state.n:state.limit});
    refresh();display();
  }
  $('size').onclick=()=>{state.mode=({Auto:'Manuel',Manuel:'Léger',Léger:'Auto'})[state.mode];configure()};
  $('limit').oninput=e=>state.worker.postMessage({type:'mode',mode:'Manuel',k:+e.target.value});
  $('choose').onclick=()=>{selected=(selected+1)%6;refresh();set(names[selected])};
  $('cue').onclick=$('probe').onclick=()=>{unlock();state.send('play',selected)};
  $('sugar').onclick=()=>state.send('reward');
  $('train').onclick=()=>{
    unlock();
    state.training=!state.training;
    state.send(state.training?'train':'stop',selected);
    if(!state.training)set('Séquence interrompue');
    refresh();
  };
  $('erase').onclick=()=>{
    state.send('clear');state.training=false;state.response=state.fed=0;
    $('score').textContent='Attraction —';set('Mémoire effacée');refresh();
  };
  connect();
}
