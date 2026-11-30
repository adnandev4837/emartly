'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnnouncementItem } from '@/types/theme';

interface AnnouncementBarProps {
  settings?: {
    enabled?: boolean;
    text?: string;
    bgColor?: string;
    textColor?: string;
    link?: string;
    alignment?: 'left' | 'center' | 'right' | string;
    autoplay?: boolean;
    speed?: number;
    showArrows?: boolean;
    items?: AnnouncementItem[];
    fontSize?: number | string;
    height?: number | string;
  };
}

export default function AnnouncementBar({ settings }: AnnouncementBarProps) {
  if (!settings || settings.enabled === false) return null;

  // Extract items or fallback to single text
  let rawItems = settings.items;
  if (!rawItems || rawItems.length === 0) {
    if (settings.text) {
      rawItems = [
        {
          id: 'default-1',
          text: settings.text,
          link: settings.link,
        },
      ];
    } else {
      rawItems = [
        {
          id: 'default-1',
          text: '✨ Complimentary worldwide shipping on all orders over $100',
          link: '/collections/all',
        },
      ];
    }
  }

  const items = rawItems;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Sync with theme customizer when selecting specific announcement item
  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      if (e.data?.type === 'AURA_SELECT_ANNOUNCEMENT' && typeof e.data.index === 'number') {
        const target = Math.max(0, Math.min(e.data.index, items.length - 1));
        setCurrentIndex(target);
        setIsPaused(true);
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, [items.length]);

  // Autoplay rotation
  useEffect(() => {
    if (isPaused || settings.autoplay === false || items.length <= 1) return;
    const intervalSec = settings.speed && settings.speed > 0 ? settings.speed : 5;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, intervalSec * 1000);
    return () => clearInterval(timer);
  }, [items.length, isPaused, settings.autoplay, settings.speed]);

  const safeIndex = items.length > 0 ? Math.min(Math.max(0, currentIndex), items.length - 1) : 0;
  const currentItem = items[safeIndex] || items[0];

  const bgColor = settings.bgColor || '#0F172A';
  const textColor = settings.textColor || '#FFFFFF';
  const alignment = settings.alignment || 'center';
  const showArrows = settings.showArrows !== false && items.length > 1;

  const alignClass =
    alignment === 'left'
      ? 'justify-start text-left'
      : alignment === 'right'
      ? 'justify-end text-right'
      : 'justify-center text-center';

  const prevAnnouncement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const nextAnnouncement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  const textContent = (
    <span className="truncate transition-opacity duration-300">
      {currentItem?.text || ''}
    </span>
  );

  const fontSize = settings.fontSize
    ? typeof settings.fontSize === 'number'
      ? `${settings.fontSize}px`
      : settings.fontSize
    : undefined;

  const barHeight = settings.height
    ? typeof settings.height === 'number'
      ? `${settings.height}px`
      : settings.height
    : undefined;

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full py-1 px-3 sm:px-6 font-medium tracking-wide transition-colors select-none z-30 flex items-center"
      style={{
        backgroundColor: bgColor,
        color: textColor,
        fontSize: fontSize || '12px',
        minHeight: barHeight || '36px',
        height: barHeight,
      }}
    >
      <div className={`w-full max-w-7xl mx-auto flex items-center ${alignClass} relative h-full min-h-[22px]`}>
        {/* Left Arrow */}
        {showArrows && (
          <button
            type="button"
            onClick={prevAnnouncement}
            aria-label="Previous announcement"
            className="absolute left-0 p-0.5 rounded-full hover:bg-white/15 transition-colors focus:outline-none"
          >
            <ChevronLeft className="w-4 h-4 opacity-80 hover:opacity-100" />
          </button>
        )}

        {/* Announcement Text with smooth animation */}
        <div className={`flex items-center justify-center gap-2 overflow-hidden px-8`}>
          {currentItem?.link ? (
            <Link
              href={currentItem.link}
              className="inline-flex items-center gap-1.5 hover:underline focus:outline-none"
            >
              {textContent}
            </Link>
          ) : (
            textContent
          )}
        </div>

        {/* Right Arrow */}
        {showArrows && (
          <button
            type="button"
            onClick={nextAnnouncement}
            aria-label="Next announcement"
            className="absolute right-0 p-0.5 rounded-full hover:bg-white/15 transition-colors focus:outline-none"
          >
            <ChevronRight className="w-4 h-4 opacity-80 hover:opacity-100" />
          </button>
        )}
      </div>
    </div>
  );
}
