const express = require('express');
const { get, all, run, getHourlyIncome, publicPlayerName } = require('../database');
const { authTelegram } = require('../middleware/auth');

const router = express.Router();
const COLLECT_COOLDOWN_MS = 3 * 60 * 60 * 1000;

async function profileFor(telegramId) {
  const player = await get('SELECT * FROM players WHERE telegram_id = ?', [telegramId]);
  if (!player) return null;
  const hourlyIncome = await getHourlyIncome(telegramId);
  const districtStats = await get('SELECT COUNT(*) as count FROM districts WHERE owner_id = ?', [telegramId]);
  const buildingStats = await get('SELECT COUNT(*) as count FROM buildings WHERE owner_id = ?', [telegramId]);
  const rankRows = await all(`
    SELECT p.telegram_id, COALESCE(SUM(b.income_per_hour * b.level), 0) as income
    FROM players p
    LEFT JOIN buildings b ON b.owner_id = p.telegram_id
    GROUP BY p.telegram_id
    ORDER BY income DESC, p.balance DESC
  `);
  const rank = rankRows.findIndex(r => Number(r.telegram_id) === Number(telegramId)) + 1;
  return {
    ...player,
    display_name: publicPlayerName(player),
    hourly_income: hourlyIncome,
    districts_count: districtStats?.count || 0,
    buildings_count: buildingStats?.count || 0,
    rank: rank || null,
    collect_available_at: new Date(new Date(player.last_collected_at).getTime() + COLLECT_COOLDOWN_MS).toISOString()
  };
}

router.post('/', authTelegram, async (req, res, next) => {
  try {
    res.json({ player: await profileFor(req.player.telegram_id) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authTelegram, async (req, res, next) => {
  try {
    res.json({ player: await profileFor(req.player.telegram_id) });
  } catch (err) {
    next(err);
  }
});

router.get('/:telegram_id', authTelegram, async (req, res, next) => {
  try {
    const requested = Number(req.params.telegram_id);
    const isSelf = requested === Number(req.player.telegram_id);
    const player = await profileFor(isSelf ? req.player.telegram_id : requested);
    if (!player) return res.status(404).json({ error: 'Player not found' });
    const safe = isSelf ? player : {
      telegram_id: player.telegram_id,
      display_name: player.display_name,
      hourly_income: player.hourly_income,
      districts_count: player.districts_count,
      buildings_count: player.buildings_count,
      rank: player.rank
    };
    res.json({ player: safe });
  } catch (err) {
    next(err);
  }
});

router.post('/collect', authTelegram, async (req, res, next) => {
  try {
    const player = await get('SELECT * FROM players WHERE telegram_id = ?', [req.player.telegram_id]);
    const hourlyIncome = await getHourlyIncome(req.player.telegram_id);
    if (hourlyIncome <= 0) return res.status(400).json({ error: 'Build something first' });

    const last = new Date(player.last_collected_at).getTime();
    const now = Date.now();
    const elapsed = now - last;
    const availableAt = new Date(last + COLLECT_COOLDOWN_MS).toISOString();
    if (elapsed < COLLECT_COOLDOWN_MS) {
      return res.status(429).json({ error: 'Income is not ready yet', available_at: availableAt });
    }

    const hours = Math.max(1, Math.floor(elapsed / (60 * 60 * 1000)));
    const income = hourlyIncome * hours;
    await run('UPDATE players SET balance = balance + ?, last_collected_at = CURRENT_TIMESTAMP WHERE telegram_id = ?', [income, req.player.telegram_id]);
    const updated = await profileFor(req.player.telegram_id);
    res.json({ income, hours, player: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/internal/leaderboard', authTelegram, async (req, res, next) => {
  next();
});

module.exports = router;
module.exports.profileFor = profileFor;
