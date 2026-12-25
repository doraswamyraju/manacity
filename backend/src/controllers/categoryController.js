const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { TIRUPATI_LOCALITIES, QUICK_SERVICE_RATE_CARDS } = require('../data/quickServiceRateCards');

const slugify = (text = '') =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const parseStringArray = (val) => {
  if (Array.isArray(val)) {
    return val.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const parseRateCard = (val) => {
  if (!val) return [];
  let arr = val;
  if (typeof val === 'string') {
    try {
      arr = JSON.parse(val);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item) => item && String(item.name || '').trim())
    .map((item, idx) => ({
      id: String(item.id || `task-${idx + 1}`).trim(),
      name: String(item.name).trim(),
      description: String(item.description || '').trim(),
      pricingMode: item.pricingMode === 'ENQUIRE' ? 'ENQUIRE' : 'PRICE',
      startingPriceInr:
        item.pricingMode === 'ENQUIRE' || item.startingPriceInr === '' || item.startingPriceInr === null || item.startingPriceInr === undefined
          ? null
          : Number(item.startingPriceInr),
      durationText: String(item.durationText || '').trim(),
      popular: Boolean(item.popular)
    }));
};

const hasActiveLiveTracking = (bg) => {
  if (!bg || bg.isAllotted === false) return false;
  const sub = Array.isArray(bg.subscriptions) ? bg.subscriptions[0] : null;
  if (!sub || !sub.hasLiveTracking) return false;
  if (sub.liveTrackingExpiresAt && new Date(sub.liveTrackingExpiresAt) <= new Date()) return false;
  return true;
};

const hasActiveProPlan = (bg) => {
  if (!bg || bg.isAllotted === false) return false;
  if (!Array.isArray(bg.subscriptions)) return false;
  return bg.subscriptions.some(
    (s) => s.status === 'ACTIVE' && String(s.tier || 'FREE').toUpperCase() !== 'FREE'
  );
};
const parseFaqs = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .filter((f) => f && (f.question || f.answer))
      .map((f) => ({
        question: String(f.question || '').trim(),
        answer: String(f.answer || '').trim()
      }));
  }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

// Default Hero Categories (seeded automatically if Category collection is empty)
const DEFAULT_CATEGORIES = [
  {
    name: 'Corporate & Soft Skills Trainers',
    shortName: 'Corporate Trainers',
    slug: 'corporate-soft-skills-trainers',
    subtitle: 'Soft Skills, AI & Leadership',
    description: 'Verified corporate training agencies, soft skills coaches, leadership facilitators, and AI workplace trainers in Tirupati.',
    subcategories: [
      'Corporate Training Programs',
      'Soft Skills & Personality Development',
      'Communication & Spoken English',
      'Public Speaking & Presentation Skills',
      'Leadership & Managerial Skills',
      'Team Building & Employee Engagement',
      'Campus to Corporate & Placement Training',
      'POSH, Diversity & HR Training',
      'AI & Generative AI Training for Employees',
      'Sales, Negotiation & Customer Service'
    ],
    thumbnailUrl: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&auto=format&fit=crop&q=80',
    accentColor: '#2563eb',
    city: 'tirupati',
    sortOrder: 1,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Best Corporate & Soft Skills Trainers in Tirupati',
    metaTitle: 'Top Corporate Trainers & Soft Skills Training in Tirupati | ManaCity',
    metaDescription: 'Find verified corporate training agencies, soft skills trainers, leadership coaches, campus-to-corporate & AI workplace workshops in Tirupati. Request free quotes on ManaCity.',
    shortIntro: 'Compare verified corporate training agencies, executive coaches, and soft skills facilitators in Tirupati for in-house workshops, campus-to-corporate programs, and AI workplace upskilling.',
    seoContent:
      'Looking for reliable corporate trainers and soft skills training institutes in Tirupati? ManaCity connects HR managers, business owners, colleges, and institutions with verified corporate training agencies delivering customized workshops across leadership development, business communication, spoken English, emotional intelligence, team building, POSH compliance, and AI literacy (ChatGPT & Gemini for workplace productivity).\n\nWhether you need a one-day corporate workshop, an outdoor team-building retreat, campus-to-corporate placement training for college students, or ongoing executive coaching for first-time managers, you can compare local trainers, inspect their specializations, and request tailored quotes directly.',
    seoKeywords: [
      'corporate trainer in tirupati',
      'soft skills trainer in tirupati',
      'corporate training programs',
      'communication skills training',
      'leadership development training',
      'campus to corporate training',
      'posh awareness training',
      'ai literacy training for employees',
      'chatgpt training for employees',
      'team building workshops'
    ],
    faqs: [
      {
        question: 'What types of corporate training programs are available in Tirupati?',
        answer: 'Verified trainers in Tirupati offer soft skills training, business communication, spoken English, leadership & managerial coaching, team building workshops, POSH awareness, campus-to-corporate placement training, sales & negotiation, and AI/Generative AI workplace productivity workshops.'
      },
      {
        question: 'Can we book customized one-day or in-house corporate workshops?',
        answer: 'Yes. Most corporate training agencies listed on ManaCity conduct customized one-day workshops, multi-day employee development programs, and both in-house (offline) and online corporate training sessions.'
      },
      {
        question: 'How do I get pricing for a corporate training batch?',
        answer: 'Pricing depends on batch size, duration, customization, and mode (online/offline). Click Enquire or Request Quote on any trainer profile to receive tailored proposals.'
      }
    ]
  },
  {
    name: 'Open Plots & Real Estate',
    shortName: 'Open Plots',
    slug: 'real-estate',
    subtitle: 'Plots, Villas & Agents',
    description: 'TUDA-approved open plots, residential ventures, villas, and verified real estate developers in Tirupati.',
    subcategories: ['TUDA Approved Open Plots', 'Residential Villas', 'Apartments & Flats', 'Commercial Spaces', 'Property Consultants'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&auto=format&fit=crop&q=80',
    accentColor: '#9333ea',
    city: 'tirupati',
    sortOrder: 2,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Open Plots & Real Estate in Tirupati',
    metaTitle: 'TUDA Approved Open Plots & Real Estate in Tirupati | ManaCity',
    metaDescription: 'Explore verified TUDA-approved open plots, residential ventures, and real estate developers in Tirupati.',
    shortIntro: 'Discover verified TUDA-approved open plots, gated ventures, and trusted real estate developers around Tirupati.',
    seoKeywords: ['open plots in tirupati', 'tuda approved plots tirupati', 'real estate tirupati', 'villas in tirupati'],
    faqs: []
  },
  {
    name: 'Digital Marketing',
    shortName: 'Digital Marketing',
    slug: 'digital-marketing',
    subtitle: 'SEO, Ads & Branding',
    description: 'Local SEO agencies, Google & Meta Ads specialists, social media managers, and web development studios.',
    subcategories: ['Local SEO', 'Google Ads', 'Social Media Marketing', 'Web Development', 'Branding'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&auto=format&fit=crop&q=80',
    accentColor: '#0ea5e9',
    city: 'tirupati',
    sortOrder: 3,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Digital Marketing Agencies in Tirupati',
    metaTitle: 'Best Digital Marketing Agencies in Tirupati | ManaCity',
    metaDescription: 'Find verified digital marketing, SEO, Google Ads, and social media agencies in Tirupati.',
    seoKeywords: ['digital marketing tirupati', 'seo agency tirupati', 'social media marketing tirupati'],
    faqs: []
  },
  {
    name: 'Auditor / CA / Tax Consultant',
    shortName: 'CA & Tax',
    slug: 'auditor-ca-tax-consultant',
    subtitle: 'GST, ITR & Audit',
    description: 'Chartered Accountants, GST filing experts, ITR consultants, and statutory auditors.',
    subcategories: ['ITR Filing', 'GST Return', 'Statutory Audit', 'Company Registration', 'ROC Compliance'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&auto=format&fit=crop&q=80',
    accentColor: '#059669',
    city: 'tirupati',
    sortOrder: 4,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Chartered Accountants & Tax Consultants in Tirupati',
    metaTitle: 'Best CA & Tax Consultants in Tirupati | ManaCity',
    metaDescription: 'Connect with verified Chartered Accountants, GST practitioners, and tax auditors in Tirupati.',
    seoKeywords: ['ca in tirupati', 'tax consultant tirupati', 'gst filing tirupati'],
    faqs: []
  },
  {
    name: 'Clinics & Health',
    shortName: 'Doctors',
    slug: 'doctors',
    subtitle: 'Hospitals & Specialists',
    description: 'Multi-specialty hospitals, dental clinics, diagnostic labs, and specialist doctors.',
    subcategories: ['General Physicians', 'Dental Clinics', 'Diagnostics', 'Orthopedics', 'Pediatrics'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=400&auto=format&fit=crop&q=80',
    accentColor: '#0284c7',
    city: 'tirupati',
    sortOrder: 5,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Doctors & Clinics in Tirupati',
    seoKeywords: ['doctors in tirupati', 'clinics in tirupati', 'hospitals tirupati'],
    faqs: []
  },
  {
    name: 'Restaurants & Food',
    shortName: 'Restaurants',
    slug: 'restaurants',
    subtitle: 'Dining & Local Food',
    description: 'Family restaurants, cafes, bakeries, and catering services across Tirupati.',
    subcategories: ['Fine Dining', 'Veg Restaurants', 'Cafes & Bakeries', 'Catering'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&auto=format&fit=crop&q=80',
    accentColor: '#f97316',
    city: 'tirupati',
    sortOrder: 6,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Best Restaurants & Cafes in Tirupati',
    seoKeywords: ['restaurants in tirupati', 'best food tirupati', 'cafes in tirupati'],
    faqs: []
  },
  {
    name: 'Hotels & Lodging',
    shortName: 'Hotels',
    slug: 'hotels',
    subtitle: 'Stays & Resorts',
    description: 'Hotels, pilgrim lodges, resorts, and serviced stays near Tirupati & Tirumala.',
    subcategories: ['Luxury Hotels', 'Budget Stays', 'Resorts', 'Function Halls'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&auto=format&fit=crop&q=80',
    accentColor: '#0d9488',
    city: 'tirupati',
    sortOrder: 7,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Hotels & Stays in Tirupati',
    seoKeywords: ['hotels in tirupati', 'stays near tirumala', 'resorts tirupati'],
    faqs: []
  },
  {
    name: 'Travel & Cabs',
    shortName: 'Travel & Cabs',
    slug: 'travel',
    subtitle: 'Taxis & Tour Packages',
    description: 'Verified cab rentals, Tirumala darshan packages, airport transfers, and travel agencies.',
    subcategories: ['Local Taxi', 'Outstation Cabs', 'Tour Packages', 'Self-Drive Rentals'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=400&auto=format&fit=crop&q=80',
    accentColor: '#3b82f6',
    city: 'tirupati',
    sortOrder: 8,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Taxi Services & Travel Agencies in Tirupati',
    seoKeywords: ['taxi service tirupati', 'cab rentals tirupati', 'travel agency tirupati'],
    faqs: []
  },
  {
    name: 'Home Services',
    shortName: 'Home Services',
    slug: 'home-services',
    subtitle: 'AC, Plumber & Electrical',
    description: 'Verified electricians, plumbers, AC technicians, pest control, and home repair experts.',
    subcategories: ['AC Repair', 'Electricians', 'Plumbers', 'Pest Control', 'Deep Cleaning'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&auto=format&fit=crop&q=80',
    accentColor: '#16a34a',
    city: 'tirupati',
    sortOrder: 9,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Home Services & Repairs in Tirupati',
    seoKeywords: ['ac repair tirupati', 'electrician tirupati', 'plumber tirupati'],
    faqs: []
  },
  {
    name: 'Education & Coaching',
    shortName: 'Education',
    slug: 'education',
    subtitle: 'Schools & Institutes',
    description: 'Schools, coaching centers, competitive exam academies, and skill institutes.',
    subcategories: ['Coaching Centers', 'Spoken English', 'IT Training', 'Schools & Colleges'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=400&auto=format&fit=crop&q=80',
    accentColor: '#d97706',
    city: 'tirupati',
    sortOrder: 10,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Education & Coaching Institutes in Tirupati',
    seoKeywords: ['coaching centers tirupati', 'institutes in tirupati'],
    faqs: []
  },
  {
    name: 'Beauty & Spa',
    shortName: 'Beauty & Spa',
    slug: 'beauty',
    subtitle: 'Salons & Wellness',
    description: 'Unisex salons, bridal makeup artists, skin studios, and wellness spas.',
    subcategories: ['Hair Salons', 'Bridal Makeup', 'Spa & Massage', 'Skin Care'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400&auto=format&fit=crop&q=80',
    accentColor: '#ec4899',
    city: 'tirupati',
    sortOrder: 11,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Beauty Salons & Spas in Tirupati',
    seoKeywords: ['beauty parlour tirupati', 'salons in tirupati', 'bridal makeup tirupati'],
    faqs: []
  },
  {
    name: 'Automotive',
    shortName: 'Automotive',
    slug: 'automotive',
    subtitle: 'Car, Bike & Service',
    description: 'Car detailing, multi-brand garages, bike service centers, and tyre dealers.',
    subcategories: ['Car Servicing', 'Car Detailing', 'Bike Repair', 'Tyres & Batteries'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=400&auto=format&fit=crop&q=80',
    accentColor: '#4f46e5',
    city: 'tirupati',
    sortOrder: 12,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: true,
    h1Title: 'Automotive & Car Services in Tirupati',
    seoKeywords: ['car service tirupati', 'car detailing tirupati', 'bike repair tirupati'],
    faqs: []
  }
];

// Default Quick Services (Instant Doorstep / Urgent Services Spotlight in Hero)
const DEFAULT_QUICK_SERVICES = [
  {
    name: 'AC Repair & Service',
    shortName: 'AC Repair',
    slug: 'ac-repair-service',
    subtitle: 'Gas Refill, Jet Wash & Install',
    description: 'Verified AC technicians in Tirupati for split/window AC servicing, gas refilling, installation, and uninstallation.',
    subcategories: ['AC Jet Wash', 'AC Gas Refill', 'AC Installation', 'AC Uninstallation', 'PCB Repair'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format&fit=crop&q=80',
    accentColor: '#0284c7',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Most Booked',
    city: 'tirupati',
    sortOrder: 1,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Best AC Repair & Service Technicians in Tirupati',
    metaTitle: 'AC Repair & Service in Tirupati | Fast Doorstep Technicians - ManaCity',
    metaDescription: 'Book verified AC repair, gas refill, jet wash, and installation technicians in Tirupati with fast doorstep arrival.',
    seoKeywords: ['ac repair tirupati', 'ac service tirupati', 'ac gas refill tirupati', 'split ac installation tirupati'],
    faqs: []
  },
  {
    name: 'Electrician',
    shortName: 'Electrician',
    slug: 'electrician',
    subtitle: 'Wiring, Fans, MCB & Inverter',
    description: 'Certified local electricians in Tirupati for urgent power issues, fan/light fitting, switchboard repair, and home wiring.',
    subcategories: ['Switchboard Repair', 'Fan & Light Install', 'House Wiring', 'MCB & Fuse Fix', 'Inverter Setup'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=500&auto=format&fit=crop&q=80',
    accentColor: '#f59e0b',
    displaySection: 'QUICK_SERVICE',
    badgeText: '30 Min Arrival',
    city: 'tirupati',
    sortOrder: 2,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Verified Electricians Near You in Tirupati',
    seoKeywords: ['electrician in tirupati', 'emergency electrician tirupati', 'home wiring tirupati'],
    faqs: []
  },
  {
    name: 'Plumber',
    shortName: 'Plumber',
    slug: 'plumber',
    subtitle: 'Leaks, Taps, Motors & Fittings',
    description: 'Fast plumbing repair for pipe leakages, tap replacements, bathroom fittings, drainage blocks, and overhead tank motors.',
    subcategories: ['Leakage Repair', 'Tap & Mixer Fitting', 'Drainage Unblock', 'Water Motor Repair', 'Tank Fittings'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=500&auto=format&fit=crop&q=80',
    accentColor: '#0ea5e9',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Urgent Fix',
    city: 'tirupati',
    sortOrder: 3,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Trusted Plumbers in Tirupati',
    seoKeywords: ['plumber in tirupati', 'pipe leak repair tirupati', 'bathroom plumbing tirupati'],
    faqs: []
  },
  {
    name: 'House Keeping & Deep Cleaning',
    shortName: 'House Keeping',
    slug: 'house-keeping-cleaning',
    subtitle: 'Full Home, Sofa & Bathroom Clean',
    description: 'Professional house keeping, full-home deep cleaning, kitchen degreasing, bathroom sanitization, and sofa shampooing.',
    subcategories: ['Full Home Deep Clean', 'Bathroom Cleaning', 'Kitchen Cleaning', 'Sofa & Carpet Wash', 'Office Housekeeping'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=500&auto=format&fit=crop&q=80',
    accentColor: '#10b981',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Deep Clean',
    city: 'tirupati',
    sortOrder: 4,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'House Keeping & Home Deep Cleaning in Tirupati',
    seoKeywords: ['house keeping tirupati', 'home deep cleaning tirupati', 'sofa cleaning tirupati'],
    faqs: []
  },
  {
    name: 'Shifting (Packers & Movers)',
    shortName: 'Packers & Movers',
    slug: 'packers-and-movers',
    subtitle: 'Home, Office & Local Shifting',
    description: 'Safe home shifting, office relocation, multi-layer packing, loading/unloading, and mini-truck transport in Tirupati.',
    subcategories: ['Home Shifting', 'Office Relocation', 'Local Tempo Shifting', 'Intercity Packers & Movers', 'Vehicle Transport'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1600518464441-9154a4dea21b?w=500&auto=format&fit=crop&q=80',
    accentColor: '#7c3aed',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Safe Shifting',
    city: 'tirupati',
    sortOrder: 5,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Best Packers & Movers for Shifting in Tirupati',
    seoKeywords: ['packers and movers tirupati', 'house shifting tirupati', 'local shifting tirupati'],
    faqs: []
  },
  {
    name: 'Pest Control',
    shortName: 'Pest Control',
    slug: 'pest-control',
    subtitle: 'Termite, Cockroach & Mosquito',
    description: 'Safe, odourless herbal and chemical pest control treatments for cockroaches, termites, bedbugs, ants, and mosquitoes.',
    subcategories: ['Cockroach Gel Treatment', 'Anti-Termite', 'Bedbug Control', 'Mosquito Net & Fogging'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=500&auto=format&fit=crop&q=80',
    accentColor: '#16a34a',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Odourless',
    city: 'tirupati',
    sortOrder: 6,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Pest Control Services in Tirupati',
    seoKeywords: ['pest control tirupati', 'termite treatment tirupati', 'cockroach control tirupati'],
    faqs: []
  },
  {
    name: 'RO & Water Purifier Service',
    shortName: 'RO Purifier',
    slug: 'ro-water-purifier-service',
    subtitle: 'Filter Change, AMC & Repair',
    description: 'Doorstep RO water purifier servicing, membrane/filter replacement, TDS check, and installation for all major brands.',
    subcategories: ['RO Filter Change', 'RO Installation', 'Water Purifier Repair', 'Annual Maintenance'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=500&auto=format&fit=crop&q=80',
    accentColor: '#06b6d4',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Same Day',
    city: 'tirupati',
    sortOrder: 7,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'RO & Water Purifier Repair in Tirupati',
    seoKeywords: ['ro service tirupati', 'water purifier repair tirupati', 'kent aquaguard service tirupati'],
    faqs: []
  },
  {
    name: 'Carpenter',
    shortName: 'Carpenter',
    slug: 'carpenter',
    subtitle: 'Furniture, Doors & Locks',
    description: 'Skilled carpenters for door lock repair, hinges, bed/wardrobe repair, modular kitchen fixes, and custom woodwork.',
    subcategories: ['Door & Lock Repair', 'Furniture Assembly', 'Wardrobe & Cupboard', 'Modular Woodwork'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=500&auto=format&fit=crop&q=80',
    accentColor: '#b45309',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Skilled Pro',
    city: 'tirupati',
    sortOrder: 8,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Carpenters & Furniture Repair in Tirupati',
    seoKeywords: ['carpenter in tirupati', 'furniture repair tirupati', 'door lock repair tirupati'],
    faqs: []
  },
  {
    name: 'Painting & Waterproofing',
    shortName: 'Painting',
    slug: 'painting-waterproofing',
    subtitle: 'Interior, Exterior & Damp Fix',
    description: 'Professional home painting, wall texture, terrace waterproofing, and damp-wall treatment with clean finish.',
    subcategories: ['Interior Painting', 'Exterior Painting', 'Terrace Waterproofing', 'Wall Putty & Texture'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=500&auto=format&fit=crop&q=80',
    accentColor: '#ec4899',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Free Quote',
    city: 'tirupati',
    sortOrder: 9,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Home Painting & Waterproofing Services in Tirupati',
    seoKeywords: ['house painters tirupati', 'waterproofing tirupati', 'wall painting tirupati'],
    faqs: []
  },
  {
    name: 'Washing Machine Repair',
    shortName: 'Washing Machine',
    slug: 'washing-machine-repair',
    subtitle: 'Front Load, Top Load & Semi',
    description: 'Quick doorstep washing machine repair for drum, motor, spin, drainage, and PCB issues across all brands.',
    subcategories: ['Front Load Repair', 'Top Load Repair', 'Motor & Drum Fix', 'PCB Repair'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=500&auto=format&fit=crop&q=80',
    accentColor: '#6366f1',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Doorstep',
    city: 'tirupati',
    sortOrder: 10,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Washing Machine Repair Technicians in Tirupati',
    seoKeywords: ['washing machine repair tirupati', 'lg samsung washing machine service tirupati'],
    faqs: []
  },
  {
    name: 'Refrigerator Repair',
    shortName: 'Fridge Repair',
    slug: 'refrigerator-repair',
    subtitle: 'Cooling, Gas & Compressor',
    description: 'Same-day single-door, double-door, and side-by-side refrigerator repair and gas charging at home.',
    subcategories: ['Cooling Fix', 'Gas Charging', 'Compressor Repair', 'Thermostat & Gasket'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=500&auto=format&fit=crop&q=80',
    accentColor: '#2563eb',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'All Brands',
    city: 'tirupati',
    sortOrder: 11,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Refrigerator & Fridge Repair in Tirupati',
    seoKeywords: ['fridge repair tirupati', 'refrigerator service tirupati'],
    faqs: []
  },
  {
    name: 'CCTV & Security Installation',
    shortName: 'CCTV Install',
    slug: 'cctv-security-installation',
    subtitle: 'HD Cameras, DVR & Mobile View',
    description: 'Complete CCTV camera installation, DVR/NVR setup, Wi-Fi smart cameras, and maintenance for homes and shops.',
    subcategories: ['Home CCTV Setup', 'Shop & Office Cameras', 'Wi-Fi Smart Cameras', 'CCTV Repair & AMC'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=500&auto=format&fit=crop&q=80',
    accentColor: '#475569',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'HD Setup',
    city: 'tirupati',
    sortOrder: 12,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'CCTV Camera Dealers & Installation in Tirupati',
    seoKeywords: ['cctv installation tirupati', 'cctv camera dealers tirupati'],
    faqs: []
  },
  {
    name: 'Inverter & Battery Service',
    shortName: 'Inverter & Battery',
    slug: 'inverter-battery-service',
    subtitle: 'Backup Setup, Repair & Swap',
    description: 'Home inverter installation, battery water top-up, backup testing, and replacement across Tirupati.',
    subcategories: ['Inverter Installation', 'Battery Replacement', 'UPS Repair', 'Distilled Water Top-up'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=500&auto=format&fit=crop&q=80',
    accentColor: '#eab308',
    displaySection: 'QUICK_SERVICE',
    badgeText: '24/7 Power',
    city: 'tirupati',
    sortOrder: 13,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Inverter & Battery Sales & Repair in Tirupati',
    seoKeywords: ['inverter repair tirupati', 'battery dealers tirupati'],
    faqs: []
  },
  {
    name: 'Water Tank Cleaning',
    shortName: 'Tank Cleaning',
    slug: 'water-tank-cleaning',
    subtitle: 'Mechanized Sump & Overhead',
    description: 'Hygienic 6-stage mechanized overhead tank and underground sump cleaning with antibacterial sanitization.',
    subcategories: ['Overhead Tank Clean', 'Underground Sump Clean', 'Apartment Tank Cleaning'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=500&auto=format&fit=crop&q=80',
    accentColor: '#0891b2',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Hygienic',
    city: 'tirupati',
    sortOrder: 14,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Water Tank & Sump Cleaning Services in Tirupati',
    seoKeywords: ['water tank cleaning tirupati', 'sump cleaning tirupati'],
    faqs: []
  },
  {
    name: 'Geyser & Solar Heater Repair',
    shortName: 'Geyser & Solar',
    slug: 'geyser-solar-heater-repair',
    subtitle: 'Instant Geyser & Solar Fix',
    description: 'Fast repair and installation for electric geysers, gas geysers, and rooftop solar water heaters.',
    subcategories: ['Electric Geyser Repair', 'Geyser Installation', 'Solar Water Heater Service'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=500&auto=format&fit=crop&q=80',
    accentColor: '#ea580c',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'Fast Fix',
    city: 'tirupati',
    sortOrder: 15,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Geyser & Solar Water Heater Repair in Tirupati',
    seoKeywords: ['geyser repair tirupati', 'solar water heater service tirupati'],
    faqs: []
  },
  {
    name: 'Doorstep Car & Bike Wash',
    shortName: 'Car & Bike Wash',
    slug: 'doorstep-car-bike-wash',
    subtitle: 'Foam Wash, Interior & Polish',
    description: 'Convenient doorstep foam car wash, interior vacuuming, dashboard polish, and bike detailing at your home.',
    subcategories: ['Doorstep Car Wash', 'Interior Deep Clean', 'Ceramic & Wax Polish', 'Bike Foam Wash'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=500&auto=format&fit=crop&q=80',
    accentColor: '#e11d48',
    displaySection: 'QUICK_SERVICE',
    badgeText: 'At Home',
    city: 'tirupati',
    sortOrder: 16,
    status: 'ACTIVE',
    showInHero: true,
    showInHeader: false,
    h1Title: 'Doorstep Car & Bike Wash in Tirupati',
    seoKeywords: ['car wash tirupati', 'doorstep car wash tirupati', 'car detailing tirupati'],
    faqs: []
  }
];

// 16 Grouped Core Services covering all ~100 searchable Corporate Training & Soft Skills terms
const CORPORATE_TRAINER_CORE_SERVICES = [
  {
    name: 'Corporate Training Programs',
    slug: 'corporate-training-programs',
    description: 'End-to-end customized corporate training programs, one-day workshops, in-house, online, and offline employee development programs for companies, schools, and educational institutions.',
    tags: ['corporate training', 'in-house', 'workshops', 'consultancy'],
    seoKeywords: [
      'Corporate Training Programs',
      'Customized Corporate Training Programs',
      'One-Day Corporate Workshops',
      'In-House Corporate Training',
      'Online Corporate Training',
      'Offline Corporate Training',
      'Employee Development Programs',
      'Corporate Training Consultancy',
      'Corporate Training for Schools & Educational Institutions',
      'Professional Development Workshops'
    ]
  },
  {
    name: 'Soft Skills & Personality Development Training',
    slug: 'soft-skills-personality-development-training',
    description: 'Comprehensive soft skills, personality development, confidence building, body language, interpersonal skills, and soft skills assessment programs.',
    tags: ['soft skills', 'personality development', 'confidence', 'body language'],
    seoKeywords: [
      'Soft Skills Training',
      'Personality Development Training',
      'Confidence Building Training',
      'Body Language Training',
      'Interpersonal Skills Training',
      'Personal Effectiveness Training',
      'Soft Skills Assessment'
    ]
  },
  {
    name: 'Communication & Spoken English Training',
    slug: 'communication-spoken-english-training',
    description: 'Business communication, spoken English, professional email writing, and telephone etiquette training for teams and professionals.',
    tags: ['communication', 'spoken english', 'email writing', 'business english'],
    seoKeywords: [
      'Communication Skills Training',
      'Business Communication Training',
      'English Communication Training',
      'Spoken English Training',
      'Email & Professional Writing Training',
      'Telephone Etiquette Training'
    ]
  },
  {
    name: 'Public Speaking & Presentation Skills Training',
    slug: 'public-speaking-presentation-skills-training',
    description: 'Executive public speaking, persuasive presentations, keynote motivational speaking, workshop facilitation, and conference sessions.',
    tags: ['public speaking', 'presentation skills', 'motivational speaking'],
    seoKeywords: [
      'Public Speaking Training',
      'Presentation Skills Training',
      'Motivational Speaking',
      'Workshop Facilitation',
      'Convention & Conference Training Sessions'
    ]
  },
  {
    name: 'Leadership & Managerial Skills Training',
    slug: 'leadership-managerial-skills-training',
    description: 'Leadership development workshops, first-time manager bootcamps, supervisory skills, executive coaching, business coaching, and entrepreneur development.',
    tags: ['leadership', 'managerial skills', 'executive coaching'],
    seoKeywords: [
      'Leadership Development Training',
      'Leadership Development Workshops',
      'Managerial Skills Training',
      'First-Time Manager Training',
      'Supervisory Skills Training',
      'Leadership Coaching',
      'Executive Coaching',
      'Business Coaching',
      'Entrepreneur Development Training'
    ]
  },
  {
    name: 'Team Building & Employee Engagement Workshops',
    slug: 'team-building-employee-engagement-workshops',
    description: 'Interactive indoor and outdoor team building activities, corporate retreat facilitation, team management, and employee motivation workshops.',
    tags: ['team building', 'employee engagement', 'corporate retreat'],
    seoKeywords: [
      'Team Building Training',
      'Team Management Training',
      'Outdoor Team Building Activities',
      'Corporate Retreat Facilitation',
      'Team Motivation Workshops',
      'Employee Motivation Training',
      'Employee Engagement Workshops'
    ]
  },
  {
    name: 'Workplace Etiquette & Corporate Grooming',
    slug: 'workplace-etiquette-corporate-grooming',
    description: 'Professional etiquette, corporate grooming, virtual meeting etiquette, and remote/hybrid workplace management skills.',
    tags: ['workplace etiquette', 'corporate grooming', 'hybrid workplace'],
    seoKeywords: [
      'Professional Etiquette Training',
      'Workplace Etiquette Training',
      'Corporate Grooming Training',
      'Virtual Meeting Etiquette Training',
      'Remote Team Management Training',
      'Hybrid Workplace Skills Training'
    ]
  },
  {
    name: 'Emotional Intelligence, Stress & Conflict Management',
    slug: 'emotional-intelligence-stress-conflict-management',
    description: 'Emotional intelligence (EQ), workplace stress management, conflict resolution, change management, and adaptability & resilience training.',
    tags: ['emotional intelligence', 'stress management', 'conflict management'],
    seoKeywords: [
      'Emotional Intelligence Training',
      'Stress Management Training',
      'Conflict Management Training',
      'Change Management Training',
      'Adaptability & Resilience Training'
    ]
  },
  {
    name: 'Time Management & Workplace Productivity',
    slug: 'time-management-workplace-productivity',
    description: 'Actionable time management, goal setting workshops, performance improvement, and high-output workplace productivity training.',
    tags: ['time management', 'productivity', 'goal setting'],
    seoKeywords: [
      'Time Management Training',
      'Workplace Productivity Training',
      'Performance Improvement Training',
      'Goal Setting Workshops'
    ]
  },
  {
    name: 'Problem Solving, Critical & Creative Thinking',
    slug: 'problem-solving-critical-creative-thinking',
    description: 'Structured problem solving, analytical decision-making workshops, critical thinking, and creative innovation training for teams.',
    tags: ['problem solving', 'critical thinking', 'decision making'],
    seoKeywords: [
      'Problem Solving Skills Training',
      'Decision Making Skills Training',
      'Decision Making Workshops',
      'Critical Thinking Training',
      'Creative Thinking Training'
    ]
  },
  {
    name: 'Sales, Negotiation & Customer Service Training',
    slug: 'sales-negotiation-customer-service-training',
    description: 'Consultative sales skills, B2B/B2C negotiation, business development, marketing skills, CRM, and customer service excellence.',
    tags: ['sales', 'negotiation', 'customer service', 'crm'],
    seoKeywords: [
      'Sales Skills Training',
      'Negotiation Skills Training',
      'Marketing Skills Training',
      'Business Development Training',
      'Customer Service Training',
      'Customer Relationship Management Training'
    ]
  },
  {
    name: 'Campus to Corporate & Placement Training',
    slug: 'campus-to-corporate-placement-training',
    description: 'Job-readiness and placement training for colleges covering employability skills, resume building, group discussions, and mock interviews.',
    tags: ['campus to corporate', 'placement training', 'interview skills'],
    seoKeywords: [
      'Campus to Corporate Training',
      'Corporate Readiness Training',
      'Employability Skills Training',
      'Interview Skills Training',
      'Resume Building Workshops',
      'Group Discussion Training',
      'Mock Interview Training',
      'Placement Training'
    ]
  },
  {
    name: 'POSH, Diversity & HR Training Programs',
    slug: 'posh-diversity-hr-training-programs',
    description: 'Statutory POSH awareness, Diversity & Inclusion (DEI), HR training, employee onboarding/orientation, skill gap assessment, and Training Needs Analysis (TNA).',
    tags: ['posh', 'diversity', 'hr training', 'onboarding'],
    seoKeywords: [
      'POSH Awareness Training',
      'Diversity & Inclusion Training',
      'HR Training Programs',
      'Induction & Onboarding Training',
      'Employee Orientation Programs',
      'Employee Skill Gap Assessment',
      'Training Needs Analysis'
    ]
  },
  {
    name: 'Train the Trainer (TTT) Programs',
    slug: 'train-the-trainer-programs',
    description: 'Certification and facilitation mastery for internal corporate trainers, L&D managers, and aspiring soft skills facilitators.',
    tags: ['train the trainer', 'facilitation', 'ttt'],
    seoKeywords: ['Train the Trainer Programs']
  },
  {
    name: 'AI & Generative AI Training for Employees',
    slug: 'ai-generative-ai-training-for-employees',
    description: 'Hands-on AI literacy and practical ChatGPT, Gemini, and Generative AI workflow training for employees and business owners.',
    tags: ['ai training', 'chatgpt', 'gemini', 'generative ai'],
    seoKeywords: [
      'AI Literacy Training for Employees',
      'Generative AI Tools Training',
      'ChatGPT Training for Employees',
      'Gemini Training for Employees',
      'AI for Workplace Productivity',
      'AI for Business Owners'
    ]
  },
  {
    name: 'Digital, MS Office & Cybersecurity Skills Training',
    slug: 'digital-ms-office-cybersecurity-skills-training',
    description: 'Practical workplace digital skills covering Microsoft Office, Excel for employees, data literacy, digital marketing, social media, and cybersecurity awareness.',
    tags: ['digital skills', 'excel', 'ms office', 'cybersecurity'],
    seoKeywords: [
      'Digital Skills Training',
      'Digital Marketing Training',
      'Social Media Management Training',
      'Microsoft Office Training',
      'Excel Training for Employees',
      'Data Literacy Training',
      'Basic Computer Skills Training',
      'Cybersecurity Awareness Training'
    ]
  }
];

// Idempotent startup/on-demand seeder for baseline MAIN + QUICK_SERVICE categories
exports.seedDefaultCategories = async () => {
  try {
    const [mainCount, quickCount] = await Promise.all([
      prisma.category.count({ where: { displaySection: { not: 'QUICK_SERVICE' } } }),
      prisma.category.count({ where: { displaySection: 'QUICK_SERVICE' } })
    ]);

    let seededCount = 0;

    if (mainCount === 0) {
      for (const cat of DEFAULT_CATEGORIES) {
        await prisma.category.upsert({
          where: { slug: cat.slug },
          update: {},
          create: { ...cat, displaySection: 'MAIN' }
        });
        seededCount++;
      }
    } else {
      // Auto-repair known 404 Unsplash thumbnail on Education category if still set
      await prisma.category.updateMany({
        where: {
          slug: 'education',
          thumbnailUrl: { contains: 'photo-1523050854058-8df90110c9f1' }
        },
        data: {
          thumbnailUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=400&auto=format&fit=crop&q=80'
        }
      });
    }

    if (quickCount === 0) {
      for (const qcat of DEFAULT_QUICK_SERVICES) {
        const rc = QUICK_SERVICE_RATE_CARDS[qcat.slug] || {};
        await prisma.category.upsert({
          where: { slug: qcat.slug },
          update: {},
          create: {
            ...qcat,
            arrivalSlaText: rc.arrivalSlaText || qcat.badgeText || 'Fast Arrival',
            inspectionFeeInr: rc.inspectionFeeInr !== undefined ? rc.inspectionFeeInr : null,
            shortIntro: rc.shortIntro || qcat.description || null,
            seoContent: rc.seoContent || null,
            serviceRateCard: rc.serviceRateCard || [],
            faqs: (rc.faqs && rc.faqs.length > 0) ? rc.faqs : (qcat.faqs || [])
          }
        });
        seededCount++;
      }
    } else {
      // Backfill rate cards / arrival SLA on existing Quick Services that don't have one yet
      const existingQuick = await prisma.category.findMany({
        where: { displaySection: 'QUICK_SERVICE' }
      });
      for (const cat of existingQuick) {
        const rc = QUICK_SERVICE_RATE_CARDS[cat.slug];
        if (!rc) continue;
        const hasRateCard = Array.isArray(cat.serviceRateCard) && cat.serviceRateCard.length > 0;
        if (!hasRateCard || !cat.arrivalSlaText) {
          await prisma.category.update({
            where: { id: cat.id },
            data: {
              arrivalSlaText: cat.arrivalSlaText || rc.arrivalSlaText || cat.badgeText || 'Fast Arrival',
              inspectionFeeInr: cat.inspectionFeeInr !== null && cat.inspectionFeeInr !== undefined ? cat.inspectionFeeInr : (rc.inspectionFeeInr ?? null),
              shortIntro: cat.shortIntro || rc.shortIntro || cat.description || null,
              seoContent: cat.seoContent || rc.seoContent || null,
              serviceRateCard: hasRateCard ? cat.serviceRateCard : (rc.serviceRateCard || []),
              faqs: (Array.isArray(cat.faqs) && cat.faqs.length > 0) ? cat.faqs : (rc.faqs || [])
            }
          });
        }
      }
    }

    if (seededCount > 0) {
      console.log(`Seeded ${seededCount} default ManaCity categories (Main + Quick Services).`);
    }
    return { seeded: seededCount > 0, count: mainCount + quickCount + seededCount };
  } catch (err) {
    console.warn('Category auto-seed warning:', err.message);
    return { seeded: false, error: err.message };
  }
};

// Super Admin 1-Click Pilot Seeder: Corporate & Soft Skills Trainers Category + 16 Core Services (~100 Searchable Keywords)
exports.seedCorporateTrainersPilot = async (req, res) => {
  try {
    const pilotCatData = DEFAULT_CATEGORIES[0];
    const category = await prisma.category.upsert({
      where: { slug: pilotCatData.slug },
      update: {
        name: pilotCatData.name,
        shortName: pilotCatData.shortName,
        subtitle: pilotCatData.subtitle,
        description: pilotCatData.description,
        subcategories: pilotCatData.subcategories,
        h1Title: pilotCatData.h1Title,
        metaTitle: pilotCatData.metaTitle,
        metaDescription: pilotCatData.metaDescription,
        shortIntro: pilotCatData.shortIntro,
        seoContent: pilotCatData.seoContent,
        seoKeywords: pilotCatData.seoKeywords,
        faqs: pilotCatData.faqs,
        showInHero: true,
        status: 'ACTIVE'
      },
      create: pilotCatData
    });

    let createdServices = 0;
    let updatedServices = 0;

    for (const svc of CORPORATE_TRAINER_CORE_SERVICES) {
      const existing = await prisma.productServiceLibrary.findFirst({
        where: {
          OR: [{ slug: svc.slug }, { name: svc.name }]
        }
      });

      if (existing) {
        await prisma.productServiceLibrary.update({
          where: { id: existing.id },
          data: {
            category: pilotCatData.name,
            slug: svc.slug,
            description: svc.description,
            tags: svc.tags,
            seoKeywords: svc.seoKeywords,
            status: 'APPROVED'
          }
        });
        updatedServices++;
      } else {
        await prisma.productServiceLibrary.create({
          data: {
            name: svc.name,
            slug: svc.slug,
            category: pilotCatData.name,
            type: 'SERVICE',
            description: svc.description,
            tags: svc.tags,
            seoKeywords: svc.seoKeywords,
            status: 'APPROVED'
          }
        });
        createdServices++;
      }
    }

    return res.json({
      status: 'success',
      message: `Pilot category "${category.name}" ready with ${createdServices} new and ${updatedServices} updated core services (covering 100+ searchable keywords).`,
      category,
      createdServices,
      updatedServices
    });
  } catch (error) {
    console.error('Seed corporate trainers pilot error:', error);
    return res.status(500).json({ error: 'Failed to seed Corporate Trainers pilot category.' });
  }
};

// PUBLIC: List Active Categories for Homepage Hero, Quick Services, Header & Forms
exports.getPublicCategories = async (req, res) => {
  try {
    await exports.seedDefaultCategories();

    const { heroOnly, city, section } = req.query;
    const where = { status: 'ACTIVE' };
    if (heroOnly === 'true') where.showInHero = true;
    if (section === 'QUICK_SERVICE') {
      where.displaySection = 'QUICK_SERVICE';
    } else if (section === 'MAIN') {
      where.displaySection = { not: 'QUICK_SERVICE' };
    }
    if (city && city !== 'all') {
      where.OR = [{ city: city.toLowerCase() }, { city: 'all' }];
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }]
    });

    return res.json({ status: 'success', categories });
  } catch (error) {
    console.error('Get public categories error:', error);
    return res.status(500).json({ error: 'Failed to fetch categories.' });
  }
};

// PUBLIC: Single Category Details (SEO + FAQs + Quick Service Rate Card & Vetted Partners)
exports.getPublicCategoryBySlug = async (req, res) => {
  try {
    await exports.seedDefaultCategories();

    const slugLower = String(req.params.slug || '').trim().toLowerCase();
    const cityStr = String(req.query.city || 'tirupati').trim().toLowerCase();

    const category = await prisma.category.findUnique({
      where: { slug: slugLower }
    });

    if (!category) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    const [coreServices, allActiveBgs] = await Promise.all([
      prisma.productServiceLibrary.findMany({
        where: {
          category: { equals: category.name, mode: 'insensitive' },
          status: 'APPROVED'
        },
        orderBy: { name: 'asc' }
      }),
      prisma.businessGroup.findMany({
        where: {
          status: { notIn: ['DISABLED', 'PENDING_APPROVAL', 'REJECTED'] }
        },
        include: {
          directoryListing: true,
          locations: true,
          subscriptions: {
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const isQuick = category.displaySection === 'QUICK_SERVICE';
    const catNameLower = (category.name || '').toLowerCase();
    const shortLower = (category.shortName || '').toLowerCase();

    // Filter businesses cleanly:
    // For QUICK_SERVICE: prioritize explicitly vetted `isQuickServicePartner` businesses tagged with this slug!
    const matchingBgs = allActiveBgs.filter((bg) => {
      if ((bg.name || '').toLowerCase().includes('manacity test')) return false;
      if (['PENDING_APPROVAL', 'REJECTED'].includes(bg.approvalStatus)) return false;
      const bgCity = (bg.city || bg.locations?.[0]?.city || 'tirupati').toLowerCase();
      if (cityStr !== 'all' && bgCity !== cityStr) return false;

      if (isQuick) {
        return Boolean(
          bg.isQuickServicePartner &&
          Array.isArray(bg.quickServiceSlugs) &&
          bg.quickServiceSlugs.includes(category.slug)
        );
      }

      const bgCat = (bg.category || bg.directoryListing?.category || '').toLowerCase();
      return bgCat.includes(catNameLower) || (shortLower && bgCat.includes(shortLower));
    });

    const formatPartner = (bg) => {
      const listing = bg.directoryListing;
      const loc = bg.locations?.[0];
      const isAllotted = bg.isAllotted !== false;
      const isProPlan = hasActiveProPlan(bg);
      return {
        id: bg.id,
        name: bg.name,
        slug: listing?.slug || bg.subdomain || bg.id,
        category: bg.category || listing?.category || category.name,
        city: (bg.city || loc?.city || cityStr).toLowerCase(),
        address: bg.address || loc?.address || `${cityStr.charAt(0).toUpperCase() + cityStr.slice(1)}, Andhra Pradesh`,
        logoUrl: bg.logoUrl || null,
        coverImageUrl: bg.coverImageUrl || null,
        rating: bg.googleRating ?? listing?.rating ?? 4.9,
        reviewCount: bg.googleReviewCount ?? listing?.reviewCount ?? 0,
        isAllotted,
        isProPlan,
        isVerified: isAllotted && bg.isVerified !== false,
        isQuickServicePartner: Boolean(bg.isQuickServicePartner),
        quickServiceSlugs: bg.quickServiceSlugs || [],
        inspectionFeeInr: bg.inspectionFeeInr !== null && bg.inspectionFeeInr !== undefined
          ? bg.inspectionFeeInr
          : (category.inspectionFeeInr ?? null),
        avgResponseMinutes: bg.avgResponseMinutes || 30,
        isAvailableToday: bg.isAvailableToday !== false,
        serviceLocalities: bg.serviceLocalities || [],
        hasLiveTracking: hasActiveLiveTracking(bg),
        phone: isProPlan ? (bg.mobileNumber || bg.whatsAppNumber || loc?.phone || null) : null,
        whatsApp: isProPlan ? (bg.whatsAppNumber || bg.mobileNumber || null) : null
      };
    };

    const partners = matchingBgs
      .map(formatPartner)
      .sort((a, b) => {
        if (b.hasLiveTracking !== a.hasLiveTracking) return Number(b.hasLiveTracking) - Number(a.hasLiveTracking);
        if (b.isProPlan !== a.isProPlan) return Number(b.isProPlan) - Number(a.isProPlan);
        if (a.avgResponseMinutes !== b.avgResponseMinutes) return a.avgResponseMinutes - b.avgResponseMinutes;
        return (b.rating || 0) - (a.rating || 0);
      });

    return res.json({
      status: 'success',
      category,
      coreServices,
      partners,
      tirupatiLocalities: TIRUPATI_LOCALITIES
    });
  } catch (error) {
    console.error('Get public category by slug error:', error);
    return res.status(500).json({ error: 'Failed to load category.' });
  }
};

// ADMIN: List All Categories with Live Business & Service Counts
exports.getAdminCategories = async (req, res) => {
  try {
    await exports.seedDefaultCategories();

    const [categories, libraryItems, listings] = await Promise.all([
      prisma.category.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }]
      }),
      prisma.productServiceLibrary.findMany({
        select: { id: true, category: true }
      }),
      prisma.directoryListing.findMany({
        select: { id: true, category: true }
      })
    ]);

    const enriched = categories.map((cat) => {
      const catLower = cat.name.toLowerCase();
      const shortLower = (cat.shortName || '').toLowerCase();
      const serviceCount = libraryItems.filter((item) => {
        const ic = (item.category || '').toLowerCase();
        return ic === catLower || (shortLower && ic === shortLower);
      }).length;
      const businessCount = listings.filter((l) => {
        const lc = (l.category || '').toLowerCase();
        return lc === catLower || lc.includes(catLower) || (shortLower && lc.includes(shortLower));
      }).length;

      return {
        ...cat,
        serviceCount,
        businessCount
      };
    });

    return res.json({ status: 'success', categories: enriched });
  } catch (error) {
    console.error('Get admin categories error:', error);
    return res.status(500).json({ error: 'Failed to fetch categories.' });
  }
};

// ADMIN: Create Category
exports.createCategory = async (req, res) => {
  try {
    const {
      name,
      shortName,
      slug,
      subtitle,
      description,
      subcategories,
      thumbnailUrl,
      bannerUrl,
      accentColor,
      city,
      sortOrder,
      status,
      displaySection,
      badgeText,
      arrivalSlaText,
      inspectionFeeInr,
      serviceRateCard,
      showInHero,
      showInHeader,
      h1Title,
      metaTitle,
      metaDescription,
      shortIntro,
      seoContent,
      seoKeywords,
      faqs
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    const baseSlug = slugify(slug || name);
    if (!baseSlug) {
      return res.status(400).json({ error: 'A valid category slug could not be generated.' });
    }

    const existing = await prisma.category.findUnique({ where: { slug: baseSlug } });
    if (existing) {
      return res.status(409).json({ error: `A category with slug "${baseSlug}" already exists.` });
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        shortName: shortName ? shortName.trim() : name.trim(),
        slug: baseSlug,
        subtitle: subtitle ? subtitle.trim() : null,
        description: description ? description.trim() : null,
        subcategories: parseStringArray(subcategories),
        thumbnailUrl: thumbnailUrl ? thumbnailUrl.trim() : null,
        bannerUrl: bannerUrl ? bannerUrl.trim() : null,
        accentColor: accentColor || '#2563eb',
        city: (city || 'tirupati').toLowerCase(),
        sortOrder: sortOrder !== undefined && sortOrder !== '' ? Number(sortOrder) : 0,
        status: status === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
        displaySection: displaySection === 'QUICK_SERVICE' ? 'QUICK_SERVICE' : 'MAIN',
        badgeText: badgeText ? badgeText.trim() : null,
        arrivalSlaText: arrivalSlaText ? arrivalSlaText.trim() : null,
        inspectionFeeInr: inspectionFeeInr !== undefined && inspectionFeeInr !== '' && inspectionFeeInr !== null ? Number(inspectionFeeInr) : null,
        serviceRateCard: parseRateCard(serviceRateCard),
        showInHero: showInHero !== undefined ? Boolean(showInHero) : true,
        showInHeader: Boolean(showInHeader),
        h1Title: h1Title ? h1Title.trim() : null,
        metaTitle: metaTitle ? metaTitle.trim() : null,
        metaDescription: metaDescription ? metaDescription.trim() : null,
        shortIntro: shortIntro ? shortIntro.trim() : null,
        seoContent: seoContent || null,
        seoKeywords: parseStringArray(seoKeywords),
        faqs: parseFaqs(faqs)
      }
    });

    return res.status(201).json({
      status: 'success',
      message: `Category "${category.name}" created successfully.`,
      category: { ...category, serviceCount: 0, businessCount: 0 }
    });
  } catch (error) {
    console.error('Create category error:', error);
    return res.status(500).json({ error: 'Failed to create category.' });
  }
};

// ADMIN: Update Category
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      shortName,
      slug,
      subtitle,
      description,
      subcategories,
      thumbnailUrl,
      bannerUrl,
      accentColor,
      city,
      sortOrder,
      status,
      displaySection,
      badgeText,
      arrivalSlaText,
      inspectionFeeInr,
      serviceRateCard,
      showInHero,
      showInHeader,
      h1Title,
      metaTitle,
      metaDescription,
      shortIntro,
      seoContent,
      seoKeywords,
      faqs
    } = req.body;

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    const nextSlug = slug ? slugify(slug) : existing.slug;
    if (nextSlug !== existing.slug) {
      const collision = await prisma.category.findUnique({ where: { slug: nextSlug } });
      if (collision) {
        return res.status(409).json({ error: `Slug "${nextSlug}" is already in use by another category.` });
      }
    }

    const updated = await prisma.category.update({
      where: { id },
      data: {
        name: name ? name.trim() : existing.name,
        shortName: shortName !== undefined ? (shortName ? shortName.trim() : null) : existing.shortName,
        slug: nextSlug,
        subtitle: subtitle !== undefined ? (subtitle ? subtitle.trim() : null) : existing.subtitle,
        description: description !== undefined ? (description ? description.trim() : null) : existing.description,
        subcategories: subcategories !== undefined ? parseStringArray(subcategories) : existing.subcategories,
        thumbnailUrl: thumbnailUrl !== undefined ? (thumbnailUrl ? thumbnailUrl.trim() : null) : existing.thumbnailUrl,
        bannerUrl: bannerUrl !== undefined ? (bannerUrl ? bannerUrl.trim() : null) : existing.bannerUrl,
        accentColor: accentColor || existing.accentColor,
        city: city ? city.toLowerCase() : existing.city,
        sortOrder: sortOrder !== undefined && sortOrder !== '' ? Number(sortOrder) : existing.sortOrder,
        status: status === 'DRAFT' || status === 'ACTIVE' ? status : existing.status,
        displaySection: displaySection === 'QUICK_SERVICE' || displaySection === 'MAIN' ? displaySection : (existing.displaySection || 'MAIN'),
        badgeText: badgeText !== undefined ? (badgeText ? badgeText.trim() : null) : existing.badgeText,
        arrivalSlaText: arrivalSlaText !== undefined ? (arrivalSlaText ? arrivalSlaText.trim() : null) : existing.arrivalSlaText,
        inspectionFeeInr:
          inspectionFeeInr !== undefined
            ? (inspectionFeeInr === '' || inspectionFeeInr === null ? null : Number(inspectionFeeInr))
            : existing.inspectionFeeInr,
        serviceRateCard: serviceRateCard !== undefined ? parseRateCard(serviceRateCard) : existing.serviceRateCard,
        showInHero: showInHero !== undefined ? Boolean(showInHero) : existing.showInHero,
        showInHeader: showInHeader !== undefined ? Boolean(showInHeader) : existing.showInHeader,
        h1Title: h1Title !== undefined ? (h1Title ? h1Title.trim() : null) : existing.h1Title,
        metaTitle: metaTitle !== undefined ? (metaTitle ? metaTitle.trim() : null) : existing.metaTitle,
        metaDescription: metaDescription !== undefined ? (metaDescription ? metaDescription.trim() : null) : existing.metaDescription,
        shortIntro: shortIntro !== undefined ? (shortIntro ? shortIntro.trim() : null) : existing.shortIntro,
        seoContent: seoContent !== undefined ? seoContent : existing.seoContent,
        seoKeywords: seoKeywords !== undefined ? parseStringArray(seoKeywords) : existing.seoKeywords,
        faqs: faqs !== undefined ? parseFaqs(faqs) : existing.faqs
      }
    });

    return res.json({
      status: 'success',
      message: `Category "${updated.name}" updated successfully.`,
      category: updated
    });
  } catch (error) {
    console.error('Update category error:', error);
    return res.status(500).json({ error: 'Failed to update category.' });
  }
};

// ADMIN: Delete Category
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.category.delete({ where: { id } });
    return res.json({ status: 'success', message: 'Category deleted successfully.' });
  } catch (error) {
    console.error('Delete category error:', error);
    return res.status(500).json({ error: 'Failed to delete category.' });
  }
};

// ADMIN: Upload Category Thumbnail / Banner Image
exports.uploadCategoryImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded.' });
    }
    const imageUrl = `/uploads/categories/${req.file.filename}`;
    return res.json({ status: 'success', imageUrl });
  } catch (error) {
    console.error('Upload category image error:', error);
    return res.status(500).json({ error: 'Failed to upload category image.' });
  }
};
