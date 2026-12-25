const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dir=process.env.ARTIFACTS||'artifacts';
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
   args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,
   isMobile:true,hasTouch:true});
 page.setDefaultTimeout(90000);
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('request',r=>requests.push(r.url()));
 const tap=selector=>page.locator(selector).tap();
 const snapshot=async name=>{
   const data=await page.evaluate(()=>{
     const {renderer,state:s}=app;
     return {n:s.n,engine:s.engine,mode:s.mode,hz:s.sample?.hz,fps:s.fps,
       triangles:renderer.info.render.triangles,width:innerWidth,height:innerHeight,
       pixels:renderer.domElement.width*renderer.domElement.height,
       errors:s.health.errors,ms:Math.round(performance.now())};
   });
   console.log(name,data);
   await page.screenshot({path:dir+'/mobile-'+name+'.png',scale:'css'});
 };
 try{
   const site=process.env.SITE||'http://127.0.0.1:8000/';
   await page.goto(site);
   await page.evaluate(async()=>{window.app=await import('./room.js')});
   await page.waitForFunction(()=>app.state.sample);
   await snapshot('portrait');
   assert.deepEqual(await page.evaluate(()=>[app.state.engine,app.state.n]),['Rust/Wasm',9140]);
   assert(!requests.some(s=>s.includes('/data/full/')));
   await tap('#lower');
   await page.waitForFunction(()=>app.state.lowered);
   await tap('#touchTabs [data-panel=audio]');
   await page.selectOption('#source','bars');
   await page.waitForFunction(()=>app.state.sample.hz[1]>0);
   await tap('#touchTabs [data-panel=fly]');
   await tap('#calm');await tap('#touch');
   assert.equal(await page.evaluate(()=>app.state.effect),0);
   await tap('#cancel');
   await tap('#cocaine');await tap('#touch');
   assert.equal(await page.evaluate(()=>app.state.effect),2);
   await tap('#cancel');
   assert.equal(await page.evaluate(()=>app.state.effect),-1);
   await tap('#touchTabs [data-panel=walk]');
   const rect=await page.locator('#stick').boundingBox();
   const input=await page.context().newCDPSession(page);
   const touch=(type,...touchPoints)=>input.send('Input.dispatchTouchEvent',{type,touchPoints});
   const left={id:1,x:rect.x+rect.width/2,y:rect.y+rect.height/2};
   const right={id:2,x:300,y:310};
   const before=await page.evaluate(()=>[app.camera.position.z,app.camera.rotation.y]);
   await touch('touchStart',left);
   await touch('touchStart',left,right);
   await touch('touchMove',{...left,y:left.y-38},{...right,x:240});
   await page.waitForFunction(([z,y])=>app.camera.position.z<z-.01&&Math.abs(app.camera.rotation.y-y)>.01,before);
   await touch('touchEnd');
   await snapshot('walk');
   await tap('#touchTabs [data-panel=audio]');
   await tap('#max');
   assert.equal(await page.locator('.volume output').textContent(),'100 %');
   await page.setViewportSize({width:844,height:390});
   await snapshot('landscape');
   await tap('#touchTabs [data-panel=fly]');
   await tap('#release');await page.waitForFunction(()=>app.state.free);
   await tap('#release');
   await tap('#openLab');await page.waitForFunction(()=>!document.querySelector('#instruments').hidden);
   await tap('#leaveLab');
   await tap('#learning');
   await tap('#size');
   await page.waitForFunction(()=>app.state.max===164606&&app.state.mode==='Auto');
   await snapshot('full');
   assert.deepEqual(errors,[]);
   console.log('Mobile OK');
 }catch(e){
   console.error(errors);
   await page.screenshot({path:dir+'/mobile-failure.png',scale:'css'}).catch(console.error);
   throw e;
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
