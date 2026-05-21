const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
require('dotenv').config();

function resolveDbPath() {
  let value = process.env.DATABASE_URL || path.join(__dirname, 'city.sqlite');
  if (value.startsWith('sqlite:')) value = value.replace('sqlite:', '');
  if (!path.isAbsolute(value)) value = path.resolve(process.cwd(), value);
  fs.mkdirSync(path.dirname(value), { recursive: true });
  return value;
}

const DB_PATH = resolveDbPath();
const db = new sqlite3.Database(DB_PATH);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

function exec(sql) {
  return new Promise((resolve, reject) => {
    db.exec(sql, err => (err ? reject(err) : resolve()));
  });
}

const districtSeeds = [
  ['Арбат', 0, 0, 50000], ['Сокольники', 1, 0, 25000], ['Китай-город', 2, 0, 80000], ['Хамовники', 3, 0, 60000], ['Таганка', 4, 0, 35000], ['Останкино', 5, 0, 30000],
  ['Тверская', 0, 1, 90000], ['Басманный', 1, 1, 30000], ['Замоскворечье', 2, 1, 65000], ['Пресня', 3, 1, 70000], ['Марьина Роща', 4, 1, 18000], ['Преображенское', 5, 1, 12000],
  ['Даниловский', 0, 2, 28000], ['Дорогомилово', 1, 2, 55000], ['Аэропорт', 2, 2, 32000], ['Щукино', 3, 2, 22000], ['Раменки', 4, 2, 45000], ['Соколиная Гора', 5, 2, 15000],
  ['Митино', 0, 3, 9000], ['Крылатское', 1, 3, 26000], ['Чертаново', 2, 3, 11000], ['Кузьминки', 3, 3, 10000], ['Люблино', 4, 3, 8000], ['Печатники', 5, 3, 7000],
  ['Ясенево', 0, 4, 9500], ['Тёплый Стан', 1, 4, 10500], ['Бибирево', 2, 4, 6500], ['Отрадное', 3, 4, 7500], ['Марьино', 4, 4, 8500], ['Выхино', 5, 4, 5000],
  ['Красная площадь', 0, 5, 100000], ['Москва-Сити', 1, 5, 95000], ['Патриаршие', 2, 5, 85000], ['Парк Победы', 3, 5, 50000], ['ВДНХ', 4, 5, 42000], ['Коломенское', 5, 5, 24000]
];

async function initDb({ reset = false } = {}) {
  if (reset) {
    await exec(`
      DROP TABLE IF EXISTS notification_log;
      DROP TABLE IF EXISTS chat_messages;
      DROP TABLE IF EXISTS trades;
      DROP TABLE IF EXISTS buildings;
      DROP TABLE IF EXISTS districts;
      DROP TABLE IF EXISTS players;
    `);
  }

  await exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS players (
      telegram_id INTEGER PRIMARY KEY,
      username TEXT,
      first_name TEXT,
      balance INTEGER DEFAULT 10000,
      materials INTEGER DEFAULT 50,
      energy INTEGER DEFAULT 20,
      stars_spent INTEGER DEFAULT 0,
      last_collected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS districts (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      x INTEGER,
      y INTEGER,
      base_price INTEGER,
      owner_id INTEGER,
      is_premium INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(owner_id) REFERENCES players(telegram_id)
    );

    CREATE TABLE IF NOT EXISTS buildings (
      id INTEGER PRIMARY KEY,
      district_id INTEGER,
      owner_id INTEGER,
      type TEXT,
      level INTEGER DEFAULT 1,
      income_per_hour INTEGER,
      built_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(district_id) REFERENCES districts(id),
      FOREIGN KEY(owner_id) REFERENCES players(telegram_id)
    );

    CREATE TABLE IF NOT EXISTS trades (
      id INTEGER PRIMARY KEY,
      seller_id INTEGER,
      buyer_id INTEGER,
      resource_type TEXT,
      amount INTEGER,
      price INTEGER,
      status TEXT DEFAULT 'open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      closed_at DATETIME,
      FOREIGN KEY(seller_id) REFERENCES players(telegram_id),
      FOREIGN KEY(buyer_id) REFERENCES players(telegram_id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY,
      district_id INTEGER,
      player_id INTEGER,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(district_id) REFERENCES districts(id),
      FOREIGN KEY(player_id) REFERENCES players(telegram_id)
    );

    CREATE TABLE IF NOT EXISTS notification_log (
      id INTEGER PRIMARY KEY,
      telegram_id INTEGER,
      type TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(telegram_id) REFERENCES players(telegram_id)
    );
  `);

  const existing = await get('SELECT COUNT(*) as count FROM districts');
  if (!existing || existing.count === 0) {
    for (const [name, x, y, basePrice] of districtSeeds) {
      const premium = ['Красная площадь', 'Москва-Сити', 'Патриаршие'].includes(name) ? 1 : 0;
      await run(
        'INSERT INTO districts(name, x, y, base_price, is_premium) VALUES (?, ?, ?, ?, ?)',
        [name, x, y, basePrice, premium]
      );
    }
  }
}

async function upsertPlayer(user) {
  const telegramId = Number(user.id || user.telegram_id);
  if (!telegramId) throw new Error('telegram_id is required');
  const username = user.username || null;
  const firstName = user.first_name || user.firstName || 'Игрок';

  await run(
    `INSERT INTO players(telegram_id, username, first_name)
     VALUES (?, ?, ?)
     ON CONFLICT(telegram_id) DO UPDATE SET
       username = excluded.username,
       first_name = excluded.first_name`,
    [telegramId, username, firstName]
  );
  return get('SELECT * FROM players WHERE telegram_id = ?', [telegramId]);
}

async function getHourlyIncome(telegramId) {
  const row = await get(
    'SELECT COALESCE(SUM(income_per_hour * level), 0) as income FROM buildings WHERE owner_id = ?',
    [telegramId]
  );
  return row ? row.income : 0;
}

function publicPlayerName(player) {
  if (!player) return null;
  return player.username ? `@${player.username}` : player.first_name || `ID ${player.telegram_id}`;
}

module.exports = {
  db,
  DB_PATH,
  run,
  get,
  all,
  exec,
  initDb,
  upsertPlayer,
  getHourlyIncome,
  publicPlayerName
};

if (require.main === module) {
  initDb({ reset: process.argv.includes('--reset') })
    .then(() => {
      console.log(`Database ready: ${DB_PATH}`);
      process.exit(0);
    })
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}
