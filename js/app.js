/* 루시라벨 (Lucy Label) — 앱 로직 (UTF-8) */
(function () {
  'use strict';
  const F = window.FLS;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = F.esc;
  const clone = o => JSON.parse(JSON.stringify(o));
  const uid = () => 's' + Math.random().toString(36).slice(2, 10);
  const LS = { proj: 'fls.project.v1', presets: 'fls.sizePresets.v1', fonts: 'fls.localFonts.v1', custom: 'fls.customFonts.v1', ui: 'fls.ui.v1', tip: 'fls.printTip.v1' };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('브라우저 저장 공간이 부족해요. [파일]에서 파일로 저장해 두세요.'); } };

  /* ================= 상태 ================= */
  const profileById = id => F.PROFILES.find(p => p.id === id) || F.PROFILES[0];
  function blankSet(o) {
    const s = Object.assign({ id: uid(), cat: '', title: '', sub: '', year: '', dept: '', no: '', note: '', company: '', color: null, titles: {} }, o || {});
    s.titles = Object.assign({}, s.titles || {});
    return s;
  }
  /* 조각별 제목: 비어 있으면 공통 제목 */
  const titleFor = (set, kind) => (set.titles && set.titles[kind] && String(set.titles[kind]).trim()) ? set.titles[kind] : set.title;
  const pieceCount = s => s.titles ? Object.keys(s.titles).filter(k => s.titles[k] && String(s.titles[k]).trim() && F.KINDS.includes(k)).length : 0;
  function defaultProject() {
    const t = F.TEMPLATES.find(x => x.id === 'lucid') || F.TEMPLATES[0];
    return {
      v: 1, profile: 'hard', profSecs: {},
      sets: F.SAMPLE_SETS.map(s => blankSet(s)),
      sections: clone(profileById('hard').sections),
      design: { template: t.id, colors: clone(t.colors), fontTitle: '', fontBody: '', titleWeight: '', titleScale: 100, bodyScale: 100, keepColors: false },
      layout: { margin: 5, gap: 0, flow: 'auto', allowRotate: true, sameAll: true, center: true, crop: true, guides: false, calibX: 100, calibY: 100 },
      captions: clone(F.DEFAULT_CAPTIONS)
    };
  }
  function normalize(p) {
    const d = defaultProject();
    if (!p || typeof p !== 'object') return d;
    const out = Object.assign({}, d, p);
    out.design = Object.assign({}, d.design, p.design || {});
    out.design.colors = Object.assign({}, d.design.colors, (p.design && p.design.colors) || {});
    out.layout = Object.assign({}, d.layout, p.layout || {});
    out.captions = Object.assign({}, d.captions, p.captions || {});
    out.profSecs = p.profSecs || {};
    if (!F.PROFILES.some(x => x.id === out.profile)) out.profile = 'hard';
    const base = profileById(out.profile).sections;
    out.sections = {};
    F.KINDS.forEach(k => {
      const s = (p.sections && p.sections[k]) || {};
      out.sections[k] = Object.assign(clone(base[k]), s, { fields: Object.assign({}, base[k].fields, s.fields || {}) });
    });
    out.sets = Array.isArray(p.sets) && p.sets.length ? p.sets.map(s => blankSet(Object.assign({}, s, { id: s.id || uid() }))) : d.sets;
    return out;
  }

  let P = normalize(lsGet(LS.proj, null));
  const firstRun = !lsGet(LS.ui, null);
  const UI = Object.assign({ tab: 'sets', zoom: 0.7 }, lsGet(LS.ui, {}));
  UI.sel = new Set(); UI.active = null; UI.clip = null; UI.anchor = null; UI.tplCat = UI.tplCat || 'all';

  /* ================= 기록(실행취소) ================= */
  const H = { stack: [], idx: -1 };
  const snap = () => JSON.stringify({ profile: P.profile, profSecs: P.profSecs, sets: P.sets, sections: P.sections, design: P.design, layout: P.layout, captions: P.captions });
  function commit() {
    clearTimeout(H.t);
    const s = snap();
    if (H.stack[H.idx] === s) return;
    H.stack = H.stack.slice(0, H.idx + 1); H.stack.push(s);
    if (H.stack.length > 150) H.stack.shift();
    H.idx = H.stack.length - 1;
    lsSet(LS.proj, JSON.parse(s));
    updUndo();
  }
  function commitSoon() { clearTimeout(H.t); H.t = setTimeout(commit, 450); }
  function restore(s) {
    P = normalize(JSON.parse(s));
    if (UI.active && !P.sets.some(x => x.id === UI.active)) UI.active = null;
    UI.sel = new Set([...UI.sel].filter(id => P.sets.some(x => x.id === id)));
    lsSet(LS.proj, JSON.parse(s));
    refreshAll(); updUndo();
  }
  function undo() { clearTimeout(H.t); if (H.stack[H.idx] !== snap()) commit(); if (H.idx > 0) { H.idx--; restore(H.stack[H.idx]); } }
  function redo() { if (H.idx < H.stack.length - 1) { H.idx++; restore(H.stack[H.idx]); } }
  $('#undoBtn').onclick = () => undo();
  $('#redoBtn').onclick = () => redo();
  function updUndo() { $('#undoBtn').disabled = H.idx <= 0; $('#redoBtn').disabled = H.idx >= H.stack.length - 1; }

  /* ================= 토스트 / 모달 ================= */
  function toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms || 2200);
  }
  function modal(html, onReady) {
    const m = $('#modal'); $('#modalBox').innerHTML = html; m.hidden = false;
    const close = () => { m.hidden = true; };
    $$('[data-close]', m).forEach(b => b.onclick = close);
    m.onclick = e => { if (e.target === m) close(); };
    if (onReady) onReady(close);
    return close;
  }

  /* ================= 배치 계산 (메모) ================= */
  let layMemo = { key: '', val: null };
  function getLayout() {
    const key = JSON.stringify([F.KINDS.map(k => { const s = P.sections[k]; return [s.enabled, +s.w, +s.h]; }), P.layout.margin, P.layout.gap, P.layout.flow, P.layout.allowRotate, P.layout.sameAll, P.layout.center, P.sets.length]);
    if (layMemo.key !== key) layMemo = { key, val: F.computeLayout(P.sections, P.layout, P.sets.length) };
    return layMemo.val;
  }

  /* ================= 미리보기 렌더 ================= */
  let cache = new Map();
  let rq = 0;
  function scheduleRender() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; renderPages(); }); }
  function labelKey(set, kind, dk) {
    return JSON.stringify([set.cat, titleFor(set, kind), set.sub, set.year, set.dept, set.no, set.note, set.company, set.color, kind, P.sections[kind]]) + dk;
  }
  function renderPages() {
    const lay = getLayout();
    const host = $('#pages');
    if (lay.error) {
      host.innerHTML = `<div class="page"><div class="page-msg">${esc(lay.error)}</div></div>`;
      updateInfo(lay); updateScaler(); return;
    }
    const dk = JSON.stringify([P.design, P.captions]);
    const old = cache; cache = new Map(); const fresh = [];
    const take = k => { const a = old.get(k); return a && a.length ? a.pop() : null; };
    const put = (k, n) => { const a = cache.get(k) || []; a.push(n); cache.set(k, a); };
    const frag = document.createDocumentFragment();
    const cx = (+P.layout.calibX || 100) / 100, cy = (+P.layout.calibY || 100) / 100;

    lay.pages.forEach((pg, pi) => {
      const page = document.createElement('div'); page.className = 'page'; page.dataset.no = `${pi + 1} / ${lay.pages.length}`;
      const sheet = document.createElement('div'); sheet.className = 'sheet';
      if (cx !== 1 || cy !== 1) sheet.style.transform = `scale(${cx},${cy})`;
      pg.slots.forEach(sl => {
        const slot = document.createElement('div'); slot.className = 'slot';
        slot.style.cssText = `left:${sl.x}mm;top:${sl.y}mm;width:${sl.w}mm;height:${sl.h}mm`;
        const set = sl.setIndex >= 0 ? P.sets[sl.setIndex] : null;
        if (!set) { slot.classList.add('empty'); sheet.appendChild(slot); return; }
        slot.dataset.id = set.id; slot.dataset.kind = sl.kind;
        if (set.id === UI.active) slot.classList.add('act');
        const key = labelKey(set, sl.kind, dk);
        let node = take(key);
        if (!node) {
          const eff = titleFor(set, sl.kind) === set.title ? set : Object.assign({}, set, { title: titleFor(set, sl.kind) });
          node = F.buildLabel(eff, P.sections[sl.kind], P.design, P.captions); fresh.push(node);
        }
        put(key, node);
        if (sl.rot) { node.style.left = sl.w + 'mm'; node.style.top = '0'; node.style.transformOrigin = '0 0'; node.style.transform = 'rotate(90deg)'; }
        else { node.style.left = '0'; node.style.top = '0'; node.style.transform = ''; }
        slot.appendChild(node); sheet.appendChild(slot);
      });
      sheet.appendChild(marksSVG(pg));
      page.appendChild(sheet); frag.appendChild(page);
    });
    host.replaceChildren(frag);
    fresh.forEach(F.fitLabel);
    updateInfo(lay); updateScaler();
  }
  function marksSVG(pg) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'marks'); svg.setAttribute('viewBox', '0 0 210 297');
    let d = '', g = '';
    if (P.layout.crop) {
      const b = pg.bbox, off = 1.2, L = 4.5;
      const top = b.y - off, bot = b.y + b.h + off, lef = b.x - off, rig = b.x + b.w + off;
      const up = Math.min(L, top - 0.3), dn = Math.min(L, 297 - bot - 0.3), lf = Math.min(L, lef - 0.3), rt = Math.min(L, 210 - rig - 0.3);
      pg.xs.forEach(x => { if (up > 1) d += `M${x} ${top - up}V${top}`; if (dn > 1) d += `M${x} ${bot}V${bot + dn}`; });
      pg.ys.forEach(y => { if (lf > 1) d += `M${lef - lf} ${y}H${lef}`; if (rt > 1) d += `M${rig} ${y}H${rig + rt}`; });
    }
    if (P.layout.guides) pg.slots.forEach(s => { g += `M${s.x} ${s.y}h${s.w}v${s.h}h${-s.w}Z`; });
    svg.innerHTML = (d ? `<path d="${d}" stroke="#000" stroke-width=".15" fill="none"/>` : '') +
      (g ? `<path d="${g}" stroke="#8a8a8a" stroke-width=".12" stroke-dasharray="1 .8" fill="none"/>` : '');
    return svg;
  }
  function refitAll() { $$('#pages .lbl, #tplGrid .lbl').forEach(F.fitLabel); }
  function updateScaler() {
    const pages = $('#pages'), sc = $('#scaler');
    pages.style.transform = `scale(${UI.zoom})`;
    sc.style.width = pages.offsetWidth * UI.zoom + 'px';
    sc.style.height = pages.offsetHeight * UI.zoom + 'px';
    $('#zoomVal').textContent = Math.round(UI.zoom * 100) + '%';
  }
  function updateInfo(lay) {
    const n = P.sets.length;
    if (lay.error) { $('#info').innerHTML = '배치 불가'; $('#capHint').textContent = lay.error; $('#layoutStat').textContent = lay.error; return; }
    const pages = lay.pages.length;
    $('#info').innerHTML = `<span class="pill"><i class="spark"></i>${esc(profileById(P.profile).name)}</span>세트 <b>${n}</b>개 · A4 <b>${pages}</b>장 · 장당 최대 <b>${lay.perPage}</b>세트`;
    const rest = pages * lay.perPage - n;
    $('#capHint').textContent = `A4 한 장에 최대 ${lay.perPage}세트 들어가요.` + (n > lay.perPage && rest > 0 && P.layout.sameAll ? ` 마지막 장에 ${rest}칸 남아요.` : '');
    $('#layoutStat').innerHTML = `장당 최대 <b>${lay.perPage}</b>세트 · 총 <b>${pages}</b>장<br>재단선 ${lay.cuts}줄 기준 배치 · ${P.layout.sameAll ? '모든 장 동일 배치' : '마지막 장 별도 배치'}`;
    $('#cntInput').value = n;
  }

  /* ================= 용품 프로필 바 ================= */
  const ICONS = {
    binder: '<svg viewBox="0 0 26 22"><rect x="5" y="2" width="16" height="18" rx="1.5"/><path d="M5 2v18M8 6h9M8 9h6"/><rect x="9.5" y="12" width="7" height="4" rx=".6"/></svg>',
    clear: '<svg viewBox="0 0 26 22"><rect x="6" y="2" width="15" height="18" rx="1.5"/><path d="M6 2h-1.5v18H6M9 6h9M9 9h9M9 12h6" /><path d="M4.5 4v14" stroke-dasharray="1.5 1.2"/></svg>',
    paper: '<svg viewBox="0 0 26 22"><path d="M5 3h13l3 3v14H5z"/><path d="M8 3v17"/><circle cx="8" cy="8" r="1.2"/><circle cx="8" cy="15" r="1.2"/><rect x="11" y="7" width="7" height="3" rx=".6"/><path d="M11 13h6M11 16h4"/></svg>',
    lholder: '<svg viewBox="0 0 26 22"><path d="M6 2h14v18H6z"/><path d="M6 20 20 6" stroke-dasharray="2 1.5"/><rect x="8" y="3.5" width="10" height="3" rx=".6"/></svg>'
  };
  function renderProfiles() {
    const bar = $('#profileBar');
    bar.innerHTML = F.PROFILES.map(p => {
      const mod = P.profile === p.id && JSON.stringify(P.sections) !== JSON.stringify(p.sections);
      return `<button class="prof${P.profile === p.id ? ' on' : ''}${mod ? ' custom-flag' : ''}" data-prof="${p.id}" title="${esc(p.desc)}">${ICONS[p.icon] || ''}<b>${esc(p.short || p.name)}</b></button>`;
    }).join('');
  }
  $('#profileBar').addEventListener('click', e => {
    const b = e.target.closest('[data-prof]'); if (!b || b.dataset.prof === P.profile) return;
    P.profSecs[P.profile] = clone(P.sections);
    P.profile = b.dataset.prof;
    P.sections = P.profSecs[P.profile] ? normalize({ profile: P.profile, sections: P.profSecs[P.profile] }).sections : clone(profileById(P.profile).sections);
    secChanged(true); renderPresets(); commit();
    toast(`${profileById(P.profile).name} 규격으로 바꿨어요`);
  });

  /* ================= 세트 목록 ================= */
  const capOf = k => P.captions[k] || F.DEFAULT_CAPTIONS[k];
  function summary(s) {
    const pc = pieceCount(s);
    return `<span class="st">${s.cat ? `<em>${esc(s.cat)}</em>` : ''}${esc((s.title || '').replace(/\n/g, ' ') || '(제목 없음)')}</span>${pc ? `<i class="si-pc" title="조각별 제목 ${pc}개">조각별 ${pc}</i>` : ''}`;
  }
  function piecesHTML(s) {
    const kinds = F.KINDS.filter(k => P.sections[k] && P.sections[k].enabled);
    if (kinds.length < 2) return '';
    const pc = pieceCount(s);
    return `<details class="si-pieces full"${pc ? ' open' : ''}><summary>조각별 제목 <small>${pc ? `${pc}개 따로 지정` : '비우면 공통 제목'}</small></summary>` +
      kinds.map(k => `<label class="sp-row"><span class="sp-badge">${F.KINDS.indexOf(k) + 1}</span><span class="sp-name">${esc(P.sections[k].name)}</span><textarea data-t="${k}" rows="1" placeholder="${esc((s.title || '공통 제목').replace(/\n/g, ' '))}">${esc((s.titles && s.titles[k]) || '')}</textarea></label>`).join('') +
      `</details>`;
  }
  function setItemHTML(s, i) {
    const inp = (k, full) => {
      const f = F.FIELDS.find(x => x.key === k);
      const ctl = f.multiline
        ? `<textarea data-f="${k}" rows="2" placeholder="${esc(f.ph)}">${esc(s[k])}</textarea>`
        : `<input type="text" data-f="${k}" value="${esc(s[k])}" placeholder="${esc(f.ph)}">`;
      return `<label class="${full ? 'full' : ''}">${esc(capOf(k))}${ctl}</label>`;
    };
    return `<div class="set-item${UI.active === s.id ? ' open' : ''}${UI.sel.has(s.id) ? ' sel' : ''}" data-id="${s.id}">
      <div class="si-head">
        <input type="checkbox" class="si-chk"${UI.sel.has(s.id) ? ' checked' : ''} title="선택">
        <span class="si-num">${String(i + 1).padStart(2, '0')}</span>
        <span class="si-dot" style="background:${esc(s.color || P.design.colors.main)}"></span>
        <span class="si-title">${summary(s)}</span>
        <span class="si-tools">
          <button data-a="up" title="위로">▲</button><button data-a="down" title="아래로">▼</button>
          <button data-a="dup" title="복제">⧉</button><button data-a="del" title="삭제">✕</button>
        </span>
      </div>
      <div class="si-body">
        ${inp('cat')}${inp('no')}${inp('title', 1)}${piecesHTML(s)}${inp('sub', 1)}${inp('year')}${inp('dept')}${inp('note')}${inp('company')}
        <label class="si-color"><input type="checkbox" data-coloron${s.color ? ' checked' : ''}> 개별 메인 색 <input type="color" data-color-set value="${esc(s.color || P.design.colors.main)}"></label>
      </div></div>`;
  }
  function renderSetList() {
    $('#setList').innerHTML = P.sets.map(setItemHTML).join('');
    updSel();
  }
  function updSel() {
    const n = UI.sel.size;
    $('#selInfo').textContent = n ? `${n}개 선택됨` : '선택 없음 · 펼친 세트에 적용';
    $('#selAll').checked = n && n === P.sets.length;
    $('#selAll').indeterminate = n > 0 && n < P.sets.length;
  }
  const idxOf = id => P.sets.findIndex(s => s.id === id);
  function targets() {
    const ids = P.sets.filter(s => UI.sel.has(s.id)).map(s => s.id);
    if (ids.length) return ids;
    return UI.active && idxOf(UI.active) >= 0 ? [UI.active] : [];
  }
  function setActive(id, scroll) {
    UI.active = UI.active === id && !scroll ? null : id;
    $$('.set-item').forEach(el => el.classList.toggle('open', el.dataset.id === UI.active));
    $$('#pages .slot').forEach(el => el.classList.toggle('act', el.dataset.id === UI.active));
    updSel();
    if (scroll && UI.active) {
      const el = $(`.set-item[data-id="${UI.active}"]`);
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  const list = $('#setList');
  list.addEventListener('input', e => {
    const item = e.target.closest('.set-item'); if (!item) return;
    const s = P.sets[idxOf(item.dataset.id)]; if (!s) return;
    if (e.target.dataset.f) {
      s[e.target.dataset.f] = e.target.value;
      $('.si-title', item).innerHTML = summary(s);
      if (e.target.dataset.f === 'title') $$('[data-t]', item).forEach(t => { t.placeholder = (s.title || '공통 제목').replace(/\n/g, ' '); });
    } else if (e.target.dataset.t) {
      s.titles = s.titles || {};
      if (e.target.value.trim()) s.titles[e.target.dataset.t] = e.target.value; else delete s.titles[e.target.dataset.t];
      $('.si-title', item).innerHTML = summary(s);
      const pc = pieceCount(s), sm = $('.si-pieces summary small', item);
      if (sm) sm.textContent = pc ? `${pc}개 따로 지정` : '비우면 공통 제목';
    } else if (e.target.hasAttribute('data-color-set')) {
      s.color = e.target.value; $('[data-coloron]', item).checked = true;
      $('.si-dot', item).style.background = s.color;
    }
    scheduleRender(); commitSoon();
  });
  list.addEventListener('change', e => {
    const item = e.target.closest('.set-item'); if (!item) return;
    const id = item.dataset.id, s = P.sets[idxOf(id)];
    if (e.target.classList.contains('si-chk')) {
      if (e.shiftKey && UI.anchor) {
        const a = idxOf(UI.anchor), b = idxOf(id);
        P.sets.slice(Math.min(a, b), Math.max(a, b) + 1).forEach(x => UI.sel.add(x.id));
        renderSetList();
      } else {
        e.target.checked ? UI.sel.add(id) : UI.sel.delete(id);
        item.classList.toggle('sel', e.target.checked);
      }
      UI.anchor = id; updSel();
    } else if (e.target.hasAttribute('data-coloron')) {
      s.color = e.target.checked ? $('[data-color-set]', item).value : null;
      $('.si-dot', item).style.background = s.color || P.design.colors.main;
      scheduleRender(); commit();
    }
  });
  list.addEventListener('click', e => {
    const item = e.target.closest('.set-item'); if (!item) return;
    const id = item.dataset.id;
    const tool = e.target.closest('[data-a]');
    if (tool) {
      const i = idxOf(id), a = tool.dataset.a;
      if (a === 'up' && i > 0) { [P.sets[i - 1], P.sets[i]] = [P.sets[i], P.sets[i - 1]]; }
      else if (a === 'down' && i < P.sets.length - 1) { [P.sets[i + 1], P.sets[i]] = [P.sets[i], P.sets[i + 1]]; }
      else if (a === 'dup') { const c = blankSet(Object.assign({}, P.sets[i], { id: uid() })); P.sets.splice(i + 1, 0, c); }
      else if (a === 'del') { removeSets([id]); return; }
      structural(); return;
    }
    if (e.target.closest('.si-head') && !e.target.classList.contains('si-chk')) setActive(id);
  });
  $('#selAll').addEventListener('change', e => {
    UI.sel = e.target.checked ? new Set(P.sets.map(s => s.id)) : new Set();
    renderSetList();
  });

  function structural() { renderSetList(); scheduleRender(); commit(); }
  function incNo(no) {
    if (!no) return '';
    const m = String(no).match(/^(.*?)(\d+)(\D*)$/);
    if (!m) return no;
    const n = String(+m[2] + 1).padStart(m[2].length, '0');
    return m[1] + n + m[3];
  }
  function newSetFrom(base) {
    base = base || P.sets[P.sets.length - 1] || {};
    return blankSet({ cat: base.cat || '', title: '새 파일철', year: base.year || '', dept: base.dept || '', no: incNo(base.no), note: base.note || '', color: base.color || null });
  }
  function setCount(n) {
    n = Math.max(1, Math.min(999, Math.round(+n || 1)));
    if (n === P.sets.length) return;
    while (P.sets.length < n) P.sets.push(newSetFrom());
    if (P.sets.length > n) { const cut = P.sets.splice(n); cut.forEach(s => UI.sel.delete(s.id)); }
    structural();
  }
  function removeSets(ids) {
    if (!ids.length) { toast('삭제할 세트를 선택해 주세요'); return; }
    P.sets = P.sets.filter(s => !ids.includes(s.id));
    ids.forEach(id => UI.sel.delete(id));
    if (!P.sets.length) P.sets.push(blankSet({ title: '새 파일철' }));
    if (!P.sets.some(s => s.id === UI.active)) UI.active = null;
    structural(); toast(`${ids.length}개 세트를 삭제했어요 · Ctrl+Z로 되돌리기`);
  }
  const contentOf = s => { const o = {}; ['cat', 'title', 'sub', 'year', 'dept', 'no', 'note', 'company', 'color'].forEach(k => o[k] = s[k]); o.titles = Object.assign({}, s.titles || {}); return o; };

  async function copySets() {
    const ids = targets(); if (!ids.length) { toast('복사할 세트를 선택하거나 펼쳐 주세요'); return; }
    UI.clip = ids.map(id => contentOf(P.sets[idxOf(id)]));
    const txt = JSON.stringify({ __fls: 1, sets: UI.clip });
    try { await navigator.clipboard.writeText(txt); } catch (e) { /* 내부 클립보드 사용 */ }
    toast(`${ids.length}개 세트를 복사했어요`);
  }
  function pasteData(data, asNew) {
    if (!data || !data.length) { toast('붙여넣을 내용이 없어요. 먼저 복사해 주세요.'); return; }
    const ids = targets();
    if (!asNew && ids.length) {
      ids.forEach((id, i) => Object.assign(P.sets[idxOf(id)], clone(data[i % data.length])));
      toast(`${ids.length}개 세트에 덮어썼어요`);
    } else {
      const at = ids.length ? idxOf(ids[ids.length - 1]) + 1 : P.sets.length;
      const add = data.map(d => blankSet(clone(d)));
      P.sets.splice(at, 0, ...add);
      toast(`${add.length}개 세트를 추가했어요`);
    }
    structural();
  }
  function parseClip(t) {
    try { const o = JSON.parse(t); if (o && o.__fls && Array.isArray(o.sets)) return o.sets; } catch (e) { }
    return null;
  }
  async function pasteSets(asNew) {
    let data = null;
    try { data = parseClip(await navigator.clipboard.readText()); } catch (e) { }
    pasteData(data || UI.clip, asNew);
  }
  $('#setActions').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, ids = targets();
    if (act === 'add') {
      const at = ids.length ? idxOf(ids[ids.length - 1]) + 1 : P.sets.length;
      const s = newSetFrom(P.sets[at - 1]); P.sets.splice(at, 0, s); UI.active = s.id; structural(); setActive(s.id, true);
    } else if (act === 'dup') dupSets();
    else if (act === 'copy') copySets();
    else if (act === 'paste') pasteSets(false);
    else if (act === 'pasteNew') pasteSets(true);
    else if (act === 'del') removeSets(ids);
  });
  function dupSets() {
    const ids = targets(); if (!ids.length) { toast('복제할 세트를 선택하거나 펼쳐 주세요'); return; }
    [...ids].reverse().forEach(id => { const i = idxOf(id); P.sets.splice(i + 1, 0, blankSet(Object.assign(contentOf(P.sets[i])))); });
    structural(); toast(`${ids.length}개 세트를 복제했어요`);
  }

  $('#cntInput').addEventListener('change', e => setCount(e.target.value));
  $('#cntMinus').onclick = () => setCount(P.sets.length - 1);
  $('#cntPlus').onclick = () => setCount(P.sets.length + 1);
  $('#fillPage').onclick = () => {
    const lay = getLayout(); if (lay.error) return;
    const K = lay.perPage, n = P.sets.length;
    const target = Math.max(K, Math.ceil(n / K) * K);
    if (target === n) { toast('이미 꽉 찼어요'); return; }
    setCount(target); toast(`${target}세트로 채웠어요`);
  };

  /* ---- 일괄 적용 ---- */
  function renderBatch() {
    const kinds = F.KINDS.filter(k => P.sections[k] && P.sections[k].enabled);
    const pieceRows = kinds.length < 2 ? '' : kinds.map(k => `<input type="checkbox" data-bchk="title@${k}"><span class="bp">${esc(capOf('title'))}·${F.KINDS.indexOf(k) + 1}</span><input type="text" data-bval="title@${k}" placeholder="${esc(P.sections[k].name)} 제목 (비우면 공통)">`).join('');
    $('#batchFields').innerHTML = F.FIELDS.map(f => `<input type="checkbox" data-bchk="${f.key}"><span>${esc(capOf(f.key))}</span><input type="text" data-bval="${f.key}" placeholder="${esc(f.ph)}">` + (f.key === 'title' ? pieceRows : '')).join('') +
      `<input type="checkbox" data-bchk="color"><span>메인 색</span><span class="row" style="margin:0"><input type="color" data-bval="color" value="${esc(P.design.colors.main)}"><label class="chk" style="margin:0"><input type="checkbox" id="bColorClear"> 개별 색 해제</label></span>`;
  }
  $('#batchFields').addEventListener('input', e => {
    const k = e.target.dataset.bval; if (k) $(`[data-bchk="${k}"]`).checked = true;
  });
  $('#batchApply').onclick = () => {
    const tgt = $('input[name=bTarget]:checked').value;
    const ids = tgt === 'sel' ? P.sets.filter(s => UI.sel.has(s.id)).map(s => s.id) : P.sets.map(s => s.id);
    if (!ids.length) { toast('선택한 세트가 없어요'); return; }
    const keys = $$('[data-bchk]').filter(c => c.checked).map(c => c.dataset.bchk);
    if (!keys.length) { toast('적용할 항목을 체크해 주세요'); return; }
    const start = Math.round(+$('#bStart').value || 1);
    const tok = (v, n) => v.replace(/\{(n+)\}/g, (m, g) => String(n).padStart(g.length, '0'));
    ids.forEach((id, i) => {
      const s = P.sets[idxOf(id)];
      keys.forEach(k => {
        if (k === 'color') s.color = $('#bColorClear').checked ? null : $('[data-bval=color]').value;
        else if (k.includes('@')) {
          const kind = k.split('@')[1], v = tok($(`[data-bval="${k}"]`).value, start + i);
          s.titles = s.titles || {};
          if (v.trim()) s.titles[kind] = v; else delete s.titles[kind];
        }
        else s[k] = tok($(`[data-bval="${k}"]`).value, start + i);
      });
    });
    structural(); toast(`${ids.length}개 세트에 적용했어요`);
  };

  /* ---- 엑셀 붙여넣기 ---- */
  function parseTSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/\r\n?/g, '\n');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"' && cell === '') q = true;
      else if (c === '\t') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim() !== ''));
  }
  const TSV_ORDER = ['cat', 'title', 'sub', 'year', 'dept', 'no', 'note', 'company'];
  function renderTsvMap() {
    const rows = parseTSV($('#tsvInput').value);
    const cols = Math.min(12, rows.reduce((m, r) => Math.max(m, r.length), 0));
    const prev = $$('#tsvMap select').map(s => s.value);
    let html = '';
    for (let i = 0; i < cols; i++) {
      const def = prev[i] != null ? prev[i] : (cols === 1 ? 'title' : (TSV_ORDER[i] || ''));
      const pk = F.KINDS.filter(k => P.sections[k] && P.sections[k].enabled).map(k => 'title@' + k);
      const optName = k => !k ? '무시' : k.includes('@') ? `${capOf('title')}·${F.KINDS.indexOf(k.split('@')[1]) + 1} ${P.sections[k.split('@')[1]].name}` : capOf(k);
      html += `<label>${i + 1}열<select>${['', ...TSV_ORDER, ...(pk.length > 1 ? pk : [])].map(k => `<option value="${k}"${k === def ? ' selected' : ''}>${esc(optName(k))}</option>`).join('')}</select></label>`;
    }
    $('#tsvMap').innerHTML = cols ? html + `<span class="hint" style="align-self:flex-end;margin:0 0 4px">${rows.length}줄 감지</span>` : '';
  }
  $('#tsvInput').addEventListener('input', renderTsvMap);
  function importRows(rows, map, mode) {
    const data = rows.map(r => {
      const o = { titles: {} };
      map.forEach((k, i) => {
        if (!k) return; const v = (r[i] || '').trim();
        if (k.includes('@')) { if (v) o.titles[k.split('@')[1]] = v; } else o[k] = v;
      });
      return o;
    });
    if (!data.length) { toast('가져올 줄이 없어요'); return; }
    if (mode === 'replace') { P.sets = data.map(d => blankSet(d)); UI.sel.clear(); UI.active = null; }
    else if (mode === 'over') {
      const ids = targets(); let i0 = ids.length ? idxOf(ids[0]) : 0;
      data.forEach((d, j) => {
        const s = P.sets[i0 + j]; if (!s) { P.sets.push(blankSet(d)); return; }
        const { titles, ...rest } = d; Object.assign(s, rest);
        if (Object.keys(titles).length) s.titles = Object.assign({}, s.titles, titles);
      });
    } else P.sets.push(...data.map(d => blankSet(d)));
    structural(); toast(`${data.length}줄을 가져왔어요`);
  }
  $('#tsvApply').onclick = () => {
    let rows = parseTSV($('#tsvInput').value);
    if ($('#tsvHeader').checked) rows = rows.slice(1);
    const map = $$('#tsvMap select').map(s => s.value);
    importRows(rows, map, $('input[name=tsvMode]:checked').value);
  };

  /* ================= 디자인 ================= */
  const SAMPLE = { cat: '회계', title: '지출결의서', sub: '상반기', year: '2026', dept: '경영지원팀', no: '01', note: '5년', company: '주식회사 루시' };
  function renderTplCats() {
    const cnt = c => c === 'all' ? F.TEMPLATES.length : F.TEMPLATES.filter(t => t.cat === c).length;
    $('#tplCats').innerHTML = F.TPL_CATS.map(([id, name]) => `<button data-cat="${id}" class="${UI.tplCat === id ? 'on' : ''}">${id === 'sig' ? '✦ ' : ''}${esc(name)}<i>${cnt(id)}</i></button>`).join('');
  }
  $('#tplCats').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    UI.tplCat = b.dataset.cat; renderTemplates();
    lsSet(LS.ui, { tab: UI.tab, zoom: UI.zoom, tplCat: UI.tplCat });
  });
  function renderTemplates() {
    renderTplCats();
    const g = $('#tplGrid');
    const list = F.TEMPLATES.map((t, i) => [t, i]).filter(([t]) => UI.tplCat === 'all' || t.cat === UI.tplCat);
    g.innerHTML = list.map(([t, i]) => `<button class="tpl${P.design.template === t.id ? ' on' : ''}" data-tpl="${t.id}"><div class="tpl-prev"><div class="tp-in"></div></div><b>${String(i + 1).padStart(2, '0')} ${esc(t.name)}${i >= 40 ? '<span class="tag">NEW</span>' : ''}</b><small>${esc(t.desc)}</small></button>`).join('');
    const wide = { w: 120, h: 50, orient: 'wide', fields: { cat: 1, title: 1, sub: 1, year: 1, dept: 1, no: 1, note: 0, company: 1 } };
    const vert = { w: 20, h: 50, orient: 'vert', fields: { cat: 1, title: 1, sub: 0, year: 0, dept: 0, no: 1, note: 0 } };
    $$('.tpl', g).forEach(b => {
      const t = F.TEMPLATES.find(x => x.id === b.dataset.tpl);
      const d = Object.assign({}, P.design, { template: t.id, colors: P.design.keepColors ? P.design.colors : t.colors });
      const box = $('.tp-in', b);
      box.appendChild(F.buildLabel(SAMPLE, wide, d, P.captions));
      box.appendChild(F.buildLabel(SAMPLE, vert, d, P.captions));
    });
    requestAnimationFrame(() => {
      $$('.tpl', g).forEach(b => {
        const box = $('.tp-in', b), prev = $('.tpl-prev', b);
        if (!box.offsetWidth) return;
        const sc = Math.min(prev.clientWidth / box.offsetWidth, prev.clientHeight / box.offsetHeight);
        box.style.transform = `scale(${sc})`;
        $$('.lbl', box).forEach(F.fitLabel);
      });
    });
  }
  $('#tplGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-tpl]'); if (!b) return;
    const t = F.TEMPLATES.find(x => x.id === b.dataset.tpl);
    P.design.template = t.id;
    if (!P.design.keepColors) P.design.colors = clone(t.colors);
    $$('.tpl').forEach(x => x.classList.toggle('on', x === b));
    syncColors(); renderSetList(); scheduleRender(); commit();
  });
  function renderPalettes() {
    $('#palGrid').innerHTML = F.PALETTES.map((p, i) => `<button class="pal" data-pal="${i}" title="${esc(p.name)}"><i style="background:${p.main}"></i><i style="background:linear-gradient(${p.accent} 0 50%,${p.paper} 50%)"></i></button>`).join('');
  }
  $('#palGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-pal]'); if (!b) return;
    const p = F.PALETTES[+b.dataset.pal];
    P.design.colors = { main: p.main, accent: p.accent, paper: p.paper, ink: p.ink };
    syncColors(); renderSetList(); scheduleRender(); commit();
  });
  function syncColors() { $$('[data-color]').forEach(i => { i.value = P.design.colors[i.dataset.color]; }); }
  $$('[data-color]').forEach(i => {
    i.addEventListener('input', () => { P.design.colors[i.dataset.color] = i.value; scheduleRender(); commitSoon(); });
    i.addEventListener('change', () => { renderSetList(); commit(); });
  });
  $('#tplColors').onclick = () => {
    const t = F.TEMPLATES.find(x => x.id === P.design.template);
    P.design.colors = clone(t.colors); syncColors(); renderSetList(); scheduleRender(); commit();
  };

  /* ---- 글꼴 ---- */
  const FontDB = {
    open() { return new Promise((res, rej) => { const r = indexedDB.open('fls-fonts', 1); r.onupgradeneeded = () => r.result.createObjectStore('fonts', { keyPath: 'name' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async all() { try { const db = await this.open(); return await new Promise(res => { const q = db.transaction('fonts').objectStore('fonts').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); } catch (e) { return []; } },
    async put(o) { try { const db = await this.open(); await new Promise(res => { const tx = db.transaction('fonts', 'readwrite'); tx.objectStore('fonts').put(o); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { } }
  };
  let uploadedFonts = [];
  const famCss = n => `'${String(n).replace(/'/g, '')}'`;
  function buildFontSelects() {
    const local = lsGet(LS.fonts, []), custom = lsGet(LS.custom, []);
    const opt = (v, l) => `<option value="${esc(v)}">${esc(l)}</option>`;
    let html = opt('', '템플릿 기본');
    html += `<optgroup label="웹 글꼴">${F.WEB_FONTS.map(f => opt(f[1], f[0])).join('')}</optgroup>`;
    if (uploadedFonts.length) html += `<optgroup label="추가한 글꼴 파일">${uploadedFonts.map(n => opt(famCss(n), n)).join('')}</optgroup>`;
    if (custom.length) html += `<optgroup label="직접 입력한 글꼴">${custom.map(n => opt(famCss(n), n)).join('')}</optgroup>`;
    if (local.length) html += `<optgroup label="내 컴퓨터 글꼴 (${local.length})">${local.map(n => opt(famCss(n), n)).join('')}</optgroup>`;
    ['#fontTitle', '#fontBody'].forEach(sel => {
      const el = $(sel), key = sel === '#fontTitle' ? 'fontTitle' : 'fontBody', cur = P.design[key] || '';
      el.innerHTML = html;
      if (cur && !$$('option', el).some(o => o.value === cur)) el.insertAdjacentHTML('beforeend', opt(cur, '현재: ' + cur.replace(/'/g, '').split(',')[0]));
      el.value = cur;
    });
  }
  $('#loadLocalFonts').onclick = async () => {
    if (!('queryLocalFonts' in window)) { toast('이 브라우저는 글꼴 목록을 못 불러와요. Chrome·Edge를 쓰거나 이름을 직접 입력해 주세요.', 4200); return; }
    try {
      const fonts = await window.queryLocalFonts();
      const fams = [...new Set(fonts.map(f => f.family))].sort((a, b) => a.localeCompare(b, 'ko'));
      lsSet(LS.fonts, fams); buildFontSelects();
      toast(`내 컴퓨터 글꼴 ${fams.length}개를 불러왔어요`);
    } catch (e) { toast('글꼴 접근이 허용되지 않았어요. 주소창 왼쪽 사이트 설정에서 「글꼴」을 허용해 주세요.', 4200); }
  };
  $('#fontNameAdd').onclick = () => {
    const n = $('#fontName').value.trim(); if (!n) return;
    const c = lsGet(LS.custom, []); if (!c.includes(n)) c.push(n); lsSet(LS.custom, c);
    buildFontSelects(); $('#fontTitle').value = famCss(n); P.design.fontTitle = famCss(n);
    $('#fontName').value = ''; scheduleRender(); commit();
    toast(`「${n}」을 제목 글꼴로 적용했어요. 설치되어 있지 않으면 기본 글꼴로 보여요.`, 3200);
  };
  $('#fontFile').onchange = async e => {
    for (const file of e.target.files) {
      const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, '');
      try {
        const buf = await file.arrayBuffer();
        const ff = new FontFace(name, buf); await ff.load(); document.fonts.add(ff);
        await FontDB.put({ name, data: buf });
        if (!uploadedFonts.includes(name)) uploadedFonts.push(name);
      } catch (err) { toast(`「${file.name}」을 읽지 못했어요`); }
    }
    buildFontSelects(); e.target.value = ''; toast('글꼴 파일을 추가했어요');
  };
  async function loadStoredFonts() {
    const all = await FontDB.all();
    for (const f of all) { try { const ff = new FontFace(f.name, f.data); await ff.load(); document.fonts.add(ff); uploadedFonts.push(f.name); } catch (e) { } }
    if (all.length) { buildFontSelects(); refreshLabels(); }
  }

  /* ================= 규격 편집 ================= */
  const ORIENTS = [['auto', '자동'], ['wide', '가로 기본형'], ['strip', '가로 한줄형'], ['vert', '세로쓰기']];
  function renderSecEditors() {
    $('#secEditors').innerHTML = F.KINDS.map((k, i) => {
      const s = P.sections[k], shape = F.shapeOf(s);
      const auto = s.orient === 'auto' ? ` → ${ORIENTS.find(o => o[0] === shape)[1]}` : '';
      return `<div class="sec-ed${s.enabled ? '' : ' off'}" data-k="${k}">
        <div class="se-top"><input type="checkbox" data-s="enabled"${s.enabled ? ' checked' : ''} title="이 구역 사용"><span class="se-badge">${i + 1}</span><input type="text" data-s="name" value="${esc(s.name)}"></div>
        <div class="se-dim"><input type="number" min="5" max="290" step="0.5" data-s="w" value="${s.w}"><span>×</span><input type="number" min="5" max="290" step="0.5" data-s="h" value="${s.h}"><button class="ic" data-swap title="가로·세로 바꾸기">⇄</button></div>
        <div class="se-row">글 배치 <select data-s="orient">${ORIENTS.map(o => `<option value="${o[0]}"${s.orient === o[0] ? ' selected' : ''}>${o[1]}${o[0] === 'auto' ? auto : ''}</option>`).join('')}</select></div>
        <div class="chips">${F.FIELDS.map(f => `<button data-fld="${f.key}" class="${s.fields[f.key] ? 'on' : ''}">${esc(capOf(f.key))}</button>`).join('')}</div>
      </div>`;
    }).join('') + `<div class="row"><button class="btn sm ghost" id="secReset">「${esc(profileById(P.profile).name)}」 기본값으로</button></div>`;
  }
  const secHost = $('#secEditors');
  function secChanged(rerenderEditors) { renderProfiles(); if (rerenderEditors) renderSecEditors(); renderSetList(); renderBatch(); renderTsvMap(); scheduleRender(); }
  secHost.addEventListener('input', e => {
    const ed = e.target.closest('.sec-ed'); if (!ed || !e.target.dataset.s) return;
    const s = P.sections[ed.dataset.k], key = e.target.dataset.s;
    if (key === 'w' || key === 'h') { const v = parseFloat(e.target.value); if (v > 0) s[key] = v; }
    else if (key === 'name') s.name = e.target.value;
    else return;
    secChanged(false); commitSoon();
  });
  secHost.addEventListener('change', e => {
    const ed = e.target.closest('.sec-ed'); if (!ed || !e.target.dataset.s) return;
    const s = P.sections[ed.dataset.k], key = e.target.dataset.s;
    if (key === 'enabled') s.enabled = e.target.checked;
    else if (key === 'orient') s.orient = e.target.value;
    secChanged(true); commit();
  });
  secHost.addEventListener('click', e => {
    if (e.target.id === 'secReset') { P.sections = clone(profileById(P.profile).sections); secChanged(true); commit(); toast('기본 규격으로 되돌렸어요'); return; }
    const ed = e.target.closest('.sec-ed'); if (!ed) return;
    const s = P.sections[ed.dataset.k];
    if (e.target.closest('[data-swap]')) { const t = s.w; s.w = s.h; s.h = t; secChanged(true); commit(); }
    const chip = e.target.closest('[data-fld]');
    if (chip) { s.fields[chip.dataset.fld] = s.fields[chip.dataset.fld] ? 0 : 1; chip.classList.toggle('on'); secChanged(false); commit(); }
  });

  /* 내 규격 프리셋 */
  function renderPresets() {
    const mine = lsGet(LS.presets, []);
    $('#sizePreset').innerHTML = `<option value="">내 규격 불러오기…</option>` +
      (mine.length ? mine.map((p, i) => `<option value="${i}">${esc(p.name)}${p.profile ? ' · ' + esc(profileById(p.profile).name.replace(/\s*\(.*\)/, '')) : ''}</option>`).join('') : '<option disabled>저장된 규격 없음</option>');
  }
  $('#sizePreset').onchange = e => {
    const mine = lsGet(LS.presets, []), p = mine[+e.target.value]; if (!p) return;
    if (p.profile && p.profile !== P.profile) { P.profSecs[P.profile] = clone(P.sections); P.profile = p.profile; }
    P.sections = normalize({ profile: P.profile, sections: p.sections }).sections;
    secChanged(true); commit(); toast(`「${p.name}」 규격을 불러왔어요`);
  };
  $('#presetSave').onclick = () => {
    modal(`<h4>내 규격 저장</h4><p>현재 「${esc(profileById(P.profile).name)}」의 모든 구역 크기·항목 설정을 저장해요.</p>
      <input type="text" id="pName" style="width:100%" placeholder="예) 사무실 청색 파일철 3cm">
      <div class="modal-foot"><button class="btn sm ghost" data-close>취소</button><button class="btn sm primary" id="pOk">저장</button></div>`, close => {
      $('#pName').focus();
      const ok = () => {
        const name = $('#pName').value.trim() || `내 규격 ${new Date().toLocaleDateString('ko-KR')}`;
        const mine = lsGet(LS.presets, []); mine.push({ name, profile: P.profile, sections: clone(P.sections) });
        lsSet(LS.presets, mine); renderPresets(); close(); toast(`「${name}」으로 저장했어요`);
      };
      $('#pOk').onclick = ok; $('#pName').onkeydown = e => { if (e.key === 'Enter') ok(); };
    });
  };
  $('#presetDel').onclick = () => {
    const i = $('#sizePreset').value; if (i === '') { toast('삭제할 내 규격을 먼저 고르세요'); return; }
    const mine = lsGet(LS.presets, []); const p = mine.splice(+i, 1)[0]; lsSet(LS.presets, mine); renderPresets();
    if (p) toast(`「${p.name}」을 삭제했어요`);
  };

  /* ================= 데이터 바인딩 ================= */
  const getPath = p => p.split('.').reduce((o, k) => o && o[k], P);
  const setPath = (p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], P)[last] = v; };
  function syncBindings() {
    $$('[data-bind]').forEach(el => {
      const v = getPath(el.dataset.bind);
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v == null ? '' : v;
    });
    $$('[data-out]').forEach(o => { o.textContent = getPath(o.dataset.out) + '%'; });
  }
  function onBind(e) {
    const el = e.target; if (!el.dataset || !el.dataset.bind) return;
    const path = el.dataset.bind;
    let v = el.type === 'checkbox' ? el.checked : (el.type === 'number' || el.type === 'range') ? parseFloat(el.value) : el.value;
    if ((el.type === 'number' || el.type === 'range') && !isFinite(v)) return;
    setPath(path, v);
    const out = $(`[data-out="${path}"]`); if (out) out.textContent = v + '%';
    if (path === 'design.keepColors') renderTemplates();
    scheduleRender();
    e.type === 'input' ? commitSoon() : commit();
  }
  document.addEventListener('input', onBind);
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.bind && (e.target.type === 'checkbox' || e.target.tagName === 'SELECT')) onBind(e); });

  /* ---- 항목 이름 ---- */
  function renderCaptions() {
    $('#capEditors').innerHTML = F.FIELDS.map(f => `<label class="field">${esc(F.DEFAULT_CAPTIONS[f.key])}<input type="text" data-cap="${f.key}" value="${esc(capOf(f.key))}"></label>`).join('');
  }
  $('#capEditors').addEventListener('input', e => {
    const k = e.target.dataset.cap; if (!k) return;
    P.captions[k] = e.target.value || F.DEFAULT_CAPTIONS[k]; scheduleRender(); commitSoon();
  });
  $('#capEditors').addEventListener('change', () => { renderSetList(); renderBatch(); renderSecEditors(); renderTsvMap(); });

  /* ================= 파일 ================= */
  $('#projExport').onclick = () => {
    const blob = new Blob([JSON.stringify(Object.assign({ app: 'lucy-label', version: F.VERSION }, JSON.parse(snap())), null, 2)], { type: 'application/json;charset=utf-8' });
    const d = new Date(), ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `루시라벨_${ymd}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#projImport').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const o = JSON.parse(await f.text()); P = normalize(o); UI.sel.clear(); UI.active = null; refreshAll(); commit(); toast('프로젝트를 불러왔어요'); }
    catch (err) { toast('파일을 읽지 못했어요. 이 앱에서 저장한 .json 파일인지 확인해 주세요.', 3500); }
    e.target.value = '';
  };
  $('#projNew').onclick = () => {
    modal(`<h4>새로 만들기</h4><p>현재 작업을 지우고 처음 상태로 돌아갈까요? (Ctrl+Z로 되돌릴 수 있어요)</p>
      <div class="modal-foot"><button class="btn sm ghost" data-close>취소</button><button class="btn sm danger" id="nOk">새로 만들기</button></div>`, close => {
      $('#nOk').onclick = () => { P = defaultProject(); UI.sel.clear(); UI.active = null; refreshAll(); commit(); close(); };
    });
  };

  /* ================= 인쇄 ================= */
  function doPrint() {
    clearTimeout(H.t); commit();
    if (lsGet(LS.tip, false)) { window.print(); return; }
    modal(`<h4>인쇄 전 확인</h4><p>잘랐을 때 크기가 딱 맞으려면 인쇄 창에서 이렇게 맞춰 주세요.</p>
      <ul><li>용지 <b>A4 · 세로</b></li><li>배율 <b>기본값 100%</b> («페이지에 맞춤» 끄기)</li><li>여백 <b>없음</b></li><li>옵션 <b>배경 그래픽</b> 켜기</li></ul>
      <p class="hint">처음 쓰는 프린터라면 [규격·배치 → 인쇄 배율 보정]으로 한 번 측정해 두면 더 정확해요.</p>
      <div class="modal-foot"><label class="chk"><input type="checkbox" id="tipOff"> 다시 보지 않기</label><button class="btn sm ghost" data-close>취소</button><button class="btn sm primary" id="tipGo">인쇄하기</button></div>`, close => {
      $('#tipGo').onclick = () => { if ($('#tipOff').checked) lsSet(LS.tip, true); close(); setTimeout(() => window.print(), 80); };
    });
  }
  $('#printBtn').onclick = doPrint;
  $('#calibPrint').onclick = () => {
    document.body.classList.add('calib-print');
    const off = () => { document.body.classList.remove('calib-print'); window.removeEventListener('afterprint', off); };
    window.addEventListener('afterprint', off);
    setTimeout(() => { window.print(); setTimeout(off, 1500); }, 50);
  };
  $('#calibMeasure').onclick = () => {
    modal(`<h4>측정값 입력</h4><p>테스트 인쇄물의 선 길이를 자로 재서 mm로 입력하세요. (테스트 페이지는 보정 없이 인쇄돼요)</p>
      <div class="grid2"><label class="field">가로 선 (기준 150)<input type="number" step="0.1" id="mX" placeholder="예) 149.2"></label>
      <label class="field">세로 선 (기준 250)<input type="number" step="0.1" id="mY" placeholder="예) 248.5"></label></div>
      <div class="modal-foot"><button class="btn sm ghost" data-close>취소</button><button class="btn sm primary" id="mOk">보정 적용</button></div>`, close => {
      $('#mOk').onclick = () => {
        const x = parseFloat($('#mX').value), y = parseFloat($('#mY').value);
        if (x > 100) P.layout.calibX = Math.round(150 / x * 10000) / 100;
        if (y > 150) P.layout.calibY = Math.round(250 / y * 10000) / 100;
        syncBindings(); scheduleRender(); commit(); close();
        toast(`보정: 가로 ${P.layout.calibX}% · 세로 ${P.layout.calibY}%`);
      };
    });
  };
  $('#calibReset').onclick = () => { P.layout.calibX = 100; P.layout.calibY = 100; syncBindings(); scheduleRender(); commit(); };

  /* ================= 미리보기 상호작용 ================= */
  $('#pages').addEventListener('click', e => {
    const slot = e.target.closest('.slot[data-id]'); if (!slot) return;
    switchTab('sets'); setActive(slot.dataset.id, true);
  });
  $('#pages').addEventListener('dblclick', e => {
    const slot = e.target.closest('.slot[data-id]'); if (!slot) return;
    const item = $(`.set-item[data-id="${slot.dataset.id}"]`); if (!item) return;
    const piece = $(`[data-t="${slot.dataset.kind}"]`, item);
    if (piece) { piece.closest('details').open = true; piece.focus(); piece.select(); return; }
    const el = $('[data-f=title]', item); if (el) { el.focus(); el.select(); }
  });
  function setZoom(z) { UI.zoom = Math.max(0.25, Math.min(2, Math.round(z * 100) / 100)); updateScaler(); lsSet(LS.ui, { tab: UI.tab, zoom: UI.zoom, tplCat: UI.tplCat }); }
  $('#zoomIn').onclick = () => setZoom(UI.zoom + 0.1);
  $('#zoomOut').onclick = () => setZoom(UI.zoom - 0.1);
  function zoomFit() {
    const st = $('#stage'), pw = $('#pages').offsetWidth || 794, pg = $('#pages .page'), ph = pg ? pg.offsetHeight : 1123;
    const narrow = window.innerWidth <= 860;
    setZoom(narrow ? (st.clientWidth - 28) / pw : Math.min((st.clientWidth - 60) / pw, (st.clientHeight - 60) / ph));
  }
  $('#zoomFit').onclick = zoomFit;
  $('#stage').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(UI.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); } }, { passive: false });

  /* ================= 탭 ================= */
  function switchTab(t) {
    UI.tab = t;
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + t));
    $('.panes').scrollTop = 0;
    if (t === 'design') requestAnimationFrame(() => renderTemplates());
    lsSet(LS.ui, { tab: UI.tab, zoom: UI.zoom, tplCat: UI.tplCat });
  }
  $$('.tabs button').forEach(b => b.onclick = () => switchTab(b.dataset.tab));

  /* ================= 단축키 ================= */
  const typing = el => el && (el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'color', 'button'].includes(el.type) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  let pasteShift = false;
  document.addEventListener('keydown', e => {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 'p') { e.preventDefault(); doPrint(); return; }
    if (e.key === 'Escape' && !$('#modal').hidden) { $('#modal').hidden = true; return; }
    if (typing(e.target)) return;
    if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    else if (mod && k === 'c') { if (!String(window.getSelection())) { e.preventDefault(); copySets(); } }
    else if (mod && k === 'v') { pasteShift = e.shiftKey; }
    else if (mod && k === 'd') { e.preventDefault(); dupSets(); }
    else if (mod && k === 'a') { e.preventDefault(); UI.sel = new Set(P.sets.map(s => s.id)); renderSetList(); }
    else if (e.key === 'Delete') { e.preventDefault(); removeSets(targets()); }
  });
  document.addEventListener('paste', e => {
    if (typing(e.target)) return;
    const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || '';
    e.preventDefault();
    const sets = parseClip(t);
    if (sets) { pasteData(sets, pasteShift); return; }
    if (t && (t.includes('\t') || t.includes('\n'))) {
      const rows = parseTSV(t); const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
      importRows(rows, cols === 1 ? ['title'] : TSV_ORDER.slice(0, cols), 'append'); return;
    }
    if (t.trim()) { importRows([[t.trim()]], ['title'], 'append'); return; }
    pasteData(UI.clip, pasteShift);
  });

  /* ================= 전체 갱신 ================= */
  function refreshLabels() { cache = new Map(); scheduleRender(); }
  function refreshAll() {
    renderProfiles(); renderSetList(); renderBatch(); renderSecEditors(); renderPresets(); renderCaptions(); renderTsvMap();
    buildFontSelects(); syncBindings(); syncColors();
    if (UI.tab === 'design') renderTemplates();
    cache = new Map(); layMemo.key = ''; scheduleRender();
  }

  /* ================= 시작 ================= */
  $('#verInfo').textContent = `${F.APP_NAME} v${F.VERSION} · Lucy Series`;
  renderPalettes();
  refreshAll();
  switchTab(UI.tab || 'sets');
  H.stack = [snap()]; H.idx = 0; updUndo();
  requestAnimationFrame(() => { renderPages(); if (firstRun) zoomFit(); else updateScaler(); });
  if (document.fonts) {
    document.fonts.ready.then(refitAll);
    let ft; document.fonts.addEventListener('loadingdone', () => { clearTimeout(ft); ft = setTimeout(refitAll, 120); });
  }
  loadStoredFonts();
  window.addEventListener('resize', () => { clearTimeout(window.__rz); window.__rz = setTimeout(() => { if (UI.tab === 'design') renderTemplates(); }, 200); });
  window.addEventListener('beforeprint', () => { $$('#pages .lbl').forEach(F.fitLabel); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
  }
  window.FLS_APP = { get P() { return P; }, getLayout, renderPages };
})();
