import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Circuit,decode} from '../circuit.mjs';
const dir=new URL('../data/malecns-subset/',import.meta.url);
const raw=gunzipSync(readFileSync(new URL('network.csr.gz',dir)));
const meta=JSON.parse(gunzipSync(readFileSync(new URL('cells.json.gz',dir))));
const network=decode(meta,raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
for(const size of [7140,network.cells.length]){
 const circuit=new Circuit(network,size===7140);
 circuit.input={audio:1,visual:true,drug:0};
 const start=performance.now();circuit.advance(1000);
 console.log(JSON.stringify({neurons:size,msPerSimulatedSecond:Math.round(performance.now()-start)}));
}
