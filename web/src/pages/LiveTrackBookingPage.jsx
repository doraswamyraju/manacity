import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  Navigation,
  MapPin,
  Phone,
  MessageCircle,
  ShieldCheck,
  Clock,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  Zap,
  Crosshair,
  AlertCircle,
  ExternalLink
} from 'lucide-react';

const STEPS = [
  { key: 'NEW', label: 'Booked' },
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'ON_THE_WAY', label: 'On The Way' },
  { key: 'ARRIVED', label: 'Arrived' },
  { key: 'COMPLETED', label: 'Completed' }
];

const STATUS_ORDER = {
  NEW: 0,
  ASSIGNED: 1,
  ACCEPTED: 2,
  ON_THE_WAY: 3,
  ARRIVED: 4,
  IN_PROGRESS: 4,
  COMPLETED: 5,
  CANCELLED: -1
};

const URGENCY_LABELS = {
  URGENT_1HR: 'Urgent (Within 1 Hour)',
  TODAY_MORNING: 'Today Morning',
  TODAY_AFTERNOON: 'Today Afternoon',
  TODAY_EVENING: 'Today Evening',
  SCHEDULED: 'Scheduled Visit'
};

const STATUS_BANNER = {
  NEW: {
    title: 'Booking Received',
    subtitle: 'Our Tirupati dispatch team is assigning the nearest verified pro.',
    color: '#d97706',
    bg: '#fef3c7'
  },
  ASSIGNED: {
    title: 'Service Pro Assigned',
    subtitle: 'Your request has been assigned to a verified local provider.',
    color: '#0284c7',
    bg: '#e0f2fe'
  },
  ACCEPTED: {
    title: 'Booking Confirmed by Provider',
    subtitle: 'Technician is preparing to leave for your doorstep.',
    color: '#4f46e5',
    bg: '#e0e7ff'
  },
  ON_THE_WAY: {
    title: 'Technician is On The Way!',
    subtitle: 'Your technician is en route to your location.',
    color: '#059669',
    bg: '#d1fae5'
  },
  ARRIVED: {
    title: 'Technician Has Arrived',
    subtitle: 'Share your Arrival OTP at the doorstep. Live GPS has stopped automatically.',
    color: '#0284c7',
    bg: '#e0f2fe'
  },
  IN_PROGRESS: {
    title: 'Service In Progress',
    subtitle: 'Your technician is working on your service request.',
    color: '#7c3aed',
    bg: '#ede9fe'
  },
  COMPLETED: {
    title: 'Service Completed',
    subtitle: 'Thank you for booking with ManaCity Quick Services!',
    color: '#15803d',
    bg: '#dcfce7'
  },
  CANCELLED: {
    title: 'Booking Cancelled',
    subtitle: 'This booking has been cancelled.',
    color: '#dc2626',
    bg: '#fee2e2'
  }
};

// Tirupati default center fallback
const TIRUPATI_CENTER = [13.6288, 79.4192];

const formatRelativeAge = (isoString) => {
  if (!isoString) return null;
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.round(diffSec / 60);
  return `${mins} min${mins === 1 ? '' : 's'} ago`;
};

const createTechIcon = () =>
  L.divIcon({
    className: 'manacity-tech-marker',
    html: `
      <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;inset:0;border-radius:50%;background:rgba(16,185,129,0.28);animation:mcPulse 1.8s ease-out infinite;"></div>
        <div style="position:relative;width:30px;height:30px;border-radius:50%;background:#059669;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(5,150,105,0.45);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:14px;">
          ⚡
        </div>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });

const createCustomerIcon = () =>
  L.divIcon({
    className: 'manacity-customer-marker',
    html: `
      <div style="width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#2563eb;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(37,99,235,0.45);display:flex;align-items:center;justify-content:center;">
        <div style="width:10px;height:10px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32]
  });

export default function LiveTrackBookingPage() {
  const { bookingCode } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [, setTick] = useState(0);

  // Leaflet refs
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const techMarkerRef = useRef(null);
  const customerMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const hasFittedBoundsRef = useRef(false);

  const fetchTrackingData = useCallback(async (isSilent = false) => {
    if (!bookingCode) return;
    if (!isSilent) setRefreshing(true);
    try {
      const res = await axios.get(`/api/quick-bookings/track/${encodeURIComponent(bookingCode)}`);
      if (res.data?.booking) {
        setBooking(res.data.booking);
        setError('');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load booking details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bookingCode]);

  // Initial fetch & 5-second live polling while job is active
  useEffect(() => {
    fetchTrackingData(false);
  }, [fetchTrackingData]);

  useEffect(() => {
    if (!booking || ['COMPLETED', 'CANCELLED'].includes(booking.status)) return undefined;
    const pollInterval = setInterval(() => {
      fetchTrackingData(true);
    }, 5000);
    return () => clearInterval(pollInterval);
  }, [booking?.status, fetchTrackingData]);

  // Keep relative "Updated Xs ago" text fresh
  useEffect(() => {
    if (!booking?.liveMapActive) return undefined;
    const ticker = setInterval(() => setTick((t) => t + 1), 3000);
    return () => clearInterval(ticker);
  }, [booking?.liveMapActive]);

  // Initialize & update Leaflet map whenever liveMapActive is true
  useEffect(() => {
    const isMapVisible = Boolean(booking?.liveMapActive);

    if (!isMapVisible) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        techMarkerRef.current = null;
        customerMarkerRef.current = null;
        routeLineRef.current = null;
        hasFittedBoundsRef.current = false;
      }
      return;
    }

    if (!mapContainerRef.current) return;

    // Create map once
    if (!mapInstanceRef.current) {
      const initialCenter =
        booking.techLat != null && booking.techLng != null
          ? [booking.techLat, booking.techLng]
          : booking.customerLat != null && booking.customerLng != null
            ? [booking.customerLat, booking.customerLng]
            : TIRUPATI_CENTER;

      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: 14,
        zoomControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(map);

      mapInstanceRef.current = map;
      hasFittedBoundsRef.current = false;
    }

    const map = mapInstanceRef.current;
    const hasTech = typeof booking.techLat === 'number' && typeof booking.techLng === 'number';
    const hasCustomer = typeof booking.customerLat === 'number' && typeof booking.customerLng === 'number';

    if (hasTech) {
      const techPos = [booking.techLat, booking.techLng];
      if (!techMarkerRef.current) {
        techMarkerRef.current = L.marker(techPos, { icon: createTechIcon() })
          .addTo(map)
          .bindPopup(`<strong>${booking.technicianName || booking.businessGroup?.name || 'Technician'}</strong><br/>Live GPS`);
      } else {
        techMarkerRef.current.setLatLng(techPos);
      }
    }

    if (hasCustomer) {
      const custPos = [booking.customerLat, booking.customerLng];
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker(custPos, { icon: createCustomerIcon() })
          .addTo(map)
          .bindPopup(`<strong>Your Doorstep</strong><br/>${booking.locality || booking.city || 'Tirupati'}`);
      } else {
        customerMarkerRef.current.setLatLng(custPos);
      }
    }

    if (hasTech && hasCustomer) {
      const latLngs = [
        [booking.techLat, booking.techLng],
        [booking.customerLat, booking.customerLng]
      ];
      if (!routeLineRef.current) {
        routeLineRef.current = L.polyline(latLngs, {
          color: '#059669',
          weight: 4,
          opacity: 0.75,
          dashArray: '8, 8'
        }).addTo(map);
      } else {
        routeLineRef.current.setLatLngs(latLngs);
      }

      if (!hasFittedBoundsRef.current) {
        map.fitBounds(L.latLngBounds(latLngs), { padding: [48, 48], maxZoom: 16 });
        hasFittedBoundsRef.current = true;
      }
    } else if (hasTech && !hasFittedBoundsRef.current) {
      map.setView([booking.techLat, booking.techLng], 15);
      hasFittedBoundsRef.current = true;
    } else if (hasCustomer && !hasFittedBoundsRef.current) {
      map.setView([booking.customerLat, booking.customerLng], 15);
      hasFittedBoundsRef.current = true;
    }
  }, [
    booking?.liveMapActive,
    booking?.techLat,
    booking?.techLng,
    booking?.customerLat,
    booking?.customerLng,
    booking?.technicianName,
    booking?.businessGroup?.name,
    booking?.locality,
    booking?.city
  ]);

  // Cleanup Leaflet map on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const recenterMap = () => {
    const map = mapInstanceRef.current;
    if (!map || !booking) return;
    const hasTech = typeof booking.techLat === 'number' && typeof booking.techLng === 'number';
    const hasCustomer = typeof booking.customerLat === 'number' && typeof booking.customerLng === 'number';
    if (hasTech && hasCustomer) {
      map.fitBounds(
        L.latLngBounds([
          [booking.techLat, booking.techLng],
          [booking.customerLat, booking.customerLng]
        ]),
        { padding: [48, 48], maxZoom: 16 }
      );
    } else if (hasTech) {
      map.setView([booking.techLat, booking.techLng], 15);
    } else if (hasCustomer) {
      map.setView([booking.customerLat, booking.customerLng], 15);
    }
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const contactPhone = booking?.technicianPhone || booking?.businessGroup?.mobileNumber || booking?.businessGroup?.whatsAppNumber || '';
  const cleanWaPhone = (booking?.technicianPhone || booking?.businessGroup?.whatsAppNumber || booking?.businessGroup?.mobileNumber || '').replace(/\D/g, '');
  const waNum = cleanWaPhone.length === 10 ? `91${cleanWaPhone}` : cleanWaPhone;

  const statusMeta = STATUS_BANNER[booking?.status] || STATUS_BANNER.NEW;
  const currentStepIdx = STATUS_ORDER[booking?.status] ?? 0;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif', color: '#0f172a' }}>
      <style>{`
        @keyframes mcPulse {
          0% { transform: scale(0.85); opacity: 0.85; }
          100% { transform: scale(1.9); opacity: 0; }
        }
      `}</style>

      {/* Top Sticky Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '0.8rem 1rem'
        }}
      >
        <div
          style={{
            maxWidth: '860px',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.42rem 0.72rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                color: '#334155',
                textDecoration: 'none',
                fontSize: '0.82rem',
                fontWeight: 700
              }}
            >
              <ArrowLeft size={15} /> ManaCity
            </Link>
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Live Booking Tracker
              </div>
              <div style={{ fontSize: '0.95rem', fontWeight: 900, color: '#0f172a' }}>
                {booking?.bookingCode || bookingCode}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={handleCopyLink}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.44rem 0.78rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {copied ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Share'}
            </button>
            <button
              type="button"
              onClick={() => fetchTrackingData(false)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.44rem 0.78rem',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                color: '#334155',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '860px', margin: '0 auto', padding: '1.1rem 1rem 2.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {loading ? (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '3rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
            Loading live tracking details...
          </div>
        ) : error ? (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #fecaca', padding: '2.5rem 1.5rem', textAlign: 'center' }}>
            <AlertCircle size={36} color="#dc2626" style={{ margin: '0 auto 0.75rem' }} />
            <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.15rem', fontWeight: 900, color: '#0f172a' }}>Booking Not Found</h2>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.88rem', color: '#64748b' }}>{error}</p>
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.65rem 1.25rem',
                borderRadius: '11px',
                backgroundColor: '#2563eb',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.86rem',
                textDecoration: 'none'
              }}
            >
              Back to ManaCity Home
            </Link>
          </div>
        ) : booking ? (
          <>
            {/* Status Banner */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '18px',
                border: '1px solid #e2e8f0',
                padding: '1.15rem 1.25rem',
                boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.22rem 0.65rem', borderRadius: '999px', backgroundColor: statusMeta.bg, color: statusMeta.color, fontSize: '0.74rem', fontWeight: 800 }}>
                    {booking.liveMapActive ? (
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#059669', display: 'inline-block' }} />
                    ) : (
                      <Zap size={12} />
                    )}
                    {booking.status.replace(/_/g, ' ')}
                  </div>
                  <h1 style={{ margin: '0.5rem 0 0.2rem', fontSize: '1.35rem', fontWeight: 900, color: '#0f172a' }}>
                    {statusMeta.title}
                  </h1>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
                    {statusMeta.subtitle}
                  </p>
                </div>

                {/* Live ETA Pill when tracking is active */}
                {booking.liveMapActive && (
                  <div
                    style={{
                      padding: '0.75rem 1rem',
                      borderRadius: '14px',
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      minWidth: '175px',
                      textAlign: 'center'
                    }}
                  >
                    {booking.etaMinutes != null ? (
                      <>
                        <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#047857', textTransform: 'uppercase' }}>
                          Estimated Arrival
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#065f46', lineHeight: 1.15 }}>
                          ~{booking.etaMinutes} min
                        </div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669' }}>
                          {booking.distanceKm != null ? `${booking.distanceKm} km away` : 'Live GPS'}
                        </div>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#047857' }}>LIVE GPS ACTIVE</div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#065f46', marginTop: '0.2rem' }}>
                          {booking.techLat != null ? 'Technician moving' : 'Waiting for GPS ping...'}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* 6-Step Progress Stepper */}
              {booking.status !== 'CANCELLED' && (
                <div style={{ marginTop: '1.15rem', overflowX: 'auto', paddingBottom: '0.25rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STEPS.length}, minmax(76px, 1fr))`, gap: '0.35rem', minWidth: '480px' }}>
                    {STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;
                      return (
                        <div key={step.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: done ? '#059669' : '#e2e8f0',
                              color: done ? '#ffffff' : '#64748b',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.74rem',
                              fontWeight: 900,
                              boxShadow: isCurrent ? '0 0 0 4px rgba(16, 185, 129, 0.22)' : 'none'
                            }}
                          >
                            {done ? <Check size={14} /> : idx + 1}
                          </div>
                          <div style={{ marginTop: '0.35rem', fontSize: '0.72rem', fontWeight: isCurrent ? 900 : 700, color: done ? '#065f46' : '#94a3b8', textAlign: 'center' }}>
                            {step.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* LIVE MAP SECTION */}
            {booking.liveMapActive ? (
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '18px',
                  border: '1px solid #a7f3d0',
                  overflow: 'hidden',
                  boxShadow: '0 8px 28px rgba(5, 150, 105, 0.09)'
                }}
              >
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    backgroundColor: '#ecfdf5',
                    borderBottom: '1px solid #a7f3d0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', fontWeight: 800, color: '#065f46' }}>
                    <Navigation size={15} color="#059669" />
                    Live Technician Map
                    {booking.lastLocationAt && (
                      <span style={{ fontWeight: 600, color: '#047857', fontSize: '0.75rem' }}>
                        • Updated {formatRelativeAge(booking.lastLocationAt)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={recenterMap}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.32rem 0.65rem',
                      borderRadius: '8px',
                      border: '1px solid #6ee7b7',
                      backgroundColor: '#ffffff',
                      color: '#065f46',
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    <Crosshair size={13} /> Re-center
                  </button>
                </div>

                <div
                  ref={mapContainerRef}
                  style={{ width: '100%', height: '360px', backgroundColor: '#e2e8f0' }}
                />

                {booking.techLat == null && (
                  <div style={{ padding: '0.65rem 1rem', backgroundColor: '#fffbeb', color: '#92400e', fontSize: '0.78rem', fontWeight: 700, borderTop: '1px solid #fde68a' }}>
                    Waiting for technician&apos;s phone to transmit the first GPS ping... This map auto-refreshes every 5 seconds.
                  </div>
                )}
              </div>
            ) : booking.liveTrackingEnabled && !['ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(booking.status) ? (
              <div
                style={{
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: '16px',
                  padding: '1rem 1.15rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <Navigation size={22} color="#059669" style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#065f46' }}>
                    Live GPS Tracking Included
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#047857', marginTop: '0.15rem' }}>
                    {booking.trackingExpired
                      ? 'The 4-hour live GPS window has ended automatically for technician privacy.'
                      : 'The live interactive map and ETA will appear here automatically as soon as your technician starts the trip.'}
                  </div>
                </div>
              </div>
            ) : booking.liveTrackingEnabled && ['ARRIVED', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status) ? (
              <div
                style={{
                  backgroundColor: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: '16px',
                  padding: '0.95rem 1.15rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.7rem',
                  fontSize: '0.82rem',
                  color: '#0369a1',
                  fontWeight: 700
                }}
              >
                <ShieldCheck size={20} color="#0284c7" style={{ flexShrink: 0 }} />
                Live GPS tracking automatically stopped once the technician arrived at your doorstep.
              </div>
            ) : null}

            {/* Arrival OTP & Provider Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
              {/* Arrival OTP Card */}
              {booking.startOtp && !['COMPLETED', 'CANCELLED'].includes(booking.status) && (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.65rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>
                    <ShieldCheck size={16} color="#059669" /> Doorstep Arrival OTP
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {String(booking.startOtp).split('').map((digit, idx) => (
                      <div
                        key={idx}
                        style={{
                          width: '44px',
                          height: '48px',
                          borderRadius: '12px',
                          backgroundColor: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.4rem',
                          fontWeight: 900,
                          color: '#0f172a'
                        }}
                      >
                        {digit}
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    Share this 4-digit code with your technician when they arrive to confirm visit start.
                  </div>
                </div>
              )}

              {/* Provider & Technician Card */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  padding: '1.15rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.8rem'
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>
                  Assigned Service Provider
                </div>

                {booking.businessGroup ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {booking.businessGroup.logoUrl ? (
                        <img
                          src={booking.businessGroup.logoUrl}
                          alt={booking.businessGroup.name}
                          style={{ width: '48px', height: '48px', borderRadius: '12px', objectFit: 'contain', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}
                        />
                      ) : (
                        <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#eff6ff', color: '#2563eb', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>
                          {booking.businessGroup.name?.charAt(0) || 'M'}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '0.98rem', color: '#0f172a' }}>
                          {booking.businessGroup.name}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                          Technician: <strong>{booking.technicianName || 'Assigning technician'}</strong>
                        </div>
                        {booking.businessGroup.slug && (
                          <Link
                            to={`/site/${booking.businessGroup.slug}`}
                            style={{ fontSize: '0.74rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.15rem' }}
                          >
                            View Business Profile <ExternalLink size={11} />
                          </Link>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {contactPhone && (
                        <a
                          href={`tel:${contactPhone}`}
                          style={{
                            flex: 1,
                            minWidth: '120px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.4rem',
                            padding: '0.58rem 0.85rem',
                            borderRadius: '10px',
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            textDecoration: 'none',
                            fontWeight: 800,
                            fontSize: '0.82rem'
                          }}
                        >
                          <Phone size={15} /> Call Pro
                        </a>
                      )}
                      {waNum && (
                        <a
                          href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Hi, checking status for my ManaCity Quick Service booking ${booking.bookingCode} (${booking.categoryName}).`)}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            flex: 1,
                            minWidth: '120px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.4rem',
                            padding: '0.58rem 0.85rem',
                            borderRadius: '10px',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            textDecoration: 'none',
                            fontWeight: 800,
                            fontSize: '0.82rem'
                          }}
                        >
                          <MessageCircle size={15} /> WhatsApp
                        </a>
                      )}
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.5 }}>
                    Our dispatch coordinator is matching your request with the best available verified technician in{' '}
                    <strong style={{ color: '#0f172a' }}>{booking.locality || booking.city || 'Tirupati'}</strong>.
                    This page updates automatically.
                  </div>
                )}
              </div>
            </div>

            {/* Booking Details Summary */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '1.15rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.8rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#0f172a' }}>
                  {booking.categoryName}
                </div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#d97706', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={14} /> {URGENCY_LABELS[booking.urgency] || booking.urgency}
                  {booking.scheduledDate ? ` (${booking.scheduledDate})` : ''}
                </div>
              </div>

              {booking.subServices?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {booking.subServices.map((s, idx) => (
                    <span
                      key={idx}
                      style={{
                        padding: '0.28rem 0.65rem',
                        borderRadius: '999px',
                        backgroundColor: '#f1f5f9',
                        color: '#334155',
                        fontSize: '0.76rem',
                        fontWeight: 700
                      }}
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.84rem', color: '#334155', paddingTop: '0.35rem', borderTop: '1px solid #f1f5f9' }}>
                <MapPin size={16} color="#2563eb" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 800, color: '#0f172a' }}>
                    {booking.customerName} • {booking.locality ? `${booking.locality}, ` : ''}{booking.city}
                  </div>
                  {booking.address && <div style={{ color: '#64748b', marginTop: '0.15rem' }}>{booking.address}</div>}
                </div>
              </div>

              {booking.notes && (
                <div style={{ fontSize: '0.8rem', color: '#475569', backgroundColor: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <strong>Notes:</strong> {booking.notes}
                </div>
              )}

              {booking.status === 'COMPLETED' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 0.9rem', borderRadius: '12px', backgroundColor: '#dcfce7', color: '#166534', fontWeight: 800, fontSize: '0.84rem' }}>
                  <CheckCircle2 size={18} /> Service completed! Thank you for choosing ManaCity.
                </div>
              )}
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
