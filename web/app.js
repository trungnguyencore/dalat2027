{
  const D = window.DATA, R = window.Route;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const okUrl = u => typeof u === 'string' && u.startsWith('https://');
  async function fetchWithTimeout(url, opts = {}, timeoutMs = 8000) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : 0;
    try {
      return await fetch(url, ctl ? { ...opts, signal: ctl.signal } : opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  const k = n => Math.round(n).toLocaleString('vi-VN') + 'k';
  const tr = n => (n / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tr';
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const toHHMM = m => { m = Math.max(0, Math.min(1439, Math.round(m))); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const fromHHMM = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const dlabel = s => { const d = pd(s); return WD[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
  const CATS = { may: 'Săn mây', cafe: 'Cà phê', an: 'Ăn uống', nhau: 'Nhậu / Lẩu', checkin: 'Check-in' };
  const TRUST = { 3: 'Uy tín cao', 2: 'Tin cậy vừa', 1: 'Cần kiểm chứng' };
  const DAYS = ['d1', 'd2', 'd3'];
  const initials = name => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return String(name || '?').slice(0, 2).toUpperCase();
  };
  const lsGet = (key, d) => { try { const v = localStorage.getItem(key); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const lsSet = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { } };
  const gmQuery = p => {
    if (!p) return 'Đà Lạt, Lâm Đồng';
    if (p.temp || p.masked || p.id === 'home') return 'Trung tâm Đà Lạt, Lâm Đồng';
    if (p.gmaps) return p.gmaps;
    const nm = String(p.name || '')
      .replace(/\s*\((?:ăn vặt|phòng gia đình[^)]*|biệt thự Pháp|tạm[^)]*)\)\s*/gi, ' ')
      .replace(/[()]/g, ', ')
      .replace(/\s*,\s*,+/g, ',')
      .replace(/\s+/g, ' ')
      .replace(/,\s*$/, '')
      .trim();
    if (!nm) return `${p.lat},${p.lng}`;
    return /đà lạt|da lat/i.test(nm) ? `${nm}, Lâm Đồng` : `${nm}, Đà Lạt, Lâm Đồng`;
  };
  const gmDir = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(gmQuery(a))}&destination=${encodeURIComponent(gmQuery(b))}&travelmode=two-wheeler`;
  const gmPlace = p => okUrl(p?.link) ? p.link : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gmQuery(p))}`;
  const ICO_PIN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>';
  const ICO_CLOCK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const IMG_FALLBACK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'%3E%3Crect width='96' height='96' rx='16' fill='%23234636'/%3E%3Cpath d='M48 22L31 46h9L28 66h40L56 46h9z' fill='%23dcebe3' opacity='.9'/%3E%3Crect x='45' y='66' width='6' height='10' rx='2' fill='%23dcebe3' opacity='.9'/%3E%3C/svg%3E";
  window.__dlImgFb = IMG_FALLBACK;
  const placeImg = p => okUrl(p?.img) ? p.img : IMG_FALLBACK;
  const imgTag = (p, cls, size) => `<img class="${cls}" src="${esc(placeImg(p))}" alt="${esc(p?.name || '')}" width="${size}" height="${size}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.__dlImgFb">`;

  const ICO_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l15 8-15 8z"/></svg>';
  const ICO_PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
  const ICO_SUN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const ICO_MOON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const ICO_MORN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4M5.2 6.2l2.8 2.8M18.8 6.2L16 9M2 16h20M6 16a6 6 0 0 1 12 0"/></svg>';
  const ICO_AFT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2"/></svg>';
  const ICO_EVE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const SESSIONS = {
    morn: { label: 'Buổi sáng', short: 'Sáng', range: '04:00 – 11:30', icon: ICO_MORN },
    aft: { label: 'Buổi chiều', short: 'Chiều', range: '11:30 – 17:30', icon: ICO_AFT },
    eve: { label: 'Buổi tối', short: 'Tối', range: 'Từ 17:30', icon: ICO_EVE }
  };
  const sessionOf = min => min < 690 ? 'morn' : min < 1050 ? 'aft' : 'eve';

  // ---------- state ----------
  let S = { avail: {}, votes: {}, places: {}, check: {}, exp: {}, sheet: {}, actual: {}, cfg: {}, plan: {}, pos: {} };
  let me = lsGet('dl27-me', '');
  let passcode = lsGet('dl27-passcode', '');
  let authed = false;
  let gatePick = me || '';
  let filt = lsGet('dl27-filter', 'all');
  if (filt === 'new' || filt === 'o') filt = 'all';
  let placeSort = lsGet('dl27-sort', 'rec');
  let searchQ = '';
  let curDay = lsGet('dl27-day', 'd1'); if (!DAYS.includes(curDay)) curDay = 'd1';
  let curCostSub = lsGet('dl27-cost-sub', 'excel'); if (curCostSub === 'chia-tien') curCostSub = 'excel';
  let wxData = null;
  let wxOpen = false;
  let rainPlanMode = false;
  let topCat = 'all';
  let topBannerOpen = false;
  const expandedStops = new Set();
  const stopKey = (dk, id) => `${dk}:${id}`;

  const TOP_PICKS = [
    { id: 'ci-phoco', badge: 'Check-in mới', grp: 'checkin' },
    { id: 'nh-tuytuulau', badge: 'Hot TikTok', grp: 'nhau' },
    { id: 'an-banhmichaoicolor', badge: 'Hot TikTok', grp: 'an' },
    { id: 'an-banhuotchong', badge: 'Hot Threads', grp: 'an' },
    { id: 'nh-laubobatoa', badge: 'Huyền thoại', grp: 'nhau' },
    { id: 'nh-cuduc', badge: 'Top Nhậu', grp: 'nhau' },
    { id: 'cf-tung', badge: 'Di sản', grp: 'cafe' },
    { id: 'cf-gocctung', badge: 'View tối', grp: 'cafe' },
    { id: 'an-comnieunhungoc', badge: 'Top Cơm', grp: 'an' },
    { id: 'nh-cutkitbbq', badge: 'Top BBQ', grp: 'nhau' },
    { id: 'cf-cacaooi', badge: 'Hot TikTok', grp: 'cafe' },
    { id: 'an-kembonari', badge: 'Hot TikTok', grp: 'an' }
  ];
  const TOP_CATS = [
    { id: 'all', label: 'Tất cả' },
    { id: 'an', label: 'Ăn ngon' },
    { id: 'nhau', label: 'Nhậu & Nướng' },
    { id: 'cafe', label: 'Cafe' },
    { id: 'checkin', label: 'Check-in' }
  ];

  function renderTopPicks() {
    const hosts = [$('top-picks-banner'), $('places-top-banner')].filter(Boolean);
    if (!hosts.length) return;
    const P = pmap(), H = homePoint(), di = DAYS.indexOf(curDay);
    const inPlan = new Map();
    DAYS.forEach((d, i) => planOf(d).stops.forEach(s => inPlan.set(s.id, { dk: d, num: i + 1 })));

    const seen = new Set();
    const list = [];
    // Đưa quán được nhóm vote cao lên trước (tối đa 3 quán)
    const votedTop = allPlaces()
      .filter(p => p.cat !== 'o')
      .map(p => ({ p, net: votesFor(p.id).net }))
      .filter(x => x.net >= 1)
      .sort((a, b) => b.net - a.net)
      .slice(0, 3);
    for (const { p, net } of votedTop) {
      seen.add(p.id);
      const grp = p.cat === 'nhau' ? 'nhau' : p.cat === 'cafe' ? 'cafe' : (p.cat === 'checkin' || p.cat === 'may') ? 'checkin' : 'an';
      list.push({ p, badge: `Nhóm +${net}`, grp, voted: true });
    }
    for (const tp of TOP_PICKS) {
      if (seen.has(tp.id) || !P[tp.id]) continue;
      seen.add(tp.id);
      list.push({ p: P[tp.id], badge: tp.badge, grp: tp.grp, voted: false });
    }
    const shown = topCat === 'all' ? list : list.filter(x => x.grp === topCat);

    const catHtml = TOP_CATS.map(c =>
      `<button type="button" class="top-cat${topCat === c.id ? ' on' : ''}" data-topcat="${c.id}">${esc(c.label)}</button>`
    ).join('');

    const cardsHtml = shown.map(({ p, badge, voted }) => {
      const km = R.hav(H, p);
      const priceTxt = p.p?.[1] ? '~' + k(avgP(p)) : 'Miễn phí';
      const hit = inPlan.get(p.id);
      const actBtn = hit
        ? `<button type="button" class="sm top-c-act in" data-gotoday="${esc(hit.dk)}|${esc(p.id)}">N${hit.num} ↗</button>`
        : `<button type="button" class="sm top-c-act" data-qadd="${esc(p.id)}|${esc(curDay)}" title="Thêm vào Ngày ${di + 1}">+ N${di + 1}</button>`;
      return `<article class="top-card">
        <div class="top-c-main" data-detail="${esc(p.id)}" role="button" tabindex="0" aria-label="Xem chi tiết ${esc(p.name)}">
          <img class="top-thumb" src="${esc(placeImg(p))}" alt="${esc(p.name)}" width="44" height="44" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.__dlImgFb">
          <div class="top-c-info">
            <span class="top-c-tag${voted ? ' voted' : ''}">${esc(badge)}</span>
            <strong class="top-c-name">${esc(shortLabel(p.name))}</strong>
            <span class="top-c-meta">${km.toFixed(1)} km · ${esc(priceTxt)}</span>
          </div>
        </div>
        ${actBtn}
      </article>`;
    }).join('');

    const html = `
      <div class="top-b-head">
        <div class="top-b-title">
          <span class="top-b-badge">TOP ĐỀ XUẤT</span>
          <strong>Quán ngon &amp; điểm top gần trung tâm</strong>
        </div>
        <div class="top-b-r">
          ${topBannerOpen ? `<div class="top-cats" role="tablist" aria-label="Lọc quán top">${catHtml}</div>` : ''}
          <button type="button" class="sm top-b-toggle" data-toptoggle="1" aria-expanded="${topBannerOpen ? 'true' : 'false'}">${topBannerOpen ? 'Thu gọn ▴' : 'Xem ▾'}</button>
        </div>
      </div>
      <div class="top-strip"${topBannerOpen ? '' : ' hidden'}>${cardsHtml}</div>`;

    for (const h of hosts) {
      h.className = 'top-banner' + (topBannerOpen ? ' is-open' : '');
      h.innerHTML = html;
    }
  }
  let ready = false;
  let toastTimer = 0;
  let psData = null;
  let psUpdatedAt = 0;
  let psActiveSheet = 0;
  let psZoom = 1;
  let psZoomAutoFitted = false;
  let psFitLocked = true;
  let psLoading = false;
  let psErrorMsg = '';
  let sheetFullscreen = false;
  let psGateMode = 'view';
  let psFallbackGoUrl = '';
  let psStale = false;          // Sheets vừa đổi nhưng bảng đang xem chưa tải lại
  let psReloadTimer = 0;
  let psPingTimer = 0;          // > 0 khi đang chờ Sheets trả lời nút "Kiểm tra & đồng bộ"
  let isRowDragging = false;

  // ---------- trạng thái dịch vụ & quy trình đồng bộ ----------
  const SERVICE_META = {
    auth: 'Xác thực nhóm',
    supabase: 'Dữ liệu nhóm',
    osrm: 'Định tuyến bản đồ',
    weather: 'Thời tiết Đà Lạt',
    resolve: 'Đọc link bản đồ',
    sheet: 'Bảng Timeline'
  };
  const SERVICE_UI = {
    synced: { label: 'Đã đồng bộ', cls: 'ok' },
    ok: { label: 'Sẵn sàng', cls: 'ok' },
    syncing: { label: 'Đang đồng bộ…', cls: 'warn' },
    local: { label: 'Lưu cục bộ', cls: 'warn' },
    offline: { label: 'Ngoại tuyến', cls: 'warn' },
    err: { label: 'Gián đoạn', cls: 'err' },
    idle: { label: 'Chưa dùng', cls: '' }
  };
  const serviceState = {};
  let lastSyncAt = 0;
  let syncInFlight = null;

  function setServiceState(service, state) {
    if (!SERVICE_META[service]) return;
    serviceState[service] = { state: SERVICE_UI[state] ? state : 'idle', at: Date.now() };
    renderApiPop();
  }
  function clearDayCacheAll() {
    for (const dk of Object.keys(dayCache)) delete dayCache[dk];
  }
  function renderApiPop() {
    const el = $('api-list');
    if (!el) return;
    const entries = Object.entries(SERVICE_META);
    let lastAt = lastSyncAt;
    const rowsHtml = entries.map(([key, title]) => {
      const rec = serviceState[key];
      const ui = SERVICE_UI[rec?.state || 'idle'] || SERVICE_UI.idle;
      if (rec?.at && rec.at > lastAt) lastAt = rec.at;
      return `<div class="api-row">
      <span class="api-name"><i class="api-dot ${ui.cls}"></i>${esc(title)}</span>
      <span class="api-badge ${ui.cls}">${esc(ui.label)}</span>
    </div>`;
    }).join('');
    const timeTxt = lastAt ? new Date(lastAt).toLocaleTimeString('vi-VN', { hour12: false }) : 'Chưa đồng bộ';
    el.innerHTML = rowsHtml + `<div class="api-pop-foot">
    <span>Cập nhật: <b>${timeTxt}</b></span>
    <span class="kbd-hint"><kbd>Esc</kbd> đóng</span>
  </div>`;
  }
  async function syncAllData(opts = {}) {
    const force = opts.force !== false;
    const silent = Boolean(opts.silent);
    if (syncInFlight) return syncInFlight;
    if (!silent && lastSyncAt && (Date.now() - lastSyncAt) < 2500) {
      toast('Dữ liệu vừa được đồng bộ', 'ok');
      return true;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncStatus('local', '');
      setServiceState('supabase', 'offline');
      setServiceState('weather', 'offline');
      if (!silent) toast('Thiết bị đang ngoại tuyến — đang dùng dữ liệu đã lưu', 'err');
      return false;
    }
    if (!authed || !passcode) {
      if (!silent) {
        renderGate();
        toast('Vui lòng nhập mã nhóm để đồng bộ', '');
      }
      return false;
    }

    syncInFlight = (async () => {
      const btn = $('sync-now-btn');
      const ref = $('sync-refresh');
      if (btn) { btn.disabled = true; btn.textContent = 'Đang đồng bộ…'; }
      if (ref) { ref.disabled = true; ref.classList.add('spinning'); }
      setSyncStatus('syncing', '');

      let dataOk = false;
      let partialWarn = false;
      try {
        // Bước 1: Kiểm tra phiên & kết nối lại cloud nếu đang ở chế độ cục bộ
        if (Store.mode !== 'cloud') {
          setServiceState('auth', 'syncing');
          const authRes = await verifyPasscode(passcode);
          if (!authRes.ok) {
            if (authRes.invalid) {
              setSyncStatus('auth_error', '');
              if (!silent) toast('Phiên mã nhóm không hợp lệ — vui lòng đăng nhập lại', 'err');
              return false;
            }
            setServiceState('auth', 'offline');
            setSyncStatus('error', 'Không kết nối được');
            if (!silent) toast('Không thể kết nối máy chủ — kiểm tra mạng', 'err');
            return false;
          }
          if (authRes.supabaseUrl && authRes.supabaseAnonKey) {
            clearDayCacheAll();
            await startStore(authRes);
            dataOk = Store.mode === 'cloud';
          } else {
            setSyncStatus('local', '');
            if (!silent) toast('Đang dùng chế độ lưu cục bộ trên máy', '');
            return true;
          }
        } else {
          // Bước 2: Tải lại bản ghi nhóm mới nhất + tự khôi phục kênh realtime nếu đứt
          clearDayCacheAll();
          const res = await Store.refresh();
          if (res?.authError) {
            if (!silent) toast('Phiên mã nhóm bị từ chối — vui lòng đăng nhập lại', 'err');
            return false;
          }
          dataOk = Boolean(res?.ok);
        }

        // Bước 3: Cập nhật thời tiết chuẩn đúng khung 11–15/01/2027
        if (force || !isValidTripWx(wxData) || (Date.now() - wxLastFetch) > 3 * 60 * 1000) {
          const wxOk = await loadWeather(Boolean(force));
          if (!wxOk) partialWarn = true;
        }

        // Bước 4: Cập nhật bảng Timeline nếu đang mở tab hoặc đã tải trước đó
        const timelineActive = Boolean($('timeline')?.classList.contains('on'));
        if (timelineActive || (psData && psData.length)) {
          const shOk = await loadPrivateSheet(true);
          if (!shOk) partialWarn = true;
        }

        // Bước 5: Ghi nhận mốc đồng bộ & thông báo rõ ràng
        if (dataOk) {
          lastSyncAt = Date.now();
          setSyncStatus('cloud', '');
          renderApiPop();
          if (!silent) {
            toast(partialWarn ? 'Đã đồng bộ dữ liệu nhóm (một vài mục phụ tạm gián đoạn)' : 'Đã đồng bộ dữ liệu nhóm', 'ok');
          }
          return true;
        }
        setSyncStatus('error', 'Không tải được dữ liệu');
        if (!silent) toast('Không thể đồng bộ dữ liệu — thử lại sau ít giây', 'err');
        return false;
      } finally {
        if (ref) { ref.classList.remove('spinning'); ref.disabled = false; }
        if (btn) { btn.disabled = false; btn.textContent = 'Đồng bộ'; }
        syncInFlight = null;
      }
    })();
    return syncInFlight;
  }
  window.addEventListener('dl:status', ev => {
    const d = ev.detail || {};
    if (d.service && d.state) setServiceState(d.service, d.state);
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
      by: p.by, custom: true, w: p.cat === 'may' ? 'dawn' : { an: 'lunch', nhau: 'night' }[p.cat] || 'day'
    }));
    return D.places.concat(custom).map(p => {
      const o = S.pos[p.id]; return o && typeof o.lat === 'number' ? { ...p, lat: o.lat, lng: o.lng, approx: false } : p;
    });
  }
  const pmap = () => Object.fromEntries(allPlaces().map(p => [p.id, p]));
  const avgP = p => (p.p[0] + p.p[1]) / 2;
  function votesFor(pid) {
    const up = [], down = [];
    for (const [mid, d] of Object.entries(S.votes)) { const v = d?.v?.[pid]; if (v === 1) up.push(mid); else if (v === -1) down.push(mid); }
    return { up, down, net: up.length - down.length };
  }
  function placeSearchBlob(p) {
    if (!p) return '';
    const menuTxt = Array.isArray(p.menu) ? p.menu.map(m => `${m.n} ${m.p}`).join(' ') : '';
    const ticketTxt = Array.isArray(p.tickets) ? p.tickets.map(t => `${t.n} ${t.p}`).join(' ') : '';
    return [
      p.name, p.addr, p.gmaps, D.zones[p.zone], CATS[p.cat], p.note, p.view,
      menuTxt, ticketTxt,
      p.nightView ? 'view toi dem den vang' : '',
      p.rain ? 'trong nha tranh mua' : ''
    ].filter(Boolean).join(' ');
  }
  const ICO_TRASH = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
  const ICO_WARN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';

  let activeModalPid = '';
  let placeModalPrevFocus = null;
  let saPrevFocus = null;
  let confirmResolve = null;
  let confirmPrevFocus = null;

  function syncModalBodyLock() {
    const pmOpen = $('place-modal') && !$('place-modal').hidden;
    const cmOpen = $('confirm-modal') && !$('confirm-modal').hidden;
    const saOpen = $('sheet-auth-modal') && !$('sheet-auth-modal').hidden;
    const tpOpen = $('time-pop') && !$('time-pop').hidden && window.innerWidth <= 520;
    document.body.classList.toggle('modal-open', Boolean(pmOpen || cmOpen || saOpen || tpOpen || sheetFullscreen));
  }

  function hexLuma(hex) {
    const h = String(hex || '').replace('#', '');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return 1;
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function setSheetFullscreen(on) {
    sheetFullscreen = Boolean(on);
    const stage = $('ps-stage');
    if (stage) stage.classList.toggle('is-fs', sheetFullscreen);
    const btn = $('ps-fs');
    if (btn) btn.textContent = sheetFullscreen ? 'Thu nhỏ' : 'Toàn màn hình';
    syncModalBodyLock();
    if (psData && psData.length) {
      requestAnimationFrame(() => {
        if (psFitLocked) fitSheetZoom();
        else applySheetZoom(psZoom);
      });
    }
  }

  function openSheetAuthModal(mode = 'view') {
    const m = $('sheet-auth-modal');
    if (!m) return;
    psGateMode = mode === 'edit' ? 'edit' : 'view';
    psFallbackGoUrl = '';
    const title = $('sa-title'), desc = $('sa-desc'), sub = $('sa-submit'), err = $('sa-err'), fb = $('sa-fallback'), inp = $('sa-code');
    if (psGateMode === 'edit') {
      if (title) title.textContent = 'Yêu cầu chỉnh sửa Google Sheets';
      if (desc) desc.textContent = 'Nhập lại mật khẩu nhóm để mở Google Sheets. Lưu ý: tài khoản Google của bạn cần có quyền Chỉnh sửa (Write) trên file gốc.';
      if (sub) sub.textContent = 'Xác nhận & Mở chỉnh sửa';
    } else {
      if (title) title.textContent = 'Xác nhận mật khẩu nhóm';
      if (desc) desc.textContent = 'Nhập lại mật khẩu nhóm để mở Google Sheets ở chế độ xem.';
      if (sub) sub.textContent = 'Xác nhận & Mở xem';
    }
    if (err) { err.textContent = ''; err.hidden = true; }
    if (fb) fb.hidden = true;
    if (inp) inp.value = '';
    if (m.hidden) saPrevFocus = document.activeElement;
    m.hidden = false;
    syncModalBodyLock();
    setTimeout(() => inp?.focus(), 20);
  }

  function closeSheetAuthModal() {
    const m = $('sheet-auth-modal');
    if (!m || m.hidden) return false;
    m.hidden = true;
    psFallbackGoUrl = '';
    if ($('sa-fallback')) $('sa-fallback').hidden = true;
    if ($('sa-code')) $('sa-code').value = '';
    syncModalBodyLock();
    const prev = saPrevFocus;
    saPrevFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      try { prev.focus(); } catch {}
    }
    return true;
  }

  function getSheetMetrics() {
    const vp = $('ps-viewport'), canvas = $('ps-canvas'), sizer = $('ps-sizer');
    const tbl = canvas?.querySelector('table');
    if (!vp || !canvas || !tbl || !tbl.offsetWidth) return null;
    const baseW = tbl.offsetWidth + 28;
    const baseH = tbl.offsetHeight + 28;
    const availW = Math.max(160, vp.clientWidth - 2);
    const fitZoom = Math.max(0.15, Math.min(1.15, availW / baseW));
    const minZoom = Math.min(1, fitZoom);
    const maxZoom = Math.max(2.2, fitZoom * 3);
    return { vp, canvas, sizer, tbl, baseW, baseH, fitZoom, minZoom, maxZoom };
  }

  function applySheetZoom(nextZoom, anchorClientX, anchorClientY, opts = {}) {
    const m = getSheetMetrics();
    const prev = psZoom;
    if (!m) {
      psZoom = Math.max(0.15, Math.min(2.2, Number(nextZoom) || 1));
      const pct = Math.round(psZoom * 100) + '%';
      if ($('ps-zreset')) $('ps-zreset').textContent = pct;
      if ($('ps-foot-zoom')) $('ps-foot-zoom').textContent = pct;
      if ($('ps-fs-zoom')) $('ps-fs-zoom').textContent = pct;
      return;
    }
    const clamped = Math.max(m.minZoom, Math.min(m.maxZoom, Number(nextZoom) || m.fitZoom));
    psZoom = Math.abs(clamped - m.fitZoom) < 0.008 ? m.fitZoom : clamped;
    psFitLocked = Boolean(opts.fitLock) || Math.abs(psZoom - m.fitZoom) < 0.008;
    const pct = Math.round(psZoom * 100) + '%';
    if ($('ps-zreset')) $('ps-zreset').textContent = pct;
    if ($('ps-foot-zoom')) $('ps-foot-zoom').textContent = pct;
    if ($('ps-fs-zoom')) $('ps-fs-zoom').textContent = pct;
    if ($('ps-zout')) $('ps-zout').disabled = psZoom <= m.minZoom + 0.005;
    if ($('ps-zin')) $('ps-zin').disabled = psZoom >= m.maxZoom - 0.005;

    const prevLeft = m.vp.scrollLeft || 0;
    const prevTop = m.vp.scrollTop || 0;
    let relX = 0, relY = 0;
    if (typeof anchorClientX === 'number' && typeof anchorClientY === 'number') {
      const rect = m.vp.getBoundingClientRect();
      relX = anchorClientX - rect.left;
      relY = anchorClientY - rect.top;
    }
    m.canvas.style.zoom = '';
    m.canvas.style.width = `${Math.ceil(m.baseW)}px`;
    m.canvas.style.height = `${Math.ceil(m.baseH)}px`;
    m.canvas.style.marginRight = '';
    m.canvas.style.marginBottom = '';
    m.canvas.style.transform = `scale(${psZoom})`;
    m.canvas.style.transformOrigin = '0 0';
    if (m.sizer) {
      m.sizer.style.width = `${Math.ceil(m.baseW * psZoom)}px`;
      m.sizer.style.height = `${Math.ceil(m.baseH * psZoom)}px`;
    }
    if (typeof anchorClientX === 'number' && prev > 0 && psZoom !== prev) {
      const ratio = psZoom / prev;
      m.vp.scrollLeft = Math.max(0, (prevLeft + relX) * ratio - relX);
      m.vp.scrollTop = Math.max(0, (prevTop + relY) * ratio - relY);
    }
  }

  function fitSheetZoom() {
    const m = getSheetMetrics();
    if (!m) { applySheetZoom(1, undefined, undefined, { fitLock: true }); return; }
    applySheetZoom(m.fitZoom, undefined, undefined, { fitLock: true });
    m.vp.scrollLeft = 0;
    m.vp.scrollTop = 0;
  }

  // ---------- Web <-> Google Sheets ----------
  // Apps Script (apps-script/sync-sheet.gs) ghi cfg:sheetSync sau mỗi lần đồng bộ hoặc khi có người sửa Sheets.
  function renderSheetSync() {
    const st = $('ps-sync-state'), dot = $('ps-sync-dot'), fix = $('ps-sync-fix'), run = $('ps-sync-run');
    if (!st) return;
    const d = S.cfg?.sheetSync;
    const gio = ms => new Date(ms).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: 'numeric', month: 'numeric', hour12: false });
    const waiting = Boolean(psPingTimer);
    st.textContent = waiting ? 'Đang kiểm tra…'
      : !d?.at ? 'Chưa có trạng thái'
      : d.ok ? `Khớp với web lúc ${gio(d.at)}`
      : `Chưa đồng bộ được: ${d.loi || 'lỗi không rõ'}`;
    if (dot) dot.className = 'api-dot ' + (waiting ? 'warn' : !d?.at ? '' : d.ok ? 'ok' : 'err');
    if (run) run.disabled = waiting;
    if (fix) fix.textContent = d?.sua?.at ? `Lần sửa lệch gần nhất: ${d.sua.tab}, ${gio(d.sua.at)}.` : '';
  }

  async function pingSheetSync() {
    if (!authed) { renderGate(); return; }
    if (psPingTimer) return;
    if (Store.mode !== 'cloud') { toast('Cần kết nối dữ liệu nhóm để đồng bộ Sheets', 'err'); return; }
    psPingTimer = setTimeout(() => {
      psPingTimer = 0;
      renderSheetSync();
      toast('Sheets chưa trả lời. Thử lại sau ít phút.', 'err');
    }, 45000);
    renderSheetSync();
    if (!await put('cfg', 'sheetPing', { at: Date.now() })) {
      clearTimeout(psPingTimer); psPingTimer = 0; renderSheetSync();
    }
  }

  function reloadSheetIfStale() {
    clearTimeout(psReloadTimer);
    psReloadTimer = setTimeout(async () => {
      if (!psStale || document.hidden || !$('timeline')?.classList.contains('on')) return;
      if (psLoading) { reloadSheetIfStale(); return; }
      psStale = false;
      await loadPrivateSheet(true, true);
    }, 900);
  }

  window.addEventListener('dl:sheetsync', ev => {
    (S.cfg ||= {}).sheetSync = ev.detail || undefined;
    if (psPingTimer) {
      clearTimeout(psPingTimer); psPingTimer = 0;
      toast(ev.detail?.ok ? 'Sheets đã khớp với web' : 'Sheets chưa đồng bộ được', ev.detail?.ok ? 'ok' : 'err');
    }
    renderSheetSync();
    psStale = true;
    reloadSheetIfStale();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && psStale) reloadSheetIfStale(); });

  // keepView: tải ngầm, giữ nguyên bảng, mức phóng và vị trí đang xem
  async function loadPrivateSheet(forceRefresh = false, keepView = false) {
    if (!authed || !passcode) {
      psData = null;
      psErrorMsg = 'Vui lòng nhập mật khẩu nhóm để xem Timeline.';
      renderNativeSheetTable();
      return false;
    }
    if (psLoading) return false;
    psLoading = true;
    psErrorMsg = '';
    setServiceState('sheet', 'syncing');
    const quiet = keepView && Boolean(psData && psData.length);
    if (!quiet) renderNativeSheetTable();
    const openName = psData?.[psActiveSheet]?.name;
    const vp = $('ps-viewport'), atLeft = vp?.scrollLeft || 0, atTop = vp?.scrollTop || 0;
    let ok = false;
    try {
      const r = await fetchWithTimeout(`/api/sheet?action=data${forceRefresh ? '&refresh=1' : ''}`, {
        headers: { 'x-group-code': passcode }
      }, 12000);
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) {
        setServiceState('sheet', 'err');
        throw new Error(j.error || 'Không tải được dữ liệu bảng tính.');
      }
      setServiceState('sheet', 'synced');
      psData = Array.isArray(j.sheets) ? j.sheets : [];
      psUpdatedAt = j.updatedAt || Date.now();
      const same = psData.findIndex(x => x.name === openName);
      if (same >= 0) psActiveSheet = same;
      if (psActiveSheet >= psData.length) psActiveSheet = 0;
      if (!quiet) psZoomAutoFitted = false;
      ok = true;
    } catch (err) {
      setServiceState('sheet', 'err');
      psErrorMsg = err?.message || 'Không tải được dữ liệu Timeline.';
    } finally {
      psLoading = false;
      renderNativeSheetTable();
      if (quiet && vp) requestAnimationFrame(() => requestAnimationFrame(() => { vp.scrollLeft = atLeft; vp.scrollTop = atTop; }));
    }
    return ok;
  }

  function renderNativeSheetTable() {
    const sec = $('timeline');
    if (!sec) return;
    const loading = $('ps-loading'), empty = $('ps-empty'), host = $('ps-table-host'), tabs = $('ps-tabs'), meta = $('ps-bar-meta');
    if (loading) loading.hidden = !psLoading;
    if (!psData || !psData.length) {
      if (tabs) tabs.innerHTML = '';
      if (host) host.innerHTML = '';
      if (meta) meta.textContent = psLoading ? 'Đang tải…' : (psErrorMsg ? 'Chưa tải được' : 'Chưa đồng bộ');
      if (empty) {
        empty.hidden = psLoading;
        if ($('ps-empty-title')) $('ps-empty-title').textContent = psErrorMsg ? 'Không tải được Timeline' : 'Chưa có dữ liệu bảng tính';
        if ($('ps-empty-msg')) $('ps-empty-msg').textContent = psErrorMsg || 'Bấm Tải lại để cập nhật dữ liệu mới nhất.';
      }
      return;
    }
    if (empty) empty.hidden = true;
    if (tabs) {
      tabs.innerHTML = psData.map((sh, idx) =>
        `<button type="button" role="tab" aria-selected="${idx === psActiveSheet}" class="ps-tab-btn${idx === psActiveSheet ? ' on' : ''}" data-pstab="${idx}">${esc(sh.name || `Trang ${idx + 1}`)}</button>`
      ).join('');
    }
    const sh = psData[psActiveSheet] || psData[0];
    if ($('ps-fs-title')) $('ps-fs-title').textContent = sh.name || 'Timeline nhóm';
    if (meta) {
      const tm = psUpdatedAt ? new Date(psUpdatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) : '';
      meta.textContent = `Chỉ xem · Đồng bộ ${tm || 'vừa xong'} · ${sh.cells.length} ô`;
    }
    if (!host) return;
    if (!sh.maxRow || !sh.maxCol) {
      host.innerHTML = '<div class="ps-sheet-empty">Trang này chưa có dữ liệu.</div>';
      return;
    }

    const cellMap = new Map();
    for (const cl of (sh.cells || [])) cellMap.set(`${cl.r}:${cl.c}`, cl);
    const spanMap = new Map();
    const covered = new Set();
    for (const mg of (sh.merges || [])) {
      if (mg.r1 >= sh.maxRow || mg.c1 >= sh.maxCol) continue;
      const r2 = Math.min(mg.r2, sh.maxRow - 1);
      const c2 = Math.min(mg.c2, sh.maxCol - 1);
      spanMap.set(`${mg.r1}:${mg.c1}`, { rs: r2 - mg.r1 + 1, cs: c2 - mg.c1 + 1 });
      for (let r = mg.r1; r <= r2; r++) {
        for (let c = mg.c1; c <= c2; c++) {
          if (r !== mg.r1 || c !== mg.c1) covered.add(`${r}:${c}`);
        }
      }
    }

    const colgroup = `<colgroup>${Array.from({ length: sh.maxCol }, (_, c) => {
      const w = sh.colWidths?.[c];
      return `<col style="width:${w ? Math.max(76, Math.min(240, w)) : 112}px">`;
    }).join('')}</colgroup>`;

    let rowsHtml = '';
    for (let r = 0; r < sh.maxRow; r++) {
      let tds = '';
      for (let c = 0; c < sh.maxCol; c++) {
        const key = `${r}:${c}`;
        if (covered.has(key)) continue;
        const sp = spanMap.get(key);
        const cl = cellMap.get(key);
        const attrs = [];
        if (sp?.rs > 1) attrs.push(`rowspan="${sp.rs}"`);
        if (sp?.cs > 1) attrs.push(`colspan="${sp.cs}"`);
        const st = [];
        const safeBg = cl?.bg && /^#[0-9A-Fa-f]{6}$/.test(cl.bg) ? cl.bg : '';
        const safeFg = cl?.fg && /^#[0-9A-Fa-f]{6}$/.test(cl.fg) ? cl.fg : '';
        if (safeBg) {
          st.push(`background:${safeBg}`);
          if (!safeFg) st.push(`color:${hexLuma(safeBg) < 0.44 ? '#FFFFFF' : '#111814'}`);
        }
        if (safeFg) st.push(`color:${safeFg}`);
        if (cl?.b) st.push('font-weight:800');
        if (cl?.i) st.push('font-style:italic');
        if (cl?.sz) st.push(`font-size:${Math.max(11, Math.min(19, Math.round(cl.sz * 0.85)))}px`);
        if (cl?.ha === 'center' || cl?.ha === 'right' || cl?.ha === 'left') st.push(`text-align:${cl.ha}`);
        else if (sp?.cs > 1 || sp?.rs > 1) st.push('text-align:center');
        if (st.length) attrs.push(`style="${st.join(';')}"`);
        const txt = cl?.v ? esc(cl.v).replace(/\r?\n/g, '<br>') : '';
        tds += `<td${attrs.length ? ' ' + attrs.join(' ') : ''}>${txt}</td>`;
      }
      rowsHtml += `<tr>${tds}</tr>`;
    }
    host.innerHTML = `<table class="ps-sheet-tbl" aria-readonly="true">${colgroup}<tbody>${rowsHtml}</tbody></table>`;
    if (sec.classList.contains('on')) {
      requestAnimationFrame(() => {
        if (!psZoomAutoFitted || psFitLocked) { psZoomAutoFitted = true; fitSheetZoom(); }
        else applySheetZoom(psZoom);
      });
    }
  }

  // ---------- Custom Liquid Glass 24h Time Picker ----------
  const TP_HOURS = [...Array.from({ length: 20 }, (_, i) => i + 4), 0, 1, 2, 3];
  const TP_MINS = Array.from({ length: 12 }, (_, i) => i * 5);
  let tpState = null;

  function renderTimePicker(rebuild = true) {
    if (!tpState) return;
    const prevEl = $('tp-preview'), hEl = $('tp-hours'), mEl = $('tp-mins');
    const hh = String(tpState.h).padStart(2, '0');
    const mm = String(tpState.m).padStart(2, '0');
    if (prevEl) prevEl.textContent = `${hh}:${mm}`;
    if (rebuild || !hEl?.children.length) {
      if (hEl) {
        hEl.innerHTML = TP_HOURS.map(h => {
          const lbl = String(h).padStart(2, '0');
          return `<button type="button" role="option" aria-selected="${h === tpState.h}" class="tpop-opt${h === tpState.h ? ' on' : ''}" data-tph="${h}">${lbl}h</button>`;
        }).join('');
      }
      if (mEl) {
        const mins = TP_MINS.includes(tpState.m) ? TP_MINS : [...TP_MINS, tpState.m].sort((a, b) => a - b);
        mEl.innerHTML = mins.map(m => {
          const lbl = String(m).padStart(2, '0');
          return `<button type="button" role="option" aria-selected="${m === tpState.m}" class="tpop-opt${m === tpState.m ? ' on' : ''}" data-tpm="${m}">:${lbl}</button>`;
        }).join('');
      }
    } else {
      hEl?.querySelectorAll('[data-tph]').forEach(b => {
        const on = Number(b.dataset.tph) === tpState.h;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      mEl?.querySelectorAll('[data-tpm]').forEach(b => {
        const on = Number(b.dataset.tpm) === tpState.m;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
    }
  }

  function positionTimePicker(anchor) {
    const box = $('tpop-box');
    if (!box || !anchor || window.innerWidth <= 520) return;
    const rect = anchor.getBoundingClientRect();
    const bw = box.offsetWidth || 244;
    const bh = box.offsetHeight || 310;
    const pad = 10;
    let left = rect.left;
    if (left + bw > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - bw - pad);
    if (left < pad) left = pad;
    let top = rect.bottom + 6;
    if (top + bh > window.innerHeight - pad) {
      const above = rect.top - bh - 6;
      top = above >= pad ? above : Math.max(pad, window.innerHeight - bh - pad);
    }
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  }

  function openTimePicker(btn) {
    const pop = $('time-pop');
    if (!pop || !btn?.dataset?.timepick) return;
    const [kind, dk, piStr] = btn.dataset.timepick.split('|');
    const curMin = fromHHMM(btn.dataset.val || '') ?? fromHHMM(btn.dataset.hint || '') ?? 480;
    tpState = {
      kind,
      dk,
      pi: piStr !== undefined ? Number(piStr) : -1,
      h: Math.floor(curMin / 60) % 24,
      m: curMin % 60,
      anchor: btn
    };
    if ($('tp-title')) $('tp-title').textContent = kind === 'start' ? 'Giờ xuất phát' : 'Giờ đến (24h)';
    if ($('tp-auto')) $('tp-auto').hidden = kind !== 'stop';
    renderTimePicker();
    pop.hidden = false;
    syncModalBodyLock();
    positionTimePicker(btn);
    requestAnimationFrame(() => {
      $('tp-hours')?.querySelector('.tpop-opt.on')?.scrollIntoView({ block: 'center' });
      $('tp-mins')?.querySelector('.tpop-opt.on')?.scrollIntoView({ block: 'center' });
    });
  }

  function closeTimePicker() {
    const pop = $('time-pop');
    if (!pop || pop.hidden) return false;
    const prev = tpState?.anchor;
    pop.hidden = true;
    tpState = null;
    syncModalBodyLock();
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      try { prev.focus(); } catch {}
    }
    return true;
  }

  async function commitTimePicker(clearAuto = false) {
    if (!tpState) return;
    const st = tpState;
    closeTimePicker();
    if (!needMe()) return;
    const totalMin = clearAuto ? null : (st.h * 60 + st.m);
    if (st.kind === 'start') {
      if (totalMin == null) return;
      const pl = planOf(st.dk);
      delete dayCache[st.dk];
      const ok = await put('plan', st.dk, { start: pl.start, startT: totalMin, stops: pl.stops });
      if (ok) toast(`Đã đổi giờ xuất phát thành ${toHHMM(totalMin)}`, 'ok');
    } else if (st.kind === 'stop') {
      const s = planOf(st.dk).stops.map(x => ({ ...x }));
      if (!s[st.pi]) return;
      if (totalMin == null) delete s[st.pi].at;
      else s[st.pi].at = totalMin;
      delete dayCache[st.dk];
      const ok = await savePlan(st.dk, s);
      if (ok) toast(totalMin == null ? 'Đã chuyển về giờ tự động' : `Đã đổi giờ đến thành ${toHHMM(totalMin)}`, 'ok');
    }
  }

  function closeConfirmModal(result = false) {
    const m = $('confirm-modal');
    if (!m || m.hidden) return false;
    m.hidden = true;
    syncModalBodyLock();
    const res = confirmResolve;
    confirmResolve = null;
    const prev = confirmPrevFocus;
    confirmPrevFocus = null;
    if (res) res(Boolean(result));
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      try { prev.focus(); } catch {}
    }
    return true;
  }

  function askConfirm(opts = {}) {
    const m = $('confirm-modal');
    if (!m) return Promise.resolve(true);
    if (confirmResolve) closeConfirmModal(false);
    const tone = opts.tone === 'warn' ? 'warn' : 'danger';
    m.className = `cmodal tone-${tone}`;
    const ico = $('cm-ico');
    if (ico) ico.innerHTML = tone === 'warn' ? ICO_WARN : ICO_TRASH;
    if ($('cm-title')) $('cm-title').textContent = opts.title || 'Bạn có chắc muốn xoá?';
    if ($('cm-msg')) $('cm-msg').textContent = opts.message || 'Thao tác này có thể làm thay đổi kế hoạch của cả nhóm.';
    const tgt = $('cm-target');
    if (tgt) {
      if (opts.target) {
        tgt.innerHTML = `${esc(opts.target)}${opts.meta ? `<small>${esc(opts.meta)}</small>` : ''}`;
        tgt.hidden = false;
      } else {
        tgt.innerHTML = '';
        tgt.hidden = true;
      }
    }
    const okBtn = $('cm-ok'), cancelBtn = $('cm-cancel');
    if (okBtn) okBtn.textContent = opts.confirmLabel || 'Xoá';
    if (cancelBtn) cancelBtn.textContent = opts.cancelLabel || 'Huỷ';
    confirmPrevFocus = document.activeElement;
    m.hidden = false;
    syncModalBodyLock();
    setTimeout(() => { cancelBtn?.focus(); }, 10);
    return new Promise(resolve => { confirmResolve = resolve; });
  }

  function closePlaceModal() {
    const m = $('place-modal');
    if (!m || m.hidden) return false;
    m.hidden = true;
    activeModalPid = '';
    syncModalBodyLock();
    const prev = placeModalPrevFocus;
    placeModalPrevFocus = null;
    if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
      try { prev.focus(); } catch {}
    }
    return true;
  }
  function openPlaceModal(pid) {
    const p = pmap()[pid];
    const modal = $('place-modal'), box = $('pm-content');
    if (!p || !modal || !box) return;
    const wasHidden = modal.hidden;
    if (wasHidden) placeModalPrevFocus = document.activeElement;
    activeModalPid = pid;
    const gal = Array.isArray(p.gallery) && p.gallery.length ? p.gallery.filter(okUrl) : [];
    const hero = gal[0] || placeImg(p);
    const inPlan = new Map();
    DAYS.forEach((d, i) => planOf(d).stops.forEach((s, pi) => inPlan.set(s.id, { dk: d, num: i + 1, pi, w: s.w })));
    const planHit = inPlan.get(p.id);
    const priceLabel = p.p?.[1] ? k(p.p[0]) + (p.p[1] !== p.p[0] ? '–' + k(p.p[1]) : '') + '/người' : 'Miễn phí';
    const addrTxt = p.addr || p.gmaps || D.zones[p.zone] || 'Đà Lạt, Lâm Đồng';
    const H = homePoint();
    const distKm = (H && typeof p.lat === 'number') ? R.hav(H, p) : null;
    const estMin = distKm != null ? Math.max(5, Math.round((distKm * 1.45) / 28 * 60)) : null;
    const distLabel = distKm != null ? `~${distKm.toFixed(1)} km · ~${estMin} phút xe máy` : 'Xem Google Maps';
    const zoneLabel = `${D.zones[p.zone] || 'Đà Lạt'}${TRUST[p.trust] ? ' · ' + TRUST[p.trust] : ''}`;
    const v = votesFor(p.id);
    const myV = S.votes[me]?.v?.[p.id] || 0;
    const isFood = p.cat === 'an' || p.cat === 'nhau';
    const isCafe = p.cat === 'cafe';
    const isPlay = p.cat === 'may' || p.cat === 'checkin';

    const galHtml = gal.length > 1
      ? `<div class="pm-gallery">${gal.map((u, idx) => `<button type="button" class="pm-gbtn${idx === 0 ? ' on' : ''}" data-pmimg="${esc(u)}" data-pmidx="${idx + 1}" data-pmtot="${gal.length}" aria-label="Xem ảnh ${idx + 1}"><img src="${esc(u)}" alt="${esc(p.name)} ${idx + 1}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.__dlImgFb"></button>`).join('')}</div>`
      : '';

    let detailHtml = '';
    if (isFood) {
      const mList = p.menu || [];
      const items = mList.map(m => `<div class="pm-item"><span class="pm-item-n">${esc(m.n)}</span><span class="pm-price">${esc(m.p)}</span></div>`).join('');
      detailHtml = `<div class="pm-section" id="pm-menu">
      <div class="pm-sec-head"><h4 class="pm-sec-h">Menu &amp; Giá tham khảo</h4>${mList.length ? `<span class="pm-sec-cnt">${mList.length} món</span>` : ''}</div>
      <div class="pm-list">${items || '<span class="note">Chưa có danh sách món.</span>'}</div>
    </div>`;
    } else if (isCafe) {
      const mList = p.menu || [];
      const items = mList.map(m => `<div class="pm-item"><span class="pm-item-n">${esc(m.n)}</span><span class="pm-price">${esc(m.p)}</span></div>`).join('');
      detailHtml = `${p.view ? `<div class="pm-section pm-view-box" id="pm-view">
      <div class="pm-sec-head"><h4 class="pm-sec-h">View &amp; Không gian</h4></div>
      <p class="pm-note">${esc(p.view)}</p>
    </div>` : ''}
    <div class="pm-section" id="pm-menu">
      <div class="pm-sec-head"><h4 class="pm-sec-h">Giá nước &amp; Menu tham khảo</h4>${mList.length ? `<span class="pm-sec-cnt">${mList.length} món</span>` : ''}</div>
      <div class="pm-list">${items || '<span class="note">Đang cập nhật menu.</span>'}</div>
    </div>`;
    } else if (isPlay) {
      const tList = p.tickets || [];
      const items = tList.map(t => `<div class="pm-item"><span class="pm-item-n">${esc(t.n)}</span><span class="pm-price">${esc(t.p)}</span></div>`).join('');
      detailHtml = `<div class="pm-section" id="pm-tickets">
      <div class="pm-sec-head"><h4 class="pm-sec-h">Giá vé &amp; Chi phí tham khảo</h4>${tList.length ? `<span class="pm-sec-cnt">${tList.length} mục</span>` : ''}</div>
      <div class="pm-list">${items || '<span class="note">Miễn phí hoặc xem tại quầy.</span>'}</div>
    </div>`;
    }

    const footAction = planHit
      ? `<div class="pm-qadd has-plan"><button type="button" class="pri sm" data-gotoday="${esc(planHit.dk)}|${esc(p.id)}">Xem Ngày ${planHit.num} ↗</button><button type="button" class="sm btn-del" data-rm="${esc(planHit.dk)}|${planHit.pi}">Bỏ khỏi N${planHit.num}</button></div>`
      : `<div class="pm-qadd">${DAYS.map((d, i) => `<button type="button" class="sm" data-qadd="${esc(p.id)}|${d}">+ Ngày ${i + 1}</button>`).join('')}</div>`;

    box.innerHTML = `<div class="pm-hero">
      <img class="pm-hero-img" id="pm-hero-img" src="${esc(hero)}" alt="${esc(p.name)}" decoding="async" onerror="this.onerror=null;this.src=window.__dlImgFb">
      ${gal.length > 1 ? `<span class="pm-gcount" id="pm-gcount">1 / ${gal.length} ảnh</span>` : ''}
      <button type="button" class="pm-close" data-pmclose="1" aria-label="Đóng">×</button>
    </div>
    ${galHtml}
    <div class="pm-body">
      <div>
        <div class="pm-tags">
          <span class="tag cat-tag">${esc(CATS[p.cat] || 'Địa điểm')}</span>
          ${p.nightView ? '<span class="tag night-tag">View tối</span>' : ''}
          ${p.rain ? '<span class="tag rain-tag">Trong nhà</span>' : ''}
          ${p.trust === 3 ? '<span class="tag t3">Uy tín cao</span>' : ''}
          ${planHit ? `<span class="tag inplan">Ngày ${planHit.num}${R.WLABEL[planHit.w] ? ' · ' + esc(R.WLABEL[planHit.w]) : ''}</span>` : ''}
        </div>
        <h3 class="pm-title" id="pm-title" style="margin-top:6px">${esc(p.name)}</h3>
      </div>
      <div class="pm-info-grid" id="pm-loc">
        <div class="pm-info-cell">
          <span class="pm-info-lbl">${isPlay ? 'Chi phí / vé' : 'Giá TB/người'}</span>
          <span class="pm-info-val price">${esc(priceLabel)}</span>
        </div>
        <div class="pm-info-cell">
          <span class="pm-info-lbl">Giờ mở cửa</span>
          <span class="pm-info-val">${esc(p.open || 'Xem Maps')}</span>
        </div>
        <div class="pm-info-cell">
          <span class="pm-info-lbl">Cách chỗ ở</span>
          <span class="pm-info-val">${esc(distLabel)}</span>
        </div>
        <div class="pm-info-cell">
          <span class="pm-info-lbl">Khu vực</span>
          <span class="pm-info-val">${esc(zoneLabel)}</span>
        </div>
        <div class="pm-info-cell full">
          <span class="pm-info-lbl">Vị trí / Địa chỉ</span>
          <span class="pm-info-val">${esc(addrTxt)}</span>
        </div>
      </div>
      ${detailHtml}
      ${p.note ? `<div class="pm-section"><div class="pm-sec-head"><h4 class="pm-sec-h">Ghi chú &amp; Kinh nghiệm</h4></div><p class="pm-note">${esc(p.note)}</p></div>` : ''}
      <div class="pm-vote-bar">
        <button type="button" class="sm up${myV === 1 ? ' on' : ''}" data-vote="${esc(p.id)}|1" aria-label="Thích">Thích</button>
        <span class="net">${v.net > 0 ? '+' : ''}${v.net}</span>
        <button type="button" class="sm down${myV === -1 ? ' on' : ''}" data-vote="${esc(p.id)}|-1" aria-label="Không thích">Bỏ</button>
        <span class="voters">${v.up.length ? 'Thích: ' + v.up.map(i => esc(mname(i))).join(', ') : (v.down.length ? '' : 'Chưa có bình chọn')}${v.down.length ? (v.up.length ? ' · ' : '') + 'Bỏ: ' + v.down.map(i => esc(mname(i))).join(', ') : ''}</span>
      </div>
      <div class="pm-foot">
        <a class="btn sm maps-btn" target="_blank" rel="noopener noreferrer" href="${esc(gmPlace(p))}">${ICO_PIN}<span>Mở Google Maps</span></a>
        ${footAction}
      </div>
    </div>`;

    modal.hidden = false;
    syncModalBodyLock();
    if (wasHidden) setTimeout(() => box.querySelector('.pm-close')?.focus(), 10);
  }

  function homePoint() {
    const h = S.cfg?.home;
    if (h && typeof h.lat === 'number' && typeof h.lng === 'number') {
      return { id: 'home', name: String(h.name || 'Home chính (ẩn vị trí)'), lat: h.lat, lng: h.lng, temp: false, masked: Boolean(h.masked), radiusM: Number(h.radiusM) || 280 };
    }
    return { id: 'home', name: D.center.name || 'Home chính (khu trung tâm · ẩn vị trí)', lat: D.center.lat, lng: D.center.lng, temp: false, masked: true, radiusM: Number(D.center.radiusM) || 280 };
  }

  // ---------- ngày đi (chốt cứng: tối 11/1 đi, sáng 12 tới, 14 tối về) ----------
  const TRIP_DATES = ['2027-01-12', '2027-01-13', '2027-01-14'];
  const dayDate = i => TRIP_DATES[i] || '';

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
    const stops = pl.stops.map(s => P[s.id] ? { ...P[s.id], w: effW(s, dk), key: s.id, at: s.at, stay: s.stay } : null).filter(Boolean);
    // Start và End đều là Phòng / Chỗ ở để tạo vòng khép kín
    const startPt = H;
    const pts = [startPt, ...stops, H];
    const M = await R.matrix(pts);
    const best = R.solve(stops, M, pl.startT ?? 360, pl.startT == null, pts.length - 1, pts);
    const seq = [startPt, ...best.order.map(i => stops[i]), H];
    const legs = await Promise.all(seq.slice(0, -1).map((a, i) => R.leg(a, seq[i + 1])));
    const res = { pl, stops, M, best, seq, legs, startPt, H, est: M.est || legs.some(l => l.est) };
    dayCache[dk] = { sig, res };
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
    const osmTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      bounds: dalatBounds,
      referrerPolicy: 'strict-origin-when-cross-origin',
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    let tileErrs = 0, tileSwitched = false;
    osmTiles.on('tileerror', () => {
      tileErrs++;
      if (!tileSwitched && tileErrs >= 3) {
        tileSwitched = true;
        osmTiles.setUrl('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}');
      }
    });
    layer = L.layerGroup().addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);
    const FitCtrl = L.Control.extend({
      options: { position: 'topright' },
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
      return { mi, wrap, pt, prio, isActive, isHome };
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
      const meta = p.masked
        ? `Khu vực gần đúng (~${p.radiusM || 280}m) · Đã ẩn vị trí &amp; tên chỗ ở chính xác`
        : 'Điểm xuất phát &amp; về phòng';
      return `<div class="map-pop"><h5>${esc(p.name)}</h5><div class="mp-meta">${meta}</div><div class="map-pop-acts"><a target="_blank" rel="noopener noreferrer" href="${esc(gmPlace(p))}">Khu trung tâm</a></div></div>`;
    }
    if (opts.isSubHome) {
      return `<div class="map-pop"><h5>${esc(p.name)}</h5><div class="mp-meta">${esc(p.addr || '')}<br>11/1 (12h–24h): Xào Bò (Thạch) &amp; Trunk check-in &amp; thuê xe · ~3h sáng 12/1 hội quân sang Home chính.</div><div class="map-pop-acts"><a target="_blank" rel="noopener noreferrer" href="${esc(okUrl(p.link) ? p.link : gmPlace(p))}">Mở Google Maps</a></div></div>`;
    }
    const priceTxt = p.p?.[1] ? k(avgP(p)) : 'Miễn phí';
    const timeTxt = opts.arr != null ? `${R.fmtTime(opts.arr)} · ` : '';
    return `<div class="map-pop">
    <div class="map-pop-top">${imgTag(p, 'pop-thumb', 44)}<div><h5>${esc(p.name)}</h5><div class="mp-meta">${timeTxt}${priceTxt} · Mở: ${esc(p.open || 'Xem Maps')}${p.approx ? ' · gần đúng' : ''}</div></div></div>
    <div class="map-pop-acts">
      <button type="button" data-detail="${esc(p.id)}">Chi tiết</button>
      <button type="button" class="pri" data-mapswap="${esc(opts.dk)}|${opts.pi}|${esc(p.id)}">Thay thế</button>
      <a target="_blank" rel="noopener noreferrer" href="${esc(gmPlace(p))}">Maps</a>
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
    if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (curRes && playTrack) {
      const seg = playTrack.segs.find(sg => sg.kind === 'stay' && sg.stopIdx === stopIdx);
      if (seg) {
        stopSim(false);
        applyPlayAtV(seg.v0, { scrollTimeline: false, openTip: false, panIfOutside: false });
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
    return { tStart, tEnd, totalV: Math.max(0.1, vCursor), segs };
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
        if ($('sim-now')) $('sim-now').textContent = 'Bấm ▶ để chạy mô phỏng lộ trình';
      }
    }
  }

  function applyPlayAtV(v, opts = {}) {
    if (!playTrack || !map) return;
    const { scrollTimeline = false, openTip = false, panIfOutside = false } = opts;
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
      progressLine = L.polyline(trail, { color: '#d95f18', weight: 5, opacity: 0.95, lineJoin: 'round' }).addTo(layer);
    } else {
      progressLine.setLatLngs(trail);
    }
    if (!runner) {
      runner = L.marker([lat, lng], {
        icon: L.divIcon({ className: '', html: '<div class="runner"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }),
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
          if (scrollTimeline) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
          if (scrollTimeline) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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
      map.panTo([lat, lng], { animate: true, duration: 0.4 });
    }
  }

  function playLoop(ts) {
    if (!simPlaying || !playTrack) return;
    if (!simLastTs) simLastTs = ts;
    const dtSec = Math.min(0.1, (ts - simLastTs) / 1000);
    simLastTs = ts;
    const nextV = simV + dtSec * simSpeed;
    if (nextV >= playTrack.totalV) {
      applyPlayAtV(playTrack.totalV, { scrollTimeline: true, openTip: false, panIfOutside: true });
      stopSim(false);
      if ($('sim-now')) $('sim-now').textContent = 'Đã kết thúc lộ trình trong ngày';
      return;
    }
    applyPlayAtV(nextV, { scrollTimeline: true, openTip: true, panIfOutside: true });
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

  const MAP_FIT_OPTS = { paddingTopLeft: [34, 34], paddingBottomRight: [56, 30] };

  let mapResizeTimer = 0;
  window.addEventListener('resize', () => {
    if (!map || !$('lo-trinh')?.classList.contains('on') || $('mapcol')?.classList.contains('collapsed')) return;
    clearTimeout(mapResizeTimer);
    mapResizeTimer = setTimeout(() => refitMapView(false), 120);
  }, { passive: true });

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
      if (pts.length) map.fitBounds(pts, { ...MAP_FIT_OPTS, maxZoom: 15 });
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
        col.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    applyPlayAtV(simV, { scrollTimeline: true, openTip: true, panIfOutside: true });
    simRaf = requestAnimationFrame(playLoop);
  }

  const isRouteBuilt = dk => !!routeBuilt[dk];

  function sessionOfWindow(w, atMin) {
    if (typeof atMin === 'number' && atMin >= 0) return sessionOf(atMin);
    if (w === 'dawn' || w === 'early' || w === 'breakfast') return 'morn';
    if (w === 'dinner' || w === 'night') return 'eve';
    return 'aft';
  }

  function orderedRawStops(dk) {
    const H = homePoint(), P = pmap(), pl = planOf(dk);
    const rawStops = pl.stops.map((s, pi) => P[s.id] ? { s, st: P[s.id], p: P[s.id], pi } : null).filter(Boolean);
    const bySess = { morn: [], aft: [], eve: [] };
    rawStops.forEach(item => bySess[sessionOfWindow(item.s.w, item.s.at)].push(item));
    let chainAnchor = H, seqCounter = 0;
    const flat = [];
    for (const sk of ['morn', 'aft', 'eve']) {
      let arr = bySess[sk];
      if (sk === 'morn' && arr.length > 1) {
        const dawnIdx = arr.findIndex(x => x.s.w === 'dawn' || x.s.w === 'early');
        if (dawnIdx >= 0) {
          const first = arr[dawnIdx];
          const rest = arr.filter((_, i) => i !== dawnIdx);
          arr = [first, ...R.chainByProximity(first.st, rest, x => x.st)];
        } else {
          arr = R.chainByProximity(chainAnchor, arr, x => x.st);
        }
      } else {
        arr = R.chainByProximity(chainAnchor, arr, x => x.st);
      }
      bySess[sk] = arr.map(x => {
        const item = { ...x, idx: seqCounter++, sk };
        flat.push(item);
        return item;
      });
      if (arr.length) chainAnchor = arr[arr.length - 1].st;
    }
    return { bySess, flat };
  }

  function drawPinsOnly(dk) {
    ensureMap(); if (!map) return;
    layer.clearLayers();
    progressLine = null;
    runner = null;
    playTrack = null;
    stopSim(false);
    mapMarkers = [];
    const H = homePoint();
    const raw = orderedRawStops(dk).flat;
    const bounds = [];

    const hm = L.marker([H.lat, H.lng], {
      icon: pin('H', 'h', H.masked ? 'Home chính' : H.name),
      zIndexOffset: 500
    });
    hm.bindPopup(popupHtml(H, { isHome: true }), { offset: [0, -14], maxWidth: 260 });
    hm.addTo(layer);
    if (H.masked) {
      L.circle([H.lat, H.lng], {
        radius: H.radiusM || 280,
        color: '#1e4d3b',
        weight: 1.5,
        dashArray: '5 5',
        fillColor: '#1e4d3b',
        fillOpacity: 0.09,
        interactive: false
      }).addTo(layer);
    }
    mapMarkers.push(hm);
    bounds.push([H.lat, H.lng]);

    if (dk === 'd1' && D.homeSub && typeof D.homeSub.lat === 'number') {
      const sh = L.marker([D.homeSub.lat, D.homeSub.lng], {
        icon: pin('P', 'h-sub', "Home phụ · L'amie"),
        zIndexOffset: 480
      });
      sh.bindPopup(popupHtml(D.homeSub, { isSubHome: true }), { offset: [0, -14], maxWidth: 270 });
      sh.addTo(layer);
      bounds.push([D.homeSub.lat, D.homeSub.lng]);
    }

    raw.forEach(({ s, p, pi, sk }, idx) => {
      const m = L.marker([p.lat, p.lng], {
        icon: pin(String(idx + 1), `${sk} ${p.approx ? 'ap' : ''}`, p.name),
        zIndexOffset: idx === hlIdx ? 900 : 100
      });
      m.bindPopup(popupHtml(p, { dk, pi }), { offset: [0, -14], maxWidth: 250 });
      m.on('click', () => onMarkerSelect(idx));
      m.addTo(layer);
      mapMarkers.push(m);
      bounds.push([p.lat, p.lng]);
    });

    if (bounds.length) map.fitBounds(bounds, { ...MAP_FIT_OPTS, maxZoom: 15 });
    requestAnimationFrame(syncMapLabelDensity);
    updateSimStep(hlIdx);
    if ($('sim-scrub')) $('sim-scrub').value = '0';
    if ($('sim-clock')) $('sim-clock').textContent = `${raw.length} điểm`;
    if ($('sim-now')) $('sim-now').textContent = raw.length
      ? 'Chọn ghim trên bản đồ hoặc bấm Tạo đường đi'
      : 'Chưa có địa điểm — bấm + Thêm';
  }

  async function buildRouteNow() {
    const pairs = [
      [$('b-build-route'), $('build-route-lbl')],
      [$('b-build-route-mob'), $('build-route-mob-lbl')]
    ].filter(([b]) => b);
    pairs.forEach(([b, l]) => { b.disabled = true; (l || b).textContent = 'Đang tính…'; });
    routeBuilt[curDay] = true;
    delete dayCache[curDay];
    if ($('mapcol')?.classList.contains('collapsed')) setMapOpen(true, { scroll: true });
    else if (window.innerWidth <= 960) $('mapcol')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      L.polyline(l.coords, { color: '#24543e', weight: 4, opacity: 0.42 }).addTo(layer);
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
      const lbl = first ? (res.H.masked ? 'Home chính' : res.H.name) : p.name;
      const cls = first ? 'h' : `${sk} ${p.approx ? 'ap' : ''} ${isHl ? 'active' : ''}`;
      const m = L.marker([p.lat, p.lng], {
        icon: pin(first ? 'H' : String(i), cls, lbl),
        zIndexOffset: isHl ? 950 : first ? 500 : 100
      });
      if (first) {
        m.bindPopup(popupHtml(res.H, { isHome: true }), { offset: [0, -14], maxWidth: 260 });
        if (res.H.masked) {
          L.circle([res.H.lat, res.H.lng], {
            radius: res.H.radiusM || 280,
            color: '#1e4d3b',
            weight: 1.5,
            dashArray: '5 5',
            fillColor: '#1e4d3b',
            fillOpacity: 0.09,
            interactive: false
          }).addTo(layer);
        }
      } else {
        m.bindPopup(popupHtml(p, { dk: curDay, pi, arr: sc?.arr }), { offset: [0, -14], maxWidth: 250 });
        m.on('click', () => onMarkerSelect(i - 1));
      }
      m.addTo(layer);
      mapMarkers.push(m);
    });
    if (curDay === 'd1' && D.homeSub && typeof D.homeSub.lat === 'number') {
      const sh = L.marker([D.homeSub.lat, D.homeSub.lng], {
        icon: pin('P', 'h-sub', "Home phụ · L'amie"),
        zIndexOffset: 480
      });
      sh.bindPopup(popupHtml(D.homeSub, { isSubHome: true }), { offset: [0, -14], maxWidth: 270 });
      sh.addTo(layer);
      b.push([D.homeSub.lat, D.homeSub.lng]);
    }
    if (b.length) map.fitBounds(b, MAP_FIT_OPTS);
    requestAnimationFrame(syncMapLabelDensity);
    updateSimStep(hlIdx);
    playTrack = buildPlayTrack(res);
    simV = 0;
    lastPlayKey = '';
    if ($('sim-scrub')) $('sim-scrub').value = '0';
    if ($('sim-clock')) $('sim-clock').textContent = R.fmtTime(playTrack.tStart);
    if ($('sim-now')) $('sim-now').textContent = 'Bấm ▶ để chạy mô phỏng lộ trình';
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
        map.panTo(m.getLatLng(), { animate: true, duration: 0.4 });
        m.openPopup();
      }
      return;
    }
    const seg = playTrack.segs.find(sg => sg.kind === 'stay' && sg.stopIdx === idx);
    if (!seg) return;
    stopSim(false);
    applyPlayAtV(seg.v0, { scrollTimeline: false, openTip: true, panIfOutside: false });
    const p = curRes.seq[idx + 1];
    if (map && p) {
      map.invalidateSize();
      map.panTo([p.lat, p.lng], { animate: true, duration: 0.4 });
    }
  }

  function seekToStop(idx) {
    const wasCollapsed = $('mapcol')?.classList.contains('collapsed');
    if (wasCollapsed) {
      setMapOpen(true, { scroll: true });
      setTimeout(() => focusStopOnMap(idx), 180);
      return;
    }
    if (window.innerWidth <= 960) {
      $('mapcol')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      meMarker = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="meDot"></div>', iconSize: [14, 14], iconAnchor: [7, 7] }) }).addTo(map);
      map.setView(ll, 15); toast('Đã xác định vị trí của bạn', 'ok');
    }, () => banner('Không lấy được vị trí. Cho phép trang này dùng định vị trong trình duyệt.'), { enableHighAccuracy: true, timeout: 10000 });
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

  const WX_DATES = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15'];
  const WX_DAY_KEY = { '2027-01-12': 'd1', '2027-01-13': 'd2', '2027-01-14': 'd3' };
  const WX_DAY_NOTE = {
    '2027-01-11': '11/1 · 2 người lên trước (Xào Bò & Trunk)',
    '2027-01-12': '12/1 · Ngày 1 đầy đủ',
    '2027-01-13': '13/1 · Ngày 2 đầy đủ',
    '2027-01-14': '14/1 · Ngày 3 · tối sang nhà Thạch Xào Bò',
    '2027-01-15': '15/1 · tối Đà Lạt → Sài Gòn về'
  };
  const isValidTripWx = d =>
    Boolean(d && d.daily && Array.isArray(d.daily.time) &&
      d.daily.time.length === WX_DATES.length &&
      WX_DATES.every((dt, i) => d.daily.time[i] === dt));

  let wxLastFetch = 0;
  async function loadWeather(forceRefresh = false) {
    const cached = lsGet('dl27-wx', null);
    if (!wxData && cached && isValidTripWx(cached.data)) {
      wxData = cached.data;
      renderWeather();
    } else if (cached && cached.data && !isValidTripWx(cached.data)) {
      lsSet('dl27-wx', null);
    }
    let ok = false;
    try {
      const apiUrl = `/api/weather${forceRefresh ? '?refresh=1' : ''}`;
      let r = await fetchWithTimeout(apiUrl, forceRefresh ? { cache: 'no-store' } : {}, 7000);
      if (r.status === 404) {
        r = await fetchWithTimeout('https://api.open-meteo.com/v1/forecast?latitude=11.9404&longitude=108.4583&current=temperature_2m,relative_humidity_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&start_date=2027-01-11&end_date=2027-01-15', { cache: 'no-store' }, 7000);
      }
      if (!r.ok) throw new Error('wx');
      const j = await r.json();
      if (!isValidTripWx(j)) throw new Error('wx-dates');
      wxLastFetch = Date.now();
      setServiceState('weather', 'synced');
      wxData = j;
      lsSet('dl27-wx', { ts: wxLastFetch, data: j });
      ok = true;
    } catch {
      setServiceState('weather', (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'err');
      if (wxData && !isValidTripWx(wxData)) wxData = null;
    }
    renderWeather();
    return ok;
  }
  setInterval(() => {
    if (!document.hidden && (typeof navigator === 'undefined' || navigator.onLine !== false)) loadWeather(true);
  }, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (!isValidTripWx(wxData) || Date.now() - wxLastFetch > 3 * 60 * 1000) loadWeather(true);
    if (authed && Store.mode === 'cloud' && Date.now() - lastSyncAt > 2 * 60 * 1000) {
      syncAllData({ force: false, silent: true });
    }
  });
  window.addEventListener('offline', () => {
    setSyncStatus('local', '');
    setServiceState('supabase', 'offline');
    setServiceState('weather', 'offline');
  });
  window.addEventListener('online', () => {
    if (authed && passcode) syncAllData({ force: true, silent: true });
    else loadWeather(true);
  });

  function renderWeather() {
    const el = $('weather-strip');
    if (!el) return;
    const P = pmap();
    const di = DAYS.indexOf(curDay);
    const dayIdx = di + 1;
    const selDate = dayDate(di);
    const outdoorCnt = planOf(curDay).stops.filter(s => isOutdoorPlace(P[s.id])).length;
    const rainBtn = `<button type="button" id="b-rain-plan" class="sm wx-rain-btn${rainPlanMode ? ' on' : ''}" aria-pressed="${rainPlanMode ? 'true' : 'false'}">${ICO_RAIN}<span class="wx-rain-full">${rainPlanMode ? 'Tắt mưa' : 'Tránh mưa'}</span><span class="wx-rain-short">${rainPlanMode ? 'Tắt mưa' : 'Mưa'}</span></button>`;
    const rainBanner = (show) => show ? `<div class="wx-alert">
      <span>${outdoorCnt ? `Ngày ${dayIdx} có <b>${outdoorCnt} điểm ngoài trời</b> — bấm <b>Đổi ⇄</b> sang quán trong nhà.` : `Ngày ${dayIdx} không có điểm ngoài trời.`}</span>
      <div class="wx-alert-acts">
        <button type="button" class="sm" data-gorain="1">Quán trong nhà</button>
        <button type="button" class="sm pri" data-applytpl="food">Mẫu tránh mưa</button>
      </div>
    </div>` : '';

    if (!isValidTripWx(wxData)) {
      el.className = 'wx-strip' + (rainPlanMode ? ' warn' : '');
      el.innerHTML = `<div class="wx-head"><div class="wx-now"><span class="wx-ico">${ICO_CLOUD}</span><span class="wx-desc">Đà Lạt 11–15/01</span><span class="wx-meta">Đang tải…</span></div><div class="wx-head-r">${rainBtn}</div></div>${rainBanner(rainPlanMode)}`;
      return;
    }
    const daily = wxData.daily;
    const selIdx = Math.max(0, daily.time.indexOf(selDate));
    const selMin = Math.round(daily.temperature_2m_min?.[selIdx] ?? 0);
    const selMax = Math.round(daily.temperature_2m_max?.[selIdx] ?? 0);
    const selCode = Number(daily.weather_code?.[selIdx] ?? 0);
    const selPop = Math.round(Number(daily.precipitation_probability_max?.[selIdx] ?? 0));
    const highRain = isRainCode(selCode) || selPop >= 60;
    const expanded = wxOpen || rainPlanMode || highRain;

    const chips = daily.time.map((dt, idx) => {
      const minT = Math.round(daily.temperature_2m_min?.[idx] ?? 0);
      const maxT = Math.round(daily.temperature_2m_max?.[idx] ?? 0);
      const code = Number(daily.weather_code?.[idx] ?? 0);
      const pop = Math.round(Number(daily.precipitation_probability_max?.[idx] ?? 0));
      const label = dlabel(dt).slice(3);
      const dk = WX_DAY_KEY[dt] || '';
      const active = dt === selDate;
      const wet = isRainCode(code) || pop >= 50;
      const tip = `${WX_DAY_NOTE[dt] || label}: ${wmoText(code)} · ${minT}–${maxT}°C · mưa ${pop}%`;
      const cls = `wx-chip${active ? ' on' : ''}${wet ? ' wx-rain' : ''}`;
      if (dk) {
        return `<button type="button" class="${cls} wx-chip-btn" data-day="${dk}" title="${esc(tip)}" aria-label="${esc(tip)}"><b>${esc(label)}</b><span>${minT}–${maxT}°</span></button>`;
      }
      return `<span class="${cls}" title="${esc(tip)}"><b>${esc(label)}</b><span>${minT}–${maxT}°</span></span>`;
    }).join('');

    const selLabel = selDate ? dlabel(selDate).slice(3) : '11–15/1';
    el.className = 'wx-strip' + ((highRain || rainPlanMode) ? ' warn' : '') + (expanded ? ' is-open' : '');
    el.innerHTML = `
    <div class="wx-head">
      <div class="wx-now" title="${esc(WX_DAY_NOTE[selDate] || '')}">
        <span class="wx-ico">${(highRain || rainPlanMode) ? ICO_RAIN : ICO_CLOUD}</span>
        <span class="wx-temp">${selMin}–${selMax}°C</span>
        <span class="wx-desc">${esc(selLabel)} · ${esc(wmoText(selCode))}</span>
        <span class="wx-meta">Mưa ${selPop}%</span>
      </div>
      <div class="wx-head-r">
        ${rainBtn}
        <button type="button" class="sm wx-toggle-btn" data-wxtoggle="1" aria-expanded="${expanded ? 'true' : 'false'}">${expanded ? 'Thu gọn ▴' : '5 ngày ▾'}</button>
      </div>
    </div>
    <div class="wx-more"${expanded ? '' : ' hidden'}>
      <div class="wx-days">${chips}</div>
      ${rainBanner(rainPlanMode || highRain)}
    </div>`;
  }

  // ---------- gợi ý Plan B / Plan C ----------
  const SIMILAR_CAT = {
    may: ['cafe', 'checkin'],
    cafe: ['checkin', 'an'],
    an: ['nhau', 'cafe'],
    nhau: ['an', 'cafe'],
    checkin: ['cafe', 'an']
  };

  // 20 Mẫu lịch trình 3N2Đ đa dạng khung giờ & địa điểm (mỗi điểm chính kèm Plan phụ X dùng ID thật)
  const TPL_CATS = [
    { id: 'all', label: 'Tất cả' },
    { id: 'early', label: 'Săn mây sớm' },
    { id: 'chill', label: 'Chill / Ngủ nướng' },
    { id: 'cafe', label: 'Cà phê & View' },
    { id: 'food', label: 'Food & Nhậu' },
    { id: 'rain', label: 'Tránh mưa / Nhẹ' }
  ];
  let tplCat = 'all', tplQ = '';

  const TRIP_TEMPLATES = [
    {
      id: 'classic', cat: 'early', rhythm: '04:00 – 21:30', badge: 'Tiêu chuẩn',
      name: 'Mẫu 1 · Tiêu chuẩn Đà Lạt (Gọn gần phố)',
      desc: 'Săn mây Hòn Bồ · Tuyền Lâm – Thiền viện · Ga Đà Lạt · Rừng thông gần trung tâm (≤ 7 km), tối 2 điểm (Ăn + View tối).',
      days: {
        d1: {
          label: 'Ngày 1 · Hòn Bồ – Nướng Cu Đức – Cà phê Tùng', startT: 240, stops: [
            { id: 'may-honbo', alt: 'may-binhminhoi', w: 'dawn' },
            { id: 'ci-linhphuoc', alt: 'ci-xomleo', w: 'day' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day' },
            { id: 'an-banhcanle', alt: 'an-banhcancaybo', w: 'breakfast' },
            { id: 'nh-cuduc', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-tung', alt: 'cf-gocctung', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Tuyền Lâm – Lẩu dê – Góc của Tùng', startT: 480, stops: [
            { id: 'an-banhcanh', alt: 'an-banhuotthao', w: 'breakfast' },
            { id: 'ci-robin', alt: 'ci-dinh3', w: 'day' },
            { id: 'ci-datanla', alt: 'ci-duongham', w: 'day' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'nh-laude', alt: 'nh-oc33', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Ga Đà Lạt – In The Forest – Thông Ơi', startT: 480, stops: [
            { id: 'an-xiumaihd', alt: 'an-banhminga', w: 'breakfast' },
            { id: 'ci-gadalat', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'cf-intheforest', alt: 'cf-laviet', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'nh-laubobatoa', alt: 'nh-laumuc', w: 'dinner' },
            { id: 'cf-thongoi', alt: 'cf-horizonview', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'chill', cat: 'cafe', rhythm: '04:30 – 22:00', badge: 'Chill & View',
      name: 'Mẫu 2 · Cà phê View Đồi & View Tối',
      desc: 'Quán đẹp gần phố không đi xa, săn mây & thung lũng đèn buổi tối (Lời Của Gió, Mây Lang Thang, Góc của Tùng).',
      days: {
        d1: {
          label: 'Ngày 1 · Bình Minh Ơi – Ba Toa – Ô Cửa Mùa Đông', startT: 270, stops: [
            { id: 'may-binhminhoi', alt: 'may-xuongrong', w: 'dawn' },
            { id: 'cf-cheoveooo', alt: 'cf-tuimoto', w: 'day' },
            { id: 'ci-gadalat', alt: 'ci-vuonhoa', w: 'day' },
            { id: 'an-banhcan', alt: 'an-banhcanle', w: 'breakfast' },
            { id: 'nh-laubobatoa', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-ocuamuadong', alt: 'cf-loicuagio', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Thiên Phúc Đức – Lẩu bò – Mây Lang Thang', startT: 330, stops: [
            { id: 'may-thienphucduc', alt: 'may-daphu', w: 'early' },
            { id: 'an-bunbocong', alt: 'an-phohieu', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-still', w: 'day' },
            { id: 'nh-laubohanh', alt: 'nh-cuduc', w: 'dinner' },
            { id: 'cf-maylangthang', alt: 'cf-changvang', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Đợi Một Người – Chợ đêm – Góc của Tùng', startT: 480, stops: [
            { id: 'an-banhuot', alt: 'an-banhuotlong', w: 'breakfast' },
            { id: 'cf-doimotnguoi', alt: 'cf-intheforest', w: 'day' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'nh-chodem', alt: 'an-dungbeo', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-thongoi', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'food', cat: 'rain', rhythm: '04:00 – 22:00', badge: 'Tránh mưa',
      name: 'Mẫu 3 · Food Tour & Cà phê Ấm (Trong nhà)',
      desc: 'Quán ăn lâu năm & cà phê gỗ ấm cúng trung tâm, hợp ngày mưa lạnh.',
      days: {
        d1: {
          label: 'Ngày 1 · Săn mây gần – Lẩu bò Hạnh – Woodstock', startT: 240, stops: [
            { id: 'may-xuongrong', alt: 'may-honbo', w: 'dawn' },
            { id: 'an-xiumai', alt: 'an-bunrieucolan', w: 'breakfast' },
            { id: 'cf-still', alt: 'cf-ancafe', w: 'day' },
            { id: 'ci-lamvien', alt: 'ci-hxh', w: 'day' },
            { id: 'nh-laubohanh', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'cf-cobong', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Food Tour – Ốc 33 – Kem Phụng', startT: 450, stops: [
            { id: 'an-banhuotlong', alt: 'an-banhcanthuy', w: 'breakfast' },
            { id: 'cf-tung', alt: 'cf-meli', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhcanh', w: 'lunch' },
            { id: 'nh-oc33', alt: 'nh-oc1c', w: 'dinner' },
            { id: 'an-kemphung', alt: 'an-kembo', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Phở Hiếu – Quán Xưa – Woodstock', startT: 450, stops: [
            { id: 'an-phohieu', alt: 'an-phobang', w: 'breakfast' },
            { id: 'ci-nhathoconga', alt: 'ci-dinh3', w: 'day' },
            { id: 'cf-ancafe', alt: 'cf-laviet', w: 'day' },
            { id: 'nh-quanxua', alt: 'nh-laubobatoa', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'cf-ocuamuadong', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'cloud-hunt', cat: 'early', rhythm: '04:00 – 21:30', badge: 'Full săn mây',
      name: 'Mẫu 4 · Thợ Săn Mây Gần Phố (3 bình minh)',
      desc: 'Trọn 3 đồi săn mây gần trung tâm (Hòn Bồ, Đa Phú, Thiên Phúc Đức — ≤ 7 km) và tối ngắm thung lũng đèn.',
      days: {
        d1: {
          label: 'Ngày 1 · Hòn Bồ – Linh Phước – Lời Của Gió', startT: 240, stops: [
            { id: 'may-honbo', alt: 'may-binhminhoi', w: 'dawn' },
            { id: 'ci-linhphuoc', alt: 'ci-xomleo', w: 'day' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day' },
            { id: 'an-banhcan', alt: 'an-xiumai', w: 'breakfast' },
            { id: 'nh-tiemnuongxomleo', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-thunglungden', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Đồi Đa Phú – Still – Kong Coffee', startT: 270, stops: [
            { id: 'may-daphu', alt: 'may-xuongrong', w: 'early' },
            { id: 'an-banhuot', alt: 'an-banhcanh', w: 'breakfast' },
            { id: 'cf-still', alt: 'cf-ancafe', w: 'day' },
            { id: 'ci-gadalat', alt: 'ci-chuatau', w: 'day' },
            { id: 'nh-laude', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-kong', alt: 'cf-maylangthang', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Thiên Phúc Đức – Là Việt – Góc của Tùng', startT: 270, stops: [
            { id: 'may-thienphucduc', alt: 'may-binhminhoi', w: 'early' },
            { id: 'an-bunbocong', alt: 'an-phobang', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-ancafe', w: 'day' },
            { id: 'nh-fungichingu', alt: 'nh-chodem', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-thongoi', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'late-riser', cat: 'chill', rhythm: '08:30 – 22:00', badge: 'Ngủ nướng',
      name: 'Mẫu 5 · Ngủ Nướng Thong Thả (Dậy 8h30)',
      desc: 'Không dậy sớm săn mây, ưu tiên ăn ngon, cà phê chill & mỗi tối 1 bữa ăn + 1 quán view tối.',
      days: {
        d1: {
          label: 'Ngày 1 · Sáng muộn – Chợ đêm – Góc của Tùng', startT: 510, stops: [
            { id: 'an-banhcanh', alt: 'an-bunrieucolan', w: 'breakfast' },
            { id: 'cf-ancafe', alt: 'cf-tung', w: 'day' },
            { id: 'ci-hxh', alt: 'ci-vuonhoa', w: 'day' },
            { id: 'nh-chodem', alt: 'nh-fungichingu', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Tuyền Lâm – Nướng – Ô Cửa Mùa Đông', startT: 510, stops: [
            { id: 'an-phobang', alt: 'an-banhuotthao', w: 'breakfast' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'cf-doimotnguoi', alt: 'cf-lululola', w: 'day' },
            { id: 'nh-cuduc', alt: 'nh-laumuc', w: 'dinner' },
            { id: 'cf-ocuamuadong', alt: 'cf-cobong', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Ga Đà Lạt – Lẩu bò Hạnh – Woodstock', startT: 540, stops: [
            { id: 'an-banhcancaybo', alt: 'an-xiumaihd', w: 'breakfast' },
            { id: 'ci-gadalat', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'cf-still', alt: 'cf-meli', w: 'day' },
            { id: 'nh-laubohanh', alt: 'nh-quanxua', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'an-dungbeo', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'sunset-chaser', cat: 'cafe', rhythm: '07:00 – 22:00', badge: 'Hoàng hôn & Đèn',
      name: 'Mẫu 6 · Hoàng Hôn & Thung Lũng Đèn 3 Tối',
      desc: 'Ngắm hoàng hôn ở Xóm Lèo, Góc của Tùng, Chạng Vạng rồi nối thẳng sang cà phê view đèn tối.',
      days: {
        d1: {
          label: 'Ngày 1 · Trại Mát – Thung Lũng Đèn', startT: 420, stops: [
            { id: 'an-xiumai', alt: 'an-banhcanle', w: 'breakfast' },
            { id: 'ci-linhphuoc', alt: 'ci-chuatau', w: 'day' },
            { id: 'cf-chiecla', alt: 'ci-xomleo', w: 'sunset' },
            { id: 'nh-tiemnuongxomleo', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-thunglungden', alt: 'cf-loicuagio', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Tuyền Lâm – Góc của Tùng – Lẩu bò', startT: 450, stops: [
            { id: 'an-banhcanh', alt: 'an-banhcan', w: 'breakfast' },
            { id: 'ci-robin', alt: 'ci-tuyenlam', w: 'day' },
            { id: 'cf-intheforest', alt: 'cf-lululola', w: 'day' },
            { id: 'cf-gocctung', alt: 'cf-horizonview', w: 'sunset' },
            { id: 'nh-laubobatoa', alt: 'nh-laumuc', w: 'dinner' },
            { id: 'cf-ocuamuadong', alt: 'an-kemphung', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Chạng Vạng – Chợ đêm – Thông Ơi', startT: 450, stops: [
            { id: 'an-banhuot', alt: 'an-bunbocong', w: 'breakfast' },
            { id: 'ci-dinh3', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'cf-changvang', alt: 'cf-cheoveooo', w: 'sunset' },
            { id: 'nh-chodem', alt: 'nh-fungichingu', w: 'dinner' },
            { id: 'cf-thongoi', alt: 'cf-lululola', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'east-deep', cat: 'early', rhythm: '04:00 – 21:30', badge: 'Trục Đông',
      name: 'Mẫu 7 · Trục Đông Gần: Hòn Bồ – Trại Mát – Xóm Lèo',
      desc: 'Gọn gàng cung phía Đông gần phố (≤ 7 km): Hòn Bồ, Linh Phước, Túi Mơ To, Nướng & Lời Của Gió.',
      days: {
        d1: {
          label: 'Ngày 1 · Hòn Bồ – Linh Phước – Lời Của Gió', startT: 240, stops: [
            { id: 'may-honbo', alt: 'may-binhminhoi', w: 'dawn' },
            { id: 'ci-linhphuoc', alt: 'ci-xomleo', w: 'day' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day' },
            { id: 'nh-tiemnuongxomleo', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-thunglungden', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Chùa Tàu – Trung tâm – Kong Coffee', startT: 450, stops: [
            { id: 'an-banhcanle', alt: 'an-xiumai', w: 'breakfast' },
            { id: 'ci-chuatau', alt: 'ci-gadalat', w: 'day' },
            { id: 'cf-still', alt: 'cf-tung', w: 'day' },
            { id: 'nh-oc33', alt: 'nh-oc1c', w: 'dinner' },
            { id: 'cf-kong', alt: 'cf-cobong', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Nam nhẹ nhàng – Lululola tối', startT: 480, stops: [
            { id: 'an-banhuotlong', alt: 'an-phohieu', w: 'breakfast' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'nh-laude', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-lululola', alt: 'cf-gocctung', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'south-pine', cat: 'chill', rhythm: '07:30 – 21:30', badge: 'Rừng thông',
      name: 'Mẫu 8 · Rừng Thông Tuyền Lâm – Prenn',
      desc: 'Nghỉ tại The Seen House ven hồ Tuyền Lâm, đi trọn trục Nam, tối ngồi đồi thông đèn vàng.',
      days: {
        d1: {
          label: 'Ngày 1 · Thiền viện – Datanla – Thông Ơi', startT: 450, stops: [
            { id: 'an-banhuotthao', alt: 'an-banhcanh', w: 'breakfast' },
            { id: 'ci-truclamview', alt: 'ci-robin', w: 'day' },
            { id: 'ci-datanla', alt: 'ci-duongham', w: 'day' },
            { id: 'nh-laude', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-thongoi', alt: 'cf-horizonview', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · In The Forest – Chợ đêm – Góc của Tùng', startT: 480, stops: [
            { id: 'an-xiumaihd', alt: 'an-banhminga', w: 'breakfast' },
            { id: 'ci-tuyenlam', alt: 'cf-doimotnguoi', w: 'day' },
            { id: 'cf-intheforest', alt: 'cf-tuimoto', w: 'day' },
            { id: 'nh-chodem', alt: 'nh-cuduc', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Cà phê sáng – Nướng – Ô Cửa Mùa Đông', startT: 480, stops: [
            { id: 'an-bunbocong', alt: 'an-banhuot', w: 'breakfast' },
            { id: 'cf-ancafe', alt: 'cf-laviet', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'nh-quanxua', alt: 'nh-laubohanh', w: 'dinner' },
            { id: 'cf-ocuamuadong', alt: 'an-kemphung', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'pine-hills', cat: 'cafe', rhythm: '07:00 – 22:00', badge: 'Đồi thông',
      name: 'Mẫu 9 · Đồi Thông & Cà Phê Rừng Quanh Phố',
      desc: 'Đi gọn bán kính 6 km quanh trung tâm: In The Forest, Đợi Một Người, Tuyền Lâm, Trại Mát & view tối.',
      days: {
        d1: {
          label: 'Ngày 1 · In The Forest – Lẩu Mực – Ô Cửa Mùa Đông', startT: 420, stops: [
            { id: 'an-xiumaihd', alt: 'an-banhminga', w: 'breakfast' },
            { id: 'cf-intheforest', alt: 'cf-doimotnguoi', w: 'day' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'nh-laumuc', alt: 'nh-laubobatoa', w: 'dinner' },
            { id: 'cf-ocuamuadong', alt: 'cf-thongoi', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Trại Mát – Cheo Veooo – Lời Của Gió', startT: 420, stops: [
            { id: 'an-banhcanle', alt: 'an-banhcanthuy', w: 'breakfast' },
            { id: 'ci-linhphuoc', alt: 'ci-gadalat', w: 'day' },
            { id: 'cf-cheoveooo', alt: 'cf-tuimoto', w: 'sunset' },
            { id: 'an-lau668', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-kong', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Trung tâm – Fungi Chingu – Góc của Tùng', startT: 480, stops: [
            { id: 'an-phobang', alt: 'an-banhuotlong', w: 'breakfast' },
            { id: 'ci-nhathoconga', alt: 'ci-hxh', w: 'day' },
            { id: 'cf-laviet', alt: 'cf-tung', w: 'day' },
            { id: 'nh-fungichingu', alt: 'nh-chodem', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-woodstock', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'north-mist', cat: 'early', rhythm: '04:30 – 21:30', badge: 'Trục Bắc',
      name: 'Mẫu 10 · Trục Bắc Gần: Đa Phú – Thiên Phúc Đức',
      desc: 'Phía Bắc gần trung tâm (5–6 km): Đồi Đa Phú, Thung lũng Tình Yêu, Thiên Phúc Đức, tối về Bùi Thị Xuân.',
      days: {
        d1: {
          label: 'Ngày 1 · Đồi Đa Phú – Thung lũng Tình Yêu', startT: 270, stops: [
            { id: 'may-daphu', alt: 'may-thienphucduc', w: 'dawn' },
            { id: 'an-bunbocong', alt: 'an-phohieu', w: 'breakfast' },
            { id: 'ci-thunglungty', alt: 'ci-vuonhoa', w: 'day' },
            { id: 'nh-laubohanh', alt: 'nh-oc33', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'nh-369', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Thiên Phúc Đức – Mây Lang Thang', startT: 270, stops: [
            { id: 'may-thienphucduc', alt: 'may-honbo', w: 'early' },
            { id: 'an-banhuot', alt: 'an-banhcan', w: 'breakfast' },
            { id: 'cf-still', alt: 'cf-meli', w: 'day' },
            { id: 'an-taongo', alt: 'nh-laude', w: 'dinner' },
            { id: 'cf-maylangthang', alt: 'cf-changvang', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Ga Đà Lạt – Chợ đêm – Cô Bông', startT: 480, stops: [
            { id: 'an-bunrieucolan', alt: 'an-banhcanle', w: 'breakfast' },
            { id: 'ci-gadalat', alt: 'ci-lamvien', w: 'day' },
            { id: 'cf-tung', alt: 'cf-ancafe', w: 'day' },
            { id: 'nh-chodem', alt: 'nh-quanxua', w: 'dinner' },
            { id: 'cf-cobong', alt: 'an-kemphung', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'coffee-hopper', cat: 'cafe', rhythm: '07:00 – 22:00', badge: 'Mê cà phê',
      name: 'Mẫu 11 · Coffee Hopper (Ngày + View tối)',
      desc: 'Đi trọn cà phê biểu tượng ban ngày lẫn các tiệm đèn vàng trên đồi buổi tối.',
      days: {
        d1: {
          label: 'Ngày 1 · Bình Minh Ơi – Túi Mơ To – Lời Của Gió', startT: 300, stops: [
            { id: 'may-binhminhoi', alt: 'may-xuongrong', w: 'early' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day' },
            { id: 'an-xiumai', alt: 'an-banhcancaybo', w: 'breakfast' },
            { id: 'an-lau668', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-kong', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Là Việt – Tùng – Mây Lang Thang', startT: 450, stops: [
            { id: 'an-bunbocong', alt: 'an-banhminga', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-ancafe', w: 'day' },
            { id: 'cf-tung', alt: 'cf-meli', w: 'day' },
            { id: 'nh-oc33', alt: 'nh-laubobatoa', w: 'dinner' },
            { id: 'cf-maylangthang', alt: 'cf-cobong', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Đợi Một Người – Lululola – Góc của Tùng', startT: 480, stops: [
            { id: 'an-banhcanh', alt: 'an-banhuot', w: 'breakfast' },
            { id: 'cf-doimotnguoi', alt: 'cf-intheforest', w: 'day' },
            { id: 'cf-lululola', alt: 'ci-tuyenlam', w: 'day' },
            { id: 'nh-chodem', alt: 'nh-fungichingu', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-horizonview', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'night-owl', cat: 'food', rhythm: '10:00 – 23:00', badge: 'Đi khuya',
      name: 'Mẫu 12 · Cú Đêm Ăn Ngon & Cà Phê Mở Khuya',
      desc: 'Dậy 10h, mỗi tối đúng 2 điểm: Ăn lẩu/nướng/chợ đêm xong ghé cà phê view tối mở tới 22h–22h30.',
      days: {
        d1: {
          label: 'Ngày 1 · Nướng ngói – Woodstock khuya', startT: 600, stops: [
            { id: 'an-banhuotlong', alt: 'an-nembahung', w: 'lunch' },
            { id: 'cf-ancafe', alt: 'cf-tung', w: 'day' },
            { id: 'nh-cuduc', alt: 'nh-laubohanh', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'nh-369', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Chợ đêm – Góc của Tùng', startT: 600, stops: [
            { id: 'an-phobang', alt: 'an-phohieu', w: 'lunch' },
            { id: 'ci-tuyenlam', alt: 'ci-robin', w: 'day' },
            { id: 'nh-chodem', alt: 'nh-laubobatoa', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Lẩu Mực – Dung Béo', startT: 600, stops: [
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'cf-still', alt: 'cf-laviet', w: 'day' },
            { id: 'nh-laumuc', alt: 'nh-oc1c', w: 'dinner' },
            { id: 'an-dungbeo', alt: 'an-suadaunanh', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'budget-saver', cat: 'food', rhythm: '04:30 – 21:30', badge: 'Tiết kiệm',
      name: 'Mẫu 13 · Siêu Tiết Kiệm (Dưới 2.5 tr)',
      desc: 'Ưu tiên điểm miễn phí (Hòn Bồ, Chùa Linh Phước, Tuyền Lâm) & quán bình dân địa phương.',
      days: {
        d1: {
          label: 'Ngày 1 · Hòn Bồ – Linh Phước – Dung Béo', startT: 270, stops: [
            { id: 'may-honbo', alt: 'may-daphu', w: 'early' },
            { id: 'ci-linhphuoc', alt: 'ci-chuatau', w: 'day' },
            { id: 'an-banhcanthuy', alt: 'an-banhcancaybo', w: 'breakfast' },
            { id: 'an-lau668', alt: 'an-taongo', w: 'dinner' },
            { id: 'an-dungbeo', alt: 'an-suadaunanh', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Thiên Phúc Đức – Chợ đêm – Cô Bông', startT: 300, stops: [
            { id: 'may-thienphucduc', alt: 'may-daphu', w: 'early' },
            { id: 'an-banhminga', alt: 'an-xiumai', w: 'breakfast' },
            { id: 'ci-cogiang', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'nh-chodem', alt: 'an-chehe', w: 'dinner' },
            { id: 'cf-cobong', alt: 'an-suadaunanh', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Hồ Tuyền Lâm – Phở – Kem Phụng', startT: 480, stops: [
            { id: 'an-phohieu', alt: 'an-bunbocong', w: 'breakfast' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'an-banhtrang', alt: 'an-kembo', w: 'lunch' },
            { id: 'nh-369', alt: 'nh-laubohanh', w: 'dinner' },
            { id: 'an-kemphung', alt: 'an-suadaunanh', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'photo-couple', cat: 'cafe', rhythm: '05:00 – 21:30', badge: 'Chụp ảnh',
      name: 'Mẫu 14 · Sống Ảo & Kiến Trúc Pháp',
      desc: 'Gom trọn góc chụp kinh điển: Ga Đà Lạt, Vườn hoa, Nhà thờ Con Gà, Túi Mơ To & view đèn.',
      days: {
        d1: {
          label: 'Ngày 1 · Xương Rồng – Ga Đà Lạt – Lời Của Gió', startT: 300, stops: [
            { id: 'may-xuongrong', alt: 'may-binhminhoi', w: 'early' },
            { id: 'an-banhcanle', alt: 'an-xiumai', w: 'breakfast' },
            { id: 'ci-gadalat', alt: 'ci-cogiang', w: 'day' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'sunset' },
            { id: 'an-taongo', alt: 'nh-tiemnuongxomleo', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-thunglungden', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Dinh III – Đường hầm – Horizon', startT: 450, stops: [
            { id: 'an-banhuotthao', alt: 'an-banhuot', w: 'breakfast' },
            { id: 'ci-dinh3', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'ci-duongham', alt: 'cf-doimotnguoi', w: 'day' },
            { id: 'nh-laubobatoa', alt: 'nh-oc33', w: 'dinner' },
            { id: 'cf-horizonview', alt: 'cf-gocctung', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Vườn hoa – Lâm Viên – Cô Bông', startT: 480, stops: [
            { id: 'an-bunrieucolan', alt: 'an-phobang', w: 'breakfast' },
            { id: 'ci-vuonhoa', alt: 'ci-lamvien', w: 'day' },
            { id: 'cf-ancafe', alt: 'cf-laviet', w: 'day' },
            { id: 'nh-fungichingu', alt: 'nh-chodem', w: 'dinner' },
            { id: 'cf-cobong', alt: 'an-kembo', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'rainy-cozy', cat: 'rain', rhythm: '08:00 – 21:30', badge: 'Mưa lạnh',
      name: 'Mẫu 15 · Trú Mưa Ấm Cúng (100% trong nhà)',
      desc: 'An toàn tuyệt đối khi Đà Lạt mưa cả ngày: lẩu nóng, nướng ngói & cà phê gỗ trong nhà.',
      days: {
        d1: {
          label: 'Ngày 1 · Cà phê Tùng – Lẩu gà – Woodstock', startT: 480, stops: [
            { id: 'an-banhcanh', alt: 'an-phobang', w: 'breakfast' },
            { id: 'cf-tung', alt: 'cf-ancafe', w: 'day' },
            { id: 'cf-still', alt: 'cf-meli', w: 'day' },
            { id: 'an-lau668', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'cf-cobong', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Là Việt – Ốc 33 – Kem Phụng', startT: 480, stops: [
            { id: 'an-banhuotlong', alt: 'an-bunrieucolan', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-tung', w: 'day' },
            { id: 'an-nembahung', alt: 'an-bunbocong', w: 'lunch' },
            { id: 'nh-oc33', alt: 'nh-laude', w: 'dinner' },
            { id: 'an-kemphung', alt: 'an-chehe', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · An Café – Lẩu bò Hạnh – Cô Bông', startT: 480, stops: [
            { id: 'an-xiumaihd', alt: 'an-banhcancaybo', w: 'breakfast' },
            { id: 'cf-ancafe', alt: 'cf-meli', w: 'day' },
            { id: 'an-banhtrang', alt: 'an-phohieu', w: 'lunch' },
            { id: 'nh-laubohanh', alt: 'nh-laubobatoa', w: 'dinner' },
            { id: 'cf-cobong', alt: 'cf-woodstock', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'local-eats', cat: 'food', rhythm: '06:30 – 22:00', badge: 'Bản địa',
      name: 'Mẫu 16 · Ăn Như Dân Bản Địa Lâu Năm',
      desc: 'Toàn quán ruột 15–30 năm: Cây Bơ, Cô Lan, Phở Hiếu, Ba Toa, Quán Xưa, Dung Béo.',
      days: {
        d1: {
          label: 'Ngày 1 · Cây Bơ – Tùng – Lẩu dê – Cô Bông', startT: 390, stops: [
            { id: 'an-banhcancaybo', alt: 'an-banhcanle', w: 'breakfast' },
            { id: 'cf-tung', alt: 'cf-laviet', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhcanh', w: 'lunch' },
            { id: 'nh-laude', alt: 'nh-cuduc', w: 'dinner' },
            { id: 'cf-cobong', alt: 'an-kemphung', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Cô Lan – Phở Hiếu – Ba Toa', startT: 390, stops: [
            { id: 'an-bunrieucolan', alt: 'an-xiumaihd', w: 'breakfast' },
            { id: 'ci-gadalat', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'an-phohieu', alt: 'an-bunbocong', w: 'lunch' },
            { id: 'nh-laubobatoa', alt: 'nh-oc33', w: 'dinner' },
            { id: 'an-dungbeo', alt: 'an-suadaunanh', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Bánh ướt Trang – Quán Xưa – Kem Phụng', startT: 420, stops: [
            { id: 'an-banhuot', alt: 'an-banhuotthao', w: 'breakfast' },
            { id: 'cf-ancafe', alt: 'cf-still', w: 'day' },
            { id: 'an-banhtrang', alt: 'an-banhminga', w: 'lunch' },
            { id: 'nh-quanxua', alt: 'nh-laubohanh', w: 'dinner' },
            { id: 'an-kemphung', alt: 'an-kembo', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'fast-packed', cat: 'early', rhythm: '04:00 – 22:00', badge: 'Năng suất',
      name: 'Mẫu 17 · Đi Đầy Đủ Điểm Hot (Team khoẻ)',
      desc: 'Lịch dày 6 điểm/ngày gần trung tâm (≤ 7 km), buổi tối vẫn giữ gọn 2 điểm: Ăn tối + Cà phê view tối.',
      days: {
        d1: {
          label: 'Ngày 1 · Hòn Bồ – Linh Phước – Lời Của Gió', startT: 240, stops: [
            { id: 'may-honbo', alt: 'may-binhminhoi', w: 'dawn' },
            { id: 'ci-linhphuoc', alt: 'ci-xomleo', w: 'day' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day' },
            { id: 'ci-gadalat', alt: 'ci-cogiang', w: 'day' },
            { id: 'an-taongo', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-thunglungden', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Robin – Datanla – Tuyền Lâm – Góc Tùng', startT: 420, stops: [
            { id: 'an-banhcanh', alt: 'an-banhuotthao', w: 'breakfast' },
            { id: 'ci-robin', alt: 'ci-truclamview', w: 'day' },
            { id: 'ci-datanla', alt: 'ci-duongham', w: 'day' },
            { id: 'ci-tuyenlam', alt: 'cf-doimotnguoi', w: 'day' },
            { id: 'nh-laude', alt: 'nh-cuduc', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Dinh III – In The Forest – Chợ đêm – Thông Ơi', startT: 450, stops: [
            { id: 'an-xiumaihd', alt: 'an-banhminga', w: 'breakfast' },
            { id: 'ci-dinh3', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'cf-intheforest', alt: 'cf-laviet', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'nh-chodem', alt: 'nh-fungichingu', w: 'dinner' },
            { id: 'cf-thongoi', alt: 'cf-horizonview', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'slow-healing', cat: 'rain', rhythm: '09:00 – 21:00', badge: 'Chữa lành',
      name: 'Mẫu 18 · Chữa Lành Nhẹ Nhàng (Ít chạy xe)',
      desc: 'Ngồi quán lâu đọc sách, dạo Thiền viện Trúc Lâm & tối uống cà phê view yên tĩnh.',
      days: {
        d1: {
          label: 'Ngày 1 · Đợi Một Người – Thiền viện – Thông Ơi', startT: 540, stops: [
            { id: 'an-banhuotthao', alt: 'an-phobang', w: 'breakfast' },
            { id: 'cf-doimotnguoi', alt: 'cf-intheforest', w: 'day' },
            { id: 'ci-truclamview', alt: 'ci-tuyenlam', w: 'day' },
            { id: 'an-lau668', alt: 'an-taongo', w: 'dinner' },
            { id: 'cf-thongoi', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Mêli Thư Quán – Still – Kong Coffee', startT: 540, stops: [
            { id: 'an-banhuot', alt: 'an-banhcanle', w: 'breakfast' },
            { id: 'cf-meli', alt: 'cf-tung', w: 'day' },
            { id: 'cf-still', alt: 'cf-ancafe', w: 'day' },
            { id: 'nh-oc33', alt: 'nh-laude', w: 'dinner' },
            { id: 'cf-kong', alt: 'cf-cobong', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Là Việt – Hồ Xuân Hương – Ô Cửa', startT: 540, stops: [
            { id: 'an-bunbocong', alt: 'an-banhminga', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-ancafe', w: 'day' },
            { id: 'ci-hxh', alt: 'ci-vuonhoa', w: 'day' },
            { id: 'nh-laubohanh', alt: 'nh-laumuc', w: 'dinner' },
            { id: 'cf-ocuamuadong', alt: 'an-kemphung', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'first-timer', cat: 'chill', rhythm: '07:00 – 22:00', badge: 'Lần đầu đi',
      name: 'Mẫu 19 · Người Mới Đi Đà Lạt Lần Đầu',
      desc: 'Cân bằng đủ biểu tượng dễ đi nhất + buổi tối kinh điển Chợ đêm → Góc của Tùng.',
      days: {
        d1: {
          label: 'Ngày 1 · Trung tâm – Lẩu gà – Lời Của Gió', startT: 420, stops: [
            { id: 'an-xiumai', alt: 'an-banhcan', w: 'breakfast' },
            { id: 'ci-lamvien', alt: 'ci-hxh', w: 'day' },
            { id: 'ci-gadalat', alt: 'ci-vuonhoa', w: 'day' },
            { id: 'an-taongo', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-loicuagio', alt: 'cf-tuimoto', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Tuyền Lâm – Chợ đêm – Góc của Tùng', startT: 450, stops: [
            { id: 'an-banhcanh', alt: 'an-banhuot', w: 'breakfast' },
            { id: 'ci-robin', alt: 'ci-truclamview', w: 'day' },
            { id: 'ci-datanla', alt: 'ci-tuyenlam', w: 'day' },
            { id: 'nh-chodem', alt: 'nh-fungichingu', w: 'dinner' },
            { id: 'cf-gocctung', alt: 'cf-lululola', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Mua quà – Lẩu bò – Woodstock', startT: 480, stops: [
            { id: 'an-banhcanle', alt: 'an-phohieu', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-still', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'nh-laubohanh', alt: 'nh-laubobatoa', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'an-kemphung', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'group-party', cat: 'food', rhythm: '07:30 – 22:30', badge: 'Nhóm 6 bạn',
      name: 'Mẫu 20 · Nhóm Đông 6 Người (Bàn rộng – View tối)',
      desc: 'Chọn quán bàn rộng, dễ đỗ xe máy cho 6 người: lẩu, nướng ngói & cà phê view thoáng tối.',
      days: {
        d1: {
          label: 'Ngày 1 · Bình Minh Ơi – Tao Ngộ – Mây Lang Thang', startT: 270, stops: [
            { id: 'may-binhminhoi', alt: 'may-xuongrong', w: 'early' },
            { id: 'an-banhcan', alt: 'an-banhuot', w: 'breakfast' },
            { id: 'cf-tuimoto', alt: 'cf-cheoveooo', w: 'day' },
            { id: 'ci-lamvien', alt: 'ci-hxh', w: 'day' },
            { id: 'an-taongo', alt: 'an-lau668', w: 'dinner' },
            { id: 'cf-maylangthang', alt: 'cf-loicuagio', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Tuyền Lâm – Nướng ngói – Lululola', startT: 450, stops: [
            { id: 'an-xiumaihd', alt: 'an-banhcanh', w: 'breakfast' },
            { id: 'ci-tuyenlam', alt: 'ci-truclamview', w: 'day' },
            { id: 'cf-doimotnguoi', alt: 'cf-intheforest', w: 'day' },
            { id: 'an-nembahung', alt: 'an-banhtrang', w: 'lunch' },
            { id: 'nh-cuduc', alt: 'nh-quanxua', w: 'dinner' },
            { id: 'cf-lululola', alt: 'cf-gocctung', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Là Việt – Fungi Chingu – Woodstock', startT: 480, stops: [
            { id: 'an-bunbocong', alt: 'an-phohieu', w: 'breakfast' },
            { id: 'cf-laviet', alt: 'cf-ancafe', w: 'day' },
            { id: 'an-banhtrang', alt: 'an-kembo', w: 'lunch' },
            { id: 'nh-fungichingu', alt: 'nh-laubohanh', w: 'dinner' },
            { id: 'cf-woodstock', alt: 'an-dungbeo', w: 'night' }
          ]
        }
      }
    },
    {
      id: 'tiktok-food', cat: 'food', rhythm: '07:30 – 22:00', badge: 'Hot TikTok',
      name: 'Mẫu 21 · Food Tour Trung Tâm (Hot TikTok & Threads)',
      desc: 'Quán ngon viral trên TikTok, Threads & Riviu sát trung tâm (≤ 2.8 km): Bánh mì chảo Icolor, Bánh ướt chồng, Cơm niêu Như Ngọc, Túy Tửu Lầu, Ca Cao Ơi.',
      days: {
        d1: {
          label: 'Ngày 1 · Bánh mì chảo Icolor – Cơm niêu – Nướng Chu', startT: 450, stops: [
            { id: 'an-banhmichaoicolor', alt: 'an-bunbothientrang', w: 'breakfast' },
            { id: 'an-yaourt48', alt: 'cf-intheforest', w: 'day' },
            { id: 'an-comnieunhungoc', alt: 'an-nemhungvan', w: 'lunch' },
            { id: 'nh-nuongchu', alt: 'nh-cutkitbbq', w: 'dinner' },
            { id: 'cf-cacaooi', alt: 'an-kembonari', w: 'night' }
          ]
        },
        d2: {
          label: 'Ngày 2 · Blue Dream Bread – Bánh ướt chồng – Túy Tửu Lầu', startT: 480, stops: [
            { id: 'an-banhcanle', alt: 'an-xiumaihd', w: 'breakfast' },
            { id: 'cf-bluedream', alt: 'cf-still', w: 'day' },
            { id: 'an-banhuotchong', alt: 'an-banhbeobahuong', w: 'lunch' },
            { id: 'nh-tuytuulau', alt: 'nh-cutkitbbq', w: 'dinner' },
            { id: 'an-banhtrang46', alt: 'an-kembonari', w: 'night' }
          ]
        },
        d3: {
          label: 'Ngày 3 · Bún bò Thiên Trang – Tiệm gà TukTuk – Kem Nari', startT: 480, stops: [
            { id: 'an-bunbothientrang', alt: 'an-banhcanh', w: 'breakfast' },
            { id: 'ci-gadalat', alt: 'ci-nhathoconga', w: 'day' },
            { id: 'an-nemhungvan', alt: 'an-banhbeobahuong', w: 'lunch' },
            { id: 'nh-gatuktuk', alt: 'nh-cutkitbbq', w: 'dinner' },
            { id: 'an-kembonari', alt: 'cf-cacaooi', w: 'night' }
          ]
        }
      }
    }
  ];

  function templateCostPerPerson(tpl) {
    const P = pmap(), F = D.fixed;
    let sub = F.bus + 150 * F.nights + F.bike + F.fuel;
    for (const dk of DAYS) {
      for (const s of (tpl.days[dk]?.stops || [])) {
        if (P[s.id]) sub += avgP(P[s.id]);
      }
    }
    return Math.round(sub * (1 + F.buffer));
  }

  function renderTripTemplatesGrid() {
    const grid = $('trip-tpl-grid');
    if (!grid) return;
    const P = pmap(), nMem = members().length, di = DAYS.indexOf(curDay);
    const qn = norm(tplQ.trim());
    const list = TRIP_TEMPLATES.filter(tpl => {
      if (tplCat !== 'all' && tpl.cat !== tplCat) return false;
      if (!qn) return true;
      const stopNames = DAYS.flatMap(dk => (tpl.days[dk]?.stops || []).flatMap(s => [placeSearchBlob(P[s.id]), placeSearchBlob(P[s.alt])])).join(' ');
      return norm(tpl.name + ' ' + tpl.desc + ' ' + tpl.badge + ' ' + tpl.rhythm + ' ' + stopNames).includes(qn);
    });
    const countEl = $('tpl-count');
    if (countEl) countEl.textContent = `${list.length}/${TRIP_TEMPLATES.length}`;
    if (!list.length) {
      grid.innerHTML = `<div class="tpl-empty">Không có mẫu khớp "${esc(tplQ.trim())}". <button type="button" class="link-btn" data-tplcat="all">Hiện tất cả</button></div>`;
      return;
    }
    const cleanName = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    grid.innerHTML = list.map(tpl => {
      const per = templateCostPerPerson(tpl);
      const daysHtml = DAYS.map(dk => {
        const dObj = tpl.days[dk];
        const rows = dObj.stops.map((s, idx) => {
          const a = P[s.id], x = P[s.alt];
          return `<li><img class="tpl-thumb" data-detail="${esc(s.id)}" src="${esc(placeImg(a))}" alt="${esc(a?.name || '')}" width="22" height="22" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=window.__dlImgFb"><span class="tpl-txt"><span class="tpl-idx">${idx + 1}.</span> <span class="tpl-main" data-detail="${esc(s.id)}">${esc(cleanName(a?.name || s.id))}</span> <span class="tpl-alt">— (Phụ: ${esc(cleanName(x?.name || s.alt))})</span></span></li>`;
        }).join('');
        return `<div class="tpl-day"><div class="tpl-day-h"><span>${esc(dObj.label)}</span><span class="tpl-day-t">${toHHMM(dObj.startT)}</span></div><ul>${rows}</ul></div>`;
      }).join('');
      return `<article class="tpl-card" data-tplid="${esc(tpl.id)}">
      <div class="tpl-head">
        <div class="tpl-badges">
          <span class="tag cat-tag">${esc(tpl.badge)}</span>
          <span class="tpl-rhythm">${esc(tpl.rhythm)}</span>
        </div>
        <span class="tpl-cost">~${tr(per)}/ng <small>(${tr(per * nMem)})</small></span>
      </div>
      <h4>${esc(tpl.name)}</h4>
      <p class="tpl-desc">${esc(tpl.desc)}</p>
      <div class="tpl-days">${daysHtml}</div>
      <div class="tpl-card-acts">
        <button type="button" class="pri sm" data-applytpl="${esc(tpl.id)}">Áp dụng 3 ngày</button>
        <button type="button" class="sm swap-trigger" data-applytplday="${esc(tpl.id)}|${esc(curDay)}">Chỉ Ngày ${di + 1}</button>
      </div>
    </article>`;
    }).join('');
  }

  function renderTripTemplates() {
    const host = $('trip-templates');
    if (!host) return;
    const wasOpen = host.querySelector('details')?.open || false;
    const keepSearchFocus = document.activeElement?.id === 'tpl-search';
    if (keepSearchFocus) {
      renderTripTemplatesGrid();
      return;
    }
    const catBtns = TPL_CATS.map(c => {
      const cnt = c.id === 'all' ? TRIP_TEMPLATES.length : TRIP_TEMPLATES.filter(t => t.cat === c.id).length;
      return `<button type="button" class="tpl-cat-btn${tplCat === c.id ? ' on' : ''}" data-tplcat="${c.id}">${esc(c.label)} <span class="f-cnt">${cnt}</span></button>`;
    }).join('');
    host.innerHTML = `<details class="trip-tpl-box"${wasOpen ? ' open' : ''}>
    <summary class="trip-tpl-sum">
      <span class="trip-tpl-sum-l">
        <span class="trip-tpl-pill">${TRIP_TEMPLATES.length} mẫu</span>
        <span class="tpl-sum-full">Gợi ý 3N2Đ · gồm Food Tour TikTok</span>
      </span>
      <span class="trip-tpl-hint">Chọn mẫu ▾</span>
    </summary>
    <div class="tpl-toolbar">
      <div class="tpl-cats" role="tablist" aria-label="Lọc nhóm mẫu">${catBtns}</div>
      <div class="tpl-search-wrap">
        <input type="search" id="tpl-search" value="${esc(tplQ)}" placeholder="Tìm mẫu theo tên, giờ (vd 08:30), quán…" aria-label="Tìm mẫu lịch trình">
        <span class="tpl-count" id="tpl-count"></span>
      </div>
    </div>
    <div class="trip-tpl-grid" id="trip-tpl-grid"></div>
  </details>`;
    renderTripTemplatesGrid();
  }

  // 4 tuyến mẫu sạch 1 mạch (đã kiểm chứng 0 vòng ngược, 0 cắt chéo, 0 quay lại điểm cũ)
  const CORRIDOR_PRESETS = [
    {
      id: 'east',
      name: 'Tuyến Đông · Hòn Bồ – Trại Mát',
      desc: 'Săn mây Hòn Bồ 4h → Chùa Linh Phước → Túi Mơ To → Bánh căn Cô Lệ → Lẩu gà 668',
      startT: 240,
      stops: [
        { id: 'may-honbo', w: 'dawn' },
        { id: 'ci-linhphuoc', w: 'day' },
        { id: 'cf-tuimoto', w: 'day' },
        { id: 'an-banhcanle', w: 'breakfast' },
        { id: 'an-lau668', w: 'dinner' }
      ]
    },
    {
      id: 'south',
      name: 'Tuyến Nam · Tuyền Lâm – Đèo Prenn – Lẩu dê',
      desc: 'Bánh canh Xuân An → Đồi Robin → Datanla → Hồ Tuyền Lâm → Góc của Tùng → Lẩu dê',
      startT: 480,
      stops: [
        { id: 'an-banhcanh', w: 'breakfast' },
        { id: 'ci-robin', w: 'day' },
        { id: 'ci-datanla', w: 'day' },
        { id: 'ci-tuyenlam', w: 'day' },
        { id: 'cf-gocctung', w: 'sunset' },
        { id: 'nh-laude', w: 'dinner' }
      ]
    },
    {
      id: 'center-food',
      name: 'Tuyến Trung Tâm · Ẩm thực Hot TikTok',
      desc: 'Bánh mì chảo Icolor → Yaourt 48 → Cơm niêu Như Ngọc → Quán Nướng Chu → Ca Cao Ơi',
      startT: 450,
      stops: [
        { id: 'an-banhmichaoicolor', w: 'breakfast' },
        { id: 'an-yaourt48', w: 'day' },
        { id: 'an-comnieunhungoc', w: 'lunch' },
        { id: 'nh-nuongchu', w: 'dinner' },
        { id: 'cf-cacaooi', w: 'night' }
      ]
    },
    {
      id: 'north',
      name: 'Tuyến Bắc · Đồi Đa Phú – Bắc Trung tâm',
      desc: 'Bún bò Công → Đồi Đa Phú (đỉnh 5.6km) → Là Việt Coffee → Ốc nhồi thịt 33 → Kem bơ Thanh Thảo',
      startT: 360,
      stops: [
        { id: 'an-bunbocong', w: 'breakfast' },
        { id: 'may-daphu', w: 'early' },
        { id: 'cf-laviet', w: 'day' },
        { id: 'nh-oc33', w: 'dinner' },
        { id: 'an-kembo', w: 'night' }
      ]
    }
  ];

  function corridorBoxHtml(dk) {
    return `<details class="corridor-box">
    <summary>Gợi ý 4 tuyến 1 mạch</summary>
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
      if (!best || score < best.score) best = { dk, score, ...f };
    }
    if (best && (curFit.opposite || best.detourKm + 1.5 < curFit.detourKm)) return best;
    return null;
  }

  function neighborsOfStop(dk, stopId) {
    const H = homePoint();
    if (curRes && curDay === dk && curRes.seq?.length >= 3) {
      const si = curRes.seq.findIndex((pt, idx) => idx > 0 && idx < curRes.seq.length - 1 && pt.key === stopId);
      if (si > 0) return { prevPt: curRes.seq[si - 1] || H, nextPt: curRes.seq[si + 1] || H };
    }
    const list = orderedRawStops(dk).flat.map(x => x.p);
    const idx = list.findIndex(p => p.id === stopId);
    if (idx < 0) return { prevPt: list[list.length - 1] || H, nextPt: H };
    return { prevPt: idx > 0 ? list[idx - 1] : H, nextPt: idx + 1 < list.length ? list[idx + 1] : H };
  }

  function sessionAnchor(dk, sk) {
    const H = homePoint();
    const order = ['morn', 'aft', 'eve'];
    const curIdx = order.indexOf(sk);
    if (curRes && curDay === dk && curRes.best?.sched?.length) {
      let anchor = H;
      for (const sc of curRes.best.sched) {
        const sSk = sessionOf(sc.arr);
        if (order.indexOf(sSk) <= curIdx) {
          const pt = curRes.stops[sc.i];
          if (pt) anchor = pt;
        }
      }
      return anchor;
    }
    const { bySess } = orderedRawStops(dk);
    let anchor = H;
    for (let oi = 0; oi <= curIdx; oi++) {
      const arr = bySess[order[oi]];
      if (arr && arr.length) anchor = arr[arr.length - 1].p;
    }
    return anchor;
  }

  function findAlternatives(stop, targetMin, dk) {
    const used = new Set(DAYS.flatMap(d => planOf(d).stops.map(s => s.id)));
    const sim = SIMILAR_CAT[stop.cat] || ['cafe', 'an'];
    const H = homePoint(), P = pmap();
    const dayStopsWithout = dk ? planOf(dk).stops.filter(s => s.id !== stop.id).map(s => P[s.id]).filter(Boolean) : [];
    const { prevPt, nextPt } = dk ? neighborsOfStop(dk, stop.id) : { prevPt: stop, nextPt: null };
    const anchorName = prevPt && prevPt.id !== 'home' ? shortLabel(prevPt.name) : 'Phòng';
    return allPlaces().filter(p => p.cat !== 'o' && p.id !== stop.id && !used.has(p.id)).map(p => {
      const { kmPrev, bridgeDetour } = R.bridgeFit(prevPt, p, nextPt);
      const { fit, detourKm, opposite } = R.corridorCheck(H, dayStopsWithout, p);
      const op = R.parseOpenWindow(p.open);
      const isOpenAtTarget = typeof targetMin !== 'number' || (targetMin >= op[0] && targetMin <= op[1]);
      const sameCat = p.cat === stop.cat;
      const isSim = sim.includes(p.cat);
      const tier = (fit === 'bad' ? 30 : fit === 'ok' ? 2 : 0) + (isOpenAtTarget ? 0 : 10) + (sameCat ? 0 : isSim ? 1 : 2);
      const farPen = R.hav(H, p) > 8 ? 260 : 0;
      const score = tier * 100 + farPen + bridgeDetour * 2.6 + kmPrev * 1.8 + detourKm * 1.2 - (p.trust || 1) * 0.4 - votesFor(p.id).net * 0.25;
      return { p, km: kmPrev, kmPrev, anchorName, detourKm, bridgeDetour, fit, opposite, score, sameCat, isOpenAtTarget };
    }).sort((a, b) => a.score - b.score);
  }

  function altRowHtml(label, badgeCls, item, actionHtml) {
    const p = item.p || item;
    const distTxt = typeof item.kmPrev === 'number'
      ? `cách ${esc(item.anchorName || 'điểm trước')} ${item.kmPrev.toFixed(1)} km · `
      : typeof item.detourKm === 'number'
        ? `+${item.detourKm.toFixed(1)} km · `
        : typeof item.km === 'number' ? `${item.km.toFixed(1)} km · ` : '';
    const priceTxt = p.p?.[1] ? '~' + k(avgP(p)) : 'Miễn phí';
    const openTxt = p.open ? ` · Mở: ${esc(p.open)}` : '';
    return `<div class="alt-row">
    <div class="alt-left">
      ${imgTag(p, 'alt-thumb', 38)}
      <div class="alt-info">
        <div class="alt-title"><span class="plan-badge ${badgeCls || ''}">${esc(label)}</span><span>${esc(p.name)}</span></div>
        <div class="alt-meta">${esc(CATS[p.cat])} · ${distTxt}${priceTxt}${openTxt}${p.nightView ? ' · View tối' : ''}${p.approx ? ' · gần đúng' : ''}</div>
      </div>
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
    const matchPlace = p => norm(placeSearchBlob(p)).includes(qn);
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
      return altRowHtml(label, cls, item, `${acts}<a class="btn sm" target="_blank" rel="noopener noreferrer" href="${esc(gmPlace(item.p))}">Maps</a>`);
    }).join('');
    let usedMatchesHtml = '';
    if (qn && !shown.length) {
      const usedMap = new Map();
      DAYS.forEach((d, idx) => planOf(d).stops.forEach(s => usedMap.set(s.id, { d, num: idx + 1 })));
      const usedHits = allPlaces().filter(p => p.cat !== 'o' && p.id !== sid && usedMap.has(p.id) && matchPlace(p));
      if (usedHits.length) {
        usedMatchesHtml = `<div class="alt-list">${usedHits.slice(0, 5).map(p => {
          const u = usedMap.get(p.id);
          const sameDay = u.d === dk;
          return altRowHtml(sameDay ? 'Đã có hôm nay' : `Đang ở Ngày ${u.num}`, 'closed-warn', { p },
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
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
    DAYS.forEach((d, idx) => planOf(d).stops.forEach(s => usedMap.set(s.id, { d, num: idx + 1 })));
    const qn = norm(String(filterText || '').trim());
    const matchPlace = p => norm(placeSearchBlob(p)).includes(qn);

    const anchor = sessionAnchor(dk, sk);
    const anchorName = anchor && anchor.id !== 'home' ? shortLabel(anchor.name) : 'Phòng';
    const allCands = allPlaces().filter(p => p.cat !== 'o' && !usedMap.has(p.id)).map(p => {
      const op = R.parseOpenWindow(p.open);
      const fits = sk === 'morn' ? op[0] < 690 : sk === 'aft' ? (op[0] < 1050 && op[1] > 690) : op[1] >= 1050;
      const { fit, detourKm, opposite } = routeFitForDay(dk, p);
      const kmPrev = anchor ? R.hav(anchor, p) : 0;
      const catMatch = (sk === 'morn' && (p.cat === 'may' || p.cat === 'an' || p.cat === 'cafe'))
        || (sk === 'aft' && (p.cat === 'checkin' || p.cat === 'cafe' || p.cat === 'an'))
        || (sk === 'eve' && (p.nightView || p.cat === 'nhau' || p.w === 'dinner' || p.w === 'night'));
      const eveBoost = (sk === 'eve' && p.nightView) ? -18 : (sk === 'eve' && p.cat === 'nhau') ? -14 : 0;
      const fitRank = fit === 'good' ? 0 : fit === 'ok' ? 1 : 2;
      const farPen = R.hav(homePoint(), p) > 8 ? 260 : 0;
      const score = fitRank * 200 + farPen + (fits ? 0 : 65) + (catMatch ? 0 : 18) + eveBoost + kmPrev * 3.4 + detourKm * 1.6 - votesFor(p.id).net * 1.2 - (p.trust || 1);
      return { p, fits, fit, detourKm, kmPrev, anchorName, opposite, score };
    }).sort((a, b) => a.score - b.score);

    const filtered = qn ? allCands.filter(it => matchPlace(it.p)) : allCands;
    const shown = qn ? filtered : filtered.slice(0, 6);

    const rowsHtml = shown.map(it => {
      const better = it.fit === 'bad' ? suggestBetterDay(it.p, dk) : null;
      const badge = it.fit === 'bad' ? 'Ngược tuyến' : !it.fits ? 'Khác giờ' : it.kmPrev <= 2.5 ? 'Gần điểm trước' : it.fit === 'good' ? 'Cùng tuyến' : 'Thuận đường';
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
          return altRowHtml(sameDay ? 'Đã có hôm nay' : `Đang ở Ngày ${u.num}`, 'closed-warn', { p },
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
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
    renderTopPicks();

    const altPairHtml = (stopCfg, pi) => {
      const altP = stopCfg?.alt ? P[stopCfg.alt] : null;
      if (!altP) {
        return `<div class="alt-pair alt-empty"><button type="button" class="link-btn alt-suggest-btn" data-autoalt="${esc(curDay)}|${pi}">+ Gắn quán dự phòng</button></div>`;
      }
      return `<div class="alt-pair"><span class="alt-pair-txt">Dự phòng: <b>${esc(altP.name)}</b></span><button type="button" class="sm alt-quick-swap" data-quickswap="${esc(curDay)}|${pi}" title="Đổi sang quán dự phòng">Đổi ⇄</button></div>`;
    };

    const dayBriefHtml = (routeDistKm, bySessCounts, routeDurMin) => {
      const valid = pl.stops.filter(s => P[s.id]);
      const estCost = Math.round(valid.reduce((acc, s) => acc + avgP(P[s.id]), 0));
      const outCnt = rainPlanMode ? valid.filter(s => isOutdoorPlace(P[s.id])).length : 0;
      const dtTxt = dayDate(di) ? dlabel(dayDate(di)) : '';
      const mc = bySessCounts?.morn ?? 0, ac = bySessCounts?.aft ?? 0, ec = bySessCounts?.eve ?? 0;
      const allOpen = valid.length > 0 && valid.every(s => expandedStops.has(stopKey(curDay, s.id)));
      const statParts = [
        `${valid.length} điểm`,
        estCost ? `~${k(estCost)}/ng` : '',
        (typeof routeDistKm === 'number' && routeDistKm > 0) ? `~${routeDistKm.toFixed(1)} km${routeDurMin ? ` (${R.fmtDur(routeDurMin)})` : ''}` : '',
        outCnt ? `<b class="dh-warn">${outCnt} ngoài trời</b>` : ''
      ].filter(Boolean).join(' · ');
      const jumpHtml = `<div class="sess-pills" role="group" aria-label="Nhảy tới buổi">${['morn', 'aft', 'eve'].map(sk => {
        const c = sk === 'morn' ? mc : sk === 'aft' ? ac : ec;
        return `<button type="button" class="sess-pill ${sk}" data-jump="sess-${sk}">${SESSIONS[sk].icon}<span class="sess-name">${SESSIONS[sk].short}</span><span class="sess-cnt">${c}</span></button>`;
      }).join('')}</div>`;
      return `<div class="day-hero-card" id="day-brief" aria-label="Tổng quan Ngày ${di + 1}">
        <div class="dh-top">
          <div class="dh-title-grp">
            <h2 class="dh-day">Ngày ${di + 1}${dtTxt ? ` <span class="dh-date">${esc(dtTxt)}</span>` : ''}</h2>
            <span class="dh-stats">${statParts}</span>
          </div>
          ${valid.length ? `<button type="button" class="sm dh-exp-btn" data-expandall="${allOpen ? '0' : '1'}">${allOpen ? 'Thu gọn ▴' : 'Mở hết ▾'}</button>` : ''}
        </div>
        ${jumpHtml}
      </div>`;
    };

    const stopCardHtml = ({ st, stopCfg, pi, idx, sk, timeVal, timeHint, isLocked, curStay, openConflict, late, isHl }) => {
      const stayOpts = [30, 45, 60, 90, 120, 180];
      if (!stayOpts.includes(curStay)) stayOpts.push(curStay);
      stayOpts.sort((a, b) => a - b);
      const isOpen = expandedStops.has(stopKey(curDay, st.id));
      const outdoor = rainPlanMode && isOutdoorPlace(st);
      const indoorTag = (rainPlanMode && st.rain) ? '<span class="tag rain-tag">Trong nhà</span>' : '';
      const outdoorTag = outdoor ? '<span class="tag ap">Ngoài trời</span>' : '';
      const nightTag = st.nightView ? '<span class="tag night-tag">View tối</span>' : '';
      const priceTxt = st.p[1] ? k(avgP(st)) : 'Miễn phí';
      const hasWarn = openConflict || late;
      const tmCls = `tm-pill${isLocked ? ' locked' : timeVal ? '' : ' is-auto'}`;
      return `<div class="stop sess-${sk}${isOpen ? ' is-open' : ''}${isHl ? ' hl' : ''}${outdoor ? ' outdoor-warn' : ''}" data-hl="${idx}" data-skey="${esc(stopKey(curDay, st.id))}">
        <div class="stop-row" data-stoggle="${esc(curDay)}|${esc(st.id)}|${idx}" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}">
          <button type="button" class="${tmCls}" data-timepick="stop|${esc(curDay)}|${pi}" data-val="${timeVal}"${timeHint ? ` data-hint="${timeHint}"` : ''} aria-label="Chọn giờ đến ${esc(st.name)}">${ICO_CLOCK}<span>${timeVal || 'Giờ'}</span></button>
          <span class="n ${sk}">${idx + 1}</span>
          <div class="stop-sum">
            <span class="stop-name">${esc(st.name)}</span>
            <span class="live-badge">Đang ở đây</span>
            ${hasWarn ? '<span class="stop-warn-dot" title="Giờ chưa khớp hoặc trễ">!</span>' : ''}
          </div>
          <div class="stop-qacts">
            <button type="button" class="sm stop-btn-edit${isOpen ? ' on' : ''}" data-sedit="${esc(curDay)}|${esc(st.id)}|${idx}" aria-expanded="${isOpen ? 'true' : 'false'}">${isOpen ? 'Đóng' : 'Thay đổi'}</button>
            <button type="button" class="sm stop-btn-view" data-detail="${esc(st.id)}">Xem</button>
          </div>
        </div>
        <div class="stop-drawer"${isOpen ? '' : ' hidden'}>
          <div class="stop-d-head">
            <img class="stop-thumb" data-detail="${esc(st.id)}" src="${esc(placeImg(st))}" alt="${esc(st.name)}" width="48" height="48" loading="lazy" decoding="async" title="Xem chi tiết" onerror="this.onerror=null;this.src=window.__dlImgFb">
            <div class="stop-d-info">
              <div class="stop-d-title">${esc(st.name)}</div>
              <div class="stop-meta"><strong>${esc(priceTxt)}</strong>${st.open ? ` · <strong>${esc(st.open)}</strong>` : ''}${D.zones[st.zone] ? ` · ${esc(D.zones[st.zone])}` : ''} · <strong>${R.fmtDur(curStay)}</strong>${nightTag}${outdoorTag}${indoorTag}</div>
            </div>
          </div>
          ${openConflict ? `<div class="late">Giờ mở (${esc(st.open)}) chưa khớp khung "${esc(R.WLABEL[st.w])}".</div>` : ''}
          ${late ? `<div class="late">Trễ ${R.fmtDur(late)} so với khung giờ.</div>` : ''}
          <div class="stop-fields">
            <label class="sf-item"><span>Thời lượng</span><select class="stay-inp" data-tstay="${esc(curDay)}|${pi}" aria-label="Thời lượng tại ${esc(st.name)}">${stayOpts.map(m => `<option value="${m}"${curStay === m ? ' selected' : ''}>${R.fmtDur(m)}</option>`).join('')}</select></label>
            <label class="sf-item"><span>Khung giờ</span><select data-w="${esc(curDay)}|${pi}" aria-label="Khung giờ">${Object.keys(R.WLABEL).filter(w => w !== 'dawn' || curDay === 'd1').map(w => `<option value="${w}"${stopCfg.w === w ? ' selected' : ''}>${esc(R.WLABEL[w])}</option>`).join('')}</select></label>
            ${isLocked ? `<button type="button" class="sm tm-reset-btn" data-tclear="${esc(curDay)}|${pi}">Giờ tự động</button>` : ''}
          </div>
          ${altPairHtml(stopCfg, pi)}
          <div class="acts">
            <button type="button" class="sm swap-trigger" data-alt="${esc(curDay)}|${pi}|${esc(st.id)}">Đổi quán khác</button>
            <a class="btn sm maps-btn" target="_blank" rel="noopener noreferrer" href="${esc(gmPlace(st))}" title="Mở trên Google Maps">${ICO_PIN}<span>Maps</span></a>
            <button type="button" class="sm btn-del" data-rm="${esc(curDay)}|${pi}">Bỏ</button>
          </div>
          <div class="alt-panel" id="alt-${esc(curDay)}-${pi}" hidden></div>
        </div>
      </div>`;
    };

    const arrivalCardHtml = () => {
      if (!D.tripLogistics) return '';
      if (di === 0) {
        const g2 = D.tripLogistics.group2, g1 = D.tripLogistics.group1;
        const subUrl = okUrl(D.homeSub?.link) ? D.homeSub.link : gmPlace(D.homeSub);
        return `<details class="arrival-card">
          <summary class="arrival-sum"><span><b>Lịch tập trung 11/1 → 12/1</b> <small>2 nhóm · Home phụ L'amie</small></span><span class="arrival-cta">Xem ▾</span></summary>
          <div class="arrival-grid">
            <div class="arr-item">
              <strong>${esc(g2.title)}</strong>
              <span class="arr-who">${esc(g2.members)}</span>
              <span class="arr-note">${esc(g2.note)}</span>
              <div class="arr-acts"><a class="btn sm maps-btn" target="_blank" rel="noopener noreferrer" href="${esc(subUrl)}">${ICO_PIN}<span>Home phụ · L'amie</span></a></div>
            </div>
            <div class="arr-item">
              <strong>${esc(g1.title)}</strong>
              <span class="arr-who">${esc(g1.members)}</span>
              <span class="arr-note">${esc(g1.note)}</span>
            </div>
          </div>
        </details>`;
      }
      if (di === 2 && D.tripLogistics.departure) {
        const dep = D.tripLogistics.departure;
        return `<details class="arrival-card">
          <summary class="arrival-sum"><span><b>Lịch về 14/1 → 15/1</b> <small>Sang nhà Thạch → về SG</small></span><span class="arrival-cta">Xem ▾</span></summary>
          <div class="arr-item" style="margin-top:8px">
            <strong>${esc(dep.title)}</strong>
            <span class="arr-who">${esc(dep.members)}</span>
            <span class="arr-note">${esc(dep.note)}</span>
          </div>
        </details>`;
      }
      return '';
    };

    // Chế độ 1: Hiện các địa điểm (ghim) trước, chưa tính hay vẽ đường nối
    renderWeather();
    if (!built) {
      curRes = null;
      const { bySess, flat: rawStops } = orderedRawStops(curDay);

      let h = dayBriefHtml(undefined, { morn: bySess.morn.length, aft: bySess.aft.length, eve: bySess.eve.length });
      h += arrivalCardHtml();
      const startVal = toHHMM(pl.startT ?? 480);
      h += `<div class="home-strip"><button type="button" class="tm-pill" data-timepick="start|${esc(curDay)}" data-val="${startVal}" aria-label="Chọn giờ xuất phát">${ICO_CLOCK}<span>${startVal}</span></button><span class="n home-n">H</span><span class="home-txt">Xuất phát · ${esc(H.masked ? 'Home chính' : H.name)}</span></div>`;

      for (const sk of ['morn', 'aft', 'eve']) {
        const items = bySess[sk];
        h += `<div class="session-head ${sk}" id="sess-${sk}">
        <span class="s-title">${SESSIONS[sk].icon}<span>${SESSIONS[sk].label}</span><span class="s-meta">${SESSIONS[sk].range}</span></span>
        <button type="button" class="sess-add-btn" data-sadd="${esc(curDay)}|${sk}" aria-label="Thêm điểm vào ${SESSIONS[sk].label}">+ Thêm</button>
      </div>
      <div class="alt-panel sess-picker" id="sadd-${esc(curDay)}-${sk}" hidden></div>`;
        if (!items.length) {
          h += `<button type="button" class="sess-empty-btn ${sk}" data-sadd="${esc(curDay)}|${sk}">+ Thêm điểm ${SESSIONS[sk].label.toLowerCase()}</button>`;
          continue;
        }
        if (sk === 'eve' && items.length > 2) {
          h += `<div class="eve-limit-note">Buổi tối nên giữ tối đa 2 điểm để kịp nghỉ ngơi.</div>`;
        }
        h += '<div class="stop-stack">';
        for (const { s, st, pi, idx } of items) {
          const curStay = Number(s.stay) > 0 ? Number(s.stay) : (R.STAY[st.cat] || 60);
          const timeVal = typeof s.at === 'number' ? toHHMM(s.at) : '';
          const sessHint = sk === 'morn' ? '08:00' : sk === 'aft' ? '14:00' : '19:00';
          h += stopCardHtml({ st, stopCfg: s, pi, idx, sk, timeVal, timeHint: sessHint, isLocked: typeof s.at === 'number', curStay, openConflict: false, late: 0, isHl: false });
        }
        h += '</div>';
      }

      h += `<div class="home-strip home-end"><span class="tm-static">—</span><span class="n home-n">H</span><div class="home-txt"><span>${di === 2 ? 'Tối 14/1 · Sang nhà Thạch (Xào Bò)' : 'Về Home chính'}</span>${di === 2 ? '<small>Tối 15/1 xuất phát Đà Lạt → Sài Gòn về</small>' : ''}</div></div>`;
      h += corridorBoxHtml(curDay);
      $('daylist').innerHTML = h;
      const wp = rawStops.map(x => gmQuery(x.st)).join('|');
      $('b-all').href = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(gmQuery(H))}&destination=${encodeURIComponent(gmQuery(H))}${wp ? '&waypoints=' + encodeURIComponent(wp) : ''}&travelmode=two-wheeler`;
      drawPinsOnly(curDay);
      return;
    }

    // Chế độ 2: Đã bấm "Tạo đường đi hợp lí" -> chạy OSRM + tối ưu + vẽ đường
    if (!$('daylist').children.length) $('daylist').innerHTML = '<p class="note">Đang tính đường đi…</p>';
    let res;
    try { res = await computeDay(curDay); } catch (e) { $('daylist').innerHTML = '<p>Không tính được lộ trình: ' + esc(e.message) + '</p>'; return; }
    if (my !== dayToken) return;
    curRes = res;
    const { stops, best, seq, legs } = res;

    const bySess = { morn: [], aft: [], eve: [] };
    best.sched.forEach((s, idx) => bySess[sessionOf(s.arr)].push({ s, idx }));

    const totalTravelMin = best.sched.reduce((a, s) => a + (Number(s.travel) || 0), 0) + (Number(best.back) || 0);
    let h = dayBriefHtml(best.totalDistKm, { morn: bySess.morn.length, aft: bySess.aft.length, eve: bySess.eve.length }, totalTravelMin);
    const hasLockedTime = pl.stops.some(s => typeof s.at === 'number');
    if (best.sched.length) {
      const apexPt = (best.apexSeqIdx > 0 && seq[best.apexSeqIdx]) ? seq[best.apexSeqIdx] : null;
      const apexTxt = apexPt ? ` · quay đầu "${esc(shortLabel(apexPt.name))}"` : '';
      if (best.grade === 'clean') {
        h += `<div class="route-grade clean"><span>✓ Tuyến đi thẳng 1 mạch${apexTxt}</span></div>`;
      } else if (best.grade === 'branch') {
        h += `<div class="route-grade branch"><span>✓ Thuận tuyến${apexTxt} · rẽ 1 nhánh gọn</span></div>`;
      } else {
        const badSeqIdx = best.badStopSeqIdxs?.[0];
        const badStop = (badSeqIdx && seq[badSeqIdx]) ? seq[badSeqIdx] : null;
        const reason = best.skipLoopbacks > 0 ? 'bỏ qua điểm gần hơn rồi vòng lại'
          : best.outboundBacktracks > 0 ? 'lùi lại giữa chiều đi'
            : best.returnTowardApex > 0 ? 'chạy ngược lại hướng cũ'
              : best.extraSpikes > 0 ? 'vòng ra–về nhiều lần'
                : best.revisits > 0 ? 'lặp điểm chiều về'
                  : 'cắt chéo tuyến';
        const better = badStop ? suggestBetterDay(badStop, curDay) : null;
        const badPi = badStop ? pl.stops.findIndex(x => x.id === badStop.key) : -1;
        const fixBtn = hasLockedTime
          ? `<button type="button" class="sm pri" data-optimize="${esc(curDay)}">Sắp thẳng lại</button>`
          : (better && badPi >= 0)
            ? `<button type="button" class="sm pri" data-shiftday="${esc(curDay)}|${badPi}|${esc(better.dk)}">Đưa sang Ngày ${DAYS.indexOf(better.dk) + 1}</button>`
            : '';
        h += `<div class="route-warn"><span>Ngược tuyến (${reason}${badStop ? ' · ' + esc(badStop.name) : ''})</span>${fixBtn}</div>`;
      }
    }

    h += arrivalCardHtml();
    const startValR = toHHMM(best.startT);
    h += `<div class="home-strip"><button type="button" class="tm-pill" data-timepick="start|${esc(curDay)}" data-val="${startValR}" aria-label="Chọn giờ xuất phát">${ICO_CLOCK}<span>${startValR}</span></button><span class="n home-n">H</span><span class="home-txt">Xuất phát · ${esc(H.masked ? 'Home chính' : H.name)}</span></div>`;

    for (const sk of ['morn', 'aft', 'eve']) {
      const items = bySess[sk];
      h += `<div class="session-head ${sk}" id="sess-${sk}">
      <span class="s-title">${SESSIONS[sk].icon}<span>${SESSIONS[sk].label}</span><span class="s-meta">${SESSIONS[sk].range}</span></span>
      <button type="button" class="sess-add-btn" data-sadd="${esc(curDay)}|${sk}" aria-label="Thêm điểm vào ${SESSIONS[sk].label}">+ Thêm</button>
    </div>
    <div class="alt-panel sess-picker" id="sadd-${esc(curDay)}-${sk}" hidden></div>`;

      if (!items.length) {
        h += `<button type="button" class="sess-empty-btn ${sk}" data-sadd="${esc(curDay)}|${sk}">+ Thêm điểm ${SESSIONS[sk].label.toLowerCase()}</button>`;
        continue;
      }
      if (sk === 'eve' && items.length > 2) {
        h += `<div class="eve-limit-note">Buổi tối nên giữ tối đa 2 điểm để kịp nghỉ ngơi.</div>`;
      }

      h += '<div class="stop-stack">';
      for (const { s, idx } of items) {
        const st = stops[s.i], l = legs[idx], from = seq[idx], to = seq[idx + 1], pi = pl.stops.findIndex(x => x.id === st.key);
        const curStay = s.stay || R.STAY[st.cat] || 60;
        const arrValR = toHHMM(s.arr);
        h += `<div class="leg leg-slim" data-leg="${idx}"><span class="leg-rail" aria-hidden="true"></span><div class="info"><span class="leg-chip"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 18H15l-2-8h-3M14 6h3l1 9"/></svg><b>${R.fmtDur(s.travel)}</b> · ${(l.dist / 1000).toFixed(1)} km</span><span class="leg-live">Đang đi</span><a class="leg-dir" target="_blank" rel="noopener noreferrer" href="${esc(gmDir(from, to))}">Chỉ đường ↗</a>${s.waited >= 90 ? `<span class="leg-wait">nghỉ ${R.fmtDur(s.waited)}${curDay === 'd1' ? ' · nhận phòng 14h' : ''}</span>` : s.waited ? `<span class="leg-wait">chờ ${R.fmtDur(s.waited)}</span>` : ''}</div></div>`;
        h += stopCardHtml({ st, stopCfg: pl.stops[pi], pi, idx, sk, timeVal: arrValR, timeHint: '', isLocked: Boolean(s.customAt), curStay, openConflict: Boolean(s.openConflict), late: s.late || 0, isHl: hlIdx === idx });
      }
      h += '</div>';
    }

    const lastL = legs[legs.length - 1];
    const backFrom = seq.length >= 2 ? seq[seq.length - 2] : H;
    if (best.sched.length) {
      h += `<div class="leg leg-slim" data-leg="${best.sched.length}"><span class="leg-rail" aria-hidden="true"></span><div class="info"><span class="leg-chip"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 18H15l-2-8h-3M14 6h3l1 9"/></svg><b>${R.fmtDur(best.back)}</b> về · ${(lastL ? (lastL.dist / 1000).toFixed(1) : '0.0')} km</span><span class="leg-live">Đang về</span><a class="leg-dir" target="_blank" rel="noopener noreferrer" href="${esc(gmDir(backFrom, H))}">Chỉ đường ↗</a></div></div>`;
    }
    h += `<div class="home-strip home-end"><span class="tm-static">${R.fmtTime(best.end)}</span><span class="n home-n">H</span><div class="home-txt"><span>${di === 2 ? 'Tối 14/1 · Sang nhà Thạch (Xào Bò)' : 'Về Home chính'}</span>${di === 2 ? `<small>Tối 15/1 xuất phát Đà Lạt → Sài Gòn về${best.over ? ' · Về quá 23:00' : ''}</small>` : (best.over ? '<small>Về quá 23:00</small>' : '')}</div></div>`;
    h += corridorBoxHtml(curDay);

    $('daylist').innerHTML = h;
    $('b-all').href = allUrl(res);
    drawMap(res);
  }
  function allUrl(res) {
    const wp = res.seq.slice(1, -1).map(gmQuery).join('|');
    const o = res.seq[0], d = res.H;
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(gmQuery(o))}&destination=${encodeURIComponent(gmQuery(d))}${wp ? '&waypoints=' + encodeURIComponent(wp) : ''}&travelmode=two-wheeler`;
  }
  async function savePlan(dk, stops) {
    const pl = planOf(dk);
    return put('plan', dk, { start: pl.start, startT: pl.startT, stops });
  }
  async function addStopToDay(id, dk) {
    const pl = planOf(dk);
    if (pl.stops.length >= 9) { toast('Mỗi ngày tối đa 9 điểm.', 'err'); return false; }
    const usedDay = DAYS.find(d => planOf(d).stops.some(s => s.id === id));
    if (usedDay) { toast(`Điểm này đã có ở Ngày ${DAYS.indexOf(usedDay) + 1}.`, 'err'); return false; }
    const p = pmap()[id]; if (!p) return false;
    const w = p.w === 'dawn' && dk !== 'd1' ? 'day' : (p.w || 'day');
    const ok = await savePlan(dk, pl.stops.concat([{ id, w }]));
    if (ok) toast(`Đã thêm "${p.name}" vào Ngày ${DAYS.indexOf(dk) + 1}`, 'ok');
    return ok;
  }

  // ---------- các tab khác ----------
  function renderHead() {
    $('who-name').textContent = me ? 'Bạn: ' + mname(me) : 'Chưa chọn tên';
  }
  function renderPlaces() {
    renderTopPicks();
    const list = allPlaces();

    const sortEl = $('place-sort');
    if (sortEl && sortEl.value !== placeSort) sortEl.value = placeSort;

    const counts = { all: list.length, nightview: list.filter(p => p.nightView).length, rain: list.filter(p => p.rain).length, approx: list.filter(p => p.approx).length };
    for (const cid of Object.keys(CATS)) counts[cid] = list.filter(p => p.cat === cid).length;

    const fs = [['all', 'Tất cả']]
      .concat(Object.entries(CATS))
      .concat(counts.nightview ? [['nightview', 'View tối']] : [])
      .concat(counts.rain ? [['rain', 'Tránh mưa']] : [])
      .concat(counts.approx ? [['approx', 'Cần sửa vị trí']] : []);

    $('filters').innerHTML = fs.map(([id, n]) => `<button type="button" data-f="${id}" class="${filt === id ? 'on' : ''}">${esc(n)} <span class="f-cnt">${counts[id] || 0}</span></button>`).join('');

    const inPlan = new Map(); DAYS.forEach((d, i) => planOf(d).stops.forEach(s => inPlan.set(s.id, { dk: d, num: i + 1 })));
    const qn = norm(searchQ.trim());
    const matchQ = p => !qn || norm(placeSearchBlob(p)).includes(qn);
    let fallbackAll = false;
    let shown = list.filter(p => {
      const matchFilt = filt === 'all' || (filt === 'nightview' ? !!p.nightView : filt === 'rain' ? !!p.rain : filt === 'approx' ? !!p.approx : p.cat === filt);
      return matchFilt && matchQ(p);
    }).map(p => ({ p, v: votesFor(p.id) }));
    if (qn && !shown.length && filt !== 'all') {
      const allHits = list.filter(matchQ).map(p => ({ p, v: votesFor(p.id) }));
      if (allHits.length) {
        shown = allHits;
        fallbackAll = true;
      }
    }

    const subEl = $('places-sub');
    if (subEl) {
      subEl.textContent = qn ? `${shown.length}/${list.length} kết quả` : `${list.length} địa điểm`;
    }

    if (placeSort === 'price-asc') shown.sort((a, b) => avgP(a.p) - avgP(b.p) || b.p.trust - a.p.trust);
    else if (placeSort === 'price-desc') shown.sort((a, b) => avgP(b.p) - avgP(a.p) || b.p.trust - a.p.trust);
    else if (placeSort === 'zone') shown.sort((a, b) => String(a.p.zone).localeCompare(String(b.p.zone)) || b.p.trust - a.p.trust);
    else shown.sort((a, b) => b.v.net - a.v.net || b.p.trust - a.p.trust || a.p.name.localeCompare(b.p.name, 'vi'));

    const stayed = cfgStay();
    const fallbackNote = fallbackAll
      ? `<div class="search-fallback-note">Không có trong mục đang lọc — đang hiện <b>${shown.length}</b> kết quả trong tất cả ${list.length} địa điểm. <button type="button" class="link-btn" data-f="all">Về Tất cả</button></div>`
      : '';
    $('places').innerHTML = fallbackNote + (shown.map(({ p, v }) => {
      const my = S.votes[me]?.v?.[p.id] || 0, planHit = inPlan.get(p.id);
      const dayNum = planHit?.num || 0;
      const priceLabel = p.p[1] ? k(p.p[0]) + (p.p[1] !== p.p[0] ? '–' + k(p.p[1]) : '') + '/người' : 'Miễn phí';
      const hintLine = (p.cat === 'an' || p.cat === 'nhau') && p.menu?.length
        ? `Menu: ${p.menu[0].n} (${p.menu[0].p})`
        : p.cat === 'cafe' && p.view
          ? `View: ${p.view.slice(0, 72)}${p.view.length > 72 ? '…' : ''}`
          : (p.cat === 'may' || p.cat === 'checkin') && p.tickets?.length
            ? `Vé: ${p.tickets[0].n} — ${p.tickets[0].p}`
            : '';
      return `<div class="card place${dayNum ? ' in-plan' : ''}">
      <div class="place-media-row">
        <img class="place-thumb" data-detail="${esc(p.id)}" src="${esc(placeImg(p))}" alt="${esc(p.name)}" width="84" height="84" loading="lazy" decoding="async" title="Bấm xem chi tiết" onerror="this.onerror=null;this.src=window.__dlImgFb">
        <div class="place-media-body">
          <div class="place-top">
            <span class="tag cat-tag">${esc(CATS[p.cat] || 'Địa điểm')}</span>
            ${p.nightView ? '<span class="tag night-tag">View tối</span>' : ''}
            ${p.trust === 3 ? '<span class="tag t3">Uy tín cao</span>' : ''}
            ${p.rain ? '<span class="tag rain-tag">Trong nhà</span>' : ''}
            ${dayNum ? `<button type="button" class="tag inplan tag-jump" data-gotoday="${esc(planHit.dk)}|${esc(p.id)}" title="Xem trên Lộ trình Ngày ${dayNum}">Ngày ${dayNum} ↗</button>` : ''}
            ${R.hav(homePoint(), p) > 8 ? `<span class="tag ap" title="Điểm ngoài trung tâm Đà Lạt">Xa trung tâm (~${Math.round(R.hav(homePoint(), p) * 1.45)} km)</span>` : ''}
            ${p.approx ? '<span class="tag ap">Gần đúng</span>' : ''}
            ${p.custom ? `<span class="tag">${esc(mname(p.by))} thêm</span>` : ''}
          </div>
          <h3 class="clickable-detail" data-detail="${esc(p.id)}">${esc(p.name)}</h3>
          <div class="place-meta-row">
            <span class="p-price">${esc(priceLabel)}</span>
            <span class="meta">${esc(p.open)}</span>
          </div>
          <div class="meta">${esc(p.addr || D.zones[p.zone] || '')}</div>
        </div>
      </div>
      ${hintLine ? `<div class="place-hint-line">${esc(hintLine)}</div>` : ''}
      <p>${esc(p.note)}</p>
      <div class="row" style="font-size:13px"><button type="button" class="sm link-detail-btn" data-detail="${esc(p.id)}">${(p.cat === 'an' || p.cat === 'nhau') ? 'Xem menu & ảnh' : p.cat === 'cafe' ? 'Xem view & giá' : 'Xem giá vé & ảnh'}</button><a href="${esc(gmPlace(p))}" target="_blank" rel="noopener noreferrer">Google Maps</a>${okUrl(p.src) ? ` · <a href="${esc(p.src)}" target="_blank" rel="noopener noreferrer">Nguồn</a>` : ''}${p.custom ? ` · <button type="button" class="sm btn-del" data-delplace="${esc(p.id.slice(2))}">Xoá</button>` : ''}</div>
      ${p.approx ? `<div class="apfix"><input type="text" id="fix-${esc(p.id)}" placeholder="Dán link Maps để sửa vị trí" aria-label="Link Maps của ${esc(p.name)}"><button type="button" class="sm" data-fix="${esc(p.id)}">Lưu</button></div>` : ''}
      ${!dayNum ? `<div class="day-quick"><span>Thêm vào:</span>${DAYS.map((d, i) => `<button type="button" data-qadd="${esc(p.id)}|${d}">+ Ngày ${i + 1}</button>`).join('')}</div>` : ''}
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
    return { items, total: sub * (1 + F.buffer), stay };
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
    $('stay-now').textContent = H.name;
    const smEl = $('stay-meta');
    if (smEl) {
      const subTxt = D.homeSub ? ` · Home phụ (11/1): ${D.homeSub.name} (${D.homeSub.addr})` : '';
      smEl.textContent = (H.masked
        ? `Home chính đã ẩn tên & địa chỉ chính xác (vùng trung tâm) · tạm tính 150k/người/đêm (300k cho ${F.nights} đêm)`
        : `Vị trí đã chốt · tạm tính 150k/người/đêm (300k cho ${F.nights} đêm)`) + subTxt + '.';
    }
  }

  // Định dạng & tính toán tiền tệ kiểu Việt Nam (đơn vị k, hỗ trợ hàm =500+300, 200x2, (150+50)x3)
  // Chuỗi chứa chữ (vd: "Xe Sài Gòn", "Xăng xe", "200xe") trả null -> KHÔNG tính chữ x là phép nhân
  const hasMathOp = raw => /^[=]|[xX×*+\-\/()]/.test(String(raw ?? '').trim());

  function evalMoneyExpr(raw) {
    let s = String(raw ?? '').trim().replace(/^=+/, '').trim();
    if (!s) return 0;
    // Chỉ bỏ đơn vị "k" đứng sau số (vd "200k x 2" -> "200 x 2")
    s = s.replace(/(\d)\s*[kK](?![a-zA-ZÀ-ỹ])/g, '$1');
    // Chỉ đổi x / X / × sang * khi nằm giữa 2 toán hạng số hoặc ngoặc (vd "200x2", "(1+2)x3", "2x3x4")
    s = s.replace(/([\d)])\s*[xX×]\s*(?=[\d(])/g, '$1*');
    // Nếu còn bất kỳ chữ cái nào -> là text (không phải phép tính)
    if (/[a-zA-ZÀ-ỹ]/.test(s)) return null;
    // Chuẩn hoá dấu phân cách hàng nghìn VN (vd 3.000 -> 3000) và dấu phẩy thập phân (2,5 -> 2.5)
    s = s.replace(/\d{1,3}(?:\.\d{3})+(?!\d)/g, m => m.replace(/\./g, '')).replace(/,/g, '.').replace(/\s+/g, '');
    if (!s || /[^0-9.+\-*/()]/.test(s)) return null;

    let i = 0;
    const peek = () => s[i];
    const parseNumber = () => {
      const start = i;
      let dots = 0;
      while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
        if (s[i] === '.') dots++;
        if (dots > 1) return NaN;
        i++;
      }
      if (i === start) return NaN;
      return Number(s.slice(start, i));
    };
    const parseFactor = () => {
      if (peek() === '+') { i++; return parseFactor(); }
      if (peek() === '-') { i++; return -parseFactor(); }
      if (peek() === '(') {
        i++;
        const v = parseExpr();
        if (peek() !== ')') return NaN;
        i++;
        return v;
      }
      return parseNumber();
    };
    const parseTerm = () => {
      let left = parseFactor();
      while (peek() === '*' || peek() === '/') {
        const op = s[i++];
        const right = parseFactor();
        if (!Number.isFinite(right)) return NaN;
        left = op === '*' ? left * right : (right === 0 ? NaN : left / right);
      }
      return left;
    };
    const parseExpr = () => {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = s[i++];
        const right = parseTerm();
        if (!Number.isFinite(right)) return NaN;
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };
    const res = parseExpr();
    if (i !== s.length || !Number.isFinite(res)) return null;
    return res <= 0 ? 0 : Math.round(res * 10) / 10;
  }

  function parseK(str) {
    const expr = evalMoneyExpr(str);
    if (expr !== null) return expr;
    let s = String(str ?? '').trim().toLowerCase().replace(/(\d)\s*k\b/g, '$1').replace(/\s+/g, '');
    if (!s) return 0;
    s = s.replace(/^[+-]+/, '').replace(/\d{1,3}(?:\.\d{3})+(?!\d)/g, m => m.replace(/\./g, '')).replace(/,/g, '.');
    if (/[^0-9.]/.test(s)) return 0;
    const v = Number(s);
    if (!Number.isFinite(v) || v <= 0) return 0;
    return Math.round(v * 10) / 10;
  }
  function fmtKInput(n) {
    const v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return '';
    const rounded = Math.round(v * 10) / 10;
    const [intPart, decPart] = String(rounded).split('.');
    const withDots = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return withDots + (decPart ? ',' + decPart : '');
  }
  function formatLiveKInput(raw) {
    const str = String(raw ?? '');
    if (hasMathOp(str)) {
      return str.replace(/^-+/, '').replace(/[^0-9.,=xX×*+\-\/() ]/g, '');
    }
    let s = str.replace(/[^0-9,]/g, '');
    const commaIdx = s.indexOf(',');
    let intPart = commaIdx >= 0 ? s.slice(0, commaIdx) : s;
    const decPart = commaIdx >= 0 ? s.slice(commaIdx + 1).replace(/,/g, '').slice(0, 1) : null;
    intPart = intPart.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return intPart + (decPart !== null ? ',' + decPart : '');
  }
  function fmtSheetNum(n) { return fmtKInput(n); }
  function fmtMoneyK(n) {
    const v = Math.max(0, Number(n) || 0);
    if (v < 0.05) return '0';
    return Math.round(v).toLocaleString('vi-VN') + 'k';
  }
  function fmtSurplusCell(sur) {
    if (sur === null || sur === undefined) return { html: '—', cls: 'num sur-none' };
    if (sur > 0.4) return { html: `<span class="sur-pill ok">Dư ${esc(k(sur))}</span>`, cls: 'num sur-ok' };
    if (sur < -0.4) return { html: `<span class="sur-pill warn">Thiếu ${esc(k(Math.abs(sur)))}</span>`, cls: 'num sur-warn' };
    return { html: '<span class="sur-pill even">Đủ</span>', cls: 'num sur-even' };
  }
  // Trạng thái đóng tiền linh hoạt từng người / từng mục (tiền không bắt buộc)
  const STATUS_CYCLE = ['', 'paid', 'short', 'skip'];
  const STATUS_META = {
    '': { label: 'Chưa', cls: 'st-pend' },
    paid: { label: 'Đủ ✓', cls: 'st-paid' },
    short: { label: 'Thiếu', cls: 'st-short' },
    skip: { label: 'Không cần', cls: 'st-skip' }
  };
  function getCellStatus(r, mid) {
    const explicit = r?.status?.[mid];
    if (explicit === 'paid' || explicit === 'short' || explicit === 'skip' || explicit === '') return explicit;
    return r?.paid?.[mid] ? 'paid' : '';
  }
  function sheetRowsSorted() {
    return Object.entries(S.sheet || {})
      .filter(([, r]) => r && typeof r === 'object')
      .sort((a, b) => {
        const oa = typeof a[1].ord === 'number' ? a[1].ord : (a[1].at || 0);
        const ob = typeof b[1].ord === 'number' ? b[1].ord : (b[1].at || 0);
        return oa !== ob ? oa - ob : ((a[1].at || 0) - (b[1].at || 0));
      });
  }
  async function persistRowOrder(orderedEntries) {
    const tasks = [];
    orderedEntries.forEach(([id, r], idx) => {
      const nextOrd = idx * 100;
      if (r.ord !== nextOrd) {
        tasks.push(put('sheet', id, { ...r, ord: nextOrd }));
      }
    });
    if (tasks.length) await Promise.all(tasks);
  }
  async function reorderSheetRow(fromId, toId, placeAfter = false) {
    if (!fromId || !toId || fromId === toId) return;
    const rows = sheetRowsSorted();
    const fi = rows.findIndex(([id]) => id === fromId);
    const ti = rows.findIndex(([id]) => id === toId);
    if (fi < 0 || ti < 0) return;
    const [moved] = rows.splice(fi, 1);
    let ins = rows.findIndex(([id]) => id === toId);
    if (placeAfter) ins++;
    rows.splice(Math.max(0, ins), 0, moved);
    await persistRowOrder(rows);
    toast(`Đã chuyển "${moved[1].item || 'Mục chi'}" sang vị trí ${ins + 1}`, 'ok');
  }
  async function reorderSheetRowByIndex(fromIdx, toIdx) {
    const rows = sheetRowsSorted();
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= rows.length || toIdx >= rows.length || fromIdx === toIdx) return;
    const [moved] = rows.splice(fromIdx, 1);
    rows.splice(toIdx, 0, moved);
    await persistRowOrder(rows);
    toast(`Đã chuyển "${moved[1].item || 'Mục chi'}" sang vị trí ${toIdx + 1}`, 'ok');
  }
  function computeSheetTotals(ms, rows) {
    const bal = {}, colSums = {}, colActuals = {}, colSurplus = {};
    const colPaidCnt = {}, colReqCnt = {}, colShortCnt = {}, colSkipCnt = {};
    const memStats = {};
    ms.forEach(m => {
      bal[m.id] = 0;
      memStats[m.id] = { paid: 0, short: 0, skip: 0, pending: 0 };
    });
    let grand = 0, grandActual = 0, grandSurplus = 0, hasAnyActual = false;
    for (const [id, r] of rows) {
      const vals = r.vals || {};
      let cs = 0, pc = 0, rc = 0, sc = 0, skc = 0;
      for (const m of ms) {
        const v = Math.max(0, Number(vals[m.id]) || 0);
        bal[m.id] += v;
        cs += v;
        grand += v;
        const st = getCellStatus(r, m.id);
        if (st === 'skip') { skc++; memStats[m.id].skip++; }
        else {
          rc++;
          if (st === 'paid') { pc++; memStats[m.id].paid++; }
          else if (st === 'short') { sc++; memStats[m.id].short++; }
          else memStats[m.id].pending++;
        }
      }
      const act = Math.max(0, Number(r.actual) || 0);
      colSums[id] = cs;
      colActuals[id] = act;
      colPaidCnt[id] = pc;
      colReqCnt[id] = rc;
      colShortCnt[id] = sc;
      colSkipCnt[id] = skc;
      if (act > 0) {
        const sur = Math.round((cs - act) * 10) / 10;
        colSurplus[id] = sur;
        grandActual += act;
        grandSurplus += sur;
        hasAnyActual = true;
      } else {
        colSurplus[id] = null;
      }
    }
    grandSurplus = Math.round(grandSurplus * 10) / 10;
    return {
      bal, colSums, colActuals, colSurplus,
      colPaidCnt, colReqCnt, colShortCnt, colSkipCnt, memStats,
      grand, grandActual, grandSurplus, hasAnyActual
    };
  }
  function renderCostKpis(ms, totals, colsCount, rows) {
    const kpiEl = $('cost-kpis');
    if (!kpiEl) return;
    const { bal, memStats, grand, grandActual, grandSurplus, hasAnyActual } = totals;
    const perAvg = ms.length ? grand / ms.length : 0;
    const hasMe = me && Object.prototype.hasOwnProperty.call(bal, me);
    const myVal = hasMe ? (bal[me] || 0) : 0;
    const mySt = hasMe ? (memStats[me] || { paid: 0, skip: 0, short: 0, pending: 0 }) : null;
    const myReq = mySt ? Math.max(0, colsCount - mySt.skip) : colsCount;
    const surCls = !hasAnyActual ? '' : grandSurplus > 0.4 ? 'kpi-surplus-ok' : grandSurplus < -0.4 ? 'kpi-surplus-warn' : '';
    const surTxt = !hasAnyActual ? '0k' : grandSurplus > 0.4 ? 'Dư ' + k(grandSurplus) : grandSurplus < -0.4 ? 'Thiếu ' + k(Math.abs(grandSurplus)) : '0k';
    const surValCls = !hasAnyActual ? '' : grandSurplus > 0.4 ? 'ok' : grandSurplus < -0.4 ? 'warn-txt' : '';
    const fourthCard = hasMe
      ? `<div class="kpi-card is-me" data-kpi-me="1">
        <span class="kpi-lbl">Của bạn (${esc(mname(me))})</span>
        <strong class="kpi-val">${myVal > 0.4 ? k(myVal) : '0k'}</strong>
        <span class="kpi-sub">${mySt.paid}/${myReq} Đủ${mySt.skip ? ` · ${mySt.skip} miễn` : ''}</span>
      </div>`
      : `<div class="kpi-card">
        <span class="kpi-lbl">Mục chi</span>
        <strong class="kpi-val">${colsCount}</strong>
        <span class="kpi-sub">mục</span>
      </div>`;
    kpiEl.innerHTML = `
    <div class="kpi-card">
      <span class="kpi-lbl">Tổng đóng</span>
      <strong class="kpi-val">${grand > 0.4 ? k(grand) : '0k'}</strong>
      <span class="kpi-sub">${grand > 0.4 ? `≈ ${k(perAvg)}/người` : '—'}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-lbl">Thực chi</span>
      <strong class="kpi-val">${hasAnyActual ? k(grandActual) : '—'}</strong>
      <span class="kpi-sub">${hasAnyActual ? 'cả nhóm' : '—'}</span>
    </div>
    <div class="kpi-card ${surCls}" data-kpi-surplus="1">
      <span class="kpi-lbl">Quỹ dư</span>
      <strong class="kpi-val ${surValCls}">${surTxt}</strong>
      <span class="kpi-sub">${hasAnyActual ? 'Tổng đóng − Thực chi' : '—'}</span>
    </div>
    ${fourthCard}`;
  }
  function renderSheetSummary(ms, totals, cols) {
    const rows = cols || [];
    renderCostKpis(ms, totals, rows.length, rows);

    const { bal, colSums, colActuals, colSurplus, colPaidCnt, colReqCnt, colShortCnt, colSkipCnt, memStats, grand, grandActual, grandSurplus, hasAnyActual } = totals;
    const avgPer = ms.length ? grand / ms.length : 0;
    const maxBal = Math.max(...ms.map(m => bal[m.id] || 0), 1);

    const memPill = $('xls-mem-pill');
    if (memPill) memPill.textContent = grand > 0.4 ? `TB ${k(avgPer)}/ng` : `${ms.length} thành viên`;

    const memList = $('xls-mem-list');
    if (memList) {
      if (!ms.length) {
        memList.innerHTML = '<div class="xdetail-empty">Chưa có thành viên.</div>';
      } else {
        memList.className = 'xmem-list';
        memList.innerHTML = ms.map(m => {
          const isMe = m.id === me;
          const v = bal[m.id] || 0;
          const st = memStats?.[m.id] || { paid: 0, short: 0, skip: 0, pending: 0 };
          const pct = grand > 0.4 ? Math.round((v / grand) * 100) : 0;
          const w = grand > 0.4 ? Math.max(4, Math.round((v / maxBal) * 100)) : 0;
          const badges = [
            `<span class="xb paid">${st.paid} Đủ ✓</span>`,
            st.short ? `<span class="xb short">${st.short} Thiếu</span>` : '',
            st.skip ? `<span class="xb skip">${st.skip} Không cần</span>` : '',
            st.pending ? `<span class="xb">${st.pending} Chưa</span>` : ''
          ].filter(Boolean).join('');
          return `<div class="xmem-row${isMe ? ' is-me' : ''}">
            <div class="xmem-left">
              <span class="av-ava sm">${esc(initials(m.name))}</span>
              <div class="xmem-info">
                <span class="xmem-name">${esc(m.name)}${isMe ? ' <span class="me-pill">Bạn</span>' : ''}</span>
                <div class="xmem-badges">${badges}</div>
              </div>
            </div>
            <div class="xmem-right">
              <span class="xmem-val">${v > 0.4 ? k(v) : '0k'}</span>
              <span class="xmem-diff">${grand > 0.4 ? `${pct}% tổng đóng` : 'Tiền tuỳ chọn'}</span>
            </div>
            <div class="xmem-bar"><i style="width:${w}%"></i></div>
          </div>`;
        }).join('');
      }
    }

    const itemPill = $('xls-item-pill');
    if (itemPill) itemPill.textContent = `${rows.length} mục`;

    const itemList = $('xls-item-list');
    if (itemList) {
      if (!rows.length) {
        itemList.className = 'xitem-list';
        itemList.innerHTML = '<div class="xdetail-empty">Chưa có mục chi nào — bấm <b>+ Thêm mục</b> hoặc <b>Chia đều nhanh</b>.</div>';
      } else {
        const bannerHtml = hasAnyActual
          ? `<div class="surplus-banner ${grandSurplus < -0.4 ? 'warn' : 'ok'}">
              <span>Quỹ dư tổng = ${k(grand)} đóng − ${k(grandActual)} thực chi</span>
              <span>${grandSurplus > 0.4 ? 'Dư ' + k(grandSurplus) : grandSurplus < -0.4 ? 'Thiếu ' + k(Math.abs(grandSurplus)) : 'Vừa đủ'}</span>
            </div>`
          : '';
        const maxCol = Math.max(...rows.map(([id]) => colSums[id] || 0), 1);
        const rowsHtml = rows.map(([id, r], idx) => {
          const cs = colSums[id] || 0;
          const act = colActuals[id] || 0;
          const sur = colSurplus[id];
          const pc = colPaidCnt[id] || 0;
          const rc = colReqCnt?.[id] ?? ms.length;
          const sc = colShortCnt?.[id] || 0;
          const skc = colSkipCnt?.[id] || 0;
          const allPaid = rc > 0 && pc === rc;
          const pct = grand > 0.4 ? Math.round((cs / grand) * 100) : 0;
          const barW = cs > 0.4 ? Math.max(6, Math.round((cs / maxCol) * 100)) : 0;
          const sm = fmtSurplusCell(sur);
          return `<div class="xitem-row">
            <div class="xitem-top">
              <span class="xitem-name">${esc(r.item || 'Chưa đặt tên')}${r.date ? `<span class="xitem-date">· ${esc(r.date)}</span>` : ''}</span>
              <span class="xitem-nums">
                <span class="xitem-sum">${cs > 0.4 ? k(cs) : '0k'}</span>
                ${act > 0 ? sm.html : ''}
              </span>
            </div>
            <div class="xitem-bot">
              <span class="xitem-meta">
                <span class="xls-paid-cnt${allPaid ? ' full' : ''}">${pc}/${rc} Đủ ✓</span>
                ${sc ? `<span class="xb short">${sc} Thiếu</span>` : ''}
                ${skc ? `<span class="xb skip">${skc} Không cần</span>` : ''}
                ${act > 0 ? `<span>Thực chi: <b>${k(act)}</b></span>` : ''}
                ${grand > 0.4 && cs > 0.4 ? `<span>${pct}%</span>` : ''}
              </span>
              <span class="item-mini-bar" aria-hidden="true"><i style="width:${barW}%"></i></span>
            </div>
            ${r.note ? `<div class="xitem-note">${esc(r.note)}</div>` : ''}
          </div>`;
        }).join('');
        itemList.className = 'xitem-list';
        itemList.innerHTML = bannerHtml + rowsHtml;
      }
    }
  }
  function updateSplitPreview() {
    const amt = parseK($('xs-amt')?.value || '');
    const act = parseK($('xs-actual')?.value || '');
    const vndEl = $('xs-vnd');
    if (vndEl) vndEl.textContent = amt > 0 ? `= ${k(amt)}` : '';
    const surHintEl = $('xs-sur-hint');
    if (surHintEl) {
      if (act > 0 && amt > 0) {
        const diff = Math.round((amt - act) * 10) / 10;
        surHintEl.textContent = diff > 0.4 ? `→ Dư ${k(diff)}` : diff < -0.4 ? `→ Thiếu ${k(Math.abs(diff))}` : '→ Đủ';
        surHintEl.className = 'vnd-hint' + (diff < -0.4 ? ' warn-txt' : '');
      } else {
        surHintEl.textContent = act > 0 ? `= ${k(act)}` : '';
        surHintEl.className = 'vnd-hint';
      }
    }
    const prevEl = $('xs-preview');
    if (!prevEl) return;
    const forIds = [...document.querySelectorAll('#xs-for input:checked')].map(x => x.value);
    if (!(amt > 0)) {
      prevEl.textContent = 'Nhập tổng đóng để xem mức chia mỗi người.';
      prevEl.classList.remove('ready');
      return;
    }
    if (!forIds.length) {
      prevEl.textContent = 'Chọn ít nhất 1 thành viên để chia tiền.';
      prevEl.classList.remove('ready');
      return;
    }
    const share = amt / forIds.length;
    const surTxt = act > 0
      ? (() => {
        const diff = Math.round((amt - act) * 10) / 10;
        return diff > 0.4 ? ` · Vào quỹ dư: <b>+${k(diff)}</b>` : diff < -0.4 ? ` · Thiếu: <b>${k(Math.abs(diff))}</b>` : ' · Vừa đủ';
      })()
      : '';
    prevEl.innerHTML = `Tổng đóng <b>${k(amt)}</b> · Chia <b>${forIds.length} người</b> = <b>${k(share)}/người</b>${surTxt}`;
    prevEl.classList.add('ready');
  }
  function recalcExcelLive() {
    const table = $('xls-table');
    if (!table) return;
    const ms = members();
    const cols = sheetRowsSorted();
    const liveBal = {}, liveColSums = {}, liveColActuals = {}, liveColSurplus = {};
    const liveColPaidCnt = {}, liveColReqCnt = {}, liveColShortCnt = {}, liveColSkipCnt = {};
    const memStats = {};
    ms.forEach(m => { liveBal[m.id] = 0; memStats[m.id] = { paid: 0, short: 0, skip: 0, pending: 0 }; });
    let grand = 0, grandActual = 0, grandSurplus = 0, hasAnyActual = false;

    table.querySelectorAll('input[data-xcol^="m:"]').forEach(inp => {
      const val = parseK(inp.value);
      const mid = inp.dataset.xcol.slice(2);
      const cid = inp.dataset.xid;
      inp.classList.toggle('has-val', val > 0);
      grand += val;
      if (mid in liveBal) liveBal[mid] += val;
      liveColSums[cid] = (liveColSums[cid] || 0) + val;
    });
    for (const [cid, r] of cols) {
      const cs = liveColSums[cid] || 0;
      const actInp = table.querySelector(`input[data-xid="${CSS.escape(cid)}"][data-xcol="actual"]`);
      const act = actInp ? parseK(actInp.value) : Math.max(0, Number(r.actual) || 0);
      liveColActuals[cid] = act;
      let pc = 0, rc = 0, sc = 0, skc = 0;
      for (const m of ms) {
        const st = getCellStatus(r, m.id);
        if (st === 'skip') { skc++; memStats[m.id].skip++; }
        else {
          rc++;
          if (st === 'paid') { pc++; memStats[m.id].paid++; }
          else if (st === 'short') { sc++; memStats[m.id].short++; }
          else memStats[m.id].pending++;
        }
      }
      liveColPaidCnt[cid] = pc;
      liveColReqCnt[cid] = rc;
      liveColShortCnt[cid] = sc;
      liveColSkipCnt[cid] = skc;
      if (act > 0) {
        const sur = Math.round((cs - act) * 10) / 10;
        liveColSurplus[cid] = sur;
        grandActual += act;
        grandSurplus += sur;
        hasAnyActual = true;
      } else {
        liveColSurplus[cid] = null;
      }
      const csEl = table.querySelector(`[data-csum="${CSS.escape(cid)}"]`);
      if (csEl) {
        csEl.textContent = fmtMoneyK(cs);
        csEl.className = 'c-sum' + (cs > 0.4 ? ' total-val' : '');
        csEl.title = `=SUM(${ms.map(m => m.name).join(' + ')}) = ${k(cs)}`;
      }
      const surEl = table.querySelector(`[data-csur="${CSS.escape(cid)}"]`);
      if (surEl) {
        const sm = fmtSurplusCell(liveColSurplus[cid]);
        surEl.className = 'c-sur ' + sm.cls;
        surEl.innerHTML = sm.html;
        surEl.title = act > 0 ? `= Tổng đóng (${k(cs)}) − Thực chi (${k(act)}) = ${k(liveColSurplus[cid])}` : 'Nhập Thực chi để tự tính Phần dư';
      }
    }
    grandSurplus = Math.round(grandSurplus * 10) / 10;
    for (const m of ms) {
      const msEl = table.querySelector(`[data-msum="${CSS.escape(m.id)}"]`);
      if (msEl) msEl.textContent = fmtMoneyK(liveBal[m.id]);
    }
    const gEl = table.querySelector('[data-grand="1"]');
    if (gEl) {
      gEl.textContent = fmtMoneyK(grand);
      gEl.className = 'num' + (grand > 0.4 ? ' total-val' : '');
    }
    const gaEl = table.querySelector('[data-grand-actual="1"]');
    if (gaEl) gaEl.textContent = hasAnyActual ? fmtMoneyK(grandActual) : '—';
    const gsEl = table.querySelector('[data-grand-surplus="1"]');
    if (gsEl) {
      const gsm = fmtSurplusCell(hasAnyActual ? grandSurplus : null);
      gsEl.className = gsm.cls;
      gsEl.innerHTML = gsm.html;
    }
    renderSheetSummary(ms, {
      bal: liveBal, colSums: liveColSums, colActuals: liveColActuals, colSurplus: liveColSurplus,
      colPaidCnt: liveColPaidCnt, colReqCnt: liveColReqCnt, colShortCnt: liveColShortCnt, colSkipCnt: liveColSkipCnt, memStats,
      grand, grandActual, grandSurplus, hasAnyActual
    }, cols);
  }
  function renderExcel() {
    const table = $('xls-table');
    if (!table) return;
    const ms = members();
    const fb = $('xs-for');
    if (fb && fb.children.length !== ms.length) {
      fb.innerHTML = ms.map(m => `<label><input type="checkbox" value="${esc(m.id)}" checked> ${esc(m.name)}</label>`).join('');
    }

    const cols = sheetRowsSorted();
    const totals = computeSheetTotals(ms, cols);
    const { bal, colSums, colActuals, colSurplus, colPaidCnt, colReqCnt, grand, grandActual, grandSurplus, hasAnyActual } = totals;

    const thead = `<thead><tr>
    <th class="c-item">Mục chi</th>
    ${ms.map(m => {
      const isMe = m.id === me;
      return `<th class="c-mem-h${isMe ? ' is-me' : ''}"${isMe ? ' data-me-col="1"' : ''}>
        <span class="mem-head-cell">
          <span class="mem-nm">${esc(m.name)}</span>
          ${isMe ? '<span class="me-pill">Bạn</span>' : ''}
        </span>
      </th>`;
    }).join('')}
    <th class="c-sum" title="=SUM(các thành viên)">Tổng đóng</th>
    <th class="c-act">Thực chi</th>
    <th class="c-sur" title="=Tổng đóng − Thực chi">Phần dư</th>
  </tr></thead>`;

    const tbody = `<tbody>${cols.length
      ? cols.map(([id, r], rIdx) => {
        const pc = colPaidCnt[id] || 0;
        const rc = colReqCnt[id] ?? ms.length;
        const allPaid = rc > 0 && pc === rc;
        const s = colSums[id] || 0;
        const a = colActuals[id] || 0;
        const sur = colSurplus[id];
        const sm = fmtSurplusCell(sur);
        const sumFormulaTip = `=SUM(${ms.map(m => m.name).join(' + ')}) = ${k(s)}`;
        const surFormulaTip = a > 0 ? `= Tổng đóng (${k(s)}) − Thực chi (${k(a)}) = ${sur > 0.4 ? 'Dư ' + k(sur) : sur < -0.4 ? 'Thiếu ' + k(Math.abs(sur)) : '0k'}` : 'Nhập Thực chi để tự tính Phần dư';
        return `<tr data-xrow="${esc(id)}" class="${allPaid ? 'is-all-paid' : ''}">
          <td class="c-item">
            <div class="xls-row-top">
              <span class="drag-handle" title="Nắm kéo nguyên hàng để đổi thứ tự" aria-hidden="true">⋮⋮</span>
              <button type="button" class="row-st-btn${allPaid ? ' full' : ''}" data-xstall="${esc(id)}" title="Bấm để đánh dấu Đủ / Chưa cả dòng (giữ nguyên ai đang Không cần)">${allPaid ? 'Đủ ✓' : `${pc}/${rc}`}</button>
              <input type="text" class="xls-cell" data-xid="${esc(id)}" data-xcol="item" value="${esc(r.item || '')}" title="${esc(r.item || '')}" placeholder="Tên mục chi" aria-label="Tên mục chi">
              <button type="button" class="xls-del" data-xdel="${esc(id)}" title="Xoá mục chi này" aria-label="Xoá mục">×</button>
            </div>
            <div class="xls-row-meta">
              <input type="text" class="xls-cell xls-col-sub" data-xid="${esc(id)}" data-xcol="date" value="${esc(r.date || '')}" title="${esc(r.date || '')}" placeholder="Ngày" aria-label="Ngày">
              <span class="xls-paid-cnt${allPaid ? ' full' : ''}" data-xpcnt="${esc(id)}" title="Số người đã đóng / số người cần đóng">${pc}/${rc} Đủ</span>
            </div>
            <div class="xls-row-note">
              <input type="text" class="xls-cell xls-note-inp" data-xid="${esc(id)}" data-xcol="note" value="${esc(r.note || '')}" title="${esc(r.note || '')}" placeholder="Ghi chú…" aria-label="Ghi chú ${esc(r.item || '')}">
            </div>
          </td>
          ${ms.map(m => {
            const isMe = m.id === me;
            const v = Math.max(0, Number(r.vals?.[m.id]) || 0);
            const st = getCellStatus(r, m.id);
            const meta = STATUS_META[st] || STATUS_META[''];
            return `<td class="c-mem${isMe ? ' is-me' : ''}"><div class="xls-mem-cell ${meta.cls}"><input type="text" inputmode="text" class="xls-cell xls-num fmt-k${v > 0 ? ' has-val' : ''}" data-xid="${esc(id)}" data-xcol="m:${esc(m.id)}" value="${esc(fmtSheetNum(v))}" placeholder="${st === 'skip' ? '—' : '0'}" aria-label="${esc(m.name)} - ${esc(r.item || 'Mục chi')}"><button type="button" class="st-btn ${meta.cls}" data-xst="${esc(id)}|${esc(m.id)}" title="Bấm để đổi: Chưa → Đủ ✓ → Thiếu → Không cần">${meta.label}</button></div></td>`;
          }).join('')}
          <td class="c-sum${s > 0.4 ? ' total-val' : ''}" data-csum="${esc(id)}" title="${esc(sumFormulaTip)}">${fmtMoneyK(s)}</td>
          <td class="c-act"><input type="text" inputmode="text" class="xls-cell xls-actual fmt-k" data-xid="${esc(id)}" data-xcol="actual" value="${esc(fmtSheetNum(a))}" placeholder="—" aria-label="Thực chi ${esc(r.item || '')}"></td>
          <td class="c-sur ${sm.cls}" data-csur="${esc(id)}" title="${esc(surFormulaTip)}">${sm.html}</td>
        </tr>`;
      }).join('')
      : `<tr><td colspan="${ms.length + 4}" class="xls-empty-td">Bấm <b>+ Thêm mục</b> hoặc <b>Chia đều nhanh</b> để bắt đầu.</td></tr>`}</tbody>`;

    const grandSurMeta = fmtSurplusCell(hasAnyActual ? grandSurplus : null);
    const tfoot = `<tfoot>
    <tr class="tfoot-total">
      <td class="c-item" title="=SUM từng cột">TỔNG</td>
      ${ms.map(m => `<td class="num${m.id === me ? ' is-me' : ''}" data-msum="${esc(m.id)}" title="=SUM(${esc(m.name)})">${fmtMoneyK(bal[m.id] || 0)}</td>`).join('')}
      <td class="num${grand > 0.4 ? ' total-val' : ''}" data-grand="1" title="=SUM(Tổng đóng)">${fmtMoneyK(grand)}</td>
      <td class="num" data-grand-actual="1" title="=SUM(Thực chi)">${hasAnyActual ? fmtMoneyK(grandActual) : '—'}</td>
      <td class="num ${grandSurMeta.cls}" data-grand-surplus="1" title="=SUM(Phần dư)">${grandSurMeta.html}</td>
    </tr>
  </tfoot>`;

    table.innerHTML = thead + tbody + tfoot;
    renderSheetSummary(ms, totals, cols);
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
  document.querySelector('#sub-excel .xls-wrap')?.addEventListener('scroll', syncExcelScrollEdge, { passive: true });
  window.addEventListener('resize', syncExcelScrollEdge, { passive: true });
  function sheetExportPayload() {
    const ms = members(), cols = sheetRowsSorted();
    return {
      members: ms,
      rows: cols,
      totals: computeSheetTotals(ms, cols),
      getStatus: getCellStatus
    };
  }
  function copySettlementSummary() {
    const ms = members(), cols = sheetRowsSorted();
    const { bal, memStats, colSums, colActuals, colSurplus, grand, grandActual, grandSurplus, hasAnyActual } = computeSheetTotals(ms, cols);
    const lines = ['TỔNG HỢP CHI PHÍ ĐÀ LẠT 2027'];
    lines.push(`Tổng đóng: ${k(grand)}${ms.length ? ` (≈ ${k(grand / ms.length)}/người)` : ''}`);
    if (hasAnyActual) {
      lines.push(`Thực chi: ${k(grandActual)}`);
      lines.push(`Quỹ dư: ${grandSurplus > 0.4 ? 'Dư ' + k(grandSurplus) : grandSurplus < -0.4 ? 'Thiếu ' + k(Math.abs(grandSurplus)) : '0k'}`);
    }
    lines.push('');
    lines.push('Tổng từng người:');
    ms.forEach(m => {
      const st = memStats[m.id] || { paid: 0, short: 0, skip: 0 };
      const ex = [st.paid + ' Đủ', st.short ? st.short + ' Thiếu' : '', st.skip ? st.skip + ' Không cần' : ''].filter(Boolean).join(', ');
      lines.push(`- ${m.name}: ${bal[m.id] > 0.4 ? k(bal[m.id]) : '0k'} (${ex})`);
    });
    const nonZeroCols = cols.filter(([id]) => (colSums[id] || 0) > 0.4 || (colActuals[id] || 0) > 0.4);
    if (nonZeroCols.length) {
      lines.push('');
      lines.push('Chi tiết theo mục:');
      nonZeroCols.forEach(([id, r], idx) => {
        const act = colActuals[id] || 0;
        const sur = colSurplus[id];
        const extra = act > 0
          ? ` | thực chi ${k(act)} (${sur > 0.4 ? 'dư ' + k(sur) : sur < -0.4 ? 'thiếu ' + k(Math.abs(sur)) : 'đủ'})`
          : '';
        lines.push(`${idx + 1}. ${r.item || 'Mục chi'}${r.date ? ' (' + r.date + ')' : ''}: ${k(colSums[id])}${extra}`);
      });
    }
    const text = lines.join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('Đã sao chép tổng chi phí để dán Zalo', 'ok')).catch(() => toast('Không sao chép được', 'err'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Đã sao chép tổng chi phí', 'ok'); } catch { toast('Không sao chép được', 'err'); }
      ta.remove();
    }
  }
  function buildCsvText() {
    const ms = members(), cols = sheetRowsSorted();
    const { bal, colSums, colActuals, colSurplus, grand, grandActual, grandSurplus, hasAnyActual } = computeSheetTotals(ms, cols);
    const safeText = v => {
      const s = String(v ?? '');
      return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
    };
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lines = [['STT', 'Mục chi', 'Ngày', ...ms.map(m => safeText(m.name)), 'Tổng đóng (k)', 'Thực chi (k)', 'Phần dư (k)', 'Ghi chú'].map(q).join(',')];
    cols.forEach(([id, r], idx) => {
      lines.push([
        q(idx + 1),
        q(safeText(r.item || 'Mục chi')),
        q(safeText(r.date || '')),
        ...ms.map(m => {
          const v = Math.round(Math.max(0, Number(r.vals?.[m.id]) || 0) * 10) / 10;
          const st = getCellStatus(r, m.id);
          return q(v > 0 ? v : (st === 'skip' ? 'Không cần' : 0));
        }),
        q(Math.round((colSums[id] || 0) * 10) / 10),
        q(colActuals[id] ? Math.round(colActuals[id] * 10) / 10 : ''),
        q(colSurplus[id] === null ? '' : Math.round(colSurplus[id] * 10) / 10),
        q(safeText(r.note || ''))
      ].join(','));
    });
    lines.push([
      q(''),
      q('TỔNG'),
      q(''),
      ...ms.map(m => q(Math.round((bal[m.id] || 0) * 10) / 10)),
      q(Math.round(grand * 10) / 10),
      q(hasAnyActual ? Math.round(grandActual * 10) / 10 : ''),
      q(hasAnyActual ? Math.round(grandSurplus * 10) / 10 : ''),
      q('')
    ].join(','));
    return '\uFEFF' + lines.join('\r\n');
  }
  function exportExcelCsv() {
    const blob = new Blob([buildCsvText()], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'dalat2027-chiphi.csv';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    toast('Đã xuất file dalat2027-chiphi.csv', 'ok');
  }
  function buildTripSummaryText() {
    const P = pmap(), H = homePoint(), b = budget(), nMem = members().length;
    const cleanName = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    const lines = [
      `LỊCH TRÌNH ĐÀ LẠT 2027 (Tối 11/1 đi · ở 12–14/1 · Tối 14/1 về)`,
      `Chỗ ở: ${H.temp ? 'Chờ cập nhật vị trí home (tạm tính trung tâm)' : H.name}`,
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
  async function buildTripExportPayload() {
    const P = pmap(), H = homePoint(), b = budget(), nMem = members().length;
    const daysOut = [];
    for (let di = 0; di < DAYS.length; di++) {
      const dk = DAYS[di];
      const pl = planOf(dk);
      const dt = dayDate(di);
      let res = null;
      try {
        if (pl.stops.length && isRouteBuilt(dk)) res = await computeDay(dk);
      } catch {}
      const stopsOut = [];
      let estTotalKm = null;
      if (res && res.best && res.best.sched?.length) {
        res.best.sched.forEach((sc, idx) => {
          const st = res.stops[sc.i];
          const cfgS = pl.stops.find(x => x.id === st.key);
          const altP = cfgS?.alt ? P[cfgS.alt] : null;
          const leg = res.legs[idx];
          stopsOut.push({
            session: SESSIONS[sessionOf(sc.arr)]?.short || '',
            arrMin: sc.arr,
            stay: sc.stay || R.STAY[st.cat] || 60,
            name: st.name,
            cat: CATS[st.cat] || st.cat,
            zone: D.zones[st.zone] || '',
            avgCost: Math.round(avgP(st)),
            legKm: leg ? Math.round((leg.dist / 1000) * 10) / 10 : 0,
            legMin: Math.round(sc.travel || 0),
            altName: altP ? altP.name : '',
            open: st.open || '',
            addr: st.addr || '',
            note: st.note || '',
            mapsUrl: gmPlace(st)
          });
        });
      } else {
        const { flat } = orderedRawStops(dk);
        let prevPt = H, kmAcc = 0;
        flat.forEach(({ s, st }) => {
          const altP = s.alt ? P[s.alt] : null;
          const sk = sessionOfWindow(effW(s, dk));
          const legKm = Math.round(R.hav(prevPt, st) * R.FACTOR * 10) / 10;
          const legMin = legKm > 0.05 ? R.roundTravel((legKm / 26) * 3600) : 0;
          kmAcc += legKm;
          prevPt = st;
          stopsOut.push({
            session: SESSIONS[sk]?.short || '',
            arrMin: typeof s.at === 'number' ? s.at : null,
            stay: Number(s.stay) > 0 ? Number(s.stay) : (R.STAY[st.cat] || 60),
            name: st.name,
            cat: CATS[st.cat] || st.cat,
            zone: D.zones[st.zone] || '',
            avgCost: Math.round(avgP(st)),
            legKm,
            legMin,
            altName: altP ? altP.name : '',
            open: st.open || '',
            addr: st.addr || '',
            note: st.note || '',
            mapsUrl: gmPlace(st)
          });
        });
        if (flat.length) {
          kmAcc += R.hav(prevPt, H) * R.FACTOR;
          estTotalKm = Math.round(kmAcc * 10) / 10;
        }
      }
      daysOut.push({
        key: dk,
        num: di + 1,
        date: dt,
        dateLabel: dt ? dlabel(dt) : '',
        startMin: pl.startT ?? 480,
        startTime: toHHMM(res?.best?.startT ?? pl.startT ?? 480),
        totalDistKm: res?.best?.totalDistKm ?? estTotalKm,
        stops: stopsOut
      });
    }
    return {
      title: 'Đà Lạt 2027 (3N2Đ)',
      homeName: H.name,
      homeSubName: D.homeSub?.name || "L'amie Hotel & Studio, 38/5 Trần Phú, Đà Lạt",
      memberCount: nMem,
      logistics: D.tripLogistics || {},
      budget: { total: Math.round(b.total), items: b.items, bufferRate: D.fixed.buffer },
      days: daysOut
    };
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
    curCostSub = (sub === 'budget' || sub === 'actual') ? sub : 'excel';
    lsSet('dl27-cost-sub', curCostSub);
    $('sub-excel').hidden = curCostSub !== 'excel';
    $('sub-budget').hidden = curCostSub !== 'budget';
    if ($('sub-actual')) $('sub-actual').hidden = curCostSub !== 'actual';
    document.querySelectorAll('.subtabs [data-sub]').forEach(b => {
      b.classList.toggle('on', b.dataset.sub === curCostSub);
      b.setAttribute('aria-selected', String(b.dataset.sub === curCostSub));
    });
    if (curCostSub === 'excel') requestAnimationFrame(syncExcelScrollEdge);
    if (curCostSub === 'actual') renderActual();
  }
  function renderCommon() {
    const ae = document.activeElement;
    const typingFix = ae && ae.id && ae.id.startsWith('fix-');
    const typingSheet = ae && ae.matches && ae.matches('#xls-table input:not([type="checkbox"]), #xls-table textarea, #xls-table select');
    const typingActual = ae && ae.closest && ae.closest('#act-ai-card, #act-form, .act-toolbar');
    const keepId = ae?.id || '';
    const keepSel = (ae && typeof ae.selectionStart === 'number') ? [ae.selectionStart, ae.selectionEnd] : null;
    renderHead();
    renderGate();
    if (!typingFix) renderPlaces();
    renderBudget();
    if (!typingSheet && !isRowDragging) renderExcel();
    if (!typingActual) renderActual();
    setCostSub(curCostSub);
    renderNativeSheetTable();
    if (activeModalPid && $('place-modal') && !$('place-modal').hidden) {
      if (pmap()[activeModalPid]) openPlaceModal(activeModalPid);
      else closePlaceModal();
    }
    if (keepId && $(keepId) && $(keepId) !== document.activeElement) {
      $(keepId).focus();
      if (keepSel) try { $(keepId).setSelectionRange(keepSel[0], keepSel[1]); } catch { }
    }
  }
  let dayTimer = 0;
  function renderAll() {
    if (!ready) return;
    renderCommon();
    renderSheetSync();
    clearTimeout(dayTimer); dayTimer = setTimeout(renderDay, 150);
  }

  // ---------- xác thực mã nhóm ----------
  async function verifyPasscode(code) {
    code = String(code || '').trim().toLowerCase();
    if (!code) return { ok: false, error: 'Vui lòng nhập mã nhóm.' };
    try {
      const r = await fetchWithTimeout('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: code })
      }, 7000);
      if (r.status === 404 || r.status === 405) throw new Error('NO_API');
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) {
        setServiceState('auth', 'err');
        return { ok: false, invalid: r.status === 401, error: j.error || 'Sai mã nhóm.' };
      }
      setServiceState('auth', 'ok');
      return {
        ok: true,
        passcode: j.passcode || code,
        supabaseUrl: j.supabaseUrl || '',
        supabaseAnonKey: j.supabaseAnonKey || ''
      };
    } catch (e) {
      if (e?.message === 'NO_API') {
        const localCode = String((window.CONFIG && window.CONFIG.LOCAL_PASSCODE) || 'dalat2027').trim().toLowerCase();
        if (code === localCode) {
          setServiceState('auth', 'local');
          return { ok: true, passcode: code, supabaseUrl: '', supabaseAnonKey: '', localFallback: true };
        }
        setServiceState('auth', 'err');
        return { ok: false, invalid: true, error: 'Sai mã nhóm (chế độ cục bộ).' };
      }
      setServiceState('auth', 'offline');
      return { ok: false, offline: true, error: 'Không kết nối được máy chủ xác thực. Kiểm tra mạng và thử lại.' };
    }
  }

  function setSyncStatus(s, msg) {
    const dot = $('sync-dot');
    const txt = $('sync');
    if (dot) {
      dot.className = 'sync-dot ' + (s === 'cloud' ? 'cloud' : s === 'syncing' ? 'syncing' : s === 'local' ? 'local' : 'err');
    }
    if (!txt) return;
    if (s === 'cloud') {
      txt.textContent = 'Đã đồng bộ';
      if (!lastSyncAt) lastSyncAt = Date.now();
    } else if (s === 'syncing') {
      txt.textContent = 'Đang đồng bộ…';
    } else if (s === 'local') {
      txt.textContent = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'Ngoại tuyến' : 'Lưu cục bộ';
    } else if (s === 'auth_error') {
      txt.textContent = 'Cần đăng nhập lại';
      banner('Phiên mã nhóm bị từ chối khi lưu. Bấm Thoát và nhập lại mã nhóm.');
    } else {
      txt.textContent = msg || 'Gián đoạn đồng bộ';
    }
  }

  async function startStore(authRes) {
    const c = window.CONFIG || {};
    await Store.init({
      SUPABASE_URL: authRes.supabaseUrl || c.SUPABASE_URL || '',
      SUPABASE_ANON_KEY: authRes.supabaseAnonKey || c.SUPABASE_ANON_KEY || '',
      GROUP_PASSCODE: authRes.passcode || passcode
    }, st => {
      S = Object.assign({ avail: {}, votes: {}, places: {}, check: {}, exp: {}, sheet: {}, actual: {}, cfg: {}, plan: {}, pos: {} }, st);
      ready = true;
      renderAll();
    }, setSyncStatus);
  }

  // ---------- điều hướng (4 tab + sub-tab Chi phí) ----------
  const ROUTES = ['lo-trinh', 'timeline', 'dia-diem', 'chi-phi'];
  function route() {
    let h = location.hash.slice(1);
    if (h === 'sheet') h = 'timeline';
    if (h === 'budget' || h === 'chia-tien' || h === 'actual' || h === 'thuc-chi') {
      setCostSub(h === 'budget' ? 'budget' : (h === 'actual' || h === 'thuc-chi') ? 'actual' : 'excel');
      h = 'chi-phi';
    }
    const r = ROUTES.includes(h) ? h : 'lo-trinh';
    for (const s of document.querySelectorAll('main section')) s.classList.toggle('on', s.id === r);
    for (const a of document.querySelectorAll('nav a')) {
      const on = a.getAttribute('href') === '#' + r;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    if (r === 'lo-trinh' && map) setTimeout(() => { map.invalidateSize(); refitMapView(false); }, 60);
    if (r === 'timeline') {
      renderSheetSync();
      if (psData && psData.length) { renderNativeSheetTable(); reloadSheetIfStale(); }
      else loadPrivateSheet(false);
    }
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
      if (rawCoord) return { lat: +rawCoord[1], lng: +rawCoord[2], name: '', url: '' };
      const m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || u.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
      const n = u.match(/\/maps\/place\/([^/@?]+)/);
      return m ? { lat: +m[1], lng: +m[2], name: n ? decodeURIComponent(n[1].replace(/\+/g, ' ')) : '', url: u } : null;
    };
    const direct = local(url);
    if (direct && !/^https?:\/\//i.test(url)) {
      setServiceState('resolve', 'ok');
      return checkDalat(direct);
    }
    try {
      const r = await fetchWithTimeout('/api/resolve?url=' + encodeURIComponent(url), {}, 8000);
      if (r.ok) {
        const j = await r.json();
        setServiceState('resolve', 'ok');
        return checkDalat(j);
      }
      const j = await r.json().catch(() => ({}));
      setServiceState('resolve', 'err');
      if (!/^https?:/.test(location.protocol)) throw 0;
      throw new Error(j.error || 'Không đọc được link');
    } catch (e) {
      if (e?.message && e.message.includes('Đà Lạt')) throw e;
      if (direct) { setServiceState('resolve', 'ok'); return checkDalat(direct); }
      setServiceState('resolve', 'err');
      throw new Error(e.message || 'Không đọc được link. Dùng link đầy đủ có "@toạ độ", nhập "lat, lng", hoặc tìm theo tên.');
    }
  }

  $('gate-eye').addEventListener('click', () => {
    const inp = $('gate-code');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    $('gate-eye').textContent = show ? 'Ẩn' : 'Hiện';
    $('gate-eye').setAttribute('aria-pressed', String(show));
  });

  $('gate-form').addEventListener('submit', async e => {
    e.preventDefault();
    showGateErr('');
    const btn = $('gate-submit');
    btn.disabled = true; btn.textContent = 'Đang kiểm tra…';
    try {
      let authRes = { ok: true, passcode };
      if (!authed) {
        authRes = await verifyPasscode($('gate-code').value);
        if (!authRes.ok) { showGateErr(authRes.error); return; }
        passcode = authRes.passcode;
        lsSet('dl27-passcode', passcode);
        authed = true;
        clearDayCacheAll();
        await startStore(authRes);
        if (Store.mode === 'cloud') lastSyncAt = Date.now();
        if ($('timeline')?.classList.contains('on')) loadPrivateSheet(false);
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
    applyPlayAtV(frac * playTrack.totalV, { scrollTimeline: true, openTip: true, panIfOutside: true });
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
      if (fmtEl.dataset.xcol?.startsWith('m:') || fmtEl.dataset.xcol === 'actual') {
        recalcExcelLive();
      } else if (fmtEl.id === 'xs-amt' || fmtEl.id === 'xs-actual') {
        updateSplitPreview();
      } else if (fmtEl.id === 'af-amt') {
        updateActualSplitPreview();
      }
      return;
    }
    if (e.target.id === 'act-search') {
      actSearchQ = e.target.value;
      renderActualListOnly();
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
    if (e.target.id === 'tpl-search') {
      tplQ = e.target.value;
      renderTripTemplatesGrid();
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
    if (e.target.id === 'tpl-search') {
      tplQ = e.target.value;
      renderTripTemplatesGrid();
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
    if (closeConfirmModal(false)) return { closed: 1, closedApi: false };
    if (closeTimePicker()) return { closed: 1, closedApi: false };
    if (closeSheetAuthModal()) return { closed: 1, closedApi: false };
    if (closePlaceModal()) closed++;
    if (sheetFullscreen) { setSheetFullscreen(false); return { closed: 1, closedApi: false }; }
    const pop = $('api-popover');
    let closedApi = false;
    if (pop && !pop.hidden) {
      pop.hidden = true;
      $('api-toggle')?.setAttribute('aria-expanded', 'false');
      closedApi = true;
      closed++;
    }
    const expMenu = $('xls-export-menu');
    if (expMenu && !expMenu.hidden) {
      expMenu.hidden = true;
      $('xls-export-toggle')?.setAttribute('aria-expanded', 'false');
      closed++;
    }
    const tripMenu = $('trip-export-menu');
    if (tripMenu && !tripMenu.hidden) {
      tripMenu.hidden = true;
      $('trip-export-toggle')?.setAttribute('aria-expanded', 'false');
      closed++;
    }
    document.querySelectorAll('.alt-panel:not([hidden])').forEach(p => { p.hidden = true; closed++; });
    const splitForm = $('xls-split-form');
    if (splitForm && !splitForm.hidden) { splitForm.hidden = true; closed++; }
    const billModal = $('bill-modal');
    if (billModal && !billModal.hidden) { closeBillModal(); closed++; }
    if (map && map._popup && map._popup.isOpen?.()) { map.closePopup(); closed++; }
    return { closed, closedApi };
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (document.activeElement?.id === 'place-search' && searchQ) {
        searchQ = '';
        $('place-search').value = '';
        if ($('place-search-clear')) $('place-search-clear').hidden = true;
        renderPlaces();
        e.preventDefault();
        return;
      }
      const { closed, closedApi } = closeFloatingPanels();
      if (closed > 0) {
        e.preventDefault();
        if (closedApi) $('api-toggle')?.focus();
      }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target?.matches?.('[data-stoggle]')) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.key === 'Enter' || ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target?.matches?.('#xls-table input.xls-num, #xls-table input.xls-actual'))) {
      if (e.target?.matches?.('#xls-table input[data-xid]')) {
        const table = $('xls-table');
        const xcol = e.target.dataset.xcol || '';
        const dir = (e.key === 'ArrowUp' || (e.key === 'Enter' && e.shiftKey)) ? -1 : 1;
        if ((xcol.startsWith('m:') || xcol === 'actual') && hasMathOp(e.target.value)) {
          const res = evalMoneyExpr(e.target.value);
          if (res !== null) {
            e.target.title = `${e.target.value.trim()} = ${k(res)}`;
            e.target.value = fmtKInput(res);
            e.target.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        const colInputs = [...table.querySelectorAll(`tbody input[data-xcol="${CSS.escape(xcol)}"]`)];
        const idx = colInputs.indexOf(e.target);
        let next = null;
        if (idx >= 0 && idx + dir >= 0 && idx + dir < colInputs.length) {
          next = colInputs[idx + dir];
        } else if (e.key === 'Enter' && dir > 0) {
          const colOrder = ['item', 'date', 'note', ...members().map(m => 'm:' + m.id), 'actual'];
          const ci = colOrder.indexOf(xcol);
          if (ci >= 0 && ci + 1 < colOrder.length) {
            next = table.querySelector(`tbody input[data-xcol="${CSS.escape(colOrder[ci + 1])}"]`);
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
        if (e.target.id === 'tpl-search') {
          tplQ = e.target.value;
          renderTripTemplatesGrid();
          return;
        }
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
    // Duyệt ảnh trong Modal chi tiết bằng phím mũi tên trái/phải
    if ($('place-modal') && !$('place-modal').hidden && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const btns = [...document.querySelectorAll('#place-modal .pm-gbtn')];
      if (btns.length > 1) {
        e.preventDefault();
        const cur = Math.max(0, btns.findIndex(b => b.classList.contains('on')));
        const next = (cur + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
        btns[next].click();
      }
      return;
    }
    // Phím tắt điều khiển nhanh trên tab Lộ trình (khi không đang nhập liệu)
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('confirm-modal')?.hidden) return;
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
    if (npSearchAbort) { try { npSearchAbort.abort(); } catch { } }
    npSearchAbort = new AbortController();
    try {
      const r = await (await fetch(
        'https://nominatim.openstreetmap.org/search?format=json&limit=5&viewbox=108.30,12.05,108.65,11.80&bounded=1&q=' + encodeURIComponent(q),
        { signal: npSearchAbort.signal }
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

  async function confirmRemoveStop(d, i) {
    const prevStops = planOf(d).stops.map(x => ({ ...x }));
    const removed = pmap()[prevStops[+i]?.id];
    if (!removed) return;
    const dayNum = DAYS.indexOf(d) + 1;
    const yes = await askConfirm({
      title: 'Bạn có muốn xoá địa điểm này?',
      message: `Địa điểm sẽ được bỏ khỏi lịch trình Ngày ${dayNum} của cả nhóm.`,
      target: removed.name,
      meta: `Ngày ${dayNum}${D.zones[removed.zone] ? ' · ' + D.zones[removed.zone] : ''}`,
      confirmLabel: 'Xoá khỏi ngày',
      cancelLabel: 'Giữ lại',
      tone: 'danger'
    });
    if (!yes) return;
    const s = prevStops.slice();
    s.splice(+i, 1);
    delete dayCache[d];
    const ok = await savePlan(d, s);
    if (ok) {
      toast(`Đã bỏ "${removed.name}" khỏi Ngày ${dayNum}`, 'ok', {
        undo: async () => {
          delete dayCache[d];
          const restored = await savePlan(d, prevStops);
          if (restored) toast(`Đã khôi phục "${removed.name}"`, 'ok');
        }
      });
    }
  }

  document.addEventListener('click', async e => {
    if (e.target.closest('[data-tpclose]')) {
      closeTimePicker();
      return;
    }
    if (e.target.closest('[data-cmcancel]')) {
      closeConfirmModal(false);
      return;
    }
    if (e.target.closest('#cm-ok')) {
      closeConfirmModal(true);
      return;
    }
    if (e.target.closest('[data-pmclose]')) {
      closePlaceModal();
      return;
    }
    const galBtn = e.target.closest('[data-pmimg]');
    if (galBtn) {
      const hero = $('pm-hero-img');
      if (hero) hero.src = galBtn.dataset.pmimg;
      const gc = $('pm-gcount');
      if (gc && galBtn.dataset.pmidx && galBtn.dataset.pmtot) {
        gc.textContent = `${galBtn.dataset.pmidx} / ${galBtn.dataset.pmtot} ảnh`;
      }
      document.querySelectorAll('.pm-gbtn').forEach(b => b.classList.toggle('on', b === galBtn));
      return;
    }
    const detailEl = e.target.closest('[data-detail]');
    if (detailEl && !e.target.closest('a')) {
      e.stopPropagation();
      openPlaceModal(detailEl.dataset.detail);
      return;
    }
    const bmCloseEl = e.target.closest('[data-bmclose]');
    if (bmCloseEl) {
      closeBillModal();
      return;
    }
    const actCatEl = e.target.closest('[data-actcatfilter]');
    if (actCatEl) {
      actFilterCat = actFilterCat === actCatEl.dataset.actcatfilter ? 'all' : actCatEl.dataset.actcatfilter;
      renderActual();
      return;
    }
    const t = e.target.closest('button');
    if (!e.target.closest('.api-anchor')) {
      const pop = $('api-popover');
      if (pop && !pop.hidden) {
        pop.hidden = true;
        $('api-toggle')?.setAttribute('aria-expanded', 'false');
      }
    }
    if (!e.target.closest('.export-anchor')) {
      const em = $('xls-export-menu');
      if (em && !em.hidden) {
        em.hidden = true;
        $('xls-export-toggle')?.setAttribute('aria-expanded', 'false');
      }
      const tm = $('trip-export-menu');
      if (tm && !tm.hidden) {
        tm.hidden = true;
        $('trip-export-toggle')?.setAttribute('aria-expanded', 'false');
      }
    }
    const toggleStopDrawer = (spec) => {
      const [dk, sid, idxStr] = spec.split('|');
      const key = stopKey(dk, sid);
      const card = document.querySelector(`.stop[data-skey="${CSS.escape(key)}"]`);
      const drawer = card?.querySelector('.stop-drawer');
      const nextOpen = !expandedStops.has(key);
      if (nextOpen) expandedStops.add(key);
      else expandedStops.delete(key);
      if (card) card.classList.toggle('is-open', nextOpen);
      if (drawer) drawer.hidden = !nextOpen;
      card?.querySelector('[data-stoggle]')?.setAttribute('aria-expanded', String(nextOpen));
      const editBtn = card?.querySelector('[data-sedit]');
      if (editBtn) {
        editBtn.classList.toggle('on', nextOpen);
        editBtn.setAttribute('aria-expanded', String(nextOpen));
        editBtn.textContent = nextOpen ? 'Đóng' : 'Thay đổi';
      }
      const valid = planOf(curDay).stops.filter(s => pmap()[s.id]);
      const expBtn = document.querySelector('[data-expandall]');
      if (expBtn && valid.length) {
        const allOpen = valid.every(s => expandedStops.has(stopKey(curDay, s.id)));
        expBtn.dataset.expandall = allOpen ? '0' : '1';
        expBtn.textContent = allOpen ? 'Thu gọn ▴' : 'Mở hết ▾';
      }
      if (nextOpen && idxStr !== undefined) focusStopOnMap(+idxStr);
    };

    if (!t) {
      const stoggle = e.target.closest('[data-stoggle]');
      if (stoggle && !e.target.closest('a, select, input, button, [data-detail]')) {
        toggleStopDrawer(stoggle.dataset.stoggle);
        return;
      }
      const stopCard = e.target.closest('.stop[data-hl]');
      if (stopCard && !e.target.closest('a, select, input, button')) seekToStop(+stopCard.dataset.hl);
      return;
    }
    if (t.dataset.sedit) {
      toggleStopDrawer(t.dataset.sedit);
      return;
    }
    if (t.dataset.wxtoggle) {
      wxOpen = !wxOpen;
      renderWeather();
      return;
    }
    if (t.dataset.topcat) {
      topCat = t.dataset.topcat;
      topBannerOpen = true;
      renderTopPicks();
      return;
    }
    if (t.dataset.toptoggle) {
      topBannerOpen = !topBannerOpen;
      renderTopPicks();
      return;
    }
    if (t.dataset.expandall !== undefined) {
      const openAll = t.dataset.expandall === '1';
      const valid = planOf(curDay).stops.filter(s => pmap()[s.id]);
      valid.forEach(s => {
        const key = stopKey(curDay, s.id);
        if (openAll) expandedStops.add(key);
        else expandedStops.delete(key);
      });
      document.querySelectorAll('#daylist .stop[data-skey]').forEach(card => {
        card.classList.toggle('is-open', openAll);
        const dr = card.querySelector('.stop-drawer');
        if (dr) dr.hidden = !openAll;
        const row = card.querySelector('[data-stoggle]');
        if (row) row.setAttribute('aria-expanded', String(openAll));
        const eb = card.querySelector('[data-sedit]');
        if (eb) {
          eb.classList.toggle('on', openAll);
          eb.setAttribute('aria-expanded', String(openAll));
          eb.textContent = openAll ? 'Đóng' : 'Thay đổi';
        }
      });
      t.dataset.expandall = openAll ? '0' : '1';
      t.textContent = openAll ? 'Thu gọn ▴' : 'Mở hết ▾';
      return;
    }
    if (t.id === 'scroll-top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    if (t.id === 'sync-now-btn' || t.id === 'sync-refresh') {
      await syncAllData({ force: true });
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
        const x = { ...s };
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
      await savePlan(toDk, toStops.concat([{ id: moved.id, w }]));
      toast(`Đã chuyển "${p?.name || ''}" sang Ngày ${DAYS.indexOf(toDk) + 1} cho thuận tuyến`, 'ok');
      return;
    }
    if (t.dataset.tplcat) {
      tplCat = t.dataset.tplcat;
      document.querySelectorAll('.tpl-cat-btn').forEach(b => b.classList.toggle('on', b.dataset.tplcat === tplCat));
      renderTripTemplatesGrid();
      return;
    }
    if (t.dataset.applytplday) {
      if (!needMe()) return;
      const [tplId, dk] = t.dataset.applytplday.split('|');
      const tpl = TRIP_TEMPLATES.find(x => x.id === tplId);
      const dObj = tpl?.days?.[dk];
      if (!tpl || !dObj) return;
      const dayNum = DAYS.indexOf(dk) + 1;
      if (planOf(dk).stops.length > 0) {
        const yes = await askConfirm({
          tone: 'warn',
          title: `Áp dụng mẫu cho Ngày ${dayNum}?`,
          message: `Lịch trình hiện tại của Ngày ${dayNum} sẽ được thay bằng mẫu này kèm Plan phụ (X).`,
          target: tpl.name,
          meta: `Ngày ${dayNum} · ${dObj.stops.length} điểm`,
          confirmLabel: `Áp dụng Ngày ${dayNum}`,
          cancelLabel: 'Giữ lịch cũ'
        });
        if (!yes) return;
      }
      const P = pmap();
      const stops = dObj.stops
        .filter(s => P[s.id])
        .map(s => ({ id: s.id, alt: P[s.alt] ? s.alt : undefined, w: (s.w === 'dawn' && dk !== 'd1') ? 'early' : s.w }));
      delete dayCache[dk];
      const startT = dk === 'd1' ? dObj.startT : Math.max(270, dObj.startT);
      const ok = await put('plan', dk, { start: 'home', startT, stops });
      if (ok) {
        routeBuilt[dk] = true;
        const det = $('trip-templates')?.querySelector('details');
        if (det) det.open = false;
        await renderDay();
        toast(`Đã áp dụng Ngày ${dayNum} từ "${tpl.name}"`, 'ok');
      }
      return;
    }
    if (t.dataset.applytpl) {
      if (!needMe()) return;
      const tpl = TRIP_TEMPLATES.find(x => x.id === t.dataset.applytpl);
      if (!tpl) return;
      const yes = await askConfirm({
        tone: 'warn',
        title: 'Áp dụng mẫu lịch trình cả 3 ngày?',
        message: 'Lịch trình hiện tại của Ngày 1, Ngày 2 và Ngày 3 sẽ được thay bằng mẫu này kèm Plan phụ (X).',
        target: tpl.name,
        meta: `${tpl.tag || '3N2Đ'} · ${DAYS.reduce((a, dk) => a + (tpl.days?.[dk]?.stops?.length || 0), 0)} điểm`,
        confirmLabel: 'Áp dụng cả 3 ngày',
        cancelLabel: 'Huỷ'
      });
      if (!yes) return;
      t.disabled = true;
      const P = pmap();
      for (const dk of DAYS) {
        const dObj = tpl.days[dk];
        if (!dObj) continue;
        const stops = dObj.stops
          .filter(s => P[s.id])
          .map(s => ({ id: s.id, alt: P[s.alt] ? s.alt : undefined, w: s.w }));
        delete dayCache[dk];
        await put('plan', dk, { start: 'home', startT: dObj.startT, stops });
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
      const stops = planOf(dk).stops.map(x => ({ ...x }));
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
      const stops = planOf(dk).stops.map(x => ({ ...x }));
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
      await savePlan(toDk, toStops.concat([{ id: pid, w }]));
      toast(`Đã chuyển "${p.name}" sang Ngày ${DAYS.indexOf(toDk) + 1} (${SESSIONS[sk].label})`, 'ok');
      return;
    }
    if (t.dataset.swapused) {
      if (!needMe()) return;
      const [dk, piStr, otherDk, otherId] = t.dataset.swapused.split('|');
      const pi = +piStr;
      const curStops = planOf(dk).stops.map(x => ({ ...x }));
      const otherStops = planOf(otherDk).stops.map(x => ({ ...x }));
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
        .map(s => ({ id: s.id, w: (s.w === 'dawn' && dk !== 'd1') ? 'early' : s.w }));
      if (!stops.length) { toast('Các điểm trong tuyến mẫu này đã có ở ngày khác.', 'err'); return; }
      delete dayCache[dk];
      const ok = await put('plan', dk, { start: 'home', startT: dk === 'd1' ? pr.startT : Math.max(360, pr.startT), stops });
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
      const ok = await savePlan(targetDk, pl.stops.concat([{ id: pid, w }]));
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
      if (fitInfo.fit === 'bad') {
        const yes = await askConfirm({
          tone: 'warn',
          title: 'Điểm này bị ngược tuyến',
          message: `Thêm điểm này sẽ làm quãng đường vòng thêm khoảng +${fitInfo.detourKm.toFixed(1)} km. Bạn vẫn muốn thêm vào Ngày ${DAYS.indexOf(dk) + 1}?`,
          target: p.name,
          meta: D.zones[p.zone] || '',
          confirmLabel: 'Vẫn thêm',
          cancelLabel: 'Chọn điểm khác'
        });
        if (!yes) return;
      }
      const w = defaultWindowForSession(sk, dk, p);
      delete dayCache[dk];
      const ok = await savePlan(dk, pl.stops.concat([{ id: pid, w }]));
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
      const w = defaultWindowForSession(sk, dk, { cat });
      delete dayCache[dk];
      await savePlan(dk, pl.stops.concat([{ id: 'u-' + pid, w }]));
      toast(`Đã thêm "${name}" vào ${SESSIONS[sk].label}`, 'ok');
      return;
    }
    if (t.id === 'xls-add') {
      if (!needMe()) return;
      if (document.activeElement?.closest?.('#xls-table')) document.activeElement.blur();
      const rows = sheetRowsSorted();
      const maxOrd = rows.reduce((mx, [, r]) => Math.max(mx, typeof r.ord === 'number' ? r.ord : 0), -100);
      const id = 'r' + Date.now().toString(36);
      const ok = await put('sheet', id, { date: '', item: '', vals: {}, paid: {}, status: {}, actual: 0, note: '', ord: rows.length ? maxOrd + 100 : 0, at: Date.now() });
      if (ok) {
        const inp = document.querySelector(`#xls-table input[data-xid="${CSS.escape(id)}"][data-xcol="item"]`);
        if (inp) {
          inp.scrollIntoView({ block: 'nearest' });
          inp.focus();
        }
      }
      return;
    }
    if (t.dataset.xst) {
      if (!needMe()) return;
      const [id, mid] = t.dataset.xst.split('|');
      const cur = S.sheet[id]
        ? { ...S.sheet[id], vals: { ...(S.sheet[id].vals || {}) }, paid: { ...(S.sheet[id].paid || {}) }, status: { ...(S.sheet[id].status || {}) } }
        : { date: '', item: '', vals: {}, paid: {}, status: {}, actual: 0, note: '', at: Date.now() };
      const curSt = getCellStatus(cur, mid);
      const nextSt = STATUS_CYCLE[(STATUS_CYCLE.indexOf(curSt) + 1) % STATUS_CYCLE.length];
      cur.status[mid] = nextSt;
      if (nextSt === 'paid') cur.paid[mid] = true;
      else delete cur.paid[mid];
      await put('sheet', id, cur);
      return;
    }
    if (t.dataset.xstall) {
      if (!needMe()) return;
      const id = t.dataset.xstall;
      const cur = S.sheet[id]
        ? { ...S.sheet[id], vals: { ...(S.sheet[id].vals || {}) }, paid: { ...(S.sheet[id].paid || {}) }, status: { ...(S.sheet[id].status || {}) } }
        : { date: '', item: '', vals: {}, paid: {}, status: {}, actual: 0, note: '', at: Date.now() };
      const reqIds = members().map(m => m.id).filter(mid => getCellStatus(cur, mid) !== 'skip');
      const allPaid = reqIds.length > 0 && reqIds.every(mid => getCellStatus(cur, mid) === 'paid');
      for (const mid of reqIds) {
        const nextSt = allPaid ? '' : 'paid';
        cur.status[mid] = nextSt;
        if (nextSt === 'paid') cur.paid[mid] = true;
        else delete cur.paid[mid];
      }
      await put('sheet', id, cur);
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
    if (t.id === 'trip-export-toggle') {
      const tm = $('trip-export-menu');
      if (tm) {
        const nextOpen = tm.hidden;
        if (nextOpen) {
          const ap = $('api-popover');
          if (ap && !ap.hidden) { ap.hidden = true; $('api-toggle')?.setAttribute('aria-expanded', 'false'); }
        }
        tm.hidden = !nextOpen;
        t.setAttribute('aria-expanded', String(nextOpen));
      }
      return;
    }
    if (t.dataset.tripexport) {
      const fmt = t.dataset.tripexport;
      const tm = $('trip-export-menu');
      if (tm) tm.hidden = true;
      $('trip-export-toggle')?.setAttribute('aria-expanded', 'false');
      if (fmt === 'zalo') { copyTripSummary(); return; }
      const payload = await buildTripExportPayload();
      if (!window.TripExport) { toast('Chưa tải module xuất lịch', 'err'); return; }
      if (fmt === 'xlsx') { window.TripExport.downloadTripXlsx(payload); toast('Đã xuất dalat2027-lichtrinh.xlsx (2 sheet)', 'ok'); }
      else if (fmt === 'html') { window.TripExport.downloadTripHtml(payload); toast('Đã xuất dalat2027-lichtrinh.html (in / PDF)', 'ok'); }
      else if (fmt === 'ics') { window.TripExport.downloadTripIcs(payload); toast('Đã xuất dalat2027-lichtrinh.ics (Lịch)', 'ok'); }
      else if (fmt === 'json') { window.TripExport.downloadTripJson(payload); toast('Đã xuất dalat2027-lichtrinh.json', 'ok'); }
      else if (fmt === 'csv') { window.TripExport.downloadTripCsv(payload); toast('Đã xuất dalat2027-lichtrinh.csv', 'ok'); }
      return;
    }
    if (t.id === 'xls-export-toggle') {
      const em = $('xls-export-menu');
      if (em) {
        const nextOpen = em.hidden;
        if (nextOpen) {
          const ap = $('api-popover');
          if (ap && !ap.hidden) { ap.hidden = true; $('api-toggle')?.setAttribute('aria-expanded', 'false'); }
        }
        em.hidden = !nextOpen;
        t.setAttribute('aria-expanded', String(nextOpen));
      }
      return;
    }
    if (t.dataset.export) {
      const fmt = t.dataset.export;
      const em = $('xls-export-menu');
      if (em) em.hidden = true;
      $('xls-export-toggle')?.setAttribute('aria-expanded', 'false');
      const payload = sheetExportPayload();
      if (fmt === 'xlsx' && window.SheetExport) {
        window.SheetExport.downloadXlsx(payload);
        toast('Đã xuất dalat2027-chiphi.xlsx (có công thức Excel)', 'ok');
      } else if (fmt === 'html' && window.SheetExport) {
        window.SheetExport.downloadHtml(payload);
        toast('Đã xuất dalat2027-chiphi.html (mở để sửa / in PDF)', 'ok');
      } else if (fmt === 'json' && window.SheetExport) {
        window.SheetExport.downloadJson(payload);
        toast('Đã xuất dalat2027-chiphi.json', 'ok');
      } else {
        exportExcelCsv();
      }
      return;
    }
    if (t.dataset.xdel) {
      if (!needMe()) return;
      if (document.activeElement?.closest?.('#xls-table')) document.activeElement.blur();
      const colId = t.dataset.xdel;
      const backup = S.sheet[colId] ? {
        ...S.sheet[colId],
        vals: { ...(S.sheet[colId].vals || {}) },
        paid: { ...(S.sheet[colId].paid || {}) },
        actual: Number(S.sheet[colId].actual) || 0
      } : null;
      const label = backup?.item?.trim() || 'Mục chi chưa đặt tên';
      const rowSum = Object.values(backup?.vals || {}).reduce((a, b) => a + Math.max(0, Number(b) || 0), 0);
      const metaParts = [backup?.date || '', rowSum > 0 ? `Tổng đóng ${k(rowSum)}` : 'Chưa nhập tiền'].filter(Boolean);
      const yes = await askConfirm({
        title: 'Bạn có muốn xoá mục chi này?',
        message: 'Mục chi sẽ bị xoá khỏi bảng tính chi phí chung của nhóm.',
        target: label,
        meta: metaParts.join(' · '),
        confirmLabel: 'Xoá mục',
        cancelLabel: 'Giữ lại',
        tone: 'danger'
      });
      if (!yes) return;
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
      const s = planOf(dk).stops.map(x => ({ ...x }));
      if (s[+pi]) delete s[+pi].at;
      delete dayCache[dk];
      const ok = await savePlan(dk, s);
      if (ok) toast('Đã trả về giờ tự động', 'ok');
      return;
    }
    if (t.dataset.sub) { setCostSub(t.dataset.sub); return; }
    if (t.id === 'act-scan-btn') { runAiBillScan(); return; }
    if (t.id === 'act-manual-btn') { billReviewQueue = []; openActualForm(null, null); return; }
    if (t.id === 'act-drop-empty' || t.id === 'act-add-more-img' || t.closest?.('#act-drop-empty')) {
      $('act-file')?.click();
      return;
    }
    if (t.dataset.rmimg !== undefined) {
      e.preventDefault(); e.stopPropagation();
      removePendingBillAt(Number(t.dataset.rmimg));
      return;
    }
    if (t.id === 'act-clear-img') { e.preventDefault(); e.stopPropagation(); clearPendingBill(); return; }
    if (t.id === 'af-cancel' || t.id === 'af-cancel-2') {
      const dropped = activeReviewItem;
      closeActualForm();
      if (dropped && dropped.billPath && !isBillPathShared(dropped.billPath, null) && !billReviewQueue.some(q => q.billPath === dropped.billPath) && Store.deleteBill) {
        await Store.deleteBill(dropped.billPath);
      }
      openNextQueuedBill();
      return;
    }
    if (t.id === 'af-all') { document.querySelectorAll('#af-for input[type="checkbox"]').forEach(c => c.checked = true); updateActualSplitPreview(); return; }
    if (t.id === 'af-none') { document.querySelectorAll('#af-for input[type="checkbox"]').forEach(c => c.checked = false); updateActualSplitPreview(); return; }
    if (t.id === 'act-copy') { copyActualSummary(); return; }
    if (t.id === 'act-export') { exportActualCsv(); return; }
    if (t.dataset.actbill) {
      const r = S.actual[t.dataset.actbill];
      if (r && r.billUrl) openBillModal(r.billUrl, r.title || 'Ảnh bill');
      return;
    }
    if (t.dataset.actedit) {
      if (!needMe()) return;
      const r = S.actual[t.dataset.actedit];
      if (r) openActualForm(t.dataset.actedit, r);
      return;
    }
    if (t.dataset.actdel) {
      if (!needMe()) return;
      const id = t.dataset.actdel;
      const r = S.actual[id];
      if (!r) return;
      const yes = typeof askConfirm === 'function'
        ? await askConfirm({
          title: 'Bạn có muốn xoá khoản thực chi này?',
          message: 'Khoản thực chi sẽ bị xoá khỏi danh sách của cả nhóm.',
          target: r.title || 'Khoản thực chi',
          meta: `${k(r.amount || 0)}${r.date ? ' · ' + r.date : ''}`,
          confirmLabel: 'Xoá khoản',
          cancelLabel: 'Giữ lại',
          tone: 'danger'
        })
        : confirm(`Xoá khoản thực chi "${r.title || 'này'}" (${k(r.amount || 0)})?`);
      if (!yes) return;
      const ok = await del('actual', id);
      if (ok) {
        if (r.billPath && !isBillPathShared(r.billPath, id) && Store.deleteBill) await Store.deleteBill(r.billPath);
        toast('Đã xoá khoản thực chi', 'ok');
      }
      return;
    }
    if (t.dataset.actpush) {
      if (!needMe()) return;
      const id = t.dataset.actpush;
      const r = S.actual[id];
      if (!r) return;
      if (r.pushedSheetId && S.sheet[r.pushedSheetId]) {
        toast('Khoản này đã có trong Bảng tính', 'ok');
        return;
      }
      const rows = sheetRowsSorted();
      const nextOrd = rows.reduce((mx, [, sr]) => Math.max(mx, typeof sr.ord === 'number' ? sr.ord : 0), -100) + 100;
      const sid = 'r' + Date.now().toString(36);
      const okSheet = await put('sheet', sid, {
        date: String(r.date || '').slice(0, 16),
        item: String(r.title || 'Khoản thực chi').slice(0, 80),
        vals: {},
        paid: {},
        status: {},
        ord: nextOrd,
        actual: Math.round((Number(r.amount) || 0) * 10) / 10,
        note: (`[Thực chi · ${ACTUAL_CATS[r.cat] || 'Khác'}] ` + (r.note || '')).trim().slice(0, 120),
        at: Date.now()
      });
      if (okSheet) {
        await put('actual', id, { ...r, pushedSheetId: sid });
        toast('Đã đẩy vào cột Thực chi của Bảng tính', 'ok');
      }
      return;
    }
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
      const stops = planOf(dk).stops.map(x => ({ ...x }));
      if (!stops[+pi]) return;
      if (t.hasAttribute('data-forcewarn')) {
        const yes = await askConfirm({
          tone: 'warn',
          title: 'Điểm thay thế bị ngược tuyến',
          message: 'Chọn điểm này sẽ làm lộ trình xa hoặc vòng ngược hơn. Bạn vẫn muốn thay thế?',
          target: newP.name,
          meta: D.zones[newP.zone] || '',
          confirmLabel: 'Vẫn đổi',
          cancelLabel: 'Chọn điểm khác'
        });
        if (!yes) return;
      }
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
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (t.id === 'theme-toggle') {
      const isDark = theme === 'dark' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches);
      theme = isDark ? 'light' : 'dark';
      lsSet('dl27-theme', theme);
      applyTheme(theme);
      return;
    }
    if (t.dataset.mapswap) {
      const [dk, pi, sid] = t.dataset.mapswap.split('|');
      if (map) map.closePopup();
      const key = stopKey(dk, sid);
      expandedStops.add(key);
      const card = document.querySelector(`.stop[data-skey="${CSS.escape(key)}"]`);
      if (card) {
        card.classList.add('is-open');
        const dr = card.querySelector('.stop-drawer');
        if (dr) dr.hidden = false;
        card.querySelector('[data-stoggle]')?.setAttribute('aria-expanded', 'true');
        const eb = card.querySelector('[data-sedit]');
        if (eb) { eb.classList.add('on'); eb.setAttribute('aria-expanded', 'true'); eb.textContent = 'Đóng'; }
      }
      const panel = $(`alt-${dk}-${pi}`);
      if (panel) {
        fillAltPanel(panel, dk, pi, sid, false);
        panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    if (t.dataset.maprm) {
      if (!needMe()) return;
      if (map) map.closePopup();
      const [d, i] = t.dataset.maprm.split('|');
      await confirmRemoveStop(d, i);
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
      const stops = planOf(dk).stops.map(x => ({ ...x }));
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
    if (t.id === 'b-build-route' || t.id === 'b-build-route-mob') { await buildRouteNow(); return; }
    if (t.id === 'b-toggle-map') {
      const isCollapsed = $('mapcol')?.classList.contains('collapsed');
      setMapOpen(isCollapsed, { scroll: isCollapsed });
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
      closePlaceModal();
      const [dk, pid] = t.dataset.gotoday.split('|');
      if (DAYS.includes(dk)) {
        curDay = dk;
        hlIdx = -1;
        if (pid) expandedStops.add(stopKey(dk, pid));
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
              card.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      Store.disconnect();
      authed = false; passcode = ''; me = ''; gatePick = '';
      lastSyncAt = 0;
      for (const k of Object.keys(serviceState)) delete serviceState[k];
      psData = null; psActiveSheet = 0; psErrorMsg = ''; psUpdatedAt = 0; psZoomAutoFitted = false;
      clearDayCacheAll();
      closeSheetAuthModal();
      setSheetFullscreen(false);
      if ($('ps-table-host')) $('ps-table-host').innerHTML = '';
      if ($('ps-tabs')) $('ps-tabs').innerHTML = '';
      lsSet('dl27-passcode', ''); lsSet('dl27-me', '');
      $('gate-code').value = '';
      $('gate-code').type = 'password';
      if ($('gate-eye')) { $('gate-eye').textContent = 'Hiện'; $('gate-eye').setAttribute('aria-pressed', 'false'); }
      setSyncStatus('local', '');
      renderApiPop();
      showGateErr('');
      renderGate();
      toast('Đã thoát', '');
      return;
    }
    if (t.dataset.pstab !== undefined) {
      psActiveSheet = Math.max(0, Number(t.dataset.pstab) || 0);
      psZoomAutoFitted = false;
      psFitLocked = true;
      renderNativeSheetTable();
      return;
    }
    if (t.dataset.timepick) {
      openTimePicker(t);
      return;
    }
    if (t.dataset.tph !== undefined && tpState) {
      tpState.h = Number(t.dataset.tph) || 0;
      renderTimePicker(false);
      return;
    }
    if (t.dataset.tpm !== undefined && tpState) {
      tpState.m = Number(t.dataset.tpm) || 0;
      renderTimePicker(false);
      return;
    }
    if (t.id === 'tp-ok') {
      await commitTimePicker(false);
      return;
    }
    if (t.id === 'tp-auto') {
      await commitTimePicker(true);
      return;
    }
    if (t.id === 'ps-zout') { applySheetZoom(psZoom / 1.15); return; }
    if (t.id === 'ps-zin') { applySheetZoom(psZoom * 1.15); return; }
    if (t.id === 'ps-zreset') { applySheetZoom(1); return; }
    if (t.id === 'ps-zfit' || t.id === 'ps-fs-fit') { fitSheetZoom(); return; }
    if (t.id === 'ps-reload' || t.id === 'ps-retry') {
      await loadPrivateSheet(true);
      toast(psErrorMsg ? 'Không tải được Timeline' : 'Đã cập nhật Timeline mới nhất', psErrorMsg ? 'err' : 'ok');
      return;
    }
    if (t.id === 'ps-sync-run') { await pingSheetSync(); return; }
    if (t.dataset.psgo !== undefined) {
      const i = (psData || []).findIndex(x => x.name === t.dataset.psgo);
      if (i < 0) { toast('Bảng chưa tải xong hoặc đã đổi tên', 'err'); return; }
      psActiveSheet = i;
      psZoomAutoFitted = false;
      psFitLocked = true;
      renderNativeSheetTable();
      $('ps-bar')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    if (t.id === 'ps-fs') { setSheetFullscreen(!sheetFullscreen); return; }
    if (t.id === 'ps-fs-exit') { setSheetFullscreen(false); return; }
    if (t.dataset.psgate) {
      if (!authed) { renderGate(); return; }
      openSheetAuthModal(t.dataset.psgate);
      return;
    }
    if (t.dataset.saclose) { closeSheetAuthModal(); return; }
    if (t.id === 'sa-fallback') {
      if (psFallbackGoUrl) {
        window.open(psFallbackGoUrl, '_blank', 'noopener,noreferrer');
      }
      closeSheetAuthModal();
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
      await confirmRemoveStop(d, i);
      return;
    }
    if (t.dataset.vote) {
      if (!needMe()) return; const [pid, v] = t.dataset.vote.split('|'), cur = Object.assign({}, S.votes[me]?.v || {});
      if (cur[pid] === Number(v)) delete cur[pid]; else cur[pid] = Number(v);
      await put('votes', me, { v: cur });
      return;
    }
    if (t.dataset.f) { filt = t.dataset.f; lsSet('dl27-filter', filt); renderPlaces(); return; }
    if (t.dataset.delplace) {
      if (!needMe()) return;
      const rawId = t.dataset.delplace, fullId = 'u-' + rawId;
      const placeObj = pmap()[fullId];
      const usedDays = DAYS.map((dk, idx) => planOf(dk).stops.some(s => s.id === fullId || s.alt === fullId) ? `Ngày ${idx + 1}` : '').filter(Boolean);
      const yes = await askConfirm({
        title: 'Bạn có muốn xoá địa điểm này?',
        message: usedDays.length
          ? `Địa điểm đang nằm trong lịch trình (${usedDays.join(', ')}) và sẽ bị gỡ khỏi cả danh sách lẫn lộ trình.`
          : 'Địa điểm tự thêm sẽ bị xoá khỏi danh sách của cả nhóm.',
        target: placeObj?.name || 'Địa điểm tự thêm',
        meta: usedDays.length ? `Đang dùng ở: ${usedDays.join(', ')}` : (CATS[placeObj?.cat] || ''),
        confirmLabel: 'Xoá địa điểm',
        cancelLabel: 'Giữ lại',
        tone: 'danger'
      });
      if (!yes) return;
      const ok = await del('places', rawId);
      if (ok) {
        for (const dk of DAYS) {
          const pl = planOf(dk);
          if (pl.stops.some(s => s.id === fullId || s.alt === fullId)) {
            const cleaned = pl.stops
              .filter(s => s.id !== fullId)
              .map(s => s.alt === fullId ? { ...s, alt: undefined } : s);
            delete dayCache[dk];
            await savePlan(dk, cleaned);
          }
        }
        if (cfgStay() === fullId) await put('cfg', 'stay', { v: null });
        toast('Đã xoá địa điểm', 'ok');
      }
      return;
    }
    if (t.dataset.stay) {
      if (!needMe()) return;
      const next = cfgStay() === t.dataset.stay ? null : t.dataset.stay;
      const ok = await put('cfg', 'stay', { v: next });
      if (ok) toast(next ? 'Đã chốt chỗ ở' : 'Đã bỏ chốt chỗ ở', 'ok');
      return;
    }
    if (t.dataset.fix) {
      if (!needMe()) return; const inp = $('fix-' + t.dataset.fix); if (!inp || !inp.value.trim()) return;
      try {
        const r = await resolveLink(inp.value);
        const ok = await put('pos', t.dataset.fix, { lat: r.lat, lng: r.lng, by: me });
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
    if (t.dataset.pick != null) { const x = searchRes[+t.dataset.pick]; np = { lat: +x.lat, lng: +x.lon, name: x.display_name.split(',')[0] }; $('np-name').value = np.name; $('np-status').textContent = `Đã chọn: ${np.lat.toFixed(5)}, ${np.lng.toFixed(5)}`; return; }
  });
  let np = null, searchRes = [];
  document.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.xid && t.dataset.xcol) {
      if (!needMe()) return;
      const id = t.dataset.xid, col = t.dataset.xcol;
      const cur = S.sheet[id] ? { ...S.sheet[id], vals: { ...(S.sheet[id].vals || {}) }, paid: { ...(S.sheet[id].paid || {}) } } : { date: '', item: '', vals: {}, paid: {}, actual: 0, note: '', at: Date.now() };
      if (col === 'actual') {
        const raw = t.value.trim();
        const val = parseK(raw);
        cur.actual = val;
        if (hasMathOp(raw) && evalMoneyExpr(raw) !== null) t.title = `${raw} = ${k(val)}`;
        t.value = fmtKInput(val);
      } else if (col.startsWith('m:')) {
        const mid = col.slice(2);
        const raw = t.value.trim();
        const val = parseK(raw);
        if (val === 0) delete cur.vals[mid];
        else cur.vals[mid] = Math.round(val * 10) / 10;
        if (hasMathOp(raw) && evalMoneyExpr(raw) !== null) t.title = `${raw} = ${k(val)}`;
        t.value = fmtKInput(val);
      } else {
        // Giữ nguyên 100% text (chữ x trong tên mục / ngày không bao giờ bị biến thành phép nhân)
        cur[col] = t.value.trim().slice(0, 120);
      }
      await put('sheet', id, cur);
      const ms = members(), cols = sheetRowsSorted();
      renderSheetSummary(ms, computeSheetTotals(ms, cols), cols);
      return;
    }
    if (t.dataset.tstay) {
      if (!needMe()) return;
      const [dk, i] = t.dataset.tstay.split('|');
      const s = planOf(dk).stops.map(x => ({ ...x }));
      if (!s[+i]) return;
      s[+i].stay = Number(t.value) || 60;
      delete dayCache[dk];
      const ok = await savePlan(dk, s);
      if (ok) toast('Đã cập nhật thời lượng', 'ok');
    } else if (t.dataset.w) {
      if (!needMe()) return;
      const [d, i] = t.dataset.w.split('|'), s = planOf(d).stops.map(x => ({ ...x }));
      s[+i].w = t.value;
      const ok = await savePlan(d, s);
      if (ok) toast('Đã đổi khung giờ', 'ok');
    } else if (t.closest?.('#xs-for')) {
      updateSplitPreview();
    } else if (t.closest?.('#af-for')) {
      updateActualSplitPreview();
    } else if (t.id === 'act-filter-cat') {
      actFilterCat = t.value || 'all';
      renderActualListOnly();
    } else if (t.id === 'act-filter-day') {
      actFilterDay = t.value || 'all';
      renderActualListOnly();
    } else if (t.id === 'act-file') {
      if (t.files && t.files.length) addPendingBillFiles(t.files);
      t.value = '';
    } else if (t.id === 'act-autosave') {
      actAutoSave = !!t.checked;
      lsSet('dl27-act-autosave', actAutoSave);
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
    const ok = await put('places', 'p' + Date.now().toString(36), {
      name: name.slice(0, 80), cat: $('np-cat').value, lat: np.lat, lng: np.lng, price: parseK($('np-price').value),
      link: okUrl(np.url) ? np.url.slice(0, 500) : '', note: $('np-note').value.trim().slice(0, 300), by: me
    });
    if (ok) {
      e.target.reset(); np = null; $('np-results').innerHTML = '';
      $('np-status').textContent = 'Đã thêm. Có thể bấm +N1/+N2/+N3 để đưa vào lộ trình.';
      toast('Đã thêm địa điểm mới', 'ok');
    }
  });
  $('xls-split-form').addEventListener('submit', async e => {
    e.preventDefault(); if (!needMe()) return;
    const amt = parseK($('xs-amt').value); if (!(amt > 0)) return;
    const act = parseK($('xs-actual')?.value || '');
    const forIds = [...$('xs-for').querySelectorAll('input:checked')].map(x => x.value);
    if (!forIds.length) { toast('Chọn ít nhất 1 người để chia.', 'err'); return; }
    const share = Math.round((amt / forIds.length) * 10) / 10;
    const vals = {};
    const status = {};
    const allIds = members().map(m => m.id);
    for (const id of forIds) vals[id] = share;
    for (const id of allIds) if (!forIds.includes(id)) status[id] = 'skip';
    const rows = sheetRowsSorted();
    const nextOrd = rows.reduce((mx, [, r]) => Math.max(mx, typeof r.ord === 'number' ? r.ord : 0), -100) + 100;
    const ok = await put('sheet', 'r' + Date.now().toString(36), {
      date: $('xs-date').value.trim().slice(0, 16),
      item: $('xs-item').value.trim().slice(0, 80),
      vals,
      paid: {},
      status,
      actual: act > 0 ? Math.round(act * 10) / 10 : 0,
      note: ($('xs-note')?.value?.trim() || `Chia đều ${forIds.length} người (${k(share)}/người)`).slice(0, 120),
      ord: nextOrd,
      at: Date.now()
    });
    if (ok) {
      e.target.reset();
      e.target.hidden = true;
      toast('Đã thêm vào bảng tính', 'ok');
    }
  });

  $('sa-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const errEl = $('sa-err'), btn = $('sa-submit'), fb = $('sa-fallback');
    const code = ($('sa-code')?.value || '').trim();
    if (!code) return;
    if (btn) btn.disabled = true;
    if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
    if (fb) fb.hidden = true;
    try {
      const r = await fetchWithTimeout('/api/sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ticket', passcode: code, mode: psGateMode })
      }, 8000);
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok || !j.ticket) {
        if (errEl) { errEl.textContent = j.error || 'Sai mật khẩu nhóm hoặc chưa cấu hình Sheet.'; errEl.hidden = false; }
        return;
      }
      const goUrl = `/api/sheet?action=go&mode=${encodeURIComponent(psGateMode)}&ticket=${encodeURIComponent(j.ticket)}`;
      const win = window.open(goUrl, '_blank', 'noopener,noreferrer');
      if (!win) {
        psFallbackGoUrl = goUrl;
        if (fb) fb.hidden = false;
        toast('Trình duyệt chặn tab mới — bấm nút để mở', '');
      } else {
        closeSheetAuthModal();
        toast(psGateMode === 'edit' ? 'Đã mở Google Sheets (cần quyền Write trên Drive)' : 'Đã mở Google Sheets', 'ok');
      }
    } catch {
      if (errEl) { errEl.textContent = 'Không kết nối được máy chủ bảng tính.'; errEl.hidden = false; }
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // ---------- TAB THỰC CHI & AI BILL SCANNER ----------
  const ACTUAL_CATS = {
    an: 'Ăn uống',
    cafe: 'Cà phê',
    nhau: 'Nhậu / Lẩu',
    xe: 'Di chuyển / Xăng',
    o: 'Chỗ ở',
    ve: 'Vé / Check-in',
    khac: 'Mua sắm / Khác'
  };
  let actFilterCat = 'all', actFilterDay = 'all', actSearchQ = '';
  let actAutoSave = lsGet('dl27-act-autosave', true) !== false;
  let actEditId = null;
  let pendingBillFiles = [];
  let billReviewQueue = [];
  let pendingBillClearExisting = false;
  let activeReviewItem = null;

  function isBillPathShared(billPath, ignoreId) {
    if (!billPath) return false;
    return Object.entries(S.actual || {}).some(([id, r]) => id !== ignoreId && r && r.billPath === billPath);
  }
  function actualRowsSorted() {
    return Object.entries(S.actual || {})
      .filter(([, r]) => r && typeof r === 'object')
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  }
  function formatActualItemsText(items) {
    if (!Array.isArray(items) || !items.length) return '';
    return items.map(it => {
      const qty = Number(it.qty) || 1;
      const pk = Number(it.price_k) || 0;
      return `${it.name || ''} | ${qty} | ${pk > 0 ? pk : ''}`.trim();
    }).join('\n');
  }
  function parseActualItemsText(raw) {
    return String(raw || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).slice(0, 40).map(line => {
      const parts = line.split('|').map(p => p.trim());
      const name = (parts[0] || '').slice(0, 80);
      if (!name) return null;
      const qty = Number(parts[1]) > 0 ? Math.round(Number(parts[1]) * 10) / 10 : 1;
      const price_k = parts[2] ? parseK(parts[2]) : 0;
      return { name, qty, price_k };
    }).filter(Boolean);
  }
  function getActualMemberIds(r, ms) {
    const valid = new Set(ms.map(m => m.id));
    if (Array.isArray(r.split) && r.split.length) {
      const f = r.split.filter(id => valid.has(id));
      if (f.length) return f;
    }
    return ms.map(m => m.id);
  }
  function setAiStatus(msg, cls) {
    const el = $('act-ai-status');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'note act-ai-status' + (cls ? ' ' + cls : '');
  }
  function renderPendingBillGrid() {
    const empty = $('act-drop-empty');
    const prev = $('act-drop-prev');
    const grid = $('act-prev-grid');
    if (!empty || !prev || !grid) return;
    if (!pendingBillFiles.length) {
      empty.hidden = false;
      prev.hidden = true;
      grid.innerHTML = '';
      return;
    }
    empty.hidden = true;
    prev.hidden = false;
    grid.innerHTML = pendingBillFiles.map((it, i) => `<div class="act-prev-item"><img src="${esc(it.previewUrl)}" alt="Ảnh bill ${i + 1}"><button type="button" class="act-rm-img" data-rmimg="${i}" aria-label="Xoá ảnh ${i + 1}">×</button></div>`).join('');
  }
  function clearPendingBill() {
    for (const it of pendingBillFiles) {
      try { URL.revokeObjectURL(it.previewUrl); } catch {}
    }
    pendingBillFiles = [];
    if ($('act-file')) $('act-file').value = '';
    renderPendingBillGrid();
    if (actEditId) pendingBillClearExisting = true;
  }
  function removePendingBillAt(idx) {
    if (idx < 0 || idx >= pendingBillFiles.length) return;
    const [removed] = pendingBillFiles.splice(idx, 1);
    if (removed) try { URL.revokeObjectURL(removed.previewUrl); } catch {}
    renderPendingBillGrid();
    if (pendingBillFiles.length) {
      const totalKb = Math.max(1, Math.round(pendingBillFiles.reduce((s, x) => s + (x.file.size || 0), 0) / 1024));
      setAiStatus(`Đã chọn ${pendingBillFiles.length} ảnh (${totalKb} KB). Bấm "AI đọc bill & phân loại".`, '');
    } else {
      setAiStatus('', '');
    }
  }
  function addPendingBillFiles(fileList) {
    const files = [...(fileList || [])];
    const imgs = files.filter(f => f && String(f.type || '').startsWith('image/'));
    if (!imgs.length) {
      toast('Chỉ hỗ trợ file ảnh (JPG, PNG, WEBP, HEIC).', 'err');
      return;
    }
    const maxTotal = 10;
    const remain = Math.max(0, maxTotal - pendingBillFiles.length);
    if (!remain) {
      toast(`Tối đa ${maxTotal} ảnh mỗi lượt.`, 'err');
      return;
    }
    const picked = imgs.slice(0, remain);
    if (imgs.length > remain) toast(`Chỉ thêm ${remain} ảnh đầu (tối đa ${maxTotal} ảnh/lượt).`, '');
    pendingBillClearExisting = false;
    for (const file of picked) {
      pendingBillFiles.push({
        id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        file,
        previewUrl: URL.createObjectURL(file)
      });
    }
    renderPendingBillGrid();
    const totalKb = Math.max(1, Math.round(pendingBillFiles.reduce((s, x) => s + (x.file.size || 0), 0) / 1024));
    setAiStatus(`Đã chọn ${pendingBillFiles.length} ảnh (${totalKb} KB). Bấm "AI đọc bill & phân loại".`, '');
  }
  function compressImageForAI(file, maxDim = 1600, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được ảnh'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result || ''));
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }
  function populateActualSelects() {
    const catSel = $('af-cat');
    if (catSel && !catSel.options.length) {
      catSel.innerHTML = Object.entries(ACTUAL_CATS).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
    }
    const fCat = $('act-filter-cat');
    if (fCat) {
      const cur = actFilterCat;
      fCat.innerHTML = `<option value="all">Tất cả danh mục</option>` +
        Object.entries(ACTUAL_CATS).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
      fCat.value = cur;
    }
  }
  function renderActualMemberChecks(selectedIds) {
    const box = $('af-for');
    if (!box) return;
    const ms = members();
    const selSet = new Set(Array.isArray(selectedIds) && selectedIds.length ? selectedIds : ms.map(m => m.id));
    box.innerHTML = ms.map(m => `<label><input type="checkbox" value="${esc(m.id)}"${selSet.has(m.id) ? ' checked' : ''}><span>${esc(m.name)}</span></label>`).join('');
    updateActualSplitPreview();
  }
  function updateActualSplitPreview() {
    const amt = parseK($('af-amt')?.value || '');
    const vndEl = $('af-vnd');
    if (vndEl) vndEl.textContent = amt > 0 ? `= ${k(amt)}` : '';
    const prevEl = $('af-split-preview');
    if (!prevEl) return;
    const ids = [...document.querySelectorAll('#af-for input:checked')].map(x => x.value);
    if (!(amt > 0)) {
      prevEl.textContent = 'Nhập số tiền để xem mức chia mỗi người.';
      prevEl.classList.remove('ready');
      return;
    }
    if (!ids.length) {
      prevEl.textContent = 'Chọn ít nhất 1 thành viên để chia tiền.';
      prevEl.classList.remove('ready');
      return;
    }
    prevEl.innerHTML = `Thực chi <b>${k(amt)}</b> · Chia <b>${ids.length} người</b> = <b>${k(amt / ids.length)}/người</b> (trừ quỹ chung)`;
    prevEl.classList.add('ready');
  }
  function openNextQueuedBill() {
    if (!billReviewQueue.length) {
      activeReviewItem = null;
      return false;
    }
    const next = billReviewQueue.shift();
    activeReviewItem = next;
    openActualForm(null, next);
    if (billReviewQueue.length) {
      $('af-heading').textContent = `Duyệt bill (còn ${billReviewQueue.length} bill sau)`;
    }
    return true;
  }
  function openActualForm(editId, prefill) {
    populateActualSelects();
    actEditId = editId || null;
    if (editId) { activeReviewItem = null; billReviewQueue = []; }
    pendingBillClearExisting = false;
    const form = $('act-form');
    if (!form) return;
    const d = prefill || {};
    $('af-heading').textContent = editId ? 'Sửa khoản thực chi' : (prefill ? 'Xem trước kết quả & lưu' : 'Thêm khoản thực chi thủ công');
    $('af-submit').textContent = editId ? 'Cập nhật' : (billReviewQueue.length ? 'Lưu & duyệt bill tiếp' : 'Lưu khoản thực chi');
    $('af-title').value = d.title || '';
    $('af-amt').value = d.amount > 0 ? fmtKInput(d.amount) : '';
    $('af-cat').value = ACTUAL_CATS[d.cat] ? d.cat : 'an';
    $('af-date').value = d.date || '';
    $('af-items').value = formatActualItemsText(d.items);
    $('af-note').value = d.note || '';
    const splitIds = Array.isArray(d.split) && d.split.length ? d.split : members().map(m => m.id);
    renderActualMemberChecks(splitIds);
    form.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function closeActualForm() {
    actEditId = null;
    activeReviewItem = null;
    pendingBillClearExisting = false;
    const form = $('act-form');
    if (form) { form.reset(); form.hidden = true; }
  }
  async function runAiBillScan() {
    if (!needMe()) return;
    const note = ($('act-raw-note')?.value || '').trim();
    const filesToScan = pendingBillFiles.slice();
    if (!filesToScan.length && !note) {
      toast('Chọn ảnh bill hoặc nhập ghi chú chi tiêu trước nhé.', 'err');
      return;
    }
    const btn = $('act-scan-btn');
    btn.disabled = true;
    btn.textContent = 'Đang phân tích…';
    setAiStatus('Đang phân tích…', '');
    billReviewQueue = [];

    const tasks = filesToScan.length ? filesToScan.map(it => ({ file: it.file })) : [{ file: null }];
    const msList = members().map(m => ({ id: m.id, name: m.name }));
    const allMemIds = msList.map(m => m.id);
    let savedCount = 0;
    let savedTotal = 0;
    const failedMsgs = [];

    try {
      for (let i = 0; i < tasks.length; i++) {
        const task = tasks[i];
        setAiStatus(tasks.length > 1 ? `Đang phân tích ảnh ${i + 1}/${tasks.length}…` : 'Đang phân tích…', '');
        let imageDataUrl = '';
        if (task.file) {
          imageDataUrl = await compressImageForAI(task.file, 1600, 0.85);
        }
        const r = await fetch('/api/scan-bill', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-group-code': passcode || ''
          },
          body: JSON.stringify({ imageDataUrl, note, members: msList })
        });
        const j = await r.json().catch(() => ({}));
        const bills = Array.isArray(j.bills) && j.bills.length ? j.bills : (j.data ? [j.data] : []);
        if (!r.ok || !j.ok || !bills.length) {
          failedMsgs.push(tasks.length > 1 ? `Ảnh ${i + 1}: ${j.error || 'Lỗi đọc bill'}` : (j.error || `Không đọc được bill (HTTP ${r.status}).`));
          continue;
        }

        const normalized = bills.map(d => ({
          title: String(d.title || 'Khoản thực chi').trim().slice(0, 80),
          amount: Math.round((Number(d.amount_k) || 0) * 10) / 10,
          cat: ACTUAL_CATS[d.cat] ? d.cat : 'khac',
          date: String(d.date || '').trim().slice(0, 16),
          items: Array.isArray(d.items) ? d.items : [],
          note: String(d.note || note).trim().slice(0, 300),
          split: Array.isArray(d.split_members) && d.split_members.length ? d.split_members : allMemIds
        }));

        if (actAutoSave) {
          const canSaveAny = normalized.some(b => b.amount > 0);
          let billUrl = '', billPath = '';
          if (task.file && canSaveAny) {
            setAiStatus(tasks.length > 1 ? `Đang lưu ảnh ${i + 1}/${tasks.length}…` : 'Đang lưu ảnh bill & tự động lưu…', '');
            const ext = (task.file.name.split('.').pop() || 'jpg').toLowerCase();
            const uploaded = await Store.uploadBill(task.file, ext);
            billUrl = uploaded.url || '';
            billPath = uploaded.path || '';
          }
          for (let bi = 0; bi < normalized.length; bi++) {
            const b = normalized[bi];
            if (b.amount > 0) {
              const id = `a${Date.now().toString(36)}-${i}${bi}`;
              const ok = await put('actual', id, {
                title: b.title,
                amount: b.amount,
                cat: b.cat,
                date: b.date,
                items: b.items,
                note: b.note,
                split: b.split,
                billUrl,
                billPath,
                by: me,
                pushedSheetId: '',
                at: Date.now() + bi
              });
              if (ok) {
                savedCount++;
                savedTotal += b.amount;
              }
            } else {
              billReviewQueue.push({ ...b, billUrl, billPath });
            }
          }
        } else {
          let billUrl = '', billPath = '';
          if (task.file) {
            const ext = (task.file.name.split('.').pop() || 'jpg').toLowerCase();
            try {
              const uploaded = await Store.uploadBill(task.file, ext);
              billUrl = uploaded.url || '';
              billPath = uploaded.path || '';
            } catch {}
          }
          for (const b of normalized) {
            billReviewQueue.push({ ...b, billUrl, billPath });
          }
        }
      }

      if (savedCount > 0 || (billReviewQueue.length > 0 && !failedMsgs.length)) {
        clearPendingBill();
        if ($('act-raw-note')) $('act-raw-note').value = '';
      }

      if (savedCount > 0) {
        const parts = [`Đã tự tách & lưu ${savedCount} bill · tổng ${k(Math.round(savedTotal * 10) / 10)}`];
        if (billReviewQueue.length) parts.push(`${billReviewQueue.length} bill cần kiểm tra số tiền`);
        if (failedMsgs.length) parts.push(`${failedMsgs.length} ảnh lỗi`);
        const msg = parts.join(' · ');
        setAiStatus(msg, failedMsgs.length ? 'err' : 'ok');
        toast(msg, 'ok');
        if (billReviewQueue.length) openNextQueuedBill();
        else closeActualForm();
      } else if (billReviewQueue.length > 0) {
        const msg = `Đã tách ${billReviewQueue.length} bill — kiểm tra rồi bấm Lưu.`;
        setAiStatus(msg, 'ok');
        openNextQueuedBill();
      } else {
        const msg = failedMsgs.join(' | ') || 'Không đọc được bill nào.';
        setAiStatus(msg, 'err');
        toast(msg, 'err');
      }
    } catch (e) {
      const msg = e?.message || 'Lỗi kết nối /api/scan-bill.';
      setAiStatus(msg, 'err');
      toast(msg, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = 'AI đọc bill & phân loại';
    }
  }
  function openBillModal(url, caption) {
    const m = $('bill-modal');
    if (!m) return;
    $('bm-img').src = url;
    $('bm-caption').textContent = caption || 'Ảnh bill gốc';
    $('bm-open').href = url;
    m.hidden = false;
    document.body.classList.add('modal-open');
  }
  function closeBillModal() {
    const m = $('bill-modal');
    if (!m) return;
    m.hidden = true;
    $('bm-img').removeAttribute('src');
    if ($('place-modal')?.hidden) document.body.classList.remove('modal-open');
  }
  function computeActualStats() {
    const ms = members();
    const sheetRows = sheetRowsSorted();
    const { bal: fundByMem, grand: fundTotal } = computeSheetTotals(ms, sheetRows);
    const rows = actualRowsSorted();
    const byCat = {}, byDay = {}, shareByMem = {};
    ms.forEach(m => shareByMem[m.id] = 0);
    let actualTotal = 0;
    for (const [, r] of rows) {
      const amt = Math.max(0, Number(r.amount) || 0);
      actualTotal += amt;
      const cat = ACTUAL_CATS[r.cat] ? r.cat : 'khac';
      byCat[cat] = (byCat[cat] || 0) + amt;
      const dayKey = String(r.date || '').trim() || 'Chưa rõ ngày';
      byDay[dayKey] = (byDay[dayKey] || 0) + amt;
      const splitIds = getActualMemberIds(r, ms);
      const per = splitIds.length ? amt / splitIds.length : 0;
      splitIds.forEach(id => shareByMem[id] = (shareByMem[id] || 0) + per);
    }
    const remain = Math.round((fundTotal - actualTotal) * 10) / 10;
    return { ms, rows, fundByMem, fundTotal, actualTotal, remain, byCat, byDay, shareByMem };
  }
  function renderActualListOnly() {
    const listEl = $('act-list');
    if (!listEl) return;
    const ms = members();
    const q = actSearchQ.trim().toLowerCase();
    const rows = actualRowsSorted().filter(([, r]) => {
      if (actFilterCat !== 'all' && (ACTUAL_CATS[r.cat] ? r.cat : 'khac') !== actFilterCat) return false;
      const dayKey = String(r.date || '').trim() || 'Chưa rõ ngày';
      if (actFilterDay !== 'all' && dayKey !== actFilterDay) return false;
      if (q) {
        const itemsStr = Array.isArray(r.items) ? r.items.map(i => i.name).join(' ') : '';
        const blob = `${r.title || ''} ${r.note || ''} ${r.date || ''} ${ACTUAL_CATS[r.cat] || ''} ${itemsStr}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
    if (!rows.length) {
      listEl.innerHTML = `<div class="act-empty">${actualRowsSorted().length ? 'Không có khoản thực chi khớp bộ lọc.' : 'Chưa có khoản thực chi nào. Hãy chụp/chọn ảnh bill hoặc nhập ghi chú ở trên.'}</div>`;
      return;
    }
    listEl.innerHTML = rows.map(([id, r]) => {
      const amt = Math.max(0, Number(r.amount) || 0);
      const cat = ACTUAL_CATS[r.cat] ? r.cat : 'khac';
      const splitIds = getActualMemberIds(r, ms);
      const per = splitIds.length ? amt / splitIds.length : 0;
      const splitTxt = splitIds.length === ms.length
        ? `Cả nhóm (${splitIds.length} người · ${k(per)}/ng)`
        : `${splitIds.map(mid => esc(mname(mid))).join(', ')} (${k(per)}/ng)`;
      const thumb = r.billUrl
        ? `<button type="button" class="act-thumb-btn" data-actbill="${esc(id)}" aria-label="Xem ảnh bill ${esc(r.title || '')}"><img src="${esc(r.billUrl)}" alt="Bill ${esc(r.title || '')}" loading="lazy"></button>`
        : `<div class="act-thumb-ph">No bill</div>`;
      const itemsHtml = Array.isArray(r.items) && r.items.length
        ? `<div class="act-items-detail">${r.items.map(it => `${esc(it.name)}${it.qty && it.qty !== 1 ? ' ×' + it.qty : ''}${it.price_k > 0 ? ' · ' + esc(k(it.price_k)) : ''}`).join(' • ')}</div>`
        : '';
      const pushed = r.pushedSheetId && S.sheet[r.pushedSheetId];
      const pushBtn = pushed
        ? `<span class="act-pushed-badge">✓ Đã đẩy Bảng tính</span>`
        : `<button type="button" class="sm" data-actpush="${esc(id)}">Đẩy sang Bảng tính</button>`;
      return `<article class="act-item">
        ${thumb}
        <div class="act-item-main">
          <div class="act-item-top">
            <div class="act-item-title">${esc(r.title || 'Khoản thực chi')}</div>
            <div class="act-item-amt">${esc(k(amt))}</div>
          </div>
          <div class="act-item-meta">
            <span class="act-cat-pill">${esc(ACTUAL_CATS[cat] || cat)}</span>
            ${r.date ? `<span>📅 ${esc(r.date)}</span>` : ''}
            <span>· ${splitTxt}</span>
          </div>
          ${itemsHtml}
          ${r.note ? `<div class="act-item-note">${esc(r.note)}</div>` : ''}
          <div class="act-item-acts">
            ${pushBtn}
            <button type="button" class="sm" data-actedit="${esc(id)}">Sửa</button>
            <button type="button" class="sm btn-del" data-actdel="${esc(id)}">Xoá</button>
          </div>
        </div>
      </article>`;
    }).join('');
  }
  function renderActual() {
    if (!$('sub-actual')) return;
    populateActualSelects();
    const { ms, rows, fundByMem, fundTotal, actualTotal, remain, byCat, byDay, shareByMem } = computeActualStats();
    const kpiEl = $('act-kpis');
    if (kpiEl) {
      const remCls = remain < -0.4 ? 'kpi-surplus-warn' : remain > 0.4 ? 'kpi-surplus-ok' : '';
      const remValCls = remain < -0.4 ? 'warn-txt' : remain > 0.4 ? 'ok' : '';
      const remTxt = remain < -0.4 ? 'Thiếu ' + k(Math.abs(remain)) : k(remain);
      const avg = ms.length ? actualTotal / ms.length : 0;
      kpiEl.innerHTML = `
      <div class="kpi-card">
        <span class="kpi-lbl">Tổng quỹ đã đóng</span>
        <strong class="kpi-val">${fundTotal > 0.4 ? k(fundTotal) : '0k'}</strong>
        <span class="kpi-sub">từ Bảng tính</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-lbl">Tổng thực chi</span>
        <strong class="kpi-val">${actualTotal > 0.4 ? k(actualTotal) : '0k'}</strong>
        <span class="kpi-sub">${rows.length} hoá đơn/khoản</span>
      </div>
      <div class="kpi-card ${remCls}">
        <span class="kpi-lbl">Quỹ còn lại</span>
        <strong class="kpi-val ${remValCls}">${remTxt}</strong>
        <span class="kpi-sub">Quỹ − Thực chi</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-lbl">Bình quân / người</span>
        <strong class="kpi-val">${avg > 0.4 ? k(avg) : '0k'}</strong>
        <span class="kpi-sub">${ms.length} thành viên</span>
      </div>`;
    }
    const barEl = $('act-budget-bar');
    if (barEl) {
      const b = budget();
      const groupEst = Math.max(1, Math.round(b.total * ms.length));
      const pct = Math.min(100, Math.round((actualTotal / groupEst) * 100));
      const rawPct = Math.round((actualTotal / groupEst) * 100);
      const diff = Math.round(groupEst - actualTotal);
      const over = diff < 0;
      barEl.className = 'card budget-compare' + (over ? ' over' : '');
      barEl.innerHTML = `<div class="card-top" style="margin-bottom:8px">
        <h3 class="card-h">Thực chi vs Dự trù cả nhóm</h3>
        <span class="bc-pct${over ? ' warn' : ''}">${rawPct}%</span>
      </div>
      <div class="bc-nums">
        <span>Thực chi: <b>${actualTotal > 0.4 ? tr(actualTotal) : '0 tr'}</b></span>
        <span>Dự trù ${ms.length} người: <b>${tr(groupEst)}</b></span>
      </div>
      <div class="bc-track" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <div class="bc-foot">${over ? `Vượt dự trù cả nhóm <b>${tr(Math.abs(diff))}</b>.` : `Còn lại so với dự trù: <b>${tr(diff)}</b>.`}</div>`;
    }
    const catEl = $('act-by-cat');
    if (catEl) {
      const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
      const top = Math.max(...entries.map(x => x[1]), 1);
      catEl.innerHTML = entries.length
        ? entries.map(([cid, val]) => {
          const pct = Math.round((val / Math.max(1, actualTotal)) * 100);
          return `<div class="r act-cat-row${actFilterCat === cid ? ' on' : ''}" role="button" tabindex="0" data-actcatfilter="${esc(cid)}">
            <span class="bud-lbl">${esc(ACTUAL_CATS[cid] || cid)} <small class="bud-pct">${pct}%</small></span>
            <div class="bar"><i style="width:${(val / top * 100).toFixed(0)}%"></i></div>
            <b class="bud-val">${esc(k(val))}</b>
          </div>`;
        }).join('')
        : '<div class="note" style="margin:0">Chưa có dữ liệu phân loại.</div>';
    }
    const dayEl = $('act-by-day');
    const dayKeys = Object.keys(byDay).sort();
    if (dayEl) {
      const top = Math.max(...Object.values(byDay), 1);
      dayEl.innerHTML = dayKeys.length
        ? dayKeys.map(dk => {
          const val = byDay[dk];
          return `<div class="r"><span class="bud-lbl">${esc(dk)}</span><div class="bar"><i style="width:${(val / top * 100).toFixed(0)}%"></i></div><b class="bud-val">${esc(k(val))}</b></div>`;
        }).join('')
        : '<div class="note" style="margin:0">Chưa có dữ liệu theo ngày.</div>';
    }
    const fDay = $('act-filter-day');
    if (fDay) {
      const cur = actFilterDay;
      fDay.innerHTML = `<option value="all">Tất cả ngày</option>` + dayKeys.map(dk => `<option value="${esc(dk)}">${esc(dk)}</option>`).join('');
      fDay.value = dayKeys.includes(cur) ? cur : 'all';
      actFilterDay = fDay.value;
    }
    const memTable = $('act-per-member');
    if (memTable) {
      memTable.innerHTML = `<thead><tr><th>Thành viên</th><th>Đã đóng quỹ</th><th>Phần thực chi</th><th>Dư / Thiếu</th></tr></thead><tbody>` +
        ms.map(m => {
          const f = fundByMem[m.id] || 0;
          const s = Math.round((shareByMem[m.id] || 0) * 10) / 10;
          const d = Math.round((f - s) * 10) / 10;
          const cls = d > 0.4 ? 'sur-pos' : d < -0.4 ? 'sur-neg' : '';
          const txt = d > 0.4 ? `Dư ${k(d)}` : d < -0.4 ? `Thiếu ${k(Math.abs(d))}` : 'Đủ';
          return `<tr><td><b>${esc(m.name)}</b></td><td>${esc(k(f))}</td><td>${esc(k(s))}</td><td class="${cls}">${esc(txt)}</td></tr>`;
        }).join('') +
        `</tbody>`;
    }
    renderActualListOnly();
  }
  function copyActualSummary() {
    const { ms, fundByMem, fundTotal, actualTotal, remain, byCat, shareByMem } = computeActualStats();
    const lines = ['TỔNG HỢP THỰC CHI ĐÀ LẠT 2027'];
    lines.push(`Tổng quỹ đã đóng: ${k(fundTotal)}`);
    lines.push(`Tổng thực chi: ${k(actualTotal)}`);
    lines.push(`Quỹ còn lại: ${remain < -0.4 ? 'Thiếu ' + k(Math.abs(remain)) : k(remain)}`);
    const catEntries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    if (catEntries.length) {
      lines.push('', 'Theo danh mục:');
      catEntries.forEach(([cid, val]) => lines.push(`- ${ACTUAL_CATS[cid] || cid}: ${k(val)}`));
    }
    lines.push('', 'Chia theo đầu người:');
    ms.forEach(m => {
      const f = fundByMem[m.id] || 0;
      const s = Math.round((shareByMem[m.id] || 0) * 10) / 10;
      const d = Math.round((f - s) * 10) / 10;
      lines.push(`- ${m.name}: chi ${k(s)} / đóng ${k(f)} (${d > 0.4 ? 'dư ' + k(d) : d < -0.4 ? 'thiếu ' + k(Math.abs(d)) : 'đủ'})`);
    });
    const text = lines.join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('Đã sao chép tổng kết Thực chi để dán Zalo', 'ok')).catch(() => toast('Không sao chép được', 'err'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Đã sao chép tổng kết Thực chi', 'ok'); } catch { toast('Không sao chép được', 'err'); }
      ta.remove();
    }
  }
  function exportActualCsv() {
    const ms = members();
    const rows = actualRowsSorted();
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Ngày', 'Tên mục chi', 'Danh mục', 'Số tiền (k)', 'Chia cho', 'Mức/người (k)', 'Chi tiết món', 'Ghi chú', 'Link ảnh bill'];
    const lines = [head.map(q).join(',')];
    for (const [, r] of rows) {
      const amt = Math.max(0, Number(r.amount) || 0);
      const ids = getActualMemberIds(r, ms);
      const itemsStr = Array.isArray(r.items) ? r.items.map(i => `${i.name} x${i.qty || 1} (${i.price_k || 0}k)`).join('; ') : '';
      lines.push([
        r.date || '', r.title || '', ACTUAL_CATS[r.cat] || 'Khác', amt,
        ids.map(mname).join(', '), ids.length ? Math.round((amt / ids.length) * 10) / 10 : 0,
        itemsStr, r.note || '', r.billUrl || ''
      ].map(q).join(','));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dalat2027-thucchi.csv';
    document.body.appendChild(a); a.click(); a.remove();
    toast('Đã xuất file dalat2027-thucchi.csv', 'ok');
  }
  const actDropEl = $('act-drop');
  if (actDropEl) {
    ['dragenter', 'dragover'].forEach(ev => actDropEl.addEventListener(ev, e => { e.preventDefault(); actDropEl.classList.add('drag'); }));
    ['dragleave', 'drop'].forEach(ev => actDropEl.addEventListener(ev, e => { e.preventDefault(); actDropEl.classList.remove('drag'); }));
    actDropEl.addEventListener('drop', e => {
      if (e.dataTransfer?.files?.length) addPendingBillFiles(e.dataTransfer.files);
    });
  }
  $('act-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!needMe()) return;
    const title = $('af-title').value.trim().slice(0, 80);
    const amount = parseK($('af-amt').value);
    if (!title || !(amount > 0)) { toast('Nhập tên mục chi và số tiền hợp lệ (> 0).', 'err'); return; }
    const split = [...document.querySelectorAll('#af-for input:checked')].map(x => x.value);
    if (!split.length) { toast('Chọn ít nhất 1 thành viên để chia.', 'err'); return; }
    const submitBtn = $('af-submit');
    submitBtn.disabled = true;
    const prevBtnTxt = submitBtn.textContent;
    let restoreBtnTxt = true;
    submitBtn.textContent = 'Đang lưu…';
    try {
      const prev = actEditId ? (S.actual[actEditId] || {}) : (activeReviewItem || {});
      let billUrl = pendingBillClearExisting ? '' : (prev.billUrl || '');
      let billPath = pendingBillClearExisting ? '' : (prev.billPath || '');
      const singleFile = (!activeReviewItem && pendingBillFiles.length === 1) ? pendingBillFiles[0].file : null;
      if (singleFile && !billUrl) {
        const ext = (singleFile.name.split('.').pop() || 'jpg').toLowerCase();
        const uploaded = await Store.uploadBill(singleFile, ext);
        billUrl = uploaded.url || '';
        billPath = uploaded.path || '';
        if (prev.billPath && prev.billPath !== billPath && !isBillPathShared(prev.billPath, actEditId) && Store.deleteBill) {
          await Store.deleteBill(prev.billPath);
        }
      } else if (pendingBillClearExisting && prev.billPath && !isBillPathShared(prev.billPath, actEditId) && Store.deleteBill) {
        await Store.deleteBill(prev.billPath);
      }
      const id = actEditId || ('a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4));
      const payload = {
        title,
        amount: Math.round(amount * 10) / 10,
        cat: ACTUAL_CATS[$('af-cat').value] ? $('af-cat').value : 'khac',
        date: $('af-date').value.trim().slice(0, 16),
        items: parseActualItemsText($('af-items').value),
        note: $('af-note').value.trim().slice(0, 300),
        split,
        billUrl,
        billPath,
        by: prev.by || me,
        pushedSheetId: prev.pushedSheetId || '',
        at: prev.at || Date.now()
      };
      const ok = await put('actual', id, payload);
      if (ok) {
        restoreBtnTxt = false;
        const wasEdit = !!actEditId;
        const usedReview = !!activeReviewItem;
        if (!usedReview) {
          clearPendingBill();
          if ($('act-raw-note')) $('act-raw-note').value = '';
          setAiStatus('', '');
        }
        closeActualForm();
        const hasNext = openNextQueuedBill();
        if (!hasNext) submitBtn.textContent = 'Lưu khoản thực chi';
        toast(wasEdit ? 'Đã cập nhật khoản thực chi' : (hasNext ? 'Đã lưu — mở bill tiếp theo' : 'Đã lưu khoản thực chi'), 'ok');
      }
    } catch (err) {
      toast('Lỗi lưu ảnh/dữ liệu: ' + (err?.message || 'không rõ'), 'err');
    } finally {
      submitBtn.disabled = false;
      if (restoreBtnTxt) submitBtn.textContent = prevBtnTxt;
    }
  });

  // ---------- khởi động ----------
  (async function boot() {
    if ($('act-autosave')) $('act-autosave').checked = actAutoSave;
    // Lăn chuột để phóng to / thu nhỏ + kéo để di chuyển bảng Timeline
    const psVp = $('ps-viewport');
    if (psVp) {
      psVp.addEventListener('wheel', e => {
        if (!psData || !psData.length) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        applySheetZoom(psZoom * factor, e.clientX, e.clientY);
      }, { passive: false });
      let panState = null;
      psVp.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('button,a,input')) return;
        panState = { id: e.pointerId, x: e.clientX, y: e.clientY, sl: psVp.scrollLeft, st: psVp.scrollTop, moved: false };
      });
      psVp.addEventListener('pointermove', e => {
        if (!panState || e.pointerId !== panState.id) return;
        const dx = e.clientX - panState.x, dy = e.clientY - panState.y;
        if (!panState.moved && Math.hypot(dx, dy) < 4) return;
        panState.moved = true;
        psVp.classList.add('panning');
        psVp.scrollLeft = panState.sl - dx;
        psVp.scrollTop = panState.st - dy;
      });
      const endPan = () => { panState = null; psVp.classList.remove('panning'); };
      psVp.addEventListener('pointerup', endPan);
      psVp.addEventListener('pointercancel', endPan);
      psVp.addEventListener('pointerleave', endPan);
      // 2-finger pinch-to-zoom trên điện thoại
      let pinch = null;
      const touchDist = ts => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
      psVp.addEventListener('touchstart', e => {
        if (e.touches.length === 2 && psData && psData.length) {
          panState = null;
          psVp.classList.remove('panning');
          pinch = {
            dist: Math.max(10, touchDist(e.touches)),
            zoom: psZoom,
            mx: (e.touches[0].clientX + e.touches[1].clientX) / 2,
            my: (e.touches[0].clientY + e.touches[1].clientY) / 2
          };
        }
      }, { passive: true });
      psVp.addEventListener('touchmove', e => {
        if (pinch && e.touches.length === 2) {
          e.preventDefault();
          const d = touchDist(e.touches);
          const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          applySheetZoom(pinch.zoom * (d / pinch.dist), mx, my);
        }
      }, { passive: false });
      const endPinch = e => { if (!e.touches || e.touches.length < 2) pinch = null; };
      psVp.addEventListener('touchend', endPinch, { passive: true });
      psVp.addEventListener('touchcancel', endPinch, { passive: true });
    }
    $('np-cat').innerHTML = Object.entries(CATS).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
    renderApiPop();
    if (window.innerWidth <= 960) setMapOpen(false);
    else setMapOpen(true);
    route();
    renderGate();
    loadWeather(true);
    if (passcode) {
      setSyncStatus('syncing', '');
      const authRes = await verifyPasscode(passcode);
      if (authRes.ok) {
        authed = true;
        passcode = authRes.passcode;
        clearDayCacheAll();
        await startStore(authRes);
        if (Store.mode === 'cloud') lastSyncAt = Date.now();
        renderApiPop();
        renderGate();
        if ($('timeline')?.classList.contains('on')) loadPrivateSheet(false);
        return;
      }
      if (authRes.invalid) {
        passcode = '';
        lsSet('dl27-passcode', '');
      }
    }
    ready = true;
    renderCommon();
    setSyncStatus('local', '');
    renderApiPop();
    renderGate();
  })();
  const scrollTopBtn = $('scroll-top');
  if (scrollTopBtn) {
    const syncScrollTop = () => { scrollTopBtn.hidden = window.scrollY < 420; };
    window.addEventListener('scroll', syncScrollTop, { passive: true });
    syncScrollTop();
  }
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if ($('timeline')?.classList.contains('on') && psData && psData.length) {
        if (psFitLocked) fitSheetZoom();
        else applySheetZoom(psZoom);
      }
      if (tpState?.anchor && !$('time-pop')?.hidden) {
        positionTimePicker(tpState.anchor);
      }
    });
  }, { passive: true });
  // Nắm kéo nguyên 1 hàng trong khuôn tbody của bảng chi phí (Pointer Events: mượt trên cả PC & Mobile)
  const xlsTbl = $('xls-table');
  if (xlsTbl) {
    let rowDrag = null;
    const resetRowDragDom = () => {
      const tbody = xlsTbl.querySelector('tbody');
      if (tbody) tbody.classList.remove('is-reordering');
      xlsTbl.querySelectorAll('tbody tr[data-xrow]').forEach(tr => {
        tr.classList.remove('row-dragging', 'row-shift');
        tr.style.transform = '';
      });
    };
    xlsTbl.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const tr = e.target.closest?.('tbody tr[data-xrow]');
      if (!tr) return;
      const isHandle = Boolean(e.target.closest?.('.drag-handle'));
      if (!isHandle && e.target.closest?.('input, button, select, textarea, a, label')) return;
      const tbody = tr.parentElement;
      const rows = [...tbody.querySelectorAll('tr[data-xrow]')];
      if (rows.length < 2) return;
      const fromIdx = rows.indexOf(tr);
      const tbodyRect = tbody.getBoundingClientRect();
      const trRect = tr.getBoundingClientRect();
      rowDrag = {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        tbody,
        rows,
        tr,
        fromIdx,
        toIdx: fromIdx,
        dragH: trRect.height,
        minDy: tbodyRect.top - trRect.top,
        maxDy: tbodyRect.bottom - trRect.bottom,
        mids: rows.map(el => { const rc = el.getBoundingClientRect(); return rc.top + rc.height / 2; })
      };
      if (isHandle && tr.setPointerCapture) {
        try { tr.setPointerCapture(e.pointerId); } catch {}
      }
    });
    window.addEventListener('pointermove', e => {
      if (!rowDrag || e.pointerId !== rowDrag.pointerId) return;
      const dx = e.clientX - rowDrag.startX;
      const dyRaw = e.clientY - rowDrag.startY;
      if (!rowDrag.active) {
        if (Math.hypot(dx, dyRaw) < 6) return;
        if (rowDrag.pointerType !== 'mouse' && Math.abs(dyRaw) < Math.abs(dx)) {
          rowDrag = null;
          return;
        }
        rowDrag.active = true;
        isRowDragging = true;
        rowDrag.tbody.classList.add('is-reordering');
        rowDrag.tr.classList.add('row-dragging');
        rowDrag.rows.forEach(el => { if (el !== rowDrag.tr) el.classList.add('row-shift'); });
      }
      e.preventDefault();
      // Giới hạn chặt trong khuôn tbody (không bao giờ kéo lên header hay ra khỏi bảng)
      const dy = Math.max(rowDrag.minDy, Math.min(rowDrag.maxDy, dyRaw));
      rowDrag.tr.style.transform = `translate3d(0, ${dy}px, 0)`;

      const dragCenter = rowDrag.mids[rowDrag.fromIdx] + dy;
      let targetIdx = rowDrag.fromIdx;
      for (let i = 0; i < rowDrag.mids.length; i++) {
        if (i < rowDrag.fromIdx && dragCenter < rowDrag.mids[i]) { targetIdx = i; break; }
      }
      if (targetIdx === rowDrag.fromIdx) {
        for (let i = rowDrag.mids.length - 1; i > rowDrag.fromIdx; i--) {
          if (dragCenter > rowDrag.mids[i]) { targetIdx = i; break; }
        }
      }
      if (targetIdx !== rowDrag.toIdx) {
        rowDrag.toIdx = targetIdx;
        rowDrag.rows.forEach((el, i) => {
          if (i === rowDrag.fromIdx) return;
          let shift = 0;
          if (rowDrag.fromIdx < targetIdx && i > rowDrag.fromIdx && i <= targetIdx) shift = -rowDrag.dragH;
          else if (rowDrag.fromIdx > targetIdx && i >= targetIdx && i < rowDrag.fromIdx) shift = rowDrag.dragH;
          el.style.transform = shift ? `translate3d(0, ${shift}px, 0)` : '';
        });
      }
    }, { passive: false });
    const finishRowDrag = async e => {
      if (!rowDrag || (e && e.pointerId !== rowDrag.pointerId)) return;
      const d = rowDrag;
      rowDrag = null;
      isRowDragging = false;
      resetRowDragDom();
      if (d.active && d.fromIdx !== d.toIdx) {
        if (!needMe()) return;
        await reorderSheetRowByIndex(d.fromIdx, d.toIdx);
      }
    };
    window.addEventListener('pointerup', finishRowDrag);
    window.addEventListener('pointercancel', finishRowDrag);
  }

  window.__dl = { S: () => S, computeDay, planOf, buildCsvText, sheetExportPayload, buildTripSummaryText, buildTripExportPayload, evalMoneyExpr, getCellStatus, reorderSheetRow, reorderSheetRowByIndex, loadPrivateSheet, gmQuery, gmPlace, gmDir, getTemplates: () => TRIP_TEMPLATES, openPlaceModal, closePlaceModal, askConfirm, closeConfirmModal, placeSearchBlob };
}
