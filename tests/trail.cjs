// Use the same procedural geometry as the offline page.
const THREE = require('../game/vendor/three.min.js');
const source = ['brook','world'].map(f=>require('fs').readFileSync('game/src/'+f+'.js','utf8')).join('\n');
const V = require('vm').runInNewContext(source+'; Vale',{THREE});
const scene = new THREE.Scene();
const water=V.buildTerrain(scene);
const ground=scene.children[0];
const ray=new THREE.Raycaster();
for(let i=0;i<80;i++){
  const x=Math.sin(i*2.51)*177,z=Math.cos(i*1.76)*189;
  ray.set(new THREE.Vector3(x,120,z),new THREE.Vector3(0,-1,0));
  const hit=ray.intersectObject(ground)[0];
  if(!hit || Math.abs(hit.point.y-V.heightAt(x,z))>.001)throw Error('terrain mismatch '+i);
}
V.buildVillage(scene);
V.buildForest(scene);
V.buildGreatTree(scene);
V.TOWERS.forEach((t,i)=>V.buildLighthouse(scene,t,i));
const pts=V.buildRoute(scene);
let slope=0;
for(let i=1;i<pts.length;i++) {
  const p=pts[i-1],q=pts[i];
  slope=Math.max(slope,Math.abs(p.y-q.y)/Math.hypot(p.x-q.x,p.z-q.z));
  for(const o of V.solids) {
    const d=q.clone().sub(p);d.y=0;
    const a=THREE.MathUtils.clamp(((o.x-p.x)*d.x+(o.z-p.z)*d.z)/d.lengthSq(),0,1);
    const clearance=Math.hypot(p.x+a*d.x-o.x,p.z+a*d.z-o.z)-(o.radius||Math.hypot(o.w,o.d));
    if(clearance<.8)throw Error('trail blocked at '+i);
  }
}
if(slope>.7)throw Error('trail too steep');
console.log(pts.length+' route points, maximum grade '+slope.toFixed(3));
