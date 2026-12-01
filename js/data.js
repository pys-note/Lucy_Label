/* 루시라벨 (Lucy Label) — 기본 데이터 (UTF-8) */
window.FLS = window.FLS || {};
(function (F) {
  'use strict';

  F.VERSION = '1.5.0';
  F.APP_NAME = '루시라벨';

  /* 라벨 내용 항목 */
  F.FIELDS = [
    { key: 'cat',   ph: '예) 회계' },
    { key: 'title', ph: '예) 지출결의서', multiline: true },
    { key: 'sub',   ph: '예) 상반기' },
    { key: 'year',  ph: '예) 2026' },
    { key: 'dept',  ph: '예) 경영지원팀' },
    { key: 'no',    ph: '예) 01' },
    { key: 'note',  ph: '예) 5년' },
    { key: 'company', ph: '예) 주식회사 루시' }
  ];
  F.DEFAULT_CAPTIONS = { cat: '분류', title: '제목', sub: '부제', year: '기간', dept: '부서', no: '번호', note: '보존', company: '회사' };

  /* 구역 슬롯 (한 세트 = 최대 4구역) */
  F.KINDS = ['front', 'spine', 'tab', 'tab2'];

  const ALL = { cat: 1, title: 1, sub: 1, year: 1, dept: 1, no: 1, note: 1, company: 1 };
  const SPINE = { cat: 1, title: 1, sub: 0, year: 1, dept: 1, no: 1, note: 0, company: 0 };
  const SMALL = { cat: 1, title: 1, sub: 0, year: 0, dept: 0, no: 1, note: 0, company: 0 };
  const sec = (name, enabled, w, h, fields, orient) => ({ name, enabled, w, h, orient: orient || 'auto', fields: Object.assign({}, fields) });

  /* 용품 프로필 — 치수는 시작값. 실제 제품을 자로 재서 수정하세요. */
  F.PROFILES = [
    {
      id: 'hard', name: '하드종이 파일철', short: '하드 파일철', icon: 'binder',
      desc: '앞표지 제목란 · 등(측면) · 보조 인덱스',
      sections: {
        front: sec('앞표지 제목', true, 160, 60, ALL),
        spine: sec('등(측면) 라벨', true, 25, 190, SPINE),
        tab:   sec('보조 인덱스', true, 70, 22, SMALL),
        tab2:  sec('보조 인덱스 2', false, 61, 22, SMALL)
      }
    },
    {
      id: 'paper', name: '종이 파일철', short: '종이 파일철', icon: 'paper',
      desc: '앞표지 제목 · 등(측면) · 보조 인덱스 2종',
      sections: {
        front: sec('앞표지 제목', true, 120, 35, ALL),
        spine: sec('등(측면) 라벨', true, 16, 245, SPINE),
        tab:   sec('보조 인덱스', true, 82, 27, SMALL),
        tab2:  sec('보조 인덱스 2', true, 61, 22, SMALL)
      }
    },
    {
      id: 'clear', name: '클리어화일 (A4 일반)', short: '클리어화일', icon: 'clear',
      desc: '앞표지 라벨 · 등 삽입지 · 인덱스',
      sections: {
        front: sec('앞표지 라벨', true, 120, 50, ALL),
        spine: sec('등 삽입지', true, 16, 200, SPINE),
        tab:   sec('인덱스 라벨', true, 60, 20, SMALL),
        tab2:  sec('인덱스 라벨 2', false, 45, 15, SMALL)
      }
    },
    {
      id: 'lholder', name: 'L홀더 (A4)', short: 'L홀더', icon: 'lholder',
      desc: '상단 제목 띠 · 모서리 인덱스',
      sections: {
        front: sec('상단 제목 띠', true, 150, 26, { cat: 1, title: 1, sub: 1, year: 1, dept: 0, no: 1, note: 0, company: 0 }),
        spine: sec('모서리 인덱스', true, 60, 18, SMALL),
        tab:   sec('보조 라벨', false, 45, 15, { cat: 0, title: 1, sub: 0, year: 0, dept: 0, no: 1, note: 0, company: 0 }),
        tab2:  sec('보조 라벨 2', false, 40, 12, { cat: 0, title: 1, sub: 0, year: 0, dept: 0, no: 1, note: 0, company: 0 })
      }
    }
  ];

  /* 템플릿 15종 */
  F.TEMPLATES = [
    { id: 'classic', cat: 'office',   name: '클래식 오피스',   desc: '네이비 띠 + 골드 라인', colors: { main: '#1f3a5f', accent: '#c9a227', paper: '#ffffff', ink: '#1d2430' } },
    { id: 'minimal', cat: 'office',   name: '미니멀 라인',     desc: '여백과 한 줄 포인트',   colors: { main: '#222222', accent: '#e4572e', paper: '#ffffff', ink: '#1a1a1a' } },
    { id: 'block', cat: 'modern',     name: '볼드 블록',       desc: '꽉 찬 컬러 + 큰 번호',   colors: { main: '#34499a', accent: '#ffcf56', paper: '#ffffff', ink: '#1b1b1b' } },
    { id: 'tab', cat: 'office',       name: '인덱스 탭',       desc: '서류철 탭 실루엣',       colors: { main: '#2f9c8a', accent: '#f6c453', paper: '#ffffff', ink: '#1c3b36' } },
    { id: 'ledger', cat: 'office',    name: '장부 괘선',       desc: '괘선지 + 붉은 여백선',   colors: { main: '#3c5a80', accent: '#c0392b', paper: '#fbf7ea', ink: '#2b2a26' } },
    { id: 'official', cat: 'office',  name: '공문서 표',       desc: '항목명이 붙은 표 양식', colors: { main: '#1f3a5f', accent: '#8a6d3b', paper: '#ffffff', ink: '#1a1f2b' } },
    { id: 'stripe', cat: 'modern',    name: '사선 스트라이프', desc: '경고 테이프 사선 띠',    colors: { main: '#1c1c1c', accent: '#f2c14e', paper: '#ffffff', ink: '#1c1c1c' } },
    { id: 'split', cat: 'office',     name: '투톤 분할',       desc: '컬러 패널 + 번호',       colors: { main: '#7a1f2b', accent: '#d9a441', paper: '#fffaf3', ink: '#2a1a1c' } },
    { id: 'stamp', cat: 'classic',     name: '빈티지 도장',     desc: '점선 테두리 + 관인',     colors: { main: '#b23a2e', accent: '#3b3b3b', paper: '#f4ecdc', ink: '#2e2620' } },
    { id: 'blueprint', cat: 'modern', name: '블루프린트',      desc: '도면 모눈 + 치수선',     colors: { main: '#123f6e', accent: '#8fd3ff', paper: '#f4f8fc', ink: '#0d2238' } },
    { id: 'pastel', cat: 'cute',    name: '소프트 파스텔',   desc: '둥근 스티치 프레임',     colors: { main: '#e58aa5', accent: '#8fc9b9', paper: '#ffffff', ink: '#4a3540' } },
    { id: 'kraft', cat: 'classic',     name: '아카이브 크라프트', desc: '크라프트지 + 바코드',  colors: { main: '#6b4f36', accent: '#b5402f', paper: '#dcc6a0', ink: '#3b2f25' } },
    { id: 'frame', cat: 'classic',     name: '오너먼트 프레임', desc: '이중 테두리 + 모서리 장식', colors: { main: '#2e4a3e', accent: '#c8a96a', paper: '#fbf8f1', ink: '#1f2a24' } },
    { id: 'gradient', cat: 'modern',  name: '그라데이션',      desc: '그라데이션 헤더 + 칩',   colors: { main: '#5b4bc4', accent: '#ff7eb3', paper: '#ffffff', ink: '#24203a' } },
    { id: 'swiss', cat: 'office',     name: '스위스 넘버',     desc: '거대 번호 + 굵은 괘선',  colors: { main: '#111111', accent: '#e63946', paper: '#ffffff', ink: '#111111' } },
    { id: 'lucid',       cat: 'sig',     name: '루시드 드롭',     desc: '보석 물방울 + 반짝임',     colors: { main: '#7C5CEB', accent: '#EE6FA2', paper: '#FFFFFF', ink: '#2A2639' } },
    { id: 'aurora',      cat: 'sig',     name: '오로라',          desc: '밤하늘 오로라 빛',         colors: { main: '#1A1638', accent: '#45E0C6', paper: '#FFFFFF', ink: '#1A1638' } },
    { id: 'glass',       cat: 'sig',     name: '글래스',          desc: '빛 번짐 위 유리판',        colors: { main: '#7C5CEB', accent: '#4FBFE3', paper: '#F6F3FF', ink: '#2A2639' } },
    { id: 'starry',      cat: 'sig',     name: '별밤',            desc: '초승달 + 별가루',          colors: { main: '#1C2551', accent: '#FFD86B', paper: '#FDFAF0', ink: '#1C2551' } },
    { id: 'washi',       cat: 'cute',    name: '마스킹테이프',    desc: '손글씨 + 테이프 두 장',    colors: { main: '#F29BB0', accent: '#6CC4B5', paper: '#FFFDF6', ink: '#3C3836' } },
    { id: 'memphis',     cat: 'cute',    name: '멤피스 팝',       desc: '도형 콘페티 + 오프셋',     colors: { main: '#FF6B6B', accent: '#4ECDC4', paper: '#FFFAF0', ink: '#2B2D42' } },
    { id: 'gingham',     cat: 'cute',    name: '깅엄 체크',       desc: '피크닉 체크 + 스캘럽',     colors: { main: '#E5596F', accent: '#FFB86B', paper: '#FFFDF8', ink: '#4A2E2E' } },
    { id: 'botanical',   cat: 'cute',    name: '보태니컬',        desc: '잎 가지 + 열매',           colors: { main: '#5B7F5A', accent: '#E39A9A', paper: '#FBF8F0', ink: '#2F3A2E' } },
    { id: 'ticket',      cat: 'cute',    name: '티켓',            desc: '절취선 + 번호 스텁',       colors: { main: '#EF476F', accent: '#FFD166', paper: '#FFF8EC', ink: '#2B2D42' } },
    { id: 'ribbon',      cat: 'cute',    name: '리본 배너',       desc: '제비꼬리 리본 제목',       colors: { main: '#D64550', accent: '#F6BD60', paper: '#FFF8F0', ink: '#3A2E2A' } },
    { id: 'bookcloth',   cat: 'classic', name: '양장 금박',       desc: '천 커버 + 금박 프레임',    colors: { main: '#283B63', accent: '#D4AF37', paper: '#FFFFFF', ink: '#283B63' } },
    { id: 'certificate', cat: 'classic', name: '상장',            desc: '지문 무늬 + 금빛 인장',    colors: { main: '#1D4E89', accent: '#C9A227', paper: '#FFFDF5', ink: '#1F2430' } },
    { id: 'hanji',       cat: 'classic', name: '한지 단청',       desc: '단청 띠 + 붓글씨',         colors: { main: '#2A6B5F', accent: '#C0392B', paper: '#F4ECDA', ink: '#2B2520' } },
    { id: 'colorcode',   cat: 'office',  name: '컬러 코딩',       desc: '3색 띠 + 번호 블록',       colors: { main: '#2563EB', accent: '#F59E0B', paper: '#FFFFFF', ink: '#111827' } },
    { id: 'editorial',   cat: 'modern',  name: '매거진',          desc: '에디토리얼 세리프',        colors: { main: '#111111', accent: '#C2410C', paper: '#FBFAF7', ink: '#111111' } },
    { id: 'neon',        cat: 'retro',   name: '네온사인',        desc: '어둠 속 네온 튜브',        colors: { main: '#15101F', accent: '#FF4FD8', paper: '#F7F3FF', ink: '#6FF3FF' } },
    { id: 'chalk',       cat: 'retro',   name: '칠판',            desc: '분필 손글씨 + 나무 틀',    colors: { main: '#2F4A3A', accent: '#9B6A3C', paper: '#F4F1E8', ink: '#FFE58F' } },
    { id: 'pixel',       cat: 'retro',   name: '픽셀 레트로',     desc: '8비트 테두리 + 하트',      colors: { main: '#5A4FCF', accent: '#FF6F91', paper: '#FFFBEA', ink: '#1F1B2D' } },
    { id: 'receipt',     cat: 'retro',   name: '영수증',          desc: '톱니 가장자리 + 점선',     colors: { main: '#3F3F46', accent: '#DC2626', paper: '#F6F3EC', ink: '#1F1F23' } },
    { id: 'dymo',        cat: 'retro',   name: '엠보싱 테이프',   desc: '라벨기 테이프 글자',       colors: { main: '#232428', accent: '#D62839', paper: '#F2EFE9', ink: '#232428' } },
    { id: 'holo',        cat: 'sig',     name: '홀로그램',        desc: '무지갯빛 포일 + 반짝임',   colors: { main: '#9B7BF4', accent: '#EE6FA2', paper: '#FFFFFF', ink: '#2A2639' } },
    { id: 'corporate',   cat: 'office',  name: '기업 CI',         desc: '회사명 로고 + 사선 코너',  colors: { main: '#0F4C9C', accent: '#18B4A6', paper: '#FFFFFF', ink: '#14213D' } },
    { id: 'bento',       cat: 'modern',  name: '벤토 그리드',     desc: '둥근 타일 모듈 배치',      colors: { main: '#4F46E5', accent: '#FCD34D', paper: '#FFFFFF', ink: '#1E1B4B' } },
    { id: 'lace',        cat: 'cute',    name: '프린세스 레이스', desc: '레이스 테두리 + 리본',     colors: { main: '#E88FB0', accent: '#B68AD8', paper: '#FFF9FB', ink: '#5A3A4A' } },
    { id: 'circuit',     cat: 'retro',   name: '서킷 보드',       desc: '기판 회로 + IC 칩',        colors: { main: '#0F3D2E', accent: '#D4A84B', paper: '#E8FFF4', ink: '#0F3D2E' } },
    { id: 'approval',    cat: 'office',  name: '결재 서류',       desc: '결재란(담당·팀장·대표) 칸', colors: { main: '#2B3A55', accent: '#C8102E', paper: '#FFFFFF', ink: '#1E2430' } },
    { id: 'archive',     cat: 'office',  name: '보존 문서',       desc: '모눈 서식 + 보존기간 배지', colors: { main: '#1F5F5B', accent: '#D9822B', paper: '#FBFBF8', ink: '#1E2B2A' } },
    { id: 'circleidx',   cat: 'office',  name: '서클 인덱스',     desc: '동그라미 번호 + 점선 정보줄', colors: { main: '#1E6FD9', accent: '#F2B33D', paper: '#FFFFFF', ink: '#172033' } },
    { id: 'formfield',   cat: 'office',  name: '입력 서식',       desc: '항목명이 위에 붙은 칸 서식', colors: { main: '#475B7A', accent: '#2BB0A0', paper: '#F7F8FB', ink: '#1C2433' } },
    { id: 'yearbook',    cat: 'office',  name: '연도 강조',       desc: '연도 블록 + 타임라인 선',   colors: { main: '#8A1C3A', accent: '#E4B363', paper: '#FFFFFF', ink: '#241A1E' } }
  ];
  F.TPL_CATS = [['all','전체'],['sig','루시 시그니처'],['office','오피스'],['modern','모던'],['cute','감성·귀여움'],['classic','클래식'],['retro','레트로·다크']];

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
    { name: '퍼플 나이트',  main: '#3d2c6b', accent: '#e6b450', paper: '#fbf9ff', ink: '#231a3d' },
    { name: '루시 라벤더',  main: '#7C5CEB', accent: '#EE6FA2', paper: '#FFFFFF', ink: '#2A2639' },
    { name: '루시 스카이',  main: '#4FBFE3', accent: '#B99BFF', paper: '#FFFFFF', ink: '#20384A' },
    { name: '루시 로즈',    main: '#EE6FA2', accent: '#7C5CEB', paper: '#FFFAFC', ink: '#3A2433' },
    { name: '미드나잇',     main: '#1A1638', accent: '#45E0C6', paper: '#FFFFFF', ink: '#1A1638' }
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
    ['Cormorant (영문)', "'Cormorant Garamond',serif"],
    ['나눔펜 손글씨', "'Nanum Pen Script',cursive"],
    ['나눔붓 손글씨', "'Nanum Brush Script',cursive"],
    ['개구 손글씨', "'Gaegu',cursive"],
    ['Playfair (영문)', "'Playfair Display',serif"],
    ['Press Start (픽셀 영문)', "'Press Start 2P',monospace"]
  ];

  F.SAMPLE_SETS = [
    { cat: '회계', title: '지출결의서', sub: '상반기 (1월~6월)', year: '2026', dept: '경영지원팀', no: '01', note: '보존 5년', company: '주식회사 루시', color: null },
    { cat: '회계', title: '세금계산서 철', sub: '매입·매출', year: '2026', dept: '경영지원팀', no: '02', note: '보존 5년', company: '주식회사 루시', color: null },
    { cat: '인사', title: '근로계약서', sub: '정규직·계약직', year: '2026', dept: '경영지원팀', no: '03', note: '영구', company: '주식회사 루시', color: null }
  ];
})(window.FLS);
