'use client';

import React from 'react';
import Link from 'next/link';
import StorefrontLink from '../storefront/StorefrontLink';
import { ThemeSectionInstance } from '@/types/theme';
import { ArrowRight } from 'lucide-react';

// Built-in Sections (Client-safe)
import HeroSliderSection from '../storefront/sections/HeroSliderSection';
import HeroBannerSection from '../storefront/sections/HeroBannerSection';
import VideoBannerSection from '../storefront/sections/VideoBannerSection';
import PromotionalBannerSection from '../storefront/sections/PromotionalBannerSection';
import ImageWithTextSection from '../storefront/sections/ImageWithTextSection';
import CollectionListSection from '../storefront/sections/CollectionListSection';
import LogoListSection from '../storefront/sections/LogoListSection';
import TestimonialsSection from '../storefront/sections/TestimonialsSection';
import NewsletterSection from '../storefront/sections/NewsletterSection';
import RichTextSection from '../storefront/sections/RichTextSection';
import FaqAccordionSection from '../storefront/sections/FaqAccordionSection';
import HorizontalCarouselSection from '../storefront/sections/HorizontalCarouselSection';
import CustomLiquidSection from '../storefront/sections/CustomLiquidSection';
import CustomHtmlSection from '../storefront/sections/CustomHtmlSection';
import MulticolumnSection from '../storefront/sections/MulticolumnSection';
import CustomSectionRenderer from '../storefront/sections/CustomSectionRenderer';
import FlexibleSectionRenderer from '../storefront/builder/FlexibleSectionRenderer';

// Page-specific Sections (Client-safe)
import ProductInformationSection from '../storefront/sections/ProductInformationSection';
import CartItemsSection from '../storefront/sections/CartItemsSection';
import SearchHeaderSection from '../storefront/sections/SearchHeaderSection';
import ProductCard from '../storefront/ProductCard';

interface PreviewSectionRendererProps {
  section: ThemeSectionInstance;
  cardStyle?: any;
  product?: any;
  collection?: any;
  sampleProducts?: any[];
  previewMode?: boolean;
  isActive?: boolean;
  activeBlockId?: string | null;
  activeColumnId?: string | null;
  activeElementId?: string | null;
}

export default function PreviewSectionRenderer({
  section,
  cardStyle,
  product,
  collection,
  sampleProducts = [],
  previewMode = true,
  isActive = false,
  activeBlockId = null,
  activeColumnId = null,
  activeElementId = null,
}: PreviewSectionRendererProps) {
  if (!section.isVisible) return null;

  const renderSectionContent = () => {
    // If this section is a blank section OR has structured columns/elements OR is a flexible content section,
    // render it with the unified FlexibleSectionRenderer!
    const isColumnStructure =
      Array.isArray(section.blocks) &&
      section.blocks.some(
        (b: any) => b && (b.type === 'column' || Array.isArray(b.elements) || Array.isArray(b.blocks))
      );

    const isFlexibleContentSection = [
      'blank',
      'hero-banner',
      'image-with-text',
      'rich-text',
      'promotional-banner',
      'video-banner',
      'custom-html',
      'custom-liquid',
      'custom-section',
      'multicolumn',
    ].includes(section.sectionType);

    if (section.sectionType === 'blank' || isColumnStructure || isFlexibleContentSection) {
      return (
        <FlexibleSectionRenderer
          section={section}
          previewMode={previewMode}
          isActive={isActive}
          activeColumnId={activeColumnId}
          activeElementId={activeElementId}
          sampleProduct={product}
          sampleCollection={collection}
          sampleProducts={sampleProducts}
        />
      );
    }
    switch (section.sectionType) {
      // -------------------------------------------------------------
      // BANNERS & HERO
      // -------------------------------------------------------------
      case 'hero-slider':
        return <HeroSliderSection settings={section.settings} blocks={section.blocks as any} />;

      case 'hero-banner':
        return <HeroBannerSection settings={section.settings} />;

      case 'video-banner':
        return <VideoBannerSection settings={section.settings} />;

      case 'promotional-banner':
        return <PromotionalBannerSection settings={section.settings} />;

      case 'image-with-text':
        return <ImageWithTextSection settings={section.settings} />;

      case 'rich-text':
        return <RichTextSection settings={section.settings} />;

      case 'faq-accordion':
        return <FaqAccordionSection settings={section.settings} blocks={section.blocks as any} />;

      case 'horizontal-carousel':
        return (
          <HorizontalCarouselSection
            settings={section.settings}
            blocks={section.blocks as any}
            initialProducts={sampleProducts}
          />
        );

      case 'testimonials':
        return (
          <TestimonialsSection
            settings={section.settings}
            blocks={section.blocks as any}
            previewMode={previewMode}
            activeBlockId={activeBlockId}
            onSelectBlock={(bId) => {
              window.parent?.postMessage(
                { type: 'AURA_BLOCK_SELECTED', sectionId: section.id, blockId: bId },
                '*'
              );
            }}
          />
        );

      case 'logo-list':
        return <LogoListSection settings={section.settings} blocks={section.blocks as any} />;

      case 'newsletter':
        return <NewsletterSection settings={section.settings} />;

      case 'custom-html':
      case 'custom-liquid':
        return <CustomHtmlSection settings={section.settings} />;

      case 'multicolumn':
        return <MulticolumnSection settings={section.settings} blocks={section.blocks as any} />;

      // -------------------------------------------------------------
      // PRODUCT & COLLECTION GRIDS (Rendered with real sample products)
      // -------------------------------------------------------------
      case 'featured-collection': {
        const productsToShow = Number(section.settings.productsToShow) || 4;
        const products = sampleProducts.slice(0, productsToShow);
        const cols = Number(section.settings.columnsDesktop) || 4;
        const gridColsClass =
          cols === 2
            ? 'sm:grid-cols-2'
            : cols === 3
            ? 'sm:grid-cols-2 lg:grid-cols-3'
            : 'sm:grid-cols-2 lg:grid-cols-4';

        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12">
              <div>
                {section.settings.subheading && (
                  <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 block">
                    {section.settings.subheading}
                  </span>
                )}
                <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal">
                  {section.settings.heading || 'Featured Collection'}
                </h2>
              </div>
              {section.settings.showViewAll !== false && (
                <StorefrontLink
                  href="/collections/all"
                  className="mt-4 sm:mt-0 inline-flex items-center text-xs font-semibold uppercase tracking-wider text-gray-900 hover:text-gray-600 transition-colors"
                >
                  View All Objects
                  <ArrowRight className="ml-1.5 w-3.5 h-3.5" />
                </StorefrontLink>
              )}
            </div>

            <div className={`grid grid-cols-1 ${gridColsClass} gap-x-6 gap-y-10`}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p as any} cardStyle={cardStyle} />
              ))}
            </div>
          </section>
        );
      }

      case 'product-grid': {
        const productsToShow = Number(section.settings.productsToShow) || 8;
        const products = sampleProducts.slice(0, productsToShow);
        const cols = Number(section.settings.columnsDesktop) || 4;
        const gridColsClass =
          cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4';

        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center max-w-xl mx-auto mb-12">
              {section.settings.subheading && (
                <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 block">
                  {section.settings.subheading}
                </span>
              )}
              <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal">
                {section.settings.heading || 'Curated Products'}
              </h2>
            </div>
            <div className={`grid grid-cols-1 ${gridColsClass} gap-x-6 gap-y-10`}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p as any} cardStyle={cardStyle} />
              ))}
            </div>
          </section>
        );
      }

      case 'related-products': {
        const productsToShow = Number(section.settings.productsToShow) || 4;
        const products = sampleProducts.slice(0, productsToShow);
        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-gray-100">
            <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal mb-8">
              {section.settings.heading || 'You May Also Appreciate'}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p as any} cardStyle={cardStyle} />
              ))}
            </div>
          </section>
        );
      }

      case 'collection-list':
        return <CollectionListSection settings={section.settings} blocks={section.blocks as any} />;

      case 'collection-banner': {
        return (
          <div className="bg-stone-50 py-16 text-center border-b border-stone-200/60">
            <h1 className="text-3xl font-serif font-medium text-gray-900">
              {section.settings.title || collection?.title || 'Collection Showcase'}
            </h1>
            {section.settings.description && (
              <p className="mt-2 text-sm text-gray-600 max-w-xl mx-auto">
                {section.settings.description}
              </p>
            )}
          </div>
        );
      }

      case 'collection-grid': {
        const products = sampleProducts.slice(0, 8);
        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
              {products.map((p) => (
                <ProductCard key={p.id} product={p as any} cardStyle={cardStyle} />
              ))}
            </div>
          </section>
        );
      }

      case 'cart-items':
        return <CartItemsSection settings={section.settings} />;

      case 'search-header':
        return <SearchHeaderSection settings={section.settings} query="" />;

      case 'search-results': {
        const products = sampleProducts.slice(0, 6);
        return (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p) => (
                <ProductCard key={p.id} product={p as any} cardStyle={cardStyle} />
              ))}
            </div>
          </section>
        );
      }

      // -------------------------------------------------------------
      // PRODUCT INFORMATION (Product Details, Gallery, Variants)
      // -------------------------------------------------------------
      case 'product-information':
        return (
          <ProductInformationSection
            settings={section.settings}
            blocks={section.blocks as any}
            product={product || sampleProducts[0]}
          />
        );

      // -------------------------------------------------------------
      // ADVANCED CUSTOM MULTI-BLOCK SECTIONS
      // -------------------------------------------------------------
      case 'custom-section':
      default:
        return (
          <CustomSectionRenderer
            settings={section.settings}
            blocks={section.blocks as any}
            previewMode={previewMode}
            activeBlockId={activeBlockId}
          />
        );
    }
  };

  return (
    <div
      data-section-id={section.id}
      data-section-type={section.sectionType}
      className={`relative group transition-all duration-150 ${
        previewMode
          ? 'hover:outline-2 hover:outline-dashed hover:outline-[var(--brand-secondary,#008060)] hover:outline-offset-2 cursor-pointer'
          : ''
      } ${
        isActive && previewMode
          ? 'ring-2 ring-[var(--brand-secondary,#008060)] ring-offset-2 shadow-sm'
          : ''
      }`}
    >
      {isActive && previewMode && (
        <div className="absolute top-2 left-2 z-30 bg-[var(--brand-primary,#1a1a1a)] text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm pointer-events-none uppercase tracking-wider flex items-center gap-1">
          <span>Editing Section</span>
        </div>
      )}
      {renderSectionContent()}
    </div>
  );
}
