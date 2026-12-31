// Vercel serverless function: proxy + Edge/RAM cache thời tiết Đà Lạt (giảm độ trễ từ ~1000ms xuống <50ms).
const UPSTREAM = 'https://api.open-meteo.com/v1/forecast?latitude=11.9404&longitude=108.4583&current=temperature_2m,relative_humidity_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=4';
const FRESH_MS = 3 * 60 * 1000;
const STALE_MS = 30 * 60 * 1000;

let memCache = null;
let inflight = null;

async function fetchUpstream() {
  if (inflight) return inflight;
  inflight = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const r = await fetch(UPSTREAM, {
        signal: ctrl.signal,
        headers: { 'Accept': 'application/json' }
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (!data || !data.current || !data.daily) throw new Error('Dữ liệu thời tiết không hợp lệ');
      memCache = { data, ts: Date.now() };
      return memCache.data;
    } finally {
      clearTimeout(timer);
      inflight = null;
    }
  })();
  return inflight;
}

function warm() {
  fetchUpstream().catch(() => {});
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'public, s-maxage=180, stale-while-revalidate=900');

  const now = Date.now();
  if (memCache) {
    const age = now - memCache.ts;
    if (age < FRESH_MS) {
      return res.status(200).json({ ...memCache.data, cached: true });
    }
    if (age < STALE_MS) {
      warm();
      return res.status(200).json({ ...memCache.data, cached: true });
    }
  }

  try {
    const data = await fetchUpstream();
    return res.status(200).json({ ...data, cached: false });
  } catch (e) {
    if (memCache) {
      return res.status(200).json({ ...memCache.data, cached: true });
    }
    return res.status(502).json({ error: e.message || 'Không lấy được thời tiết' });
  }
};
module.exports.warm = warm;
