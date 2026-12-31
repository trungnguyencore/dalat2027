// Vercel serverless function: proxy + RAM cache thời tiết Đà Lạt chuẩn đúng 5 ngày lịch trình 11/01 – 15/01/2027.
const TRIP_START = '2027-01-11';
const TRIP_END = '2027-01-15';
const EXPECTED_DATES = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'];
const BASE_QS = 'latitude=11.9404&longitude=108.4583&timezone=Asia%2FHo_Chi_Minh';
const UPSTREAM_FORECAST = `https://api.open-meteo.com/v1/forecast?${BASE_QS}&current=temperature_2m,relative_humidity_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&start_date=${TRIP_START}&end_date=${TRIP_END}`;
const UPSTREAM_ARCHIVE = `https://archive-api.open-meteo.com/v1/archive?${BASE_QS}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&start_date=${TRIP_START}&end_date=${TRIP_END}`;
const FRESH_MS = 2 * 60 * 1000;
const STALE_MS = 15 * 60 * 1000;

let memCache = null;
let inflight = null;

function hasExactTripDates(data) {
  const times = data && data.daily && data.daily.time;
  return Array.isArray(times) && times.length === EXPECTED_DATES.length && EXPECTED_DATES.every((d, i) => times[i] === d);
}

async function fetchJson(url, timeoutMs = 5500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'Accept': 'application/json' }
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchUpstream() {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      let data = null;
      let sourceMode = 'forecast';
      try {
        const fc = await fetchJson(UPSTREAM_FORECAST);
        if (hasExactTripDates(fc)) data = fc;
      } catch {}

      if (!data) {
        const arch = await fetchJson(UPSTREAM_ARCHIVE);
        if (!hasExactTripDates(arch)) throw new Error('Dữ liệu thời tiết không khớp khung ngày 11–15/01/2027');
        const probs = (arch.daily.precipitation_sum || []).map(mm => Math.min(100, Math.round((Number(mm) || 0) * 18)));
        arch.daily.precipitation_probability_max = probs;
        data = arch;
        sourceMode = 'archive';
      }

      memCache = { data, sourceMode, ts: Date.now() };
      return memCache;
    } finally {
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

  let forceRefresh = Boolean(req.query && (req.query.refresh === '1' || req.query.refresh === 'true'));
  if (!forceRefresh && req.url && /[?&]refresh=(?:1|true)\b/.test(req.url)) forceRefresh = true;

  const sendPayload = (entry, cached) => res.status(200).json({
    ...entry.data,
    range: [TRIP_START, TRIP_END],
    sourceMode: entry.sourceMode || 'forecast',
    checkedAt: entry.ts,
    cached
  });

  if (forceRefresh) {
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
    const now = Date.now();
    if (memCache && hasExactTripDates(memCache.data)) {
      const age = now - memCache.ts;
      if (age < FRESH_MS) return sendPayload(memCache, true);
      if (age < STALE_MS) {
        warm();
        return sendPayload(memCache, true);
      }
    }
  }

  try {
    const entry = await fetchUpstream();
    return sendPayload(entry, false);
  } catch (e) {
    if (memCache && hasExactTripDates(memCache.data)) {
      return sendPayload(memCache, true);
    }
    return res.status(502).json({ error: e.message || 'Không lấy được thời tiết 11–15/01/2027' });
  }
};
module.exports.warm = warm;
module.exports.EXPECTED_DATES = EXPECTED_DATES;
module.exports.hasExactTripDates = hasExactTripDates;
