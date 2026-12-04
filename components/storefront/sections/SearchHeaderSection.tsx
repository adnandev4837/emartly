'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useStorefrontHref } from '../StorefrontRouteContext';

interface SearchHeaderProps {
  settings: {
    heading?: string;
    placeholder?: string;
    showPopularTags?: boolean;
  };
  query?: string;
}

export default function SearchHeaderSection({ settings, query = '' }: SearchHeaderProps) {
  const router = useRouter();
  const buildHref = useStorefrontHref();
  const [searchTerm, setSearchTerm] = useState(query);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(buildHref(`/search?q=${encodeURIComponent(searchTerm.trim())}`));
    }
  };

  const popularTags = ['Ceramic', 'Timepiece', 'Watch', 'Acoustic', 'Obsidian', 'Minimal'];

  return (
    <section className="bg-gray-50/60 border-b border-gray-100 py-12 sm:py-16">
      <div className="max-w-3xl mx-auto px-4 text-center">
        <h1 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal mb-6">
          {settings.heading || 'Search Catalog'}
        </h1>

        <form onSubmit={handleSubmit} className="relative max-w-xl mx-auto">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={settings.placeholder || 'Search by keyword, material, or design...'}
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-hidden focus:border-gray-950 shadow-xs"
          />
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
        </form>

        {settings.showPopularTags !== false && (
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            <span className="text-[11px] text-gray-400 uppercase tracking-wider">Suggested:</span>
            {popularTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setSearchTerm(tag);
                  router.push(buildHref(`/search?q=${encodeURIComponent(tag)}`));
                }}
                className="text-[11px] text-gray-600 hover:text-black bg-white border border-gray-200 px-2.5 py-1 rounded-full transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
