import {context,graphics} from './graphics.js';
import {startup} from './health.js';

startup.graphics=graphics;
const $=id=>document.getElementById(id);
function storage(){
  const key='erta:probe:'+performance.now();
  try{
    localStorage.setItem(key,'1');
    localStorage.removeItem(key);
    return 'accessible en écriture';
  }catch(e){return 'indisponible ('+e.name+')'}
}
function diagnose(error){
  const name=error?.name||'Erreur',message=error?.message||String(error);
  const moduleError=/fetch|import|module|load failed|network/i.test(message);
  const url=error?.fileName||message.match(/https?:\/\/[^\s]+/)?.[0]||
    error?.stack?.match(/https?:\/\/[^\s)]+/)?.[0]||new URL('./room.js',location.href).href;
  const title=!context?'WebGL 2 indisponible':moduleError?'Module inaccessible':'Échec du rendu 3D';
  const advice=!context?'Active l’accélération matérielle et redémarre le navigateur. Dans Chrome, vérifie chrome://gpu puis les pilotes graphiques.':
    moduleError?'Vérifie la connexion, les filtres VPN et les bloqueurs. Recharge sans cache. L’URL signalée peut être celle du module qui importe la ressource manquante.':
    'Recharge la page. Si le problème revient, transmets ce diagnostic avec les étapes suivies.';
  const lines=[
    title,name+' · '+message,'URL · '+url,
    'WebGL 2 · '+(context?'disponible':'indisponible'),'Renderer · '+graphics.renderer,
    'Profils · '+graphics.attempts.join(' · '),
    'webglcontextcreationerror · '+(graphics.events.join(' / ')||'aucun événement'),
    'Navigateur · '+navigator.userAgent,'Système · '+(navigator.userAgentData?.platform||navigator.platform),
    'navigator.onLine · '+navigator.onLine,'Stockage local · '+storage(),advice
  ];
  const update=()=>{
    startup.diagnostic=lines.join('\n');
    $('detailsText').textContent=startup.diagnostic;
    if(!$('health').children.length)$('health').textContent=startup.diagnostic;
  };
  $('diagnosisTitle').textContent=title;
  $('state').hidden=true;
  $('diagnosis').hidden=false;
  update();
  navigator.storage?.estimate?.().then(({quota,usage})=>{
    if(Number.isFinite(quota-usage)){
      lines.push('Espace estimé disponible · '+Math.max(0,Math.floor((quota-usage)/1048576))+' Mio');
      update();
    }
  }).catch(()=>{lines.push('Estimation du quota indisponible');update()});
  $('copyReport').onclick=async()=>{
    try{await navigator.clipboard.writeText(startup.diagnostic);$('copyStatus').textContent='Copié'}
    catch{
      const range=document.createRange();
      range.selectNodeContents($('detailsText'));
      const selection=getSelection();
      selection.removeAllRanges();selection.addRange(range);
      $('copyStatus').textContent='Texte sélectionné · utilise Copier';
    }
  };
}
async function boot(){
  try{
    if(!context)throw new Error('WebGL 2 requis pour afficher la salle');
    await import('./room.js');
  }catch(error){
    diagnose(error);
    try{
      const {recover}=await import('./recovery.js');
      recover();
    }catch(second){
      $('detailsText').textContent+='\nMode 2D indisponible · '+second;
      $('diagnosisTitle').textContent+=' · échec du mode 2D';
    }
  }
}
boot();
