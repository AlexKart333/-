require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { initDb, DB_PATH } = require('./database');
const playerRoutes = require('./routes/players');
const districtRoutes = require('./routes/districts');
const buildingRoutes = require('./routes/buildings');
const tradeRoutes = require('./routes/trades');
const chatRoutes = require('./routes/chat');
const leaderboardRoutes = require('./routes/leaderboard');
const shopRoutes = require('./routes/shop');
const { createBot } = require('../bot');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true, name: 'Город Миллионщиков', db: DB_PATH, time: new Date().toISOString() });
});

app.use('/api/player', playerRoutes);
app.use('/api/districts', districtRoutes);
app.use('/api/buildings', buildingRoutes);
app.use('/api/trades', tradeRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/shop', shopRoutes);

const staticDir = path.join(__dirname, '..', 'webapp', 'dist');
app.use(express.static(staticDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/webhook')) return next();
  res.sendFile(path.join(staticDir, 'index.html'), err => {
    if (err) res.status(200).send('Run npm run build to create webapp/dist, or use npm run dev for local development.');
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

async function start() {
  await initDb();
  const bot = createBot();
  if (bot) {
    app.set('telegramBot', bot);
    app.post('/webhook', (req, res) => {
      bot.processUpdate(req.body);
      res.sendStatus(200);
    });
  }

  const port = Number(process.env.PORT || 3001);
  app.listen(port, () => {
    console.log(`API running on :${port}`);
    console.log(`SQLite: ${DB_PATH}`);
  });
}

start().catch(err => {
  console.error(err);
  process.exit(1);
});

module.exports = app;
