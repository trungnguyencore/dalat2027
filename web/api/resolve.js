// Vercel serverless function: đọc link Google Maps (kể cả link rút gọn maps.app.goo.gl) và trả về tên + toạ độ.
const ALLOWED = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|www\.google\.com\/maps|google\.com\/maps|maps\.google\.com)\//i;

function parse(u) {
  let lat = null, lng = null, name = '';
  let m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);      // toạ độ chính xác của địa điểm
  if (m) { lat = +m[1]; lng = +m[2]; }
  if (lat == null) { m = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/); if (m) { lat = +m[1]; lng = +m[2]; } }
  m = u.match(/\/maps\/place\/([^/@?]+)/);
  if (m) { try { name = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch { name = m[1]; } }
  return {lat, lng, name};
}

async function resolve(input) {
  if (!ALLOWED.test(input)) throw new Error('Chỉ nhận link Google Maps');
  let url = input;
  for (let i = 0; i < 5; i++) {
    const p = parse(url);
    if (p.lat != null && /\/maps\/place\//.test(url)) return {...p, url};
    const r = await fetch(url, {redirect: 'manual', headers: {'User-Agent': 'Mozilla/5.0'}});
    const loc = r.headers.get('location');
    if (!loc) break;
    url = new URL(loc, url).toString();
    if (!/^https:\/\/([a-z.]*google\.com|maps\.app\.goo\.gl|goo\.gl)\//i.test(url)) break;
  }
  const p = parse(url);
  if (p.lat == null) throw new Error('Không đọc được toạ độ từ link này');
  return {...p, url};
}

module.exports = async (req, res) => {
  const t0 = performance.now();
  res.setHeader('Access-Control-Allow-Origin', '*');
  const u = (req.query && req.query.url) || new URL(req.url, 'http://x').searchParams.get('url') || '';
  try {
    const out = await resolve(String(u).slice(0, 600));
    const ms = Math.max(1, Math.round(performance.now() - t0));
    res.setHeader('Server-Timing', `resolve;dur=${ms}`);
    res.status(200).json({...out, ms});
  } catch (e) {
    const ms = Math.max(1, Math.round(performance.now() - t0));
    res.setHeader('Server-Timing', `resolve;dur=${ms}`);
    res.status(400).json({error: e.message, ms});
  }
};
module.exports.resolve = resolve;
