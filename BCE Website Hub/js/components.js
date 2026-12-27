/* ==========================================================================
   BCE — Shared shell components
   Rendered from templates rather than duplicated across pages, so the nav,
   footer, CTA banner and success modal are defined exactly once.
   Mount points are declared in HTML as <div data-component="site-header">.
   ========================================================================== */

(function (BCE) {
  'use strict';

  var C = BCE.company;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Pages sit at the site root, so links need no prefixing. Kept as a helper
     so a future move into subfolders is a one-line change. */
  function url(path) { return path; }

  /* ---- Small building blocks ------------------------------------------- */

  function contactChip(icon, label, href, cls) {
    return '<a class="contact-chip ' + (cls || '') + '" href="' + href + '">' +
             '<span class="contact-chip__icon"><img src="' + url('images/icons/' + icon) + '" alt=""></span>' +
             '<span>' + esc(label) + '</span>' +
           '</a>';
  }

  /* wa.me chat link with the visitor's opening line typed in (BCE.whatsapp
     in site.js). `topic` defaults to "your services". */
  BCE.waLink = function (topic) {
    var W = BCE.whatsapp;
    return 'https://wa.me/' + W.number + '?text=' +
           encodeURIComponent(W.message.replace('%s', topic || 'your services'));
  };

  /* What sits inside every button (Figma 883:1429): the label, then one icon.
       'arrow' - there is a next step        'pulse' - the blinking circles
       'next'  - the shorter arrow on Next   'send'  - submits the form
     The label repeats its text in data-label: CSS sets that copy, unseen, in
     the hover weight, so the button never changes width as the text goes bold. */
  BCE.buttonFace = function (label, icon) {
    return '<span class="btn__label" data-label="' + esc(label) + '">' + esc(label) + '</span>' +
           (icon === 'pulse' ? '<span class="btn__pulse" aria-hidden="true"></span>'
            : icon ? '<span class="btn__icon btn__icon--' + icon + '" data-icon="' + icon + '" aria-hidden="true"></span>'
            : '');
  };

  BCE.button = function (opts) {
    var tag  = opts.href ? 'a' : 'button';
    var attr = opts.href ? ' href="' + opts.href + '"' : ' type="' + (opts.type || 'button') + '"';
    if (opts.attrs) attr += ' ' + opts.attrs;
    return '<' + tag + ' class="btn ' + (opts.variant || 'btn--primary') + ' ' + (opts.extra || '') + '"' + attr + '>' +
             BCE.buttonFace(opts.label, opts.icon) +
           '</' + tag + '>';
  };

  /* "Mr Sivashankar" -> "S": a review card's avatar letter is the initial of
     the name, not of the title in front of it. */
  BCE.initial = function (name) {
    var bare = String(name || '').replace(/^(mr|mrs|ms|mdm|dr)\.?\s+/i, '');
    return (bare.charAt(0) || '?').toUpperCase();
  };

  /* One client review card, shared by the home strip (Figma 616:2590) and the
     service pages' Recent Work (599:1511). The two designs draw the stars
     differently, so the caller picks:
       stars: 'row'    - the home strip's five-star SVG, used as a mask and
                         filled to the rating (css .review-card__rating)
       stars: 'single' - Recent Work's separate 20px stars
     `cls` adds classes for the caller's layout. */
  BCE.reviewCard = function (r, opts) {
    opts = opts || {};
    var label = r.stars + ' out of 5 stars';
    var stars;
    if (opts.stars === 'row') {
      stars = '<span class="review-card__rating" role="img" aria-label="' + label + '"' +
                    ' style="--rating:' + Number(r.stars) + '"></span>';
    } else {
      stars = '';
      for (var n = 0; n < 5; n++) {
        stars += '<img class="review-card__star' + (n < r.stars ? '' : ' is-off') + '"' +
                     ' src="' + url('images/icons/review-star.svg') + '" alt="" width="20" height="20">';
      }
      stars = '<span class="review-card__stars" role="img" aria-label="' + label + '">' + stars + '</span>';
    }
    return '<figure class="review-card ' + (opts.cls || '') + '">' +
             stars +
             '<p class="review-card__category">' + esc(r.category) + '</p>' +
             '<img class="review-card__mark" src="' + url('images/icons/review-quote.svg') + '" alt="" width="24" height="24">' +
             '<blockquote class="review-card__quote">' + esc(r.quote) + '</blockquote>' +
             '<figcaption class="review-card__client">' +
               '<span class="review-card__avatar" aria-hidden="true">' + esc(BCE.initial(r.name)) + '</span>' +
               '<span class="review-card__who">' +
                 '<span class="review-card__name">' + esc(r.name) + '</span>' +
                 '<span class="review-card__role">' + esc(r.role) + '</span>' +
               '</span>' +
             '</figcaption>' +
           '</figure>';
  };

  /* ---- Utility bar + navigation ---------------------------------------- */

  function megaMenu() {
    var items = BCE.services.map(function (s) {
      return '<a class="menu-card" href="' + url('service.html?s=' + s.slug) + '">' +
               '<span class="menu-card__thumb"><img src="' + url(s.thumb || s.image) + '" alt="" loading="lazy"></span>' +
               '<span class="menu-card__body">' +
                 '<span class="menu-card__title">' + esc(s.title) + '</span>' +
                 '<span class="menu-card__desc">' + esc(s.menuDesc) + '</span>' +
                 '<span class="menu-card__arrow" data-icon="menu-arrow" aria-hidden="true"></span>' +
               '</span>' +
             '</a>';
    });
    var half = Math.ceil(items.length / 2);
    return '<div class="mega-menu" role="menu">' +
             '<div class="mega-menu__grid">' +
               '<div class="mega-menu__col">' + items.slice(0, half).join('') + '</div>' +
               '<div class="mega-menu__col">' + items.slice(half).join('') + '</div>' +
             '</div>' +
           '</div>';
  }

  function navItems(active) {
    return BCE.nav.map(function (item) {
      var isActive = active === item.label ? ' is-active' : '';
      if (item.children) {
        return '<li class="nav-menu__item" data-dropdown>' +
                 '<button class="nav-link' + isActive + '" aria-expanded="false" aria-haspopup="true">' +
                   esc(item.label) +
                   '<img class="nav-link__caret" src="' + url('images/icons/arrow-down.svg') + '" alt="">' +
                 '</button>' +
                 megaMenu() +
               '</li>';
      }
      return '<li class="nav-menu__item">' +
               '<a class="nav-link' + isActive + '" href="' + url(item.href) + '">' + esc(item.label) + '</a>' +
             '</li>';
    }).join('');
  }

  /* The office in Google Maps. It stands in for the QR code on phones and
     tablets (.map-link in responsive.css): no one can scan the screen they
     are holding. */
  var MAP_LINK = '<a class="map-link" href="https://www.google.com/maps/search/?api=1&amp;query=' +
                 encodeURIComponent(C.mapsQuery) + '" target="_blank" rel="noopener">Open in Google Maps</a>';

  BCE.templates = {
    header: function (active) {
      return '' +
      '<div class="utility-bar">' +
        '<div class="container utility-bar__inner">' +
          '<span class="utility-bar__region">' + esc(C.region) + '</span>' +
          '<div class="utility-bar__contacts">' +
            contactChip('phone.svg', C.phone, C.phoneHref) +
            contactChip('email.svg', C.email, C.emailHref) +
          '</div>' +
        '</div>' +
      '</div>' +
      '<header class="navbar">' +
        '<div class="container navbar__inner">' +
          /* The logo artwork already contains the BCE lettering, so no word mark. */
          '<a class="brand" href="' + url('index.html') + '" aria-label="' + esc(C.name) + ' home">' +
            '<img class="brand__mark" src="' + url('images/brand/bce-logo.webp') + '" alt="">' +
          '</a>' +
          '<ul class="nav-menu">' + navItems(active) + '</ul>' +
          '<div class="nav-actions">' +
            '<div style="position:relative">' +
              '<div class="nav-search">' +
                '<img src="' + url('images/icons/search.svg') + '" alt="">' +
                '<input type="search" id="site-search" placeholder="Search services" autocomplete="off" aria-label="Search services">' +
              '</div>' +
              '<div class="search-results" id="search-results"></div>' +
            '</div>' +
            BCE.button({ label: 'Get a Free Quote', icon: 'pulse', variant: 'btn--primary', extra: 'btn--sm', href: url('contact.html') }) +
            '<button class="nav-toggle" id="nav-toggle" aria-label="Open menu" aria-expanded="false">' +
              '<span></span><span></span><span></span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</header>';
    },

    /* The page on screen is marked, as in the navbar: its link (and on a
       service page, that service too) gets .is-active and aria-current. */
    drawer: function (active) {
      var slug = active === 'Services' ? (new URLSearchParams(window.location.search).get('s') || '') : '';
      function link(href, on, inner) {
        return '<a class="mobile-drawer__link' + (on ? ' is-active' : '') + '" href="' + href + '"' +
               (on ? ' aria-current="page"' : '') + '>' + inner + '</a>';
      }
      var links = BCE.nav.map(function (item) {
        if (item.children) {
          return link(url('index.html#services'), active === 'Services', 'Services') +
                 '<div class="mobile-drawer__sub">' +
                   BCE.services.map(function (s) {
                     return link(url('service.html?s=' + s.slug), s.slug === slug,
                              '<img class="mobile-drawer__thumb" src="' + url(s.thumb || s.image) + '" alt="" width="32" height="32" loading="lazy">' +
                              esc(s.title));
                   }).join('') +
                 '</div>';
        }
        return link(url(item.href), active === item.label, esc(item.label));
      }).join('');

      return '<div class="scrim" id="drawer-scrim"></div>' +
             '<aside class="mobile-drawer" id="mobile-drawer" aria-label="Menu">' +
               /* The open drawer covers the navbar toggle, so it carries its own close. */
               '<div class="mobile-drawer__head">' +
                 '<button class="mobile-drawer__close" id="drawer-close" type="button" aria-label="Close menu">' +
                   '<img src="' + url('images/icons/close-line.svg') + '" alt="">' +
                 '</button>' +
               '</div>' +
               '<div class="mobile-drawer__links">' + links + '</div>' +
               '<div class="mobile-drawer__foot">' +
                 BCE.button({ label: 'Get a Free Quote', icon: 'pulse', href: url('contact.html'), extra: 'btn--md btn--block' }) +
                 contactChip('phone.svg', C.phone, C.phoneHref) +
                 contactChip('email.svg', C.email, C.emailHref) +
               '</div>' +
             '</aside>';
    },

    /* The tagline's phrases and the title's words are separate spans so the
       entrance can bring them in one after another (--i sets the order).
       initCtaBanner (main.js) runs the entrance and the living floor grid. */
    ctaBanner: function () {
      function words(text, from) {
        return text.split(' ').map(function (w, n) {
          return '<span class="cta-word"><span style="--i:' + (from + n) + '">' + esc(w) + '</span></span>';
        }).join(' ');
      }
      function phrases(list) {
        return list.map(function (p, n) {
          return '<span class="cta-phrase" style="--i:' + n + '">' + esc(p) + '</span>';
        }).join(' ');
      }
      return '' +
      '<section class="cta-banner" data-cta-banner>' +
        '<div class="container">' +
          '<div class="cta-banner__inner">' +
            '<img class="cta-banner__grid" src="' + url('images/misc/perspective-grid.svg') + '" alt="" aria-hidden="true">' +
            '<div class="cta-banner__copy">' +
              '<p class="cta-banner__eyebrow">' + phrases(['Book now -', 'Relax now -', 'Transform your space now']) + '</p>' +
              '<h2 class="cta-banner__title">' +
                '<span class="cta-line">' + words('From first call to final check,', 0) + '</span> ' +
                '<span class="cta-line">' + words('handled with care and accuracy.', 4) + '</span>' +
              '</h2>' +
              '<div class="cta-banner__actions">' +
                /* Outline first, the filled booking button on the right. Get in
                   Touch opens the same pop-up as the home hero's. */
                BCE.button({ label: 'Get in Touch', icon: 'pulse', variant: 'btn--outline', attrs: 'data-open-modal="get-in-touch-modal"' }) +
                BCE.button({ label: 'Book Your Service Now', icon: 'arrow', variant: 'btn--inverse', href: url('contact.html') }) +
              '</div>' +
            '</div>' +
            '<img class="cta-banner__photo" src="' + url('images/misc/cta-banner.webp') + '" alt="">' +
          '</div>' +
        '</div>' +
      '</section>';
    },

    footer: function () {
      var serviceLinks = BCE.services.map(function (s) {
        return '<li><a href="' + url('service.html?s=' + s.slug) + '">' + esc(s.title) + '</a></li>';
      }).join('');

      var quickLinks = [
        ['Home', 'index.html'], ['Services', 'index.html#services'],
        ['About Us', 'about.html'], ['Contact Us', 'contact.html'], ['Get a Quote', 'contact.html']
      ].map(function (l) {
        return '<li><a href="' + url(l[1]) + '">' + esc(l[0]) + '</a></li>';
      }).join('');

      return '' +
      '<footer class="site-footer">' +
        '<div class="container">' +
          '<div class="site-footer__inner">' +
            '<span class="site-footer__accent"></span>' +
            '<div class="footer-grid">' +
              '<div>' +
                /* No mark here - the name is the heading and starts flush on
                   the page margin, so the column aligns with the blurb below. */
                '<div class="footer-brand">' +
                  '<span class="footer-brand__name">' + esc(C.name) + '</span>' +
                  '<span class="footer-brand__uen">' + esc(C.regNo) + '</span>' +
                '</div>' +
                '<p class="footer-blurb">' + esc(C.blurb) + '</p>' +
                /* The seal and the bizSAFE STAR licence sit side by side, centred on each
                   other; the licence in a white frame, as the original art is drawn on white. */
                '<div class="footer-certs">' +
                  '<img class="footer-stamp" src="' + url('images/brand/rubber-stamp.webp') + '" alt="Company seal">' +
                  '<img class="footer-bizsafe" src="' + url('images/brand/bizsafe-star.webp') + '" alt="bizSAFE STAR certified" width="86" height="56">' +
                '</div>' +
              '</div>' +
              '<div>' +
                '<h3 class="footer-heading">Services</h3>' +
                '<ul class="footer-list">' + serviceLinks + '</ul>' +
              '</div>' +
              '<div>' +
                '<h3 class="footer-heading">Quick Links</h3>' +
                '<ul class="footer-list">' + quickLinks + '</ul>' +
              '</div>' +
              '<div>' +
                '<h3 class="footer-heading">Contact</h3>' +
                '<div class="footer-contact">' +
                  contactChip('phone.svg', C.phone, C.phoneHref) +
                  contactChip('email.svg', C.email, C.emailHref) +
                '</div>' +
                '<h3 class="footer-heading" style="margin-top:24px">Location</h3>' +
                '<p class="footer-address">' +
                  '<span class="footer-address__icon"><img src="' + url('images/icons/pin.svg') + '" alt=""></span>' +
                  /* UEN is already shown under the company name above. */
                  '<span>' + esc(C.address) + MAP_LINK + '</span>' +
                '</p>' +
                '<div class="footer-qr">' +
                  '<img src="' + url('images/brand/footer-qr.svg') + '" alt="QR code to office location">' +
                  '<span>Scan for our office location</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="footer-rule"></div>' +
            '<div class="footer-base">' +
              '<p class="footer-copy">&copy; ' + new Date().getFullYear() + ' ' + esc(C.name) + '. All rights reserved.</p>' +
              '<nav class="footer-legal">' +
                '<a href="' + url('terms.html') + '">Terms of Use</a>' +
                '<a href="' + url('privacy.html') + '">Privacy Policy</a>' +
              '</nav>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</footer>' +
      /* WhatsApp chat (Figma 626:2979), bottom right. The halos sit before
         the button so they paint beneath it; main.js names the service in
         the message on service pages (initWhatsApp). */
      (BCE.whatsapp ?
        '<a class="wa-float" href="' + BCE.waLink() + '" target="_blank" rel="noopener" ' +
           'aria-label="Chat with BCE on WhatsApp">' +
          '<span class="wa-float__halo" aria-hidden="true"></span>' +
          '<span class="wa-float__halo wa-float__halo--outer" aria-hidden="true"></span>' +
          '<span class="wa-float__btn"><img src="' + url('images/icons/whatsapp.svg') + '" alt=""></span>' +
        '</a>' : '') +
      /* Back to top, bottom left - the right corner belongs to WhatsApp. */
      '<button class="to-top" id="to-top" aria-label="Back to top">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
          '<path d="M12 19V5M12 5l-6 6M12 5l6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
      '</button>';
    },

    /* Figma 197:2134 — opened by the "Get in Touch" CTA. Each contact line is
       a 48px icon tile beside a caps label and its value. */
    getInTouchModal: function () {
      function row(icon, label, value, cls) {
        return '<div class="gt__item ' + (cls || '') + '">' +
                 '<span class="gt__tile">' +
                   '<img src="' + url('images/icons/' + icon) + '" alt="" width="32" height="32">' +
                 '</span>' +
                 '<span class="gt__text">' +
                   '<span class="gt__label">' + esc(label) + '</span>' +
                   '<span class="gt__value">' + value + '</span>' +
                 '</span>' +
               '</div>';
      }

      return '' +
      '<div class="modal modal--gt" id="get-in-touch-modal" role="dialog" aria-modal="true" aria-labelledby="gt-title" hidden>' +
        '<div class="modal__panel gt">' +
          '<img class="gt__grid" src="' + url('images/modal/grid-lines.svg') + '" alt="" aria-hidden="true">' +
          '<img class="gt__skyline" src="' + url('images/modal/skyline-art.webp') + '" alt="" aria-hidden="true">' +

          '<button class="gt__close" type="button" data-close-modal aria-label="Close">' +
            '<img src="' + url('images/icons/close-line.svg') + '" alt="">' +
          '</button>' +

          '<div class="gt__brand">' +
            '<img class="gt__mark" src="' + url('images/modal/bce-mark.webp') + '" alt="">' +
            '<span class="gt__word"><i class="b">B</i><i class="c">C</i><i class="e">E</i></span>' +
          '</div>' +

          '<div class="gt__head">' +
            '<h2 class="gt__title" id="gt-title">Get in Touch</h2>' +
            '<p class="gt__sub">Our experts will guide you and help fix the problem.</p>' +
          '</div>' +

          '<div class="gt__contacts">' +
            row('contact-call.svg', 'Call',
                '<a href="' + C.phoneHref + '">' + esc(C.phone) + '</a>') +
            row('contact-email.svg', 'Email',
                '<a href="' + C.emailHref + '">' + esc(C.email) + '</a>') +
          '</div>' +

          /* UEN deliberately omitted - it lives in the footer only. */
          row('contact-building.svg', 'Location', esc(C.address) + MAP_LINK, 'gt__item--location') +

          '<div class="gt__qr">' +
            '<img src="' + url('images/modal/qr-code.svg') + '" alt="QR code to the BCE office location">' +
            '<p>Scan for our office location</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    },

    /* Optional loading overlay - see BCE.loader below. */
    loader: function () {
      return '' +
      '<div class="loader" id="app-loader" role="status" aria-live="polite" hidden>' +
        '<div class="loader__panel">' +
          '<img class="loader__logo" src="' + url('images/brand/bce-logo.webp') + '" alt="">' +
          '<div class="loader__track"><span class="loader__fill"></span></div>' +
          '<p class="loader__label">Loading</p>' +
        '</div>' +
      '</div>';
    },

    /* Figma 284:1900 — shown after the enquiry form is submitted. */
    successModal: function () {
      return '' +
      '<div class="modal modal--success" id="success-modal" role="dialog" aria-modal="true" aria-labelledby="success-title" hidden>' +
        '<div class="modal__panel sc">' +
          '<div class="sc__head">' +
            '<span class="sc__glow" aria-hidden="true"></span>' +
            '<img class="sc__tick" src="' + url('images/icons/tick-square.svg') + '" alt="">' +
            '<h2 class="sc__title" id="success-title">Submitted Successfully</h2>' +
            '<p class="sc__sub">We have received your request.</p>' +
          '</div>' +

          '<p class="sc__body">Our team will contact you within 1 hour.</p>' +

          /* Filled in by forms.js (showReference). Clicking it copies it. */
          '<div class="sc__ref">' +
            '<p class="sc__ref-label" id="sc-ref-label">This is your reference ID</p>' +
            '<button class="sc__ref-id" type="button" aria-describedby="sc-ref-label">' +
              '<span class="sc__ref-value">BCE000000</span>' +
              '<span class="sc__ref-copy" aria-hidden="true">' +
                '<svg viewBox="0 0 24 24" width="16" height="16" fill="none">' +
                  '<rect x="8" y="8" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="1.8"/>' +
                  '<path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" stroke="currentColor" stroke-width="1.8"/>' +
                '</svg>' +
              '</span>' +
              '<span class="sc__ref-done" role="status" aria-live="polite"></span>' +
            '</button>' +
          '</div>' +
          BCE.button({ label: 'Close', variant: 'btn--outline', extra: 'btn--md sc__close', attrs: 'data-close-modal' }) +

          '<img class="sc__art sc__art--a" src="' + url('images/modal/skyline-art.webp') + '" alt="" aria-hidden="true">' +
          '<img class="sc__art sc__art--b" src="' + url('images/modal/skyline-art.webp') + '" alt="" aria-hidden="true">' +
        '</div>' +
      '</div>';
    }
  };

  /* ---- Mounting --------------------------------------------------------- */

  /* ---- Loading overlay ----------------------------------------------------
     Optional, for work that may be slow on a poor connection.

         BCE.loader.show('Sending your request');   // nothing appears yet
         BCE.loader.progress(0.5);                  // only if a real % is known
         BCE.loader.hide();

     show() does NOT display anything straight away: it waits DELAY_MS first,
     so an operation that finishes quickly never flashes a loader on screen -
     a flash is worse than no feedback at all. If hide() arrives before that,
     the overlay was never shown and nothing happens.

     With no explicit progress the bar eases toward 90% and waits there. It
     deliberately never reaches 100% on its own, because arriving at "done"
     while the page is still waiting is a lie; hide() completes it.
     -------------------------------------------------------------------------- */

  BCE.loader = (function () {
    var DELAY_MS = 400;
    var el, fill, label, revealTimer, creepTimer, pct = 0, visible = false;

    function find() {
      if (!el) {
        el    = document.getElementById('app-loader');
        fill  = el && el.querySelector('.loader__fill');
        label = el && el.querySelector('.loader__label');
      }
      return el;
    }

    function set(p) {
      pct = Math.max(0, Math.min(1, p));
      if (fill) fill.style.width = (pct * 100) + '%';
    }

    return {
      show: function (text) {
        if (!find()) return;
        if (text && label) label.textContent = text;
        window.clearTimeout(revealTimer);
        revealTimer = window.setTimeout(function () {
          set(0.08);
          el.hidden = false;
          requestAnimationFrame(function () { el.classList.add('is-open'); });
          visible = true;
          window.clearInterval(creepTimer);
          creepTimer = window.setInterval(function () { set(pct + (0.9 - pct) * 0.12); }, 300);
        }, DELAY_MS);
      },

      progress: function (p) {
        window.clearInterval(creepTimer);
        set(p);
      },

      hide: function () {
        window.clearTimeout(revealTimer);
        window.clearInterval(creepTimer);
        if (!find() || !visible) { visible = false; return; }
        visible = false;
        set(1);                                  /* let the bar land first */
        window.setTimeout(function () {
          el.classList.remove('is-open');
          window.setTimeout(function () { el.hidden = true; set(0); }, 240);
        }, 180);
      }
    };
  })();

  BCE.mountShell = function () {
    var active = document.body.getAttribute('data-active-nav') || '';

    document.querySelectorAll('[data-component]').forEach(function (host) {
      var name = host.getAttribute('data-component');
      switch (name) {
        /* Replaced, not filled: the navbar must be a body-level sibling or its
           sticky positioning would be trapped inside the header's own box. */
        case 'site-header':   host.outerHTML = BCE.templates.header(active) + BCE.templates.drawer(active); break;
        case 'cta-banner':    host.outerHTML = BCE.templates.ctaBanner(); break;
        case 'site-footer':   host.outerHTML = BCE.templates.footer(); break;
        /* Both dialogs mount from this one host so no page markup has to change. */
        case 'success-modal':
          host.outerHTML = BCE.templates.successModal() + BCE.templates.getInTouchModal() +
                           BCE.templates.loader();
          break;
      }
    });
  };

  /* ---- Before/after slider ------------------------------------------------
     One slider for the site: the service pages' Recent Work and the home
     page's Before & After. BCE.initBaSliders(root) wires every
     [data-ba-slider] frame under root and returns a teardown (or null).
     Markup: frame.ba-slider > .ba__zoom > [after .ba__img, .ba__before >
     (before .ba__img, BEFORE chip), .ba__line > .ba__glow, AFTER chip], then
     a label and the .ba__range input. Before sits left of the line, after
     right of it.
     Starts while the page is still scrolling it in: once a tenth of the
     frame is on screen it holds the before photo for a beat (FIRST_HOLD),
     then the line sweeps across to the after photo, holds, sweeps back, and
     loops while the slider is on screen. If the frame is still wiping in
     (the service page's clip-path entrance), the first sweep waits until the
     wipe is in its last 300ms, so the two never visibly cross. The sweep is a strong ease-in-out (the
     site's --ease-in-out), and the line's blue glow brightens with its
     speed. The AFTER chip rides a little behind the line, never on it.
     Taking hold stops the loop: a fine pointer scrubs the line by hovering,
     touch drags it (vertical swipes still scroll the page), and the hidden
     range input moves it from the keyboard. Let go and the loop picks up
     again after a pause. Off screen nothing runs; coming back replays from
     the before photo, in step with the section's entrance. Reduced motion:
     no loop and no easing - the line sits mid-frame and moves only when
     moved. Without JS the frame shows the design's split (51%). */
  var FIRST_HOLD = 300, BEFORE_HOLD = 1500, AFTER_HOLD = 2600, SWEEP = 1500;
  var RESUME = 1400, CHIP_GAP = 28;

  /* Time left on a running clip-path entrance on el (ms), 0 if none. */
  function wipeLeft(el) {
    if (!el.getAnimations) return 0;
    var left = 0;
    el.getAnimations().forEach(function (a) {
      if (a.transitionProperty !== 'clip-path' || a.playState !== 'running') return;
      left = Math.max(left, a.effect.getComputedTiming().endTime - (a.currentTime || 0));
    });
    return left;
  }

  /* cubic-bezier(.77, 0, .175, 1) - tokens.css --ease-in-out. */
  var sweepEase = (function (x1, y1, x2, y2) {
    function at(t, a, b) { return ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 24; i++) {
        t = (lo + hi) / 2;
        if (at(t, x1, x2) < x) lo = t; else hi = t;
      }
      return at(t, y1, y2);
    };
  })(.77, 0, .175, 1);

  BCE.initBaSliders = function (root) {
    var frames = (root || document).querySelectorAll('[data-ba-slider]');
    if (!frames.length) return null;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var sliders = [];

    Array.prototype.forEach.call(frames, function (frame) {
      var zoom = frame.querySelector('.ba__zoom');
      var before = frame.querySelector('.ba__before');
      var line = frame.querySelector('.ba__line');
      var glow = frame.querySelector('.ba__glow');
      var chip = frame.querySelector('.ba__chip--after');
      var range = frame.querySelector('.ba__range');

      var s = {
        w: zoom.offsetWidth, p: reduce ? 50 : 100, chipX: null,
        mode: 'auto', target: 50, tween: null, holdUntil: 0,
        visible: false, dragging: false, raf: 0, last: 0, shown: -1
      };

      frame.classList.add('is-live');

      function paint() {
        var w = s.w, x = w * s.p / 100;
        before.style.clipPath = 'inset(0 ' + (w - x).toFixed(2) + 'px 0 0)';
        /* The 6px line rides the cut and fades out over the last 24px at
           either end, so a whole photo shows clean and the sweep draws the
           line in from the edge. */
        line.style.transform = 'translate3d(' + (x - 3).toFixed(2) + 'px,0,0)';
        line.style.opacity = Math.min(1, Math.max(0, (Math.min(x, w - x) - 2) / 22)).toFixed(3);
        var want = x + CHIP_GAP;
        if (s.chipX === null || reduce) s.chipX = want;
        s.chipX = Math.max(s.chipX, want);
        chip.style.transform = 'translate3d(' + s.chipX.toFixed(2) + 'px,0,0)';
        var rounded = Math.round(s.p);
        if (rounded !== s.shown) {
          s.shown = rounded;
          if (document.activeElement !== range) range.value = rounded;
          range.setAttribute('aria-valuetext', rounded >= 98 ? 'Before photo' : rounded <= 2 ? 'After photo'
            : rounded + '% before, ' + (100 - rounded) + '% after');
        }
      }

      function frameStep(now) {
        s.raf = 0;
        var dt = s.last ? Math.min(now - s.last, 64) : 16.7;
        s.last = now;
        var from = s.p;

        if (s.mode === 'auto' && !reduce) {
          if (s.tween) {
            var t = (now - s.tween.t0) / s.tween.dur;
            if (t >= 1) {
              s.p = s.tween.to;
              s.tween = null;
              s.holdUntil = now + (s.p === 0 ? AFTER_HOLD : BEFORE_HOLD);
            } else {
              s.p = s.tween.from + (s.tween.to - s.tween.from) * sweepEase(t);
            }
          } else if (now >= s.holdUntil) {
            /* The sweep's strong ease barely moves the line in its first
               300ms, so it may start that long before a wipe-in ends. */
            var wipe = wipeLeft(frame) - 300;
            if (wipe > 0) s.holdUntil = now + wipe;
            else {
              var to = s.p > 50 ? 0 : 100;
              s.tween = { from: s.p, to: to, t0: now, dur: SWEEP * Math.max(.4, Math.abs(to - s.p) / 100) };
            }
          }
        } else if (s.mode !== 'auto') {
          /* Frame-rate independent glide to wherever the hand is. */
          var k = reduce ? 1 : 1 - Math.pow(1 - .2, dt / 16.7);
          s.p += (s.target - s.p) * k;
          if (Math.abs(s.target - s.p) < .02) s.p = s.target;
        }

        /* The chip eases in behind the line rather than sticking to it. */
        var want = s.w * s.p / 100 + CHIP_GAP;
        if (s.chipX !== null && !reduce) s.chipX += (want - s.chipX) * (1 - Math.pow(1 - .14, dt / 16.7));

        var speed = reduce ? 0 : Math.abs(s.p - from) / dt;
        glow.style.opacity = Math.min(1, speed * 7).toFixed(3);
        paint();

        /* In hand, the loop sleeps once the line and chip have arrived. */
        var settled = s.mode !== 'auto' && s.p === s.target && Math.abs(want - s.chipX) < .1;
        var idle = s.mode === 'auto' && reduce;
        if (s.visible && !settled && !idle) s.raf = requestAnimationFrame(frameStep);
      }

      function wake() {
        if (!s.raf && s.visible) { s.last = 0; s.raf = requestAnimationFrame(frameStep); }
      }

      function toPercent(clientX) {
        var r = frame.getBoundingClientRect();
        return Math.min(100, Math.max(0, (clientX - r.left) / r.width * 100));
      }

      function hold(p) {
        s.mode = 'hand';
        s.tween = null;
        s.target = p;
        wake();
      }

      function release(delay) {
        s.mode = 'auto';
        s.tween = null;
        s.holdUntil = performance.now() + delay;
        wake();
      }

      /* Fine pointers scrub on hover; touch and pen drag. */
      function onEnter(e) { if (e.pointerType === 'mouse' && finePointer) hold(toPercent(e.clientX)); }
      function onMove(e) {
        if (s.dragging || (e.pointerType === 'mouse' && finePointer && s.mode === 'hand')) s.target = toPercent(e.clientX);
        if (s.dragging || s.mode === 'hand') wake();
      }
      function onLeave(e) { if (e.pointerType === 'mouse' && !s.dragging && document.activeElement !== range) release(RESUME); }
      function onDown(e) {
        if (e.pointerType === 'mouse') return;
        s.dragging = true;
        try { frame.setPointerCapture(e.pointerId); } catch (err) {}
        hold(toPercent(e.clientX));
      }
      function onUp(e) {
        if (!s.dragging) return;
        s.dragging = false;
        try { frame.releasePointerCapture(e.pointerId); } catch (err) {}
        release(RESUME + 1000);
      }
      function onInput() { hold(+range.value); }
      function onFocus() { hold(s.p); }
      function onBlur() { release(RESUME); }

      frame.addEventListener('pointerenter', onEnter);
      frame.addEventListener('pointermove', onMove);
      frame.addEventListener('pointerleave', onLeave);
      frame.addEventListener('pointerdown', onDown);
      frame.addEventListener('pointerup', onUp);
      frame.addEventListener('pointercancel', onUp);
      range.addEventListener('input', onInput);
      range.addEventListener('focus', onFocus);
      range.addEventListener('blur', onBlur);

      s.frame = frame;
      s.paint = paint;
      s.wake = wake;
      /* Shown again: start over from the before photo (or mid-frame). */
      s.start = function () {
        s.visible = true;
        s.mode = s.dragging || document.activeElement === range ? 'hand' : 'auto';
        if (s.mode === 'auto') {
          s.tween = null;
          s.p = reduce ? 50 : 100;
          s.chipX = null;
          s.holdUntil = performance.now() + FIRST_HOLD;
        }
        paint();
        wake();
      };
      s.stop = function () {
        s.visible = false;
        if (s.raf) cancelAnimationFrame(s.raf);
        s.raf = 0;
      };
      s.destroy = function () {
        s.stop();
        frame.removeEventListener('pointerenter', onEnter);
        frame.removeEventListener('pointermove', onMove);
        frame.removeEventListener('pointerleave', onLeave);
        frame.removeEventListener('pointerdown', onDown);
        frame.removeEventListener('pointerup', onUp);
        frame.removeEventListener('pointercancel', onUp);
        range.removeEventListener('input', onInput);
        range.removeEventListener('focus', onFocus);
        range.removeEventListener('blur', onBlur);
      };

      paint();
      sliders.push(s);
    });

    /* Starts as the frame scrolls in (a tenth showing), runs only while on
       screen, and leaving resets it for the next visit. */
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var s = sliders.filter(function (x) { return x.frame === e.target; })[0];
        if (!s) return;
        if (e.isIntersecting && e.intersectionRatio >= .1) { if (!s.visible) s.start(); }
        else if (!e.isIntersecting) s.stop();
      });
    }, { threshold: [0, .1] }) : null;
    sliders.forEach(function (s) { if (io) io.observe(s.frame); else s.start(); });

    /* The frame's width sets the line and clip in px. */
    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () {
      sliders.forEach(function (s) {
        s.w = s.frame.querySelector('.ba__zoom').offsetWidth;
        s.chipX = null;
        s.paint();
      });
    }) : null;
    if (ro) sliders.forEach(function (s) { ro.observe(s.frame); });

    return function () {
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      sliders.forEach(function (s) { s.destroy(); });
    };
  };
})(window.BCE);
