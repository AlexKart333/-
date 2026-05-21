# Город Миллионщиков — Telegram Mini App

Рабочий MVP социальной стратегии-симулятора города: карта 6×6, покупка районов Москвы, постройки, экономика, торговля ресурсами, районные чаты, лидерборд, бот-команды, Telegram WebApp авторизация и заготовка под Telegram Stars.

## Стек

- Backend: Node.js + Express + SQLite
- Frontend: React + CSS Modules + Vite
- Telegram: Bot API + WebApp API + webhook
- Деплой: Railway/Render/VPS; фронт собирается и раздаётся Express-сервером

## Быстрый запуск локально

```bash
npm install
cp .env.example .env
npm run dev
```

Открой:

- Mini App в dev-режиме: `http://localhost:5173`
- API healthcheck: `http://localhost:3001/health`

Вне Telegram приложение работает в mock mode: backend принимает тестового пользователя из заголовка `X-Dev-Telegram-Id`, если `ALLOW_DEV_AUTH=1`.

## Сброс базы

```bash
npm run db:reset
```

После сброса заново создаются таблицы и 36 районов Москвы.

## Сборка и production-запуск

```bash
npm run build
npm start
```

После `npm run build` Express отдаёт собранный Mini App из `webapp/dist`.

## Настройка бота через @BotFather

1. Создай бота: `/newbot`.
2. Скопируй токен в `.env`:
   ```env
   BOT_TOKEN=123456:ABC...
   BOT_USERNAME=your_city_bot
   ```
3. Для локальной проверки Telegram WebApp нужен HTTPS. Используй ngrok/cloudflared:
   ```bash
   ngrok http 3001
   ```
4. Укажи публичные адреса:
   ```env
   MINI_APP_URL=https://your-domain.com
   WEBHOOK_URL=https://your-domain.com
   ```
5. Запусти production:
   ```bash
   npm run build
   npm start
   ```
6. В @BotFather настрой кнопку меню:
   - `/setmenubutton`
   - выбери бота
   - текст: `Открыть город`
   - URL: `https://your-domain.com`

Бот сам установит webhook на `WEBHOOK_URL/webhook`, если заданы `BOT_TOKEN` и `WEBHOOK_URL`.

## Команды бота

- `/start` — приветствие и кнопка открытия Mini App
- `/city` — открыть город
- `/help` — правила
- `/balance` — баланс и доход
- `/top` — топ-5 игроков по доходу

## API endpoints

Основные endpoints из ТЗ:

```txt
GET  /api/player/:telegram_id     профиль игрока
POST /api/player                  создать/обновить игрока
GET  /api/districts               районы + владельцы
POST /api/districts/:id/buy       купить район
POST /api/buildings               построить здание
GET  /api/trades                  активные сделки
POST /api/trades                  создать сделку
GET  /api/chat/:district_id       сообщения чата района
POST /api/chat                    отправить сообщение
```

Дополнительно:

```txt
GET  /api/player/me
POST /api/player/collect
GET  /api/leaderboard
GET  /api/shop/products
POST /api/shop/invoice
POST /api/shop/dev-purchase
POST /api/trades/:id/buy
POST /api/trades/:id/close
GET  /health
POST /webhook
```

## Telegram WebApp авторизация

Frontend отправляет `window.Telegram.WebApp.initData` в заголовке:

```txt
X-Telegram-Init-Data: <initData>
```

Backend проверяет HMAC-подпись через `BOT_TOKEN`. Данные с фронтенда не считаются доверенными: все операции покупки, строительства, торговли и чата выполняются только от подтверждённого `req.player`.

## Telegram Stars

В коде есть рабочая заготовка:

- `POST /api/shop/invoice` создаёт invoice link через Bot API, если задан `BOT_TOKEN`.
- Внутри Telegram frontend вызывает `WebApp.openInvoice(link)`.
- В dev-режиме работает `POST /api/shop/dev-purchase` без реальной оплаты.
- Успешные платежи обрабатываются через `successful_payment` в боте.

Для Stars используется валюта `XTR`, provider token оставлен пустым.

## Деплой на Railway

1. Загрузи проект в GitHub.
2. Railway → New Project → Deploy from GitHub.
3. Build command:
   ```bash
   npm install && npm run build
   ```
4. Start command:
   ```bash
   npm start
   ```
5. Variables:
   ```env
   NODE_ENV=production
   PORT=3001
   DATABASE_URL=./api/city.sqlite
   ALLOW_DEV_AUTH=0
   BOT_TOKEN=...
   BOT_USERNAME=...
   MINI_APP_URL=https://your-railway-domain.up.railway.app
   WEBHOOK_URL=https://your-railway-domain.up.railway.app
   ```
6. Открой домен Railway и проверь `/health`.
7. Настрой menu button в @BotFather на домен Railway.

## Игровые правила

- Стартовый баланс: 10 000 игровых денег.
- Карта: 36 районов Москвы, сетка 6×6.
- Зелёный район — свободен, синий — твой, красный — чужой.
- Районы стоят от 5 000 до 100 000.
- Доход копится каждый час, забрать можно раз в 3 часа.
- Постройки:
  - Дом: 500 денег, +100/час
  - Магазин: 2 000 денег, +300/час
  - Завод: 10 000 денег, +1 000/час
- Торговля: игроки выставляют материалы/энергию, другие покупают за игровые деньги.
- Чат района доступен владельцу этого района.
- Магазин Stars:
  - премиум-район — 50 Stars
  - ускоритель строительства — 10 Stars
  - ресурсы/деньги — 100 Stars

## Структура

```txt
telegram-city-game/
├── bot/
│   ├── index.js
│   ├── commands.js
│   └── notifications.js
├── webapp/
│   ├── index.html
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── components/
│       ├── screens/
│       ├── styles/
│       ├── utils/
│       ├── App.jsx
│       ├── i18n.js
│       └── index.jsx
├── api/
│   ├── database.js
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── server.js
├── package.json
├── vite.config.js
├── .env.example
└── README.md
```
