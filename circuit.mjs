import {VisualDrive} from "./visual-drive.mjs";
// Shiu et al., Nature 2024, doi:10.1038/s41586-024-07763-9, Methods
// and philshiu/Drosophila_brain_model/model.py. mV relative to -52, time in ms.
// Exact decay, dt 1 ms, tau_m 20, tau_g 5, threshold -45, reset -52,
// refractory and transmission delay rounded to 2 ms, 0.275 mV per anatomical synapse.
const vm=Math.exp(-1/20), gm=Math.exp(-1/5), driveGain=(vm-gm)/3, delay=2, unit=.275, external=250*unit;
// Below threshold, v cannot cross it while g also stays below it.
// Apply the closed-form decay lazily at the next input.
const decay=Float64Array.from({length:501},(_,i)=>vm**i);
const current=Float64Array.from({length:501},(_,i)=>gm**i);
const polarity={acetylcholine:1,gaba:-1,glutamate:-1};
// Aso et al. eLife 2014, doi:10.7554/eLife.04580, figs 2–5.
// Approximation from driver ensembles MB112C/077B vs MB011B/434B.
const positive=['MBON11','MBON12'], negative=['MBON01','MBON03','MBON04','MBON05','MBON06'];
const hash=x=>Math.imul(x^(x>>>16),0x9e3779b1)>>>0;
export function decode(meta,bytes){
  const full=!!meta.fields;
  const n=full?meta.fields.bodyId.length:meta.rows.length;
  const ptr=new Uint32Array(bytes,0,n+1),m=ptr[n];
  const to=full?new Uint32Array(bytes,ptr.byteLength,m):new Uint16Array(bytes,ptr.byteLength,m);
  const weights=new Uint16Array(bytes,ptr.byteLength+to.byteLength,m);
  if(!m||ptr[0]||ptr.byteLength+to.byteLength+weights.byteLength!==bytes.byteLength||to.some(i=>i>=n)||
     weights.some(w=>w<5)||ptr.some((p,i)=>i&&p<ptr[i-1]))throw Error('CSR invalide');
  const columns={},names={};
  if(full){
    for(const [key,data] of Object.entries(meta.fields)){
      if(key==='bodyId'||key==='xyz')columns[key]=Int32Array.from(data);
      else {names[key]=data[0];columns[key]=Uint32Array.from(data[1])}
    }
  }
  const get=full?(key,i)=>names[key]?names[key][columns[key][i]]:columns[key][i]:
    (key,i)=>meta.rows[i][meta.columns.indexOf(key)];
  return {ptr,to,weights,get,columns,n,compact:meta.compact};
}
export class Circuit {
  constructor(net,small=false,engine=null){
    this.engine=engine;
    const a=engine?.arrays;
    if(engine){
      net=engine.net;
      a.decay.set(decay);
      a.current.set(current);
    }
    this.net=net;
    this.vision=new VisualDrive(net);
    const {get,ptr,to}=net;
    const n=net.n;this.n=small?net.compact:n;
    this.vision.resize(this.n);
    this.sign=a?.sign??new Int8Array(n);
    const groups=this.groups={plus:[],minus:[],touch:[],motor:[]};
    for(let i=0;i<n;i++){
      const type=get('type',i),role=get('role',i);
      this.sign[i]=polarity[get('consensus_nt',i)]||0;
      (groups[role]??=[]).push(i);
      if(positive.includes(type))groups.plus.push(i);
      if(negative.includes(type))groups.minus.push(i);
    }
    for(const type of ['DNp01','DNa02','MDN','pIP10'])
      groups[type]=groups.descending.filter(i=>get('type',i)===type);
    for(const side of ['L','R'])groups[side]=[...groups.legMotor,...groups.DNa02].filter(i=>get('somaSide',i)===side);
    for(const key of ['ORN_DM1','ORN_VA2','DM1_lPN','VA2_adPN'])groups[key]=[];
    for(let i=0;i<n;i++){
      const type=get('type',i);
      if(['ORN_DM1','ORN_VA2','DM1_lPN','VA2_adPN'].includes(type))groups[type].push(i);
    }
    this.silent=a?.silent??new Uint8Array(n);this.forced=[];
    groups.touch=[...groups.antenna,...groups.leg,...groups.wing];
    groups.motor=[...groups.wingMotor,...groups.legMotor,...groups.proboscis];
    // No direct sensory -> KC edges here. Disjoint deterministic 6.25% patterns.
    const kc=[...groups.KC].sort((a,b)=>hash(get('bodyId',a))-hash(get('bodyId',b)));
    const k=Math.round(kc.length/16);
    this.patterns=Array.from({length:6},(_,i)=>kc.slice(k*i,k*(i+1)));
    this.gain=a?.gain??new Float32Array(to.length);
    // Compartment proxy: direct DAN -> MBON targets, PAM-dominant by synapse count.
    const balance=new Int32Array(n);
    this.targets=new Map();this.aversive=new Map();
    for(const i of [...groups.PAM,...groups.PPL1]){
      if(get('consensus_nt',i)!=='dopamine')continue;
      const pam=get('role',i)==='PAM', targets=[];
      for(let j=ptr[i];j<ptr[i+1];j++){
        const b=to[j];
        if(b>=n||get('role',b)!=='MBON')continue;
        balance[b]+=(pam?1:-1)*net.weights[j];
        targets.push(b);
      }
      (pam?this.targets:this.aversive).set(i,targets);
    }
    const source=[],edge=[];
    for(const i of groups.KC)for(let j=ptr[i];j<ptr[i+1];j++)
      if(balance[to[j]]!==0){source.push(i);edge.push(j)}
    this.balance=balance;
    this.source=Uint32Array.from(source);this.edge=Uint32Array.from(edge);
    this.spikes=a?.spikes??new Uint32Array(n);
    this.v=a?.v??new Float32Array(n);
    this.g=a?.g??new Float32Array(n);
    this.until=a?.until??new Int32Array(n);
    this.ring=a?.ring??new Uint32Array(n*delay);
    this.count=a?.count??new Uint32Array(delay);
    this.active=a?.active??new Uint32Array(n);
    this.stamp=a?.stamp??new Int32Array(n);
    this.live=a?.live??new Uint8Array(n);
    this.used=0;
    this.valence=a?.valence??new Uint8Array(n);
    for(const i of groups.plus)this.valence[i]=1;
    for(const i of groups.minus)this.valence[i]=2;
    this.last=a?.last??new Int32Array(n);
    this.mod=new Uint8Array(n);
    this.now=0;
    this.activeUntil=0;
    this.input={audio:0,visual:false,drug:0};
    this.clear();
  }
  resize(k){
    if(!Number.isFinite(k))return;
    const n=Math.max(this.net.compact,Math.min(this.net.n,Math.round(k)));
    if(n<this.n){
      for(const field of [this.g,this.v,this.until,this.live,this.spikes])field.fill(0,n,this.n);
      let kept=0;
      for(let j=0;j<this.used;j++)if(this.active[j]<n)this.active[kept++]=this.active[j];
      this.used=kept;
      for(let slot=0;slot<delay;slot++){
        const base=slot*this.v.length;
        let size=0;
        for(let q=0;q<this.count[slot];q++)if(this.ring[base+q]<n)this.ring[base+size++]=this.ring[base+q];
        this.count[slot]=size;
      }
    }
    if(n!==this.n)this.vision.resize(n);
    this.n=n;
  }
  perturb(type,action){
    this.silent.fill(0);this.forced=[];
    if(!type)return 0;
    let count=0;
    for(let i=0;i<this.n;i++)if(this.net.get('type',i)===type||this.net.get('role',i)===type){
      if(action==='force')this.forced.push(i);else this.silent[i]=1;
      count++;
    }
    return count;
  }
  clear(){
    this.gain.fill(1);
    this.last.fill(-1e8);
    this.trial=null;
    this.sugarEnd=0;this.punishing=false;
    this.mod.fill(0);
    this.result=null;
  }
  stimulate(id){
    if(!this.patterns[id]&&id!==6&&id!==7)throw Error('Stimulus inconnu');
    this.trial={id,start:this.now,plus:0,minus:0,rewarded:false};
    this.result=null;
  }
  reward(punish=false){
    this.punishing=punish;
    this.sugarEnd=this.now+350;
    this.mod.fill(0);
  }
  plasticity(){
    const {edge,source,net:{to}}=this;
    const trial=this.trial, age=trial?this.now-trial.start:Infinity;
    if(this.now<this.sugarEnd && trial && this.sugarEnd-350>trial.start && !trial.rewarded && age>0 && age<3000){
      for(const [i,targets] of (this.punishing?this.aversive:this.targets))if(this.last[i]>=this.sugarEnd-350)
        for(const target of targets)this.mod[target]=1;
      if(this.mod.some(Boolean)){
        for(let k=0;k<edge.length;k++){
          const i=source[k],j=edge[k],b=to[j];
          if(this.last[i]<trial.start||this.now-this.last[i]>2500)continue;
          if((this.balance[b]<0)===this.punishing){
            if(this.mod[b])this.gain[j]*=.56;
          }else this.gain[j]+=(1-this.gain[j])*.55;
        }
        trial.rewarded=true;
      }
    }
    if(age>=3000&&trial){
      if(!trial.rewarded)for(let k=0;k<edge.length;k++){
        const j=edge[k];
        if(this.last[source[k]]>=trial.start)this.gain[j]+=(1-this.gain[j])*.36;
      }
      this.trial=null;
    }
    if(this.now%1000===0)for(const j of edge)
      this.gain[j]+=(1-this.gain[j])*(1-Math.exp(-1/1800));
  }
  wake(i){
    const t=Math.min(500,this.now-this.stamp[i]);
    if(t>0){
      this.v[i]=this.v[i]*decay[t]+this.g[i]*(decay[t]-current[t])/3;
      this.g[i]*=current[t];
    }
    this.live[i]=1;
    this.active[this.used++]=i;
  }
  excite(i,power=1){
    if(!this.live[i])this.wake(i);
    this.g[i]+=external*power;
  }
  drive(){
    const {groups:r,input,now,trial}=this;
    // Deterministic staggered external currents, not new connectome edges.
    const feed=(group,hz,t=now)=>{
      if(!hz)return;
      const period=Math.max(2,Math.round(1000/hz));
      for(const i of group)if(i<this.n&&(t+hash(i))%period===0)this.excite(i);
    };
    if(input.audio>0)feed(r.auditory,Math.ceil(150*input.audio));
    if(input.visual){
      if(input.retinal)this.vision.step(this);
      else feed(r.visual,input.visual===true?45:input.visual);
    }
    if(input.free&&now%8500<3200)feed(r.legMotor,8);
    // Fictional stimulant. Drive the existing motor groups in short bouts.
    // Sound changes their recruitment, never the measured sensory input.
    if(input.stimulant>0){
      const active=now%1350<490||now%1350>=860&&now%1350<1040;
      const strength=input.stimulant;
      feed(r.legMotor,Math.round(strength*((active?10:1)+6*input.audio)));
      if(active)feed(r.wingMotor,Math.round(strength*(3+9*input.audio)));
    }
    if(input.dust)feed(r.antenna,20);
    if(now<this.sugarEnd){
      if(this.punishing)feed(r.PPL1,85);
      else {feed(r.sugar,110);feed(r.PAM,65)}
    }
    if(this.forced.length)feed(this.forced,100);
    if(now<this.songEnd)feed(r.pIP10,120);
    if(!trial)return;
    const t=now-trial.start,id=trial.id;
    if(t>=800)return;
    if(id>=6){feed(id===6?r.ORN_DM1:r.ORN_VA2,140,t);return}
    if(id<3){
      const on=id===1||(id===0?t%250<120:t%90<35);
      if(on)feed(r.auditory,id===1?80:150,t);
    }else if(t<350)feed([r.antenna,r.wing,r.leg][id-3],140,t);
    if(t%50===0)for(const i of this.patterns[id])this.excite(i);
  }
  advance(ms){
    this.vision.tune(this.input.retinal,this.input.visual);
    const {ptr,to,weights}=this.net;
    const {n,v,g,until,sign,gain,ring,spikes,last,groups:r}=this;
    const drug=this.input.drug, threshold=7+drug*3, inhibition=1+drug*.55;
    const events=[];
    const engine=this.engine;
    if(engine)engine.arrays.stats.fill(0);
    spikes.fill(0,0,n);
    for(let end=this.now+ms;this.now<end;this.now++){
      if(this.trial&&this.now-this.trial.start<800||this.now<this.sugarEnd||this.input.audio||this.input.visual||this.input.free||this.input.stimulant||this.forced.length||this.now<this.songEnd)
        this.activeUntil=this.now+500;
      if(this.instrument)this.instrument.step(this);
      if(this.now>this.activeUntil){
        if(this.now%10===0)this.plasticity();
        continue;
      }
      this.drive();
      if(engine){
        engine.tick(this,threshold,inhibition);
      }else{
      const step=this.now,slot=step%delay, base=slot*v.length;
      const {active,live,count,valence}=this;
      for(let q=0;q<count[slot];q++){
        const i=ring[base+q];
        if(i>=n||!sign[i])continue;
        // Additional recurrent inputs otherwise saturate the KC population after reward.
        const scale=sign[i]*unit*(i>=9140 ? .25 : 1)*(sign[i]<0?inhibition:1);
        for(let j=ptr[i];j<ptr[i+1];j++){
          const b=to[j];
          if(b>=n)break;
          if(!live[b])this.wake(b);
          g[b]+=scale*weights[j]*gain[j];
        }
      }
      count[slot]=0;
      const attenuation=this.attenuation;
      let kept=0;
      for(let q=0;q<this.used;q++){
        const i=active[q];
        if(this.silent[i]){v[i]=g[i]=live[i]=0;continue}
        if(step<until[i]){active[kept++]=i;continue}
        if(attenuation&&attenuation[i]){
          if(attenuation[i]===1){v[i]=g[i]=live[i]=0;continue}
          v[i]=v[i]*vm+g[i]*driveGain*(1-attenuation[i]);
        }else v[i]=v[i]*vm+g[i]*driveGain;
        g[i]*=gm;
        if(v[i]>threshold){
          v[i]=g[i]=0;until[i]=step+2;live[i]=0;
          this.activeUntil=step+500;
          ring[base+count[slot]++]=i;
          spikes[i]++;last[i]=step;
          if(events.length<300)events.push([step,i]);
          const trial=this.trial;
          if(trial&&step-trial.start<800){
            if(valence[i]===1)trial.plus++;
            if(valence[i]===2)trial.minus++;
          }
        }else if(g[i]<=Math.min(4,threshold)){
          live[i]=0;this.stamp[i]=step+1;
        }else active[kept++]=i;
      }
      this.used=kept;
      }
      const trial=this.trial;
      if(trial&&this.now-trial.start===799){
        const plus=trial.plus/r.plus.length/.8, minus=trial.minus/r.minus.length/.8;
        this.result={id:trial.id,plus,minus,index:plus-minus};
      }
      if(this.now%10===0)this.plasticity();
    }
    const total=group=>group.reduce((sum,i)=>sum+spikes[i],0);
    const rate=group=>total(group)*1000/ms/group.length;
    const hz=[r.auditory,r.visual,r.touch,r.motor].map(rate);
    if("retinal" in this.input)hz[1]=this.vision.read(spikes,ms);
    let fired=0;
    if(engine){
      const a=engine.arrays;
      fired=a.stats[0];
      for(let j=0;j<Math.min(300,fired)*2;j+=2)events.push([a.events[j],a.events[j+1]]);
    }else{
      for(let i=0;i<n;i++)fired+=spikes[i];
    }
    hz.push(fired*1000/ms/n);
    return {hz,visualPath:this.vision.path,events,song:this.now<this.songEnd&&total(r.pIP10)>0,olf:[total(r.ORN_DM1)+total(r.ORN_VA2),total(r.DM1_lPN)+total(r.VA2_adPN),total(r.KC)],dn:total(r.descending),giant:total(r.DNp01),touch:rate(r.touch),
      turn:r.L.length&&r.R.length?(rate(r.L)-rate(r.R))*.1:0,back:total(r.MDN)>0,wing:rate(r.wingMotor),leg:rate(r.legMotor),
      mouth:rate(r.proboscis),result:this.result};
  }
}
