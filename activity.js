import {Fallback} from './fallback.js';
export {effects} from './fallback.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(x,y,k)=>x+(y-x)*k;

export class Activity extends Fallback {
  n=0;sample=null;events=[];wing=0;leg=0;reach=0;drop=0;
  training=false;response=0;fed=0;lastInput=0;
  connect(small,notify){
    this.worker?.terminate();
    this.n=0;this.sample=null;this.events=[];this.training=false;
    this.response=this.fed=this.reach=this.drop=this.wing=this.leg=0;
    this.channels.fill(0);
    const failed=error=>{
      this.worker?.terminate();
      this.worker=null;this.n=0;this.training=false;this.sample=null;
      notify({type:'failed',error});
    };
    try{
      const worker=this.worker=new Worker(new URL('./neural-worker.js',import.meta.url),{type:'module'});
      worker.onerror=e=>{e.preventDefault();failed(e.message)};
      worker.onmessage=({data:m})=>{
        if(this.worker!==worker)return;
        if(m.type==='failed')return failed(m.error);
        if(m.type==='ready'){this.n=m.n;this.max=m.max}
        if(m.type==='sugar')this.fed=performance.now()+1650;
        if(m.type==='sample'){
          this.events=this.events.filter(([at])=>at>m.now-3000).concat(m.events);
          const previous=this.sample;
          this.sample=m;this.n=m.n;
          if(m.dn>0)this.jerk=Math.max(this.jerk,clamp(Math.sqrt(m.dn)/9));
          if(!previous?.result&&m.result){
            this.response=performance.now()+1700;
            notify({type:'result',...m.result});
          }
          return;
        }
        notify(m);
      };
      worker.postMessage({type:'load',mode:this.mode,k:this.limit});
    }catch(e){failed(String(e))}
  }
  send(type,id){
    if(this.n)this.worker.postMessage({type,id});
  }
  touch(t,part=3){
    super.touch(t);
    if(this.n&&!this.training)this.send('play',part);
  }
  tick(t,dt,sound,playing){
    if(!this.n){
      this.wing=this.leg=null;this.reach=this.drop=0;
      return super.tick(t,dt,sound,playing);
    }
    const follow=(x,y,speed)=>mix(x,y,1-Math.exp(-dt*speed));
    const a=this.channels,r=this.sample;
    if(this.effect!==-1){
      const age=t-this.started;
      this.remaining=Math.max(0,64-age);
      this.intensity=smooth(age/3)*smooth(this.remaining/3);
      if(!this.remaining)this.effect=-1;
    }
    const calm=this.effect===0?this.intensity:0;
    const alert=this.effect===1?this.intensity:0;
    this.sleep=follow(this.sleep,calm,2);

    if(t-this.lastInput>=.033){
      this.lastInput=t;
      this.worker.postMessage({type:'input',input:{
        audio:clamp(.65*sound.level+.36*sound.bass+.55*sound.peak),
        visual:this.lowered,drug:calm-alert
      }});
    }
    if(r){
      for(let i=0;i<5;i++)a[i]=follow(a[i],clamp(r.hz[i]/[100,60,15,4,8][i]),10);
      this.wing=follow(this.wing||0,clamp(r.wing/6),9);
      this.leg=follow(this.leg||0,clamp(r.leg/3),9);
      const now=performance.now();
      const learned=now<this.response?clamp(((r.result?.index||0)-4)/10):0;
      this.drop=follow(this.drop,now<this.fed?1:0,10);
      this.reach=follow(this.reach,Math.max(learned,this.drop,clamp(r.mouth/30)*.22),7);
    }
    this.open=follow(this.open,this.free?1:0,6);
    this.headset=follow(this.headset,this.speakers?0:1,9);
    this.watch=follow(this.watch,this.lowered?1:0,3);
    if(this.free&&this.jerk>.58&&t-this.launched>6.8)this.launched=t;
    this.jerk*=Math.exp(-dt*3.7);
    const cycle=(t-this.launched)%10;
    const air=this.free?smooth((cycle-.36)/1.16)*smooth((6.95-cycle)/1.2):0;
    this.air=follow(this.air,air,6);

    this.phase+=dt*(2.62+13*a[3]+this.air*9);
    const f=this.flight;
    const wave=cycle*.91;
    const height=.63+.19*Math.sin(wave*2)+.21*a[0]+.12*this.jerk;
    // The fly lands on the tray, facing the lowered screen.
    f.x=follow(f.x,this.air*.95*Math.sin(wave*1.3),5);
    f.z=follow(f.z,this.air*(1.34+.53*Math.sin(wave)),5);
    f.y=follow(f.y,this.air*height,6);
    this.angle=follow(this.angle,this.air*(1-this.watch)*Math.sin(wave*1.6)*1.59,4);
    this.shake=this.speakers?clamp(.39*sound.level+.69*sound.bass+.51*sound.peak):0;
  }
}
