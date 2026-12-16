// Inputs are transient. They never alter the CSR or replace a training trial.
export class Signals {
  constructor(c){this.c=c}
  stop(){
    this.c.instrument=null;
    this.ids=null;
  }
  command(m){
    if(m.op==='stop'){this.stop();return}
    const {c}=this;
    if(m.op==='snap')this.start(m,c.groups.auditory,170,160);
  }
  start(m,ids,ms,hz){
    this.stop();
    this.epoch=m.epoch;
    this.kind=m.op;
    this.power=Math.min(1,Math.max(0,m.power));
    this.ids=ids;
    this.end=this.c.now+ms;
    this.hz=hz;
    this.phase=1000-hz;
    this.c.instrument=this;
  }
  step(c){
    if(c.now>=this.end)return;
    this.phase+=this.hz;
    if(this.phase<1000)return;
    this.phase-=1000;
    for(const i of this.ids)if(i<c.n)c.excite(i,this.power);
  }
  read(){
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
    if(c.now>=this.end)this.stop();
    return result;
  }
}
