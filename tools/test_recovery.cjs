const assert=require('node:assert/strict');
const fs=require('node:fs');
const engine=process.env.BROWSER||'chromium';
const dir=process.env.ARTIFACTS||'artifacts';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const options=engine==='chromium'?{executablePath:process.env.CHROMIUM||undefined,args:['--disable-3d-apis']}:
   engine==='firefox'?{headless:false,firefoxUserPrefs:{'webgl.disabled':true,'media.autoplay.default':0}}:
   {executablePath:process.env.WEBKIT||undefined};
 const browser=await require('playwright')[engine].launch(options);
 const p=await browser.newPage({viewport:{width:1280,height:840}});
 const errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>requests.push(r.url()));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 try{
   if(engine==='webkit')await p.addInitScript(()=>{
     const get=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:get.call(this,t,...a)};
   });
   await p.goto(process.env.SITE||'http://127.0.0.1:8000/');
   await p.waitForSelector('main.flat');
   assert.match(await p.innerText('#diagnosisTitle'),/WebGL 2/);
   await p.evaluate(async()=>{window.state=(await import('./recovery.js')).state});
   await p.waitForFunction(()=>state?.n===164606&&state.sample);
   assert(!requests.some(url=>url.includes('/vendor/three/')));
   assert(await p.isVisible('#scope'));
   await p.click('#cocaine');await p.click('#touch');
   await p.waitForFunction(()=>state.effect===2&&state.intensity>.9&&state.sample.leg>4);
   await p.click('#cancel');
   assert.equal(await p.evaluate(()=>state.effect),-1);
   await p.screenshot({path:dir+'/recovery.png'});
   await p.evaluate(()=>{
     Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{configurable:true,value:async()=>{
       const ctx=new AudioContext(),osc=ctx.createOscillator(),sink=ctx.createMediaStreamDestination();
       osc.frequency.value=120;osc.connect(sink);osc.start();window.toneSource={ctx,osc,sink};
       await ctx.resume();return sink.stream;
     }});
   });
   await p.click('#listen');
   await p.waitForFunction(()=>state.health.audio>0&&state.sample.hz[0]>0);
   console.log(engine,'120 Hz',await p.evaluate(()=>[state.health.audio,state.sample.hz[0]]));
   await p.click('#listen');
   await p.evaluate(()=>window.toneSource.ctx.close());
   await p.click('#openLab');await p.waitForSelector('#instruments');
   await p.click('#leaveLab');
   await p.click('#cue');await p.waitForFunction(()=>state.sample.hz[0]>0);
   await p.click('#sugar');await p.waitForFunction(()=>state.sample.result);
   await p.fill('#link','invalide');await p.click('#play');
   assert.match(await p.innerText('#error'),/invalide/);
   await p.click('#max');assert.equal(await p.innerText('.volume output'),'100 %');
   await p.route('https://www.youtube-nocookie.com/**',r=>r.fulfill({contentType:'text/html',body:'<p>Test</p>'}));
   await p.fill('#link','https://youtu.be/123456789ab');await p.click('#play');
   await p.waitForSelector('#projection iframe');
   await p.click('#stop');assert(!await p.isVisible('#projection'));
   await p.setViewportSize({width:390,height:844});
   await p.screenshot({path:dir+'/recovery-phone.png',fullPage:true});
   assert(await p.evaluate(()=>document.querySelector('main').scrollWidth<=innerWidth+1));
   console.log(engine,'2D',await p.evaluate(()=>[state.n,state.sample.result.index]));
   assert.deepEqual(errors,[]);
 }catch(e){
   console.error(errors,await p.evaluate(()=>document.querySelector('#detailsText')?.innerText));
   throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
