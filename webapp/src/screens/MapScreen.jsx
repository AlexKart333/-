import CityMap from '../components/CityMap.jsx';
import BuildingPanel from '../components/BuildingPanel.jsx';
import { t } from '../i18n';
import styles from '../styles/App.module.css';

export default function MapScreen({ lang, districts, selectedDistrict, setSelectedDistrictId, action }) {
  return (
    <div className={styles.screenGrid}>
      <section className={styles.card}>
        <div className={styles.sectionTitleRow}>
          <h2>{t(lang, 'map')}</h2>
          <div className={styles.legend}>
            <span className={styles.legendFree}>{t(lang, 'free')}</span>
            <span className={styles.legendMine}>{t(lang, 'yours')}</span>
            <span className={styles.legendOwned}>{t(lang, 'enemy')}</span>
          </div>
        </div>
        <CityMap districts={districts} selectedDistrict={selectedDistrict} onSelect={setSelectedDistrictId} />
      </section>
      <BuildingPanel lang={lang} district={selectedDistrict} action={action} />
    </div>
  );
}
