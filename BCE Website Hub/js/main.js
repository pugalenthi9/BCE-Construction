/* ==========================================================================
   BCE — Interaction layer
   Boots the shared shell, renders data-driven sections, then wires behaviour.
   ========================================================================== */

(function (BCE) {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Scroll reveal ---------------------------------------------------- */

  function revealSupported() {
    return ('IntersectionObserver' in window) && !reduceMotion;
  }

  /* Applied before any rendering so revealed content never flashes in at full
     opacity and then jumps back to its start position. */
  function enableReveal() {
    if (revealSupported()) document.documentElement.classList.add('js-reveal');
  }

  var revealIO = null;

  function initReveal() {
    if (!revealSupported()) return;   // content stays visible, no observer

    /* Elements are kept under observation rather than unobserved on first hit,
       so the reveal replays when a section is scrolled back into view - the
       motion reads the same going up as going down. */
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, { rootMargin: '-4% 0px -8% 0px', threshold: 0.06 });

    BCE.observeReveal(document);
  }

  /* Anything rendered AFTER boot must be handed to the observer, or it keeps
     the hidden start state forever. observe() on an already-watched element is
     a no-op, so this is safe to call repeatedly. */
  BCE.observeReveal = function (scope) {
    if (!revealIO) return;
    (scope || document).querySelectorAll('[data-reveal]').forEach(function (el) {
      revealIO.observe(el);
    });
  };

  /* ---- Navigation ------------------------------------------------------- */

  function initNav() {
    var navbar = document.querySelector('.navbar');
    if (navbar) {
      var onScroll = function () {
        navbar.classList.toggle('is-stuck', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    /* Services mega-menu — click only. Hovering the tab must not open it, so
       there are deliberately no mouseenter/mouseleave handlers here. */
    document.querySelectorAll('[data-dropdown]').forEach(function (item) {
      var trigger = item.querySelector('.nav-link');

      function open()  { item.classList.add('is-open');    trigger.setAttribute('aria-expanded', 'true'); }
      function close() { item.classList.remove('is-open'); trigger.setAttribute('aria-expanded', 'false'); }

      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        item.classList.contains('is-open') ? close() : open();
      });

      /* Click anywhere outside, or pick an item inside, and it closes. */
      document.addEventListener('click', function (e) {
        if (!item.contains(e.target)) close();
      });
      item.addEventListener('click', function (e) {
        if (e.target.closest('.menu-card')) close();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { close(); trigger.blur(); }
      });
    });

    /* Mobile drawer */
    var toggle = document.getElementById('nav-toggle');
    var drawer = document.getElementById('mobile-drawer');
    var scrim  = document.getElementById('drawer-scrim');
    if (toggle && drawer && scrim) {
      var setOpen = function (open) {
        toggle.classList.toggle('is-open', open);
        drawer.classList.toggle('is-open', open);
        scrim.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
      };
      var closeBtn = document.getElementById('drawer-close');
      /* Focus follows the drawer: into its close button on open, back to the
         toggle on close, so keyboard and screen-reader users are not stranded. */
      var close = function () {
        if (!drawer.classList.contains('is-open')) return;
        setOpen(false);
        toggle.focus();
      };
      toggle.addEventListener('click', function (e) {
        var open = !drawer.classList.contains('is-open');
        setOpen(open);
        /* Keyboard-activated clicks report detail 0. Only those move focus in;
           on a tap, Safari would otherwise draw a focus ring on the close. */
        if (open && closeBtn && e.detail === 0) closeBtn.focus();
      });
      scrim.addEventListener('click', function () { setOpen(false); });
      if (closeBtn) closeBtn.addEventListener('click', close);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
      });
      drawer.addEventListener('click', function (e) {
        if (e.target.closest('a')) setOpen(false);
      });
      /* Tab stays in the menu while it is up, however it was opened. */
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab' || !drawer.classList.contains('is-open')) return;
        var items = drawer.querySelectorAll('a[href], button');
        var first = items[0], last = items[items.length - 1];
        var at = document.activeElement;
        if (e.shiftKey ? (at === first || !drawer.contains(at)) : (at === last || !drawer.contains(at))) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      });
    }
  }

  /* ---- Service search --------------------------------------------------- */

  function initSearch() {
    var input = document.getElementById('site-search');
    var panel = document.getElementById('search-results');
    if (!input || !panel) return;

    var FILLER = (' a an the my our your of in on at to for and or is do i we me need want find get help with ' +
                  'service services work works job jobs singapore company contractor ').split(' ');

    /* Text to search words. "Air-Con", "air con" and "aircon" are one word,
       and endings come off, so "tile", "tiles" and "tiling" match. */
    function words(text, dropFiller) {
      var list = String(text || '').toLowerCase()
        .replace(/air[\s-]*con(d\w*)?\b/g, 'aircon ')
        .replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
      var kept = dropFiller ? list.filter(function (w) { return FILLER.indexOf(w) < 0; }) : list;
      return (kept.length ? kept : list).map(function (w) { return w.replace(/^(\w{3,}?)(ings?|ers?|es|s|e)$/, '$1'); });
    }

    /* Half-typed words count: "wat" finds "waterproofing". */
    function hits(token, list) {
      return list.some(function (w) {
        return w.indexOf(token) === 0 || (w.length > 2 && token.indexOf(w) === 0);
      });
    }

    /* What can be searched, per service: its name, the jobs on its page
       (homes and commercial), then its keywords, menu line and job details. */
    var index = BCE.services.map(function (s) {
      var rows = (s.homes || []).concat(s.commercial || []);
      return {
        service: s,
        title: words(s.title),
        rows: rows.map(function (r) { return { name: r[0], words: words(r[0]) }; }),
        more: words(s.keywords + ' ' + s.menuDesc + ' ' + rows.map(function (r) { return r[0] + ' ' + r[1]; }).join(' ')),
        keys: words(s.keywords)
      };
    });

    /* The service's name counts most, then a job's name, then a keyword, then
       the small print. Services holding every word typed come alone; if none
       does, any that hold some of them. `job` is the best matching job, shown
       under the service's name. */
    function search(text) {
      var tokens = words(text, true);
      var found = index.map(function (e, order) {
        var score = 0, got = 0, job = '', best = 0;
        tokens.forEach(function (t) {
          var pts = (hits(t, e.title) ? 8 : 0) +
                    (e.rows.some(function (r) { return hits(t, r.words); }) ? 4 : 0) +
                    (hits(t, e.keys) ? 2 : 0) + (hits(t, e.more) ? 1 : 0);
          score += pts;
          if (pts) got++;
        });
        e.rows.forEach(function (r) {
          var n = tokens.filter(function (t) { return hits(t, r.words) && !hits(t, e.title); }).length;
          if (n > best) { best = n; job = r.name; }
        });
        return { service: e.service, job: job, score: score, all: got === tokens.length, order: order };
      }).filter(function (m) { return m.score; });
      var full = found.filter(function (m) { return m.all; });
      if (full.length) found = full;
      found.sort(function (a, b) { return b.score - a.score || a.order - b.order; });
      /* A passing mention next to a clear match is only noise. */
      return found.filter(function (m) { return m.score >= found[0].score * .2; });
    }

    function close() { panel.classList.remove('is-open'); panel.innerHTML = ''; }

    function render(matches) {
      panel.innerHTML = matches.length
        ? matches.map(function (m) {
            var s = m.service;
            return '<a class="search-results__item" href="service.html?s=' + s.slug + '">' +
                     '<img src="' + (s.thumb || s.image) + '" alt="" loading="lazy">' +
                     '<span><strong>' + s.title + '</strong>' +
                       (m.job ? '<span class="search-results__job">' + m.job.replace(/&/g, '&amp;') + '</span>' : '') +
                     '</span>' +
                   '</a>';
          }).join('')
        : '<p class="search-results__empty">We couldn\u2019t find that service. ' +
            '<a href="contact.html?service=other#enquiry">Ask us about it</a></p>';
      panel.classList.add('is-open');
    }

    function update() {
      if (!words(input.value).length) { close(); return; }
      render(search(input.value));
    }

    input.addEventListener('input', update);
    input.addEventListener('focus', function () { if (!panel.classList.contains('is-open')) update(); });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Enter') return;
      e.preventDefault();
      var first = panel.querySelector('.search-results__item');
      if (!first) return;
      var to = first.getAttribute('href');
      input.value = '';
      close();
      window.location.href = to;
    });

    /* Picked one, clicked elsewhere, or tabbed past the list: it closes. */
    panel.addEventListener('click', function (e) {
      if (!e.target.closest('a')) return;
      input.value = '';
      window.setTimeout(close, 0);
    });
    document.addEventListener('click', function (e) {
      if (!panel.contains(e.target) && e.target !== input) close();
    });
    panel.addEventListener('focusout', function (e) {
      if (e.relatedTarget && e.relatedTarget !== input && !panel.contains(e.relatedTarget)) close();
    });
  }

  /* ---- Hero marquee ------------------------------------------------------
     Duration is derived from the rendered track so the pixels-per-second rate
     stays constant no matter how many slides or how wide the viewport is.    */

  function initMarquee() {
    var track = document.querySelector('.hero__track');
    if (!track || reduceMotion) return;

    var setDuration = function () {
      var halfWidth = track.scrollWidth / 2;
      var seconds = Math.max(18, halfWidth / 55);   // ~55px per second
      track.style.setProperty('--marquee-duration', seconds.toFixed(1) + 's');
    };

    if (document.readyState === 'complete') setDuration();
    else window.addEventListener('load', setDuration);

    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setDuration, 200);
    });
  }

  /* Pressed state for a finger: .is-pressed turns the button to its hover
     colour and weight. It waits 60ms, so a swipe that starts on a button
     doesn't flash it, and stays up briefly so a quick tap still shows. */
  var pressed = null;
  var pressTimer = 0;
  function pressOff() {
    window.clearTimeout(pressTimer);
    if (pressed) pressed.classList.remove('is-pressed');
    pressed = null;
  }
  document.addEventListener('touchstart', function (e) {
    pressOff();
    pressed = e.target.closest && e.target.closest('.btn, .sf__back, .quick__next');
    if (!pressed) return;
    pressTimer = window.setTimeout(function () { pressed.classList.add('is-pressed'); }, 60);
  }, { passive: true });
  document.addEventListener('touchmove', pressOff, { passive: true });
  document.addEventListener('touchcancel', pressOff, { passive: true });
  document.addEventListener('touchend', function () {
    if (!pressed) return;
    window.clearTimeout(pressTimer);
    pressed.classList.add('is-pressed');
    pressTimer = window.setTimeout(pressOff, 220);
  }, { passive: true });

  /* ---- Hero quick picker (home, Figma 792:1755) ---------------------------
     Step 1 of the enquiry in miniature. Next stays off until a service is
     picked, then opens the contact page's form at step 2 with those services
     already ticked (forms.js reads ?service= and ?step=). The corner icon
     opens the same form, carrying any picks along, at step 1. */
  function initQuickForm() {
    var form = document.querySelector('[data-quick-form]');
    if (!form) return;
    var next = form.querySelector('.quick__next');
    var expand = form.querySelector('[data-quick-expand]');

    function picks() {
      return Array.prototype.map.call(form.querySelectorAll('input:checked'), function (i) { return i.value; });
    }
    function url(step) {
      var p = picks();
      if (!p.length) return 'contact.html#enquiry';
      return 'contact.html?service=' + encodeURIComponent(p.join(',')) + (step ? '&step=' + step : '') + '#enquiry';
    }
    function sync() {
      var n = picks().length;
      next.disabled = !n;
      form.classList.toggle('has-picks', n > 0);
      if (expand) expand.href = url(0);
    }

    form.addEventListener('change', sync);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (picks().length) window.location.href = url(2);
    });
    sync();
  }

  /* ---- Home hero: zoom to the window ---------------------------------------
     The hero canvas is the 1440 design zoomed by window / 1440 from 1440 to
     1920 wide (CSS reads --hz), as the Figma prototype scales its frame. The
     page head sets it before first paint; this keeps it current. clientWidth
     leaves the scrollbar out, so the canvas is exactly 1440 design px. */
  function heroZoom() {
    var w = document.documentElement.clientWidth;
    document.documentElement.style.setProperty('--hz', w > 1440 ? Math.min(w / 1440, 4 / 3).toFixed(4) : '1');
  }
  heroZoom();

  /* ---- Home hero: the scroll scene ------------------------------------------
     Desktop (1024 and up), not under reduced motion. The hero grows a runway
     below its scene, and the scene sticks where it starts - under the
     utility bar and navbar - from the first pixel of scroll, so nothing in
     it moves until the runway is used up. Over the runway it plays in layers
     of depth (trial), front to back: the stage (photo + card) rises to the
     quote's place - or, on a short screen, to the middle of the space under
     the navbar, as the title is gone by then; the loading screen's skyline
     rises from the hero's foot behind it, its three panels a beat apart,
     filling the space under the card; the drawings stay on the sides and
     grow taller, straight up from their feet; and at the back the title
     (with the bizSAFE badge), the quote and the actions sink together and
     recede, passing behind the buildings and under the card. Each fades as
     the card's top edge reaches it (the quote blurring a little too); the
     actions leave the tab order once covered. Over the first VEIL of the
     runway the veil fades in between the buildings and the stage, so the
     hero's ground settles from white to #f5f7fa and the buildings to 45%
     strength (the CSS has the arithmetic). A short hold keeps the
     finished state on screen, then the hero scrolls away as usual, the
     buildings with it. Scrolling back plays it in reverse: the skyline sinks
     away, the towers come back down and the title rises back into place.
     Distances are read in the canvas's own (design) px from offsetTop, which
     ignores transforms, and applied as transforms in the same px. The runway
     is the rise in screen px (x zoom) x 1.3, plus the hold. Progress eases
     toward the scroll position each frame (frame-rate independent), so wheel
     steps don't jump; only transform, opacity and filter change. The picture
     inside the photo drifts up with it. While pinned the sky layer sits
     between the back layer and the stage, and every building carries a solid
     white body (its own skyline, filled), so what passes behind is hidden.

     Pinned, the scene is exactly the part of the hero on screen (from its
     pin to the bottom of the window), so its bottom edge is the screen's
     while it holds and the hero's own once it moves on. The sky layer is cut
     at that edge, and the buildings stand on it: each drawing sits at its
     design place or lower, low enough that its ground line falls just past
     the edge, and the skyline has its line cropped off. So no ground line is
     ever on screen, and when the hero leaves, the buildings leave standing
     on its edge with the next section right under them. Unpinned (tablets,
     reduced motion), the edge is the hero's bottom.

     Phones play it too, with three differences. The hero first scrolls as a
     page does, pre px, until the buttons' top reaches the middle of the
     screen (and never less than whole above the WhatsApp button); only then
     does the scene stick and the photo and card rise, to 16px under the
     navbar. Through that first scroll the drawings hold still: the sky
     sticks inside .hero__skybox, a box pre px taller than it (CSS), so they
     stay where the first screen shows them. Each drawing keeps the frame's
     distance (--city-at) below the quote's top, or lower if its ground line
     would show, and they grow a little more (GROW_PHONE). The buttons stay
     whole until the card reaches them. */
  function initHeroScene() {
    var hero = document.querySelector('.hero');
    var scene = hero && hero.querySelector('.hero__scene');
    if (!scene) return;
    var canvas = hero.querySelector('.hero__canvas');
    var stage = hero.querySelector('.hero__stage');
    var reel = hero.querySelector('.hero__reel');
    var lead = hero.querySelector('.hero__lead');
    var inner = hero.querySelector('.hero__inner');
    var sky = hero.querySelector('.hero__sky');
    var skybox = hero.querySelector('.hero__skybox');
    var actions = hero.querySelector('.hero__actions');
    /* [element, design px from its top to its ground line (Figma export rows
       1138 / 1248 at 3x), at this width (the line scales with the drawing)] */
    var cities = [['.hero__city--left', 379, 316], ['.hero__city--right', 416, 190]]
      .map(function (c) { return { el: hero.querySelector(c[0]), line: c[1], w: c[2] }; })
      .filter(function (c) { return c.el; });
    /* The back layer: [element, blurs as it goes, leaves the tab order once covered, recedes] */
    var parts = [['.hero__brand', false, false, true], ['.hero__lead', true, false, false], ['.hero__actions', false, true, false]]
      .map(function (p) { return { el: hero.querySelector(p[0]), blur: p[1], hide: p[2], shrink: p[3], top: 0, bottom: 0, gone: false }; })
      .filter(function (p) { return p.el; });
    /* The skyline's panels: [element, progress at which it starts to rise] -
       the loader's own order, a beat apart. Each rises over NEAR of the runway. */
    var near = [['.hero__near--a', 0], ['.hero__near--b', .06], ['.hero__near--c', .12]]
      .map(function (n) { return { el: hero.querySelector(n[0]), at: n[1] }; })
      .filter(function (n) { return n.el; });
    var NEAR = .88;
    var veil = hero.querySelector('.hero__veil');
    var VEIL = .6, dim = .55;                  /* dim: the veil's full opacity, read from its CSS --dim */
    if (!stage || !lead || !inner || !parts.length) return;
    var desk = window.matchMedia('(min-width: 1024px)');
    var phone = window.matchMedia('(max-width: 767px)');
    var HOLD = 160, LEAD = 32, CLEAR = 2;
    /* Depth, at the end of the runway: the back layer has sunk SINK px and
       shrunk by RECEDE; the drawings stand GROW taller (height only). */
    var SINK = 140, RECEDE = .08, GROW = .32, GROW_PHONE = .45;
    var on = false, from = 0, rise = 0, run = 1, pin = 0, pre = 0, sink = SINK, cur = 0, target = 0, raf = 0, last = 0;

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function smooth(v) { v = clamp(v); return v * v * (3 - 2 * v); }

    function apply(p) {
      var y = rise * p, top = from + y;      /* design px; the card's top edge now */
      var d = sink * p;                      /* how far the back layer has sunk */
      stage.style.transform = p ? 'translate3d(0,' + y.toFixed(2) + 'px,0)' : '';
      if (reel) reel.style.transform = p ? 'translate3d(0,' + (-40 * p).toFixed(2) + 'px,0)' : '';
      parts.forEach(function (q) {
        /* 0 while the card is more than LEAD px below the part (where it has
           sunk to); 1 once the card's top reaches the part's top. On a phone
           the card starts right under the buttons, so they wait for it. */
        var lead0 = q.hide && phone.matches ? 0 : LEAD;
        var f = smooth((q.bottom + d + lead0 - top) / (q.bottom + lead0 - q.top));
        q.el.style.opacity = f ? (1 - f).toFixed(3) : '';
        q.el.style.transform = p ? 'translate3d(0,' + d.toFixed(2) + 'px,0)' + (q.shrink ? ' scale(' + (1 - RECEDE * p).toFixed(4) + ')' : '') : '';
        q.el.style.filter = q.blur && f ? 'blur(' + (6 * f).toFixed(2) + 'px)' : '';
        var gone = q.hide && f > .995;
        if (gone !== q.gone) { q.gone = gone; q.el.style.visibility = gone ? 'hidden' : ''; }
      });
      /* Height only, from the foot: no lean, no change of width. */
      cities.forEach(function (c) {
        c.el.style.transform = p ? 'scale(1,' + (1 + (phone.matches ? GROW_PHONE : GROW) * p).toFixed(4) + ')' : '';
      });
      /* Each panel slides up out of the cut by its own height, settling
         (ease-out) as it lands; at 0 it waits just below the edge. */
      near.forEach(function (n) {
        var q = clamp((p - n.at) / NEAR);
        q = 1 - (1 - q) * (1 - q);
        n.el.style.transform = 'translate3d(0,' + ((1 - q) * 100).toFixed(3) + '%,0)';
      });
      if (veil) { var v = smooth(p / VEIL); veil.style.opacity = v ? (dim * v).toFixed(3) : ''; }
    }
    function tick(now) {
      raf = 0;
      var k = 1 - Math.pow(1 - .18, Math.min(last ? now - last : 16.7, 64) / 16.7);
      last = now;
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < .0005) cur = target;
      apply(cur);
      if (cur !== target) raf = requestAnimationFrame(tick); else last = 0;
    }
    function read() {
      if (!on) return;
      target = clamp((pin - pre - hero.getBoundingClientRect().top) / run);
      if (!raf && target !== cur) raf = requestAnimationFrame(tick);
    }

    /* edge: design px from the canvas top where the hero stops being visible. */
    /* design px from the top of .hero__inner, through any wrapper; ignores transforms. */
    function topIn(el) { var t = 0; for (; el && el !== inner; el = el.offsetParent) t += el.offsetTop; return t; }
    function placeSky(edge) {
      if (!sky || !cities.length || !cities[0].el.offsetWidth) return;
      sky.style.height = edge.toFixed(1) + 'px';
      cities.forEach(function (c) {
        c.el.style.top = '';
        var cs = getComputedStyle(c.el);
        if (phone.matches && !hero.classList.contains('is-pinned')) {   /* only its top shows, over the card */
          c.el.style.top = (edge - parseFloat(cs.getPropertyValue('--city-rise'))).toFixed(1) + 'px';
          return;
        }
        var base = parseFloat(cs.top) || 0;                         /* the design place (CSS) */
        if (phone.matches) {                                        /* the frame's distance below the quote's top */
          var at = 0;
          for (var q = lead; q && q !== scene; q = q.offsetParent) at += q.offsetTop;
          base = at + (parseFloat(cs.getPropertyValue('--city-at')) || 0);
        }
        c.el.style.top = Math.max(base, edge - c.line * c.el.offsetWidth / c.w + CLEAR).toFixed(1) + 'px';
      });
    }

    function measure() {
      heroZoom();
      var z = parseFloat(getComputedStyle(canvas).zoom) || 1;
      var want = (desk.matches || phone.matches) && !reduceMotion && hero.getClientRects().length > 0;
      if (!want) {
        if (on) {
          on = false;
          hero.classList.remove('is-pinned'); hero.style.height = ''; scene.style.height = ''; hero.style.removeProperty('--hero-pin');
          if (skybox) skybox.style.height = '';
          cur = target = 0; apply(0);
        }
        /* Cut at the hero's own bottom edge; on a phone, at the top of the card. */
        if (hero.getClientRects().length) placeSky(phone.matches ? stage.offsetParent.offsetTop + stage.offsetTop : canvas.offsetHeight);
        return;
      }
      /* Stick where it starts: the hero's own top on the page. Read from the
         offsets, which ignore transforms, so a page or view entrance still
         running can't skew it (the hero itself never sticks). */
      pin = 0;
      for (var el = hero; el; el = el.offsetParent) pin += el.offsetTop;
      parts.forEach(function (q) { q.top = topIn(q.el); q.bottom = q.top + q.el.offsetHeight; });
      /* Up to the quote's place, or higher to sit midway between the navbar's
         foot and the bottom of the screen, but never above the title's place. */
      var rootStyle = getComputedStyle(document.documentElement);
      var nav = parseFloat(rootStyle.getPropertyValue('--nav-h')) || 72;
      var ch = document.documentElement.clientHeight;
      /* Phone: the plain scroll first, until the buttons' top is at the
         screen's middle and the buttons are whole above the WhatsApp button
         (--float from the foot). Read through the offsets: no transforms,
         and not through the sticky scene, whose offset moves. */
      pre = 0;
      if (phone.matches && actions) {
        var bt = 0, q;
        for (q = actions; q && q !== canvas; q = q.offsetParent) bt += q.offsetTop;
        var bb = (bt + actions.offsetHeight) * z, c0 = pin;
        bt *= z;
        for (q = canvas; q && q !== scene; q = q.offsetParent) c0 += q.offsetTop;
        var dock = parseFloat(rootStyle.getPropertyValue('--float')) || 84;
        pre = Math.max(0, Math.ceil(Math.max(c0 + bt - ch / 2, c0 + bb + dock - ch)));
      }
      var mid = ((nav - pin) + (ch - pin)) / (2 * z) - inner.offsetTop - stage.offsetHeight / 2;
      from = topIn(stage);
      /* Desktop: up to the quote's place or the middle. Phone: 16px under
         the navbar, above the scene's own top. */
      var end = phone.matches ? (nav + 16 - pin + pre) / z - inner.offsetTop
                              : Math.min(topIn(lead), Math.max(parts[0].top, mid));
      rise = end - from;
      /* The title sinks at least far enough to end under the card. */
      sink = Math.max(SINK, end + 16 - parts[0].top);
      run = Math.max(1, Math.round(-rise * z * 1.3));
      hero.style.setProperty('--hero-pin', (pin - pre) + 'px');
      hero.classList.add('is-pinned');
      if (veil) dim = parseFloat(getComputedStyle(veil).getPropertyValue('--dim')) || dim;
      /* The scene is the hero on screen, from its pin to the window's foot
         (the canvas may run on below it; nothing visible is left there by
         the time the scene moves). */
      var vis = Math.max(1, ch - pin + pre);
      scene.style.height = vis + 'px';
      hero.style.height = (vis + run + HOLD) + 'px';
      placeSky((vis - pre) / z);                    /* the scene's, and so the screen's, foot */
      if (skybox) {                                 /* phone: the drawings hold still for pre px */
        skybox.style.height = phone.matches ? (vis / z).toFixed(1) + 'px' : '';
        hero.style.setProperty('--sky-pin', pin + 'px');
      }
      on = true;
      target = clamp((pin - pre - hero.getBoundingClientRect().top) / run);
      cur = target; apply(cur);                     /* place it at once after a layout change */
    }

    measure();
    var listening = false;
    new IntersectionObserver(function (entries) {
      var near = entries[0].isIntersecting;
      if (near === listening) return;
      listening = near;
      if (near) { window.addEventListener('scroll', read, { passive: true }); read(); }
      else window.removeEventListener('scroll', read);
    }, { rootMargin: '25% 0px' }).observe(hero);

    var queued = 0;
    function remeasure() {
      if (queued) return;
      queued = requestAnimationFrame(function () { queued = 0; measure(); });
    }
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', remeasure);
    window.addEventListener('hashchange', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(canvas);
  }

  /* ---- Home hero: the title's scroll ----------------------------------------
     The title stays where it is while the photo and card rise to it. Once the
     hero itself starts to leave, its words sink into their masks a little
     after one another: on screen they hang back while the guide line below
     travels up over them, the last gone as the title goes under the navbar.
     On the way back up they rise out again. Progress eases toward the scroll
     position each frame, so wheel steps don't jump. All widths; not under
     reduced motion. (The reveal as the page opens is CSS.) */
  function initHeroTitle() {
    var brand = document.querySelector('[data-hero-title]');
    var scene = brand && brand.closest('.hero__scene');
    if (!scene || reduceMotion) return;
    var hero = brand.closest('.hero');
    var title = brand.querySelector('.hero__title');
    var words = [].slice.call(brand.querySelectorAll('.hw > span'));
    var STEP = .045, SPAN = 1 - STEP * (words.length - 1);         /* each word's start, and its share of the way */
    var cur = 0, target = 0, raf = 0, last = 0;

    function apply(p) {
      words.forEach(function (w, i) {
        var q = Math.max(0, Math.min(1, (p - STEP * i) / SPAN));
        q = Math.pow(q, 1.5);                                       /* slow to start, so the name reads for longest */
        w.style.translate = q > .0005 ? '0 ' + (q * 140).toFixed(2) + '%' : '';
      });
    }
    function tick(now) {
      raf = 0;
      var k = 1 - Math.pow(1 - .16, Math.min(last ? now - last : 16.7, 64) / 16.7);
      last = now;
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < .001) cur = target;
      apply(cur);
      if (cur !== target) raf = requestAnimationFrame(tick); else last = 0;
    }
    function read() {
      var r = title.getBoundingClientRect();
      if (!r.height) return;
      /* Where the title sits on the page before any scroll, and the navbar's foot. */
      var start = r.top - scene.getBoundingClientRect().top;
      for (var el = hero; el; el = el.offsetParent) start += el.offsetTop;
      var nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
      /* On a phone the hero first scrolls plainly (initHeroScene's pre, read
         back from --hero-pin): the words wait for that to end, so the name
         scrolls up as text does instead of emptying its frame early. */
      var top = 0, hp = parseFloat(hero.style.getPropertyValue('--hero-pin'));
      for (el = hero; el; el = el.offsetParent) top += el.offsetTop;
      var pre = isNaN(hp) ? 0 : Math.max(0, top - hp);
      target = Math.max(0, Math.min(1, (start - pre - r.top) / Math.max(1, start - pre - nav + r.height * .8)));
      if (!raf && target !== cur) raf = requestAnimationFrame(tick);
    }

    var listening = false;
    new IntersectionObserver(function (entries) {
      var near = entries[0].isIntersecting;
      if (near === listening) return;
      listening = near;
      if (near) { window.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', read); read(); }
      else { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); }
    }).observe(hero);
  }

  /* ---- Home hero: the photo reel --------------------------------------------
     The frame shows each service's hero photo in turn (R['hero-reel']). Every
     2.6s the next one swipes in from the right inside the frame while the
     current one slides out under it and dims; after the last it starts again
     from the first. The frame is a link to the service on screen, so its
     address and name follow the slide.
     It keeps turning under the pointer (hover only lifts and zooms it). It
     holds while the link has keyboard focus, so where it leads can't change
     under someone about to press Enter, while the hero is off screen and
     while the tab is hidden. Ticking a service in the card swipes straight to
     that service's photo. Each photo is fetched just before its turn and
     decoded before it moves, so a slide never arrives blank.
     Reduced motion: no rotation; a ticked service swaps the photo with a
     short fade. */
  function initHeroReel() {
    var photo = document.querySelector('[data-hero-reel]');
    if (!photo) return;
    var slides = photo.querySelectorAll('.hero__slide');
    var quick = document.querySelector('[data-quick-form]');
    var n = slides.length;
    if (!n) return;

    var HOLD = 2600, DUR = 800;
    var SWIPE = 'cubic-bezier(.77, 0, .175, 1)';
    var at = 0, timer = 0, busy = false, wanted = -1, held = false, inView = true, started = false, frozen = false;

    function load(s) {
      var src = s.getAttribute('data-src');
      if (src && !s.getAttribute('src')) s.setAttribute('src', src);
    }
    function ready(s) {
      load(s);
      return s.decode ? s.decode().catch(function () {}) : Promise.resolve();
    }
    /* The link names and opens the service whose photo is showing. */
    function point(i) {
      photo.setAttribute('href', slides[i].getAttribute('data-href'));
      photo.setAttribute('aria-label', slides[i].getAttribute('data-name') + ' services');
    }

    function stop() { clearTimeout(timer); timer = 0; }
    function schedule() {
      stop();
      if (n < 2 || frozen || reduceMotion || !started || held || !inView || document.hidden || busy) return;
      timer = setTimeout(function () { go(at + 1); }, HOLD);
    }

    function go(i) {
      i = (i + n) % n;
      if (frozen) return;
      if (busy) { wanted = i; return; }
      if (i === at) { schedule(); return; }
      busy = true; stop();
      var from = slides[at], to = slides[i];
      ready(to).then(function () {
        if (frozen) { busy = false; return; }
        at = i;
        load(slides[(i + 1) % n]);
        from.classList.remove('is-current'); from.classList.add('is-leaving');
        to.classList.add('is-current');
        point(i);
        function done() {
          from.classList.remove('is-leaving');
          busy = false;
          if (wanted >= 0) { var w = wanted; wanted = -1; go(w); } else schedule();
        }
        if (!to.animate) { done(); return; }
        if (reduceMotion) { to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease' }).onfinish = done; return; }
        to.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: DUR, easing: SWIPE });
        from.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-32%)', opacity: .35 }],
                     { duration: DUR, easing: SWIPE }).onfinish = done;
      });
    }

    photo.addEventListener('focusin', function () { held = true; stop(); });
    photo.addEventListener('focusout', function () { held = false; schedule(); });
    if (quick) quick.addEventListener('change', function (e) {
      var t = e.target;
      if (!t.checked) return;
      for (var k = 0; k < n; k++) if (slides[k].getAttribute('data-slug') === t.value) { go(k); return; }
    });
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) schedule(); else stop();
    }).observe(photo);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else schedule(); });

    /* For the zoom: stop turning, bring any swipe in flight to its end, and
       hand back the photo now on screen. */
    BCE.heroReel = {
      freeze: function () {
        frozen = true; wanted = -1; stop();
        [].forEach.call(slides, function (s) {
          if (s.getAnimations) s.getAnimations().forEach(function (a) { a.finish(); });
        });
        return slides[at];
      },
      resume: function () { frozen = false; schedule(); }
    };

    /* Start once the page has loaded, so the next photos never compete with
       the first paint. */
    function start() { started = true; if (n > 1) load(slides[1]); schedule(); }
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  }

  /* ---- Home photo -> service page: the zoom -----------------------------------
     A click on the hero's photo, or on a service card further down, grows it
     into the page it opens. A fixed layer takes
     the photo's place: its frame, clipped to the photo's rounded rect, opens
     to the whole screen while the picture inside grows far less, so the frame
     seems to open over the picture (parallax); the hero parts around it -
     words up, card right, drawings outward, each by its own distance - and
     fades. Around a service card the other cards move off, away from it. Then the page changes underneath. The service page picks up from
     that exact frame (BCE.heroZoomLand): its head script paints the same
     picture before any script runs, so the two documents meet without a seam.
     Rare and deliberate, and it shows where you are going, so it gets a
     longer, softer curve than everyday UI (--ease-drawer, 760ms).
     Modified clicks (new tab, new window) and reduced motion get the plain
     link. If the page comes back from the back/forward cache, the layer
     shrinks back into the photo along the path it came and the hero returns.
     The frame's clip and the picture are set together each frame from one
     progress value (zoomTween), not as two animations: a clip-path animation
     runs on the main thread and a transform one on the compositor, and in
     the curve's fast opening one frame between them shows the frame's edge
     ahead of the picture. */
  var ZOOM_KEY = 'bce-zoom';
  var ZOOM_EASE = 'cubic-bezier(.32, .72, 0, 1)';   /* --ease-drawer */
  var zoomLive = null;   /* the layer and what it moved, while this document shows it */

  /* cubic-bezier(x1, y1, x2, y2) as a function of time 0..1 (bisection on x). */
  function bezier(x1, y1, x2, y2) {
    function at(t, a, b) { return 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 24; i++) { if (at(t, x1, x2) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return at(t, y1, y2);
    };
  }
  var drawer = bezier(.32, .72, 0, 1);
  /* Runs step(eased progress) every frame from `from` to `to` (0..1 of the
     zoom) over the share of `dur` that distance takes; then done(). */
  function zoomTween(from, to, dur, step, done) {
    var start = 0, raf = 0, span = Math.abs(to - from) * dur;
    function frame(now) {
      if (!start) start = now;
      var k = span ? Math.min(1, (now - start) / span) : 1;
      var t = from + (to - from) * k;              /* time along the zoom, 0..1 */
      step(drawer(t), t);
      if (k < 1) raf = requestAnimationFrame(frame); else if (done) done();
    }
    raf = requestAnimationFrame(frame);
    return function stop() { cancelAnimationFrame(raf); };
  }
  function lerpRect(a, b, p) {
    return { left: a.left + (b.left - a.left) * p, top: a.top + (b.top - a.top) * p,
             width: a.width + (b.width - a.width) * p, height: a.height + (b.height - a.height) * p,
             right: (a.left + a.width) + ((b.left + b.width) - (a.left + a.width)) * p,
             bottom: (a.top + a.height) + ((b.top + b.height) - (a.top + a.height)) * p };
  }

  /* Where object-fit: cover (anchored at ax, ay) paints an nw x nh image in box. */
  function coverRect(nw, nh, box, ax, ay) {
    var s = Math.max(box.width / nw, box.height / nh);
    var w = nw * s, h = nh * s;
    return { left: box.left + (box.width - w) * ax, top: box.top + (box.height - h) * ay, width: w, height: h };
  }
  /* The transform that carries an image laid out at `from` onto `to` (same aspect). */
  function mapRect(from, to) {
    return 'translate(' + (to.left - from.left).toFixed(2) + 'px,' + (to.top - from.top).toFixed(2) + 'px) ' +
           'scale(' + (to.width / from.width).toFixed(5) + ')';
  }
  function insetOf(r, vw, vh, radius) {
    function px(v) { return Math.max(0, v).toFixed(2) + 'px'; }
    return 'inset(' + px(r.top) + ' ' + px(vw - r.right) + ' ' + px(vh - r.bottom) + ' ' + px(r.left) +
           ' round ' + radius + 'px)';
  }
  function share(v, d) { var m = /(-?[\d.]+)%/.exec(v || ''); return m ? parseFloat(m[1]) / 100 : d; }
  function decoded(img) { return img.decode ? img.decode().catch(function () {}) : Promise.resolve(); }

  /* frame > inner > img. Growing on the home page, the frame's clip-path
     (the photo's rounded rect, opening out) does the masking. Landing, the
     frame and inner are two shutters instead - the frame's top edge comes
     down, the inner's bottom edge comes up - and the picture is moved to
     match: all transforms, so all three stay in step on the compositor while
     the new page is still busy starting up. nw x nh is the picture's natural
     size, known before this new img has loaded. */
  function makeLayer(src, nw, nh) {
    var el = document.createElement('div');
    el.className = 'zoom-layer';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="zoom-layer__frame"><div class="zoom-layer__inner">' +
                     '<img class="zoom-layer__img" alt="" decoding="sync"></div></div>';
    var img = el.querySelector('img');
    img.src = src;
    return { el: el, frame: el.firstChild, inner: el.firstChild.firstChild, img: img, nw: nw, nh: nh };
  }
  /* Full screen, exactly as the service page's head script paints it: cover,
     centred across, top edge on the top of the screen. The layer must be in
     the document. */
  function placeFull(z) {
    z.vw = z.el.clientWidth; z.vh = z.el.clientHeight;
    z.nw = z.nw || z.img.naturalWidth; z.nh = z.nh || z.img.naturalHeight;
    var full = coverRect(z.nw, z.nh, { left: 0, top: 0, width: z.vw, height: z.vh }, .5, 0);
    z.img.style.width = full.width + 'px'; z.img.style.height = full.height + 'px';
    z.img.style.left = full.left + 'px'; z.img.style.top = full.top + 'px';
    z.full = full;
    return full;
  }

  /* True when a click on one of the home photos should zoom. Modified clicks
     and reduced motion keep the plain link. */
  function zoomable(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (zoomLive) { e.preventDefault(); return false; }   /* already on its way */
    return !reduceMotion && !!document.body.animate;
  }
  /* Moves el aside and fades it, and keeps it there until cancelled. */
  function part(el, transform) {
    return el && el.animate([{ transform: transform, opacity: 0 }],
                            { duration: 560, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'forwards' });
  }

  function initHeroZoom() {
    var photo = document.querySelector('[data-hero-reel]');
    if (!photo) return;
    var hero = photo.closest('.hero');

    photo.addEventListener('click', function (e) {
      if (!zoomable(e)) return;
      var slide = BCE.heroReel ? BCE.heroReel.freeze() : photo.querySelector('.hero__slide.is-current');
      if (!slide || !slide.naturalWidth) { if (BCE.heroReel) BCE.heroReel.resume(); return; }
      e.preventDefault();
      zoomOut(photo, slide, slide.getAttribute('data-slug'), photo.href, function () {
        /* The hero parts around the photo: nearer layers travel further. */
        return [
          ['.hero__brand', 'translate3d(0,-72px,0)'], ['.hero__lead', 'translate3d(0,-52px,0)'],
          ['.hero__actions', 'translate3d(0,-36px,0)'], ['.quick', 'translate3d(120px,0,0)'],
          ['.hero__city--left', 'translate3d(-140px,0,0)'], ['.hero__city--right', 'translate3d(140px,0,0)']
        ].map(function (p) { return part(hero.querySelector(p[0]), p[1]); });
      });
    });

    window.addEventListener('pageshow', function (e) { if (e.persisted && zoomLive) zoomBack(); });
  }

  /* The home service cards. Every link on a card that opens its service page
     zooms (the card itself, its arrow, Know more); Book Now goes to the form
     as usual. */
  function initCardZoom() {
    var grid = document.querySelector('.services-bento');
    if (!grid) return;
    grid.addEventListener('click', function (e) {
      var link = e.target.closest('a[href]');
      var card = link && link.closest('.service-card');
      var hit = card && card.querySelector('.service-card__hit');
      var img = card && card.querySelector('.service-card__img');
      if (!hit || link.href !== hit.href || !zoomable(e) || !img.naturalWidth) return;
      e.preventDefault();
      zoomOut(card, img, card.getAttribute('data-slug'), hit.href, function () {
        /* The title and the other cards on screen move straight away from
           this one, so the photo seems to push them aside. */
        var c = card.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
        var rest = [].slice.call(grid.querySelectorAll('.service-card'));
        rest.push(grid.parentNode.querySelector('.section-head'));
        return rest.map(function (el) {
          if (!el || el === card) return null;
          var r = el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > window.innerHeight) return null;
          var dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy, d = Math.hypot(dx, dy) || 1;
          return part(el, 'translate3d(' + (dx / d * 96).toFixed(1) + 'px,' + (dy / d * 96).toFixed(1) + 'px,0)');
        });
      }, cardCover(card));
    });
  }

  /* A copy of what lies over a card's photo, for the layer: the shade (scrim
     and hover wash) grows with the frame, and the words stay put; both fade
     as the photo opens, so nothing on the card blinks out. Copied as it looks
     at this moment, hover included, since the copy is never hovered itself. */
  function cardCover(card) {
    function copy(cls, selectors) {
      var box = document.createElement('div');
      box.className = cls;
      selectors.forEach(function (sel) {
        var from = card.querySelector(sel);
        if (!from) return;
        var to = from.cloneNode(true);
        var a = [from].concat([].slice.call(from.querySelectorAll('*')));
        var b = [to].concat([].slice.call(to.querySelectorAll('*')));
        a.forEach(function (el, i) {
          var s = getComputedStyle(el), t = b[i].style;
          t.transition = 'none'; t.animation = 'none';
          t.opacity = s.opacity; t.transform = s.transform; t.color = s.color;
          t.backgroundColor = s.backgroundColor; t.borderColor = s.borderColor;
          t.padding = s.padding;      /* some card rules hang on .service-card */
        });
        box.appendChild(to);
      });
      box.setAttribute('inert', '');
      return box;
    }
    return {
      shade: copy('zoom-layer__cover', ['.service-card__scrim', '.service-card__glow']),
      words: copy('zoom-layer__cover', ['.service-card__badge', '.service-card__body'])
    };
  }

  /* Grows `photo` (the rounded frame) showing `slide` (the img in it) into the
     page at href. parts() moves the rest of the section aside; `cover` is what
     lay over the photo, if anything (cardCover). */
  function zoomOut(photo, slide, slug, href, parts, cover) {
    var frameRect = photo.getBoundingClientRect();
    var radius = parseFloat(getComputedStyle(photo).borderTopLeftRadius) || 0;
    var pos = (slide.style.objectPosition || '50% 0%').split(/\s+/);
    var small = coverRect(slide.naturalWidth, slide.naturalHeight, slide.getBoundingClientRect(),
                          share(pos[0], .5), share(pos[1], 0));
    var src = slide.currentSrc || slide.src;
    var z = makeLayer(src, slide.naturalWidth, slide.naturalHeight);
    z.cover = cover;
    if (cover) [cover.shade, cover.words].forEach(function (el) {
      el.style.left = frameRect.left + 'px'; el.style.top = frameRect.top + 'px';
      el.style.width = frameRect.width + 'px'; el.style.height = frameRect.height + 'px';
      z.frame.appendChild(el);
    });
    zoomLive = { z: z, parted: [], t: 0, stop: null, slug: slug };
    /* The same file is already decoded for the slide, so this is a frame at
       most; it keeps the layer from ever showing an empty frame. */
    decoded(z.img).then(function () { requestAnimationFrame(start); });

    function start() {
      document.body.appendChild(z.el);
      var full = placeFull(z);
      var screen = { left: 0, top: 0, width: z.vw, height: z.vh };
      /* Progress 0 is the photo, 1 the whole screen. The picture's rect runs
         from its crop in the photo to its full-screen cover; it contains the
         frame at both ends, so it does at every step in between. A card's
         words go in the first fifth of the time, its shade in the first half. */
      z.show = function (p, t) {
        var f = lerpRect(frameRect, screen, p), pic = lerpRect(small, full, p);
        z.frame.style.clipPath = insetOf(f, z.vw, z.vh, radius * (1 - p));
        z.img.style.transform = mapRect(full, pic);
        if (!cover) return;
        cover.words.style.opacity = Math.max(0, 1 - t / .2).toFixed(3);
        cover.shade.style.opacity = Math.max(0, 1 - t / .5).toFixed(3);
        cover.shade.style.transform = 'translate(' + (f.left - frameRect.left).toFixed(2) + 'px,' +
          (f.top - frameRect.top).toFixed(2) + 'px) scale(' + (f.width / frameRect.width).toFixed(4) + ',' +
          (f.height / frameRect.height).toFixed(4) + ')';
      };
      z.show(0, 0);

      zoomLive.parted = parts().filter(Boolean);
      zoomLive.parted.push(photo.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'both' }));

      /* The service page's head script reads this to paint its first frame. A
         data: address (the single-file preview) is too big to keep and is not
         needed there: that page is this same document. */
      var abs = new URL(src, window.location.href).href;
      try {
        sessionStorage.setItem(ZOOM_KEY, JSON.stringify({
          slug: zoomLive.slug, src: abs.length < 2048 ? abs : '', w: z.nw, h: z.nh, t: Date.now()
        }));
      } catch (err) {}

      zoomLive.stop = zoomTween(0, 1, 760, function (p, t) { zoomLive.t = t; z.show(p, t); },
                                function () { window.location.href = href; });
    }
  }

  /* Back from the service page through the back/forward cache (or a page
     shown again mid-zoom): shrink the picture back into the photo along the
     path it grew, from wherever it is, and the hero returns. */
  function zoomBack() {
    var live = zoomLive;
    try { sessionStorage.removeItem(ZOOM_KEY); } catch (err) {}
    if (live.stop) live.stop();
    live.parted.forEach(function (a) { a.reverse(); });
    if (!live.z.show) { finish(); return; }
    zoomTween(live.t, 0, 760, function (p, t) { live.z.show(p, t); }, finish);
    function finish() {
      live.parted.forEach(function (a) { a.cancel(); });
      if (live.z.el.parentNode) live.z.el.parentNode.removeChild(live.z.el);
      zoomLive = null;
      if (BCE.heroReel) BCE.heroReel.resume();
    }
  }

  /* ---- Service page: landing from the zoom ----------------------------------
     Called by BCE.initServicePage with the page's service. If a home photo's
     zoom brought us here (this document's layer in the single-file preview,
     or the note it left in sessionStorage on a real page load), the full
     screen picture settles into the hero: its top edge comes down to the
     navbar and its bottom edge up to the hero's while the picture slides and
     scales to the hero photo's own crop, then the layer fades out onto the
     hero's dark veil and the hero's words rise in. The header and the rest of
     the page are uncovered as those edges pass over them. */
  BCE.heroZoomLand = function (slug) {
    var root = document.documentElement;
    var hero = document.querySelector('[data-svc-hero]');
    var photo = hero && hero.querySelector('.service-hero__photo');
    var note = null;
    try { note = JSON.parse(sessionStorage.getItem(ZOOM_KEY) || 'null'); sessionStorage.removeItem(ZOOM_KEY); } catch (err) {}
    var live = zoomLive;
    var fresh = note && note.src && note.slug === slug && Date.now() - note.t < 5000;

    function finishHome() {      /* single-file preview: put the home hero back while it is hidden */
      if (!live) return;
      live.parted.forEach(function (a) { a.cancel(); });
      if (BCE.heroReel) BCE.heroReel.resume();
    }
    function drop(z) {
      if (z && z.el.parentNode) z.el.parentNode.removeChild(z.el);
      zoomLive = null;
    }
    if (!hero || !photo || reduceMotion || !(live ? live.slug === slug : fresh)) {
      root.classList.remove('zoom-land');
      if (live) { drop(live.z); finishHome(); }
      return;
    }

    hero.classList.add('is-landing');
    var z = live ? live.z : makeLayer(note.src, note.w, note.h);
    var t0 = Date.now();
    Promise.all([decoded(z.img), decoded(photo)]).then(function () {
      /* Next frame: after the preview router's scroll reset and first layout. */
      requestAnimationFrame(function () {
        if (Date.now() - t0 > 2000 || !(z.nw || z.img.naturalWidth)) {   /* too slow to be seamless: just show the page */
          root.classList.remove('zoom-land'); hero.classList.remove('is-landing');
          drop(z); finishHome();
          return;
        }
        if (live) {
          z.frame.style.clipPath = ''; z.img.style.transform = '';
          if (z.cover) { z.cover.shade.remove(); z.cover.words.remove(); }
        }
        else document.body.appendChild(z.el);
        var full = placeFull(z);
        root.classList.remove('zoom-land');   /* the real layer now stands where the painted one was */
        land(z, hero, photo, full);
      });
    });

    /* Shutters: the frame moves down by `top` (its top edge is the band's
       top), the inner moves so its bottom edge is the band's bottom, and the
       picture takes back both moves on top of its own, so it travels in page
       space alone. Same curve and length for all three, so they stay locked. */
    function land(z, hero, photo, full) {
      var T = 900, vh = z.vh;
      var band = hero.getBoundingClientRect();
      var top = Math.max(0, band.top), bottom = Math.min(vh, band.bottom);
      var end = coverRect(z.nw, z.nh, photo.getBoundingClientRect(), .5, 0);
      var opts = { duration: T, easing: ZOOM_EASE, fill: 'forwards' };
      function y(v) { return 'translate3d(0,' + v.toFixed(2) + 'px,0)'; }
      z.frame.animate([{ transform: y(0) }, { transform: y(top) }], opts);
      z.inner.animate([{ transform: y(0) }, { transform: y(bottom - vh - top) }], opts);
      z.img.animate([{ transform: 'translate(0px,0px) scale(1)' },
                     { transform: 'translate(' + (end.left - full.left).toFixed(2) + 'px,' +
                                  (end.top - full.top - (bottom - vh)).toFixed(2) + 'px) ' +
                                  'scale(' + (end.width / full.width).toFixed(5) + ')' }], opts);
      var fade = z.el.animate([{ opacity: 1 }, { opacity: 0 }],
                              { duration: 420, delay: T * .55, easing: 'ease', fill: 'forwards' });
      setTimeout(function () { hero.classList.remove('is-landing'); }, T * .55);
      fade.onfinish = function () { drop(z); finishHome(); };
    }
  };

  /* ---- "Trusted by Singapore Builders" strip -------------------------------
     Same constant-speed loop as the testimonials: the duration comes from the
     width of one set, so the names drift at ~32px/s on any screen. Reduced
     motion leaves it a still row that scrolls by hand (CSS). */
  function initTrusted() {
    var track = document.querySelector('.trusted__track');
    if (!track || reduceMotion) return;
    function set() {
      var half = track.scrollWidth / 2;
      if (half) track.style.setProperty('--trusted-duration', Math.max(16, half / 32).toFixed(1) + 's');
    }
    set();
    window.addEventListener('load', set);
    var t;
    window.addEventListener('resize', function () { window.clearTimeout(t); t = window.setTimeout(set, 200); });
  }

  /* ---- Testimonials strip (home, Figma 616:2590) --------------------------
     The card set is cloned once - hidden from assistive tech and the tab
     order - so the track can loop by sliding exactly one set's width. The
     speed is constant in px/s whatever the card count or screen width. The
     strip runs only while on screen. With reduced motion it stays a
     swipeable row. */
  var REVIEWS_PX_PER_S = 36;

  function initReviews() {
    var root = document.querySelector('[data-reviews]');
    var section = root && root.closest('.reviews');
    var set = root && root.querySelector('.reviews__set');
    if (!section || !set || !set.children.length || reduceMotion) return;

    var track = set.parentNode;
    var clone = set.cloneNode(true);
    clone.removeAttribute('data-render');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('inert', '');
    track.appendChild(clone);
    section.classList.add('is-marquee');

    function setDuration() {
      var seconds = Math.max(20, set.getBoundingClientRect().width / REVIEWS_PX_PER_S);
      track.style.setProperty('--reviews-duration', seconds.toFixed(1) + 's');
    }
    setDuration();
    var resizeTimer;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setDuration, 200);
    });

    var onScreen = false;
    function sync() { section.classList.toggle('is-running', onScreen); }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        sync();
      }).observe(root);
    } else {
      onScreen = true;
      sync();
    }
  }

  /* ---- Before / after slider (home) ----------------------------------------
     The same slider as the service pages' Recent Work (BCE.initBaSliders in
     components.js), scoped to the home section so a route change in the
     preview bundle never wires the service page's slider twice. */

  function initCompare() {
    var section = document.getElementById('our-work');
    if (section && BCE.initBaSliders) BCE.initBaSliders(section);
  }

  /* ---- Contact: live Google map ---------------------------------------------

     Two modes, picked by BCE.maps.apiKey (site.js):
     - Live (with a key, or ?map=js to preview without one): Google's Maps
       JavaScript API. The office pin and the location card ride on the map
       together; panning is limited so the pin can never leave the map, and
       the card stays beside the pin - left of it, or right when the left
       runs out of room - sliding up or down to stay inside, its pointer
       following the pin. Map / Satellite is Google's own map-type control,
       cut to those two.
     - Embed (no key): Google's keyless map, which carries Google's own layer
       switch. Its view is set with `ll` so Google's marker lands just right
       of the card, and our pin is laid over it. Every change reloads the
       frame, so the framing works in 20px steps and the frame is only
       rebuilt when that changes; the card takes up the remainder, so card,
       pointer and pin stay locked together.

     The pin and card follow Figma 908:1425: a 54px tile standing PIN_RISE
     above the office point (its foot 5px below it, which covers Google's
     marker in the embed); the card ends PIN_GAP short of the tile, its
     pointer TIP_Y down the card, level with the tile's middle. */
  var MAP_ZOOM = 17;
  var MAP_STEP = 20;
  var PIN_W = 54, PIN_RISE = 49, PIN_GAP = 34, TIP_Y = 261.5;
  var PIN_MID = PIN_RISE - PIN_W / 2;   /* the tile's middle, above the point */

  function initGoogleMap() {
    var box = document.querySelector('[data-gmap]');
    var C = BCE.company || {};
    if (!box || !C.geo || !C.mapsQuery) return;
    var key = (BCE.maps && BCE.maps.apiKey) || '';
    var preview = /(^|[?&])map=js(&|$)/.test(window.location.search.slice(1) + '&' + (BCE.routeQuery || ''));
    if (!key && !preview) { framedEmbed(box, C); return; }

    /* Load the API once; if it can't load (offline, bad key), keep the embed. */
    window.__bceMapsReady = function () { liveMap(box, C); };
    var s = document.createElement('script');
    s.src = 'https://maps.googleapis.com/maps/api/js?v=weekly&callback=__bceMapsReady' +
            (key ? '&key=' + encodeURIComponent(key) : '');
    s.async = true;
    s.onerror = function () { framedEmbed(box, C); };
    document.head.appendChild(s);
    framedEmbed(box, C);   /* shown until the live map replaces it */
  }

  function framedEmbed(box, C) {
    var frame = box.querySelector('.mapview__frame');
    if (!frame || frame.__framed) return;
    frame.__framed = true;
    var mapview = box.parentNode;
    var card = mapview.querySelector('.mapview__card');
    var pin = box.querySelector('.mapview__pin');
    var degPerPx = 360 / (256 * Math.pow(2, MAP_ZOOM));
    var current = '';

    function floats() { return card && getComputedStyle(card).position === 'absolute'; }

    /* Layout offsets, not rects: the map scales in on reveal, and a
       transform must not skew the framing. All in the box's own pixels.
       The office goes beside the card's pointer while the card sits on the
       map, otherwise to the middle. */
    function target(w, h) {
      if (floats()) {
        return { x: card.offsetLeft - box.offsetLeft + card.offsetWidth + PIN_GAP + PIN_W / 2,
                 y: card.offsetTop - box.offsetTop + TIP_Y + PIN_MID };
      }
      return { x: w / 2, y: h / 2 + PIN_MID };
    }
    function show() {
      if (!frame.isConnected) return;
      var w = box.clientWidth, h = box.clientHeight;
      if (!w) return;
      var t = target(w, h);
      var cx = frame.offsetLeft + frame.offsetWidth / 2, cy = frame.offsetTop + frame.offsetHeight / 2;
      var snap = function (v) { return Math.round(v / MAP_STEP) * MAP_STEP; };
      var dx = snap(t.x - cx), dy = snap(t.y - cy);
      /* Where the office really lands; the pin goes there and the card
         takes up the snapping remainder. */
      var ox = cx + dx, oy = cy + dy;
      if (pin) pin.style.translate = (ox - PIN_W / 2) + 'px ' + (oy - PIN_RISE) + 'px';
      if (card) card.style.translate = floats() ? (ox - t.x) + 'px ' + (oy - t.y) + 'px' : '';
      mapview.classList.add('is-pinned');

      var next = 'https://maps.google.com/maps?q=' + encodeURIComponent(C.mapsQuery) +
                 '&ll=' + (C.geo.lat + dy * degPerPx).toFixed(6) + ',' + (C.geo.lng - dx * degPerPx).toFixed(6) +
                 '&t=m&z=' + MAP_ZOOM + '&output=embed';
      if (next === current) return;
      current = next;
      frame.src = next;
      /* A fresh frame is back on the office, so our pin is right again. */
      mapview.classList.remove('is-exploring');
      if (document.activeElement === frame) frame.blur();
    }

    /* Clicking or dragging in the map moves focus into the frame (the page
       sees a blur). Google's view may now wander off the office, where our
       pin can't follow; it steps aside and Google's marker carries on. */
    window.addEventListener('blur', function () {
      window.setTimeout(function () {
        if (frame.isConnected && document.activeElement === frame) mapview.classList.add('is-exploring');
      }, 0);
    });

    if ('ResizeObserver' in window) {
      var timer;
      new ResizeObserver(function () {
        window.clearTimeout(timer);
        timer = window.setTimeout(show, 150);
      }).observe(box);
    }
    show();
  }

  function liveMap(box, C) {
    var g = window.google && window.google.maps;
    if (!g) return;
    var mapview = box.parentNode;
    var card = mapview.querySelector('.mapview__card');
    var EDGE = 16;
    var phone = window.matchMedia('(max-width: 767px)');
    var office = new g.LatLng(C.geo.lat, C.geo.lng);

    /* The embed's pieces: its frame and laid-over pin go; the tint stays and
       moves into Google's lowest pane (below). */
    var frame = box.querySelector('.mapview__frame');
    if (frame) frame.remove();
    var embedPin = box.querySelector('.mapview__pin');
    if (embedPin) embedPin.remove();
    mapview.classList.remove('is-pinned', 'is-exploring');
    if (card) card.style.translate = '';
    var tint = box.querySelector('.mapview__tint');
    var canvas = document.createElement('div');
    canvas.className = 'mapview__canvas';
    box.appendChild(canvas);

    var map = new g.Map(canvas, {
      center: office,
      zoom: MAP_ZOOM,
      mapTypeId: 'roadmap',
      disableDefaultUI: true,
      mapTypeControl: true,
      mapTypeControlOptions: {
        style: g.MapTypeControlStyle.HORIZONTAL_BAR,
        position: g.ControlPosition.TOP_RIGHT,
        mapTypeIds: ['roadmap', 'satellite']
      },
      zoomControl: true,
      zoomControlOptions: { position: g.ControlPosition.RIGHT_BOTTOM },
      fullscreenControl: true,
      fullscreenControlOptions: { position: g.ControlPosition.RIGHT_BOTTOM },
      gestureHandling: 'cooperative',   /* page scroll stays page scroll */
      clickableIcons: false
    });

    /* The pin and (on larger screens) the card, anchored to the office. The
       tint sits in mapPane - above the tiles, under the pin and card - and
       is stretched over three map-widths each way, so a drag (when it is
       clear anyway) never shows its edge. */
    var mark = document.createElement('div');
    mark.className = 'mapmark';
    mark.innerHTML = '<span class="mapmark__pin" aria-hidden="true"><img src="images/icons/building-white.svg" alt="" width="32" height="32"></span>';
    var overlay = new g.OverlayView();
    overlay.onAdd = function () {
      var panes = this.getPanes();
      panes.floatPane.appendChild(mark);
      if (tint) { tint.classList.add('is-pane'); panes.mapPane.appendChild(tint); }
      layout();
    };
    overlay.onRemove = function () { mark.remove(); };
    overlay.draw = function () {
      var proj = this.getProjection();
      var p = proj.fromLatLngToDivPixel(office);
      mark.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
      if (tint) {
        var o = proj.fromContainerPixelToDivPixel(new g.Point(0, 0));
        var w = box.clientWidth, h = box.clientHeight;
        tint.style.left = (o.x - w) + 'px'; tint.style.top = (o.y - h) + 'px';
        tint.style.width = 3 * w + 'px'; tint.style.height = 3 * h + 'px';
      }
      placeCard();
    };
    overlay.setMap(map);

    var side = '', sideTimer = 0;
    function floating() { return card && card.classList.contains('is-floating'); }

    /* Card beside the pin, inside the map: left of the pin when it fits,
       otherwise right; its pointer level with the pin where it can be,
       the card sliding to stay inside the map and the pointer following. */
    function placeCard() {
      var proj = overlay.getProjection();
      if (!floating() || !proj) return;
      var c = proj.fromLatLngToContainerPixel(office);
      var w = box.clientWidth, h = box.clientHeight;
      var cw = card.offsetWidth, ch = card.offsetHeight;
      var reach = PIN_W / 2 + PIN_GAP;
      var next = c.x - reach - cw >= EDGE ? 'left'
               : c.x + reach + cw <= w - EDGE ? 'right'
               : (c.x > w / 2 ? 'left' : 'right');
      if (side && next !== side) {
        card.classList.add('is-moving');
        window.clearTimeout(sideTimer);
        sideTimer = window.setTimeout(function () { card.classList.remove('is-moving'); }, 340);
      }
      side = next;
      card.classList.toggle('is-right', side === 'right');
      var x = side === 'left' ? -(reach + cw) : reach;
      var mid = c.y - PIN_MID;
      var top = Math.min(Math.max(mid - TIP_Y, EDGE), Math.max(EDGE, h - EDGE - ch));
      card.style.setProperty('--tip-y', Math.round(Math.min(Math.max(mid - top, 30), ch - 30)) + 'px');
      card.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(top - c.y) + 'px)';
    }

    /* Pan limit: the viewport may only move while the whole pin stays EDGE
       inside it. Google's restriction keeps the viewport within a box, so
       that box is the pin's own box grown by the viewport, worked out in
       world pixels at the current zoom - hence again after every zoom. */
    function restrict() {
      var proj = map.getProjection();
      if (!proj) return;
      var scale = Math.pow(2, map.getZoom());
      var wp = proj.fromLatLngToPoint(office);
      var px = wp.x * scale, py = wp.y * scale;
      var w = box.clientWidth, h = box.clientHeight;
      var drop = PIN_W - PIN_RISE;   /* the tile's foot below the point */
      var west = px + PIN_W / 2 + EDGE - w, east = px - PIN_W / 2 - EDGE + w;
      var north = py + drop + EDGE - h, south = py - PIN_RISE - EDGE + h;
      if (west >= east || north >= south) { map.setOptions({ restriction: null }); return; }
      var nw = proj.fromPointToLatLng(new g.Point(west / scale, north / scale));
      var se = proj.fromPointToLatLng(new g.Point(east / scale, south / scale));
      map.setOptions({ restriction: {
        latLngBounds: { north: nw.lat(), south: se.lat(), west: nw.lng(), east: se.lng() },
        strictBounds: false
      } });
    }

    /* Open with the pin and card centred together. */
    function frameOffice() {
      var proj = map.getProjection();
      if (!proj) return;
      var scale = Math.pow(2, map.getZoom());
      var wp = proj.fromLatLngToPoint(office);
      var dx = floating() ? -(PIN_GAP + card.offsetWidth) / 2 : 0;
      map.setCenter(proj.fromPointToLatLng(new g.Point(wp.x + dx / scale, wp.y - PIN_MID / scale)));
    }

    /* The card rides on the pin only where it can always fit beside it: at
       most half the map, less the pin, gap and edge, so whichever half the
       pin is in, the other side has room. Narrower than MIN_FLOAT_W - or
       taller than the map - and it sits under the map instead, as on phones. */
    var MIN_FLOAT_W = 320, guarded = false;
    function below() {
      card.classList.remove('is-floating', 'is-moving', 'is-right');
      card.classList.add('is-below');
      card.style.width = card.style.transform = '';
      card.style.removeProperty('--tip-y');
      if (card.parentNode !== mapview) mapview.appendChild(card);
    }
    function layout() {
      if (!card || !mark.isConnected) return;
      /* Measured in its own place, never inside the pin's layer. */
      if (card.parentNode !== mapview) mapview.appendChild(card);
      card.classList.remove('is-floating', 'is-below', 'is-right');
      card.style.width = '';
      var fit = phone.matches ? 0
              : Math.min(card.offsetWidth, box.clientWidth / 2 - (PIN_W / 2 + PIN_GAP + EDGE));
      if (fit >= MIN_FLOAT_W) {
        mark.appendChild(card);
        if (!guarded) { g.OverlayView.preventMapHitsAndGesturesFrom(card); guarded = true; }
        card.style.width = Math.floor(fit) + 'px';
        card.classList.add('is-floating');
        if (card.offsetHeight > box.clientHeight - 2 * EDGE) below();
      } else {
        below();
      }
      side = '';
      restrict();
      frameOffice();
      placeCard();
    }

    var raf = 0;
    map.addListener('bounds_changed', function () {
      if (!raf) raf = window.requestAnimationFrame(function () { raf = 0; placeCard(); });
    });
    map.addListener('zoom_changed', restrict);
    g.event.addListenerOnce(map, 'projection_changed', layout);
    if (phone.addEventListener) phone.addEventListener('change', layout);
    if ('ResizeObserver' in window) {
      var t;
      new ResizeObserver(function () {
        window.clearTimeout(t);
        t = window.setTimeout(layout, 120);
      }).observe(box);
    }
  }

  /* ---- Contact: map tint ---------------------------------------------------
     The map is dimmed until the pointer is on it (CSS .mapview:hover). A
     pointer over the map's frame belongs to Google's page, and browsers
     don't all report that back as :hover here, so the page also follows the
     pointer itself: it notes where the pointer was when it slipped into the
     frame (pointerout with nowhere to go on this page) and lifts the tint
     while that spot is on the map, until the pointer comes back out. Focus
     in the map (a click or tap) clears it too, by :focus-within. */
  function initMapTint() {
    var mapview = document.querySelector('.mapview');
    var map = mapview && mapview.querySelector('.mapview__map');
    var section = mapview && mapview.closest('section');
    if (!map || !section || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    function over(x, y) {
      var r = map.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    }
    section.addEventListener('pointermove', function (e) {
      mapview.classList.toggle('is-hovered', over(e.clientX, e.clientY));
    }, { passive: true });
    section.addEventListener('pointerout', function (e) {
      if (!e.relatedTarget) mapview.classList.toggle('is-hovered', over(e.clientX, e.clientY));
      else if (!section.contains(e.relatedTarget)) mapview.classList.remove('is-hovered');
    });
  }

  /* ---- Get Directions -------------------------------------------------------

     Opens Google Maps directions to the office. When the visitor allows it,
     their position goes in as the start, so both ends arrive filled in; if
     they decline or it isn't available, Google Maps starts from its own idea
     of "your location" (the app does that by itself). The tab opens once the
     position is known, so a slow permission prompt can't leave an empty tab
     behind; if the browser then blocks the pop-up, it opens here instead. */
  function initDirections() {
    var C = BCE.company || {};
    if (!C.mapsQuery) return;
    var base = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(C.mapsQuery);

    document.querySelectorAll('[data-directions]').forEach(function (a) {
      a.href = base;
      a.addEventListener('click', function (e) {
        if (!navigator.geolocation || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (a.getAttribute('aria-busy') === 'true') return;
        a.setAttribute('aria-busy', 'true');

        var settled = false;
        function go(origin) {
          if (settled) return;
          settled = true;
          a.removeAttribute('aria-busy');
          var url = base + (origin ? '&origin=' + origin : '');
          var tab = window.open(url, '_blank');
          if (tab) tab.opener = null;
          else window.location.href = url;
        }
        navigator.geolocation.getCurrentPosition(
          function (p) { go(p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6)); },
          function () { go(''); },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
        );
        window.setTimeout(function () { go(''); }, 9000);
      });
    });
  }

  /* ---- Stat counters ----------------------------------------------------- */

  function initCounters() {
    var stats = document.querySelectorAll('[data-count]');
    if (!stats.length || !('IntersectionObserver' in window) || reduceMotion) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);

        var target = parseInt(el.getAttribute('data-count'), 10);
        var start = performance.now();
        (function step(now) {
          /* rAF stamps can predate `start`; clamp so the first frame never reads "-1+". */
          var t = Math.min(Math.max((now - start) / 1200, 0), 1);
          var eased = 1 - Math.pow(1 - t, 3);
          el.textContent = Math.round(target * eased) + '+';
          if (t < 1) requestAnimationFrame(step);
        })(start);
      });
    }, { threshold: 0.6 });

    stats.forEach(function (el) { io.observe(el); });
  }

  /* ---- Intro loader ------------------------------------------------------ */

  /* The curtain lives in the markup and animates entirely in CSS, so it works
     with scripting off. This only clears the dead node afterwards.

     Whether it runs at all is decided by the inline <head> script, which both
     reads AND writes the once-per-session flag. That has to happen in the
     head: writing it here, at DOMContentLoaded, meant a visitor who clicked
     through before this ran left the flag unset, and the next page replayed
     the whole curtain. Append ?intro=1 to any URL to force it. */

  var INTRO_MS = 4000;     /* keep in step with the CSS sequence above */

  function initIntro() {
    var intro = document.getElementById('intro');
    if (!intro) return;

    function drop() { if (intro.parentNode) intro.parentNode.removeChild(intro); }

    /* The head guard already hid it for this visit; just bin the dead node. */
    if (document.documentElement.classList.contains('intro-seen')) { drop(); return; }

    /* Start the page's own rise while the curtain is still fading, so the two
       overlap into one parallax hand-off rather than reading as two steps. */
    window.setTimeout(function () {
      document.documentElement.classList.add('intro-exit');
    }, INTRO_MS - 600);

    window.setTimeout(drop, INTRO_MS);
  }

  /* ---- Nav CTA colour ---------------------------------------------------- */

  /* "Get a Free Quote" is charcoal while the top of the page is on screen and brand
     blue once you scroll past it.

     The trigger is each page's FIRST section, not ".hero" specifically, so the
     behaviour is identical on all four pages. On Home and Services that first
     section happens to be the hero; on About and Contact it is their opening
     block, which previously had no trigger at all and left those pages stuck
     on blue. Every page's section is observed rather than just the current
     one, because the single-file bundle keeps all four pages in the DOM at
     once - the inactive ones are hidden, so they simply never intersect. */

  function initNavCta() {
    var tops = [];
    document.querySelectorAll('main').forEach(function (main) {
      var first = main.querySelector('section');
      if (first) tops.push(first);
    });
    if (!tops.length) return;

    if (!('IntersectionObserver' in window)) {
      document.body.classList.add('is-hero-view');
      return;
    }

    var onScreen = [];

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var at = onScreen.indexOf(entry.target);
        if (entry.isIntersecting && at < 0) { onScreen.push(entry.target); }
        else if (!entry.isIntersecting && at > -1) { onScreen.splice(at, 1); }
      });
      document.body.classList.toggle('is-hero-view', onScreen.length > 0);
    }, { threshold: 0 });

    tops.forEach(function (section) { io.observe(section); });
  }

  /* ---- How it works timeline (home + service pages) ----------------------

     Scroll-linked: a reading line sits 55% down the screen, and every step
     whose square has passed it is "done" (square filled) while the last of
     those is "current" (title lit orange). The rail's orange fill runs from
     the first square down to the reading line, stopping at the last square.
     It is driven straight from scroll position each frame, transform only,
     so it tracks the page rather than playing back a timed animation. With
     reduced motion the same states apply; only the colour fades are cut. */
  function initSteps() {
    document.querySelectorAll('[data-steps]').forEach(function (track) {
      var fill = track.querySelector('.steps__fill');
      var rail = track.querySelector('.steps__rail');
      if (!fill || !rail) return;
      var raf = 0;

      function update() {
        raf = 0;
        var items = track.querySelectorAll('.steps__item');
        if (!items.length) return;
        var line = window.innerHeight * .55;
        var r = rail.getBoundingClientRect();
        var current = 0;
        items.forEach(function (item, i) {
          var d = item.querySelector('.steps__dot').getBoundingClientRect();
          var reached = i === 0 || d.top + d.height / 2 <= line;
          if (reached) current = i;
          item.classList.toggle('is-done', reached);
        });
        items.forEach(function (item, i) { item.classList.toggle('is-current', i === current); });

        var last = items[items.length - 1].querySelector('.steps__dot').getBoundingClientRect();
        var end = last.top + last.height / 2 - r.top;
        var reach = Math.max(0, Math.min(line - r.top, end));
        fill.style.transform = 'scaleY(' + (r.height ? reach / r.height : 0).toFixed(4) + ')';
      }

      function onScroll() { if (!raf) raf = requestAnimationFrame(update); }

      /* Only listen while the timeline is near the screen. */
      if ('IntersectionObserver' in window) {
        var listening = false;
        new IntersectionObserver(function (entries) {
          var near = entries[0].isIntersecting;
          if (near === listening) return;
          listening = near;
          if (near) { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
          else window.removeEventListener('scroll', onScroll);
        }, { rootMargin: '25% 0px' }).observe(track);
      } else {
        window.addEventListener('scroll', onScroll, { passive: true });
      }
      window.addEventListener('resize', onScroll);
      update();
    });
  }

  /* ---- Recent work entrance (service pages, Figma 599:1511) ---------------
     .is-in plays the section's entrance (sections.css). It is set once a
     fifth of the section is on screen and cleared only when none of it is,
     so the entrance replays on every visit but never resets in view. */
  function initWorkReveal() {
    var section = document.querySelector('[data-work-reveal]');
    if (!section || !revealSupported()) return;
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      if (e.intersectionRatio >= .2) section.classList.add('is-in');
      else if (!e.isIntersecting) section.classList.remove('is-in');
    }, { threshold: [0, .2] }).observe(section);
  }

  /* ---- Orange banner (home, about) ---------------------------------------
     Two parts, both off with reduced motion (the banner then stands still
     over the drawn grid):
     - the entrance: .is-in on the section plays it (sections.css).
     - the floor: the perspective grid, drawn on a canvas so it is alive. Its
       rows roll slowly toward the viewer and speed up with the page's scroll;
       pulses of light run down its lines; a soft light follows the mouse or
       the finger and leans the grid toward it; a click or tap sends a ring of
       light out across it. Left alone, the light wanders by itself.
     The couple drift a little against the page's scroll and the pointer.
     Nothing runs while the banner is off screen. */
  function initCtaBanner() {
    if (!revealSupported()) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-cta-banner]'), function (section) {
      var floor = ctaFloor(section);
      new IntersectionObserver(function (entries) {
        var e = entries[0];
        if (e.intersectionRatio >= .25 && !section.classList.contains('is-in')) {
          section.classList.add('is-in');
          if (floor) floor.surge();
        } else if (!e.isIntersecting) {
          section.classList.remove('is-in');
        }
        if (floor) floor.run(e.isIntersecting);
      }, { threshold: [0, .25] }).observe(section);
    });
  }

  /* The grid's geometry is the design's (images/misc/perspective-grid.svg):
     15 lines fan out from a horizon 175px above the banner, and row n of 34
     sits at (n / 34) ^ 7.89 of the way down, which is how the floor recedes. */
  var CTA_FEET = [0, 89.5, 182.93, 285.32, 404.4, 554.49, 767.33, 1133.36];
  var CTA_HEAD = 26.07;      /* gap between lines at the horizon */
  var CTA_TALL = 365.5;
  var CTA_SKY  = 175;        /* horizon to the banner's top, in px */
  var CTA_POW  = 7.89;

  function ctaFloor(section) {
    var panel = section.querySelector('.cta-banner__inner');
    var photo = section.querySelector('.cta-banner__photo');
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!panel || !ctx) return null;
    canvas.className = 'cta-banner__floor';
    canvas.setAttribute('aria-hidden', 'true');
    panel.insertBefore(canvas, panel.firstChild);
    section.classList.add('has-floor');

    var w = 0, h = 0, k = 1;             /* size in px, and px per grid unit */
    var running = false, frameId = 0, last = 0, clock = 0;
    var roll = 0, push = 0, lastY = window.scrollY;
    var lean = 0, driftX = 0, driftY = 0;
    var light = { x: 0, y: 0, on: 0 };
    var hand = null;                     /* where the mouse or finger is */
    var rings = [], pulses = [], nextPulse = 600;

    function measure() {
      w = panel.clientWidth;
      h = panel.clientHeight;
      if (!w || !h) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      k = (h + CTA_SKY) / CTA_TALL;
      if (!light.x) { light.x = w * .7; light.y = h * .5; }
    }

    function rowY(n) { return Math.pow(n / 34, CTA_POW) * CTA_TALL * k - CTA_SKY; }

    /* x of line i (-7..7, 0 in the middle) at a given y. The lean moves the
       horizon only; the near edge of the floor stays put. */
    function lineX(i, y) {
      var f = (y + CTA_SKY) / (CTA_TALL * k);
      var head = i * CTA_HEAD + lean;
      var foot = (i < 0 ? -1 : 1) * CTA_FEET[Math.abs(i)];
      return w / 2 + (head + (foot - head) * f) * k;
    }

    function drawGrid(stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }

    function tracePath() {
      ctx.beginPath();
      for (var i = -7; i <= 7; i++) {
        ctx.moveTo(lineX(i, 0), 0);
        ctx.lineTo(lineX(i, h), h);
      }
      for (var n = 34 + roll; n > 25; n--) {
        var y = rowY(n);
        if (y < 0) break;
        if (y > h) continue;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
    }

    function glow(x, y, r, a) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      return g;
    }

    function drawPulse(p) {
      var y1 = rowY(p.n);
      var y0 = rowY(p.n - .55);
      if (y1 < -20) return;
      var x1 = lineX(p.line, y1), x0 = lineX(p.line, y0);
      var g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,.65)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    function addPulse(line, wait) { pulses.push({ line: line, n: 28.4, wait: wait || 0 }); }

    function draw() {
      var i;
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);

      ctx.lineWidth = .8;
      tracePath();
      drawGrid('rgba(255,255,255,.075)');
      drawGrid(glow(light.x, light.y, Math.max(200, w * .22), .3 * light.on));

      for (i = 0; i < rings.length; i++) {
        var t = rings[i].age / 1100;
        var reach = Math.max(w, 560) * .75;
        var r = reach * (1 - Math.pow(1 - t, 3));
        var ring = ctx.createRadialGradient(rings[i].x, rings[i].y, Math.max(0, r - 130), rings[i].x, rings[i].y, r + 1);
        ring.addColorStop(0, 'rgba(255,255,255,0)');
        ring.addColorStop(.75, 'rgba(255,255,255,' + (.6 * (1 - t)) + ')');
        ring.addColorStop(1, 'rgba(255,255,255,0)');
        drawGrid(ring);
        /* A trace of it on the orange too, so a tap between lines shows. */
        ctx.globalAlpha = .14;
        ctx.fillStyle = ring;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      for (i = 0; i < pulses.length; i++) if (pulses[i].wait <= 0) drawPulse(pulses[i]);

      /* Solid for the first rows, then fading out to the foot (as drawn). */
      ctx.globalCompositeOperation = 'destination-in';
      var fade = ctx.createLinearGradient(0, Math.max(0, .619 * (h + CTA_SKY) - CTA_SKY), 0, h);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = glow(light.x, light.y, Math.max(240, w * .28), .09 * light.on);
      ctx.fillRect(0, 0, w, h);
    }

    function frame(now) {
      frameId = running ? requestAnimationFrame(frame) : 0;
      if (!w) return;
      var dt = Math.min(48, now - (last || now));
      last = now;
      clock += dt;
      var box = panel.getBoundingClientRect();
      var ease = 1 - Math.exp(-dt / 140);
      var i;

      /* Rows: a slow roll, pushed along by the page's scroll. */
      push += (window.scrollY - lastY) * .00002;
      lastY = window.scrollY;
      push = Math.max(-.004, Math.min(.004, push)) * Math.exp(-dt / 320);
      roll = (roll + dt * (.00016 + push)) % 1;
      if (roll < 0) roll += 1;

      /* Light: to the hand, or wandering when there is none. */
      var tx = hand ? hand.x : w * (.5 + .38 * Math.sin(clock * .00042));
      var ty = hand ? hand.y : h * (.45 + .3 * Math.sin(clock * .00063 + 1));
      var pace = hand ? ease : ease * .25;
      light.x += (tx - light.x) * pace;
      light.y += (ty - light.y) * pace;
      light.on += ((hand ? 1 : .55) - light.on) * ease;

      /* Depth: the horizon leans to the hand, the couple drift the other way. */
      var nx = hand ? hand.x / w - .5 : 0;
      var ny = hand ? hand.y / h - .5 : 0;
      var pass = (box.top + h / 2 - window.innerHeight / 2) / window.innerHeight;
      pass = Math.max(-1, Math.min(1, pass));
      lean += (nx * 70 + pass * 24 - lean) * ease * .6;
      driftX += (nx * -22 - driftX) * ease * .6;
      driftY += (ny * -10 + pass * 30 - driftY) * ease * .6;
      if (photo) photo.style.translate = driftX.toFixed(2) + 'px ' + driftY.toFixed(2) + 'px';

      rings = rings.filter(function (r) { r.age += dt; return r.age < 1100; });
      pulses = pulses.filter(function (p) {
        if (p.wait > 0) { p.wait -= dt; return true; }
        p.n += dt * .0026;
        return p.n < 35;
      });
      nextPulse -= dt;
      if (nextPulse <= 0) {
        addPulse(Math.floor(Math.random() * 11) - 5);
        nextPulse = 700 + Math.random() * 700;
      }

      draw();
    }

    function place(x, y) {
      var box = panel.getBoundingClientRect();
      hand = { x: x - box.left, y: y - box.top };
    }
    function letGo() { hand = null; }

    panel.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'touch') place(e.clientX, e.clientY);
    });
    panel.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch') letGo();
    });
    /* Touch events, not pointer ones: they keep coming while a finger that
       landed on the banner scrolls the page. */
    function track(e) { var f = e.touches[0]; if (f) place(f.clientX, f.clientY); }
    panel.addEventListener('touchstart', track, { passive: true });
    panel.addEventListener('touchmove', track, { passive: true });
    panel.addEventListener('touchend', letGo, { passive: true });
    panel.addEventListener('touchcancel', letGo, { passive: true });
    panel.addEventListener('click', function (e) {
      if (!e.detail) return;             /* a keyboard press has no place */
      var box = panel.getBoundingClientRect();
      rings.push({ x: e.clientX - box.left, y: e.clientY - box.top, age: 0 });
    });

    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(panel);
    else window.addEventListener('resize', measure);
    measure();

    return {
      run: function (on) {
        if (on === running) return;
        running = on;
        if (!on) { letGo(); return; }
        last = 0;
        lastY = window.scrollY;
        if (!frameId) frameId = requestAnimationFrame(frame);
      },
      /* As the banner opens: light runs down every line, middle first. */
      surge: function () {
        for (var i = -6; i <= 6; i++) addPulse(i, 420 + Math.abs(i) * 80);
        nextPulse = 2200;
      }
    };
  }

  /* ---- Service page: sub-service groups ----------------------------------

     The two pills sit in a sticky bar (CSS), so they hold under the navbar
     while the lists scroll. This keeps them in step with the page: the
     group whose list has reached the bar is the active pill - blue for
     homes, teal for commercial. A pill click glides to its list's first row. */
  function initSubsvc() {
    var bar = document.querySelector('[data-subsvc-bar]');
    if (!bar) return;
    var section = bar.closest('.subsvc');
    var nav = document.querySelector('.navbar');
    var tabs = bar.querySelectorAll('[data-subsvc-tab]');
    var active = null, raf = 0;

    function groups() { return section.querySelectorAll('[data-subsvc-group]:not([hidden])'); }

    function setActive(name) {
      if (name === active) return;
      active = name;
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-subsvc-tab') === name;
        t.classList.toggle('is-active', on);
        if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
    }

    function navBottom() { return nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0; }

    /* Positions are read from a plain marker just above the bar, never from
       the sticky bar itself: mid-scroll, a sticky box's rect can lag a frame
       behind the page, which left the pinned state stale. */
    var mark = document.createElement('span');
    mark.setAttribute('aria-hidden', 'true');
    mark.style.cssText = 'display:block;height:0;visibility:hidden';
    bar.parentNode.insertBefore(mark, bar);

    function update() {
      raf = 0;
      var top = navBottom();
      var barH = bar.offsetHeight;
      var margin = parseFloat(getComputedStyle(bar).marginTop) || 0;
      var natural = mark.getBoundingClientRect().top + margin;   /* where the bar sits unpinned */

      /* A group counts as reached once its top is within 24px of the bar. */
      var line = Math.max(natural, top) + barH + 24, name = null;
      groups().forEach(function (g, i) {
        if (i === 0 || g.getBoundingClientRect().top <= line) name = g.getAttribute('data-subsvc-group');
      });
      if (name) setActive(name);
    }

    function onScroll() { if (!raf) raf = requestAnimationFrame(update); }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function (e) {
        var g = section.querySelector('[data-subsvc-group="' + tab.getAttribute('data-subsvc-tab') + '"]');
        if (!g) return;
        e.preventDefault();
        setActive(tab.getAttribute('data-subsvc-tab'));
        /* Land the first row just under the pinned bar. */
        var top = window.scrollY + g.getBoundingClientRect().top - navBottom() - bar.offsetHeight - 4;
        window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onScroll);
    window.addEventListener('resize', onScroll);
    BCE.refreshSubsvc = function () { active = null; update(); };
    update();

    /* Touch has no hover, so a finger on a row shows the hover state (36px
       name, filled arrow) while it is down. It holds a beat after a quick tap
       so the press still reads; a scroll gesture cancels it at once. */
    var pressed = null, releaseTimer = 0;
    function release(delay) {
      var row = pressed;
      pressed = null;
      window.clearTimeout(releaseTimer);
      if (row) releaseTimer = window.setTimeout(function () { row.classList.remove('is-pressed'); }, delay);
    }
    section.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return;
      var row = e.target.closest('.subsvc__row');
      if (!row) return;
      window.clearTimeout(releaseTimer);
      section.querySelectorAll('.subsvc__row.is-pressed').forEach(function (r) {
        if (r !== row) r.classList.remove('is-pressed');
      });
      pressed = row;
      row.classList.add('is-pressed');
    }, { passive: true });
    section.addEventListener('pointerup', function () { release(240); });
    section.addEventListener('pointercancel', function () { release(0); });
  }

  /* ---- Company details written once, read everywhere ---------------------
     [data-company="address|phone|..."] text and [data-company-href] links come
     from BCE.company, so the contact page cannot drift from site.js. */
  function initCompanyFields() {
    var C = BCE.company || {};
    document.querySelectorAll('[data-company]').forEach(function (el) {
      var v = C[el.getAttribute('data-company')];
      if (v) el.textContent = v;
    });
    document.querySelectorAll('[data-company-href]').forEach(function (el) {
      var v = C[el.getAttribute('data-company-href')];
      if (v) el.setAttribute('href', v);
    });
  }

  /* ---- Search engines ----------------------------------------------------
     Two things Google reads from a page once it has run the scripts:

     The canonical address - the one URL Google should list for this page,
     so index.html and "/", or contact.html?service=aircon and contact.html,
     count as one page rather than copies. A service page keeps its ?s=,
     because each trade is its own page.

     Structured data - the business written out as facts (name, address,
     phone, area served) for Google's business panel and Maps, and a
     breadcrumb trail ("Home > Aircon") on the pages below the home page.
     All of it comes from site.js, so it cannot drift from what the page says.

     Built from the address the site is served from, so it needs no domain
     written in. Skipped when the page is opened from disk and in the
     single-file preview, whose file name is none of the pages below. */
  function initSeo() {
    if (!/^https?:$/.test(location.protocol)) return;
    var file = location.pathname.split('/').pop() || 'index.html';
    var pages = ['index.html', 'about.html', 'contact.html', 'service.html', 'privacy.html', 'terms.html'];
    if (pages.indexOf(file) < 0) return;

    var C = BCE.company || {};
    var base = location.origin + location.pathname.replace(/[^\/]*$/, '');
    var service = file === 'service.html' ? BCE.pageService : null;
    var canonical = file === 'index.html' ? base
      : base + file + (service ? '?s=' + encodeURIComponent(service.slug) : '');

    var link = document.querySelector('link[rel="canonical"]') || document.createElement('link');
    link.rel = 'canonical';
    link.href = canonical;
    if (!link.parentNode) document.head.appendChild(link);
    var ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonical);

    var business = {
      '@type': 'GeneralContractor',
      '@id': base + '#business',
      name: 'Bala Construction & Engineering',
      legalName: C.name,
      alternateName: C.shortName,
      url: base,
      logo: base + 'images/brand/favicon-180.png',
      image: base + 'images/services/hero/renovation.webp',
      telephone: C.phone,
      email: C.email,
      address: {
        '@type': 'PostalAddress',
        streetAddress: C.street,
        addressLocality: 'Singapore',
        postalCode: C.postal,
        addressCountry: 'SG'
      },
      areaServed: { '@type': 'Country', name: 'Singapore' },
      identifier: { '@type': 'PropertyValue', propertyID: 'UEN', value: C.uen }
    };
    if (C.geo) business.geo = { '@type': 'GeoCoordinates', latitude: C.geo.lat, longitude: C.geo.lng };
    business.hasOfferCatalog = {
      '@type': 'OfferCatalog',
      name: 'Building services',
      itemListElement: (BCE.services || []).map(function (s) {
        return { '@type': 'Offer', itemOffered: {
          '@type': 'Service', name: s.title, url: base + 'service.html?s=' + s.slug } };
      })
    };

    var label = { 'about.html': 'About Us', 'contact.html': 'Contact Us',
                  'privacy.html': 'Privacy Policy', 'terms.html': 'Terms of Use' };
    var graph = [];
    if (file === 'index.html') {
      graph.push(business, {
        '@type': 'WebSite', '@id': base + '#website', url: base,
        name: 'Bala Construction & Engineering', alternateName: C.shortName,
        publisher: { '@id': base + '#business' }
      });
    } else if (file === 'contact.html') {
      graph.push(business);
    }
    if (service) {
      graph.push({
        '@type': 'Service',
        name: service.title + ' services',
        serviceType: service.title,
        description: service.seoDesc || service.heroLead,
        url: canonical,
        areaServed: { '@type': 'Country', name: 'Singapore' },
        provider: { '@type': 'GeneralContractor', '@id': base + '#business', name: C.name, url: base, telephone: C.phone }
      });
    }
    if (file !== 'index.html') {
      graph.push({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: base },
          { '@type': 'ListItem', position: 2, name: service ? service.title : label[file], item: canonical }
        ]
      });
    }

    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    document.head.appendChild(script);
  }

  /* ---- Back to top ------------------------------------------------------ */

  function initToTop() {
    var btn = document.getElementById('to-top');
    if (!btn) return;
    var onScroll = function () { btn.classList.toggle('is-shown', window.scrollY > 640); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---- WhatsApp chat ------------------------------------------------------

     The float opens wa.me with an opening line typed in. On a service page
     that line names the service ("...about aircon services"), so BCE knows
     the topic before replying. Worked out at tap time, because the
     single-file preview changes page without reloading. */
  function initWhatsApp() {
    var link = document.querySelector('.wa-float');
    if (!link || !BCE.waLink) return;
    link.addEventListener('click', function () {
      var where = window.location.pathname + window.location.search + window.location.hash +
                  '&' + (BCE.routeQuery || '');
      var slug = /service(\.html)?\b/.test(where) && (where.match(/[?&]s=([\w-]+)/) || [])[1];
      var svc = slug && (BCE.services || []).filter(function (s) { return s.slug === slug; })[0];
      link.href = BCE.waLink(svc ? svc.title.toLowerCase() + ' services' : '');
    });
  }

  /* ---- Floats step aside for the forms ------------------------------------

     WhatsApp (bottom right) and back to top (bottom left) hover over the
     page, and on a phone they sat on top of the forms' answers: a tap on
     "Others" opened WhatsApp instead. While either one is over something to
     tap or type in inside a form, it fades out and lets taps through, and
     comes back once clear. Worked out at most once a frame. */
  function initFloatGuard() {
    var floats = document.querySelectorAll('.wa-float, .to-top');
    var CONTROLS = 'label.opt, label.qchip, button, textarea, a[href], .combo__control, ' +
                   'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])';
    var PAD = 8;
    var raf = 0;
    if (!floats.length) return;

    function frame() {
      raf = 0;
      var h = window.innerHeight;
      var rects = [];
      document.querySelectorAll('[data-enquiry-form], [data-quick-form]').forEach(function (form) {
        var f = form.getBoundingClientRect();
        if (!f.height || f.bottom < h - 160 || f.top > h) return;   /* not down where the floats are */
        form.querySelectorAll(CONTROLS).forEach(function (el) {
          if (el.closest('[inert]')) return;                        /* a step that is not on screen */
          var r = el.getBoundingClientRect();
          if (r.height) rects.push(r);
        });
      });
      floats.forEach(function (el) {
        /* From its resting place: back to top moves a little as it appears. */
        var cs = getComputedStyle(el);
        var b = h - parseFloat(cs.bottom), t = b - el.offsetHeight;
        var l = el.offsetLeft, r = l + el.offsetWidth;
        el.classList.toggle('is-aside', rects.some(function (c) {
          return c.left < r + PAD && c.right > l - PAD && c.top < b + PAD && c.bottom > t - PAD;
        }));
      });
    }
    function schedule() { if (!raf) raf = window.requestAnimationFrame(frame); }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('load', schedule);
    window.addEventListener('hashchange', function () { window.setTimeout(schedule, 60); });
    /* A new step, or a field's error line, moves what is underneath. */
    document.addEventListener('click', function () { schedule(); window.setTimeout(schedule, 450); });
    schedule();
  }

  /* ---- Service page: service badge ----------------------------------------

     Figma 734:1350. Top centre, naming the service being viewed: just under
     the navbar on desktop, and inside it on tablets and phones, where the
     bar's middle is empty and anywhere else would cover the text (the CSS
     places it). It is on screen whenever the hero is out of view and fades
     away as the hero comes back. Checked once per frame at most while
     scrolling, and on every view change in the single-file preview (where a
     hidden service view must never show it). */
  function initSectionBadge() {
    var root  = document.querySelector('[data-service-page]');
    var badge = root && root.querySelector('[data-svc-badge]');
    var hero  = root && root.querySelector('[data-svc-hero]');
    if (!badge || !hero) return;
    var label = badge.querySelector('.svc-badge__label');
    var nav   = document.querySelector('.navbar');
    var raf   = 0;

    function update() {
      raf = 0;
      var edge = nav ? nav.getBoundingClientRect().bottom : 0;
      var show = !!hero.offsetParent && hero.getBoundingClientRect().bottom <= edge;
      if (show) label.textContent = root.getAttribute('data-service-name') || '';
      badge.classList.toggle('is-shown', show);
    }
    function schedule() { if (!raf) raf = window.requestAnimationFrame(update); }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    update();
  }

  /* ---- Service hero: scroll-out -------------------------------------------

     As the hero slides up under the navbar its content lifts away in layers
     - the title fastest, then the lead, then Book Now - and fades, while the
     photo sinks at 30% of the scroll speed and eases in a touch, so the hero
     leaves like a deep scene rather than a flat block. Tied straight to the
     scroll position (scrolling back reverses it exactly), transform and
     opacity only, worked out at most once a frame. The layers move with the
     separate `translate` property and the fade sits on their wrapper, so
     nothing fights the entrance reveal's own transform and opacity.
     Reduced motion keeps the fade and drops the movement. */
  function initHeroExit() {
    var hero = document.querySelector('[data-svc-hero]');
    if (!hero) return;
    var inner  = hero.querySelector('.service-hero__inner');
    var photo  = hero.querySelector('.service-hero__photo');
    var nav    = document.querySelector('.navbar');
    var layers = [['.service-hero__title', 96], ['.service-hero__lead', 64], ['.service-hero__actions', 40]]
      .map(function (l) { return [hero.querySelector(l[0]), l[1]]; })
      .filter(function (l) { return l[0]; });
    var raf = 0, last = -1;

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function smooth(a, b, v) { var t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }

    function frame() {
      raf = 0;
      if (!hero.offsetParent) return;
      var r = hero.getBoundingClientRect();
      var edge = nav ? nav.getBoundingClientRect().bottom : 0;
      var p = Math.round(clamp((edge - r.top) / r.height) * 1000) / 1000;
      if (p === last) return;
      last = p;
      if (!p) {   /* at rest: hand everything back to the stylesheet */
        inner.style.opacity = '';
        if (photo) photo.style.transform = '';
        layers.forEach(function (l) { l[0].style.translate = ''; });
        return;
      }
      inner.style.opacity = (1 - smooth(.1, .7, p)).toFixed(3);
      if (reduceMotion) return;
      layers.forEach(function (l) { l[0].style.translate = '0 ' + (-l[1] * p).toFixed(1) + 'px'; });
      if (photo) photo.style.transform =
        'translateY(' + (r.height * .3 * p).toFixed(1) + 'px) scale(' + (1 + .06 * p).toFixed(4) + ')';
    }
    function schedule() { if (!raf) raf = window.requestAnimationFrame(frame); }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', function () { last = -1; schedule(); });
    frame();
  }

  /* ---- FAQ accordion (home) --------------------------------------------- */

  /* One answer open at a time: opening a question folds the other away in
     the same 300ms, so the list's total height barely changes while the
     stage around it is pinned. The motion itself is all CSS (sections.css). */
  function initFaq() {
    var list = document.querySelector('.faq__list');
    if (!list) return;

    function set(item, open) {
      item.classList.toggle('is-open', open);
      item.querySelector('.faq-item__q').setAttribute('aria-expanded', String(open));
    }

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.faq-item__q');
      if (!btn) return;
      var item = btn.closest('.faq-item');
      var open = !item.classList.contains('is-open');
      list.querySelectorAll('.faq-item.is-open').forEach(function (other) {
        if (other !== item) set(other, false);
      });
      set(item, open);
    });
  }

  /* ---- FAQ skyline scene (home) ------------------------------------------ */

  /* The stage pins for a short runway and the four drawings rise out of the
     ground line as you scroll - each over its own slice of the scroll and
     from its own depth, so the street assembles front-to-back (parallax)
     rather than lifting as one sheet. Where that ground line sits (bottom of
     the screen, or of the section) is CSS's job; see .faq__skyline.

     Scroll-linked, so it is driven from scroll rather than timed; the value
     is eased toward the scroll position each frame, which keeps wheel steps
     from reading as jumps. transform and opacity only, on the images
     themselves - nothing here triggers layout or paint per frame. */
  function initFaqScene() {
    var section = document.querySelector('.faq');
    if (!section || reduceMotion) return;
    var stage = section.querySelector('.faq__stage');
    var nav = document.querySelector('.navbar');

    /* [start, end] of each building's slice of progress, and how far below
       its resting place it starts. Larger drawings travel further. */
    var PLAN = { wide: [0, .8, 150], tall: [.16, .96, 190] };
    var parts = [].map.call(section.querySelectorAll('.faq__bld'), function (el) {
      var p = PLAN[(el.className.match(/faq__bld--(\w+)/) || [])[1]] || [0, 1, 120];
      return { el: el, from: p[0], to: p[1], rise: p[2] };
    });
    if (!stage || !parts.length) return;

    /* start/span are relative to the section's own top, and that top is read
       live: lazy images above the FAQ keep shifting it after load. */
    var start = 0, span = 1, target = 0, current = 0, raf = 0, last = 0;

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function apply(p) {
      parts.forEach(function (b) {
        var t = clamp((p - b.from) / (b.to - b.from));
        var e = 1 - Math.pow(1 - t, 3);          /* ease-out: quick lift, soft landing */
        b.el.style.transform = 'translate3d(0,' + ((1 - e) * b.rise).toFixed(1) + 'px,0)';
        b.el.style.opacity = (.5 * e).toFixed(3); /* .5 is the design's resting opacity */
      });
    }

    /* The stage always pins just under the navbar, so the questions hold
       still where they are being read. On a screen shorter than the stage the
       orange card waits below the fold until the runway ends - the skyline
       does not, because it rides the bottom of the screen.

       Progress runs from "section top 30% down the screen" to "pin ends", so
       the street starts going up as the section arrives, does most of its
       rising while the questions hold still, and is complete before they
       move on. Phones get a shorter runway. */
    var phone = window.matchMedia('(max-width: 767px)');

    function measure() {
      var vh = window.innerHeight;
      var top = nav ? nav.offsetHeight : 0;
      var pin = phone.matches
        ? Math.round(Math.min(Math.max(vh * .45, 260), 420))
        : Math.round(Math.min(Math.max(vh * .6, 320), 640));
      section.style.setProperty('--faq-pin', pin + 'px');
      section.style.setProperty('--faq-top', top + 'px');
      start = -vh * .3;                          /* scrolled past the section top by this much */
      span = Math.max(pin - top - start, 1);
    }

    function progress() { return clamp((-section.getBoundingClientRect().top - start) / span); }

    function frame(now) {
      raf = 0;
      /* Frame-rate independent ease toward the scroll position. */
      var k = 1 - Math.pow(1 - .16, Math.min((now - last) || 16.7, 64) / 16.7);
      last = now;
      current += (target - current) * k;
      if (Math.abs(target - current) < .0005) current = target;
      apply(current);
      if (current !== target) raf = requestAnimationFrame(frame);
    }

    function onScroll() {
      target = progress();
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }

    function remeasure() { measure(); onScroll(); }

    measure();
    target = current = progress();   /* no replay on reload */
    apply(current);
    section.classList.add('is-live');

    /* Only listen while the section is near the screen. */
    var listening = false;
    new IntersectionObserver(function (entries) {
      var near = entries[0].isIntersecting;
      if (near === listening) return;
      listening = near;
      if (near) { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
      else window.removeEventListener('scroll', onScroll);
    }, { rootMargin: '50% 0px' }).observe(section);

    window.addEventListener('resize', remeasure);
  }

  /* ---- Contact Us (home): pinned panel, the form scrolls inside -----------
     Figma 750:1234. When the screen is too short for the whole panel, the
     panel holds under the navbar and the right column (the stepped form,
     as tall as its current step; the ResizeObserver below follows it) scrolls
     up through it 1:1 with the page, so it reads as scrolling the form
     itself. The two details columns on the left (title + lead, then the
     contact lines and QR) move as one and stay where they are. When the form's end
     arrives the pin releases and the panel leaves with the page.

     On a screen too short to show even the details column whole, it holds
     for as long as it can and only moves over the last stretch, so its end
     arrives together with the form's and the title stays up the longest.

     If the panel already fits there is nothing to reveal, and holding the
     page still with nothing moving would only feel stuck, so it doesn't pin.
     Desktop only: below 1024 the columns stack and scroll normally. */
  function initReachScene() {
    var section = document.querySelector('.reach');
    if (!section || reduceMotion) return;
    var track = section.querySelector('.reach__track');
    var panel = section.querySelector('.reach__panel');
    var infos = section.querySelectorAll('.reach__col--info');
    var info  = infos[infos.length - 1];   /* the lower one: its end sets the run */
    var form  = section.querySelector('.reach__col--form');
    var nav   = document.querySelector('.navbar');
    if (!track || !panel || !info || !form) return;
    function moveInfo(v) { for (var i = 0; i < infos.length; i++) infos[i].style.transform = v; }

    var desktop = window.matchMedia('(min-width: 1024px)');
    var GAP = 24;       /* clear space above and below the pinned panel */
    var MIN_RUN = 40;   /* less travel than this is not worth a pin */
    var top = 0, run = 1, infoRun = 0, formRun = 0, pinned = false;

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    /* Whole device pixels keep the form's text crisp while it moves. */
    function px(v) { var d = window.devicePixelRatio || 1; return Math.round(v * d) / d; }
    /* Bottom of a column in the panel's resting layout (offsets ignore transforms). */
    function end(col) { return col.offsetTop + col.offsetHeight; }

    function apply() {
      if (!pinned) return;
      /* How far the page has scrolled since the panel pinned. */
      var s = clamp((top - track.getBoundingClientRect().top) / run) * run;
      form.style.transform = 'translate3d(0,' + px(-Math.min(s, formRun)) + 'px,0)';
      moveInfo('translate3d(0,' + px(-Math.max(0, s - (run - infoRun))) + 'px,0)');
    }

    function measure() {
      pinned = false;
      section.classList.remove('is-pinned');
      moveInfo(''); form.style.transform = '';
      if (!desktop.matches) return;

      top = (nav ? nav.offsetHeight : 0) + GAP;
      var h = window.innerHeight - top - GAP;
      /* Each column ends its travel 24px above the pinned panel's bottom. */
      formRun = Math.max(0, end(form) + GAP - h);
      infoRun = Math.max(0, end(info) + GAP - h);
      run = Math.max(formRun, infoRun);
      if (run < MIN_RUN) return;

      section.style.setProperty('--reach-top', top + 'px');
      section.style.setProperty('--reach-h', h + 'px');
      section.style.setProperty('--reach-run', run + 'px');
      section.classList.add('is-pinned');
      pinned = true;
      apply();
    }

    /* Keep what the visitor is working in inside the window: a field reached
       with Tab, or an open dropdown list. The form tracks the page 1:1 while
       pinned, so scrolling the page by the overshoot brings it into view. */
    var pending = 0;
    function keepInView() {
      pending = 0;
      if (!pinned) return;
      var list = form.querySelector('.combo.is-open .combo__panel');
      var el = list || (form.contains(document.activeElement) ? document.activeElement : null);
      if (!el) return;
      var r = el.getBoundingClientRect(), w = panel.getBoundingClientRect();
      var above = (w.top + GAP) - r.top;
      var below = Math.min(r.bottom - (w.bottom - GAP), -above);  /* never push its top out */
      var by = above > 0 ? -above : below > 0 ? below : 0;
      if (by) window.scrollBy({ top: by, behavior: list ? 'smooth' : 'instant' });
    }
    function check() { if (!pending) pending = requestAnimationFrame(keepInView); }
    ['focusin', 'click', 'keyup'].forEach(function (t) { form.addEventListener(t, check); });

    measure();

    var listening = false;
    new IntersectionObserver(function (entries) {
      var near = entries[0].isIntersecting;
      if (near === listening) return;
      listening = near;
      if (near) { window.addEventListener('scroll', apply, { passive: true }); apply(); }
      else window.removeEventListener('scroll', apply);
    }, { rootMargin: '50% 0px' }).observe(section);

    /* Error messages, chips in the multi-select and late web fonts all
       change the columns' height, and with it how far they travel. */
    var queued = 0;
    function remeasure() {
      if (queued) return;
      queued = requestAnimationFrame(function () { queued = 0; measure(); });
    }
    window.addEventListener('resize', remeasure);
    if (desktop.addEventListener) desktop.addEventListener('change', remeasure);
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(remeasure);
      ro.observe(form);
      for (var k = 0; k < infos.length; k++) ro.observe(infos[k]);
    }
  }

  /* ---- Phones and tablets: the first screen, and headings that fit ---------
     --top-chrome is the contact bar and navbar over the first section, so
     the first screen (--first, responsive.css) is what shows under them.
     Up to 1023px a heading whose longest word is wider than its column steps
     down 1px at a time (to 60% at most) until it fits: only that heading, at
     that width (Waterproofing as a page title, say). Layout sizes only
     (offset/scroll/client), so an entrance that slides a heading sideways
     never reads as overflow. */
  function initFitHeadings() {
    var root = document.documentElement;
    var FIT = '.about-hero__title, .connect__title, .service-hero__title, .section-title, .steps__title, ' +
              '.cta-banner__title, .reviews__title, .visit__title, .subsvc__title, .why__title, .work__title, ' +
              '.other-svc__title, .about-intro__title, .faq__title, .reach__title, .service-card__title';

    function chrome() {
      var bar = document.querySelector('.utility-bar'), nav = document.querySelector('.navbar');
      var h = (bar ? bar.offsetHeight : 0) + (nav ? nav.offsetHeight : 0);
      if (h) root.style.setProperty('--top-chrome', h + 'px');
    }
    function over(el) {
      var p = el.parentElement, ps = getComputedStyle(p);
      var room = p.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
      return el.scrollWidth > el.clientWidth + 1 || el.offsetWidth > room + 1;
    }
    function fit() {
      var on = window.innerWidth <= 1023;
      document.querySelectorAll(FIT).forEach(function (el) {
        el.style.fontSize = '';
        if (!on || !el.getClientRects().length) return;
        var size = parseFloat(getComputedStyle(el).fontSize), min = size * .6, n = 0;
        while (over(el) && size > min && n++ < 40) { size -= 1; el.style.fontSize = size + 'px'; }
      });
    }
    function run() { chrome(); fit(); }
    function soon() { run(); setTimeout(run, 120); setTimeout(run, 700); }

    var timer = 0;
    window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(run, 150); });
    window.addEventListener('hashchange', soon);   /* the single-file preview's views */
    window.addEventListener('load', soon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    soon();
  }

  /* ---- Boot -------------------------------------------------------------- */

  function boot() {
    initIntro();              /* first: the curtain is already on screen */
    enableReveal();
    BCE.mountShell();
    BCE.renderAll(document);
    if (BCE.initServicePage) BCE.initServicePage();
    /* After every render, so injected markup gets its glyphs too. */
    if (BCE.paintIcons) BCE.paintIcons(document);

    initFitHeadings();        /* before the hero measures: it sets --top-chrome */
    initNav();
    initSearch();
    initMarquee();
    initQuickForm();
    initHeroScene();
    initHeroTitle();
    initHeroReel();
    initHeroZoom();
    initCardZoom();
    initTrusted();
    initReviews();
    initCompare();
    initGoogleMap();
    initMapTint();
    initDirections();
    initCounters();
    initNavCta();
    initSteps();
    initWorkReveal();
    initCtaBanner();
    initSubsvc();
    initCompanyFields();
    initSeo();
    initToTop();
    initWhatsApp();
    initFloatGuard();
    initSectionBadge();
    initHeroExit();
    initFaq();
    initFaqScene();
    initReachScene();
    BCE.initModal();
    if (BCE.initCombos) BCE.initCombos(document);   /* before forms: deep links need the widgets */
    BCE.initForms();
    initReveal();

    document.body.classList.add('is-ready');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window.BCE);
