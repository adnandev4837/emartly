'use client';

import React, { useState } from 'react';
import {
  ThemeSectionInstance,
} from '@/types/theme';
import {
  Layout,
  Palette,
  Sliders,
  Star,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Monitor,
  Tablet,
  Smartphone,
  Quote,
  Layers,
} from 'lucide-react';
import ImageUploadField from '@/components/admin/ui/ImageUploadField';

interface TestimonialItem {
  id: string;
  name?: string;
  role?: string;
  title?: string;
  quote?: string;
  rating?: number;
  avatarUrl?: string;
  verified?: boolean;
  product?: string;
}

interface TestimonialsSettingsPanelProps {
  section: ThemeSectionInstance;
  selectedBlockIdx: number | null;
  onUpdateSection: (updated: ThemeSectionInstance) => void;
  onSelectBlock: (idx: number | null) => void;
  onDeleteSection?: () => void;
}

export default function TestimonialsSettingsPanel({
  section,
  selectedBlockIdx,
  onUpdateSection,
  onSelectBlock,
  onDeleteSection,
}: TestimonialsSettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<'layout' | 'style' | 'advanced'>('layout');

  const s = section.settings || {};

  // Parse review blocks
  let reviews: TestimonialItem[] = [];
  if (Array.isArray(section.blocks)) {
    reviews = section.blocks as any;
  } else if (typeof section.blocks === 'string') {
    try {
      reviews = JSON.parse(section.blocks);
    } catch {
      reviews = [];
    }
  }

  const updateSetting = (key: string, value: any) => {
    onUpdateSection({
      ...section,
      settings: {
        ...s,
        [key]: value,
      },
    });
  };

  const updateReviews = (newReviews: TestimonialItem[]) => {
    onUpdateSection({
      ...section,
      blocks: newReviews,
    });
  };

  const updateSingleReview = (idx: number, patch: Partial<TestimonialItem>) => {
    const updated = [...reviews];
    updated[idx] = { ...updated[idx], ...patch };
    updateReviews(updated);
  };

  const handleAddReview = () => {
    const newRev: TestimonialItem = {
      id: `rev-${Date.now().toString().slice(-4)}`,
      name: `Collector #${reviews.length + 1}`,
      role: 'Verified Buyer',
      title: 'Exceptional Craftsmanship',
      quote: 'The balance, proportion, and finish exceeded all expectations. Exceptional design and swift delivery.',
      rating: 5,
      avatarUrl: '',
      verified: true,
      product: '',
    };
    const updated = [...reviews, newRev];
    updateReviews(updated);
    onSelectBlock(updated.length - 1);
  };

  const handleDuplicateReview = (idx: number) => {
    const orig = reviews[idx];
    if (!orig) return;
    const dup: TestimonialItem = {
      ...orig,
      id: `rev-${Date.now().toString().slice(-4)}`,
      name: `${orig.name || 'Collector'} (Copy)`,
    };
    const updated = [...reviews];
    updated.splice(idx + 1, 0, dup);
    updateReviews(updated);
    onSelectBlock(idx + 1);
  };

  const handleDeleteReview = (idx: number) => {
    const updated = reviews.filter((_, i) => i !== idx);
    updateReviews(updated);
    if (selectedBlockIdx === idx) {
      onSelectBlock(null);
    } else if (selectedBlockIdx !== null && selectedBlockIdx > idx) {
      onSelectBlock(selectedBlockIdx - 1);
    }
  };

  const handleReorderReviews = (fromIdx: number, toIdx: number) => {
    const updated = [...reviews];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    updateReviews(updated);
    if (selectedBlockIdx === fromIdx) {
      onSelectBlock(toIdx);
    }
  };

  // If a single review is selected, show the Review Inspector
  if (selectedBlockIdx !== null && reviews[selectedBlockIdx]) {
    const currentReview = reviews[selectedBlockIdx];

    return (
      <div className="flex flex-col h-full bg-[#18181b] text-neutral-200">
        {/* Header & Breadcrumb */}
        <div className="p-4 border-b border-neutral-800 bg-[#121214]">
          <button
            onClick={() => onSelectBlock(null)}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-emerald-400 mb-2 transition-colors font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Testimonials Section
          </button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold text-xs">
                #{selectedBlockIdx + 1}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white truncate max-w-[180px]">
                  {currentReview.name || `Review #${selectedBlockIdx + 1}`}
                </h3>
                <span className="text-[10px] text-amber-400 font-mono flex items-center gap-1">
                  {'★'.repeat(currentReview.rating || 5)} ({currentReview.rating || 5} Stars)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleDuplicateReview(selectedBlockIdx)}
                title="Duplicate Review"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteReview(selectedBlockIdx)}
                title="Delete Review"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Review Fields Editor */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Star Rating Selector */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Star Rating
            </label>
            <div className="flex items-center gap-2 bg-[#202024] p-2 rounded-lg border border-neutral-700/80">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((starNum) => {
                  const isFilled = starNum <= (currentReview.rating ?? 5);
                  return (
                    <button
                      key={starNum}
                      type="button"
                      onClick={() => updateSingleReview(selectedBlockIdx, { rating: starNum })}
                      className="p-1 hover:scale-110 transition-transform"
                      title={`${starNum} Stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          isFilled
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-neutral-600 hover:text-amber-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-bold text-white ml-auto">
                {currentReview.rating ?? 5} / 5 Stars
              </span>
            </div>
          </div>

          {/* Review Title / Headline */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Review Headline (Optional)
            </label>
            <input
              type="text"
              value={currentReview.title || ''}
              onChange={(e) => updateSingleReview(selectedBlockIdx, { title: e.target.value })}
              placeholder="e.g. Masterclass in Tactile Beauty"
              className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>

          {/* Testimonial Quote */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Testimonial Quote
            </label>
            <textarea
              rows={4}
              value={currentReview.quote || ''}
              onChange={(e) => updateSingleReview(selectedBlockIdx, { quote: e.target.value })}
              placeholder="Customer's impressions and review..."
              className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg p-2.5 text-xs text-white leading-relaxed resize-y"
            />
          </div>

          {/* Author Name */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Author Name
            </label>
            <input
              type="text"
              value={currentReview.name || ''}
              onChange={(e) => updateSingleReview(selectedBlockIdx, { name: e.target.value })}
              placeholder="e.g. Julian Sterling"
              className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>

          {/* Author Role or Location */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Author Title, City, or Publication
            </label>
            <input
              type="text"
              value={currentReview.role || ''}
              onChange={(e) => updateSingleReview(selectedBlockIdx, { role: e.target.value })}
              placeholder="e.g. Architectural Digest Contributor"
              className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>

          {/* Author Avatar */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Author Avatar Image
            </label>
            <ImageUploadField
              value={currentReview.avatarUrl || ''}
              onChange={(url) => updateSingleReview(selectedBlockIdx, { avatarUrl: url })}
              theme="dark"
              placeholder="Upload or choose photo"
            />
            <p className="text-[10px] text-neutral-500 mt-1">
              If left empty, a stylish avatar badge with author initials will be rendered automatically.
            </p>
          </div>

          {/* Verified Customer Toggle */}
          <div className="pt-2 border-t border-neutral-800">
            <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold text-neutral-200">Verified Customer Badge</span>
              </div>
              <input
                type="checkbox"
                checked={currentReview.verified !== false}
                onChange={(e) => updateSingleReview(selectedBlockIdx, { verified: e.target.checked })}
                className="rounded border-neutral-700 bg-neutral-800 text-emerald-500 focus:ring-0"
              />
            </label>
          </div>

          {/* Product Purchased Mention */}
          <div>
            <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
              Product Purchased (Optional)
            </label>
            <input
              type="text"
              value={currentReview.product || ''}
              onChange={(e) => updateSingleReview(selectedBlockIdx, { product: e.target.value })}
              placeholder="e.g. Ceramic Chronograph 40mm"
              className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
            />
          </div>
        </div>
      </div>
    );
  }

  // Section Inspector (Layout | Style | Advanced)
  return (
    <div className="flex flex-col h-full bg-[#18181b] text-neutral-200">
      {/* Section Header */}
      <div className="p-4 border-b border-neutral-800 bg-[#121214]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                Testimonials Carousel
              </h3>
              <p className="text-sm font-medium text-white truncate max-w-[200px]">
                {s.heading || 'Customer Reviews'}
              </p>
            </div>
          </div>
          {onDeleteSection && (
            <button
              onClick={onDeleteSection}
              title="Delete Section"
              className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Section Heading Input */}
        <div className="mt-3">
          <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1 block">
            Section Heading
          </label>
          <input
            type="text"
            value={s.heading || ''}
            onChange={(e) => updateSetting('heading', e.target.value)}
            placeholder="e.g. Loved by Design Critics & Collectors"
            className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Elementor 3 Tabs Header: Layout | Style | Advanced */}
      <div className="flex border-b border-neutral-800 bg-[#141416] p-1 gap-1 text-[11px] font-medium">
        <button
          onClick={() => setActiveTab('layout')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'layout'
              ? 'bg-neutral-800 text-white font-semibold'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Layout className="w-3.5 h-3.5 text-blue-400" />
          Layout
        </button>
        <button
          onClick={() => setActiveTab('style')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'style'
              ? 'bg-neutral-800 text-white font-semibold'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-purple-400" />
          Style
        </button>
        <button
          onClick={() => setActiveTab('advanced')}
          className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === 'advanced'
              ? 'bg-neutral-800 text-white font-semibold'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-amber-400" />
          Advanced
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* ========================================================= */}
        {/* TAB 1: LAYOUT (Mode, Autoplay, Reviews List) */}
        {/* ========================================================= */}
        {activeTab === 'layout' && (
          <div className="space-y-5">
            {/* Reviews Manager */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    Testimonial Reviews ({reviews.length})
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Click any review to edit quotes, stars, author, and avatar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddReview}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs flex items-center gap-1 transition-colors shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Review
                </button>
              </div>

              {reviews.length === 0 ? (
                <div className="py-6 text-center border-2 border-dashed border-neutral-700 rounded-xl bg-neutral-900/40 p-4">
                  <Star className="w-8 h-8 text-neutral-500 mx-auto mb-2" />
                  <p className="text-xs font-medium text-neutral-300">No reviews yet</p>
                  <button
                    onClick={handleAddReview}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 text-amber-400" /> Add First Review
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {reviews.map((rev, idx) => (
                    <div
                      key={rev.id || idx}
                      onClick={() => onSelectBlock(idx)}
                      className="group flex items-center justify-between p-2.5 rounded-xl bg-[#202024] border border-neutral-700/80 hover:border-amber-500/60 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-6 h-6 rounded-md bg-neutral-800 text-amber-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-white truncate max-w-[140px]">
                              {rev.name || `Review #${idx + 1}`}
                            </span>
                            <span className="text-[10px] text-amber-400 font-mono">
                              {'★'.repeat(rev.rating || 5)}
                            </span>
                          </div>
                          <p className="text-[10px] text-neutral-400 truncate mt-0.5">
                            {rev.title || rev.quote || 'No quote entered'}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => idx > 0 && handleReorderReviews(idx, idx - 1)}
                          disabled={idx === 0}
                          title="Move Up"
                          className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-20"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => idx < reviews.length - 1 && handleReorderReviews(idx, idx + 1)}
                          disabled={idx === reviews.length - 1}
                          title="Move Down"
                          className="p-1 rounded text-neutral-400 hover:text-white disabled:opacity-20"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateReview(idx)}
                          title="Duplicate Review"
                          className="p-1 rounded text-neutral-400 hover:text-white"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(idx)}
                          title="Delete Review"
                          className="p-1 rounded text-neutral-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Layout Mode (Carousel vs Grid) */}
            <div className="pt-2 border-t border-neutral-800">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2 block">
                Display Mode
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => updateSetting('layoutMode', 'carousel')}
                  className={`py-2 px-3 rounded-lg border text-center font-medium transition-all ${
                    (s.layoutMode || 'carousel') === 'carousel'
                      ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                      : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                  }`}
                >
                  🎡 Interactive Carousel
                </button>
                <button
                  type="button"
                  onClick={() => updateSetting('layoutMode', 'grid')}
                  className={`py-2 px-3 rounded-lg border text-center font-medium transition-all ${
                    s.layoutMode === 'grid'
                      ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                      : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                  }`}
                >
                  ▦ Multi-Column Grid
                </button>
              </div>
            </div>

            {/* Carousel Controls */}
            {(s.layoutMode || 'carousel') === 'carousel' && (
              <div className="pt-2 border-t border-neutral-800 space-y-3">
                <h5 className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                  Carousel Settings
                </h5>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer text-xs">
                    <span className="text-neutral-300">Autoplay Slider</span>
                    <input
                      type="checkbox"
                      checked={s.autoplay !== false}
                      onChange={(e) => updateSetting('autoplay', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                    />
                  </label>

                  <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer text-xs">
                    <span className="text-neutral-300">Navigation Arrows</span>
                    <input
                      type="checkbox"
                      checked={s.showArrows !== false}
                      onChange={(e) => updateSetting('showArrows', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer text-xs">
                    <span className="text-neutral-300">Pagination Dots</span>
                    <input
                      type="checkbox"
                      checked={s.showDots !== false}
                      onChange={(e) => updateSetting('showDots', e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                    />
                  </label>

                  <div>
                    <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                      Cards on Desktop
                    </label>
                    <select
                      value={s.slidesToShow || 3}
                      onChange={(e) => updateSetting('slidesToShow', Number(e.target.value))}
                      className="w-full bg-[#202024] border border-neutral-700/80 rounded px-2 py-1.5 text-xs text-white"
                    >
                      <option value={1}>1 Card (Hero)</option>
                      <option value={2}>2 Cards</option>
                      <option value={3}>3 Cards (Standard)</option>
                      <option value={4}>4 Cards</option>
                    </select>
                  </div>
                </div>

                {s.autoplay !== false && (
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] text-neutral-400 uppercase tracking-wider">
                        Autoplay Interval
                      </span>
                      <span className="text-xs font-mono text-amber-400">
                        {s.autoplaySpeed || 5} seconds
                      </span>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="10"
                      step="1"
                      value={s.autoplaySpeed || 5}
                      onChange={(e) => updateSetting('autoplaySpeed', Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Rating Summary Banner */}
            <div className="pt-2 border-t border-neutral-800 space-y-2.5">
              <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer text-xs">
                <span className="font-semibold text-neutral-200">Show Rating Summary Banner</span>
                <input
                  type="checkbox"
                  checked={s.showRatingSummary !== false}
                  onChange={(e) => updateSetting('showRatingSummary', e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                />
              </label>

              {s.showRatingSummary !== false && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-1">Average Score</label>
                    <input
                      type="text"
                      value={s.summaryRating || '4.9'}
                      onChange={(e) => updateSetting('summaryRating', e.target.value)}
                      placeholder="4.9"
                      className="w-full bg-[#202024] border border-neutral-700/80 rounded px-2 py-1 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-neutral-400 block mb-1">Total Reviews</label>
                    <input
                      type="text"
                      value={s.summaryReviewCount || '2,840+'}
                      onChange={(e) => updateSetting('summaryReviewCount', e.target.value)}
                      placeholder="2,840+"
                      className="w-full bg-[#202024] border border-neutral-700/80 rounded px-2 py-1 text-xs text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Subheading & Description */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1 block">
                  Subheading
                </label>
                <input
                  type="text"
                  value={s.subheading || ''}
                  onChange={(e) => updateSetting('subheading', e.target.value)}
                  placeholder="e.g. Verified Customer Reviews"
                  className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1 block">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={s.description || ''}
                  onChange={(e) => updateSetting('description', e.target.value)}
                  placeholder="Section description text..."
                  className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg p-2.5 text-xs text-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: STYLE (Stars, Cards, Colors) */}
        {/* ========================================================= */}
        {activeTab === 'style' && (
          <div className="space-y-5">
            {/* Star Rating Styling */}
            <div>
              <h5 className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                Star Rating Appearance
              </h5>

              <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer text-xs mb-3">
                <span className="text-neutral-300">Show Stars on Cards</span>
                <input
                  type="checkbox"
                  checked={s.showStars !== false}
                  onChange={(e) => updateSetting('showStars', e.target.checked)}
                  className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                />
              </label>

              {/* Star Color Presets */}
              <div>
                <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1.5">
                  Star Color
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="color"
                    value={s.starColor || '#F59E0B'}
                    onChange={(e) => updateSetting('starColor', e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  />
                  <input
                    type="text"
                    value={s.starColor || '#F59E0B'}
                    onChange={(e) => updateSetting('starColor', e.target.value)}
                    className="flex-1 bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Amber Gold', val: '#F59E0B' },
                    { label: 'Emerald', val: '#10B981' },
                    { label: 'Rose', val: '#F43F5E' },
                    { label: 'Sky', val: '#0EA5E9' },
                    { label: 'Charcoal', val: '#27272A' },
                  ].map((preset) => (
                    <button
                      key={preset.val}
                      type="button"
                      onClick={() => updateSetting('starColor', preset.val)}
                      className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                        (s.starColor || '#F59E0B') === preset.val
                          ? 'border-amber-400 text-white bg-amber-500/20'
                          : 'border-neutral-700 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Star Size */}
              <div className="mt-3">
                <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                  Star Size
                </label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {[
                    { id: 'sm', label: 'Small (14px)' },
                    { id: 'md', label: 'Medium (16px)' },
                    { id: 'lg', label: 'Large (20px)' },
                  ].map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => updateSetting('starSize', sz.id)}
                      className={`py-1.5 rounded-lg border text-center transition-all ${
                        (s.starSize || 'md') === sz.id
                          ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                          : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Card Style */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <h5 className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
                Card Design & Borders
              </h5>

              <div>
                <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                  Card Theme
                </label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {[
                    { id: 'card', label: 'White Card' },
                    { id: 'subtle', label: 'Subtle Gray' },
                    { id: 'dark', label: 'Dark Card' },
                    { id: 'glass', label: 'Frosted Glass' },
                    { id: 'outline', label: 'Outline' },
                    { id: 'clean', label: 'Clean' },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => updateSetting('cardStyle', c.id)}
                      className={`py-1.5 px-1 rounded-lg border text-center transition-all ${
                        (s.cardStyle || 'card') === c.id
                          ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                          : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Corner Radius */}
              <div>
                <label className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block mb-1">
                  Card Corner Radius
                </label>
                <div className="grid grid-cols-5 gap-1 text-xs">
                  {[
                    { id: 'rounded-none', label: '0px' },
                    { id: 'rounded-lg', label: '8px' },
                    { id: 'rounded-xl', label: '12px' },
                    { id: 'rounded-2xl', label: '16px' },
                    { id: 'rounded-3xl', label: '24px' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => updateSetting('cardBorderRadius', r.id)}
                      className={`py-1 rounded border text-center transition-all ${
                        (s.cardBorderRadius || 'rounded-2xl') === r.id
                          ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                          : 'bg-[#202024] border-neutral-700/80 text-neutral-400'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Background Color & Image */}
            <div className="pt-2 border-t border-neutral-800 space-y-3">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  Section Background Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={s.bgColor || '#ffffff'}
                    onChange={(e) => updateSetting('bgColor', e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  />
                  <input
                    type="text"
                    value={s.bgColor || ''}
                    onChange={(e) => updateSetting('bgColor', e.target.value)}
                    placeholder="Transparent or #HEX"
                    className="flex-1 bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  {s.bgColor && (
                    <button
                      type="button"
                      onClick={() => updateSetting('bgColor', '')}
                      className="text-xs text-neutral-400 hover:text-white px-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                  Background Image
                </label>
                <ImageUploadField
                  value={s.bgImage || ''}
                  onChange={(url) => updateSetting('bgImage', url)}
                  theme="dark"
                  placeholder="Upload background image"
                />
              </div>

              {s.bgImage && (
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] text-neutral-400 uppercase tracking-wider">
                      Dark Overlay Opacity
                    </label>
                    <span className="text-xs font-mono text-amber-400">{s.overlayOpacity ?? 0}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="90"
                    step="5"
                    value={s.overlayOpacity ?? 0}
                    onChange={(e) => updateSetting('overlayOpacity', Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: ADVANCED */}
        {/* ========================================================= */}
        {activeTab === 'advanced' && (
          <div className="space-y-4">
            {/* Container Width */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Container Width
              </label>
              <div className="grid grid-cols-3 gap-1.5 text-xs">
                {[
                  { id: 'page', label: 'Standard Boxed' },
                  { id: 'wide', label: 'Wide Screen' },
                  { id: 'full', label: 'Edge-to-Edge' },
                ].map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => updateSetting('sectionWidth', w.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      (s.sectionWidth || 'page') === w.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Vertical Padding */}
            <div>
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5 block">
                Vertical Section Padding
              </label>
              <div className="grid grid-cols-4 gap-1.5 text-xs">
                {[
                  { id: 'py-12', label: '48px' },
                  { id: 'py-16', label: '64px' },
                  { id: 'py-20', label: '80px' },
                  { id: 'py-24', label: '96px' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => updateSetting('paddingY', p.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      (s.paddingY || 'py-20') === p.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-semibold'
                        : 'bg-[#202024] border-neutral-700/80 text-neutral-300'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Responsive Visibility */}
            <div className="pt-2 border-t border-neutral-800 space-y-2">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider block">
                Responsive Visibility
              </label>

              <div className="space-y-1.5 text-xs">
                <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Monitor className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-300">Hide on Desktop</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!s.hideOnDesktop}
                    onChange={(e) => updateSetting('hideOnDesktop', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Tablet className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-300">Hide on Tablet</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!s.hideOnTablet}
                    onChange={(e) => updateSetting('hideOnTablet', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded-lg bg-[#202024] border border-neutral-700/60 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-3.5 h-3.5 text-neutral-400" />
                    <span className="text-neutral-300">Hide on Mobile</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!s.hideOnMobile}
                    onChange={(e) => updateSetting('hideOnMobile', e.target.checked)}
                    className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-0"
                  />
                </label>
              </div>
            </div>

            {/* Custom CSS Class */}
            <div className="pt-2 border-t border-neutral-800">
              <label className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1 block">
                Custom CSS Class
              </label>
              <input
                type="text"
                value={s.customClass || ''}
                onChange={(e) => updateSetting('customClass', e.target.value)}
                placeholder="e.g. social-proof-carousel"
                className="w-full bg-[#202024] border border-neutral-700/80 rounded-lg px-3 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
