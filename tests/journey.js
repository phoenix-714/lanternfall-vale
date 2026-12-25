// Navigate a one-metre grid via orbit, sprint and interact. No teleports.
() => {
  const N = 401, free = new Uint8Array(N*N).fill(1);
  const index = (x,z) => Math.round(x)+200+(Math.round(z)+200)*N;
  // Keep the grid within the actual playable rectangle; disallow row wraparound.
  for(let i=0;i<free.length;i++){
    if(Math.max(Math.abs(i%N-200),Math.abs(Math.floor(i/N)-200))>Math.floor(Vale.SIZE*.47))free[i]=0;
  }
  for(const o of Vale.solids){
    for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++){
      const x=Math.round(o.x)+i,z=Math.round(o.z)+j,dx=x-o.x,dz=z-o.z;
      if(o.radius ? Math.hypot(dx,dz)<o.radius+1.1 :
        Math.abs(o.c*dx-o.s*dz)<o.w+1.1 && Math.abs(o.s*dx+o.c*dz)<o.d+1.1)
        free[index(x,z)]=0;
    }
  }
  const pos=cat.position;
  let yaw=Math.atan2(cam.position.x-pos.x,cam.position.z-pos.z);
  function walk(x,z,r){
    const start=index(pos.x,pos.z), previous=new Int32Array(N*N).fill(-1);
    previous[start]=start;
    const queue=[start];
    let goal;
    for(let q=0;q<queue.length;q++){
      const i=queue[q];
      if(Math.hypot(i%N-200-x, Math.floor(i/N)-200-z)<r){goal=i;break}
      for(const j of [i-1,i+1,i-N,i+N,i-N-1,i-N+1,i+N-1,i+N+1]){
        if(free[j] && previous[j]===-1){queue.push(j);previous[j]=i}
      }
    }
    if(goal===undefined) throw Error('No path '+[x,z]);
    const path=[];
    for(let i=goal;i!==start;i=previous[i])path.push(i);
    key('ShiftLeft');key('KeyW');
    for(const i of path.reverse()){
      const a=i%N-200,b=Math.floor(i/N)-200;
      for(let k=0; k<5 && Math.hypot(pos.x-a,pos.z-b)>.45;k++){
        const desired=Math.atan2(pos.x-a,pos.z-b);
        orbit((yaw-desired)/.0052);yaw=desired;tick();
      }
      if(Math.hypot(pos.x-a,pos.z-b)>.6)throw Error('Blocked '+[a,b,pos.x,pos.z]);
    }
    key('ShiftLeft',false);key('KeyW',false);framesN(5);
  }
  walk(Brook.bridge.x,20,.8);
  if(Math.abs(pos.y-Brook.deck(pos.x))>.05)throw Error('bridge height');
  walk(Brook.center(39),39,.85);
  if(Math.abs(pos.y-Brook.level(pos.z)+.24)>.06)throw Error('wading');
  if(!world.getObjectByName('wake').children.some(o=>o.visible))throw Error('stream wake');
  walk(175,175,1);
  framesN(20);
  if(Math.abs(pos.y-(Vale.WATER_Y-.86))>.02)throw Error('swimming');
  const waterHeight=pos.y;
  key('Space');key('Space',false);framesN(5);
  if(Math.abs(pos.y-waterHeight)>.05)throw Error('jump at sea');
  const stars=world.children.filter(o=>o.geometry?.type==='OctahedronGeometry' && o.geometry.parameters.radius===.42);
  if(stars.length!==30) throw Error('star count '+stars.length);
  key('KeyB');key('KeyB',false);
  if(!document.querySelector('#letters p').textContent.includes('Light this'))throw Error('sealed');
  key('Escape');key('Escape',false);
  for(const i of Vale.ROUTE_ORDER.slice(1)){
    const t=Vale.TOWERS[i];
    walk(t.x,t.z,7);
    if(world.getObjectByName('snowfall').visible!==[3,4].includes(i))throw Error('biome '+i);
    if(document.querySelector('#prompt').style.display!=='block')throw Error('prompt');
    key('KeyE');key('KeyE',false);framesN(4);
    key('KeyB');key('KeyB',false);
    if(+document.querySelector('#letters [aria-pressed=true]').value!==i ||
      document.querySelector('#letters p').textContent.length<60)throw Error('letter '+i);
    document.querySelector('#fold').click();
  }
  if(document.querySelectorAll('#towers .lit').length!==5)throw Error('towers');
  for(const m of stars.reverse()) if(m.visible){
    walk(m.position.x,m.position.z,1.1);
    if(m.visible)throw Error('missed star '+[m.position.x,m.position.z]);
  }
  if(document.querySelector('#star-count').textContent!=='30')throw Error('collection');
  walk(Vale.GREAT_TREE.x,Vale.GREAT_TREE.z,9);
  if(!document.querySelector('#prompt').textContent.includes('Deliver'))throw Error('letter prompt');
  key('KeyE');key('KeyE',false);framesN(210);
  if(!document.querySelector('#target').textContent.includes('restored'))throw Error('delivery');
  if(!world.children.some(o=>o.isInstancedMesh && o.visible && o.count===48))throw Error('lanterns');
  const sky=world.getObjectByName('sky').material.uniforms;
  if(sky.aurora.value<.98 || sky.night.value<.98)throw Error('aurora');
  renderer.render=drawFrame;tick();
  return document.querySelector('#target').textContent;
}
