import { useEffect, useMemo, useState } from 'react';
import { api } from './utils/api';
import { initTelegram, haptic } from './utils/telegram';
import { t } from './i18n';
import MapScreen from './screens/MapScreen.jsx';
import EconomyScreen from './screens/EconomyScreen.jsx';
import SocialScreen from './screens/SocialScreen.jsx';
import ShopScreen from './screens/ShopScreen.jsx';
import ProfileScreen from './screens/ProfileScreen.jsx';
import styles from './styles/App.module.css';

const tabs = ['map', 'economy', 'social', 'shop', 'profile'];

export default function App() {
  const [lang, setLang] = useState(localStorage.getItem('city_lang') || 'ru');
  const [active, setActive] = useState('map');
  const [player, setPlayer] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [trades, setTrades] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedDistrictId, setSelectedDistrictId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const selectedDistrict = useMemo(
    () => districts.find(d => Number(d.id) === Number(selectedDistrictId)) || districts[0],
    [districts, selectedDistrictId]
  );
  const myDistricts = useMemo(() => districts.filter(d => d.is_mine), [districts]);

  function showNotice(type, text) {
    setNotice({ type, text });
    window.clearTimeout(showNotice.timer);
    showNotice.timer = window.setTimeout(() => setNotice(null), 2800);
  }

  async function loadAll() {
    setLoading(true);
    try {
      await api.post('/player');
      const [profile, districtData, tradeData, topData, shopData] = await Promise.all([
        api.get('/player/me'),
        api.get('/districts'),
        api.get('/trades'),
        api.get('/leaderboard'),
        api.get('/shop/products')
      ]);
      setPlayer(profile.player);
      setDistricts(districtData.districts);
      setTrades(tradeData.trades);
      setLeaderboard(topData.leaderboard);
      setProducts(shopData.products);
      if (!selectedDistrictId && districtData.districts[0]) setSelectedDistrictId(districtData.districts[0].id);
    } catch (err) {
      showNotice('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    initTelegram();
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeLang(value) {
    setLang(value);
    localStorage.setItem('city_lang', value);
  }

  async function action(fn, okText = t(lang, 'success')) {
    try {
      await fn();
      haptic('medium');
      showNotice('success', okText);
      await loadAll();
    } catch (err) {
      haptic('heavy');
      showNotice('error', err.message);
    }
  }

  const props = {
    lang,
    player,
    districts,
    trades,
    leaderboard,
    products,
    selectedDistrict,
    myDistricts,
    setSelectedDistrictId,
    reload: loadAll,
    showNotice,
    action
  };

  return (
    <div className={styles.appShell}>
      <header className={styles.header}>
        <div>
          <div className={styles.eyebrow}>Telegram Mini App</div>
          <h1>{t(lang, 'appTitle')}</h1>
          <p>{t(lang, 'subtitle')}</p>
        </div>
        <button className={styles.langButton} onClick={() => changeLang(lang === 'ru' ? 'en' : 'ru')}>
          {lang === 'ru' ? 'EN' : 'RU'}
        </button>
      </header>

      {notice && <div className={`${styles.notice} ${styles[notice.type]}`}>{notice.text}</div>}

      {player && (
        <section className={styles.statsRow}>
          <div className={styles.statCard}><span>{t(lang, 'balance')}</span><b>{player.balance?.toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US')}</b></div>
          <div className={styles.statCard}><span>{t(lang, 'income')}</span><b>{player.hourly_income}/ч</b></div>
          <div className={styles.statCard}><span>{t(lang, 'materials')}</span><b>{player.materials}</b></div>
          <div className={styles.statCard}><span>{t(lang, 'energy')}</span><b>{player.energy}</b></div>
        </section>
      )}

      <main className={styles.mainPanel}>
        {loading && <div className={styles.loader}>Loading city…</div>}
        {!loading && active === 'map' && <MapScreen {...props} />}
        {!loading && active === 'economy' && <EconomyScreen {...props} />}
        {!loading && active === 'social' && <SocialScreen {...props} />}
        {!loading && active === 'shop' && <ShopScreen {...props} />}
        {!loading && active === 'profile' && <ProfileScreen {...props} setLang={changeLang} />}
      </main>

      <nav className={styles.bottomNav}>
        {tabs.map(tab => (
          <button key={tab} className={active === tab ? styles.activeTab : ''} onClick={() => { setActive(tab); haptic('light'); }}>
            {t(lang, tab)}
          </button>
        ))}
      </nav>
    </div>
  );
}
