/* 产品详情独立弹窗窗口：点击产品卡片/链接时弹出独立窗口，不离开列表页，原详情页仍可单独访问与收录 */
(function () {
  var STATIC = /^(?:index|products|about|oem|quote|contact|news)\.html$/i;
  var CAT = /^cat-.*\.html$/i;
  var mask = null, box = null, frame = null, titleEl = null, loadingEl = null, countEl = null;
  var currentHref = '', opener = null, links = [], linkIndex = -1;
  var opened = false;

  var CSS = [
    '.fp-mask{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99999;background:rgba(10,22,34,.62);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}',
    '.fp-win{width:1060px;max-width:96vw;height:860px;max-height:88vh;background:#fff;box-shadow:0 24px 70px rgba(0,0,0,.35);display:flex;flex-direction:column;border-radius:4px;overflow:hidden}',
    '.fp-bar{height:48px;flex:0 0 48px;background:#1a4b66;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 14px;gap:12px;box-sizing:border-box}',
    '.fp-title{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
    '.fp-tools{display:flex;gap:6px;flex:0 0 auto}',
    '.fp-btn{background:rgba(255,255,255,.14);border:0;color:#fff;height:30px;padding:0 10px;font-size:12px;cursor:pointer;border-radius:3px;display:inline-flex;align-items:center;gap:5px;font-family:inherit}',
    '.fp-btn:hover{background:rgba(255,255,255,.28)}',
    '.fp-close{font-size:22px;line-height:1;padding:0 11px}',
    '.fp-stage{position:relative;flex:1 1 auto;background:#fff;min-height:0}',
    '.fp-frame{width:100%;height:100%;border:0;display:block}',
    '.fp-loading{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;align-items:center;justify-content:center;color:#888;font-size:13px;background:#fff}',
    '.fp-foot{height:42px;flex:0 0 42px;border-top:1px solid #eee;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:12px;color:#777;box-sizing:border-box}',
    '.fp-nav{background:none;border:0;color:#1a4b66;cursor:pointer;font-size:12px;padding:6px 8px;font-family:inherit}',
    '.fp-nav:hover{text-decoration:underline}',
    '.fp-nav[disabled]{color:#bbb;cursor:default;text-decoration:none}',
    '@media(max-width:640px){.fp-mask{padding:0}.fp-win{width:100vw;max-width:100vw;height:100vh;max-height:100vh;border-radius:0}.fp-btn[data-fp=window]{display:none}}'
  ].join('\n');

  function isProductLink(a) {
    if (a.hasAttribute('download') || a.getAttribute('target')) return false;
    var href = a.getAttribute('href') || '';
    if (!href || /^(?:#|https?:|mailto:|tel:|javascript:)/i.test(href)) return false;
    var path = href.split(/[?#]/)[0];
    if (!/\.html$/i.test(path)) return false;
    var file = path.split('/').pop();
    if (STATIC.test(file) || CAT.test(file)) return false;
    return true;
  }

  function collectLinks(a) {
    var scope = document;
    var nodes = document.querySelectorAll('.plist-items .plist-card, #prodGrid .prod-card');
    var arr = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].style.display !== 'none' && nodes[i].offsetParent !== null) {
        arr.push(nodes[i]);
      }
    }
    links = arr;
    linkIndex = arr.indexOf(a);
  }

  function build() {
    if (box) return;
    var st = document.createElement('style');
    st.id = 'fp-style';
    st.textContent = CSS;
    document.head.appendChild(st);

    mask = document.createElement('div');
    mask.className = 'fp-mask';
    box = document.createElement('div');
    box.className = 'fp-win';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<div class="fp-bar">' +
        '<div class="fp-title"></div>' +
        '<div class="fp-tools">' +
          '<button type="button" class="fp-btn" data-fp="newtab" title="Open in new tab"><i class="fa fa-external-link"></i> New tab</button>' +
          '<button type="button" class="fp-btn" data-fp="window" title="Open in a separate browser window"><i class="fa fa-window-maximize"></i> Pop-out</button>' +
          '<button type="button" class="fp-btn fp-close" data-fp="close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div class="fp-stage"><div class="fp-loading">Loading product detail...</div><iframe class="fp-frame" title="Product detail"></iframe></div>' +
      '<div class="fp-foot">' +
        '<button type="button" class="fp-nav" data-fp="prev">&#8249; Previous</button>' +
        '<span class="fp-count"></span>' +
        '<button type="button" class="fp-nav" data-fp="next">Next &#8250;</button>' +
      '</div>';
    mask.appendChild(box);
    document.body.appendChild(mask);

    titleEl = box.querySelector('.fp-title');
    frame = box.querySelector('.fp-frame');
    loadingEl = box.querySelector('.fp-loading');
    countEl = box.querySelector('.fp-count');

    frame.addEventListener('load', function () {
      loadingEl.style.display = 'none';
      try {
        var doc = frame.contentDocument;
        if (!doc || !doc.head) return;
        var inner = doc.createElement('style');
        inner.id = 'fp-inner-style';
        inner.textContent =
          '.topbar,.footer,.breadcrumb,.pagebanner{display:none!important}' +
          'body{background:#fff!important}' +
          '.detail{padding:14px 0 30px!important}' +
          '.detail-top{gap:24px!important}' +
          '.detail-pics .main{height:320px!important}' +
          '.detail-body{margin-top:28px!important}';
        doc.head.appendChild(inner);
      } catch (e) {}
    });

    mask.addEventListener('click', function (e) {
      if (e.target === mask) close();
      var btn = e.target.closest ? e.target.closest('[data-fp]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-fp');
      if (act === 'close') close();
      else if (act === 'newtab') window.open(currentHref, '_blank');
      else if (act === 'window') window.open(currentHref, '_blank', 'width=1024,height=800,resizable=yes,scrollbars=yes');
      else if (act === 'prev') step(-1);
      else if (act === 'next') step(1);
    });
  }

  function updateFoot() {
    var prev = box.querySelector('[data-fp="prev"]');
    var next = box.querySelector('[data-fp="next"]');
    if (prev) prev.disabled = linkIndex <= 0;
    if (next) next.disabled = linkIndex < 0 || linkIndex >= links.length - 1;
    if (countEl) countEl.textContent = linkIndex >= 0 && links.length ? (linkIndex + 1) + ' / ' + links.length : '';
  }

  function show(a, push) {
    var href = a.getAttribute('href').split('#')[0];
    var label = (a.querySelector('h3') || {}).textContent || a.getAttribute('title') ||
      ((a.querySelector('img') || {}).alt || '');
    currentHref = href;
    build();
    collectLinks(a);
    titleEl.textContent = (label || 'Product Detail').trim();
    loadingEl.style.display = '';
    frame.src = href + (href.indexOf('?') === -1 ? '?' : '&') + 'fp=1';
    mask.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    updateFoot();
    opened = true;
    if (push !== false) {
      try { history.pushState({ fpPopup: 1 }, ''); } catch (e) {}
    }
  }

  function step(delta) {
    var i = linkIndex + delta;
    if (i < 0 || i >= links.length) return;
    show(links[i], false);
  }

  function close(fromPop) {
    if (!mask || !mask.parentNode) return;
    mask.style.display = 'none';
    frame.src = 'about:blank';
    document.body.style.overflow = '';
    opened = false;
    if (opener && opener.focus) { try { opener.focus(); } catch (e) {} }
    if (!fromPop) {
      try { if (history.state && history.state.fpPopup) history.back(); } catch (e) {}
    }
  }

  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    var a = e.target.closest('a');
    if (!a || !isProductLink(a)) return;
    // 按住修饰键 / 中键：保留浏览器默认的新标签页打开行为
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button === 1) return;
    e.preventDefault();
    opener = a;
    show(a, true);
  });

  document.addEventListener('keydown', function (e) {
    if (!opened) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });

  window.addEventListener('popstate', function () {
    if (opened) close(true);
  });
})();
