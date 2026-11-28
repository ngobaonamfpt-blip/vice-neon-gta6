import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { buildViceWorld } from './world3d.js';
import {
  WEAPONS,
  CAR_PRESETS,
  createCharacterMesh,
  createNpcMesh,
  createCarMesh,
  createPoliceCarMesh,
  createBeaconMesh
} from './models3d.js';

const Audio = window.ViceAudio;

// ==================== THREE.JS RENDERER & POST-PROCESSING (BLOOM) ====================
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 1600);

const world = buildViceWorld(scene);

// EffectComposer + UnrealBloomPass tạo hào quang Neon điện ảnh
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.58, // strength
  0.55, // radius
  0.72  // threshold
);
composer.addPass(bloomPass);

// Tùy chọn chất lượng đồ họa: 'high' (Bloom + Bóng đổ) | 'medium' (60 FPS máy yếu)
let graphicsQuality = localStorage.getItem('viceNeonQuality') === 'medium' ? 'medium' : 'high';

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// ==================== UI & HUD DOM ====================
const startScreen = document.getElementById('start-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const gameHud = document.getElementById('game-hud');

const nameInput = document.getElementById('player-name-input');
const charButtons = Array.from(document.querySelectorAll('.char-card'));
const startBtn = document.getElementById('btn-start-game');
const refreshLbBtn = document.getElementById('btn-refresh-lb');
const startLbEl = document.getElementById('start-leaderboard');

const wastedRankMsg = document.getElementById('wasted-rank-msg');
const statCashEl = document.getElementById('stat-cash');
const statCopsEl = document.getElementById('stat-cops');
const statMissionsEl = document.getElementById('stat-missions');
const gameoverLbEl = document.getElementById('gameover-leaderboard');
const playAgainBtn = document.getElementById('btn-play-again');
const backMenuBtn = document.getElementById('btn-back-menu');

const hudPlayerLabel = document.getElementById('hud-player-label');
const hpFill = document.getElementById('hp-fill');
const armorFill = document.getElementById('armor-fill');
const cashEl = document.getElementById('hud-cash');
const weaponEl = document.getElementById('hud-weapon');
const promptEl = document.getElementById('action-prompt');
const speedEl = document.getElementById('hud-speed');
const wantedBar = document.getElementById('wanted-bar');
const wantedStars = Array.from(wantedBar.querySelectorAll('.star'));
const missionBannerEl = document.getElementById('mission-banner');
const toastEl = document.getElementById('toast-banner');
const soundBtn = document.getElementById('sound-toggle');
const qualityBtn = document.getElementById('quality-toggle');

const minimapCanvas = document.getElementById('minimapCanvas');
const mmCtx = minimapCanvas.getContext('2d');

function applyGraphicsQuality() {
  const isHigh = graphicsQuality === 'high';
  renderer.setPixelRatio(isHigh ? Math.min(window.devicePixelRatio || 1, 2) : 1);
  renderer.shadowMap.enabled = isHigh;
  world.sunLight.castShadow = isHigh;
  qualityBtn.textContent = isHigh ? '✨ Cao' : '⚡ TB';
  qualityBtn.classList.toggle('medium', !isHigh);
  localStorage.setItem('viceNeonQuality', graphicsQuality);
}

applyGraphicsQuality();

qualityBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  graphicsQuality = graphicsQuality === 'high' ? 'medium' : 'high';
  applyGraphicsQuality();
  showToast(
    graphicsQuality === 'high' ? '✨ Đồ họa: CAO (Bloom + Đổ bóng)' : '⚡ Đồ họa: TRUNG BÌNH (Tối ưu 60 FPS)',
    '#00f0ff',
    2.2
  );
});

// ==================== LEADERBOARD (API + 1.5s LOCALSTORAGE FALLBACK) ====================
const LOCAL_LB_KEY = 'viceNeonLeaderboardV2';
const DEFAULT_LOCAL_LB = [
  { name: 'Vice_King', character: 'Jason', cash: 25000, copsBusted: 24, missionsDone: 9 },
  { name: 'Lucia_Vibes', character: 'Lucia', cash: 18500, copsBusted: 18, missionsDone: 7 },
  { name: 'Jason_Duval', character: 'Jason', cash: 14200, copsBusted: 15, missionsDone: 6 },
  { name: 'Tommy_V', character: 'Jason', cash: 9800, copsBusted: 11, missionsDone: 4 },
  { name: 'Neon_Drifter', character: 'Lucia', cash: 5000, copsBusted: 6, missionsDone: 2 }
];

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fetchWithTimeout(url, options = {}, timeoutMs = 1500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function getLocalLeaderboard() {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_LB_KEY));
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {}
  const seeded = DEFAULT_LOCAL_LB.map((i) => ({ ...i }));
  try {
    localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(seeded));
  } catch {}
  return seeded;
}

function saveLocalScore(entry) {
  const list = getLocalLeaderboard();
  list.push(entry);
  list.sort((a, b) => b.cash - a.cash || b.copsBusted - a.copsBusted);
  const top10 = list.slice(0, 10);
  try {
    localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(top10));
  } catch {}
  const rank = top10.indexOf(entry) + 1;
  return { leaderboard: top10, rank: rank > 0 ? rank : null };
}

function renderLeaderboard(containerEl, list) {
  if (!list || list.length === 0) {
    containerEl.innerHTML = '<div class="lb-empty">Chưa có dữ liệu bảng xếp hạng.</div>';
    return;
  }
  containerEl.innerHTML = list
    .map(
      (item, idx) => `
      <div class="lb-row ${idx === 0 ? 'top1' : ''}">
        <span class="lb-rank">#${idx + 1}</span>
        <span class="lb-name">${escapeHtml(item.name)}</span>
        <span class="lb-char">${escapeHtml(item.character || 'Lucia')} • 🚓${item.copsBusted || 0}</span>
        <span class="lb-cash">$${Number(item.cash || 0).toLocaleString()}</span>
      </div>`
    )
    .join('');
}

async function fetchLeaderboard(targetEl = startLbEl) {
  try {
    const res = await fetchWithTimeout('/api/leaderboard', {}, 1500);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data.leaderboard)) throw new Error('Invalid');
    renderLeaderboard(targetEl, data.leaderboard);
  } catch {
    renderLeaderboard(targetEl, getLocalLeaderboard());
  }
}

async function submitScore() {
  const payload = {
    name: playerName || 'Vice Runner',
    character: selectedCharacter,
    cash: player.cash,
    copsBusted: player.copsBusted,
    missionsDone: player.missionsDone
  };
  try {
    const res = await fetchWithTimeout(
      '/api/leaderboard',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      },
      1500
    );
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data.leaderboard)) throw new Error('Invalid');
    renderLeaderboard(gameoverLbEl, data.leaderboard);
    renderLeaderboard(startLbEl, data.leaderboard);
    wastedRankMsg.textContent = data.rank
      ? `🏆 Thành tích của ${payload.name} đã lên hạng #${data.rank} Vice City!`
      : 'Đã lưu thành tích! Kiếm thêm tiền để lọt vào Top 10!';
  } catch {
    const localRes = saveLocalScore(payload);
    renderLeaderboard(gameoverLbEl, localRes.leaderboard);
    renderLeaderboard(startLbEl, localRes.leaderboard);
    wastedRankMsg.textContent = localRes.rank
      ? `🏆 Thành tích của ${payload.name} đã lên hạng #${localRes.rank} Vice City!`
      : 'Đã lưu thành tích! Kiếm thêm tiền để lọt vào Top 10!';
  }
}

// ==================== GAME STATE ====================
let gameState = 'menu';
let selectedCharacter = 'Lucia';
let playerName = localStorage.getItem('viceNeonPlayerName') || '';
if (playerName) nameInput.value = playerName;

let player = null;
const cars = [];
const npcs = [];
const policeCars = [];
const bullets = [];
const enemyBullets = [];
const particles = [];
const fireballs = [];
const pickups = [];

const wanted = { heat: 0, stars: 0, cooldown: 0, spawnTimer: 0 };
const toast = { text: '', color: '#05ffa1', timer: 0 };

const missionDefs = [
  { id: 'race', name: 'NEON STREET RACE', reward: 1500, x: 235, z: 370, color: 0x00f0ff, hex: '#00f0ff' },
  { id: 'delivery', name: 'HOTWIRE DELIVERY', reward: 1200, x: 400, z: 70, color: 0xff8a00, hex: '#ff8a00' },
  { id: 'survival', name: 'VICE PD SURVIVAL', reward: 2500, x: 560, z: 370, color: 0xff2a85, hex: '#ff2a85' }
];
const missionBeacons = missionDefs.map((m) => {
  const b = createBeaconMesh(m.color);
  b.group.position.set(m.x, 0, m.z);
  scene.add(b.group);
  return { ...m, meshObj: b };
});

let activeMission = null;
let activeTargetBeacon = null;

// Shared Geometries cho FX 60 FPS
const particleGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
const shellGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.24, 6);
const bulletGeo = new THREE.BoxGeometry(0.18, 0.18, 1.8);
const fireballGeo = new THREE.SphereGeometry(1.2, 12, 10);
const pickupGeo = new THREE.BoxGeometry(0.95, 0.55, 0.45);
const pickupMat = new THREE.MeshBasicMaterial({ color: 0x05ffa1 });

let camYaw = 0;
let camShake = 0;
const camPos = new THREE.Vector3(235, 22, 220);
const camLook = new THREE.Vector3(235, 2, 220);

function addShake(amount) {
  camShake = Math.min(1.6, camShake + amount);
}

function showToast(text, color = '#05ffa1', duration = 3.2) {
  toast.text = text;
  toast.color = color;
  toast.timer = duration;
}

function addWantedHeat(amount) {
  wanted.heat = Math.min(100, wanted.heat + amount);
  wanted.cooldown = 16;
  updateStars();
}

function setWantedStars(stars) {
  const th = [0, 12, 30, 52, 74, 92];
  wanted.heat = Math.max(wanted.heat, th[Math.min(5, stars)]);
  wanted.cooldown = 18;
  updateStars();
}

function updateStars() {
  const h = wanted.heat;
  if (h >= 90) wanted.stars = 5;
  else if (h >= 70) wanted.stars = 4;
  else if (h >= 48) wanted.stars = 3;
  else if (h >= 25) wanted.stars = 2;
  else if (h >= 8) wanted.stars = 1;
  else wanted.stars = 0;
}

function spawnParticles3D(x, y, z, count, colorHex, speedMin, speedMax, life = 0.45, scale = 1, gravity = 18) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale * (0.6 + Math.random() * 0.8));
    scene.add(mesh);
    const a = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    particles.push({
      mesh,
      vx: Math.cos(a) * spd,
      vy: gravity < 0 ? 3 + Math.random() * 5 : 2 + Math.random() * 7,
      vz: Math.sin(a) * spd,
      gravity,
      spin: (Math.random() - 0.5) * 10,
      life: life * (0.7 + Math.random() * 0.5),
      maxLife: life
    });
  }
}

// Vỏ đạn đồng văng ra khi bắn
function spawnShellCasing(x, y, z, yaw) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(shellGeo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  const rightX = -Math.cos(yaw);
  const rightZ = Math.sin(yaw);
  particles.push({
    mesh,
    vx: rightX * (4 + Math.random() * 3) + (Math.random() - 0.5),
    vy: 3.5 + Math.random() * 2,
    vz: rightZ * (4 + Math.random() * 3) + (Math.random() - 0.5),
    gravity: 22,
    spin: 16,
    life: 0.65,
    maxLife: 0.65
  });
}

// Vụ nổ xe cực đại: Quả cầu lửa phình to + Khói đen bốc lên + Tia lửa + Rung camera
function spawnVehicleExplosion(x, z) {
  Audio.playExplosion();
  addShake(1.4);

  const fbMat = new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: 0.95 });
  const fb = new THREE.Mesh(fireballGeo, fbMat);
  fb.position.set(x, 1.5, z);
  scene.add(fb);
  fireballs.push({ mesh: fb, life: 0.55, maxLife: 0.55, maxScale: 6.5 });

  // Tia lửa sáng rực
  spawnParticles3D(x, 1.4, z, 22, 0xffaa00, 10, 32, 0.65, 1.4, 20);
  spawnParticles3D(x, 1.5, z, 14, 0xff2a85, 8, 24, 0.55, 1.2, 18);
  // Khói đen bốc cao (gravity âm)
  spawnParticles3D(x, 2.0, z, 12, 0x221b2b, 2, 8, 1.35, 2.4, -3.5);
}

function spawnPickup(x, z, amount) {
  const mesh = new THREE.Mesh(pickupGeo, pickupMat);
  mesh.position.set(x, 0.8, z);
  scene.add(mesh);
  pickups.push({ mesh, x, z, amount, life: 24 });
}

// ==================== ENTITY SPAWNERS ====================
function clearDynamicEntities() {
  if (player && player.meshObj) scene.remove(player.meshObj.group);
  for (const c of cars) scene.remove(c.meshObj.group);
  for (const n of npcs) scene.remove(n.meshObj.group);
  for (const p of policeCars) scene.remove(p.meshObj.group);
  for (const b of bullets) scene.remove(b.mesh);
  for (const eb of enemyBullets) scene.remove(eb.mesh);
  for (const pt of particles) scene.remove(pt.mesh);
  for (const fb of fireballs) scene.remove(fb.mesh);
  for (const pk of pickups) scene.remove(pk.mesh);
  if (activeTargetBeacon) {
    scene.remove(activeTargetBeacon.group);
    activeTargetBeacon = null;
  }
  cars.length = 0;
  npcs.length = 0;
  policeCars.length = 0;
  bullets.length = 0;
  enemyBullets.length = 0;
  particles.length = 0;
  fireballs.length = 0;
  pickups.length = 0;
}

function spawnCars() {
  const spawns = [
    [245, 206, 0, 0],
    [224, 232, Math.PI, 1],
    [408, 212, Math.PI / 2, 2],
    [568, 232, -Math.PI / 2, 3],
    [78, 358, 0, 1],
    [390, 380, Math.PI, 0],
    [552, 380, Math.PI / 2, 2],
    [244, 512, 0, 3],
    [568, 86, Math.PI / 2, 0]
  ];
  for (const [x, z, yaw, idx] of spawns) {
    const preset = CAR_PRESETS[idx % CAR_PRESETS.length];
    const meshObj = createCarMesh(preset);
    meshObj.group.position.set(x, 0, z);
    meshObj.group.rotation.y = yaw;
    scene.add(meshObj.group);
    cars.push({
      ...preset,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw,
      radius: 2.4,
      driver: null,
      isDrifting: false,
      braking: false,
      meshObj
    });
  }
}

const NPC_COLORS = [0xff7eb6, 0x7df9ff, 0xffd166, 0x80ffdb, 0xe0aaff, 0xff9f1c, 0xffffff];

function spawnOneNpc(avoidX, avoidZ) {
  for (let tries = 0; tries < 25; tries++) {
    const onBeach = Math.random() < 0.25;
    let x, z;
    if (onBeach) {
      x = world.BEACH_X + 10 + Math.random() * (world.WATER_X - world.BEACH_X - 24);
      z = 30 + Math.random() * (world.WORLD_D - 60);
    } else {
      const rx = world.VERTICAL_ROADS[Math.floor(Math.random() * world.VERTICAL_ROADS.length)];
      const side = Math.random() > 0.5 ? 1 : -1;
      x = rx + side * (world.ROAD_W / 2 + 2.6);
      z = 30 + Math.random() * (world.WORLD_D - 60);
    }
    if (Math.hypot(x - avoidX, z - avoidZ) < 65) continue;
    if (!world.pointInSolid(x, z, 2)) {
      const meshObj = createNpcMesh(NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)]);
      meshObj.group.position.set(x, 0, z);
      scene.add(meshObj.group);
      return {
        x,
        z,
        yaw: Math.random() * Math.PI * 2,
        radius: 0.9,
        hp: 45,
        speed: 6.5 + Math.random() * 2.5,
        wanderTimer: 1 + Math.random() * 3,
        panicTimer: 0,
        walkCycle: Math.random() * 6,
        meshObj
      };
    }
  }
  return null;
}

function spawnPoliceCar() {
  for (let tries = 0; tries < 20; tries++) {
    const useVert = Math.random() > 0.5;
    let x, z, yaw;
    if (useVert) {
      x = world.VERTICAL_ROADS[Math.floor(Math.random() * world.VERTICAL_ROADS.length)];
      z = player.z + (Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 75);
      z = Math.max(25, Math.min(world.WORLD_D - 25, z));
      yaw = z < player.z ? 0 : Math.PI;
    } else {
      z = world.HORIZONTAL_ROADS[Math.floor(Math.random() * world.HORIZONTAL_ROADS.length)];
      x = player.x + (Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 75);
      x = Math.max(25, Math.min(world.BEACH_X - 25, x));
      yaw = x < player.x ? Math.PI / 2 : -Math.PI / 2;
    }
    if (Math.hypot(x - player.x, z - player.z) > 105 && !world.pointInSolid(x, z, 3)) {
      const meshObj = createPoliceCarMesh();
      meshObj.group.position.set(x, 0, z);
      meshObj.group.rotation.y = yaw;
      scene.add(meshObj.group);
      const boost = wanted.stars * 4.5;
      policeCars.push({
        x,
        z,
        vx: 0,
        vz: 0,
        yaw,
        radius: 2.45,
        hp: 110 + wanted.stars * 20,
        maxHp: 110 + wanted.stars * 20,
        maxSpeed: 38 + boost,
        accel: 48 + boost,
        fireCooldown: 1.0 + Math.random(),
        meshObj
      });
      return;
    }
  }
}

function initSession() {
  clearDynamicEntities();
  wanted.heat = 0;
  wanted.stars = 0;
  wanted.cooldown = 0;
  wanted.spawnTimer = 0;
  activeMission = null;
  toast.timer = 0;
  missionBeacons.forEach((b) => (b.meshObj.group.visible = true));

  const meshObj = createCharacterMesh(selectedCharacter);
  meshObj.group.position.set(235, 0, 220);
  scene.add(meshObj.group);

  player = {
    x: 235,
    z: 220,
    yaw: 0,
    radius: 0.9,
    speed: 22,
    hp: 100,
    maxHp: 100,
    armor: 100,
    maxArmor: 100,
    cash: 0,
    copsBusted: 0,
    missionsDone: 0,
    weaponIndex: 0,
    fireCooldown: 0,
    muzzleTimer: 0,
    walkCycle: 0,
    vehicle: null,
    meshObj
  };

  spawnCars();
  for (let i = 0; i < 24; i++) {
    const n = spawnOneNpc(player.x, player.z);
    if (n) npcs.push(n);
  }
  camYaw = 0;
  camPos.set(player.x, 8, player.z - 14);
}

initSession();
fetchLeaderboard(startLbEl);

// ==================== INPUT ====================
const keys = {};
const mouseNdc = new THREE.Vector2(0, 0);
const raycaster = new THREE.Raycaster();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.3);
const aimPoint = new THREE.Vector3();
let mouseLeftDown = false;
let mouseRightDown = false;
let lastMouseX = 0;

window.addEventListener('keydown', (e) => {
  if (gameState !== 'playing') return;
  Audio.unlock();
  keys[e.code] = true;
  if (e.code === 'KeyF' || e.code === 'KeyE') toggleVehicle();
  else if (e.code === 'Digit1') player.weaponIndex = 0;
  else if (e.code === 'Digit2') player.weaponIndex = 1;
  else if (e.code === 'Digit3') player.weaponIndex = 2;
  else if (e.code === 'KeyM') {
    Audio.toggleMute();
    updateSoundBtn();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

renderer.domElement.addEventListener('mousemove', (e) => {
  mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
  if (mouseRightDown && gameState === 'playing') {
    const dx = e.clientX - lastMouseX;
    camYaw -= dx * 0.007;
  }
  lastMouseX = e.clientX;
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (gameState !== 'playing') return;
  Audio.unlock();
  if (e.button === 0) mouseLeftDown = true;
  if (e.button === 2) {
    mouseRightDown = true;
    lastMouseX = e.clientX;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseLeftDown = false;
  if (e.button === 2) mouseRightDown = false;
});

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

function updateSoundBtn() {
  const muted = Audio.isMuted();
  soundBtn.textContent = muted ? '🔇' : '🔊';
  soundBtn.classList.toggle('muted', muted);
}

soundBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  Audio.unlock();
  Audio.toggleMute();
  updateSoundBtn();
});

charButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    charButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCharacter = btn.dataset.char === 'Jason' ? 'Jason' : 'Lucia';
  });
});

function startNewGame() {
  Audio.unlock();
  playerName = nameInput.value.trim().slice(0, 18) || 'Vice Runner';
  localStorage.setItem('viceNeonPlayerName', playerName);
  initSession();
  hudPlayerLabel.textContent = `${playerName} (${selectedCharacter})`;
  startScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  gameHud.classList.remove('hidden');
  gameState = 'playing';
}

function triggerGameOver() {
  gameState = 'gameover';
  mouseLeftDown = false;
  mouseRightDown = false;
  Audio.updateLoops(0, null, false, 0);
  Audio.playFail();

  statCashEl.textContent = `$${player.cash.toLocaleString()}`;
  statCopsEl.textContent = String(player.copsBusted);
  statMissionsEl.textContent = String(player.missionsDone);
  wastedRankMsg.textContent = 'Đang lưu thành tích...';

  gameHud.classList.add('hidden');
  gameoverScreen.classList.remove('hidden');
  submitScore();
}

startBtn.addEventListener('click', startNewGame);
nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startNewGame();
});
refreshLbBtn.addEventListener('click', () => fetchLeaderboard(startLbEl));
playAgainBtn.addEventListener('click', startNewGame);
backMenuBtn.addEventListener('click', () => {
  gameoverScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  gameState = 'menu';
  fetchLeaderboard(startLbEl);
});

// ==================== GAMEPLAY MECHANICS ====================
function findNearestCar(maxDist = 8.5) {
  let best = null;
  let bestD = maxDist;
  for (const c of cars) {
    const d = Math.hypot(c.x - player.x, c.z - player.z);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

function toggleVehicle() {
  if (player.vehicle) {
    const car = player.vehicle;
    const offsets = [
      { dx: Math.cos(car.yaw) * 3.5, dz: -Math.sin(car.yaw) * 3.5 },
      { dx: -Math.cos(car.yaw) * 3.5, dz: Math.sin(car.yaw) * 3.5 },
      { dx: -Math.sin(car.yaw) * 4.4, dz: -Math.cos(car.yaw) * 4.4 }
    ];
    let ex = car.x;
    let ez = car.z;
    for (const o of offsets) {
      if (!world.pointInSolid(car.x + o.dx, car.z + o.dz, player.radius + 0.4)) {
        ex = car.x + o.dx;
        ez = car.z + o.dz;
        break;
      }
    }
    car.driver = null;
    car.meshObj.headlightBeam.visible = false;
    player.vehicle = null;
    player.x = ex;
    player.z = ez;
    player.meshObj.group.visible = true;
  } else {
    const near = findNearestCar(8.5);
    if (near) {
      near.driver = player;
      near.meshObj.headlightBeam.visible = true;
      player.vehicle = near;
      player.meshObj.group.visible = false;
      camYaw = near.yaw;
    }
  }
}

function damagePlayer(amount) {
  if (player.armor > 0) {
    const absorbed = Math.min(player.armor, amount * 0.75);
    player.armor -= absorbed;
    player.hp -= amount - absorbed;
  } else {
    player.hp -= amount;
  }
  if (player.hp < 0) player.hp = 0;
}

function alertNpcs(x, z, rad = 55) {
  for (const n of npcs) {
    if (Math.hypot(n.x - x, n.z - z) < rad) {
      n.panicTimer = 4.5;
      n.yaw = Math.atan2(n.x - x, n.z - z);
    }
  }
}

function fireWeapon() {
  const w = WEAPONS[player.weaponIndex];
  player.fireCooldown = w.fireRate;
  player.muzzleTimer = 0.055;
  addShake(w.shake);
  Audio.playGunshot(w.id);
  alertNpcs(player.x, player.z, 60);

  const sin = Math.sin(player.yaw);
  const cos = Math.cos(player.yaw);
  const mx = player.x + sin * 1.4;
  const mz = player.z + cos * 1.4;

  const bMat = new THREE.MeshBasicMaterial({ color: w.color });
  for (let p = 0; p < w.pellets; p++) {
    const yaw = player.yaw + (Math.random() - 0.5) * w.spread;
    const mesh = new THREE.Mesh(bulletGeo, bMat);
    mesh.position.set(mx, 1.36, mz);
    mesh.rotation.y = yaw;
    scene.add(mesh);
    bullets.push({
      mesh,
      x: mx,
      z: mz,
      vx: Math.sin(yaw) * w.speed,
      vz: Math.cos(yaw) * w.speed,
      life: 0.85,
      damage: w.damage,
      color: w.color
    });
  }
  spawnParticles3D(mx, 1.36, mz, 3, w.color, 4, 12, 0.14, 0.48);
  spawnShellCasing(player.x + sin * 0.6, 1.4, player.z + cos * 0.6, player.yaw);
}

function setMissionBeaconTarget(x, z, colorHex) {
  if (activeTargetBeacon) scene.remove(activeTargetBeacon.group);
  activeTargetBeacon = createBeaconMesh(colorHex);
  activeTargetBeacon.group.position.set(x, 0, z);
  scene.add(activeTargetBeacon.group);
}

function startMission(def) {
  Audio.playMissionStart();
  missionBeacons.forEach((b) => (b.meshObj.group.visible = false));
  if (def.id === 'race') {
    const checkpoints = [
      { x: 400, z: 370 },
      { x: 560, z: 370 },
      { x: 560, z: 220 },
      { x: 400, z: 70 },
      { x: 235, z: 220 }
    ];
    activeMission = { ...def, checkpoints, current: 0, timer: 48 };
    setMissionBeaconTarget(checkpoints[0].x, checkpoints[0].z, def.color);
    showToast('🏁 BẮT ĐẦU ĐUA XE 3D! Vượt 5 cột sáng neon trong 48s!', '#00f0ff');
  } else if (def.id === 'delivery') {
    activeMission = { ...def, target: { x: 642, z: 495 }, timer: 38 };
    setMissionBeaconTarget(642, 495, def.color);
    addWantedHeat(14);
    showToast('🚗 GIAO XE KHẨN! Lái xe bất kỳ tới cột sáng cam ở Bãi biển!', '#ff8a00');
  } else if (def.id === 'survival') {
    activeMission = { ...def, timer: 45 };
    setWantedStars(3);
    showToast('🔥 SINH TỒN VICE PD 3D! Sống sót 45 giây nhận $2,500!', '#ff2a85');
  }
}

function completeMission() {
  Audio.playMissionComplete();
  player.cash += activeMission.reward;
  player.missionsDone++;
  if (activeMission.id === 'survival') {
    wanted.heat = 0;
    wanted.stars = 0;
    for (const c of policeCars) scene.remove(c.meshObj.group);
    policeCars.length = 0;
  }
  showToast(`✅ HOÀN THÀNH ${activeMission.name}! +$${activeMission.reward.toLocaleString()}`, '#05ffa1', 4);
  if (activeTargetBeacon) {
    scene.remove(activeTargetBeacon.group);
    activeTargetBeacon = null;
  }
  activeMission = null;
  missionBeacons.forEach((b) => (b.meshObj.group.visible = true));
}

function failMission(reason) {
  Audio.playFail();
  showToast(`❌ THẤT BẠI: ${reason}`, '#ff2a55', 3.5);
  if (activeTargetBeacon) {
    scene.remove(activeTargetBeacon.group);
    activeTargetBeacon = null;
  }
  activeMission = null;
  missionBeacons.forEach((b) => (b.meshObj.group.visible = true));
}

// ==================== UPDATE LOOP ====================
function update(dt, timeSec) {
  world.updateWorld(dt, timeSec, player ? player.x : 400, player ? player.z : 300);

  for (const b of missionBeacons) {
    b.meshObj.diamond.rotation.y = timeSec * 2.2;
    b.meshObj.diamond.position.y = 6.0 + Math.sin(timeSec * 3.5) * 0.65;
  }
  if (activeTargetBeacon) {
    activeTargetBeacon.diamond.rotation.y = timeSec * 3.2;
    activeTargetBeacon.diamond.position.y = 6.2 + Math.sin(timeSec * 5) * 0.7;
  }

  if (gameState !== 'playing') {
    const angle = timeSec * 0.16;
    camera.position.set(390 + Math.cos(angle) * 205, 68 + Math.sin(timeSec * 0.35) * 10, 300 + Math.sin(angle) * 170);
    camera.lookAt(460, 14, 300);
    return;
  }

  if (toast.timer > 0) toast.timer -= dt;
  if (keys['KeyQ']) camYaw += 2.0 * dt;
  if (keys['KeyC']) camYaw -= 2.0 * dt;

  const up = keys['KeyW'] || keys['ArrowUp'];
  const down = keys['KeyS'] || keys['ArrowDown'];
  const left = keys['KeyA'] || keys['ArrowLeft'];
  const right = keys['KeyD'] || keys['ArrowRight'];
  const space = keys['Space'];

  // 1. Nhân vật 3D với hoạt ảnh khớp hông + khớp gối
  if (player.vehicle) {
    player.x = player.vehicle.x;
    player.z = player.vehicle.z;
    player.yaw = player.vehicle.yaw;
  } else {
    const fwdX = Math.sin(camYaw);
    const fwdZ = Math.cos(camYaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    let mx = 0;
    let mz = 0;
    if (up) {
      mx += fwdX;
      mz += fwdZ;
    }
    if (down) {
      mx -= fwdX;
      mz -= fwdZ;
    }
    if (right) {
      mx += rightX;
      mz += rightZ;
    }
    if (left) {
      mx -= rightX;
      mz -= rightZ;
    }

    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz);
      player.x += (mx / len) * player.speed * dt;
      player.z += (mz / len) * player.speed * dt;
      player.walkCycle += dt * 13;
      const swing = Math.sin(player.walkCycle);
      player.meshObj.leftLeg.hip.rotation.x = swing * 0.65;
      player.meshObj.leftLeg.knee.rotation.x = Math.max(0, -swing) * 0.65;
      player.meshObj.rightLeg.hip.rotation.x = -swing * 0.65;
      player.meshObj.rightLeg.knee.rotation.x = Math.max(0, swing) * 0.65;
    } else {
      player.meshObj.leftLeg.hip.rotation.x *= 0.8;
      player.meshObj.leftLeg.knee.rotation.x *= 0.8;
      player.meshObj.rightLeg.hip.rotation.x *= 0.8;
      player.meshObj.rightLeg.knee.rotation.x *= 0.8;
    }

    world.resolveCircleCollision(player, player.radius, 0);

    raycaster.setFromCamera(mouseNdc, camera);
    if (raycaster.ray.intersectPlane(aimPlane, aimPoint)) {
      player.yaw = Math.atan2(aimPoint.x - player.x, aimPoint.z - player.z);
    }

    player.meshObj.group.position.set(player.x, 0, player.z);
    player.meshObj.group.rotation.y = player.yaw;

    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (player.muzzleTimer > 0) {
      player.muzzleTimer -= dt;
      player.meshObj.muzzleFlash.visible = true;
      player.meshObj.muzzleFlash.rotation.z += dt * 30;
    } else {
      player.meshObj.muzzleFlash.visible = false;
    }
    if (mouseLeftDown && player.fireCooldown <= 0) fireWeapon();
  }

  // 2. Vật lý Siêu xe 3D + Drift tia lửa điện & khói lốp
  for (const car of cars) {
    const fx = Math.sin(car.yaw);
    const fz = Math.cos(car.yaw);
    const rx = -fz;
    const rz = fx;

    let fwdSpd = car.vx * fx + car.vz * fz;
    let latSpd = car.vx * rx + car.vz * rz;

    car.braking = false;
    car.isDrifting = false;

    if (car.driver) {
      const throttle = (up ? 1 : 0) - (down ? 1 : 0);
      const steer = (left ? 1 : 0) - (right ? 1 : 0);

      if (throttle > 0) fwdSpd += car.accel * dt;
      else if (throttle < 0) {
        if (fwdSpd > 3) {
          fwdSpd -= car.accel * 1.45 * dt;
          car.braking = true;
        } else {
          fwdSpd -= car.accel * 0.55 * dt;
        }
      } else {
        fwdSpd *= Math.pow(0.28, dt);
      }

      if (space) {
        car.braking = true;
        fwdSpd *= Math.pow(0.45, dt);
      }

      fwdSpd = Math.max(-car.maxSpeed * 0.42, Math.min(car.maxSpeed, fwdSpd));

      const spdFactor = Math.min(1, Math.abs(fwdSpd) / 14);
      if (Math.abs(fwdSpd) > 1.2) {
        const dir = fwdSpd >= 0 ? 1 : -1;
        car.yaw += steer * car.turnSpeed * (space ? 1.38 : 1.0) * spdFactor * dir * dt;
      }

      const grip = space ? car.driftGrip * 0.6 : car.driftGrip * 2.7;
      latSpd *= Math.exp(-grip * dt);

      if (Math.abs(latSpd) > 7 || (space && Math.abs(fwdSpd) > 14 && steer !== 0)) {
        car.isDrifting = true;
      }
    } else {
      fwdSpd *= Math.pow(0.08, dt);
      latSpd *= Math.pow(0.05, dt);
    }

    const nfx = Math.sin(car.yaw);
    const nfz = Math.cos(car.yaw);
    const nrx = -nfz;
    const nrz = nfx;

    car.vx = nfx * fwdSpd + nrx * latSpd;
    car.vz = nfz * fwdSpd + nrz * latSpd;
    car.x += car.vx * dt;
    car.z += car.vz * dt;

    for (const w of car.meshObj.wheels) w.rotation.x += fwdSpd * dt * 1.75;
    car.meshObj.tailMat.color.setHex(car.braking ? 0xff1744 : 0x800c3b);

    // Khói lốp & tia lửa điện bay ra từ 2 bánh sau khi Drift
    if (car.isDrifting && Math.random() < 0.7) {
      const rearX = car.x - nfx * 2.2;
      const rearZ = car.z - nfz * 2.2;
      spawnParticles3D(rearX + nrx * 1.1, 0.35, rearZ + nrz * 1.1, 1, 0xd8c8ff, 1, 4, 0.45, 1.2, -1.5);
      spawnParticles3D(rearX - nrx * 1.1, 0.35, rearZ - nrz * 1.1, 1, 0xffe66d, 5, 12, 0.22, 0.45, 16);
    }

    const spdBefore = Math.hypot(car.vx, car.vz);
    if (world.resolveCircleCollision(car, car.radius, 0.35) && spdBefore > 20) {
      spawnParticles3D(car.x, 1.0, car.z, 8, 0xffe66d, 5, 16, 0.3, 0.7);
      if (car.driver) {
        addShake(Math.min(0.85, spdBefore * 0.015));
        Audio.playImpact(0.6);
      }
    }

    for (const p of world.props) {
      const dx = p.x - car.x;
      const dz = p.z - car.z;
      const minD = car.radius + p.radius;
      if (dx * dx + dz * dz < minD * minD) {
        const d = Math.hypot(dx, dz) || 1;
        const push = Math.max(26, spdBefore * 1.5);
        p.vx = (dx / d) * push + car.vx * 0.4;
        p.vz = (dz / d) * push + car.vz * 0.4;
        spawnParticles3D(p.x, 0.9, p.z, 4, 0xff8a00, 3, 10, 0.25, 0.6);
      }
    }

    car.meshObj.group.position.set(car.x, 0, car.z);
    car.meshObj.group.rotation.y = car.yaw;
  }

  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const minD = a.radius + b.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        const ov = (minD - d) * 0.5;
        a.x -= nx * ov;
        a.z -= nz * ov;
        b.x += nx * ov;
        b.z += nz * ov;
        const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rel < 0) {
          const imp = -0.65 * rel;
          a.vx -= imp * nx;
          a.vz -= imp * nz;
          b.vx += imp * nx;
          b.vz += imp * nz;
        }
      }
    }
  }

  // 3. Đạn 3D
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.life -= dt;
    b.mesh.position.set(b.x, 1.36, b.z);
    if (b.life <= 0 || world.pointInSolid(b.x, b.z, 0.3)) {
      spawnParticles3D(b.x, 1.36, b.z, 5, b.color, 4, 14, 0.22, 0.55);
      scene.remove(b.mesh);
      bullets.splice(i, 1);
    }
  }

  // 4. NPC 3D
  for (let i = npcs.length - 1; i >= 0; i--) {
    const n = npcs[i];
    if (n.panicTimer > 0) {
      n.panicTimer -= dt;
      n.yaw = Math.atan2(n.x - player.x, n.z - player.z);
      n.x += Math.sin(n.yaw) * n.speed * 1.9 * dt;
      n.z += Math.cos(n.yaw) * n.speed * 1.9 * dt;
      n.walkCycle += dt * 16;
    } else {
      n.wanderTimer -= dt;
      if (n.wanderTimer <= 0) {
        n.yaw += (Math.random() - 0.5) * 1.8;
        n.wanderTimer = 1.5 + Math.random() * 3;
      }
      n.x += Math.sin(n.yaw) * n.speed * dt;
      n.z += Math.cos(n.yaw) * n.speed * dt;
      n.walkCycle += dt * 8;
    }

    if (world.resolveCircleCollision(n, n.radius, 0)) n.yaw += Math.PI * 0.75;
    n.meshObj.group.position.set(n.x, 0, n.z);
    n.meshObj.group.rotation.y = n.yaw;
    n.meshObj.leftLeg.rotation.x = Math.sin(n.walkCycle) * 0.6;
    n.meshObj.rightLeg.rotation.x = -Math.sin(n.walkCycle) * 0.6;

    let killed = false;
    if (player.vehicle) {
      const c = player.vehicle;
      if (Math.hypot(c.vx, c.vz) > 12 && Math.hypot(n.x - c.x, n.z - c.z) < c.radius + n.radius) {
        killed = true;
        Audio.playImpact(0.7);
        addShake(0.3);
      }
    }
    if (!killed) {
      for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
        const b = bullets[bIdx];
        if (Math.hypot(b.x - n.x, b.z - n.z) < n.radius + 0.7) {
          n.hp -= b.damage;
          n.panicTimer = 5;
          spawnParticles3D(b.x, 1.2, b.z, 4, 0xff2a55, 3, 10, 0.22, 0.55);
          scene.remove(b.mesh);
          bullets.splice(bIdx, 1);
          if (n.hp <= 0) {
            killed = true;
            break;
          }
        }
      }
    }
    if (killed) {
      spawnParticles3D(n.x, 1.1, n.z, 10, 0xff2a55, 4, 14, 0.38, 0.75);
      spawnPickup(n.x, n.z, 35 + Math.floor(Math.random() * 45));
      addWantedHeat(13);
      alertNpcs(n.x, n.z, 65);
      scene.remove(n.meshObj.group);
      npcs.splice(i, 1);
    }
  }
  if (npcs.length < 22 && Math.random() < dt * 2) {
    const fresh = spawnOneNpc(player.x, player.z);
    if (fresh) npcs.push(fresh);
  }

  // 5. Truy nã & AI Xe Cảnh sát 3D (có PointLight thực chiếu sáng tòa nhà)
  if (wanted.stars > 0) {
    wanted.spawnTimer -= dt;
    if (policeCars.length < wanted.stars && wanted.spawnTimer <= 0) {
      spawnPoliceCar();
      wanted.spawnTimer = 2.8;
    }
    const nearCop = policeCars.some((c) => Math.hypot(c.x - player.x, c.z - player.z) < 115);
    if (!nearCop && (!activeMission || activeMission.id !== 'survival')) {
      wanted.cooldown -= dt;
      if (wanted.cooldown <= 0) {
        wanted.heat = Math.max(0, wanted.heat - dt * 10);
        updateStars();
      }
    } else {
      wanted.cooldown = Math.min(16, wanted.cooldown + dt * 0.5);
    }
  }

  const sirenFlash = Math.floor(timeSec * 9) % 2 === 0;
  let closestCop = 9999;

  for (let i = policeCars.length - 1; i >= 0; i--) {
    const cop = policeCars[i];
    const dx = player.x - cop.x;
    const dz = player.z - cop.z;
    const dist = Math.hypot(dx, dz) || 1;
    if (dist < closestCop) closestCop = dist;

    if (dist > 260 && wanted.stars > 0) {
      scene.remove(cop.meshObj.group);
      policeCars.splice(i, 1);
      continue;
    }

    let targetYaw = wanted.stars > 0 ? Math.atan2(dx, dz) : Math.atan2(-dx, -dz);
    const probe = 14;
    if (wanted.stars > 0 && world.pointInSolid(cop.x + Math.sin(cop.yaw) * probe, cop.z + Math.cos(cop.yaw) * probe, 2.5)) {
      const leftBlocked = world.pointInSolid(
        cop.x + Math.sin(cop.yaw + 0.65) * probe,
        cop.z + Math.cos(cop.yaw + 0.65) * probe,
        2.5
      );
      targetYaw = cop.yaw + (leftBlocked ? -1.1 : 1.1);
    }

    let diff = targetYaw - cop.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    cop.yaw += Math.max(-3.0 * dt, Math.min(3.0 * dt, diff));

    const thrust = dist < 20 && wanted.stars > 0 ? cop.accel * 0.55 : cop.accel;
    cop.vx += Math.sin(cop.yaw) * thrust * dt;
    cop.vz += Math.cos(cop.yaw) * thrust * dt;

    const spd = Math.hypot(cop.vx, cop.vz);
    if (spd > cop.maxSpeed) {
      cop.vx = (cop.vx / spd) * cop.maxSpeed;
      cop.vz = (cop.vz / spd) * cop.maxSpeed;
    }
    cop.vx *= Math.pow(0.45, dt);
    cop.vz *= Math.pow(0.45, dt);
    cop.x += cop.vx * dt;
    cop.z += cop.vz * dt;

    if (world.resolveCircleCollision(cop, cop.radius, 0.45)) cop.yaw += 0.6;

    // Đèn còi xanh/đỏ + PointLight hắt ánh sáng lên các tòa nhà xung quanh
    cop.meshObj.redLightMat.color.setHex(sirenFlash ? 0xff1744 : 0x33000d);
    cop.meshObj.blueLightMat.color.setHex(!sirenFlash ? 0x00b0ff : 0x001533);
    cop.meshObj.sirenGlowMat.color.setHex(sirenFlash ? 0xff1744 : 0x00b0ff);
    cop.meshObj.sirenGlowMat.opacity = wanted.stars > 0 ? 0.3 : 0;
    cop.meshObj.sirenPointLight.color.setHex(sirenFlash ? 0xff1744 : 0x00b0ff);
    cop.meshObj.sirenPointLight.intensity = wanted.stars > 0 && graphicsQuality === 'high' ? 18 : 0;

    for (const w of cop.meshObj.wheels) w.rotation.x += spd * dt * 1.5;
    cop.meshObj.group.position.set(cop.x, 0, cop.z);
    cop.meshObj.group.rotation.y = cop.yaw;

    if (player.vehicle) {
      const pc = player.vehicle;
      const cdx = pc.x - cop.x;
      const cdz = pc.z - cop.z;
      const minD = pc.radius + cop.radius;
      const dSq = cdx * cdx + cdz * cdz;
      if (dSq < minD * minD && dSq > 0.01) {
        const d = Math.sqrt(dSq);
        const nx = cdx / d;
        const nz = cdz / d;
        const ov = (minD - d) * 0.55;
        pc.x += nx * ov;
        pc.z += nz * ov;
        cop.x -= nx * ov;
        cop.z -= nz * ov;
        const relSpd = Math.hypot(pc.vx - cop.vx, pc.vz - cop.vz);
        pc.vx += nx * 14;
        pc.vz += nz * 14;
        cop.vx -= nx * 16;
        cop.vz -= nz * 16;
        if (relSpd > 14) {
          cop.hp -= relSpd * 0.65;
          damagePlayer(4);
          Audio.playImpact(0.6);
          addShake(0.45);
          spawnParticles3D((pc.x + cop.x) / 2, 1.0, (pc.z + cop.z) / 2, 7, 0x00f0ff, 4, 15, 0.25, 0.65);
        }
      }
    } else if (dist < cop.radius + player.radius + 0.4 && spd > 10) {
      damagePlayer(14);
      player.x += (dx / dist) * 4;
      player.z += (dz / dist) * 4;
      Audio.playImpact(0.8);
      addShake(0.5);
    }

    if (wanted.stars >= 2 && dist < 76) {
      cop.fireCooldown -= dt;
      if (cop.fireCooldown <= 0) {
        cop.fireCooldown = Math.max(0.55, 1.55 - wanted.stars * 0.2);
        const aim = Math.atan2(player.x - cop.x, player.z - cop.z) + (Math.random() - 0.5) * 0.14;
        const ebMesh = new THREE.Mesh(bulletGeo, new THREE.MeshBasicMaterial({ color: 0xff2a55 }));
        ebMesh.position.set(cop.x + Math.sin(aim) * 2.5, 1.35, cop.z + Math.cos(aim) * 2.5);
        ebMesh.rotation.y = aim;
        scene.add(ebMesh);
        enemyBullets.push({
          mesh: ebMesh,
          x: ebMesh.position.x,
          z: ebMesh.position.z,
          vx: Math.sin(aim) * 88,
          vz: Math.cos(aim) * 88,
          life: 0.9,
          damage: 7 + wanted.stars * 1.5
        });
        Audio.playGunshot('cop');
      }
    }

    for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
      const b = bullets[bIdx];
      if (Math.hypot(b.x - cop.x, b.z - cop.z) < cop.radius + 0.7) {
        cop.hp -= b.damage;
        addWantedHeat(2.5);
        spawnParticles3D(b.x, 1.25, b.z, 5, 0xffe66d, 4, 15, 0.24, 0.6);
        scene.remove(b.mesh);
        bullets.splice(bIdx, 1);
        if (cop.hp <= 0) break;
      }
    }

    if (cop.hp < cop.maxHp * 0.4 && Math.random() < 0.35) {
      spawnParticles3D(cop.x, 1.6, cop.z, 1, 0x2a2233, 1, 4, 0.65, 1.3, -2.5);
    }

    if (cop.hp <= 0) {
      spawnVehicleExplosion(cop.x, cop.z);
      spawnPickup(cop.x, cop.z, 180);
      player.copsBusted++;
      addWantedHeat(16);
      if (dist < 18) damagePlayer(22);
      scene.remove(cop.meshObj.group);
      policeCars.splice(i, 1);
    }
  }

  // 6. Đạn cảnh sát 3D
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const eb = enemyBullets[i];
    eb.x += eb.vx * dt;
    eb.z += eb.vz * dt;
    eb.life -= dt;
    eb.mesh.position.set(eb.x, 1.35, eb.z);
    if (eb.life <= 0 || world.pointInSolid(eb.x, eb.z, 0.3)) {
      scene.remove(eb.mesh);
      enemyBullets.splice(i, 1);
      continue;
    }
    const hitR = player.vehicle ? player.vehicle.radius : player.radius + 0.5;
    if (Math.hypot(eb.x - player.x, eb.z - player.z) < hitR) {
      damagePlayer(player.vehicle ? eb.damage * 0.5 : eb.damage);
      spawnParticles3D(eb.x, 1.25, eb.z, 5, 0xff2a55, 3, 12, 0.2, 0.6);
      addShake(0.28);
      scene.remove(eb.mesh);
      enemyBullets.splice(i, 1);
    }
  }

  // 7. Nhặt tiền 3D
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pk = pickups[i];
    pk.life -= dt;
    pk.mesh.rotation.y += dt * 3;
    pk.mesh.position.y = 0.8 + Math.sin(timeSec * 5 + i) * 0.25;
    if (pk.life <= 0) {
      scene.remove(pk.mesh);
      pickups.splice(i, 1);
      continue;
    }
    const grabR = player.vehicle ? 5.2 : 3.2;
    if (Math.hypot(player.x - pk.x, player.z - pk.z) < grabR) {
      player.cash += pk.amount;
      Audio.playCash();
      spawnParticles3D(pk.x, 1.0, pk.z, 6, 0x05ffa1, 3, 10, 0.3, 0.65);
      scene.remove(pk.mesh);
      pickups.splice(i, 1);
    }
  }

  // 8. Nhiệm vụ 3D
  let bannerText = '';
  if (!activeMission) {
    for (const def of missionDefs) {
      if (Math.hypot(player.x - def.x, player.z - def.z) < 5.5) {
        startMission(def);
        break;
      }
    }
  } else {
    activeMission.timer -= dt;
    if (activeMission.id === 'race') {
      const cp = activeMission.checkpoints[activeMission.current];
      bannerText = `🏁 ${activeMission.name} • Checkpoint ${activeMission.current + 1}/${activeMission.checkpoints.length} • ${Math.ceil(activeMission.timer)}s`;
      if (Math.hypot(player.x - cp.x, player.z - cp.z) < 8) {
        Audio.playCash();
        activeMission.current++;
        if (activeMission.current >= activeMission.checkpoints.length) completeMission();
        else {
          const next = activeMission.checkpoints[activeMission.current];
          setMissionBeaconTarget(next.x, next.z, activeMission.color);
        }
      } else if (activeMission.timer <= 0) failMission('Hết thời gian đua xe!');
    } else if (activeMission.id === 'delivery') {
      const t = activeMission.target;
      bannerText = `🚗 ${activeMission.name} • ${player.vehicle ? 'Lái tới cột sáng cam ở Bãi biển!' : 'Hãy lên 1 chiếc xe!'} • ${Math.ceil(activeMission.timer)}s`;
      if (player.vehicle && Math.hypot(player.x - t.x, player.z - t.z) < 9) completeMission();
      else if (activeMission.timer <= 0) failMission('Hết giờ giao xe!');
    } else if (activeMission.id === 'survival') {
      bannerText = `🔥 ${activeMission.name} • Sống sót còn ${Math.ceil(activeMission.timer)}s • Thưởng $${activeMission.reward}`;
      if (activeMission.timer <= 0) completeMission();
    }
  }

  // 9. Quả cầu lửa nổ phình to & Hạt 3D
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const fb = fireballs[i];
    fb.life -= dt;
    const progress = 1 - Math.max(0, fb.life / fb.maxLife);
    fb.mesh.scale.setScalar(1 + progress * fb.maxScale);
    fb.mesh.material.opacity = Math.max(0, (1 - progress) * 0.9);
    if (fb.life <= 0) {
      scene.remove(fb.mesh);
      fb.mesh.material.dispose();
      fireballs.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.vy -= p.gravity * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    if (p.mesh.position.y < 0.14 && p.gravity > 0) {
      p.mesh.position.y = 0.14;
      p.vy *= -0.35;
      p.vx *= 0.6;
      p.vz *= 0.6;
    }
    p.mesh.position.z += p.vz * dt;
    p.mesh.rotation.x += p.spin * dt;
    p.mesh.rotation.y += p.spin * dt;
    p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.material.dispose();
      particles.splice(i, 1);
    }
  }

  // 10. Âm thanh Web Audio
  const policeProx = wanted.stars > 0 && closestCop < 175 ? Math.max(0, 1 - closestCop / 175) : 0;
  const drvSpd = player.vehicle ? Math.hypot(player.vehicle.vx, player.vehicle.vz) * 8.5 : null;
  Audio.updateLoops(timeSec, drvSpd, !!(player.vehicle && player.vehicle.isDrifting), policeProx);

  if (player.hp <= 0) {
    triggerGameOver();
    return;
  }

  // 11. Camera Góc Nhìn Thứ 3
  if (player.vehicle && !mouseRightDown) {
    let diff = player.vehicle.yaw - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    camYaw += diff * (1 - Math.exp(-4.2 * dt));
  }

  const dist = player.vehicle ? 15.5 + Math.min(5, Math.hypot(player.vehicle.vx, player.vehicle.vz) * 0.08) : 11.5;
  const height = player.vehicle ? 7.2 : 6.4;

  const desiredX = player.x - Math.sin(camYaw) * dist;
  const desiredZ = player.z - Math.cos(camYaw) * dist;
  const smooth = 1 - Math.exp(-7.5 * dt);
  camPos.x += (desiredX - camPos.x) * smooth;
  camPos.y += (height - camPos.y) * smooth;
  camPos.z += (desiredZ - camPos.z) * smooth;

  if (camShake > 0) camShake = Math.max(0, camShake - dt * 3.5);
  const sx = camShake > 0 ? (Math.random() - 0.5) * camShake : 0;
  const sy = camShake > 0 ? (Math.random() - 0.5) * camShake : 0;

  camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
  camLook.lerp(new THREE.Vector3(player.x + Math.sin(camYaw) * 4, 1.8, player.z + Math.cos(camYaw) * 4), 1 - Math.exp(-10 * dt));
  camera.lookAt(camLook);

  updateHUD(timeSec, bannerText);
  drawMiniMap(timeSec);
}

function updateHUD(timeSec, bannerText) {
  hpFill.style.width = `${(player.hp / player.maxHp) * 100}%`;
  armorFill.style.width = `${(player.armor / player.maxArmor) * 100}%`;
  cashEl.textContent = `$${player.cash.toLocaleString()}`;

  const w = WEAPONS[player.weaponIndex];
  weaponEl.textContent = `[${w.id}] ${w.name}`;

  const flash = Math.floor(timeSec * 6) % 2 === 0;
  wantedBar.classList.toggle('alert', wanted.stars > 0 && flash);
  for (let i = 0; i < wantedStars.length; i++) {
    wantedStars[i].classList.toggle('active', i < wanted.stars);
  }

  if (bannerText) {
    missionBannerEl.style.display = 'block';
    missionBannerEl.textContent = bannerText;
  } else {
    missionBannerEl.style.display = 'none';
  }

  if (toast.timer > 0) {
    toastEl.style.opacity = '1';
    toastEl.style.borderColor = toast.color;
    toastEl.style.color = toast.color;
    toastEl.textContent = toast.text;
  } else {
    toastEl.style.opacity = '0';
  }

  if (player.vehicle) {
    const kmh = Math.round(Math.hypot(player.vehicle.vx, player.vehicle.vz) * 3.4);
    speedEl.style.display = 'block';
    speedEl.innerHTML = `<span class="car-name">${player.vehicle.name}</span> <span class="kmh">${kmh} KM/H</span> ${
      player.vehicle.isDrifting ? '<span class="drift-tag">DRIFT!</span>' : ''
    }`;
    promptEl.textContent = 'Nhấn [F/E] xuống xe • Giữ [SPACE] Drift • Giữ [Chuột phải] xoay góc nhìn';
    promptEl.style.opacity = '0.9';
  } else {
    speedEl.style.display = 'none';
    const near = findNearestCar(8.5);
    if (near) {
      promptEl.textContent = `Nhấn [F] hoặc [E] để lái ${near.name}`;
      promptEl.style.opacity = '1';
    } else {
      promptEl.style.opacity = '0';
    }
  }
}

function drawMiniMap(timeSec) {
  const mmW = minimapCanvas.width;
  const mmH = minimapCanvas.height;
  const sx = mmW / world.WORLD_W;
  const sz = mmH / world.WORLD_D;

  mmCtx.clearRect(0, 0, mmW, mmH);
  mmCtx.fillStyle = '#140a29';
  mmCtx.fillRect(0, 0, mmW, mmH);

  mmCtx.fillStyle = '#e6b163';
  mmCtx.fillRect(world.BEACH_X * sx, 0, (world.WATER_X - world.BEACH_X) * sx, mmH);
  mmCtx.fillStyle = '#0088b8';
  mmCtx.fillRect(world.WATER_X * sx, 0, (world.WORLD_W - world.WATER_X) * sx, mmH);

  mmCtx.fillStyle = '#3a3552';
  for (const rx of world.VERTICAL_ROADS) {
    mmCtx.fillRect((rx - world.ROAD_W / 2) * sx, 0, world.ROAD_W * sx, mmH);
  }
  for (const rz of world.HORIZONTAL_ROADS) {
    mmCtx.fillRect(0, (rz - world.ROAD_W / 2) * sz, world.BEACH_X * sx, world.ROAD_W * sz);
  }

  mmCtx.fillStyle = 'rgba(255, 42, 133, 0.48)';
  for (const b of world.buildings) {
    mmCtx.fillRect(b.x * sx, b.z * sz, b.w * sx, b.d * sz);
  }

  for (const c of cars) {
    mmCtx.fillStyle = c === player.vehicle ? '#ffffff' : c.hex;
    mmCtx.fillRect(c.x * sx - 2, c.z * sz - 2, 4, 4);
  }

  if (!activeMission) {
    for (const m of missionDefs) {
      mmCtx.fillStyle = m.hex;
      mmCtx.beginPath();
      mmCtx.arc(m.x * sx, m.z * sz, 4, 0, Math.PI * 2);
      mmCtx.fill();
    }
  } else if (activeMission.id === 'race' || activeMission.id === 'delivery') {
    const t = activeMission.id === 'race' ? activeMission.checkpoints[activeMission.current] : activeMission.target;
    mmCtx.fillStyle = activeMission.hex;
    mmCtx.beginPath();
    mmCtx.arc(t.x * sx, t.z * sz, 4 + Math.sin(timeSec * 8) * 1.5, 0, Math.PI * 2);
    mmCtx.fill();
  }

  const flash = Math.floor(timeSec * 8) % 2 === 0;
  mmCtx.fillStyle = flash ? '#ff1744' : '#00b0ff';
  for (const cop of policeCars) {
    mmCtx.fillRect(cop.x * sx - 2.5, cop.z * sz - 2.5, 5, 5);
  }

  mmCtx.save();
  mmCtx.translate(player.x * sx, player.z * sz);
  mmCtx.rotate(-player.yaw + Math.PI / 2);
  mmCtx.fillStyle = '#ffffff';
  mmCtx.beginPath();
  mmCtx.moveTo(6, 0);
  mmCtx.lineTo(-4, -4);
  mmCtx.lineTo(-4, 4);
  mmCtx.closePath();
  mmCtx.fill();
  mmCtx.restore();
}

// ==================== MAIN 60 FPS RENDER LOOP ====================
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt, now * 0.001);

  if (graphicsQuality === 'high') {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

requestAnimationFrame(animate);
