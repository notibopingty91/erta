const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
 try{
  const p=await b.newPage();
  await p.route('**/room.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await p.goto(process.env.SITE||'http://127.0.0.1:8000/');
  await p.evaluate(()=>document.querySelector('#readout').hidden=false);
  const errors=[];
  for(const [width,height] of [[1280,720],[1920,1080],[390,700],[320,500],[640,360]]){
   await p.setViewportSize({width,height});
   errors.push(...await p.evaluate(()=>{
    const r=document.querySelector('#readout'),style=getComputedStyle(r);
    const bad=Array.from(document.querySelectorAll('header button')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id);
    if(r.scrollHeight>r.clientHeight+1&&(style.overflowY==='hidden'||style.pointerEvents==='none'))bad.push('readout');
    const h=document.querySelector('#health');
    h.hidden=false;h.textContent='Santé\nWorker\nAudio';
    if(h.getClientRects().length)bad.push('health overlaps readout');
    r.hidden=true;
    const rect=h.getBoundingClientRect(),network=document.querySelector('#network').getBoundingClientRect();
    if(!rect.width||rect.left<network.right&&rect.top<network.bottom)bad.push('health');
    r.hidden=false;
    return bad.map(id=>[innerWidth,id]);
   }));
  }
  assert.deepEqual(errors,[]);
  console.log('HUD OK');
 }finally{await b.close()}
})();
