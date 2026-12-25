// Conservative half-metre samples, cardinal edges only. Includes swimming.
const THREE=require('../game/vendor/three.min.js'),vm=require('vm'),fs=require('fs');
const code=['brook','world','keepsakes','overlook','posthouse'].map(f=>fs.readFileSync('game/src/'+f+'.js','utf8')).join('\n');
const {V,post,gifts,motes}=vm.runInNewContext(code+`
(()=>{
  const s=new THREE.Scene();Vale.buildTerrain(s);Vale.buildForest(s);Vale.buildVillage(s);
  const tree=Vale.buildGreatTree(s),towers=Vale.TOWERS.map((p,i)=>Vale.buildLighthouse(s,p,i));
  Vale.buildRoute(s);const motes=Vale.buildStarfire(s);
  buildOverlook(s,towers);
  const post=buildPosthouse(s,tree),gifts=makeKeepsakes(s,tree,()=>{});
  return {V:Vale,post,gifts,motes};
})()`,{THREE,Math});
const n=Math.floor(V.SIZE*.47*2),w=n*2+1,mask=new Uint8Array(w*w);
const at=(x,z)=>Math.round(x*2)+n+(Math.round(z*2)+n)*w;
for(const o of V.solids){
 const reach=Math.ceil(((o.radius||Math.hypot(o.w,o.d))+1.5)*2);
 for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
   const x=(Math.round(o.x*2)+i)/2,z=(Math.round(o.z*2)+j)/2;
   if(Math.max(Math.abs(x),Math.abs(z))*2>n)continue;
   const a=x-o.x,b=z-o.z;
   const clearance=o.radius?Math.hypot(a,b)-o.radius:
     Math.hypot(Math.max(0,Math.abs(o.c*a-o.s*b)-o.w),Math.max(0,Math.abs(o.s*a+o.c*b)-o.d));
   if(clearance<.72)mask[at(x,z)]=1;
 }
}
const queue=new Int32Array(mask.length);let count=0;
function visit(i){if(mask[i]===0){mask[i]=2;queue[count++]=i;}}
visit(at(0,105));
for(let j=0;j<count;j++){
 const k=queue[j];
 if(k%w)visit(k-1);
 if(k%w<w-1)visit(k+1);
 visit(k-w);visit(k+w);
}
const isolated=mask.reduce((a,v)=>a+(v===0),0);
const targets=[...V.routePoints(),...V.sidePaths().flat(),...V.overlookPath(),post.center,...motes.map(m=>m.mesh.position)];
for(const p of targets)if(mask[at(p.x,p.z)]!==2)throw Error('unreachable '+[p.x,p.z]);
console.log({count,isolated,targets:targets.length});
for(let i=0;i<mask.length&&isolated;i++)if(!mask[i])console.log('isolated',[(i%w-n)/2,(Math.floor(i/w)-n)/2]);
if(isolated)throw Error('Disconnected free samples: '+isolated);
