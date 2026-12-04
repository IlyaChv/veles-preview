/* Card templates shared by the build script (node) and the pages (browser). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var NB = ' ';
  var SEP = NB + '· '; // a «·» separator never starts a line
  /* Numbers never break across lines: a non-breaking space inside numbers («10 240», «1 901 000»), before ₽ and before a unit;
     a dash never starts a line. nbsp(html) touches text between tags plus the data-ctx/-sub/-lead/-btn/-cap attributes
     (they become modal text) and leaves <script> and <style> alone. Used by the build on every page and by site.js on ?id= car pages. */
  function nbText(s) {
    return s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1' + NB).replace(/ ₽/g, NB + '₽').replace(/(\d) (?=(?:км|л\.с\.|л|млн|тыс|мм|лет)(?![а-яё]))/g, '$1' + NB).replace(/([^\s>]) —/g, '$1' + NB + '—').replace(/ (?=[→↗])/g, NB);
  }
  function nbsp(html) {
    return html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]*>)/i).map(function (t, i) {
      if (!(i % 2)) return nbText(t);
      if (/^<(script|style)/i.test(t)) return t;
      return t.replace(/(data-(?:ctx|sub|lead|btn|cap)=")([^"]*)/g, function (m, a, v) { return a + nbText(v); });
    }).join('');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, NB); }
  function rub(n) { return num(n) + NB + '₽'; }
  function liters(e) { return String(e.toFixed ? e.toFixed(1) : e).replace('.', ',') + NB + 'л'; }
  var MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  function date(iso) { var p = iso.split('-'); return (+p[2]) + NB + MON[+p[1] - 1] + ' ' + p[0]; }
  function plural(n, a, b, c) { var m = n % 100, k = n % 10; return (m > 10 && m < 20) ? c : k === 1 ? a : (k > 1 && k < 5) ? b : c; }
  // the make is the first word of the title: the car data carries no brand field
  function brandOf(c) { return c.title.split(' ')[0]; }
  function carWord(n) { return plural(n, 'автомобиль', 'автомобиля', 'автомобилей'); }

  function photos(list, alt, eager) {
    var h = '';
    list.forEach(function (u, i) { h += '<img src="' + esc(u) + '" alt="' + (i ? '' : esc(alt)) + '" width="340" height="210"' + (i || !eager ? ' loading="lazy"' : '') + '>'; });
    if (list.length > 1) { h += '<span class="dots" aria-hidden="true">'; list.forEach(function (u, i) { h += '<i' + (i ? '' : ' class="on"') + '></i>'; }); h += '</span>'; }
    return h;
  }
  // card tags: one quiet line through «·» instead of pills; «Лучшая цена» is a sales claim, not a property of the car
  function shownTags(list) { return list.filter(function (t) { return t !== 'Лучшая цена'; }); }
  function driveText(c) { return c.drive ? esc(c.drive.toLowerCase()) + NB + 'привод' : ''; }
  var HP_LIMIT = 160;
  function hpText(hp) { return hp + NB + 'л.с.'; }
  function tags(list) {
    list = shownTags(list);
    return list.length ? '<p class="tags">' + list.map(esc).join(SEP) + '</p>' : '';
  }
  // winter: the badge shows the car's own percent (U+2212 minus); the name is read out as a sentence
  function saleFlag(c) { return '<span class="flag sale" role="img" aria-label="Скидка ' + esc(c.pct) + '%">−' + esc(c.pct) + '%</span>'; }
  function carHref(root, c) { return root + 'car_page/?id=' + esc(c.id); }
  function priceLine(c) { return '<p class="p">' + rub(c.price) + (c.old ? ' <s class="was">' + rub(c.old) + '</s>' : '') + '</p>'; }
  function carCard(c, o) {
    var flags = '';
    if (c.sale) flags += saleFlag(c);
    if (c.sold) flags += '<span class="flag k">Продано</span>';
    else if (c.loc === 'rf') flags += '<span class="flag">В наличии в РФ</span>';
    // one flag on the photo, only when it changes the decision (sold / already in Russia); catalogue badges are not shown on the card
    return '<a class="car' + (c.sold ? ' is-sold' : '') + '" href="' + carHref(o.root, c) + '">' +
      '<div class="car-img" data-n="' + c.photos.length + '">' + photos(c.photos, c.title + ', ' + c.year + ' год', o.eager) +
      (flags ? '<span class="flags">' + flags + '</span>' : '') +
      (c.grade ? '<span class="grade" role="img" title="Аукционная оценка" aria-label="Аукционная оценка ' + esc(c.grade) + '"><i aria-hidden="true">★</i>' + esc(c.grade) + '</span>' : '') + '</div>' +
      '<div class="car-b"><h3>' + esc(c.title) + '</h3>' +
      '<p class="m">' + [c.year, num(c.km) + NB + 'км', esc(c.body)].filter(Boolean).join(SEP) + '</p>' +
      '<p class="m">' + [liters(c.engine), esc(c.fuel.toLowerCase()), driveText(c)].filter(Boolean).join(SEP) + '</p>' +
      tags(c.tags) +
      priceLine(c) + '<p class="cr">' + (c.sold ? 'Привезём такой же под заказ' : 'В кредит от ' + rub(c.credit) + '/мес') + '</p></div></a>';
  }
  // the corner popup card (site.js): a car of assets/popups.json, one photo, «Авто в наличии» or the sale label
  function cornerCard(c, root) {
    return '<a class="car" href="' + carHref(root, c) + '"><div class="car-img"><img src="' + esc(c.photo) + '" alt="' + esc(c.title + ', ' + c.year + ' год') + '" width="340" height="210"></div>' +
      '<div class="car-b">' + '<p class="cn-tg' + (c.sale ? ' sale' : '') + '"><b>' + esc(c.sale || 'Авто в наличии') + '</b></p>' + '<h3>' + esc(c.title) + ', ' + esc(c.year) + '</h3><p class="m">' + [liters(c.engine), esc(c.fuel.toLowerCase()), num(c.km) + NB + 'км'].join(SEP) + '</p>' +
      priceLine(c) + '<p class="cr">В кредит от ' + rub(c.credit) + '/мес</p></div></a>';
  }
  function newCarCard(c, o) {
    var hp = c.hp ? hpText(c.hp) + SEP + (c.hp <= HP_LIMIT ? 'до ' : 'свыше ') + HP_LIMIT : '';
    return '<a class="car" href="' + o.root + 'new_car_page/?id=' + esc(c.id) + '">' +
      '<div class="car-img" data-n="' + c.photos.length + '">' + photos(c.photos, c.title + ', ' + c.year + ' год', o.eager) + '</div>' +
      '<div class="car-b"><h3>' + esc(c.title) + '</h3>' +
      '<p class="m">' + [c.year, liters(c.engine), esc(c.fuel.toLowerCase()), driveText(c)].filter(Boolean).join(SEP) + '</p>' +
      (c.trim ? '<p class="m">' + esc(c.trim) + '</p>' : '') +
      (hp ? '<p class="tags">' + hp + '</p>' : '') +
      '<p class="p">' + rub(c.price) + '</p><p class="cr">В кредит от ' + rub(c.credit) + '/мес</p></div></a>';
  }
  // o.btn: the button class; the dark home row passes 'b-line', the light /clients grid keeps the default
  function clientCard(c, o) {
    o = o || {};
    var t = c.title + (c.year ? ' ' + c.year : '');
    return '<article class="cl"><button class="car-img" type="button" data-lb="cl" data-full="' + esc(c.img) + '" data-cap="' + esc(t + ' · для ' + c.who + ' из ' + c.place) + '" aria-label="Увеличить фото: ' + esc(t) + '"><img src="' + esc(c.img) + '" alt="' + esc(t) + '" loading="lazy" width="380" height="285"></button>' +
      '<div class="cl-b"><h3>' + esc(t) + '</h3><p class="for">Для ' + esc(c.who) + ' из <span class="nb">' + esc(c.place).replace(/^г\. /, 'г.' + NB) + '</span></p>' +
      '<small>Итоговая стоимость</small><p class="p">' + rub(c.price) + '</p>' +
      '<button class="btn b ' + (o.btn || 'b-ink') + ' btn-md" type="button" data-lead="Хочу такой же" data-ctx="' + esc(t) + '" data-sub="Посчитаем, сколько такая машина стоит сегодня: по текущим торгам и курсу.">Хочу такой же</button></div></article>';
  }
  function stars(n) { return '<div class="stars" role="img" aria-label="Оценка ' + n + ' из 5">' + '★★★★★'.slice(0, n) + '</div>'; }
  // full review text: pros, cons, comment; labels only when the review has more than one part
  function rvText(r) {
    var p = [['Плюсы', r.pros], ['Минусы', r.cons], ['Комментарий', r.comment]].filter(function (x) { return x[1]; });
    return p.map(function (x) { return (p.length > 1 ? '<b>' + x[0] + ':</b> ' : '') + esc(x[1]); }).join('<br>');
  }
  function rvCar(r) { return r.car || r.brand || ''; }
  // source platform of a review: the platform's own icon in the card corner (assets/pl/, set in CSS) and a link to the review on that platform
  var SRC = { yandex: ['Отзыв с Яндекс Карт', 'Отзыв на Яндекс Картах'], '2gis': ['Отзыв из 2ГИС', 'Отзыв в 2ГИС'], 'vl.ru': ['Отзыв с vl.ru', 'Отзыв на vl.ru'] };
  function rvMark(r) { return '<span class="rv-mk mk-' + esc(r.source.replace(/\./g, '')) + '" role="img" aria-label="' + SRC[r.source][0] + '"></span>'; }
  function rvLink(r) { return '<a class="rv-link" href="' + esc(r.source_url) + '" target="_blank" rel="noopener">' + SRC[r.source][1] + NB + '↗</a>'; }
  function rvPhotoImg(r) { return '<img src="' + esc(r.photos[0]) + '" alt="Фото автомобиля из отзыва, автор ' + esc(r.author) + '" loading="lazy">' + (r.photos.length > 1 ? '<span class="ph-n" role="img" aria-label="ещё фото: ' + (r.photos.length - 1) + '">+' + (r.photos.length - 1) + '</span>' : ''); }
  // extra: markup between the «Читать полностью» button and the source link
  function rvBody(r, extra) {
    return '<div class="rv-body">' + stars(r.rating) +
      '<span class="rv-car"' + (rvCar(r) ? '' : ' aria-hidden="true"') + '>' + esc(rvCar(r)) + '</span>' +
      '<p class="rv-text clamp">' + rvText(r) + '</p><button class="rv-more" type="button" aria-expanded="false" hidden>Читать полностью</button>' + extra +
      rvLink(r) + '<div class="rv-foot"><b>' + esc(r.author) + '</b><time datetime="' + esc(r.date) + '">' + date(r.date) + '</time></div></div>';
  }
  // dark slide for the home swiper
  function reviewSlide(r) {
    var ph = r.photos.length ? '<div class="rv-ph">' + rvPhotoImg(r) + '</div>' : '';
    return '<div class="swiper-slide rv-card"><article>' + ph + rvMark(r) + rvBody(r, '') + '</article></div>';
  }
  // light card for /reviews and car pages
  function reviewCard(r, o) {
    o = o || {};
    var ph = '';
    if (r.photos.length) {
      ph = '<button class="rv-ph" type="button" data-lb="rv-' + o.i + '" data-full="' + esc(r.photos[0]) + '" data-cap="' + esc(r.author + (rvCar(r) ? ' · ' + rvCar(r) : '')) + '" aria-label="Открыть фото из отзыва">' + rvPhotoImg(r) + '</button>';
      r.photos.slice(1).forEach(function (p) { ph += '<span hidden data-lb="rv-' + o.i + '" data-full="' + esc(p) + '" data-cap="' + esc(r.author) + '"></span>'; });
    }
    return '<article class="rvc">' + ph + rvMark(r) + rvBody(r, r.car && o.find ? '<p class="rv-find"><button class="link back" type="button" data-lead="Найти похожую" data-ctx="' + esc(r.car) + '" data-sub="Подберём такую же модель и посчитаем цену на сегодня.">Найти похожую машину</button></p>' : '') + '</article>';
  }
  /* car pages: one view for the build (default car with its detail record) and the browser (?id= from the catalog data) */
  function tbd(t) { return '<span class="tbd">' + t + '</span>'; }
  function photoSize(u, s) { return String(u).replace('_340_210_', s); }
  function dl(l) { return l.filter(function (x) { return x[1] != null && x[1] !== ''; }).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join(''); }
  function gallery(ph, alt, g) {
    var n = ph.length, few = n <= 6, h = '<div data-gal><button class="gal-main" type="button" data-lb-open="' + g + '" data-lb-start="0" aria-label="Открыть фото на весь экран"><img src="' + esc(ph[0].s) + '" alt="' + esc(alt) + '" width="580" height="400" fetchpriority="high">' + (n > 1 ? '<span class="gal-count" data-total="' + n + '">1 / ' + n + '</span>' : '') + '</button>';
    if (n > 1) {
      h += '<div class="gal-thumbs' + (n <= 4 ? ' few' : '') + '">';
      ph.slice(0, few ? n : 5).forEach(function (p, i) { h += '<button type="button" data-i="' + i + '" data-src="' + esc(p.s) + '"' + (i ? '' : ' class="on" aria-current="true"') + ' aria-label="Фото ' + (i + 1) + '"><img src="' + esc(p.s) + '" alt="" width="145" height="100" loading="lazy"></button>'; });
      if (!few) h += '<button class="more" type="button" data-lb-open="' + g + '" data-lb-start="5" aria-label="Все ' + n + ' фото"><img src="' + esc(ph[5].s) + '" alt="" width="145" height="100" loading="lazy"><span class="rest">ещё ' + (n - 5) + '</span></button>';
      h += '</div>';
    }
    ph.forEach(function (p) { h += '<span hidden data-lb="' + g + '" data-full="' + esc(p.l) + '" data-cap="' + esc(alt) + '"></span>'; });
    return h + '</div>';
  }
  function carView(c, d, o) {
    d = d || {};
    var isNew = o.kind === 'new', name = esc(c.title), brand = brandOf(c);
    var ph = d.photos || c.photos.map(function (u) { return { s: photoSize(u, '_580_400_'), l: photoSize(u, '_1921_1080_') }; });
    var hp = d.hp || c.hp || null, sold = !isNew && c.sold;
    var ref = (isNew ? [c.trim] : [d.lot ? 'лот ' + d.lot : '', c.bodyCode ? 'кузов ' + c.bodyCode : '']).filter(Boolean);
    var ctx = c.title + ' ' + c.year + (isNew ? (c.trim ? ', ' + c.trim : '') : d.lot ? ', лот ' + d.lot : c.bodyCode ? ', кузов ' + c.bodyCode : '');
    var msg = 'Здравствуйте! Интересует ' + (isNew ? 'новый ' : '') + c.title + ' ' + c.year + (ref.length ? ' (' + ref.join(', ') + ')' : '') + '. ' + (sold ? 'Можно привезти такой же?' : 'Посчитайте, пожалуйста, до моего города.');
    var tgHref = o.tg + '?text=' + encodeURIComponent(msg);
    var eng = liters(c.engine) + (hp ? SEP + hpText(hp) : '');
    var km = isNew ? '0' + NB + 'км' : num(c.km) + NB + 'км';
    var tagList = isNew ? ['Новый автомобиль', 'Китай · левый руль'] : [sold ? 'Продано' : c.loc === 'rf' ? 'В наличии в России' : 'В наличии · стоянка в Японии'].concat(shownTags(c.tags));
    var meta = isNew ? [c.year, esc(c.trim), liters(c.engine), driveText(c), 'пробег ' + km]
      : [c.year, km, c.grade ? 'оценка ' + esc(c.grade) : '', liters(c.engine), esc(d.trans), driveText(c)];
    var hpNote = hp ? '<p class="hp-note"><b>' + hpText(hp) + '</b><span>' + (hp <= HP_LIMIT ? 'До ' + HP_LIMIT + ' л.с.: при ввозе для себя действует льготная ставка утильсбора.' : 'Свыше ' + HP_LIMIT + ' л.с.: льготная ставка утильсбора не действует.' + (isNew ? ' ' + tbd('как утильсбор учтён в цене — уточняется') : '')) + '</span></p>' : '';
    var calc = sold ? { lead: 'Привезти такой же', sub: 'Подберём такую же машину на аукционе и посчитаем цену на сегодня.', btn: 'Привезти такой же' } : { lead: 'Рассчитать до моего города', sub: 'Назовите город: посчитаем доставку и итоговую сумму.', btn: 'Рассчитать до моего города' };
    var cAttr = ' data-ctx="' + esc(ctx) + '"';
    var side = '<aside class="cp-side"><div class="pcard">' +
      (c.sale ? '<p class="sale-tag">' + saleFlag(c) + '</p>' : '') +
      '<p class="tags">' + tagList.map(esc).join(SEP) + '</p>' +
      '<p class="meta">' + meta.filter(Boolean).join(SEP) + '</p>' +
      '<p class="price">' + rub(c.price) + (c.old ? ' <s class="was">' + rub(c.old) + '</s>' : '') + '</p>' +
      '<p class="pdate">' + (sold ? 'Автомобиль продан. Такой же привезём под заказ.' : 'Цена во Владивостоке по актуальному курсу') + '</p>' + hpNote +
      '<details class="brk"><summary>Из чего складывается цена</summary>' +
      '<p class="brk-inc">В цену входят автомобиль, доставка до Владивостока, таможенная пошлина, утильсбор, оформление СБКТС и ЭПТС и комиссия компании.</p>' +
      '<table><tbody><tr class="sum"><td>Итого во Владивостоке</td><td>' + rub(c.price) + '</td></tr><tr><td>Доставка в ваш город</td><td>считаем отдельно</td></tr></tbody></table>' +
      '<p class="fnote" style="margin:8px 0 4px">' + tbd('расчёт по каждой строке присылает менеджер') + '</p></details>' +
      '<div class="acts"><button class="btn b b-red btn-lg" type="button" data-lead="' + calc.lead + '"' + cAttr + ' data-sub="' + calc.sub + '">' + calc.btn + '</button>' +
      (sold ? '' : '<button class="btn b b-line btn-md" type="button" data-lead="Купить в кредит" data-kind="credit"' + cAttr + ' data-sub="Кредитный специалист расскажет об условиях и посчитает платёж." data-btn="Узнать условия">В кредит от ' + rub(c.credit) + '/мес</button>') +
      '<div class="msgs"><a class="btn b b-line btn-md" href="' + esc(tgHref) + '" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-tg"/></svg>Telegram</a><a class="btn b b-line btn-md" href="' + o.max + '" target="_blank" rel="noopener">' + o.maxIco + 'MAX</a></div></div>' +
      (sold ? '' : '<p class="fnote">' + tbd('ставка и полная стоимость кредита — уточняются') + '</p>') +
      '</div></aside>';
    var key, specs;
    if (isNew) {
      key = [['Год', c.year], ['Пробег', km], ['Комплектация', c.trim], ['Двигатель', eng], ['Топливо', c.fuel], ['Привод', c.drive]];
      specs = '<div class="blk"><h2>Характеристики</h2><dl class="specs">' + dl(key) + '</dl></div>' +
        '<div class="blk"><h2>Комплектация и заказ</h2><div class="prose">' + (c.trim ? '<p>Новый дилерский автомобиль в комплектации ' + esc(c.trim) + ', пробег 0' + NB + 'км.</p>' : '<p>Новый дилерский автомобиль, пробег 0' + NB + 'км.</p>') +
        '<p>Есть уже собранные машины, а можно собрать автомобиль под заказ: выбрать цвет и комплектацию. На машину можно поставить дополнительное оборудование: что именно и сколько это стоит, расскажет менеджер.</p></div>' +
        '<div class="cards mt-m"><article class="icard"><h3>Сравнение с дилером в России</h3><p>' + tbd('цена той же модели у дилеров — данные уточняются') + '</p></article><article class="icard"><h3>Русификация и гарантия</h3><p>' + tbd('что делаем с мультимедиа и какая гарантия — уточняется') + '</p></article><article class="icard"><h3>Срок доставки из Китая</h3><p>' + tbd('срок до Владивостока — уточняется') + '</p></article></div></div>';
    } else {
      key = [['Год', c.year], ['Пробег', km], ['Аукционная оценка', c.grade], ['Двигатель', eng], ['Топливо', c.fuel], ['Коробка', d.trans], ['Привод', c.drive], ['Номер лота', d.lot]];
      if (!d.rest) key = key.concat([['Тип кузова', c.body], ['Номер кузова', c.bodyCode]]);
      specs = '<div class="blk"><h2>Характеристики</h2><dl class="specs">' + dl(key) + '</dl>' + (d.rest ? '<details class="more-d"><summary>Все характеристики</summary><dl class="specs">' + dl(d.rest) + '</dl></details>' : '') + '</div>' +
        (d.sheetHtml || '') + (d.descHtml || '');
    }
    var main = '<div class="cp">' + gallery(ph, c.title + ', ' + c.year + (isNew ? '' : ' год'), isNew ? 'ncar' : 'car') + side + '</div>' + specs;
    var lead = (isNew ? ['Новый автомобиль', c.year + ' год', c.trim ? 'комплектация ' + esc(c.trim) : '', hp ? hpText(hp) : '']
      : [sold ? 'Продано' : '', c.year + ' год', km, c.grade ? 'аукционная оценка ' + esc(c.grade) : '', d.lot ? 'лот ' + esc(d.lot) : ''].map(function (s) { return s.replace(/ /g, NB); })).filter(Boolean).join(SEP);
    var title = (isNew ? 'Новый ' + c.title + ' ' + c.year + (c.trim ? ', ' + c.trim : '') : c.title + ', ' + c.year + ' год' + (d.lot ? ', лот ' + d.lot : '')) + ' — ' + rub(c.price) + ' | Veles Auto';
    var ld = { '@context': 'https://schema.org', '@type': 'Car', name: c.title, brand: { '@type': 'Brand', name: brand }, model: c.title.slice(brand.length + 1), vehicleModelDate: String(c.year), image: ph[0].l,
      offers: { '@type': 'Offer', price: c.price, priceCurrency: 'RUB', availability: sold ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock' } };
    if (isNew) ld.itemCondition = 'https://schema.org/NewCondition';
    else { ld.mileageFromOdometer = { '@type': 'QuantitativeValue', value: c.km, unitCode: 'KMT' }; if (c.bodyCode) ld.vehicleIdentificationNumber = c.bodyCode; }
    return { name: name, brand: brand, ctx: ctx, tgHref: tgHref, main: main, lead: lead, title: title, ld: ld,
      mbar: { label: sold ? 'Привезти такой же' : rub(c.price) + ' · Рассчитать', lead: calc.lead, sub: calc.sub, ctx: ctx, tg: tgHref } };
  }
  // «Похожие»: same body type or price within ±30 %, no sold cars, one per model, closest price first; topped up and renamed when fewer than four
  function similar(list, c, isNew) {
    var live = list.filter(function (x) { return !x.sold && x.id !== c.id; }).sort(function (a, b) { return Math.abs(a.price - c.price) - Math.abs(b.price - c.price); }), pick = [], seen = {};
    function add(x) { if (pick.length < 4 && !seen[x.title]) { seen[x.title] = 1; pick.push(x); } }
    live.filter(function (x) { return (!isNew && c.body && x.body === c.body) || Math.abs(x.price - c.price) / c.price <= 0.3; }).forEach(add);
    var enough = pick.length >= 4;
    live.forEach(add);
    return { title: enough ? (isNew ? 'Похожие новые авто' : 'Похожие авто в наличии') : (isNew ? 'Ещё новые авто' : 'Ещё авто в наличии'), list: pick };
  }
  // attrs: extra attributes of the button after data-lead
  function tile(h, p, lead, btn, attrs) { return '<div class="tile-ask"><h3>' + h + '</h3><p>' + p + '</p><button class="btn b b-red btn-md" type="button" data-lead="' + lead + '"' + attrs + '>' + btn + '</button></div>'; }
  function tileAsk(c, isNew) {
    var n = esc(c.title);
    return isNew ? tile('Нужна другая комплектация или цвет?', 'Соберём ' + n + ' под заказ и посчитаем цену.', 'Новый авто под заказ', 'Собрать под заказ', ' data-ctx="' + n + '" data-sub="Расскажите, какие цвет и комплектация нужны."')
      : tile('Нужен другой цвет, пробег или год?', 'Привезём такой же ' + n + ' с аукциона под ваш бюджет.', 'Подобрать на аукционе', 'Подобрать на аукционе', ' data-ctx="' + n + '" data-sub="Подберём такую же модель на аукционах и посчитаем цену."');
  }
  // reviews for a stock car page: same brand first (with photos first), then reviews about cars from Japan
  var RV_FILL = ['p16266576', 'p16015919', 'p16150479', 'p16119689'];
  function pickReviews(all, brand, n) {
    var out = [], has = {};
    function add(r) { if (!has[r.id]) { has[r.id] = 1; out.push(r); } }
    all.forEach(function (r) { if (r.brand === brand) add(r); });
    RV_FILL.forEach(function (u) { all.forEach(function (r) { if (r.id === u) add(r); }); });
    out = out.filter(function (r) { return r.photos.length; }).concat(out.filter(function (r) { return !r.photos.length; })).slice(0, n);
    return out.sort(byDateDesc);
  }
  /* list pages: site.js listApp draws them; the build renders the first page in the default state (sort «fresh», no filter)
     from the same values, so the list does not move on load (CLS) */
  var PAGE = 12, RV_PAGE = 9;
  function byNum(k, d) { return function (a, b) { return (a[k] - b[k]) * d; }; }
  var byIdDesc = byNum('id', -1);
  function byDateDesc(a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }
  // _i: the review's position in the full list, the key of its lightbox group
  function indexed(list) { return list.map(function (x, i) { return Object.assign({ _i: i }, x); }); }
  function listHtml(list, shown, card, tail) { return list.slice(0, shown).map(card).join('') + (list.length && tail && shown >= list.length ? tail : ''); }
  /* «Показано …»: N is what is on screen; «из M» while «Показать ещё» has more; «по фильтру» only when a filter is on */
  function shownTxt(word, gen) {
    return function (total, shown, act) {
      if (!total) return 'Ничего не найдено';
      var tail = shown < total ? shown + ' из ' + total + ' ' + (total % 10 === 1 && total % 100 !== 11 ? gen[0] : gen[1]) : total + ' ' + word(total);
      return (act ? 'Показано по фильтру: ' : shown < total ? 'Показано ' : plural(total, 'Показан ', 'Показано ', 'Показано ')) + tail;
    };
  }
  var carsShown = shownTxt(carWord, ['автомобиля', 'автомобилей']);
  var rvShown = shownTxt(function (n) { return plural(n, 'отзыв', 'отзыва', 'отзывов'); }, ['отзыва', 'отзывов']);
  // last tile of a car list once all of it is on screen
  var TAIL = {
    cars: tile('Не нашли нужную машину?', 'Подберём на аукционах Японии, в Корее или Китае под ваш бюджет.', 'Подобрать авто под заказ', 'Подобрать под заказ', ''),
    newcars: tile('Нужна другая модель или комплектация?', 'Соберём автомобиль под заказ: цвет, салон, опции.', 'Новый авто под заказ', 'Собрать под заказ', '')
  };
  return { esc: esc, num: num, rub: rub, liters: liters, date: date, plural: plural, carCard: carCard, newCarCard: newCarCard, clientCard: clientCard, reviewSlide: reviewSlide, reviewCard: reviewCard, carView: carView, similar: similar, tileAsk: tileAsk, pickReviews: pickReviews, nbsp: nbsp, NB: NB,
    cornerCard: cornerCard, brandOf: brandOf, carWord: carWord, HP_LIMIT: HP_LIMIT, RV_FILL: RV_FILL, PAGE: PAGE, RV_PAGE: RV_PAGE, byNum: byNum, byIdDesc: byIdDesc, byDateDesc: byDateDesc, indexed: indexed, listHtml: listHtml, carsShown: carsShown, rvShown: rvShown, TAIL: TAIL };
});
