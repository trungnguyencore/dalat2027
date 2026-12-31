// Lộ trình: giờ mở cửa thật, ma trận OSRM, mô hình "Đi thẳng ra đỉnh C (quay đầu) →
// cho phép trùng đường chiều về & rẽ 1 nhánh gọn D→E → buộc kết thúc tại Phòng (H)".
// Chặn triệt để: lùi lại trên chiều đi, quay ngược lên hướng C cũ, hoặc vòng ra-về nhiều lần.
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
  const fmtTime = m => {
    const t = ((Math.round(Number(m) || 0) % 1440) + 1440) % 1440;
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  };
  const up15 = m => Math.ceil(m / 15) * 15;

  function parseOpenWindow(openStr) {
    const s = String(openStr || '').toLowerCase().trim();
    if (!s || /tự do|xuyên đêm|kiểm tra|24\/7|mở cả ngày|cả ngày/.test(s)) return [0, 1440];
    if (/săn mây/.test(s)) return [240, 420];
    const mRange = s.match(/(\d{1,2})\s*[:h]\s*(\d{0,2})\s*[–\-~đến]+\s*(\d{1,2})\s*[:h]\s*(\d{0,2})/);
    if (mRange) {
      const m1 = Math.min(59, Number(mRange[2] || 0));
      const m2 = Math.min(59, Number(mRange[4] || 0));
      const a = Number(mRange[1]) * 60 + m1;
      let b = Number(mRange[3]) * 60 + m2;
      if (b <= a) b = 1440;
      return [Math.max(0, Math.min(1440, a)), Math.max(0, Math.min(1440, b))];
    }
    const mFrom = s.match(/từ\s*(\d{1,2})\s*[:h]\s*(\d{0,2})/);
    if (mFrom) return [Math.max(0, Math.min(1440, Number(mFrom[1]) * 60 + Math.min(59, Number(mFrom[2] || 0)))), 1380];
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
    if (!a || !b || typeof a.lat !== 'number' || typeof b.lat !== 'number' || typeof a.lng !== 'number' || typeof b.lng !== 'number') return 0;
    const R = 6371, r = x => x * Math.PI / 180;
    const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
  }

  function bearing(a, b) {
    const r = x => x * Math.PI / 180;
    const dLng = r(b.lng - a.lng);
    const y = Math.sin(dLng) * Math.cos(r(b.lat));
    const x = Math.cos(r(a.lat)) * Math.sin(r(b.lat)) - Math.sin(r(a.lat)) * Math.cos(r(b.lat)) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function angleDiff(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  function ccw(p1, p2, p3) {
    return (p3.lat - p1.lat) * (p2.lng - p1.lng) > (p2.lat - p1.lat) * (p3.lng - p1.lng);
  }
  function segmentsCross(a, b, c, d) {
    if (!a || !b || !c || !d) return false;
    if (hav(a, b) < 0.6 || hav(c, d) < 0.6) return false;
    if (hav(a, c) < 0.35 || hav(a, d) < 0.35 || hav(b, c) < 0.35 || hav(b, d) < 0.35) return false;
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }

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

  // Kiểm tra ứng viên có thuận tuyến với ngày không (cho phép nhánh rẽ gọn trên chiều về)
  function corridorCheck(home, curStops, cand) {
    const dayPts = [home, ...curStops, home];
    const detourKm = insertionDetourKm(dayPts, cand);
    const spanBefore = angularSpanDeg(home, curStops);
    const spanAfter = angularSpanDeg(home, curStops.concat([cand]));
    const candDist = hav(home, cand);
    const farStops = curStops.filter(p => hav(home, p) >= 2.2);
    // Nếu ứng viên ở nhánh gần (<= 4.5km) lệch góc vừa phải -> chấp nhận làm nhánh rẽ chiều về!
    // Chỉ chặn ngược tuyến khi điểm xa (> 4.5km) và ngược hẳn hướng (> 115°) hoặc làm vòng thêm > 10km.
    const opposite = farStops.length > 0 && candDist >= 4.5 && spanAfter > 115 && (spanAfter - spanBefore) > 30;
    const fit = (opposite || detourKm > 10.5) ? 'bad' : (detourKm <= 3.8 && spanAfter <= 90) ? 'good' : 'ok';
    return {fit, detourKm, opposite, spanAfter};
  }

  // Kiểm tra độ khớp nối tiếp prev -> cand -> next (ưu tiên điểm nối gần điểm trước, không vòng xa rồi quay lại)
  function bridgeFit(prevPt, cand, nextPt) {
    if (!prevPt || !cand) return {kmPrev: 0, kmNext: 0, bridgeDetour: 0};
    const kmPrev = hav(prevPt, cand);
    const kmNext = nextPt ? hav(cand, nextPt) : 0;
    const direct = nextPt ? hav(prevPt, nextPt) : 0;
    const bridgeDetour = nextPt ? Math.max(0, kmPrev + kmNext - direct) : kmPrev;
    return {kmPrev, kmNext, bridgeDetour};
  }

  // Kiểm tra có thể ghé stopC trước stopB (cùng hoặc giao khung giờ) thay vì nhảy qua C rồi vòng lại không
  function canVisitBefore(stopB, stopC, arrB) {
    if (!stopB || !stopC) return false;
    if (typeof stopC.at === 'number' && stopC.at > arrB + 45) return false;
    if (stopB.w === 'dawn' && stopC.w !== 'dawn') return false;
    const opC = parseOpenWindow(stopC.open);
    const wC = WIN[stopC.w] || WIN.day;
    const minC = Math.max(opC[0], wC[0]);
    if (minC > arrB + 90) return false;
    return true;
  }

  // Phạt góc quay gắt A -> B -> C:
  // - Miễn phạt tại điểm cuối C (apexIdx) vì C là điểm quay đầu
  // - Bỏ qua chặng rất ngắn trong trung tâm (< 1.35 km) để không báo ngược đường giả
  // - Cho phép rẽ nhánh tại D -> E trên chiều về (chỉ phạt khi quay ngược > 135° giữa đường)
  function turnPenalty(pA, pB, pC, role) {
    if (!pA || !pB || !pC) return 0;
    const d1 = hav(pA, pB), d2 = hav(pB, pC);
    if (d1 < 1.35 || d2 < 1.35) return 0;
    const v1x = pB.lng - pA.lng, v1y = pB.lat - pA.lat;
    const v2x = pC.lng - pB.lng, v2y = pC.lat - pB.lat;
    const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y);
    if (!n1 || !n2) return 0;
    const cos = (v1x * v2x + v1y * v2y) / (n1 * n2);
    if (role === 'apex') return 0;         // C: điểm quay đầu -> hoàn toàn hợp lệ
    if (role === 'branch') {
      // D -> E: rẽ nhánh chiều về được phép (góc tới ~125° là rẽ nhánh bình thường)
      return cos < -0.7 ? 24 : 0;
    }
    if (cos < -0.5) return 32;             // quay ngược đầu > 120° trên chiều đi thẳng -> xấu
    if (cos < -0.15) return 10;
    return 0;
  }

  // Phân tích hình học theo mô hình:
  //   Chiều đi:   H -> A -> B -> C  (tiến thẳng tới điểm xa nhất C, KHÔNG lùi lại giữa chừng)
  //   Quay đầu:   tại C (được đi trùng đường chiều về qua vùng B, A)
  //   Chiều về:   C -> D (-> rẽ tối đa 1 nhánh gọn sang E) -> về thẳng Phòng H
  //               KHÔNG được quay ngược lên hướng C cũ, KHÔNG được phóng ra-về nhiều lần!
  function analyzeGeometry(seqPts) {
    const m = seqPts.length;
    if (m < 3) {
      return {
        outboundBacktracks: 0, returnTowardApex: 0, extraSpikes: 0, returnRevisits: 0,
        branchUsed: false, branchSeqIdx: -1, apexIdx: 1, maxRadius: 0, angularSpan: 0,
        badStopSeqIdxs: []
      };
    }
    const home = seqPts[0];
    const rads = seqPts.map(p => hav(home, p));
    let apexIdx = 1, maxRadius = 0;
    for (let i = 1; i < m - 1; i++) {
      if (rads[i] > maxRadius) { maxRadius = rads[i]; apexIdx = i; }
    }
    const apexPt = seqPts[apexIdx];
    const apexBearing = maxRadius > 0.5 ? bearing(home, apexPt) : 0;
    const badSet = new Set();

    // 1. CHIỀU ĐI (0 -> apexIdx): phải tiến thẳng dần tới C, không đi ra rồi lùi về rồi mới ra C
    let outboundBacktracks = 0;
    let maxOutR = 0;
    let minDistToApex = maxRadius;
    for (let i = 1; i < apexIdx; i++) {
      const r = rads[i];
      const dApex = hav(seqPts[i], apexPt);
      if (maxOutR - r >= 1.3 && dApex > minDistToApex + 1.0) {
        outboundBacktracks++;
        badSet.add(i);
      }
      if (r > maxOutR) maxOutR = r;
      if (dApex < minDistToApex) minDistToApex = dApex;
    }

    // 2. CHIỀU VỀ (apexIdx -> m-1): đi từ C về H (được trùng đường cũ, được rẽ tối đa 1 nhánh gọn D -> E -> H)
    let returnTowardApex = 0;
    let extraSpikes = 0;
    let branchUsed = false;
    let branchSeqIdx = -1;
    let minRetR = rads[apexIdx];
    let maxDistFromApex = 0;
    let branchedOut = false; // đang ở trên nhánh rẽ phụ E

    for (let i = apexIdx + 1; i < m - 1; i++) {
      const cur = seqPts[i];
      const prev = seqPts[i - 1];
      const r = rads[i];
      const dFromApex = hav(cur, apexPt);
      const stepOut = r - minRetR;

      // (a) Kiểm tra có quay ngược về phía đỉnh C cũ không
      const curBearing = r > 0.5 ? bearing(home, cur) : apexBearing;
      const sameCorridorAsC = angleDiff(curBearing, apexBearing) <= 55;
      const movingBackToApex = dFromApex < maxDistFromApex - 1.5;

      if (stepOut >= 1.3) {
        if (sameCorridorAsC && movingBackToApex) {
          // Đã đi về từ C rồi lại quay ngược lên hướng C cũ! -> NGƯỢC ĐƯỜNG!
          returnTowardApex++;
          badSet.add(i);
        } else if (!branchUsed && r <= Math.max(5.5, maxRadius * 0.72)) {
          // Chấp nhận 1 lần rẽ nhánh gọn D -> E (sang hướng khác C, không xa quá C)
          branchUsed = true;
          branchSeqIdx = i - 1; // D là điểm bắt đầu rẽ nhánh
          branchedOut = true;
          minRetR = r; // reset đáy để kiểm tra đoạn sau E phải đi về Phòng
        } else {
          // Nhánh rẽ quá xa (phóng sang hẳn tuyến đối lập > 5.5km / >72% C) hoặc rẽ lần 2!
          extraSpikes++;
          badSet.add(i);
        }
      } else {
        if (r < minRetR) minRetR = r;
        if (branchedOut && r < rads[i - 1] - 0.5) branchedOut = false;
      }

      if (dFromApex > maxDistFromApex) maxDistFromApex = dFromApex;

      // (b) Kiểm tra đi vòng lùi về sát Phòng (< 1.1km) rồi lại phóng đi xa ra nhánh khác (> 4.5km)
      if (r <= 1.1 && i < m - 2) {
        const nxtR = rads[i + 1];
        if (nxtR >= 4.5 && hav(home, prev) >= 2.2) {
          extraSpikes++;
          badSet.add(i + 1);
        }
      }
    }

    // 3. Chống quay lại gần 1 điểm đã ghé TRONG CÙNG CHIỀU VỀ (không cấm đi trùng đường chiều đi A-B-C!)
    let returnRevisits = 0;
    for (let k = apexIdx + 2; k < m - 1; k++) {
      const cur = seqPts[k];
      if (hav(cur, seqPts[k + 1]) < 1.5) continue;
      for (let j = apexIdx; j <= k - 2; j++) {
        if (hav(seqPts[j], cur) <= 1.0) {
          let wentFar = 0;
          for (let u = j + 1; u < k; u++) wentFar = Math.max(wentFar, hav(seqPts[j], seqPts[u]));
          if (wentFar >= 2.2) {
            returnRevisits++;
            badSet.add(k);
            break;
          }
        }
      }
    }

    const angularSpan = angularSpanDeg(home, seqPts.slice(1, -1));
    return {
      outboundBacktracks, returnTowardApex, extraSpikes, returnRevisits,
      branchUsed, branchSeqIdx, apexIdx, maxRadius, angularSpan,
      badStopSeqIdxs: [...badSet]
    };
  }

  const MAX_CACHE_ENTRIES = 160;
  const OSRM_TIMEOUT_MS = 4500;
  const cache = new Map();
  try { const c = JSON.parse(localStorage.getItem('dl27-osrm') || '{}'); for (const k in c) cache.set(k, c[k]); } catch {}
  const persist = () => {
    try {
      while (cache.size > MAX_CACHE_ENTRIES) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
        else break;
      }
      localStorage.setItem('dl27-osrm', JSON.stringify(Object.fromEntries(cache)));
    } catch {}
  };
  const key = p => p.lng.toFixed(5) + ',' + p.lat.toFixed(5);
  const emitOsrm = (op, ms, ok, cached) => {
    try { window.dispatchEvent(new CustomEvent('dl:api', { detail: { service: 'osrm', op, ms: Math.round(ms), ok, cached: !!cached } })); } catch {}
  };
  async function fetchJsonWithTimeout(url, ms = OSRM_TIMEOUT_MS) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : 0;
    try {
      const r = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (!r.ok) return null;
      return await r.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function matrix(pts) {
    const ks = pts.map(key), id = 'M|' + ks.join(';');
    if (cache.has(id)) { emitOsrm('matrix (cache)', 0, true, true); return cache.get(id); }
    let res = null;
    const t0 = performance.now();
    try {
      const url = 'https://router.project-osrm.org/table/v1/driving/' + ks.join(';') + '?annotations=duration,distance';
      const j = await fetchJsonWithTimeout(url);
      if (j && j.code === 'Ok' && j.durations.every(row => row.every(x => x != null))) res = {dur: j.durations, dist: j.distances, est: false};
      emitOsrm('table', performance.now() - t0, !!res, false);
    } catch { emitOsrm('table', performance.now() - t0, false, false); }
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
    if (cache.has(id)) { emitOsrm('leg (cache)', 0, true, true); return cache.get(id); }
    const t0 = performance.now();
    try {
      const j = await fetchJsonWithTimeout('https://router.project-osrm.org/route/v1/driving/' + key(a) + ';' + key(b) + '?overview=full&geometries=geojson');
      if (j && j.code === 'Ok') {
        const x = {coords: j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]), dur: j.routes[0].duration, dist: j.routes[0].distance};
        emitOsrm('route', performance.now() - t0, true, false);
        cache.set(id, x); persist(); return x;
      }
      emitOsrm('route', performance.now() - t0, false, false);
    } catch { emitOsrm('route', performance.now() - t0, false, false); }
    return {coords: [[a.lat, a.lng], [b.lat, b.lng]], dur: hav(a, b) * 1500 / (28 / 3.6), dist: hav(a, b) * 1500, est: true};
  }

  function simulate(order, stops, M, endIdx, startT, pts) {
    let t = startT, cur = 0, prev = -1, cost = 0, bad = 0, softBad = 0, wait = 0, backtracks = 0, totalDistKm = 0, sched = [];
    let seenNight = false, seenDayAfterBreakfast = false;
    const hasDawn = stops.some(s => s.w === 'dawn' || s.w === 'early');
    const edges = [];
    const seqPts = pts ? [pts[0], ...order.map(i => pts[i + 1]), pts[endIdx]] : null;
    const geom = seqPts ? analyzeGeometry(seqPts) : {
      outboundBacktracks: 0, returnTowardApex: 0, extraSpikes: 0, returnRevisits: 0,
      branchUsed: false, branchSeqIdx: -1, apexIdx: -1, maxRadius: 0, angularSpan: 0, badStopSeqIdxs: []
    };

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
        else softBad += late;
      }
      wait += waited;

      // Ưu tiên tự nhiên: ăn sáng trước đi chơi (khi không săn mây sớm), ăn tối trước cà phê tối khi cùng khu vực
      if (!hasDawn && !customAt) {
        if (s.w === 'day') seenDayAfterBreakfast = true;
        if (s.w === 'breakfast' && seenDayAfterBreakfast) cost += 28;
      }
      if (s.w === 'night' && !customAt) seenNight = true;
      if (s.w === 'dinner' && seenNight && !customAt) cost += 10;

      cost += distKm * 6.5 + (realSec / 60) * 2.0 + tm * 0.12;
      if (pts && prev >= 0) {
        const curSeqIdx = step;
        const role = curSeqIdx === geom.apexIdx ? 'apex'
          : (geom.branchUsed && curSeqIdx === geom.branchSeqIdx) ? 'branch'
          : 'mid';
        const tp = turnPenalty(pts[prev], pts[cur], pts[nextIdx], role);
        cost += tp;
        if (tp >= 24) backtracks++;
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
    cost += backKm * 6.5 + (backSec / 60) * 2.0 + back * 0.12;
    if (pts && prev >= 0) {
      const curSeqIdx = order.length;
      const role = curSeqIdx === geom.apexIdx ? 'apex' : 'mid';
      const tp = turnPenalty(pts[prev], pts[cur], pts[endIdx], role);
      cost += tp;
      if (tp >= 24) backtracks++;
    }
    edges.push([cur, endIdx]);

    // Quy luật nối điểm gần nhau (chặn 2 -> 3 xa rồi vòng lại 4 trong khi 4 gần 2 hơn)
    let skipLoopbacks = 0;
    const badSkipSet = new Set();
    for (let s1 = 0; s1 < order.length - 1; s1++) {
      const idxA = order[s1] + 1;
      const idxB = order[s1 + 1] + 1;
      const stopB = stops[order[s1 + 1]];
      const arrB = sched[s1 + 1].arr;
      const dAB = M.dist[idxA][idxB] / 1000;
      for (let s2 = s1 + 2; s2 < order.length; s2++) {
        const idxC = order[s2] + 1;
        const stopC = stops[order[s2]];
        if (!canVisitBefore(stopB, stopC, arrB)) continue;
        const dAC = M.dist[idxA][idxC] / 1000;
        const dBC = M.dist[idxB][idxC] / 1000;
        const gap = dAB - dAC;
        if (s2 === s1 + 2) {
          if (gap > 0.65) {
            skipLoopbacks++;
            badSkipSet.add(s1 + 2);
            cost += 38 + gap * 18 + (dAC + 0.35 < dBC ? 20 : 0);
          }
        } else if (gap > 1.2) {
          cost += 18 + gap * 10;
        }
      }
    }

    // Chỉ phạt cắt chéo giữa 2 đoạn thuộc CÙNG chiều đi hoặc CÙNG chiều về
    // (không phạt khi chiều về đi trùng hoặc bắt ngang nhẹ trên chính hành lang chiều đi A-B-C)
    let crossings = 0;
    if (pts) {
      const home = pts[0];
      for (let i = 0; i < edges.length; i++) {
        for (let j = i + 2; j < edges.length; j++) {
          if (i === 0 && j === edges.length - 1) continue;
          const samePhase = (i < geom.apexIdx && j < geom.apexIdx) || (i >= geom.apexIdx && j >= geom.apexIdx);
          if (!samePhase) continue; // cho phép chiều về chạy trùng / cắt ngang hành lang chiều đi
          const e1 = edges[i], e2 = edges[j];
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

    // Tổng hợp phạt hình học
    const oscillations = geom.outboundBacktracks + geom.returnTowardApex + geom.extraSpikes;
    const revisits = geom.returnRevisits;
    cost += geom.outboundBacktracks * 65 + geom.returnTowardApex * 75 + geom.extraSpikes * 60 + geom.returnRevisits * 65;
    if (geom.branchUsed) cost += 6; // ưu tiên nhẹ đường thẳng không rẽ nếu 2 phương án ngang nhau

    t = up15(t + back);
    const over = Math.max(0, t - 1380);
    const badAll = [...new Set([...geom.badStopSeqIdxs, ...badSkipSet])];
    const grade = (geom.outboundBacktracks > 0 || geom.returnTowardApex > 0 || geom.extraSpikes > 0 || geom.returnRevisits > 0 || skipLoopbacks > 0 || crossings > 0 || backtracks > 1)
      ? 'zigzag'
      : (geom.branchUsed || backtracks === 1) ? 'branch' : 'clean';

    return {
      sched, back, end: t,
      cost: cost + wait * 0.08 + bad * 75 + softBad * 4 + over * 15,
      bad, over, crossings, backtracks,
      oscillations,
      revisits,
      skipLoopbacks,
      outboundBacktracks: geom.outboundBacktracks,
      returnTowardApex: geom.returnTowardApex,
      extraSpikes: geom.extraSpikes,
      branchUsed: geom.branchUsed,
      apexSeqIdx: geom.apexIdx,
      angularSpan: Math.round(geom.angularSpan),
      badStopSeqIdxs: badAll,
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
    if (!n) {
      return {
        sched: [], back: 0, end: startT, cost: 0, bad: 0, order: [], startT,
        grade: 'clean', crossings: 0, backtracks: 0, oscillations: 0, revisits: 0,
        skipLoopbacks: 0, outboundBacktracks: 0, returnTowardApex: 0, extraSpikes: 0,
        branchUsed: false, apexSeqIdx: -1, angularSpan: 0, badStopSeqIdxs: [], totalDistKm: 0
      };
    }
    let best = null;
    if (n <= 9) {
      permute(n, ord => {
        const r = simulate(ord, stops, M, endIdx, startT, pts);
        if (!best || r.cost < best.cost) best = {...r, order: ord.slice()};
      });
    } else {
      // Khởi tạo theo khung giờ mở cửa + điểm gần nhất, sau đó tinh chỉnh bằng 2-opt & relocate
      const left = new Set(stops.map((_, i) => i)), ord = []; let cur = 0;
      while (left.size) {
        let b = null;
        for (const i of left) if (b == null || M.dist[cur][i + 1] < M.dist[cur][b + 1]) b = i;
        ord.push(b); left.delete(b); cur = b + 1;
      }
      best = { ...simulate(ord, stops, M, endIdx, startT, pts), order: ord.slice() };
      let curOrd = ord.slice();
      for (let pass = 0; pass < 4; pass++) {
        let improved = false;
        // 2-opt reversal
        for (let i = 0; i < n - 1; i++) {
          for (let j = i + 1; j < n; j++) {
            const cand = curOrd.slice(0, i).concat(curOrd.slice(i, j + 1).reverse(), curOrd.slice(j + 1));
            const r = simulate(cand, stops, M, endIdx, startT, pts);
            if (r.cost + 0.01 < best.cost) {
              best = { ...r, order: cand };
              curOrd = cand;
              improved = true;
            }
          }
        }
        // Single-stop relocate
        for (let i = 0; i < n; i++) {
          const item = curOrd[i];
          const without = curOrd.slice(0, i).concat(curOrd.slice(i + 1));
          for (let j = 0; j < n; j++) {
            if (j === i) continue;
            const cand = without.slice(0, j).concat([item], without.slice(j));
            const r = simulate(cand, stops, M, endIdx, startT, pts);
            if (r.cost + 0.01 < best.cost) {
              best = { ...r, order: cand };
              curOrd = cand;
              improved = true;
            }
          }
        }
        if (!improved) break;
      }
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

  // Sắp xếp nối tiếp điểm gần nhau trong cùng buổi (từ điểm neo trước đó, không nhảy cóc rồi vòng lại)
  function chainByProximity(anchor, items, getPt) {
    if (!items || items.length <= 1) return (items || []).slice();
    const left = items.slice();
    const out = [];
    let cur = anchor;
    while (left.length) {
      let bi = 0, bd = Infinity;
      for (let i = 0; i < left.length; i++) {
        const pt = getPt(left[i]);
        const d = (cur && pt) ? hav(cur, pt) : 0;
        if (d < bd) { bd = d; bi = i; }
      }
      const pick = left.splice(bi, 1)[0];
      out.push(pick);
      cur = getPt(pick) || cur;
    }
    return out;
  }

  window.Route = {
    FACTOR, STAY, WIN, WLABEL,
    parseOpenWindow, segmentsCross, insertionDetourKm, corridorCheck, bridgeFit, canVisitBefore,
    chainByProximity, angularSpanDeg, roundTravel, fmtDur, fmtTime, matrix, leg, solve, hav, bearing
  };
})();
