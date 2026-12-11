import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function RefundPolicy() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'Inter, system-ui, sans-serif', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '820px', margin: '0 auto', backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '2rem' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
          <ArrowLeft size={16} /> Back to ManaCity
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#059669', fontWeight: 800, fontSize: '0.8rem', marginBottom: '0.4rem' }}>
          <ShieldCheck size={16} /> TRANSPARENT BILLING & CANCELLATION
        </div>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 900, margin: '0 0 0.5rem' }}>Refund & Cancellation Policy</h1>
        <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '1.5rem' }}>
          Last updated: December 2026 • Operated by Rajugari Ventures (ManaCity Platform)
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', lineHeight: 1.7, fontSize: '0.94rem', color: '#334155' }}>
          <section>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>1. One-Time Onboarding & Profile Claim Fees</h2>
            <p style={{ margin: 0 }}>
              One-time business onboarding and profile claim fees cover instant storefront setup, verification review, and lead activation. If your profile claim verification cannot be approved due to ownership mismatch, the one-time claim fee is eligible for a full refund within 7 business days upon verification rejection.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>2. Monthly AutoPay Subscriptions & Add-ons</h2>
            <p style={{ margin: 0 }}>
              Monthly AutoPay subscriptions begin one full month after your initial onboarding date and renew automatically via Razorpay UPI AutoPay or Card mandate. You may cancel your AutoPay mandate at any time before the next billing cycle date by contacting support or cancelling the mandate in your UPI app. Cancellation stops all future recurring charges while keeping your plan active until the end of the current paid cycle.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>3. Duplicate or Failed Transactions</h2>
            <p style={{ margin: 0 }}>
              In the event of an accidental duplicate debit or technical payment error, please write to us with your Razorpay Payment ID and Invoice Number within 7 days. Approved refunds are processed back to the original payment source within 5–7 business days via Razorpay.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.35rem' }}>4. Contact for Billing Support</h2>
            <p style={{ margin: 0 }}>
              For cancellation or refund requests, visit our <Link to="/contact" style={{ color: '#2563eb', fontWeight: 700 }}>Contact Us</Link> page or email <strong>support@manacity.in</strong>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
