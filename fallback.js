// Fictional game signals, normalized from 0 to 1. No physiological measurements.
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(x,y,k)=>x+(y-x)*k;
export {effects} from './syringes.js';
export class Fallback {
  channels=[0,0,0,.03,.13];
  flight={x:0,y:0,z:0};
  angle=0; air=0; phase=0; open=0; headset=1; watch=0;
  free=false; speakers=false; lowered=false;
  held=-1; effect=-1; remaining=0; intensity=0;
  jerk=0; sleep=0; contact=0; previous=0; nextStartle=0; launched=0;
  select(index){
    this.held=this.held===index?-1:index;
  }
  touch(t){
    this.contact=1;
    this.touched=true;
    if(this.held!==-1){
      this.effect=this.held;
      this.held=-1;
      this.started=t;
      this.remaining=64;
      this.intensity=0;
    }
  }
  cancel(){
    this.effect=this.held=-1;
    this.remaining=this.intensity=0;
  }
  toggleFree(t){
    this.free=!this.free;
    if(this.free){
      this.speakers=true;
      this.launched=t;
    }
  }
  updateEffect(t){
    if(this.effect!==-1){
      const age=t-this.started;
      this.remaining=Math.max(0,64-age);
      this.intensity=smooth(age/3)*smooth(this.remaining/3);
      if(!this.remaining)this.effect=-1;
    }
  }
  get stimulant(){
    return this.effect===2?this.intensity:0;
  }
  tick(t,dt,sound){
    const follow=(x,y,speed)=>mix(x,y,1-Math.exp(-dt*speed));
    this.updateEffect(t);
    const calm=this.effect===0?this.intensity:0;
    const alert=this.effect===1?this.intensity:0;
    this.sleep=follow(this.sleep,calm,2);
    const gain=(1-.85*calm)*(1+2.9*alert);
    const drive=clamp(.65*sound.level+.36*sound.bass+.55*sound.peak);
    const a=this.channels;
    this.open=follow(this.open,this.free?1:0,6);
    this.headset=follow(this.headset,this.speakers?0:1,9);
    this.watch=follow(this.watch,this.lowered?1:0,3);
    const burst=this.stimulant*(.55+.45*Math.sin(5.3*t));
    const speed=1-.69*calm+.45*burst;
    a[0]=follow(a[0],clamp(gain*drive),speed*(drive>a[0]?17:3));
    a[1]=follow(a[1],clamp((this.optic||0)/150)*(1-.68*calm),4*speed);
    a[2]=follow(a[2],clamp(this.contact*gain),this.contact>a[2]?21*speed:4);
    this.contact*=Math.exp(-dt*3);
    const impulse=drive-this.previous;
    this.previous=drive;
    const onset=drive>.011 && (impulse>.076-.071*alert || sound.peak>.44-.41*alert);
    if(this.touched || (onset && t>this.nextStartle)){
      this.jerk=clamp((this.touched ? .58 : .19+drive*.63+alert*.65)*gain);
      this.nextStartle=t+.48;
      this.touched=false;
      if(this.free && this.jerk>.58 && t-this.launched>6.8)this.launched=t;
    }
    this.jerk*=Math.exp(-dt*3.7);
    const cycle=(t-this.launched)%10;
    const air=this.free&&!this.dying&&this.effect!==0?smooth((cycle-.36)/1.16)*smooth((6.95-cycle)/1.2):0;
    this.air=follow(this.air,air,6);
    const arousal=clamp((.15+.04*Math.sin(t*2)+a[0]*.85+a[1]*.27+a[2]+this.jerk+.25*this.air)*(1-.77*calm));
    a[4]=follow(a[4],arousal,arousal>a[4]?9*speed:1.55);
    a[3]=follow(a[3],clamp((.016+.68*a[4]**2+.46*a[2]+.43*a[0]+this.jerk)*speed+.56*this.air+burst*(.64+.35*drive)),9*speed);
    this.phase+=dt*(2.62+13*a[3]+this.air*9)*speed;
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
