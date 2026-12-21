// Pre-seeded Tirupati Quick Services Rate Cards, Arrival SLAs, Inspection Fees & Local FAQs
// Super Admin can edit every item anytime inside CategoriesTab -> Rate Card

const TIRUPATI_LOCALITIES = [
  'KT Road / Central Tirupati',
  'Air Bypass Road',
  'Renigunta Road',
  'Tiruchanur / Padmavathi Puram',
  'SV University / Chandragiri Rd',
  'Balaji Colony / Bairagi Patteda',
  'Korlagunta / Leela Mahal',
  'Alipiri / Kapila Theertham',
  'MR Palli / Avilala',
  'RC Road / TUDA Plots',
  'Karakambadi / Mangalam',
  'Settipalli / Akkarampalle'
];

const QUICK_SERVICE_RATE_CARDS = {
  'ac-repair-service': {
    arrivalSlaText: '30–60 Min Arrival',
    inspectionFeeInr: 199,
    shortIntro: 'Book verified split & window AC repair, foam jet wash, gas refilling, and installation technicians anywhere in Tirupati with live GPS tracking and arrival OTP.',
    seoContent: 'Looking for fast, reliable AC repair and service in Tirupati? ManaCity dispatches verified local AC technicians across KT Road, Air Bypass Road, Renigunta Road, Balaji Colony, Tiruchanur, and SV University areas for all major brands including LG, Daikin, Voltas, Blue Star, Hitachi, Samsung, and Carrier.\n\nWhether your split AC is not cooling, leaking water, making noise, or needs seasonal foam jet servicing and R32/R410A gas refilling, select your exact issue above for transparent starting rates and same-day doorstep arrival.',
    serviceRateCard: [
      { id: 'ac-jet-wash', name: 'Split AC Foam Jet Service', description: 'Deep indoor & outdoor unit high-pressure jet wash, filter & drain clean', pricingMode: 'PRICE', startingPriceInr: 499, durationText: '45 mins', popular: true },
      { id: 'ac-window-service', name: 'Window AC Complete Service', description: 'Full coil wash, blower clean & cooling check', pricingMode: 'PRICE', startingPriceInr: 399, durationText: '40 mins', popular: false },
      { id: 'ac-gas-refill', name: 'AC Gas Refilling (R32 / R410A)', description: 'Leakage check, vacuuming & full refrigerant recharge', pricingMode: 'PRICE', startingPriceInr: 2199, durationText: '60 mins', popular: true },
      { id: 'ac-not-cooling', name: 'AC Not Cooling / Inspection & Repair', description: 'Complete diagnostic check (inspection adjusted in final repair bill)', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'ac-install', name: 'Split AC Installation', description: 'Indoor & outdoor unit mounting, copper piping & drainage connection', pricingMode: 'PRICE', startingPriceInr: 1299, durationText: '90 mins', popular: false },
      { id: 'ac-uninstall', name: 'Split / Window AC Uninstallation', description: 'Safe gas lock & neat removal for shifting', pricingMode: 'PRICE', startingPriceInr: 599, durationText: '45 mins', popular: false }
    ],
    faqs: [
      { question: 'How quickly can an AC technician reach my home in Tirupati?', answer: 'Most verified AC partners arrive within 30 to 60 minutes across central Tirupati, Balaji Colony, Air Bypass Road, and Renigunta Road.' },
      { question: 'Is the ₹199 inspection fee adjusted if I proceed with the repair?', answer: 'Yes, when you confirm the repair or service during the visit, the inspection charge is adjusted into your final bill.' }
    ]
  },

  'electrician': {
    arrivalSlaText: '30 Min Arrival',
    inspectionFeeInr: 149,
    shortIntro: 'Certified local electricians in Tirupati for urgent MCB trips, switchboard fixes, ceiling fan & light installation, inverter wiring, and home electrical faults.',
    seoContent: 'Need an emergency electrician in Tirupati right now? ManaCity connects households, apartments, and shops with verified local electricians for fast, safe electrical repairs.\n\nFrom fixing burnt switchboards, tripping MCBs, and phase fluctuations to installing ceiling fans, geysers, chandeliers, and home inverters, choose your exact electrical task to dispatch a verified pro to your doorstep.',
    serviceRateCard: [
      { id: 'elec-visit', name: 'Power Outage / Fault Inspection', description: 'Urgent MCB trip, fuse, short-circuit or wiring diagnosis', pricingMode: 'PRICE', startingPriceInr: 149, durationText: '30 mins', popular: true },
      { id: 'elec-fan', name: 'Ceiling / Exhaust Fan Installation', description: 'Standard fan assembly, regulator check & mounting', pricingMode: 'PRICE', startingPriceInr: 249, durationText: '30 mins', popular: true },
      { id: 'elec-switchboard', name: 'Switchboard / Socket Replacement', description: 'Replace damaged switch, 16A power socket, or modular plate', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'elec-lights', name: 'LED Tube / Wall Light / Chandelier Fit', description: 'Clean drilling & installation for indoor or balcony lights', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: false },
      { id: 'elec-mcb', name: 'MCB / Distribution Box Repair', description: 'Single/double pole MCB or RCCB replacement', pricingMode: 'PRICE', startingPriceInr: 299, durationText: '45 mins', popular: false },
      { id: 'elec-wiring', name: 'Full Room / New House Wiring', description: 'Site visit & custom quote for new wiring or rewiring', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: [
      { question: 'Do electricians carry spare switches and wires?', answer: 'Technicians carry common fuses, tape, and testers; for specific modular brands (Anchor, Legrand, Havells), they can source parts at actual MRP.' }
    ]
  },

  'plumber': {
    arrivalSlaText: '30–45 Min Arrival',
    inspectionFeeInr: 149,
    shortIntro: 'Fast doorstep plumbers in Tirupati for pipe leakages, tap & mixer fittings, flush tank repair, choked drains, and water motor installation.',
    seoContent: 'Dealing with a leaking pipe, clogged bathroom drain, broken tap, or water motor problem in Tirupati? Book a verified doorstep plumber on ManaCity with transparent starting rates and live arrival updates.',
    serviceRateCard: [
      { id: 'plumb-leak', name: 'Pipe / Tap Leakage Fix', description: 'Urgent leak sealing, washer/spindle change & joint repair', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'plumb-tap', name: 'Tap / Wall Mixer / Shower Fitting', description: 'Install or replace kitchen sink tap, health faucet or mixer', pricingMode: 'PRICE', startingPriceInr: 249, durationText: '30 mins', popular: true },
      { id: 'plumb-drain', name: 'Sink / Bathroom Drainage Unblock', description: 'Clear clogged washbasin, kitchen sink or bathroom drain line', pricingMode: 'PRICE', startingPriceInr: 299, durationText: '45 mins', popular: true },
      { id: 'plumb-flush', name: 'Western Toilet Flush Tank Repair', description: 'Fix continuous water run, siphon or flush valve replacement', pricingMode: 'PRICE', startingPriceInr: 299, durationText: '45 mins', popular: false },
      { id: 'plumb-motor', name: 'Water Motor / Borewell Line Repair', description: 'Motor installation, foot valve & overhead tank line connection', pricingMode: 'PRICE', startingPriceInr: 399, durationText: '60 mins', popular: false }
    ],
    faqs: [
      { question: 'Can I book a plumber urgently for water leakage?', answer: 'Yes, choose "Urgent (Within 1 Hour)" while booking and our dispatch team assigns the nearest available plumber in your Tirupati locality.' }
    ]
  },

  'house-keeping-cleaning': {
    arrivalSlaText: 'Same Day Slot',
    inspectionFeeInr: 0,
    shortIntro: 'Trained house keeping & mechanized deep cleaning teams in Tirupati for full homes, bathrooms, kitchens, sofas, and commercial offices.',
    seoContent: 'Book professional deep cleaning and house keeping in Tirupati for 1BHK/2BHK/3BHK homes, move-in/move-out flats, bathrooms, modular kitchens, and upholstery shampooing using safe, eco-friendly solutions.',
    serviceRateCard: [
      { id: 'clean-bath', name: 'Bathroom Deep Sanitization (1 Bath)', description: 'Hard-water scale removal, tile scrubbing, fittings & glass shine', pricingMode: 'PRICE', startingPriceInr: 449, durationText: '60 mins', popular: true },
      { id: 'clean-kitchen', name: 'Kitchen Deep Degreasing', description: 'Chimney exterior, cabinets, tiles, stove & sink deep clean', pricingMode: 'PRICE', startingPriceInr: 999, durationText: '2 hrs', popular: true },
      { id: 'clean-sofa', name: 'Sofa & Mattress Shampooing', description: 'Injection-extraction vacuuming & stain removal (per 5 seats)', pricingMode: 'PRICE', startingPriceInr: 699, durationText: '60 mins', popular: false },
      { id: 'clean-2bhk', name: 'Full Home Deep Cleaning (2BHK)', description: 'Complete floor machine scrub, fans, windows, kitchen & baths', pricingMode: 'PRICE', startingPriceInr: 2999, durationText: '4–5 hrs', popular: true },
      { id: 'clean-office', name: 'Villa / Office / Post-Construction Clean', description: 'Custom team size & quote based on square footage', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: [
      { question: 'Does the cleaning team bring machines and chemicals?', answer: 'Yes, verified deep cleaning teams bring their own vacuum machines, scrubbing pads, and safe cleaning chemicals.' }
    ]
  },

  'packers-and-movers': {
    arrivalSlaText: 'Free Survey / Same Day',
    inspectionFeeInr: 0,
    shortIntro: 'Safe, verified packers & movers in Tirupati for local house shifting, office relocation, multi-layer bubble packing, and intercity transport.',
    seoContent: 'Planning home shifting inside Tirupati or relocating from Tirupati to Hyderabad, Bangalore, Chennai, or Vijayawada? Get verified quotes and trained loading teams with multi-layer foam & corrugated packing.',
    serviceRateCard: [
      { id: 'pack-local-1bhk', name: 'Local 1BHK Shifting (Within Tirupati)', description: 'Mini-truck + 2 helpers + basic loading & unloading', pricingMode: 'PRICE', startingPriceInr: 2499, durationText: '2–3 hrs', popular: true },
      { id: 'pack-local-2bhk', name: 'Local 2BHK Full Packing & Shifting', description: 'Bubble wrap + carton boxes + truck + trained shifting crew', pricingMode: 'PRICE', startingPriceInr: 4499, durationText: '4–5 hrs', popular: true },
      { id: 'pack-tempo', name: 'Mini Truck / Goods Auto Only', description: 'Point-to-point local goods transport across Tirupati', pricingMode: 'PRICE', startingPriceInr: 799, durationText: '1–2 hrs', popular: false },
      { id: 'pack-intercity', name: 'Intercity Shifting (Hyd / Blr / Chennai)', description: 'Door-to-door insured household & vehicle relocation', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: true },
      { id: 'pack-office', name: 'Office & Commercial Relocation', description: 'Free site inspection & itemized shifting estimate', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: [
      { question: 'Do movers provide carton boxes and bubble wrap?', answer: 'Yes, full packing packages include corrugated sheets, bubble wrap, stretch film, and carton boxes.' }
    ]
  },

  'pest-control': {
    arrivalSlaText: 'Same Day Service',
    inspectionFeeInr: 0,
    shortIntro: 'Safe, odourless pest control treatments in Tirupati for cockroaches, termites, bedbugs, ants, and mosquitoes — safe for kids and pets.',
    seoContent: 'Protect your home or commercial space in Tirupati with odourless herbal gel and government-approved pest control treatments covering cockroaches, anti-termite wood drilling, bedbugs, and rodents.',
    serviceRateCard: [
      { id: 'pest-cockroach', name: 'Cockroach & Ant Gel Treatment (2BHK)', description: 'Odourless herbal gel + kitchen spray (no need to vacate home)', pricingMode: 'PRICE', startingPriceInr: 799, durationText: '45 mins', popular: true },
      { id: 'pest-termite', name: 'Anti-Termite Treatment', description: 'Drill-fill-seal wood & wall protection with warranty', pricingMode: 'PRICE', startingPriceInr: 2499, durationText: '2–3 hrs', popular: true },
      { id: 'pest-bedbug', name: 'Bedbug Complete Eradication', description: '2-round deep mattress, cot & furniture treatment', pricingMode: 'PRICE', startingPriceInr: 1499, durationText: '90 mins', popular: false },
      { id: 'pest-general', name: 'Full Home General Pest Control', description: 'Covers cockroaches, ants, spiders & lizards', pricingMode: 'PRICE', startingPriceInr: 1199, durationText: '60 mins', popular: true },
      { id: 'pest-commercial', name: 'Hotel / Restaurant / Warehouse AMC', description: 'Customized commercial pest management quote', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: [
      { question: 'Is the cockroach gel treatment safe for children and elders?', answer: 'Yes, herbal gel baiting is completely odourless and you do not need to empty kitchen utensils or leave the house.' }
    ]
  },

  'ro-water-purifier-service': {
    arrivalSlaText: 'Same Day / 60 Min',
    inspectionFeeInr: 199,
    shortIntro: 'Verified RO & water purifier technicians in Tirupati for Kent, Aquaguard, Pureit, Livpure & all brands — filter replacement, membrane change, TDS check & AMC.',
    seoContent: 'Get same-day RO water purifier servicing and repair at your doorstep in Tirupati. Our verified technicians carry genuine sediment filters, pre-carbon filters, RO membranes, UV lamps, and booster pumps for Kent, Aquaguard, Pureit, Livpure, AO Smith, and custom RO systems.\n\nSelect your exact RO requirement below to receive transparent starting rates, live technician tracking, and a free water TDS test.',
    serviceRateCard: [
      { id: 'ro-service', name: 'RO Routine Service & TDS Check', description: 'Tank sanitization, internal tubing flush, TDS check & pressure test', pricingMode: 'PRICE', startingPriceInr: 399, durationText: '40 mins', popular: true },
      { id: 'ro-filter-kit', name: 'Complete Filter & Membrane Replacement', description: 'Sediment + Carbon + RO Membrane + Post-Carbon kit', pricingMode: 'PRICE', startingPriceInr: 1499, durationText: '60 mins', popular: true },
      { id: 'ro-repair', name: 'Water Leakage / Low Flow / Motor Repair', description: 'Inspection & fault diagnosis (adjusted in repair bill)', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'ro-install', name: 'New RO Installation / Uninstallation', description: 'Wall mounting, inlet valve fitting & reject pipe setup', pricingMode: 'PRICE', startingPriceInr: 499, durationText: '45 mins', popular: false },
      { id: 'ro-amc', name: 'Annual Maintenance Contract (AMC)', description: '1-year comprehensive filter & service plan quote', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: '1 Year', popular: false }
    ],
    faqs: [
      { question: 'Which RO water purifier brands do technicians service in Tirupati?', answer: 'Technicians service Kent, Aquaguard, Eureka Forbes, Pureit, Livpure, Blue Star, AO Smith, Havells, and all local assembled RO systems.' },
      { question: 'Will the technician check my water TDS level?', answer: 'Yes, every RO service visit includes a digital TDS meter reading before and after servicing.' }
    ]
  },

  'carpenter': {
    arrivalSlaText: '45–60 Min Arrival',
    inspectionFeeInr: 149,
    shortIntro: 'Skilled carpenters in Tirupati for door lock fixes, hinges, bed & wardrobe repairs, curtain rods, modular kitchen repairs, and custom woodwork.',
    seoContent: 'Book experienced doorstep carpenters in Tirupati for quick furniture fixes, main door latch/lock replacements, hydraulic hinge installs, and custom cupboard work.',
    serviceRateCard: [
      { id: 'carp-lock', name: 'Door Lock / Handle / Latch Repair', description: 'Fix jammed locks or install new mortise/godrej lock', pricingMode: 'PRICE', startingPriceInr: 249, durationText: '30 mins', popular: true },
      { id: 'carp-hinge', name: 'Cupboard / Wardrobe Hinge & Channel Fix', description: 'Replace drawer channels, cabinet hinges or magnet catches', pricingMode: 'PRICE', startingPriceInr: 249, durationText: '40 mins', popular: true },
      { id: 'carp-furniture', name: 'Bed / Chair / Table Assembly & Repair', description: 'New flat-pack furniture assembly or creaking bed repair', pricingMode: 'PRICE', startingPriceInr: 399, durationText: '60 mins', popular: false },
      { id: 'carp-curtain', name: 'Curtain Rod / Wall Shelf / Mirror Drill', description: 'Clean wall drilling & secure bracket installation', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: false },
      { id: 'carp-custom', name: 'Custom Modular Woodwork / New Doors', description: 'Site measurement & custom carpentry quote', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: []
  },

  'painting-waterproofing': {
    arrivalSlaText: 'Free Site Inspection',
    inspectionFeeInr: 0,
    shortIntro: 'Verified house painters & waterproofing specialists in Tirupati for interior/exterior repainting, wall putty, textures, and terrace damp-proof coatings.',
    seoContent: 'Transform your home or commercial property in Tirupati with skilled painters using Asian Paints, Berger, or Dulux finishes plus Dr. Fixit terrace waterproofing.',
    serviceRateCard: [
      { id: 'paint-inspection', name: 'Free Home Measurement & Painting Quote', description: 'Laser measurement + shade consultation + itemized estimate', pricingMode: 'PRICE', startingPriceInr: 0, durationText: '30 mins', popular: true },
      { id: 'paint-1room', name: 'Single Room Express Repainting', description: '2 coats emulsion with furniture masking & cleanup', pricingMode: 'PRICE', startingPriceInr: 2999, durationText: '1 Day', popular: true },
      { id: 'paint-waterproof', name: 'Terrace / Bathroom Damp Waterproofing', description: 'Crack filling + elastomeric waterproof membrane coating', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: '1–2 Days', popular: true },
      { id: 'paint-fullhome', name: 'Full 2BHK / 3BHK Interior & Exterior Paint', description: 'Complete putty, primer & luxury emulsion package', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: '3–5 Days', popular: false }
    ],
    faqs: []
  },

  'washing-machine-repair': {
    arrivalSlaText: 'Same Day / 60 Min',
    inspectionFeeInr: 199,
    shortIntro: 'Doorstep washing machine repair in Tirupati for front-load, top-load, and semi-automatic models across LG, Samsung, IFB, Bosch, and Whirlpool.',
    seoContent: 'Fix spin issues, water drainage blockages, drum noise, inlet valve faults, and PCB errors right at your home in Tirupati with verified appliance technicians.',
    serviceRateCard: [
      { id: 'wm-check', name: 'Washing Machine Inspection & Diagnosis', description: 'Full error-code & electrical check (adjusted in repair)', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'wm-drain', name: 'Water Not Draining / Spinning Fix', description: 'Drain pump, belt or blockage clearing', pricingMode: 'PRICE', startingPriceInr: 449, durationText: '45 mins', popular: true },
      { id: 'wm-descaling', name: 'Drum Descaling & Deep Service', description: 'Remove hard-water lime deposits & odor', pricingMode: 'PRICE', startingPriceInr: 599, durationText: '60 mins', popular: false },
      { id: 'wm-pcb', name: 'PCB / Motor / Drum Bearing Repair', description: 'Brand-specific spare quote after inspection', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: []
  },

  'refrigerator-repair': {
    arrivalSlaText: 'Same Day / 60 Min',
    inspectionFeeInr: 199,
    shortIntro: 'Same-day single-door, double-door & side-by-side fridge repair in Tirupati — cooling fix, gas charging, thermostat, relay & compressor service.',
    seoContent: 'Refrigerator not cooling or freezer frosting over? Book a verified Tirupati fridge technician for fast doorstep diagnosis and genuine spare replacement.',
    serviceRateCard: [
      { id: 'fridge-check', name: 'Fridge Not Cooling — Inspection', description: 'Thermostat, relay, defrost & compressor diagnosis', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'fridge-gas', name: 'Refrigerator Gas Charging', description: 'Leak seal, flushing & R134a/R600a gas refill', pricingMode: 'PRICE', startingPriceInr: 1499, durationText: '60 mins', popular: true },
      { id: 'fridge-gasket', name: 'Door Gasket / Thermostat Replacement', description: 'Restore airtight cooling seal & temperature control', pricingMode: 'PRICE', startingPriceInr: 599, durationText: '45 mins', popular: false },
      { id: 'fridge-comp', name: 'Compressor / Inverter PCB Repair', description: 'Estimate after inspection with warranty on spare', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: []
  },

  'cctv-security-installation': {
    arrivalSlaText: 'Same Day Site Visit',
    inspectionFeeInr: 0,
    shortIntro: 'Complete HD & Wi-Fi CCTV camera installation, DVR/NVR setup, mobile viewing configuration, and repair for homes, apartments & shops in Tirupati.',
    seoContent: 'Secure your home, shop, or office in Tirupati with Hikvision, CP Plus, and Dahua CCTV camera systems, neat cabling, night-vision cameras, and instant smartphone viewing.',
    serviceRateCard: [
      { id: 'cctv-wifi', name: 'Single Wi-Fi Smart Camera Setup', description: 'Mounting, SD card setup & smartphone app pairing', pricingMode: 'PRICE', startingPriceInr: 499, durationText: '45 mins', popular: true },
      { id: 'cctv-4cam', name: '4-Camera HD CCTV Full Package', description: '4 Cameras + DVR + Hard Disk + Cabling + Mobile View', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: '3–4 hrs', popular: true },
      { id: 'cctv-repair', name: 'Existing CCTV Repair / Mobile View Fix', description: 'Fix offline DVR, cable cut, power supply or app view', pricingMode: 'PRICE', startingPriceInr: 349, durationText: '45 mins', popular: true },
      { id: 'cctv-site', name: 'Apartment / Commercial Security Survey', description: 'Free site inspection & custom quotation', pricingMode: 'PRICE', startingPriceInr: 0, durationText: '30 mins', popular: false }
    ],
    faqs: []
  },

  'inverter-battery-service': {
    arrivalSlaText: '45–60 Min Arrival',
    inspectionFeeInr: 199,
    shortIntro: 'Doorstep inverter installation, battery backup check, distilled water top-up, and old battery exchange in Tirupati for Luminous, Exide, Amaron & Microtek.',
    seoContent: 'Ensure uninterrupted home power backup in Tirupati with fast inverter wiring, battery health testing, and same-day replacement delivery.',
    serviceRateCard: [
      { id: 'inv-check', name: 'Inverter / Battery Backup Inspection', description: 'Gravity test, charging voltage check & terminal clean', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'inv-install', name: 'New Inverter & Battery Installation', description: 'Complete inverter wiring & single/double battery setup', pricingMode: 'PRICE', startingPriceInr: 599, durationText: '60 mins', popular: true },
      { id: 'inv-water', name: 'Battery Distilled Water Top-Up & Service', description: 'Terminal desulphation, petroleum jelly & water fill', pricingMode: 'PRICE', startingPriceInr: 249, durationText: '30 mins', popular: false },
      { id: 'inv-swap', name: 'Old Battery Exchange / New Purchase', description: 'Instant quote with old battery buyback value', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Same Day', popular: false }
    ],
    faqs: []
  },

  'water-tank-cleaning': {
    arrivalSlaText: 'Same Day Slot',
    inspectionFeeInr: 0,
    shortIntro: 'Hygienic 6-stage mechanized overhead tank and underground sump cleaning in Tirupati with high-pressure jet wash and antibacterial sanitization.',
    seoContent: 'Keep your family safe from waterborne bacteria with professional mechanized overhead syntax tank and underground sump cleaning across Tirupati.',
    serviceRateCard: [
      { id: 'tank-1000', name: 'Overhead Tank Clean (Up to 1,000 L)', description: 'Dewatering, sludge removal, high-pressure jet & UV/antibacterial wash', pricingMode: 'PRICE', startingPriceInr: 599, durationText: '45 mins', popular: true },
      { id: 'tank-2000', name: 'Overhead Tank Clean (1,500–2,000 L)', description: 'Complete 6-stage mechanized sanitization', pricingMode: 'PRICE', startingPriceInr: 899, durationText: '60 mins', popular: true },
      { id: 'tank-sump', name: 'Underground Sump Cleaning', description: 'Submersible dewatering, wall scrub & chlorine disinfection', pricingMode: 'PRICE', startingPriceInr: 999, durationText: '75 mins', popular: true },
      { id: 'tank-apt', name: 'Apartment Bulk Tank & Sump Package', description: 'Custom quote for multi-tank apartments & hostels', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: 'Custom', popular: false }
    ],
    faqs: []
  },

  'geyser-solar-heater-repair': {
    arrivalSlaText: '45–60 Min Arrival',
    inspectionFeeInr: 199,
    shortIntro: 'Fast repair and installation in Tirupati for electric storage geysers, instant geysers, gas geysers, and rooftop solar water heaters.',
    seoContent: 'Geyser not heating, leaking, or tripping power? Book verified Tirupati geyser & solar water heater technicians for heating element, thermostat, and descaling services.',
    serviceRateCard: [
      { id: 'gey-check', name: 'Geyser Not Heating — Inspection', description: 'Element, thermostat & power cord check', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '30 mins', popular: true },
      { id: 'gey-install', name: 'New Electric / Gas Geyser Installation', description: 'Wall mounting + inlet/outlet flexible pipe connection', pricingMode: 'PRICE', startingPriceInr: 449, durationText: '45 mins', popular: true },
      { id: 'gey-element', name: 'Heating Element / Thermostat Change', description: 'Labour + testing (spare at actuals)', pricingMode: 'PRICE', startingPriceInr: 399, durationText: '45 mins', popular: false },
      { id: 'gey-solar', name: 'Rooftop Solar Water Heater Service', description: 'Tube cleaning, descaling & leakage repair', pricingMode: 'ENQUIRE', startingPriceInr: null, durationText: '60–90 mins', popular: true }
    ],
    faqs: []
  },

  'doorstep-car-bike-wash': {
    arrivalSlaText: 'At-Home Slot (60 Min)',
    inspectionFeeInr: 0,
    shortIntro: 'Convenient doorstep foam car wash, interior vacuuming, dashboard polish, and bike detailing right at your home or apartment parking in Tirupati.',
    seoContent: 'Skip the car wash queue! Book a trained doorstep car & bike detailing crew in Tirupati equipped with portable pressure washers, snow foam, microfiber towels, and interior vacuum cleaners.',
    serviceRateCard: [
      { id: 'wash-hatch', name: 'Hatchback / Sedan Complete Foam Wash', description: 'Exterior snow foam + interior vacuum + tyre & dashboard polish', pricingMode: 'PRICE', startingPriceInr: 499, durationText: '45 mins', popular: true },
      { id: 'wash-suv', name: 'SUV / 7-Seater Complete Foam Wash', description: 'Full exterior foam wash + interior vacuum & dressing', pricingMode: 'PRICE', startingPriceInr: 649, durationText: '60 mins', popular: true },
      { id: 'wash-interior', name: 'Deep Interior Dry Clean & Seat Wash', description: 'Roof, seats, carpets & AC vent sanitization', pricingMode: 'PRICE', startingPriceInr: 1299, durationText: '2 hrs', popular: false },
      { id: 'wash-bike', name: 'Bike / Scooter Foam Wash & Polish', description: 'Foam wash, chain area clean & matte/gloss polish', pricingMode: 'PRICE', startingPriceInr: 199, durationText: '25 mins', popular: true }
    ],
    faqs: []
  }
};

module.exports = {
  TIRUPATI_LOCALITIES,
  QUICK_SERVICE_RATE_CARDS
};
