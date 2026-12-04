'use client';

import React from 'react';
import StorefrontLink from '../StorefrontLink';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';

interface ImageWithTextProps {
  settings: {
    heading?: string;
    subheading?: string;
    text?: string;
    buttonText?: string;
    buttonUrl?: string;
    image?: string;
    imagePosition?: 'left' | 'right';
  };
}

export default function ImageWithTextSection({ settings }: ImageWithTextProps) {
  const isImageRight = settings.imagePosition === 'right';

  return (
    <section className="bg-gray-50 py-16 sm:py-24 my-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center ${
            isImageRight ? '' : 'lg:flex-row-reverse'
          }`}
        >
          {/* Text column */}
          <div className={`space-y-6 ${isImageRight ? 'order-1' : 'order-2'}`}>
            {settings.subheading && (
              <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 block">
                {settings.subheading}
              </span>
            )}
            <h2 className="text-2xl sm:text-4xl font-serif font-light text-gray-900 leading-tight">
              {settings.heading || 'Conscious Craft & Enduring Materiality'}
            </h2>
            <div className="text-sm sm:text-base text-gray-600 leading-relaxed space-y-4">
              <p>{settings.text}</p>
            </div>
            {settings.buttonText && settings.buttonUrl && (
              <div className="pt-2">
                <StorefrontLink
                  href={settings.buttonUrl}
                  className="inline-flex items-center gap-2 px-7 py-3 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
                >
                  {settings.buttonText}
                  <ArrowRight className="w-3.5 h-3.5" />
                </StorefrontLink>
              </div>
            )}
          </div>

          {/* Image column */}
          <div
            className={`relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[4/3] rounded-2xl overflow-hidden shadow-sm ${
              isImageRight ? 'order-2' : 'order-1'
            }`}
          >
            <Image
              src={
                settings.image ||
                'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80'
              }
              alt={settings.heading || 'Studio Craft'}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
