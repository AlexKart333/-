const express = require('express');
const { authTelegram } = require('../middleware/auth');
const { PRODUCTS, findProduct, applyProduct } = require('../services/shopService');

const router = express.Router();

router.get('/products', authTelegram, async (req, res) => {
  res.json({ products: PRODUCTS });
});

router.post('/dev-purchase', authTelegram, async (req, res, next) => {
  try {
    if (process.env.ALLOW_DEV_AUTH === '0' && process.env.NODE_ENV === 'production') {
      return res.status(403).json({ error: 'Dev purchases are disabled' });
    }
    const result = await applyProduct(req.player.telegram_id, req.body.product_id);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.post('/invoice', authTelegram, async (req, res, next) => {
  try {
    const product = findProduct(req.body.product_id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const bot = req.app.get('telegramBot');
    if (!bot) return res.status(503).json({ error: 'Telegram bot is not configured' });

    const payload = JSON.stringify({ product_id: product.id, telegram_id: req.player.telegram_id });
    const title = product.titleRu;
    const description = product.descriptionRu;
    const prices = [{ label: title, amount: product.stars }];

    const link = await bot._request('createInvoiceLink', {
      form: {
        title,
        description,
        payload,
        provider_token: '',
        currency: 'XTR',
        prices: JSON.stringify(prices)
      }
    });

    res.json({ invoice_link: link });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
