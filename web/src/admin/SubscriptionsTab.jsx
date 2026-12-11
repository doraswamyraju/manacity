import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  CreditCard,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Save,
  RotateCcw,
  ShieldCheck,
  Calendar,
  Copy,
  Check,
  Zap,
  RefreshCw
} from 'lucide-react';

const formatNextMonthPreview = (deferMonths = 1) => {
  const d = new Date();
  const origDay = d.getDate();
  const res = new Date(d.getTime());
  res.setDate(1);
  res.setMonth(res.getMonth() + Number(deferMonths || 0));
  const maxDay = new Date(res.getFullYear(), res.getMonth() + 1, 0).getDate();
  res.setDate(Math.min(origDay, maxDay));
  return res.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function SubscriptionsTab({ subscriptions = [], theme = 'dark' }) {
  const isDark = theme === 'dark';

  // State for Plan Price Configurations
  const [plans, setPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [savingPlanKey, setSavingPlanKey] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // Razorpay Payments Ledger State
  const [ledgerLoading, setLedgerLoading] = useState(true);
  const [razorpayStatus, setRazorpayStatus] = useState(null);
  const [paymentSummary, setPaymentSummary] = useState({
    totalCollectedInr: 0,
    activeMandatesCount: 0,
    mrrInr: 0,
    haltedMandatesCount: 0
  });
  const [transactions, setTransactions] = useState([]);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const defaultPlans = [
    {
      planKey: 'BUSINESS_ONBOARDING_AUTOPAY',
      title: 'ManaCity Business Listing & AutoPay',
      description: 'One-time onboarding / profile claim fee charged today; monthly AutoPay starts on the same date next month.',
      purpose: 'BUSINESS_ONBOARDING',
      billingMode: 'AUTOPAY_MONTHLY',
      onboardingFeeInr: 999,
      priceInr: 499,
      deferFirstChargeMonths: 1,
      totalBillingCycles: 60,
      interval: 'MONTHLY',
      features: [
        'Verified Business Profile & manacity.in/site/<slug> Storefront',
        'Direct Customer Calls, WhatsApp & Enquiries (0% Commission)',
        '1st Month Included — Monthly AutoPay Starts Next Month Same Date',
        'Lead Management CRM & Google Review QR Standee'
      ],
      isActive: true,
      discountPercentage: 0
    },
    {
      planKey: 'LIVE_TRACKING_MONTHLY',
      title: 'Quick Services Live Tracking Add-on',
      description: 'Real-time technician GPS tracking for doorstep customers + green "Live Tracking Available" badge & filter tab.',
      purpose: 'LIVE_TRACKING_ADDON',
      billingMode: 'AUTOPAY_MONTHLY',
      onboardingFeeInr: 299,
      priceInr: 299,
      deferFirstChargeMonths: 1,
      totalBillingCycles: 60,
      interval: 'MONTHLY',
      features: [
        '"Live Tracking Available" Green Badge on Search Results',
        'Featured in Customer Live Tracking Filter Tab',
        'Zero-App Technician GPS Broadcaster Link',
        'Live Customer Map, ETA & Automatic Privacy Cutoff'
      ],
      isActive: true,
      discountPercentage: 0
    },
    {
      planKey: 'PRO_PLATFORM_MONTHLY',
      title: 'ManaCity Pro Growth Suite (AutoPay)',
      description: 'All-in-one Pro plan with Smart Website Builder, Live Tracking Add-on, Priority Ranking & Meta Ads Hub.',
      purpose: 'SUBSCRIPTION',
      billingMode: 'AUTOPAY_MONTHLY',
      onboardingFeeInr: 1499,
      priceInr: 999,
      deferFirstChargeMonths: 1,
      totalBillingCycles: 60,
      interval: 'MONTHLY',
      features: [
        'Everything in Business Listing Plan',
        'Smart Modular Website Builder Included',
        'Quick Services Live Tracking Add-on Included',
        'Priority Search Placement & Multi-Location Support'
      ],
      isActive: true,
      discountPercentage: 0
    },
    {
      planKey: 'GBP_SETUP_AGENCY',
      title: 'Rajugari Ventures GBP Setup & Review Launch',
      description: 'One-time done-for-you Google Business Profile creation, verification & review setup by Rajugari Ventures.',
      purpose: 'GBP_SETUP',
      billingMode: 'ONE_TIME',
      onboardingFeeInr: 2999,
      priceInr: 2999,
      deferFirstChargeMonths: 0,
      totalBillingCycles: 1,
      interval: 'LIFETIME',
      features: [
        'Complete Google Business Profile Creation & Optimization',
        'Category, Keyword & Local Tirupati SEO Setup',
        'Review Management & QR Standee Setup by Rajugari Ventures'
      ],
      isActive: true,
      discountPercentage: 0
    }
  ];

  useEffect(() => {
    fetchPlanConfigs();
    fetchAdminLedger();
  }, []);

  const fetchPlanConfigs = async () => {
    setLoadingPlans(true);
    try {
      const res = await axios.get('/api/admin/subscription-plans');
      if (res.data?.plans && res.data.plans.length > 0) {
        const existingKeys = new Set(res.data.plans.map((p) => p.planKey));
        const missingDefaults = defaultPlans.filter((dp) => !existingKeys.has(dp.planKey));
        // Put core AutoPay plans first
        const combined = [...res.data.plans, ...missingDefaults].map((p) => ({
          billingMode: p.billingMode || (p.interval === 'MONTHLY' ? 'AUTOPAY_MONTHLY' : 'ONE_TIME'),
          onboardingFeeInr: p.onboardingFeeInr ?? 0,
          deferFirstChargeMonths: p.deferFirstChargeMonths ?? 1,
          totalBillingCycles: p.totalBillingCycles ?? 60,
          purpose: p.purpose || 'SUBSCRIPTION',
          ...p
        }));
        setPlans(combined);
      } else {
        setPlans(defaultPlans);
      }
    } catch (err) {
      console.warn('Using default plans:', err.message);
      setPlans(defaultPlans);
    } finally {
      setLoadingPlans(false);
    }
  };

  const fetchAdminLedger = async () => {
    setLedgerLoading(true);
    try {
      const res = await axios.get('/api/payments/admin/list');
      setRazorpayStatus(res.data?.razorpayStatus || null);
      if (res.data?.summary) setPaymentSummary(res.data.summary);
      setTransactions(res.data?.transactions || []);
    } catch (err) {
      console.warn('Admin payments ledger fetch error:', err.message);
    } finally {
      setLedgerLoading(false);
    }
  };

  const handlePriceChange = (planKey, field, value) => {
    setPlans((prev) =>
      prev.map((p) => (p.planKey === planKey ? { ...p, [field]: value } : p))
    );
  };

  const handleFeatureChange = (planKey, index, value) => {
    setPlans((prev) =>
      prev.map((p) => {
        if (p.planKey === planKey) {
          const updatedFeatures = [...(p.features || [])];
          updatedFeatures[index] = value;
          return { ...p, features: updatedFeatures };
        }
        return p;
      })
    );
  };

  const handleAddFeature = (planKey) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.planKey === planKey
          ? { ...p, features: [...(p.features || []), 'New Plan Feature'] }
          : p
      )
    );
  };

  const handleRemoveFeature = (planKey, index) => {
    setPlans((prev) =>
      prev.map((p) =>
        p.planKey === planKey
          ? { ...p, features: (p.features || []).filter((_, i) => i !== index) }
          : p
      )
    );
  };

  const handleSavePlan = async (plan) => {
    setSavingPlanKey(plan.planKey);
    setFeedbackMsg(null);
    try {
      const res = await axios.post('/api/admin/subscription-plans', {
        planKey: plan.planKey,
        title: plan.title,
        description: plan.description,
        purpose: plan.purpose || 'SUBSCRIPTION',
        billingMode: plan.billingMode || 'AUTOPAY_MONTHLY',
        onboardingFeeInr: parseFloat(plan.onboardingFeeInr) || 0,
        priceInr: parseFloat(plan.priceInr) || 0,
        deferFirstChargeMonths: parseInt(plan.deferFirstChargeMonths, 10) || 0,
        totalBillingCycles: parseInt(plan.totalBillingCycles, 10) || 60,
        interval: plan.billingMode === 'ONE_TIME' ? 'LIFETIME' : 'MONTHLY',
        features: plan.features,
        isActive: plan.isActive !== false,
        discountPercentage: parseFloat(plan.discountPercentage) || 0
      });
      if (res.data?.plan) {
        setPlans((prev) => prev.map((p) => (p.planKey === plan.planKey ? { ...p, ...res.data.plan } : p)));
      }
      setFeedbackMsg({
        type: 'success',
        text: `Saved "${plan.title}" — Razorpay AutoPay plan will auto-sync on next checkout (zero manual Razorpay edits needed).`
      });
    } catch (err) {
      setFeedbackMsg({ type: 'error', text: err.response?.data?.error || 'Failed to save plan pricing.' });
    } finally {
      setSavingPlanKey(null);
      setTimeout(() => setFeedbackMsg(null), 5000);
    }
  };

  const webhookUrl = 'https://manacity.in/api/payments/webhook';
  const handleCopyWebhook = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(webhookUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2000);
    }
  };

  const cardBg = isDark ? '#1e293b' : '#ffffff';
  const cardBorder = `1px solid ${isDark ? '#334155' : '#e2e8f0'}`;
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* 0. Razorpay AutoPay Gateway Status Banner */}
      <div
        style={{
          backgroundColor: razorpayStatus?.configured
            ? 'rgba(16, 185, 129, 0.12)'
            : 'rgba(245, 158, 11, 0.12)',
          border: razorpayStatus?.configured
            ? '1px solid rgba(16, 185, 129, 0.45)'
            : '1px solid rgba(245, 158, 11, 0.45)',
          borderRadius: '16px',
          padding: '1.15rem 1.35rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <ShieldCheck
            size={22}
            color={razorpayStatus?.configured ? '#34d399' : '#fbbf24'}
            style={{ marginTop: '2px', flexShrink: 0 }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.96rem', color: textMain }}>
                Razorpay AutoPay Mandate Engine
              </strong>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 900,
                  padding: '0.16rem 0.55rem',
                  borderRadius: '8px',
                  backgroundColor: razorpayStatus?.configured
                    ? razorpayStatus.mode === 'LIVE'
                      ? '#10b981'
                      : '#0ea5e9'
                    : '#f59e0b',
                  color: '#ffffff'
                }}
              >
                {razorpayStatus?.configured ? `${razorpayStatus.mode} MODE CONNECTED` : 'KEYS NOT SET IN .ENV'}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: textMuted, marginTop: '0.25rem' }}>
              {razorpayStatus?.configured
                ? `Active Key: ${razorpayStatus.keyIdPreview} • Changing any price below automatically creates a matching Razorpay Plan via API.`
                : 'Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET & RAZORPAY_WEBHOOK_SECRET to backend/.env on the VPS and restart PM2.'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <code
            style={{
              fontSize: '0.75rem',
              padding: '0.35rem 0.65rem',
              borderRadius: '8px',
              backgroundColor: isDark ? '#0f172a' : '#f1f5f9',
              color: '#38bdf8',
              border: cardBorder
            }}
          >
            {webhookUrl}
          </code>
          <button
            type="button"
            onClick={handleCopyWebhook}
            style={{
              padding: '0.38rem 0.7rem',
              borderRadius: '8px',
              border: cardBorder,
              backgroundColor: cardBg,
              color: textMain,
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}
          >
            {copiedWebhook ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
            {copiedWebhook ? 'Copied' : 'Copy Webhook'}
          </button>
        </div>
      </div>

      {/* 1. Super Admin Editable One-Time Onboarding + Monthly AutoPay Plans */}
      <div
        style={{
          backgroundColor: cardBg,
          border: cardBorder,
          borderRadius: '16px',
          padding: '1.65rem',
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.4rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ padding: '0.5rem', borderRadius: '10px', backgroundColor: '#6366f1', color: '#fff', display: 'flex' }}>
                <CreditCard size={20} />
              </div>
              <h2 style={{ fontSize: '1.32rem', fontWeight: 800, color: textMain, margin: 0 }}>
                One-Time Onboarding & Monthly AutoPay Pricing
              </h2>
            </div>
            <p style={{ fontSize: '0.86rem', color: textMuted, margin: '0.35rem 0 0' }}>
              Set Day-1 One-Time Onboarding/Claim Fees and Monthly AutoPay Charges here. When a business onboards today, only the Onboarding Fee is charged today — Monthly AutoPay automatically begins next month on the same date.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              fetchPlanConfigs();
              fetchAdminLedger();
            }}
            disabled={loadingPlans}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: isDark ? '#0f172a' : '#f1f5f9',
              color: isDark ? '#cbd5e1' : '#334155',
              border: cardBorder,
              borderRadius: '8px',
              padding: '0.5rem 1rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={14} /> Refresh
          </button>
        </div>

        {feedbackMsg && (
          <div
            style={{
              padding: '0.75rem 1.25rem',
              borderRadius: '10px',
              marginBottom: '1.4rem',
              fontSize: '0.85rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: feedbackMsg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: feedbackMsg.type === 'success' ? '#10b981' : '#ef4444',
              border: `1px solid ${feedbackMsg.type === 'success' ? '#10b981' : '#ef4444'}`
            }}
          >
            {feedbackMsg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            {feedbackMsg.text}
          </div>
        )}

        {/* Plan Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.35rem' }}>
          {plans.map((plan) => {
            const isSaving = savingPlanKey === plan.planKey;
            const isAutoPay = plan.billingMode !== 'ONE_TIME';
            const isPrimaryOnboarding = plan.planKey === 'BUSINESS_ONBOARDING_AUTOPAY';

            return (
              <div
                key={plan.planKey}
                style={{
                  backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                  border: isPrimaryOnboarding ? '2px solid #10b981' : cardBorder,
                  borderRadius: '14px',
                  padding: '1.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  gap: '0.9rem'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 900,
                        padding: '0.18rem 0.55rem',
                        borderRadius: '7px',
                        backgroundColor: isAutoPay ? 'rgba(16,185,129,0.16)' : 'rgba(99,102,241,0.16)',
                        color: isAutoPay ? '#34d399' : '#818cf8'
                      }}
                    >
                      {isAutoPay ? '⚡ RAZORPAY AUTOPAY MANDATE' : 'ONE-TIME PAYMENT'}
                    </span>

                    {isAutoPay && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: plan.razorpayPlanId ? '#38bdf8' : textMuted }}>
                        {plan.razorpayPlanId ? `Synced: ${plan.razorpayPlanId.slice(0, 14)}…` : 'Auto-syncs to Razorpay'}
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <input
                    type="text"
                    value={plan.title}
                    onChange={(e) => handlePriceChange(plan.planKey, 'title', e.target.value)}
                    style={{
                      width: '100%',
                      fontSize: '1.02rem',
                      fontWeight: 800,
                      color: textMain,
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderBottom: `1px dashed ${isDark ? '#475569' : '#cbd5e1'}`,
                      padding: '0.2rem 0',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <textarea
                    value={plan.description || ''}
                    onChange={(e) => handlePriceChange(plan.planKey, 'description', e.target.value)}
                    placeholder="Plan description..."
                    rows={2}
                    style={{
                      width: '100%',
                      fontSize: '0.78rem',
                      color: textMuted,
                      backgroundColor: 'transparent',
                      border: 'none',
                      resize: 'none',
                      outline: 'none',
                      marginTop: '0.35rem',
                      boxSizing: 'border-box'
                    }}
                  />

                  {/* Dual Fee Controls: Day-1 Onboarding Fee + Monthly AutoPay Charge */}
                  <div style={{ display: 'grid', gridTemplateColumns: isAutoPay ? '1fr 1fr' : '1fr', gap: '0.6rem', marginTop: '0.75rem' }}>
                    <div style={{ backgroundColor: cardBg, border: cardBorder, padding: '0.6rem 0.75rem', borderRadius: '10px' }}>
                      <label style={{ fontSize: '0.67rem', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', display: 'block' }}>
                        {isAutoPay ? 'Day-1 Onboarding Fee' : 'One-Time Charge'}
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.2rem' }}>
                        <span style={{ fontWeight: 900, color: '#fbbf24' }}>₹</span>
                        <input
                          type="number"
                          min="0"
                          value={plan.onboardingFeeInr ?? 0}
                          onChange={(e) => handlePriceChange(plan.planKey, 'onboardingFeeInr', e.target.value)}
                          style={{
                            width: '100%',
                            fontSize: '1.15rem',
                            fontWeight: 900,
                            color: textMain,
                            backgroundColor: 'transparent',
                            border: 'none',
                            outline: 'none'
                          }}
                        />
                      </div>
                    </div>

                    {isAutoPay && (
                      <div style={{ backgroundColor: cardBg, border: cardBorder, padding: '0.6rem 0.75rem', borderRadius: '10px' }}>
                        <label style={{ fontSize: '0.67rem', fontWeight: 800, color: '#34d399', textTransform: 'uppercase', display: 'block' }}>
                          Monthly AutoPay
                        </label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.2rem' }}>
                          <span style={{ fontWeight: 900, color: '#34d399' }}>₹</span>
                          <input
                            type="number"
                            min="1"
                            value={plan.priceInr ?? 0}
                            onChange={(e) => handlePriceChange(plan.planKey, 'priceInr', e.target.value)}
                            style={{
                              width: '100%',
                              fontSize: '1.15rem',
                              fontWeight: 900,
                              color: textMain,
                              backgroundColor: 'transparent',
                              border: 'none',
                              outline: 'none'
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Billing Mode & First Monthly Deferral */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.6rem' }}>
                    <select
                      value={plan.billingMode || 'AUTOPAY_MONTHLY'}
                      onChange={(e) => handlePriceChange(plan.planKey, 'billingMode', e.target.value)}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        backgroundColor: cardBg,
                        color: textMain,
                        border: cardBorder,
                        borderRadius: '8px',
                        padding: '0.45rem 0.55rem',
                        outline: 'none'
                      }}
                    >
                      <option value="AUTOPAY_MONTHLY">AutoPay Mandate (Monthly)</option>
                      <option value="ONE_TIME">One-Time Payment Only</option>
                    </select>

                    {isAutoPay && (
                      <select
                        value={plan.deferFirstChargeMonths ?? 1}
                        onChange={(e) => handlePriceChange(plan.planKey, 'deferFirstChargeMonths', Number(e.target.value))}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          backgroundColor: cardBg,
                          color: textMain,
                          border: cardBorder,
                          borderRadius: '8px',
                          padding: '0.45rem 0.55rem',
                          outline: 'none'
                        }}
                      >
                        <option value={1}>Start Monthly After 1 Month</option>
                        <option value={0}>Charge Month 1 Today</option>
                        <option value={2}>Start Monthly After 2 Months</option>
                      </select>
                    )}
                  </div>

                  {/* Live Billing Schedule Preview */}
                  {isAutoPay && (
                    <div
                      style={{
                        marginTop: '0.65rem',
                        padding: '0.55rem 0.7rem',
                        borderRadius: '9px',
                        backgroundColor: 'rgba(16, 185, 129, 0.08)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        fontSize: '0.74rem',
                        color: '#34d399',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem'
                      }}
                    >
                      <Calendar size={13} style={{ flexShrink: 0 }} />
                      <span>
                        If onboarded today: <strong>₹{Number(plan.onboardingFeeInr || 0)}</strong> today →{' '}
                        <strong>₹{Number(plan.priceInr || 0)}/mo</strong> AutoPay starts{' '}
                        <strong>{formatNextMonthPreview(plan.deferFirstChargeMonths ?? 1)}</strong>
                      </span>
                    </div>
                  )}

                  {/* Features */}
                  <div style={{ marginTop: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: textMuted }}>
                        Included Features
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddFeature(plan.planKey)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#6366f1',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.2rem'
                        }}
                      >
                        <Plus size={12} /> Add
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      {(plan.features || []).map((feat, fIdx) => (
                        <div key={fIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <CheckCircle size={12} color="#10b981" />
                          <input
                            type="text"
                            value={feat}
                            onChange={(e) => handleFeatureChange(plan.planKey, fIdx, e.target.value)}
                            style={{
                              flex: 1,
                              fontSize: '0.78rem',
                              color: isDark ? '#e2e8f0' : '#334155',
                              backgroundColor: 'transparent',
                              border: 'none',
                              borderBottom: `1px dotted ${isDark ? '#334155' : '#cbd5e1'}`,
                              outline: 'none',
                              padding: '0.1rem 0'
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(plan.planKey, fIdx)}
                            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 0 }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSavePlan(plan)}
                  disabled={isSaving}
                  style={{
                    backgroundColor: isPrimaryOnboarding ? '#10b981' : '#6366f1',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '9px',
                    padding: '0.68rem 1rem',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.45rem'
                  }}
                >
                  <Save size={14} />
                  <span>{isSaving ? 'Saving...' : 'Save Pricing & Auto-Sync'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Razorpay AutoPay Revenue & Transactions Ledger */}
      <div
        style={{
          backgroundColor: cardBg,
          border: cardBorder,
          borderRadius: '16px',
          padding: '1.65rem',
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: textMain, margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Zap size={18} color="#fbbf24" /> Razorpay AutoPay Ledger & Recurring Revenue
            </h3>
            <p style={{ fontSize: '0.82rem', color: textMuted, margin: '0.2rem 0 0' }}>
              Real-time log of Day-1 onboarding fees, AutoPay mandates, and automatic monthly renewals.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchAdminLedger}
            style={{
              padding: '0.45rem 0.85rem',
              borderRadius: '8px',
              border: cardBorder,
              backgroundColor: isDark ? '#0f172a' : '#f1f5f9',
              color: textMain,
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <RefreshCw size={13} className={ledgerLoading ? 'animate-spin' : ''} /> Refresh Ledger
          </button>
        </div>

        {/* KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
          {[
            { label: 'Total Collected', value: `₹${Number(paymentSummary.totalCollectedInr || 0).toLocaleString('en-IN')}`, color: '#34d399' },
            { label: 'Active AutoPay Mandates', value: paymentSummary.activeMandatesCount || 0, color: '#38bdf8' },
            { label: 'Monthly Recurring (MRR)', value: `₹${Number(paymentSummary.mrrInr || 0).toLocaleString('en-IN')}/mo`, color: '#a78bfa' },
            { label: 'Halted / Past-Due', value: paymentSummary.haltedMandatesCount || 0, color: '#f87171' }
          ].map((k) => (
            <div key={k.label} style={{ backgroundColor: isDark ? '#0f172a' : '#f8fafc', border: cardBorder, borderRadius: '12px', padding: '0.9rem 1rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: textMuted }}>{k.label}</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: k.color, marginTop: '0.18rem' }}>{k.value}</div>
            </div>
          ))}
        </div>

        {transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: textMuted, fontSize: '0.86rem' }}>
            No Razorpay transactions recorded yet. Once a business activates AutoPay, invoices and recurring debits appear here automatically.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: textMuted, borderBottom: cardBorder }}>
                  <th style={{ padding: '0.65rem 0.5rem' }}>Invoice / Date</th>
                  <th style={{ padding: '0.65rem 0.5rem' }}>Business / Customer</th>
                  <th style={{ padding: '0.65rem 0.5rem' }}>Plan</th>
                  <th style={{ padding: '0.65rem 0.5rem' }}>Upfront / Monthly</th>
                  <th style={{ padding: '0.65rem 0.5rem' }}>Next AutoPay</th>
                  <th style={{ padding: '0.65rem 0.5rem' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: cardBorder }}>
                    <td style={{ padding: '0.7rem 0.5rem' }}>
                      <div style={{ fontWeight: 800, color: '#38bdf8' }}>{tx.invoiceNumber || 'Pending'}</div>
                      <div style={{ fontSize: '0.72rem', color: textMuted }}>{new Date(tx.createdAt).toLocaleDateString('en-IN')}</div>
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem' }}>
                      <div style={{ fontWeight: 700, color: textMain }}>{tx.customerName || '—'}</div>
                      <div style={{ fontSize: '0.72rem', color: textMuted }}>{tx.customerPhone || tx.customerEmail || ''}</div>
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem' }}>
                      <div style={{ fontWeight: 700, color: textMain }}>{tx.planTitle || tx.planKey}</div>
                      {tx.razorpaySubscriptionId && (
                        <div style={{ fontSize: '0.7rem', color: textMuted }}>{tx.razorpaySubscriptionId}</div>
                      )}
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem' }}>
                      <div style={{ fontWeight: 800, color: '#34d399' }}>Paid: ₹{tx.amountPaidInr || 0}</div>
                      {tx.monthlyAmountInr > 0 && (
                        <div style={{ fontSize: '0.72rem', color: textMuted }}>₹{tx.monthlyAmountInr}/mo AutoPay</div>
                      )}
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem', color: textMuted }}>
                      {tx.firstRecurringAt ? new Date(tx.firstRecurringAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td style={{ padding: '0.7rem 0.5rem' }}>
                      <span
                        style={{
                          padding: '0.18rem 0.55rem',
                          borderRadius: '8px',
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          backgroundColor: tx.status === 'PAID' || tx.status === 'MANUAL_OVERRIDE' ? 'rgba(16,185,129,0.16)' : tx.status === 'FAILED' ? 'rgba(239,68,68,0.16)' : 'rgba(245,158,11,0.16)',
                          color: tx.status === 'PAID' || tx.status === 'MANUAL_OVERRIDE' ? '#34d399' : tx.status === 'FAILED' ? '#f87171' : '#fbbf24'
                        }}
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Live Business Subscription Records */}
      <div
        style={{
          backgroundColor: cardBg,
          border: cardBorder,
          borderRadius: '16px',
          padding: '1.65rem',
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)'
        }}
      >
        <div style={{ marginBottom: '1.1rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: textMain, margin: 0 }}>
            Live Business Subscription Records ({subscriptions.length})
          </h3>
        </div>

        {subscriptions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: textMuted }}>
            No business subscriptions recorded yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  padding: '0.9rem 1.15rem',
                  backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                  border: cardBorder,
                  borderRadius: '12px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.92rem', color: textMain }}>
                      {sub.businessGroup?.name || 'Local Business'}
                    </strong>
                    {sub.autopayStatus && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: 'rgba(16,185,129,0.16)', color: '#34d399', padding: '0.15rem 0.5rem', borderRadius: '8px' }}>
                        AUTOPAY: {sub.autopayStatus}
                      </span>
                    )}
                    {sub.hasLiveTracking && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: 'rgba(14,165,233,0.16)', color: '#38bdf8', padding: '0.15rem 0.5rem', borderRadius: '8px' }}>
                        LIVE TRACKING
                      </span>
                    )}
                    {sub.hasAdvancedBuilder && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#6366f1', color: '#fff', padding: '0.15rem 0.5rem', borderRadius: '8px' }}>
                        PRO BUILDER
                      </span>
                    )}
                  </div>
                  <span style={{ color: textMuted, fontSize: '0.78rem', display: 'block', marginTop: '0.2rem' }}>
                    {sub.businessGroup?.email || 'No email'}
                    {sub.nextBillingAt ? ` • Next AutoPay: ${new Date(sub.nextBillingAt).toLocaleDateString('en-IN')}` : ''}
                  </span>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ color: sub.tier === 'FREE' ? '#94a3b8' : '#10b981', fontWeight: 800, fontSize: '0.84rem' }}>
                    {sub.tier} {sub.monthlyAmountInr > 0 ? `(₹${sub.monthlyAmountInr}/mo)` : ''}
                  </span>
                  <span style={{ color: textMuted, fontSize: '0.72rem', display: 'block', marginTop: '0.12rem' }}>
                    Status: {sub.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
