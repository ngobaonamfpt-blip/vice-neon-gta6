// Main Game Loop — Stage 4: Start Screen, Lucia/Jason, Wasted Screen & Leaderboard API
(() => {
  const Map = window.ViceMap;
  const Ent = window.ViceEntities;
  const Audio = window.ViceAudio;
  const AI = window.ViceAI;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Screens & UI elements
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

  // In-game HUD elements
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

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;

  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = viewW;
    canvas.height = viewH;
  }
  window.addEventListener('resize', resize);
  resize();

  // Trạng thái game: 'menu' | 'playing' | 'gameover'
  let gameState = 'menu';
  let selectedCharacter = 'Lucia';
  let playerName = localStorage.getItem('viceNeonPlayerName') || '';
  if (playerName) nameInput.value = playerName;

  // Thực thể thế giới
  let player = Ent.createPlayer(920, 860, selectedCharacter);
  let cars = Ent.spawnInitialCars();
  const bullets = [];
  const particles = [];
  const skidMarks = [];
  AI.initNpcs();

  const cam = {
    x: player.x - viewW / 2,
    y: player.y - viewH / 2,
    shake: 0
  };

  function addShake(amount) {
    cam.shake = Math.min(18, cam.shake + amount);
  }

  // ==================== LEADERBOARD API ====================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderLeaderboard(container, list) {
    if (!list || list.length === 0) {
      container.innerHTML = '<div class="lb-empty">Chưa có dữ liệu bảng xếp hạng.</div>';
      return;
    }
    container.innerHTML = list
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

  const LOCAL_LB_KEY = 'viceNeonLeaderboardV2';
  const DEFAULT_LOCAL_LB = [
    { name: 'Vice_King', character: 'Jason', cash: 25000, copsBusted: 24, missionsDone: 9 },
    { name: 'Lucia_Vibes', character: 'Lucia', cash: 18500, copsBusted: 18, missionsDone: 7 },
    { name: 'Jason_Duval', character: 'Jason', cash: 14200, copsBusted: 15, missionsDone: 6 },
    { name: 'Tommy_V', character: 'Jason', cash: 9800, copsBusted: 11, missionsDone: 4 },
    { name: 'Neon_Drifter', character: 'Lucia', cash: 5000, copsBusted: 6, missionsDone: 2 }
  ];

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
    const seeded = DEFAULT_LOCAL_LB.map((item) => ({ ...item }));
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

  async function fetchLeaderboard(targetEl = startLbEl) {
    try {
      const res = await fetchWithTimeout('/api/leaderboard', {}, 1500);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!Array.isArray(data.leaderboard)) throw new Error('Invalid payload');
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
      if (!Array.isArray(data.leaderboard)) throw new Error('Invalid payload');
      renderLeaderboard(gameoverLbEl, data.leaderboard);
      renderLeaderboard(startLbEl, data.leaderboard);
      if (data.rank) {
        wastedRankMsg.textContent = `🏆 Thành tích của ${payload.name} đã lên hạng #${data.rank} Vice City!`;
      } else {
        wastedRankMsg.textContent = 'Đã lưu thành tích! Kiếm thêm tiền để lọt vào Top 10!';
      }
    } catch {
      const localRes = saveLocalScore(payload);
      renderLeaderboard(gameoverLbEl, localRes.leaderboard);
      renderLeaderboard(startLbEl, localRes.leaderboard);
      wastedRankMsg.textContent = localRes.rank
        ? `🏆 Thành tích của ${payload.name} đã lên hạng #${localRes.rank} Vice City!`
        : 'Đã lưu thành tích! Kiếm thêm tiền để lọt vào Top 10!';
    }
  }

  // ==================== START / RESTART / GAME OVER ====================
  charButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      charButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCharacter = btn.dataset.char === 'Jason' ? 'Jason' : 'Lucia';
    });
  });

  function startNewSession() {
    Audio.unlock();
    playerName = nameInput.value.trim().slice(0, 18) || 'Vice Runner';
    localStorage.setItem('viceNeonPlayerName', playerName);

    player = Ent.createPlayer(920, 860, selectedCharacter);
    cars = Ent.spawnInitialCars();
    bullets.length = 0;
    particles.length = 0;
    skidMarks.length = 0;
    AI.fullReset();

    cam.x = Math.max(0, Math.min(Map.WORLD_W - viewW, player.x - viewW / 2));
    cam.y = Math.max(0, Math.min(Map.WORLD_H - viewH, player.y - viewH / 2));
    cam.shake = 0;

    hudPlayerLabel.textContent = `${playerName} (${selectedCharacter})`;
    startScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    gameHud.classList.remove('hidden');
    gameState = 'playing';
  }

  function triggerGameOver() {
    gameState = 'gameover';
    mouse.down = false;
    Audio.updateLoops(0, null, false, 0);
    Audio.playFail();

    statCashEl.textContent = `$${player.cash.toLocaleString()}`;
    statCopsEl.textContent = String(player.copsBusted);
    statMissionsEl.textContent = String(player.missionsDone);
    wastedRankMsg.textContent = 'Đang gửi điểm lên bảng xếp hạng...';

    gameHud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
    submitScore();
  }

  startBtn.addEventListener('click', startNewSession);
  nameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startNewSession();
  });
  refreshLbBtn.addEventListener('click', () => fetchLeaderboard(startLbEl));
  playAgainBtn.addEventListener('click', startNewSession);
  backMenuBtn.addEventListener('click', () => {
    gameoverScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    gameState = 'menu';
    fetchLeaderboard(startLbEl);
  });

  // Tải bảng xếp hạng ngay khi mở game
  fetchLeaderboard(startLbEl);

  // ==================== ÂM THANH & ĐIỀU KHIỂN ====================
  function updateSoundButton() {
    const muted = Audio.isMuted();
    soundBtn.textContent = muted ? '🔇 Tắt tiếng' : '🔊 Âm thanh';
    soundBtn.classList.toggle('muted', muted);
  }

  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    Audio.unlock();
    Audio.toggleMute();
    updateSoundButton();
  });

  const keys = {};
  const mouse = { x: viewW / 2, y: viewH / 2, down: false };

  window.addEventListener('keydown', (e) => {
    if (gameState !== 'playing') return;
    Audio.unlock();
    const code = e.code;
    keys[code] = true;

    if (code === 'KeyF' || code === 'KeyE') {
      toggleVehicle();
    } else if (code === 'Digit1') {
      player.weaponIndex = 0;
    } else if (code === 'Digit2') {
      player.weaponIndex = 1;
    } else if (code === 'Digit3') {
      player.weaponIndex = 2;
    } else if (code === 'KeyM') {
      Audio.toggleMute();
      updateSoundButton();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (gameState !== 'playing') return;
    Audio.unlock();
    if (e.button === 0) mouse.down = true;
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function getControls() {
    return {
      up: keys['KeyW'] || keys['ArrowUp'],
      down: keys['KeyS'] || keys['ArrowDown'],
      left: keys['KeyA'] || keys['ArrowLeft'],
      right: keys['KeyD'] || keys['ArrowRight'],
      space: keys['Space']
    };
  }

  function findNearestCar(maxDist = 82) {
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      const d = Math.hypot(c.x - player.x, c.y - player.y);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  function toggleVehicle() {
    if (player.vehicle) {
      const car = player.vehicle;
      const sideOffsets = [
        { dx: -Math.sin(car.angle) * 34, dy: Math.cos(car.angle) * 34 },
        { dx: Math.sin(car.angle) * 34, dy: -Math.cos(car.angle) * 34 },
        { dx: -Math.cos(car.angle) * 40, dy: -Math.sin(car.angle) * 40 }
      ];
      let exitX = car.x;
      let exitY = car.y;
      for (const off of sideOffsets) {
        if (!Map.pointInSolid(car.x + off.dx, car.y + off.dy, player.radius + 2)) {
          exitX = car.x + off.dx;
          exitY = car.y + off.dy;
          break;
        }
      }
      car.driver = null;
      player.vehicle = null;
      player.x = exitX;
      player.y = exitY;
      player.vx = 0;
      player.vy = 0;
    } else {
      const nearest = findNearestCar(84);
      if (nearest) {
        nearest.driver = player;
        player.vehicle = nearest;
        player.x = nearest.x;
        player.y = nearest.y;
      }
    }
  }

  function fireWeapon() {
    const w = Ent.WEAPONS[player.weaponIndex];
    player.fireCooldown = w.fireRate;
    player.muzzleTimer = 0.055;
    addShake(w.shake);
    Audio.playGunshot(w.id);
    AI.alertNearbyNpcs(player.x, player.y, 340);

    const muzzleX = player.x + Math.cos(player.angle) * 20;
    const muzzleY = player.y + Math.sin(player.angle) * 20;

    for (let p = 0; p < w.pellets; p++) {
      const ang = player.angle + (Math.random() - 0.5) * w.spread;
      bullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * w.speed,
        vy: Math.sin(ang) * w.speed,
        life: 0.9,
        damage: w.damage,
        color: w.color
      });
    }
    Ent.spawnParticles(particles, muzzleX, muzzleY, 4, w.color, 60, 180, 0.08, 0.16, 2.2);
  }

  // ==================== UPDATE & RENDER ====================
  function update(dt, timeSec) {
    if (gameState !== 'playing') {
      // Camera lướt nhẹ ngắm thành phố Vice City & bãi biển khi đang ở màn hình Start
      const panX = 1650 + Math.cos(timeSec * 0.22) * 520 - viewW / 2;
      const panY = 1150 + Math.sin(timeSec * 0.18) * 380 - viewH / 2;
      cam.x = Math.max(0, Math.min(Map.WORLD_W - viewW, panX));
      cam.y = Math.max(0, Math.min(Map.WORLD_H - viewH, panY));
      return;
    }

    const controls = getControls();

    // 1. Nhân vật hoặc xe đang lái
    if (player.vehicle) {
      player.x = player.vehicle.x;
      player.y = player.vehicle.y;
      player.angle = player.vehicle.angle;
    } else {
      let mx = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
      let my = (controls.down ? 1 : 0) - (controls.up ? 1 : 0);
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len;
        my /= len;
        player.x += mx * player.speed * dt;
        player.y += my * player.speed * dt;
        player.walkCycle += dt * 13;
      }
      Map.resolveCircleCollision(player, player.radius, 0);

      const worldMouseX = mouse.x + cam.x;
      const worldMouseY = mouse.y + cam.y;
      player.angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);

      if (player.fireCooldown > 0) player.fireCooldown -= dt;
      if (player.muzzleTimer > 0) player.muzzleTimer -= dt;
      if (mouse.down && player.fireCooldown <= 0) {
        fireWeapon();
      }
    }

    // 2. Vật lý xe thể thao
    for (let i = 0; i < cars.length; i++) {
      Ent.updateCarPhysics(cars[i], controls, dt, Map, particles, skidMarks, addShake);
    }
    Ent.resolveCarToCarCollisions(cars, particles);

    // 3. Vật thể đường phố
    Map.updateProps(dt);

    // 4. Đạn người chơi
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      if (b.life <= 0 || Map.pointInSolid(b.x, b.y, 2)) {
        Ent.spawnParticles(particles, b.x, b.y, 6, b.color, 50, 200, 0.1, 0.25, 2.5);
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let cIdx = 0; cIdx < cars.length; cIdx++) {
        const car = cars[cIdx];
        if (car === player.vehicle) continue;
        if (Math.hypot(b.x - car.x, b.y - car.y) < car.radius) {
          Ent.spawnParticles(particles, b.x, b.y, 8, '#ffe66d', 70, 220, 0.12, 0.28, 2.5);
          car.vx += b.vx * 0.02;
          car.vy += b.vy * 0.02;
          hit = true;
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    }

    // 5. AI Cảnh sát, NPC, Nhiệm vụ & Âm thanh
    AI.update(dt, player, cars, bullets, particles, addShake, timeSec);

    if (player.hp <= 0) {
      triggerGameOver();
      return;
    }

    // 6. Hạt & vệt bánh xe
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.15, dt);
      p.vy *= Math.pow(0.15, dt);
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = skidMarks.length - 1; i >= 0; i--) {
      skidMarks[i].life -= dt;
      if (skidMarks[i].life <= 0) skidMarks.splice(i, 1);
    }

    // 7. Camera mượt
    let lookX = 0;
    let lookY = 0;
    if (player.vehicle) {
      lookX = player.vehicle.vx * 0.22;
      lookY = player.vehicle.vy * 0.22;
    }
    const targetX = player.x + lookX - viewW / 2;
    const targetY = player.y + lookY - viewH / 2;
    const smooth = 1 - Math.exp(-8 * dt);
    cam.x += (targetX - cam.x) * smooth;
    cam.y += (targetY - cam.y) * smooth;

    cam.x = Math.max(0, Math.min(Map.WORLD_W - viewW, cam.x));
    cam.y = Math.max(0, Math.min(Map.WORLD_H - viewH, cam.y));

    if (cam.shake > 0) {
      cam.shake = Math.max(0, cam.shake - dt * 28);
    }

    updateHUD(timeSec);
  }

  function updateHUD(timeSec) {
    hpFill.style.width = `${(player.hp / player.maxHp) * 100}%`;
    armorFill.style.width = `${(player.armor / player.maxArmor) * 100}%`;
    cashEl.textContent = `$${player.cash.toLocaleString()}`;

    const w = Ent.WEAPONS[player.weaponIndex];
    weaponEl.textContent = `[${w.id}] ${w.name}`;

    const flash = Math.floor(timeSec * 6) % 2 === 0;
    wantedBar.classList.toggle('alert', player.wanted > 0 && flash);
    for (let i = 0; i < wantedStars.length; i++) {
      wantedStars[i].classList.toggle('active', i < player.wanted);
    }

    const banner = AI.getMissionBanner();
    if (banner) {
      missionBannerEl.style.display = 'block';
      missionBannerEl.textContent = banner;
    } else {
      missionBannerEl.style.display = 'none';
    }

    const toast = AI.getToast();
    if (toast.timer > 0) {
      toastEl.style.opacity = '1';
      toastEl.style.borderColor = toast.color;
      toastEl.style.color = toast.color;
      toastEl.textContent = toast.text;
    } else {
      toastEl.style.opacity = '0';
    }

    if (player.vehicle) {
      const kmh = Math.round(Math.hypot(player.vehicle.vx, player.vehicle.vy) * 0.34);
      speedEl.style.display = 'block';
      speedEl.innerHTML = `<span class="car-name">${player.vehicle.name}</span> <span class="kmh">${kmh} KM/H</span> ${
        player.vehicle.isDrifting ? '<span class="drift-tag">DRIFT!</span>' : ''
      }`;
      promptEl.textContent = 'Nhấn [F] hoặc [E] để xuống xe  •  Giữ [SPACE] để Drift';
      promptEl.style.opacity = '0.9';
    } else {
      speedEl.style.display = 'none';
      const near = findNearestCar(84);
      if (near) {
        promptEl.textContent = `Nhấn [F] hoặc [E] để lái ${near.name}`;
        promptEl.style.opacity = '1';
      } else {
        promptEl.style.opacity = '0';
      }
    }
  }

  function drawMiniMap(timeSec) {
    if (gameState !== 'playing') return;

    const mmW = 192;
    const mmH = 144;
    const pad = 18;
    const x0 = viewW - mmW - pad;
    const y0 = 56;
    const sx = mmW / Map.WORLD_W;
    const sy = mmH / Map.WORLD_H;

    ctx.save();
    ctx.fillStyle = 'rgba(13, 6, 28, 0.85)';
    ctx.strokeStyle = player.wanted > 0 && Math.floor(timeSec * 6) % 2 === 0 ? '#ff1744' : '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x0, y0, mmW, mmH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(x0 + 1, y0 + 1, mmW - 2, mmH - 2, 9);
    ctx.clip();

    ctx.fillStyle = '#e8b365';
    ctx.fillRect(x0 + Map.BEACH_X * sx, y0, (Map.WATER_X - Map.BEACH_X) * sx, mmH);
    ctx.fillStyle = '#0088b8';
    ctx.fillRect(x0 + Map.WATER_X * sx, y0, (Map.WORLD_W - Map.WATER_X) * sx, mmH);

    ctx.fillStyle = '#3a3552';
    for (const rx of Map.VERTICAL_ROADS) {
      ctx.fillRect(x0 + (rx - Map.ROAD_W / 2) * sx, y0, Map.ROAD_W * sx, mmH);
    }
    for (const ry of Map.HORIZONTAL_ROADS) {
      ctx.fillRect(x0, y0 + (ry - Map.ROAD_W / 2) * sy, Map.BEACH_X * sx, Map.ROAD_W * sy);
    }

    ctx.fillStyle = 'rgba(255, 42, 133, 0.42)';
    for (let i = 0; i < Map.buildings.length; i++) {
      const b = Map.buildings[i];
      ctx.fillRect(x0 + b.x * sx, y0 + b.y * sy, b.w * sx, b.h * sy);
    }

    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      ctx.fillStyle = c === player.vehicle ? '#ffffff' : c.color;
      ctx.fillRect(x0 + c.x * sx - 2, y0 + c.y * sy - 2, 4, 4);
    }

    AI.drawOnMiniMap(ctx, x0, y0, sx, sy, timeSec);

    const px = x0 + player.x * sx;
    const py = y0 + player.y * sy;
    ctx.translate(px, py);
    ctx.rotate(player.angle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function render(timeSec) {
    ctx.clearRect(0, 0, viewW, viewH);

    const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 2 : 0;
    const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake * 2 : 0;

    ctx.save();
    ctx.translate(-Math.round(cam.x + shakeX), -Math.round(cam.y + shakeY));

    Map.drawGround(ctx, cam, viewW, viewH, timeSec);

    for (let i = 0; i < skidMarks.length; i++) {
      const s = skidMarks[i];
      ctx.fillStyle = `rgba(12, 8, 18, ${Math.min(0.45, s.life * 0.12)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    Map.drawProps(ctx);
    AI.drawWorldOverlay(ctx, timeSec);

    for (let i = 0; i < cars.length; i++) {
      Ent.drawCar(ctx, cars[i]);
    }

    if (gameState === 'playing') {
      Ent.drawPlayer(ctx, player);
    }

    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      ctx.save();
      ctx.strokeStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.022, b.y - b.vy * 0.022);
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    Map.drawBuildingsAndCanopy(ctx, cam, viewW, viewH, timeSec);

    ctx.restore();

    drawMiniMap(timeSec);
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const timeSec = now * 0.001;
    update(dt, timeSec);
    render(timeSec);

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
