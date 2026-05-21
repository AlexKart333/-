import { useEffect, useState } from 'react';
import { api } from '../utils/api';
import { t } from '../i18n';
import styles from '../styles/App.module.css';

export default function ChatPanel({ lang, district, action }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  async function loadMessages() {
    if (!district?.is_mine) return setMessages([]);
    const data = await api.get(`/chat/${district.id}`);
    setMessages(data.messages);
  }

  useEffect(() => {
    loadMessages().catch(() => setMessages([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [district?.id]);

  if (!district?.is_mine) {
    return <section className={styles.card}><h2>{t(lang, 'chat')}</h2><p className={styles.muted}>{t(lang, 'noDistricts')}</p></section>;
  }

  return (
    <section className={styles.card}>
      <h2>{t(lang, 'chat')} · {district.name}</h2>
      <div className={styles.chatBox}>
        {messages.map(m => (
          <div className={styles.chatMessage} key={m.id}>
            <b>{m.display_name}</b>
            <span>{m.message}</span>
          </div>
        ))}
      </div>
      <div className={styles.chatInput}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder={t(lang, 'message')} maxLength="300" />
        <button onClick={() => action(async () => { await api.post('/chat', { district_id: district.id, message: text }); setText(''); await loadMessages(); }, t(lang, 'success'))}>{t(lang, 'send')}</button>
      </div>
    </section>
  );
}
