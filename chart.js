const lines=['Audition','Vision','Toucher','Motricité','Éveil'];
const colors=['#8afcd1','#d6acf9','#ffb17a','#77cfff','#c8f589'];

export function chart(canvas,map){
  const ctx=canvas.getContext('2d');
  const history=lines.map(()=>new Float32Array(126));
  const minimum=[140,70,20,7,10];
  let next=0,size=-1;
  let previousPose,parts,lastTime;
  function motionIndex(fly,t){
    if(!fly)return 0;
    if(!parts){
      parts=[fly.body,fly.head,...fly.wings,...fly.feelers,...fly.legs.map(p=>p.leg)];
      previousPose=parts.map(p=>({q:p.quaternion.clone(),v:p.position.clone()}));
    }
    let distance=0;
    for(let i=0;i<parts.length;i++){
      const part=parts[i],old=previousPose[i];
      distance+=part.quaternion.angleTo(old.q)+old.v.distanceTo(part.position);
      old.q.copy(part.quaternion);
      old.v.copy(part.position);
    }
    const dt=t-lastTime;
    lastTime=t;
    return dt>0?Math.round(100*(1-Math.exp(-distance/(parts.length*dt)))):0;
  }
  function refresh(t,state,fly) {
    if(t<next)return;
    next=t+.065;
    const {n,channels,sample,events}=state;
    if(n!==size){history.forEach(row=>row.fill(0));size=n}
    const values=n?(sample?.hz||[0,0,0,0,0]):channels;
    const movement=motionIndex(fly,t);
    ctx.fillStyle='#06150f';ctx.fillRect(0,0,760,480);
    function label(str,x,y,color='#ddffe3',font=21,max=710){
      ctx.font='bold '+font+'px monospace';ctx.fillStyle=color;
      ctx.fillText(str,x,y,max);
    }
    label(n?'MaleCNS v1.0 · modèle LIF simplifié':'Repli · modèle fictif',18,33,'#b8f384',23,458);
    if(n)label(n.toLocaleString('fr-FR')+' / 164 606',519,33);
    ctx.fillStyle='#1b3c2a';
    for(let i=0;i<36;i++)ctx.fillRect(172+i*13,54,1,234);
    history.forEach((row,i)=>{
      row.copyWithin(0,1);
      const value=values[i];
      row[row.length-1]=value;
      let scale=n?minimum[i]:1;
      for(const v of row)scale=Math.max(scale,v);
      const y=76+i*47;
      label(lines[i],18,y+6,colors[i],22,147);
      label(n?value.toFixed(1)+' Hz':Math.round(value*100)+' %',645,y+6,colors[i],20,106);
      ctx.strokeStyle=colors[i];
      ctx.beginPath();ctx.lineWidth=3;
      row.forEach((v,j)=>ctx.lineTo(172+j*3.67,y+14-v/scale*33));
      ctx.stroke();
    });
    if(n){
      label('Raster · 3 s',18,324,'#8afcd1');
      label('Type / body ID / Hz',360,324,'#8afcd1');
      ctx.fillStyle='#0f2d20';ctx.fillRect(18,338,320,120);
      ctx.fillStyle='#b8f384';
      for(const [at,i] of events)ctx.fillRect(336-(sample.now-at)*.105,338+i/n*117,2,3);
      if(!sample?.top.length)label('Aucune décharge',360,389);
      sample?.top.forEach(([type,id,hz],i)=>label(type+' / '+id+' / '+hz,360,360+42*i,'#ddffe3',21,379));
    }
    label((fly?'Mouvement visible ≈ '+movement+' %':'Activité simulée · 2D')+' · courbes à échelle variable',18,476,'#d7e8d6',15);
    if(map)map.needsUpdate=true;
    canvas.setAttribute('aria-label',lines.map((l,i)=>l+' '+(n?values[i].toFixed(1)+' Hz':Math.round(values[i]*100)+' %')).join(', ') + (fly?', mouvement visible estimé '+movement+' %':''));
  }
  return refresh;
}
