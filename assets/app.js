// حالت تاریک
(function () {
  var btn = document.getElementById('theme-toggle');
  var richBtn = document.getElementById('themeToggle');
  function sync() {
    if (btn) btn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙';
  }
  if (richBtn) richBtn.addEventListener('click', function () {
    var dark = document.documentElement.dataset.theme === 'dark';
    if (dark) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = 'dark';
    try { localStorage.setItem('theme', dark ? 'light' : 'dark'); } catch (e) {}
  });
  sync();
  if (btn) btn.addEventListener('click', function () {
    var dark = document.documentElement.dataset.theme === 'dark';
    if (dark) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = 'dark';
    try { localStorage.setItem('theme', dark ? 'light' : 'dark'); } catch (e) {}
    sync();
  });
})();

// جستجو، فیلتر دسته‌بندی، مرتب‌سازی و صفحه‌بندی در صفحه‌ی اصلی
// مقاله‌ی برگزیده بخش جداگانه دارد و در این فهرست نیست؛ هر صفحه ۶ مقاله.
(function () {
  var search = document.getElementById('search');
  var grid = document.getElementById('cards');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#cards .card'));
  if (!grid || !cards.length) return;
  var chips = Array.prototype.slice.call(document.querySelectorAll('.filter-chip'));
  var noResults = document.getElementById('no-results');
  var pagination = document.getElementById('pagination');
  var sortSelect = document.getElementById('sort');
  var resetBtn = document.getElementById('filter-reset');
  var countEl = document.getElementById('results-count');
  var PAGE_SIZE = 6;
  var activeFilter = 'all';
  var sortMode = 'newest';
  var currentPage = 1;
  cards.forEach(function (card, i) { card.dataset.index = String(i); });
  function faNum(n) {
    try { return Number(n).toLocaleString('fa-IR'); }
    catch (e) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  }
  function norm(s) {
    return (s || '')
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[ً-ٰٟ]/g, '').replace(/‌/g, ' ')
      .toLowerCase();
  }
  function orderValue(card) {
    var n = parseInt(card.dataset.order, 10);
    return isNaN(n) ? 99 : n;
  }
  function sortedCards() {
    return cards.slice().sort(function (a, b) {
      var d = orderValue(a) - orderValue(b);
      if (d) return sortMode === 'oldest' ? d : -d;
      return Number(a.dataset.index) - Number(b.dataset.index);
    });
  }
  function renderPagination(totalPages) {
    if (!pagination) return;
    if (totalPages <= 1) {
      pagination.hidden = true;
      pagination.innerHTML = '';
      return;
    }
    pagination.hidden = false;
    var html = '<button type="button" class="page-btn page-prev" data-page-action="prev"' +
      (currentPage === 1 ? ' disabled aria-disabled="true"' : '') +
      ' aria-label="صفحه‌ی قبلی">→ قبلی</button>';
    for (var page = 1; page <= totalPages; page++) {
      html += '<button type="button" class="page-btn' + (page === currentPage ? ' active' : '') +
        '" data-page="' + page + '"' +
        (page === currentPage ? ' aria-current="page"' : '') +
        ' aria-label="صفحه‌ی ' + faNum(page) + '">' + faNum(page) + '</button>';
    }
    html += '<button type="button" class="page-btn page-next" data-page-action="next"' +
      (currentPage === totalPages ? ' disabled aria-disabled="true"' : '') +
      ' aria-label="صفحه‌ی بعدی">بعدی ←</button>';
    pagination.innerHTML = html;
  }
  function apply() {
    var q = norm(search ? search.value.trim() : '');
    var ordered = sortedCards();
    ordered.forEach(function (card) { grid.appendChild(card); });
    var matched = ordered.filter(function (card) {
      var okCat = activeFilter === 'all' || card.dataset.category === activeFilter;
      var okQ = !q || norm(card.dataset.search).indexOf(q) !== -1;
      return okCat && okQ;
    });
    var total = matched.length;
    var totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    var start = (currentPage - 1) * PAGE_SIZE;
    var pageCards = matched.slice(start, start + PAGE_SIZE);
    cards.forEach(function (card) {
      card.style.display = pageCards.indexOf(card) !== -1 ? '' : 'none';
    });
    if (noResults) noResults.hidden = total !== 0;
    if (countEl) {
      countEl.textContent = total
        ? 'نمایش ' + faNum(start + 1) + ' تا ' + faNum(start + pageCards.length) +
          ' از ' + faNum(total) + ' مقاله'
        : faNum(0) + ' مقاله';
    }
    renderPagination(totalPages);
    var dirty = (search && search.value.trim()) || activeFilter !== 'all' || sortMode !== 'newest';
    if (resetBtn) resetBtn.hidden = !dirty;
  }
  function resetAll() {
    if (search) search.value = '';
    activeFilter = 'all';
    sortMode = 'newest';
    if (sortSelect) sortSelect.value = 'newest';
    currentPage = 1;
    chips.forEach(function (c) {
      var on = c.dataset.filter === 'all';
      c.classList.toggle('active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    apply();
  }
  if (resetBtn) resetBtn.addEventListener('click', resetAll);
  var noResultsReset = document.getElementById('no-results-reset');
  if (noResultsReset) noResultsReset.addEventListener('click', resetAll);
  if (search) search.addEventListener('input', function () { currentPage = 1; apply(); });
  if (sortSelect) sortSelect.addEventListener('change', function () {
    sortMode = sortSelect.value === 'oldest' ? 'oldest' : 'newest';
    currentPage = 1;
    apply();
  });
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      chip.classList.add('active');
      chip.setAttribute('aria-pressed', 'true');
      activeFilter = chip.dataset.filter;
      currentPage = 1;
      apply();
    });
  });
  if (pagination) pagination.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn || btn.disabled || !pagination.contains(btn)) return;
    var target = currentPage;
    if (btn.dataset.page) target = parseInt(btn.dataset.page, 10);
    else if (btn.dataset.pageAction === 'prev') target = currentPage - 1;
    else if (btn.dataset.pageAction === 'next') target = currentPage + 1;
    if (!target || target === currentPage) return;
    var action = btn.dataset.pageAction || '';
    currentPage = target;
    apply();
    var section = document.getElementById('articles');
    if (section) section.scrollIntoView({ block: 'start' });
    var selector = action
      ? '[data-page-action="' + action + '"]'
      : '[data-page="' + currentPage + '"]';
    var nextBtn = pagination.querySelector(selector);
    if (nextBtn && nextBtn.disabled) {
      nextBtn = pagination.querySelector('[data-page="' + currentPage + '"]');
    }
    if (nextBtn) nextBtn.focus({ preventScroll: true });
  });
  apply();
})();

// نوار پیشرفت مطالعه + کپی لینک در صفحه‌ی مقاله
(function () {
  var bar = document.getElementById('progress') || document.getElementById('readProgress');
  if (bar) {
    var articleEl = document.querySelector('article');
    var updateBar = function () {
      var pct;
      if (articleEl) {
        var rect = articleEl.getBoundingClientRect();
        var total = rect.height - window.innerHeight;
        pct = total > 0 ? Math.min(100, Math.max(0, (-rect.top / total) * 100)) : 100;
      } else {
        var h = document.documentElement;
        var max = h.scrollHeight - h.clientHeight;
        pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      }
      bar.style.width = pct + '%';
    };
    document.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar);
    updateBar();
  }
  var copyBtn = document.getElementById('copy-link');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var done = function () {
      copyBtn.textContent = '✅ کپی شد';
      setTimeout(function () { copyBtn.textContent = '🔗 کپی لینک'; }, 2000);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, done);
    else done();
  });
})();

// منوی اشتراک‌گذاری صفحه‌ی مقاله‌ی غنی
(function () {
  var shareBtn = document.getElementById('shareBtn');
  if (!shareBtn) return;
  var popover = document.getElementById('sharePopover');
  var toast = document.getElementById('toast');
  var pageUrl = location.href.split('#')[0];
  var pageTitle = shareBtn.dataset.shareTitle || document.title;
  var x = document.getElementById('shareX');
  var tg = document.getElementById('shareTelegram');
  var wa = document.getElementById('shareWhatsApp');
  if (x) x.href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(pageTitle) + '&url=' + encodeURIComponent(pageUrl);
  if (tg) tg.href = 'https://t.me/share/url?url=' + encodeURIComponent(pageUrl) + '&text=' + encodeURIComponent(pageTitle);
  if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(pageTitle + '\n' + pageUrl);
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }
  shareBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    popover.classList.toggle('open');
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.share-menu-wrap')) popover.classList.remove('open');
  });
  var copyBtn = document.getElementById('copyLinkBtn');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    function done() { showToast('لینک مقاله کپی شد ✓'); }
    if (navigator.clipboard) navigator.clipboard.writeText(pageUrl).then(done, function () { showToast('امکان کپی خودکار نبود'); });
    else showToast('امکان کپی خودکار نبود');
    popover.classList.remove('open');
  });
})();

// شمارنده‌ی بازدید و اشتراک‌گذاری (Cloudflare Worker + D1، رایگان)
(function () {
  var API = 'https://articles-counter.amirabbasi1802.workers.dev';
  function fa(n) {
    try { return Number(n).toLocaleString('fa-IR'); }
    catch (e) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  }
  function placeholder(slug) {
    var el = document.createElement('span');
    el.className = 'article-counters';
    el.dataset.counterSlug = slug;
    el.innerHTML = '<span data-counter="views">👁 — بازدید</span><span data-counter="shares">↗ — اشتراک‌گذاری</span>';
    return el;
  }
  // در مقاله‌های غنی، شمارنده کنار مشخصات نویسنده می‌نشیند
  var m = location.pathname.match(/\/articles\/([a-z0-9-]+)\/?/);
  var articleSlug = m ? m[1] : null;
  if (articleSlug && !document.querySelector('.article-counters[data-counter-slug="' + articleSlug + '"]')) {
    var bar = document.querySelector('.author-bar');
    if (bar) bar.appendChild(placeholder(articleSlug));
  }
  function update(slug, c) {
    if (!c) return;
    document.querySelectorAll('.article-counters[data-counter-slug="' + slug + '"]').forEach(function (el) {
      var v = el.querySelector('[data-counter="views"]');
      var s = el.querySelector('[data-counter="shares"]');
      if (v && typeof c.views === 'number') v.textContent = '👁 ' + fa(c.views) + ' بازدید';
      if (s && typeof c.shares === 'number') s.textContent = '↗ ' + fa(c.shares) + ' اشتراک‌گذاری';
    });
  }
  function post(path, slug) {
    return fetch(API + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slug }), keepalive: true
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d) update(slug, d); return d; })
      .catch(function () { return null; });
  }
  // خواندن دسته‌ای عددها برای کارت‌ها و مقاله
  var slugs = [];
  document.querySelectorAll('.article-counters[data-counter-slug]').forEach(function (el) {
    if (slugs.indexOf(el.dataset.counterSlug) === -1) slugs.push(el.dataset.counterSlug);
  });
  if (slugs.length) {
    fetch(API + '/counts?slugs=' + encodeURIComponent(slugs.join(',')))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.counts) Object.keys(d.counts).forEach(function (s) { update(s, d.counts[s]); });
      }).catch(function () { /* عددها «—» می‌مانند */ });
  }
  if (!articleSlug) return;
  // بازدید: برای هر مرورگر روزی یک بار شمرده می‌شود
  try {
    var today = new Date();
    var key = 'counter-view:' + articleSlug + ':' + today.getFullYear() + '-' +
      (today.getMonth() + 1) + '-' + today.getDate();
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, '1');
      post('/view', articleSlug);
    }
  } catch (e) { post('/view', articleSlug); }
  // اشتراک‌گذاری: هر کلیک روی دکمه‌های اشتراک/کپی شمرده می‌شود
  var lastShare = 0;
  function countShare() {
    var now = Date.now();
    if (now - lastShare < 2000) return;
    lastShare = now;
    post('/share', articleSlug);
  }
  document.querySelectorAll('#shareX,#shareTelegram,#shareWhatsApp,#copyLinkBtn,#copy-link,.share a,[data-reading="share"]')
    .forEach(function (el) { el.addEventListener('click', countShare); });
  // اشتراک‌گذاری بومی گوشی، اگر مرورگر پشتیبانی کند
  if (navigator.share) {
    var pop = document.getElementById('sharePopover');
    var shareBox = document.querySelector('.share');
    if (pop || shareBox) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '📤 اشتراک‌گذاری';
      if (pop) btn.className = 'share-item';
      btn.addEventListener('click', function () {
        navigator.share({ title: document.title, url: location.href.split('#')[0] })
          .then(countShare).catch(function () {});
        if (pop) pop.classList.remove('open');
      });
      (pop || shareBox).appendChild(btn);
    }
  }
})();


// منوی موبایل سربرگ
(function () {
  var toggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
})();

// ابزارهای خواندن: اشتراک، چاپ، اندازه‌ی متن، عرض، فهرست، نسخه‌ی اصلی (همه‌ی مقاله‌ها)
(function () {
  var article = document.querySelector('article');
  if (!article) return;
  var SOURCE_URLS = {
    'become-so-creative-it-feels-illegal': 'https://x.com/enisco/status/2135662314737356954',
    'critical-thinking-hard-to-teach': 'https://x.com/CuriousMindsHub/status/2135857731622043901',
    'first-principles-thinking': 'https://x.com/charureadss/status/2135264606809628968',
    'fix-your-life-in-1-day': 'https://x.com/thedankoe/status/2010751592346030461',
    'lost-in-your-20s': 'https://x.com/thedankoe/status/2132159151375876178',
    'naval-get-rich-with-ai-2027': 'https://x.com/0xcodard/status/2138322744727261448',
    'obsessed-to-succeed': 'https://ideas.profoundideas.com/p/you-need-to-be-obsessed-if-you-want',
    'personal-brand-as-introvert': 'https://x.com/thedankoe/status/2138661934849540135',
    'profitable-personal-brand-without-influencer': 'https://x.com/hellboy_code/status/2139052259983937730',
    'psychology-addictive-tech-storytelling': 'https://x.com/tuanle/status/2138636617468592502',
    'reset-your-life-before-2027': 'https://x.com/the2027guy/status/2135234478079713342',
    'reset-your-life-in-2027': 'https://x.com/IAmPascio/status/2134341479715713151',
    'systems-thinking-to-win-at-life': 'https://x.com/LostInMaybe0/status/2132717548248690807',
    'transform-your-life-in-2027': 'https://x.com/IAmPascio/status/2134341479715713151',
    'what-your-procrastination-is-telling-you': 'https://x.com/charureadss/status/2134726374942486564',
    'you-dont-lack-discipline': 'https://x.com/FitWithDrSam/status/2135022156337631346'
  };
  var slugM = location.pathname.match(/\/articles\/([a-z0-9-]+)\/?/);
  var sourceUrl = slugM ? SOURCE_URLS[slugM[1]] : null;
  var isRich = !!document.querySelector('.article-toolbar');
  if (isRich && !document.querySelector('.reading-controls')) {
    var toolbar = document.querySelector('.article-toolbar');
    var group = toolbar.querySelector('.toolbar-group') || toolbar;
    var bar = document.createElement('div');
    bar.className = 'reading-controls';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'ابزارهای خواندن');
    // اشتراک و چاپ موجود به نوار منتقل می‌شوند تا ترتیب همه‌ی مقاله‌ها یکی باشد
    var shareWrap = group.querySelector('.share-menu-wrap');
    var printBtn = null;
    group.querySelectorAll('button').forEach(function (b) {
      if (/PDF|پرینت|چاپ/.test(b.textContent)) printBtn = b;
    });
    if (shareWrap) bar.appendChild(shareWrap);
    else bar.innerHTML += '<button type="button" data-reading="share">اشتراک‌گذاری</button>';
    if (printBtn) {
      var span = printBtn.querySelector('span');
      if (span) span.textContent = 'چاپ / PDF';
      bar.appendChild(printBtn);
    } else {
      bar.innerHTML += '<button type="button" data-reading="print">چاپ / PDF</button>';
    }
    bar.innerHTML +=
      '<button type="button" data-reading="font-down" aria-label="کوچک‌تر کردن متن">الف−</button>' +
      '<button type="button" data-reading="font-up" aria-label="بزرگ‌تر کردن متن">الف+</button>' +
      '<button type="button" data-reading="width" aria-pressed="false">عرض بیشتر</button>' +
      '<button type="button" data-reading="toc" aria-pressed="true">فهرست مطالب</button>' +
      (sourceUrl ? '<a class="reading-original" target="_blank" rel="noopener" href="' + sourceUrl + '">نسخه‌ی اصلی <span aria-hidden="true">↗</span></a>' : '');
    // پیوند «نسخه‌ی اصلی» قدیمی داخل نوارابزار تکراری نشود
    toolbar.querySelectorAll('a').forEach(function (a) {
      if (!bar.contains(a) && /نسخه‌ی اصلی|نسخه اصلی/.test(a.textContent)) a.remove();
    });
    group.appendChild(bar);
  }
  var toc = document.querySelector('.toc');
  // فهرست مطالب مقاله‌های غنی: دکمه‌ی جمع‌کردن
  if (toc && toc.classList.contains('toc') && !toc.querySelector('.toc-toggle') && toc.tagName !== 'DETAILS') {
    var title = toc.querySelector('.toc-title');
    if (title) {
      var tbtn = document.createElement('button');
      tbtn.type = 'button';
      tbtn.className = 'toc-toggle';
      tbtn.textContent = 'جمع کردن';
      tbtn.setAttribute('aria-expanded', 'true');
      title.appendChild(tbtn);
      tbtn.addEventListener('click', function () {
        var collapsed = toc.classList.toggle('collapsed');
        tbtn.textContent = collapsed ? 'باز کردن' : 'جمع کردن';
        tbtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        syncTocButtons(!collapsed);
      });
    }
  }
  var steps = [0.95, 1.05, 1.13, 1.25, 1.38];
  var step = 2;
  try {
    var saved = parseInt(localStorage.getItem('reader-font-step'), 10);
    if (!isNaN(saved) && saved >= 0 && saved < steps.length) step = saved;
    if (localStorage.getItem('reader-wide') === '1') document.body.classList.add('wide-reading');
  } catch (e) {}
  function applyFont() {
    document.documentElement.style.setProperty('--reader-font-size', steps[step] + 'rem');
    try { localStorage.setItem('reader-font-step', String(step)); } catch (e) {}
  }
  applyFont();
  function syncTocButtons(visible) {
    document.querySelectorAll('[data-reading="toc"]').forEach(function (b) {
      b.setAttribute('aria-pressed', visible ? 'true' : 'false');
    });
  }
  function tocVisible() {
    if (!toc) return false;
    if (toc.tagName === 'DETAILS') return toc.open && toc.style.display !== 'none';
    return !toc.classList.contains('collapsed') && toc.style.display !== 'none';
  }
  document.querySelectorAll('[data-reading="width"]').forEach(function (b) {
    b.setAttribute('aria-pressed', document.body.classList.contains('wide-reading') ? 'true' : 'false');
  });
  syncTocButtons(tocVisible());
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-reading]');
    if (!btn) return;
    var action = btn.dataset.reading;
    if (action === 'font-up' && step < steps.length - 1) { step++; applyFont(); }
    if (action === 'font-down' && step > 0) { step--; applyFont(); }
    if (action === 'width') {
      var wide = document.body.classList.toggle('wide-reading');
      btn.setAttribute('aria-pressed', wide ? 'true' : 'false');
      try { localStorage.setItem('reader-wide', wide ? '1' : '0'); } catch (err) {}
    }
    if (action === 'toc' && toc) {
      if (toc.tagName === 'DETAILS') {
        toc.open = !toc.open;
        if (toc.open) toc.scrollIntoView({ block: 'nearest' });
      } else {
        toc.classList.toggle('collapsed');
        var t = toc.querySelector('.toc-toggle');
        if (t) {
          var c = toc.classList.contains('collapsed');
          t.textContent = c ? 'باز کردن' : 'جمع کردن';
          t.setAttribute('aria-expanded', c ? 'false' : 'true');
        }
      }
      syncTocButtons(tocVisible());
    }
    if (action === 'print') window.print();
    if (action === 'share') {
      var shareData = { title: document.title, url: location.href.split('#')[0] };
      if (navigator.share) navigator.share(shareData).catch(function () {});
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareData.url).then(function () {
          var old = btn.textContent; btn.textContent = '✅ لینک کپی شد';
          setTimeout(function () { btn.textContent = old; }, 2000);
        }).catch(function () {});
      }
    }
  });
})();

// برجسته‌سازی بخش جاری در فهرست مطالب
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc a[href^="#"]'));
  if (!links.length || !('IntersectionObserver' in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[decodeURIComponent(a.getAttribute('href').slice(1))] = a; });
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove('active'); });
      var link = byId[en.target.id];
      if (link) link.classList.add('active');
    });
  }, { rootMargin: '-80px 0px -70% 0px' });
  Object.keys(byId).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) observer.observe(el);
  });
})();
