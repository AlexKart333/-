const { run, get, all } = require('../database');
const { BUILDINGS } = require('./economy');

const PRODUCTS = [
  {
    id: 'premium_district',
    titleRu: 'Премиум-район',
    titleEn: 'Premium district',
    descriptionRu: 'Получить самый дорогой свободный премиум-район.',
    descriptionEn: 'Claim the most expensive free premium district.',
    stars: 50
  },
  {
    id: 'construction_boost',
    titleRu: 'Ускоритель строительства',
    titleEn: 'Construction boost',
    descriptionRu: 'Мгновенно построить магазин в первом доступном твоём районе.',
    descriptionEn: 'Instantly build a shop in your first available district.',
    stars: 10
  },
  {
    id: 'resource_pack',
    titleRu: 'Ресурсный набор',
    titleEn: 'Resource pack',
    descriptionRu: '+50 000 денег, +200 материалов, +50 энергии.',
    descriptionEn: '+50,000 money, +200 materials, +50 energy.',
    stars: 100
  }
];

function findProduct(productId) {
  return PRODUCTS.find(p => p.id === productId);
}

async function applyProduct(telegramId, productId) {
  const product = findProduct(productId);
  if (!product) throw new Error('Unknown product');

  if (productId === 'resource_pack') {
    await run(
      'UPDATE players SET balance = balance + 50000, materials = materials + 200, energy = energy + 50, stars_spent = stars_spent + ? WHERE telegram_id = ?',
      [product.stars, telegramId]
    );
    return { productId, result: 'resources_added' };
  }

  if (productId === 'premium_district') {
    const district = await get(
      `SELECT * FROM districts
       WHERE owner_id IS NULL
       ORDER BY is_premium DESC, base_price DESC
       LIMIT 1`
    );
    if (!district) throw new Error('No free districts');
    await run('UPDATE districts SET owner_id = ? WHERE id = ?', [telegramId, district.id]);
    await run('UPDATE players SET stars_spent = stars_spent + ? WHERE telegram_id = ?', [product.stars, telegramId]);
    return { productId, result: 'district_claimed', district };
  }

  if (productId === 'construction_boost') {
    const owned = await all(
      `SELECT d.*,
        (SELECT COUNT(*) FROM buildings b WHERE b.district_id = d.id) as building_count
       FROM districts d
       WHERE d.owner_id = ?
       ORDER BY building_count ASC, base_price DESC`,
      [telegramId]
    );
    const district = owned.find(d => d.building_count < 5);
    if (!district) throw new Error('No available owned district');
    const shop = BUILDINGS.shop;
    await run(
      'INSERT INTO buildings(district_id, owner_id, type, income_per_hour) VALUES (?, ?, ?, ?)',
      [district.id, telegramId, shop.type, shop.income]
    );
    await run('UPDATE players SET stars_spent = stars_spent + ? WHERE telegram_id = ?', [product.stars, telegramId]);
    return { productId, result: 'building_created', district };
  }

  throw new Error('Unsupported product');
}

module.exports = {
  PRODUCTS,
  findProduct,
  applyProduct
};
