// The courier: a small orange cat with a red scarf and a lantern backpack,
// assembled from primitives and animated procedurally (leg swing, tail sway,
// scarf flutter, breathing bob).
'use strict';

function buildCourier() {
  const fur = new THREE.MeshLambertMaterial({ color: 0xe8862e });
  const furLight = new THREE.MeshLambertMaterial({ color: 0xf7c98a });
  const cream = new THREE.MeshLambertMaterial({ color: 0xfff1dc });
  const scarfMat = new THREE.MeshLambertMaterial({ color: 0xc23b31 });
  const leather = new THREE.MeshLambertMaterial({ color: 0x7a5230 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // torso: a plump teardrop, wider at the hips
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), fur);
  torso.scale.set(0.92, 1.12, 0.98);
  torso.position.y = 0.98;
  body.add(torso);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), cream);
  belly.scale.set(.78,.99,.64);
  belly.position.set(0,.985,.328);
  body.add(belly);

  // head with ears, muzzle, eyes
  const head = new THREE.Group();
  head.position.y = 1.86;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), fur);
  skull.scale.set(1.09,1,1);
  head.add(skull);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), cream);
  muzzle.scale.set(1.05, 0.72, 0.85);
  muzzle.position.set(0, -0.13, 0.36);
  head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshLambertMaterial({ color: 0xb34a5e }));
  nose.position.set(0, -0.05, 0.58);
  head.add(nose);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x241d2e });
  const eyes=[];
  [-0.17, 0.17].forEach(x => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), eyeMat);
    eye.position.set(x, 0.09, 0.41);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint.position.set(x + 0.025, 0.13, 0.465);
    head.add(glint);eyes.push({eye,glint});
  });
  [-1, 1].forEach(side => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.43, 6), fur);
    ear.position.set(side * 0.29, 0.44, 0);
    ear.rotation.z = -side * 0.22;
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.27, 6),
      new THREE.MeshLambertMaterial({ color: 0xf2a7a0 }));
    inner.position.set(side * 0.29, 0.42, 0.07);
    inner.rotation.z = -side * 0.22;
    head.add(inner);
    // A little fan of whiskers on either cheek.
    const whiskers=new THREE.BufferGeometry().setFromPoints([-.09,.02].flatMap((rise,j)=>[
      new THREE.Vector3(side*.19,-.12+j*.055,.51),new THREE.Vector3(side*.69,rise-.08,.44)
    ]));
    head.add(new THREE.LineSegments(whiskers,new THREE.LineBasicMaterial({color:0xffedc6})));
    // cheek stripes
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.02),
      new THREE.MeshLambertMaterial({ color: 0xc26a1e }));
    stripe.position.set(side * 0.4, -0.02, 0.24);
    stripe.rotation.y = side * 0.7;
    head.add(stripe);
  });
  // Three curved tabby marks  silhouette the courier from behind.
  const ginger = new THREE.MeshLambertMaterial({color:0xb95824});
  for (const side of [-1,0,1]) {
    const mark = new THREE.Mesh(new THREE.SphereGeometry(1,10,8),ginger);
    mark.scale.set(.053,.16,.038);
    mark.position.set(.148*side,.19,-.398+.025*Math.abs(side));
    mark.rotation.x=.48;
    mark.rotation.z=-side*.18;
    head.add(mark);
  }
  // The forward-facing portrait needs markings that follow the forehead.
  for(const s of [-1,0,1]){
    const stripe=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),ginger);
    stripe.scale.set(.032,s?.093:.139,.025);
    stripe.position.set(s*.106,s?.325:.31,s?.311:.331);
    stripe.rotation.x=-.81;
    head.add(stripe);
  }
  for(const s of [-1,1]){
    const curve=new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0,-.09,.568),new THREE.Vector3(s*.06,-.18,.58),new THREE.Vector3(s*.125,-.13,.543));
    head.add(new THREE.Mesh(new THREE.TubeGeometry(curve,7,.009,4,false),eyeMat));
  }
  body.add(head);

  // red scarf: neck ring + a fluttering tail behind
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 10, 20), scarfMat);
  ring.rotation.x = Math.PI / 2 - 0.18;
  ring.position.y = 1.52;
  body.add(ring);
  const pin=new THREE.Mesh(new THREE.OctahedronGeometry(.108),new THREE.MeshLambertMaterial({color:0xffcb62}));
  pin.position.set(.01,1.48,.482);
  body.add(pin);
  const scarfTail = new THREE.Group();
  scarfTail.position.set(-.31, 1.54, -.42);
  const tailCloth = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.78, 0.05), scarfMat);
  tailCloth.position.y = -0.36;
  scarfTail.add(tailCloth);
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.045),
    new THREE.MeshLambertMaterial({ color: 0xe0a33e }));
  fringe.position.y = -0.78;
  scarfTail.add(fringe);
  body.add(scarfTail);

  // arms and legs on shoulder/hip pivots for the walk swing
  function limb(x, y, upperR, len, mat, pawMat) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(upperR, upperR * 0.8, len, 9), mat);
    upper.position.y = -len / 2;
    pivot.add(upper);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(upperR * 1.25, 10, 9), pawMat);
    paw.scale.set(1, 0.72, 1.35);
    paw.position.set(0, -len, 0.05);
    pivot.add(paw);
    body.add(pivot);
    return pivot;
  }
  const armL = limb(-0.52, 1.32, 0.13, 0.62, fur, cream);
  const armR = limb(0.52, 1.32, 0.13, 0.62, fur, cream);
  const legL = limb(-0.24, 0.62, 0.17, 0.56, fur, cream);
  const legR = limb(0.24, 0.62, 0.17, 0.56, fur, cream);
  armL.rotation.z = 0.16; armR.rotation.z = -0.16;

  // tail: three tapering segments curling up behind
  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.72, -0.46);
  let parent = tailBase;
  const tailSegs = [];
  [0.34, 0.3, 0.26].forEach((len, i) => {
    const seg = new THREE.Group();
    if (i > 0) seg.position.y = [0.34, 0.3][i - 1];
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085 - i * 0.018, 0.105 - i * 0.018, len, 8),
      i === 2 ? cream : fur,
    );
    mesh.position.y = len / 2;
    seg.add(mesh);
    seg.rotation.x = i === 0 ? -0.85 : 0.42;
    parent.add(seg);
    parent = seg;
    tailSegs.push(seg);
  });
  body.add(tailBase);

  // backpack with the starfire lantern riding on top
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.34), leather);
  pack.position.set(0, 1.12, -0.5);
  body.add(pack);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.38),
    new THREE.MeshLambertMaterial({ color: 0x5d3f24 }));
  flap.position.set(0, 1.46, -0.5);
  body.add(flap);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 10),
    new THREE.MeshLambertMaterial({ color: 0x4a6b8a }));
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 1.62, -0.5);
  body.add(roll);

  const lantern = new THREE.Group();
  lantern.position.set(0.44, 1.28, -0.42);
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.34, 8, 1, true),
    new THREE.MeshLambertMaterial({ color: 0x3c3a52, side: THREE.DoubleSide }));
  // Leave the glass visible between the brass collars.
  cage.scale.y=.16;
  cage.position.y=-.155;
  const collar=cage.clone();collar.position.y=.155;
  lantern.add(cage,collar);
  lantern.name='courier-lantern';
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  flame.position.y=0;
  lantern.add(flame);
  const lid = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 8),
    new THREE.MeshLambertMaterial({ color: 0x3c3a52 }));
  lid.position.y = 0.24;
  lantern.add(lid);
  const lanternLight = new THREE.PointLight(0xffbe6e, 1.5, 17, 1.7);
  lantern.add(lanternLight);
  body.add(lantern);

  root.scale.setScalar(1.12);

  // Procedural animation: speed is 0..1 of sprint, phase advances with distance.
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.16,.026,5,14,Math.PI),
    new THREE.MeshLambertMaterial({color:0x643533}));
  handle.position.y=.24;lantern.add(handle);
  const paw=armR.children[1],grip=new THREE.Vector3();
  paw.name='lantern-paw';
  let phase = 0, reply=0,previousAir=false,land=0,bank=0;
  function greet(){reply=1;}
  function animate(dt, speedNorm, airborne, t, swimming, calm, wet, turn) {
    if(previousAir&&!airborne&&!calm)land=1;
    previousAir=airborne;
    land=Math.max(0,land-dt*4.8);
    bank+=(THREE.MathUtils.clamp(turn,-1,1)*speedNorm-bank)*(1-Math.exp(-dt*9));
    const blink=!calm&&(t%4.3)>4.17;
    for(const {eye,glint} of eyes){eye.scale.y=blink?.14:1;glint.visible=!blink;}
    phase += dt * (4 + speedNorm * 9) * (speedNorm > 0.02 ? 1 : 0);
    const swing = Math.sin(phase) * (0.25 + speedNorm * 0.75);
    if (swimming) {
      const paddle=Math.sin(t*5+phase*.35);
      armL.rotation.x=-.5+paddle*.84;
      legL.rotation.x=.68-paddle*.36; legR.rotation.x=.68+paddle*.36;
      body.rotation.x=.28;
      body.position.y=.07*Math.sin(t*3);
    } else if (airborne) {
      legL.rotation.x = -0.55; legR.rotation.x = 0.35;
      armL.rotation.x = -2.5;
      body.position.y = 0.06;
    } else if (speedNorm > 0.02) {
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.8;
      body.position.y = Math.abs(Math.cos(phase)) * 0.09 * (0.4 + speedNorm);
      body.rotation.x = speedNorm * 0.13;
    } else {
      const breathe = Math.sin(t * 1.7) * 0.02;
      legL.rotation.x *= 0.85; legR.rotation.x *= 0.85;
      armL.rotation.x = breathe;
      body.position.y = breathe * 0.6;
      body.rotation.x *= 0.9;
    }
    head.rotation.y = Math.sin(t * 0.4) * 0.07 * (speedNorm < 0.05 ? 1 : 0.25);
    scarfTail.rotation.x = 0.78 + speedNorm * 0.65 + Math.sin(t * 5.1) * (0.08 + speedNorm * 0.16);
    scarfTail.rotation.z = -.52 + Math.sin(t * 3.7) * 0.12;
    tailSegs.forEach((seg, i) => {
      seg.rotation.z = Math.sin(t * 2.2 - i * 0.8) * (0.16 + speedNorm * 0.1);
    });
    reply=calm?0:Math.max(0,reply-dt*1.35);
    const lift=Math.sin(reply*Math.PI);
    if(!swimming&&!airborne){
      head.rotation.y+=lift*.34;
    }
    body.rotation.z=calm?0:bank*.16;
    body.position.y-=Math.sin(Math.PI*land)*.105;
    tailBase.rotation.x=wet?.48:.12*speedNorm;
    head.rotation.x=wet?.14:-.12*lift;
    // Transform the paw into body space before hanging the brass handle from it.
    const high=swimming?1:wet?.78:airborne?.65:lift;
    armR.rotation.z=1.04+high*1.43;
    armR.rotation.x=calm?0:swing*.28*(1-high);
    grip.copy(paw.position).applyQuaternion(armR.quaternion).add(armR.position);
    lantern.scale.setScalar(1.06);
    lantern.rotation.z=calm?0:Math.sin(phase)*.16*speedNorm+.12*bank;
    lantern.position.set(0,-.424,0).applyQuaternion(lantern.quaternion).add(grip);
    const flicker=1+.09*Math.sin(t*9);
    flame.scale.set(1.3*flicker,1.73,1.3*flicker);
    lanternLight.intensity = 1.45 + lift*3 + Math.sin(t * 9.3) * 0.18;

  }

  return { root, animate, lanternLight, greet };
}
