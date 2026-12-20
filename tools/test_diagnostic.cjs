const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const site=process.env.SITE||'http://127.0.0.1:8000/';
(async()=>{
  for(const noGL of [true,false]){
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
      args:[noGL?'--disable-3d-apis':'--enable-unsafe-swiftshader']});
    try{
      const p=await browser.newPage({permissions:['clipboard-read','clipboard-write']});
      if(!noGL)await p.route('**/room.js',r=>r.abort());
      await p.goto(site);
      await p.waitForSelector('#diagnosis');
      assert(!await p.isVisible('#screen>div'));
      const text=await p.innerText('#detailsText');
      for(const field of ['URL','Renderer','webglcontextcreationerror','Navigateur','Système','navigator.onLine','Stockage local',
         noGL?'chrome://gpu':'VPN',noGL?'WebGL 2 indisponible':'Module inaccessible'])assert(text.includes(field),text);
      await p.click('#copyReport');
      await p.waitForFunction(()=>document.querySelector('#copyStatus').textContent==='Copié');
      assert((await p.evaluate(()=>navigator.clipboard.readText())).includes(text.trim()));
      console.log(text.split('\n').slice(0,5));
    }finally{await browser.close()}
  }
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage();
    await p.route('**/room.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      window.attempts=[];
      HTMLCanvasElement.prototype.getContext=function(type,opts){
        if(type==='webgl2'){
          window.attempts.push(opts);
          if(window.attempts.length<3){
            this.dispatchEvent(new WebGLContextEvent('webglcontextcreationerror',{statusMessage:'test du pilote'}));
            return null;
          }
        }
        return get.call(this,type,opts);
      };
    });
    await p.goto(site);
    const [opts,info]=await p.evaluate(async()=>[window.attempts,(await import('./graphics.js')).graphics]);
    assert.equal(opts.length,3);
    assert(opts[0].antialias&&!opts[1].antialias&&opts[1].powerPreference==='default');
    assert.equal(opts[2].failIfMajorPerformanceCaveat,false);
    assert.equal(info.profile,'compatible');
    assert.deepEqual(info.events,['test du pilote','test du pilote']);
    console.log(info.attempts);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
