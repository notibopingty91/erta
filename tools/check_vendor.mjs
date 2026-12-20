import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const npm=new URL('../node_modules/three/',import.meta.url);
const vendor=new URL('../vendor/three/',import.meta.url);
assert.equal(JSON.parse(read(new URL('package.json',npm))).version,'0.160.0');
const sha=url=>createHash('sha256').update(read(url)).digest('hex');
for(const file of ['LICENSE','three.module.min.js','addons/geometries/RoundedBoxGeometry.js',
  'addons/loaders/OBJLoader.js','addons/renderers/CSS3DRenderer.js','addons/utils/BufferGeometryUtils.js']){
  const name=file.startsWith('three.')?'build/'+file:file.replace('addons/','examples/jsm/');
  const expected=sha(new URL(name,npm));
  assert.equal(sha(new URL(file,vendor)),expected,file);
  console.log(file,expected);
}
