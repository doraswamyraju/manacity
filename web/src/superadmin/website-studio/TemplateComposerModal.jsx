import React, { useState, useMemo } from 'react';
import { X, Save, Check, Eye, Lock, Unlock, Search, ChevronRight } from 'lucide-react';
import SectionNavbar from '../../builder/SectionNavbar.jsx';
import BlockRenderer from '../../builder/BlockRenderer.jsx';
import LivePreviewPane from '../../builder/LivePreviewPane.jsx';

export default function TemplateComposerModal({
  mode = 'preview', // 'preview' | 'template'
  template = null,
  allBlocks = [],
  onSaveTemplate,
  onClose
}) {
  const activeBlocksOnly = useMemo(
    () => allBlocks.filter((b) => b.status === 'ACTIVE'),
    [allBlocks]
  );

  const findBlock = (key, fallbackCat) =>
    allBlocks.find((b) => b.blockKey === key) ||
    activeBlocksOnly.find((b) => b.category === fallbackCat) ||
    allBlocks.find((b) => b.category === fallbackCat) ||
    null;

  const [templateName, setTemplateName] = useState(template?.name || 'New Starter Template');
  const [templateDesc, setTemplateDesc] = useState(template?.description || '');
  const [templateBadge, setTemplateBadge] = useState(template?.badge || 'CUSTOM');
  const [templateIsPremium, setTemplateIsPremium] = useState(Boolean(template?.isPremium));
  const [saving, setSaving] = useState(false);

  const [activeSection, setActiveSection] = useState('HEADER');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBlocks, setSelectedBlocks] = useState({
    header: findBlock(template?.blocks?.header || 'header-1', 'HEADER'),
    hero: findBlock(template?.blocks?.hero || 'hero-5', 'HERO'),
    aboutUs: findBlock(template?.blocks?.aboutUs || 'about-1', 'ABOUT'),
    services: findBlock(template?.blocks?.services || 'services-1', 'SERVICES')
  });

  const secKeyMap = { HEADER: 'header', HERO: 'hero', ABOUT: 'aboutUs', SERVICES: 'services' };
  const currentSecKey = secKeyMap[activeSection] || 'header';
  const currentSelected = selectedBlocks[currentSecKey];

  const sectionBlocks = useMemo(() => {
    return activeBlocksOnly.filter((b) => {
      if (b.category !== activeSection) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        (b.title || '').toLowerCase().includes(q) ||
        b.blockKey.toLowerCase().includes(q)
      );
    });
  }, [activeBlocksOnly, activeSection, searchQuery]);

  const handleSave = async () => {
    if (!onSaveTemplate) return;
    setSaving(true);
    try {
      const slug =
        template?.blockKey ||
        `tpl-${templateName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || Date.now()}`;
      await onSaveTemplate({
        blockKey: slug,
        name: templateName.trim() || 'Untitled Template',
        description: templateDesc.trim(),
        badge: templateBadge.trim() || 'CUSTOM',
        isPremium: templateIsPremium,
        status: 'ACTIVE',
        blocks: {
          header: selectedBlocks.header?.blockKey || 'header-1',
          hero: selectedBlocks.hero?.blockKey || 'hero-5',
          aboutUs: selectedBlocks.aboutUs?.blockKey || 'about-1',
          services: selectedBlocks.services?.blockKey || 'services-1'
        }
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = () => {
    const order = ['HEADER', 'HERO', 'ABOUT', 'SERVICES'];
    const idx = order.indexOf(activeSection);
    setActiveSection(order[(idx + 1) % order.length]);
  };

  return (
    <div className="fixed inset-0 z-[10050] bg-gray-100 flex flex-col">
      {/* Full-Screen Header Bar */}
      <div className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between gap-4 border-b border-slate-700 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="px-2.5 py-1 rounded-md bg-indigo-600 text-[11px] font-bold uppercase tracking-wider shrink-0">
            {mode === 'template' ? 'Template Composer' : 'Business Owner Preview'}
          </div>
          {mode === 'template' ? (
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Template name"
                className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-1.5 text-sm font-bold text-white w-56"
              />
              <input
                type="text"
                value={templateBadge}
                onChange={(e) => setTemplateBadge(e.target.value)}
                placeholder="Badge (e.g. POPULAR)"
                className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 w-32"
              />
              <button
                type="button"
                onClick={() => setTemplateIsPremium((p) => !p)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  templateIsPremium
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}
              >
                {templateIsPremium ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                {templateIsPremium ? 'PRO' : 'FREE'}
              </button>
            </div>
          ) : (
            <span className="text-sm text-slate-300 inline-flex items-center gap-1.5 truncate">
              <Eye className="w-4 h-4 text-indigo-400" />
              Showing only <strong>{activeBlocksOnly.length} ACTIVE</strong> blocks visible to Business Owners
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'template' && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>
      </div>

      {/* Full-Viewport 3999 3-Column Composer */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden">
        <div className="col-span-12 lg:col-span-8 xl:col-span-9 p-6 overflow-y-auto bg-gray-100">
          <div className="max-w-5xl mx-auto">
            {mode === 'template' && (
              <div className="mb-4">
                <input
                  type="text"
                  value={templateDesc}
                  onChange={(e) => setTemplateDesc(e.target.value)}
                  placeholder="Short description of who this starter template is ideal for..."
                  className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-800"
                />
              </div>
            )}

            <SectionNavbar
              activeSection={activeSection}
              onSelectSection={setActiveSection}
              onFinalize={mode === 'template' ? handleSave : onClose}
            />

            <div className="p-3 bg-white rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search active ${activeSection} blocks...`}
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-800 bg-white"
                />
              </div>
              <button
                type="button"
                onClick={handleSkip}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Skip Section
              </button>
            </div>

            <div className="space-y-6">
              {sectionBlocks.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center text-gray-500 text-sm">
                  No ACTIVE blocks in <strong>{activeSection}</strong>. Activate blocks from the Blocks Catalog first.
                </div>
              ) : (
                sectionBlocks.map((blockDef) => {
                  const isSelected = currentSelected?.blockKey === blockDef.blockKey;
                  return (
                    <div
                      key={blockDef.blockKey}
                      className={`bg-white rounded-2xl shadow-md overflow-hidden border-2 transition-all ${
                        isSelected ? 'border-indigo-500' : 'border-gray-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-gray-900 text-sm">{blockDef.name}</h3>
                            <span className="text-xs text-gray-500">— {blockDef.title}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                blockDef.isPremium
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {blockDef.isPremium ? 'PRO' : 'FREE'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedBlocks((prev) => ({ ...prev, [currentSecKey]: blockDef }))
                            }
                            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                              isSelected ? 'bg-emerald-600 text-white' : 'bg-green-500 hover:bg-green-600 text-white'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            {isSelected ? 'Selected' : 'Select'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBlocks((prev) => ({ ...prev, [currentSecKey]: blockDef }));
                              handleSkip();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Add & Next <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="relative h-72 overflow-y-auto bg-white text-slate-900">
                        <BlockRenderer
                          blockDef={blockDef}
                          content={blockDef.defaultData}
                          previewMode="desktop"
                          isPreview={true}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="hidden lg:block col-span-4 xl:col-span-3 h-full overflow-hidden">
          <LivePreviewPane pageStructure={selectedBlocks} />
        </div>
      </div>
    </div>
  );
}
