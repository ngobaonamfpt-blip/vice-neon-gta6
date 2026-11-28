import * as THREE from 'three';

// AAA Retro-Synthwave 3D Vice City World (Zero-Asset Procedural PBR & Shaders)
export const WORLD_W = 800;
export const WORLD_D = 600;
export const BEACH_X = 605;
export const WATER_X = 700;
export const ROAD_W = 30;
export const VERTICAL_ROADS = [70, 235, 400, 560];
export const HORIZONTAL_ROADS = [70, 220, 370, 520];

const BUILDING_PALETTES = [
  { base: 0x1d0e36, neon: 0xff2a85, hex: '#ff2a85' },
  { base: 0x101a38, neon: 0x00f0ff, hex: '#00f0ff' },
  { base: 0x2b1234, neon: 0xff8a00, hex: '#ff8a00' },
  { base: 0x191238, neon: 0xb967ff, hex: '#b967ff' },
  { base: 0x0e2836, neon: 0x05ffa1, hex: '#05ffa1' }
];

const BILLBOARD_TEXTS = ['VICE', 'OCEAN', 'CLUB', 'MALIBU', 'SUNSET', 'NEON', 'MIAMI 86', 'PALM'];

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

        // Chuyển sắc hoàng hôn Miami: tím thẫm -> tím neon -> hồng -> cam vàng
        vec3 zenith  = vec3(0.035, 0.015, 0.12);
        vec3 midSky  = vec3(0.24, 0.05, 0.34);
        vec3 pinkSky = vec3(0.92, 0.14, 0.48);
        vec3 horizon = vec3(1.0, 0.52, 0.12);

        vec3 col = mix(horizon, pinkSky, smoothstep(0.0, 0.14, h));
        col = mix(col, midSky, smoothstep(0.12, 0.36, h));
        col = mix(col, zenith, smoothstep(0.32, 0.78, h));

        // Sao lấp lánh trên vùng trời cao
        if (h > 0.22) {
          vec2 starUv = floor(dir.xz / (dir.y + 0.15) * 140.0);
          float s = hash(starUv);
          if (s > 0.9965) {
            col += vec3(0.9, 0.95, 1.0) * smoothstep(0.22, 0.55, h);
          }
        }

        // Đĩa mặt trời Outrun khổng lồ có các vạch cắt ngang ở đường chân trời
        float sunCos = dot(dir, uSunDir);
        float sunRadius = 0.992; // góc ~7.2 độ
        float sunHalo = pow(max(0.0, sunCos), 36.0);
        col += vec3(1.0, 0.38, 0.52) * sunHalo * 0.65;

        if (sunCos > sunRadius) {
          float sunGrad = clamp((dir.y - 0.04) / 0.22, 0.0, 1.0);
          vec3 sunCol = mix(vec3(1.0, 0.16, 0.46), vec3(1.0, 0.92, 0.36), sunGrad);

          // Vạch cắt ngang Outrun ở nửa dưới mặt trời
          float stripeBand = sin(dir.y * 210.0);
          float cutMask = smoothstep(0.16, 0.06, dir.y);
          if (stripeBand < -0.25 && cutMask > 0.15) {
            col = mix(col, sunCol, 0.15);
          } else {
            col = sunCol * 1.45; // đẩy sáng > 1 để Bloom tỏa hào quang!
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

// 2. Procedural PBR Texture cho mặt đường nhựa, vỉa hè, nắp cống & bãi biển
function createDetailedGroundTextures() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1536;
  const ctx = c.getContext('2d');
  const sx = c.width / WORLD_W;
  const sz = c.height / WORLD_D;

  // Vỉa hè thành phố
  ctx.fillStyle = '#1f1636';
  ctx.fillRect(0, 0, BEACH_X * sx, c.height);

  // Hạt nhám nhẹ & gạch vỉa hè
  ctx.strokeStyle = 'rgba(255, 42, 133, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x < BEACH_X * sx; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y < c.height; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(BEACH_X * sx, y);
    ctx.stroke();
  }

  // Đường nhựa nền tối
  ctx.fillStyle = '#1e1d2b';
  for (const rx of VERTICAL_ROADS) {
    ctx.fillRect((rx - ROAD_W / 2) * sx, 0, ROAD_W * sx, c.height);
  }
  for (const rz of HORIZONTAL_ROADS) {
    ctx.fillRect(0, (rz - ROAD_W / 2) * sz, (BEACH_X - 10) * sx, ROAD_W * sz);
  }

  // Hạt nhám mặt đường nhựa (Asphalt grain)
  for (let i = 0; i < 6500; i++) {
    const gx = Math.random() * BEACH_X * sx;
    const gy = Math.random() * c.height;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Viền lề đường & rãnh thoát nước
  ctx.strokeStyle = '#524373';
  ctx.lineWidth = 4;
  for (const rx of VERTICAL_ROADS) {
    ctx.beginPath();
    ctx.moveTo((rx - ROAD_W / 2) * sx, 0);
    ctx.lineTo((rx - ROAD_W / 2) * sx, c.height);
    ctx.moveTo((rx + ROAD_W / 2) * sx, 0);
    ctx.lineTo((rx + ROAD_W / 2) * sx, c.height);
    ctx.stroke();
  }

  // Vạch kẻ đường vàng cam đứt đoạn phát sáng nhẹ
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

  // Ngã tư + Vạch qua đường Zebra Crossing + Nắp cống tròn
  for (const rx of VERTICAL_ROADS) {
    for (const rz of HORIZONTAL_ROADS) {
      ctx.fillStyle = '#1e1d2b';
      ctx.fillRect((rx - ROAD_W / 2 + 1) * sx, (rz - ROAD_W / 2 + 1) * sz, (ROAD_W - 2) * sx, (ROAD_W - 2) * sz);

      // Zebra crossing
      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      for (let off = -11; off <= 11; off += 4.2) {
        ctx.fillRect((rx + off - 0.9) * sx, (rz - ROAD_W / 2 - 3.6) * sz, 1.8 * sx, 3.6 * sz);
        ctx.fillRect((rx + off - 0.9) * sx, (rz + ROAD_W / 2) * sz, 1.8 * sx, 3.6 * sz);
        ctx.fillRect((rx - ROAD_W / 2 - 3.6) * sx, (rz + off - 0.9) * sz, 3.6 * sx, 1.8 * sz);
        ctx.fillRect((rx + ROAD_W / 2) * sx, (rz + off - 0.9) * sz, 3.6 * sx, 1.8 * sz);
      }

      // Nắp cống kim loại ở góc ngã tư
      ctx.fillStyle = '#333045';
      ctx.strokeStyle = '#605a80';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc((rx + 8) * sx, (rz + 8) * sz, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Đại lộ ven biển (Ocean Promenade) có dải đèn neon hồng & cyan
  ctx.fillStyle = '#342052';
  ctx.fillRect((BEACH_X - 10) * sx, 0, 11 * sx, c.height);
  ctx.fillStyle = '#ff2a85';
  ctx.fillRect((BEACH_X - 10) * sx, 0, 3, c.height);
  ctx.fillStyle = '#00f0ff';
  ctx.fillRect(BEACH_X * sx, 0, 3, c.height);

  // Bãi cát vàng Vice Beach có hạt cát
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

// 3. Procedural Emissive Window Grid + Neon Billboard Texture
function createBuildingWindowTextures(neonHex) {
  const diff = document.createElement('canvas');
  diff.width = 256;
  diff.height = 512;
  const dCtx = diff.getContext('2d');

  const emis = document.createElement('canvas');
  emis.width = 256;
  emis.height = 512;
  const eCtx = emis.getContext('2d');

  dCtx.fillStyle = '#150b29';
  dCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  // Các đường gờ kiến trúc tầng
  for (let y = 0; y < 512; y += 24) {
    dCtx.fillStyle = '#241442';
    dCtx.fillRect(0, y, 256, 3);
  }

  for (let y = 10; y < 498; y += 24) {
    for (let x = 12; x < 244; x += 28) {
      const r = Math.random();
      if (r > 0.34) {
        const winCol = r > 0.72 ? neonHex : r > 0.5 ? '#ffe66d' : '#b8faff';
        dCtx.fillStyle = winCol;
        dCtx.fillRect(x, y, 18, 12);
        eCtx.fillStyle = winCol;
        eCtx.fillRect(x, y, 18, 12);
      } else {
        dCtx.fillStyle = '#20133b';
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

function createBillboardTexture(text, neonHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0d051c';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = neonHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);

  ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = neonHex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 128, 50);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildViceWorld(scene) {
  scene.fog = new THREE.FogExp2(0x1c0838, 0.0021);

  createOutrunSkyDome(scene);

  // Ánh sáng hoàng hôn điện ảnh (bóng dài & ánh sáng môi trường hồng-xanh)
  const hemiLight = new THREE.HemisphereLight(0xff7eb6, 0x162a52, 0.9);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xff9e5e, 1.55);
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

  // Mặt đất thành phố & bãi biển PBR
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

  // Mặt nước biển 3D có lưới đỉnh (Vertex Wave Animation) + phản chiếu ánh đèn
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

  // Sinh các tòa nhà cao tầng Vice City chi tiết
  let seed = 1986;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const bTexSets = BUILDING_PALETTES.map((p) => createBuildingWindowTextures(p.hex));
  const buildings = [];

  const acMat = new THREE.MeshStandardMaterial({ color: 0x3b3554, roughness: 0.7, metalness: 0.4 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x4b4466, roughness: 0.6, metalness: 0.5 });
  const antennaMat = new THREE.MeshStandardMaterial({ color: 0x8e88ab, metalness: 0.8 });
  const redBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });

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

  let billboardIdx = 0;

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
        const height = 22 + rand() * 48;
        const cx = sb.x + sb.w / 2;
        const cz = sb.z + sb.d / 2;

        const sideMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: bTexSets[pIdx].map,
          emissive: 0xffffff,
          emissiveMap: bTexSets[pIdx].emissiveMap,
          emissiveIntensity: 1.15, // Kích hoạt Bloom nhẹ trên cửa sổ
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

        // Viền đèn Neon sáng rực trên mái (Bloom target)
        const trimMat = new THREE.MeshBasicMaterial({ color: pal.neon });
        const trim = new THREE.Mesh(new THREE.BoxGeometry(sb.w + 0.7, 0.85, sb.d + 0.7), trimMat);
        trim.position.set(cx, height + 0.25, cz);
        scene.add(trim);

        // Chi tiết sân thượng: cục nóng điều hòa, bồn nước & ăng-ten có đèn đỏ
        const ac = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.4, 4.2), acMat);
        ac.position.set(cx - sb.w * 0.22, height + 1.2, cz - sb.d * 0.2);
        scene.add(ac);

        if (rand() > 0.4) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 4.2, 8), tankMat);
          tank.position.set(cx + sb.w * 0.2, height + 2.1, cz + sb.d * 0.18);
          scene.add(tank);
        }

        if (height > 44) {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 11, 6), antennaMat);
          ant.position.set(cx, height + 5.5, cz);
          scene.add(ant);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 6), redBeaconMat);
          beacon.position.set(cx, height + 11.2, cz);
          scene.add(beacon);
        }

        // Bảng quảng cáo Neon gắn tường (VICE, OCEAN, CLUB...)
        if (rand() > 0.45) {
          const label = BILLBOARD_TEXTS[billboardIdx++ % BILLBOARD_TEXTS.length];
          const bbTex = createBillboardTexture(label, pal.hex);
          const bbMat = new THREE.MeshBasicMaterial({ map: bbTex });
          const bbW = Math.min(sb.w * 0.72, 20);
          const bbH = bbW * 0.36;
          const bb = new THREE.Mesh(new THREE.PlaneGeometry(bbW, bbH), bbMat);
          bb.position.set(cx, height * 0.72, sb.z + sb.d + 0.25);
          scene.add(bb);

          const bbBack = bb.clone();
          bbBack.position.set(cx, height * 0.72, sb.z - 0.25);
          bbBack.rotation.y = Math.PI;
          scene.add(bbBack);
        }

        buildings.push({ x: sb.x, z: sb.z, w: sb.w, d: sb.d, h: height, neonHex: pal.hex });
      }
    }
  }

  // Cây dừa 3D thân cong nhiều đốt & tán lá nhiều lớp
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
      const rBot = 0.56 - s * 0.08;
      const rTop = 0.48 - s * 0.08;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 7), trunkMat);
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
    // 2 lớp tán lá dừa (lớp dưới rủ rộng + lớp trên vươn cao)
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
    addCurvedPalmTree(BEACH_X - 6, z);
    if (rand() > 0.3) addCurvedPalmTree(BEACH_X + 20 + rand() * 24, z + (rand() - 0.5) * 14);
  }

  // Đèn đường Neon phát sáng dọc đường
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c2440, metalness: 0.7, roughness: 0.3 });
  const bulbPink = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
  const bulbCyan = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  for (const rx of VERTICAL_ROADS) {
    for (let z = 45; z < WORLD_D - 40; z += 72) {
      if (HORIZONTAL_ROADS.some((rz) => Math.abs(z - rz) < ROAD_W * 0.9)) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.2, 6), poleMat);
      pole.position.set(rx + ROAD_W / 2 + 2.0, 4.6, z);
      scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), poleMat);
      arm.position.set(rx + ROAD_W / 2 + 1.0, 9.1, z);
      scene.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.55), z % 144 === 0 ? bulbPink : bulbCyan);
      bulb.position.set(rx + ROAD_W / 2 + 0.3, 8.95, z);
      scene.add(bulb);
    }
  }

  // Ô che nắng + Ghế nằm bãi biển (Beach Loungers)
  const umbrellaColors = [0xff2a85, 0x00f0ff, 0xff8a00, 0xffe66d, 0xb967ff];
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.6 });
  for (let z = 48; z < WORLD_D - 45; z += 54) {
    const ux = BEACH_X + 54 + (rand() - 0.5) * 18;
    const uColor = umbrellaColors[Math.floor(rand() * umbrellaColors.length)];

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.8, 6), poleMat);
    pole.position.set(ux, 1.9, z);
    scene.add(pole);

    const top = new THREE.Mesh(
      new THREE.ConeGeometry(3.3, 1.15, 8),
      new THREE.MeshStandardMaterial({ color: uColor, roughness: 0.55 })
    );
    top.position.set(ux, 3.8, z);
    top.castShadow = true;
    scene.add(top);

    // 2 ghế nằm bãi biển dưới ô
    for (const dz of [-1.4, 1.4]) {
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 1.1), chairMat);
      lounger.position.set(ux + 1.2, 0.32, z + dz);
      scene.add(lounger);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 1.08), new THREE.MeshStandardMaterial({ color: uColor }));
      back.position.set(ux + 0.1, 0.72, z + dz);
      back.rotation.z = 0.55;
      scene.add(back);
    }
  }

  // Vật thể đường phố 3D có thể tông văng
  const props = [];
  const coneGeo = new THREE.ConeGeometry(0.65, 1.5, 6);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, emissive: 0x772200 });
  const crateGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x5c3c6b, emissive: 0x330a45 });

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
      props.push({ mesh, x: px, z, vx: 0, vz: 0, radius: 0.9, baseY: isCone ? 0.75 : 0.7 });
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
    // Đẩy shadow camera theo vị trí người chơi để bóng đổ dài luôn sắc nét quanh nhân vật
    if (typeof focusX === 'number' && typeof focusZ === 'number') {
      sunLight.position.set(focusX + 140, 125, focusZ - 45);
      sunLight.target.position.set(focusX, 0, focusZ);
    }

    // Sóng biển 3D nhấp nhô theo vertex
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = waterBasePos[i * 3];
      const vy = waterBasePos[i * 3 + 1];
      const wave = Math.sin(vx * 0.08 + timeSec * 2.2) * 0.35 + Math.cos(vy * 0.06 + timeSec * 1.6) * 0.25;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;

    // Tán dừa đung đưa
    for (let i = 0; i < palmGroups.length; i++) {
      const p = palmGroups[i];
      p.crown.rotation.z = Math.sin(timeSec * 1.6 + p.phase) * 0.08;
    }

    // Vật thể đường phố bị tông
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
