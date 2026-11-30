import { FlexibleColumn, FlexibleElement, ThemeSectionInstance } from '@/types/theme';

export interface BlankLayoutPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  columns: Array<{
    width: string;
    flexGrow?: number;
    flexBasis?: string;
  }>;
}

export const BLANK_LAYOUT_PRESETS: BlankLayoutPreset[] = [
  {
    id: '1-col',
    name: '1 Column (100%)',
    description: 'Full width single column container.',
    icon: 'Square',
    columns: [{ width: '100%', flexGrow: 1, flexBasis: '100%' }],
  },
  {
    id: '2-col-equal',
    name: '2 Columns (50% / 50%)',
    description: 'Two equal half-width columns.',
    icon: 'Columns2',
    columns: [
      { width: '50%', flexGrow: 1, flexBasis: '50%' },
      { width: '50%', flexGrow: 1, flexBasis: '50%' },
    ],
  },
  {
    id: '2-col-left-wide',
    name: '2 Columns (70% / 30%)',
    description: 'Wide main content on left, sidebar on right.',
    icon: 'PanelLeft',
    columns: [
      { width: '70%', flexGrow: 0, flexBasis: '70%' },
      { width: '30%', flexGrow: 0, flexBasis: '30%' },
    ],
  },
  {
    id: '2-col-right-wide',
    name: '2 Columns (30% / 70%)',
    description: 'Sidebar on left, wide main content on right.',
    icon: 'PanelRight',
    columns: [
      { width: '30%', flexGrow: 0, flexBasis: '30%' },
      { width: '70%', flexGrow: 0, flexBasis: '70%' },
    ],
  },
  {
    id: '3-col-equal',
    name: '3 Columns (33% / 33% / 33%)',
    description: 'Three equal columns layout.',
    icon: 'Columns3',
    columns: [
      { width: '33.33%', flexGrow: 1, flexBasis: '33.33%' },
      { width: '33.33%', flexGrow: 1, flexBasis: '33.33%' },
      { width: '33.33%', flexGrow: 1, flexBasis: '33.33%' },
    ],
  },
  {
    id: '3-col-center-wide',
    name: '3 Columns (25% / 50% / 25%)',
    description: 'Hero feature column centered between two side columns.',
    icon: 'Columns3',
    columns: [
      { width: '25%', flexGrow: 0, flexBasis: '25%' },
      { width: '50%', flexGrow: 1, flexBasis: '50%' },
      { width: '25%', flexGrow: 0, flexBasis: '25%' },
    ],
  },
  {
    id: '3-col-left-wide',
    name: '3 Columns (50% / 25% / 25%)',
    description: 'Primary showcase left, two secondary columns right.',
    icon: 'Columns3',
    columns: [
      { width: '50%', flexGrow: 1, flexBasis: '50%' },
      { width: '25%', flexGrow: 0, flexBasis: '25%' },
      { width: '25%', flexGrow: 0, flexBasis: '25%' },
    ],
  },
  {
    id: '3-col-right-wide',
    name: '3 Columns (25% / 25% / 50%)',
    description: 'Two secondary columns left, primary showcase right.',
    icon: 'Columns3',
    columns: [
      { width: '25%', flexGrow: 0, flexBasis: '25%' },
      { width: '25%', flexGrow: 0, flexBasis: '25%' },
      { width: '50%', flexGrow: 1, flexBasis: '50%' },
    ],
  },
  {
    id: '4-col-equal',
    name: '4 Columns (25% / 25% / 25% / 25%)',
    description: 'Four equal quarters for highlights or features.',
    icon: 'Grid',
    columns: [
      { width: '25%', flexGrow: 1, flexBasis: '25%' },
      { width: '25%', flexGrow: 1, flexBasis: '25%' },
      { width: '25%', flexGrow: 1, flexBasis: '25%' },
      { width: '25%', flexGrow: 1, flexBasis: '25%' },
    ],
  },
  {
    id: '5-col-equal',
    name: '5 Columns (20% x 5)',
    description: 'Five equal columns for brand icons or categories.',
    icon: 'Grid',
    columns: [
      { width: '20%', flexGrow: 1, flexBasis: '20%' },
      { width: '20%', flexGrow: 1, flexBasis: '20%' },
      { width: '20%', flexGrow: 1, flexBasis: '20%' },
      { width: '20%', flexGrow: 1, flexBasis: '20%' },
      { width: '20%', flexGrow: 1, flexBasis: '20%' },
    ],
  },
  {
    id: '6-col-equal',
    name: '6 Columns (16.6% x 6)',
    description: 'Six columns for badges, logos, or compact media.',
    icon: 'Grid',
    columns: [
      { width: '16.66%', flexGrow: 1, flexBasis: '16.66%' },
      { width: '16.66%', flexGrow: 1, flexBasis: '16.66%' },
      { width: '16.66%', flexGrow: 1, flexBasis: '16.66%' },
      { width: '16.66%', flexGrow: 1, flexBasis: '16.66%' },
      { width: '16.66%', flexGrow: 1, flexBasis: '16.66%' },
      { width: '16.66%', flexGrow: 1, flexBasis: '16.66%' },
    ],
  },
  {
    id: 'empty',
    name: 'Empty Layout (0 Columns)',
    description: 'Completely blank canvas. Add columns manually.',
    icon: 'Plus',
    columns: [],
  },
];

export interface AvailableElementDefinition {
  type: string;
  name: string;
  category: 'text' | 'media' | 'action' | 'layout' | 'custom';
  description: string;
  icon: string;
  defaultSettings: Record<string, any>;
}

export const AVAILABLE_ELEMENTS: AvailableElementDefinition[] = [
  {
    type: 'heading',
    name: 'Heading',
    category: 'text',
    description: 'Section or block heading with responsive typography.',
    icon: 'Heading',
    defaultSettings: {
      text: 'Sculptural Clarity & Purpose',
      level: 'h2',
      fontFamily: 'serif',
      fontSize: 'text-3xl sm:text-5xl',
      fontWeight: 'font-normal',
      textColor: '#111827',
      alignment: 'left',
      marginBottom: 16,
    },
  },
  {
    type: 'subheading',
    name: 'Subheading / Eyebrow',
    category: 'text',
    description: 'Uppercase label or category badge.',
    icon: 'Tag',
    defaultSettings: {
      text: 'ARCHITECTURAL EDITION 2026',
      uppercase: true,
      textColor: '#10B981',
      alignment: 'left',
      marginBottom: 8,
    },
  },
  {
    type: 'text',
    name: 'Text / Rich Text',
    category: 'text',
    description: 'Body copy, descriptions, and paragraphs.',
    icon: 'AlignLeft',
    defaultSettings: {
      text: 'Crafted from sustainable monolithic minerals, balancing density with refined tactile elegance and enduring form.',
      fontSize: 'text-base',
      textColor: '#4B5563',
      alignment: 'left',
      marginBottom: 20,
    },
  },
  {
    type: 'image',
    name: 'Image',
    category: 'media',
    description: 'High-resolution photo with customizable ratio and border radius.',
    icon: 'Image',
    defaultSettings: {
      imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1400&q=80',
      altText: 'Architectural ceramics',
      aspectRatio: 'aspect-16/9',
      width: 'w-full',
      borderRadius: 'rounded-2xl',
      alignment: 'center',
      marginBottom: 20,
    },
  },
  {
    type: 'button',
    name: 'Button',
    category: 'action',
    description: 'Call-to-action button or interactive link.',
    icon: 'MousePointerClick',
    defaultSettings: {
      text: 'Discover Catalog',
      linkUrl: '/collections/all',
      style: 'solid',
      size: 'medium',
      borderRadius: 'rounded-full',
      bgColor: '#111827',
      textColor: '#FFFFFF',
      alignment: 'left',
      marginBottom: 16,
    },
  },
  {
    type: 'video',
    name: 'Video',
    category: 'media',
    description: 'Embedded video player with autoplay and looping controls.',
    icon: 'Video',
    defaultSettings: {
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      posterImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
      autoplay: true,
      loop: true,
      controls: false,
      borderRadius: 'rounded-2xl',
      marginBottom: 20,
    },
  },
  {
    type: 'icon',
    name: 'Icon Badge',
    category: 'media',
    description: 'Vector icon with framed badge styling.',
    icon: 'Sparkles',
    defaultSettings: {
      iconName: 'Sparkles',
      size: 'w-7 h-7',
      iconColor: '#10B981',
      frameBgColor: '#ECFDF5',
      shape: 'rounded-square',
      alignment: 'left',
      marginBottom: 16,
    },
  },
  {
    type: 'image-carousel',
    name: 'Image Carousel',
    category: 'media',
    description: 'Rotating multi-image gallery with navigation controls and dots.',
    icon: 'Images',
    defaultSettings: {
      images: [
        { id: '1', url: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80', alt: 'Slide 1' },
        { id: '2', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80', alt: 'Slide 2' },
        { id: '3', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', alt: 'Slide 3' },
      ],
      aspectRatio: 'aspect-16/9',
      autoplay: true,
      showArrows: true,
      showDots: true,
      borderRadius: 'rounded-2xl',
      marginBottom: 20,
    },
  },
  {
    type: 'container',
    name: 'Inner Container',
    category: 'layout',
    description: 'Nested flexbox container to organize sub-columns or grouped blocks.',
    icon: 'LayoutGrid',
    defaultSettings: {
      direction: 'row',
      gap: 'md',
      padding: 'sm',
      bgColor: 'transparent',
      borderRadius: 'rounded-xl',
      marginBottom: 16,
    },
  },
  {
    type: 'divider',
    name: 'Divider Line',
    category: 'layout',
    description: 'Subtle separator line between blocks or sections.',
    icon: 'Minus',
    defaultSettings: {
      style: 'solid',
      color: '#E5E7EB',
      thickness: 1,
      width: '100%',
      alignment: 'center',
      marginY: 20,
    },
  },
  {
    type: 'spacer',
    name: 'Spacer',
    category: 'layout',
    description: 'Empty vertical space to balance your layout.',
    icon: 'MoveVertical',
    defaultSettings: {
      height: 32,
    },
  },
  {
    type: 'custom-html',
    name: 'HTML, Style & Script',
    category: 'custom',
    description: 'Embed custom HTML with inline CSS (<style>) and JavaScript (<script>).',
    icon: 'Code',
    defaultSettings: {
      html: '<div class="p-4 rounded-xl bg-gray-50 border border-gray-200 text-center"><p class="text-xs font-semibold text-gray-800">Custom HTML Element</p><p class="text-[11px] text-gray-500 mt-1">Supports &lt;style&gt; and &lt;script&gt; execution.</p></div>',
      marginBottom: 16,
    },
  },
  {
    type: 'form',
    name: 'Form Builder',
    category: 'action',
    description: 'Elementor-style contact & lead capture form with customizable fields, columns & actions.',
    icon: 'FileText',
    defaultSettings: {
      formName: 'Contact Form',
      title: 'Get In Touch',
      subtitle: 'Send us a message and our team will get back to you promptly.',
      showLabels: true,
      showPlaceholders: true,
      gap: 'md',
      inputSize: 'medium',
      inputBorderRadius: 'rounded-xl',
      inputBgColor: '#FFFFFF',
      inputBorderColor: '#E5E7EB',
      inputTextColor: '#111827',
      labelTextColor: '#374151',
      buttonText: 'Send Message',
      buttonWidth: 'w-full',
      buttonAlign: 'left',
      buttonBgColor: '#111827',
      buttonTextColor: '#FFFFFF',
      buttonBorderRadius: 'rounded-xl',
      buttonSize: 'medium',
      successMessage: 'Thank you! Your message has been received successfully.',
      errorMessage: 'Please fill in all required fields and try again.',
      redirectUrl: '',
      marginBottom: 24,
      fields: [
        {
          id: 'f-name',
          type: 'text',
          label: 'Full Name',
          placeholder: 'Jane Doe',
          required: true,
          columnWidth: '50%',
        },
        {
          id: 'f-email',
          type: 'email',
          label: 'Email Address',
          placeholder: 'jane@example.com',
          required: true,
          columnWidth: '50%',
        },
        {
          id: 'f-phone',
          type: 'tel',
          label: 'Phone Number',
          placeholder: '+1 (555) 000-0000',
          required: false,
          columnWidth: '50%',
        },
        {
          id: 'f-subject',
          type: 'select',
          label: 'Topic of Inquiry',
          placeholder: 'Select a subject...',
          required: false,
          options: 'General Inquiry, Custom Orders, Customer Support, Partnerships',
          columnWidth: '50%',
        },
        {
          id: 'f-message',
          type: 'textarea',
          label: 'Your Message',
          placeholder: 'How can we help you?',
          required: true,
          rows: 4,
          columnWidth: '100%',
        },
        {
          id: 'f-consent',
          type: 'checkbox',
          label: 'I agree to the privacy policy and consent to being contacted.',
          required: true,
          columnWidth: '100%',
        },
      ],
    },
  },
];

/**
 * Generate a unique ID with optional prefix
 */
export function generateId(prefix: string = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
}

/**
 * Create a new default column
 */
export function createDefaultColumn(title: string = 'Column', width: string = '50%'): FlexibleColumn {
  return {
    id: generateId('col'),
    type: 'column',
    title,
    width,
    flexGrow: width === 'auto' ? 1 : 0,
    flexShrink: 0,
    flexBasis: width === 'auto' ? 'auto' : width,
    minWidth: '0px',
    maxWidth: width === 'auto' ? 'none' : width,
    verticalAlign: 'start',
    horizontalAlign: 'start',
    gap: 'md',
    padding: 'md',
    bgColor: 'transparent',
    border: 'none',
    borderRadius: 'rounded-2xl',
    elements: [],
  };
}

/**
 * Create a new element with defaults
 */
export function createDefaultElement(type: string): FlexibleElement {
  const def = AVAILABLE_ELEMENTS.find((e) => e.type === type) || AVAILABLE_ELEMENTS[0];
  return {
    id: generateId('el'),
    type: def.type,
    settings: { ...def.defaultSettings },
    isVisible: true,
  };
}

/**
 * Normalizes any section (prebuilt, blank, or existing database section)
 * into a standard Section -> Columns -> Elements structure.
 */
export function normalizeSectionColumns(section: ThemeSectionInstance): FlexibleColumn[] {
  if (!section) return [];

  const rawBlocks = section.blocks;

  // Case 1: Already has structured columns with elements
  if (Array.isArray(rawBlocks) && rawBlocks.length > 0) {
    const isColumnStructure = rawBlocks.some(
      (b) => b && (b.type === 'column' || Array.isArray(b.elements))
    );

    if (isColumnStructure) {
      return rawBlocks.map((col: any, idx: number) => {
        const cSettings = typeof col.settings === 'object' && col.settings !== null ? col.settings : {};
        const width = col.width || cSettings.width || '50%';
        const rawElements = Array.isArray(col.elements)
          ? col.elements
          : Array.isArray(col.blocks)
          ? col.blocks
          : [];

        const elements: FlexibleElement[] = rawElements.map((el: any) => ({
          id: el.id || generateId('el'),
          type: el.type || el.blockType || 'text',
          settings: typeof el.settings === 'object' && el.settings !== null ? el.settings : { ...el },
          isVisible: el.isVisible !== false,
        }));

        // If the column had inline settings like heading, text, button, image (from previous multi-column section)
        // ensure those are converted to elements if elements array was empty!
        if (elements.length === 0) {
          const colImage = col.image || col.imageUrl || cSettings.image;
          const colSubheading = col.subheading || cSettings.subheading;
          const colHeading = col.heading || cSettings.heading || col.title;
          const colText = col.text || col.content || cSettings.text;
          const colBtnText = col.buttonText || cSettings.buttonText;
          const colCustomHtml = col.customHtml || cSettings.customHtml;

          if (colImage) {
            elements.push({
              id: generateId('el-img'),
              type: 'image',
              settings: {
                imageUrl: colImage,
                aspectRatio: col.imageAspectRatio || 'aspect-16/9',
                borderRadius: 'rounded-xl',
              },
            });
          }
          if (colSubheading) {
            elements.push({
              id: generateId('el-sub'),
              type: 'subheading',
              settings: { text: colSubheading },
            });
          }
          if (colHeading) {
            elements.push({
              id: generateId('el-head'),
              type: 'heading',
              settings: { text: colHeading, level: 'h3' },
            });
          }
          if (colText) {
            elements.push({
              id: generateId('el-txt'),
              type: 'text',
              settings: { text: colText },
            });
          }
          if (colCustomHtml) {
            elements.push({
              id: generateId('el-html'),
              type: 'custom-html',
              settings: { html: colCustomHtml },
            });
          }
          if (colBtnText) {
            elements.push({
              id: generateId('el-btn'),
              type: 'button',
              settings: {
                text: colBtnText,
                linkUrl: col.buttonUrl || cSettings.buttonUrl || '/collections/all',
                style: col.buttonStyle || 'solid',
              },
            });
          }
        }

        return {
          id: col.id || `col-${idx + 1}`,
          type: 'column',
          title: col.title || `Column #${idx + 1}`,
          width,
          flexGrow: col.flexGrow ?? cSettings.flexGrow ?? (width === 'auto' ? 1 : 0),
          flexShrink: col.flexShrink ?? cSettings.flexShrink ?? 0,
          flexBasis: col.flexBasis || cSettings.flexBasis || (width === 'auto' ? 'auto' : width),
          minWidth: col.minWidth || cSettings.minWidth || '0px',
          maxWidth: col.maxWidth || cSettings.maxWidth || (width === 'auto' ? 'none' : width),
          verticalAlign: col.verticalAlign || cSettings.verticalAlign || 'start',
          horizontalAlign: col.horizontalAlign || cSettings.horizontalAlign || 'start',
          gap: col.gap || cSettings.gap || 'md',
          bgColor: col.bgColor || cSettings.bgColor || 'transparent',
          padding: col.padding || cSettings.padding || 'md',
          margin: col.margin || cSettings.margin || '',
          border: col.border || cSettings.border || (col.cardStyle === 'card' ? 'card' : 'none'),
          borderRadius: col.borderRadius || cSettings.borderRadius || 'rounded-2xl',
          boxShadow: col.boxShadow || cSettings.boxShadow || (col.cardStyle === 'card' ? 'sm' : 'none'),
          visibility: col.visibility || cSettings.visibility || { desktop: true, tablet: true, mobile: true },
          settings: cSettings,
          elements,
        };
      });
    }

    // Case 2: Has flat blocks (like older custom-section or slide blocks)
    const elements: FlexibleElement[] = rawBlocks.map((blk: any) => ({
      id: blk.id || generateId('el'),
      type: blk.type || blk.blockType || 'text',
      settings: typeof blk.settings === 'object' && blk.settings !== null ? blk.settings : { ...blk },
      isVisible: blk.isVisible !== false,
    }));

    return [
      {
        id: 'col-1',
        type: 'column',
        title: 'Column #1',
        width: '100%',
        flexGrow: 1,
        flexBasis: '100%',
        minWidth: '0px',
        maxWidth: '100%',
        verticalAlign: 'start',
        horizontalAlign: 'start',
        gap: 'md',
        padding: 'md',
        bgColor: 'transparent',
        border: 'none',
        borderRadius: 'rounded-2xl',
        elements,
      },
    ];
  }

  // Case 3: Section blocks is empty or null (e.g. newly added prebuilt section or legacy section)
  // Synthesize prebuilt columns from sectionType & settings
  const s = section.settings || {};

  switch (section.sectionType) {
    case 'image-with-text': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Media Column',
          width: '50%',
          flexGrow: 1,
          flexBasis: '50%',
          minWidth: '0px',
          maxWidth: '50%',
          verticalAlign: 'center',
          horizontalAlign: 'center',
          gap: 'md',
          padding: 'md',
          elements: [
            {
              id: 'el-img',
              type: 'image',
              settings: {
                imageUrl: s.image || 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1400&q=80',
                altText: s.heading || 'Craftsmanship',
                aspectRatio: 'aspect-16/9',
                borderRadius: 'rounded-2xl',
              },
            },
          ],
        },
        {
          id: 'col-2',
          type: 'column',
          title: 'Content Column',
          width: '50%',
          flexGrow: 1,
          flexBasis: '50%',
          minWidth: '0px',
          maxWidth: '50%',
          verticalAlign: 'center',
          horizontalAlign: 'start',
          gap: 'md',
          padding: 'lg',
          elements: [
            {
              id: 'el-sub',
              type: 'subheading',
              settings: { text: s.subheading || 'CRAFTSMANSHIP' },
            },
            {
              id: 'el-head',
              type: 'heading',
              settings: { text: s.heading || 'Sculpted by Hands in Kyoto', level: 'h2' },
            },
            {
              id: 'el-txt',
              type: 'text',
              settings: {
                text: s.text || 'Every curve is shaped from raw volcanic minerals, balancing monolithic density with refined tactile elegance.',
              },
            },
            {
              id: 'el-btn',
              type: 'button',
              settings: {
                text: s.buttonText || 'Discover the Story',
                linkUrl: s.buttonUrl || '/pages/about-us',
                style: 'solid',
              },
            },
          ],
        },
      ];
    }

    case 'hero-banner': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Hero Column',
          width: '100%',
          flexGrow: 1,
          flexBasis: '100%',
          minWidth: '0px',
          maxWidth: '100%',
          verticalAlign: 'center',
          horizontalAlign: s.alignment === 'left' ? 'start' : s.alignment === 'right' ? 'end' : 'center',
          gap: 'md',
          padding: 'lg',
          elements: [
            {
              id: 'el-sub',
              type: 'subheading',
              settings: { text: s.subheading || 'Spring Collection 2026', textColor: '#34D399' },
            },
            {
              id: 'el-head',
              type: 'heading',
              settings: { text: s.heading || 'Timeless Craftsmanship', level: 'h1', textColor: '#FFFFFF' },
            },
            {
              id: 'el-txt',
              type: 'text',
              settings: {
                text: s.description || 'Refined ceramics, precision timepieces, and tactile acoustics crafted for mindful living.',
                textColor: '#E5E7EB',
              },
            },
            {
              id: 'el-btn',
              type: 'button',
              settings: {
                text: s.buttonText || 'Discover Bestsellers',
                linkUrl: s.buttonUrl || '/collections/bestsellers',
                style: 'solid',
                bgColor: '#FFFFFF',
                textColor: '#111827',
              },
            },
          ],
        },
      ];
    }

    case 'rich-text': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Editorial Column',
          width: '100%',
          flexGrow: 1,
          flexBasis: '100%',
          minWidth: '0px',
          maxWidth: '100%',
          verticalAlign: 'center',
          horizontalAlign: s.alignment === 'left' ? 'start' : 'center',
          gap: 'md',
          padding: 'md',
          elements: [
            {
              id: 'el-sub',
              type: 'subheading',
              settings: { text: s.subheading || 'OUR PHILOSOPHY' },
            },
            {
              id: 'el-head',
              type: 'heading',
              settings: { text: s.heading || 'Objects Made for Longevity', level: 'h2' },
            },
            {
              id: 'el-txt',
              type: 'text',
              settings: {
                text: s.text || 'We design modern essentials with deliberate patience, prioritizing monolithic minerals and architectural balance over temporary trends.',
              },
            },
            {
              id: 'el-btn',
              type: 'button',
              settings: {
                text: s.buttonText || 'Learn More',
                linkUrl: s.buttonUrl || '/pages/about-us',
                style: 'outline',
              },
            },
          ],
        },
      ];
    }

    case 'promotional-banner': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Offer Text',
          width: '60%',
          flexGrow: 1,
          flexBasis: '60%',
          minWidth: '0px',
          maxWidth: '60%',
          verticalAlign: 'center',
          horizontalAlign: 'start',
          gap: 'sm',
          padding: 'md',
          elements: [
            {
              id: 'el-head',
              type: 'heading',
              settings: { text: s.title || 'Spring Architectural Showcase', level: 'h3' },
            },
            {
              id: 'el-txt',
              type: 'text',
              settings: { text: s.subtitle || 'Complimentary express delivery on curated sets over $100.' },
            },
          ],
        },
        {
          id: 'col-2',
          type: 'column',
          title: 'Offer Action',
          width: '40%',
          flexGrow: 0,
          flexBasis: '40%',
          minWidth: '0px',
          maxWidth: '40%',
          verticalAlign: 'center',
          horizontalAlign: 'end',
          gap: 'sm',
          padding: 'md',
          elements: [
            {
              id: 'el-btn',
              type: 'button',
              settings: {
                text: s.buttonText || 'Claim Offer',
                linkUrl: s.buttonUrl || '/collections/all',
                style: 'solid',
              },
            },
          ],
        },
      ];
    }

    case 'video-banner': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Video Column',
          width: '100%',
          flexGrow: 1,
          flexBasis: '100%',
          minWidth: '0px',
          maxWidth: '100%',
          verticalAlign: 'center',
          horizontalAlign: 'center',
          gap: 'md',
          padding: 'lg',
          elements: [
            {
              id: 'el-vid',
              type: 'video',
              settings: {
                videoUrl: s.videoUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
                posterImage: s.posterImage || '',
                autoplay: s.autoplay !== false,
                loop: s.loop !== false,
              },
            },
            {
              id: 'el-head',
              type: 'heading',
              settings: { text: s.heading || 'Cinematic Craftsmanship', level: 'h2' },
            },
            {
              id: 'el-btn',
              type: 'button',
              settings: {
                text: s.buttonText || 'Watch Full Film',
                linkUrl: s.buttonUrl || '/pages/about-us',
                style: 'outline',
              },
            },
          ],
        },
      ];
    }

    case 'newsletter': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Newsletter Column',
          width: '100%',
          flexGrow: 1,
          flexBasis: '100%',
          minWidth: '0px',
          maxWidth: '100%',
          verticalAlign: 'center',
          horizontalAlign: 'center',
          gap: 'md',
          padding: 'lg',
          elements: [
            {
              id: 'el-sub',
              type: 'subheading',
              settings: { text: s.subheading || 'SUBSCRIBE' },
            },
            {
              id: 'el-head',
              type: 'heading',
              settings: { text: s.heading || 'Stay in Mindful Touch', level: 'h2' },
            },
            {
              id: 'el-txt',
              type: 'text',
              settings: { text: s.description || 'Receive curated quarterly dispatches on architectural living and limited edition drops.' },
            },
            {
              id: 'el-html',
              type: 'custom-html',
              settings: {
                html: '<form onsubmit="event.preventDefault(); alert(\'Thank you for subscribing!\');" class="flex max-w-md mx-auto gap-2"><input type="email" required placeholder="Enter your email" class="flex-1 px-4 py-2.5 rounded-full border border-gray-300 text-xs focus:outline-none focus:border-black" /><button type="submit" class="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold hover:bg-gray-800 transition-colors">Join</button></form>',
              },
            },
          ],
        },
      ];
    }

    case 'custom-html': {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'HTML Container',
          width: '100%',
          flexGrow: 1,
          flexBasis: '100%',
          minWidth: '0px',
          maxWidth: '100%',
          verticalAlign: 'start',
          horizontalAlign: 'start',
          gap: 'md',
          padding: 'md',
          elements: [
            {
              id: 'el-html',
              type: 'custom-html',
              settings: {
                html: s.code || s.html || '<div class="p-8 text-center bg-gray-50 rounded-2xl border border-gray-200"><h3 class="font-serif text-lg font-medium">Custom Content</h3></div>',
              },
            },
          ],
        },
      ];
    }

    case 'blank':
    default: {
      return [
        {
          id: 'col-1',
          type: 'column',
          title: 'Column #1',
          width: '100%',
          flexGrow: 1,
          flexBasis: '100%',
          minWidth: '0px',
          maxWidth: '100%',
          verticalAlign: 'start',
          horizontalAlign: 'start',
          gap: 'md',
          padding: 'md',
          bgColor: 'transparent',
          border: 'none',
          borderRadius: 'rounded-2xl',
          elements: [],
        },
      ];
    }
  }
}
