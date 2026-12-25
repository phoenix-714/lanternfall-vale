// Batch the sill gardens, blossoming woodland edges and hanging ivy by material.
'use strict';
function plantGardens(scene){
  const leaves=[],timber=[],petals=[];
  const pose=new THREE.Object3D();
  function plant(list,x,y,z,w,h,d,color,parent=null,lean=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,d);
    pose.rotation.set(0,0,lean);pose.updateMatrix();
    const mat=pose.matrix.clone();
    if(parent)mat.premultiply(parent.matrix);
    list.push([mat,color]);
  }
  function batch(data,geometry,name){
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({flatShading:true}),data.length);
    data.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(c));});
    mesh.name=name;scene.add(mesh);return mesh;
  }
  const houses=scene.children.filter(o=>o.name==='cottage');
  for(const home of houses){
    home.updateMatrix();
    for(const s of [-1,1]){
      plant(timber,s*3.15,1.14,0,.38,.28,1.83,0x914c3b,home);
      plant(timber,s*3.12,2.94,0,.65,.13,2.04,0x764036,home,-s*.24);
      for(let j=0;j<8;j++){
        const z=(j-3.5)*.214;
        plant(leaves,s*3.26,1.32,z,.2,.19,.21,j%2?0x397961:0x70ae63,home);
        plant(petals,s*3.36,1.46+.08*Math.sin(j*2),z,.115,.13,.12,j%3?0xffbb6c:0xff8390,home);
      }
      plant(timber,s*1.73,1.2,2.65,1.18,.29,.36,0x9a573f,home);
      for(let j=0;j<4;j++){
        plant(leaves,s*1.73-.44+j*.29,1.36,2.7,.23,.19,.19,0x4c966b,home);
        plant(petals,s*1.73-.44+j*.29,1.54,2.77,.13,.13,.13,0xffae88,home);
      }
    }
  }
  // Use existing trunks so the new canopy does not change any collision footprints.
  const pines=scene.getObjectByName('pine-crowns');
  const m=new THREE.Matrix4(),at=new THREE.Vector3(),size=new THREE.Vector3(),q=new THREE.Quaternion();
  let keep=0;
  const shade=new THREE.Color();
  for(let i=0;i<pines.count;i++){
    pines.getMatrixAt(i,m);m.decompose(at,q,size);
    const {x,y,z}=at;
    if(y>17||z< -75||i%3!==0||Math.hypot(x,z+18)<29){
      pines.getColorAt(i,shade);
      pines.setMatrixAt(keep,m);pines.setColorAt(keep++,shade);
      continue;
    }
    const scale=size.x;

    plant(timber,x,y+1.96*scale,z,.43*scale,4.3*scale,.43*scale,0x654336);
    for(let j=0;j<5;j++){
      const a=j*2.4+i;
      const r=j?1.44*scale:0;
      const variant=z>45||x< -72;
      const color=(variant?[0xe8a879,0xd68c69,0xffc783]:[0x9bb866,0x76ad7a,0x508e76])[j%3];
      plant(leaves,x+Math.sin(a)*r,y+(j?4.2+.44*Math.sin(a):5.83)*scale,z+Math.cos(a)*r,
        1.86*scale,1.62*scale,1.75*scale,color,null,.28*Math.sin(a));
    }
  }
  pines.count=keep;
  pines.instanceMatrix.needsUpdate=pines.instanceColor.needsUpdate=true;
  for(const [x,z,h] of [[-12,16,7],[-12,24,7],[-4,24,4],[-4,16,2.7],[-1,24,1.8]]){
    const y=Vale.heightAt(x,z)+h;
    for(let j=0;j<5;j++)for(let k=0;k<3+j%3;k++){
      const a=j*1.24;
      plant(leaves,x+.85*Math.cos(a),y+.25-k*.38,z+.85*Math.sin(a),.25,.43,.25,
        k%2?0x497d62:0x82a965,null,.5*Math.cos(k+j));
    }
  }
  const crown=new THREE.IcosahedronGeometry(1,0);
  const simple=new THREE.OctahedronGeometry(1.2);
  const orchard=batch(leaves,crown,'orchard');
  orchard.setDetail=low=>{orchard.geometry=low?simple:crown;};
  batch(timber,new THREE.BoxGeometry(),'garden-wood');
  batch(petals,new THREE.IcosahedronGeometry(1,0),'sill-flowers');
}
