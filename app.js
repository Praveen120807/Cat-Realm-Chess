(() => {
  const Engine = window.ChessEngine;

  const ARENA_THEMES = {
    plaza: {
      sky: 0x1e222e,
      plaza: 0x524940,
      lightSq: 0xd8cfc0,
      darkSq: 0x454652,
      trim: 0x181920
    },
    ember: {
      sky: 0x1a1215,
      plaza: 0x4d3c39,
      lightSq: 0xc2b09b,
      darkSq: 0x4a2323,
      trim: 0x181316
    },
    parchment: {
      sky: 0x32423d,
      plaza: 0x6c7362,
      lightSq: 0xdfd4b8,
      darkSq: 0x49634a,
      trim: 0x2f362b
    }
  };

  const state = {
    game: Engine.createInitialState(),
    flipped: false,
    selected: null,
    legalMoves: [],
    pendingPromo: null,
    lastMove: null,
    history: [],
    capturedByWhite: [],
    capturedByBlack: [],
    clocks: { w: 600, b: 600 },
    gameStatus: { over: false, inCheck: false, reason: null },
    theme: "plaza"
  };

  // DOM Elements
  const viewportEl = document.getElementById("board-viewport");
  const movesListEl = document.getElementById("moves-list");
  const moveCountEl = document.getElementById("move-count");
  const statusIndicatorEl = document.getElementById("status-indicator");
  const statusTitleEl = document.getElementById("status-title");
  const topTurnDot = document.getElementById("top-turn-dot");
  const bottomTurnDot = document.getElementById("bottom-turn-dot");
  const topClockEl = document.getElementById("top-clock");
  const bottomClockEl = document.getElementById("bottom-clock");
  const topNameEl = document.getElementById("top-player-name");
  const bottomNameEl = document.getElementById("bottom-player-name");
  const topCapturedEl = document.getElementById("top-captured");
  const bottomCapturedEl = document.getElementById("bottom-captured");
  const topAvatarEl = document.querySelector("#top-player-bar .player-avatar");
  const bottomAvatarEl = document.querySelector("#bottom-player-bar .player-avatar");

  const gameBannerEl = document.getElementById("game-banner");
  const bannerTitleEl = document.getElementById("banner-title");
  const bannerSubtitleEl = document.getElementById("banner-subtitle");
  const bannerNewBtn = document.getElementById("banner-new-btn");
  const promoModalEl = document.getElementById("promo-modal");
  const promoChoicesEl = document.getElementById("promo-choices");

  const turnPillEl = document.getElementById("turn-pill");
  const topMaterialEl = document.getElementById("top-material");
  const bottomMaterialEl = document.getElementById("bottom-material");
  const resetCamBtn = document.getElementById("reset-cam-btn");
  const soundBtn = document.getElementById("sound-btn");

  const flipBtn = document.getElementById("flip-btn");
  const undoBtn = document.getElementById("undo-btn");
  const resetBtn = document.getElementById("reset-btn");
  const themeSelect = document.getElementById("theme-select");

  // --- Synthesized Game Sound Effects (Web Audio API) ---
  let soundEnabled = true;
  let audioCtx = null;
  function playSfx(kind) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (kind === "move") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (kind === "capture") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (kind === "check") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(660, now + 0.07);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.22);
      } else if (kind === "win") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(392, now);
        osc.frequency.setValueAtTime(523.25, now + 0.1);
        osc.frequency.setValueAtTime(659.25, now + 0.2);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } catch (_) {
      // Ignore audio errors
    }
  }

  // --- Three.js Scene Setup ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(ARENA_THEMES.plaza.sky);
  scene.fog = new THREE.Fog(ARENA_THEMES.plaza.sky, 24, 50);

  const camera = new THREE.PerspectiveCamera(
    42,
    viewportEl.clientWidth / Math.max(1, viewportEl.clientHeight),
    0.1,
    100
  );
  camera.position.set(0, 7.8, 8.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(viewportEl.clientWidth, viewportEl.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  viewportEl.appendChild(renderer.domElement);

  // Subtle Dark-Studio Environment Map (adds metallic specular without bleaching colors)
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x141720);
    const envTop = new THREE.Mesh(
      new THREE.SphereGeometry(10, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x6c7a96, side: THREE.BackSide })
    );
    envTop.scale.set(1, 0.4, 1);
    envTop.position.y = 7;
    envScene.add(envTop);
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  } catch (_) {}

  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const w = viewportEl.clientWidth;
      const h = Math.max(1, viewportEl.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(window.devicePixelRatio || 1);
      renderer.setSize(w, h);
    }).observe(viewportEl);
  }

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 17;
  controls.maxPolarAngle = Math.PI / 2.25;
  controls.minPolarAngle = 0.35;
  // Left click = select/move pieces; Right click = orbit; Scroll = zoom
  controls.mouseButtons = {
    LEFT: null,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.ROTATE
  };

  // Lighting: Rich Contrast Battleground Lighting
  const hemiLight = new THREE.HemisphereLight(0xdbe6ff, 0x26242b, 0.28);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe6c2, 1.05);
  sunLight.position.set(9.5, 8.5, 6.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 30;
  const d = 8.5;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  // Cool Indigo Rim Backlight for sharp 3D silhouette highlights
  const rimLight = new THREE.DirectionalLight(0x7aa2f7, 0.52);
  rimLight.position.set(-8.5, 6.0, -9.5);
  scene.add(rimLight);

  // Ambient Battlefield Embers
  const ambientEmbers = [];
  for (let i = 0; i < 24; i++) {
    const em = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 6, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff7b3a : 0x22d3ee,
        transparent: true,
        opacity: 0.55
      })
    );
    em.position.set((Math.random() - 0.5) * 14, 0.2 + Math.random() * 2.5, (Math.random() - 0.5) * 14);
    scene.add(em);
    ambientEmbers.push({
      mesh: em,
      vy: 0.006 + Math.random() * 0.008,
      phase: Math.random() * Math.PI * 2
    });
  }

  // Procedural Battleground Terrain Texture
  function createCobbleTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#524940";
    ctx.fillRect(0, 0, 256, 256);

    // Earth & scorch patches
    for (let i = 0; i < 60; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const r = 12 + (i % 24);
      ctx.fillStyle = i % 3 === 0 ? "rgba(32, 26, 22, 0.35)" : "rgba(110, 96, 82, 0.28)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scattered cracked flagstones
    for (let i = 0; i < 18; i++) {
      const sx = (i * 53 + 12) % 230;
      const sy = (i * 97 + 18) % 230;
      ctx.fillStyle = "rgba(95, 90, 86, 0.45)";
      ctx.fillRect(sx, sy, 18 + (i % 12), 14 + (i % 10));
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createCheckeredTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const size = 16;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#d94343" : "#f7efe4";
        ctx.fillRect(x * size, y * size, size, size);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function formatClock(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  const clockCanvas = document.createElement("canvas");
  clockCanvas.width = 256;
  clockCanvas.height = 64;
  const clockCtx = clockCanvas.getContext("2d");
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.encoding = THREE.sRGBEncoding;

  function update3DClockTexture() {
    clockCtx.fillStyle = "#181a1f";
    clockCtx.fillRect(0, 0, 256, 64);
    clockCtx.strokeStyle = "#e68a2e";
    clockCtx.lineWidth = 4;
    clockCtx.strokeRect(2, 2, 252, 60);

    clockCtx.font = "bold 28px monospace";
    clockCtx.textAlign = "center";
    clockCtx.textBaseline = "middle";

    clockCtx.fillStyle = state.game.turn === "w" ? "#22d3ee" : "#a8b2c1";
    clockCtx.fillText(formatClock(state.clocks.w), 66, 34);

    clockCtx.fillStyle = state.game.turn === "b" ? "#ff4d6d" : "#a8b2c1";
    clockCtx.fillText(formatClock(state.clocks.b), 190, 34);

    clockCtx.fillStyle = "#525866";
    clockCtx.fillRect(127, 10, 2, 44);
    clockTex.needsUpdate = true;
  }

  function createClockFaceTexture() {
    update3DClockTexture();
    return clockTex;
  }

  function createMarbleTileTexture(isLight) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");

    // Rich stone base gradient
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 180);
    if (isLight) {
      g.addColorStop(0, "#fffdf8");
      g.addColorStop(1, "#e2d6c3");
    } else {
      g.addColorStop(0, "#686978");
      g.addColorStop(1, "#454652");
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Organic marble / mineral veins
    ctx.strokeStyle = isLight ? "rgba(155, 138, 118, 0.22)" : "rgba(170, 185, 215, 0.14)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const sy = (i * 44 + 15) % 256;
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(85, sy + 28, 165, sy - 24, 256, (sy + 35) % 256);
      ctx.stroke();
    }

    // Carved inner border & highlight bevel
    ctx.strokeStyle = isLight ? "rgba(140, 120, 96, 0.35)" : "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 236);

    ctx.strokeStyle = isLight ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 252);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createCoordLabelTexture(text) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = "#e0b354";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 32, 34);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Plaza Ground
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createCobbleTexture(),
    roughness: 0.92
  });
  const plazaGround = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), plazaMat);
  plazaGround.rotation.x = -Math.PI / 2;
  plazaGround.position.y = -0.18;
  plazaGround.receiveShadow = true;
  scene.add(plazaGround);

  // Ornate Stepped Battle-Arena Board Frame with Faction Energy Trims & Coords
  const trimMat = new THREE.MeshStandardMaterial({
    color: ARENA_THEMES.plaza.trim,
    roughness: 0.62
  });
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.28, 9.3), trimMat);
  boardFrame.position.y = -0.14;
  boardFrame.receiveShadow = true;
  boardFrame.castShadow = true;
  scene.add(boardFrame);

  const innerTrim = new THREE.Mesh(
    new THREE.BoxGeometry(8.26, 0.12, 8.26),
    new THREE.MeshStandardMaterial({ color: 0x5c4624, roughness: 0.42, metalness: 0.45 })
  );
  innerTrim.position.y = -0.045;
  innerTrim.receiveShadow = true;
  scene.add(innerTrim);

  // Glowing Cyan & Crimson Faction Rank Strips
  const whiteRankStrip = new THREE.Mesh(
    new THREE.BoxGeometry(8.16, 0.04, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x00d8ff })
  );
  whiteRankStrip.position.set(0, 0.025, 4.1);
  scene.add(whiteRankStrip);

  const blackRankStrip = new THREE.Mesh(
    new THREE.BoxGeometry(8.16, 0.04, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff244c })
  );
  blackRankStrip.position.set(0, 0.025, -4.1);
  scene.add(blackRankStrip);

  // Carved Gold Algebraic Coordinate Plaques along Board Border
  const FILES_LABEL = ["A", "B", "C", "D", "E", "F", "G", "H"];
  for (let i = 0; i < 8; i++) {
    const fPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.45),
      new THREE.MeshBasicMaterial({ map: createCoordLabelTexture(FILES_LABEL[i]), transparent: true })
    );
    fPlane.rotation.x = -Math.PI / 2;
    fPlane.position.set(i - 3.5, 0.01, 4.38);
    scene.add(fPlane);

    const rPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.45),
      new THREE.MeshBasicMaterial({ map: createCoordLabelTexture(String(8 - i)), transparent: true })
    );
    rPlane.rotation.x = -Math.PI / 2;
    rPlane.position.set(-4.38, 0.01, i - 3.5);
    scene.add(rPlane);
  }

  // 4 Corner Bastion Pillars with Floating Rotating Crystals
  const bastionCrystals = [];
  [
    [-4.4, 4.4, 0x00d8ff],
    [4.4, 4.4, 0x00d8ff],
    [-4.4, -4.4, 0xff244c],
    [4.4, -4.4, 0xff244c]
  ].forEach(([cx, cz, crystalCol]) => {
    const pillar = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.48), trimMat);
    base.position.y = 0.06;
    base.castShadow = true;
    pillar.add(base);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17, 0),
      new THREE.MeshStandardMaterial({
        color: crystalCol,
        emissive: crystalCol,
        emissiveIntensity: 0.75,
        roughness: 0.18
      })
    );
    crystal.position.y = 0.46;
    crystal.scale.set(0.85, 1.38, 0.85);
    pillar.add(crystal);
    bastionCrystals.push(crystal);

    pillar.position.set(cx, 0, cz);
    scene.add(pillar);
  });

  const brazierFlames = [];
  // Battleground Diorama Props (War Camps, Barricades, Braziers, Ruined Castles, Boulders & Spears)
  function buildBattlegroundProps() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5854, roughness: 0.88 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a311e, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x383b42, roughness: 0.4, metalness: 0.72 });
    const cyanMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.65 });
    const whiteClothMat = new THREE.MeshStandardMaterial({ color: 0xe8eff5, roughness: 0.7 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xa80f28, roughness: 0.65 });
    const blackClothMat = new THREE.MeshStandardMaterial({ color: 0x1e1d24, roughness: 0.7 });

    // Helper: War Tent
    function addWarTent(x, z, rotY, primaryMat, trimClothMat) {
      const tent = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 1.0, 6), trimClothMat);
      base.position.y = 0.5;
      base.castShadow = true;
      base.receiveShadow = true;
      tent.add(base);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 1.1, 6), primaryMat);
      roof.position.y = 1.55;
      roof.castShadow = true;
      tent.add(roof);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8), ironMat);
      pole.position.y = 2.25;
      tent.add(pole);

      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.03), primaryMat);
      flag.position.set(0.28, 2.42, 0);
      tent.add(flag);

      tent.position.set(x, -0.18, z);
      tent.rotation.y = rotY;
      scene.add(tent);
    }

    // Helper: Spiked Wooden Barricade
    function addBarricade(x, z, rotY) {
      const bar = new THREE.Group();
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.16), darkWoodMat);
      beam.position.y = 0.35;
      beam.castShadow = true;
      bar.add(beam);

      for (let i = -3; i <= 3; i++) {
        const stake = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.95, 6), darkWoodMat);
        stake.position.set(i * 0.3, 0.38, 0.05);
        stake.rotation.x = 0.42;
        stake.castShadow = true;
        bar.add(stake);
      }
      bar.position.set(x, -0.18, z);
      bar.rotation.y = rotY;
      scene.add(bar);
    }

    // Helper: Glowing Battle Brazier
    function addBrazier(x, z, flameColor, emissiveColor) {
      const braz = new THREE.Group();
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.55, 8), ironMat);
      stand.position.y = 0.27;
      stand.castShadow = true;
      braz.add(stand);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.25, 8), ironMat);
      bowl.position.y = 0.62;
      bowl.castShadow = true;
      braz.add(bowl);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.52, 8),
        new THREE.MeshStandardMaterial({
          color: flameColor,
          emissive: emissiveColor,
          emissiveIntensity: 1.4,
          roughness: 0.3
        })
      );
      flame.position.y = 0.92;
      braz.add(flame);

      const glow = new THREE.PointLight(emissiveColor, 0.85, 6.5);
      glow.position.set(0, 1.1, 0);
      braz.add(glow);

      brazierFlames.push({ flame, glow, seed: x });
      braz.position.set(x, -0.18, z);
      scene.add(braz);
    }

    // 1. White & Cyan Royal War Camp (Bottom-Left)
    addWarTent(-7.4, 3.2, 0.4, cyanMat, whiteClothMat);
    addBarricade(-5.4, 2.8, 1.4);
    addBarricade(-5.4, -0.4, 1.6);
    addBrazier(-5.1, 4.7, 0x7af0ff, 0x00c8ff);

    // 2. Black & Crimson Shadow War Camp (Top-Right)
    addWarTent(7.4, -3.2, -2.6, crimsonMat, blackClothMat);
    addBarricade(5.4, -2.8, -1.4);
    addBarricade(5.4, 0.4, -1.6);
    addBrazier(5.1, -4.7, 0xff5a4d, 0xdc143c);

    // 3. Battle-Worn 3D Digital Chess Clock (Top-Left)
    const clockGroup = new THREE.Group();
    const clockBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.58, 0.78),
      new THREE.MeshStandardMaterial({ color: 0x3b3834, roughness: 0.45, metalness: 0.45 })
    );
    clockBody.castShadow = true;
    clockBody.receiveShadow = true;
    clockGroup.add(clockBody);

    const clockScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 0.42),
      new THREE.MeshBasicMaterial({ map: createClockFaceTexture() })
    );
    clockScreen.position.set(0, 0.02, 0.395);
    clockGroup.add(clockScreen);
    clockGroup.position.set(-2.9, 0.12, -5.2);
    clockGroup.rotation.y = 0.28;
    scene.add(clockGroup);

    // 4. Scattered Spears & Arrows stuck in the Battlefield Dirt
    [
      [-4.9, 1.2, 0.22, -0.18],
      [-5.3, -2.5, -0.25, 0.2],
      [4.9, 1.8, 0.18, 0.24],
      [5.2, -1.2, -0.2, -0.15]
    ].forEach(([sx, sz, rx, rz]) => {
      const spear = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), darkWoodMat);
      shaft.position.y = 0.55;
      shaft.castShadow = true;
      spear.add(shaft);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), ironMat);
      tip.position.y = 1.28;
      spear.add(tip);
      spear.position.set(sx, -0.18, sz);
      spear.rotation.set(rx, 0, rz);
      scene.add(spear);
    });

    // 5. Jagged Battlefield Boulders & Craggy Rocks
    [
      [-7.2, -4.2, 0.9],
      [-6.5, -5.0, 0.55],
      [7.3, 3.8, 1.0],
      [6.4, 4.6, 0.6],
      [-3.5, 6.2, 0.7],
      [3.8, 6.4, 0.65]
    ].forEach(([rx, rz, sc]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), stoneMat);
      rock.position.set(rx, sc * 0.35 - 0.18, rz);
      rock.rotation.set(rx, rz, rx * 0.5);
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    });

    // 6. Ruined Castle Battlements & Broken Watchtowers along the Back Horizon
    [
      [-8.2, -9.8, 2.2, 3.4],
      [-3.2, -10.5, 1.8, 2.4],
      [3.2, -10.5, 1.9, 2.6],
      [8.2, -9.8, 2.2, 3.6]
    ].forEach(([tx, tz, rad, h]) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.85, rad, h, 8), stoneMat);
      tower.position.set(tx, h / 2 - 0.18, tz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      scene.add(tower);

      // Battlement merlons
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        if (i % 2 === 0) continue;
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.4), stoneMat);
        merlon.position.set(
          tx + Math.cos(a) * rad * 0.72,
          h + 0.08,
          tz + Math.sin(a) * rad * 0.72
        );
        merlon.rotation.y = -a;
        merlon.castShadow = true;
        scene.add(merlon);
      }
    });

    // Connecting Ruined Wall Segments
    [
      [-5.6, -10.2, 3.4, 1.8],
      [0, -10.6, 4.2, 1.4],
      [5.6, -10.2, 3.4, 1.9]
    ].forEach(([wx, wz, ww, wh]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, 0.7), stoneMat);
      wall.position.set(wx, wh / 2 - 0.18, wz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      scene.add(wall);
    });

    // 7. Dark Battlefield Pines
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x243b2a, roughness: 0.88 });
    [
      [-9.8, -6.2],
      [9.8, -6.2],
      [-9.6, 6.2],
      [9.6, 6.2]
    ].forEach(([tx, tz]) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.0, 7), darkWoodMat);
      trunk.position.y = 0.35;
      trunk.castShadow = true;
      tree.add(trunk);
      const crown1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.0, 8), pineMat);
      crown1.position.y = 1.6;
      crown1.castShadow = true;
      tree.add(crown1);
      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.7, 8), pineMat);
      crown2.position.y = 2.5;
      crown2.castShadow = true;
      tree.add(crown2);
      tree.position.set(tx, -0.18, tz);
      scene.add(tree);
    });
  }
  buildBattlegroundProps();

  // 8x8 Squares with polished carved marble & slate textures
  const squareMeshes = [];
  const lightSqMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createMarbleTileTexture(true),
    roughness: 0.28,
    metalness: 0.08
  });
  const darkSqMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createMarbleTileTexture(false),
    roughness: 0.32,
    metalness: 0.1
  });

  const squaresGroup = new THREE.Group();
  for (let row = 0; row < 8; row++) {
    squareMeshes[row] = [];
    for (let col = 0; col < 8; col++) {
      const isLight = (row + col) % 2 === 0;
      const sq = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.08, 0.96),
        isLight ? lightSqMat : darkSqMat
      );
      sq.position.set(col - 3.5, -0.02, row - 3.5);
      sq.receiveShadow = true;
      sq.userData = { row, col };
      squaresGroup.add(sq);
      squareMeshes[row][col] = sq;
    }
  }
  scene.add(squaresGroup);

  // Selection & Hover Rings
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.46, 32),
    new THREE.MeshBasicMaterial({ color: 0xf5c443, side: THREE.DoubleSide })
  );
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.028;
  selectRing.visible = false;
  scene.add(selectRing);

  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.45, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    })
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.026;
  hoverRing.visible = false;
  scene.add(hoverRing);

  const lastMoveFromRing = new THREE.Mesh(
    new THREE.PlaneGeometry(0.94, 0.94),
    new THREE.MeshBasicMaterial({
      color: 0x7ab8e8,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    })
  );
  lastMoveFromRing.rotation.x = -Math.PI / 2;
  lastMoveFromRing.position.y = 0.022;
  lastMoveFromRing.visible = false;
  scene.add(lastMoveFromRing);

  const lastMoveToRing = lastMoveFromRing.clone();
  scene.add(lastMoveToRing);

  // Legal Move Markers & Check Warning Ring
  const legalMarkersGroup = new THREE.Group();
  scene.add(legalMarkersGroup);

  const checkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.48, 32),
    new THREE.MeshBasicMaterial({ color: 0xff2a4b, side: THREE.DoubleSide })
  );
  checkRing.rotation.x = -Math.PI / 2;
  checkRing.position.y = 0.032;
  checkRing.visible = false;
  scene.add(checkRing);

  // Piece Meshes Container
  const piecesGroup = new THREE.Group();
  scene.add(piecesGroup);
  let pieceGrid = Array.from({ length: 8 }, () => Array(8).fill(null));
  const animations = [];

  function boardToWorld(row, col) {
    return { x: col - 3.5, z: row - 3.5 };
  }

  function rebuild3DPieces() {
    while (piecesGroup.children.length > 0) {
      piecesGroup.remove(piecesGroup.children[0]);
    }
    pieceGrid = Array.from({ length: 8 }, () => Array(8).fill(null));

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const code = state.game.board[row][col];
        if (!code) continue;
        const mesh = window.createCatPieceMesh(code);
        const { x, z } = boardToWorld(row, col);
        mesh.position.set(x, 0.02, z);
        mesh.rotation.y = code[0] === "w" ? Math.PI : 0;
        mesh.userData.row = row;
        mesh.userData.col = col;
        piecesGroup.add(mesh);
        pieceGrid[row][col] = mesh;
      }
    }
  }

  function animateMoveMesh(from, to, opts = {}) {
    const movingMesh = pieceGrid[from.row][from.col];
    pieceGrid[to.row][to.col] = movingMesh;
    pieceGrid[from.row][from.col] = null;
    if (!movingMesh) return;
    movingMesh.userData.row = to.row;
    movingMesh.userData.col = to.col;
    const dest = boardToWorld(to.row, to.col);
    const code = movingMesh.userData.code || "wP";
    const type = code[1];
    const color = code[0];

    const dx = dest.x - movingMesh.position.x;
    const dz = dest.z - movingMesh.position.z;
    const moveYaw = Math.atan2(dx, dz);
    const restYaw = color === "w" ? Math.PI : 0;

    animations.push({
      mesh: movingMesh,
      code,
      type,
      startX: movingMesh.position.x,
      startZ: movingMesh.position.z,
      endX: dest.x,
      endZ: dest.z,
      moveYaw,
      restYaw,
      progress: 0,
      arcHeight: opts.arcHeight || (type === "Q" ? 0.85 : type === "N" || type === "B" ? 0.55 : type === "R" ? 0.22 : 0.36),
      speed: opts.speed || (type === "R" ? 0.065 : type === "Q" || type === "B" ? 0.078 : 0.085),
      bounces: type === "N" || type === "B" ? 2 : type === "R" ? 2 : 1
    });
  }

  const finisherCalloutEl = document.getElementById("finisher-callout");
  let finisherCalloutTimer = null;
  let cameraShake = 0;

  let cinematic = null; // { savedCam, savedTarget, closeCam, closeTarget, t, impacted, onImpact }

  const FINISHER_NAMES = {
    Q: "Dragon Breath!",
    R: "Shield Bash!",
    B: "Lance Cannon!",
    N: "Warhorse Stomp!",
    K: "Royal Smite!",
    P: "Spear Stab!"
  };

  function showFinisherCallout(type, color) {
    if (!finisherCalloutEl) return;
    clearTimeout(finisherCalloutTimer);
    finisherCalloutEl.textContent = FINISHER_NAMES[type] || "Finisher!";
    finisherCalloutEl.className = `finisher-callout${color === "b" ? " crimson" : ""}`;
    void finisherCalloutEl.offsetWidth; // restart CSS animation
    finisherCalloutTimer = setTimeout(() => {
      finisherCalloutEl.classList.add("hidden");
    }, 1350);
  }

  const impactFlashEl = document.getElementById("impact-flash");
  const finisherLight = new THREE.PointLight(0xffffff, 0, 9);
  finisherLight.position.set(0, 2, 0);
  scene.add(finisherLight);

  function createSoftGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.65)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }
  const glowTex = createSoftGlowTexture();

  function spawnGlowSprite(x, y, z, color, scale, vx, vy, vz, life, additive = true) {
    const burstParticles = window.__burstParticles || (window.__burstParticles = []);
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.95,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    scene.add(sp);
    burstParticles.push({ mesh: sp, vx, vy, vz, life, isSprite: true, grow: additive ? 0.025 : 0.04 });
  }

  function triggerImpactFlash() {
    if (!impactFlashEl) return;
    impactFlashEl.classList.remove("flash-active");
    void impactFlashEl.offsetWidth;
    impactFlashEl.classList.add("flash-active");
  }

  function startCinematicFinisher(attackerCode, attackerMesh, victimMesh, fromPos, toPos, onComplete) {
    const savedCam = camera.position.clone();
    const savedTarget = controls.target.clone();
    const sideSign = state.flipped ? -1 : 1;
    const closeTarget = new THREE.Vector3(toPos.x, 0.55, toPos.z);
    const closeCam = new THREE.Vector3(
      toPos.x + 2.3 * sideSign,
      1.95,
      toPos.z + 2.75 * sideSign
    );

    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const standOff = Math.min(0.95, dist * 0.65);
    const strikePos = {
      x: toPos.x - (dx / dist) * standOff,
      z: toPos.z - (dz / dist) * standOff
    };

    const fColor = attackerCode[0] === "w" ? 0x22d3ee : 0xff4d6d;
    finisherLight.color.setHex(attackerCode[1] === "Q" && attackerCode[0] === "b" ? 0xff5500 : fColor);
    finisherLight.position.set(toPos.x, 1.8, toPos.z);

    viewportEl.classList.add("is-cinematic");
    showFinisherCallout(attackerCode[1], attackerCode[0]);
    cinematic = {
      attackerCode,
      attackerMesh,
      victimMesh,
      fromPos,
      strikePos,
      toPos,
      savedCam,
      savedTarget,
      closeCam,
      closeTarget,
      sideSign,
      t: 0,
      stage2Triggered: false,
      breathCone: null,
      onComplete
    };
  }

  function triggerUnitFinisher(attackerCode, fromPos, toPos) {
    const color = attackerCode[0];
    const type = attackerCode[1];
    const fxColor = color === "w" ? 0x22d3ee : 0xff4d6d;
    const altColor = color === "w" ? 0xf5be3d : 0xff7733;
    const fxList = window.__finisherFx || (window.__finisherFx = []);
    const burstParticles = window.__burstParticles || (window.__burstParticles = []);

    triggerImpactFlash();
    cameraShake = type === "Q" || type === "R" || type === "K" ? 0.28 : 0.18;

    // Additive Ground Shockwave Ring
    const shockwave = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.38, 32),
      new THREE.MeshBasicMaterial({
        color: fxColor,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      })
    );
    shockwave.rotation.x = -Math.PI / 2;
    shockwave.position.set(toPos.x, 0.05, toPos.z);
    scene.add(shockwave);
    fxList.push({ mesh: shockwave, kind: "shockwave", life: 1, maxScale: type === "Q" ? 4.2 : 3.2 });

    if (type === "K") {
      // ROYAL SMITE: 3 Jagged 3D Lightning Bolts + Light Pillar + Rune Halo
      for (let b = 0; b < 3; b++) {
        const pts = [];
        for (let i = 0; i <= 6; i++) {
          pts.push(new THREE.Vector3(
            toPos.x + (i === 0 || i === 6 ? (b - 1) * 0.15 : (Math.random() - 0.5) * 0.55),
            6 - i,
            toPos.z + (i === 0 || i === 6 ? (b - 1) * 0.15 : (Math.random() - 0.5) * 0.55)
          ));
        }
        const boltGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.045, 6, false);
        const bolt = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 }));
        scene.add(bolt);
        fxList.push({ mesh: bolt, kind: "beam", life: 1.15 });
      }
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.52, 6.5, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: altColor, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      beam.position.set(toPos.x, 3.25, toPos.z);
      scene.add(beam);
      fxList.push({ mesh: beam, kind: "beam", life: 1.15 });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        spawnGlowSprite(toPos.x, 0.45, toPos.z, altColor, 0.55, Math.cos(a) * 0.11, 0.08 + Math.random() * 0.06, Math.sin(a) * 0.11, 0.95);
      }
    } else if (type === "B") {
      // LANCE CANNON: Sharp high-velocity cannon-bolt + muzzle shock rings + explosion
      const dx = toPos.x - fromPos.x;
      const dz = toPos.z - fromPos.z;
      const yaw = Math.atan2(dx, dz);

      const cannonShell = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.9, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
      );
      cannonShell.position.set(fromPos.x, 0.45, fromPos.z);
      cannonShell.rotation.x = Math.PI / 2;
      cannonShell.rotation.z = -yaw;
      scene.add(cannonShell);
      burstParticles.push({
        mesh: cannonShell,
        vx: (dx / Math.max(0.1, Math.hypot(dx, dz))) * 0.28,
        vy: 0,
        vz: (dz / Math.max(0.1, Math.hypot(dx, dz))) * 0.28,
        life: 0.75
      });

      for (let r = 0; r < 3; r++) {
        const wRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.24 + r * 0.14, 0.035, 8, 22),
          new THREE.MeshBasicMaterial({ color: fxColor, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
        );
        wRing.position.set(fromPos.x + dx * (0.2 + r * 0.25), 0.45, fromPos.z + dz * (0.2 + r * 0.25));
        wRing.rotation.y = yaw;
        scene.add(wRing);
        fxList.push({ mesh: wRing, kind: "beam", life: 0.95 });
      }
      for (let i = 0; i < 20; i++) {
        spawnGlowSprite(toPos.x, 0.42, toPos.z, i % 2 === 0 ? fxColor : altColor, 0.55, (Math.random() - 0.5) * 0.2, 0.1, (Math.random() - 0.5) * 0.2, 0.9);
      }
    } else if (type === "R") {
      // SHIELD BASH: 12 Shattering 3D stone boulders + 6 bastion spikes
      const debMat = new THREE.MeshStandardMaterial({ color: 0x5c5854, roughness: 0.85 });
      for (let i = 0; i < 12; i++) {
        const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), debMat);
        chunk.position.set(toPos.x, 0.25, toPos.z);
        scene.add(chunk);
        const a = (i / 12) * Math.PI * 2;
        burstParticles.push({
          mesh: chunk,
          vx: Math.cos(a) * (0.08 + Math.random() * 0.06),
          vy: 0.16 + Math.random() * 0.09,
          vz: Math.sin(a) * (0.08 + Math.random() * 0.06),
          life: 1.15
        });
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.85, 5),
          new THREE.MeshBasicMaterial({ color: altColor, transparent: true, opacity: 0.95 })
        );
        spike.position.set(toPos.x + Math.cos(a) * 0.48, 0.36, toPos.z + Math.sin(a) * 0.48);
        spike.rotation.z = -Math.cos(a) * 0.35;
        spike.rotation.x = Math.sin(a) * 0.35;
        scene.add(spike);
        fxList.push({ mesh: spike, kind: "beam", life: 1.05 });
      }
    } else if (type === "N") {
      // WARHORSE STOMP: Billowing dust clouds + double golden crater shockwave
      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.12, 0.32, 28),
        new THREE.MeshBasicMaterial({ color: altColor, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.set(toPos.x, 0.06, toPos.z);
      scene.add(innerRing);
      fxList.push({ mesh: innerRing, kind: "shockwave", life: 1.15, maxScale: 4.6 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        spawnGlowSprite(toPos.x, 0.2, toPos.z, 0xd8cfc2, 0.72, Math.cos(a) * 0.07, 0.045, Math.sin(a) * 0.07, 1.0, false);
      }
    } else if (type === "P") {
      // SPEAR STAB: Sharp piercing chest-level spark burst
      for (let i = 0; i < 14; i++) {
        spawnGlowSprite(toPos.x, 0.36, toPos.z, i % 2 === 0 ? fxColor : 0xffffff, 0.38, (Math.random() - 0.5) * 0.14, 0.05 + Math.random() * 0.06, (Math.random() - 0.5) * 0.14, 0.75);
      }
    }
  }

  // --- Full Chess Rules Execution ---
  function executeMove(move, promoPiece = "Q", isRemote = false) {
    if (!isRemote && window.CatMultiplayer && window.CatMultiplayer.isOnline()) {
      window.CatMultiplayer.sendMove(move.from, move.to, promoPiece);
    }
    const stateBefore = Engine.cloneState(state.game);
    const nextGame = Engine.applyMoveRaw(state.game, move, promoPiece);
    const statusAfter = Engine.getGameStatus(nextGame);
    const notation = Engine.formatNotation(stateBefore, move, promoPiece, statusAfter);
    const movingCode = stateBefore.board[move.from.row][move.from.col];

    state.history.push({
      game: stateBefore,
      lastMove: state.lastMove,
      capturedByWhite: [...state.capturedByWhite],
      capturedByBlack: [...state.capturedByBlack],
      clocks: { ...state.clocks },
      notation
    });

    if (move.capture) {
      if (stateBefore.turn === "w") {
        state.capturedByWhite.push(move.capture);
      } else {
        state.capturedByBlack.push(move.capture);
      }
    }

    // Remove captured 3D mesh with knockback & finisher burst effect
    const captureAnims = window.__captureAnims || (window.__captureAnims = []);
    const burstParticles = window.__burstParticles || (window.__burstParticles = []);

    function triggerCaptureEffect(capMesh, attackerColor) {
      if (!capMesh) return;
      captureAnims.push({
        mesh: capMesh,
        vy: 0.18,
        vx: (Math.random() - 0.5) * 0.14,
        vz: attackerColor === "w" ? -0.14 : 0.14,
        progress: 0
      });
      const pColor = attackerColor === "w" ? 0x22d3ee : 0xff4d6d;
      for (let i = 0; i < 16; i++) {
        const spark = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 6, 6),
          new THREE.MeshBasicMaterial({ color: pColor, transparent: true, opacity: 1 })
        );
        spark.position.set(capMesh.position.x, 0.35, capMesh.position.z);
        scene.add(spark);
        const angle = (i / 16) * Math.PI * 2;
        burstParticles.push({
          mesh: spark,
          vx: Math.cos(angle) * (0.06 + Math.random() * 0.06),
          vy: 0.1 + Math.random() * 0.08,
          vz: Math.sin(angle) * (0.06 + Math.random() * 0.06),
          life: 1
        });
      }
    }

    let capturedMesh = null;
    if (move.enPassant) {
      const capRow = stateBefore.turn === "w" ? move.to.row + 1 : move.to.row - 1;
      capturedMesh = pieceGrid[capRow][move.to.col];
      pieceGrid[capRow][move.to.col] = null;
    } else if (pieceGrid[move.to.row][move.to.col]) {
      capturedMesh = pieceGrid[move.to.row][move.to.col];
      pieceGrid[move.to.row][move.to.col] = null;
    }

    // Animate moving piece (or swap for promoted piece)
    if (move.isPromotion) {
      const oldMesh = pieceGrid[move.from.row][move.from.col];
      if (oldMesh) piecesGroup.remove(oldMesh);
      pieceGrid[move.from.row][move.from.col] = null;

      const promotedCode = `${stateBefore.turn}${promoPiece}`;
      const promoMesh = window.createCatPieceMesh(promotedCode);
      const startPos = boardToWorld(move.from.row, move.from.col);
      promoMesh.position.set(startPos.x, 0.02, startPos.z);
      promoMesh.rotation.y = stateBefore.turn === "w" ? Math.PI : 0;
      piecesGroup.add(promoMesh);
      pieceGrid[move.from.row][move.from.col] = promoMesh;
    }

    const fromWorld = boardToWorld(move.from.row, move.from.col);
    const toWorld = boardToWorld(move.to.row, move.to.col);

    if (move.capture) {
      const attackerMesh = pieceGrid[move.from.row][move.from.col];
      pieceGrid[move.to.row][move.to.col] = attackerMesh;
      pieceGrid[move.from.row][move.from.col] = null;
      if (attackerMesh) {
        attackerMesh.userData.row = move.to.row;
        attackerMesh.userData.col = move.to.col;
      }

      startCinematicFinisher(movingCode, attackerMesh, capturedMesh, fromWorld, toWorld, () => {
        if (statusAfter.over && statusAfter.result !== "draw") {
          playSfx("win");
        } else if (statusAfter.inCheck) {
          playSfx("check");
        }
      });
    } else {
      animateMoveMesh(move.from, move.to);
      if (statusAfter.over && statusAfter.result !== "draw") {
        playSfx("win");
      } else if (statusAfter.inCheck) {
        playSfx("check");
      } else {
        playSfx("move");
      }
    }

    // Animate Rook on Castling
    if (move.castle === "K") {
      animateMoveMesh({ row: move.to.row, col: 7 }, { row: move.to.row, col: 5 });
    } else if (move.castle === "Q") {
      animateMoveMesh({ row: move.to.row, col: 0 }, { row: move.to.row, col: 3 });
    }

    state.game = nextGame;
    state.lastMove = { from: move.from, to: move.to };
    state.selected = null;
    state.legalMoves = [];
    state.gameStatus = statusAfter;

    updateHighlights();
    renderUI();
  }

  function showPromotionModal(move) {
    state.pendingPromo = move;
    const color = state.game.turn;
    promoChoicesEl.innerHTML = "";
    ["Q", "R", "B", "N"].forEach((type) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "promo-choice-btn";
      btn.title = type === "Q" ? "Dragon Cat" : type === "R" ? "Shield Cat" : type === "B" ? "Lancer Cat" : "Warhorse";
      btn.innerHTML = window.CHESS_PIECES[`${color}${type}`] || type;
      btn.addEventListener("click", () => {
        const pending = state.pendingPromo;
        state.pendingPromo = null;
        promoModalEl.classList.add("hidden");
        if (pending) executeMove(pending, type);
      });
      promoChoicesEl.appendChild(btn);
    });
    promoModalEl.classList.remove("hidden");
  }

  function handleSquareClick(row, col) {
    if (state.gameStatus.over || state.pendingPromo || cinematic) return;
    if (window.CatMultiplayer && window.CatMultiplayer.isOnline() && window.CatMultiplayer.getRole() !== state.game.turn) {
      return;
    }

    const clickedPiece = state.game.board[row][col];

    if (state.selected) {
      if (state.selected.row === row && state.selected.col === col) {
        state.selected = null;
        state.legalMoves = [];
        updateHighlights();
        return;
      }

      const matchedMove = state.legalMoves.find((m) => m.to.row === row && m.to.col === col);
      if (matchedMove) {
        if (matchedMove.isPromotion) {
          showPromotionModal(matchedMove);
        } else {
          executeMove(matchedMove);
        }
        return;
      }

      if (clickedPiece && clickedPiece[0] === state.game.turn) {
        state.selected = { row, col };
        state.legalMoves = Engine.getLegalMovesForSquare(state.game, row, col);
        updateHighlights();
        return;
      }

      state.selected = null;
      state.legalMoves = [];
      updateHighlights();
      return;
    }

    if (clickedPiece && clickedPiece[0] === state.game.turn) {
      state.selected = { row, col };
      state.legalMoves = Engine.getLegalMovesForSquare(state.game, row, col);
      updateHighlights();
    }
  }

  function updateHighlights() {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const m = pieceGrid[r][c];
        if (m && !animations.some((a) => a.mesh === m)) {
          m.position.y = 0.02;
        }
      }
    }

    // Clear old legal move markers
    while (legalMarkersGroup.children.length > 0) {
      legalMarkersGroup.remove(legalMarkersGroup.children[0]);
    }

    if (state.selected) {
      const { x, z } = boardToWorld(state.selected.row, state.selected.col);
      selectRing.position.set(x, 0.03, z);
      selectRing.visible = true;
      const selMesh = pieceGrid[state.selected.row][state.selected.col];
      if (selMesh) selMesh.position.y = 0.24;

      // Render 3D legal move dots / capture rings
      const dotColor = state.game.turn === "w" ? 0x22d3ee : 0xff4d6d;
      state.legalMoves.forEach((m) => {
        const pos = boardToWorld(m.to.row, m.to.col);
        const geo = m.capture
          ? new THREE.RingGeometry(0.32, 0.42, 24)
          : new THREE.CircleGeometry(0.14, 20);
        const mat = new THREE.MeshBasicMaterial({
          color: m.capture ? 0xff4d6d : dotColor,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide
        });
        const marker = new THREE.Mesh(geo, mat);
        marker.rotation.x = -Math.PI / 2;
        marker.position.set(pos.x, 0.032, pos.z);
        legalMarkersGroup.add(marker);
      });
    } else {
      selectRing.visible = false;
    }

    // Check warning ring under King
    if (state.gameStatus.inCheck) {
      const kingPos = Engine.findKing(state.game.board, state.game.turn);
      if (kingPos) {
        const { x, z } = boardToWorld(kingPos.row, kingPos.col);
        checkRing.position.set(x, 0.033, z);
        checkRing.visible = true;
      }
    } else {
      checkRing.visible = false;
    }

    if (state.lastMove) {
      const f = boardToWorld(state.lastMove.from.row, state.lastMove.from.col);
      const t = boardToWorld(state.lastMove.to.row, state.lastMove.to.col);
      lastMoveFromRing.position.set(f.x, 0.022, f.z);
      lastMoveToRing.position.set(t.x, 0.022, t.z);
      lastMoveFromRing.visible = true;
      lastMoveToRing.visible = true;
    } else {
      lastMoveFromRing.visible = false;
      lastMoveToRing.visible = false;
    }
  }

  // --- Raycasting for 3D Click & Hover ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function getHitSquare(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const sqHits = raycaster.intersectObjects(squaresGroup.children, false);
    if (sqHits.length > 0) {
      return sqHits[0].object.userData;
    }
    return null;
  }

  renderer.domElement.addEventListener("pointermove", (e) => {
    const hit = getHitSquare(e.clientX, e.clientY);
    if (hit) {
      const { x, z } = boardToWorld(hit.row, hit.col);
      hoverRing.position.set(x, 0.026, z);
      hoverRing.visible = true;
    } else {
      hoverRing.visible = false;
    }
  });

  renderer.domElement.addEventListener("pointerleave", () => {
    hoverRing.visible = false;
  });

  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return; // left click only
    const hit = getHitSquare(e.clientX, e.clientY);
    if (hit) {
      handleSquareClick(hit.row, hit.col);
    }
  });

  // --- UI Rendering ---
  function updateClockDisplays() {
    const topSide = state.flipped ? "w" : "b";
    const bottomSide = state.flipped ? "b" : "w";
    topClockEl.textContent = formatClock(state.clocks[topSide]);
    bottomClockEl.textContent = formatClock(state.clocks[bottomSide]);
    update3DClockTexture();
  }

  const PIECE_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

  function computeMaterialDiff() {
    let whiteSum = 0;
    let blackSum = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = state.game.board[r][c];
        if (!p) continue;
        const val = PIECE_VALUES[p[1]] || 0;
        if (p[0] === "w") whiteSum += val;
        else blackSum += val;
      }
    }
    return whiteSum - blackSum;
  }

  function renderPlayers() {
    const topSide = state.flipped ? "w" : "b";
    const bottomSide = state.flipped ? "b" : "w";

    topNameEl.textContent = topSide === "w" ? "Royal Cats (White)" : "Alley Cats (Black)";
    bottomNameEl.textContent = bottomSide === "w" ? "Royal Cats (White)" : "Alley Cats (Black)";

    topAvatarEl.textContent = topSide === "w" ? "⚪" : "⚫";
    topAvatarEl.className = `player-avatar ${topSide === "w" ? "white-avatar" : "black-avatar"}`;

    bottomAvatarEl.textContent = bottomSide === "w" ? "⚪" : "⚫";
    bottomAvatarEl.className = `player-avatar ${bottomSide === "w" ? "white-avatar" : "black-avatar"}`;

    const isTopTurn = !state.gameStatus.over && state.game.turn === topSide;
    const isBottomTurn = !state.gameStatus.over && state.game.turn === bottomSide;
    topTurnDot.classList.toggle("active", isTopTurn);
    topClockEl.classList.toggle("active", isTopTurn);
    bottomTurnDot.classList.toggle("active", isBottomTurn);
    bottomClockEl.classList.toggle("active", isBottomTurn);

    const diff = computeMaterialDiff();
    const topAdv = topSide === "w" ? diff : -diff;
    const bottomAdv = bottomSide === "w" ? diff : -diff;
    topMaterialEl.textContent = topAdv > 0 ? `+${topAdv}` : "";
    topMaterialEl.classList.toggle("hidden", topAdv <= 0);
    bottomMaterialEl.textContent = bottomAdv > 0 ? `+${bottomAdv}` : "";
    bottomMaterialEl.classList.toggle("hidden", bottomAdv <= 0);

    updateClockDisplays();
    renderCaptured(topCapturedEl, topSide === "w" ? state.capturedByWhite : state.capturedByBlack);
    renderCaptured(bottomCapturedEl, bottomSide === "w" ? state.capturedByWhite : state.capturedByBlack);
  }

  function renderCaptured(container, pieces) {
    container.innerHTML = "";
    pieces.forEach((code) => {
      const span = document.createElement("span");
      span.className = "captured-piece";
      span.innerHTML = window.CHESS_PIECES[code] || "";
      container.appendChild(span);
    });
  }

  function renderStatusAndMoves() {
    const isWhiteTurn = state.game.turn === "w";
    if (statusTitleEl) {
      statusTitleEl.textContent = isWhiteTurn ? "Royal Cats to move" : "Alley Cats to move";
    }
    if (statusIndicatorEl) {
      statusIndicatorEl.classList.toggle("black", !isWhiteTurn);
    }

    if (turnPillEl) {
      turnPillEl.classList.toggle("black-turn", !isWhiteTurn);
      turnPillEl.classList.toggle("is-check", Boolean(state.gameStatus.inCheck && !state.gameStatus.over));
      if (state.gameStatus.over) {
        turnPillEl.textContent =
          state.gameStatus.result === "draw"
            ? `${state.gameStatus.reason}`
            : state.gameStatus.result === "w"
              ? "Royal Cats Win!"
              : "Alley Cats Win!";
      } else if (state.gameStatus.inCheck) {
        turnPillEl.textContent = isWhiteTurn ? "Royal Cats in Check!" : "Alley Cats in Check!";
      } else {
        turnPillEl.textContent = isWhiteTurn ? "Royal Cats' Turn" : "Alley Cats' Turn";
      }
    }

    if (state.gameStatus.over) {
      bannerTitleEl.textContent = `${state.gameStatus.reason}!`;
      bannerSubtitleEl.textContent =
        state.gameStatus.result === "draw"
          ? "Battle ended in a draw."
          : state.gameStatus.result === "w"
            ? "Royal Cats (White) win the battle!"
            : "Alley Cats (Black) win the battle!";
      gameBannerEl.classList.remove("hidden");
    } else {
      gameBannerEl.classList.add("hidden");
    }

    const totalMoves = state.history.length;
    moveCountEl.textContent = String(totalMoves);
    undoBtn.disabled = totalMoves === 0;

    if (totalMoves === 0) {
      movesListEl.innerHTML = '<div class="moves-empty">No moves yet. Click a cat to begin.</div>';
      return;
    }

    movesListEl.innerHTML = "";
    for (let i = 0; i < totalMoves; i += 2) {
      const row = document.createElement("div");
      row.className = "move-row";

      const num = document.createElement("span");
      num.className = "move-num";
      num.textContent = `${Math.floor(i / 2) + 1}.`;

      const whiteMove = document.createElement("span");
      whiteMove.className = `move-cell${i === totalMoves - 1 ? " latest" : ""}`;
      whiteMove.textContent = state.history[i].notation;

      const blackMove = document.createElement("span");
      blackMove.className = `move-cell${i + 1 === totalMoves - 1 ? " latest" : ""}`;
      blackMove.textContent = state.history[i + 1] ? state.history[i + 1].notation : "";

      row.append(num, whiteMove, blackMove);
      movesListEl.appendChild(row);
    }
    movesListEl.scrollTop = movesListEl.scrollHeight;
  }

  function renderUI() {
    renderPlayers();
    renderStatusAndMoves();
  }

  // Live 1-second Chess Clocks
  setInterval(() => {
    if (state.gameStatus.over || state.history.length === 0 || state.pendingPromo) return;
    const active = state.game.turn;
    if (state.clocks[active] > 0) {
      state.clocks[active] -= 1;
      updateClockDisplays();
      if (state.clocks[active] === 0) {
        state.gameStatus = {
          over: true,
          result: active === "w" ? "b" : "w",
          reason: "Time Out"
        };
        playSfx("win");
        renderUI();
      }
    }
  }, 1000);

  function resetGame() {
    state.game = Engine.createInitialState();
    state.selected = null;
    state.legalMoves = [];
    state.pendingPromo = null;
    state.lastMove = null;
    state.history = [];
    state.capturedByWhite = [];
    state.capturedByBlack = [];
    state.clocks = { w: 600, b: 600 };
    state.gameStatus = { over: false, inCheck: false, reason: null };
    promoModalEl.classList.add("hidden");
    rebuild3DPieces();
    updateHighlights();
    renderUI();
  }

  // Smooth Camera Transition Targets
  let cameraTargetPos = null;
  let cameraOrbitAnim = null;

  function glideCameraTo(x, y, z) {
    cameraOrbitAnim = null;
    cameraTargetPos = new THREE.Vector3(x, y, z);
  }

  // --- Controls ---
  flipBtn.addEventListener("click", () => {
    if (cinematic) return;
    state.flipped = !state.flipped;
    cameraTargetPos = null;
    const startAngle = Math.atan2(camera.position.x, camera.position.z);
    const endAngle = state.flipped ? Math.PI : 0;
    let delta = endAngle - startAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    if (Math.abs(delta) < 0.1) delta = Math.PI;
    cameraOrbitAnim = {
      startAngle,
      delta,
      startY: camera.position.y,
      endY: 7.8,
      startR: Math.max(5.5, Math.hypot(camera.position.x, camera.position.z)),
      endR: 8.6,
      t: 0
    };
    renderUI();
  });

  resetCamBtn.addEventListener("click", () => {
    if (cinematic) return;
    glideCameraTo(0, 7.8, state.flipped ? -8.6 : 8.6);
  });

  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
  });

  function undoMove(isRemote = false) {
    const prev = state.history.pop();
    if (!prev) return;
    if (!isRemote && window.CatMultiplayer && window.CatMultiplayer.isOnline()) {
      window.CatMultiplayer.sendUndo();
    }
    state.game = prev.game;
    state.lastMove = prev.lastMove;
    state.capturedByWhite = prev.capturedByWhite;
    state.capturedByBlack = prev.capturedByBlack;
    state.clocks = prev.clocks;
    state.selected = null;
    state.legalMoves = [];
    state.pendingPromo = null;
    promoModalEl.classList.add("hidden");
    state.gameStatus = Engine.getGameStatus(state.game);
    rebuild3DPieces();
    updateHighlights();
    renderUI();
  }

  undoBtn.addEventListener("click", () => undoMove(false));

  resetBtn.addEventListener("click", () => {
    if (window.CatMultiplayer && window.CatMultiplayer.isOnline()) {
      window.CatMultiplayer.sendReset();
    }
    resetGame();
  });
  bannerNewBtn.addEventListener("click", () => {
    if (window.CatMultiplayer && window.CatMultiplayer.isOnline()) {
      window.CatMultiplayer.sendReset();
    }
    resetGame();
  });

  // --- Online Multiplayer Modal Controls ---
  const MP = window.CatMultiplayer;
  const onlineBtn = document.getElementById("online-btn");
  const mpModal = document.getElementById("mp-modal");
  const mpCloseBtn = document.getElementById("mp-close-btn");
  const mpStatus = document.getElementById("mp-status");
  const mpHostBtn = document.getElementById("mp-host-btn");
  const mpRoomBox = document.getElementById("mp-room-box");
  const mpRoomCode = document.getElementById("mp-room-code");
  const mpCopyBtn = document.getElementById("mp-copy-btn");
  const mpJoinInput = document.getElementById("mp-join-input");
  const mpJoinBtn = document.getElementById("mp-join-btn");
  const mpLeaveBtn = document.getElementById("mp-leave-btn");

  function setMpUiState(status, role, code) {
    if (status === "waiting") {
      mpStatus.textContent = `Room ${code} created! Waiting for opponent (Black)...`;
      mpRoomCode.textContent = code;
      mpRoomBox.classList.remove("hidden");
      mpLeaveBtn.classList.remove("hidden");
      onlineBtn.textContent = "🌐 Waiting...";
      onlineBtn.classList.remove("connected");
    } else if (status === "connecting") {
      mpStatus.textContent = `Connecting to room ${code}...`;
    } else if (status === "connected") {
      const sideText = role === "w" ? "Royal Cats (White)" : "Alley Cats (Black)";
      mpStatus.textContent = `Connected! You are playing as ${sideText}.`;
      mpLeaveBtn.classList.remove("hidden");
      onlineBtn.textContent = role === "w" ? "🌐 White" : "🌐 Black";
      onlineBtn.classList.add("connected");
      mpModal.classList.add("hidden");
      resetGame();
      if (role === "b" && !state.flipped) {
        flipBtn.click();
      } else if (role === "w" && state.flipped) {
        flipBtn.click();
      }
    } else if (status === "disconnected") {
      mpStatus.textContent = "Opponent disconnected. Switched to Local 2-Player.";
      mpRoomBox.classList.add("hidden");
      mpLeaveBtn.classList.add("hidden");
      onlineBtn.textContent = "🌐 Online";
      onlineBtn.classList.remove("connected");
    } else if (status === "error" || status === "unavailable") {
      mpStatus.textContent = status === "unavailable"
        ? "PeerJS unavailable. Check internet connection."
        : "Connection error. Check the room code and try again.";
      onlineBtn.textContent = "🌐 Online";
      onlineBtn.classList.remove("connected");
    }
  }

  const mpHandlers = {
    onStatus: setMpUiState,
    onMove: (from, to, promo) => {
      const legal = Engine.getLegalMovesForSquare(state.game, from.row, from.col);
      const matched = legal.find((m) => m.to.row === to.row && m.to.col === to.col);
      if (matched) executeMove(matched, promo, true);
    },
    onReset: () => resetGame(),
    onUndo: () => undoMove(true)
  };

  onlineBtn.addEventListener("click", () => mpModal.classList.remove("hidden"));
  mpCloseBtn.addEventListener("click", () => mpModal.classList.add("hidden"));
  mpModal.addEventListener("click", (e) => {
    if (e.target === mpModal) mpModal.classList.add("hidden");
  });

  mpHostBtn.addEventListener("click", () => MP && MP.hostRoom(mpHandlers));
  mpJoinBtn.addEventListener("click", () => {
    const code = mpJoinInput.value.trim();
    if (code && MP) MP.joinRoom(code, mpHandlers);
  });
  mpCopyBtn.addEventListener("click", () => {
    if (navigator.clipboard && mpRoomCode.textContent) {
      navigator.clipboard.writeText(mpRoomCode.textContent);
      mpCopyBtn.textContent = "Copied!";
      setTimeout(() => { mpCopyBtn.textContent = "Copy"; }, 1200);
    }
  });
  mpLeaveBtn.addEventListener("click", () => {
    if (MP) MP.disconnect();
    mpStatus.textContent = "Mode: Local 2-Player (Pass & Play)";
    mpRoomBox.classList.add("hidden");
    mpLeaveBtn.classList.add("hidden");
    onlineBtn.textContent = "🌐 Online";
    onlineBtn.classList.remove("connected");
  });

  themeSelect.addEventListener("change", (e) => {
    const themeKey = e.target.value;
    state.theme = themeKey;
    document.body.dataset.theme = themeKey;
    const t = ARENA_THEMES[themeKey] || ARENA_THEMES.plaza;
    scene.background.setHex(t.sky);
    scene.fog.color.setHex(t.sky);
    plazaMat.color.setHex(t.plaza);
    lightSqMat.color.setHex(t.lightSq);
    darkSqMat.color.setHex(t.darkSq);
    trimMat.color.setHex(t.trim);
  });

  // Resize Handler
  window.addEventListener("resize", () => {
    const w = viewportEl.clientWidth;
    const h = Math.max(1, viewportEl.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Animation Loop
  let elapsed = 0;
  function animate() {
    requestAnimationFrame(animate);
    elapsed += 0.05;

    // Staged Cinematic Combat Finisher (~1.8s)
    if (cinematic) {
      cinematic.t += 0.011;
      const att = cinematic.attackerMesh;
      const vic = cinematic.victimMesh;
      const type = cinematic.attackerCode[1];
      const color = cinematic.attackerCode[0];
      const burstParticles = window.__burstParticles || (window.__burstParticles = []);

      if (cinematic.t < 0.25) {
        // Stage 1: Dim arena lights, zoom in & move attacker to strike position
        const p = cinematic.t / 0.25;
        sunLight.intensity = 1.25 - p * 0.85;
        hemiLight.intensity = 0.44 - p * 0.28;
        finisherLight.intensity = p * 2.2;
        camera.position.lerp(cinematic.closeCam, 0.14);
        controls.target.lerp(cinematic.closeTarget, 0.14);
        if (att) {
          att.position.x = cinematic.fromPos.x + (cinematic.strikePos.x - cinematic.fromPos.x) * p;
          att.position.z = cinematic.fromPos.z + (cinematic.strikePos.z - cinematic.fromPos.z) * p;
          if (type === "Q" || type === "N") {
            att.position.y = 0.02 + p * 0.78;
            att.lookAt(cinematic.toPos.x, att.position.y, cinematic.toPos.z);
          } else if (type === "R") {
            // Shield Cat winds up with a 360-degree armored spin
            att.position.y = 0.02 + Math.sin(p * Math.PI) * 0.35;
            att.lookAt(cinematic.toPos.x, att.position.y, cinematic.toPos.z);
            att.rotation.y += p * Math.PI * 2;
          } else if (type === "B") {
            // Lancer Cat braces at distance and aims lance like a sharp cannon
            att.position.x = cinematic.fromPos.x + (cinematic.strikePos.x - cinematic.fromPos.x) * (p * 0.35);
            att.position.z = cinematic.fromPos.z + (cinematic.strikePos.z - cinematic.fromPos.z) * (p * 0.35);
            att.position.y = 0.02;
            att.lookAt(cinematic.toPos.x, att.position.y, cinematic.toPos.z);
          } else if (type === "P") {
            // Soldier Cat marches right up in front of victim with spear ready
            att.position.y = 0.02 + Math.abs(Math.sin(p * Math.PI * 2)) * 0.08;
            att.lookAt(cinematic.toPos.x, att.position.y, cinematic.toPos.z);
          } else {
            att.position.y = 0.02 + Math.sin(p * Math.PI) * 0.25;
            att.lookAt(cinematic.toPos.x, att.position.y, cinematic.toPos.z);
          }
        }
      } else if (cinematic.t < 0.70) {
        // Stage 2: Dramatic Sweeping Orbit + Realistic Volumetric Attack!
        const p = (cinematic.t - 0.25) / 0.45;
        const sweepAngle = (p - 0.5) * 0.75 * cinematic.sideSign;
        const sweepCam = new THREE.Vector3(
          cinematic.toPos.x + Math.sin(sweepAngle) * 3.1 + 1.4 * cinematic.sideSign,
          1.85,
          cinematic.toPos.z + Math.cos(sweepAngle) * 2.8 * cinematic.sideSign
        );
        camera.position.lerp(sweepCam, 0.1);
        controls.target.lerp(cinematic.closeTarget, 0.1);
        finisherLight.intensity = 2.4 + Math.sin(elapsed * 12) * 0.6;

        if (!cinematic.stage2Triggered) {
          cinematic.stage2Triggered = true;
          playSfx("capture");
          triggerUnitFinisher(cinematic.attackerCode, cinematic.strikePos, cinematic.toPos);
        }

        if (type === "Q") {
          // DRAGON BREATH: Pure roaring volumetric fire clouds & smoke (no cone/beam!)
          if (att) {
            att.position.y = 0.78 + Math.sin(elapsed * 6) * 0.05;
            for (let f = 0; f < 3; f++) {
              const flamePalette = [0xff4500, 0xff8800, 0xffd166];
              const fc = flamePalette[f % flamePalette.length];
              const vx = (cinematic.toPos.x - att.position.x) * 0.1 + (Math.random() - 0.5) * 0.05;
              const vy = (0.25 - (att.position.y + 0.65)) * 0.1 + (Math.random() - 0.5) * 0.04;
              const vz = (cinematic.toPos.z - att.position.z) * 0.1 + (Math.random() - 0.5) * 0.05;
              spawnGlowSprite(att.position.x, att.position.y + 0.65, att.position.z, fc, 0.58, vx, vy, vz, 0.58, true);
            }
            if (Math.random() < 0.7) {
              spawnGlowSprite(cinematic.toPos.x, 0.35, cinematic.toPos.z, 0x1c1a1e, 0.75, (Math.random() - 0.5) * 0.025, 0.055, (Math.random() - 0.5) * 0.025, 0.95, false);
            }
          }
          if (vic) {
            vic.position.x = cinematic.toPos.x + (Math.random() - 0.5) * 0.12;
            vic.position.z = cinematic.toPos.z + (Math.random() - 0.5) * 0.12;
            const sc = Math.max(0.01, 1 - p);
            vic.scale.set(sc, sc * 0.78, sc);
            if (p > 0.92) piecesGroup.remove(vic);
          }
        } else if (type === "R") {
          // SHIELD BASH: Heavy shield slam that sends the victim flying OUT OF THE BOARD
          if (att) {
            const leap = Math.min(1, p * 1.6);
            att.position.x = cinematic.strikePos.x + (cinematic.toPos.x - cinematic.strikePos.x) * leap;
            att.position.z = cinematic.strikePos.z + (cinematic.toPos.z - cinematic.strikePos.z) * leap;
            att.position.y = 0.02 + Math.sin(leap * Math.PI) * 0.6;
            att.rotation.x = Math.sin(leap * Math.PI) * 0.4;
          }
          if (vic && p > 0.24) {
            const dx = cinematic.toPos.x - cinematic.strikePos.x;
            const dz = cinematic.toPos.z - cinematic.strikePos.z;
            const len = Math.max(0.01, Math.hypot(dx, dz));
            vic.position.x += (dx / len) * 0.36;
            vic.position.z += (dz / len) * 0.36;
            vic.position.y += 0.34 - (p - 0.24) * 0.22;
            vic.rotation.x += 0.35;
            vic.rotation.z += 0.28;
            if (p > 0.94) piecesGroup.remove(vic);
          }
        } else if (type === "B") {
          // LANCE CANNON: Fires sharp cannon-blast with recoil, then rides onto square
          if (att) {
            const dx = cinematic.toPos.x - cinematic.strikePos.x;
            const dz = cinematic.toPos.z - cinematic.strikePos.z;
            const recoil = p < 0.3 ? -Math.sin((p / 0.3) * Math.PI) * 0.35 : (p - 0.3) / 0.7;
            att.position.x = cinematic.strikePos.x + dx * recoil;
            att.position.z = cinematic.strikePos.z + dz * recoil;
            att.rotation.x = p < 0.3 ? -0.28 : 0.2;
          }
          if (vic) {
            const dx = cinematic.toPos.x - cinematic.strikePos.x;
            const dz = cinematic.toPos.z - cinematic.strikePos.z;
            const len = Math.max(0.01, Math.hypot(dx, dz));
            vic.position.x += (dx / len) * 0.28;
            vic.position.z += (dz / len) * 0.28;
            vic.position.y += 0.06 - p * 0.09;
            vic.rotation.z += 0.3;
            const sc = Math.max(0.01, 1 - p * 1.15);
            vic.scale.setScalar(sc);
            if (p > 0.85) piecesGroup.remove(vic);
          }
        } else if (type === "N") {
          // WARHORSE STOMP: Mid-air front flip and crushing stomp flattening victim
          if (att) {
            const moveT = Math.min(1, p * 1.5);
            att.position.x = cinematic.strikePos.x + (cinematic.toPos.x - cinematic.strikePos.x) * moveT;
            att.position.z = cinematic.strikePos.z + (cinematic.toPos.z - cinematic.strikePos.z) * moveT;
            att.position.y = p < 0.45 ? 0.8 + Math.sin((p / 0.45) * Math.PI * 0.5) * 0.95 : Math.max(0.02, 1.75 * (1 - (p - 0.45) / 0.25));
            att.rotation.x = p < 0.45 ? p * Math.PI * 4.4 : 0;
          }
          if (vic && p > 0.38) {
            const squash = Math.max(0.04, 1 - (p - 0.38) * 1.7);
            vic.scale.set(1.35, squash, 1.35);
            if (p > 0.88) piecesGroup.remove(vic);
          }
        } else if (type === "K") {
          // ROYAL SMITE: King rises while victim levitates in lightning beam and shatters
          if (att) {
            att.position.y = 0.02 + Math.sin(p * Math.PI) * 0.45;
            att.rotation.y += 0.05;
          }
          if (vic) {
            vic.position.y = 0.02 + p * 0.85;
            vic.rotation.y += 0.28;
            const sc = Math.max(0.01, 1 - p * 1.15);
            vic.scale.setScalar(sc);
            if (p > 0.85) piecesGroup.remove(vic);
          }
        } else {
          // SPEAR STAB (Pawn): Grounded, sharp forward spear stab into victim
          if (att) {
            const jab = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) * 0.75 : (p < 0.65 ? Math.sin(((p - 0.35) / 0.3) * Math.PI) * 0.85 : (p - 0.65) / 0.35);
            att.position.x = cinematic.strikePos.x + (cinematic.toPos.x - cinematic.strikePos.x) * Math.min(1, jab);
            att.position.z = cinematic.strikePos.z + (cinematic.toPos.z - cinematic.strikePos.z) * Math.min(1, jab);
            att.position.y = 0.02;
            att.rotation.x = 0.34;
          }
          if (vic && p > 0.15) {
            vic.rotation.z = Math.min(Math.PI / 2, (p - 0.15) * 2.6);
            const sc = Math.max(0.01, 1 - (p - 0.15) * 1.25);
            vic.scale.setScalar(sc);
            if (p > 0.88) piecesGroup.remove(vic);
          }
        }
      } else {
        // Stage 3: Restore arena lighting, claim square & glide camera back
        if (vic && vic.parent) piecesGroup.remove(vic);

        const p = (cinematic.t - 0.70) / 0.30;
        sunLight.intensity = 0.4 + p * 0.85;
        hemiLight.intensity = 0.16 + p * 0.28;
        finisherLight.intensity = Math.max(0, 2.2 * (1 - p));

        if (att) {
          att.position.x = att.position.x + (cinematic.toPos.x - att.position.x) * 0.25;
          att.position.z = att.position.z + (cinematic.toPos.z - att.position.z) * 0.25;
          att.position.y = att.position.y + (0.02 - att.position.y) * 0.25;
        }
        camera.position.lerp(cinematic.savedCam, 0.14);
        controls.target.lerp(cinematic.savedTarget, 0.14);

        if (cinematic.t >= 1) {
          sunLight.intensity = 1.25;
          hemiLight.intensity = 0.44;
          finisherLight.intensity = 0;
          if (att) {
            att.position.set(cinematic.toPos.x, 0.02, cinematic.toPos.z);
            att.rotation.set(0, color === "w" ? Math.PI : 0, 0);
          }
          camera.position.copy(cinematic.savedCam);
          controls.target.copy(cinematic.savedTarget);
          viewportEl.classList.remove("is-cinematic");
          const done = cinematic.onComplete;
          cinematic = null;
          if (done) done();
        }
      }
    } else if (cameraOrbitAnim) {
      // Smooth 180-degree orbital arc on Flip Board (never crosses the overhead pole!)
      cameraOrbitAnim.t = Math.min(1, cameraOrbitAnim.t + 0.045);
      const t = cameraOrbitAnim.t;
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const angle = cameraOrbitAnim.startAngle + cameraOrbitAnim.delta * ease;
      const r = cameraOrbitAnim.startR + (cameraOrbitAnim.endR - cameraOrbitAnim.startR) * ease;
      const y = cameraOrbitAnim.startY + (cameraOrbitAnim.endY - cameraOrbitAnim.startY) * ease;
      camera.position.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
      controls.target.lerp(new THREE.Vector3(0, 0, 0), 0.2);
      if (t >= 1) {
        camera.position.set(0, 7.8, state.flipped ? -8.6 : 8.6);
        controls.target.set(0, 0, 0);
        cameraOrbitAnim = null;
      }
    } else if (cameraTargetPos) {
      // Smooth camera glide on Flip / Reset Camera
      camera.position.lerp(cameraTargetPos, 0.12);
      controls.target.lerp(new THREE.Vector3(0, 0, 0), 0.12);
      if (camera.position.distanceTo(cameraTargetPos) < 0.05) {
        camera.position.copy(cameraTargetPos);
        cameraTargetPos = null;
      }
    }

    // Gentle floating bob on selected cat
    if (state.selected) {
      const selMesh = pieceGrid[state.selected.row][state.selected.col];
      if (selMesh && !animations.some((a) => a.mesh === selMesh)) {
        selMesh.position.y = 0.24 + Math.sin(elapsed * 2.2) * 0.04;
      }
    }

    // Pulse check ring
    if (checkRing.visible) {
      const s = 1 + Math.sin(elapsed * 3.5) * 0.07;
      checkRing.scale.set(s, s, 1);
    }

    // Flicker battle braziers & drift ambient embers
    brazierFlames.forEach((b) => {
      const f = 0.9 + Math.sin(elapsed * 3.1 + b.seed) * 0.14 + Math.cos(elapsed * 5.7) * 0.06;
      b.flame.scale.set(1, f, 1);
      b.glow.intensity = 0.75 + Math.sin(elapsed * 4.2 + b.seed) * 0.18;
    });
    ambientEmbers.forEach((e) => {
      e.mesh.position.y += e.vy;
      e.mesh.position.x += Math.sin(elapsed * 0.8 + e.phase) * 0.004;
      if (e.mesh.position.y > 3.2) e.mesh.position.y = 0.1;
    });
    bastionCrystals.forEach((c, idx) => {
      c.rotation.y += 0.025;
      c.position.y = 0.46 + Math.sin(elapsed * 1.8 + idx) * 0.04;
    });

    // Realistic & Animatic Piece Movement Transitions
    const fxList = window.__finisherFx || (window.__finisherFx = []);
    const burstParticles = window.__burstParticles || (window.__burstParticles = []);
    const settleAnims = window.__settleAnims || (window.__settleAnims = []);

    for (let i = animations.length - 1; i >= 0; i--) {
      const anim = animations[i];
      anim.progress = Math.min(1, anim.progress + anim.speed);
      const t = anim.progress;
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      anim.mesh.position.x = anim.startX + (anim.endX - anim.startX) * ease;
      anim.mesh.position.z = anim.startZ + (anim.endZ - anim.startZ) * ease;

      // Turn smoothly toward movement direction, then back to rest facing
      if (t < 0.8) {
        anim.mesh.rotation.y = anim.moveYaw;
      } else {
        const turnBack = (t - 0.8) / 0.2;
        anim.mesh.rotation.y = anim.moveYaw + (anim.restYaw - anim.moveYaw) * turnBack;
      }

      // Unit-specific stride / flight motion
      if (anim.type === "Q") {
        // Dragon flight: high smooth glide + gentle wing-trail sparks
        anim.mesh.position.y = 0.02 + Math.sin(t * Math.PI) * anim.arcHeight;
        anim.mesh.rotation.x = Math.sin(t * Math.PI) * 0.22;
        if (Math.random() < 0.45) {
          const trailColor = anim.code[0] === "w" ? 0x22d3ee : 0xff4d6d;
          const spark = new THREE.Mesh(
            new THREE.SphereGeometry(0.035, 6, 6),
            new THREE.MeshBasicMaterial({ color: trailColor, transparent: true, opacity: 0.75 })
          );
          spark.position.set(anim.mesh.position.x, anim.mesh.position.y + 0.35, anim.mesh.position.z);
          scene.add(spark);
          burstParticles.push({ mesh: spark, vx: 0, vy: -0.01, vz: 0, life: 0.45 });
        }
      } else if (anim.bounces > 1) {
        // Gallop / Heavy March multi-bounce stride
        anim.mesh.position.y = 0.02 + Math.abs(Math.sin(t * Math.PI * anim.bounces)) * anim.arcHeight;
        anim.mesh.rotation.x = Math.sin(t * Math.PI * anim.bounces) * 0.14;
      } else {
        // Crisp single hop
        anim.mesh.position.y = 0.02 + Math.sin(t * Math.PI) * anim.arcHeight;
        anim.mesh.rotation.x = Math.sin(t * Math.PI) * 0.16;
      }

      if (t >= 1) {
        anim.mesh.position.y = 0.02;
        anim.mesh.rotation.set(0, anim.restYaw, 0);
        // Trigger landing squash & subtle dust puff ring
        settleAnims.push({ mesh: anim.mesh, t: 0 });
        const dust = new THREE.Mesh(
          new THREE.RingGeometry(0.16, 0.26, 20),
          new THREE.MeshBasicMaterial({ color: 0xd8d0c2, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
        );
        dust.rotation.x = -Math.PI / 2;
        dust.position.set(anim.endX, 0.035, anim.endZ);
        scene.add(dust);
        fxList.push({ mesh: dust, kind: "shockwave", life: 0.55, maxScale: 1.6 });
        animations.splice(i, 1);
      }
    }

    // Landing Squash-and-Stretch Settle
    for (let i = settleAnims.length - 1; i >= 0; i--) {
      const s = settleAnims[i];
      s.t += 0.14;
      const squash = 1 - Math.sin(s.t * Math.PI) * 0.13;
      const stretch = 1 + Math.sin(s.t * Math.PI) * 0.07;
      s.mesh.scale.set(stretch, squash, stretch);
      if (s.t >= 1) {
        s.mesh.scale.set(1, 1, 1);
        settleAnims.splice(i, 1);
      }
    }

    // Finisher Shockwaves & Light Beams
    if (fxList) {
      for (let i = fxList.length - 1; i >= 0; i--) {
        const fx = fxList[i];
        fx.life -= 0.045;
        if (fx.kind === "shockwave") {
          const sc = 1 + (1 - fx.life) * (fx.maxScale || 3);
          fx.mesh.scale.set(sc, sc, 1);
        } else if (fx.kind === "beam") {
          const w = Math.max(0.1, fx.life);
          fx.mesh.scale.set(w, 1, w);
        }
        fx.mesh.material.opacity = Math.max(0, fx.life * 0.9);
        if (fx.life <= 0) {
          scene.remove(fx.mesh);
          fxList.splice(i, 1);
        }
      }
    }

    // Capture knockback & shrink
    const captureAnims = window.__captureAnims;
    if (captureAnims) {
      for (let i = captureAnims.length - 1; i >= 0; i--) {
        const c = captureAnims[i];
        c.progress += 0.06;
        c.mesh.position.x += c.vx;
        c.mesh.position.y += c.vy;
        c.mesh.position.z += c.vz;
        c.vy -= 0.012;
        c.mesh.rotation.x += 0.12;
        const sc = Math.max(0.01, 1 - c.progress);
        c.mesh.scale.setScalar(sc);
        if (c.progress >= 1) {
          piecesGroup.remove(c.mesh);
          captureAnims.splice(i, 1);
        }
      }
    }

    // Capture burst sparks, fire clouds, smoke & stone debris
    if (burstParticles) {
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.life -= 0.036;
        p.mesh.position.x += p.vx;
        p.mesh.position.y += p.vy;
        p.mesh.position.z += p.vz;
        if (p.isSprite) {
          p.mesh.scale.x += p.grow || 0.02;
          p.mesh.scale.y += p.grow || 0.02;
          p.mesh.material.opacity = Math.max(0, p.life);
        } else {
          p.vy -= 0.01;
          p.mesh.rotation.x += 0.12;
          p.mesh.rotation.z += 0.08;
          if (p.mesh.position.y < -0.15) p.vy *= -0.35;
        }
        if (p.life <= 0) {
          scene.remove(p.mesh);
          burstParticles.splice(i, 1);
        }
      }
    }

    // Impact Camera Shake
    if (cameraShake > 0.005) {
      camera.position.x += (Math.random() - 0.5) * cameraShake;
      camera.position.y += (Math.random() - 0.5) * cameraShake;
      cameraShake *= 0.85;
    } else {
      cameraShake = 0;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  rebuild3DPieces();
  updateHighlights();
  renderUI();
  animate();
})();
