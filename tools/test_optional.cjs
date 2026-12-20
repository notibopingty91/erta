const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const modules=['lab','kit','feather','bitter','snap','probe'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']});
 try{
   for(const broken of [modules,['snap']]){
     const p=await browser.newPage();
     p.setDefaultTimeout(90000);
     const errors=[];
     p.on('pageerror',e=>errors.push(e.message));
     for(const name of broken)await p.route('**/'+name+'.js',r=>r.fulfill({
       contentType:'text/javascript',body:broken.length===1?"export function snap(){throw Error('installation')}":"throw Error('import')"
     }));
     await p.goto(process.env.SITE||'http://127.0.0.1:8000/');
     await p.evaluate(async()=>{window.app=await import('./room.js')});
     await p.waitForFunction(()=>app.state.n>0&&app.state.sample&&app.renderer.info.render.calls>0);
     const reports=await p.evaluate(()=>app.state.health.errors);
     console.log(broken,reports);
     for(const name of broken)assert(reports.some(e=>e.startsWith(name+'.js')));
     assert(await p.isHidden('#diagnosis'));
     assert.equal(await p.locator('#slots button').count(),broken.length===1?3:0);
     assert.deepEqual(errors,[]);
     await p.close();
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
