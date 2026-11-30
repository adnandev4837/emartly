'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Star,
  Quote,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export interface TestimonialBlock {
  id: string;
  name?: string;
  role?: string;
  quote?: string;
  title?: string;
  rating?: number;
  avatarUrl?: string;
  image?: string;
  text?: string;
  content?: string;
  verified?: boolean;
  product?: string;
  date?: string;
  settings?: Record<string, any>;
}

export interface TestimonialsSectionProps {
  settings?: {
    heading?: string;
    subheading?: string;
    description?: string;
    layoutMode?: 'carousel' | 'grid';
    autoplay?: boolean;
    autoplaySpeed?: number; // seconds
    slidesToShow?: number; // 1, 2, 3, 4
    showArrows?: boolean;
    showDots?: boolean;
    showStars?: boolean;
    starColor?: string;
    starSize?: 'sm' | 'md' | 'lg';
    showRatingSummary?: boolean;
    summaryRating?: string;
    summaryReviewCount?: string;
    cardStyle?: 'card' | 'dark' | 'subtle' | 'glass' | 'outline' | 'clean';
    cardBorderRadius?: 'rounded-none' | 'rounded-lg' | 'rounded-xl' | 'rounded-2xl' | 'rounded-3xl';
    cardAlign?: 'left' | 'center';
    sectionWidth?: 'page' | 'wide' | 'full';
    bgColor?: string;
    bgImage?: string;
    overlayOpacity?: number;
    paddingY?: string;
    hideOnDesktop?: boolean;
    hideOnTablet?: boolean;
    hideOnMobile?: boolean;
    customClass?: string;
  };
  blocks?: TestimonialBlock[] | string;
  previewMode?: boolean;
  activeBlockId?: string | null;
  onSelectBlock?: (blockId: string) => void;
}

export default function TestimonialsSection({
  settings = {},
  blocks,
  previewMode = false,
  activeBlockId = null,
  onSelectBlock,
}: TestimonialsSectionProps) {
  // Parse blocks
  const reviews: TestimonialBlock[] = useMemo(() => {
    let list: any[] = [];
    if (Array.isArray(blocks)) {
      list = blocks;
    } else if (typeof blocks === 'string') {
      try {
        list = JSON.parse(blocks);
      } catch {
        list = [];
      }
    }

    if (!list || list.length === 0) {
      // Default rich fallback testimonials
      return [
        {
          id: 'test-1',
          name: 'Julian Sterling',
          role: 'Architectural Digest Contributor',
          title: 'Extraordinary Finish & Balance',
          quote:
            'The ceramic timepiece is an absolute masterwork. The weight balance on the wrist and the matte finish rival horological houses four times the price.',
          rating: 5,
          avatarUrl:
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
          verified: true,
          product: 'Ceramic Chronograph 40mm',
        },
        {
          id: 'test-2',
          name: 'Sarah Lindqvist',
          role: 'Design Director, Stockholm',
          title: 'Masterclass in Tactile Beauty',
          quote:
            'Aura has mastered the elusive balance between utilitarian durability and sensual tactile beauty. Fast shipping and gorgeous unboxing presentation.',
          rating: 5,
          avatarUrl:
            'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
          verified: true,
          product: 'Minimalist Tote Obsidian',
        },
        {
          id: 'test-3',
          name: 'Marcus Vance',
          role: 'Senior Horologist, London',
          title: 'Uncompromising Quality',
          quote:
            'After testing watches across decades, the attention to sapphire crystal beveling and hand-finished movement components here is undeniably world-class.',
          rating: 5,
          avatarUrl:
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
          verified: true,
          product: 'Titanium Automatic 38mm',
        },
        {
          id: 'test-4',
          name: 'Elena Rostova',
          role: 'Curator & Architect, Milan',
          title: 'Sculptural Perfection',
          quote:
            'Every contour feels intentional. It has become an essential companion for both my studio days and gallery openings. Seamless customer experience.',
          rating: 5,
          avatarUrl:
            'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
          verified: true,
          product: 'Monochrome Ceramic Vessel',
        },
      ];
    }
    return list;
  }, [blocks]);

  // Section configuration
  const layoutMode = settings.layoutMode || 'carousel';
  const autoplay = settings.autoplay !== false;
  const autoplaySpeed = (settings.autoplaySpeed || 5) * 1000;
  const configuredSlides = Number(settings.slidesToShow) || 3;
  const showArrows = settings.showArrows !== false;
  const showDots = settings.showDots !== false;
  const showStars = settings.showStars !== false;
  const starColor = settings.starColor || '#F59E0B'; // Amber-500 default
  const starSize = settings.starSize || 'md';
  const showRatingSummary = settings.showRatingSummary !== false;
  const summaryRating = settings.summaryRating || '4.9';
  const summaryReviewCount = settings.summaryReviewCount || '2,840+';
  const cardStyle = settings.cardStyle || 'card';
  const cardBorderRadius = settings.cardBorderRadius || 'rounded-2xl';
  const cardAlign = settings.cardAlign || 'left';
  const paddingY = settings.paddingY || 'py-20';
  const sectionWidth = settings.sectionWidth || 'page';

  // Responsive items per view state
  const [itemsPerView, setItemsPerView] = useState<number>(3);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const touchStartXRef = useRef<number | null>(null);

  // Responsive breakpoint detection
  useEffect(() => {
    const handleResize = () => {
      if (typeof window === 'undefined') return;
      const w = window.innerWidth;
      if (w < 640) {
        setItemsPerView(1);
      } else if (w < 1024) {
        setItemsPerView(Math.min(2, reviews.length));
      } else {
        setItemsPerView(Math.min(configuredSlides, reviews.length));
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [configuredSlides, reviews.length]);

  const maxIndex = Math.max(0, reviews.length - itemsPerView);

  // Clamp index if reviews count or itemsPerView changed
  useEffect(() => {
    if (currentIndex > maxIndex) {
      setCurrentIndex(maxIndex);
    }
  }, [currentIndex, maxIndex]);

  // Navigation handlers
  const handleNext = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  // Autoplay timer
  useEffect(() => {
    if (!autoplay || isHovered || layoutMode !== 'carousel' || maxIndex === 0) return;
    const timer = setInterval(() => {
      handleNext();
    }, autoplaySpeed);
    return () => clearInterval(timer);
  }, [autoplay, isHovered, layoutMode, maxIndex, autoplaySpeed]);

  // Touch Swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const diff = touchStartXRef.current - e.changedTouches[0].clientX;
    if (diff > 45) {
      handleNext();
    } else if (diff < -45) {
      handlePrev();
    }
    touchStartXRef.current = null;
  };

  // Star size styling
  const starIconClass =
    starSize === 'sm'
      ? 'w-3.5 h-3.5'
      : starSize === 'lg'
      ? 'w-5 h-5'
      : 'w-4 h-4';

  // Card theme classes
  const getCardClasses = (isActive: boolean) => {
    let base = `flex flex-col justify-between p-6 sm:p-8 transition-all duration-200 ${cardBorderRadius} `;

    switch (cardStyle) {
      case 'dark':
        base += 'bg-[#18181B] text-white border border-[#27272A] shadow-md ';
        break;
      case 'subtle':
        base += 'bg-[#F9FAFB] text-gray-900 border border-gray-200/80 shadow-2xs ';
        break;
      case 'glass':
        base += 'bg-white/80 backdrop-blur-md text-gray-900 border border-white/40 shadow-lg ';
        break;
      case 'outline':
        base += 'bg-transparent text-gray-900 border-2 border-gray-200 hover:border-gray-300 ';
        break;
      case 'clean':
        base += 'bg-transparent text-gray-900 p-4 ';
        break;
      case 'card':
      default:
        base += 'bg-white text-gray-900 border border-gray-100 shadow-xs hover:shadow-md ';
        break;
    }

    if (previewMode && isActive) {
      base += 'ring-2 ring-emerald-500 ring-offset-2 ';
    }

    return base;
  };

  // Container width
  const containerWidthClass =
    sectionWidth === 'full'
      ? 'w-full px-4 sm:px-6'
      : sectionWidth === 'wide'
      ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'
      : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8';

  // Responsive visibility
  const visibilityClass = [
    settings.hideOnDesktop ? 'md:hidden' : '',
    settings.hideOnTablet ? 'max-md:sm:hidden' : '',
    settings.hideOnMobile ? 'max-sm:hidden' : '',
  ]
    .filter(Boolean)
    .join(' ');

  // Helper for initials
  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <section
      data-section-type="testimonials"
      className={`relative w-full overflow-hidden ${paddingY} ${visibilityClass} ${
        settings.customClass || ''
      }`}
      style={{
        backgroundColor: settings.bgColor || undefined,
      }}
    >
      {/* Background image & dark overlay */}
      {settings.bgImage && (
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src={settings.bgImage}
            alt="Background"
            className="w-full h-full object-cover object-center"
          />
          {settings.overlayOpacity !== undefined && settings.overlayOpacity > 0 && (
            <div
              className="absolute inset-0 bg-black"
              style={{ opacity: Number(settings.overlayOpacity) / 100 }}
            />
          )}
        </div>
      )}

      <div className={`relative z-10 ${containerWidthClass}`}>
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          {/* Rating Summary Badge */}
          {showRatingSummary && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-700 text-xs font-semibold mb-4 shadow-2xs">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                  />
                ))}
              </div>
              <span className="font-bold text-gray-900">{summaryRating}/5</span>
              <span className="text-gray-400 font-normal">·</span>
              <span className="text-gray-600 font-medium">{summaryReviewCount} reviews</span>
            </div>
          )}

          {settings.subheading && (
            <span className="text-xs font-semibold uppercase tracking-widest text-emerald-600 mb-2 block">
              {settings.subheading}
            </span>
          )}

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-gray-900 font-normal tracking-tight">
            {settings.heading || 'Loved by Design Critics & Collectors'}
          </h2>

          {settings.description && (
            <p className="mt-3 text-sm sm:text-base text-gray-600 font-normal leading-relaxed">
              {settings.description}
            </p>
          )}
        </div>

        {/* Carousel or Grid Container */}
        {layoutMode === 'carousel' ? (
          <div
            className="relative"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* Carousel Viewport */}
            <div
              className="overflow-hidden cursor-grab active:cursor-grabbing select-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{
                  transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)`,
                }}
              >
                {reviews.map((rawRev, idx) => {
                  const rev = rawRev || {};
                  const bs = typeof rev.settings === 'object' && rev.settings !== null ? rev.settings : {};
                  const id = rev.id || `rev-${idx}`;
                  const name = rev.name || bs.name || `Reviewer #${idx + 1}`;
                  const role = rev.role || bs.role || '';
                  const title = rev.title || bs.title || '';
                  const quote =
                    rev.quote ||
                    rev.text ||
                    rev.content ||
                    bs.quote ||
                    bs.text ||
                    bs.content ||
                    'Exceptional design, flawless proportions, and superb finish.';
                  const rating = Number(rev.rating ?? bs.rating ?? 5);
                  const avatarUrl = rev.avatarUrl || rev.image || bs.avatarUrl || bs.image || '';
                  const verified = rev.verified ?? bs.verified ?? true;
                  const product = rev.product || bs.product || '';
                  const isActive = previewMode && activeBlockId === id;

                  return (
                    <div
                      key={id}
                      data-block-id={id}
                      onClick={() => onSelectBlock?.(id)}
                      style={{ flex: `0 0 ${100 / itemsPerView}%` }}
                      className="px-2.5 sm:px-3.5 shrink-0"
                    >
                      <div className={getCardClasses(isActive)}>
                        {/* Star Rating & Quote Mark */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            {showStars && (
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    style={{
                                      color: i < rating ? starColor : '#E5E7EB',
                                      fill: i < rating ? starColor : 'transparent',
                                    }}
                                    className={`${starIconClass} transition-colors`}
                                  />
                                ))}
                              </div>
                            )}
                            <Quote
                              className={`w-6 h-6 opacity-20 ${
                                cardStyle === 'dark' ? 'text-white' : 'text-gray-400'
                              }`}
                            />
                          </div>

                          {/* Review Title */}
                          {title && (
                            <h4
                              className={`text-sm sm:text-base font-semibold mb-2 leading-snug ${
                                cardStyle === 'dark' ? 'text-white' : 'text-gray-900'
                              }`}
                            >
                              {title}
                            </h4>
                          )}

                          {/* Testimonial Quote */}
                          <p
                            className={`text-xs sm:text-sm font-serif italic leading-relaxed mb-6 ${
                              cardStyle === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}
                          >
                            &quot;{quote}&quot;
                          </p>

                          {/* Product Purchased Tag */}
                          {product && (
                            <div className="mb-4">
                              <span
                                className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded ${
                                  cardStyle === 'dark'
                                    ? 'bg-neutral-800 text-neutral-300'
                                    : 'bg-gray-100 text-gray-600'
                                }`}
                              >
                                {product}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Author Info */}
                        <div
                          className={`pt-4 border-t flex items-center justify-between gap-3 ${
                            cardStyle === 'dark' ? 'border-[#27272A]' : 'border-gray-100'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {avatarUrl ? (
                              <img
                                src={avatarUrl}
                                alt={name}
                                className="w-10 h-10 rounded-full object-cover shrink-0 border border-gray-200/80 shadow-2xs"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-bold text-xs tracking-wider shrink-0 shadow-2xs">
                                {getInitials(name)}
                              </div>
                            )}

                            <div className="min-w-0">
                              <h5
                                className={`text-xs sm:text-sm font-semibold truncate ${
                                  cardStyle === 'dark' ? 'text-white' : 'text-gray-900'
                                }`}
                              >
                                {name}
                              </h5>
                              {role && (
                                <p className="text-[11px] text-gray-400 truncate mt-0.5">
                                  {role}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Verified Badge */}
                          {verified && (
                            <div
                              title="Verified Customer"
                              className="shrink-0 flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span className="hidden sm:inline">Verified</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Left/Right Arrow Navigation */}
            {showArrows && maxIndex > 0 && (
              <>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous Testimonials"
                  className="absolute -left-3 sm:-left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-gray-800 border border-gray-200 shadow-md hover:bg-gray-50 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next Testimonials"
                  className="absolute -right-3 sm:-right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white text-gray-800 border border-gray-200 shadow-md hover:bg-gray-50 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                </button>
              </>
            )}

            {/* Pagination Dots */}
            {showDots && maxIndex > 0 && (
              <div className="flex items-center justify-center gap-1.5 mt-8">
                {[...Array(maxIndex + 1)].map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    onClick={() => setCurrentIndex(dotIdx)}
                    aria-label={`Go to slide ${dotIdx + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      currentIndex === dotIdx
                        ? 'w-7 bg-emerald-600'
                        : 'w-2 bg-gray-300 hover:bg-gray-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Grid Layout Mode */
          <div
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${Math.min(
              configuredSlides,
              3
            )} gap-6 sm:gap-8`}
          >
            {reviews.map((rawRev, idx) => {
              const rev = rawRev || {};
              const bs = typeof rev.settings === 'object' && rev.settings !== null ? rev.settings : {};
              const id = rev.id || `rev-${idx}`;
              const name = rev.name || bs.name || `Reviewer #${idx + 1}`;
              const role = rev.role || bs.role || '';
              const title = rev.title || bs.title || '';
              const quote =
                rev.quote ||
                rev.text ||
                rev.content ||
                bs.quote ||
                bs.text ||
                bs.content ||
                'Exceptional design and superb finish.';
              const rating = Number(rev.rating ?? bs.rating ?? 5);
              const avatarUrl = rev.avatarUrl || rev.image || bs.avatarUrl || bs.image || '';
              const verified = rev.verified ?? bs.verified ?? true;
              const product = rev.product || bs.product || '';
              const isActive = previewMode && activeBlockId === id;

              return (
                <div
                  key={id}
                  data-block-id={id}
                  onClick={() => onSelectBlock?.(id)}
                  className={getCardClasses(isActive)}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      {showStars && (
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              style={{
                                color: i < rating ? starColor : '#E5E7EB',
                                fill: i < rating ? starColor : 'transparent',
                              }}
                              className={`${starIconClass} transition-colors`}
                            />
                          ))}
                        </div>
                      )}
                      <Quote
                        className={`w-6 h-6 opacity-20 ${
                          cardStyle === 'dark' ? 'text-white' : 'text-gray-400'
                        }`}
                      />
                    </div>

                    {title && (
                      <h4
                        className={`text-sm sm:text-base font-semibold mb-2 leading-snug ${
                          cardStyle === 'dark' ? 'text-white' : 'text-gray-900'
                        }`}
                      >
                        {title}
                      </h4>
                    )}

                    <p
                      className={`text-xs sm:text-sm font-serif italic leading-relaxed mb-6 ${
                        cardStyle === 'dark' ? 'text-gray-300' : 'text-gray-700'
                      }`}
                    >
                      &quot;{quote}&quot;
                    </p>

                    {product && (
                      <div className="mb-4">
                        <span
                          className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded ${
                            cardStyle === 'dark'
                              ? 'bg-neutral-800 text-neutral-300'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {product}
                        </span>
                      </div>
                    )}
                  </div>

                  <div
                    className={`pt-4 border-t flex items-center justify-between gap-3 ${
                      cardStyle === 'dark' ? 'border-[#27272A]' : 'border-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={name}
                          className="w-10 h-10 rounded-full object-cover shrink-0 border border-gray-200/80 shadow-2xs"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-bold text-xs tracking-wider shrink-0 shadow-2xs">
                          {getInitials(name)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <h5
                          className={`text-xs sm:text-sm font-semibold truncate ${
                            cardStyle === 'dark' ? 'text-white' : 'text-gray-900'
                          }`}
                        >
                          {name}
                        </h5>
                        {role && (
                          <p className="text-[11px] text-gray-400 truncate mt-0.5">
                            {role}
                          </p>
                        )}
                      </div>
                    </div>

                    {verified && (
                      <div
                        title="Verified Customer"
                        className="shrink-0 flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span className="hidden sm:inline">Verified</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
