const express = require('express');
const { all, publicPlayerName } = require('../database');
const { authTelegram } = require('../middleware/auth');

const router = express.Router();

router.get('/', authTelegram, async (req, res, next) => {
  try {
    const rows = await all(`
      SELECT p.telegram_id, p.username, p.first_name, p.balance,
        COUNT(DISTINCT d.id) as districts_count,
        COUNT(DISTINCT b.id) as buildings_count,
        COALESCE(SUM(b.income_per_hour * b.level), 0) as hourly_income
      FROM players p
      LEFT JOIN districts d ON d.owner_id = p.telegram_id
      LEFT JOIN buildings b ON b.owner_id = p.telegram_id
      GROUP BY p.telegram_id
      ORDER BY hourly_income DESC, p.balance DESC, districts_count DESC
      LIMIT 20
    `);
    res.json({ leaderboard: rows.map((row, idx) => ({ ...row, rank: idx + 1, display_name: publicPlayerName(row) })) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
