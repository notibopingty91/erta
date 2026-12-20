const assert=require('node:assert/strict');
const fs=require('node:fs');
const engine=process.env.BROWSER||'chromium';
const long=process.env.LONG==='true';
const dir=process.env.ARTIFACTS||'artifacts';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await require('playwright')[engine].launch(engine==='chromium'?{
   executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']
 }:engine==='firefox'?{headless:false,firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false,'media.autoplay.default':0}}:{});
 const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.25});
 const log=[],errors=[];
 p.setDefaultTimeout(120000);
 const record=(kind,...v)=>{log.push([kind,...v]);if(kind==='error')errors.push(v)};
 p.on('console',m=>record(m.type(),m.text()));
 p.on('pageerror',e=>record('error',e.message));
 p.on('requestfailed',r=>record('failed',r.url(),r.failure()));
 p.on('response',r=>record('http',r.status(),r.url(),r.headers()['content-type']));
 const snapshot=async name=>{
   const data=await p.evaluate(()=>{
     const s=window.state;
     return {ms:performance.now(),heap:performance.memory?.usedJSHeapSize,fps:framesSeen*1000/(performance.now()-since),
       mode:s.dead?'dead':s.free?s.motion.mode:'seat',effect:s.effect,n:s.n,hz:s.sample?.hz,
       audio:s.health.audio,health:s.health.errors,overflow:document.documentElement.scrollWidth-innerWidth};
   });
   record(name,data);console.log(name,data);
   await p.screenshot({path:dir+'/'+name+'.png'});
   await p.evaluate(()=>{window.framesSeen=0;window.since=performance.now()});
   return data;
 };
 try{
  await p.goto(process.env.SITE||'http://127.0.0.1:8000/?debug=1');
  await p.waitForFunction(()=>document.querySelector('#state').hidden||document.querySelector('#state').textContent.includes('impossible'));
  assert(await p.locator('#state').isHidden(),await p.locator('#state').textContent());
  await p.evaluate(async()=>{
    window.state=(await import('./room.js')).state;
    window.framesSeen=0;window.since=performance.now();
    requestAnimationFrame(function f(){window.framesSeen++;requestAnimationFrame(f)});
  });
  await p.waitForFunction(()=>window.state.sample?.now>0);
  const start=await p.evaluate(()=>state.sample.now);
  await p.waitForFunction(t=>state.sample.now>=t,start+(long?600000:11000),{timeout:long?1200000:120000});
  const idle=await snapshot('idle');
  assert.equal(await p.evaluate(()=>state.engine),'Rust/Wasm');
  assert.equal(idle.mode,'seat');assert(idle.n>=7140);
  await p.keyboard.press('v');
  await p.evaluate(async()=>{
    const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),sink=ctx.createMediaStreamDestination();
    osc.frequency.value=120;gain.gain.value=.04;
    osc.connect(gain).connect(sink);osc.start();window.tone=gain;
    window.testAudio=ctx;window.testSink=sink;window.testOsc=osc;
    ctx.resume().catch(e=>console.error(e));
    Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{configurable:true,value:async()=>sink.stream});

    if(!state.lowered)document.querySelector('#lower').click();
    const source=document.querySelector('#source');source.value='bars';source.dispatchEvent(new Event('change'));
  });
  console.log('Démarrage du flux de test');
  await p.locator('#listen').click({timeout:30000});
  await p.waitForFunction(()=>testAudio.state==='running',null,{timeout:30000});
  await p.waitForFunction(()=>state.health.audio>0&&state.sample.hz[0]>0&&state.sample.hz[1]>0);
  const weak=await snapshot('tone');
  assert(weak.hz[0]>0&&weak.hz[1]>0);
  await p.evaluate(()=>tone.gain.value=.6);
  await p.waitForFunction(()=>state.health.audio>.85);
  await snapshot('loud');
  for(const id of [0,1,'punish','reward']){
    await p.evaluate(id=>{
      if(typeof id==='number'){state.select(id);state.touch(performance.now()/1000)}
      else state.worker.postMessage({type:id});
    },id);
    await p.waitForTimeout(1700);await snapshot('effect-'+id);
  }
  for(const [width,height] of [[390,700],[1920,1080]]){
   await p.setViewportSize({width,height});await snapshot('width-'+width);
  }
  assert.deepEqual(errors,[]);
 }catch(e){
  console.error(errors);
  console.error(await p.evaluate(()=>[window.testAudio?.state,window.state?.health?.errors,document.querySelector('#state')?.textContent]).catch(String));
  await p.screenshot({path:dir+'/failure.png'}).catch(console.error);throw e;
 }finally{
  fs.writeFileSync(dir+'/log.json',JSON.stringify(log,null,2));await browser.close();
 }
})();
