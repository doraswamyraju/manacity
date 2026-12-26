import * as HeaderComponents from './blocks/headers/index.jsx';
import * as HeroComponents from './blocks/hero/index.jsx';
import * as AboutComponents from './blocks/about-us-short/index.jsx';
import * as ServicesComponents from './blocks/services/index.jsx';

// Component registry mapping block variant keys and names directly to their React components
export const blockComponentRegistry = {
  // Headers (1 to 10)
  Header1: HeaderComponents.Header1,
  Header2: HeaderComponents.Header2,
  Header3: HeaderComponents.Header3,
  Header4: HeaderComponents.Header4,
  Header5: HeaderComponents.Header5,
  Header6: HeaderComponents.Header6,
  Header7: HeaderComponents.Header7,
  Header8: HeaderComponents.Header8,
  Header9: HeaderComponents.Header9,
  Header10: HeaderComponents.Header10,

  // Heroes (1 to 5)
  Hero1: HeroComponents.Hero1,
  Hero2: HeroComponents.Hero2,
  Hero3: HeroComponents.Hero3,
  Hero4: HeroComponents.Hero4,
  Hero5: HeroComponents.Hero5,

  // About Us (1 to 5)
  AboutUs1: AboutComponents.AboutUs1,
  AboutUs2: AboutComponents.AboutUs2,
  AboutUs3: AboutComponents.AboutUs3,
  AboutUs4: AboutComponents.AboutUs4,
  AboutUs5: AboutComponents.AboutUs5,

  // Services (1 to 3)
  Services1: ServicesComponents.Services1,
  Services2: ServicesComponents.Services2,
  Services3: ServicesComponents.Services3
};

// Aliases for friendly name lookups
export const getComponentForBlock = (variantName) => {
  if (!variantName) return null;
  const clean = String(variantName).replace(/[\s-_]/g, '').toLowerCase();

  for (const [key, comp] of Object.entries(blockComponentRegistry)) {
    if (key.toLowerCase() === clean) {
      return comp;
    }
  }

  // Exact numeric fallbacks (check 10 before 1)
  if (clean.includes('header10')) return HeaderComponents.Header10;
  if (clean.includes('header2')) return HeaderComponents.Header2;
  if (clean.includes('header3')) return HeaderComponents.Header3;
  if (clean.includes('header4')) return HeaderComponents.Header4;
  if (clean.includes('header5')) return HeaderComponents.Header5;
  if (clean.includes('header6')) return HeaderComponents.Header6;
  if (clean.includes('header7')) return HeaderComponents.Header7;
  if (clean.includes('header8')) return HeaderComponents.Header8;
  if (clean.includes('header9')) return HeaderComponents.Header9;
  if (clean.includes('header1')) return HeaderComponents.Header1;

  if (clean.includes('hero1')) return HeroComponents.Hero1;
  if (clean.includes('hero2')) return HeroComponents.Hero2;
  if (clean.includes('hero3')) return HeroComponents.Hero3;
  if (clean.includes('hero4')) return HeroComponents.Hero4;
  if (clean.includes('hero5')) return HeroComponents.Hero5;

  if (clean.includes('about1') || clean.includes('aboutus1')) return AboutComponents.AboutUs1;
  if (clean.includes('about2') || clean.includes('aboutus2')) return AboutComponents.AboutUs2;
  if (clean.includes('about3') || clean.includes('aboutus3')) return AboutComponents.AboutUs3;
  if (clean.includes('about4') || clean.includes('aboutus4')) return AboutComponents.AboutUs4;
  if (clean.includes('about5') || clean.includes('aboutus5')) return AboutComponents.AboutUs5;

  if (clean.includes('service1') || clean.includes('services1')) return ServicesComponents.Services1;
  if (clean.includes('service2') || clean.includes('services2')) return ServicesComponents.Services2;
  if (clean.includes('service3') || clean.includes('services3')) return ServicesComponents.Services3;

  return null;
};

// Complete catalog of Project 3999 React components.
// Legacy full-app/dashboard clones are flagged `isDemoNeedsCleanup: true` and default to `DRAFT`
// so they stay hidden from Business Owners until cleaned up and explicitly published by Super Admin.
export const default3999Blocks = [
  // HEADERS (Clean section blocks: header-1, header-3, header-6)
  {
    id: 'b-header-1',
    category: 'HEADER',
    name: 'Header 1',
    title: 'Sticky Header with Contact Top Bar',
    variant: 'Header1',
    blockKey: 'header-1',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 1,
    isDemoNeedsCleanup: false,
    description: 'Top blue contact strip with phone, email, and social links; sticky navigation with responsive services dropdown.',
    defaultData: {
      companyName: 'ManaCity Business',
      phoneNumber: '+91 87907 91101',
      emailAddress: 'contact@manacity.in',
      services: ['Home', 'About Us', 'Services', 'Contact'],
      logoUrl: 'https://placehold.co/140x48/1e3a8a/ffffff?text=ManaCity'
    }
  },
  {
    id: 'b-header-3',
    category: 'HEADER',
    name: 'Header 3',
    title: 'Minimal Navigation with Direct CTA',
    variant: 'Header3',
    blockKey: 'header-3',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 2,
    isDemoNeedsCleanup: false,
    description: 'Streamlined logo on left, clean navigation links, and high-conversion action button.',
    defaultData: {
      companyName: 'ManaCity Studio',
      phoneNumber: '+91 87907 91101',
      services: ['Overview', 'Portfolio', 'Pricing', 'Reviews']
    }
  },
  {
    id: 'b-header-6',
    category: 'HEADER',
    name: 'Header 6',
    title: 'Direct WhatsApp & Click-to-Call Header',
    variant: 'Header6',
    blockKey: 'header-6',
    isPremium: true,
    status: 'ACTIVE',
    sortOrder: 3,
    isDemoNeedsCleanup: false,
    description: 'High-conversion local business header with instant WhatsApp chat trigger and highlighted contact info.',
    defaultData: {
      companyName: 'Local Hero Services',
      phoneNumber: '+91 87907 91101'
    }
  },
  // Legacy header demo apps (hidden by default)
  {
    id: 'b-header-2',
    category: 'HEADER',
    name: 'Header 2',
    title: 'Legacy Analytics Dashboard Demo',
    variant: 'Header2',
    blockKey: 'header-2',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 10,
    isDemoNeedsCleanup: true,
    description: 'Imported full-page practice management dashboard demo (needs refactoring into a standalone header before publishing).',
    defaultData: {
      companyName: 'ManaCity Enterprise',
      phoneNumber: '+91 87907 91101',
      emailAddress: 'enterprise@manacity.in'
    }
  },
  {
    id: 'b-header-4',
    category: 'HEADER',
    name: 'Header 4',
    title: 'Legacy Megamenu App Demo',
    variant: 'Header4',
    blockKey: 'header-4',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 11,
    isDemoNeedsCleanup: true,
    description: 'Imported multi-step full-page app demo (needs refactoring into a standalone header before publishing).',
    defaultData: { companyName: 'MegaCorp ManaCity', phoneNumber: '+91 87907 91101' }
  },
  {
    id: 'b-header-5',
    category: 'HEADER',
    name: 'Header 5',
    title: 'Legacy Boutique Full-Page Demo',
    variant: 'Header5',
    blockKey: 'header-5',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 12,
    isDemoNeedsCleanup: true,
    description: 'Imported full-page pricing/service site demo (needs refactoring into a standalone header before publishing).',
    defaultData: { companyName: 'Luxury Boutique', phoneNumber: '+91 87907 91101' }
  },
  {
    id: 'b-header-7',
    category: 'HEADER',
    name: 'Header 7',
    title: 'Legacy Service Portal Demo',
    variant: 'Header7',
    blockKey: 'header-7',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 13,
    isDemoNeedsCleanup: true,
    description: 'Unregistered legacy 3999 portal file (contains demo content; keep in Draft until refactored).',
    defaultData: { companyName: 'ManaCity Portal' }
  },
  {
    id: 'b-header-8',
    category: 'HEADER',
    name: 'Header 8',
    title: 'Legacy Full-Page Header Variant 8',
    variant: 'Header8',
    blockKey: 'header-8',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 14,
    isDemoNeedsCleanup: true,
    description: 'Imported 735-line full-page layout (keep in Draft until trimmed into a standalone header).',
    defaultData: { companyName: 'ManaCity Business' }
  },
  {
    id: 'b-header-9',
    category: 'HEADER',
    name: 'Header 9',
    title: 'Legacy Full-Page Header Variant 9',
    variant: 'Header9',
    blockKey: 'header-9',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 15,
    isDemoNeedsCleanup: true,
    description: 'Imported 780-line full-page layout (keep in Draft until trimmed into a standalone header).',
    defaultData: { companyName: 'ManaCity Business' }
  },
  {
    id: 'b-header-10',
    category: 'HEADER',
    name: 'Header 10',
    title: 'Legacy Full-Page Header Variant 10',
    variant: 'Header10',
    blockKey: 'header-10',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 16,
    isDemoNeedsCleanup: true,
    description: 'Imported 913-line full-page layout (keep in Draft until trimmed into a standalone header).',
    defaultData: { companyName: 'ManaCity Business' }
  },

  // HEROES (Clean section block: hero-5)
  {
    id: 'b-hero-5',
    category: 'HERO',
    name: 'Hero 5',
    title: 'Full-Width Gradient Action Hero',
    variant: 'Hero5',
    blockKey: 'hero-5',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 1,
    isDemoNeedsCleanup: false,
    description: 'Responsive full-width banner with background imagery, gradient overlay, headline, and dual CTAs.',
    defaultData: {
      heading: 'Grow Your Local Business with Verified Visibility',
      subheading: 'Attract high-intent customers in your city with a modern storefront, instant WhatsApp enquiries, and trusted Google reviews.',
      ctaText: 'Get Started Today',
      secondaryCtaText: 'Learn More',
      backgroundImage: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?q=80&w=2084&auto=format&fit=crop',
      ctaLink: '#contact',
      secondaryCtaLink: '#services'
    }
  },
  // Legacy hero demo apps (hidden by default)
  {
    id: 'b-hero-1',
    category: 'HERO',
    name: 'Hero 1',
    title: 'Legacy Practice Login Screen',
    variant: 'Hero1',
    blockKey: 'hero-1',
    isPremium: false,
    status: 'DRAFT',
    sortOrder: 10,
    isDemoNeedsCleanup: true,
    description: 'Contains hardcoded "VR Here" Practice Management Login app — kept in Draft until replaced.',
    defaultData: { headline: 'Accelerate Your Local Business Growth Today' }
  },
  {
    id: 'b-hero-2',
    category: 'HERO',
    name: 'Hero 2',
    title: 'Legacy Full-Page Demo 2',
    variant: 'Hero2',
    blockKey: 'hero-2',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 11,
    isDemoNeedsCleanup: true,
    description: 'Imported 771-line full-page demo — kept in Draft until converted to a clean hero banner.',
    defaultData: { headline: 'Experience Premium Business Services On Demand' }
  },
  {
    id: 'b-hero-3',
    category: 'HERO',
    name: 'Hero 3',
    title: 'Legacy Dashboard Demo 3',
    variant: 'Hero3',
    blockKey: 'hero-3',
    isPremium: true,
    status: 'DRAFT',
    sortOrder: 12,
    isDemoNeedsCleanup: true,
    description: 'Contains legacy "VR Here" dashboard mockup — kept in Draft until cleaned up.',
    defaultData: { headline: 'Empowering Businesses with Cutting-Edge Solutions' }
  },
  {
    id: 'b-hero-4',
    category: 'HERO',
    name: 'Hero 4',
    title: 'Legacy Employee Portal Demo 4',
    variant: 'Hero4',
    blockKey: 'hero-4',
    isPremium: false,
    status: 'DRAFT',
    sortOrder: 13,
    isDemoNeedsCleanup: true,
    description: 'Contains legacy "VR-EMP-042" employee portal demo — kept in Draft until replaced.',
    defaultData: { headline: 'Simplicity meets uncompromised excellence' }
  },

  // ABOUT US (All 5 are clean marketing section blocks)
  {
    id: 'b-about-1',
    category: 'ABOUT',
    name: 'About Us 1',
    title: 'Classic Brand Story & KPI Counters',
    variant: 'AboutUs1',
    blockKey: 'about-1',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 1,
    isDemoNeedsCleanup: false,
    description: 'Dual-column layout with company story, service capsules, photo, and animated milestone counters.',
    defaultData: {
      mainHeading: 'Dedicated to Serving Our Local Community',
      subheading: 'With over a decade of dedicated expertise, we deliver reliable solutions that drive measurable growth.',
      servicesList: ['Trusted Quality', 'Fast Support', 'Verified Local Team'],
      leadsTarget: 1200,
      trafficTarget: 25000,
      rankingsTarget: 45
    }
  },
  {
    id: 'b-about-2',
    category: 'ABOUT',
    name: 'About Us 2',
    title: 'Core Values & Modern Cards Grid',
    variant: 'AboutUs2',
    blockKey: 'about-2',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 2,
    isDemoNeedsCleanup: false,
    description: 'Modern card grid highlighting core pillars: Integrity, Quality, Innovation, and Customer Focus.',
    defaultData: {
      mainHeading: 'Why Our Clients Choose Us Every Day',
      approachHeading: 'Our Approach',
      description: 'We believe in transparency, speed, and continuous improvement across every engagement.'
    }
  },
  {
    id: 'b-about-3',
    category: 'ABOUT',
    name: 'About Us 3',
    title: 'Milestones & Growth Showcase',
    variant: 'AboutUs3',
    blockKey: 'about-3',
    isPremium: true,
    status: 'ACTIVE',
    sortOrder: 3,
    isDemoNeedsCleanup: false,
    description: 'Structured narrative and feature cards detailing company milestones and differentiators.',
    defaultData: {
      mainHeading: 'Our Journey of Growth & Innovation',
      approachHeading: 'Built on Results',
      description: 'From humble beginnings to a trusted regional leader.'
    }
  },
  {
    id: 'b-about-4',
    category: 'ABOUT',
    name: 'About Us 4',
    title: 'Vision & Capabilities Spotlight',
    variant: 'AboutUs4',
    blockKey: 'about-4',
    isPremium: true,
    status: 'ACTIVE',
    sortOrder: 4,
    isDemoNeedsCleanup: false,
    description: 'Atmospheric showcase highlighting team capabilities and strategic vision.',
    defaultData: {
      mainHeading: 'Meet the Team Behind Our Success',
      visionHeading: 'Our Vision',
      description: 'Combining craft, modern tools, and personal accountability.'
    }
  },
  {
    id: 'b-about-5',
    category: 'ABOUT',
    name: 'About Us 5',
    title: 'Mission, Vision & Story Layout',
    variant: 'AboutUs5',
    blockKey: 'about-5',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 5,
    isDemoNeedsCleanup: false,
    description: 'Editorial story layout paired with value cards for mission, vision, and culture.',
    defaultData: {
      mainHeading: 'Our Vision for the Future',
      storyHeading: 'Our Story',
      paragraph1: 'Founded to solve real customer problems with honest pricing and dependable service.',
      paragraph2: 'Today we partner with hundreds of families and growing businesses across the region.'
    }
  },

  // SERVICES (All 3 are clean section blocks)
  {
    id: 'b-services-1',
    category: 'SERVICES',
    name: 'Services 1',
    title: 'Responsive Service Icon Grid',
    variant: 'Services1',
    blockKey: 'services-1',
    isPremium: false,
    status: 'ACTIVE',
    sortOrder: 1,
    isDemoNeedsCleanup: false,
    description: 'Responsive multi-column cards with icons, summary descriptions, and call-to-action links.',
    defaultData: {
      serviceMotto: 'What We Offer',
      mainTitle: 'Comprehensive Services Tailored for You',
      description: 'Explore our popular packages designed to meet your specific goals.'
    }
  },
  {
    id: 'b-services-2',
    category: 'SERVICES',
    name: 'Services 2',
    title: 'Interactive Accordion Service Explorer',
    variant: 'Services2',
    blockKey: 'services-2',
    isPremium: true,
    status: 'ACTIVE',
    sortOrder: 2,
    isDemoNeedsCleanup: false,
    description: 'Expandable service showcase allowing visitors to explore detailed offerings neatly.',
    defaultData: {
      serviceMotto: 'Specialized Solutions',
      mainTitle: 'Explore Our Specialized Offerings',
      description: 'Click any category to see what is included.'
    }
  },
  {
    id: 'b-services-3',
    category: 'SERVICES',
    name: 'Services 3',
    title: 'Tabbed Service Matrix',
    variant: 'Services3',
    blockKey: 'services-3',
    isPremium: true,
    status: 'ACTIVE',
    sortOrder: 3,
    isDemoNeedsCleanup: false,
    description: 'Category switcher tabs for businesses offering multiple service lines.',
    defaultData: {
      serviceMotto: 'Complete Catalog',
      mainTitle: 'Flexible Plans for Every Need',
      description: 'Switch tabs to compare solutions across departments.'
    }
  }
];

export const DEFAULT_STARTER_TEMPLATES = [
  {
    blockKey: 'tpl-business-pro',
    name: 'Business Growth Pro',
    description: 'Balanced corporate website with sticky contact bar, full-width hero, milestone counters, and service grid.',
    badge: 'RECOMMENDED',
    isPremium: false,
    status: 'ACTIVE',
    blocks: {
      header: 'header-1',
      hero: 'hero-5',
      aboutUs: 'about-1',
      services: 'services-1'
    }
  },
  {
    blockKey: 'tpl-local-hero',
    name: 'Local Services Express',
    description: 'Built for high-volume local calls & WhatsApp leads with accordion service explorer.',
    badge: 'HIGH CONVERSION',
    isPremium: true,
    status: 'ACTIVE',
    blocks: {
      header: 'header-6',
      hero: 'hero-5',
      aboutUs: 'about-2',
      services: 'services-2'
    }
  },
  {
    blockKey: 'tpl-minimal-studio',
    name: 'Minimal Creative Studio',
    description: 'Clean editorial layout with minimalist header, brand story, and tabbed service matrix.',
    badge: 'MODERN',
    isPremium: true,
    status: 'ACTIVE',
    blocks: {
      header: 'header-3',
      hero: 'hero-5',
      aboutUs: 'about-5',
      services: 'services-3'
    }
  }
];

// Merge MongoDB overrides (isPremium, status, sortOrder, defaultProps, description, name) into registry definitions
export function mergeBlocksWithDb(dbBlocks = [], { includeDrafts = true } = {}) {
  const byKey = new Map();
  for (const row of dbBlocks || []) {
    if (row?.blockKey && row.category !== 'TEMPLATE') {
      byKey.set(row.blockKey, row);
    }
  }

  const merged = default3999Blocks.map((base) => {
    const db = byKey.get(base.blockKey);
    if (!db) return base;
    return {
      ...base,
      dbId: db.id,
      name: db.name || base.name,
      description: db.description ?? base.description,
      isPremium: db.isPremium !== undefined ? Boolean(db.isPremium) : base.isPremium,
      status: db.status || base.status,
      sortOrder: db.sortOrder !== undefined ? db.sortOrder : base.sortOrder,
      previewImgUrl: db.previewImgUrl || null,
      defaultData: {
        ...(base.defaultData || {}),
        ...(db.defaultProps && typeof db.defaultProps === 'object' ? db.defaultProps : {})
      }
    };
  });

  const sorted = merged.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  return includeDrafts ? sorted : sorted.filter((b) => b.status === 'ACTIVE');
}

export function mergeTemplatesWithDb(dbBlocks = []) {
  const byKey = new Map();
  for (const row of dbBlocks || []) {
    if (row?.category === 'TEMPLATE' && row?.blockKey) {
      byKey.set(row.blockKey, row);
    }
  }

  const merged = DEFAULT_STARTER_TEMPLATES.map((base) => {
    const db = byKey.get(base.blockKey);
    if (!db) return base;
    return {
      ...base,
      dbId: db.id,
      name: db.name || base.name,
      description: db.description || base.description,
      isPremium: db.isPremium !== undefined ? Boolean(db.isPremium) : base.isPremium,
      status: db.status || base.status,
      badge: db.defaultProps?.badge || base.badge,
      blocks: db.defaultProps?.blocks || base.blocks
    };
  });

  // Include any custom templates created by Super Admin in MongoDB
  for (const [key, db] of byKey.entries()) {
    if (!DEFAULT_STARTER_TEMPLATES.some((t) => t.blockKey === key)) {
      merged.push({
        blockKey: key,
        dbId: db.id,
        name: db.name || key,
        description: db.description || '',
        badge: db.defaultProps?.badge || 'CUSTOM',
        isPremium: Boolean(db.isPremium),
        status: db.status || 'ACTIVE',
        blocks: db.defaultProps?.blocks || {
          header: 'header-1',
          hero: 'hero-5',
          aboutUs: 'about-1',
          services: 'services-1'
        }
      });
    }
  }

  return merged;
}
