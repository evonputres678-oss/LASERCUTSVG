// Inside Telegram (the app opened from its bot), every Download is sent to the owner's Telegram chat instead,
// because Telegram's built-in browser does not save files. Telegram puts its signed sign-in data in the page
// address (#tgWebAppData=...); it is kept only for this visit (sessionStorage) and checked again by the server.
const KEY = 'laser-tg';
let initData = '';
try {
  const h = new URLSearchParams(location.hash.slice(1)).get('tgWebAppData');
  if (h) { initData = h; sessionStorage.setItem(KEY, h); } else initData = sessionStorage.getItem(KEY) || '';
} catch { /* storage blocked */ }

export const inTelegram = !!initData;

export function startTelegram() {
  if (!inTelegram) return;
  document.documentElement.classList.add('in-telegram');
  const s = document.createElement('script');
  s.src = 'https://telegram.org/js/telegram-web-app.js';
  s.onload = () => {
    const w = window.Telegram?.WebApp; if (!w) return;
    if (w.initData) { initData = w.initData; try { sessionStorage.setItem(KEY, w.initData); } catch {} }
    try { w.ready(); w.expand(); w.disableVerticalSwipes?.(); } catch {}
  };
  document.head.append(s);
}

// A small picture for the file in the chat (Telegram shows it beside the name). SVG only; best effort.
async function thumbOf(blob) {
  if (blob.type !== 'image/svg+xml') return null;
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const w0 = img.naturalWidth || 320, h0 = img.naturalHeight || 320, k = 320 / Math.max(w0, h0);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

export async function sendToTelegram(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const f = new FormData();
  f.append('initData', initData);
  f.append('file', new File([blob], name, { type: blob.type || type }));
  f.append('caption', name);
  const th = await thumbOf(blob); if (th) f.append('thumbnail', new File([th], 'thumb.jpg', { type: 'image/jpeg' }));
  const r = await fetch('/api/tg/send', { method: 'POST', body: f });
  let j = {}; try { j = await r.json(); } catch {}
  if (!r.ok || !j.ok) throw new Error(j.error || 'Could not reach Telegram.');
  return true;
}
