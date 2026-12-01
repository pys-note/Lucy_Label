/* 루시라벨 (Lucy Label) — A4 배치 엔진
 * 길로틴(일자 재단) 가능한 선반(shelf) 배치를 여러 조합(회전·방향·정렬)으로 시도해
 * ① 장당 세트 수 최대 ② 재단선 최소 ③ 묶음 크기 최소 순으로 고릅니다. */
window.FLS = window.FLS || {};
(function (F) {
  'use strict';
  const PAGE_W = 210, PAGE_H = 297, EPS = 1e-6;
  F.PAGE_W = PAGE_W; F.PAGE_H = PAGE_H;

  /* 선반 + 세로 적층 배치 (가로줄 우선) */
  function packShelf(pieces, AW, AH, gap) {
    const shelves = []; let usedH = 0; const out = [];
    for (const p of pieces) {
      if (p.w > AW + EPS || p.h > AH + EPS) return null;
      let done = false;
      for (const s of shelves) {
        if (p.h > s.h + EPS) continue;
        for (const c of s.cols) {
          if (p.w <= c.w + EPS) {
            const ny = c.used + gap;
            if (ny + p.h <= s.h + EPS) { out.push(Object.assign({}, p, { x: c.x, y: s.y + ny })); c.used = ny + p.h; done = true; break; }
          }
        }
        if (done) break;
        const nx = s.x + gap;
        if (nx + p.w <= AW + EPS) {
          s.cols.push({ x: nx, w: p.w, used: p.h });
          out.push(Object.assign({}, p, { x: nx, y: s.y }));
          s.x = nx + p.w; done = true; break;
        }
      }
      if (!done) {
        const ny = shelves.length ? usedH + gap : 0;
        if (ny + p.h > AH + EPS) return null;
        shelves.push({ y: ny, h: p.h, x: p.w, cols: [{ x: 0, w: p.w, used: p.h }] });
        out.push(Object.assign({}, p, { x: 0, y: ny }));
        usedH = ny + p.h;
      }
    }
    return out;
  }

  const SORTS = {
    h: (a, b) => (b.h - a.h) || (b.w - a.w) || (a.ko - b.ko) || (a.i - b.i),
    w: (a, b) => (b.w - a.w) || (b.h - a.h) || (a.ko - b.ko) || (a.i - b.i),
    area: (a, b) => (b.w * b.h - a.w * a.h) || (b.h - a.h) || (a.ko - b.ko) || (a.i - b.i)
  };

  function tryPack(cfg, k, dims, kinds, AW, AH, gap) {
    const pieces = [];
    for (let i = 0; i < k; i++) {
      kinds.forEach((kind, ko) => {
        const d = dims[kind]; const rot = cfg.rot[ko];
        let w = rot ? d.h : d.w, h = rot ? d.w : d.h;
        if (cfg.dir === 'cols') { const t = w; w = h; h = t; }
        pieces.push({ kind, ko, i, rot, w, h });
      });
    }
    pieces.sort(SORTS[cfg.sort]);
    const res = cfg.dir === 'cols' ? packShelf(pieces, AH, AW, gap) : packShelf(pieces, AW, AH, gap);
    if (!res) return null;
    if (cfg.dir === 'cols') res.forEach(p => { let t = p.x; p.x = p.y; p.y = t; t = p.w; p.w = p.h; p.h = t; });
    return res;
  }

  function stats(pl) {
    const r = v => Math.round(v * 20) / 20;
    const xs = new Set(), ys = new Set(); let bw = 0, bh = 0, rots = 0;
    pl.forEach(p => { xs.add(r(p.x)); xs.add(r(p.x + p.w)); ys.add(r(p.y)); ys.add(r(p.y + p.h)); bw = Math.max(bw, p.x + p.w); bh = Math.max(bh, p.y + p.h); if (p.rot) rots++; });
    return { cuts: xs.size + ys.size, xs: [...xs].sort((a, b) => a - b), ys: [...ys].sort((a, b) => a - b), bw, bh, area: bw * bh, rots };
  }

  function better(a, b) { // a가 b보다 나은가
    if (!b) return true;
    if (a.st.cuts !== b.st.cuts) return a.st.cuts < b.st.cuts;
    if (Math.abs(a.st.area - b.st.area) > 1) return a.st.area < b.st.area;
    return a.st.rots < b.st.rots;
  }

  /* 읽기 순서(위→아래, 왼→오)로 세트 번호 매기기 */
  function assignLocal(pl) {
    const byKind = {};
    pl.forEach(p => (byKind[p.kind] = byKind[p.kind] || []).push(p));
    Object.values(byKind).forEach(arr => {
      arr.sort((a, b) => (Math.round(a.y * 10) - Math.round(b.y * 10)) || (a.x - b.x));
      arr.forEach((p, idx) => { p.local = idx; });
    });
    return pl;
  }

  F.computeLayout = function (sections, L, n) {
    const kinds = F.KINDS.filter(k => sections[k] && sections[k].enabled);
    if (!kinds.length) return { error: '표시할 라벨 구역이 없어요. [규격·배치]에서 구역을 하나 이상 켜 주세요.' };
    const margin = Math.max(0, +L.margin || 0), gap = Math.max(0, +L.gap || 0);
    const AW = PAGE_W - margin * 2, AH = PAGE_H - margin * 2;
    const dims = {};
    for (const k of kinds) {
      const w = +sections[k].w, h = +sections[k].h;
      if (!(w > 0 && h > 0)) return { error: `「${sections[k].name}」 크기를 확인해 주세요.` };
      dims[k] = { w, h };
    }
    // 조합 생성
    let combos = [[]];
    kinds.forEach(k => {
      const opts = (L.allowRotate && dims[k].w !== dims[k].h) ? [false, true] : [false];
      const nc = []; combos.forEach(c => opts.forEach(o => nc.push(c.concat(o)))); combos = nc;
    });
    const dirs = L.flow === 'rows' ? ['rows'] : L.flow === 'cols' ? ['cols'] : ['rows', 'cols'];
    const cfgs = [];
    combos.forEach(rot => dirs.forEach(dir => Object.keys(SORTS).forEach(sort => cfgs.push({ rot, dir, sort }))));

    const setArea = kinds.reduce((s, k) => s + dims[k].w * dims[k].h, 0);
    const hardCap = Math.max(1, Math.floor((AW * AH) / setArea) + 1);

    // 장당 최대 세트 수
    let K = 0, bestK = null;
    for (const cfg of cfgs) {
      let k = 0, last = null;
      while (k < hardCap) { const pl = tryPack(cfg, k + 1, dims, kinds, AW, AH, gap); if (!pl) break; k++; last = pl; }
      if (!k) continue;
      const cand = { cfg, pl: last, st: stats(last), k };
      if (k > K) { K = k; bestK = cand; } else if (k === K && better(cand, bestK)) bestK = cand;
    }
    if (!K) return { error: '라벨이 용지(여백 제외) 보다 커요. 크기나 여백을 줄여 주세요.' };

    const total = Math.max(0, n);
    function bestFor(cnt) {
      let best = null;
      for (const cfg of cfgs) {
        const pl = tryPack(cfg, cnt, dims, kinds, AW, AH, gap); if (!pl) continue;
        const cand = { cfg, pl, st: stats(pl), k: cnt };
        if (better(cand, best)) best = cand;
      }
      return best;
    }
    function place(cand, setOffset, count) {
      assignLocal(cand.pl);
      const ox = margin + (L.center ? (AW - cand.st.bw) / 2 : 0);
      const oy = margin + (L.center ? (AH - cand.st.bh) / 2 : 0);
      return {
        slots: cand.pl.map(p => ({
          kind: p.kind, rot: p.rot, x: p.x + ox, y: p.y + oy, w: p.w, h: p.h,
          setIndex: p.local < count ? setOffset + p.local : -1
        })),
        xs: cand.st.xs.map(v => v + ox), ys: cand.st.ys.map(v => v + oy),
        bbox: { x: ox, y: oy, w: cand.st.bw, h: cand.st.bh }
      };
    }

    const pages = [];
    if (total <= K) {
      const cand = total > 0 ? (bestFor(total) || bestK) : bestK;
      pages.push(place(cand, 0, total));
    } else {
      const full = Math.floor(total / K), rem = total - full * K;
      for (let p = 0; p < full; p++) pages.push(place(bestK, p * K, K));
      if (rem) {
        if (L.sameAll) pages.push(place(bestK, full * K, rem));
        else pages.push(place(bestFor(rem) || bestK, full * K, rem));
      }
    }
    return { perPage: K, pages, kinds, cuts: bestK.st.cuts, margin };
  };
})(window.FLS);
