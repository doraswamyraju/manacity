import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Sparkles, Tag, Eye, EyeOff, RefreshCw } from 'lucide-react';

export default function CategoryBannerModule({ isDark }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const cardStyle = {
    backgroundColor: isDark ? '#111827' : '#ffffff',
    border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '1.5rem',
    marginBottom: '1.5rem',
    boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 10px rgba(0,0,0,0.04)'
  };

  useEffect(() => {
    axios
      .get('/api/admin/categories')
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleHero = async (cat) => {
    try {
      await axios.put(`/api/admin/categories/${cat.id}`, { showInHero: !cat.showInHero });
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, showInHero: !cat.showInHero } : c))
      );
    } catch (err) {
      console.error('Toggle hero visibility failed:', err);
    }
  };

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Sparkles size={20} color="#c084fc" />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: isDark ? '#fff' : '#0f172a', margin: 0 }}>
            4. Homepage Hero Categories & Display Control ({categories.length})
          </h3>
        </div>
        <span style={{ fontSize: '0.75rem', color: isDark ? '#9ca3af' : '#64748b' }}>
          Click a tile to toggle Hero auto-scroll visibility (Full CRUD &amp; SEO under Library &gt; Categories)
        </span>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: isDark ? '#9ca3af' : '#64748b' }}>
          <RefreshCw size={14} className="animate-spin" /> Loading live categories...
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => toggleHero(cat)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: cat.showInHero
                  ? (isDark ? 'rgba(99,102,241,0.16)' : '#eff6ff')
                  : (isDark ? '#1f2937' : '#f8fafc'),
                border: cat.showInHero
                  ? '1px solid rgba(99,102,241,0.45)'
                  : (isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0'),
                padding: '0.45rem 0.85rem',
                borderRadius: '20px',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: isDark ? '#e2e8f0' : '#1e293b',
                cursor: 'pointer'
              }}
            >
              {cat.thumbnailUrl ? (
                <img
                  src={cat.thumbnailUrl}
                  alt=""
                  style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <Tag size={14} color="#c084fc" />
              )}
              <span>{cat.shortName || cat.name}</span>
              {cat.showInHero ? <Eye size={13} color="#34d399" /> : <EyeOff size={13} color="#94a3b8" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
