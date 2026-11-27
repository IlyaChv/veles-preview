/* Veles Auto — concept A «Кино» v2: shared behaviour. Forms never send anything: the success state is local. */
document.addEventListener('DOMContentLoaded', function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ROOT = document.body.getAttribute('data-root') || '';
  var VR = window.VR;
  function data(id) { var e = document.getElementById(id); return e ? JSON.parse(e.textContent) : null; }

  /* car pages: ?id= renders the chosen car from the embedded catalog data (runs before the gallery, cards and reviews are wired up) */
  var cpm = $('#cp-main');
  if (cpm) (function () {
    var isNew = cpm.getAttribute('data-kind') === 'new', list = data(isNew ? 'd-newcars' : 'd-cars') || [];
    var id = +(new URLSearchParams(location.search).get('id') || 0);
    var c = list.filter(function (x) { return x.id === id; })[0];
    if (!c || id === +cpm.getAttribute('data-id')) return;
    var o = data('d-cpo'), v = VR.carView(c, null, o);
    cpm.innerHTML = VR.nbsp(v.main);
    document.title = v.title;
    $('#ph-t').innerHTML = v.name;
    var cur = $('.crumbs [aria-current]'); if (cur) cur.textContent = c.title;
    var lead = $('.pagehero .lead'); if (lead) lead.innerHTML = VR.nbsp(v.lead);
    var canon = $('link[rel=canonical]'); if (canon) canon.href = 'https://veles-auto-dv.ru/' + (isNew ? 'new_car_page/' : 'car_page/') + c.id;
    $$('script[type="application/ld+json"]').forEach(function (s) { if (/"@type":"Car"/.test(s.textContent)) s.textContent = JSON.stringify(v.ld); });
    var mb = $('#mbar [data-lead]');
    if (mb) { mb.textContent = v.mbar.label; mb.setAttribute('data-lead', v.mbar.lead); mb.setAttribute('data-sub', v.mbar.sub); mb.setAttribute('data-ctx', v.ctx); }
    var mtg = $('#mbar a[href*="t.me"]'); if (mtg) mtg.href = v.tgHref;
    var cb = $('.cta-band [data-lead]');
    if (cb) { $('#cta-t').textContent = v.cta.h; $('.cta-band #cta-t + p').innerHTML = VR.nbsp(v.cta.p); cb.textContent = v.cta.btn; cb.setAttribute('data-lead', v.cta.lead); cb.setAttribute('data-ctx', v.ctx); }
    var sim = VR.similar(list, c, isNew);
    $('#sim-t').textContent = sim.title;
    $('#sim-list').innerHTML = VR.nbsp(sim.list.map(function (x) { return (isNew ? VR.newCarCard : VR.carCard)(x, { root: ROOT }); }).join('') + VR.tileAsk(c, isNew));
    var rv = data('d-reviews'), box = $('#cp-rv');
    if (rv && box) { rv.forEach(function (r, i) { r._i = i; }); box.innerHTML = VR.nbsp(VR.pickReviews(rv, v.brand, 3).map(function (r) { return VR.reviewCard(r, { i: r._i }); }).join('')); }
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
    if (ftMq.matches) d.open = false;
    d.addEventListener('toggle', function () { if (!ftMq.matches && !d.open) d.open = true; });
  });

  /* lead dialog: title, subtitle and context come from the trigger */
  var dlg = $('#lead');
  var DEF_SUB = 'Пришлём расчёт с пошлиной, утильсбором и доставкой до вашего города.';
  function openLead(b) {
    if (panel.classList.contains('open')) { panel.classList.remove('open'); document.body.style.overflow = ''; bg.setAttribute('aria-expanded', false); }
    $('#lead-t').textContent = b.getAttribute('data-lead') || 'Рассчитать стоимость авто';
    $('#lead-sub').textContent = b.getAttribute('data-sub') || DEF_SUB;
    var ctx = b.getAttribute('data-ctx'), box = $('#lead-ctx');
    box.hidden = !ctx; if (ctx) { $('b', box).textContent = ctx; $('#lead-ctx-in').value = ctx; } else $('#lead-ctx-in').value = '';
    var kind = b.getAttribute('data-kind') || '';
    $('#lead-credit').hidden = kind !== 'credit';
    $('#lead-wish').hidden = !!ctx || kind === 'credit' || kind === 'call';
    $('#lead-btn').textContent = b.getAttribute('data-btn') || (kind === 'call' ? 'Жду звонка' : 'Получить расчёт');
    var f = $('form', dlg); f.hidden = false; $('.ok', dlg).classList.remove('show');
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
      e.preventDefault(); if (!f.checkValidity()) { f.reportValidity(); return; }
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
  function chkClamp() { $$('.rv-text.clamp').forEach(function (t) { var b = t.nextElementSibling; if (b && b.classList.contains('rv-more')) b.hidden = !(t.scrollHeight > t.clientHeight + 1); }); }
  chkClamp(); addEventListener('resize', chkClamp); addEventListener('load', chkClamp); if (document.fonts && document.fonts.ready) document.fonts.ready.then(chkClamp);
  if (window.Swiper && $('.rv-swiper')) { new Swiper('.rv-swiper', { slidesPerView: 'auto', spaceBetween: 18, navigation: { nextEl: '.rv-next', prevEl: '.rv-prev' }, keyboard: { enabled: true }, grabCursor: true, a11y: { prevSlideMessage: 'Предыдущие отзывы', nextSlideMessage: 'Следующие отзывы', firstSlideMessage: 'Это первый отзыв', lastSlideMessage: 'Это последний отзыв', slideLabelMessage: 'Отзыв {{index}} из {{slidesLength}}' } }); }

  /* sticky mobile bar */
  var mbar = $('#mbar');
  if (mbar) {
    var hero = $('.hero');
    var showBar = function () { mbar.classList.toggle('show', !hero || scrollY > hero.offsetHeight * .6); };
    showBar(); addEventListener('scroll', showBar, { passive: true });
  }

  /* video: load the player only on click */
  $$('[data-video]').forEach(function (b) { b.addEventListener('click', function () { var f = document.createElement('iframe'); f.src = b.getAttribute('data-video'); f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; f.title = 'Видео Veles Auto'; b.appendChild(f); b.style.cursor = 'default'; }, { once: true }); });
  /* map: load on click */
  $$('[data-map]').forEach(function (b) { b.addEventListener('click', function () { var box = b.closest('.mapbox'), f = document.createElement('iframe'); f.src = b.getAttribute('data-map'); f.title = 'Карта: офис Veles Auto'; f.loading = 'lazy'; box.appendChild(f); }); });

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
    th.forEach(function (b) { b.addEventListener('click', function () { var i = +b.getAttribute('data-i'); mi.src = b.getAttribute('data-src'); main.setAttribute('data-lb-start', i); th.forEach(function (x) { x.classList.toggle('on', x === b); }); if (cnt) cnt.textContent = (i + 1) + ' / ' + cnt.getAttribute('data-total'); }); });
  });

  /* list pages: filters, sorting, «показать ещё» on the embedded prototype data */
  function listApp(o) {
    var box = $(o.box); if (!box) return;
    var items = o.items, bar = $('#fbar'), sort = $('[data-sort]'), cnt = $('#f-cnt'), more = $('#f-more'), reset = $('#f-reset'), open = $('#f-open'), shown = o.page;
    var qs = new URLSearchParams(location.search);
    $$('[data-f]', bar).forEach(function (el) { var v = qs.get(el.getAttribute('data-f')); if (v == null) return; if (el.type === 'checkbox') el.checked = v === '1'; else { el.value = v; if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.selectedIndex = 0; } });
    function state() { var s = {}; $$('[data-f]', bar).forEach(function (el) { s[el.getAttribute('data-f')] = el.type === 'checkbox' ? el.checked : el.value.trim(); }); return s; }
    function active(s) { var n = 0; $$('[data-f]', bar).forEach(function (el) { var k = el.getAttribute('data-f'); if (el.type === 'checkbox' ? el.checked !== el.defaultChecked : !!s[k]) n++; }); return n; }
    function draw(resetPage) {
      var s = state(); if (resetPage) shown = o.page;
      var list = items.filter(function (it) { return o.match(it, s); });
      var cmp = o.sorts[sort.value]; if (cmp) list = list.slice().sort(cmp);
      box.innerHTML = VR.nbsp(list.slice(0, shown).map(o.card).join('') + (list.length && o.tail && shown >= list.length ? o.tail : ''));
      $('#f-empty').hidden = list.length > 0; box.hidden = !list.length;
      var n = active(s);
      cnt.textContent = o.count(list.length, Math.min(shown, list.length), n);
      more.hidden = shown >= list.length; if (!more.hidden) more.textContent = 'Показать ещё ' + Math.min(o.page, list.length - shown);
      reset.hidden = !n; if (open) { $('span', open).textContent = n ? String(n) : ''; open.setAttribute('aria-label', n ? 'Фильтры, выбрано: ' + n : 'Фильтры'); }
      scrub(box); chkClamp();
    }
    bar.addEventListener('input', function () { draw(true); }); bar.addEventListener('change', function () { draw(true); });
    bar.addEventListener('submit', function (e) { e.preventDefault(); });
    sort.addEventListener('change', function () { draw(true); });
    more.addEventListener('click', function () { shown += o.page; draw(false); });
    function clear() { bar.reset(); draw(true); }
    reset.addEventListener('click', clear); $$('[data-f-reset]').forEach(function (b) { b.addEventListener('click', clear); });
    if (open) { open.addEventListener('click', function () { var on = bar.classList.toggle('open'); open.setAttribute('aria-expanded', on); }); var done = $('#f-done'); if (done) done.addEventListener('click', function () { bar.classList.remove('open'); open.setAttribute('aria-expanded', false); box.scrollIntoView({ block: 'start', behavior: 'auto' }); }); }
    draw(true);
    return { draw: draw };
  }
  var byNum = function (k, d) { return function (a, b) { return (a[k] - b[k]) * d; }; };
  /* «Показано …»: N is what is on screen; «из M» while «Показать ещё» has more; «по фильтру» only when a filter is on */
  var shownTxt = function (nom, gen) {
    return function (total, shown, act) {
      if (!total) return 'Ничего не найдено';
      var tail = shown < total ? shown + ' из ' + total + ' ' + (total % 10 === 1 && total % 100 !== 11 ? gen[0] : gen[1]) : total + ' ' + VR.plural(total, nom[0], nom[1], nom[2]);
      return (act ? 'Показано по фильтру: ' : shown < total ? 'Показано ' : VR.plural(total, 'Показан ', 'Показано ', 'Показано ')) + tail;
    };
  };
  var cars = data('d-cars');
  if (cars && $('#list-cars')) listApp({
    box: '#list-cars', items: cars, page: 12, card: function (c) { return VR.carCard(c, { root: ROOT }); },
    count: function (n) { return n ? 'Найдено ' + n + ' ' + VR.plural(n, 'автомобиль', 'автомобиля', 'автомобилей') : 'Ничего не найдено'; },
    match: function (c, s) {
      return (s.sold || !c.sold) && (!s.brand || c.title.split(' ')[0] === s.brand) && (!s.body || c.body === s.body) && (!s.fuel || c.fuel === s.fuel) && (!s.drive || c.drive === s.drive) &&
        (!s.loc || c.loc === s.loc) && (!s.price || c.price <= +s.price) && (!s.year || c.year >= +s.year) && (!s.km || c.km <= +s.km);
    },
    sorts: { cheap: byNum('price', 1), dear: byNum('price', -1), year: byNum('year', -1), km: byNum('km', 1), fresh: byNum('id', -1) },
    tail: '<div class="tile-ask"><h3>Не нашли нужную машину?</h3><p>Подберём на аукционах Японии, в Корее или Китае под ваш бюджет.</p><button class="btn b b-red btn-md" type="button" data-lead="Подобрать авто под заказ">Подобрать под заказ</button></div>'
  });
  var ncars = data('d-newcars');
  if (ncars && $('#list-new')) listApp({
    box: '#list-new', items: ncars, page: 12, card: function (c) { return VR.newCarCard(c, { root: ROOT }); },
    count: function (n) { return n ? 'Найдено ' + n + ' ' + VR.plural(n, 'автомобиль', 'автомобиля', 'автомобилей') : 'Ничего не найдено'; },
    match: function (c, s) { return (!s.brand || c.title.split(' ')[0] === s.brand) && (!s.price || c.price <= +s.price) && (!s.hp || (c.hp && (s.hp === 'lo' ? c.hp <= 160 : c.hp > 160))) && (!s.year || c.year >= +s.year); },
    sorts: { cheap: byNum('price', 1), dear: byNum('price', -1), year: byNum('year', -1), fresh: byNum('id', -1) },
    tail: '<div class="tile-ask"><h3>Нужна другая модель или комплектация?</h3><p>Соберём автомобиль под заказ: цвет, салон, опции.</p><button class="btn b b-red btn-md" type="button" data-lead="Новый авто под заказ">Собрать под заказ</button></div>'
  });
  var cls = data('d-clients');
  if (cls && $('#list-cl')) listApp({
    box: '#list-cl', items: cls, page: 12, card: VR.clientCard,
    count: shownTxt(['автомобиль', 'автомобиля', 'автомобилей'], ['автомобиля', 'автомобилей']),
    match: function (c, s) { var p = (s.price || '').split('-'); return (!s.brand || c.brand === s.brand) && (!s.price || (c.price >= +p[0] && c.price <= +p[1])) && (!s.place || c.place.toLowerCase().indexOf(s.place.toLowerCase()) >= 0); },
    sorts: { fresh: null, cheap: byNum('price', 1), dear: byNum('price', -1), year: byNum('year', -1) }
  });
  var rvs = data('d-reviews');
  if (rvs && $('#list-rv')) {
    var gal = $('#rv-gal'), withPh = $('[data-f=photo]');
    rvs.forEach(function (r, i) { r._i = i; });
    listApp({
      box: '#list-rv', items: rvs, page: 9, card: function (r) { return VR.reviewCard(r, { i: r._i, find: true }); },
      count: shownTxt(['отзыв', 'отзыва', 'отзывов'], ['отзыва', 'отзывов']),
      match: function (r, s) { return (!s.brand || r.brand === s.brand) && (!s.photo || r.photos.length > 0); },
      sorts: { best: null, fresh: function (a, b) { return a.date < b.date ? 1 : -1; } }
    });
    var drawGal = function () {
      var b = $('[data-f=brand]').value; gal.hidden = !withPh.checked; if (gal.hidden) { gal.innerHTML = ''; return; }
      gal.innerHTML = rvs.filter(function (r) { return !b || r.brand === b; }).map(function (r) { return r.photos.map(function (p) { return '<button type="button" data-lb="rv-gal" data-full="' + VR.esc(p) + '" data-cap="' + VR.esc(r.author + (r.car ? ' · ' + r.car : '')) + '" aria-label="Открыть фото"><img src="' + VR.esc(p) + '" alt="Фото из отзыва, автор ' + VR.esc(r.author) + '" loading="lazy"></button>'; }).join(''); }).join('');
    };
    $('#fbar').addEventListener('change', drawGal); $('#f-reset').addEventListener('click', function () { setTimeout(drawGal, 0); }); drawGal();
    /* brand chips drive the hidden select */
    $$('[data-brand]').forEach(function (c) { c.addEventListener('click', function () { var s = $('[data-f=brand]'); s.value = c.getAttribute('data-brand'); $$('[data-brand]').forEach(function (x) { x.setAttribute('aria-pressed', x === c); }); s.dispatchEvent(new Event('change', { bubbles: true })); }); });
    $('#f-reset').addEventListener('click', function () { $$('[data-brand]').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-brand') === ''); }); });
  }

  /* motion */
  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  gsap.registerPlugin(ScrollTrigger);
  function split(node) {
    [].slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var fr = document.createDocumentFragment(); n.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t) return; if (/^\s+$/.test(t)) { fr.appendChild(document.createTextNode(' ')); }
          else { var w = document.createElement('span'); w.className = 'w'; var i = document.createElement('span'); i.className = 'wi'; i.textContent = t; w.appendChild(i); fr.appendChild(w); }
        }); n.replaceWith(fr);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') split(n);
    });
  }
  /* one entrance: the hero H1 word by word (part of «Кино»), the car a short fade; cards only fade in. One curve (power3.out). */
  $$('.h1[data-split]').forEach(function (el) {
    split(el);
    gsap.from($$('.wi', el), { yPercent: 115, duration: 1, ease: 'power3.out', stagger: .07, delay: .15 });
  });
  $$('.rv').forEach(function (el) { gsap.from(el, { opacity: 0, duration: .4, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }); });
  if ($('.hero')) {
    gsap.from('.hero-car-wrap', { x: 12, opacity: 0, duration: .45, ease: 'power3.out' });
    var H = function () { return Math.min(innerHeight, 940); };
    /* the pin is half as long as in v1 and the text with its buttons stays on screen for the whole pin */
    /* same breakpoint as the two-column hero in site.css; the car grows from its bottom-left corner, away from the text */
    gsap.matchMedia().add('(min-width:1000px)', function () {
      gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: function () { return '+=' + H() * .45; }, pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true } })
        .to('.hero-car', { scale: 1.06, ease: 'none' }, 0)
        .to('.hero-word', { xPercent: -10, ease: 'none' }, 0);
    });
  }
  var sec = $('#scheme');
  if (sec) gsap.matchMedia().add('(min-width:1024px)', function () {
    var track = $('.sch-track', sec), pin = $('.sch-pin', sec);
    sec.classList.add('h-mode');
    var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
    gsap.to(track, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
    gsap.to('.sch-bar i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + dist(); }, scrub: true, invalidateOnRefresh: true } });
    return function () { sec.classList.remove('h-mode'); };
  });
  addEventListener('load', function () { ScrollTrigger.refresh(); });
});
