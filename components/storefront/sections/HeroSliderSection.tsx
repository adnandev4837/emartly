'use client';

import React, { useState, useEffect } from 'react';
import StorefrontLink from '../StorefrontLink';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import DynamicBlockRenderer from '@/components/storefront/blocks/DynamicBlockRenderer';

interface HeroSliderProps {
  settings?: {
    sliderHeight?: string;
    autoplay?: boolean;
    showArrows?: boolean;
    showDots?: boolean;
  };
  blocks?: Array<any> | string;
}

export default function HeroSliderSection({ settings = {}, blocks }: HeroSliderProps) {
  let slides: any[] = [];
  if (Array.isArray(blocks)) {
    slides = blocks;
  } else if (typeof blocks === 'string') {
    try {
      slides = JSON.parse(blocks);
    } catch {
      slides = [];
    }
  }

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPausedByEditor, setIsPausedByEditor] = useState(false);

  useEffect(() => {
    if (!isPausedByEditor && settings.autoplay !== false && slides.length > 1) {
      const interval = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, 6000);
      return () => clearInterval(interval);
    }
  }, [settings.autoplay, slides.length, isPausedByEditor]);

  // Sync with theme customizer when selecting specific slide
  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      if (e.data?.type === 'AURA_SELECT_SLIDE' && typeof e.data.slideIndex === 'number') {
        const targetIdx = Math.max(0, Math.min(e.data.slideIndex, slides.length - 1));
        setCurrentSlide(targetIdx);
        setIsPausedByEditor(true);
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, [slides.length]);

  if (!slides || slides.length === 0) {
    slides = [
      {
        id: 'default-slide',
        heading: 'Objects of Calm and Architectural Precision',
        subheading: 'Spring Collection 2026',
        description: 'Refined ceramics, precision timepieces, and tactile acoustics crafted for mindful living.',
        buttonText: 'Discover Bestsellers',
        buttonUrl: '/collections/bestsellers',
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=85',
        textAlign: 'left',
        overlayOpacity: 40,
      },
    ];
  }

  const safeIndex = slides.length > 0 ? Math.min(Math.max(0, currentSlide), slides.length - 1) : 0;
  const current = (slides[safeIndex] && typeof slides[safeIndex] === 'object') ? slides[safeIndex] : {};
  const blockSettings = typeof current.settings === 'object' && current.settings !== null ? current.settings : {};
  const heightClass = settings.sliderHeight || 'h-[620px]';

  let childBlocks: any[] = [];
  if (Array.isArray(current.blocks)) {
    childBlocks = current.blocks;
  } else if (typeof current.blocks === 'string') {
    try {
      childBlocks = JSON.parse(current.blocks);
    } catch {
      childBlocks = [];
    }
  }

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const textAlign =
    current.textAlign ||
    current.align ||
    current.alignment ||
    blockSettings.textAlign ||
    blockSettings.align ||
    blockSettings.alignment ||
    'left';

  const alignClass =
    textAlign === 'center'
      ? 'items-center text-center mx-auto'
      : textAlign === 'right'
      ? 'items-end text-right ml-auto'
      : 'items-start text-left';

  const overlayOpacityVal = (Number(current.overlayOpacity ?? blockSettings.overlayOpacity ?? 40)) / 100;
  const headingText =
    current.heading ||
    current.title ||
    blockSettings.heading ||
    blockSettings.title ||
    (current.type !== 'subheading' ? (current.text || blockSettings.text) : '') ||
    'Objects of Calm & Architectural Precision';

  const subheadingText =
    current.subheading ||
    current.subtitle ||
    blockSettings.subheading ||
    blockSettings.subtitle ||
    (current.type === 'subheading' ? (current.text || blockSettings.text) : '');

  const descriptionText =
    current.description ||
    current.content ||
    blockSettings.description ||
    blockSettings.content ||
    '';

  const bgImage =
    current.image ||
    current.imageUrl ||
    blockSettings.image ||
    blockSettings.imageUrl ||
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=85';

  const primaryBtnText =
    current.buttonText ||
    blockSettings.buttonText ||
    (current.type === 'button' ? (current.text || blockSettings.text) : '') ||
    'Shop Now';

  const primaryBtnUrl =
    current.buttonUrl ||
    current.buttonLink ||
    blockSettings.buttonUrl ||
    blockSettings.buttonLink ||
    '/collections/all';

  const secondaryBtnText =
    current.secondaryButtonText ||
    blockSettings.secondaryButtonText ||
    (current.type === 'secondary-button' ? (current.text || blockSettings.text) : '');

  const secondaryBtnUrl =
    current.secondaryButtonUrl ||
    current.secondaryButtonLink ||
    blockSettings.secondaryButtonUrl ||
    blockSettings.secondaryButtonLink ||
    '/pages/about-us';

  return (
    <section className={`relative w-full ${heightClass} min-h-[480px] overflow-hidden bg-black`}>
      {/* Background Image */}
      <div className="absolute inset-0">
        <Image
          src={bgImage}
          alt={headingText}
          fill
          priority
          className="object-cover transition-opacity duration-1000 ease-in-out"
          sizes="100vw"
        />
        {/* Darkening Overlay */}
        <div
          className="absolute inset-0 bg-black transition-opacity duration-500"
          style={{ opacity: overlayOpacityVal }}
        />
      </div>

      {/* Slide Content */}
      <div className="relative h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
        {childBlocks.length > 0 ? (
          <div
            className={`max-w-2xl flex flex-col ${alignClass} space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700`}
          >
            {childBlocks.map((blk: any, bIdx: number) => {
              if (blk.isVisible === false) return null;
              const blkSettings = typeof blk.settings === 'object' && blk.settings !== null ? blk.settings : {};
              const defaultText =
                blk.type === 'subheading'
                  ? (blk.text || blkSettings.text || subheadingText)
                  : blk.type === 'heading'
                  ? (blk.text || blkSettings.text || headingText)
                  : blk.type === 'text'
                  ? (blk.text || blkSettings.text || descriptionText)
                  : blk.type === 'button'
                  ? (blk.text || blkSettings.text || primaryBtnText)
                  : blk.type === 'secondary-button'
                  ? (blk.text || blkSettings.text || secondaryBtnText)
                  : (blk.text || blkSettings.text);

              const defaultLink =
                blk.type === 'button'
                  ? (blk.linkUrl || blkSettings.linkUrl || primaryBtnUrl)
                  : blk.type === 'secondary-button'
                  ? (blk.linkUrl || blkSettings.linkUrl || secondaryBtnUrl)
                  : (blk.linkUrl || blkSettings.linkUrl);

              const preparedBlock = {
                ...blk,
                text: defaultText,
                linkUrl: defaultLink,
                settings: {
                  ...blkSettings,
                  text: defaultText,
                  linkUrl: defaultLink,
                  textColor: blk.textColor || blkSettings.textColor || (blk.type === 'button' ? '#111827' : '#FFFFFF'),
                  alignment: blk.alignment || blkSettings.alignment || textAlign,
                },
              };

              return (
                <DynamicBlockRenderer
                  key={blk.id || bIdx}
                  block={preparedBlock}
                  previewMode={true}
                />
              );
            })}
          </div>
        ) : (
          <div
            className={`max-w-2xl flex flex-col ${alignClass} space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-700`}
          >
            {subheadingText && (
              <span className="text-xs uppercase tracking-[0.25em] text-white/90 font-semibold px-3 py-1 bg-white/10 backdrop-blur-md rounded-full w-fit">
                {subheadingText}
              </span>
            )}

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-light text-white leading-tight tracking-tight">
              {headingText}
            </h1>

            {descriptionText && (
              <p className="text-sm sm:text-base text-gray-200 font-normal leading-relaxed max-w-lg">
                {descriptionText}
              </p>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap gap-4">
              {primaryBtnText && (
                <StorefrontLink
                  href={primaryBtnUrl}
                  className="px-8 py-3.5 bg-white text-gray-900 rounded-full text-xs font-semibold tracking-wider uppercase hover:bg-gray-100 transition-all duration-300 shadow-lg flex items-center gap-2 group"
                >
                  {primaryBtnText}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </StorefrontLink>
              )}

              {secondaryBtnText && (
                <StorefrontLink
                  href={secondaryBtnUrl}
                  className="px-7 py-3.5 bg-white/15 backdrop-blur-md text-white border border-white/30 rounded-full text-xs font-semibold tracking-wider uppercase hover:bg-white/25 transition-all duration-300"
                >
                  {secondaryBtnText}
                </StorefrontLink>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Navigation Arrows */}
      {settings.showArrows !== false && slides.length > 1 && (
        <>
          <button
            onClick={prevSlide}
            aria-label="Previous slide"
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/20 hover:bg-black/50 text-white backdrop-blur-md transition-all duration-200"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextSlide}
            aria-label="Next slide"
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/20 hover:bg-black/50 text-white backdrop-blur-md transition-all duration-200"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {settings.showDots !== false && slides.length > 1 && (
        <div className="absolute bottom-6 inset-x-0 flex justify-center space-x-2.5">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`h-1.5 transition-all duration-300 rounded-full ${
                index === safeIndex ? 'w-8 bg-white' : 'w-2 bg-white/40'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
