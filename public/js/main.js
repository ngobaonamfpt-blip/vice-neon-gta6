(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  let time = 0;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  }

  window.addEventListener('resize', resize);
  resize();

  function render(timestamp) {
    time = timestamp * 0.001;

    // Nền đêm Vice City Synthwave
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#0d0420');
    bgGrad.addColorStop(0.55, '#1b0836');
    bgGrad.addColorStop(1, '#2b0b3f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Lưới neon chuyển động nhẹ (test 60 FPS loop)
    const gridSize = 60;
    const offset = (time * 24) % gridSize;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = offset; x < width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = offset; y < height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Mặt trời hoàng hôn Vice City ở giữa
    const cx = width / 2;
    const cy = height / 2 - 20;
    const sunRadius = Math.min(width, height) * 0.16;

    const sunGrad = ctx.createLinearGradient(cx, cy - sunRadius, cx, cy + sunRadius);
    sunGrad.addColorStop(0, '#ffe66d');
    sunGrad.addColorStop(0.5, '#ff6b6b');
    sunGrad.addColorStop(1, '#ff2a85');

    ctx.save();
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 40;
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, sunRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tiêu đề neon
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '900 56px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('VICE NEON 6', cx, cy);

    ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff9be0';
    ctx.fillText('CHẶNG 1: KHUNG DỰ ÁN ĐÃ SẴN SÀNG — CHUẨN BỊ VÀO CHẶNG 2', cx, cy + 48);
    ctx.restore();

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
