'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Star,
  Shield,
  Truck,
  Award,
  Heart,
  Check,
  Clock,
  ShoppingBag,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface BlockRendererProps {
  block: {
    id?: string;
    type?: string;
    settings?: Record<string, any>;
    isVisible?: boolean;
    [key: string]: any;
  };
  previewMode?: boolean;
  isActive?: boolean;
}

export default function DynamicBlockRenderer({
  block,
  previewMode = false,
  isActive = false,
}: BlockRendererProps) {
  if (block.isVisible === false) return null;

  const type = block.type || block.blockType || 'text';
  let s: Record<string, any> = {};
  if (typeof block.settings === 'object' && block.settings !== null) {
    s = { ...block, ...block.settings };
  } else if (typeof block.settings === 'string') {
    try {
      s = { ...block, ...JSON.parse(block.settings) };
    } catch {
      s = block;
    }
  } else {
    s = block;
  }

  const renderContent = () => {
    switch (type) {
      // -------------------------------------------------------------
      // TEXT BLOCKS
      // -------------------------------------------------------------
      case 'heading': {
        const align =
          s.alignment === 'left' ? 'text-left' : s.alignment === 'right' ? 'text-right' : 'text-center';
        const font = s.fontFamily === 'serif' ? 'font-serif' : s.fontFamily === 'mono' ? 'font-mono' : 'font-sans';
        const Tag = (s.level || 'h2') as any;

        return (
          <div className={align} style={{ marginBottom: `${s.marginBottom ?? 16}px` }}>
            <Tag
              className={`${font} ${s.fontSize || 'text-3xl sm:text-5xl'} ${s.fontWeight || 'font-normal'} leading-tight tracking-tight`}
              style={{ color: s.textColor || '#111827' }}
            >
              {s.text || 'Heading Title'}
            </Tag>
          </div>
        );
      }

      case 'subheading': {
        const align =
          s.alignment === 'left' ? 'text-left' : s.alignment === 'right' ? 'text-right' : 'text-center';

        return (
          <div className={align} style={{ marginBottom: `${s.marginBottom ?? 8}px` }}>
            <span
              className={`text-xs font-semibold ${s.uppercase !== false ? 'uppercase tracking-widest' : ''}`}
              style={{ color: s.textColor || '#10B981' }}
            >
              {s.text || 'Subheading Label'}
            </span>
          </div>
        );
      }

      case 'text': {
        const align =
          s.alignment === 'left' ? 'text-left' : s.alignment === 'right' ? 'text-right' : 'text-center';
        const maxW = s.maxWidth || 'max-w-2xl';

        return (
          <div
            className={`${align} ${maxW} mx-auto`}
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            <p
              className={`${s.fontSize || 'text-base'} leading-relaxed font-light`}
              style={{ color: s.textColor || '#4B5563' }}
            >
              {s.content || s.text || ''}
            </p>
          </div>
        );
      }

      case 'rich-text': {
        const align = s.alignment === 'left' ? 'text-left' : 'text-center';

        return (
          <div
            className={`prose max-w-2xl mx-auto ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 24}px`, color: s.textColor || '#374151' }}
            dangerouslySetInnerHTML={{ __html: s.content || '' }}
          />
        );
      }

      case 'announcement-text': {
        const align =
          s.alignment === 'left' ? 'justify-start' : s.alignment === 'right' ? 'justify-end' : 'justify-center';

        const content = (
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium border border-black/5 shadow-2xs ${align}`}
            style={{
              backgroundColor: s.bgColor || '#064E3B',
              color: s.textColor || '#34D399',
            }}
          >
            {s.badge && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/20 uppercase tracking-wider">
                {s.badge}
              </span>
            )}
            <span>{s.text || 'Announcement notice'}</span>
          </div>
        );

        return (
          <div
            className={`flex ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
          >
            {s.linkUrl ? <Link href={s.linkUrl}>{content}</Link> : content}
          </div>
        );
      }

      case 'custom-html': {
        return (
          <div
            className="w-full"
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
            dangerouslySetInnerHTML={{ __html: s.html || s.text || '' }}
          />
        );
      }

      // -------------------------------------------------------------
      // MEDIA BLOCKS
      // -------------------------------------------------------------
      case 'image': {
        const align =
          s.alignment === 'left'
            ? 'justify-start text-left'
            : s.alignment === 'right'
            ? 'justify-end text-right'
            : 'justify-center text-center';

        const imgElement = (
          <div
            className={`overflow-hidden shadow-xs ${s.width || 'w-full'} ${s.borderRadius || 'rounded-xl'}`}
          >
            {s.imageUrl && (
              <img
                src={s.imageUrl}
                alt={s.altText || 'Visual'}
                className={`w-full object-cover ${s.aspectRatio || 'aspect-16/9'}`}
              />
            )}
            {s.caption && <p className="text-xs text-gray-400 mt-2 italic">{s.caption}</p>}
          </div>
        );

        return (
          <div
            className={`flex ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            {s.linkUrl ? <Link href={s.linkUrl} className="w-full flex justify-center">{imgElement}</Link> : imgElement}
          </div>
        );
      }

      case 'video': {
        return (
          <div
            className={`overflow-hidden shadow-xs mx-auto ${s.borderRadius || 'rounded-xl'}`}
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            <video
              src={s.videoUrl}
              poster={s.posterImage}
              autoPlay={s.autoplay !== false}
              loop={s.loop !== false}
              controls={s.controls !== false}
              muted
              playsInline
              className="w-full h-auto aspect-16/9 object-cover"
            />
          </div>
        );
      }

      case 'icon': {
        const align =
          s.alignment === 'left' ? 'justify-start' : s.alignment === 'right' ? 'justify-end' : 'justify-center';

        const IconComponent =
          s.iconName === 'Star'
            ? Star
            : s.iconName === 'Shield'
            ? Shield
            : s.iconName === 'Truck'
            ? Truck
            : s.iconName === 'Award'
            ? Award
            : s.iconName === 'Heart'
            ? Heart
            : s.iconName === 'Check'
            ? Check
            : s.iconName === 'Clock'
            ? Clock
            : s.iconName === 'ShoppingBag'
            ? ShoppingBag
            : Sparkles;

        const isCircle = s.shape === 'circle';
        const isRoundedSquare = s.shape === 'rounded-square';

        return (
          <div
            className={`flex ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
          >
            <div
              className={`flex items-center justify-center p-3 transition-transform hover:scale-105 ${
                isCircle ? 'rounded-full' : isRoundedSquare ? 'rounded-xl' : ''
              }`}
              style={{
                backgroundColor: s.shape !== 'none' ? s.frameBgColor || '#ECFDF5' : 'transparent',
              }}
            >
              <IconComponent
                className={s.size || 'w-7 h-7'}
                style={{ color: s.iconColor || '#10B981' }}
              />
            </div>
          </div>
        );
      }

      case 'logo': {
        return (
          <div
            className="flex items-center justify-center px-4"
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
          >
            {s.linkUrl ? (
              <Link href={s.linkUrl} target="_blank">
                <img
                  src={s.imageUrl}
                  alt={s.brandName || 'Partner'}
                  style={{ maxHeight: `${s.maxHeight || 36}px` }}
                  className="object-contain opacity-80 hover:opacity-100 transition-opacity"
                />
              </Link>
            ) : (
              <img
                src={s.imageUrl}
                alt={s.brandName || 'Partner'}
                style={{ maxHeight: `${s.maxHeight || 36}px` }}
                className="object-contain opacity-80"
              />
            )}
          </div>
        );
      }

      // -------------------------------------------------------------
      // ACTION BLOCKS
      // -------------------------------------------------------------
      case 'form': {
        const fields = Array.isArray(s.fields) && s.fields.length > 0 ? s.fields : [
          { id: 'f-name', type: 'text', label: 'Full Name', placeholder: 'Jane Doe', required: true, columnWidth: '50%' },
          { id: 'f-email', type: 'email', label: 'Email', placeholder: 'jane@example.com', required: true, columnWidth: '50%' },
          { id: 'f-message', type: 'textarea', label: 'Message', placeholder: 'How can we help?', required: true, rows: 4, columnWidth: '100%' },
        ];

        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert(s.successMessage || 'Thank you! Your message has been received.');
            }}
            className="w-full space-y-3 text-left"
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            {s.title && <h3 className="text-xl font-serif font-medium">{s.title}</h3>}
            {s.subtitle && <p className="text-xs text-gray-500">{s.subtitle}</p>}
            <div className="flex flex-wrap gap-3">
              {fields.map((f: any, idx: number) => {
                const width = f.columnWidth === '50%' ? 'w-full sm:w-[calc(50%-0.4rem)]' : 'w-full';
                return (
                  <div key={f.id || idx} className={width}>
                    {s.showLabels !== false && f.label && (
                      <label className="text-xs font-medium text-gray-700 block mb-1">
                        {f.label}{f.required && <span className="text-rose-500 ml-0.5">*</span>}
                      </label>
                    )}
                    {f.type === 'textarea' ? (
                      <textarea
                        rows={f.rows || 3}
                        required={f.required}
                        placeholder={f.placeholder}
                        className={`w-full px-3 py-2 text-xs border border-gray-300 ${s.inputBorderRadius || 'rounded-xl'} focus:outline-none focus:border-black`}
                      />
                    ) : (
                      <input
                        type={f.type || 'text'}
                        required={f.required}
                        placeholder={f.placeholder}
                        className={`w-full px-3 py-2 text-xs border border-gray-300 ${s.inputBorderRadius || 'rounded-xl'} focus:outline-none focus:border-black`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <button
              type="submit"
              className={`px-6 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all ${s.buttonBorderRadius || 'rounded-xl'}`}
              style={{
                backgroundColor: s.buttonBgColor || '#111827',
                color: s.buttonTextColor || '#FFFFFF',
                width: s.buttonWidth === 'w-full' ? '100%' : 'auto',
              }}
            >
              {s.buttonText || 'Send Message'}
            </button>
          </form>
        );
      }

      case 'button': {
        const align =
          s.alignment === 'left' ? 'justify-start' : s.alignment === 'right' ? 'justify-end' : 'justify-center';
        const isFull = !!s.fullWidth;
        const sizeClass =
          s.size === 'small'
            ? 'px-4 py-2 text-[11px]'
            : s.size === 'large'
            ? 'px-10 py-4 text-sm'
            : 'px-8 py-3.5 text-xs';

        return (
          <div
            className={`flex ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
          >
            <Link
              href={s.linkUrl || '/collections/all'}
              target={s.openInNewTab ? '_blank' : '_self'}
              className={`inline-flex items-center justify-center font-semibold uppercase tracking-wider transition-all duration-200 shadow-xs hover:shadow-md ${
                s.borderRadius || 'rounded-md'
              } ${sizeClass} ${isFull ? 'w-full' : ''}`}
              style={{
                backgroundColor: s.style === 'secondary' ? 'transparent' : s.bgColor || '#111827',
                color: s.style === 'secondary' ? s.bgColor || '#111827' : s.textColor || '#FFFFFF',
                border: s.style === 'secondary' ? `1px solid ${s.bgColor || '#111827'}` : 'none',
              }}
            >
              <span>{s.text || 'Explore'}</span>
            </Link>
          </div>
        );
      }

      case 'secondary-button': {
        const align =
          s.alignment === 'left' ? 'justify-start' : s.alignment === 'right' ? 'justify-end' : 'justify-center';

        return (
          <div
            className={`flex ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
          >
            <Link
              href={s.linkUrl || '/pages/about-us'}
              className={`inline-flex items-center justify-center px-7 py-3 text-xs font-semibold uppercase tracking-wider border transition-colors ${
                s.borderRadius || 'rounded-md'
              }`}
              style={{
                color: s.textColor || '#111827',
                borderColor: s.borderColor || '#E5E7EB',
                backgroundColor: 'transparent',
              }}
            >
              {s.text || 'Learn More'}
            </Link>
          </div>
        );
      }

      case 'link': {
        const align =
          s.alignment === 'left' ? 'justify-start' : s.alignment === 'right' ? 'justify-end' : 'justify-center';

        return (
          <div
            className={`flex ${align}`}
            style={{ marginBottom: `${s.marginBottom ?? 16}px` }}
          >
            <Link
              href={s.linkUrl || '#'}
              className="text-xs font-semibold underline underline-offset-4 hover:opacity-75 transition-opacity"
              style={{ color: s.textColor || '#111827' }}
            >
              {s.text || 'Learn More →'}
            </Link>
          </div>
        );
      }

      // -------------------------------------------------------------
      // LAYOUT BLOCKS
      // -------------------------------------------------------------
      case 'columns': {
        const count = Number(s.columnCount) || 2;
        const gridClass = count === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';

        return (
          <div
            className={`grid ${gridClass} gap-8 items-start`}
            style={{ marginBottom: `${s.marginBottom ?? 32}px` }}
          >
            <div className="p-4 bg-gray-50/70 border border-gray-100 rounded-xl space-y-2">
              <h4 className="font-serif text-base font-medium text-gray-900">{s.col1Title}</h4>
              <p className="text-xs text-gray-600 leading-relaxed">{s.col1Text}</p>
            </div>
            <div className="p-4 bg-gray-50/70 border border-gray-100 rounded-xl space-y-2">
              <h4 className="font-serif text-base font-medium text-gray-900">{s.col2Title}</h4>
              <p className="text-xs text-gray-600 leading-relaxed">{s.col2Text}</p>
            </div>
            {count === 3 && (
              <div className="p-4 bg-gray-50/70 border border-gray-100 rounded-xl space-y-2">
                <h4 className="font-serif text-base font-medium text-gray-900">{s.col3Title}</h4>
                <p className="text-xs text-gray-600 leading-relaxed">{s.col3Text}</p>
              </div>
            )}
          </div>
        );
      }

      case 'spacer': {
        return <div style={{ height: `${s.height || 32}px` }} />;
      }

      case 'divider': {
        const widthClass =
          s.width === 'w-1/4'
            ? 'w-1/4'
            : s.width === 'w-1/2'
            ? 'w-1/2'
            : s.width === 'w-3/4'
            ? 'w-3/4'
            : 'w-full';

        return (
          <div
            className="flex justify-center"
            style={{ margin: `${s.margin ?? 24}px 0` }}
          >
            <hr
              className={`${widthClass}`}
              style={{
                borderStyle: s.style || 'solid',
                borderColor: s.color || '#E5E7EB',
                borderTopWidth: '1px',
              }}
            />
          </div>
        );
      }

      // -------------------------------------------------------------
      // STORE DATA BLOCKS
      // -------------------------------------------------------------
      case 'product-card': {
        return (
          <div
            className="max-w-sm mx-auto bg-white border border-gray-100 rounded-xl overflow-hidden shadow-xs hover:shadow-lg transition-shadow"
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            {s.imageUrl && (
              <div className="aspect-square bg-gray-100 overflow-hidden">
                <img
                  src={s.imageUrl}
                  alt={s.title || 'Product'}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
            )}
            <div className="p-4 space-y-2">
              {s.vendor && (
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest block">
                  {s.vendor}
                </span>
              )}
              <h4 className="text-sm font-serif font-normal text-gray-900 truncate">{s.title}</h4>
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-gray-900">{s.price || '$295.00'}</span>
                {s.compareAtPrice && (
                  <span className="text-xs text-gray-400 line-through">{s.compareAtPrice}</span>
                )}
              </div>
              {s.showQuickAdd !== false && (
                <Link
                  href={s.productUrl || '/collections/all'}
                  className="block w-full py-2 bg-gray-950 text-white hover:bg-gray-800 text-[11px] font-semibold uppercase tracking-wider text-center rounded transition-colors"
                >
                  View Object
                </Link>
              )}
            </div>
          </div>
        );
      }

      case 'collection-card': {
        return (
          <Link
            href={s.linkUrl || '/collections/all'}
            className="block relative h-64 rounded-xl overflow-hidden shadow-xs group"
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            {s.imageUrl && (
              <img
                src={s.imageUrl}
                alt={s.title || 'Collection'}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-4 text-white">
              <h4 className="font-serif text-lg font-medium">{s.title}</h4>
              {s.subtitle && <p className="text-xs text-gray-300 mt-0.5">{s.subtitle}</p>}
            </div>
          </Link>
        );
      }

      case 'image-with-text': {
        const isLeft = s.imagePosition !== 'right';
        return (
          <div
            className={`flex flex-col md:flex-row items-center gap-8 ${isLeft ? '' : 'md:flex-row-reverse'}`}
            style={{ marginBottom: `${s.marginBottom ?? 32}px` }}
          >
            <div className="w-full md:w-1/2">
              <div className="overflow-hidden rounded-xl bg-gray-100 aspect-4/3 relative">
                {s.imageUrl ? (
                  <img src={s.imageUrl} alt={s.heading || ''} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">No Image</div>
                )}
              </div>
            </div>
            <div className="w-full md:w-1/2 flex flex-col justify-center">
              {s.heading && <h3 className="font-serif text-2xl font-normal text-gray-900 mb-3">{s.heading}</h3>}
              {s.content && <p className="text-gray-600 text-sm leading-relaxed mb-6">{s.content}</p>}
              {s.buttonText && (
                <div>
                  <Link
                    href={s.buttonLink || '/collections/all'}
                    className="inline-flex px-6 py-2.5 bg-gray-950 text-white hover:bg-gray-800 text-xs font-semibold uppercase tracking-wider rounded transition-colors"
                  >
                    {s.buttonText}
                  </Link>
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'cta': {
        const isDark = s.themeStyle === 'dark';
        const isNeutral = s.themeStyle === 'neutral';
        const bgCls = isDark
          ? 'bg-gray-950 text-white'
          : isNeutral
          ? 'bg-amber-50/60 text-gray-900 border border-amber-200/60'
          : 'bg-transparent text-gray-900 border border-gray-300';

        return (
          <div
            className={`p-8 md:p-12 rounded-2xl text-center flex flex-col items-center ${bgCls}`}
            style={{ marginBottom: `${s.marginBottom ?? 32}px` }}
          >
            {s.headline && <h3 className="font-serif text-2xl md:text-3xl font-medium mb-3">{s.headline}</h3>}
            {s.subtext && (
              <p className={`max-w-xl text-sm leading-relaxed mb-6 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
                {s.subtext}
              </p>
            )}
            {s.buttonText && (
              <Link
                href={s.buttonLink || '/pages/contact'}
                className={`inline-flex px-7 py-3 text-xs font-semibold uppercase tracking-wider rounded transition-colors ${
                  isDark
                    ? 'bg-white text-gray-950 hover:bg-gray-100'
                    : 'bg-gray-950 text-white hover:bg-gray-800'
                }`}
              >
                {s.buttonText}
              </Link>
            )}
          </div>
        );
      }

      case 'container': {
        return (
          <div
            className={`w-full ${s.maxWidth || 'max-w-4xl'} ${s.padding || 'p-8'} ${s.borderRadius || 'rounded-xl'} mx-auto`}
            style={{
              backgroundColor: s.backgroundColor || '#F8FAFC',
              marginBottom: `${s.marginBottom ?? 24}px`,
            }}
          >
            {s.content && <p className="text-sm text-gray-700">{s.content}</p>}
          </div>
        );
      }

      case 'row': {
        return (
          <div
            className={`flex flex-wrap items-center ${s.justify || 'justify-center'} ${s.gap || 'gap-4'} w-full`}
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            {s.text && <span className="text-sm text-gray-600">{s.text}</span>}
          </div>
        );
      }

      case 'grid': {
        return (
          <div
            className={`grid ${s.columns || 'grid-cols-1 md:grid-cols-3'} ${s.gap || 'gap-6'} w-full`}
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          />
        );
      }

      case 'product': {
        return (
          <div
            className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg shadow-2xs"
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            <div>
              <h5 className="text-sm font-medium text-gray-900">{s.title || 'Product'}</h5>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-sm font-semibold text-gray-900">{s.price || '$0.00'}</span>
                {s.compareAtPrice && (
                  <span className="text-xs text-gray-700 line-through">{s.compareAtPrice}</span>
                )}
              </div>
            </div>
            <Link
              href={s.linkUrl || '/collections/all'}
              className="px-4 py-2 bg-gray-950 text-white hover:bg-gray-800 text-xs font-semibold rounded uppercase tracking-wider transition-colors"
            >
              Buy
            </Link>
          </div>
        );
      }

      case 'collection': {
        return (
          <Link
            href={s.linkUrl || '/collections/all'}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full text-xs font-medium transition-colors"
            style={{ marginBottom: `${s.marginBottom ?? 24}px` }}
          >
            <span>{s.title || 'Collection'}</span>
            {s.count && <span className="text-[10px] text-gray-700 font-mono">({s.count})</span>}
          </Link>
        );
      }

      default:
        return (
          <div className="py-2 text-center text-xs text-gray-700">
            {s.text || s.heading || ''}
          </div>
        );
    }
  };

  return (
    <div
      data-block-id={block.id}
      data-block-type={type}
      className={`relative ${
        previewMode
          ? 'hover:outline-1 hover:outline-dashed hover:outline-emerald-400 transition-all cursor-pointer'
          : ''
      } ${
        isActive && previewMode
          ? 'ring-2 ring-emerald-500 ring-offset-2 rounded-sm'
          : ''
      }`}
    >
      {renderContent()}
    </div>
  );
}
