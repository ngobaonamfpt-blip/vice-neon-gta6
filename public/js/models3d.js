import * as THREE from 'three';

// AAA High-Detail Procedural 3D Models: Countach/Testarossa Supercars, Vice PD with PointLight, Articulated Lucia & Jason

export const WEAPONS = [
  { id: 1, name: '9mm Vice Pistol', fireRate: 0.24, speed: 128, damage: 28, spread: 0.04, pellets: 1, color: 0xffe66d, shake: 0.25 },
  { id: 2, name: 'Neon Micro-SMG', fireRate: 0.095, speed: 140, damage: 15, spread: 0.1, pellets: 1, color: 0x00f0ff, shake: 0.18 },
  { id: 3, name: 'Miami Shotgun', fireRate: 0.65, speed: 115, damage: 18, spread: 0.22, pellets: 6, color: 0xff2a85, shake: 0.58 }
];

export const CAR_PRESETS = [
  { name: 'Cheetah Countach', color: 0xff2a85, accent: 0xff9be0, hex: '#ff2a85', accel: 60, maxSpeed: 66, turnSpeed: 2.85, driftGrip: 2.1 },
  { name: 'Infernus Testarossa', color: 0x00e5ff, accent: 0xb8faff, hex: '#00e5ff', accel: 66, maxSpeed: 72, turnSpeed: 2.95, driftGrip: 1.9 },
  { name: 'Sunset Diablo', color: 0xff8a00, accent: 0xffe66d, hex: '#ff8a00', accel: 52, maxSpeed: 58, turnSpeed: 2.55, driftGrip: 2.4 },
  { name: 'Midnight Outrun', color: 0x9d4edd, accent: 0x05ffa1, hex: '#9d4edd', accel: 58, maxSpeed: 64, turnSpeed: 2.75, driftGrip: 1.8 }
];

// Nhân vật 3D Lucia / Jason chi tiết (khớp gối chân, áo khoác chi tiết, cầm súng 2 tay)
export function createCharacterMesh(character = 'Lucia') {
  const isJason = character === 'Jason';
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0be96, roughness: 0.55 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: isJason ? 0x00b4d8 : 0xff2a85,
    emissive: isJason ? 0x002d42 : 0x450522,
    roughness: 0.42
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f8, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: isJason ? 0x26324d : 0x1a1230, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: isJason ? 0x7a4924 : 0x220d33, roughness: 0.7 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x0a0614 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x262a38, metalness: 0.8, roughness: 0.25 });

  // Chân có khớp hông + khớp gối (Thigh + Shin)
  function buildLeg(xOffset) {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.86, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.44, 0.28), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.25), pantsMat);
    shin.position.y = -0.21;
    shin.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.36), shoeMat);
    shoe.position.set(0, -0.39, 0.06);
    knee.add(shin, shoe);
    hip.add(knee);

    group.add(hip);
    return { hip, knee };
  }

  const leftLeg = buildLeg(-0.19);
  const rightLeg = buildLeg(0.19);

  // Thân áo khoác mở tà + áo thun bên trong + cổ áo
  const innerTorso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.38), shirtMat);
  innerTorso.position.y = 1.24;
  group.add(innerTorso);

  const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.24), jacketMat);
  jacketBack.position.set(0, 1.24, -0.1);
  jacketBack.castShadow = true;
  group.add(jacketBack);

  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.76, 0.24), jacketMat);
  lapelL.position.set(-0.27, 1.24, 0.12);
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.27;
  group.add(lapelL, lapelR);

  // Dải neon phát sáng sau lưng áo
  const neonTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.12, 0.06),
    new THREE.MeshBasicMaterial({ color: isJason ? 0xff8a00 : 0x00f0ff })
  );
  neonTrim.position.set(0, 1.38, -0.24);
  group.add(neonTrim);

  // Đầu, Kính râm Vice City & Tóc / Mũ lưỡi trai
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.44), skinMat);
  head.position.y = 1.88;
  head.castShadow = true;
  group.add(head);

  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.1), glassMat);
  shades.position.set(0, 1.92, 0.21);
  group.add(shades);

  if (isJason) {
    // Mũ lưỡi trai ngược cực chất cho Jason
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.48), new THREE.MeshStandardMaterial({ color: 0x162038 }));
    cap.position.set(0, 2.12, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.24), new THREE.MeshBasicMaterial({ color: 0xff8a00 }));
    brim.position.set(0, 2.06, -0.32);
    group.add(cap, brim);
  } else {
    // Tóc dài buộc đuôi ngựa cho Lucia
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.48), hairMat);
    hairTop.position.set(0, 2.09, -0.02);
    const ponytail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.22), hairMat);
    ponytail.position.set(0, 1.85, -0.28);
    ponytail.rotation.x = 0.25;
    group.add(hairTop, ponytail);
  }

  // Hai tay cầm súng chuẩn chiến đấu (Two-handed stance)
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.62), jacketMat);
  rightArm.position.set(0.36, 1.36, 0.34);
  rightArm.rotation.y = -0.18;
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.66), jacketMat);
  leftArm.position.set(-0.22, 1.33, 0.38);
  leftArm.rotation.y = 0.42;
  group.add(rightArm, leftArm);

  // Khẩu súng 3D chi tiết + Chớp lửa đầu nòng
  const gunGroup = new THREE.Group();
  gunGroup.position.set(0.2, 1.36, 0.72);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.62), gunMat);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.14), gunMat);
  grip.position.set(0, -0.14, -0.18);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.12), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  sight.position.set(0, 0.1, 0.16);
  gunGroup.add(barrel, grip, sight);
  group.add(gunGroup);

  const muzzleFlash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe66d })
  );
  muzzleFlash.position.set(0.2, 1.36, 1.16);
  muzzleFlash.visible = false;
  group.add(muzzleFlash);

  return { group, leftLeg, rightLeg, muzzleFlash };
}

// NPC 3D đi bộ
export function createNpcMesh(colorHex) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x221b38, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeeb992, roughness: 0.65 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.24), pantsMat);
  leftLeg.position.set(-0.16, 0.38, 0);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.24), pantsMat);
  rightLeg.position.set(0.16, 0.38, 0);
  group.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.74, 0.38), bodyMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 1.72;
  group.add(head);

  return { group, leftLeg, rightLeg };
}

// Siêu xe 3D Chi tiết (Cảm hứng Lamborghini Countach / Ferrari Testarossa + Clearcoat bóng loáng)
export function createCarMesh(preset) {
  const group = new THREE.Group();

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: preset.color,
    emissive: preset.color,
    emissiveIntensity: 0.14,
    metalness: 0.45,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x151320, metalness: 0.6, roughness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b061a,
    metalness: 0.9,
    roughness: 0.08,
    clearcoat: 1.0
  });
  const neonAccentMat = new THREE.MeshBasicMaterial({ color: preset.accent });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x121218, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe6e6fa, metalness: 0.9, roughness: 0.15 });

  // Khung gầm thấp & rộng
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.56, 5.1), paintMat);
  lowerBody.position.set(0, 0.58, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  group.add(lowerBody);

  // Mũi xe vát khí động học (Countach Wedge Nose)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.28, 1.85), paintMat);
  hood.position.set(0, 0.88, 1.5);
  hood.rotation.x = 0.16;
  hood.castShadow = true;
  group.add(hood);

  // Khe hút gió bên hông kiểu Ferrari Testarossa
  const sideVentL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 1.65), darkTrimMat);
  sideVentL.position.set(-1.26, 0.66, -0.35);
  const sideVentR = sideVentL.clone();
  sideVentR.position.x = 1.26;
  group.add(sideVentL, sideVentR);

  // Khoang cabin kính vát bóng loáng
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.54, 1.15), glassMat);
  windshield.position.set(0, 1.18, 0.48);
  windshield.rotation.x = -0.45;
  group.add(windshield);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.48, 1.45), paintMat);
  roof.position.set(0, 1.24, -0.38);
  roof.castShadow = true;
  group.add(roof);

  // Nắp động cơ sau có khe tản nhiệt (Louvers)
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 1.35), darkTrimMat);
  rearDeck.position.set(0, 1.02, -1.55);
  rearDeck.rotation.x = -0.14;
  group.add(rearDeck);

  // Cánh gió sau (Countach Wing Spoiler) + 2 trụ đỡ
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.1, 0.52), paintMat);
  wing.position.set(0, 1.56, -2.28);
  wing.castShadow = true;
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.32), darkTrimMat);
  strutL.position.set(-0.92, 1.28, -2.22);
  const strutR = strutL.clone();
  strutR.position.x = 0.92;
  group.add(wing, strutL, strutR);

  // Dải Neon Underglow phát sáng mạnh dưới gầm (kích hoạt Bloom)
  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.75, 4.9),
    new THREE.MeshBasicMaterial({ color: preset.color, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.08;
  group.add(underglow);

  // 4 Bánh xe chi tiết với mâm la-zăng (5 chấu chữ thập xoay tít khi chạy)
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.38, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const wheelCoords = [
    [-1.28, 0.45, 1.55],
    [1.28, 0.45, 1.55],
    [-1.28, 0.45, -1.52],
    [1.28, 0.45, -1.52]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(tireGeo, wheelMat);
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.58, 0.11), rimMat);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.11, 0.58), rimMat);
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.18, 0.18), neonAccentMat);
    wGroup.add(tire, spoke1, spoke2, hub);
    group.add(wGroup);
    wheels.push(wGroup);
  }

  // Đèn pha sáng rực + Chùm sáng hình nón chiếu xuống đường
  const headMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.12), headMat);
  hl1.position.set(-0.82, 0.72, 2.55);
  const hl2 = hl1.clone();
  hl2.position.x = 0.82;
  group.add(hl1, hl2);

  const beamGeo = new THREE.ConeGeometry(3.2, 15, 12, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff4c2,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const headlightBeam = new THREE.Mesh(beamGeo, beamMat);
  headlightBeam.position.set(0, 0.55, 9.8);
  headlightBeam.visible = false;
  group.add(headlightBeam);

  // Dải đèn hậu Cyber-Synthwave (đỏ rực khi phanh/drift)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x990f45 });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.1), tailMat);
  tailBar.position.set(0, 0.78, -2.56);
  group.add(tailBar);

  // Ống xả đôi mạ chrome
  const exhGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.3, 8);
  exhGeo.rotateX(Math.PI / 2);
  const ex1 = new THREE.Mesh(exhGeo, rimMat);
  ex1.position.set(-0.62, 0.4, -2.58);
  const ex2 = ex1.clone();
  ex2.position.x = 0.62;
  group.add(ex1, ex2);

  return { group, wheels, headlightBeam, tailMat };
}

// Xe Cảnh sát 3D Vice PD có thanh đèn còi + PointLight thực chiếu lên tòa nhà xung quanh
export function createPoliceCarMesh() {
  const group = new THREE.Group();

  const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x101424, metalness: 0.5, roughness: 0.25, clearcoat: 0.8 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f7ff, metalness: 0.2, roughness: 0.3, clearcoat: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1224, metalness: 0.85, roughness: 0.12 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x121218, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e8, metalness: 0.8, roughness: 0.2 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.78, 5.15), blackMat);
  chassis.position.y = 0.74;
  chassis.castShadow = true;
  group.add(chassis);

  const doors = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.74, 2.25), whiteMat);
  doors.position.y = 0.74;
  group.add(doors);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.68, 2.35), glassMat);
  cabin.position.set(0, 1.44, -0.1);
  group.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 1.92), whiteMat);
  roof.position.set(0, 1.8, -0.1);
  group.add(roof);

  // Cản trước thép chống va chạm (Bullbar)
  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.28), rimMat);
  bullbar.position.set(0, 0.68, 2.65);
  group.add(bullbar);

  // Thanh đèn còi xanh/đỏ phát sáng + PointLight thực hắt lên tòa nhà xung quanh!
  const redLightMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const blueLightMat = new THREE.MeshBasicMaterial({ color: 0x00b0ff });

  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.26, 0.44), redLightMat);
  redBar.position.set(-0.48, 1.98, 0.05);
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.26, 0.44), blueLightMat);
  blueBar.position.set(0.48, 1.98, 0.05);
  group.add(redBar, blueBar);

  const sirenPointLight = new THREE.PointLight(0xff1744, 0, 32, 1.6);
  sirenPointLight.position.set(0, 2.8, 0);
  group.add(sirenPointLight);

  const sirenGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff1744,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const sirenGlow = new THREE.Mesh(new THREE.CircleGeometry(5.0, 16), sirenGlowMat);
  sirenGlow.rotation.x = -Math.PI / 2;
  sirenGlow.position.y = 0.12;
  group.add(sirenGlow);

  // 4 bánh xe xoay
  const wheelGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.35, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [wx, wy, wz] of [
    [-1.26, 0.43, 1.55],
    [1.26, 0.43, 1.55],
    [-1.26, 0.43, -1.55],
    [1.26, 0.43, -1.55]
  ]) {
    const w = new THREE.Group();
    w.position.set(wx, wy, wz);
    w.add(new THREE.Mesh(wheelGeo, wheelMat), new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.35, 0.12), rimMat));
    group.add(w);
    wheels.push(w);
  }

  return { group, wheels, redLightMat, blueLightMat, sirenGlowMat, sirenPointLight };
}

// Cột sáng 3D phát hào quang cho vòng Nhiệm vụ / Checkpoint
export function createBeaconMesh(colorHex) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(4.0, 4.0, 14, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  ring.position.y = 7;
  group.add(ring);

  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.5, 0),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  diamond.position.y = 6;
  group.add(diamond);

  return { group, ring, diamond };
}
