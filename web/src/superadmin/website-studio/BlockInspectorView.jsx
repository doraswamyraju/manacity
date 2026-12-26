import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Monitor,
  Tablet,
  Smartphone,
  Lock,
  Unlock,
  Check,
  Sliders,
  Code2,
  Settings2,
  AlertTriangle
} from 'lucide-react';
import BlockRenderer from '../../builder/BlockRenderer.jsx';

export default function BlockInspectorView({
  block,
  isDark,
  saving,
  onSave,
  onBack
}) {
  const [inspectorTab, setInspectorTab] = useState('general'); // 'general' | 'content' | 'json'
  const [previewMode, setPreviewMode] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'

  const [name, setName] = useState(block.name || '');
  const [description, setDescription] = useState(block.description || '');
  const [isPremium, setIsPremium] = useState(Boolean(block.isPremium));
  const [status, setStatus] = useState(block.status || 'ACTIVE');
  const [sortOrder, setSortOrder] = useState(block.sortOrder ?? 0);
  const [defaultData, setDefaultData] = useState({ ...(block.defaultData || {}) });
  const [jsonText, setJsonText] = useState(JSON.stringify(block.defaultData || {}, null, 2));
  const [jsonError, setJsonError] = useState('');

  const cardBg = isDark ? '#0f172a' : '#ffffff';
  const subtleBg = isDark ? '#020617' : '#f8fafc';
  const borderCol = isDark ? '#1e293b' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const inputBg = isDark ? '#0b1220' : '#ffffff';
  const inputBorder = isDark ? '#334155' : '#cbd5e1';

  const editableFields = useMemo(() => {
    return Object.entries(defaultData).filter(
      ([, v]) => typeof v === 'string' || typeof v === 'number'
    );
  }, [defaultData]);

  const handleFieldChange = (key, value) => {
    const next = { ...defaultData, [key]: value };
    setDefaultData(next);
    setJsonText(JSON.stringify(next, null, 2));
    setJsonError('');
  };

  const handleJsonChange = (val) => {
    setJsonText(val);
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setDefaultData(parsed);
        setJsonError('');
      } else {
        setJsonError('Props JSON must be an object ({ ... }).');
      }
    } catch (e) {
      setJsonError(e.message);
    }
  };

  const handleReset = () => {
    setName(block.name || '');
    setDescription(block.description || '');
    setIsPremium(Boolean(block.isPremium));
    setStatus(block.status || 'ACTIVE');
    setSortOrder(block.sortOrder ?? 0);
    setDefaultData({ ...(block.defaultData || {}) });
    setJsonText(JSON.stringify(block.defaultData || {}, null, 2));
    setJsonError('');
  };

  const handleSubmit = () => {
    if (jsonError) return;
    onSave({
      ...block,
      name: name.trim() || block.name,
      description: description.trim(),
      isPremium,
      status,
      sortOrder: Number(sortOrder) || 0,
      defaultData
    });
  };

  const previewWidth =
    previewMode === 'mobile' ? '390px' : previewMode === 'tablet' ? '768px' : '100%';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: 'calc(100vh - 130px)', minHeight: '640px' }}>
      {/* Clean Single Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          padding: '0.9rem 1.25rem',
          backgroundColor: cardBg,
          border: `1px solid ${borderCol}`,
          borderRadius: '14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.48rem 0.85rem',
              borderRadius: '9px',
              border: `1px solid ${inputBorder}`,
              backgroundColor: subtleBg,
              color: textMain,
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} /> Back to Catalog
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: textMain }}>
                {name || block.name}
              </h2>
              <span
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '0.16rem 0.5rem',
                  borderRadius: '6px',
                  backgroundColor: isDark ? 'rgba(99,102,241,0.18)' : '#e0e7ff',
                  color: isDark ? '#a5b4fc' : '#4338ca'
                }}
              >
                {block.category}
              </span>
              <code style={{ fontSize: '0.72rem', color: textMuted }}>{block.blockKey}</code>
            </div>
            <div style={{ fontSize: '0.76rem', color: textMuted, marginTop: '0.12rem' }}>
              Variant: {block.variant} — edits apply to all future business selections
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.52rem 0.9rem',
              borderRadius: '9px',
              border: `1px solid ${inputBorder}`,
              backgroundColor: 'transparent',
              color: textMuted,
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button
            type="button"
            disabled={saving || Boolean(jsonError)}
            onClick={handleSubmit}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.55rem 1.15rem',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: saving || jsonError ? '#64748b' : '#4f46e5',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 800,
              cursor: saving || jsonError ? 'not-allowed' : 'pointer'
            }}
          >
            <Save size={15} /> {saving ? 'Saving...' : 'Save Block'}
          </button>
        </div>
      </div>

      {/* Legacy Demo Warning Banner */}
      {block.isDemoNeedsCleanup && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.75rem 1rem',
            borderRadius: '11px',
            backgroundColor: isDark ? 'rgba(245,158,11,0.12)' : '#fffbeb',
            border: `1px solid ${isDark ? 'rgba(245,158,11,0.35)' : '#fcd34d'}`,
            color: isDark ? '#fcd34d' : '#92400e',
            fontSize: '0.8rem',
            fontWeight: 600
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
          <span>
            This component was flagged as a <strong>legacy 3999 demo/dashboard app</strong>. Keep status as <strong>DRAFT</strong> until its JSX is refactored into a standalone website section.
          </span>
        </div>
      )}

      {/* Split Workspace: 35% Inspector / 65% Full Live Preview */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'minmax(320px, 410px) 1fr', gap: '1rem', minHeight: 0 }}>
        {/* Left Inspector */}
        <div
          style={{
            backgroundColor: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: '14px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Inspector Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              borderBottom: `1px solid ${borderCol}`,
              backgroundColor: subtleBg
            }}
          >
            {[
              { id: 'general', label: 'General', icon: Settings2 },
              { id: 'content', label: 'Defaults', icon: Sliders },
              { id: 'json', label: 'Props JSON', icon: Code2 }
            ].map((t) => {
              const Icon = t.icon;
              const active = inspectorTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInspectorTab(t.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem',
                    padding: '0.78rem 0.5rem',
                    border: 'none',
                    borderBottom: active ? '2px solid #4f46e5' : '2px solid transparent',
                    backgroundColor: active ? cardBg : 'transparent',
                    color: active ? (isDark ? '#a5b4fc' : '#4f46e5') : textMuted,
                    fontSize: '0.78rem',
                    fontWeight: active ? 800 : 600,
                    cursor: 'pointer'
                  }}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {inspectorTab === 'general' && (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: textMuted, marginBottom: '0.35rem', textTransform: 'uppercase' }}>
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '0.58rem 0.75rem', borderRadius: '9px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.86rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: textMuted, marginBottom: '0.35rem', textTransform: 'uppercase' }}>
                    Short Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '0.58rem 0.75rem', borderRadius: '9px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.84rem', resize: 'vertical' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: textMuted, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Pricing Tier
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                    <button
                      type="button"
                      onClick={() => setIsPremium(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                        padding: '0.65rem',
                        borderRadius: '10px',
                        border: !isPremium ? '2px solid #10b981' : `1px solid ${inputBorder}`,
                        backgroundColor: !isPremium ? (isDark ? 'rgba(16,185,129,0.16)' : '#ecfdf5') : inputBg,
                        color: !isPremium ? (isDark ? '#34d399' : '#047857') : textMuted,
                        fontWeight: 800,
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}
                    >
                      <Unlock size={14} /> Free Tier
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPremium(true)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                        padding: '0.65rem',
                        borderRadius: '10px',
                        border: isPremium ? '2px solid #f59e0b' : `1px solid ${inputBorder}`,
                        backgroundColor: isPremium ? (isDark ? 'rgba(245,158,11,0.16)' : '#fffbeb') : inputBg,
                        color: isPremium ? (isDark ? '#fbbf24' : '#b45309') : textMuted,
                        fontWeight: 800,
                        fontSize: '0.8rem',
                        cursor: 'pointer'
                      }}
                    >
                      <Lock size={14} /> Pro (Paid)
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: textMuted, marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Catalog Visibility
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    style={{ width: '100%', padding: '0.58rem 0.75rem', borderRadius: '9px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.85rem' }}
                  >
                    <option value="ACTIVE">ACTIVE — Visible to Business Owners</option>
                    <option value="DRAFT">DRAFT — Hidden (Super Admin Only)</option>
                    <option value="ARCHIVED">ARCHIVED — Retired</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: textMuted, marginBottom: '0.35rem', textTransform: 'uppercase' }}>
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '0.58rem 0.75rem', borderRadius: '9px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.86rem' }}
                  />
                </div>
              </>
            )}

            {inspectorTab === 'content' && (
              <>
                {editableFields.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: textMuted, padding: '1rem 0' }}>
                    No simple text/number defaults defined yet. Use the <strong>Props JSON</strong> tab to add structured defaults.
                  </div>
                ) : (
                  editableFields.map(([key, val]) => {
                    const isLong = String(val).length > 55;
                    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
                    return (
                      <div key={key}>
                        <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: textMuted, marginBottom: '0.3rem' }}>
                          {label}
                        </label>
                        {isLong ? (
                          <textarea
                            rows={3}
                            value={val}
                            onChange={(e) => handleFieldChange(key, e.target.value)}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '0.55rem 0.75rem', borderRadius: '9px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.82rem' }}
                          />
                        ) : (
                          <input
                            type={typeof val === 'number' ? 'number' : 'text'}
                            value={val}
                            onChange={(e) =>
                              handleFieldChange(key, typeof val === 'number' ? Number(e.target.value) : e.target.value)
                            }
                            style={{ width: '100%', boxSizing: 'border-box', padding: '0.55rem 0.75rem', borderRadius: '9px', border: `1px solid ${inputBorder}`, backgroundColor: inputBg, color: textMain, fontSize: '0.82rem' }}
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </>
            )}

            {inspectorTab === 'json' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: 1 }}>
                <div style={{ fontSize: '0.76rem', color: textMuted }}>
                  Edit raw default props JSON. Live preview updates automatically when valid.
                </div>
                <textarea
                  value={jsonText}
                  onChange={(e) => handleJsonChange(e.target.value)}
                  style={{
                    flex: 1,
                    minHeight: '320px',
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '0.85rem',
                    borderRadius: '10px',
                    border: `1px solid ${jsonError ? '#ef4444' : inputBorder}`,
                    backgroundColor: '#020617',
                    color: '#34d399',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontSize: '0.78rem',
                    lineHeight: 1.5
                  }}
                />
                {jsonError ? (
                  <div style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: 700 }}>{jsonError}</div>
                ) : (
                  <div style={{ fontSize: '0.74rem', color: '#10b981', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Check size={14} /> Valid JSON
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Full Live Preview Pane */}
        <div
          style={{
            backgroundColor: cardBg,
            border: `1px solid ${borderCol}`,
            borderRadius: '14px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.65rem 1rem',
              borderBottom: `1px solid ${borderCol}`,
              backgroundColor: subtleBg
            }}
          >
            <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', color: textMuted }}>
              Live Component Preview
            </span>
            <div style={{ display: 'inline-flex', gap: '0.25rem', padding: '0.2rem', borderRadius: '8px', border: `1px solid ${borderCol}`, backgroundColor: cardBg }}>
              {[
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' }
              ].map((m) => {
                const Icon = m.icon;
                const active = previewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMode(m.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      padding: '0.32rem 0.65rem',
                      borderRadius: '6px',
                      border: 'none',
                      backgroundColor: active ? '#4f46e5' : 'transparent',
                      color: active ? '#ffffff' : textMuted,
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Icon size={13} /> {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              flex: 1,
              overflow: 'auto',
              padding: '1.25rem',
              backgroundColor: isDark ? '#0b1220' : '#f1f5f9',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-start'
            }}
          >
            <div
              style={{
                width: previewWidth,
                maxWidth: '100%',
                minHeight: '260px',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                borderRadius: '10px',
                border: `1px solid ${borderCol}`,
                boxShadow: '0 10px 30px rgba(15,23,42,0.12)',
                overflow: 'hidden',
                transition: 'width 0.2s ease'
              }}
            >
              <BlockRenderer
                blockDef={block}
                content={defaultData}
                previewMode={previewMode === 'mobile' ? 'mobile' : 'desktop'}
                isPreview={true}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
