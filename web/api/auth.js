// Vercel serverless function: xác thực mã nhóm chung, chống brute-force theo IP và trả cấu hình Supabase từ env.
const crypto = require('node:crypto');

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_FAILS = 15;
const failMap = new Map();

function clientIp(req) {
  const xf = req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip']);
  if (xf) return String(xf).split(',')[0].trim().slice(0, 64);
  return String(req.socket?.remoteAddress || 'local').slice(0, 64);
}

function checkRateLimit(ip) {
  const now = Date.now();
  const rec = failMap.get(ip);
  if (!rec) return { blocked: false };
  const fresh = rec.filter(ts => now - ts < RATE_WINDOW_MS);
  if (fresh.length) failMap.set(ip, fresh);
  else failMap.delete(ip);
  return { blocked: fresh.length >= RATE_MAX_FAILS, retrySec: fresh.length ? Math.ceil((RATE_WINDOW_MS - (now - fresh[0])) / 1000) : 0 };
}

function recordFail(ip) {
  const now = Date.now();
  const list = (failMap.get(ip) || []).filter(ts => now - ts < RATE_WINDOW_MS);
  list.push(now);
  failMap.set(ip, list);
  if (failMap.size > 500) {
    const firstKey = failMap.keys().next().value;
    if (firstKey) failMap.delete(firstKey);
  }
}

function readBody(req) {
  return new Promise(resolve => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    if (typeof req.body === 'string') {
      try { return resolve(JSON.parse(req.body || '{}')); } catch { return resolve({}); }
    }
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 4096) req.destroy();
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a), 'utf8');
  const bb = Buffer.from(String(b), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

async function handler(req, res) {
  const t0 = performance.now();
  const reply = (code, payload) => {
    const ms = Math.max(1, Math.round(performance.now() - t0));
    res.setHeader('Server-Timing', `auth;dur=${ms}`);
    return res.status(code).json({ ...payload, ms });
  };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const expected = String(process.env.GROUP_PASSCODE || '').trim().toLowerCase();
  const supabaseUrl = String(process.env.SUPABASE_URL || '').trim();
  const supabaseAnonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();
  const hasCloud = Boolean(supabaseUrl && supabaseAnonKey);

  if (!expected) {
    return reply(500, { ok: false, error: 'Chưa cấu hình GROUP_PASSCODE trong biến môi trường.' });
  }

  if (req.method === 'GET') {
    return reply(200, { ok: true, requirePasscode: true, hasCloud });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return reply(405, { ok: false, error: 'Method not allowed' });
  }

  const ip = clientIp(req);
  const rl = checkRateLimit(ip);
  if (rl.blocked) {
    res.setHeader('Retry-After', String(rl.retrySec || 60));
    return reply(429, { ok: false, error: 'Thử sai quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.' });
  }

  const body = await readBody(req);
  const passcode = String(body.passcode || '').trim().slice(0, 128).toLowerCase();

  if (!passcode || !safeEqual(passcode, expected)) {
    recordFail(ip);
    return reply(401, { ok: false, error: 'Sai mã nhóm. Kiểm tra lại với cả nhóm nhé.' });
  }

  failMap.delete(ip);
  return reply(200, {
    ok: true,
    passcode,
    hasCloud,
    supabaseUrl,
    supabaseAnonKey
  });
}

handler._resetRateLimit = () => failMap.clear();
module.exports = handler;
