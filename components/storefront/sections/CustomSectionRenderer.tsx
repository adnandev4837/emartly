'use client';

import React from 'react';
import DynamicBlockRenderer from '../blocks/DynamicBlockRenderer';

interface CustomSectionRendererProps {
  settings: {
    sectionTitle?: string;
    bgColor?: string;
    bgImage?: string;
    bgOverlayOpacity?: number;
    layout?: 'stack' | '2-col' | '3-col' | '4-col' | 'grid' | 'horizontal';
    containerWidth?: string;
    gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
    paddingY?: string;
    paddingX?: string;
    borderRadius?: string;
    border?: string;
    shadow?: string;
  };
  blocks?: Array<{
    id?: string;
    type?: string;
    settings?: Record<string, any>;
    isVisible?: boolean;
    [key: string]: any;
  }>;
  previewMode?: boolean;
  activeBlockId?: string | null;
}

export default function CustomSectionRenderer({
  settings = {},
  blocks,
  previewMode = false,
  activeBlockId = null,
}: CustomSectionRendererProps) {
  let s: Record<string, any> = {};
  if (typeof settings === 'object' && settings !== null) {
    s = settings;
  } else if (typeof settings === 'string') {
    try {
      s = JSON.parse(settings);
    } catch {
      s = {};
    }
  }

  let customBlocks: any[] = [];
  if (Array.isArray(blocks)) {
    customBlocks = blocks;
  } else if (typeof blocks === 'string') {
    try {
      customBlocks = JSON.parse(blocks);
    } catch {
      customBlocks = [];
    }
  }

  const bgColor = s.bgColor || '#FFFFFF';
  const paddingY = s.paddingY || 'py-16';
  const containerWidth = s.containerWidth || 'max-w-7xl';
  const layout = s.layout || 'stack';
  const overlayOpacity = (Number(s.bgOverlayOpacity) || 0) / 100;

  // Determine container classes for the layout
  const getLayoutClasses = () => {
    switch (layout) {
      case '2-col':
        return 'grid grid-cols-1 md:grid-cols-2 items-center';
      case '3-col':
        return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-start';
      case '4-col':
        return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 items-start';
      case 'grid':
        return 'grid grid-cols-1 md:grid-cols-3 gap-6';
      case 'horizontal':
        return 'flex flex-wrap items-center justify-center';
      case 'stack':
      default:
        return 'flex flex-col';
    }
  };

  const getGapClass = () => {
    switch (s.gap) {
      case 'none':
        return 'gap-0';
      case 'sm':
        return 'gap-3';
      case 'lg':
        return 'gap-10';
      case 'xl':
        return 'gap-16';
      case 'md':
      default:
        return 'gap-6';
    }
  };

  return (
    <section
      className={`relative w-full ${paddingY} overflow-hidden ${s.border || ''}`}
      style={{ backgroundColor: bgColor }}
    >
      {/* Optional Background Image & Overlay */}
      {s.bgImage && (
        <>
          <img
            src={s.bgImage}
            alt="Section Background"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {overlayOpacity > 0 && (
            <div
              className="absolute inset-0 bg-black pointer-events-none"
              style={{ opacity: overlayOpacity }}
            />
          )}
        </>
      )}

      {/* Main Content Container */}
      <div
        className={`relative z-10 ${containerWidth} mx-auto px-4 sm:px-6 lg:px-8 ${getLayoutClasses()} ${getGapClass()}`}
      >
        {customBlocks.length === 0 ? (
          previewMode ? (
            <div className="py-14 px-6 border-2 border-dashed border-emerald-500/40 rounded-2xl bg-emerald-500/5 text-center flex flex-col items-center justify-center space-y-2 col-span-full w-full my-4">
              <div className="w-9 h-9 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 font-bold text-base">
                +
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 font-mono">
                {s.sectionTitle || 'Custom Section'}
              </span>
              <p className="text-xs text-gray-500 max-w-md">
                This custom section has no blocks yet. Click &quot;Add Block&quot; in the customizer sidebar to add headings, text, buttons, media, columns, or product cards.
              </p>
            </div>
          ) : null
        ) : (
          customBlocks.map((blk, idx) => (
            <DynamicBlockRenderer
              key={blk.id || idx}
              block={blk}
              previewMode={previewMode}
              isActive={blk.id === activeBlockId}
            />
          ))
        )}
      </div>
    </section>
  );
}
