// Silhouettes and moving landmarks, built from original procedural geometry.
'use strict';
function dressBeacons(scene,towers){
  const copper=new THREE.MeshLambertMaterial({color:0xac5f37,flatShading:true});
  const eaves=new THREE.MeshLambertMaterial({color:0x34354f,flatShading:true});
  const cream=new THREE.MeshLambertMaterial({color:0xffdfa2,side:THREE.DoubleSide});
  const glass=new THREE.MeshBasicMaterial({color:0xffdf98});
  function add(parent,geometry,material,x,y,z){
    const part=new THREE.Mesh(geometry,material);
    part.position.set(x,y,z);parent.add(part);return part;
  }
  const trims=towers.map((tower,i)=>{
    const g=new THREE.Group();tower.group.add(g);
    const color=new THREE.MeshLambertMaterial({color:tower.spot.color,side:THREE.DoubleSide});
    const rim=(r,y,mat)=>{
      const ring=add(g,new THREE.TorusGeometry(r,.085,5,24),mat,0,y,0);
      ring.rotation.x=Math.PI/2;return ring;
    };
    rim(2.4,.56,copper);
    if(i===0){
      // Triangular signal flags flutter between two collars.
      rim(2.28,5.6,copper);
      const shapes=[];
      for(let j=0;j<18;j++){
        const a=j*Math.PI/9;
        for(const [offset,y,r] of [[-.15,5.6,2.28],[.15,5.6,2.28],[0,4.66,2.51]])
          shapes.push(r*Math.sin(a+offset),y,r*Math.cos(a+offset));
      }
      const cloth=new THREE.BufferGeometry();
      cloth.setAttribute('position',new THREE.Float32BufferAttribute(shapes,3));cloth.computeVertexNormals();
      add(g,cloth,cream,0,0,0);
      const mast=add(g,new THREE.CylinderGeometry(.05,.09,3,6),copper,0,20.3,0);
      add(mast,new THREE.BoxGeometry(1.9,.76,.07),color,.95,1.08,0);
      return {g,mast,cloth};
    }
    if(i===1){
      // A slowly turning cloth wind wheel over the eastern cliff.
      const wheel=new THREE.Group();wheel.position.set(0,10.9,2.39);g.add(wheel);
      for(let j=0;j<6;j++){
        const spoke=new THREE.Group();spoke.rotation.z=j*Math.PI/3;wheel.add(spoke);
        add(spoke,new THREE.BoxGeometry(.12,5.4,.14),copper,0,2.7,0);
        add(spoke,new THREE.BoxGeometry(.84,3.15,.08),cream,.43,3.59,.06);
        add(spoke,new THREE.BoxGeometry(.89,.44,.11),color,.43,4.7,.08);
      }
      add(wheel,new THREE.CylinderGeometry(.61,.61,1.5,12),eaves,0,0,-.33).rotation.x=Math.PI/2;
      add(wheel,new THREE.OctahedronGeometry(.51),glass,0,0,.49);
      return {g,wheel};
    }
    if(i===2){
      for(const [y,r] of [[4.45,3.3],[10.1,2.82],[16,2.68]]){
        add(g,new THREE.CylinderGeometry(r-1.26,r,1.17,8),color,0,y,0);
        add(g,new THREE.CylinderGeometry(r,r,.18,8),eaves,0,y-.59,0);
        for(let j=0;j<4;j++){
          const angle=j*Math.PI/2;
          add(g,new THREE.OctahedronGeometry(.23),tower.lampMat,(r-.22)*Math.cos(angle),y-1.04,(r-.22)*Math.sin(angle)).scale.y=1.62;
        }
      }
    }
    if(i===3){
      const crystals=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
        new THREE.MeshLambertMaterial({color:0xa7dbff,flatShading:true}),32);
      const pose=new THREE.Object3D();
      for(let j=0;j<32;j++){
        const angle=j*Math.PI/8,r=j<16?2.34:1.84;
        pose.position.set(r*Math.sin(angle),j<16?4.76:14.91,r*Math.cos(angle));
        pose.scale.set(.29,j%2?1.34:.71,.29);
        pose.rotation.set(.23,angle,0,'YXZ');pose.updateMatrix();
        crystals.setMatrixAt(j,pose.matrix);
      }
      g.add(crystals);rim(2.42,4.32,cream);
    }
    if(i===4){
      const orbit=add(g,new THREE.TorusGeometry(3.32,.12,6,48),copper,0,16.7,0);
      orbit.rotation.x=.25;
      const pole=add(g,new THREE.OctahedronGeometry(.72),glass,0,21,0);
      pole.scale.y=1.95;
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        add(orbit,new THREE.OctahedronGeometry(.29),glass,3.32*Math.cos(a),3.32*Math.sin(a),0);
      }
      rim(2.18,6.5,copper);rim(2.22,6.22,glass);
      return {g,orbit};
    }
    return {g};
  });
  // Coast birds share one animated mesh, with mirrored wings.
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,.27,0,0,-.23,-1,.33,-.38,0,0,-.23,0,0,.27,1,.33,-.38
  ],3));
  const flock=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:0xffe9bf,side:THREE.DoubleSide}),13);
  const pose=new THREE.Object3D();
  flock.frustumCulled=false;scene.add(flock);
  return (t,pos,low)=>{
    for(const [i,{g,wheel,orbit,cloth,mast}] of trims.entries()){
      const d=Math.hypot(towers[i].spot.x-pos.x,towers[i].spot.z-pos.z);
      g.visible=d<(low?96:176);
      if(!g.visible)continue;
      if(wheel)wheel.rotation.z=t*.28;
      if(orbit)orbit.rotation.z=t*.095;
      if(mast){
        mast.rotation.y=.48*Math.sin(t*.84);
        const p=cloth.attributes.position;
        for(let j=2;j<p.count;j+=3)p.setY(j,4.66+.13*Math.sin(j+t*3.6));
        p.needsUpdate=true;
      }
    }
    flock.visible=trims[0].g.visible&&!low;
    if(!flock.visible)return;
    for(let j=0;j<flock.count;j++){
      const a=t*.24+j*.46,r=17+5*Math.sin(j*2.25);
      pose.position.set(-132+r*Math.cos(a),14+Math.sin(a*2+j)*3+j*.54,55+r*Math.sin(a));
      pose.rotation.set(0,-a,.21*Math.sin(a*2));
      pose.updateMatrix();flock.setMatrixAt(j,pose.matrix);
    }
    geo.attributes.position.setY(2,.56*Math.sin(t*4.2));
    geo.attributes.position.setY(5,.56*Math.sin(t*4.2));
    geo.attributes.position.needsUpdate=true;flock.instanceMatrix.needsUpdate=true;
  };
}
