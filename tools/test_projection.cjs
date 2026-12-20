const assert=require('node:assert/strict');
const {chromium}=require('playwright');
// Separate the sensor's cadence and occlusion from the cost of the full room.
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
   args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:720,height:540}});
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('**/room.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
   await p.goto(process.env.SITE||'http://127.0.0.1:8000/');
   const result=await p.evaluate(async()=>{
     const T=await import('three'),{retina}=await import('./vision.js'),{projection}=await import('./projector.js');
     const state={eye:true,health:{}},scene=new T.Scene(),camera=new T.PerspectiveCamera();
     const renderer=new T.WebGLRenderer({alpha:true});
     renderer.setSize(240,135);
     const head=new T.Group();
     head.position.set(0,1.6,-.55);head.rotation.set(0,Math.PI/2,.27,'YXZ');
     const fly={body:new T.Group(),phones:new T.Group(),head};
     const screen=projection(scene,camera,state);
     document.getElementById('health').hidden=false;
     const sample=retina(renderer,scene,fly,state);
     const choose=id=>{
       const menu=document.querySelector('#source');
       menu.value=id;menu.dispatchEvent(new Event('change'));
     };
     const tick=t=>{screen(1,t);sample(t)};
     choose('bars');tick(0);tick(.1);
     const before=state.retina.frame,at=performance.now();
     let elapsed=0,read=0,frame=before;
     while(elapsed<2200){
       await new Promise(requestAnimationFrame);
       elapsed=performance.now()-at;tick(.1+elapsed/1000);
       if(state.retina.frame>frame){read+=state.retina.readMs;frame++}
     }
     const stats={eyes:(frame-before)*1000/elapsed,readMs:read/(frame-before)};
     let time=4+elapsed/1000;
     for(const id of ['bars','blink','checker','square','audio']){
       choose(id);
       let peak=0,grow=0;
       for(let i=0;i<24;i++){
         state.sound={level:i%2,bass:0,peak:0};
         tick(time+=.08);
         peak=Math.max(peak,state.optic);
         grow=Math.max(grow,state.loom);
       }
       stats[id]={peak,grow};
     }
     stats.label=document.querySelector('#visionMode').textContent;
     choose('bars');
     const block=new T.Mesh(new T.PlaneGeometry(6,5),new T.MeshBasicMaterial({color:0x555555}));
     block.position.set(0,2,-2);scene.add(block);
     tick(time+=.08);tick(time+=.08);
     stats.blocked=state.optic;stats.points=state.retina.count;
     return stats;
   });
   console.log('Projection isolée',result);
   assert.deepEqual(errors,[]);
   for(const name of ['bars','blink','checker','square','audio'])assert(result[name].peak>15,name);
   assert(result.square.grow>.15);
   assert(result.bars.grow<.15&&result.checker.grow<.15);
   assert.equal(result.blocked,0);assert.equal(result.points,0);
   assert.match(result.label,/simulée/);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
