const BUILDINGS = {
  house: { type: 'house', ru: 'Дом', en: 'House', cost: 500, income: 100, materials: 5, energy: 1 },
  shop: { type: 'shop', ru: 'Магазин', en: 'Shop', cost: 2000, income: 300, materials: 15, energy: 3 },
  factory: { type: 'factory', ru: 'Завод', en: 'Factory', cost: 10000, income: 1000, materials: 45, energy: 8 }
};

const RESOURCE_TYPES = ['materials', 'energy'];

function getBuildingConfig(type) {
  const config = BUILDINGS[type];
  if (!config) throw new Error('Unknown building type');
  return config;
}

module.exports = {
  BUILDINGS,
  RESOURCE_TYPES,
  getBuildingConfig
};
