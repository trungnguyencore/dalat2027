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
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const expected = String(process.env.GROUP_PASSCODE || 'dalat2027').trim().toLowerCase();
  const supabaseUrl = String(process.env.SUPABASE_URL || '').trim();
  const supabaseAnonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();
  const hasCloud = Boolean(supabaseUrl && supabaseAnonKey);

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, requirePasscode: true, hasCloud });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = await readBody(req);
  const passcode = String(body.passcode || '').trim().toLowerCase();

  if (!passcode || !safeEqual(passcode, expected)) {
    return res.status(401).json({ ok: false, error: 'Sai mã nhóm. Kiểm tra lại với cả nhóm nhé.' });
  }

  return res.status(200).json({
    ok: true,
    passcode,
    hasCloud,
    supabaseUrl,
    supabaseAnonKey
  });
};
