// Lanternfall Vale — game loop: third-person courier, quest of five towers,
// starfire motes, minimap with the route, and screenshot camera presets.
'use strict';

(() => {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  let chinese = !shot && navigator.language.startsWith('zh');
  try {
    const preference=localStorage.getItem('lanternfall.language');
    if (!shot && preference) chinese=preference==='zh';
  } catch { /* language selection also works without storage */ }
  const tr=(en,zh)=>chinese?zh:en;
  const towerName=spot=>tr(spot.name,['西岸灯塔','烬角灯塔','松落灯塔','雪冠灯塔','北辰灯塔'][Vale.TOWERS.indexOf(spot)]);

  const canvas = document.getElementById('scene');
  let renderer;
  try {
    renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  } catch (error) {
    launchNotice('graphics');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.38;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc2acbf, 43, 325);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 2000);

  // dusk lighting: violet sky bounce, low warm sun
  scene.add(new THREE.HemisphereLight(0xe6deff, 0x8c796b, 1.45));
  const sun = new THREE.DirectionalLight(0xffa866, 1.7);
  sun.position.set(-260, 90, 190);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x8d9fe0, 0.5);
  fill.position.set(180, 140, -160);
  scene.add(fill);

  const updateSky=Vale.buildSky(scene);
  const peachFog=new THREE.Color(0xc2acbf),violetFog=new THREE.Color(0x897eae);
  const water = Vale.buildTerrain(scene);
  const flow=Brook.build(scene);
  Vale.buildForest(scene);
  Vale.buildVillage(scene);
  const tree = Vale.buildGreatTree(scene);
  const towers = Vale.TOWERS.map((spot, i) => Vale.buildLighthouse(scene, spot, i));
  const beacons=dressBeacons(scene,towers);
  const letterVines=growLetterVines(tree,towers);
  // Lanterns are far apart. Only the closest lit tower illuminates the foreground.
  const beaconLight=new THREE.PointLight(0xffc46e,0,70,1.5);
  scene.add(beaconLight);
  const routePts = Vale.buildRoute(scene);
  const flight = Vale.buildFlight(scene);
  Vale.shadeLandmarks(scene);
  const motes = Vale.buildStarfire(scene);
  const overlook=buildOverlook(scene,towers);
  const shelfPath=Vale.overlookPath();
  const post=buildPosthouse(scene,tree);
  plantGardens(scene);
  const gifts=makeKeepsakes(scene,tree,tr);
  const fireflies = Vale.buildFireflies(scene);
  fireflies.material.map=Dusk.soft;
  fireflies.material.size=1.12;
  const turf=scene.getObjectByName('meadow').material;
  const moonTint=new THREE.Color(0xaac0e5),dayTint=new THREE.Color(0xffffff);

  const courier = buildCourier();
  scene.add(courier.root);
  const dusk = Dusk.build(scene,courier,towers,motes,tree);

  const floorAt=(x,z)=>Brook.surface(x,z,Math.max(Vale.heightAt(x,z), Vale.WATER_Y-.86));

  // --- player state ---------------------------------------------------------
  const player = {
    pos: new THREE.Vector3(Vale.VILLAGE.x, 0, Vale.VILLAGE.z + 9),
    velY: 0, heading: Math.PI, grounded: true, speedNorm: 0,
  };
  player.pos.y = Vale.heightAt(player.pos.x, player.pos.z);
  let camYaw = .94, camPitch = 0.19, camDist = 13.5;
  let started = false, litCount = 0, starCount = 0, finished = false;
  let elapsed = 0, delivered = false;

  const keys = {};
  let jumpBuffer=0;
  const mobile=navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches;
  document.body.classList.toggle('touch',mobile);
  const touch=valeTouch({
    jump:()=>{if(started&&!paused)jumpBuffer=.14;},
    use:()=>{
      if(!started||paused)return;
      if(litCount && !nearAction())openLetters();
      else tryLightTower();
    },
    menu:()=>setPaused(true),chart:()=>openMap()
  });
  addEventListener('orientationchange',clearInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
  function clearInput() {
    touch.reset();
    dragging=null;pinch=null;tapStart=null;
    jumpBuffer=0;
    for(const code in keys) keys[code]=false;
  }
  addEventListener('keydown', e => {
    if(started&&paused&&e.code==='Tab'){
      const dialog=document.querySelector('[role=dialog]:not([hidden])');
      if(dialog){
        const list=dialog.querySelectorAll('button:not([hidden]):not(:disabled)');
        const first=list[0],last=list[list.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
      return;
    }
    if (started && !e.repeat && letters.visible() && ['KeyB','Escape'].includes(e.code)) {
      closeLetters();
      return;
    }
    if (started && !paused && !e.repeat && e.code==='KeyB') {
      openLetters();
      return;
    }
    if (started && !paused && e.code==='KeyP' && !e.repeat) {
      document.body.classList.toggle('photo');
      return;
    }
    if (started && !e.repeat && (e.code==='KeyM' || e.code==='Escape') && !atlasMenu.hidden) {
      closeMap();
      return;
    }
    if (started && !paused && e.code==='KeyM' && !e.repeat) {
      openMap();
      return;
    }
    if (e.code === 'Escape' && started && !e.repeat) {
      setPaused(!paused);
      return;
    }
    if (!started || paused) return;
    keys[e.code] = true;
    if (e.code === 'Space') {
      e.preventDefault();
      if(!e.repeat)jumpBuffer=.14;
    }
    if(e.code==='KeyR' && !e.repeat) recenter();
    if (started && !e.repeat && e.code === 'KeyE') tryLightTower();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });

  let dragging = null, lastX = 0, lastY = 0;
  addEventListener('blur',clearInput);
  function recenter(){
    camYaw=player.heading-Math.PI;
    camPitch=.19;camDist=13.5;
  }
  let pinch=null,tapStart=null;
  function releaseLook(e){
    if(pinch && e.pointerId===pinch.id){
      pinch=null;
    }else if(e.pointerId===dragging){
      if(tapStart && e.type==='pointerup' && e.timeStamp-tapStart.time<450 &&
        Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)<9){
        document.body.classList.remove('photo');
      }
      tapStart=null;
      // Hand off without interpreting the remaining finger's position as a drag.
      dragging=pinch?pinch.id:null;
      if(pinch){lastX=pinch.x;lastY=pinch.y;pinch=null;}
    }
  }
  addEventListener('pointercancel',releaseLook);
  addEventListener('pointerup',releaseLook);
  canvas.addEventListener('lostpointercapture',releaseLook);
  canvas.addEventListener('pointerdown', e => {
    if(!started||paused)return;
    if(e.pointerType==='touch')canvas.setPointerCapture(e.pointerId);
    if(dragging!==null){
      if(e.pointerType!=='touch'||pinch)return;
      tapStart=null;
      pinch={id:e.pointerId,x:e.clientX,y:e.clientY,zoom:camDist,
        span:Math.max(24,Math.hypot(lastX-e.clientX,lastY-e.clientY))};
      return;
    }
    dragging=e.pointerId;
    lastX=e.clientX;lastY=e.clientY;
    if(e.pointerType==='touch'&&document.body.classList.contains('photo'))
      tapStart={x:lastX,y:lastY,time:e.timeStamp};
  });
  addEventListener('pointermove', e => {
    if(pinch){
      if(e.pointerId===pinch.id){pinch.x=e.clientX;pinch.y=e.clientY;}
      else if(e.pointerId===dragging){lastX=e.clientX;lastY=e.clientY;}
      else return;
      const span=Math.max(24,Math.hypot(lastX-pinch.x,lastY-pinch.y));
      camDist=THREE.MathUtils.clamp(pinch.zoom*pinch.span/span,6.5,30);
      return;
    }
    if (dragging===null||e.pointerId!==dragging) return;
    if(tapStart&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>9)tapStart=null;
    camYaw -= (e.clientX - lastX) * 0.0052;
    camPitch = Math.min(1.25, Math.max(-.92, camPitch + (e.clientY - lastY) * 0.0042));
    lastX = e.clientX; lastY = e.clientY;
  });
  addEventListener('wheel', e => {
    if (!started || paused) return;
    camDist = Math.min(30, Math.max(6.5, camDist + Math.sign(e.deltaY) * 1.6));
  }, { passive: true });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    titlePainted=false;
  });

  const titleEl = document.getElementById('title');
  const letters=createLetters(towers,tr,towerName,gifts,post);
  function openLetters() {
    setPaused(true);
    pauseMenu.hidden=true;
    letters.open(delivered);
  }
  function closeLetters() {
    letters.close();
    setPaused(false);
  }
  document.querySelector('#fold').onclick=closeLetters;
  document.querySelector('#read').onclick=openLetters;
  const saveKey = 'lanternfall.vale.journey.v1';
  const pauseMenu = document.getElementById('pause');
  const saveInfo = document.getElementById('save-info');
  const recover=document.getElementById('recover');
  const backupKey=saveKey+'.previous';
  let backup=null,active=null;
  const restart = document.getElementById('restart');
  const quality = document.getElementById('quality');
  const motion=document.getElementById('motion');
  let calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function setMotion(value) {
    calm=value;
    motion.textContent=tr(calm?'Effects · Reduced':'Effects · Full',calm?'动态效果 · 减少':'动态效果 · 完整');
    fireflies.visible=!calm;
    document.getElementById('toast').style.transition=calm?'none':'';
  }
  motion.onclick=()=>{setMotion(!calm);checkpoint();};
  let paused = false, low = false, saved = null, canSave = !shot;
  function setQuality(value) {
    low = value;
    for(const name of ['pine-crowns','pine-trunks','guiding-stones','orchard','trail-flowers']){
      scene.getObjectByName(name).setDetail(low);
    }
    scene.getObjectByName('snowfall').geometry.setDrawRange(0,low?140:420);
    renderer.setPixelRatio(low ? Math.min(.8, devicePixelRatio) : Math.min(2,devicePixelRatio));
    quality.textContent = tr('Graphics · ' + (low ? 'Light' : 'Full'),low?'画质 · 轻量':'画质 · 完整');
  }
  function snapshot() {
    return {
      format:saveKey,post:post.found, gifts:gifts.flags(), lights:towers.map(t=>t.lit), stars:motes.map(m=>m.taken),
      x:player.pos.x,z:player.pos.z,yaw:camYaw,elapsed,low,delivered,calm
    };
  }
  function validSave(data) {
    const flags=(a,n)=>Array.isArray(a) && a.length===n && a.every(f=>typeof f==='boolean');
    return data && (data.post===undefined||typeof data.post==="boolean") && (data.gifts===undefined||flags(data.gifts,2)) && flags(data.lights,towers.length) && flags(data.stars,motes.length) &&
      [data.x,data.z,data.yaw,data.elapsed].every(Number.isFinite) &&
      Math.max(Math.abs(data.x),Math.abs(data.z))<=Vale.SIZE*.47 &&
      Math.abs(data.yaw)<1e7 && data.elapsed>=0 && data.elapsed<1e9;
  }
  function checkpoint() {
    if (!started || !canSave) return;
    try {
      localStorage.setItem(saveKey,JSON.stringify(snapshot()));
    } catch {
      canSave=false;
      toast(tr('Storage unavailable · Session only','无法存档，进度仅本次有效'));
    }
  }
  function localize() {
    document.querySelector('#jump').textContent=tr('Jump','跳跃');
    document.querySelector('#use').textContent=tr('E · Act','E 互动');
    document.querySelector('#chart').textContent=tr('Map','地图');
    document.querySelector('#menu').ariaLabel=tr('Pause','暂停');
    document.documentElement.lang=tr('en','zh-CN');
    const labels=[
      ['#language','简体中文','English'],
      ['#import','Import save','导入存档'],
      ['#export','Export save','导出存档'],
      ['#title .eyebrow','✦　THE LAST LETTER','✦　星灯谷 · 最后一封信'],
      ['#title p','Follow the golden stones to the coast. Five towers await your light.','沿金色石径穿过村门，去海边点亮第一座塔。'],
      ['#title .go',saved?'CONTINUE':'BEGIN JOURNEY',saved?'继续旅程':'踏上旅程'],
      ['#restart','NEW JOURNEY','重新出发'],
      ['#recover','Previous journey','上一段旅程'],
      mobile?['#title .keys','Left stick · Drag to look · Push far to run','左侧摇杆移动 · 推到底奔跑 · 拖动画面转向']:['#title .keys','Esc pause · WASD walk · Shift sprint · Space jump · Drag to look · E interact','WASD 移动 · 拖动转向 · E 互动 · Esc 暂停'],
      ['#quest .sub','dusk settles over the valley of five towers','暮色降临，灯火待明'],
      ['#quest .task','Light five towers · Collect 12 sparks for the Tree','点亮五塔 · 带 12 颗星火到巨树送信'],
      ['#star-label','starfire','星火'],
      ['.cap','M · VALE MAP','M · 山谷地图'],
      ['#pause h2','Rest by the lantern','在灯火旁歇一歇'],
      ['#resume','Resume · Esc','继续旅程 · Esc'],
      ['#read','Letters · B','山谷来信 · B'],
      ['#home','Return to village','返回村庄'],
      ['#center-view','Recenter','回正视角'],
      mobile?['#photo','Photo · tap to exit','取景 · 轻点退出']:['#photo','Hide HUD · P','隐藏界面 · P'],
      mobile?['#camera-keys','Pinch to zoom · Lower right to interact','双指缩放 · 右下角点灯、寄信或读信']:['#camera-keys','I J K L · Camera   /   R · Recenter   /   − + · Zoom','I J K L 旋转视角 · R 回正 · − + 缩放'],
    ];
    for (const [sel,en,zh] of labels) document.querySelector(sel).textContent=tr(en,zh);
    document.querySelector('#hint').innerHTML=tr(
      'WASD walk · Shift sprint · Space jump<br>Drag to look · Wheel zoom · E interact · Esc pause',
      'WASD 移动 · Shift 奔跑 · 空格跳跃<br>拖动转向 · 滚轮缩放 · E 互动 · Esc 暂停');
    if(saved) saveInfo.textContent=saved.lights.filter(Boolean).length+tr(' / 5 towers · ',' / 5 灯塔 · ')+
      saved.stars.filter(Boolean).length+tr(' / 30 starfire',' / 30 星火');
    if(saved&&saved!==active)saveInfo.textContent+=saved===backup?
      tr(' · Continue to restore',' · 继续旅程以恢复备份'):tr(' · Continue to import',' · 点继续旅程后导入');
    atlasMenu.setAttribute('aria-label',tr('Map','山谷地图'));
    pauseMenu.setAttribute('aria-label',tr('Paused','已暂停'));
    setMotion(calm);
    if(saved===backup&&active)recover.textContent=tr('Current journey','当前旅程');
    delete restart.dataset.confirm;
    updateGuide();
  }
  document.getElementById('language').onclick=e=>{
    e.stopPropagation();chinese=!chinese;
    try {localStorage.setItem('lanternfall.language',tr('en','zh'));} catch {}
    localize();
  };
  function loadCheckpoint() {
    if(shot)return;
    function read(key){
      try{
        const data=JSON.parse(localStorage.getItem(key));
        return validSave(data)&&(!data.format||data.format===saveKey)?data:null;
      }catch{return null;}
    }
    active=read(saveKey);
    backup=read(backupKey);
    saved=active||backup;
    restart.hidden=!saved;
    recover.hidden=!active||!backup;
  }
  recover.onclick=e=>{
    e.stopPropagation();
    saved=saved===backup?active:backup;
    localize();
  };
  document.getElementById('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}));
    const link=document.createElement('a');
    link.download='Lanternfall-Vale-save.json';
    link.href=url;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  const fileInput=document.getElementById('save-file');
  fileInput.onclick=e=>e.stopPropagation();
  document.getElementById('import').onclick=e=>{
    e.stopPropagation();
    fileInput.click();
  };
  fileInput.onchange=async()=>{
    const file=fileInput.files[0];
    fileInput.value='';
    if(!file || started)return;
    try {
      if(file.size>8192)throw Error('file too large');
      const data=JSON.parse(await file.text());
      if(started)return;
      if(!validSave(data) || data.format!==saveKey)throw Error('invalid format');
      // Stage progress only. The active checkpoint changes when Continue is clicked.
      saved=data;
      restart.hidden=false;
      localize();

    } catch {
      saveInfo.textContent=tr('Invalid file. Current progress unchanged.','文件无效，原进度未改变。');
    }
  };
  function restore(data) {
    post.restore(data.post);
    gifts.restore(data.gifts);
    camYaw=data.yaw;
    elapsed=data.elapsed;
    setQuality(data.low===true);
    if(typeof data.calm==="boolean")setMotion(data.calm);
    player.pos.set(data.x,floorAt(data.x,data.z),data.z);
    // Saved coordinates can intersect objects added by a later map revision.
    if(Vale.solids.some(o=>separate(player.pos,o,.5,true))) {
      player.pos.set(0,floorAt(0,Vale.VILLAGE.z+9),Vale.VILLAGE.z+9);
    }
    player.heading=camYaw+Math.PI;
    towers.forEach((o,i)=>{ if(data.lights[i]) ignite(o); });
    finished=litCount===towers.length;
    delivered=finished && data.delivered===true && data.stars.filter(Boolean).length>=12;
    if(delivered)letters.remember(5);
    if(finished) document.querySelector('.task').textContent=tr('All five towers shine. Explore freely.','五座灯塔已点亮，自由探索吧。');
    motes.forEach((m,i)=>{
      m.taken=data.stars[i];m.mesh.visible=!m.taken;
      if(m.taken) starCount++;
    });
    starEl.textContent=String(starCount);
  }
  function setPaused(value) {
    paused=value;
    document.body.classList.toggle('held',value);
    if(value)document.body.classList.remove('photo');
    pauseMenu.hidden=!value;
    clearInput();
    if(value) {
      checkpoint();
      document.getElementById('progress').textContent=litCount+tr(' / 5 lights · ',' / 5 灯塔 · ')+starCount+
        tr(' / 30 starfire · ',' / 30 星火 · ')+(canSave?tr('Saved locally','已存档'):tr('Session only','仅本次有效'));
      document.getElementById('resume').focus();
    }
    clock.getDelta();
  }
  titleEl.addEventListener('click', e => {
    if(e.target===restart) {
      if(!restart.dataset.confirm) {
        restart.dataset.confirm='yes';
        restart.textContent=tr('REPLACE SAVED JOURNEY?','再次点击，替换旧存档');
        return;
      }
      saved=null;
    }
    // Protect the current run once per explicit replacement, never on autosave.
    if(active&&saved!==active){
      try{localStorage.setItem(backupKey,JSON.stringify(active));}
      catch{canSave=false;}
    }
    if(saved)restore(saved);
    clock.getDelta();
    started=true;
    camera.clearViewOffset();
    titleEl.style.display='none';
    document.body.classList.remove('intro');
    checkpoint();
    if(!canSave)toast(tr('Session only · Export from Esc','本次无法保存 · 可按 Esc 导出'));
    else if(!saved)toast(mobile?tr('Follow the golden path','沿金色石径去海边'):tr('W to walk · Drag to turn · Follow the gold stones','W 前进 · 拖动转向 · 跟随金色石径'));
    drawMinimap();
  });
  document.getElementById('resume').onclick=()=>setPaused(false);
  document.getElementById('home').onclick=()=>{
    waypoint=null;
    player.pos.set(Vale.VILLAGE.x, Vale.heightAt(0,Vale.VILLAGE.z+9), Vale.VILLAGE.z+9);
    player.velY=0;player.grounded=true;player.heading=Math.PI;
    camYaw=.94;camPitch=.19;camDist=13.5;
    checkpoint();setPaused(false);drawMinimap();
  };
  document.querySelector('#center-view').onclick=()=>{recenter();setPaused(false);};
  document.querySelector('#photo').onclick=()=>{
    setPaused(false);document.body.classList.add('photo');
  };
  quality.onclick=()=>{setQuality(!low);checkpoint();};
  addEventListener('pagehide',checkpoint);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && started && !paused && !shot) setPaused(true);
  });

  // --- HUD -------------------------------------------------------------------
  const towerPips = [...document.querySelectorAll('#towers span')];
  const starEl = document.getElementById('star-count');
  const promptEl = document.getElementById('prompt');
  const toastEl = document.getElementById('toast');
  let toastTimer = 0;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.style.opacity = '0'; }, 3400);
  }

  function nearestUnlitTower() {
    let best = null, bestD = 9.5;
    for (const t of towers) {
      if (t.lit) continue;
      const d = Math.hypot(player.pos.x - t.spot.x, player.pos.z - t.spot.z);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }

  const targetEl = document.getElementById('target');
  const compass = document.getElementById('compass');
  const directions = () => chinese ? ['北','东北','东','东南','南','西南','西','西北'] : ['N','NE','E','SE','S','SW','W','NW'];
  const route = Vale.ROUTE_ORDER.slice(1).map(i => towers[i]);
  const treeDistance=()=>Math.hypot(player.pos.x-Vale.GREAT_TREE.x,player.pos.z-Vale.GREAT_TREE.z);
  let waypoint=null;
  const atlasMenu=document.getElementById('atlas');
  const places=document.getElementById('places');
  const landmarks=[Vale.VILLAGE,Vale.GREAT_TREE,...route.map(o=>o.spot)];
  const label=spot=>spot===Vale.VILLAGE ? tr('Village','村庄') :
    spot===Vale.GREAT_TREE ? tr('Great Tree','巨树') :
    spot===post.center ? tr('Old Post','旧驿站') :
    spot===gifts.items[0].center ? tr('Pine Shelter','松果亭') :
    spot===gifts.items[1].center ? tr('Moon Pass','月牙岭') : towerName(spot);
  function closeMap() {
    atlasMenu.hidden=true;
    setPaused(false);
    drawMinimap();
  }
  let paperMap;
  function openMap() {
    setPaused(true);
    pauseMenu.hidden=true;
    atlasMenu.hidden=false;
    drawMinimap();
    const sheet=document.getElementById('map-sheet').getContext('2d');
    const size=sheet.canvas.width;
    if(!paperMap)paperMap=makeAtlas(routePts,gifts,shelfPath);
    sheet.drawImage(paperMap,0,0,size,size);
    const coord=x=>(x/Vale.SIZE+.5)*size;
    for(const m of motes){
      const p=m.mesh.position;
      if(m.taken||(!finished&&Math.hypot(p.x-player.pos.x,p.z-player.pos.z)>24))continue;
      sheet.save();sheet.translate(coord(p.x),coord(p.z));sheet.rotate(Math.PI/4);
      sheet.fillStyle='#fff5a7';sheet.strokeStyle='#805341';sheet.lineWidth=2;
      sheet.fillRect(-5,-5,10,10);sheet.strokeRect(-5,-5,10,10);sheet.restore();
    }
    places.replaceChildren();
    const h=document.createElement('h2');
    h.textContent=tr('Choose a destination','选择目的地');
    places.append(h);
    function button(text,action,style=''){
      const el=document.createElement('button');
      el.textContent=text;el.className=style;
      el.onclick=()=>{action();closeMap();};
      places.append(el);
    }
    const current=destination();
    // Keep each discovery number stable even if it was visited out of order.
    [...landmarks,...gifts.items.map(o=>o.found?o.center:null),post.found?post.center:null].forEach((o,i)=>{
      if(!o)return;
      const x=coord(o.x),y=coord(o.z);
      const lit=towers.some(t=>t.spot===o && t.lit);
      sheet.fillStyle='#211d40';
      sheet.strokeStyle=o===current?'#fff2ae':'#beab8f';
      sheet.lineWidth=o===current?6:2;
      sheet.beginPath();sheet.arc(x,y,19,0,Math.PI*2);sheet.fill();sheet.stroke();
      sheet.font='bold 23px Georgia';sheet.textAlign='center';
      sheet.fillStyle=lit?'#ffca69':'#fff7db';
      sheet.fillText(String(i+1),x,y+8);
      const metres=Math.round(Math.hypot(o.x-player.pos.x,o.z-player.pos.z));
      button((i+1)+'   '+label(o)+' · '+metres+tr(' m',' 米')+(lit?' ✓':''),
        ()=>{waypoint=o;},o===current?'selected':lit?'done':'');
    });
    sheet.save();
    sheet.translate(coord(player.pos.x),coord(player.pos.z));sheet.rotate(Math.PI-player.heading);
    sheet.fillStyle='#ff8247';sheet.strokeStyle='#fff4dc';sheet.lineWidth=3;
    sheet.beginPath();sheet.moveTo(0,-23);sheet.lineTo(12,12);sheet.lineTo(0,7);sheet.lineTo(-12,12);
    sheet.closePath();sheet.fill();sheet.stroke();sheet.restore();
    const note=document.createElement('small');
    note.textContent=tr('Mint trails · Optional walks','青色支路 · 可自由探索');
    note.style.color='#9ce1d7';
    places.append(note);
    if(finished&&starCount<motes.length){
      button(tr('✦ Nearest starfire','✦ 寻找最近的星火'),()=>{waypoint=nearestSpark();});
    }
    button(tr('Follow quest','跟随任务'),()=>{waypoint=null;});
    button(tr('Close · M / Esc','关闭 · M / Esc'),()=>{});
    (places.querySelector('.selected')||places.querySelector('button')).focus();
  }
  function nearestSpark(){
    let best=null,range=Infinity;
    for(const m of motes){
      if(m.taken)continue;
      const d=Math.hypot(m.mesh.position.x-player.pos.x,m.mesh.position.z-player.pos.z);
      if(d<range){best=m.mesh.position;range=d;}
    }
    return best;
  }
  function destination() {
    const tracked=waypoint&&motes.find(m=>m.mesh.position===waypoint);
    if(tracked){
      if(!tracked.taken)return waypoint;
      waypoint=null;
    }
    if(waypoint && Math.hypot(player.pos.x-waypoint.x,player.pos.z-waypoint.z)<(waypoint===post.center||gifts.items.some(o=>o.center===waypoint)?4:9)) waypoint=null;
    if(waypoint) return waypoint;
    const next=route.find(o=>!o.lit);
    if(next) return next.spot;
    if(!delivered)return starCount>=12?Vale.GREAT_TREE:nearestSpark();
    return null;
  }
  function updateGuide() {
    const next=destination();
    const task=document.querySelector('#quest .task');
    const hint=delivered?tr('Your letter is in the mailbag.','写给你的信已放进邮包。'):
      finished?(starCount>=12?tr('Follow the paper birds home.','跟随纸鸟回到巨树。'):tr('Gather 12 sparks to deliver the letter.','带上 12 颗星火，送出最后一封信。')):
      litCount?tr('B · Read letters　 M · Explore','B 读信　 M 探索支路'):
      tr('Approach the tower and press E.','靠近塔身，按 E 点灯。');
    if(task.textContent!==hint)task.textContent=hint;
    compass.textContent = '◇ ' + directions()[(Math.round(-camYaw * 4/Math.PI)%8+8)%8];
    if (next) {
      const dx=next.x-player.pos.x, dz=next.z-player.pos.z;
      const turn=Math.atan2(dx,-dz)+camYaw;
      const arrow='↑↗→↘↓↙←↖'[(Math.round(turn*4/Math.PI)%8+8)%8];
      const spark=motes.some(m=>m.mesh.position===next);
      const name=spark?tr('Starfire','星火')+(starCount<12?' '+starCount+'/12':''):
        waypoint||next.name?label(next):tr('Great Tree · final letter','巨树 · 最后一封信');
      targetEl.textContent=arrow+' '+name+' · '+Math.round(Math.hypot(dx,dz))+tr(' m',' 米');
    } else if (!delivered) {
      targetEl.textContent=tr('✉ Gather '+(12-starCount)+' more for the Great Tree','✉ 再收集 '+(12-starCount)+' 颗星火前往巨树');
    } else {
      targetEl.textContent=mobile?tr('✉ Delivered · Mail','✉ 已送达 · 点读信'):starCount===30 ? tr('✦ Vale restored · B Read your reply','✦ 山谷重明 · B 读回信') :
        tr('✉ Delivered · B Read your reply','✉ 送达 · B 读回信');
    }
  }

  function ignite(t) {
    t.lit = true;
    letters.remember(towers.indexOf(t));
    t.lampMat.color.set(0xffd98a);
    t.beam.visible = true;
    litCount += 1;
    towerPips[route.indexOf(t)].classList.add('lit');
  }

  const actButton=document.querySelector('#use');
  function nearAction(){
    if(post.near(player.pos))return tr('Send','寄信');
    if(finished&&!delivered&&starCount>=12&&treeDistance()<12)return tr('Send','送信');
    if(nearestUnlitTower())return tr('Light','点灯');
    return '';
  }
  function tryLightTower() {
    if(post.near(player.pos)){
      post.release();courier.greet();checkpoint();
      toast(tr('The old post · Letters fly to the Tree','旧驿站 · 积压的信件飞向巨树'));
      return;
    }
    if (finished && !delivered && starCount>=12 && treeDistance()<12) {
      delivered=true;
      waypoint=null;
      letters.remember(5);
      courier.greet();
      if(!calm){
        const face=Math.atan2(player.pos.x-Vale.GREAT_TREE.x,player.pos.z-Vale.GREAT_TREE.z);
        // Choose the nearest free view of the canopy once, leaving orbit controls free.
        let best=-1;
        gather(player.pos,30);
        for(const step of [0,1,-1,2,-2,3,-3,4,-4,5,-5]){
          const yaw=face+step*.09;
          let reach=0;
          for(let d=1;d<=23;d+=.5){
            probe.set(player.pos.x+Math.sin(yaw)*d,player.pos.y+2.65+.165*d,player.pos.z+Math.cos(yaw)*d);
            if(probe.y<Vale.heightAt(probe.x,probe.z)+.55||
              nearby.some(o=>probe.y<o.top+.3&&separate(probe,o,o.radius<.7?1.7:.4,true)))break;
            reach=d;
          }
          const score=reach-Math.abs(step)*.35;
          if(score>best){best=score;camYaw=yaw;}
        }
        camPitch=-.105;camDist=23;
      }
      toast(mobile?tr('✉ Tap Mail to open your reply','✉ 点右下角「读信」拆开回信'):tr('✉ A letter for you · B to read','✉ 巨树下有一封给你的信 · B 拆开'));
      checkpoint();drawMinimap();
      return;
    }
    const t=nearestUnlitTower();
    if (!t || finished) return;
    courier.greet();
    ignite(t);
    checkpoint();
    if (litCount >= towers.length) {
      finished = true;
      const mins = Math.max(1, Math.round(elapsed / 60));
      document.querySelector(".task").textContent = tr('All five towers shine. Explore freely.','五座灯塔已点亮，自由探索吧。');
      toast(tr('✦ The vale is lit ✦  ' + mins + ' min · ' + starCount + ' starfire','✦ 山谷重明 · '+mins+' 分钟 · '+starCount+' 颗星火'));
    } else {
      toast(towerName(t.spot)+tr(' is lit · ','已点亮 · ')+litCount+' / 5'+(mobile?tr(' · Mail',' · 点读信'):tr(' · B Read',' · B 读信')));
    }
  }

  // --- minimap ---------------------------------------------------------------
  const mapCtx = document.getElementById('minimap').getContext('2d');
  let atlas;
  function drawMinimap() {
    const S = 196, half = Vale.SIZE / 2;
    const px = x => (x / half * 0.5 + 0.5) * S;
    const pz = z => (z / half * 0.5 + 0.5) * S;
    if (!atlas) {
      mapCtx.fillStyle = '#2c4a7d';
      mapCtx.fillRect(0, 0, S, S);
      // island silhouette from the height field
      const cell = 2;
      for (let gy = 0; gy < S / cell; gy++) {
        for (let gx = 0; gx < S / cell; gx++) {
          const x = (gx * cell / S - 0.5) * Vale.SIZE;
          const z = (gy * cell / S - 0.5) * Vale.SIZE;
          const h = Vale.heightAt(x, z);
          if (h <= Vale.WATER_Y) continue;
          mapCtx.fillStyle = Brook.distance(x,z)<0 ? '#58b6cc' : Vale.snowAt(x,z)>.54 || h > 31 ? '#cfd6ea' : h > 15 ? '#6d8a62' : '#4d7a4a';
          mapCtx.fillRect(gx * cell, gy * cell, cell, cell);
        }
      }
      // route
      mapCtx.strokeStyle = 'rgba(255,196,110,0.95)';
      mapCtx.lineWidth = 2;
      mapCtx.setLineDash([5, 4]);
      mapCtx.beginPath();
      routePts.forEach((p, i) => i === 0 ? mapCtx.moveTo(px(p.x), pz(p.z)) : mapCtx.lineTo(px(p.x), pz(p.z)));
      mapCtx.stroke();
      mapCtx.setLineDash([]);
      // village + great tree
      mapCtx.fillStyle = '#fff1dc';
      mapCtx.beginPath(); mapCtx.arc(px(Vale.VILLAGE.x), pz(Vale.VILLAGE.z), 3.4, 0, 7); mapCtx.fill();
      mapCtx.fillStyle = '#7fd08a';
      mapCtx.beginPath(); mapCtx.arc(px(Vale.GREAT_TREE.x), pz(Vale.GREAT_TREE.z), 3.8, 0, 7); mapCtx.fill();
      atlas = document.createElement('canvas');
      atlas.width = atlas.height = S;
      atlas.getContext('2d').drawImage(mapCtx.canvas,0,0);
    } else {
      mapCtx.drawImage(atlas,0,0);
    }
    for(const item of gifts.items){
      mapCtx.strokeStyle=item.found?'#ffe398':'#8ff6eb';
      mapCtx.lineWidth=1;
      mapCtx.beginPath();
      item.points.forEach((p,j)=>j?mapCtx.lineTo(px(p.x),pz(p.z)):mapCtx.moveTo(px(p.x),pz(p.z)));
      mapCtx.stroke();
      mapCtx.strokeRect(px(item.center.x)-2,pz(item.center.z)-2,4,4);
    }
    mapCtx.strokeStyle='#b3dbf7';
    mapCtx.beginPath();
    shelfPath.forEach((p,i)=>i?mapCtx.lineTo(px(p.x),pz(p.z)):mapCtx.moveTo(px(p.x),pz(p.z)));
    mapCtx.stroke();
    // towers
    towers.forEach(t => {
      mapCtx.fillStyle = t.lit ? '#ffc46e' : '#aab2d8';
      mapCtx.beginPath(); mapCtx.arc(px(t.spot.x), pz(t.spot.z), 4.4, 0, 7); mapCtx.fill();
      mapCtx.strokeStyle = 'rgba(20,16,48,0.8)'; mapCtx.lineWidth = 1.2; mapCtx.stroke();
    });
    const next = destination();
    if (next) {
      mapCtx.strokeStyle = '#fff4bc';
      mapCtx.beginPath(); mapCtx.arc(px(next.x),pz(next.z),7,0,7); mapCtx.stroke();
    }
    for (const m of motes) {
      const p = m.mesh.position;
      if (m.taken || (!finished && Math.hypot(p.x-player.pos.x,p.z-player.pos.z)>24)) continue;
      mapCtx.fillStyle = '#ffed96';
      mapCtx.fillRect(px(p.x)-1.2,pz(p.z)-1.2,2.4,2.4);
    }
    updateGuide();
    // player arrow
    mapCtx.save();
    mapCtx.translate(px(player.pos.x), pz(player.pos.z));
    mapCtx.rotate(-player.heading + Math.PI);
    mapCtx.fillStyle = '#ff8c42';
    mapCtx.beginPath();
    mapCtx.moveTo(0, -6.5); mapCtx.lineTo(4.2, 4.5); mapCtx.lineTo(-4.2, 4.5);
    mapCtx.closePath(); mapCtx.fill();
    mapCtx.restore();
  }

  // --- screenshot presets (real renders, staged cameras) ---------------------
  function applyShot(name) {
    started = true;
    titleEl.style.display = 'none';
    document.body.classList.remove('intro');
    if (name === 'snow') {
      player.pos.set(85,0,-75);
      player.heading=Math.PI;
      camYaw=.07;camPitch=.045;camDist=17;
    } else if (name === 'brook') {
      player.pos.set(Brook.bridge.x-2,0,20);
      player.heading=Math.PI/2;
      camYaw=-.44;camPitch=.33;camDist=12;
    } else if (name === 'gate') {
      player.pos.set(-6,0,96);
      player.heading=-1.9;
      camYaw=1.27;camPitch=.12;camDist=10;
    } else if (name === 'village') {
      player.pos.set(2, 0, Vale.VILLAGE.z + 6);
      player.heading = Math.PI + 0.35;
      camYaw = 2.65; camPitch = 0.3; camDist = 15;
    } else if (name === 'tower') {
      const t = towers[0];
      t.lit = true; t.lampMat.color.set(0xffd98a); t.beam.visible = true;
      litCount = 1; towerPips[0].classList.add('lit');
      player.pos.set(t.spot.x + 8, 0, t.spot.z - 13.86);
      player.heading = Math.PI + 2.62;
      camYaw = 2.84; camPitch = .035; camDist = 20;
    } else if (name === 'vale') {
      // high overlook: courier on a shoulder above the village, towers beyond
      player.pos.set(9, 0, 10);
      player.heading = Math.PI - 0.25;
      camYaw = 0.12; camPitch = .045; camDist = 20;
    }
    player.pos.y = floorAt(player.pos.x,player.pos.z);
  }
  if (shot) {
    applyShot(shot);
    if(params.has('photo'))document.body.classList.add('photo');
  }
  else loadCheckpoint();
  if(mobile&&!shot)setQuality(true);
  localize();

  // --- main loop ---------------------------------------------------------------
  const clock = new THREE.Clock();
  let mapTick = 0;

  // Closest point on each rotated footprint. Preserve tangential motion.
  function separate(pos, solid, margin, probe) {
    const dx = pos.x - solid.x, dz = pos.z - solid.z;
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9) return false;
    let x = dx, z = dz, radius = margin;
    if (solid.radius) {
      radius += solid.radius;
    } else {
      const {c, s, w, d} = solid;
      const u = THREE.MathUtils.clamp(c * dx - s * dz, -w, w);
      const v = THREE.MathUtils.clamp(s * dx + c * dz, -d, d);
      x -= c * u + s * v;
      z -= -s * u + c * v;
    }
    const dist = Math.hypot(x,z);
    if (dist >= radius) return false;
    if (!probe && dist > 1e-8) {
      pos.x += x * (radius / dist - 1);
      pos.z += z * (radius / dist - 1);
    }
    return true;
  }

  const focus = new THREE.Vector3(), probe = new THREE.Vector3();
  let boom = camDist, skyline=0;
  // Static obstacles are indexed once. Query a small neighborhood while walking.
  const cells=new Map(), stride=100;
  const bucket=n=>Math.floor(n/12);
  for (const o of Vale.solids) {
    const id=bucket(o.x)+bucket(o.z)*stride;
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(o);
  }
  const nearby=[];
  function gather(pos,range) {
    nearby.length=0;
    for(let x=bucket(pos.x-range);x<=bucket(pos.x+range);x++)
      for(let z=bucket(pos.z-range);z<=bucket(pos.z+range);z++){
        const items=cells.get(x+z*stride);
        if(items) nearby.push(...items);
      }
  }
  let titlePainted=false, simulationTime=0;
  canvas.addEventListener('webglcontextlost',()=>{
    if(started && !paused && !shot)setPaused(true);
  });
  canvas.addEventListener('webglcontextrestored',()=>{titlePainted=false;});
  function step() {
    requestAnimationFrame(step);
    if(paused || (!started && titlePainted)) return;
    // Cap recovery after stalls, but keep movement consistent down to 8 fps.
    // Split slow frames into collision-safe steps and draw the last state once.
    const duration=Math.min(.125,clock.getDelta());
    const count=Math.max(1,Math.ceil(duration/.05));
    for(let i=0;i<count;i++)simulate(duration/count,i===count-1);
  }
  function simulate(dt,draw) {
    simulationTime+=dt;
    const t=calm ? 0 : simulationTime;
    if (started && !finished) elapsed += dt;
    if (started) {
      camYaw+=((keys.KeyJ?1:0)-(keys.KeyL?1:0))*dt*2.1;
      camPitch=THREE.MathUtils.clamp(camPitch+((keys.KeyK?1:0)-(keys.KeyI?1:0))*dt,-.92,1.25);
      camDist=THREE.MathUtils.clamp(camDist+((keys.Minus?1:0)-(keys.Equal?1:0))*dt*11,6.5,30);
    }

    // movement, camera-relative
    let mx = touch.axis.x, mz = touch.axis.z;
    if (started) {
      if (keys.KeyW || keys.ArrowUp) mz -= 1;
      if (keys.KeyS || keys.ArrowDown) mz += 1;
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;
    }
    const moving = mx !== 0 || mz !== 0;
    const sprint = touch.axis.run || keys.ShiftLeft || keys.ShiftRight;
    const afloat=player.grounded && Vale.heightAt(player.pos.x,player.pos.z)<Vale.WATER_Y-.65;
    const speed = afloat ? (sprint?7.8:5.2) : sprint ? 13.5 : 7.2;
    const beforeX=player.pos.x,beforeZ=player.pos.z;
    let turnLean=0;
    if (moving) {
      const len = Math.hypot(mx, mz);
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      const wx = (mx * cos + mz * sin) / len;
      const wz = (-mx * sin + mz * cos) / len;
      // note: forward on screen is -z rotated by camYaw; align heading to travel
      const targetHeading = Math.atan2(-wx, -wz) + Math.PI;
      let diff = targetHeading - player.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turnLean=diff;
      player.heading += diff * Math.min(1, dt * 11);
      gather(player.pos,9);
      for (let i = 0; i < 2; i++) {
        player.pos.x += wx * speed * dt / 2;
        player.pos.z += wz * speed * dt / 2;
        for (const solid of nearby) separate(player.pos, solid, .62, false);
      }
      const bound = Vale.SIZE * 0.47;
      player.pos.x = Math.max(-bound, Math.min(bound, player.pos.x));
      player.pos.z = Math.max(-bound, Math.min(bound, player.pos.z));
    }
    // Use actual displacement so the courier stops running against a wall.
    const travel=Math.hypot(player.pos.x-beforeX,player.pos.z-beforeZ);
    const pace=Math.min(1,travel/(13.5*Math.max(dt,.0001)));
    player.speedNorm+=(pace-player.speedNorm)*(1-Math.exp(-dt*10));

    // gravity + terrain following
    const groundY = floorAt(player.pos.x,player.pos.z);
    if (started && jumpBuffer>0 && player.grounded && !afloat) {
      jumpBuffer=0;
      player.velY = 8.6;
      player.grounded = false;
    }
    jumpBuffer=Math.max(0,jumpBuffer-dt);
    if (!player.grounded) {
      player.velY -= 24 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= groundY) {
        player.pos.y = groundY;
        player.velY = 0;
        player.grounded = true;
      }
    } else {
      // Never sink into uphill slopes. Ease only the downward step.
      player.pos.y=Math.max(groundY,groundY+(player.pos.y-groundY)*Math.exp(-dt*19));
    }

    courier.root.position.copy(player.pos);
    courier.root.rotation.y = player.heading;
    const stream=Brook.distance(player.pos.x,player.pos.z)<.8;
    const surface=stream ? Brook.level(player.pos.z) : Vale.WATER_Y;
    const wet=player.grounded && player.pos.y<surface-.04;
    courier.animate(dt, player.speedNorm, !player.grounded, t,afloat,calm,wet,turnLean);

    probe.copy(player.pos); probe.y += 1.4;
    // starfire motes: bob, spin, collect
    for (const mote of motes) {
      if (mote.taken) continue;
      if(!calm)mote.mesh.rotation.y += dt * 2.4;
      mote.mesh.position.y = mote.base + Math.sin(t * 2.2 + mote.phase) * .25;
      const d = mote.mesh.position.distanceTo(probe);
      if (started && d < 2.1) {
        mote.taken = true;
        mote.mesh.visible = false;
        courier.greet();
        starCount += 1;
        checkpoint();
        starEl.textContent = String(starCount);
        if (starCount === motes.length) toast(tr('✦ All starfire gathered','✦ 集齐所有星火'));
        else if (starCount === 1) toast(mobile?tr('✦ Tap Light near a tower','✦ 星火入灯 · 靠近灯塔点「点灯」'):tr('✦ Starfire collected · Press E at the tower','✦ 星火入灯 · 到塔下按 E 点亮'));
        else if (starCount % 6 === 0) toast(tr('✦ Lantern glow · ','✦ 提灯亮度 · ') + starCount + ' / 30');
      }
    }

    const message=started&&gifts.update(player.pos,t,low);
    if(message){courier.greet();toast(message);checkpoint();}
    courier.lanternLight.intensity *= 1 + starCount / 10;

    // tower prompt + beam shimmer
    const nearbyTower=nearestUnlitTower();
    const atTree=treeDistance()<12 && !delivered;
    promptEl.style.display = started && (nearbyTower || atTree) ? 'block' : 'none';
    if (nearbyTower) promptEl.textContent=(mobile?tr('Light ','点亮'):tr('E · Light ','E · 点亮'))+towerName(nearbyTower.spot);
    else if(atTree) promptEl.textContent=finished && starCount>=12 ?
      (mobile?tr('Deliver the final letter','送出最后一封信'):tr('E · Deliver the final letter','E · 送出最后一封信')) : tr('Final letter · 5 lights + 12 starfire','送信条件 · 点亮五塔，收集 12 颗星火');
    if(started&&post.near(player.pos)){
      promptEl.style.display='block';
      promptEl.textContent=mobile?tr('Send the lost mail','寄出旧驿站的信'):tr('E · Release the forgotten mail','E · 寄出旧驿站的信');
    }
    if(mobile && started){
      const action=nearAction();
      const label=action || (litCount ? tr('Mail','读信') : tr('Act','互动'));
      if(actButton.textContent!==label)actButton.textContent=label;
      actButton.classList.toggle('ready',!!action);
    }
    post.update(player.pos,dt,t,calm,low);
    let nearestLight=70;
    beaconLight.intensity=0;
    towers.forEach((tw, i) => {
      const dist=Math.hypot(tw.spot.x-player.pos.x,tw.spot.z-player.pos.z);
      if(tw.lit && dist<nearestLight){
        nearestLight=dist;
        beaconLight.position.set(tw.spot.x,tw.topY,tw.spot.z);
        beaconLight.intensity=2.2*Math.min(1,(70-dist)/15);
      }
      if (tw.beam.visible) tw.beam.material.opacity = 0.13 + Math.sin(t * 1.6 + i) * 0.035;
    });

    beacons(t,player.pos,low);
    letterVines(dt,delivered,calm);
    flight(finished && !delivered && starCount>=12,t,player.pos);
    dusk(player.pos,groundY,t,dt,starCount,litCount,delivered,wet,surface,pace,calm,low);
    if(overlook(player.pos,t,low)&&started&&!shot){
      toast(tr('Wind Post · '+litCount+' of 5 lights mirrored','风信台 · 石柱映出了 '+litCount+' 座塔的灯光'));
    }
    flow(t,player.pos,low);
    // ambient life
    water.position.y = Vale.WATER_Y + Math.sin(t * 0.7) * 0.045;
    fireflies.material.opacity = 0.6 + Math.sin(t * 1.9) * 0.28;
    fireflies.rotation.y = t * 0.004;

    // camera: orbit behind the courier, kept above the terrain
    focus.copy(player.pos); focus.y += shot==='tower'||shot==='vale'||shot==='snow' ? 5.2 : 2.65;
    // At the horizon, switch from orbiting down to tilting our gaze up.
    // The obstruction probe still follows the physical camera, above the ground.
    // On delivery, lift the boom above the bank while retaining the upward gaze.
    const framing=delivered&&!calm&&!shot?THREE.MathUtils.smoothstep(camDist,16,23):0;
    const orbitPitch=Math.max(-.075+.24*framing,camPitch);
    const bx = Math.sin(camYaw) * Math.cos(orbitPitch);
    const bz = Math.cos(camYaw) * Math.cos(orbitPitch);
    const by = Math.sin(orbitPitch);
    let limit = camDist;
    if (!shot) {
      gather(focus,camDist+7);
      for (let d = .25; d <= camDist; d += .25) {
        probe.set(focus.x + bx*d, focus.y + by*d, focus.z + bz*d);
        if (probe.y < Vale.heightAt(probe.x,probe.z)+.4 ||
            nearby.some(o => probe.y < o.top+.3 && separate(probe,o,.26,true))) {
          limit = Math.max(.25, d-.25);
          break;
        }
      }
    }
    // Retract immediately, ease back out when the path clears.
    boom = Math.min(limit, boom + (limit-boom) * (1-Math.exp(-8*dt)));
    // Keep the courier framed at a wall by trading horizontal space for height.
    const lift=shot ? 0 : Math.max(0,1-boom/6);
    camera.position.set(focus.x + bx*boom, focus.y + by*boom+lift*5, focus.z + bz*boom);
    focus.y-=lift*1.35;
    courier.root.visible = true;
    if(camPitch<orbitPitch) {
      const freeAim=Math.max(0,Math.min(1,(boom-1)/3));
      const horizon=camera.position.y-boom*Math.cos(orbitPitch)*Math.tan(camPitch);
      focus.y+=(horizon-focus.y)*freeAim;
    }
    // Raise the gaze only in the default orbit and only for a tower ahead.
    let framingGoal=0;
    if(started&&!shot&&!calm&&camPitch===.19&&camDist===13.5&&boom>11){
      for(const tower of towers){
        if(tower.lit)continue;
        const x=player.pos.x-tower.spot.x,z=player.pos.z-tower.spot.z;
        const range=Math.hypot(x,z);
        if(range>54||range<8)continue;
        const align=(x*Math.sin(camYaw)+z*Math.cos(camYaw))/range;
        const window=THREE.MathUtils.smoothstep(align,.63,.95)*
          THREE.MathUtils.smoothstep(range,8,19)*(1-THREE.MathUtils.smoothstep(range,32,54));
        framingGoal=Math.max(framingGoal,window*3.45);
      }
    }
    skyline=calm||camPitch!==.19||camDist!==13.5?0:skyline+(framingGoal-skyline)*(1-Math.exp(-dt*4));
    focus.y+=skyline*(1-lift);
    camera.lookAt(focus);

    mapTick += dt;
    if (mapTick > 0.12) { mapTick = 0; drawMinimap(); }

    if(!started){
      camera.clearViewOffset();
      if(innerWidth>=610&&innerWidth/innerHeight>1.2){
        const a=.94;
        camera.position.set(player.pos.x+Math.sin(a)*4.65,player.pos.y+2.17,player.pos.z+Math.cos(a)*4.65);
        camera.lookAt(player.pos.x,player.pos.y+1.68,player.pos.z);
        camera.setViewOffset(innerWidth,innerHeight,-.245*innerWidth,0,innerWidth,innerHeight);
        courier.root.rotation.y=a-.24;
      }else if(mobile&&innerHeight>=580&&innerWidth<=innerHeight){
        const a=.94,d=Math.max(7.2,3.4*innerHeight/innerWidth);
        camera.position.set(player.pos.x+Math.sin(a)*d,player.pos.y+2.65,player.pos.z+Math.cos(a)*d);
        camera.lookAt(player.pos.x,player.pos.y+1.6,player.pos.z);
        camera.setViewOffset(innerWidth,innerHeight,0,.102*innerHeight,innerWidth,innerHeight);
        courier.root.rotation.y=a-.2;
      }
    }
    const night=updateSky(camera,t,dt,litCount,delivered,!!shot);
    turf.color.copy(dayTint).lerp(moonTint,night*.62);
    sun.intensity=1.7-.84*night;
    fill.intensity=.5+.48*night;
    scene.fog.color.copy(peachFog).lerp(violetFog,night);
    if(draw) renderer.render(scene, camera);
    titlePainted=true;
  }
  drawMinimap();
  step();
  window.valeReady=true;
})();
