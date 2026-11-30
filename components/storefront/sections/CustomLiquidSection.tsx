'use client';

import React from 'react';

interface CustomLiquidProps {
  settings: {
    heading?: string;
    code?: string;
  };
}

export default function CustomLiquidSection({ settings }: CustomLiquidProps) {
  if (!settings.code) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {settings.heading && (
        <h2 className="text-xl sm:text-2xl font-serif text-gray-900 mb-6 text-center">
          {settings.heading}
        </h2>
      )}
      {/* Safely inject HTML */}
      <div
        className="w-full prose max-w-none text-gray-700"
        dangerouslySetInnerHTML={{ __html: settings.code }}
      />
    </section>
  );
}
