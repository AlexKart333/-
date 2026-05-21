const express = require('express');
const { all, get, run } = require('../database');
const { authTelegram } = require('../middleware/auth');
const { BUILDINGS, getBuildingConfig } = require('../services/economy');

const router = express.Router();

router.get('/', authTelegram, async (req, res, next) => {
  try {
    const districtId = req.query.district_id;
    const params = districtId ? [districtId] : [req.player.telegram_id];
    const rows = districtId
      ? await all('SELECT * FROM buildings WHERE district_id = ? ORDER BY built_at DESC', params)
      : await all('SELECT * FROM buildings WHERE owner_id = ? ORDER BY built_at DESC', params);
    res.json({ buildings: rows, types: BUILDINGS });
  } catch (err) {
    next(err);
  }
});

router.post('/', authTelegram, async (req, res, next) => {
  try {
    const { district_id, type } = req.body;
    const config = getBuildingConfig(type);
    const district = await get('SELECT * FROM districts WHERE id = ?', [district_id]);
    if (!district) return res.status(404).json({ error: 'District not found' });
    if (Number(district.owner_id) !== Number(req.player.telegram_id)) {
      return res.status(403).json({ error: 'You do not own this district' });
    }

    const count = await get('SELECT COUNT(*) as count FROM buildings WHERE district_id = ?', [district_id]);
    if (count.count >= 5) return res.status(400).json({ error: 'District is full' });

    const player = await get('SELECT * FROM players WHERE telegram_id = ?', [req.player.telegram_id]);
    if (player.balance < config.cost) return res.status(400).json({ error: 'Not enough money' });
    if (player.materials < config.materials) return res.status(400).json({ error: 'Not enough materials' });
    if (player.energy < config.energy) return res.status(400).json({ error: 'Not enough energy' });

    await run('BEGIN IMMEDIATE TRANSACTION');
    try {
      await run(
        'UPDATE players SET balance = balance - ?, materials = materials - ?, energy = energy - ? WHERE telegram_id = ?',
        [config.cost, config.materials, config.energy, req.player.telegram_id]
      );
      const result = await run(
        'INSERT INTO buildings(district_id, owner_id, type, income_per_hour) VALUES (?, ?, ?, ?)',
        [district_id, req.player.telegram_id, type, config.income]
      );
      await run('COMMIT');
      res.json({ success: true, building_id: result.id, building: { id: result.id, district_id, owner_id: req.player.telegram_id, type, income_per_hour: config.income, level: 1 } });
    } catch (err) {
      await run('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
