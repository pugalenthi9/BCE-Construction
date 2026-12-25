/* ==========================================================================
   BCE — Content renderers
   Turn the data in js/data/site.js into markup. Each renderer targets a mount
   point declared in HTML, e.g. <div data-render="service-cards"></div>.
   ========================================================================== */

(function (BCE) {
  'use strict';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var R = {};

  /* Home services bento (Figma 136:2126).
     Three columns at 388px with 32px gaps; the middle column is the offset one,
     running 486 then 392 while the outer columns run 436/436. Card heights are
     data, not magic numbers in CSS, so the layout stays editable here. */
  var SERVICE_BENTO = [
    { items: [0, 3], heights: [436, 436] },
    { items: [1, 4], heights: [486, 392] },
    { items: [2, 5], heights: [436, 436] }
  ];

  /* __hit is an invisible link covering the card, so a click or tap anywhere
     opens the service page. It sits before the badge and body in the DOM, so
     those - being positioned - paint above it and keep their own behaviour
     untouched. It is hidden from assistive tech and the tab order because the
     badge and "Know more" already offer this destination.
     The photo is the service page's own hero photo, so a click can grow the
     card into that page as one continuous picture (initCardZoom in main.js). */
  function serviceCard(s, height, delay) {
    var href = 'service.html?s=' + s.slug;
    return '<article class="service-card" data-slug="' + esc(s.slug) + '"' +
                   ' style="--card-h:' + height + 'px;--reveal-delay:' + delay + 'ms" data-reveal>' +
             '<img class="service-card__img" src="' + s.heroImage + '" alt="' + esc(s.title) + ' service" loading="lazy"' +
                 ' style="object-position: ' + (s.cardPos || s.heroPos || '50%') + ' 0%">' +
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

  R['service-cards'] = function () {
    return SERVICE_BENTO.map(function (col, ci) {
      var cards = col.items.map(function (idx, ri) {
        return serviceCard(BCE.services[idx], col.heights[ri], ci * 90);
      }).join('');
      return '<div class="services-bento__col">' + cards + '</div>';
    }).join('');
  };

  /* Card badge arrow.
     The Figma export (images/icons/card-arrow.svg) is an 85x85 canvas holding
     the WHOLE badge - circle, blur filter and a foreignObject/div - not just a
     glyph. Scaled into a 36px button it renders as a speck, and foreignObject
     blur is unreliable across browsers. The circle is drawn in CSS instead
     (.service-card__badge) and this is the arrow that sits inside it. */
  BCE.CARD_ARROW =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M5 12h13M12.5 6l5.5 6-5.5 6" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  /* Sectors We Serve (Figma 715:3657). One label on every card, "Request a
     Site Visit"; it lands on the contact page's form (#enquiry) with the
     building type already chosen. The hidden "for <type>" keeps the six
     links apart in screen-reader link lists. */
  R['building-types'] = function () {
    return BCE.buildingTypes.map(function (t, i) {
      return '<article class="type-card" data-reveal style="--reveal-delay:' + (i % 2) * 90 + 'ms">' +
               '<div class="type-card__media"><img src="' + t.image + '" alt="' + esc(t.title) + '" loading="lazy"></div>' +
               '<div class="type-card__body">' +
                 '<h3 class="type-card__title">' + esc(t.title) + '</h3>' +
                 '<p class="type-card__desc">' + esc(t.desc) + '</p>' +
               '</div>' +
               '<a class="type-card__link" href="contact.html?type=' + encodeURIComponent(t.title) + '#enquiry">' +
                 '<span>Request a Site Visit<span class="sr-only"> for ' + esc(t.title) + '</span></span>' +
                 '<img class="type-card__arrow" src="images/icons/arrow-site-visit.svg" alt="">' +
               '</a>' +
             '</article>';
    }).join('');
  };

  /* How it works timeline (Figma 1:1990 / 636:1436), on the home and service
     pages. The first step ships lit so the list reads right before main.js
     runs; initSteps then moves the light down the rail as the page scrolls. */
  R['process-steps'] = function () {
    return BCE.process.map(function (p, i) {
      return '<li class="steps__item' + (i === 0 ? ' is-current is-done' : '') + '">' +
               '<span class="steps__dot" aria-hidden="true"></span>' +
               '<h3 class="steps__name"><span class="steps__n">' + esc(p.n) + '</span> ' + esc(p.title) + '</h3>' +
               '<p class="steps__desc">' + esc(p.desc) + '</p>' +
             '</li>';
    }).join('');
  };

  /* "Why choose us" on the service pages (Figma 597:1351). Supplied icons8
     art carrying its own colour, shown as-is at 48px. */
  R['why-choose'] = function () {
    return (BCE.whyChoose || []).map(function (v, i) {
      return '<article class="why__item" data-reveal style="--reveal-delay:' + i * 90 + 'ms">' +
               '<span class="why__icon"><img src="' + v.icon + '" alt="" width="48" height="48" loading="lazy"></span>' +
               '<h3 class="why__name">' + esc(v.title) + '</h3>' +
               '<p class="why__desc">' + esc(v.desc) + '</p>' +
             '</article>';
    }).join('');
  };

  R['testimonials'] = function (host) {
    /* The quotes shipped in site.js are placeholders. Emptying that array is a
       valid way to launch without them, so hide the section rather than leave
       a heading above an empty grid. */
    var section = host && host.closest ? host.closest('section') : null;
    if (!BCE.testimonials || !BCE.testimonials.length) {
      if (section) section.hidden = true;
      return '';
    }
    if (section) section.hidden = false;

    /* Marked, not disguised: while the quotes are samples the section says so
       in plain sight. Set BCE.testimonialsAreSamples = false once real,
       permissioned quotes replace them and this disappears. */
    var notice = section && section.querySelector('.reviews__notice');
    if (notice) notice.hidden = !BCE.testimonialsAreSamples;

    /* One card per review, in a list; the strip's motion lives in main.js. */
    return BCE.testimonials.map(function (t) {
      return '<li class="reviews__item">' + BCE.reviewCard(t, { stars: 'row' }) + '</li>';
    }).join('');
  };

  /* Home FAQ (Figma 495:1320). A real disclosure pattern: each question is a
     button inside a heading, wired to its answer region with aria-expanded /
     aria-controls. The first item ships open, so the page reads correctly
     before main.js runs. The answer box sits inside an extra wrapper because
     the 0fr -> 1fr row transition needs a child that can shrink to nothing. */
  R['faq'] = function () {
    return (BCE.faqs || []).map(function (f, i) {
      var open = i === 0;
      var qid = 'faq-q-' + i, aid = 'faq-a-' + i;
      return '<div class="faq-item' + (open ? ' is-open' : '') + '">' +
               '<h3 class="faq-item__head">' +
                 '<button class="faq-item__q" id="' + qid + '" type="button"' +
                        ' aria-expanded="' + open + '" aria-controls="' + aid + '">' +
                   '<span>' + esc(f.q) + '</span>' +
                   '<img class="faq-item__chev" src="images/icons/chevron-down-small.svg" alt="" width="20" height="20">' +
                 '</button>' +
               '</h3>' +
               '<div class="faq-item__panel" id="' + aid + '" role="region" aria-labelledby="' + qid + '">' +
                 '<div class="faq-item__clip">' +
                   '<div class="faq-item__a"><p>' + esc(f.a) + '</p></div>' +
                 '</div>' +
               '</div>' +
             '</div>';
    }).join('');
  };

  /* The fact timeline (Figma 697:2998, 437:1464): one square on the rail
     over each fact. initCounters ticks each count up when it comes into view.
     The licence is the original bizSAFE STAR artwork; on the dark band it
     sits in a small white frame (sections.css). */
  R['facts'] = function () {
    return (BCE.facts || []).map(function (f) {
      return '<li class="facts__item">' +
               '<p class="facts__label">' + esc(f.label) + '</p>' +
               '<p class="facts__value" data-count="' + Number(f.count) + '">' + Number(f.count) + '+</p>' +
             '</li>';
    }).join('') +
    '<li class="facts__item facts__item--license">' +
      '<p class="facts__label">Safety Certified</p>' +
      '<img class="facts__license" src="images/brand/bizsafe-star.webp" alt="bizSAFE STAR certified" width="99" height="64" loading="lazy">' +
    '</li>';
  };

  /* About page: words from the MD (Figma 437:1464). */
  R['md-words'] = function () {
    var f = BCE.founder;
    return '<blockquote class="md-words__quote">' + esc(f.quote) + '</blockquote>' +
           '<figcaption class="md-words__by">' +
             '<span class="md-words__name">' + esc(f.name) + '</span>' +
             '<span class="md-words__role">' + esc(f.role) + '</span>' +
           '</figcaption>';
  };

  /* --------------------------------------------------------------------------
     Enquiry form
     Defined once here and rendered into both the home and contact pages, so
     the two forms cannot drift apart. Labels sit above their control; every
     control carries an id, an explicit <label>, aria-required and
     aria-describedby pointing at its error node.
     -------------------------------------------------------------------------- */

  /* Icons exported from the design, not redrawn. The contact page's inline
     form (Figma 734:1214) has its own chevron and mic exports. */
  var CHEVRON = '<img class="field__chevron" src="images/icons/arrow-down.svg" alt="">';
  var MIC     = '<img src="images/icons/mic.svg" alt="">';
  var ICONS_INLINE = {
    chevron: '<img class="field__chevron" src="images/icons/chevron-up-20.svg" alt="">',
    mic:     '<img src="images/icons/mic-ai.svg" alt="">'
  };

  /* Placeholders are generic examples on purpose. They previously echoed BCE's
     own name, phone, street and postal code, which read as if the form had been
     pre-filled with the company's details instead of the visitor's. */
  var ENQUIRY_FIELDS = [
    { name: 'fullName', label: 'Full Name', type: 'text',
      hint: 'Tan Wei Ming', autocomplete: 'name' },

    { row: [
      { name: 'contactNumber', label: 'Contact Number', type: 'tel',
        hint: '+65 8123 4567', autocomplete: 'tel' },
      { name: 'email', label: 'Email ID', type: 'email',
        hint: 'yourname@email.com', autocomplete: 'email' }
    ] },

    { name: 'address', label: 'Address', type: 'text',
      hint: 'Block 123, Ang Mo Kio Ave 6, #05-12', autocomplete: 'street-address' },

    { row: [
      { name: 'postalCode', label: 'Postal Code', type: 'text',
        hint: '560123', inputmode: 'numeric', autocomplete: 'postal-code' },
      { name: 'country', label: 'Country', type: 'text', value: 'Singapore',
        readonly: true, optional: true }
    ] },

    { name: 'buildingType', label: 'Building Type', combo: 'building',
      hint: 'Select the type of property' },

    /* Full width on its own line - it holds chips and needs the room. */
    { name: 'service', label: 'Choose Service', combo: 'service', multi: true,
      hint: 'Add one or more services' },

    { name: 'message', label: 'What is the issue you are facing?', textarea: true,
      inlineLabel: 'More about your problem',
      hint: 'Ceiling leak in the master bathroom after heavy rain.',
      /* What happens after Submit, said where the visitor is about to commit. */
      note: 'Our team will reply within 24 hours and arrange a site visit before we quote.' }
  ];

  /* Country code, at the start of the phone box. A native <select> cannot show
     flags or a search box in its list, so the button opens the site's dropdown
     panel instead. dropdown.js fills in the countries and runs it. The button
     has no form name: forms.js joins the code to the number on submit. */
  function dialPicker(scope) {
    var d = BCE.dialCodes[0], lid = 'l-' + scope + '-dial';
    return '<button class="dial" type="button" data-dial value="' + d.code + '" role="combobox"' +
                  ' aria-haspopup="listbox" aria-expanded="false" aria-controls="' + lid + '">' +
             '<img class="dial__flag" src="' + d.flag + '" alt="">' +
             '<span class="dial__code">' + d.code + '</span>' +
             '<img class="dial__chev" src="images/icons/chevron-up-20.svg" alt="">' +
           '</button>' +
           '<div class="combo__panel dial__panel" hidden>' +
             '<div class="dial__search">' +
               '<img class="dial__search-icon" src="images/icons/search.svg" alt="">' +
               '<input class="dial__q" type="text" autocomplete="off" spellcheck="false"' +
                     ' placeholder="Search country or code" aria-label="Search country or code"' +
                     ' role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="' + lid + '">' +
             '</div>' +
             '<ul class="dial__list" id="' + lid + '" role="listbox" aria-label="Country code"></ul>' +
             '<p class="combo__empty dial__empty" role="status" hidden>No country found</p>' +
           '</div>';
  }

  /* `inline`: the boxes drawn for the contact form (Figma 734:1214). Since
     23 Dec 2026 each name sits above its box, as on Form A, and the example
     is the box's own placeholder. (The names used to sit inside the boxes,
     hence the class name, field--inline.) */
  function field(f, scope, inline) {
    var id  = 'f-' + scope + '-' + f.name;
    var eid = 'e-' + scope + '-' + f.name;
    var lid = 'l-' + scope + '-' + f.name;
    var cls = 'field' + (f.textarea ? ' field--area' : '') + (f.combo ? ' field--combo' : '') + (f.dial ? ' field--tel' : '') +
              (inline ? ' field--inline' : '') + (inline && f.readonly ? ' field--fixed' : '');
    var label   = esc(inline && f.inlineLabel ? f.inlineLabel : f.label);
    /* "(Optional)" after the name, smaller and muted, and it stays muted while
       the name turns blue in use (Figma 797:2766; user, 24 Dec 2026). */
    if (inline && f.optional && !f.readonly) label += '<span class="field__optional">(Optional)</span>';
    var chevron = inline ? ICONS_INLINE.chevron : CHEVRON;
    var mic     = inline ? ICONS_INLINE.mic : MIC;
    var note    = inline ? '' : f.note;

    var nid = 'n-' + scope + '-' + f.name;
    var cid = 'c-' + scope + '-' + f.name;
    var described = ' aria-describedby="' + eid + (note ? ' ' + nid : '') + (f.max ? ' ' + cid : '') + '"' +
                    (f.optional ? ' data-optional' : ' aria-required="true"');
    var common = ' class="field__control" id="' + id + '" name="' + f.name + '"' + described;

    var control;

    if (f.combo) {
      /* Custom combobox: a native <select> cannot carry chips or the panel
         styling, so it is rebuilt from an input + listbox and writes through
         to a hidden field that the form reads like any other control. */
      control =
        '<div class="combo" data-combo data-options="' + f.combo + '"' +
             (f.multi ? ' data-multi="true"' : '') + '>' +
          '<div class="combo__control">' +
            '<span class="combo__chips"></span>' +
            '<input class="combo__input" id="' + id + '" type="text" autocomplete="off"' +
                   ' role="combobox" aria-expanded="false" aria-autocomplete="list"' +
                   ' aria-controls="' + lid + '"' + described +
                   ' placeholder="' + esc(f.hint) + '">' +
            chevron +
          '</div>' +
          '<ul class="combo__panel" id="' + lid + '" role="listbox"' +
              (f.multi ? ' aria-multiselectable="true"' : '') + ' hidden></ul>' +
          '<input type="hidden" name="' + f.name + '">' +
        '</div>';

    } else if (f.textarea) {
      /* The boxed one starts one line tall and grows as it fills (forms.js). */
      control = '<div class="field__wrap">' +
                  '<textarea' + common + ' placeholder="' + esc(f.hint) + '" rows="' + (inline ? 1 : 4) + '"' +
                    (f.max ? ' maxlength="' + f.max + '" data-charcount="' + cid + '"' : '') + '></textarea>' +
                  /* Counts down while typing; polite, so a screen reader hears it
                     on a pause rather than after every key. */
                  (f.max ? '<span class="field__count" id="' + cid + '" aria-live="polite">' +
                             f.max + ' characters left</span>' : '') +
                  '<button class="voice-btn" type="button">' +
                    mic + '<span>Voice Input</span></button>' +
                '</div>';

    } else {
      control = '<div class="field__wrap">' + (f.dial ? dialPicker(scope) : '') +
                  '<input' + common +
                    ' type="' + f.type + '"' +
                    (f.hint ? ' placeholder="' + esc(f.hint) + '"' : '') +
                    (f.value ? ' value="' + esc(f.value) + '"' : '') +
                    (f.autocomplete ? ' autocomplete="' + f.autocomplete + '"' : '') +
                    (f.inputmode ? ' inputmode="' + f.inputmode + '"' : '') +
                    (f.readonly ? ' readonly' : '') + '>' +
                '</div>';
    }

    return '<div class="' + cls + '">' +
             '<label class="field__label" for="' + id + '">' + label + '</label>' +
             control +
             '<p class="field__error" id="' + eid + '" role="alert"></p>' +
             (note ? '<p class="field__note" id="' + nid + '">' +
                         '<span class="field__note-icon" data-icon="info"></span>' +
                         '<span>' + esc(note) + '</span>' +
                       '</p>' : '') +
           '</div>';
  }

  /* ---- The lean field set (Figma 797:2766) --------------------------------
     What the stepped form asks for in its last step: a name, a number with its
     country code, and, only if they want to, more about the problem. No email
     or address; the building location went too on 21 Dec 2026. */
  var F_NAME  = { name: 'fullName', label: 'Full Name', type: 'text',
                  hint: 'Tan Wei Ming', autocomplete: 'name' };
  var F_PHONE = { name: 'contactNumber', label: 'Contact Number', type: 'tel', dial: true,
                  hint: '8123 4567', autocomplete: 'tel-national', inputmode: 'tel' };
  /* The example is short enough to stay on the box's one line on laptops from
     1024px and phones from 360px, so the box starts at its drawn 64px
     (24 Dec 2026; the longer one ran to two lines at 1280px). */
  var F_NOTE  = { name: 'message', label: 'About your problem', textarea: true, optional: true, max: 500,
                  hint: 'Our ceiling leaks when it rains.' };

  var LEAN_FIELDS = [
    F_NAME,
    F_PHONE,
    { row: [
      { name: 'buildingType', label: 'Building Type', combo: 'building', hint: 'Select Building Type' },
      { name: 'service', label: 'Choose Service', combo: 'service', multi: true, hint: 'Select Service(s) Type' }
    ] },
    F_NOTE
  ];

  /* Flat {name,label} list, so the email template labels its rows with exactly
     the same wording the visitor saw on screen. */
  BCE.enquiryFields = ENQUIRY_FIELDS.reduce(function (out, entry) {
    (entry.row || [entry]).forEach(function (f) {
      out.push({ name: f.name, label: f.label });
    });
    return out;
  }, []);

  R['enquiry-fields'] = function (host) {
    var scope  = (host && host.getAttribute('data-form-scope')) || 'x';
    /* data-form-style="inline" (contact page, Figma 734:1214): labels inside
       the fields, and Building Type + Choose Service share one row. */
    var inline = !!host && host.getAttribute('data-form-style') === 'inline';
    /* data-field-set="lean": the one-page version of the stepped form. */
    var set = host && host.getAttribute('data-field-set') === 'lean' ? LEAN_FIELDS : ENQUIRY_FIELDS;
    var entries = !inline ? set : set.reduce(function (out, e) {
      var prev = out[out.length - 1];
      if (e.name === 'service' && prev && prev.name === 'buildingType') out[out.length - 1] = { row: [prev, e] };
      else out.push(e);
      return out;
    }, []);

    var body = entries.map(function (entry) {
      if (entry.row) {
        return '<div class="form-row">' +
                 entry.row.map(function (f) { return field(f, scope, inline); }).join('') +
               '</div>';
      }
      return field(entry, scope, inline);
    }).join('');

    /* The lean set has one optional field (the message), so it says so. */
    var noteText = set === LEAN_FIELDS ? 'All fields are required unless marked optional' : 'All fields are mandatory';
    return '<p class="form-note"><span aria-hidden="true">*</span> ' + noteText + '</p>' +
           '<div class="form-grid">' + body +
             /* The lean set is the one-page twin of the stepped form, so it ends
                on the same button: only the layout differs between the two. */
             (set === LEAN_FIELDS
               ? '<button class="btn btn--blue sf__submit" type="submit">' + BCE.buttonFace('Submit Service Request', 'send') + '</button>'
               : '<button class="btn btn--blue btn--block" type="submit">' + BCE.buttonFace('Submit Request', 'send') + '</button>') +
             '<p class="form-note" data-storage-note role="status"></p>' +
             '<div class="form-alert" data-send-error role="alert" hidden></div>' +
           '</div>';
  };

  /* ---- Stepped enquiry form (Figma 802:2879 / 797:2694 / 797:2766) -------
     Three steps in one <form>: the services, the building type, then the
     visitor's details. The choice cards are real checkboxes / radios (so
     keyboard and screen readers work as for any form), but they carry no
     form name of their own: the stepper (forms.js) writes the choices into
     the two hidden fields, "service" and "buildingType", that the submit
     code, the email and the old dropdowns all already use. */
  /* The marker carries the rule, as form controls always have: a square tick
     for services (pick any number), a round dot for the building type (pick
     one). The title's plural does the rest, so no hint line is needed. */
  var MARK_SVC = '<img class="opt__off" src="images/icons/check-off.svg" alt="">' +
                 '<img class="opt__on" src="images/icons/check-on.svg" alt="">';
  var MARK_BT  = '<img class="opt__off" src="images/icons/radio-off.svg" alt="">' +
                 '<img class="opt__on" src="images/icons/radio-on.svg" alt="">';

  function optionCard(kind, scope, i, value, label) {
    var id = 'o-' + scope + '-' + kind + '-' + i;
    var input = kind === 'svc'
      ? '<input class="opt__input" type="checkbox" id="' + id + '" value="' + esc(value) + '" data-opt="service">'
      : '<input class="opt__input" type="radio" id="' + id + '" name="bt-' + scope + '" value="' + esc(value) + '" data-opt="buildingType">';
    return '<label class="opt" for="' + id + '">' + input +
             '<span class="opt__label">' + esc(label) + '</span>' +
             '<span class="opt__box" aria-hidden="true">' + (kind === 'svc' ? MARK_SVC : MARK_BT) + '</span>' +
           '</label>';
  }

  function stepPanel(n, scope, title, body, nav) {
    var hid = 'sf-' + scope + '-t' + n;
    return '<fieldset class="sf__step" data-step-panel="' + n + '" aria-labelledby="' + hid + '">' +
             '<h3 class="sf__title" id="' + hid + '" tabindex="-1">' + esc(title) + '</h3>' +
             body +
             '<div class="sf__nav">' + nav + '</div>' +
           '</fieldset>';
  }

  R['enquiry-steps'] = function (host) {
    var scope = (host && host.getAttribute('data-form-scope')) || 'x';
    var back = '<button class="sf__back" type="button" data-step-back>' + BCE.buttonFace('Back') + '</button>';
    var next = '<button class="btn btn--md btn--blue" type="button" data-step-next disabled>' +
                 BCE.buttonFace('Next', 'next') + '</button>';

    var services = BCE.services.concat([BCE.otherService]).map(function (s, i) {
      return optionCard('svc', scope, i, s.slug, s.title);
    }).join('');
    var types = BCE.buildingTypes.concat([BCE.otherBuilding]).map(function (b, i) {
      return optionCard('bt', scope, i, b.title, b.label || b.title);
    }).join('');

    var details = '<div class="sf__fields">' +
                    field(F_NAME, scope, true) +
                    field(F_PHONE, scope, true) +
                    field(F_NOTE, scope, true) +
                  '</div>';
    var submit = '<button class="btn btn--blue sf__submit" type="submit">' +
                   BCE.buttonFace('Submit Service Request', 'send') + '</button>';

    return '<div class="sf" data-steps>' +
             '<div class="sf__bar" aria-hidden="true"><span class="sf__fill"></span></div>' +
             '<div class="sf__head">' +
               '<p class="sf__count"><span class="sr-only">Step </span><span class="sf__now">1</span>' +
                 '<span class="sr-only"> of </span><span aria-hidden="true">/</span>3</p>' +
               /* Form A's line, on every step (user, 23 Dec 2026). */
               '<p class="sf__promise">Our team will contact you within 60 mins</p>' +
             '</div>' +
             '<div class="sf__stack">' +
               stepPanel(1, scope, 'Select the services you need',
                         '<div class="sf__opts" role="group" aria-label="Services">' + services + '</div>',
                         '<span></span>' + next) +
               stepPanel(2, scope, 'Choose the building type',
                         '<div class="sf__opts" role="radiogroup" aria-label="Building type">' + types + '</div>',
                         back + next) +
               stepPanel(3, scope, 'A bit about you', details, back + submit) +
             '</div>' +
             '<input type="hidden" name="service">' +
             '<input type="hidden" name="buildingType">' +
             '<p class="form-note sf__status" data-storage-note role="status"></p>' +
             '<div class="form-alert" data-send-error role="alert" hidden></div>' +
           '</div>';
  };

  /* ---- Hero quick picker (Figma 792:1755) --------------------------------
     Step 1 of the form in miniature: service chips and Next. Next carries the
     choice to the contact page's form at step 2; the corner icon opens that
     form as it is. Same values as the full form ('other' for Others). */
  R['quick-services'] = function () {
    return BCE.services.concat([BCE.otherService]).map(function (s, i) {
      return '<label class="qchip">' +
               '<input type="checkbox" value="' + esc(s.slug) + '">' +
               '<span>' + esc(s.title) + '</span>' +
             '</label>';
    }).join('');
  };

  /* ---- Hero photo reel ----------------------------------------------------
     One slide per service, using that service page's own hero photo, so the
     reel previews the page a click opens and the zoom into it (main.js) is
     one continuous picture. Only the first loads with the page; the reel
     fetches each of the others just before its turn. Each sits top-aligned
     in a frame 1.4x the photo's height (Figma 792:1752), heroPos across. */
  R['hero-reel'] = function () {
    return BCE.services.map(function (s, i) {
      var pos = /\s/.test(s.heroPos || '') ? s.heroPos : (s.heroPos || '50%') + ' 0%';
      return '<img class="hero__slide' + (i ? '' : ' is-current') + '" ' + (i ? 'data-src' : 'src') + '="' + s.heroImage + '"' +
               ' alt="" decoding="async" data-slug="' + esc(s.slug) + '" data-name="' + esc(s.title) + '"' +
               ' data-href="service.html?s=' + esc(s.slug) + '" style="object-position: ' + pos + '">';
    }).join('');
  };

  /* ---- "Trusted by Singapore Builders" strip (Figma 792:1807) -------------
     Names as text tiles on a slow loop. The second copy of the list is only
     there to close the loop seamlessly, so it is hidden from assistive tech. */
  R['trusted-builders'] = function () {
    var t = BCE.trustedBuilders;
    function list(hidden) {
      return '<ul class="trusted__set"' + (hidden ? ' aria-hidden="true"' : '') + '>' +
               t.names.map(function (n) { return '<li class="trusted__name">' + esc(n) + '</li>'; }).join('') +
             '</ul>';
    }
    return '<div class="trusted__intro">' +
             '<p class="trusted__title">' + esc(t.title) + '</p>' +
             '<p class="trusted__note">' + esc(t.note) + '</p>' +
           '</div>' +
           '<div class="trusted__rail" role="region" aria-label="Builders we have worked with" tabindex="0">' +
             '<div class="trusted__track">' + list(false) + list(true) + '</div>' +
           '</div>';
  };

  BCE.renderers = R;

  /* The host is passed through so a renderer can read its own data-* options
     (the enquiry form uses it to namespace field ids per page). */
  BCE.renderAll = function (scope) {
    (scope || document).querySelectorAll('[data-render]').forEach(function (host) {
      var fn = R[host.getAttribute('data-render')];
      if (fn) host.innerHTML = fn(host);
    });
    if (BCE.paintIcons)    BCE.paintIcons(scope || document);
    if (BCE.observeReveal) BCE.observeReveal(scope || document);
  };
})(window.BCE);
