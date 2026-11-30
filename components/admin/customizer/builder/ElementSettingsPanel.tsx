'use client';

import React, { useState } from 'react';
import { FlexibleElement } from '@/types/theme';
import {
  ArrowLeft,
  Trash2,
  Copy,
  Sliders,
  Palette,
  ShieldAlert,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Plus,
  Images,
  Smartphone,
  Tablet,
  Monitor,
  ChevronDown,
  ChevronUp,
  FileText,
  CheckSquare,
} from 'lucide-react';
import ImageUploadField from '@/components/admin/ui/ImageUploadField';

interface ElementSettingsPanelProps {
  element: FlexibleElement;
  elementIndex: number;
  columnTitle?: string;
  sectionTitle?: string;
  onUpdateElement: (updated: FlexibleElement) => void;
  onBackToColumn: () => void;
  onDuplicateElement?: () => void;
  onDeleteElement?: () => void;
}

const ICONS_LIST = [
  'Sparkles',
  'ShieldCheck',
  'Truck',
  'Clock',
  'RefreshCw',
  'Star',
  'Heart',
  'Award',
  'Gem',
  'Check',
  'Lock',
  'Zap',
];

export default function ElementSettingsPanel({
  element,
  elementIndex,
  columnTitle = 'Column',
  sectionTitle = 'Section',
  onUpdateElement,
  onBackToColumn,
  onDuplicateElement,
  onDeleteElement,
}: ElementSettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [expandedFieldIdx, setExpandedFieldIdx] = useState<number | null>(0);
  const s = element.settings || {};

  const updateSetting = (key: string, value: any) => {
    onUpdateElement({
      ...element,
      settings: {
        ...s,
        [key]: value,
      },
    });
  };

  const formFields: any[] = Array.isArray(s.fields) ? s.fields : [];

  const handleAddField = () => {
    const newField = {
      id: `f-${Date.now().toString(36)}`,
      type: 'text',
      label: `Field #${formFields.length + 1}`,
      placeholder: 'Enter details...',
      required: false,
      columnWidth: '100%',
    };
    const updated = [...formFields, newField];
    updateSetting('fields', updated);
    setExpandedFieldIdx(updated.length - 1);
  };

  const handleUpdateField = (fIdx: number, patch: Partial<any>) => {
    const updated = formFields.map((f, i) => (i === fIdx ? { ...f, ...patch } : f));
    updateSetting('fields', updated);
  };

  const handleDeleteField = (fIdx: number) => {
    const updated = formFields.filter((_, i) => i !== fIdx);
    updateSetting('fields', updated);
    if (expandedFieldIdx === fIdx) {
      setExpandedFieldIdx(null);
    }
  };

  const handleDuplicateField = (fIdx: number) => {
    const target = formFields[fIdx];
    if (!target) return;
    const copy = {
      ...target,
      id: `f-${Date.now().toString(36)}`,
      label: `${target.label || 'Field'} (Copy)`,
    };
    const updated = [...formFields];
    updated.splice(fIdx + 1, 0, copy);
    updateSetting('fields', updated);
    setExpandedFieldIdx(fIdx + 1);
  };

  const handleMoveField = (fIdx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? fIdx - 1 : fIdx + 1;
    if (targetIdx < 0 || targetIdx >= formFields.length) return;
    const updated = [...formFields];
    const [moved] = updated.splice(fIdx, 1);
    updated.splice(targetIdx, 0, moved);
    updateSetting('fields', updated);
    setExpandedFieldIdx(targetIdx);
  };

  return (
    <div className="flex flex-col h-full bg-[#18181b] text-neutral-200">
      {/* Header & Breadcrumbs */}
      <div className="p-4 border-b border-neutral-800 bg-[#121214]">
        <button
          onClick={onBackToColumn}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#e21b5a] mb-2 transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {columnTitle}
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#e21b5a]/15 text-[#e21b5a] border border-[#e21b5a]/30">
              {element.type}
            </span>
            <span className="text-xs text-neutral-400">Widget #{elementIndex + 1}</span>
          </div>

          <div className="flex items-center gap-1">
            {onDuplicateElement && (
              <button
                onClick={onDuplicateElement}
                title="Duplicate Widget"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
            )}
            {onDeleteElement && (
              <button
                onClick={onDeleteElement}
                title="Delete Widget"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ELEMENTOR 3 TABS: CONTENT | STYLE | ADVANCED */}
      <div className="flex border-b border-neutral-800 bg-[#141416] p-1 gap-1 text-[11px] font-medium">
        <button
          onClick={() => setActiveTab('content')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'content'
              ? 'bg-neutral-800 text-white font-semibold shadow-xs'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-[#e21b5a]" />
          Content
        </button>
        <button
          onClick={() => setActiveTab('style')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'style'
              ? 'bg-neutral-800 text-white font-semibold shadow-xs'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-blue-400" />
          Style
        </button>
        <button
          onClick={() => setActiveTab('advanced')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'advanced'
              ? 'bg-neutral-800 text-white font-semibold shadow-xs'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
          Advanced
        </button>
      </div>

      {/* Settings Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* ======================================================== */}
        {/* TAB 1: CONTENT                                           */}
        {/* ======================================================== */}
        {activeTab === 'content' && (
          <div className="space-y-4">
            {/* HEADING CONTENT */}
            {element.type === 'heading' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Title / Heading Text
                  </label>
                  <textarea
                    rows={2}
                    value={s.text || ''}
                    onChange={(e) => updateSetting('text', e.target.value)}
                    placeholder="Enter heading..."
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-[#e21b5a]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                      HTML Tag
                    </label>
                    <select
                      value={s.level || 'h2'}
                      onChange={(e) => updateSetting('level', e.target.value)}
                      className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="h1">H1 (Hero Main)</option>
                      <option value="h2">H2 (Standard)</option>
                      <option value="h3">H3 (Sub-section)</option>
                      <option value="h4">H4 (Card)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                      Alignment
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'left', icon: AlignLeft },
                        { id: 'center', icon: AlignCenter },
                        { id: 'right', icon: AlignRight },
                      ].map((a) => {
                        const Icon = a.icon;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => updateSetting('alignment', a.id)}
                            className={`py-1.5 rounded border flex items-center justify-center transition-all ${
                              (s.alignment || 'left') === a.id
                                ? 'bg-[#e21b5a]/20 border-[#e21b5a] text-[#e21b5a]'
                                : 'bg-[#202024] border-neutral-700 text-neutral-400'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* SUBHEADING CONTENT */}
            {element.type === 'subheading' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Eyebrow / Subheading
                  </label>
                  <input
                    type="text"
                    value={s.text || ''}
                    onChange={(e) => updateSetting('text', e.target.value)}
                    placeholder="e.g. ARCHITECTURAL EDITION 2026"
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={s.uppercase !== false}
                    onChange={(e) => updateSetting('uppercase', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a] focus:ring-0"
                  />
                  <span className="text-xs text-neutral-300">Uppercase Lettering</span>
                </div>
              </>
            )}

            {/* TEXT / TEXT EDITOR CONTENT */}
            {element.type === 'text' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Text Editor Body
                  </label>
                  <textarea
                    rows={6}
                    value={s.text || ''}
                    onChange={(e) => updateSetting('text', e.target.value)}
                    placeholder="Enter rich paragraph text..."
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-[#e21b5a]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Alignment
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['left', 'center', 'right'].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => updateSetting('alignment', a)}
                        className={`py-1.5 px-2 rounded-lg border text-xs capitalize transition-all ${
                          (s.alignment || 'left') === a
                            ? 'bg-[#e21b5a]/20 border-[#e21b5a] text-[#e21b5a] font-semibold'
                            : 'bg-[#202024] border-neutral-700 text-neutral-300'
                        }`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* IMAGE CONTENT */}
            {element.type === 'image' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Choose Image
                  </label>
                  <ImageUploadField
                    value={s.imageUrl || ''}
                    onChange={(url) => updateSetting('imageUrl', url)}
                    theme="dark"
                    placeholder="Upload or choose photo"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Alt Text (Accessibility &amp; SEO)
                  </label>
                  <input
                    type="text"
                    value={s.altText || ''}
                    onChange={(e) => updateSetting('altText', e.target.value)}
                    placeholder="Describe this image..."
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </>
            )}

            {/* BUTTON CONTENT */}
            {element.type === 'button' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={s.text || ''}
                    onChange={(e) => updateSetting('text', e.target.value)}
                    placeholder="e.g. Shop Collection, Contact Us"
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Destination Link
                  </label>
                  <input
                    type="text"
                    value={s.linkUrl || ''}
                    onChange={(e) => updateSetting('linkUrl', e.target.value)}
                    placeholder="/collections/all or https://..."
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </>
            )}

            {/* VIDEO CONTENT */}
            {element.type === 'video' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Video Stream URL (MP4 / WebM)
                  </label>
                  <input
                    type="text"
                    value={s.videoUrl || ''}
                    onChange={(e) => updateSetting('videoUrl', e.target.value)}
                    placeholder="https://.../video.mp4"
                    className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Poster Thumbnail
                  </label>
                  <ImageUploadField
                    value={s.posterImage || ''}
                    onChange={(url) => updateSetting('posterImage', url)}
                    theme="dark"
                    placeholder="Upload thumbnail preview"
                  />
                </div>
                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.autoplay !== false}
                      onChange={(e) => updateSetting('autoplay', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                    />
                    <span className="text-xs text-neutral-300">Autoplay (Muted)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.loop !== false}
                      onChange={(e) => updateSetting('loop', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                    />
                    <span className="text-xs text-neutral-300">Loop Continuously</span>
                  </label>
                </div>
              </>
            )}

            {/* IMAGE CAROUSEL CONTENT */}
            {element.type === 'image-carousel' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
                    Carousel Images ({(s.images || []).length})
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = Array.isArray(s.images) ? [...s.images] : [];
                      cur.push({
                        id: `img-${Date.now()}`,
                        url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
                        alt: `Slide ${cur.length + 1}`,
                      });
                      updateSetting('images', cur);
                    }}
                    className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Slide
                  </button>
                </div>

                <div className="space-y-2">
                  {(s.images || []).map((img: any, idx: number) => (
                    <div key={img.id || idx} className="p-2.5 rounded-xl bg-[#202024] border border-neutral-750 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-neutral-400">Slide #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const cur = (s.images || []).filter((_: any, i: number) => i !== idx);
                            updateSetting('images', cur);
                          }}
                          className="text-[10px] text-red-400 hover:text-red-300"
                        >
                          Remove
                        </button>
                      </div>
                      <ImageUploadField
                        value={img.url || img.imageUrl || ''}
                        onChange={(url) => {
                          const cur = [...(s.images || [])];
                          cur[idx] = { ...cur[idx], url };
                          updateSetting('images', cur);
                        }}
                        theme="dark"
                        placeholder="Choose slide image"
                      />
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-neutral-800">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.autoplay !== false}
                      onChange={(e) => updateSetting('autoplay', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                    />
                    <span className="text-xs text-neutral-300">Autoplay rotation</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.showArrows !== false}
                      onChange={(e) => updateSetting('showArrows', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                    />
                    <span className="text-xs text-neutral-300">Show Navigation Arrows</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.showDots !== false}
                      onChange={(e) => updateSetting('showDots', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                    />
                    <span className="text-xs text-neutral-300">Show Pagination Dots</span>
                  </label>
                </div>
              </div>
            )}

            {/* ICON CONTENT */}
            {element.type === 'icon' && (
              <>
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                    Choose Icon
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ICONS_LIST.map((ic) => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => updateSetting('iconName', ic)}
                        className={`py-2 px-1 rounded-lg border text-xs text-center truncate transition-all ${
                          (s.iconName || 'Sparkles') === ic
                            ? 'bg-[#e21b5a]/20 border-[#e21b5a] text-[#e21b5a] font-semibold'
                            : 'bg-[#202024] border-neutral-700 text-neutral-300'
                        }`}
                      >
                        {ic}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* DIVIDER CONTENT */}
            {element.type === 'divider' && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {['solid', 'dashed', 'dotted'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateSetting('style', st)}
                      className={`py-1.5 px-2 rounded-lg border text-xs capitalize transition-all ${
                        (s.style || 'solid') === st
                          ? 'bg-[#e21b5a]/20 border-[#e21b5a] text-[#e21b5a] font-semibold'
                          : 'bg-[#202024] border-neutral-700 text-neutral-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* SPACER CONTENT */}
            {element.type === 'spacer' && (
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
                    Height (px)
                  </label>
                  <span className="text-xs font-mono text-[#e21b5a]">{s.height || 32}px</span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="160"
                  step="4"
                  value={s.height || 32}
                  onChange={(e) => updateSetting('height', Number(e.target.value))}
                  className="w-full accent-[#e21b5a]"
                />
              </div>
            )}

            {/* CUSTOM HTML / SCRIPT CONTENT */}
            {(element.type === 'custom-html' || element.type === 'html') && (
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  HTML, CSS &amp; JavaScript
                </label>
                <textarea
                  rows={12}
                  value={s.html || s.code || ''}
                  onChange={(e) => {
                    onUpdateElement({
                      ...element,
                      settings: { ...s, html: e.target.value, code: e.target.value },
                    });
                  }}
                  placeholder="<div>...</div><style>...</style><script>...</script>"
                  className="w-full bg-[#121214] font-mono text-xs border border-neutral-700/80 rounded-lg p-3 text-emerald-300 focus:outline-none focus:border-[#e21b5a]"
                />
                <p className="text-[11px] text-neutral-400 mt-1.5 leading-relaxed">
                  Supports raw HTML, embedded inline <code className="text-[#e21b5a]">&lt;style&gt;</code> rules, and dynamic <code className="text-[#e21b5a]">&lt;script&gt;</code> execution in both live preview and storefront.
                </p>
              </div>
            )}

            {/* ELEMENTOR-STYLE FORM BUILDER CONTENT */}
            {element.type === 'form' && (
              <div className="space-y-5">
                {/* 1. Form Header Information */}
                <div className="space-y-3 pb-4 border-b border-neutral-800">
                  <div className="flex items-center justify-between">
                    <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      Form Details
                    </h5>
                    <span className="text-[10px] text-emerald-400 font-mono">
                      {formFields.length} field{formFields.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                      Form Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={s.title || ''}
                      onChange={(e) => updateSetting('title', e.target.value)}
                      placeholder="e.g. Get in Touch"
                      className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg px-3 py-2 text-neutral-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                      Subtitle / Help Text
                    </label>
                    <input
                      type="text"
                      value={s.subtitle || ''}
                      onChange={(e) => updateSetting('subtitle', e.target.value)}
                      placeholder="e.g. We typically reply within 24 hours."
                      className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg px-3 py-2 text-neutral-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="flex items-center gap-2 p-2 rounded-lg bg-[#121214] border border-neutral-800 text-[11px] text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={s.showLabels !== false}
                        onChange={(e) => updateSetting('showLabels', e.target.checked)}
                        className="rounded text-emerald-500 accent-emerald-500"
                      />
                      <span>Show Labels</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 rounded-lg bg-[#121214] border border-neutral-800 text-[11px] text-neutral-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={s.showPlaceholders !== false}
                        onChange={(e) => updateSetting('showPlaceholders', e.target.checked)}
                        className="rounded text-emerald-500 accent-emerald-500"
                      />
                      <span>Show Placeholders</span>
                    </label>
                  </div>
                </div>

                {/* 2. Form Fields Repeater List */}
                <div className="space-y-3 pb-4 border-b border-neutral-800">
                  <div className="flex items-center justify-between">
                    <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                      Form Fields ({formFields.length})
                    </h5>
                    <button
                      type="button"
                      onClick={handleAddField}
                      className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 px-2 py-1 rounded bg-emerald-950/60 border border-emerald-800/80 transition-colors"
                    >
                      <Plus className="w-3 h-3" /> Add Field
                    </button>
                  </div>

                  <div className="space-y-2">
                    {formFields.map((f: any, fIdx: number) => {
                      const isExpanded = expandedFieldIdx === fIdx;
                      return (
                        <div
                          key={f.id || fIdx}
                          className={`rounded-xl border transition-all ${
                            isExpanded
                              ? 'bg-[#141416] border-emerald-600/60 shadow-sm'
                              : 'bg-[#18181b] border-neutral-800 hover:border-neutral-700'
                          }`}
                        >
                          {/* Field Item Header */}
                          <div
                            onClick={() => setExpandedFieldIdx(isExpanded ? null : fIdx)}
                            className="p-2.5 flex items-center justify-between cursor-pointer select-none"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-neutral-800 text-emerald-400">
                                {f.type || 'text'}
                              </span>
                              <span className="text-xs font-medium text-neutral-200 truncate">
                                {f.label || `Field #${fIdx + 1}`}
                              </span>
                              {f.required && (
                                <span className="text-[9px] text-rose-400 font-bold">*</span>
                              )}
                              <span className="text-[9px] px-1 rounded bg-neutral-900 text-neutral-400 font-mono">
                                {f.columnWidth || '100%'}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => handleMoveField(fIdx, 'up')}
                                disabled={fIdx === 0}
                                className="p-1 text-neutral-400 hover:text-white disabled:opacity-20"
                                title="Move up"
                              >
                                <ChevronUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveField(fIdx, 'down')}
                                disabled={fIdx === formFields.length - 1}
                                className="p-1 text-neutral-400 hover:text-white disabled:opacity-20"
                                title="Move down"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDuplicateField(fIdx)}
                                className="p-1 text-neutral-400 hover:text-white"
                                title="Duplicate field"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteField(fIdx)}
                                className="p-1 text-neutral-400 hover:text-rose-400"
                                title="Delete field"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Field Editor */}
                          {isExpanded && (
                            <div className="p-3 border-t border-neutral-800/80 space-y-3 bg-[#101012]">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                                    Type
                                  </label>
                                  <select
                                    value={f.type || 'text'}
                                    onChange={(e) => handleUpdateField(fIdx, { type: e.target.value })}
                                    className="w-full bg-[#18181b] text-xs border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                                  >
                                    <option value="text">Text</option>
                                    <option value="email">Email</option>
                                    <option value="tel">Phone / Tel</option>
                                    <option value="textarea">Textarea</option>
                                    <option value="select">Select / Dropdown</option>
                                    <option value="checkbox">Checkbox (Consent)</option>
                                    <option value="number">Number</option>
                                    <option value="date">Date</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                                    Column Width
                                  </label>
                                  <select
                                    value={f.columnWidth || '100%'}
                                    onChange={(e) => handleUpdateField(fIdx, { columnWidth: e.target.value })}
                                    className="w-full bg-[#18181b] text-xs border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                                  >
                                    <option value="100%">100% (Full Row)</option>
                                    <option value="50%">50% (Half Row)</option>
                                    <option value="33.3%">33.3% (One Third)</option>
                                    <option value="25%">25% (One Quarter)</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                                  Label
                                </label>
                                <input
                                  type="text"
                                  value={f.label || ''}
                                  onChange={(e) => handleUpdateField(fIdx, { label: e.target.value })}
                                  placeholder="e.g. Email Address"
                                  className="w-full bg-[#18181b] text-xs border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                                />
                              </div>

                              {f.type !== 'checkbox' && (
                                <div>
                                  <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                                    Placeholder
                                  </label>
                                  <input
                                    type="text"
                                    value={f.placeholder || ''}
                                    onChange={(e) => handleUpdateField(fIdx, { placeholder: e.target.value })}
                                    placeholder="e.g. name@example.com"
                                    className="w-full bg-[#18181b] text-xs border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              )}

                              {f.type === 'select' && (
                                <div>
                                  <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                                    Options (comma-separated)
                                  </label>
                                  <input
                                    type="text"
                                    value={f.options || ''}
                                    onChange={(e) => handleUpdateField(fIdx, { options: e.target.value })}
                                    placeholder="General, Support, Billing, Sales"
                                    className="w-full bg-[#18181b] text-xs border border-neutral-700 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                                  />
                                </div>
                              )}

                              {f.type === 'textarea' && (
                                <div>
                                  <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                                    Rows: {f.rows || 4}
                                  </label>
                                  <input
                                    type="range"
                                    min="2"
                                    max="10"
                                    value={f.rows || 4}
                                    onChange={(e) => handleUpdateField(fIdx, { rows: Number(e.target.value) })}
                                    className="w-full accent-emerald-500"
                                  />
                                </div>
                              )}

                              <div className="pt-1">
                                <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={!!f.required}
                                    onChange={(e) => handleUpdateField(fIdx, { required: e.target.checked })}
                                    className="rounded text-emerald-500 accent-emerald-500"
                                  />
                                  <span>Required Field</span>
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Submit Button Settings */}
                <div className="space-y-3 pb-4 border-b border-neutral-800">
                  <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Submit Button
                  </h5>

                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                      Button Text
                    </label>
                    <input
                      type="text"
                      value={s.buttonText || ''}
                      onChange={(e) => updateSetting('buttonText', e.target.value)}
                      placeholder="Send Message"
                      className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg px-3 py-2 text-neutral-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                        Width
                      </label>
                      <select
                        value={s.buttonWidth || 'w-full'}
                        onChange={(e) => updateSetting('buttonWidth', e.target.value)}
                        className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="w-full">Full Width (100%)</option>
                        <option value="w-auto">Auto (Content)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                        Alignment
                      </label>
                      <select
                        value={s.buttonAlign || 'left'}
                        onChange={(e) => updateSetting('buttonAlign', e.target.value)}
                        className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg px-2.5 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 4. Actions After Submission */}
                <div className="space-y-3">
                  <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Actions After Submit
                  </h5>

                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                      Success Message
                    </label>
                    <textarea
                      rows={2}
                      value={s.successMessage || ''}
                      onChange={(e) => updateSetting('successMessage', e.target.value)}
                      placeholder="Thank you! Your message has been sent successfully."
                      className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                      Redirect URL (Optional)
                    </label>
                    <input
                      type="text"
                      value={s.redirectUrl || ''}
                      onChange={(e) => updateSetting('redirectUrl', e.target.value)}
                      placeholder="e.g. /thank-you (leave blank for inline alert)"
                      className="w-full bg-[#121214] text-xs border border-neutral-700/80 rounded-lg px-3 py-2 text-neutral-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: STYLE (TYPOGRAPHY, COLORS, BORDERS, RADIUS)      */}
        {/* ======================================================== */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            {/* TYPOGRAPHY */}
            {(element.type === 'heading' || element.type === 'subheading' || element.type === 'text' || element.type === 'button') && (
              <div className="space-y-3 pb-3 border-b border-neutral-800">
                <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                  Typography &amp; Size
                </h5>

                {element.type === 'heading' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-neutral-400 mb-1 block">Font Family</label>
                      <select
                        value={s.fontFamily || 'serif'}
                        onChange={(e) => updateSetting('fontFamily', e.target.value)}
                        className="w-full bg-[#202024] border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="serif">Serif (Editorial)</option>
                        <option value="sans">Sans-serif (Modern)</option>
                        <option value="mono">Monospace</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] text-neutral-400 mb-1 block">Font Weight</label>
                      <select
                        value={s.fontWeight || 'font-normal'}
                        onChange={(e) => updateSetting('fontWeight', e.target.value)}
                        className="w-full bg-[#202024] border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="font-light">Light</option>
                        <option value="font-normal">Regular</option>
                        <option value="font-medium">Medium</option>
                        <option value="font-semibold">Semibold</option>
                        <option value="font-bold">Bold</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] text-neutral-400 mb-1 block">Font Size</label>
                  <select
                    value={s.fontSize || (element.type === 'heading' ? 'text-3xl sm:text-5xl' : 'text-base')}
                    onChange={(e) => updateSetting('fontSize', e.target.value)}
                    className="w-full bg-[#202024] border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="text-xs">Extra Small (12px)</option>
                    <option value="text-sm">Small (14px)</option>
                    <option value="text-base">Medium / Base (16px)</option>
                    <option value="text-lg">Large (18px)</option>
                    <option value="text-xl">XL (20px)</option>
                    <option value="text-2xl sm:text-3xl">2XL (28px)</option>
                    <option value="text-3xl sm:text-4xl">3XL (36px)</option>
                    <option value="text-3xl sm:text-5xl">Hero Display (48px)</option>
                    <option value="text-4xl sm:text-6xl">Grand Display (60px)</option>
                  </select>
                </div>
              </div>
            )}

            {/* COLORS */}
            <div>
              <label className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider mb-2 block">
                Colors
              </label>
              <div className="space-y-3">
                <div>
                  <span className="text-[11px] text-neutral-400 mb-1 block">Text / Foreground Color</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={s.textColor || '#111827'}
                      onChange={(e) => updateSetting('textColor', e.target.value)}
                      className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                    />
                    <input
                      type="text"
                      value={s.textColor || ''}
                      onChange={(e) => updateSetting('textColor', e.target.value)}
                      placeholder="#111827"
                      className="flex-1 bg-[#202024] border border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                {element.type === 'button' && (
                  <div>
                    <span className="text-[11px] text-neutral-400 mb-1 block">Button Background</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={s.bgColor || '#111827'}
                        onChange={(e) => updateSetting('bgColor', e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                      />
                      <input
                        type="text"
                        value={s.bgColor || ''}
                        onChange={(e) => updateSetting('bgColor', e.target.value)}
                        placeholder="#111827"
                        className="flex-1 bg-[#202024] border border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* BORDER RADIUS & ASPECT RATIO */}
            {(element.type === 'image' || element.type === 'image-carousel' || element.type === 'button' || element.type === 'video') && (
              <div className="space-y-3 pt-3 border-t border-neutral-800">
                <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                  Dimensions &amp; Corners
                </h5>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-neutral-400 mb-1 block">Corner Radius</label>
                    <select
                      value={s.borderRadius || 'rounded-2xl'}
                      onChange={(e) => updateSetting('borderRadius', e.target.value)}
                      className="w-full bg-[#202024] border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="rounded-none">Sharp (0px)</option>
                      <option value="rounded-lg">Small (8px)</option>
                      <option value="rounded-xl">Medium (12px)</option>
                      <option value="rounded-2xl">Large (16px)</option>
                      <option value="rounded-full">Pill / Circle</option>
                    </select>
                  </div>

                  {(element.type === 'image' || element.type === 'image-carousel') && (
                    <div>
                      <label className="text-[11px] text-neutral-400 mb-1 block">Aspect Ratio</label>
                      <select
                        value={s.aspectRatio || 'aspect-16/9'}
                        onChange={(e) => updateSetting('aspectRatio', e.target.value)}
                        className="w-full bg-[#202024] border border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                      >
                        <option value="aspect-auto">Natural / Auto</option>
                        <option value="aspect-16/9">Landscape (16:9)</option>
                        <option value="aspect-4/3">Photo (4:3)</option>
                        <option value="aspect-square">Square (1:1)</option>
                        <option value="aspect-3/4">Portrait (3:4)</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* FORM BUILDER STYLES */}
            {element.type === 'form' && (
              <div className="space-y-4">
                <div className="space-y-3 pb-3 border-b border-neutral-800">
                  <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Inputs &amp; Fields Style
                  </h5>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Input Background</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={s.inputBgColor || '#FFFFFF'}
                          onChange={(e) => updateSetting('inputBgColor', e.target.value)}
                          className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-neutral-300">{s.inputBgColor || '#FFFFFF'}</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Border Color</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={s.inputBorderColor || '#E5E7EB'}
                          onChange={(e) => updateSetting('inputBorderColor', e.target.value)}
                          className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-neutral-300">{s.inputBorderColor || '#E5E7EB'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Corner Radius</label>
                      <select
                        value={s.inputBorderRadius || 'rounded-xl'}
                        onChange={(e) => updateSetting('inputBorderRadius', e.target.value)}
                        className="w-full bg-[#121214] text-xs border border-neutral-700 rounded-lg px-2 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="rounded-none">Square (0px)</option>
                        <option value="rounded-md">Subtle (6px)</option>
                        <option value="rounded-xl">Rounded (12px)</option>
                        <option value="rounded-full">Pill / Circle</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Field Spacing</label>
                      <select
                        value={s.gap || 'md'}
                        onChange={(e) => updateSetting('gap', e.target.value)}
                        className="w-full bg-[#121214] text-xs border border-neutral-700 rounded-lg px-2 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="sm">Compact (10px)</option>
                        <option value="md">Standard (16px)</option>
                        <option value="lg">Spacious (24px)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Submit Button Styling */}
                <div className="space-y-3 pb-3 border-b border-neutral-800">
                  <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider">
                    Submit Button Style
                  </h5>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Button Background</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={s.buttonBgColor || '#111827'}
                          onChange={(e) => updateSetting('buttonBgColor', e.target.value)}
                          className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-neutral-300">{s.buttonBgColor || '#111827'}</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-neutral-400 block mb-1">Button Text Color</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={s.buttonTextColor || '#FFFFFF'}
                          onChange={(e) => updateSetting('buttonTextColor', e.target.value)}
                          className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
                        />
                        <span className="text-[10px] font-mono text-neutral-300">{s.buttonTextColor || '#FFFFFF'}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-1">Button Corner Radius</label>
                    <select
                      value={s.buttonBorderRadius || 'rounded-xl'}
                      onChange={(e) => updateSetting('buttonBorderRadius', e.target.value)}
                      className="w-full bg-[#121214] text-xs border border-neutral-700 rounded-lg px-2 py-1.5 text-neutral-200 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="rounded-none">Square (0px)</option>
                      <option value="rounded-md">Subtle (6px)</option>
                      <option value="rounded-xl">Rounded (12px)</option>
                      <option value="rounded-full">Pill (9999px)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: ADVANCED (MARGINS, Z-INDEX, RESPONSIVE VISIBILITY) */}
        {/* ======================================================== */}
        {activeTab === 'advanced' && (
          <div className="space-y-4">
            {/* SPACING */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">
                  Margin Bottom (Spacing)
                </label>
                <span className="text-xs font-mono text-[#e21b5a]">{s.marginBottom ?? 16}px</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="4"
                value={s.marginBottom ?? 16}
                onChange={(e) => updateSetting('marginBottom', Number(e.target.value))}
                className="w-full accent-[#e21b5a]"
              />
            </div>

            {/* Z-INDEX */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Z-Index
              </label>
              <input
                type="number"
                value={s.zIndex ?? 1}
                onChange={(e) => updateSetting('zIndex', Number(e.target.value))}
                className="w-full bg-[#202024] border border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
              />
            </div>

            {/* RESPONSIVE VISIBILITY */}
            <div className="pt-3 border-t border-neutral-800 space-y-2">
              <h5 className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider mb-2">
                Responsive Visibility
              </h5>

              <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-750 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Monitor className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="text-xs text-neutral-300">Hide on Desktop</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!s.hideOnDesktop}
                  onChange={(e) => updateSetting('hideOnDesktop', e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-750 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Tablet className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="text-xs text-neutral-300">Hide on Tablet</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!s.hideOnTablet}
                  onChange={(e) => updateSetting('hideOnTablet', e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                />
              </label>

              <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-750 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-neutral-400" />
                  <span className="text-xs text-neutral-300">Hide on Mobile</span>
                </div>
                <input
                  type="checkbox"
                  checked={!!s.hideOnMobile}
                  onChange={(e) => updateSetting('hideOnMobile', e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-800 text-[#e21b5a]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
