// The order is also the effect index used by Activity and the cart.
export const syringes=[
  {id:'calm',name:'Calmant',key:'1',color:'#6addff'},
  {id:'sens',name:'Sensibilisant',key:'2',color:'#ffa551'},
  {id:'cocaine',name:'Cocaïne',key:'0',color:'#d397ff'}
];
export const effects=syringes.map(s=>s.name);
export const syringeKeys=Object.fromEntries(syringes.map(s=>['Digit'+s.key,s.id]));

// Keep the accessible controls identical in the 3D and 2D views.
export function syringeControls(state,choose){
  const buttons=syringes.map(({id,color},i)=>{
    const button=document.getElementById(id);
    button.style.setProperty('--fluid',color);
    button.onclick=()=>choose(i);
    return button;
  });
  const label=document.querySelector('#effect span');
  const action=document.querySelector('#touch span');
  const cancel=document.getElementById('cancel');
  let selected,previous;
  return ()=>{
    const {held,effect,remaining,dead}=state;
    if(selected!==held){
      selected=held;
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===held)));
      action.textContent=held<0?'Toucher':'Injecter';
    }
    const status=dead?'Immobilisée':held>=0?effects[held]+' en main':effect<0?'':
      effects[effect]+(effect===2?' · simulée':'')+' · '+Math.ceil(remaining)+' s';
    if(status===previous)return;
    previous=status;
    label.parentElement.hidden=!status;
    label.textContent=status;
    cancel.textContent=dead?'Réanimer · X':'Annuler · X';
  };
}
