{
// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okUrl = u => typeof u === 'string' && u.startsWith('https://');
const mapsUrl = n => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(n + ' Đà Lạt');
const k = n => Math.round(n).toLocaleString('vi-VN') + 'k';
const tr = n => (n / 1000).toLocaleString('vi-VN', {maximumFractionDigits: 2}) + ' tr';
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dlabel = s => { const d = pd(s); return WD[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); };
const CATS = {may: 'Săn mây', cafe: 'Cà phê', an: 'Ăn', nhau: 'Nhậu', checkin: 'Check-in', o: 'Chỗ ở'};
const TRUST = {3: 'Tin cậy cao', 2: 'Tin cậy vừa', 1: 'Ít nguồn, cần check'};
const lsGet = (key, d) => { try { const v = localStorage.getItem(key); return v == null ? d : JSON.parse(v); } catch { return d; } };
const lsSet = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };

// ---------- state ----------
let J = null;              // places.json
let db = null;             // shared store or null
const S = {avail: {}, votes: {}, places: {}, check: {}, exp: {}, cfg: {}};
let me = lsGet('dl27-me', '');
let filt = lsGet('dl27-filter', 'all');
let readOnly = false;

const members = () => (Array.isArray(S.cfg.main?.members) && S.cfg.main.members.length ? S.cfg.main.members : J.members);
const mname = id => members().find(m => m.id === id)?.name || id;
const cfg = () => S.cfg.main || {};

// ---------- store ----------
function banner(msg) { const b = $('banner'); b.textContent = msg || ''; b.hidden = !msg; }
async function put(col, id, data) {
  if (!db) { S[col][id] = data; lsSet('dl27-local', S); renderAll(); return; }
  try { await db.doc(col + '/' + id).set(data); }
  catch (e) {
    if (e?.code === 'invalid_argument') { readOnly = true; banner('Bạn đang ở quyền chỉ xem nên không lưu được. Nhờ chủ link share cho bạn quyền Editor.'); }
    else if (e?.code === 'quota_exceeded') banner('Database đã đầy, không lưu thêm được.');
    else banner('Chưa lưu được, thử lại sau ít giây.');
  }
}
async function del(col, id) {
  if (!db) { delete S[col][id]; lsSet('dl27-local', S); renderAll(); return; }
  try { await db.doc(col + '/' + id).delete(); } catch { banner('Chưa xoá được, thử lại sau.'); }
}
function subscribe() {
  let pending = Object.keys(S).length, timer = setTimeout(() => $('sync').textContent = 'Chưa tải được dữ liệu chung, có thể đang lỗi mạng.', 10000);
  for (const col of Object.keys(S)) {
    let first = true;
    db.collection(col).onSnapshot(snap => {
      const o = {}; for (const d of snap.docs) o[d.id] = d.data();
      S[col] = o;
      if (first && !snap.metadata.fromCache) { first = false; if (--pending === 0) { clearTimeout(timer); $('sync').textContent = 'Đã đồng bộ với cả nhóm'; } }
      renderAll();
    }, e => { clearTimeout(timer); $('sync').textContent = 'Mất kết nối dữ liệu chung'; });
  }
}

// ---------- derived ----------
function allPlaces() {
  const custom = Object.entries(S.places).map(([id, p]) => ({
    id: 'u-' + id, name: String(p.name || ''), cat: CATS[p.cat] ? p.cat : 'cafe', zone: J.zones[p.zone] ? p.zone : 'tt',
    slots: J.slots.filter(s => s.cats.includes(p.cat)).map(s => s.id), open: 'Kiểm tra Maps',
    p: [Number(p.price) || 0, Number(p.price) || 0], new: null, trust: 1, note: String(p.note || ''), link: p.link, by: p.by, custom: true
  }));
  return J.places.concat(custom);
}
function votesFor(pid) {
  let up = [], down = [];
  for (const [mid, d] of Object.entries(S.votes)) { const v = d?.v?.[pid]; if (v === 1) up.push(mid); else if (v === -1) down.push(mid); }
  return {up, down, net: up.length - down.length};
}
const avgP = p => (p.p[0] + p.p[1]) / 2;

function windows() {
  const ds = J.dates, out = [];
  for (let s = 0; s + 3 < ds.length; s++) {
    let score = 0, full = 0, who = [];
    for (const m of members()) {
      const a = S.avail[m.id]?.d || {};
      const st = ds.slice(s, s + 4).map(d => a[d] || '');
      if (st.includes('n')) continue;
      if (st.every(x => x === 'y')) { score += 1; full++; who.push(m.id); } else score += .5;
    }
    out.push({s, start: ds[s], end: ds[s + 3], score, full, who});
  }
  return out;
}
function chosenStart() {
  const w = windows(), c = cfg().start;
  if (c && w.some(x => x.start === c)) return c;
  return w.slice().sort((a, b) => b.score - a.score || a.s - b.s)[0].start;
}

function buildTimeline() {
  const start = chosenStart(), si = J.dates.indexOf(start);
  const places = allPlaces().filter(p => p.cat !== 'o');
  const pins = cfg().pins || {}, zones = cfg().zones || J.dayZones;
  const used = new Set(Object.values(pins).filter(v => v && v !== 'skip'));
  const days = [];
  for (let d = 0; d < 3; d++) {
    const date = J.dates[si + 1 + d] || '', zone = zones[d] || J.dayZones[d];
    const rows = [];
    for (const sl of J.slots) {
      if (d === 2 && sl.id === 'night') continue;
      const key = 'd' + d + '-' + sl.id;
      const cands = places.filter(p => p.slots.includes(sl.id) && sl.cats.includes(p.cat)).map(p => {
        const v = votesFor(p.id).net;
        const zs = p.zone === zone ? 4 : p.zone === 'tt' ? 1 : -6;
        return {p, score: v * 3 + zs + p.trust * .5 + (p.new ? 1 : 0), net: v};
      }).sort((a, b) => b.score - a.score);
      let pick = null, pinned = false;
      if (pins[key] === 'skip') { pinned = true; }
      else if (pins[key]) { pick = places.find(p => p.id === pins[key]) || null; pinned = !!pick; }
      if (!pinned) {
        const c = cands.find(c => !used.has(c.p.id) && c.net > -2);
        pick = c ? c.p : null;
      }
      if (pick) used.add(pick.id);
      rows.push({key, sl, pick, pinned, cands});
    }
    days.push({d, date, zone, rows});
  }
  return days;
}
function stayPick() {
  const st = allPlaces().filter(p => p.cat === 'o');
  const c = cfg().stay && st.find(p => p.id === cfg().stay);
  if (c) return c;
  return st.slice().sort((a, b) => votesFor(b.id).net - votesFor(a.id).net || avgP(a) - avgP(b))[0];
}
function budget() {
  const F = J.fixed, days = buildTimeline(), stay = stayPick();
  const items = [];
  items.push(['Xe Sài Gòn – Đà Lạt (2 chiều)', F.bus]);
  items.push(['Chỗ ở ' + F.nights + ' đêm: ' + (stay ? stay.name : '—'), stay ? avgP(stay) * F.nights : 0]);
  items.push(['Thuê xe máy 3 ngày (chia 2)', F.bike]);
  items.push(['Xăng (chia 2)', F.fuel]);
  const byCat = {};
  for (const day of days) for (const r of day.rows) if (r.pick) byCat[r.pick.cat] = (byCat[r.pick.cat] || 0) + avgP(r.pick);
  for (const c of ['may', 'an', 'cafe', 'nhau', 'checkin']) if (byCat[c]) items.push([CATS[c] + ' (theo timeline)', byCat[c]]);
  const sub = items.reduce((a, b) => a + b[1], 0);
  items.push(['Dự phòng ' + Math.round(F.buffer * 100) + '%', sub * F.buffer]);
  return {items, total: sub * (1 + F.buffer)};
}

// ---------- render ----------
function renderMe() {
  const sel = $('me');
  sel.innerHTML = '<option value="">— chọn tên —</option>' + members().map(m => `<option value="${esc(m.id)}"${m.id === me ? ' selected' : ''}>${esc(m.name)}</option>`).join('');
}
function renderKpis() {
  const start = chosenStart(), i = J.dates.indexOf(start), w = windows().find(x => x.start === start);
  $('k-date').textContent = dlabel(start) + ' → ' + dlabel(J.dates[i + 3]);
  const b = budget().total; $('k-bud').textContent = tr(b);
  $('k-ok').textContent = (w ? w.full : 0) + '/' + members().length;
}
function renderTimeline() {
  const days = buildTimeline(), zones = J.zones;
  $('days').innerHTML = days.map(day => {
    const fixedTop = day.d === 0 ? `<div class="slot fixed"><div class="t">4:30 – 5:00</div><div class="n">Xuống xe, nhận 3 xe máy</div><div class="s">Đi thẳng tới điểm săn mây, gửi balo ở chỗ ở sau.</div></div>` : '';
    const rows = day.rows.map(r => {
      const p = r.pick;
      const opts = '<option value="">Tự động</option><option value="skip"' + (cfg().pins?.[r.key] === 'skip' ? ' selected' : '') + '>Bỏ trống / nghỉ</option>' +
        r.cands.slice(0, 15).map(c => `<option value="${esc(c.p.id)}"${r.pinned && p && p.id === c.p.id ? ' selected' : ''}>${esc(c.p.name)} (${c.net >= 0 ? '+' : ''}${c.net})</option>`).join('');
      const extra = (day.d === 0 && r.sl.id === 'afternoon') ? `<div class="s">14:00 nhận phòng, tắm rửa.</div>` :
                    (day.d === 2 && r.sl.id === 'lunch') ? `<div class="s">12:00 trả phòng, gửi đồ.</div>` : '';
      return `<div class="slot"><div class="t">${esc(r.sl.t)} · ${esc(r.sl.label)}${r.pinned ? '<span class="pin">ghim</span>' : ''}</div>
        ${p ? `<div class="n"><a href="${okUrl(p.link) ? esc(p.link) : esc(mapsUrl(p.name))}" target="_blank" rel="noopener">${esc(p.name)}</a></div>
        <div class="s">${p.p[1] ? '~' + k(avgP(p)) + '/người' : 'Miễn phí'} · ${esc(zones[p.zone] ? zones[p.zone].split(' (')[0] : '')}${p.new ? ' · mới ' + p.new : ''}</div>` : `<div class="s">Trống, nghỉ ngơi</div>`}
        ${extra}
        <select data-pin="${esc(r.key)}" aria-label="Chọn điểm cho ${esc(r.sl.label)}">${opts}</select></div>`;
    }).join('');
    const fixedEnd = day.d === 2 ? `<div class="slot fixed"><div class="t">21:00 – 22:00</div><div class="n">Trả xe máy, lên xe về Sài Gòn</div></div>` : '';
    const zsel = Object.entries(zones).map(([id, n]) => `<option value="${id}"${id === day.zone ? ' selected' : ''}>${esc(n)}</option>`).join('');
    return `<div class="card day"><h3>Ngày ${day.d + 1} · ${day.date ? dlabel(day.date) : ''}</h3>
      <div class="z"><select data-zone="${day.d}" aria-label="Hướng đi ngày ${day.d + 1}" style="width:100%">${zsel}</select></div>
      ${fixedTop}${rows}${fixedEnd}</div>`;
  }).join('');
  $('rain').innerHTML = J.rain.map(x => `<li>${esc(x)}</li>`).join('');
}
function renderAvail() {
  const ds = J.dates, L = {y: 'Rảnh', m: 'Có thể', n: 'Bận', '': '—'};
  $('avail').innerHTML = `<thead><tr><th>Thành viên</th>${ds.map(d => `<th>${dlabel(d)}</th>`).join('')}</tr></thead><tbody>` +
    members().map(m => {
      const a = S.avail[m.id]?.d || {}, mine = m.id === me;
      return `<tr><td><b>${esc(m.name)}</b>${mine ? ' (bạn)' : ''}</td>${ds.map(d => {
        const v = a[d] || '';
        return `<td><button class="av ${v}" data-av="${esc(m.id)}|${d}" ${mine ? '' : 'disabled'} aria-label="${esc(m.name)} ${dlabel(d)}: ${L[v]}">${L[v]}</button></td>`;
      }).join('')}</tr>`;
    }).join('') + '</tbody>';
  const w = windows(), n = members().length, best = chosenStart();
  $('windows').innerHTML = w.map(x => `<div class="win${x.start === best ? ' best' : ''}">
    <div><b>Tối ${dlabel(x.start)} → tối ${dlabel(x.end)}</b><div class="note">${x.full} người rảnh chắc${x.who.length ? ': ' + x.who.map(i => esc(mname(i))).join(', ') : ''}</div></div>
    <div class="bar"><i style="width:${(x.score / n * 100).toFixed(0)}%"></i></div>
    <button data-start="${x.start}" ${x.start === cfg().start ? 'class="pri"' : ''}>${x.start === cfg().start ? 'Đã chốt' : 'Chốt'}</button></div>`).join('');
  if (!$('memform').contains(document.activeElement)) $('memform').innerHTML = members().map((m, i) => `<input type="text" id="mem-${i}" value="${esc(m.name)}" aria-label="Tên thành viên ${i + 1}">`).join('') + '<button type="submit">Lưu tên</button>';
}
function renderPlaces() {
  const list = allPlaces();
  const fs = [['all', 'Tất cả'], ['new', 'Mới 2025–26']].concat(Object.entries(CATS));
  $('filters').innerHTML = fs.map(([id, n]) => `<button data-f="${id}" class="${filt === id ? 'on' : ''}">${esc(n)}</button>`).join('');
  const shown = list.filter(p => filt === 'all' || (filt === 'new' ? p.new : p.cat === filt))
    .map(p => ({p, v: votesFor(p.id)})).sort((a, b) => b.v.net - a.v.net || (b.p.new || 0) - (a.p.new || 0) || b.p.trust - a.p.trust);
  $('places').innerHTML = shown.map(({p, v}) => {
    const my = S.votes[me]?.v?.[p.id] || 0;
    return `<div class="card place"><h3>${esc(p.name)}</h3>
      <div>${p.new ? `<span class="tag new">Mới ${p.new}</span>` : ''}<span class="tag">${esc(CATS[p.cat])}</span><span class="tag t${p.trust}">${TRUST[p.trust]}</span>${p.custom ? `<span class="tag">Thêm bởi ${esc(mname(p.by))}</span>` : ''}</div>
      <div class="meta">${esc(J.zones[p.zone] || '')} · ${esc(p.open)} · ${p.p[1] ? k(p.p[0]) + (p.p[1] !== p.p[0] ? '–' + k(p.p[1]) : '') + '/người' : 'Miễn phí'}</div>
      <p>${esc(p.note)}</p>
      <div class="row" style="font-size:14px"><a href="${okUrl(p.link) ? esc(p.link) : esc(mapsUrl(p.name))}" target="_blank" rel="noopener">Mở Google Maps</a>${okUrl(p.src) ? ` · <a href="${esc(p.src)}" target="_blank" rel="noopener">Nguồn</a>` : ''}${p.custom ? ` · <button data-delplace="${esc(p.id.slice(2))}" style="min-height:32px;font-size:13px">Xoá</button>` : ''}</div>
      <div class="vote"><button class="up${my === 1 ? ' on' : ''}" data-vote="${esc(p.id)}|1" ${me ? '' : 'disabled'} aria-label="Thích">Thích</button>
        <span class="net">${v.net > 0 ? '+' : ''}${v.net}</span>
        <button class="down${my === -1 ? ' on' : ''}" data-vote="${esc(p.id)}|-1" ${me ? '' : 'disabled'} aria-label="Không thích">Bỏ</button>
        <span class="voters">${v.up.length ? 'Thích: ' + v.up.map(i => esc(mname(i))).join(', ') : ''}${v.down.length ? ' · Bỏ: ' + v.down.map(i => esc(mname(i))).join(', ') : ''}</span></div></div>`;
  }).join('') || '<p class="note">Không có địa điểm nào.</p>';
  $('seeding').innerHTML = J.seeding.map(x => `<li>${esc(x)}</li>`).join('');
}
function renderBudget() {
  const b = budget(), F = J.fixed, max = F.max * 1.25;
  $('b-total').textContent = tr(b.total);
  $('b-total').className = 'total ' + (b.total <= F.max ? 'ok' : 'over');
  $('b-verdict').textContent = b.total > F.max ? 'Vượt ' + k(b.total - F.max) + ' so với 4 triệu. Đổi bớt quán đắt hoặc chỗ ở.' : b.total < F.min ? 'Dưới 3 triệu, còn dư ' + k(F.min - b.total) + ' để ăn sang hơn.' : 'Nằm trong khoảng 3–4 triệu.';
  $('b-gauge').innerHTML = `<div class="band" style="left:${F.min / max * 100}%;width:${(F.max - F.min) / max * 100}%"></div><i style="width:${Math.min(100, b.total / max * 100)}%"></i>`;
  const top = Math.max(...b.items.map(x => x[1]), 1);
  $('b-rows').innerHTML = b.items.map(([n, v]) => `<div class="r"><span>${esc(n)}</span><div class="bar"><i style="width:${(v / top * 100).toFixed(0)}%"></i></div><b>${k(v)}</b></div>`).join('');
  const st = allPlaces().filter(p => p.cat === 'o'), cur = stayPick();
  $('stay').innerHTML = '<option value="">Tự động (vote cao nhất)</option>' + st.map(p => `<option value="${esc(p.id)}"${cfg().stay === p.id ? ' selected' : ''}>${esc(p.name)} · ~${k(avgP(p))}/đêm (${votesFor(p.id).net >= 0 ? '+' : ''}${votesFor(p.id).net})</option>`).join('');
}
function renderSplit() {
  const ms = members();
  const whoSel = $('ex-who'), keep = whoSel.value;
  whoSel.innerHTML = ms.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  whoSel.value = (whoSel.dataset.touched && keep) || me || ms[0].id;
  const forBox = $('ex-for');
  if (forBox.children.length !== ms.length) forBox.innerHTML = ms.map(m => `<label><input type="checkbox" value="${esc(m.id)}" checked> ${esc(m.name)}</label>`).join('');
  const ex = Object.entries(S.exp).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  $('explist').innerHTML = ex.map(([id, e]) => `<div class="exp"><div><b>${esc(mname(e.who))}</b> trả ${k(Number(e.amt) || 0)}${e.note ? ' · ' + esc(e.note) : ''}<div class="note">Chia ${Array.isArray(e.for) ? e.for.length : 0} người</div></div><span></span><button data-delexp="${esc(id)}" aria-label="Xoá khoản">Xoá</button></div>`).join('') || '<p class="note">Chưa có khoản nào.</p>';
  const bal = {}; ms.forEach(m => bal[m.id] = 0);
  for (const [, e] of ex) {
    const amt = Number(e.amt) || 0, f = (Array.isArray(e.for) ? e.for : []).filter(i => i in bal);
    if (!f.length || !(e.who in bal)) continue;
    bal[e.who] += amt; f.forEach(i => bal[i] -= amt / f.length);
  }
  const mx = Math.max(1, ...Object.values(bal).map(Math.abs));
  $('balances').innerHTML = ms.map(m => { const v = bal[m.id]; return `<div class="bal"><span>${esc(m.name)}</span><div class="bar"><i style="width:${(Math.abs(v) / mx * 100).toFixed(0)}%;background:${v >= 0 ? 'var(--yes)' : 'var(--no)'}"></i></div><b class="${v >= 0 ? 'ok' : 'over'}" style="text-align:right">${v >= 0 ? '+' : ''}${k(v)}</b></div>`; }).join('');
  const pos = [], neg = [];
  for (const [id, v] of Object.entries(bal)) { if (v > .5) pos.push([id, v]); else if (v < -.5) neg.push([id, -v]); }
  pos.sort((a, b) => b[1] - a[1]); neg.sort((a, b) => b[1] - a[1]);
  const tx = []; let i = 0, j = 0;
  while (i < neg.length && j < pos.length) { const a = Math.min(neg[i][1], pos[j][1]); tx.push([neg[i][0], pos[j][0], a]); neg[i][1] -= a; pos[j][1] -= a; if (neg[i][1] < .5) i++; if (pos[j][1] < .5) j++; }
  $('settle').innerHTML = tx.map(([a, b, v]) => `<div class="exp"><div><b>${esc(mname(a))}</b> chuyển <b>${esc(mname(b))}</b></div><span></span><b>${k(v)}</b></div>`).join('') || '<p class="note">Đã cân bằng.</p>';
}
function renderChecks() {
  const groups = {};
  for (const c of J.checklist) (groups[c.g] ||= []).push(c);
  $('checks').innerHTML = Object.entries(groups).map(([g, items]) => `<div class="card"><h3 style="margin:0 0 4px">${esc(g)}</h3>${items.map(c => {
    const s = S.check[c.id], done = !!s?.done;
    return `<label class="chk${done ? ' done' : ''}"><input type="checkbox" data-chk="${esc(c.id)}" ${done ? 'checked' : ''}><span>${esc(c.t)}${done && s.by ? `<small>${esc(mname(s.by))} đã xong</small>` : ''}</span></label>`;
  }).join('')}</div>`).join('');
}
function renderAll() {
  if (!J) return;
  const f = document.activeElement?.id;
  renderMe(); renderKpis(); renderTimeline(); renderAvail(); renderPlaces(); renderBudget(); renderSplit(); renderChecks();
  if (f && $(f)) $(f).focus();
}

// ---------- routing ----------
const ROUTES = ['timeline', 'lich-ranh', 'dia-diem', 'budget', 'chia-tien', 'checklist'];
function route() {
  const h = location.hash.slice(1), r = ROUTES.includes(h) ? h : 'timeline';
  for (const s of document.querySelectorAll('main section')) s.classList.toggle('on', s.id === r);
  for (const a of document.querySelectorAll('nav a')) a.classList.toggle('on', a.getAttribute('href') === '#' + r);
}
addEventListener('hashchange', route);

// ---------- events ----------
const needMe = () => { if (!me) { banner('Chọn tên của bạn ở phía trên trước đã.'); $('me').focus(); return false; } banner(''); return true; };
const saveCfg = patch => put('cfg', 'main', Object.assign({}, cfg(), patch));

$('me').addEventListener('change', e => { me = e.target.value; lsSet('dl27-me', me); banner(''); renderAll(); });
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.av) {
    if (!needMe()) return;
    const [mid, d] = t.dataset.av.split('|'); if (mid !== me) return;
    const cur = Object.assign({}, S.avail[me]?.d || {}), nx = {'': 'y', y: 'm', m: 'n', n: ''}[cur[d] || ''];
    if (nx) cur[d] = nx; else delete cur[d];
    put('avail', me, {d: cur});
  } else if (t.dataset.start) {
    if (!needMe()) return;
    saveCfg({start: cfg().start === t.dataset.start ? null : t.dataset.start});
  } else if (t.dataset.vote) {
    if (!needMe()) return;
    const [pid, v] = t.dataset.vote.split('|'), cur = Object.assign({}, S.votes[me]?.v || {});
    if (cur[pid] === Number(v)) delete cur[pid]; else cur[pid] = Number(v);
    put('votes', me, {v: cur});
  } else if (t.dataset.f) {
    filt = t.dataset.f; lsSet('dl27-filter', filt); renderPlaces();
  } else if (t.dataset.delplace) {
    del('places', t.dataset.delplace);
  } else if (t.dataset.delexp) {
    del('exp', t.dataset.delexp);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.pin) { const pins = Object.assign({}, cfg().pins || {}); if (t.value) pins[t.dataset.pin] = t.value; else delete pins[t.dataset.pin]; saveCfg({pins}); }
  else if (t.dataset.zone) { const z = (cfg().zones || J.dayZones).slice(); z[Number(t.dataset.zone)] = t.value; saveCfg({zones: z}); }
  else if (t.id === 'stay') saveCfg({stay: t.value || null});
  else if (t.id === 'ex-who') t.dataset.touched = '1';
  else if (t.dataset.chk) { if (!needMe()) { t.checked = !t.checked; return; } put('check', t.dataset.chk, {done: t.checked, by: me}); }
});
$('memform').addEventListener('submit', e => {
  e.preventDefault();
  const ms = members().map((m, i) => ({id: m.id, name: ($('mem-' + i).value || m.name).trim().slice(0, 30)}));
  saveCfg({members: ms});
});
$('addplace').addEventListener('submit', e => {
  e.preventDefault(); if (!needMe()) return;
  const name = $('np-name').value.trim(); if (!name) return;
  const id = 'p' + Date.now().toString(36);
  put('places', id, {name: name.slice(0, 80), cat: $('np-cat').value, zone: $('np-zone').value, price: Number($('np-price').value) || 0, link: $('np-link').value.trim().slice(0, 500), note: $('np-note').value.trim().slice(0, 300), by: me});
  e.target.reset();
});
$('addexp').addEventListener('submit', e => {
  e.preventDefault(); if (!needMe()) return;
  const amt = Number($('ex-amt').value); if (!(amt > 0)) return;
  const f = [...$('ex-for').querySelectorAll('input:checked')].map(x => x.value);
  if (!f.length) { banner('Chọn ít nhất 1 người để chia.'); return; }
  put('exp', 'e' + Date.now().toString(36), {who: $('ex-who').value, amt, note: $('ex-note').value.trim().slice(0, 120), for: f, at: Date.now(), by: me});
  $('ex-amt').value = ''; $('ex-note').value = '';
});
addEventListener('claude:export', e => e.detail.setRows('#places', allPlaces().map(p => ({
  'Tên': p.name, 'Loại': CATS[p.cat], 'Khu vực': J.zones[p.zone] || '', 'Giá/người (k)': p.p.join('–'), 'Mới': p.new || '', 'Tin cậy': TRUST[p.trust], 'Vote': votesFor(p.id).net, 'Ghi chú': p.note, 'Maps': okUrl(p.link) ? p.link : mapsUrl(p.name)
}))));

// ---------- boot ----------
route();
(window.PLACES_DATA ? Promise.resolve(window.PLACES_DATA) : fetch('places.json').then(r => r.json())).then(async data => {
  J = data;
  $('np-cat').innerHTML = Object.entries(CATS).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
  $('np-zone').innerHTML = Object.entries(J.zones).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('');
  renderAll();
  const use = window.claude?.use;
  db = use ? await use('db').catch(() => null) : null;
  if (db) subscribe();
  else {
    const loc = lsGet('dl27-local', null); if (loc) Object.assign(S, loc);
    $('sync').textContent = 'Đang chạy offline, chỉ lưu trên máy này';
    renderAll();
  }
}).catch(() => { $('days').innerHTML = '<p>Không tải được dữ liệu địa điểm (places.json).</p>'; });
}
