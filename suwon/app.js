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

  var state = { tab: 'all', query: '', modalList: [], modalPos: -1, manualOpen: {} };

  var TYPE_CLASS = { PDF: 't-pdf', JPG: 't-img', PNG: 't-img', HWP: 't-hwp', PPTX: 't-ppt', ZIP: 't-zip' };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  }

  // ---------- 단색 선 아이콘 (SVG · 24 그리드) ----------
  var ICON_PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    palette: '<path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 22 10.7C22 6 17.5 2 12 2Z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    megaphone: '<path d="m3 11 18-5v12L3 13v-2z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    'book-open': '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    presentation: '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    'folder-open': '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
    archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
    store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
    'message-circle': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01Z"/>'
  };

  var WARN_TEXT = '연락처·수강료를 바꿔 사용하세요';

  function ic(name, cls) {
    var p = ICON_PATHS[name] || ICON_PATHS.folder;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  function folderByKey(key) {
    return D.folders.filter(function (f) { return f.key === key; });
  }

  function countByKey(key) {
    return folderByKey(key).reduce(function (n, f) { return n + f.count; }, 0);
  }

  function folderIcon(f) {
    return (f && f.icon) || 'folder';
  }

  var TABS = [
    { key: 'all', label: '전체' },
    { key: 'promo', icon: 'palette', label: '홍보이미지', n: D.promos.length },
    { key: 'manual', icon: 'rocket', label: '신규원장', n: countByKey('manual') },
    { key: 'notice', icon: 'megaphone', label: '본사공지', n: countByKey('notice') },
    { key: 'class', icon: 'book-open', label: '수업·답지', n: countByKey('class') },
    { key: 'pr', icon: 'file-text', label: '홍보 문서', n: countByKey('pr') },
    { key: 'meeting', icon: 'calendar', label: '본부회의', n: countByKey('meeting') }
  ];

  // ---------- 신규원장 매뉴얼 3묶음 ----------
  function buildManualBuckets(f) {
    var cfg = D.manualBuckets || [];
    var used = {};
    var out = cfg.map(function (b) {
      var parts = [];
      var count = 0;
      (b.subs || []).forEach(function (sub) {
        var items = f.files.filter(function (x) { return x.sub === sub && !used[x.id]; });
        if (!items.length) return;
        items.forEach(function (x) { used[x.id] = true; });
        count += items.length;
        parts.push({ label: (f.subLabel && f.subLabel[sub]) || sub, items: items });
      });
      var loose = (b.files || []).map(function (name) {
        return f.files.filter(function (x) { return x.name === name; })[0];
      }).filter(function (x) { return x && !used[x.id]; });
      if (loose.length) {
        loose.forEach(function (x) { used[x.id] = true; });
        count += loose.length;
        parts.push({ label: b.fileLabel || '기타', items: loose });
      }
      return { key: b.key, icon: b.icon || 'folder', title: b.title, short: b.short || '', parts: parts, count: count };
    });
    var rest = f.files.filter(function (x) { return !used[x.id]; });
    if (rest.length) {
      out.push({ key: 'etc', icon: 'file-text', title: '기타', short: '분류되지 않은 자료', parts: [{ label: '기타', items: rest }], count: rest.length });
    }
    return out.filter(function (b) { return b.count > 0; });
  }

  // ---------- 검색 색인 ----------
  var groupByNo = {};
  D.groups.forEach(function (g) {
    groupByNo[g.no] = g;
    g._hay = norm([g.name, g.desc, '홍보 이미지'].join(' '));
  });
  D.promos.forEach(function (p) {
    var g = groupByNo[p.group] || { name: '' };
    p._group = g;
    p._hay = norm([p.title, p.desc, p.note, g.name, (p.tags || []).join(' '), '홍보 이미지 홍보이미지'].join(' '));
  });
  D.folders.forEach(function (f) {
    f._buckets = (f.key === 'manual' && D.manualBuckets && D.manualBuckets.length) ? buildManualBuckets(f) : null;
    var bucketByFile = {};
    if (f._buckets) {
      f._buckets.forEach(function (b) {
        b.parts.forEach(function (p) {
          p.items.forEach(function (x) { bucketByFile[x.id] = b; });
        });
      });
    }
    var aliasWords = (f.key === 'pr' ? '홍보 문서 홍보문서' : '');
    f.files.forEach(function (x) {
      var b = bucketByFile[x.id];
      x._hay = norm([x.name, x.alias, x.title, x.sub, x.type, f.folderName, f.desc, (f.tags || []).join(' '), x.origName, aliasWords, b ? b.title + ' ' + b.short : ''].join(' '));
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
        (t.icon ? ic(t.icon) : '') +
        '<span>' + esc(t.label) + '</span>' +
        (t.n != null ? '<span class="n">' + t.n + '</span>' : '') +
        '</button>';
    }).join('');
  }

  // ---------- 홍보 이미지 ----------
  function promoCard(p) {
    return '<button type="button" class="promo-card" data-promo="' + p.id + '" aria-label="' + esc(p.title) + ' 크게 보기">' +
      '<span class="promo-thumb"><img src="' + p.thumb + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async" width="' + p.w + '" height="' + p.h + '"></span>' +
      '<span class="promo-body">' +
        '<span class="promo-title">' + esc(p.title) + '</span>' +
      '</span>' +
    '</button>';
  }

  function promoSection() {
    var groupsHtml = D.groups.map(function (g) {
      var items = D.promos.filter(function (p) { return p.group === g.no; });
      if (!items.length) return '';
      return '<div class="promo-group" data-group="' + g.no + '">' +
        '<div class="group-head">' +
          '<div><h3><span class="group-num">' + g.no + '</span> ' + esc(g.name) + ' <span class="count">' + items.length + '장</span></h3>' +
          '<p class="group-desc">' + esc(g.desc) + '</p></div>' +
        '</div>' +
        '<div class="promo-grid">' + items.map(promoCard).join('') + '</div>' +
      '</div>';
    }).join('');

    return '<section class="section" id="sec-promo">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + ic('palette') + ' 홍보 이미지 <span class="count">' + D.promos.length + '장</span></h2>' +
        '<p class="section-desc">이미지를 탭하면 크게 보고 저장할 수 있습니다.</p>' +
      '</div>' +
      groupsHtml +
    '</section>';
  }

  // ---------- 대용량 드라이브 링크 (일반 파일 카드와 같은 흰 카드) ----------
  function linkFolderName(l, f) {
    if (f && f.folderName) return f.folderName;
    var fs = folderByKey(l.key);
    return fs.length ? fs[0].folderName : (l.note || '드라이브');
  }

  function linkType(name) {
    var m = /\.([A-Za-z0-9]{1,6})$/.exec(String(name || ''));
    return m ? m[1].toUpperCase() : 'FILE';
  }

  function linkCard(l, f) {
    var type = linkType(l.name);
    var tc = TYPE_CLASS[type] || 't-file';
    return '<a class="file-card' + (l.badge ? ' pinned' : '') + '" href="' + l.url + '" target="_blank" rel="noopener">' +
      '<span class="ftype ' + tc + '">' + esc(type) + '</span>' +
      '<span class="fmeta">' +
        (l.badge ? '<span class="pin-badge">' + ic('star', 'ic-xs') + '<span>' + esc(l.badge) + '</span></span>' : '') +
        '<span class="fname">' + esc(dispName(l.name)) + '</span>' +
        '<span class="fmeta-line">' + esc(linkFolderName(l, f)) + ' · ' + esc(l.sizeText) + '</span>' +
      '</span>' +
      '<span class="btn-drive">드라이브에서 열기 ' + ic('external', 'ic-sm') + '</span>' +
    '</a>';
  }

  function linksSection(list, icon, title, desc) {
    return '<section class="section">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + ic(icon) + ' ' + title + ' <span class="count">' + list.length + '개</span></h2>' +
        '<p class="section-desc">' + desc + '</p>' +
      '</div>' +
      '<div class="file-list">' + list.map(function (l) { return linkCard(l); }).join('') + '</div>' +
    '</section>';
  }

  // ---------- 파일 카드 ----------
  function dispName(n) {
    // 화면 표시용: '파일.pdf.pdf'처럼 확장자가 두 번 겹친 이름은 한 번만 표시
    return String(n == null ? '' : n).replace(/(\.[A-Za-z0-9]{1,6})\1$/, '$1');
  }

  function fileCard(x, f, tag) {
    var tc = TYPE_CLASS[x.type] || 't-file';
    var orig = dispName(x.name);
    // 한글 설명(alias)이 있으면 그것을 큰 제목으로 올리고, 원래 파일명은 작게 남긴다
    var title = x.title || orig;
    return '<a class="file-card' + (x.warn ? ' has-warn' : '') + '" href="' + x.url + '" target="_blank" rel="noopener">' +
      '<span class="ftype ' + tc + '">' + esc(x.type) + '</span>' +
      '<span class="fmeta">' +
        '<span class="fname">' + esc(title) + '</span>' +
        (x.warn ? '<span class="warn-chip">' + ic('alert', 'ic-xs') + '<span>' + WARN_TEXT + '</span></span>' : '') +
        (x.title && orig && orig !== title ? '<span class="forig">' + esc(orig) + '</span>' : '') +
        '<span class="fmeta-line">' + (tag ? '<span class="recent-tag">' + esc(tag) + '</span>' : '') + esc(f.folderName) + (x.sub ? ' · ' + esc(x.sub) : '') + ' · ' + esc(x.sizeText) + '</span>' +
      '</span>' +
      '<span class="btn-drive">드라이브에서 열기 ' + ic('external', 'ic-sm') + '</span>' +
    '</a>';
  }

  function manualDetails(f, defaultOpenKey) {
    return f._buckets.map(function (b) {
      var isOpen = Object.prototype.hasOwnProperty.call(state.manualOpen, b.key) ? state.manualOpen[b.key] : (b.key === defaultOpenKey);
      return '<details class="manual-group" data-bucket="' + esc(b.key) + '"' + (isOpen ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="mg-icon" aria-hidden="true">' + ic(b.icon) + '</span>' +
          '<span class="mg-text">' +
            '<span class="mg-title">' + esc(b.title) + ' <span class="count">' + b.count + '개</span></span>' +
            '<span class="mg-sub">' + esc(b.short) + '</span>' +
          '</span>' +
          ic('chevron-down', 'mg-chev') +
        '</summary>' +
        '<div class="manual-body">' +
          b.parts.map(function (p) {
            return '<h4 class="subhead">' + esc(p.label) + ' <span class="count">' + p.items.length + '개</span></h4>' +
              '<div class="file-list">' + p.items.map(function (x) { return fileCard(x, f); }).join('') + '</div>';
          }).join('') +
        '</div>' +
      '</details>';
    }).join('');
  }

  function folderSection(f, opts) {
    var h = '<section class="section" id="sec-' + f.folderId + '">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + ic(folderIcon(f)) + ' ' + esc(f.folderName) + ' <span class="count">' + f.count + '개</span></h2>' +
        '<p class="section-desc">' + esc(f.desc) + '</p>' +
        (f._buckets ? '<p class="bucket-summary">' + f._buckets.map(function (b) { return esc(b.title) + ' ' + b.count + '개'; }).join(' · ') + '</p>' : '') +
        '<a class="btn-folder" href="' + f.folderUrl + '" target="_blank" rel="noopener">' + ic('folder') + ' 밴드 폴더 바로 열기 ' + ic('external', 'ic-sm') + '</a>' +
      '</div>';

    if (f.links && f.links.length) {
      h += '<div class="file-list">' + f.links.map(function (l) { return linkCard(l, f); }).join('') + '</div>';
    }

    if (f._buckets) {
      h += manualDetails(f, opts && opts.openFirst ? f._buckets[0].key : null);
    } else if (f.subOrder && f.subOrder.length) {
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
    return '<section class="section"><div class="callout">' + ic('folder-open') + '<b>' + esc(e.folderName) + '</b> (0개) — ' + esc(e.desc) +
      ' <a href="' + e.folderUrl + '" target="_blank" rel="noopener">밴드 폴더 열기 ' + ic('external', 'ic-xs') + '</a></div></section>';
  }

  // ---------- 새 자료 (HUB_DATA.recent) ----------
  function findRecent(e) {
    if (!e) return null;
    var tag = e.tag || '최근 정리';
    if (e.type === 'promo') {
      var p = D.promos.filter(function (x) { return x.id === e.id; })[0];
      return p ? { kind: 'promo', p: p, tag: tag } : null;
    }
    if (e.type === 'file') {
      var order = D.folders.filter(function (f) { return f.key === e.folder; });
      D.folders.forEach(function (f) { if (order.indexOf(f) === -1) order.push(f); });
      for (var i = 0; i < order.length; i++) {
        var f = order[i];
        var x = f.files.filter(function (y) { return y.id === e.id; })[0];
        if (x) return { kind: 'file', f: f, x: x, tag: tag };
      }
      return null;
    }
    if (e.type === 'link') {
      var l = D.links.filter(function (y) { return y.id === e.id; })[0];
      return l ? { kind: 'link', l: l, tag: tag } : null;
    }
    return null;
  }

  function recentPromoCard(p, tag) {
    return '<button type="button" class="file-card recent-card recent-promo" data-promo="' + p.id + '" aria-label="' + esc(p.title) + ' 크게 보기">' +
      '<span class="recent-thumb"><img src="' + p.thumb + '" alt="" loading="lazy" decoding="async" width="' + p.w + '" height="' + p.h + '"></span>' +
      '<span class="fmeta">' +
        '<span class="fname">' + esc(p.title) + '</span>' +
        '<span class="fmeta-line"><span class="recent-tag">' + esc(tag) + '</span>홍보 이미지</span>' +
      '</span>' +
      '<span class="btn-drive">크게 보기 ' + ic('image', 'ic-sm') + '</span>' +
    '</button>';
  }

  function recentSection() {
    var items = (D.recent || []).map(findRecent).filter(Boolean);
    if (!items.length) return '';
    var cards = items.map(function (it) {
      if (it.kind === 'promo') return recentPromoCard(it.p, it.tag);
      if (it.kind === 'link') {
        var f = folderByKey(it.l.key)[0] || null;
        var card = linkCard(it.l, f);
        if (it.tag) card = card.replace('<span class="fmeta-line">', '<span class="fmeta-line"><span class="recent-tag">' + esc(it.tag) + '</span>');
        return card;
      }
      return fileCard(it.x, it.f, it.tag);
    }).join('');
    return '<section class="section" id="sec-recent">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + ic('sparkles') + ' 새 자료 <span class="count">' + items.length + '개</span></h2>' +
        '<p class="section-desc">최근에 정리·올린 자료입니다.</p>' +
      '</div>' +
      '<div class="file-list">' + cards + '</div>' +
    '</section>';
  }

  // ---------- 전체 탭 ----------
  function quickTiles() {
    var tiles = [
      { key: 'promo', icon: 'palette', label: '홍보이미지', sub: D.promos.length + '장' },
      { key: 'manual', icon: 'rocket', label: '신규원장', sub: countByKey('manual') + '개' },
      { key: 'notice', icon: 'megaphone', label: '본사공지', sub: countByKey('notice') + '개' },
      { key: 'class', icon: 'book-open', label: '수업·답지', sub: countByKey('class') + '개' },
      { key: 'pr', icon: 'file-text', label: '홍보 문서', sub: countByKey('pr') + '개' },
      { key: 'meeting', icon: 'calendar', label: '본부회의', sub: countByKey('meeting') + '개' }
    ];
    return '<div class="quick-grid">' + tiles.map(function (t) {
      return '<button type="button" class="quick-tile" data-goto="' + t.key + '">' +
        '<span class="qi" aria-hidden="true">' + ic(t.icon) + '</span><b>' + t.label + '</b><span>' + t.sub + '</span></button>';
    }).join('') + '</div>';
  }

  function viewAll() {
    var h = quickTiles() + recentSection() + promoSection();
    ['manual', 'notice', 'class', 'pr', 'meeting'].forEach(function (key) {
      folderByKey(key).forEach(function (f) { h += folderSection(f); });
    });
    h += emptyFolderNote();
    h += linksSection(D.links, 'archive', '대용량 드라이브 자료 모아보기', '용량이 커서 밴드에 직접 올리지 않은 자료 ' + D.links.length + '개입니다. 드라이브에서 바로 열거나 내려받으세요.');
    return h;
  }

  function viewTab(key) {
    if (key === 'all') return viewAll();
    if (key === 'promo') return promoSection();
    var h = '';
    if (key === 'manual') {
      h += '<div class="manual-tools"><button type="button" class="chip" id="btnManualAll"></button></div>';
    }
    folderByKey(key).forEach(function (f) { h += folderSection(f, { openFirst: key === 'manual' }); });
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
    var total = promos.length + fileHits.length + links.length;

    var h = '<div class="search-summary">' +
      '<h2 class="section-title">' + ic('search') + ' “' + esc(q) + '” 검색 결과 <span class="count">' + total + '개</span></h2>' +
      '<button type="button" class="chip" id="btnClearSearch">' + ic('x') + ' 검색어 지우기</button>' +
    '</div>';

    if (!total) {
      return h + '<div class="empty-box">검색 결과가 없습니다.<br><b>답지, 국어, 겨울방학, 전단지, 교재표, 회의</b>처럼 짧은 키워드로 다시 찾아보세요.</div>';
    }

    if (promos.length) {
      h += '<section class="section"><h3 class="subhead">' + ic('palette') + ' 홍보 이미지 <span class="count">' + promos.length + '장</span></h3>' +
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
        h += '<section class="section"><h3 class="subhead">' + ic(folderIcon(grp.f)) + ' ' + esc(grp.f.folderName) + ' <span class="count">' + grp.items.length + '개</span></h3>' +
          '<div class="file-list">' + grp.items.map(function (x) { return fileCard(x, grp.f); }).join('') + '</div></section>';
      });
    }

    if (links.length) {
      h += '<section class="section"><h3 class="subhead">' + ic('cloud') + ' 대용량 드라이브 링크 <span class="count">' + links.length + '개</span></h3>' +
        '<div class="file-list">' + links.map(function (l) { return linkCard(l); }).join('') + '</div></section>';
    }

    return h;
  }

  // ---------- 렌더 ----------
  function syncManualToggleBtn() {
    var btn = $('#btnManualAll');
    if (!btn) return;
    var ds = Array.prototype.slice.call(mainEl.querySelectorAll('details.manual-group'));
    var allOpen = ds.length > 0 && ds.every(function (d) { return d.open; });
    btn.innerHTML = ic(allOpen ? 'chevron-up' : 'chevron-down') + '<span>' + (allOpen ? '모두 접기' : '모두 펼치기') + '</span>';
    btn.setAttribute('aria-pressed', allOpen ? 'true' : 'false');
  }

  function render() {
    renderTabs();
    if (state.query) {
      mainEl.innerHTML = searchView();
    } else {
      mainEl.innerHTML = viewTab(state.tab);
    }
    searchClear.hidden = !state.query;
    syncManualToggleBtn();
  }

  function switchTab(key) {
    state.tab = key;
    state.query = '';
    state.manualOpen = {};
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
  var modalTitle = $('#modalTitle');
  var modalDesc = $('#modalDesc');
  var modalNote = $('#modalNote');
  var modalDownload = $('#modalDownload');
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
    modalTitle.textContent = p.title;
    modalDesc.textContent = p.desc;
    if (p.warn || p.note) {
      var noteHtml = '';
      if (p.warn) noteHtml += '<span class="modal-warn">' + ic('alert', 'ic-sm') + '<b>' + WARN_TEXT + '</b></span>';
      if (p.note) noteHtml += '<span class="modal-note-text">' + (p.warn ? '' : ic('alert', 'ic-sm')) + '<span>' + esc(p.note) + '</span></span>';
      modalNote.className = 'modal-note' + (p.warn ? ' warn' : '');
      modalNote.innerHTML = noteHtml;
      modalNote.hidden = false;
    } else {
      modalNote.hidden = true;
      modalNote.innerHTML = '';
    }
    modalDownload.href = p.img;
    modalDownload.setAttribute('download', p.downloadName);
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
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-promo]'));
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

    var promoBtn = e.target.closest('[data-promo]');
    if (promoBtn) { openModal(promoBtn.dataset.promo); return; }

    if (e.target.closest('#btnClearSearch')) { clearSearch(); return; }

    if (e.target.closest('#btnManualAll')) {
      var ds = Array.prototype.slice.call(mainEl.querySelectorAll('details.manual-group'));
      var allOpen = ds.length > 0 && ds.every(function (d) { return d.open; });
      ds.forEach(function (d) {
        d.open = !allOpen;
        state.manualOpen[d.dataset.bucket] = !allOpen;
      });
      syncManualToggleBtn();
      return;
    }
  });

  mainEl.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d && d.matches && d.matches('details.manual-group')) {
      state.manualOpen[d.dataset.bucket] = d.open;
      syncManualToggleBtn();
    }
  }, true);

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
