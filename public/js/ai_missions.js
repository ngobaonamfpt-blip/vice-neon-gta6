// NPCs, Civilian Traffic, Vice PD Police AI (1-5 Stars) & Mini-Missions
window.ViceAI = (() => {
  const Map = window.ViceMap;
  const Ent = window.ViceEntities;
  const Audio = window.ViceAudio;

  const NPC_COLORS = ['#ff7eb6', '#7df9ff', '#ffd166', '#80ffdb', '#e0aaff', '#ff9f1c', '#ffffff'];

  const npcs = [];
  const policeCars = [];
  const enemyBullets = [];
  const pickups = []; // Tiền rơi ra từ NPC/cảnh sát

  // Trạng thái Truy nã
  const wantedState = {
    heat: 0, // 0..100 -> 0..5 sao
    stars: 0,
    cooldownTimer: 0,
    spawnTimer: 0
  };

  // 3 Điểm nhận Nhiệm vụ nhanh cố định trên bản đồ Vice City
  const missionTriggers = [
    {
      id: 'race',
      name: 'NEON STREET RACE',
      desc: 'Đua qua 5 checkpoint tính giờ',
      reward: 1500,
      x: 920,
      y: 1460,
      color: '#00f0ff'
    },
    {
      id: 'delivery',
      name: 'HOTWIRE DELIVERY',
      desc: 'Lái xe bất kỳ giao tới Bãi biển Vice',
      reward: 1200,
      x: 1580,
      y: 260,
      color: '#ff8a00'
    },
    {
      id: 'survival',
      name: 'VICE PD SURVIVAL',
      desc: 'Sinh tồn 45 giây ở mức Truy nã 3★',
      reward: 2500,
      x: 2240,
      y: 1460,
      color: '#ff2a85'
    }
  ];

  let activeMission = null;
  let missionBannerText = '';
  let missionToast = { text: '', color: '#05ffa1', timer: 0 };

  function showToast(text, color = '#05ffa1', duration = 3.2) {
    missionToast.text = text;
    missionToast.color = color;
    missionToast.timer = duration;
  }

  function addWantedHeat(amount) {
    wantedState.heat = Math.min(100, wantedState.heat + amount);
    wantedState.cooldownTimer = 16; // Cần né cảnh sát 16s để hạ sao
    updateStarCount();
  }

  function setWantedStars(stars) {
    const thresholds = [0, 12, 30, 52, 74, 92];
    wantedState.heat = Math.max(wantedState.heat, thresholds[Math.min(5, stars)]);
    wantedState.cooldownTimer = 18;
    updateStarCount();
  }

  function clearWanted() {
    wantedState.heat = 0;
    wantedState.stars = 0;
    wantedState.cooldownTimer = 0;
  }

  function updateStarCount() {
    const h = wantedState.heat;
    if (h >= 90) wantedState.stars = 5;
    else if (h >= 70) wantedState.stars = 4;
    else if (h >= 48) wantedState.stars = 3;
    else if (h >= 25) wantedState.stars = 2;
    else if (h >= 8) wantedState.stars = 1;
    else wantedState.stars = 0;
  }

  // Khởi tạo NPC đi bộ quanh vỉa hè & bãi biển
  function spawnSingleNpc(avoidX = -9999, avoidY = -9999) {
    for (let tries = 0; tries < 25; tries++) {
      const onBeach = Math.random() < 0.25;
      let x, y;
      if (onBeach) {
        x = Map.BEACH_X + 35 + Math.random() * (Map.WATER_X - Map.BEACH_X - 80);
        y = 120 + Math.random() * (Map.WORLD_H - 240);
      } else {
        const roadX = Map.VERTICAL_ROADS[Math.floor(Math.random() * Map.VERTICAL_ROADS.length)];
        const side = Math.random() > 0.5 ? 1 : -1;
        x = roadX + side * (Map.ROAD_W / 2 + 12 + Math.random() * 10);
        y = 100 + Math.random() * (Map.WORLD_H - 200);
      }
      if (Math.hypot(x - avoidX, y - avoidY) < 420) continue;
      if (!Map.pointInSolid(x, y, 14)) {
        return {
          x,
          y,
          vx: 0,
          vy: 0,
          angle: Math.random() * Math.PI * 2,
          radius: 11,
          hp: 45,
          speed: 55 + Math.random() * 25,
          color: NPC_COLORS[Math.floor(Math.random() * NPC_COLORS.length)],
          hair: Math.random() > 0.5 ? '#2b133d' : '#d4a373',
          wanderTimer: 1 + Math.random() * 3,
          panicTimer: 0,
          walkCycle: Math.random() * 6
        };
      }
    }
    return null;
  }

  function initNpcs() {
    npcs.length = 0;
    for (let i = 0; i < 28; i++) {
      const n = spawnSingleNpc(920, 860);
      if (n) npcs.push(n);
    }
  }

  function spawnPoliceCar(player) {
    // Spawn trên đường phố cách người chơi 700..1050px
    for (let tries = 0; tries < 20; tries++) {
      const useVert = Math.random() > 0.5;
      let x, y, angle;
      if (useVert) {
        x = Map.VERTICAL_ROADS[Math.floor(Math.random() * Map.VERTICAL_ROADS.length)];
        y = player.y + (Math.random() > 0.5 ? 1 : -1) * (680 + Math.random() * 320);
        y = Math.max(120, Math.min(Map.WORLD_H - 120, y));
        angle = y < player.y ? Math.PI / 2 : -Math.PI / 2;
      } else {
        y = Map.HORIZONTAL_ROADS[Math.floor(Math.random() * Map.HORIZONTAL_ROADS.length)];
        x = player.x + (Math.random() > 0.5 ? 1 : -1) * (680 + Math.random() * 320);
        x = Math.max(120, Math.min(Map.BEACH_X - 100, x));
        angle = x < player.x ? 0 : Math.PI;
      }
      const d = Math.hypot(x - player.x, y - player.y);
      if (d > 580 && !Map.pointInSolid(x, y, 28)) {
        const starBoost = wantedState.stars * 28;
        policeCars.push({
          name: 'Vice PD Cruiser',
          x,
          y,
          vx: 0,
          vy: 0,
          angle,
          w: 56,
          h: 28,
          radius: 22,
          hp: 110 + wantedState.stars * 20,
          maxHp: 110 + wantedState.stars * 20,
          maxSpeed: 330 + starBoost,
          accel: 460 + starBoost,
          fireCooldown: 1.0 + Math.random(),
          stuckTimer: 0
        });
        return;
      }
    }
  }

  function explodePoliceCar(cop, particles, addShake, player) {
    Audio.playExplosion();
    addShake(14);
    Ent.spawnParticles(particles, cop.x, cop.y, 28, '#ff8a00', 80, 320, 0.3, 0.75, 5.5);
    Ent.spawnParticles(particles, cop.x, cop.y, 18, '#ff2a85', 60, 260, 0.25, 0.65, 4);
    Ent.spawnParticles(particles, cop.x, cop.y, 14, '#ffe66d', 40, 180, 0.2, 0.5, 3);
    pickups.push({ x: cop.x, y: cop.y, amount: 150, life: 25 });
    player.copsBusted = (player.copsBusted || 0) + 1;
    addWantedHeat(16);

    // Gây sát thương nổ nhẹ nếu người chơi đứng quá sát
    const dist = Math.hypot(player.x - cop.x, player.y - cop.y);
    if (dist < 110) {
      damagePlayer(player, 24);
    }
  }

  function damagePlayer(player, amount) {
    if (player.armor > 0) {
      const absorbed = Math.min(player.armor, amount * 0.75);
      player.armor -= absorbed;
      player.hp -= amount - absorbed;
    } else {
      player.hp -= amount;
    }
    if (player.hp < 0) player.hp = 0;
  }

  function startMission(trigger, player) {
    Audio.playMissionStart();
    if (trigger.id === 'race') {
      const checkpoints = [
        { x: 1580, y: 1460 },
        { x: 2240, y: 1460 },
        { x: 2240, y: 860 },
        { x: 1580, y: 260 },
        { x: 920, y: 860 }
      ];
      activeMission = {
        id: 'race',
        name: trigger.name,
        reward: trigger.reward,
        color: trigger.color,
        checkpoints,
        current: 0,
        timer: 48
      };
      showToast('🏁 BẮT ĐẦU ĐUA XE! Vượt 5 checkpoint trong 48s!', '#00f0ff');
    } else if (trigger.id === 'delivery') {
      activeMission = {
        id: 'delivery',
        name: trigger.name,
        reward: trigger.reward,
        color: trigger.color,
        target: { x: 2560, y: 1960 },
        timer: 38
      };
      addWantedHeat(14);
      showToast('🚗 GIAO XE KHẨN! Lái xe bất kỳ tới Bãi biển phía Nam!', '#ff8a00');
    } else if (trigger.id === 'survival') {
      activeMission = {
        id: 'survival',
        name: trigger.name,
        reward: trigger.reward,
        color: trigger.color,
        timer: 45
      };
      setWantedStars(3);
      showToast('🔥 SINH TỒN VICE PD! Sống sót 45 giây để nhận $2,500!', '#ff2a85');
    }
  }

  function completeMission(player) {
    Audio.playMissionComplete();
    player.cash += activeMission.reward;
    player.missionsDone = (player.missionsDone || 0) + 1;
    if (activeMission.id === 'survival') {
      clearWanted();
      policeCars.length = 0;
    }
    showToast(`✅ HOÀN THÀNH ${activeMission.name}! +$${activeMission.reward.toLocaleString()}`, '#05ffa1', 4);
    activeMission = null;
    missionBannerText = '';
  }

  function failMission(reason) {
    Audio.playFail();
    showToast(`❌ THẤT BẠI: ${reason}`, '#ff2a55', 3.5);
    activeMission = null;
    missionBannerText = '';
  }

  function alertNearbyNpcs(x, y, radius = 320) {
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (Math.hypot(n.x - x, n.y - y) < radius) {
        n.panicTimer = 4.5;
        n.angle = Math.atan2(n.y - y, n.x - x);
      }
    }
  }

  function update(dt, player, cars, bullets, particles, addShake, timeSec) {
    if (missionToast.timer > 0) missionToast.timer -= dt;

    // 1. Cập nhật NPC đi bộ
    for (let i = npcs.length - 1; i >= 0; i--) {
      const n = npcs[i];
      if (n.panicTimer > 0) {
        n.panicTimer -= dt;
        const fleeAngle = Math.atan2(n.y - player.y, n.x - player.x);
        n.angle = fleeAngle;
        n.x += Math.cos(n.angle) * n.speed * 1.9 * dt;
        n.y += Math.sin(n.angle) * n.speed * 1.9 * dt;
        n.walkCycle += dt * 16;
      } else {
        n.wanderTimer -= dt;
        if (n.wanderTimer <= 0) {
          n.angle += (Math.random() - 0.5) * 1.8;
          n.wanderTimer = 1.5 + Math.random() * 3;
        }
        n.x += Math.cos(n.angle) * n.speed * dt;
        n.y += Math.sin(n.angle) * n.speed * dt;
        n.walkCycle += dt * 8;
      }

      if (Map.resolveCircleCollision(n, n.radius, 0)) {
        n.angle += Math.PI * 0.75;
      }

      // Kiểm tra bị xe người chơi tông trúng
      let killed = false;
      if (player.vehicle) {
        const c = player.vehicle;
        const speed = Math.hypot(c.vx, c.vy);
        if (speed > 110 && Math.hypot(n.x - c.x, n.y - c.y) < c.radius + n.radius) {
          killed = true;
          Audio.playImpact(0.7);
          addShake(4);
        }
      }

      // Kiểm tra trúng đạn của người chơi
      if (!killed) {
        for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
          const b = bullets[bIdx];
          if (Math.hypot(b.x - n.x, b.y - n.y) < n.radius + 4) {
            n.hp -= b.damage;
            n.panicTimer = 5;
            Ent.spawnParticles(particles, b.x, b.y, 5, '#ff2a55', 40, 140, 0.12, 0.25, 2.5);
            bullets.splice(bIdx, 1);
            if (n.hp <= 0) {
              killed = true;
              break;
            }
          }
        }
      }

      if (killed) {
        Ent.spawnParticles(particles, n.x, n.y, 12, '#ff2a55', 50, 180, 0.2, 0.45, 3);
        pickups.push({ x: n.x, y: n.y, amount: 30 + Math.floor(Math.random() * 40), life: 20 });
        addWantedHeat(13);
        alertNearbyNpcs(n.x, n.y, 380);
        npcs.splice(i, 1);
      }
    }

    // Duy trì dân số NPC quanh thành phố
    if (npcs.length < 26 && Math.random() < dt * 2) {
      const fresh = spawnSingleNpc(player.x, player.y);
      if (fresh) npcs.push(fresh);
    }

    // 2. Hệ thống Truy nã & Spawn xe Cảnh sát
    const targetCops = wantedState.stars;
    if (wantedState.stars > 0) {
      wantedState.spawnTimer -= dt;
      if (policeCars.length < targetCops && wantedState.spawnTimer <= 0) {
        spawnPoliceCar(player);
        wantedState.spawnTimer = 2.8;
      }

      // Nếu không có cảnh sát nào trong tầm nhìn 520px, bắt đầu hạ nhiệt truy nã
      const copNearby = policeCars.some((c) => Math.hypot(c.x - player.x, c.y - player.y) < 540);
      if (!copNearby && (!activeMission || activeMission.id !== 'survival')) {
        wantedState.cooldownTimer -= dt;
        if (wantedState.cooldownTimer <= 0) {
          wantedState.heat = Math.max(0, wantedState.heat - dt * 10);
          updateStarCount();
        }
      } else {
        wantedState.cooldownTimer = Math.min(16, wantedState.cooldownTimer + dt * 0.5);
      }
    } else if (policeCars.length > 0) {
      // Hết sao truy nã -> xe cảnh sát giải tán dần
      for (let i = policeCars.length - 1; i >= 0; i--) {
        if (Math.hypot(policeCars[i].x - player.x, policeCars[i].y - player.y) > 900) {
          policeCars.splice(i, 1);
        }
      }
    }

    // 3. Cập nhật AI Xe Cảnh sát
    let closestCopDist = 9999;
    for (let i = policeCars.length - 1; i >= 0; i--) {
      const cop = policeCars[i];
      const dx = player.x - cop.x;
      const dy = player.y - cop.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < closestCopDist) closestCopDist = dist;

      // Xoá cảnh sát quá xa để spawn lại gần hướng người chơi chạy
      if (dist > 1450 && wantedState.stars > 0) {
        policeCars.splice(i, 1);
        continue;
      }

      // Tính góc đuổi theo + cảm biến né tòa nhà phía trước
      let desiredAngle = Math.atan2(dy, dx);
      if (wantedState.stars === 0) {
        desiredAngle = Math.atan2(-dy, -dx); // Rời đi khi hết truy nã
      } else {
        const probeDist = 68;
        const fx = cop.x + Math.cos(cop.angle) * probeDist;
        const fy = cop.y + Math.sin(cop.angle) * probeDist;
        if (Map.pointInSolid(fx, fy, 18)) {
          const leftBlocked = Map.pointInSolid(
            cop.x + Math.cos(cop.angle - 0.65) * probeDist,
            cop.y + Math.sin(cop.angle - 0.65) * probeDist,
            18
          );
          desiredAngle = cop.angle + (leftBlocked ? 1.1 : -1.1);
        }
      }

      // Xoay mượt về góc mục tiêu
      let diff = desiredAngle - cop.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cop.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));

      const thrust = dist < 110 && wantedState.stars > 0 ? cop.accel * 0.55 : cop.accel;
      cop.vx += Math.cos(cop.angle) * thrust * dt;
      cop.vy += Math.sin(cop.angle) * thrust * dt;

      // Ma sát & giới hạn tốc độ
      const spd = Math.hypot(cop.vx, cop.vy);
      if (spd > cop.maxSpeed) {
        cop.vx = (cop.vx / spd) * cop.maxSpeed;
        cop.vy = (cop.vy / spd) * cop.maxSpeed;
      }
      cop.vx *= Math.pow(0.45, dt);
      cop.vy *= Math.pow(0.45, dt);

      cop.x += cop.vx * dt;
      cop.y += cop.vy * dt;

      if (Map.resolveCircleCollision(cop, cop.radius, 0.45)) {
        cop.angle += 0.6;
      }

      // Va chạm với xe người chơi hoặc người chơi đi bộ
      if (player.vehicle) {
        const pCar = player.vehicle;
        const cdx = pCar.x - cop.x;
        const cdy = pCar.y - cop.y;
        const minD = pCar.radius + cop.radius;
        const dSq = cdx * cdx + cdy * cdy;
        if (dSq < minD * minD && dSq > 0.01) {
          const d = Math.sqrt(dSq);
          const nx = cdx / d;
          const ny = cdy / d;
          const overlap = (minD - d) * 0.55;
          pCar.x += nx * overlap;
          pCar.y += ny * overlap;
          cop.x -= nx * overlap;
          cop.y -= ny * overlap;

          const relSpd = Math.hypot(pCar.vx - cop.vx, pCar.vy - cop.vy);
          pCar.vx += nx * 120;
          pCar.vy += ny * 120;
          cop.vx -= nx * 140;
          cop.vy -= ny * 140;

          if (relSpd > 140) {
            cop.hp -= relSpd * 0.08;
            damagePlayer(player, 4);
            Audio.playImpact(0.6);
            addShake(5);
            Ent.spawnParticles(particles, (pCar.x + cop.x) / 2, (pCar.y + cop.y) / 2, 8, '#00f0ff', 60, 200, 0.12, 0.3, 3);
          }
        }
      } else if (dist < cop.radius + player.radius + 2 && spd > 90) {
        damagePlayer(player, 14);
        player.x += (dx / dist) * 28;
        player.y += (dy / dist) * 28;
        Audio.playImpact(0.8);
        addShake(7);
      }

      // Cảnh sát nổ súng khi ở mức 2★ trở lên và trong tầm bắn
      if (wantedState.stars >= 2 && dist < 390) {
        cop.fireCooldown -= dt;
        if (cop.fireCooldown <= 0) {
          cop.fireCooldown = Math.max(0.55, 1.55 - wantedState.stars * 0.2);
          const aim = Math.atan2(player.y - cop.y, player.x - cop.x) + (Math.random() - 0.5) * 0.16;
          enemyBullets.push({
            x: cop.x + Math.cos(aim) * 22,
            y: cop.y + Math.sin(aim) * 22,
            vx: Math.cos(aim) * 620,
            vy: Math.sin(aim) * 620,
            life: 0.9,
            damage: 7 + wantedState.stars * 1.5
          });
          Audio.playGunshot('cop');
        }
      }

      // Đạn người chơi bắn trúng xe cảnh sát
      for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
        const b = bullets[bIdx];
        if (Math.hypot(b.x - cop.x, b.y - cop.y) < cop.radius + 4) {
          cop.hp -= b.damage;
          addWantedHeat(2.5);
          Ent.spawnParticles(particles, b.x, b.y, 7, '#ffe66d', 60, 210, 0.12, 0.28, 2.5);
          bullets.splice(bIdx, 1);
          if (cop.hp <= 0) break;
        }
      }

      // Khói đen khi xe cảnh sát gần nổ
      if (cop.hp < cop.maxHp * 0.4 && Math.random() < 0.35) {
        Ent.spawnParticles(particles, cop.x, cop.y, 1, 'rgba(60, 50, 70, 0.7)', 10, 40, 0.25, 0.55, 5);
      }

      if (cop.hp <= 0) {
        explodePoliceCar(cop, particles, addShake, player);
        policeCars.splice(i, 1);
      }
    }

    // 4. Đạn của cảnh sát
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      eb.life -= dt;

      if (eb.life <= 0 || Map.pointInSolid(eb.x, eb.y, 2)) {
        enemyBullets.splice(i, 1);
        continue;
      }

      const hitRadius = player.vehicle ? player.vehicle.radius : player.radius + 3;
      if (Math.hypot(eb.x - player.x, eb.y - player.y) < hitRadius) {
        damagePlayer(player, player.vehicle ? eb.damage * 0.5 : eb.damage);
        Ent.spawnParticles(particles, eb.x, eb.y, 6, '#ff2a55', 50, 170, 0.1, 0.24, 2.5);
        addShake(3);
        enemyBullets.splice(i, 1);
      }
    }

    // 5. Nhặt tiền rơi (Pickups)
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        pickups.splice(i, 1);
        continue;
      }
      const grabR = player.vehicle ? 46 : 32;
      if (Math.hypot(player.x - p.x, player.y - p.y) < grabR) {
        player.cash += p.amount;
        Audio.playCash();
        Ent.spawnParticles(particles, p.x, p.y, 8, '#05ffa1', 40, 120, 0.18, 0.4, 3);
        pickups.splice(i, 1);
      }
    }

    // 6. Hệ thống Nhiệm vụ nhanh (Mini-missions)
    if (!activeMission) {
      missionBannerText = '';
      for (let i = 0; i < missionTriggers.length; i++) {
        const trig = missionTriggers[i];
        if (Math.hypot(player.x - trig.x, player.y - trig.y) < 42) {
          startMission(trig, player);
          break;
        }
      }
    } else {
      activeMission.timer -= dt;
      if (activeMission.id === 'race') {
        const cp = activeMission.checkpoints[activeMission.current];
        missionBannerText = `🏁 ${activeMission.name}  •  Checkpoint ${activeMission.current + 1}/${activeMission.checkpoints.length}  •  ${Math.ceil(activeMission.timer)}s`;
        if (Math.hypot(player.x - cp.x, player.y - cp.y) < 62) {
          Audio.playCash();
          activeMission.current++;
          if (activeMission.current >= activeMission.checkpoints.length) {
            completeMission(player);
          }
        } else if (activeMission.timer <= 0) {
          failMission('Hết thời gian đua xe!');
        }
      } else if (activeMission.id === 'delivery') {
        const t = activeMission.target;
        missionBannerText = `🚗 ${activeMission.name}  •  ${player.vehicle ? 'Lái tới điểm hẹn màu cam!' : 'Hãy lên 1 chiếc xe!'}  •  ${Math.ceil(activeMission.timer)}s`;
        if (player.vehicle && Math.hypot(player.x - t.x, player.y - t.y) < 68) {
          completeMission(player);
        } else if (activeMission.timer <= 0) {
          failMission('Hết giờ giao xe!');
        }
      } else if (activeMission.id === 'survival') {
        missionBannerText = `🔥 ${activeMission.name}  •  Sống sót còn ${Math.ceil(activeMission.timer)}s  •  Thưởng $${activeMission.reward}`;
        if (activeMission.timer <= 0) {
          completeMission(player);
        }
      }
    }

    // Cập nhật mức độ gần của còi cảnh sát cho Web Audio
    const policeProximity = wantedState.stars > 0 && closestCopDist < 950 ? Math.max(0, 1 - closestCopDist / 950) : 0;
    const drivingSpeed = player.vehicle ? Math.hypot(player.vehicle.vx, player.vehicle.vy) : null;
    const isDrifting = !!(player.vehicle && player.vehicle.isDrifting);
    Audio.updateLoops(timeSec, drivingSpeed, isDrifting, policeProximity);

    // Đồng bộ số sao vào player để HUD đọc
    player.wanted = wantedState.stars;
  }

  function drawWorldOverlay(ctx, timeSec) {
    // 1. Vẽ vòng sáng nhận nhiệm vụ (khi chưa có nhiệm vụ đang chạy)
    if (!activeMission) {
      for (let i = 0; i < missionTriggers.length; i++) {
        const t = missionTriggers[i];
        const pulse = 32 + Math.sin(timeSec * 5 + i) * 5;
        ctx.save();
        ctx.strokeStyle = t.color;
        ctx.fillStyle = `${t.color}24`;
        ctx.shadowColor = t.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(t.x, t.y, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(t.name, t.x, t.y - pulse - 10);
        ctx.restore();
      }
    } else if (activeMission.id === 'race' || activeMission.id === 'delivery') {
      const target = activeMission.id === 'race' ? activeMission.checkpoints[activeMission.current] : activeMission.target;
      const pulse = 42 + Math.sin(timeSec * 7) * 7;
      ctx.save();
      ctx.strokeStyle = activeMission.color;
      ctx.fillStyle = `${activeMission.color}30`;
      ctx.shadowColor = activeMission.color;
      ctx.shadowBlur = 22;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Vẽ tiền rơi (Pickups)
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      const bob = Math.sin(timeSec * 6 + i) * 3;
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.fillStyle = '#05ffa1';
      ctx.shadowColor = '#05ffa1';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(-9, -6, 18, 12, 3);
      ctx.fill();
      ctx.fillStyle = '#092418';
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 0.5);
      ctx.restore();
    }

    // 3. Vẽ NPC đi bộ
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(n.angle);

      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(2, 3, n.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f2c19b';
      ctx.beginPath();
      ctx.arc(1, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = n.hair;
      ctx.beginPath();
      ctx.arc(-1, 0, 5.2, Math.PI * 0.55, Math.PI * 1.45);
      ctx.fill();
      ctx.restore();
    }

    // 4. Vẽ Xe Cảnh sát Vice PD + Đèn chớp xanh/đỏ
    const sirenFlash = Math.floor(timeSec * 9) % 2 === 0;
    for (let i = 0; i < policeCars.length; i++) {
      const c = policeCars[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);

      const hw = c.w / 2;
      const hh = c.h / 2;

      // Ánh sáng xanh/đỏ tỏa ra mặt đường
      if (wantedState.stars > 0) {
        ctx.save();
        ctx.fillStyle = sirenFlash ? 'rgba(255, 23, 68, 0.22)' : 'rgba(0, 176, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Thân xe trắng-đen Vice PD
      ctx.fillStyle = '#121524';
      ctx.beginPath();
      ctx.roundRect(-hw, -hh, c.w, c.h, 7);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-hw + 14, -hh + 1, c.w - 28, c.h - 2);

      // Kính & nóc
      ctx.fillStyle = '#10182b';
      ctx.beginPath();
      ctx.roundRect(-hw + 12, -hh + 4, c.w - 24, c.h - 8, 4);
      ctx.fill();

      // Thanh đèn còi xanh / đỏ trên nóc
      ctx.fillStyle = sirenFlash ? '#ff1744' : '#550011';
      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = sirenFlash ? 14 : 0;
      ctx.fillRect(-4, -9, 6, 8);

      ctx.fillStyle = !sirenFlash ? '#00b0ff' : '#002255';
      ctx.shadowColor = '#00b0ff';
      ctx.shadowBlur = !sirenFlash ? 14 : 0;
      ctx.fillRect(-4, 1, 6, 8);

      ctx.restore();
    }

    // 5. Đạn cảnh sát (màu đỏ cam)
    for (let i = 0; i < enemyBullets.length; i++) {
      const eb = enemyBullets[i];
      ctx.save();
      ctx.strokeStyle = '#ff2a55';
      ctx.shadowColor = '#ff2a55';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(eb.x, eb.y);
      ctx.lineTo(eb.x - eb.vx * 0.02, eb.y - eb.vy * 0.02);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Vẽ chấm Cảnh sát & Điểm nhiệm vụ lên Mini-map
  function drawOnMiniMap(ctx, x0, y0, sx, sy, timeSec) {
    // Điểm nhiệm vụ
    if (!activeMission) {
      for (let i = 0; i < missionTriggers.length; i++) {
        const t = missionTriggers[i];
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.arc(x0 + t.x * sx, y0 + t.y * sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (activeMission.id === 'race' || activeMission.id === 'delivery') {
      const target = activeMission.id === 'race' ? activeMission.checkpoints[activeMission.current] : activeMission.target;
      const r = 4 + Math.sin(timeSec * 8) * 1.5;
      ctx.fillStyle = activeMission.color;
      ctx.beginPath();
      ctx.arc(x0 + target.x * sx, y0 + target.y * sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chấm cảnh sát nhấp nháy xanh/đỏ
    const flash = Math.floor(timeSec * 8) % 2 === 0;
    ctx.fillStyle = flash ? '#ff1744' : '#00b0ff';
    for (let i = 0; i < policeCars.length; i++) {
      const c = policeCars[i];
      ctx.fillRect(x0 + c.x * sx - 2.5, y0 + c.y * sy - 2.5, 5, 5);
    }
  }

  function resetOnDeath(player) {
    if (activeMission) failMission('Bạn đã bị hạ gục!');
    clearWanted();
    policeCars.length = 0;
    enemyBullets.length = 0;
    if (player.vehicle) {
      player.vehicle.driver = null;
      player.vehicle = null;
    }
    player.hp = player.maxHp;
    player.armor = 50;
    player.x = 920;
    player.y = 860;
    showToast('🏥 WASTED! Hồi sinh tại Ocean View Clinic', '#ff2a85', 3.5);
  }

  function fullReset() {
    activeMission = null;
    missionBannerText = '';
    missionToast.timer = 0;
    clearWanted();
    policeCars.length = 0;
    enemyBullets.length = 0;
    pickups.length = 0;
    initNpcs();
  }

  return {
    initNpcs,
    fullReset,
    alertNearbyNpcs,
    addWantedHeat,
    update,
    drawWorldOverlay,
    drawOnMiniMap,
    resetOnDeath,
    getMissionBanner: () => missionBannerText,
    getToast: () => missionToast
  };
})();
