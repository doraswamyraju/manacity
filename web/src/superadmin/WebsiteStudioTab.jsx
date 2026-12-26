import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Search,
  Lock,
  Unlock,
  CheckCircle,
  AlertTriangle,
  Eye,
  Sliders,
  LayoutGrid,
  List as ListIcon,
  Plus,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
  RefreshCw,
  Edit3
} from 'lucide-react';
import {
  mergeBlocksWithDb,
  mergeTemplatesWithDb
} from '../builder/masterRegistry.jsx';
import BlockRenderer from '../builder/BlockRenderer.jsx';
import BlockInspectorView from './website-studio/BlockInspectorView.jsx';
import TemplateComposerModal from './website-studio/TemplateComposerModal.jsx';

const CATEGORIES = ['ALL', 'HEADER', 'HERO', 'ABOUT', 'SERVICES'];

function ScaledBlockThumbnail({ blockDef }) {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '150px',
        overflow: 'hidden',
        backgroundColor: '#f8fafc',
        borderBottom: '1px solid rgba(148,163,184,0.2)'
      }}
    >
      <div
        style={{
          width: '1280px',
          minHeight: '500px',
          transform: 'scale(0.28)',
          transformOrigin: 'top left',
          pointerEvents: 'none',
          backgroundColor: '#ffffff',
          color: '#0f172a'
        }}
      >
        <BlockRenderer
          blockDef={blockDef}
          content={blockDef.defaultData}
          previewMode="desktop"
          isPreview={true}
        />
      </div>
    </div>
  );
}

export default function WebsiteStudioTab({ theme = 'dark', initialSubTab = 'catalog' }) {
  const isDark = theme === 'dark';

  // Map legacy tab names cleanly
  const normalizedView =
    initialSubTab === 'templates'
      ? 'templates'
      : initialSubTab === 'access' || initialSubTab === 'businesses'
        ? 'access'
        : 'catalog';

  // Palette matching Super Admin shell Light/Dark mode
  const cardBg = isDark ? '#0f172a' : '#ffffff';
  const subtleBg = isDark ? '#020617' : '#f8fafc';
  const borderCol = isDark ? '#1e293b' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#0b1220' : '#ffffff';
  const inputBorder = isDark ? '#334155' : '#cbd5e1';

  // Data state
  const [dbBlocks, setDbBlocks] = useState([]);
  const [usageStats, setUsageStats] = useState({});
  const [totalBuilderBusinesses, setTotalBuilderBusinesses] = useState(0);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filter / UI state
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [businessSearch, setBusinessSearch] = useState('');
  const [businessFilter, setBusinessFilter] = useState('ALL');

  // Dedicated Inspector & Full-Screen Composer states
  const [inspectingBlock, setInspectingBlock] = useState(null);
  const [composerModal, setComposerModal] = useState(null); // { mode: 'preview' | 'template', template? }
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [blocksRes, bizRes] = await Promise.all([
        axios.get('/api/admin/website-blocks').catch(() => ({ data: {} })),
        axios.get('/api/admin/businesses').catch(() => ({ data: {} }))
      ]);
      setDbBlocks(blocksRes.data?.blocks || []);
      setUsageStats(blocksRes.data?.usageStats || {});
      setTotalBuilderBusinesses(blocksRes.data?.totalBuilderBusinesses || 0);
      setBusinesses(bizRes.data?.businesses || []);
    } finally {
      setLoading(false);
    }
  };

  const allBlocks = useMemo(() => mergeBlocksWithDb(dbBlocks, { includeDrafts: true }), [dbBlocks]);
  const allTemplates = useMemo(() => mergeTemplatesWithDb(dbBlocks), [dbBlocks]);

  const stats = useMemo(() => {
    const active = allBlocks.filter((b) => b.status === 'ACTIVE').length;
    const draft = allBlocks.filter((b) => b.status !== 'ACTIVE').length;
    const free = allBlocks.filter((b) => !b.isPremium && b.status === 'ACTIVE').length;
    const pro = allBlocks.filter((b) => b.isPremium && b.status === 'ACTIVE').length;
    const needsCleanup = allBlocks.filter((b) => b.isDemoNeedsCleanup).length;
    return { total: allBlocks.length, active, draft, free, pro, needsCleanup };
  }, [allBlocks]);

  const filteredBlocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBlocks.filter((b) => {
      if (categoryFilter !== 'ALL' && b.category !== categoryFilter) return false;
      if (tierFilter === 'FREE' && b.isPremium) return false;
      if (tierFilter === 'PRO' && !b.isPremium) return false;
      if (statusFilter === 'ACTIVE' && b.status !== 'ACTIVE') return false;
      if (statusFilter === 'DRAFT' && b.status === 'ACTIVE') return false;
      if (statusFilter === 'CLEANUP' && !b.isDemoNeedsCleanup) return false;
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !(b.title || '').toLowerCase().includes(q) &&
        !b.blockKey.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allBlocks, categoryFilter, tierFilter, statusFilter, searchQuery]);

  const filteredBusinesses = useMemo(() => {
    const q = businessSearch.trim().toLowerCase();
    return businesses.filter((b) => {
      if (businessFilter === 'PRO' && !b.hasAdvancedBuilder) return false;
      if (businessFilter === 'STANDARD' && b.hasAdvancedBuilder) return false;
      if (
        q &&
        !(b.name || '').toLowerCase().includes(q) &&
        !(b.owner?.email || '').toLowerCase().includes(q) &&
        !(b.city || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [businesses, businessSearch, businessFilter]);

  const upsertDbRowInState = (savedBlock) => {
    setDbBlocks((prev) => {
      const idx = prev.findIndex((r) => r.blockKey === savedBlock.blockKey);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = savedBlock;
        return copy;
      }
      return [...prev, savedBlock];
    });
  };

  // Real backend PATCH /api/admin/website-blocks/:blockKey
  const handleQuickUpdateBlock = async (block, patch) => {
    try {
      const res = await axios.patch(`/api/admin/website-blocks/${block.blockKey}`, {
        ...patch,
        category: block.category,
        name: block.name,
        description: block.description,
        defaultProps: block.defaultData,
        isPremium: patch.isPremium !== undefined ? patch.isPremium : block.isPremium,
        status: patch.status !== undefined ? patch.status : block.status,
        sortOrder: patch.sortOrder !== undefined ? patch.sortOrder : block.sortOrder
      });
      if (res.data?.block) {
        upsertDbRowInState(res.data.block);
      }
      showToast(`Updated "${block.name}"`);
    } catch (err) {
      showToast(err.response?.data?.error || 'Could not update block', 'error');
    }
  };

  // Real backend POST /api/admin/website-blocks from Inspector
  const handleSaveInspectedBlock = async (updated) => {
    setSaving(true);
    try {
      const res = await axios.post('/api/admin/website-blocks', {
        id: updated.dbId || undefined,
        category: updated.category,
        name: updated.name,
        blockKey: updated.blockKey,
        description: updated.description,
        isPremium: updated.isPremium,
        status: updated.status,
        sortOrder: updated.sortOrder,
        defaultProps: updated.defaultData
      });
      if (res.data?.block) {
        upsertDbRowInState(res.data.block);
      }
      setInspectingBlock(null);
      showToast(`Saved "${updated.name}" to library`);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save block', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Save Starter Template as category: 'TEMPLATE' in WebsiteBlockLibrary
  const handleSaveTemplate = async (tpl) => {
    try {
      const res = await axios.post('/api/admin/website-blocks', {
        category: 'TEMPLATE',
        name: tpl.name,
        blockKey: tpl.blockKey,
        description: tpl.description,
        isPremium: tpl.isPremium,
        status: tpl.status || 'ACTIVE',
        defaultProps: {
          badge: tpl.badge,
          blocks: tpl.blocks
        }
      });
      if (res.data?.block) {
        upsertDbRowInState(res.data.block);
      }
      showToast(`Template "${tpl.name}" saved`);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to save template', 'error');
    }
  };

  // Real backend PATCH /api/admin/businesses/:id/builder-access
  const handleToggleBusinessAccess = async (business, nextEnabled, plan = 'LIFETIME') => {
    try {
      const res = await axios.patch(`/api/admin/businesses/${business.id}/builder-access`, {
        hasAdvancedBuilder: nextEnabled,
        plan
      });
      const sub = res.data?.subscription;
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === business.id
            ? {
                ...b,
                hasAdvancedBuilder: Boolean(nextEnabled),
                builderPlan: sub?.advancedBuilderPlan || (nextEnabled ? plan : null)
              }
            : b
        )
      );
      setTotalBuilderBusinesses((prev) => Math.max(0, prev + (nextEnabled ? 1 : -1)));
      showToast(res.data?.message || `Updated builder access for ${business.name}`);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to update builder access', 'error');
    }
  };

  // If inspecting a specific block, show dedicated full-page inspector
  if (inspectingBlock) {
    return (
      <>
        <BlockInspectorView
          block={inspectingBlock}
          isDark={isDark}
          saving={saving}
          onSave={handleSaveInspectedBlock}
          onBack={() => setInspectingBlock(null)}
        />
        {toast && (
          <div
            style={{
              position: 'fixed',
              bottom: '1.5rem',
              right: '1.5rem',
              zIndex: 10100,
              padding: '0.7rem 1.1rem',
              borderRadius: '10px',
              backgroundColor: toast.type === 'error' ? '#dc2626' : '#059669',
              color: '#fff',
              fontSize: '0.82rem',
              fontWeight: 700,
              boxShadow: '0 10px 25px rgba(0,0,0,0.25)'
            }}
          >
            {toast.message}
          </div>
        )}
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      {/* Clean Page Header (NO duplicate sub-tab bar — sidebar handles navigation) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: textMain, letterSpacing: '-0.02em' }}>
            {normalizedView === 'catalog' && 'Website Blocks Catalog'}
            {normalizedView === 'templates' && 'Starter Website Templates'}
            {normalizedView === 'access' && 'Builder Access & Plans'}
          </h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: textMuted }}>
            {normalizedView === 'catalog' &&
              'Control which React section blocks appear in the Business Owner builder, their Free vs. Pro tier, and default content.'}
            {normalizedView === 'templates' &&
              'Curate ready-made combinations of Header, Hero, About, and Services blocks using the full-screen Project 3999 composer.'}
            {normalizedView === 'access' &&
              'Grant or revoke Pro Modular Builder (3999) access per business via Subscription entitlements.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadAll}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.55rem 0.85rem',
              borderRadius: '10px',
              border: `1px solid ${inputBorder}`,
              backgroundColor: cardBg,
              color: textMain,
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} /> Refresh
          </button>

          {normalizedView === 'templates' && (
            <button
              type="button"
              onClick={() => setComposerModal({ mode: 'template', template: null })}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.55rem 1rem',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#10b981',
                color: '#ffffff',
                fontSize: '0.82rem',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              <Plus size={15} /> New Template
            </button>
          )}

          <button
            type="button"
            onClick={() => setComposerModal({ mode: 'preview', template: null })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 1rem',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#4f46e5',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(79,70,229,0.25)'
            }}
          >
            <Eye size={15} /> Preview as Business Owner
          </button>
        </div>
      </div>

      {/* =====================================================================
          VIEW 1: BLOCKS CATALOG (DEFAULT)
      ===================================================================== */}
      {normalizedView === 'catalog' && (
        <>
          {/* Compact KPI Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
            {[
              { label: 'Active Blocks', value: stats.active, sub: `of ${stats.total} registered`, color: '#10b981' },
              { label: 'Free vs Pro (Active)', value: `${stats.free} / ${stats.pro}`, sub: 'community / paid', color: '#4f46e5' },
              { label: 'Draft / Hidden', value: stats.draft, sub: `${stats.needsCleanup} flagged legacy`, color: '#f59e0b' },
              { label: 'Pro Builder Businesses', value: totalBuilderBusinesses, sub: 'active subscriptions', color: '#0ea5e9' }
            ].map((k) => (
              <div
                key={k.label}
                style={{
                  backgroundColor: cardBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '14px',
                  padding: '0.95rem 1.15rem'
                }}
              >
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: textMuted }}>{k.label}</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 900, color: k.color, marginTop: '0.2rem' }}>{k.value}</div>
                <div style={{ fontSize: '0.72rem', color: textMuted, marginTop: '0.1rem' }}>{k.sub}</div>
              </div>
            ))}
          </div>

          {/* Single Compact Toolbar */}
          <div
            style={{
              backgroundColor: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '14px',
              padding: '0.85rem 1rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem'
            }}
          >
            {/* Category Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
              {CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    style={{
                      padding: '0.4rem 0.8rem',
                      borderRadius: '8px',
                      border: active ? 'none' : `1px solid ${borderCol}`,
                      backgroundColor: active ? '#4f46e5' : subtleBg,
                      color: active ? '#ffffff' : textMuted,
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {cat === 'ALL' ? 'All Sections' : cat}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} color={textMuted} style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search blocks..."
                  style={{
                    padding: '0.42rem 0.7rem 0.42rem 2rem',
                    borderRadius: '8px',
                    border: `1px solid ${inputBorder}`,
                    backgroundColor: inputBg,
                    color: textMain,
                    fontSize: '0.78rem',
                    width: '185px'
                  }}
                />
              </div>

              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                style={{ padding: '0.42rem 0.65rem', borderRadius: '8px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.78rem' }}
              >
                <option value="ALL">All Tiers</option>
                <option value="FREE">Free Only</option>
                <option value="PRO">Pro Only</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: '0.42rem 0.65rem', borderRadius: '8px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.78rem' }}
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active (Live)</option>
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="CLEANUP">Needs Cleanup</option>
              </select>

              <div style={{ display: 'inline-flex', border: `1px solid ${borderCol}`, borderRadius: '8px', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                  style={{
                    padding: '0.42rem 0.55rem',
                    border: 'none',
                    backgroundColor: viewMode === 'grid' ? '#4f46e5' : subtleBg,
                    color: viewMode === 'grid' ? '#ffffff' : textMuted,
                    cursor: 'pointer'
                  }}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  title="Table View"
                  style={{
                    padding: '0.42rem 0.55rem',
                    border: 'none',
                    backgroundColor: viewMode === 'table' ? '#4f46e5' : subtleBg,
                    color: viewMode === 'table' ? '#ffffff' : textMuted,
                    cursor: 'pointer'
                  }}
                >
                  <ListIcon size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Grid OR Table Catalog */}
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: textMuted }}>Loading block catalog...</div>
          ) : viewMode === 'grid' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1rem' }}>
              {filteredBlocks.map((block) => {
                const usedCount = usageStats[block.blockKey] || 0;
                const isActive = block.status === 'ACTIVE';
                return (
                  <div
                    key={block.blockKey}
                    style={{
                      backgroundColor: cardBg,
                      border: `1px solid ${block.isDemoNeedsCleanup && isActive ? '#f59e0b' : borderCol}`,
                      borderRadius: '14px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      opacity: isActive ? 1 : 0.85
                    }}
                  >
                    <div style={{ position: 'relative' }}>
                      <ScaledBlockThumbnail blockDef={block} />
                      <div style={{ position: 'absolute', top: '0.5rem', left: '0.5rem', display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.64rem',
                            fontWeight: 800,
                            padding: '0.18rem 0.48rem',
                            borderRadius: '6px',
                            backgroundColor: 'rgba(15,23,42,0.82)',
                            color: '#ffffff'
                          }}
                        >
                          {block.category}
                        </span>
                        {block.isDemoNeedsCleanup && (
                          <span
                            style={{
                              fontSize: '0.64rem',
                              fontWeight: 800,
                              padding: '0.18rem 0.48rem',
                              borderRadius: '6px',
                              backgroundColor: '#f59e0b',
                              color: '#0f172a',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.2rem'
                            }}
                          >
                            <AlertTriangle size={10} /> LEGACY DEMO
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ padding: '0.9rem 1rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                        <div>
                          <div style={{ fontSize: '0.92rem', fontWeight: 800, color: textMain }}>{block.name}</div>
                          <div style={{ fontSize: '0.72rem', color: textMuted }}>{block.title}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickUpdateBlock(block, { isPremium: !block.isPremium })}
                          title="Click to toggle Free / Pro"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            padding: '0.22rem 0.55rem',
                            borderRadius: '999px',
                            border: `1px solid ${block.isPremium ? '#f59e0b' : '#10b981'}`,
                            backgroundColor: block.isPremium
                              ? isDark ? 'rgba(245,158,11,0.16)' : '#fffbeb'
                              : isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5',
                            color: block.isPremium
                              ? isDark ? '#fbbf24' : '#b45309'
                              : isDark ? '#34d399' : '#047857',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            flexShrink: 0
                          }}
                        >
                          {block.isPremium ? <Lock size={10} /> : <Unlock size={10} />}
                          {block.isPremium ? 'PRO' : 'FREE'}
                        </button>
                      </div>

                      <p style={{ margin: 0, fontSize: '0.76rem', color: textMuted, lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {block.description}
                      </p>

                      <div style={{ marginTop: 'auto', paddingTop: '0.6rem', borderTop: `1px solid ${borderCol}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <button
                            type="button"
                            onClick={() => handleQuickUpdateBlock(block, { status: isActive ? 'DRAFT' : 'ACTIVE' })}
                            style={{
                              padding: '0.22rem 0.55rem',
                              borderRadius: '6px',
                              border: `1px solid ${isActive ? '#10b981' : inputBorder}`,
                              backgroundColor: isActive ? (isDark ? 'rgba(16,185,129,0.15)' : '#dcfce7') : subtleBg,
                              color: isActive ? (isDark ? '#34d399' : '#166534') : textMuted,
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {isActive ? '● Active' : '○ Draft'}
                          </button>
                          <span style={{ fontSize: '0.7rem', color: textMuted }}>{usedCount} sites</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setInspectingBlock(block)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            padding: '0.36rem 0.72rem',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: isDark ? '#1e293b' : '#eef2ff',
                            color: isDark ? '#e2e8f0' : '#4338ca',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          <Sliders size={12} /> Configure
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '14px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ backgroundColor: subtleBg, borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Block</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Category</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Tier</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Used By</th>
                    <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBlocks.map((block) => {
                    const isActive = block.status === 'ACTIVE';
                    return (
                      <tr key={block.blockKey} style={{ borderBottom: `1px solid ${borderCol}` }}>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 800, color: textMain, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            {block.name}
                            {block.isDemoNeedsCleanup && (
                              <span style={{ fontSize: '0.62rem', padding: '0.1rem 0.4rem', borderRadius: '5px', backgroundColor: '#f59e0b', color: '#0f172a', fontWeight: 800 }}>
                                LEGACY
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: textMuted }}>{block.blockKey} — {block.title}</div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: textMuted, fontWeight: 700 }}>{block.category}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <button
                            type="button"
                            onClick={() => handleQuickUpdateBlock(block, { isPremium: !block.isPremium })}
                            style={{
                              padding: '0.22rem 0.6rem',
                              borderRadius: '999px',
                              border: `1px solid ${block.isPremium ? '#f59e0b' : '#10b981'}`,
                              backgroundColor: 'transparent',
                              color: block.isPremium ? '#d97706' : '#059669',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {block.isPremium ? 'PRO' : 'FREE'}
                          </button>
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <button
                            type="button"
                            onClick={() => handleQuickUpdateBlock(block, { status: isActive ? 'DRAFT' : 'ACTIVE' })}
                            style={{
                              padding: '0.22rem 0.6rem',
                              borderRadius: '6px',
                              border: `1px solid ${isActive ? '#10b981' : inputBorder}`,
                              backgroundColor: 'transparent',
                              color: isActive ? '#059669' : textMuted,
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            {isActive ? 'ACTIVE' : 'DRAFT'}
                          </button>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: textMuted }}>{usageStats[block.blockKey] || 0} sites</td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => setInspectingBlock(block)}
                            style={{
                              padding: '0.38rem 0.75rem',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: '#4f46e5',
                              color: '#fff',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Configure
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          VIEW 2: STARTER TEMPLATES
      ===================================================================== */}
      {normalizedView === 'templates' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
          {allTemplates.map((tpl) => {
            const heroDef = allBlocks.find((b) => b.blockKey === tpl.blocks?.hero) || allBlocks.find((b) => b.blockKey === 'hero-5');
            return (
              <div
                key={tpl.blockKey}
                style={{
                  backgroundColor: cardBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '14px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                {heroDef && <ScaledBlockThumbnail blockDef={heroDef} />}
                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 900, padding: '0.18rem 0.5rem', borderRadius: '6px', backgroundColor: isDark ? 'rgba(99,102,241,0.2)' : '#e0e7ff', color: isDark ? '#a5b4fc' : '#4338ca' }}>
                      {tpl.badge || 'TEMPLATE'}
                    </span>
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: tpl.isPremium ? '#d97706' : '#059669' }}>
                      {tpl.isPremium ? 'PRO' : 'FREE'}
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: textMain }}>{tpl.name}</h3>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: textMuted, lineHeight: 1.5 }}>{tpl.description}</p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.2rem' }}>
                    {Object.entries(tpl.blocks || {}).map(([slot, key]) => (
                      <span
                        key={slot}
                        style={{
                          fontSize: '0.68rem',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                          backgroundColor: subtleBg,
                          border: `1px solid ${borderCol}`,
                          color: textMuted,
                          fontFamily: 'monospace'
                        }}
                      >
                        {slot}: {key}
                      </span>
                    ))}
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: `1px solid ${borderCol}` }}>
                    <button
                      type="button"
                      onClick={() => setComposerModal({ mode: 'template', template: tpl })}
                      style={{
                        width: '100%',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                        padding: '0.6rem',
                        borderRadius: '9px',
                        border: 'none',
                        backgroundColor: '#4f46e5',
                        color: '#ffffff',
                        fontSize: '0.8rem',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      <Edit3 size={14} /> Edit in Full-Screen Composer
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          VIEW 3: ACCESS & PLANS (WIRED TO /api/admin/businesses/:id/builder-access)
      ===================================================================== */}
      {normalizedView === 'access' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              backgroundColor: cardBg,
              border: `1px solid ${borderCol}`,
              borderRadius: '14px',
              padding: '0.9rem 1.1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <ShieldCheck size={18} color="#4f46e5" />
              <span style={{ fontSize: '0.86rem', fontWeight: 700, color: textMain }}>
                {totalBuilderBusinesses} businesses currently have Pro Modular Builder access
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} color={textMuted} style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={businessSearch}
                  onChange={(e) => setBusinessSearch(e.target.value)}
                  placeholder="Search business or email..."
                  style={{
                    padding: '0.45rem 0.7rem 0.45rem 2rem',
                    borderRadius: '8px',
                    border: `1px solid ${inputBorder}`,
                    backgroundColor: inputBg,
                    color: textMain,
                    fontSize: '0.8rem',
                    width: '230px'
                  }}
                />
              </div>
              <select
                value={businessFilter}
                onChange={(e) => setBusinessFilter(e.target.value)}
                style={{ padding: '0.45rem 0.7rem', borderRadius: '8px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.8rem' }}
              >
                <option value="ALL">All Businesses</option>
                <option value="PRO">Pro 3999 Enabled</option>
                <option value="STANDARD">Standard Single-Page</option>
              </select>
            </div>
          </div>

          <div style={{ backgroundColor: cardBg, border: `1px solid ${borderCol}`, borderRadius: '14px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ backgroundColor: subtleBg, borderBottom: `1px solid ${borderCol}`, color: textMuted, fontSize: '0.72rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '0.75rem 1rem' }}>Business</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Owner</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Builder Tier</th>
                  <th style={{ padding: '0.75rem 1rem' }}>Plan</th>
                  <th style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBusinesses.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '2rem', textAlign: 'center', color: textMuted }}>
                      No matching businesses found.
                    </td>
                  </tr>
                ) : (
                  filteredBusinesses.map((bus) => {
                    const hasPro = Boolean(bus.hasAdvancedBuilder);
                    return (
                      <tr key={bus.id} style={{ borderBottom: `1px solid ${borderCol}` }}>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <div style={{ fontWeight: 800, color: textMain }}>{bus.name}</div>
                          <div style={{ fontSize: '0.72rem', color: textMuted }}>{bus.city || '—'}</div>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: textMuted }}>{bus.owner?.email || 'Unassigned'}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              padding: '0.22rem 0.6rem',
                              borderRadius: '999px',
                              backgroundColor: hasPro
                                ? isDark ? 'rgba(99,102,241,0.2)' : '#e0e7ff'
                                : subtleBg,
                              color: hasPro ? (isDark ? '#a5b4fc' : '#4338ca') : textMuted
                            }}
                          >
                            {hasPro ? 'Pro 3999 Studio' : 'Single-Page Standard'}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: textMuted, fontWeight: 600 }}>
                          {hasPro ? bus.builderPlan || 'LIFETIME' : '—'}
                        </td>
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                          {hasPro ? (
                            <button
                              type="button"
                              onClick={() => handleToggleBusinessAccess(bus, false)}
                              style={{
                                padding: '0.38rem 0.78rem',
                                borderRadius: '8px',
                                border: '1px solid #ef4444',
                                backgroundColor: 'transparent',
                                color: '#ef4444',
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                cursor: 'pointer'
                              }}
                            >
                              Revoke Pro
                            </button>
                          ) : (
                            <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                              <button
                                type="button"
                                onClick={() => handleToggleBusinessAccess(bus, true, 'ANNUAL')}
                                style={{
                                  padding: '0.38rem 0.68rem',
                                  borderRadius: '8px',
                                  border: `1px solid ${inputBorder}`,
                                  backgroundColor: subtleBg,
                                  color: textMain,
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Grant 1 Yr
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleBusinessAccess(bus, true, 'LIFETIME')}
                                style={{
                                  padding: '0.38rem 0.75rem',
                                  borderRadius: '8px',
                                  border: 'none',
                                  backgroundColor: '#10b981',
                                  color: '#ffffff',
                                  fontSize: '0.74rem',
                                  fontWeight: 800,
                                  cursor: 'pointer'
                                }}
                              >
                                Grant Lifetime
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full-Screen 3999 Composer Modal (Templates & Business Owner Preview) */}
      {composerModal && (
        <TemplateComposerModal
          mode={composerModal.mode}
          template={composerModal.template}
          allBlocks={allBlocks}
          onSaveTemplate={handleSaveTemplate}
          onClose={() => setComposerModal(null)}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            right: '1.5rem',
            zIndex: 10100,
            padding: '0.7rem 1.1rem',
            borderRadius: '10px',
            backgroundColor: toast.type === 'error' ? '#dc2626' : '#059669',
            color: '#fff',
            fontSize: '0.82rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            boxShadow: '0 10px 25px rgba(0,0,0,0.25)'
          }}
        >
          <CheckCircle size={15} /> {toast.message}
        </div>
      )}
    </div>
  );
}
