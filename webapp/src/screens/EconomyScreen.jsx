import { api } from '../utils/api';
import { t } from '../i18n';
import BuildingPanel from '../components/BuildingPanel.jsx';
import styles from '../styles/App.module.css';

export default function EconomyScreen({ lang, player, myDistricts, selectedDistrict, setSelectedDistrictId, action }) {
  const available = player && new Date(player.collect_available_at).getTime() <= Date.now();

  return (
    <div className={styles.screenGrid}>
      <section className={styles.card}>
        <h2>{t(lang, 'economy')}</h2>
        <div className={styles.bigMetric}>
          <span>{t(lang, 'income')}</span>
          <b>{player.hourly_income.toLocaleString('ru-RU')} / {t(lang, 'perHour')}</b>
        </div>
        <button className={styles.primaryButton} disabled={!available || player.hourly_income <= 0} onClick={() => action(() => api.post('/player/collect'), t(lang, 'incomeReady'))}>
          {available ? t(lang, 'collect') : t(lang, 'waitIncome')}
        </button>
        <h3>{t(lang, 'myDistricts')}</h3>
        <div className={styles.list}>
          {!myDistricts.length && <p className={styles.muted}>{t(lang, 'noDistricts')}</p>}
          {myDistricts.map(d => (
            <button className={styles.listButton} key={d.id} onClick={() => setSelectedDistrictId(d.id)}>
              <span>{d.name}</span><b>+{d.hourly_income || 0}/ч</b>
            </button>
          ))}
        </div>
      </section>
      <BuildingPanel lang={lang} district={selectedDistrict?.is_mine ? selectedDistrict : myDistricts[0]} action={action} />
    </div>
  );
}
