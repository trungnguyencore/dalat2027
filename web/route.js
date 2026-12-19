// Lộ trình: giờ mở cửa thật, ma trận OSRM, chống zíc-zắc, chống quay lại điểm cũ,
// ưu tiên đi thẳng 1 mạch (unimodal out-and-back / vòng cung đơn) và chấm điểm độ sạch tuyến.
(function () {
  const FACTOR = 1.5;            // xe máy chở 2 người, chạy đèo: chậm hơn ô tô ~50%
  const STAY = {may: 120, cafe: 90, an: 60, nhau: 90, checkin: 45, o: 0};
  const WIN = {
    dawn: [240, 420], early: [240, 540], breakfast: [390, 630], lunch: [660, 840],
    day: [450, 1080], sunset: [960, 1080], dinner: [1050, 1260], night: [1140, 1380]
  };
  const WLABEL = {
    dawn: 'Săn mây', early: 'Cà phê sớm', breakfast: 'Ăn sáng', lunch: 'Ăn trưa',
    day: 'Trong ngày', sunset: 'Hoàng hôn', dinner: 'Ăn tối', night: 'Buổi tối'
  };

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
    if (/săn mây/.test(s)) return [240, 420];
    const mRange = s.match(/(\d{1,2}):(\d{2})\s*[–\-]\s*(\d{1,2}):(\d{2})/);
    if (mRange) {
      const a = Number(mRange[1]) * 60 + Number(mRange[2]);
      let b = Number(mRange[3]) * 60 + Number(mRange[4]);
      if (b <= a) b = 1440;
      return [a, b];
    }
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

  // Góc phương vị (0..360 độ) từ a tới b
  function bearing(a, b) {
    const r = x => x * Math.PI / 180;
    const dLng = r(b.lng - a.lng);
    const y = Math.sin(dLng) * Math.cos(r(b.lat));
    const x = Math.cos(r(a.lat)) * Math.sin(r(b.lat)) - Math.sin(r(a.lat)) * Math.cos(r(b.lat)) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  // Khoảng cách ngắn nhất (km) từ điểm P tới đoạn thẳng AB (chiếu phẳng cục bộ vùng Đà Lạt)
  function ptSegDistKm(p, a, b) {
    const cosLat = Math.cos(((a.lat + b.lat) / 2) * Math.PI / 180);
    const kx = 111.32 * cosLat, ky = 111.32;
    const ax = a.lng * kx, ay = a.lat * ky;
    const bx = b.lng * kx, by = b.lat * ky;
    const px = p.lng * kx, py = p.lat * ky;
    const vx = bx - ax, vy = by - ay;
    const len2 = vx * vx + vy * vy;
    if (len2 < 1e-6) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / len2));
    return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
  }

  // Kiểm tra 2 đoạn thẳng (a,b) và (c,d) có cắt chéo nhau thực sự (> 0.6 km)
  function ccw(p1, p2, p3) {
    return (p3.lat - p1.lat) * (p2.lng - p1.lng) > (p2.lat - p1.lat) * (p3.lng - p1.lng);
  }
  function segmentsCross(a, b, c, d) {
    if (!a || !b || !c || !d) return false;
    if (hav(a, b) < 0.6 || hav(c, d) < 0.6) return false;
    if (hav(a, c) < 0.35 || hav(a, d) < 0.35 || hav(b, c) < 0.35 || hav(b, d) < 0.35) return false;
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }

  // Độ mở cung góc tối thiểu (0..360 độ) chứa toàn bộ điểm cách tâm > 1.8 km
  function angularSpanDeg(home, pts) {
    const angs = pts.filter(p => p && hav(home, p) >= 1.8).map(p => bearing(home, p)).sort((a, b) => a - b);
    if (angs.length < 2) return 0;
    let maxGap = 0;
    for (let i = 0; i < angs.length; i++) {
      const nxt = i + 1 < angs.length ? angs[i + 1] : angs[0] + 360;
      const gap = nxt - angs[i];
      if (gap > maxGap) maxGap = gap;
    }
    return Math.max(0, 360 - maxGap);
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

  // Kiểm tra 1 ứng viên có hợp trục tuyến với ngày hay không (dựa trên góc hướng + độ vòng)
  function corridorCheck(home, curStops, cand) {
    const dayPts = [home, ...curStops, home];
    const detourKm = insertionDetourKm(dayPts, cand);
    const spanBefore = angularSpanDeg(home, curStops);
    const spanAfter = angularSpanDeg(home, curStops.concat([cand]));
    const candDist = hav(home, cand);
    const farStops = curStops.filter(p => hav(home, p) >= 2.2);
    // Nếu ngày đã có điểm xa (>2.2km) và ứng viên cũng xa (>2.2km) nhưng lệch hướng > 115 độ -> ngược trục!
    const opposite = farStops.length > 0 && candDist >= 2.2 && spanAfter > 115 && (spanAfter - spanBefore) > 25;
    const fit = (opposite || detourKm > 9.5) ? 'bad' : (detourKm <= 3.5 && spanAfter <= 85) ? 'good' : 'ok';
    return {fit, detourKm, opposite, spanAfter};
  }

  // Phạt góc quay gắt A -> B -> C (miễn phạt tại điểm đỉnh xa nhất của tuyến đi-thẳng-xong-về)
  function turnPenalty(pA, pB, pC, isApex) {
    if (!pA || !pB || !pC) return 0;
    const d1 = hav(pA, pB), d2 = hav(pB, pC);
    if (d1 < 0.7 || d2 < 0.7) return 0;
    const v1x = pB.lng - pA.lng, v1y = pB.lat - pA.lat;
    const v2x = pC.lng - pB.lng, v2y = pC.lat - pB.lat;
    const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y);
    if (!n1 || !n2) return 0;
    const cos = (v1x * v2x + v1y * v2y) / (n1 * n2);
    if (isApex) {
      // Quay đầu đúng tại điểm xa nhất để đi thẳng về là tự nhiên
      return 0;
    }
    if (cos < -0.5) return 30;     // quay ngược đầu > 120 độ giữa đường -> rất xấu
    if (cos < -0.15) return 11;    // rẽ gắt vòng lại
    return 0;
  }

  // Phân tích hình học toàn tuyến: phát hiện dao động tiến-lùi (oscillation) & quay lại gần điểm cũ (revisit)
  function analyzeGeometry(seqPts) {
    const m = seqPts.length;
    if (m < 3) return {oscillations: 0, revisits: 0, apexIdx: 1, maxRadius: 0, angularSpan: 0, badStopSeqIdxs: []};
    const home = seqPts[0];
    const rads = seqPts.map(p => hav(home, p));
    let apexIdx = 1, maxRadius = 0;
    for (let i = 1; i < m - 1; i++) {
      if (rads[i] > maxRadius) { maxRadius = rads[i]; apexIdx = i; }
    }

    // 1. Đếm dao động khoảng cách tiến-lùi so với Phòng (đi ra -> vòng về gần -> lại phóng ra xa)
    // Tuyến sạch 1 mạch chỉ có TỐI ĐA 1 đỉnh (tăng dần tới apex rồi giảm dần về 0).
    let oscillations = 0;
    let state = 'out'; // 'out' (đang đi ra) | 'back' (đang trên đường về)
    let peak = 0, valley = Infinity;
    const badSet = new Set();
    for (let i = 1; i < m - 1; i++) {
      const r = rads[i];
      if (state === 'out') {
        if (r >= peak) {
          peak = r;
        } else if (peak - r >= 1.5) {
          // Đã quay đầu hướng về nhà đáng kể (>= 1.5 km)
          state = 'back';
          valley = r;
        }
      } else {
        if (r <= valley) {
          valley = r;
        } else if (r - valley >= 1.5) {
          // Đang trên đường về nhưng lại vọt ngược ra xa >= 1.5 km -> ZÍC-ZẮC / KHÔNG THUẬN!
          oscillations++;
          badSet.add(i);
          state = 'out';
          peak = r;
        }
      }
    }

    // 2. Phát hiện chạy ngược lại gần vị trí cũ (hoặc sát Phòng) rồi lại phóng đi tiếp
    let revisits = 0;
    for (let k = 1; k < m - 1; k++) {
      const cur = seqPts[k];
      const nextDist = hav(cur, seqPts[k + 1]);
      if (nextDist < 1.6) continue; // sắp về tới đích sát bên thì không tính là "rồi đi tiếp"
      for (let j = 0; j <= k - 2; j++) {
        const old = seqPts[j];
        const closeKm = hav(old, cur);
        if (closeKm <= 1.2) {
          // Kiểm tra xem giữa j và k có thực sự đã đi xa ra khỏi old (> 2.4 km) không
          let wentFar = 0;
          for (let u = j + 1; u < k; u++) wentFar = Math.max(wentFar, hav(old, seqPts[u]));
          if (wentFar >= 2.4) {
            revisits++;
            badSet.add(k);
            break;
          }
        }
      }
    }

    // 3. Phát hiện chặng đi thẳng cắt sát ngang điểm đã ghé trước đó sau khi đã rời xa
    for (let e = 2; e < m - 1; e++) {
      const a = seqPts[e], b = seqPts[e + 1];
      if (hav(a, b) < 1.5) continue;
      for (let j = 1; j <= e - 1; j++) {
        const old = seqPts[j];
        if (hav(old, a) >= 1.6 && hav(old, b) >= 1.6 && ptSegDistKm(old, a, b) <= 0.65) {
          revisits++;
          badSet.add(e + 1 < m - 1 ? e + 1 : e);
          break;
        }
      }
    }

    const angularSpan = angularSpanDeg(home, seqPts.slice(1, -1));
    return {oscillations, revisits, apexIdx, maxRadius, angularSpan, badStopSeqIdxs: [...badSet]};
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

  // Mô phỏng thứ tự: giờ mở cửa thật + 1 mạch đi thẳng xong về + chống quay lại gần điểm cũ + chống cắt chéo
  function simulate(order, stops, M, endIdx, startT, pts) {
    let t = startT, cur = 0, prev = -1, cost = 0, bad = 0, softBad = 0, wait = 0, backtracks = 0, totalDistKm = 0, sched = [];
    const edges = [];
    const seqPts = pts ? [pts[0], ...order.map(i => pts[i + 1]), pts[endIdx]] : null;
    const geom = seqPts ? analyzeGeometry(seqPts) : {oscillations: 0, revisits: 0, apexIdx: -1, maxRadius: 0, angularSpan: 0, badStopSeqIdxs: []};

    for (let step = 0; step < order.length; step++) {
      const i = order[step];
      const s = stops[i], nextIdx = i + 1;
      const realSec = T(M, cur, nextIdx);
      const tm = roundTravel(realSec);
      const distKm = M.dist[cur][nextIdx] / 1000;
      totalDistKm += distKm;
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
      if (arr > maxArr) {
        late = arr - maxArr;
        if (customAt || arr > op[1]) bad += late;
        else softBad += late; // vẫn còn mở cửa thật, chỉ lệch nhẹ khung gợi ý
      }
      wait += waited;

      cost += distKm * 5.0 + (realSec / 60) * 2.0 + tm * 0.12;
      if (pts && prev >= 0) {
        const curSeqIdx = step; // cur là seqPts[step]
        const tp = turnPenalty(pts[prev], pts[cur], pts[nextIdx], curSeqIdx === geom.apexIdx);
        cost += tp;
        if (tp >= 25) backtracks++;
      }
      if (openConflict) cost += 260;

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
    totalDistKm += backKm;
    cost += backKm * 5.0 + (backSec / 60) * 2.0 + back * 0.12;
    if (pts && prev >= 0) {
      const curSeqIdx = order.length;
      const tp = turnPenalty(pts[prev], pts[cur], pts[endIdx], curSeqIdx === geom.apexIdx);
      cost += tp;
      if (tp >= 25) backtracks++;
    }
    edges.push([cur, endIdx]);

    let crossings = 0;
    if (pts) {
      const home = pts[0];
      for (let i = 0; i < edges.length; i++) {
        for (let j = i + 2; j < edges.length; j++) {
          if (i === 0 && j === edges.length - 1) continue;
          const e1 = edges[i], e2 = edges[j];
          // Bỏ qua giao cắt giả ngay khu trung tâm sát Phòng (< 1.6km) khi kết nối trục ra ngoại ô
          const e1Core = hav(home, pts[e1[0]]) < 1.6 && hav(home, pts[e1[1]]) < 1.6;
          const e2Core = hav(home, pts[e2[0]]) < 1.6 && hav(home, pts[e2[1]]) < 1.6;
          if ((i === 0 && e2Core) || (j === edges.length - 1 && e1Core)) continue;
          if (segmentsCross(pts[e1[0]], pts[e1[1]], pts[e2[0]], pts[e2[1]])) {
            crossings++;
            cost += 55;
          }
        }
      }
    }

    // Phạt mạnh dao động tiến-lùi & chạy ngược lại gần vị trí cũ rồi đi tiếp
    cost += geom.oscillations * 55 + geom.revisits * 70;

    t = up15(t + back);
    const over = Math.max(0, t - 1380);
    const grade = (geom.revisits > 0 || geom.oscillations > 0 || crossings > 0 || backtracks > 1)
      ? 'zigzag'
      : (backtracks === 1 || geom.angularSpan > 115) ? 'minor' : 'clean';

    return {
      sched, back, end: t,
      cost: cost + wait * 0.08 + bad * 75 + softBad * 4 + over * 15,
      bad, over, crossings, backtracks,
      oscillations: geom.oscillations,
      revisits: geom.revisits,
      angularSpan: Math.round(geom.angularSpan),
      badStopSeqIdxs: geom.badStopSeqIdxs,
      totalDistKm: Math.round(totalDistKm * 10) / 10,
      grade
    };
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
    if (!n) return {sched: [], back: 0, end: startT, cost: 0, bad: 0, order: [], startT, grade: 'clean', crossings: 0, backtracks: 0, oscillations: 0, revisits: 0, angularSpan: 0, badStopSeqIdxs: [], totalDistKm: 0};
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

  window.Route = {
    FACTOR, STAY, WIN, WLABEL,
    parseOpenWindow, segmentsCross, insertionDetourKm, corridorCheck, angularSpanDeg,
    roundTravel, fmtDur, fmtTime, matrix, leg, solve, hav, bearing
  };
})();
