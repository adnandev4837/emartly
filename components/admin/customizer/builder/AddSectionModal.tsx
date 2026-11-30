'use client';

import React, { useState } from 'react';
import {
  X,
  Search,
  Plus,
  Square,
  Columns2,
  Columns3,
  Grid,
  PanelLeft,
  PanelRight,
  Sparkles,
  LayoutTemplate,
} from 'lucide-react';
import { BLANK_LAYOUT_PRESETS, BlankLayoutPreset } from '@/services/flexibleSectionHelper';
import { SECTION_REGISTRY } from '@/services/themeRegistry';
import { AdminPortal } from '@/components/admin/ui/AdminPortal';

interface AddSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddPrebuiltSection: (sectionType: string) => void;
  onAddBlankSection: (preset: BlankLayoutPreset) => void;
  templateName?: string;
  initialTab?: 'prebuilt' | 'blank';
}

export default function AddSectionModal({
  isOpen,
  onClose,
  onAddPrebuiltSection,
  onAddBlankSection,
  templateName = 'Homepage',
  initialTab = 'blank',
}: AddSectionModalProps) {
  const [activeTab, setActiveTab] = useState<'prebuilt' | 'blank'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Filter prebuilt sections
  const prebuiltSections = Object.values(SECTION_REGISTRY).filter((s) => {
    // Exclude fixed shell components and blank canvas
    if (s.isFixed || ['announcement-bar', 'header', 'footer', 'blank'].includes(s.type)) return false;
    // Exclude deprecated legacy sections (Custom Liquid, Custom Section Builder)
    if (s.isDeprecated || ['custom-liquid', 'custom-section'].includes(s.type)) return false;

    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCat =
      selectedCategory === 'all' ||
      (selectedCategory === 'custom' && (s.category === 'Custom' || s.type === 'custom-html' || s.type === 'multicolumn')) ||
      s.category?.toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCat;
  });

  const categories = ['all', 'Hero & Banners', 'Products & Collections', 'Text & Media', 'Social & Trust', 'Custom'];

  const getPresetIcon = (iconName: string) => {
    switch (iconName) {
      case 'Square':
        return <Square className="w-5 h-5 text-emerald-400" />;
      case 'Columns2':
        return <Columns2 className="w-5 h-5 text-emerald-400" />;
      case 'Columns3':
        return <Columns3 className="w-5 h-5 text-emerald-400" />;
      case 'Grid':
        return <Grid className="w-5 h-5 text-emerald-400" />;
      case 'PanelLeft':
        return <PanelLeft className="w-5 h-5 text-emerald-400" />;
      case 'PanelRight':
        return <PanelRight className="w-5 h-5 text-emerald-400" />;
      default:
        return <Plus className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <AdminPortal>
      <div className="customizer-theme-scope fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-[#1C1C1C] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 border-b border-[#2C2C2C] bg-[#141414] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Add Section</h3>
            <p className="text-xs text-gray-400">
              Add a flexible prebuilt template or start with a custom blank layout for &quot;{templateName}&quot;
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#2A2A2A] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation: Prebuilt Sections vs Blank Section */}
        <div className="flex border-b border-[#2C2C2C] bg-[#171717] px-4 pt-2 gap-2">
          <button
            onClick={() => setActiveTab('prebuilt')}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'prebuilt'
                ? 'border-emerald-500 text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <LayoutTemplate className="w-3.5 h-3.5 text-emerald-400" />
            <span>Prebuilt Sections ({prebuiltSections.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('blank')}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'blank'
                ? 'border-emerald-500 text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Blank Section (Custom Columns)</span>
          </button>
        </div>

        {/* TAB 1: PREBUILT SECTIONS */}
        {activeTab === 'prebuilt' && (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Search & Categories Bar */}
            <div className="p-3 border-b border-[#2C2C2C] bg-[#141414] space-y-2 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sections (hero, columns, products, image, reviews)..."
                  className="w-full bg-[#242424] border border-[#333] rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                      selectedCategory === cat
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#2A2A2A] text-gray-300 hover:bg-[#333]'
                    }`}
                  >
                    {cat === 'all' ? 'All Sections' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid of Prebuilt Sections */}
            <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 scrollbar-thin">
              {prebuiltSections.map((sec) => (
                <div
                  key={sec.type}
                  onClick={() => onAddPrebuiltSection(sec.type)}
                  className="p-3.5 rounded-xl border border-[#2E2E2E] bg-[#222] hover:border-emerald-500 hover:bg-[#282828] cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                        {sec.name}
                      </span>
                      <span className="text-[9px] uppercase font-semibold text-gray-400 bg-[#1A1A1A] px-2 py-0.5 rounded">
                        {sec.category || 'General'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed line-clamp-2">
                      {sec.description}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[10px] text-emerald-400 font-semibold pt-2 border-t border-[#333]">
                    <span>Add Prebuilt Section</span>
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: BLANK SECTION (CUSTOM COLUMNS BUILDER) */}
        {activeTab === 'blank' && (
          <div className="p-5 flex-1 overflow-y-auto space-y-4">
            <div className="text-left">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Select Starting Column Layout
              </h4>
              <p className="text-[11px] text-gray-400 mt-1">
                Choose a column preset below. You will be able to customize column widths, add elements, or change layout anytime.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BLANK_LAYOUT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => onAddBlankSection(preset)}
                  className="p-4 rounded-xl border border-[#2E2E2E] bg-[#222] hover:border-emerald-500 hover:bg-[#282828] cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      {getPresetIcon(preset.icon)}
                      <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                        {preset.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 leading-snug">
                      {preset.description}
                    </p>

                    {/* Visual Column Representation */}
                    <div className="flex gap-1.5 h-6 mt-3 bg-[#171717] p-1 rounded-md border border-[#2C2C2C]">
                      {preset.columns.length === 0 ? (
                        <div className="w-full h-full flex items-center justify-center text-[9px] text-gray-500 font-mono">
                          (Empty Canvas)
                        </div>
                      ) : (
                        preset.columns.map((c, i) => (
                          <div
                            key={i}
                            style={{ width: c.width }}
                            className="h-full bg-emerald-600/30 border border-emerald-500/40 rounded flex items-center justify-center text-[9px] text-emerald-300 font-mono"
                          >
                            {c.width}
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between text-[10px] text-emerald-400 font-semibold pt-2 border-t border-[#333]">
                    <span>Create Blank Section</span>
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    </AdminPortal>
  );
}
