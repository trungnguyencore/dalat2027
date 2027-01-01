// Vercel serverless function: đọc ảnh bill / ghi chú thực chi Đà Lạt 2027.
// Ưu tiên Google Gemini API (ổn định & nhanh với ảnh bill tiếng Việt), tự fallback sang NVIDIA Build API nếu cần.
const crypto = require('crypto');

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODEL = 'gemini-flash-latest';

const NVIDIA_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions';
const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-super-vl-120b-a12b';
const FALLBACK_NVIDIA_MODEL = 'qwen/qwen4-35b-a3b';

const VALID_CATS = new Set(['an', 'cafe', 'nhau', 'xe', 'o', 've', 'khac']);
const MAX_BODY_BYTES = 4 * 1024 * 1024;

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    if (typeof req.body === 'string') {
      try { return resolve(JSON.parse(req.body || '{}')); } catch { return resolve({}); }
    }
    let raw = '';
    let bytes = 0;
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('BODY_TOO_LARGE'));
        return;
      }
      raw += chunk;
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

function extractJsonObject(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  try { return JSON.parse(raw); } catch {}
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    try { return JSON.parse(fenced[1].trim()); } catch {}
  }
  const first = raw.indexOf('{');
  const last = raw.lastIndexOf('}');
  if (first >= 0 && last > first) {
    try { return JSON.parse(raw.slice(first, last + 1)); } catch {}
  }
  return null;
}

function toAmountK(val) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val > 0 ? Math.round(val * 10) / 10 : 0;
  }
  const s = String(val || '').trim().toLowerCase().replace(/[^\d.,]/g, '');
  if (!s) return 0;
  let num = 0;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    num = Number(s.replace(/\./g, '').replace(',', '.'));
  } else {
    num = Number(s.replace(',', '.'));
  }
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 10) / 10;
}

function normalizeOutput(obj, validMemberIds) {
  if (!obj || typeof obj !== 'object') return null;
  const title = String(obj.title || obj.merchant || obj.name || '').trim().slice(0, 80);
  let amountK = toAmountK(obj.amount_k ?? obj.total_k ?? obj.amount ?? 0);
  const rawCat = String(obj.cat || obj.category || 'khac').trim().toLowerCase();
  const cat = VALID_CATS.has(rawCat) ? rawCat : 'khac';

  let date = String(obj.date || '').trim().slice(0, 16);
  const dm = date.match(/(\d{1,2})[\/\-](\d{1,2})/);
  date = dm ? `${dm[1].padStart(2, '0')}/${dm[2].padStart(2, '0')}` : '';

  const items = Array.isArray(obj.items)
    ? obj.items.slice(0, 30).map(it => {
      if (!it || typeof it !== 'object') return null;
      const name = String(it.name || it.item || '').trim().slice(0, 80);
      if (!name) return null;
      const qtyRaw = Number(it.qty ?? it.quantity ?? 1);
      const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? Math.round(qtyRaw * 10) / 10 : 1;
      const priceK = toAmountK(it.price_k ?? it.price ?? 0);
      return { name, qty, price_k: priceK };
    }).filter(Boolean)
    : [];

  if (!(amountK > 0) && items.length) {
    const sum = items.reduce((acc, it) => acc + (it.price_k || 0), 0);
    if (sum > 0) amountK = Math.round(sum * 10) / 10;
  }

  const note = String(obj.note || obj.summary || '').trim().slice(0, 300);
  const splitMembers = Array.isArray(obj.split_members)
    ? [...new Set(obj.split_members.map(id => String(id || '').trim().toLowerCase()).filter(id => validMemberIds.has(id)))]
    : [];

  return { title: title || 'Khoản thực chi', amount_k: amountK, cat, date, items, note, split_members: splitMembers };
}

function normalizeBills(obj, validMemberIds) {
  if (!obj || typeof obj !== 'object') return [];
  const rawList = Array.isArray(obj.bills)
    ? obj.bills
    : (Array.isArray(obj.receipts) ? obj.receipts : [obj]);
  return rawList.slice(0, 10).map(item => normalizeOutput(item, validMemberIds)).filter(Boolean);
}

function buildPrompts(hasImage, note, memberList) {
  const membersDesc = memberList.length
    ? memberList.map(m => `${m.id}: ${m.name}`).join(', ')
    : 'baoan: BAOAN, chis: CHIS, terry: TERRY, trunk: TRUNK, xaobo: XÀO BÒ, na: NA';

  const systemPrompt = [
    'Bạn là trợ lý kế toán chuyên bóc tách hoá đơn/bill tiếng Việt và ghi chú chi tiêu cho chuyến đi Đà Lạt.',
    'CHỈ trả về DUY NHẤT 1 JSON object hợp lệ, KHÔNG markdown, KHÔNG giải thích thêm.',
    'Schema bắt buộc:',
    '{',
    '  "bills": [',
    '    {',
    '      "title": "Tên quán/cửa hàng hoặc mục chi ngắn gọn (tối đa 50 ký tự)",',
    '      "amount_k": 450,',
    '      "cat": "an|cafe|nhau|xe|o|ve|khac",',
    '      "date": "DD/MM hoặc rỗng nếu không rõ",',
    '      "items": [{"name": "Tên món/hạng mục", "qty": 1, "price_k": 120}],',
    '      "note": "Tóm tắt ngắn gọn kết hợp ghi chú người dùng",',
    '      "split_members": []',
    '    }',
    '  ]',
    '}',
    'Quy tắc QUAN TRỌNG:',
    '- TÁCH NHIỀU BILL: Nếu trong ảnh có NHIỀU tờ hoá đơn / bill / đơn hàng riêng biệt (ví dụ 2–3 hoá đơn giấy đặt cạnh nhau, nhiều mã đơn hoặc nhiều cửa hàng khác nhau), BẮT BUỘC tách mỗi hoá đơn thành 1 phần tử riêng trong mảng "bills". Nếu chỉ có 1 hoá đơn thì mảng "bills" có đúng 1 phần tử. Nếu ghi chú nhắc nhiều khoản chi tách biệt (vd "cà phê 120k, gửi xe 20k"), cũng tách thành từng phần tử riêng trong "bills".',
    '- Đơn vị amount_k và price_k BẮT BUỘC là NGHÌN ĐỒNG (k): 450.000đ -> 450, 85.500đ -> 85.5, 12.500đ -> 12.5, 1.200.000đ -> 1200, 1tr2 -> 1200, 7.000đ -> 7.',
    '- amount_k là tổng thanh toán cuối cùng của RIÊNG bill đó (sau giảm giá/VAT/phí dịch vụ nếu có; nếu bill chỉ thấy danh sách món chưa thấy dòng tổng thì cộng qty * đơn giá sau giảm).',
    '- price_k trong mỗi item là đơn giá hoặc thành tiền của dòng đó theo đơn vị nghìn đồng (ưu tiên giá sau giảm nếu có giá gạch bỏ).',
    '- Phân loại cat đúng 1 trong 7 mã:',
    '  + an: ăn sáng/trưa/tối thường, bánh tráng, bánh căn, phở, cơm, đồ ăn vặt',
    '  + cafe: cà phê, trà, nước uống, tiệm bánh ngọt',
    '  + nhau: lẩu, nướng, BBQ, bia rượu, quán nhậu',
    '  + xe: vé xe khách, grab, taxi, thuê xe máy, xăng, gửi xe, sửa xe',
    '  + o: homestay, khách sạn, villa, phụ thu phòng',
    '  + ve: vé tham quan, săn mây, check-in, cáp treo, máng trượt',
    '  + khac: mua sắm, quà, thuốc, đồ dùng chung, tạp hoá, linh kiện điện tử hoặc khác',
    `- Danh sách thành viên nhóm (id: tên): ${membersDesc}.`,
    '- Nếu ghi chú nêu rõ ai không tham gia hoặc chỉ ai chia khoản này, điền mảng id tương ứng vào split_members (ví dụ "Na không ăn" -> gồm 5 người còn lại). Nếu không nhắc đến ai cụ thể thì để split_members là [].'
  ].join('\n');

  const textParts = [];
  if (note) textParts.push(`Ghi chú của người dùng: ${note}`);
  if (hasImage) textParts.push('Hãy kiểm tra kỹ có bao nhiêu hoá đơn/bill riêng biệt trong ảnh, tách từng cái và trích xuất JSON đúng schema { "bills": [...] }.');
  else textParts.push('Hãy phân tích ghi chú chi tiêu trên (tách nếu có nhiều khoản riêng) và trích xuất JSON đúng schema { "bills": [...] }.');

  return { systemPrompt, userText: textParts.join('\n') };
}

function splitDataUrl(dataUrl) {
  const m = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9+.\-]+);base64,(.+)$/);
  if (!m) return null;
  let mimeType = m[1].toLowerCase();
  if (mimeType === 'image/jpg') mimeType = 'image/jpeg';
  return { mimeType, data: m[2] };
}

async function callGemini(apiKey, model, systemPrompt, userText, imageDataUrl) {
  const parts = [{ text: userText }];
  if (imageDataUrl) {
    const img = splitDataUrl(imageDataUrl);
    if (!img) return { ok: false, status: 400, error: 'Định dạng ảnh không hợp lệ.' };
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json'
        }
      }),
      signal: ctrl.signal
    });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    if (!r.ok) {
      const errMsg = (json && (json.error?.message || json.message)) || text.slice(0, 220) || `HTTP ${r.status}`;
      return { ok: false, status: r.status, error: String(errMsg) };
    }
    const resParts = json?.candidates?.[0]?.content?.parts || [];
    const contentStr = resParts.map(p => p?.text || '').join('\n');
    const parsed = extractJsonObject(contentStr);
    if (!parsed) return { ok: false, status: 502, error: 'Gemini không trả về JSON hợp lệ.' };
    return { ok: true, parsed };
  } catch (e) {
    return { ok: false, status: 504, error: e?.name === 'AbortError' ? 'Gemini API phản hồi quá lâu (timeout).' : (e?.message || 'Lỗi kết nối Gemini API.') };
  } finally {
    clearTimeout(timer);
  }
}

async function callNvidia(apiKey, model, systemPrompt, userText, imageDataUrl) {
  const userContent = imageDataUrl
    ? [{ type: 'text', text: userText }, { type: 'image_url', image_url: { url: imageDataUrl } }]
    : userText;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(NVIDIA_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent }
        ],
        temperature: 0.1,
        max_tokens: 2048
      }),
      signal: ctrl.signal
    });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    if (!r.ok) {
      const errMsg = (json && (json.detail || json.error?.message || json.message)) || text.slice(0, 220) || `HTTP ${r.status}`;
      return { ok: false, status: r.status, error: String(errMsg) };
    }
    const content = json?.choices?.[0]?.message?.content;
    const contentStr = Array.isArray(content) ? content.map(c => c?.text || '').join('\n') : String(content || '');
    const parsed = extractJsonObject(contentStr);
    if (!parsed) return { ok: false, status: 502, error: 'Model không trả về JSON hợp lệ.' };
    return { ok: true, parsed };
  } catch (e) {
    return { ok: false, status: 504, error: e?.name === 'AbortError' ? 'NVIDIA API phản hồi quá lâu (timeout).' : (e?.message || 'Lỗi kết nối NVIDIA API.') };
  } finally {
    clearTimeout(timer);
  }
}

const cooldownMap = new Map();

function collectKeys(baseName) {
  const sources = [process.env[baseName], process.env[baseName + 'S']];
  for (let i = 1; i <= 10; i++) sources.push(process.env[`${baseName}_${i}`]);
  const out = [];
  const seen = new Set();
  for (const raw of sources) {
    if (!raw) continue;
    for (const part of String(raw).split(/[,;\s]+/)) {
      const k = part.trim().replace(/^['"]+|['"]+$/g, '');
      if (k && !seen.has(k)) {
        seen.add(k);
        out.push(k);
      }
    }
  }
  return out;
}

function getCooldownEntry(provider, keyIdx, model, now = Date.now()) {
  const keyScope = `${provider}:${keyIdx}:*`;
  const modelScope = `${provider}:${keyIdx}:${model}`;
  const ke = cooldownMap.get(keyScope);
  if (ke && ke.until > now) return ke;
  if (ke) cooldownMap.delete(keyScope);
  const me = cooldownMap.get(modelScope);
  if (me && me.until > now) return me;
  if (me) cooldownMap.delete(modelScope);
  return null;
}

function markCooldown(provider, keyIdx, model, status, errMsg) {
  const now = Date.now();
  if (status === 401 || status === 403) {
    cooldownMap.set(`${provider}:${keyIdx}:*`, { until: now + 10 * 60 * 1000, authError: true });
    return;
  }
  if (status === 429) {
    const isDaily = /per\s*day|rpd|daily/i.test(String(errMsg || ''));
    const ttl = isDaily ? 15 * 60 * 1000 : 60 * 1000;
    cooldownMap.set(`${provider}:${keyIdx}:${model}`, { until: now + ttl, authError: false });
    return;
  }
  if (status === 503 || status === 504) {
    cooldownMap.set(`${provider}:${keyIdx}:${model}`, { until: now + 30 * 1000, authError: false });
  }
}

function clearCooldown(provider, keyIdx, model) {
  cooldownMap.delete(`${provider}:${keyIdx}:${model}`);
}

const handler = async (req, res) => {
  const t0 = performance.now();
  const reply = (code, payload) => {
    const ms = Math.max(1, Math.round(performance.now() - t0));
    res.setHeader('Server-Timing', `scan;dur=${ms}`);
    return res.status(code).json({ ...payload, ms });
  };
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(405, { ok: false, error: 'Method not allowed' });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return reply(413, { ok: false, error: 'Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn.' });
  }

  const expectedCode = String(process.env.GROUP_PASSCODE || '').trim().toLowerCase();
  if (expectedCode) {
    const reqCode = String(req.headers['x-group-code'] || body.passcode || '').trim().toLowerCase();
    if (!reqCode || !safeEqual(reqCode, expectedCode)) {
      return reply(401, { ok: false, error: 'Sai hoặc thiếu mã nhóm.' });
    }
  }

  const geminiKeys = collectKeys('GEMINI_API_KEY');
  const nvidiaKeys = collectKeys('NVIDIA_API_KEY');
  if (!geminiKeys.length && !nvidiaKeys.length) {
    return reply(503, { ok: false, error: 'Chưa cấu hình GEMINI_API_KEY hoặc NVIDIA_API_KEY trên server (.env hoặc Vercel).' });
  }

  const imageDataUrl = String(body.imageDataUrl || '').trim();
  const note = String(body.note || '').trim().slice(0, 600);
  if (imageDataUrl && !/^data:image\/(jpeg|jpg|png|webp|heic|heif);base64,/i.test(imageDataUrl)) {
    return reply(400, { ok: false, error: 'Định dạng ảnh không hợp lệ.' });
  }
  if (!imageDataUrl && !note) {
    return reply(400, { ok: false, error: 'Vui lòng chọn ảnh bill hoặc nhập ghi chú chi tiêu.' });
  }

  const memberList = Array.isArray(body.members)
    ? body.members.slice(0, 20).map(m => ({ id: String(m?.id || '').trim().toLowerCase(), name: String(m?.name || '').trim().slice(0, 32) })).filter(m => m.id)
    : [];
  const validMemberIds = new Set(memberList.map(m => m.id));
  const { systemPrompt, userText } = buildPrompts(Boolean(imageDataUrl), note, memberList);

  const candidates = [];
  if (geminiKeys.length) {
    const primaryGemini = String(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
    const geminiModels = primaryGemini === FALLBACK_GEMINI_MODEL ? [primaryGemini] : [primaryGemini, FALLBACK_GEMINI_MODEL];
    for (const model of geminiModels) {
      for (let keyIdx = 0; keyIdx < geminiKeys.length; keyIdx++) {
        candidates.push({ provider: 'gemini', model, key: geminiKeys[keyIdx], keyIdx, totalKeys: geminiKeys.length });
      }
    }
  }
  if (nvidiaKeys.length) {
    const primaryNvidia = String(process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL).trim() || DEFAULT_NVIDIA_MODEL;
    const nvidiaModels = primaryNvidia === FALLBACK_NVIDIA_MODEL ? [primaryNvidia] : [primaryNvidia, FALLBACK_NVIDIA_MODEL];
    for (const model of nvidiaModels) {
      for (let keyIdx = 0; keyIdx < nvidiaKeys.length; keyIdx++) {
        candidates.push({ provider: 'nvidia', model, key: nvidiaKeys[keyIdx], keyIdx, totalKeys: nvidiaKeys.length });
      }
    }
  }

  const now = Date.now();
  const healthy = [];
  const cooling = [];
  for (const c of candidates) {
    const cd = getCooldownEntry(c.provider, c.keyIdx, c.model, now);
    if (!cd) healthy.push(c);
    else if (!cd.authError) cooling.push({ ...c, until: cd.until });
  }
  cooling.sort((a, b) => a.until - b.until);

  const errors = [];
  const tryCandidate = async c => {
    const out = c.provider === 'gemini'
      ? await callGemini(c.key, c.model, systemPrompt, userText, imageDataUrl)
      : await callNvidia(c.key, c.model, systemPrompt, userText, imageDataUrl);
    const label = c.totalKeys > 1 ? `${c.provider}:${c.model}#${c.keyIdx + 1}` : `${c.provider}:${c.model}`;
    if (out.ok) {
      const bills = normalizeBills(out.parsed, validMemberIds);
      if (bills.length) {
        clearCooldown(c.provider, c.keyIdx, c.model);
        return reply(200, { ok: true, bills, data: bills[0], model: label });
      }
      errors.push(`${label} JSON lỗi`);
      return null;
    }
    markCooldown(c.provider, c.keyIdx, c.model, out.status, out.error);
    errors.push(`${label}: ${out.error}`);
    return null;
  };

  for (const c of healthy) {
    // Bỏ qua nếu key này vừa bị đánh dấu lỗi auth (401/403) ở ứng viên trước đó trong cùng lượt gọi
    const cd = getCooldownEntry(c.provider, c.keyIdx, c.model);
    if (cd && cd.authError) continue;
    const sent = await tryCandidate(c);
    if (sent) return sent;
  }

  if (cooling.length) {
    const sent = await tryCandidate(cooling[0]);
    if (sent) return sent;
  }

  return reply(502, { ok: false, error: `Không đọc được bill: ${errors[0] || 'Lỗi API'}` });
};

handler._resetCooldowns = () => cooldownMap.clear();
handler._collectKeys = collectKeys;
module.exports = handler;
