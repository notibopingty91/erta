const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const dir=process.env.ARTIFACTS||'artifacts';
fs.mkdirSync(dir,{recursive:true});
const rows=[];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
   args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.setDefaultTimeout(150000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const save=async name=>{
   const pngs=await page.evaluate(()=>['raw0','raw1','facets'].map(id=>document.getElementById(id).toDataURL()));
   pngs.forEach((url,i)=>fs.writeFileSync(dir+'/'+name+'-'+['left','right','facets'][i]+'.png',Buffer.from(url.split(',')[1],'base64')));
   await page.screenshot({path:dir+'/'+name+'-room.png'});
 };
 const record=async (name,frames)=>{
   const data=await page.evaluate(async frames=>{
     const d=s.retina,start=performance.now(),first=d.frame,out=[];
     for(let i=0;i<frames;i++){
       const at=d.frame;
       while(at===d.frame)await new Promise(requestAnimationFrame);
       out.push({optic:s.optic,loom:s.loom,flow:d.flow,readMs:d.readMs,visual:s.health.visual,
         hz:s.sample.hz[1],dn:s.sample.dn,motor:s.sample.hz[3],head:app.fly.head.rotation.z});
     }
     return {n:s.n,fps:s.fps,eyes:(d.frame-first)*1000/(performance.now()-start),holes:d.holes,center:d.center,out};
   },frames);
   rows.push({name,...data});console.log(name,JSON.stringify(data));return data;
 };
 try{
   const url=new URL(process.env.SITE||'http://127.0.0.1:8000/');
   url.searchParams.set('debug','1');
   await page.goto(url.href);
   await page.evaluate(async()=>{window.app=await import('./room.js');window.s=app.state});
   await page.waitForFunction(()=>s.sample&&s.retina?.frame>1);
   await page.evaluate(()=>{
     document.getElementById('eye').click();
     document.getElementById('lower').click();
     const frame=document.createElement('iframe');
     frame.srcdoc='<style>body{background:repeating-linear-gradient(90deg,red 0 42px,lime 42px 84px,blue 84px 126px);animation:move 730ms linear infinite}@keyframes move{to{background-position:126px}}</style>';
     document.querySelector('#screen').append(frame);
   });
   await page.waitForFunction(()=>s.watch>.98&&!document.querySelector('#facets').hidden);
   const before=await record('dom',6);
   await save('dom');
   // Two renders in a single JS task. Only the CSS pattern changes, pose and lighting stay fixed.
   const pair=await page.evaluate(()=>{
     const body=document.querySelector('#screen iframe').contentDocument.body;
     body.style.animation='none';
     return [0,42].map(x=>{
       body.style.backgroundPositionX=x+'px';
       const position=getComputedStyle(body).backgroundPositionX;
       s.retina.capture();
       return {position,optic:s.optic,images:[raw0.toDataURL(),raw1.toDataURL()]};
     });
   });
   assert.notEqual(pair[0].position,pair[1].position);
   assert.deepEqual(pair[0].images,pair[1].images);
   assert.equal(pair[1].optic,0);
   assert(before.holes.every(n=>n>80));
   console.log('DOM 0 → 42 px, rétines identiques, optic =',pair[1].optic);
   await page.evaluate(()=>document.querySelector('#screen iframe').remove());
   assert.deepEqual(errors,[]);
 }finally{
   fs.writeFileSync(dir+'/retina.json',JSON.stringify({rows,errors},null,2));
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
