import * as THREE from 'three';

// Thế giới mở 3D Vice City Neon (Zero-Asset Procedural Three.js)
// Hệ tọa độ 3D: X (Đông-Tây: 0..800), Z (Bắc-Nam: 0..600), Y (Độ cao)
export const WORLD_W = 800;
export const WORLD_D = 600;
export const BEACH_X = 605;
export const WATER_X = 700;
export const ROAD_W = 30;
export const VERTICAL_ROADS = [70, 235, 400, 560];
export const HORIZONTAL_ROADS = [70, 220, 370, 520];

const BUILDING_PALETTES = [
  { base: 0x20103a, neon: 0xff2a85, hex: '#ff2a85' },
  { base: 0x121d3d, neon: 0x00f0ff, hex: '#00f0ff' },
  { base: 0x2d1438, neon: 0xff8a00, hex: '#ff8a00' },
  { base: 0x1b143b, neon: 0xb967ff, hex: '#b967ff' },
  { base: 0x102b3a, neon: 0x05ffa1, hex: '#05ffa1' }
];

// Tạo texture cửa sổ tòa nhà phát sáng bằng Canvas (Zero-Asset)
function createWindowTexture(neonHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#120924';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 10; y < 246; y += 18) {
    for (let x = 8; x < 120; x += 20) {
      const lit = Math.random() > 0.35;
      if (lit) {
        ctx.fillStyle = Math.random() > 0.25 ? neonHex : '#ffe66d';
        ctx.fillRect(x, y, 12, 9);
      } else {
        ctx.fillStyle = '#1d1236';
        ctx.fillRect(x, y, 12, 9);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Tạo texture mặt đất thành phố + đường nhựa + bãi biển + vạch kẻ đường
function createGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 1600;
  c.height = 1200;
  const ctx = c.getContext('2d');
  const sx = c.width / WORLD_W;
  const sz = c.height / WORLD_D;

  // Vỉa hè thành phố
  ctx.fillStyle = '#1f1636';
  ctx.fillRect(0, 0, BEACH_X * sx, c.height);

  // Lưới gạch vỉa hè
  ctx.strokeStyle = 'rgba(255, 42, 133, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < BEACH_X * sx; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y < c.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(BEACH_X * sx, y);
    ctx.stroke();
  }

  // Đường nhựa
  ctx.fillStyle = '#252333';
  for (const rx of VERTICAL_ROADS) {
    ctx.fillRect((rx - ROAD_W / 2) * sx, 0, ROAD_W * sx, c.height);
  }
  for (const rz of HORIZONTAL_ROADS) {
    ctx.fillRect(0, (rz - ROAD_W / 2) * sz, (BEACH_X - 10) * sx, ROAD_W * sz);
  }

  // Vạch kẻ đường vàng đứt khúc
  ctx.save();
  ctx.strokeStyle = '#ffbe0b';
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 18]);
  for (const rx of VERTICAL_ROADS) {
    ctx.beginPath();
    ctx.moveTo(rx * sx, 0);
    ctx.lineTo(rx * sx, c.height);
    ctx.stroke();
  }
  for (const rz of HORIZONTAL_ROADS) {
    ctx.beginPath();
    ctx.moveTo(0, rz * sz);
    ctx.lineTo((BEACH_X - 10) * sx, rz * sz);
    ctx.stroke();
  }
  ctx.restore();

  // Ngã tư + vạch qua đường
  for (const rx of VERTICAL_ROADS) {
    for (const rz of HORIZONTAL_ROADS) {
      ctx.fillStyle = '#252333';
      ctx.fillRect((rx - ROAD_W / 2 + 1) * sx, (rz - ROAD_W / 2 + 1) * sz, (ROAD_W - 2) * sx, (ROAD_W - 2) * sz);

      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let off = -10; off <= 10; off += 4) {
        ctx.fillRect((rx + off - 0.8) * sx, (rz - ROAD_W / 2 - 3) * sz, 1.6 * sx, 3 * sz);
        ctx.fillRect((rx + off - 0.8) * sx, (rz + ROAD_W / 2) * sz, 1.6 * sx, 3 * sz);
        ctx.fillRect((rx - ROAD_W / 2 - 3) * sx, (rz + off - 0.8) * sz, 3 * sx, 1.6 * sz);
        ctx.fillRect((rx + ROAD_W / 2) * sx, (rz + off - 0.8) * sz, 3 * sx, 1.6 * sz);
      }
    }
  }

  // Đại lộ ven biển (Ocean Promenade)
  ctx.fillStyle = '#362154';
  ctx.fillRect((BEACH_X - 10) * sx, 0, 11 * sx, c.height);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect((BEACH_X - 10) * sx, 0, 2, c.height);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(BEACH_X * sx, 0, 2, c.height);

  // Bãi cát vàng Vice Beach
  const sandGrad = ctx.createLinearGradient(BEACH_X * sx, 0, WATER_X * sx, 0);
  sandGrad.addColorStop(0, '#f4c97e');
  sandGrad.addColorStop(0.8, '#e6b163');
  sandGrad.addColorStop(1, '#c48d4b');
  ctx.fillStyle = sandGrad;
  ctx.fillRect((BEACH_X + 1) * sx, 0, (WATER_X - BEACH_X + 15) * sx, c.height);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Tạo vòm trời hoàng hôn Retro Synthwave
function createSkyDome(scene) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#09031a');
  grad.addColorStop(0.35, '#1e093d');
  grad.addColorStop(0.55, '#6a125c');
  grad.addColorStop(0.72, '#ff2a85');
  grad.addColorStop(0.85, '#ff8a00');
  grad.addColorStop(1, '#220b38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Các ngôi sao nhỏ trên đỉnh trời
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 210, 1.5, 1.5);
  }

  const skyTex = new THREE.CanvasTexture(c);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyGeo = new THREE.SphereGeometry(950, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(WORLD_W / 2, 0, WORLD_D / 2);
  scene.add(sky);

  // Mặt trời hoàng hôn Synthwave khổng lồ phía chân trời biển Đông
  const sunGeo = new THREE.CircleGeometry(78, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xff6b6b, fog: false });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(WORLD_W + 260, 115, WORLD_D / 2);
  sun.rotation.y = -Math.PI / 2;
  scene.add(sun);
}

export function buildViceWorld(scene) {
  // Sương mù tím neon Synthwave
  scene.fog = new THREE.FogExp2(0x1b0836, 0.0024);

  createSkyDome(scene);

  // Hệ thống ánh sáng tối ưu 60 FPS
  const hemiLight = new THREE.HemisphereLight(0xff7eb6, 0x16254a, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffb56b, 1.35);
  sunLight.position.set(WORLD_W + 140, 190, WORLD_D * 0.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 50;
  sunLight.shadow.camera.far = 900;
  const d = 320;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  scene.add(sunLight);

  // Mặt đất thành phố & bãi biển
  const groundTex = createGroundTexture();
  const groundGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_D);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.85,
    metalness: 0.08
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(WORLD_W / 2, 0, WORLD_D / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  // Mặt nước biển 3D phản chiếu lấp lánh
  const waterGeo = new THREE.PlaneGeometry(340, WORLD_D + 300, 16, 24);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x00b4d8,
    emissive: 0x003459,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.72,
    transparent: true,
    opacity: 0.88
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(WATER_X + 165, 0.15, WORLD_D / 2);
  scene.add(waterMesh);

  // Sinh tòa nhà 3D cố định theo seed
  let seed = 1986;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const windowTextures = BUILDING_PALETTES.map((p) => createWindowTexture(p.hex));
  const buildings = [];

  const xRanges = [
    [10, VERTICAL_ROADS[0] - ROAD_W / 2 - 6],
    [VERTICAL_ROADS[0] + ROAD_W / 2 + 6, VERTICAL_ROADS[1] - ROAD_W / 2 - 6],
    [VERTICAL_ROADS[1] + ROAD_W / 2 + 6, VERTICAL_ROADS[2] - ROAD_W / 2 - 6],
    [VERTICAL_ROADS[2] + ROAD_W / 2 + 6, VERTICAL_ROADS[3] - ROAD_W / 2 - 6]
  ];
  const zRanges = [
    [10, HORIZONTAL_ROADS[0] - ROAD_W / 2 - 6],
    [HORIZONTAL_ROADS[0] + ROAD_W / 2 + 6, HORIZONTAL_ROADS[1] - ROAD_W / 2 - 6],
    [HORIZONTAL_ROADS[1] + ROAD_W / 2 + 6, HORIZONTAL_ROADS[2] - ROAD_W / 2 - 6],
    [HORIZONTAL_ROADS[2] + ROAD_W / 2 + 6, HORIZONTAL_ROADS[3] - ROAD_W / 2 - 6],
    [HORIZONTAL_ROADS[3] + ROAD_W / 2 + 6, WORLD_D - 10]
  ];

  for (let xi = 0; xi < xRanges.length; xi++) {
    for (let zi = 0; zi < zRanges.length; zi++) {
      const [x0, x1] = xRanges[xi];
      const [z0, z1] = zRanges[zi];
      const bw = x1 - x0;
      const bd = z1 - z0;
      if (bw < 24 || bd < 24) continue;

      const splitX = bw > 88 && rand() > 0.35;
      const subBlocks = splitX
        ? [
            { x: x0 + 3, z: z0 + 3, w: bw * 0.46 - 4, d: bd - 6 },
            { x: x0 + bw * 0.54 + 1, z: z0 + 3, w: bw * 0.46 - 4, d: bd - 6 }
          ]
        : [{ x: x0 + 4, z: z0 + 4, w: bw - 8, d: bd - 8 }];

      for (const sb of subBlocks) {
        const pIdx = Math.floor(rand() * BUILDING_PALETTES.length);
        const pal = BUILDING_PALETTES[pIdx];
        const height = 18 + rand() * 44;

        const sideMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: windowTextures[pIdx],
          emissive: pal.neon,
          emissiveMap: windowTextures[pIdx],
          emissiveIntensity: 0.65,
          roughness: 0.6
        });
        const roofMat = new THREE.MeshStandardMaterial({
          color: pal.base,
          roughness: 0.75
        });

        const mesh = new THREE.Mesh(new THREE.BoxGeometry(sb.w, height, sb.d), [
          sideMat,
          sideMat,
          roofMat,
          roofMat,
          sideMat,
          sideMat
        ]);
        mesh.position.set(sb.x + sb.w / 2, height / 2, sb.z + sb.d / 2);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        // Viền đèn Neon phát sáng trên đỉnh mái
        const trimMat = new THREE.MeshBasicMaterial({ color: pal.neon });
        const trimGeo = new THREE.BoxGeometry(sb.w + 0.6, 0.7, sb.d + 0.6);
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.set(sb.x + sb.w / 2, height + 0.2, sb.z + sb.d / 2);
        scene.add(trim);

        buildings.push({
          x: sb.x,
          z: sb.z,
          w: sb.w,
          d: sb.d,
          h: height,
          neonHex: pal.hex
        });
      }
    }
  }

  // Cây dừa 3D ven biển & đại lộ
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x06d6a0, roughness: 0.7 });
  const palmGroups = [];

  function addPalmTree(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const h = 11 + rand() * 5;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, h, 6), trunkMat);
    trunk.position.y = h / 2;
    trunk.rotation.z = (rand() - 0.5) * 0.14;
    trunk.castShadow = true;
    group.add(trunk);

    const crown = new THREE.Group();
    crown.position.set(Math.sin(-trunk.rotation.z) * h * 0.5, h, 0);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.1), leafMat);
      const ang = (f * Math.PI * 2) / 6;
      frond.position.set(Math.cos(ang) * 2.1, -0.25, Math.sin(ang) * 2.1);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.32;
      crown.add(frond);
    }
    group.add(crown);
    scene.add(group);
    palmGroups.push({ crown, phase: rand() * Math.PI * 2 });
  }

  for (let z = 30; z < WORLD_D - 25; z += 44) {
    addPalmTree(BEACH_X - 6, z);
    if (rand() > 0.3) addPalmTree(BEACH_X + 20 + rand() * 25, z + (rand() - 0.5) * 14);
  }

  // Đèn đường Neon dọc đại lộ
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2440, metalness: 0.6 });
  const bulbPink = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
  const bulbCyan = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  for (const rx of VERTICAL_ROADS) {
    for (let z = 45; z < WORLD_D - 40; z += 75) {
      if (HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_W * 0.9)) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 8.5, 6), poleMat);
      pole.position.set(rx + ROAD_W / 2 + 1.8, 4.25, z);
      scene.add(pole);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.5), z % 150 === 0 ? bulbPink : bulbCyan);
      bulb.position.set(rx + ROAD_W / 2 + 1.0, 8.4, z);
      scene.add(bulb);
    }
  }

  // Dù che nắng 3D trên bãi biển
  const umbrellaColors = [0xff2a85, 0x00f0ff, 0xff8a00, 0xffe66d, 0xb967ff];
  for (let z = 50; z < WORLD_D - 45; z += 56) {
    const ux = BEACH_X + 52 + (rand() - 0.5) * 20;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 6), poleMat);
    pole.position.set(ux, 1.8, z);
    scene.add(pole);

    const top = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 1.1, 7),
      new THREE.MeshStandardMaterial({ color: umbrellaColors[Math.floor(rand() * umbrellaColors.length)], roughness: 0.6 })
    );
    top.position.set(ux, 3.6, z);
    scene.add(top);
  }

  // Vật thể đường phố 3D có thể tông văng (cọc tiêu & thùng neon)
  const props = [];
  const coneGeo = new THREE.ConeGeometry(0.65, 1.5, 6);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, emissive: 0x551800 });
  const crateGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x5c3c6b, emissive: 0x260933 });

  for (const rx of VERTICAL_ROADS) {
    for (let z = 45; z < WORLD_D - 45; z += 78) {
      if (HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_W * 0.9)) continue;
      const isCone = rand() > 0.45;
      const mesh = new THREE.Mesh(isCone ? coneGeo : crateGeo, isCone ? coneMat : crateMat);
      const side = rand() > 0.5 ? 1 : -1;
      const px = rx + side * (ROAD_W / 2 + 2.5);
      mesh.position.set(px, isCone ? 0.75 : 0.7, z);
      mesh.castShadow = true;
      scene.add(mesh);
      props.push({
        mesh,
        x: px,
        z,
        vx: 0,
        vz: 0,
        radius: 0.9,
        baseY: isCone ? 0.75 : 0.7
      });
    }
  }

  // Kiểm tra điểm có nằm trong tòa nhà hoặc biển sâu không
  function pointInSolid(x, z, margin = 0) {
    if (x < margin || z < margin || x > WATER_X + 4 - margin || z > WORLD_D - margin) {
      return true;
    }
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (x > b.x - margin && x < b.x + b.w + margin && z > b.z - margin && z < b.z + b.d + margin) {
        return true;
      }
    }
    return false;
  }

  // Va chạm hình tròn <-> AABB tòa nhà & biên bản đồ
  function resolveCircleCollision(entity, radius, bounce = 0) {
    let collided = false;
    const maxX = WATER_X + 4 - radius;

    if (entity.x < radius) {
      entity.x = radius;
      if (entity.vx) entity.vx *= -bounce;
      collided = true;
    } else if (entity.x > maxX) {
      entity.x = maxX;
      if (entity.vx) entity.vx *= -bounce;
      collided = true;
    }
    if (entity.z < radius) {
      entity.z = radius;
      if (entity.vz) entity.vz *= -bounce;
      collided = true;
    } else if (entity.z > WORLD_D - radius) {
      entity.z = WORLD_D - radius;
      if (entity.vz) entity.vz *= -bounce;
      collided = true;
    }

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const cx = Math.max(b.x, Math.min(entity.x, b.x + b.w));
      const cz = Math.max(b.z, Math.min(entity.z, b.z + b.d));
      const dx = entity.x - cx;
      const dz = entity.z - cz;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        collided = true;
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        const nx = dx / dist;
        const nz = dz / dist;
        entity.x += nx * overlap;
        entity.z += nz * overlap;

        if (bounce > 0 && typeof entity.vx === 'number' && typeof entity.vz === 'number') {
          const dot = entity.vx * nx + entity.vz * nz;
          if (dot < 0) {
            entity.vx -= (1 + bounce) * dot * nx;
            entity.vz -= (1 + bounce) * dot * nz;
          }
        }
      }
    }
    return collided;
  }

  function updateWorld(dt, timeSec) {
    // Sóng biển nhấp nhô nhẹ
    waterMesh.position.y = 0.14 + Math.sin(timeSec * 1.8) * 0.09;

    // Tán dừa đung đưa theo gió biển
    for (let i = 0; i < palmGroups.length; i++) {
      const p = palmGroups[i];
      p.crown.rotation.z = Math.sin(timeSec * 1.6 + p.phase) * 0.07;
    }

    // Vật thể bị tông văng
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (Math.abs(p.vx) > 0.2 || Math.abs(p.vz) > 0.2) {
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        const drag = Math.pow(0.06, dt);
        p.vx *= drag;
        p.vz *= drag;
        resolveCircleCollision(p, p.radius, 0.4);
        p.mesh.position.set(p.x, p.baseY, p.z);
        p.mesh.rotation.y += dt * 7;
      }
    }
  }

  return {
    WORLD_W,
    WORLD_D,
    BEACH_X,
    WATER_X,
    ROAD_W,
    VERTICAL_ROADS,
    HORIZONTAL_ROADS,
    buildings,
    props,
    pointInSolid,
    resolveCircleCollision,
    updateWorld
  };
}
