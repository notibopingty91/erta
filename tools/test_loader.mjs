import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
// Worker module in a fresh scope per scenario. Real bytes and digest, no periodic pump.
Object.assign(globalThis,{self:globalThis,onmessage:null,setInterval:()=>1});
const inflate=globalThis.DecompressionStream;
for(const scenario of ['normal','cut','decoded','unsupported','mixed']){
 const messages=[];
 globalThis.DecompressionStream=scenario==='unsupported'?undefined:inflate;
 globalThis.fetch=async path=>{
   let bytes=readFileSync(new URL('../'+path,import.meta.url));
   if(path.endsWith('part03')&&scenario==='cut')bytes=bytes.subarray(0,100);
   if(path.endsWith('cells.json.gz')&&scenario==='decoded')bytes=gunzipSync(bytes);
   if(path.endsWith('part00')&&scenario==='mixed')bytes[88]^=1;
   return new Response(bytes);
 };
 await import('../neural-worker.js?'+scenario);
 const result=await new Promise(resolve=>{
   globalThis.postMessage=m=>{
     messages.push(m);
     if(['failed','ready'].includes(m.type))resolve(m);
   };
   onmessage({data:{type:'load',mode:'Auto'}});
 });
 console.log(scenario,result,messages.find(x=>x.type==='warning')?.error);
 if(scenario==='unsupported')assert.equal(result.type,'failed');
 else if(scenario==='normal'){
   assert.equal(result.engine,'Rust/Wasm');
   assert.equal(result.n,164606);
   const send=(type,id)=>onmessage({data:{type,id}});
   send('memory');
   const gains=messages.at(-1).data;assert(gains.length>0);
   gains[0]=.375;send('restore',gains);
   for(const k of [7140,82303,164606]){
     onmessage({data:{type:'mode',mode:'Manuel',k}});
     send('memory');assert.deepEqual(messages.at(-1).data,gains);
   }
   send('restore',[NaN]);assert.equal(messages.at(-1).type,'note');
   send('memory');assert.deepEqual(messages.at(-1).data,gains);
 }else{
   assert.equal(result.n,9140);
   assert(messages.some(m=>m.type==='warning'));
 }
}
