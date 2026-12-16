// World coordinates at the tarsi. Box footprints include clearance for the scaled body.
const solids=[[0,0,1.66,.934,1.08,-.19],[2.419,.829,.85,.58,1.18,-.32],
 [-2.99,.04,.68,.67,2.18,.72],[-3.39,-3.46,1.35,.39,3.14,.145],
 [2.14,-1.62,.76,.56,1.04,-.357],[-1.98,-.51,.85,.12,2.52,.51]];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function floor(x,z){
 let h=0;
 for(const [a,b,w,d,y,r] of solids){
   const u=x-a,v=z-b,c=Math.cos(r),s=Math.sin(r);
   if(Math.abs(u*c-v*s)<w+.27&&Math.abs(u*s+v*c)<d+.27)h=Math.max(h,y);
 }
 return h;
}
export class Motion{
 constructor(){this.reset()}
 reset(){
   Object.assign(this,{x:0,y:1.08,z:0,vx:0,vy:0,vz:0,yaw:-.19,bank:0,mode:'posée',
     stride:0,angle:0,rest:0,turn:0,air:false,dust:0,clock:0,alarm:0});
 }
 step(dt,r){
   while(dt>0){const h=Math.min(.016,dt);this.advance(h,r);dt-=h}
 }
 advance(h,r){
   this.clock+=h;this.rest-=h;this.turn-=h;this.alarm-=h;
   const groom=!this.air&&this.dust>.8&&r.touch>0;
   this.dust=clamp(this.dust+h*(groom?-.45:.045),0,1);
   if(this.mode==='toilettage'&&this.dust>.1&&!this.air)this.dust-=h*.5;
   if(!r.sedated&&r.giant&&this.rest<=0&&!this.air){this.air=true;this.rest=1;this.vy=1.6;this.mode='décollage'}
   const wall=Math.abs(this.x)>4.47||Math.abs(this.z)>3.6;
   if(this.turn<=0||r.loom>.35&&this.alarm<=0){
     this.turn=.65+.5*Math.abs(Math.sin(this.clock*7));
     this.angle=this.yaw+Math.sin(this.clock*4)*1.6;
     if(r.loom>.35){this.alarm=1;this.angle=this.yaw+2.6}
     else if(wall)this.angle=Math.atan2(this.z,-this.x);
     else if(r.goal)this.angle=Math.atan2(this.z-r.goal.z,r.goal.x-this.x);
   }
   const error=this.angle-this.yaw;
   const rate=clamp(10*Math.atan2(Math.sin(error),Math.cos(error))+(r.turn||0),-6,6);
   this.yaw+=rate*h;this.bank+=(clamp(-rate*.09,-.45,.45)-this.bank)*h*8;
   if(this.air)this.mode=r.sedated?'atterrissage':this.rest>.5?'décollage':r.wing>.6||this.rest>0?'vol':'atterrissage';
   else this.mode=groom||this.mode==='toilettage'&&this.dust>.1?'toilettage':r.leg>.01?'marche':'repos';
   const speed=this.air&&r.sedated?0:this.air?Math.min(2.6,.6+r.wing*.16):this.mode==='marche'?Math.min(.85,r.leg*.16)*(r.back?-1:1):0;
   this.stride+=speed*h*10;
   const lift=this.mode==='décollage'?1.9:this.mode==='vol'?clamp((2.9-this.y)*2+r.wing*.012,-1,1.8):-.95;
   const approach=(v,t)=>v+clamp(t-v,-5*h,5*h);
   this.vx=approach(this.vx,speed*Math.cos(this.yaw));
   this.vz=approach(this.vz,-speed*Math.sin(this.yaw));
   this.vy=this.air?approach(this.vy,lift):0;
   const x=this.x+h*this.vx,z=this.z+h*this.vz,height=floor(x,z);
   if(Math.abs(x)>4.69||Math.abs(z)>3.84||height>this.y+1e-8||!this.air&&height<this.y-.01){
     this.vx=this.vz=0;this.angle=this.yaw+2.6;this.turn=.65;
   }else{this.x=x;this.z=z}
   this.y=Math.min(3.88,this.y+this.vy*h);
   const ground=floor(this.x,this.z);
   if(this.y<=ground){
     if(this.air){this.rest=1.25;this.mode='posée'}
     this.air=false;this.y=ground;this.vy=0;
   }
 }
}
