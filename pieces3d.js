/**
 * High-Craft 3D Cat Army Miniatures for Three.js
 * Focused on expressive cat anatomy, distinct silhouettes, calico/tuxedo markings,
 * and rich role gear (King, Dragon Cat, Shield Tank Cat, Charging Lancer Cat, Warhorse, Soldier Cat).
 */
window.createCatPieceMesh = function createCatPieceMesh(code) {
  const color = code[0]; // 'w' or 'b'
  const type = code[1];  // 'K', 'Q', 'R', 'B', 'N', 'P'
  const isWhite = color === "w";

  const group = new THREE.Group();
  group.userData = { code, color, type };

  // Stylized Cat Fur & Gear Materials (White + Cyan vs Black + Crimson Red)
  const furMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xf2f6fa : 0x1e1d24,
    roughness: 0.58,
    metalness: 0.03
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xffffff : 0x32303b,
    roughness: 0.6
  });
  const patchMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0x18b6d9 : 0x9e0e26, // Cyan markings for White; deep crimson markings for Black
    roughness: 0.55
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0x7ae7ff : 0xd92647,
    roughness: 0.5
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0x00d8ff : 0xff1e42,
    emissive: isWhite ? 0x004a59 : 0x520512,
    roughness: 0.12
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0e });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const armorMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xdbe7f0 : 0x2a2b33,
    roughness: 0.28,
    metalness: 0.72
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0x00c2e8 : 0xdc143c,
    emissive: isWhite ? 0x002b36 : 0x33030d,
    roughness: 0.24,
    metalness: 0.68
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0x0891b2 : 0xa80f28,
    roughness: 0.65
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0x0e7490 : 0x4a121b,
    roughness: 0.75
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xe2eef5 : 0x141318,
    roughness: 0.4,
    metalness: 0.18
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111014,
    roughness: 0.55
  });

  // Pedestal Base
  function addBase(radius = 0.36) {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(radius, 0),
      new THREE.Vector2(radius, 0.035),
      new THREE.Vector2(radius * 0.9, 0.07),
      new THREE.Vector2(radius * 0.93, 0.095),
      new THREE.Vector2(0, 0.095)
    ];
    const base = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), baseMat);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.9, 0.016, 10, 28), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.095;
    group.add(rim);
  }

  // Organic Sitting Cat Body (haunches + chest tuft + front legs + paws)
  function addCatBody(scale = 1, yStart = 0.09, torsoMat = furMat, target = group) {
    const bodyGrp = new THREE.Group();
    bodyGrp.position.y = yStart;
    bodyGrp.scale.setScalar(scale);

    // Plump pear torso
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.27, 0.14),
      new THREE.Vector2(0.22, 0.32),
      new THREE.Vector2(0.16, 0.46),
      new THREE.Vector2(0, 0.48)
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), torsoMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGrp.add(torso);

    // Soft Belly / Chest Tuft
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bellyMat);
    belly.scale.set(0.9, 1.35, 0.75);
    belly.position.set(0, 0.22, 0.11);
    bodyGrp.add(belly);

    // Side Haunches (gives unmistakable sitting-cat silhouette!)
    [-1, 1].forEach((side) => {
      const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), torsoMat);
      haunch.scale.set(0.85, 1.15, 1.15);
      haunch.position.set(side * 0.16, 0.13, -0.02);
      haunch.castShadow = true;
      bodyGrp.add(haunch);

      // Front Leg + Paw
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 12), torsoMat);
      leg.position.set(side * 0.1, 0.14, 0.19);
      leg.rotation.x = 0.12;
      leg.castShadow = true;
      bodyGrp.add(leg);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), bellyMat);
      paw.scale.set(1.0, 0.68, 1.35);
      paw.position.set(side * 0.1, 0.035, 0.23);
      paw.castShadow = true;
      bodyGrp.add(paw);
    });

    target.add(bodyGrp);
    return bodyGrp;
  }

  // Expressive Stylized Cat Head (cheeks, big eyes with pupils & catchlights, cat ears, whiskers)
  function addCatHead(y, scale = 1, target = group, options = {}) {
    const headGrp = new THREE.Group();
    headGrp.position.y = y;
    headGrp.scale.setScalar(scale);

    // Main cranium
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 20), furMat);
    head.scale.set(1.14, 0.92, 1.0);
    head.castShadow = true;
    headGrp.add(head);

    // Calico / Tabby Ear Patch on one side for extra charm
    if (options.patch !== false) {
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), patchMat);
      patch.position.set(0.11, 0.08, 0.09);
      patch.scale.set(0.9, 0.8, 0.7);
      headGrp.add(patch);
    }

    // Fluffy Cheek Tufts & Muzzle Pads
    [-1, 1].forEach((side) => {
      const cheekTuft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 8), furMat);
      cheekTuft.position.set(side * 0.21, -0.04, 0.02);
      cheekTuft.rotation.z = -side * 1.35;
      headGrp.add(cheekTuft);

      const muzzlePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), bellyMat);
      muzzlePad.position.set(side * 0.055, -0.05, 0.175);
      muzzlePad.scale.set(1.05, 0.85, 0.75);
      headGrp.add(muzzlePad);
    });

    // Cute Triangle Nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), earInnerMat);
    nose.scale.set(1.2, 0.8, 0.8);
    nose.position.set(0, -0.015, 0.225);
    headGrp.add(nose);

    // Ears + Inner Pink + Big Expressive Eyes + Pupils + Catchlights
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 14), furMat);
      ear.position.set(side * 0.14, 0.175, 0.01);
      ear.rotation.z = -side * 0.32;
      ear.castShadow = true;
      headGrp.add(ear);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.11, 12), earInnerMat);
      inner.position.set(side * 0.14, 0.165, 0.038);
      inner.rotation.z = -side * 0.32;
      headGrp.add(inner);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), eyeMat);
      eye.scale.set(0.95, 1.15, 0.65);
      eye.position.set(side * 0.09, 0.03, 0.182);
      headGrp.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), pupilMat);
      pupil.scale.set(0.65, 1.1, 0.5);
      pupil.position.set(side * 0.09, 0.03, 0.205);
      headGrp.add(pupil);

      const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), shineMat);
      shine1.position.set(side * 0.09 - 0.014, 0.048, 0.214);
      headGrp.add(shine1);

      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), shineMat);
      shine2.position.set(side * 0.09 + 0.012, 0.015, 0.214);
      headGrp.add(shine2);
    });

    // Forehead Tabby Stripes
    [-0.034, 0, 0.034].forEach((sx, idx) => {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.013, idx === 1 ? 0.062 : 0.045, 0.02),
        patchMat
      );
      stripe.position.set(sx, 0.118, 0.165);
      stripe.rotation.x = -0.35;
      headGrp.add(stripe);
    });

    // Whiskers
    if (options.whiskers !== false) {
      [-1, 1].forEach((side) => {
        [-0.025, -0.055].forEach((wy, idx) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.14, 4), darkMat);
          w.rotation.z = Math.PI / 2 - side * (idx === 0 ? 0.08 : -0.1);
          w.position.set(side * 0.165, wy, 0.165);
          headGrp.add(w);
        });
      });
    }

    target.add(headGrp);
    return headGrp;
  }

  // Fluffy Curved Cat Tail
  function addTail(y = 0.18, scale = 1, mat = furMat, target = group) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, y, -0.18 * scale),
      new THREE.Vector3(0.08 * scale, y + 0.1 * scale, -0.34 * scale),
      new THREE.Vector3(0.04 * scale, y + 0.28 * scale, -0.3 * scale),
      new THREE.Vector3(-0.04 * scale, y + 0.35 * scale, -0.2 * scale)
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.038 * scale, 10, false), mat);
    tail.castShadow = true;
    target.add(tail);
  }

  // Sculpted Dragon Wing (membrane + bone ribs + claw)
  function createDragonWing(side) {
    const wingGrp = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(0.22, 0.34, 0.5, 0.4);
    shape.quadraticCurveTo(0.36, 0.18, 0.44, 0.08);
    shape.quadraticCurveTo(0.28, 0.04, 0.32, -0.1);
    shape.quadraticCurveTo(0.16, -0.02, 0, -0.14);
    shape.closePath();

    const membrane = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2
      }),
      cloakMat
    );
    membrane.castShadow = true;
    wingGrp.add(membrane);

    // Wing bone arm & tip claw
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.56, 8), patchMat);
    arm.position.set(0.24, 0.2, 0.015);
    arm.rotation.z = -0.82;
    wingGrp.add(arm);

    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), goldMat);
    claw.position.set(0.49, 0.41, 0.015);
    claw.rotation.z = -0.6;
    wingGrp.add(claw);

    wingGrp.scale.x = side;
    wingGrp.rotation.y = -side * 0.38;
    return wingGrp;
  }

  function createShieldGeometry() {
    const shape = new THREE.Shape();
    shape.moveTo(-0.2, 0.28);
    shape.lineTo(0.2, 0.28);
    shape.lineTo(0.19, -0.12);
    shape.quadraticCurveTo(0, -0.32, -0.19, -0.12);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 2
    });
  }

  // 1. KING CAT
  if (type === "K") {
    addBase(0.38);
    addCatBody(1.12, 0.09, furMat);

    // Ermine-Trimmed Royal Cape
    const cloak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.35, 0.52, 18, 1, false, Math.PI * 0.58, Math.PI * 0.84),
      cloakMat
    );
    cloak.position.y = 0.36;
    cloak.castShadow = true;
    group.add(cloak);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 10, 20), bellyMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.61;
    group.add(collar);

    addCatHead(0.76, 1.06);
    addTail(0.18, 1.05, patchMat);

    // Jeweled Golden Crown
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.125, 0.1, 16), goldMat);
    crownBase.position.y = 0.98;
    crownBase.castShadow = true;
    group.add(crownBase);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 8), goldMat);
      spike.position.set(Math.cos(a) * 0.118, 1.06, Math.sin(a) * 0.118);
      group.add(spike);
    }

    // Royal Scepter
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.78, 10), goldMat);
    staff.position.set(0.3, 0.48, 0.14);
    staff.castShadow = true;
    group.add(staff);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 14), goldMat);
    orb.position.set(0.3, 0.89, 0.14);
    group.add(orb);
  }

  // 2. DRAGON CAT (QUEEN)
  else if (type === "Q") {
    addBase(0.37);
    addCatBody(1.06, 0.09, furMat);
    addCatHead(0.73, 1.02);

    // Dorsal Dragon Spikes down the spine
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), goldMat);
      sp.position.set(0, 0.56 - i * 0.1, -0.22 - i * 0.02);
      sp.rotation.x = -Math.PI / 2.2;
      group.add(sp);
    }

    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.22, 10), goldMat);
      horn.position.set(side * 0.1, 0.96, -0.03);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.25;
      horn.castShadow = true;
      group.add(horn);

      const wing = createDragonWing(side);
      wing.position.set(side * 0.1, 0.48, -0.14);
      group.add(wing);
    });

    addTail(0.2, 1.15, patchMat);
    const tailSpade = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 6), goldMat);
    tailSpade.position.set(-0.04, 0.58, -0.25);
    tailSpade.rotation.x = 0.5;
    group.add(tailSpade);
  }

  // 3. BULKY SHIELD DEFENDER CAT (ROOK)
  else if (type === "R") {
    addBase(0.38);
    const bodyGroup = new THREE.Group();
    bodyGroup.rotation.y = 0.45;
    group.add(bodyGroup);

    addCatBody(1.12, 0.09, armorMat, bodyGroup);

    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), armorMat);
      pauldron.position.set(side * 0.25, 0.5, 0);
      pauldron.castShadow = true;
      bodyGroup.add(pauldron);
    });

    addCatHead(0.68, 0.98, bodyGroup, { whiskers: false });
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      armorMat
    );
    helm.position.y = 0.7;
    helm.castShadow = true;
    bodyGroup.add(helm);

    // Tall Tower Shield
    const shield = new THREE.Mesh(createShieldGeometry(), armorMat);
    shield.position.set(0, 0.37, 0.28);
    shield.castShadow = true;
    bodyGroup.add(shield);

    const inlay = new THREE.Mesh(createShieldGeometry(), cloakMat);
    inlay.scale.set(0.76, 0.78, 1.15);
    inlay.position.set(0, 0.37, 0.29);
    bodyGroup.add(inlay);

    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.07), goldMat);
    crossV.position.set(0, 0.37, 0.3);
    bodyGroup.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.07), goldMat);
    crossH.position.set(0, 0.42, 0.3);
    bodyGroup.add(crossH);

    // Broadsword tucked behind shoulder
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.02), armorMat);
    blade.position.set(-0.26, 0.62, -0.12);
    blade.rotation.z = 0.35;
    blade.castShadow = true;
    bodyGroup.add(blade);
  }

  // 4. CHARGING LANCER CAT ON HORSE (BISHOP)
  else if (type === "B") {
    addBase(0.38);
    const cavGroup = new THREE.Group();
    cavGroup.rotation.y = -0.48;
    group.add(cavGroup);

    // Sculpted Charging Horse
    const horseBody = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), armorMat);
    horseBody.scale.set(0.82, 0.85, 1.48);
    horseBody.position.set(0, 0.32, 0);
    horseBody.castShadow = true;
    cavGroup.add(horseBody);

    // Dynamic Galloping Legs
    [
      [-0.09, 0.17, -0.45],
      [0.09, 0.17, -0.35],
      [-0.09, -0.16, 0.25],
      [0.09, -0.16, 0.25]
    ].forEach(([lx, lz, rotX]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.026, 0.22, 10), darkMat);
      leg.position.set(lx, 0.19, lz);
      leg.rotation.x = rotX;
      leg.castShadow = true;
      cavGroup.add(leg);
    });

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.115, 0.27, 12), furMat);
    neck.position.set(0, 0.46, 0.21);
    neck.rotation.x = 0.5;
    neck.castShadow = true;
    cavGroup.add(neck);

    const horseHead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), furMat);
    horseHead.scale.set(0.72, 0.8, 1.45);
    horseHead.position.set(0, 0.56, 0.31);
    horseHead.rotation.x = 0.38;
    horseHead.castShadow = true;
    cavGroup.add(horseHead);

    // Cat Knight Rider
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.115, 0.25, 14), cloakMat);
    rider.position.set(0, 0.5, -0.02);
    rider.castShadow = true;
    cavGroup.add(rider);

    const riderHead = addCatHead(0.69, 0.72, cavGroup, { whiskers: false });
    riderHead.position.z = -0.02;

    // Charging Jousting Lance + Pennant
    const lance = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.92, 10), goldMat);
    lance.rotation.x = Math.PI / 2 - 0.16;
    lance.position.set(0.17, 0.5, 0.18);
    lance.castShadow = true;
    cavGroup.add(lance);

    const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 4), cloakMat);
    pennant.rotation.x = -Math.PI / 2;
    pennant.position.set(0.17, 0.54, 0.47);
    cavGroup.add(pennant);
  }

  // 5. WARHORSE (KNIGHT)
  else if (type === "N") {
    addBase(0.36);
    const horseGroup = new THREE.Group();
    horseGroup.rotation.y = 0.52;
    group.add(horseGroup);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), furMat);
    chest.scale.set(0.85, 1.15, 0.98);
    chest.position.set(0, 0.31, -0.02);
    chest.castShadow = true;
    horseGroup.add(chest);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.165, 0.38, 16), furMat);
    neck.position.set(0, 0.54, 0.02);
    neck.rotation.x = 0.34;
    neck.castShadow = true;
    horseGroup.add(neck);

    // Layered Curved Mane
    for (let i = 0; i < 4; i++) {
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), cloakMat);
      tuft.scale.set(0.7, 1.2, 1.2);
      tuft.position.set(0, 0.68 - i * 0.09, -0.07 - i * 0.025);
      tuft.castShadow = true;
      horseGroup.add(tuft);
    }

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), furMat);
    snout.scale.set(0.75, 0.8, 1.5);
    snout.position.set(0, 0.71, 0.16);
    snout.rotation.x = 0.38;
    snout.castShadow = true;
    horseGroup.add(snout);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), furMat);
      ear.position.set(side * 0.06, 0.83, 0.04);
      ear.rotation.z = -side * 0.2;
      horseGroup.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), eyeMat);
      eye.position.set(side * 0.088, 0.74, 0.15);
      horseGroup.add(eye);
    });

    const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.015, 8, 18), goldMat);
    bridle.position.set(0, 0.67, 0.23);
    bridle.rotation.x = 0.38;
    horseGroup.add(bridle);

    // Cute Cat Rider perched on the Warhorse
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.2), cloakMat);
    saddle.position.set(0, 0.44, -0.08);
    horseGroup.add(saddle);

    const riderBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.2, 12), cloakMat);
    riderBody.position.set(0, 0.56, -0.1);
    riderBody.castShadow = true;
    horseGroup.add(riderBody);

    const riderHead = addCatHead(0.74, 0.64, horseGroup, { whiskers: false });
    riderHead.position.z = -0.1;

    // Tiny Scout Feather on Rider
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 6), goldMat);
    feather.position.set(0.05, 0.87, -0.1);
    feather.rotation.z = -0.35;
    horseGroup.add(feather);
  }

  // 6. SMALL SOLDIER CAT (PAWN)
  else {
    addBase(0.3);
    addCatBody(0.78, 0.09, cloakMat);
    addCatHead(0.54, 0.84);
    addTail(0.16, 0.8, furMat);

    // Kettle Steel Helm
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.168, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      armorMat
    );
    helm.position.y = 0.56;
    helm.castShadow = true;
    group.add(helm);

    const helmBrim = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.014, 8, 20), armorMat);
    helmBrim.rotation.x = Math.PI / 2;
    helmBrim.position.y = 0.56;
    group.add(helmBrim);

    // Small Round Buckler Shield
    const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 18), woodMat);
    buckler.rotation.x = Math.PI / 2;
    buckler.position.set(-0.2, 0.3, 0.11);
    buckler.rotation.z = 0.3;
    buckler.castShadow = true;
    group.add(buckler);

    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), armorMat);
    boss.position.set(-0.2, 0.3, 0.135);
    group.add(boss);

    // Upright Spear
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.64, 10), woodMat);
    spear.position.set(0.22, 0.4, 0.06);
    spear.castShadow = true;
    group.add(spear);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 8), armorMat);
    tip.position.set(0.22, 0.77, 0.06);
    group.add(tip);
  }

  return group;
};
