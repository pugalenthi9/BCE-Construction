/* ==========================================================================
   BCE — Enquiry form
   Client-side validation, temporary storage, and the success confirmation
   modal. Submissions are held in localStorage under BCE_SUBMISSIONS so the
   flow is demonstrable end-to-end without a backend; swapping in a real
   endpoint means replacing store() with a fetch call.
   ========================================================================== */

(function (BCE) {
  'use strict';

  var STORAGE_KEY = 'BCE_SUBMISSIONS';

  /* localStorage throws in some privacy modes — never let that break submit. */
  function store(record) {
    try {
      var all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      all.push(record);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      return true;
    } catch (e) {
      return false;
    }
  }

  BCE.getSubmissions = function () {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
    catch (e) { return []; }
  };

  var rules = {
    fullName: {
      required: true,
      test: function (v) { return v.trim().length >= 2; },
      message: 'Please enter your full name.'
    },
    contactNumber: {
      required: true,
      test: function (v) { return /^[+\d][\d\s()-]{6,}$/.test(v.trim()); },
      message: 'Enter a valid contact number.'
    },
    email: {
      required: true,
      test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); },
      message: 'Enter a valid email address.'
    },
    address:    { required: true, test: function (v) { return v.trim().length >= 4; },
                  message: 'Please enter your address.' },
    postalCode: { required: true, test: function (v) { return /^\d{5,6}$/.test(v.trim()); },
                  message: 'Singapore postal codes are 6 digits.' },
    location:   { required: true, test: function (v) { return v.trim().length >= 3; },
                  message: 'Please enter the building location.' },
    buildingType: { required: true, test: function (v) { return !!v; },
                  message: 'Select a building type.' },
    service:    { required: true, test: function (v) { return !!v; },
                  message: 'Select a service.' },
    message:    { required: true, test: function (v) { return v.trim().length >= 10; },
                  message: 'Tell us a little more — at least 10 characters.' }
  };

  function fieldWrap(input)  { return input.closest('.field'); }
  function fieldError(input) {
    var wrap = fieldWrap(input);
    return wrap ? wrap.querySelector('.field__error') : null;
  }

  /* Drives the floating label: once a control holds a value its label stays
     lifted even when focus moves away, so the field name never disappears. */
  function syncFilled(input) {
    var wrap = fieldWrap(input);
    if (wrap) wrap.classList.toggle('is-filled', !!(input.value || '').trim());
  }

  function showError(input, msg) {
    input.setAttribute('aria-invalid', 'true');
    var wrap = fieldWrap(input);
    if (wrap) wrap.classList.add('has-error');
    var el = fieldError(input);
    if (el) { el.textContent = msg; el.classList.add('is-shown'); }
  }

  function clearError(input) {
    input.removeAttribute('aria-invalid');
    var wrap = fieldWrap(input);
    if (wrap) wrap.classList.remove('has-error');
    var el = fieldError(input);
    if (el) { el.classList.remove('is-shown'); el.textContent = ''; }
  }

  /* A field marked data-optional (the stepped form's message) may be left
     empty, and anything typed in it is accepted as it stands. */
  function isOptional(input) { return input.hasAttribute('data-optional'); }

  function validateField(input) {
    var rule = rules[input.name];
    if (!rule) return true;
    var value = input.value || '';
    if (isOptional(input)) { clearError(input); return true; }
    if (rule.required && !value.trim()) { showError(input, rule.message); return false; }
    if (value.trim() && !rule.test(value)) { showError(input, rule.message); return false; }
    clearError(input);
    return true;
  }

  /* While someone moves through the form, an empty field is left alone:
     clicking into one and out again is not a mistake. Only a value that is
     there but wrong gets flagged. Submit still checks everything. */
  function checkTyped(input) {
    if (!(input.value || '').trim()) { clearError(input); return; }
    validateField(input);
  }

  /* The submit button waits until every required field holds something. It
     tests "filled", not "valid", on purpose: a typo in the email still lets
     the button on, and pressing it then points at the field - better than a
     dimmed button that never says what it is waiting for. */
  function allFilled(fields) {
    return Array.prototype.every.call(fields, function (input) {
      var rule = rules[input.name];
      return !rule || !rule.required || isOptional(input) || !!(input.value || '').trim();
    });
  }

  /* For values set by script (voice, location, deep links): announce them the
     way typing would, so the filled style and the submit button follow. */
  function changed(input) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /* ---- Success modal ---------------------------------------------------- */

  var lastFocused = null;
  var FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), ' +
                  'select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

  function openModal(id) {
    var modal = typeof id === 'string' ? document.getElementById(id) : id;
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    document.body.style.overflow = 'hidden';
    var first = modal.querySelector('[data-close-modal]') || modal.querySelector(FOCUSABLE);
    if (first) first.focus();
  }

  function closeModal(modal) {
    modal = modal || document.querySelector('.modal.is-open');
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    window.setTimeout(function () { modal.hidden = true; }, 240);
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  BCE.openModal  = openModal;
  BCE.closeModal = closeModal;

  BCE.initModal = function () {
    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-open-modal]');
      if (opener) {
        e.preventDefault();
        openModal(opener.getAttribute('data-open-modal'));
        return;
      }
      if (e.target.closest('[data-close-modal]')) { closeModal(e.target.closest('.modal')); return; }
      /* A click on the backdrop itself, not inside the panel. */
      if (e.target.classList && e.target.classList.contains('modal')) closeModal(e.target);
    });

    document.addEventListener('keydown', function (e) {
      var open = document.querySelector('.modal.is-open');
      if (!open) return;

      if (e.key === 'Escape') { closeModal(open); return; }

      /* Keep Tab inside the dialog while it is up. */
      if (e.key !== 'Tab') return;
      var items = Array.prototype.filter.call(
        open.querySelectorAll(FOCUSABLE),
        function (el) { return el.offsetParent !== null; }
      );
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  };

  /* ---- Voice input ------------------------------------------------------ */

  function initVoice(form) {
    var btn = form.querySelector('.voice-btn');
    var area = form.querySelector('textarea[name="message"]');
    if (!btn || !area) return;

    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      btn.disabled = true;
      btn.title = 'Voice input is not supported in this browser';
      btn.style.opacity = '.5';
      return;
    }

    var recog = new Recognition();
    recog.lang = 'en-SG';
    recog.interimResults = false;
    var active = false;

    btn.addEventListener('click', function () {
      if (active) { recog.stop(); return; }
      try { recog.start(); } catch (e) { return; }
      active = true;
      btn.classList.add('is-recording');
      btn.querySelector('span').textContent = 'Listening…';
    });

    recog.addEventListener('result', function (e) {
      var text = Array.prototype.map.call(e.results, function (r) { return r[0].transcript; }).join(' ');
      area.value = (area.value ? area.value + ' ' : '') + text;
      changed(area);
      validateField(area);
    });

    ['end', 'error'].forEach(function (evt) {
      recog.addEventListener(evt, function () {
        active = false;
        btn.classList.remove('is-recording');
        btn.querySelector('span').textContent = 'Voice Input';
      });
    });
  }

  /* ---- Current location -------------------------------------------------
     Clicking the pin asks the browser for GPS. The browser owns the permission
     prompt - there is no way to request it earlier or bypass it, so the button
     explains itself and degrades to coordinates if the lookup fails.

     Reverse geocoding uses OpenStreetMap's Nominatim: keyless and CORS-enabled,
     which suits a preview. A production build should swap in a provider with an
     agreement and a key (OneMap for Singapore, or Google) - that is the single
     fetch URL below.
     ---------------------------------------------------------------------- */

  function setHint(wrap, msg, isError) {
    var line = wrap.parentNode.querySelector('.field__hintline');
    if (!line) {
      line = document.createElement('p');
      line.className = 'field__hintline';
      wrap.parentNode.insertBefore(line, wrap.nextSibling);
    }
    line.textContent = msg || '';
    line.classList.toggle('is-error', !!isError);
  }

  function reverseGeocode(lat, lon) {
    var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18' +
              '&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lon);
    return fetch(url, { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function initGeolocate(form) {
    form.querySelectorAll('[data-geolocate]').forEach(function (btn) {
      var wrap  = btn.closest('.field__wrap');
      var input = wrap.querySelector('.field__control');
      var postal = form.querySelector('[name="postalCode"]');

      btn.addEventListener('click', function () {
        if (!navigator.geolocation) {
          setHint(wrap, 'This browser cannot share a location.', true);
          return;
        }

        btn.disabled = true;
        btn.classList.add('is-busy');
        setHint(wrap, 'Asking your browser for permission to use your location...');

        navigator.geolocation.getCurrentPosition(function (pos) {
          var lat = pos.coords.latitude, lon = pos.coords.longitude;

          /* The permission prompt above waits on the person, so no loader for
             that. This lookup is a real network call that can hang on a weak
             connection - and show() only paints if it actually takes a while.
             reverseGeocode catches its own errors, so hide() always runs. */
          if (BCE.loader) BCE.loader.show('Looking up your address');

          reverseGeocode(lat, lon).then(function (data) {
            if (BCE.loader) BCE.loader.hide();
            if (data && data.display_name) {
              input.value = data.display_name;
              var pc = data.address && (data.address.postcode || '');
              if (pc && postal && !postal.value) { postal.value = pc; changed(postal); }
              setHint(wrap, 'Filled from your current location - edit it if the unit number is missing.');
            } else {
              input.value = lat.toFixed(6) + ', ' + lon.toFixed(6);
              setHint(wrap, 'Address lookup was unavailable, so coordinates were used instead.', true);
            }
            changed(input);
            validateField(input);
            btn.disabled = false;
            btn.classList.remove('is-busy');
          });

        }, function (err) {
          btn.disabled = false;
          btn.classList.remove('is-busy');
          var msg = err.code === 1
            ? 'Location permission was declined. Enable it for this site, or type the address.'
            : 'Could not get a location fix. Please type the address.';
          setHint(wrap, msg, true);
        }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
      });
    });
  }

  /* ---- Confirmation extras ----------------------------------------------- */

  /* The ID button shows a shimmer until the send resolves (resetReference
     runs as the dialog opens), then the real ID, which copies on click. */
  function refButton() { return document.querySelector('#success-modal .sc__ref-id'); }

  function resetReference() {
    var btn = refButton();
    if (!btn) return;
    btn.disabled = true;
    btn.classList.add('is-pending');
    btn.classList.remove('is-copied');
    btn.removeAttribute('aria-label');
  }

  function showReference(ref) {
    var btn = refButton();
    if (!btn) return;
    btn.querySelector('.sc__ref-value').textContent = ref;
    btn.setAttribute('data-ref', ref);
    btn.setAttribute('aria-label', 'Reference ID ' + ref + ', copy to clipboard');
    btn.classList.remove('is-pending');
    btn.disabled = false;
  }

  /* Clipboard API first; if it is missing or refused (insecure origin, no
     permission), the old select-and-copy route still works in most browsers. */
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', '');
      t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(t);
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.sc__ref-id');
    if (!btn || btn.disabled) return;
    var done = btn.querySelector('.sc__ref-done');
    copyText(btn.getAttribute('data-ref') || '').then(function () {
      if (done) done.textContent = 'Copied';
      btn.classList.add('is-copied');
      clearTimeout(btn.__copyTimer);
      btn.__copyTimer = setTimeout(function () { btn.classList.remove('is-copied'); }, 1800);
    }, function () {
      if (done) done.textContent = 'Press Ctrl+C to copy';
      btn.classList.add('is-copied');
    });
  });

  /* Only reached when no relay is configured: hands the visitor a prefilled
     draft so the details still reach the office. */
  function offerMailDraft(mail) {
    var slot = document.querySelector('#success-modal .sc__fallback');
    if (!slot) return;
    slot.innerHTML = '<a href="' + BCE.enquiryMailtoUrl(mail) + '">Also send a copy from your email app</a>';
    slot.hidden = false;
  }

  /* ---- Deep-link prefill -------------------------------------------------
     Every service's "Book Now" links here with ?service=<slug> (and building
     cards with ?type=), so that field arrives filled and the visitor completes
     the rest. Combo-backed fields need their widget told, not just the hidden
     input; setValue replaces the selection, so a second Book Now click swaps
     the service rather than piling up. */
  function prefill(form, query) {
    var params = new URLSearchParams(query || '');
    ['service', 'type'].forEach(function (key) {
      var val = params.get(key);
      if (!val) return;
      var target = form.querySelector('[name="' + (key === 'type' ? 'buildingType' : 'service') + '"]');
      if (!target) return;
      var combo = target.closest('.combo');
      if (combo && combo.__combo) { combo.__combo.setValue(val); }
      else { target.value = val; changed(target); }
    });

    /* ?need=<sub-service> comes from a row on a service page: name the job
       in the message so the visitor only adds the details. Only into an
       empty box, or over our own earlier line (the preview keeps the form
       alive between views) - never over something they have typed. */
    var need = params.get('need');
    var msg = form.querySelector('[name="message"]');
    if (need && msg && (!msg.value.trim() || msg.value === msg.__autoNeed)) {
      msg.value = msg.__autoNeed = 'I would like to book: ' + need.slice(0, 60) + '.\n';
      changed(msg);
    }

    /* ?step=2 comes from the home hero's quick picker: the services are
       already chosen, so the stepped form opens at the building type. The
       stepper never skips a step whose answer is still missing. */
    var step = parseInt(params.get('step'), 10);
    if (form.__steps) form.__steps.go(step || form.__steps.first(), false);
  }

  /* ---- Stepped form ------------------------------------------------------
     Step 1 the services, step 2 the building type, step 3 the details. Each
     Next stays off until its step is answered; Back keeps every answer. The
     choice cards carry no form name: their picks are written into the hidden
     "service" (comma-separated slugs) and "buildingType" fields, which the
     submit code below reads like any other field. All three steps share one
     grid cell, so the card keeps one height and nothing below it jumps. */
  function initSteps(form) {
    var root = form.querySelector('[data-steps]');
    if (!root) return;

    var panels  = root.querySelectorAll('[data-step-panel]');
    var svcIn   = form.querySelector('input[type="hidden"][name="service"]');
    var btIn    = form.querySelector('input[type="hidden"][name="buildingType"]');
    var svcOpts = root.querySelectorAll('[data-opt="service"]');
    var btOpts  = root.querySelectorAll('[data-opt="buildingType"]');
    var now     = root.querySelector('.sf__now');
    var LAST    = panels.length;
    var current = 1;
    var writing = false;

    function picked(list) {
      return Array.prototype.filter.call(list, function (o) { return o.checked; })
                  .map(function (o) { return o.value; });
    }
    function ready(n) {
      if (n === 1) return picked(svcOpts).length > 0;
      if (n === 2) return picked(btOpts).length > 0;
      return true;
    }
    function syncNext() {
      root.querySelectorAll('[data-step-next]').forEach(function (b) {
        b.disabled = !ready(+b.closest('[data-step-panel]').getAttribute('data-step-panel'));
      });
    }

    /* Cards -> hidden fields. */
    function write() {
      writing = true;
      var s = picked(svcOpts).join(','), b = picked(btOpts)[0] || '';
      if (svcIn.value !== s) { svcIn.value = s; changed(svcIn); }
      if (btIn.value !== b)  { btIn.value = b;  changed(btIn); }
      writing = false;
      syncNext();
    }
    /* Hidden fields -> cards (deep links, reset). */
    function read() {
      if (writing) return;
      var want = (svcIn.value || '').split(',').map(function (v) { return v.trim(); });
      svcOpts.forEach(function (o) { o.checked = want.indexOf(o.value) > -1; });
      btOpts.forEach(function (o) { o.checked = o.value === btIn.value; });
      syncNext();
    }

    function go(n, focus) {
      n = Math.max(1, Math.min(LAST, n || 1));
      for (var k = 1; k < n; k++) { if (!ready(k)) { n = k; break; } }
      current = n;
      root.setAttribute('data-step', n);
      root.style.setProperty('--sf-progress', (n / LAST).toFixed(4));
      panels.forEach(function (p) {
        var i = +p.getAttribute('data-step-panel');
        p.classList.toggle('is-current', i === n);
        p.classList.toggle('is-before', i < n);
        p.classList.toggle('is-after', i > n);
        if (i === n) { p.removeAttribute('inert'); p.removeAttribute('aria-hidden'); }
        else { p.setAttribute('inert', ''); p.setAttribute('aria-hidden', 'true'); }
      });
      if (now) now.textContent = n;
      syncNext();
      if (focus) {
        var title = panels[n - 1].querySelector('.sf__title');
        if (title) title.focus({ preventScroll: true });
        /* On a short screen the card's top can be above the fold after a
           long step; bring it back so the new question is what they see. */
        var top = root.getBoundingClientRect().top;
        var navH = (document.querySelector('.site-header') || {}).offsetHeight || 0;
        if (top < navH) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    root.addEventListener('change', function (e) {
      if (e.target.matches && e.target.matches('[data-opt]')) write();
    });
    [svcIn, btIn].forEach(function (h) { h.addEventListener('input', read); });

    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-step-next]')) { if (ready(current)) go(current + 1, true); }
      else if (e.target.closest('[data-step-back]')) go(current - 1, true);
    });

    /* Enter on a card must not submit a form whose details are still blank:
       before the last step it means Next, and only once the step is answered.
       Registered before the submit handler below, so it can stop it. */
    form.addEventListener('submit', function (e) {
      if (current >= LAST) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (ready(current)) go(current + 1, true);
    });

    /* After a submit the form resets: clear the picks and start again. The
       hidden fields are cleared here because reset() leaves hidden values. */
    form.addEventListener('reset', function () {
      svcIn.value = ''; btIn.value = '';
      window.setTimeout(function () { read(); changed(svcIn); go(1, false); }, 0);
    });

    form.__steps = {
      go: go,
      /* Where a fresh visit opens: step 1, or 2 if the services came in a link. */
      first: function () { return 1; }
    };
    go(1, false);
  }

  /* "N characters left" under a textarea that has a limit. */
  function initCounters(form) {
    form.querySelectorAll('textarea[data-charcount]').forEach(function (area) {
      var out = document.getElementById(area.getAttribute('data-charcount'));
      var max = +area.getAttribute('maxlength') || 0;
      if (!out || !max) return;
      function paint() {
        var left = max - area.value.length;
        out.textContent = left + (left === 1 ? ' character left' : ' characters left');
        out.classList.toggle('is-low', left <= 50);
      }
      area.addEventListener('input', paint);
      form.addEventListener('reset', function () { window.setTimeout(paint, 0); });
      paint();
    });
  }

  /* For callers that change the query without a page load (the single-file
     preview's hash router). `scope` keeps it to one view's form, so the
     Get in Touch modal is left alone. */
  BCE.prefillEnquiry = function (query, scope) {
    (scope || document).querySelectorAll('form[data-enquiry-form]').forEach(function (form) {
      prefill(form, query);
    });
  };

  /* ---- Wire up ---------------------------------------------------------- */

  BCE.initForms = function () {
    document.querySelectorAll('form[data-enquiry-form]').forEach(function (form) {
      /* The stepped form's choice cards are not fields: their picks reach the
         hidden "service" / "buildingType" inputs (initSteps). */
      var fields = form.querySelectorAll('[name]:not([data-opt])');
      var submit = form.querySelector('button[type="submit"]');

      initSteps(form);
      initCounters(form);

      function syncSubmit() { if (submit) submit.disabled = !allFilled(fields); }

      fields.forEach(function (input) {
        syncFilled(input);
        input.addEventListener('blur', function () { checkTyped(input); });
        ['input', 'change'].forEach(function (evt) {
          input.addEventListener(evt, function () {
            syncFilled(input);
            /* Only re-validate a field already showing an error, so typing a
               fresh entry is not interrupted mid-keystroke. */
            if (input.getAttribute('aria-invalid') === 'true') checkTyped(input);
          });
        });
      });

      /* Typing, autofill and the dropdowns' hidden fields all bubble up here. */
      form.addEventListener('input', syncSubmit);
      form.addEventListener('change', syncSubmit);
      syncSubmit();

      /* Deep links carry intent: contact.html?service=aircon&type=Residential. */
      prefill(form, window.location.search);

      initVoice(form);
      initGeolocate(form);

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        var firstBad = null;
        fields.forEach(function (input) {
          if (!validateField(input) && !firstBad) firstBad = input;
        });

        if (firstBad) {
          firstBad.focus();
          firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }

        var record = { submittedAt: new Date().toISOString() };
        fields.forEach(function (input) { record[input.name] = input.value.trim(); });

        store(record);

        /* Email the office. The confirmation is shown either way - the entry is
           already captured locally, so a relay outage must not look like a
           failed submission to the visitor. */
        var note = form.querySelector('[data-storage-note]');
        if (note) note.textContent = 'Sending your request...';
        resetReference();   /* the dialog opens below, before the send resolves */

        BCE.sendEnquiry(record).then(function (res) {
          var ref = res.mail.ref;
          if (note) {
            note.textContent = res.ok
              ? 'Sent to ' + BCE.mail.to + ' · Reference ' + ref
              : 'Saved on this device · Reference ' + ref;
          }
          showReference(ref);
          if (!res.ok) offerMailDraft(res.mail);
        });

        form.reset();
        form.querySelectorAll('[data-combo]').forEach(function (c) {
          if (c.__combo) c.__combo.clear();
        });
        fields.forEach(function (input) { clearError(input); syncFilled(input); });
        syncSubmit();
        openModal('success-modal');
      });
    });
  };
})(window.BCE);
