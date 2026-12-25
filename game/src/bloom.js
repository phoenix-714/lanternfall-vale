// Each tower remembers its own season. Plant in radius order for a travelling bloom.
'use strict';
function makeBloom(scene,towers,soft){
  const petal=[],tints=[];
  function point(a,r,y,tint){
    petal.push(Math.cos(a)*r,y,Math.sin(a)*r);
    tints.push(tint,tint,tint);
  }
  for(let k=0;k<5;k++){
    const a=k*Math.PI*2/5;
    point(a,0,0,1);point(a+.6,.17,.04,.68);point(a,.31,.15,1);
    point(a,0,0,1);point(a,.31,.15,1);point(a-.6,.17,.04,.82);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(petal,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  const mat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const pose=new THREE.Object3D();
  const colors=[0xff8797,0xffb354,0x79edbc,0x82c8ff,0xcd96ff];
  const beds=towers.map(({spot},i)=>{
    const count=470, flowers=new THREE.InstancedMesh(geo,mat,count);
    flowers.name='bloom-'+i;
    const sparks=new THREE.BufferGeometry(), coords=[];
    for(let j=0;j<count;j++){
      const angle=j*2.39996;
      const r=3+Math.sqrt(j/count)*(12+3*Math.sin(angle*4+i)+1.8*Math.cos(angle*7));
      const x=spot.x+r*Math.cos(angle),z=spot.z+r*Math.sin(angle),y=Vale.heightAt(x,z);
      const k=.62+.48*Math.sin(j*3.7)**2;
      pose.position.set(x,y+.17,z);
      pose.rotation.set(.45*Math.sin(j),angle,.31*Math.cos(j*.7));
      pose.scale.setScalar(k);
      pose.updateMatrix();
      flowers.setMatrixAt(j,pose.matrix);
      flowers.setColorAt(j,new THREE.Color(j%5?colors[i]:0xffe2a0));
      if(j%6===0)coords.push(x,y+.7+1.9*Math.cos(j)**2,z);
    }
    sparks.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    const glints=new THREE.Points(sparks,new THREE.PointsMaterial({map:soft,size:.72,color:0xffd783,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
    scene.add(flowers,glints);
    flowers.computeBoundingSphere();
    flowers.count=0;
    return {flowers,glints,count,age:0};
  });
  return (pos,dt,t,calm,low)=>{
    beds.forEach((bed,i)=>{
      const {flowers,glints,count}=bed;
      const {lit,spot}=towers[i];
      if(lit)bed.age=calm?1:Math.min(1,bed.age+dt*.58);
      const near=Math.hypot(pos.x-spot.x,pos.z-spot.z)<(low?47:84);
      flowers.visible=lit&&near;
      glints.visible=flowers.visible&&!low;
      flowers.count=Math.floor(count*bed.age*bed.age);
      glints.position.y=.18*Math.sin(1.8*t+i);
      glints.material.opacity=bed.age*(.63+.24*Math.sin(2*t+i));
    });
  };
}
