import { useState } from 'react';
import { api } from '../utils/api';
import { t } from '../i18n';
import styles from '../styles/App.module.css';

export default function TradePanel({ lang, trades, player, action }) {
  const [resourceType, setResourceType] = useState('materials');
  const [amount, setAmount] = useState(10);
  const [price, setPrice] = useState(1000);

  return (
    <section className={styles.card}>
      <h2>{t(lang, 'trades')}</h2>
      <div className={styles.formGrid}>
        <select value={resourceType} onChange={e => setResourceType(e.target.value)}>
          <option value="materials">{t(lang, 'materials')}</option>
          <option value="energy">{t(lang, 'energy')}</option>
        </select>
        <input type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder={t(lang, 'amount')} />
        <input type="number" min="1" value={price} onChange={e => setPrice(e.target.value)} placeholder={t(lang, 'totalPrice')} />
        <button onClick={() => action(() => api.post('/trades', { resource_type: resourceType, amount, price }), t(lang, 'success'))}>{t(lang, 'sell')}</button>
      </div>

      <div className={styles.list}>
        {!trades.length && <p className={styles.muted}>{t(lang, 'noTrades')}</p>}
        {trades.map(trade => (
          <article className={styles.listItem} key={trade.id}>
            <div>
              <b>{trade.amount} {trade.resource_type === 'materials' ? t(lang, 'materials') : t(lang, 'energy')}</b>
              <p>{trade.seller_display_name} · {trade.price.toLocaleString('ru-RU')}</p>
            </div>
            <button disabled={Number(trade.seller_id) === Number(player.telegram_id)} onClick={() => action(() => api.post(`/trades/${trade.id}/buy`), t(lang, 'success'))}>
              {t(lang, 'buyTrade')}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
