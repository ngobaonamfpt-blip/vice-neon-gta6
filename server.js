const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

// Middleware parse JSON cho API (Leaderboard ở Chặng 4)
app.use(express.json());

// Phục vụ toàn bộ file tĩnh của game từ thư mục public/
app.use(express.static(path.join(__dirname, 'public')));

// Endpoint kiểm tra sức khỏe server (Railway Healthcheck)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    game: 'VICE NEON 6',
    stage: 3,
    timestamp: new Date().toISOString()
  });
});

// Fallback trả về index.html cho các route không khớp
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`🌴 VICE NEON 6 server đang chạy tại http://${HOST}:${PORT}`);
});
