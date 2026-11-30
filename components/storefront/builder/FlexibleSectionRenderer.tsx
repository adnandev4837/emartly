'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ThemeSectionInstance, FlexibleColumn, FlexibleElement } from '@/types/theme';
import { normalizeSectionColumns } from '@/services/flexibleSectionHelper';
import DynamicBlockRenderer from '@/components/storefront/blocks/DynamicBlockRenderer';
import {
  Plus,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Edit2,
  LayoutGrid,
  Columns as ColumnsIcon,
  CheckCircle2,
  Send,
  Loader2,
} from 'lucide-react';

interface FlexibleSectionRendererProps {
  section: ThemeSectionInstance;
  previewMode?: boolean;
  isActive?: boolean;
  activeColumnId?: string | null;
  activeElementId?: string | null;
  sampleProduct?: any;
  sampleCollection?: any;
  sampleProducts?: any[];
}

// Standalone runner for custom HTML containing inline styles and executable scripts
function ExecutableHtmlEmbed({ code }: { code?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !code) return;

    el.innerHTML = code;

    // Dynamically execute any embedded <script> tags
    const scripts = Array.from(el.querySelectorAll('script'));
    scripts.forEach((oldScript) => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach((attr) => {
        newScript.setAttribute(attr.name, attr.value);
      });
      newScript.appendChild(document.createTextNode(oldScript.innerHTML));
      oldScript.parentNode?.replaceChild(newScript, oldScript);
    });
  }, [code]);

  if (!code || !code.trim()) return null;

  return <div ref={containerRef} className="w-full overflow-hidden" />;
}

// Elementor-like Image Carousel Widget
function ImageCarouselWidget({ settings }: { settings: Record<string, any> }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const images = Array.isArray(settings.images) && settings.images.length > 0 ? settings.images : [
    { url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80', alt: 'Slide 1' },
    { url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80', alt: 'Slide 2' },
    { url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', alt: 'Slide 3' },
  ];
  const count = images.length;

  useEffect(() => {
    if (!settings.autoplay || count <= 1) return;
    const interval = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
    }, settings.autoplaySpeed || 3500);
    return () => clearInterval(interval);
  }, [settings.autoplay, settings.autoplaySpeed, count]);

  return (
    <div
      className={`relative w-full overflow-hidden ${settings.borderRadius || 'rounded-2xl'} group select-none`}
      style={{ marginBottom: `${settings.marginBottom ?? 20}px` }}
    >
      <div className={`w-full ${settings.aspectRatio || 'aspect-16/9'} relative bg-neutral-900`}>
        {images.map((img: any, idx: number) => (
          <img
            key={img.id || idx}
            src={img.url || img.imageUrl}
            alt={img.alt || 'Carousel image'}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
              idx === activeIdx ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          />
        ))}
      </div>

      {/* Nav Arrows */}
      {settings.showArrows !== false && count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIdx((prev) => (prev - 1 + count) % count);
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIdx((prev) => (prev + 1) % count);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Pagination Dots */}
      {settings.showDots !== false && count > 1 && (
        <div className="absolute bottom-3 inset-x-0 z-20 flex justify-center gap-1.5">
          {images.map((_: any, idx: number) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx(idx);
              }}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIdx ? 'w-5 bg-white shadow-sm' : 'w-1.5 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Elementor-like Form Builder Widget
function FormBuilderWidget({
  settings,
  previewMode,
}: {
  settings: Record<string, any>;
  previewMode?: boolean;
}) {
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const fields: any[] = Array.isArray(settings.fields) && settings.fields.length > 0
    ? settings.fields
    : [
        { id: 'f-name', type: 'text', label: 'Full Name', placeholder: 'Jane Doe', required: true, columnWidth: '50%' },
        { id: 'f-email', type: 'email', label: 'Email Address', placeholder: 'jane@example.com', required: true, columnWidth: '50%' },
        { id: 'f-phone', type: 'tel', label: 'Phone Number', placeholder: '+1 (555) 000-0000', required: false, columnWidth: '50%' },
        { id: 'f-subject', type: 'select', label: 'Inquiry Topic', placeholder: 'Select topic...', required: false, options: 'General Inquiry, Custom Orders, Support, Press', columnWidth: '50%' },
        { id: 'f-message', type: 'textarea', label: 'Message', placeholder: 'How can our team assist you?', required: true, rows: 4, columnWidth: '100%' },
      ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      if (!previewMode && settings.redirectUrl && settings.redirectUrl.trim()) {
        window.location.href = settings.redirectUrl;
      }
    }, 600);
  };

  const gapClass =
    settings.gap === 'sm' ? 'gap-2.5' : settings.gap === 'lg' ? 'gap-6' : 'gap-4';

  const inputRadius = settings.inputBorderRadius || 'rounded-xl';
  const buttonRadius = settings.buttonBorderRadius || 'rounded-xl';

  const getColSpanClass = (width?: string) => {
    switch (width) {
      case '25%':
        return 'w-full sm:w-[calc(25%-0.75rem)]';
      case '33%':
      case '33.3%':
        return 'w-full sm:w-[calc(33.33%-0.75rem)]';
      case '50%':
        return 'w-full sm:w-[calc(50%-0.5rem)]';
      case '100%':
      default:
        return 'w-full';
    }
  };

  return (
    <div
      className="w-full text-left"
      style={{ marginBottom: `${settings.marginBottom ?? 24}px` }}
    >
      {/* Optional Form Title & Subtitle */}
      {(settings.title || settings.subtitle) && (
        <div className="mb-5">
          {settings.title && (
            <h3 className="text-xl sm:text-2xl font-serif font-medium text-gray-900 tracking-tight">
              {settings.title}
            </h3>
          )}
          {settings.subtitle && (
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {settings.subtitle}
            </p>
          )}
        </div>
      )}

      {/* Success Banner */}
      {isSubmitted ? (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-3 animate-in fade-in zoom-in-95 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-emerald-900">
              Submission Received
            </h4>
            <p className="text-xs text-emerald-700 mt-0.5 leading-relaxed">
              {settings.successMessage || 'Thank you! Your message has been received successfully.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setFormData({});
              }}
              className="mt-3 text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 underline"
            >
              Send another response
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={`flex flex-wrap ${gapClass} items-start`}>
          {fields.map((field: any, fIdx: number) => {
            const colWidthClass = getColSpanClass(field.columnWidth);
            const fieldId = field.id || `field-${fIdx}`;
            const isSelect = field.type === 'select';
            const isTextarea = field.type === 'textarea';
            const isCheckbox = field.type === 'checkbox';

            const selectOptions = (field.options || '')
              .split(',')
              .map((opt: string) => opt.trim())
              .filter(Boolean);

            if (isCheckbox) {
              return (
                <div key={fieldId} className={`${colWidthClass} flex items-center gap-2 pt-1`}>
                  <input
                    type="checkbox"
                    id={fieldId}
                    required={field.required}
                    checked={!!formData[fieldId]}
                    onChange={(e) => setFormData({ ...formData, [fieldId]: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300 accent-emerald-600 cursor-pointer"
                  />
                  <label
                    htmlFor={fieldId}
                    className="text-xs text-gray-600 select-none cursor-pointer"
                    style={{ color: settings.labelTextColor }}
                  >
                    {field.label}
                    {field.required && <span className="text-rose-500 ml-1">*</span>}
                  </label>
                </div>
              );
            }

            return (
              <div key={fieldId} className={`${colWidthClass} flex flex-col`}>
                {settings.showLabels !== false && field.label && (
                  <label
                    htmlFor={fieldId}
                    className="text-xs font-medium text-gray-700 mb-1.5 flex items-center"
                    style={{ color: settings.labelTextColor }}
                  >
                    <span>{field.label}</span>
                    {field.required && <span className="text-rose-500 ml-1">*</span>}
                  </label>
                )}

                {isTextarea ? (
                  <textarea
                    id={fieldId}
                    rows={field.rows || 4}
                    required={field.required}
                    placeholder={settings.showPlaceholders !== false ? field.placeholder : ''}
                    value={formData[fieldId] || ''}
                    onChange={(e) => setFormData({ ...formData, [fieldId]: e.target.value })}
                    className={`w-full px-3.5 py-2.5 text-xs text-gray-900 border transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 ${inputRadius}`}
                    style={{
                      backgroundColor: settings.inputBgColor || '#FFFFFF',
                      borderColor: settings.inputBorderColor || '#E5E7EB',
                      color: settings.inputTextColor || '#111827',
                    }}
                  />
                ) : isSelect ? (
                  <select
                    id={fieldId}
                    required={field.required}
                    value={formData[fieldId] || ''}
                    onChange={(e) => setFormData({ ...formData, [fieldId]: e.target.value })}
                    className={`w-full px-3.5 py-2.5 text-xs text-gray-900 border transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 ${inputRadius}`}
                    style={{
                      backgroundColor: settings.inputBgColor || '#FFFFFF',
                      borderColor: settings.inputBorderColor || '#E5E7EB',
                      color: settings.inputTextColor || '#111827',
                    }}
                  >
                    <option value="">{field.placeholder || 'Select...'}</option>
                    {selectOptions.map((opt: string, oIdx: number) => (
                      <option key={oIdx} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type || 'text'}
                    id={fieldId}
                    required={field.required}
                    placeholder={settings.showPlaceholders !== false ? field.placeholder : ''}
                    value={formData[fieldId] || ''}
                    onChange={(e) => setFormData({ ...formData, [fieldId]: e.target.value })}
                    className={`w-full px-3.5 py-2.5 text-xs text-gray-900 border transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600 ${inputRadius}`}
                    style={{
                      backgroundColor: settings.inputBgColor || '#FFFFFF',
                      borderColor: settings.inputBorderColor || '#E5E7EB',
                      color: settings.inputTextColor || '#111827',
                    }}
                  />
                )}
              </div>
            );
          })}

          {/* Submit Button Row */}
          <div
            className={`w-full pt-2 flex ${
              settings.buttonAlign === 'center'
                ? 'justify-center'
                : settings.buttonAlign === 'right'
                ? 'justify-end'
                : 'justify-start'
            }`}
          >
            <button
              type="submit"
              disabled={isSubmitting}
              className={`${
                settings.buttonWidth === 'w-full' ? 'w-full' : 'w-auto'
              } px-6 py-3 text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-xs hover:opacity-90 active:scale-98 disabled:opacity-50 ${buttonRadius}`}
              style={{
                backgroundColor: settings.buttonBgColor || '#111827',
                color: settings.buttonTextColor || '#FFFFFF',
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <span>{settings.buttonText || 'Send Message'}</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function FlexibleSectionRenderer({
  section,
  previewMode = false,
  isActive = false,
  activeColumnId = null,
  activeElementId = null,
}: FlexibleSectionRendererProps) {
  if (section.isVisible === false) return null;

  const s = section.settings || {};
  const columns = normalizeSectionColumns(section);

  // Section Width
  const sectionWidth = s.sectionWidth || 'page';
  let widthClass = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';
  if (sectionWidth === 'full') {
    widthClass = 'w-full px-4 sm:px-6 lg:px-8';
  } else if (sectionWidth === 'wide') {
    widthClass = 'max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8';
  } else if (sectionWidth === 'narrow') {
    widthClass = 'max-w-3xl mx-auto px-4 sm:px-6 lg:px-8';
  }

  // Padding Y
  const paddingY = s.paddingY || 'py-16';

  // Layout direction
  const isStack = s.layout === 'stack';

  // Horizontal Alignment
  const hAlignClass =
    s.horizontalAlign === 'start'
      ? 'justify-start'
      : s.horizontalAlign === 'end'
      ? 'justify-end'
      : s.horizontalAlign === 'between'
      ? 'justify-between'
      : s.horizontalAlign === 'around'
      ? 'justify-around'
      : 'justify-center';

  // Vertical Alignment
  const vAlignClass =
    s.verticalAlign === 'start'
      ? 'items-start'
      : s.verticalAlign === 'center'
      ? 'items-center'
      : s.verticalAlign === 'end'
      ? 'items-end'
      : 'items-stretch';

  // Column Gap
  const gapClass =
    s.columnGap === 'none'
      ? 'gap-0'
      : s.columnGap === 'sm'
      ? 'gap-3 sm:gap-4'
      : s.columnGap === 'lg'
      ? 'gap-8 sm:gap-10'
      : s.columnGap === 'xl'
      ? 'gap-12 sm:gap-16'
      : 'gap-6';

  // Background style
  const bgImage = s.bgImage || s.image || '';
  const overlayDarkness = s.overlayOpacity !== undefined ? Number(s.overlayOpacity) / 100 : 0;

  // Responsive visibility
  const sectionVisibilityClass = [
    s.hideOnDesktop ? 'md:hidden' : '',
    s.hideOnTablet ? 'max-md:sm:hidden' : '',
    s.hideOnMobile ? 'max-sm:hidden' : '',
  ].filter(Boolean).join(' ');

  return (
    <section
      data-section-id={section.id}
      className={`group/section relative w-full ${paddingY} ${sectionVisibilityClass} transition-all ${s.minHeight || ''} ${
        previewMode
          ? isActive
            ? 'ring-2 ring-[#0e8388] ring-offset-2'
            : 'hover:ring-1 hover:ring-[#0e8388]/60'
          : ''
      }`}
      style={{
        backgroundColor: s.bgColor || undefined,
        ...(s.customWidth && sectionWidth === 'custom' ? { maxWidth: s.customWidth, margin: '0 auto' } : {}),
      }}
    >
      {/* ELEMENTOR-LIKE SECTION FLOATING ACTION TOOLBAR */}
      {previewMode && (
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 flex items-center bg-[#0e8388] text-white rounded-md shadow-xl text-[10px] font-semibold tracking-wide overflow-hidden transition-all duration-200 ${
            isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-95 group-hover/section:opacity-100 group-hover/section:scale-100'
          }`}
        >
          <button
            type="button"
            title="Add Section Above"
            onClick={(e) => {
              e.stopPropagation();
              window.parent?.postMessage({ type: 'AURA_ACTION_ADD_SECTION_ABOVE', sectionId: section.id }, '*');
            }}
            className="px-2 py-1 hover:bg-[#095f63] border-r border-[#095f63]/60 flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" />
          </button>
          <div
            title="Edit Section Settings"
            className="px-2.5 py-1 flex items-center gap-1 cursor-pointer hover:bg-[#095f63] select-none"
          >
            <span className="font-mono text-[9px] opacity-80">⋮⋮</span>
            <span>Section</span>
          </div>
          <button
            type="button"
            title="Duplicate Section"
            onClick={(e) => {
              e.stopPropagation();
              window.parent?.postMessage({ type: 'AURA_ACTION_DUPLICATE_SECTION', sectionId: section.id }, '*');
            }}
            className="px-2 py-1 hover:bg-[#095f63] border-l border-[#095f63]/60"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Delete Section"
            onClick={(e) => {
              e.stopPropagation();
              window.parent?.postMessage({ type: 'AURA_ACTION_DELETE_SECTION', sectionId: section.id }, '*');
            }}
            className="px-2 py-1 hover:bg-rose-600 border-l border-[#095f63]/60"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Background Image & Overlay */}
      {bgImage && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <img
            src={bgImage}
            alt={s.heading || 'Background'}
            className="w-full h-full object-cover object-center"
          />
          {overlayDarkness > 0 && (
            <div
              className="absolute inset-0 bg-black"
              style={{ opacity: overlayDarkness }}
            />
          )}
        </div>
      )}

      {/* Main Content Container */}
      <div className={`relative z-10 ${widthClass}`}>
        {/* Optional Section Heading */}
        {(s.heading || s.subheading) && (
          <div className="mb-10 text-center max-w-3xl mx-auto">
            {s.subheading && (
              <span className="text-xs font-semibold tracking-widest text-emerald-600 uppercase mb-2 block">
                {s.subheading}
              </span>
            )}
            {s.heading && (
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-gray-900 font-normal tracking-tight">
                {s.heading}
              </h2>
            )}
          </div>
        )}

        {/* Columns / Containers Container */}
        {columns.length === 0 ? (
          /* Empty layout placeholder for blank section */
          previewMode ? (
            <div className="py-14 text-center border-2 border-dashed border-[#0e8388]/60 hover:border-[#0e8388] rounded-3xl bg-[#0e8388]/5 p-8 transition-all">
              <ColumnsIcon className="w-8 h-8 text-[#0e8388] mx-auto mb-2 opacity-80" />
              <p className="text-sm font-semibold text-gray-800">Empty Container</p>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Select a column preset or click &quot;+ Add Column&quot; to begin building your layout.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  window.parent?.postMessage({ type: 'AURA_ACTION_ADD_COLUMN_TO_SECTION', sectionId: section.id }, '*');
                }}
                className="mt-3.5 px-3.5 py-1.5 rounded-lg bg-[#0e8388] hover:bg-[#095f63] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Column
              </button>
            </div>
          ) : null
        ) : (
          <div
            className={`w-full ${
              isStack
                ? 'flex flex-col'
                : s.mobileLayout === 'scroll'
                ? `flex ${hAlignClass} ${vAlignClass} ${gapClass} flex-nowrap overflow-x-auto pb-4 snap-x md:flex-wrap md:overflow-visible`
                : `flex flex-wrap ${hAlignClass} ${vAlignClass} ${gapClass} ${s.reverseOnMobile ? 'flex-col-reverse md:flex-row' : ''}`
            }`}
          >
            {columns.map((col, cIdx) => {
              const isColActive = previewMode && (activeColumnId === col.id || activeColumnId === `col-${cIdx}`);
              const colWidth = col.width || '50%';

              // Calculate flexible flexbox width styles
              const flexGrow = col.flexGrow ?? (colWidth === 'auto' ? 1 : 0);
              const flexShrink = col.flexShrink ?? 0;
              const flexBasis = col.flexBasis || (colWidth === 'auto' ? 'auto' : colWidth);
              const maxWidth = col.maxWidth || (colWidth === 'auto' ? 'none' : colWidth);
              const minWidth = col.minWidth || '0px';

              // Internal alignment
              const vAlignInternal =
                col.verticalAlign === 'center'
                  ? 'justify-center'
                  : col.verticalAlign === 'end'
                  ? 'justify-end'
                  : col.verticalAlign === 'between'
                  ? 'justify-between'
                  : 'justify-start';

              const hAlignInternal =
                col.horizontalAlign === 'center'
                  ? 'text-center items-center'
                  : col.horizontalAlign === 'end'
                  ? 'text-right items-end'
                  : 'text-left items-start';

              // Padding
              const paddingClass =
                col.padding === 'none'
                  ? 'p-0'
                  : col.padding === 'sm'
                  ? 'p-4'
                  : col.padding === 'lg'
                  ? 'p-8 sm:p-10'
                  : 'p-6';

              // Card / Container styling
              const cardClass =
                col.border === 'card' || col.cardStyle === 'card'
                  ? 'bg-white border border-gray-200/90 rounded-2xl shadow-xs'
                  : col.border === 'subtle' || col.cardStyle === 'subtle'
                  ? 'bg-gray-50/90 border border-gray-100 rounded-2xl'
                  : col.border === 'dark' || col.cardStyle === 'dark'
                  ? 'bg-neutral-900 text-white border border-neutral-800 rounded-2xl'
                  : col.border === 'solid'
                  ? 'border border-gray-300 rounded-2xl'
                  : 'bg-transparent';

              const gapInternal =
                col.gap === 'none'
                  ? 'space-y-0'
                  : col.gap === 'sm'
                  ? 'space-y-2'
                  : col.gap === 'lg'
                  ? 'space-y-6'
                  : col.gap === 'xl'
                  ? 'space-y-8'
                  : 'space-y-4';

              const elements = col.elements || [];
              const colVisibilityClass = [
                col.hideOnDesktop ? 'md:hidden' : '',
                col.hideOnTablet ? 'max-md:sm:hidden' : '',
                col.hideOnMobile ? 'max-sm:hidden' : '',
              ].filter(Boolean).join(' ');

              return (
                <div
                  key={col.id || `col-${cIdx}`}
                  data-column-id={col.id}
                  data-block-id={col.id}
                  className={`group/col w-full relative transition-all ${cardClass} ${paddingClass} ${colVisibilityClass} ${
                    previewMode
                      ? isColActive
                        ? 'ring-2 ring-blue-500 ring-offset-1'
                        : 'hover:ring-1 hover:ring-blue-400/60'
                      : ''
                  }`}
                  style={{
                    flexGrow,
                    flexShrink,
                    flexBasis,
                    maxWidth,
                    minWidth,
                    backgroundColor: col.bgColor || undefined,
                    borderRadius: col.borderRadius || undefined,
                  }}
                >
                  {/* ELEMENTOR-LIKE COLUMN TOP-LEFT HANDLE */}
                  {previewMode && (
                    <div
                      className={`absolute top-0 left-0 z-30 flex items-center bg-[#2563eb] text-white rounded-tl-xl rounded-br-lg text-[9px] font-semibold overflow-hidden shadow-md transition-opacity duration-150 ${
                        isColActive ? 'opacity-100' : 'opacity-0 group-hover/col:opacity-100'
                      }`}
                    >
                      <div className="px-2 py-0.5 flex items-center gap-1 cursor-pointer select-none hover:bg-blue-700">
                        <span>⧉ Container ({colWidth})</span>
                      </div>
                      <button
                        type="button"
                        title="Add Element to this Column"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.parent?.postMessage(
                            { type: 'AURA_ACTION_ADD_ELEMENT_TO_COLUMN', sectionId: section.id, columnId: col.id },
                            '*'
                          );
                        }}
                        className="px-1.5 py-0.5 hover:bg-emerald-600 border-l border-white/20"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate Column"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.parent?.postMessage(
                            { type: 'AURA_ACTION_DUPLICATE_COLUMN', sectionId: section.id, columnId: col.id },
                            '*'
                          );
                        }}
                        className="px-1.5 py-0.5 hover:bg-blue-700 border-l border-white/20"
                      >
                        <Copy className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete Column"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.parent?.postMessage(
                            { type: 'AURA_ACTION_DELETE_COLUMN', sectionId: section.id, columnId: col.id },
                            '*'
                          );
                        }}
                        className="px-1.5 py-0.5 hover:bg-rose-600 border-l border-white/20"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}

                  <div className={`flex flex-col ${vAlignInternal} ${hAlignInternal} h-full w-full ${gapInternal}`}>
                    {elements.length === 0 ? (
                      previewMode ? (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            window.parent?.postMessage(
                              { type: 'AURA_ACTION_ADD_ELEMENT_TO_COLUMN', sectionId: section.id, columnId: col.id },
                              '*'
                            );
                          }}
                          className="py-8 w-full text-center border border-dashed border-gray-300 hover:border-blue-500 rounded-xl bg-gray-50/50 hover:bg-blue-50/20 p-4 cursor-pointer transition-all group/empty"
                        >
                          <div className="w-7 h-7 mx-auto rounded-full bg-blue-100 group-hover/empty:bg-blue-500 text-blue-600 group-hover/empty:text-white flex items-center justify-center transition-colors mb-1.5 shadow-2xs">
                            <Plus className="w-3.5 h-3.5" />
                          </div>
                          <p className="text-xs font-semibold text-gray-700">Empty Container ({colWidth})</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">Click to add heading, text, image, or button</p>
                        </div>
                      ) : null
                    ) : (
                      elements.map((el, eIdx) => {
                        if (el.isVisible === false) return null;
                        const isElActive = previewMode && (activeElementId === el.id || activeElementId === `el-${eIdx}`);
                        const elVisibilityClass = [
                          el.settings?.hideOnDesktop ? 'md:hidden' : '',
                          el.settings?.hideOnTablet ? 'max-md:sm:hidden' : '',
                          el.settings?.hideOnMobile ? 'max-sm:hidden' : '',
                        ].filter(Boolean).join(' ');

                        return (
                          <div
                            key={el.id || `el-${eIdx}`}
                            data-element-id={el.id}
                            data-block-id={el.id}
                            className={`group/el w-full relative transition-all ${elVisibilityClass} ${
                              previewMode
                                ? isElActive
                                  ? 'ring-2 ring-[#e21b5a] rounded-lg p-1 -m-1'
                                  : 'hover:ring-1 hover:ring-[#e21b5a]/60 rounded-lg'
                                : ''
                            }`}
                          >
                            {/* ELEMENTOR-LIKE WIDGET FLOATING MINI TOOLBAR */}
                            {previewMode && (
                              <div
                                className={`absolute -top-3.5 right-1 z-30 flex items-center bg-[#e21b5a] text-white rounded-md text-[9px] font-semibold overflow-hidden shadow-lg transition-opacity duration-150 ${
                                  isElActive ? 'opacity-100' : 'opacity-0 group-hover/el:opacity-100'
                                }`}
                              >
                                <div className="px-2 py-0.5 flex items-center gap-1 cursor-pointer select-none hover:bg-[#c2185b]">
                                  <Edit2 className="w-2.5 h-2.5" />
                                  <span className="capitalize">{el.type}</span>
                                </div>
                                <button
                                  type="button"
                                  title="Duplicate Widget"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.parent?.postMessage(
                                      { type: 'AURA_ACTION_DUPLICATE_ELEMENT', sectionId: section.id, columnId: col.id, elementId: el.id },
                                      '*'
                                    );
                                  }}
                                  className="px-1.5 py-0.5 hover:bg-[#c2185b] border-l border-white/20"
                                >
                                  <Copy className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete Widget"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.parent?.postMessage(
                                      { type: 'AURA_ACTION_DELETE_ELEMENT', sectionId: section.id, columnId: col.id, elementId: el.id },
                                      '*'
                                    );
                                  }}
                                  className="px-1.5 py-0.5 hover:bg-rose-700 border-l border-white/20"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            )}

                            {/* Render Widget Content */}
                            {el.type === 'image-carousel' ? (
                              <ImageCarouselWidget settings={el.settings || {}} />
                            ) : el.type === 'form' ? (
                              <FormBuilderWidget settings={el.settings || {}} previewMode={previewMode} />
                            ) : el.type === 'custom-html' || el.type === 'html' ? (
                              <ExecutableHtmlEmbed code={el.settings?.html || el.settings?.code || (el as any).html || (el as any).code} />
                            ) : el.type === 'container' ? (
                              <div
                                className={`w-full p-4 rounded-xl border border-dashed border-gray-300 ${
                                  el.settings?.direction === 'row' ? 'flex flex-row gap-4' : 'flex flex-col gap-3'
                                }`}
                                style={{ backgroundColor: el.settings?.bgColor || 'transparent' }}
                              >
                                <span className="text-[10px] uppercase font-semibold text-gray-400 block mb-1">
                                  Inner Container
                                </span>
                              </div>
                            ) : (
                              <DynamicBlockRenderer
                                block={{
                                  id: el.id,
                                  type: el.type,
                                  settings: el.settings || {},
                                  isVisible: el.isVisible,
                                }}
                                previewMode={previewMode}
                                isActive={isElActive}
                              />
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
