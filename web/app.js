{
const D = window.DATA, R = window.Route;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okUrl = u => typeof u === 'string' && u.startsWith('https://');
const k = n => Math.round(n).toLocaleString('vi-VN') + 'k';
const tr = n => (n / 1000).toLocaleString('vi-VN', {maximumFractionDigits: 2}) + ' tr';
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const toHHMM = m => { m = Math.max(0, Math.min(1439, Math.round(m))); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const fromHHMM = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dlabel = s => { const d = pd(s); return WD[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
const CATS = {may: 'Săn mây', cafe: 'Cà phê', an: 'Ăn uống', nhau: 'Nhậu / Lẩu', checkin: 'Check-in', o: 'Chỗ ở'};
const TRUST = {3: 'Uy tín cao', 2: 'Tin cậy vừa', 1: 'Cần kiểm chứng'};
const DAYS = ['d1', 'd2', 'd3'];
const initials = name => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return String(name || '?').slice(0, 2).toUpperCase();
};
const lsGet = (key, d) => { try { const v = localStorage.getItem(key); return v == null ? d : JSON.parse(v); } catch { return d; } };
const lsSet = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
const gmDir = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=two-wheeler`;
const gmPlace = p => okUrl(p.link) ? p.link : `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;

const ICO_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';
const ICO_PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const ICO_SUN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const ICO_MOON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const ICO_MORN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4M5.2 6.2l2.8 2.8M18.8 6.2L16 9M2 16h20M6 16a6 6 0 0 1 12 0"/></svg>';
const ICO_AFT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2"/></svg>';
const ICO_EVE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

const SESSIONS = {
  morn: {label: 'Buổi sáng', short: 'Sáng', range: 'Trước 11:30', icon: ICO_MORN},
  aft:  {label: 'Buổi chiều', short: 'Chiều', range: '11:30 – 17:30', icon: ICO_AFT},
  eve:  {label: 'Buổi tối', short: 'Tối', range: 'Từ 17:30', icon: ICO_EVE}
};
const sessionOf = min => min < 690 ? 'morn' : min < 1050 ? 'aft' : 'eve';

// ---------- state ----------
let S = {avail: {}, votes: {}, places: {}, check: {}, exp: {}, sheet: {}, cfg: {}, plan: {}, pos: {}};
let me = lsGet('dl27-me', '');
let passcode = lsGet('dl27-passcode', '');
let authed = false;
let gatePick = me || '';
let filt = lsGet('dl27-filter', 'all');
if (filt === 'new') filt = 'all';
let placeSort = lsGet('dl27-sort', 'rec');
let searchQ = '';
let curDay = lsGet('dl27-day', 'd1'); if (!DAYS.includes(curDay)) curDay = 'd1';
let curCostSub = lsGet('dl27-cost-sub', 'excel'); if (curCostSub === 'chia-tien') curCostSub = 'excel';
let wxData = null;
let rainPlanMode = false;
let ready = false;
let toastTimer = 0;

// ---------- theo dõi tương tác & độ trễ API (ms) ----------
const API_META = {
  auth:     {label: 'Auth API', sub: '/api/auth'},
  supabase: {label: 'Supabase DB', sub: 'public.kv · Realtime'},
  osrm:     {label: 'OSRM Routing', sub: 'Tối ưu đường & khoảng cách'},
  weather:  {label: 'Weather API', sub: 'Open-Meteo Đà Lạt'},
  resolve:  {label: 'Maps Resolver', sub: '/api/resolve'}
};
const apiStats = {};

function msClass(ms, ok) {
  if (ok === false) return 'err';
  if (ms == null) return '';
  return ms <= 250 ? 'fast' : ms <= 700 ? 'mid' : 'slow';
}
function recordApi(service, op, ms, ok = true, cached = false) {
  const val = Math.max(0, Math.round(Number(ms) || 0));
  apiStats[service] = {op: String(op || ''), ms: val, ok: !!ok, cached: !!cached, at: Date.now()};
  const pill = $('api-ms');
  if (pill) {
    pill.textContent = cached ? '0 ms' : `${val} ms`;
    pill.className = 'api-ms ' + msClass(val, ok);
    const label = API_META[service]?.label || service;
    pill.title = `${label}: ${cached ? '0 ms (cache)' : val + ' ms'}${op ? ' · ' + op : ''}`;
    pill.classList.remove('tick');
    void pill.offsetWidth;
    pill.classList.add('tick');
  }
  renderApiPop();
}
function renderApiPop() {
  const el = $('api-list');
  if (!el) return;
  const entries = Object.entries(API_META);
  let measured = 0, sumMs = 0, lastAt = 0;
  const rowsHtml = entries.map(([key, meta]) => {
    const st = apiStats[key];
    const cls = st ? msClass(st.ms, st.ok) : '';
    const msTxt = !st ? 'Chưa gọi' : st.cached ? '0 ms · cache' : `${st.ms} ms`;
    const opTxt = st?.op ? ` · ${esc(st.op)}` : '';
    const pct = !st ? 0 : st.cached ? 6 : Math.min(100, Math.max(8, Math.round(st.ms / 8)));
    if (st) {
      measured++;
      if (!st.cached) sumMs += st.ms;
      if (st.at > lastAt) lastAt = st.at;
    }
    return `<div class="api-row">
      <div class="api-row-top">
        <div class="api-info">
          <span class="api-name"><i class="api-dot ${cls}"></i>${esc(meta.label)}</span>
          <span class="api-sub">${esc(meta.sub)}${opTxt}</span>
        </div>
        <span class="api-badge ${cls}">${msTxt}</span>
      </div>
      <div class="api-bar" aria-hidden="true"><i class="${cls}" style="width:${pct}%"></i></div>
    </div>`;
  }).join('');
  const liveCount = entries.filter(([k]) => apiStats[k] && !apiStats[k].cached).length;
  const avgTxt = liveCount ? `TB ${Math.round(sumMs / liveCount)} ms` : 'Chế độ cache/local';
  const timeTxt = lastAt ? new Date(lastAt).toLocaleTimeString('vi-VN', {hour12: false}) : '—';
  el.innerHTML = rowsHtml + `<div class="api-pop-foot">
    <span>Đã đo <b>${measured}/${entries.length}</b> · ${avgTxt} · ${timeTxt}</span>
    <span class="kbd-hint"><kbd>Esc</kbd> đóng</span>
  </div>`;
}
async function pingAllApis() {
  const btn = $('api-ping-all');
  const ref = $('sync-refresh');
  if (btn) { btn.disabled = true; btn.textContent = 'Đang ping…'; }
  if (ref) ref.classList.add('spinning');
  const tAll = performance.now();
  await Promise.all([
    (async () => {
      const t0 = performance.now();
      try {
        const r = await fetch('/api/auth');
        const dt = performance.now() - t0;
        const j = await r.json().catch(() => ({}));
        recordApi('auth', j.ms ? `GET (srv ${j.ms}ms)` : 'GET', dt, r.ok);
      } catch { recordApi('auth', 'local', 0, true, true); }
    })(),
    (async () => {
      if (Store.mode === 'cloud') await Store.refresh();
      else recordApi('supabase', 'offline local', 0, true, true);
    })(),
    (async () => {
      const t0 = performance.now();
      try {
        const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=11.9404&longitude=108.4583&current=temperature_2m&timezone=Asia%2FHo_Chi_Minh');
        recordApi('weather', 'ping', performance.now() - t0, r.ok);
      } catch { recordApi('weather', 'lỗi mạng', performance.now() - t0, false); }
    })()
  ]);
  if (ref) ref.classList.remove('spinning');
  if (btn) { btn.disabled = false; btn.textContent = 'Ping tất cả'; }
  toast(`Đã đo độ trễ API (${Math.round(performance.now() - tAll)} ms)`, 'ok');
}
window.addEventListener('dl:api', ev => {
  const d = ev.detail || {};
  if (d.service) recordApi(d.service, d.op, d.ms, d.ok, d.cached);
});

const ICO_CLOUD = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/></svg>';
const ICO_RAIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 13v8M8 13v8M12 15v8M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/></svg>';

const cfgMain = () => S.cfg.main || {};
const cfgStart = () => S.cfg.start?.v !== undefined ? S.cfg.start.v : cfgMain().start;
const cfgStay = () => S.cfg.stay?.v !== undefined ? S.cfg.stay.v : cfgMain().stay;
const members = () => (Array.isArray(cfgMain().members) && cfgMain().members.length ? cfgMain().members : D.members);
const mname = id => members().find(m => m.id === id)?.name || id;

function banner(msg) { const b = $('banner'); b.textContent = msg || ''; b.hidden = !msg; }
let toastUndoFn = null;
function toast(msg, type, opts) {
  const el = $('toast'); if (!el) return;
  const hasUndo = typeof opts?.undo === 'function';
  toastUndoFn = hasUndo ? opts.undo : null;
  if (hasUndo) {
    el.innerHTML = `<span class="toast-msg">${esc(msg)}</span><button type="button" class="toast-undo" id="toast-undo-btn">${esc(opts.undoLabel || 'Hoàn tác')}</button>`;
  } else {
    el.textContent = msg;
  }
  el.className = 'toast' + (type ? ' ' + type : '') + (hasUndo ? ' has-undo' : '');
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; toastUndoFn = null; }, hasUndo ? (opts.ms || 5200) : 2600);
}
const put = (col, id, data) => Store.put(col + ':' + id, data);
const del = (col, id) => Store.del(col + ':' + id);

// ---------- theme ----------
function applyTheme(t) {
  const root = document.documentElement;
  if (t === 'light' || t === 'dark') root.dataset.theme = t;
  else delete root.dataset.theme;
  const isDark = t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches);
  const btn = $('theme-toggle');
  if (btn) {
    $('theme-icon').innerHTML = isDark ? ICO_SUN : ICO_MOON;
    $('theme-label').textContent = isDark ? 'Sáng' : 'Tối';
    btn.setAttribute('aria-label', isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối');
  }
}
let theme = lsGet('dl27-theme', '');
applyTheme(theme);

// ---------- places ----------
function allPlaces() {
  const custom = Object.entries(S.places).filter(([, p]) => p && typeof p.lat === 'number').map(([id, p]) => ({
    id: 'u-' + id, name: String(p.name || ''), cat: CATS[p.cat] ? p.cat : 'cafe', zone: 'tt', lat: p.lat, lng: p.lng, approx: false,
    open: 'Kiểm tra Maps', p: [Number(p.price) || 0, Number(p.price) || 0], new: null, trust: 1, note: String(p.note || ''), link: p.link,
    by: p.by, custom: true, w: p.cat === 'may' ? 'dawn' : {an: 'lunch', nhau: 'night'}[p.cat] || 'day'
  }));
  return D.places.concat(custom).map(p => {
    const o = S.pos[p.id]; return o && typeof o.lat === 'number' ? {...p, lat: o.lat, lng: o.lng, approx: false} : p;
  });
}
const pmap = () => Object.fromEntries(allPlaces().map(p => [p.id, p]));
const avgP = p => (p.p[0] + p.p[1]) / 2;
function votesFor(pid) {
  const up = [], down = [];
  for (const [mid, d] of Object.entries(S.votes)) { const v = d?.v?.[pid]; if (v === 1) up.push(mid); else if (v === -1) down.push(mid); }
  return {up, down, net: up.length - down.length};
}
function homePoint() {
  const st = allPlaces().find(p => p.cat === 'o' && p.id === cfgStay());
  return st ? {id: st.id, name: st.name, lat: st.lat, lng: st.lng, temp: false} : {id: 'home', name: 'Phòng / Homestay', lat: D.center.lat, lng: D.center.lng, temp: true};
}

// ---------- ngày đi ----------
function windows() {
  const ds = D.dates, out = [];
  for (let s = 0; s + 3 < ds.length; s++) {
    let score = 0, full = 0, who = [];
    for (const m of members()) {
      const a = S.avail[m.id]?.d || {}, st = ds.slice(s, s + 4).map(d => a[d] || '');
      if (st.includes('n')) continue;
      if (st.every(x => x === 'y')) { score += 1; full++; who.push(m.id); }
      else if (st.some(x => x === 'y' || x === 'm')) score += .5;
    }
    out.push({s, start: ds[s], end: ds[s + 3], score, full, who});
  }
  return out;
}
function chosenStart() {
  const w = windows(), c = cfgStart();
  if (c && w.some(x => x.start === c)) return c;
  return w.slice().sort((a, b) => b.score - a.score || a.s - b.s)[0].start;
}
const dayDate = i => D.dates[D.dates.indexOf(chosenStart()) + 1 + i] || '';

// ---------- kế hoạch từng ngày ----------
const planOf = dk => { const p = S.plan[dk]; return p && Array.isArray(p.stops) ? p : D.plan[dk]; };
const effW = (s, dk) => (s.w === 'dawn' && dk !== 'd1') ? 'day' : s.w;
const sigOf = (dk, H) => JSON.stringify([planOf(dk), H.lat, H.lng, allPlaces().filter(p => planOf(dk).stops.some(s => s.id === p.id)).map(p => [p.id, p.lat, p.lng])]);
const dayCache = {};
const routeBuilt = {};
let dayToken = 0;

async function computeDay(dk) {
  const pl = planOf(dk), H = homePoint(), P = pmap();
  const sig = sigOf(dk, H);
  if (dayCache[dk]?.sig === sig) return dayCache[dk].res;
  const stops = pl.stops.map(s => P[s.id] ? {...P[s.id], w: effW(s, dk), key: s.id, at: s.at, stay: s.stay} : null).filter(Boolean);
  // Start và End đều là Phòng / Chỗ ở để tạo vòng khép kín
  const startPt = H;
  const pts = [startPt, ...stops, H];
  const M = await R.matrix(pts);
  const best = R.solve(stops, M, pl.startT ?? 360, pl.startT == null, pts.length - 1, pts);
  const seq = [startPt, ...best.order.map(i => stops[i]), H];
  const legs = await Promise.all(seq.slice(0, -1).map((a, i) => R.leg(a, seq[i + 1])));
  const res = {pl, stops, M, best, seq, legs, startPt, H, est: M.est || legs.some(l => l.est)};
  dayCache[dk] = {sig, res};
  return res;
}

// ---------- bản đồ & Video Player đồng bộ Timeline ----------
let map = null, layer = null, progressLine = null, runner = null, meMarker = null;
let simRaf = 0, simPlaying = false, simSpeed = 1, simV = 0, simLastTs = 0, lastPlayKey = '';
let playTrack = null;
let hlIdx = -1, curRes = null, mapMarkers = [];

let dalatBounds = null;
function ensureMap() {
  if (map || !window.L) return;
  dalatBounds = L.latLngBounds([11.78, 108.25], [12.08, 108.66]);
  map = L.map('map', {
    zoomControl: false,
    minZoom: 11,
    maxZoom: 18,
    maxBounds: dalatBounds,
    maxBoundsViscosity: 1.0
  }).setView([D.center.lat, D.center.lng], 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    bounds: dalatBounds,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  L.control.zoom({position: 'topright'}).addTo(map);
  const FitCtrl = L.Control.extend({
    options: {position: 'topright'},
    onAdd() {
      const box = L.DomUtil.create('div', 'leaflet-bar leaflet-control map-fit-ctrl');
      const btn = L.DomUtil.create('button', 'map-fit-btn', box);
      btn.type = 'button';
      btn.id = 'map-fit-btn';
      btn.title = 'Xem toàn tuyến';
      btn.setAttribute('aria-label', 'Xem toàn tuyến');
      btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.on(btn, 'click', ev => {
        L.DomEvent.preventDefault(ev);
        refitMapView(true);
      });
      return box;
    }
  });
  map.addControl(new FitCtrl());
  map.on('zoomend moveend', syncMapLabelDensity);
}
function syncMapLabelDensity() {
  if (!map || !mapMarkers.length) return;
  const zoom = map.getZoom();
  const mapEl = $('map');
  if (mapEl) mapEl.classList.toggle('map-dense', zoom <= 13);
  const items = mapMarkers.map((m, mi) => {
    const el = m.getElement();
    const wrap = el?.querySelector('.pinwrap');
    if (!wrap) return null;
    const isActive = !!wrap.querySelector('.pin-dot.active');
    const isHome = mi === 0 || !!wrap.querySelector('.pin-dot.h');
    const pt = map.latLngToContainerPoint(m.getLatLng());
    const prio = isActive ? 3 : isHome ? 2 : 1;
    return {mi, wrap, pt, prio, isActive, isHome};
  }).filter(Boolean);
  items.sort((a, b) => b.prio - a.prio || a.mi - b.mi);
  const placed = [];
  for (const it of items) {
    const collide = !it.isActive && placed.some(p => Math.abs(p.x - it.pt.x) < 118 && Math.abs(p.y - it.pt.y) < 38);
    it.wrap.classList.toggle('lbl-hidden', collide);
    if (!collide) placed.push(it.pt);
  }
}
const shortLabel = name => {
  const s = String(name || '').replace(/\s*\([^)]*\)/g, '').trim();
  return s.length > 18 ? s.slice(0, 17) + '…' : s;
};
const pin = (txt, cls, label) => L.divIcon({
  className: '',
  html: `<div class="pinwrap"><div class="pin-dot ${cls || ''}">${txt}</div>${label ? `<span class="pin-lbl">${esc(shortLabel(label))}</span>` : ''}</div>`,
  iconSize: [128, 56],
  iconAnchor: [64, 17]
});
function popupHtml(p, opts = {}) {
  if (opts.isHome) {
    return `<div class="map-pop"><h5>${esc(p.name)}</h5><div class="mp-meta">${p.temp ? 'Chỗ ở tạm (chưa chốt)' : 'Điểm xuất phát & về phòng'}</div><div class="map-pop-acts"><a target="_blank" rel="noopener" href="${esc(gmPlace(p))}">Maps</a></div></div>`;
  }
  const priceTxt = p.p?.[1] ? k(avgP(p)) : 'Miễn phí';
  const timeTxt = opts.arr != null ? `${R.fmtTime(opts.arr)} · ` : '';
  return `<div class="map-pop">
    <h5>${esc(p.name)}</h5>
    <div class="mp-meta">${timeTxt}${priceTxt} · Mở: ${esc(p.open || 'Xem Maps')}${p.approx ? ' · gần đúng' : ''}</div>
    <div class="map-pop-acts">
      <button type="button" class="pri" data-mapswap="${esc(opts.dk)}|${opts.pi}|${esc(p.id)}">Thay thế</button>
      <a target="_blank" rel="noopener" href="${esc(gmPlace(p))}">Maps</a>
      <button type="button" class="del" data-maprm="${esc(opts.dk)}|${opts.pi}">Bỏ</button>
    </div>
  </div>`;
}
function updateSimStep(idx) {
  const el = $('sim-step');
  if (!el) return;
  const total = curRes ? curRes.stops.length : planOf(curDay).stops.length;
  if (idx >= 0 && total > 0 && idx < total) {
    el.textContent = `${idx + 1}/${total}`;
    el.hidden = false;
  } else {
    el.textContent = '';
    el.hidden = true;
  }
}
function onMarkerSelect(stopIdx) {
  hlIdx = stopIdx;
  updateSimStep(stopIdx);
  document.querySelectorAll('.stop[data-hl]').forEach(el => el.classList.toggle('hl', +el.dataset.hl === stopIdx));
  mapMarkers.forEach((m, mi) => {
    const isHomePin = mi === 0;
    const pe = m.getElement()?.querySelector('.pin-dot');
    if (pe) pe.classList.toggle('active', mi === stopIdx + 1);
    m.setZIndexOffset(mi === stopIdx + 1 ? 950 : isHomePin ? 500 : 100);
  });
  syncMapLabelDensity();
  const card = document.querySelector(`.stop[data-hl="${stopIdx}"]`);
  if (card) card.scrollIntoView({block: 'nearest', behavior: 'smooth'});
  if (curRes && playTrack) {
    const seg = playTrack.segs.find(sg => sg.kind === 'stay' && sg.stopIdx === stopIdx);
    if (seg) {
      stopSim(false);
      applyPlayAtV(seg.v0, {scrollTimeline: false, openTip: false, panIfOutside: false});
    }
  }
}

// Tách thời lượng hiển thị video (giây ở 1x) khỏi phút đồng hồ để chạy chậm, mượt và dễ nhìn
function buildPlayTrack(res) {
  const segs = [];
  const tStart = res.best.startT;
  let vCursor = 0;
  res.legs.forEach((l, i) => {
    const sc = res.best.sched[i];
    const fromPt = res.seq[i];
    const toPt = res.seq[i + 1];
    const arr = sc ? sc.arr : res.best.end;
    const tm = sc ? sc.travel : res.best.back;
    const prevDep = i === 0 ? tStart : res.best.sched[i - 1].dep;
    const moveStart = Math.max(prevDep, arr - tm);

    if (moveStart > prevDep) {
      const vDur = 0.8;
      segs.push({
        t0: prevDep, t1: moveStart, v0: vCursor, v1: vCursor + vDur, kind: 'stay',
        legIdx: -1, stopIdx: i - 1,
        coords: [[fromPt.lat, fromPt.lng]],
        label: i === 0 ? `Chuẩn bị tại ${fromPt.name}` : `Nghỉ tại ${fromPt.name}`
      });
      vCursor += vDur;
    }
    const coords = (l.coords && l.coords.length) ? l.coords : [[fromPt.lat, fromPt.lng], [toPt.lat, toPt.lng]];
    const distKm = (l.dist || 0) / 1000;
    const moveDur = Math.max(2.8, Math.min(5.5, 2.5 + distKm * 0.45));
    segs.push({
      t0: moveStart, t1: arr, v0: vCursor, v1: vCursor + moveDur, kind: 'move',
      legIdx: i, stopIdx: -1,
      coords,
      label: `Đang chạy tới ${toPt.name}`
    });
    vCursor += moveDur;

    if (sc && sc.dep > sc.arr) {
      const stayDur = 1.4;
      segs.push({
        t0: sc.arr, t1: sc.dep, v0: vCursor, v1: vCursor + stayDur, kind: 'stay',
        legIdx: -1, stopIdx: i,
        coords: [[toPt.lat, toPt.lng]],
        label: `Đang ở ${toPt.name}`
      });
      vCursor += stayDur;
    }
  });
  const tEnd = segs.length ? segs[segs.length - 1].t1 : tStart;
  return {tStart, tEnd, totalV: Math.max(0.1, vCursor), segs};
}

function setPlayBtn(playing) {
  const b = $('b-sim');
  if (!b) return;
  b.innerHTML = playing ? ICO_PAUSE : ICO_PLAY;
  b.setAttribute('aria-label', playing ? 'Tạm dừng' : 'Phát lộ trình');
}

function clearPlayLayers() {
  if (progressLine) { progressLine.remove(); progressLine = null; }
  if (runner) { runner.remove(); runner = null; }
}

function stopSim(resetUI) {
  cancelAnimationFrame(simRaf);
  simRaf = 0;
  simPlaying = false;
  simLastTs = 0;
  setPlayBtn(false);
  if (resetUI) {
    clearPlayLayers();
    lastPlayKey = '';
    document.querySelectorAll('.stop.playing, .leg.playing').forEach(el => el.classList.remove('playing'));
    if (playTrack) {
      simV = 0;
      if ($('sim-scrub')) $('sim-scrub').value = '0';
      if ($('sim-clock')) $('sim-clock').textContent = R.fmtTime(playTrack.tStart);
      if ($('sim-now')) $('sim-now').textContent = 'Bấm phát hoặc chọn điểm để xem đường đi';
    }
  }
}

function applyPlayAtV(v, opts = {}) {
  if (!playTrack || !map) return;
  const {scrollTimeline = false, openTip = false, panIfOutside = false} = opts;
  simV = Math.max(0, Math.min(playTrack.totalV, v));
  const frac = simV / playTrack.totalV;
  if ($('sim-scrub')) $('sim-scrub').value = String(Math.round(frac * 1000));

  let activeSeg = playTrack.segs[0];
  let lat = activeSeg.coords[0][0], lng = activeSeg.coords[0][1];
  let clockMin = activeSeg.t0;
  const trail = [];

  for (const seg of playTrack.segs) {
    if (simV >= seg.v1) {
      seg.coords.forEach(c => trail.push(c));
      activeSeg = seg;
      lat = seg.coords[seg.coords.length - 1][0];
      lng = seg.coords[seg.coords.length - 1][1];
      clockMin = seg.t1;
      continue;
    }
    activeSeg = seg;
    const spanV = Math.max(0.001, seg.v1 - seg.v0);
    const u = Math.max(0, Math.min(1, (simV - seg.v0) / spanV));
    clockMin = seg.t0 + u * (seg.t1 - seg.t0);
    if (seg.kind === 'move' && seg.coords.length > 1) {
      const fIdx = u * (seg.coords.length - 1);
      const idx = Math.floor(fIdx);
      const sub = fIdx - idx;
      for (let j = 0; j <= idx; j++) trail.push(seg.coords[j]);
      const a = seg.coords[idx];
      const b = seg.coords[Math.min(seg.coords.length - 1, idx + 1)];
      lat = a[0] + (b[0] - a[0]) * sub;
      lng = a[1] + (b[1] - a[1]) * sub;
      trail.push([lat, lng]);
    } else {
      lat = seg.coords[0][0];
      lng = seg.coords[0][1];
      trail.push([lat, lng]);
    }
    break;
  }

  if ($('sim-clock')) $('sim-clock').textContent = R.fmtTime(clockMin);

  if (!progressLine) {
    progressLine = L.polyline(trail, {color: '#d95f18', weight: 5, opacity: 0.95, lineJoin: 'round'}).addTo(layer);
  } else {
    progressLine.setLatLngs(trail);
  }
  if (!runner) {
    runner = L.marker([lat, lng], {
      icon: L.divIcon({className: '', html: '<div class="runner"></div>', iconSize: [18, 18], iconAnchor: [9, 9]}),
      zIndexOffset: 1100
    }).addTo(layer);
  } else {
    runner.setLatLng([lat, lng]);
  }

  if ($('sim-now') && activeSeg) $('sim-now').textContent = activeSeg.label;

  const playKey = activeSeg ? (activeSeg.kind === 'move' ? `leg:${activeSeg.legIdx}` : `stop:${activeSeg.stopIdx}`) : '';
  if (playKey !== lastPlayKey) {
    lastPlayKey = playKey;
    document.querySelectorAll('.stop.playing, .leg.playing').forEach(el => el.classList.remove('playing'));

    if (activeSeg?.kind === 'move') {
      const el = document.querySelector(`.leg[data-leg="${activeSeg.legIdx}"]`);
      if (el) {
        el.classList.add('playing');
        if (scrollTimeline) el.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      }
      mapMarkers.forEach((m, mi) => {
        const isHomePin = mi === 0;
        const pe = m.getElement()?.querySelector('.pin-dot');
        if (pe) pe.classList.remove('active');
        m.setZIndexOffset(isHomePin ? 500 : 100);
      });
      syncMapLabelDensity();
    } else if (activeSeg?.kind === 'stay' && activeSeg.stopIdx >= 0) {
      updateSimStep(activeSeg.stopIdx);
      const el = document.querySelector(`.stop[data-hl="${activeSeg.stopIdx}"]`);
      if (el) {
        el.classList.add('playing');
        if (scrollTimeline) el.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      }
      mapMarkers.forEach((m, mi) => {
        const isHomePin = mi === 0;
        const isTarget = mi === activeSeg.stopIdx + 1;
        const pe = m.getElement()?.querySelector('.pin-dot');
        if (pe) pe.classList.toggle('active', isTarget);
        m.setZIndexOffset(isTarget ? 950 : isHomePin ? 500 : 100);
        if (isTarget && openTip) m.openPopup();
      });
      syncMapLabelDensity();
    }
  }

  if (panIfOutside && !map.getBounds().pad(-0.18).contains([lat, lng])) {
    map.panTo([lat, lng], {animate: true, duration: 0.4});
  }
}

function playLoop(ts) {
  if (!simPlaying || !playTrack) return;
  if (!simLastTs) simLastTs = ts;
  const dtSec = Math.min(0.1, (ts - simLastTs) / 1000);
  simLastTs = ts;
  const nextV = simV + dtSec * simSpeed;
  if (nextV >= playTrack.totalV) {
    applyPlayAtV(playTrack.totalV, {scrollTimeline: true, openTip: false, panIfOutside: true});
    stopSim(false);
    if ($('sim-now')) $('sim-now').textContent = 'Đã kết thúc lộ trình trong ngày';
    return;
  }
  applyPlayAtV(nextV, {scrollTimeline: true, openTip: true, panIfOutside: true});
  simRaf = requestAnimationFrame(playLoop);
}

function syncMapButtons() {
  const pl = planOf(curDay);
  const cnt = pl.stops.length;
  const built = isRouteBuilt(curDay);
  const open = !$('mapcol')?.classList.contains('collapsed');

  const lbl = $('map-toggle-lbl');
  if (lbl) lbl.textContent = open ? 'Ẩn bản đồ' : (cnt ? `Xem bản đồ (${cnt} điểm)` : 'Xem bản đồ');
  const tgl = $('b-toggle-map');
  if (tgl) {
    tgl.classList.toggle('open', open);
    tgl.setAttribute('aria-expanded', String(open));
  }

  const buildBtn = $('b-build-route');
  const buildLbl = $('build-route-lbl');
  if (buildBtn && !buildBtn.disabled) {
    (buildLbl || buildBtn).textContent = built ? 'Tính lại đường đi' : 'Tạo đường đi hợp lí';
    buildBtn.classList.toggle('pri', !built);
    buildBtn.classList.toggle('swap-trigger', built);
  }
  const buildMob = $('b-build-route-mob');
  const buildMobLbl = $('build-route-mob-lbl');
  if (buildMob && !buildMob.disabled) {
    (buildMobLbl || buildMob).textContent = built ? 'Tính lại đường' : 'Tạo đường đi';
    buildMob.classList.toggle('pri', !built);
    buildMob.classList.toggle('swap-trigger', built);
  }
}

const MAP_FIT_OPTS = {paddingTopLeft: [34, 34], paddingBottomRight: [56, 30]};

let mapResizeTimer = 0;
window.addEventListener('resize', () => {
  if (!map || !$('lo-trinh')?.classList.contains('on') || $('mapcol')?.classList.contains('collapsed')) return;
  clearTimeout(mapResizeTimer);
  mapResizeTimer = setTimeout(() => refitMapView(false), 120);
}, {passive: true});

function refitMapView(force = false) {
  const mapEl = $('map');
  if (!map || !mapEl || mapEl.offsetWidth < 40 || mapEl.offsetHeight < 40) return;
  map.invalidateSize();
  if (simPlaying && !force) return;
  if (curRes && curRes.legs?.length) {
    const pts = [];
    curRes.legs.forEach(l => l.coords.forEach(c => pts.push(c)));
    if (pts.length) map.fitBounds(pts, MAP_FIT_OPTS);
  } else if (mapMarkers.length) {
    const pts = mapMarkers.map(m => m.getLatLng());
    if (pts.length) map.fitBounds(pts, {...MAP_FIT_OPTS, maxZoom: 15});
  }
  requestAnimationFrame(syncMapLabelDensity);
}
function stepStop(delta) {
  const total = curRes ? curRes.stops.length : planOf(curDay).stops.length;
  if (!total) { toast('Chưa có địa điểm trong ngày này.', ''); return; }
  const next = hlIdx < 0 ? (delta > 0 ? 0 : total - 1) : (hlIdx + delta + total) % total;
  seekToStop(next);
}

function setMapOpen(open, opts = {}) {
  const col = $('mapcol');
  if (!col) return;
  col.classList.toggle('collapsed', !open);
  syncMapButtons();
  if (open) {
    if (opts.scroll && window.innerWidth <= 960) {
      col.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
    setTimeout(refitMapView, 80);
    setTimeout(() => { if (map) map.invalidateSize(); }, 300);
  }
}

async function togglePlay() {
  if (!playTrack || !map) {
    if (!isRouteBuilt(curDay)) {
      await buildRouteNow();
      if (!playTrack || !map) return;
    } else return;
  }
  if (simPlaying) {
    stopSim(false);
    return;
  }
  if ($('mapcol')?.classList.contains('collapsed')) {
    setMapOpen(true);
  }
  if (simV >= playTrack.totalV - 0.05) {
    simV = 0;
    lastPlayKey = '';
  }
  simPlaying = true;
  simLastTs = 0;
  setPlayBtn(true);
  applyPlayAtV(simV, {scrollTimeline: true, openTip: true, panIfOutside: true});
  simRaf = requestAnimationFrame(playLoop);
}

const isRouteBuilt = dk => !!routeBuilt[dk];

function sessionOfWindow(w, atMin) {
  if (typeof atMin === 'number' && atMin >= 0) return sessionOf(atMin);
  if (w === 'dawn' || w === 'early' || w === 'breakfast') return 'morn';
  if (w === 'dinner' || w === 'night') return 'eve';
  return 'aft';
}

function drawPinsOnly(dk) {
  ensureMap(); if (!map) return;
  layer.clearLayers();
  progressLine = null;
  runner = null;
  playTrack = null;
  stopSim(false);
  mapMarkers = [];
  const H = homePoint(), P = pmap(), pl = planOf(dk);
  const raw = pl.stops.map((s, pi) => P[s.id] ? {s, p: P[s.id], pi} : null).filter(Boolean);
  const bounds = [];

  const hm = L.marker([H.lat, H.lng], {
    icon: pin('H', 'h', H.temp ? 'Phòng' : H.name),
    zIndexOffset: 500
  });
  hm.bindPopup(popupHtml(H, {isHome: true}), {offset: [0, -14], maxWidth: 250});
  hm.addTo(layer);
  mapMarkers.push(hm);
  bounds.push([H.lat, H.lng]);

  raw.forEach(({s, p, pi}, idx) => {
    const sk = sessionOfWindow(s.w, s.at);
    const m = L.marker([p.lat, p.lng], {
      icon: pin(String(idx + 1), `${sk} ${p.approx ? 'ap' : ''}`, p.name),
      zIndexOffset: idx === hlIdx ? 900 : 100
    });
    m.bindPopup(popupHtml(p, {dk, pi}), {offset: [0, -14], maxWidth: 250});
    m.on('click', () => onMarkerSelect(idx));
    m.addTo(layer);
    mapMarkers.push(m);
    bounds.push([p.lat, p.lng]);
  });

  if (bounds.length) map.fitBounds(bounds, {...MAP_FIT_OPTS, maxZoom: 15});
  requestAnimationFrame(syncMapLabelDensity);
  updateSimStep(hlIdx);
  if ($('sim-scrub')) $('sim-scrub').value = '0';
  if ($('sim-clock')) $('sim-clock').textContent = `${raw.length} điểm`;
  if ($('sim-now')) $('sim-now').textContent = raw.length
    ? 'Bấm vào ghim để xem/sửa — hoặc bấm Tạo đường đi hợp lí'
    : 'Chưa có địa điểm — bấm + để thêm';
}

async function buildRouteNow() {
  const pairs = [
    [$('b-build-route'), $('build-route-lbl')],
    [$('b-build-route-mob'), $('build-route-mob-lbl')]
  ].filter(([b]) => b);
  pairs.forEach(([b, l]) => { b.disabled = true; (l || b).textContent = 'Đang tính…'; });
  routeBuilt[curDay] = true;
  delete dayCache[curDay];
  if ($('mapcol')?.classList.contains('collapsed')) setMapOpen(true, {scroll: true});
  else if (window.innerWidth <= 960) $('mapcol')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  await renderDay();
  pairs.forEach(([b]) => { b.disabled = false; });
  syncMapButtons();
  toast('Đã tạo đường đi hợp lí', 'ok');
}

function drawMap(res) {
  ensureMap(); if (!map) return;
  layer.clearLayers();
  progressLine = null;
  runner = null;
  stopSim(false);
  mapMarkers = [];
  const b = [];
  res.legs.forEach(l => {
    L.polyline(l.coords, {color: '#24543e', weight: 4, opacity: 0.42}).addTo(layer);
    l.coords.forEach(c => b.push(c));
  });
  res.seq.forEach((p, i) => {
    const last = i === res.seq.length - 1, first = i === 0;
    // Điểm cuối trùng Phòng (H) với điểm đầu: bỏ vẽ marker đúp để tránh chồng 2 nhãn Home
    if (last && res.seq.length > 1) return;
    const isHl = (i - 1) === hlIdx && !first;
    const sc = !first ? res.best.sched[i - 1] : null;
    const sk = sc ? sessionOf(sc.arr) : '';
    const pi = !first ? res.pl.stops.findIndex(x => x.id === p.key) : -1;
    const lbl = first ? (res.H.temp ? 'Phòng' : res.H.name) : p.name;
    const cls = first ? 'h' : `${sk} ${p.approx ? 'ap' : ''} ${isHl ? 'active' : ''}`;
    const m = L.marker([p.lat, p.lng], {
      icon: pin(first ? 'H' : String(i), cls, lbl),
      zIndexOffset: isHl ? 950 : first ? 500 : 100
    });
    if (first) {
      m.bindPopup(popupHtml(res.H, {isHome: true}), {offset: [0, -14], maxWidth: 250});
    } else {
      m.bindPopup(popupHtml(p, {dk: curDay, pi, arr: sc?.arr}), {offset: [0, -14], maxWidth: 250});
      m.on('click', () => onMarkerSelect(i - 1));
    }
    m.addTo(layer);
    mapMarkers.push(m);
  });
  if (b.length) map.fitBounds(b, MAP_FIT_OPTS);
  requestAnimationFrame(syncMapLabelDensity);
  updateSimStep(hlIdx);
  playTrack = buildPlayTrack(res);
  simV = 0;
  lastPlayKey = '';
  if ($('sim-scrub')) $('sim-scrub').value = '0';
  if ($('sim-clock')) $('sim-clock').textContent = R.fmtTime(playTrack.tStart);
  if ($('sim-now')) $('sim-now').textContent = 'Bấm phát hoặc chọn điểm để xem đường đi';
}

function focusStopOnMap(idx) {
  hlIdx = idx;
  updateSimStep(idx);
  document.querySelectorAll('.stop[data-hl]').forEach(el => el.classList.toggle('hl', +el.dataset.hl === idx));
  if (!curRes || !playTrack) {
    const m = mapMarkers[idx + 1];
    mapMarkers.forEach((mk, mi) => {
      const pe = mk.getElement()?.querySelector('.pin-dot');
      if (pe) pe.classList.toggle('active', mi === idx + 1);
      mk.setZIndexOffset(mi === idx + 1 ? 950 : mi === 0 ? 500 : 100);
    });
    syncMapLabelDensity();
    if (map && m) {
      map.invalidateSize();
      map.panTo(m.getLatLng(), {animate: true, duration: 0.4});
      m.openPopup();
    }
    return;
  }
  const seg = playTrack.segs.find(sg => sg.kind === 'stay' && sg.stopIdx === idx);
  if (!seg) return;
  stopSim(false);
  applyPlayAtV(seg.v0, {scrollTimeline: false, openTip: true, panIfOutside: false});
  const p = curRes.seq[idx + 1];
  if (map && p) {
    map.invalidateSize();
    map.panTo([p.lat, p.lng], {animate: true, duration: 0.4});
  }
}

function seekToStop(idx) {
  const wasCollapsed = $('mapcol')?.classList.contains('collapsed');
  if (wasCollapsed) {
    setMapOpen(true, {scroll: true});
    setTimeout(() => focusStopOnMap(idx), 180);
    return;
  }
  if (window.innerWidth <= 960) {
    $('mapcol')?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }
  focusStopOnMap(idx);
}

function locateMe() {
  if (!navigator.geolocation) { toast('Trình duyệt không hỗ trợ định vị.', 'err'); return; }
  navigator.geolocation.getCurrentPosition(pos => {
    ensureMap(); const ll = [pos.coords.latitude, pos.coords.longitude];
    if (dalatBounds && !dalatBounds.contains(ll)) {
      toast('Bạn đang ở ngoài khu vực Đà Lạt – Lâm Đồng', '');
      return;
    }
    if (meMarker) meMarker.remove();
    meMarker = L.marker(ll, {icon: L.divIcon({className: '', html: '<div class="meDot"></div>', iconSize: [14, 14], iconAnchor: [7, 7]})}).addTo(map);
    map.setView(ll, 15); toast('Đã xác định vị trí của bạn', 'ok');
  }, () => banner('Không lấy được vị trí. Cho phép trang này dùng định vị trong trình duyệt.'), {enableHighAccuracy: true, timeout: 10000});
}

// ---------- thời tiết Đà Lạt (Open-Meteo) ----------
function wmoText(code) {
  if (code === 0) return 'Trời quang';
  if (code <= 2) return 'Ít mây';
  if (code === 3) return 'Nhiều mây';
  if (code === 45 || code === 48) return 'Sương mù';
  if (code >= 51 && code <= 57) return 'Mưa phùn';
  if (code >= 61 && code <= 67) return 'Mưa';
  if (code >= 80 && code <= 82) return 'Mưa rào';
  if (code >= 95) return 'Dông';
  return 'Có mây';
}
const isRainCode = code => (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
const isOutdoorPlace = p => !!p && !p.rain && (p.cat === 'may' || p.cat === 'checkin');

async function loadWeather() {
  const cached = lsGet('dl27-wx', null);
  if (cached && cached.ts && Date.now() - cached.ts < 30 * 60 * 1000 && cached.data) {
    wxData = cached.data;
    recordApi('weather', 'forecast', 0, true, true);
    renderWeather();
    return;
  }
  const t0 = performance.now();
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=11.9404&longitude=108.4583&current=temperature_2m,relative_humidity_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=4';
    const r = await fetch(url);
    if (!r.ok) throw new Error('wx');
    const j = await r.json();
    recordApi('weather', 'forecast', performance.now() - t0, true);
    wxData = j;
    lsSet('dl27-wx', {ts: Date.now(), data: j});
  } catch {
    recordApi('weather', 'offline', performance.now() - t0, false);
    wxData = null;
  }
  renderWeather();
}

function renderWeather() {
  const el = $('weather-strip');
  if (!el) return;
  const P = pmap();
  const dayIdx = DAYS.indexOf(curDay) + 1;
  const outdoorCnt = planOf(curDay).stops.filter(s => isOutdoorPlace(P[s.id])).length;
  const rainBtn = `<button type="button" id="b-rain-plan" class="sm wx-rain-btn${rainPlanMode ? ' on' : ''}" aria-pressed="${rainPlanMode ? 'true' : 'false'}">${ICO_RAIN}<span class="wx-rain-full">${rainPlanMode ? 'Tắt chế độ mưa' : 'Phương án mưa'}</span><span class="wx-rain-short">${rainPlanMode ? 'Tắt mưa' : 'Mưa'}</span></button>`;
  const rainBanner = (show) => show ? `<div class="wx-alert">
      <span>${outdoorCnt ? `Ngày ${dayIdx} có <b>${outdoorCnt} điểm ngoài trời</b> — cân nhắc bấm <b>Đổi ⇄</b> hoặc <b>Thay thế</b> sang quán trong nhà.` : `Ngày ${dayIdx} không có điểm ngoài trời, đi mưa vẫn rất ổn.`}</span>
      <div class="wx-alert-acts">
        <button type="button" class="sm" data-gorain="1">Lọc quán tránh mưa</button>
        <button type="button" class="sm pri" data-applytpl="food">Mẫu 3 · Tránh mưa</button>
      </div>
    </div>` : '';

  if (!wxData || !wxData.current || !wxData.daily) {
    el.className = 'wx-strip' + (rainPlanMode ? ' warn' : '');
    el.innerHTML = `<div class="wx-now"><span class="wx-ico">${ICO_CLOUD}</span><span class="wx-desc">Đà Lạt tháng 1</span><span class="wx-meta">Sáng sớm 11–14°C · Trưa 22–24°C</span></div>${rainBtn}${rainBanner(rainPlanMode)}`;
    return;
  }
  const cur = wxData.current;
  const daily = wxData.daily;
  const popNow = Number(cur.precipitation_probability ?? daily.precipitation_probability_max?.[0] ?? 0);
  const rainRisk = isRainCode(cur.weather_code) || popNow >= 50 || (daily.precipitation_probability_max?.[0] || 0) >= 60;

  const chips = (daily.time || []).slice(1, 4).map((dt, i) => {
    const idx = i + 1;
    const minT = Math.round(daily.temperature_2m_min?.[idx] ?? 0);
    const maxT = Math.round(daily.temperature_2m_max?.[idx] ?? 0);
    const pop = Math.round(daily.precipitation_probability_max?.[idx] ?? 0);
    const label = dlabel(dt).slice(3);
    return `<span class="wx-chip">${esc(label)}: ${minT}–${maxT}°C · mưa ${pop}%</span>`;
  }).join('');

  el.className = 'wx-strip' + ((rainRisk || rainPlanMode) ? ' warn' : '');
  el.innerHTML = `
    <div class="wx-now">
      <span class="wx-ico">${(rainRisk || rainPlanMode) ? ICO_RAIN : ICO_CLOUD}</span>
      <span class="wx-temp">${Math.round(cur.temperature_2m)}°C</span>
      <span class="wx-desc">${esc(wmoText(cur.weather_code))}</span>
      <span class="wx-meta">Ẩm ${Math.round(cur.relative_humidity_2m)}% · mưa ${Math.round(popNow)}%</span>
    </div>
    <div class="wx-days">${chips}</div>
    ${rainBtn}
    ${rainBanner(rainRisk || rainPlanMode)}`;
}

// ---------- gợi ý Plan B / Plan C ----------
const SIMILAR_CAT = {
  may: ['cafe', 'checkin'],
  cafe: ['checkin', 'an'],
  an: ['nhau', 'cafe'],
  nhau: ['an', 'cafe'],
  checkin: ['cafe', 'an']
};

// 3 Mẫu Tổng trọn gói 3 ngày 2 đêm (đã kiểm định 100% thuận đường, mỗi địa điểm A kèm 1 Plan phụ X)
const TRIP_TEMPLATES = [
  {
    id: 'classic',
    badge: 'Tiêu chuẩn',
    name: 'Mẫu 1 · Tiêu chuẩn Đà Lạt (3 trục sạch)',
    desc: 'Săn mây Cầu Đất · Tuyền Lâm – Datanla · Đèo Tà Nung · Ăn đặc sản bản địa.',
    stay: 'o-tutuhouse',
    days: {
      d1: {
        label: 'Ngày 1 · Trục Đông (Cầu Đất – Trại Mát)',
        startT: 180,
        stops: [
          {id: 'may-caudat', alt: 'may-caugo', w: 'dawn'},
          {id: 'ci-linhphuoc', alt: 'ci-xomleo', w: 'day'},
          {id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day'},
          {id: 'an-banhcanle', alt: 'an-xiumai', w: 'breakfast'},
          {id: 'an-lau668', alt: 'an-taongo', w: 'dinner'}
        ]
      },
      d2: {
        label: 'Ngày 2 · Trục Nam (Tuyền Lâm – Đèo Prenn)',
        startT: 480,
        stops: [
          {id: 'an-banhcanh', alt: 'an-banhuot', w: 'breakfast'},
          {id: 'ci-robin', alt: 'ci-dinh3', w: 'day'},
          {id: 'ci-datanla', alt: 'cf-doimotnguoi', w: 'day'},
          {id: 'ci-tuyenlam', alt: 'cf-lululola', w: 'day'},
          {id: 'cf-gocctung', alt: 'cf-changvang', w: 'sunset'},
          {id: 'nh-laude', alt: 'nh-cuduc', w: 'dinner'}
        ]
      },
      d3: {
        label: 'Ngày 3 · Trục Tây (Đèo Tà Nung – Hoàng Diệu)',
        startT: 450,
        stops: [
          {id: 'an-xiumaihd', alt: 'an-banhminga', w: 'breakfast'},
          {id: 'cf-melinh', alt: 'cf-wildernest', w: 'day'},
          {id: 'an-ganuong', alt: 'cf-gach', w: 'lunch'},
          {id: 'an-banhtrang', alt: 'an-nembahung', w: 'lunch'},
          {id: 'nh-laubobatoa', alt: 'nh-oc33', w: 'dinner'}
        ]
      }
    }
  },
  {
    id: 'chill',
    badge: 'Chill & View',
    name: 'Mẫu 2 · Cà phê View Đồi & Hoàng Hôn',
    desc: 'Quán cà phê đẹp không seeding, đồi săn mây & hoàng hôn, nhịp đi nhẹ nhàng.',
    stay: 'o-sochomestay',
    days: {
      d1: {
        label: 'Ngày 1 · Săn mây Cầu Gỗ – Cheo Veooo',
        startT: 180,
        stops: [
          {id: 'may-caugo', alt: 'may-binhminhoi', w: 'dawn'},
          {id: 'cf-cheoveooo', alt: 'cf-tuimoto', w: 'day'},
          {id: 'ci-gadalat', alt: 'ci-cogiang', w: 'day'},
          {id: 'an-banhcan', alt: 'an-banhcanle', w: 'breakfast'},
          {id: 'an-taongo', alt: 'an-lau668', w: 'dinner'}
        ]
      },
      d2: {
        label: 'Ngày 2 · Trục Bắc (Thiên Phúc Đức – Là Việt)',
        startT: 330,
        stops: [
          {id: 'may-thienphucduc', alt: 'may-daphu', w: 'early'},
          {id: 'an-bunbocong', alt: 'an-phobang', w: 'breakfast'},
          {id: 'cf-laviet', alt: 'cf-still', w: 'day'},
          {id: 'cf-changvang', alt: 'cf-kimochi', w: 'sunset'},
          {id: 'nh-cuduc', alt: 'nh-oc33', w: 'dinner'}
        ]
      },
      d3: {
        label: 'Ngày 3 · Trục Nam (Đợi Một Người – Trung tâm)',
        startT: 480,
        stops: [
          {id: 'an-banhuot', alt: 'an-banhuotlong', w: 'breakfast'},
          {id: 'cf-doimotnguoi', alt: 'cf-intheforest', w: 'day'},
          {id: 'cf-lululola', alt: 'ci-tuyenlam', w: 'day'},
          {id: 'an-kembo', alt: 'an-chehe', w: 'day'},
          {id: 'an-suadaunanh', alt: 'nh-chodem', w: 'night'}
        ]
      }
    }
  },
  {
    id: 'food',
    badge: 'Ăn sập · Tránh mưa',
    name: 'Mẫu 3 · Food Tour & Trong Nhà (Tiết kiệm)',
    desc: 'Tập trung quán ăn lâu năm & cà phê trong nhà gần trung tâm, hợp ngày mưa lạnh.',
    stay: 'o-dalatnote',
    days: {
      d1: {
        label: 'Ngày 1 · Săn mây gần – Still Cafe – Lẩu gà',
        startT: 240,
        stops: [
          {id: 'may-xuongrong', alt: 'may-honbo', w: 'dawn'},
          {id: 'an-xiumai', alt: 'an-banhcanle', w: 'breakfast'},
          {id: 'cf-still', alt: 'cf-ancafe', w: 'day'},
          {id: 'ci-lamvien', alt: 'ci-hxh', w: 'day'},
          {id: 'an-taongo', alt: 'an-lau668', w: 'dinner'}
        ]
      },
      d2: {
        label: 'Ngày 2 · Food Tour Trung tâm & Cà phê cổ',
        startT: 450,
        stops: [
          {id: 'an-banhuotlong', alt: 'an-banhcanthuy', w: 'breakfast'},
          {id: 'cf-tung', alt: 'cf-meli', w: 'day'},
          {id: 'an-nembahung', alt: 'an-banhcanh', w: 'lunch'},
          {id: 'an-chehe', alt: 'an-kembo', w: 'day'},
          {id: 'nh-oc33', alt: 'nh-oc1c', w: 'dinner'}
        ]
      },
      d3: {
        label: 'Ngày 3 · Phở Bằng – An Café – Lẩu bò Ba Toa',
        startT: 450,
        stops: [
          {id: 'an-phobang', alt: 'an-banhminga', w: 'breakfast'},
          {id: 'ci-nhathoconga', alt: 'ci-dinh3', w: 'day'},
          {id: 'cf-ancafe', alt: 'cf-laviet', w: 'day'},
          {id: 'an-banhtrang', alt: 'an-suadaunanh', w: 'lunch'},
          {id: 'nh-laubobatoa', alt: 'nh-chodem', w: 'dinner'}
        ]
      }
    }
  }
];

function templateCostPerPerson(tpl) {
  const P = pmap(), F = D.fixed;
  const stayP = P[tpl.stay];
  let sub = F.bus + (stayP ? avgP(stayP) : 150) * F.nights + F.bike + F.fuel;
  for (const dk of DAYS) {
    for (const s of (tpl.days[dk]?.stops || [])) {
      if (P[s.id]) sub += avgP(P[s.id]);
    }
  }
  return Math.round(sub * (1 + F.buffer));
}

function renderTripTemplates() {
  const host = $('trip-templates');
  if (!host) return;
  const wasOpen = host.querySelector('details')?.open || false;
  const P = pmap(), nMem = members().length;
  host.innerHTML = `<details class="trip-tpl-box"${wasOpen ? ' open' : ''}>
    <summary class="trip-tpl-sum">
      <span class="trip-tpl-sum-l">
        <span class="trip-tpl-pill">3 Mẫu tổng</span>
        <span class="tpl-sum-full">Lịch trình 3 ngày 2 đêm trọn gói (chi phí + Plan phụ X từng điểm)</span>
        <span class="tpl-sum-short">3N2Đ + Plan phụ (X)</span>
      </span>
      <span class="trip-tpl-hint"><span class="tpl-hint-full">Bấm xem &amp; áp dụng</span><span class="tpl-hint-short">Xem ▾</span></span>
    </summary>
    <div class="trip-tpl-grid">${TRIP_TEMPLATES.map(tpl => {
      const per = templateCostPerPerson(tpl);
      const stayP = P[tpl.stay];
      const daysHtml = DAYS.map(dk => {
        const dObj = tpl.days[dk];
        const cleanName = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
        const rows = dObj.stops.map((s, idx) => {
          const a = P[s.id], x = P[s.alt];
          return `<li><span class="tpl-idx">${idx + 1}.</span> <span class="tpl-main">${esc(cleanName(a?.name || s.id))}</span> <span class="tpl-alt">— (Phụ: ${esc(cleanName(x?.name || s.alt))})</span></li>`;
        }).join('');
        return `<div class="tpl-day"><div class="tpl-day-h">${esc(dObj.label)}</div><ul>${rows}</ul></div>`;
      }).join('');
      return `<article class="tpl-card">
        <div class="tpl-head">
          <span class="tag cat-tag">${esc(tpl.badge)}</span>
          <span class="tpl-cost">~${tr(per)}/người <small>(${tr(per * nMem)}/${nMem}ng)</small></span>
        </div>
        <h4>${esc(tpl.name)}</h4>
        <p class="tpl-desc">${esc(tpl.desc)}</p>
        <div class="tpl-stay">Chỗ ở mẫu: <b>${esc(stayP ? stayP.name : 'Tự chọn')}</b></div>
        <div class="tpl-days">${daysHtml}</div>
        <button type="button" class="pri sm tpl-apply-btn" data-applytpl="${esc(tpl.id)}">Áp dụng mẫu này (3 ngày + Plan phụ)</button>
      </article>`;
    }).join('')}</div>
  </details>`;
}

// 4 tuyến mẫu sạch 1 mạch (đã kiểm chứng 0 vòng ngược, 0 cắt chéo, 0 quay lại điểm cũ)
const CORRIDOR_PRESETS = [
  {
    id: 'east',
    name: 'Tuyến Đông · Săn mây Cầu Đất',
    desc: 'Đi thẳng 15km ra Cầu Đất 4h → về dần dọc QL20: Chùa Linh Phước → Túi Mơ To → Bánh căn Cô Lệ → Lẩu gà 668',
    startT: 180,
    stops: [
      {id: 'may-caudat', w: 'dawn'},
      {id: 'ci-linhphuoc', w: 'day'},
      {id: 'cf-tuimoto', w: 'day'},
      {id: 'an-banhcanle', w: 'breakfast'},
      {id: 'an-lau668', w: 'dinner'}
    ]
  },
  {
    id: 'south',
    name: 'Tuyến Nam · Tuyền Lâm – Đèo Prenn – Lẩu dê',
    desc: 'Bánh canh Xuân An → Đồi Robin → Datanla → Hồ Tuyền Lâm (quay đầu) → Góc của Tùng → Lẩu dê → Phòng',
    startT: 480,
    stops: [
      {id: 'an-banhcanh', w: 'breakfast'},
      {id: 'ci-robin', w: 'day'},
      {id: 'ci-datanla', w: 'day'},
      {id: 'ci-tuyenlam', w: 'day'},
      {id: 'cf-gocctung', w: 'sunset'},
      {id: 'nh-laude', w: 'dinner'}
    ]
  },
  {
    id: 'west',
    name: 'Tuyến Tây · Đèo Tà Nung – Hoàng Diệu',
    desc: 'Bánh mì xíu mại Bé Linh → Wilder-nest → Gà nướng Tà Nung → Mê Linh (đỉnh 11km) → Hoàng Hôn Chiều → Lẩu bò Ba Toa',
    startT: 450,
    stops: [
      {id: 'an-xiumaihd', w: 'breakfast'},
      {id: 'cf-wildernest', w: 'day'},
      {id: 'an-ganuong', w: 'lunch'},
      {id: 'cf-melinh', w: 'day'},
      {id: 'cf-chiecla', w: 'sunset'},
      {id: 'nh-laubobatoa', w: 'dinner'}
    ]
  },
  {
    id: 'north',
    name: 'Tuyến Bắc · Đồi Đa Phú – Bắc Trung tâm',
    desc: 'Bún bò Công → Đồi Đa Phú (đỉnh 5.6km) → Là Việt Coffee → Ốc nhồi thịt 33 → Kem bơ Thanh Thảo',
    startT: 360,
    stops: [
      {id: 'an-bunbocong', w: 'breakfast'},
      {id: 'may-daphu', w: 'early'},
      {id: 'cf-laviet', w: 'day'},
      {id: 'nh-oc33', w: 'dinner'},
      {id: 'an-kembo', w: 'night'}
    ]
  }
];

function corridorBoxHtml(dk) {
  return `<details class="corridor-box">
    <summary>Tuyến mẫu sạch 1 mạch (không vòng ngược)</summary>
    <div class="corridor-list">${CORRIDOR_PRESETS.map(pr => `
      <div class="corridor-item">
        <div>
          <div class="corridor-name">${esc(pr.name)}</div>
          <div class="corridor-desc">${esc(pr.desc)}</div>
        </div>
        <button type="button" class="sm pri" data-preset="${esc(dk)}|${esc(pr.id)}">Áp dụng</button>
      </div>`).join('')}
    </div>
  </details>`;
}

// Kiểm tra độ thuận tuyến khi thêm/đổi 1 địa điểm vào 1 ngày (theo góc hướng & độ vòng thực)
function routeFitForDay(dk, cand) {
  const H = homePoint(), P = pmap();
  const curStops = planOf(dk).stops.map(s => P[s.id]).filter(Boolean);
  return R.corridorCheck(H, curStops, cand);
}

function suggestBetterDay(cand, excludeDk) {
  const curFit = routeFitForDay(excludeDk, cand);
  let best = null;
  for (const dk of DAYS) {
    if (dk === excludeDk) continue;
    if (planOf(dk).stops.length >= 9) continue;
    const f = routeFitForDay(dk, cand);
    if (f.opposite) continue;
    const score = (f.fit === 'good' ? 0 : f.fit === 'ok' ? 20 : 100) + f.detourKm;
    if (!best || score < best.score) best = {dk, score, ...f};
  }
  if (best && (curFit.opposite || best.detourKm + 1.5 < curFit.detourKm)) return best;
  return null;
}

function findAlternatives(stop, targetMin, dk) {
  const used = new Set(DAYS.flatMap(d => planOf(d).stops.map(s => s.id)));
  const sim = SIMILAR_CAT[stop.cat] || ['cafe', 'an'];
  const H = homePoint(), P = pmap();
  const dayStopsWithout = dk ? planOf(dk).stops.filter(s => s.id !== stop.id).map(s => P[s.id]).filter(Boolean) : [];
  return allPlaces().filter(p => p.cat !== 'o' && p.id !== stop.id && !used.has(p.id)).map(p => {
    const km = R.hav(stop, p);
    const {fit, detourKm, opposite} = R.corridorCheck(H, dayStopsWithout, p);
    const op = R.parseOpenWindow(p.open);
    const isOpenAtTarget = typeof targetMin !== 'number' || (targetMin >= op[0] && targetMin <= op[1]);
    const sameCat = p.cat === stop.cat;
    const isSim = sim.includes(p.cat);
    const tier = (fit === 'bad' ? 30 : fit === 'ok' ? 2 : 0) + (isOpenAtTarget ? 0 : 10) + (sameCat ? 0 : isSim ? 1 : 2);
    const score = tier * 100 + detourKm * 2 + km - (p.trust || 1) * 0.4 - votesFor(p.id).net * 0.25;
    return {p, km, detourKm, fit, opposite, score, sameCat, isOpenAtTarget};
  }).sort((a, b) => a.score - b.score);
}

function altRowHtml(label, badgeCls, item, actionHtml) {
  const p = item.p || item;
  const distTxt = typeof item.detourKm === 'number'
    ? `+${item.detourKm.toFixed(1)} km · `
    : typeof item.km === 'number' ? `${item.km.toFixed(1)} km · ` : '';
  const priceTxt = p.p?.[1] ? '~' + k(avgP(p)) : 'Miễn phí';
  const openTxt = p.open ? ` · Mở: ${esc(p.open)}` : '';
  return `<div class="alt-row">
    <div class="alt-info">
      <div class="alt-title"><span class="plan-badge ${badgeCls || ''}">${esc(label)}</span><span>${esc(p.name)}</span></div>
      <div class="alt-meta">${esc(CATS[p.cat])} · ${distTxt}${priceTxt}${openTxt}${p.approx ? ' · gần đúng' : ''}</div>
    </div>
    <div class="alt-acts">${actionHtml}</div>
  </div>`;
}

function renderAltListHtml(dk, pi, sid, filterText, showAll) {
  const st = pmap()[sid];
  if (!st) return '';
  const sc = curRes?.best?.sched?.find(x => curRes.stops[x.i]?.key === sid);
  const allAlts = findAlternatives(st, sc?.arr, dk);
  const qn = norm(String(filterText || '').trim());
  const matchPlace = p => norm(p.name + ' ' + (D.zones[p.zone] || '') + ' ' + (CATS[p.cat] || '') + ' ' + (p.note || '')).includes(qn);
  const filtered = qn ? allAlts.filter(it => matchPlace(it.p)) : allAlts;
  const shown = (showAll || qn) ? filtered : filtered.slice(0, 5);
  const moreCount = filtered.length - shown.length;
  const rows = shown.map((item, idx) => {
    const better = item.fit === 'bad' ? suggestBetterDay(item.p, dk) : null;
    const label = item.fit === 'bad' ? 'Ngược tuyến' : !item.isOpenAtTarget ? 'Khác giờ' : (idx === 0 && !qn) ? 'Cùng tuyến' : idx === 1 ? 'Plan B' : idx === 2 ? 'Plan C' : 'Thuận đường';
    const cls = item.fit === 'bad' ? 'bad' : !item.isOpenAtTarget ? 'closed-warn' : idx === 0 ? 'near' : idx === 1 ? '' : idx === 2 ? 'c' : 'near';
    const acts = better
      ? `<button type="button" class="sm" data-moveday="${esc(better.dk)}|${sessionOfWindow(item.p.w)}|${esc(item.p.id)}">→ Ngày ${DAYS.indexOf(better.dk) + 1}</button>`
      : `<button type="button" class="sm pri" data-swap="${esc(dk)}|${pi}|${esc(item.p.id)}"${item.fit === 'bad' ? ' data-forcewarn="1"' : ''}>Chọn</button>`;
    return altRowHtml(label, cls, item, `${acts}<a class="btn sm" target="_blank" rel="noopener" href="${esc(gmPlace(item.p))}">Maps</a>`);
  }).join('');
  let usedMatchesHtml = '';
  if (qn && !shown.length) {
    const usedMap = new Map();
    DAYS.forEach((d, idx) => planOf(d).stops.forEach(s => usedMap.set(s.id, {d, num: idx + 1})));
    const usedHits = allPlaces().filter(p => p.cat !== 'o' && p.id !== sid && usedMap.has(p.id) && matchPlace(p));
    if (usedHits.length) {
      usedMatchesHtml = `<div class="alt-list">${usedHits.slice(0, 5).map(p => {
        const u = usedMap.get(p.id);
        const sameDay = u.d === dk;
        return altRowHtml(sameDay ? 'Đã có hôm nay' : `Đang ở Ngày ${u.num}`, 'closed-warn', {p},
          sameDay ? '<span class="note">Đã trong ngày</span>' : `<button type="button" class="sm" data-swapused="${esc(dk)}|${pi}|${esc(u.d)}|${esc(p.id)}">Đổi chéo</button>`);
      }).join('')}</div>`;
    }
  }
  return (rows ? `<div class="alt-list">${rows}</div>` : (usedMatchesHtml || '<span class="note">Không tìm thấy quán phù hợp.</span>'))
    + (moreCount > 0 ? `<button type="button" class="sm alt-more" data-altmore="${esc(dk)}|${pi}|${esc(sid)}">Xem thêm ${moreCount} quán chưa dùng</button>` : '');
}

function fillAltPanel(panel, dk, pi, sid, showAll) {
  const st = pmap()[sid];
  if (!st || !panel) return;
  panel._newPt = null;
  panel.innerHTML = `<div class="alt-head"><span>Thay thế "${esc(st.name)}"</span><button type="button" data-altclose="${esc(dk)}-${pi}" aria-label="Đóng">×</button></div>`
    + `<input type="search" class="alt-search" data-altq="${esc(dk)}|${pi}|${esc(sid)}" placeholder="Tìm nhanh quán (gõ tên, món, khu vực)…">`
    + `<button type="button" class="sm alt-new-btn" data-altnew="${esc(dk)}|${pi}|${esc(sid)}">+ Thêm vị trí mới & thay ngay</button>`
    + `<div class="alt-new-wrap" hidden></div>`
    + `<div class="alt-body">${renderAltListHtml(dk, pi, sid, '', showAll)}</div>`;
  panel.hidden = false;
  panel.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  const inp = panel.querySelector('.alt-search');
  if (inp && window.innerWidth > 768) inp.focus();
}

function defaultWindowForSession(sk, dk, place) {
  if (R.WIN[sk]) return (sk === 'dawn' && dk !== 'd1') ? 'early' : sk;
  if (sk === 'morn') {
    if (place?.cat === 'may' && dk === 'd1') return 'dawn';
    if (place?.cat === 'may') return 'early';
    return 'breakfast';
  }
  if (sk === 'aft') {
    if (place?.w === 'sunset') return 'sunset';
    if (place?.cat === 'an') return 'lunch';
    return 'day';
  }
  return place?.cat === 'nhau' ? 'night' : 'dinner';
}

function renderSessionListHtml(dk, sk, filterText) {
  const usedMap = new Map();
  DAYS.forEach((d, idx) => planOf(d).stops.forEach(s => usedMap.set(s.id, {d, num: idx + 1})));
  const qn = norm(String(filterText || '').trim());
  const matchPlace = p => norm(p.name + ' ' + (D.zones[p.zone] || '') + ' ' + (CATS[p.cat] || '') + ' ' + (p.note || '')).includes(qn);

  const allCands = allPlaces().filter(p => p.cat !== 'o' && !usedMap.has(p.id)).map(p => {
    const op = R.parseOpenWindow(p.open);
    const fits = sk === 'morn' ? op[0] < 690 : sk === 'aft' ? (op[0] < 1050 && op[1] > 690) : op[1] >= 1050;
    const {fit, detourKm, opposite} = routeFitForDay(dk, p);
    const catMatch = (sk === 'morn' && (p.cat === 'may' || p.cat === 'an' || p.cat === 'cafe'))
      || (sk === 'aft' && (p.cat === 'checkin' || p.cat === 'cafe' || p.cat === 'an'))
      || (sk === 'eve' && (p.cat === 'an' || p.cat === 'nhau' || p.cat === 'cafe'));
    const fitRank = fit === 'good' ? 0 : fit === 'ok' ? 1 : 2;
    const score = fitRank * 200 + (fits ? 0 : 60) + (catMatch ? 0 : 15) + detourKm * 2 - votesFor(p.id).net * 1.5 - (p.trust || 1);
    return {p, fits, fit, detourKm, opposite, score};
  }).sort((a, b) => a.score - b.score);

  const filtered = qn ? allCands.filter(it => matchPlace(it.p)) : allCands;
  const shown = qn ? filtered : filtered.slice(0, 6);

  const rowsHtml = shown.map(it => {
    const better = it.fit === 'bad' ? suggestBetterDay(it.p, dk) : null;
    const badge = it.fit === 'bad' ? 'Ngược tuyến' : !it.fits ? 'Khác giờ' : it.fit === 'good' ? 'Cùng tuyến' : 'Thuận đường';
    const bCls = it.fit === 'bad' ? 'bad' : !it.fits ? 'closed-warn' : 'near';
    const actBtn = better
      ? `<button type="button" class="sm" data-moveday="${esc(better.dk)}|${sk}|${esc(it.p.id)}">→ Ngày ${DAYS.indexOf(better.dk) + 1}</button>`
      : `<button type="button" class="sm pri" data-spick="${esc(dk)}|${sk}|${esc(it.p.id)}"${it.fit === 'bad' ? ' data-forcewarn="1"' : ''}>Thêm</button>`;
    return altRowHtml(badge, bCls, it, actBtn);
  }).join('');

  // Nếu người dùng đang gõ search, hiển thị thêm các quán khớp đang nằm ở ngày khác để chuyển nhanh thay vì báo trống
  let usedRowsHtml = '';
  if (qn) {
    const usedHits = allPlaces().filter(p => p.cat !== 'o' && usedMap.has(p.id) && matchPlace(p));
    if (usedHits.length) {
      usedRowsHtml = usedHits.slice(0, 6).map(p => {
        const u = usedMap.get(p.id);
        const sameDay = u.d === dk;
        return altRowHtml(sameDay ? 'Đã có hôm nay' : `Đang ở Ngày ${u.num}`, 'closed-warn', {p},
          sameDay
            ? '<span class="note">Đã trong ngày</span>'
            : `<button type="button" class="sm" data-movehere="${esc(u.d)}|${esc(dk)}|${sk}|${esc(p.id)}">Chuyển về đây</button>`);
      }).join('');
    }
  }

  if (!rowsHtml && !usedRowsHtml) return '<span class="note">Không tìm thấy quán phù hợp — thử từ khoá khác hoặc bấm "+ Thêm vị trí mới".</span>';
  return `<div class="alt-list">${rowsHtml}${usedRowsHtml}</div>`;
}

function openSessionPicker(panel, dk, sk) {
  if (!panel) return;
  panel._newPt = null;
  panel.innerHTML = `<div class="alt-head"><span>Thêm vào ${SESSIONS[sk].label}</span><button type="button" data-sclose="${esc(dk)}-${sk}" aria-label="Đóng">×</button></div>`
    + `<input type="search" class="alt-search" data-sq="${esc(dk)}|${sk}" placeholder="Tìm nhanh quán (gõ tên, món, khu vực)…">`
    + `<button type="button" class="sm alt-new-btn" data-snew="${esc(dk)}|${sk}">+ Thêm vị trí mới bằng link Maps</button>`
    + `<div class="alt-new-wrap" hidden></div>`
    + `<div class="alt-body">${renderSessionListHtml(dk, sk, '')}</div>`;
  panel.hidden = false;
  panel.scrollIntoView({behavior: 'smooth', block: 'nearest'});
  const inp = panel.querySelector('.alt-search');
  if (inp && window.innerWidth > 768) inp.focus();
}

// ---------- vẽ lộ trình: hiện các địa điểm trước, bấm "Tạo đường đi hợp lí" mới tối ưu & vẽ đường ----------
async function renderDay() {
  const my = ++dayToken;
  const pl = planOf(curDay), H = homePoint(), P = pmap(), di = DAYS.indexOf(curDay);
  $('daytabs').innerHTML = DAYS.map((d, i) => {
    const cnt = planOf(d).stops.filter(s => P[s.id]).length;
    return `<button type="button" data-day="${d}" class="${d === curDay ? 'on' : ''}">
      <span class="d-top"><span class="d-num">Ngày ${i + 1}</span><span class="d-cnt${cnt === 0 ? ' empty' : ''}" data-dcnt="${d}" title="${cnt} địa điểm">${cnt}</span></span>
      ${dayDate(i) ? `<span class="d-date">${dlabel(dayDate(i))}</span>` : ''}
    </button>`;
  }).join('');
  const built = isRouteBuilt(curDay);
  syncMapButtons();
  renderTripTemplates();

  const altPairHtml = (stopCfg, pi) => {
    const altP = stopCfg?.alt ? P[stopCfg.alt] : null;
    if (!altP) {
      return `<div class="alt-pair alt-empty"><span class="alt-pair-txt">Chưa có Plan phụ (X)</span><button type="button" class="sm alt-suggest-btn" data-autoalt="${esc(curDay)}|${pi}" title="Tự động chọn quán cùng loại gần & thuận tuyến nhất làm Plan phụ">＋ Gợi ý phụ (X)</button></div>`;
    }
    return `<div class="alt-pair"><span class="alt-pair-txt">Phụ (X): <b>${esc(altP.name)}</b></span><button type="button" class="sm alt-quick-swap" data-quickswap="${esc(curDay)}|${pi}" title="Đổi nhanh giữa điểm chính và điểm phụ">Đổi ⇄</button></div>`;
  };

  const dayBriefHtml = () => {
    const valid = pl.stops.filter(s => P[s.id]);
    if (!valid.length) return '';
    const estCost = Math.round(valid.reduce((acc, s) => acc + avgP(P[s.id]), 0));
    const altReady = valid.filter(s => s.alt && P[s.alt]).length;
    const outCnt = rainPlanMode ? valid.filter(s => isOutdoorPlace(P[s.id])).length : 0;
    return `<div class="day-brief" id="day-brief" aria-label="Tóm tắt nhanh trong ngày">
      <span class="db-pill" data-db-cost="1" title="Ước tính ăn uống &amp; vé tham quan riêng Ngày ${di + 1} (chưa tính phòng/xe)">Dự kiến ~<b>${estCost ? k(estCost) : '0k'}</b>/ng</span>
      <span class="db-pill${altReady === valid.length ? ' full' : ''}" data-db-alt="1" title="Số điểm đã gắn phương án dự phòng Plan phụ (X)">Phụ (X):&nbsp;<b>${altReady}/${valid.length}</b></span>
      ${outCnt ? `<span class="db-pill warn" data-db-out="1">${outCnt} ngoài trời</span>` : ''}
    </div>`;
  };

  // Chế độ 1: Hiện các địa điểm (ghim) trước, chưa tính hay vẽ đường nối
  renderWeather();
  if (!built) {
    curRes = null;
    const rawStops = pl.stops.map((s, pi) => P[s.id] ? {s, st: P[s.id], pi} : null).filter(Boolean);
    const bySess = {morn: [], aft: [], eve: []};
    rawStops.forEach((item, idx) => bySess[sessionOfWindow(item.s.w, item.s.at)].push({...item, idx}));

    let h = `<div class="sess-pills" role="group" aria-label="Nhảy nhanh tới buổi">${['morn', 'aft', 'eve'].map(sk => `<button type="button" class="sess-pill ${sk}" data-jump="sess-${sk}">${SESSIONS[sk].icon}<span class="sess-name">${SESSIONS[sk].short}</span><span class="sess-cnt">${bySess[sk].length}</span></button>`).join('')}</div>`;
    h += dayBriefHtml();
    h += `<div class="node"><div class="tm"><input type="time" class="tm-inp" data-startt="${esc(curDay)}" value="${toHHMM(pl.startT ?? 480)}" aria-label="Giờ xuất phát"></div><div class="stop home"><h4><span class="n">H</span><span>Xuất phát từ ${esc(H.name)}</span></h4>
      <div class="sub">${di === 0 ? 'Tới Đà Lạt 2–3h → về phòng cất đồ → đi săn mây 4–7h' : 'Xuất phát từ phòng'}</div>
      ${H.temp ? '<div class="acts"><button type="button" class="sm swap-trigger" data-pickstay="1">Chọn chỗ ở</button></div>' : ''}</div></div>`;

    for (const sk of ['morn', 'aft', 'eve']) {
      const items = bySess[sk];
      h += `<div class="session-head ${sk}" id="sess-${sk}">
        <span class="s-title">${SESSIONS[sk].icon}<span>${SESSIONS[sk].label}</span></span>
        <span class="s-right"><span class="s-meta">${SESSIONS[sk].range}</span><button type="button" class="sess-add-btn" data-sadd="${esc(curDay)}|${sk}" aria-label="Thêm điểm vào ${SESSIONS[sk].label}">+ Thêm</button></span>
      </div>
      <div class="alt-panel sess-picker" id="sadd-${esc(curDay)}-${sk}" hidden></div>`;
      if (!items.length) {
        h += `<button type="button" class="sess-empty-btn ${sk}" data-sadd="${esc(curDay)}|${sk}">+ Thêm điểm ${SESSIONS[sk].label.toLowerCase()}</button>`;
        continue;
      }
      for (const {s, st, pi, idx} of items) {
        const curStay = Number(s.stay) > 0 ? Number(s.stay) : (R.STAY[st.cat] || 60);
        const stayOpts = [30, 45, 60, 90, 120, 180];
        if (!stayOpts.includes(curStay)) stayOpts.push(curStay);
        stayOpts.sort((a, b) => a - b);
        const timeVal = typeof s.at === 'number' ? toHHMM(s.at) : '';
        const outdoor = rainPlanMode && isOutdoorPlace(st);
        const indoorTag = (rainPlanMode && st.rain) ? ' · <span class="tag rain-tag">Trong nhà</span>' : '';
        const outdoorTag = outdoor ? ' · <span class="tag ap">Ngoài trời</span>' : '';
        h += `<div class="node"><div class="tm">
            <input type="time" class="tm-inp${typeof s.at === 'number' ? ' locked' : ''}" data-tarr="${esc(curDay)}|${pi}" value="${timeVal}" aria-label="Giờ đến ${esc(st.name)}">
            <select class="stay-inp" data-tstay="${esc(curDay)}|${pi}" aria-label="Thời lượng tại ${esc(st.name)}">${stayOpts.map(m => `<option value="${m}"${curStay === m ? ' selected' : ''}>${R.fmtDur(m)}</option>`).join('')}</select>
          </div>
          <div class="stop${outdoor ? ' outdoor-warn' : ''}" data-hl="${idx}" title="Bấm để xem ghim trên bản đồ"><h4><span class="n ${sk}">${idx + 1}</span><span>${esc(st.name)}</span></h4>
          <div class="sub">${st.p[1] ? k(avgP(st)) : 'Miễn phí'} · Mở: ${esc(st.open || 'Xem Maps')}${st.approx ? ' · <span class="tag ap">gần đúng</span>' : ''}${outdoorTag}${indoorTag}</div>
          ${altPairHtml(s, pi)}
          <div class="acts"><select data-w="${esc(curDay)}|${pi}" aria-label="Khung giờ">${Object.keys(R.WLABEL).filter(w => w !== 'dawn' || curDay === 'd1').map(w => `<option value="${w}"${s.w === w ? ' selected' : ''}>${esc(R.WLABEL[w])}</option>`).join('')}</select>
            <a class="btn sm" target="_blank" rel="noopener" href="${esc(gmPlace(st))}">Maps</a>
            <button type="button" class="sm swap-trigger" data-alt="${esc(curDay)}|${pi}|${esc(st.id)}">Thay thế</button>
            <button type="button" class="sm btn-del" data-rm="${esc(curDay)}|${pi}">Bỏ</button></div>
          <div class="alt-panel" id="alt-${esc(curDay)}-${pi}" hidden></div></div></div>`;
      }
    }

    h += `<div class="node"><div class="tm">—</div><div class="stop home"><h4><span class="n">H</span><span>Về ${esc(H.name)}</span></h4><div class="sub">${di === 2 ? 'Trả xe, ra bến xe về.' : 'Nghỉ ngơi tại phòng.'}</div></div></div>`;
    h += corridorBoxHtml(curDay);
    $('daylist').innerHTML = h;
    const wp = rawStops.map(x => x.st.lat + ',' + x.st.lng).join('|');
    $('b-all').href = `https://www.google.com/maps/dir/?api=1&origin=${H.lat},${H.lng}&destination=${H.lat},${H.lng}${wp ? '&waypoints=' + encodeURIComponent(wp) : ''}&travelmode=two-wheeler`;
    drawPinsOnly(curDay);
    return;
  }

  // Chế độ 2: Đã bấm "Tạo đường đi hợp lí" -> chạy OSRM + tối ưu + vẽ đường
  if (!$('daylist').children.length) $('daylist').innerHTML = '<p class="note">Đang tính đường đi…</p>';
  let res;
  try { res = await computeDay(curDay); } catch (e) { $('daylist').innerHTML = '<p>Không tính được lộ trình: ' + esc(e.message) + '</p>'; return; }
  if (my !== dayToken) return;
  curRes = res;
  const {stops, best, seq, legs} = res;

  const bySess = {morn: [], aft: [], eve: []};
  best.sched.forEach((s, idx) => bySess[sessionOf(s.arr)].push({s, idx}));

  let h = `<div class="sess-pills" role="group" aria-label="Nhảy nhanh tới buổi">${['morn', 'aft', 'eve'].map(sk => `<button type="button" class="sess-pill ${sk}" data-jump="sess-${sk}">${SESSIONS[sk].icon}<span class="sess-name">${SESSIONS[sk].short}</span><span class="sess-cnt">${bySess[sk].length}</span></button>`).join('')}</div>`;
  h += dayBriefHtml();
  const hasLockedTime = pl.stops.some(s => typeof s.at === 'number');
  if (best.sched.length) {
    const apexPt = (best.apexSeqIdx > 0 && seq[best.apexSeqIdx]) ? seq[best.apexSeqIdx] : null;
    const apexTxt = apexPt ? ` · quay đầu tại "${esc(shortLabel(apexPt.name))}"` : '';
    if (best.grade === 'clean') {
      h += `<div class="route-grade clean"><span>✓ Đi thẳng 1 mạch${apexTxt} → về thẳng Phòng</span></div>`;
    } else if (best.grade === 'branch') {
      h += `<div class="route-grade branch"><span>✓ Thuận đường${apexTxt} · rẽ nhánh gọn chiều về → về Phòng</span></div>`;
    } else {
      const badSeqIdx = best.badStopSeqIdxs?.[0];
      const badStop = (badSeqIdx && seq[badSeqIdx]) ? seq[badSeqIdx] : null;
      const reason = best.outboundBacktracks > 0 ? 'lùi lại giữa chiều đi trước khi tới điểm xa nhất'
        : best.returnTowardApex > 0 ? 'đã quay đầu về nhưng lại chạy ngược lên hướng cũ'
        : best.extraSpikes > 0 ? 'rẽ sang nhánh khác quá xa / vòng ra–về nhiều lần'
        : best.revisits > 0 ? 'vòng lại gần điểm vừa đi trên chiều về'
        : 'đường đi bị cắt chéo';
      const better = badStop ? suggestBetterDay(badStop, curDay) : null;
      const badPi = badStop ? pl.stops.findIndex(x => x.id === badStop.key) : -1;
      const fixBtn = hasLockedTime
        ? `<button type="button" class="sm pri" data-optimize="${esc(curDay)}">Sắp thẳng lại</button>`
        : (better && badPi >= 0)
          ? `<button type="button" class="sm pri" data-shiftday="${esc(curDay)}|${badPi}|${esc(better.dk)}">Chuyển sang Ngày ${DAYS.indexOf(better.dk) + 1}</button>`
          : '';
      h += `<div class="route-warn"><span>Phát hiện ngược đường (${reason}${badStop ? ' tại "' + esc(badStop.name) + '"' : ''}).</span>${fixBtn}</div>`;
    }
  }

  h += `<div class="node"><div class="tm"><input type="time" class="tm-inp" data-startt="${esc(curDay)}" value="${toHHMM(best.startT)}" aria-label="Giờ xuất phát"></div><div class="stop home"><h4><span class="n">H</span><span>Xuất phát từ ${esc(H.name)}</span></h4>
    <div class="sub">${di === 0 ? 'Tới Đà Lạt 2–3h → về phòng cất đồ → đi săn mây 4–7h' : 'Xuất phát từ phòng'}</div>
    ${H.temp ? '<div class="acts"><button type="button" class="sm swap-trigger" data-pickstay="1">Chọn chỗ ở</button></div>' : ''}</div></div>`;

  for (const sk of ['morn', 'aft', 'eve']) {
    const items = bySess[sk];
    h += `<div class="session-head ${sk}" id="sess-${sk}">
      <span class="s-title">${SESSIONS[sk].icon}<span>${SESSIONS[sk].label}</span></span>
      <span class="s-right"><span class="s-meta">${SESSIONS[sk].range}</span><button type="button" class="sess-add-btn" data-sadd="${esc(curDay)}|${sk}" aria-label="Thêm điểm vào ${SESSIONS[sk].label}">+ Thêm</button></span>
    </div>
    <div class="alt-panel sess-picker" id="sadd-${esc(curDay)}-${sk}" hidden></div>`;

    if (!items.length) {
      h += `<button type="button" class="sess-empty-btn ${sk}" data-sadd="${esc(curDay)}|${sk}">+ Thêm điểm ${SESSIONS[sk].label.toLowerCase()}</button>`;
      continue;
    }

    for (const {s, idx} of items) {
      const st = stops[s.i], l = legs[idx], from = seq[idx], to = seq[idx + 1], pi = pl.stops.findIndex(x => x.id === st.key);
      const curStay = s.stay || R.STAY[st.cat] || 60;
      const stayOpts = [30, 45, 60, 90, 120, 180];
      if (!stayOpts.includes(curStay)) stayOpts.push(curStay);
      stayOpts.sort((a, b) => a - b);
      const outdoor = rainPlanMode && isOutdoorPlace(st);
      const indoorTag = (rainPlanMode && st.rain) ? ' · <span class="tag rain-tag">Trong nhà</span>' : '';
      const outdoorTag = outdoor ? ' · <span class="tag ap">Ngoài trời</span>' : '';
      h += `<div class="leg" data-leg="${idx}"><div class="line"></div><div class="info"><b>${R.fmtDur(s.travel)}</b> · ${(l.dist / 1000).toFixed(1)} km <span class="leg-live">Đang đi</span> <a class="btn sm" target="_blank" rel="noopener" href="${esc(gmDir(from, to))}">Chỉ đường</a>${s.waited >= 90 ? `<span class="note">nghỉ ${R.fmtDur(s.waited)}${curDay === 'd1' ? ' · 14:00 nhận phòng' : ''}</span>` : s.waited ? `<span class="note">chờ ${R.fmtDur(s.waited)}</span>` : ''}</div></div>`;
      h += `<div class="node"><div class="tm">
          <input type="time" class="tm-inp${s.customAt ? ' locked' : ''}" data-tarr="${esc(curDay)}|${pi}" value="${toHHMM(s.arr)}" aria-label="Giờ đến ${esc(st.name)}">
          <select class="stay-inp" data-tstay="${esc(curDay)}|${pi}" aria-label="Thời lượng tại ${esc(st.name)}">${stayOpts.map(m => `<option value="${m}"${curStay === m ? ' selected' : ''}>${R.fmtDur(m)}</option>`).join('')}</select>
          ${s.customAt ? `<button type="button" class="tm-reset" data-tclear="${esc(curDay)}|${pi}">Tự động</button>` : ''}
        </div>
        <div class="stop${hlIdx === idx ? ' hl' : ''}${outdoor ? ' outdoor-warn' : ''}" data-hl="${idx}" title="Bấm để tua tới điểm này"><h4><span class="n ${sk}">${idx + 1}</span><span>${esc(st.name)}</span><span class="live-badge">Đang ở đây</span></h4>
        <div class="sub">${st.p[1] ? k(avgP(st)) : 'Miễn phí'} · Mở: ${esc(st.open || 'Xem Maps')}${st.approx ? ' · <span class="tag ap">gần đúng</span>' : ''}${outdoorTag}${indoorTag}</div>
        ${altPairHtml(pl.stops[pi], pi)}
        ${s.openConflict ? `<div class="late">Giờ mở (${esc(st.open)}) không khớp khung "${esc(R.WLABEL[st.w])}".</div>` : ''}
        ${s.late ? `<div class="late">Trễ ${R.fmtDur(s.late)} so với khung giờ.</div>` : ''}
        <div class="acts"><select data-w="${esc(curDay)}|${pi}" aria-label="Khung giờ">${Object.keys(R.WLABEL).filter(w => w !== 'dawn' || curDay === 'd1').map(w => `<option value="${w}"${pl.stops[pi].w === w ? ' selected' : ''}>${esc(R.WLABEL[w])}</option>`).join('')}</select>
          <a class="btn sm" target="_blank" rel="noopener" href="${esc(gmPlace(st))}">Maps</a>
          <button type="button" class="sm swap-trigger" data-alt="${esc(curDay)}|${pi}|${esc(st.id)}">Thay thế</button>
          <button type="button" class="sm btn-del" data-rm="${esc(curDay)}|${pi}">Bỏ</button></div>
        <div class="alt-panel" id="alt-${esc(curDay)}-${pi}" hidden></div></div></div>`;
    }
  }

  const lastL = legs[legs.length - 1];
  const backFrom = seq.length >= 2 ? seq[seq.length - 2] : H;
  if (best.sched.length) {
    h += `<div class="leg" data-leg="${best.sched.length}"><div class="line"></div><div class="info"><b>${R.fmtDur(best.back)}</b> về · ${(lastL ? (lastL.dist / 1000).toFixed(1) : '0.0')} km <span class="leg-live">Đang về</span> <a class="btn sm" target="_blank" rel="noopener" href="${esc(gmDir(backFrom, H))}">Chỉ đường</a></div></div>`;
  }
  h += `<div class="node"><div class="tm">${R.fmtTime(best.end)}</div><div class="stop home"><h4><span class="n">H</span><span>Về ${esc(H.name)}</span></h4><div class="sub">${di === 2 ? 'Trả xe, ra bến xe về.' : 'Hết ngày.'}${best.over ? ' Về quá 23:00.' : ''}</div></div></div>`;
  h += corridorBoxHtml(curDay);

  $('daylist').innerHTML = h;
  $('b-all').href = allUrl(res);
  drawMap(res);
}
function allUrl(res) {
  const wp = res.seq.slice(1, -1).map(p => p.lat + ',' + p.lng).join('|');
  const o = res.seq[0], d = res.H;
  return `https://www.google.com/maps/dir/?api=1&origin=${o.lat},${o.lng}&destination=${d.lat},${d.lng}${wp ? '&waypoints=' + encodeURIComponent(wp) : ''}&travelmode=two-wheeler`;
}
async function savePlan(dk, stops) {
  const pl = planOf(dk);
  return put('plan', dk, {start: pl.start, startT: pl.startT, stops});
}
async function addStopToDay(id, dk) {
  const pl = planOf(dk);
  if (pl.stops.length >= 9) { toast('Mỗi ngày tối đa 9 điểm.', 'err'); return false; }
  const usedDay = DAYS.find(d => planOf(d).stops.some(s => s.id === id));
  if (usedDay) { toast(`Điểm này đã có ở Ngày ${DAYS.indexOf(usedDay) + 1}.`, 'err'); return false; }
  const p = pmap()[id]; if (!p) return false;
  const w = p.w === 'dawn' && dk !== 'd1' ? 'day' : (p.w || 'day');
  const ok = await savePlan(dk, pl.stops.concat([{id, w}]));
  if (ok) toast(`Đã thêm "${p.name}" vào Ngày ${DAYS.indexOf(dk) + 1}`, 'ok');
  return ok;
}

// ---------- các tab khác ----------
function renderHead() {
  $('who-name').textContent = me ? 'Bạn: ' + mname(me) : 'Chưa chọn tên';
}
function windowMemberStatus(mId, startIdx) {
  const ds = D.dates.slice(startIdx, startIdx + 4);
  const a = S.avail[mId]?.d || {};
  const st = ds.map(d => a[d] || '');
  if (st.includes('n')) return 'n';
  if (st.every(x => x === 'y')) return 'y';
  if (st.some(x => x === 'y' || x === 'm')) return 'm';
  return 'e';
}
function renderAvail() {
  const ds = D.dates, ms = members(), n = ms.length;
  const L2 = {y: '✓ Rảnh', m: '~ Có thể', n: '✕ Bận', '': '—'};
  const w = windows(), best = chosenStart(), curStart = cfgStart();
  const activeStart = curStart || best;
  const activeIdx = Math.max(0, ds.indexOf(activeStart));
  const activeDates = new Set(ds.slice(activeIdx, activeIdx + 4));
  const activeWin = w.find(x => x.start === activeStart) || w[0];

  // Hero banner chốt ngày đi
  const hero = $('avail-hero');
  if (hero && activeWin) {
    const locked = !!curStart;
    const mChips = ms.map(m => {
      const st = windowMemberStatus(m.id, activeWin.s);
      return `<span class="m-chip ${st}"><i class="m-dot"></i>${esc(m.name)}</span>`;
    }).join('');
    hero.className = 'avail-hero card' + (locked ? ' locked' : '');
    hero.innerHTML = `<div class="ah-top">
      <div>
        <span class="ah-badge ${locked ? 'ok' : ''}">${locked ? 'Đã chốt lịch đi' : 'Đề xuất tốt nhất'}</span>
        <div class="ah-dates">Tối ${esc(dlabel(activeWin.start))} → Tối ${esc(dlabel(activeWin.end))}</div>
        <div class="ah-sub">3 ngày 2 đêm · <b>${activeWin.full}/${n}</b> thành viên rảnh chắc cả 4 ngày</div>
      </div>
      <button type="button" class="sm ${locked ? '' : 'pri'}" data-start="${esc(activeWin.start)}">${locked ? 'Bỏ chốt ngày' : 'Chốt khung này'}</button>
    </div>
    <div class="ah-chips">${mChips}</div>`;
  }

  const myTitle = $('my-avail-title');
  if (myTitle) {
    myTitle.textContent = me ? `Chọn ngày rảnh của bạn · ${mname(me)}` : 'Chọn ngày rảnh của bạn';
  }
  const hintEl = $('avail-hint');
  if (hintEl) {
    hintEl.textContent = me
      ? 'Bấm trực tiếp vào từng ngày bên dưới để đổi trạng thái: + Chọn ngày → ✓ Rảnh → ~ Có thể → ✕ Bận.'
      : 'Bấm vào bất kỳ ngày nào bên dưới để chọn tên và đánh dấu lịch rảnh.';
  }

  // 6 nút bấm chọn ngày rảnh rõ ràng ngay trên cùng (mobile 3x2, desktop 6 cột)
  const myGrid = $('my-avail-grid');
  if (myGrid) {
    const myAvail = me ? (S.avail[me]?.d || {}) : {};
    const myIdAttr = me || '__pick__';
    const locked = !!curStart;
    myGrid.innerHTML = ds.map(d => {
      const dt = pd(d);
      const v = myAvail[d] || '';
      const inWin = activeDates.has(d);
      const stTxt = v === 'y' ? '✓ Rảnh' : v === 'm' ? '~ Có thể' : v === 'n' ? '✕ Bận' : '+ Chọn ngày';
      return `<button type="button" class="day-pick-btn ${v || 'empty'}${inWin ? ' in-win' : ''}" data-av="${esc(myIdAttr)}|${d}" aria-pressed="${v ? 'true' : 'false'}">
        <span class="dp-top">
          <span class="dp-day"><span class="dp-wd">${WD[dt.getDay()]}</span><span class="dp-dt">${dt.getDate()}/${dt.getMonth() + 1}</span></span>
          ${inWin ? `<span class="dp-win" title="${locked ? 'Khung đã chốt' : 'Thuộc khung đề xuất'}">${locked ? 'Đã chốt' : 'Đề xuất'}</span>` : ''}
        </span>
        <span class="dp-st">${stTxt}</span>
      </button>`;
    }).join('');
  }

  // Bảng lịch rảnh có highlight cột thuộc khung đi + dòng tổng số người rảnh/có thể/bận ở tfoot
  const dayStats = ds.map(d => {
    let yes = 0, maybe = 0, no = 0;
    for (const m of ms) {
      const v = S.avail[m.id]?.d?.[d] || '';
      if (v === 'y') yes++;
      else if (v === 'm') maybe++;
      else if (v === 'n') no++;
    }
    return {yes, maybe, no};
  });
  const thead = `<thead><tr><th>Thành viên</th>${ds.map(d => {
    const dt = pd(d);
    const inWin = activeDates.has(d);
    return `<th class="${inWin ? 'win-col' : ''}"><span class="av-wd">${WD[dt.getDay()]}</span><span class="av-dt">${dt.getDate()}/${dt.getMonth() + 1}</span></th>`;
  }).join('')}</tr></thead>`;

  const tbody = `<tbody>${ms.map(m => {
    const a = S.avail[m.id]?.d || {}, mine = m.id === me;
    return `<tr class="${mine ? 'is-me' : ''}">
      <td><span class="mem-cell"><span class="av-ava">${esc(initials(m.name))}</span><b>${esc(m.name)}</b>${mine ? '<span class="me-pill">Bạn</span>' : ''}</span></td>
      ${ds.map(d => {
        const v = a[d] || '';
        const inWin = activeDates.has(d);
        if (mine) {
          return `<td class="${inWin ? 'win-col' : ''}"><button type="button" class="av ${v || 'empty'}" data-av="${esc(m.id)}|${d}" aria-label="${esc(m.name)} ${dlabel(d)}: ${v ? L2[v] : 'Chưa chọn'}">${v ? L2[v] : '+ Chọn'}</button></td>`;
        }
        return `<td class="${inWin ? 'win-col' : ''}"><span class="av-pill ${v || 'empty'}" aria-label="${esc(m.name)} ${dlabel(d)}: ${L2[v]}">${v ? L2[v] : '—'}</span></td>`;
      }).join('')}
    </tr>`;
  }).join('')}</tbody>`;

  const tfoot = `<tfoot><tr><td>Tổng rảnh</td>${dayStats.map(({yes, maybe, no}, idx) => {
    const cls = yes === n ? 'full' : yes >= Math.ceil(n * 0.65) ? 'high' : no > 0 ? 'warn' : '';
    const inWin = activeDates.has(ds[idx]);
    const subParts = [];
    if (maybe > 0) subParts.push(`<span class="dc-m">+${maybe} có thể</span>`);
    if (no > 0) subParts.push(`<span class="dc-n">${no} bận</span>`);
    return `<td class="${inWin ? 'win-col' : ''}"><div class="day-cnt-wrap"><span class="day-cnt ${cls}" data-daycnt="${ds[idx]}">${yes}/${n} rảnh</span>${subParts.length ? `<small class="day-cnt-sub">${subParts.join(' · ')}</small>` : ''}</div></td>`;
  }).join('')}</tr></tfoot>`;

  $('avail').innerHTML = thead + tbody + tfoot;

  // 3 khung ứng viên dạng thẻ chi tiết
  $('windows').innerHTML = w.map((x, idx) => {
    const isLocked = x.start === curStart;
    const isBest = x.start === best;
    const pct = Math.round(x.score / n * 100);
    const chips = ms.map(m => {
      const st = windowMemberStatus(m.id, x.s);
      return `<span class="m-chip ${st}"><i class="m-dot"></i>${esc(m.name)}</span>`;
    }).join('');
    return `<div class="win-card${isLocked ? ' locked' : isBest ? ' best' : ''}">
      <div class="win-head">
        <span class="win-tag ${isLocked ? 'locked' : isBest ? 'best' : ''}">${isLocked ? 'Đã chốt' : isBest ? 'Tốt nhất' : 'Khung ' + (idx + 1)}</span>
        <span class="win-pct">${x.full}/${n} rảnh chắc</span>
      </div>
      <div class="win-dates">Tối ${esc(dlabel(x.start))} → Tối ${esc(dlabel(x.end))}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="win-chips">${chips}</div>
      <button type="button" class="sm win-btn ${isLocked ? 'pri' : ''}" data-start="${esc(x.start)}">${isLocked ? 'Đã chốt khung này' : 'Chốt khung này'}</button>
    </div>`;
  }).join('');
}

function renderPlaces() {
  const list = allPlaces();
  const exactCnt = list.filter(p => !p.approx).length;

  const sortEl = $('place-sort');
  if (sortEl && sortEl.value !== placeSort) sortEl.value = placeSort;

  const counts = {all: list.length, rain: list.filter(p => p.rain).length, approx: list.filter(p => p.approx).length};
  for (const cid of Object.keys(CATS)) counts[cid] = list.filter(p => p.cat === cid).length;

  const fs = [['all', 'Tất cả']]
    .concat(Object.entries(CATS))
    .concat(counts.rain ? [['rain', 'Tránh mưa']] : [])
    .concat(counts.approx ? [['approx', 'Cần sửa vị trí']] : []);

  $('filters').innerHTML = fs.map(([id, n]) => `<button type="button" data-f="${id}" class="${filt === id ? 'on' : ''}">${esc(n)} <span class="f-cnt">${counts[id] || 0}</span></button>`).join('');

  const inPlan = new Map(); DAYS.forEach((d, i) => planOf(d).stops.forEach(s => inPlan.set(s.id, {dk: d, num: i + 1})));
  const qn = norm(searchQ.trim());
  const matchQ = p => !qn || norm(p.name + ' ' + (D.zones[p.zone] || '') + ' ' + (p.note || '') + ' ' + (CATS[p.cat] || '')).includes(qn);
  let fallbackAll = false;
  let shown = list.filter(p => {
    const matchFilt = filt === 'all' || (filt === 'rain' ? !!p.rain : filt === 'approx' ? !!p.approx : p.cat === filt);
    return matchFilt && matchQ(p);
  }).map(p => ({p, v: votesFor(p.id)}));
  if (qn && !shown.length && filt !== 'all') {
    const allHits = list.filter(matchQ).map(p => ({p, v: votesFor(p.id)}));
    if (allHits.length) {
      shown = allHits;
      fallbackAll = true;
    }
  }

  const subEl = $('places-sub');
  if (subEl) {
    subEl.textContent = qn
      ? `Đang hiện ${shown.length}/${list.length} địa điểm khớp "${searchQ.trim()}".`
      : `${list.length} địa điểm đã lọc seeding (${exactCnt} toạ độ chuẩn) · bấm +Ngày để thêm hoặc bấm thẻ Ngày để xem trên lộ trình.`;
  }

  if (placeSort === 'price-asc') shown.sort((a, b) => avgP(a.p) - avgP(b.p) || b.p.trust - a.p.trust);
  else if (placeSort === 'price-desc') shown.sort((a, b) => avgP(b.p) - avgP(a.p) || b.p.trust - a.p.trust);
  else if (placeSort === 'zone') shown.sort((a, b) => String(a.p.zone).localeCompare(String(b.p.zone)) || b.p.trust - a.p.trust);
  else shown.sort((a, b) => b.v.net - a.v.net || b.p.trust - a.p.trust || a.p.name.localeCompare(b.p.name, 'vi'));

  const stayed = cfgStay();
  const fallbackNote = fallbackAll
    ? `<div class="search-fallback-note">Không có trong mục đang lọc — đang hiện <b>${shown.length}</b> kết quả trong tất cả ${list.length} địa điểm. <button type="button" class="link-btn" data-f="all">Về Tất cả</button></div>`
    : '';
  $('places').innerHTML = fallbackNote + (shown.map(({p, v}) => {
    const my = S.votes[me]?.v?.[p.id] || 0, stay = stayed === p.id, planHit = inPlan.get(p.id);
    const dayNum = planHit?.num || 0;
    const priceLabel = p.p[1] ? k(p.p[0]) + (p.p[1] !== p.p[0] ? '–' + k(p.p[1]) : '') + (p.cat === 'o' ? '/đêm' : '/người') : 'Miễn phí';
    return `<div class="card place${dayNum || stay ? ' in-plan' : ''}">
      <div class="place-top">
        <span class="tag cat-tag">${esc(CATS[p.cat])}</span>
        ${p.trust === 3 ? '<span class="tag t3">Uy tín cao</span>' : ''}
        ${p.rain ? '<span class="tag rain-tag">Trong nhà</span>' : ''}
        ${dayNum ? `<button type="button" class="tag inplan tag-jump" data-gotoday="${esc(planHit.dk)}|${esc(p.id)}" title="Xem trên Lộ trình Ngày ${dayNum}">Ngày ${dayNum} ↗</button>` : ''}
        ${stay ? '<span class="tag inplan">Đang ở</span>' : ''}
        ${p.approx ? '<span class="tag ap">Gần đúng</span>' : ''}
        ${p.custom ? `<span class="tag">${esc(mname(p.by))} thêm</span>` : ''}
      </div>
      <h3>${esc(p.name)}</h3>
      <div class="place-meta-row">
        <span class="p-price">${esc(priceLabel)}</span>
        <span class="meta">${esc(p.open)}</span>
      </div>
      <div class="meta">${esc(D.zones[p.zone] || '')}</div>
      <p>${esc(p.note)}</p>
      <div class="row" style="font-size:13px"><a href="${esc(gmPlace(p))}" target="_blank" rel="noopener">Mở Google Maps</a>${okUrl(p.src) ? ` · <a href="${esc(p.src)}" target="_blank" rel="noopener">Nguồn</a>` : ''}${p.custom ? ` · <button type="button" class="sm btn-del" data-delplace="${esc(p.id.slice(2))}">Xoá</button>` : ''}</div>
      ${p.approx ? `<div class="apfix"><input type="text" id="fix-${esc(p.id)}" placeholder="Dán link Maps để sửa vị trí" aria-label="Link Maps của ${esc(p.name)}"><button type="button" class="sm" data-fix="${esc(p.id)}">Lưu</button></div>` : ''}
      ${p.cat === 'o' ? `<div style="margin-top:6px"><button type="button" class="sm ${stay ? 'pri' : 'swap-trigger'}" data-stay="${esc(p.id)}">${stay ? 'Đã chốt chỗ ở' : 'Chốt làm chỗ ở'}</button></div>` : !dayNum ? `<div class="day-quick"><span>Thêm vào:</span>${DAYS.map((d, i) => `<button type="button" data-qadd="${esc(p.id)}|${d}">+ Ngày ${i + 1}</button>`).join('')}</div>` : ''}
      <div class="vote"><button type="button" class="sm up${my === 1 ? ' on' : ''}" data-vote="${esc(p.id)}|1" aria-label="Thích">Thích</button><span class="net">${v.net > 0 ? '+' : ''}${v.net}</span><button type="button" class="sm down${my === -1 ? ' on' : ''}" data-vote="${esc(p.id)}|-1" aria-label="Không thích">Bỏ</button>
      <span class="voters">${v.up.length ? 'Thích: ' + v.up.map(i => esc(mname(i))).join(', ') : ''}${v.down.length ? ' · Bỏ: ' + v.down.map(i => esc(mname(i))).join(', ') : ''}</span></div></div>`;
  }).join('') || '<p class="note">Không tìm thấy địa điểm phù hợp bộ lọc.</p>');
}

function budget() {
  const F = D.fixed, items = [], P = pmap();
  const stay = allPlaces().find(p => p.cat === 'o' && p.id === cfgStay());
  items.push(['Xe Sài Gòn – Đà Lạt (2 chiều)', F.bus]);
  items.push(['Chỗ ở ' + F.nights + ' đêm' + (stay ? ': ' + stay.name : ' (tạm 150k/đêm)'), (stay ? avgP(stay) : 150) * F.nights]);
  items.push(['Thuê xe máy 3 ngày (chia 2)', F.bike]); items.push(['Xăng (chia 2)', F.fuel]);
  const byCat = {};
  for (const d of DAYS) for (const s of planOf(d).stops) { const p = P[s.id]; if (p) byCat[p.cat] = (byCat[p.cat] || 0) + avgP(p); }
  for (const c of ['may', 'an', 'cafe', 'nhau', 'checkin']) if (byCat[c]) items.push([CATS[c], byCat[c]]);
  const sub = items.reduce((a, b) => a + b[1], 0);
  items.push(['Dự phòng ' + Math.round(F.buffer * 100) + '%', sub * F.buffer]);
  return {items, total: sub * (1 + F.buffer), stay};
}

function renderBudget() {
  const b = budget(), F = D.fixed, max = F.max * 1.25, nMem = members().length;
  $('b-total').textContent = tr(b.total);
  $('b-total').className = 'total ' + (b.total <= F.max ? 'ok' : 'over');
  const grpEl = $('b-group');
  if (grpEl) grpEl.textContent = `≈ ${tr(b.total * nMem)} / ${nMem} người`;
  $('b-verdict').textContent = b.total > F.max ? 'Vượt ' + k(b.total - F.max) + ' so với trần 4 triệu.' : b.total < F.min ? 'Dưới 3 triệu, còn dư ' + k(F.min - b.total) + ' so với mục tiêu.' : 'Nằm đẹp trong khoảng mục tiêu 3–4 triệu/người.';
  $('b-gauge').innerHTML = `<div class="band" style="left:${F.min / max * 100}%;width:${(F.max - F.min) / max * 100}%"></div><i style="width:${Math.min(100, b.total / max * 100)}%"></i>`;
  const top = Math.max(...b.items.map(x => x[1]), 1);
  $('b-rows').innerHTML = b.items.map(([n, v]) => {
    const pct = Math.round((v / Math.max(1, b.total)) * 100);
    return `<div class="r"><span class="bud-lbl">${esc(n)} <small class="bud-pct">${pct}%</small></span><div class="bar"><i style="width:${(v / top * 100).toFixed(0)}%"></i></div><b class="bud-val">${k(v)}<small>${k(v * nMem)}</small></b></div>`;
  }).join('');
  const H = homePoint();
  $('stay-now').textContent = H.temp ? 'Chưa chốt chỗ ở' : H.name;
  const smEl = $('stay-meta');
  if (smEl) {
    smEl.textContent = b.stay
      ? `${k(avgP(b.stay))}/người/đêm · ${k(avgP(b.stay) * F.nights)} cho ${F.nights} đêm (~${tr(avgP(b.stay) * F.nights * nMem)} cả nhóm)`
      : `Đang tính tạm 150k/người/đêm (300k cho ${F.nights} đêm).`;
  }
}

// Định dạng tiền kiểu Việt Nam (đơn vị k): 300 -> "300", 3000 -> "3.000", -1500 -> "-1.500"
function parseK(str) {
  let s = String(str ?? '').trim().toLowerCase().replace(/k/g, '').replace(/\s+/g, '');
  if (!s || s === '-') return 0;
  const neg = s.startsWith('-');
  s = s.replace(/-/g, '').replace(/\./g, '').replace(',', '.');
  const v = Number(s);
  if (!Number.isFinite(v)) return 0;
  return neg ? -v : v;
}
function fmtKInput(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v === 0) return '';
  const neg = v < 0 ? '-' : '';
  const rounded = Math.round(Math.abs(v) * 10) / 10;
  const [intPart, decPart] = String(rounded).split('.');
  const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return neg + withDots + (decPart ? ',' + decPart : '');
}
function formatLiveKInput(raw) {
  let s = String(raw ?? '').replace(/[^0-9\-,]/g, '');
  const neg = s.startsWith('-') ? '-' : '';
  s = s.replace(/-/g, '');
  const commaIdx = s.indexOf(',');
  let intPart = commaIdx >= 0 ? s.slice(0, commaIdx) : s;
  const decPart = commaIdx >= 0 ? s.slice(commaIdx + 1).replace(/,/g, '').slice(0, 1) : null;
  intPart = intPart.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return neg + intPart + (decPart !== null ? ',' + decPart : '');
}
function fmtSheetNum(n) { return fmtKInput(n); }
function sheetRowsSorted() {
  return Object.entries(S.sheet || {}).filter(([, r]) => r && typeof r === 'object').sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
}
function computeSheetTotals(ms, rows) {
  const bal = {};
  ms.forEach(m => bal[m.id] = 0);
  let grand = 0;
  for (const [, r] of rows) {
    const vals = r.vals || {};
    for (const m of ms) {
      const v = Number(vals[m.id]) || 0;
      bal[m.id] += v;
      grand += v;
    }
  }
  return {bal, grand};
}
function computeSettlements(bal) {
  const pos = [], neg = [];
  for (const [id, v] of Object.entries(bal)) { if (v > 0.5) pos.push([id, v]); else if (v < -0.5) neg.push([id, -v]); }
  pos.sort((a, b) => b[1] - a[1]); neg.sort((a, b) => b[1] - a[1]);
  const tx = []; let i = 0, j = 0;
  while (i < neg.length && j < pos.length) {
    const a = Math.min(neg[i][1], pos[j][1]);
    tx.push([neg[i][0], pos[j][0], a]);
    neg[i][1] -= a; pos[j][1] -= a;
    if (neg[i][1] < 0.5) i++;
    if (pos[j][1] < 0.5) j++;
  }
  return tx;
}
function renderCostKpis(ms, bal, colsCount) {
  const kpiEl = $('cost-kpis');
  if (!kpiEl) return;
  const tx = computeSettlements(bal);
  const txSum = tx.reduce((a, t) => a + t[2], 0);
  const topCred = Object.entries(bal).filter(([, v]) => v > 0.5).sort((a, b) => b[1] - a[1])[0];
  const b = budget();
  const hasMe = me && Object.prototype.hasOwnProperty.call(bal, me);
  const myVal = hasMe ? (bal[me] || 0) : 0;
  const myCls = myVal > 0.4 ? 'ok' : myVal < -0.4 ? 'over' : '';
  const mySub = myVal > 0.4 ? 'Bạn đang được nhận lại' : myVal < -0.4 ? 'Bạn cần đóng thêm' : 'Tài khoản bạn đã cân bằng';
  const thirdCard = hasMe
    ? `<div class="kpi-card is-me" data-kpi-me="1">
        <span class="kpi-lbl">Số dư của bạn (${esc(mname(me))})</span>
        <strong class="kpi-val ${myCls}">${myVal > 0.4 ? '+' : ''}${k(myVal)}</strong>
        <span class="kpi-sub">${mySub}</span>
      </div>`
    : `<div class="kpi-card">
        <span class="kpi-lbl">Ứng tiền nhiều nhất</span>
        <strong class="kpi-val ${topCred ? 'ok' : ''}">${topCred ? esc(mname(topCred[0])) : '—'}</strong>
        <span class="kpi-sub">${topCred ? 'Đang dư +' + k(topCred[1]) : 'Chưa phát sinh ứng'}</span>
      </div>`;
  kpiEl.innerHTML = `
    <div class="kpi-card">
      <span class="kpi-lbl">Mục chi đã ghi</span>
      <strong class="kpi-val">${colsCount}</strong>
      <span class="kpi-sub">cột trên bảng Excel</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-lbl">Cần chuyển khoản</span>
      <strong class="kpi-val ${tx.length ? '' : 'ok'}">${tx.length ? k(txSum) : '0k'}</strong>
      <span class="kpi-sub">${tx.length ? tx.length + ' giao dịch chốt sổ' : 'Cả nhóm đã cân bằng'}</span>
    </div>
    ${thirdCard}
    <div class="kpi-card">
      <span class="kpi-lbl">Dự trù / người</span>
      <strong class="kpi-val">${tr(b.total)}</strong>
      <span class="kpi-sub">≈ ${tr(b.total * ms.length)} / ${ms.length} người</span>
    </div>`;
}
function renderSheetSummary(ms, bal, colsCount) {
  const mx = Math.max(1, ...Object.values(bal).map(Math.abs));
  $('balances').innerHTML = ms.map(m => {
    const v = bal[m.id];
    const isMe = m.id === me;
    const cls = v > 0.4 ? 'ok' : v < -0.4 ? 'over' : '';
    const tag = v > 0.4 ? 'Nhận lại' : v < -0.4 ? 'Cần đóng' : 'Cân bằng';
    const barColor = v >= 0 ? 'var(--ok)' : 'var(--err)';
    return `<div class="bal${isMe ? ' is-me' : ''}"><span class="bal-who"><span class="av-ava sm">${esc(initials(m.name))}</span><span>${esc(m.name)}</span>${isMe ? '<span class="me-pill">Bạn</span>' : ''}</span><div class="bar"><i style="width:${(Math.abs(v) / mx * 100).toFixed(0)}%;background:${barColor}"></i></div><span class="bal-num"><b class="${cls}">${v > 0 ? '+' : ''}${k(v)}</b><small class="bal-tag ${cls}">${tag}</small></span></div>`;
  }).join('');
  const tx = computeSettlements(bal);
  const scEl = $('settle-count');
  if (scEl) scEl.textContent = tx.length ? `${tx.length} lệnh` : 'Cân bằng';
  $('settle').innerHTML = tx.map(([a, b, v]) => {
    const meRole = a === me ? 'Bạn gửi' : b === me ? 'Bạn nhận' : '';
    const roleCls = a === me ? 'over' : b === me ? 'ok' : '';
    return `
    <div class="settle-row${meRole ? ' is-me' : ''}">
      <div class="settle-flow">
        <span class="av-ava sm">${esc(initials(mname(a)))}</span>
        <b>${esc(mname(a))}</b>
        <span class="settle-arr" aria-hidden="true">→</span>
        <span class="av-ava sm">${esc(initials(mname(b)))}</span>
        <b>${esc(mname(b))}</b>
        ${meRole ? `<span class="settle-me-tag ${roleCls}">${meRole}</span>` : ''}
      </div>
      <div class="settle-right">
        <strong class="settle-amt">${k(v)}</strong>
        <button type="button" class="sm" data-settlepaid="${esc(a)}|${esc(b)}|${Math.round(v * 10) / 10}">Đã trả</button>
      </div>
    </div>`;
  }).join('') || '<div class="empty-inline">Cả nhóm đã cân bằng, không cần chuyển khoản thêm.</div>';
  if (typeof colsCount === 'number') renderCostKpis(ms, bal, colsCount);
}
function updateSplitPreview() {
  const amt = parseK($('xs-amt')?.value || '');
  const vndEl = $('xs-vnd');
  if (vndEl) vndEl.textContent = amt > 0 ? `= ${(Math.round(amt * 1000)).toLocaleString('vi-VN')} đ` : '';
  const prevEl = $('xs-preview');
  if (!prevEl) return;
  const payer = $('xs-who')?.value || '';
  const forIds = [...document.querySelectorAll('#xs-for input:checked')].map(x => x.value);
  if (!(amt > 0)) {
    prevEl.textContent = 'Nhập tổng tiền để xem mức chia mỗi người.';
    prevEl.classList.remove('ready');
    return;
  }
  if (!forIds.length) {
    prevEl.textContent = 'Chọn ít nhất 1 thành viên để chia tiền.';
    prevEl.classList.remove('ready');
    return;
  }
  const share = amt / forIds.length;
  prevEl.innerHTML = `<b>${esc(mname(payer))}</b> trả <b>${k(amt)}</b> · Chia đều <b>${forIds.length} người</b> = <b>${k(share)}/người</b>`;
  prevEl.classList.add('ready');
}
function colSumMeta(sum) {
  const rounded = Math.round(sum || 0);
  if (Math.abs(sum || 0) < 0.5) {
    return {
      html: '0',
      cls: 'num balanced',
      title: 'Cột thu – chi đã cân bằng (0k)',
      imbalanced: false
    };
  }
  const sign = rounded > 0 ? '+' : '';
  const txt = `${sign}${rounded.toLocaleString('vi-VN')}k`;
  return {
    html: `<span class="xls-diff-pill">Chênh ${txt}</span>`,
    cls: `num ${rounded > 0 ? 'pos' : 'neg'} imbalanced`,
    title: `Tổng cột thu – chi đang lệch ${txt}. Kiểm tra lại số + (đã trả) và - (phải đóng).`,
    imbalanced: true
  };
}
function applyColSumTd(td, sum) {
  if (!td) return;
  const meta = colSumMeta(sum);
  td.className = meta.cls;
  td.innerHTML = meta.html;
  td.title = meta.title;
  if (meta.imbalanced) td.dataset.imbalanced = '1';
  else delete td.dataset.imbalanced;
}
function renderExcel() {
  const table = $('xls-table');
  if (!table) return;
  const ms = members();
  const whoSel = $('xs-who');
  if (whoSel) {
    const keep = whoSel.value;
    whoSel.innerHTML = ms.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
    whoSel.value = (whoSel.dataset.touched === '1' && keep) ? keep : (me || ms[0].id);
  }
  const fb = $('xs-for');
  if (fb && fb.children.length !== ms.length) {
    fb.innerHTML = ms.map(m => `<label><input type="checkbox" value="${esc(m.id)}" checked> ${esc(m.name)}</label>`).join('');
  }

  const cols = sheetRowsSorted();
  const {bal, grand} = computeSheetTotals(ms, cols);
  const colSums = {};
  for (const [id, r] of cols) {
    const vals = r.vals || {};
    colSums[id] = ms.reduce((acc, m) => acc + (Number(vals[m.id]) || 0), 0);
  }

  const thead = `<thead><tr>
    <th class="c-name">Thành viên</th>
    ${cols.length
      ? cols.map(([id, r]) => `<th class="xls-col-head">
          <div class="xls-col-top">
            <input type="text" class="xls-cell" data-xid="${esc(id)}" data-xcol="item" value="${esc(r.item || '')}" title="${esc(r.item || '')}" placeholder="Tên mục chi" aria-label="Tên mục chi">
            <button type="button" class="xls-del" data-xdel="${esc(id)}" aria-label="Xoá mục chi">×</button>
          </div>
          <input type="text" class="xls-cell xls-col-sub" data-xid="${esc(id)}" data-xcol="date" value="${esc(r.date || '')}" title="${esc(r.date || '')}" placeholder="Ngày / ghi chú" aria-label="Ngày">
        </th>`).join('')
      : `<th class="xls-col-head" style="color:var(--mute);font-weight:600;padding:10px 12px">Chưa có cột chi phí</th>`}
    <th class="c-sum">Tổng người</th>
  </tr></thead>`;

  const tbody = `<tbody>${ms.map((m, mi) => {
    const isMe = m.id === me;
    const mTotal = bal[m.id] || 0;
    const mCls = mTotal > 0.4 ? ' ok' : mTotal < -0.4 ? ' over' : '';
    const cells = cols.length
      ? cols.map(([id, r]) => {
          const v = Number(r.vals?.[m.id]) || 0;
          const cls = v > 0 ? ' pos' : v < 0 ? ' neg' : '';
          return `<td class="c-mem"><input type="text" inputmode="text" class="xls-cell xls-num fmt-k${cls}" data-xid="${esc(id)}" data-xcol="m:${esc(m.id)}" value="${esc(fmtSheetNum(v))}" placeholder="0" aria-label="${esc(m.name)} - ${esc(r.item || 'Mục chi')}"></td>`;
        }).join('')
      : (mi === 0 ? `<td rowspan="${ms.length}" class="xls-empty-td">Bấm <b>+ Thêm cột chi</b>, <b>Chia đều nhanh</b> hoặc <b>4 mục cố định</b> để bắt đầu theo dõi thu chi.</td>` : '');
    return `<tr${isMe ? ' class="is-me" data-me-row="1"' : ''}>
      <td class="c-name"><span class="mem-cell"><span class="av-ava sm">${esc(initials(m.name))}</span><span class="mem-nm">${esc(m.name)}</span>${isMe ? '<span class="me-pill">Bạn</span>' : ''}</span></td>
      ${cells}
      <td class="c-sum${mCls}" data-msum="${esc(m.id)}">${mTotal ? (mTotal > 0 ? '+' : '') + Math.round(mTotal).toLocaleString('vi-VN') + 'k' : '0'}</td>
    </tr>`;
  }).join('')}</tbody>`;

  const grandMeta = colSumMeta(grand);
  const tfoot = `<tfoot><tr>
    <td class="c-name">TỔNG</td>
    ${cols.length
      ? cols.map(([id]) => {
          const meta = colSumMeta(colSums[id] || 0);
          return `<td class="${meta.cls}" data-csum="${esc(id)}"${meta.imbalanced ? ' data-imbalanced="1"' : ''} title="${esc(meta.title)}">${meta.html}</td>`;
        }).join('')
      : '<td></td>'}
    <td class="${grandMeta.cls}" data-grand="1"${grandMeta.imbalanced ? ' data-imbalanced="1"' : ''} title="${esc(grandMeta.title)}">${grandMeta.html}</td>
  </tr></tfoot>`;

  table.innerHTML = thead + tbody + tfoot;
  renderSheetSummary(ms, bal, cols.length);
  updateSplitPreview();
  syncExcelScrollEdge();
}
function syncExcelScrollEdge() {
  const wrap = document.querySelector('#sub-excel .xls-wrap');
  const card = wrap?.closest('.xls-card');
  if (!wrap || !card) return;
  const maxScroll = Math.max(0, wrap.scrollWidth - wrap.clientWidth);
  card.classList.toggle('scrolled-l', wrap.scrollLeft > 4);
  card.classList.toggle('has-more-r', maxScroll > 6 && wrap.scrollLeft < maxScroll - 4);
  const hint = card.querySelector('.xls-scroll-hint');
  if (hint) hint.hidden = maxScroll <= 6;
}
document.querySelector('#sub-excel .xls-wrap')?.addEventListener('scroll', syncExcelScrollEdge, {passive: true});
window.addEventListener('resize', syncExcelScrollEdge, {passive: true});
function copySettlementSummary() {
  const ms = members(), cols = sheetRowsSorted();
  const {bal} = computeSheetTotals(ms, cols);
  const tx = computeSettlements(bal);
  const lines = ['CHỐT SỔ CHI PHÍ ĐÀ LẠT 2027'];
  lines.push('Tổng từng người:');
  ms.forEach(m => {
    const v = bal[m.id] || 0;
    lines.push(`- ${m.name}: ${v > 0 ? '+' : ''}${k(v)}`);
  });
  lines.push('');
  if (tx.length) {
    lines.push('Cần chuyển khoản:');
    tx.forEach(([a, b, v]) => lines.push(`- ${mname(a)} -> ${mname(b)}: ${k(v)}`));
  } else {
    lines.push('Cả nhóm đã cân bằng!');
  }
  const text = lines.join('\n');
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('Đã sao chép chốt sổ để dán Zalo', 'ok')).catch(() => toast('Không sao chép được', 'err'));
  } else {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Đã sao chép chốt sổ', 'ok'); } catch { toast('Không sao chép được', 'err'); }
    ta.remove();
  }
}
function buildCsvText() {
  const ms = members(), cols = sheetRowsSorted();
  const {bal, grand} = computeSheetTotals(ms, cols);
  const safeText = v => {
    const s = String(v ?? '');
    return /^[=+\-@]/.test(s) ? "'" + s : s;
  };
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lines = [['Thành viên', ...cols.map(([, r]) => safeText((r.item || 'Mục chi') + (r.date ? ' (' + r.date + ')' : ''))), 'Tổng người (k)'].map(q).join(',')];
  for (const m of ms) {
    lines.push([q(safeText(m.name)), ...cols.map(([, r]) => q(Math.round((Number(r.vals?.[m.id]) || 0) * 10) / 10)), q(Math.round(bal[m.id] * 10) / 10)].join(','));
  }
  const colSums = cols.map(([, r]) => Math.round(ms.reduce((a, m) => a + (Number(r.vals?.[m.id]) || 0), 0) * 10) / 10);
  lines.push([q('TỔNG'), ...colSums.map(q), q(Math.round(grand * 10) / 10)].join(','));
  return '\uFEFF' + lines.join('\r\n');
}
function exportExcelCsv() {
  const blob = new Blob([buildCsvText()], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'dalat2027-chiphi.csv';
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  toast('Đã xuất file dalat2027-chiphi.csv', 'ok');
}
function buildTripSummaryText() {
  const P = pmap(), H = homePoint(), b = budget(), nMem = members().length;
  const w = windows(), activeStart = cfgStart() || chosenStart();
  const win = w.find(x => x.start === activeStart) || w[0];
  const cleanName = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const lines = [
    `LỊCH TRÌNH ĐÀ LẠT 2027 (${win ? `Tối ${dlabel(win.start)} → Tối ${dlabel(win.end)}` : '3 ngày 2 đêm'})`,
    `Chỗ ở: ${H.temp ? 'Chưa chốt (tạm trung tâm)' : H.name}`,
    `Dự trù: ~${tr(b.total)}/người (~${tr(b.total * nMem)}/${nMem} người)`
  ];
  DAYS.forEach((dk, di) => {
    const pl = planOf(dk);
    const dt = dayDate(di);
    lines.push('');
    lines.push(`NGÀY ${di + 1}${dt ? ' (' + dlabel(dt) + ')' : ''} · Xuất phát ${toHHMM(pl.startT ?? 360)}`);
    if (!pl.stops.length) {
      lines.push('  (Chưa xếp địa điểm)');
      return;
    }
    pl.stops.forEach((s, si) => {
      const mainP = P[s.id];
      const altP = s.alt ? P[s.alt] : null;
      const altTxt = altP ? ` — (Phụ: ${cleanName(altP.name)})` : '';
      const timeTxt = typeof s.at === 'number' ? `[${toHHMM(s.at)}] ` : '';
      lines.push(`  ${si + 1}. ${timeTxt}${mainP ? cleanName(mainP.name) : s.id}${altTxt}`);
    });
  });
  return lines.join('\n');
}
function copyTripSummary() {
  const text = buildTripSummaryText();
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('Đã sao chép lịch 3 ngày để dán Zalo', 'ok')).catch(() => toast('Không sao chép được', 'err'));
  } else {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Đã sao chép lịch 3 ngày', 'ok'); } catch { toast('Không sao chép được', 'err'); }
    ta.remove();
  }
}
function renderGate() {
  const need = !authed || !me;
  $('gate').hidden = !need;
  $('gate-code-wrap').hidden = authed;
  $('gate-desc').textContent = authed ? 'Chọn tên của bạn để tiếp tục.' : 'Nhập mã nhóm và chọn tên để đồng bộ.';
  $('gate-btns').innerHTML = members().map(m => {
    const sel = gatePick === m.id;
    return `<button type="button" data-me="${esc(m.id)}" class="${sel ? 'sel' : ''}"><span class="av-ava sm">${esc(initials(m.name))}</span><span>${esc(m.name)}</span></button>`;
  }).join('');
  const sub = $('gate-submit');
  if (sub && !sub.disabled) {
    sub.textContent = gatePick ? `Vào nhóm · ${mname(gatePick)}` : 'Vào nhóm';
  }
}
function showGateErr(msg) {
  const el = $('gate-err');
  el.textContent = msg || '';
  el.hidden = !msg;
}
function setCostSub(sub) {
  curCostSub = (sub === 'budget') ? 'budget' : 'excel';
  lsSet('dl27-cost-sub', curCostSub);
  $('sub-excel').hidden = curCostSub !== 'excel';
  $('sub-budget').hidden = curCostSub !== 'budget';
  document.querySelectorAll('.subtabs [data-sub]').forEach(b => {
    b.classList.toggle('on', b.dataset.sub === curCostSub);
    b.setAttribute('aria-selected', String(b.dataset.sub === curCostSub));
  });
  if (curCostSub === 'excel') requestAnimationFrame(syncExcelScrollEdge);
}
function renderCommon() {
  const ae = document.activeElement;
  const typingFix = ae && ae.id && ae.id.startsWith('fix-');
  const typingSheet = ae && ae.matches && ae.matches('#xls-table input, #xls-table textarea, #xls-table select');
  const keepId = ae?.id || '';
  const keepSel = (ae && typeof ae.selectionStart === 'number') ? [ae.selectionStart, ae.selectionEnd] : null;
  renderHead();
  renderGate();
  renderAvail();
  if (!typingFix) renderPlaces();
  renderBudget();
  if (!typingSheet) renderExcel();
  setCostSub(curCostSub);
  if (keepId && $(keepId) && $(keepId) !== document.activeElement) {
    $(keepId).focus();
    if (keepSel) try { $(keepId).setSelectionRange(keepSel[0], keepSel[1]); } catch {}
  }
}
let dayTimer = 0;
function renderAll() {
  if (!ready) return;
  renderCommon();
  clearTimeout(dayTimer); dayTimer = setTimeout(renderDay, 150);
}

// ---------- xác thực mã nhóm ----------
async function verifyPasscode(code) {
  code = String(code || '').trim().toLowerCase();
  if (!code) return {ok: false, error: 'Vui lòng nhập mã nhóm.'};
  const t0 = performance.now();
  try {
    const r = await fetch('/api/auth', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({passcode: code})
    });
    if (r.status === 404 || r.status === 405) throw new Error('NO_API');
    const dt = performance.now() - t0;
    const j = await r.json().catch(() => ({}));
    recordApi('auth', j.ms ? `POST (srv ${j.ms}ms)` : 'POST', dt, r.ok && j.ok);
    if (!r.ok || !j.ok) return {ok: false, error: j.error || 'Sai mã nhóm.'};
    return {
      ok: true,
      passcode: j.passcode || code,
      supabaseUrl: j.supabaseUrl || '',
      supabaseAnonKey: j.supabaseAnonKey || ''
    };
  } catch (e) {
    const localCode = String((window.CONFIG && window.CONFIG.LOCAL_PASSCODE) || 'dalat2027').trim().toLowerCase();
    if (code === localCode) {
      recordApi('auth', 'local', 0, true, true);
      return {ok: true, passcode: code, supabaseUrl: '', supabaseAnonKey: '', localFallback: true};
    }
    recordApi('auth', 'sai mã', performance.now() - t0, false);
    return {ok: false, error: 'Sai mã nhóm (chế độ local).'};
  }
}

function setSyncStatus(s, msg) {
  const dot = $('sync-dot');
  const txt = $('sync');
  dot.className = 'sync-dot ' + (s === 'cloud' ? 'cloud' : s === 'local' ? 'local' : 'err');
  if (s === 'cloud') txt.textContent = 'Đã đồng bộ';
  else if (s === 'local') txt.textContent = 'Offline';
  else if (s === 'auth_error') {
    txt.textContent = 'Cần đăng nhập lại';
    banner('Phiên mã nhóm bị từ chối khi lưu. Bấm Thoát và nhập lại mã nhóm.');
  } else txt.textContent = 'Lỗi: ' + (msg || '');
}

async function startStore(authRes) {
  const c = window.CONFIG || {};
  await Store.init({
    SUPABASE_URL: authRes.supabaseUrl || c.SUPABASE_URL || '',
    SUPABASE_ANON_KEY: authRes.supabaseAnonKey || c.SUPABASE_ANON_KEY || '',
    GROUP_PASSCODE: authRes.passcode || passcode
  }, st => {
    S = Object.assign({avail: {}, votes: {}, places: {}, check: {}, exp: {}, sheet: {}, cfg: {}, plan: {}, pos: {}}, st);
    ready = true;
    renderAll();
  }, setSyncStatus);
}

// ---------- điều hướng (4 tab + sub-tab Chi phí) ----------
const ROUTES = ['lo-trinh', 'dia-diem', 'chi-phi', 'lich-ranh'];
function route() {
  let h = location.hash.slice(1);
  if (h === 'budget' || h === 'chia-tien') {
    setCostSub(h === 'budget' ? 'budget' : 'excel');
    h = 'chi-phi';
  }
  const r = ROUTES.includes(h) ? h : 'lo-trinh';
  for (const s of document.querySelectorAll('main section')) s.classList.toggle('on', s.id === r);
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('on', a.getAttribute('href') === '#' + r);
  if (r === 'lo-trinh' && map) setTimeout(() => { map.invalidateSize(); refitMapView(false); }, 60);
  if (r === 'chi-phi') requestAnimationFrame(syncExcelScrollEdge);
}
addEventListener('hashchange', route);

// ---------- sự kiện ----------
const needMe = () => {
  if (!authed || !me) { renderGate(); return false; }
  banner('');
  return true;
};
async function resolveLink(url) {
  url = String(url || '').trim();
  const checkDalat = pt => {
    if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lng)) return null;
    if (pt.lat < 11.70 || pt.lat > 12.18 || pt.lng < 108.15 || pt.lng > 108.75) {
      throw new Error('Toạ độ nằm ngoài khu vực Đà Lạt – Lâm Đồng.');
    }
    return pt;
  };
  const local = u => {
    const rawCoord = u.match(/^\s*(-?\d+\.\d+)\s*[,;\s]\s*(-?\d+\.\d+)\s*$/);
    if (rawCoord) return {lat: +rawCoord[1], lng: +rawCoord[2], name: '', url: ''};
    const m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || u.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
    const n = u.match(/\/maps\/place\/([^/@?]+)/);
    return m ? {lat: +m[1], lng: +m[2], name: n ? decodeURIComponent(n[1].replace(/\+/g, ' ')) : '', url: u} : null;
  };
  const direct = local(url);
  if (direct && !/^https?:\/\//i.test(url)) {
    recordApi('resolve', 'toạ độ trực tiếp', 0, true, true);
    return checkDalat(direct);
  }
  const t0 = performance.now();
  try {
    const r = await fetch('/api/resolve?url=' + encodeURIComponent(url));
    const dt = performance.now() - t0;
    if (r.ok) {
      const j = await r.json();
      recordApi('resolve', j.ms ? `resolve (srv ${j.ms}ms)` : 'resolve', dt, true);
      return checkDalat(j);
    }
    const j = await r.json().catch(() => ({}));
    recordApi('resolve', 'lỗi', dt, false);
    if (!/^https?:/.test(location.protocol)) throw 0;
    throw new Error(j.error || 'Không đọc được link');
  } catch (e) {
    if (e?.message && e.message.includes('Đà Lạt')) throw e;
    if (direct) { recordApi('resolve', 'regex local', 0, true, true); return checkDalat(direct); }
    throw new Error(e.message || 'Không đọc được link. Dùng link đầy đủ có "@toạ độ", nhập "lat, lng", hoặc tìm theo tên.');
  }
}

$('gate-eye').addEventListener('click', () => {
  const inp = $('gate-code');
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  $('gate-eye').textContent = show ? 'Ẩn' : 'Hiện';
});

$('gate-form').addEventListener('submit', async e => {
  e.preventDefault();
  showGateErr('');
  const btn = $('gate-submit');
  btn.disabled = true; btn.textContent = 'Đang kiểm tra…';
  try {
    let authRes = {ok: true, passcode};
    if (!authed) {
      authRes = await verifyPasscode($('gate-code').value);
      if (!authRes.ok) { showGateErr(authRes.error); return; }
      passcode = authRes.passcode;
      lsSet('dl27-passcode', passcode);
      authed = true;
      await startStore(authRes);
    }
    if (!gatePick) {
      showGateErr('Chọn tên của bạn trước khi vào.');
      renderGate();
      return;
    }
    me = gatePick;
    lsSet('dl27-me', me);
    renderGate();
    renderAll();
    toast('Chào ' + mname(me) + '!', 'ok');
  } finally {
    btn.disabled = false; btn.textContent = 'Vào nhóm';
  }
});

$('sim-scrub').addEventListener('input', e => {
  if (!playTrack || !map) return;
  const frac = Number(e.target.value) / 1000;
  stopSim(false);
  applyPlayAtV(frac * playTrack.totalV, {scrollTimeline: true, openTip: true, panIfOutside: true});
});

$('b-speed').addEventListener('click', () => {
  simSpeed = simSpeed === 1 ? 0.5 : simSpeed === 0.5 ? 2 : 1;
  $('b-speed').textContent = simSpeed + 'x';
});

document.addEventListener('input', e => {
  const fmtEl = e.target.closest('.fmt-k');
  if (fmtEl) {
    const formatted = formatLiveKInput(fmtEl.value);
    if (fmtEl.value !== formatted) fmtEl.value = formatted;
    if (fmtEl.dataset.xcol?.startsWith('m:')) {
      const v = parseK(fmtEl.value);
      fmtEl.classList.toggle('pos', v > 0);
      fmtEl.classList.toggle('neg', v < 0);
      const table = $('xls-table');
      if (table) {
        const colId = fmtEl.dataset.xid;
        const mId = fmtEl.dataset.xcol.slice(2);
        let colSum = 0;
        table.querySelectorAll(`input[data-xid="${CSS.escape(colId)}"][data-xcol^="m:"]`).forEach(inp => { colSum += parseK(inp.value); });
        const csEl = table.querySelector(`[data-csum="${CSS.escape(colId)}"]`);
        applyColSumTd(csEl, colSum);
        let mSum = 0;
        table.querySelectorAll(`input[data-xcol="m:${CSS.escape(mId)}"]`).forEach(inp => { mSum += parseK(inp.value); });
        const msEl = table.querySelector(`[data-msum="${CSS.escape(mId)}"]`);
        if (msEl) {
          msEl.textContent = mSum ? (mSum > 0 ? '+' : '') + Math.round(mSum).toLocaleString('vi-VN') + 'k' : '0';
          msEl.className = 'c-sum' + (mSum > 0.4 ? ' ok' : mSum < -0.4 ? ' over' : '');
        }
        let grand = 0;
        const liveBal = {};
        members().forEach(m => liveBal[m.id] = 0);
        table.querySelectorAll('input[data-xcol^="m:"]').forEach(inp => {
          const val = parseK(inp.value);
          grand += val;
          const mid = inp.dataset.xcol.slice(2);
          if (mid in liveBal) liveBal[mid] += val;
        });
        const gEl = table.querySelector('[data-grand="1"]');
        applyColSumTd(gEl, grand);
        renderSheetSummary(members(), liveBal, sheetRowsSorted().length);
      }
    } else if (fmtEl.id === 'xs-amt') {
      updateSplitPreview();
    }
    return;
  }
  const qEl = e.target.closest('[data-altq]');
  if (qEl) {
    const [dk, pi, sid] = qEl.dataset.altq.split('|');
    const body = qEl.closest('.alt-panel')?.querySelector('.alt-body');
    if (body) body.innerHTML = renderAltListHtml(dk, pi, sid, qEl.value, false);
    return;
  }
  const sqEl = e.target.closest('[data-sq]');
  if (sqEl) {
    const [dk, sk] = sqEl.dataset.sq.split('|');
    const body = sqEl.closest('.alt-panel')?.querySelector('.alt-body');
    if (body) body.innerHTML = renderSessionListHtml(dk, sk, sqEl.value);
    return;
  }
  if (e.target.id === 'np-q') {
    scheduleNpSearch(e.target.value);
  }
});

// Đồng bộ khi người dùng bấm nút x (clear) trong input[type=search] trên Safari/Chrome
document.addEventListener('search', e => {
  const qEl = e.target.closest('[data-altq]');
  if (qEl) {
    const [dk, pi, sid] = qEl.dataset.altq.split('|');
    const body = qEl.closest('.alt-panel')?.querySelector('.alt-body');
    if (body) body.innerHTML = renderAltListHtml(dk, pi, sid, qEl.value, false);
    return;
  }
  const sqEl = e.target.closest('[data-sq]');
  if (sqEl) {
    const [dk, sk] = sqEl.dataset.sq.split('|');
    const body = sqEl.closest('.alt-panel')?.querySelector('.alt-body');
    if (body) body.innerHTML = renderSessionListHtml(dk, sk, sqEl.value);
    return;
  }
  if (e.target.id === 'place-search') {
    searchQ = e.target.value;
    $('place-search-clear').hidden = !searchQ;
    renderPlaces();
  }
});

function closeFloatingPanels() {
  let closed = 0;
  const pop = $('api-popover');
  let closedApi = false;
  if (pop && !pop.hidden) {
    pop.hidden = true;
    $('api-toggle')?.setAttribute('aria-expanded', 'false');
    closedApi = true;
    closed++;
  }
  document.querySelectorAll('.alt-panel:not([hidden])').forEach(p => { p.hidden = true; closed++; });
  const splitForm = $('xls-split-form');
  if (splitForm && !splitForm.hidden) { splitForm.hidden = true; closed++; }
  if (map && map._popup && map._popup.isOpen?.()) { map.closePopup(); closed++; }
  return {closed, closedApi};
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const {closed, closedApi} = closeFloatingPanels();
    if (closed > 0) {
      e.preventDefault();
      if (closedApi) $('api-toggle')?.focus();
    }
    return;
  }
  if (e.key === 'Enter' || ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target?.matches?.('#xls-table input.xls-num'))) {
    if (e.target?.matches?.('#xls-table input[data-xid]')) {
      const table = $('xls-table');
      const colId = e.target.dataset.xid;
      const xcol = e.target.dataset.xcol || '';
      const dir = (e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey)) ? -1 : 1;
      const colNums = [...table.querySelectorAll(`input.xls-num[data-xid="${CSS.escape(colId)}"]`)];
      let next = null;
      if (xcol === 'item' && dir > 0) {
        next = table.querySelector(`input[data-xid="${CSS.escape(colId)}"][data-xcol="date"]`) || colNums[0];
      } else if (xcol === 'date') {
        next = dir > 0 ? colNums[0] : table.querySelector(`input[data-xid="${CSS.escape(colId)}"][data-xcol="item"]`);
      } else if (xcol.startsWith('m:')) {
        const idx = colNums.indexOf(e.target);
        if (idx >= 0 && idx + dir >= 0 && idx + dir < colNums.length) {
          next = colNums[idx + dir];
        } else if (idx >= 0 && idx + dir >= colNums.length && e.key === 'Enter') {
          const allCols = [...table.querySelectorAll('thead input[data-xcol="item"]')].map(i => i.dataset.xid);
          const ci = allCols.indexOf(colId);
          if (ci >= 0 && ci + 1 < allCols.length) {
            next = table.querySelector(`input.xls-num[data-xid="${CSS.escape(allCols[ci + 1])}"]`);
          }
        } else if (idx === 0 && dir < 0 && e.key === 'Enter') {
          next = table.querySelector(`input[data-xid="${CSS.escape(colId)}"][data-xcol="date"]`);
        }
      }
      if (next) {
        e.preventDefault();
        next.focus();
        next.select?.();
      }
      return;
    }
    if (e.key === 'Enter') {
      if (e.target.id === 'np-q') {
        e.preventDefault();
        runNpSearch(e.target.value);
      } else if (e.target.id === 'np-link') {
        e.preventDefault();
        $('np-fetch')?.click();
      } else if (e.target.classList?.contains('an-link')) {
        e.preventDefault();
        e.target.closest('.alt-new-wrap')?.querySelector('[data-anfetch]')?.click();
      }
    }
    return;
  }
  // Phím tắt điều khiển nhanh trên tab Lộ trình (khi không đang nhập liệu)
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!$('gate')?.hidden || !$('lo-trinh')?.classList.contains('on')) return;
  const tag = e.target?.tagName || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
  if (e.key === ' ') {
    if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return;
    e.preventDefault();
    togglePlay();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    stepStop(1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepStop(-1);
  } else if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    refitMapView(true);
  } else if (e.key === '1' || e.key === '2' || e.key === '3') {
    const dk = 'd' + e.key;
    if (curDay !== dk) {
      e.preventDefault();
      document.querySelector(`#daytabs button[data-day="${dk}"]`)?.click();
    }
  }
});

let npSearchTimer = 0, npSearchAbort = null;
function scheduleNpSearch(val) {
  clearTimeout(npSearchTimer);
  const q = String(val || '').trim();
  if (!q) { $('np-results').innerHTML = ''; return; }
  if (q.length < 2) { $('np-results').textContent = 'Nhập thêm ký tự hoặc bấm Tìm…'; return; }
  npSearchTimer = setTimeout(() => runNpSearch(q), 420);
}
async function runNpSearch(rawQ) {
  const q = String(rawQ ?? $('np-q')?.value ?? '').trim();
  if (!q) return;
  const resEl = $('np-results');
  if (!resEl) return;
  const qn = norm(q);
  const existing = allPlaces().filter(p => norm(p.name).includes(qn)).slice(0, 3);
  const existHint = existing.length
    ? `<div class="np-exist-hint">Đã có trong danh sách nhóm: ${existing.map(p => `<b>${esc(p.name)}</b>`).join(', ')}</div>`
    : '';
  resEl.innerHTML = existHint + '<span class="note">Đang tìm vị trí tại Đà Lạt…</span>';
  if (npSearchAbort) { try { npSearchAbort.abort(); } catch {} }
  npSearchAbort = new AbortController();
  try {
    const r = await (await fetch(
      'https://nominatim.openstreetmap.org/search?format=json&limit=5&viewbox=108.30,12.05,108.65,11.80&bounded=1&q=' + encodeURIComponent(q),
      {signal: npSearchAbort.signal}
    )).json();
    searchRes = Array.isArray(r) ? r : [];
    resEl.innerHTML = existHint + (searchRes.length
      ? searchRes.map((x, i) => `<button type="button" class="sm" data-pick="${i}">${esc(x.display_name.slice(0, 62))}</button>`).join('')
      : '<span class="note">Không thấy trên bản đồ. Hãy dán link Google Maps ở ô trên.</span>');
  } catch (err) {
    if (err?.name === 'AbortError') return;
    resEl.innerHTML = existHint + '<span class="note">Không tìm được, hãy dán link Google Maps.</span>';
  }
}

$('place-search').addEventListener('input', e => {
  searchQ = e.target.value;
  $('place-search-clear').hidden = !searchQ;
  renderPlaces();
});
$('place-sort')?.addEventListener('change', e => {
  placeSort = e.target.value;
  lsSet('dl27-sort', placeSort);
  renderPlaces();
});
$('place-search-clear').addEventListener('click', () => {
  searchQ = '';
  $('place-search').value = '';
  $('place-search-clear').hidden = true;
  renderPlaces();
  $('place-search').focus();
});

document.addEventListener('click', async e => {
  const t = e.target.closest('button');
  if (!e.target.closest('.api-anchor')) {
    const pop = $('api-popover');
    if (pop && !pop.hidden) {
      pop.hidden = true;
      $('api-toggle')?.setAttribute('aria-expanded', 'false');
    }
  }
  if (!t) {
    const stopCard = e.target.closest('.stop[data-hl]');
    if (stopCard && !e.target.closest('a, select, input, button')) seekToStop(+stopCard.dataset.hl);
    return;
  }
  if (t.id === 'toast-undo-btn') {
    const fn = toastUndoFn;
    toastUndoFn = null;
    clearTimeout(toastTimer);
    if (!fn) return;
    t.disabled = true;
    await fn();
    return;
  }
  if (t.id === 'api-toggle') {
    const pop = $('api-popover');
    if (pop) {
      pop.hidden = !pop.hidden;
      t.setAttribute('aria-expanded', String(!pop.hidden));
      if (!pop.hidden) renderApiPop();
    }
    return;
  }
  if (t.id === 'api-close') {
    const pop = $('api-popover');
    if (pop) pop.hidden = true;
    $('api-toggle')?.setAttribute('aria-expanded', 'false');
    return;
  }
  if (t.id === 'api-ping-all') {
    await pingAllApis();
    return;
  }
  if (t.dataset.sadd) {
    const [dk, sk] = t.dataset.sadd.split('|');
    const panel = $(`sadd-${dk}-${sk}`);
    if (!panel) return;
    if (!panel.hidden) { panel.hidden = true; return; }
    openSessionPicker(panel, dk, sk);
    return;
  }
  if (t.dataset.sclose) {
    const panel = $(`sadd-${t.dataset.sclose}`);
    if (panel) panel.hidden = true;
    return;
  }
  if (t.dataset.pickstay) {
    filt = 'o'; lsSet('dl27-filter', 'o');
    location.hash = '#dia-diem';
    route();
    renderPlaces();
    toast('Chọn chỗ ở và bấm "Chốt làm chỗ ở"', '');
    return;
  }
  if (t.dataset.optimize) {
    if (!needMe()) return;
    const dk = t.dataset.optimize;
    const cleanStops = planOf(dk).stops.map(s => {
      const x = {...s};
      delete x.at;
      return x;
    });
    delete dayCache[dk];
    const ok = await savePlan(dk, cleanStops);
    if (ok) toast('Đã sắp thẳng lại đường đi không vòng ngược', 'ok');
    return;
  }
  if (t.dataset.shiftday) {
    if (!needMe()) return;
    const [fromDk, piStr, toDk] = t.dataset.shiftday.split('|');
    const fromStops = planOf(fromDk).stops.slice();
    const moved = fromStops.splice(+piStr, 1)[0];
    if (!moved) return;
    const toStops = planOf(toDk).stops.slice();
    if (toStops.length >= 9) { toast('Ngày đích đã đủ 9 điểm.', 'err'); return; }
    const p = pmap()[moved.id];
    const w = (moved.w === 'dawn' && toDk !== 'd1') ? 'day' : moved.w;
    delete moved.at;
    delete dayCache[fromDk]; delete dayCache[toDk];
    await savePlan(fromDk, fromStops);
    await savePlan(toDk, toStops.concat([{id: moved.id, w}]));
    toast(`Đã chuyển "${p?.name || ''}" sang Ngày ${DAYS.indexOf(toDk) + 1} cho thuận tuyến`, 'ok');
    return;
  }
  if (t.dataset.applytpl) {
    if (!needMe()) return;
    const tpl = TRIP_TEMPLATES.find(x => x.id === t.dataset.applytpl);
    if (!tpl) return;
    t.disabled = true;
    const P = pmap();
    for (const dk of DAYS) {
      const dObj = tpl.days[dk];
      if (!dObj) continue;
      const stops = dObj.stops
        .filter(s => P[s.id])
        .map(s => ({id: s.id, alt: P[s.alt] ? s.alt : undefined, w: s.w}));
      delete dayCache[dk];
      await put('plan', dk, {start: 'home', startT: dObj.startT, stops});
    }
    if (tpl.stay && P[tpl.stay]) {
      await put('cfg', 'stay', {v: tpl.stay});
    }
    for (const dk of DAYS) routeBuilt[dk] = true;
    const det = $('trip-templates')?.querySelector('details');
    if (det) det.open = false;
    await renderDay();
    t.disabled = false;
    toast(`Đã áp dụng ${tpl.name} (3 ngày + Plan phụ)`, 'ok');
    return;
  }
  if (t.dataset.autoalt) {
    if (!needMe()) return;
    const [dk, piStr] = t.dataset.autoalt.split('|');
    const pi = +piStr;
    const stops = planOf(dk).stops.map(x => ({...x}));
    const cur = stops[pi];
    if (!cur) return;
    const P = pmap(), mainP = P[cur.id];
    if (!mainP) return;
    const usedAlts = new Set(stops.map(x => x.alt).filter(Boolean));
    const targetMin = typeof cur.at === 'number' ? cur.at : (R.WIN[cur.w]?.[0]);
    const cands = findAlternatives(mainP, targetMin, dk);
    const pool = cands.filter(c => !usedAlts.has(c.p.id));
    const list = pool.length ? pool : cands;
    const pick = (rainPlanMode && isOutdoorPlace(mainP))
      ? (list.find(c => c.p.rain) || list[0])
      : list[0];
    if (!pick) { toast('Không tìm thấy quán thay thế phù hợp gần điểm này.', ''); return; }
    cur.alt = pick.p.id;
    const ok = await savePlan(dk, stops);
    if (ok) toast(`Đã gán Plan phụ (X): "${pick.p.name}"`, 'ok');
    return;
  }
  if (t.dataset.quickswap) {
    if (!needMe()) return;
    const [dk, piStr] = t.dataset.quickswap.split('|');
    const pi = +piStr;
    const stops = planOf(dk).stops.map(x => ({...x}));
    const cur = stops[pi];
    if (!cur || !cur.alt) return;
    const P = pmap();
    const altP = P[cur.alt];
    if (!altP) return;
    // Kiểm tra nếu điểm phụ đang dùng làm điểm chính ở ngày khác thì vẫn cho hoán đổi sạch
    const oldId = cur.id;
    cur.id = cur.alt;
    cur.alt = oldId;
    delete cur.at;
    const curW = R.WIN[cur.w] || R.WIN.day;
    const newOp = R.parseOpenWindow(altP.open);
    if (Math.max(curW[0], newOp[0]) > Math.min(curW[1], newOp[1]) || (cur.w === 'dawn' && dk !== 'd1')) {
      cur.w = (altP.w === 'dawn' && dk !== 'd1') ? 'early' : (altP.w || 'day');
    }
    delete dayCache[dk];
    const ok = await savePlan(dk, stops);
    if (ok) toast(`Đã đổi sang điểm phụ "${altP.name}"`, 'ok');
    return;
  }
  if (t.dataset.movehere) {
    if (!needMe()) return;
    const [fromDk, toDk, sk, pid] = t.dataset.movehere.split('|');
    const toStops = planOf(toDk).stops.slice();
    if (toStops.length >= 9) { toast('Mỗi ngày tối đa 9 điểm.', 'err'); return; }
    const fromStops = planOf(fromDk).stops.filter(s => s.id !== pid);
    const p = pmap()[pid]; if (!p) return;
    const w = defaultWindowForSession(sk, toDk, p);
    delete dayCache[fromDk]; delete dayCache[toDk];
    await savePlan(fromDk, fromStops);
    await savePlan(toDk, toStops.concat([{id: pid, w}]));
    toast(`Đã chuyển "${p.name}" sang Ngày ${DAYS.indexOf(toDk) + 1} (${SESSIONS[sk].label})`, 'ok');
    return;
  }
  if (t.dataset.swapused) {
    if (!needMe()) return;
    const [dk, piStr, otherDk, otherId] = t.dataset.swapused.split('|');
    const pi = +piStr;
    const curStops = planOf(dk).stops.map(x => ({...x}));
    const otherStops = planOf(otherDk).stops.map(x => ({...x}));
    const oi = otherStops.findIndex(x => x.id === otherId);
    if (!curStops[pi] || oi < 0) return;
    const tmpId = curStops[pi].id;
    curStops[pi].id = otherId; delete curStops[pi].at;
    otherStops[oi].id = tmpId; delete otherStops[oi].at;
    delete dayCache[dk]; delete dayCache[otherDk];
    await savePlan(dk, curStops);
    await savePlan(otherDk, otherStops);
    toast(`Đã đổi chéo với Ngày ${DAYS.indexOf(otherDk) + 1}`, 'ok');
    return;
  }
  if (t.dataset.preset) {
    if (!needMe()) return;
    const [dk, pid] = t.dataset.preset.split('|');
    const pr = CORRIDOR_PRESETS.find(x => x.id === pid);
    if (!pr) return;
    const otherUsed = new Set(DAYS.filter(d => d !== dk).flatMap(d => planOf(d).stops.map(s => s.id)));
    const stops = pr.stops
      .filter(s => pmap()[s.id] && !otherUsed.has(s.id))
      .map(s => ({id: s.id, w: (s.w === 'dawn' && dk !== 'd1') ? 'early' : s.w}));
    if (!stops.length) { toast('Các điểm trong tuyến mẫu này đã có ở ngày khác.', 'err'); return; }
    delete dayCache[dk];
    const ok = await put('plan', dk, {start: 'home', startT: dk === 'd1' ? pr.startT : Math.max(360, pr.startT), stops});
    if (ok) {
      routeBuilt[dk] = true;
      await renderDay();
      toast(`Đã áp dụng ${pr.name}`, 'ok');
    }
    return;
  }
  if (t.dataset.moveday) {
    if (!needMe()) return;
    const [targetDk, sk, pid] = t.dataset.moveday.split('|');
    const pl = planOf(targetDk);
    if (pl.stops.length >= 9) { toast('Ngày đó đã đủ 9 điểm.', 'err'); return; }
    const p = pmap()[pid]; if (!p) return;
    const w = defaultWindowForSession(sk, targetDk, p);
    delete dayCache[targetDk];
    const ok = await savePlan(targetDk, pl.stops.concat([{id: pid, w}]));
    if (ok) toast(`Đã xếp "${p.name}" vào Ngày ${DAYS.indexOf(targetDk) + 1} cho thuận tuyến`, 'ok');
    return;
  }
  if (t.dataset.spick) {
    if (!needMe()) return;
    const [dk, sk, pid] = t.dataset.spick.split('|');
    const pl = planOf(dk);
    if (pl.stops.length >= 9) { toast('Mỗi ngày tối đa 9 điểm.', 'err'); return; }
    const p = pmap()[pid]; if (!p) return;
    const fitInfo = routeFitForDay(dk, p);
    if (fitInfo.fit === 'bad' && !confirm(`"${p.name}" ngược tuyến (+${fitInfo.detourKm.toFixed(1)} km). Vẫn thêm vào Ngày ${DAYS.indexOf(dk) + 1}?`)) return;
    const w = defaultWindowForSession(sk, dk, p);
    delete dayCache[dk];
    const ok = await savePlan(dk, pl.stops.concat([{id: pid, w}]));
    if (ok) toast(`Đã thêm "${p.name}" vào ${SESSIONS[sk].label}`, 'ok');
    return;
  }
  if (t.dataset.snew) {
    const [dk, sk] = t.dataset.snew.split('|');
    const panel = $(`sadd-${dk}-${sk}`);
    const wrap = panel?.querySelector('.alt-new-wrap');
    if (!wrap) return;
    if (!wrap.hidden) { wrap.hidden = true; return; }
    wrap.innerHTML = `
      <div class="alt-new-row">
        <input type="text" class="an-link" placeholder="Dán link Google Maps">
        <button type="button" class="sm" data-anfetch>Đọc</button>
      </div>
      <p class="alt-new-status">Lấy toạ độ từ link Google Maps trước khi lưu.</p>
      <input type="text" class="an-name" placeholder="Tên quán mới">
      <div class="alt-new-row">
        <select class="an-cat" aria-label="Loại quán">${Object.entries(CATS).filter(([id]) => id !== 'o').map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select>
        <input type="text" inputmode="numeric" class="an-price fmt-k" placeholder="Giá/người (k)">
      </div>
      <button type="button" class="sm pri" data-snewsave="${esc(dk)}|${sk}">Lưu & thêm vào buổi</button>`;
    wrap.hidden = false;
    return;
  }
  if (t.dataset.snewsave) {
    if (!needMe()) return;
    const [dk, sk] = t.dataset.snewsave.split('|');
    if (planOf(dk).stops.length >= 9) { toast('Mỗi ngày tối đa 9 điểm.', 'err'); return; }
    const panel = t.closest('.alt-panel');
    const stEl = panel?.querySelector('.alt-new-status');
    const linkVal = panel?.querySelector('.an-link')?.value.trim() || '';
    if (!panel._newPt && linkVal) {
      try { panel._newPt = await resolveLink(linkVal); } catch (err) { if (stEl) stEl.textContent = err.message; return; }
    }
    if (!panel._newPt) { if (stEl) stEl.textContent = 'Cần dán link Google Maps hoặc toạ độ "lat, lng" rồi bấm Đọc.'; return; }
    const name = panel.querySelector('.an-name')?.value.trim() || panel._newPt.name || '';
    if (!name) { if (stEl) stEl.textContent = 'Nhập tên quán mới.'; return; }
    const cat = panel.querySelector('.an-cat')?.value || 'cafe';
    const price = parseK(panel.querySelector('.an-price')?.value || '');
    const pid = 'p' + Date.now().toString(36);
    const okAdd = await put('places', pid, {
      name: name.slice(0, 80), cat, lat: panel._newPt.lat, lng: panel._newPt.lng, price,
      link: okUrl(panel._newPt.url) ? panel._newPt.url.slice(0, 500) : '', note: '', by: me
    });
    if (!okAdd) return;
    const pl = planOf(dk);
    const w = defaultWindowForSession(sk, dk, {cat});
    delete dayCache[dk];
    await savePlan(dk, pl.stops.concat([{id: 'u-' + pid, w}]));
    toast(`Đã thêm "${name}" vào ${SESSIONS[sk].label}`, 'ok');
    return;
  }
  if (t.id === 'xls-add') {
    if (!needMe()) return;
    if (document.activeElement?.closest?.('#xls-table')) document.activeElement.blur();
    const id = 'r' + Date.now().toString(36);
    const ok = await put('sheet', id, {date: '', item: '', vals: {}, note: '', at: Date.now()});
    if (ok) {
      const wrap = document.querySelector('.xls-wrap');
      if (wrap) wrap.scrollLeft = wrap.scrollWidth;
      const inp = document.querySelector(`#xls-table input[data-xid="${CSS.escape(id)}"][data-xcol="item"]`);
      if (inp) inp.focus();
    }
    return;
  }
  if (t.id === 'xls-split-toggle') {
    const f = $('xls-split-form');
    f.hidden = !f.hidden;
    if (!f.hidden) updateSplitPreview();
    return;
  }
  if (t.id === 'xls-split-cancel') {
    $('xls-split-form').hidden = true;
    return;
  }
  if (t.id === 'xs-all' || t.id === 'xs-none') {
    document.querySelectorAll('#xs-for input[type=checkbox]').forEach(cb => { cb.checked = t.id === 'xs-all'; });
    updateSplitPreview();
    return;
  }
  if (t.id === 'xls-copy') { copySettlementSummary(); return; }
  if (t.dataset.settlepaid) {
    if (!needMe()) return;
    const [fromId, toId, amtStr] = t.dataset.settlepaid.split('|');
    const amt = Number(amtStr) || 0;
    if (!(amt > 0)) return;
    const vals = {};
    vals[fromId] = amt;
    vals[toId] = -amt;
    const ok = await put('sheet', 'r' + Date.now().toString(36), {
      date: 'Trả nợ',
      item: `${mname(fromId)} → ${mname(toId)}`,
      vals,
      note: 'Đã thanh toán',
      at: Date.now()
    });
    if (ok) toast(`Đã ghi nhận ${mname(fromId)} chuyển ${k(amt)} cho ${mname(toId)}`, 'ok');
    return;
  }
  if (t.id === 'av-all-yes') {
    if (!needMe()) return;
    const cur = {};
    D.dates.forEach(d => { cur[d] = 'y'; });
    const ok = await put('avail', me, {d: cur});
    if (ok) toast('Đã đánh dấu rảnh cả 6 ngày', 'ok');
    return;
  }
  if (t.id === 'av-all-clear') {
    if (!needMe()) return;
    const ok = await put('avail', me, {d: {}});
    if (ok) toast('Đã xoá lịch rảnh dòng của bạn', 'ok');
    return;
  }
  if (t.id === 'xls-preset') {
    if (!needMe()) return;
    if (document.activeElement?.closest?.('#xls-table')) document.activeElement.blur();
    const existing = new Set(sheetRowsSorted().map(([, r]) => norm(r.item || '')));
    const baseAt = Date.now();
    const presets = [
      {date: '12/1', item: 'Xe Sài Gòn – Đà Lạt (2 chiều)', vals: {}, note: '580k/người'},
      {date: '13/1', item: 'Chỗ ở 2 đêm', vals: {}, note: 'Trần 400k/người'},
      {date: '13/1', item: 'Thuê 3 xe máy (3 ngày)', vals: {}, note: '150k/xe/ngày'},
      {date: '13/1', item: 'Xăng xe', vals: {}, note: '150k/xe'}
    ].filter(p => !existing.has(norm(p.item)));
    if (!presets.length) {
      toast('4 mục cố định đã có sẵn trong bảng', '');
      return;
    }
    for (let i = 0; i < presets.length; i++) {
      await put('sheet', 'r' + (baseAt + i).toString(36), {...presets[i], at: baseAt + i});
    }
    toast(`Đã thêm ${presets.length} mục cố định vào bảng`, 'ok');
    return;
  }
  if (t.id === 'xls-export') { exportExcelCsv(); return; }
  if (t.dataset.xdel) {
    if (!needMe()) return;
    if (document.activeElement?.closest?.('#xls-table')) document.activeElement.blur();
    const colId = t.dataset.xdel;
    const backup = S.sheet[colId] ? {...S.sheet[colId], vals: {...(S.sheet[colId].vals || {})}} : null;
    const label = backup?.item?.trim() || 'cột chi phí';
    const ok = await del('sheet', colId);
    if (ok) {
      toast(`Đã xoá "${label}"`, 'ok', backup ? {
        undo: async () => {
          const restored = await put('sheet', colId, backup);
          if (restored) toast(`Đã khôi phục "${label}"`, 'ok');
        }
      } : undefined);
    }
    return;
  }
  if (t.dataset.tclear) {
    if (!needMe()) return;
    const [dk, pi] = t.dataset.tclear.split('|');
    const s = planOf(dk).stops.map(x => ({...x}));
    if (s[+pi]) delete s[+pi].at;
    delete dayCache[dk];
    const ok = await savePlan(dk, s);
    if (ok) toast('Đã trả về giờ tự động', 'ok');
    return;
  }
  if (t.dataset.sub) { setCostSub(t.dataset.sub); return; }
  if (t.dataset.altclose) {
    const p = $(`alt-${t.dataset.altclose}`);
    if (p) p.hidden = true;
    return;
  }
  if (t.dataset.altmore) {
    const [dk, pi, sid] = t.dataset.altmore.split('|');
    fillAltPanel($(`alt-${dk}-${pi}`), dk, pi, sid, true);
    return;
  }
  if (t.dataset.alt) {
    const [dk, pi, sid] = t.dataset.alt.split('|');
    const panel = $(`alt-${dk}-${pi}`);
    if (!panel) return;
    if (!panel.hidden) { panel.hidden = true; return; }
    fillAltPanel(panel, dk, pi, sid, false);
    return;
  }
  if (t.dataset.swap) {
    if (!needMe()) return;
    const [dk, pi, newId] = t.dataset.swap.split('|');
    const newP = pmap()[newId];
    if (!newP) return;
    const stops = planOf(dk).stops.map(x => ({...x}));
    if (!stops[+pi]) return;
    if (t.hasAttribute('data-forcewarn') && !confirm(`"${newP.name}" làm đường đi xa/ngược tuyến hơn. Vẫn đổi?`)) return;
    const oldId = stops[+pi].id;
    stops[+pi].id = newId;
    if (oldId && oldId !== newId) stops[+pi].alt = oldId;
    delete stops[+pi].at;
    const curW = R.WIN[stops[+pi].w] || R.WIN.day;
    const newOp = R.parseOpenWindow(newP.open);
    if (Math.max(curW[0], newOp[0]) > Math.min(curW[1], newOp[1]) || (stops[+pi].w === 'dawn' && dk !== 'd1')) {
      stops[+pi].w = (newP.w === 'dawn' && dk !== 'd1') ? 'day' : (newP.w || 'day');
    }
    delete dayCache[dk];
    const ok = await savePlan(dk, stops);
    if (ok) toast(`Đã thay bằng "${newP.name}" và tính lại đường đi`, 'ok');
    return;
  }
  if (t.dataset.jump) {
    document.querySelectorAll('.sess-pill.on').forEach(p => p.classList.remove('on'));
    t.classList.add('on');
    const target = $(t.dataset.jump);
    if (target) target.scrollIntoView({behavior: 'smooth', block: 'start'});
    return;
  }
  if (t.id === 'theme-toggle') {
    const isDark = theme === 'dark' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches);
    theme = isDark ? 'light' : 'dark';
    lsSet('dl27-theme', theme);
    applyTheme(theme);
    return;
  }
  if (t.id === 'sync-refresh') {
    t.disabled = true;
    t.classList.add('spinning');
    const ok = await Store.refresh();
    t.classList.remove('spinning');
    t.disabled = false;
    toast(ok ? 'Đã đồng bộ lại' : 'Không tải được dữ liệu', ok ? 'ok' : 'err');
    return;
  }
  if (t.dataset.mapswap) {
    const [dk, pi, sid] = t.dataset.mapswap.split('|');
    if (map) map.closePopup();
    const panel = $(`alt-${dk}-${pi}`);
    if (panel) {
      fillAltPanel(panel, dk, pi, sid, false);
      panel.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
    return;
  }
  if (t.dataset.maprm) {
    if (!needMe()) return;
    if (map) map.closePopup();
    const [d, i] = t.dataset.maprm.split('|');
    const prevStops = planOf(d).stops.map(x => ({...x}));
    const s = prevStops.slice();
    const removed = pmap()[s[+i]?.id];
    s.splice(+i, 1);
    const ok = await savePlan(d, s);
    if (ok && removed) {
      toast(`Đã bỏ "${removed.name}"`, 'ok', {
        undo: async () => {
          delete dayCache[d];
          const restored = await savePlan(d, prevStops);
          if (restored) toast(`Đã khôi phục "${removed.name}"`, 'ok');
        }
      });
    }
    return;
  }
  if (t.dataset.altnew) {
    const [dk, pi, sid] = t.dataset.altnew.split('|');
    const panel = $(`alt-${dk}-${pi}`);
    const wrap = panel?.querySelector('.alt-new-wrap');
    if (!wrap) return;
    if (!wrap.hidden) { wrap.hidden = true; return; }
    const st = pmap()[sid];
    wrap.innerHTML = `
      <div class="alt-new-row">
        <input type="text" class="an-link" placeholder="Dán link Google Maps">
        <button type="button" class="sm" data-anfetch>Đọc</button>
      </div>
      <p class="alt-new-status">Lấy toạ độ từ link Google Maps trước khi lưu.</p>
      <input type="text" class="an-name" placeholder="Tên quán mới">
      <div class="alt-new-row">
        <select class="an-cat" aria-label="Loại quán">${Object.entries(CATS).filter(([id]) => id !== 'o').map(([id, n]) => `<option value="${id}"${st?.cat === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
        <input type="text" inputmode="numeric" class="an-price fmt-k" placeholder="Giá/người (k)">
      </div>
      <button type="button" class="sm pri" data-ansave="${esc(dk)}|${pi}">Lưu & thay thế</button>`;
    wrap.hidden = false;
    return;
  }
  if (t.hasAttribute('data-anfetch')) {
    const panel = t.closest('.alt-panel');
    const link = panel?.querySelector('.an-link')?.value || '';
    const stEl = panel?.querySelector('.alt-new-status');
    if (!link.trim()) { if (stEl) stEl.textContent = 'Hãy dán link Google Maps.'; return; }
    if (stEl) stEl.textContent = 'Đang đọc link…';
    try {
      const r = await resolveLink(link);
      panel._newPt = r;
      const nameInp = panel.querySelector('.an-name');
      if (r.name && nameInp && !nameInp.value.trim()) nameInp.value = r.name;
      if (stEl) stEl.textContent = `Đã lấy vị trí: ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`;
    } catch (err) {
      panel._newPt = null;
      if (stEl) stEl.textContent = err.message;
    }
    return;
  }
  if (t.dataset.ansave) {
    if (!needMe()) return;
    const [dk, pi] = t.dataset.ansave.split('|');
    const panel = t.closest('.alt-panel');
    const stEl = panel?.querySelector('.alt-new-status');
    const linkVal = panel?.querySelector('.an-link')?.value.trim() || '';
    if (!panel._newPt && linkVal) {
      try { panel._newPt = await resolveLink(linkVal); } catch (err) { if (stEl) stEl.textContent = err.message; return; }
    }
    if (!panel._newPt) { if (stEl) stEl.textContent = 'Cần dán link Google Maps rồi bấm Đọc.'; return; }
    const name = panel.querySelector('.an-name')?.value.trim() || panel._newPt.name || '';
    if (!name) { if (stEl) stEl.textContent = 'Nhập tên quán mới.'; return; }
    const cat = panel.querySelector('.an-cat')?.value || 'cafe';
    const price = parseK(panel.querySelector('.an-price')?.value || '');
    const pid = 'p' + Date.now().toString(36);
    const okAdd = await put('places', pid, {
      name: name.slice(0, 80), cat, lat: panel._newPt.lat, lng: panel._newPt.lng, price,
      link: okUrl(panel._newPt.url) ? panel._newPt.url.slice(0, 500) : '', note: '', by: me
    });
    if (!okAdd) return;
    const stops = planOf(dk).stops.map(x => ({...x}));
    if (stops[+pi]) {
      const oldId = stops[+pi].id;
      stops[+pi].id = 'u-' + pid;
      if (oldId) stops[+pi].alt = oldId;
      delete stops[+pi].at;
      delete dayCache[dk];
      await savePlan(dk, stops);
      toast(`Đã thêm và thay thế "${name}"`, 'ok');
    }
    return;
  }
  if (t.id === 'b-rain-plan') {
    rainPlanMode = !rainPlanMode;
    renderWeather();
    await renderDay();
    return;
  }
  if (t.dataset.gorain) {
    filt = 'rain'; lsSet('dl27-filter', 'rain');
    location.hash = '#dia-diem';
    route();
    renderPlaces();
    toast('Đang lọc các địa điểm trong nhà tránh mưa', 'ok');
    return;
  }
  if (t.id === 'b-copy-trip') { copyTripSummary(); return; }
  if (t.id === 'b-build-route' || t.id === 'b-build-route-mob') { await buildRouteNow(); return; }
  if (t.id === 'b-toggle-map') {
    const isCollapsed = $('mapcol')?.classList.contains('collapsed');
    setMapOpen(isCollapsed, {scroll: isCollapsed});
    return;
  }
  if (t.dataset.me) {
    gatePick = t.dataset.me;
    showGateErr('');
    if (authed) {
      me = gatePick; lsSet('dl27-me', me);
      renderGate(); renderAll();
      toast('Đã đổi sang ' + mname(me), 'ok');
    } else {
      renderGate();
    }
    return;
  }
  if (t.dataset.gotoday) {
    const [dk, pid] = t.dataset.gotoday.split('|');
    if (DAYS.includes(dk)) {
      curDay = dk;
      hlIdx = -1;
      lsSet('dl27-day', curDay);
      stopSim(true);
      location.hash = '#lo-trinh';
      route();
      $('daylist').innerHTML = '';
      await renderDay();
      if (pid) {
        const stopIdx = curRes?.seq
          ? curRes.seq.findIndex((pt, idx) => idx > 0 && idx < curRes.seq.length - 1 && pt.key === pid) - 1
          : planOf(dk).stops.findIndex(s => s.id === pid);
        if (stopIdx >= 0) {
          const card = document.querySelector(`.stop[data-hl="${stopIdx}"]`);
          if (card) {
            card.classList.add('hl');
            card.scrollIntoView({behavior: 'smooth', block: 'center'});
          }
        }
      }
    }
    return;
  }
  if (t.dataset.day) { curDay = t.dataset.day; hlIdx = -1; lsSet('dl27-day', curDay); stopSim(true); $('daylist').innerHTML = ''; renderDay(); return; }
  if (t.id === 'b-sim') return togglePlay();
  if (t.id === 'b-prev-stop') return stepStop(-1);
  if (t.id === 'b-next-stop') return stepStop(1);
  if (t.id === 'b-me') return locateMe();
  if (t.id === 'who-change') { me = ''; gatePick = ''; lsSet('dl27-me', ''); renderGate(); return; }
  if (t.id === 'who-logout') {
    authed = false; passcode = ''; me = ''; gatePick = '';
    lsSet('dl27-passcode', ''); lsSet('dl27-me', '');
    $('gate-code').value = '';
    showGateErr('');
    renderGate();
    toast('Đã thoát', '');
    return;
  }
  if (t.dataset.qadd) {
    if (!needMe()) return;
    const [id, dk] = t.dataset.qadd.split('|');
    await addStopToDay(id, dk); return;
  }
  if (t.dataset.rm) {
    if (!needMe()) return;
    const [d, i] = t.dataset.rm.split('|');
    const prevStops = planOf(d).stops.map(x => ({...x}));
    const s = prevStops.slice();
    const removed = pmap()[s[+i]?.id];
    s.splice(+i, 1);
    const ok = await savePlan(d, s);
    if (ok && removed) {
      toast(`Đã bỏ "${removed.name}"`, 'ok', {
        undo: async () => {
          delete dayCache[d];
          const restored = await savePlan(d, prevStops);
          if (restored) toast(`Đã khôi phục "${removed.name}"`, 'ok');
        }
      });
    }
    return;
  }
  if (t.dataset.av) {
    if (!needMe()) return; const [mid, d] = t.dataset.av.split('|'); if (mid !== '__pick__' && mid !== me) return;
    const cur = Object.assign({}, S.avail[me]?.d || {}), nx = {'': 'y', y: 'm', m: 'n', n: ''}[cur[d] || ''];
    if (nx) cur[d] = nx; else delete cur[d];
    await put('avail', me, {d: cur});
    return;
  }
  if (t.dataset.start) {
    if (!needMe()) return;
    const next = cfgStart() === t.dataset.start ? null : t.dataset.start;
    const ok = await put('cfg', 'start', {v: next});
    if (ok) toast(next ? 'Đã chốt ngày đi' : 'Đã bỏ chốt ngày đi', 'ok');
    return;
  }
  if (t.dataset.vote) {
    if (!needMe()) return; const [pid, v] = t.dataset.vote.split('|'), cur = Object.assign({}, S.votes[me]?.v || {});
    if (cur[pid] === Number(v)) delete cur[pid]; else cur[pid] = Number(v);
    await put('votes', me, {v: cur});
    return;
  }
  if (t.dataset.f) { filt = t.dataset.f; lsSet('dl27-filter', filt); renderPlaces(); return; }
  if (t.dataset.delplace) {
    if (!needMe()) return;
    const rawId = t.dataset.delplace, fullId = 'u-' + rawId;
    const ok = await del('places', rawId);
    if (ok) {
      for (const dk of DAYS) {
        const pl = planOf(dk);
        if (pl.stops.some(s => s.id === fullId || s.alt === fullId)) {
          const cleaned = pl.stops
            .filter(s => s.id !== fullId)
            .map(s => s.alt === fullId ? {...s, alt: undefined} : s);
          delete dayCache[dk];
          await savePlan(dk, cleaned);
        }
      }
      if (cfgStay() === fullId) await put('cfg', 'stay', {v: null});
      toast('Đã xoá địa điểm', 'ok');
    }
    return;
  }
  if (t.dataset.delexp) { if (!needMe()) return; const ok = await del('exp', t.dataset.delexp); if (ok) toast('Đã xoá khoản chi', 'ok'); return; }
  if (t.dataset.stay) {
    if (!needMe()) return;
    const next = cfgStay() === t.dataset.stay ? null : t.dataset.stay;
    const ok = await put('cfg', 'stay', {v: next});
    if (ok) toast(next ? 'Đã chốt chỗ ở' : 'Đã bỏ chốt chỗ ở', 'ok');
    return;
  }
  if (t.dataset.fix) {
    if (!needMe()) return; const inp = $('fix-' + t.dataset.fix); if (!inp || !inp.value.trim()) return;
    try {
      const r = await resolveLink(inp.value);
      const ok = await put('pos', t.dataset.fix, {lat: r.lat, lng: r.lng, by: me});
      banner('');
      if (ok) toast('Đã cập nhật vị trí', 'ok');
    } catch (err) { banner(err.message); toast(err.message, 'err'); }
    return;
  }
  if (t.id === 'np-fetch') {
    $('np-status').textContent = 'Đang đọc link…';
    try { const r = await resolveLink($('np-link').value); np = r; if (r.name && !$('np-name').value) $('np-name').value = r.name; $('np-status').textContent = `Đã lấy vị trí: ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}`; toast('Đã đọc link Maps', 'ok'); }
    catch (err) { np = null; $('np-status').textContent = err.message; }
    return;
  }
  if (t.id === 'np-search') {
    await runNpSearch($('np-q').value);
    return;
  }
  if (t.dataset.pick != null) { const x = searchRes[+t.dataset.pick]; np = {lat: +x.lat, lng: +x.lon, name: x.display_name.split(',')[0]}; $('np-name').value = np.name; $('np-status').textContent = `Đã chọn: ${np.lat.toFixed(5)}, ${np.lng.toFixed(5)}`; return; }
});
let np = null, searchRes = [];
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.xid && t.dataset.xcol) {
    if (!needMe()) return;
    const id = t.dataset.xid, col = t.dataset.xcol;
    const cur = S.sheet[id] ? {...S.sheet[id], vals: {...(S.sheet[id].vals || {})}} : {date: '', item: '', vals: {}, note: '', at: Date.now()};
    if (col.startsWith('m:')) {
      const mid = col.slice(2);
      const val = parseK(t.value);
      if (val === 0) delete cur.vals[mid];
      else cur.vals[mid] = Math.round(val * 10) / 10;
      t.value = fmtKInput(val);
    } else {
      cur[col] = t.value.trim().slice(0, 120);
    }
    await put('sheet', id, cur);
    return;
  }
  if (t.dataset.startt) {
    if (!needMe()) return;
    const dk = t.dataset.startt, m = fromHHMM(t.value);
    if (m == null) return;
    const pl = planOf(dk);
    delete dayCache[dk];
    const ok = await put('plan', dk, {start: pl.start, startT: m, stops: pl.stops});
    if (ok) toast('Đã đổi giờ xuất phát', 'ok');
  } else if (t.dataset.tarr) {
    if (!needMe()) return;
    const [dk, i] = t.dataset.tarr.split('|');
    const s = planOf(dk).stops.map(x => ({...x}));
    if (!s[+i]) return;
    const m = fromHHMM(t.value);
    if (m == null) delete s[+i].at; else s[+i].at = m;
    delete dayCache[dk];
    const ok = await savePlan(dk, s);
    if (ok) toast('Đã cập nhật giờ đến', 'ok');
  } else if (t.dataset.tstay) {
    if (!needMe()) return;
    const [dk, i] = t.dataset.tstay.split('|');
    const s = planOf(dk).stops.map(x => ({...x}));
    if (!s[+i]) return;
    s[+i].stay = Number(t.value) || 60;
    delete dayCache[dk];
    const ok = await savePlan(dk, s);
    if (ok) toast('Đã cập nhật thời lượng', 'ok');
  } else if (t.dataset.w) {
    if (!needMe()) return;
    const [d, i] = t.dataset.w.split('|'), s = planOf(d).stops.map(x => ({...x}));
    s[+i].w = t.value;
    const ok = await savePlan(d, s);
    if (ok) toast('Đã đổi khung giờ', 'ok');
  } else if (t.id === 'xs-who') {
    t.dataset.touched = '1';
    updateSplitPreview();
  } else if (t.closest?.('#xs-for')) {
    updateSplitPreview();
  }
});
$('addplace').addEventListener('submit', async e => {
  e.preventDefault(); if (!needMe()) return;
  const linkVal = $('np-link').value.trim();
  if (!np && linkVal) {
    $('np-status').textContent = 'Đang đọc link…';
    try { np = await resolveLink(linkVal); } catch (err) { $('np-status').textContent = err.message; toast(err.message, 'err'); return; }
  }
  if (!np) { $('np-status').textContent = 'Cần có vị trí: dán link Google Maps, nhập "lat, lng" hoặc tìm theo tên.'; return; }
  const name = $('np-name').value.trim() || np.name || ''; if (!name) return;
  const ok = await put('places', 'p' + Date.now().toString(36), {name: name.slice(0, 80), cat: $('np-cat').value, lat: np.lat, lng: np.lng, price: parseK($('np-price').value),
    link: okUrl(np.url) ? np.url.slice(0, 500) : '', note: $('np-note').value.trim().slice(0, 300), by: me});
  if (ok) {
    e.target.reset(); np = null; $('np-results').innerHTML = '';
    $('np-status').textContent = 'Đã thêm. Có thể bấm +N1/+N2/+N3 để đưa vào lộ trình.';
    toast('Đã thêm địa điểm mới', 'ok');
  }
});
$('xls-split-form').addEventListener('submit', async e => {
  e.preventDefault(); if (!needMe()) return;
  const amt = parseK($('xs-amt').value); if (!(amt > 0)) return;
  const payer = $('xs-who').value;
  const forIds = [...$('xs-for').querySelectorAll('input:checked')].map(x => x.value);
  if (!forIds.length) { toast('Chọn ít nhất 1 người để chia.', 'err'); return; }
  const share = amt / forIds.length;
  const vals = {};
  for (const m of members()) {
    const net = (m.id === payer ? amt : 0) - (forIds.includes(m.id) ? share : 0);
    if (Math.abs(net) >= 0.05) vals[m.id] = Math.round(net * 10) / 10;
  }
  const ok = await put('sheet', 'r' + Date.now().toString(36), {
    date: $('xs-date').value.trim().slice(0, 16),
    item: $('xs-item').value.trim().slice(0, 80),
    vals,
    note: ($('xs-note').value.trim() || `${mname(payer)} trả ${k(amt)} chia ${forIds.length}`).slice(0, 120),
    at: Date.now()
  });
  if (ok) {
    e.target.reset();
    e.target.hidden = true;
    toast('Đã thêm vào bảng Excel', 'ok');
  }
});

// ---------- khởi động ----------
(async function boot() {
  $('np-cat').innerHTML = Object.entries(CATS).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
  renderApiPop();
  if (window.innerWidth <= 960) setMapOpen(false);
  else setMapOpen(true);
  route();
  renderGate();
  loadWeather();
  if (passcode) {
    const authRes = await verifyPasscode(passcode);
    if (authRes.ok) {
      authed = true;
      passcode = authRes.passcode;
      await startStore(authRes);
      renderGate();
      return;
    }
    passcode = '';
    lsSet('dl27-passcode', '');
  }
  ready = true;
  renderCommon();
  setSyncStatus('local', '');
  renderGate();
})();
window.__dl = {S: () => S, computeDay, planOf, buildCsvText, buildTripSummaryText};
}
