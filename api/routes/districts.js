const express = require('express');
const { all, get, run, publicPlayerName } = require('../database');
const { authTelegram } = require('../middleware/auth');

const router = express.Router();

router.get('/', authTelegram, async (req, res, next) => {
  try {
    const districts = await all(`
      SELECT d.*,
        p.username as owner_username,
        p.first_name as owner_first_name,
        COUNT(b.id) as buildings_count,
        COALESCE(SUM(b.income_per_hour * b.level), 0) as hourly_income
      FROM districts d
      LEFT JOIN players p ON p.telegram_id = d.owner_id
      LEFT JOIN buildings b ON b.district_id = d.id
      GROUP BY d.id
      ORDER BY d.y ASC, d.x ASC
    `);

    const buildings = await all('SELECT * FROM buildings ORDER BY built_at DESC');
    const grouped = buildings.reduce((acc, b) => {
      acc[b.district_id] = acc[b.district_id] || [];
      acc[b.district_id].push(b);
      return acc;
    }, {});

    res.json({
      districts: districts.map(d => ({
        ...d,
        owner_display_name: publicPlayerName({ telegram_id: d.owner_id, username: d.owner_username, first_name: d.owner_first_name }),
        is_mine: Number(d.owner_id) === Number(req.player.telegram_id),
        buildings: grouped[d.id] || []
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authTelegram, async (req, res, next) => {
  try {
    const district = await get('SELECT * FROM districts WHERE id = ?', [req.params.id]);
    if (!district) return res.status(404).json({ error: 'District not found' });
    const buildings = await all('SELECT * FROM buildings WHERE district_id = ? ORDER BY built_at DESC', [district.id]);
    res.json({ district: { ...district, is_mine: Number(district.owner_id) === Number(req.player.telegram_id), buildings } });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/buy', authTelegram, async (req, res, next) => {
  try {
    const district = await get('SELECT * FROM districts WHERE id = ?', [req.params.id]);
    if (!district) return res.status(404).json({ error: 'District not found' });
    if (district.owner_id) return res.status(409).json({ error: 'District already owned' });

    const player = await get('SELECT * FROM players WHERE telegram_id = ?', [req.player.telegram_id]);
    if (player.balance < district.base_price) return res.status(400).json({ error: 'Not enough money' });

    await run('BEGIN IMMEDIATE TRANSACTION');
    try {
      await run('UPDATE players SET balance = balance - ? WHERE telegram_id = ?', [district.base_price, req.player.telegram_id]);
      await run('UPDATE districts SET owner_id = ? WHERE id = ? AND owner_id IS NULL', [req.player.telegram_id, district.id]);
      await run('COMMIT');
    } catch (err) {
      await run('ROLLBACK');
      throw err;
    }

    res.json({ success: true, district_id: district.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
