/**
 * Tự động chép từ dalat2027.vercel.app sang Sheets:
 *   - Chi phí  -> tab "BUDGET 2"
 *   - Lộ trình -> 2 tab "LỘ TRÌNH CHI TIẾT (DỌC)" và "(NGANG)"
 * Web là bản chuẩn: ai sửa tay 3 tab này thì coNguoiSua() trả lại đúng như web.
 * Chỉ ghi lên web một mục trạng thái (cfg:sheetSync) để web biết sheet đã khớp hay chưa.
 *
 * Cài đặt: menu "Đồng bộ web" trên Sheets.
 *   1. Cài đặt / đổi mã nhóm: tự kiểm tra mỗi 5 phút.
 *   2. Bật tức thì: web thay đổi thì Supabase gọi doPost() để cập nhật ngay,
 *      kiểm tra định kỳ giảm còn mỗi giờ một lần để dự phòng.
 */
const WEB = 'https://dalat2027.vercel.app';
const TAB = 'BUDGET 2';
const PHUT = 5; // chỉ nhận 1, 5, 10, 15 hoặc 30

const ROW = { note: 3, head: 11, sub: 12, total: 25, actual: 27, diff: 29, last: 30 };
// id thành viên trên web -> dòng trên BUDGET 2
const MEMBERS = { trunk: 13, xaobo: 15, na: 17, chis: 19, terry: 21, baoan: 23 };
const COLOR = { '': '#ffffff', skip: '#cccccc', paid: '#b6d7a8', short: '#f9cb9c' };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Đồng bộ web')
    .addItem('Đồng bộ ngay', 'dongBoNgay')
    .addItem('Cài đặt / đổi mã nhóm', 'caiDat')
    .addItem('Bật tức thì', 'batTucThi')
    .addItem('Tắt tự động', 'tatTuDong')
    .addToUi();
}

function caiDat() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt('Nhập mã nhóm của web dalat2027', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const code = res.getResponseText().trim().toLowerCase();
  dangNhap_(code); // sai mã thì dừng ở đây, chưa lưu gì
  PropertiesService.getScriptProperties().setProperty('GROUP_CODE', code).deleteProperty('KHO');
  xoaTrigger_();
  ScriptApp.newTrigger('tuDong').timeBased().everyMinutes(PHUT).create();
  dongBo_(true);
  dongBoLoTrinh_(true);
  baoDamTrigger_();
  ui.alert('Xong. BUDGET 2 và lộ trình sẽ tự cập nhật mỗi ' + PHUT + ' phút.');
}

function dongBoNgay() {
  dongBo_(true);
  dongBoLoTrinh_(true);
  baoDamTrigger_();
  baoWeb_('', []);
  SpreadsheetApp.getActive().toast('Đã cập nhật BUDGET 2 và lộ trình từ web.');
}

function tuDong() { chay_(true, true); }

/** Google gọi vào đây mỗi khi có người sửa file. Script tự ghi thì không gọi. */
function coNguoiSua() {
  const lech = [TAB, TAB_DOC, TAB_NGANG].filter(t => daLech_(bangTinh_().getSheetByName(t)));
  if (lech.length) chay_(lech.indexOf(TAB) >= 0, lech.length > 1 || lech[0] !== TAB);
  else baoWeb_('', []); // sửa TIMELINE...: báo để web tải lại bảng đang xem
}

/** Kiểm tra lệch, cập nhật theo web, rồi báo kết quả lên web. */
function chay_(chiPhi, loTrinh) {
  const loi = [], sua = [];
  const lam = (f, ten) => { // lỗi bảng này không chặn bảng kia
    try { if (f(false) === 'sua') sua.push(ten); } catch (e) { console.error(e); loi.push(ten + ': ' + e.message); }
  };
  if (chiPhi) lam(dongBo_, TAB);
  if (loTrinh) lam(dongBoLoTrinh_, 'Lộ trình chi tiết');
  baoWeb_(loi.join('; ').slice(0, 200), sua);
}

function batTucThi() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('GROUP_CODE')) {
    ui.alert('Hãy chạy "Cài đặt / đổi mã nhóm" trước.');
    return;
  }
  const res = ui.prompt('Dán link Web app (kết thúc bằng /exec)', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  const link = res.getResponseText().trim().split('?')[0];
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(link)) {
    ui.alert('Link chưa đúng. Cần link Web app kết thúc bằng /exec.');
    return;
  }
  if (!props.getProperty('HOOK_KEY')) props.setProperty('HOOK_KEY', Utilities.getUuid().replace(/-/g, ''));
  props.setProperty('SHEET_ID', SpreadsheetApp.getActive().getId());
  xoaTrigger_();
  ScriptApp.newTrigger('tuDong').timeBased().everyHours(1).create();
  baoDamTrigger_();
  ui.alert('Dán nguyên link này vào ô URL của webhook trên Supabase. Không chia sẻ link:\n\n' +
    link + '?k=' + props.getProperty('HOOK_KEY'));
}

/** Supabase gọi vào đây mỗi khi bảng kv thay đổi. */
function doPost(e) {
  const tra = t => ContentService.createTextOutput(t);
  const key = PropertiesService.getScriptProperties().getProperty('HOOK_KEY');
  if (!key || !e || !e.parameter || e.parameter.k !== key) return tra('sai khoa');
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) { return tra('sai du lieu'); }
  const id = String((b.record && b.record.id) || (b.old_record && b.old_record.id) || '');
  if (id === 'cfg:sheetPing') chay_(true, true); // nút "Kiểm tra & đồng bộ" trên web
  else if (/^sheet:/.test(id)) chay_(true, false);
  else if (/^(plan|places|pos):|^cfg:home$/.test(id)) chay_(false, true);
  else return tra('bo qua'); // vote, lịch rảnh, cfg:sheetSync...
  return tra('ok');
}

function tatTuDong() {
  PropertiesService.getScriptProperties().deleteProperty('HOOK_KEY');
  xoaTrigger_();
  SpreadsheetApp.getActive().toast('Đã tắt tự động đồng bộ.');
}

function xoaTrigger_() {
  ScriptApp.getProjectTriggers()
    .filter(t => ['tuDong', 'coNguoiSua'].indexOf(t.getHandlerFunction()) >= 0)
    .forEach(t => ScriptApp.deleteTrigger(t));
  PropertiesService.getScriptProperties().deleteProperty('TRIGGER_SUA');
}

/** Bật phát hiện sửa tay, mỗi file chỉ cần một trigger. */
function baoDamTrigger_() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('HOOK_KEY') || props.getProperty('TRIGGER_SUA')) return;
  const t = ScriptApp.newTrigger('coNguoiSua').forSpreadsheet(bangTinh_()).onChange().create();
  props.setProperty('TRIGGER_SUA', t.getUniqueId());
}

/* ---------- phát hiện và sửa lệch ---------- */

const GOC = '_GOC ' + TAB; // tab ẩn: bản sao BUDGET 2 sau lần ghi gần nhất, dùng để khôi phục

/** Dòng cuối của bảng. BUDGET 2 có dòng 30 trống nhưng vẫn thuộc ô gộp 29-30. */
function dongCuoi_(sh) { return Math.max(ROW.last, sh.getLastRow()); }

function dauTab_(sh) {
  const H = Math.min(dongCuoi_(sh), sh.getMaxRows());
  const r = sh.getRange(1, 1, H, sh.getMaxColumns());
  return dauVet_([r.getValues(), r.getFormulas(), r.getBackgrounds(), r.getFontWeights(),
    r.getMergedRanges().map(x => x.getA1Notation()).sort()]);
}

function daLech_(sh) {
  if (!sh) return true;
  const cu = PropertiesService.getScriptProperties().getProperty('DAU ' + sh.getName());
  return !!cu && cu !== dauTab_(sh);
}

function nhoDau_(sh) {
  PropertiesService.getScriptProperties().setProperty('DAU ' + sh.getName(), dauTab_(sh));
}

function saoLuu_(sh) {
  const ss = bangTinh_();
  const H = dongCuoi_(sh), W = sh.getMaxColumns();
  let goc = ss.getSheetByName(GOC);
  if (!goc) {
    goc = sh.copyTo(ss).setName(GOC).hideSheet();
    goc.protect().setDescription('Bản gốc để khôi phục BUDGET 2, không xoá');
    return;
  }
  khopCo_(goc, H, W);
  goc.getRange(1, 1, goc.getMaxRows(), goc.getMaxColumns()).breakApart().clear();
  sh.getRange(1, 1, H, W).copyTo(goc.getRange(1, 1));
}

function khoiPhuc_(sh) {
  const goc = bangTinh_().getSheetByName(GOC);
  if (!goc) return;
  const H = dongCuoi_(goc), W = goc.getMaxColumns();
  khopCo_(sh, H, W);
  sh.getRange(1, 1, sh.getMaxRows(), W).breakApart().clear();
  goc.getRange(1, 1, H, W).copyTo(sh.getRange(1, 1));
  for (let r = 1; r <= H; r++) sh.setRowHeight(r, goc.getRowHeight(r));
  for (let c = 1; c <= W; c++) sh.setColumnWidth(c, goc.getColumnWidth(c));
}

/** Đưa tab về đúng W cột và ít nhất H dòng. */
function khopCo_(sh, H, W) {
  const h = sh.getMaxRows(), w = sh.getMaxColumns();
  if (h < H) sh.insertRowsAfter(h, H - h);
  if (w < W) sh.insertColumnsAfter(w, W - w);
  if (w > W) sh.deleteColumns(W + 1, w - W);
}

/** Ghi trạng thái lên web. Lỗi ở đây không ảnh hưởng bảng đã ghi. */
function baoWeb_(loi, sua) {
  try {
    const props = PropertiesService.getScriptProperties();
    const kho = JSON.parse(props.getProperty('KHO') || 'null');
    if (!kho) return;
    const luc = Date.now();
    if (sua.length) props.setProperty('LAN_SUA', JSON.stringify({ at: luc, tab: sua.join(', ') }));
    const r = UrlFetchApp.fetch(kho.url + '/rest/v1/kv', {
      method: 'post', contentType: 'application/json',
      headers: {
        apikey: kho.key, Authorization: 'Bearer ' + kho.key, 'x-group-code': kho.code,
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      payload: JSON.stringify({
        id: 'cfg:sheetSync', updated_at: new Date(luc).toISOString(),
        data: { at: luc, ok: !loi, loi: loi, sua: JSON.parse(props.getProperty('LAN_SUA') || 'null') }
      }),
      muteHttpExceptions: true
    });
    if (r.getResponseCode() >= 300) console.error('Báo web lỗi HTTP ' + r.getResponseCode());
  } catch (e) { console.error(e); }
}

function dangNhap_(code) {
  const r = UrlFetchApp.fetch(WEB + '/api/auth', {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ passcode: code }), muteHttpExceptions: true
  });
  let j = {};
  try { j = JSON.parse(r.getContentText()); } catch (e) { /* báo lỗi bên dưới */ }
  if (r.getResponseCode() !== 200 || !j.ok) {
    throw new Error(j.error || 'Không đăng nhập được web (HTTP ' + r.getResponseCode() + ').');
  }
  if (!j.supabaseUrl || !j.supabaseAnonKey) throw new Error('Web không trả về thông tin máy chủ dữ liệu.');
  return { url: j.supabaseUrl, key: j.supabaseAnonKey, code: j.passcode || code };
}

/** Đọc bảng kv. Dùng lại thông tin máy chủ đã lưu cho nhanh; hỏng thì đăng nhập lại. */
function goiKho_(props, loc) {
  const p = props.getProperties();
  if (!p.GROUP_CODE) throw new Error('Chưa cài đặt. Vào menu "Đồng bộ web" > "Cài đặt / đổi mã nhóm".');
  const goi = a => UrlFetchApp.fetch(a.url + '/rest/v1/kv?select=id,data&' + loc, {
    headers: { apikey: a.key, Authorization: 'Bearer ' + a.key, 'x-group-code': a.code },
    muteHttpExceptions: true
  });
  let r = null;
  if (p.KHO) {
    r = goi(JSON.parse(p.KHO));
    if (r.getResponseCode() !== 200 || r.getContentText() === '[]') r = null;
  }
  if (!r) {
    const a = dangNhap_(p.GROUP_CODE);
    r = goi(a);
    if (r.getResponseCode() !== 200) throw new Error('Không tải được dữ liệu web (HTTP ' + r.getResponseCode() + ').');
    props.setProperty('KHO', JSON.stringify(a));
  }
  const ds = JSON.parse(r.getContentText());
  // Rỗng thường là lỗi quyền truy cập: dừng để không xoá trắng bảng.
  if (!ds.length) throw new Error('Web không trả về dữ liệu nào, giữ nguyên bảng cũ.');
  return ds;
}

function dauVet_(x) {
  return Utilities.base64Encode(Utilities.computeDigest(
    Utilities.DigestAlgorithm.MD5, JSON.stringify(x), Utilities.Charset.UTF_8));
}

function bangTinh_() {
  return SpreadsheetApp.getActive() ||
    SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
}

function taiChiPhi_(props) {
  const thuTu = d => typeof d.ord === 'number' ? d.ord : (d.at || 0);
  const items = goiKho_(props, 'id=like.sheet:*')
    .map(x => x.data)
    .filter(d => d && typeof d === 'object')
    .sort((x, y) => thuTu(x) - thuTu(y) || (x.at || 0) - (y.at || 0));
  if (!items.length) throw new Error('Web không trả về mục chi nào, giữ nguyên BUDGET 2.');
  return items;
}

function trangThai_(d, id) {
  const s = (d.status || {})[id];
  if (s === 'paid' || s === 'short' || s === 'skip' || s === '') return s;
  return (d.paid || {})[id] ? 'paid' : '';
}

function dongBo_(batBuoc) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Đang bận, sẽ tự thử lại.');
  try {
    const t0 = Date.now();
    const props = PropertiesService.getScriptProperties();
    const items = taiChiPhi_(props);
    const t1 = Date.now();
    const dauVet = dauVet_(items);
    const sh = bangTinh_().getSheetByName(TAB);
    if (!sh) throw new Error('Không tìm thấy tab "' + TAB + '".');
    const lech = daLech_(sh);
    const moi = batBuoc || props.getProperty('LAST_HASH') !== dauVet;
    if (!lech && !moi) return ''; // web chưa đổi, sheet chưa ai sửa
    if (lech) khoiPhuc_(sh);
    ghiBang_(items, lech || batBuoc);
    SpreadsheetApp.flush();
    props.setProperty('LAST_HASH', dauVet);
    console.log('Tải web ' + (t1 - t0) + ' ms, ghi sheet ' + (Date.now() - t1) + ' ms' + (lech ? ', có sửa lệch' : ''));
    nhoDau_(sh);
    saoLuu_(sh);
    return lech ? 'sua' : 'moi';
  } finally {
    lock.releaseLock();
  }
}

function ghiBang_(items, lamLaiHet) {
  const sh = bangTinh_().getSheetByName(TAB);
  if (!sh) throw new Error('Không tìm thấy tab "' + TAB + '".');
  const n = items.length;

  // Thêm hoặc bớt cột cho khớp số mục chi trên web
  const head = sh.getRange(ROW.head, 1, 1, sh.getLastColumn()).getValues()[0];
  const cu = head.indexOf('TỔNG') - 1; // số mục đang có
  if (cu < 1) throw new Error('Không tìm thấy cột "TỔNG" ở dòng ' + ROW.head + '.');
  const cao = ROW.last - ROW.head + 1;
  if (n > cu) {
    sh.insertColumnsBefore(cu + 2, n - cu);
    for (let c = cu + 2; c < n + 2; c++) {
      sh.getRange(ROW.head, 2, cao, 1).copyTo(
        sh.getRange(ROW.head, c, cao, 1), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    }
  } else if (n < cu) {
    sh.deleteColumns(n + 2, cu - n);
  }

  const so = v => { const x = Number(v); return isFinite(x) && x !== 0 ? x : ''; };
  const trong = () => Array(n).fill('');
  const doiCot = n !== cu || lamLaiHet;
  if (doiCot) sh.getRange(ROW.head, 2, 2, n).setNumberFormat('@');

  // Dòng 11-24 ghi một lần: tên mục, ghi chú, tiền từng người (mỗi người gộp 2 dòng)
  const bang = [
    items.map(d => d.item || ''),
    items.map(d => [d.date, d.note].filter(Boolean).join(', '))
  ];
  const mau = [];
  let daDong = 0, thieu = 0, tong = 0;
  Object.keys(MEMBERS).sort((a, b) => MEMBERS[a] - MEMBERS[b]).forEach(id => {
    const st = items.map(d => trangThai_(d, id));
    st.forEach(s => { if (s !== 'skip') tong++; if (s === 'paid') daDong++; if (s === 'short') thieu++; });
    bang.push(items.map((d, i) => st[i] === 'skip' ? 'Không cần' : so((d.vals || {})[id])), trong());
    const m = st.map(s => COLOR[s]);
    mau.push(m, m);
  });
  sh.getRange(ROW.head, 2, bang.length, n).setValues(bang);
  sh.getRange(MEMBERS.trunk, 2, mau.length, n).setBackgrounds(mau);
  sh.getRange(ROW.actual, 2, 1, n).setValues([items.map(d => so(d.actual))]);
  if (doiCot) ghiCongThuc_(sh, n);

  const luc = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm d/M/yyyy');
  sh.getRange(ROW.note, 1).setValue(
    'Đơn vị: nghìn đồng. Nguồn: dalat2027.vercel.app, cập nhật lúc ' + luc +
    '. Đã đóng ' + daDong + '/' + tong + ' khoản' + (thieu ? ', thiếu ' + thieu : '') +
    '. Quỹ dư chỉ tính các mục đã có thực chi.');
}

function ghiCongThuc_(sh, n) {
  const cot = c => sh.getRange(1, c).getA1Notation().replace(/\d/g, '');
  const cuoi = cot(n + 1);
  const T = cot(n + 2);
  Object.keys(MEMBERS).forEach(id => {
    const r = MEMBERS[id];
    sh.getRange(r, n + 2).setFormula('=SUM(B' + r + ':' + cuoi + r + ')');
  });
  for (let c = 2; c <= n + 1; c++) {
    const L = cot(c);
    sh.getRange(ROW.total, c).setFormula('=SUM(' + L + '13:' + L + '24)');
    sh.getRange(ROW.diff, c).setFormula(
      '=IF(' + L + ROW.actual + '="";"";' + L + ROW.total + '-' + L + ROW.actual + ')');
  }
  sh.getRange(ROW.total, n + 2).setFormula('=SUM(' + T + '13:' + T + '24)');
  sh.getRange(ROW.actual, n + 2).setFormula('=SUM(B' + ROW.actual + ':' + cuoi + ROW.actual + ')');
  sh.getRange(ROW.diff, n + 2).setFormula('=SUM(B' + ROW.diff + ':' + cuoi + ROW.diff + ')');
}

/* ===================== LỘ TRÌNH: plan trên web -> 2 tab ===================== */

const TAB_DOC = 'LỘ TRÌNH CHI TIẾT (DỌC)';
const TAB_NGANG = 'LỘ TRÌNH CHI TIẾT (NGANG)';
const NGAY_DI = { d1: '2027-01-12', d2: '2027-01-13', d3: '2027-01-14' };
const BUOI = {
  morn: ['BUỔI SÁNG', '04:00 – 11:30'], aft: ['BUỔI CHIỀU', '11:30 – 17:30'], eve: ['BUỔI TỐI', 'Từ 17:30']
};
const KHUNG = {
  dawn: 'Săn mây', early: 'Cà phê sớm', breakfast: 'Ăn sáng', lunch: 'Ăn trưa',
  day: 'Trong ngày', sunset: 'Hoàng hôn', dinner: 'Ăn tối', night: 'Buổi tối'
};
// loại địa điểm: tên, màu (cùng bảng màu TIMELINE 2), thời lượng mặc định (phút)
const LOAI = {
  may: ['Săn mây', '#b6d7a8', 120], checkin: ['Check-in', '#b6d7a8', 45], cafe: ['Cà phê', '#e6c9a8', 90],
  an: ['Ăn uống', '#ffe599', 60], nhau: ['Nhậu / Lẩu', '#ea9999', 90]
};
const MAU = { title: '#6d9eeb', day: '#a4c2f4', head: '#cfe2f3', buoi: '#d9e2f3', home: '#d9d9d9', note: '#fff2cc', warn: '#f4cccc' };

/** Danh sách địa điểm có sẵn của web (data.js), lưu tạm 6 giờ cho nhanh. */
function taiDiaDiem_(moi) {
  const cache = CacheService.getScriptCache();
  const cu = moi ? null : cache.get('DIA_DIEM');
  if (cu) return JSON.parse(cu);
  const r = UrlFetchApp.fetch(WEB + '/data.js', { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Không tải được danh sách địa điểm (HTTP ' + r.getResponseCode() + ').');
  const s = r.getContentText('UTF-8');
  const d = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
  const gon = {
    plan: d.plan, center: { lat: d.center.lat, lng: d.center.lng }, log: d.tripLogistics || {},
    places: d.places.map(p => ({
      id: p.id, name: p.name, cat: p.cat, addr: p.addr, open: p.open, p: p.p, note: p.note,
      link: p.link, gmaps: p.gmaps, lat: p.lat, lng: p.lng
    }))
  };
  const t = JSON.stringify(gon);
  if (t.length < 45000) cache.put('DIA_DIEM', t, 21600); // giới hạn 100 KB, tiếng Việt tới 2-3 byte/chữ
  return gon;
}

function taiLoTrinh_(props, moi) {
  const goc = taiDiaDiem_(moi);
  const S = {};
  goiKho_(props, 'id=not.like.sheet:*&id=neq.cfg:sheetUrl').forEach(x => { S[x.id] = x.data; });
  const P = {};
  goc.places.forEach(p => { P[p.id] = p; });
  Object.keys(S).forEach(id => {
    const d = S[id];
    if (!d || id.indexOf('places:') !== 0 || typeof d.lat !== 'number') return;
    const gia = Number(d.price) || 0;
    P['u-' + id.slice(7)] = {
      name: String(d.name || ''), cat: LOAI[d.cat] ? d.cat : 'cafe', addr: '', open: 'Kiểm tra Maps',
      p: [gia, gia], note: String(d.note || ''), link: d.link, lat: d.lat, lng: d.lng
    };
  });
  Object.keys(P).forEach(id => {
    const o = S['pos:' + id];
    if (o && typeof o.lat === 'number') { P[id].lat = o.lat; P[id].lng = o.lng; }
  });
  const h = S['cfg:home'];
  const home = h && typeof h.lat === 'number' ? h : goc.center;
  return Object.keys(NGAY_DI).map((dk, i) => {
    const pl = S['plan:' + dk] && Array.isArray(S['plan:' + dk].stops) ? S['plan:' + dk] : goc.plan[dk];
    const buoi = xepBuoi_(pl.stops.filter(s => P[s.id]).map(s => diem_(s, P, dk)), home);
    const tat = buoi.morn.concat(buoi.aft, buoi.eve);
    tat.forEach((x, j) => { x.so = j + 1; });
    const g = NGAY_DI[dk].split('-').map(Number);
    const thu = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date(g[0], g[1] - 1, g[2]).getDay()];
    return {
      ten: 'NGÀY ' + (i + 1) + ' · ' + thu + ' ' + g[2] + '/' + g[1],
      tong: tat.length + ' điểm · ~' + nghin_(tat.reduce((a, x) => a + x.gia, 0)) + '/người',
      batDau: gio_(pl.startT == null ? 480 : pl.startT), buoi: buoi, soDiem: tat.length,
      ketThuc: i === 2 ? 'Tối 14/1: sang nhà Thạch (Xào Bò). Tối 15/1: xuất phát Đà Lạt → Sài Gòn' : 'Về Home chính',
      ghiChu: (i === 0 ? [goc.log.group2, goc.log.group1] : i === 2 ? [goc.log.departure] : [])
        .filter(Boolean).map(x => x.title + ' — ' + x.members + ': ' + x.note)
    };
  });
}

function diem_(s, P, dk) {
  const p = P[s.id], alt = P[s.alt], L = LOAI[p.cat] || LOAI.cafe;
  const w = s.w === 'dawn' && dk !== 'd1' ? 'day' : s.w;
  const gia = ((p.p || [0, 0])[0] + (p.p || [0, 0])[1]) / 2;
  const phut = Number(s.stay) > 0 ? Number(s.stay) : L[2];
  return {
    w: s.w, at: s.at, lat: p.lat, lng: p.lng, ten: sach_(p.name), loai: L[0], mau: L[1], diaChi: sach_(p.addr), mo: sach_(p.open),
    gia: gia, giaChu: (p.p || [0, 0])[1] ? nghin_(gia) : 'Miễn phí',
    gio: typeof s.at === 'number' ? gio_(s.at) : '', khung: KHUNG[w] || '',
    lau: phut < 60 ? phut + 'p' : Math.floor(phut / 60) + 'h' + (phut % 60 ? ('0' + phut % 60).slice(-2) : ''),
    ghiChu: sach_(p.note), duPhong: alt ? sach_(alt.name) : '', link: linkMap_(p), linkDuPhong: alt ? linkMap_(alt) : ''
  };
}

/** Chia buổi và sắp thứ tự giống web: trong mỗi buổi đi điểm gần nhất trước. */
function xepBuoi_(ds, home) {
  const b = { morn: [], aft: [], eve: [] };
  ds.forEach(x => {
    const g = typeof x.at === 'number' && x.at >= 0 ? (x.at < 690 ? 'morn' : x.at < 1050 ? 'aft' : 'eve')
      : ['dawn', 'early', 'breakfast'].indexOf(x.w) >= 0 ? 'morn' : ['dinner', 'night'].indexOf(x.w) >= 0 ? 'eve' : 'aft';
    b[g].push(x);
  });
  let neo = home;
  ['morn', 'aft', 'eve'].forEach(k => {
    let a = b[k];
    const som = k === 'morn' && a.length > 1 ? a.findIndex(x => x.w === 'dawn' || x.w === 'early') : -1;
    a = som >= 0 ? [a[som]].concat(ganNhat_(a[som], a.filter((_, i) => i !== som))) : ganNhat_(neo, a);
    b[k] = a;
    if (a.length) neo = a[a.length - 1];
  });
  return b;
}

function ganNhat_(neo, ds) {
  const con = ds.slice(), ra = [];
  while (con.length) {
    let k = 0, min = Infinity;
    con.forEach((x, i) => { const d = km_(neo, x); if (d < min) { min = d; k = i; } });
    neo = con.splice(k, 1)[0];
    ra.push(neo);
  }
  return ra;
}

function km_(a, b) {
  const r = x => x * Math.PI / 180;
  const h = Math.pow(Math.sin(r(b.lat - a.lat) / 2), 2) +
    Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.pow(Math.sin(r(b.lng - a.lng) / 2), 2);
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function gio_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + Math.round(m) % 60).slice(-2); }
function nghin_(x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, '.') + 'k'; }
function sach_(t) { return String(t || '').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim().replace(/^[=+]/, ' $&'); }
function linkMap_(p) {
  return /^https:\/\//.test(p.link || '') ? p.link
    : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.gmaps || p.name + ', Đà Lạt, Lâm Đồng');
}

function dongBoLoTrinh_(batBuoc) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Đang bận, sẽ tự thử lại.');
  try {
    const t0 = Date.now();
    const props = PropertiesService.getScriptProperties();
    const ngay = taiLoTrinh_(props, batBuoc);
    const dau = dauVet_(ngay);
    const tab = [TAB_DOC, TAB_NGANG].map(t => bangTinh_().getSheetByName(t));
    const lech = tab.some(daLech_);
    if (!lech && !batBuoc && props.getProperty('LAST_HASH_LT') === dau) return '';
    const t1 = Date.now();
    veBang_(TAB_DOC, bangDoc_(ngay));
    veBang_(TAB_NGANG, bangNgang_(ngay));
    SpreadsheetApp.flush();
    props.setProperty('LAST_HASH_LT', dau);
    console.log('Lộ trình: tải ' + (t1 - t0) + ' ms, ghi ' + (Date.now() - t1) + ' ms' + (lech ? ', có sửa lệch' : ''));
    tab.forEach(nhoDau_);
    return lech ? 'sua' : 'moi';
  } finally {
    lock.releaseLock();
  }
}

/** Bảng nháp trong bộ nhớ: gom hết rồi ghi một lần. */
function banNhap_(cot, rong, tieuDe) {
  const b = { cot: cot, rong: rong, o: [], gop: [], vien: [], link: [] };
  b.dong = (ds, f) => {
    const r = [];
    for (let c = 0; c < cot; c++) r.push(Object.assign({ v: '', bg: '#ffffff', dam: false, co: 10, can: 'center' }, f, ds[c] || {}));
    b.o.push(r);
    return b.o.length;
  };
  b.ngang = (r, c, n) => { if (n > 1) b.gop.push([r, c, 1, n]); };
  const luc = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm d/M/yyyy');
  [[{ v: tieuDe }, { bg: MAU.title, dam: true, co: 24 }],
   [{ v: 'Nguồn: dalat2027.vercel.app, mục Lộ trình, cập nhật lúc ' + luc + '. Giá là mức trung bình mỗi người.' }, { can: 'left', nghieng: true }],
   [{ v: 'Bảng này tự động cập nhật từ web, vui lòng không thay đổi ở đây. Muốn sửa thì vào dalat2027.vercel.app, mục Lộ trình.' },
    { bg: MAU.warn, mau: '#990000', dam: true, co: 11, can: 'left' }]
  ].forEach(x => { b.ngang(b.dong([x[0]], x[1]), 1, cot); });
  b.dong([], {});
  return b;
}

function bangDoc_(ngay) {
  const N = 11;
  const b = banNhap_(N, [95, 40, 250, 95, 220, 150, 85, 85, 330, 220, 90], 'LỘ TRÌNH CHI TIẾT ĐÀ LẠT 2027');
  ngay.forEach((d, i) => {
    if (i) b.dong([], {});
    const dau = b.dong([{ v: d.ten + '   |   ' + d.tong }], { bg: MAU.day, dam: true, co: 16 });
    b.ngang(dau, 1, N);
    b.dong(['GIỜ, KHUNG', 'STT', 'ĐỊA ĐIỂM', 'LOẠI', 'ĐỊA CHỈ', 'GIỜ MỞ CỬA', 'GIÁ/NGƯỜI', 'Ở LẠI', 'GHI CHÚ', 'DỰ PHÒNG', 'BẢN ĐỒ']
      .map(v => ({ v: v })), { bg: MAU.head, dam: true });
    const rong = (v1, v2, f) => { const r = b.dong([{ v: v1 }, { v: 'H' }, { v: v2, can: 'left' }], f); b.ngang(r, 3, N - 2); };
    d.ghiChu.forEach(t => { const r = b.dong([{ v: t, can: 'left' }], { bg: MAU.note }); b.ngang(r, 1, N); });
    rong(d.batDau, 'Xuất phát từ Home chính', { bg: MAU.home, dam: true });
    Object.keys(BUOI).forEach(k => {
      const r = b.dong([{ v: BUOI[k][0] + '   ' + BUOI[k][1], can: 'left' }], { bg: MAU.buoi, dam: true, co: 11 });
      b.ngang(r, 1, N);
      if (!d.buoi[k].length) { b.ngang(b.dong([{ v: 'Chưa có điểm nào' }], { nghieng: true }), 1, N); return; }
      d.buoi[k].forEach(x => {
        const r2 = b.dong([
          { v: x.gio ? x.gio + '\n' + x.khung : x.khung }, { v: String(x.so), dam: true },
          { v: x.ten, dam: true, co: 11, can: 'left', bg: x.mau }, { v: x.loai, bg: x.mau }, { v: x.diaChi, can: 'left' },
          { v: x.mo }, { v: x.giaChu, dam: true }, { v: x.lau }, { v: x.ghiChu, can: 'left' }, { v: x.duPhong, can: 'left' }
        ], {});
        b.link.push([r2, 11, x.link, 'Mở Maps']);
      });
    });
    rong('—', d.ketThuc, { bg: MAU.home, dam: true });
    b.vien.push([dau, 1, b.o.length - dau + 1, N]);
  });
  return b;
}

function bangNgang_(ngay) {
  const so = d => Object.keys(BUOI).reduce((a, k) => a + Math.max(1, d.buoi[k].length), 0);
  const N = 1 + Math.max.apply(null, ngay.map(so));
  const b = banNhap_(N, [110].concat(Array(N - 1).fill(185)), 'LỘ TRÌNH CHI TIẾT ĐÀ LẠT 2027');
  const HANG = [
    ['KHUNG GIỜ', x => x.gio ? x.gio + ' · ' + x.khung : x.khung, {}], ['ĐỊA CHỈ', x => x.diaChi, {}], ['GIỜ MỞ CỬA', x => x.mo, {}],
    ['GIÁ/NGƯỜI', x => x.giaChu, { dam: true }], ['Ở LẠI', x => x.lau, {}], ['DỰ PHÒNG', x => x.duPhong, {}]
  ];
  ngay.forEach((d, i) => {
    if (i) b.dong([], {});
    const n = 1 + so(d);
    const ds = [];
    const trai = { bg: MAU.head, dam: true };
    const trong = r => { for (let c = n; c < N; c++) b.o[r - 1][c] = { v: '', bg: '#ffffff', dam: false, co: 10, can: 'center' }; };
    const ca = (v, f) => { const r = b.dong([{ v: v }], f); b.ngang(r, 1, n); trong(r); return r; };
    const dau = ca(d.ten + '   |   ' + d.tong, { bg: MAU.day, dam: true, co: 16 });
    const hb = [Object.assign({ v: 'BUỔI' }, trai)];
    const gop = [];
    Object.keys(BUOI).forEach(k => {
      const a = d.buoi[k].length ? d.buoi[k] : [null];
      gop.push([hb.length + 1, a.length]);
      a.forEach((x, j) => { hb.push({ v: j ? '' : BUOI[k][0] + '  ' + BUOI[k][1], bg: MAU.head, dam: true, co: 11 }); ds.push(x); });
    });
    const r1 = b.dong(hb, {});
    gop.forEach(g => b.ngang(r1, g[0], g[1]));
    b.dong([Object.assign({ v: 'ĐỊA ĐIỂM' }, trai)].concat(ds.map(x => x
      ? { v: x.so + '. ' + x.ten, bg: x.mau, dam: true, co: 12 } : { v: 'Chưa có điểm nào', nghieng: true })), {});
    HANG.forEach(h => { b.dong([Object.assign({ v: h[0] }, trai)].concat(ds.map(x => Object.assign({ v: x ? h[1](x) : '' }, h[2]))), {}); });
    const rl = b.dong([Object.assign({ v: 'BẢN ĐỒ' }, trai)], {});
    ds.forEach((x, j) => { if (x) b.link.push([rl, j + 2, x.link, 'Mở Maps']); });
    const r2 = b.dong([Object.assign({ v: 'ĐI VỀ' }, trai), { v: 'Xuất phát ' + d.batDau + ' từ Home chính. Kết thúc: ' + d.ketThuc + '.', dam: true }], { bg: MAU.home });
    b.ngang(r2, 2, n - 1); trong(r2);
    d.ghiChu.forEach(t => ca(t, { bg: MAU.note, can: 'left' }));
    b.vien.push([dau, 1, b.o.length - dau + 1, n]);
  });
  return b;
}

function veBang_(ten, b) {
  const sh = bangTinh_().getSheetByName(ten);
  if (!sh) throw new Error('Không tìm thấy tab "' + ten + '".');
  const R = b.o.length, C = b.cot;
  if (sh.getMaxRows() < R) sh.insertRowsAfter(sh.getMaxRows(), R - sh.getMaxRows());
  if (sh.getMaxColumns() < C) sh.insertColumnsAfter(sh.getMaxColumns(), C - sh.getMaxColumns());
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart().clear();
  const lay = f => b.o.map(r => r.map(f));
  sh.getRange(1, 1, R, C).setNumberFormat('@').setValues(lay(x => x.v)).setBackgrounds(lay(x => x.bg))
    .setFontWeights(lay(x => x.dam ? 'bold' : 'normal')).setFontSizes(lay(x => x.co)).setFontStyles(lay(x => x.nghieng ? 'italic' : 'normal'))
    .setFontColors(lay(x => x.mau || '#000000')).setHorizontalAlignments(lay(x => x.can)).setVerticalAlignment('middle').setWrap(true);
  b.link.forEach(l => {
    sh.getRange(l[0], l[1]).setNumberFormat('General').setFormula('=HYPERLINK("' + l[2].replace(/"/g, '%22') + '";"' + l[3] + '")').setFontColor('#1155cc');
  });
  b.gop.forEach(g => sh.getRange(g[0], g[1], g[2], g[3]).merge());
  const MONG = SpreadsheetApp.BorderStyle.SOLID, DAY = SpreadsheetApp.BorderStyle.SOLID_THICK;
  b.vien.forEach(v => {
    const k = sh.getRange(v[0], v[1], v[2], v[3]);
    k.setBorder(null, null, null, null, true, true, '#000000', MONG);
    k.setBorder(true, true, true, true, null, null, '#000000', DAY);
  });
  b.rong.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.autoResizeRows(1, R);
  sh.setHiddenGridlines(true);
}
