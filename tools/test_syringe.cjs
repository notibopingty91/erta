/* global app */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const site=process.env.SITE||'http://127.0.0.1:8000/';
const out=process.env.ARTIFACTS||'artifacts';
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']});
  const p=await browser.newPage({viewport:{width:1100,height:720}});
  const errors=[];
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const shot=name=>p.screenshot({path:out+'/syringe-'+name+'.png'});
  try{
    await p.goto(site);
    await p.evaluate(async()=>{window.app=await import('./room.js')});
    await p.waitForFunction(()=>app.state.n&&app.state.sample);
    const center=await p.evaluate(()=>{
      const {items,camera}=app;
      const origin=items[2].getWorldPosition(camera.position.clone());
      camera.position.copy(origin).add({x:-.25,y:1.04,z:.55});
      camera.lookAt(origin);camera.updateMatrixWorld();
      return origin.project(camera).toArray();
    });
    assert(Math.abs(center[0])+Math.abs(center[1])<.001);
    await p.waitForFunction(()=>app.renderer.info.render.calls>0);
    await shot('tray');
    await p.mouse.click(550,360);
    await p.waitForFunction(()=>app.state.held===2&&!app.items[2].visible);
    await p.waitForSelector('#cocaine[aria-pressed=true]');
    await p.evaluate(()=>{
      const {camera,fly}=app;
      camera.position.set(1.7,2.7,2.1);
      camera.lookAt(fly.head.getWorldPosition(camera.position.clone()));
      camera.updateMatrixWorld();
    });
    await shot('held');
    await p.mouse.click(550,360);
    await p.waitForFunction(()=>app.state.effect===2&&app.state.held===-1&&app.items.every(o=>o.visible));
    await p.waitForFunction(()=>app.state.intensity>.95&&app.state.sample.leg>4);
    console.log('Effet',await p.evaluate(()=>[app.state.engine,app.state.n,app.state.sample.leg,app.state.leg]));
    assert.match(await p.innerText('#effect'),/Cocaïne · simulée/);
    await shot('active');
    await p.keyboard.press('x');
    await p.waitForFunction(()=>app.state.effect===-1&&app.state.sample.leg===0);
    console.log('Arrêt confirmé');
    await p.locator('#link').fill('0');
    await p.keyboard.press('0');
    assert.equal(await p.evaluate(()=>app.state.held),-1);
    await p.keyboard.press('Escape');
    await p.keyboard.press('0');
    await p.waitForFunction(()=>app.state.held===2);
    console.log('Touche 0 confirmée');
    await p.evaluate(()=>app.state.kit.select('feather'));
    assert(await p.evaluate(()=>app.state.held===-1&&app.items[2].visible));
    await p.click('#cocaine');
    assert(await p.evaluate(()=>!app.state.kit.held&&app.state.held===2));
    await p.keyboard.press('e');
    await p.waitForFunction(()=>app.state.effect===2);
    await p.waitForSelector('#effect:not([hidden])');
    await p.click('#cancel');
    assert.deepEqual(errors,[]);
    console.log('Chariot, clic 3D, stimulation, raccourcis et inventaire OK');
  }catch(e){console.error(errors);await shot('failed');throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
