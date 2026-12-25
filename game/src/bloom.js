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

// The five paths meet at the trunk. Two batches, no extra lights or save fields.
function growLetterVines(tree,towers){
  const pigment=[0xff8797,0xffb354,0x79edbc,0x82c8ff,0xcd96ff];
  const pose=new THREE.Object3D(), up=new THREE.Vector3(0,1,0);
  const gold=new THREE.Color(0xffca76);
  const enamel=new THREE.MeshBasicMaterial();
  const vine=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,5),enamel,5*40);
  const petals=new THREE.InstancedMesh(new THREE.OctahedronGeometry(),enamel,5*5*6);
  vine.name='letter-vines';petals.name='letter-blossoms';
  tree.add(vine,petals);
  const rows=towers.map((tower,i)=>{
    function knot(t){
      const h=.55+t*8.2, a=i*Math.PI*.4+t*2.85+.19*Math.sin(8*t+i);
      // Follow each of the nine flat bark faces instead of floating over the facets.
      const sector=2*Math.PI/9, offset=a%sector-sector/2;
      const r=(3.1-1.5*h/17)*Math.cos(sector/2)/Math.cos(offset)+.07;
      return new THREE.Vector3(Math.sin(a)*r,h,Math.cos(a)*r);
    }
    const buds=[];
    for(let k=0;k<40;k++){
      const p=knot(k/40),q=knot((k+1)/40),v=q.clone().sub(p);
      pose.position.lerpVectors(p,q,.5);
      pose.scale.set(.043,v.length()+.04,.043);
      pose.quaternion.setFromUnitVectors(up,v.normalize());
      pose.updateMatrix();
      vine.setMatrixAt(i*40+k,pose.matrix);
      if(k%8===5)buds.push(p);
    }
    return {tower,buds,color:new THREE.Color(pigment[i]),active:false};
  });
  let bloom=-1;
  return (dt,delivered,calm)=>{
    let changed=bloom<0;
    for(let i=0;i<5;i++){
      const row=rows[i];
      if(!changed&&row.active===!!row.tower.lit)continue;
      row.active=!!row.tower.lit;
      for(let k=0;k<40;k++)vine.setColorAt(i*40+k,row.active?gold:new THREE.Color(0x734535));
      vine.instanceColor.needsUpdate=true;
      changed=true;
    }
    const next=delivered?(calm||bloom<0?1:Math.min(1,bloom+dt*.36)):0;
    if(!changed && next===bloom)return;
    bloom=next;
    let n=0;
    for(const {buds,color,active} of rows){
      if(!active)continue;
      buds.forEach((p,j)=>{
        const a=Math.atan2(p.x,p.z),open=THREE.MathUtils.smoothstep(bloom,j*.13,.46+j*.13);
        for(let k=0;k<6;k++){
          const core=k===5, angle=k*Math.PI*.4+j, size=.1+.27*open;
          pose.position.copy(p);
          pose.rotation.set(0,a,angle,'YXZ');
          pose.translateZ(core?.16:.08);
          if(!core)pose.translateY(size*.78);
          if(core)pose.scale.set(.12,.14,.1);
          else pose.scale.set(size*.46,size,.085);
          pose.updateMatrix();
          petals.setMatrixAt(n,pose.matrix);
          petals.setColorAt(n++,core?gold:color);
        }
      });
    }
    petals.count=n;
    petals.instanceMatrix.needsUpdate=true;
    if(n)petals.instanceColor.needsUpdate=true;
    petals.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,4,0),7);
  };
}
