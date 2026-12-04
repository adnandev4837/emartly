'use client';

import React from 'react';
import StorefrontLink from '../StorefrontLink';

interface HeroBannerProps {
  settings: {
    heading?: string;
    subheading?: string;
    description?: string;
    image?: string;
    buttonText?: string;
    buttonUrl?: string;
    secondaryButtonText?: string;
    secondaryButtonUrl?: string;
    height?: 'medium' | 'large' | 'full';
    alignment?: 'left' | 'center' | 'right';
    overlayOpacity?: number;
  };
}

export default function HeroBannerSection({ settings }: HeroBannerProps) {
  const heightClass =
    settings.height === 'medium'
      ? 'min-h-[450px]'
      : settings.height === 'full'
      ? 'min-h-[85vh]'
      : 'min-h-[600px]';

  const alignClass =
    settings.alignment === 'left'
      ? 'text-left items-start'
      : settings.alignment === 'right'
      ? 'text-right items-end'
      : 'text-center items-center';

  const overlayDarkness = (Number(settings.overlayOpacity) || 35) / 100;

  return (
    <section className={`relative w-full ${heightClass} flex items-center justify-center overflow-hidden bg-neutral-900`}>
      {/* Background Image */}
      {settings.image && (
        <img
          src={settings.image}
          alt={settings.heading || 'Hero Banner'}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}

      {/* Dark Overlay */}
      <div
        className="absolute inset-0 bg-black"
        style={{ opacity: overlayDarkness }}
      />

      {/* Content Container */}
      <div className={`relative z-10 max-w-5xl mx-auto px-6 py-20 flex flex-col ${alignClass}`}>
        {settings.subheading && (
          <span className="text-xs font-semibold tracking-widest text-emerald-400 uppercase mb-3 drop-shadow-sm">
            {settings.subheading}
          </span>
        )}

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif text-white font-normal leading-tight max-w-3xl drop-shadow-md">
          {settings.heading || 'Timeless Craftsmanship'}
        </h1>

        {settings.description && (
          <p className="mt-4 text-sm sm:text-base text-gray-200 max-w-xl font-light leading-relaxed drop-shadow-sm">
            {settings.description}
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {settings.buttonText && settings.buttonUrl && (
            <StorefrontLink
              href={settings.buttonUrl}
              className="px-8 py-3.5 bg-white text-gray-950 font-medium text-xs tracking-wider uppercase rounded-md hover:bg-gray-100 transition-colors shadow-lg"
            >
              {settings.buttonText}
            </StorefrontLink>
          )}

          {settings.secondaryButtonText && settings.secondaryButtonUrl && (
            <StorefrontLink
              href={settings.secondaryButtonUrl}
              className="px-8 py-3.5 bg-white/10 hover:bg-white/20 text-white font-medium text-xs tracking-wider uppercase rounded-md backdrop-blur-xs transition-colors border border-white/30"
            >
              {settings.secondaryButtonText}
            </StorefrontLink>
          )}
        </div>
      </div>
    </section>
  );
}
