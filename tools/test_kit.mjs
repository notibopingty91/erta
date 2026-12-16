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
