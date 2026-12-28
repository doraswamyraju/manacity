import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DesktopSearchBar from './DesktopSearchBar';
import MobileHeader from './MobileHeader';
import CityWaitlistModal from './CityWaitlistModal';
import LocationPermissionBanner, { detectUserLocation } from './LocationPermissionBanner';
import {
  MapPin,
  Navigation,
  Heart,
  Bell,
  User,
  Utensils,
  Cross,
  Home as HomeIcon,
  Plane,
  GraduationCap,
  Wrench,
  Scissors,
  Car,
  MoreHorizontal
} from 'lucide-react';

export default function Header({ user, selectedCity = 'tirupati', onCityChange, onCategorySelect }) {
  const navigate = useNavigate();

  // Responsive device check hook
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [waitlistModalCity, setWaitlistModalCity] = useState(null);
  const [detectedArea, setDetectedArea] = useState(() => {
    try {
      const saved = localStorage.getItem('manacity_user_location');
      return saved ? JSON.parse(saved)?.areaLabel || '' : '';
    } catch {
      return '';
    }
  });
  const [isDetectingLoc, setIsDetectingLoc] = useState(false);

  const handleDetectedLocation = (loc) => {
    if (!loc) return;
    if (loc.areaLabel) setDetectedArea(loc.areaLabel);
    if (loc.cityId && loc.cityId !== selectedCity) {
      if (loc.cityId === 'tirupati' && onCityChange) {
        onCityChange('tirupati');
      }
    }
  };

  const handleManualDetectLocation = async () => {
    setIsDetectingLoc(true);
    try {
      const loc = await detectUserLocation();
      handleDetectedLocation(loc);
    } catch (err) {
      alert(err.message);
    } finally {
      setIsDetectingLoc(false);
    }
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const cities = [
    { id: 'tirupati', name: 'Tirupati' },
    { id: 'hyderabad', name: 'Hyderabad' },
    { id: 'vijayawada', name: 'Vijayawada' },
    { id: 'visakhapatnam', name: 'Visakhapatnam' },
    { id: 'chennai', name: 'Chennai' },
    { id: 'bangalore', name: 'Bangalore' }
  ];

  const topHeaderCategories = [
    { name: 'Corporate Trainers', slug: 'corporate-soft-skills-trainers', icon: GraduationCap, color: '#2563eb' },
    { name: 'Restaurants', slug: 'restaurants', icon: Utensils, color: '#ef4444' },
    { name: 'Doctors', slug: 'doctors', icon: Cross, color: '#0ea5e9' },
    { name: 'Real Estate', slug: 'real-estate', icon: HomeIcon, color: '#f43f5e' },
    { name: 'Travel', slug: 'travel', icon: Plane, color: '#3b82f6' },
    { name: 'Repairs', slug: 'repairs', icon: Wrench, color: '#f59e0b' },
    { name: 'Beauty', slug: 'beauty', icon: Scissors, color: '#ec4899' },
    { name: 'Automotive', slug: 'automotive', icon: Car, color: '#8b5cf6' },
    { name: 'More', slug: 'all', icon: MoreHorizontal, color: '#64748b' }
  ];

  const handleCitySelect = (e) => {
    const newCity = e.target.value;
    if (newCity && newCity.toLowerCase() !== 'tirupati') {
      setWaitlistModalCity(newCity);
      return;
    }
    if (onCityChange) {
      onCityChange(newCity);
    } else {
      navigate(`/${newCity}/service/digital-marketing`);
    }
  };

  // If viewing on a Mobile Device (Width <= 768px), render dedicated MobileHeader
  if (isMobile) {
    return (
      <MobileHeader
        user={user}
        selectedCity={selectedCity}
        onCityChange={onCityChange}
        onCategorySelect={onCategorySelect}
      />
    );
  }

  // DESKTOP VIEW (Width > 768px) - Pristine 1-Row Layout
  return (
    <>
    <header style={{
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#ffffff',
      borderBottom: '1px solid #e2e8f0',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
    }}>
      {/* Dynamic Keyframes for Rainbow Border & Text Animations */}
      <style>{`
        @keyframes searchGlowRotate {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes keywordSlideUp {
          0% { opacity: 0; transform: translateY(6px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes searchIconPulse {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 2px rgba(37,99,235,0.4)); }
          50% { transform: scale(1.1); filter: drop-shadow(0 0 8px rgba(124,58,237,0.8)); }
        }
      `}</style>

      {/* Main Top Header Bar (Desktop 1 Single Horizontal Row) */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '1rem',
        padding: '0.65rem 1.5rem',
        width: '100%'
      }}>
        
        {/* Left: ManaCity Logo (54px height) & Compact City Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexShrink: 0 }}>
          <div
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            onClick={() => navigate('/')}
            title="ManaCity Home - Discover. Connect. Get it done."
          >
            <img
              src="/logo-horizontal.png"
              alt="ManaCity Logo"
              style={{ height: '54px', objectFit: 'contain', transition: 'transform 0.2s' }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            />
          </div>

          {/* Sleek City Selector Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            backgroundColor: '#f1f5f9',
            border: '1px solid #cbd5e1',
            padding: '0.25rem 0.6rem',
            borderRadius: '16px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.03)'
          }}>
            <MapPin size={13} color="#2563eb" />
            <select
              value={selectedCity}
              onChange={handleCitySelect}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#0f172a',
                outline: 'none',
                fontWeight: 800,
                fontSize: '0.78rem',
                textTransform: 'capitalize',
                cursor: 'pointer'
              }}
            >
              {cities.map(c => <option key={c.id} value={c.id} style={{ backgroundColor: '#fff', color: '#0f172a' }}>{c.name}</option>)}
            </select>
            <button
              type="button"
              onClick={handleManualDetectLocation}
              disabled={isDetectingLoc}
              title={detectedArea ? `Detected: ${detectedArea} (Click to refresh)` : 'Detect my current location'}
              style={{
                background: 'none',
                border: 'none',
                borderLeft: '1px solid #cbd5e1',
                padding: '0 0 0 0.35rem',
                marginLeft: '0.15rem',
                cursor: isDetectingLoc ? 'wait' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                color: detectedArea ? '#16a34a' : '#2563eb'
              }}
            >
              <Navigation size={12} />
            </button>
          </div>
        </div>

        {/* Center: Permanent Desktop SearchBar Component */}
        <div style={{
          flex: 1,
          maxWidth: '580px'
        }}>
          <DesktopSearchBar selectedCity={selectedCity} />
        </div>

        {/* Right Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => navigate('/list-your-business')}
            style={{
              backgroundColor: '#ffffff',
              border: '1.5px solid #2563eb',
              color: '#2563eb',
              padding: '0.45rem 1rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#2563eb'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#2563eb'; }}
          >
            List Your Business
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700, color: '#475569' }}>
            <Heart size={18} color="#ef4444" />
            <span>Saved</span>
          </div>

          <div style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <Bell size={18} color="#475569" />
            <span style={{
              position: 'absolute',
              top: '-4px',
              right: '-6px',
              backgroundColor: '#ef4444',
              color: '#fff',
              fontSize: '0.62rem',
              fontWeight: 900,
              borderRadius: '50%',
              width: '15px',
              height: '15px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              3
            </span>
          </div>

          {user ? (
            <div
              onClick={() => navigate(user.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard')}
              title={user.role === 'SUPER_ADMIN' ? 'Open Super Admin Console' : 'Open Dashboard'}
              style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: user.role === 'SUPER_ADMIN' ? '#4f46e5' : '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, cursor: 'pointer', overflow: 'hidden' }}
            >
              {user.avatar || user.profilePicture ? <img src={user.avatar || user.profilePicture} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <User size={18} />}
            </div>
          ) : (
            <button onClick={() => navigate('/login')} style={{ padding: '0.45rem 1.1rem', fontSize: '0.85rem', background: '#2563eb', color: '#fff', border: 'none', fontWeight: 800, borderRadius: '20px', cursor: 'pointer' }}>
              Login
            </button>
          )}
        </div>
      </div>

      {/* Sub-Header Horizontal Category Nav Bar */}
      <div style={{
        backgroundColor: '#ffffff',
        borderTop: '1px solid #f1f5f9',
        padding: '0.55rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1.75rem',
        overflowX: 'auto',
        whiteSpace: 'nowrap'
      }}>
        {topHeaderCategories.map((cat, i) => (
          <a
            key={i}
            href={cat.slug === 'all' ? '/' : `/${selectedCity}/${cat.slug}`}
            onClick={(e) => {
              e.preventDefault();
              if (onCategorySelect) {
                onCategorySelect(cat.slug === 'all' ? 'All' : cat.name, cat.slug);
              } else {
                navigate(cat.slug === 'all' ? '/' : `/${selectedCity}/${cat.slug}`);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#475569',
              cursor: 'pointer',
              padding: '0.2rem 0.5rem',
              borderRadius: '6px',
              textDecoration: 'none',
              transition: 'color 0.15s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#2563eb'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#475569'}
          >
            <cat.icon size={15} color={cat.color} />
            <span>{cat.name}</span>
          </a>
        ))}
      </div>
    </header>

    <LocationPermissionBanner onLocationDetected={handleDetectedLocation} />

    <CityWaitlistModal
      isOpen={!!waitlistModalCity}
      onClose={() => setWaitlistModalCity(null)}
      selectedCity={waitlistModalCity}
    />
    </>
  );
}
