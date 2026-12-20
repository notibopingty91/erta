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
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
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
       out.push({contrast:s.sight?.color,flash:s.sight?.flicker,optic:s.optic,loom:s.loom,flow:d.flow,readMs:d.readMs,visual:s.health.visual,
         hz:s.sample.hz[1],dn:s.sample.dn,motor:s.sample.hz[3],head:app.fly.head.rotation.z,antenna:app.fly.feelers[0].rotation.z});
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
     // Keep the comparison at constant network size even on software GPUs.
     if(s.mode==='Auto')document.getElementById('size').click();
     const limit=document.getElementById('limit');
     limit.value=164606;
     limit.dispatchEvent(new Event('input'));
     document.getElementById('eye').click();
     document.getElementById('lower').click();
     const frame=document.createElement('iframe');
     frame.srcdoc='<style>body{background:repeating-linear-gradient(90deg,red 0 42px,lime 42px 84px,blue 84px 126px);animation:move 730ms linear infinite}@keyframes move{to{background-position:126px}}</style>';
     document.querySelector('#screen').append(frame);
   });
   await page.waitForFunction(()=>s.n===164606&&s.watch>.98&&!document.querySelector('#facets').hidden);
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
   const widths=await page.evaluate(async()=>{
     const frame=document.querySelector('#screen iframe'),z=app.camera.position.z;
     const w=frame.getBoundingClientRect().width,at=s.retina.frame;
     app.camera.position.z-=1.4;
     while(s.retina.frame===at)await new Promise(requestAnimationFrame);
     const width=frame.getBoundingClientRect().width;
     app.camera.position.z=z;frame.remove();
     return [w,width];
   });
   assert(widths[1]>widths[0]*1.1);
   console.log('Largeur apparente du lecteur',widths);
   await page.selectOption('#source','gray');
   await page.waitForFunction(()=>s.screenActive&&s.retina.holes.every(n=>n<10)&&s.health.visual===0);
   const gray=await record('gray',5);
   await page.selectOption('#source','bars');
   await page.waitForFunction(()=>s.screenActive&&s.retina.holes.every(n=>n<10));
   await page.waitForFunction(()=>s.optic>30&&s.sample.hz[1]>5);
   const bars=await record('bars',10);
   assert.equal(bars.n,164606);
   await save('bars');
   assert(bars.center.every(([x,y])=>x>6&&x<54&&y>6&&y<54));
   const rgb=await page.evaluate(()=>[raw0,raw1,facets].map(c=>{
     const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     const counts=[0,0,0];
     for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)
       if(a[i+k]>150&&a[i+(k+1)%3]<65&&a[i+(k+2)%3]<65)counts[k]++;
     return counts;
   }));
   console.log('RGB',rgb);
   assert(rgb.every(a=>a.every(n=>n>15)));
   const mean=(sample,key)=>sample.out.reduce((x,r)=>x+r[key],0)/sample.out.length;
   assert(mean(bars,'optic')>mean(gray,'optic')+20);
   assert(mean(bars,'hz')>mean(gray,'hz')+5);
   assert(mean(bars,'contrast')>.08);
   assert(mean(bars,'antenna')>mean(gray,'antenna')+.035);
   await page.evaluate(()=>document.querySelector('#freeze').click());
   await page.waitForFunction(()=>s.optic===0&&s.health.visual===0&&s.sample.hz[1]<2);
   const stopped=await record('frozen',4);
   assert(mean(stopped,'optic')<2&&mean(stopped,'hz')<2);
   await page.evaluate(()=>document.querySelector('#freeze').click());
   await page.waitForFunction(()=>s.optic>25&&s.sample.hz[1]>4);
   await page.evaluate(()=>document.querySelector('#lower').click());
   await page.waitForFunction(()=>!s.lowered&&s.watch<.03&&s.sample.hz[1]<2);
   const up=await record('up',3);
   assert(mean(up,'optic')<2&&mean(up,'hz')<2);
   await page.evaluate(()=>document.querySelector('#facetsToggle').click());
   await page.waitForFunction(()=>document.querySelector('#facets').hidden);
   const frame=await page.evaluate(()=>s.retina.frame);
   await page.waitForFunction(f=>s.retina.frame>f,frame);
   // Generate the local file inside Chromium, then use the real file input.
   const clip=await page.evaluate(async()=>{
     const c=document.createElement('canvas');c.width=320;c.height=180;
     const ctx=c.getContext('2d'),stream=c.captureStream(12),chunks=[];
     const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
     recorder.ondataavailable=e=>chunks.push(e.data);
     const done=new Promise(resolve=>recorder.onstop=resolve);
     recorder.start();
     for(let i=0;i<8;i++){
       ctx.fillStyle=i%2?'#00ff00':'#ff00ff';ctx.fillRect(0,0,320,180);
       await new Promise(resolve=>setTimeout(resolve,120));
     }
     recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());
     return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
   });
   await page.setInputFiles('#localVideo',{name:'retina.webm',mimeType:'video/webm',buffer:Buffer.from(clip)});
   await page.waitForFunction(()=>s.source==='local'&&s.screenActive&&[raw0,raw1].every(c=>{
     const a=c.getContext('2d').getImageData(0,0,60,60).data;
     let n=0;
     for(let i=0;i<a.length;i+=4)
       if(a[i+1]>180&&a[i]<30&&a[i+2]<30||a[i+1]<30&&a[i]>180&&a[i+2]>180)n++;
     return n>90;
   }));
   console.log('Fichier WebM détecté dans les deux yeux');
   await page.evaluate(async()=>{
     window.player=(await import('./player.js')).video;
     document.querySelector('#pause').click();
   });
   await page.waitForFunction(()=>player.local.paused);
   await page.evaluate(()=>document.querySelector('#stop').click());
   await page.waitForFunction(()=>!player.local&&s.source==='youtube'&&!s.screenActive);
   assert.deepEqual(errors,[]);
 }catch(e){
   console.error(errors,await page.evaluate(()=>[window.s?.source,window.s?.health.errors,document.querySelector('#health')?.innerText]));
   throw e;
 }finally{
   fs.writeFileSync(dir+'/retina.json',JSON.stringify({rows,errors},null,2));
   await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
