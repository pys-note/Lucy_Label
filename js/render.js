/* 루시라벨 (Lucy Label) — 라벨 렌더러 + 글자 맞춤 */
window.FLS = window.FLS || {};
(function (F) {
  'use strict';

  F.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 라벨 형태: wide(가로 기본형) / strip(가로 한줄형) / vert(세로쓰기) */
  F.shapeOf = function (sec) {
    const w = +sec.w, h = +sec.h, o = sec.orient || 'auto';
    if (o === 'wide' || o === 'strip' || o === 'vert') return o;
    if (h >= w * 1.6) return 'vert';
    return (h < 32 || w / h >= 3.6) ? 'strip' : 'wide';
  };
  F.unitOf = function (sec, shape) {
    const w = +sec.w, h = +sec.h;
    if (shape === 'vert') return Math.min(w, h * 0.3);
    if (shape === 'strip') return Math.min(h, w * 0.4);
    return Math.min(h, w * 0.45);
  };

  function tplOf(id) { return F.TEMPLATES.find(t => t.id === id) || F.TEMPLATES[0]; }

  F.designStyle = function (design, setColor) {
    const c = design.colors || tplOf(design.template).colors;
    let s = `--main:${setColor || c.main};--accent:${c.accent};--paper:${c.paper};--ink:${c.ink};`;
    s += `--ts:${(+design.titleScale || 100) / 100};--bs:${(+design.bodyScale || 100) / 100};`;
    if (design.fontTitle) s += `--uft:${design.fontTitle};`;
    if (design.fontBody) s += `--ufb:${design.fontBody};`;
    if (design.titleWeight) s += `--utw:${design.titleWeight};`;
    return s;
  };

  /* 라벨 DOM 생성 */
  F.buildLabel = function (set, sec, design, captions) {
    const shape = F.shapeOf(sec), u = F.unitOf(sec, shape);
    const fl = sec.fields || {};
    const val = k => (fl[k] && set[k] != null && String(set[k]).trim() !== '') ? String(set[k]).replace(/\s+$/, '') : '';
    const cap = k => F.esc((captions && captions[k]) || F.DEFAULT_CAPTIONS[k]);
    const field = (k, extra) => {
      const v = val(k); if (!v) return '';
      return `<div class="f f-${k}"><i class="cap">${cap(k)}</i><span class="v fit${extra || ''}">${F.esc(v)}</span></div>`;
    };
    const has = {}; F.FIELDS.forEach(f => { has[f.key] = !!val(f.key); });
    const head = field('cat') + field('no');
    const body = field('title', ' fit-title') + field('sub');
    const foot = field('company') + field('year') + field('dept') + field('note');

    const el = document.createElement('div');
    const cls = ['lbl', 't-' + (design.template || 'classic'), 's-' + shape];
    Object.keys(has).forEach(k => { if (has[k]) cls.push('has-' + k); });
    if (head) cls.push('has-head'); if (foot) cls.push('has-foot');
    el.className = cls.join(' ');
    el.setAttribute('style', `width:${sec.w}mm;height:${sec.h}mm;--w:${sec.w}mm;--h:${sec.h}mm;--u:${u.toFixed(3)}mm;` + F.designStyle(design, set.color));
    el.dataset.no = val('no'); el.dataset.cat = val('cat');
    el.innerHTML =
      '<div class="lb-deco"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i><i class="d5"></i><i class="d6"></i></div>' +
      '<div class="lb-in">' +
      (head ? `<div class="lb-head">${head}</div>` : '') +
      (body ? `<div class="lb-body" data-cap="${cap('title')}">${body}</div>` : '') +
      (foot ? `<div class="lb-foot fit-row">${foot}</div>` : '') +
      '</div>';
    return el;
  };

  /* ---- 글자 자동 맞춤 ---- */
  /* 줄 상자 기준으로 넘침 판정 (글리프 잉크 넘침은 무시) */
  function over(el) {
    const f = el.parentElement;
    if (el.__vert === undefined) el.__vert = getComputedStyle(el).writingMode.indexOf('vertical') === 0;
    if (el.__padV === undefined) {
      const cs = getComputedStyle(f);
      el.__padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      el.__padH = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    }
    if (el.__vert) return el.scrollHeight > el.clientHeight + 0.8 || el.offsetWidth > f.clientWidth - el.__padH + 0.8;
    return el.scrollWidth > el.clientWidth + 0.8 || el.offsetHeight > f.clientHeight - el.__padV + 0.8;
  }
  function fitOne(el, base) {
    el.style.fontSize = base + 'px';
    if (!over(el)) { el.style.fontSize = ''; return base; }
    let lo = base * 0.12, hi = base;
    for (let i = 0; i < 11; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + 'px'; if (over(el)) hi = mid; else lo = mid; }
    el.style.fontSize = lo + 'px';
    return lo;
  }
  function fitTitle(el) {
    el.style.fontSize = ''; el.classList.remove('wrap');
    const base = parseFloat(getComputedStyle(el).fontSize);
    const s1 = fitOne(el, base);
    if (s1 < base * 0.68) {
      el.classList.add('wrap');
      const s2 = fitOne(el, base);
      if (s2 < s1 * 1.12) { el.classList.remove('wrap'); el.style.fontSize = s1 + 'px'; return s1; }
      return s2;
    }
    return s1;
  }
  F.fitLabel = function (lbl) {
    const els = lbl.querySelectorAll('.fit');
    els.forEach(el => { el.style.fontSize = ''; el.classList.remove('wrap'); });
    els.forEach(el => {
      if (!el.clientWidth && !el.clientHeight) return;
      if (el.classList.contains('fit-title')) fitTitle(el);
      else fitOne(el, parseFloat(getComputedStyle(el).fontSize));
    });
    /* 한줄형: 분류·번호가 제목보다 커 보이지 않게 맞춘 뒤 제목을 다시 키움 */
    const tv = lbl.classList.contains('s-strip') && lbl.querySelector('.f-title .v');
    if (tv) {
      for (let pass = 0; pass < 2; pass++) {
        const ts = parseFloat(getComputedStyle(tv).fontSize);
        lbl.querySelectorAll('.f-cat .v,.f-no .v').forEach(v => {
          if (parseFloat(getComputedStyle(v).fontSize) > ts * 0.78) v.style.fontSize = (ts * 0.78) + 'px';
        });
        fitTitle(tv);
      }
    }
    /* 하단 정보줄은 항목끼리 같이 줄어들도록 줄 단위로 맞춤 */
    lbl.querySelectorAll('.fit-row').forEach(row => {
      row.style.fontSize = '';
      if (getComputedStyle(row).flexDirection !== 'row') return;
      const base = parseFloat(getComputedStyle(row).fontSize);
      const o = () => row.scrollWidth > row.clientWidth + 0.8;
      if (!o()) return;
      let lo = base * 0.3, hi = base;
      for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; row.style.fontSize = mid + 'px'; if (o()) hi = mid; else lo = mid; }
      row.style.fontSize = lo + 'px';
    });
  };
})(window.FLS);
