import assert from 'node:assert/strict';
import {Listening} from '../audio.js';
const label={};
const track={readyState:'live',stop(){this.readyState='ended'}};
const stream={active:true,getAudioTracks:()=>[track],getTracks:()=>[track]};
globalThis.document={querySelector:()=>label};
Object.defineProperty(navigator,'mediaDevices',{value:{getDisplayMedia:async()=>stream}});
let closed=false;
globalThis.window=globalThis;
globalThis.AudioContext=class{
 resume(){return new Promise(()=>{})}
 async close(){closed=true}
};
const ears=new Listening();
const nativeTimeout=globalThis.setTimeout;
globalThis.setTimeout=(fn,ms)=>nativeTimeout(fn,Math.min(ms,10));
try{
 await Promise.race([ears.toggle(),new Promise((_,reject)=>nativeTimeout(()=>reject(Error('Capture bloquée')),100))]);
 assert(!ears.pending&&!ears.capture&&closed);
 assert.equal(track.readyState,'ended');
 assert.match(label.textContent,/simulé/);
 console.log('Repli audio OK');
}finally{globalThis.setTimeout=nativeTimeout}
