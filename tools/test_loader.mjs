import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
// Worker module in a fresh scope per scenario. Real bytes and digest, no periodic pump.
Object.assign(globalThis,{self:globalThis,onmessage:null,setInterval:()=>1});
const inflate=globalThis.DecompressionStream;
const wasm=globalThis.WebAssembly;
for(const scenario of ['normal','cut','decoded','unsupported','mixed','light','no-wasm']){
 const messages=[];
 globalThis.WebAssembly=scenario==='no-wasm'?undefined:wasm;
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
   onmessage({data:{type:'load',mode:['light','no-wasm'].includes(scenario)?'Léger':'Auto'}});
 });
 console.log(scenario,result,messages.find(x=>x.type==='warning')?.error);
 if(scenario==='unsupported')assert.equal(result.type,'failed');
 else if(scenario==='no-wasm'){
   assert.equal(result.n,9140);
   assert.equal(result.engine,'JavaScript');
   assert(messages.some(m=>m.type==='engineFallback'));
 }else if(scenario==='light'){
   assert.equal(result.n,9140);
   assert.equal(result.engine,'Rust/Wasm');
   const send=(type,id)=>onmessage({data:{type,id}});
   send('inspect',true);
   assert.equal(messages.at(-1).types.length,9140);
   send('memory');
   const gains=messages.at(-1).data;gains[0]=.625;
   send('restore',gains);
   const ready=await new Promise(resolve=>{
     globalThis.postMessage=m=>{
       messages.push(m);
       if(['ready','failed','warning'].includes(m.type))resolve(m);
     };
     onmessage({data:{type:'mode',mode:'Auto',k:164606}});
   });
   assert.equal(ready.n,164606);
   send('memory');assert.deepEqual(messages.at(-1).data,gains);
 }else if(scenario==='normal'){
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
globalThis.WebAssembly=wasm;
