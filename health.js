export const startup={diagnostic:"",phases:{}};
export class Health {
  errors=[];
  audio=0;
  last=null;
  rate=0;
  frames=0;
  since=performance.now();
  message(m){
    this.last=performance.now();
    if(m.type==='sample')this.frames++;
    const elapsed=this.last-this.since;
    if(elapsed>=1000){
      this.rate=this.frames*1000/elapsed;
      this.since=this.last;
      this.frames=0;
    }
  }
  report(source,error){
    const text=source+' · '+String(error?.message||error).slice(0,200);
    if(this.errors[0]!==text)this.errors.unshift(text);
    this.errors.length=Math.min(12,this.errors.length);
    if(typeof document==='undefined')return;
    const alert=document.querySelector('#fault');
    if(alert){alert.textContent=text+'  ×';alert.hidden=false}
  }
}

export function installHealth(state,canvas){
  const h=state.health;
  const fault=document.querySelector('#fault');
  fault.onclick=()=>fault.hidden=true;
  const panel=document.querySelector('#health');
  panel.hidden=new URLSearchParams(location.search).get('debug')!=='1';
  const summary=document.createElement('div');
  panel.replaceChildren(summary);
  const report=(source,error)=>h.report(source,error);
  window.addEventListener('error',e=>report('Application',e.message));
  window.addEventListener('unhandledrejection',e=>report('Application',e.reason));
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    report('WebGL','Contexte perdu. Restauration en attente.');
  });
  canvas.addEventListener('webglcontextrestored',()=>report('WebGL','Contexte restauré'));
  for(const id of ['audio-note','error','state','sample','finding']){
    const node=document.getElementById(id);
    if(!node)continue;
    new MutationObserver(()=>{
      const text=node.textContent.trim();
      if(text&&(id==='error'||id==='audio-note'||/invalide|impossible|illisible|indisponible|incompatible/i.test(text)))report(id,text);
    }).observe(node,{childList:true,subtree:true,characterData:true});
  }
  let stalled=false;
  setInterval(()=>{
    const age=h.last===null?null:performance.now()-h.last;
    const late=state.n>0&&age>4000&&!document.hidden;
    if(late&&!stalled)report('Worker','Aucun message depuis 4 s');
    stalled=late;
    if(panel.hidden)return;
    const mode=state.dead?'morte':state.dying?'atterrissage':state.free?state.motion.mode:'attachée';
    summary.textContent=[
      'Santé · '+mode+' · '+state.n+' neurones',
      'Calcul · '+(state.engine||'en attente'),
      'Worker '+(age===null?'en attente':Math.round(age)+' ms')+' · '+(age>1500?0:h.rate).toFixed(1)+' éch/s',
      'Audio envoyé '+h.audio.toFixed(3)+' · rendu '+(state.fps||'—')+' fps',
      startup.graphics?.attempts.join(" · "),
      startup.diagnostic,
      ...h.errors
    ].join('\n');
  },500);
}
