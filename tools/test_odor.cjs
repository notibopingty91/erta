const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
 try{
  const p=await b.newPage();
  await p.route('**/room.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await p.goto(process.env.SITE||'http://127.0.0.1:8000/');
  const goals=await p.evaluate(async()=>{
    const {Group}=await import('three');
    const {instruments}=await import('./lab.js');
    const {scents,consoleUnit}=await import('./furniture.js');
    consoleUnit(new Group());
    const state={send(type,id){this.last=[type,id]}};
    instruments(state,document.querySelector('#scene'),scents);
    return [1,2].map(n=>{
      document.querySelector('#odor'+n).click();
      const {x,z}=state.odourGoal;
      return [Math.round(x*1000),Math.round(z*1000),...state.last];
    });
  });
  assert.deepEqual(goals,[[2601,-3566,'play',6],[3099,-3566,'play',7]]);
  console.log('DM1 / VA2 OK');
 }finally{await b.close()}
})();
