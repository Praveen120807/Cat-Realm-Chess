/**
 * Heroic High-Detail 3D Cat Army Miniatures for Three.js
 * Features procedural fur/steel textures, multi-layered armor, visored helms,
 * rearing warhorse, dragon wings with glowing membranes, and ornate faction gear.
 */
(() => {
  const texCache = {};

  function getFurTexture(isWhite) {
    const key = `fur_${isWhite}`;
    if (texCache[key]) return texCache[key];
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isWhite) {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.6, "#edf3f8");
      grad.addColorStop(1, "#cfdbe6");
    } else {
      grad.addColorStop(0, "#413e4f");
      grad.addColorStop(0.6, "#2b2936");
      grad.addColorStop(1, "#1a1822");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = isWhite ? "rgba(175, 195, 215, 0.28)" : "rgba(95, 90, 118, 0.28)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 200; i++) {
      const x = (i * 47) % 256;
      const y = (i * 83) % 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (i % 3 - 1) * 2, y + 10);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    texCache[key] = tex;
    return tex;
  }

  function getArmorTexture(isWhite) {
    const key = `armor_${isWhite}`;
    if (texCache[key]) return texCache[key];
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    if (isWhite) {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#dce6f0");
      grad.addColorStop(1, "#b4c5d6");
    } else {
      grad.addColorStop(0, "#7c8296");
      grad.addColorStop(0.5, "#525668");
      grad.addColorStop(1, "#333642");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = isWhite ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    for (let y = 0; y < 256; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    texCache[key] = tex;
    return tex;
  }

  window.createCatPieceMesh = function createCatPieceMesh(code) {
    const color = code[0]; // 'w' or 'b'
    const type = code[1];  // 'K', 'Q', 'R', 'B', 'N', 'P'
    const isWhite = color === "w";

    const group = new THREE.Group();
    group.userData = { code, color, type };

    const furTex = getFurTexture(isWhite);
    const armorTex = getArmorTexture(isWhite);

    const furMat = new THREE.MeshStandardMaterial({
      map: furTex,
      roughness: 0.55,
      metalness: 0.04
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xf8fafc : 0x3f3c4d,
      roughness: 0.55
    });
    const patchMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x0284c7 : 0x880a1e,
      roughness: 0.5
    });
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x38bdf8 : 0xc81e3d,
      roughness: 0.48
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x00d8ff : 0xff1e3c,
      emissive: isWhite ? 0x003344 : 0x44040e,
      roughness: 0.1
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const armorMat = new THREE.MeshStandardMaterial({
      map: armorTex,
      roughness: 0.32,
      metalness: 0.45
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x06b6d4 : 0xb80c24,
      emissive: isWhite ? 0x001c24 : 0x240207,
      roughness: 0.28,
      metalness: 0.35
    });
    const trimGoldMat = new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      roughness: 0.28,
      metalness: 0.55
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x0369a1 : 0x8f0b20,
      roughness: 0.6
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0x1e3a4c : 0x241216,
      roughness: 0.65
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: isWhite ? 0xcbd8e3 : 0x16151c,
      roughness: 0.42,
      metalness: 0.22
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x121116,
      roughness: 0.5
    });

    function addBase(radius = 0.38) {
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(radius, 0),
        new THREE.Vector2(radius, 0.035),
        new THREE.Vector2(radius * 0.92, 0.068),
        new THREE.Vector2(radius * 0.96, 0.098),
        new THREE.Vector2(radius * 0.88, 0.115),
        new THREE.Vector2(0, 0.115)
      ];
      const base = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), baseMat);
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, 0.022, 12, 36), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.1;
      group.add(rim);
    }

    function addSuitedBody(scale = 1, yStart = 0.1, suitMat = cloakMat, plateMat = armorMat, target = group) {
      const bodyGrp = new THREE.Group();
      bodyGrp.position.y = yStart;
      bodyGrp.scale.setScalar(scale);

      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.24, 0),
        new THREE.Vector2(0.26, 0.14),
        new THREE.Vector2(0.21, 0.32),
        new THREE.Vector2(0.16, 0.46),
        new THREE.Vector2(0, 0.48)
      ];
      const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), suitMat);
      torso.castShadow = true;
      torso.receiveShadow = true;
      bodyGrp.add(torso);

      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.198, 24, 18), plateMat);
      chest.scale.set(0.96, 1.12, 0.74);
      chest.position.set(0, 0.3, 0.075);
      chest.castShadow = true;
      bodyGrp.add(chest);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.238, 0.065, 28), leatherMat);
      belt.position.y = 0.2;
      bodyGrp.add(belt);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.072, 0.045), trimGoldMat);
      buckle.position.set(0, 0.2, 0.228);
      bodyGrp.add(buckle);

      [-1, 1].forEach((side) => {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), plateMat);
        pauldron.scale.set(1.12, 0.86, 1.02);
        pauldron.position.set(side * 0.185, 0.4, 0.02);
        pauldron.castShadow = true;
        bodyGrp.add(pauldron);

        const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 8, 18), trimGoldMat);
        pauldronTrim.position.set(side * 0.185, 0.38, 0.02);
        pauldronTrim.rotation.x = Math.PI / 2;
        bodyGrp.add(pauldronTrim);

        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.22, 16), suitMat);
        leg.position.set(side * 0.105, 0.14, 0.19);
        leg.rotation.x = 0.14;
        leg.castShadow = true;
        bodyGrp.add(leg);

        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), bellyMat);
        paw.scale.set(1.0, 0.68, 1.35);
        paw.position.set(side * 0.105, 0.035, 0.23);
        paw.castShadow = true;
        bodyGrp.add(paw);
      });

      target.add(bodyGrp);
      return bodyGrp;
    }

    function addCatHead(y, scale = 1, target = group, options = {}) {
      const headGrp = new THREE.Group();
      headGrp.position.y = y;
      headGrp.scale.setScalar(scale);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 32, 26), furMat);
      head.scale.set(1.14, 0.92, 1.0);
      head.castShadow = true;
      headGrp.add(head);

      [-1, 1].forEach((side) => {
        const cheekTuft = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.105, 12), furMat);
        cheekTuft.position.set(side * 0.21, -0.04, 0.02);
        cheekTuft.rotation.z = -side * 1.35;
        headGrp.add(cheekTuft);

        const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), bellyMat);
        muzzlePad.position.set(side * 0.055, -0.05, 0.175);
        muzzlePad.scale.set(1.05, 0.85, 0.75);
        headGrp.add(muzzlePad);
      });

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), earInnerMat);
      nose.scale.set(1.2, 0.8, 0.8);
      nose.position.set(0, -0.015, 0.225);
      headGrp.add(nose);

      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 18), furMat);
        ear.position.set(side * 0.14, 0.175, 0.01);
        ear.rotation.z = -side * 0.32;
        ear.castShadow = true;
        headGrp.add(ear);

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.11, 14), earInnerMat);
        inner.position.set(side * 0.14, 0.165, 0.038);
        inner.rotation.z = -side * 0.32;
        headGrp.add(inner);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), eyeMat);
        eye.scale.set(0.95, 1.15, 0.65);
        eye.position.set(side * 0.09, 0.03, 0.182);
        headGrp.add(eye);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.023, 12, 12), pupilMat);
        pupil.scale.set(0.65, 1.1, 0.5);
        pupil.position.set(side * 0.09, 0.03, 0.205);
        headGrp.add(pupil);

        const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), shineMat);
        shine1.position.set(side * 0.09 - 0.014, 0.048, 0.215);
        headGrp.add(shine1);
      });

      if (options.whiskers !== false) {
        [-1, 1].forEach((side) => {
          [-0.025, -0.055].forEach((wy, idx) => {
            const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.14, 6), darkMat);
            w.rotation.z = Math.PI / 2 - side * (idx === 0 ? 0.08 : -0.1);
            w.position.set(side * 0.165, wy, 0.165);
            headGrp.add(w);
          });
        });
      }

      target.add(headGrp);
      return headGrp;
    }

    function addTail(y = 0.18, scale = 1, mat = furMat, target = group) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, y, -0.18 * scale),
        new THREE.Vector3(0.08 * scale, y + 0.1 * scale, -0.34 * scale),
        new THREE.Vector3(0.04 * scale, y + 0.28 * scale, -0.3 * scale),
        new THREE.Vector3(-0.04 * scale, y + 0.35 * scale, -0.2 * scale)
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.038 * scale, 12, false), mat);
      tail.castShadow = true;
      target.add(tail);
    }

    function createDragonWing(side) {
      const wingGrp = new THREE.Group();
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.24, 0.38, 0.54, 0.44);
      shape.quadraticCurveTo(0.38, 0.2, 0.48, 0.08);
      shape.quadraticCurveTo(0.3, 0.04, 0.34, -0.12);
      shape.quadraticCurveTo(0.16, -0.02, 0, -0.15);
      shape.closePath();

      const membrane = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
          depth: 0.022,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.008,
          bevelSegments: 3
        }),
        goldMat
      );
      membrane.castShadow = true;
      wingGrp.add(membrane);

      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.6, 10), armorMat);
      arm.position.set(0.26, 0.22, 0.015);
      arm.rotation.z = -0.82;
      wingGrp.add(arm);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 8), trimGoldMat);
      claw.position.set(0.53, 0.44, 0.015);
      claw.rotation.z = -0.6;
      wingGrp.add(claw);

      wingGrp.scale.x = side;
      wingGrp.rotation.y = -side * 0.38;
      return wingGrp;
    }

    function createShieldGeometry() {
      const shape = new THREE.Shape();
      shape.moveTo(-0.21, 0.3);
      shape.lineTo(0.21, 0.3);
      shape.lineTo(0.2, -0.13);
      shape.quadraticCurveTo(0, -0.34, -0.2, -0.13);
      shape.closePath();

      return new THREE.ExtrudeGeometry(shape, {
        depth: 0.048,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 3
      });
    }

    // 1. KING CAT (Armored Lion-King Suit + Cape + Jeweled Crown + Winged Scepter)
    if (type === "K") {
      addBase(0.39);
      addSuitedBody(1.14, 0.1, cloakMat, armorMat);

      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.38, 0.56, 28, 1, false, Math.PI * 0.56, Math.PI * 0.88),
        cloakMat
      );
      cape.position.y = 0.38;
      cape.castShadow = true;
      group.add(cape);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.048, 14, 28), bellyMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.63;
      group.add(collar);

      addCatHead(0.78, 1.08);
      addTail(0.18, 1.08, patchMat);

      const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.13, 0.11, 24), trimGoldMat);
      crownBase.position.y = 1.01;
      crownBase.castShadow = true;
      group.add(crownBase);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 10), trimGoldMat);
        spike.position.set(Math.cos(a) * 0.122, 1.1, Math.sin(a) * 0.122);
        group.add(spike);
      }

      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.84, 14), trimGoldMat);
      staff.position.set(0.31, 0.52, 0.14);
      staff.castShadow = true;
      group.add(staff);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
      orb.position.set(0.31, 0.96, 0.14);
      group.add(orb);
    }

    // 2. DRAGON CAT (Suited Dragon-Scale Armor + Glowing Wings + Horns + Spiked Tail)
    else if (type === "Q") {
      addBase(0.38);
      addSuitedBody(1.08, 0.1, furMat, armorMat);
      addCatHead(0.75, 1.04);

      // Glowing Chest Core Gem
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
      core.position.set(0, 0.43, 0.22);
      group.add(core);

      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.12, 8), trimGoldMat);
        sp.position.set(0, 0.58 - i * 0.1, -0.22 - i * 0.02);
        sp.rotation.x = -Math.PI / 2.2;
        group.add(sp);
      }

      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 14), trimGoldMat);
        horn.position.set(side * 0.1, 0.99, -0.03);
        horn.rotation.z = -side * 0.45;
        horn.rotation.x = -0.25;
        horn.castShadow = true;
        group.add(horn);

        const wing = createDragonWing(side);
        wing.position.set(side * 0.1, 0.5, -0.14);
        group.add(wing);
      });

      addTail(0.2, 1.15, patchMat);
      const tailSpade = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 8), trimGoldMat);
      tailSpade.position.set(-0.04, 0.6, -0.25);
      tailSpade.rotation.x = 0.5;
      group.add(tailSpade);
    }

    // 3. BULKY SHIELD DEFENDER CAT (Full Heavy Knight Plate Suit + Crested Visor Helm + Tower Shield)
    else if (type === "R") {
      addBase(0.39);
      const bodyGroup = new THREE.Group();
      bodyGroup.rotation.y = 0.45;
      group.add(bodyGroup);

      addSuitedBody(1.14, 0.1, armorMat, armorMat, bodyGroup);

      addCatHead(0.7, 0.98, bodyGroup, { whiskers: false });
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
        armorMat
      );
      helm.position.y = 0.72;
      helm.castShadow = true;
      bodyGroup.add(helm);

      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.3), cloakMat);
      crest.position.set(0, 0.93, -0.02);
      crest.castShadow = true;
      bodyGroup.add(crest);

      const shield = new THREE.Mesh(createShieldGeometry(), armorMat);
      shield.position.set(0, 0.38, 0.3);
      shield.castShadow = true;
      bodyGroup.add(shield);

      const inlay = new THREE.Mesh(createShieldGeometry(), cloakMat);
      inlay.scale.set(0.76, 0.78, 1.15);
      inlay.position.set(0, 0.38, 0.31);
      bodyGroup.add(inlay);

      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.36, 0.07), trimGoldMat);
      crossV.position.set(0, 0.38, 0.32);
      bodyGroup.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.07), trimGoldMat);
      crossH.position.set(0, 0.43, 0.32);
      bodyGroup.add(crossH);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.025), armorMat);
      blade.position.set(-0.27, 0.65, -0.12);
      blade.rotation.z = 0.35;
      blade.castShadow = true;
      bodyGroup.add(blade);
    }

    // 4. LANCER CAT ON BARDED WARHORSE (Bishop)
    else if (type === "B") {
      addBase(0.39);
      const cavGroup = new THREE.Group();
      cavGroup.rotation.y = -0.48;
      group.add(cavGroup);

      const horseBody = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 18), armorMat);
      horseBody.scale.set(0.84, 0.86, 1.5);
      horseBody.position.set(0, 0.33, 0);
      horseBody.castShadow = true;
      cavGroup.add(horseBody);

      const barding = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.17, 0.44), cloakMat);
      barding.position.set(0, 0.32, 0);
      cavGroup.add(barding);

      [
        [-0.09, 0.17, -0.45],
        [0.09, 0.17, -0.35],
        [-0.09, -0.16, 0.25],
        [0.09, -0.16, 0.25]
      ].forEach(([lx, lz, rotX]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.22, 12), darkMat);
        leg.position.set(lx, 0.2, lz);
        leg.rotation.x = rotX;
        leg.castShadow = true;
        cavGroup.add(leg);
      });

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.115, 0.28, 18), furMat);
      neck.position.set(0, 0.48, 0.21);
      neck.rotation.x = 0.5;
      neck.castShadow = true;
      cavGroup.add(neck);

      const horseHead = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), armorMat);
      horseHead.scale.set(0.72, 0.8, 1.48);
      horseHead.position.set(0, 0.58, 0.32);
      horseHead.rotation.x = 0.38;
      horseHead.castShadow = true;
      cavGroup.add(horseHead);

      const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.26, 18), armorMat);
      rider.position.set(0, 0.52, -0.02);
      rider.castShadow = true;
      cavGroup.add(rider);

      const riderHead = addCatHead(0.71, 0.74, cavGroup, { whiskers: false });
      riderHead.position.z = -0.02;

      const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.98, 12), trimGoldMat);
      lance.rotation.x = Math.PI / 2 - 0.16;
      lance.position.set(0.17, 0.52, 0.18);
      lance.castShadow = true;
      cavGroup.add(lance);

      const lanceTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), goldMat);
      lanceTip.rotation.x = Math.PI / 2 - 0.16;
      lanceTip.position.set(0.17, 0.6, 0.66);
      cavGroup.add(lanceTip);

      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.2, 4), cloakMat);
      pennant.rotation.x = -Math.PI / 2;
      pennant.position.set(0.17, 0.56, 0.48);
      cavGroup.add(pennant);
    }

    // 5. REARING WARHORSE WITH SUITED CAT OUTRIDER (Knight)
    else if (type === "N") {
      addBase(0.37);
      const horseGroup = new THREE.Group();
      horseGroup.rotation.y = 0.52;
      horseGroup.rotation.x = -0.14; // Heroic slight rearing tilt!
      group.add(horseGroup);

      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 18), furMat);
      chest.scale.set(0.86, 1.16, 0.98);
      chest.position.set(0, 0.34, -0.02);
      chest.castShadow = true;
      horseGroup.add(chest);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.165, 0.38, 22), furMat);
      neck.position.set(0, 0.57, 0.02);
      neck.rotation.x = 0.34;
      neck.castShadow = true;
      horseGroup.add(neck);

      for (let i = 0; i < 4; i++) {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), cloakMat);
        tuft.scale.set(0.7, 1.2, 1.2);
        tuft.position.set(0, 0.71 - i * 0.09, -0.07 - i * 0.025);
        tuft.castShadow = true;
        horseGroup.add(tuft);
      }

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 16), armorMat);
      snout.scale.set(0.76, 0.82, 1.5);
      snout.position.set(0, 0.74, 0.16);
      snout.rotation.x = 0.38;
      snout.castShadow = true;
      horseGroup.add(snout);

      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 12), furMat);
        ear.position.set(side * 0.06, 0.86, 0.04);
        ear.rotation.z = -side * 0.2;
        horseGroup.add(ear);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), eyeMat);
        eye.position.set(side * 0.09, 0.77, 0.15);
        horseGroup.add(eye);
      });

      const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.017, 10, 22), trimGoldMat);
      bridle.position.set(0, 0.7, 0.23);
      bridle.rotation.x = 0.38;
      horseGroup.add(bridle);

      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.2), leatherMat);
      saddle.position.set(0, 0.47, -0.08);
      horseGroup.add(saddle);

      const riderBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.105, 0.21, 18), cloakMat);
      riderBody.position.set(0, 0.59, -0.1);
      riderBody.castShadow = true;
      horseGroup.add(riderBody);

      const riderHead = addCatHead(0.77, 0.65, horseGroup, { whiskers: false });
      riderHead.position.z = -0.1;

      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 8), trimGoldMat);
      feather.position.set(0.05, 0.9, -0.1);
      feather.rotation.z = -0.35;
      horseGroup.add(feather);
    }

    // 6. SUITED SOLDIER CAT (Pawn)
    else {
      addBase(0.32);
      addSuitedBody(0.82, 0.1, cloakMat, armorMat);
      addCatHead(0.56, 0.85);
      addTail(0.16, 0.82, furMat);

      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.172, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        armorMat
      );
      helm.position.y = 0.58;
      helm.castShadow = true;
      group.add(helm);

      const helmBrim = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.016, 10, 28), trimGoldMat);
      helmBrim.rotation.x = Math.PI / 2;
      helmBrim.position.y = 0.58;
      group.add(helmBrim);

      const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.042, 24), leatherMat);
      buckler.rotation.x = Math.PI / 2;
      buckler.position.set(-0.2, 0.32, 0.11);
      buckler.rotation.z = 0.3;
      buckler.castShadow = true;
      group.add(buckler);

      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), trimGoldMat);
      boss.position.set(-0.2, 0.32, 0.135);
      group.add(boss);

      const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 12), leatherMat);
      spear.position.set(0.22, 0.42, 0.06);
      spear.castShadow = true;
      group.add(spear);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 10), armorMat);
      tip.position.set(0.22, 0.8, 0.06);
      group.add(tip);
    }

    return group;
  };
})();
