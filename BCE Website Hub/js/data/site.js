/* ==========================================================================
   BCE - Single source of truth for site content.
   Everything that appears in more than one place lives here: company details,
   navigation, and the six services. Editing a service here updates the nav
   mega-menu, the home grid, the search index and the service page at once.

   Kept ASCII-only on purpose so the file survives any editor or tooling
   encoding; typographic characters belong in the HTML as entities.
   ========================================================================== */

window.BCE = window.BCE || {};

BCE.company = {
  name:      'Bala Construction & Engineering Pte Ltd',
  shortName: 'BCE',
  phone:     '+65 98945223',
  phoneHref: 'tel:+6598945223',
  email:     'balaceplsg@gmail.com',
  emailHref: 'mailto:balaceplsg@gmail.com',
  region:    'Singapore',
  address:   '7 Temasek Boulevard #12-07 Suntec Tower One, Singapore 038987',
  regNo:     'UEN NO: 202413369H',   /* shown in the footer only, under the company name */
  uen:       '202413369H',
  tagline:   'Quality - Innovation - Teamwork - Passion',
  /* Shown on the contact page's location card (Figma 637:1556). Taken from
     the design - confirm with the office before launch. */
  hours:     'MON - SAT 9:00 AM - 7:00 PM',
  /* The live map on the contact page (initGoogleMap): the place it searches
     and the office's position, so it can frame the pin beside the card. */
  mapsQuery: 'Suntec Tower One, 7 Temasek Boulevard, Singapore 038987',
  geo:       { lat: 1.29532, lng: 103.85855 },
  /* The same details in the parts search engines read (initSeo writes them
     into the page as structured data). Keep them matching `address` and
     `hours` above, and the Google Business Profile, word for word. */
  street:    '7 Temasek Boulevard, #12-07 Suntec Tower One',
  postal:    '038987',
  open:      { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], from: '09:00', to: '19:00' },
  /* Footer blurb - kept short; no year count by owner request. */
  blurb:     'Proven experience delivering residential, commercial and industrial ' +
             'projects across Singapore.'
};

/* --------------------------------------------------------------------------
   WhatsApp chat - the floating button (Figma 626:2979), on every page.

   Tapping it opens a chat with BCE (wa.me) with `message` already typed in
   the visitor's box; %s becomes "your services", or "<service> services" on
   a service page. `number` is the company mobile: country code + number,
   digits only, as wa.me requires.

   BCE's welcome reply cannot come from the website - only the account owner
   can send it. Set it once in the WhatsApp Business app on this number:
   Settings > Business tools > Greeting message > on, recipients "Everyone".
   WhatsApp then sends it by itself after a customer's first message, and
   again after 14 days without contact. Suggested greeting:

     Hello, and thank you for contacting Bala Construction & Engineering
     (BCE).

     We are a bizSAFE-certified building services company in Singapore,
     handling aircon, electrical, painting, renovation, waterproofing and
     demolition works for homes and businesses.

     To help us prepare an accurate quotation, please share:
     1. Your name
     2. The service you need
     3. Your property type and area (e.g. 4-room HDB, Tampines)
     4. A few photos of the work area, if you have them

     Our team replies during working hours, Mon - Sat, 9am - 7pm. For
     anything urgent, call us on +65 9894 5223.

   And for Business tools > Away message (outside those hours):

     Thank you for your message. Our office is closed right now (Mon - Sat,
     9am - 7pm). Your enquiry has reached us, and our team will reply as
     soon as we are back.
   -------------------------------------------------------------------------- */
BCE.whatsapp = {
  number:  '6598945223',
  message: 'Hello BCE, I\'d like to enquire about %s.'
};

/* --------------------------------------------------------------------------
   Country codes offered beside Contact Number in the enquiry form. The first
   one is already picked. Add a country by adding a line: code, name, a round
   flag in images/flags, and (also) other words people may search for.
   Singapore's flag is the one in the Figma design; all nine are from the
   EmojiOne set, CC BY 4.0 - see images/flags/CREDITS.txt.
   -------------------------------------------------------------------------- */
BCE.dialCodes = [
  { code: '+65', name: 'Singapore',      flag: 'images/flags/sg.svg', also: 'sg' },
  { code: '+60', name: 'Malaysia',       flag: 'images/flags/my.svg', also: 'my' },
  { code: '+62', name: 'Indonesia',      flag: 'images/flags/id.svg', also: 'id' },
  { code: '+63', name: 'Philippines',    flag: 'images/flags/ph.svg', also: 'ph filipino' },
  { code: '+91', name: 'India',          flag: 'images/flags/in.svg', also: 'in' },
  { code: '+86', name: 'China',          flag: 'images/flags/cn.svg', also: 'cn prc' },
  { code: '+61', name: 'Australia',      flag: 'images/flags/au.svg', also: 'au' },
  { code: '+44', name: 'United Kingdom', flag: 'images/flags/gb.svg', also: 'uk gb britain england' },
  { code: '+1',  name: 'United States',  flag: 'images/flags/us.svg', also: 'us usa america' }
];

/* --------------------------------------------------------------------------
   Where enquiry notifications go.

   A browser cannot send email by itself, so delivery needs a relay or a
   backend. Set ONE of these and submissions are emailed automatically:

     provider: 'web3forms', accessKey: '<your key>'   // web3forms.com, free, no backend
     provider: 'formspree', endpoint: 'https://formspree.io/f/<id>'
     provider: 'custom',    endpoint: 'https://your-api/enquiry'

   Left blank, the form still validates, stores the entry locally and shows the
   confirmation - and offers the visitor a prefilled draft in their mail app so
   nothing is lost. See js/mailer.js.
   -------------------------------------------------------------------------- */
BCE.mail = {
  to:        'balaceplsg@gmail.com',
  provider:  'web3forms',
  accessKey: '8c08dd96-4403-478c-89ba-d133e1bb8a60',
  endpoint:  ''
};

BCE.nav = [
  { label: 'Home',       href: 'index.html' },
  { label: 'Services',   href: 'index.html#services', children: true },
  { label: 'About Us',   href: 'about.html' },
  { label: 'Contact Us', href: 'contact.html' }
];

/* Order matches the Figma home grid (row 1: aircon, demolition, electrical).
   heroImage is the service page's hero photo, at full resolution. The home
   hero's small photo cycles through the same files, so a click can grow the
   picture into the page it opens. heroPos is how far across that small
   frame crops it (Figma 792:1752 holds the aircon one at 26%). The home
   service cards show the same photo and open the same way; cardPos is their
   own crop, where heroPos would cut a person in half.
   thumb is the same photo as image, cropped square at 168px for the two menus
   and the search results; when absent the full image is used.
   keywords are the everyday words people type in the site search for this
   service (initSearch in main.js). Its title, menu line and the rows below are
   searched as well, so only words missing from those need adding.
   seoTitle and seoDesc are what Google shows for the service page: the blue
   link (keep it under 60 characters) and the grey line under it (under 160).
   They name only work listed in that service's rows below. */
BCE.services = [
  {
    slug: 'aircon',
    title: 'Aircon',
    image: 'images/services/aircon.webp',
    thumb: 'images/services/thumb/aircon.webp',
    heroPos: '26%',
    cardPos: '16%',
    heroImage: 'images/services/hero/aircon.webp',
    menuDesc: 'Servicing, installation and repairs for home and office units.',
    keywords: 'air conditioner ac cooling not cold dripping compressor split unit ducted refrigerant cleaning',
    seoTitle: 'Aircon Servicing, Installation & Repair in Singapore | BCE',
    seoDesc:  'Aircon servicing, chemical wash, gas top-up, repair and installation for Singapore homes, plus ACMV and VRF work for businesses. Get a free quote.',
    heroTitle: 'Aircon - Services & Solutions',
    heroLead: "In Singapore\u2019s hot and humid climate, regular servicing is essential to maintain " +
              'cooling performance, prevent sudden breakdowns, and extend the lifespan of your unit.',

    /* Sub-service list (Figma 606:2048). Copy from "BCE service page copy.pdf":
       each service appears once, so the counts differ per trade. The [words]
       in listTitle are the two-line title's quiet lead-in (.title-lead). */
    listTitle: '[We Handle] All Your Aircon Work',
    listLead:  'From a single wall unit to a building-wide ACMV system, we install it properly and keep it running.',
    homes: [
      ['Aircon Installation',      'Split and multi-split units installed by BCA-registered trained installers and test-run at handover.'],
      ['General Servicing',        'Filters, coils, drain pipes and condensing units cleaned and checked, one-off or on a quarterly plan.'],
      ['Chemical Wash & Overhaul', 'Fan coil units chemically washed in place, or dismantled and overhauled when heavily soiled.'],
      ['Aircon Repair',            'Diagnosis and repair of units that do not cool, leak water, trip the breaker or show error codes.'],
      ['Gas Top-Up & Leak Check',  "Refrigerant leaks traced and repaired before R32 or R410A is topped up to the manufacturer\u2019s charge."]
    ],
    commercial: [
      ['ACMV Installation',     'Ducted, VRF and mechanical ventilation systems installed, tested and commissioned to SS 553.'],
      ['VRF System Servicing',  'Servicing, refrigerant checks and fault diagnosis for VRF systems serving multiple indoor units.'],
      ['AHU & FCU Maintenance', 'Filter replacement, coil cleaning, and belt, motor and drain checks for AHUs and FCUs.'],
      ['Maintenance Contracts', 'Monthly or quarterly ACMV maintenance for MCSTs and businesses, with a service report for each visit.']
    ],
  },
  {
    slug: 'demolition',
    title: 'Demolition',
    image: 'images/services/demolition.webp',
    thumb: 'images/services/thumb/demolition.webp',
    heroPos: '72%',
    heroImage: 'images/services/hero/demolition.webp',
    menuDesc: 'Controlled strip-out and structural demolition with full disposal.',
    keywords: 'hacking tear down remove removal dismantle debris rubbish toilet bathroom kitchen',
    seoTitle: 'Demolition, Hacking & Strip-Out Contractor Singapore | BCE',
    seoDesc:  'Wall and floor hacking, carpentry dismantling, strip-out and reinstatement in Singapore, with permits, dust control and licensed disposal. Free quote.',
    heroTitle: 'Demolition - Services & Solutions',
    heroLead: 'Safe, controlled demolition carried out to Singapore site standards, with hoarding, ' +
              'dust control and certified debris disposal handled end to end.',

    listTitle: '[We Handle] All Your Demolition Work',
    listLead:  'From hacking a single wall to stripping out a whole unit, we protect what stays and clear what goes.',
    homes: [
      ['Wall Hacking',          'Non-structural walls hacked under an HDB renovation permit or MCST approval; RC walls stay intact.'],
      ['Floor & Tile Hacking',  'Existing tiles and screed hacked down to the slab, with the HDB permit and wet-area rules observed.'],
      ['Carpentry Dismantling', 'Built-in wardrobes, kitchen cabinets and feature walls dismantled without damage to adjoining finishes.'],
      ['False Ceiling Removal', 'Plasterboard ceilings and cove lighting removed, with electrical points isolated and capped by an LEW.'],
      ['Haulage & Disposal',    'Debris removed by an NEA-licensed general waste collector and disposed of at approved facilities.']
    ],
    commercial: [
      ['Interior Strip-Out',    'Partitions, ceilings, flooring and M&E services stripped out, with hoarding, dust and noise control.'],
      ['Reinstatement Works',   'Leased units reinstated to bare or original condition, as the tenancy agreement requires.'],
      ['Structural Demolition', 'Structural elements removed under BCA-approved plans and permit, to SS 557 and with PE supervision.']
    ],
  },
  {
    slug: 'electrical',
    title: 'Electrical',
    image: 'images/services/electrical.webp',
    thumb: 'images/services/thumb/electrical.webp',
    heroPos: '31%',
    heroImage: 'images/services/hero/electrical.webp',
    menuDesc: 'Licensed wiring, DB upgrades, lighting and fault finding.',
    keywords: 'electrician electric wire power trip tripping blackout socket switch plug light lamp fan ceiling fan water heater circuit breaker fuse led db box',
    seoTitle: 'Electrical Wiring, DB Upgrade & Repair in Singapore | BCE',
    seoDesc:  'Rewiring, DB box and RCCB upgrades, lighting, power points and fault finding for Singapore homes, offices and factories. Every circuit tested. Free quote.',
    heroTitle: 'Electrical - Services & Solutions',
    heroLead: 'Licensed electrical work for homes, offices and industrial units, from new circuits ' +
              'and distribution boards to fault finding and lighting upgrades.',

    listTitle: '[We Handle] All Your Electrical Work',
    listLead:  'From a new power point to a full rewire or switchboard upgrade, every circuit we install is tested before handover.',
    homes: [
      ['Wiring & Rewiring',        'Full or partial rewiring to SS 638, carried out and certified by a Licensed Electrical Worker (LEW).'],
      ['DB Box & RCCB Upgrade',    'Distribution boards replaced with new MCBs and a 30mA RCCB, as EMA requires for all homes.'],
      ['Power & Appliance Points', 'New 13A socket outlets and isolators for aircon, water heater, oven and induction hob.'],
      ['Lighting Installation',    'Ceiling lights, fans, cove and track lighting wired, installed and tested by an LEW.'],
      ['Fault Finding & Repair',   'Tripping, short circuits and power loss traced with insulation resistance tests, then repaired.']
    ],
    commercial: [
      ['Electrical Installation', 'Circuits, cable trays and trunking for office, retail and factory fit-outs, installed to SS 638.'],
      ['Power Supply Upgrade',    'Approved-load increases and three-phase upgrades, with switchboard works and the SP Group application.'],
      ['Emergency Lighting',      'Emergency lights and exit signs installed, tested and maintained to SS 563 and the SCDF Fire Code.'],
      ['Testing & Turn-On',       'LEW inspection and testing, SP Group turn-on, and EMA licensing for non-domestic loads above 45 kVA.'],
      ['Preventive Maintenance',  'Scheduled switchboard inspections and thermal scans, with LEW-in-charge services for licensed premises.']
    ],
  },
  {
    slug: 'painting',
    title: 'Painting',
    image: 'images/services/painting.webp',
    thumb: 'images/services/thumb/painting.webp',
    heroPos: '76%',
    heroImage: 'images/services/hero/painting.webp',
    menuDesc: 'Interior and exterior painting with proper surface prep.',
    keywords: 'painter paint repaint wall ceiling mould mold wallpaper epoxy floor coating texture varnish colour color facade gate',
    seoTitle: 'Interior & Exterior Painting Services Singapore | BCE',
    seoDesc:  'Interior and exterior painting, anti-mould treatment, feature walls and epoxy flooring in Singapore, with proper surface preparation. Get a free quote.',
    heroTitle: 'Painting - Services & Solutions',
    heroLead: 'Interior and exterior painting done the way it lasts: proper preparation, quality ' +
              'coatings, protected furnishings and a genuinely clean finish.',

    listTitle: '[We Handle] All Your Painting Work',
    listLead:  'From a single room to a full building fa\u00e7ade, we prepare every surface properly before the first coat goes on.',
    homes: [
      ['Interior Painting',       'Walls and ceilings patched, sealed and finished with two coats of low-VOC paint, furniture covered.'],
      ['Exterior Painting',       'Weather-resistant coatings for landed homes, with scaffolding erected to MOM work-at-height rules.'],
      ['Anti-Mould Treatment',    'Mould and algae treated with a fungicidal wash, then sealed with anti-fungal, anti-algae paint.'],
      ['Feature & Texture Walls', 'Limewash, sand-texture, stucco and accent colour walls applied for a decorative finish.'],
      ['Metal & Wood Finishes',   'Gates and grilles de-rusted and coated with anti-corrosive primer; timber sanded and varnished.']
    ],
    commercial: [
      ['Repairs & Redecoration', 'Cyclical fa\u00e7ade repairs and redecoration (R&R) for MCSTs and town councils, from certified gondolas.'],
      ['Epoxy Flooring',         'Self-levelling or roller-coat epoxy with an anti-slip finish and line marking for factories and car parks.']
    ],
  },
  {
    slug: 'renovation',
    title: 'Renovation',
    image: 'images/services/renovation.webp',
    thumb: 'images/services/thumb/renovation.webp',
    heroPos: '50%',
    heroImage: 'images/services/hero/renovation.webp',
    menuDesc: 'Full renovation managed from design through to handover.',
    keywords: 'reno remodel interior design hdb bto condo landed kitchen bathroom toilet carpentry carpenter cabinet wardrobe tile tiling flooring vinyl partition false ceiling plumbing office shop door',
    seoTitle: 'HDB, Condo & Office Renovation Contractor Singapore | BCE',
    seoDesc:  'HDB and condo renovation, kitchens, bathrooms, carpentry and office fit-outs in Singapore, run by one team from measurement to handover. Free quote.',
    heroTitle: 'Renovation - Services & Solutions',
    heroLead: 'Complete renovation for homes and workplaces, managed by one team from first ' +
              'measurement through to the final walkthrough.',

    listTitle: '[We Handle] All Your Renovation Work',
    listLead:  'From a kitchen refit to a full office fit-out, we plan the work, coordinate every trade and see it through to handover.',
    homes: [
      ['HDB & Condo Renovation', 'Whole-home renovation, with HDB renovation permits or MCST approvals and deposits handled.'],
      ['Kitchen Renovation',     'Cabinets, quartz or solid-surface tops, tiling, plumbing and electrical points delivered as one job.'],
      ['Bathroom Renovation',    'Waterproofing membrane and ponding test before re-tiling, then new sanitary fittings installed.'],
      ['Carpentry & Built-Ins',  'Wardrobes, kitchen cabinets, TV consoles and study tables built to measure and installed on site.'],
      ['Ceilings & Partitions',  'Plasterboard false ceilings, L-box and cove lighting details, and drywall partitions.'],
      ['Tiling & Flooring',      'Floor and wall tiles, vinyl and screeding, laid with correct falls to floor traps in wet areas.']
    ],
    commercial: [
      ['Office & Retail Fit-Out', 'Offices, shops and F&B units fitted out, with landlord approvals and SCDF fire safety plans via a QP.'],
      ['Addition & Alteration',   'A&A works with BCA structural plans and permit submitted by a QP, plus URA or SCDF approval if needed.']
    ],
  },
  {
    slug: 'waterproofing',
    title: 'Waterproofing',
    image: 'images/services/waterproofing.webp',
    thumb: 'images/services/thumb/waterproofing.webp',
    heroPos: '66%',
    cardPos: '58%',
    heroImage: 'images/services/hero/waterproofing.webp',
    menuDesc: 'Leak tracing and membrane systems for wet areas and roofs.',
    keywords: 'water leak leaking seepage damp drip toilet bathroom roof balcony basement ceiling stain crack grout membrane wall window',
    seoTitle: 'Waterproofing & Leak Repair Services Singapore | BCE',
    seoDesc:  'Leak investigation and waterproofing for toilets, roofs, balconies and planters in Singapore. We trace the source, seal it and test the repair. Free quote.',
    heroTitle: 'Waterproofing - Services & Solutions',
    heroLead: 'Leak investigation and waterproofing for bathrooms, balconies, roofs and planters: ' +
              'treating the cause, not just the stain.',

    listTitle: '[We Handle] All Your Waterproofing Work',
    listLead:  'From a leaking toilet to a basement or roof, we trace the source first, then seal it and test the repair.',
    homes: [
      ['Leak Investigation',      'Ceiling and inter-floor leaks traced by moisture mapping and water tests, with a report for owners or the MCST.'],
      ['Toilet & Wet Areas',      'Membrane laid to SS 637 and ponding-tested before tiling, or existing tiles sealed without hacking.'],
      ['Roof Waterproofing',      'Torch-on bituminous or liquid-applied membranes for RC flat roofs, roof gardens and car porches.'],
      ['Balcony & Planter Boxes', 'Membranes, root barriers and outlet details for balconies, ledges and planter boxes.'],
      ['Crack Injection',         'PU or epoxy resin injected into water-bearing cracks to stop seepage through walls and slabs.'],
      ['External Wall Sealing',   'Wall cracks, window perimeters and joints resealed with sealants and elastomeric coatings.']
    ],
    commercial: [
      ['Basement & Water Tanks',  'Basement walls and slabs waterproofed; water tanks lined with coatings suitable for potable water.'],
      ['Expansion Joint Sealing', 'Failed sealant cut out and movement joints resealed on roofs, podiums and car park decks.']
    ],
  }
];

/* "Other" choice shown last in the form's service and building-type steps
   (and the hero's quick picker). Values match what the old dropdowns sent:
   'other' for services, 'Other' for building types (?type=Other links). */
BCE.otherService  = { slug: 'other', title: 'Others' };
BCE.otherBuilding = { title: 'Other', label: 'Others' };

/* Main contractors BCE has worked for as a subcontractor - home "About"
   strip (Figma 792:1807). Names as text, no logos.
   CONFIRM BEFORE LAUNCH: each company's OK to be named, and that "10+" is
   accurate. Siong Construction and Taksha Engineering are left out until
   their registered names are confirmed (no exact match on ACRA). */
BCE.trustedBuilders = {
  title: 'Trusted by Singapore Builders',
  note:  'Contracted by 10+ builders across Singapore',
  names: [
    'Foong Ah Weng Construction',
    'PQ Builders',
    'Singapore Paints & Contractor',
    'A3 Engineering & Construction',
    'CSM Electrical Trading'
  ]
};

/* ##########################################################################
   OUR RECENT WORK - one job per service page, and the same reviews run
   along the home page's testimonial strip. Two layouts are drawn and the
   MD picks one (Figma 756:2243, "Yet to decide"):
     'photos' - review card beside a before/after slider (Figma 869:1293)
     'words'  - the review alone, large, no photos (Figma 756:2104)
   The site ships 'photos'; the words-only review copy is a build of the
   preview with this flag set to 'words'. */
BCE.recentWorkLayout = 'photos';

/* Customer names and areas are from the MD. Each `job` is one of that
   service's fixed sub-services. The review wording, rating and month are
   DRAFTS written for the layout (ratings mixed 4 and 5 at the owner's
   request, so the strip does not read as all perfect scores): read each review to the customer and get
   their OK (to the words, and to showing their name and area) before
   launch - publishing an invented review as real is a CPFTA risk.
   Photos: "Before After Image/Recent Works Images", encoded to WebP. Each
   pair is registered - same size, same framing - so the slider's line
   crosses one scene (the waterproofing after-shot was shifted 16 x 24 px
   to match its before-shot). The aircon pair is two separate photos, so
   each carries its own crop. `pos` is the object-position for both photos;
   `posBefore` / `posAfter` override it per photo.
   ########################################################################## */
BCE.recentWorks = [
  { service: 'aircon', job: 'Gas Top-Up & Leak Check', tag: 'Residential',
    name: 'Mr Sivashankar', area: 'Yishun', date: 'Nov, 2026', rating: 5,
    before: 'images/works/recent/aircon-before.webp', posBefore: '50% 66%',
    beforeAlt: 'Aircon condensing unit on a condo ledge, before the leak check',
    after: 'images/works/recent/aircon-after.webp', posAfter: '50% 27%',
    afterAlt: 'Condensing unit with pressure gauges and a vacuum pump connected for the gas top-up',
    review: 'Our aircon wasn\'t cooling for weeks. The technician found the leak and fixed it in one visit, and it has been cold ever since.' },
  { service: 'demolition', job: 'Floor & Tile Hacking', tag: 'Residential',
    name: 'Mr Jason', area: 'Tampines', date: 'Oct, 2026', rating: 4,
    before: 'images/works/recent/demolition-before.webp', pos: '50% 62%',
    beforeAlt: 'HDB kitchen with its old wall and floor tiles still in place',
    after: 'images/works/recent/demolition-after.webp',
    afterAlt: 'The same kitchen with the wall and floor tiles hacked off to the screed',
    review: 'The hacking was noisy, as expected, but the team was neat and cleared the debris every day. They also finished on schedule.' },
  { service: 'electrical', job: 'DB Box & RCCB Upgrade', tag: 'Residential',
    name: 'Mr Tajudeen', area: 'Bendemeer', date: 'Nov, 2026', rating: 5,
    before: 'images/works/recent/electrical-before.webp', pos: '50% 38%',
    beforeAlt: 'Exposed wires in the wall where the old distribution board was removed',
    after: 'images/works/recent/electrical-after.webp',
    afterAlt: 'A new distribution board with MCBs and an RCCB mounted on the same wall',
    review: 'Our power kept tripping at home. They changed the DB box in one day and explained everything clearly. The team was very professional.' },
  { service: 'painting', job: 'Interior Painting', tag: 'Residential',
    name: 'Mrs Annabel', area: 'Buona Vista', date: 'Sep, 2026', rating: 4,
    before: 'images/works/recent/painting-before.webp', pos: '50% 55%',
    beforeAlt: 'Living room wall with damp stains and peeling paint',
    after: 'images/works/recent/painting-after.webp',
    afterAlt: 'The same living room wall repainted in sage green',
    review: 'The job took a day longer than planned, but the wall looks brand new. All our furniture was covered, and they cleaned up afterwards.' },
  { service: 'renovation', job: 'Office & Retail Fit-Out', tag: 'Commercial',
    name: 'Mrs Chris Long Chow Chien', area: 'Changi Village', date: 'Sep, 2026', rating: 5,
    before: 'images/works/recent/renovation-before.webp', pos: '50% 60%',
    beforeAlt: 'Office with stained walls and worn flooring',
    after: 'images/works/recent/renovation-after.webp',
    afterAlt: 'The same office with repainted walls and new vinyl flooring',
    review: 'Our office was done over two weekends, so we never had to close. The work finished on time, with no surprise costs.' },
  { service: 'waterproofing', job: 'Balcony & Planter Boxes', tag: 'Residential',
    name: 'Mr Chng Sock Meng', area: 'Bedok', date: 'Oct, 2026', rating: 4,
    before: 'images/works/recent/waterproofing-before.webp', pos: '50% 70%',
    beforeAlt: 'Balcony with water stains on the walls and rainwater pooling on the floor',
    after: 'images/works/recent/waterproofing-after.webp',
    afterAlt: 'The same balcony with a new waterproofing coating laid to the floor trap',
    review: 'Our balcony flooded every time it rained. They fixed it and tested it before handover. It has stayed dry, even after last month\'s heavy rain.' }
];

/* Building types - dark "We Provide For All Building Types" section.
   Labels follow the Singapore benchmark (reports/Singapore construction
   website benchmark.md, section C): "Commercial", not "Commercial Space";
   "Hospitality & Leisure" for "Entertainment"; no peer says "Multistory".
   BCE is a trades contractor, so each line names the trades it brings to
   that building type rather than claiming to build it. Every card shares
   one button, "Get a Free Quote" (renderers.js), which opens the enquiry
   form with the building type set.
   The titles are also the form's building-type options (dropdown.js). */
BCE.buildingTypes = [
  { title: 'Residential',
    image: 'images/building-types/residential.webp',
    desc: 'Renovation, repainting, aircon, rewiring and leak repairs for HDB flats, condos and landed homes, all by one team.' },
  { title: 'High-Rise & Mixed-Use',
    image: 'images/building-types/multistory.webp',
    desc: 'Facade repainting, roof waterproofing and common-area upgrades for condo towers, HDB blocks and mixed developments.' },
  { title: 'Commercial',
    image: 'images/building-types/commercial.webp',
    desc: 'Office and retail fit-outs, reinstatement, aircon and electrical works, scheduled around your business hours.' },
  { title: 'Industrial',
    image: 'images/building-types/industrial.webp',
    desc: 'Industrial painting, roof waterproofing, strip-out and reinstatement works for factories and warehouses, planned around your operations.' },
  { title: 'Institutional',
    image: 'images/building-types/institutional.webp',
    desc: 'Repainting, ACMV servicing and upgrading works for schools, clinics and community buildings, done safely around occupants.' },
  { title: 'Hospitality & Leisure',
    image: 'images/building-types/entertainment.webp',
    desc: 'Refurbishment, aircon and lighting works for hotels, F&B outlets and leisure venues, phased so you can stay open.' }
];

/* How it works timeline (Figma 1:1990 service, 636:1436 home). */
BCE.process = [
  { n: '01', title: 'Request a Service', desc: 'Share your service requirements through our online form or contact our team directly.' },
  { n: '02', title: 'Get Confirmation',  desc: 'Our expert will confirm the schedule, visit your site and provide a clear service quotation.' },
  { n: '03', title: 'Plan & Execute',    desc: 'We plan the work, coordinate the necessary resources and carry out the service as agreed.' },
  { n: '04', title: 'Review',            desc: 'We review the completed work with you, address any outstanding concerns and complete the handover.' }
];

/* ##########################################################################
   HOME TESTIMONIALS - the recent-work reviews above, one per service, so
   the home strip and each service page tell the same story. They carry the
   same DRAFT status: confirm each with its customer before launch
   (Singapore's Consumer Protection (Fair Trading) Act). While the flag
   below is true the strip shows a visible "sample content" notice;
   emptying BCE.recentWorks hides the section.
   ########################################################################## */
/* Notice hidden at the owner's request (Nov 2026). */
BCE.testimonialsAreSamples = false;

BCE.testimonials = BCE.recentWorks.map(function (w) {
  var service = BCE.services.filter(function (s) { return s.slug === w.service; })[0];
  return {
    category: service ? service.title : w.service,
    stars: w.rating,
    name: w.name,
    role: w.tag + ', ' + w.area,
    quote: w.review
  };
});

/* Home FAQ (Figma 495:1320) - the owner's copy (Nov 2026). The section
   renders whatever this list holds, and the first entry opens by default. */
BCE.faqs = [
  { q: 'How can I request a service from BCE?',
    a: 'You can submit your requirements through our contact form or call our team ' +
       'directly to discuss your service needs.' },
  { q: 'How can I contact your team for support?',
    a: 'You can reach us through our contact form, phone number, or email for service ' +
       'enquiries and assistance.' },
  { q: 'How soon can I expect to hear back from your team after submitting an enquiry?',
    a: 'Our team will review your enquiry and get back to you within 24 hours. ' +
       'We\u2019ll discuss your requirements and guide you through the next steps.' },
  { q: 'Do you provide free quotations?',
    a: 'Yes, we will provide you with a free quotation before starting the work. ' +
       'On your approval, we will proceed to the next steps.' },
  { q: 'Do you provide services for both residential and commercial properties?',
    a: 'Yes, BCE caters to residential and commercial service requirements, depending ' +
       'on the type and scope of work.' }
];

/* Google Maps JavaScript API key for the contact page map. With a key, the
   map goes live: the details card rides beside the office pin and the map
   cannot be panned far enough to lose them. Without one, the page uses
   Google's keyless embed instead (no card-on-pin).
   To get a key: Google Cloud console > enable "Maps JavaScript API" > create
   an API key, restrict it to this site's domain (HTTP referrers), paste it here. */
BCE.maps = {
  apiKey: ''
};

/* The fact timeline (Figma 697:2998 home About, 437:1464 About page MD block).
   Each count ticks up to its value on view; the bizSAFE licence closes the row. */
BCE.facts = [
  { label: 'Satisfied Customers', count: 100 },
  { label: 'Successful Projects', count: 20 },
  { label: 'Expert Team Members', count: 10 }
];

/* "Why choose us" band on every service page (Figma 597:1351). Icons are the
   supplied icons8 exports at 100px, shown at 48px. */
BCE.whyChoose = [
  { title: 'Quality',    icon: 'images/why/quality.png',
    desc: 'We maintain high standards of workmanship, using quality materials and careful attention to detail in every project.' },
  { title: 'Teamwork',   icon: 'images/why/teamwork.png',
    desc: 'Our team coordinates every stage of the project to ensure smooth communication and efficient delivery.' },
  { title: 'Innovation', icon: 'images/why/innovation.png',
    desc: 'We adopt practical methods and suitable technologies to deliver effective, lasting solutions.' },
  { title: 'Commitment', icon: 'images/why/commitment.png',
    desc: 'We take pride in our work and remain committed to delivering dependable service and customer satisfaction.' }
];

/* Words from the MD on the About page (Figma 437:1464). The design reads
   "At BEC, we build ec project"; the company is BCE and "ec" is a typo for
   "every", so both are corrected. */
BCE.founder = {
  name:  'Balamurugan',
  role:  'Director',
  quote: 'At BCE, we build every project on trust, quality and commitment. We provide reliable ' +
         'construction and maintenance solutions, with a focus on meeting our customers\u2019 needs ' +
         'and building lasting relationships.'
};

/* The About page now reuses the home page's "We Provide For All Building
   Types" section here, so the Recent Works data, renderer and styles were
   removed. The card photos remain in images/works/ if it is ever restored. */
