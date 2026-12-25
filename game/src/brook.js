// A spring below the Great Tree, following a gentle grade into a reed pool.
'use strict';
const Brook = (() => {
  const center = z => 13 + 5*Math.sin(z*.094);
  const level = z => 5.61 - .027*z;
  const width = z => 3.6 + 4*Math.exp(-(((z-52)/8)**2));
  const bridge = {x:center(20),z:20};
  function distance(x,z) {
    const p=Math.max(-10,Math.min(52,z));
    return Math.hypot(x-center(p),z-p)-width(p);
  }
  function carve(x,z,h) {
    if(z < -34 || z > 78 || x < -16 || x > 46) return h;
    const d=distance(x,z);
    if(d>17)return h;
    const bank=level(z)+Math.max(-.93,Math.min(.47,d*.5));
    const u=Math.max(0,(d-3)/14);
    return bank+(h-bank)*u*u*(3-2*u);
  }
  function onBridge(x,z) {
    return Math.abs(x-bridge.x)<=7.5 && Math.abs(z-bridge.z)<1.65;
  }
  function deck(x) {
    return level(20)+.96-.007*(x-bridge.x)**2;
  }
  function surface(x,z,h) {
    if(onBridge(x,z)) return Math.max(h,deck(x));
    if(distance(x,z)<1) return Math.max(h,level(z)-.24);
    return h;
  }
  function build(scene) {
    const verts=[],faces=[];
    for(let i=0;i<=90;i++){
      const z=i-20;
      const x=center(Math.max(-10,Math.min(z,52)));
      const w=width(Math.max(-10,Math.min(z,52)))+2.7;
      verts.push(x-w,level(z),z,x+w,level(z),z);
      const k=i*2;
      if(i)faces.push(k-2,k,k-1,k,k+1,k-1);
    }
    const surface=new THREE.BufferGeometry();
    surface.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    surface.setIndex(faces);surface.computeVertexNormals();
    scene.add(new THREE.Mesh(surface,new THREE.MeshPhongMaterial({
      color:0x4cabb1, specular:0xffdaa6, transparent:true, opacity:.86, shininess:50
    })));
    const boards=new THREE.InstancedMesh(new THREE.BoxGeometry(.69,.19,3.3),
      new THREE.MeshLambertMaterial({color:0xaa7050}),21);
    const m=new THREE.Matrix4();
    for(let i=0;i<21;i++){
      const x=bridge.x+(i-10)*.72;
      m.makeRotationZ(-.014*(x-bridge.x)).setPosition(x,deck(x)-.095,bridge.z);
      boards.setMatrixAt(i,m);
    }
    scene.add(boards);
    const wood=new THREE.MeshLambertMaterial({color:0x72422e});
    const amber=new THREE.MeshBasicMaterial({color:0xffc16e});
    for(const side of [-1,1])for(const end of [-1,1]){
      const x=bridge.x+end*5.6,z=bridge.z+side*1.66;
      const post=new THREE.Mesh(new THREE.BoxGeometry(.22,2.4,.22),wood);
      post.position.set(x,deck(x),z);scene.add(post);
      const bulb=new THREE.Mesh(new THREE.OctahedronGeometry(.29),amber);
      bulb.position.y=1.45;post.add(bulb);
    }
    const glints=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),
      new THREE.MeshBasicMaterial({color:0xbaf4e4,transparent:true,opacity:.68}),100);
    glints.frustumCulled=false;scene.add(glints);
    return t=>{
      for(let i=0;i<100;i++){
        const z=(i*17.69+t*.92)%62-10;
        const x=center(z)+Math.sin(i*4.7)*(width(z)-1.2);
        const s=.2+.15*Math.sin(t*2+i);
        m.makeScale(s,.016,.055).setPosition(x,level(z)+.024,z);
        glints.setMatrixAt(i,m);
      }
      glints.instanceMatrix.needsUpdate=true;
    };
  }
  return {distance,carve,build,surface,bridge,deck,center,level};
})();
