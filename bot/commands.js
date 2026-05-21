const { get, all, getHourlyIncome } = require('../api/database');

function webAppButton() {
  const url = process.env.MINI_APP_URL || 'http://localhost:5173';
  return {
    reply_markup: {
      inline_keyboard: [[{ text: '🏙 Открыть город', web_app: { url } }]]
    }
  };
}

async function registerCommands(bot) {
  await bot.setMyCommands([
    { command: 'start', description: 'Начать игру' },
    { command: 'city', description: 'Открыть город' },
    { command: 'balance', description: 'Показать баланс' },
    { command: 'top', description: 'Топ игроков' },
    { command: 'help', description: 'Правила игры' }
  ]).catch(() => null);

  bot.onText(/\/start/, async msg => {
    const name = msg.from?.first_name || 'мэр';
    await bot.sendMessage(
      msg.chat.id,
      `Привет, ${name}! Это «Город Миллионщиков». Покупай районы Москвы, строй бизнесы, собирай доход и торгуй с соседями.`,
      webAppButton()
    );
  });

  bot.onText(/\/city/, async msg => {
    await bot.sendMessage(msg.chat.id, 'Открывай карту города:', webAppButton());
  });

  bot.onText(/\/help/, async msg => {
    await bot.sendMessage(
      msg.chat.id,
      [
        '🏙 Город Миллионщиков',
        '',
        '1. Покупай свободные районы на карте.',
        '2. Строй дом, магазин и завод для почасового дохода.',
        '3. Забирай накопленный доход раз в 3 часа.',
        '4. Торгуй материалами и энергией с другими игроками.',
        '5. Поднимайся в лидерборде по доходу.'
      ].join('\n'),
      webAppButton()
    );
  });

  bot.onText(/\/balance/, async msg => {
    const player = await get('SELECT * FROM players WHERE telegram_id = ?', [msg.from.id]);
    if (!player) return bot.sendMessage(msg.chat.id, 'Сначала открой Mini App и создай город.', webAppButton());
    const income = await getHourlyIncome(msg.from.id);
    await bot.sendMessage(
      msg.chat.id,
      `Баланс: ${player.balance.toLocaleString('ru-RU')}\nМатериалы: ${player.materials}\nЭнергия: ${player.energy}\nДоход: ${income.toLocaleString('ru-RU')}/час`,
      webAppButton()
    );
  });

  bot.onText(/\/top/, async msg => {
    const rows = await all(`
      SELECT p.telegram_id, p.username, p.first_name, COALESCE(SUM(b.income_per_hour * b.level), 0) as income
      FROM players p
      LEFT JOIN buildings b ON b.owner_id = p.telegram_id
      GROUP BY p.telegram_id
      ORDER BY income DESC, p.balance DESC
      LIMIT 5
    `);
    const text = rows.length
      ? rows.map((p, i) => `${i + 1}. ${p.username ? '@' + p.username : p.first_name || p.telegram_id} — ${p.income}/час`).join('\n')
      : 'Пока нет игроков в топе.';
    await bot.sendMessage(msg.chat.id, `🏆 Топ игроков\n${text}`, webAppButton());
  });
}

module.exports = {
  registerCommands,
  webAppButton
};
