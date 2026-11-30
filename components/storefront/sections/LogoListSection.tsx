'use client';

import React from 'react';

interface LogoListProps {
  settings: {
    heading?: string;
  };
  blocks?: Array<{
    id?: string;
    name?: string;
    imageUrl?: string;
    link?: string;
  }>;
}

export default function LogoListSection({ settings = {}, blocks }: LogoListProps) {
  let logos: any[] = [];
  if (Array.isArray(blocks)) {
    logos = blocks;
  } else if (typeof blocks === 'string') {
    try {
      logos = JSON.parse(blocks);
    } catch {
      logos = [];
    }
  }

  if (logos.length === 0) return null;

  return (
    <section className="border-y border-gray-100 bg-gray-50/50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {settings.heading && (
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-8">
            {settings.heading}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-70 grayscale hover:grayscale-0 transition-all duration-300">
          {logos.map((rawLogo, idx) => {
            const logo = rawLogo || {};
            const bs = typeof logo.settings === 'object' && logo.settings !== null ? logo.settings : {};
            const imageUrl = logo.imageUrl || logo.image || bs.imageUrl || bs.image || '';
            const name = logo.name || logo.title || bs.name || bs.title || 'Brand';

            return (
              <div key={logo.id || idx} className="h-10 flex items-center justify-center px-4">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={name}
                    className="max-h-8 max-w-[120px] object-contain"
                  />
                ) : (
                  <span className="text-sm font-serif font-bold text-gray-700 tracking-wider">
                    {name}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
