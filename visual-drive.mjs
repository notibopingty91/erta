// Currents are game heuristics. Group members and propagation use actual
// MaleCNS types and edges. The prefixes can contain just part of a family.
const labels=['LPLC2','LC4','LC11','T4a','T4b','T4c','T4d','T5a','T5b','T5c','T5d'];
const clamp=x=>Math.min(1,Math.max(0,x));
export class VisualDrive {
  constructor(net){
    const groups=this.groups=Object.fromEntries(labels.map(name=>[name,[]]));
    for(let i=0;i<net.n;i++){
      const type=net.get('type',i);
      if(Object.hasOwn(groups,type))groups[type].push(i);
    }
    this.channels=labels.map(type=>({type,ids:Uint32Array.from(groups[type]),size:0,hz:0}));
    this.commands=new Uint8Array(labels.length);
  }
  resize(n){
    for(const channel of this.channels){
      let end=0;
      while(end<channel.ids.length&&channel.ids[end]<n)end++;
      channel.size=end;
    }
    this.proxy=!this.channels.slice(1).some(c=>c.size);
    this.path=this.proxy?'LPLC2 seuls · relais approximatif':
      this.channels.filter(c=>c.size).map(c=>c.type).join(' ');
  }
  tune(s,optic){
    const a=this.commands;
    a.fill(0);
    if(!s||!optic)return;
    const {motion,flicker,color,loom,dirs}=s;
    a[0]=this.proxy?optic:Math.round(150*clamp(loom));
    a[1]=Math.round(140*clamp(loom+.56*motion+.27*flicker));
    a[2]=Math.round(125*clamp(.51*motion+.48*color+.6*flicker));
    for(let i=0;i<8;i++)a[3+i]=Math.round(65*clamp(dirs[i]));
  }
  step(c){
    // Visit only cells due for an external event. Advance a deterministic
    // phase through the active prefix of each type, without scanning 13k IDs/ms.
    for(let i=0;i<this.channels.length;i++){
      const {size,ids}=this.channels[i],hz=this.commands[i];
      if(!hz||!size)continue;
      const period=Math.max(2,Math.round(1000/hz)),phase=c.now%period;
      const end=Math.floor((phase+1)*size/period);
      for(let j=Math.floor(phase*size/period);j<end;j++)c.excite(ids[j]);
    }
  }
  read(spikes,ms){
    let sum=0,count=0;
    for(const {size,ids} of this.channels){
      if(!size)continue;
      let total=0;
      for(let j=0;j<size;j++)total+=spikes[ids[j]];
      sum+=total/size;
      count++;
    }
    return count?sum*1000/(ms*count):0;
  }
}
