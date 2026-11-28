import * as THREE from 'three';

// Dựng mô hình 3D Zero-Asset: Nhân vật (Lucia/Jason), Siêu xe 3D, Xe Cảnh sát Vice PD, NPC & Vòng Nhiệm vụ

export const WEAPONS = [
  { id: 1, name: '9mm Vice Pistol', fireRate: 0.24, speed: 125, damage: 28, spread: 0.04, pellets: 1, color: 0xffe66d, shake: 0.25 },
  { id: 2, name: 'Neon Micro-SMG', fireRate: 0.095, speed: 138, damage: 15, spread: 0.1, pellets: 1, color: 0x00f0ff, shake: 0.18 },
  { id: 3, name: 'Miami Shotgun', fireRate: 0.65, speed: 112, damage: 18, spread: 0.22, pellets: 6, color: 0xff2a85, shake: 0.55 }
];

export const CAR_PRESETS = [
  { name: 'Cheetah Neon', color: 0xff2a85, accent: 0xff9be0, hex: '#ff2a85', accel: 58, maxSpeed: 64, turnSpeed: 2.8, driftGrip: 2.1 },
  { name: 'Infernus Cyan', color: 0x00e5ff, accent: 0xb8faff, hex: '#00e5ff', accel: 64, maxSpeed: 70, turnSpeed: 2.9, driftGrip: 1.9 },
  { name: 'Sunset Cruiser', color: 0xff8a00, accent: 0xffe66d, hex: '#ff8a00', accel: 50, maxSpeed: 56, turnSpeed: 2.5, driftGrip: 2.4 },
  { name: 'Midnight Muscle', color: 0x9d4edd, accent: 0x05ffa1, hex: '#9d4edd', accel: 56, maxSpeed: 62, turnSpeed: 2.7, driftGrip: 1.8 }
];

// Nhân vật 3D Lucia / Jason (hướng mặt về +Z trong hệ tọa độ cục bộ)
export function createCharacterMesh(character = 'Lucia') {
  const isJason = character === 'Jason';
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0be96, roughness: 0.6 });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: isJason ? 0x00b4d8 : 0xff2a85,
    emissive: isJason ? 0x00344d : 0x4d0626,
    roughness: 0.45
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1b1430, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: isJason ? 0x7a4924 : 0x261038, roughness: 0.7 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x222533, metalness: 0.7, roughness: 0.3 });

  // Chân trái & phải (pivot ở hông)
  const legGeo = new THREE.BoxGeometry(0.28, 0.78, 0.28);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.2, 0.39, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.2, 0.39, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Thân áo khoác Vice City
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.42), jacketMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  group.add(torso);

  // Dải viền neon sau lưng
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.14, 0.45),
    new THREE.MeshBasicMaterial({ color: isJason ? 0xff8a00 : 0x00f0ff })
  );
  stripe.position.y = 1.25;
  group.add(stripe);

  // Đầu & tóc
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skinMat);
  head.position.y = 1.8;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.5, isJason ? 0.2 : 0.36, 0.5), hairMat);
  hair.position.set(0, isJason ? 2.0 : 1.92, isJason ? -0.02 : -0.07);
  group.add(hair);

  // Tay cầm súng + Súng 3D
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.65), skinMat);
  arm.position.set(0.42, 1.22, 0.35);
  group.add(arm);

  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.65), gunMat);
  gun.position.set(0.42, 1.24, 0.78);
  group.add(gun);

  // Tia lửa đầu nòng súng
  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe66d })
  );
  muzzleFlash.position.set(0.42, 1.24, 1.22);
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

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), pantsMat);
  leftLeg.position.set(-0.16, 0.36, 0);
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), pantsMat);
  rightLeg.position.set(0.16, 0.36, 0);
  group.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.72, 0.38), bodyMat);
  torso.position.y = 1.08;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 1.68;
  group.add(head);

  return { group, leftLeg, rightLeg };
}

// Siêu xe 3D (hướng mũi xe về +Z)
export function createCarMesh(preset) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: preset.color,
    emissive: preset.color,
    emissiveIntensity: 0.16,
    metalness: 0.55,
    roughness: 0.28
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: preset.accent });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x100822, metalness: 0.85, roughness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x14141c, roughness: 0.9 });
  const rimMat = new THREE.MeshBasicMaterial({ color: preset.accent });

  // Thân dưới
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.75, 4.9), bodyMat);
  chassis.position.y = 0.72;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Sọc thể thao
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 4.7), accentMat);
  stripe.position.set(0, 1.11, 0);
  group.add(stripe);

  // Khoang cabin + kính
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.62, 2.3), glassMat);
  cabin.position.set(0, 1.38, -0.2);
  cabin.castShadow = true;
  group.add(cabin);

  // Cánh gió sau
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.12, 0.42), bodyMat);
  spoiler.position.set(0, 1.36, -2.25);
  group.add(spoiler);

  // Đèn gầm Neon Underglow
  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 4.6),
    new THREE.MeshBasicMaterial({ color: preset.color, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
  );
  underglow.rotation.x = -Math.PI / 2;
  underglow.position.y = 0.08;
  group.add(underglow);

  // 4 bánh xe quay được
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelCoords = [
    [-1.22, 0.42, 1.45],
    [1.22, 0.42, 1.45],
    [-1.22, 0.42, -1.45],
    [1.22, 0.42, -1.45]
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(wheelGeo, wheelMat);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.25), rimMat);
    wGroup.add(tire, rim);
    group.add(wGroup);
    wheels.push(wGroup);
  }

  // Đèn pha trước + chùm sáng
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff9c4 });
  const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.1), headMat);
  hl1.position.set(-0.78, 0.78, 2.46);
  const hl2 = hl1.clone();
  hl2.position.x = 0.78;
  group.add(hl1, hl2);

  const beamGeo = new THREE.ConeGeometry(2.6, 12, 10, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff5c0,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const headlightBeam = new THREE.Mesh(beamGeo, beamMat);
  headlightBeam.position.set(0, 0.55, 8.4);
  headlightBeam.visible = false;
  group.add(headlightBeam);

  // Đèn hậu (sáng rực khi phanh/drift)
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x880e4f });
  const tl1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 0.1), tailMat);
  tl1.position.set(-0.75, 0.8, -2.46);
  const tl2 = tl1.clone();
  tl2.position.x = 0.75;
  group.add(tl1, tl2);

  return { group, wheels, headlightBeam, tailMat };
}

// Xe Cảnh sát 3D Vice PD với thanh đèn xanh/đỏ
export function createPoliceCarMesh() {
  const group = new THREE.Group();

  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111524, metalness: 0.4, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, metalness: 0.2, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b1224, metalness: 0.8, roughness: 0.2 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x121218, roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.8, 5.0), blackMat);
  chassis.position.y = 0.74;
  chassis.castShadow = true;
  group.add(chassis);

  const doors = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.76, 2.2), whiteMat);
  doors.position.y = 0.74;
  group.add(doors);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.66, 2.3), glassMat);
  cabin.position.set(0, 1.44, -0.1);
  group.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.1, 1.9), whiteMat);
  roof.position.set(0, 1.78, -0.1);
  group.add(roof);

  // Thanh đèn còi xanh/đỏ trên nóc
  const redLightMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const blueLightMat = new THREE.MeshBasicMaterial({ color: 0x00b0ff });

  const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.42), redLightMat);
  redBar.position.set(-0.45, 1.94, 0.05);
  const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.42), blueLightMat);
  blueBar.position.set(0.45, 1.94, 0.05);
  group.add(redBar, blueBar);

  // Quầng sáng xanh/đỏ hắt xuống mặt đường
  const sirenGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff1744,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const sirenGlow = new THREE.Mesh(new THREE.CircleGeometry(4.6, 16), sirenGlowMat);
  sirenGlow.rotation.x = -Math.PI / 2;
  sirenGlow.position.y = 0.12;
  group.add(sirenGlow);

  // 4 bánh xe
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 8);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [wx, wy, wz] of [
    [-1.24, 0.42, 1.5],
    [1.24, 0.42, 1.5],
    [-1.24, 0.42, -1.5],
    [1.24, 0.42, -1.5]
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  }

  return { group, wheels, redLightMat, blueLightMat, sirenGlowMat };
}

// Cột sáng 3D cho vòng Nhiệm vụ / Checkpoint
export function createBeaconMesh(colorHex) {
  const group = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 3.8, 12, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  ring.position.y = 6;
  group.add(ring);

  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.4, 0),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  diamond.position.y = 5.5;
  group.add(diamond);

  return { group, ring, diamond };
}
