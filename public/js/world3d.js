import * as THREE from 'three';

// AAA Retro-Synthwave 3D Vice City World — Dense Street-Level Storefronts, Traffic Lights, Cafés, Pier & PBR Textures
export const WORLD_W = 800;
export const WORLD_D = 600;
export const BEACH_X = 605;
export const WATER_X = 700;
export const ROAD_W = 30;
export const VERTICAL_ROADS = [70, 235, 400, 560];
export const HORIZONTAL_ROADS = [70, 220, 370, 520];

const BUILDING_PALETTES = [
  { base: 0x22103d, neon: 0xff2a85, hex: '#ff2a85', awning: 0xff2a85 },
  { base: 0x122042, neon: 0x00f0ff, hex: '#00f0ff', awning: 0x00c8e6 },
  { base: 0x32163b, neon: 0xff8a00, hex: '#ff8a00', awning: 0xff7b00 },
  { base: 0x1e1540, neon: 0xb967ff, hex: '#b967ff', awning: 0x9d4edd },
  { base: 0x0f2e3d, neon: 0x05ffa1, hex: '#05ffa1', awning: 0x05c782 }
];

const SHOP_NAMES = [
  'VICE CAFE', '24/7 MART', 'NEON BAR', 'PIZZA 86', 'ARCADE', 'SURF SHOP',
  'CLUB MALIBU', 'GUN & PAWN', 'OCEAN HOTEL', 'SUNSET DINER', 'MIAMI INK', 'VINYL SHOP'
];

// 1. Shader SkyDome hoàng hôn Miami + Mặt trời Outrun có vạch cắt ngang
function createOutrunSkyDome(scene) {
  const skyGeo = new THREE.SphereGeometry(1050, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.95, 0.16, 0.02).normalize() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.2, 1.0);

        vec3 zenith  = vec3(0.035, 0.015, 0.12);
        vec3 midSky  = vec3(0.24, 0.05, 0.34);
        vec3 pinkSky = vec3(0.92, 0.14, 0.48);
        vec3 horizon = vec3(1.0, 0.52, 0.12);

        vec3 col = mix(horizon, pinkSky, smoothstep(0.0, 0.14, h));
        col = mix(col, midSky, smoothstep(0.12, 0.36, h));
        col = mix(col, zenith, smoothstep(0.32, 0.78, h));

        if (h > 0.22) {
          vec2 starUv = floor(dir.xz / (dir.y + 0.15) * 140.0);
          float s = hash(starUv);
          if (s > 0.9965) {
            col += vec3(0.9, 0.95, 1.0) * smoothstep(0.22, 0.55, h);
          }
        }

        float sunCos = dot(dir, uSunDir);
        float sunRadius = 0.992;
        float sunHalo = pow(max(0.0, sunCos), 36.0);
        col += vec3(1.0, 0.38, 0.52) * sunHalo * 0.65;

        if (sunCos > sunRadius) {
          float sunGrad = clamp((dir.y - 0.04) / 0.22, 0.0, 1.0);
          vec3 sunCol = mix(vec3(1.0, 0.16, 0.46), vec3(1.0, 0.92, 0.36), sunGrad);
          float stripeBand = sin(dir.y * 210.0);
          float cutMask = smoothstep(0.16, 0.06, dir.y);
          if (stripeBand < -0.25 && cutMask > 0.15) {
            col = mix(col, sunCol, 0.15);
          } else {
            col = sunCol * 1.45;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(WORLD_W / 2, 0, WORLD_D / 2);
  scene.add(sky);
  return sky;
}

// 2. Procedural PBR Texture cho mặt đường nhựa, vỉa hè lát gạch, nắp cống & bãi biển
function createDetailedGroundTextures() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1536;
  const ctx = c.getContext('2d');
  const sx = c.width / WORLD_W;
  const sz = c.height / WORLD_D;

  // Vỉa hè thành phố lát gạch vuông sáng rõ hơn
  ctx.fillStyle = '#2d2347';
  ctx.fillRect(0, 0, BEACH_X * sx, c.height);

  ctx.strokeStyle = 'rgba(255, 126, 182, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x < BEACH_X * sx; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y < c.height; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(BEACH_X * sx, y);
    ctx.stroke();
  }

  // Đường nhựa
  ctx.fillStyle = '#1b1a28';
  for (const rx of VERTICAL_ROADS) {
    ctx.fillRect((rx - ROAD_W / 2) * sx, 0, ROAD_W * sx, c.height);
  }
  for (const rz of HORIZONTAL_ROADS) {
    ctx.fillRect(0, (rz - ROAD_W / 2) * sz, (BEACH_X - 10) * sx, ROAD_W * sz);
  }

  // Hạt nhám mặt đường nhựa
  for (let i = 0; i < 6500; i++) {
    const gx = Math.random() * BEACH_X * sx;
    const gy = Math.random() * c.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Viền lề đường màu xám sáng nổi bật
  ctx.strokeStyle = '#756699';
  ctx.lineWidth = 5;
  for (const rx of VERTICAL_ROADS) {
    ctx.beginPath();
    ctx.moveTo((rx - ROAD_W / 2) * sx, 0);
    ctx.lineTo((rx - ROAD_W / 2) * sx, c.height);
    ctx.moveTo((rx + ROAD_W / 2) * sx, 0);
    ctx.lineTo((rx + ROAD_W / 2) * sx, c.height);
    ctx.stroke();
  }

  // Vạch kẻ đường vàng đứt khúc
  ctx.save();
  ctx.strokeStyle = '#ffca28';
  ctx.shadowColor = '#ff8a00';
  ctx.shadowBlur = 6;
  ctx.lineWidth = 3.5;
  ctx.setLineDash([28, 22]);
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

  // Ngã tư + Zebra Crossing + Nắp cống
  for (const rx of VERTICAL_ROADS) {
    for (const rz of HORIZONTAL_ROADS) {
      ctx.fillStyle = '#1b1a28';
      ctx.fillRect((rx - ROAD_W / 2 + 1) * sx, (rz - ROAD_W / 2 + 1) * sz, (ROAD_W - 2) * sx, (ROAD_W - 2) * sz);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      for (let off = -11; off <= 11; off += 4.2) {
        ctx.fillRect((rx + off - 0.9) * sx, (rz - ROAD_W / 2 - 3.6) * sz, 1.8 * sx, 3.6 * sz);
        ctx.fillRect((rx + off - 0.9) * sx, (rz + ROAD_W / 2) * sz, 1.8 * sx, 3.6 * sz);
        ctx.fillRect((rx - ROAD_W / 2 - 3.6) * sx, (rz + off - 0.9) * sz, 3.6 * sx, 1.8 * sz);
        ctx.fillRect((rx + ROAD_W / 2) * sx, (rz + off - 0.9) * sz, 3.6 * sx, 1.8 * sz);
      }

      ctx.fillStyle = '#36324a';
      ctx.strokeStyle = '#6c6590';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc((rx + 8) * sx, (rz + 8) * sz, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Đại lộ lát gỗ ven biển (Ocean Promenade Boardwalk)
  ctx.fillStyle = '#472c69';
  ctx.fillRect((BEACH_X - 12) * sx, 0, 13 * sx, c.height);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect((BEACH_X - 12) * sx, 0, 3, c.height);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(BEACH_X * sx, 0, 3, c.height);

  // Bãi cát vàng Vice Beach
  const sandGrad = ctx.createLinearGradient(BEACH_X * sx, 0, WATER_X * sx, 0);
  sandGrad.addColorStop(0, '#f4c97e');
  sandGrad.addColorStop(0.75, '#e8b365');
  sandGrad.addColorStop(1, '#c78f4e');
  ctx.fillStyle = sandGrad;
  ctx.fillRect((BEACH_X + 1) * sx, 0, (WATER_X - BEACH_X + 16) * sx, c.height);

  for (let i = 0; i < 2400; i++) {
    const bx = (BEACH_X + 2 + Math.random() * (WATER_X - BEACH_X)) * sx;
    const by = Math.random() * c.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,210,0.22)' : 'rgba(140,85,30,0.16)';
    ctx.fillRect(bx, by, 2, 2);
  }

  const mapTex = new THREE.CanvasTexture(c);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 8;
  return mapTex;
}

// 3. Procedural Emissive Window Grid + Neon Shopfront Textures
function createBuildingWindowTextures(neonHex) {
  const diff = document.createElement('canvas');
  diff.width = 256;
  diff.height = 512;
  const dCtx = diff.getContext('2d');

  const emis = document.createElement('canvas');
  emis.width = 256;
  emis.height = 512;
  const eCtx = emis.getContext('2d');

  dCtx.fillStyle = '#180d2e';
  dCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  for (let y = 0; y < 512; y += 24) {
    dCtx.fillStyle = '#28174a';
    dCtx.fillRect(0, y, 256, 3);
  }

  for (let y = 10; y < 498; y += 24) {
    for (let x = 12; x < 244; x += 28) {
      const r = Math.random();
      if (r > 0.32) {
        const winCol = r > 0.7 ? neonHex : r > 0.48 ? '#ffe66d' : '#b8faff';
        dCtx.fillStyle = winCol;
        dCtx.fillRect(x, y, 18, 12);
        eCtx.fillStyle = winCol;
        eCtx.fillRect(x, y, 18, 12);
      } else {
        dCtx.fillStyle = '#231642';
        dCtx.fillRect(x, y, 18, 12);
      }
    }
  }

  const map = new THREE.CanvasTexture(diff);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emis);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

// Texture biển hiệu cửa hàng / bảng quảng cáo neon
function createNeonSignTexture(text, neonHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0c051c';
  ctx.fillRect(0, 0, 256, 72);

  ctx.strokeStyle = neonHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 64);

  ctx.font = '900 30px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = neonHex;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 128, 38);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Texture mái hiên sọc kiểu Miami Beach
function createAwningTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 128; x += 16) {
    ctx.fillStyle = (x / 16) % 2 === 0 ? hexColor : '#f8f9ff';
    ctx.fillRect(x, 0, 16, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// Texture cửa kính trưng bày hàng hóa phát sáng ấm áp ở tầng trệt
function createShopWindowTexture(accentHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Nền nội thất cửa hàng sáng ấm
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#ffd166');
  g.addColorStop(0.55, '#ff9f68');
  g.addColorStop(1, '#3b1e54');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  // Kệ hàng / bóng dáng nội thất bên trong
  ctx.fillStyle = 'rgba(25, 10, 45, 0.55)';
  ctx.fillRect(18, 62, 46, 56);
  ctx.fillRect(102, 50, 52, 68);
  ctx.fillRect(190, 66, 48, 52);

  // Cửa ra vào giữa
  ctx.fillStyle = '#180c2e';
  ctx.fillRect(108, 22, 40, 104);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(108, 22, 40, 104);

  // Khung cửa kính trưng bày
  ctx.strokeStyle = '#1d1236';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildViceWorld(scene) {
  scene.fog = new THREE.FogExp2(0x1c0838, 0.0019);

  createOutrunSkyDome(scene);

  const hemiLight = new THREE.HemisphereLight(0xff8ec7, 0x1e3566, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffa463, 1.55);
  sunLight.position.set(WORLD_W + 120, 145, WORLD_D * 0.45);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 650;
  const d = 170;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Mặt đất thành phố & bãi biển
  const groundTex = createDetailedGroundTextures();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.82,
    metalness: 0.12
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_W, WORLD_D), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(WORLD_W / 2, 0, WORLD_D / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  // Mặt biển 3D gợn sóng vertex
  const waterGeo = new THREE.PlaneGeometry(360, WORLD_D + 320, 24, 36);
  const waterBasePos = new Float32Array(waterGeo.attributes.position.array);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x00a8cc,
    emissive: 0x062c4f,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.9
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(WATER_X + 175, 0.25, WORLD_D / 2);
  scene.add(waterMesh);

  let seed = 1986;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Pre-build shared materials cho cửa hàng & đồ vật đường phố (tối ưu 60 FPS)
  const bTexSets = BUILDING_PALETTES.map((p) => createBuildingWindowTextures(p.hex));
  const awningMats = BUILDING_PALETTES.map(
    (p) => new THREE.MeshStandardMaterial({ map: createAwningTexture(p.hex), roughness: 0.7, side: THREE.DoubleSide })
  );
  const shopWinMats = BUILDING_PALETTES.map((p) => {
    const tex = createShopWindowTexture(p.hex);
    return new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.3 });
  });
  const shopSignMats = SHOP_NAMES.map((name, i) => {
    const pal = BUILDING_PALETTES[i % BUILDING_PALETTES.length];
    return new THREE.MeshBasicMaterial({ map: createNeonSignTexture(name, pal.hex) });
  });

  const acMat = new THREE.MeshStandardMaterial({ color: 0x3b3554, roughness: 0.7, metalness: 0.4 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x4b4466, roughness: 0.6, metalness: 0.5 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x38324f, metalness: 0.7, roughness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.85 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f9, roughness: 0.5 });
  const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const greenLeafMat = new THREE.MeshStandardMaterial({ color: 0x06c48c, roughness: 0.7 });

  const buildings = [];
  const props = []; // Đồ vật đường phố có thể tông văng

  // Helper: gắn dãy cửa hàng tầng trệt (cửa kính sáng + mái hiên sọc + biển hiệu neon + bàn ghế cafe) dọc mặt tiền tòa nhà
  let signCounter = 0;
  function attachStorefrontRow(bx, bz, bw, bd, pIdx, side) {
    // side: 'south' (+Z), 'north' (-Z), 'east' (+X), 'west' (-X)
    const isZFace = side === 'south' || side === 'north';
    const faceLen = isZFace ? bw : bd;
    const numShops = Math.max(1, Math.floor(faceLen / 16));
    const slotLen = faceLen / numShops;

    for (let s = 0; s < numShops; s++) {
      const shopW = Math.min(13.5, slotLen - 2.2);
      if (shopW < 6) continue;
      const offset = -faceLen / 2 + slotLen * (s + 0.5);
      const localPalIdx = (pIdx + s) % BUILDING_PALETTES.length;
      const signMat = shopSignMats[signCounter++ % shopSignMats.length];

      const shopGroup = new THREE.Group();
      // Đặt nhóm cửa hàng bám sát mặt tiền tòa nhà
      if (side === 'south') {
        shopGroup.position.set(bx + bw / 2 + offset, 0, bz + bd + 0.18);
        shopGroup.rotation.y = 0;
      } else if (side === 'north') {
        shopGroup.position.set(bx + bw / 2 + offset, 0, bz - 0.18);
        shopGroup.rotation.y = Math.PI;
      } else if (side === 'east') {
        shopGroup.position.set(bx + bw + 0.18, 0, bz + bd / 2 + offset);
        shopGroup.rotation.y = Math.PI / 2;
      } else {
        shopGroup.position.set(bx - 0.18, 0, bz + bd / 2 + offset);
        shopGroup.rotation.y = -Math.PI / 2;
      }

      // 1. Mặt kính trưng bày tầng trệt phát sáng
      const winMesh = new THREE.Mesh(new THREE.PlaneGeometry(shopW, 4.4), shopWinMats[localPalIdx]);
      winMesh.position.set(0, 2.3, 0.05);
      shopGroup.add(winMesh);

      // 2. Mái hiên vải sọc nhô ra vỉa hè (Awning)
      const awning = new THREE.Mesh(new THREE.BoxGeometry(shopW + 0.6, 0.22, 2.5), awningMats[localPalIdx]);
      awning.position.set(0, 4.65, 1.15);
      awning.rotation.x = 0.28;
      awning.castShadow = true;
      shopGroup.add(awning);

      // 3. Biển hiệu đèn Neon phía trên mái hiên
      const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(shopW * 0.82, 8.8), 1.9, 0.35), signMat);
      sign.position.set(0, 6.2, 0.25);
      shopGroup.add(sign);

      // 4. Bàn café nhỏ hoặc chậu cây cảnh trước cửa hàng
      if (rand() > 0.38) {
        const table = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.1, 8), whiteMat);
        table.position.set(-shopW * 0.28, 1.0, 2.3);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 6), metalMat);
        leg.position.set(-shopW * 0.28, 0.5, 2.3);
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, 0.6), awningMats[localPalIdx]);
        chair.position.set(-shopW * 0.28 + 1.0, 0.4, 2.3);
        shopGroup.add(table, leg, chair);
      } else {
        // Chậu cây cọ nhỏ trước cửa
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.9, 7), woodMat);
        pot.position.set(shopW * 0.32, 0.45, 1.3);
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), greenLeafMat);
        bush.position.set(shopW * 0.32, 1.4, 1.3);
        shopGroup.add(pot, bush);
      }

      scene.add(shopGroup);
    }
  }

  // Sinh các khu nhà + Dãy cửa hàng tầng trệt dọc mọi mặt tiền
  const xRanges = [
    [10, VERTICAL_ROADS[0] - ROAD_W / 2 - 7],
    [VERTICAL_ROADS[0] + ROAD_W / 2 + 7, VERTICAL_ROADS[1] - ROAD_W / 2 - 7],
    [VERTICAL_ROADS[1] + ROAD_W / 2 + 7, VERTICAL_ROADS[2] - ROAD_W / 2 - 7],
    [VERTICAL_ROADS[2] + ROAD_W / 2 + 7, VERTICAL_ROADS[3] - ROAD_W / 2 - 7]
  ];
  const zRanges = [
    [10, HORIZONTAL_ROADS[0] - ROAD_W / 2 - 7],
    [HORIZONTAL_ROADS[0] + ROAD_W / 2 + 7, HORIZONTAL_ROADS[1] - ROAD_W / 2 - 7],
    [HORIZONTAL_ROADS[1] + ROAD_W / 2 + 7, HORIZONTAL_ROADS[2] - ROAD_W / 2 - 7],
    [HORIZONTAL_ROADS[2] + ROAD_W / 2 + 7, HORIZONTAL_ROADS[3] - ROAD_W / 2 - 7],
    [HORIZONTAL_ROADS[3] + ROAD_W / 2 + 7, WORLD_D - 10]
  ];

  for (let xi = 0; xi < xRanges.length; xi++) {
    for (let zi = 0; zi < zRanges.length; zi++) {
      const [x0, x1] = xRanges[xi];
      const [z0, z1] = zRanges[zi];
      const bw = x1 - x0;
      const bd = z1 - z0;
      if (bw < 24 || bd < 24) continue;

      const splitX = bw > 84 && rand() > 0.35;
      const subBlocks = splitX
        ? [
            { x: x0 + 3, z: z0 + 3, w: bw * 0.46 - 4, d: bd - 6 },
            { x: x0 + bw * 0.54 + 1, z: z0 + 3, w: bw * 0.46 - 4, d: bd - 6 }
          ]
        : [{ x: x0 + 4, z: z0 + 4, w: bw - 8, d: bd - 8 }];

      for (const sb of subBlocks) {
        const pIdx = Math.floor(rand() * BUILDING_PALETTES.length);
        const pal = BUILDING_PALETTES[pIdx];
        const height = 22 + rand() * 46;
        const cx = sb.x + sb.w / 2;
        const cz = sb.z + sb.d / 2;

        const sideMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: bTexSets[pIdx].map,
          emissive: 0xffffff,
          emissiveMap: bTexSets[pIdx].emissiveMap,
          emissiveIntensity: 1.1,
          roughness: 0.55,
          metalness: 0.25
        });
        const roofMat = new THREE.MeshStandardMaterial({ color: pal.base, roughness: 0.8 });

        const mesh = new THREE.Mesh(new THREE.BoxGeometry(sb.w, height, sb.d), [
          sideMat,
          sideMat,
          roofMat,
          roofMat,
          sideMat,
          sideMat
        ]);
        mesh.position.set(cx, height / 2, cz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        scene.add(mesh);

        // Gờ Art Deco tầng 2 & viền Neon mái
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(sb.w + 1.0, 0.7, sb.d + 1.0), roofMat);
        ledge.position.set(cx, 7.6, cz);
        scene.add(ledge);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(sb.w + 0.7, 0.85, sb.d + 0.7),
          new THREE.MeshBasicMaterial({ color: pal.neon })
        );
        trim.position.set(cx, height + 0.25, cz);
        scene.add(trim);

        // Gắn dãy cửa hàng tầng trệt trên cả 4 mặt giáp phố!
        attachStorefrontRow(sb.x, sb.z, sb.w, sb.d, pIdx, 'south');
        attachStorefrontRow(sb.x, sb.z, sb.w, sb.d, pIdx, 'north');
        attachStorefrontRow(sb.x, sb.z, sb.w, sb.d, pIdx, 'east');
        attachStorefrontRow(sb.x, sb.z, sb.w, sb.d, pIdx, 'west');

        // Chi tiết sân thượng
        const ac = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.4, 4.2), acMat);
        ac.position.set(cx - sb.w * 0.22, height + 1.2, cz - sb.d * 0.2);
        scene.add(ac);

        if (rand() > 0.4) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 4.2, 8), tankMat);
          tank.position.set(cx + sb.w * 0.2, height + 2.1, cz + sb.d * 0.18);
          scene.add(tank);
        }

        if (height > 44) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 11, 6), metalMat);
          ant.position.set(cx, height + 5.5, cz);
          scene.add(ant);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 6), redBeaconMat);
          beacon.position.set(cx, height + 11.2, cz);
          scene.add(beacon);
        }

        buildings.push({ x: sb.x, z: sb.z, w: sb.w, d: sb.d, h: height, neonHex: pal.hex });
      }
    }
  }

  // ==================== ĐÈN GIAO THÔNG 3 MÀU TẠI CÁC NGÃ TƯ ====================
  const trafficRedMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const trafficYellowMat = new THREE.MeshBasicMaterial({ color: 0x332800 });
  const trafficGreenMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x161620, metalness: 0.7 });

  for (const rx of VERTICAL_ROADS) {
    for (const rz of HORIZONTAL_ROADS) {
      const tlGroup = new THREE.Group();
      tlGroup.position.set(rx + ROAD_W / 2 + 1.6, 0, rz + ROAD_W / 2 + 1.6);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 9.5, 6), metalMat);
      pole.position.y = 4.75;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.24, 0.24), metalMat);
      arm.position.set(-4.6, 9.2, 0);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.3, 0.85), housingMat);
      box.position.set(-8.6, 8.6, 0);

      const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), trafficRedMat);
      rBulb.position.set(-8.6, 9.2, 0.42);
      const yBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), trafficYellowMat);
      yBulb.position.set(-8.6, 8.6, 0.42);
      const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), trafficGreenMat);
      gBulb.position.set(-8.6, 8.0, 0.42);

      tlGroup.add(pole, arm, box, rBulb, yBulb, gBulb);
      scene.add(tlGroup);
    }
  }

  // ==================== CỔNG VÒM NEON CHÀO MỪNG TRÊN ĐẠI LỘ CHÍNH ====================
  const archGroup = new THREE.Group();
  archGroup.position.set(235, 0, 295);
  const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 14, 1.4), metalMat);
  pL.position.set(-ROAD_W / 2 - 1.5, 7, 0);
  const pR = pL.clone();
  pR.position.x = ROAD_W / 2 + 1.5;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W + 4.5, 2.4, 1.4), metalMat);
  beam.position.set(0, 13.5, 0);
  const welcomeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 3.6),
    new THREE.MeshBasicMaterial({ map: createNeonSignTexture('WELCOME TO VICE', '#ff2a85'), side: THREE.DoubleSide })
  );
  welcomeSign.position.set(0, 13.5, 0.78);
  const welcomeSignBack = welcomeSign.clone();
  welcomeSignBack.position.z = -0.78;
  archGroup.add(pL, pR, beam, welcomeSign, welcomeSignBack);
  scene.add(archGroup);

  // ==================== ĐỒ VẬT VỈA HÈ (TRẠM XE BUÝT, MÁY BÁN NƯỚC, GHẾ ĐÁ, QUẦY HÀNG VEN BIỂN) ====================
  const vendTex1 = createNeonSignTexture('COLA', '#ff2a55');
  const vendTex2 = createNeonSignTexture('SPRUNK', '#05ffa1');
  const vendMat1 = new THREE.MeshBasicMaterial({ map: vendTex1 });
  const vendMat2 = new THREE.MeshBasicMaterial({ map: vendTex2 });
  const glassShelterMat = new THREE.MeshPhysicalMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.1
  });

  // Trạm xe buýt & Máy bán nước + Ghế công viên dọc các tuyến đường lớn
  for (const rx of VERTICAL_ROADS) {
    for (let z = 140; z < WORLD_D - 80; z += 150) {
      // Trạm xe buýt Neon bên phải đường
      const busX = rx + ROAD_W / 2 + 3.2;
      const shelter = new THREE.Group();
      shelter.position.set(busX, 0, z);
      const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.4, 6.2), glassShelterMat);
      backGlass.position.set(1.2, 1.7, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 6.6), metalMat);
      roof.position.set(0.2, 3.5, 0);
      const neonEdge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 6.6), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
      neonEdge.position.set(-1.1, 3.5, 0);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 4.4), woodMat);
      bench.position.set(0.5, 0.45, 0);
      shelter.add(backGlass, roof, neonEdge, bench);
      scene.add(shelter);

      // Máy bán nước phát sáng bên trái đường
      const vendX = rx - ROAD_W / 2 - 3.2;
      const vend = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.8, 1.3),
        (z / 150) % 2 === 0 ? vendMat1 : vendMat2
      );
      vend.position.set(vendX, 1.4, z + 12);
      vend.castShadow = true;
      scene.add(vend);
    }
  }

  // Dãy quầy hàng ăn uống & bar ven đại lộ bãi biển (Ocean Promenade Kiosks)
  const kioskNames = ['TACO VICE', 'TIKI BAR', 'ICE CREAM', 'SURF RENT', 'MOJITO'];
  for (let i = 0; i < 5; i++) {
    const kz = 90 + i * 105;
    const kx = BEACH_X - 5;
    const pal = BUILDING_PALETTES[i % BUILDING_PALETTES.length];
    const kiosk = new THREE.Group();
    kiosk.position.set(kx, 0, kz);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 7.2), whiteMat);
    counter.position.y = 0.7;
    counter.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 8.2), awningMats[i % awningMats.length]);
    roof.position.y = 3.8;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.5),
      new THREE.MeshBasicMaterial({ map: createNeonSignTexture(kioskNames[i], pal.hex), side: THREE.DoubleSide })
    );
    sign.position.set(2.65, 4.6, 0);
    sign.rotation.y = Math.PI / 2;

    // 4 cột gỗ chống mái
    for (const dx of [-1.9, 1.9]) {
      for (const dz of [-3.3, 3.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.8, 6), woodMat);
        post.position.set(dx, 1.9, dz);
        kiosk.add(post);
      }
    }
    kiosk.add(counter, roof, sign);
    scene.add(kiosk);
  }

  // ==================== CẦU TÀU GỖ VƯƠN RA BIỂN & CHÒI CỨU HỘ MIAMI ====================
  const pierGroup = new THREE.Group();
  pierGroup.position.set(WATER_X + 34, 0, 300);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(76, 0.6, 14), woodMat);
  deck.position.y = 1.6;
  deck.receiveShadow = true;
  pierGroup.add(deck);
  for (let px = -32; px <= 32; px += 10) {
    for (const pz of [-6.2, 6.2]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.5, 6), woodMat);
      piling.position.set(px, 0.4, pz);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 6, 6),
        new THREE.MeshBasicMaterial({ color: px % 20 === 0 ? 0xff2a85 : 0x00f0ff })
      );
      lamp.position.set(px, 3.8, pz);
      const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 5), metalMat);
      lPole.position.set(px, 2.7, pz);
      pierGroup.add(piling, lPole, lamp);
    }
  }
  scene.add(pierGroup);

  // 2 Chòi cứu hộ bãi biển (Lifeguard Towers)
  for (const lz of [165, 445]) {
    const tower = new THREE.Group();
    tower.position.set(BEACH_X + 68, 0, lz);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.0, 3.8), whiteMat);
    cabin.position.y = 4.6;
    cabin.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0xff2a55 }));
    roof.position.y = 6.7;
    roof.rotation.y = Math.PI / 4;
    for (const lx of [-1.5, 1.5]) {
      for (const lzOff of [-1.5, 1.5]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 0.25), woodMat);
        leg.position.set(lx, 1.7, lzOff);
        tower.add(leg);
      }
    }
    tower.add(cabin, roof);
    scene.add(tower);
  }

  // ==================== CÂY DỪA 3D THÂN CONG + ĐÈN ĐƯỜNG + Ô & GHẾ BÃI BIỂN ====================
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x04a777, roughness: 0.65 });
  const leafBrightMat = new THREE.MeshStandardMaterial({ color: 0x06e6a8, roughness: 0.6 });
  const palmGroups = [];

  function addCurvedPalmTree(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const leanDir = rand() * Math.PI * 2;
    const segs = 4;
    const segH = 3.2 + rand() * 0.8;
    let curX = 0;
    let curY = 0;
    let curZ = 0;

    for (let s = 0; s < segs; s++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.48 - s * 0.08, 0.56 - s * 0.08, segH, 7), trunkMat);
      const tilt = 0.09 + s * 0.07;
      seg.position.set(
        curX + Math.cos(leanDir) * Math.sin(tilt) * segH * 0.5,
        curY + Math.cos(tilt) * segH * 0.5,
        curZ + Math.sin(leanDir) * Math.sin(tilt) * segH * 0.5
      );
      seg.rotation.z = -Math.cos(leanDir) * tilt;
      seg.rotation.x = Math.sin(leanDir) * tilt;
      seg.castShadow = true;
      group.add(seg);

      curX += Math.cos(leanDir) * Math.sin(tilt) * segH;
      curY += Math.cos(tilt) * segH;
      curZ += Math.sin(leanDir) * Math.sin(tilt) * segH;
    }

    const crown = new THREE.Group();
    crown.position.set(curX, curY, curZ);
    for (let layer = 0; layer < 2; layer++) {
      const count = layer === 0 ? 7 : 5;
      const len = layer === 0 ? 4.8 : 3.6;
      const droop = layer === 0 ? -0.38 : -0.14;
      for (let f = 0; f < count; f++) {
        const ang = (f * Math.PI * 2) / count + layer * 0.35;
        const frond = new THREE.Mesh(
          new THREE.BoxGeometry(len, 0.16, 1.05),
          layer === 0 ? leafDarkMat : leafBrightMat
        );
        frond.position.set(Math.cos(ang) * len * 0.48, layer * 0.35 - 0.15, Math.sin(ang) * len * 0.48);
        frond.rotation.y = -ang;
        frond.rotation.z = droop;
        crown.add(frond);
      }
    }
    group.add(crown);
    scene.add(group);
    palmGroups.push({ crown, phase: rand() * Math.PI * 2 });
  }

  for (let z = 30; z < WORLD_D - 25; z += 44) {
    addCurvedPalmTree(BEACH_X + 6, z);
    if (rand() > 0.3) addCurvedPalmTree(BEACH_X + 26 + rand() * 20, z + (rand() - 0.5) * 14);
  }

  // Đèn đường Neon
  const bulbPink = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
  const bulbCyan = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  for (const rx of VERTICAL_ROADS) {
    for (let z = 45; z < WORLD_D - 40; z += 72) {
      if (HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_W * 0.9)) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.2, 6), metalMat);
      pole.position.set(rx + ROAD_W / 2 + 2.0, 4.6, z);
      scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), metalMat);
      arm.position.set(rx + ROAD_W / 2 + 1.0, 9.1, z);
      scene.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.55), z % 144 === 0 ? bulbPink : bulbCyan);
      bulb.position.set(rx + ROAD_W / 2 + 0.3, 8.95, z);
      scene.add(bulb);
    }
  }

  // Ô che nắng + Ghế nằm bãi biển
  const umbrellaColors = [0xff2a85, 0x00f0ff, 0xff8a00, 0xffe66d, 0xb967ff];
  for (let z = 48; z < WORLD_D - 45; z += 52) {
    const ux = BEACH_X + 52 + (rand() - 0.5) * 16;
    const uColor = umbrellaColors[Math.floor(rand() * umbrellaColors.length)];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.8, 6), metalMat);
    pole.position.set(ux, 1.9, z);
    const top = new THREE.Mesh(
      new THREE.ConeGeometry(3.3, 1.15, 8),
      new THREE.MeshStandardMaterial({ color: uColor, roughness: 0.55 })
    );
    top.position.set(ux, 3.8, z);
    top.castShadow = true;
    scene.add(pole, top);

    for (const dz of [-1.4, 1.4]) {
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 1.1), whiteMat);
      lounger.position.set(ux + 1.2, 0.32, z + dz);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 1.08), new THREE.MeshStandardMaterial({ color: uColor }));
      back.position.set(ux + 0.1, 0.72, z + dz);
      back.rotation.z = 0.55;
      scene.add(lounger, back);
    }
  }

  // Vật thể vỉa hè có thể tông văng (Trụ cứu hỏa đỏ, Cọc tiêu, Thùng hàng, Thùng rác)
  const coneGeo = new THREE.ConeGeometry(0.65, 1.5, 6);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, emissive: 0x772200 });
  const crateGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x5c3c6b, emissive: 0x330a45 });
  const hydrantGeo = new THREE.CylinderGeometry(0.4, 0.45, 1.3, 8);
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xff1744, emissive: 0x440011, metalness: 0.5 });

  for (const rx of VERTICAL_ROADS) {
    for (let z = 38; z < WORLD_D - 38; z += 44) {
      if (HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_W * 0.85)) continue;
      const pick = rand();
      const mesh = new THREE.Mesh(
        pick < 0.35 ? hydrantGeo : pick < 0.7 ? coneGeo : crateGeo,
        pick < 0.35 ? hydrantMat : pick < 0.7 ? coneMat : crateMat
      );
      const side = rand() > 0.5 ? 1 : -1;
      const px = rx + side * (ROAD_W / 2 + 1.8);
      const baseY = 0.7;
      mesh.position.set(px, baseY, z);
      mesh.castShadow = true;
      scene.add(mesh);
      props.push({ mesh, x: px, z, vx: 0, vz: 0, radius: 0.9, baseY });
    }
  }

  function pointInSolid(x, z, margin = 0) {
    if (x < margin || z < margin || x > WATER_X + 4 - margin || z > WORLD_D - margin) return true;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (x > b.x - margin && x < b.x + b.w + margin && z > b.z - margin && z < b.z + b.d + margin) return true;
    }
    return false;
  }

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

  function updateWorld(dt, timeSec, focusX, focusZ) {
    if (typeof focusX === 'number' && typeof focusZ === 'number') {
      sunLight.position.set(focusX + 140, 125, focusZ - 45);
      sunLight.target.position.set(focusX, 0, focusZ);
    }

    // Chu kỳ đèn giao thông Đỏ -> Xanh -> Vàng
    const cycle = timeSec % 9;
    trafficGreenMat.color.setHex(cycle < 4.5 ? 0x00ff88 : 0x002916);
    trafficYellowMat.color.setHex(cycle >= 4.5 && cycle < 6 ? 0xffe600 : 0x2e2600);
    trafficRedMat.color.setHex(cycle >= 6 ? 0xff1744 : 0x33000a);

    // Sóng biển 3D nhấp nhô theo vertex
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = waterBasePos[i * 3];
      const vy = waterBasePos[i * 3 + 1];
      const wave = Math.sin(vx * 0.08 + timeSec * 2.2) * 0.35 + Math.cos(vy * 0.06 + timeSec * 1.6) * 0.25;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;

    for (let i = 0; i < palmGroups.length; i++) {
      const p = palmGroups[i];
      p.crown.rotation.z = Math.sin(timeSec * 1.6 + p.phase) * 0.08;
    }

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
    sunLight,
    pointInSolid,
    resolveCircleCollision,
    updateWorld
  };
}
