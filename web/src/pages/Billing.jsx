import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  ArrowLeft,
  Check,
  CreditCard,
  ShieldCheck,
  Calendar,
  Zap,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { startRazorpayCheckout } from '../utils/razorpayCheckout';

const formatNextMonthDate = (deferMonths = 1) => {
  const d = new Date();
  const origDay = d.getDate();
  const res = new Date(d.getTime());
  res.setDate(1);
  res.setMonth(res.getMonth() + Number(deferMonths || 0));
  const maxDay = new Date(res.getFullYear(), res.getMonth() + 1, 0).getDate();
  res.setDate(Math.min(origDay, maxDay));
  return res.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

function Billing({ onBack }) {
  const [subscription, setSubscription] = useState(null);
  const [businessInfo, setBusinessInfo] = useState(null);
  const [plans, setPlans] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [razorpayMode, setRazorpayMode] = useState('TEST');
  const [loading, setLoading] = useState(true);
  const [processingPlanKey, setProcessingPlanKey] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchBillingData = async () => {
    setLoading(true);
    try {
      const [cfgRes, histRes] = await Promise.all([
        axios.get('/api/payments/config'),
        axios.get('/api/payments/my-history')
      ]);
      setPlans(cfgRes.data?.plans || []);
      setRazorpayReady(Boolean(cfgRes.data?.razorpayConfigured));
      setRazorpayMode(cfgRes.data?.mode || 'TEST');
      setSubscription(histRes.data?.subscription || null);
      setBusinessInfo(histRes.data?.businessGroup || null);
      setTransactions(histRes.data?.transactions || []);
    } catch (err) {
      setError('Could not load billing details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  const handleActivatePlan = async (plan) => {
    setError('');
    setSuccessMsg('');
    setProcessingPlanKey(plan.planKey);
    try {
      const result = await startRazorpayCheckout({
        planKey: plan.planKey,
        purpose: plan.purpose || 'SUBSCRIPTION'
      });
      if (result.cancelled) {
        setProcessingPlanKey(null);
        return;
      }
      if (result.verified) {
        setSuccessMsg(result.message || 'AutoPay mandate activated successfully!');
        await fetchBillingData();
      }
    } catch (err) {
      setError(err.message || 'Could not complete Razorpay checkout.');
    } finally {
      setProcessingPlanKey(null);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: '920px', margin: '0 auto', padding: '2rem', color: 'var(--text-secondary)' }}>
        <p>Loading ManaCity billing & AutoPay plans...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1040px', width: '100%', margin: '0 auto', padding: '1.5rem 1rem 3rem', textAlign: 'left' }}>
      <button
        type="button"
        onClick={onBack}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: 'transparent',
          border: 'none',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
          marginBottom: '1.25rem',
          fontSize: '0.92rem',
          fontWeight: 700
        }}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {error && (
        <div
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid #ef4444',
            color: '#ef4444',
            padding: '0.85rem 1rem',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 600,
            fontSize: '0.88rem'
          }}
        >
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {successMsg && (
        <div
          style={{
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid #10b981',
            color: '#10b981',
            padding: '0.85rem 1rem',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700,
            fontSize: '0.88rem'
          }}
        >
          <CheckCircle2 size={18} /> {successMsg}
        </div>
      )}

      {/* Pending Onboarding Payment / Super Admin Approval Banner */}
      {businessInfo && (businessInfo.status === 'PENDING_APPROVAL' || businessInfo.approvalStatus === 'PENDING_APPROVAL') && (() => {
        const hasPaid = businessInfo.paymentMode === 'PAID_PENDING_APPROVAL' || transactions.some((t) => t.status === 'PAID');
        return (
          <div
            style={{
              backgroundColor: hasPaid ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.14)',
              border: hasPaid ? '1.5px solid #10b981' : '1.5px solid #f59e0b',
              borderRadius: '14px',
              padding: '1.15rem 1.25rem',
              marginBottom: '1.5rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.85rem'
            }}
          >
            {hasPaid ? <CheckCircle2 size={22} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} /> : <AlertCircle size={22} color="#d97706" style={{ flexShrink: 0, marginTop: '2px' }} />}
            <div>
              <div style={{ fontWeight: 900, fontSize: '1rem', color: hasPaid ? '#059669' : '#b45309', marginBottom: '0.25rem' }}>
                {hasPaid
                  ? `Payment Received — "${businessInfo.name}" is Awaiting Super Admin Approval`
                  : `Final Step: Complete Payment to Submit "${businessInfo.name}" for Approval`}
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {hasPaid
                  ? 'Your Razorpay AutoPay mandate is recorded. Your listing stays private until ManaCity Super Admin reviews and clicks "Approve & Go Live".'
                  : 'Your business profile has been saved privately (not visible publicly yet). Select one of the 2 packages below and complete Razorpay AutoPay to send your listing to ManaCity Super Admin for approval.'}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Current Active Subscription & Mandate Summary */}
      <div
        className="glass-card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '2rem',
          borderLeft: '4px solid #10b981'
        }}
      >
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.05em' }}>
            ACTIVE MANACITY PLAN & AUTOPAY MANDATE
          </span>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: 'var(--text-primary)', margin: '0.2rem 0' }}>
            ManaCity <span className="gradient-text">{subscription?.tier || 'FREE'}</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
            Locations: <strong>{subscription?.locationLimit || 1}</strong> • Storefronts: <strong>{subscription?.websiteLimit || 1}</strong>
            {subscription?.hasLiveTracking ? ' • Live Tracking: ACTIVE' : ''}
          </p>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#10b981', fontWeight: 800, fontSize: '0.9rem' }}>
            <ShieldCheck size={18} />
            {subscription?.autopayStatus ? `AutoPay ${subscription.autopayStatus}` : (subscription?.status || 'ACTIVE')}
          </div>
          {subscription?.nextBillingAt && (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Next AutoPay (₹{subscription.monthlyAmountInr}/mo):{' '}
              <strong>{new Date(subscription.nextBillingAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Plans Grid */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem' }}>
        <div>
          <h3 style={{ fontSize: '1.35rem', fontWeight: 900, margin: 0, color: 'var(--text-primary)' }}>
            Business Plans & AutoPay Add-ons
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Pay only the one-time onboarding fee today via UPI AutoPay / Card — monthly recurring charges start next month on the same date.
          </p>
        </div>
        <span style={{ fontSize: '0.74rem', fontWeight: 800, padding: '0.28rem 0.65rem', borderRadius: '999px', backgroundColor: 'rgba(37,99,235,0.12)', color: '#3b82f6' }}>
          Secured by Razorpay {razorpayReady ? `(${razorpayMode})` : '(Setup Pending)'}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
        {plans.map((plan) => {
          const isLetsTrack = plan.planKey === 'PRO_LETSTRACK';
          const isBusy = processingPlanKey === plan.planKey;
          const nextChargeDate = formatNextMonthDate(plan.deferFirstChargeMonths ?? 1);
          const todayFee = Number(plan.onboardingFeeInr || 0);
          const monthlyFee = Number(plan.priceInr || 499);
          const isCurrentActive =
            subscription &&
            subscription.status === 'ACTIVE' &&
            subscription.tier !== 'FREE' &&
            (isLetsTrack ? Boolean(subscription.hasLetsTrack) : !subscription.hasLetsTrack);

          return (
            <div
              key={plan.planKey}
              className="glass-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                border: isLetsTrack ? '2px solid #10b981' : '1px solid var(--glass-border)',
                gap: '1rem'
              }}
            >
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.7rem', fontWeight: 900, padding: '0.2rem 0.6rem', borderRadius: '8px', backgroundColor: isLetsTrack ? 'rgba(16,185,129,0.14)' : 'rgba(56,189,248,0.14)', color: isLetsTrack ? '#10b981' : '#38bdf8', marginBottom: '0.65rem' }}>
                  <Zap size={12} /> {isLetsTrack ? 'PACKAGE 2 • INCLUDES LETSTRACK' : 'PACKAGE 1 • STANDARD PRO (NO LETSTRACK)'}
                </div>

                <h4 style={{ fontSize: '1.22rem', fontWeight: 900, margin: '0 0 0.35rem', color: 'var(--text-primary)' }}>
                  {plan.title}
                </h4>
                {plan.description && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 1rem', lineHeight: 1.45 }}>
                    {plan.description}
                  </p>
                )}

                {/* Clear Day-1 vs Monthly Schedule Box */}
                <div style={{ padding: '0.9rem', borderRadius: '12px', backgroundColor: 'rgba(15, 23, 42, 0.35)', border: '1px solid var(--glass-border)', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>One-Time Onboarding Fee:</span>
                    <span style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--text-primary)' }}>₹{todayFee.toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.35rem' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 700 }}>Monthly AutoPay:</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#10b981' }}>₹{monthlyFee.toLocaleString('en-IN')}/month</span>
                  </div>
                  <div style={{ marginTop: '0.5rem', paddingTop: '0.45rem', borderTop: '1px dashed var(--glass-border)', fontSize: '0.74rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700 }}>
                    <Calendar size={13} /> 1st monthly auto-debit starts on {nextChargeDate}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {(plan.features || []).map((feat, idx) => (
                    <span key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem' }}>
                      <Check size={15} style={{ color: '#10b981', marginTop: '2px', flexShrink: 0 }} />
                      <span>{feat}</span>
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={isBusy || !razorpayReady || isCurrentActive}
                onClick={() => handleActivatePlan(plan)}
                style={{
                  width: '100%',
                  padding: '0.85rem 1rem',
                  borderRadius: '11px',
                  border: 'none',
                  backgroundColor: isCurrentActive ? '#16a34a' : !razorpayReady ? '#475569' : isLetsTrack ? '#10b981' : '#2563eb',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: isBusy || !razorpayReady || isCurrentActive ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem'
                }}
              >
                <CreditCard size={16} />
                {isCurrentActive
                  ? 'Active Package'
                  : !razorpayReady
                    ? 'Razorpay Setup Pending'
                    : isBusy
                      ? 'Opening Razorpay...'
                      : `Pay ₹${todayFee.toLocaleString('en-IN')} & Activate AutoPay`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment & Invoice History */}
      <div className="glass-card">
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 0.85rem', color: 'var(--text-primary)' }}>
          Invoices & AutoPay Payment History
        </h3>
        {transactions.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: 0 }}>
            No payments recorded yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--glass-border)' }}>
                  <th style={{ padding: '0.6rem 0.5rem' }}>Invoice</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>Plan</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>Paid</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>Monthly AutoPay</th>
                  <th style={{ padding: '0.6rem 0.5rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <td style={{ padding: '0.65rem 0.5rem', fontWeight: 700, color: '#38bdf8' }}>
                      {tx.invoiceNumber || 'Pending'}
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                        {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </td>
                    <td style={{ padding: '0.65rem 0.5rem', fontWeight: 700 }}>{tx.planTitle || tx.planKey}</td>
                    <td style={{ padding: '0.65rem 0.5rem', fontWeight: 800, color: '#10b981' }}>₹{tx.amountPaidInr || 0}</td>
                    <td style={{ padding: '0.65rem 0.5rem' }}>
                      {tx.monthlyAmountInr > 0 ? `₹${tx.monthlyAmountInr}/mo` : 'One-Time'}
                    </td>
                    <td style={{ padding: '0.65rem 0.5rem', fontWeight: 800 }}>{tx.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Billing;
