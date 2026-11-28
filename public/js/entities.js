// Entities: Player, Drift Vehicles, Bullets, Particles & Tire Marks
window.ViceEntities = (() => {
  const WEAPONS = [
    { id: 1, name: '9mm Vice Pistol', fireRate: 0.24, speed: 980, damage: 28, spread: 0.04, pellets: 1, color: '#ffe66d', shake: 3 },
    { id: 2, name: 'Neon Micro-SMG', fireRate: 0.095, speed: 1050, damage: 15, spread: 0.11, pellets: 1, color: '#00f0ff', shake: 2 },
    { id: 3, name: 'Miami Shotgun', fireRate: 0.65, speed: 880, damage: 18, spread: 0.24, pellets: 6, color: '#ff2a85', shake: 8 }
  ];

  const CAR_PRESETS = [
    { name: 'Cheetah Neon', color: '#ff2a85', accent: '#ff9be0', w: 54, h: 28, accel: 620, maxSpeed: 560, turnSpeed: 3.1, driftGrip: 2.2 },
    { name: 'Infernus Cyan', color: '#00e5ff', accent: '#b8faff', w: 56, h: 28, accel: 680, maxSpeed: 620, turnSpeed: 3.2, driftGrip: 2.0 },
    { name: 'Sunset Cruiser', color: '#ff8a00', accent: '#ffe66d', w: 58, h: 30, accel: 520, maxSpeed: 490, turnSpeed: 2.7, driftGrip: 2.5 },
    { name: 'Midnight Muscle', color: '#9d4edd', accent: '#05ffa1', w: 56, h: 29, accel: 590, maxSpeed: 540, turnSpeed: 2.9, driftGrip: 1.9 }
  ];

  function createPlayer(x, y, character = 'Lucia') {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: 13,
      speed: 235,
      hp: 100,
      maxHp: 100,
      armor: 100,
      maxArmor: 100,
      cash: 0,
      copsBusted: 0,
      missionsDone: 0,
      character,
      wanted: 0,
      weaponIndex: 0,
      fireCooldown: 0,
      walkCycle: 0,
      vehicle: null,
      muzzleTimer: 0
    };
  }

  function createCar(x, y, angle, presetIndex) {
    const p = CAR_PRESETS[presetIndex % CAR_PRESETS.length];
    return {
      ...p,
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      radius: 22,
      hp: 160,
      maxHp: 160,
      isDrifting: false,
      braking: false,
      driver: null
    };
  }

  function spawnInitialCars() {
    const cars = [];
    const spawns = [
      [965, 810, 0, 0],
      [880, 910, Math.PI, 1],
      [1625, 840, Math.PI / 2, 2],
      [2285, 920, -Math.PI / 2, 3],
      [295, 1420, 0, 1],
      [1540, 1495, Math.PI, 0],
      [2200, 1500, Math.PI / 2, 2],
      [965, 2020, 0, 3],
      [2285, 320, Math.PI / 2, 0]
    ];
    for (const [x, y, ang, idx] of spawns) {
      cars.push(createCar(x, y, ang, idx));
    }
    return cars;
  }

  function spawnParticles(particles, x, y, count, color, speedMin, speedMax, lifeMin, lifeMax, size = 3) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        maxLife: lifeMax,
        color,
        size: size * (0.7 + Math.random() * 0.6)
      });
    }
  }

  // Vật lý lái xe + Drift
  function updateCarPhysics(car, controls, dt, map, particles, skidMarks, addShake) {
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    const rx = -fy;
    const ry = fx;

    let forwardSpeed = car.vx * fx + car.vy * fy;
    let lateralSpeed = car.vx * rx + car.vy * ry;

    car.braking = false;
    car.isDrifting = false;

    if (car.driver) {
      const throttle = (controls.up ? 1 : 0) - (controls.down ? 1 : 0);
      const steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
      const handbrake = controls.space;

      if (throttle > 0) {
        forwardSpeed += car.accel * dt;
      } else if (throttle < 0) {
        if (forwardSpeed > 25) {
          forwardSpeed -= car.accel * 1.35 * dt;
          car.braking = true;
        } else {
          forwardSpeed -= car.accel * 0.55 * dt;
        }
      } else {
        // Giảm tốc tự nhiên
        forwardSpeed *= Math.pow(0.28, dt);
      }

      if (handbrake) {
        car.braking = true;
        forwardSpeed *= Math.pow(0.45, dt);
      }

      // Giới hạn tốc độ
      forwardSpeed = Math.max(-car.maxSpeed * 0.42, Math.min(car.maxSpeed, forwardSpeed));

      // Xoay vô lăng tỷ lệ với tốc độ
      const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 140);
      if (Math.abs(forwardSpeed) > 12) {
        const dir = forwardSpeed >= 0 ? 1 : -1;
        const turnBoost = handbrake ? 1.38 : 1.0;
        car.angle += steer * car.turnSpeed * turnBoost * speedFactor * dir * dt;
      }

      // Độ bám ngang thấp hơn khi kéo phanh tay => Drift mượt!
      const lateralGrip = handbrake ? car.driftGrip * 0.65 : car.driftGrip * 2.8;
      lateralSpeed *= Math.exp(-lateralGrip * dt);

      if (Math.abs(lateralSpeed) > 65 || (handbrake && Math.abs(forwardSpeed) > 140 && Math.abs(steer) > 0)) {
        car.isDrifting = true;
      }
    } else {
      forwardSpeed *= Math.pow(0.08, dt);
      lateralSpeed *= Math.pow(0.05, dt);
    }

    // Tái hợp vector vận tốc theo hướng mới của xe
    const nfx = Math.cos(car.angle);
    const nfy = Math.sin(car.angle);
    const nrx = -nfy;
    const nry = nfx;

    car.vx = nfx * forwardSpeed + nrx * lateralSpeed;
    car.vy = nfy * forwardSpeed + nry * lateralSpeed;

    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // Vệt bánh xe & khói drift
    if (car.isDrifting) {
      const rearX = car.x - nfx * (car.w * 0.36);
      const rearY = car.y - nfy * (car.w * 0.36);
      const halfTrack = car.h * 0.36;
      skidMarks.push(
        { x: rearX + nrx * halfTrack, y: rearY + nry * halfTrack, life: 4.5 },
        { x: rearX - nrx * halfTrack, y: rearY - nry * halfTrack, life: 4.5 }
      );
      if (skidMarks.length > 360) skidMarks.splice(0, 2);

      if (Math.random() < 0.65) {
        spawnParticles(particles, rearX, rearY, 1, 'rgba(220, 200, 255, 0.55)', 15, 55, 0.25, 0.5, 5);
      }
    }

    // Va chạm tòa nhà & biên bản đồ
    const speedBefore = Math.hypot(car.vx, car.vy);
    if (map.resolveCircleCollision(car, car.radius, 0.35)) {
      if (speedBefore > 180) {
        spawnParticles(particles, car.x, car.y, 10, '#ffe66d', 60, 220, 0.15, 0.35, 3);
        if (car.driver) addShake(Math.min(10, speedBefore * 0.018));
      }
    }

    // Tông văng vật thể đường phố (props)
    for (let i = 0; i < map.props.length; i++) {
      const p = map.props[i];
      const dx = p.x - car.x;
      const dy = p.y - car.y;
      const minD = car.radius + p.radius;
      if (dx * dx + dy * dy < minD * minD) {
        const dist = Math.hypot(dx, dy) || 1;
        const pushSpeed = Math.max(260, speedBefore * 1.45);
        p.vx = (dx / dist) * pushSpeed + car.vx * 0.4;
        p.vy = (dy / dist) * pushSpeed + car.vy * 0.4;
        p.vAngle = (Math.random() - 0.5) * 18;
        spawnParticles(particles, p.x, p.y, 6, '#ff8a00', 40, 150, 0.15, 0.3, 2.5);
      }
    }
  }

  function resolveCarToCarCollisions(cars, particles) {
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i];
        const b = cars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minD = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minD * minD && distSq > 0.001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minD - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relNormal = rvx * nx + rvy * ny;
          if (relNormal < 0) {
            const impulse = -1.3 * relNormal * 0.5;
            a.vx -= impulse * nx;
            a.vy -= impulse * ny;
            b.vx += impulse * nx;
            b.vy += impulse * ny;
            if (Math.abs(relNormal) > 120) {
              spawnParticles(particles, (a.x + b.x) / 2, (a.y + b.y) / 2, 8, '#00f0ff', 50, 180, 0.15, 0.35, 3);
            }
          }
        }
      }
    }
  }

  function drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    const hw = car.w / 2;
    const hh = car.h / 2;

    // Bóng đổ gầm xe + đèn gầm Underglow Neon
    ctx.save();
    ctx.shadowColor = car.color;
    ctx.shadowBlur = car.driver ? 18 : 8;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.roundRect(-hw + 3, -hh + 4, car.w, car.h, 7);
    ctx.fill();
    ctx.restore();

    // Đèn pha phía trước khi có người lái
    if (car.driver) {
      const beamGrad = ctx.createLinearGradient(hw, 0, hw + 130, 0);
      beamGrad.addColorStop(0, 'rgba(255, 248, 210, 0.38)');
      beamGrad.addColorStop(1, 'rgba(255, 248, 210, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(hw, -hh + 3);
      ctx.lineTo(hw + 130, -hh - 26);
      ctx.lineTo(hw + 130, hh + 26);
      ctx.lineTo(hw, hh - 3);
      ctx.closePath();
      ctx.fill();
    }

    // Thân xe
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, car.w, car.h, 7);
    ctx.fill();

    // Sọc thể thao giữa thân
    ctx.fillStyle = car.accent;
    ctx.fillRect(-hw + 4, -3, car.w - 8, 6);

    // Kính chắn gió trước & sau
    ctx.fillStyle = '#120824';
    ctx.beginPath();
    ctx.roundRect(-hw + 11, -hh + 4, car.w - 24, car.h - 8, 4);
    ctx.fill();

    // Nóc xe
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-hw + 16, -hh + 6, car.w - 36, car.h - 12, 3);
    ctx.fill();

    // Đèn pha & Đèn hậu
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(hw - 3, -hh + 3, 3, 6);
    ctx.fillRect(hw - 3, hh - 9, 3, 6);

    ctx.fillStyle = car.braking ? '#ff1744' : '#880e4f';
    if (car.braking) {
      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = 10;
    }
    ctx.fillRect(-hw, -hh + 3, 3, 6);
    ctx.fillRect(-hw, hh - 9, 3, 6);

    ctx.restore();
  }

  function drawPlayer(ctx, player) {
    if (player.vehicle) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Bóng nhân vật
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.arc(2, 4, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Bước chân chuyển động
    const stride = Math.sin(player.walkCycle) * 5;
    ctx.fillStyle = '#1d1135';
    ctx.beginPath();
    ctx.ellipse(stride, -6, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(-stride, 6, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vai / Áo khoác Vice City tùy theo Lucia hoặc Jason
    const isJason = player.character === 'Jason';
    ctx.fillStyle = isJason ? '#00b4d8' : '#ff2a85';
    ctx.strokeStyle = isJason ? '#ff8a00' : '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tay cầm súng + Nòng súng
    ctx.fillStyle = '#f2c19b';
    ctx.fillRect(6, 3, 8, 4);
    ctx.fillStyle = '#22222b';
    ctx.fillRect(10, 2.5, 11, 3.5);

    // Tia lửa đầu nòng (Muzzle flash)
    if (player.muzzleTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#ffe66d';
      ctx.shadowColor = '#ff8a00';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(23, 4.2, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Đầu & Tóc
    ctx.fillStyle = '#f2c19b';
    ctx.beginPath();
    ctx.arc(1, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isJason ? '#7f4f24' : '#2b133d';
    ctx.beginPath();
    ctx.arc(-1, 0, 6.5, Math.PI * 0.55, Math.PI * 1.45);
    ctx.fill();

    ctx.restore();
  }

  return {
    WEAPONS,
    createPlayer,
    spawnInitialCars,
    spawnParticles,
    updateCarPhysics,
    resolveCarToCarCollisions,
    drawCar,
    drawPlayer
  };
})();
