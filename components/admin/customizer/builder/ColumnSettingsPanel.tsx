'use client';

import React, { useState } from 'react';
import { FlexibleColumn, FlexibleElement } from '@/types/theme';
import {
  ArrowLeft,
  Layers,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Layout,
  Palette,
  Sliders,
  Type,
  Tag,
  Image as ImageIcon,
  Images,
  MousePointerClick,
  Video,
  Sparkles,
  Minus,
  MoveVertical,
  Code,
  FileText,
  Monitor,
  Tablet,
  Smartphone,
  LayoutGrid,
} from 'lucide-react';

interface ColumnSettingsPanelProps {
  column: FlexibleColumn;
  columnIndex: number;
  sectionTitle?: string;
  onUpdateColumn: (updated: FlexibleColumn) => void;
  onBackToSection: () => void;
  onAddElement: () => void;
  onSelectElement: (elId: string, elIdx: number) => void;
  onRemoveElement: (elIdx: number) => void;
  onDuplicateElement: (elIdx: number) => void;
  onReorderElements: (fromIdx: number, toIdx: number) => void;
  onDuplicateColumn?: () => void;
  onDeleteColumn?: () => void;
}

const ELEMENT_ICON_MAP: Record<string, any> = {
  heading: Type,
  subheading: Tag,
  text: Type,
  image: ImageIcon,
  'image-carousel': Images,
  button: MousePointerClick,
  video: Video,
  icon: Sparkles,
  divider: Minus,
  spacer: MoveVertical,
  container: LayoutGrid,
  'custom-html': Code,
  html: Code,
  form: FileText,
};

export default function ColumnSettingsPanel({
  column,
  columnIndex,
  sectionTitle = 'Section',
  onUpdateColumn,
  onBackToSection,
  onAddElement,
  onSelectElement,
  onRemoveElement,
  onDuplicateElement,
  onReorderElements,
  onDuplicateColumn,
  onDeleteColumn,
}: ColumnSettingsPanelProps) {
  // Elementor 3 Tabs: Layout | Style | Advanced
  const [activeTab, setActiveTab] = useState<'layout' | 'style' | 'advanced'>('layout');

  const updateProp = (field: keyof FlexibleColumn, value: any) => {
    onUpdateColumn({
      ...column,
      [field]: value,
    });
  };

  // Helper for preset width selection
  const handleSetPresetWidth = (w: string) => {
    const isAuto = w === 'auto';
    onUpdateColumn({
      ...column,
      width: w,
      flexGrow: isAuto ? 1 : 0,
      flexBasis: isAuto ? 'auto' : w,
      maxWidth: isAuto ? 'none' : w,
    });
  };

  const elements = column.elements || [];

  return (
    <div className="flex flex-col h-full bg-[#18181b] text-neutral-200">
      {/* Header & Breadcrumbs */}
      <div className="p-4 border-b border-neutral-800 bg-[#121214]">
        <button
          onClick={onBackToSection}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-emerald-400 mb-2 transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {sectionTitle}
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-xs">
              #{columnIndex + 1}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-white">
                  {column.title || `Column ${columnIndex + 1}`}
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 font-semibold border border-blue-500/20">
                  {column.width || '50%'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                {elements.length} {elements.length === 1 ? 'widget' : 'widgets'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onDuplicateColumn && (
              <button
                onClick={onDuplicateColumn}
                title="Duplicate Column"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            )}
            {onDeleteColumn && (
              <button
                onClick={onDeleteColumn}
                title="Delete Column"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Column Title Input */}
        <div className="mt-3">
          <input
            type="text"
            value={column.title || ''}
            onChange={(e) => updateProp('title', e.target.value)}
            placeholder="Column Label (e.g. Left Column, Right Promo)"
            className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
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
        {/* TAB 1: LAYOUT (Widgets, Width & Sizing, Align & Gap) */}
        {/* ========================================================= */}
        {activeTab === 'layout' && (
          <div className="space-y-5">
            {/* Elements / Widgets List */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    Widgets ({elements.length})
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Stack headings, text, media, buttons, and custom code.
                  </p>
                </div>
                <button
                  onClick={onAddElement}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white font-semibold text-xs transition-all shadow-sm cursor-pointer"
                >
                  Add Widget
                </button>
              </div>

              {elements.length === 0 ? (
                <div className="py-6 text-center border-2 border-dashed border-neutral-700 rounded-xl bg-neutral-900/40 p-4">
                  <Layers className="w-8 h-8 text-neutral-500 mx-auto mb-2" />
                  <p className="text-xs font-medium text-neutral-300">No widgets in this column</p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Add heading, body text, images, buttons, or custom HTML.
                  </p>
                  <button
                    onClick={onAddElement}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    Add First Widget
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {elements.map((el, idx) => {
                    const Icon = ELEMENT_ICON_MAP[el.type] || Type;
                    const elText =
                      el.settings?.text ||
                      el.settings?.heading ||
                      el.settings?.buttonText ||
                      (el.type === 'form' ? (el.settings?.title || el.settings?.formName || 'Form Builder') : '') ||
                      (el.type === 'custom-html' ? 'Custom Code' : el.type);

                    return (
                      <div
                        key={el.id || `el-${idx}`}
                        className="group flex items-center justify-between p-2.5 rounded-xl bg-[#202024] border border-neutral-700/80 hover:border-emerald-500/60 transition-all cursor-pointer"
                        onClick={() => onSelectElement(el.id, idx)}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-neutral-800 text-emerald-400 flex items-center justify-center shrink-0">
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] uppercase font-semibold text-neutral-400">
                                {el.type}
                              </span>
                            </div>
                            <p className="text-xs text-white font-medium truncate max-w-[170px]">
                              {typeof elText === 'string' ? elText : el.type}
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => idx > 0 && onReorderElements(idx, idx - 1)}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => idx < elements.length - 1 && onReorderElements(idx, idx + 1)}
                            disabled={idx === elements.length - 1}
                            title="Move Down"
                            className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDuplicateElement(idx)}
                            title="Duplicate Element"
                            className="p-1 rounded text-neutral-400 hover:text-white"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onRemoveElement(idx)}
                            title="Delete Element"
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

            {/* Preset Widths */}
            <div className="pt-2 border-t border-neutral-800">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Column Width Presets
              </label>
              <div className="grid grid-cols-5 gap-1.5 text-xs font-mono">
                {[
                  { label: '100%', val: '100%' },
                  { label: '75%', val: '75%' },
                  { label: '70%', val: '70%' },
                  { label: '66%', val: '66.66%' },
                  { label: '50%', val: '50%' },
                  { label: '33%', val: '33.33%' },
                  { label: '30%', val: '30%' },
                  { label: '25%', val: '25%' },
                  { label: '20%', val: '20%' },
                  { label: 'Auto', val: 'auto' },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    onClick={() => handleSetPresetWidth(preset.val)}
                    className={`py-1.5 px-1 rounded-lg border text-center transition-all ${
                      column.width === preset.val
                        ? 'bg-blue-500/10 border-blue-500 text-blue-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300 hover:border-neutral-600'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Width Input */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Custom Width (Percentage, px, or auto)
              </label>
              <input
                type="text"
                value={column.width || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateColumn({
                    ...column,
                    width: val,
                    flexBasis: val === 'auto' ? 'auto' : val,
                    maxWidth: val === 'auto' ? 'none' : val,
                  });
                }}
                placeholder="e.g. 45%, 380px, auto"
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
              />
            </div>

            {/* Flexbox Sizing */}
            <div className="pt-2 border-t border-neutral-800">
              <h5 className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                Flexbox Sizing
              </h5>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 mb-1 block">
                    Flex Grow
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={column.flexGrow ?? 0}
                    onChange={(e) => updateProp('flexGrow', Number(e.target.value))}
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                  />
                  <span className="text-[10px] text-neutral-500">1 = Fill space</span>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-neutral-400 mb-1 block">
                    Flex Shrink
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={column.flexShrink ?? 0}
                    onChange={(e) => updateProp('flexShrink', Number(e.target.value))}
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                  />
                  <span className="text-[10px] text-neutral-500">1 = Allow shrink</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 mb-1 block">
                    Min Width
                  </label>
                  <input
                    type="text"
                    value={column.minWidth || ''}
                    onChange={(e) => updateProp('minWidth', e.target.value)}
                    placeholder="e.g. 0px, 260px"
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-medium text-neutral-400 mb-1 block">
                    Max Width
                  </label>
                  <input
                    type="text"
                    value={column.maxWidth || ''}
                    onChange={(e) => updateProp('maxWidth', e.target.value)}
                    placeholder="e.g. 100%, 600px"
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Alignment & Gaps */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                  Vertical Alignment
                </label>
                <div className="grid grid-cols-4 gap-1.5 text-xs">
                  {[
                    { id: 'start', label: 'Top' },
                    { id: 'center', label: 'Center' },
                    { id: 'end', label: 'Bottom' },
                    { id: 'between', label: 'Between' },
                  ].map((a) => (
                    <button
                      key={a.id}
                      onClick={() => updateProp('verticalAlign', a.id)}
                      className={`py-1.5 px-1 rounded-lg border text-center transition-all ${
                        (column.verticalAlign || 'start') === a.id
                          ? 'bg-purple-500/10 border-purple-500 text-purple-400 font-semibold'
                          : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                  Horizontal Alignment
                </label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'start', label: 'Left' },
                    { id: 'center', label: 'Center' },
                    { id: 'end', label: 'Right' },
                  ].map((a) => (
                    <button
                      key={a.id}
                      onClick={() => updateProp('horizontalAlign', a.id)}
                      className={`py-1.5 px-2 rounded-lg border text-center transition-all ${
                        (column.horizontalAlign || 'start') === a.id
                          ? 'bg-purple-500/10 border-purple-500 text-purple-400 font-semibold'
                          : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                  Spacing Between Elements
                </label>
                <div className="grid grid-cols-5 gap-1 text-xs">
                  {[
                    { id: 'none', label: '0px' },
                    { id: 'sm', label: '8px' },
                    { id: 'md', label: '16px' },
                    { id: 'lg', label: '24px' },
                    { id: 'xl', label: '32px' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      onClick={() => updateProp('gap', g.id)}
                      className={`py-1.5 rounded-lg border text-center transition-all ${
                        (column.gap || 'md') === g.id
                          ? 'bg-purple-500/10 border-purple-500 text-purple-400 font-semibold'
                          : 'bg-[#202024] border-neutral-700/80 text-neutral-400'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: STYLE */}
        {/* ========================================================= */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            {/* Card Style */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Container / Card Style
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'clean', label: 'Transparent' },
                  { id: 'card', label: 'White Card' },
                  { id: 'subtle', label: 'Subtle Gray' },
                  { id: 'dark', label: 'Dark Card' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => updateProp('border', c.id)}
                    className={`py-2 px-3 rounded-lg border text-center transition-all ${
                      (column.border || 'clean') === c.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Background Color */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Custom Background Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={column.bgColor && column.bgColor !== 'transparent' ? column.bgColor : '#ffffff'}
                  onChange={(e) => updateProp('bgColor', e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                />
                <input
                  type="text"
                  value={column.bgColor || ''}
                  onChange={(e) => updateProp('bgColor', e.target.value)}
                  placeholder="Transparent or #HEX"
                  className="flex-1 bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                {column.bgColor && column.bgColor !== 'transparent' && (
                  <button
                    onClick={() => updateProp('bgColor', 'transparent')}
                    className="text-xs text-neutral-400 hover:text-white px-2"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Corner Radius */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Corner Radius
              </label>
              <div className="grid grid-cols-5 gap-1 text-xs">
                {[
                  { id: 'rounded-none', label: '0px' },
                  { id: 'rounded-lg', label: '8px' },
                  { id: 'rounded-xl', label: '12px' },
                  { id: 'rounded-2xl', label: '16px' },
                  { id: 'rounded-3xl', label: '24px' },
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => updateProp('borderRadius', r.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      (column.borderRadius || 'rounded-2xl') === r.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-400'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ADVANCED */}
        {/* ========================================================= */}
        {activeTab === 'advanced' && (
          <div className="space-y-4">
            {/* Internal Padding */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Internal Column Padding
              </label>
              <div className="grid grid-cols-4 gap-1.5 text-xs">
                {[
                  { id: 'none', label: '0px' },
                  { id: 'sm', label: '16px' },
                  { id: 'md', label: '24px' },
                  { id: 'lg', label: '36px' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => updateProp('padding', p.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      (column.padding || 'md') === p.id
                        ? 'bg-purple-500/10 border-purple-500 text-purple-400 font-semibold'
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
                value={column.zIndex ?? ''}
                onChange={(e) => updateProp('zIndex', e.target.value ? Number(e.target.value) : undefined)}
                placeholder="Auto"
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>

            {/* Responsive Visibility */}
            <div className="pt-2 border-t border-neutral-800 space-y-2">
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
                    checked={!!column.hideOnDesktop}
                    onChange={(e) => updateProp('hideOnDesktop', e.target.checked)}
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
                    checked={!!column.hideOnTablet}
                    onChange={(e) => updateProp('hideOnTablet', e.target.checked)}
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
                    checked={!!column.hideOnMobile}
                    onChange={(e) => updateProp('hideOnMobile', e.target.checked)}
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
                value={column.customClass || ''}
                onChange={(e) => updateProp('customClass', e.target.value)}
                placeholder="e.g. promo-col-highlight"
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
