const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await b.newPage();
  await p.goto(process.env.SITE||'http://127.0.0.1:8000/');
  await p.waitForSelector('#kit output',{state:'attached',timeout:90000});
  const result=await p.evaluate(()=>{
   const slider=document.querySelector('#kit output'),old=slider.textContent;
   document.querySelector('#max').click();
   return [slider.textContent===old,document.querySelector('.volume output').textContent];
  });
  assert.deepEqual(result,[true,'100 %']);
  console.log('Volume OK');
 }finally{await b.close()}
})();
