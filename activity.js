import {Health} from './health.js';
import {Motion} from './motion.mjs';
import {Fallback} from './fallback.js';
export {effects} from './fallback.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(x,y,k)=>x+(y-x)*k;

export class Activity extends Fallback {
  motion=new Motion();
  health=new Health();
  lowMotorSeconds=0;
  dying=false;
  dead=false;
  observeMotor(hz, seconds){
    this.lowMotorSeconds=this.effect===0 && hz<0.25 ? this.lowMotorSeconds+seconds : 0;
    if(this.lowMotorSeconds>=8)this.dying=true;
  }
  withdraw=0;brush=0;
  n=0;sample=null;events=[];wing=0;leg=0;reach=0;drop=0;
  training=false;response=0;fed=0;lastInput=0;
  cancel(){
    super.cancel();
    this.dead=this.dying=this.takeoff=false;
    this.lowMotorSeconds=0;
    this.jerk=0;
  }
  connect(small,notify){
    this.cancel();
    this.lastInput=-Infinity;
    this.worker?.terminate();
    this.n=0;this.sample=null;this.events=[];this.training=false;
    this.response=this.fed=this.reach=this.drop=this.wing=this.leg=0;
    this.channels.fill(0);
    const failed=error=>{
      this.health.report("Worker",error);
      this.worker?.terminate();
      this.worker=null;this.n=0;this.training=false;this.sample=null;
      notify({type:'failed',error});
    };
    try{
      const worker=this.worker=new Worker(new URL('./neural-worker.js',import.meta.url),{type:'module'});
      worker.onerror=e=>{e.preventDefault();if(this.worker===worker)failed(e.message)};
      worker.onmessageerror=()=>{if(this.worker===worker)failed("Message illisible")};
      worker.onmessage=({data:m})=>{
        if(this.worker!==worker)return;
        this.health.message(m);
        if(m.type==='engineFallback')this.health.report('Repli JavaScript',m.error);
        if(m.type==='warning')this.health.report('Données',m.error);
        if(m.type==='instrument')return this.kit?.message(m);
        if(m.type==='failed')return failed(m.error);
        if(m.type==='ready'){this.engine=m.engine;this.n=m.n;this.max=m.max;this.kit?.held?.ready?.()}
        if(m.type==='punishment')this.threat=performance.now()+1200;
        if(m.type==='sugar')this.fed=performance.now()+1650;
        if(m.type==='sample'){
          // Events arrive in simulation order. Expire the prefix in place instead
          // of rebuilding up to 18,000 entries at every 50 ms sample.
          let expired=0;
          while(expired<this.events.length&&this.events[expired][0]<=m.now-3000)expired++;
          if(expired)this.events.splice(0,expired);
          this.events.push(...m.events);
          this.observeMotor(m.hz[3],0.05);
          const previous=this.sample;
          try{this.labSample?.(m)}
          catch(e){this.labSample=null;this.health.report('lab.js',e)}
          if(m.tool)try{this.kit?.sample(m)}catch(e){this.health.report('kit.js',e)}
          this.sample=m;this.n=m.n;
          if(m.giant>0){this.jerk=Math.max(this.jerk,clamp(Math.sqrt(m.giant)/3));this.takeoff=true}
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
      if(this.dead)return;
      super.tick(t,dt,sound,playing);
      this.observeMotor(this.channels[3]*4,dt);
      if(this.dying&&this.flight.y<.002&&this.air<.002)this.dead=true;
      return;
    }
    const follow=(x,y,speed)=>mix(x,y,1-Math.exp(-dt*speed));
    const a=this.channels,r=this.sample;
    if(!this.dead&&this.effect!==-1){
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
      this.health.audio=clamp(.65*sound.level+.36*sound.bass+.55*sound.peak);
      const active=this.free||this.lowered&&this.screenActive;
      this.health.visual=active?this.optic||0:0;
      this.health.origin=this.free?'pièce WebGL':active?this.source:'repos';
      this.worker.postMessage({type:'input',input:{
        audio:this.health.audio,
        visual:this.health.visual,retinal:active?this.sight:null,
        free:this.free,dust:this.motion.dust>.8,drug:2.4*calm-alert
      }});
    }
    if(this.dead){this.takeoff=false;return}
    this.brush*=Math.exp(-dt*2.7);
    this.withdraw*=Math.exp(-dt*1.35);
    if(r){
      for(let i=0;i<5;i++)a[i]=follow(a[i],clamp(r.hz[i]/[100,60,15,4,8][i]),10);
      this.wing=follow(this.wing||0,clamp(r.wing/6),9);
      this.leg=follow(this.leg||0,clamp(r.leg/3),9);
      const now=performance.now();
      const learned=now<this.response?clamp(((r.result?.index||0)-4)/10):0;
      this.drop=follow(this.drop,now<this.fed?1:0,10);
      this.reach=follow(this.reach,Math.max(learned,this.drop,clamp(r.mouth/30)*.22)*(1-this.withdraw),7);
    }
    this.open=follow(this.open,this.free?1:0,6);
    this.headset=follow(this.headset,this.speakers?0:1,9);
    this.watch=follow(this.watch,this.lowered?1:0,3);
    this.jerk*=Math.exp(-dt*3.7);
    this.phase+=dt*(2.62+13*a[3]+this.air*9)*(this.free?1:.5)*(1-.88*this.sleep);
    const m=this.motion;
    if(!this.free)m.reset();
    else if(r)m.step(dt,{...r,sedated:this.dying||this.effect===0,giant:this.takeoff,loom:performance.now()<this.threat?1:this.loom,
      goal:this.withdraw>.1?null:this.drop>.1||r.result?.index>0?{x:1,z:.48}:this.odourGoal});
    if(this.dying&&!m.air)this.dead=true;
    this.takeoff=false;
    this.air=follow(this.air,m.air?1:0,8);
    const c=Math.cos(-.19),s=Math.sin(-.19);
    this.flight.x=m.x*c-m.z*s;this.flight.z=m.x*s+m.z*c;
    this.flight.y=m.y-1.08;this.angle=m.yaw+.19;
    this.shake=this.speakers?clamp(.39*sound.level+.69*sound.bass+.51*sound.peak):0;
  }
}
