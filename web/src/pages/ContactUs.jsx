import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Building2, Clock } from 'lucide-react';

export default function ContactUs() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'Inter, system-ui, sans-serif', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '780px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '2rem' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
          <ArrowLeft size={16} /> Back to ManaCity
        </Link>

        <h1 style={{ fontSize: '1.85rem', fontWeight: 900, margin: '0 0 0.4rem' }}>Contact ManaCity Support</h1>
        <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '1.75rem' }}>
          Reach out for business listing verification, Google Business Profile setup, AutoPay billing assistance, or Quick Services dispatch support.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ padding: '1.15rem', borderRadius: '14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
              <Building2 size={17} color="#2563eb" /> Operated By
            </div>
            <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.55 }}>
              <strong>Rajugari Ventures</strong><br />
              ManaCity Local Business Platform
            </div>
          </div>

          <div style={{ padding: '1.15rem', borderRadius: '14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
              <MapPin size={17} color="#2563eb" /> Office Location
            </div>
            <div style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.55 }}>
              Tirupati, Andhra Pradesh – 517501, India
            </div>
          </div>

          <div style={{ padding: '1.15rem', borderRadius: '14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
              <Mail size={17} color="#2563eb" /> Support Email
            </div>
            <a href="mailto:support@manacity.in" style={{ fontSize: '0.9rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
              support@manacity.in
            </a>
          </div>

          <div style={{ padding: '1.15rem', borderRadius: '14px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.35rem' }}>
              <Clock size={17} color="#2563eb" /> Support Hours
            </div>
            <div style={{ fontSize: '0.88rem', color: '#334155' }}>
              Monday – Saturday: 9:30 AM – 7:00 PM IST
            </div>
          </div>
        </div>

        <div style={{ paddingTop: '1rem', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '1.25rem', flexWrap: 'wrap', fontSize: '0.84rem' }}>
          <Link to="/privacy" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>Privacy Policy</Link>
          <Link to="/terms" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>Terms of Service</Link>
          <Link to="/refund-policy" style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>Refund & Cancellation Policy</Link>
        </div>
      </div>
    </div>
  );
}
