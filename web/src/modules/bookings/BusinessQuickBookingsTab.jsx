import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Zap,
  RefreshCw,
  MapPin,
  Phone,
  Clock,
  Navigation,
  CheckCircle2,
  Copy,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

export default function BusinessQuickBookingsTab({ theme = 'dark' }) {
  const isDark = theme === 'dark';
  const cardBg = isDark ? '#1e293b' : '#ffffff';
  const cardBorder = isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#0f172a' : '#f8fafc';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1';

  const [bookings, setBookings] = useState([]);
  const [hasLiveTracking, setHasLiveTracking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [techEdits, setTechEdits] = useState({});
  const [updatingId, setUpdatingId] = useState(null);

  const fetchMyBookings = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/quick-bookings/business/my-bookings');
      setBookings(res.data?.bookings || []);
      setHasLiveTracking(Boolean(res.data?.hasLiveTracking));
    } catch (err) {
      console.error('Load business quick bookings error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const handleStatusUpdate = async (booking, nextStatus) => {
    setUpdatingId(booking.id);
    const edit = techEdits[booking.id] || {};
    try {
      await axios.patch(`/api/quick-bookings/business/${booking.id}/status`, {
        status: nextStatus,
        technicianName: edit.name !== undefined ? edit.name : booking.technicianName,
        technicianPhone: edit.phone !== undefined ? edit.phone : booking.technicianPhone
      });
      await fetchMyBookings();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update booking status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const copyText = (text) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: textMain, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Zap size={22} color="#fbbf24" fill="#fbbf24" /> Quick Service Bookings
          </h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: textMuted }}>
            Accept doorstep jobs, assign your technician, and share live GPS arrival tracking with customers.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchMyBookings}
          style={{
            padding: '0.52rem 0.95rem',
            borderRadius: '9px',
            border: cardBorder,
            backgroundColor: cardBg,
            color: textMain,
            fontSize: '0.8rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem'
          }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Live Tracking Add-on Status Banner */}
      <div
        style={{
          padding: '0.9rem 1.15rem',
          borderRadius: '14px',
          backgroundColor: hasLiveTracking ? 'rgba(16, 185, 129, 0.12)' : 'rgba(99, 102, 241, 0.1)',
          border: hasLiveTracking ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(99, 102, 241, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Navigation size={18} color={hasLiveTracking ? '#34d399' : '#818cf8'} />
          <div style={{ fontSize: '0.83rem', color: textMain }}>
            {hasLiveTracking ? (
              <>
                <strong style={{ color: '#34d399' }}>● Live Tracking Add-on Active</strong> — Your listing shows the green{' '}
                <strong>"Live Tracking Available"</strong> badge in search results, and customers can track your technicians live!
              </>
            ) : (
              <>
                <strong>Upgrade to Live Tracking Add-on</strong> — Unlock the green <strong>"Live Tracking Available"</strong> badge in search results and share real-time technician ETA maps with customers.
              </>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: textMuted }}>Loading your assigned Quick Bookings...</div>
      ) : bookings.length === 0 ? (
        <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: textMuted }}>
          No Quick Service bookings assigned to your business yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {bookings.map((b) => {
            const edit = techEdits[b.id] || {};
            const origin = typeof window !== 'undefined' ? window.location.origin : 'https://manacity.in';
            const techUrl = b.techTrackingToken ? `${origin}/track/tech/${b.techTrackingToken}` : null;

            return (
              <div
                key={b.id}
                style={{
                  backgroundColor: cardBg,
                  border: cardBorder,
                  borderRadius: '15px',
                  padding: '1.15rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 900, color: '#38bdf8' }}>{b.bookingCode}</span>
                    <span style={{ fontWeight: 900, color: textMain }}>{b.categoryName}</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, padding: '0.16rem 0.55rem', borderRadius: '8px', backgroundColor: 'rgba(99,102,241,0.16)', color: '#818cf8' }}>
                      {b.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: textMuted }}>
                    Arrival OTP: <strong style={{ color: '#34d399' }}>{b.startOtp}</strong>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem', fontSize: '0.82rem', padding: '0.75rem', borderRadius: '10px', backgroundColor: inputBg, border: inputBorder }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>CUSTOMER</div>
                    <div style={{ fontWeight: 800, color: textMain }}>{b.customerName}</div>
                    <a href={`tel:${b.customerPhone}`} style={{ color: '#38bdf8', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Phone size={12} /> {b.customerPhone}
                    </a>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>LOCATION & SLOT</div>
                    <div style={{ color: textMain, fontWeight: 700 }}><MapPin size={12} style={{ display: 'inline' }} /> {b.locality || b.city}</div>
                    <div style={{ color: textMuted, fontSize: '0.76rem' }}>{b.address}</div>
                    <div style={{ color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700 }}><Clock size={11} style={{ display: 'inline' }} /> {b.urgency}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700 }}>SERVICES</div>
                    <div style={{ color: textMain, fontWeight: 600 }}>{(b.subServices || []).join(', ')}</div>
                    {b.notes && <div style={{ color: textMuted, fontSize: '0.75rem', marginTop: '0.2rem' }}>{b.notes}</div>}
                  </div>
                </div>

                {/* Technician Assignment Inputs */}
                {!['COMPLETED', 'CANCELLED'].includes(b.status) && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                    <input
                      type="text"
                      placeholder="Technician Name"
                      value={edit.name !== undefined ? edit.name : (b.technicianName || '')}
                      onChange={(e) => setTechEdits((prev) => ({ ...prev, [b.id]: { ...prev[b.id], name: e.target.value } }))}
                      style={{ padding: '0.52rem 0.7rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.82rem' }}
                    />
                    <input
                      type="tel"
                      placeholder="Technician Phone"
                      value={edit.phone !== undefined ? edit.phone : (b.technicianPhone || '')}
                      onChange={(e) => setTechEdits((prev) => ({ ...prev, [b.id]: { ...prev[b.id], phone: e.target.value } }))}
                      style={{ padding: '0.52rem 0.7rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.82rem' }}
                    />
                  </div>
                )}

                {/* Technician Live Tracking Link (when Live Tracking Add-on is active) */}
                {hasLiveTracking && techUrl && !['COMPLETED', 'CANCELLED'].includes(b.status) && (
                  <div style={{ padding: '0.65rem 0.85rem', borderRadius: '10px', backgroundColor: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.78rem' }}>
                    <span style={{ color: '#34d399', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <ShieldCheck size={14} /> Technician Live GPS Broadcaster Ready
                    </span>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <button
                        type="button"
                        onClick={() => copyText(techUrl)}
                        style={{ padding: '0.3rem 0.65rem', borderRadius: '7px', border: '1px solid rgba(16,185,129,0.4)', background: 'transparent', color: '#34d399', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.74rem' }}
                      >
                        <Copy size={12} /> Copy Link
                      </button>
                      <a
                        href={techUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ padding: '0.3rem 0.65rem', borderRadius: '7px', backgroundColor: '#10b981', color: '#fff', fontWeight: 800, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.74rem' }}
                      >
                        Open GPS <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                )}

                {/* Status Progression Buttons */}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {['NEW', 'ASSIGNED'].includes(b.status) && (
                    <button
                      type="button"
                      disabled={updatingId === b.id}
                      onClick={() => handleStatusUpdate(b, 'ACCEPTED')}
                      style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#6366f1', color: '#fff', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      Accept Job
                    </button>
                  )}
                  {['ASSIGNED', 'ACCEPTED'].includes(b.status) && (
                    <button
                      type="button"
                      disabled={updatingId === b.id}
                      onClick={() => handleStatusUpdate(b, 'ON_THE_WAY')}
                      style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#10b981', color: '#fff', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Navigation size={13} /> Start Trip (On The Way)
                    </button>
                  )}
                  {b.status === 'ON_THE_WAY' && (
                    <button
                      type="button"
                      disabled={updatingId === b.id}
                      onClick={() => handleStatusUpdate(b, 'ARRIVED')}
                      style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#0ea5e9', color: '#fff', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      Mark Arrived (Stop GPS)
                    </button>
                  )}
                  {['ARRIVED', 'IN_PROGRESS', 'ON_THE_WAY'].includes(b.status) && (
                    <button
                      type="button"
                      disabled={updatingId === b.id}
                      onClick={() => handleStatusUpdate(b, 'COMPLETED')}
                      style={{ padding: '0.48rem 0.95rem', borderRadius: '8px', border: 'none', backgroundColor: '#16a34a', color: '#fff', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <CheckCircle2 size={13} /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
