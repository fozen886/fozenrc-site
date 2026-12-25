/* 产品列表页：类目筛选 + 分页（静态站，纯前端，SEO 友好） */
(function () {
  var nav = document.getElementById('catNav');
  var grid = document.querySelector('.plist-items');
  var pager = document.getElementById('pager');
  if (!nav || !grid || !pager) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll('.plist-card'));
  var pageSize = Number(grid.getAttribute('data-page-size')) || 9;
  var cat = 'all';
  var page = 1;
  var kw = '';

  function decoded(v) {
    try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; }
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function readQuery() {
    var m = location.search.match(/[?&]q=([^&]*)/);
    kw = m ? decoded(m[1].replace(/\+/g, ' ')).trim() : '';
  }
  readQuery();

  function readHash() {
    var h = location.hash.replace(/^#/, '');
    var params = {};
    h.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv[0]) params[kv[0]] = decoded(kv[1] || '');
    });
    if (params.cat) cat = params.cat;
    page = Math.max(1, parseInt(params.page, 10) || 1);
  }

  function writeHash() {
    var q = 'cat=' + encodeURIComponent(cat) + '&page=' + page;
    var search = kw ? '?q=' + encodeURIComponent(kw) : '';
    history.replaceState(null, '', location.pathname + search + '#' + q);
  }

  function apply() {
    var needle = kw.toLowerCase();
    var visible = cards.filter(function (c) {
      var catOk = cat === 'all' || c.getAttribute('data-cat') === cat;
      var textOk = !needle || (c.textContent || '').toLowerCase().indexOf(needle) !== -1 ||
        (c.getAttribute('data-cat') || '').toLowerCase().indexOf(needle) !== -1;
      return catOk && textOk;
    });
    var pages = Math.max(1, Math.ceil(visible.length / pageSize));
    if (page > pages) page = pages;

    // 搜索结果提示条
    var notice = document.getElementById('searchNotice');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'searchNotice';
      notice.style.cssText = 'margin:0 0 16px;padding:10px 14px;background:#eef6ff;border-left:3px solid #2563eb;font-size:13px;color:#1e3a8a;';
      grid.parentNode.insertBefore(notice, grid);
    }
    if (kw) {
      notice.style.display = '';
      notice.innerHTML = 'Search results for "<b>' + esc(kw) + '</b>" — ' + visible.length +
        ' product' + (visible.length === 1 ? '' : 's') +
        ' &nbsp;<a href="products.html" style="color:#2563eb;text-decoration:underline;">Clear search</a>';
    } else {
      notice.style.display = 'none';
    }

    cards.forEach(function (c) { c.style.display = 'none'; });
    visible.slice((page - 1) * pageSize, page * pageSize).forEach(function (c) {
      c.style.display = '';
    });

    // 类目高亮
    Array.prototype.forEach.call(nav.querySelectorAll('a[data-cat]'), function (a) {
      a.classList.toggle('active', a.getAttribute('data-cat') === cat);
    });

    // 页码按钮：页数多时只显示当前页附近的窗口
    var box = pager.querySelector('#pageNumbers');
    if (box) {
      var nums = [];
      if (pages <= 7) {
        for (var i = 1; i <= pages; i++) nums.push(i);
      } else {
        var set = {};
        [1, pages, page - 1, page, page + 1].forEach(function (n) {
          if (n >= 1 && n <= pages) set[n] = true;
        });
        if (page <= 3) [2, 3, 4].forEach(function (n) { if (n <= pages) set[n] = true; });
        if (page >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach(function (n) { if (n >= 1) set[n] = true; });
        nums = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
        var withDots = [];
        nums.forEach(function (n, i) {
          if (i > 0 && n - nums[i - 1] > 1) withDots.push('...');
          withDots.push(n);
        });
        nums = withDots;
      }
      box.innerHTML = nums
        .map(function (n) {
          return n === '...'
            ? '<span>...</span>'
            : '<a href="#" data-page="' + n + '" class="' + (n === page ? 'active' : '') + '">' + n + '</a>';
        })
        .join('');
    }
    var prev = pager.querySelector('a[data-nav="prev"]');
    var next = pager.querySelector('a[data-nav="next"]');
    if (prev) { prev.style.visibility = page > 1 ? '' : 'hidden'; }
    if (next) { next.style.visibility = page < pages ? '' : 'hidden'; }

    var goInput = pager.querySelector('input[data-go]');
    if (goInput) { goInput.max = pages; goInput.value = page; }

    var empty = grid.querySelector('.plist-empty');
    if (!visible.length) {
      if (!empty) {
        empty = document.createElement('div');
        empty.className = 'plist-empty';
        empty.textContent = kw
        ? 'No products matching "' + kw + '". Try another keyword or clear the search.'
        : 'No products in this category yet. Please check back later.';
        grid.appendChild(empty);
      }
      empty.style.display = '';
    } else if (empty) {
      empty.style.display = 'none';
    }

    pager.style.display = visible.length > pageSize ? '' : 'none';
    writeHash();
  }

  function go(n) {
    page = Math.max(1, n | 0);
    apply();
  }

  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-cat]');
    if (!a) return;
    // 指向独立类目页（cat-xxx.html）时，正常跳转，不拦截
    var href = a.getAttribute('href') || '';
    if (href && /cat-.*\.html/.test(href)) return;
    e.preventDefault();
    cat = a.getAttribute('data-cat');
    page = 1;
    apply();
  });

  pager.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-page]');
    if (a) { e.preventDefault(); go(Number(a.getAttribute('data-page'))); return; }
    var n = e.target.closest('a[data-nav]');
    if (n) { e.preventDefault(); go(page + (n.getAttribute('data-nav') === 'next' ? 1 : -1)); return; }
    var g = e.target.closest('button[data-go]');
    if (g) {
      e.preventDefault();
      var inp = pager.querySelector('input[data-go]');
      go(parseInt(inp && inp.value, 10) || 1);
    }
  });

  pager.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches('input[data-go]')) {
      e.preventDefault();
      go(parseInt(e.target.value, 10) || 1);
    }
  });

  window.addEventListener('hashchange', function () {
    var before = cat + '|' + page;
    readHash();
    if (before !== cat + '|' + page) apply();
  });

  readHash();
  apply();
})();
