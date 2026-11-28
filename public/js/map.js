// Vice City Neon Procedural Map (Zero-Asset)
// World dimensions: 3200 x 2400
window.ViceMap = (() => {
  const WORLD_W = 3200;
  const WORLD_H = 2400;
  const BEACH_X = 2420;
  const WATER_X = 2820;

  // Hệ thống đường phố dạng lưới (x, y, w, h)
  const ROAD_W = 140;
  const VERTICAL_ROADS = [260, 920, 1580, 2240];
  const HORIZONTAL_ROADS = [260, 860, 1460, 2060];

  // Bảng màu Synthwave cho các tòa nhà
  const BUILDING_PALETTES = [
    { base: '#21103a', roof: '#2f1652', neon: '#ff2a85', accent: '#ff7eb6' },
    { base: '#121b3a', roof: '#1a2854', neon: '#00f0ff', accent: '#7df9ff' },
    { base: '#2d1436', roof: '#421d4e', neon: '#ff8a00', accent: '#ffd166' },
    { base: '#191438', roof: '#271e57', neon: '#b967ff', accent: '#e0aaff' },
    { base: '#102938', roof: '#173c52', neon: '#05ffa1', accent: '#80ffdb' }
  ];

  const NEON_SIGNS = ['CLUB VICE', 'MALIBU', 'HOTEL 86', 'NEON PALM', 'SUNSET', 'OCEAN VIEW', 'ARCADE', 'LOUNGE'];

  const buildings = [];
  const palmTrees = [];
  const umbrellas = [];
  const props = []; // Vật thể đường phố có thể tông văng

  // Bộ sinh số giả ngẫu nhiên cố định để map luôn đẹp và nhất quán
  let seed = 1986;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function generateCity() {
    // Tạo các khối nhà nằm gọn giữa các con đường
    const xRanges = [
      [40, VERTICAL_ROADS[0] - ROAD_W / 2 - 22],
      [VERTICAL_ROADS[0] + ROAD_W / 2 + 22, VERTICAL_ROADS[1] - ROAD_W / 2 - 22],
      [VERTICAL_ROADS[1] + ROAD_W / 2 + 22, VERTICAL_ROADS[2] - ROAD_W / 2 - 22],
      [VERTICAL_ROADS[2] + ROAD_W / 2 + 22, VERTICAL_ROADS[3] - ROAD_W / 2 - 22]
    ];
    const yRanges = [
      [40, HORIZONTAL_ROADS[0] - ROAD_W / 2 - 22],
      [HORIZONTAL_ROADS[0] + ROAD_W / 2 + 22, HORIZONTAL_ROADS[1] - ROAD_W / 2 - 22],
      [HORIZONTAL_ROADS[1] + ROAD_W / 2 + 22, HORIZONTAL_ROADS[2] - ROAD_W / 2 - 22],
      [HORIZONTAL_ROADS[2] + ROAD_W / 2 + 22, HORIZONTAL_ROADS[3] - ROAD_W / 2 - 22],
      [HORIZONTAL_ROADS[3] + ROAD_W / 2 + 22, WORLD_H - 40]
    ];

    let signIdx = 0;
    for (let xi = 0; xi < xRanges.length; xi++) {
      for (let yi = 0; yi < yRanges.length; yi++) {
        const [x0, x1] = xRanges[xi];
        const [y0, y1] = yRanges[yi];
        const blockW = x1 - x0;
        const blockH = y1 - y0;
        if (blockW < 90 || blockH < 90) continue;

        // Chia mỗi block thành 1 hoặc 2 tòa nhà để tạo lối đi/hẻm thú vị
        const splitX = blockW > 360 && rand() > 0.35;
        const subBlocks = splitX
          ? [
              { x: x0 + 10, y: y0 + 10, w: blockW * 0.46 - 14, h: blockH - 20 },
              { x: x0 + blockW * 0.54 + 4, y: y0 + 10, w: blockW * 0.46 - 14, h: blockH - 20 }
            ]
          : [{ x: x0 + 14, y: y0 + 14, w: blockW - 28, h: blockH - 28 }];

        for (const sb of subBlocks) {
          const palette = BUILDING_PALETTES[Math.floor(rand() * BUILDING_PALETTES.length)];
          const heightFactor = 0.08 + rand() * 0.1; // Độ cao giả lập 2.5D
          const hasPool = sb.w > 180 && sb.h > 180 && rand() > 0.65;
          const label = rand() > 0.45 ? NEON_SIGNS[signIdx++ % NEON_SIGNS.length] : null;
          buildings.push({
            x: sb.x,
            y: sb.y,
            w: sb.w,
            h: sb.h,
            heightFactor,
            palette,
            hasPool,
            label
          });
        }
      }
    }

    // Cây dừa dọc đại lộ ven biển và bãi cát
    for (let y = 120; y < WORLD_H - 100; y += 170) {
      palmTrees.push({
        x: BEACH_X - 42 + (rand() - 0.5) * 16,
        y: y + (rand() - 0.5) * 30,
        radius: 26 + rand() * 10,
        phase: rand() * Math.PI * 2
      });
      if (rand() > 0.35) {
        palmTrees.push({
          x: BEACH_X + 75 + rand() * 80,
          y: y + (rand() - 0.5) * 50,
          radius: 24 + rand() * 12,
          phase: rand() * Math.PI * 2
        });
      }
    }

    // Dù che nắng trên bãi biển
    const umbrellaColors = ['#ff2a85', '#00f0ff', '#ff8a00', '#ffe66d', '#b967ff'];
    for (let y = 180; y < WORLD_H - 160; y += 190) {
      umbrellas.push({
        x: BEACH_X + 200 + (rand() - 0.5) * 90,
        y: y + (rand() - 0.5) * 40,
        radius: 20 + rand() * 6,
        color: umbrellaColors[Math.floor(rand() * umbrellaColors.length)],
        angle: rand() * Math.PI * 2
      });
    }

    // Vật thể đường phố có thể tông văng (cọc neon, thùng hàng, trụ nước)
    const propTypes = ['cone', 'crate', 'hydrant'];
    for (const rx of VERTICAL_ROADS) {
      for (let y = 160; y < WORLD_H - 160; y += 280) {
        // Tránh ngã tư
        if (HORIZONTAL_ROADS.some((ry) => Math.abs(y - ry) < ROAD_W * 0.85)) continue;
        const side = rand() > 0.5 ? 1 : -1;
        props.push({
          x: rx + side * (ROAD_W / 2 + 12),
          y,
          vx: 0,
          vy: 0,
          angle: rand() * Math.PI * 2,
          vAngle: 0,
          radius: 10,
          type: propTypes[Math.floor(rand() * propTypes.length)]
        });
      }
    }
  }

  generateCity();

  // Kiểm tra điểm có nằm trong tòa nhà hoặc nước sâu không
  function pointInSolid(x, y, margin = 0) {
    if (x < margin || y < margin || x > WATER_X + 30 - margin || y > WORLD_H - margin) {
      return true;
    }
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (
        x > b.x - margin &&
        x < b.x + b.w + margin &&
        y > b.y - margin &&
        y < b.y + b.h + margin
      ) {
        return true;
      }
    }
    return false;
  }

  // Xử lý va chạm hình tròn với tòa nhà và biên bản đồ
  function resolveCircleCollision(entity, radius, bounce = 0) {
    let collided = false;
    // Biên thế giới & mép biển sâu
    const maxX = WATER_X + 35 - radius;
    if (entity.x < radius) {
      entity.x = radius;
      if (entity.vx) entity.vx *= -bounce;
      collided = true;
    } else if (entity.x > maxX) {
      entity.x = maxX;
      if (entity.vx) entity.vx *= -bounce;
      collided = true;
    }
    if (entity.y < radius) {
      entity.y = radius;
      if (entity.vy) entity.vy *= -bounce;
      collided = true;
    } else if (entity.y > WORLD_H - radius) {
      entity.y = WORLD_H - radius;
      if (entity.vy) entity.vy *= -bounce;
      collided = true;
    }

    // Va chạm AABB tòa nhà
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const closestX = Math.max(b.x, Math.min(entity.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(entity.y, b.y + b.h));
      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        collided = true;
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        entity.x += nx * overlap;
        entity.y += ny * overlap;

        if (bounce > 0 && typeof entity.vx === 'number' && typeof entity.vy === 'number') {
          const dot = entity.vx * nx + entity.vy * ny;
          if (dot < 0) {
            entity.vx -= (1 + bounce) * dot * nx;
            entity.vy -= (1 + bounce) * dot * ny;
          }
        }
      }
    }
    return collided;
  }

  function updateProps(dt) {
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (Math.abs(p.vx) > 1 || Math.abs(p.vy) > 1) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.vAngle * dt;
        const drag = Math.pow(0.08, dt);
        p.vx *= drag;
        p.vy *= drag;
        p.vAngle *= drag;
        resolveCircleCollision(p, p.radius, 0.4);
      }
    }
  }

  function drawGround(ctx, cam, viewW, viewH, time) {
    // 1. Nền vỉa hè thành phố (tím đậm retro)
    ctx.fillStyle = '#1d1530';
    ctx.fillRect(0, 0, BEACH_X, WORLD_H);

    // Lưới gạch vỉa hè tinh tế trong vùng nhìn thấy
    const startX = Math.max(0, Math.floor(cam.x / 64) * 64);
    const endX = Math.min(BEACH_X, cam.x + viewW + 64);
    const startY = Math.max(0, Math.floor(cam.y / 64) * 64);
    const endY = Math.min(WORLD_H, cam.y + viewH + 64);

    ctx.strokeStyle = 'rgba(255, 42, 133, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += 64) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += 64) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // 2. Đường nhựa + viền vỉa hè neon nhẹ
    ctx.fillStyle = '#262433';
    for (const rx of VERTICAL_ROADS) {
      ctx.fillRect(rx - ROAD_W / 2, 0, ROAD_W, WORLD_H);
    }
    for (const ry of HORIZONTAL_ROADS) {
      ctx.fillRect(0, ry - ROAD_W / 2, BEACH_X - 40, ROAD_W);
    }

    // Viền lề đường
    ctx.strokeStyle = '#473d66';
    ctx.lineWidth = 4;
    for (const rx of VERTICAL_ROADS) {
      ctx.beginPath();
      ctx.moveTo(rx - ROAD_W / 2, 0);
      ctx.lineTo(rx - ROAD_W / 2, WORLD_H);
      ctx.moveTo(rx + ROAD_W / 2, 0);
      ctx.lineTo(rx + ROAD_W / 2, WORLD_H);
      ctx.stroke();
    }

    // Vạch kẻ đường đứt khúc vàng cam Synthwave
    ctx.save();
    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 3;
    ctx.setLineDash([28, 24]);

    for (const rx of VERTICAL_ROADS) {
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx, WORLD_H);
      ctx.stroke();
    }
    for (const ry of HORIZONTAL_ROADS) {
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(BEACH_X - 40, ry);
      ctx.stroke();
    }
    ctx.restore();

    // Vạch qua đường (Crosswalk) tại các ngã tư
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (const rx of VERTICAL_ROADS) {
      for (const ry of HORIZONTAL_ROADS) {
        // Phủ lại tâm ngã tư cho sạch
        ctx.fillStyle = '#262433';
        ctx.fillRect(rx - ROAD_W / 2 + 2, ry - ROAD_W / 2 + 2, ROAD_W - 4, ROAD_W - 4);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (let s = -48; s <= 48; s += 18) {
          ctx.fillRect(rx + s - 4, ry - ROAD_W / 2 - 14, 8, 14);
          ctx.fillRect(rx + s - 4, ry + ROAD_W / 2, 8, 14);
          ctx.fillRect(rx - ROAD_W / 2 - 14, ry + s - 4, 14, 8);
          ctx.fillRect(rx + ROAD_W / 2, ry + s - 4, 14, 8);
        }
      }
    }

    // 3. Lối đi bộ ven biển (Ocean Promenade)
    ctx.fillStyle = '#33204d';
    ctx.fillRect(BEACH_X - 40, 0, 44, WORLD_H);
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(BEACH_X - 40, 0, 3, WORLD_H);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(BEACH_X + 1, 0, 3, WORLD_H);

    // 4. Bãi biển cát vàng ấm hoàng hôn
    const sandGrad = ctx.createLinearGradient(BEACH_X, 0, WATER_X, 0);
    sandGrad.addColorStop(0, '#f4c97e');
    sandGrad.addColorStop(0.75, '#e8b365');
    sandGrad.addColorStop(1, '#c99352');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(BEACH_X + 4, 0, WATER_X - BEACH_X, WORLD_H);

    // 5. Nước biển chuyển động (animated waves)
    const waterGrad = ctx.createLinearGradient(WATER_X, 0, WORLD_W, 0);
    waterGrad.addColorStop(0, '#00d4e6');
    waterGrad.addColorStop(0.35, '#0088b8');
    waterGrad.addColorStop(1, '#09245e');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(WATER_X, 0, WORLD_W - WATER_X, WORLD_H);

    // Sóng biển & bọt trắng nhấp nhô
    ctx.save();
    for (let layer = 0; layer < 3; layer++) {
      const waveOffset = Math.sin(time * 2.2 + layer * 1.8) * 14;
      const baseX = WATER_X + layer * 38 + waveOffset;
      ctx.strokeStyle = layer === 0 ? 'rgba(255, 255, 255, 0.7)' : 'rgba(125, 249, 255, 0.35)';
      ctx.lineWidth = layer === 0 ? 5 : 3;
      ctx.beginPath();
      for (let y = 0; y <= WORLD_H; y += 30) {
        const x = baseX + Math.sin(y * 0.02 + time * 2.5 + layer) * 10;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawProps(ctx) {
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.type === 'cone') {
        ctx.fillStyle = '#ff6b00';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'crate') {
        ctx.fillStyle = '#5c3c6b';
        ctx.strokeStyle = '#ff2a85';
        ctx.lineWidth = 1.5;
        ctx.fillRect(-9, -9, 18, 18);
        ctx.strokeRect(-9, -9, 18, 18);
      } else {
        ctx.fillStyle = '#ff2a55';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Vẽ tòa nhà với hiệu ứng chiều sâu 2.5D theo góc nhìn camera
  function drawBuildingsAndCanopy(ctx, cam, viewW, viewH, time) {
    const camCx = cam.x + viewW / 2;
    const camCy = cam.y + viewH / 2;

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      // Frustum culling tối ưu 60 FPS
      if (
        b.x + b.w < cam.x - 120 ||
        b.x > cam.x + viewW + 120 ||
        b.y + b.h < cam.y - 120 ||
        b.y > cam.y + viewH + 120
      ) {
        continue;
      }

      const bx = b.x + b.w / 2;
      const by = b.y + b.h / 2;
      // Dịch chuyển mái nhà ra xa tâm camera để tạo cảm giác 2.5D
      const dx = Math.max(-36, Math.min(36, (bx - camCx) * b.heightFactor));
      const dy = Math.max(-36, Math.min(36, (by - camCy) * b.heightFactor));

      const rx = b.x + dx;
      const ry = b.y + dy;

      // Bóng đổ mềm
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(b.x + 10, b.y + 12, b.w, b.h);

      // Chân tòa nhà + tường bên nối chân lên mái
      ctx.fillStyle = b.palette.base;
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.fillStyle = '#140b24';
      ctx.beginPath();
      // 4 mặt tường nối góc chân với góc mái
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(rx, ry);
      ctx.lineTo(rx + b.w, ry);
      ctx.lineTo(b.x + b.w, b.y);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(b.x, b.y + b.h);
      ctx.lineTo(rx, ry + b.h);
      ctx.lineTo(rx + b.w, ry + b.h);
      ctx.lineTo(b.x + b.w, b.y + b.h);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(rx, ry);
      ctx.lineTo(rx, ry + b.h);
      ctx.lineTo(b.x, b.y + b.h);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(b.x + b.w, b.y);
      ctx.lineTo(rx + b.w, ry);
      ctx.lineTo(rx + b.w, ry + b.h);
      ctx.lineTo(b.x + b.w, b.y + b.h);
      ctx.closePath();
      ctx.fill();

      // Mái tòa nhà
      ctx.fillStyle = b.palette.roof;
      ctx.fillRect(rx, ry, b.w, b.h);

      // Viền đèn Neon trên mái
      ctx.strokeStyle = b.palette.neon;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(rx + 2, ry + 2, b.w - 4, b.h - 4);

      // Hồ bơi trên sân thượng hoặc cục nóng điều hòa
      if (b.hasPool) {
        ctx.fillStyle = '#00d9ff';
        ctx.fillRect(rx + 26, ry + 26, b.w - 52, b.h - 52);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx + 26, ry + 26, b.w - 52, b.h - 52);
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(rx + 18, ry + 18, 28, 20);
        ctx.fillRect(rx + b.w - 44, ry + b.h - 36, 24, 18);
      }

      // Biển hiệu Neon
      if (b.label) {
        ctx.save();
        ctx.font = '700 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = b.palette.accent;
        ctx.shadowColor = b.palette.neon;
        ctx.shadowBlur = 10;
        ctx.fillText(b.label, rx + b.w / 2, ry + b.h / 2);
        ctx.restore();
      }
    }

    // Vẽ dù bãi biển
    for (let i = 0; i < umbrellas.length; i++) {
      const u = umbrellas[i];
      if (u.x < cam.x - 50 || u.x > cam.x + viewW + 50 || u.y < cam.y - 50 || u.y > cam.y + viewH + 50) continue;
      ctx.save();
      ctx.translate(u.x, u.y);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(5, 6, u.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(u.angle);
      for (let s = 0; s < 6; s++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, u.radius, (s * Math.PI) / 3, ((s + 1) * Math.PI) / 3);
        ctx.closePath();
        ctx.fillStyle = s % 2 === 0 ? u.color : '#ffffff';
        ctx.fill();
      }
      ctx.restore();
    }

    // Vẽ tán cây dừa đung đưa theo gió biển
    for (let i = 0; i < palmTrees.length; i++) {
      const t = palmTrees[i];
      if (t.x < cam.x - 60 || t.x > cam.x + viewW + 60 || t.y < cam.y - 60 || t.y > cam.y + viewH + 60) continue;
      const sway = Math.sin(time * 2 + t.phase) * 0.08;
      ctx.save();
      ctx.translate(t.x, t.y);
      // Bóng tán dừa
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(8, 10, t.radius * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(sway);
      for (let f = 0; f < 7; f++) {
        ctx.save();
        ctx.rotate((f * Math.PI * 2) / 7);
        ctx.fillStyle = f % 2 === 0 ? '#06d6a0' : '#05a87d';
        ctx.beginPath();
        ctx.ellipse(t.radius * 0.55, 0, t.radius * 0.55, t.radius * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#5e3a21';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return {
    WORLD_W,
    WORLD_H,
    BEACH_X,
    WATER_X,
    ROAD_W,
    VERTICAL_ROADS,
    HORIZONTAL_ROADS,
    buildings,
    props,
    pointInSolid,
    resolveCircleCollision,
    updateProps,
    drawGround,
    drawProps,
    drawBuildingsAndCanopy
  };
})();
