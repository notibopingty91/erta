// Inputs are linear RGBA8, bottom row first. The screen shader marks visible
// fragments with alpha 254. For a free fly the room is part of the stimulus.
const clip=x=>Math.min(1,Math.max(0,x));
const offsets=[];
for(const distance of [1,2,3,4,5,6,7,8]){
  for(const [x,y] of [[distance,0],[-distance,0],[0,distance],[0,-distance]])
    offsets.push({x,y,step:(x+60*y)*4,cost:distance*7});
}
const diff=(a,i,b,j)=>Math.abs(a[i]-b[j])+Math.abs(a[i+1]-b[j+1])+Math.abs(a[i+2]-b[j+2]);
const light=(a,i)=>(a[i]+2*a[i+1]+a[i+2])*.25;
export class Optic {
  previous=[new Uint8Array(14400),new Uint8Array(14400)];
  dirs=new Float32Array(8);
  outward=new Float32Array(4);
  begin(mode,revision){
    this.compare=!!mode&&this.mode===mode&&(mode==='room'||this.revision!==revision);
    this.mode=mode;this.revision=revision;
    this.flow=this.luma=this.chroma=this.count=this.radial=this.brightness=0;
    this.dirs.fill(0);this.outward.fill(0);
  }
  eye(eye,a,cx=30,cy=30){
    const b=this.previous[eye],room=this.mode==='room';
    if(this.compare)for(let y=1;y<59;y++)for(let x=1;x<59;x++){
      if((x-30)**2+(y-30)**2>625)continue;
      const i=(x+y*60)*4;
      if(room?(!a[i+3]||!b[i+3]):(a[i+3]!==254||b[i+3]!==254))continue;
      this.count++;
      const delta=diff(a,i,b,i);
      if(delta<30)continue;
      const dl=light(a,i)-light(b,i);
      const dr=a[i]-b[i],dg=a[i+1]-b[i+1],db=a[i+2]-b[i+2];
      this.luma+=Math.abs(dl);
      this.chroma+=Math.max(dr,dg,db)-Math.min(dr,dg,db);
      this.brightness+=dl;
      // Match a three-point RGB neighbourhood along both axes. Prefer nearby
      // matches on repetitive textures and reject unconvincing displacements.
      const base=delta*2+diff(a,i-4,b,i-4)+diff(a,i+240,b,i+240);
      let best=base*.75,dx=0,dy=0;
      for(let k=0;k<offsets.length;k++){
        const {x:u,y:v,step,cost}=offsets[k];
        if(x-u<1||x-u>58||y-v<1||y-v>58)continue;
        const j=i-step;
        if(!room&&b[j+3]!==254)continue;
        const score=diff(a,i,b,j)*2+cost;
        if(score>=best)continue;
        const total=score+diff(a,i-4,b,j-4)+diff(a,i+240,b,j+240);
        if(total<best){best=total;dx=u;dy=v}
      }
      if(!dx&&!dy)continue;
      const distance=Math.abs(dx)+Math.abs(dy);
      this.flow+=distance;
      // Front-to-back is mirrored in the left and right eye. Bright and
      // dark transitions are proxies for ON and OFF, not identified receptive fields.
      const direction=dy?(dy>0?2:3):(dx*(eye?1:-1)>0?0:1);
      this.dirs[direction+(dl>=0?0:4)]+=Math.min(3,distance);
      const u=x-cx,v=y-cy,radial=(dx*u+dy*v)/Math.max(1,Math.hypot(u,v)*distance);
      this.radial+=radial;
      if(radial>.45)this.outward[dx?(dx>0?0:1):(dy>0?2:3)]++;
    }
    b.set(a);
  }
  finish(){
    const n=Math.max(40,this.count);
    const flicker=clip(this.luma*5/(255*n)),color=clip(this.chroma*3/(510*n));
    const motion=clip(this.flow*2.7/n);
    const [l,r,u,d]=this.outward;
    // A sliding grating aliases at different speeds across a perspective
    // projection. Require opposing edges on both axes and coherent area change.
    const coherent=clip((Math.abs(this.brightness)/Math.max(1,this.luma)-.25)/.55);
    const loom=clip(Math.min(this.radial,4*Math.min(l,r,u,d))*24/n)*coherent;
    const optic=Math.round(150*clip(motion*.74+flicker*.78+color*.62+loom));
    for(let i=0;i<8;i++)this.dirs[i]=clip(this.dirs[i]*12/n);
    return {motion,flicker,color,loom,optic,dirs:this.dirs};
  }
}
