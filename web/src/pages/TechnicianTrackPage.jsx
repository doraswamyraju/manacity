import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Navigation,
  MapPin,
  Phone,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Radio,
  ExternalLink,
  Clock,
  RefreshCw,
  Zap
} from 'lucide-react';

const PING_MIN_INTERVAL_MS = 5000;

export default function TechnicianTrackPage() {
  const { techToken } = useParams();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // GPS Broadcaster state
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [pingCount, setPingCount] = useState(0);
  const [lastPingAt, setLastPingAt] = useState(null);
  const [liveDistanceKm, setLiveDistanceKm] = useState(null);
  const [liveEtaMins, setLiveEtaMins] = useState(null);
  const [accuracyMeters, setAccuracyMeters] = useState(null);

  const watchIdRef = useRef(null);
  const lastSentTsRef = useRef(0);
  const wakeLockRef = useRef(null);

  const stopGpsBroadcast = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setGpsActive(false);
  }, []);

  const fetchJob = useCallback(async () => {
    if (!techToken) return;
    try {
      const res = await axios.get(`/api/quick-bookings/tech/${encodeURIComponent(techToken)}`);
      if (res.data?.booking) {
        setBooking(res.data.booking);
        setLiveDistanceKm(res.data.booking.distanceKm ?? null);
        setLiveEtaMins(res.data.booking.etaMinutes ?? null);
        setError('');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load technician job link.');
    } finally {
      setLoading(false);
    }
  }, [techToken]);

  useEffect(() => {
    fetchJob();
    return () => {
      stopGpsBroadcast();
    };
  }, [fetchJob, stopGpsBroadcast]);

  const sendLocationPing = useCallback(
    async (coords, force = false) => {
      if (!techToken || !coords) return;
      const now = Date.now();
      if (!force && now - lastSentTsRef.current < PING_MIN_INTERVAL_MS) {
        return;
      }
      lastSentTsRef.current = now;
      if (typeof coords.accuracy === 'number') {
        setAccuracyMeters(Math.round(coords.accuracy));
      }

      try {
        const res = await axios.post(`/api/quick-bookings/tech/${encodeURIComponent(techToken)}/ping`, {
          lat: coords.latitude,
          lng: coords.longitude,
          heading: typeof coords.heading === 'number' && !Number.isNaN(coords.heading) ? coords.heading : null
        });
        setPingCount((c) => c + 1);
        setLastPingAt(res.data?.lastLocationAt || new Date().toISOString());
        if (res.data?.distanceKm !== undefined) setLiveDistanceKm(res.data.distanceKm);
        if (res.data?.etaMinutes !== undefined) setLiveEtaMins(res.data.etaMinutes);
        setGpsError('');
      } catch (err) {
        if (err.response?.data?.stopped) {
          stopGpsBroadcast();
          fetchJob();
        } else {
          setGpsError(err.response?.data?.error || 'Temporary network issue sending GPS ping. Retrying...');
        }
      }
    },
    [techToken, stopGpsBroadcast, fetchJob]
  );

  const startGpsBroadcast = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Your browser does not support GPS location sharing.');
      return;
    }

    stopGpsBroadcast();
    setGpsError('');
    setGpsActive(true);
    lastSentTsRef.current = 0;

    // Request Screen Wake Lock if supported (best-effort)
    if (navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
      navigator.wakeLock.request('screen').then((lock) => {
        wakeLockRef.current = lock;
      }).catch(() => {});
    }

    // Immediate first fix + continuous watchPosition
    navigator.geolocation.getCurrentPosition(
      (pos) => sendLocationPing(pos.coords, true),
      () => {},
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        sendLocationPing(pos.coords, false);
      },
      (geoErr) => {
        if (geoErr.code === 1) {
          setGpsError('Location permission denied. Please enable Location access in your browser settings and tap Retry GPS.');
          stopGpsBroadcast();
        } else if (geoErr.code === 2) {
          setGpsError('GPS signal unavailable. Move outdoors or enable High Accuracy GPS.');
        } else {
          setGpsError('Waiting for GPS fix...');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 4000
      }
    );
  }, [sendLocationPing, stopGpsBroadcast]);

  // Auto-start GPS if booking is already ON_THE_WAY with liveTrackingEnabled
  useEffect(() => {
    if (booking?.status === 'ON_THE_WAY' && booking?.liveTrackingEnabled && !gpsActive && !gpsError) {
      startGpsBroadcast();
    } else if (booking && booking.status !== 'ON_THE_WAY' && gpsActive) {
      stopGpsBroadcast();
    }
  }, [booking?.status, booking?.liveTrackingEnabled, gpsActive, gpsError, startGpsBroadcast, stopGpsBroadcast]);

  const handleStatusTransition = async (nextStatus) => {
    if (!techToken) return;
    setUpdatingStatus(true);
    try {
      if (['ARRIVED', 'COMPLETED'].includes(nextStatus)) {
        stopGpsBroadcast();
      }
      await axios.patch(`/api/quick-bookings/tech/${encodeURIComponent(techToken)}/status`, {
        status: nextStatus
      });
      await fetchJob();
      if (nextStatus === 'ON_THE_WAY' && booking?.liveTrackingEnabled) {
        startGpsBroadcast();
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update job status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const mapsDestination =
    booking?.customerLat != null && booking?.customerLng != null
      ? `${booking.customerLat},${booking.customerLng}`
      : encodeURIComponent([booking?.address, booking?.locality, booking?.city || 'Tirupati'].filter(Boolean).join(', '));
  const googleMapsNavUrl = `https://www.google.com/maps/dir/?api=1&destination=${mapsDestination}`;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', color: '#f8fafc', fontFamily: 'Inter, system-ui, sans-serif', padding: '1rem' }}>
      <style>{`
        @keyframes mcRadar {
          0% { transform: scale(0.9); opacity: 0.9; }
          100% { transform: scale(1.8); opacity: 0; }
        }
      `}</style>

      <div style={{ maxWidth: '520px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '11px', backgroundColor: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={20} color="#ffffff" fill="#ffffff" />
            </div>
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                ManaCity Technician Mode
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 900 }}>
                {booking?.bookingCode || 'Live Dispatch'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchJob}
            style={{
              padding: '0.45rem 0.75rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.14)',
              backgroundColor: '#1e293b',
              color: '#e2e8f0',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <RefreshCw size={13} /> Sync
          </button>
        </div>

        {loading ? (
          <div style={{ backgroundColor: '#1e293b', borderRadius: '18px', padding: '2.5rem 1.25rem', textAlign: 'center', color: '#94a3b8' }}>
            Loading job details...
          </div>
        ) : error ? (
          <div style={{ backgroundColor: '#1e293b', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '18px', padding: '2rem 1.25rem', textAlign: 'center' }}>
            <AlertTriangle size={34} color="#f87171" style={{ margin: '0 auto 0.65rem' }} />
            <div style={{ fontWeight: 900, fontSize: '1.05rem', marginBottom: '0.35rem' }}>Tracking Link Unavailable</div>
            <div style={{ fontSize: '0.84rem', color: '#94a3b8' }}>{error}</div>
          </div>
        ) : booking ? (
          <>
            {/* Live GPS Broadcaster Status Banner */}
            {booking.status === 'ON_THE_WAY' && booking.liveTrackingEnabled && (
              <div
                style={{
                  backgroundColor: gpsActive ? 'rgba(16, 185, 129, 0.14)' : 'rgba(245, 158, 11, 0.14)',
                  border: gpsActive ? '1px solid rgba(16, 185, 129, 0.5)' : '1px solid rgba(245, 158, 11, 0.5)',
                  borderRadius: '18px',
                  padding: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{ position: 'relative', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {gpsActive && (
                        <span
                          style={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: '50%',
                            backgroundColor: '#34d399',
                            animation: 'mcRadar 1.5s ease-out infinite'
                          }}
                        />
                      )}
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: gpsActive ? '#10b981' : '#f59e0b' }} />
                    </div>
                    <span style={{ fontWeight: 900, fontSize: '0.94rem', color: gpsActive ? '#34d399' : '#fbbf24' }}>
                      {gpsActive ? 'LIVE GPS BROADCASTING' : 'GPS PAUSED'}
                    </span>
                  </div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94a3b8' }}>
                    {pingCount} ping{pingCount === 1 ? '' : 's'} sent
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.78rem', color: '#cbd5e1' }}>
                  {liveEtaMins != null && (
                    <span style={{ fontWeight: 800, color: '#34d399' }}>ETA ~{liveEtaMins} min ({liveDistanceKm} km)</span>
                  )}
                  {lastPingAt && (
                    <span>Last ping: {new Date(lastPingAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                  )}
                  {accuracyMeters != null && <span>±{accuracyMeters}m GPS</span>}
                </div>

                {gpsError ? (
                  <div style={{ backgroundColor: 'rgba(239,68,68,0.16)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '10px', padding: '0.6rem 0.75rem', fontSize: '0.78rem', color: '#fca5a5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span>{gpsError}</span>
                    <button
                      type="button"
                      onClick={startGpsBroadcast}
                      style={{ padding: '0.35rem 0.65rem', borderRadius: '8px', border: 'none', backgroundColor: '#ef4444', color: '#fff', fontWeight: 800, fontSize: '0.74rem', cursor: 'pointer', flexShrink: 0 }}
                    >
                      Retry GPS
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                    Keep this tab open while travelling. GPS stops automatically when you tap <strong>I Have Arrived</strong>.
                  </div>
                )}
              </div>
            )}

            {/* Status & Primary Action Card */}
            <div style={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '18px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Service Job</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 900, marginTop: '0.1rem' }}>{booking.categoryName}</div>
                </div>
                <span style={{ padding: '0.28rem 0.7rem', borderRadius: '999px', backgroundColor: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontSize: '0.74rem', fontWeight: 800 }}>
                  {booking.status.replace(/_/g, ' ')}
                </span>
              </div>

              {booking.subServices?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {booking.subServices.map((s, idx) => (
                    <span key={idx} style={{ padding: '0.24rem 0.6rem', borderRadius: '8px', backgroundColor: '#0f172a', color: '#cbd5e1', fontSize: '0.74rem', fontWeight: 700, border: '1px solid rgba(255,255,255,0.08)' }}>
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {/* Primary 1-Tap Technician Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', paddingTop: '0.25rem' }}>
                {['NEW', 'ASSIGNED', 'ACCEPTED'].includes(booking.status) && (
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusTransition('ON_THE_WAY')}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      borderRadius: '14px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      color: '#ffffff',
                      fontWeight: 900,
                      fontSize: '1rem',
                      cursor: updatingStatus ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      boxShadow: '0 8px 22px rgba(16, 185, 129, 0.35)'
                    }}
                  >
                    <Radio size={20} /> {updatingStatus ? 'Starting Trip...' : 'Start Trip & Share Live GPS'}
                  </button>
                )}

                {booking.status === 'ON_THE_WAY' && (
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusTransition('ARRIVED')}
                    style={{
                      width: '100%',
                      padding: '1rem',
                      borderRadius: '14px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #0ea5e9, #2563eb)',
                      color: '#ffffff',
                      fontWeight: 900,
                      fontSize: '1rem',
                      cursor: updatingStatus ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <ShieldCheck size={20} /> {updatingStatus ? 'Updating...' : 'I Have Arrived (Stop Live GPS)'}
                  </button>
                )}

                {['ARRIVED', 'IN_PROGRESS'].includes(booking.status) && (
                  <>
                    <div style={{ padding: '0.7rem 0.9rem', borderRadius: '12px', backgroundColor: 'rgba(14,165,233,0.14)', border: '1px solid rgba(14,165,233,0.35)', color: '#7dd3fc', fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <ShieldCheck size={16} /> Live GPS stopped automatically upon arrival. Ask customer for their 4-digit Arrival OTP.
                    </div>
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusTransition('COMPLETED')}
                      style={{
                        width: '100%',
                        padding: '1rem',
                        borderRadius: '14px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #16a34a, #15803d)',
                        color: '#ffffff',
                        fontWeight: 900,
                        fontSize: '1rem',
                        cursor: updatingStatus ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <CheckCircle2 size={20} /> {updatingStatus ? 'Completing...' : 'Mark Job Completed'}
                    </button>
                  </>
                )}

                {booking.status === 'COMPLETED' && (
                  <div style={{ padding: '1rem', borderRadius: '14px', backgroundColor: 'rgba(22,163,74,0.16)', border: '1px solid rgba(22,163,74,0.45)', color: '#86efac', fontWeight: 800, fontSize: '0.92rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                    <CheckCircle2 size={20} /> Job Completed • Live GPS Off
                  </div>
                )}

                {booking.status === 'CANCELLED' && (
                  <div style={{ padding: '1rem', borderRadius: '14px', backgroundColor: 'rgba(239,68,68,0.16)', border: '1px solid rgba(239,68,68,0.45)', color: '#fca5a5', fontWeight: 800, fontSize: '0.92rem', textAlign: 'center' }}>
                    Booking Cancelled • Live GPS Off
                  </div>
                )}
              </div>
            </div>

            {/* Customer Doorstep Card */}
            <div style={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '18px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>
                Customer Doorstep Details
              </div>

              <div>
                <div style={{ fontSize: '1.02rem', fontWeight: 900, color: '#f8fafc' }}>{booking.customerName}</div>
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: '0.25rem', display: 'flex', alignItems: 'flex-start', gap: '0.4rem' }}>
                  <MapPin size={15} color="#38bdf8" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <span>
                    {[booking.locality, booking.address, booking.city].filter(Boolean).join(', ')}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#fbbf24', marginTop: '0.35rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  <Clock size={13} /> {booking.urgency}{booking.scheduledDate ? ` (${booking.scheduledDate})` : ''}
                </div>
              </div>

              {booking.notes && (
                <div style={{ padding: '0.65rem 0.8rem', borderRadius: '10px', backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.8rem', color: '#cbd5e1' }}>
                  <strong>Customer Note:</strong> {booking.notes}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <a
                  href={`tel:${booking.customerPhone}`}
                  style={{
                    padding: '0.72rem',
                    borderRadius: '11px',
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    textDecoration: 'none',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <Phone size={16} /> Call Customer
                </a>
                <a
                  href={googleMapsNavUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    padding: '0.72rem',
                    borderRadius: '11px',
                    backgroundColor: '#334155',
                    color: '#ffffff',
                    textDecoration: 'none',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.4rem'
                  }}
                >
                  <Navigation size={16} /> Google Maps <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* Privacy Footer */}
            <div style={{ textAlign: 'center', fontSize: '0.74rem', color: '#64748b', padding: '0.25rem 0 1rem' }}>
              Privacy Protected: GPS location is only shared with the customer while status is ON THE WAY and stops automatically upon arrival or after 4 hours.
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
