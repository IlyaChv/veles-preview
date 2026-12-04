/* Veles Auto — concept A «Кино» v2: shared behaviour. Forms never send anything: the success state is local. */
document.addEventListener('DOMContentLoaded', function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROOT = document.body.getAttribute('data-root') || '';
  var VR = window.VR;
  function data(id) { var e = document.getElementById(id); return e ? JSON.parse(e.textContent) : null; }

  /* car pages: ?id= renders the chosen car from the embedded catalog data (runs before the gallery, cards and reviews are wired up) */
  var cpm = $('#cp-main'), curId = cpm ? +cpm.getAttribute('data-id') : 0;
  if (cpm) (function () {
    var isNew = cpm.getAttribute('data-kind') === 'new', list = data(isNew ? 'd-newcars' : 'd-cars') || [];
    var id = +(new URLSearchParams(location.search).get('id') || 0);
    var c = list.filter(function (x) { return x.id === id; })[0];
    if (!c || id === curId) return;
    curId = id;
    var o = data('d-cpo'), v = VR.carView(c, null, o);
    cpm.innerHTML = VR.nbsp(v.main);
    document.title = v.title;
    $('#ph-t').innerHTML = v.name;
    var cur = $('.crumbs [aria-current]'); if (cur) cur.textContent = c.title;
    var lead = $('.pagehero .lead'); if (lead) lead.innerHTML = VR.nbsp(v.lead);
    var canon = $('link[rel=canonical]'); if (canon) canon.href = 'https://veles-auto-dv.ru/' + (isNew ? 'new_car_page/' : 'car_page/') + c.id;
    $$('script[type="application/ld+json"]').forEach(function (s) { if (/"@type"\s*:\s*"Car"/.test(s.textContent)) s.textContent = JSON.stringify(v.ld); });
    var mb = $('#mbar [data-lead]');
    if (mb) { mb.textContent = v.mbar.label; mb.setAttribute('data-lead', v.mbar.lead); mb.setAttribute('data-sub', v.mbar.sub); mb.setAttribute('data-ctx', v.ctx); }
    var mtg = $('#mbar a[href*="t.me"]'); if (mtg) mtg.href = v.tgHref;
    var sim = VR.similar(list, c, isNew);
    $('#sim-t').textContent = sim.title;
    $('#sim-list').innerHTML = VR.nbsp(sim.list.map(function (x) { return (isNew ? VR.newCarCard : VR.carCard)(x, { root: ROOT }); }).join('') + VR.tileAsk(c, isNew));
    var rv = data('d-reviews'), box = $('#cp-rv');
    if (rv && box) { box.innerHTML = VR.nbsp(VR.pickReviews(VR.indexed(rv), v.brand, 3).map(function (r) { return VR.reviewCard(r, { i: r._i }); }).join('')); }
  })();

  /* header */
  var hdr = $('#hdr'), onS = function () { hdr.classList.toggle('solid', scrollY > 40 || document.body.hasAttribute('data-inner')); };
  onS(); addEventListener('scroll', onS, { passive: true });

  /* mobile menu */
  var panel = $('#panel'), bg = $('#burger');
  function tp(o) { panel.classList.toggle('open', o); bg.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; if (o) $('#burger-x').focus(); else bg.focus(); }
  bg.addEventListener('click', function () { tp(true); }); $('#burger-x').addEventListener('click', function () { tp(false); });
  $$('#panel a').forEach(function (a) { a.addEventListener('click', function () { tp(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) tp(false); });

  /* footer link lists: open columns on wide screens, two collapsed lists on phones (the footer is below the first screen, so closing them shifts nothing on screen) */
  var ftMq = matchMedia('(max-width:699px)');
  $$('.ft-acc').forEach(function (d) {
    /* on wide screens the summary is only a column heading, so it leaves the tab order */
    var sum = $('summary', d), tab = function () { if (ftMq.matches) sum.removeAttribute('tabindex'); else sum.tabIndex = -1; };
    if (ftMq.matches) d.open = false;
    tab();
    d.addEventListener('toggle', function () { if (!ftMq.matches && !d.open) d.open = true; });
    var onMq = function () { d.open = !ftMq.matches; tab(); };
    /* MediaQueryList has no addEventListener before Safari 14 */
    if (ftMq.addEventListener) ftMq.addEventListener('change', onMq); else ftMq.addListener(onMq);
  });

  /* lead dialog: title, subtitle and context come from the trigger */
  var dlg = $('#lead');
  var DEF_SUB = 'Пришлём расчёт с пошлиной, утильсбором и доставкой до вашего города.';
  function openLead(b) {
    if (panel.classList.contains('open')) tp(false);
    var f = $('form', dlg); if (f.hidden) { f.reset(); f.hidden = false; }
    $('#lead-t').textContent = b.getAttribute('data-lead') || 'Рассчитать стоимость авто';
    $('#lead-sub').textContent = b.getAttribute('data-sub') || DEF_SUB;
    var ctx = b.getAttribute('data-ctx'), box = $('#lead-ctx');
    box.hidden = !ctx; if (ctx) { $('b', box).textContent = ctx; $('#lead-ctx-in').value = ctx; } else $('#lead-ctx-in').value = '';
    var kind = b.getAttribute('data-kind') || '';
    $('#lead-credit').hidden = $('#lead-cond').hidden = kind !== 'credit';
    $('#lead-wish').hidden = !!ctx || kind === 'credit' || kind === 'call';
    $('#lead-btn').textContent = b.getAttribute('data-btn') || (kind === 'call' ? 'Жду звонка' : 'Получить расчёт');
    $('.ok', dlg).classList.remove('show');
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-lead]');
    if (b) { e.preventDefault(); openLead(b); return; }
    if (e.target.closest && e.target.closest('[data-close]')) { var d = e.target.closest('dialog'); if (d) d.close(); }
  });
  $$('dialog').forEach(function (d) { d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); });

  /* forms: validate, then show the local success state. Nothing is sent. */
  $$('form[data-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var st1 = f.hasAttribute('data-quiz') && $('[data-step="1"]', f); if (st1 && !st1.hidden) { $('[data-next]', f).click(); return; }
      if (!f.checkValidity()) { f.reportValidity(); return; }
      f.hidden = true; var ok = f.parentNode.querySelector('.ok'); ok.classList.add('show'); if (ok.scrollIntoView && !f.closest('dialog')) ok.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  /* two-step calculation form */
  $$('[data-quiz]').forEach(function (q) {
    var s1 = $('[data-step="1"]', q), s2 = $('[data-step="2"]', q), bars = $$('.quiz-steps i', q), lab = $('.quiz-steps span', q);
    function go(n) { s1.hidden = n !== 1; s2.hidden = n !== 2; bars.forEach(function (b, i) { b.classList.toggle('on', i < n); }); if (lab) lab.textContent = 'Шаг ' + n + ' из 2'; var f = $(n === 1 ? 'input,select' : 'input[name=name]', n === 1 ? s1 : s2); if (f && q.getAttribute('data-touched')) f.focus({ preventScroll: true }); }
    $('[data-next]', q).addEventListener('click', function () { q.setAttribute('data-touched', '1'); go(2); });
    $('[data-prev]', q).addEventListener('click', function () { go(1); });
  });

  /* scrollers */
  $$('[data-scroll]').forEach(function (b) { b.addEventListener('click', function () { var s = $(b.getAttribute('data-target')); s.scrollBy({ left: b.getAttribute('data-scroll') * 380, behavior: reduce ? 'auto' : 'smooth' }); }); });
  /* scroll indicator under a strip (sw: its Swiper): a fixed track with a fixed thumb; .sb-on hides the native scrollbar only once the indicator exists */
  var sbar = function (strip, sw) {
    var bar = document.createElement('div'), th = document.createElement('i'), room = 0;
    bar.className = 'sbar'; bar.setAttribute('aria-hidden', 'true'); bar.appendChild(th);
    strip.parentNode.insertBefore(bar, strip.nextSibling);
    strip.classList.add('sb-on');
    var move = function () {
      var max = strip.scrollWidth - strip.clientWidth, p = sw ? sw.progress : max > 0 ? strip.scrollLeft / max : 0;
      th.style.transform = 'translateX(' + Math.round(Math.max(0, Math.min(1, p)) * room) + 'px)';
    };
    /* the track starts under the first card and stands 20 px below the cards, whatever the strip's padding */
    var place = function () {
      bar.hidden = sw ? sw.isLocked : strip.scrollWidth - strip.clientWidth <= 1;
      if (bar.hidden) return;
      var cs = getComputedStyle(strip);
      bar.style.marginLeft = '0';
      bar.style.marginLeft = (strip.getBoundingClientRect().left + parseFloat(cs.paddingLeft) - bar.getBoundingClientRect().left) + 'px';
      bar.style.marginTop = (20 - parseFloat(cs.paddingBottom)) + 'px';
      room = bar.clientWidth - th.offsetWidth;
      move();
    };
    if (sw) sw.on('progress', move).on('resize lock unlock', place);
    else { strip.addEventListener('scroll', move, { passive: true }); addEventListener('resize', place); }
    place();
  };
  $$('.scroller, .dirs').forEach(function (s) { sbar(s); });
  /* card photo scrub (mouse only; dots are hidden on touch) */
  function scrub(rootEl) {
    $$('.car-img[data-n]', rootEl).forEach(function (box) {
      if (box._s) return; box._s = 1;
      var im = $$('img', box), dt = $$('.dots i', box), cur = 0;
      function show(k) { if (k === cur) return; cur = k; im.forEach(function (x, j) { x.classList.toggle('on', j === k); }); dt.forEach(function (x, j) { x.classList.toggle('on', j === k); }); }
      box.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = box.getBoundingClientRect(); show(Math.max(0, Math.min(im.length - 1, Math.floor((e.clientX - r.left) / r.width * im.length)))); });
      box.addEventListener('pointerleave', function () { show(0); });
    });
  }
  scrub(document);
  /* review expand */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.rv-more'); if (!b) return;
    var t = b.previousElementSibling, o = t.classList.toggle('clamp'); b.textContent = o ? 'Читать полностью' : 'Свернуть'; b.setAttribute('aria-expanded', !o);
  });
  function chkClamp() { $$('.rv-text.clamp').map(function (t) { var b = t.nextElementSibling; return b && b.classList.contains('rv-more') ? [b, !(t.scrollHeight > t.clientHeight + 1)] : null; }).forEach(function (r) { if (r) r[0].hidden = r[1]; }); }
  var clampRaf; chkClamp(); addEventListener('resize', function () { cancelAnimationFrame(clampRaf); clampRaf = requestAnimationFrame(chkClamp); }); addEventListener('load', chkClamp); if (document.fonts && document.fonts.ready) document.fonts.ready.then(chkClamp);
  if (window.Swiper && $('.rv-swiper')) { sbar($('.rv-swiper'), new Swiper('.rv-swiper', { slidesPerView: 'auto', spaceBetween: 18, navigation: { nextEl: '.rv-next', prevEl: '.rv-prev' }, keyboard: { enabled: true }, grabCursor: true, a11y: { prevSlideMessage: 'Предыдущие отзывы', nextSlideMessage: 'Следующие отзывы', firstSlideMessage: 'Это первый отзыв', lastSlideMessage: 'Это последний отзыв', slideLabelMessage: 'Отзыв {{index}} из {{slidesLength}}' } })); }

  /* sticky mobile bar */
  var mbar = $('#mbar');
  if (mbar) {
    var hero = $('.hero');
    var showBar = function () { mbar.classList.toggle('show', !hero || scrollY > hero.offsetHeight * .6); };
    showBar(); addEventListener('scroll', showBar, { passive: true });
  }

  /* video: load the player only on click */
  $$('[data-video]').forEach(function (b) { b.addEventListener('click', function () { var f = document.createElement('iframe'), u = b.getAttribute('data-video'); f.src = u + (u.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1'; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'Видео Veles Auto';
    /* an iframe may not sit inside a button: a plain box with the button's classes takes its place */
    var w = document.createElement('div'); w.className = b.className; w.style.cursor = 'default'; w.appendChild(f); b.replaceWith(w); f.focus(); }, { once: true }); });
  /* map: load on click */
  $$('[data-map]').forEach(function (b) { b.addEventListener('click', function () { var box = b.closest('.mapbox'), f = document.createElement('iframe'); f.src = b.getAttribute('data-map'); f.title = 'Карта: офис Veles Auto'; f.loading = 'lazy'; box.appendChild(f); b.hidden = true; }, { once: true }); });

  /* lightbox: any [data-lb=group][data-full] */
  var lb = $('#lb');
  if (lb) {
    var lbImg = $('img', lb), lbStage = $('.lb-stage', lb), lbN = $('#lb-n'), lbCap = $('#lb-cap'), set = [], idx = 0;
    var lbShow = function (i) { idx = (i + set.length) % set.length; lbStage.classList.remove('zoom'); lbImg.src = set[idx].getAttribute('data-full'); lbImg.alt = set[idx].getAttribute('data-cap') || ''; lbN.textContent = (idx + 1) + ' / ' + set.length; lbCap.textContent = set[idx].getAttribute('data-cap') || ''; $$('.arr', lb).forEach(function (a) { a.hidden = set.length < 2; }); };
    document.addEventListener('click', function (e) {
      var op = e.target.closest && e.target.closest('[data-lb-open]'); if (op) { e.preventDefault(); set = $$('[data-lb="' + op.getAttribute('data-lb-open') + '"]'); lbShow(+op.getAttribute('data-lb-start') || 0); lb.showModal(); return; }
      var t = e.target.closest && e.target.closest('[data-lb]'); if (!t || t.closest('#lb')) return;
      e.preventDefault(); var g = t.getAttribute('data-lb'); set = $$('[data-lb="' + g + '"]'); var st = t.getAttribute('data-lb-start'); lbShow(st != null ? +st : set.indexOf(t)); lb.showModal();
    });
    $('.arr.p', lb).addEventListener('click', function () { lbShow(idx - 1); }); $('.arr.n', lb).addEventListener('click', function () { lbShow(idx + 1); });
    lbImg.addEventListener('click', function () { lbStage.classList.toggle('zoom'); });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') lbShow(idx - 1); if (e.key === 'ArrowRight') lbShow(idx + 1); });
    var tx = null; lbStage.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lbStage.addEventListener('touchend', function (e) { if (tx == null || lbStage.classList.contains('zoom')) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) lbShow(idx + (dx < 0 ? 1 : -1)); tx = null; }, { passive: true });
  }
  /* car page gallery: thumbs switch the main photo */
  $$('[data-gal]').forEach(function (g) {
    var main = $('.gal-main', g), mi = $('img', main), cnt = $('.gal-count', g), th = $$('.gal-thumbs button[data-i]', g);
    th.forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-i'); mi.src = b.getAttribute('data-src'); main.setAttribute('data-lb-start', i); th.forEach(function (x) { x.classList.toggle('on', x === b); if (x === b) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }); if (cnt) cnt.textContent = (i + 1) + ' / ' + cnt.getAttribute('data-total'); }); });
  });

  /* popups: a corner car card and the giveaway modal. Their data is fetched when the timer fires. ?demo shows both at once, ignores storage and does not write to it. */
  (function () {
    var CARD_DELAY = 45000, GV_DELAY = 90000, SKIN = document.body.getAttribute('data-skin') || 'kino', KEY_CARD = 'vl-corner-closed-' + SKIN, KEY_GV = 'vl-gv-shown-' + SKIN;
    var mode = document.body.getAttribute('data-popups'), card = $('#corner'), gv = $('#gv');
    if (mode === 'off' || !card || !gv) return;
    var demo = /[?&]demo(?:[=&]|$)/.test(location.search), loaded;
    var load = function () { return loaded || (loaded = fetch(document.body.getAttribute('data-popups-json') || ROOT + 'assets/popups.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })); };
    var seen = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, mark = function (k) { try { sessionStorage.setItem(k, '1'); } catch (e) {} };
    var busy = function () { return !!$('dialog[open]') || panel.classList.contains('open'); };
    function showCard() {
      if (!demo && seen(KEY_CARD)) return;
      load().then(function (d) {
        var cur = cpm && cpm.getAttribute('data-kind') !== 'new' ? curId : 0;
        var list = d.cars.filter(function (c) { return c.id !== cur; }), tries = 0;
        /* the card shows only a car whose photo loads: up to 3 draws, then no card */
        (function next() {
          if (!list.length || tries++ >= 3) return;
          var c = list.splice(Math.floor(Math.random() * list.length), 1)[0], im = new Image();
          im.onerror = next;
          im.onload = function () {
            /* ?demo shows the card together with the giveaway modal, so an open dialog does not hold it back there */
            if (!demo && busy()) return;
            card.innerHTML = VR.nbsp(VR.cornerCard(c, ROOT) + '<button class="x" type="button" aria-label="Закрыть">×</button>');
            card.hidden = false;
            $('.x', card).addEventListener('click', function () { card.hidden = true; if (!demo) mark(KEY_CARD); });
          };
          im.src = c.photo;
        })();
      }).catch(function () {});
    }
    function showGv() {
      if (mode === 'card' || (!demo && seen(KEY_GV))) return;
      load().then(function (d) {
        var g = d.gv, btn = '<div class="row"><a class="btn b b-red btn-md" href="' + VR.esc(ROOT + g.href) + '">' + VR.esc(g.btn) + '</a></div>';
        /* the banner when it loads (its alt repeats the words on the banner), else the giveaway facts as text */
        var open = function (pic) {
          if (busy()) return;
          gv.classList.toggle('pic', !!pic);
          $('#gv-body').innerHTML = pic ? '<img id="gv-t" src="' + VR.esc(pic) + '" alt="' + VR.esc(g.img.alt) + '">' + btn
            : VR.nbsp('<h3 id="gv-t">' + VR.esc(g.title) + '</h3><ul class="gv-l">' + g.lines.map(function (l) { return '<li>' + VR.esc(l) + '</li>'; }).join('') + '</ul>' + btn);
          if (!demo) mark(KEY_GV);
          gv.showModal();
        };
        var src = g.img && (window.matchMedia('(max-width:700px)').matches ? g.img.m : g.img.d), im = new Image();
        if (!src) return open();
        im.onload = function () { open(src); }; im.onerror = function () { open(); }; im.src = src;
      }).catch(function () {});
    }
    setTimeout(showCard, demo ? 0 : CARD_DELAY);
    setTimeout(showGv, demo ? 0 : GV_DELAY);
  })();

  /* list pages: filters, sorting, «показать ещё» on the embedded prototype data */
  function listApp(o) {
    var box = $(o.box); if (!box) return;
    var items = o.items, bar = $('#fbar'), sort = $('[data-sort]'), cnt = $('#f-cnt'), more = $('#f-more'), reset = $('#f-reset'), open = $('#f-open'), shown = o.page;
    var qs = new URLSearchParams(location.search);
    $$('[data-f]').forEach(function (el) { var v = qs.get(el.getAttribute('data-f')); if (v == null) return; if (el.type === 'checkbox') el.checked = v === '1'; else { el.value = v; if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.selectedIndex = 0; } });
    function state() { var s = {}; $$('[data-f]').forEach(function (el) { s[el.getAttribute('data-f')] = el.type === 'checkbox' ? el.checked : el.value.trim(); }); return s; }
    function active(s) { var n = 0; $$('[data-f]').forEach(function (el) { var k = el.getAttribute('data-f'); if (el.type === 'checkbox' ? el.checked !== el.defaultChecked : !!s[k]) n++; }); return n; }
    function draw(resetPage) {
      var s = state(); if (resetPage) shown = o.page;
      var list = items.filter(function (it) { return o.match(it, s); });
      var cmp = o.sorts[sort.value]; if (cmp) list = list.slice().sort(cmp);
      box.innerHTML = VR.nbsp(VR.listHtml(list, shown, o.card, o.tail));
      $('#f-empty').hidden = list.length > 0; box.hidden = !list.length;
      var n = active(s);
      cnt.textContent = o.count(list.length, Math.min(shown, list.length), n);
      more.hidden = shown >= list.length; if (!more.hidden) more.textContent = 'Показать ещё ' + Math.min(o.page, list.length - shown);
      reset.hidden = !n; if (open) { $('span', open).textContent = n ? String(n) : ''; open.setAttribute('aria-label', n ? 'Фильтры, выбрано: ' + n : 'Фильтры'); }
      scrub(box); chkClamp();
    }
    bar.addEventListener('input', function (e) { if (e.target.tagName === 'SELECT' || e.target.type === 'checkbox') return; draw(true); }); bar.addEventListener('change', function () { draw(true); });
    /* a control of the bar that stands outside the form (form="fbar") sends its events past it */
    $$('[data-f]').filter(function (el) { return !bar.contains(el); }).forEach(function (el) { el.addEventListener('change', function () { draw(true); }); });
    bar.addEventListener('submit', function (e) { e.preventDefault(); });
    sort.addEventListener('change', function () { draw(true); });
    more.addEventListener('click', function () { shown += o.page; draw(false); });
    function clear() { bar.reset(); draw(true); }
    reset.addEventListener('click', clear); $$('[data-f-reset]').forEach(function (b) { b.addEventListener('click', clear); });
    if (open) { open.addEventListener('click', function () { var on = bar.classList.toggle('open'); open.setAttribute('aria-expanded', on); }); var done = $('#f-done'); if (done) done.addEventListener('click', function () { bar.classList.remove('open'); open.setAttribute('aria-expanded', false); box.scrollIntoView({ block: 'start', behavior: 'auto' }); }); }
    draw(true);
  }
  var byNum = VR.byNum;
  var cars = data('d-cars');
  if (cars && $('#list-cars')) listApp({
    box: '#list-cars', items: cars, page: VR.PAGE, card: function (c) { return VR.carCard(c, { root: ROOT }); },
    count: VR.carsShown,
    match: function (c, s) {
      return (s.sold || !c.sold) && (!s.brand || VR.brandOf(c) === s.brand) && (!s.body || c.body === s.body) && (!s.fuel || c.fuel === s.fuel) && (!s.drive || c.drive === s.drive) &&
        (!s.loc || c.loc === s.loc) && (!s.price || c.price <= +s.price) && (!s.year || c.year >= +s.year) && (!s.km || c.km <= +s.km);
    },
    sorts: { cheap: byNum('price', 1), dear: byNum('price', -1), year: byNum('year', -1), km: byNum('km', 1), fresh: VR.byIdDesc },
    tail: VR.TAIL.cars
  });
  var ncars = data('d-newcars');
  if (ncars && $('#list-new')) listApp({
    box: '#list-new', items: ncars, page: VR.PAGE, card: function (c) { return VR.newCarCard(c, { root: ROOT }); },
    count: VR.carsShown,
    match: function (c, s) { return (!s.brand || VR.brandOf(c) === s.brand) && (!s.price || c.price <= +s.price) && (!s.hp || (c.hp && (s.hp === 'lo' ? c.hp <= VR.HP_LIMIT : c.hp > VR.HP_LIMIT))) && (!s.year || c.year >= +s.year); },
    sorts: { cheap: byNum('price', 1), dear: byNum('price', -1), year: byNum('year', -1), fresh: VR.byIdDesc },
    tail: VR.TAIL.newcars
  });
  var cls = data('d-clients');
  if (cls && $('#list-cl')) listApp({
    box: '#list-cl', items: cls, page: VR.PAGE, card: function (x) { return VR.clientCard(x); },
    count: VR.carsShown,
    match: function (c, s) { var p = (s.price || '').split('-'); return (!s.brand || c.brand === s.brand) && (!s.price || (c.price >= +p[0] && c.price <= +p[1])) && (!s.place || c.place.toLowerCase().indexOf(s.place.toLowerCase()) >= 0); },
    sorts: { fresh: null, cheap: byNum('price', 1), dear: byNum('price', -1), year: byNum('year', -1) }
  });
  var rvs = data('d-reviews');
  if (rvs && $('#list-rv')) {
    var gal = $('#rv-gal'), withPh = $('[data-f=photo]');
    rvs = VR.indexed(rvs);
    var rvMatch = function (r, s) { return (!s.platform || r.source === s.platform) && (!s.brand || r.brand === s.brand) && (!s.photo || r.photos.length > 0); };
    listApp({
      box: '#list-rv', items: rvs, page: VR.RV_PAGE, card: function (r) { return VR.reviewCard(r, { i: r._i, find: true }); },
      count: VR.rvShown,
      match: rvMatch,
      sorts: { best: null, fresh: VR.byDateDesc }
    });
    var drawGal = function () {
      var b = $('[data-f=brand]').value, pf = $('[data-f=platform]').value; gal.hidden = !withPh.checked; if (gal.hidden) { gal.innerHTML = ''; return; }
      gal.innerHTML = rvs.filter(function (r) { return rvMatch(r, { brand: b, platform: pf }); }).map(function (r) { return r.photos.map(function (p) { return '<button type="button" data-lb="rv-gal" data-full="' + VR.esc(p) + '" data-cap="' + VR.esc(r.author + (r.car ? ' · ' + r.car : '')) + '" aria-label="Открыть фото"><img src="' + VR.esc(p) + '" alt="Фото из отзыва, автор ' + VR.esc(r.author) + '" loading="lazy"></button>'; }).join(''); }).join('');
    };
    $('#fbar').addEventListener('change', drawGal); $('#fbar').addEventListener('reset', function () { setTimeout(drawGal, 0); }); drawGal();
    /* platform and brand chips drive the hidden selects; a form reset (the reset buttons) puts them back */
    ['platform', 'brand'].forEach(function (k) {
      var chips = $$('[data-' + k + ']'), sel = $('[data-f=' + k + ']');
      var sync = function () { chips.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-' + k) === sel.value); }); };
      chips.forEach(function (c) { c.addEventListener('click', function () { sel.value = c.getAttribute('data-' + k); sync(); sel.dispatchEvent(new Event('change', { bubbles: true })); }); });
      $('#fbar').addEventListener('reset', function () { setTimeout(sync, 0); });
    });
  }

  /* motion */
  (function () {
  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  gsap.registerPlugin(ScrollTrigger);
  function split(node) {
    [].slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var fr = document.createDocumentFragment(); n.textContent.split(/([ \t\n\r]+)/).forEach(function (t) {
          if (!t) return; if (/^[ \t\n\r]+$/.test(t)) { fr.appendChild(document.createTextNode(' ')); }
          else { var w = document.createElement('span'); w.className = 'w'; var i = document.createElement('span'); i.className = 'wi'; i.textContent = t; w.appendChild(i); fr.appendChild(w); }
        }); n.replaceWith(fr);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') split(n);
    });
  }
  /* one entrance: the hero H1 word by word (part of «Кино»); cards only fade in. One curve (power3.out). */
  $$('.h1[data-split]').forEach(function (el) {
    split(el);
    gsap.from($$('.wi', el), { yPercent: 115, duration: 1, ease: 'power3.out', stagger: .07, delay: .15 });
  });
  $$('.rv').forEach(function (el) { gsap.from(el, { opacity: 0, duration: .4, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }); });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
  })();
});
