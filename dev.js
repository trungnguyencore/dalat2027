// Dev server local (không cần npm install):
// Tự động đọc file .env / .env.local ở thư mục gốc hoặc web/ và chạy cả web tĩnh + /api/auth + /api/resolve giống hệt Vercel.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const ROOT = __dirname;
const WEB = path.join(ROOT, 'web');
const PORT = Number(process.env.PORT) || 3000;

function loadEnvFiles() {
  const candidates = [
    path.join(ROOT, '.env'),
    path.join(ROOT, '.env.local'),
    path.join(WEB, '.env'),
    path.join(WEB, '.env.local')
  ];
  const loaded = [];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
    loaded.push(path.relative(ROOT, file));
  }
  return loaded;
}

const loadedEnvs = loadEnvFiles();
const authHandler = require(path.join(WEB, 'api', 'auth.js'));
const resolveHandler = require(path.join(WEB, 'api', 'resolve.js'));
const weatherHandler = require(path.join(WEB, 'api', 'weather.js'));
const sheetHandler = require(path.join(WEB, 'api', 'sheet.js'));
const scanBillHandler = require(path.join(WEB, 'api', 'scan-bill.js'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function wrapRes(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json = obj => {
    if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
    return res;
  };
  return res;
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url || '/', `http://localhost:${PORT}`);
  req.query = Object.fromEntries(u.searchParams.entries());
  wrapRes(res);

  if (u.pathname === '/api/auth') {
    if (!process.env.GROUP_PASSCODE) {
      return res.status(404).json({ ok: false, error: 'Chưa có file .env (đang chạy offline local)' });
    }
    return authHandler(req, res);
  }
  if (u.pathname === '/api/resolve') {
    return resolveHandler(req, res);
  }
  if (u.pathname === '/api/weather') {
    return weatherHandler(req, res);
  }
  if (u.pathname === '/api/sheet') {
    return sheetHandler(req, res);
  }
  if (u.pathname === '/api/scan-bill') {
    return scanBillHandler(req, res);
  }

  const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\/+/, '');
  const segs = rel.split('/').filter(Boolean);
  const blockedStatic = segs.some(s => s.startsWith('.') || s === '..')
    || segs[0] === 'tools'
    || segs[0] === 'api'
    || /\.(sql|xlsx|xls|env|md)$/i.test(rel);
  const full = path.normalize(path.join(WEB, rel));
  const inWeb = full === WEB || full.startsWith(WEB + path.sep);
  if (blockedStatic || !inWeb || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  res.setHeader('Content-Type', MIME[path.extname(full)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  fs.createReadStream(full).pipe(res);
});

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  weatherHandler.warm();
  const hasCloud = Boolean(process.env.GROUP_PASSCODE && process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
  const nets = os.networkInterfaces();
  const lanIps = [];
  for (const name of Object.keys(nets)) {
    for (const ni of nets[name] || []) {
      if (ni.family === 'IPv4' && !ni.internal && !ni.address.startsWith('169.254.')) {
        lanIps.push(`${name}: http://${ni.address}:${PORT}`);
      }
    }
  }
  console.log(`\n  Da Lat 2027 Dev Server -> http://localhost:${PORT}`);
  if (lanIps.length) console.log(`  LAN / Mobile: ${lanIps.join(' | ')}`);
  console.log(`  Env files: ${loadedEnvs.length ? loadedEnvs.join(', ') : '(không có — chạy offline localStorage, mã: dalat2027)'}`);
  console.log(`  Mode:      ${hasCloud ? 'CLOUD (Supabase + /api/auth + /api/sheet + /api/weather + /api/resolve + /api/scan-bill)' : 'LOCAL OFFLINE'}\n`);
});
