import * as T from 'three';
import {ball,cyl,paint,lit,ring,silver,rubber} from './studio.js';
import {set} from './kit.js';

// Flat support surfaces in world coordinates, matching furniture.js.
const surfaces=[
  [0,0,1.63,.885,1.08,-.19,'Table'],
  [2.419,.829,.824,.56,1.18,-.32,'Chariot'],
  [2.139,-1.62,.73,.54,1.081,-.357,'Meuble'],
  [-3.39,-3.46,1.315,.355,2.962,.145,'Étagère'],
  [0,0,5,4.2,.008,0,'Sol']
];
export function bitter(ctx,model,panel){
  const {fly,scene,state,slider,send,ray}=ctx;
  const amber=paint(0xef8436,.18,.1,{emissive:0xa74409,emissiveIntensity:.7});
  const glass=paint(0x9fe0dd,.19,.1,{transparent:true,opacity:.35,depthWrite:false});
  ball(model,rubber,0,-.076,0,.068,.125,.068);
  cyl(model,silver,0,.039,0,.055,.064);
  cyl(model,glass,0,.211,0,.044,.28,.036);
  cyl(model,amber,0,.19,0,.032,.24,.029);
  for(let i=0;i<6;i++)cyl(model,rubber,0,.1+i*.039,0,.045-i*.0015,.004);
  cyl(model,silver,0,.431,0,.031,.16,.008);
  const bead=ball(model,amber,0,.521,0,.017,.031,.017);
  const drop=ball(scene,amber,0,0,0,1);drop.name='Goutte amère';
  const cursor=ring(scene,lit(0xffcd6f),0,0,0,.066,.005);
  cursor.rotation.x=-Math.PI/2;
  const power=slider(panel,'Concentration','bitterPower',5,100,75,'%');
  const volume=slider(panel,'Quantité','bitterQty',1,10,5,' u');
  const duration=slider(panel,'Durée','bitterTime',.2,5,1,' s',.1);
  const button=document.createElement('button');button.textContent='Supprimer la goutte';button.id='removeDrop';
  const report=document.createElement('small');panel.append(button,report);
  const p=new T.Vector3(),probe=new T.Vector3();
  let radius=0,pressed=0,spent=false,dose,peak=0;
  function aim(){
    const {origin:o,direction:d}=ray.ray;
    if(d.y>=0)return;
    for(const [x,z,w,h,y,a,label] of surfaces){
      const k=(y-o.y)/d.y;
      if(k<0||k>8)continue;
      ray.ray.at(k,p);
      const dx=p.x-x,dz=p.z-z,c=Math.cos(a),s=Math.sin(a);
      if(Math.abs(dx*c-dz*s)<=w&&Math.abs(dx*s+dz*c)<=h)return label;
    }
  }
  function contact(){
    for(const leg of fly.legs){
      probe.copy(leg.foot).applyMatrix4(leg.distal.matrixWorld);
      if(probe.distanceTo(drop.position)<radius+.045)return 'patte';
    }
    fly.mouth.localToWorld(probe.set(.31,-.15,0));
    if(probe.distanceTo(drop.position)<radius+.05)return 'trompe';
  }
  function clear(){
    spent=false;drop.visible=cursor.visible=false;button.disabled=true;set(report,'');
    pressed=peak=0;
  }
  button.onclick=()=>{clear();send('stop');ctx.note('Goutte retirée.')};
  return {id:'bitter',reach:.54,name:'Goutte amère',icon:'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13zm-3 13q0 3 3 3',
    help:'Dépose la goutte près des pattes. Contact et relais vers PPL1 approximatifs. Une dose par dépôt.',
    use(){
      if(!aim()){ctx.note('Vise le plateau, le chariot, le meuble, l’étagère ou le sol.');return}
      send('stop');clear();
      radius=.052+.014*volume();pressed=1;
      drop.position.copy(p);drop.position.y+=.018;
      drop.scale.set(radius,.042,radius);drop.visible=true;
      dose={power:power()/100,ms:Math.round(duration()*1000)};
      button.disabled=false;set(report,'Goutte déposée · en attente de contact');
    },
    tick(dt){
      const surface=aim();cursor.visible=!!surface;
      if(surface){cursor.position.copy(p);cursor.position.y+=.012}
      pressed=Math.max(0,pressed-Math.min(dt,.1)*2.5);
      bead.scale.y=.031*(1-pressed);model.rotation.z=-.37*pressed;
      if(drop.visible&&!spent){
        const zone=contact();
        if(zone){spent=true;send('bitter',dose);set(report,'Contact · '+zone)}
      }
      return surface;
    },
    sample(t,m){
      if(t.total<peak)return;
      peak=t.total;
      const response=Math.min(1,t.hz/120);
      if(response){
        state.withdraw=Math.max(state.withdraw||0,response*(.65+.35*Math.min(1,m.leg)));
        state.threat=performance.now()+800*response;
      }
      set(report,(t.proxy?'LB1a–d indisponibles · approximation directe PPL1':t.n+' LB1a–d · lien PPL1 approximatif')+
        ' · '+t.total+' décharges / 50 ms · '+(response?'retrait simulé':'aucune réponse'));
    },
    stop:clear
  };
}
