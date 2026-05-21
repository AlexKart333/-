import { t } from '../i18n';
import styles from '../styles/App.module.css';

export default function Leaderboard({ lang, leaderboard }) {
  return (
    <section className={styles.card}>
      <h2>{t(lang, 'leaderboard')}</h2>
      <div className={styles.list}>
        {leaderboard.map(row => (
          <article className={styles.rankItem} key={row.telegram_id}>
            <span>#{row.rank}</span>
            <div>
              <b>{row.display_name}</b>
              <p>{row.hourly_income}/ч · {row.districts_count} районов</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
