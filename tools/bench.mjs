import {Circuit} from '../circuit.mjs';
import {net} from './network.mjs';
import assert from 'node:assert/strict';
for(const size of [7140,9140,20000,50000,100000,net.n]){
 const circuit=new Circuit(net);circuit.resize(size);
 circuit.input={audio:1,visual:true,drug:0};
 const start=performance.now();circuit.advance(1000);
 console.log(JSON.stringify({neurons:size,msPerSimulatedSecond:Math.round(performance.now()-start)}));
}
