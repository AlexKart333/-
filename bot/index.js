const TelegramBot = require('node-telegram-bot-api');
const { registerCommands } = require('./commands');
const { startNotifications } = require('./notifications');
const { applyProduct } = require('../api/services/shopService');

function createBot() {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.log('BOT_TOKEN is empty: bot is disabled, dev Mini App still works.');
    return null;
  }

  const bot = new TelegramBot(token, { polling: process.env.BOT_POLLING === '1' });
  registerCommands(bot);

  bot.on('pre_checkout_query', query => {
    bot.answerPreCheckoutQuery(query.id, true).catch(console.error);
  });

  bot.on('successful_payment', async msg => {
    try {
      const payment = msg.successful_payment;
      const payload = JSON.parse(payment.invoice_payload || '{}');
      const telegramId = payload.telegram_id || msg.from.id;
      await applyProduct(telegramId, payload.product_id);
      await bot.sendMessage(msg.chat.id, '✅ Покупка применена. Открой город и проверь профиль.');
    } catch (err) {
      console.error('Payment processing failed:', err);
      await bot.sendMessage(msg.chat.id, 'Платёж прошёл, но бонус не применился автоматически. Напиши администратору.').catch(() => null);
    }
  });

  if (process.env.WEBHOOK_URL) {
    const url = `${process.env.WEBHOOK_URL.replace(/\/$/, '')}/webhook`;
    bot.setWebHook(url).then(() => console.log(`Telegram webhook set: ${url}`)).catch(console.error);
  }

  startNotifications(bot);
  return bot;
}

module.exports = {
  createBot
};
