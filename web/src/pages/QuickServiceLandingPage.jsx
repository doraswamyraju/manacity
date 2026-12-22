import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Zap,
  ShieldCheck,
  Clock,
  MapPin,
  Check,
  Plus,
  Navigation,
  Crosshair,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Star,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  Sparkles,
  UserCheck,
  ArrowLeft
} from 'lucide-react';
import Header from '../components/Header';

const URGENCY_OPTIONS = [
  { id: 'URGENT_1HR', label: '⚡ Urgent (Within 1 Hr)', sub: 'Priority dispatch' },
  { id: 'TODAY_MORNING', label: 'Today Morning', sub: '9 AM – 12 PM' },
  { id: 'TODAY_AFTERNOON', label: 'Today Afternoon', sub: '12 PM – 4 PM' },
  { id: 'TODAY_EVENING', label: 'Today Evening', sub: '4 PM – 8 PM' },
  { id: 'SCHEDULED', label: 'Schedule Date', sub: 'Pick day' }
];

export default function QuickServiceLandingPage({ user }) {
  const { city = 'tirupati', slug } = useParams();
  const navigate = useNavigate();
  const bookingCardRef = useRef(null);

  const cleanCity = (city || 'tirupati').toLowerCase();
  const cityCap = cleanCity.charAt(0).toUpperCase() + cleanCity.slice(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState(null);
  const [partners, setPartners] = useState([]);
  const [localities, setLocalities] = useState([]);
  const [otherQuickServices, setOtherQuickServices] = useState([]);

  // Partner filters
  const [filterLiveTrack, setFilterLiveTrack] = useState(false);
  const [filterFastArrival, setFilterFastArrival] = useState(false);
  const [filterAvailableToday, setFilterAvailableToday] = useState(false);

  // Systematic Enquiry / Booking state
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [urgency, setUrgency] = useState('URGENT_1HR');
  const [scheduledDate, setScheduledDate] = useState('');
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [detectingGps, setDetectingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // SEO Guide "See More" toggle (full SEO text stays in DOM for Google crawling!)
  const [seoExpanded, setSeoExpanded] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Fetch category rate card + vetted Quick Service partners + sibling quick services
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setConfirmedBooking(null);
    setSelectedPartner(null);

    Promise.all([
      axios.get(`/api/public/categories/${encodeURIComponent(slug)}?city=${encodeURIComponent(cleanCity)}`),
      axios.get(`/api/public/categories?section=QUICK_SERVICE&city=${encodeURIComponent(cleanCity)}`).catch(() => ({ data: { categories: [] } }))
    ])
      .then(([catRes, listRes]) => {
        if (!active) return;
        const cat = catRes.data?.category;
        if (!cat) {
          setError('Quick Service category not found.');
          return;
        }
        setCategory(cat);
        setPartners(catRes.data?.partners || []);
        const locs = catRes.data?.tirupatiLocalities || [];
        setLocalities(locs);
        if (locs.length > 0) setLocality((prev) => prev || locs[0]);

        // Auto-preselect the first popular rate card task so enquiry is 1-tap ready
        const rc = Array.isArray(cat.serviceRateCard) ? cat.serviceRateCard : [];
        if (rc.length > 0) {
          const firstPop = rc.find((r) => r.popular) || rc[0];
          setSelectedTasks([firstPop]);
        } else if (Array.isArray(cat.subcategories) && cat.subcategories.length > 0) {
          setSelectedTasks([{ id: 'sub-0', name: cat.subcategories[0], pricingMode: 'ENQUIRE', startingPriceInr: null }]);
        } else {
          setSelectedTasks([]);
        }

        const siblings = (listRes.data?.categories || []).filter((c) => c.slug !== cat.slug);
        setOtherQuickServices(siblings);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.error || 'Could not load Quick Service details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, cleanCity]);

  // Pre-fill logged-in user details
  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
  }, [user]);

  // Dynamic SEO Document Title, Meta Description & JSON-LD Structured Data
  useEffect(() => {
    if (!category) return;
    const prevTitle = document.title;
    document.title = category.metaTitle || `${category.name} in ${cityCap} | Instant Doorstep Service - ManaCity`;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.name = 'description';
      document.head.appendChild(metaDesc);
    }
    metaDesc.content =
      category.metaDescription ||
      `Book verified ${category.name} technicians in ${cityCap} with transparent starting rates, live GPS tracking & arrival OTP on ManaCity.`;

    // Inject Service + FAQPage JSON-LD
    const existingLd = document.getElementById('mc-qs-jsonld');
    if (existingLd) existingLd.remove();

    const ldScript = document.createElement('script');
    ldScript.id = 'mc-qs-jsonld';
    ldScript.type = 'application/ld+json';
    const faqs = Array.isArray(category.faqs) ? category.faqs : [];
    const graph = [
      {
        '@type': 'Service',
        name: `${category.name} in ${cityCap}`,
        description: category.shortIntro || category.description || '',
        areaServed: { '@type': 'City', name: cityCap },
        provider: { '@type': 'Organization', name: 'ManaCity', url: 'https://manacity.in' }
      }
    ];
    if (faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer }
        }))
      });
    }
    ldScript.text = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
    document.head.appendChild(ldScript);

    return () => {
      document.title = prevTitle;
      const el = document.getElementById('mc-qs-jsonld');
      if (el) el.remove();
    };
  }, [category, cityCap]);

  const toggleTask = (task) => {
    setSelectedTasks((prev) => {
      const exists = prev.some((t) => t.name === task.name);
      if (exists) {
        return prev.filter((t) => t.name !== task.name);
      }
      return [...prev, task];
    });
  };

  const handleBookSpecificPartner = (partner) => {
    setSelectedPartner(partner);
    setConfirmedBooking(null);
    if (bookingCardRef.current) {
      bookingCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSubmitError('GPS is not supported by your browser.');
      return;
    }
    setDetectingGps(true);
    setSubmitError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setDetectingGps(false);
      },
      () => {
        setSubmitError('Could not read GPS location. Please allow permission or enter your locality manually.');
        setDetectingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitError('Please enter your name and 10-digit mobile number.');
      return;
    }
    const cleanDigits = customerPhone.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setSubmitError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const subServiceNames =
        selectedTasks.length > 0
          ? selectedTasks.map((t) => t.name)
          : [category?.name || 'Quick Service'];

      const res = await axios.post('/api/quick-bookings', {
        categorySlug: category?.slug || slug,
        categoryName: category?.name || slug,
        subServices: subServiceNames,
        notes,
        businessGroupId: selectedPartner?.id || null,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: user?.email || null,
        city: cleanCity,
        locality,
        address: address.trim(),
        customerLat: coords.lat,
        customerLng: coords.lng,
        urgency,
        scheduledDate: urgency === 'SCHEDULED' ? scheduledDate : null
      });

      if (res.data?.booking) {
        setConfirmedBooking(res.data.booking);
      }
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Could not submit your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const rateCardItems = Array.isArray(category?.serviceRateCard) && category.serviceRateCard.length > 0
    ? category.serviceRateCard
    : (category?.subcategories || []).map((name, idx) => ({
        id: `sub-${idx}`,
        name,
        description: `Verified doorstep ${name} in ${cityCap}`,
        pricingMode: 'ENQUIRE',
        startingPriceInr: null,
        durationText: 'Same Day',
        popular: idx === 0
      }));

  const filteredPartners = partners.filter((p) => {
    if (filterLiveTrack && !p.hasLiveTracking) return false;
    if (filterFastArrival && (p.avgResponseMinutes || 60) > 30) return false;
    if (filterAvailableToday && p.isAvailableToday === false) return false;
    return true;
  });

  const estimatedTotal = selectedTasks.reduce(
    (sum, t) => sum + (t.pricingMode !== 'ENQUIRE' && Number(t.startingPriceInr) > 0 ? Number(t.startingPriceInr) : 0),
    0
  );
  const hasQuoteOnlyTask = selectedTasks.some((t) => t.pricingMode === 'ENQUIRE' || t.startingPriceInr === null);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif', color: '#0f172a' }}>
      <style>{`
        .mc-qs-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.55fr) minmax(320px, 1fr);
          gap: 1.5rem;
          align-items: start;
        }
        @media (max-width: 960px) {
          .mc-qs-grid {
            grid-template-columns: 1fr;
          }
        }
        .mc-seo-collapsed {
          max-height: 112px;
          overflow: hidden;
          position: relative;
        }
        .mc-seo-collapsed::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 54px;
          background: linear-gradient(to bottom, rgba(255,255,255,0), #ffffff);
          pointer-events: none;
        }
      `}</style>

      <Header user={user} selectedCity={cleanCity} />

      {loading ? (
        <div style={{ maxWidth: '1240px', margin: '3rem auto', padding: '2rem', textAlign: 'center', color: '#64748b' }}>
          Loading instant doorstep service details...
        </div>
      ) : error || !category ? (
        <div style={{ maxWidth: '640px', margin: '3rem auto', padding: '2.5rem 1.5rem', backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
          <AlertCircle size={38} color="#ef4444" style={{ margin: '0 auto 0.75rem' }} />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 900, margin: '0 0 0.4rem' }}>Quick Service Not Found</h1>
          <p style={{ color: '#64748b', marginBottom: '1.25rem' }}>{error || 'This service category is currently unavailable.'}</p>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.68rem 1.25rem', borderRadius: '10px', backgroundColor: '#2563eb', color: '#fff', fontWeight: 800, textDecoration: 'none' }}>
            <ArrowLeft size={15} /> Back to ManaCity Home
          </Link>
        </div>
      ) : (
        <>
          {/* DISTINCT INSTANT QUICK SERVICE HERO BANNER */}
          <section
            style={{
              background: 'linear-gradient(135deg, #0b1437 0%, #172554 55%, #1d4ed8 100%)',
              color: '#ffffff',
              padding: '1.5rem 1.25rem 2.25rem',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ maxWidth: '1240px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
              {/* Breadcrumbs */}
              <nav style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: '#93c5fd', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <Link to="/" style={{ color: '#cbd5e1', textDecoration: 'none', fontWeight: 600 }}>Home</Link>
                <ChevronRight size={13} />
                <span style={{ color: '#cbd5e1', fontWeight: 600 }}>{cityCap}</span>
                <ChevronRight size={13} />
                <span style={{ color: '#fbbf24', fontWeight: 800 }}>Instant Quick Services</span>
                <ChevronRight size={13} />
                <span style={{ color: '#ffffff', fontWeight: 800 }}>{category.shortName || category.name}</span>
              </nav>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.5rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 540px', minWidth: 0 }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.26rem 0.72rem', borderRadius: '999px', backgroundColor: 'rgba(251, 191, 36, 0.18)', border: '1px solid rgba(251, 191, 36, 0.5)', color: '#fde68a', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.65rem' }}>
                    <Zap size={13} fill="#fbbf24" color="#fbbf24" /> INSTANT DOORSTEP QUICK SERVICE • {cityCap.toUpperCase()}
                  </div>

                  <h1 style={{ margin: '0 0 0.55rem', fontSize: 'clamp(1.6rem, 3.2vw, 2.35rem)', fontWeight: 900, lineHeight: 1.2, letterSpacing: '-0.02em' }}>
                    {category.h1Title || `${category.name} in ${cityCap} at Your Doorstep`}
                  </h1>

                  <p style={{ margin: '0 0 1.15rem', fontSize: '0.96rem', color: '#dbeafe', lineHeight: 1.55, maxWidth: '720px' }}>
                    {category.shortIntro || category.description}
                  </p>

                  {/* Differentiator Trust & SLA Strip */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.38rem 0.78rem', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24' }}>
                      <Clock size={14} /> {category.arrivalSlaText || category.badgeText || 'Fast Arrival'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.38rem 0.78rem', borderRadius: '10px', backgroundColor: 'rgba(16,185,129,0.2)', border: '1px solid rgba(52,211,153,0.45)', fontSize: '0.78rem', fontWeight: 800, color: '#6ee7b7' }}>
                      <Navigation size={14} /> Live GPS Map Tracking
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.38rem 0.78rem', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.78rem', fontWeight: 800, color: '#ffffff' }}>
                      <ShieldCheck size={14} color="#38bdf8" />
                      {category.inspectionFeeInr === 0
                        ? 'Free Site Inspection / Quote'
                        : category.inspectionFeeInr
                          ? `Visit / Inspection ₹${category.inspectionFeeInr}`
                          : 'Transparent Rate Card'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.38rem 0.78rem', borderRadius: '10px', backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.78rem', fontWeight: 800, color: '#e2e8f0' }}>
                      <UserCheck size={14} color="#34d399" /> 4-Digit Arrival OTP
                    </span>
                  </div>
                </div>

                {category.thumbnailUrl && (
                  <div style={{ width: '210px', height: '140px', borderRadius: '18px', overflow: 'hidden', border: '2px solid rgba(251,191,36,0.55)', boxShadow: '0 14px 32px rgba(0,0,0,0.35)', flexShrink: 0, backgroundColor: '#0f172a' }}>
                    <img src={category.thumbnailUrl} alt={category.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* MAIN 2-COLUMN QUICK SERVICE WORKSPACE */}
          <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '1.5rem 1.25rem 3rem' }}>
            <div className="mc-qs-grid">
              {/* LEFT COLUMN: Interactive Rate Card Menu + Vetted Pros + How It Works + SEO Guide */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* 1. STRUCTURED SUB-SERVICE RATE CARD */}
                <section style={{ backgroundColor: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0', padding: '1.4rem', boxShadow: '0 4px 20px rgba(15,23,42,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        STEP 1 • SELECT YOUR ISSUE OR SERVICE
                      </div>
                      <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                        {category.shortName || category.name} Menu &amp; Starting Rates
                      </h2>
                    </div>
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#059669', backgroundColor: '#ecfdf5', padding: '0.25rem 0.65rem', borderRadius: '999px', border: '1px solid #a7f3d0' }}>
                      {selectedTasks.length} selected
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {rateCardItems.map((task) => {
                      const isSelected = selectedTasks.some((t) => t.name === task.name);
                      return (
                        <div
                          key={task.id || task.name}
                          onClick={() => toggleTask(task)}
                          style={{
                            padding: '1rem 1.1rem',
                            borderRadius: '14px',
                            border: isSelected ? '2px solid #2563eb' : '1px solid #e2e8f0',
                            backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '1rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: '0.96rem', color: '#0f172a' }}>{task.name}</strong>
                              {task.popular && (
                                <span style={{ fontSize: '0.66rem', fontWeight: 900, padding: '0.12rem 0.48rem', borderRadius: '6px', backgroundColor: '#fef3c7', color: '#b45309' }}>
                                  ★ POPULAR
                                </span>
                              )}
                              {task.durationText && (
                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>
                                  • {task.durationText}
                                </span>
                              )}
                            </div>
                            {task.description && (
                              <p style={{ margin: '0.28rem 0 0', fontSize: '0.8rem', color: '#475569', lineHeight: 1.45 }}>
                                {task.description}
                              </p>
                            )}
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem', flexShrink: 0 }}>
                            {task.pricingMode === 'ENQUIRE' || task.startingPriceInr === null || task.startingPriceInr === undefined ? (
                              <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#4338ca', backgroundColor: '#eef2ff', padding: '0.18rem 0.55rem', borderRadius: '7px' }}>
                                Quote on Visit
                              </span>
                            ) : Number(task.startingPriceInr) === 0 ? (
                              <span style={{ fontSize: '0.9rem', fontWeight: 900, color: '#059669' }}>Free Visit</span>
                            ) : (
                              <div style={{ textAlign: 'right' }}>
                                <span style={{ fontSize: '0.66rem', color: '#64748b', display: 'block', lineHeight: 1 }}>Starts at</span>
                                <span style={{ fontSize: '1.08rem', fontWeight: 900, color: '#0f172a' }}>
                                  ₹{Number(task.startingPriceInr).toLocaleString('en-IN')}
                                </span>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTask(task);
                              }}
                              style={{
                                padding: '0.32rem 0.78rem',
                                borderRadius: '8px',
                                border: isSelected ? 'none' : '1px solid #2563eb',
                                backgroundColor: isSelected ? '#2563eb' : '#ffffff',
                                color: isSelected ? '#ffffff' : '#2563eb',
                                fontSize: '0.76rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                            >
                              {isSelected ? <><Check size={13} /> Added</> : <><Plus size={13} /> Select</>}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 2. VETTED QUICK SERVICE PARTNERS IN TIRUPATI */}
                <section style={{ backgroundColor: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0', padding: '1.4rem', boxShadow: '0 4px 20px rgba(15,23,42,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        VERIFIED DOORSTEP TECHNICIANS • NOT MIXED WITH REGULAR LISTINGS
                      </div>
                      <h2 style={{ margin: '0.2rem 0 0', fontSize: '1.2rem', fontWeight: 900, color: '#0f172a' }}>
                        Approved {category.shortName || category.name} Pros in {cityCap} ({filteredPartners.length})
                      </h2>
                    </div>

                    {/* Quick Service Partner Filters */}
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setFilterLiveTrack((v) => !v)}
                        style={{
                          padding: '0.36rem 0.72rem',
                          borderRadius: '999px',
                          border: filterLiveTrack ? '1px solid #10b981' : '1px solid #cbd5e1',
                          backgroundColor: filterLiveTrack ? '#ecfdf5' : '#ffffff',
                          color: filterLiveTrack ? '#047857' : '#475569',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#10b981' }} />
                        Live Tracking
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterFastArrival((v) => !v)}
                        style={{
                          padding: '0.36rem 0.72rem',
                          borderRadius: '999px',
                          border: filterFastArrival ? '1px solid #f59e0b' : '1px solid #cbd5e1',
                          backgroundColor: filterFastArrival ? '#fffbeb' : '#ffffff',
                          color: filterFastArrival ? '#b45309' : '#475569',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        ⚡ ≤30 Min SLA
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterAvailableToday((v) => !v)}
                        style={{
                          padding: '0.36rem 0.72rem',
                          borderRadius: '999px',
                          border: filterAvailableToday ? '1px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: filterAvailableToday ? '#eff6ff' : '#ffffff',
                          color: filterAvailableToday ? '#1d4ed8' : '#475569',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        Available Today
                      </button>
                    </div>
                  </div>

                  {filteredPartners.length === 0 ? (
                    <div style={{ padding: '1.5rem', borderRadius: '14px', backgroundColor: '#f8fafc', border: '1px dashed #cbd5e1', textAlign: 'center' }}>
                      <Sparkles size={28} color="#2563eb" style={{ margin: '0 auto 0.5rem' }} />
                      <div style={{ fontWeight: 900, fontSize: '0.96rem', color: '#0f172a', marginBottom: '0.25rem' }}>
                        ManaCity Verified Instant Dispatch Is Active in {cityCap}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b', maxWidth: '520px', marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>
                        Submit your selected tasks in the booking box — our Tirupati dispatch desk assigns the nearest verified {category.shortName || category.name} technician and sends you a live tracking code &amp; Arrival OTP.
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      {filteredPartners.map((p) => {
                        const isChosen = selectedPartner?.id === p.id;
                        return (
                          <div
                            key={p.id}
                            style={{
                              padding: '1rem',
                              borderRadius: '14px',
                              border: isChosen ? '2px solid #10b981' : '1px solid #e2e8f0',
                              backgroundColor: isChosen ? '#ecfdf5' : '#ffffff',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '1rem'
                            }}
                          >
                            <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', flex: '1 1 280px', minWidth: 0 }}>
                              <div style={{ width: '58px', height: '58px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {p.logoUrl || p.coverImageUrl ? (
                                  <img src={p.logoUrl || p.coverImageUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                ) : (
                                  <Zap size={24} color="#2563eb" />
                                )}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                  <strong style={{ fontSize: '0.98rem', color: '#0f172a' }}>{p.name}</strong>
                                  {p.isVerified && <ShieldCheck size={15} color="#059669" />}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.28rem', fontSize: '0.74rem' }}>
                                  <span style={{ fontWeight: 800, color: '#b45309', backgroundColor: '#fef3c7', padding: '0.1rem 0.45rem', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                    <Star size={11} fill="#d97706" color="#d97706" /> {p.rating || 4.9}
                                  </span>
                                  <span style={{ fontWeight: 800, color: '#1d4ed8', backgroundColor: '#eff6ff', padding: '0.1rem 0.45rem', borderRadius: '6px' }}>
                                    ⚡ {p.avgResponseMinutes || 30}-Min Arrival
                                  </span>
                                  {p.hasLiveTracking && (
                                    <span style={{ fontWeight: 800, color: '#047857', backgroundColor: '#d1fae5', padding: '0.1rem 0.45rem', borderRadius: '6px' }}>
                                      ● Live Tracking
                                    </span>
                                  )}
                                  {p.inspectionFeeInr !== null && p.inspectionFeeInr !== undefined && (
                                    <span style={{ fontWeight: 700, color: '#475569' }}>
                                      {Number(p.inspectionFeeInr) === 0 ? 'Free Visit' : `Visit ₹${p.inspectionFeeInr}`}
                                    </span>
                                  )}
                                </div>
                                {p.serviceLocalities?.length > 0 && (
                                  <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: '0.28rem' }}>
                                    Covers: {p.serviceLocalities.slice(0, 3).join(', ')}
                                    {p.serviceLocalities.length > 3 ? ` +${p.serviceLocalities.length - 3} more` : ''}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                              <button
                                type="button"
                                onClick={() => handleBookSpecificPartner(p)}
                                style={{
                                  padding: '0.52rem 0.9rem',
                                  borderRadius: '10px',
                                  border: 'none',
                                  backgroundColor: isChosen ? '#059669' : '#2563eb',
                                  color: '#ffffff',
                                  fontWeight: 800,
                                  fontSize: '0.8rem',
                                  cursor: 'pointer'
                                }}
                              >
                                {isChosen ? '✓ Selected Pro' : 'Book This Pro'}
                              </button>
                              <Link
                                to={`/site/${p.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  padding: '0.52rem 0.72rem',
                                  borderRadius: '10px',
                                  border: '1px solid #cbd5e1',
                                  backgroundColor: '#ffffff',
                                  color: '#334155',
                                  fontWeight: 700,
                                  fontSize: '0.78rem',
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.25rem'
                                }}
                              >
                                Profile <ExternalLink size={12} />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* 3. HOW IT WORKS (3-STEP INSTANT PROMISE) */}
                <section style={{ backgroundColor: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0', padding: '1.4rem' }}>
                  <h2 style={{ margin: '0 0 1rem', fontSize: '1.1rem', fontWeight: 900, color: '#0f172a' }}>
                    How ManaCity Instant Quick Services Works
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
                    {[
                      { num: '1', title: 'Select Exact Task', desc: 'Pick your issue from the rate card & choose your Tirupati slot.' },
                      { num: '2', title: 'Track Pro Live', desc: 'Get a Booking Code & watch your technician arrive on the live map.' },
                      { num: '3', title: 'Share OTP & Pay', desc: 'Confirm visit start with your 4-digit Arrival OTP and pay after service.' }
                    ].map((s) => (
                      <div key={s.num} style={{ padding: '0.95rem', borderRadius: '14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                        <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 900, fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.55rem' }}>
                          {s.num}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', marginBottom: '0.25rem' }}>{s.title}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.45 }}>{s.desc}</div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 4. SEO GUIDE (CSS-COLLAPSED "SEE MORE" — FULL TEXT ALWAYS IN DOM FOR GOOGLE!) + FAQS */}
                {(category.seoContent || (Array.isArray(category.faqs) && category.faqs.length > 0)) && (
                  <section style={{ backgroundColor: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0', padding: '1.4rem' }}>
                    {category.seoContent && (
                      <div style={{ marginBottom: Array.isArray(category.faqs) && category.faqs.length > 0 ? '1.35rem' : 0 }}>
                        <h2 style={{ margin: '0 0 0.6rem', fontSize: '1.1rem', fontWeight: 900, color: '#0f172a' }}>
                          About {category.name} in {cityCap}
                        </h2>
                        <div className={seoExpanded ? '' : 'mc-seo-collapsed'} style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                          {category.seoContent}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSeoExpanded((v) => !v)}
                          style={{
                            marginTop: '0.5rem',
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            color: '#2563eb',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                        >
                          {seoExpanded ? <>Show Less <ChevronUp size={15} /></> : <>See More Details <ChevronDown size={15} /></>}
                        </button>
                      </div>
                    )}

                    {Array.isArray(category.faqs) && category.faqs.length > 0 && (
                      <div>
                        <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem', fontWeight: 900, color: '#0f172a' }}>
                          Frequently Asked Questions
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                          {category.faqs.map((faq, idx) => {
                            const isOpen = openFaqIdx === idx;
                            return (
                              <div key={idx} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                                <button
                                  type="button"
                                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                                  style={{
                                    width: '100%',
                                    padding: '0.8rem 1rem',
                                    backgroundColor: isOpen ? '#f8fafc' : '#ffffff',
                                    border: 'none',
                                    textAlign: 'left',
                                    fontWeight: 800,
                                    fontSize: '0.86rem',
                                    color: '#0f172a',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '0.5rem'
                                  }}
                                >
                                  <span>{faq.question}</span>
                                  {isOpen ? <ChevronUp size={16} color="#64748b" /> : <ChevronDown size={16} color="#64748b" />}
                                </button>
                                <div style={{ display: isOpen ? 'block' : 'none', padding: '0 1rem 0.85rem', fontSize: '0.84rem', color: '#475569', lineHeight: 1.55, backgroundColor: '#f8fafc' }}>
                                  {faq.answer}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </div>

              {/* RIGHT COLUMN: STICKY SYSTEMATIC ENQUIRY & INSTANT BOOKING CARD */}
              <aside
                ref={bookingCardRef}
                style={{
                  position: 'sticky',
                  top: '84px',
                  backgroundColor: '#ffffff',
                  borderRadius: '20px',
                  border: '2px solid #1d4ed8',
                  overflow: 'hidden',
                  boxShadow: '0 18px 42px rgba(29, 78, 216, 0.14)'
                }}
              >
                <div style={{ background: 'linear-gradient(135deg, #0f172a, #1e3a8a)', color: '#ffffff', padding: '1.1rem 1.25rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 900, color: '#fbbf24', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Zap size={12} fill="#fbbf24" /> STEP 2 • SYSTEMATIC INSTANT BOOKING
                  </div>
                  <h2 style={{ margin: '0.22rem 0 0', fontSize: '1.15rem', fontWeight: 900 }}>
                    Book {category.shortName || category.name} in {cityCap}
                  </h2>
                  <div style={{ fontSize: '0.76rem', color: '#bfdbfe', marginTop: '0.2rem' }}>
                    {selectedPartner ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <span>Booking Pro: <strong style={{ color: '#34d399' }}>{selectedPartner.name}</strong></span>
                        <button
                          type="button"
                          onClick={() => setSelectedPartner(null)}
                          style={{ background: 'none', border: 'none', color: '#fde68a', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                        >
                          Switch to Fastest Pro
                        </button>
                      </div>
                    ) : (
                      'Auto-assigns the fastest verified technician in your area'
                    )}
                  </div>
                </div>

                <div style={{ padding: '1.15rem 1.25rem' }}>
                  {confirmedBooking ? (
                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                      <CheckCircle2 size={44} color="#10b981" style={{ margin: '0 auto' }} />
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 900, color: '#0f172a' }}>
                          Booking Confirmed!
                        </h3>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                          Our Tirupati dispatch team has received your structured request.
                        </p>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '0.85rem' }}>
                        <div>
                          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b' }}>BOOKING CODE</div>
                          <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#2563eb' }}>{confirmedBooking.bookingCode}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b' }}>ARRIVAL OTP</div>
                          <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#059669', letterSpacing: '0.12em' }}>{confirmedBooking.startOtp}</div>
                        </div>
                      </div>

                      <Link
                        to={`/track/${confirmedBooking.bookingCode}`}
                        style={{
                          width: '100%',
                          padding: '0.85rem 1rem',
                          borderRadius: '12px',
                          backgroundColor: '#059669',
                          color: '#ffffff',
                          fontWeight: 900,
                          fontSize: '0.9rem',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.45rem',
                          boxSizing: 'border-box'
                        }}
                      >
                        <Navigation size={16} /> Track Live Status &amp; Map →
                      </Link>

                      <button
                        type="button"
                        onClick={() => setConfirmedBooking(null)}
                        style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                      >
                        Book Another Service
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                      {/* Selected Tasks Summary */}
                      <div style={{ padding: '0.75rem', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', fontWeight: 800, color: '#64748b', marginBottom: '0.35rem' }}>
                          <span>SELECTED SERVICES ({selectedTasks.length})</span>
                          {estimatedTotal > 0 ? (
                            <span style={{ color: '#059669' }}>
                              Est. Starts ₹{estimatedTotal.toLocaleString('en-IN')}{hasQuoteOnlyTask ? ' + Quote' : ''}
                            </span>
                          ) : (
                            <span style={{ color: '#4338ca' }}>Quote on Visit</span>
                          )}
                        </div>
                        {selectedTasks.length === 0 ? (
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            Tap any task on the left, or describe your need below.
                          </div>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                            {selectedTasks.map((t) => (
                              <span
                                key={t.name}
                                style={{
                                  fontSize: '0.72rem',
                                  fontWeight: 700,
                                  padding: '0.18rem 0.5rem',
                                  borderRadius: '7px',
                                  backgroundColor: '#eff6ff',
                                  color: '#1d4ed8',
                                  border: '1px solid #bfdbfe'
                                }}
                              >
                                {t.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Urgency Slot Selector */}
                      <div>
                        <label style={{ fontSize: '0.74rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                          When do you need the technician? *
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                          {URGENCY_OPTIONS.map((opt) => {
                            const active = urgency === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setUrgency(opt.id)}
                                style={{
                                  padding: '0.46rem 0.55rem',
                                  borderRadius: '9px',
                                  border: active ? '2px solid #2563eb' : '1px solid #cbd5e1',
                                  backgroundColor: active ? '#eff6ff' : '#ffffff',
                                  color: active ? '#1d4ed8' : '#334155',
                                  fontSize: '0.74rem',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  textAlign: 'left'
                                }}
                              >
                                <div>{opt.label}</div>
                              </button>
                            );
                          })}
                        </div>
                        {urgency === 'SCHEDULED' && (
                          <input
                            type="date"
                            required
                            value={scheduledDate}
                            onChange={(e) => setScheduledDate(e.target.value)}
                            style={{ width: '100%', marginTop: '0.45rem', padding: '0.52rem 0.7rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                          />
                        )}
                      </div>

                      {/* Locality + GPS Pin */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                          <label style={{ fontSize: '0.74rem', fontWeight: 800, color: '#334155' }}>
                            {cityCap} Locality &amp; Doorstep Pin *
                          </label>
                          <button
                            type="button"
                            onClick={handleDetectGps}
                            disabled={detectingGps}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: coords.lat ? '#059669' : '#2563eb',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: 0
                            }}
                          >
                            <Crosshair size={12} />
                            {detectingGps ? 'Detecting...' : coords.lat ? '✓ GPS Pin Added' : 'Use Live GPS'}
                          </button>
                        </div>
                        <select
                          value={locality}
                          onChange={(e) => setLocality(e.target.value)}
                          style={{ width: '100%', padding: '0.56rem 0.7rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.84rem', backgroundColor: '#ffffff', boxSizing: 'border-box' }}
                        >
                          {localities.map((loc) => (
                            <option key={loc} value={loc}>{loc}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Flat / House No., Street & Landmark"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          style={{ width: '100%', marginTop: '0.45rem', padding: '0.56rem 0.7rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
                        />
                      </div>

                      {/* Name & Mobile */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>Your Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="Full Name"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            style={{ width: '100%', padding: '0.56rem 0.7rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>Mobile Number *</label>
                          <input
                            type="tel"
                            required
                            placeholder="10-digit mobile"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            style={{ width: '100%', padding: '0.56rem 0.7rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.84rem', boxSizing: 'border-box' }}
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        placeholder="Optional note (brand, issue details, floor...)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        style={{ width: '100%', padding: '0.54rem 0.7rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
                      />

                      {submitError && (
                        <div style={{ padding: '0.55rem 0.75rem', borderRadius: '9px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.78rem', fontWeight: 700 }}>
                          {submitError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        style={{
                          width: '100%',
                          padding: '0.88rem 1rem',
                          borderRadius: '12px',
                          border: 'none',
                          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                          color: '#0f172a',
                          fontWeight: 900,
                          fontSize: '0.94rem',
                          cursor: submitting ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.45rem',
                          boxShadow: '0 8px 20px rgba(245, 158, 11, 0.35)'
                        }}
                      >
                        <Zap size={16} fill="#0f172a" />
                        {submitting ? 'Confirming Dispatch...' : 'Confirm Instant Service Request →'}
                      </button>

                      <div style={{ textAlign: 'center', fontSize: '0.72rem', color: '#64748b' }}>
                        Zero upfront payment • Pay directly after doorstep service
                      </div>
                    </form>
                  )}
                </div>
              </aside>
            </div>

            {/* OTHER INSTANT QUICK SERVICES SWITCHER */}
            {otherQuickServices.length > 0 && (
              <section style={{ marginTop: '2.25rem' }}>
                <h3 style={{ margin: '0 0 0.85rem', fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>
                  Explore Other Instant Quick Services in {cityCap}
                </h3>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  {otherQuickServices.map((qs) => (
                    <button
                      key={qs.slug}
                      type="button"
                      onClick={() => navigate(`/${cleanCity}/quick/${qs.slug}`)}
                      style={{
                        padding: '0.48rem 0.9rem',
                        borderRadius: '999px',
                        border: '1px solid #cbd5e1',
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      <Zap size={12} color="#f59e0b" fill="#f59e0b" />
                      {qs.shortName || qs.name}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </main>
        </>
      )}
    </div>
  );
}
