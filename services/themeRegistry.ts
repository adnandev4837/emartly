import { SectionDefinition } from '@/types/theme';

export const SECTION_REGISTRY: Record<string, SectionDefinition> = {
  // -------------------------------------------------------------
  // HEADER & ANNOUNCEMENTS
  // -------------------------------------------------------------
  'announcement-bar': {
    type: 'announcement-bar',
    name: 'Announcement Bar',
    category: 'Header',
    isFixed: true,
    description: 'Notice bar displayed at the very top of the page.',
    icon: 'Megaphone',
    settings: [
      { id: 'text', type: 'text', label: 'Announcement Text', default: 'Free express worldwide shipping on orders over $100! 🚚' },
      { id: 'link', type: 'url', label: 'Link URL', default: '/collections/all' },
      { id: 'bgColor', type: 'color', label: 'Background Color', default: '#0F172A' },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#FFFFFF' },
      {
        id: 'alignment',
        type: 'select',
        label: 'Alignment',
        default: 'center',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
    ],
    defaultSettings: {
      text: 'Free express worldwide shipping on orders over $100! 🚚',
      link: '/collections/all',
      bgColor: '#0F172A',
      textColor: '#FFFFFF',
      alignment: 'center',
    },
  },

  'header': {
    type: 'header',
    name: 'Store Header',
    category: 'Header',
    isFixed: true,
    description: 'Main storefront navigation header with logo, search, account, and cart.',
    icon: 'Menu',
    settings: [
      { id: 'sticky', type: 'checkbox', label: 'Sticky Header', default: true },
      { id: 'transparent', type: 'checkbox', label: 'Transparent on Hero', default: false },
      { id: 'logoWidth', type: 'range', label: 'Logo Width (px)', default: 130, min: 80, max: 260, step: 10, unit: 'px' },
      { id: 'showSearch', type: 'checkbox', label: 'Show Search Icon', default: true },
      { id: 'showAccount', type: 'checkbox', label: 'Show Account Icon', default: true },
      { id: 'showCart', type: 'checkbox', label: 'Show Cart Icon', default: true },
    ],
    defaultSettings: {
      sticky: true,
      transparent: false,
      logoWidth: 130,
      showSearch: true,
      showAccount: true,
      showCart: true,
    },
  },

  // -------------------------------------------------------------
  // HERO & BANNERS
  // -------------------------------------------------------------
  'hero-slider': {
    type: 'hero-slider',
    name: 'Hero Slider',
    category: 'Hero & Banners',
    description: 'Dynamic banner slider with multi-slide imagery, call-to-actions, and animations.',
    icon: 'Sliders',
    settings: [
      {
        id: 'sliderHeight',
        type: 'select',
        label: 'Slider Height',
        default: 'h-[620px]',
        options: [
          { label: 'Medium (500px)', value: 'h-[500px]' },
          { label: 'Large (620px)', value: 'h-[620px]' },
          { label: 'Full Screen', value: 'h-[85vh]' },
        ],
      },
      { id: 'autoplay', type: 'checkbox', label: 'Auto-rotate slides', default: true },
      { id: 'showArrows', type: 'checkbox', label: 'Show navigation arrows', default: true },
      { id: 'showDots', type: 'checkbox', label: 'Show pagination indicators', default: true },
    ],
    blocks: {
      type: 'slide',
      name: 'Slide',
      max: 6,
      settings: [
        { id: 'heading', type: 'text', label: 'Heading', default: 'Modern Editorial Living', dynamicSource: true },
        { id: 'subheading', type: 'text', label: 'Subheading', default: 'Spring 2026 Collection' },
        { id: 'description', type: 'textarea', label: 'Description', default: 'Timeless ceramics and architectural objects.' },
        { id: 'image', type: 'image', label: 'Background Image', default: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=85' },
        { id: 'buttonText', type: 'text', label: 'Primary Button Label', default: 'Shop Now' },
        { id: 'buttonUrl', type: 'url', label: 'Primary Button Link', default: '/collections/all' },
        { id: 'secondaryButtonText', type: 'text', label: 'Secondary Button Label', default: 'Explore Craft' },
        { id: 'secondaryButtonUrl', type: 'url', label: 'Secondary Button Link', default: '/pages/about-us' },
        {
          id: 'textAlign',
          type: 'select',
          label: 'Text Alignment',
          default: 'left',
          options: [
            { label: 'Left', value: 'left' },
            { label: 'Center', value: 'center' },
            { label: 'Right', value: 'right' },
          ],
        },
        { id: 'overlayOpacity', type: 'range', label: 'Overlay Darkening (%)', default: 40, min: 0, max: 90, step: 5, unit: '%' },
      ],
    },
    defaultSettings: {
      sliderHeight: 'h-[620px]',
      autoplay: true,
      showArrows: true,
      showDots: true,
    },
    defaultBlocks: [
      {
        id: 'slide-1',
        type: 'slide',
        heading: 'Objects of Calm and Architectural Precision',
        subheading: 'Spring Collection 2026',
        description: 'Refined ceramics, precision timepieces, and tactile acoustics crafted for mindful living.',
        buttonText: 'Discover Bestsellers',
        buttonUrl: '/collections/bestsellers',
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=85',
        textAlign: 'left',
        overlayOpacity: 40,
        blocks: [
          {
            id: 'block-subheading-1',
            type: 'subheading',
            text: 'Spring Collection 2026',
            uppercase: true,
            textColor: '#FFFFFF',
            marginBottom: 8,
          },
          {
            id: 'block-heading-1',
            type: 'heading',
            text: 'Objects of Calm and Architectural Precision',
            level: 'h1',
            fontSize: 'text-3xl sm:text-5xl lg:text-6xl',
            fontFamily: 'serif',
            textColor: '#FFFFFF',
            marginBottom: 16,
          },
          {
            id: 'block-text-1',
            type: 'text',
            text: 'Refined ceramics, precision timepieces, and tactile acoustics crafted for mindful living.',
            textColor: '#E5E7EB',
            fontSize: 'text-sm sm:text-base',
            marginBottom: 24,
          },
          {
            id: 'block-btn-1',
            type: 'button',
            text: 'Discover Bestsellers',
            linkUrl: '/collections/bestsellers',
            style: 'primary',
            bgColor: '#FFFFFF',
            textColor: '#111827',
            borderRadius: '9999px',
          },
        ],
      },
    ],
  },

  'hero-banner': {
    type: 'hero-banner',
    name: 'Hero Banner',
    category: 'Hero & Banners',
    description: 'High-impact static hero section with bold headline and background image.',
    icon: 'Maximize',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Elegance Through Reduction', dynamicSource: true },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'New Architecture Collection' },
      { id: 'description', type: 'textarea', label: 'Description', default: 'Functional pieces designed for understated beauty and longevity.' },
      { id: 'image', type: 'image', label: 'Hero Image', default: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1920&q=80' },
      { id: 'buttonText', type: 'text', label: 'Primary Button Text', default: 'Shop Now' },
      { id: 'buttonUrl', type: 'url', label: 'Primary Button URL', default: '/collections/all' },
      { id: 'secondaryButtonText', type: 'text', label: 'Secondary Button Text', default: 'Learn More' },
      { id: 'secondaryButtonUrl', type: 'url', label: 'Secondary Button URL', default: '/pages/about-us' },
      {
        id: 'height',
        type: 'select',
        label: 'Section Height',
        default: 'large',
        options: [
          { label: 'Medium (450px)', value: 'medium' },
          { label: 'Large (600px)', value: 'large' },
          { label: 'Full Screen', value: 'full' },
        ],
      },
      {
        id: 'alignment',
        type: 'select',
        label: 'Content Alignment',
        default: 'center',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
      { id: 'overlayOpacity', type: 'range', label: 'Dark Overlay (%)', default: 35, min: 0, max: 90, step: 5, unit: '%' },
    ],
    defaultSettings: {
      heading: 'Elegance Through Reduction',
      subheading: 'New Architecture Collection',
      description: 'Functional pieces designed for understated beauty and longevity.',
      image: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1920&q=80',
      buttonText: 'Shop Now',
      buttonUrl: '/collections/all',
      secondaryButtonText: 'Learn More',
      secondaryButtonUrl: '/pages/about-us',
      height: 'large',
      alignment: 'center',
      overlayOpacity: 35,
    },
  },

  'promotional-banner': {
    type: 'promotional-banner',
    name: 'Promotional Banner',
    category: 'Hero & Banners',
    description: 'High-impact full-width callout for flash sales or seasonal alerts.',
    icon: 'Sparkles',
    settings: [
      { id: 'badge', type: 'text', label: 'Badge Text', default: 'LIMITED EDITION' },
      { id: 'heading', type: 'text', label: 'Heading', default: 'Spring Private Sale' },
      { id: 'description', type: 'textarea', label: 'Description', default: 'Enjoy up to 25% off selected studio objects using code SPRING25 at checkout.' },
      { id: 'buttonText', type: 'text', label: 'Button Label', default: 'Shop the Sale' },
      { id: 'buttonUrl', type: 'url', label: 'Button Link', default: '/collections/all' },
      { id: 'bgColor', type: 'color', label: 'Background Color', default: '#0F172A' },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#FFFFFF' },
    ],
    defaultSettings: {
      badge: 'LIMITED EDITION',
      heading: 'Spring Private Sale',
      description: 'Enjoy up to 25% off selected studio objects using code SPRING25 at checkout.',
      buttonText: 'Shop the Sale',
      buttonUrl: '/collections/all',
      bgColor: '#0F172A',
      textColor: '#FFFFFF',
    },
  },

  'video-banner': {
    type: 'video-banner',
    name: 'Video Banner',
    category: 'Hero & Banners',
    description: 'Atmospheric video background with overlay copy and action buttons.',
    icon: 'Video',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Artisanal Craftsmanship' },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Behind the Scenes' },
      { id: 'videoUrl', type: 'url', label: 'Video MP4 or YouTube URL', default: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-potter-shaping-clay-on-a-wheel-41484-large.mp4' },
      { id: 'posterImage', type: 'image', label: 'Fallback Poster Image', default: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1920&q=80' },
      { id: 'buttonText', type: 'text', label: 'Button Text', default: 'Explore Studio' },
      { id: 'buttonUrl', type: 'url', label: 'Button Link', default: '/pages/about-us' },
      { id: 'autoplay', type: 'checkbox', label: 'Autoplay Video (Muted)', default: true },
      { id: 'loop', type: 'checkbox', label: 'Loop Video', default: true },
    ],
    defaultSettings: {
      heading: 'Artisanal Craftsmanship',
      subheading: 'Behind the Scenes',
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-potter-shaping-clay-on-a-wheel-41484-large.mp4',
      posterImage: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1920&q=80',
      buttonText: 'Explore Studio',
      buttonUrl: '/pages/about-us',
      autoplay: true,
      loop: true,
    },
  },

  // -------------------------------------------------------------
  // PRODUCTS & COLLECTIONS
  // -------------------------------------------------------------
  'featured-collection': {
    type: 'featured-collection',
    name: 'Featured Collection',
    category: 'Products & Collections',
    description: 'Showcase curated products from a specific collection.',
    icon: 'Grid',
    settings: [
      { id: 'heading', type: 'text', label: 'Section Heading', default: 'Curated Highlights', dynamicSource: true },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Award-winning industrial design' },
      { id: 'collectionHandle', type: 'collection_select', label: 'Select Collection', default: 'bestsellers' },
      { id: 'productsToShow', type: 'range', label: 'Products to show', default: 4, min: 2, max: 12, step: 1 },
      {
        id: 'columnsDesktop',
        type: 'select',
        label: 'Desktop Columns',
        default: 4,
        options: [
          { label: '2 Columns', value: '2' },
          { label: '3 Columns', value: '3' },
          { label: '4 Columns', value: '4' },
        ],
      },
      { id: 'showViewAll', type: 'checkbox', label: 'Show "View All" Button', default: true },
    ],
    defaultSettings: {
      heading: 'Curated Highlights',
      subheading: 'Award-winning industrial design',
      collectionHandle: 'bestsellers',
      productsToShow: 4,
      columnsDesktop: 4,
      showViewAll: true,
    },
  },

  'product-grid': {
    type: 'product-grid',
    name: 'Product Grid',
    category: 'Products & Collections',
    description: 'Comprehensive grid display of your catalog with quick view and filters.',
    icon: 'LayoutGrid',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Complete Studio Catalog' },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Explore our latest releases and studio editions' },
      { id: 'collectionHandle', type: 'collection_select', label: 'Select Collection', default: 'all' },
      { id: 'productsToShow', type: 'range', label: 'Number of products', default: 8, min: 4, max: 24, step: 2 },
      {
        id: 'columnsDesktop',
        type: 'select',
        label: 'Columns on Desktop',
        default: 4,
        options: [
          { label: '3 Columns', value: '3' },
          { label: '4 Columns', value: '4' },
        ],
      },
    ],
    defaultSettings: {
      heading: 'Complete Studio Catalog',
      subheading: 'Explore our latest releases and studio editions',
      collectionHandle: 'all',
      productsToShow: 8,
      columnsDesktop: 4,
    },
  },

  'collection-list': {
    type: 'collection-list',
    name: 'Collection List',
    category: 'Products & Collections',
    description: 'Display visual category cards linking to collections.',
    icon: 'Layers',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Browse by Collection' },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Categories' },
    ],
    blocks: {
      type: 'collection_item',
      name: 'Collection Card',
      max: 8,
      settings: [
        { id: 'title', type: 'text', label: 'Custom Title', default: 'Timepieces', dynamicSource: true },
        { id: 'collectionHandle', type: 'collection_select', label: 'Select Collection', default: 'all' },
        { id: 'image', type: 'image', label: 'Featured Image', default: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80' },
      ],
    },
    defaultSettings: {
      heading: 'Browse by Collection',
      subheading: 'Categories',
    },
    defaultBlocks: [
      { id: 'col-1', title: 'Timepieces & Horology', collectionHandle: 'all', image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80' },
      { id: 'col-2', title: 'Tactile Ceramics', collectionHandle: 'all', image: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80' },
      { id: 'col-3', title: 'Acoustic Audio', collectionHandle: 'all', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80' },
    ],
  },

  // -------------------------------------------------------------
  // PRODUCT PAGE SECTIONS
  // -------------------------------------------------------------
  'product-information': {
    type: 'product-information',
    name: 'Product Information',
    category: 'Products & Collections',
    description: 'Core product details, price, variant picker, and purchase actions.',
    icon: 'ShoppingBag',
    settings: [
      { id: 'showBreadcrumbs', type: 'checkbox', label: 'Show Breadcrumbs', default: true },
      { id: 'showVendor', type: 'checkbox', label: 'Show Vendor / Brand', default: true },
      { id: 'showRating', type: 'checkbox', label: 'Show Star Ratings', default: true },
      { id: 'showSku', type: 'checkbox', label: 'Show SKU', default: true },
      { id: 'enableStickyBuy', type: 'checkbox', label: 'Sticky Buy Button on Mobile', default: true },
    ],
    blocks: {
      type: 'product_block',
      name: 'Information Block',
      max: 12,
      settings: [
        {
          id: 'blockType',
          type: 'select',
          label: 'Block Type',
          default: 'title',
          options: [
            { label: 'Product Title', value: 'title' },
            { label: 'Price & Badges', value: 'price' },
            { label: 'Variant Picker', value: 'variants' },
            { label: 'Quantity & Buy Buttons', value: 'buy_buttons' },
            { label: 'Product Description', value: 'description' },
            { label: 'Collapsible Tab', value: 'collapsible_tab' },
            { label: 'Custom Metafield', value: 'custom_metafield' },
            { label: 'Share & Trust Badges', value: 'trust_badges' },
          ],
        },
        { id: 'metafieldKey', type: 'text', label: 'Metafield Key (leave blank for all)', default: '' },
        {
          id: 'metafieldDisplay',
          type: 'select',
          label: 'Metafield Display Style',
          default: 'inline',
          options: [
            { label: 'Inline Detail', value: 'inline' },
            { label: 'Collapsible Tab', value: 'collapsible' },
            { label: 'Highlight Badge', value: 'badge' },
          ],
        },
        { id: 'customText', type: 'text', label: 'Tab Heading or Custom Note', default: 'Shipping & Delivery' },
        { id: 'content', type: 'textarea', label: 'Tab Content', default: 'Complimentary shipping on orders over $100. Dispatched within 24 hours.' },
      ],
    },
    defaultSettings: {
      showBreadcrumbs: true,
      showVendor: true,
      showRating: true,
      showSku: true,
      enableStickyBuy: true,
    },
    defaultBlocks: [
      { id: 'pb-1', blockType: 'title' },
      { id: 'pb-2', blockType: 'price' },
      { id: 'pb-3', blockType: 'variants' },
      { id: 'pb-4', blockType: 'buy_buttons' },
      { id: 'pb-5', blockType: 'description' },
      { id: 'pb-6', blockType: 'collapsible_tab', customText: 'Material & Craft', content: 'Crafted from aircraft-grade aluminum, high-density matte ceramic, and anti-reflective sapphire crystal.' },
      { id: 'pb-7', blockType: 'collapsible_tab', customText: 'Shipping & Returns', content: 'Worldwide carbon-neutral courier delivery. 30-day effortless returns policy.' },
    ],
  },

  'product-gallery': {
    type: 'product-gallery',
    name: 'Product Media Gallery',
    category: 'Products & Collections',
    description: 'Showcase high-resolution product photography with thumbnails and zoom.',
    icon: 'Image',
    settings: [
      {
        id: 'layout',
        type: 'select',
        label: 'Gallery Layout',
        default: 'stacked',
        options: [
          { label: 'Stacked Images', value: 'stacked' },
          { label: 'Carousel with Thumbnails', value: 'carousel' },
          { label: '2-Column Grid', value: 'grid' },
        ],
      },
      { id: 'enableZoom', type: 'checkbox', label: 'Enable Image Zoom', default: true },
      { id: 'imageRatio', type: 'select', label: 'Image Aspect Ratio', default: 'square', options: [
        { label: 'Square (1:1)', value: 'square' },
        { label: 'Portrait (3:4)', value: 'portrait' },
      ]},
    ],
    defaultSettings: {
      layout: 'stacked',
      enableZoom: true,
      imageRatio: 'square',
    },
  },

  'related-products': {
    type: 'related-products',
    name: 'Related Products',
    category: 'Products & Collections',
    description: 'Dynamic recommendations based on vendor and category.',
    icon: 'Shuffle',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'You May Also Appreciate' },
      { id: 'productsToShow', type: 'range', label: 'Number of Recommendations', default: 4, min: 2, max: 8, step: 1 },
      { id: 'columnsDesktop', type: 'select', label: 'Columns Desktop', default: 4, options: [
        { label: '3 Columns', value: '3' },
        { label: '4 Columns', value: '4' },
      ]},
    ],
    defaultSettings: {
      heading: 'You May Also Appreciate',
      productsToShow: 4,
      columnsDesktop: 4,
    },
  },

  'frequently-bought-together': {
    type: 'frequently-bought-together',
    name: 'Frequently Bought Together',
    category: 'Products & Collections',
    description: 'Bundle promotion section that encourages adding complementary products to cart.',
    icon: 'Package',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Frequently Paired Together' },
      { id: 'discountPercentage', type: 'range', label: 'Bundle Discount (%)', default: 10, min: 0, max: 30, step: 5, unit: '%' },
      { id: 'buttonText', type: 'text', label: 'Bundle Button Label', default: 'Add Bundle to Cart' },
    ],
    defaultSettings: {
      heading: 'Frequently Paired Together',
      discountPercentage: 10,
      buttonText: 'Add Bundle to Cart',
    },
  },

  // -------------------------------------------------------------
  // COLLECTION PAGE SECTIONS
  // -------------------------------------------------------------
  'collection-banner': {
    type: 'collection-banner',
    name: 'Collection Banner',
    category: 'Products & Collections',
    description: 'Title, description, and optional hero image for collection pages.',
    icon: 'Layers',
    settings: [
      { id: 'showDescription', type: 'checkbox', label: 'Show Collection Description', default: true },
      { id: 'showImage', type: 'checkbox', label: 'Show Collection Header Image', default: true },
      { id: 'overlayOpacity', type: 'range', label: 'Image Darkening (%)', default: 20, min: 0, max: 80, step: 5, unit: '%' },
      { id: 'textAlignment', type: 'select', label: 'Alignment', default: 'center', options: [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
      ]},
    ],
    defaultSettings: {
      showDescription: true,
      showImage: true,
      overlayOpacity: 20,
      textAlignment: 'center',
    },
  },

  'collection-grid': {
    type: 'collection-grid',
    name: 'Collection Product Grid',
    category: 'Products & Collections',
    description: 'Main product grid with sidebar filters, sorting dropdown, and pagination.',
    icon: 'LayoutGrid',
    settings: [
      { id: 'enableFiltering', type: 'checkbox', label: 'Enable Faceted Filters', default: true },
      { id: 'enableSorting', type: 'checkbox', label: 'Enable Sort By', default: true },
      { id: 'productsPerPage', type: 'range', label: 'Products per page', default: 12, min: 4, max: 36, step: 4 },
      { id: 'columnsDesktop', type: 'select', label: 'Desktop Columns', default: 3, options: [
        { label: '3 Columns', value: '3' },
        { label: '4 Columns', value: '4' },
      ]},
    ],
    defaultSettings: {
      enableFiltering: true,
      enableSorting: true,
      productsPerPage: 12,
      columnsDesktop: 3,
    },
  },

  // -------------------------------------------------------------
  // CART PAGE SECTIONS
  // -------------------------------------------------------------
  'cart-items': {
    type: 'cart-items',
    name: 'Cart Line Items & Summary',
    category: 'Products & Collections',
    description: 'Interactive shopping cart table with order notes, discount code box, and checkout CTA.',
    icon: 'ShoppingCart',
    settings: [
      { id: 'showOrderNotes', type: 'checkbox', label: 'Enable Order Notes Field', default: true },
      { id: 'showDiscountField', type: 'checkbox', label: 'Show Discount Input', default: true },
      { id: 'showShippingEstimator', type: 'checkbox', label: 'Show Shipping Notice', default: true },
      { id: 'emptyCartButtonText', type: 'text', label: 'Continue Shopping Button Text', default: 'Explore Collections' },
      { id: 'emptyCartButtonUrl', type: 'url', label: 'Continue Shopping URL', default: '/collections/all' },
    ],
    defaultSettings: {
      showOrderNotes: true,
      showDiscountField: true,
      showShippingEstimator: true,
      emptyCartButtonText: 'Explore Collections',
      emptyCartButtonUrl: '/collections/all',
    },
  },

  'cart-recommendations': {
    type: 'cart-recommendations',
    name: 'Cart Upsell Recommendations',
    category: 'Products & Collections',
    description: 'Display quick-add add-on products inside the cart page.',
    icon: 'PlusCircle',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Pairs Harmoniously With Your Selection' },
      { id: 'productsToShow', type: 'range', label: 'Recommendations Count', default: 3, min: 1, max: 6, step: 1 },
    ],
    defaultSettings: {
      heading: 'Pairs Harmoniously With Your Selection',
      productsToShow: 3,
    },
  },

  // -------------------------------------------------------------
  // SEARCH PAGE SECTIONS
  // -------------------------------------------------------------
  'search-header': {
    type: 'search-header',
    name: 'Search Header & Bar',
    category: 'Page Content',
    description: 'Live interactive search bar and results summary.',
    icon: 'Search',
    settings: [
      { id: 'heading', type: 'text', label: 'Search Heading', default: 'Search Studio Catalog' },
      { id: 'placeholder', type: 'text', label: 'Input Placeholder', default: 'Search by keyword, material, or object...' },
      { id: 'showPopularTags', type: 'checkbox', label: 'Show Popular Search Suggestions', default: true },
    ],
    defaultSettings: {
      heading: 'Search Studio Catalog',
      placeholder: 'Search by keyword, material, or object...',
      showPopularTags: true,
    },
  },

  'search-results': {
    type: 'search-results',
    name: 'Search Results Grid',
    category: 'Page Content',
    description: 'Product results grid matching search query.',
    icon: 'LayoutGrid',
    settings: [
      { id: 'columnsDesktop', type: 'select', label: 'Columns', default: 4, options: [
        { label: '3 Columns', value: '3' },
        { label: '4 Columns', value: '4' },
      ]},
    ],
    defaultSettings: {
      columnsDesktop: 4,
    },
  },

  // -------------------------------------------------------------
  // TEXT & MEDIA
  // -------------------------------------------------------------
  'image-with-text': {
    type: 'image-with-text',
    name: 'Image with Text',
    category: 'Text & Media',
    description: 'Editorial storytelling section pairing photography with compelling copy.',
    icon: 'Image',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Handcrafted With Patient Intention', dynamicSource: true },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Artisan Heritage' },
      {
        id: 'text',
        type: 'textarea',
        label: 'Body Text',
        default: 'Every object in our collection undergoes dozens of iterative prototypes before a single piece is approved. We reject the ephemeral speed of disposable trends in pursuit of timeless materiality that endures.',
      },
      { id: 'buttonText', type: 'text', label: 'Button Label', default: 'Read Our Story' },
      { id: 'buttonUrl', type: 'url', label: 'Button Link', default: '/pages/about-us' },
      { id: 'image', type: 'image', label: 'Image', default: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80' },
      {
        id: 'imagePosition',
        type: 'select',
        label: 'Image Placement',
        default: 'right',
        options: [
          { label: 'Image on Left', value: 'left' },
          { label: 'Image on Right', value: 'right' },
        ],
      },
    ],
    defaultSettings: {
      heading: 'Handcrafted With Patient Intention',
      subheading: 'Artisan Heritage',
      text: 'Every object in our collection undergoes dozens of iterative prototypes before a single piece is approved. We reject the ephemeral speed of disposable trends in pursuit of timeless materiality that endures.',
      buttonText: 'Read Our Story',
      buttonUrl: '/pages/about-us',
      image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
      imagePosition: 'right',
    },
  },

  'rich-text': {
    type: 'rich-text',
    name: 'Rich Text',
    category: 'Text & Media',
    description: 'Centered text announcement or brand manifesto.',
    icon: 'FileText',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Designed to Outlast Trends', dynamicSource: true },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Manifesto' },
      {
        id: 'text',
        type: 'textarea',
        label: 'Content',
        default: 'We believe good design is as little design as possible. Stripping away ornamentation reveals pure structural truth.',
      },
      { id: 'buttonText', type: 'text', label: 'Button Label', default: 'Learn More' },
      { id: 'buttonUrl', type: 'url', label: 'Button Link', default: '/pages/about-us' },
      {
        id: 'alignment',
        type: 'select',
        label: 'Alignment',
        default: 'center',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
        ],
      },
    ],
    defaultSettings: {
      heading: 'Designed to Outlast Trends',
      subheading: 'Manifesto',
      text: 'We believe good design is as little design as possible. Stripping away ornamentation reveals pure structural truth.',
      buttonText: 'Learn More',
      buttonUrl: '/pages/about-us',
      alignment: 'center',
    },
  },

  'faq-accordion': {
    type: 'faq-accordion',
    name: 'FAQ Accordion',
    category: 'Text & Media',
    description: 'Collapsible questions and answers for policies or product details.',
    icon: 'HelpCircle',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Frequently Asked Questions' },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Assistance' },
    ],
    blocks: {
      type: 'faq_item',
      name: 'Question & Answer',
      max: 12,
      settings: [
        { id: 'question', type: 'text', label: 'Question', default: 'What materials are used?' },
        { id: 'answer', type: 'textarea', label: 'Answer', default: 'We exclusively source sustainable raw minerals, solid architectural alloys, and food-safe stoneware glazes.' },
      ],
    },
    defaultSettings: {
      heading: 'Frequently Asked Questions',
      subheading: 'Assistance',
    },
    defaultBlocks: [
      { id: 'faq-1', question: 'How long does standard delivery take?', answer: 'Domestic orders arrive within 2-4 business days. International courier delivery typically takes 4-7 business days.' },
      { id: 'faq-2', question: 'What is your warranty and guarantee?', answer: 'All timepieces and audio objects include a comprehensive 2-year warranty against any manufacturing defects.' },
      { id: 'faq-3', question: 'Can I request bespoke engravings or customization?', answer: 'Yes, select limited edition pieces support laser-engraved monograms upon request during checkout.' },
    ],
  },

  'horizontal-carousel': {
    type: 'horizontal-carousel',
    name: 'Horizontal Carousel',
    category: 'Text & Media',
    description: 'Smooth horizontal scrolling carousel with support for custom items, products, or collections.',
    icon: 'Layers',
    settings: [
      // Content Source: Collections, Products, or Custom Items
      {
        id: 'sourceType',
        type: 'select',
        label: 'Content Source',
        default: 'custom',
        options: [
          { label: 'Custom Items (Manual Cards)', value: 'custom' },
          { label: 'Products', value: 'products' },
          { label: 'Collections', value: 'collections' },
        ],
      },
      {
        id: 'collectionHandle',
        type: 'select',
        label: 'Select Collection (for Products)',
        default: 'all',
        options: [
          { label: 'All Products', value: 'all' },
          { label: 'Bestsellers', value: 'bestsellers' },
          { label: 'New Arrivals', value: 'new-arrivals' },
        ],
      },
      {
        id: 'itemsLimit',
        type: 'range',
        label: 'Number of Items (Products/Collections)',
        default: 8,
        min: 3,
        max: 20,
        step: 1,
      },
      {
        id: 'showPrice',
        type: 'checkbox',
        label: 'Show Product Price',
        default: true,
      },
      { id: 'heading', type: 'text', label: 'Section Heading', default: 'Curated Highlights', dynamicSource: true },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Explore Collections' },
      { id: 'description', type: 'textarea', label: 'Section Description', default: 'Swipe or navigate through our seasonal design editions.' },

      // Spacing & Layout
      {
        id: 'paddingY',
        type: 'select',
        label: 'Vertical Padding',
        default: 'py-16',
        options: [
          { label: 'Compact (32px)', value: 'py-8' },
          { label: 'Medium (48px)', value: 'py-12' },
          { label: 'Standard (64px)', value: 'py-16' },
          { label: 'Spacious (96px)', value: 'py-24' },
        ],
      },
      {
        id: 'gap',
        type: 'select',
        label: 'Item Spacing (Gap)',
        default: 'gap-6',
        options: [
          { label: 'Compact (16px)', value: 'gap-4' },
          { label: 'Standard (24px)', value: 'gap-6' },
          { label: 'Spacious (32px)', value: 'gap-8' },
          { label: 'Extra Spacious (48px)', value: 'gap-12' },
        ],
      },
      {
        id: 'cardWidth',
        type: 'select',
        label: 'Card Width',
        default: 'w-[320px]',
        options: [
          { label: 'Narrow (260px)', value: 'w-[260px]' },
          { label: 'Standard (320px)', value: 'w-[320px]' },
          { label: 'Medium (380px)', value: 'w-[380px]' },
          { label: 'Wide (440px)', value: 'w-[440px]' },
        ],
      },

      // Image Size & Height
      {
        id: 'imageHeight',
        type: 'select',
        label: 'Image Height',
        default: 'h-64',
        options: [
          { label: 'Compact (192px)', value: 'h-48' },
          { label: 'Standard (256px)', value: 'h-64' },
          { label: 'Tall (320px)', value: 'h-80' },
          { label: 'Extra Tall (384px)', value: 'h-96' },
        ],
      },
      {
        id: 'aspectRatio',
        type: 'select',
        label: 'Image Aspect Ratio',
        default: 'aspect-4/3',
        options: [
          { label: 'Square (1:1)', value: 'aspect-square' },
          { label: 'Portrait (3:4)', value: 'aspect-3/4' },
          { label: 'Classic (4:3)', value: 'aspect-4/3' },
          { label: 'Widescreen (16:9)', value: 'aspect-video' },
        ],
      },

      // Styling & Background
      {
        id: 'borderRadius',
        type: 'select',
        label: 'Card Border Radius',
        default: 'rounded-2xl',
        options: [
          { label: 'Square (0px)', value: 'rounded-none' },
          { label: 'Slight (8px)', value: 'rounded-lg' },
          { label: 'Medium (16px)', value: 'rounded-2xl' },
          { label: 'Pill / Curved (24px)', value: 'rounded-3xl' },
        ],
      },
      {
        id: 'contentAlignment',
        type: 'select',
        label: 'Card Content Alignment',
        default: 'left',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
      { id: 'bgColor', type: 'color', label: 'Section Background Color', default: '#FFFFFF' },
      { id: 'cardBgColor', type: 'color', label: 'Card Background Color', default: '#F9FAFB' },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#111827' },

      // Navigation Options
      { id: 'showArrows', type: 'checkbox', label: 'Show Navigation Arrows', default: true },
      { id: 'showScrollbar', type: 'checkbox', label: 'Show Scroll Indicator', default: false },
    ],
    blocks: {
      type: 'carousel_item',
      name: 'Carousel Item',
      max: 16,
      settings: [
        {
          id: 'image',
          type: 'image',
          label: 'Card Image',
          default: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
        },
        { id: 'heading', type: 'text', label: 'Item Heading', default: 'Architectural Ceramics', dynamicSource: true },
        { id: 'description', type: 'textarea', label: 'Item Description', default: 'Refined handcrafted vessels engineered from raw mountain stoneware glazes.' },
        { id: 'buttonText', type: 'text', label: 'Button Text', default: 'Explore Objects' },
        { id: 'buttonLink', type: 'url', label: 'Button Link', default: '/collections/all' },
      ],
    },
    defaultSettings: {
      sourceType: 'custom',
      collectionHandle: 'all',
      itemsLimit: 8,
      showPrice: true,
      heading: 'Curated Highlights',
      subheading: 'Explore Collections',
      description: 'Swipe or navigate through our seasonal design editions.',
      paddingY: 'py-16',
      gap: 'gap-6',
      cardWidth: 'w-[320px]',
      imageHeight: 'h-64',
      aspectRatio: 'aspect-4/3',
      borderRadius: 'rounded-2xl',
      contentAlignment: 'left',
      bgColor: '#FFFFFF',
      cardBgColor: '#F9FAFB',
      textColor: '#111827',
      showArrows: true,
      showScrollbar: false,
    },
    defaultBlocks: [
      {
        id: 'carousel-1',
        type: 'carousel_item',
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
        heading: 'Architectural Ceramics',
        description: 'Refined handcrafted vessels engineered from raw mountain stoneware glazes.',
        buttonText: 'Explore Objects',
        buttonLink: '/collections/all',
      },
      {
        id: 'carousel-2',
        type: 'carousel_item',
        image: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1200&q=80',
        heading: 'Precision Timepieces',
        description: 'Monochrome dials with Swiss quartz movements and brushed titanium cases.',
        buttonText: 'View Watches',
        buttonLink: '/collections/all',
      },
      {
        id: 'carousel-3',
        type: 'carousel_item',
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=80',
        heading: 'Acoustic Soundscapes',
        description: 'Tactile headphones encased in magnesium alloy and vegetable-tanned lambskin.',
        buttonText: 'Listen Now',
        buttonLink: '/collections/all',
      },
      {
        id: 'carousel-4',
        type: 'carousel_item',
        image: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=80',
        heading: 'Minimalist Lighting',
        description: 'Warm ambient illumination designed to balance stark architectural interiors.',
        buttonText: 'Discover Lamps',
        buttonLink: '/collections/all',
      },
    ],
  },

  // -------------------------------------------------------------
  // SOCIAL & TRUST
  // -------------------------------------------------------------
  'testimonials': {
    type: 'testimonials',
    name: 'Testimonials Carousel',
    category: 'Social & Trust',
    description: 'Social proof reviews and testimonials slider with star ratings and verified buyer badges.',
    icon: 'Star',
    settings: [
      { id: 'heading', type: 'text', label: 'Section Heading', default: 'Loved by Design Critics & Collectors' },
      { id: 'subheading', type: 'text', label: 'Subheading', default: 'Verified Customer Reviews' },
      { id: 'description', type: 'textarea', label: 'Description', default: 'Impressions and reviews from collectors, architects, and design enthusiasts worldwide.' },
      {
        id: 'layoutMode',
        type: 'select',
        label: 'Layout Mode',
        default: 'carousel',
        options: [
          { label: 'Interactive Carousel', value: 'carousel' },
          { label: 'Static Multi-Column Grid', value: 'grid' },
        ],
      },
      { id: 'autoplay', type: 'checkbox', label: 'Autoplay Slider', default: true },
      { id: 'autoplaySpeed', type: 'range', label: 'Autoplay Interval (sec)', default: 5, min: 2, max: 10, step: 1 },
      { id: 'slidesToShow', type: 'range', label: 'Desktop Cards Visible', default: 3, min: 1, max: 4, step: 1 },
      { id: 'showArrows', type: 'checkbox', label: 'Show Navigation Arrows', default: true },
      { id: 'showDots', type: 'checkbox', label: 'Show Pagination Dots', default: true },
      { id: 'showStars', type: 'checkbox', label: 'Show Star Ratings', default: true },
      { id: 'starColor', type: 'color', label: 'Star Color', default: '#F59E0B' },
      { id: 'showRatingSummary', type: 'checkbox', label: 'Show Rating Summary Badge', default: true },
      { id: 'summaryRating', type: 'text', label: 'Summary Rating Score', default: '4.9' },
      { id: 'summaryReviewCount', type: 'text', label: 'Summary Review Count', default: '2,840+' },
      {
        id: 'cardStyle',
        type: 'select',
        label: 'Card Style',
        default: 'card',
        options: [
          { label: 'White Card (Light Shadow)', value: 'card' },
          { label: 'Subtle Off-White', value: 'subtle' },
          { label: 'Dark Charcoal Card', value: 'dark' },
          { label: 'Glass / Blurred', value: 'glass' },
          { label: 'Border Outline Only', value: 'outline' },
          { label: 'Transparent Clean', value: 'clean' },
        ],
      },
      {
        id: 'cardBorderRadius',
        type: 'select',
        label: 'Card Corner Radius',
        default: 'rounded-2xl',
        options: [
          { label: 'Square (0px)', value: 'rounded-none' },
          { label: 'Small (8px)', value: 'rounded-lg' },
          { label: 'Medium (12px)', value: 'rounded-xl' },
          { label: 'Large (16px)', value: 'rounded-2xl' },
          { label: 'Extra Large (24px)', value: 'rounded-3xl' },
        ],
      },
      { id: 'bgColor', type: 'color', label: 'Background Color', default: '' },
      { id: 'bgImage', type: 'image', label: 'Background Image', default: '' },
      { id: 'overlayOpacity', type: 'range', label: 'Dark Overlay Opacity (%)', default: 0, min: 0, max: 90, step: 5 },
      {
        id: 'paddingY',
        type: 'select',
        label: 'Vertical Padding',
        default: 'py-20',
        options: [
          { label: 'Compact (48px)', value: 'py-12' },
          { label: 'Standard (64px)', value: 'py-16' },
          { label: 'Generous (80px)', value: 'py-20' },
          { label: 'Expansive (96px)', value: 'py-24' },
        ],
      },
      {
        id: 'sectionWidth',
        type: 'select',
        label: 'Container Width',
        default: 'page',
        options: [
          { label: 'Standard Boxed', value: 'page' },
          { label: 'Wide Screen', value: 'wide' },
          { label: 'Edge-to-Edge Full', value: 'full' },
        ],
      },
    ],
    blocks: {
      type: 'review',
      name: 'Review',
      max: 12,
      settings: [
        { id: 'name', type: 'text', label: 'Author Name', default: 'Julian Sterling' },
        { id: 'role', type: 'text', label: 'Author Title or City', default: 'Architectural Digest Contributor' },
        { id: 'title', type: 'text', label: 'Review Headline', default: 'Extraordinary Finish & Balance' },
        { id: 'quote', type: 'textarea', label: 'Quote', default: 'The ceramic watch is an absolute masterwork. The weight balance on the wrist and the matte finish rival timepieces four times the price.' },
        { id: 'rating', type: 'range', label: 'Star Rating', default: 5, min: 1, max: 5, step: 1 },
        { id: 'avatarUrl', type: 'image', label: 'Author Avatar', default: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' },
        { id: 'verified', type: 'checkbox', label: 'Verified Buyer Badge', default: true },
        { id: 'product', type: 'text', label: 'Product Purchased', default: 'Ceramic Chronograph 40mm' },
      ],
    },
    defaultSettings: {
      heading: 'Loved by Design Critics & Collectors',
      subheading: 'Verified Customer Reviews',
      description: 'Impressions and reviews from collectors, architects, and design enthusiasts worldwide.',
      layoutMode: 'carousel',
      autoplay: true,
      autoplaySpeed: 5,
      slidesToShow: 3,
      showArrows: true,
      showDots: true,
      showStars: true,
      starColor: '#F59E0B',
      showRatingSummary: true,
      summaryRating: '4.9',
      summaryReviewCount: '2,840+',
      cardStyle: 'card',
      cardBorderRadius: 'rounded-2xl',
      bgColor: '',
      paddingY: 'py-20',
      sectionWidth: 'page',
    },
    defaultBlocks: [
      {
        id: 'test-1',
        name: 'Julian Sterling',
        role: 'Architectural Digest Contributor',
        title: 'Extraordinary Finish & Balance',
        quote: 'The ceramic timepiece is an absolute masterwork. The weight balance on the wrist and the matte finish rival horological houses four times the price.',
        rating: 5,
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        verified: true,
        product: 'Ceramic Chronograph 40mm',
      },
      {
        id: 'test-2',
        name: 'Sarah Lindqvist',
        role: 'Design Director, Stockholm',
        title: 'Masterclass in Tactile Beauty',
        quote: 'Aura has mastered the elusive balance between utilitarian durability and sensual tactile beauty. Fast shipping and gorgeous unboxing presentation.',
        rating: 5,
        avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
        verified: true,
        product: 'Minimalist Tote Obsidian',
      },
      {
        id: 'test-3',
        name: 'Marcus Vance',
        role: 'Senior Horologist, London',
        title: 'Uncompromising Quality',
        quote: 'After testing watches across decades, the attention to sapphire crystal beveling and hand-finished movement components here is undeniably world-class.',
        rating: 5,
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        verified: true,
        product: 'Titanium Automatic 38mm',
      },
      {
        id: 'test-4',
        name: 'Elena Rostova',
        role: 'Curator & Architect, Milan',
        title: 'Sculptural Perfection',
        quote: 'Every contour feels intentional. It has become an essential companion for both my studio days and gallery openings. Seamless customer experience.',
        rating: 5,
        avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
        verified: true,
        product: 'Monochrome Ceramic Vessel',
      },
    ],
  },

  'logo-list': {
    type: 'logo-list',
    name: 'Logo List / Press Mentions',
    category: 'Social & Trust',
    description: 'Featured logos of press publications, partners, or retailers.',
    icon: 'Award',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Featured in Global Publications' },
    ],
    blocks: {
      type: 'logo',
      name: 'Logo Item',
      max: 8,
      settings: [
        { id: 'name', type: 'text', label: 'Publication / Brand Name', default: 'Wallpaper*' },
        { id: 'imageUrl', type: 'image', label: 'Logo Image', default: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80' },
        { id: 'link', type: 'url', label: 'Article Link', default: '#' },
      ],
    },
    defaultSettings: {
      heading: 'Featured in Global Publications',
    },
    defaultBlocks: [
      { id: 'logo-1', name: 'Vogue Living', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80' },
      { id: 'logo-2', name: 'Monocle', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80' },
      { id: 'logo-3', name: 'Dezeen', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80' },
      { id: 'logo-4', name: 'GQ Style', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80' },
    ],
  },

  'newsletter': {
    type: 'newsletter',
    name: 'Newsletter Signup',
    category: 'Social & Trust',
    description: 'High-converting email capture with promotion teaser.',
    icon: 'Mail',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Join the AURA Inner Circle' },
      {
        id: 'description',
        type: 'textarea',
        label: 'Description',
        default: 'Receive private access to archival releases, design monographs, and 15% off your inaugural order.',
      },
      { id: 'buttonText', type: 'text', label: 'Button Label', default: 'Subscribe' },
      { id: 'disclaimer', type: 'text', label: 'Disclaimer Note', default: 'We respect your inbox. Unsubscribe at any time.' },
    ],
    defaultSettings: {
      heading: 'Join the AURA Inner Circle',
      description: 'Receive private access to archival releases, design monographs, and 15% off your inaugural order.',
      buttonText: 'Subscribe',
      disclaimer: 'We respect your inbox. Unsubscribe at any time.',
    },
  },

  // -------------------------------------------------------------
  // CUSTOM & PAGE CONTENT
  // -------------------------------------------------------------
  'custom-html': {
    type: 'custom-html',
    name: 'Custom HTML',
    category: 'Custom',
    description: 'Custom HTML element with full support for CSS (<style>) and JavaScript (<script>).',
    icon: 'Code',
    settings: [
      { id: 'heading', type: 'text', label: 'Section Heading (Optional)', default: '' },
      {
        id: 'code',
        type: 'html',
        label: 'HTML, Style & Script Code',
        default: `<div class="custom-html-card p-6 rounded-2xl bg-gray-50 border border-gray-200 text-center">
  <h3 class="text-base font-semibold text-gray-900 mb-1">Custom HTML & JavaScript Block</h3>
  <p class="text-xs text-gray-500 mb-4">HTML markup, &lt;style&gt; CSS styles, and &lt;script&gt; code are fully supported.</p>
  <button id="custom-action-btn" class="px-4 py-2 bg-black text-white text-xs font-semibold rounded-lg hover:bg-gray-800 transition-colors">
    Click for Interactive Script Test
  </button>
  <div id="custom-action-msg" class="mt-3 text-xs font-semibold text-emerald-600 min-h-[1.25rem]"></div>
</div>

<style>
  .custom-html-card {
    transition: box-shadow 0.2s ease;
  }
  .custom-html-card:hover {
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
  }
</style>

<script>
  (function() {
    var btn = document.getElementById('custom-action-btn');
    var msg = document.getElementById('custom-action-msg');
    if (btn && msg) {
      btn.onclick = function() {
        msg.textContent = '✨ JavaScript executed at ' + new Date().toLocaleTimeString();
      };
    }
  })();
</script>`,
      },
      {
        id: 'containerWidth',
        type: 'select',
        label: 'Container Width',
        default: 'max-w-7xl',
        options: [
          { label: 'Full Width (100%)', value: 'w-full' },
          { label: 'Standard (1280px)', value: 'max-w-7xl' },
          { label: 'Medium (1024px)', value: 'max-w-5xl' },
          { label: 'Narrow (768px)', value: 'max-w-3xl' },
        ],
      },
      {
        id: 'paddingY',
        type: 'select',
        label: 'Vertical Padding',
        default: 'py-12',
        options: [
          { label: 'None (0px)', value: 'py-0' },
          { label: 'Compact (16px)', value: 'py-4' },
          { label: 'Standard (48px)', value: 'py-12' },
          { label: 'Spacious (80px)', value: 'py-20' },
        ],
      },
      { id: 'customCss', type: 'textarea', label: 'Additional CSS (<style>)', default: '' },
      { id: 'customJs', type: 'textarea', label: 'Additional JavaScript (<script>)', default: '' },
    ],
    defaultSettings: {
      heading: '',
      code: `<div class="custom-html-card p-6 rounded-2xl bg-gray-50 border border-gray-200 text-center">
  <h3 class="text-base font-semibold text-gray-900 mb-1">Custom HTML & JavaScript Block</h3>
  <p class="text-xs text-gray-500 mb-4">HTML markup, &lt;style&gt; CSS styles, and &lt;script&gt; code are fully supported.</p>
  <button id="custom-action-btn" class="px-4 py-2 bg-black text-white text-xs font-semibold rounded-lg hover:bg-gray-800 transition-colors">
    Click for Interactive Script Test
  </button>
  <div id="custom-action-msg" class="mt-3 text-xs font-semibold text-emerald-600 min-h-[1.25rem]"></div>
</div>

<style>
  .custom-html-card {
    transition: box-shadow 0.2s ease;
  }
  .custom-html-card:hover {
    box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
  }
</style>

<script>
  (function() {
    var btn = document.getElementById('custom-action-btn');
    var msg = document.getElementById('custom-action-msg');
    if (btn && msg) {
      btn.onclick = function() {
        msg.textContent = '✨ JavaScript executed at ' + new Date().toLocaleTimeString();
      };
    }
  })();
</script>`,
      containerWidth: 'max-w-7xl',
      paddingY: 'py-12',
      customCss: '',
      customJs: '',
    },
  },

  'multicolumn': {
    type: 'multicolumn',
    name: 'Multi-Column Layout',
    category: 'Custom',
    description: 'Flexible multi-column layout with customizable column widths, horizontal & vertical alignment, and custom styling.',
    icon: 'Columns',
    settings: [
      { id: 'heading', type: 'text', label: 'Section Title (Optional)', default: 'Crafted Architectural Living' },
      { id: 'subheading', type: 'text', label: 'Section Subtitle (Optional)', default: 'Design Philosophy' },
      {
        id: 'layout',
        type: 'select',
        label: 'Layout Orientation',
        default: 'row',
        options: [
          { label: 'Horizontal Row (Wrap)', value: 'row' },
          { label: 'Vertical Stack', value: 'stack' },
        ],
      },
      {
        id: 'horizontalAlign',
        type: 'select',
        label: 'Horizontal Alignment',
        default: 'center',
        options: [
          { label: 'Center', value: 'center' },
          { label: 'Left (Start)', value: 'start' },
          { label: 'Right (End)', value: 'end' },
          { label: 'Space Between', value: 'between' },
          { label: 'Space Around', value: 'around' },
        ],
      },
      {
        id: 'verticalAlign',
        type: 'select',
        label: 'Vertical Alignment',
        default: 'stretch',
        options: [
          { label: 'Equal Height (Stretch)', value: 'stretch' },
          { label: 'Top', value: 'start' },
          { label: 'Center', value: 'center' },
          { label: 'Bottom', value: 'end' },
        ],
      },
      {
        id: 'containerWidth',
        type: 'select',
        label: 'Container Width',
        default: 'max-w-7xl',
        options: [
          { label: 'Standard (1280px)', value: 'max-w-7xl' },
          { label: 'Wide (1536px)', value: 'max-w-screen-2xl' },
          { label: 'Full Width (100%)', value: 'w-full' },
          { label: 'Medium (1024px)', value: 'max-w-5xl' },
          { label: 'Narrow (768px)', value: 'max-w-3xl' },
        ],
      },
      {
        id: 'gap',
        type: 'select',
        label: 'Gap Between Columns',
        default: 'md',
        options: [
          { label: 'None (0px)', value: 'none' },
          { label: 'Compact (12px)', value: 'sm' },
          { label: 'Standard (24px)', value: 'md' },
          { label: 'Spacious (36px)', value: 'lg' },
          { label: 'Extra Spacious (48px)', value: 'xl' },
        ],
      },
      {
        id: 'paddingY',
        type: 'select',
        label: 'Vertical Padding',
        default: 'py-16',
        options: [
          { label: 'None (0px)', value: 'py-0' },
          { label: 'Small (24px)', value: 'py-6' },
          { label: 'Standard (64px)', value: 'py-16' },
          { label: 'Spacious (96px)', value: 'py-24' },
        ],
      },
      { id: 'bgColor', type: 'color', label: 'Background Color', default: '#FFFFFF' },
      {
        id: 'mobileLayout',
        type: 'select',
        label: 'Mobile Layout',
        default: 'stack',
        options: [
          { label: 'Stack Vertically on Mobile', value: 'stack' },
          { label: 'Horizontal Scroll / Swipe', value: 'scroll' },
        ],
      },
    ],
    blocks: {
      type: 'column',
      name: 'Column',
      max: 12,
      settings: [
        {
          id: 'width',
          type: 'select',
          label: 'Column Width',
          default: '1/3',
          options: [
            { label: 'One-Third (33% - 1/3)', value: '1/3' },
            { label: 'Half Width (50% - 1/2)', value: '1/2' },
            { label: 'One-Quarter (25% - 1/4)', value: '1/4' },
            { label: 'Two-Thirds (66% - 2/3)', value: '2/3' },
            { label: 'Three-Quarters (75% - 3/4)', value: '3/4' },
            { label: 'Full Width (100% - 1/1)', value: '1/1' },
            { label: 'Auto (Equal Share)', value: 'auto' },
          ],
        },
        {
          id: 'verticalAlign',
          type: 'select',
          label: 'Column Content Vertical Align',
          default: 'start',
          options: [
            { label: 'Top', value: 'start' },
            { label: 'Center', value: 'center' },
            { label: 'Bottom', value: 'end' },
            { label: 'Space Between', value: 'between' },
          ],
        },
        {
          id: 'textAlign',
          type: 'select',
          label: 'Text Alignment',
          default: 'left',
          options: [
            { label: 'Left', value: 'left' },
            { label: 'Center', value: 'center' },
            { label: 'Right', value: 'right' },
          ],
        },
        {
          id: 'cardStyle',
          type: 'select',
          label: 'Column Container Style',
          default: 'card',
          options: [
            { label: 'Card (White / Border)', value: 'card' },
            { label: 'Subtle Background', value: 'subtle' },
            { label: 'Dark High-Contrast', value: 'dark' },
            { label: 'Clean (No Border / Background)', value: 'clean' },
          ],
        },
        {
          id: 'padding',
          type: 'select',
          label: 'Column Internal Padding',
          default: 'md',
          options: [
            { label: 'None (0px)', value: 'none' },
            { label: 'Compact (16px)', value: 'sm' },
            { label: 'Standard (24px)', value: 'md' },
            { label: 'Spacious (36px)', value: 'lg' },
          ],
        },
        { id: 'image', type: 'image', label: 'Column Image (Optional)', default: '' },
        {
          id: 'imageAspectRatio',
          type: 'select',
          label: 'Image Aspect Ratio',
          default: 'landscape',
          options: [
            { label: 'Landscape (16:9)', value: 'landscape' },
            { label: 'Square (1:1)', value: 'square' },
            { label: 'Portrait (3:4)', value: 'portrait' },
            { label: 'Natural / Auto', value: 'auto' },
          ],
        },
        { id: 'subheading', type: 'text', label: 'Eyebrow / Subheading', default: '' },
        { id: 'heading', type: 'text', label: 'Column Title', default: 'Column Title' },
        { id: 'text', type: 'textarea', label: 'Paragraph / Description', default: 'Share information about your brand, services, or curated collections.' },
        { id: 'buttonText', type: 'text', label: 'Button Label (Optional)', default: 'Learn More' },
        { id: 'buttonUrl', type: 'url', label: 'Button Link', default: '/collections/all' },
        {
          id: 'buttonStyle',
          type: 'select',
          label: 'Button Style',
          default: 'solid',
          options: [
            { label: 'Solid Button', value: 'solid' },
            { label: 'Outline Button', value: 'outline' },
            { label: 'Underline Text Link', value: 'link' },
          ],
        },
        {
          id: 'customHtml',
          type: 'html',
          label: 'Custom HTML, Style & Script (Optional)',
          default: '',
        },
      ],
    },
    defaultSettings: {
      heading: 'Crafted Architectural Living',
      subheading: 'Design Philosophy',
      layout: 'row',
      horizontalAlign: 'center',
      verticalAlign: 'stretch',
      containerWidth: 'max-w-7xl',
      gap: 'md',
      paddingY: 'py-16',
      bgColor: '#FFFFFF',
      mobileLayout: 'stack',
    },
    defaultBlocks: [
      {
        id: 'col-1',
        type: 'column',
        width: '1/3',
        verticalAlign: 'start',
        textAlign: 'left',
        cardStyle: 'card',
        padding: 'md',
        image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
        imageAspectRatio: 'landscape',
        subheading: 'SUSTAINABLE MINERALS',
        heading: 'Monolithic Ceramics',
        text: 'Hand-thrown stoneware finished with raw volcanic minerals and architectural silhouettes.',
        buttonText: 'Explore Ceramics',
        buttonUrl: '/collections/all',
        buttonStyle: 'solid',
        customHtml: '',
      },
      {
        id: 'col-2',
        type: 'column',
        width: '1/3',
        verticalAlign: 'start',
        textAlign: 'left',
        cardStyle: 'card',
        padding: 'md',
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        imageAspectRatio: 'landscape',
        subheading: 'SWISS ACCURACY',
        heading: 'Minimalist Horology',
        text: 'Surgical-grade stainless steel timepieces engineered for everyday precision and longevity.',
        buttonText: 'View Timepieces',
        buttonUrl: '/collections/all',
        buttonStyle: 'solid',
        customHtml: '',
      },
      {
        id: 'col-3',
        type: 'column',
        width: '1/3',
        verticalAlign: 'start',
        textAlign: 'left',
        cardStyle: 'card',
        padding: 'md',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        imageAspectRatio: 'landscape',
        subheading: 'STUDIO ACOUSTICS',
        heading: 'Tactile Acoustics',
        text: 'Bespoke planar headphones offering resonant fidelity, balanced bass, and plush leather earcups.',
        buttonText: 'Discover Sound',
        buttonUrl: '/collections/all',
        buttonStyle: 'solid',
        customHtml: '',
      },
    ],
  },

  'custom-liquid': {
    type: 'custom-liquid',
    name: 'Custom Liquid / Safe HTML',
    category: 'Custom',
    isDeprecated: true,
    description: 'Inject safely sanitized custom HTML, badges, or embed snippets.',
    icon: 'Code',
    settings: [
      { id: 'heading', type: 'text', label: 'Optional Section Title', default: '' },
      {
        id: 'code',
        type: 'html',
        label: 'Sanitized HTML / Embed Code',
        default: '<div class="text-center py-6 border border-dashed border-gray-300 rounded-xl bg-gray-50"><p class="text-sm font-semibold text-gray-700">Custom Content Block</p><p class="text-xs text-gray-500 mt-1">Add custom banners, trust seals, or interactive embeds safely.</p></div>',
      },
    ],
    defaultSettings: {
      heading: '',
      code: '<div class="text-center py-6 border border-dashed border-gray-300 rounded-xl bg-gray-50"><p class="text-sm font-semibold text-gray-700">Custom Content Block</p><p class="text-xs text-gray-500 mt-1">Add custom banners, trust seals, or interactive embeds safely.</p></div>',
    },
  },

  'custom-section': {
    type: 'custom-section',
    name: 'Custom Section Builder',
    category: 'Custom',
    isDeprecated: true,
    description: 'Bespoke container supporting multiple independent text, media, action, and store data blocks.',
    icon: 'Sparkles',
    settings: [
      { id: 'sectionTitle', type: 'text', label: 'Section Label', default: 'Custom Section' },
      {
        id: 'layout',
        type: 'select',
        label: 'Block Layout Arrangement',
        default: 'stack',
        options: [
          { label: 'Vertical Stack (Single Column)', value: 'stack' },
          { label: 'Two Columns (50% / 50%)', value: '2-col' },
          { label: 'Three Columns (33% / 33% / 33%)', value: '3-col' },
          { label: 'Four Columns (25% / 25% / 25% / 25%)', value: '4-col' },
          { label: 'Horizontal Wrap Row', value: 'horizontal' },
          { label: 'Responsive Grid', value: 'grid' },
        ],
      },
      {
        id: 'containerWidth',
        type: 'select',
        label: 'Container Width',
        default: 'max-w-7xl',
        options: [
          { label: 'Narrow (768px)', value: 'max-w-3xl' },
          { label: 'Medium (1024px)', value: 'max-w-5xl' },
          { label: 'Standard (1280px)', value: 'max-w-7xl' },
          { label: 'Wide (1536px)', value: 'max-w-screen-2xl' },
          { label: 'Full Width (100%)', value: 'w-full' },
        ],
      },
      { id: 'bgColor', type: 'color', label: 'Background Color', default: '#FFFFFF' },
      { id: 'bgImage', type: 'image', label: 'Optional Background Image', default: '' },
      { id: 'bgOverlayOpacity', type: 'range', label: 'Background Dark Overlay (%)', default: 0, min: 0, max: 90, step: 5, unit: '%' },
      {
        id: 'gap',
        type: 'select',
        label: 'Gap Between Blocks',
        default: 'md',
        options: [
          { label: 'None (0px)', value: 'none' },
          { label: 'Compact (12px)', value: 'sm' },
          { label: 'Standard (24px)', value: 'md' },
          { label: 'Spacious (40px)', value: 'lg' },
          { label: 'Extra Spacious (64px)', value: 'xl' },
        ],
      },
      {
        id: 'paddingY',
        type: 'select',
        label: 'Vertical Padding',
        default: 'py-16',
        options: [
          { label: 'Compact (32px)', value: 'py-8' },
          { label: 'Standard (64px)', value: 'py-16' },
          { label: 'Spacious (96px)', value: 'py-24' },
          { label: 'Extra Spacious (128px)', value: 'py-32' },
        ],
      },
      {
        id: 'border',
        type: 'select',
        label: 'Section Border',
        default: '',
        options: [
          { label: 'None', value: '' },
          { label: 'Subtle Border (Top & Bottom)', value: 'border-y border-gray-100' },
          { label: 'Defined Border (Top & Bottom)', value: 'border-y border-gray-200' },
        ],
      },
    ],
    blocks: {
      type: 'custom_block',
      name: 'Custom Block',
      settings: [],
    },
    defaultBlocks: [
      {
        id: 'blk-subheading',
        type: 'subheading',
        text: 'SPRING 2026 EDITION',
        uppercase: true,
        textColor: '#10B981',
        alignment: 'center',
        marginBottom: 8,
      },
      {
        id: 'blk-heading',
        type: 'heading',
        text: 'Sculptural Clarity & Purpose',
        level: 'h2',
        fontFamily: 'serif',
        fontSize: 'text-3xl sm:text-5xl',
        fontWeight: 'font-normal',
        textColor: '#111827',
        alignment: 'center',
        marginBottom: 16,
      },
      {
        id: 'blk-text',
        type: 'text',
        text: 'Crafted from sustainable monolithic minerals, balancing density with refined tactile elegance.',
        fontSize: 'text-base',
        textColor: '#4B5563',
        alignment: 'center',
        marginBottom: 24,
      },
      {
        id: 'blk-button',
        type: 'button',
        text: 'Explore Studio Catalog',
        linkUrl: '/collections/all',
        bgColor: '#111827',
        textColor: '#FFFFFF',
        alignment: 'center',
        size: 'medium',
        borderRadius: 'rounded-full',
      },
    ],
    defaultSettings: {
      sectionTitle: 'Custom Section',
      layout: 'stack',
      containerWidth: 'max-w-7xl',
      bgColor: '#FFFFFF',
      bgImage: '',
      bgOverlayOpacity: 0,
      gap: 'md',
      paddingY: 'py-16',
      border: '',
    },
  },

  // -------------------------------------------------------------
  // BLANK SECTION (FLEXIBLE COLUMNS & ELEMENTS BUILDER)
  // -------------------------------------------------------------
  'blank': {
    type: 'blank',
    name: 'Blank Section',
    category: 'Custom',
    description: 'Empty canvas to build custom layouts with columns and elements from scratch.',
    icon: 'SquareDashed',
    settings: [
      { id: 'sectionWidth', type: 'select', label: 'Container Width', options: [{ label: 'Standard', value: 'page' }, { label: 'Wide', value: 'wide' }, { label: 'Full', value: 'full' }, { label: 'Custom', value: 'custom' }], default: 'page' },
      { id: 'layout', type: 'select', label: 'Direction', options: [{ label: 'Row', value: 'row' }, { label: 'Stack', value: 'stack' }], default: 'row' },
      { id: 'paddingY', type: 'select', label: 'Vertical Padding', options: [{ label: '64px', value: 'py-16' }, { label: '96px', value: 'py-24' }, { label: 'None', value: 'py-0' }], default: 'py-16' },
      { id: 'columnGap', type: 'select', label: 'Column Gap', options: [{ label: 'Medium', value: 'md' }, { label: 'Large', value: 'lg' }, { label: 'None', value: 'none' }], default: 'md' },
      { id: 'bgColor', type: 'color', label: 'Background Color', default: '#ffffff' },
    ],
    defaultSettings: {
      title: 'Blank Section',
      sectionWidth: 'page',
      layout: 'row',
      paddingY: 'py-16',
      columnGap: 'md',
      horizontalAlign: 'center',
      verticalAlign: 'start',
      bgColor: '#ffffff',
    },
    defaultBlocks: [],
  },

  // -------------------------------------------------------------
  // FOOTER
  // -------------------------------------------------------------
  'footer': {
    type: 'footer',
    name: 'Store Footer',
    category: 'Footer',
    isFixed: true,
    description: 'Footer section with navigation columns, newsletter, and social links.',
    icon: 'PanelBottom',
    settings: [
      { id: 'showNewsletter', type: 'checkbox', label: 'Show Newsletter Box', default: true },
      { id: 'showSocials', type: 'checkbox', label: 'Show Social Media Icons', default: true },
      { id: 'showPaymentBadges', type: 'checkbox', label: 'Show Payment Providers', default: true },
      { id: 'copyrightText', type: 'text', label: 'Copyright Note', default: '© 2026 AURA Commerce. All rights reserved.' },
    ],
    defaultSettings: {
      showNewsletter: true,
      showSocials: true,
      showPaymentBadges: true,
      copyrightText: '© 2026 AURA Commerce. All rights reserved.',
    },
  },
};
