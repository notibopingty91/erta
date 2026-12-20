import * as T from 'three';
import {box,cyl,panel as display,rubber,iron,silver,lit} from './studio.js';
import {set} from './kit.js';
import {sound} from './sound.js';

export function probe(ctx,model,panel){
  const {slider,send,note}=ctx;
  box(model,rubber,0,.117,0,.265,.494,.098,.033);
  box(model,iron,0,.172,.051,.23,.31,.024,.016);
  cyl(model,silver,.087,.43,0,.012,.17);
  cyl(model,lit(0xc0ed82),.087,.515,0,.015,.025);
  const screen=document.createElement('canvas');
  screen.width=256;screen.height=240;
  const lcd=new T.CanvasTexture(screen);
  display(model,new T.MeshBasicMaterial({map:lcd}),0,.207,.065,.201,.19);
  for(const x of [-.068,0,.068])cyl(model,x?rubber:lit(0x9fe5ca),x,.073,.07,.021,.015).rotation.x=Math.PI/2;
  panel.innerHTML=`
    <label>Cible <select id="targetGroup">
      <option value="DNp01">Réflexe · DNp01</option>
      <option value="wingMotor">Vol · moteurs des ailes</option>
      <option value="legMotor">Marche · moteurs des pattes</option>
      <option value="KC">Mémoire · Kenyon</option><option value="MBON">Mémoire · MBON</option>
      <option value="PAM">Apprentissage · PAM</option><option value="PPL1">Apprentissage · PPL1</option>
      <option value="antenna">Toilettage · afférences antennaires</option>
      <option value="">Type ou body ID</option><option value="@">Électrode sur la carte</option>
    </select></label>
    <div class="pair"><input id="queryCell" placeholder="Type ou ID, séparés par des virgules" aria-label="Recherche neuronale" list="matches"><datalist id="matches"></datalist><button id="findCell">Cibler</button></div>
    <div hidden id="electrode"><small>Projection XY des somas · profondeur confondue. Clique sur la zone à lire.</small><canvas width="520" height="240"></canvas></div>
    <small id="found"></small>
    <canvas id="trace" width="520" height="90" aria-label="Fréquence de décharge de la sélection"></canvas>
    <small id="rates"></small>
    <div class="pair"><select id="direction" aria-label="Impulsions"><option value="pulse">Stimuler</option><option value="inhibit">Inhiber</option></select>
    <button id="restoreProbe">Restaurer</button><button id="clicks" aria-pressed="false">Clics</button></div>
    <div id="dials"></div>
    <details><summary>Historique</summary><div id="stimLog"></div></details>`;
  const $=s=>panel.querySelector(s),group=$('#targetGroup'),query=$('#queryCell'),mode=$('#direction');
  const power=slider($('#dials'),'Intensité','pulsePower',1,100,100,'%');
  const duration=slider($('#dials'),'Durée','pulseTime',.1,10,1,' s',.1);
  const freq=slider($('#dials'),'Fréquence','pulseHz',1,150,50,' Hz');
  const map=$('#electrode canvas'),g=map.getContext('2d'),graph=$('#trace').getContext('2d');
  const history=new Float32Array(100),lcdCtx=screen.getContext('2d');
  let ready=false,sounding=false,last=0,xy,scale,x0,y0,background,timeout,label,flash=0;
  function target(q,title){
    ready=false;label=title;history.fill(0);set($('#rates'),'');send('electrode',q);
  }
  function preset(){
    $('#electrode').hidden=group.value!=='@';
    if(group.value==='@'){target({},'Zone');send('map')}
    else if(group.value)target({group:group.value},group.value);
    else target({search:query.value},query.value);
  }
  group.onchange=preset;
  $('#findCell').onclick=()=>{group.value='';preset()};
  query.onkeydown=e=>{if(e.key==='Enter')$('#findCell').click()};
  query.oninput=()=>{
    clearTimeout(timeout);
    timeout=setTimeout(()=>send('search',{text:query.value.split(',').pop()}),160);
  };
  function plot(xyz){
    xy=xyz;map.hidden=!xy;
    if(!xy){note('Positions indisponibles dans le fichier léger.');return}
    x0=y0=Infinity;
    let x1=-Infinity,y1=-Infinity;
    for(let i=0;i<xy.length;i+=3)if(xy[i]>=0){
      x0=Math.min(x0,xy[i]);x1=Math.max(x1,xy[i]);
      y0=Math.min(y0,xy[i+1]);y1=Math.max(y1,xy[i+1]);
    }
    scale=Math.min(506/(x1-x0),226/(y1-y0));
    x0-=(520/scale-(x1-x0))/2;y0-=(240/scale-(y1-y0))/2;
    g.clearRect(0,0,520,240);g.fillStyle='#9de8d88c';
    for(let i=0;i<xy.length;i+=3)if(xy[i]>=0)g.fillRect((xy[i]-x0)*scale,(xy[i+1]-y0)*scale,1.3,1.3);
    background=g.getImageData(0,0,520,240);
  }
  map.onclick=e=>{
    if(!xy)return;
    const x=e.offsetX*520/map.clientWidth,y=e.offsetY*240/map.clientHeight;
    g.putImageData(background,0,0);g.beginPath();g.strokeStyle='#ffcb74';g.lineWidth=3;
    g.arc(x,y,10,0,Math.PI*2);g.stroke();
    target({point:[x/scale+x0,y/scale+y0],radius:10/scale},'XY '+Math.round(x)+','+Math.round(y));
  };
  mode.onchange=()=>{$('[name=pulseHz]').disabled=mode.value==='inhibit'};
  function record(text){
    const row=document.createElement('small'),log=$('#stimLog');
    row.textContent=new Date().toLocaleTimeString('fr-FR')+' · '+text;
    log.prepend(row);if(log.childElementCount>30)log.lastChild.remove();
  }
  $('#restoreProbe').onclick=()=>{send('restore');record('Retour à la normale')};
  function listen(on){sounding=on;$('#clicks').setAttribute('aria-pressed',String(on))}
  $('#clicks').onclick=()=>listen(!sounding&&!!sound());
  function draw(t){
    const hz=Math.round(t.hz);
    set($('#rates'),(t.before===null?'':'Avant '+t.before.toFixed(1)+' Hz · ')+(t.left?'Pendant':t.before===null?'Actuel':'Après')+' '+t.hz.toFixed(1)+' Hz · '+t.total+' décharges / 50 ms');
    history.copyWithin(0,1);history[99]=t.hz;
    graph.clearRect(0,0,520,90);graph.beginPath();graph.lineWidth=3;graph.strokeStyle='#beee89';
    for(let i=0;i<100;i++)graph.lineTo(i*5.25,87-Math.min(84,history[i]*.52));
    graph.stroke();
    const d=lcdCtx;
    d.fillStyle='#081917';d.fillRect(0,0,256,240);d.fillStyle='#b9ffbe';d.font='bold 34px monospace';
    d.fillText(label||'—',10,42,230);d.fillText(hz+' Hz',10,86);
    d.drawImage(graph.canvas,5,90,246,66);d.font='bold 25px monospace';
    d.fillText((mode.value==='pulse'?'+':'−')+power()+'%  '+duration()+'s',10,185);
    d.fillText(freq()+' Hz · '+t.n,10,221);lcd.needsUpdate=true;
    if(sounding&&t.total&&performance.now()-last>60){
      last=performance.now();const a=sound(),osc=a.createOscillator(),v=a.createGain();
      osc.frequency.value=890;v.gain.value=.045;
      v.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.019);
      osc.connect(v).connect(a.destination);osc.start();osc.stop(a.currentTime+.022);
    }
  }
  return {id:'probe',name:'Télécommande',icon:'M7 6h10v15H7zM14 6V2M9 10h6M10 14h1m2 0h1m-4 3h1m2 0h1',tilt:.32,reach:.47,
    help:'Choisis une cible, puis Utiliser. Les clics résument les décharges par fenêtre de 50 ms.',
    start:preset,ready:preset,
    use(){
      if(!ready){note('Cible indisponible dans le réseau actif.');return}
      flash=.3;
      send(mode.value,{hz:freq(),ms:Math.round(duration()*1000),power:power()/100});
      record(label+' · '+mode.selectedOptions[0].text+' '+power()+' % · '+duration()+' s'+(mode.value==='pulse'?' · '+freq()+' Hz':''));
    },
    message(m){
      if(m.map)plot(m.xyz);
      if(m.options)$('#matches').replaceChildren(...m.options.map(([value,name])=>new Option(name,value)));
      if(m.found!==undefined){
        ready=m.found>0;
        set($('#found'),ready?m.found+' neurone(s) · '+m.first.map(([name,id])=>name+' '+id).join(', '):'Indisponible · aucune cible active');
      }
    },
    sample:draw,
    tick(dt){flash=Math.max(0,flash-dt);model.rotation.x=-flash;return ready?'Électrode · '+label:''},
    stop(){clearTimeout(timeout);listen(false);ready=false}
  };
}
