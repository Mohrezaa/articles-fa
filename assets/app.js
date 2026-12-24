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

// جستجو و فیلتر دسته‌بندی در صفحه‌ی اصلی
(function () {
  var search = document.getElementById('search');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#cards .card'));
  if (!cards.length) return;
  var chips = Array.prototype.slice.call(document.querySelectorAll('.filter-chip'));
  var noResults = document.getElementById('no-results');
  var activeFilter = 'all';
  function norm(s) {
    return (s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').toLowerCase();
  }
  function apply() {
    var q = norm(search ? search.value.trim() : '');
    var visible = 0;
    cards.forEach(function (card) {
      var okCat = activeFilter === 'all' || card.dataset.category === activeFilter;
      var okQ = !q || norm(card.dataset.search).indexOf(q) !== -1;
      var show = okCat && okQ;
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    if (noResults) noResults.hidden = visible !== 0;
  }
  if (search) search.addEventListener('input', apply);
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      activeFilter = chip.dataset.filter;
      apply();
    });
  });
})();

// نوار پیشرفت مطالعه + کپی لینک در صفحه‌ی مقاله
(function () {
  var bar = document.getElementById('progress') || document.getElementById('readProgress');
  if (bar) {
    document.addEventListener('scroll', function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    }, { passive: true });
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
  document.querySelectorAll('#shareX,#shareTelegram,#shareWhatsApp,#copyLinkBtn,#copy-link,.share a')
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
