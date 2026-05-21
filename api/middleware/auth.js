const crypto = require('crypto');
const { upsertPlayer } = require('../database');

function parseInitData(initData) {
  const params = new URLSearchParams(initData || '');
  const userRaw = params.get('user');
  if (!userRaw) return null;
  try {
    return JSON.parse(userRaw);
  } catch (_) {
    return null;
  }
}

function verifyInitData(initData, botToken) {
  if (!initData || !botToken) return false;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return false;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculated = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(calculated), Buffer.from(hash));
  } catch (_) {
    return false;
  }
}

function isFreshAuthDate(initData) {
  const params = new URLSearchParams(initData || '');
  const authDate = Number(params.get('auth_date'));
  if (!authDate) return true;
  const maxAgeSec = Number(process.env.INITDATA_MAX_AGE_SEC || 60 * 60 * 24 * 7);
  return Date.now() / 1000 - authDate <= maxAgeSec;
}

async function authTelegram(req, res, next) {
  try {
    const botToken = process.env.BOT_TOKEN;
    const initData = req.header('X-Telegram-Init-Data') || req.body?.initData || '';
    const allowDev = process.env.ALLOW_DEV_AUTH !== '0';

    let user = null;
    if (initData && botToken) {
      if (!verifyInitData(initData, botToken) || !isFreshAuthDate(initData)) {
        return res.status(401).json({ error: 'Invalid Telegram initData' });
      }
      user = parseInitData(initData);
    }

    if (!user && allowDev) {
      const devId = Number(req.header('X-Dev-Telegram-Id') || process.env.DEV_TELEGRAM_ID || 900001);
      user = {
        id: devId,
        username: req.header('X-Dev-Username') || 'dev_mayor',
        first_name: req.header('X-Dev-First-Name') || 'Dev Mayor'
      };
    }

    if (!user) return res.status(401).json({ error: 'Telegram auth required' });

    req.telegramUser = user;
    req.player = await upsertPlayer(user);
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  authTelegram,
  verifyInitData,
  parseInitData
};
