// Lưu trữ chung: Supabase (realtime) hoặc localStorage khi chưa cấu hình.
// Mỗi bản ghi có id dạng "bộ_sưu_tập:khoá", ví dụ votes:chis, plan:d1, exp:e1, cfg:start, cfg:stay.
(function () {
  const rows = {};              // id -> data
  let sb = null, channel = null, mode = 'local', onChange = () => {}, status = () => {};
  const LS = 'dl27-kv';
  const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(rows)); } catch {} };
  const emitApi = (op, ms, ok) => {
    try { window.dispatchEvent(new CustomEvent('dl:api', { detail: { service: 'supabase', op, ms: Math.round(ms), ok } })); } catch {}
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

  async function loadAllFromCloud() {
    const t0 = performance.now();
    const { data, error } = await sb.from('kv').select('id,data').neq('id', 'cfg:sheetUrl');
    emitApi('select kv', performance.now() - t0, !error);
    if (error) throw error;
    for (const k of Object.keys(rows)) delete rows[k];
    data.forEach(r => { if (r.id !== 'cfg:sheetUrl') rows[r.id] = r.data; });
  }

  async function init(cfg, cb, st) {
    onChange = cb;
    status = st || status;
    for (const k of Object.keys(rows)) delete rows[k];
    try { Object.assign(rows, JSON.parse(localStorage.getItem(LS) || '{}')); } catch {}
    delete rows['cfg:sheetUrl'];

    if (channel && sb) {
      try { sb.removeChannel(channel); } catch {}
      channel = null;
    }

    const url = cfg && cfg.SUPABASE_URL;
    const key = cfg && cfg.SUPABASE_ANON_KEY;
    const groupCode = cfg && cfg.GROUP_PASSCODE ? String(cfg.GROUP_PASSCODE).trim() : '';

    if (url && key && window.supabase) {
      try {
        const opts = groupCode ? { global: { headers: { 'x-group-code': groupCode } } } : {};
        sb = window.supabase.createClient(url, key, opts);
        await loadAllFromCloud();
        mode = 'cloud';
        channel = sb.channel('kv-live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'kv' }, p => {
            const changedId = (p.old && p.old.id) || (p.new && p.new.id) || '';
            if (changedId === 'cfg:sheetUrl') return;
            if (p.eventType === 'DELETE') {
              if (p.old && p.old.id) delete rows[p.old.id];
            } else if (p.new && p.new.id) {
              rows[p.new.id] = p.new.data;
            }
            onChange(split());
          })
          .subscribe(s => {
            if (s === 'SUBSCRIBED') status('cloud');
            else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') status('error', 'Mất kết nối realtime');
          });
        status('cloud');
      } catch (e) {
        sb = null;
        mode = 'local';
        status('error', e.message);
      }
    } else {
      sb = null;
      mode = 'local';
      status('local');
    }
    onChange(split());
  }

  async function refresh() {
    if (mode !== 'cloud' || !sb) {
      status(mode);
      onChange(split());
      return true;
    }
    try {
      await loadAllFromCloud();
      status('cloud');
      onChange(split());
      return true;
    } catch (e) {
      status(isAuthError(e) ? 'auth_error' : 'error', e.message);
      return false;
    }
  }

  async function put(id, data) {
    const prev = Object.prototype.hasOwnProperty.call(rows, id) ? rows[id] : undefined;
    rows[id] = data;
    if (mode === 'cloud') {
      const t0 = performance.now();
      const { error } = await sb.from('kv').upsert({ id, data, updated_at: new Date().toISOString() });
      emitApi('upsert ' + id.split(':')[0], performance.now() - t0, !error);
      if (error) {
        if (prev === undefined) delete rows[id]; else rows[id] = prev;
        status(isAuthError(error) ? 'auth_error' : 'error', error.message);
        onChange(split());
        return false;
      }
    } else {
      saveLocal();
    }
    onChange(split());
    return true;
  }

  async function del(id) {
    const prev = Object.prototype.hasOwnProperty.call(rows, id) ? rows[id] : undefined;
    delete rows[id];
    if (mode === 'cloud') {
      const t0 = performance.now();
      const { error } = await sb.from('kv').delete().eq('id', id);
      emitApi('delete ' + id.split(':')[0], performance.now() - t0, !error);
      if (error) {
        if (prev !== undefined) rows[id] = prev;
        status(isAuthError(error) ? 'auth_error' : 'error', error.message);
        onChange(split());
        return false;
      }
    } else {
      saveLocal();
    }
    onChange(split());
    return true;
  }

  window.Store = { init, refresh, put, del, get mode() { return mode; } };
})();
