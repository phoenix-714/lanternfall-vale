// Lanternfall Vale — systems: language, letters, saves, sound, maps, touch.
(function () {
  "use strict";
  const LV = window.LV;

  // ---------- Bilingual text ----------
  LV.STR = {
    zh: {
      title: "灯 落 谷", sub: "LANTERNFALL VALE · 橘猫信使的暮色之旅",
      start: "开始送信", cont: "继续旅程", lang: "English",
      questStart: "沿着石径去村里看看，再点亮五座灯塔。收集星火，读守塔人的信。",
      questBeacon: (name) => "前往" + name + "，按 E 点亮它。",
      questStar: (n) => "五塔已亮。再收集 " + n + " 颗星火，就能去巨树投递。",
      questTree: "带着信去巨树下投递吧。",
      questFree: "旅程完成。山谷是你的，慢慢逛，收齐剩下的星火。",
      hint: "WASD 移动 · Shift 奔跑 · 空格 跳 · E 互动 · F 抬灯\n拖动鼠标转镜头 · M 纸地图 · P 拍照 · Esc 暂停",
      promptLight: "点亮灯塔", promptRead: "读信", promptBranch: "看看这里",
      promptDeliver: "投递最后一封信", promptTalk: "听听风声",
      lit: (name) => name + "亮起来了。村里的窗也暖了一格。",
      star: (n) => "星火 " + n + " / 30",
      branchFound: (name, item) => "在" + name + "得到纪念物：" + item,
      delivered: "天灯升起来了。巨树回了你一封信。",
      close: "收好", atlas: "纸质地形图", atlasMain: "回到主任务",
      pause: "暂停", resume: "继续", home: "回村庄",
      exportSave: "导出存档 JSON", importSave: "导入存档 JSON",
      quality: "画质：", qualityFull: "完整", qualityLight: "轻量",
      motion: "减少动态：", on: "开", off: "关",
      sound: "声音：", restart: "重新开始（需确认）",
      restartConfirm: "真的要重新开始吗？当前旅程会备份为上一旅程。",
      saved: "已存档", loaded: "存档已载入", badSave: "存档文件读不了",
      mapLabel: "M · 纸地图", photo: "拍照模式 · 按 P 退出",
      swim: "划水啦。往岸边游就能上岸。",
      keepsakes: ["松果铃", "月牙石", "风信羽", "旧邮戳"],
    },
    en: {
      title: "LANTERNFALL", sub: "VALE · A tabby courier at dusk",
      start: "Begin the round", cont: "Continue", lang: "中文",
      questStart: "Follow the stone path into the village, then light the five beacons. Gather starfire, read the keepers' letters.",
      questBeacon: (name) => "Head to " + name + " and press E to light it.",
      questStar: (n) => "All five beacons burn. Gather " + n + " more starfire, then deliver at the Great Tree.",
      questTree: "Carry the letter to the Great Tree.",
      questFree: "The round is done. The vale is yours — wander, and find the last starfire.",
      hint: "WASD move · Shift run · Space jump · E interact · F lantern\nDrag to orbit · M atlas · P photo · Esc pause",
      promptLight: "Light the beacon", promptRead: "Read the letter",
      promptBranch: "Look around", promptDeliver: "Deliver the last letter",
      promptTalk: "Listen to the wind",
      lit: (name) => name + " is lit. A village window warms with it.",
      star: (n) => "Starfire " + n + " / 30",
      branchFound: (name, item) => "Keepsake from " + name + ": " + item,
      delivered: "Sky lanterns rise. The Great Tree has written back.",
      close: "Put it away", atlas: "Paper Atlas", atlasMain: "Back to main quest",
      pause: "Paused", resume: "Resume", home: "Return to village",
      exportSave: "Export save JSON", importSave: "Import save JSON",
      quality: "Quality: ", qualityFull: "Full", qualityLight: "Light",
      motion: "Reduced motion: ", on: "On", off: "Off",
      sound: "Sound: ", restart: "Restart (asks first)",
      restartConfirm: "Really restart? This journey becomes the backup.",
      saved: "Saved", loaded: "Save loaded", badSave: "That save file could not be read",
      mapLabel: "M · Atlas", photo: "Photo mode · P to exit",
      swim: "Paddling! Swim to the shore to climb out.",
      keepsakes: ["Pinecone bell", "Crescent stone", "Wind feather", "Old postmark"],
    },
  };

  // ---------- Keeper letters ----------
  LV.LETTERS = [
    { zh: ["西岸守塔人的信",
        "小信使：\n海风把信号旗吹得猎猎响，鸥鸟天天来讨鱼干。\n你若点亮我这盏灯，替我向村里人问声好——\n就说西岸的潮汐，今年也准时。"],
      en: ["Letter from the West Shore keeper",
        "Little courier,\nThe sea wind snaps my signal flag and the gulls beg for fish every day.\nWhen you light my lamp, greet the village for me —\ntell them the west tide kept its time again this year."] },
    { zh: ["松落守塔人的信",
        "松针落满了塔檐，像谁撒了一把绿色的雪。\n我把茶温在灯边，等一个路过的人。\n你来了，茶还热着。"],
      en: ["Letter from the Pinefall keeper",
        "Pine needles cover my eaves like a handful of green snow.\nI keep tea warm by the lamp, waiting for someone to pass.\nYou came. The tea is still warm."] },
    { zh: ["北辰守塔人的信",
        "星环转得慢，雪落得也慢。\n我数过，北辰星每晚都比昨晚亮一点。\n大概是因为，有人正在往这边走。"],
      en: ["Letter from the North Star keeper",
        "The star ring turns slowly, and so does the snow.\nI have counted: the north star is brighter every night.\nPerhaps because someone is walking this way."] },
    { zh: ["雪冠守塔人的信",
        "晶簇在塔脚结了一圈，敲起来叮叮响。\n冷是冷，可灯一亮，雪就有了颜色。\n路上小心，围巾系紧些。"],
      en: ["Letter from the Snowcrown keeper",
        "Crystals ring the tower foot and chime when tapped.\nIt is cold, but once the lamp is lit the snow gains colour.\nMind the path, and tie your scarf tight."] },
    { zh: ["烬角守塔人的信",
        "风轮转了一整年，磨坊的面香飘到塔顶。\n烬角的草是暖的，像晒了一天的被子。\n最后一封信，托你送到巨树下。"],
      en: ["Letter from the Ember keeper",
        "The wind wheel has turned all year; flour-scent reaches the tower top.\nEmber grass is warm, like a quilt sunned all day.\nThe last letter is yours to carry to the Great Tree."] },
  ];

  LV.replyLetter = function (lang, state) {
    const stars = state.starfire.filter(Boolean).length;
    const keeps = state.keepsakes.filter(Boolean).length;
    if (lang === "zh") {
      return ["巨树的回信",
        "小信使：\n你点亮了五座灯塔，拾起 " + stars + " 颗星火" +
        (keeps ? "，还带回了 " + keeps + " 件纪念物" : "") + "。\n" +
        (stars >= 30 ? "三十颗星火一颗不少，金色光晕是山谷给你的勋章。\n" : "") +
        "五色星藤为你开花，天灯替你把信送上云端。\n" +
        "回村的路还亮着。慢慢走，不用赶。"];
    }
    return ["Reply from the Great Tree",
      "Little courier,\nYou lit five beacons and gathered " + stars + " starfire" +
      (keeps ? ", and brought back " + keeps + " keepsakes" : "") + ".\n" +
      (stars >= 30 ? "All thirty, none missing — the golden halo is the vale's medal for you.\n" : "") +
      "Five-coloured vines bloom for you; sky lanterns carry your letter up.\n" +
      "The road home is lit. Walk slowly. No hurry."];
  };

  // ---------- Saves: checkpoint, backup, portable JSON ----------
  const SAVE_KEY = "lanternfall-save-v2";
  const BACKUP_KEY = "lanternfall-backup-v2";
  LV.freshState = function () {
    return {
      version: 2, lang: "zh", light: false, reducedMotion: false, sound: true,
      pos: { x: LV.SPAWN.x, z: LV.SPAWN.z }, heading: Math.PI,
      lit: [false, false, false, false, false],
      starfire: new Array(30).fill(false),
      keepsakes: [false, false, false, false],
      delivered: false, started: false,
    };
  };
  LV.saveGame = function (state) {
    try {
      const prev = localStorage.getItem(SAVE_KEY);
      if (prev) localStorage.setItem(BACKUP_KEY, prev);
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) { return false; }
  };
  LV.loadGame = function () {
    for (const key of [SAVE_KEY, BACKUP_KEY]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const data = JSON.parse(raw);
        if (data && data.version === 2 && Array.isArray(data.lit)) {
          return Object.assign(LV.freshState(), data);
        }
      } catch (e) { /* fall through to backup */ }
    }
    return null;
  };
  LV.exportSave = function (state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "lanternfall-save.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  LV.importSave = function (file, done) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (data && data.version === 2 && Array.isArray(data.lit)) {
          done(Object.assign(LV.freshState(), data));
        } else done(null);
      } catch (e) { done(null); }
    };
    reader.onerror = () => done(null);
    reader.readAsText(file);
  };

  // ---------- Gentle synthesized sound ----------
  LV.Audio = {
    ctx: null, enabled: true,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, gain, when) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    },
    chime() { this.tone(1318, 0.7, "sine", 0.07); this.tone(1975, 0.9, "sine", 0.04, 0.08); },
    light() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 1.1, "triangle", 0.07, i * 0.13));
    },
    splash() { this.tone(220, 0.35, "sine", 0.05); this.tone(330, 0.3, "sine", 0.03, 0.07); },
    deliver() {
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) =>
        this.tone(f, 1.6, "triangle", 0.07, i * 0.18));
    },
  };

  // ---------- Paper atlas + minimap drawing ----------
  function worldToMap(x, z, size) {
    return [(x + 200) / 400 * size, (z + 200) / 400 * size];
  }
  LV.drawAtlas = function (canvas, state, lang, destination, goal) {
    const ctx = canvas.getContext("2d");
    const S = canvas.width;
    ctx.fillStyle = "#e8d9b0"; ctx.fillRect(0, 0, S, S);
    // Contour rings from the height field.
    ctx.strokeStyle = "rgba(140,110,60,.45)"; ctx.lineWidth = 1;
    for (let gy = 0; gy < 40; gy++) {
      for (let gx = 0; gx < 40; gx++) {
        const x = gx * 10 - 195, z = gy * 10 - 195;
        const h = LV.heightAt(x, z);
        const band = Math.floor(h / 6);
        if (band !== Math.floor(LV.heightAt(x + 10, z) / 6)
          || band !== Math.floor(LV.heightAt(x, z + 10) / 6)) {
          const [mx, my] = worldToMap(x, z, S);
          ctx.beginPath(); ctx.arc(mx, my, 3, 0, 7); ctx.stroke();
        }
      }
    }
    // Lake and brook.
    ctx.fillStyle = "rgba(70,130,180,.75)";
    const [lx, ly] = worldToMap(LV.LAKE.x, LV.LAKE.z, S);
    ctx.beginPath(); ctx.arc(lx, ly, LV.LAKE.r / 400 * S, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(70,130,180,.8)"; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let z = 78; z >= -70; z -= 6) {
      const cx = 26 + Math.sin(z * 0.02) * 14 - z * 0.28;
      const [mx, my] = worldToMap(cx, z, S);
      if (z === 78) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    }
    ctx.stroke();
    // Trace the real village footprints instead of a fixed line through
    // buildings and unrelated beacons. The shaded rim cannot be entered.
    const k = S / 400, edge = (200 - LV.WALK_LIMIT) * k;
    ctx.fillStyle = "rgba(94,64,42,.23)";
    ctx.beginPath(); ctx.rect(0,0,S,S); ctx.rect(edge,edge,S-2*edge,S-2*edge);
    ctx.fill("evenodd");
    ctx.strokeStyle = "#97643e"; ctx.lineWidth = 1.8;
    ctx.setLineDash([7,5]); ctx.strokeRect(edge,edge,S-2*edge,S-2*edge);
    ctx.setLineDash([]);
    for (const {x,z,c,s,hx,hz} of LV.cottages) {
      const [mx,my] = worldToMap(x,z,S);
      ctx.save();
      ctx.translate(mx,my); ctx.rotate(-Math.atan2(s,c));
      ctx.fillStyle = "#995e43";
      ctx.fillRect(-hx*k,-hz*k,2*hx*k,2*hz*k);
      ctx.fillStyle = "#d99265";
      ctx.fillRect(-hx*k,0,2*hx*k,hz*k);
      ctx.restore();
    }
    // Outline the compass objective without hiding its completion colour.
    if (goal && !destination) {
      const [gx,gy] = worldToMap(goal.x,goal.z,S);
      ctx.strokeStyle = "#ad3426"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(gx,gy,16,0,7); ctx.stroke();
    }
    // Landmarks.
    ctx.font = "600 19px sans-serif"; ctx.textAlign = "center";
    const mark = (p, label, color, r) => {
      const [mx, my] = worldToMap(p.x, p.z, S);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(mx, my, r || 8, 0, 7); ctx.fill();
      ctx.strokeStyle = "#6b4a22"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#4a3418";
      const y = my - (p === LV.VILLAGE ? 55 : 22);
      ctx.lineWidth = 5; ctx.strokeStyle = "#e8d9b0"; ctx.lineJoin = "round";
      ctx.strokeText(label, mx, y);
      ctx.fillText(label, mx, y);
    };
    LV.BEACONS.forEach((b, i) => mark(b, lang === "zh" ? b.zh : b.en,
      state.lit[i] ? "#ffb84d" : "#9a958c", 10));
    LV.BRANCHES.forEach((b) => mark(b, lang === "zh" ? b.zh : b.en, "#7fb069", 7));
    mark(LV.TREE, lang === "zh" ? LV.TREE.zh : LV.TREE.en, "#c93b6b", 11);
    mark(LV.VILLAGE, lang === "zh" ? LV.VILLAGE.zh : LV.VILLAGE.en, "#e07a3f", 9);
    if (destination) {
      const [mx, my] = worldToMap(destination.x, destination.z, S);
      ctx.strokeStyle = "#c93b3b"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx, my, 15, 0, 7); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 10, my); ctx.lineTo(mx + 10, my);
      ctx.moveTo(mx, my - 10); ctx.lineTo(mx, my + 10);
      ctx.stroke();
    }
    // Courier position and north arrow.
    const [px, py] = worldToMap(state.pos.x, state.pos.z, S);
    ctx.fillStyle = "#c93b3b";
    ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#4a3418"; ctx.font = "700 26px sans-serif";
    ctx.fillText("N ↑", S - 52, 42);
  };

  LV.drawMinimap = function (canvas, state, heading, target) {
    const ctx = canvas.getContext("2d");
    const S = canvas.width, C = S / 2, range = 95;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = "rgba(24,34,64,.88)";
    ctx.beginPath(); ctx.arc(C, C, C - 2, 0, 7); ctx.fill();
    const plot = (x, z, color, r) => {
      let dx = (x - state.pos.x) / range * C;
      let dz = (z - state.pos.z) / range * C;
      const d = Math.hypot(dx, dz);
      if (d > C - 10) { dx *= (C - 10) / d; dz *= (C - 10) / d; }
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(C + dx, C + dz, r, 0, 7); ctx.fill();
    };
    LV.BEACONS.forEach((b, i) => plot(b.x, b.z, state.lit[i] ? "#ffb84d" : "#8d93a8", 5));
    LV.BRANCHES.forEach((b) => plot(b.x, b.z, "#7fb069", 3.5));
    plot(LV.TREE.x, LV.TREE.z, "#f2a7c3", 5);
    plot(LV.VILLAGE.x, LV.VILLAGE.z, "#e07a3f", 4);
    LV.STARFIRE.forEach((s, i) => { if (!state.starfire[i]) plot(s.x, s.z, "#ffe9b8", 2); });
    if (target) plot(target.x, target.z, "#ff5c5c", 6);
    // Courier arrow.
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate(Math.atan2(Math.sin(heading), -Math.cos(heading)));
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255,214,150,.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(C, C, C - 3, 0, 7); ctx.stroke();
  };

  // ---------- Touch input: joystick, look drag, pinch ----------
  LV.Touch = {
    move: { x: 0, y: 0 }, look: { dx: 0, dy: 0 }, zoomDelta: 0,
    jump: false, queued: false, run: false, active: false,
    init() {
      const stick = document.getElementById("stick");
      const knob = document.getElementById("stickKnob");
      let stickId = null, lookId = null, lastLook = null;
      const pinch = new Map();
      let pinchDist = 0;
      if ("ontouchstart" in window || navigator.maxTouchPoints > 0)
        document.body.classList.add("touch");

      // A gesture belongs to exactly one contact until it ends. Ignore late
      // events from contacts that were invalidated by a menu or a device swap.
      const owners = new Map();
      const endStick = () => {
        stickId = null;
        this.active = false;
        this.move.x = this.move.y = 0;
        knob.style.transform = "";
      };
      const endAction = (key) => {
        owners.delete(key);
        this[key] = false;
      };
      this.reset = () => {
        endStick();
        endAction("run");
        endAction("jump");
        this.queued = false;
        pinch.clear();
        lookId = lastLook = null;
        this.look.dx = this.look.dy = this.zoomDelta = 0;
      };
      stick.addEventListener("pointerdown", (e) => {
        if (stickId !== null || e.button !== 0) return;
        stick.setPointerCapture(e.pointerId);
        stickId = e.pointerId;
        this.active = true;
      });
      stick.addEventListener("pointermove", (e) => {
        if (e.pointerId !== stickId) return;
        if (!e.buttons) { endStick(); return; }
        const r = stick.getBoundingClientRect();
        const radius = r.width / 2;
        const x = e.clientX - r.left - radius;
        const y = e.clientY - r.top - radius;
        const len = Math.hypot(x, y);
        // Keep a neutral centre even when a thumb drifts a few pixels.
        const power = THREE.MathUtils.clamp((len / radius - .17) / .73, 0, 1);
        this.move.x = power * x / (len || 1);
        this.move.y = power * y / (len || 1);
        const shift = (r.width - knob.offsetWidth) * .5;
        knob.style.transform = "translate(" + this.move.x * shift + "px," + this.move.y * shift + "px)";
      });
      const canvas = document.getElementById("scene");
      canvas.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "touch" || pinch.size >= 2) return;
        canvas.setPointerCapture(e.pointerId);
        pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch.size === 1) { lookId = e.pointerId; lastLook = { x: e.clientX, y: e.clientY }; }
        if (pinch.size === 2) {
          const pts = [...pinch.values()];
          pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          lookId = null;
        }
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!pinch.has(e.pointerId)) return;
        pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch.size === 2) {
          const pts = [...pinch.values()];
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.zoomDelta += (pinchDist - d) * 0.06;
          pinchDist = d;
        } else if (e.pointerId === lookId && lastLook) {
          this.look.dx += e.clientX - lastLook.x;
          this.look.dy += e.clientY - lastLook.y;
          lastLook = { x: e.clientX, y: e.clientY };
        }
      });
      const endLook = (e) => {
        pinch.delete(e.pointerId);
        if(pinch.size===1)[lookId,lastLook]=pinch.entries().next().value;
        else if(!pinch.size)lookId=lastLook=null;
      };
      const release = (e) => {
        if (stickId === e.pointerId) endStick();
        if (pinch.has(e.pointerId)) endLook(e);
        for (const [key,id] of owners) {
          if (e.pointerId !== id) continue;
          endAction(key);
          if (key === "jump" && e.type !== "pointerup") this.queued = false;
        }
      };
      for (const type of ["pointerup","pointercancel","lostpointercapture"])
        window.addEventListener(type, release, true);

      function bind(id, key, input) {
        const el = document.getElementById(id);
        el.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          if (owners.has(key) || e.button !== 0) return;
          el.setPointerCapture(e.pointerId);
          owners.set(key, e.pointerId);
          if (key === "jump") input.queued = true;
          input[key] = true;
        });
        // Captured pointers can leave the target without a pointerleave.
        el.addEventListener("pointermove", (e) => {
          if (owners.get(key) !== e.pointerId) return;
          const r = el.getBoundingClientRect();
          if (!e.buttons || e.clientX < r.left - 10 || e.clientX > r.right + 10 ||
              e.clientY < r.top - 10 || e.clientY > r.bottom + 10) endAction(key);
        });
      }
      bind("btnJump", "jump", this);
      bind("btnRun", "run", this);
    },
  };
})();
