// Lanternfall Vale R51-R60 layer: wind letters, guide lanterns, atlas pins,
// active objective banner, overlay exclusivity, landscape fit, swim polish.
(function () {
  "use strict";
  var LV = window.LV = window.LV || {};
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  // ---- Windletter: paper letters riding valley thermals (R51) ----
  var windLetters = [];
  function spawnWindLetter(scene, origin, seed) {
    if (!window.THREE || !scene) return null;
    var geo = new THREE.PlaneGeometry(0.55, 0.38, 4, 2);
    var mat = new THREE.MeshBasicMaterial({ color: 0xfff2d8, side: THREE.DoubleSide });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(origin);
    scene.add(mesh);
    var item = { mesh: mesh, seed: seed || Math.random() * 100, age: 0, caught: false };
    windLetters.push(item);
    return item;
  }
  function stepWindLetters(dt, catPos, onCatch) {
    for (var i = 0; i < windLetters.length; i++) {
      var w = windLetters[i];
      if (w.caught) continue;
      w.age += dt;
      var p = w.mesh.position;
      p.x += Math.sin(w.age * 0.7 + w.seed) * dt * 1.6;
      p.z += Math.cos(w.age * 0.53 + w.seed) * dt * 1.3;
      p.y += Math.sin(w.age * 1.9 + w.seed) * dt * 0.55;
      w.mesh.rotation.set(Math.sin(w.age * 2.2) * 0.7, w.age * 1.4, Math.cos(w.age * 1.7) * 0.5);
      if (catPos && p.distanceTo(catPos) < 1.35) {
        w.caught = true;
        w.mesh.visible = false;
        if (onCatch) onCatch(w);
      }
    }
  }

  // ---- Paper guide lanterns drifting toward the active beacon (R57) ----
  var guides = [];
  function spawnGuideLanterns(scene, count) {
    if (!window.THREE || !scene) return guides;
    for (var i = 0; i < (count || 7); i++) {
      var g = new THREE.Group();
      var shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffc978, transparent: true, opacity: 0.92 })
      );
      shell.scale.y = 0.82;
      var cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.07, 8),
        new THREE.MeshBasicMaterial({ color: 0x8a4b2a })
      );
      cap.position.y = 0.2;
      g.add(shell); g.add(cap);
      g.visible = false;
      scene.add(g);
      guides.push({ group: g, phase: i / (count || 7), bob: Math.random() * 6.28 });
    }
    return guides;
  }
  function stepGuideLanterns(dt, from, to, time) {
    guides.forEach(function (gd) {
      if (!from || !to) { gd.group.visible = false; return; }
      gd.phase = (gd.phase + dt * 0.045) % 1;
      var t = gd.phase;
      gd.group.visible = true;
      gd.group.position.set(
        lerp(from.x, to.x, t) + Math.sin(time * 1.3 + gd.bob) * 0.7,
        lerp(from.y, to.y, t) + 1.6 + Math.sin(t * Math.PI) * 2.2 + Math.sin(time * 2 + gd.bob) * 0.18,
        lerp(from.z, to.z, t) + Math.cos(time * 1.1 + gd.bob) * 0.7
      );
      var s = 0.75 + Math.sin(t * Math.PI) * 0.45;
      gd.group.scale.set(s, s, s);
    });
  }

  // ---- River starfire: sparks skimming the brook surface (R54) ----
  var riverSparks = [];
  function spawnRiverStarfire(scene, path) {
    if (!window.THREE || !scene || !path || !path.length) return riverSparks;
    path.forEach(function (pt, idx) {
      var m = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffe9a8 })
      );
      m.position.set(pt.x, pt.y + 0.16, pt.z);
      scene.add(m);
      riverSparks.push({ mesh: m, base: pt.clone(), phase: idx * 0.61 });
    });
    return riverSparks;
  }
  function stepRiverStarfire(time) {
    riverSparks.forEach(function (s) {
      s.mesh.position.y = s.base.y + 0.16 + Math.sin(time * 2.4 + s.phase) * 0.07;
      var tw = 0.8 + Math.sin(time * 3.7 + s.phase * 2) * 0.35;
      s.mesh.scale.set(tw, tw, tw);
    });
  }

  // ---- Swim surface matching + wake rings (R53) ----
  function swimPose(cat, waterY, time) {
    if (!cat) return false;
    var depth = waterY - cat.position.y;
    var swimming = depth > 0.28;
    if (swimming) {
      cat.position.y = lerp(cat.position.y, waterY - 0.34, 0.12);
      cat.rotation.x = lerp(cat.rotation.x, -0.16 + Math.sin(time * 3.1) * 0.045, 0.1);
      cat.rotation.z = Math.sin(time * 2.6) * 0.05;
    } else {
      cat.rotation.x = lerp(cat.rotation.x, 0, 0.14);
      cat.rotation.z = lerp(cat.rotation.z, 0, 0.14);
    }
    return swimming;
  }
  var wakes = [];
  function emitWake(scene, pos) {
    if (!window.THREE || !scene || wakes.length > 26) return;
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.4, 24),
      new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(pos);
    scene.add(ring);
    wakes.push({ mesh: ring, age: 0 });
  }
  function stepWakes(dt) {
    for (var i = wakes.length - 1; i >= 0; i--) {
      var w = wakes[i];
      w.age += dt;
      var s = 1 + w.age * 2.6;
      w.mesh.scale.set(s, s, s);
      w.mesh.material.opacity = Math.max(0, 0.55 - w.age * 0.5);
      if (w.age > 1.15) {
        if (w.mesh.parent) w.mesh.parent.remove(w.mesh);
        wakes.splice(i, 1);
      }
    }
  }

  // ---- Village cutaway: roofs fade when the cat steps indoors (R56) ----
  function stepCutaway(roofs, catPos, radius) {
    if (!roofs || !catPos) return;
    roofs.forEach(function (roof) {
      if (!roof || !roof.material) return;
      var d = roof.position.distanceTo(catPos);
      var target = d < (radius || 4.2) ? 0.14 : 1;
      roof.material.transparent = true;
      roof.material.opacity = lerp(roof.material.opacity == null ? 1 : roof.material.opacity, target, 0.16);
      roof.visible = roof.material.opacity > 0.03;
    });
  }

  // ---- Tabby coat detail: painted stripe texture (R52) ----
  function tabbyTexture() {
    if (!window.THREE || !document.createElement) return null;
    var c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    var x = c.getContext("2d");
    x.fillStyle = "#e8913a"; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "rgba(146,74,24,0.85)";
    x.lineWidth = 9; x.lineCap = "round";
    for (var i = 0; i < 9; i++) {
      x.beginPath();
      x.moveTo(18 + i * 28, 8);
      x.bezierCurveTo(6 + i * 28, 84, 34 + i * 28, 168, 16 + i * 28, 248);
      x.stroke();
    }
    x.fillStyle = "rgba(255,238,214,0.9)";
    x.beginPath(); x.ellipse(128, 214, 74, 42, 0, 0, 6.29); x.fill();
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---- Atlas pins kept outside walls and inside the valley (R60) ----
  function placeAtlasPin(pin, walls, bounds) {
    var p = { x: pin.x, z: pin.z };
    p.x = clamp(p.x, bounds.minX, bounds.maxX);
    p.z = clamp(p.z, bounds.minZ, bounds.maxZ);
    (walls || []).forEach(function (w) {
      var dx = p.x - w.x, dz = p.z - w.z;
      var d = Math.hypot(dx, dz), min = (w.r || 2) + 0.65;
      if (d < min && d > 0.0001) {
        p.x = w.x + dx / d * min;
        p.z = w.z + dz / d * min;
      } else if (d <= 0.0001) {
        p.x = w.x + min;
      }
    });
    p.x = clamp(p.x, bounds.minX, bounds.maxX);
    p.z = clamp(p.z, bounds.minZ, bounds.maxZ);
    return p;
  }

  // ---- Active objective banner (R60) ----
  var banner = null, bannerTimer = 0;
  function showObjective(text, sub) {
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "objectiveBanner";
      banner.style.cssText = "position:fixed;left:50%;top:12%;transform:translateX(-50%);" +
        "z-index:9;pointer-events:none;text-align:center;color:#fff3d6;" +
        "font-family:inherit;text-shadow:0 2px 14px rgba(20,10,40,.75);opacity:0;" +
        "transition:opacity .45s ease;max-width:88vw";
      document.body.appendChild(banner);
    }
    banner.innerHTML = "";
    var h = document.createElement("div");
    h.textContent = text;
    h.style.cssText = "font-size:clamp(19px,3.4vw,30px);letter-spacing:.16em";
    banner.appendChild(h);
    if (sub) {
      var s = document.createElement("div");
      s.textContent = sub;
      s.style.cssText = "font-size:13px;letter-spacing:.28em;color:#ffd696;margin-top:5px";
      banner.appendChild(s);
    }
    banner.style.opacity = "1";
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { banner.style.opacity = "0"; }, 3400);
  }

  // ---- Letter / atlas / pause overlays are mutually exclusive (R58) ----
  var OVERLAYS = ["letterOverlay", "atlasOverlay", "pauseOverlay", "helpOverlay"];
  function openOverlay(id) {
    OVERLAYS.forEach(function (oid) {
      var el = document.getElementById(oid);
      if (!el) return;
      var on = oid === id;
      el.classList.toggle("open", on);
      el.style.display = on ? "" : "none";
    });
    document.body.classList.toggle("overlay-open", !!id);
  }
  function closeOverlays() { openOverlay(null); }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeOverlays();
  });

  // ---- Touch fixes: prevent scroll/zoom stealing the joystick (R55) ----
  function hardenTouch(el) {
    if (!el) return;
    el.style.touchAction = "none";
    ["touchstart", "touchmove"].forEach(function (type) {
      el.addEventListener(type, function (e) {
        if (e.cancelable) e.preventDefault();
      }, { passive: false });
    });
  }
  ["touchUI", "scene"].forEach(function (id) { hardenTouch(document.getElementById(id)); });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });

  // ---- Landscape fit: HUD scales to short wide screens (R60) ----
  function fitLandscape() {
    var w = window.innerWidth, h = window.innerHeight;
    var short = h < 520 && w > h;
    document.body.classList.toggle("landscape-short", short);
    var hud = document.getElementById("hud");
    if (hud) hud.style.fontSize = short ? "12px" : "";
    var mini = document.getElementById("minimapWrap");
    if (mini) mini.style.transform = short ? "scale(.66)" : "";
    if (mini) mini.style.transformOrigin = "top right";
    return short;
  }
  window.addEventListener("resize", fitLandscape);
  window.addEventListener("orientationchange", function () { setTimeout(fitLandscape, 60); });
  fitLandscape();

  LV.r60 = {
    spawnWindLetter: spawnWindLetter,
    stepWindLetters: stepWindLetters,
    spawnGuideLanterns: spawnGuideLanterns,
    stepGuideLanterns: stepGuideLanterns,
    spawnRiverStarfire: spawnRiverStarfire,
    stepRiverStarfire: stepRiverStarfire,
    swimPose: swimPose,
    emitWake: emitWake,
    stepWakes: stepWakes,
    stepCutaway: stepCutaway,
    tabbyTexture: tabbyTexture,
    placeAtlasPin: placeAtlasPin,
    showObjective: showObjective,
    openOverlay: openOverlay,
    closeOverlays: closeOverlays,
    fitLandscape: fitLandscape
  };
})();
