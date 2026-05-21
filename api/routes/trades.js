const express = require('express');
const { all, get, run, publicPlayerName } = require('../database');
const { authTelegram } = require('../middleware/auth');
const { RESOURCE_TYPES } = require('../services/economy');

const router = express.Router();

function resourceColumn(type) {
  if (!RESOURCE_TYPES.includes(type)) return null;
  return type;
}

router.get('/', authTelegram, async (req, res, next) => {
  try {
    const trades = await all(`
      SELECT t.*, p.username as seller_username, p.first_name as seller_first_name
      FROM trades t
      LEFT JOIN players p ON p.telegram_id = t.seller_id
      WHERE t.status = 'open'
      ORDER BY t.created_at DESC
      LIMIT 100
    `);
    res.json({ trades: trades.map(t => ({ ...t, seller_display_name: publicPlayerName({ telegram_id: t.seller_id, username: t.seller_username, first_name: t.seller_first_name }) })) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authTelegram, async (req, res, next) => {
  try {
    const type = req.body.resource_type;
    const amount = Math.max(1, Number(req.body.amount || 0));
    const price = Math.max(1, Number(req.body.price || 0));
    const column = resourceColumn(type);
    if (!column) return res.status(400).json({ error: 'Invalid resource type' });

    const player = await get('SELECT * FROM players WHERE telegram_id = ?', [req.player.telegram_id]);
    if (player[column] < amount) return res.status(400).json({ error: `Not enough ${type}` });

    await run('BEGIN IMMEDIATE TRANSACTION');
    try {
      await run(`UPDATE players SET ${column} = ${column} - ? WHERE telegram_id = ?`, [amount, req.player.telegram_id]);
      const result = await run(
        'INSERT INTO trades(seller_id, resource_type, amount, price) VALUES (?, ?, ?, ?)',
        [req.player.telegram_id, type, amount, price]
      );
      await run('COMMIT');
      res.json({ success: true, trade_id: result.id });
    } catch (err) {
      await run('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

router.post('/:id/buy', authTelegram, async (req, res, next) => {
  try {
    const trade = await get('SELECT * FROM trades WHERE id = ?', [req.params.id]);
    if (!trade || trade.status !== 'open') return res.status(404).json({ error: 'Trade not found' });
    if (Number(trade.seller_id) === Number(req.player.telegram_id)) return res.status(400).json({ error: 'Cannot buy own trade' });
    const column = resourceColumn(trade.resource_type);
    const buyer = await get('SELECT * FROM players WHERE telegram_id = ?', [req.player.telegram_id]);
    if (buyer.balance < trade.price) return res.status(400).json({ error: 'Not enough money' });

    await run('BEGIN IMMEDIATE TRANSACTION');
    try {
      await run('UPDATE players SET balance = balance - ? WHERE telegram_id = ?', [trade.price, req.player.telegram_id]);
      await run('UPDATE players SET balance = balance + ? WHERE telegram_id = ?', [trade.price, trade.seller_id]);
      await run(`UPDATE players SET ${column} = ${column} + ? WHERE telegram_id = ?`, [trade.amount, req.player.telegram_id]);
      await run('UPDATE trades SET status = ?, buyer_id = ?, closed_at = CURRENT_TIMESTAMP WHERE id = ?', ['closed', req.player.telegram_id, trade.id]);
      await run('COMMIT');
      res.json({ success: true });
    } catch (err) {
      await run('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

router.post('/:id/close', authTelegram, async (req, res, next) => {
  try {
    const trade = await get('SELECT * FROM trades WHERE id = ?', [req.params.id]);
    if (!trade || trade.status !== 'open') return res.status(404).json({ error: 'Trade not found' });
    if (Number(trade.seller_id) !== Number(req.player.telegram_id)) return res.status(403).json({ error: 'Only seller can close trade' });
    const column = resourceColumn(trade.resource_type);

    await run('BEGIN IMMEDIATE TRANSACTION');
    try {
      await run(`UPDATE players SET ${column} = ${column} + ? WHERE telegram_id = ?`, [trade.amount, req.player.telegram_id]);
      await run('UPDATE trades SET status = ?, closed_at = CURRENT_TIMESTAMP WHERE id = ?', ['closed', trade.id]);
      await run('COMMIT');
      res.json({ success: true });
    } catch (err) {
      await run('ROLLBACK');
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
