import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import {
  ShieldCheck,
  Check,
  CreditCard,
  Calendar,
  Zap,
  Upload,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ArrowLeft,
  Star,
  MapPin,
  Lock
} from 'lucide-react';
import { startRazorpayCheckout } from '../utils/razorpayCheckout';

const formatNextMonth = (deferMonths = 1) => {
  const d = new Date();
  const origDay = d.getDate();
  const res = new Date(d.getTime());
  res.setDate(1);
  res.setMonth(res.getMonth() + Number(deferMonths || 1));
  const maxDay = new Date(res.getFullYear(), res.getMonth() + 1, 0).getDate();
  res.setDate(Math.min(origDay, maxDay));
  return res.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function ClaimPayPage() {
  const { slug } = useParams();
  const location = useLocation();
  const rawQueryPlan = String(new URLSearchParams(location.search).get('plan') || '').trim().toUpperCase();
  const lockedPlanKey = ['PRO_STANDARD', 'PRO_LETSTRACK'].includes(rawQueryPlan) ? rawQueryPlan : null;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [business, setBusiness] = useState(null);
  const [plans, setPlans] = useState([]);

  const [selectedPlanKey, setSelectedPlanKey] = useState(lockedPlanKey || 'PRO_STANDARD');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [paidTx, setPaidTx] = useState(null);

  // Proof submission state (Step 2 after payment)
  const [docType, setDocType] = useState('GST');
  const [docNumber, setDocNumber] = useState('');
  const [docFile, setDocFile] = useState(null);
  const [submittingProof, setSubmittingProof] = useState(false);
  const [proofError, setProofError] = useState('');
  const [submittedForApproval, setSubmittedForApproval] = useState(false);

  useEffect(() => {
    if (lockedPlanKey) {
      setSelectedPlanKey(lockedPlanKey);
    }
    setLoading(true);
    const profileUrl = lockedPlanKey
      ? `/api/claims/profile/${encodeURIComponent(slug)}?plan=${encodeURIComponent(lockedPlanKey)}`
      : `/api/claims/profile/${encodeURIComponent(slug)}`;
    axios
      .get(profileUrl)
      .then((res) => {
        setBusiness(res.data?.business || null);
        setPlans(res.data?.plans || []);
        if (!lockedPlanKey && res.data?.business?.selectedPlanKey) {
          if (['PRO_STANDARD', 'PRO_LETSTRACK'].includes(res.data.business.selectedPlanKey)) {
            setSelectedPlanKey(res.data.business.selectedPlanKey);
          }
        }
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Could not load this business profile.');
      })
      .finally(() => setLoading(false));
  }, [slug, lockedPlanKey]);

  const visiblePlans = lockedPlanKey
    ? plans.filter((p) => p.planKey === lockedPlanKey)
    : plans;
  const isSinglePlan = visiblePlans.length === 1;
  const activePlan = visiblePlans.find((p) => p.planKey === selectedPlanKey) || visiblePlans[0];

  const handlePayAndClaim = async (e) => {
    e.preventDefault();
    if (!activePlan) {
      setPayError('Selected payment package is currently unavailable.');
      return;
    }
    if (!ownerName.trim() || !ownerPhone.trim() || !ownerEmail.trim()) {
      setPayError('Please enter your Name, 10-digit Mobile, and Email Address before paying.');
      return;
    }
    setPaying(true);
    setPayError('');
    try {
      const targetPlanKey = activePlan.planKey;
      const result = await startRazorpayCheckout({
        planKey: targetPlanKey,
        purpose: business?.isAllotted === false ? 'PROFILE_CLAIM' : 'BUSINESS_ONBOARDING',
        businessGroupId: business?.id,
        customerName: ownerName.trim(),
        customerEmail: ownerEmail.trim().toLowerCase(),
        customerPhone: ownerPhone.trim()
      });

      if (result.cancelled) {
        setPaying(false);
        return;
      }

      if (result.verified) {
        setPaidTx(result.transaction || { invoiceNumber: 'PAID', planKey: targetPlanKey });
      }
    } catch (err) {
      setPayError(err.message || 'Payment could not be completed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const handleProofSubmit = async (e) => {
    e.preventDefault();
    if (!docFile) {
      setProofError('Please upload a clear photo or PDF of your business proof (GST / Udyam / Labour License / Shop Photo).');
      return;
    }
    setSubmittingProof(true);
    setProofError('');
    try {
      const fd = new FormData();
      fd.append('businessGroupId', business.id);
      if (business.googlePlaceId) fd.append('googlePlaceId', business.googlePlaceId);
      fd.append('businessName', business.name);
      fd.append('applicantName', ownerName.trim());
      fd.append('applicantPhone', ownerPhone.trim());
      fd.append('applicantEmail', ownerEmail.trim().toLowerCase());
      fd.append('roleInBusiness', 'Owner / Authorized Representative');
      fd.append('documentType', docType);
      fd.append('documentNumber', docNumber.trim());
      fd.append('documentFile', docFile);

      await axios.post('/api/claims/submit', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSubmittedForApproval(true);
    } catch (err) {
      setProofError(err.response?.data?.error || 'Could not submit verification proof. Please try again.');
    } finally {
      setSubmittingProof(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'Inter, system-ui, sans-serif', padding: '1.25rem 1rem 3rem' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#2563eb', fontWeight: 800, textDecoration: 'none', fontSize: '0.86rem' }}>
            <ArrowLeft size={16} /> Back to ManaCity
          </Link>
          <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Lock size={13} /> Secured by Razorpay AutoPay
          </span>
        </div>

        {loading ? (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading business profile...
          </div>
        ) : error || !business ? (
          <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #fecaca', padding: '2.5rem', textAlign: 'center' }}>
            <AlertCircle size={36} color="#dc2626" style={{ margin: '0 auto 0.75rem' }} />
            <h1 style={{ fontSize: '1.25rem', fontWeight: 900, margin: '0 0 0.4rem' }}>Profile Not Found</h1>
            <p style={{ color: '#64748b', margin: 0 }}>{error}</p>
          </div>
        ) : (
          <>
            {/* Business Preview Banner */}
            <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)', color: '#ffffff', borderRadius: '20px', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flex: '1 1 320px' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '14px', backgroundColor: '#ffffff', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {business.logoUrl || business.coverImageUrl ? (
                    <img src={business.logoUrl || business.coverImageUrl} alt={business.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <ShieldCheck size={28} color="#2563eb" />
                  )}
                </div>
                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.68rem', fontWeight: 900, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <Zap size={12} fill="#fbbf24" /> CLAIM &amp; ACTIVATE YOUR MANACITY PROFILE
                  </div>
                  <h1 style={{ margin: '0.2rem 0 0.25rem', fontSize: '1.4rem', fontWeight: 900 }}>{business.name}</h1>
                  <div style={{ fontSize: '0.8rem', color: '#bfdbfe', display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <span>{business.category}</span>
                    <span>•</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><MapPin size={12} /> {business.city}</span>
                    <span>•</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: '#fde68a', fontWeight: 800 }}><Star size={12} fill="#fde68a" /> {business.rating || 4.9}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
                {business.heldLeadsCount > 0 && (
                  <span style={{ padding: '0.28rem 0.7rem', borderRadius: '999px', backgroundColor: 'rgba(251, 191, 36, 0.22)', border: '1px solid #fbbf24', color: '#fde68a', fontSize: '0.74rem', fontWeight: 800 }}>
                    🔥 {business.heldLeadsCount} Customer Enquiry Waiting
                  </span>
                )}
                <Link
                  to={`/site/${business.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: '0.45rem 0.85rem', borderRadius: '9px', backgroundColor: 'rgba(255,255,255,0.14)', color: '#ffffff', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  Preview Profile <ExternalLink size={13} />
                </Link>
              </div>
            </div>

            {submittedForApproval ? (
              <div style={{ backgroundColor: '#ffffff', borderRadius: '20px', border: '2px solid #10b981', padding: '2.25rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.85rem', alignItems: 'center' }}>
                <CheckCircle2 size={52} color="#10b981" />
                <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 900, color: '#0f172a' }}>
                  Payment &amp; Proof Submitted for Super Admin Approval!
                </h2>
                <p style={{ margin: 0, maxWidth: '560px', fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
                  Thank you, <strong>{ownerName}</strong>! Your Razorpay AutoPay mandate (<strong>{paidTx?.invoiceNumber || 'Verified'}</strong>) and verification proof for <strong>{business.name}</strong> have been received.
                  Our Super Admin team will review and take your profile <strong>LIVE</strong> shortly — all held enquiries will unlock automatically upon approval.
                </p>
                <Link to="/" style={{ marginTop: '0.5rem', padding: '0.75rem 1.4rem', borderRadius: '10px', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 800, textDecoration: 'none', fontSize: '0.88rem' }}>
                  Return to ManaCity
                </Link>
              </div>
            ) : paidTx ? (
              /* STEP 2: PROOF UPLOAD AFTER PAYMENT VERIFIED */
              <form onSubmit={handleProofSubmit} style={{ backgroundColor: '#ffffff', borderRadius: '20px', border: '2px solid #10b981', padding: '1.65rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ padding: '0.85rem 1rem', borderRadius: '12px', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '0.86rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={18} color="#059669" />
                  Payment Verified ({paidTx.invoiceNumber || 'Paid'})! Now upload 1 business proof so Super Admin can approve &amp; take your profile LIVE.
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.3rem' }}>Verification Document Type *</label>
                    <select value={docType} onChange={(e) => setDocType(e.target.value)} style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}>
                      <option value="GST">GST Registration Certificate</option>
                      <option value="UDYAM">Udyam / MSME Registration</option>
                      <option value="LABOUR_LICENSE">Labour License / Shop Act</option>
                      <option value="TRADE_LICENSE">Trade License</option>
                      <option value="OTHER">Shop Front Photo / Electricity Bill</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.3rem' }}>Document / Registration Number</label>
                    <input
                      type="text"
                      placeholder="Optional GST / Udyam number"
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.35rem' }}>Upload Proof File (Image / PDF) *</label>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1.1rem', borderRadius: '12px', border: '2px dashed #94a3b8', backgroundColor: '#f8fafc', cursor: 'pointer', fontWeight: 700, fontSize: '0.86rem', color: '#334155' }}>
                    <Upload size={18} color="#2563eb" />
                    {docFile ? `Selected: ${docFile.name}` : 'Click to choose GST / Udyam / License / Shop Photo'}
                    <input type="file" accept="image/*,.pdf" onChange={(e) => setDocFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                  </label>
                </div>

                {proofError && (
                  <div style={{ padding: '0.65rem 0.85rem', borderRadius: '9px', backgroundColor: '#fef2f2', color: '#dc2626', fontSize: '0.82rem', fontWeight: 700 }}>
                    {proofError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingProof}
                  style={{ padding: '0.9rem 1.25rem', borderRadius: '12px', border: 'none', backgroundColor: '#059669', color: '#ffffff', fontWeight: 900, fontSize: '0.94rem', cursor: submittingProof ? 'not-allowed' : 'pointer' }}
                >
                  {submittingProof ? 'Submitting for Approval...' : 'Submit Verification Proof for Super Admin Approval →'}
                </button>
              </form>
            ) : (
              /* STEP 1: PACKAGE SELECTOR (₹3,000 vs ₹6,000 + ₹499/mo AutoPay) & RAZORPAY CHECKOUT */
              <form onSubmit={handlePayAndClaim} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: isSinglePlan ? '1fr' : 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '1rem',
                    ...(isSinglePlan ? { maxWidth: '540px', width: '100%', margin: '0 auto' } : {})
                  }}
                >
                  {visiblePlans.map((plan) => {
                    const isSelected = isSinglePlan || selectedPlanKey === plan.planKey;
                    const isLetsTrack = plan.planKey === 'PRO_LETSTRACK';
                    const nextDate = formatNextMonth(plan.deferFirstChargeMonths ?? 1);

                    return (
                      <div
                        key={plan.planKey}
                        onClick={() => {
                          if (!lockedPlanKey) setSelectedPlanKey(plan.planKey);
                        }}
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: '18px',
                          border: isSelected ? '2.5px solid #2563eb' : '1px solid #e2e8f0',
                          padding: '1.35rem',
                          cursor: lockedPlanKey ? 'default' : 'pointer',
                          boxShadow: isSelected ? '0 12px 30px rgba(37, 99, 235, 0.14)' : '0 4px 12px rgba(15,23,42,0.04)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '0.85rem'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.7rem', fontWeight: 900, padding: '0.2rem 0.6rem', borderRadius: '8px', backgroundColor: isLetsTrack ? '#ecfdf5' : '#eff6ff', color: isLetsTrack ? '#047857' : '#1d4ed8' }}>
                              {isLetsTrack ? '⚡ INCLUDES LETSTRACK LIVE CHAT' : 'STANDARD PRO PACKAGE'}
                            </span>
                            {isSinglePlan ? (
                              <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <CheckCircle2 size={15} color="#2563eb" /> Selected Package
                              </span>
                            ) : (
                              <input type="radio" name="claimPlan" checked={isSelected} onChange={() => setSelectedPlanKey(plan.planKey)} style={{ width: '18px', height: '18px', accentColor: '#2563eb' }} />
                            )}
                          </div>

                          <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.18rem', fontWeight: 900, color: '#0f172a' }}>{plan.title}</h2>
                          <div style={{ padding: '0.75rem', borderRadius: '12px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', margin: '0.65rem 0' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748b' }}>One-Time Onboarding Today:</span>
                              <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a' }}>₹{Number(plan.onboardingFeeInr || 0).toLocaleString('en-IN')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '0.25rem' }}>
                              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748b' }}>Monthly AutoPay:</span>
                              <span style={{ fontSize: '0.96rem', fontWeight: 800, color: '#059669' }}>₹{Number(plan.priceInr || 499).toLocaleString('en-IN')}/month</span>
                            </div>
                            <div style={{ marginTop: '0.4rem', paddingTop: '0.4rem', borderTop: '1px dashed #cbd5e1', fontSize: '0.73rem', fontWeight: 700, color: '#2563eb', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                              <Calendar size={12} /> 1st monthly AutoPay starts on {nextDate}
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: '#334155' }}>
                            {(plan.features || []).map((f, i) => (
                              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem' }}>
                                <Check size={14} color="#10b981" style={{ marginTop: '2px', flexShrink: 0 }} />
                                <span>{f}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Owner Details & Checkout CTA */}
                <div style={{ backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 900, color: '#0f172a' }}>
                    Business Owner Details (For Dashboard Access &amp; Approval)
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>Your Full Name *</label>
                      <input type="text" required placeholder="Owner Name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>10-Digit Mobile / WhatsApp *</label>
                      <input type="tel" required placeholder="9876543210" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>Owner Email Address *</label>
                      <input type="email" required placeholder="owner@company.com" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: '9px', border: '1px solid #cbd5e1', fontSize: '0.86rem', boxSizing: 'border-box' }} />
                    </div>
                  </div>

                  {payError && (
                    <div style={{ padding: '0.65rem 0.85rem', borderRadius: '9px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '0.82rem', fontWeight: 700 }}>
                      {payError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={paying || !activePlan}
                    style={{
                      width: '100%',
                      padding: '0.95rem 1.25rem',
                      borderRadius: '12px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                      color: '#ffffff',
                      fontWeight: 900,
                      fontSize: '0.96rem',
                      cursor: paying ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      boxShadow: '0 10px 24px rgba(37, 99, 235, 0.3)'
                    }}
                  >
                    <CreditCard size={18} />
                    {paying
                      ? 'Opening Razorpay AutoPay...'
                      : `Pay ₹${Number(activePlan?.onboardingFeeInr || 3000).toLocaleString('en-IN')} Today & Setup ₹${Number(activePlan?.priceInr || 499)}/mo AutoPay →`}
                  </button>

                  <div style={{ textAlign: 'center', fontSize: '0.74rem', color: '#64748b' }}>
                    After payment, your claim goes to ManaCity Super Admin for quick verification before going live.
                  </div>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
