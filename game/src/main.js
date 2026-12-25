// Lanternfall Vale — main loop: movement, camera, quests, ending.
(function () {
  "use strict";
  const LV = window.LV;
  const $ = (id) => document.getElementById(id);

  // ---------- Boot diagnostics ----------
  if (typeof THREE === "undefined") {
    $("diag").style.display = "flex";
    $("diag").textContent = "WebGL 资源缺失：three.min.js 没有载入。请完整解压后打开 game/index.html。";
    return;
  }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $("scene"), antialias: true });
  } catch (e) {
    $("diag").style.display = "flex";
    $("diag").textContent = "这个浏览器开不了 WebGL。换桌面 Chrome 打开 game/index.html 试试。";
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const preview = new URLSearchParams(location.search).has("shot");
  const saved = preview ? null : LV.loadGame();
  const state = saved || LV.freshState();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
      && !saved) state.reducedMotion = true;
  LV.Audio.enabled = state.sound !== false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58,
    window.innerWidth / window.innerHeight, 0.1, 1400);
  const world = LV.buildWorld(scene, state.light);
  const courier = LV.buildCourier();
  courier.root.scale.setScalar(1.35);
  scene.add(courier.root);

  // Starfire motes: glowing octahedra with halos.
  const starViews = LV.STARFIRE.map((s, i) => {
    const g = new THREE.Group();
    g.position.set(s.x, s.y, s.z);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42),
      new THREE.MeshBasicMaterial({ color: 0xffe9b8 }));
    g.add(core);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.22,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(halo);
    g.visible = !state.starfire[i];
    scene.add(g);
    return g;
  });

  // Sky lanterns for the ending, and paper birds that guide home.
  const skyLanterns = [];
  for (let i = 0; i < 26; i++) {
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd98a : 0xffb3a0, transparent: true, opacity: 0.95 }));
    lantern.scale.y = 1.2;
    lantern.visible = false;
    lantern.userData = { phase: Math.random() * 6, rise: 0 };
    scene.add(lantern);
    skyLanterns.push(lantern);
  }
  const paperBirds = [];
  for (let i = 0; i < 5; i++) {
    const bird = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff6dd, side: THREE.DoubleSide });
    const wl = LV.box(1.1, 0.04, 0.55, mat, -0.55, 0, 0);
    const wr = LV.box(1.1, 0.04, 0.55, mat, 0.55, 0, 0);
    bird.add(wl, wr);
    bird.userData = { wl, wr, phase: i * 1.3 };
    bird.visible = false;
    scene.add(bird);
    paperBirds.push(bird);
  }

  // ---------- Player state ----------
  const player = {
    pos: new THREE.Vector3(state.pos.x, 0, state.pos.z),
    velY: 0, heading: state.heading || Math.PI,
    grounded: true, swimming: false, speedNorm: 0, lean: 0,
    lanternRaised: false, lanternTimer: 0,
  };
  LV.slidePastCottages(player.pos);
  player.pos.y = LV.groundAt(player.pos.x, player.pos.z);
  const cam = { yaw: player.heading + Math.PI, pitch: 0.34, dist: 15 };
  let snapView=false;
  let playing = false, paused = false, photo = false;
  let destination = null, toastTimer = 0, saveTimer = 0;
  let endingTime = state.delivered ? 30 : -1;

  // ---------- Input ----------
  const keys = {};
  window.addEventListener("keydown", (e) => {
    reconcileShift(e);
    // A key still repeating after blur or a modal is not a fresh press.
    if (e.repeat) return;
    if (!playing) return;
    if(paused){
      keys[e.code]=false;
      if(!e.repeat&&e.code==="Escape"){
        if($("letterOverlay").style.display==="flex")$("btnLetterClose").click();
        else if($("atlasOverlay").style.display==="flex")toggleAtlas(false);
        else togglePause(false);
      }else if(!e.repeat&&e.code==="KeyM"&&$("atlasOverlay").style.display==="flex")toggleAtlas(false);
      return;
    }
    if (/^(Key[WASD]|Arrow|Shift|Space)/.test(e.code)) {
      LV.Touch.reset();
      keys[e.code] = true;
    }
    if (e.code === "KeyE") interact();
    if (e.code === "KeyF") { player.lanternRaised = true; player.lanternTimer = 2.6; }
    if (e.code === "KeyM") toggleAtlas();
    if (e.code === "KeyP") togglePhoto();
    if (e.code === "KeyL") setLang(state.lang === "zh" ? "en" : "zh");
    if (e.code === "Escape") togglePause();
    if (e.code === "Space") e.preventDefault();
  });
  function reconcileShift(e) {
    // Recover a missing keyup using the browser's next modifier snapshot.
    if (!e.shiftKey) keys.ShiftLeft = keys.ShiftRight = false;
  }
  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
    reconcileShift(e);
  });
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") {
      for (const key in keys) keys[key] = false;
      dragging = false;
      lastMouse = null;
    } else reconcileShift(e);
  }, true);

  let dragging = false, lastMouse = null;
  const canvas = $("scene");
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") { dragging = true; lastMouse = { x: e.clientX, y: e.clientY }; }
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging || !lastMouse) return;
    cam.yaw -= (e.clientX - lastMouse.x) * 0.005;
    cam.pitch = Math.min(1.15, Math.max(-0.25, cam.pitch + (e.clientY - lastMouse.y) * 0.004));
    lastMouse = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener("pointerup", () => { dragging = false; lastMouse = null; });
  canvas.addEventListener("wheel", (e) => {
    cam.dist = Math.min(30, Math.max(7, cam.dist + e.deltaY * 0.02));
  }, { passive: true });
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  LV.Touch.init();
  const mobile=document.body.classList.contains("touch");
  $("openMap").onclick=()=>toggleAtlas(true);
  $("openPause").onclick=()=>togglePause(true);
  $("btnAct").onpointerdown=e=>{e.preventDefault();
    if(!nearestInteractable()){player.lanternRaised=true;player.lanternTimer=2.6;}
    else interact();};
  function clearInput(){
    for(const key in keys)keys[key]=false;
    dragging=false; lastMouse=null;
    LV.Touch.reset();
    player.speedNorm = player.lean = 0;
  }
  window.addEventListener("pagehide", clearInput);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearInput(); });
  window.addEventListener("blur",clearInput);
  window.addEventListener("orientationchange",clearInput);

  // ---------- Language + HUD ----------
  function T() { return LV.STR[state.lang]; }
  function litCount() { return state.lit.filter(Boolean).length; }
  function starCount() { return state.starfire.filter(Boolean).length; }

  function currentTarget() {
    if (destination) return destination;
    const next = LV.BEACONS.findIndex((b, i) => !state.lit[i]);
    if (next >= 0) return LV.BEACONS[next];
    if (starCount() < 12 && !state.delivered) {
      let best = null, bestD = 1e9;
      LV.STARFIRE.forEach((s, i) => {
        if (state.starfire[i]) return;
        const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
        if (d < bestD) { bestD = d; best = s; }
      });
      return best;
    }
    if (!state.delivered) return LV.TREE;
    return null;
  }

  function refreshText() {
    const t = T();
    const zh=state.lang==="zh";
    $("openMap").textContent=zh?"地图":"Map";
    $("openPause").textContent=zh?"暂停":"Pause";
    $("btnRun").textContent=zh?"跑":"Run";
    $("btnJump").textContent=zh?"跳跃":"Jump";
    $("btnAct").textContent=zh?"互动":"Act";
    $("gameTitle").textContent = t.title;
    $("gameSub").textContent = t.sub;
    $("btnStart").textContent = t.start;
    $("btnContinue").textContent = t.cont;
    $("btnContinue").style.display = saved && saved.started ? "" : "none";
    $("btnLang").textContent = t.lang;
    $("questTitle").textContent = state.lang === "zh" ? "灯落谷 · 送信" : "Lanternfall Vale";
    $("controlsHint").innerText = t.hint;
    $("mapLabel").textContent = t.mapLabel;
    $("btnLetterClose").textContent = t.close;
    $("atlasTitle").textContent = t.atlas;
    $("btnAtlasMain").textContent = t.atlasMain;
    $("btnAtlasClose").textContent = t.close;
    $("pauseTitle").textContent = t.pause;
    $("btnResume").textContent = t.resume;
    $("btnHome").textContent = t.home;
    $("btnSaveExport").textContent = t.exportSave;
    $("btnSaveImport").textContent = t.importSave;
    $("btnQuality").textContent = t.quality + (state.light ? t.qualityLight : t.qualityFull);
    $("btnMotion").textContent = t.motion + (state.reducedMotion ? t.on : t.off);
    $("btnSound").textContent = t.sound + (state.sound ? t.on : t.off);
    $("btnRestart").textContent = t.restart;
    refreshQuest();
  }

  function refreshQuest() {
    const t = T();
    const next = LV.BEACONS.findIndex((b, i) => !state.lit[i]);
    let text;
    if (!state.started) text = t.questStart;
    else if (next >= 0) {
      const b = LV.BEACONS[next];
      text = t.questBeacon(state.lang === "zh" ? b.zh : b.en);
    } else if (!state.delivered && starCount() < 12) text = t.questStar(12 - starCount());
    else if (!state.delivered) text = t.questTree;
    else text = t.questFree;
    $("questText").textContent = mobile ? text.replace("按 E","靠近后点「点灯」").replace("press E","tap Light") : text;
    $("litCount").textContent = litCount();
    $("starCount").textContent = starCount();
    $("letterCount").textContent = litCount();
    const pips = $("beaconPips");
    pips.innerHTML = "";
    state.lit.forEach((lit) => {
      const pip = document.createElement("div");
      pip.className = "pip" + (lit ? " lit" : "");
      pips.appendChild(pip);
    });
  }

  function setLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    refreshText();
    persist();
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.style.display = "block";
    toastTimer = 3.6;
  }

  function persist() {
    state.pos = { x: player.pos.x, z: player.pos.z };
    state.heading = player.heading;
    if(!preview) LV.saveGame(state);
  }

  // Apply lit state to beacon views, windows, meadows, pillars.
  function applyProgress() {
    LV.beaconViews.forEach((view, i) => {
      const lit = state.lit[i];
      view.flame.visible = lit;
      view.beamPivot.visible = lit;
      view.light.intensity = lit ? 2.2 : 0;
      view.glassMat.color.set(lit ? 0xffd98a : 0x3a4058);
      view.portMat.color.set(lit ? 0xffd98a : 0x39405c);
    });
    const warm = litCount() / 5;
    LV.windowMats.forEach((mat, i) => {
      const on = i / Math.max(1, LV.windowMats.length) < warm + 0.12;
      mat.color.set(on && litCount() > 0 ? 0xffdc91 : (i===6||i===7 ? 0xe09050 : 0x594638));
    });
    if (LV.windPillars) LV.windPillars.forEach((mat, i) => {
      mat.color.set(state.lit[i] ? 0xffd98a : 0x39405c);
    });
    refreshQuest();
  }

  // ---------- Interactions ----------
  function nearestInteractable() {
    let best = null;
    const consider = (kind, x, z, r, data) => {
      const d = Math.hypot(x - player.pos.x, z - player.pos.z);
      if (d < r && (!best || d < best.d)) best = { kind, d, data };
    };
    LV.BEACONS.forEach((b, i) => {
      if (!state.lit[i]) consider("light", b.x, b.z, 7.5, i);
      else consider("read", b.x, b.z, 7.5, i);
    });
    LV.BRANCHES.forEach((b, i) => consider("branch", b.x, b.z, 8, i));
    if (litCount() === 5 && starCount() >= 12 && !state.delivered)
      consider("deliver", LV.TREE.x, LV.TREE.z, 10, -1);
    else consider("tree", LV.TREE.x, LV.TREE.z, 10, -1);
    return best;
  }

  function showLetter(title, body) {
    $("letterTitle").textContent = title;
    $("letterBody").textContent = body;
    $("letterOverlay").style.display = "flex";
    clearInput();
    paused = true;
  }

  function interact() {
    if (!playing || paused) return;
    const near = nearestInteractable();
    if (!near) return;
    const t = T();
    player.lanternRaised = true;
    player.lanternTimer = 2.6;
    if (near.kind === "light") {
      const i = near.data;
      state.lit[i] = true;
      state.started = true;
      LV.Audio.light();
      applyProgress();
      persist();
      const b = LV.BEACONS[i];
      toast(t.lit(state.lang === "zh" ? b.zh : b.en));
      const letter = LV.LETTERS[i][state.lang];
      setTimeout(() => {if(!paused&&state.lit[i])showLetter(letter[0],letter[1]);},900);
    } else if (near.kind === "read") {
      const letter = LV.LETTERS[near.data][state.lang];
      showLetter(letter[0], letter[1]);
    } else if (near.kind === "branch") {
      const i = near.data;
      const b = LV.BRANCHES[i];
      if (!state.keepsakes[i]) {
        state.keepsakes[i] = true;
        LV.Audio.chime();
        toast(t.branchFound(state.lang === "zh" ? b.zh : b.en, t.keepsakes[i]));
        persist();
      } else {
        toast(state.lang === "zh" ? b.zh + "的风里有松香。" : "Pine scent rides the wind at " + b.en + ".");
      }
    } else if (near.kind === "deliver") {
      state.delivered = true;
      endingTime = 0;
      LV.Audio.deliver();
      toast(t.delivered);
      persist();
      refreshQuest();
      const reply = LV.replyLetter(state.lang, state);
      setTimeout(() => {if(!paused&&state.delivered)showLetter(reply[0],reply[1]);},2600);
    } else if(state.delivered) {
      const reply=LV.replyLetter(state.lang,state);
      showLetter(reply[0],reply[1]);
    } else {
      toast(state.lang === "zh"
        ? "巨树的叶子沙沙响，像在数你走过的路。"
        : "The Great Tree rustles, counting the roads you walked.");
    }
  }

  // ---------- Overlays and menus ----------
  function refreshAtlas() {
    const goal=currentTarget(), zh=state.lang==="zh";
    LV.drawAtlas($("atlas"), state, state.lang, destination, goal);
    let note=zh?"点地图标记目的地":"Tap the map to mark a spot";
    if (goal) {
      const name=destination ? (zh?"自选标记":"Custom pin")
        : goal[state.lang] || (zh?"最近的星火":"Nearest spark");
      const dist=Math.round(Math.hypot(goal.x-player.pos.x,goal.z-player.pos.z));
      note=name+" · "+dist+" m\n"+note;
    }
    $("atlasNote").textContent=note;
  }
  function toggleAtlas(force) {
    const el = $("atlasOverlay");
    const show = force !== undefined ? force : el.style.display !== "flex";
    el.style.display = show ? "flex" : "none";
    if(show)clearInput();
    paused = show;
    if (show) {
      state.pos = { x: player.pos.x, z: player.pos.z };
      refreshAtlas();
    }
  }
  function togglePause(force) {
    const el = $("pauseOverlay");
    const show = force !== undefined ? force : el.style.display !== "flex";
    el.style.display = show ? "flex" : "none";
    if(show)clearInput();
    paused = show;
    if (show) refreshText();
  }
  function togglePhoto() {
    clearInput();
    photo = !photo;
    document.body.classList.toggle("photo", photo);
    if (photo) toast(T().photo);
  }

  $("btnStart").addEventListener("click", () => begin(false));
  $("btnContinue").addEventListener("click", () => begin(true));
  $("btnLang").addEventListener("click", () => setLang(state.lang === "zh" ? "en" : "zh"));
  $("btnLetterClose").addEventListener("click", () => {
    $("letterOverlay").style.display = "none";
    paused = false;
  });
  $("btnAtlasClose").addEventListener("click", () => toggleAtlas(false));
  $("btnAtlasMain").addEventListener("click", () => {
    destination = null;
    refreshAtlas();
  });
  $("atlas").addEventListener("click", (e) => {
    const r = e.target.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 400 - 200;
    const z = (e.clientY - r.top) / r.height * 400 - 200;
    destination = LV.atlasPin(x, z);
    state.pos = { x: player.pos.x, z: player.pos.z };
    refreshAtlas();
  });
  $("btnResume").addEventListener("click", () => togglePause(false));
  $("btnHome").addEventListener("click", () => {
    player.pos.set(LV.VILLAGE.x, LV.heightAt(LV.VILLAGE.x, LV.VILLAGE.z), LV.VILLAGE.z + 10);
    togglePause(false);
    persist();
  });
  $("btnSaveExport").addEventListener("click", () => { persist(); LV.exportSave(state); });
  $("btnSaveImport").addEventListener("click", () => $("saveFile").click());
  $("saveFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    LV.importSave(file, (data) => {
      if (!data) { toast(T().badSave); return; }
      Object.assign(state, data);
      LV.slidePastCottages(state.pos);
      player.pos.set(state.pos.x, LV.groundAt(state.pos.x, state.pos.z), state.pos.z);
      starViews.forEach((v, i) => { v.visible = !state.starfire[i]; });
      applyProgress(); refreshText(); persist();
      toast(T().loaded);
      togglePause(false);
    });
  });
  $("btnQuality").addEventListener("click", () => {
    state.light = !state.light;
    persist();
    location.reload();
  });
  $("btnMotion").addEventListener("click", () => {
    state.reducedMotion = !state.reducedMotion;
    persist(); refreshText();
  });
  $("btnSound").addEventListener("click", () => {
    state.sound = !state.sound;
    LV.Audio.enabled = state.sound;
    persist(); refreshText();
  });
  $("btnRestart").addEventListener("click", () => {
    if (!window.confirm(T().restartConfirm)) return;
    const lang = state.lang, light = state.light;
    Object.assign(state, LV.freshState(), { lang, light });
    player.pos.set(LV.SPAWN.x, LV.heightAt(LV.SPAWN.x, LV.SPAWN.z), LV.SPAWN.z);
    starViews.forEach((v) => { v.visible = true; });
    endingTime = -1;
    applyProgress(); refreshText(); persist();
    togglePause(false);
  });

  function begin(continueJourney) {
    snapView=true;
    if (!continueJourney && !state.started) {
      player.pos.set(LV.SPAWN.x, LV.heightAt(LV.SPAWN.x, LV.SPAWN.z), LV.SPAWN.z);
    }
    state.started = true;
    playing = true;
    $("title").style.display = "none";
    LV.Audio.ensure();
    applyProgress();
    persist();
  }

  // Fade-free cutaway on the occupied sightline only. Keep all routes walkable.
  const village=scene.getObjectByName("village");
  const homes=village.children.filter(g=>g.userData.cottage);
  const sight=new THREE.Ray(), hit=new THREE.Vector3();
  function frameVillage(target){
    sight.origin.copy(target);
    sight.direction.subVectors(camera.position,target);
    const limit=sight.direction.length();
    sight.direction.normalize();
    for(const home of homes){
      const bounds=home.userData.cottage;
      home.visible=!(bounds.containsPoint(target) ||
        (sight.intersectBox(bounds,hit)&&hit.distanceTo(target)<limit));
    }
  }

  // ---------- Movement and physics ----------
  function stepPlayer(dt) {
    let ix = 0, iz = 0;
    if (keys.KeyW || keys.ArrowUp) iz -= 1;
    if (keys.KeyS || keys.ArrowDown) iz += 1;
    if (keys.KeyA) ix -= 1;
    if (keys.KeyD) ix += 1;
    if (keys.ArrowLeft) cam.yaw += dt * 1.7;
    if (keys.ArrowRight) cam.yaw -= dt * 1.7;
    ix += LV.Touch.move.x;
    iz += LV.Touch.move.y;
    const len = Math.hypot(ix, iz);
    const moving = len > 0.12;
    const run = keys.ShiftLeft || keys.ShiftRight || LV.Touch.run;
    const speed = (player.swimming ? 5.2 : run ? 13.5 : 8.2) * Math.min(1, len);
    if (moving) {
      const ang = Math.atan2(-ix, -iz) + cam.yaw + Math.PI;
      let diff = ang - player.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.heading += diff * Math.min(1, dt * 10);
      player.lean = THREE.MathUtils.clamp(-diff * 0.35, -0.4, 0.4);
      // Sub-step so slow frames cannot tunnel through slopes.
      const steps = Math.max(1, Math.ceil(speed * dt / 0.35));
      for (let s = 0; s < steps; s++) {
        const nx = player.pos.x + Math.sin(player.heading) * speed * dt / steps;
        const nz = player.pos.z + Math.cos(player.heading) * speed * dt / steps;
        const nh = LV.groundAt(nx, nz);
        if (nh - player.pos.y < 2.6 || !player.grounded) {
          player.pos.x = LV.clampAxis(nx);
          player.pos.z = LV.clampAxis(nz);
          LV.slidePastCottages(player.pos);
        }
      }
    } else {
      player.lean *= 0.9;
    }
    if (!moving) player.speedNorm = 0;
    else {
      const pace = (run ? 1 : .55) * Math.min(1, len);
      player.speedNorm = Math.min(pace, player.speedNorm + dt * 6);
    }
    // Gravity, jumping, swimming buoyancy.
    // Query after movement, so jumping over a bank and stepping onto the
    // bridge switch modes on the same frame as the player's actual crossing.
    const groundH = LV.groundAt(player.pos.x, player.pos.z);
    const waterY = LV.waterAt(player.pos.x, player.pos.z);
    const deep = groundH < waterY - 0.55;
    const inWater = deep && player.pos.y <= waterY + 0.1;
    if (inWater && !player.swimming) LV.Audio.splash();
    player.swimming = inWater;
    const floorY = deep ? waterY - 0.35 : groundH;
    const jump = keys.Space || LV.Touch.jump || LV.Touch.queued;
    LV.Touch.queued=false;
    if (jump && player.grounded && !player.swimming) {
      player.velY = 8.6;
      player.grounded = false;
    }
    if (!player.grounded || player.pos.y > floorY + 0.02) {
      player.velY -= 24 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= floorY) {
        player.pos.y = floorY;
        player.velY = 0;
        player.grounded = true;
      }
    } else {
      player.pos.y += (floorY - player.pos.y) * Math.min(1, dt * 14);
      player.grounded = true;
    }
    if (player.lanternTimer > 0) {
      player.lanternTimer -= dt;
      if (player.lanternTimer <= 0) player.lanternRaised = false;
    }
    // Starfire pickup.
    LV.STARFIRE.forEach((s, i) => {
      if (state.starfire[i]) return;
      if (Math.hypot(s.x - player.pos.x, s.z - player.pos.z) < 2.6
          && Math.abs(s.y - (player.pos.y + 1.4)) < 3.2) {
        state.starfire[i] = true;
        starViews[i].visible = false;
        LV.Audio.chime();
        toast(T().star(starCount()));
        refreshQuest();
        persist();
      }
    });
    if (destination && Math.hypot(destination.x - player.pos.x,
        destination.z - player.pos.z) < 5) destination = null;
  }

  // ---------- Camera ----------
  function stepCamera(dt, t) {
    cam.yaw -= LV.Touch.look.dx * 0.005;
    cam.pitch = Math.min(1.15, Math.max(-0.25, cam.pitch + LV.Touch.look.dy * 0.004));
    LV.Touch.look.dx = 0; LV.Touch.look.dy = 0;
    cam.dist = Math.min(30, Math.max(7, cam.dist + LV.Touch.zoomDelta));
    LV.Touch.zoomDelta = 0;
    const target = new THREE.Vector3(player.pos.x, player.pos.y + 2.6, player.pos.z);
    if (!playing) {
      // Slow title orbit over the village.
      const a = t * 0.05;
      camera.position.set(Math.sin(a) * 52, 24, 66 + Math.cos(a) * 52);
      camera.lookAt(0, 8, 40);
      return;
    }
    const cx = target.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
    const cz = target.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
    let cy = target.y + Math.sin(cam.pitch) * cam.dist;
    cy = Math.max(cy, LV.heightAt(cx, cz) + 1.6);   // keep out of the ground
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), snapView ? 1 : Math.min(1, dt * 7));
    snapView=false;
    camera.lookAt(target);
    frameVillage(target);
  }

  // ---------- Ambient animation ----------
  function animateWorld(t, dt) {
    world.sky.material.uniforms.uTime.value = t;
    const auroraTarget = state.delivered ? 1.0 : 0.25 + litCount() * 0.09;
    const u = world.sky.material.uniforms.uAurora;
    u.value += (auroraTarget - u.value) * Math.min(1, dt * 0.4);
    world.decor.children.forEach((child) => {
      if (child.userData.drift) {
        child.position.x += child.userData.drift * dt * (state.reducedMotion ? 0.2 : 1);
        if (child.position.x > 420) child.position.x = -420;
      }
    });
    world.water.userData.mat.opacity = 0.74 + Math.sin(t * 1.3) * 0.05;
    LV.beaconViews.forEach((view, i) => {
      if (state.lit[i]) {
        view.beamPivot.rotation.y = t * 0.35 + i * 1.4;
        view.flame.scale.setScalar(1 + Math.sin(t * 9 + i) * 0.14);
      }
      view.group.traverse((o) => {
        if (o.name === "flag") o.rotation.y = Math.sin(t * 3.2) * 0.35;
        if (o.name === "windWheel") o.rotation.z = t * 0.8;
        if (o.name === "starRing") o.rotation.z = t * 0.22;
        if (o.name === "gull") {
          const orb = o.userData.orbit;
          const a = t * orb.sp + orb.ph;
          o.position.set(Math.cos(a) * orb.r, orb.h + Math.sin(t * 1.7 + orb.ph) * 1.2,
            Math.sin(a) * orb.r);
          o.rotation.y = -a;
          const flap = Math.sin(t * 7 + orb.ph) * 0.5;
          o.children[0].rotation.z = flap;
          o.children[1].rotation.z = -flap;
        }
      });
    });
    // Meadows bloom once their beacon wakes.
    LV.meadows.forEach((meadow, i) => {
      const target = state.lit[i] ? 1 : 0.25;
      meadow.children.forEach((flower) => {
        const s = flower.scale.x + (target - flower.scale.x) * Math.min(1, dt * 0.8);
        flower.scale.setScalar(s);
      });
    });
    LV.treeLanterns.forEach((lantern) => {
      lantern.rotation.z = Math.sin(t * 1.4 + lantern.userData.phase)
        * (state.reducedMotion ? 0.03 : 0.13);
    });
    starViews.forEach((view, i) => {
      if (!view.visible) return;
      view.rotation.y = t * 1.8 + i;
      view.position.y = LV.STARFIRE[i].y + Math.sin(t * 2 + i * 1.7) * 0.32;
    });
    // Ending: vines bloom, sky lanterns rise, paper birds circle home.
    if (endingTime >= 0) {
      endingTime += dt;
      LV.vines.forEach((vine, vi) => {
        vine.children.forEach((flower, fi) => {
          const start = vi * 0.7 + fi * 0.35;
          const k = Math.min(1, Math.max(0, (endingTime - start) / 2.5));
          flower.scale.setScalar(0.2 + k * (starCount() >= 30 ? 1.25 : 0.95));
        });
      });
      skyLanterns.forEach((lantern, i) => {
        if (endingTime < i * 0.55) return;
        lantern.visible = true;
        lantern.userData.rise += dt * (state.reducedMotion ? 0.8 : 1.9);
        const a = i * 2.4 + endingTime * 0.05;
        lantern.position.set(
          LV.TREE.x + Math.cos(a) * (8 + i * 0.8),
          LV.heightAt(LV.TREE.x, LV.TREE.z) + 6 + lantern.userData.rise,
          LV.TREE.z + Math.sin(a) * (8 + i * 0.8));
      });
      paperBirds.forEach((bird, i) => {
        bird.visible = true;
        const a = t * 0.24 + bird.userData.phase;
        bird.position.set(
          player.pos.x + Math.cos(a) * (13 + i * 2),
          player.pos.y + 9 + Math.sin(t + i) * 1.6,
          player.pos.z + Math.sin(a) * (13 + i * 2));
        bird.rotation.y = -a;
        const flap = Math.sin(t * 6 + i * 2) * 0.55;
        bird.userData.wl.rotation.z = flap;
        bird.userData.wr.rotation.z = -flap;
      });
    }
  }

  // ---------- HUD per frame ----------
  function updateHud() {
    const target = currentTarget();
    state.pos = { x: player.pos.x, z: player.pos.z };
    LV.drawMinimap($("minimap"), state, player.heading, target);
    const dirs = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
    const idx = ((Math.round(-cam.yaw / (Math.PI / 4)) % 8) + 8) % 8;
    let compass = dirs.map((d, i) =>
      i === idx ? '<span class="mark">' + d + "</span>" : d).join(" · ");
    if (target) {
      const dist = Math.round(Math.hypot(target.x - player.pos.x, target.z - player.pos.z));
      const turn=Math.atan2(target.x-player.pos.x,player.pos.z-target.z)+cam.yaw;
      const arrow="↑↗→↘↓↙←↖"[(Math.round(turn*4/Math.PI)%8+8)%8];
      compass=(mobile?"":compass+"　")+arrow+" "+dist+"m";
    }
    $("compass").innerHTML = !target&&mobile?"✦":compass;
    const near = playing ? nearestInteractable() : null;
    $("btnAct").classList.toggle("ready",!!near);
    if(mobile){
      const labels=state.lang==="zh" ? {light:"点灯",read:"读信",deliver:"送信",branch:"探索",tree:state.delivered?"回信":"聆听"} :
        {light:"Light",read:"Read",deliver:"Send",branch:"Visit",tree:state.delivered?"Reply":"Listen"};
      const action=near?labels[near.kind]:(state.lang==="zh"?"举灯":"Lift");
      if($("btnAct").textContent!==action)$("btnAct").textContent=action;
    }
    const prompt = $("prompt");
    if (near && !paused) {
      const t = T();
      const label = near.kind === "light" ? t.promptLight
        : near.kind === "read" ? t.promptRead
        : near.kind === "branch" ? t.promptBranch
        : near.kind === "deliver" ? t.promptDeliver : state.delivered ? t.promptRead : t.promptTalk;
      prompt.innerHTML = (mobile?"":"<b>E</b> ") + label;
      prompt.style.display = "block";
    } else {
      prompt.style.display = "none";
    }
  }

  // ---------- Main loop ----------
  refreshText();
  applyProgress();
  courier.root.position.copy(player.pos);
  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (playing && !paused) {
      stepPlayer(dt);

      saveTimer += dt;
      if (saveTimer > 12) { saveTimer = 0; persist(); }
    }
    courier.root.position.copy(player.pos);
    courier.root.rotation.y = player.heading;
    LV.poseCourier(courier, {
      speed: playing && !paused ? player.speedNorm : 0,
      swimming: player.swimming, grounded: player.grounded,
      lanternRaised: player.lanternRaised, lean: player.lean,
    }, elapsed, dt);
    stepCamera(dt, elapsed);
    animateWorld(elapsed, dt);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) $("toast").style.display = "none";
    }
    if (playing) updateHud();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  // Screenshot presets: ?shot=vale|village|aurora|lighthouse
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot) {
    const presets = {
      vale: { pos: [18, 92], yaw: 0.3, pitch: 0.5, dist: 23, lit: 2 },
      village: { pos: [0, 87], yaw: 0.02, pitch: 0.28, dist: 16, lit: 3 },
      aurora: { pos: [54, -6], yaw: 0.9, pitch: 0.36, dist: 22, lit: 5 },
      lighthouse: { pos: [-76, 54], yaw: 0.72, pitch: 0.3, dist: 23, lit: 1 },
    };
    const p = presets[shot] || presets.vale;
    state.lit = state.lit.map((_, i) => i < p.lit);
    if (shot === "aurora") { state.delivered = true; endingTime = 5; }
    player.pos.set(p.pos[0], LV.heightAt(p.pos[0], p.pos[1]), p.pos[1]);
    player.heading = Math.PI;
    cam.yaw = p.yaw; cam.pitch = p.pitch; cam.dist = p.dist;
    begin(true);
    applyProgress();
  }

  // Exposed for offline verification harnesses.
  window.__lanternfall = { state, player, interact, begin, LV };
})();
