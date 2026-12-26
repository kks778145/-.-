(function () {
  'use strict';

  var D = window.HUB_DATA;
  if (!D) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var mainEl = $('#main');
  var tabsEl = $('#tabs');
  var searchInput = $('#searchInput');
  var searchClear = $('#searchClear');
  var stickyBar = $('#stickyBar');
  var modalEl = $('#modal');

  var state = { tab: 'all', query: '', badge: 'all', modalList: [], modalPos: -1 };

  var BADGE_CLASS = { common: 'b-common', mockup: 'b-mockup', other: 'b-other' };
  var TYPE_CLASS = { PDF: 't-pdf', JPG: 't-img', PNG: 't-img', HWP: 't-hwp', PPTX: 't-ppt', ZIP: 't-zip' };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  }

  function folderByKey(key) {
    return D.folders.filter(function (f) { return f.key === key; });
  }

  function countByKey(key) {
    return folderByKey(key).reduce(function (n, f) { return n + f.count; }, 0);
  }

  var TABS = [
    { key: 'all', label: '전체' },
    { key: 'promo', emoji: '🎨', label: '홍보이미지', n: D.promos.length },
    { key: 'manual', emoji: '🚀', label: '신규원장', n: countByKey('manual') },
    { key: 'notice', emoji: '📢', label: '본사공지', n: countByKey('notice') },
    { key: 'class', emoji: '📚', label: '수업·답지', n: countByKey('class') },
    { key: 'pr', emoji: '📣', label: '홍보·설명회', n: countByKey('pr') },
    { key: 'meeting', emoji: '🗓', label: '본부회의', n: countByKey('meeting') }
  ];

  // ---------- 검색 색인 ----------
  var groupByNo = {};
  D.groups.forEach(function (g) {
    groupByNo[g.no] = g;
    g._hay = norm([g.name, g.desc, g.postTitle, '밴드 게시글 홍보 이미지'].join(' '));
  });
  D.promos.forEach(function (p) {
    var g = groupByNo[p.group] || { name: '' };
    p._group = g;
    p._hay = norm([p.title, p.desc, p.note, p.badgeLabel, g.name, (p.tags || []).join(' '), '홍보 이미지 홍보이미지'].join(' '));
  });
  D.folders.forEach(function (f) {
    f.files.forEach(function (x) {
      x._hay = norm([x.name, x.alias, x.sub, x.type, f.folderName, f.desc, (f.tags || []).join(' '), x.origName].join(' '));
    });
  });
  D.links.forEach(function (l) {
    l._hay = norm([l.name, l.note, l.sizeText, '드라이브 대용량 링크'].join(' '));
  });

  // ---------- 탭 ----------
  function renderTabs() {
    tabsEl.innerHTML = TABS.map(function (t) {
      var active = state.tab === t.key && !state.query;
      return '<button type="button" class="tab' + (active ? ' active' : '') + '" data-tab="' + t.key + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        (t.emoji ? '<span aria-hidden="true">' + t.emoji + '</span>' : '') +
        '<span>' + esc(t.label) + '</span>' +
        (t.n != null ? '<span class="n">' + t.n + '</span>' : '') +
        '</button>';
    }).join('');
  }

  // ---------- 홍보 이미지 ----------
  function badgeChip(value, label) {
    return '<button type="button" class="chip' + (state.badge === value ? ' active' : '') + '" data-badge="' + value + '">' + esc(label) + '</button>';
  }

  function promoCard(p) {
    return '<button type="button" class="promo-card" data-promo="' + p.id + '" aria-label="' + esc(p.title) + ' 크게 보기">' +
      '<span class="promo-thumb"><img src="' + p.thumb + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async" width="' + p.w + '" height="' + p.h + '"></span>' +
      '<span class="promo-body">' +
        '<span class="badge ' + (BADGE_CLASS[p.badge] || '') + '">' + esc(p.badgeLabel) + '</span>' +
        '<span class="promo-title">' + esc(p.title) + '</span>' +
      '</span>' +
    '</button>';
  }

  function promoCount(badge) {
    return D.promos.filter(function (p) { return p.badge === badge; }).length;
  }

  function promoSection() {
    var groupsHtml = D.groups.map(function (g) {
      var all = D.promos.filter(function (p) { return p.group === g.no; });
      var items = state.badge === 'all' ? all : all.filter(function (p) { return p.badge === state.badge; });
      if (!items.length) return '';
      return '<div class="promo-group" data-group="' + g.no + '">' +
        '<div class="group-head">' +
          '<div><h3>' + g.emoji + ' ' + esc(g.name) + ' <span class="count">' + items.length + (state.badge === 'all' ? '' : '/' + all.length) + '장</span></h3>' +
          '<p class="group-desc">' + esc(g.desc) + '</p></div>' +
          '<a class="btn-post" href="' + g.postUrl + '" target="_blank" rel="noopener">밴드 게시글 ↗</a>' +
        '</div>' +
        '<div class="promo-grid">' + items.map(promoCard).join('') + '</div>' +
      '</div>';
    }).join('');

    var shown = state.badge === 'all' ? D.promos.length : promoCount(state.badge);

    return '<section class="section" id="sec-promo">' +
      '<div class="section-head">' +
        '<h2 class="section-title">🎨 홍보·안내 이미지 <span class="count">' + shown + '장</span></h2>' +
        '<p class="section-desc">이미지를 탭하면 크게 보고 저장할 수 있습니다. 배지를 꼭 확인하세요.</p>' +
        '<div class="badge-filter" role="group" aria-label="배지로 거르기">' +
          badgeChip('all', '전체 ' + D.promos.length) +
          badgeChip('common', '공통용 ' + promoCount('common')) +
          badgeChip('mockup', '참고 시안 ' + promoCount('mockup')) +
          badgeChip('other', '타 센터 참고 ' + promoCount('other')) +
        '</div>' +
        '<div class="callout warn">✅ <b>공통용</b>은 바로 사용 · ⚠️ <b>참고 시안(연락처 교체)</b>은 채움수학·개인 연락처(010.2225.0942 등)가 들어 있어 원장님 학원 정보로 바꿔 사용 · 🚫 <b>타 센터 참고</b>는 다른 학원 홍보물이라 그대로 사용하지 마세요.</div>' +
      '</div>' +
      (groupsHtml || '<p class="empty">해당 배지의 이미지가 없습니다.</p>') +
    '</section>';
  }

  // ---------- 대용량 드라이브 링크 ----------
  function linkCard(l) {
    return '<a class="link-card" href="' + l.url + '" target="_blank" rel="noopener">' +
      '<span class="link-top"><span class="link-name">' + esc(l.name) + '</span><span class="link-size">' + esc(l.sizeText) + '</span></span>' +
      '<span class="link-note">' + esc(l.note) + ' · 용량이 커서 밴드 대신 드라이브에 보관</span>' +
      '<span class="btn-gold">☁️ 드라이브에서 열기 ↗</span>' +
    '</a>';
  }

  function linksSection(list, title, desc) {
    return '<section class="section">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + title + ' <span class="count">' + list.length + '개</span></h2>' +
        '<p class="section-desc">' + desc + '</p>' +
      '</div>' +
      list.map(linkCard).join('') +
    '</section>';
  }

  // ---------- 파일 카드 ----------
  function fileCard(x, f) {
    var tc = TYPE_CLASS[x.type] || 't-file';
    return '<a class="file-card" href="' + x.url + '" target="_blank" rel="noopener">' +
      '<span class="ftype ' + tc + '">' + esc(x.type) + '</span>' +
      '<span class="fmeta">' +
        '<span class="fname">' + esc(x.name) + '</span>' +
        (x.alias ? '<span class="falias">📝 ' + esc(x.alias) + '</span>' : '') +
        '<span class="fmeta-line">' + esc(f.folderName) + (x.sub ? ' · ' + esc(x.sub) : '') + ' · ' + esc(x.sizeText) + '</span>' +
      '</span>' +
      '<span class="btn-drive">드라이브에서 열기 ↗</span>' +
    '</a>';
  }

  function kakaoNote(f) {
    if (!f.hasKakao) return '';
    return '<div class="callout">💬 <code>KakaoTalk_...</code> 이름의 파일 ' + f.kakaoCount + '개는 카카오톡에서 받은 원본 이름 그대로입니다. ' +
      '밴드 파일함은 <b>파일 이름 변경 기능이 없어</b>(폴더 이름만 변경 가능) 이름은 그대로 두고, 각 파일 아래에 어떤 자료인지 적어 두었습니다.</div>';
  }

  function folderSection(f) {
    var h = '<section class="section" id="sec-' + f.folderId + '">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + f.emoji + ' ' + esc(f.folderName) + ' <span class="count">' + f.count + '개</span></h2>' +
        '<p class="section-desc">' + esc(f.desc) + '</p>' +
        '<a class="btn-folder" href="' + f.folderUrl + '" target="_blank" rel="noopener">📁 밴드 폴더 바로 열기 ↗</a>' +
      '</div>' + kakaoNote(f) +
      f.links.map(linkCard).join('');

    if (f.subOrder && f.subOrder.length) {
      f.subOrder.forEach(function (sub) {
        var items = f.files.filter(function (x) { return x.sub === sub; });
        if (!items.length) return;
        var label = (f.subLabel && f.subLabel[sub]) || sub || '기본 매뉴얼';
        h += '<h3 class="subhead">' + esc(label) + ' <span class="count">' + items.length + '개</span></h3>' +
          '<div class="file-list">' + items.map(function (x) { return fileCard(x, f); }).join('') + '</div>';
      });
    } else {
      h += '<div class="file-list">' + f.files.map(function (x) { return fileCard(x, f); }).join('') + '</div>';
    }
    return h + '</section>';
  }

  function emptyFolderNote() {
    var e = D.emptyFolder;
    return '<section class="section"><div class="callout">📂 <b>' + esc(e.folderName) + '</b> (0개) — ' + esc(e.desc) +
      ' <a href="' + e.folderUrl + '" target="_blank" rel="noopener">밴드 폴더 열기 ↗</a></div></section>';
  }

  // ---------- 전체 탭 ----------
  function quickTiles() {
    var tiles = [
      { key: 'promo', e: '🎨', label: '홍보이미지', sub: D.promos.length + '장' },
      { key: 'manual', e: '🚀', label: '신규원장', sub: countByKey('manual') + '개' },
      { key: 'notice', e: '📢', label: '본사공지', sub: countByKey('notice') + '개' },
      { key: 'class', e: '📚', label: '수업·답지', sub: countByKey('class') + '개' },
      { key: 'pr', e: '📣', label: '홍보·설명회', sub: countByKey('pr') + '개' },
      { key: 'meeting', e: '🗓', label: '본부회의', sub: countByKey('meeting') + '개' }
    ];
    return '<div class="quick-grid">' + tiles.map(function (t) {
      return '<button type="button" class="quick-tile" data-goto="' + t.key + '">' +
        '<span class="qe" aria-hidden="true">' + t.e + '</span><b>' + t.label + '</b><span>' + t.sub + '</span></button>';
    }).join('') + '</div>';
  }

  function viewAll() {
    var h = quickTiles() + promoSection();
    ['manual', 'notice', 'class', 'pr', 'meeting'].forEach(function (key) {
      folderByKey(key).forEach(function (f) { h += folderSection(f); });
    });
    h += emptyFolderNote();
    h += linksSection(D.links, '📦 대용량 드라이브 자료 모아보기', '용량이 커서 밴드에 직접 올리지 않은 자료 6개입니다. 드라이브에서 바로 열거나 내려받으세요.');
    return h;
  }

  function viewTab(key) {
    if (key === 'all') return viewAll();
    if (key === 'promo') return promoSection();
    var h = '';
    folderByKey(key).forEach(function (f) { h += folderSection(f); });
    return h;
  }

  // ---------- 검색 ----------
  function searchView() {
    var q = state.query;
    var tokens = q.split(/\s+/).map(norm).filter(Boolean);
    function m(hay) { return tokens.every(function (t) { return hay.indexOf(t) !== -1; }); }

    var promos = D.promos.filter(function (p) { return m(p._hay); });
    var fileHits = [];
    D.folders.forEach(function (f) {
      f.files.forEach(function (x) { if (m(x._hay)) fileHits.push({ f: f, x: x }); });
    });
    var links = D.links.filter(function (l) { return m(l._hay); });
    var posts = D.groups.filter(function (g) { return m(g._hay); });
    var total = promos.length + fileHits.length + links.length + posts.length;

    var h = '<div class="search-summary">' +
      '<h2 class="section-title">🔎 “' + esc(q) + '” 검색 결과 <span class="count">' + total + '개</span></h2>' +
      '<button type="button" class="chip" id="btnClearSearch">검색어 지우기 ✕</button>' +
    '</div>';

    if (!total) {
      return h + '<div class="empty-box">검색 결과가 없습니다.<br><b>답지, 국어, 겨울방학, 전단지, 교재표, 회의</b>처럼 짧은 키워드로 다시 찾아보세요.</div>';
    }

    if (promos.length) {
      h += '<section class="section"><h3 class="subhead">🎨 홍보 이미지 <span class="count">' + promos.length + '장</span></h3>' +
        '<div class="promo-grid">' + promos.map(promoCard).join('') + '</div></section>';
    }

    if (fileHits.length) {
      var byFolder = [];
      var index = {};
      fileHits.forEach(function (hit) {
        var name = hit.f.folderName;
        if (!index[name]) { index[name] = { f: hit.f, items: [] }; byFolder.push(index[name]); }
        index[name].items.push(hit.x);
      });
      byFolder.forEach(function (grp) {
        h += '<section class="section"><h3 class="subhead">' + grp.f.emoji + ' ' + esc(grp.f.folderName) + ' <span class="count">' + grp.items.length + '개</span></h3>' +
          '<div class="file-list">' + grp.items.map(function (x) { return fileCard(x, grp.f); }).join('') + '</div></section>';
      });
    }

    if (links.length) {
      h += '<section class="section"><h3 class="subhead">☁️ 대용량 드라이브 링크 <span class="count">' + links.length + '개</span></h3>' +
        links.map(linkCard).join('') + '</section>';
    }

    if (posts.length) {
      h += '<section class="section"><h3 class="subhead">📣 밴드 홍보 이미지 게시글 <span class="count">' + posts.length + '편</span></h3>' +
        posts.map(function (g) {
          return '<a class="link-card" href="' + g.postUrl + '" target="_blank" rel="noopener">' +
            '<span class="link-top"><span class="link-name">' + esc(g.postTitle) + '</span><span class="link-size">' + g.count + '장</span></span>' +
            '<span class="link-note">' + esc(g.desc) + '</span><span class="btn-gold">밴드 게시글 보기 ↗</span></a>';
        }).join('') + '</section>';
    }
    return h;
  }

  // ---------- 렌더 ----------
  function render() {
    renderTabs();
    if (state.query) {
      mainEl.innerHTML = searchView();
    } else {
      mainEl.innerHTML = viewTab(state.tab);
    }
    searchClear.hidden = !state.query;
  }

  function switchTab(key) {
    state.tab = key;
    state.query = '';
    state.badge = 'all';
    searchInput.value = '';
    render();
    var y = mainEl.getBoundingClientRect().top + window.pageYOffset - stickyBar.offsetHeight - 4;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }

  function clearSearch() {
    state.query = '';
    searchInput.value = '';
    render();
    searchInput.focus();
  }

  // ---------- 모달 ----------
  var modalImg = $('#modalImg');
  var modalBadge = $('#modalBadge');
  var modalTitle = $('#modalTitle');
  var modalDesc = $('#modalDesc');
  var modalNote = $('#modalNote');
  var modalDownload = $('#modalDownload');
  var modalPost = $('#modalPost');
  var modalPrev = $('#modalPrev');
  var modalNext = $('#modalNext');
  var modalImgWrap = $('#modalImgWrap');

  function currentPromo() {
    if (state.modalPos < 0) return null;
    var id = state.modalList[state.modalPos];
    for (var i = 0; i < D.promos.length; i++) if (D.promos[i].id === id) return D.promos[i];
    return null;
  }

  function fillModal(p) {
    modalImg.src = p.img;
    modalImg.alt = p.title;
    modalBadge.className = 'badge ' + (BADGE_CLASS[p.badge] || '');
    modalBadge.textContent = p.badgeLabel;
    modalTitle.textContent = p.title;
    modalDesc.textContent = p.desc;
    if (p.note) { modalNote.textContent = '⚠️ ' + p.note; modalNote.hidden = false; }
    else { modalNote.hidden = true; modalNote.textContent = ''; }
    modalDownload.href = p.img;
    modalDownload.setAttribute('download', p.downloadName);
    var g = p._group || groupByNo[p.group];
    if (g) { modalPost.href = g.postUrl; modalPost.textContent = g.emoji + ' ' + g.postTitle + ' — 밴드 게시글 보기 ↗'; }
    var multi = state.modalList.length > 1;
    modalPrev.disabled = !multi;
    modalNext.disabled = !multi;
    document.title = p.title + ' · 공필왕 수원본부 자료실';
  }

  function preloadNeighbors() {
    if (state.modalList.length < 2) return;
    [1, -1].forEach(function (d) {
      var i = (state.modalPos + d + state.modalList.length) % state.modalList.length;
      var p = D.promos.find(function (x) { return x.id === state.modalList[i]; });
      if (p) { var im = new Image(); im.src = p.img; }
    });
  }

  function openModal(id) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.promo-card[data-promo]'));
    var ids = [];
    cards.forEach(function (el) { if (ids.indexOf(el.dataset.promo) === -1) ids.push(el.dataset.promo); });
    if (ids.indexOf(id) === -1) ids = [id];
    state.modalList = ids;
    state.modalPos = ids.indexOf(id);
    fillModal(currentPromo());
    modalEl.classList.add('open');
    modalEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    preloadNeighbors();
  }

  function closeModal() {
    modalEl.classList.remove('open');
    modalEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    state.modalPos = -1;
    document.title = '공필왕 수원본부 자료실';
    modalImg.removeAttribute('src');
  }

  function moveModal(delta) {
    if (state.modalList.length < 2) return;
    state.modalPos = (state.modalPos + delta + state.modalList.length) % state.modalList.length;
    fillModal(currentPromo());
    preloadNeighbors();
  }

  // ---------- 이벤트 ----------
  document.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }

    var gotoBtn = e.target.closest('[data-goto]');
    if (gotoBtn) { switchTab(gotoBtn.dataset.goto); return; }

    var badgeBtn = e.target.closest('[data-badge]');
    if (badgeBtn && !state.query) { state.badge = badgeBtn.dataset.badge; render(); return; }

    var promoBtn = e.target.closest('[data-promo]');
    if (promoBtn) { openModal(promoBtn.dataset.promo); return; }

    if (e.target.closest('#btnClearSearch')) { clearSearch(); return; }
  });

  searchInput.addEventListener('input', function () {
    state.query = searchInput.value.trim();
    render();
  });

  searchClear.addEventListener('click', function () {
    state.query = '';
    searchInput.value = '';
    render();
    searchInput.focus();
  });

  $('#modalClose').addEventListener('click', closeModal);
  $('#modalBackdrop').addEventListener('click', closeModal);
  modalPrev.addEventListener('click', function () { moveModal(-1); });
  modalNext.addEventListener('click', function () { moveModal(1); });

  document.addEventListener('keydown', function (e) {
    if (!modalEl.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft') moveModal(-1);
    else if (e.key === 'ArrowRight') moveModal(1);
  });

  // 모바일 좌우 스와이프로 이전/다음 이미지
  var touchX = null, touchY = null;
  modalImgWrap.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  modalImgWrap.addEventListener('touchend', function (e) {
    if (touchX == null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    var dy = e.changedTouches[0].clientY - touchY;
    touchX = null; touchY = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) moveModal(dx < 0 ? 1 : -1);
  }, { passive: true });

  render();
})();
