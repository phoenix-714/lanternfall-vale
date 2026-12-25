// Lanternfall Vale — world building: terrain, sky, village, beacons, tree.
// Everything is procedural; no external assets, fully offline.
(function () {
  "use strict";
  const LV = (window.LV = window.LV || {});

  // ---------- Deterministic random ----------
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  LV.rng = mulberry(20261224);

  // ---------- Layout ----------
  LV.WALK_LIMIT = 178;
  LV.clampAxis = n => Math.max(-LV.WALK_LIMIT, Math.min(LV.WALK_LIMIT, n));
  LV.SPAWN = { x: 0, z: 84 };
  LV.BEACONS = [
    { id: "west", x: -98, z: 34, color: 0xffb84d, style: "flag",
      zh: "西岸灯塔", en: "West Shore Beacon" },
    { id: "pine", x: -56, z: -48, color: 0x7fe0a8, style: "eaves",
      zh: "松落灯塔", en: "Pinefall Beacon" },
    { id: "north", x: 2, z: -118, color: 0x9fd8ff, style: "ring",
      zh: "北辰灯塔", en: "North Star Beacon" },
    { id: "snow", x: 72, z: -96, color: 0xd8f4ff, style: "crystal",
      zh: "雪冠灯塔", en: "Snowcrown Beacon" },
    { id: "ember", x: 98, z: 28, color: 0xff8a5c, style: "wheel",
      zh: "烬角灯塔", en: "Ember Beacon" },
  ];
  LV.BRANCHES = [
    { id: "pavilion", x: -82, z: -8, zh: "松果亭", en: "Pinecone Pavilion" },
    { id: "moon", x: 56, z: -56, zh: "月牙岭", en: "Moon Ridge" },
    { id: "wind", x: 42, z: 56, zh: "风信台", en: "Wind-Letter Terrace" },
    { id: "post", x: 86, z: -22, zh: "旧驿站", en: "Old Posthouse" },
  ];
  LV.TREE = { x: 16, z: -16, zh: "巨树", en: "The Great Tree" };
  LV.VILLAGE = { x: 0, z: 66, zh: "灯落村", en: "Lanternfall Village" };
  LV.LAKE = { x: -62, z: 62, r: 26 };

  // ---------- Terrain height field ----------
  function smoothstep(a, b, x) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }
  LV.smoothstep = smoothstep;

  function ridge(x, z) {
    return Math.sin(x * 0.021 + z * 0.013) * 3.2
      + Math.cos(z * 0.027 - x * 0.009) * 2.6
      + Math.sin((x + z) * 0.052) * 1.1;
  }

  // Keep the brook on the same course as the paper map.
  const brookX = z => 26 + Math.sin(z * 0.02) * 14 - z * 0.28;
  const brookStart = -66, brookEnd = 78, sectionLength = 3, halfWidth = 8;
  const lakeRadius = LV.LAKE.r + 4, lakeSides = 40;
  const slice = 2 * Math.PI / lakeSides;
  const apothem = lakeRadius * Math.cos(slice / 2);
  LV.WATER_Y = 0.4;
  function brookDist(x, z) {
    return Math.abs(x - brookX(z));
  }
  LV.brookDist = brookDist;

  function heightAt(x, z) {
    const d = Math.hypot(x, z);
    let h = ridge(x, z);
    // Rim mountains close the valley on every side.
    h += smoothstep(120, 185, d) * 46;
    h += smoothstep(90, 175, -z) * 20;          // northern snow shelf
    h += smoothstep(105, 175, Math.abs(x)) * 12;
    // Village terrace and beacon pads stay walkable.
    const flat = (cx, cz, r, target) => {
      const k = 1 - smoothstep(r * 0.45, r, Math.hypot(x - cx, z - cz));
      h = h * (1 - k) + target * k;
    };
    flat(LV.VILLAGE.x, LV.VILLAGE.z, 34, 2.2);
    flat(LV.TREE.x, LV.TREE.z, 26, 3.4);
    for (const b of LV.BEACONS) flat(b.x, b.z, 20, 5 + Math.max(0, -b.z) * 0.05);
    for (const b of LV.BRANCHES) flat(b.x, b.z, 17, 4.2);
    // Lake basin and brook channel dip below the water line.
    const lakeD = Math.hypot(x - LV.LAKE.x, z - LV.LAKE.z);
    const lakeK = 1 - smoothstep(LV.LAKE.r * 0.5, LV.LAKE.r, lakeD);
    h = h * (1 - lakeK) + (-2.6) * lakeK;
    // A raised bank buries the disc edge even where the western valley is low.
    const shore = smoothstep(lakeRadius - 12, lakeRadius - 3, lakeD)
      * (1 - smoothstep(lakeRadius + 1, lakeRadius + 13, lakeD));
    h += Math.max(0, LV.WATER_Y + 0.9 - h) * shore;
    const course = smoothstep(brookStart - 4, brookStart + 6, z)
      * (1 - smoothstep(brookEnd - 6, brookEnd + 4, z));
    h -= (1 - smoothstep(1.1, 7.45, brookDist(x, z))) * course * 2.4;
    return h;
  }
  LV.heightAt = heightAt;

  // Render and query the same cross sections. The water follows the bed instead
  // of extending the lake's elevation to every low point in the valley.
  const sections = [];
  for (let z = brookStart; z <= brookEnd; z += sectionLength) {
    const x = brookX(z);
    const fade = smoothstep(0, 8, Math.min(z - brookStart, brookEnd - z));
    sections.push({ x, z, y: heightAt(x, z) + 2.7 * fade - 1.5 });
  }
  LV.waterAt = function (x, z) {
    const dx = x - LV.LAKE.x, dz = z - LV.LAKE.z;
    const r2 = dx * dx + dz * dz;
    if (r2 <= apothem * apothem) return LV.WATER_Y;
    if (r2 <= lakeRadius * lakeRadius) {
      const normal = (Math.floor(Math.atan2(dz, dx) / slice) + 0.5) * slice;
      if (dx * Math.cos(normal) + dz * Math.sin(normal) <= apothem) return LV.WATER_Y;
    }
    if (z < brookStart || z > brookEnd) return -Infinity;
    const row = (z - brookStart) / sectionLength;
    const i = Math.min(Math.floor(row), sections.length - 2);
    const a = sections[i], b = sections[i + 1], t = row - i;
    if (Math.abs(x - (a.x + (b.x - a.x) * t)) > halfWidth) return -Infinity;
    return a.y + (b.y - a.y) * t;
  };

  const bridgeZ = -2, bridgeX = brookX(bridgeZ), bridgeYaw = 0.5;
  const bridgeY = heightAt(bridgeX, bridgeZ) + 1.55;
  const arch = dx => Math.cos(dx / 11 * Math.PI) * 1.1;
  LV.groundAt = function (x, z) {
    const h = heightAt(x, z);
    const dx = x - bridgeX, dz = z - bridgeZ;
    if (dx * dx + dz * dz > 40) return h;
    const u = dx * Math.cos(bridgeYaw) - dz * Math.sin(bridgeYaw);
    const v = dx * Math.sin(bridgeYaw) + dz * Math.cos(bridgeYaw);
    if (Math.abs(u) > 6.05 || Math.abs(v) > 1.7) return h;
    return Math.max(h, bridgeY + arch(u) + 0.11);
  };

  // Thirty starfire motes strung along the courier routes.
  LV.STARFIRE = [];
  (function scatterStarfire() {
    const rand = mulberry(7712);
    const anchors = [
      ...LV.BEACONS.map((b) => [b.x, b.z]),
      ...LV.BRANCHES.map((b) => [b.x, b.z]),
      [LV.TREE.x, LV.TREE.z], [LV.VILLAGE.x, LV.VILLAGE.z],
      [-40, 40], [40, 10], [-20, -70], [30, -80],
    ];
    for (let i = 0; i < 30; i++) {
      const a = anchors[i % anchors.length];
      const ang = rand() * Math.PI * 2;
      const dist = 9 + rand() * 22;
      const x = a[0] + Math.cos(ang) * dist;
      const z = a[1] + Math.sin(ang) * dist;
      // The original eleventh point was inside a wall. Preserve save indices.
      const px = i === 10 ? 7 : x, pz = i === 10 ? 59.6 : z;
      LV.STARFIRE.push({ x:px, z:pz, y:Math.max(LV.waterAt(px,pz),LV.groundAt(px,pz))+1.6 });
    }
  })();

  // ---------- Shared materials ----------
  const M = {
    stone: new THREE.MeshLambertMaterial({ color: 0x8d93a8 }),
    stoneDark: new THREE.MeshLambertMaterial({ color: 0x5d6378 }),
    wood: new THREE.MeshLambertMaterial({ color: 0x8a5a34 }),
    woodDark: new THREE.MeshLambertMaterial({ color: 0x5e3d22 }),
    roof: new THREE.MeshLambertMaterial({ color: 0x9a4a3a }),
    roofBlue: new THREE.MeshLambertMaterial({ color: 0x3d5a7a }),
    cream: new THREE.MeshLambertMaterial({ color: 0xf2e3c2 }),
    pine: new THREE.MeshLambertMaterial({ color: 0x2e6b4f }),
    pineSnow: new THREE.MeshLambertMaterial({ color: 0x7fa8a0 }),
    leaf: new THREE.MeshLambertMaterial({ color: 0x4d9a5f }),
    blossom: new THREE.MeshLambertMaterial({ color: 0xf2a7c3 }),
    trunk: new THREE.MeshLambertMaterial({ color: 0x6b4429 }),
    snow: new THREE.MeshLambertMaterial({ color: 0xeef6ff }),
    gold: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
  };
  LV.M = M;

  function box(w, h, d, mat, x, y, z, ry) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    return m;
  }
  LV.box = box;

  // ---------- Terrain mesh with vertex colours ----------
  function buildTerrain(light) {
    const size = 400, seg = light ? 96 : 160;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color(0x3f7d52), cMeadow = new THREE.Color(0x6aa860);
    const cRock = new THREE.Color(0x6d7288), cSand = new THREE.Color(0xd9bd8a);
    const cSnow = new THREE.Color(0xeef6ff), cEmber = new THREE.Color(0x9a7a4a);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      tmp.copy(cGrass).lerp(cMeadow, 0.5 + 0.5 * Math.sin(x * 0.08 + z * 0.05));
      if (x > 55 && z > -10) tmp.lerp(cEmber, 0.45);            // ember grass
      if (h > 16) tmp.lerp(cRock, smoothstep(16, 34, h));
      if (h > 30 || (z < -105 && h > 16)) tmp.lerp(cSnow, smoothstep(16, 34, h + (z < -105 ? 6 : 0)));
      if (h < -0.6) tmp.lerp(cSand, smoothstep(-0.6, -1.6, h)); // shores
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo,
      new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.name = "terrain";
    return mesh;
  }

  // ---------- Sky dome: dusk gradient, stars, aurora ----------
  function buildSky() {
    const geo = new THREE.SphereGeometry(620, 32, 18);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTime: { value: 0 }, uAurora: { value: 0.25 } },
      vertexShader: [
        "varying vec3 vP;",
        "void main(){ vP = position;",
        " gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      ].join("\n"),
      fragmentShader: [
        "varying vec3 vP; uniform float uTime; uniform float uAurora;",
        "float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }",
        "void main(){",
        " vec3 d = normalize(vP);",
        " float h = clamp(d.y, -0.08, 1.0);",
        " vec3 horizon = vec3(1.0, 0.62, 0.38);",
        " vec3 mid = vec3(0.36, 0.34, 0.62);",
        " vec3 zenith = vec3(0.07, 0.11, 0.30);",
        " vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));",
        " col = mix(col, zenith, smoothstep(0.25, 0.75, h));",
        " float sun = pow(max(dot(d, normalize(vec3(-0.55, 0.10, -0.35))), 0.0), 90.0);",
        " col += vec3(1.0, 0.55, 0.25) * sun * 0.9;",
        " vec3 cell = floor(d * 220.0);",
        " float star = step(0.997, hash(cell)) * smoothstep(0.18, 0.55, h);",
        " col += vec3(0.9, 0.95, 1.0) * star * (0.55 + 0.45 * sin(uTime * 2.0 + hash(cell + 7.0) * 40.0));",
        " float band = sin(d.x * 6.0 + uTime * 0.12 + sin(d.z * 4.0) * 1.6);",
        " float aur = smoothstep(0.32, 0.62, h) * smoothstep(0.95, 0.55, h)",
        "   * (0.35 + 0.65 * smoothstep(-0.4, 0.9, band)) * uAurora;",
        " col += mix(vec3(0.15, 0.95, 0.55), vec3(0.45, 0.35, 0.95), h) * aur * 0.5;",
        " gl_FragColor = vec4(col, 1.0); }",
      ].join("\n"),
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.name = "sky";
    return sky;
  }

  function buildMoonAndClouds() {
    const group = new THREE.Group();
    const moon = new THREE.Mesh(new THREE.CircleGeometry(26, 32),
      new THREE.MeshBasicMaterial({ color: 0xf6ecd2, fog: false }));
    moon.position.set(240, 300, -430);
    moon.lookAt(0, 0, 0);
    group.add(moon);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(44, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.18, fog: false }));
    halo.position.copy(moon.position).multiplyScalar(0.99);
    halo.lookAt(0, 0, 0);
    group.add(halo);
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xf6c9a8, transparent: true, opacity: 0.55 });
    const rand = mulberry(991);
    for (let i = 0; i < 26; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + Math.floor(rand() * 3);
      for (let p = 0; p < puffs; p++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(9 + rand() * 13, 10, 8), cloudMat);
        s.position.set(p * 13 - puffs * 6, rand() * 4, rand() * 8);
        s.scale.y = 0.38;
        cloud.add(s);
      }
      const ang = rand() * Math.PI * 2, dist = 190 + rand() * 190;
      cloud.position.set(Math.cos(ang) * dist, 88 + rand() * 55, Math.sin(ang) * dist);
      cloud.userData.drift = 0.4 + rand() * 0.7;
      group.add(cloud);
    }
    group.name = "skyDecor";
    return group;
  }

  // ---------- Water: lake disc + brook ribbon ----------
  function buildWater() {
    const group = new THREE.Group();
    const mat = new THREE.MeshPhongMaterial({
      color: 0x2a6f9e, transparent: true, opacity: 0.78,
      shininess: 140, specular: 0xffd9a0 });
    const lake = new THREE.Mesh(new THREE.CircleGeometry(lakeRadius, lakeSides), mat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(LV.LAKE.x, LV.WATER_Y, LV.LAKE.z);
    group.add(lake);
    const vertices = [], indices = [];
    for (const {x, y, z} of sections) {
      const i = vertices.length / 3;
      vertices.push(x - halfWidth, y, z, x + halfWidth, y, z);
      if (i) indices.push(i - 2, i, i - 1, i - 1, i, i + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const brook = new THREE.Mesh(geo, mat);
    group.add(brook);
    group.name = "water";
    group.userData.mat = mat;
    return group;
  }

  // ---------- Village houses with warm lattice windows ----------
  LV.windowMats = [];
  // Project onto the nearest local wall. Roof overhangs only occlude the
  // camera. The same boundary protects imported positions and movement.
  LV.cottages = [];
  LV.slidePastCottages = function (p) {
    if (Math.abs(p.x)>33 || p.z<33 || p.z>93) return;
    for (const {x,z,c,s,hx,hz} of LV.cottages) {
      const dx=p.x-x,dz=p.z-z;
      let u=c*dx-s*dz, v=s*dx+c*dz;
      if (Math.abs(u)>=hx || Math.abs(v)>=hz) continue;
      if(hx-Math.abs(u)<hz-Math.abs(v))u=(u<0?-1:1)*(hx+.001);
      else v=(v<0?-1:1)*(hz+.001);
      p.x=x+c*u+s*v;
      p.z=z-s*u+c*v;
    }
  };
  // The atlas shows a margin of mountains beyond the playable square.
  // Use the same wall projection as movement, even for rotated cottages.
  LV.atlasPin = function (x,z) {
    const p = {x:LV.clampAxis(x), z:LV.clampAxis(z)};
    LV.slidePastCottages(p);
    return p;
  };
  function buildVillage() {
    LV.cottages.length=0;
    const g = new THREE.Group();
    const slate=new THREE.MeshLambertMaterial({color:0x396665});
    const plum=new THREE.MeshLambertMaterial({color:0x6a435b});
    const spots = [
      [-15,57,.18,.92,slate],[-5.4,53,.12,.92,M.roof],
      [7,53,-.12,.95,M.roofBlue],[14,61,-.35,.84,plum],
      [-16,71,.5,.89,M.roof],[11,71,-.43,.9,slate],
      [-10,81,.14,1,M.roofBlue],[10,82,-.14,1,M.roof],
      [-25,64,.46,.83,plum],[-25,52,.24,.91,M.roofBlue],[0,42,0,.97,M.roof]
    ];
    for(const [x,z,angle,scale,roof] of spots){
      const pane=new THREE.MeshBasicMaterial({color:0x4a4238});
      LV.windowMats.push(pane);
      const house=LV.makeCottage(pane,roof);
      house.position.set(x,heightAt(x,z),z);
      house.rotation.y=angle;
      house.scale.setScalar(scale);
      house.add(box(7.28,2.6,6.21,M.stone,0,-1.33,0));
      house.userData.cottage=new THREE.Box3().setFromObject(house);
      g.add(house);
      LV.cottages.push({x,z,c:Math.cos(angle),s:Math.sin(angle),
        hx:3.71*scale+.58,hz:3.18*scale+.58});
    }
    // Well with a little roof at the village heart.
    const well = new THREE.Group();
    well.position.set(0, heightAt(0, 66), 66);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 1.1, 10, 1, true), M.stone);
    ring.position.y = 0.55; well.add(ring);
    for (const sx of [-1.6, 1.6]) well.add(box(0.22, 3.2, 0.22, M.woodDark, sx, 1.6, 0));
    const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 4), M.roof);
    wellRoof.position.y = 3.8; wellRoof.rotation.y = Math.PI / 4; well.add(wellRoof);
    g.add(well);
    // Village gate arch on the spawn path.
    const gate = new THREE.Group();
    gate.position.set(0, heightAt(0, 92), 92);
    for (const sx of [-3.4, 3.4]) gate.add(box(0.5, 6.4, 0.5, M.woodDark, sx, 3.2, 0));
    gate.add(box(8.6, 0.55, 0.7, M.wood, 0, 6.2, 0));
    gate.add(box(7.2, 0.45, 0.6, M.roof, 0, 7.0, 0));
    const sign = box(2.6, 1.0, 0.14, M.cream, 0, 5.2, 0.4);
    gate.add(sign);
    gate.userData.cottage=new THREE.Box3().setFromObject(gate);
    well.userData.cottage=new THREE.Box3().setFromObject(well);
    g.add(gate);
    g.name = "village";
    return g;
  }

  // ---------- Trees, rocks, flowers ----------
  LV.buildVillage = buildVillage;
  function buildForest(light) {
    const g = new THREE.Group();
    const rand = mulberry(1357);
    const count = light ? 170 : 380;
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 14) {
      const x = (rand() - 0.5) * 330, z = (rand() - 0.5) * 330;
      const h = heightAt(x, z);
      if (h < 0.8 || h > 30) continue;
      if (Math.hypot(x - LV.VILLAGE.x, z - LV.VILLAGE.z) < 26) continue;
      if (Math.hypot(x - LV.TREE.x, z - LV.TREE.z) < 18) continue;
      if (brookDist(x, z) < 6) continue;
      let nearBeacon = false;
      for (const b of LV.BEACONS) if (Math.hypot(x - b.x, z - b.z) < 11) nearBeacon = true;
      if (nearBeacon) continue;
      const tree = new THREE.Group();
      tree.position.set(x, h - 0.2, z);
      const s = 0.8 + rand() * 0.9;
      tree.scale.setScalar(s);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 2.6, 6), M.trunk);
      trunk.position.y = 1.3; tree.add(trunk);
      const snowy = z < -80 || h > 17;
      if (rand() < 0.72) {                                   // pine tiers
        const mat = snowy ? M.pineSnow : M.pine;
        for (let t = 0; t < 3; t++) {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(2.5 - t * 0.65, 3.4, 8), mat);
          cone.position.y = 3.4 + t * 1.9;
          tree.add(cone);
        }
        if (snowy) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 8), M.snow);
          cap.position.y = 8.2; tree.add(cap);
        }
      } else {                                               // broadleaf
        const mat = rand() < 0.3 ? M.blossom : M.leaf;
        for (let p = 0; p < 3; p++) {
          const ball = new THREE.Mesh(new THREE.SphereGeometry(1.9 - p * 0.35, 9, 7), mat);
          ball.position.set((rand() - 0.5) * 1.6, 3.8 + p * 1.15, (rand() - 0.5) * 1.6);
          tree.add(ball);
        }
      }
      tree.rotation.y = rand() * Math.PI * 2;
      g.add(tree);
      placed++;
    }
    // Scattered rocks.
    for (let i = 0; i < (light ? 40 : 90); i++) {
      const x = (rand() - 0.5) * 320, z = (rand() - 0.5) * 320;
      const h = heightAt(x, z);
      if (h < 0.4) continue;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + rand() * 0.9, 0), M.stoneDark);
      rock.position.set(x, h - 0.15, z);
      rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      g.add(rock);
    }
    g.name = "forest";
    return g;
  }

  // Flower meadows that bloom when their beacon wakes.
  LV.meadows = [];
  function buildMeadows(light) {
    const g = new THREE.Group();
    const rand = mulberry(2468);
    const petalColors = [0xf2a7c3, 0xffd166, 0xc3a6ff, 0xff9a7a, 0x9fd8ff];
    LV.BEACONS.forEach((b, bi) => {
      const meadow = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: petalColors[bi] });
      const n = light ? 26 : 60;
      for (let i = 0; i < n; i++) {
        const ang = rand() * Math.PI * 2, dist = 8 + rand() * 17;
        const x = b.x + Math.cos(ang) * dist, z = b.z + Math.sin(ang) * dist;
        const flower = new THREE.Group();
        flower.position.set(x, heightAt(x, z), z);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 4), M.leaf);
        stem.position.y = 0.35; flower.add(stem);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), mat);
        head.position.y = 0.78; flower.add(head);
        flower.scale.setScalar(0.25);
        meadow.add(flower);
      }
      meadow.userData.beacon = bi;
      LV.meadows.push(meadow);
      g.add(meadow);
    });
    g.name = "meadows";
    return g;
  }

  // ---------- The five beacons, each with its own silhouette ----------
  LV.beaconViews = [];
  function buildBeacon(b, index) {
    const g = new THREE.Group();
    const baseY = heightAt(b.x, b.z);
    g.position.set(b.x, baseY, b.z);
    const stripeMat = new THREE.MeshLambertMaterial({ color: b.color });
    // Tapered stone tower with coloured bands.
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.3, 15, 12), M.cream);
    tower.position.y = 7.5; g.add(tower);
    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(2.85 - i * 0.42, 3.05 - i * 0.42, 1.7, 12), stripeMat);
      band.position.y = 3.4 + i * 4.4; g.add(band);
    }
    g.add(box(1.7, 3.0, 0.3, M.woodDark, 0, 1.5, 3.15));        // door
    const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16),
      new THREE.MeshBasicMaterial({ color: b.color }));
    emblem.position.set(0, 3.9, 3.32); g.add(emblem);
    // Lamp room: glass, flame, roof.
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x3a4058, transparent: true, opacity: 0.9 });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 2.5, 10), glassMat);
    glass.position.y = 16.4; g.add(glass);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    flame.position.y = 16.4; flame.visible = false; g.add(flame);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.4, 10), M.roofBlue);
    roof.position.y = 18.9; g.add(roof);
    const light = new THREE.PointLight(b.color, 0, 85, 1.6);
    light.position.y = 16.4; g.add(light);
    // Rotating light beam, shown once lit.
    const beamMat = new THREE.MeshBasicMaterial({
      color: b.color, transparent: true, opacity: 0.09,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 64, 12, 1, true), beamMat);
    beam.rotation.z = Math.PI / 2.25;
    beam.position.set(26, 15.2, 0);
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 16.4;
    beam.position.y = -1.2;
    beamPivot.add(beam);
    beamPivot.visible = false;
    g.add(beamPivot);
    // Signature silhouette per beacon.
    if (b.style === "flag") {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6, 6), M.woodDark);
      pole.position.set(4.6, 3, 2); g.add(pole);
      const flag = box(2.6, 1.1, 0.08, stripeMat, 5.95, 5.3, 2);
      flag.name = "flag"; g.add(flag);
      for (let i = 0; i < 3; i++) {                              // gulls
        const gull = new THREE.Group();
        const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const wl = box(1.5, 0.06, 0.4, wingMat, -0.75, 0, 0);
        const wr = box(1.5, 0.06, 0.4, wingMat, 0.75, 0, 0);
        gull.add(wl, wr);
        gull.userData.orbit = { r: 13 + i * 4, h: 19 + i * 2.5, sp: 0.25 + i * 0.07, ph: i * 2.1 };
        gull.name = "gull";
        g.add(gull);
      }
    } else if (b.style === "eaves") {
      for (let i = 0; i < 3; i++) {
        const eave = new THREE.Mesh(new THREE.ConeGeometry(4.4 - i * 0.9, 1.3, 10), M.roof);
        eave.position.y = 6.5 + i * 4.2; g.add(eave);
      }
    } else if (b.style === "ring") {
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.22, 8, 40), M.gold);
      ringMesh.position.y = 16.4; ringMesh.rotation.x = Math.PI / 2.6;
      ringMesh.name = "starRing"; g.add(ringMesh);
      for (let i = 0; i < 8; i++) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.4), M.gold);
        const a = (i / 8) * Math.PI * 2;
        star.position.set(Math.cos(a) * 4.6, 16.4 + Math.sin(a) * 1.7, Math.sin(a) * 4.6);
        g.add(star);
      }
    } else if (b.style === "crystal") {
      for (let i = 0; i < 5; i++) {
        const cry = new THREE.Mesh(new THREE.OctahedronGeometry(0.8 + (i % 3) * 0.4),
          new THREE.MeshPhongMaterial({ color: 0xbfeaff, shininess: 120, transparent: true, opacity: 0.9 }));
        const a = (i / 5) * Math.PI * 2;
        cry.position.set(Math.cos(a) * 4.4, 1.6, Math.sin(a) * 4.4);
        cry.scale.y = 2.2; g.add(cry);
      }
    } else if (b.style === "wheel") {
      const wheel = new THREE.Group();
      wheel.position.set(4.9, 9.5, 0);
      for (let i = 0; i < 6; i++) {
        const blade = box(0.16, 4.6, 1.0, M.cream, 0, 0, 0);
        blade.rotation.z = (i / 6) * Math.PI;
        wheel.add(blade);
      }
      wheel.name = "windWheel";
      g.add(wheel);
      g.add(box(0.4, 9.5, 0.4, M.woodDark, 4.9, 4.7, -0.7));
    }
    // Porthole windows spiralling up the tower.
    const portMat = new THREE.MeshBasicMaterial({ color: 0x39405c });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + index;
      const port = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), portMat);
      const r = 3.0 - i * 0.22;
      port.position.set(Math.sin(a) * r, 4.6 + i * 3.1, Math.cos(a) * r);
      port.lookAt(port.position.clone().multiplyScalar(2).setY(port.position.y));
      g.add(port);
    }
    g.name = "beacon-" + b.id;
    LV.beaconViews.push({ group: g, flame, light, beamPivot, glassMat, portMat, baseY });
    return g;
  }

  // ---------- Great Tree with hanging lanterns and star vines ----------
  LV.vines = [];
  LV.treeLanterns = [];
  function buildGreatTree() {
    const g = new THREE.Group();
    const baseY = heightAt(LV.TREE.x, LV.TREE.z);
    g.position.set(LV.TREE.x, baseY, LV.TREE.z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.2, 17, 10), M.trunk);
    trunk.position.y = 8.5; g.add(trunk);
    for (let i = 0; i < 6; i++) {                                 // roots
      const a = (i / 6) * Math.PI * 2;
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 6, 6), M.trunk);
      root.position.set(Math.cos(a) * 3.6, 1.2, Math.sin(a) * 3.6);
      root.rotation.z = Math.cos(a) * 0.9;
      root.rotation.x = -Math.sin(a) * 0.9;
      g.add(root);
    }
    const rand = mulberry(777);
    for (let i = 0; i < 9; i++) {                                 // canopy
      const a = rand() * Math.PI * 2, dist = rand() * 8;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(5.5 + rand() * 3.5, 10, 8),
        i % 3 === 0 ? M.blossom : M.leaf);
      ball.position.set(Math.cos(a) * dist, 19 + rand() * 6, Math.sin(a) * dist);
      g.add(ball);
    }
    // Five star vines, one per beacon, blooming at the ending.
    const vineColors = [0xffb84d, 0x7fe0a8, 0x9fd8ff, 0xd8f4ff, 0xff8a5c];
    for (let v = 0; v < 5; v++) {
      const vine = new THREE.Group();
      const a = (v / 5) * Math.PI * 2 + 0.4;
      const mat = new THREE.MeshLambertMaterial({ color: vineColors[v] });
      for (let s = 0; s < 9; s++) {
        const t = s / 8;
        const flower = new THREE.Mesh(new THREE.SphereGeometry(0.42, 7, 6), mat);
        flower.position.set(
          Math.cos(a + t * 2.4) * (4.3 - t * 1.6), 1.5 + t * 15,
          Math.sin(a + t * 2.4) * (4.3 - t * 1.6));
        flower.scale.setScalar(0.2);
        vine.add(flower);
      }
      LV.vines.push(vine);
      g.add(vine);
    }
    // Hanging paper lanterns.
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2, dist = 5 + rand() * 7;
      const lantern = new THREE.Group();
      lantern.position.set(Math.cos(a) * dist, 14 + rand() * 5, Math.sin(a) * dist);
      const shade = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd98a : 0xffb3a0 }));
      shade.scale.y = 0.82;
      lantern.add(shade);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), M.woodDark);
      cord.position.y = 1.4; lantern.add(cord);
      lantern.userData.phase = rand() * 6;
      LV.treeLanterns.push(lantern);
      g.add(lantern);
    }
    const glow = new THREE.PointLight(0xffc98a, 0.9, 60, 1.7);
    glow.position.y = 12; g.add(glow);
    g.name = "greatTree";
    return g;
  }

  // ---------- Branch landmarks ----------
  function buildBranches() {
    const g = new THREE.Group();
    // Pinecone Pavilion: open pavilion among pines.
    const pav = new THREE.Group();
    const p0 = LV.BRANCHES[0];
    pav.position.set(p0.x, heightAt(p0.x, p0.z), p0.z);
    for (const [sx, sz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]])
      pav.add(box(0.4, 4.6, 0.4, M.woodDark, sx, 2.3, sz));
    const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 2.6, 4), M.roof);
    pavRoof.position.y = 6; pavRoof.rotation.y = Math.PI / 4; pav.add(pavRoof);
    pav.add(box(4.6, 0.35, 1.1, M.wood, 0, 1.0, 0));
    g.add(pav);
    // Moon Ridge: crescent arch.
    const moonG = new THREE.Group();
    const p1 = LV.BRANCHES[1];
    moonG.position.set(p1.x, heightAt(p1.x, p1.z), p1.z);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.55, 8, 32, Math.PI * 1.35),
      new THREE.MeshLambertMaterial({ color: 0xf2e3c2 }));
    crescent.position.y = 5.4; crescent.rotation.z = Math.PI * 0.82;
    moonG.add(crescent);
    moonG.add(box(0.6, 3.4, 0.6, M.stone, -2.4, 1.7, 0));
    moonG.add(box(0.6, 3.4, 0.6, M.stone, 2.4, 1.7, 0));
    g.add(moonG);
    // Wind-Letter Terrace: stone pillars that light with progress.
    const wind = new THREE.Group();
    const p2 = LV.BRANCHES[2];
    wind.position.set(p2.x, heightAt(p2.x, p2.z), p2.z);
    LV.windPillars = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pillar = box(0.9, 3.4 + i * 0.5, 0.9, M.stone,
        Math.cos(a) * 5, (3.4 + i * 0.5) / 2, Math.sin(a) * 5);
      wind.add(pillar);
      const capMat = new THREE.MeshBasicMaterial({ color: 0x39405c });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), capMat);
      cap.position.set(Math.cos(a) * 5, 3.9 + i * 0.5, Math.sin(a) * 5);
      wind.add(cap);
      LV.windPillars.push(capMat);
    }
    g.add(wind);
    // Old Posthouse: long house, sign post, mail boxes.
    const post = new THREE.Group();
    const p3 = LV.BRANCHES[3];
    post.position.set(p3.x, heightAt(p3.x, p3.z), p3.z);
    post.rotation.y = -0.6;
    post.add(box(11, 4.6, 6.4, M.cream, 0, 2.3, 0));
    const postRoof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 3.2, 4), M.roofBlue);
    postRoof.position.y = 6.4; postRoof.rotation.y = Math.PI / 4;
    postRoof.scale.set(1.25, 1, 0.8); post.add(postRoof);
    const postWinMat = new THREE.MeshBasicMaterial({ color: 0x4a4238 });
    LV.windowMats.push(postWinMat);
    for (const wx of [-3.6, 0, 3.6]) post.add(box(1.5, 1.5, 0.12, postWinMat, wx, 2.7, 3.24));
    post.add(box(0.3, 4.4, 0.3, M.woodDark, 7, 2.2, 3));
    post.add(box(2.8, 0.9, 0.14, M.cream, 7, 4.0, 3));
    for (let i = 0; i < 3; i++) post.add(box(0.9, 1.1, 0.7, M.roof, -4 + i * 1.4, 0.8, 4.2));
    g.add(post);
    g.name = "branches";
    return g;
  }

  // ---------- Brook bridge, trail lamps, path stones ----------
  function buildBridgeAndLamps(light) {
    const g = new THREE.Group();
    // Wooden arch bridge over the brook near the Great Tree.
    const bridge = new THREE.Group();
    bridge.position.set(bridgeX, bridgeY, bridgeZ);
    bridge.rotation.y = bridgeYaw;
    for (let i = 0; i < 9; i++) {
      const t = (i / 8 - 0.5) * 11;
      const plank = box(1.15, 0.22, 3.4, M.wood, t, arch(t), 0);
      plank.rotation.z = -Math.sin(t / 11 * Math.PI) * 0.32;
      bridge.add(plank);
    }
    for (const side of [-1.6, 1.6]) {
      for (let i = 0; i < 6; i++) {
        const t = (i / 5 - 0.5) * 10.4;
        bridge.add(box(0.16, 1.1, 0.16, M.woodDark, t, arch(t) + 0.6, side));
      }
    }
    g.add(bridge);
    // Trail lamps along the courier routes.
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    const routes = [
      [LV.SPAWN, LV.VILLAGE], [LV.VILLAGE, LV.BEACONS[0]], [LV.VILLAGE, LV.BEACONS[4]],
      [LV.VILLAGE, LV.TREE], [LV.TREE, LV.BEACONS[1]], [LV.TREE, LV.BEACONS[2]],
      [LV.TREE, LV.BEACONS[3]], [LV.VILLAGE, LV.BRANCHES[2]],
    ];
    LV.trailLamps = [];
    for (const [a, b] of routes) {
      const steps = light ? 5 : 8;
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const x = a.x + (b.x - a.x) * t + Math.sin(t * 9) * 2.2;
        const z = a.z + (b.z - a.z) * t;
        const lamp = new THREE.Group();
        const water = LV.waterAt(x, z), ground = heightAt(x, z);
        const floating = water > ground + 0.45;
        lamp.position.set(x, floating ? water : ground, z);
        if (floating) {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.39, 0.24, 8), M.wood);
          base.position.y = 0.025;
          lamp.add(base);
        } else {
          lamp.add(box(0.18, 2.3, 0.18, M.woodDark, 0, 1.15, 0));
        }
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 9, 7), lampMat);
        bulb.userData.floating = floating;
        bulb.position.y = floating ? 0.58 : 2.5;
        lamp.add(bulb);
        LV.trailLamps.push(bulb);
        g.add(lamp);
      }
    }
    // A single painted falloff serves both paper shades and their pools of light.
    const paper=document.createElement("canvas");
    paper.width=paper.height=96;
    const ctx=paper.getContext("2d"),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
    for(const [stop,alpha] of [[0,1],[.19,.68],[.46,.24],[.75,.065],[1,0]])
      gradient.addColorStop(stop,"rgba(255,255,255,"+alpha+")");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
    const glow=new THREE.CanvasTexture(paper);
    const count=LV.trailLamps.length,coords=[];
    const cap=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.49,.23,8),M.roof,count*2);
    const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(4.8,4.8),
      new THREE.MeshBasicMaterial({map:glow,color:0xffb34e,transparent:true,opacity:.39,
        blending:THREE.AdditiveBlending,depthWrite:false}),count);
    const pose=new THREE.Object3D();
    LV.trailLamps.forEach((bulb,i)=>{
      const {x,y,z}=bulb.parent.position;
      bulb.scale.set(.92,1.34,.92);
      const center = y + bulb.position.y;
      coords.push(x,center,z);
      pose.position.set(x,center+.46,z);
      pose.rotation.set(0,0,0);pose.updateMatrix();
      cap.setMatrixAt(i*2,pose.matrix);
      pose.position.y=center-.41;pose.scale.set(.61,.55,.61);
      pose.rotation.z=Math.PI;pose.updateMatrix();
      cap.setMatrixAt(i*2+1,pose.matrix);
      const floating=bulb.userData.floating;
      pose.scale.setScalar(floating ? .72 : 1);
      pose.position.y=y+(floating ? .025 : .095);
      const surface=floating ? LV.waterAt : heightAt;
      const normal=new THREE.Vector3(surface(x-1,z)-surface(x+1,z),2,surface(x,z-1)-surface(x,z+1));
      pose.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal.normalize());
      pose.updateMatrix();pools.setMatrixAt(i,pose.matrix);
    });
    const dots=new THREE.BufferGeometry();
    dots.setAttribute("position",new THREE.Float32BufferAttribute(coords,3));
    const halos=new THREE.Points(dots,new THREE.PointsMaterial({map:glow,color:0xffb552,
      size:5.5,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));
    g.add(cap,pools,halos);
    // Broken sandstone path from the gate to the old well.
    const paving=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,.12,7),
      new THREE.MeshLambertMaterial({color:0xd3ae82}),36);
    for(let i=0;i<36;i++){
      const z=87-Math.floor(i/2)*1.08, x=(i%2?1:-1)*.78+.16*Math.sin(i*7);
      pose.position.set(x,heightAt(x,z)+.018,z);
      pose.rotation.set(0,.22*Math.sin(i*3),0);pose.scale.set(.75+.12*Math.cos(i),1,.53);
      pose.updateMatrix();paving.setMatrixAt(i,pose.matrix);
    }
    g.add(paving);
    g.name = "bridgeLamps";
    return g;
  }

  // ---------- Assemble ----------
  LV.buildWorld = function (scene, light) {
    scene.fog = new THREE.Fog(0x2c3560, 130, 460);
    const hemi = new THREE.HemisphereLight(0xbdd0ff, 0x3a4a3a, 0.62);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffb37a, 0.95);
    sun.position.set(-120, 90, -60);
    scene.add(sun);
    const moonLight = new THREE.DirectionalLight(0x9fb8ff, 0.35);
    moonLight.position.set(90, 140, -120);
    scene.add(moonLight);
    const sky = buildSky();
    scene.add(sky);
    const decor = buildMoonAndClouds();
    scene.add(decor);
    scene.add(buildTerrain(light));
    const water = buildWater();
    scene.add(water);
    scene.add(buildVillage());
    scene.add(buildForest(light));
    scene.add(buildMeadows(light));
    LV.BEACONS.forEach((b, i) => scene.add(buildBeacon(b, i)));
    scene.add(buildGreatTree());
    scene.add(buildBranches());
    scene.add(buildBridgeAndLamps(light));
    return { sky, decor, water };
  };
})();
