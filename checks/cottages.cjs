// Test the built village footprints and the same response used on every substep.
const assert=require('assert').strict;
global.window=global;
global.THREE=require('../game/vendor/three.min.js');
require('../game/src/world.js');
require('../game/src/cottage.js');
const built=LV.buildVillage();
assert.equal(built.children.filter(o=>o.name==='Windletter').length,11);
const inside=p=>LV.cottages.some(({x,z,c,s,hx,hz})=>
 Math.abs(c*(p.x-x)-s*(p.z-z))<hx-.00001&&Math.abs(s*(p.x-x)+c*(p.z-z))<hz-.00001);
for(const p of [LV.SPAWN,...LV.STARFIRE,...LV.BEACONS,...LV.BRANCHES,LV.TREE])assert(!inside(p));
let samples=0;
for(const {x,z,c,s,hx,hz} of LV.cottages){
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const p={x:x+c*hx*i/5+s*hz*j/5,z:z-s*hx*i/5+c*hz*j/5};
   LV.slidePastCottages(p);
   assert(!inside(p),JSON.stringify(p));samples++;
 }
}
console.log(samples,'wall and legacy positions, 30 sparks and all objectives passed');
