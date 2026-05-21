import { api } from '../utils/api';
import { t } from '../i18n';
import styles from '../styles/App.module.css';

const buildingTypes = [
  ['house', 500, 100, 5, 1],
  ['shop', 2000, 300, 15, 3],
  ['factory', 10000, 1000, 45, 8]
];

const labels = {
  house: { ru: 'Дом', en: 'House' },
  shop: { ru: 'Магазин', en: 'Shop' },
  factory: { ru: 'Завод', en: 'Factory' }
};

export default function BuildingPanel({ lang, district, action }) {
  if (!district) return <div className={styles.card}>{t(lang, 'selectDistrict')}</div>;

  return (
    <section className={styles.card}>
      <div className={styles.sectionTitleRow}>
        <div>
          <h2>{district.name}</h2>
          <p className={styles.muted}>
            {district.is_mine ? t(lang, 'yours') : district.owner_id ? `${t(lang, 'owner')}: ${district.owner_display_name}` : t(lang, 'free')}
          </p>
        </div>
        <span className={styles.priceBadge}>{district.base_price.toLocaleString('ru-RU')}</span>
      </div>

      {!district.owner_id && (
        <button className={styles.primaryButton} onClick={() => action(() => api.post(`/districts/${district.id}/buy`), t(lang, 'success'))}>
          {t(lang, 'buy')} · {district.base_price.toLocaleString('ru-RU')}
        </button>
      )}

      <div className={styles.subsection}>
        <h3>{t(lang, 'buildings')} · {district.buildings_count || 0}/5</h3>
        {district.buildings?.length ? (
          <div className={styles.chips}>
            {district.buildings.map(b => <span key={b.id} className={styles.chip}>{labels[b.type]?.[lang] || b.type} +{b.income_per_hour}/ч</span>)}
          </div>
        ) : <p className={styles.muted}>{t(lang, 'noBuildings')}</p>}
      </div>

      {district.is_mine && (
        <div className={styles.buildGrid}>
          {buildingTypes.map(([type, cost, income, materials, energy]) => (
            <button key={type} className={styles.buildButton} onClick={() => action(() => api.post('/buildings', { district_id: district.id, type }), t(lang, 'success'))}>
              <b>{labels[type][lang]}</b>
              <span>{cost.toLocaleString('ru-RU')} · +{income}/ч</span>
              <small>{materials} mat · {energy} en</small>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
