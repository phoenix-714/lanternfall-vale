// Lanternfall Vale — world building: dusk island valley, village, five lighthouses.
// Everything is procedural and original; Three.js is only the renderer.
'use strict';

const Vale = (() => {
  const SIZE = 420;            // island span in metres
  const WATER_Y = 0.55;

  // --- deterministic value noise -------------------------------------------
  function hash2(x, z) {
    let n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function smoothNoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash2(xi, zi), b = hash2(xi + 1, zi);
    const c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z) {
    return smoothNoise(x, z) * 0.55
         + smoothNoise(x * 2.13 + 7, z * 2.13 + 3) * 0.28
         + smoothNoise(x * 4.41 + 13, z * 4.41 + 9) * 0.17;
  }

  // Landmarks the height field is flattened around, so buildings sit level.
  const VILLAGE = { x: 0, z: 96, r: 46 };
  const TOWERS = [
    { x: -118, z: 58,  name: 'Westshore Light', color:0xc2503e },
    { x: 122,  z: 66,  name: 'Emberpoint Light', color:0xe27e35 },
    { x: -84,  z: -74, name: 'Pinefall Light', color:0x337e70 },
    { x: 88,   z: -96, name: 'Snowcap Light', color:0x4776b5 },
    { x: 0,    z: -148, name: 'Northstar Light', color:0x7763a4 },
  ];
  const GREAT_TREE = { x: 0, z: -18, r: 16 };

  // Wind deposits snow along the ridge, down to the sheltered Snowcap basin.
  function snowAt(x,z) {
    const nx=Math.max(0,Math.min(1,(x+10)/101));
    const spine=-152+nx*54;
    const d=Math.hypot(x+10-101*nx,z-spine);
    const pass=THREE.MathUtils.smoothstep(32-Math.hypot(x+65,z+138),0,18);
    return Math.max(pass,THREE.MathUtils.smoothstep(43-d+3*Math.sin(x*.18)+2*Math.cos(z*.31),0,22));
  }
  function rawHeight(x, z) {
    const d = Math.hypot(x, z) / (SIZE * 0.5);
    const island = Math.max(0, 1 - Math.pow(d, 2.6));
    const hills = fbm(x * 0.011 + 4, z * 0.011 + 9);
    const ridge = Math.pow(fbm(x * 0.006 + 21, z * 0.006 + 2), 2.2);
    let h = island * (3.2 + hills * 13 + ridge * 30) - 2.6;
    // a northern snow massif behind the last tower
    const north = Math.max(0, 1 - Math.hypot(x - 10, z + 185) / 95);
    h += north * north * 26;
    // a river valley carving south from the great tree to the sea
    const river = Math.exp(-Math.pow((x - Math.sin(z * 0.02) * 14) / 7, 2));
    if (z > -30) h -= river * 3.4 * Math.min(1, (z + 30) / 60);
    return h;
  }

  function flatten(h, x, z, spot, target) {
    const d = Math.hypot(x - spot.x, z - spot.z);
    if (d > spot.r) return h;
    const t = Math.min(1, Math.max(0, (spot.r - d) / (spot.r * 0.55)));
    const s = t * t * (3 - 2 * t);
    return h * (1 - s) + target * s;
  }

  const flatSpots = [
    { ...VILLAGE, r:84, h: 4.4 },
    { ...GREAT_TREE, r: 39, h: 6.2 },
    ...TOWERS.map(t => ({ x: t.x, z: t.z, r: 17, h: Math.max(4.6, rawHeight(t.x, t.z)) })),
  ];

  const seg = 150;
  let heights = null;
  function heightAt(x, z) {
    // Match PlaneGeometry's two triangles exactly, including steep banks.
    if (heights && Math.abs(x)<SIZE/2 && Math.abs(z)<SIZE/2) {
      const u=(x/SIZE+.5)*seg,v=(z/SIZE+.5)*seg;
      const col=Math.floor(u),row=Math.floor(v),i=row*(seg+1)+col;
      const a=u-col,b=v-row;
      if (a+b<=1) return heights[i]*(1-a-b)+heights[i+1]*a+heights[i+seg+1]*b;
      return heights[i+seg+2]*(a+b-1)+heights[i+1]*(1-b)+heights[i+seg+1]*(1-a);
    }
    let h = rawHeight(x, z);
    for (const s of flatSpots) h = flatten(h, x, z, s, s.h);
    h=Brook.carve(x,z,h);
    // Ease the east bank into the deck. Allow room behind a downhill camera.
    if(x>23 && x<67){
      const d=Math.abs(z-20-Math.max(0,x-27)*.34);
      const weight=THREE.MathUtils.smoothstep(x,23,26)*
        (1-THREE.MathUtils.smoothstep(x,43,67))*(1-THREE.MathUtils.smoothstep(d,5,18));
      h=THREE.MathUtils.lerp(h,5.75+(x-24)*.24,weight);
    }
    // A sheltered hollow and two shallow passes to the bridge and spring.
    if(x<11&&x>-32&&z>-12&&z<43){
      const court=1-THREE.MathUtils.smoothstep(Math.hypot(x+8,z-20),7,22);
      const east=(1-THREE.MathUtils.smoothstep(Math.abs(z-20),3,10))*THREE.MathUtils.smoothstep(x,-10,-4)*(1-THREE.MathUtils.smoothstep(x,7,11));
      const north=(1-THREE.MathUtils.smoothstep(Math.abs(x+8),3,11))*THREE.MathUtils.smoothstep(z,-12,1)*(1-THREE.MathUtils.smoothstep(z,15,21));
      const floor=8.1-2.3*THREE.MathUtils.smoothstep(x,-4,10)-1.85*(1-THREE.MathUtils.smoothstep(z,-6,12));
      h=THREE.MathUtils.lerp(h,floor,Math.max(court,east,north));
    }
    const ridgeDistance=Math.hypot(x+65,z+138);
    h+=12*(1-THREE.MathUtils.smoothstep(ridgeDistance,6,31));
    const shelf=1-THREE.MathUtils.smoothstep(Math.hypot(x+59,z+154),9,30);
    h=THREE.MathUtils.lerp(h,20.4,shelf);
    return h;
  }

  // The starfire route: village -> west -> pinefall -> northstar -> snowcap -> emberpoint.
  const ROUTE_ORDER = [null, 0, 2, 4, 3, 1];
  function routePoints() {
    const pts = [new THREE.Vector3(-3.6, 0, VILLAGE.z+2)];
    // The inner arc passes beside each door, inside the interaction radius.
    for (const i of ROUTE_ORDER.slice(1)) {
      const {x,z}=TOWERS[i], k=1-6/Math.hypot(x,z);
      pts.push(new THREE.Vector3(x*k,0,z*k));
    }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
    return curve.getPoints(220).map(p => new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z));
  }

  // --- scene pieces ----------------------------------------------------------
  function buildSky(scene) {
    const geo = new THREE.SphereGeometry(900, 24, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {time:{value:0}, night:{value:0}, aurora:{value:0}},
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        varying vec3 vP;
        uniform float time, night, aurora;
        float hashSky(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.1071,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float wisps(vec2 p){
          vec2 cell=floor(p), u=fract(p);
          u=u*u*(3.-2.*u);
          return mix(mix(hashSky(cell),hashSky(cell+vec2(1,0)),u.x),
            mix(hashSky(cell+vec2(0,1)),hashSky(cell+vec2(1,1)),u.x),u.y);
        }
        void main(){
          vec3 dir=normalize(vP);
          float t=dir.y;
          vec3 horizon=mix(vec3(1.,.79,.63),vec3(.78,.52,.69),night);
          vec3 mid=mix(vec3(.59,.54,.78),vec3(.29,.31,.61),night);
          vec3 zenith=mix(vec3(.12,.19,.42),vec3(.035,.07,.23),night);
          vec3 col=mix(horizon,mid,smoothstep(.0,.31,t));
          col=mix(col,zenith,smoothstep(.24,.85,t));
          vec3 sunDir=normalize(vec3(-.62,.12-.15*night,.45));
          float alignSun=max(dot(dir,sunDir),0.);
          col+=vec3(.57,.33,.16)*pow(alignSun,15.)*(1.-.72*night);
          col=mix(col,vec3(1.,.97,.82),smoothstep(.9978,.9983,alignSun));
          // A pearl moon opposite the setting sun.
          vec3 moonDir=normalize(vec3(.64,.29,-.69));
          float moon=max(dot(dir,moonDir),0.);
          col+=vec3(.23,.34,.53)*pow(moon,48.)*night;
          col=mix(col,vec3(1.,.94,.8),smoothstep(.9986,.99895,moon)*night);
          if(t>.035){
            vec2 p=dir.xz/(t+.08)*vec2(1.25,2.6)+vec2(time*.012,0.);
            float haze=.62*wisps(p)+.28*wisps(2.3*p)+.10*wisps(5.*p);
            float clouds=smoothstep(.53,.74,haze)*smoothstep(.035,.18,t)*(1.-smoothstep(.36,.65,t));
            col=mix(col,mix(vec3(1.,.85,.78),vec3(.56,.52,.76),night),clouds*.66);
            float u=dir.x*4.+dir.z*5.;
            float band=t-.29-.055*sin(u+time*.16)-.036*sin(2.3*u-time*.22);
            float silk=smoothstep(-.022,.02,band)*exp(-max(band,0.)*9.);
            col+=vec3(.20,.77,.63)*silk*aurora*(.47+.35*wisps(vec2(u*8.,time*.25)));
          }
          gl_FragColor=vec4(col,1.);
        }`,
    });
    const sky=new THREE.Mesh(geo,mat);
    sky.name='sky';
    sky.renderOrder=100;
    scene.add(sky);

    // early stars overhead
    const n = 700, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = hash2(i, 1) * Math.PI * 2, e = 0.25 + hash2(i, 2) * 1.25, r = 860;
      pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      pos[i * 3 + 1] = Math.sin(e) * r;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars=new THREE.Points(sg,new THREE.PointsMaterial({
      color:0xdfe6ff,size:1.45,sizeAttenuation:false,transparent:true,opacity:.42,fog:false
    }));
    scene.add(stars);
    return (camera,t,dt,lit,delivered,instant)=>{
      sky.position.copy(camera.position);
      stars.position.copy(camera.position);
      const u=mat.uniforms;
      const k=instant?1:1-Math.exp(-dt*.6);
      u.time.value=t;
      u.night.value+=(lit/5-u.night.value)*k;
      u.aurora.value+=((delivered?1:0)-u.aurora.value)*k;
      stars.material.opacity=.42+.55*u.night.value;
      return u.night.value;
    };
  }

  function buildTerrain(scene) {
    const sampled = new Float32Array((seg+1)**2);
    const geo = new THREE.PlaneGeometry(SIZE, SIZE, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const cSand = new THREE.Color(0xd9b380), cGrass = new THREE.Color(0x4d9076);
    const cMeadow = new THREE.Color(0xa6c87d), cRock = new THREE.Color(0x6b6478);
    const cSnow = new THREE.Color(0xe8ecf7), cDeep = new THREE.Color(0x39536b);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const h = heightAt(x, z);
      p.setY(i, h); sampled[i]=h;
      const slope = Math.abs(heightAt(x + 2.4, z) - h) + Math.abs(heightAt(x, z + 2.4) - h);
      if (h < WATER_Y + 0.25) tmp.copy(cDeep).lerp(cSand, Math.max(0, (h - WATER_Y + 1.6) / 1.85));
      else if (h < 2.1) tmp.copy(cSand);
      else if (h > 30) tmp.copy(cSnow);
      else if (h > 21) tmp.copy(cRock).lerp(cSnow, (h - 21) / 9);
      else tmp.copy(cGrass).lerp(cMeadow, fbm(x * 0.05, z * 0.05));
      if (slope > 1.7 && h > 2.4) tmp.lerp(cRock, Math.min(0.85, (slope - 1.7) / 2.4));
      if(h>2.1) {
        tmp.lerp(cSnow,snowAt(x,z)*.96);
        const ember=THREE.MathUtils.smoothstep(48-Math.hypot(x-122,z-66),0,44);
        if(ember>0)tmp.lerp(new THREE.Color(0xc78b4f),ember*.69);
      }
      const bank=Brook.distance(x,z);
      if(bank>-2&&bank<3.7)tmp.lerp(new THREE.Color(0xd2b781),.69*(1-THREE.MathUtils.smoothstep(Math.abs(bank),.45,3.7)));
      if(h>2.2&&h<18&&bank>6){
        const patches=THREE.MathUtils.smoothstep(fbm(x*.11+10,z*.13),.33,.69);
        tmp.lerp(new THREE.Color(0x8bb576),patches*.26*(1-snowAt(x,z)));
      }
      const shade = 0.92 + hash2(Math.round(x), Math.round(z)) * 0.16;
      colors[i * 3] = tmp.r * shade; colors[i * 3 + 1] = tmp.g * shade; colors[i * 3 + 2] = tmp.b * shade;
    }
    heights=sampled;
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    ground.name='meadow';
    scene.add(ground);

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(SIZE * 1.55, 80),
      new THREE.MeshPhongMaterial({ color: 0x5189a7, transparent: true, opacity: 0.82, shininess: 140, specular: 0xff9a55 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = WATER_Y;
    scene.add(water);
    return water;
  }

  function sidePaths(){
    const main=routePoints();
    return [[56,-74,0,79],[98,-65,-138,124]].map(([a,x,z,b])=>{
      const curve=new THREE.CatmullRomCurve3([main[a],new THREE.Vector3(x,0,z),main[b]]);
      return curve.getPoints(24).map(p=>p.setY(heightAt(p.x,p.z)));
    });
  }

  function overlookPath(){
    const turn=sidePaths()[1][17];
    const c=new THREE.CatmullRomCurve3([[-65,-138],[-60,-145],[-59,-154],[-49,-148],[turn.x,turn.z]]
      .map(([x,z])=>new THREE.Vector3(x,0,z)));
    return c.getPoints(36).map(p=>p.setY(heightAt(p.x,p.z)));
  }

  function buildForest(scene) {
    const spots = [];
    const trail = routePoints();
    for (let i = 0; i < 2600 && spots.length < 640; i++) {
      const x = (hash2(i, 11) - 0.5) * SIZE * 0.94;
      const z = (hash2(i, 12) - 0.5) * SIZE * 0.94;
      const h = heightAt(x, z);
      if (h < 2.6 || h > 24 || Brook.distance(x,z)<5) continue;
      if (Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < 30) continue;
      if (TOWERS.some(t => Math.hypot(x - t.x, z - t.z) < 13)) continue;
      if (Math.hypot(x - GREAT_TREE.x, z - GREAT_TREE.z) < 15) continue;
      if (trail.some(p => Math.hypot(x-p.x,z-p.z)<3.8)) continue;
      spots.push({ x, z, h, s: 0.75 + hash2(i, 13) * 0.9, r: hash2(i, 14) * Math.PI * 2 });
    }
    // Clear the bridge approach after selection to preserve the rest of the forest.
    const passage=returnCurve().getSpacedPoints(100).concat(...sidePaths(),overlookPath());
    for(let i=spots.length-1;i>=0;i--){
      const t=spots[i];
      if(Math.hypot(t.x+8,t.z-20)<12||Math.hypot(t.x+59,t.z+154)<13||Math.hypot(t.x+65,t.z+138)<11||passage.some(p=>Math.hypot(p.x-t.x,p.z-t.z)<3.7))spots.splice(i,1);
    }
    const trunkG = new THREE.CylinderGeometry(0.22, 0.34, 2.2, 6);
    // One swept profile per pine. Share geometry and tint by altitude.
    const crownG = new THREE.LatheGeometry([
      [0,1.82],[1.72,1.92],[.85,3.54],[1.46,3.24],[.62,5.03],
      [1.08,4.74],[0,7.6]
    ].map(([x,y])=>new THREE.Vector2(x,y)),7);
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: 0x5a4030 }), spots.length);
    const crowns = new THREE.InstancedMesh(crownG, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading:true }), spots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    spots.forEach((t, i) => {
      pillar(t.x, t.z, .34 * t.s, 7.6 * t.s);
      e.set(0, t.r, 0); q.setFromEuler(e);
      sc.set(t.s, t.s, t.s);
      v.set(t.x, t.h + 1.1 * t.s, t.z); m.compose(v, q, sc); trunks.setMatrixAt(i, m);
      v.set(t.x,t.h,t.z);m.compose(v,q,sc);crowns.setMatrixAt(i,m);
      const green=new THREE.Color(0x346b63).lerp(new THREE.Color(0x679469),hash2(i,75));
      green.lerp(new THREE.Color(0xa7b8bd),Math.max(0,(t.h-17)/12));
      green.lerp(new THREE.Color(0xd2e4ef),snowAt(t.x,t.z)*.88);
      crowns.setColorAt(i,green);
    });
    scene.add(trunks, crowns);
    const lightCrown=new THREE.LatheGeometry(crownG.parameters.points.filter((p,i)=>i!==3&&i!==4),4);
    const lightTrunk=new THREE.CylinderGeometry(.22,.34,2.2,4,1,true);
    trunks.name='pine-trunks';
    trunks.setDetail=low=>{trunks.geometry=low?lightTrunk:trunkG;};
    for(const geo of [crownG,lightCrown]){
      const p=geo.attributes.position, tint=[];
      for(let i=0;i<p.count;i++){
        const y=p.getY(i), a=Math.atan2(p.getZ(i),p.getX(i));
        const edge=Math.sin(3*a+y)*.085;
        p.setXYZ(i,p.getX(i)*(1+edge)+.22*(y/7.6)**2,y+edge,p.getZ(i)*(1+edge));
        const sun=.73+.42*y/7.6;
        tint.push(sun,sun,sun+.07);
      }
      geo.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
    }
    crowns.material.vertexColors=true;
    crowns.name='pine-crowns';
    crowns.setDetail=low=>{crowns.geometry=low?lightCrown:crownG;};
    // Bake broad shade into the existing terrain vertices instead of shadow maps.
    const ground=scene.getObjectByName('meadow');
    if(ground){
      const {position,color}=ground.geometry.attributes;
      const darken=new Float32Array(position.count);
      for(const t of spots){
        const x=Math.round((t.x/SIZE+.5)*seg),z=Math.round((t.z/SIZE+.5)*seg);
        for(let j=z-2;j<=z+2;j++)for(let i=x-2;i<=x+2;i++){
          if(i<0||i>seg||j<0||j>seg)continue;
          const k=j*(seg+1)+i;
          const distance=Math.hypot((position.getX(k)-t.x-1.1*t.s)*.74,position.getZ(k)-t.z+.6*t.s);
          darken[k]=Math.max(darken[k],.34*(1-distance/(t.s*3.35)));
        }
      }
      for(let i=0;i<darken.length;i++){
        const a=darken[i];
        color.setXYZ(i,color.getX(i)*(1-a),color.getY(i)*(1-a*.84),color.getZ(i)*(1-a*.59));
      }
      color.needsUpdate=true;
    }
  }

  // Horizontal footprints, with a separate height for camera clearance.
  const solids = [];
  function pillar(x, z, radius, height) {
    solids.push({x, z, radius, top: heightAt(x,z) + height});
  }

  function house(x, z, rot, scale, wallColor) {
    const g = new THREE.Group();
    const baseY = heightAt(x, z);
    solids.push({x, z, c: Math.cos(rot), s: Math.sin(rot),
      w: 3 * scale, d: 2.5 * scale, top: baseY + 6.2 * scale});
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(6, 3.6, 5),
      new THREE.MeshLambertMaterial({ color: wallColor }),
    );
    walls.position.y = 1.8;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.6, 2.6, 4),
      new THREE.MeshLambertMaterial({ color: 0x985347 }),
    );
    roof.position.y = 4.9; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.86);
    // A steep folded roof with a contrasting ridge on alternate cottages.
    if(x<0 || z<84){
      const profile=new THREE.Shape();
      profile.moveTo(-3.54,0);profile.lineTo(0,2.78);profile.lineTo(3.54,0);
      profile.closePath();
      roof.geometry=new THREE.ExtrudeGeometry(profile,{depth:5.95,bevelEnabled:false});
      roof.rotation.y=0;roof.scale.set(1,1,1);roof.position.set(0,3.58,-2.975);
      roof.material.color.set(x<0?0x8b4859:0x44526b);
    }
    g.add(walls, roof);
    const trim = new THREE.MeshLambertMaterial({color:0x754637});
    const parts = [];
    function timber(x,y,z,w,h,d) {
      parts.push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    }
    timber(0,3.57,0,6.52,.21,5.65);
    timber(0,.55,0,6.15,.34,5.15);
    timber(1.68,4.9,-.65,.75,2.5,.78);
    timber(1.68,6.17,-.65,1,.24,1);
    for (const sign of [-1,1]) {
      timber(sign*2.94,1.8,2.49,.19,3.6,.2);
      timber(sign*.61,1.1,2.54,.14,2.2,.14);
      timber(sign*1.7,1.9,2.56,.08,1.05,.09);
      timber(sign*1.7,1.9,2.56,.86,.08,.09);
      timber(sign*1.7,1.34,2.56,1.12,.13,.35);
      timber(sign*1.7,2.48,2.56,1.12,.13,.28);
    }
    for(const side of [-1,1]){
      timber(side*2.99,1.85,-2.47,.2,3.58,.17);
      timber(side*3.05,1.98,0,.13,1.56,.09);
      timber(side*3.05,1.98,0,.13,.09,1.56);
      timber(side*3.05,1.2,0,.42,.14,1.76);
      timber(side*3.05,2.76,0,.38,.14,1.76);
      for(const z of [-.76,.76])timber(side*3.05,1.98,z,.16,1.56,.12);
    }
    timber(0,2.16,2.56,1.53,.14,.42);
    const beams=new THREE.InstancedMesh(new THREE.BoxGeometry(),trim,parts.length);
    parts.forEach((m,i)=>beams.setMatrixAt(i,m));
    g.add(beams);
    const winMat = new THREE.MeshBasicMaterial({color:0x655674});
    g.name='cottage';
    g.userData.glass=winMat;
    for(const sign of [-1,1]){
      const sideWindow=new THREE.Mesh(new THREE.PlaneGeometry(1.51,1.5),winMat);
      sideWindow.rotation.y=sign*Math.PI/2;sideWindow.position.set(sign*3.02,1.98,0);
      g.add(sideWindow);
    }
    [[-1.7, 1.9, 2.53], [1.7, 1.9, 2.53], [0, 2.86, 2.53]].forEach(([wx, wy, wz]) => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(.85, wx ? 1.05 : .56), winMat);
      win.position.set(wx, wy, wz);
      g.add(win);
    });
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1),
      new THREE.MeshLambertMaterial({ color: 0x4a3226 }));
    door.position.set(0, 1.05, 2.53);
    g.add(door);
    g.position.set(x, baseY - 0.55, z);
    g.rotation.y = rot;
    g.scale.setScalar(scale);
    return g;
  }

  function buildVillage(scene) {
    const palette = [0xe8dcc4, 0xdcc7a8, 0xe2cfb2, 0xd8bfa4];
    const ring = 11;
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2 + 0.22;
      const r = 17 + (i % 3) * 5.5;
      const x = VILLAGE.x + Math.cos(a) * r, z = VILLAGE.z + Math.sin(a) * r * 0.88;
      // Keep the western gate open.
      if (x < -10 && Math.abs(z-96-.29*x)<6) continue;
      scene.add(house(x, z, -a - Math.PI / 2 + (hash2(i, 31) - 0.5) * 0.5, 0.9 + hash2(i, 32) * 0.45, palette[i % palette.length]));
    }
    // plaza well + banner poles
    const well = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 1.1, 10),
      new THREE.MeshLambertMaterial({ color: 0x8d8aa0 }));
    well.position.set(VILLAGE.x, heightAt(VILLAGE.x, VILLAGE.z) + 0.55, VILLAGE.z);
    pillar(VILLAGE.x, VILLAGE.z, 1.9, 3.6);
    scene.add(well);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.6,.23,6,12),
      new THREE.MeshLambertMaterial({color:0xc8b9ac}));
    rim.rotation.x = Math.PI/2;
    rim.position.y = .56;
    well.add(rim);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.45,12),
      new THREE.MeshPhongMaterial({color:0x407e91,shininess:50}));
    pool.rotation.x=-Math.PI/2;pool.position.y=.57;
    well.add(pool);
    const wood=new THREE.MeshLambertMaterial({color:0x764737});
    for(const side of [-1,1]){
      const leg = new THREE.Mesh(new THREE.BoxGeometry(.22,2.4,.24),wood);
      leg.position.set(side*1.6,1.6,0);
      well.add(leg);
    }
    const rail=new THREE.Mesh(new THREE.BoxGeometry(3.9,.2,.28),wood);
    rail.position.y=2.82; well.add(rail);
    const charm=new THREE.Mesh(new THREE.OctahedronGeometry(.34),
      new THREE.MeshBasicMaterial({color:0xffd786}));
    charm.position.y=2.35;
    well.add(charm);
    const plazaLight = new THREE.PointLight(0xffb066, 1.15, 46, 1.6);
    plazaLight.position.set(VILLAGE.x, heightAt(VILLAGE.x, VILLAGE.z) + 6, VILLAGE.z);
    scene.add(plazaLight);
  }

  function buildGreatTree(scene) {
    const g = new THREE.Group();
    const baseY = heightAt(GREAT_TREE.x, GREAT_TREE.z);
    pillar(GREAT_TREE.x, GREAT_TREE.z, 3.1, 18);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.1, 17, 9),
      new THREE.MeshLambertMaterial({ color: 0x5d4330 }));
    trunk.position.y = 8.5;
    g.add(trunk);
    // Eight forked boughs shelter the hanging mail below the crown.
    const boughs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.48,1,1,7),trunk.material,24);
    const ribbons = new THREE.InstancedMesh(new THREE.BoxGeometry(.09,1,.055),
      new THREE.MeshLambertMaterial({color:0xbf5844}),16);
    const charms = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.32),
      new THREE.MeshBasicMaterial({color:0xffd78e}),16);
    const axis=new THREE.Vector3(0,1,0), pose=new THREE.Object3D();
    function branch(i,a,b,r){
      pose.position.lerpVectors(a,b,.5);
      pose.scale.set(r,a.distanceTo(b)+.35,r);
      pose.quaternion.setFromUnitVectors(axis,b.clone().sub(a).normalize());
      pose.updateMatrix();
      boughs.setMatrixAt(i,pose.matrix);
    }
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4, h=8.6+hash2(i,93)*2;
      const polar=(r,y,da=0)=>new THREE.Vector3(r*Math.sin(angle+da),y,r*Math.cos(angle+da));
      const elbow=polar(5,h);
      branch(3*i,polar(1.25,h-3.7,-.3),elbow,1.28);
      for(let j=0;j<2;j++){
        const k=i*2+j, end=polar(j?8:6.5,14+j,.44*j-.22);
        branch(3*i+j+1,elbow,end,.68);
        const hook=elbow.clone().lerp(end,.24+.28*j);
        const drop=hook.y-4.2-hash2(k,27)*2.7;
        ribbons.setMatrixAt(k,new THREE.Matrix4().makeScale(1,drop,1).setPosition(hook.x,hook.y-drop/2,hook.z));
        charms.setMatrixAt(k,new THREE.Matrix4().makeScale(1,1.7,1).setPosition(hook.x,hook.y-drop,hook.z));
      }
    }
    g.add(boughs,ribbons,charms);
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x548562, flatShading:true });
    [[0, 20.5, 0, 8.6], [-5.6, 17.6, 2, 5.6], [5.8, 18.2, -1.6, 6.1], [0.6, 24.6, -3.4, 5.2], [-2.4, 22.8, 4.6, 4.8]]
      .forEach(([x, y, z, r]) => {
        const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), leafMat);
        blob.position.set(x, y, z);
        blob.scale.y = 0.78;
        g.add(blob);
      });
    // hanging lanterns in the canopy
    const lampG = new THREE.SphereGeometry(0.34, 8, 8);
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffc46e });
    const lamps = new THREE.InstancedMesh(lampG, lampM, 46);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 46; i++) {
      const a = hash2(i, 41) * Math.PI * 2, r = 3 + hash2(i, 42) * 6.4;
      m.makeTranslation(Math.cos(a) * r, 15.6 + hash2(i, 43) * 6.5, Math.sin(a) * r);
      lamps.setMatrixAt(i, m);
    }
    g.add(lamps);
    const glow = new THREE.PointLight(0xffc98a, 0.9, 52, 1.7);
    glow.position.y = 15;
    g.add(glow);
    g.position.set(GREAT_TREE.x, baseY, GREAT_TREE.z);
    scene.add(g);
    return g;
  }

  function buildLighthouse(scene, spot, index) {
    const g = new THREE.Group();
    const baseY = heightAt(spot.x, spot.z);
    pillar(spot.x, spot.z, 2.4, 20);
    const bands = [0xf2ead8, spot.color, 0xf2ead8, spot.color, 0xf2ead8];
    let y = 0;
    bands.forEach((color, i) => {
      const h = 3.4 - i * 0.16;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(2.15 - i * 0.22, 2.4 - i * 0.22, h, 14),
        new THREE.MeshLambertMaterial({ color }),
      );
      seg.position.y = y + h / 2;
      y += h;
      g.add(seg);
    });
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.5, 14),
      new THREE.MeshLambertMaterial({ color: 0x3c3a52 }));
    gallery.position.y = y + 0.25;
    g.add(gallery);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x5a5f7d });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.02, 14, 12), lampMat);
    lamp.position.y = y + 1.75;
    g.add(lamp);
    const railMaterial=new THREE.MeshLambertMaterial({color:0x493e52});
    const pillars=new THREE.InstancedMesh(new THREE.CylinderGeometry(.068,.082,2.2,6),railMaterial,8);
    const frame=new THREE.Matrix4();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      frame.makeTranslation(Math.cos(a)*1.31,y+1.6,Math.sin(a)*1.31);
      pillars.setMatrixAt(i,frame);
    }
    g.add(pillars);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(1.89,.087,5,20),railMaterial);
    rim.rotation.x=Math.PI/2;rim.position.y=y+1.11;
    g.add(rim);
    const finial=new THREE.Mesh(new THREE.OctahedronGeometry(.41),
      new THREE.MeshBasicMaterial({color:0xffce83}));
    finial.position.y=y+4.48;
    g.add(finial);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.7, 12),
      new THREE.MeshLambertMaterial({ color: 0x3c3a52 }));
    cap.position.y = y + 3.35;
    g.add(cap);
    // light beam + point light, revealed when lit
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 4.6, 64, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    beam.position.y = y + 33;
    beam.visible = false;
    g.add(beam);

    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.2),
      new THREE.MeshLambertMaterial({ color: 0x4a3226 }));
    door.position.set(0, 1.1, 2.42);
    g.add(door);
    g.position.set(spot.x, baseY, spot.z);
    // Face the entrance toward the approach, with the same light as the beacon.
    g.rotation.y = Math.atan2(-spot.x,-spot.z);
    const trim = new THREE.MeshLambertMaterial({color:0x644038});
    const course = new THREE.Mesh(new THREE.CylinderGeometry(2.28,2.32,.22,14),trim);
    course.position.y=3.39;
    const sill = new THREE.Mesh(new THREE.CylinderGeometry(2.52,2.56,.42,14),trim);
    sill.position.y=.14;
    const port = new THREE.InstancedMesh(new THREE.CylinderGeometry(.27,.27,.15,8),lampMat,12);
    const frames = new THREE.InstancedMesh(new THREE.CylinderGeometry(.36,.36,.11,8),trim,12);
    const pose = new THREE.Object3D();
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6;
      pose.rotation.set(Math.PI/2,angle,0,'YXZ');
      pose.position.set(2.20*Math.sin(angle),2.72,2.20*Math.cos(angle));
      pose.updateMatrix();
      frames.setMatrixAt(j,pose.matrix);
      pose.translateY(.065);
      pose.updateMatrix();
      port.setMatrixAt(j,pose.matrix);
    }
    const seal = new THREE.Mesh(new THREE.OctahedronGeometry(.29),lampMat);
    seal.position.set(0,1.53,2.45);
    g.add(course,sill,port,frames,seal);
    scene.add(g);
    return { group: g, spot, lampMat, beam, lit: false, topY: baseY + y + 1.75 };
  }

  function buildRoute(scene) {
    const pts = routePoints();
    // A pair of low gateposts frames the first stretch of the trail.
    const gate = pts[6];
    const timber = new THREE.MeshLambertMaterial({color:0x704637});
    for (const sign of [-1,1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(.38,4.8,.42),timber);
      post.position.set(gate.x,gate.y+2.4,gate.z+sign*3.7);
      pillar(post.position.x,post.position.z,.28,4.8);
      scene.add(post);
      const silk = new THREE.Mesh(new THREE.BoxGeometry(.12,2.2,1.05),
        new THREE.MeshLambertMaterial({color:0xb84f41}));
      silk.position.set(.12,.94,sign*.83);
      post.add(silk);
      const seal = new THREE.Mesh(new THREE.OctahedronGeometry(.32),
        new THREE.MeshBasicMaterial({color:0xffda8c}));
      seal.position.set(.11,0,0);
      silk.add(seal);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(.68,.35,10.4),timber);
    lintel.position.set(gate.x,gate.y+4.83,gate.z);
    scene.add(lintel);
    // Paired rows of paving set into the approach to the gate.
    const path = new THREE.InstancedMesh(new THREE.CylinderGeometry(.87,.93,.13,7),
      new THREE.MeshLambertMaterial({color:0xc7b396}),54);
    const slab = new THREE.Matrix4();
    for(let i=0;i<54;i++){
      const f=i/54*12, j=Math.floor(f), p=pts[j].clone().lerp(pts[j+1],f-j);
      const x=p.x+(i%2?.25:-.25), z=p.z+(i%2?-.83:.83);
      slab.makeRotationY(i*1.73).setPosition(x,heightAt(x,z)+.02,z);
      path.setMatrixAt(i,slab);
    }
    scene.add(path);
    // glowing stepping stones along the starfire route
    const stoneG = new THREE.SphereGeometry(0.42, 8, 6);
    const stoneM = new THREE.MeshBasicMaterial({ color: 0xffb066 });
    const stones = new THREE.InstancedMesh(stoneG, stoneM, pts.length);
    const pebble=new THREE.IcosahedronGeometry(.42,0);
    stones.name='guiding-stones';
    stones.setDetail=low=>{stones.geometry=low?pebble:stoneG;};
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => {
      const s = i % 6 === 0 ? 1.5 : 0.8;
      m.makeScale(s, s * 0.45, s);
      m.setPosition(p.x, p.y + 0.32, p.z);
      stones.setMatrixAt(i, m);
    });
    scene.add(stones);
    // Wildflowers along the route, all in two draws.
    const countBells=1200;
    const stems = new THREE.InstancedMesh(new THREE.ConeGeometry(.055,.46,3),
      new THREE.MeshLambertMaterial({color:0x50875d}),countBells);
    const petals = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.1),
      new THREE.MeshLambertMaterial(),countBells);
    let n=0;
    for(let i=0;i<countBells;i++){
      const p=pts[Math.floor(hash2(i,63)*pts.length)];
      const a=hash2(i,64)*Math.PI*2,r=2+hash2(i,65)*11;
      const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,y=heightAt(x,z);
      if(y<1.6 || y>24 || Math.hypot(x,z-VILLAGE.z)<4)continue;
      const k=.55+hash2(i,66)*.95;
      m.makeScale(k,k,k);m.setPosition(x,y+k*.17,z);stems.setMatrixAt(n,m);
      m.setPosition(x,y+k*.38,z);petals.setMatrixAt(n,m);
      petals.setColorAt(n,new THREE.Color([0xffdb9e,0xfffaf0,0xf9c4bd,0xdbc9ff][i%4]));
      n++;
    }
    petals.count=stems.count=n;
    scene.add(stems,petals);
    petals.name='trail-flowers';
    petals.setDetail=low=>{petals.count=stems.count=low?Math.ceil(n/3):n;};
    // lantern poles every so often beside the path
    const poleG = new THREE.CylinderGeometry(0.09, 0.12, 3.1, 6);
    const poleM = new THREE.MeshLambertMaterial({ color: 0x4a3a2c });
    const bulbG = new THREE.SphereGeometry(0.3, 8, 8);
    const bulbM = new THREE.MeshBasicMaterial({ color: 0xffca7a });
    const every = 9, count = Math.floor(pts.length / every);
    const poles = new THREE.InstancedMesh(poleG, poleM, count);
    const bulbs = new THREE.InstancedMesh(bulbG, bulbM, count);
    for (let i = 0; i < count; i++) {
      // Keep the lanterns on the verge even when the trail turns.
      const j = i * every + 4, p = pts[j];
      const tangent = pts[j+1].clone().sub(pts[j-1]);
      tangent.y=0;
      tangent.normalize();
      const side = i % 2 === 0 ? 3.4 : -3.4;
      const x = p.x + side*tangent.z, z = p.z - side*tangent.x;
      const gy = heightAt(x, z);
      m.identity(); m.setPosition(x, gy + 1.55, z); poles.setMatrixAt(i, m);
      m.identity(); m.setPosition(x, gy + 3.25, z); bulbs.setMatrixAt(i, m);
    }
    scene.add(poles, bulbs);
    return pts;
  }

  // A paper flock leads back over the footbridge after the fifth light.
  function returnCurve() {
    const route = [[116,62],[99,51],[82,41],[60,32],[42,25],[27,20],[10,20],[4,3],[0,-18]];
    return new THREE.CatmullRomCurve3(route.map(([x,z])=>new THREE.Vector3(x,0,z)));
  }
  function buildFlight(scene) {
    const curve=returnCurve();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,.85, -.23,.14,-.45, 0,-.2,-.72,
      0,0,.85, .23,.14,-.45, 0,-.2,-.72,
      0,0,.6, -.23,.14,-.45, -1,.56,-.62,
      0,0,.6, .23,.14,-.45, 1,.56,-.62
    ],3));
    geometry.computeVertexNormals();
    const flock = new THREE.InstancedMesh(geometry,new THREE.MeshLambertMaterial({
      color:0xfff1cb,emissive:0xbd8055,side:THREE.DoubleSide,flatShading:true
    }),21);
    flock.name='mail-flight';
    flock.visible=false;
    scene.add(flock);
    const pose=new THREE.Object3D();
    flock.frustumCulled=false;
    return (visible,time,player)=>{
      flock.visible=visible;
      if(!visible)return;
      for(let i=0;i<flock.count;i++){
        const u=(i+1+.28*Math.sin(time+i))/22;
        curve.getPointAt(u,pose.position);
        const {x,z}=pose.position;
        const tangent=curve.getTangentAt(u);
        const near=Math.max(0,1-Math.hypot(x-player.x,z-player.z)/9);
        pose.position.y=Brook.surface(x,z,heightAt(x,z))+3.7+.42*Math.sin(time*1.7+i)+near*1.8;
        pose.rotation.set(-.09,Math.atan2(tangent.x,tangent.z),.25*Math.sin(i+time),'YXZ');
        pose.updateMatrix();
        flock.setMatrixAt(i,pose.matrix);
      }
      flock.instanceMatrix.needsUpdate=true;
    };
  }

  // Bake soft contact and dusk shadows once, without shadow-map passes.
  function shadeLandmarks(scene){
    const {position,color}=scene.getObjectByName('meadow').geometry.attributes;
    for(const o of solids){
      if(!o.w && o.radius<1.8)continue;
      const r=o.w?Math.hypot(o.w,o.d):o.radius;
      const span=o.top-heightAt(o.x,o.z);
      const col=Math.round((o.x/SIZE+.5)*seg),row=Math.round((o.z/SIZE+.5)*seg);
      const reach=Math.ceil((span*.7+2*r)*seg/SIZE);
      for(let j=Math.max(0,row-reach);j<=Math.min(seg,row+reach);j++){
        for(let i=Math.max(0,col-reach);i<=Math.min(seg,col+reach);i++){
          const k=j*(seg+1)+i;
          const x=position.getX(k)-o.x,z=position.getZ(k)-o.z;
          const a=THREE.MathUtils.clamp((.81*x-.59*z)/(.7*span),0,1);
          const side=Math.hypot(x-.567*span*a,z+.413*span*a);
          const contact=1-THREE.MathUtils.smoothstep(Math.hypot(x,z),r*.65,r*1.8);
          const shade=.36*contact+.35*(1-a*.78)*(1-THREE.MathUtils.smoothstep(side,r*.5,r*1.7));
          color.setXYZ(k,color.getX(k)*(1-shade),color.getY(k)*(1-.82*shade),color.getZ(k)*(1-.48*shade));
        }
      }
    }
    color.needsUpdate=true;
  }

  function buildStarfire(scene) {
    // 30 collectible motes scattered near the route and landmarks
    const pts = routePoints();
    const motes = [];
    const geo = new THREE.OctahedronGeometry(0.42);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    for (let i = 0; i < 30; i++) {
      const p = pts[Math.floor((i / 30) * (pts.length - 1))];
      // Place every third spark directly on the trail. Keep the rest discoverable.
      let x, z;
      for (let j = 0; j < 80; j++) {
        const spread = j ? 25 : i % 3 ? 22 : 0;
        x = p.x + (hash2(i + j*31, 51) - .5) * spread;
        z = p.z + (hash2(i + j*31, 52) - .5) * spread;
        if (heightAt(x,z) < WATER_Y+.3) continue;
        if (solids.some(o => Math.hypot(x-o.x,z-o.z) < (o.radius || Math.hypot(o.w,o.d))+1.5)) continue;
        if (motes.every(o => Math.hypot(x-o.mesh.position.x,z-o.mesh.position.z)>3)) break;
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, heightAt(x, z) + 1.5, z);
      scene.add(mesh);
      motes.push({ mesh, base: mesh.position.y, taken: false, phase: hash2(i, 53) * Math.PI * 2 });
    }
    return motes;
  }

  function buildFireflies(scene) {
    const n = 240, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = (hash2(i, 61) - 0.5) * 320, z = (hash2(i, 62) - 0.5) * 320;
      pos[i * 3] = x;
      pos[i * 3 + 1] = Math.max(heightAt(x, z), WATER_Y) + 0.8 + hash2(i, 63) * 3.4;
      pos[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xffd98a, size: 0.55, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    scene.add(points);
    return points;
  }

  return {
    pillar, sidePaths, overlookPath, solids, SIZE, WATER_Y, VILLAGE, TOWERS, GREAT_TREE, ROUTE_ORDER,
    heightAt, routePoints, snowAt,
    buildSky, buildTerrain, buildForest, buildVillage, buildGreatTree,
    buildLighthouse, buildRoute, buildFlight, shadeLandmarks, buildStarfire, buildFireflies,
  };
})();
