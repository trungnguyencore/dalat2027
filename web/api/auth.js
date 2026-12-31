// Vercel serverless function: xác thực mã nhóm chung và trả cấu hình Supabase từ env (nếu có).
const crypto = require('crypto');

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

module.exports = async (req, res) => {
  const t0 = performance.now();
  const reply = (code, payload) => {
    const ms = Math.max(1, Math.round(performance.now() - t0));
    res.setHeader('Server-Timing', `auth;dur=${ms}`);
    return res.status(code).json({...payload, ms});
  };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const expected = String(process.env.GROUP_PASSCODE || '').trim().toLowerCase();
  const supabaseUrl = String(process.env.SUPABASE_URL || '').trim();
  const supabaseAnonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();
  const privateSheetUrl = String(process.env.PRIVATE_SHEET_URL || process.env.GOOGLE_SHEET_URL || '').trim();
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

  const body = await readBody(req);
  const passcode = String(body.passcode || '').trim().toLowerCase();

  if (!passcode || !safeEqual(passcode, expected)) {
    return reply(401, { ok: false, error: 'Sai mã nhóm. Kiểm tra lại với cả nhóm nhé.' });
  }

  return reply(200, {
    ok: true,
    passcode,
    hasCloud,
    supabaseUrl,
    supabaseAnonKey,
    privateSheetUrl
  });
};
