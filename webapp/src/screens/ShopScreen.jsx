import { api } from '../utils/api';
import { isTelegram, openInvoice } from '../utils/telegram';
import { t } from '../i18n';
import styles from '../styles/App.module.css';

export default function ShopScreen({ lang, products, action, reload, showNotice }) {
  async function purchase(product) {
    if (isTelegram()) {
      const data = await api.post('/shop/invoice', { product_id: product.id });
      openInvoice(data.invoice_link, status => {
        showNotice(status === 'paid' ? 'success' : 'error', status === 'paid' ? t(lang, 'success') : status);
        reload();
      });
      return;
    }
    await api.post('/shop/dev-purchase', { product_id: product.id });
  }

  return (
    <section className={styles.card}>
      <h2>{t(lang, 'shop')}</h2>
      <p className={styles.muted}>{t(lang, 'starsHint')}</p>
      <div className={styles.productGrid}>
        {products.map(product => (
          <article className={styles.productCard} key={product.id}>
            <div className={styles.productIcon}>★</div>
            <h3>{lang === 'ru' ? product.titleRu : product.titleEn}</h3>
            <p>{lang === 'ru' ? product.descriptionRu : product.descriptionEn}</p>
            <button onClick={() => action(() => purchase(product), t(lang, 'success'))}>
              {t(lang, 'purchase')} · {product.stars} Stars
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
