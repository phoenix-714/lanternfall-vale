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
    const verts=[],faces=[],colors=[];
    for(let i=0;i<=90;i++){
      const z=i-20;
      const x=center(Math.max(-10,Math.min(z,52)));
      const w=width(Math.max(-10,Math.min(z,52)))+2.7;
      // A turquoise shallows strip blends into the deeper current.
      for(let j=0;j<=12;j++){
        const u=j/6-1;
        verts.push(x+w*u,level(z),z);
        const c=new THREE.Color(0x316b93).lerp(new THREE.Color(0x78e5cf),
          THREE.MathUtils.smoothstep(Math.abs(u+.09*Math.sin(z*.5)),.04,.74));
        colors.push(c.r,c.g,c.b);
        const k=i*13+j;
        if(i&&j)faces.push(k-14,k-1,k-13,k-1,k,k-13);
      }
    }
    const surface=new THREE.BufferGeometry();
    surface.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    surface.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    surface.setIndex(faces);surface.computeVertexNormals();
    scene.add(new THREE.Mesh(surface,new THREE.MeshPhongMaterial({
      vertexColors:true, specular:0xffddbe, transparent:true, opacity:.88, shininess:105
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
    const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),
      new THREE.MeshLambertMaterial({flatShading:true}),160);
    const leaves=new THREE.InstancedMesh(new THREE.ConeGeometry(.12,1,4),
      new THREE.MeshLambertMaterial({flatShading:true}),800);
    const stem=new THREE.Object3D();
    let nr=0,nl=0;
    for(let j=0;j<160;j++){
      const z=-8+j*.39,side=j%2?1:-1;
      if(Math.abs(z-bridge.z)<3.1)continue;
      const x=center(z)+side*(width(z)+.39+.73*Math.sin(j*7.4));
      const y=Vale.heightAt(x,z),k=.36+.25*Math.sin(4.84*j);
      m.makeScale(k*1.4,k*.79,k).setPosition(x,y,z);
      rocks.setMatrixAt(nr,m);
      rocks.setColorAt(nr++,new THREE.Color(j%3?0x808096:0xceb695));
      for(let n=0;n<5;n++){
        const xx=x+side*(.45+.6*Math.cos(j)),zz=z+.54*Math.sin(n);
        const h=.75+.54*Math.cos(n*1.4+j);
        stem.position.set(xx,Vale.heightAt(xx,zz)+h*.33,zz);
        stem.rotation.set(.31*Math.sin(n),j,.44*Math.cos(n));
        stem.scale.set(1,h,1);stem.updateMatrix();
        leaves.setMatrixAt(nl,stem.matrix);
        leaves.setColorAt(nl++,new THREE.Color([0x569472,0x8cbd89,0xc4c572,0x5fada1,0xe1aa74][n]));
      }
    }
    rocks.count=nr;leaves.count=nl;
    scene.add(rocks,leaves);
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
    return (t,pos,low)=>{
      const close=Math.hypot(pos.x-13,pos.z-20)<(low?65:115);
      glints.visible=leaves.visible=rocks.visible=close;
      if(!close)return;
      for(let i=0;i<100;i++){
        const z=(i*17.69+t*.92)%62-10;
        const x=center(z)+Math.sin(i*4.7)*(width(z)-1.2);
        const s=.2+.15*Math.sin(t*2+i);
        m.makeScale(s*2.3,.016,.046).setPosition(x,level(z)+.024,z);
        glints.setMatrixAt(i,m);
      }
      glints.instanceMatrix.needsUpdate=true;
    };
  }
  return {distance,carve,build,surface,bridge,deck,center,level};
})();
