// The abandoned post on the northern shelf. Five stones echo the beacons.
'use strict';
function buildOverlook(scene,towers){
  const group=new THREE.Group();
  group.name='wind-post';
  scene.add(group);
  const rock=new THREE.MeshLambertMaterial({color:0x727394,flatShading:true});
  const ice=new THREE.MeshLambertMaterial({color:0xe1eaff});
  const copper=new THREE.MeshLambertMaterial({color:0xbd7344});
  const radiance=new THREE.MeshBasicMaterial({color:0xffdb82});
  function add(geo,mat,x,y,z,parent=group){
    const obj=new THREE.Mesh(geo,mat);
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const lamps=[];
  for(const [i,[x,z,h]] of [[-65,-156,6.8],[-63,-159,3.6],[-55,-159,4.8],[-53,-156,7.6],[-52,-153,2.6]].entries()){
    const y=Vale.heightAt(x,z);
    Vale.pillar(x,z,.95,h+.45);
    add(new THREE.CylinderGeometry(.66,1,h+1,7),rock,x,y+h/2-.5,z);
    add(new THREE.CylinderGeometry(.94,1.04,.45,7),ice,x,y+h,z);
    add(new THREE.CylinderGeometry(.81,.84,.28,7),copper,x,y+h-.61,z);
    const star=add(new THREE.OctahedronGeometry(.58),radiance,x,y+h+1,z);
    star.scale.y=1.65;
    lamps.push({star,base:star.position.y,tower:towers[Vale.ROUTE_ORDER[i+1]]});
  }
  // Weathered remnants of a brass orrery frame the sea without blocking the path.
  const y=Vale.heightAt(-59,-158);
  for(const side of [-1,1]){
    const foot=-59+side*5.65;
    const base=Vale.heightAt(foot,-158);
    const height=y+2.18-base;
    add(new THREE.CylinderGeometry(.64,.93,height+.4,7),rock,foot,base+(height-.4)/2,-158);
    add(new THREE.CylinderGeometry(.78,.78,.25,7),copper,foot,y+2.16,-158);
    Vale.pillar(foot,-158,.8,height);
    const arc=add(new THREE.TorusGeometry(5.8,.23,6,32,1.24),copper,-59,y+1.65,-158);
    arc.rotation.z=side===1?.04:Math.PI-1.28;
    const trim=add(new THREE.TorusGeometry(5.32,.06,5,26,1.02),radiance,-59,y+1.65,-158);
    trim.rotation.z=side===1?.1:Math.PI-1.12;
  }
  const path=Vale.overlookPath();
  const slab=new THREE.InstancedMesh(new THREE.CylinderGeometry(.69,.73,.23,6),rock,path.length);
  const matrix=new THREE.Matrix4();
  path.forEach((p,i)=>{
    matrix.makeRotationY(i*.83).setPosition(p.x,p.y+.02,p.z);
    slab.setMatrixAt(i,matrix);
  });
  group.add(slab);
  // Two banks of distant clouds beyond the playable coast, shaded from below.
  const billow=new THREE.IcosahedronGeometry(1,1);
  const v=billow.attributes.position, hues=[];
  for(let i=0;i<v.count;i++){
    const c=new THREE.Color(0x908eba).lerp(new THREE.Color(0xffdfd5),(1+v.getY(i))*.5);
    hues.push(c.r,c.g,c.b);
  }
  billow.setAttribute('color',new THREE.Float32BufferAttribute(hues,3));
  const clouds=new THREE.InstancedMesh(billow,new THREE.MeshBasicMaterial({vertexColors:true}),112);
  for(let i=0;i<112;i++){
    const x=-315+i%56*11, z=-244-54*Math.floor(i/56)+13*Math.sin(i*5);
    matrix.makeScale(19+7*Math.sin(i*9),7+3*Math.cos(i*4),18);
    matrix.setPosition(x,6+4*Math.cos(i*.42)+3*Math.sin(i*5)+7*Math.floor(i/56),z);
    clouds.setMatrixAt(i,matrix);
  }
  clouds.name='cloudbank';scene.add(clouds);
  let reading=false;
  return (pos,t,low)=>{
    const arrival=Math.hypot(pos.x+59,pos.z+154)<5;
    const first=arrival&&!reading;
    reading=arrival;
    group.visible=Math.hypot(pos.x+59,pos.z+154)<(low?75:135);
    clouds.visible=pos.z<75;
    clouds.count=low?56:112;
    clouds.position.x=Math.sin(t*.026)*8;
    if(group.visible)for(const {tower,star,base} of lamps){
      star.visible=tower.lit;
      star.position.y=base+.18*Math.sin(t*1.4+base);
      star.rotation.y=t*.42;
    }
    return first;
  };
}
