const assert=require('node:assert/strict');
const engine=process.env.BROWSER||'chromium';
const site=process.env.SITE||'http://127.0.0.1:8000/';
(async()=>{
  const browser=await require('playwright')[engine].launch(engine==='chromium'?{
    executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']
  }:engine==='firefox'?{headless:false,firefoxUserPrefs:{'webgl.force-enabled':true,'webgl.disabled':false}}:{});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}});
    p.setDefaultTimeout(90000);
    const external=[],errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await p.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.origin===new URL(site).origin)return r.continue();
      external.push(url.origin);return r.abort();
    });
    await p.goto(site);
    await p.evaluate(async()=>{window.app=await import('./room.js')});
    await p.waitForFunction(()=>app.state.n===164606&&app.state.sample);
    assert(await p.isHidden('#diagnosis'));
    assert.deepEqual(external,[]);
    assert.deepEqual(errors,[]);
    console.log('Local only',engine,await p.evaluate(()=>[app.state.n,performance.now()]));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
