export function tg() {
  return window.Telegram?.WebApp || null;
}

export function initTelegram() {
  const app = tg();
  if (!app) return null;
  app.ready();
  app.expand();
  app.setHeaderColor?.('#0b1118');
  app.setBackgroundColor?.('#0b1118');
  return app;
}

export function getInitData() {
  return tg()?.initData || '';
}

export function isTelegram() {
  return Boolean(getInitData());
}

export function haptic(type = 'light') {
  try {
    tg()?.HapticFeedback?.impactOccurred(type);
  } catch (_) {}
}

export function openInvoice(link, callback) {
  const app = tg();
  if (app?.openInvoice) return app.openInvoice(link, callback);
  window.open(link, '_blank');
}

export function shareText(text) {
  const app = tg();
  const url = `https://t.me/share/url?text=${encodeURIComponent(text)}`;
  if (app?.openTelegramLink) app.openTelegramLink(url);
  else window.open(url, '_blank');
}
