// The old sorting court. Both the bridge and the upstream lane remain open.
'use strict';
function buildPosthouse(scene,tree){
  const center=new THREE.Vector3(-8,Vale.heightAt(-8,20),20);
  const house=new THREE.Group();house.name='lost-post';
  scene.add(house);
  const stone=new THREE.MeshLambertMaterial({color:0x847590,flatShading:true});
  const cap=new THREE.MeshLambertMaterial({color:0xbab0a2,flatShading:true});
  const timber=new THREE.MeshLambertMaterial({color:0x874b3a});
  const seal=new THREE.MeshBasicMaterial({color:0xffc376});
  const moss=new THREE.MeshLambertMaterial({color:0x6d9967,flatShading:true});
  function add(geometry,material,x,y,z,parent=house){
    const obj=new THREE.Mesh(geometry,material);obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const y=center.y;
  for(const [x,z,h] of [[-12,16,7],[-12,24,7],[-4,24,4],[-4,16,2.7],[-1,24,1.8]]){
    const ground=Vale.heightAt(x,z);
    Vale.pillar(x,z,.92,h+.4);
    add(new THREE.CylinderGeometry(.63,.94,h+1,7),stone,x,ground+(h-1)/2,z);
    add(box(1.83,.45,1.83),cap,x,ground+h,z);
    for(let j=0;j<3;j++){
      const vine=add(new THREE.IcosahedronGeometry(.61,0),moss,x+.49*Math.sin(j*4),ground+h+.15,z+.51*Math.cos(j*4));
      vine.scale.y=.6;
    }
  }
  const arch=add(new THREE.TorusGeometry(4,.57,6,20,Math.PI),stone,-12,y+6.65,20);
  arch.rotation.y=Math.PI/2;
  const rim=add(new THREE.TorusGeometry(3.4,.085,5,20,Math.PI),seal,-11.98,y+6.65,20);
  rim.rotation.y=Math.PI/2;
  // The old mailbox faces east.
  const bx=-11,bz=20;
  Vale.pillar(bx,bz,1.17,3.55);
  add(box(1.8,1.36,2.5),stone,bx,y+.55,bz);
  add(box(1.37,1.87,2.07),timber,bx,y+2.06,bz);
  add(box(1.73,.23,2.45),cap,bx,y+3.03,bz);
  add(box(.1,.18,1.29),seal,bx+.72,y+2.46,bz);
  const stamp=add(new THREE.OctahedronGeometry(.4),seal,bx+.7,y+1.79,bz);
  const paper=new THREE.MeshBasicMaterial({color:0xffedca});
  const letters=new THREE.InstancedMesh(box(.64,.43,.06),paper,27);
  letters.name='rescued-letters';
  letters.frustumCulled=false;scene.add(letters);
  const pose=new THREE.Object3D();
  const ribbon=add(box(1.15,.72,.11),paper,0,3.8,3.12,tree);
  const wax=add(new THREE.OctahedronGeometry(.19),timber,0,3.8,3.22,tree);
  const stones=new THREE.InstancedMesh(new THREE.CylinderGeometry(.56,.63,.17,6),cap,17);
  for(let i=0;i<17;i++){
    const x=i<9?8-i*1.84:-8+Math.sin(i)*.45,z=i<9?20+.4*Math.cos(i):20-(i-8)*1.83;
    pose.position.set(x,Vale.heightAt(x,z)+.03,z);
    pose.rotation.y=i;pose.updateMatrix();stones.setMatrixAt(i,pose.matrix);
  }
  house.add(stones);
  let found=false,age=0;
  function update(pos,dt,t,calm,low){
    house.visible=pos.distanceTo(center)<(low?55:96);
    stamp.rotation.y=t;
    if(found)age=calm?10:Math.min(10,age+dt);
    ribbon.visible=wax.visible=age>=6;
    letters.visible=found&&age<10;
    if(!letters.visible)return;
    for(let i=0;i<27;i++){
      const u=THREE.MathUtils.clamp((age-i*.14)/6,0,1);
      const a=i*3.7+u*5,r=3*Math.sin(Math.PI*u);
      pose.position.set(-10*(1-u)+r*Math.cos(a),y+2.5+9*Math.sin(Math.PI*u)-u*1.6,20-35*u+r*Math.sin(a));
      pose.rotation.set(.4*Math.sin(a),a,.45*Math.cos(a));
      pose.scale.setScalar(Math.sin(Math.PI*u)**.4);pose.updateMatrix();letters.setMatrixAt(i,pose.matrix);
    }
    letters.instanceMatrix.needsUpdate=true;
  }
  return {center,update,get found(){return found;},restore:value=>{found=value===true;age=found?10:0;},
    near:pos=>!found&&Math.hypot(pos.x-bx,pos.z-bz)<4.7&&Math.abs(pos.y-y)<3,
    release:()=>{found=true;}};
}
