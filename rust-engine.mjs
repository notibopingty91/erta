import binary from './rust/kernel.mjs';

let compiled;
export function rustEngine(net){
  compiled??=new WebAssembly.Module(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)));
  const {step,memory,__heap_base}=new WebAssembly.Instance(compiled).exports;
  const {n}=net,m=net.to.length;
  // Match rust/kernel.rs State. One fixed arena per network. No copying at tick time.
  const layout=[
    ['ptr',Uint32Array,n+1],['to',Uint32Array,m],['weights',Uint16Array,m],['gain',Float32Array,m],
    ['sign',Int8Array,n],['silent',Uint8Array,n],['valence',Uint8Array,n],['mask',Float32Array,n],
    ['v',Float32Array,n],['g',Float32Array,n],['until',Int32Array,n],['stamp',Int32Array,n],
    ['last',Int32Array,n],['spikes',Uint32Array,n],['live',Uint8Array,n],['active',Uint32Array,n],
    ['ring',Uint32Array,n*2],['count',Uint32Array,2],['decay',Float64Array,501],['current',Float64Array,501],
    ['events',Uint32Array,600],['stats',Uint32Array,3]
  ];
  const base=__heap_base.value;
  let end=base+layout.length*4;
  const offsets=layout.map(([,Type,length])=>{
    const offset=Math.ceil(end/8)*8;
    end=offset+Type.BYTES_PER_ELEMENT*length;
    return offset;
  });
  memory.grow(Math.max(0,Math.ceil((end-memory.buffer.byteLength)/65536)));
  new Uint32Array(memory.buffer,base,offsets.length).set(offsets);
  const a={};
  layout.forEach(([key,Type,length],i)=>a[key]=new Type(memory.buffer,offsets[i],length));
  for(const key of ['ptr','to','weights'])a[key].set(net[key]);
  return {
    arrays:a,net:{...net,ptr:a.ptr,to:a.to,weights:a.weights},
    tick(c,threshold,inhibition){
      const {stats}=a;
      const before=stats[0];
      const scoring=c.trial&&c.now-c.trial.start<800;
      c.used=step(base,c.n,n,c.used,c.now,threshold,inhibition,!!c.attenuation,!!scoring);
      if(stats[0]!==before)c.activeUntil=c.now+500;
      if(scoring){
        c.trial.plus+=stats[1];c.trial.minus+=stats[2];
        stats[1]=stats[2]=0;
      }
    }
  };
}
