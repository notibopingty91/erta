import assert from 'node:assert/strict';
import {chart} from '../chart.js';
const texts=[];
const ctx={fillText:t=>texts.push(t),fillRect(){},beginPath(){},lineTo(){},stroke(){}};
const canvas={getContext:()=>ctx,setAttribute(k,v){this.label=v}};
chart(canvas)(1,{n:164606,events:[],sample:{hz:[0,88.2,0,14.4,1],top:[]},motionHz:14.4,jerk:0});
assert(texts.includes('14.4 Hz'),texts.join(' '));
assert(canvas.label.includes('14.4 Hz'));
console.log('motor readout OK');
