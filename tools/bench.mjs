import {Circuit} from '../circuit.mjs';
import {net} from './network.mjs';
import {rustEngine} from '../rust-engine.mjs';
for(const size of [7140,9140,20000,50000,100000,net.n]){
 const results={neurons:size};
 for(const name of ['js','rust']){
   const times=[];
   for(let pass=0;pass<4;pass++){
     const c=new Circuit(net,false,name==='rust'?rustEngine(net):null);c.resize(size);
     c.input={audio:1,visual:true,drug:0};
     const start=performance.now();c.advance(1000);
     if(pass)times.push(performance.now()-start);
   }
   results[name]=Math.round(times.sort((a,b)=>a-b)[1]);
 }
 console.log(JSON.stringify(results));
}
