// Hand-shaped layers of fading hills, lantern halos and a meadow of firebells.
'use strict';
const Dusk = (() => {
  function radial() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(48,48,0,48,48,48);
    for (const [p,a] of [[0,1],[.15,.77],[.4,.33],[.7,.08],[1,0]]) {
      gradient.addColorStop(p, 'rgba(255,255,255,' + a + ')');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,96,96);
    return new THREE.CanvasTexture(canvas);
  }
  const soft = radial();
  function halo(parent, size, color, y=0) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map:soft, color, transparent:true, depthWrite:false,
      blending:THREE.AdditiveBlending, opacity:.65
    }));
    glow.position.y = y;
    glow.scale.setScalar(size);
    parent.add(glow);
    return glow;
  }

  function horizon(scene) {
    // Closed ridge strips. A few low passes leave the setting sun unobscured.
    for (let layer=0; layer<3; layer++) {
      const pos=[], colors=[], triangles=[];
      const r=555-layer*113;
      const top=new THREE.Color([0xe8b3af,0xb79bb1,0x827fa3][layer]);
      const base=new THREE.Color([0xffcfb3,0xdec0c0,0xb2a5be][layer]);
      for(let i=0;i<=180;i++){
        const a=i*Math.PI/90;
        const h=(.13+.045*Math.sin(5*a+layer)+.037*Math.cos(11*a-layer)
          +.016*Math.sin(27*a+layer)+.008*Math.sin(53*a))*(1-layer*.24);
        const y=r*h*(1-.8*Math.pow(Math.max(0,Math.cos(a-2.51)),8));
        const x=r*Math.cos(a),z=r*Math.sin(a);
        pos.push(x,-24,z,x,y,z);
        colors.push(base.r,base.g,base.b,top.r,top.g,top.b);
        const k=i*2;
        if(i)triangles.push(k-2,k-1,k,k,k-1,k+1);
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      g.setIndex(triangles);
      scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({
        vertexColors:true,side:THREE.DoubleSide,fog:false,toneMapped:false
      })));
    }
  }

  function build(scene, courier, towers, motes, tree) {
    horizon(scene);
    const bloom=makeBloom(scene,towers,soft);
    const cottages=scene.children.filter(o=>o.name==='cottage');
    const dark=new THREE.Color(0x61597b), warm=new THREE.Color(0xffc060);
    const hearths=cottages.map((house,i)=>{
      const glow=halo(house,6,0xffad4a,2);
      glow.position.set(0,2,2.75);
      return {glass:house.userData.glass,glow,stage:i%5,amount:0};
    });
    const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.1,2.5),
      new THREE.MeshBasicMaterial({map:soft,transparent:true,color:0x271b42,opacity:.66,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;
    scene.add(shadow);
    const wake=new THREE.Group();
    wake.name='wake';scene.add(wake);
    const foam=new THREE.RingGeometry(.965,1,28);
    for(let i=0;i<4;i++){
      const ring=new THREE.Mesh(foam,new THREE.MeshBasicMaterial({
        color:0xd2fff1,transparent:true,depthWrite:false,side:THREE.DoubleSide
      }));
      ring.rotation.x=-Math.PI/2;
      ring.userData.age=2;
      ring.renderOrder=3;
      wake.add(ring);
    }
    let nextRipple=0,wakeClock=0;
    const lantern=halo(courier.lanternLight,1.35,0xffae49);
    const beacons=towers.map(o=>halo(o.group,15,0xffb35d,o.topY-o.group.position.y));
    motes.forEach(o=>halo(o.mesh,3.6,0xffb843));
    const heart=halo(tree,26,0xffac5d,13);
    const flowers=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.14),
      new THREE.MeshBasicMaterial({color:0xffdd94}),420);
    const m=new THREE.Matrix4();
    for(let i=0;i<420;i++){
      const a=i*2.39996,r=4+Math.sqrt(i/420)*17;
      const x=Math.sin(a)*r+Vale.GREAT_TREE.x,z=Math.cos(a)*r+Vale.GREAT_TREE.z;
      m.makeScale(.7,1.6,.7);
      m.setPosition(x,Vale.heightAt(x,z)+.28,z);
      flowers.setMatrixAt(i,m);
    }
    flowers.computeBoundingSphere();
    scene.add(flowers);
    const snow=new THREE.BufferGeometry();
    const flakes=new THREE.BufferAttribute(new Float32Array(420*3),3);
    snow.setAttribute('position',flakes);
    const drift=new THREE.Points(snow,new THREE.PointsMaterial({
      color:0xfffaff, size:.12, transparent:true, depthWrite:false, map:soft
    }));
    drift.frustumCulled=false;
    drift.name='snowfall';
    scene.add(drift);
    const wave=new THREE.Mesh(new THREE.RingGeometry(.93,1,64),
      new THREE.MeshBasicMaterial({transparent:true,color:0xffda81,depthWrite:false,side:THREE.DoubleSide}));
    wave.rotation.x=-Math.PI/2; scene.add(wave);
    // The courier's last delivery releases paper lanterns from the tree.
    const lanternCount=48;
    const paper=new THREE.InstancedMesh(new THREE.CylinderGeometry(.32,.26,.76,6),
      new THREE.MeshBasicMaterial({color:0xffdf9c}),lanternCount);
    const caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.29,.15,6),
      new THREE.MeshBasicMaterial({color:0xd56e4c}),lanternCount);
    scene.add(paper,caps);
    paper.frustumCulled=caps.frustumCulled=false;
    const crown=halo(courier.root,1.8,0xffe3ab,2.48);
    let last=0,age=10,release=0;
    return (pos,ground,t,dt,stars,lit,delivered,wet,surface,pace,calm,low)=>{
      bloom(pos,dt,t,calm,low);
      wakeClock-=dt;
      if(!calm && wet && wakeClock<=0) {
        const ring=wake.children[nextRipple];
        ring.userData.age=0;
        ring.position.set(pos.x,surface+.055,pos.z);
        wakeClock=pace>.05?.21:.8;
        nextRipple=(nextRipple+1)%4;
      }
      for(const home of hearths){
        const goal=lit>home.stage?1:.06;
        home.amount+=(goal-home.amount)*(calm?1:1-Math.exp(-dt*2));
        home.glass.color.copy(dark).lerp(warm,home.amount);
        home.glow.material.opacity=.43*home.amount;
      }
      shadow.visible=!wet;
      for(const ring of wake.children){
        const age=ring.userData.age+=dt;
        ring.visible=age<.84;
        if(!ring.visible)continue;
        ring.scale.setScalar(.32+age*1.48);
        ring.material.opacity=.78*(1-age/.84);
      }
      const cold=Vale.snowAt(pos.x,pos.z);
      drift.visible=!calm && cold>.005;
      if(drift.visible){
        drift.material.opacity=cold;
        for(let i=0;i<Math.min(flakes.count,snow.drawRange.count);i++){
          // Wrap a world-aligned volume so snow does not follow the player.
          const dx=(i*13.117+Math.sin(t*.6+i)*1.8-pos.x+2048)%32-16;
          const dz=(i*5.218+Math.sin(t*.75+i*7)-pos.z+2048)%32-16;
          const dy=((i*9.447-t*(1+i%7*.13)-pos.y)%18+18)%18-4;
          flakes.setXYZ(i,pos.x+dx,pos.y+dy,pos.z+dz);
        }
        flakes.needsUpdate=true;
      }
      crown.visible=stars===30;
      crown.material.opacity=.36+.1*Math.sin(2*t);
      paper.visible=caps.visible=delivered;
      if(delivered){
        release=calm?12:release+dt;
        const n=Math.min(lanternCount,5+Math.floor(release*5));
        paper.count=caps.count=n;
        for(let i=0;i<n;i++){
          const f=((release+i*3.71)%26)/26;
          const a=i*2.4+f*1.8;
          const r=7+(i%5)+f*12;
          const x=tree.position.x+Math.cos(a)*r;
          const z=tree.position.z+Math.sin(a)*r;
          const y=tree.position.y+2+f*43;
          const scale=Math.min(1,15*f,10*(1-f));
          m.makeScale(scale,scale,scale).setPosition(x,y,z);
          paper.setMatrixAt(i,m);
          m.setPosition(x,y+.36*scale,z);caps.setMatrixAt(i,m);
        }
        paper.instanceMatrix.needsUpdate=caps.instanceMatrix.needsUpdate=true;
      }
      shadow.position.set(pos.x,ground+.085,pos.z);
      shadow.material.opacity=.63/(1+Math.max(0,pos.y-ground));
      lantern.scale.setScalar(1.25+stars*.062+.08*Math.sin(5*t));
      heart.material.opacity=.12+.08*lit+.008*stars;
      flowers.count=lit*72+stars*2;
      for(let i=0;i<beacons.length;i++){
        beacons[i].visible=towers[i].lit;
        beacons[i].material.opacity=.68+.11*Math.sin(2*t+i);
      }
      if(last!==lit){
        age=0;last=lit;wave.position.set(pos.x,ground+.17,pos.z);
      }
      age+=dt;wave.visible=!calm && age<1.6;
      wave.scale.setScalar(.5+age*8);
      wave.material.opacity=Math.max(0,.85-age*.54);
    };
  }
  return {build,soft};
})();
