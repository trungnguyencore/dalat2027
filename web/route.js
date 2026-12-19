// Lộ trình: làm tròn thời gian, ma trận OSRM, sắp thứ tự không zigzag, xếp giờ.
(function () {
  const FACTOR = 1.5;            // xe máy chở 2 người, chạy đèo: chậm hơn ô tô ~50%
  const STAY = {may: 60, cafe: 90, an: 60, nhau: 90, checkin: 45, o: 0};
  // Khung giờ cho phép đến nơi (phút từ 0h): [sớm nhất, muộn nhất]
  const WIN = {
    dawn: [330, 420], early: [330, 540], breakfast: [420, 570], lunch: [660, 810],
    day: [480, 1050], sunset: [990, 1065], dinner: [1065, 1230], night: [1170, 1380]
  };
  const WLABEL = {dawn: 'Săn mây', early: 'Cà phê sớm', breakfast: 'Ăn sáng', lunch: 'Ăn trưa', day: 'Trong ngày', sunset: 'Hoàng hôn', dinner: 'Ăn tối', night: 'Buổi tối'};

  // 31p -> 30p, 38p -> 45p, 1h26 -> 1h30. Dưới 1h bước 15p, từ 1h bước 30p. Tối thiểu 15p.
  const MOTO_KMH = 35;           // tốc độ trung bình tối đa xe máy chở 2 người ở Đà Lạt
  // giây di chuyển bằng xe máy: lấy giá trị lớn hơn của (thời gian ô tô × hệ số) và (quãng đường / tốc độ xe máy)
  const T = (M, a, b) => Math.max(M.dur[a][b] * FACTOR, M.dist[a][b] / (MOTO_KMH / 3.6));
  function roundTravel(sec) {
    const m = sec / 60;
    if (m < 52.5) return Math.max(15, Math.round(m / 15) * 15);
    if (m < 75) return 60;
    return Math.round(m / 30) * 30;
  }
  const fmtDur = m => m < 60 ? m + 'p' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '');
  const fmtTime = m => { m = Math.round(m); const h = Math.floor(m / 60) % 24; return h + ':' + String(m % 60).padStart(2, '0'); };
  const up15 = m => Math.ceil(m / 15) * 15;

  function hav(a, b) {
    const R = 6371, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const cache = new Map();
  try { const c = JSON.parse(localStorage.getItem('dl27-osrm') || '{}'); for (const k in c) cache.set(k, c[k]); } catch {}
  const persist = () => { try { localStorage.setItem('dl27-osrm', JSON.stringify(Object.fromEntries(cache))); } catch {} };
  const key = p => p.lng.toFixed(5) + ',' + p.lat.toFixed(5);

  // Ma trận thời gian (giây) và quãng đường (m) giữa các điểm. Lỗi mạng thì ước lượng theo đường chim bay.
  async function matrix(pts) {
    const ks = pts.map(key), id = 'M|' + ks.join(';');
    if (cache.has(id)) return cache.get(id);
    let res = null;
    try {
      const url = 'https://router.project-osrm.org/table/v1/driving/' + ks.join(';') + '?annotations=duration,distance';
      const r = await fetch(url);
      const j = await r.json();
      if (j.code === 'Ok' && j.durations.every(row => row.every(x => x != null))) res = {dur: j.durations, dist: j.distances, est: false};
    } catch {}
    if (!res) {
      const n = pts.length, dur = [], dist = [];
      for (let i = 0; i < n; i++) { dur.push([]); dist.push([]); for (let j = 0; j < n; j++) { const d = hav(pts[i], pts[j]) * 1.5 * 1000; dist[i].push(d); dur[i].push(d / (28 / 3.6)); } }
      return {dur, dist, est: true};
    }
    cache.set(id, res); persist();
    return res;
  }
  // Hình dạng đường đi thật giữa 2 điểm (để vẽ line)
  async function leg(a, b) {
    const id = 'L|' + key(a) + ';' + key(b);
    if (cache.has(id)) return cache.get(id);
    try {
      const r = await fetch('https://router.project-osrm.org/route/v1/driving/' + key(a) + ';' + key(b) + '?overview=full&geometries=geojson');
      const j = await r.json();
      if (j.code === 'Ok') {
        const x = {coords: j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]), dur: j.routes[0].duration, dist: j.routes[0].distance};
        cache.set(id, x); persist(); return x;
      }
    } catch {}
    return {coords: [[a.lat, a.lng], [b.lat, b.lng]], dur: hav(a, b) * 1500 / (28 / 3.6), dist: hav(a, b) * 1500, est: true};
  }

  // Mô phỏng một thứ tự: trả về lịch + điểm phạt
  function simulate(order, stops, M, endIdx, startT) {
    let t = startT, cur = 0, cost = 0, bad = 0, wait = 0, sched = [];
    for (const i of order) {
      const s = stops[i], tm = roundTravel(T(M, cur, i + 1));
      let arr = up15(t + tm);
      const w = WIN[s.w] || WIN.day;
      let late = 0, waited = 0;
      if (arr < w[0]) { waited = w[0] - arr; arr = w[0]; }
      if (arr > w[1]) late = arr - w[1];
      bad += late; wait += waited; cost += T(M, cur, i + 1) / 60 + tm * 0.2;
      const stay = s.stay || STAY[s.cat] || 60;
      sched.push({i, travel: tm, arr, dep: arr + stay, late, waited, from: cur});
      t = arr + stay; cur = i + 1;
    }
    const back = roundTravel(T(M, cur, endIdx)); cost += T(M, cur, endIdx) / 60 + back * 0.2; t = up15(t + back);
    const over = Math.max(0, t - 1380);
    return {sched, back, end: t, cost: cost + wait * 0.4 + bad * 40 + over * 10, bad, over};
  }
  function permute(n, f) {
    const a = [...Array(n).keys()];
    (function go(k) { if (k === n) return f(a); for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; } })(0);
  }
  // Tìm thứ tự có tổng thời gian chạy ngắn nhất mà vẫn đúng khung giờ
  function solve(stops, M, startT, auto, endIdx) {
    const n = stops.length;
    if (!n) return {sched: [], back: 0, end: startT, cost: 0, bad: 0, order: [], startT};
    let best = null;
    if (n <= 9) permute(n, ord => { const r = simulate(ord, stops, M, endIdx, startT); if (!best || r.cost < best.cost) best = {...r, order: ord.slice()}; });
    else { // nearest neighbour khi quá nhiều điểm
      const left = new Set(stops.map((_, i) => i)), ord = []; let cur = 0;
      while (left.size) { let b = null; for (const i of left) if (b == null || T(M, cur, i + 1) < T(M, cur, b + 1)) b = i; ord.push(b); left.delete(b); cur = b + 1; }
      best = {...simulate(ord, stops, M, endIdx, startT), order: ord};
    }
    best.startT = startT;
    // Ngày tự tính giờ xuất phát: lùi giờ để điểm đầu tiên đến đúng giờ sớm nhất
    if (auto) {
      const first = stops[best.order[0]], w = WIN[first.w] || WIN.day;
      const tm = roundTravel(T(M, 0, best.order[0] + 1));
      const s2 = Math.floor((w[0] - tm) / 15) * 15;
      if (s2 !== startT) { const r = simulate(best.order, stops, M, endIdx, s2); Object.assign(best, r, {order: best.order, startT: s2}); }
    }
    return best;
  }
  window.Route = {FACTOR, STAY, WIN, WLABEL, roundTravel, fmtDur, fmtTime, matrix, leg, solve, hav};
})();
