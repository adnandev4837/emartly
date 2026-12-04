'use client';

import React from 'react';
import StorefrontLink from '../StorefrontLink';

interface VideoBannerProps {
  settings: {
    heading?: string;
    subheading?: string;
    videoUrl?: string;
    posterImage?: string;
    buttonText?: string;
    buttonUrl?: string;
    autoplay?: boolean;
    loop?: boolean;
  };
}

export default function VideoBannerSection({ settings }: VideoBannerProps) {
  return (
    <section className="relative w-full min-h-[550px] flex items-center justify-center overflow-hidden bg-neutral-950">
      {settings.videoUrl ? (
        <video
          src={settings.videoUrl}
          poster={settings.posterImage}
          autoPlay={settings.autoplay !== false}
          loop={settings.loop !== false}
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
      ) : settings.posterImage ? (
        <img
          src={settings.posterImage}
          alt={settings.heading || 'Video Background'}
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
      ) : null}

      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/60" />

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-24 text-center">
        {settings.subheading && (
          <span className="text-xs font-semibold tracking-widest text-emerald-400 uppercase mb-3 block">
            {settings.subheading}
          </span>
        )}
        <h2 className="text-3xl sm:text-5xl font-serif text-white font-normal leading-tight">
          {settings.heading || 'Artisanal Craftsmanship'}
        </h2>

        {settings.buttonText && settings.buttonUrl && (
          <div className="mt-8">
            <StorefrontLink
              href={settings.buttonUrl}
              className="inline-block px-8 py-3.5 bg-white text-gray-950 font-medium text-xs tracking-wider uppercase rounded-md hover:bg-gray-100 transition-colors shadow-xl"
            >
              {settings.buttonText}
            </StorefrontLink>
          </div>
        )}
      </div>
    </section>
  );
}
