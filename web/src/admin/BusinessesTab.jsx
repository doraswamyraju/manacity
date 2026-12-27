import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Search,
  Trash2,
  Power,
  AlertTriangle,
  X,
  Plus,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Building2,
  MapPin,
  Star,
  Sparkles,
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  Wand2,
  Lock,
  RefreshCw,
  ClipboardCheck,
  Zap,
  CreditCard,
  Copy,
  Send
} from 'lucide-react';
import OnboardingWizard from '../pages/OnboardingWizard';

const TIRUPATI_LOCALITIES = [
  'KT Road / Central Tirupati',
  'Air Bypass Road',
  'Renigunta Road',
  'Tiruchanur / Padmavathi Puram',
  'SV University / Chandragiri Rd',
  'Balaji Colony / Bairagi Patteda',
  'Korlagunta / Leela Mahal',
  'Alipiri / Kapila Theertham',
  'MR Palli / Avilala',
  'RC Road / TUDA Plots',
  'Karakambadi / Mangalam',
  'Settipalli / Akkarampalle'
];

const DOC_TYPE_LABELS = {
  GST: 'GST Certificate',
  UDYAM: 'Udyam / MSME Registration',
  MSME: 'MSME / Udyam Certificate',
  LABOUR_LICENSE: 'Labour License / Shop Act',
  TRADE_LICENSE: 'Trade License',
  REGISTRATION_CERTIFICATE: 'Business Registration / Incorporation',
  OTHER: 'Other Business Proof'
};

function BusinessesTab({ businesses, setBusinesses, searchQuery, setSearchQuery, handleStatusChange, handleDeleteBusiness, users = [], theme }) {
  const isDark = theme === 'dark';
  const cardBg = isDark ? '#1e293b' : '#ffffff';
  const cardBorder = isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#0f172a' : '#f8fafc';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1';

  // Top-level sub-view: DIRECTORY or CLAIMS
  const [subView, setSubView] = useState('DIRECTORY');
  const [allotmentFilter, setAllotmentFilter] = useState('ALL'); // ALL, ALLOTTED, UNCLAIMED, CLAIM_PENDING

  // Live categories from DB for Add Business dropdown
  const [dbCategories, setDbCategories] = useState([]);

  // Pending Claims State
  const [claims, setClaims] = useState([]);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [claimStatusFilter, setClaimStatusFilter] = useState('PENDING');
  const [reviewingClaim, setReviewingClaim] = useState(null);
  const [reviewAssignEmail, setReviewAssignEmail] = useState('');
  const [reviewReleaseLeads, setReviewReleaseLeads] = useState(true);
  const [reviewRejectReason, setReviewRejectReason] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState({ type: '', text: '' });

  // 1. Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 2. Onboarding Wizard Modal State
  const [wizardBusinessId, setWizardBusinessId] = useState(null);

  // 2b. Quick Service Partner Configuration Modal State
  const [qsPartnerTarget, setQsPartnerTarget] = useState(null);

  // 2c. Completion Mode (With vs Without Payment) in Add Business Modal
  const [completionMode, setCompletionMode] = useState('WITHOUT_PAYMENT'); // WITHOUT_PAYMENT | WITH_PAYMENT
  const [newBizPlanKey, setNewBizPlanKey] = useState('PRO_STANDARD'); // PRO_STANDARD | PRO_LETSTRACK | FREE
  const [offlinePaymentNote, setOfflinePaymentNote] = useState('');

  // 2d. Shareable Payment Link Modal State
  const [payLinkTarget, setPayLinkTarget] = useState(null);
  const [payLinkPlanKey, setPayLinkPlanKey] = useState('PRO_STANDARD');
  const [payLinkLoading, setPayLinkLoading] = useState(false);
  const [payLinkData, setPayLinkData] = useState(null);

  // 2e. Super Admin Final Approval Modal State
  const [approvalTarget, setApprovalTarget] = useState(null);
  const [approvalPlanKey, setApprovalPlanKey] = useState('PRO_STANDARD');
  const [approvalOwnerEmail, setApprovalOwnerEmail] = useState('');
  const [approvalBusy, setApprovalBusy] = useState(false);

  // 2f. Direct Package Activation Modal State (₹3,000 Standard Pro / ₹6,000 Pro + LetsTrack / Free)
  const [packageTarget, setPackageTarget] = useState(null);
  const [packagePlanKey, setPackagePlanKey] = useState('PRO_STANDARD');
  const [packageLetsTrackEmail, setPackageLetsTrackEmail] = useState('');
  const [packageManualLetsTrackKey, setPackageManualLetsTrackKey] = useState('');
  const [packageReprovisionLt, setPackageReprovisionLt] = useState(false);
  const [packageNote, setPackageNote] = useState('');
  const [packageBusy, setPackageBusy] = useState(false);
  const [packageFeedback, setPackageFeedback] = useState({ type: '', text: '' });

  const openPackageModal = (bus) => {
    setPackageTarget(bus);
    const currentPkg =
      bus.effectivePackageKey === 'PRO_LETSTRACK' || bus.hasLetsTrackAddon
        ? 'PRO_LETSTRACK'
        : bus.effectivePackageKey === 'PRO_STANDARD' || bus.isProActive || bus.hasAdvancedBuilder
          ? 'PRO_STANDARD'
          : 'PRO_STANDARD';
    setPackagePlanKey(currentPkg);
    setPackageLetsTrackEmail(bus.email || (bus.owner?.role !== 'SUPER_ADMIN' ? bus.owner?.email : '') || '');
    setPackageManualLetsTrackKey('');
    setPackageReprovisionLt(false);
    setPackageNote('');
    setPackageFeedback({ type: '', text: '' });
  };

  const handleActivatePackage = async () => {
    if (!packageTarget) return;
    setPackageBusy(true);
    setPackageFeedback({ type: '', text: '' });
    try {
      const res = await axios.patch(`/api/admin/businesses/${packageTarget.id}/package`, {
        planKey: packagePlanKey,
        letsTrackAdminEmail: packageLetsTrackEmail.trim() || undefined,
        manualLetsTrackApiKey: packageManualLetsTrackKey.trim() || undefined,
        reprovisionLetsTrack: packageReprovisionLt,
        note: packageNote.trim() || undefined
      });

      const u = res.data?.business;
      if (setBusinesses && u) {
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === packageTarget.id
              ? {
                  ...b,
                  status: u.status,
                  approvalStatus: u.approvalStatus,
                  isAllotted: u.isAllotted,
                  claimStatus: u.claimStatus,
                  selectedPlanKey: u.selectedPlanKey,
                  effectivePackageKey: u.effectivePackageKey,
                  activePlanTier: u.activePlanTier,
                  isProActive: Boolean(u.isProActive),
                  hasAdvancedBuilder: Boolean(u.hasAdvancedBuilder),
                  hasLiveTracking: Boolean(u.hasLiveTracking),
                  hasLetsTrackAddon: Boolean(u.hasLetsTrackAddon),
                  hasLetsTrackKey: Boolean(u.hasLetsTrackKey),
                  letsTrackTenantId: u.letsTrackTenantId || null,
                  letsTrackActive: Boolean(u.letsTrackActive),
                  email: u.email || b.email
                }
              : b
          )
        );
        setPackageTarget((prev) =>
          prev
            ? {
                ...prev,
                email: u.email || prev.email,
                effectivePackageKey: u.effectivePackageKey,
                hasLetsTrackAddon: Boolean(u.hasLetsTrackAddon),
                hasLetsTrackKey: Boolean(u.hasLetsTrackKey),
                letsTrackTenantId: u.letsTrackTenantId || null,
                letsTrackActive: Boolean(u.letsTrackActive)
              }
            : null
        );
      }

      if (res.data?.letsTrackWarning) {
        setPackageFeedback({ type: 'warning', text: res.data.message || res.data.letsTrackWarning });
      } else {
        setPackageFeedback({ type: 'success', text: res.data?.message || 'Package updated successfully!' });
        setTimeout(() => {
          setPackageTarget(null);
        }, 900);
      }
    } catch (err) {
      const serverErr = err.response?.data?.error || 'Failed to update business package.';
      const serverDetails = err.response?.data?.details ? ` (${err.response.data.details})` : '';
      setPackageFeedback({
        type: 'error',
        text: `${serverErr}${serverDetails}`
      });
    } finally {
      setPackageBusy(false);
    }
  };

  const openPayLinkModal = (bus) => {
    setPayLinkTarget(bus);
    setPayLinkPlanKey(bus.selectedPlanKey === 'PRO_LETSTRACK' ? 'PRO_LETSTRACK' : 'PRO_STANDARD');
    setPayLinkData(null);
  };

  const handleGeneratePayLinks = async () => {
    if (!payLinkTarget) return;
    setPayLinkLoading(true);
    try {
      const res = await axios.post('/api/payments/admin/generate-link', {
        businessGroupId: payLinkTarget.id,
        planKey: payLinkPlanKey
      });
      setPayLinkData(res.data);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not generate payment links.');
    } finally {
      setPayLinkLoading(false);
    }
  };

  const openApprovalModal = (bus) => {
    setApprovalTarget(bus);
    setApprovalPlanKey(bus.selectedPlanKey === 'PRO_LETSTRACK' || bus.hasLetsTrackAddon ? 'PRO_LETSTRACK' : 'PRO_STANDARD');
    setApprovalOwnerEmail(bus.owner?.role !== 'SUPER_ADMIN' ? (bus.owner?.email || bus.email || '') : (bus.email || ''));
  };

  const handleApprovalAction = async (action) => {
    if (!approvalTarget) return;
    setApprovalBusy(true);
    try {
      const res = await axios.patch(`/api/admin/businesses/${approvalTarget.id}/approval`, {
        action,
        planKey: approvalPlanKey,
        assignOwnerEmail: approvalOwnerEmail.trim() || undefined,
        releaseHeldLeads: true
      });
      if (setBusinesses && res.data?.business) {
        const u = res.data.business;
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === approvalTarget.id
              ? {
                  ...b,
                  status: u.status,
                  approvalStatus: u.approvalStatus,
                  isAllotted: u.isAllotted,
                  claimStatus: u.claimStatus,
                  selectedPlanKey: u.selectedPlanKey,
                  paymentMode: u.paymentMode,
                  hasLetsTrackAddon: Boolean(u.hasLetsTrackAddon),
                  owner: u.owner || b.owner
                }
              : b
          )
        );
      }
      setApprovalTarget(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to process approval.');
    } finally {
      setApprovalBusy(false);
    }
  };
  const [qsEnabled, setQsEnabled] = useState(false);
  const [qsSelectedSlugs, setQsSelectedSlugs] = useState([]);
  const [qsResponseMins, setQsResponseMins] = useState('30');
  const [qsInspectionFee, setQsInspectionFee] = useState('199');
  const [qsAvailableToday, setQsAvailableToday] = useState(true);
  const [qsLocalities, setQsLocalities] = useState([]);
  const [qsSaving, setQsSaving] = useState(false);

  const openQsPartnerModal = (bus) => {
    setQsPartnerTarget(bus);
    setQsEnabled(Boolean(bus.isQuickServicePartner));
    setQsSelectedSlugs(Array.isArray(bus.quickServiceSlugs) ? bus.quickServiceSlugs : []);
    setQsResponseMins(String(bus.avgResponseMinutes || 30));
    setQsInspectionFee(bus.inspectionFeeInr !== null && bus.inspectionFeeInr !== undefined ? String(bus.inspectionFeeInr) : '199');
    setQsAvailableToday(bus.isAvailableToday !== false);
    setQsLocalities(Array.isArray(bus.serviceLocalities) ? bus.serviceLocalities : []);
  };

  const handleSaveQsPartner = async () => {
    if (!qsPartnerTarget) return;
    if (qsEnabled && qsSelectedSlugs.length === 0) {
      alert('Please select at least 1 Quick Service this partner handles.');
      return;
    }
    setQsSaving(true);
    try {
      const res = await axios.patch(`/api/admin/businesses/${qsPartnerTarget.id}/quick-service-partner`, {
        isQuickServicePartner: qsEnabled,
        quickServiceSlugs: qsEnabled ? qsSelectedSlugs : [],
        avgResponseMinutes: Number(qsResponseMins) || 30,
        inspectionFeeInr: qsInspectionFee === '' ? null : Number(qsInspectionFee),
        isAvailableToday: qsAvailableToday,
        serviceLocalities: qsLocalities
      });
      const updated = res.data?.business;
      if (setBusinesses && updated) {
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === qsPartnerTarget.id
              ? {
                  ...b,
                  isQuickServicePartner: Boolean(updated.isQuickServicePartner),
                  quickServiceSlugs: updated.quickServiceSlugs || [],
                  avgResponseMinutes: updated.avgResponseMinutes || 30,
                  inspectionFeeInr: updated.inspectionFeeInr ?? null,
                  isAvailableToday: updated.isAvailableToday !== false,
                  serviceLocalities: updated.serviceLocalities || []
                }
              : b
          )
        );
      }
      setQsPartnerTarget(null);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save Quick Service Partner settings.');
    } finally {
      setQsSaving(false);
    }
  };
  const [showWizardModal, setShowWizardModal] = useState(false);

  // 3. Add Business Modal State (From Scratch OR Google Places, Allotted OR Unallotted)
  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState('SCRATCH'); // 'SCRATCH' | 'GOOGLE_PLACES'
  const [allotNow, setAllotNow] = useState(false); // Default: Unallotted (holds leads until verified claim)

  const [placesQuery, setPlacesQuery] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [newBizName, setNewBizName] = useState('');
  const [newBizOwnerEmail, setNewBizOwnerEmail] = useState('');
  const [newBizCategory, setNewBizCategory] = useState('Corporate & Soft Skills Trainers');
  const [newBizCity, setNewBizCity] = useState('tirupati');
  const [newBizArea, setNewBizArea] = useState('');
  const [newBizPhone, setNewBizPhone] = useState('');
  const [newBizWhatsApp, setNewBizWhatsApp] = useState('');
  const [newBizEmail, setNewBizEmail] = useState('');
  const [newBizAddress, setNewBizAddress] = useState('');
  const [newBizWebsite, setNewBizWebsite] = useState('');
  const [newBizDescription, setNewBizDescription] = useState('');
  const [newBizLogoUrl, setNewBizLogoUrl] = useState('');
  const [newBizCoverUrl, setNewBizCoverUrl] = useState('');
  const [newBizPopular, setNewBizPopular] = useState(false);
  const [googlePlaceId, setGooglePlaceId] = useState('');
  const [googleRating, setGoogleRating] = useState('');
  const [googleReviewCount, setGoogleReviewCount] = useState('');
  const [googleMapsLink, setGoogleMapsLink] = useState('');

  const [isCreating, setIsCreating] = useState(false);
  const [addMessage, setAddMessage] = useState({ type: '', text: '' });

  // 4. Reassign / Allot Owner Modal State
  const [reassignTarget, setReassignTarget] = useState(null);
  const [targetOwnerEmail, setTargetOwnerEmail] = useState('');
  const [releaseLeadsOnReassign, setReleaseLeadsOnReassign] = useState(true);
  const [isReassigning, setIsReassigning] = useState(false);
  const [reassignMessage, setReassignMessage] = useState({ type: '', text: '' });

  // Load DB categories + Claim Requests on mount
  useEffect(() => {
    axios
      .get('/api/admin/categories')
      .then((res) => {
        const list = res.data?.categories || [];
        setDbCategories(list);
        if (list.length > 0 && !newBizCategory) {
          setNewBizCategory(list[0].name);
        }
      })
      .catch(() => {});

    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    setClaimsLoading(true);
    try {
      const res = await axios.get('/api/claims/admin/list');
      setClaims(res.data?.claims || []);
    } catch (err) {
      console.error('Fetch claims error:', err);
    } finally {
      setClaimsLoading(false);
    }
  };

  const pendingClaimsCount = claims.filter((c) => c.status === 'PENDING').length;

  const filteredBusinesses = businesses.filter((b) => {
    const q = (searchQuery || '').toLowerCase();
    const matchesSearch =
      !q ||
      b.name?.toLowerCase().includes(q) ||
      b.category?.toLowerCase().includes(q) ||
      b.owner?.email?.toLowerCase().includes(q) ||
      b.owner?.name?.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (allotmentFilter === 'ALLOTTED') return b.isAllotted !== false;
    if (allotmentFilter === 'UNCLAIMED') return b.isAllotted === false && b.claimStatus !== 'CLAIM_PENDING';
    if (allotmentFilter === 'CLAIM_PENDING') return b.claimStatus === 'CLAIM_PENDING';
    return true;
  });

  const filteredClaims = claims.filter((c) => claimStatusFilter === 'ALL' || c.status === claimStatusFilter);

  // Google Places Autocomplete Effect
  useEffect(() => {
    if (addMode !== 'GOOGLE_PLACES' || !placesQuery.trim() || placesQuery.length < 2) {
      setPredictions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingPlaces(true);
      try {
        const response = await axios.get(`/api/phase1/google-places/autocomplete?input=${encodeURIComponent(placesQuery)}`);
        setPredictions(response.data.predictions || []);
        setShowDropdown(true);
      } catch (err) {
        console.warn('Google Places autocomplete warning:', err);
      } finally {
        setIsSearchingPlaces(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [placesQuery, addMode]);

  const resetAddForm = () => {
    setPlacesQuery('');
    setPredictions([]);
    setShowDropdown(false);
    setNewBizName('');
    setNewBizOwnerEmail('');
    setNewBizCategory(dbCategories[0]?.name || 'Corporate & Soft Skills Trainers');
    setNewBizCity('tirupati');
    setNewBizArea('');
    setNewBizPhone('');
    setNewBizWhatsApp('');
    setNewBizEmail('');
    setNewBizAddress('');
    setNewBizWebsite('');
    setNewBizDescription('');
    setNewBizLogoUrl('');
    setNewBizCoverUrl('');
    setNewBizPopular(false);
    setGooglePlaceId('');
    setGoogleRating('');
    setGoogleReviewCount('');
    setGoogleMapsLink('');
    setAllotNow(false);
    setAddMessage({ type: '', text: '' });
  };

  const openAddModal = (mode = 'SCRATCH') => {
    resetAddForm();
    setAddMode(mode);
    setShowAddModal(true);
  };

  const handleToggleBuilderAccess = async (bus) => {
    const newAccess = !bus.hasAdvancedBuilder;
    try {
      await axios.patch('/api/admin/businesses/' + bus.id + '/builder-access', {
        hasAdvancedBuilder: newAccess,
        plan: newAccess ? 'LIFETIME' : null
      });
      if (setBusinesses) {
        setBusinesses((prev) => prev.map((b) => (b.id === bus.id ? { ...b, hasAdvancedBuilder: newAccess } : b)));
      }
    } catch (err) {
      alert('Failed to update builder access: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleToggleLiveTracking = async (bus) => {
    const nextTracking = !bus.hasLiveTracking;
    try {
      await axios.patch(`/api/admin/businesses/${bus.id}/live-tracking-access`, {
        hasLiveTracking: nextTracking,
        plan: nextTracking ? 'ANNUAL' : null
      });
      if (setBusinesses) {
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === bus.id
              ? { ...b, hasLiveTracking: nextTracking, liveTrackingPlan: nextTracking ? 'ANNUAL' : null }
              : b
          )
        );
      }
    } catch (err) {
      alert('Failed to update Live Tracking add-on: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleTogglePopular = async (bus) => {
    const nextPopular = !bus.isPopular;
    try {
      await axios.patch(`/api/admin/businesses/${bus.id}/popular`, { isPopular: nextPopular });
      if (setBusinesses) {
        setBusinesses((prev) => prev.map((b) => (b.id === bus.id ? { ...b, isPopular: nextPopular } : b)));
      }
    } catch (err) {
      alert('Failed to update popular status');
    }
  };

  const handleSelectPrediction = async (prediction) => {
    setShowDropdown(false);
    setPlacesQuery(prediction.name);
    setNewBizName(prediction.name);
    setIsImporting(true);
    setAddMessage({ type: '', text: '' });

    try {
      const response = await axios.post('/api/phase1/google-places/import', {
        placeId: prediction.placeId,
        businessName: prediction.name
      });

      const payload = response.data?.data || {};
      const imported = payload.importedPlace || payload;
      setNewBizName(imported.name || prediction.name);
      setNewBizAddress(imported.address || prediction.description || '');
      setNewBizPhone(imported.phone || '');
      setNewBizWhatsApp(imported.phone || '');
      setNewBizWebsite(imported.website || '');
      setGooglePlaceId(prediction.placeId);
      setGoogleMapsLink(imported.googleMapsLink || '');
      if (imported.rating) setGoogleRating(String(imported.rating));
      if (imported.reviewCount) setGoogleReviewCount(String(imported.reviewCount));
      if (imported.category) setNewBizCategory(imported.category);

      if (imported.address) {
        const addrLower = imported.address.toLowerCase();
        if (addrLower.includes('hyderabad')) setNewBizCity('hyderabad');
        else if (addrLower.includes('vijayawada')) setNewBizCity('vijayawada');
        else if (addrLower.includes('visakhapatnam') || addrLower.includes('vizag')) setNewBizCity('visakhapatnam');
        else if (addrLower.includes('chennai')) setNewBizCity('chennai');
        else if (addrLower.includes('bangalore')) setNewBizCity('bangalore');
        else setNewBizCity('tirupati');
      }

      setAddMessage({ type: 'success', text: `Fetched Google Places details for "${prediction.name}". Review & save below.` });
    } catch (err) {
      console.warn('Google Places import details error:', err);
      setAddMessage({ type: 'error', text: 'Could not auto-fetch full Google Places details; you can fill fields manually.' });
    } finally {
      setIsImporting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await handleDeleteBusiness(deleteTarget.id, deleteTarget.name);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleCreateBusiness = async (e) => {
    e.preventDefault();
    if (!newBizName.trim()) return;
    if (allotNow && !newBizOwnerEmail.trim()) {
      setAddMessage({ type: 'error', text: 'Please enter the client email address to allot now, or switch to Unallotted.' });
      return;
    }

    setIsCreating(true);
    setAddMessage({ type: '', text: '' });

    try {
      const response = await axios.post('/api/admin/businesses', {
        name: newBizName,
        ownerEmail: completionMode === 'WITHOUT_PAYMENT' && allotNow ? newBizOwnerEmail : '',
        allotNow: completionMode === 'WITHOUT_PAYMENT' ? allotNow : false,
        completionMode,
        selectedPlanKey: newBizPlanKey,
        offlinePaymentNote: completionMode === 'WITHOUT_PAYMENT' ? offlinePaymentNote : '',
        sourceType: addMode,
        category: newBizCategory,
        city: newBizCity,
        areaLocality: newBizArea,
        phone: newBizPhone,
        whatsAppNumber: newBizWhatsApp || newBizPhone,
        email: newBizEmail,
        address: newBizAddress,
        website: newBizWebsite,
        description: newBizDescription,
        logoUrl: newBizLogoUrl,
        coverImageUrl: newBizCoverUrl,
        isPopular: newBizPopular,
        googlePlaceId: addMode === 'GOOGLE_PLACES' ? googlePlaceId : '',
        googleRating: addMode === 'GOOGLE_PLACES' ? googleRating : '',
        googleReviewCount: addMode === 'GOOGLE_PLACES' ? googleReviewCount : '',
        googleMapsLink: addMode === 'GOOGLE_PLACES' ? googleMapsLink : ''
      });

      const createdBiz = response.data.business;
      if (setBusinesses && createdBiz) {
        setBusinesses((prev) => [createdBiz, ...prev]);
      }
      setAddMessage({ type: 'success', text: response.data?.message || `Business "${newBizName}" created!` });

      setTimeout(() => {
        setShowAddModal(false);
        resetAddForm();
      }, 1100);
    } catch (err) {
      setAddMessage({ type: 'error', text: err.response?.data?.error || 'Failed to create business profile.' });
    } finally {
      setIsCreating(false);
    }
  };

  const handleReassignOwner = async (e) => {
    e.preventDefault();
    if (!reassignTarget || !targetOwnerEmail.trim()) return;

    setIsReassigning(true);
    setReassignMessage({ type: '', text: '' });

    try {
      const response = await axios.patch(`/api/admin/businesses/${reassignTarget.id}/reassign`, {
        targetUserEmail: targetOwnerEmail,
        createIfNotExists: true,
        releaseHeldLeads: releaseLeadsOnReassign
      });

      const updatedBiz = response.data.business;
      if (setBusinesses && updatedBiz) {
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === reassignTarget.id
              ? {
                  ...b,
                  ...updatedBiz,
                  isAllotted: true,
                  claimStatus: 'CLAIMED',
                  heldLeadsCount: releaseLeadsOnReassign ? 0 : b.heldLeadsCount
                }
              : b
          )
        );
      }
      setReassignMessage({ type: 'success', text: `Allotted & assigned to ${updatedBiz?.owner?.email || targetOwnerEmail}!` });

      setTimeout(() => {
        setReassignTarget(null);
        setTargetOwnerEmail('');
        setReassignMessage({ type: '', text: '' });
      }, 1300);
    } catch (err) {
      setReassignMessage({ type: 'error', text: err.response?.data?.error || 'Failed to assign business owner.' });
    } finally {
      setIsReassigning(false);
    }
  };

  const openClaimReview = (claim) => {
    setReviewingClaim(claim);
    setReviewAssignEmail(claim.applicantEmail || '');
    setReviewReleaseLeads(true);
    setReviewRejectReason('');
    setReviewFeedback({ type: '', text: '' });
  };

  const handleVerifyClaim = async (action) => {
    if (!reviewingClaim) return;
    if (action === 'APPROVE' && !reviewAssignEmail.trim() && !reviewingClaim.applicantUserId) {
      setReviewFeedback({ type: 'error', text: 'Please enter a client email address to assign this business profile.' });
      return;
    }

    setReviewSubmitting(true);
    setReviewFeedback({ type: '', text: '' });
    try {
      const res = await axios.post(`/api/claims/admin/verify/${reviewingClaim.id}`, {
        action,
        assignUserEmail: reviewAssignEmail.trim(),
        releaseHeldLeads: reviewReleaseLeads,
        rejectionReason: reviewRejectReason.trim() || undefined
      });

      setReviewFeedback({ type: 'success', text: res.data?.message || `Claim ${action.toLowerCase()}d.` });
      await fetchClaims();

      // Update business in parent list if returned
      if (res.data?.business && setBusinesses) {
        const updated = res.data.business;
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === updated.id
              ? {
                  ...b,
                  ownerId: updated.ownerId,
                  owner: updated.owner,
                  isAllotted: true,
                  claimStatus: 'CLAIMED',
                  heldLeadsCount: reviewReleaseLeads ? 0 : b.heldLeadsCount
                }
              : b
          )
        );
      } else if (action === 'REJECT' && reviewingClaim.businessGroupId && setBusinesses) {
        setBusinesses((prev) =>
          prev.map((b) =>
            b.id === reviewingClaim.businessGroupId && b.isAllotted === false
              ? { ...b, claimStatus: 'UNCLAIMED' }
              : b
          )
        );
      }

      setTimeout(() => {
        setReviewingClaim(null);
      }, 1100);
    } catch (err) {
      setReviewFeedback({ type: 'error', text: err.response?.data?.error || 'Failed to process claim verification.' });
    } finally {
      setReviewSubmitting(false);
    }
  };

  const fieldInputStyle = {
    width: '100%',
    padding: '0.62rem 0.8rem',
    backgroundColor: inputBg,
    border: inputBorder,
    borderRadius: '8px',
    color: textMain,
    outline: 'none',
    fontSize: '0.85rem',
    boxSizing: 'border-box'
  };

  const fieldLabelStyle = {
    fontSize: '0.76rem',
    fontWeight: 700,
    color: textMuted,
    display: 'block',
    marginBottom: '0.28rem'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* 1. Full-Screen Onboarding Wizard Overlay Modal */}
      {showWizardModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            backdropFilter: 'blur(8px)',
            zIndex: 10000,
            overflowY: 'auto',
            padding: '1rem'
          }}
        >
          <div style={{ maxWidth: '1050px', margin: '0 auto', position: 'relative' }}>
            <button
              onClick={() => setShowWizardModal(false)}
              style={{
                position: 'fixed',
                top: '1.25rem',
                right: '1.25rem',
                zIndex: 10005,
                padding: '0.6rem 1rem',
                borderRadius: '10px',
                backgroundColor: '#ef4444',
                color: '#fff',
                border: 'none',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <X size={16} /> Close Wizard
            </button>
            <OnboardingWizard
              adminMode={true}
              targetBusinessId={wizardBusinessId}
              onCompleteOnboarding={() => {
                setShowWizardModal(false);
                window.location.reload();
              }}
              onCancel={() => setShowWizardModal(false)}
            />
          </div>
        </div>
      )}

      {/* 2. Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <div
            style={{
              backgroundColor: cardBg,
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '18px',
              padding: '1.75rem',
              maxWidth: '430px',
              width: '90%',
              color: textMain
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.85rem' }}>
              <AlertTriangle size={24} color="#ef4444" />
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900 }}>Delete Business Permanently?</h3>
            </div>
            <p style={{ fontSize: '0.88rem', color: textMuted, marginBottom: '1.35rem', lineHeight: 1.5 }}>
              Are you sure you want to delete <strong style={{ color: textMain }}>"{deleteTarget.name}"</strong>? This removes its directory listing, locations, leads, and website configuration.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                  border: 'none',
                  color: textMain,
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                style={{
                  padding: '0.55rem 1.25rem',
                  borderRadius: '8px',
                  backgroundColor: '#ef4444',
                  border: 'none',
                  color: '#fff',
                  cursor: 'pointer',
                  fontWeight: 700
                }}
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Add Business Modal: From Scratch OR Google Places + Allotted/Unallotted Toggle */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: cardBg,
              border: isDark ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid #cbd5e1',
              borderRadius: '20px',
              padding: '1.5rem',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
              color: textMain
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Building2 size={22} color="#38bdf8" />
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                    Add New Business Profile
                  </h3>
                  <div style={{ fontSize: '0.75rem', color: textMuted }}>
                    Create from scratch or import via Google Places — keep unallotted or assign immediately.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ backgroundColor: 'transparent', border: 'none', color: textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Mode Switcher: From Scratch vs Google Places */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '1.1rem', padding: '0.3rem', borderRadius: '12px', backgroundColor: inputBg, border: inputBorder }}>
              <button
                type="button"
                onClick={() => setAddMode('SCRATCH')}
                style={{
                  padding: '0.55rem 0.75rem',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: addMode === 'SCRATCH' ? '#2563eb' : 'transparent',
                  color: addMode === 'SCRATCH' ? '#fff' : textMuted,
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <Plus size={15} /> Add From Scratch
              </button>
              <button
                type="button"
                onClick={() => setAddMode('GOOGLE_PLACES')}
                style={{
                  padding: '0.55rem 0.75rem',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: addMode === 'GOOGLE_PLACES' ? '#2563eb' : 'transparent',
                  color: addMode === 'GOOGLE_PLACES' ? '#fff' : textMuted,
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem'
                }}
              >
                <Sparkles size={15} /> Import via Google Places
              </button>
            </div>

            {addMessage.text && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                  backgroundColor: addMessage.type === 'success' ? 'rgba(52, 211, 153, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: addMessage.type === 'success' ? '#34d399' : '#fca5a5',
                  border: addMessage.type === 'success' ? '1px solid #34d399' : '1px solid #ef4444'
                }}
              >
                {addMessage.text}
              </div>
            )}

            {/* Google Places Autocomplete Box (only in GOOGLE_PLACES mode) */}
            {addMode === 'GOOGLE_PLACES' && (
              <div style={{ position: 'relative', marginBottom: '1.15rem' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 800, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem' }}>
                  <Sparkles size={14} color="#38bdf8" /> Search Business on Google Places
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    backgroundColor: inputBg,
                    border: '1px solid #38bdf8',
                    borderRadius: '10px',
                    padding: '0.6rem 0.85rem'
                  }}
                >
                  <Search size={17} color="#38bdf8" />
                  <input
                    type="text"
                    placeholder="Type business name (e.g. Rajugari Ventures, Soft Skills Academy Tirupati)..."
                    value={placesQuery}
                    onChange={(e) => {
                      setPlacesQuery(e.target.value);
                      setNewBizName(e.target.value);
                    }}
                    style={{
                      width: '100%',
                      backgroundColor: 'transparent',
                      border: 'none',
                      color: textMain,
                      outline: 'none',
                      fontSize: '0.88rem'
                    }}
                  />
                  {isSearchingPlaces && <span style={{ fontSize: '0.74rem', color: '#38bdf8' }}>Searching...</span>}
                </div>

                {showDropdown && predictions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      marginTop: '4px',
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      border: isDark ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid #cbd5e1',
                      borderRadius: '12px',
                      maxHeight: '220px',
                      overflowY: 'auto',
                      zIndex: 1000,
                      boxShadow: '0 10px 25px rgba(0,0,0,0.45)'
                    }}
                  >
                    {predictions.map((pred) => (
                      <div
                        key={pred.placeId}
                        onClick={() => handleSelectPrediction(pred)}
                        style={{
                          padding: '0.7rem 0.95rem',
                          borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: textMain, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <MapPin size={14} color="#38bdf8" /> {pred.name}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: textMuted, marginTop: '0.15rem', paddingLeft: '1.2rem' }}>
                          {pred.description}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {isImporting && (
                  <div style={{ marginTop: '0.6rem', padding: '0.6rem', backgroundColor: 'rgba(56, 189, 248, 0.1)', borderRadius: '8px', color: '#38bdf8', fontSize: '0.8rem', textAlign: 'center' }}>
                    Fetching Google Maps rating, reviews, phone, and address...
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleCreateBusiness} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* Super Admin Completion Mode: Complete WITHOUT Payment vs Complete WITH Payment Mode */}
              <div
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: '12px',
                  backgroundColor: completionMode === 'WITH_PAYMENT' ? 'rgba(56, 189, 248, 0.1)' : 'rgba(16, 185, 129, 0.08)',
                  border: completionMode === 'WITH_PAYMENT' ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid rgba(16, 185, 129, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem'
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 900, color: completionMode === 'WITH_PAYMENT' ? '#38bdf8' : '#34d399', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CreditCard size={15} />
                  Completion Mode (Works for Scratch &amp; Google Places)
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                  <button
                    type="button"
                    onClick={() => setCompletionMode('WITHOUT_PAYMENT')}
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: '9px',
                      border: completionMode === 'WITHOUT_PAYMENT' ? '2px solid #10b981' : inputBorder,
                      backgroundColor: completionMode === 'WITHOUT_PAYMENT' ? 'rgba(16,185,129,0.16)' : inputBg,
                      color: completionMode === 'WITHOUT_PAYMENT' ? '#34d399' : textMuted,
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    ✓ Complete WITHOUT Payment
                    <div style={{ fontSize: '0.68rem', fontWeight: 600, opacity: 0.85, marginTop: '0.15rem' }}>
                      Direct Live / Offline Paid / Comp
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCompletionMode('WITH_PAYMENT');
                      setAllotNow(false);
                    }}
                    style={{
                      padding: '0.55rem 0.7rem',
                      borderRadius: '9px',
                      border: completionMode === 'WITH_PAYMENT' ? '2px solid #38bdf8' : inputBorder,
                      backgroundColor: completionMode === 'WITH_PAYMENT' ? 'rgba(56,189,248,0.16)' : inputBg,
                      color: completionMode === 'WITH_PAYMENT' ? '#38bdf8' : textMuted,
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    ⚡ Complete WITH Payment Mode
                    <div style={{ fontSize: '0.68rem', fontWeight: 600, opacity: 0.85, marginTop: '0.15rem' }}>
                      Send Razorpay AutoPay Link → Approve
                    </div>
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: completionMode === 'WITHOUT_PAYMENT' ? '1fr 1fr' : '1fr', gap: '0.65rem' }}>
                  <div>
                    <label style={fieldLabelStyle}>Target Package</label>
                    <select value={newBizPlanKey} onChange={(e) => setNewBizPlanKey(e.target.value)} style={fieldInputStyle}>
                      <option value="PRO_STANDARD">Package 1: Standard Pro (₹3,000 + ₹499/mo — No LetsTrack)</option>
                      <option value="PRO_LETSTRACK">Package 2: Pro + LetsTrack (₹6,000 + ₹499/mo — With LetsTrack)</option>
                      {completionMode === 'WITHOUT_PAYMENT' && <option value="FREE">Free Basic Profile (No Call / No Chat)</option>}
                    </select>
                  </div>

                  {completionMode === 'WITHOUT_PAYMENT' && (
                    <div>
                      <label style={fieldLabelStyle}>Offline / Bypass Note (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. Paid via Cash / Direct UPI / VIP"
                        value={offlinePaymentNote}
                        onChange={(e) => setOfflinePaymentNote(e.target.value)}
                        style={fieldInputStyle}
                      />
                    </div>
                  )}
                </div>

                {completionMode === 'WITHOUT_PAYMENT' && (
                  <>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', paddingTop: '0.2rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input type="radio" name="allotMode" checked={!allotNow} onChange={() => setAllotNow(false)} />
                        Keep Unallotted (Unclaimed Preview)
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                        <input type="radio" name="allotMode" checked={allotNow} onChange={() => setAllotNow(true)} />
                        Allot to Client Now
                      </label>
                    </div>
                    {allotNow && (
                      <div>
                        <label style={fieldLabelStyle}>Client Owner Email *</label>
                        <input
                          type="email"
                          required={allotNow}
                          placeholder="owner@business.com (auto-creates account if new)"
                          value={newBizOwnerEmail}
                          onChange={(e) => setNewBizOwnerEmail(e.target.value)}
                          style={fieldInputStyle}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={fieldLabelStyle}>Business Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Soft Skills Academy"
                    value={newBizName}
                    onChange={(e) => setNewBizName(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Category *</label>
                  <select
                    value={newBizCategory}
                    onChange={(e) => setNewBizCategory(e.target.value)}
                    style={fieldInputStyle}
                  >
                    {dbCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    {!dbCategories.some((c) => c.name === newBizCategory) && newBizCategory && (
                      <option value={newBizCategory}>{newBizCategory}</option>
                    )}
                    <option value="General Business">General Business</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={fieldLabelStyle}>City</label>
                  <select value={newBizCity} onChange={(e) => setNewBizCity(e.target.value)} style={fieldInputStyle}>
                    <option value="tirupati">Tirupati</option>
                    <option value="hyderabad">Hyderabad</option>
                    <option value="vijayawada">Vijayawada</option>
                    <option value="visakhapatnam">Visakhapatnam</option>
                    <option value="chennai">Chennai</option>
                    <option value="bangalore">Bangalore</option>
                  </select>
                </div>
                <div>
                  <label style={fieldLabelStyle}>Area / Locality</label>
                  <input
                    type="text"
                    placeholder="e.g. Korlagunta, Renigunta Rd"
                    value={newBizArea}
                    onChange={(e) => setNewBizArea(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={newBizPhone}
                    onChange={(e) => setNewBizPhone(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={fieldLabelStyle}>WhatsApp Number</label>
                  <input
                    type="text"
                    placeholder="Same as phone if blank"
                    value={newBizWhatsApp}
                    onChange={(e) => setNewBizWhatsApp(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Business Email</label>
                  <input
                    type="email"
                    placeholder="info@company.com"
                    value={newBizEmail}
                    onChange={(e) => setNewBizEmail(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={fieldLabelStyle}>Full Address</label>
                  <input
                    type="text"
                    placeholder="Street, Landmark, Tirupati"
                    value={newBizAddress}
                    onChange={(e) => setNewBizAddress(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Website URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="https://example.com"
                    value={newBizWebsite}
                    onChange={(e) => setNewBizWebsite(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={fieldLabelStyle}>Business Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief overview of services, experience, and specialization..."
                  value={newBizDescription}
                  onChange={(e) => setNewBizDescription(e.target.value)}
                  style={{ ...fieldInputStyle, resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={fieldLabelStyle}>Logo URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={newBizLogoUrl}
                    onChange={(e) => setNewBizLogoUrl(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
                <div>
                  <label style={fieldLabelStyle}>Cover Image URL (Optional)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={newBizCoverUrl}
                    onChange={(e) => setNewBizCoverUrl(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={newBizPopular}
                  onChange={(e) => setNewBizPopular(e.target.checked)}
                />
                Feature in Homepage "Popular Businesses" Auto-Scrolling Row
              </label>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{
                    padding: '0.6rem 1.1rem',
                    borderRadius: '8px',
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                    border: 'none',
                    color: textMain,
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  style={{
                    padding: '0.6rem 1.4rem',
                    borderRadius: '8px',
                    backgroundColor: '#2563eb',
                    border: 'none',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: 800,
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)'
                  }}
                >
                  {isCreating
                    ? 'Saving...'
                    : allotNow
                    ? 'Create & Allot Business'
                    : 'Create Unclaimed Business'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Reassign / Allot Business Owner Modal */}
      {reassignTarget && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <div
            style={{
              backgroundColor: cardBg,
              border: isDark ? '1px solid rgba(168, 85, 247, 0.4)' : '1px solid #cbd5e1',
              borderRadius: '20px',
              padding: '1.75rem',
              maxWidth: '470px',
              width: '90%',
              boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
              color: textMain
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <UserPlus size={22} color="#a855f7" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 900, margin: 0 }}>
                  {reassignTarget.isAllotted === false ? 'Allot Business to Client' : 'Reassign Business Ownership'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReassignTarget(null)}
                style={{ backgroundColor: 'transparent', border: 'none', color: textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: '0.86rem', color: textMuted, marginBottom: '1rem' }}>
              Assigning profile: <strong style={{ color: '#38bdf8' }}>"{reassignTarget.name}"</strong>
              {reassignTarget.heldLeadsCount > 0 && (
                <span style={{ display: 'block', marginTop: '0.35rem', color: '#fbbf24', fontWeight: 700 }}>
                  • {reassignTarget.heldLeadsCount} held lead(s) waiting on this profile.
                </span>
              )}
            </p>

            {reassignMessage.text && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                  backgroundColor: reassignMessage.type === 'success' ? 'rgba(52, 211, 153, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: reassignMessage.type === 'success' ? '#34d399' : '#fca5a5',
                  border: reassignMessage.type === 'success' ? '1px solid #34d399' : '1px solid #ef4444'
                }}
              >
                {reassignMessage.text}
              </div>
            )}

            <form onSubmit={handleReassignOwner} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={fieldLabelStyle}>Client Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="client@business.com (auto-creates user if new)"
                  value={targetOwnerEmail}
                  onChange={(e) => setTargetOwnerEmail(e.target.value)}
                  style={fieldInputStyle}
                />
              </div>

              {users.length > 0 && (
                <div>
                  <label style={fieldLabelStyle}>Or pick from registered users:</label>
                  <select onChange={(e) => setTargetOwnerEmail(e.target.value)} style={fieldInputStyle}>
                    <option value="">-- Select Registered User --</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.email}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={releaseLeadsOnReassign}
                  onChange={(e) => setReleaseLeadsOnReassign(e.target.checked)}
                />
                Release held leads to this client upon allotment
              </label>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setReassignTarget(null)}
                  style={{
                    padding: '0.6rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                    border: 'none',
                    color: textMain,
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReassigning}
                  style={{
                    padding: '0.6rem 1.4rem',
                    borderRadius: '8px',
                    backgroundColor: '#7c3aed',
                    border: 'none',
                    color: '#fff',
                    cursor: 'pointer',
                    fontWeight: 800
                  }}
                >
                  {isReassigning ? 'Assigning...' : 'Allot & Assign Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Claim Verification Review Modal (GST / Udyam / Labour License) */}
      {reviewingClaim && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: cardBg,
              border: cardBorder,
              borderRadius: '20px',
              padding: '1.65rem',
              maxWidth: '580px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              color: textMain
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <ClipboardCheck size={22} color="#34d399" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900 }}>
                  Review Business Ownership Claim
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewingClaim(null)}
                style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {reviewFeedback.text && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.84rem',
                  backgroundColor: reviewFeedback.type === 'success' ? 'rgba(52, 211, 153, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: reviewFeedback.type === 'success' ? '#34d399' : '#fca5a5',
                  border: reviewFeedback.type === 'success' ? '1px solid #34d399' : '1px solid #ef4444'
                }}
              >
                {reviewFeedback.text}
              </div>
            )}

            <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: inputBg, border: inputBorder, marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.84rem' }}>
              <div><strong>Business:</strong> {reviewingClaim.businessName}</div>
              <div><strong>Applicant:</strong> {reviewingClaim.applicantName} ({reviewingClaim.roleInBusiness || 'Owner'})</div>
              <div><strong>Contact:</strong> {reviewingClaim.applicantPhone} {reviewingClaim.applicantEmail ? `• ${reviewingClaim.applicantEmail}` : ''}</div>
              <div>
                <strong>Document Proof:</strong>{' '}
                <span style={{ color: '#818cf8', fontWeight: 700 }}>
                  {DOC_TYPE_LABELS[reviewingClaim.documentType] || reviewingClaim.documentType}
                </span>
                {reviewingClaim.documentNumber && ` — Reg #: ${reviewingClaim.documentNumber}`}
              </div>
              {reviewingClaim.heldLeadsCount > 0 && (
                <div style={{ color: '#fbbf24', fontWeight: 700 }}>
                  Held Leads Waiting: {reviewingClaim.heldLeadsCount}
                </div>
              )}
              {reviewingClaim.documentUrl && (
                <div style={{ marginTop: '0.35rem' }}>
                  <a
                    href={reviewingClaim.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.45rem 0.85rem',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(56, 189, 248, 0.15)',
                      border: '1px solid rgba(56, 189, 248, 0.4)',
                      color: '#38bdf8',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      textDecoration: 'none'
                    }}
                  >
                    <FileText size={14} /> Open Uploaded Proof Document <ExternalLink size={13} />
                  </a>
                </div>
              )}
            </div>

            {reviewingClaim.status === 'PENDING' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={fieldLabelStyle}>Assign Profile to Client Email (for Approval) *</label>
                  <input
                    type="email"
                    placeholder="client@business.com (auto-creates BUSINESS_OWNER account if new)"
                    value={reviewAssignEmail}
                    onChange={(e) => setReviewAssignEmail(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={reviewReleaseLeads}
                    onChange={(e) => setReviewReleaseLeads(e.target.checked)}
                  />
                  Release held leads ({reviewingClaim.heldLeadsCount || 0}) to client upon approval
                </label>

                <div>
                  <label style={fieldLabelStyle}>Rejection Reason (only if rejecting)</label>
                  <input
                    type="text"
                    placeholder="e.g. GST document name does not match business name"
                    value={reviewRejectReason}
                    onChange={(e) => setReviewRejectReason(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.4rem' }}>
                  <button
                    type="button"
                    disabled={reviewSubmitting}
                    onClick={() => handleVerifyClaim('REJECT')}
                    style={{
                      padding: '0.6rem 1.15rem',
                      borderRadius: '9px',
                      backgroundColor: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      color: '#f87171',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <XCircle size={15} /> Reject Claim
                  </button>
                  <button
                    type="button"
                    disabled={reviewSubmitting}
                    onClick={() => handleVerifyClaim('APPROVE')}
                    style={{
                      padding: '0.6rem 1.35rem',
                      borderRadius: '9px',
                      backgroundColor: '#10b981',
                      border: 'none',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem'
                    }}
                  >
                    <CheckCircle2 size={15} /> Approve &amp; Assign Business
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '0.84rem', color: textMuted }}>
                Status: <strong style={{ color: reviewingClaim.status === 'APPROVED' ? '#34d399' : '#f87171' }}>{reviewingClaim.status}</strong>
                {reviewingClaim.rejectionReason && ` — ${reviewingClaim.rejectionReason}`}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-Navigation Bar: Business Directory vs Claim Verification Queue */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setSubView('DIRECTORY')}
            style={{
              padding: '0.55rem 1.05rem',
              borderRadius: '10px',
              border: subView === 'DIRECTORY' ? '1px solid #6366f1' : cardBorder,
              backgroundColor: subView === 'DIRECTORY' ? 'rgba(99, 102, 241, 0.16)' : cardBg,
              color: subView === 'DIRECTORY' ? '#818cf8' : textMuted,
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem'
            }}
          >
            <Building2 size={15} /> All Businesses ({businesses.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('CLAIMS');
              fetchClaims();
            }}
            style={{
              padding: '0.55rem 1.05rem',
              borderRadius: '10px',
              border: subView === 'CLAIMS' ? '1px solid #f59e0b' : cardBorder,
              backgroundColor: subView === 'CLAIMS' ? 'rgba(245, 158, 11, 0.16)' : cardBg,
              color: subView === 'CLAIMS' ? '#fbbf24' : textMuted,
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem'
            }}
          >
            <ShieldAlert size={15} /> Claim Verification Queue
            {pendingClaimsCount > 0 && (
              <span style={{ backgroundColor: '#ef4444', color: '#fff', fontSize: '0.7rem', fontWeight: 900, padding: '0.08rem 0.45rem', borderRadius: '10px' }}>
                {pendingClaimsCount}
              </span>
            )}
          </button>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => openAddModal('SCRATCH')}
            style={{
              padding: '0.58rem 1.05rem',
              backgroundColor: '#10b981',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.83rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Plus size={16} /> Add From Scratch
          </button>

          <button
            type="button"
            onClick={() => openAddModal('GOOGLE_PLACES')}
            style={{
              padding: '0.58rem 1.05rem',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.83rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Sparkles size={15} /> Import via Google Places
          </button>

          <button
            type="button"
            onClick={() => {
              setWizardBusinessId('NEW');
              setShowWizardModal(true);
            }}
            style={{
              padding: '0.58rem 1rem',
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.83rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            <Wand2 size={15} /> Wizard
          </button>
        </div>
      </div>

      {/* VIEW A: BUSINESS DIRECTORY */}
      {subView === 'DIRECTORY' && (
        <>
          {/* Search + Allotment Filter Bar */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div
              style={{
                flex: '1 1 260px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                backgroundColor: cardBg,
                padding: '0.6rem 0.95rem',
                borderRadius: '12px',
                border: cardBorder
              }}
            >
              <Search size={17} color={textMuted} />
              <input
                type="text"
                placeholder="Search business name, category, or client email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: textMain,
                  outline: 'none',
                  fontSize: '0.88rem'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: `All (${businesses.length})` },
                { id: 'ALLOTTED', label: `Allotted (${businesses.filter((b) => b.isAllotted !== false).length})` },
                { id: 'UNCLAIMED', label: `Unclaimed (${businesses.filter((b) => b.isAllotted === false && b.claimStatus !== 'CLAIM_PENDING').length})` },
                { id: 'CLAIM_PENDING', label: `Claim Pending (${businesses.filter((b) => b.claimStatus === 'CLAIM_PENDING').length})` }
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setAllotmentFilter(pill.id)}
                  style={{
                    padding: '0.45rem 0.8rem',
                    borderRadius: '9px',
                    border: allotmentFilter === pill.id ? '1px solid #38bdf8' : cardBorder,
                    backgroundColor: allotmentFilter === pill.id ? 'rgba(56, 189, 248, 0.14)' : cardBg,
                    color: allotmentFilter === pill.id ? '#38bdf8' : textMuted,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Businesses Table */}
          <div
            style={{
              backgroundColor: cardBg,
              border: cardBorder,
              borderRadius: '14px',
              overflowX: 'auto'
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr
                  style={{
                    borderBottom: cardBorder,
                    color: textMuted,
                    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.5)' : '#f8fafc'
                  }}
                >
                  <th style={{ padding: '0.85rem 1rem' }}>Business & Category</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Allotment / Client</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Hero Popular</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Live Tracking</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Package &amp; LetsTrack</th>
                  <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                  <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBusinesses.map((bus) => {
                  const currentStatus = bus.status || 'LIVE';
                  const isAllotted = bus.isAllotted !== false;
                  const claimStatus = bus.claimStatus || (isAllotted ? 'CLAIMED' : 'UNCLAIMED');

                  return (
                    <tr key={bus.id} style={{ borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <strong style={{ color: textMain, display: 'block' }}>{bus.name}</strong>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                          <span style={{ color: '#818cf8', fontSize: '0.74rem', fontWeight: 700 }}>
                            {bus.category || 'General Business'}
                          </span>
                          <span style={{ color: textMuted, fontSize: '0.7rem' }}>
                            • {bus.sourceType === 'SCRATCH' ? 'Manual' : bus.sourceType === 'GOOGLE_PLACES' ? 'Google Places' : 'Organic'}
                          </span>
                          <button
                            type="button"
                            onClick={() => openQsPartnerModal(bus)}
                            style={{
                              padding: '0.14rem 0.5rem',
                              borderRadius: '7px',
                              border: bus.isQuickServicePartner ? '1px solid rgba(251, 191, 36, 0.55)' : inputBorder,
                              backgroundColor: bus.isQuickServicePartner ? 'rgba(251, 191, 36, 0.16)' : 'transparent',
                              color: bus.isQuickServicePartner ? '#fbbf24' : textMuted,
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.22rem'
                            }}
                            title="Configure as Instant Quick Service Partner"
                          >
                            <Zap size={10} fill={bus.isQuickServicePartner ? '#fbbf24' : 'none'} />
                            {bus.isQuickServicePartner
                              ? `QS Partner (${(bus.quickServiceSlugs || []).length})`
                              : '+ QS Partner'}
                          </button>
                        </div>
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        {isAllotted ? (
                          <div>
                            <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.12rem 0.45rem', borderRadius: '6px', backgroundColor: 'rgba(16, 185, 129, 0.16)', color: '#34d399', display: 'inline-block', marginBottom: '0.2rem' }}>
                              ✓ Allotted
                            </span>
                            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: textMain }}>{bus.owner?.name || 'Client'}</div>
                            <div style={{ color: isDark ? '#38bdf8' : '#2563eb', fontSize: '0.75rem' }}>{bus.owner?.email || 'N/A'}</div>
                          </div>
                        ) : (
                          <div>
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 800,
                                padding: '0.14rem 0.5rem',
                                borderRadius: '6px',
                                backgroundColor: claimStatus === 'CLAIM_PENDING' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(245, 158, 11, 0.18)',
                                color: claimStatus === 'CLAIM_PENDING' ? '#38bdf8' : '#fbbf24',
                                display: 'inline-block'
                              }}
                            >
                              {claimStatus === 'CLAIM_PENDING' ? '⏳ Claim Under Review' : '🔒 Unclaimed (Leads Held)'}
                            </span>
                            {bus.heldLeadsCount > 0 && (
                              <div style={{ fontSize: '0.73rem', color: '#fbbf24', fontWeight: 700, marginTop: '0.25rem' }}>
                                {bus.heldLeadsCount} lead(s) held in ManaCity
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        <button
                          type="button"
                          onClick={() => handleTogglePopular(bus)}
                          style={{
                            padding: '0.25rem 0.6rem',
                            borderRadius: '10px',
                            border: bus.isPopular ? '1px solid rgba(245,158,11,0.5)' : inputBorder,
                            backgroundColor: bus.isPopular ? 'rgba(245, 158, 11, 0.16)' : 'transparent',
                            color: bus.isPopular ? '#fbbf24' : textMuted,
                            fontSize: '0.73rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                        >
                          <Star size={12} fill={bus.isPopular ? '#fbbf24' : 'none'} />
                          {bus.isPopular ? 'Popular' : 'Pin'}
                        </button>
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        <button
                          type="button"
                          onClick={() => handleToggleLiveTracking(bus)}
                          title={bus.hasLiveTracking ? 'Revoke Live Tracking Add-on' : 'Enable Live Tracking Add-on for Quick Services'}
                          style={{
                            padding: '0.25rem 0.6rem',
                            borderRadius: '10px',
                            border: bus.hasLiveTracking ? '1px solid rgba(16, 185, 129, 0.5)' : inputBorder,
                            backgroundColor: bus.hasLiveTracking ? 'rgba(16, 185, 129, 0.16)' : 'transparent',
                            color: bus.hasLiveTracking ? '#34d399' : textMuted,
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.28rem',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <MapPin size={12} />
                          {bus.hasLiveTracking ? '● Live Active' : 'Enable Add-on'}
                        </button>
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        {(() => {
                          const pkg =
                            bus.effectivePackageKey ||
                            (bus.hasLetsTrackAddon ? 'PRO_LETSTRACK' : (bus.isProActive || bus.hasAdvancedBuilder) ? 'PRO_STANDARD' : 'FREE');
                          const isLt = pkg === 'PRO_LETSTRACK';
                          const isStd = pkg === 'PRO_STANDARD';
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem', alignItems: 'flex-start' }}>
                              <button
                                type="button"
                                onClick={() => openPackageModal(bus)}
                                title="Activate or change ₹3,000 / ₹6,000 package & LetsTrack"
                                style={{
                                  padding: '0.28rem 0.62rem',
                                  borderRadius: '9px',
                                  fontSize: '0.72rem',
                                  fontWeight: 800,
                                  border: isLt
                                    ? '1px solid rgba(16, 185, 129, 0.5)'
                                    : isStd
                                      ? '1px solid rgba(99, 102, 241, 0.45)'
                                      : '1px dashed rgba(245, 158, 11, 0.55)',
                                  cursor: 'pointer',
                                  backgroundColor: isLt
                                    ? 'rgba(16, 185, 129, 0.16)'
                                    : isStd
                                      ? 'rgba(99, 102, 241, 0.16)'
                                      : 'rgba(245, 158, 11, 0.12)',
                                  color: isLt ? '#34d399' : isStd ? '#818cf8' : '#fbbf24',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {isLt ? '✨ ₹6,000 + LetsTrack' : isStd ? '⚡ ₹3,000 Standard Pro' : '+ Activate Package'}
                              </button>
                              {isLt && (
                                <span
                                  style={{
                                    fontSize: '0.67rem',
                                    fontWeight: 800,
                                    color: bus.letsTrackActive ? '#10b981' : '#f59e0b',
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  {bus.letsTrackActive ? '● LetsTrack Live' : '⚠ LetsTrack Not Linked'}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td style={{ padding: '0.85rem 1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              padding: '0.2rem 0.55rem',
                              borderRadius: '6px',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              backgroundColor:
                                currentStatus === 'PENDING_APPROVAL' || bus.approvalStatus === 'PENDING_APPROVAL'
                                  ? 'rgba(245, 158, 11, 0.2)'
                                  : currentStatus === 'LIVE'
                                    ? 'rgba(16, 185, 129, 0.2)'
                                    : 'rgba(239, 68, 68, 0.2)',
                              color:
                                currentStatus === 'PENDING_APPROVAL' || bus.approvalStatus === 'PENDING_APPROVAL'
                                  ? '#fbbf24'
                                  : currentStatus === 'LIVE'
                                    ? '#34d399'
                                    : '#ef4444',
                              whiteSpace: 'nowrap'
                            }}
                          >
                            {currentStatus === 'PENDING_APPROVAL' || bus.approvalStatus === 'PENDING_APPROVAL'
                              ? '⏳ PENDING APPROVAL'
                              : `● ${currentStatus}`}
                          </span>
                          {bus.latestPayment && (
                            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: bus.latestPayment.status === 'PAID' ? '#34d399' : '#38bdf8' }}>
                              {bus.latestPayment.status === 'PAID'
                                ? `✓ PAID ₹${Number(bus.latestPayment.amountPaidInr || 0).toLocaleString('en-IN')}`
                                : bus.latestPayment.status}
                              {bus.selectedPlanKey === 'PRO_LETSTRACK' ? ' (+LetsTrack)' : ''}
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                          {(currentStatus === 'PENDING_APPROVAL' || bus.approvalStatus === 'PENDING_APPROVAL' || bus.paymentMode === 'PAID_PENDING_APPROVAL') && (
                            <button
                              type="button"
                              onClick={() => openApprovalModal(bus)}
                              style={{
                                padding: '0.34rem 0.65rem',
                                backgroundColor: '#10b981',
                                border: 'none',
                                color: '#ffffff',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '0.74rem',
                                fontWeight: 900,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem'
                              }}
                            >
                              <CheckCircle2 size={12} /> Approve &amp; Go Live
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openPayLinkModal(bus)}
                            title="Generate Branded Pay/Claim Link & Direct Razorpay AutoPay Link"
                            style={{
                              padding: '0.32rem 0.6rem',
                              backgroundColor: 'rgba(245, 158, 11, 0.16)',
                              border: '1px solid rgba(245, 158, 11, 0.45)',
                              color: '#fbbf24',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.73rem',
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.28rem'
                            }}
                          >
                            <CreditCard size={12} /> Pay Link
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setReassignTarget(bus);
                              setTargetOwnerEmail(isAllotted ? (bus.owner?.email || '') : '');
                            }}
                            style={{
                              padding: '0.32rem 0.6rem',
                              backgroundColor: isAllotted ? 'rgba(56, 189, 248, 0.14)' : 'rgba(16, 185, 129, 0.16)',
                              border: isAllotted ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(16, 185, 129, 0.45)',
                              color: isAllotted ? '#38bdf8' : '#34d399',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem'
                            }}
                          >
                            <UserPlus size={12} /> {isAllotted ? 'Reassign' : 'Allot Client'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setWizardBusinessId(bus.id);
                              setShowWizardModal(true);
                            }}
                            style={{
                              padding: '0.32rem 0.6rem',
                              backgroundColor: 'rgba(124, 58, 237, 0.14)',
                              border: '1px solid rgba(124, 58, 237, 0.35)',
                              color: '#c084fc',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem'
                            }}
                          >
                            <Wand2 size={12} /> Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStatusChange(bus.id, currentStatus === 'DISABLED' ? 'LIVE' : 'DISABLED')}
                            style={{
                              padding: '0.32rem 0.55rem',
                              backgroundColor: currentStatus === 'DISABLED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                              border: currentStatus === 'DISABLED' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
                              color: currentStatus === 'DISABLED' ? '#34d399' : '#fbbf24',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            <Power size={12} /> {currentStatus === 'DISABLED' ? 'Live' : 'Pause'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: bus.id, name: bus.name })}
                            style={{
                              padding: '0.32rem 0.5rem',
                              backgroundColor: 'rgba(239, 68, 68, 0.15)',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              color: '#f87171',
                              borderRadius: '6px',
                              cursor: 'pointer'
                            }}
                            title="Delete Business"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* VIEW B: CLAIM VERIFICATION QUEUE */}
      {subView === 'CLAIMS' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              {['PENDING', 'APPROVED', 'REJECTED', 'ALL'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setClaimStatusFilter(st)}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '9px',
                    border: claimStatusFilter === st ? '1px solid #6366f1' : cardBorder,
                    backgroundColor: claimStatusFilter === st ? 'rgba(99,102,241,0.16)' : cardBg,
                    color: claimStatusFilter === st ? '#818cf8' : textMuted,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {st} ({st === 'ALL' ? claims.length : claims.filter((c) => c.status === st).length})
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={fetchClaims}
              style={{
                padding: '0.45rem 0.85rem',
                borderRadius: '9px',
                border: cardBorder,
                backgroundColor: cardBg,
                color: textMain,
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
            >
              <RefreshCw size={13} /> Refresh Queue
            </button>
          </div>

          {claimsLoading ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', color: textMuted }}>Loading claim requests...</div>
          ) : filteredClaims.length === 0 ? (
            <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '14px', padding: '2.5rem', textAlign: 'center', color: textMuted }}>
              No claim requests in <strong>{claimStatusFilter}</strong> status.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1rem' }}>
              {filteredClaims.map((claim) => (
                <div
                  key={claim.id}
                  style={{
                    backgroundColor: cardBg,
                    border: claim.status === 'PENDING' ? '1px solid rgba(245, 158, 11, 0.4)' : cardBorder,
                    borderRadius: '14px',
                    padding: '1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.85rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '1rem', color: textMain }}>{claim.businessName}</div>
                        <div style={{ fontSize: '0.74rem', color: textMuted }}>
                          Submitted {new Date(claim.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          padding: '0.18rem 0.55rem',
                          borderRadius: '8px',
                          backgroundColor:
                            claim.status === 'APPROVED'
                              ? 'rgba(16,185,129,0.16)'
                              : claim.status === 'REJECTED'
                              ? 'rgba(239,68,68,0.16)'
                              : 'rgba(245,158,11,0.16)',
                          color:
                            claim.status === 'APPROVED'
                              ? '#34d399'
                              : claim.status === 'REJECTED'
                              ? '#f87171'
                              : '#fbbf24'
                        }}
                      >
                        {claim.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.82rem', color: textMuted, display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                      <div><strong style={{ color: textMain }}>Applicant:</strong> {claim.applicantName} ({claim.roleInBusiness || 'Owner'})</div>
                      <div><strong style={{ color: textMain }}>Phone:</strong> {claim.applicantPhone}</div>
                      {claim.applicantEmail && <div><strong style={{ color: textMain }}>Email:</strong> {claim.applicantEmail}</div>}
                      <div>
                        <strong style={{ color: textMain }}>Proof:</strong>{' '}
                        <span style={{ color: '#818cf8', fontWeight: 700 }}>{DOC_TYPE_LABELS[claim.documentType] || claim.documentType}</span>
                        {claim.documentNumber ? ` (${claim.documentNumber})` : ''}
                      </div>
                      {claim.heldLeadsCount > 0 && (
                        <div style={{ color: '#fbbf24', fontWeight: 700 }}>
                          {claim.heldLeadsCount} held lead(s) awaiting assignment
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '0.75rem', borderTop: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9' }}>
                    {claim.documentUrl ? (
                      <a
                        href={claim.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#38bdf8',
                          textDecoration: 'none'
                        }}
                      >
                        <FileText size={14} /> View Document <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: textMuted }}>No file</span>
                    )}

                    <button
                      type="button"
                      onClick={() => openClaimReview(claim)}
                      style={{
                        padding: '0.45rem 0.9rem',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: claim.status === 'PENDING' ? '#10b981' : '#334155',
                        color: '#fff',
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      {claim.status === 'PENDING' ? 'Review & Assign' : 'View Details'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Service Partner Assignment Modal */}
      {qsPartnerTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: cardBg,
              border: cardBorder,
              borderRadius: '18px',
              width: '100%',
              maxWidth: '620px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '1.5rem',
              color: textMain,
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Zap size={18} color="#fbbf24" fill="#fbbf24" /> Quick Service Partner Setup
                </h3>
                <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: '0.2rem' }}>
                  {qsPartnerTarget.name} — separate vetted doorstep pros from regular directory companies.
                </div>
              </div>
              <button type="button" onClick={() => setQsPartnerTarget(null)} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: '12px',
                backgroundColor: qsEnabled ? 'rgba(251, 191, 36, 0.14)' : inputBg,
                border: qsEnabled ? '1px solid rgba(251, 191, 36, 0.5)' : inputBorder,
                cursor: 'pointer'
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', color: textMain }}>
                  Approve as Instant Doorstep Quick Service Partner
                </div>
                <div style={{ fontSize: '0.74rem', color: textMuted }}>
                  Only approved Quick Service Partners appear on dedicated Quick Service landing pages.
                </div>
              </div>
              <input
                type="checkbox"
                checked={qsEnabled}
                onChange={(e) => setQsEnabled(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#f59e0b' }}
              />
            </label>

            {qsEnabled && (
              <>
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 800, color: textMain, display: 'block', marginBottom: '0.45rem' }}>
                    Select Quick Services Handled ({qsSelectedSlugs.length} selected)
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {dbCategories
                      .filter((c) => c.displaySection === 'QUICK_SERVICE')
                      .map((qc) => {
                        const checked = qsSelectedSlugs.includes(qc.slug);
                        return (
                          <button
                            key={qc.slug}
                            type="button"
                            onClick={() =>
                              setQsSelectedSlugs((prev) =>
                                prev.includes(qc.slug) ? prev.filter((s) => s !== qc.slug) : [...prev, qc.slug]
                              )
                            }
                            style={{
                              padding: '0.38rem 0.72rem',
                              borderRadius: '999px',
                              border: checked ? '1px solid #f59e0b' : inputBorder,
                              backgroundColor: checked ? 'rgba(245, 158, 11, 0.2)' : inputBg,
                              color: checked ? '#fbbf24' : textMuted,
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {checked ? '✓ ' : '+ '}{qc.shortName || qc.name}
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: textMuted, display: 'block', marginBottom: '0.25rem' }}>Arrival SLA (mins)</label>
                    <select
                      value={qsResponseMins}
                      onChange={(e) => setQsResponseMins(e.target.value)}
                      style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.82rem' }}
                    >
                      <option value="15">15 mins</option>
                      <option value="30">30 mins</option>
                      <option value="45">45 mins</option>
                      <option value="60">60 mins</option>
                      <option value="120">Same Day (2 hrs)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: 700, color: textMuted, display: 'block', marginBottom: '0.25rem' }}>Visit / Inspection ₹</label>
                    <input
                      type="number"
                      min="0"
                      value={qsInspectionFee}
                      onChange={(e) => setQsInspectionFee(e.target.value)}
                      placeholder="199 (0 = Free)"
                      style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, color: textMain, fontSize: '0.82rem', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.52rem', borderRadius: '8px', backgroundColor: inputBg, border: inputBorder, fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                      <input type="checkbox" checked={qsAvailableToday} onChange={(e) => setQsAvailableToday(e.target.checked)} />
                      Available Today
                    </label>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 800, color: textMain, display: 'block', marginBottom: '0.4rem' }}>
                    Tirupati Service Localities Covered ({qsLocalities.length === 0 ? 'All Tirupati' : `${qsLocalities.length} areas`})
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {TIRUPATI_LOCALITIES.map((loc) => {
                      const active = qsLocalities.includes(loc);
                      return (
                        <button
                          key={loc}
                          type="button"
                          onClick={() =>
                            setQsLocalities((prev) =>
                              prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
                            )
                          }
                          style={{
                            padding: '0.3rem 0.6rem',
                            borderRadius: '8px',
                            border: active ? '1px solid #38bdf8' : inputBorder,
                            backgroundColor: active ? 'rgba(56, 189, 248, 0.16)' : inputBg,
                            color: active ? '#38bdf8' : textMuted,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {active ? '✓ ' : ''}{loc}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.5rem', borderTop: cardBorder }}>
              <button
                type="button"
                onClick={() => setQsPartnerTarget(null)}
                style={{ padding: '0.58rem 1rem', borderRadius: '9px', border: inputBorder, backgroundColor: 'transparent', color: textMain, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={qsSaving}
                onClick={handleSaveQsPartner}
                style={{ padding: '0.58rem 1.25rem', borderRadius: '9px', border: 'none', backgroundColor: '#f59e0b', color: '#0f172a', fontWeight: 900, fontSize: '0.84rem', cursor: qsSaving ? 'not-allowed' : 'pointer' }}
              >
                {qsSaving ? 'Saving...' : 'Save Quick Service Partner'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Shareable Payment & Claim Link Generator Modal */}
      {payLinkTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}>
          <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '18px', width: '100%', maxWidth: '560px', padding: '1.5rem', color: textMain, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <CreditCard size={18} color="#fbbf24" /> Share AutoPay Subscription Link
                </h3>
                <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: '0.18rem' }}>{payLinkTarget.name}</div>
              </div>
              <button type="button" onClick={() => setPayLinkTarget(null)} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div>
              <label style={fieldLabelStyle}>Select Package for This Client</label>
              <select
                value={payLinkPlanKey}
                onChange={(e) => {
                  setPayLinkPlanKey(e.target.value);
                  setPayLinkData(null);
                }}
                style={fieldInputStyle}
              >
                <option value="PRO_STANDARD">Package 1: Standard Pro — ₹3,000 One-Time + ₹499/mo AutoPay (No LetsTrack)</option>
                <option value="PRO_LETSTRACK">Package 2: Pro + LetsTrack — ₹6,000 One-Time + ₹499/mo AutoPay (With LetsTrack)</option>
              </select>
            </div>

            {!payLinkData ? (
              <button
                type="button"
                disabled={payLinkLoading}
                onClick={handleGeneratePayLinks}
                style={{ padding: '0.78rem 1rem', borderRadius: '10px', border: 'none', backgroundColor: '#2563eb', color: '#ffffff', fontWeight: 800, fontSize: '0.88rem', cursor: payLinkLoading ? 'not-allowed' : 'pointer' }}
              >
                {payLinkLoading ? 'Generating Branded & Razorpay Links...' : 'Generate Shareable Pay & AutoPay Links'}
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <div style={{ padding: '0.85rem', borderRadius: '12px', backgroundColor: inputBg, border: inputBorder }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', marginBottom: '0.35rem' }}>1. BRANDED MANACITY CLAIM &amp; PAY LINK (RECOMMENDED)</div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input type="text" readOnly value={payLinkData.brandedClaimUrl || ''} style={{ ...fieldInputStyle, fontSize: '0.78rem' }} />
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(payLinkData.brandedClaimUrl)}
                      style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: 'none', backgroundColor: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}
                    >
                      <Copy size={13} /> Copy
                    </button>
                  </div>
                </div>

                {payLinkData.razorpayShortUrl ? (
                  <div style={{ padding: '0.85rem', borderRadius: '12px', backgroundColor: inputBg, border: '1px solid rgba(16,185,129,0.45)' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#34d399', marginBottom: '0.35rem' }}>2. DIRECT RAZORPAY HOSTED AUTOPAY LINK (rzp.io)</div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input type="text" readOnly value={payLinkData.razorpayShortUrl} style={{ ...fieldInputStyle, fontSize: '0.78rem' }} />
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(payLinkData.razorpayShortUrl)}
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', border: 'none', backgroundColor: '#10b981', color: '#fff', fontWeight: 700, fontSize: '0.76rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}
                      >
                        <Copy size={13} /> Copy
                      </button>
                    </div>
                  </div>
                ) : payLinkData.razorpayError ? (
                  <div style={{ fontSize: '0.76rem', color: '#fbbf24' }}>
                    Note: Direct rzp.io link unavailable ({payLinkData.razorpayError}) — the Branded ManaCity link above works immediately!
                  </div>
                ) : null}

                <a
                  href={`https://wa.me/${(payLinkTarget.whatsAppNumber || payLinkTarget.mobileNumber || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}?text=${encodeURIComponent(payLinkData.whatsappMessage || '')}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: '0.78rem 1rem', borderRadius: '10px', backgroundColor: '#16a34a', color: '#ffffff', textDecoration: 'none', fontWeight: 800, fontSize: '0.88rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}
                >
                  <Send size={15} /> Send Payment Link via WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Direct Package Activation Modal (₹3,000 Standard Pro / ₹6,000 Pro + LetsTrack / Free) */}
      {packageTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}>
          <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '18px', width: '100%', maxWidth: '560px', maxHeight: '92vh', overflowY: 'auto', padding: '1.5rem', color: textMain, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Zap size={18} color="#10b981" /> Activate Business Package
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.18rem' }}>
                  <span style={{ fontSize: '0.78rem', color: textMuted }}>{packageTarget.name}</span>
                  <a
                    href={`/site/${packageTarget.directoryListing?.slug || packageTarget.id}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: '0.73rem', fontWeight: 800, color: '#38bdf8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                  >
                    Open Live Page <ExternalLink size={11} />
                  </a>
                </div>
              </div>
              <button type="button" onClick={() => setPackageTarget(null)} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {packageFeedback.text && (
              <div
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  lineHeight: 1.45,
                  backgroundColor:
                    packageFeedback.type === 'success'
                      ? 'rgba(16, 185, 129, 0.14)'
                      : packageFeedback.type === 'warning'
                        ? 'rgba(245, 158, 11, 0.16)'
                        : 'rgba(239, 68, 68, 0.15)',
                  border:
                    packageFeedback.type === 'success'
                      ? '1px solid #10b981'
                      : packageFeedback.type === 'warning'
                        ? '1px solid #f59e0b'
                        : '1px solid #ef4444',
                  color:
                    packageFeedback.type === 'success'
                      ? '#34d399'
                      : packageFeedback.type === 'warning'
                        ? '#fbbf24'
                        : '#fca5a5'
                }}
              >
                {packageFeedback.text}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <label style={fieldLabelStyle}>Choose Package to Activate</label>

              {[
                {
                  key: 'PRO_STANDARD',
                  title: 'Package 1: ManaCity Standard Pro — ₹3,000 + ₹499/mo',
                  desc: 'All Pro features (Click-to-Call, WhatsApp, CRM, Website Builder, Reviews, Live Tracking). LetsTrack is OFF.',
                  accent: '#6366f1'
                },
                {
                  key: 'PRO_LETSTRACK',
                  title: 'Package 2: ManaCity Pro + LetsTrack — ₹6,000 + ₹499/mo',
                  desc: 'Full Standard Pro PLUS isolated LetsTrack live chat & visitor tracking widget activated on /site/<slug>.',
                  accent: '#10b981'
                },
                {
                  key: 'FREE',
                  title: 'Deactivate / Switch to Basic Free Tier',
                  desc: 'Disables Pro features and turns off LetsTrack widget.',
                  accent: '#64748b'
                }
              ].map((opt) => {
                const selected = packagePlanKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPackagePlanKey(opt.key)}
                    style={{
                      textAlign: 'left',
                      padding: '0.85rem 1rem',
                      borderRadius: '12px',
                      border: selected ? `2px solid ${opt.accent}` : inputBorder,
                      backgroundColor: selected ? `${opt.accent}1a` : inputBg,
                      color: textMain,
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontWeight: 900, fontSize: '0.86rem', color: selected ? opt.accent : textMain }}>
                      {selected ? '● ' : '○ '}{opt.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: textMuted, marginTop: '0.2rem', lineHeight: 1.4 }}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {packagePlanKey === 'PRO_LETSTRACK' && (
              <div style={{ padding: '0.95rem', borderRadius: '12px', backgroundColor: inputBg, border: '1px solid rgba(16, 185, 129, 0.35)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.76rem', fontWeight: 900, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    LetsTrack Tenant Connection
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, color: packageTarget.letsTrackActive ? '#34d399' : '#fbbf24' }}>
                    {packageTarget.letsTrackActive
                      ? `● Live (Tenant: ${packageTarget.letsTrackTenantId || 'Linked'})`
                      : packageTarget.hasLetsTrackKey
                        ? 'Key saved — activate package to enable'
                        : 'Not provisioned yet'}
                  </span>
                </div>

                <div>
                  <label style={fieldLabelStyle}>Dedicated LetsTrack Admin Email (Auto-Provisions Isolated Tenant)</label>
                  <input
                    type="email"
                    placeholder="e.g. info@rajugariventures.in (unique per business)"
                    value={packageLetsTrackEmail}
                    onChange={(e) => setPackageLetsTrackEmail(e.target.value)}
                    style={fieldInputStyle}
                  />
                  <div style={{ fontSize: '0.71rem', color: textMuted, marginTop: '0.25rem' }}>
                    Use a unique email for this business (different from your VR Here LetsTrack login) so push notifications stay isolated.
                  </div>
                </div>

                <div>
                  <label style={fieldLabelStyle}>OR Paste Existing LetsTrack Widget API Key (Optional)</label>
                  <input
                    type="text"
                    placeholder="Paste widget API key from LetsTrack dashboard (leave blank to auto-provision)"
                    value={packageManualLetsTrackKey}
                    onChange={(e) => setPackageManualLetsTrackKey(e.target.value)}
                    style={fieldInputStyle}
                  />
                </div>

                {packageTarget.hasLetsTrackKey && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={packageReprovisionLt}
                      onChange={(e) => setPackageReprovisionLt(e.target.checked)}
                    />
                    Re-provision fresh LetsTrack tenant with the email above
                  </label>
                )}
              </div>
            )}

            <div>
              <label style={fieldLabelStyle}>Activation Note (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Offline UPI received / Agency own listing / Complimentary"
                value={packageNote}
                onChange={(e) => setPackageNote(e.target.value)}
                style={fieldInputStyle}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.5rem', borderTop: cardBorder }}>
              <button
                type="button"
                onClick={() => setPackageTarget(null)}
                style={{ padding: '0.6rem 1rem', borderRadius: '9px', border: inputBorder, backgroundColor: 'transparent', color: textMain, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={packageBusy}
                onClick={handleActivatePackage}
                style={{
                  padding: '0.62rem 1.25rem',
                  borderRadius: '9px',
                  border: 'none',
                  backgroundColor: packagePlanKey === 'PRO_LETSTRACK' ? '#10b981' : packagePlanKey === 'PRO_STANDARD' ? '#6366f1' : '#64748b',
                  color: '#ffffff',
                  fontWeight: 900,
                  fontSize: '0.84rem',
                  cursor: packageBusy ? 'not-allowed' : 'pointer'
                }}
              >
                {packageBusy
                  ? 'Activating...'
                  : packagePlanKey === 'PRO_LETSTRACK'
                    ? 'Activate ₹6,000 + LetsTrack'
                    : packagePlanKey === 'PRO_STANDARD'
                      ? 'Activate ₹3,000 Standard Pro'
                      : 'Switch to Free Tier'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Final Approval Gate Modal */}
      {approvalTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}>
          <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '18px', width: '100%', maxWidth: '520px', padding: '1.5rem', color: textMain, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <ShieldCheck size={18} color="#10b981" /> Super Admin Approval Gate
                </h3>
                <div style={{ fontSize: '0.78rem', color: textMuted, marginTop: '0.18rem' }}>{approvalTarget.name}</div>
              </div>
              <button type="button" onClick={() => setApprovalTarget(null)} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {approvalTarget.latestPayment ? (
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: '10px', backgroundColor: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.4)', fontSize: '0.8rem', color: '#34d399', fontWeight: 700 }}>
                Payment Status: {approvalTarget.latestPayment.status} • Paid ₹{Number(approvalTarget.latestPayment.amountPaidInr || 0).toLocaleString('en-IN')} • {approvalTarget.latestPayment.planTitle || approvalTarget.latestPayment.planKey}
              </div>
            ) : (
              <div style={{ padding: '0.75rem 0.9rem', borderRadius: '10px', backgroundColor: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.4)', fontSize: '0.8rem', color: '#fbbf24', fontWeight: 700 }}>
                No Razorpay payment recorded yet — approving here will activate directly without payment.
              </div>
            )}

            <div>
              <label style={fieldLabelStyle}>Package to Activate</label>
              <select value={approvalPlanKey} onChange={(e) => setApprovalPlanKey(e.target.value)} style={fieldInputStyle}>
                <option value="PRO_STANDARD">Package 1: Standard Pro (₹3,000 + ₹499/mo — No LetsTrack)</option>
                <option value="PRO_LETSTRACK">Package 2: Pro + LetsTrack (₹6,000 + ₹499/mo — Auto-Provision LetsTrack)</option>
              </select>
            </div>

            <div>
              <label style={fieldLabelStyle}>Owner Email (Dashboard Login)</label>
              <input
                type="email"
                placeholder="owner@business.com"
                value={approvalOwnerEmail}
                onChange={(e) => setApprovalOwnerEmail(e.target.value)}
                style={fieldInputStyle}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.6rem', paddingTop: '0.4rem', borderTop: cardBorder }}>
              <button
                type="button"
                disabled={approvalBusy}
                onClick={() => handleApprovalAction('REJECT')}
                style={{ padding: '0.6rem 1rem', borderRadius: '9px', border: '1px solid rgba(239,68,68,0.45)', backgroundColor: 'rgba(239,68,68,0.12)', color: '#f87171', fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer' }}
              >
                Reject
              </button>
              <button
                type="button"
                disabled={approvalBusy}
                onClick={() => handleApprovalAction('APPROVE')}
                style={{ flex: 1, padding: '0.65rem 1.2rem', borderRadius: '9px', border: 'none', backgroundColor: '#10b981', color: '#ffffff', fontWeight: 900, fontSize: '0.86rem', cursor: approvalBusy ? 'not-allowed' : 'pointer' }}
              >
                {approvalBusy ? 'Approving...' : 'Approve & Go Live Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BusinessesTab;
