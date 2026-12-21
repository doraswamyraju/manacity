import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  FolderTree,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Upload,
  Sparkles,
  Globe,
  Eye,
  EyeOff,
  CheckCircle2,
  RefreshCw,
  Image as ImageIcon,
  HelpCircle,
  Building2,
  Wrench
} from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  shortName: '',
  slug: '',
  subtitle: '',
  description: '',
  subcategoriesText: '',
  thumbnailUrl: '',
  bannerUrl: '',
  accentColor: '#2563eb',
  city: 'tirupati',
  sortOrder: 0,
  status: 'ACTIVE',
  displaySection: 'MAIN',
  badgeText: '',
  arrivalSlaText: '',
  inspectionFeeInr: '',
  serviceRateCard: [],
  showInHero: true,
  showInHeader: false,
  h1Title: '',
  metaTitle: '',
  metaDescription: '',
  shortIntro: '',
  seoContent: '',
  seoKeywordsText: '',
  faqs: []
};

function CategoriesTab({ theme }) {
  const isDark = theme === 'dark';
  const cardBg = isDark ? '#1e293b' : '#ffffff';
  const cardBorder = isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#0f172a' : '#f8fafc';
  const inputBorder = isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid #cbd5e1';

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // ALL, HERO, ACTIVE, DRAFT

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('GENERAL'); // GENERAL, MEDIA, SEO
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 4500);
  };

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/admin/categories');
      setCategories(res.data?.categories || []);
    } catch (err) {
      console.error('Failed to load categories:', err);
      showToast('error', err.response?.data?.error || 'Failed to load categories from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const filteredCategories = categories.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.shortName || '').toLowerCase().includes(q) ||
      (c.slug || '').toLowerCase().includes(q) ||
      (c.seoKeywords || []).some((k) => k.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (filterMode === 'MAIN') return c.displaySection !== 'QUICK_SERVICE';
    if (filterMode === 'QUICK_SERVICE') return c.displaySection === 'QUICK_SERVICE';
    if (filterMode === 'HERO') return Boolean(c.showInHero);
    if (filterMode === 'ACTIVE') return c.status === 'ACTIVE';
    if (filterMode === 'DRAFT') return c.status === 'DRAFT';
    return true;
  });

  const openCreateModal = () => {
    setEditingCategory(null);
    setModalTab('GENERAL');
    setForm({
      ...EMPTY_FORM,
      sortOrder: categories.length + 1
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setModalTab('GENERAL');
    setForm({
      name: cat.name || '',
      shortName: cat.shortName || '',
      slug: cat.slug || '',
      subtitle: cat.subtitle || '',
      description: cat.description || '',
      subcategoriesText: (cat.subcategories || []).join(', '),
      thumbnailUrl: cat.thumbnailUrl || '',
      bannerUrl: cat.bannerUrl || '',
      accentColor: cat.accentColor || '#2563eb',
      city: cat.city || 'tirupati',
      sortOrder: cat.sortOrder ?? 0,
      status: cat.status || 'ACTIVE',
      displaySection: cat.displaySection || 'MAIN',
      badgeText: cat.badgeText || '',
      arrivalSlaText: cat.arrivalSlaText || '',
      inspectionFeeInr: cat.inspectionFeeInr !== null && cat.inspectionFeeInr !== undefined ? String(cat.inspectionFeeInr) : '',
      serviceRateCard: Array.isArray(cat.serviceRateCard) ? cat.serviceRateCard : [],
      showInHero: cat.showInHero !== false,
      showInHeader: Boolean(cat.showInHeader),
      h1Title: cat.h1Title || '',
      metaTitle: cat.metaTitle || '',
      metaDescription: cat.metaDescription || '',
      shortIntro: cat.shortIntro || '',
      seoContent: cat.seoContent || '',
      seoKeywordsText: (cat.seoKeywords || []).join(', '),
      faqs: Array.isArray(cat.faqs) ? cat.faqs : []
    });
    setIsModalOpen(true);
  };

  const handleNameChange = (value) => {
    setForm((prev) => {
      const autoSlug = !editingCategory
        ? value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
        : prev.slug;
      return {
        ...prev,
        name: value,
        slug: autoSlug
      };
    });
  };

  const handleImageUpload = async (e, fieldName = 'thumbnailUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await axios.post('/api/admin/categories/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.imageUrl) {
        setForm((prev) => ({ ...prev, [fieldName]: res.data.imageUrl }));
        showToast('success', 'Image uploaded successfully.');
      }
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to upload image.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        shortName: form.shortName.trim() || form.name.trim(),
        slug: form.slug.trim(),
        subtitle: form.subtitle.trim(),
        description: form.description.trim(),
        subcategories: form.subcategoriesText,
        thumbnailUrl: form.thumbnailUrl.trim(),
        bannerUrl: form.bannerUrl.trim(),
        accentColor: form.accentColor,
        city: form.city,
        sortOrder: Number(form.sortOrder) || 0,
        status: form.status,
        displaySection: form.displaySection,
        badgeText: form.badgeText.trim(),
        arrivalSlaText: form.arrivalSlaText.trim(),
        inspectionFeeInr: form.inspectionFeeInr === '' ? null : Number(form.inspectionFeeInr),
        serviceRateCard: (form.serviceRateCard || []).filter((r) => r.name?.trim()),
        showInHero: form.showInHero,
        showInHeader: form.showInHeader,
        h1Title: form.h1Title.trim(),
        metaTitle: form.metaTitle.trim(),
        metaDescription: form.metaDescription.trim(),
        shortIntro: form.shortIntro.trim(),
        seoContent: form.seoContent,
        seoKeywords: form.seoKeywordsText,
        faqs: form.faqs.filter((f) => f.question?.trim() && f.answer?.trim())
      };

      if (editingCategory) {
        await axios.put(`/api/admin/categories/${editingCategory.id}`, payload);
        showToast('success', `Updated category "${payload.name}".`);
      } else {
        await axios.post('/api/admin/categories', payload);
        showToast('success', `Created category "${payload.name}".`);
      }

      setIsModalOpen(false);
      fetchCategories();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleHero = async (cat) => {
    try {
      await axios.put(`/api/admin/categories/${cat.id}`, { showInHero: !cat.showInHero });
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, showInHero: !cat.showInHero } : c))
      );
    } catch (err) {
      showToast('error', 'Failed to update Hero visibility.');
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}" permanently?`)) return;
    try {
      await axios.delete(`/api/admin/categories/${cat.id}`);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      showToast('success', `Category "${cat.name}" deleted.`);
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to delete category.');
    }
  };

  const handleSeedCorporatePilot = async () => {
    setSeeding(true);
    try {
      const res = await axios.post('/api/admin/categories/seed-corporate-trainers');
      showToast('success', res.data?.message || 'Corporate Trainers pilot seeded!');
      fetchCategories();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to seed Corporate Trainers pilot.');
    } finally {
      setSeeding(false);
    }
  };

  const addFaqRow = () => {
    setForm((prev) => ({
      ...prev,
      faqs: [...prev.faqs, { question: '', answer: '' }]
    }));
  };

  const updateFaqRow = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      faqs: prev.faqs.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    }));
  };

  const removeFaqRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, i) => i !== idx)
    }));
  };

  const inputStyle = {
    width: '100%',
    padding: '0.62rem 0.8rem',
    borderRadius: '8px',
    backgroundColor: inputBg,
    border: inputBorder,
    color: textMain,
    fontSize: '0.85rem',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const labelStyle = {
    fontSize: '0.76rem',
    fontWeight: 700,
    color: textMuted,
    display: 'block',
    marginBottom: '0.32rem'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.78rem', color: textMuted, marginBottom: '0.25rem' }}>
            Super Admin &gt; <span style={{ color: isDark ? '#818cf8' : '#4338ca', fontWeight: 700 }}>Categories & SEO</span>
          </div>
          <h1 style={{ fontSize: '1.7rem', fontWeight: 900, color: textMain, margin: 0 }}>
            Category Management ({categories.length})
          </h1>
          <p style={{ fontSize: '0.86rem', color: textMuted, marginTop: '0.25rem' }}>
            Create categories, upload Hero carousel thumbnails, and configure Google SEO copy, keywords, and FAQs.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleSeedCorporatePilot}
            disabled={seeding}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ecfdf5',
              color: isDark ? '#34d399' : '#059669',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              borderRadius: '9px',
              padding: '0.6rem 1rem',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: seeding ? 'wait' : 'pointer'
            }}
          >
            <Sparkles size={15} />
            {seeding ? 'Seeding Pilot...' : 'Sync Corporate Trainers Pilot (16 Services)'}
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: '#6366f1',
              color: '#fff',
              border: 'none',
              borderRadius: '9px',
              padding: '0.62rem 1.15rem',
              fontWeight: 800,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
            }}
          >
            <Plus size={16} /> Add New Category
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast.text && (
        <div
          style={{
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            fontSize: '0.85rem',
            fontWeight: 600,
            backgroundColor: toast.type === 'error' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)',
            border: toast.type === 'error' ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)',
            color: toast.type === 'error' ? '#f87171' : '#34d399'
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Search & Filter Row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            flex: '1 1 280px',
            backgroundColor: cardBg,
            border: cardBorder,
            borderRadius: '12px',
            padding: '0.7rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem'
          }}
        >
          <Search size={16} color={textMuted} />
          <input
            type="text"
            placeholder="Search categories by name, slug, or SEO keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', border: 'none', background: 'transparent', color: textMain, fontSize: '0.85rem', outline: 'none' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `All (${categories.length})` },
            { id: 'MAIN', label: `Main Categories (${categories.filter((c) => c.displaySection !== 'QUICK_SERVICE').length})` },
            { id: 'QUICK_SERVICE', label: `⚡ Quick Services (${categories.filter((c) => c.displaySection === 'QUICK_SERVICE').length})` },
            { id: 'HERO', label: `In Hero (${categories.filter((c) => c.showInHero).length})` },
            { id: 'DRAFT', label: `Draft (${categories.filter((c) => c.status === 'DRAFT').length})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '10px',
                border: filterMode === f.id ? '1px solid #6366f1' : cardBorder,
                backgroundColor: filterMode === f.id ? 'rgba(99, 102, 241, 0.16)' : cardBg,
                color: filterMode === f.id ? '#818cf8' : textMuted,
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: textMuted }}>
          <RefreshCw size={26} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: '#818cf8' }} />
          Loading categories from MongoDB...
        </div>
      ) : filteredCategories.length === 0 ? (
        <div style={{ backgroundColor: cardBg, border: cardBorder, borderRadius: '16px', padding: '3rem', textAlign: 'center', color: textMuted }}>
          No categories match your filter. Click <strong>Add New Category</strong> to create one.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(335px, 1fr))', gap: '1.15rem' }}>
          {filteredCategories.map((cat) => {
            const hasSeo = Boolean(cat.metaTitle || cat.seoContent);
            return (
              <div
                key={cat.id}
                style={{
                  backgroundColor: cardBg,
                  border: cardBorder,
                  borderRadius: '16px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  {/* Thumbnail + Title Strip */}
                  <div style={{ display: 'flex', gap: '0.85rem', padding: '1rem 1.15rem 0.75rem', alignItems: 'center' }}>
                    <div
                      style={{
                        width: '68px',
                        height: '58px',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        backgroundColor: inputBg,
                        border: inputBorder,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {cat.thumbnailUrl ? (
                        <img
                          src={cat.thumbnailUrl}
                          alt={cat.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <FolderTree size={22} color={cat.accentColor || '#818cf8'} />
                      )}
                    </div>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.98rem', color: textMain }}>
                          {cat.name}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.73rem', color: textMuted, marginTop: '0.15rem' }}>
                        /{cat.city || 'tirupati'}/{cat.slug} • Order #{cat.sortOrder ?? 0}
                      </div>
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '0.12rem 0.45rem',
                            borderRadius: '6px',
                            backgroundColor: cat.status === 'ACTIVE' ? 'rgba(16,185,129,0.14)' : 'rgba(148,163,184,0.15)',
                            color: cat.status === 'ACTIVE' ? '#34d399' : '#94a3b8'
                          }}
                        >
                          {cat.status}
                        </span>
                        {cat.displaySection === 'QUICK_SERVICE' && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '0.12rem 0.45rem',
                              borderRadius: '6px',
                              backgroundColor: 'rgba(245,158,11,0.16)',
                              color: '#fbbf24'
                            }}
                          >
                            ⚡ Quick Service
                          </span>
                        )}
                        {cat.showInHero && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '0.12rem 0.45rem',
                              borderRadius: '6px',
                              backgroundColor: 'rgba(99,102,241,0.15)',
                              color: '#818cf8'
                            }}
                          >
                            Hero Carousel
                          </span>
                        )}
                        {hasSeo && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '0.12rem 0.45rem',
                              borderRadius: '6px',
                              backgroundColor: 'rgba(56,189,248,0.14)',
                              color: '#38bdf8'
                            }}
                          >
                            SEO Ready
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Stats + Subcategories */}
                  <div style={{ padding: '0 1.15rem 1rem' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.65rem', fontSize: '0.75rem', color: textMuted }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700 }}>
                        <Building2 size={13} color="#34d399" /> {cat.businessCount || 0} Businesses
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700 }}>
                        <Wrench size={13} color="#c084fc" /> {cat.serviceCount || 0} Library Services
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700 }}>
                        <Globe size={13} color="#38bdf8" /> {(cat.seoKeywords || []).length} SEO terms
                      </span>
                    </div>

                    {cat.subcategories?.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.32rem' }}>
                        {cat.subcategories.slice(0, 5).map((sub, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: '0.7rem',
                              padding: '0.14rem 0.45rem',
                              borderRadius: '5px',
                              backgroundColor: inputBg,
                              border: inputBorder,
                              color: textMain
                            }}
                          >
                            {sub}
                          </span>
                        ))}
                        {cat.subcategories.length > 5 && (
                          <span style={{ fontSize: '0.7rem', color: textMuted, padding: '0.14rem 0.3rem' }}>
                            +{cat.subcategories.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    padding: '0.7rem 1.15rem',
                    borderTop: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #f1f5f9',
                    backgroundColor: isDark ? 'rgba(15,23,42,0.35)' : '#f8fafc'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleQuickToggleHero(cat)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.32rem 0.6rem',
                      borderRadius: '7px',
                      border: inputBorder,
                      backgroundColor: cardBg,
                      color: cat.showInHero ? '#34d399' : textMuted,
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {cat.showInHero ? <Eye size={13} /> : <EyeOff size={13} />}
                    {cat.showInHero ? 'In Hero' : 'Hidden from Hero'}
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.35rem 0.7rem',
                        borderRadius: '7px',
                        border: inputBorder,
                        backgroundColor: cardBg,
                        color: textMain,
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <Edit2 size={13} color="#818cf8" /> Edit & SEO
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      style={{
                        padding: '0.35rem',
                        borderRadius: '7px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#ef4444',
                        cursor: 'pointer'
                      }}
                      title="Delete Category"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.75)',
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
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              color: textMain,
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: cardBorder }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 900, margin: 0 }}>
                  {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Create New Category'}
                </h3>
                <div style={{ fontSize: '0.75rem', color: textMuted, marginTop: '0.2rem' }}>
                  Configure Hero carousel display, small image thumbnail, and Google SEO settings.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Section Tabs */}
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', padding: '0.75rem 1.5rem', borderBottom: cardBorder, backgroundColor: isDark ? 'rgba(15,23,42,0.4)' : '#f8fafc' }}>
              {[
                { id: 'GENERAL', label: '1. General & Hero' },
                { id: 'MEDIA', label: '2. Small Image & Colors' },
                ...(form.displaySection === 'QUICK_SERVICE' ? [{ id: 'RATE_CARD', label: '3. Quick Service Rate Card' }] : []),
                { id: 'SEO', label: form.displaySection === 'QUICK_SERVICE' ? '4. Google SEO & FAQs' : '3. Google SEO & FAQs' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModalTab(t.id)}
                  style={{
                    padding: '0.45rem 0.9rem',
                    borderRadius: '8px',
                    border: modalTab === t.id ? '1px solid #6366f1' : '1px solid transparent',
                    backgroundColor: modalTab === t.id ? 'rgba(99,102,241,0.16)' : 'transparent',
                    color: modalTab === t.id ? '#818cf8' : textMuted,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.95rem', flex: 1 }}>
                {modalTab === 'GENERAL' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                      <div>
                        <label style={labelStyle}>Category Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Corporate & Soft Skills Trainers"
                          value={form.name}
                          onChange={(e) => handleNameChange(e.target.value)}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Short Display Label (Hero Card)</label>
                        <input
                          type="text"
                          placeholder="e.g. Corporate Trainers"
                          value={form.shortName}
                          onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                      <div>
                        <label style={labelStyle}>URL Slug *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. corporate-soft-skills-trainers"
                          value={form.slug}
                          onChange={(e) => setForm({ ...form, slug: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Short Subtitle (under Hero title)</label>
                        <input
                          type="text"
                          placeholder="e.g. Soft Skills, AI & Leadership"
                          value={form.subtitle}
                          onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Subcategories / Highlights (comma-separated)</label>
                      <input
                        type="text"
                        placeholder="e.g. Soft Skills, Leadership, POSH Awareness, Campus to Corporate, AI Training"
                        value={form.subcategoriesText}
                        onChange={(e) => setForm({ ...form, subcategoriesText: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                      <div>
                        <label style={labelStyle}>Hero Section Placement</label>
                        <select
                          value={form.displaySection}
                          onChange={(e) => setForm({ ...form, displaySection: e.target.value })}
                          style={inputStyle}
                        >
                          <option value="MAIN">Explore Categories Row (Main)</option>
                          <option value="QUICK_SERVICE">⚡ Quick Services Spotlight Row</option>
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Spotlight Badge Tag (Quick Services)</label>
                        <input
                          type="text"
                          placeholder="e.g. 30 Min Arrival, Most Booked, Deep Clean"
                          value={form.badgeText}
                          onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem' }}>
                      <div>
                        <label style={labelStyle}>Target City</label>
                        <select
                          value={form.city}
                          onChange={(e) => setForm({ ...form, city: e.target.value })}
                          style={inputStyle}
                        >
                          <option value="tirupati">Tirupati</option>
                          <option value="all">All Cities</option>
                          <option value="hyderabad">Hyderabad</option>
                          <option value="vijayawada">Vijayawada</option>
                          <option value="visakhapatnam">Visakhapatnam</option>
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Status</label>
                        <select
                          value={form.status}
                          onChange={(e) => setForm({ ...form, status: e.target.value })}
                          style={inputStyle}
                        >
                          <option value="ACTIVE">Active (Live)</option>
                          <option value="DRAFT">Draft (Hidden)</option>
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Sort Order</label>
                        <input
                          type="number"
                          value={form.sortOrder}
                          onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', padding: '0.75rem', borderRadius: '10px', backgroundColor: inputBg, border: inputBorder }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700 }}>
                        <input
                          type="checkbox"
                          checked={form.showInHero}
                          onChange={(e) => setForm({ ...form, showInHero: e.target.checked })}
                        />
                        Show in Homepage Hero Auto-Scrolling Row
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 700 }}>
                        <input
                          type="checkbox"
                          checked={form.showInHeader}
                          onChange={(e) => setForm({ ...form, showInHeader: e.target.checked })}
                        />
                        Show in Header Category Bar
                      </label>
                    </div>
                  </>
                )}

                {modalTab === 'MEDIA' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 165px', gap: '1rem', alignItems: 'start' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <div>
                          <label style={labelStyle}>Upload Small Category Image (Hero Tile)</label>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              padding: '0.55rem 0.95rem',
                              borderRadius: '8px',
                              backgroundColor: 'rgba(99,102,241,0.14)',
                              border: '1px dashed #6366f1',
                              color: '#818cf8',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            <Upload size={15} />
                            {uploadingImg ? 'Uploading...' : 'Choose Image File'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleImageUpload(e, 'thumbnailUrl')}
                              style={{ display: 'none' }}
                            />
                          </label>
                        </div>

                        <div>
                          <label style={labelStyle}>Or Paste Thumbnail Image URL</label>
                          <input
                            type="text"
                            placeholder="https://... or /uploads/categories/..."
                            value={form.thumbnailUrl}
                            onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                            style={inputStyle}
                          />
                        </div>

                        <div>
                          <label style={labelStyle}>Accent Color (Selected Ring)</label>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <input
                              type="color"
                              value={form.accentColor}
                              onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                              style={{ width: '42px', height: '34px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                            />
                            <input
                              type="text"
                              value={form.accentColor}
                              onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                              style={{ ...inputStyle, width: '130px' }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Live Hero Tile Preview */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: textMuted }}>Hero Tile Preview</span>
                        <div
                          style={{
                            width: '148px',
                            backgroundColor: '#ffffff',
                            border: `2px solid ${form.accentColor || '#2563eb'}`,
                            borderRadius: '16px',
                            padding: '0.5rem',
                            textAlign: 'center',
                            color: '#0f172a'
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: '74px',
                              borderRadius: '11px',
                              overflow: 'hidden',
                              backgroundColor: '#f1f5f9',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {form.thumbnailUrl ? (
                              <img src={form.thumbnailUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <ImageIcon size={22} color="#94a3b8" />
                            )}
                          </div>
                          <div style={{ fontSize: '0.78rem', fontWeight: 800, marginTop: '0.4rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {form.shortName || form.name || 'Category Name'}
                          </div>
                          <div style={{ fontSize: '0.66rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {form.subtitle || 'Short subtitle'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {modalTab === 'SEO' && (
                  <>
                    <div>
                      <label style={labelStyle}>Page H1 Title (e.g. Best Open Plots in Tirupati)</label>
                      <input
                        type="text"
                        placeholder="e.g. Best Corporate & Soft Skills Trainers in Tirupati"
                        value={form.h1Title}
                        onChange={(e) => setForm({ ...form, h1Title: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Google Meta Title (50–65 chars recommended)</label>
                      <input
                        type="text"
                        placeholder="e.g. Top Corporate Trainers & Soft Skills Training in Tirupati | ManaCity"
                        value={form.metaTitle}
                        onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Google Meta Description (130–160 chars recommended)</label>
                      <textarea
                        rows={2}
                        placeholder="Compelling description that shows in Google search results..."
                        value={form.metaDescription}
                        onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                        style={{ ...inputStyle, resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Short Visible Intro (Always visible under H1)</label>
                      <textarea
                        rows={2}
                        placeholder="1–2 sentence helpful summary visible immediately above listings..."
                        value={form.shortIntro}
                        onChange={(e) => setForm({ ...form, shortIntro: e.target.value })}
                        style={{ ...inputStyle, resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Detailed SEO Content (Rendered in HTML & collapsed behind "See More" button)</label>
                      <textarea
                        rows={5}
                        placeholder="Write helpful local guide copy covering Tirupati areas, pricing factors, specializations, and tips..."
                        value={form.seoContent}
                        onChange={(e) => setForm({ ...form, seoContent: e.target.value })}
                        style={{ ...inputStyle, resize: 'vertical' }}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Searchable SEO Keywords (comma-separated)</label>
                      <input
                        type="text"
                        placeholder="e.g. corporate trainer tirupati, soft skills training, posh training, chatgpt training"
                        value={form.seoKeywordsText}
                        onChange={(e) => setForm({ ...form, seoKeywordsText: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    {/* Dynamic FAQs Builder */}
                    <div style={{ borderTop: cardBorder, paddingTop: '0.85rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                        <label style={{ ...labelStyle, margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <HelpCircle size={14} color="#818cf8" /> Category FAQs (Google FAQ Schema)
                        </label>
                        <button
                          type="button"
                          onClick={addFaqRow}
                          style={{
                            padding: '0.3rem 0.65rem',
                            borderRadius: '6px',
                            border: '1px solid #6366f1',
                            backgroundColor: 'rgba(99,102,241,0.14)',
                            color: '#818cf8',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          + Add FAQ
                        </button>
                      </div>

                      {form.faqs.length === 0 ? (
                        <div style={{ fontSize: '0.78rem', color: textMuted }}>
                          No FAQs added yet. Adding 3–5 local FAQs improves Google visibility.
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {form.faqs.map((faq, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '0.75rem',
                                borderRadius: '10px',
                                backgroundColor: inputBg,
                                border: inputBorder,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.5rem'
                              }}
                            >
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input
                                  type="text"
                                  placeholder={`Question #${idx + 1}`}
                                  value={faq.question}
                                  onChange={(e) => updateFaqRow(idx, 'question', e.target.value)}
                                  style={inputStyle}
                                />
                                <button
                                  type="button"
                                  onClick={() => removeFaqRow(idx)}
                                  style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                              <textarea
                                rows={2}
                                placeholder="Clear, helpful answer..."
                                value={faq.answer}
                                onChange={(e) => updateFaqRow(idx, 'answer', e.target.value)}
                                style={{ ...inputStyle, resize: 'vertical' }}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {modalTab === 'RATE_CARD' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                      <div>
                        <label style={labelStyle}>Doorstep Arrival SLA Label</label>
                        <input
                          type="text"
                          placeholder="e.g. 30–60 Min Arrival / Same Day"
                          value={form.arrivalSlaText}
                          onChange={(e) => setForm({ ...form, arrivalSlaText: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Default Inspection / Visit Fee (₹, 0 = Free)</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="e.g. 199"
                          value={form.inspectionFeeInr}
                          onChange={(e) => setForm({ ...form, inspectionFeeInr: e.target.value })}
                          style={inputStyle}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: textMain }}>
                          Interactive Sub-Service Menu &amp; Rate Card ({(form.serviceRateCard || []).length} tasks)
                        </div>
                        <div style={{ fontSize: '0.73rem', color: textMuted }}>
                          Customers pick from these structured tasks on the dedicated Quick Service page.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            serviceRateCard: [
                              ...(prev.serviceRateCard || []),
                              {
                                id: `task-${Date.now()}`,
                                name: '',
                                description: '',
                                pricingMode: 'PRICE',
                                startingPriceInr: 299,
                                durationText: '45 mins',
                                popular: false
                              }
                            ]
                          }))
                        }
                        style={{
                          padding: '0.4rem 0.8rem',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#10b981',
                          color: '#ffffff',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                      >
                        <Plus size={13} /> Add Sub-Service
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {(form.serviceRateCard || []).map((item, idx) => (
                        <div
                          key={item.id || idx}
                          style={{
                            padding: '0.85rem',
                            borderRadius: '12px',
                            backgroundColor: inputBg,
                            border: inputBorder,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.55rem'
                          }}
                        >
                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <input
                              type="text"
                              placeholder="Sub-service title (e.g. RO Filter & Membrane Change)"
                              value={item.name || ''}
                              onChange={(e) => {
                                const next = [...form.serviceRateCard];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setForm({ ...form, serviceRateCard: next });
                              }}
                              style={inputStyle}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = form.serviceRateCard.filter((_, i) => i !== idx);
                                setForm({ ...form, serviceRateCard: next });
                              }}
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }}
                              title="Remove task"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>

                          <input
                            type="text"
                            placeholder="Short description of what's included..."
                            value={item.description || ''}
                            onChange={(e) => {
                              const next = [...form.serviceRateCard];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setForm({ ...form, serviceRateCard: next });
                            }}
                            style={{ ...inputStyle, fontSize: '0.78rem' }}
                          />

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.5rem', alignItems: 'center' }}>
                            <select
                              value={item.pricingMode || 'PRICE'}
                              onChange={(e) => {
                                const next = [...form.serviceRateCard];
                                next[idx] = { ...next[idx], pricingMode: e.target.value };
                                setForm({ ...form, serviceRateCard: next });
                              }}
                              style={{ ...inputStyle, fontSize: '0.78rem' }}
                            >
                              <option value="PRICE">Show Starting ₹</option>
                              <option value="ENQUIRE">Enquire / Quote</option>
                            </select>

                            <input
                              type="number"
                              min="0"
                              disabled={item.pricingMode === 'ENQUIRE'}
                              placeholder="Starting ₹"
                              value={item.pricingMode === 'ENQUIRE' ? '' : (item.startingPriceInr ?? '')}
                              onChange={(e) => {
                                const next = [...form.serviceRateCard];
                                next[idx] = { ...next[idx], startingPriceInr: e.target.value === '' ? null : Number(e.target.value) };
                                setForm({ ...form, serviceRateCard: next });
                              }}
                              style={{ ...inputStyle, fontSize: '0.78rem', opacity: item.pricingMode === 'ENQUIRE' ? 0.45 : 1 }}
                            />

                            <input
                              type="text"
                              placeholder="Duration (45 mins)"
                              value={item.durationText || ''}
                              onChange={(e) => {
                                const next = [...form.serviceRateCard];
                                next[idx] = { ...next[idx], durationText: e.target.value };
                                setForm({ ...form, serviceRateCard: next });
                              }}
                              style={{ ...inputStyle, fontSize: '0.78rem' }}
                            />

                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.74rem', fontWeight: 700, color: '#fbbf24', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                              <input
                                type="checkbox"
                                checked={Boolean(item.popular)}
                                onChange={(e) => {
                                  const next = [...form.serviceRateCard];
                                  next[idx] = { ...next[idx], popular: e.target.checked };
                                  setForm({ ...form, serviceRateCard: next });
                                }}
                              />
                              Popular
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', padding: '1rem 1.5rem', borderTop: cardBorder }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '0.6rem 1.15rem',
                    borderRadius: '9px',
                    border: inputBorder,
                    backgroundColor: 'transparent',
                    color: textMain,
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.6rem 1.4rem',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: '#6366f1',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    cursor: saving ? 'wait' : 'pointer'
                  }}
                >
                  <CheckCircle2 size={15} />
                  {saving ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CategoriesTab;
