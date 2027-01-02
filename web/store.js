// Lưu trữ chung: đồng bộ đám mây realtime hoặc lưu cục bộ khi ngoại tuyến.
// Mỗi bản ghi có id dạng "bộ_sưu_tập:khoá", ví dụ votes:chis, plan:d1, exp:e1, cfg:start, cfg:stay.
(function () {
  const rows = {};              // id -> data
  let sb = null, channel = null, channelState = 'idle', mode = 'local', onChange = () => {}, status = () => {};
  const LS = 'dl27-kv';
  const saveLocal = () => {
    try {
      const snap = {};
      for (const [k, v] of Object.entries(rows)) {
        if (k !== 'cfg:sheetUrl') snap[k] = v;
      }
      localStorage.setItem(LS, JSON.stringify(snap));
    } catch {}
  };
  const emitState = state => {
    try { window.dispatchEvent(new CustomEvent('dl:status', { detail: { service: 'supabase', state } })); } catch {}
  };

  function split() {
    const out = {};
    for (const [id, d] of Object.entries(rows)) {
      const i = id.indexOf(':');
      if (i > 0) (out[id.slice(0, i)] ||= {})[id.slice(i + 1)] = d;
    }
    return out;
  }

  function isAuthError(error) {
    if (!error) return false;
    const msg = String(error.message || '').toLowerCase();
    return error.status === 401 || error.status === 403 || error.code === '42501' || msg.includes('row-level security');
  }

  function teardownChannel() {
    if (channel && sb) {
      try { sb.removeChannel(channel); } catch {}
    }
    channel = null;
    channelState = 'idle';
  }

  function subscribeRealtime() {
    if (!sb) return;
    teardownChannel();
    channel = sb.channel('kv-live-' + Date.now().toString(36))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kv' }, p => {
        const changedId = (p.old && p.old.id) || (p.new && p.new.id) || '';
        if (changedId === 'cfg:sheetUrl') return;
        if (p.eventType === 'DELETE') {
          if (p.old && p.old.id) delete rows[p.old.id];
        } else if (p.new && p.new.id) {
          rows[p.new.id] = p.new.data;
        }
        saveLocal();
        emitState('synced');
        // Mục trạng thái do Apps Script ghi sau mỗi lần đồng bộ: báo riêng, không vẽ lại cả trang.
        if (changedId === 'cfg:sheetSync') {
          try { window.dispatchEvent(new CustomEvent('dl:sheetsync', { detail: rows[changedId] || null })); } catch {}
          return;
        }
        if (changedId === 'cfg:sheetPing') return;
        onChange(split());
      })
      .subscribe(s => {
        channelState = s;
        if (s === 'SUBSCRIBED') {
          emitState('synced');
          status('cloud');
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
          emitState('err');
          status('error', 'Mất kết nối tự động');
        }
      });
  }

  async function loadAllFromCloud() {
    const { data, error } = await sb.from('kv').select('id,data').neq('id', 'cfg:sheetUrl');
    if (error) {
      emitState('err');
      throw error;
    }
    for (const k of Object.keys(rows)) delete rows[k];
    (data || []).forEach(r => { if (r.id !== 'cfg:sheetUrl') rows[r.id] = r.data; });
    saveLocal();
    emitState('synced');
  }

  async function init(cfg, cb, st) {
    onChange = cb;
    status = st || status;
    for (const k of Object.keys(rows)) delete rows[k];
    try { Object.assign(rows, JSON.parse(localStorage.getItem(LS) || '{}')); } catch {}
    delete rows['cfg:sheetUrl'];

    teardownChannel();

    const url = cfg && cfg.SUPABASE_URL;
    const key = cfg && cfg.SUPABASE_ANON_KEY;
    const groupCode = cfg && cfg.GROUP_PASSCODE ? String(cfg.GROUP_PASSCODE).trim() : '';

    if (url && key && window.supabase) {
      try {
        status('syncing');
        emitState('syncing');
        const opts = groupCode ? { global: { headers: { 'x-group-code': groupCode } } } : {};
        sb = window.supabase.createClient(url, key, opts);
        await loadAllFromCloud();
        mode = 'cloud';
        subscribeRealtime();
        status('cloud');
      } catch (e) {
        teardownChannel();
        sb = null;
        mode = 'local';
        emitState('err');
        status(isAuthError(e) ? 'auth_error' : 'error', 'Không kết nối được máy chủ dữ liệu');
      }
    } else {
      sb = null;
      mode = 'local';
      emitState('local');
      status('local');
    }
    onChange(split());
  }

  function disconnect() {
    teardownChannel();
    sb = null;
    mode = 'local';
  }

  async function refresh() {
    if (mode !== 'cloud' || !sb) {
      emitState('local');
      status(mode);
      onChange(split());
      return { ok: false, mode };
    }
    try {
      emitState('syncing');
      await loadAllFromCloud();
      if (channelState !== 'SUBSCRIBED') subscribeRealtime();
      status('cloud');
      onChange(split());
      return { ok: true, mode: 'cloud' };
    } catch (e) {
      const authErr = isAuthError(e);
      emitState('err');
      status(authErr ? 'auth_error' : 'error', 'Không tải được dữ liệu');
      return { ok: false, authError: authErr, mode: 'cloud' };
    }
  }

  async function put(id, data) {
    const prev = Object.prototype.hasOwnProperty.call(rows, id) ? rows[id] : undefined;
    rows[id] = data;
    if (mode === 'cloud' && sb) {
      const { error } = await sb.from('kv').upsert({ id, data, updated_at: new Date().toISOString() });
      if (error) {
        if (prev === undefined) delete rows[id]; else rows[id] = prev;
        emitState('err');
        status(isAuthError(error) ? 'auth_error' : 'error', 'Không lưu được dữ liệu');
        onChange(split());
        return false;
      }
      saveLocal();
      emitState('synced');
      status('cloud');
    } else {
      saveLocal();
      emitState('local');
    }
    onChange(split());
    return true;
  }

  async function del(id) {
    const prev = Object.prototype.hasOwnProperty.call(rows, id) ? rows[id] : undefined;
    delete rows[id];
    if (mode === 'cloud' && sb) {
      const { error } = await sb.from('kv').delete().eq('id', id);
      if (error) {
        if (prev !== undefined) rows[id] = prev;
        emitState('err');
        status(isAuthError(error) ? 'auth_error' : 'error', 'Không xoá được dữ liệu');
        onChange(split());
        return false;
      }
      saveLocal();
      emitState('synced');
      status('cloud');
    } else {
      saveLocal();
      emitState('local');
    }
    onChange(split());
    return true;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Không đọc được file ảnh'));
      reader.readAsDataURL(file);
    });
  }

  async function makeLocalThumb(file, maxDim = 900, quality = 0.72) {
    const rawUrl = await fileToDataUrl(file);
    return await new Promise(resolve => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        try { resolve(c.toDataURL('image/jpeg', quality)); } catch { resolve(rawUrl); }
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    });
  }

  async function uploadBill(file, ext) {
    if (!file) return { url: '', path: '' };
    const safeExt = String(ext || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    if (mode === 'cloud' && sb) {
      const filePath = `bill-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;
      const { error } = await sb.storage.from('bills').upload(filePath, file, {
        contentType: file.type || 'image/jpeg',
        upsert: false
      });
      if (error) {
        emitState('err');
        throw new Error(error.message || 'Không tải được ảnh lên kho lưu trữ');
      }
      emitState('synced');
      const { data } = sb.storage.from('bills').getPublicUrl(filePath);
      return { url: data?.publicUrl || '', path: filePath };
    }
    const url = await makeLocalThumb(file);
    return { url, path: '' };
  }

  async function deleteBill(filePath) {
    if (!filePath || mode !== 'cloud' || !sb) return true;
    const { error } = await sb.storage.from('bills').remove([filePath]);
    emitState(error ? 'err' : 'synced');
    return !error;
  }

  window.Store = {
    init, refresh, disconnect, put, del, uploadBill, deleteBill,
    get mode() { return mode; },
    get realtimeOk() { return mode === 'cloud' && channelState === 'SUBSCRIBED'; }
  };
})();
