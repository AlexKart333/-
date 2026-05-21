const { all, get, run, getHourlyIncome } = require('../api/database');
const { webAppButton } = require('./commands');

async function recentlyNotified(telegramId, type, hours = 6) {
  const row = await get(
    `SELECT * FROM notification_log
     WHERE telegram_id = ? AND type = ? AND sent_at > datetime('now', ?)
     ORDER BY sent_at DESC LIMIT 1`,
    [telegramId, type, `-${hours} hours`]
  );
  return Boolean(row);
}

function startNotifications(bot) {
  const interval = Number(process.env.NOTIFICATION_INTERVAL_MS || 30 * 60 * 1000);
  const threshold = Number(process.env.INCOME_NOTIFICATION_THRESHOLD || 1000);

  setInterval(async () => {
    try {
      const players = await all('SELECT * FROM players');
      for (const player of players) {
        const income = await getHourlyIncome(player.telegram_id);
        if (income <= 0) continue;
        const last = new Date(player.last_collected_at).getTime();
        const hours = Math.floor((Date.now() - last) / (60 * 60 * 1000));
        const accumulated = hours * income;
        if (accumulated >= threshold && !(await recentlyNotified(player.telegram_id, 'income_ready'))) {
          await bot.sendMessage(
            player.telegram_id,
            `💰 В городе накопилось примерно ${accumulated.toLocaleString('ru-RU')} денег. Забери доход и построй новый бизнес.`,
            webAppButton()
          ).catch(() => null);
          await run('INSERT INTO notification_log(telegram_id, type) VALUES (?, ?)', [player.telegram_id, 'income_ready']);
        }
      }
    } catch (err) {
      console.error('Notification tick failed:', err.message);
    }
  }, interval);
}

module.exports = { startNotifications };
