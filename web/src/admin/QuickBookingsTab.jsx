import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Zap,
  RefreshCw,
  MapPin,
  Phone,
  Clock,
  UserCheck,
  Navigation,
  MessageSquare,
  X,
  CheckCircle2,
  Building2
} from 'lucide-react';

const STATUS_META = {
  NEW: { label: 'New Request', bg: 'rgba(245, 158, 11, 0.16)', color: '#fbbf24' },
  ASSIGNED: { label: 'Assigned', bg: 'rgba(56, 189, 248, 0.16)', color: '#38bdf8' },
  ACCEPTED: { label: 'Accepted', bg: 'rgba(99, 102, 241, 0.18)', color: '#818cf8' },
  ON_THE_WAY: { label: 'On The Way (Live)', bg: 'rgba(16, 185, 129, 0.18)', color: '#34d399' },
  ARRIVED: { label: 'Arrived', bg: 'rgba(20, 184, 166, 0.18)', color: '#2dd4bf' },
  IN_PROGRESS: { label: 'In Progress', bg: 'rgba(168, 85, 247, 0.18)', color: '#c084fc' },
  COMPLETED: { label: 'Completed', bg: 'rgba(34, 197, 94, 0.18)', color: '#4ade80' },
  CANCELLED: { label: 'Cancelled', bg: 'rgba(239, 68, 68, 0.16)', color: '#f87171' }
};

export default function QuickBookingsTab({ businesses = [], theme = 'dark' }) {
  const isDark = theme === 'dark';
  const cardBg = isDark ? '#1e293b' : '#ffffff';
  const cardBorder = isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#0f172a' : '#f8fafc';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1';

  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({ total: 0, newCount: 0, assignedCount: 0, onTheWayCount: 0, completedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [allBusinesses, setAllBusinesses] = useState(businesses);

  // Assign Modal State
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedBizId, setSelectedBizId] = useState('');
  const [techName, setTechName] = useState('');
  const [techPhone, setTechPhone] = useState('');
  const [assigning, setAssigning] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/quick-bookings/admin/list?status=${statusFilter}`);
      setBookings(res.data?.bookings || []);
      if (res.data?.summary) setSummary(res.data.summary);
    } catch (err) {
      console.error('Failed to fetch quick bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [statusFilter]);

  useEffect(() => {
    if (businesses && businesses.length > 0) {
      setAllBusinesses(businesses);
    } else {
      axios
        .get('/api/admin/businesses')
        .then((res) => setAllBusinesses(res.data?.businesses || []))
        .catch(() => {});
    }
  }, [businesses]);

  const openAssignModal = (booking) => {
    setAssignTarget(booking);
    setSelectedBizId(booking.businessGroupId || '');
    setTechName(booking.technicianName || '');
    setTechPhone(booking.technicianPhone || '');
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedBizId) return;
    setAssigning(true);
    try {
      await axios.patch(`/api/quick-bookings/admin/${assignTarget.id}/assign`, {
        businessGroupId: selectedBizId,
        technicianName: techName,
        technicianPhone: techPhone
      });
      setAssignTarget(null);
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to assign booking.');
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusChange = async (bookingId, nextStatus) => {
    try {
      await axios.patch(`/api/quick-bookings/admin/${bookingId}/status`, { status: nextStatus });
      fetchBookings();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status.');
    }
  };

  const openWhatsAppTech = (b) => {
    const phoneRaw = (b.technicianPhone || b.businessGroup?.whatsAppNumber || b.businessGroup?.mobileNumber || '').replace(/\D/g, '');
    const num = phoneRaw.length === 10 ? `91${phoneRaw}` : phoneRaw;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://manacity.in';
    const trackLine =
      b.liveTrackingEnabled && b.techTrackingToken
        ? `\nLive GPS Link (Tap when starting trip): ${origin}/track/tech/${b.techTrackingToken}`
        : '';
    const msg = encodeURIComponent(
      `ManaCity Quick Service Job (${b.bookingCode})\nService: ${b.categoryName} (${(b.subServices || []).join(', ')})\nCustomer: ${b.customerName} (${b.customerPhone})\nLocation: ${b.locality || ''} ${b.address || ''}\nSlot: ${b.urgency}${trackLine}`
    );
    window.open(num ? `https://wa.me/${num}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank');
  };

  const openWhatsAppCustomer = (b) => {
    const phoneRaw = (b.customerPhone || '').replace(/\D/g, '');
    const num = phoneRaw.length === 10 ? `91${phoneRaw}` : phoneRaw;
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://manacity.in';
    const msg = encodeURIComponent(
      `Hi ${b.customerName}, your ManaCity ${b.categoryName} booking (${b.bookingCode}) is ${b.status}.\nProvider: ${b.businessGroup?.name || 'Verified Pro'}${b.technicianPhone ? ` (${b.technicianPhone})` : ''}\nArrival OTP: ${b.startOtp || 'N/A'}\nTrack live: ${origin}/track/${b.bookingCode}`
    );
    window.open(num ? `https://wa.me/${num}?text=${msg}` : `https://wa.me/?text=${msg}`, '_blank');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.78rem', color: textMuted, marginBottom: '0.2rem' }}>
            Super Admin &gt; <span style={{ color: '#fbbf24', fontWeight: 700 }}>Quick Services Dispatch</span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 900, color: textMain, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Zap size={24} color="#fbbf24" fill="#fbbf24" /> Quick Service Bookings Dispatch
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: textMuted }}>
            Assign verified Tirupati technicians, enable live GPS tracking handoffs, and monitor job completion.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchBookings}
          style={{
            padding: '0.55rem 1rem',
            borderRadius: '10px',
            border: cardBorder,
            backgroundColor: cardBg,
            color: textMain,
            fontSize: '0.82rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Queue
        </button>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
        {[
          { label: 'New / Unassigned', val: summary.newCount, color: '#fbbf24' },
          { label: 'Assigned / Accepted', val: summary.assignedCount, color: '#38bdf8' },
          { label: 'On The Way / Active', val: summary.onTheWayCount, color: '#34d399' },
          { label: 'Completed Jobs', val: summary.completedCount, color: '#a78bfa' }
        ].map((kpi) => (
          <div
            key={kpi.label}
            style={{
              backgroundColor: cardBg,
              border: cardBorder,
              borderRadius: '14px',
              padding: '1rem 1.15rem'
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: textMuted }}>{kpi.label}</div>
            <div style={{ fontSize: '1.65rem', fontWeight: 900, color: kpi.color, marginTop: '0.2rem' }}>{kpi.val}</div>
          </div>
        ))}
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
        {['ALL', 'NEW', 'ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'COMPLETED', 'CANCELLED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '10px',
              border: statusFilter === st ? '1px solid #6366f1' : cardBorder,
              backgroundColor: statusFilter === st ? 'rgba(99,102,241,0.16)' : cardBg,
              color: statusFilter === st ? '#818cf8' : textMuted,
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {st === 'ALL' ? `All (${summary.total})` : STATUS_META[st]?.label || st}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: textMuted }}>Loading Quick Service bookings...</div>
      ) : bookings.length === 0 ? (
        <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '16px', padding: '3rem', textAlign: 'center', color: textMuted }}>
          No Quick Service bookings in <strong>{statusFilter}</strong> status yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {bookings.map((b) => {
            const stMeta = STATUS_META[b.status] || STATUS_META.NEW;
            return (
              <div
                key={b.id}
                style={{
                  backgroundColor: cardBg,
                  border: b.status === 'NEW' ? '1px solid rgba(245, 158, 11, 0.45)' : cardBorder,
                  borderRadius: '16px',
                  padding: '1.15rem 1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 900, fontSize: '0.96rem', color: '#38bdf8' }}>{b.bookingCode}</span>
                      <span style={{ fontWeight: 900, fontSize: '1rem', color: textMain }}>{b.categoryName}</span>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.16rem 0.55rem', borderRadius: '8px', backgroundColor: stMeta.bg, color: stMeta.color }}>
                        {stMeta.label}
                      </span>
                      {b.liveTrackingEnabled && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.16rem 0.55rem', borderRadius: '8px', backgroundColor: 'rgba(16,185,129,0.16)', color: '#34d399', border: '1px solid rgba(16,185,129,0.35)' }}>
                          ● Live Tracking Ready
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.45rem' }}>
                      {(b.subServices || []).map((s, idx) => (
                        <span key={idx} style={{ fontSize: '0.72rem', padding: '0.14rem 0.5rem', borderRadius: '6px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontWeight: 600 }}>
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontSize: '0.76rem', color: textMuted }}>
                    <div>OTP: <strong style={{ color: '#34d399', letterSpacing: '0.1em' }}>{b.startOtp}</strong></div>
                    <div>{new Date(b.createdAt).toLocaleString()}</div>
                  </div>
                </div>

                {/* Customer + Location + Assigned Provider */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem', fontSize: '0.82rem', padding: '0.75rem', borderRadius: '10px', backgroundColor: inputBg, border: inputBorder }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700, textTransform: 'uppercase' }}>Customer</div>
                    <div style={{ fontWeight: 800, color: textMain }}>{b.customerName}</div>
                    <div style={{ color: '#38bdf8', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Phone size={12} /> {b.customerPhone}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700, textTransform: 'uppercase' }}>Doorstep & Slot</div>
                    <div style={{ color: textMain, fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MapPin size={12} color="#f59e0b" /> {b.locality || b.city} {b.customerLat ? '• GPS Pin ✓' : ''}
                    </div>
                    <div style={{ color: textMuted, fontSize: '0.76rem' }}>{b.address}</div>
                    <div style={{ color: '#fbbf24', fontSize: '0.75rem', fontWeight: 700, marginTop: '0.15rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock size={11} /> {b.urgency}{b.scheduledDate ? ` (${b.scheduledDate})` : ''}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 700, textTransform: 'uppercase' }}>Assigned Provider</div>
                    {b.businessGroup ? (
                      <>
                        <div style={{ fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Building2 size={13} /> {b.businessGroup.name}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: textMuted }}>
                          Tech: {b.technicianName || 'Pending'} {b.technicianPhone ? `(${b.technicianPhone})` : ''}
                        </div>
                      </>
                    ) : (
                      <div style={{ color: '#fbbf24', fontWeight: 700 }}>Unassigned — pick a provider</div>
                    )}
                  </div>
                </div>

                {b.notes && (
                  <div style={{ fontSize: '0.8rem', color: textMuted }}>
                    <strong>Note:</strong> {b.notes}
                  </div>
                )}

                {/* Action Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => openAssignModal(b)}
                      style={{
                        padding: '0.42rem 0.85rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#2563eb',
                        color: '#fff',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      <UserCheck size={14} /> {b.businessGroup ? 'Reassign Provider' : 'Assign Provider'}
                    </button>

                    {b.businessGroup && (
                      <button
                        type="button"
                        onClick={() => openWhatsAppTech(b)}
                        style={{
                          padding: '0.42rem 0.8rem',
                          borderRadius: '8px',
                          border: '1px solid rgba(16,185,129,0.4)',
                          backgroundColor: 'rgba(16,185,129,0.14)',
                          color: '#34d399',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <MessageSquare size={13} /> WhatsApp Tech
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openWhatsAppCustomer(b)}
                      style={{
                        padding: '0.42rem 0.8rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(56,189,248,0.4)',
                        backgroundColor: 'rgba(56,189,248,0.14)',
                        color: '#38bdf8',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem'
                      }}
                    >
                      <Navigation size={13} /> Send Tracking to Customer
                    </button>
                  </div>

                  <select
                    value={b.status}
                    onChange={(e) => handleStatusChange(b.id, e.target.value)}
                    style={{
                      padding: '0.42rem 0.7rem',
                      borderRadius: '8px',
                      backgroundColor: inputBg,
                      border: inputBorder,
                      color: textMain,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {Object.keys(STATUS_META).map((st) => (
                      <option key={st} value={st}>
                        Status: {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Assign Provider Modal */}
      {assignTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '18px', padding: '1.5rem', width: '100%', maxWidth: '480px', color: textMain }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900 }}>
                Assign Provider — {assignTarget.bookingCode}
              </h3>
              <button type="button" onClick={() => setAssignTarget(null)} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, color: textMuted, display: 'block', marginBottom: '0.3rem' }}>
                  Select Verified Business *
                </label>
                <select
                  required
                  value={selectedBizId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedBizId(id);
                    const picked = allBusinesses.find((biz) => biz.id === id);
                    if (picked) {
                      if (!techName) setTechName(picked.name);
                      if (!techPhone) setTechPhone(picked.mobileNumber || picked.whatsAppNumber || '');
                    }
                  }}
                  style={{ width: '100%', padding: '0.62rem 0.75rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.84rem' }}
                >
                  <option value="">-- Choose Business Provider --</option>
                  {allBusinesses
                    .filter((biz) => biz.isAllotted !== false && biz.status !== 'DISABLED')
                    .map((biz) => (
                      <option key={biz.id} value={biz.id}>
                        {biz.hasLiveTracking ? '● [LIVE TRACKING] ' : ''}
                        {biz.name} ({biz.category || 'Business'})
                      </option>
                    ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: textMuted, display: 'block', marginBottom: '0.3rem' }}>
                    Technician Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ravi Kumar"
                    value={techName}
                    onChange={(e) => setTechName(e.target.value)}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.84rem', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 700, color: textMuted, display: 'block', marginBottom: '0.3rem' }}>
                    Technician Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={techPhone}
                    onChange={(e) => setTechPhone(e.target.value)}
                    style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.84rem', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  style={{ padding: '0.58rem 1rem', borderRadius: '8px', border: inputBorder, background: 'transparent', color: textMain, fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  style={{ padding: '0.58rem 1.25rem', borderRadius: '8px', border: 'none', backgroundColor: '#10b981', color: '#fff', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <CheckCircle2 size={15} /> {assigning ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
