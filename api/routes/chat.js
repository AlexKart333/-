const express = require('express');
const { all, get, run, publicPlayerName } = require('../database');
const { authTelegram } = require('../middleware/auth');

const router = express.Router();

async function canUseDistrictChat(telegramId, districtId) {
  const district = await get('SELECT * FROM districts WHERE id = ?', [districtId]);
  return district && Number(district.owner_id) === Number(telegramId);
}

router.get('/:district_id', authTelegram, async (req, res, next) => {
  try {
    if (!(await canUseDistrictChat(req.player.telegram_id, req.params.district_id))) {
      return res.status(403).json({ error: 'Chat is available only for district owner' });
    }
    const messages = await all(`
      SELECT c.*, p.username, p.first_name
      FROM chat_messages c
      LEFT JOIN players p ON p.telegram_id = c.player_id
      WHERE c.district_id = ?
      ORDER BY c.created_at DESC
      LIMIT 50
    `, [req.params.district_id]);
    res.json({ messages: messages.reverse().map(m => ({ ...m, display_name: publicPlayerName({ telegram_id: m.player_id, username: m.username, first_name: m.first_name }) })) });
  } catch (err) {
    next(err);
  }
});

router.post('/', authTelegram, async (req, res, next) => {
  try {
    const districtId = Number(req.body.district_id);
    const message = String(req.body.message || '').trim().slice(0, 300);
    if (!message) return res.status(400).json({ error: 'Message is empty' });
    if (!(await canUseDistrictChat(req.player.telegram_id, districtId))) {
      return res.status(403).json({ error: 'Chat is available only for district owner' });
    }
    const result = await run(
      'INSERT INTO chat_messages(district_id, player_id, message) VALUES (?, ?, ?)',
      [districtId, req.player.telegram_id, message]
    );
    res.json({ success: true, message_id: result.id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
