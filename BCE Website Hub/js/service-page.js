/* ==========================================================================
   BCE — Service detail page
   One template serves all six services. The slug comes from ?s=<slug>;
   an unknown or missing slug falls back to the first service rather than
   rendering an empty page.

   Sections follow Figma "Service Page 1" (1:958):
     hero 49:2930 · sub-services 606:2048 · how it works 1:1990
     · why choose us 597:1351 · recent work 869:1293 (photos) or
     756:2104 (words only) · FAQ 603:1600
     · other services 1:2017
   How it works, Why choose us and the FAQ are rendered by renderers.js.
   ========================================================================== */

(function (BCE) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Same card as the home grid - see renderers.js for what __hit does. */
  function serviceCard(s, delay) {
    var href = 'service.html?s=' + s.slug;
    return '<article class="service-card" data-reveal style="--reveal-delay:' + delay + 'ms">' +
             '<img class="service-card__img" src="' + s.image + '" alt="' + esc(s.title) + '" loading="lazy">' +
             '<span class="service-card__scrim"></span>' +
             '<span class="service-card__glow"></span>' +
             '<a class="service-card__hit" href="' + href + '" aria-hidden="true" tabindex="-1"></a>' +
             '<a class="service-card__badge" href="' + href + '" aria-label="Explore ' + esc(s.title) + '">' +
               BCE.CARD_ARROW +
             '</a>' +
             '<div class="service-card__body">' +
               '<h3 class="service-card__title">' + esc(s.title) + '</h3>' +
               '<div class="service-card__actions">' +
                 '<a class="btn btn--sm btn--card" href="contact.html?service=' + s.slug + '">' + BCE.buttonFace('Book Now', 'arrow') + '</a>' +
                 '<a class="btn btn--sm btn--card-line" href="' + href + '">' + BCE.buttonFace('Know more') + '</a>' +
               '</div>' +
             '</div>' +
           '</article>';
  }

  /* "[We Handle] All Your Aircon Work" - the bracketed lead-in takes its own
     line in the quiet title-lead tone; the rest is the point, in full colour. */
  function twoTone(text) {
    return esc(text).replace(/\[([^\]]+)\]/g, '<span class="title-lead">$1</span>');
  }

  /* Arrow inside the row's circle. Drawn pointing up-right; the row's hover
     turns the whole circle 45deg so it points along the row (Figma 609:2177). */
  var ROW_ARROW =
    '<svg viewBox="0 0 33 33" aria-hidden="true">' +
      '<path d="M10.5 22.31l.35.36 11.32-11.32-.36-.35-.35-.35-11.31 11.31.35.35zM22.31 11a.5.5 0 0 0-.5-.5h-4.5a.5.5 0 0 0 0 1h4v4a.5.5 0 0 0 1 0V11z" fill="currentColor"/>' +
    '</svg>';

  /* One row per sub-service. The whole row is one link (the stretched
     __go link) that opens the enquiry form with this service picked and the
     job named in the message, so a visitor never re-types what they chose. */
  function rows(list, service) {
    return (list || []).map(function (r, i) {
      var name = r[0], desc = r[1];
      var href = 'contact.html?service=' + service.slug + '&need=' + encodeURIComponent(name) + '#enquiry';
      var n = (i + 1 < 10 ? '0' : '') + (i + 1);
      return '<li class="subsvc__row" data-reveal style="--reveal-delay:' + Math.min(i, 4) * 50 + 'ms">' +
               '<span class="subsvc__num">' + n + '</span>' +
               '<h4 class="subsvc__name">' + esc(name) + '</h4>' +
               '<p class="subsvc__desc">' + esc(desc) + '</p>' +
               '<a class="subsvc__go" href="' + href + '" aria-label="Book ' + esc(name) + '">' +
                 ROW_ARROW +
               '</a>' +
             '</li>';
    }).join('');
  }

  /* ---- Our recent work ---------------------------------------------------
     This page's own job from BCE.recentWorks, and only that: an aircon page
     shows aircon work. A trade with more than one job lists them one under
     another. BCE.recentWorkLayout picks the layout:
       photos (Figma 869:1293) - the customer's review card (stars, the
         trade, the quote, the name and building type) beside a
         before/after slider, with the sub-service, area and month under.
       words (Figma 756:2104) - no photos: stars, trade, customer, month
         and area down the left; a rule; then the sub-service and the
         review, large. */
  var STAR = '<img src="images/icons/star-solid.svg" alt="" width="20" height="20">';
  var STAR_LG = '<img src="images/icons/star-solid.svg" alt="" width="28" height="28">';

  /* Two-letter tile ("CN" in the design): first and last name, honorific
     dropped; a one-word name gives one letter. */
  function initials(name) {
    var words = String(name || '').replace(/^(mr|mrs|ms|mdm|dr)\.?\s+/i, '').split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    var out = words[0].charAt(0);
    if (words.length > 1) out += words[words.length - 1].charAt(0);
    return out.toUpperCase();
  }

  function workWords(w) {
    var stars = '';
    for (var k = 0; k < (w.rating || 5); k++) stars += STAR_LG;
    return '<article class="wword">' +
             '<div class="wword__aside">' +
               '<div class="wword__top">' +
                 '<div class="wword__stars" role="img" aria-label="Rated ' + (w.rating || 5) + ' out of 5">' + stars + '</div>' +
                 '<p class="wword__service">' + esc(serviceTitle(w.service)) + '</p>' +
               '</div>' +
               '<div class="wword__client">' +
                 '<span class="wword__avatar" aria-hidden="true">' + esc(initials(w.name)) + '</span>' +
                 '<span class="wword__who">' +
                   '<span class="wword__name">' + esc(w.name) + '</span>' +
                   '<span class="wword__role">' + esc(w.tag) + '</span>' +
                 '</span>' +
               '</div>' +
               '<p class="wword__meta">' +
                 '<span>' + esc(w.date) + '</span>' +
                 '<span>' + esc(w.area) + ', Singapore</span>' +
               '</p>' +
             '</div>' +
             '<span class="wword__rule" aria-hidden="true"></span>' +
             '<div class="wword__body">' +
               '<h3 class="wword__job">' + esc(w.job) + '</h3>' +
               '<img class="wword__quote" src="images/icons/quote-open-light.svg" alt="" width="36" height="36">' +
               '<blockquote class="wword__text">' + esc(w.review) + '</blockquote>' +
             '</div>' +
           '</article>';
  }

  function serviceTitle(slug) {
    for (var i = 0; i < BCE.services.length; i++) {
      if (BCE.services[i].slug === slug) return BCE.services[i].title;
    }
    return slug;
  }

  function workItem(w, i) {
    var stars = '';
    for (var k = 0; k < (w.rating || 5); k++) stars += STAR;
    var posB = w.posBefore || w.pos || '50% 50%';
    var posA = w.posAfter || w.pos || '50% 50%';
    var id = 'work-range-' + i;
    return '<article class="work__item">' +
             '<div class="work__stage">' +
               '<div class="work__card-slot">' +
                 '<figure class="wcard">' +
                   '<div class="wcard__stars" role="img" aria-label="Rated ' + (w.rating || 5) + ' out of 5">' + stars + '</div>' +
                   '<p class="wcard__service">' + esc(serviceTitle(w.service)) + '</p>' +
                   '<img class="wcard__quote" src="images/icons/quote-open.svg" alt="" width="24" height="24">' +
                   '<blockquote class="wcard__text">' + esc(w.review) + '</blockquote>' +
                   '<figcaption class="wcard__client">' +
                     '<span class="wcard__avatar" aria-hidden="true">' + BCE.initial(w.name) + '</span>' +
                     '<span class="wcard__who">' +
                       '<span class="wcard__name">' + esc(w.name) + '</span>' +
                       '<span class="wcard__role">' + esc(w.tag) + '</span>' +
                     '</span>' +
                   '</figcaption>' +
                 '</figure>' +
               '</div>' +
               /* The after photo below, the before photo over it, clipped at
                  the line. The range input is the slider for keyboards and
                  screen readers; pointers drive the frame itself. */
               '<figure class="work__media ba-slider" data-ba-slider>' +
                 '<div class="work__zoom ba__zoom">' +
                   '<img class="ba__img" src="' + w.after + '" alt="After: ' + esc(w.afterAlt || w.job) + '"' +
                        ' style="object-position:' + posA + '" loading="lazy" decoding="async" draggable="false">' +
                   '<div class="ba__before">' +
                     '<img class="ba__img" src="' + w.before + '" alt="Before: ' + esc(w.beforeAlt || w.job) + '"' +
                          ' style="object-position:' + posB + '" loading="lazy" decoding="async" draggable="false">' +
                     '<span class="ba__chip" aria-hidden="true">Before</span>' +
                   '</div>' +
                   '<span class="ba__line" aria-hidden="true"><span class="ba__glow"></span></span>' +
                   '<span class="ba__chip ba__chip--after" aria-hidden="true">After</span>' +
                 '</div>' +
                 '<label class="sr-only" for="' + id + '">Compare before and after: ' + esc(w.job) + '</label>' +
                 '<input class="ba__range" id="' + id + '" type="range" min="0" max="100" step="5" value="51">' +
               '</figure>' +
             '</div>' +
             '<div class="work__foot">' +
               '<h3 class="work__name">' + esc(w.job) + '</h3>' +
               '<p class="work__meta">' +
                 '<span>' + esc(w.area) + ', Singapore</span>' +
                 '<span class="work__sep" aria-hidden="true"></span>' +
                 '<span>' + esc(w.date) + '</span>' +
               '</p>' +
             '</div>' +
           '</article>';
  }

  function worksFor(service) {
    return (BCE.recentWorks || []).filter(function (w) { return w.service === service.slug; });
  }

  /* Before/after sliders: BCE.initBaSliders (components.js). A route change
     re-renders the page, so the last set is torn down first. */
  var compareTeardown = null;

  function initCompare(root) {
    if (compareTeardown) { compareTeardown(); compareTeardown = null; }
    compareTeardown = BCE.initBaSliders(root);
  }

  BCE.initServicePage = function () {
    var root = document.querySelector('[data-service-page]');
    if (!root) return;

    var slug = new URLSearchParams(window.location.search).get('s');
    var service = BCE.services.filter(function (s) { return s.slug === slug; })[0] || BCE.services[0];

    function set(sel, value) {
      var el = root.querySelector(sel);
      if (el) el.textContent = value;
    }
    function fill(sel, html) {
      var el = root.querySelector(sel);
      if (el) el.innerHTML = html;
    }

    /* What search results show for this service (site.js seoTitle/seoDesc).
       The share tags follow for crawlers that run scripts; WhatsApp and
       Facebook read the page's static head, so they see the generic text.
       initSeo (main.js) reads BCE.pageService for the canonical address and
       the structured data. */
    BCE.pageService = service;
    var seoTitle = service.seoTitle || service.title + ' Services in Singapore | BCE';
    var seoDesc  = service.seoDesc || service.heroLead;
    document.title = seoTitle;
    [['meta[name="description"]', seoDesc],
     ['meta[property="og:title"]', seoTitle], ['meta[property="og:description"]', seoDesc],
     ['meta[name="twitter:title"]', seoTitle], ['meta[name="twitter:description"]', seoDesc]
    ].forEach(function (m) {
      var el = document.querySelector(m[0]);
      if (el) el.setAttribute('content', m[1]);
    });

    /* Hero ----------------------------------------------------------------- */
    /* "Painting - Services & Solutions": when the title needs two lines it
       breaks after the dash, the trade on the first line and "Services &
       Solutions" on the second (that part is one unbreakable box). */
    var heroParts = service.heroTitle.split(' - ');
    if (heroParts.length > 1) {
      fill('[data-field="heroTitle"]', esc(heroParts[0]) + '&nbsp;- <span class="service-hero__title-rest">' +
        esc(heroParts.slice(1).join(' - ')) + '</span>');
    } else {
      set('[data-field="heroTitle"]', service.heroTitle);
    }
    set('[data-field="heroLead"]',  service.heroLead);

    /* Each service's own full-size hero photo (the home hero's reel shows the
       same files, so its zoom lands on this exact picture). */
    var heroImg = root.querySelector('[data-field="heroImage"]');
    if (heroImg) {
      if (service.heroImage) heroImg.src = service.heroImage;
      heroImg.alt = '';
    }

    /* The where-am-I badge (main.js) names the service from here, so the
       single-file preview's views always show the one on screen. */
    root.setAttribute('data-service-name', service.title);

    var book = root.querySelector('[data-field="bookLink"]');
    if (book) book.href = 'contact.html?service=' + service.slug;
    var ask = root.querySelector('[data-field="askLink"]');
    if (ask) ask.href = 'contact.html?service=' + service.slug + '#enquiry';

    /* Sub-services ---------------------------------------------------------- */
    fill('[data-field="listTitle"]', twoTone(service.listTitle || ('[We Handle] All Your ' + service.title + ' Work')));
    set('[data-field="listLead"]', service.listLead || service.heroLead);
    fill('[data-field="homes"]', rows(service.homes, service));
    fill('[data-field="commercial"]', rows(service.commercial, service));

    /* A trade with no commercial list drops that group and its pill. */
    var hasCom = service.commercial && service.commercial.length;
    root.querySelectorAll('[data-subsvc-group="commercial"], [data-subsvc-tab="commercial"]').forEach(function (el) {
      el.hidden = !hasCom;
    });

    /* Recent work ----------------------------------------------------------- */
    var works = worksFor(service);
    var words = BCE.recentWorkLayout === 'words';
    fill('[data-field="work"]', works.length
      ? '<div class="works">' + works.map(words ? workWords : workItem).join('') + '</div>'
      : '');
    var workSection = root.querySelector('[data-field="workSection"]');
    if (workSection) {
      workSection.hidden = !works.length;
      workSection.classList.toggle('work--words', words);
    }
    initCompare(root);

    /* Every other service, plus an "Others" route into the contact form. */
    var others = BCE.services.filter(function (s) { return s.slug !== service.slug; });
    fill('[data-field="related"]',
      others.map(function (s, i) { return serviceCard(s, (i % 3) * 90); }).join('') +
      /* "Others" routes to the enquiry form rather than a service page. */
      '<article class="service-card" data-reveal>' +
        '<img class="service-card__img" src="images/services/others.webp" alt="Other services" loading="lazy">' +
        '<span class="service-card__scrim"></span>' +
        '<span class="service-card__glow"></span>' +
        '<a class="service-card__hit" href="contact.html?service=other" aria-hidden="true" tabindex="-1"></a>' +
        '<a class="service-card__badge" href="contact.html?service=other" aria-label="Ask about another service">' +
          BCE.CARD_ARROW +
        '</a>' +
        '<div class="service-card__body">' +
          '<h3 class="service-card__title">Others</h3>' +
          '<div class="service-card__actions">' +
            '<a class="btn btn--sm btn--card" href="contact.html?service=other">' + BCE.buttonFace('Book Now', 'arrow') + '</a>' +
            '<a class="btn btn--sm btn--card-line" href="contact.html">' + BCE.buttonFace('Know more') + '</a>' +
          '</div>' +
        '</div>' +
      '</article>');

    /* This runs again on every route change in the bundled build, so the
       freshly rendered cards must be re-registered with the scroll observer
       and the icon painter - otherwise they stay in their hidden start state. */
    if (BCE.paintIcons)    BCE.paintIcons(root);
    if (BCE.observeReveal) BCE.observeReveal(root);
    if (BCE.refreshSubsvc) BCE.refreshSubsvc();

    /* Mark the Services tab active in the nav. */
    var servicesTab = document.querySelector('[data-dropdown] .nav-link');
    if (servicesTab) servicesTab.classList.add('is-active');

    /* Arrived by the home hero photo's zoom: settle its picture into this hero. */
    if (BCE.heroZoomLand) BCE.heroZoomLand(service.slug);
  };
})(window.BCE);
