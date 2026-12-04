'use client';

import React from 'react';
import StorefrontLink from '../StorefrontLink';
import { ArrowRight, Sparkles } from 'lucide-react';

interface PromotionalBannerProps {
  settings: {
    badge?: string;
    heading?: string;
    description?: string;
    buttonText?: string;
    buttonUrl?: string;
    bgColor?: string;
    textColor?: string;
  };
}

export default function PromotionalBannerSection({ settings }: PromotionalBannerProps) {
  const bg = settings.bgColor || '#0F172A';
  const text = settings.textColor || '#FFFFFF';

  return (
    <section
      className="w-full py-14 px-4 sm:px-6 lg:px-8 my-10 transition-colors"
      style={{ backgroundColor: bg, color: text }}
    >
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
        <div className="space-y-3 max-w-xl">
          {settings.badge && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase bg-white/10 backdrop-blur-md">
              <Sparkles className="w-3 h-3 text-amber-300" />
              {settings.badge}
            </span>
          )}
          <h2 className="text-2xl sm:text-3xl font-serif font-light leading-snug">
            {settings.heading || 'Seasonal Private Offering'}
          </h2>
          {settings.description && (
            <p className="text-sm opacity-80 leading-relaxed font-light">{settings.description}</p>
          )}
        </div>

        {settings.buttonText && settings.buttonUrl && (
          <StorefrontLink
            href={settings.buttonUrl}
            className="px-8 py-3.5 bg-white text-gray-900 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-gray-100 transition-colors shadow-md flex items-center gap-2 flex-shrink-0"
          >
            {settings.buttonText}
            <ArrowRight className="w-3.5 h-3.5" />
          </StorefrontLink>
        )}
      </div>
    </section>
  );
}
