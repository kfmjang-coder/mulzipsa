require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const authRoutes = require('./routes/auth');
const tankRoutes = require('./routes/tanks');
const questRoutes = require('./routes/quests');
const inventoryRoutes = require('./routes/inventory');
const settingsRoutes = require('./routes/settings');
const dexRoutes = require('./routes/dex');
const friendsRoutes = require('./routes/friends');
const rankingRoutes = require('./routes/ranking');
const { ensureSheetsInitialized } = require('./services/sheetsClient');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/tank', tankRoutes);
app.use('/api/quest', questRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/dex', dexRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/api/ranking', rankingRoutes);

app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  res.status(err.status || 500).json({
    ok: false,
    message: err.message || '서버 오류가 발생했어요',
  });
});

(async () => {
  try {
    await ensureSheetsInitialized();
    app.listen(PORT, () => {
      console.log(`🐠 물집사 서버 가동 → http://localhost:${PORT}`);
    });
  } catch (e) {
    console.error('초기화 실패:', e);
    process.exit(1);
  }
})();
