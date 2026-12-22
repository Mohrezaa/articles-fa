// حالت تاریک
(function () {
  var btn = document.getElementById('theme-toggle');
  function sync() {
    if (btn) btn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙';
  }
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
  var bar = document.getElementById('progress');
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
