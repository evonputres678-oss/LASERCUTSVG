// Telegram bot for Laser SVG Maker. The app opens inside Telegram (a Mini App), and every Download made there is
// passed straight on to the owner's Telegram chat. Nothing is kept on Cloudflare: each file goes through once.
//   GET  /api/tg/setup  points the bot at this app (webhook, menu button, commands). Safe to call again.
//   POST /api/tg/hook   messages from Telegram (only with the secret header that setup gave Telegram).
//   POST /api/tg/send   a file from the app opened in Telegram. Checked with Telegram's signed initData.
// Cloudflare settings: secret TELEGRAM_BOT_TOKEN (from @BotFather). The first account that presses Start becomes the
// owner (its number is kept in KV "TG" as "owner"; nothing else is kept). TELEGRAM_OWNER_ID, if set, wins over it.
// Only the owner can use the bot. A cron (every 10 min) points the bot at this app as soon as the token is there.

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(msg));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const out = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const appUrl = origin => origin + '/?tg=1';
const owner = async env => String(env.TELEGRAM_OWNER_ID || (env.TG ? await env.TG.get('owner') : '') || '').trim();
const hookSecret = async env => hex(await hmac(String(env.TELEGRAM_BOT_TOKEN).trim(), 'laser-svg-maker webhook')).slice(0, 48);

async function api(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${String(env.TELEGRAM_BOT_TOKEN).trim()}/${method}`,
    body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  let j = {}; try { j = await r.json(); } catch {}
  return j;
}

// Telegram's check for Mini App data: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export async function checkInitData(initData, token, maxAgeS = 86400) {
  if (!initData || !token) return null;
  const p = new URLSearchParams(initData), hash = p.get('hash') || '';
  p.delete('hash');
  const check = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = await hmac('WebAppData', token);
  if (!same(hex(await hmac(secret, check)), hash.toLowerCase())) return null;
  const age = Date.now() / 1000 - Number(p.get('auth_date') || 0);
  if (!(age < maxAgeS)) return null;
  try { return JSON.parse(p.get('user') || 'null'); } catch { return null; }
}

// Points the bot at the app: webhook with a secret header, the menu button, the command list and the bot's texts.
export async function setupBot(env, origin = env.SITE_ORIGIN) {
  if (!origin) throw new Error('Set SITE_ORIGIN for the new Telegram bot.');
  const a = appUrl(origin);
  const hook = await api(env, 'setWebhook', { url: origin + '/api/tg/hook', secret_token: await hookSecret(env), allowed_updates: ['message'] });
  const menu = await api(env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Laser app', web_app: { url: a } } });
  await api(env, 'setMyCommands', { commands: [{ command: 'start', description: 'Open Laser SVG Maker' }] });
  await api(env, 'setMyCommands', { commands: [{ command: 'start', description: 'افتح صانع ملفات الليزر' }], language_code: 'ar' });
  await api(env, 'setMyShortDescription', { short_description: 'Laser SVG Maker by Dr. Saleem Andraws: design laser files and keep them here.' });
  await api(env, 'setMyShortDescription', { short_description: 'صانع ملفات الليزر من د. سليم اندراوس: صمّم ملفات الليزر واحفظها هنا.', language_code: 'ar' });
  await api(env, 'setMyDescription', { description: 'Press Start, then the Laser app button. Design with Laser SVG Maker, and each file you download comes to this chat.' });
  await api(env, 'setMyDescription', { description: 'اضغط ابدأ ثم زر التطبيق. صمّم باستخدام صانع ملفات الليزر، وكل ملف تنزّله يصل إلى هذه المحادثة.', language_code: 'ar' });
  const me = await api(env, 'getMe');
  const wi = (await api(env, 'getWebhookInfo')).result || {};
  return { waiting_messages: wi.pending_update_count ?? null, last_error: wi.last_error_message || null, kv: !!env.TG, ok: !!(hook.ok && menu.ok), webhook: hook.ok ? 'set' : hook.description, menu: menu.ok ? 'set' : menu.description, bot: me.result?.username || null, owner: (await owner(env)) ? 'set' : 'not set' };
}
// Run by the cron: sets the bot up once the token is saved, and again only if the webhook ever points elsewhere.
export async function checkBot(env) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.SITE_ORIGIN) return;
  const origin = new URL(env.SITE_ORIGIN).origin;
  const info = await api(env, 'getWebhookInfo');
  if (info.ok && info.result?.url === origin + '/api/tg/hook') return;
  await setupBot(env, origin);
}

const OK_TYPES = /^(image\/(svg\+xml|png|jpeg)|text\/plain|application\/(xml|dxf|pdf|zip|octet-stream))$/;
const MAX = 45 * 1024 * 1024; // Telegram takes up to 50 MB from bots

export async function telegram(request, env, url) {
  const path = url.pathname;
  if (!env.TELEGRAM_BOT_TOKEN) {
    // Names only (never values), to spot a key saved under a slightly different name.
    const near = Object.keys(env).filter(k => /tele|bot|token/i.test(k));
    return out({ error: 'The Telegram bot is not set up yet.', found_names: near }, 503);
  }
  if (!/^\d{5,}:[\w-]{30,}$/.test(String(env.TELEGRAM_BOT_TOKEN).trim())) return out({ error: 'TELEGRAM_BOT_TOKEN is saved, but it does not look like a bot key (it should be numbers, a colon, then letters).' }, 503);

  if (path === '/api/tg/setup') return out(await setupBot(env, url.origin));
  if (path === '/api/tg/status') {
    const wi = (await api(env, 'getWebhookInfo')).result || {};
    let last = null; try { last = env.TG ? JSON.parse(await env.TG.get('last_hook') || 'null') : null; } catch {}
    return out({ webhook_ok: wi.url === url.origin + '/api/tg/hook', waiting_messages: wi.pending_update_count ?? null,
      last_error: wi.last_error_message || null, last_error_at: wi.last_error_date ? new Date(wi.last_error_date * 1000).toISOString() : null,
      owner: (await owner(env)) ? 'set' : 'not set', last_message: last });
  }

  if (path === '/api/tg/hook') {
    const note = async what => { try { if (env.TG) await env.TG.put('last_hook', JSON.stringify({ at: new Date().toISOString(), what })); } catch {} };
    if (request.method !== 'POST' || !same(request.headers.get('x-telegram-bot-api-secret-token') || '', await hookSecret(env))) { await note('refused: wrong secret header'); return out({ error: 'No.' }, 403); }
    let u = {}; try { u = await request.json(); } catch {}
    const m = u.message; if (!m || !m.from || m.chat?.type !== 'private') { await note('ignored: not a private message'); return out({ ok: true }); }
    const id = String(m.from.id);
    let own = await owner(env), claimed = false;
    if (!own && env.TG) { await env.TG.put('owner', id); own = id; claimed = true; }
    await note(claimed ? 'start: owner saved' : id === own ? 'message from owner' : 'message from someone else');
    if (!own) {
      await api(env, 'sendMessage', { chat_id: m.chat.id, text: `Your Telegram number is ${id}\nرقمك في تيليجرام هو ${id}\n\nSend this number to Claude to finish the setup.` });
    } else if (id !== own) {
      await api(env, 'sendMessage', { chat_id: m.chat.id, text: 'This bot is private.' });
    } else {
      await api(env, 'sendMessage', {
        chat_id: m.chat.id,
        text: (claimed ? 'Done: this bot now works only for your Telegram account.\nتم: هذا البوت يعمل الآن لحسابك فقط.\n\n' : '') + 'Open Laser SVG Maker below. Every Download you press there comes to this chat.\nافتح التطبيق من الزر. كل ملف تنزّله يصل إلى هذه المحادثة.',
        reply_markup: { inline_keyboard: [[{ text: '✏️ Laser SVG Maker', web_app: { url: appUrl(url.origin) } }]] },
      });
    }
    return out({ ok: true });
  }

  if (path === '/api/tg/send') {
    if (request.method !== 'POST') return out({ error: 'Use POST.' }, 405);
    const o = request.headers.get('origin'); let oh = ''; try { oh = new URL(o).host; } catch {}
    if (oh !== url.host) return out({ error: 'Open this from the app page.' }, 403);
    if (Number(request.headers.get('content-length') || 0) > MAX + 400000) return out({ error: 'That file is too big for Telegram (50 MB).' }, 413);
    let form; try { form = await request.formData(); } catch { return out({ error: 'Send the file as a form.' }, 400); }
    const user = await checkInitData(String(form.get('initData') || ''), String(env.TELEGRAM_BOT_TOKEN).trim());
    if (!user) return out({ error: 'Open the app again from the bot in Telegram.' }, 401);
    const own = await owner(env);
    if (!own) return out({ error: 'Setup is not finished: press Start in your bot first.' }, 503);
    if (String(user.id) !== own) return out({ error: 'This bot is private.' }, 403);
    const file = form.get('file');
    if (!(file instanceof File) || !file.size) return out({ error: 'No file.' }, 400);
    if (file.size > MAX) return out({ error: 'That file is too big for Telegram (50 MB).' }, 413);
    const type = (file.type || 'application/octet-stream').split(';')[0];
    if (!OK_TYPES.test(type)) return out({ error: 'That kind of file is not sent.' }, 415);
    const name = String(file.name || 'design').replace(/[\\/:*?"<>|\r\n]+/g, '-').slice(0, 120) || 'design';
    const f = new FormData();
    f.append('chat_id', own);
    f.append('document', new File([await file.arrayBuffer()], name, { type }));
    const cap = String(form.get('caption') || '').slice(0, 900); if (cap) f.append('caption', cap);
    const th = form.get('thumbnail');
    if (th instanceof File && th.size && th.size < 200000 && th.type === 'image/jpeg') f.append('thumbnail', new File([await th.arrayBuffer()], 'thumb.jpg', { type: 'image/jpeg' }));
    const r = await api(env, 'sendDocument', f);
    return r.ok ? out({ ok: true }) : out({ error: 'Telegram did not take the file: ' + String(r.description || 'unknown').slice(0, 160) }, 502);
  }
  return out({ error: 'Not found.' }, 404);
}
