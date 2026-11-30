'use client';

import React, { useState } from 'react';
import {
  ThemeSectionInstance,
  FlexibleColumn,
} from '@/types/theme';
import {
  Layers,
  Layout,
  Palette,
  Sliders,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Columns as ColumnsIcon,
  MoveHorizontal,
  MoveVertical,
  Monitor,
  Tablet,
  Smartphone,
  Eye,
  EyeOff,
} from 'lucide-react';
import ImageUploadField from '@/components/admin/ui/ImageUploadField';

interface SectionSettingsPanelProps {
  section: ThemeSectionInstance;
  columns: FlexibleColumn[];
  onUpdateSection: (updated: ThemeSectionInstance) => void;
  onSelectColumn: (colId: string, colIdx: number) => void;
  onAddColumn: () => void;
  onRemoveColumn: (colIdx: number) => void;
  onDuplicateColumn: (colIdx: number) => void;
  onReorderColumns: (fromIdx: number, toIdx: number) => void;
  onDeleteSection?: () => void;
}

export default function SectionSettingsPanel({
  section,
  columns,
  onUpdateSection,
  onSelectColumn,
  onAddColumn,
  onRemoveColumn,
  onDuplicateColumn,
  onReorderColumns,
  onDeleteSection,
}: SectionSettingsPanelProps) {
  // Elementor's signature 3 tabs
  const [activeTab, setActiveTab] = useState<'layout' | 'style' | 'advanced'>('layout');

  const s = section.settings || {};

  const updateSetting = (key: string, value: any) => {
    onUpdateSection({
      ...section,
      settings: {
        ...s,
        [key]: value,
      },
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#18181b] text-neutral-200">
      {/* Section Header */}
      <div className="p-4 border-b border-neutral-800 bg-[#121214]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                Section Settings
              </h3>
              <p className="text-sm font-medium text-white truncate max-w-[200px]">
                {s.title || s.heading || section.sectionType}
              </p>
            </div>
          </div>
          {onDeleteSection && (
            <button
              onClick={onDeleteSection}
              title="Delete Section"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Section Title Input */}
        <div className="mt-3">
          <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1 block">
            Section Label
          </label>
          <input
            type="text"
            value={s.title || s.heading || ''}
            onChange={(e) => updateSetting('title', e.target.value)}
            placeholder="e.g. Hero Section, Featured Story"
            className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Elementor 3 Tabs Header: Layout | Style | Advanced */}
      <div className="flex border-b border-neutral-800 bg-[#141416] p-1 gap-1 text-[11px] font-medium">
        <button
          onClick={() => setActiveTab('layout')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'layout'
              ? 'bg-neutral-800 text-white font-semibold'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Layout className="w-3.5 h-3.5 text-blue-400" />
          Layout
        </button>
        <button
          onClick={() => setActiveTab('style')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'style'
              ? 'bg-neutral-800 text-white font-semibold'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-purple-400" />
          Style
        </button>
        <button
          onClick={() => setActiveTab('advanced')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'advanced'
              ? 'bg-neutral-800 text-white font-semibold'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-amber-400" />
          Advanced
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* ========================================================= */}
        {/* TAB 1: LAYOUT */}
        {/* ========================================================= */}
        {activeTab === 'layout' && (
          <div className="space-y-5">
            {/* Columns Management in Section */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    Columns ({columns.length})
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Manage structure, order, and nested elements.
                  </p>
                </div>
                <button
                  onClick={onAddColumn}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer"
                >
                  Add Column
                </button>
              </div>

              {columns.length === 0 ? (
                <div className="py-6 text-center border-2 border-dashed border-neutral-700 rounded-xl bg-neutral-900/40 p-4">
                  <ColumnsIcon className="w-8 h-8 text-neutral-500 mx-auto mb-2" />
                  <p className="text-xs font-medium text-neutral-300">No columns yet</p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Add a column to start placing text, media, and widgets.
                  </p>
                  <button
                    onClick={onAddColumn}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    Add First Column
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {columns.map((col, idx) => {
                    const elementsCount = col.elements?.length || 0;
                    const colWidth = col.width || '50%';

                    return (
                      <div
                        key={col.id || `col-${idx}`}
                        className="group flex items-center justify-between p-3 rounded-xl bg-[#202024] border border-neutral-700/80 hover:border-emerald-500/60 transition-all cursor-pointer"
                        onClick={() => onSelectColumn(col.id, idx)}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-6 h-6 rounded-md bg-neutral-800 text-neutral-400 flex items-center justify-center text-[10px] font-bold">
                            #{idx + 1}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-white truncate">
                                {col.title || `Column ${idx + 1}`}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                                {colWidth}
                              </span>
                            </div>
                            <p className="text-[11px] text-neutral-400 mt-0.5">
                              {elementsCount} {elementsCount === 1 ? 'widget' : 'widgets'}
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => idx > 0 && onReorderColumns(idx, idx - 1)}
                            disabled={idx === 0}
                            title="Move Left / Up"
                            className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => idx < columns.length - 1 && onReorderColumns(idx, idx + 1)}
                            disabled={idx === columns.length - 1}
                            title="Move Right / Down"
                            className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDuplicateColumn(idx)}
                            title="Duplicate Column"
                            className="p-1 rounded text-neutral-400 hover:text-white"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onRemoveColumn(idx)}
                            title="Delete Column"
                            className="p-1 rounded text-neutral-400 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Container Width */}
            <div className="pt-2 border-t border-neutral-800">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Container Width
              </label>
              <div className="grid grid-cols-4 gap-1.5 text-xs">
                {[
                  { id: 'page', label: 'Boxed' },
                  { id: 'wide', label: 'Wide' },
                  { id: 'full', label: 'Full Width' },
                  { id: 'custom', label: 'Custom' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => updateSetting('sectionWidth', opt.id)}
                    className={`py-2 px-1 rounded-lg border text-center transition-all ${
                      (s.sectionWidth || 'page') === opt.id
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {s.sectionWidth === 'custom' && (
                <div className="mt-2">
                  <input
                    type="text"
                    value={s.customWidth || ''}
                    onChange={(e) => updateSetting('customWidth', e.target.value)}
                    placeholder="e.g. 1100px or 85%"
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
              )}
            </div>

            {/* Layout Direction */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Columns Direction
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => updateSetting('layout', 'row')}
                  className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                    (s.layout || 'row') === 'row'
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                      : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                  }`}
                >
                  <MoveHorizontal className="w-3.5 h-3.5" />
                  Horizontal Row
                </button>
                <button
                  onClick={() => updateSetting('layout', 'stack')}
                  className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                    s.layout === 'stack'
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                      : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                  }`}
                >
                  <MoveVertical className="w-3.5 h-3.5" />
                  Stacked
                </button>
              </div>
            </div>

            {/* Column Gap */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Column Gap / Spacing
              </label>
              <div className="grid grid-cols-5 gap-1 text-xs">
                {[
                  { id: 'none', label: '0px' },
                  { id: 'sm', label: '16px' },
                  { id: 'md', label: '24px' },
                  { id: 'lg', label: '40px' },
                  { id: 'xl', label: '64px' },
                ].map((g) => (
                  <button
                    key={g.id}
                    onClick={() => updateSetting('columnGap', g.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      (s.columnGap || 'md') === g.id
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-400'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Horizontal & Vertical Alignment */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  Horizontal Align
                </label>
                <select
                  value={s.horizontalAlign || 'center'}
                  onChange={(e) => updateSetting('horizontalAlign', e.target.value)}
                  className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="start">Left (Start)</option>
                  <option value="center">Center</option>
                  <option value="end">Right (End)</option>
                  <option value="between">Space Between</option>
                  <option value="around">Space Around</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  Vertical Align
                </label>
                <select
                  value={s.verticalAlign || 'center'}
                  onChange={(e) => updateSetting('verticalAlign', e.target.value)}
                  className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="start">Top</option>
                  <option value="center">Middle</option>
                  <option value="end">Bottom</option>
                  <option value="stretch">Stretch</option>
                </select>
              </div>
            </div>

            {/* Minimum Height */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Minimum Height
              </label>
              <select
                value={s.minHeight || ''}
                onChange={(e) => updateSetting('minHeight', e.target.value)}
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
              >
                <option value="">Default (Fit to Content)</option>
                <option value="min-h-[320px]">Small (320px)</option>
                <option value="min-h-[480px]">Medium (480px)</option>
                <option value="min-h-[640px]">Large (640px)</option>
                <option value="min-h-screen">Full Screen (100vh)</option>
              </select>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: STYLE */}
        {/* ========================================================= */}
        {activeTab === 'style' && (
          <div className="space-y-5">
            {/* Background Color */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Background Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={s.bgColor || '#ffffff'}
                  onChange={(e) => updateSetting('bgColor', e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={s.bgColor || ''}
                  onChange={(e) => updateSetting('bgColor', e.target.value)}
                  placeholder="Transparent or #HEX"
                  className="flex-1 bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                {s.bgColor && (
                  <button
                    onClick={() => updateSetting('bgColor', '')}
                    className="text-xs text-neutral-400 hover:text-white px-2"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Background Image */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Background Image
              </label>
              <ImageUploadField
                value={s.bgImage || s.image || ''}
                onChange={(url) => updateSetting('bgImage', url)}
                theme="dark"
                placeholder="Upload or choose background image"
              />
            </div>

            {/* Overlay Darkness */}
            {(s.bgImage || s.image) && (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
                    Dark Overlay Opacity
                  </label>
                  <span className="text-xs font-mono text-emerald-400">{s.overlayOpacity ?? 0}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="90"
                  step="5"
                  value={s.overlayOpacity ?? 0}
                  onChange={(e) => updateSetting('overlayOpacity', Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            )}

            {/* Border & Corner Radius */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  Corner Radius
                </label>
                <select
                  value={s.borderRadius || ''}
                  onChange={(e) => updateSetting('borderRadius', e.target.value)}
                  className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                >
                  <option value="">None (0px)</option>
                  <option value="rounded-lg">Small (8px)</option>
                  <option value="rounded-xl">Medium (12px)</option>
                  <option value="rounded-2xl">Large (16px)</option>
                  <option value="rounded-3xl">Extra Large (24px)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  Border Style
                </label>
                <select
                  value={s.border || 'none'}
                  onChange={(e) => updateSetting('border', e.target.value)}
                  className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                >
                  <option value="none">None</option>
                  <option value="solid">Solid (1px)</option>
                  <option value="dashed">Dashed</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ADVANCED */}
        {/* ========================================================= */}
        {activeTab === 'advanced' && (
          <div className="space-y-5">
            {/* Section Padding */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Vertical Padding
              </label>
              <div className="grid grid-cols-6 gap-1 text-xs">
                {[
                  { id: 'py-0', label: 'None' },
                  { id: 'py-8', label: '32px' },
                  { id: 'py-12', label: '48px' },
                  { id: 'py-16', label: '64px' },
                  { id: 'py-24', label: '96px' },
                  { id: 'py-32', label: '128px' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => updateSetting('paddingY', p.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      (s.paddingY || 'py-16') === p.id
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Z-Index */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Z-Index
              </label>
              <input
                type="number"
                value={s.zIndex ?? ''}
                onChange={(e) => updateSetting('zIndex', e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Auto"
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            {/* Mobile Layout Behavior */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                  Mobile Columns Behavior
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => updateSetting('mobileLayout', 'stack')}
                    className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                      (s.mobileLayout || 'stack') === 'stack'
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                    }`}
                  >
                    <MoveVertical className="w-3.5 h-3.5" />
                    Stack Vertically
                  </button>
                  <button
                    onClick={() => updateSetting('mobileLayout', 'scroll')}
                    className={`py-2 px-3 rounded-lg border flex items-center justify-center gap-2 transition-all ${
                      s.mobileLayout === 'scroll'
                        ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                    }`}
                  >
                    <MoveHorizontal className="w-3.5 h-3.5" />
                    Carousel
                  </button>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!s.reverseOnMobile}
                    onChange={(e) => updateSetting('reverseOnMobile', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-0"
                  />
                  <span className="text-xs text-neutral-200">
                    Reverse column order on mobile
                  </span>
                </label>
                <p className="text-[11px] text-neutral-400 mt-0.5 pl-6">
                  Swaps column order when stacked on smaller screens.
                </p>
              </div>
            </div>

            {/* Responsive Visibility (Elementor Standard) */}
            <div className="pt-3 border-t border-neutral-800 space-y-2">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider block">
                Responsive Visibility
              </label>

              <div className="space-y-1.5 text-xs">
                <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Monitor className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-300">Hide on Desktop</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!s.hideOnDesktop}
                    onChange={(e) => updateSetting('hideOnDesktop', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Tablet className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-300">Hide on Tablet</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!s.hideOnTablet}
                    onChange={(e) => updateSetting('hideOnTablet', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-300">Hide on Mobile</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!s.hideOnMobile}
                    onChange={(e) => updateSetting('hideOnMobile', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-0"
                  />
                </label>
              </div>
            </div>

            {/* Custom CSS Class */}
            <div className="pt-2 border-t border-neutral-800">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1 block">
                CSS Class Name
              </label>
              <input
                type="text"
                value={s.customClass || ''}
                onChange={(e) => updateSetting('customClass', e.target.value)}
                placeholder="e.g. custom-promo-banner"
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
