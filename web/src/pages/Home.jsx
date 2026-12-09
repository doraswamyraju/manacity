import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';
import ClaimBusinessModal from '../components/ClaimBusinessModal';
import UnonboardedEnquiryModal from '../components/UnonboardedEnquiryModal';
import PhoneCollectionModal from '../components/PhoneCollectionModal';
import CityWaitlistModal from '../components/CityWaitlistModal';
import {
  Search,
  MapPin,
  Star,
  Phone,
  MessageSquare,
  ExternalLink,
  ShieldCheck,
  Building2,
  Wrench,
  Sparkles,
  Home as HomeIcon,
  Check,
  ChevronRight,
  ChevronLeft,
  Utensils,
  GraduationCap,
  Scissors,
  Car,
  Plane,
  Heart,
  MoreHorizontal,
  Flame,
  ArrowRight,
  CheckCircle,
  Clock,
  Send,
  X,
  QrCode,
  Tag,
  Compass,
  Briefcase,
  Zap
} from 'lucide-react';

export default function Home({
  onNavigateToLogin,
  onNavigateToRegister,
  onNavigateToPrivacy,
  onNavigateToTerms,
  onNavigateToDelete,
  onNavigateToSuperAdmin,
  user
}) {
  const { city: routeCity, category: routeCategory } = useParams();
  const navigate = useNavigate();

  const defaultHeroCategories = useMemo(() => [
    {
      name: 'Corporate & Soft Skills Trainers',
      shortName: 'Corporate Trainers',
      slug: 'corporate-soft-skills-trainers',
      filterValue: 'Corporate & Soft Skills Trainers',
      subtitle: 'Soft Skills, AI & Leadership',
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=320&auto=format&fit=crop&q=80',
      accent: '#2563eb'
    },
    {
      name: 'Open Plots & Real Estate',
      shortName: 'Open Plots',
      slug: 'real-estate',
      filterValue: 'Real Estate',
      subtitle: 'Plots, Villas & Agents',
      image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=320&auto=format&fit=crop&q=80',
      accent: '#9333ea'
    },
    {
      name: 'Digital Marketing',
      shortName: 'Digital Marketing',
      slug: 'digital-marketing',
      filterValue: 'Digital Marketing',
      subtitle: 'SEO, Ads & Branding',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=320&auto=format&fit=crop&q=80',
      accent: '#0ea5e9'
    },
    {
      name: 'CA & Tax Consultants',
      shortName: 'CA & Tax',
      slug: 'auditor-ca-tax-consultant',
      filterValue: 'Auditor / CA / Tax Consultant',
      subtitle: 'GST, ITR & Audit',
      image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=320&auto=format&fit=crop&q=80',
      accent: '#059669'
    },
    {
      name: 'Doctors & Clinics',
      shortName: 'Doctors',
      slug: 'doctors',
      filterValue: 'Clinics & Health',
      subtitle: 'Hospitals & Specialists',
      image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=320&auto=format&fit=crop&q=80',
      accent: '#0284c7'
    },
    {
      name: 'Restaurants & Cafes',
      shortName: 'Restaurants',
      slug: 'restaurants',
      filterValue: 'Restaurants',
      subtitle: 'Dining & Local Food',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=320&auto=format&fit=crop&q=80',
      accent: '#f97316'
    },
    {
      name: 'Hotels & Lodging',
      shortName: 'Hotels',
      slug: 'hotels',
      filterValue: 'Hotels & Lodging',
      subtitle: 'Stays & Resorts',
      image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=320&auto=format&fit=crop&q=80',
      accent: '#0d9488'
    },
    {
      name: 'Travel & Cabs',
      shortName: 'Travel & Cabs',
      slug: 'travel',
      filterValue: 'Travel',
      subtitle: 'Taxis & Tour Packages',
      image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=320&auto=format&fit=crop&q=80',
      accent: '#3b82f6'
    },
    {
      name: 'Home Services',
      shortName: 'Home Services',
      slug: 'home-services',
      filterValue: 'Home Services',
      subtitle: 'AC, Plumber & Electrical',
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=320&auto=format&fit=crop&q=80',
      accent: '#16a34a'
    },
    {
      name: 'Education & Coaching',
      shortName: 'Education',
      slug: 'education',
      filterValue: 'Education',
      subtitle: 'Schools & Institutes',
      image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=320&auto=format&fit=crop&q=80',
      accent: '#d97706'
    },
    {
      name: 'Beauty & Spa',
      shortName: 'Beauty & Spa',
      slug: 'beauty',
      filterValue: 'Beauty',
      subtitle: 'Salons & Wellness',
      image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=320&auto=format&fit=crop&q=80',
      accent: '#ec4899'
    },
    {
      name: 'Automotive',
      shortName: 'Automotive',
      slug: 'automotive',
      filterValue: 'Automotive',
      subtitle: 'Car, Bike & Service',
      image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=320&auto=format&fit=crop&q=80',
      accent: '#4f46e5'
    }
  ], []);

  const defaultQuickServices = useMemo(() => [
    {
      name: 'AC Repair & Service',
      shortName: 'AC Repair & Service',
      slug: 'ac-repair-service',
      filterValue: 'AC Repair & Service',
      subtitle: 'Gas Refill, Jet Wash & Install',
      badge: 'Most Booked',
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format&fit=crop&q=80',
      accent: '#38bdf8'
    },
    {
      name: 'Electrician',
      shortName: 'Electrician',
      slug: 'electrician',
      filterValue: 'Electrician',
      subtitle: 'Wiring, Fans, MCB & Inverter',
      badge: '30 Min Arrival',
      image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=500&auto=format&fit=crop&q=80',
      accent: '#fbbf24'
    },
    {
      name: 'Plumber',
      shortName: 'Plumber',
      slug: 'plumber',
      filterValue: 'Plumber',
      subtitle: 'Leaks, Taps, Motors & Fittings',
      badge: 'Urgent Fix',
      image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?w=500&auto=format&fit=crop&q=80',
      accent: '#38bdf8'
    },
    {
      name: 'House Keeping & Deep Cleaning',
      shortName: 'House Keeping',
      slug: 'house-keeping-cleaning',
      filterValue: 'House Keeping & Deep Cleaning',
      subtitle: 'Full Home, Sofa & Bathroom',
      badge: 'Deep Clean',
      image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=500&auto=format&fit=crop&q=80',
      accent: '#34d399'
    },
    {
      name: 'Shifting (Packers & Movers)',
      shortName: 'Shifting & Movers',
      slug: 'packers-and-movers',
      filterValue: 'Shifting (Packers & Movers)',
      subtitle: 'Home, Office & Local Shifting',
      badge: 'Safe Shifting',
      image: 'https://images.unsplash.com/photo-1600518464441-9154a4dea21b?w=500&auto=format&fit=crop&q=80',
      accent: '#a78bfa'
    },
    {
      name: 'Pest Control',
      shortName: 'Pest Control',
      slug: 'pest-control',
      filterValue: 'Pest Control',
      subtitle: 'Termite, Cockroach & Mosquito',
      badge: 'Odourless',
      image: 'https://images.unsplash.com/photo-1563453392212-326f5e854473?w=500&auto=format&fit=crop&q=80',
      accent: '#4ade80'
    },
    {
      name: 'RO & Water Purifier Service',
      shortName: 'RO Purifier Service',
      slug: 'ro-water-purifier-service',
      filterValue: 'RO & Water Purifier Service',
      subtitle: 'Filter Change, AMC & Repair',
      badge: 'Same Day',
      image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=500&auto=format&fit=crop&q=80',
      accent: '#22d3ee'
    },
    {
      name: 'Carpenter',
      shortName: 'Carpenter',
      slug: 'carpenter',
      filterValue: 'Carpenter',
      subtitle: 'Furniture, Doors & Locks',
      badge: 'Skilled Pro',
      image: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?w=500&auto=format&fit=crop&q=80',
      accent: '#f59e0b'
    },
    {
      name: 'Painting & Waterproofing',
      shortName: 'Home Painting',
      slug: 'painting-waterproofing',
      filterValue: 'Painting & Waterproofing',
      subtitle: 'Interior, Exterior & Damp Fix',
      badge: 'Free Quote',
      image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=500&auto=format&fit=crop&q=80',
      accent: '#f472b6'
    },
    {
      name: 'Washing Machine Repair',
      shortName: 'Washing Machine',
      slug: 'washing-machine-repair',
      filterValue: 'Washing Machine Repair',
      subtitle: 'Front Load, Top Load & Semi',
      badge: 'Doorstep',
      image: 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=500&auto=format&fit=crop&q=80',
      accent: '#818cf8'
    },
    {
      name: 'Refrigerator Repair',
      shortName: 'Fridge Repair',
      slug: 'refrigerator-repair',
      filterValue: 'Refrigerator Repair',
      subtitle: 'Cooling, Gas & Compressor',
      badge: 'All Brands',
      image: 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=500&auto=format&fit=crop&q=80',
      accent: '#60a5fa'
    },
    {
      name: 'CCTV & Security Installation',
      shortName: 'CCTV Installation',
      slug: 'cctv-security-installation',
      filterValue: 'CCTV & Security Installation',
      subtitle: 'HD Cameras, DVR & Mobile View',
      badge: 'HD Setup',
      image: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=500&auto=format&fit=crop&q=80',
      accent: '#94a3b8'
    },
    {
      name: 'Inverter & Battery Service',
      shortName: 'Inverter & Battery',
      slug: 'inverter-battery-service',
      filterValue: 'Inverter & Battery Service',
      subtitle: 'Backup Setup, Repair & Swap',
      badge: '24/7 Power',
      image: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=500&auto=format&fit=crop&q=80',
      accent: '#facc15'
    },
    {
      name: 'Water Tank Cleaning',
      shortName: 'Tank Cleaning',
      slug: 'water-tank-cleaning',
      filterValue: 'Water Tank Cleaning',
      subtitle: 'Mechanized Sump & Overhead',
      badge: 'Hygienic',
      image: 'https://images.unsplash.com/photo-1527018601619-a508a2be00cd?w=500&auto=format&fit=crop&q=80',
      accent: '#22d3ee'
    },
    {
      name: 'Geyser & Solar Heater Repair',
      shortName: 'Geyser & Solar',
      slug: 'geyser-solar-heater-repair',
      filterValue: 'Geyser & Solar Heater Repair',
      subtitle: 'Instant Geyser & Solar Fix',
      badge: 'Fast Fix',
      image: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?w=500&auto=format&fit=crop&q=80',
      accent: '#fb923c'
    },
    {
      name: 'Doorstep Car & Bike Wash',
      shortName: 'Car & Bike Wash',
      slug: 'doorstep-car-bike-wash',
      filterValue: 'Doorstep Car & Bike Wash',
      subtitle: 'Foam Wash, Interior & Polish',
      badge: 'At Home',
      image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?w=500&auto=format&fit=crop&q=80',
      accent: '#fb7185'
    }
  ], []);

  const [dbHeroCategories, setDbHeroCategories] = useState([]);
  const [dbQuickServices, setDbQuickServices] = useState([]);

  useEffect(() => {
    axios
      .get('/api/public/categories?heroOnly=true')
      .then((res) => {
        const list = res.data?.categories || [];
        if (list.length > 0) {
          const mainList = list.filter((c) => c.displaySection !== 'QUICK_SERVICE');
          const quickList = list.filter((c) => c.displaySection === 'QUICK_SERVICE');

          if (mainList.length > 0) {
            setDbHeroCategories(
              mainList.map((c) => ({
                name: c.name,
                shortName: c.shortName || c.name,
                slug: c.slug,
                filterValue: c.name,
                subtitle: c.subtitle || (c.subcategories?.slice(0, 2).join(', ') || 'Verified Local Services'),
                image: c.thumbnailUrl || 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=320&auto=format&fit=crop&q=80',
                accent: c.accentColor || '#2563eb'
              }))
            );
          }

          if (quickList.length > 0) {
            setDbQuickServices(
              quickList.map((c) => ({
                name: c.name,
                shortName: c.shortName || c.name,
                slug: c.slug,
                filterValue: c.name,
                subtitle: c.subtitle || (c.subcategories?.slice(0, 2).join(', ') || 'Fast Doorstep Service'),
                badge: c.badgeText || 'Instant Service',
                image: c.thumbnailUrl || 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=500&auto=format&fit=crop&q=80',
                accent: c.accentColor || '#38bdf8'
              }))
            );
          }
        }
      })
      .catch(() => {});
  }, []);

  const heroCategories = dbHeroCategories.length > 0 ? dbHeroCategories : defaultHeroCategories;
  const quickServices = dbQuickServices.length > 0 ? dbQuickServices : defaultQuickServices;
  const allHeroSelectableCategories = useMemo(
    () => [...heroCategories, ...quickServices],
    [heroCategories, quickServices]
  );

  const resolveCategoryFromSlug = (slugOrName) => {
    if (!slugOrName || slugOrName.toLowerCase() === 'all') return 'All';
    const lowered = slugOrName.toLowerCase();
    const matched = allHeroSelectableCategories.find(
      (c) =>
        c.slug.toLowerCase() === lowered ||
        c.name.toLowerCase() === lowered ||
        c.shortName.toLowerCase() === lowered ||
        c.filterValue.toLowerCase() === lowered
    );
    return matched ? matched.filterValue : decodeURIComponent(slugOrName).replace(/-/g, ' ');
  };

  const [selectedCity, setSelectedCity] = useState(
    routeCity && routeCity.toLowerCase() === 'tirupati' ? routeCity.toLowerCase() : 'tirupati'
  );
  const [selectedCategory, setSelectedCategory] = useState(() => resolveCategoryFromSlug(routeCategory));
  const [listings, setListings] = useState([]);
  const [popularBusinesses, setPopularBusinesses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [popularLoading, setPopularLoading] = useState(false);

  // Waitlist modal state for city lock
  const [waitlistModalCity, setWaitlistModalCity] = useState(null);

  // Modals & Overlays
  const [selectedLeadModal, setSelectedLeadModal] = useState(null);
  const [unonboardedTargetBusiness, setUnonboardedTargetBusiness] = useState(null);
  const [claimModalInfo, setClaimModalInfo] = useState(null);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [pendingEnquiryAction, setPendingEnquiryAction] = useState(null);

  // Quick Quotes / Requirements Modal
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    requirement: '',
    category: 'Home Services',
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    city: 'tirupati'
  });
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  const [leadForm, setLeadForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  useEffect(() => {
    document.body.classList.add('light-mode');
    document.body.setAttribute('data-theme', 'light');
  }, []);

  // Sync selectedCategory when route params change (e.g. /:city/:category)
  useEffect(() => {
    if (routeCategory) {
      setSelectedCategory(resolveCategoryFromSlug(routeCategory));
    }
  }, [routeCategory]);

  // Fetch Popular Businesses independently so the Hero Row 2 stays populated while filtering
  const fetchPopularBusinesses = async () => {
    setPopularLoading(true);
    try {
      const res = await axios.get(`/api/phase1/directory/${selectedCity}/all?category=All`);
      setPopularBusinesses(res.data?.listings || []);
    } catch (err) {
      console.error('Error fetching popular businesses:', err);
      setPopularBusinesses([]);
    } finally {
      setPopularLoading(false);
    }
  };

  useEffect(() => {
    fetchPopularBusinesses();
  }, [selectedCity]);

  // Fetch verified directory listings strictly live from database for Tirupati
  const fetchListings = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/api/phase1/directory/${selectedCity}/all?category=${encodeURIComponent(selectedCategory)}`
      );
      setListings(res.data?.listings || []);
    } catch (err) {
      console.error('Error fetching listings:', err);
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [selectedCity, selectedCategory]);

  const handleSelectCategory = (categoryFilterValue, slug, shouldScroll = true) => {
    const resolved = categoryFilterValue || 'All';
    setSelectedCategory(resolved);
    if (resolved === 'All') {
      navigate('/', { replace: false });
    } else if (slug) {
      navigate(`/${selectedCity}/${slug}`, { replace: false });
    }
    if (shouldScroll) {
      setTimeout(() => {
        const el = document.getElementById('trending-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  // City selection handler with Tirupati Region Lock
  const handleCityChange = (city) => {
    if (city && city.toLowerCase() !== 'tirupati') {
      setWaitlistModalCity(city);
      return;
    }
    setSelectedCity(city);
  };

  // Auth Guard for Leads
  const handleEnquiryAuthGuard = (actionCallback) => {
    if (!user) {
      onNavigateToLogin();
      return;
    }
    if (!user.phone) {
      setPendingEnquiryAction(() => actionCallback);
      setShowPhoneModal(true);
      return;
    }
    actionCallback();
  };

  const handleCallClick = (listing) => {
    // Do not send direct leads/calls to unallotted clients; capture & hold in ManaCity
    if (listing.isAllotted === false) {
      setSelectedLeadModal(listing);
      return;
    }
    handleEnquiryAuthGuard(async () => {
      try {
        await axios.post('/api/phase1/lead', {
          businessGroupId: listing.id,
          channel: 'CALL'
        });
      } catch (e) {}
      window.location.href = `tel:${listing.phone}`;
    });
  };

  const handleWhatsAppClick = (listing) => {
    // Do not send direct WhatsApp leads to unallotted clients; capture & hold in ManaCity
    if (listing.isAllotted === false) {
      setSelectedLeadModal(listing);
      return;
    }
    handleEnquiryAuthGuard(async () => {
      try {
        await axios.post('/api/phase1/lead', {
          businessGroupId: listing.id,
          channel: 'WHATSAPP'
        });
      } catch (e) {}
      const text = encodeURIComponent(`Hi ${listing.businessName}, I found your business on ManaCity.in and would like to get a quote.`);
      window.open(`https://wa.me/${(listing.whatsApp || listing.phone || '').replace(/[^0-9]/g, '')}?text=${text}`, '_blank');
    });
  };

  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/phase1/lead', {
        businessGroupId: selectedLeadModal.id,
        channel: 'FORM',
        contactName: leadForm.name,
        contactPhone: leadForm.phone,
        contactEmail: leadForm.email,
        message: leadForm.message
      });
      setLeadSubmitted(true);
      setTimeout(() => {
        setLeadSubmitted(false);
        setSelectedLeadModal(null);
        setLeadForm({ name: '', phone: '', email: '', message: '' });
      }, 2000);
    } catch (e) {
      alert('Inquiry sent successfully!');
      setSelectedLeadModal(null);
    }
  };

  // Submit Free Quotes Request
  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    setQuoteSubmitting(true);
    try {
      await axios.post('/api/phase1/unmatched-query', {
        searchQuery: quoteForm.requirement,
        city: 'tirupati',
        customerName: quoteForm.name || 'ManaCity User',
        customerPhone: quoteForm.phone,
        customerEmail: quoteForm.email,
        category: quoteForm.category
      });
      setQuoteSubmitted(true);
      setTimeout(() => {
        setQuoteSubmitted(false);
        setShowQuoteModal(false);
        setQuoteForm({
          requirement: '',
          category: 'Home Services',
          name: user?.name || '',
          phone: user?.phone || '',
          email: user?.email || '',
          city: 'tirupati'
        });
      }, 2200);
    } catch (err) {
      alert('Could not submit request. Please try again.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  // Filter tabs for Trending / Category Companies section
  const trendingTabs = [
    'All',
    'Corporate & Soft Skills Trainers',
    'Real Estate',
    'Digital Marketing',
    'Restaurants',
    'Clinics & Health',
    'Home Services',
    'Travel'
  ];

  // Ensure smooth infinite marquee track even when DB has a small number of businesses
  const popularMarqueeHalf = useMemo(() => {
    if (!popularBusinesses || popularBusinesses.length === 0) return [];
    const minCardsPerHalf = 8;
    const repeats = Math.max(1, Math.ceil(minCardsPerHalf / popularBusinesses.length));
    const list = [];
    for (let i = 0; i < repeats; i++) {
      popularBusinesses.forEach((biz) => list.push(biz));
    }
    return list;
  }, [popularBusinesses]);

  const activeCategoryObj = useMemo(() => {
    if (selectedCategory === 'All') return null;
    return allHeroSelectableCategories.find(
      (c) =>
        c.filterValue.toLowerCase() === selectedCategory.toLowerCase() ||
        c.name.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [selectedCategory, allHeroSelectableCategories]);

  return (
    <div style={{ width: '100%', minHeight: '100vh', backgroundColor: '#ffffff', color: '#0f172a', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      
      {/* Smooth Infinite Auto-Scroll Marquee Styles */}
      <style>{`
        @keyframes heroMarqueeLeft {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes heroMarqueeRight {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .mc-marquee-viewport {
          position: relative;
          overflow: hidden;
          width: 100%;
          -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 3.5%, #000 96.5%, transparent 100%);
          mask-image: linear-gradient(to right, transparent 0%, #000 3.5%, #000 96.5%, transparent 100%);
        }
        .mc-marquee-track {
          display: flex;
          width: max-content;
          gap: 0.9rem;
          padding: 0.35rem 0.25rem;
          will-change: transform;
        }
        .mc-marquee-categories {
          animation: heroMarqueeLeft 38s linear infinite;
        }
        .mc-marquee-businesses {
          animation: heroMarqueeRight 46s linear infinite;
        }
        .mc-marquee-quick {
          animation: heroMarqueeLeft 44s linear infinite;
        }
        .mc-marquee-viewport:hover .mc-marquee-track,
        .mc-marquee-viewport:focus-within .mc-marquee-track {
          animation-play-state: paused;
        }
        .mc-cat-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px -6px rgba(37, 99, 235, 0.2);
          border-color: #93c5fd !important;
        }
        .mc-biz-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 24px -6px rgba(15, 23, 42, 0.14);
          border-color: #93c5fd !important;
        }
        .mc-quick-card {
          position: relative;
          overflow: hidden;
          transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.28s ease, border-color 0.28s ease;
        }
        .mc-quick-card:hover {
          transform: translateY(-6px) scale(1.015);
          box-shadow: 0 22px 38px -10px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(251, 191, 36, 0.55);
          border-color: rgba(251, 191, 36, 0.7) !important;
        }
        .mc-quick-card .mc-quick-img {
          transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mc-quick-card:hover .mc-quick-img {
          transform: scale(1.09);
        }
        .mc-quick-card:hover .mc-quick-cta {
          background-color: #fbbf24 !important;
          color: #0f172a !important;
        }
        @keyframes quickPulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(1.35); }
        }
        @media (prefers-reduced-motion: reduce) {
          .mc-marquee-categories,
          .mc-marquee-businesses,
          .mc-marquee-quick {
            animation: none;
          }
          .mc-marquee-viewport {
            overflow-x: auto;
            -webkit-mask-image: none;
            mask-image: none;
          }
        }
      `}</style>

      {/* 1. Global Header (Permanent Search Bar in Header) */}
      <Header
        user={user}
        selectedCity={selectedCity}
        onCityChange={handleCityChange}
        onCategorySelect={(catName, catSlug) => {
          const resolved = resolveCategoryFromSlug(catSlug || catName);
          handleSelectCategory(resolved, catSlug);
        }}
      />

      {/* 2. Redesigned Hero Section: Compact Intro + Row 1 (Auto-Scrolling Categories) + Row 2 (Auto-Scrolling Popular Businesses) */}
      <section style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #eff6ff 0%, #f8fafc 55%, #ffffff 100%)',
        padding: '1.75rem 0 2.25rem',
        borderBottom: '1px solid #e2e8f0',
        overflow: 'hidden',
        zIndex: 20
      }}>
        {/* Subtle Decorative Radial Glow */}
        <div style={{
          position: 'absolute',
          top: '-80px',
          right: '5%',
          width: '420px',
          height: '420px',
          background: 'radial-gradient(circle, rgba(37,99,235,0.09) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        {/* Top Compact Hero Heading Row */}
        <div style={{
          maxWidth: '1240px',
          margin: '0 auto 1.35rem',
          padding: '0 1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          position: 'relative',
          zIndex: 1
        }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#dbeafe',
              color: '#1d4ed8',
              padding: '0.28rem 0.75rem',
              borderRadius: '20px',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              marginBottom: '0.55rem'
            }}>
              <Sparkles size={13} color="#2563eb" />
              TIRUPATI'S TRUSTED LOCAL HUB
            </div>

            <h1 style={{
              fontSize: 'clamp(1.65rem, 3.2vw, 2.35rem)',
              fontWeight: 900,
              lineHeight: 1.15,
              color: '#0f172a',
              letterSpacing: '-0.025em',
              margin: '0 0 0.4rem'
            }}>
              Your City. <span style={{ color: '#2563eb' }}>Everything</span> You Need.
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem 1.15rem' }}>
              <span style={{ fontSize: '0.88rem', color: '#475569', fontWeight: 500 }}>
                Pick a category to explore verified companies in <strong style={{ textTransform: 'capitalize', color: '#0f172a' }}>{selectedCity}</strong>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.76rem', fontWeight: 700, color: '#16a34a' }}>
                <CheckCircle size={13} /> Verified Businesses
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.76rem', fontWeight: 700, color: '#d97706' }}>
                <Star size={13} fill="#d97706" /> Real Reviews
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowQuoteModal(true)}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                padding: '0.68rem 1.25rem',
                fontSize: '0.85rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                boxShadow: '0 8px 18px rgba(37, 99, 235, 0.25)'
              }}
            >
              Get Free Quotes
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* HERO ROW 1: Auto-Scrolling Category Small Image Cards */}
        <div style={{ maxWidth: '1360px', margin: '0 auto 1.35rem', position: 'relative', zIndex: 1 }}>
          <div style={{
            maxWidth: '1240px',
            margin: '0 auto 0.55rem',
            padding: '0 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Explore Categories
              </span>
              <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600 }}>
                • Click any category to view companies
              </span>
            </div>
            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => handleSelectCategory('All', null, false)}
                style={{
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  border: '1px solid #bfdbfe',
                  borderRadius: '16px',
                  padding: '0.22rem 0.7rem',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Showing: {activeCategoryObj?.shortName || selectedCategory} ✕
              </button>
            )}
          </div>

          <div className="mc-marquee-viewport">
            <div className="mc-marquee-track mc-marquee-categories">
              {[...heroCategories, ...heroCategories].map((cat, idx) => {
                const isSelected =
                  selectedCategory !== 'All' &&
                  (selectedCategory.toLowerCase() === cat.filterValue.toLowerCase() ||
                    selectedCategory.toLowerCase() === cat.name.toLowerCase());

                return (
                  <a
                    key={`${cat.slug}-${idx}`}
                    href={`/${selectedCity}/${cat.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSelectCategory(cat.filterValue, cat.slug, true);
                    }}
                    className="mc-cat-card"
                    style={{
                      width: '148px',
                      flexShrink: 0,
                      backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                      border: isSelected ? `2px solid ${cat.accent}` : '1px solid #e2e8f0',
                      borderRadius: '16px',
                      padding: '0.5rem',
                      textDecoration: 'none',
                      color: '#0f172a',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      gap: '0.45rem',
                      boxShadow: isSelected
                        ? `0 10px 22px -6px ${cat.accent}35`
                        : '0 3px 10px rgba(15, 23, 42, 0.04)',
                      transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{
                      width: '100%',
                      height: '74px',
                      borderRadius: '11px',
                      overflow: 'hidden',
                      backgroundColor: '#f1f5f9',
                      position: 'relative'
                    }}>
                      <img
                        src={cat.image}
                        alt={cat.name}
                        loading="eager"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      {isSelected && (
                        <span style={{
                          position: 'absolute',
                          top: '5px',
                          right: '5px',
                          backgroundColor: cat.accent,
                          color: '#ffffff',
                          borderRadius: '999px',
                          width: '18px',
                          height: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <div style={{ width: '100%', padding: '0 0.15rem 0.1rem' }}>
                      <div style={{
                        fontSize: '0.8rem',
                        fontWeight: 800,
                        color: isSelected ? cat.accent : '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {cat.shortName}
                      </div>
                      <div style={{
                        fontSize: '0.68rem',
                        color: '#64748b',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: '0.1rem'
                      }}>
                        {cat.subtitle}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* HERO ROW 2: Auto-Scrolling Popular Businesses */}
        <div style={{ maxWidth: '1360px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{
            maxWidth: '1240px',
            margin: '0 auto 0.55rem',
            padding: '0 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Flame size={16} color="#f97316" fill="#f97316" />
              <span style={{ fontSize: '0.82rem', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Popular Businesses in {selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('trending-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#2563eb',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem'
              }}
            >
              View All <ChevronRight size={14} />
            </button>
          </div>

          {popularLoading ? (
            <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 1.5rem', display: 'flex', gap: '0.9rem', overflow: 'hidden' }}>
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  style={{
                    width: '275px',
                    height: '84px',
                    borderRadius: '16px',
                    backgroundColor: '#f1f5f9',
                    border: '1px solid #e2e8f0',
                    flexShrink: 0
                  }}
                />
              ))}
            </div>
          ) : popularMarqueeHalf.length === 0 ? (
            <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 1.5rem' }}>
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px dashed #cbd5e1',
                borderRadius: '16px',
                padding: '1rem 1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <Building2 size={20} color="#2563eb" />
                  <span style={{ fontSize: '0.86rem', color: '#475569', fontWeight: 600 }}>
                    Featured verified businesses in Tirupati will auto-scroll here as they onboard.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => (onNavigateToRegister ? onNavigateToRegister() : navigate('/register'))}
                  style={{
                    backgroundColor: '#eff6ff',
                    color: '#2563eb',
                    border: '1px solid #bfdbfe',
                    borderRadius: '10px',
                    padding: '0.45rem 0.9rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  List Your Business
                </button>
              </div>
            </div>
          ) : (
            <div className="mc-marquee-viewport">
              <div className="mc-marquee-track mc-marquee-businesses">
                {[...popularMarqueeHalf, ...popularMarqueeHalf].map((biz, idx) => {
                  const thumb =
                    biz.logoUrl ||
                    biz.coverImage ||
                    biz.coverImageUrl ||
                    biz.photos?.[0] ||
                    'https://images.unsplash.com/photo-1497366216548-37526070297c?w=240&auto=format&fit=crop&q=80';
                  const profileUrl = biz.subdomain
                    ? `https://${biz.subdomain}.manacity.in`
                    : `/site/${biz.slug || biz.id}`;

                  return (
                    <a
                      key={`${biz.id}-${idx}`}
                      href={profileUrl}
                      target={biz.subdomain ? '_blank' : '_self'}
                      rel={biz.subdomain ? 'noreferrer' : undefined}
                      className="mc-biz-card"
                      style={{
                        width: '280px',
                        flexShrink: 0,
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '0.7rem 0.85rem',
                        textDecoration: 'none',
                        color: '#0f172a',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease'
                      }}
                    >
                      <div style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <img
                          src={thumb}
                          alt={biz.businessName}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: biz.logoUrl ? 'contain' : 'cover',
                            padding: biz.logoUrl ? '3px' : '0'
                          }}
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1497366216548-37526070297c?w=240&auto=format&fit=crop&q=80';
                          }}
                        />
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <span style={{
                            fontSize: '0.86rem',
                            fontWeight: 800,
                            color: '#0f172a',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            {biz.businessName}
                          </span>
                          <ShieldCheck size={14} color="#16a34a" style={{ flexShrink: 0 }} />
                        </div>

                        <div style={{
                          fontSize: '0.72rem',
                          color: '#2563eb',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          marginTop: '0.15rem'
                        }}>
                          {biz.category || 'Verified Business'}
                        </div>

                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginTop: '0.28rem',
                          fontSize: '0.72rem',
                          color: '#64748b',
                          fontWeight: 600
                        }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: '#d97706', fontWeight: 800 }}>
                            <Star size={11} fill="#d97706" /> {biz.rating || 4.9}
                          </span>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.2rem',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}>
                            <MapPin size={11} color="#94a3b8" style={{ flexShrink: 0 }} />
                            {biz.city || 'Tirupati'}
                          </span>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* HERO ROW 3 (SPOTLIGHT): Ultra-Appealing Quick Services Auto-Scrolling Showcase */}
        <div style={{ maxWidth: '1280px', margin: '1.65rem auto 0', padding: '0 1.25rem', position: 'relative', zIndex: 1 }}>
          <div style={{
            position: 'relative',
            borderRadius: '26px',
            background: 'linear-gradient(135deg, #0b1120 0%, #172554 52%, #1d4ed8 100%)',
            padding: '1.5rem 0 1.65rem',
            boxShadow: '0 24px 50px -16px rgba(15, 23, 42, 0.42)',
            border: '1px solid rgba(147, 197, 253, 0.22)',
            overflow: 'hidden'
          }}>
            {/* Ambient Spotlight Glows */}
            <div style={{
              position: 'absolute',
              top: '-90px',
              left: '-60px',
              width: '280px',
              height: '280px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(251, 191, 36, 0.22) 0%, transparent 70%)',
              pointerEvents: 'none'
            }} />
            <div style={{
              position: 'absolute',
              bottom: '-100px',
              right: '-40px',
              width: '320px',
              height: '320px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none'
            }} />

            {/* Quick Services Header Row */}
            <div style={{
              padding: '0 1.5rem 1.1rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.85rem',
              position: 'relative',
              zIndex: 2
            }}>
              <div>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  backgroundColor: 'rgba(251, 191, 36, 0.16)',
                  border: '1px solid rgba(251, 191, 36, 0.42)',
                  color: '#fde68a',
                  padding: '0.24rem 0.72rem',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginBottom: '0.45rem'
                }}>
                  <span style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    backgroundColor: '#34d399',
                    display: 'inline-block',
                    animation: 'quickPulseDot 1.8s ease-in-out infinite'
                  }} />
                  <Zap size={12} color="#fbbf24" fill="#fbbf24" />
                  INSTANT DOORSTEP QUICK SERVICES
                </div>

                <h2 style={{
                  margin: 0,
                  fontSize: 'clamp(1.25rem, 2.2vw, 1.65rem)',
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.2
                }}>
                  Quick Services in {selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}{' '}
                  <span style={{ color: '#fbbf24' }}>at Your Doorstep</span>
                </h2>
                <p style={{
                  margin: '0.28rem 0 0',
                  fontSize: '0.84rem',
                  color: '#cbd5e1',
                  fontWeight: 500
                }}>
                  AC Repair, Electrician, Plumber, House Keeping, Packers &amp; Movers &amp; more — verified local pros ready to help.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#e2e8f0',
                  padding: '0.42rem 0.78rem',
                  borderRadius: '10px',
                  fontSize: '0.75rem',
                  fontWeight: 700
                }}>
                  <Clock size={13} color="#34d399" /> Fast Arrival
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuoteForm((prev) => ({ ...prev, category: 'Home Services' }));
                    setShowQuoteModal(true);
                  }}
                  style={{
                    backgroundColor: '#fbbf24',
                    color: '#0f172a',
                    border: 'none',
                    borderRadius: '11px',
                    padding: '0.58rem 1.15rem',
                    fontSize: '0.82rem',
                    fontWeight: 900,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 8px 20px rgba(251, 191, 36, 0.35)'
                  }}
                >
                  <Zap size={14} fill="#0f172a" /> Book Instant Service
                </button>
              </div>
            </div>

            {/* Auto-Scrolling Full-Bleed Visual Quick Service Cards */}
            <div className="mc-marquee-viewport" style={{ position: 'relative', zIndex: 2 }}>
              <div className="mc-marquee-track mc-marquee-quick" style={{ gap: '1.05rem', padding: '0.45rem 0.5rem 0.55rem' }}>
                {[...quickServices, ...quickServices].map((svc, idx) => {
                  const isSelected =
                    selectedCategory !== 'All' &&
                    (selectedCategory.toLowerCase() === svc.filterValue.toLowerCase() ||
                      selectedCategory.toLowerCase() === svc.name.toLowerCase());

                  return (
                    <a
                      key={`${svc.slug}-${idx}`}
                      href={`/${selectedCity}/${svc.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleSelectCategory(svc.filterValue, svc.slug, true);
                      }}
                      className="mc-quick-card"
                      style={{
                        width: '220px',
                        height: '176px',
                        flexShrink: 0,
                        borderRadius: '18px',
                        border: isSelected
                          ? '2px solid #fbbf24'
                          : '1px solid rgba(255, 255, 255, 0.16)',
                        backgroundColor: '#0f172a',
                        textDecoration: 'none',
                        color: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: isSelected
                          ? '0 0 0 3px rgba(251, 191, 36, 0.35), 0 18px 34px -8px rgba(0, 0, 0, 0.5)'
                          : '0 14px 28px -10px rgba(0, 0, 0, 0.45)',
                        cursor: 'pointer'
                      }}
                    >
                      {/* Full-bleed background photo */}
                      <img
                        src={svc.image}
                        alt={svc.name}
                        className="mc-quick-img"
                        loading="eager"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />

                      {/* Rich Cinematic Dark Gradient Overlay */}
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.25) 0%, rgba(15, 23, 42, 0.55) 48%, rgba(15, 23, 42, 0.94) 100%)'
                      }} />

                      {/* Top Row: Floating Badge + Bolt Icon */}
                      <div style={{
                        position: 'relative',
                        zIndex: 2,
                        padding: '0.68rem 0.72rem 0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.4rem'
                      }}>
                        <span style={{
                          backgroundColor: 'rgba(15, 23, 42, 0.72)',
                          backdropFilter: 'blur(8px)',
                          border: `1px solid ${svc.accent}88`,
                          color: '#ffffff',
                          fontSize: '0.67rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '999px',
                          letterSpacing: '0.02em'
                        }}>
                          {svc.badge || 'Instant Service'}
                        </span>

                        <span style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          backgroundColor: isSelected ? '#fbbf24' : 'rgba(255, 255, 255, 0.18)',
                          backdropFilter: 'blur(6px)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: isSelected ? '#0f172a' : '#fbbf24',
                          border: '1px solid rgba(255, 255, 255, 0.25)'
                        }}>
                          {isSelected ? <Check size={13} strokeWidth={3} /> : <Zap size={13} fill="currentColor" />}
                        </span>
                      </div>

                      {/* Bottom Row: Service Name, Subtitle & Mini CTA Pill */}
                      <div style={{
                        position: 'relative',
                        zIndex: 2,
                        padding: '0 0.78rem 0.75rem'
                      }}>
                        <div style={{
                          fontSize: '0.96rem',
                          fontWeight: 900,
                          color: '#ffffff',
                          lineHeight: 1.2,
                          textShadow: '0 2px 6px rgba(0, 0, 0, 0.65)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {svc.shortName}
                        </div>
                        <div style={{
                          fontSize: '0.72rem',
                          color: '#cbd5e1',
                          fontWeight: 600,
                          marginTop: '0.18rem',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {svc.subtitle}
                        </div>

                        <div style={{ marginTop: '0.52rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span
                            className="mc-quick-cta"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.28rem',
                              backgroundColor: 'rgba(255, 255, 255, 0.16)',
                              backdropFilter: 'blur(6px)',
                              border: '1px solid rgba(255, 255, 255, 0.24)',
                              color: '#ffffff',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              padding: '0.24rem 0.62rem',
                              borderRadius: '8px',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            View Pros <ArrowRight size={11} />
                          </span>
                          <span style={{ fontSize: '0.67rem', fontWeight: 700, color: '#93c5fd' }}>
                            Verified
                          </span>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Get Multiple Quotes Banner (Matching Reference Screenshot 2 with floating price tags) */}
      <section style={{ maxWidth: '1240px', margin: '1.5rem auto 3rem', padding: '0 1.5rem', width: '100%', boxSizing: 'border-box' }}>
        <div style={{
          background: 'linear-gradient(135deg, #fef3c7 0%, #fed7aa 60%, #fdba74 100%)',
          border: '1px solid #fcd34d',
          borderRadius: '24px',
          padding: '2.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2.5rem',
          alignItems: 'center',
          boxShadow: '0 15px 35px -5px rgba(245, 158, 11, 0.18)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#16a34a',
              color: '#ffffff',
              padding: '0.3rem 0.75rem',
              borderRadius: '16px',
              fontSize: '0.75rem',
              fontWeight: 800,
              marginBottom: '1rem',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)'
            }}>
              <Check size={14} />
              BEST DEAL GUARANTEE
            </div>

            <h2 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.2rem)', fontWeight: 900, color: '#78350f', margin: '0 0 0.6rem', lineHeight: 1.25 }}>
              Get Multiple Quotes from Verified Professionals
            </h2>
            <p style={{ fontSize: '0.98rem', color: '#92400e', margin: '0 0 1.75rem', lineHeight: 1.5 }}>
              Compare prices, read reviews, and choose the best service provider in Tirupati.
            </p>

            <button
              type="button"
              onClick={() => setShowQuoteModal(true)}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                padding: '0.85rem 2rem',
                fontSize: '0.95rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)'
              }}
            >
              Get Free Quotes
              <ArrowRight size={17} />
            </button>
          </div>

          {/* Right: Step Workflow + Live Price Floating Cards */}
          <div style={{ position: 'relative' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-around',
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(10px)',
              borderRadius: '20px',
              padding: '1.75rem 1.25rem',
              border: '1px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 10px 25px rgba(0,0,0,0.06)'
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.6rem' }}>
                  <Send size={22} />
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>Post Requirement</div>
              </div>

              <ChevronRight size={20} color="#cbd5e1" />

              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.6rem' }}>
                  <MessageSquare size={22} />
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>Receive Quotes</div>
              </div>

              <ChevronRight size={20} color="#cbd5e1" />

              <div style={{ textAlign: 'center' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.6rem' }}>
                  <CheckCircle size={22} />
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0f172a' }}>Compare & Choose</div>
              </div>
            </div>

            {/* Live Floating Price Bubbles */}
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', justifyContent: 'center' }}>
              <div style={{ backgroundColor: '#ffffff', padding: '0.45rem 0.85rem', borderRadius: '14px', fontSize: '0.78rem', fontWeight: 800, color: '#d97706', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Tag size={13} /> ₹800 AC Service
              </div>
              <div style={{ backgroundColor: '#ffffff', padding: '0.45rem 0.85rem', borderRadius: '14px', fontSize: '0.78rem', fontWeight: 800, color: '#16a34a', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Tag size={13} /> ₹450 Plumbing Visit
              </div>
              <div style={{ backgroundColor: '#ffffff', padding: '0.45rem 0.85rem', borderRadius: '14px', fontSize: '0.78rem', fontWeight: 800, color: '#2563eb', boxShadow: '0 4px 10px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Tag size={13} /> ₹950 Car Detailing
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Trending in Tirupati - Live Database Only */}
      <section id="trending-section" style={{ maxWidth: '1240px', margin: '0 auto', padding: '2rem 1.5rem 4rem', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0f172a', margin: 0 }}>
                {selectedCategory === 'All'
                  ? `Trending in ${selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}`
                  : `${activeCategoryObj?.name || selectedCategory} in ${selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}`}
              </h2>
              <Flame size={26} color="#f97316" fill="#f97316" />
            </div>
            <p style={{ fontSize: '0.9rem', color: '#64748b', margin: '0.35rem 0 0' }}>
              {selectedCategory === 'All'
                ? 'Most popular verified businesses loved by our local community'
                : `Verified companies offering ${activeCategoryObj?.name || selectedCategory} in ${selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}`}
            </p>
          </div>

          {/* Category Filter Pills */}
          <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.35rem', WebkitOverflowScrolling: 'touch' }}>
            {trendingTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  const matched = heroCategories.find((c) => c.filterValue === tab);
                  handleSelectCategory(tab, matched?.slug || null, false);
                }}
                style={{
                  backgroundColor: selectedCategory === tab ? '#2563eb' : '#f1f5f9',
                  color: selectedCategory === tab ? '#ffffff' : '#475569',
                  border: 'none',
                  borderRadius: '24px',
                  padding: '0.5rem 1.15rem',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab === 'Corporate & Soft Skills Trainers' ? 'Corporate Trainers' : tab}
              </button>
            ))}
          </div>
        </div>

        {/* Live Database Listings Container */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748b' }}>
            <div style={{ display: 'inline-block', width: '36px', height: '36px', border: '3px solid #cbd5e1', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 0.8s linear infinite', marginBottom: '0.85rem' }} />
            <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>Loading verified Tirupati businesses from database...</div>
          </div>
        ) : listings.length === 0 ? (
          <div style={{
            backgroundColor: '#f8fafc',
            border: '2px dashed #cbd5e1',
            borderRadius: '24px',
            padding: '3.5rem 2rem',
            textAlign: 'center',
            maxWidth: '680px',
            margin: '0 auto'
          }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Building2 size={32} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
              No Verified Businesses Listed Yet in This Category
            </h3>
            <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.5, margin: '0 0 1.5rem' }}>
              All listings on ManaCity are 100% verified and loaded directly from our live database. Be the first business owner to get featured in Tirupati!
            </p>
            <button
              type="button"
              onClick={() => onNavigateToRegister ? onNavigateToRegister() : window.location.href = '/register'}
              style={{
                backgroundColor: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                padding: '0.8rem 1.85rem',
                fontSize: '0.92rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              List Your Business in Tirupati For Free
              <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '1.75rem'
          }}>
            {listings.map((item) => {
              const bgImage = item.coverImage || item.coverImageUrl || item.photos?.[0] || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80';
              const logoSrc = item.logoUrl || null;
              const profileUrl = item.subdomain
                ? `https://${item.subdomain}.manacity.in`
                : `/site/${item.slug || item.id}`;
              const mapsUrl = item.googleMapsLink || item.googleReviewUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.businessName + ' ' + (item.address || 'Tirupati'))}`;
              const allTags = [...(item.services || []), ...(item.products || [])].filter(Boolean).slice(0, 3);

              return (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
                    transition: 'all 0.25s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-5px)';
                    e.currentTarget.style.boxShadow = '0 18px 32px rgba(0,0,0,0.09)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.04)';
                  }}
                >
                  <div>
                    {/* Card Cover Header with Real Images & Logo Overlay - Click to open business page */}
                    <div
                      onClick={() => window.open(profileUrl, '_blank')}
                      style={{ position: 'relative', height: '175px', overflow: 'hidden', backgroundColor: '#f1f5f9', cursor: 'pointer' }}
                    >
                      <img
                        src={bgImage}
                        alt={item.businessName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
                        onError={(e) => {
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80';
                        }}
                      />
                      
                      {/* Verified / Unclaimed Badge */}
                      <div style={{
                        position: 'absolute',
                        top: '0.75rem',
                        left: '0.75rem',
                        backgroundColor: item.isAllotted === false ? '#d97706' : '#16a34a',
                        color: '#ffffff',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        padding: '0.25rem 0.65rem',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
                      }}>
                        <ShieldCheck size={12} /> {item.isAllotted === false ? 'Unclaimed' : 'Verified'}
                      </div>

                      {/* Favorite Button */}
                      <div
                        onClick={(e) => { e.stopPropagation(); }}
                        style={{
                          position: 'absolute',
                          top: '0.75rem',
                          right: '0.75rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.92)',
                          borderRadius: '50%',
                          width: '34px',
                          height: '34px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                        }}
                      >
                        <Heart size={16} color="#ef4444" />
                      </div>

                      {/* Uploaded Business Logo Avatar Badge */}
                      {logoSrc && (
                        <div style={{
                          position: 'absolute',
                          bottom: '0.75rem',
                          left: '0.85rem',
                          width: '48px',
                          height: '48px',
                          borderRadius: '12px',
                          backgroundColor: '#ffffff',
                          border: '2px solid #ffffff',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '2px'
                        }}>
                          <img
                            src={logoSrc}
                            alt="Logo"
                            style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', objectFit: 'contain' }}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Card Info */}
                    <div style={{ padding: '1.1rem 1.25rem 0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginBottom: '0.45rem' }}>
                        {/* Google Reviews Clickable Link */}
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="View reviews on Google Maps"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            textDecoration: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', backgroundColor: '#fef3c7', color: '#d97706', padding: '0.2rem 0.5rem', borderRadius: '8px', fontSize: '0.76rem', fontWeight: 800 }}>
                            <Star size={12} fill="#d97706" />
                            <span>{item.rating || 4.9}</span>
                          </div>
                          <span style={{ fontSize: '0.74rem', color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}>
                            ({item.reviewCount || 45})
                          </span>
                          <ExternalLink size={11} color="#2563eb" />
                        </a>

                        <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 700, backgroundColor: '#f1f5f9', padding: '0.15rem 0.55rem', borderRadius: '12px' }}>
                          {item.category}
                        </span>
                      </div>

                      {/* Clickable Business Name */}
                      <h3
                        onClick={() => window.open(profileUrl, '_blank')}
                        style={{
                          fontSize: '1.08rem',
                          fontWeight: 800,
                          color: '#0f172a',
                          margin: '0 0 0.45rem',
                          lineHeight: 1.3,
                          cursor: 'pointer'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = '#2563eb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = '#0f172a'; }}
                      >
                        {item.businessName}
                      </h3>

                      <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 0.65rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <MapPin size={14} color="#94a3b8" />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.address || 'Tirupati, Andhra Pradesh'}
                        </span>
                      </p>

                      {/* Showcase Services / Products added in Onboarding */}
                      {allTags.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.5rem' }}>
                          {allTags.map((tag, tIdx) => (
                            <span
                              key={tIdx}
                              style={{
                                fontSize: '0.72rem',
                                color: '#334155',
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                padding: '0.18rem 0.5rem',
                                borderRadius: '6px',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '170px'
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '0.6rem' }}>
                    {item.isAllotted === false ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedLeadModal(item)}
                          style={{
                            flex: 1,
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '0.6rem',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <Send size={13} /> Enquire
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setClaimModalInfo({
                              businessGroupId: item.id,
                              googlePlaceId: item.googlePlaceId || '',
                              name: item.businessName
                            })
                          }
                          style={{
                            flex: 1,
                            backgroundColor: '#fffbeb',
                            color: '#b45309',
                            border: '1px solid #fcd34d',
                            borderRadius: '10px',
                            padding: '0.6rem',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <ShieldCheck size={13} /> Claim Profile
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCallClick(item)}
                          style={{
                            flex: 1,
                            backgroundColor: '#0284c7',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '0.6rem',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <Phone size={14} /> Call
                        </button>

                        <button
                          type="button"
                          onClick={() => handleWhatsAppClick(item)}
                          style={{
                            flex: 1,
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '0.6rem',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.35rem'
                          }}
                        >
                          <MessageSquare size={14} /> WhatsApp
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => window.open(profileUrl, '_blank')}
                      style={{
                        backgroundColor: '#f1f5f9',
                        color: '#475569',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '0.6rem 0.8rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="View Details"
                    >
                      <ExternalLink size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Tirupati in Your Pocket - Enhanced Rich Presentation (Matching Reference Screenshot 3) */}
      <section style={{
        background: 'linear-gradient(180deg, #f8fafc 0%, #edf4fc 100%)',
        borderTop: '1px solid #e2e8f0',
        borderBottom: '1px solid #e2e8f0',
        padding: '5rem 1.5rem',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Scenic Tirupati Gopuram Background Watermark */}
        <div style={{
          position: 'absolute',
          right: '5%',
          top: '50%',
          transform: 'translateY(-50%)',
          width: '450px',
          height: '450px',
          opacity: 0.12,
          backgroundImage: 'url(https://images.unsplash.com/photo-1609766857041-ed402ea8069a?w=800&auto=format&fit=crop&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: '50%',
          filter: 'grayscale(100%)',
          pointerEvents: 'none'
        }} />

        <div style={{
          maxWidth: '1240px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '3.5rem',
          alignItems: 'center',
          position: 'relative',
          zIndex: 1
        }}>
          
          {/* Mobile Mockup Visual with Surrounding Floating Feature Bubbles */}
          <div style={{ position: 'relative', textAlign: 'center', display: 'flex', justifyContent: 'center' }}>
            
            {/* Floating Bubble 1: Nearby Businesses */}
            <div style={{
              position: 'absolute',
              top: '15%',
              left: '5%',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '0.6rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0',
              zIndex: 3
            }}>
              <Compass size={18} color="#2563eb" />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>Nearby Businesses</span>
            </div>

            {/* Floating Bubble 2: Instant Directions */}
            <div style={{
              position: 'absolute',
              top: '45%',
              right: '2%',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '0.6rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0',
              zIndex: 3
            }}>
              <MapPin size={18} color="#ef4444" />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>Instant Directions</span>
            </div>

            {/* Floating Bubble 3: Real Reviews */}
            <div style={{
              position: 'absolute',
              bottom: '12%',
              left: '8%',
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '0.6rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
              border: '1px solid #e2e8f0',
              zIndex: 3
            }}>
              <Star size={18} fill="#f59e0b" color="#f59e0b" />
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a' }}>Real Reviews</span>
            </div>

            {/* Central Phone Device */}
            <div style={{
              width: '300px',
              height: '560px',
              backgroundColor: '#0f172a',
              borderRadius: '44px',
              padding: '12px',
              boxShadow: '0 30px 60px -15px rgba(15, 23, 42, 0.4)',
              border: '4px solid #334155',
              position: 'relative'
            }}>
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '34px',
                width: '100%',
                height: '100%',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column'
              }}>
                {/* Phone Header */}
                <div style={{ backgroundColor: '#2563eb', padding: '1.25rem 1rem 0.75rem', color: '#ffffff', textAlign: 'left' }}>
                  <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>ManaCity Mobile</div>
                  <div style={{ fontSize: '1rem', fontWeight: 900 }}>Tirupati</div>
                </div>

                {/* Search in Phone */}
                <div style={{ padding: '0.75rem' }}>
                  <div style={{ backgroundColor: '#f1f5f9', borderRadius: '12px', padding: '0.5rem 0.75rem', fontSize: '0.74rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Search size={14} /> Search in Tirupati...
                  </div>
                </div>

                {/* Live App Service Items */}
                <div style={{ flex: 1, padding: '0.5rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div style={{ backgroundColor: '#eff6ff', borderRadius: '14px', padding: '0.75rem', border: '1px solid #dbeafe' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1e40af' }}>Top Doctors & Clinics</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Book consultation fast</div>
                  </div>
                  <div style={{ backgroundColor: '#f0fdf4', borderRadius: '14px', padding: '0.75rem', border: '1px solid #dcfce7' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#166534' }}>AC & Electrical Repairs</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Verified vendors nearby</div>
                  </div>
                  <div style={{ backgroundColor: '#fff7ed', borderRadius: '14px', padding: '0.75rem', border: '1px solid #ffedd5' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#9a3412' }}>Restaurants & Catering</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Explore menus & ratings</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* App Value Props + Scannable QR Code */}
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              padding: '0.3rem 0.85rem',
              borderRadius: '16px',
              fontSize: '0.75rem',
              fontWeight: 800,
              marginBottom: '1rem'
            }}>
              LOCAL CONVENIENCE
            </div>

            <h2 style={{ fontSize: 'clamp(2rem, 4vw, 2.7rem)', fontWeight: 900, color: '#0f172a', margin: '0 0 1rem', lineHeight: 1.2 }}>
              Tirupati in <span style={{ color: '#2563eb' }}>Your Pocket</span>
            </h2>

            <p style={{ fontSize: '1.02rem', color: '#475569', lineHeight: 1.6, margin: '0 0 1.75rem' }}>
              Discover, connect and grow with the ManaCity app experience. Find local businesses, book services, get quotes, directions and more — all in one place.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={18} />
                </div>
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1e293b' }}>Find nearby services</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={18} />
                </div>
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1e293b' }}>Get best quotes</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Star size={18} />
                </div>
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1e293b' }}>Read real reviews</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Phone size={18} />
                </div>
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1e293b' }}>Chat & call directly</span>
              </div>
            </div>

            {/* App Store Buttons & QR Code */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  padding: '0.7rem 1.4rem',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}>
                  <div style={{ width: '24px', height: '24px', backgroundColor: '#ffffff', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', fontWeight: 900, fontSize: '0.85rem' }}>▶</div>
                  <div>
                    <div style={{ fontSize: '0.62rem', textTransform: 'uppercase', opacity: 0.8 }}>GET IT ON</div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 800 }}>Google Play</div>
                  </div>
                </div>

                <div style={{
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  padding: '0.7rem 1.4rem',
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                }}>
                  <div style={{ width: '24px', height: '24px', backgroundColor: '#ffffff', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', fontWeight: 900, fontSize: '0.85rem' }}></div>
                  <div>
                    <div style={{ fontSize: '0.62rem', textTransform: 'uppercase', opacity: 0.8 }}>DOWNLOAD ON THE</div>
                    <div style={{ fontSize: '0.94rem', fontWeight: 800 }}>App Store</div>
                  </div>
                </div>
              </div>

              {/* QR Code Container matching reference */}
              <div style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '18px',
                padding: '1rem',
                textAlign: 'center',
                boxShadow: '0 6px 16px rgba(0,0,0,0.06)'
              }}>
                <div style={{ width: '84px', height: '84px', backgroundColor: '#f1f5f9', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.5rem' }}>
                  <QrCode size={60} color="#0f172a" />
                </div>
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#475569' }}>Scan QR to<br />Download App</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. How ManaCity Works (Matching Reference Screenshot 4) */}
      <section style={{ maxWidth: '1240px', margin: '0 auto', padding: '4.5rem 1.5rem', width: '100%', boxSizing: 'border-box', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2.3rem', fontWeight: 900, color: '#0f172a', margin: '0 0 0.5rem' }}>
          How ManaCity Works?
        </h2>
        <p style={{ fontSize: '0.98rem', color: '#64748b', margin: '0 0 3.5rem' }}>
          Get what you need in just a few simple steps
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '2rem' }}>
          {/* Step 1 */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.3rem', fontWeight: 900, border: '2px solid #bfdbfe' }}>
              1
            </div>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem' }}>Search or Post Requirement</h4>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
              Find businesses or post your service requirement in Tirupati.
            </p>
          </div>

          {/* Step 2 */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.3rem', fontWeight: 900, border: '2px solid #fde68a' }}>
              2
            </div>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem' }}>Get Quotes & Compare</h4>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
              Receive competitive quotes from verified professionals.
            </p>
          </div>

          {/* Step 3 */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#fce7f3', color: '#db2777', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.3rem', fontWeight: 900, border: '2px solid #fbcfe8' }}>
              3
            </div>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem' }}>Check Reviews</h4>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
              Read real customer reviews and ratings from fellow residents.
            </p>
          </div>

          {/* Step 4 */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.3rem', fontWeight: 900, border: '2px solid #bbf7d0' }}>
              4
            </div>
            <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.45rem' }}>Connect & Get It Done</h4>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
              Call, chat or book instantly and get the service done.
            </p>
          </div>
        </div>
      </section>

      {/* 8. List Your Business on ManaCity Banner (Matching Reference Screenshot 4) */}
      <section style={{ maxWidth: '1240px', margin: '0 auto 4.5rem', padding: '0 1.5rem', width: '100%', boxSizing: 'border-box' }}>
        <div style={{
          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 50%, #bfdbfe 100%)',
          border: '1.5px solid #93c5fd',
          borderRadius: '24px',
          padding: '2.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2.5rem',
          alignItems: 'center'
        }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              padding: '0.3rem 0.8rem',
              borderRadius: '16px',
              fontSize: '0.75rem',
              fontWeight: 800,
              marginBottom: '1rem'
            }}>
              GROW YOUR BUSINESS IN TIRUPATI
            </div>

            <h2 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.3rem)', fontWeight: 900, color: '#0f172a', margin: '0 0 0.75rem', lineHeight: 1.25 }}>
              List Your Business on ManaCity
            </h2>
            <p style={{ fontSize: '1rem', color: '#334155', margin: '0 0 1.75rem', lineHeight: 1.55 }}>
              Get more customers, increase visibility and grow your business with Tirupati's trusted local platform.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: '#1e3a8a' }}>
                <CheckCircle size={17} color="#2563eb" /> Reach local customers
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: '#1e3a8a' }}>
                <CheckCircle size={17} color="#2563eb" /> Get verified badge
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: '#1e3a8a' }}>
                <CheckCircle size={17} color="#2563eb" /> Showcase your services
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: '#1e3a8a' }}>
                <CheckCircle size={17} color="#2563eb" /> Receive genuine leads
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => onNavigateToRegister ? onNavigateToRegister() : window.location.href = '/register'}
                style={{
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '0.9rem 2.25rem',
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: '0 8px 20px rgba(37, 99, 235, 0.3)'
                }}
              >
                List Your Business Now
                <ArrowRight size={17} />
              </button>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b' }}>
                Free Listing • Easy Setup • More Customers
              </span>
            </div>
          </div>

          {/* Business Showcase Illustration Box */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            padding: '2.25rem',
            boxShadow: '0 15px 35px rgba(37, 99, 235, 0.12)',
            border: '1px solid #e2e8f0',
            textAlign: 'center'
          }}>
            <div style={{ width: '72px', height: '72px', borderRadius: '50%', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Building2 size={38} />
            </div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
              Direct Leads • Zero Commission
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
              Create your business profile, upload catalogs, collect direct customer enquiries via WhatsApp and phone calls without any middlemen.
            </p>
          </div>
        </div>
      </section>

      {/* 9. Metrics Bar (Matching Reference Screenshot 5) */}
      <section style={{ backgroundColor: '#0f172a', color: '#ffffff', padding: '3.5rem 1.5rem' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '2.5rem', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '2.6rem', fontWeight: 900, color: '#38bdf8', marginBottom: '0.35rem' }}>5,000+</div>
            <div style={{ fontSize: '0.92rem', color: '#94a3b8', fontWeight: 600 }}>Verified Businesses</div>
          </div>
          <div>
            <div style={{ fontSize: '2.6rem', fontWeight: 900, color: '#a855f7', marginBottom: '0.35rem' }}>50,000+</div>
            <div style={{ fontSize: '0.92rem', color: '#94a3b8', fontWeight: 600 }}>Happy Customers</div>
          </div>
          <div>
            <div style={{ fontSize: '2.6rem', fontWeight: 900, color: '#34d399', marginBottom: '0.35rem' }}>15+</div>
            <div style={{ fontSize: '0.92rem', color: '#94a3b8', fontWeight: 600 }}>Categories Covered</div>
          </div>
          <div>
            <div style={{ fontSize: '2.6rem', fontWeight: 900, color: '#facc15', marginBottom: '0.35rem' }}>4.8 ★</div>
            <div style={{ fontSize: '0.92rem', color: '#94a3b8', fontWeight: 600 }}>Average Platform Rating</div>
          </div>
        </div>
      </section>

      {/* 10. Comprehensive Rich Footer with Social Links & Tirupati Focus */}
      <footer style={{ backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', padding: '4.5rem 1.5rem 2.5rem', marginTop: 'auto' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '2.5rem', marginBottom: '3.5rem' }}>
          
          <div>
            <img src="/logo-horizontal.png" alt="ManaCity Logo" style={{ height: '48px', objectFit: 'contain', marginBottom: '1.25rem' }} />
            <p style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.6, margin: '0 0 1.25rem' }}>
              Your trusted local platform to discover, connect and grow in Tirupati. Explore verified restaurants, clinics, technicians, real estate and more.
            </p>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              padding: '0.35rem 0.75rem',
              borderRadius: '12px',
              fontSize: '0.78rem',
              fontWeight: 800
            }}>
              <MapPin size={13} /> Tirupati, Andhra Pradesh, India
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1.15rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Quick Links</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem', color: '#475569' }}>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>Home</span>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => setSelectedCategory('All')} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>Browse Categories</span>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => onNavigateToRegister ? onNavigateToRegister() : null} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>List Your Business</span>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => onNavigateToLogin ? onNavigateToLogin() : null} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>Business Login</span>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1.15rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Top Categories</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem', color: '#475569' }}>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => setSelectedCategory('Restaurants')} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>Restaurants & Cafes</span>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => setSelectedCategory('Doctors')} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>Doctors & Hospitals</span>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => setSelectedCategory('Home Services')} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>AC & Home Repairs</span>
              <span style={{ cursor: 'pointer', transition: 'color 0.15s' }} onClick={() => setSelectedCategory('Real Estate')} onMouseEnter={e => e.currentTarget.style.color = '#2563eb'} onMouseLeave={e => e.currentTarget.style.color = '#475569'}>Real Estate & Builders</span>
            </div>
          </div>

          <div>
            <h4 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1.15rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Legal & App</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.88rem', color: '#475569' }}>
              <button onClick={onNavigateToPrivacy} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#475569', cursor: 'pointer', fontSize: '0.88rem' }}>Privacy Policy</button>
              <button onClick={onNavigateToTerms} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#475569', cursor: 'pointer', fontSize: '0.88rem' }}>Terms of Service</button>
              <button onClick={onNavigateToDelete} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#475569', cursor: 'pointer', fontSize: '0.88rem' }}>Delete Account</button>
              {onNavigateToSuperAdmin && (
                <button onClick={onNavigateToSuperAdmin} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: '#94a3b8', cursor: 'pointer', fontSize: '0.8rem' }}>Super Admin</button>
              )}
            </div>
          </div>
        </div>

        <div style={{ maxWidth: '1240px', margin: '0 auto', borderTop: '1px solid #f1f5f9', paddingTop: '2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', fontSize: '0.84rem', color: '#94a3b8' }}>
          <div>© 2026 ManaCity Platform. All rights reserved. Exclusively serving Tirupati, India.</div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <span>Privacy</span>
            <span>Terms</span>
            <span>Sitemap</span>
          </div>
        </div>
      </footer>

      {/* Free Quotes Modal */}
      {showQuoteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '1rem'
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '500px',
            overflow: 'hidden',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            border: '1px solid #e2e8f0'
          }}>
            <div style={{ background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', padding: '1.5rem', color: '#ffffff', position: 'relative' }}>
              <button
                onClick={() => setShowQuoteModal(false)}
                style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', color: '#ffffff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={18} />
              </button>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.35rem' }}>Get Multiple Free Quotes</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.9 }}>Connect with verified Tirupati service providers directly.</p>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {quoteSubmitted ? (
                <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                    <CheckCircle size={32} />
                  </div>
                  <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem' }}>Requirement Received!</h4>
                  <p style={{ fontSize: '0.88rem', color: '#64748b', margin: 0 }}>Verified professionals in Tirupati will reach out to you shortly.</p>
                </div>
              ) : (
                <form onSubmit={handleQuoteSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                      What service or product do you need? *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="e.g. Need AC servicing for 2 split ACs in Bairagi Patteda..."
                      value={quoteForm.requirement}
                      onChange={(e) => setQuoteForm({ ...quoteForm, requirement: e.target.value })}
                      style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={quoteForm.name}
                        onChange={(e) => setQuoteForm({ ...quoteForm, name: e.target.value })}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.3rem' }}>
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={quoteForm.phone}
                        onChange={(e) => setQuoteForm({ ...quoteForm, phone: e.target.value })}
                        style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', outline: 'none', boxSizing: 'border-box' }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={quoteSubmitting}
                    style={{
                      marginTop: '0.5rem',
                      backgroundColor: '#2563eb',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '0.75rem',
                      fontSize: '0.9rem',
                      fontWeight: 800,
                      cursor: quoteSubmitting ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.4rem'
                    }}
                  >
                    <Send size={16} />
                    {quoteSubmitting ? 'Submitting...' : 'Post Requirement & Get Quotes'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* City Waitlist Modal for Non-Tirupati selections */}
      <CityWaitlistModal
        isOpen={!!waitlistModalCity}
        onClose={() => setWaitlistModalCity(null)}
        selectedCity={waitlistModalCity}
      />

      {/* Lead Enquiry Modal */}
      {selectedLeadModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '1rem'
        }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '480px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
            <div style={{ backgroundColor: '#2563eb', padding: '1.25rem', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Get Best Quote from {selectedLeadModal.businessName}</h3>
              <X size={20} style={{ cursor: 'pointer' }} onClick={() => setSelectedLeadModal(null)} />
            </div>
            <div style={{ padding: '1.5rem' }}>
              {leadSubmitted ? (
                <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                  <CheckCircle size={40} color="#16a34a" style={{ margin: '0 auto 0.5rem' }} />
                  <h4 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>Quote Request Sent!</h4>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    style={{ padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number"
                    value={leadForm.phone}
                    onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                    style={{ padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <textarea
                    rows={3}
                    placeholder="Message / Requirement details..."
                    value={leadForm.message}
                    onChange={(e) => setLeadForm({ ...leadForm, message: e.target.value })}
                    style={{ padding: '0.6rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
                  />
                  <button type="submit" style={{ backgroundColor: '#2563eb', color: '#fff', border: 'none', borderRadius: '10px', padding: '0.7rem', fontWeight: 800, cursor: 'pointer' }}>
                    Send Enquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Claim Business Modal */}
      <ClaimBusinessModal
        isOpen={!!claimModalInfo}
        onClose={() => setClaimModalInfo(null)}
        businessInfo={claimModalInfo}
      />

      {/* Unonboarded Business Enquiry Modal */}
      <UnonboardedEnquiryModal
        isOpen={!!unonboardedTargetBusiness}
        onClose={() => setUnonboardedTargetBusiness(null)}
        targetBusiness={unonboardedTargetBusiness}
      />

      {/* Phone collection modal for enquiries */}
      <PhoneCollectionModal
        isOpen={showPhoneModal}
        onClose={() => setShowPhoneModal(false)}
        onPhoneSaved={() => {
          setShowPhoneModal(false);
          if (pendingEnquiryAction) {
            pendingEnquiryAction();
            setPendingEnquiryAction(null);
          }
        }}
      />
    </div>
  );
}
