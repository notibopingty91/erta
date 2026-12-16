import assert from 'node:assert/strict';
import {Inventory} from '../inventory.mjs';
let hand='',active='',stopped=0;
const rack=new Inventory(()=>{active='';stopped++});
for(const id of ['snap','probe','bitter','feather']){
  rack.add({id,take(){hand=id},use(){active=hand},put(){assert.equal(active,'');hand=''}});
  rack.select(id);assert.equal(hand,id);rack.use();assert.equal(active,id);
}
rack.stow();rack.use();
assert.equal(hand,'');assert.equal(active,'');assert.equal(stopped,4);
assert.throws(()=>rack.select('missing'));
console.log('Inventory OK');
import {Signals} from '../signals.mjs';
import {net} from './network.mjs';
import {Circuit} from '../circuit.mjs';
for(const size of [7140,9140,net.n]){
  const c=new Circuit(net);c.resize(size);
  const s=new Signals(c);
  c.advance(600);
  s.command({op:'snap',power:.8,epoch:1});
  const r=c.advance(50),a=s.read();
  assert.equal(a.n,114);assert.ok(a.count&&r.hz[0]>0);
  assert.ok(a.hot.every(([id])=>c.groups.auditory.some(i=>net.get('bodyId',i)===id)));
  console.log(size,'auditory',a.count,'spikes',a.total,'wing',r.wing,'leg',r.leg);
  s.command({op:'stop'});assert.equal(c.instrument,null);assert.equal(s.read(),undefined);
}
import {locate,suggestions} from '../electrode.mjs';
for(const size of [7140,9140,net.n]){
  const c=new Circuit(net);c.resize(size);
  const s=new Signals(c),ids=c.groups.DNp01;
  assert.equal(locate(c,{search:'missing'}).length,0);
  assert.deepEqual(locate(c,{search:'dNp01'}),ids);
  assert.deepEqual(locate(c,{search:ids.map(i=>net.get('bodyId',i)).join(',')}),ids);
  assert.ok(suggestions(c,'DNp0').length);
  const index=net.columns.xyz.findIndex((x,i)=>i%3===0&&x>0);
  assert.ok(locate(c,{point:net.columns.xyz.slice(index,index+2),radius:1}).includes(index/3));
  for(const group of ['wingMotor','legMotor','KC','MBON','PAM','PPL1','antenna','DNp01']){
    s.command({op:'electrode',group});assert.ok(s.ids.length);
  }
  s.command({op:'pulse',power:1,hz:60,ms:200});
  const first=c.advance(50);assert.ok(first.giant>0);assert.ok(s.read().total);
  c.perturb('DNp01','force');
  s.command({op:'inhibit',power:1,ms:100});
  c.advance(50);assert.equal(s.read().total,0);
  c.advance(50);assert.equal(s.read().total,0);
  assert.equal(c.attenuation,null);
  c.advance(50);assert.ok(s.read().total>0);
  for(const op of ['restore','stop']){
    s.command({op:'inhibit',power:1,ms:1000});
    s.command({op});assert.equal(c.attenuation,null);assert.ok(c.advance(50).giant);
  }
  console.log('Electrode + recovery OK',size);
}
for(const size of [7140,9140,net.n]){
  const c=new Circuit(net);c.resize(size);
  const s=new Signals(c);c.stimulate(0);c.advance(850);
  s.command({op:'bitter',ms:1000,power:.8,epoch:3});
  c.advance(50);const t=s.read();
  assert.equal(t.proxy,size<net.n);
  if(!t.proxy)assert.ok(t.n===38&&s.ids.every(i=>/^LB1[a-d]$/.test(net.get('type',i))));
  assert.ok(t.total>0);assert.ok(c.punishing);
  for(let i=0;i<8;i++){c.advance(50);s.read()}
  assert.ok(c.trial.rewarded);assert.ok(c.edge.some(j=>c.gain[j]<1));
  s.command({op:'stop'});assert.equal(c.instrument,null);assert.ok(c.sugarEnd<=c.now);
  console.log('Bitter + PPL1 learning OK',size,t.n,t.proxy?'proxy':'LB1');
}
for(const size of [7140,9140,net.n]){
  const c=new Circuit(net);c.resize(size);
  const s=new Signals(c);
  for(const [zone,n] of Object.entries({antenna:65,leg:403,wing:20,head:745,thorax:214})){
    s.command({op:'feather',zone,ms:500,power:.8,hz:100});
    c.advance(50);const t=s.read();
    assert.equal(t.zone,zone);assert.ok(t.total>0);
    if(size===net.n||c.groups[zone])assert.equal(t.n,n);
    s.command({op:'stop'});assert.equal(c.instrument,null);
  }
  console.log('5 touch zones OK',size);
}

// Real light file as well as a reduced prefix of the full connectome.
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {decode} from '../circuit.mjs';
function light(name){return gunzipSync(readFileSync(new URL('../data/malecns-subset/'+name,import.meta.url)))}
const raw=light('network.csr.gz');
const small=decode(JSON.parse(light('cells.json.gz')),raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length));
for(const [network,n] of [[small,9140],[net,7140],[net,82303],[net,net.n]]){
  const c=new Circuit(network);c.resize(n);const s=new Signals(c);
  c.stimulate(0);c.advance(1800);c.reward();c.advance(1350);
  assert.ok(c.edge.some(j=>c.gain[j]<1));
  const memory=()=>Float32Array.from(c.edge,j=>c.gain[j]);
  const saved=memory();
  for(const stimulus of [
    {op:'snap',power:1},
    {op:'feather',power:1,zone:'head',ms:500,hz:120},
    {op:'bitter',power:1,ms:500},
    {op:'electrode',group:'DNp01'}
  ]){
    s.command(stimulus);
    if(stimulus.op==='electrode')s.command({op:'pulse',power:1,hz:60,ms:500});
    c.advance(50);assert.ok(s.read().total>0);
    s.command({op:'stop'});assert.equal(c.instrument,null);
    assert.deepEqual(memory(),saved);
  }
  s.command({op:'electrode',group:'DNp01'});
  s.command({op:'inhibit',power:1,ms:900});
  c.perturb('DNp01','force');
  c.resize(7140);c.advance(50);assert.equal(s.read().total,0);
  c.resize(n);c.advance(50);assert.equal(s.read().total,0);
  s.command({op:'stop'});assert.ok(c.advance(50).giant>0);
  assert.deepEqual(memory(),saved);
  console.log('Preserved learned KC → MBON gains',n);
}
{
  const c=new Circuit(small),s=new Signals(c);
  c.perturb('DNp01','force');
  const normal=c.advance(300).giant;
  s.command({op:'electrode',group:'DNp01'});
  s.command({op:'inhibit',power:.8,ms:300});
  const reduced=c.advance(300).giant;
  s.read();const restored=c.advance(300).giant;
  assert.ok(normal>reduced&&restored>reduced);
  c.perturb('DNp01','silence');
  s.command({op:'pulse',power:1,hz:120,ms:300});
  assert.equal(c.advance(300).giant,0);
  s.command({op:'stop'});assert.ok(c.groups.DNp01.every(i=>c.silent[i]));
  console.log('Partial inhibition and existing lab controls OK',normal,reduced,restored);
}
