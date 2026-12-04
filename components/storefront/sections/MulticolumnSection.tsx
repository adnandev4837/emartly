'use client';

import React, { useEffect, useRef } from 'react';
import StorefrontLink from '../StorefrontLink';
import { ArrowRight } from 'lucide-react';

interface ColumnBlockData {
  id: string;
  type?: string;
  width?: '1/1' | '1/2' | '1/3' | '2/3' | '1/4' | '3/4' | 'auto' | string;
  verticalAlign?: 'start' | 'center' | 'end' | 'between' | string;
  textAlign?: 'left' | 'center' | 'right' | string;
  cardStyle?: 'card' | 'subtle' | 'dark' | 'clean' | string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | string;
  image?: string;
  imageAspectRatio?: 'landscape' | 'square' | 'portrait' | 'auto' | string;
  subheading?: string;
  heading?: string;
  text?: string;
  buttonText?: string;
  buttonUrl?: string;
  buttonStyle?: 'solid' | 'outline' | 'link' | string;
  customHtml?: string;
  settings?: Record<string, any>;
  [key: string]: any;
}

interface MulticolumnSectionProps {
  settings?: {
    heading?: string;
    subheading?: string;
    layout?: 'row' | 'stack' | 'grid' | string;
    horizontalAlign?: 'center' | 'start' | 'end' | 'between' | 'around' | string;
    verticalAlign?: 'stretch' | 'start' | 'center' | 'end' | string;
    containerWidth?: 'max-w-7xl' | 'max-w-screen-2xl' | 'w-full' | 'max-w-5xl' | 'max-w-3xl' | string;
    gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | string;
    paddingY?: 'py-0' | 'py-6' | 'py-16' | 'py-24' | string;
    bgColor?: string;
    mobileLayout?: 'stack' | 'scroll' | string;
  };
  blocks?: ColumnBlockData[];
}

function ColumnHtmlEmbed({ code }: { code?: string }) {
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

  return <div ref={containerRef} className="w-full mt-3 overflow-hidden" />;
}

export default function MulticolumnSection({ settings = {}, blocks }: MulticolumnSectionProps) {
  // Default sample columns if none configured yet
  const defaultColumns: ColumnBlockData[] = [
    {
      id: 'col-default-1',
      width: '1/3',
      verticalAlign: 'start',
      textAlign: 'left',
      cardStyle: 'card',
      padding: 'md',
      image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
      imageAspectRatio: 'landscape',
      subheading: 'SUSTAINABLE MINERALS',
      heading: 'Monolithic Ceramics',
      text: 'Hand-thrown stoneware finished with raw volcanic minerals and architectural silhouettes.',
      buttonText: 'Explore Ceramics',
      buttonUrl: '/collections/all',
      buttonStyle: 'solid',
    },
    {
      id: 'col-default-2',
      width: '1/3',
      verticalAlign: 'start',
      textAlign: 'left',
      cardStyle: 'card',
      padding: 'md',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      imageAspectRatio: 'landscape',
      subheading: 'SWISS ACCURACY',
      heading: 'Minimalist Horology',
      text: 'Surgical-grade stainless steel timepieces engineered for everyday precision and longevity.',
      buttonText: 'View Timepieces',
      buttonUrl: '/collections/all',
      buttonStyle: 'solid',
    },
    {
      id: 'col-default-3',
      width: '1/3',
      verticalAlign: 'start',
      textAlign: 'left',
      cardStyle: 'card',
      padding: 'md',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      imageAspectRatio: 'landscape',
      subheading: 'STUDIO ACOUSTICS',
      heading: 'Tactile Acoustics',
      text: 'Bespoke planar headphones offering resonant fidelity, balanced bass, and plush leather earcups.',
      buttonText: 'Discover Sound',
      buttonUrl: '/collections/all',
      buttonStyle: 'solid',
    },
  ];

  let rawColumns: ColumnBlockData[] = [];
  if (Array.isArray(blocks) && blocks.length > 0) {
    rawColumns = blocks;
  } else if (typeof blocks === 'string') {
    try {
      rawColumns = JSON.parse(blocks);
    } catch {
      rawColumns = defaultColumns;
    }
  } else {
    rawColumns = defaultColumns;
  }

  const columns = rawColumns.length > 0 ? rawColumns : defaultColumns;

  // Layout classes
  const containerWidth = settings.containerWidth || 'max-w-7xl';
  const paddingY = settings.paddingY || 'py-16';
  const isRow = settings.layout !== 'stack';

  // Horizontal Alignment
  const hAlignClass =
    settings.horizontalAlign === 'start'
      ? 'justify-start'
      : settings.horizontalAlign === 'end'
      ? 'justify-end'
      : settings.horizontalAlign === 'between'
      ? 'justify-between'
      : settings.horizontalAlign === 'around'
      ? 'justify-around'
      : 'justify-center';

  // Vertical Alignment
  const vAlignClass =
    settings.verticalAlign === 'start'
      ? 'items-start'
      : settings.verticalAlign === 'center'
      ? 'items-center'
      : settings.verticalAlign === 'end'
      ? 'items-end'
      : 'items-stretch';

  // Gap between columns
  const gapClass =
    settings.gap === 'none'
      ? 'gap-0'
      : settings.gap === 'sm'
      ? 'gap-3 sm:gap-4'
      : settings.gap === 'lg'
      ? 'gap-8 sm:gap-10'
      : settings.gap === 'xl'
      ? 'gap-10 sm:gap-14'
      : 'gap-6';

  // Column Width helper
  const getColWidthClass = (width?: string) => {
    switch (width) {
      case '1/1':
        return 'w-full basis-full';
      case '1/2':
        return 'w-full md:basis-[calc(50%-12px)] md:max-w-[calc(50%-12px)]';
      case '1/3':
        return 'w-full md:basis-[calc(33.333%-16px)] md:max-w-[calc(33.333%-16px)]';
      case '2/3':
        return 'w-full md:basis-[calc(66.666%-8px)] md:max-w-[calc(66.666%-8px)]';
      case '1/4':
        return 'w-full sm:basis-[calc(50%-12px)] sm:max-w-[calc(50%-12px)] lg:basis-[calc(25%-18px)] lg:max-w-[calc(25%-18px)]';
      case '3/4':
        return 'w-full lg:basis-[calc(75%-6px)] lg:max-w-[calc(75%-6px)]';
      case 'auto':
      default:
        return 'flex-1 min-w-[280px]';
    }
  };

  return (
    <section
      className={`w-full ${paddingY} relative transition-colors`}
      style={{ backgroundColor: settings.bgColor || '#FFFFFF' }}
    >
      <div className={`${containerWidth === 'w-full' ? 'w-full px-4 sm:px-6 lg:px-8' : `${containerWidth} mx-auto px-4 sm:px-6 lg:px-8`}`}>
        {/* Section Header */}
        {(settings.heading || settings.subheading) && (
          <div className="mb-12 text-center max-w-3xl mx-auto">
            {settings.subheading && (
              <span className="text-xs font-semibold tracking-widest text-emerald-600 uppercase mb-2.5 block">
                {settings.subheading}
              </span>
            )}
            {settings.heading && (
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-gray-900 font-normal tracking-tight">
                {settings.heading}
              </h2>
            )}
          </div>
        )}

        {/* Columns Container */}
        <div
          className={`${
            settings.layout === 'stack'
              ? 'flex flex-col'
              : settings.mobileLayout === 'scroll'
              ? `flex ${hAlignClass} ${vAlignClass} ${gapClass} flex-nowrap overflow-x-auto pb-4 snap-x md:flex-wrap md:overflow-visible`
              : `flex flex-wrap ${hAlignClass} ${vAlignClass} ${gapClass}`
          }`}
        >
          {columns.map((col, idx) => {
            const cSettings = typeof col.settings === 'object' && col.settings !== null ? col.settings : {};
            const colWidth = col.width || cSettings.width || '1/3';
            const colVAlign = col.verticalAlign || cSettings.verticalAlign || 'start';
            const colTAlign = col.textAlign || cSettings.textAlign || 'left';
            const colCardStyle = col.cardStyle || cSettings.cardStyle || 'card';
            const colPadding = col.padding || cSettings.padding || 'md';

            const colImage = col.image || col.imageUrl || cSettings.image || cSettings.imageUrl;
            const colImageAspect = col.imageAspectRatio || cSettings.imageAspectRatio || 'landscape';
            const colSubheading = col.subheading || cSettings.subheading;
            const colHeading = col.heading || cSettings.heading || col.title;
            const colText = col.text || col.content || col.description || cSettings.text || cSettings.content;
            const colBtnText = col.buttonText || cSettings.buttonText;
            const colBtnUrl = col.buttonUrl || cSettings.buttonUrl || '/collections/all';
            const colBtnStyle = col.buttonStyle || cSettings.buttonStyle || 'solid';
            const colCustomHtml = col.customHtml || cSettings.customHtml || col.code || cSettings.code;

            // Column Vertical Align Classes
            const colInternalVAlign =
              colVAlign === 'center'
                ? 'justify-center'
                : colVAlign === 'end'
                ? 'justify-end'
                : colVAlign === 'between'
                ? 'justify-between'
                : 'justify-start';

            // Column Text Align Classes
            const colInternalTAlign =
              colTAlign === 'center'
                ? 'text-center items-center'
                : colTAlign === 'right'
                ? 'text-right items-end'
                : 'text-left items-start';

            // Card Style Classes
            const cardClasses =
              colCardStyle === 'dark'
                ? 'bg-neutral-900 text-white border border-neutral-800'
                : colCardStyle === 'subtle'
                ? 'bg-gray-50/90 text-gray-900 border border-gray-100'
                : colCardStyle === 'clean'
                ? 'bg-transparent text-gray-900'
                : 'bg-white text-gray-900 border border-gray-200/90 shadow-xs hover:shadow-md transition-shadow';

            // Padding Classes
            const paddingClasses =
              colPadding === 'none'
                ? 'p-0'
                : colPadding === 'sm'
                ? 'p-4'
                : colPadding === 'lg'
                ? 'p-8 sm:p-10'
                : 'p-6 sm:p-7';

            // Image Aspect Ratio Classes
            const aspectClasses =
              colImageAspect === 'square'
                ? 'aspect-square'
                : colImageAspect === 'portrait'
                ? 'aspect-[3/4]'
                : colImageAspect === 'auto'
                ? 'h-auto max-h-[360px]'
                : 'aspect-[16/10]';

            return (
              <div
                key={col.id || `col-${idx}`}
                data-block-id={col.id}
                className={`${getColWidthClass(colWidth)} flex flex-col ${cardClasses} ${paddingClasses} rounded-2xl relative transition-all group`}
              >
                <div className={`flex flex-col ${colInternalVAlign} ${colInternalTAlign} h-full w-full`}>
                  {/* Column Image */}
                  {colImage && (
                    <div className="w-full overflow-hidden rounded-xl mb-4 bg-gray-100 shrink-0">
                      <img
                        src={colImage}
                        alt={colHeading || 'Column graphic'}
                        className={`w-full ${aspectClasses} object-cover object-center transition-transform duration-500 group-hover:scale-102`}
                      />
                    </div>
                  )}

                  {/* Subheading / Tagline */}
                  {colSubheading && (
                    <span
                      className={`text-[11px] font-semibold tracking-wider uppercase mb-2 ${
                        colCardStyle === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    >
                      {colSubheading}
                    </span>
                  )}

                  {/* Heading */}
                  {colHeading && (
                    <h3
                      className={`text-lg sm:text-xl font-serif font-medium leading-snug mb-2.5 ${
                        colCardStyle === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}
                    >
                      {colHeading}
                    </h3>
                  )}

                  {/* Description / Text */}
                  {colText && (
                    <p
                      className={`text-xs sm:text-sm font-light leading-relaxed mb-4 ${
                        colCardStyle === 'dark' ? 'text-gray-300' : 'text-gray-600'
                      }`}
                    >
                      {colText}
                    </p>
                  )}

                  {/* Custom HTML / Embed / Script block inside column */}
                  {colCustomHtml && <ColumnHtmlEmbed code={colCustomHtml} />}

                  {/* Call to Action Button */}
                  {colBtnText && (
                    <div className="mt-auto pt-3">
                      <StorefrontLink
                        href={colBtnUrl}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide transition-all ${
                          colBtnStyle === 'link'
                            ? colCardStyle === 'dark'
                              ? 'text-white hover:text-emerald-400 underline underline-offset-4'
                              : 'text-gray-900 hover:text-emerald-600 underline underline-offset-4'
                            : colBtnStyle === 'outline'
                            ? colCardStyle === 'dark'
                              ? 'border border-neutral-700 text-white px-4 py-2 rounded-lg hover:bg-neutral-800'
                              : 'border border-gray-300 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-50'
                            : colCardStyle === 'dark'
                            ? 'bg-white text-neutral-900 px-4 py-2 rounded-lg hover:bg-gray-100 shadow-xs'
                            : 'bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 shadow-xs'
                        }`}
                      >
                        <span>{colBtnText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </StorefrontLink>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
