// Two side paths echo the pinecones and winter berry in the keepers' letters.
'use strict';
function makeKeepsakes(scene,tree,tr){
  const paths=Vale.sidePaths();
  const pose=new THREE.Object3D();
  const wood=new THREE.MeshLambertMaterial({color:0x814338});
  const gold=new THREE.MeshBasicMaterial({color:0xffdb88});
  const items=paths.map((points,i)=>{
    const center=points[12],g=new THREE.Group();
    g.position.copy(center);g.name=i?'moon-pass':'cone-grove';
    const dir=points[13].clone().sub(points[11]);
    g.rotation.y=Math.atan2(-dir.x,-dir.z);
    function foot(x,r,h){
      Vale.pillar(center.x+Math.cos(g.rotation.y)*x,center.z-Math.sin(g.rotation.y)*x,r,h);
    }
    scene.add(g);
    const ink=new THREE.MeshLambertMaterial({color:i?0x536793:0x317463,flatShading:true});
    const light=new THREE.MeshBasicMaterial({color:i?0xafffff:0xffb368});
    const stone=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.32),light,23);
    for(let j=1;j<24;j++){
      const p=points[j];
      pose.position.copy(p);pose.position.y+=.36;
      pose.scale.set(.82,1.25,.82);
      pose.updateMatrix();stone.setMatrixAt(j-1,pose.matrix);
    }
    scene.add(stone);
    function mesh(geometry,material,x,y,z,parent=g){
      const o=new THREE.Mesh(geometry,material);
      o.position.set(x,y,z);parent.add(o);return o;
    }
    if(i){
      // A broken crescent resting on two blue stone feet, open to the sky.
      for(const side of [-1,1]){
        mesh(new THREE.CylinderGeometry(.65,1.4,6,6),ink,side*5.5,2,0);
        foot(side*5.5,1.25,5);
      }
      mesh(new THREE.TorusGeometry(5.5,.68,6,32,Math.PI),ink,0,4.6,0);
      mesh(new THREE.TorusGeometry(4.85,.12,5,32,Math.PI),light,0,4.6,0);
      mesh(new THREE.CylinderGeometry(.05,.05,2,5),gold,0,8.3,0);
      mesh(new THREE.OctahedronGeometry(.92),gold,0,6.65,0);
      const bird=new THREE.Group();
      bird.name='winter-finch';
      bird.position.set(-3.48,2.55,1);
      g.add(bird);
      mesh(new THREE.CylinderGeometry(.12,.21,3.5,6),wood,-3.48,.35,1);
      mesh(new THREE.DodecahedronGeometry(.53),gold,0,0,0,bird).scale.x=1.38;
      mesh(new THREE.DodecahedronGeometry(.42),ink,.35,.41,0,bird);
      mesh(new THREE.OctahedronGeometry(.33),ink,-.2,.12,.38,bird).scale.x=1.8;
      mesh(new THREE.OctahedronGeometry(.22),gold,.78,.36,0,bird);
      mesh(new THREE.OctahedronGeometry(.17),new THREE.MeshBasicMaterial({color:0xff4646}),.92,.16,0,bird);
    }else{
      // An oversized pinecone lantern under a pair of sheltering cedar roofs.
      for(const side of [-1,1]){
        mesh(new THREE.CylinderGeometry(.38,.64,8,7),wood,side*4,3,0);
        foot(side*4,.62,7);
      }
      mesh(new THREE.BoxGeometry(10,.42,.55),wood,0,6.8,0);
      for(let j=0;j<3;j++)mesh(new THREE.ConeGeometry(5.9-j*1.36,3.5,8),ink,0,8.5+j*1.85,0);
      mesh(new THREE.OctahedronGeometry(1.42),light,0,5.45,0).scale.y=1.4;
      for(let j=0;j<3;j++)mesh(new THREE.ConeGeometry(.68+.24*j,.86,7),wood,0,4.3+j*.72,0).rotation.x=Math.PI;
    }
    const token=new THREE.Group();
    token.position.set(i?1.55:-1.55,4.5,2.65);tree.add(token);
    mesh(new THREE.CylinderGeometry(.033,.033,4,5),gold,0,2,0,token);
    const fruit=mesh(new THREE.DodecahedronGeometry(.51),new THREE.MeshBasicMaterial({color:i?0xff6460:0xffab4e}),0,0,0,token);
    if(!i)fruit.scale.y=1.6;
    mesh(new THREE.OctahedronGeometry(.35),ink,.25,i?.5:.8,0,token).scale.x=1.55;
    token.visible=false;
    return {points,center,token,g,light,found:false};
  });
  function restore(flags){
    items.forEach((item,i)=>{
      item.found=item.token.visible=!!flags?.[i];
      if(item.found)item.light.color.set(0xffefaa);
    });
  }
  function update(pos,t,low){
    for(const [i,item] of items.entries()){
      const distance=pos.distanceTo(item.center);
      item.g.visible=!low||distance<95;
      if(i&&distance<40){
        const bird=item.g.getObjectByName('winter-finch');
        bird.rotation.y=.26*Math.sin(2*t);
        bird.position.y=2.55+.09*Math.max(0,Math.sin(t*3));
      }
      if(!item.found&&distance<4.6){
        item.found=item.token.visible=true;
        item.light.color.set(0xffefaa);
        return i?tr('Moon Pass · A bird sent a berry to the Tree','月牙岭 · 小鸟给巨树捎了一颗红果'):
          tr('Pine shelter · A child sent a cone to the Tree','松果亭 · 孩子们给巨树送了一枚松果');
      }
    }
  }
  return {items,restore,update,flags:()=>items.map(o=>o.found)};
}
