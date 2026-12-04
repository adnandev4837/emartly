'use client';

import React from 'react';
import StorefrontLink from '../StorefrontLink';
import { ArrowRight } from 'lucide-react';

interface RichTextProps {
  settings: {
    heading?: string;
    subheading?: string;
    text?: string;
    buttonText?: string;
    buttonUrl?: string;
  };
}

export default function RichTextSection({ settings }: RichTextProps) {
  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center space-y-6">
      {settings.subheading && (
        <span className="text-xs font-semibold uppercase tracking-widest text-gray-400 block">
          {settings.subheading}
        </span>
      )}
      <h2 className="text-2xl sm:text-4xl font-serif font-light text-gray-900 leading-tight">
        {settings.heading || 'Designed to Outlast Trends'}
      </h2>
      <div className="text-sm sm:text-base text-gray-600 font-light leading-relaxed max-w-2xl mx-auto">
        <p>{settings.text}</p>
      </div>
      {settings.buttonText && settings.buttonUrl && (
        <div className="pt-2">
          <StorefrontLink
            href={settings.buttonUrl}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-900 hover:text-gray-600 border-b border-gray-900 pb-1"
          >
            {settings.buttonText}
            <ArrowRight className="w-3.5 h-3.5" />
          </StorefrontLink>
        </div>
      )}
    </section>
  );
}
