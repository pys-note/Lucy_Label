/* 파일철 라벨 스튜디오 — 기본 데이터 (UTF-8) */
window.FLS = window.FLS || {};
(function (F) {
  'use strict';

  F.VERSION = '1.0.0';

  /* 라벨 내용 항목 */
  F.FIELDS = [
    { key: 'cat',   ph: '예) 회계' },
    { key: 'title', ph: '예) 지출결의서', multiline: true },
    { key: 'sub',   ph: '예) 상반기' },
    { key: 'year',  ph: '예) 2026' },
    { key: 'dept',  ph: '예) 경영지원팀' },
    { key: 'no',    ph: '예) 01' },
    { key: 'note',  ph: '예) 5년' }
  ];
  F.DEFAULT_CAPTIONS = { cat: '분류', title: '제목', sub: '부제', year: '기간', dept: '부서', no: '번호', note: '보존' };

  /* 구역 슬롯 (한 세트 = 최대 3구역) */
  F.KINDS = ['front', 'spine', 'tab'];

  const ALL = { cat: 1, title: 1, sub: 1, year: 1, dept: 1, no: 1, note: 1 };
  const SPINE = { cat: 1, title: 1, sub: 0, year: 1, dept: 1, no: 1, note: 0 };
  const SMALL = { cat: 1, title: 1, sub: 0, year: 0, dept: 0, no: 1, note: 0 };
  const sec = (name, enabled, w, h, fields, orient) => ({ name, enabled, w, h, orient: orient || 'auto', fields: Object.assign({}, fields) });

  /* 용품 프로필 — 치수는 시작값. 실제 제품을 자로 재서 수정하세요. */
  F.PROFILES = [
    {
      id: 'hard', name: '하드종이 파일철', icon: 'binder',
      desc: '앞표지 제목란 · 등(측면) · 보조 인덱스',
      sections: {
        front: sec('앞표지 제목', true, 160, 60, ALL),
        spine: sec('등(측면) 라벨', true, 25, 190, SPINE),
        tab:   sec('보조 인덱스', true, 70, 22, SMALL)
      }
    },
    {
      id: 'clear', name: '클리어화일 (A4 일반)', icon: 'clear',
      desc: '앞표지 라벨 · 등 삽입지 · 인덱스',
      sections: {
        front: sec('앞표지 라벨', true, 120, 50, ALL),
        spine: sec('등 삽입지', true, 16, 200, SPINE),
        tab:   sec('인덱스 라벨', true, 60, 20, SMALL)
      }
    },
    {
      id: 'lholder', name: 'L홀더 (A4)', icon: 'lholder',
      desc: '상단 제목 띠 · 모서리 인덱스',
      sections: {
        front: sec('상단 제목 띠', true, 150, 26, { cat: 1, title: 1, sub: 1, year: 1, dept: 0, no: 1, note: 0 }),
        spine: sec('모서리 인덱스', true, 60, 18, SMALL),
        tab:   sec('보조 라벨', false, 45, 15, { cat: 0, title: 1, sub: 0, year: 0, dept: 0, no: 1, note: 0 })
      }
    }
  ];

  /* 템플릿 15종 */
  F.TEMPLATES = [
    { id: 'classic',   name: '클래식 오피스',   desc: '네이비 띠 + 골드 라인', colors: { main: '#1f3a5f', accent: '#c9a227', paper: '#ffffff', ink: '#1d2430' } },
    { id: 'minimal',   name: '미니멀 라인',     desc: '여백과 한 줄 포인트',   colors: { main: '#222222', accent: '#e4572e', paper: '#ffffff', ink: '#1a1a1a' } },
    { id: 'block',     name: '볼드 블록',       desc: '꽉 찬 컬러 + 큰 번호',   colors: { main: '#34499a', accent: '#ffcf56', paper: '#ffffff', ink: '#1b1b1b' } },
    { id: 'tab',       name: '인덱스 탭',       desc: '서류철 탭 실루엣',       colors: { main: '#2f9c8a', accent: '#f6c453', paper: '#ffffff', ink: '#1c3b36' } },
    { id: 'ledger',    name: '장부 괘선',       desc: '괘선지 + 붉은 여백선',   colors: { main: '#3c5a80', accent: '#c0392b', paper: '#fbf7ea', ink: '#2b2a26' } },
    { id: 'official',  name: '공문서 표',       desc: '항목명이 붙은 표 양식', colors: { main: '#1f3a5f', accent: '#8a6d3b', paper: '#ffffff', ink: '#1a1f2b' } },
    { id: 'stripe',    name: '사선 스트라이프', desc: '경고 테이프 사선 띠',    colors: { main: '#1c1c1c', accent: '#f2c14e', paper: '#ffffff', ink: '#1c1c1c' } },
    { id: 'split',     name: '투톤 분할',       desc: '컬러 패널 + 번호',       colors: { main: '#7a1f2b', accent: '#d9a441', paper: '#fffaf3', ink: '#2a1a1c' } },
    { id: 'stamp',     name: '빈티지 도장',     desc: '점선 테두리 + 관인',     colors: { main: '#b23a2e', accent: '#3b3b3b', paper: '#f4ecdc', ink: '#2e2620' } },
    { id: 'blueprint', name: '블루프린트',      desc: '도면 모눈 + 치수선',     colors: { main: '#123f6e', accent: '#8fd3ff', paper: '#f4f8fc', ink: '#0d2238' } },
    { id: 'pastel',    name: '소프트 파스텔',   desc: '둥근 스티치 프레임',     colors: { main: '#e58aa5', accent: '#8fc9b9', paper: '#ffffff', ink: '#4a3540' } },
    { id: 'kraft',     name: '아카이브 크라프트', desc: '크라프트지 + 바코드',  colors: { main: '#6b4f36', accent: '#b5402f', paper: '#dcc6a0', ink: '#3b2f25' } },
    { id: 'frame',     name: '오너먼트 프레임', desc: '이중 테두리 + 모서리 장식', colors: { main: '#2e4a3e', accent: '#c8a96a', paper: '#fbf8f1', ink: '#1f2a24' } },
    { id: 'gradient',  name: '그라데이션',      desc: '그라데이션 헤더 + 칩',   colors: { main: '#5b4bc4', accent: '#ff7eb3', paper: '#ffffff', ink: '#24203a' } },
    { id: 'swiss',     name: '스위스 넘버',     desc: '거대 번호 + 굵은 괘선',  colors: { main: '#111111', accent: '#e63946', paper: '#ffffff', ink: '#111111' } }
  ];

  /* 컬러 팔레트 */
  F.PALETTES = [
    { name: '네이비 골드',  main: '#1f3a5f', accent: '#c9a227', paper: '#ffffff', ink: '#1d2430' },
    { name: '블랙 레드',    main: '#1c1c1c', accent: '#d7263d', paper: '#ffffff', ink: '#1c1c1c' },
    { name: '포레스트',     main: '#2e4a3e', accent: '#c8a96a', paper: '#fbf8f1', ink: '#1f2a24' },
    { name: '버건디',       main: '#7a1f2b', accent: '#d9a441', paper: '#fffaf3', ink: '#2a1a1c' },
    { name: '오션',         main: '#1b6ca8', accent: '#4fc1c6', paper: '#ffffff', ink: '#12324a' },
    { name: '테라코타',     main: '#c0573e', accent: '#2f4858', paper: '#fdf6ee', ink: '#2b2622' },
    { name: '라벤더',       main: '#7d6bb3', accent: '#f2a7c3', paper: '#ffffff', ink: '#2e2846' },
    { name: '민트',         main: '#2f9c8a', accent: '#f6c453', paper: '#ffffff', ink: '#1c3b36' },
    { name: '벚꽃',         main: '#e58aa5', accent: '#8fc9b9', paper: '#fffafa', ink: '#4a3540' },
    { name: '머스타드',     main: '#d9a21b', accent: '#2d2d2d', paper: '#fffdf5', ink: '#2d2a22' },
    { name: '그레이',       main: '#3a3a3a', accent: '#9a9a9a', paper: '#ffffff', ink: '#111111' },
    { name: '크라프트',     main: '#6b4f36', accent: '#b5402f', paper: '#e8d6b9', ink: '#3b2f25' },
    { name: '블루프린트',   main: '#123f6e', accent: '#8fd3ff', paper: '#f4f8fc', ink: '#0d2238' },
    { name: '올리브',       main: '#6b7a2a', accent: '#e07a3f', paper: '#fbfaf2', ink: '#2c3016' },
    { name: '코랄',         main: '#ff6f61', accent: '#355c7d', paper: '#ffffff', ink: '#2b2d42' },
    { name: '퍼플 나이트',  main: '#3d2c6b', accent: '#e6b450', paper: '#fbf9ff', ink: '#231a3d' }
  ];

  /* 웹 글꼴 (Google Fonts / jsDelivr) */
  F.WEB_FONTS = [
    ['Pretendard', "'Pretendard Variable','Pretendard',sans-serif"],
    ['Noto Sans KR', "'Noto Sans KR',sans-serif"],
    ['Noto Serif KR', "'Noto Serif KR',serif"],
    ['나눔명조', "'Nanum Myeongjo',serif"],
    ['나눔고딕', "'Nanum Gothic',sans-serif"],
    ['나눔고딕코딩', "'Nanum Gothic Coding',monospace"],
    ['고운바탕', "'Gowun Batang',serif"],
    ['고운돋움', "'Gowun Dodum',sans-serif"],
    ['검은고딕', "'Black Han Sans',sans-serif"],
    ['도현', "'Do Hyeon',sans-serif"],
    ['주아', "'Jua',sans-serif"],
    ['IBM Plex Sans KR', "'IBM Plex Sans KR',sans-serif"],
    ['송명', "'Song Myung',serif"],
    ['함렡', "'Hahmlet',serif"],
    ['Gothic A1', "'Gothic A1',sans-serif"],
    ['Oswald (숫자용)', "'Oswald',sans-serif"],
    ['Bebas Neue (숫자용)', "'Bebas Neue',sans-serif"],
    ['Space Mono (영문)', "'Space Mono',monospace"],
    ['Cormorant (영문)', "'Cormorant Garamond',serif"]
  ];

  F.SAMPLE_SETS = [
    { cat: '회계', title: '지출결의서', sub: '상반기 (1월~6월)', year: '2026', dept: '경영지원팀', no: '01', note: '보존 5년', color: null },
    { cat: '회계', title: '세금계산서 철', sub: '매입·매출', year: '2026', dept: '경영지원팀', no: '02', note: '보존 5년', color: null },
    { cat: '인사', title: '근로계약서', sub: '정규직·계약직', year: '2026', dept: '경영지원팀', no: '03', note: '영구', color: null }
  ];
})(window.FLS);
