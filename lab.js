const $=id=>document.getElementById(id);
function download(blob,name){
 const link=document.createElement('a');link.download=name;link.href=URL.createObjectURL(blob);
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function memory(write,value){
 return new Promise((ok,fail)=>{
   const open=indexedDB.open('erta',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('session');
   open.onerror=()=>fail(open.error);
   open.onsuccess=()=>{
     const db=open.result,t=db.transaction('session',write?'readwrite':'readonly');
     const store=t.objectStore('session'),q=write?store.put(value,'gain'):store.get('gain');
     t.oncomplete=()=>{db.close();ok(q.result)};t.onabort=()=>fail(t.error);
   };
 });
}
export function instruments(state,canvas,scents){
 const panel=document.createElement('section');panel.id='instruments';panel.hidden=true;
 document.querySelector('main').append(panel);
 panel.innerHTML=`
 <div class="row"><b>LABO / 07</b><button id="leaveLab">Fermer · U</button></div>
 <output id="finding">Aucune intervention</output>
 <details open><summary>Expériences</summary>
 <div class="row"><button id="punish">PPL1 −</button><button id="odor1">Vinaigre · DM1</button><button id="odor2">Vinaigre · VA2</button></div>
 <small id="olf">Odeurs simulées · apprentissage non démontré</small>
 <div class="row"><button id="contrast">A+ / B−</button><button id="extinct">Extinction</button><button id="reverse">Inversion</button><button id="discrim">Discrimination</button><button id="halt">Stop</button></div>
 <canvas width="580" height="114" id="curve"></canvas><small id="trial">Valence par essai · Hz</small>
 <div class="row"><button id="saveGain">Sauver</button><button id="restoreGain">Restaurer</button><button id="exportGain">JSON ↓</button><button id="importGain">JSON ↑</button><input id="gainFile" type="file" accept=".json" hidden></div>
 <button id="spikeCsv">CSV · décharges échantillonnées</button>
 <label>Revoir les mesures<input type="range" min="0" max="0" id="replay"></label><div id="past"></div>
 </details>
 <details><summary>Stimulation et son</summary>
 <input id="targetType" value="DNp01" list="presets" aria-label="Type ou groupe"><datalist id="presets"><option>DNp01</option><option>MBON</option><option>PAM</option><option>PPL1</option><option>MDN</option><option>DNa02</option></datalist>
 <div class="row"><button id="silence">Inhiber</button><button id="force">Forcer</button><button id="normal">Réinitialiser</button></div>
 <button id="sing">Chant · pIP10</button><small>P1 non identifié · chant et aile approximatifs</small>
 <label><input id="listenCells" type="checkbox"> Électrode stéréo</label><input id="cellVolume" type="range" min="0" max="100" value="15" aria-label="Volume électrode">
 </details>
 <details id="mapBox"><summary>Hologramme · somas</summary>
 <input id="neuronFilter" placeholder="Filtrer par type" aria-label="Filtrer par type">
 <canvas width="600" height="410" id="atlas"></canvas>
 <small id="mapInfo">Clique sur un point pour lire sa fiche.</small>
 </details>
 <details open><summary>Caméras</summary><div class="row"><button id="eye">Vision</button><button id="movie">Cinéma</button><button id="photo">Photo</button><button id="clip">Filmer</button></div>
 <small>Enregistrement du rendu 3D et du son du labo.</small></details>`;
 const note=t=>$('finding').textContent=t;
 const send=(type,id)=>state.send(type,id);
 const toggle=()=>{
   panel.hidden=!panel.hidden;
   if(!panel.hidden){document.exitPointerLock?.();send('inspect',true)}
   else send('inspect',sound);
 };
 $('openLab').onclick=$('leaveLab').onclick=toggle;
 addEventListener('keydown',e=>{if(e.code==='KeyU'&&!e.repeat&&!e.target.matches('input,textarea')&&!document.querySelector('dialog').open)toggle()});
 let ctx,bus,sound=false,atlas,recorder,lastClick=0,highlight,inspectTime=0;
 const history=[],scores=[],points=[];
 function unlock(){
   if(!ctx){ctx=new AudioContext();bus=ctx.createMediaStreamDestination()}
   ctx.resume();
 }
 function tick(freq,level,side,duration=.012){
   if(!ctx||ctx.state!=='running')return;
   const o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();
   o.frequency.value=freq;p.pan.value=side;
   g.gain.setValueAtTime(level,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.00001,ctx.currentTime+duration);
   o.connect(g).connect(p);p.connect(ctx.destination);p.connect(bus);o.start();o.stop(ctx.currentTime+duration);
 }
 $('listenCells').onchange=e=>{unlock();sound=e.target.checked;send('inspect',sound||!panel.hidden)};
 $('sing').onclick=()=>{unlock();send('song')};
 $('punish').onclick=()=>send('punish');
 for(const id of ['silence','force','normal'])$(id).onclick=()=>send('perturb',{type:id==='normal'?'':$('targetType').value.trim(),action:id});
 state.smell=id=>{
   const jar=scents?.[id-6];
   if(jar){
     const {x,z}=jar.getWorldPosition(jar.position.clone());
     state.odourGoal={x,z};
   }
   send('play',id);
   note(id===6?'Bocal DM1 · ouvert':'Bocal VA2 · ouvert');
   clearTimeout(state.odorTimer);state.odorTimer=setTimeout(()=>state.odourGoal=null,3000);
 };
 $('odor1').onclick=()=>state.smell(6);$('odor2').onclick=()=>state.smell(7);
 const repeat=(n,...steps)=>Array.from({length:n},()=>steps).flat();
 const plans={contrast:repeat(5,[0,1],[1,-1]),extinct:repeat(6,[0,0]),
   reverse:[...repeat(5,[0,1]),...repeat(5,[0,-1])],discrim:[...repeat(5,[0,1]),[1,0],[0,0]]};
 for(const [id,steps] of Object.entries(plans))$(id).onclick=()=>{
   state.unlock?.();scores.length=0;state.training=true;send('protocol',steps);note($(id).textContent+' · '+steps.length+' essais');
 };
 $('halt').onclick=()=>{state.training=false;send('stop');note('Arrêt')};
 $('saveGain').onclick=()=>send('memory','save');
 $('exportGain').onclick=()=>send('memory','export');
 $('restoreGain').onclick=()=>memory(false).then(data=>send('restore',data)).catch(()=>note('Stockage indisponible'));
 $('importGain').onclick=()=>$('gainFile').click();
 $('gainFile').onchange=async e=>{try{send('restore',JSON.parse(await e.target.files[0].text()).gain)}catch{note('JSON invalide')}};
 $('spikeCsv').onclick=()=>download(new Blob(['ms,index,bodyId\n',...history.map(r=>r.events.map(([t,i])=>[t,i,atlas?.ids?.[i]??''].join(',')+'\n').join(''))]),'decharges.csv');
 $('replay').oninput=e=>{
   const r=history[e.target.value];if(r)$('past').textContent=r.now+' ms · '+r.hz.map(v=>v.toFixed(1)).join(' / ')+' Hz';
 };
 function plot(m){
   scores.push(m);const g=$('curve').getContext('2d');
   g.clearRect(0,0,580,114);g.fillStyle='#779384';g.fillRect(0,56,580,1);
   scores.slice(-20).forEach(({id,index},i)=>{
     g.fillStyle=index>0?'#bafa99':'#ff967d';g.fillRect(i*29,56,21,-Math.max(-50,Math.min(50,index*2)));
     g.fillText('ABCDEFGH'[id],i*29+6,110);
   });
   $('trial').textContent='Essai '+scores.length+' · '+'ABCDEFGH'[m.id]+' · '+m.index.toFixed(2)+' Hz';
 }
 function project(){
   if(!atlas||!$('mapBox').open||panel.hidden)return;
   const g=$('atlas').getContext('2d');g.clearRect(0,0,600,410);points.length=0;
   const filter=$('neuronFilter').value.toLowerCase(),angle=performance.now()/9000;
   const c=Math.cos(angle),s=Math.sin(angle);
   const {xyz,types,bounds}=atlas;
   if(!xyz)return;
   const pixels=g.createImageData(600,410),buffer=pixels.data;
   for(let i=0;i<Math.min(state.n,types.length);i++){
     if(filter&&!types[i].toLowerCase().includes(filter))continue;
     if(xyz[i*3]<0){
       // Missing soma positions are indexed in a separate non-anatomical strip.
       const u=(i*127)%590+4,v=380+atlas.band[i]*1.05;
       points.push(i,u,v);
       const j=4*(Math.floor(v)*600+u);
       buffer[j]=highlight[i]?255:142;buffer[j+1]=highlight[i]?195:112;buffer[j+2]=185;buffer[j+3]=185;
       continue;
     }
     const x=xyz[i*3]-bounds[0],y=xyz[i*3+1]-bounds[1],z=xyz[i*3+2]-bounds[2];
     const u=300+(c*x+s*z)*bounds[3],v=185+y*bounds[3];
     points.push(i,u,v);
     const hz=highlight?.[i]||0;
     const ix=Math.floor(u),iy=Math.floor(v);
     if(ix<0||ix>=597||iy<0||iy>=407)continue;
     const at=4*(iy*600+ix);
     if(!hz&&buffer[at+3]===255)continue;
     for(let dy=0;dy<(hz?3:1);dy++)for(let dx=0;dx<(hz?3:1);dx++){
       const j=at+4*(dy*600+dx);
       buffer[j]=hz?255:101;buffer[j+1]=hz>60?155:230;
       buffer[j+2]=hz?89:202;buffer[j+3]=hz?255:100;
     }
   }
   g.putImageData(pixels,0,0);
   $('mapInfo').textContent=points.length/3+' cellules · bande violette par superclasse, non anatomique · clic pour la fiche';
 }
 $('atlas').onclick=e=>{
   const box=e.target.getBoundingClientRect();let best=100,id;
   for(let q=0;q<points.length;q+=3){
     const d=(points[q+1]-e.offsetX*600/box.width)**2+(points[q+2]-e.offsetY*410/box.height)**2;
     if(d<best){best=d;id=points[q]}
   }
   if(id!==undefined)send('cell',id);
 };
 state.labMessage=m=>{
   if(m.type==='note')note(m.text);
   if(m.type==='result')plot(m);
   if(m.type==='memory'){
     if(m.id==='save')memory(true,m.data).then(()=>note('Mémoire enregistrée')).catch(()=>note('Stockage indisponible'));
     else download(new Blob([JSON.stringify({gain:m.data})]),'memoire.json');
   }
   if(m.type==='ready'&&(!panel.hidden||sound))send('inspect',true);
   if(m.type==='atlas'){
     atlas=m;highlight=new Uint16Array(m.types.length);
     if(!m.xyz){$('mapInfo').textContent='Positions disponibles avec le réseau complet';return}
     const lo=[Infinity,Infinity,Infinity],hi=[0,0,0];
     for(let i=0;i<m.xyz.length;i++)if(m.xyz[i]>=0){
       lo[i%3]=Math.min(lo[i%3],m.xyz[i]);hi[i%3]=Math.max(hi[i%3],m.xyz[i]);
     }
     const classes=[...new Set(m.regions)];m.band=Uint8Array.from(m.regions,k=>classes.indexOf(k));
     m.bounds=lo.map((x,i)=>(hi[i]+x)/2);m.bounds.push(350/Math.max(...lo.map((x,i)=>hi[i]-x)));
   }
 };
 state.labSample=m=>{
   if(sound&&m.hz[4]>1&&m.now%250===0)tick(54,Math.min(.025,m.hz[4]*.001),0,.19);
   if(m.song&&m.wing>0)tick(170,.08,.6,.05);
   if(sound&&m.events.length&&atlas){
     const i=m.events[0][1];const region=atlas.regions[i]||'';
     const pitch=region.startsWith('vnc')?280:region.startsWith('ol')?1100:region.startsWith('cb')?650:470;
     tick(pitch,$('cellVolume').value*.001,atlas.sides[i]==='L'?-.8:.8);
   }
   if(panel.hidden)return;
   history.push({now:m.now,hz:m.hz,events:m.events});if(history.length>1200)history.shift();
   $('replay').max=history.length-1;
   if(m.olf[0])$('olf').textContent='ORN / PN / KC · '+m.olf.join(' / ')+' décharges en 50 ms';
   if(m.fired&&highlight){
     highlight.fill(0);for(let i=0;i<m.fired.length;i+=2)highlight[m.fired[i]]=m.fired[i+1]*20;
   }
   if(performance.now()-inspectTime>=350){project();inspectTime=performance.now()}
 };
 for(const [id,key] of [['eye','eye'],['movie','cinema']])$(id).onclick=()=>{
   state[key]=!state[key];$(id).setAttribute('aria-pressed',String(state[key]));
   if(key==='eye')$('facetsToggle').setAttribute('aria-pressed',String(state.eye));
 };
 $('photo').onclick=()=>state.photo=()=>canvas.toBlob(blob=>download(blob,'erta.png'));
 $('clip').onclick=()=>{
   if(recorder?.state==='recording'){recorder.stop();return}
   try{
     unlock();const stream=canvas.captureStream(30);stream.addTrack(bus.stream.getAudioTracks()[0]);
     recorder=new MediaRecorder(stream);const chunks=[];
     recorder.ondataavailable=e=>chunks.push(e.data);
     recorder.onstop=()=>{download(new Blob(chunks,{type:recorder.mimeType}),'erta.webm');stream.getVideoTracks()[0].stop();$('clip').textContent='Filmer'};
     recorder.start();$('clip').textContent='Terminer';
   }catch{note('Capture indisponible')}
 };
}
