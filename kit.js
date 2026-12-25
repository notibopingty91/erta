import * as T from 'three';
import {group,ball,box,paint,iron,steel,gold,stencilled,bake} from './studio.js';
import {Inventory} from './inventory.mjs';
import {syringes} from './syringes.js';

const $=s=>document.querySelector(s);
const clamp=T.MathUtils.clamp;
export const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
export function slider(parent,label,name,min,max,value,unit='',step=1){
  const line=document.createElement('label');
  line.innerHTML='<span>'+label+'</span><input type="range"><output></output>';
  const input=line.children[1];
  Object.assign(input,{min,max,step,value,name});
  input.oninput=()=>set(line.lastChild,input.value+unit);
  input.oninput();parent.append(line);
  return ()=>input.valueAsNumber;
}
export function instrumentsKit(scene,camera,state,fly,renderer,installers){
  const canvas=$('#scene'),mark=$('#aim'),prompt=$('#prompt');
  const menu=document.createElement('section');
  menu.id='kit';menu.hidden=true;
  menu.innerHTML=`
    <div class="kitTitle">INSTRUMENTS <button title="Fermer" aria-label="Fermer">×</button></div>
    <div id="slots"></div><div id="settings"></div>
    <div id="useRow" hidden><button id="activate">Utiliser <kbd>Espace</kbd></button>
    <button id="stow">Ranger <kbd>⌫</kbd></button></div>
    <div id="feedback" role="status"></div>`;
  $('#neural').append(menu);
  const toggle=document.createElement('button');
  toggle.id='inventory';toggle.innerHTML='Objets <kbd>I</kbd>';
  toggle.setAttribute('aria-controls','kit');toggle.setAttribute('aria-expanded','false');
  $('#neural>.row').append(toggle);
  function show(on){
    if(on&&!$('#lab').hidden)$('#learning').click();
    if(on&&document.pointerLockElement)document.exitPointerLock();
    menu.hidden=!on;toggle.setAttribute('aria-expanded',String(on));
  }
  toggle.onclick=()=>show(menu.hidden);
  menu.querySelector('button').onclick=()=>show(false);
  $('#learning').addEventListener('click',()=>show(false));
  const note=text=>set($('#feedback'),text);
  const inv=new Inventory(()=>state.send('instrument',{op:'stop'}));
  const rack=group(scene,2.19,1.05,1.47);
  rack.rotation.y=-.32;
  box(rack,iron,0,-.015,0,1.23,.09,.26,.02);
  for(const s of [-1,1])box(rack,steel,.55*s,.03,-.12,.03,.13,.09);
  stencilled(rack,'INSTRUMENTS    /    07',0,-.016,.131,.48,.055);
  const layer=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.01,8);
  eye.position.z=3;
  layer.environment=scene.environment;
  layer.add(new T.HemisphereLight(0xdafff3,0x56372e,1.5));
  const key=new T.DirectionalLight(0xffedcd,2.1);
  key.position.set(-2,3,2);layer.add(key);
  const hand=group(layer),glove=paint(0x44655e,.48);
  const palm=group(hand);
  ball(palm,glove,.052,-.076,-.049,.107,.168,.085);
  ball(palm,glove,.09,-.33,-.08,.109,.27,.11).rotation.z=.28;
  for(let i=0;i<4;i++)ball(palm,glove,.013,-.012-i*.049,.022,.083,.031,.053).rotation.z=.14;
  ball(palm,glove,.081,-.026,.056,.042,.098,.043).rotation.z=.67;
  const ray=new T.Raycaster(),aim=new T.Vector2(),target=new T.Vector3();
  const context={state,fly,scene,ray,aim,camera,hand,note,slider,speed:0,
    send:(op,data={})=>state.send('instrument',{...data,op,epoch:inv.epoch}),
    anchor:target,feedback:$('#feedback')};
  function point(x,y){
    aim.set(x,y);
    mark.style.left=prompt.style.left=(50+x*50)+'%';
    mark.style.top=(50-y*50)+'%';prompt.style.top='calc('+mark.style.top+' + 32px)';
  }
  function updateRay(){
    camera.updateMatrixWorld();ray.setFromCamera(aim,camera);
    fly.body.getWorldPosition(target);
  }
  let entered=0;
  const docks=[];
  for(const install of installers){
    const index=inv.objects.size;
    const dock=group(rack,(index-1.5)*.298,.056,0);
    box(dock,gold,0,-.014,0,.202,.024,.15,.008);
    const model=group(dock),panel=document.createElement('div'),button=document.createElement('button');
    panel.hidden=true;$('#settings').append(panel);$('#slots').append(button);
    try{
      const tool=install(context,model,panel);
      button.innerHTML='<svg viewBox="0 0 24 24"><path d="'+tool.icon+'"/></svg>'+tool.name;
      button.dataset.tool=tool.id;button.setAttribute('aria-pressed','false');
      button.onclick=()=>kit.select(tool.id);
      // Keep an inexpensive static batch on the cart. Only the held model bends.
      tool.stop?.();model.removeFromParent();
      const resting=model.clone();
      resting.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.castShadow=false}});
      bake(resting);resting.scale.setScalar(.68);
      resting.position.set(0,.121,0);resting.rotation.set(-.18,0,.07);
      dock.add(resting);
      docks.push({id:tool.id,resting});
      function put(){
        tool.stop?.();model.removeFromParent();resting.visible=true;
        button.setAttribute('aria-pressed','false');panel.hidden=true;
      }
      put();
      inv.add({...tool,model,put,take(){
        resting.visible=false;hand.add(model);model.scale.setScalar(1);model.position.set(0,0,0);model.rotation.set(0,0,0);
        button.setAttribute('aria-pressed','true');panel.hidden=false;
        entered=performance.now();context.speed=0;point(0,0);note(tool.help);
        tool.start?.();
      }});
    }catch(e){
      dock.removeFromParent();panel.remove();button.remove();
      state.health.report(install.name+'.js',e);
    }
  }
  const kit=state.kit={
    get held(){return inv.held},
    pick(x,y){
      if(state.held!==-1||inv.held)return false;
      camera.updateMatrixWorld();ray.setFromCamera({x,y},camera);
      for(const {id,resting} of docks){
        resting.updateWorldMatrix(true,true);
        if(ray.intersectObject(resting,true).length){
          kit.select(id);show(true);return true;
        }
      }
      return false;
    },
    select(id){
      if(state.held!==-1)$('#'+syringes[state.held].id).click();
      inv.select(id);$('#useRow').hidden=false;canvas.focus({preventScroll:true});
    },
    stow(){
      if(!inv.held)return;
      inv.stow();$('#useRow').hidden=true;note('Objet replacé sur le chariot.');
      point(0,0);mark.classList.remove('onTarget');set(prompt,'');
    },
    use(x=aim.x,y=aim.y){
      if(!inv.held)return;
      point(x,y);updateRay();
      if(!state.n)return note('Connectome indisponible ou en cours de chargement.');
      inv.use();
    },
    message(m){if(m.epoch===inv.epoch)inv.held?.message?.(m)},
    sample(m){if(m.tool?.epoch===inv.epoch)inv.held?.sample?.(m.tool,m)},
    render(dt,now){
      const h=inv.held;if(!h)return;
      updateRay();
      context.speed*=Math.exp(-dt*5);
      const a=camera.aspect;
      if(eye.right!==a){eye.left=-a;eye.right=a;eye.updateProjectionMatrix()}
      const reach=h.reach??.66,angle=h.tilt??.70;
      const side=aim.x*a+Math.sin(angle)*reach>a-.09?-1:1;
      const dx=side*Math.sin(angle)*reach,dy=Math.cos(angle)*reach;
      hand.position.set(aim.x*a+dx,aim.y-dy-.24*Math.exp(-(performance.now()-entered)/115),0);
      hand.rotation.z=angle*side;
      const label=h.tick(dt,now);
      mark.classList.toggle('onTarget',!!label);
      set(prompt,label||h.name);
      const clear=renderer.autoClear;renderer.autoClear=false;
      try{renderer.clearDepth();renderer.render(layer,eye)}finally{renderer.autoClear=clear}
    }
  };
  $('#activate').onclick=()=>kit.use();$('#stow').onclick=kit.stow;
  document.addEventListener('pointerlockchange',()=>{if(inv.held)point(0,0)});
  document.addEventListener('mousemove',e=>{
    if(!inv.held)return;
    const locked=document.pointerLockElement===canvas;
    if(!locked&&e.target!==canvas)return;
    context.speed=Math.max(context.speed,clamp(Math.hypot(e.movementX,e.movementY)/40,0,1));
    if(!locked&&!e.buttons)point(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight);
  });
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select,[contenteditable]')||
       $('dialog').open||$('#projection').classList.contains('preview'))return;
    if(e.code==='KeyI'){if(!e.repeat)toggle.click()}
    else if(inv.held&&(e.code==='Backspace'||e.code==='Space')){
      if(e.code==='Space'&&e.target.matches('button'))return;
      e.preventDefault();
      if(!e.repeat)e.code==='Space'?kit.use():kit.stow();
    }
  });
  return kit;
}
