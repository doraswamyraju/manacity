import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  X,
  Zap,
  Clock,
  MapPin,
  Navigation,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Phone,
  User
} from 'lucide-react';
import { detectUserLocation } from './LocationPermissionBanner';

const SUB_SERVICE_PRESETS = {
  'ac-repair-service': ['AC Jet Wash Service', 'AC Gas Refill', 'Split AC Installation', 'AC Uninstallation', 'Cooling / PCB Repair'],
  electrician: ['Switchboard / Socket Fix', 'Fan / Light Installation', 'MCB / Power Trip Fix', 'House Wiring', 'Inverter Connection'],
  plumber: ['Pipe / Tap Leakage Fix', 'Bathroom Fittings', 'Drainage Unblock', 'Water Motor Repair', 'Overhead Tank Fitting'],
  'house-keeping-cleaning': ['Full Home Deep Cleaning', 'Bathroom Sanitization', 'Kitchen Degreasing', 'Sofa & Carpet Wash', 'Office Housekeeping'],
  'packers-and-movers': ['1BHK / 2BHK Home Shifting', '3BHK / Villa Shifting', 'Office Relocation', 'Local Tempo + Helpers', 'Intercity Shifting'],
  'pest-control': ['Cockroach Gel Treatment', 'Anti-Termite Treatment', 'Bedbug Control', 'Mosquito / General Pest'],
  'ro-water-purifier-service': ['RO Filter Replacement', 'RO Full Servicing', 'New RO Installation', 'Water Leakage / Low Flow'],
  carpenter: ['Door Lock & Hinge Fix', 'Bed / Wardrobe Repair', 'Furniture Assembly', 'Modular Kitchen Fix'],
  'painting-waterproofing': ['Interior Wall Painting', 'Exterior Painting', 'Terrace Waterproofing', 'Damp Wall Treatment'],
  'washing-machine-repair': ['Front Load Repair', 'Top Load Repair', 'Not Spinning / Draining', 'Installation & Demo'],
  'refrigerator-repair': ['Cooling Issue Fix', 'Gas Charging', 'Compressor / Relay Repair', 'Door Gasket Change'],
  'cctv-security-installation': ['2 / 4 Camera Home Setup', 'Shop & Office CCTV', 'Wi-Fi Smart Camera', 'DVR / Cable Repair'],
  'inverter-battery-service': ['New Inverter Installation', 'Battery Replacement', 'Backup / Charging Issue', 'Water Top-up & Check'],
  'water-tank-cleaning': ['Overhead Tank Clean (1000L+)', 'Underground Sump Cleaning', 'Apartment Multi-Tank Clean'],
  'geyser-solar-heater-repair': ['Electric Geyser Repair', 'Geyser Installation', 'Solar Water Heater Repair'],
  'doorstep-car-bike-wash': ['Doorstep Foam Car Wash', 'Interior Vacuum & Polish', 'Exterior Wax Detailing', 'Bike Foam Wash']
};

const TIRUPATI_LOCALITIES = [
  'Korlagunta',
  'Air Bypass Road',
  'Renigunta Road',
  'Tiruchanur',
  'SV Nagar',
  'Alipiri Road',
  'KT Road',
  'Leela Mahal Area',
  'MR Palli',
  'Balaji Colony',
  'Bairagi Patteda',
  'Karakambadi Road',
  'Other Area in Tirupati'
];

const URGENCY_OPTIONS = [
  { id: 'URGENT_1HR', label: 'Within 1 Hour', sub: 'Urgent' },
  { id: 'TODAY_MORNING', label: 'Today Morning', sub: '9 AM – 12 PM' },
  { id: 'TODAY_AFTERNOON', label: 'Today Afternoon', sub: '12 PM – 4 PM' },
  { id: 'TODAY_EVENING', label: 'Today Evening', sub: '4 PM – 8 PM' },
  { id: 'SCHEDULED', label: 'Tomorrow / Pick Date', sub: 'Scheduled' }
];

export default function QuickBookingModal({
  isOpen,
  onClose,
  service = null,
  business = null,
  selectedCity = 'tirupati',
  user = null
}) {
  const [selectedSubServices, setSelectedSubServices] = useState([]);
  const [urgency, setUrgency] = useState('URGENT_1HR');
  const [scheduledDate, setScheduledDate] = useState('');
  const [locality, setLocality] = useState('Korlagunta');
  const [address, setAddress] = useState('');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [detectingGps, setDetectingGps] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const slug = service?.slug || 'ac-repair-service';
  const serviceName = service?.name || service?.shortName || 'Quick Service';
  const availableChips =
    (service?.subcategories && service.subcategories.length > 0
      ? service.subcategories
      : SUB_SERVICE_PRESETS[slug]) || ['Inspection & Visit', 'Repair & Servicing', 'New Installation', 'Maintenance'];

  // Pre-fill saved GPS & reset state whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setConfirmedBooking(null);
    setError('');
    setSelectedSubServices(availableChips.length > 0 ? [availableChips[0]] : []);
    setUrgency('URGENT_1HR');
    setNotes('');
    setCustomerName((prev) => prev || user?.name || '');
    setCustomerPhone((prev) => prev || user?.phone || '');

    try {
      const saved = localStorage.getItem('manacity_user_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.latitude && parsed?.longitude) {
          setCoords({ lat: parsed.latitude, lng: parsed.longitude });
        }
        if (parsed?.areaLabel && !address) {
          setAddress(parsed.areaLabel);
        }
      }
    } catch {}
  }, [isOpen, slug]);

  if (!isOpen) return null;

  const toggleSubService = (chip) => {
    setSelectedSubServices((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const handleDetectGps = async () => {
    setDetectingGps(true);
    setError('');
    try {
      const loc = await detectUserLocation();
      setCoords({ lat: loc.latitude, lng: loc.longitude });
      if (loc.areaLabel) setAddress(loc.areaLabel);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Please enter your name and mobile number.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await axios.post('/api/quick-bookings', {
        categorySlug: slug,
        categoryName: serviceName,
        subServices: selectedSubServices.length > 0 ? selectedSubServices : [serviceName],
        notes,
        businessGroupId: business?.id || undefined,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: user?.email || undefined,
        city: selectedCity,
        locality,
        address: address.trim() || `${locality}, ${selectedCity}`,
        customerLat: coords.lat,
        customerLng: coords.lng,
        urgency,
        scheduledDate: urgency === 'SCHEDULED' ? scheduledDate : undefined
      });

      if (res.data?.booking) {
        setConfirmedBooking(res.data.booking);
      } else {
        setError('Could not confirm booking. Please try again.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to book quick service. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(6px)',
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '22px',
          width: '100%',
          maxWidth: '560px',
          maxHeight: '92vh',
          overflowY: 'auto',
          boxShadow: '0 25px 60px rgba(15, 23, 42, 0.45)',
          color: '#0f172a',
          position: 'relative'
        }}
      >
        {/* Top Spotlight Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0b1120 0%, #172554 55%, #1d4ed8 100%)',
            padding: '1.25rem 1.5rem',
            color: '#ffffff',
            position: 'relative'
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              background: 'rgba(255,255,255,0.14)',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              cursor: 'pointer'
            }}
          >
            <X size={17} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                backgroundColor: 'rgba(251, 191, 36, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.5)',
                color: '#fde68a',
                padding: '0.18rem 0.6rem',
                borderRadius: '999px',
                fontSize: '0.68rem',
                fontWeight: 800
              }}
            >
              <Zap size={11} fill="#fbbf24" color="#fbbf24" /> 30-SEC QUICK BOOKING
            </span>
            {business?.hasLiveTracking && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  backgroundColor: 'rgba(16, 185, 129, 0.22)',
                  border: '1px solid #34d399',
                  color: '#a7f3d0',
                  padding: '0.18rem 0.6rem',
                  borderRadius: '999px',
                  fontSize: '0.68rem',
                  fontWeight: 800
                }}
              >
                ● Live Technician Tracking Included
              </span>
            )}
          </div>

          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900 }}>
            Book {serviceName} in {selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}
          </h3>
          {business && (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#cbd5e1' }}>
              Preferred Provider: <strong style={{ color: '#fbbf24' }}>{business.name || business.businessName}</strong>
            </p>
          )}
        </div>

        {/* Body */}
        <div style={{ padding: '1.35rem 1.5rem 1.5rem' }}>
          {confirmedBooking ? (
            <div style={{ textAlign: 'center', padding: '0.75rem 0.25rem' }}>
              <div
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '50%',
                  backgroundColor: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.9rem'
                }}
              >
                <CheckCircle2 size={36} />
              </div>

              <h4 style={{ margin: '0 0 0.35rem', fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                Booking Request Confirmed!
              </h4>
              <p style={{ margin: '0 0 1.1rem', fontSize: '0.86rem', color: '#475569' }}>
                Our Tirupati dispatch team &amp; verified {serviceName} technicians have received your request.
              </p>

              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '1rem',
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                  textAlign: 'left',
                  marginBottom: '1.15rem'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Booking ID</div>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: '#2563eb' }}>{confirmedBooking.bookingCode}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Arrival OTP</div>
                  <div style={{ fontSize: '1rem', fontWeight: 900, color: '#059669', letterSpacing: '0.12em' }}>{confirmedBooking.startOtp}</div>
                </div>
                <div style={{ gridColumn: '1 / -1', fontSize: '0.8rem', color: '#334155' }}>
                  <strong>Services:</strong> {(confirmedBooking.subServices || []).join(', ')}
                </div>
                <div style={{ gridColumn: '1 / -1', fontSize: '0.8rem', color: '#334155' }}>
                  <strong>Status:</strong>{' '}
                  <span style={{ color: '#2563eb', fontWeight: 800 }}>{confirmedBooking.status}</span>
                  {confirmedBooking.liveTrackingEnabled && (
                    <span style={{ marginLeft: '0.5rem', color: '#059669', fontWeight: 800 }}>
                      • ● Live Tracking Active
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    flex: 1,
                    padding: '0.72rem 1rem',
                    borderRadius: '11px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Close
                </button>
                <a
                  href={`/track/${confirmedBooking.bookingCode}`}
                  style={{
                    flex: 2,
                    padding: '0.72rem 1rem',
                    borderRadius: '11px',
                    border: 'none',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    fontWeight: 800,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem'
                  }}
                >
                  Track Booking Status <ArrowRight size={15} />
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {error && (
                <div
                  style={{
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    fontSize: '0.82rem',
                    fontWeight: 600
                  }}
                >
                  {error}
                </div>
              )}

              {/* Step 1: Pick Sub-Services */}
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.45rem' }}>
                  1. What do you need help with? (Tap to select)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {availableChips.map((chip) => {
                    const active = selectedSubServices.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleSubService(chip)}
                        style={{
                          padding: '0.42rem 0.78rem',
                          borderRadius: '999px',
                          border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: active ? '#eff6ff' : '#ffffff',
                          color: active ? '#1d4ed8' : '#475569',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {active ? '✓ ' : '+ '}
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Urgency / Time Slot */}
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.45rem' }}>
                  2. When do you need the technician?
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.45rem' }}>
                  {URGENCY_OPTIONS.map((opt) => {
                    const active = urgency === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setUrgency(opt.id)}
                        style={{
                          padding: '0.5rem 0.6rem',
                          borderRadius: '10px',
                          border: active ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                          backgroundColor: active ? '#eff6ff' : '#f8fafc',
                          color: active ? '#1d4ed8' : '#334155',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontSize: '0.76rem', fontWeight: 800 }}>{opt.label}</div>
                        <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '0.1rem' }}>{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>

                {urgency === 'SCHEDULED' && (
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    style={{
                      marginTop: '0.5rem',
                      width: '100%',
                      padding: '0.58rem 0.75rem',
                      borderRadius: '9px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.84rem',
                      boxSizing: 'border-box'
                    }}
                  />
                )}
              </div>

              {/* Step 3: Doorstep Area & GPS */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155' }}>
                    3. Doorstep Location in {selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1)}
                  </label>
                  <button
                    type="button"
                    onClick={handleDetectGps}
                    disabled={detectingGps}
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: '8px',
                      padding: '0.24rem 0.6rem',
                      color: '#2563eb',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem'
                    }}
                  >
                    <Navigation size={11} />
                    {detectingGps ? 'Detecting...' : coords.lat ? 'GPS Pin Saved ✓' : 'Use My GPS'}
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                  <select
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '9px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.83rem',
                      backgroundColor: '#ffffff'
                    }}
                  >
                    {TIRUPATI_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="House / Flat No, Landmark"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '9px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.83rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              </div>

              {/* Step 4: Contact Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '0.25rem' }}>
                    Your Name *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.75rem 0.6rem 2rem',
                        borderRadius: '9px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '0.25rem' }}>
                    Mobile Number *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.6rem 0.75rem 0.6rem 2rem',
                        borderRadius: '9px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.84rem',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>
                </div>
              </div>

              <input
                type="text"
                placeholder="Any extra note? (e.g. 2nd floor, Split AC 1.5 Ton, bring ladder)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.58rem 0.75rem',
                  borderRadius: '9px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.83rem',
                  boxSizing: 'border-box'
                }}
              />

              <button
                type="submit"
                disabled={submitting}
                style={{
                  width: '100%',
                  padding: '0.82rem 1.25rem',
                  borderRadius: '12px',
                  border: 'none',
                  backgroundColor: '#2563eb',
                  color: '#ffffff',
                  fontSize: '0.92rem',
                  fontWeight: 900,
                  cursor: submitting ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)'
                }}
              >
                <Zap size={16} fill="#fbbf24" color="#fbbf24" />
                {submitting ? 'Confirming Booking...' : `Confirm ${serviceName} Booking`}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.85rem', fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <ShieldCheck size={13} color="#16a34a" /> Verified Local Pros
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Clock size={13} color="#2563eb" /> Fast Doorstep Arrival
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <MapPin size={13} color="#059669" /> Live Tracking Ready
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
