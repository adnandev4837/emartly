import React from 'react';
import { ThemeSectionInstance } from '@/types/theme';

// Built-in Sections
import HeroSliderSection from './sections/HeroSliderSection';
import HeroBannerSection from './sections/HeroBannerSection';
import VideoBannerSection from './sections/VideoBannerSection';
import FeaturedCollectionSection from './sections/FeaturedCollectionSection';
import ImageWithTextSection from './sections/ImageWithTextSection';
import ProductGridSection from './sections/ProductGridSection';
import CollectionListSection from './sections/CollectionListSection';
import LogoListSection from './sections/LogoListSection';
import TestimonialsSection from './sections/TestimonialsSection';
import NewsletterSection from './sections/NewsletterSection';
import RichTextSection from './sections/RichTextSection';
import PromotionalBannerSection from './sections/PromotionalBannerSection';
import FaqAccordionSection from './sections/FaqAccordionSection';
import HorizontalCarouselSection from './sections/HorizontalCarouselSection';
import CustomLiquidSection from './sections/CustomLiquidSection';
import CustomHtmlSection from './sections/CustomHtmlSection';
import MulticolumnSection from './sections/MulticolumnSection';
import CustomSectionRenderer from './sections/CustomSectionRenderer';
import FlexibleSectionRenderer from './builder/FlexibleSectionRenderer';

// Page-specific Sections
import ProductInformationSection from './sections/ProductInformationSection';
import RelatedProductsSection from './sections/RelatedProductsSection';
import CollectionBannerSection from './sections/CollectionBannerSection';
import CollectionGridSection from './sections/CollectionGridSection';
import CartItemsSection from './sections/CartItemsSection';
import SearchHeaderSection from './sections/SearchHeaderSection';
import SearchResultsSection from './sections/SearchResultsSection';

interface DynamicSectionRendererProps {
  section: ThemeSectionInstance;
  cardStyle?: any;
  product?: any;
  collection?: any;
  query?: string;
  previewMode?: boolean;
  isActive?: boolean;
  activeBlockId?: string | null;
}

export default function DynamicSectionRenderer({
  section,
  cardStyle,
  product,
  collection,
  query,
  previewMode = false,
  isActive = false,
  activeBlockId = null,
}: DynamicSectionRendererProps) {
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
          activeColumnId={activeBlockId}
        />
      );
    }
    switch (section.sectionType) {
      // Banners & Hero
      case 'hero-slider':
        return <HeroSliderSection settings={section.settings} blocks={section.blocks as any} />;

      case 'hero-banner':
        return <HeroBannerSection settings={section.settings} />;

      case 'video-banner':
        return <VideoBannerSection settings={section.settings} />;

      case 'promotional-banner':
        return <PromotionalBannerSection settings={section.settings} />;

      // Products & Collections
      case 'featured-collection':
        return <FeaturedCollectionSection settings={section.settings} cardStyle={cardStyle} />;

      case 'product-grid':
        return <ProductGridSection settings={section.settings} cardStyle={cardStyle} />;

      case 'collection-list':
        return <CollectionListSection settings={section.settings} blocks={section.blocks as any} />;

      // Product Page
      case 'product-information':
        return (
          <ProductInformationSection
            settings={section.settings}
            blocks={section.blocks as any}
            product={product}
          />
        );

      case 'related-products':
        return (
          <RelatedProductsSection
            settings={section.settings}
            cardStyle={cardStyle}
            currentProductId={product?.id}
          />
        );

      // Collection Page
      case 'collection-banner':
        return <CollectionBannerSection settings={section.settings} collection={collection} />;

      case 'collection-grid':
        return (
          <CollectionGridSection
            settings={section.settings}
            cardStyle={cardStyle}
            collectionHandle={collection?.handle}
          />
        );

      // Cart Page
      case 'cart-items':
        return <CartItemsSection settings={section.settings} />;

      // Search Page
      case 'search-header':
        return <SearchHeaderSection settings={section.settings} query={query} />;

      case 'search-results':
        return <SearchResultsSection settings={section.settings} cardStyle={cardStyle} query={query} />;

      // Text & Media
      case 'image-with-text':
        return <ImageWithTextSection settings={section.settings} />;

      case 'rich-text':
        return <RichTextSection settings={section.settings} />;

      case 'faq-accordion':
        return <FaqAccordionSection settings={section.settings} blocks={section.blocks as any} />;

      case 'horizontal-carousel':
        return <HorizontalCarouselSection settings={section.settings} blocks={section.blocks as any} />;

      // Social & Trust
      case 'testimonials':
        return <TestimonialsSection settings={section.settings} blocks={section.blocks as any} />;

      case 'logo-list':
        return <LogoListSection settings={section.settings} blocks={section.blocks as any} />;

      case 'newsletter':
        return <NewsletterSection settings={section.settings} />;

      // Custom & HTML
      case 'custom-html':
      case 'custom-liquid':
        return <CustomHtmlSection settings={section.settings} />;

      case 'multicolumn':
        return <MulticolumnSection settings={section.settings} blocks={section.blocks as any} />;

      case 'custom-section':
      default:
        // Handles user-created dynamic custom sections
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
      className={`relative group ${
        previewMode
          ? 'hover:outline-2 hover:outline-dashed hover:outline-emerald-500 hover:outline-offset-2 transition-all cursor-pointer'
          : ''
      } ${
        isActive && previewMode
          ? 'ring-2 ring-emerald-500 ring-offset-2 shadow-sm'
          : ''
      }`}
    >
      {isActive && previewMode && (
        <div className="absolute top-2 left-2 z-30 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm pointer-events-none uppercase tracking-wider flex items-center gap-1">
          <span>Editing Section</span>
        </div>
      )}
      {renderSectionContent()}
    </div>
  );
}
