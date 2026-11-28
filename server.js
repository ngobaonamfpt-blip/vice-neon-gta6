const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Lưu bảng xếp hạng Top 10 (kết hợp bộ nhớ RAM + file JSON an toàn cho Railway)
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'leaderboard.json');

const SEED_LEADERBOARD = [
  { name: 'Vice_King', character: 'Jason', cash: 25000, copsBusted: 24, missionsDone: 9, date: '2026-11-28' },
  { name: 'Lucia_Vibes', character: 'Lucia', cash: 18500, copsBusted: 18, missionsDone: 7, date: '2026-11-28' },
  { name: 'Jason_Duval', character: 'Jason', cash: 14200, copsBusted: 15, missionsDone: 6, date: '2026-11-28' },
  { name: 'Tommy_V', character: 'Jason', cash: 9800, copsBusted: 11, missionsDone: 4, date: '2026-11-28' },
  { name: 'Neon_Drifter', character: 'Lucia', cash: 5000, copsBusted: 6, missionsDone: 2, date: '2026-11-28' }
];

let leaderboard = [...SEED_LEADERBOARD];

function loadLeaderboard() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        leaderboard = parsed.slice(0, 10);
      }
    }
  } catch (err) {
    console.warn('⚠️ Không thể đọc file leaderboard.json, dùng dữ liệu trong RAM:', err.message);
  }
}

function saveLeaderboard() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(leaderboard, null, 2), 'utf8');
  } catch (err) {
    // Trên môi trường read-only hoặc ephemeral, vẫn giữ an toàn trong RAM
    console.warn('⚠️ Lưu file JSON thất bại (vẫn giữ trong RAM):', err.message);
  }
}

loadLeaderboard();

// Endpoint kiểm tra sức khỏe server (Railway Healthcheck)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    game: 'VICE NEON 6',
    stage: 4,
    leaderboardCount: leaderboard.length,
    timestamp: new Date().toISOString()
  });
});

// Lấy Top 10 bảng xếp hạng
app.get('/api/leaderboard', (req, res) => {
  res.json({ leaderboard });
});

// Gửi điểm mới lên bảng xếp hạng
app.post('/api/leaderboard', (req, res) => {
  const body = req.body || {};
  const rawName = typeof body.name === 'string' ? body.name.trim() : '';
  const safeName = rawName.replace(/[<>]/g, '').slice(0, 18) || 'Vice Runner';
  const character = body.character === 'Jason' ? 'Jason' : 'Lucia';
  const cash = Math.max(0, Math.min(9999999, Math.floor(Number(body.cash) || 0)));
  const copsBusted = Math.max(0, Math.min(9999, Math.floor(Number(body.copsBusted) || 0)));
  const missionsDone = Math.max(0, Math.min(999, Math.floor(Number(body.missionsDone) || 0)));

  const entry = {
    name: safeName,
    character,
    cash,
    copsBusted,
    missionsDone,
    date: new Date().toISOString().slice(0, 10)
  };

  leaderboard.push(entry);
  leaderboard.sort((a, b) => b.cash - a.cash || b.copsBusted - a.copsBusted);
  leaderboard = leaderboard.slice(0, 10);
  saveLeaderboard();

  const rank = leaderboard.indexOf(entry) + 1;
  res.status(201).json({
    ok: true,
    rank: rank > 0 ? rank : null,
    leaderboard
  });
});

// Fallback trả về index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`🌴 VICE NEON 6 server đang chạy tại http://${HOST}:${PORT}`);
});
