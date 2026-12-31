// Vercel serverless function: Proxy read-only Google Sheets (render native HTML, KHÔNG lộ link/ID ra F12).
// - GET  /api/sheet?action=data         (header x-group-code) -> JSON các ô, merge, màu sắc, KHÔNG có URL/ID.
// - POST /api/sheet {action:'ticket'}   (body passcode, mode) -> vé HMAC ngắn hạn 45s, KHÔNG có URL/ID.
// - GET  /api/sheet?action=go&mode=...&ticket=...             -> 302 chuyển hướng tạm sang Google Sheets.
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const CACHE_TTL_MS = 60 * 1000;
const TICKET_TTL_MS = 45 * 1000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_XLSX_BYTES = 5 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 12 * 1024 * 1024;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_FAILS = 12;
const failMap = new Map();
const usedTickets = new Map();
let sheetMetaCache = { meta: null, at: 0 };
let workbookCache = { id: '', parsed: null, at: 0 };

function clientIp(req) {
  const xf = req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip']);
  if (xf) return String(xf).split(',')[0].trim().slice(0, 64);
  return String(req.socket?.remoteAddress || 'local').slice(0, 64);
}

function checkRateLimit(ip) {
  const now = Date.now();
  const rec = failMap.get(ip);
  if (!rec) return { blocked: false, retrySec: 0 };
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

async function fetchWithTimeout(url, opts = {}, ms = FETCH_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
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

function extractSheetMeta(raw) {
  const s = String(raw || '').trim();
  if (!s || !s.startsWith('https://docs.google.com/spreadsheets/d/')) return null;
  const m = s.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]{15,120})(?:[/?#]|$)/);
  if (!m) return null;
  const gm = s.match(/[?&#]gid=(\d+)/);
  return { id: m[1], gid: gm ? gm[1] : '' };
}

async function resolveServerSheetMeta(expectedPasscode, forceRefresh = false) {
  const envRaw = String(process.env.PRIVATE_SHEET_URL || process.env.GOOGLE_SHEET_URL || '').trim();
  const envMeta = extractSheetMeta(envRaw);
  if (envMeta) return envMeta;

  if (!forceRefresh && sheetMetaCache.meta && (Date.now() - sheetMetaCache.at) < CACHE_TTL_MS) {
    return sheetMetaCache.meta;
  }
  const supaUrl = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supaKey = String(process.env.SUPABASE_ANON_KEY || '').trim();
  if (!supaUrl || !supaKey || !expectedPasscode) return null;

  const r = await fetchWithTimeout(`${supaUrl}/rest/v1/kv?id=eq.cfg%3AsheetUrl&select=data`, {
    headers: {
      apikey: supaKey,
      Authorization: `Bearer ${supaKey}`,
      'x-group-code': expectedPasscode
    }
  });
  if (!r.ok) return null;
  const rows = await r.json().catch(() => []);
  const url = String(rows?.[0]?.data?.url || '').trim();
  const meta = extractSheetMeta(url);
  sheetMetaCache = { meta, at: Date.now() };
  return meta;
}

function signTicket(passcode, mode, exp, nonce) {
  return crypto
    .createHmac('sha256', String(passcode))
    .update(`${mode}:${exp}:${nonce}`)
    .digest('base64url');
}

function createTicket(passcode, mode) {
  const exp = Date.now() + TICKET_TTL_MS;
  const nonce = crypto.randomBytes(10).toString('base64url');
  const sig = signTicket(passcode, mode, exp, nonce);
  return `${exp}.${nonce}.${sig}`;
}

function verifyTicket(passcode, mode, token, consume = false) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  const now = Date.now();
  if (!Number.isFinite(exp) || exp < now || !nonce || !sig) return false;
  if (usedTickets.has(nonce)) return false;
  const expectedSig = signTicket(passcode, mode, exp, nonce);
  if (!safeEqual(sig, expectedSig)) return false;
  if (consume) {
    usedTickets.set(nonce, exp);
    if (usedTickets.size > 200) {
      for (const [k, v] of usedTickets) if (v < now) usedTickets.delete(k);
    }
  }
  return true;
}

// ---------- Pure-Node XLSX Parser (zero external deps) ----------
function decodeXml(s) {
  return String(s ?? '').replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e) => {
    if (e === 'amp') return '&';
    if (e === 'lt') return '<';
    if (e === 'gt') return '>';
    if (e === 'quot') return '"';
    if (e === 'apos') return "'";
    if (e.startsWith('#x')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(parseInt(e.slice(1), 10));
    return _;
  });
}

function parseAttrs(str) {
  const out = {};
  const rx = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;
  let m;
  while ((m = rx.exec(str))) out[m[1]] = decodeXml(m[2]);
  return out;
}

function unzipBuffer(buf) {
  const eocdSig = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const eocd = buf.lastIndexOf(eocdSig);
  if (eocd < 0) throw new Error('File bảng tính không đúng định dạng ZIP/XLSX.');
  const cdOff = buf.readUInt32LE(eocd + 16);
  const cdCount = buf.readUInt16LE(eocd + 10);
  const entries = {};
  let off = cdOff;
  let totalUncompressed = 0;
  for (let i = 0; i < cdCount; i++) {
    if (off + 46 > buf.length) break;
    const cm = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const uncompSize = buf.readUInt32LE(off + 24);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    if (uncompSize > MAX_UNCOMPRESSED_BYTES) throw new Error('Entry bảng tính vượt quá giới hạn an toàn.');
    if (localOff + 30 > buf.length) throw new Error('Cấu trúc ZIP bảng tính không hợp lệ.');
    const name = buf.slice(off + 46, off + 46 + nameLen).toString('utf8');
    const lNameLen = buf.readUInt16LE(localOff + 26);
    const lExtraLen = buf.readUInt16LE(localOff + 28);
    const start = localOff + 30 + lNameLen + lExtraLen;
    if (start + compSize > buf.length) throw new Error('Dữ liệu ZIP bảng tính bị cắt cụt.');
    const raw = buf.slice(start, start + compSize);
    if (cm === 8) {
      const inflated = zlib.inflateRawSync(raw, { maxOutputLength: MAX_UNCOMPRESSED_BYTES });
      totalUncompressed += inflated.length;
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) throw new Error('Dữ liệu giải nén bảng tính vượt giới hạn 12 MB.');
      entries[name] = inflated.toString('utf8');
    } else if (cm === 0) {
      totalUncompressed += raw.length;
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) throw new Error('Dữ liệu bảng tính vượt giới hạn 12 MB.');
      entries[name] = raw.toString('utf8');
    }
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function colToIdx(letters) {
  let n = 0;
  for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
  return n - 1;
}

function parseCellRef(ref) {
  const m = String(ref || '').match(/^([A-Z]+)(\d+)$/);
  if (!m) return null;
  return { c: colToIdx(m[1]), r: Number(m[2]) - 1 };
}

function normalizeHex(rgb) {
  if (!rgb) return '';
  let h = String(rgb).replace(/^#/, '').trim().toUpperCase();
  if (h.length === 8) {
    if (h.slice(0, 2) === '00') return '';
    h = h.slice(2);
  }
  if (/^[0-9A-F]{6}$/.test(h)) return '#' + h;
  return '';
}

function parseThemeColors(xml) {
  const defaults = ['#FFFFFF', '#000000', '#FFFFFF', '#000000', '#4285F4', '#EA4335', '#FBBC04', '#34A853', '#FF6D01', '#46BDC6', '#1155CC', '#1155CC'];
  if (!xml) return defaults;
  const order = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
  order.forEach((tag, idx) => {
    const m = xml.match(new RegExp(`<a:${tag}>([\\s\\S]*?)</a:${tag}>`));
    if (!m) return;
    const srgb = m[1].match(/srgbClr[^>]*val="([0-9A-Fa-f]{6})"/);
    if (srgb) defaults[idx] = '#' + srgb[1].toUpperCase();
  });
  return defaults;
}

function resolveColor(tagAttrs, themeColors) {
  if (!tagAttrs) return '';
  if (tagAttrs.rgb) return normalizeHex(tagAttrs.rgb);
  if (tagAttrs.theme !== undefined) {
    const ti = Number(tagAttrs.theme);
    const base = themeColors[ti] || '';
    if (!base) return '';
    if (tagAttrs.tint !== undefined) {
      const tint = Number(tagAttrs.tint);
      if (Number.isFinite(tint) && tint !== 0) {
        let r = parseInt(base.slice(1, 3), 16);
        let g = parseInt(base.slice(3, 5), 16);
        let b = parseInt(base.slice(5, 7), 16);
        if (tint > 0) {
          r = Math.round(r + (255 - r) * tint);
          g = Math.round(g + (255 - g) * tint);
          b = Math.round(b + (255 - b) * tint);
        } else {
          r = Math.round(r * (1 + tint));
          g = Math.round(g * (1 + tint));
          b = Math.round(b * (1 + tint));
        }
        return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('').toUpperCase();
      }
    }
    return base;
  }
  return '';
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const out = [];
  const siRx = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = siRx.exec(xml))) {
    const inner = m[1];
    let text = '';
    const tRx = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let tm;
    while ((tm = tRx.exec(inner))) text += decodeXml(tm[1]);
    out.push(text);
  }
  return out;
}

function parseStyles(xml, themeColors) {
  const numFmts = {};
  const fonts = [];
  const fills = [];
  const cellXfs = [];
  if (!xml) return { numFmts, fonts, fills, cellXfs };

  const nfSec = xml.match(/<numFmts[^>]*>([\s\S]*?)<\/numFmts>/);
  if (nfSec) {
    const rx = /<numFmt\s+([^>]*?)\/>/g;
    let m;
    while ((m = rx.exec(nfSec[1]))) {
      const a = parseAttrs(m[1]);
      if (a.numFmtId !== undefined && a.formatCode) numFmts[Number(a.numFmtId)] = a.formatCode;
    }
  }

  const fontSec = xml.match(/<fonts[^>]*>([\s\S]*?)<\/fonts>/);
  if (fontSec) {
    const rx = /<font(?:\s[^>]*)?>([\s\S]*?)<\/font>|<font\/>/g;
    let m;
    while ((m = rx.exec(fontSec[1]))) {
      const inner = m[1] || '';
      const bold = /<b(?:\s[^>]*)?\/>|<b\s+val="(?:1|true)"\/>/i.test(inner) && !/<b\s+val="(?:0|false)"\/>/i.test(inner);
      const italic = /<i(?:\s[^>]*)?\/>|<i\s+val="(?:1|true)"\/>/i.test(inner) && !/<i\s+val="(?:0|false)"\/>/i.test(inner);
      const szM = inner.match(/<sz\s+val="([^"]+)"/);
      const colM = inner.match(/<color\s+([^>]*?)\/>/);
      fonts.push({
        b: bold,
        i: italic,
        sz: szM ? Math.round(Number(szM[1])) : 10,
        fg: colM ? resolveColor(parseAttrs(colM[1]), themeColors) : ''
      });
    }
  }

  const fillSec = xml.match(/<fills[^>]*>([\s\S]*?)<\/fills>/);
  if (fillSec) {
    const rx = /<fill(?:\s[^>]*)?>([\s\S]*?)<\/fill>|<fill\/>/g;
    let m;
    while ((m = rx.exec(fillSec[1]))) {
      const inner = m[1] || '';
      const pf = inner.match(/<patternFill\s+([^>]*?)>([\s\S]*?)<\/patternFill>|<patternFill\s+([^>]*?)\/>/);
      let bg = '';
      if (pf) {
        const pa = parseAttrs(pf[1] || pf[3] || '');
        if (pa.patternType === 'solid' && pf[2]) {
          const fgM = pf[2].match(/<fgColor\s+([^>]*?)\/>/);
          if (fgM) bg = resolveColor(parseAttrs(fgM[1]), themeColors);
        }
      }
      fills.push(bg);
    }
  }

  const xfSec = xml.match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/);
  if (xfSec) {
    const rx = /<xf\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/xf>)/g;
    let m;
    while ((m = rx.exec(xfSec[1]))) {
      const a = parseAttrs(m[1]);
      const inner = m[2] || '';
      const alM = inner.match(/<alignment\s+([^>]*?)\/>/);
      const al = alM ? parseAttrs(alM[1]) : {};
      cellXfs.push({
        numFmtId: Number(a.numFmtId || 0),
        fontId: Number(a.fontId || 0),
        fillId: Number(a.fillId || 0),
        ha: al.horizontal || '',
        va: al.vertical || '',
        wrap: al.wrapText === '1' || al.wrapText === 'true'
      });
    }
  }
  return { numFmts, fonts, fills, cellXfs };
}

function formatExcelNumber(rawVal, numFmtId, numFmts) {
  const n = Number(rawVal);
  if (!Number.isFinite(n)) return String(rawVal ?? '');
  const fmt = String(numFmts[numFmtId] || '');
  const isDate = (numFmtId >= 14 && numFmtId <= 22) || (/d/i.test(fmt) && /m/i.test(fmt) && !/#/.test(fmt));
  if (isDate && n > 20000 && n < 100000) {
    const dt = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000);
    const D = dt.getUTCDate(), M = dt.getUTCMonth() + 1, Y = dt.getUTCFullYear();
    const prefixM = fmt.match(/^"([^"]+)"/);
    const prefix = prefixM ? prefixM[1] : '';
    return `${prefix}${D}/${M}/${Y}`;
  }
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  return String(Math.round(n * 100) / 100);
}

function parseWorksheet(xml, sharedStrings, styles) {
  const colWidths = [];
  const colsSec = xml.match(/<cols>([\s\S]*?)<\/cols>/);
  if (colsSec) {
    const rx = /<col\s+([^>]*?)\/>/g;
    let m;
    while ((m = rx.exec(colsSec[1]))) {
      const a = parseAttrs(m[1]);
      const min = Math.max(0, Number(a.min || 1) - 1);
      const max = Math.max(min, Number(a.max || min + 1) - 1);
      const w = Number(a.width || 0);
      if (w > 0) for (let c = min; c <= max && c < 40; c++) colWidths[c] = Math.round(w * 8.2);
    }
  }

  const merges = [];
  const mcSec = xml.match(/<mergeCells[^>]*>([\s\S]*?)<\/mergeCells>/);
  if (mcSec) {
    const rx = /<mergeCell\s+ref="([A-Z]+\d+):([A-Z]+\d+)"\s*\/>/g;
    let m;
    while ((m = rx.exec(mcSec[1]))) {
      const a = parseCellRef(m[1]), b = parseCellRef(m[2]);
      if (a && b) merges.push({ r1: a.r, c1: a.c, r2: b.r, c2: b.c });
    }
  }

  const cells = [];
  let maxRow = 0, maxCol = 0;
  const sdSec = xml.match(/<sheetData>([\s\S]*?)<\/sheetData>/);
  if (sdSec) {
    const cRx = /<c\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while ((cm = cRx.exec(sdSec[1]))) {
      const a = parseAttrs(cm[1]);
      const ref = parseCellRef(a.r);
      if (!ref || ref.r > 250 || ref.c > 40) continue;
      const inner = cm[2] || '';
      const si = a.s !== undefined ? Number(a.s) : -1;
      const xf = si >= 0 ? styles.cellXfs[si] : null;
      const font = xf ? styles.fonts[xf.fontId] : null;
      const bg = xf ? (styles.fills[xf.fillId] || '') : '';

      let val = '';
      const t = a.t || '';
      if (t === 's') {
        const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
        if (vm) val = sharedStrings[Number(vm[1])] ?? '';
      } else if (t === 'inlineStr') {
        const tRx = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
        let tm;
        while ((tm = tRx.exec(inner))) val += decodeXml(tm[1]);
      } else if (t === 'str') {
        const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
        if (vm) val = decodeXml(vm[1]);
      } else {
        const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
        if (vm) val = formatExcelNumber(vm[1], xf ? xf.numFmtId : 0, styles.numFmts);
      }

      const hasBg = Boolean(bg && bg !== '#FFFFFF');
      const hasVal = String(val).trim() !== '';
      if (!hasVal && !hasBg) continue;

      const cell = { r: ref.r, c: ref.c };
      if (hasVal) cell.v = String(val);
      if (hasBg) cell.bg = bg;
      if (font?.fg && font.fg !== '#000000') cell.fg = font.fg;
      if (font?.b) cell.b = 1;
      if (font?.i) cell.i = 1;
      if (font?.sz && font.sz !== 10) cell.sz = Math.min(22, Math.max(9, font.sz));
      if (xf?.ha) cell.ha = xf.ha;
      cells.push(cell);
      if (ref.r + 1 > maxRow) maxRow = ref.r + 1;
      if (ref.c + 1 > maxCol) maxCol = ref.c + 1;
    }
  }

  for (const mg of merges) {
    if (mg.r2 + 1 > maxRow) maxRow = mg.r2 + 1;
    if (mg.c2 + 1 > maxCol) maxCol = mg.c2 + 1;
  }

  // Giữ gọn khung bảng tối đa (bỏ cột/hàng trắng thừa ở rìa phải/dưới)
  const usedCols = cells.reduce((mx, cl) => Math.max(mx, cl.c + 1), 0);
  const usedRows = cells.reduce((mx, cl) => Math.max(mx, cl.r + 1), 0);
  const mergeCols = merges.reduce((mx, mg) => {
    const hasContent = cells.some(cl => cl.r >= mg.r1 && cl.r <= mg.r2 && cl.c >= mg.c1 && cl.c <= mg.c2);
    return hasContent ? Math.max(mx, mg.c2 + 1) : mx;
  }, 0);
  const mergeRows = merges.reduce((mx, mg) => {
    const hasContent = cells.some(cl => cl.r >= mg.r1 && cl.r <= mg.r2 && cl.c >= mg.c1 && cl.c <= mg.c2);
    return hasContent ? Math.max(mx, mg.r2 + 1) : mx;
  }, 0);

  return {
    maxRow: Math.max(usedRows, mergeRows),
    maxCol: Math.max(usedCols, mergeCols),
    colWidths,
    merges,
    cells
  };
}

function parseXlsxBuffer(buf) {
  const files = unzipBuffer(buf);
  const wbXml = files['xl/workbook.xml'] || '';
  const relXml = files['xl/_rels/workbook.xml.rels'] || '';
  const relMap = {};
  const relRx = /<Relationship\s+([^>]*?)\/>/g;
  let rm;
  while ((rm = relRx.exec(relXml))) {
    const a = parseAttrs(rm[1]);
    if (a.Id && a.Target) relMap[a.Id] = a.Target.replace(/^\/+/, '');
  }

  const themeColors = parseThemeColors(files['xl/theme/theme1.xml'] || '');
  const sharedStrings = parseSharedStrings(files['xl/sharedStrings.xml'] || '');
  const styles = parseStyles(files['xl/styles.xml'] || '', themeColors);

  const sheets = [];
  const shRx = /<sheet\s+([^>]*?)\/>/g;
  let sm;
  while ((sm = shRx.exec(wbXml))) {
    const a = parseAttrs(sm[1]);
    if (a.state === 'hidden' || a.state === 'veryHidden') continue;
    const rid = a['r:id'] || '';
    const relTarget = relMap[rid] || '';
    if (!relTarget) continue;
    const pathKey = relTarget.startsWith('xl/') ? relTarget : `xl/${relTarget}`;
    const shXml = files[pathKey];
    if (!shXml) continue;
    const parsed = parseWorksheet(shXml, sharedStrings, styles);
    sheets.push({
      name: a.name || `Sheet ${sheets.length + 1}`,
      ...parsed
    });
  }
  return { sheets };
}

async function fetchParsedWorkbook(meta, forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && workbookCache.parsed && workbookCache.id === meta.id && (now - workbookCache.at) < CACHE_TTL_MS) {
    return { parsed: workbookCache.parsed, cached: true, updatedAt: workbookCache.at };
  }
  const exportUrl = `https://docs.google.com/spreadsheets/d/${meta.id}/export?format=xlsx`;
  const r = await fetchWithTimeout(exportUrl, { redirect: 'follow' });
  if (!r.ok) throw new Error(`Không tải được Google Sheets (HTTP ${r.status}). Kiểm tra quyền chia sẻ.`);
  const cl = Number(r.headers.get('content-length') || 0);
  if (cl > MAX_XLSX_BYTES) throw new Error('File Google Sheets vượt quá giới hạn 5 MB.');
  const arr = await r.arrayBuffer();
  if (arr.byteLength > MAX_XLSX_BYTES) throw new Error('File Google Sheets vượt quá giới hạn 5 MB.');
  const parsed = parseXlsxBuffer(Buffer.from(arr));
  workbookCache = { id: meta.id, parsed, at: Date.now() };
  return { parsed, cached: false, updatedAt: workbookCache.at };
}

async function handler(req, res) {
  const t0 = performance.now();
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');

  const reply = (code, payload) => {
    const ms = Math.max(1, Math.round(performance.now() - t0));
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Server-Timing', `sheet;dur=${ms}`);
    return res.status(code).json({ ...payload, ms });
  };

  const expected = String(process.env.GROUP_PASSCODE || '').trim().toLowerCase();
  if (!expected) {
    return reply(500, { ok: false, error: 'Chưa cấu hình GROUP_PASSCODE.' });
  }

  const q = req.query || {};

  // POST: xin vé mở/chỉnh sửa Google Sheets (phải xác thực lại mật khẩu nhóm + chống brute-force)
  if (req.method === 'POST') {
    const ip = clientIp(req);
    const rl = checkRateLimit(ip);
    if (rl.blocked) {
      res.setHeader('Retry-After', String(rl.retrySec || 60));
      return reply(429, { ok: false, error: 'Thử sai quá nhiều lần. Vui lòng đợi ít phút.' });
    }
    const body = await readBody(req);
    const code = String(body.passcode || '').trim().slice(0, 128).toLowerCase();
    if (!code || !safeEqual(code, expected)) {
      recordFail(ip);
      return reply(401, { ok: false, error: 'Sai mật khẩu nhóm. Vui lòng thử lại.' });
    }
    failMap.delete(ip);
    const mode = body.mode === 'edit' ? 'edit' : 'view';
    const meta = await resolveServerSheetMeta(expected, false);
    if (!meta) {
      return reply(404, { ok: false, error: 'Chưa cấu hình PRIVATE_SHEET_URL trên server.' });
    }
    const ticket = createTicket(expected, mode);
    return reply(200, { ok: true, ticket, mode, expiresIn: Math.round(TICKET_TTL_MS / 1000) });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return reply(405, { ok: false, error: 'Method not allowed' });
  }

  const action = String(q.action || 'data');

  // GET ?action=go: dùng vé HMAC ngắn hạn để redirect 302 (không nhúng link vào DOM/F12)
  if (action === 'go') {
    const mode = q.mode === 'edit' ? 'edit' : 'view';
    const ticket = String(q.ticket || '');
    if (!verifyTicket(expected, mode, ticket, true)) {
      res.writeHead(401, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY'
      });
      res.end('<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Hết hạn phiên</title></head><body style="font-family:system-ui;padding:40px;text-align:center"><h2>Phiên mở Google Sheets đã hết hạn hoặc không hợp lệ</h2><p>Vui lòng quay lại web Đà Lạt 2027 và xác nhận lại mật khẩu nhóm.</p></body></html>');
      return;
    }
    const meta = await resolveServerSheetMeta(expected, false);
    if (!meta) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Sheet not configured');
      return;
    }
    const dest = mode === 'edit'
      ? `https://docs.google.com/spreadsheets/d/${meta.id}/edit${meta.gid ? `?gid=${meta.gid}#gid=${meta.gid}` : ''}`
      : `https://docs.google.com/spreadsheets/d/${meta.id}/view${meta.gid ? `#gid=${meta.gid}` : ''}`;
    res.writeHead(302, {
      Location: dest,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer'
    });
    res.end();
    return;
  }

  // GET ?action=data: trả dữ liệu bảng tính dạng JSON read-only (yêu cầu header x-group-code)
  const code = String(req.headers['x-group-code'] || '').trim().toLowerCase();
  if (!code || !safeEqual(code, expected)) {
    return reply(401, { ok: false, error: 'Cần xác thực mã nhóm.' });
  }
  const forceRefresh = q.refresh === '1' || q.refresh === 'true';
  try {
    const meta = await resolveServerSheetMeta(expected, forceRefresh);
    if (!meta) {
      return reply(404, { ok: false, error: 'Chưa cấu hình Google Sheets trên server.' });
    }
    const { parsed, cached, updatedAt } = await fetchParsedWorkbook(meta, forceRefresh);
    return reply(200, { ok: true, sheets: parsed.sheets, cached, updatedAt });
  } catch (err) {
    return reply(502, { ok: false, error: err?.message || 'Lỗi tải dữ liệu bảng tính.' });
  }
}

handler.parseXlsxBuffer = parseXlsxBuffer;
handler.extractSheetMeta = extractSheetMeta;
handler.createTicket = createTicket;
handler.verifyTicket = verifyTicket;
handler._resetRateLimit = () => { failMap.clear(); usedTickets.clear(); };

module.exports = handler;
