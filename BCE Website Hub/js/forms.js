/* ==========================================================================
   BCE — Enquiry form
   Client-side validation, sending (through mailer.js), and what the visitor
   sees next: the confirmation modal once the enquiry has really gone, or a
   message under the button if it has not, with the answers left in place.
   A sent enquiry is also kept in localStorage under BCE_SUBMISSIONS.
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

  /* For values set by script (voice, deep links): announce them the
     way typing would, so the filled style and the submit button follow. */
  function changed(input) {
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /* ---- Success modal ---------------------------------------------------- */

  var lastFocused = null;
  var FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), ' +
                  'select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

  /* Focus goes to the dialog's panel, so a screen reader starts at its title
     and the next Tab lands on its first control. It has to be visible first:
     a hidden element silently refuses focus, which used to leave the
     keyboard on the page behind. `returnTo` is where focus goes on close,
     if not back to what opened it. */
  function openModal(id, returnTo) {
    var modal = typeof id === 'string' ? document.getElementById(id) : id;
    if (!modal) return;
    lastFocused = returnTo || document.activeElement;
    modal.hidden = false;
    void modal.offsetWidth;            /* paint the closed state, so it can ease open */
    modal.classList.add('is-open');
    modal.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    var panel = modal.querySelector('.modal__panel') || modal;
    panel.setAttribute('tabindex', '-1');
    panel.focus({ preventScroll: true });
  }

  function closeModal(modal) {
    modal = modal || document.querySelector('.modal.is-open');
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    window.setTimeout(function () {
      if (!modal.classList.contains('is-open')) modal.hidden = true;
    }, 240);
    /* Opened from the phone menu, which has closed since: use its button. */
    var back = lastFocused;
    if (!back || !back.getClientRects().length || getComputedStyle(back).visibility === 'hidden') {
      back = document.getElementById('nav-toggle');
    }
    if (back && back.focus) back.focus({ preventScroll: true });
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
      var at = document.activeElement;
      var inside = items.indexOf(at) > -1;   /* false on the panel itself, or if focus got out */
      if (e.shiftKey && (at === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !inside)) { e.preventDefault(); first.focus(); }
    });
  };

  /* ---- Voice input ------------------------------------------------------
     While someone speaks, the browser keeps correcting itself ("The", "The
     AC", "The AC cooling") and each time hands over everything it has heard so
     far. So the box is always rewritten as what was there before plus what has
     been heard this time; adding each update to the end is what used to repeat
     the sentence.
     ---------------------------------------------------------------------- */

  var VOICE_QUIET = 8000;     /* stops by itself after this long without a word */

  var VOICE_ERRORS = {
    'not-allowed':         'The microphone is blocked. Allow it in your browser, or type your message.',
    'service-not-allowed': 'Voice input is not available here. Please type your message.',
    'audio-capture':       'No microphone was found. Please type your message.',
    'network':             'Voice input needs an internet connection. Please type your message.',
    'no-speech':           'We did not hear anything. Press Voice Input and try again.'
  };

  /* Some phones list every correction as a new phrase instead of replacing the
     last one. A phrase that carries on from the one before takes its place. */
  function heardText(results) {
    function carriesOn(next, prev) {
      return next.toLowerCase().indexOf(prev.toLowerCase().replace(/[.,!?]+$/, '')) === 0;
    }
    var parts = [];
    Array.prototype.forEach.call(results, function (r) {
      var said = r[0].transcript.replace(/\s+/g, ' ').trim();
      if (!said) return;
      if (parts.length && carriesOn(said, parts.join(' '))) parts = [];
      parts.push(said);
      while (parts.length > 1 && carriesOn(parts[parts.length - 1], parts[parts.length - 2])) {
        parts.splice(parts.length - 2, 1);
      }
    });
    return parts.join(' ');
  }

  /* maxlength only holds back typing, not text set by script, so the limit is
     kept here: the last word that fits whole is the last one in. */
  function joinWithin(before, said, max) {
    var text = before + (before && said && !/\s$/.test(before) ? ' ' : '') + said;
    if (!max || text.length <= max) return { text: text, full: false };
    var cut = text.slice(0, max);
    if (/\S/.test(text.charAt(max))) cut = cut.replace(/\s*\S*$/, '');
    return { text: cut.length < before.length ? before : cut, full: true };
  }

  /* The line under a field that says how voice input is doing. */
  function setHint(wrap, msg, isError) {
    var line = wrap.parentNode.querySelector('.field__hintline');
    if (!line) {
      line = document.createElement('p');
      line.className = 'field__hintline';
      line.setAttribute('role', 'status');
      wrap.parentNode.insertBefore(line, wrap.nextSibling);
    }
    line.textContent = msg || '';
    line.classList.toggle('is-error', !!isError);
  }

  function initVoice(form) {
    var btn = form.querySelector('.voice-btn');
    var area = form.querySelector('textarea[name="message"]');
    if (!btn || !area) return;

    /* The strip beside the button is part of the box: a click there types. */
    var wrap = area.closest('.field__wrap');
    wrap.addEventListener('mousedown', function (e) {
      if (e.target === wrap) { e.preventDefault(); area.focus(); }
    });

    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      btn.disabled = true;
      btn.title = 'Voice input is not supported in this browser';
      btn.style.opacity = '.5';
      return;
    }

    var label = btn.querySelector('span');
    var name  = label.textContent;
    var max   = +area.getAttribute('maxlength') || 0;
    var FULL  = 'You have reached the ' + max + '-character limit, so voice input has stopped.';

    var recog = new Recognition();
    recog.lang = 'en-SG';
    recog.continuous = true;        /* a pause for breath does not end it */
    recog.interimResults = true;    /* words, and the counter, move as they are spoken */

    var before = '';                /* what the box held when Voice Input was pressed */
    var on = false;                 /* from pressing the button to the browser's "end" */
    var writing = false;            /* whether what is heard still goes in the box */
    var stopping = false;
    var heard = false;
    var quiet = null;

    setHint(wrap, '');              /* in place from the start, so screen readers follow it */

    function waitForWords() {
      window.clearTimeout(quiet);
      quiet = window.setTimeout(function () {
        if (!heard) setHint(wrap, VOICE_ERRORS['no-speech'], true);
        stop();
      }, VOICE_QUIET);
    }

    /* Finish: the browser still hands over the last words it heard. */
    function stop() {
      if (!on) return;
      if (stopping) { recog.abort(); return; }
      stopping = true;
      recog.stop();
    }

    /* Leave the box exactly as it is now, whatever arrives later. */
    function letGo() {
      writing = false;
      if (on) recog.abort();
    }

    btn.addEventListener('click', function () {
      if (on) { stop(); return; }
      if (max && area.value.length >= max) { setHint(wrap, FULL); return; }
      setHint(wrap, '');
      before = area.value;
      try { recog.start(); } catch (e) { return; }
      on = writing = true;
      stopping = heard = false;
      btn.classList.add('is-recording');
      label.textContent = 'Stop listening';
      waitForWords();
    });

    recog.addEventListener('start', function () { if (on) waitForWords(); });

    recog.addEventListener('result', function (e) {
      if (!writing) return;
      heard = true;
      if (!stopping) waitForWords();
      var next = joinWithin(before, heardText(e.results), max);
      if (area.value !== next.text) {
        area.value = next.text;
        area.scrollTop = area.scrollHeight;
        changed(area);
      }
      if (next.full) { letGo(); setHint(wrap, FULL); }
    });

    recog.addEventListener('error', function (e) {
      if (writing && VOICE_ERRORS[e.error]) setHint(wrap, VOICE_ERRORS[e.error], true);
    });

    recog.addEventListener('end', function () {
      window.clearTimeout(quiet);
      on = writing = stopping = false;
      btn.classList.remove('is-recording');
      label.textContent = name;
      checkTyped(area);
    });

    /* Typing takes over from talking; so does sending the form or leaving it. */
    area.addEventListener('input', function (e) {
      if (!e.isTrusted) return;
      letGo();
      setHint(wrap, '');
    });
    form.addEventListener('submit', letGo);
    form.addEventListener('reset', function () { letGo(); setHint(wrap, ''); });
    form.addEventListener('click', function (e) { if (e.target.closest('[data-step-back]')) letGo(); });
    window.addEventListener('hashchange', letGo);
  }

  /* ---- Confirmation extras ----------------------------------------------- */

  /* The ID in the confirmation; the button copies it on click. */
  function showReference(ref) {
    var btn = document.querySelector('#success-modal .sc__ref-id');
    if (!btn) return;
    btn.querySelector('.sc__ref-value').textContent = ref;
    btn.setAttribute('data-ref', ref);
    btn.setAttribute('aria-label', 'Reference ID ' + ref + ', copy to clipboard');
    btn.classList.remove('is-copied');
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

  /* The send failed: say so under the button, plainly, and give three other
     ways through. WhatsApp and email open with the answers already typed. */
  function showSendError(slot, record, mail, refused) {
    if (!slot) return;
    var C = BCE.company;
    var wa = BCE.enquiryWaUrl(record);
    slot.innerHTML =
      '<p class="form-alert__title">Your request was not sent</p>' +
      '<p>' + (refused
        ? 'Something went wrong on our side, not with your connection. Please use WhatsApp or Email below, where your answers are already filled in.'
        : (navigator.onLine === false
          ? 'You are offline. Reconnect to the internet, then tap Submit again.'
          : 'Check your internet connection, then tap Submit again.') +
          ' Your answers are still here.') + '</p>' +
      '<p class="form-alert__ways"><span>' + (refused ? 'Reach us directly:' : 'Or reach us directly:') + '</span>' +
        '<a href="' + C.phoneHref + '">Call ' + C.phone + '</a>' +
        (wa ? '<a href="' + wa + '" target="_blank" rel="noopener">WhatsApp</a>' : '') +
        '<a href="' + BCE.enquiryMailtoUrl(mail) + '">Email</a></p>';
    slot.hidden = false;
    slot.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearSendError(slot) {
    if (slot) { slot.hidden = true; slot.innerHTML = ''; }
  }

  /* ---- Deep-link prefill -------------------------------------------------
     Every service's "Book Now" links here with ?service=<slug> (and building
     cards with ?type=), so that field arrives filled and the visitor completes
     the rest. Combo-backed fields need their widget told, not just the hidden
     input; setValue replaces the selection, so a second Book Now click swaps
     the service rather than piling up. */
  function prefill(form, query) {
    var params = new URLSearchParams(query || '');

    /* A link answers only the question it names and leaves the other one open:
       "Others" on a service card ticks that service and no building type;
       "Other Buildings" picks that building type and no service. Leaving it
       open means clearing it too, as the form may still hold an earlier
       link's answer (the preview keeps one form alive between views). A link
       that names neither only takes back an answer that came from a link and
       was never changed. */
    var named  = params.has('service') || params.has('type');
    var linked = form.__linked = form.__linked || {};
    [['service', 'service'], ['type', 'buildingType']].forEach(function (pair) {
      var target = form.querySelector('[name="' + pair[1] + '"]');
      if (!target || (!named && target.value !== linked[pair[1]])) return;
      var val = params.get(pair[0]) || '';
      var combo = target.closest('.combo');
      if (target.value !== val) {
        if (combo && combo.__combo) { combo.__combo.setValue(val); }
        else { target.value = val; changed(target); }
      }
      linked[pair[1]] = target.value;
    });

    /* ?need=<sub-service> comes from a row on a service page: name the job
       in the message so the visitor only adds the details. Only into an
       empty box, or over our own earlier line, which goes again when the next
       link names no job - never over something they have typed. */
    var need = params.get('need');
    var msg = form.querySelector('[name="message"]');
    if (msg && (!msg.value.trim() || msg.value === msg.__autoNeed)) {
      var line = need ? 'I would like to book: ' + need.slice(0, 60) + '.\n' : '';
      if (msg.value !== line) { msg.value = line; changed(msg); }
      msg.__autoNeed = line;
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
     submit code below reads like any other field. The card is as tall as the
     step on show; on Next and Back it eases from one height to the other. */
  function initSteps(form) {
    var root = form.querySelector('[data-steps]');
    if (!root) return;

    var panels  = root.querySelectorAll('[data-step-panel]');
    var svcIn   = form.querySelector('input[type="hidden"][name="service"]');
    var btIn    = form.querySelector('input[type="hidden"][name="buildingType"]');
    var svcOpts = root.querySelectorAll('[data-opt="service"]');
    var btOpts  = root.querySelectorAll('[data-opt="buildingType"]');
    var now     = root.querySelector('.sf__now');
    var stack   = root.querySelector('.sf__stack');
    var calm    = window.matchMedia('(prefers-reduced-motion: reduce)');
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

    /* Height follows the step on show. On Next or Back it eases from where it
       is (mid-way, if a second click interrupts) to the new step's height,
       with the steps' own 420ms slide; on load, reset or a deep link it is
       simply set. */
    function resize(from) {
      stack.classList.remove('is-resizing');
      stack.style.height = '';
      var to = stack.getBoundingClientRect().height;
      if (!from || Math.abs(from - to) < 1 || calm.matches) return;
      stack.style.height = from + 'px';
      void stack.offsetHeight;                 /* start from here */
      stack.classList.add('is-resizing');
      stack.style.height = to + 'px';
    }
    function settle(e) {
      if (e.target !== stack || e.propertyName !== 'height') return;
      stack.classList.remove('is-resizing');
      stack.style.height = '';
    }
    if (stack) {
      stack.addEventListener('transitionend', settle);
      stack.addEventListener('transitioncancel', settle);
    }

    function go(n, focus) {
      n = Math.max(1, Math.min(LAST, n || 1));
      for (var k = 1; k < n; k++) { if (!ready(k)) { n = k; break; } }
      current = n;
      var from = focus && stack ? stack.getBoundingClientRect().height : 0;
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
      if (stack) resize(from);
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

  /* The boxed message field (Figma 797:2766) starts one line tall and grows a
     line at a time with what is typed or dictated, up to six lines, then
     scrolls (user, 24 Dec 2026: Submit stays in view on step 3). A hidden copy
     beside it does the measuring, so the real box never collapses mid-typing
     and the page never jumps. Empty, the copy holds the example instead, so
     the example is never cut. It measures again whenever the box changes
     width, which includes the moment a hidden step comes on show. */
  var GROW_LINES = 6;
  function initGrow(form) {
    form.querySelectorAll('.field--inline textarea.field__control:not(.field__probe)').forEach(function (area) {
      if (area.parentNode.querySelector('.field__probe')) return;   /* already set up */
      var probe = area.cloneNode(false);
      probe.classList.add('field__probe');
      ['id', 'name', 'data-charcount', 'aria-describedby', 'aria-required', 'data-optional'].forEach(function (a) {
        probe.removeAttribute(a);
      });
      probe.setAttribute('aria-hidden', 'true');
      probe.tabIndex = -1;
      probe.disabled = true;
      probe.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;height:0;';
      area.parentNode.insertBefore(probe, area);

      var width = 0;
      function fit() {
        if (!area.clientWidth) return;              /* on a step that isn't laid out */
        probe.value = area.value || area.placeholder;
        var line = parseFloat(window.getComputedStyle(area).lineHeight) || 24;
        var h = Math.min(Math.max(probe.scrollHeight, line), line * GROW_LINES);
        area.style.height = h + 'px';
      }
      area.addEventListener('input', fit);
      form.addEventListener('reset', function () { window.setTimeout(fit, 0); });
      if (window.ResizeObserver) {
        new ResizeObserver(function () {
          if (area.clientWidth === width) return;    /* only its own growth */
          width = area.clientWidth;
          fit();
        }).observe(area);
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      fit();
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
      initGrow(form);

      var sending = false;
      function syncSubmit() { if (submit) submit.disabled = sending || !allFilled(fields); }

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

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (sending) return;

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
        /* The code picked beside the number joins it: "+65 8123 4567". A number
           typed with its own "+" keeps that one. */
        var dial = form.querySelector('[data-dial]');
        if (dial && record.contactNumber.charAt(0) !== '+') {
          record.contactNumber = dial.value + ' ' + record.contactNumber;
        }

        /* Nothing is claimed until the office's inbox has it. While it is on
           its way the button is off (so it can't go twice) and, past 0.4s,
           the loading panel shows. Sent: the form clears and the confirmation
           opens. Not sent: every answer stays and the button comes back. */
        var note  = form.querySelector('[data-storage-note]');
        var failBox = form.querySelector('[data-send-error]');
        clearSendError(failBox);
        if (note) note.textContent = 'Sending your request...';
        sending = true;
        syncSubmit();
        if (BCE.loader) BCE.loader.show('Sending your request');

        BCE.sendEnquiry(record).then(function (res) {
          sending = false;
          if (BCE.loader) BCE.loader.hide();

          if (!res.ok) {
            if (note) note.textContent = '';
            syncSubmit();
            showSendError(failBox, record, res.mail, res.refused);
            if (submit) submit.focus({ preventScroll: true });
            return;
          }

          store(record);
          if (note) note.textContent = 'Sent to ' + BCE.mail.to + ' · Reference ' + res.mail.ref;
          showReference(res.mail.ref);

          form.reset();
          form.querySelectorAll('[data-combo]').forEach(function (c) {
            if (c.__combo) c.__combo.clear();
          });
          fields.forEach(function (input) { clearError(input); syncFilled(input); });
          syncSubmit();
          openModal('success-modal', form.querySelector('.sf__title') || form.querySelector('.field__control'));
        });
      });
    });
  };
})(window.BCE);
