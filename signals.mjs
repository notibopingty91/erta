import {locate,suggestions} from './electrode.mjs';
// Inputs are transient. They never alter the CSR or replace a training trial.
export class Signals {
  constructor(c,reply=()=>{}){this.c=c;this.reply=reply}
  idle(){
    this.c.instrument=null;
    this.c.attenuation=null;
    this.end=0;
  }
  stop(){
    if(this.punishment===this.c.sugarEnd&&this.c.punishing)this.c.sugarEnd=0;
    this.punishment=null;
    this.idle();
    this.ids=null;
  }
  command(m){
    if(m.op==='stop'){this.stop();return}
    const {c}=this;
    const reply=data=>this.reply({type:'instrument',epoch:m.epoch,...data});
    if(m.op==='search')return reply({options:suggestions(c,m.text)});
    if(m.op==='map')return reply({map:true,xyz:c.net.columns.xyz?.slice(0,c.n*3)});
    if(m.op==='electrode'){
      this.stop();
      this.ids=locate(c,m);
      this.epoch=m.epoch;this.kind='electrode';this.query=m;this.size=c.n;
      this.baseline=null;this.history=[];this.mode='lecture';
      return reply({found:this.ids.length,first:this.ids.slice(0,3).map(i=>[c.net.get('type',i),c.net.get('bodyId',i)])});
    }
    if(this.kind==='electrode'&&this.ids){
      if(m.op==='restore'){this.idle();this.mode='lecture';return}
      if(m.op==='pulse'||m.op==='inhibit'){
        if(!this.ids.length)return;
        this.idle();this.mode=m.op;
        this.baseline=this.history.reduce((a,b)=>a+b,0)/(this.history.length||1);
        this.power=m.power;this.hz=m.hz;this.phase=1000-m.hz;
        this.end=c.now+m.ms;
        if(m.op==='inhibit'){
          const mask=c.attenuation=c.engine?.arrays.mask.fill(0)??new Float32Array(c.net.n);
          for(const i of this.ids)mask[i]=m.power;
        }
        c.instrument=this;
        return;
      }
    }
    if(m.op==='feather'){
      const zone=this.zone=m.zone;
      let ids=c.groups[zone];
      this.source={antenna:'antenne',leg:'patte',wing:'aile'}[zone];
      if(zone==='head'||zone==='thorax'){
        if(!this.head){
          this.head=[];this.thorax=[];
          const {get}=c.net;
          for(let i=0;i<c.net.n;i++){
            if(get('type',i)==='BM_InOm')this.head.push(i);
            if(get('subclass',i)==='notum'&&get('class',i)==='mechanosensory_tactile')this.thorax.push(i);
          }
        }
        ids=this[zone];
        this.source=zone==='head'?'BM_InOm (approx.)':'notum tactile';
        if(!ids.some(i=>i<c.n)){
          this.source='groupe absent, approximation antennaire';
          ids=c.groups.antenna;
        }
      }
      this.start(m,ids,m.ms,m.hz);
    }
    if(m.op==='bitter'){
      // Tastekin et al. 2025, Fig. 2G. LB1e is deliberately excluded.
      if(!this.bitter){
        this.bitter=[];
        for(let i=0;i<c.net.n;i++)if(/^LB1[a-d]$/.test(c.net.get('type',i)))this.bitter.push(i);
      }
      this.proxy=!this.bitter.some(i=>i<c.n);
      this.start(m,this.proxy?c.groups.PPL1:this.bitter,m.ms,40+Math.round(100*m.power));
    }
    if(m.op==='snap')this.start(m,c.groups.auditory,170,160);
  }
  start(m,ids,ms,hz){
    this.stop();
    this.epoch=m.epoch;
    this.kind=m.op;this.mode='sensory';
    this.power=Math.min(1,Math.max(0,m.power));
    this.ids=ids;
    this.end=this.c.now+ms;
    this.hz=hz;
    this.phase=1000-hz;
    this.c.instrument=this;
  }
  step(c){
    if(c.now>=this.end){this.idle();return}
    if(this.mode==='inhibit')return;
    this.phase+=this.hz;
    if(this.phase<1000)return;
    this.phase-=1000;
    c.activeUntil=c.now+500;
    for(const i of this.ids)if(i<c.n)c.excite(i,this.power);
  }
  read(training=false){
    if(!this.ids)return;
    const {c}=this;
    let count=0,total=0,n=0;
    const hot=[];
    for(const i of this.ids){
      if(i>=c.n)continue;
      n++;
      if(!c.spikes[i])continue;
      count++;total+=c.spikes[i];
      if(hot.length<3)hot.push([c.net.get('bodyId',i),c.spikes[i]]);
    }
    const result={epoch:this.epoch,kind:this.kind,n,count,total,hot,hz:total*20/(n||1)};
    if(this.kind==='feather'){
      result.zone=this.zone;result.source=this.source;
    }
    if(this.kind==='bitter'){
      result.proxy=this.proxy;
      // Game bridge only after a measured response. Never replace a scheduled reward.
      if(total&&!training&&!this.punishment&&c.now>=c.sugarEnd&&c.now<this.end&&c.aversive.size){
        c.reward(true);this.punishment=c.sugarEnd;
      }
    }
    if(this.kind==='electrode'){
      this.history.push(result.hz);
      if(this.history.length>20)this.history.shift();
      result.before=this.baseline;
      result.mode=this.mode;
      result.left=Math.max(0,this.end-c.now);
      if(c.now>=this.end){this.idle();this.mode='lecture'}
      if(this.size!==c.n){
        const {mode,power,hz,end,baseline,query}=this;
        this.command(query);
        if(end>c.now)this.command({op:mode,power,hz,ms:end-c.now});
        this.baseline=baseline;
      }
    }else if(c.now>=this.end)this.stop();
    return result;
  }
}
