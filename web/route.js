// Lộ trình: làm tròn thời gian, parse giờ mở cửa, ma trận OSRM, chống zíc-zắc, xếp giờ.
(function () {
  const FACTOR = 1.5;            // xe máy chở 2 người, chạy đèo: chậm hơn ô tô ~50%
  const STAY = {may: 120, cafe: 90, an: 60, nhau: 90, checkin: 45, o: 0};
  // Khung giờ cho phép đến nơi (phút từ 0h): [sớm nhất, muộn nhất]
  const WIN = {
    dawn: [240, 420], early: [240, 540], breakfast: [420, 570], lunch: [660, 810],
    day: [480, 1050], sunset: [990, 1065], dinner: [1065, 1230], night: [1170, 1380]
  };
  const WLABEL = {dawn: 'Săn mây', early: 'Cà phê sớm', breakfast: 'Ăn sáng', lunch: 'Ăn trưa', day: 'Trong ngày', sunset: 'Hoàng hôn', dinner: 'Ăn tối', night: 'Buổi tối'};

  const MOTO_KMH = 35;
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

  // Chuyển chuỗi giờ mở cửa của quán thành [openMin, closeMin]
  function parseOpenWindow(openStr) {
    const s = String(openStr || '').toLowerCase().trim();
    if (!s || /tự do|xuyên đêm|kiểm tra/.test(s)) return [0, 1440];
    // Dạng "H:MM – H:MM" hoặc "H:MM-H:MM" (trừ chuỗi săn mây để xử lý riêng ở dưới)
    if (/săn mây/.test(s)) return [240, 420];
    const mRange = s.match(/(\d{1,2}):(\d{2})\s*[–\-]\s*(\d{1,2}):(\d{2})/);
    if (mRange) {
      const a = Number(mRange[1]) * 60 + Number(mRange[2]);
      let b = Number(mRange[3]) * 60 + Number(mRange[4]);
      if (b <= a) b = 1440;
      return [a, b];
    }
    // Dạng "Từ H:MM"
    const mFrom = s.match(/từ\s*(\d{1,2}):(\d{2})/);
    if (mFrom) return [Number(mFrom[1]) * 60 + Number(mFrom[2]), 1380];
    if (/sáng sớm/.test(s)) return [330, 600];
    if (/sáng\s*[–\-]\s*trưa/.test(s)) return [420, 840];
    if (/sáng\s*[–\-]\s*chiều/.test(s)) return [450, 1050];
    if (/chiều\s*[–\-]\s*tối/.test(s)) return [900, 1320];
    if (/đến khuya/.test(s)) return [1020, 1410];
    if (/ban ngày/.test(s)) return [480, 1080];
    if (/trưa/.test(s)) return [630, 870];
    if (/chiều/.test(s)) return [840, 1140];
    if (/tối/.test(s)) return [1020, 1380];
    if (/sáng/.test(s)) return [390, 660];
    return [0, 1440];
  }

  function hav(a, b) {
    const R = 6371, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // Kiểm tra 2 đoạn thẳng (a,b) và (c,d) có cắt chéo nhau thực sự trên chặng đủ dài (> 0.6 km)
  function ccw(p1, p2, p3) {
    return (p3.lat - p1.lat) * (p2.lng - p1.lng) > (p2.lat - p1.lat) * (p3.lng - p1.lng);
  }
  function segmentsCross(a, b, c, d) {
    if (!a || !b || !c || !d) return false;
    if (hav(a, b) < 0.6 || hav(c, d) < 0.6) return false;
    if (hav(a, c) < 0.35 || hav(a, d) < 0.35 || hav(b, c) < 0.35 || hav(b, d) < 0.35) return false;
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }

  // Quãng đường tăng thêm tối thiểu (km) nếu chèn ứng viên vào vòng khép kín dayPts
  function insertionDetourKm(dayPts, cand) {
    if (!dayPts || dayPts.length < 2 || !cand) return 0;
    let best = Infinity;
    for (let i = 0; i < dayPts.length - 1; i++) {
      const a = dayPts[i], b = dayPts[i + 1];
      const delta = hav(a, cand) + hav(cand, b) - hav(a, b);
      if (delta < best) best = delta;
    }
    return Math.max(0, best);
  }

  // Phạt góc quay ngược đầu (anti-zigzag) khi đi qua 3 điểm A -> B -> C
  function turnPenalty(pA, pB, pC) {
    if (!pA || !pB || !pC) return 0;
    const d1 = hav(pA, pB), d2 = hav(pB, pC);
    if (d1 < 0.6 || d2 < 0.6) return 0;
    const v1x = pB.lng - pA.lng, v1y = pB.lat - pA.lat;
    const v2x = pC.lng - pB.lng, v2y = pC.lat - pB.lat;
    const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y);
    if (!n1 || !n2) return 0;
    const cos = (v1x * v2x + v1y * v2y) / (n1 * n2);
    if (cos < -0.57) return 8;     // quay ngược > 125 độ
    if (cos < -0.2) return 3;      // rẽ gắt vòng lại
    return 0;
  }

  const cache = new Map();
  try { const c = JSON.parse(localStorage.getItem('dl27-osrm') || '{}'); for (const k in c) cache.set(k, c[k]); } catch {}
  const persist = () => { try { localStorage.setItem('dl27-osrm', JSON.stringify(Object.fromEntries(cache))); } catch {} };
  const key = p => p.lng.toFixed(5) + ',' + p.lat.toFixed(5);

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
      for (let i = 0; i < n; i++) {
        dur.push([]); dist.push([]);
        for (let j = 0; j < n; j++) {
          const d = hav(pts[i], pts[j]) * 1.5 * 1000;
          dist[i].push(d);
          dur[i].push(d / (28 / 3.6));
        }
      }
      return {dur, dist, est: true};
    }
    cache.set(id, res); persist();
    return res;
  }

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

  // Mô phỏng thứ tự: tôn trọng giờ mở cửa thật + chống zíc-zắc + chống cắt chéo + ưu tiên đường ngắn
  function simulate(order, stops, M, endIdx, startT, pts) {
    let t = startT, cur = 0, prev = -1, cost = 0, bad = 0, wait = 0, backtracks = 0, sched = [];
    const edges = [];
    for (const i of order) {
      const s = stops[i], nextIdx = i + 1;
      const realSec = T(M, cur, nextIdx);
      const tm = roundTravel(realSec);
      const distKm = M.dist[cur][nextIdx] / 1000;
      let arr = up15(t + tm);

      const w = WIN[s.w] || WIN.day;
      const op = parseOpenWindow(s.open);
      const customAt = typeof s.at === 'number' && s.at >= 0;
      let minArr, maxArr, openConflict = false;
      if (customAt) {
        minArr = s.at;
        maxArr = s.at;
      } else {
        minArr = Math.max(w[0], op[0]);
        maxArr = Math.min(w[1], op[1]);
        if (minArr > maxArr) {
          minArr = op[0];
          maxArr = op[1];
          openConflict = true;
        }
      }

      let late = 0, waited = 0;
      if (arr < minArr) { waited = minArr - arr; arr = minArr; }
      if (arr > maxArr) late = arr - maxArr;
      bad += late;
      wait += waited;

      cost += distKm * 4.5 + (realSec / 60) * 2.2 + tm * 0.15;
      if (pts && prev >= 0) {
        const tp = turnPenalty(pts[prev], pts[cur], pts[nextIdx]);
        cost += tp;
        if (tp >= 8) backtracks++;
      }
      if (openConflict) cost += 250;

      edges.push([cur, nextIdx]);
      const stay = Number(s.stay) > 0 ? Number(s.stay) : (STAY[s.cat] || 60);
      sched.push({i, travel: tm, arr, dep: arr + stay, stay, late, waited, from: cur, openConflict, customAt});
      t = arr + stay;
      prev = cur;
      cur = nextIdx;
    }
    const backSec = T(M, cur, endIdx);
    const back = roundTravel(backSec);
    const backKm = M.dist[cur][endIdx] / 1000;
    cost += backKm * 4.5 + (backSec / 60) * 2.2 + back * 0.15;
    if (pts && prev >= 0) {
      const tp = turnPenalty(pts[prev], pts[cur], pts[endIdx]);
      cost += tp;
      if (tp >= 8) backtracks++;
    }
    edges.push([cur, endIdx]);

    let crossings = 0;
    if (pts) {
      for (let i = 0; i < edges.length; i++) {
        for (let j = i + 2; j < edges.length; j++) {
          if (i === 0 && j === edges.length - 1) continue;
          const e1 = edges[i], e2 = edges[j];
          if (segmentsCross(pts[e1[0]], pts[e1[1]], pts[e2[0]], pts[e2[1]])) {
            crossings++;
            cost += 40;
          }
        }
      }
    }

    t = up15(t + back);
    const over = Math.max(0, t - 1380);
    return {sched, back, end: t, cost: cost + wait * 0.08 + bad * 45 + over * 15, bad, over, crossings, backtracks};
  }

  function permute(n, f) {
    const a = [...Array(n).keys()];
    (function go(k) {
      if (k === n) return f(a);
      for (let i = k; i < n; i++) { [a[k], a[i]] = [a[i], a[k]]; go(k + 1); [a[k], a[i]] = [a[i], a[k]]; }
    })(0);
  }

  function solve(stops, M, startT, auto, endIdx, pts) {
    const n = stops.length;
    if (!n) return {sched: [], back: 0, end: startT, cost: 0, bad: 0, order: [], startT};
    let best = null;
    if (n <= 9) {
      permute(n, ord => {
        const r = simulate(ord, stops, M, endIdx, startT, pts);
        if (!best || r.cost < best.cost) best = {...r, order: ord.slice()};
      });
    } else {
      const left = new Set(stops.map((_, i) => i)), ord = []; let cur = 0;
      while (left.size) {
        let b = null;
        for (const i of left) if (b == null || M.dist[cur][i + 1] < M.dist[cur][b + 1]) b = i;
        ord.push(b); left.delete(b); cur = b + 1;
      }
      best = {...simulate(ord, stops, M, endIdx, startT, pts), order: ord};
    }
    best.startT = startT;
    if (auto) {
      const first = stops[best.order[0]], w = WIN[first.w] || WIN.day, op = parseOpenWindow(first.open);
      const minStart = Math.max(w[0], op[0]);
      const tm = roundTravel(T(M, 0, best.order[0] + 1));
      const s2 = Math.floor((minStart - tm) / 15) * 15;
      if (s2 !== startT) {
        const r = simulate(best.order, stops, M, endIdx, s2, pts);
        Object.assign(best, r, {order: best.order, startT: s2});
      }
    }
    return best;
  }

  window.Route = {FACTOR, STAY, WIN, WLABEL, parseOpenWindow, segmentsCross, insertionDetourKm, roundTravel, fmtDur, fmtTime, matrix, leg, solve, hav};
})();
