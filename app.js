/* =========================================================================
   تقرير فرق مشاريع التخرج — تفاعل الصفحة
   بلا مكتبات. يعمل بدون JS كصفحة ثابتة كاملة.
   ========================================================================= */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------- الأرقام */
  function fmt(v, dec) {
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var target = parseFloat(el.dataset.count);
    var dec = parseInt(el.dataset.dec || '0', 10);
    if (isNaN(target)) return;
    if (reduce) { el.textContent = fmt(target, dec); return; }
    var dur = 820, t0 = performance.now();
    function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e, dec);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmt(target, dec);
    }
    requestAnimationFrame(step);
  }

  /* --------------------------------------------------------- الظهور التدريجي */
  function activate(node) {
    node.classList.add('in');
    $$('[data-count]', node).forEach(countUp);
  }

  var targets = $$('.kpis, .stack, .bar-row, .donut').map(function (n) {
    return n.classList.contains('bar-row') ? n : n;
  });

  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { activate(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (n) { io.observe(n); });
  } else {
    targets.forEach(activate);
  }

  /* ---------------------------------------------------------------- الجدول */
  var tbl = $('#tbl');
  if (!tbl) return;
  var tbody = tbl.tBodies[0];
  var rows = $$('tr', tbody);
  var countEl = $('#count');
  var emptyEl = $('#empty');
  var qEl = $('#q');
  var state = { q: '', filter: 'all', sort: 'n', dir: 1 };
  var total = rows.length;

  function hay(row) { return row.dataset.hay || ''; }

  function norm(s) {
    return (s || '')
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')  /* تشكيل وتطويل */
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim();
  }

  rows.forEach(function (r) { r.dataset.h = norm(hay(r) + ' ' + r.textContent); });
  if (qEl) qEl.placeholder = 'ابحث بالفريق أو القائد أو الفكرة أو الإشراف أو الملاحظات';

  function apply() {
    var q = norm(state.q);
    var shown = 0;
    rows.forEach(function (r) {
      var ok = (state.filter === 'all' || r.dataset.status === state.filter) &&
               (!q || r.dataset.h.indexOf(q) !== -1);
      r.classList.toggle('is-hidden', !ok);
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = 'يُعرض ' + shown + ' من ' + total;
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  function val(row, key) {
    switch (key) {
      case 'n': return parseInt(row.dataset.n, 10) || 0;
      case 'members': return parseInt(row.dataset.members, 10) || 0;
      case 'rank': return parseInt(row.dataset.rank, 10) || 99;
      case 'slot': return row.dataset.slot || '9999';
      case 'note': return parseInt(row.dataset.note, 10) || 0;
      case 'name': return row.dataset.name || '';
      case 'leader': return row.dataset.leader || '';
      default: return 0;
    }
  }

  function sortRows() {
    var key = state.sort, dir = state.dir;
    var sorted = rows.slice().sort(function (a, b) {
      var va = val(a, key), vb = val(b, key), c;
      if (typeof va === 'number' && typeof vb === 'number') c = va - vb;
      else if (key === 'name' || key === 'leader') {
        var la = /^[\u0600-\u06FF]/.test(String(va)) ? 1 : 0, lb = /^[\u0600-\u06FF]/.test(String(vb)) ? 1 : 0;
        c = la - lb;
        if (c === 0) c = String(va).localeCompare(String(vb), la ? 'ar' : 'en', { sensitivity: 'base', numeric: true });
      }
      else c = String(va).localeCompare(String(vb), 'ar');
      if (c === 0) c = (parseInt(a.dataset.n, 10) || 0) - (parseInt(b.dataset.n, 10) || 0);
      return c * dir;
    });
    var frag = document.createDocumentFragment();
    sorted.forEach(function (r) { frag.appendChild(r); });
    tbody.appendChild(frag);
  }

  $$('.sort', tbl).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.dataset.sort;
      if (state.sort === key) state.dir = -state.dir;
      else { state.sort = key; state.dir = 1; }
      $$('.sort', tbl).forEach(function (b) { b.removeAttribute('data-dir'); });
      btn.setAttribute('data-dir', state.dir === 1 ? 'asc' : 'desc');
      sortRows();
      apply();
    });
  });
  var firstSort = $('.sort[data-sort="n"]', tbl);
  if (firstSort) firstSort.setAttribute('data-dir', 'asc');

  if (qEl) {
    var t;
    qEl.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { state.q = qEl.value; apply(); }, 90);
    });
    qEl.addEventListener('search', function () { state.q = qEl.value; apply(); });
  }

  $$('.fchip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.filter = btn.dataset.filter;
      $$('.fchip').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    });
  });

  var resetBtn = $('#reset');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state = { q: '', filter: 'all', sort: 'n', dir: 1 };
      if (qEl) qEl.value = '';
      $$('.fchip').forEach(function (b) {
        var on = b.dataset.filter === 'all';
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $$('.sort', tbl).forEach(function (b) { b.removeAttribute('data-dir'); });
      if (firstSort) firstSort.setAttribute('data-dir', 'asc');
      sortRows();
      apply();
    });
  }

  /* -------------------------------------------------------------- الملاحظات */
  tbody.addEventListener('click', function (e) {
    var btn = e.target.closest('.more');
    if (!btn) return;
    var tr = btn.closest('tr');
    var open = tr.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? 'طيّ' : 'عرض الكل';
  });

  /* --------------------------------------------------------------- الفهرس */
  var links = $$('.subnav a');
  var secs = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
  if (secs.length) {
    var ticking = false;
    var spy = function () {
      var line = window.innerHeight * 0.32;
      var active = secs[0];
      if ((window.scrollY || window.pageYOffset || 0) > 80) {
        for (var i = 0; i < secs.length; i++) {
          if (secs[i].getBoundingClientRect().top <= line) active = secs[i];
        }
      }
      links.forEach(function (a) {
        a.classList.toggle('is-on', a.getAttribute('href') === '#' + active.id);
      });
      ticking = false;
    };
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(spy);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    spy();
  }

  var printBtn = $('#print');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  apply();
})();
