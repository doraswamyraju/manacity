import React, { useState } from 'react';
import {
  Activity,
  Users,
  Building2,
  Database,
  CreditCard,
  List,
  ChevronDown,
  ChevronRight,
  Pin,
  PinOff,
  FileText,
  Settings,
  Zap,
  FolderTree,
  Wrench,
  Package,
  Link,
  Globe,
  MapPin,
  Search,
  Star,
  Sparkles,
  ShieldCheck,
  Share2,
  Layers,
  Compass,
  Code2
} from 'lucide-react';

function SuperAdminSidebar({
  activeTab,
  setActiveTab,
  metrics,
  isPinned,
  setIsPinned,
  isHovered,
  setIsHovered,
  theme
}) {
  // Submenu accordion toggle state (auto-expand parent on load if activeTab is a sub-item)
  const [openSubmenu, setOpenSubmenu] = useState(() => {
    if (activeTab && (activeTab.startsWith('website-') || activeTab === 'website-builder')) return 'website-builder';
    if (activeTab && activeTab.startsWith('lms')) return 'lms';
    if (activeTab && (activeTab.startsWith('library') || activeTab === 'catalog')) return 'library';
    if (activeTab && (activeTab.startsWith('url-') || activeTab === 'url-settings')) return 'url-settings';
    if (activeTab && (activeTab.startsWith('aggregator-') || activeTab === 'aggregator-control')) return 'aggregator-control';
    return null;
  });


  const isExpanded = isPinned || isHovered;
  const isDark = theme === 'dark';

  const menuItems = [
    { id: 'overview', label: 'Platform Overview', icon: Activity, badge: null, color: '#818cf8' },
    {
      id: 'aggregator-control',
      label: 'Directory Aggregator',
      icon: Building2,
      color: '#34d399',
      badge: 'LIVE',
      subItems: [
        { id: 'aggregator-overview', label: 'Directory Overview', icon: Activity },
        { id: 'aggregator-listings', label: 'Listings & Verified', icon: ShieldCheck },
        { id: 'aggregator-sponsored', label: 'Sponsored Positions', icon: Star },
        { id: 'aggregator-categories', label: 'Categories & Banners', icon: Sparkles },
        { id: 'aggregator-leads', label: 'Get Quote Inquiries', icon: Zap }
      ]
    },
    { id: 'users', label: 'User Directory', icon: Users, badge: metrics?.totalUsers, color: '#38bdf8' },

    { id: 'businesses', label: 'Business Directory', icon: Building2, badge: metrics?.totalBusinessGroups || metrics?.totalLocations, color: '#34d399' },
    { id: 'quick-bookings', label: 'Quick Bookings Dispatch', icon: Zap, badge: 'LIVE', color: '#fbbf24' },
    { id: 'referrals-admin', label: 'Referral Program', icon: Share2, badge: 'PRO', color: '#34d399' },
    {
      id: 'website-builder',
      label: 'Website Builder Studio',
      icon: Compass,
      color: '#818cf8',
      badge: '3999',
      subItems: [
        { id: 'website-studio-composer', label: '3-Column Studio', icon: Compass },
        { id: 'website-studio-library', label: 'Component Tiers', icon: Layers },
        { id: 'website-studio-sandbox', label: 'Code & Props Sandbox', icon: Code2 },
        { id: 'website-studio-businesses', label: 'Builder Permissions', icon: Users }
      ]
    },
    {
      id: 'library',
      label: 'Library Management',
      icon: Database,
      color: '#c084fc',
      badge: null,
      subItems: [
        { id: 'library-overview', label: 'Overview', icon: Zap },
        { id: 'library-services', label: 'Services Library', icon: Wrench },
        { id: 'library-products', label: 'Products Library', icon: Package },
        { id: 'library-categories', label: 'Categories', icon: FolderTree },
        { id: 'library-attributes', label: 'Attributes', icon: Settings },
        { id: 'library-tags', label: 'Tags & Labels', icon: FileText },
        { id: 'library-units', label: 'Units & Pricing', icon: CreditCard },
        { id: 'library-media', label: 'Media Library', icon: List },
        { id: 'library-blocks', label: 'Website Blocks & Layouts', icon: Layers }
      ]
    },
    {
      id: 'lms',
      label: 'LMS (Lead System)',
      icon: FolderTree,
      color: '#f59e0b',
      badge: 'PRO',
      subItems: [
        { id: 'lms-all', label: 'All Leads', icon: Zap },
        { id: 'lms-reports', label: 'Leads Report', icon: FileText },
        { id: 'lms-settings', label: 'Lead Settings', icon: Settings },
        { id: 'lms-subscriptions', label: 'Lead Subscriptions', icon: CreditCard }
      ]
    },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard, badge: null, color: '#fbbf24' },
    {
      id: 'url-settings',
      label: 'URL & SEO Settings',
      icon: Link,
      color: '#38bdf8',
      badge: null,
      subItems: [
        { id: 'url-preview', label: 'URL Preview Sandbox', icon: Globe },
        { id: 'url-permalinks', label: 'Permalink Patterns', icon: Link },
        { id: 'url-cities', label: 'City Slugs & Regions', icon: MapPin },
        { id: 'url-seo', label: 'SEO & Canonical Meta', icon: Search }
      ]
    },
    { id: 'logs', label: 'Audit Logs', icon: List, badge: null, color: '#f472b6' }
  ];



  const handleParentClick = (item) => {
    if (item.subItems) {
      const willBeOpen = openSubmenu !== item.id;
      setOpenSubmenu(willBeOpen ? item.id : null);
      if (willBeOpen && item.subItems.length > 0 && (!activeTab || !activeTab.startsWith(item.id.replace('-settings', '')))) {
        setActiveTab(item.subItems[0].id);
      }
    } else {
      setOpenSubmenu(null);
      setActiveTab(item.id);
    }
  };


  const handleSubItemClick = (subId) => {
    setActiveTab(subId);
  };

  const sidebarBg = isDark ? '#090d16' : '#f1f5f9';

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        ...sidebarStyle,
        width: isExpanded ? '270px' : '76px',
        backgroundColor: sidebarBg,
        borderRight: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #cbd5e1',
        color: isDark ? '#fff' : '#0f172a',
        boxShadow: isExpanded
          ? (isDark ? '4px 0 25px rgba(0, 0, 0, 0.5)' : '4px 0 20px rgba(0, 0, 0, 0.06)')
          : 'none'
      }}
    >
      {/* ManaCity Brand & Logo Header */}
      <div style={{
        padding: '1.25rem 1rem',
        borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: isExpanded ? 'space-between' : 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <img
            src="/logo.png"
            alt="ManaCity Logo"
            style={{
              height: '32px',
              maxWidth: '36px',
              objectFit: 'contain',
              flexShrink: 0
            }}
          />
          {isExpanded && (
            <div>
              <h1 style={{ fontSize: '1.15rem', fontWeight: 900, color: isDark ? '#fff' : '#0f172a', margin: 0, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
                ManaCity <span className="gradient-text">Admin</span>
              </h1>
              <span style={{ fontSize: '0.68rem', color: isDark ? '#a5b4fc' : '#4338ca', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 800 }}>
                Super Admin SPA
              </span>
            </div>
          )}
        </div>

        {/* Pin Sidebar Toggle */}
        {isExpanded && (
          <button
            onClick={() => setIsPinned(!isPinned)}
            title={isPinned ? "Unpin sidebar (Auto-collapse on exit)" : "Pin sidebar (Always open)"}
            style={{
              backgroundColor: isPinned ? (isDark ? 'rgba(99, 102, 241, 0.2)' : 'rgba(99, 102, 241, 0.15)') : 'transparent',
              border: 'none',
              borderRadius: '6px',
              padding: '0.35rem',
              cursor: 'pointer',
              color: isPinned ? (isDark ? '#818cf8' : '#4338ca') : (isDark ? '#64748b' : '#94a3b8')
            }}
          >
            {isPinned ? <Pin size={16} /> : <PinOff size={16} />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav style={{ flex: 1, padding: '1rem 0.65rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', overflowY: 'auto' }}>
        {isExpanded && (
          <div style={{ fontSize: '0.68rem', fontWeight: 800, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '0 0.5rem 0.35rem 0.5rem' }}>
            Navigation Modules
          </div>
        )}

        {menuItems.map(item => {
          const Icon = item.icon;
          const isSubOpen = openSubmenu === item.id;
          
          const isDirectActive = activeTab === item.id;
          const isChildActive = item.subItems && item.subItems.some(sub => activeTab === sub.id);
          const isParentActive = isDirectActive || isChildActive;

          return (
            <div key={item.id} style={{ display: 'flex', flexDirection: 'column' }}>
              <button
                onClick={() => handleParentClick(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 0.75rem',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontSize: '0.88rem',
                  textAlign: 'left',
                  transition: 'all 0.2s ease',
                  border: isParentActive
                    ? (isDark ? '1px solid rgba(99, 102, 241, 0.4)' : '1px solid rgba(99, 102, 241, 0.3)')
                    : '1px solid transparent',
                  backgroundColor: isParentActive
                    ? (isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(99, 102, 241, 0.1)')
                    : 'transparent',
                  color: isParentActive
                    ? (isDark ? '#ffffff' : '#4338ca')
                    : (isDark ? '#94a3b8' : '#475569'),
                  fontWeight: isParentActive ? 700 : 500
                }}
                title={!isExpanded ? item.label : undefined}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    padding: '0.4rem',
                    borderRadius: '8px',
                    backgroundColor: isParentActive
                      ? (isDark ? 'rgba(99, 102, 241, 0.35)' : '#4338ca')
                      : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#e2e8f0'),
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Icon size={18} color={isParentActive ? '#fff' : (isDark ? item.color : '#475569')} />
                  </div>
                  {isExpanded && <span style={{ fontSize: '0.88rem', whiteSpace: 'nowrap' }}>{item.label}</span>}
                </div>

                {isExpanded && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    {item.badge && (
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        padding: '0.15rem 0.45rem',
                        borderRadius: '10px',
                        backgroundColor: isParentActive ? (isDark ? '#6366f1' : '#4338ca') : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'),
                        color: isParentActive ? '#fff' : (isDark ? '#94a3b8' : '#475569')
                      }}>
                        {item.badge}
                      </span>
                    )}
                    {item.subItems && (
                      isSubOpen ? <ChevronDown size={15} color={isDark ? '#94a3b8' : '#64748b'} /> : <ChevronRight size={15} color={isDark ? '#94a3b8' : '#64748b'} />
                    )}
                  </div>
                )}
              </button>

              {/* Submenu Inner Options: Expanded ONLY when openSubmenu matches this parent AND sidebar is expanded */}
              {isExpanded && item.subItems && isSubOpen && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.2rem',
                  paddingLeft: '1.75rem',
                  marginTop: '0.25rem',
                  marginBottom: '0.25rem',
                  borderLeft: isDark ? '2px solid rgba(99, 102, 241, 0.3)' : '2px solid #cbd5e1'
                }}>
                  {item.subItems.map(sub => {
                    const SubIcon = sub.icon;
                    const isSubActive = activeTab === sub.id;

                    return (
                      <button
                        key={sub.id}
                        onClick={() => handleSubItemClick(sub.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.6rem',
                          padding: '0.5rem 0.65rem',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: isSubActive
                            ? (isDark ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.12)')
                            : 'transparent',
                          color: isSubActive
                            ? (isDark ? '#818cf8' : '#4338ca')
                            : (isDark ? '#94a3b8' : '#64748b'),
                          fontWeight: isSubActive ? 700 : 500,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <SubIcon size={14} color={isSubActive ? (isDark ? '#818cf8' : '#4338ca') : (isDark ? '#94a3b8' : '#64748b')} />
                        <span>{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Pin Status */}
      {isExpanded && (
        <div style={{
          padding: '0.85rem 1rem',
          borderTop: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #e2e8f0',
          backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#e2e8f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontSize: '0.72rem', color: isDark ? '#94a3b8' : '#475569', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Pin size={12} color={isPinned ? '#818cf8' : '#94a3b8'} />
            {isPinned ? 'Sidebar Locked' : 'Hover Auto-Expand'}
          </span>
        </div>
      )}
    </aside>
  );
}

const sidebarStyle = {
  display: 'flex',
  flexDirection: 'column',
  height: '100vh',
  position: 'sticky',
  top: 0,
  zIndex: 50,
  transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.25s ease'
};

export default SuperAdminSidebar;
