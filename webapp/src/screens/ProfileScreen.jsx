import { shareText } from '../utils/telegram';
import { t } from '../i18n';
import styles from '../styles/App.module.css';

export default function ProfileScreen({ lang, player, myDistricts, setLang, reload }) {
  const inviteText = lang === 'ru'
    ? 'Я строю город в Telegram Mini App «Город Миллионщиков». Заходи и забирай район!'
    : 'I am building my city in Millionaires City Telegram Mini App. Join and claim a district!';

  return (
    <div className={styles.screenGrid}>
      <section className={styles.card}>
        <h2>{t(lang, 'profile')}</h2>
        <div className={styles.profileHero}>
          <div className={styles.avatar}>{(player.first_name || 'M')[0]}</div>
          <div>
            <b>{player.display_name}</b>
            <p>ID {player.telegram_id}</p>
          </div>
        </div>
        <div className={styles.statsList}>
          <div><span>{t(lang, 'rank')}</span><b>#{player.rank || '-'}</b></div>
          <div><span>{t(lang, 'myDistricts')}</span><b>{player.districts_count}</b></div>
          <div><span>{t(lang, 'buildings')}</span><b>{player.buildings_count}</b></div>
          <div><span>Stars</span><b>{player.stars_spent}</b></div>
        </div>
        <button className={styles.primaryButton} onClick={() => shareText(inviteText)}>{t(lang, 'invite')}</button>
      </section>

      <section className={styles.card}>
        <h2>{t(lang, 'language')}</h2>
        <div className={styles.segmented}>
          <button className={lang === 'ru' ? styles.segmentActive : ''} onClick={() => setLang('ru')}>Русский</button>
          <button className={lang === 'en' ? styles.segmentActive : ''} onClick={() => setLang('en')}>English</button>
        </div>
        <button onClick={reload}>{t(lang, 'refresh')}</button>
        <h3>{t(lang, 'myDistricts')}</h3>
        <div className={styles.chips}>{myDistricts.map(d => <span className={styles.chip} key={d.id}>{d.name}</span>)}</div>
      </section>
    </div>
  );
}
