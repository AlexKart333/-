import { getInitData } from './telegram';

function devId() {
  const key = 'city_dev_telegram_id';
  let value = localStorage.getItem(key);
  if (!value) {
    value = String(900000 + Math.floor(Math.random() * 9999));
    localStorage.setItem(key, value);
  }
  return value;
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Telegram-Init-Data': getInitData(),
    'X-Dev-Telegram-Id': devId(),
    ...options.headers
  };
  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed');
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  get: path => request(path),
  post: (path, body = {}) => request(path, { method: 'POST', body })
};
