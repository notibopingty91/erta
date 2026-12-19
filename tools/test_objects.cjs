// npm install --no-save playwright && npx playwright install chromium
// SITE=http://127.0.0.1:8000/ node tools/test_objects.cjs
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
   args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1000,height:710}});
  p.setDefaultTimeout(105000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const site=process.env.SITE||'http://127.0.0.1:8000/';
  console.log(site,(await p.goto(site)).status());
  await p.waitForFunction(()=>{
    const state=document.querySelector('#state');
    return state.hidden||state.textContent.includes('impossible');
  });
  assert(await p.locator('#state').isHidden(),JSON.stringify(errors));
  await p.evaluate(async()=>{
    window.r=await import('./room.js');
    window.k=r.state.kit;
    window.$=s=>document.querySelector(s);
    window.click=s=>$(s).click();
    window.wait=async test=>{
      const end=performance.now()+20000;
      while(!test()){
        if(performance.now()>end)throw Error('Délai dépassé '+test.toString());
        await new Promise(resolve=>setTimeout(resolve,35));
      }
    };
    window.samples=[];
    r.state.worker.addEventListener('message',e=>{if(e.data.tool)samples.push(e.data.tool)});
    await wait(()=>r.state.n>0);
    if(!k||document.querySelectorAll('[data-tool]').length!==4)throw Error('Inventaire absent');
    click('#inventory');
    if($('#kit').hidden||$('#kit').clientWidth<100)throw Error('Inventaire masqué');
    window.select=id=>{
      samples.length=0;click('[data-tool="'+id+'"]');
      if(k.held?.id!==id||!k.held.model.parent)throw Error('Prise '+id);
    };
    window.stow=()=>{
      const model=k.held.model;
      click('#stow');
      if(k.held||model.parent)throw Error('Rangement');
    };
    window.rendered=async()=>{
      const before=r.renderer.info.render.frame;
      await wait(()=>r.renderer.info.render.frame>before);
    };
    click('#calm');select('snap');if(r.state.held!==-1)throw Error('Conflit de main');
  });
  await p.mouse.click(500,355);
  console.log('Audio',await p.evaluate(async()=>{
    await wait(()=>samples.some(t=>t.kind==='snap'&&t.count));
    await rendered();
    const ids=samples.find(t=>t.count).hot;
    stow();
    return [ids,r.state.fps];
  }));
  console.log('Télécommande',await p.evaluate(async()=>{
    select('probe');
    await wait(()=>$('#found').textContent.includes('DNp01'));
    click('#clicks');click('#activate');
    await wait(()=>samples.some(t=>t.mode==='pulse'&&t.total));
    $('#direction').value='inhibit';click('#activate');
    await wait(()=>samples.some(t=>t.mode==='inhibit'&&t.total===0));
    click('#restoreProbe');
    $('#queryCell').value='DNp01';click('#findCell');
    await wait(()=>$('#found').textContent.includes('DNp01'));
    const id=$('#found').textContent.match(/DNp01 (\d+)/)[1];
    $('#queryCell').value=id;click('#findCell');
    await wait(()=>$('#found').textContent.startsWith('1 neurone'));
    $('#targetGroup').value='@';$('#targetGroup').onchange();
    const c=$('#electrode canvas'),g=c.getContext('2d');
    await wait(()=>g.getImageData(0,0,520,240).data.some(Boolean));
    const i=Math.floor(g.getImageData(0,0,520,240).data.findIndex(x=>x>0)/4);
    c.onclick({offsetX:(i%520)*c.clientWidth/520,offsetY:Math.floor(i/520)*c.clientHeight/240});
    await wait(()=>$('#found').textContent.includes('neurone(s)'));
    await rendered();stow();
    return [id,$('#found').textContent,$('#stimLog').childElementCount];
  }));
  console.log('Goutte',await p.evaluate(async()=>{
    click('#learning');
    if(r.state.mode==='Auto')click('#size');
    $('#limit').value=r.state.max;$('#limit').oninput({target:$('#limit')});
    await wait(()=>r.state.n===r.state.max);
    click('#inventory');select('bitter');
    const v=r.fly.legs.at(-1),q=v.foot.clone().applyMatrix4(v.distal.matrixWorld);
    q.y=1.08;q.project(r.camera);k.use(q.x,q.y);
    await wait(()=>samples.some(t=>t.kind==='bitter'&&t.total));
    if(samples[0].proxy||samples[0].n!==38)throw Error('LB1');
    const result=[r.state.n,samples[0].n,samples[0].total,r.state.withdraw];
    click('#removeDrop');if(!$('#removeDrop').disabled)throw Error('Suppression');
    stow();return result;
  }));
  const touch=await p.evaluate(async()=>{
    select('feather');
    const f=r.fly,result=[];
    // The cinema starts behind the headrest. Inspect the exposed side of the fly.
    const saved=r.camera.clone();
    const world=(x,y,z)=>f.body.localToWorld(f.body.position.clone().set(x,y,z));
    r.camera.position.copy(world(0,1.6,3));
    r.camera.lookAt(world(0,.5,0));r.camera.updateMatrixWorld();
    const point=async(zone,obj,a)=>{
      const q=obj.localToWorld(obj.position.clone().set(...a)).project(r.camera);
      const n=samples.length;k.use(q.x,q.y);
      await wait(()=>samples.slice(n).some(t=>t.zone===zone&&t.total));
      result.push([zone,samples.slice(n).find(t=>t.zone===zone).n,r.state.brush]);
    };
    await point('antenna',f.feelers[1],[.19,.137,.055]);
    await point('wing',f.wings[1],[-1.02,0,.09]);
    const leg=f.legs[4];await point('leg',leg.distal,leg.foot.toArray());
    await point('head',f.head,[.11,0,.16]);
    await point('thorax',f.body,[.06,.53,.27]);
    await rendered();stow();r.camera.copy(saved);r.camera.updateMatrixWorld();return result;
  });
  console.log('Plume',touch);
  assert(touch.every(([,n,b])=>n>0&&b>0));
  const z=await p.evaluate(async()=>{
    click('#inventory');
    const s=r.state,z=r.camera.position.z;
    for(const [id,index] of [['calm',0],['sens',1]]){
      click('#'+id);click('#touch');
      if(s.effect!==index)throw Error(id);
      click('#cancel');
    }
    const route=s.speakers;
    click('#route');if(s.speakers===route)throw Error('Enceintes');
    click('#route');click('#lower');if(!s.lowered)throw Error('Écran');
    await rendered();click('#lower');
    click('#release');if(!s.free)throw Error('Libérer');click('#release');
    click('#openLab');click('#normal');click('#leaveLab');
    $('#scene').focus();
    return z;
  });
  await p.keyboard.down('w');
  await p.waitForFunction(z=>r.camera.position.z!==z,z);
  await p.keyboard.up('w');
  const result=await p.evaluate(()=>[r.state.fps,r.state.n,r.camera.position.z,r.state.free,r.state.lowered,r.state.speakers]);
  console.log('Salle',result,'erreurs',errors);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
