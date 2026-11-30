'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface FaqAccordionProps {
  settings: {
    heading?: string;
    subheading?: string;
  };
  blocks?: Array<{
    id?: string;
    question?: string;
    answer?: string;
  }>;
}

export default function FaqAccordionSection({ settings = {}, blocks }: FaqAccordionProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  let items: any[] = [];
  if (Array.isArray(blocks)) {
    items = blocks;
  } else if (typeof blocks === 'string') {
    try {
      items = JSON.parse(blocks);
    } catch {
      items = [];
    }
  }

  if (items.length === 0) return null;

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
      <div className="text-center mb-12">
        {settings.subheading && (
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 block">
            {settings.subheading}
          </span>
        )}
        <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal">
          {settings.heading || 'Frequently Asked Questions'}
        </h2>
      </div>

      <div className="divide-y divide-gray-200 border-y border-gray-200">
        {items.map((rawItem, idx) => {
          const item = rawItem || {};
          const bs = typeof item.settings === 'object' && item.settings !== null ? item.settings : {};
          const question =
            item.question ||
            item.heading ||
            item.title ||
            bs.question ||
            bs.heading ||
            bs.title ||
            (item.type === 'heading' ? item.text : '') ||
            `Question #${idx + 1}`;
          const answer =
            item.answer ||
            item.description ||
            item.content ||
            item.text ||
            bs.answer ||
            bs.description ||
            bs.content ||
            bs.text ||
            '';
          const isOpen = openIdx === idx;
          return (
            <div key={item.id || idx} className="py-5">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between text-left group"
              >
                <span className="text-sm sm:text-base font-medium text-gray-900 group-hover:text-emerald-700 transition-colors">
                  {question}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-500 transition-transform duration-200 shrink-0 ml-4 ${
                    isOpen ? 'rotate-180 text-emerald-700' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="mt-3 text-xs sm:text-sm text-gray-600 leading-relaxed pr-6 animate-in fade-in duration-200">
                  {answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
