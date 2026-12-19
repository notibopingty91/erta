// Decide once, so rotating a phone never rebuilds the scene or the circuit.
export const mobile=matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<=760);

export function touchControls(){
  const axis={forward:0,right:0};
  if(!mobile)return axis;
  const root=document.querySelector('main');
  const tabs=document.querySelector('#touchTabs');
  const stick=document.querySelector('#stick'),knob=stick.firstElementChild;
  const buttons=tabs.querySelectorAll('button');
  tabs.hidden=false;
  let pointer=null;
  function stop(){
    pointer=null;
    axis.forward=axis.right=0;
    knob.style.transform='';
  }
  function change(panel){
    stop();
    root.dataset.panel=panel;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.panel===panel));
    stick.hidden=panel!=='walk';
  }
  for(const button of buttons)button.onclick=()=>change(button.dataset.panel);
  change('fly');
  let cx=0,cy=0;
  function update(e){
    if(e.pointerId!==pointer)return;
    const dx=e.clientX-cx,dy=e.clientY-cy;
    const d=Math.hypot(dx,dy),k=Math.min(1,36/(d||1));
    const scale=Math.min(1,Math.max(0,d-5)/31)/(d||1);
    axis.forward=-dy*scale;
    axis.right=dx*scale;
    knob.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
  }
  stick.onpointerdown=e=>{
    if(pointer!==null)return;
    e.preventDefault();
    pointer=e.pointerId;
    stick.setPointerCapture(pointer);
    const rect=stick.getBoundingClientRect();
    cx=rect.left+rect.width/2;cy=rect.top+rect.height/2;
    update(e);
  };
  stick.onpointermove=update;
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId===pointer)stop();
  };
  for(const event of ['blur','resize','pagehide'])addEventListener(event,stop);
  document.addEventListener('visibilitychange',stop);
  document.addEventListener('focusin',e=>{if(e.target.matches('input,textarea,select'))stop()});
  return axis;
}
