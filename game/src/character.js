// Lanternfall Vale — the orange tabby courier.
// Built from primitives: tabby stripes, red scarf, paw lantern, swim pose.
(function () {
  "use strict";
  const LV = window.LV;

  const fur = new THREE.MeshLambertMaterial({ color: 0xf2994a });
  const furLight = new THREE.MeshLambertMaterial({ color: 0xffd9a8 });
  const stripeMat = new THREE.MeshLambertMaterial({ color: 0xc96a28 });
  const scarfMat = new THREE.MeshLambertMaterial({ color: 0xc93b3b });
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x2a1c12 });
  const pinkMat = new THREE.MeshLambertMaterial({ color: 0xf2a0a0 });

  function ball(r, mat, x, y, z, sx, sy, sz) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 11), mat);
    m.position.set(x, y, z);
    if (sx) m.scale.set(sx, sy || sx, sz || sx);
    return m;
  }

  LV.buildCourier = function () {
    const root = new THREE.Group();          // feet on the ground
    const body = new THREE.Group();          // bobs and leans
    body.position.y = 0.95;
    root.add(body);

    // Torso: plump belly, cream chest patch.
    body.add(ball(0.62, fur, 0, 0, 0, 1, 1.08, 0.92));
    body.add(ball(0.46, furLight, 0, -0.12, 0.34, 0.82, 1.0, 0.62));
    // Back stripes.
    for (let i = 0; i < 3; i++) {
      const s = ball(0.5, stripeMat, 0, 0.34 - i * 0.3, -0.34, 0.85, 0.22, 0.55);
      body.add(s);
    }
    // Mail satchel on the hip.
    const satchel = LV.box(0.62, 0.52, 0.3,
      new THREE.MeshLambertMaterial({ color: 0x7a4a26 }), -0.62, -0.18, 0.05);
    satchel.rotation.z = 0.16;
    body.add(satchel);
    const letterPeek = LV.box(0.44, 0.3, 0.05,
      new THREE.MeshBasicMaterial({ color: 0xfff6dd }), -0.62, 0.14, 0.05);
    letterPeek.rotation.z = -0.2;
    body.add(letterPeek);

    // Head with folded ears, forehead stripes, whiskers, blinking eyes.
    const head = new THREE.Group();
    head.position.set(0, 0.95, 0.08);
    body.add(head);
    head.add(ball(0.52, fur, 0, 0, 0, 1.05, 0.95, 0.95));
    head.add(ball(0.34, furLight, 0, -0.18, 0.3, 1, 0.72, 0.8));   // muzzle
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.5, 4), fur);
      ear.position.set(side * 0.34, 0.48, -0.02);
      ear.rotation.z = -side * 0.5;                                // folded ear
      ear.rotation.x = -0.35;
      head.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), pinkMat);
      inner.position.set(side * 0.36, 0.44, 0.08);
      inner.rotation.z = -side * 0.5;
      head.add(inner);
      for (let w = 0; w < 3; w++) {                                // whiskers
        const whisker = LV.box(0.55, 0.025, 0.025,
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
          side * 0.55, -0.14 + w * 0.09, 0.42);
        whisker.rotation.z = side * (-0.12 + w * 0.14);
        head.add(whisker);
      }
    }
    for (let i = -1; i <= 1; i++) {                                // forehead stripes
      const s = LV.box(0.09, 0.3, 0.06, stripeMat, i * 0.2, 0.38, 0.44);
      s.rotation.x = -0.4;
      head.add(s);
    }
    const eyes = [];
    for (const side of [-1, 1]) {
      const eye = ball(0.085, darkMat, side * 0.21, 0.1, 0.46, 1, 1.35, 0.6);
      head.add(eye);
      eyes.push(eye);
      const glint = ball(0.03, new THREE.MeshBasicMaterial({ color: 0xffffff }),
        side * 0.18, 0.16, 0.52);
      head.add(glint);
    }
    const nose = ball(0.07, pinkMat, 0, -0.08, 0.56, 1.2, 0.7, 0.6);
    head.add(nose);

    // Red scarf: neck wrap, knot button, flowing tail.
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.17, 9, 18), scarfMat);
    scarf.position.set(0, 0.52, 0.05);
    scarf.rotation.x = Math.PI / 2.15;
    body.add(scarf);
    const button = ball(0.11, LV.M.gold, 0.3, 0.42, 0.42);
    body.add(button);
    const scarfTail = LV.box(0.34, 0.95, 0.09, scarfMat, -0.34, 0.05, -0.42);
    scarfTail.geometry.translate(0, -0.42, 0);
    scarfTail.position.y = 0.48;
    body.add(scarfTail);

    // Arms with paw joints; right paw carries the lantern.
    function buildArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.58, 0.34, 0.05);
      const upper = ball(0.2, fur, 0, -0.3, 0, 0.85, 1.7, 0.85);
      shoulder.add(upper);
      const paw = ball(0.19, furLight, 0, -0.66, 0.03);
      shoulder.add(paw);
      body.add(shoulder);
      return shoulder;
    }
    const armL = buildArm(-1);
    const armR = buildArm(1);

    // Paw lantern: frame, warm core, real light.
    const lantern = new THREE.Group();
    lantern.position.set(0, -0.95, 0.22);
    const core = ball(0.24, new THREE.MeshBasicMaterial({ color: 0xffd98a }), 0, 0, 0, 1, 1.15, 1);
    lantern.add(core);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.16, 8), LV.M.woodDark);
    capTop.position.y = 0.34; lantern.add(capTop);
    const capBot = capTop.clone(); capBot.position.y = -0.34; lantern.add(capBot);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      lantern.add(LV.box(0.05, 0.66, 0.05, LV.M.woodDark,
        Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27));
    }
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 14, Math.PI), LV.M.woodDark);
    handle.position.y = 0.4;
    lantern.add(handle);
    const lanternLight = new THREE.PointLight(0xffc98a, 1.5, 26, 1.8);
    lantern.add(lanternLight);
    armR.add(lantern);

    // Legs and feet.
    function buildLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.3, -0.62, 0);
      hip.add(ball(0.24, fur, 0, -0.22, 0, 0.9, 1.5, 0.9));
      const foot = ball(0.22, furLight, 0, -0.52, 0.12, 1, 0.55, 1.45);
      hip.add(foot);
      body.add(hip);
      return hip;
    }
    const legL = buildLeg(-1);
    const legR = buildLeg(1);

    // Segmented tail with a pale flame-shaped tip.
    const tailSegs = [];
    let parent = body;
    let px = 0, py = -0.35, pz = -0.52;
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Group();
      seg.position.set(px, py, pz);
      const r = 0.19 - i * 0.02;
      seg.add(ball(r, i >= 3 ? furLight : fur, 0, 0.14, -0.1, 1, 1.25, 1));
      if (i === 1 || i === 3) seg.add(ball(r * 0.95, stripeMat, 0, 0.2, -0.12, 1, 0.5, 1));
      parent.add(seg);
      tailSegs.push(seg);
      parent = seg; px = 0; py = 0.3; pz = -0.16;
    }

    root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    return {
      root, body, head, eyes, armL, armR, legL, legR,
      scarfTail, tailSegs, lantern, lanternLight,
    };
  };

  // Pose the courier from movement state. Pure function of time + state.
  LV.poseCourier = function (c, state, t, dt) {
    const speed = state.speed;                 // 0..1 normalised
    const swim = state.swimming;
    const stride = t * (4 + speed * 7);
    const swing = Math.sin(stride) * (0.25 + speed * 0.75);
    if (swim) {
      c.body.rotation.x = 1.15;                // belly-down paddling
      c.body.position.y = 0.55 + Math.sin(t * 2.4) * 0.07;
      c.armL.rotation.x = Math.sin(t * 5.2) * 0.9 - 0.6;
      c.armR.rotation.x = Math.sin(t * 5.2 + Math.PI) * 0.9 - 0.6;
      c.legL.rotation.x = Math.sin(t * 6.4) * 0.55;
      c.legR.rotation.x = Math.sin(t * 6.4 + Math.PI) * 0.55;
      c.head.rotation.x = -0.85;
    } else if (!state.grounded) {
      c.body.rotation.x = -0.12;
      c.body.position.y = 0.98;
      c.armL.rotation.x = -2.4; c.armR.rotation.x = -2.7;   // paws up
      c.legL.rotation.x = 0.55; c.legR.rotation.x = -0.35;
      c.head.rotation.x = -0.15;
    } else {
      c.body.rotation.x = speed * 0.22;
      c.body.position.y = 0.95 + Math.abs(Math.sin(stride)) * 0.09 * speed
        + Math.sin(t * 1.8) * 0.015;                        // idle breath
      c.armL.rotation.x = swing;
      c.armR.rotation.x = state.lanternRaised ? -2.15 : -swing * 0.8 - 0.25;
      c.legL.rotation.x = -swing;
      c.legR.rotation.x = swing;
      c.head.rotation.x = Math.sin(t * 0.7) * 0.05 - speed * 0.08;
    }
    // Lean into turns, scarf and tail trail behind.
    c.body.rotation.z += ((state.lean || 0) - c.body.rotation.z) * Math.min(1, dt * 7);
    c.scarfTail.rotation.x = 0.25 + speed * 0.85 + Math.sin(t * 3.1) * 0.14;
    c.scarfTail.rotation.z = Math.sin(t * 2.3) * 0.18;
    c.tailSegs.forEach((seg, i) => {
      seg.rotation.x = -0.32 + Math.sin(t * 2.6 - i * 0.7) * 0.13;
      seg.rotation.y = Math.sin(t * 1.9 - i * 0.6) * 0.16;
    });
    // Blink every few seconds.
    const blink = (t % 3.7) > 3.55 ? 0.12 : 1;
    for (const eye of c.eyes) eye.scale.y = 1.35 * blink;
    // Lantern flicker and raised glow.
    const flicker = 1.45 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23.7) * 0.07;
    c.lanternLight.intensity = state.lanternRaised ? flicker * 1.9 : flicker;
    c.lantern.rotation.z = Math.sin(stride * 0.5) * 0.16 * (0.3 + speed);
  };
})();
