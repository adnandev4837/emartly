import { SettingField } from '@/types/theme';

export interface BlockDefinition {
  type: string;
  name: string;
  category: 'text' | 'media' | 'action' | 'layout' | 'store_data';
  description: string;
  icon: string;
  settings: SettingField[];
  defaultSettings: Record<string, any>;
}

export const BLOCK_CATEGORIES = [
  { id: 'all', name: 'All Blocks' },
  { id: 'text', name: 'Text Blocks' },
  { id: 'media', name: 'Media Blocks' },
  { id: 'action', name: 'Action & Buttons' },
  { id: 'layout', name: 'Layout Blocks' },
  { id: 'store_data', name: 'Store Data Blocks' },
] as const;

export const BLOCK_REGISTRY: Record<string, BlockDefinition> = {
  // -------------------------------------------------------------
  // TEXT BLOCKS
  // -------------------------------------------------------------
  'heading': {
    type: 'heading',
    name: 'Heading',
    category: 'text',
    description: 'Customizable section or block heading with responsive typography.',
    icon: 'Heading',
    settings: [
      { id: 'text', type: 'text', label: 'Heading Text', default: 'Sculptural Clarity & Purpose', dynamicSource: true },
      {
        id: 'level',
        type: 'select',
        label: 'Heading Level / Tag',
        default: 'h2',
        options: [
          { label: 'H1 (Main Page Title)', value: 'h1' },
          { label: 'H2 (Section Heading)', value: 'h2' },
          { label: 'H3 (Subsection Heading)', value: 'h3' },
          { label: 'H4 (Small Heading)', value: 'h4' },
        ],
      },
      {
        id: 'fontFamily',
        type: 'select',
        label: 'Font Family',
        default: 'serif',
        options: [
          { label: 'Editorial Serif', value: 'serif' },
          { label: 'Modern Sans-Serif', value: 'sans' },
          { label: 'Monospace Precision', value: 'mono' },
        ],
      },
      {
        id: 'fontSize',
        type: 'select',
        label: 'Font Size',
        default: 'text-3xl sm:text-5xl',
        options: [
          { label: 'Medium (24px - 32px)', value: 'text-xl sm:text-2xl' },
          { label: 'Large (30px - 40px)', value: 'text-2xl sm:text-4xl' },
          { label: 'X-Large (36px - 48px)', value: 'text-3xl sm:text-5xl' },
          { label: 'Display (48px - 64px)', value: 'text-4xl sm:text-6xl' },
        ],
      },
      {
        id: 'fontWeight',
        type: 'select',
        label: 'Font Weight',
        default: 'font-normal',
        options: [
          { label: 'Light', value: 'font-light' },
          { label: 'Normal', value: 'font-normal' },
          { label: 'Medium', value: 'font-medium' },
          { label: 'Semibold', value: 'font-semibold' },
          { label: 'Bold', value: 'font-bold' },
        ],
      },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#111827' },
      {
        id: 'alignment',
        type: 'select',
        label: 'Text Alignment',
        default: 'center',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      text: 'Sculptural Clarity & Purpose',
      level: 'h2',
      fontFamily: 'serif',
      fontSize: 'text-3xl sm:text-5xl',
      fontWeight: 'font-normal',
      textColor: '#111827',
      alignment: 'center',
      marginBottom: 16,
    },
  },

  'subheading': {
    type: 'subheading',
    name: 'Subheading / Eyebrow',
    category: 'text',
    description: 'Eyebrow label or category tag positioned above or below headings.',
    icon: 'Type',
    settings: [
      { id: 'text', type: 'text', label: 'Subheading Text', default: 'Spring 2026 Studio Collection', dynamicSource: true },
      { id: 'uppercase', type: 'checkbox', label: 'Uppercase Letters', default: true },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#10B981' },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 8, min: 0, max: 32, step: 2, unit: 'px' },
    ],
    defaultSettings: {
      text: 'Spring 2026 Studio Collection',
      uppercase: true,
      textColor: '#10B981',
      alignment: 'center',
      marginBottom: 8,
    },
  },

  'text': {
    type: 'text',
    name: 'Text Paragraph',
    category: 'text',
    description: 'Multi-line body copy with customizable line-height and max-width.',
    icon: 'AlignLeft',
    settings: [
      {
        id: 'content',
        type: 'textarea',
        label: 'Text Content',
        default: 'Crafted from sustainable monolithic minerals, balancing density with refined tactile elegance. Every edge is meticulously chamfered for enduring comfort.',
        dynamicSource: true,
      },
      {
        id: 'fontSize',
        type: 'select',
        label: 'Font Size',
        default: 'text-base',
        options: [
          { label: 'Small (13px)', value: 'text-xs' },
          { label: 'Standard (15px)', value: 'text-sm' },
          { label: 'Medium (16px)', value: 'text-base' },
          { label: 'Large (18px)', value: 'text-lg' },
        ],
      },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#4B5563' },
      {
        id: 'alignment',
        type: 'select',
        label: 'Text Alignment',
        default: 'center',
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
      {
        id: 'maxWidth',
        type: 'select',
        label: 'Maximum Width',
        default: 'max-w-2xl',
        options: [
          { label: 'Narrow (480px)', value: 'max-w-lg' },
          { label: 'Standard (670px)', value: 'max-w-2xl' },
          { label: 'Wide (800px)', value: 'max-w-3xl' },
          { label: 'Full Width', value: 'max-w-none' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      content: 'Crafted from sustainable monolithic minerals, balancing density with refined tactile elegance. Every edge is meticulously chamfered for enduring comfort.',
      fontSize: 'text-base',
      textColor: '#4B5563',
      alignment: 'center',
      maxWidth: 'max-w-2xl',
      marginBottom: 24,
    },
  },

  'rich-text': {
    type: 'rich-text',
    name: 'Rich Text',
    category: 'text',
    description: 'Formatted copy with headings, lists, and inline links.',
    icon: 'FileText',
    settings: [
      {
        id: 'content',
        type: 'textarea',
        label: 'Rich Text Content',
        default: '<p>Our philosophy is grounded in <strong>reductive aesthetics</strong>: eliminating visual noise to amplify authentic craftsmanship.</p>',
      },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#374151' },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      content: '<p>Our philosophy is grounded in <strong>reductive aesthetics</strong>: eliminating visual noise to amplify authentic craftsmanship.</p>',
      textColor: '#374151',
      alignment: 'center',
      marginBottom: 24,
    },
  },

  'announcement-text': {
    type: 'announcement-text',
    name: 'Announcement Text',
    category: 'text',
    description: 'Highlighted banner notice with pill badge and optional link.',
    icon: 'Megaphone',
    settings: [
      { id: 'text', type: 'text', label: 'Notice Message', default: 'Limited Edition — Only 50 Individual Pieces Numbered' },
      { id: 'badge', type: 'text', label: 'Badge Label', default: 'NEW' },
      { id: 'linkUrl', type: 'url', label: 'Optional Link', default: '/collections/all' },
      { id: 'bgColor', type: 'color', label: 'Badge Background', default: '#064E3B' },
      { id: 'textColor', type: 'color', label: 'Badge Text Color', default: '#34D399' },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 48, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      text: 'Limited Edition — Only 50 Individual Pieces Numbered',
      badge: 'NEW',
      linkUrl: '/collections/all',
      bgColor: '#064E3B',
      textColor: '#34D399',
      alignment: 'center',
      marginBottom: 16,
    },
  },

  'custom-html': {
    type: 'custom-html',
    name: 'Custom HTML',
    category: 'text',
    description: 'Safely sanitized HTML embed container.',
    icon: 'Code',
    settings: [
      {
        id: 'html',
        type: 'html',
        label: 'HTML Content',
        default: '<div class="p-4 border border-emerald-200 bg-emerald-50 rounded-lg text-xs text-emerald-900 text-center font-medium">Verified Ethical Studio Production 🌿</div>',
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      html: '<div class="p-4 border border-emerald-200 bg-emerald-50 rounded-lg text-xs text-emerald-900 text-center font-medium">Verified Ethical Studio Production 🌿</div>',
      marginBottom: 16,
    },
  },

  // -------------------------------------------------------------
  // MEDIA BLOCKS
  // -------------------------------------------------------------
  'image': {
    type: 'image',
    name: 'Image',
    category: 'media',
    description: 'High-resolution photography with customizable aspect ratio and radius.',
    icon: 'Image',
    settings: [
      { id: 'imageUrl', type: 'image', label: 'Image URL', default: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1400&q=80' },
      { id: 'altText', type: 'text', label: 'Alt Text (SEO & Accessibility)', default: 'Minimalist craftsmanship ceramic piece' },
      {
        id: 'width',
        type: 'select',
        label: 'Image Width',
        default: 'w-full',
        options: [
          { label: 'One Third (33%)', value: 'w-1/3' },
          { label: 'Half (50%)', value: 'w-1/2' },
          { label: 'Two Thirds (66%)', value: 'w-2/3' },
          { label: 'Three Quarters (75%)', value: 'w-3/4' },
          { label: 'Full Width (100%)', value: 'w-full' },
        ],
      },
      {
        id: 'aspectRatio',
        type: 'select',
        label: 'Aspect Ratio',
        default: 'aspect-16/9',
        options: [
          { label: 'Natural / Auto', value: 'aspect-auto' },
          { label: 'Square (1:1)', value: 'aspect-square' },
          { label: 'Cinematic (16:9)', value: 'aspect-16/9' },
          { label: 'Classic (4:3)', value: 'aspect-4/3' },
          { label: 'Portrait (3:4)', value: 'aspect-3/4' },
        ],
      },
      {
        id: 'borderRadius',
        type: 'select',
        label: 'Border Radius',
        default: 'rounded-xl',
        options: [
          { label: 'Sharp (0px)', value: 'rounded-none' },
          { label: 'Subtle (6px)', value: 'rounded-md' },
          { label: 'Standard (12px)', value: 'rounded-xl' },
          { label: 'Large (24px)', value: 'rounded-2xl' },
          { label: 'Pill / Full', value: 'rounded-full' },
        ],
      },
      { id: 'linkUrl', type: 'url', label: 'Optional Click Link', default: '' },
      { id: 'caption', type: 'text', label: 'Optional Caption', default: '' },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      imageUrl: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1400&q=80',
      altText: 'Minimalist craftsmanship ceramic piece',
      width: 'w-full',
      aspectRatio: 'aspect-16/9',
      borderRadius: 'rounded-xl',
      linkUrl: '',
      caption: '',
      alignment: 'center',
      marginBottom: 24,
    },
  },

  'video': {
    type: 'video',
    name: 'Video',
    category: 'media',
    description: 'Embedded MP4 or streaming video with autoplay and looping.',
    icon: 'Video',
    settings: [
      { id: 'videoUrl', type: 'url', label: 'Video URL (MP4 / WebM)', default: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-potter-shaping-clay-on-a-wheel-41484-large.mp4' },
      { id: 'posterImage', type: 'image', label: 'Poster Fallback Image', default: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80' },
      { id: 'autoplay', type: 'checkbox', label: 'Autoplay (Muted)', default: true },
      { id: 'loop', type: 'checkbox', label: 'Loop Video', default: true },
      { id: 'controls', type: 'checkbox', label: 'Show Player Controls', default: true },
      {
        id: 'borderRadius',
        type: 'select',
        label: 'Corner Radius',
        default: 'rounded-xl',
        options: [
          { label: 'Sharp', value: 'rounded-none' },
          { label: 'Rounded (12px)', value: 'rounded-xl' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-potter-shaping-clay-on-a-wheel-41484-large.mp4',
      posterImage: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80',
      autoplay: true,
      loop: true,
      controls: true,
      borderRadius: 'rounded-xl',
      marginBottom: 24,
    },
  },

  'icon': {
    type: 'icon',
    name: 'Icon',
    category: 'media',
    description: 'Standalone or framed icon from our curated vector library.',
    icon: 'Sparkles',
    settings: [
      {
        id: 'iconName',
        type: 'select',
        label: 'Select Icon',
        default: 'Sparkles',
        options: [
          { label: 'Sparkles / Luxe', value: 'Sparkles' },
          { label: 'Star / Rating', value: 'Star' },
          { label: 'Shield / Security', value: 'Shield' },
          { label: 'Truck / Delivery', value: 'Truck' },
          { label: 'Award / Excellence', value: 'Award' },
          { label: 'Heart / Passion', value: 'Heart' },
          { label: 'Check / Verified', value: 'Check' },
          { label: 'Clock / Timeless', value: 'Clock' },
          { label: 'Shopping Bag', value: 'ShoppingBag' },
        ],
      },
      {
        id: 'size',
        type: 'select',
        label: 'Icon Size',
        default: 'w-6 h-6',
        options: [
          { label: 'Small (20px)', value: 'w-5 h-5' },
          { label: 'Medium (28px)', value: 'w-7 h-7' },
          { label: 'Large (40px)', value: 'w-10 h-10' },
          { label: 'Extra Large (56px)', value: 'w-14 h-14' },
        ],
      },
      { id: 'iconColor', type: 'color', label: 'Icon Color', default: '#10B981' },
      {
        id: 'shape',
        type: 'select',
        label: 'Background Frame Shape',
        default: 'circle',
        options: [
          { label: 'None (Plain Icon)', value: 'none' },
          { label: 'Circle Frame', value: 'circle' },
          { label: 'Rounded Square Frame', value: 'rounded-square' },
        ],
      },
      { id: 'frameBgColor', type: 'color', label: 'Frame Background Color', default: '#ECFDF5' },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 48, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      iconName: 'Sparkles',
      size: 'w-7 h-7',
      iconColor: '#10B981',
      shape: 'circle',
      frameBgColor: '#ECFDF5',
      alignment: 'center',
      marginBottom: 16,
    },
  },

  'logo': {
    type: 'logo',
    name: 'Logo / Badge',
    category: 'media',
    description: 'Publication or accreditation logo with external link.',
    icon: 'Award',
    settings: [
      { id: 'imageUrl', type: 'image', label: 'Logo Image URL', default: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80' },
      { id: 'brandName', type: 'text', label: 'Brand Name', default: 'Wallpaper*' },
      { id: 'linkUrl', type: 'url', label: 'Optional Link', default: '' },
      { id: 'maxHeight', type: 'range', label: 'Max Height (px)', default: 36, min: 20, max: 80, step: 4, unit: 'px' },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 48, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80',
      brandName: 'Wallpaper*',
      linkUrl: '',
      maxHeight: 36,
      marginBottom: 16,
    },
  },

  // -------------------------------------------------------------
  // ACTION BLOCKS
  // -------------------------------------------------------------
  'button': {
    type: 'button',
    name: 'Button',
    category: 'action',
    description: 'Call-to-action button with custom styling, hover states, and destinations.',
    icon: 'MousePointerClick',
    settings: [
      { id: 'text', type: 'text', label: 'Button Text', default: 'Explore Studio Catalog', dynamicSource: true },
      { id: 'linkUrl', type: 'url', label: 'Link Destination', default: '/collections/all' },
      {
        id: 'style',
        type: 'select',
        label: 'Button Style',
        default: 'primary',
        options: [
          { label: 'Primary Solid', value: 'primary' },
          { label: 'Secondary / Outlined', value: 'secondary' },
          { label: 'Ghost / Subtle', value: 'ghost' },
          { label: 'Emerald Accent', value: 'accent' },
        ],
      },
      { id: 'bgColor', type: 'color', label: 'Custom Background', default: '#111827' },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#FFFFFF' },
      {
        id: 'borderRadius',
        type: 'select',
        label: 'Corner Radius',
        default: 'rounded-md',
        options: [
          { label: 'Sharp (0px)', value: 'rounded-none' },
          { label: 'Rounded (6px)', value: 'rounded-md' },
          { label: 'Large (12px)', value: 'rounded-xl' },
          { label: 'Pill / Capsule', value: 'rounded-full' },
        ],
      },
      {
        id: 'size',
        type: 'select',
        label: 'Size',
        default: 'medium',
        options: [
          { label: 'Small (Compact)', value: 'small' },
          { label: 'Medium (Standard)', value: 'medium' },
          { label: 'Large (Spacious)', value: 'large' },
        ],
      },
      { id: 'fullWidth', type: 'checkbox', label: 'Full Width', default: false },
      { id: 'openInNewTab', type: 'checkbox', label: 'Open in New Tab', default: false },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      text: 'Explore Studio Catalog',
      linkUrl: '/collections/all',
      style: 'primary',
      bgColor: '#111827',
      textColor: '#FFFFFF',
      borderRadius: 'rounded-md',
      size: 'medium',
      fullWidth: false,
      openInNewTab: false,
      alignment: 'center',
      marginBottom: 16,
    },
  },

  'secondary-button': {
    type: 'secondary-button',
    name: 'Secondary Button',
    category: 'action',
    description: 'Outlined alternative action button for secondary paths.',
    icon: 'CornerDownRight',
    settings: [
      { id: 'text', type: 'text', label: 'Button Text', default: 'Read Design Monograph' },
      { id: 'linkUrl', type: 'url', label: 'Link URL', default: '/pages/about-us' },
      { id: 'textColor', type: 'color', label: 'Text Color', default: '#111827' },
      { id: 'borderColor', type: 'color', label: 'Border Color', default: '#E5E7EB' },
      {
        id: 'borderRadius',
        type: 'select',
        label: 'Corner Radius',
        default: 'rounded-md',
        options: [
          { label: 'Sharp', value: 'rounded-none' },
          { label: 'Rounded (6px)', value: 'rounded-md' },
          { label: 'Pill', value: 'rounded-full' },
        ],
      },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 48, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      text: 'Read Design Monograph',
      linkUrl: '/pages/about-us',
      textColor: '#111827',
      borderColor: '#E5E7EB',
      borderRadius: 'rounded-md',
      alignment: 'center',
      marginBottom: 16,
    },
  },

  'link': {
    type: 'link',
    name: 'Text Link',
    category: 'action',
    description: 'Minimal text link with animated underline.',
    icon: 'ExternalLink',
    settings: [
      { id: 'text', type: 'text', label: 'Link Label', default: 'Learn more about our materials →' },
      { id: 'linkUrl', type: 'url', label: 'URL', default: '/pages/about-us' },
      { id: 'textColor', type: 'color', label: 'Color', default: '#111827' },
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
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 16, min: 0, max: 48, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      text: 'Learn more about our materials →',
      linkUrl: '/pages/about-us',
      textColor: '#111827',
      alignment: 'center',
      marginBottom: 16,
    },
  },

  // -------------------------------------------------------------
  // LAYOUT BLOCKS
  // -------------------------------------------------------------
  'columns': {
    type: 'columns',
    name: 'Multi-Column Row',
    category: 'layout',
    description: 'Two or three equal columns pairing typography with visuals.',
    icon: 'Columns',
    settings: [
      {
        id: 'columnCount',
        type: 'select',
        label: 'Number of Columns',
        default: '2',
        options: [
          { label: '2 Columns', value: '2' },
          { label: '3 Columns', value: '3' },
        ],
      },
      { id: 'col1Title', type: 'text', label: 'Col 1: Title', default: 'Sensory Tactility' },
      { id: 'col1Text', type: 'textarea', label: 'Col 1: Body', default: 'Hand-finished matte glaze formulated to develop rich patina over years of daily handling.' },
      { id: 'col2Title', type: 'text', label: 'Col 2: Title', default: 'Architectural Alloys' },
      { id: 'col2Text', type: 'textarea', label: 'Col 2: Body', default: 'Aero-grade aluminum components milled with 10-micron precision tolerances.' },
      { id: 'col3Title', type: 'text', label: 'Col 3: Title', default: 'Carbon Neutral Delivery' },
      { id: 'col3Text', type: 'textarea', label: 'Col 3: Body', default: 'All orders packaged in 100% biodegradable unbleached pulp cartons.' },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 32, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      columnCount: '2',
      col1Title: 'Sensory Tactility',
      col1Text: 'Hand-finished matte glaze formulated to develop rich patina over years of daily handling.',
      col2Title: 'Architectural Alloys',
      col2Text: 'Aero-grade aluminum components milled with 10-micron precision tolerances.',
      col3Title: 'Carbon Neutral Delivery',
      col3Text: 'All orders packaged in 100% biodegradable unbleached pulp cartons.',
      marginBottom: 32,
    },
  },

  'spacer': {
    type: 'spacer',
    name: 'Spacer',
    category: 'layout',
    description: 'Empty vertical space to adjust breathing room between blocks.',
    icon: 'Maximize2',
    settings: [
      { id: 'height', type: 'range', label: 'Height (px)', default: 32, min: 8, max: 120, step: 8, unit: 'px' },
    ],
    defaultSettings: {
      height: 32,
    },
  },

  'divider': {
    type: 'divider',
    name: 'Divider Line',
    category: 'layout',
    description: 'Horizontal subtle rule separating content regions.',
    icon: 'Minus',
    settings: [
      {
        id: 'style',
        type: 'select',
        label: 'Line Style',
        default: 'solid',
        options: [
          { label: 'Solid Line', value: 'solid' },
          { label: 'Dashed Line', value: 'dashed' },
          { label: 'Dotted Line', value: 'dotted' },
        ],
      },
      { id: 'color', type: 'color', label: 'Line Color', default: '#E5E7EB' },
      {
        id: 'width',
        type: 'select',
        label: 'Line Width',
        default: 'w-full',
        options: [
          { label: 'Quarter (25%)', value: 'w-1/4' },
          { label: 'Half (50%)', value: 'w-1/2' },
          { label: 'Three Quarters (75%)', value: 'w-3/4' },
          { label: 'Full Width (100%)', value: 'w-full' },
        ],
      },
      { id: 'margin', type: 'range', label: 'Vertical Margin (px)', default: 24, min: 8, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      style: 'solid',
      color: '#E5E7EB',
      width: 'w-full',
      margin: 24,
    },
  },

  // -------------------------------------------------------------
  // STORE DATA BLOCKS
  // -------------------------------------------------------------
  'product-card': {
    type: 'product-card',
    name: 'Product Card',
    category: 'store_data',
    description: 'Live interactive product card showing image, title, price, and add-to-bag button.',
    icon: 'ShoppingBag',
    settings: [
      { id: 'title', type: 'text', label: 'Product Title', default: 'Minimal Ceramic Chronograph 01', dynamicSource: true },
      { id: 'vendor', type: 'text', label: 'Vendor / Studio', default: 'AURA STUDIO' },
      { id: 'price', type: 'text', label: 'Price Display', default: '$295.00' },
      { id: 'compareAtPrice', type: 'text', label: 'Compare at Price', default: '$350.00' },
      { id: 'imageUrl', type: 'image', label: 'Image URL', default: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80' },
      { id: 'productUrl', type: 'url', label: 'Product Link', default: '/collections/all' },
      { id: 'showRating', type: 'checkbox', label: 'Show Star Rating', default: true },
      { id: 'showQuickAdd', type: 'checkbox', label: 'Show Quick Add Button', default: true },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      title: 'Minimal Ceramic Chronograph 01',
      vendor: 'AURA STUDIO',
      price: '$295.00',
      compareAtPrice: '$350.00',
      imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
      productUrl: '/collections/all',
      showRating: true,
      showQuickAdd: true,
      marginBottom: 24,
    },
  },

  'collection-card': {
    type: 'collection-card',
    name: 'Collection Card',
    category: 'store_data',
    description: 'Category card with image overlay linking to a product collection.',
    icon: 'Layers',
    settings: [
      { id: 'title', type: 'text', label: 'Collection Name', default: 'Ceramics & Homeware', dynamicSource: true },
      { id: 'subtitle', type: 'text', label: 'Subtitle / Item Count', default: '14 Objects' },
      { id: 'imageUrl', type: 'image', label: 'Image URL', default: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80' },
      { id: 'linkUrl', type: 'url', label: 'Collection Link', default: '/collections/all' },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      title: 'Ceramics & Homeware',
      subtitle: '14 Objects',
      imageUrl: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80',
      linkUrl: '/collections/all',
      marginBottom: 24,
    },
  },

  'image-with-text': {
    type: 'image-with-text',
    name: 'Image with Text',
    category: 'media',
    description: 'Side-by-side featured imagery with companion editorial headline, paragraph, and link.',
    icon: 'Image',
    settings: [
      { id: 'heading', type: 'text', label: 'Heading', default: 'Handcrafted Heritage', dynamicSource: true },
      { id: 'content', type: 'textarea', label: 'Paragraph Text', default: 'Each piece is hand-thrown on the wheel using locally harvested stoneware clay and fired in wood kilns.' },
      { id: 'imageUrl', type: 'image', label: 'Image URL', default: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80' },
      {
        id: 'imagePosition',
        type: 'select',
        label: 'Image Position',
        default: 'left',
        options: [
          { label: 'Image Left, Text Right', value: 'left' },
          { label: 'Text Left, Image Right', value: 'right' },
        ],
      },
      { id: 'buttonText', type: 'text', label: 'Button Label', default: 'Read Our Story' },
      { id: 'buttonLink', type: 'url', label: 'Button Link', default: '/pages/about' },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 32, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      heading: 'Handcrafted Heritage',
      content: 'Each piece is hand-thrown on the wheel using locally harvested stoneware clay and fired in wood kilns.',
      imageUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80',
      imagePosition: 'left',
      buttonText: 'Read Our Story',
      buttonLink: '/pages/about',
      marginBottom: 32,
    },
  },

  'cta': {
    type: 'cta',
    name: 'Call to Action',
    category: 'action',
    description: 'High-impact conversion box with headline, description, and prominent action button.',
    icon: 'Megaphone',
    settings: [
      { id: 'headline', type: 'text', label: 'Headline', default: 'Join the Collector Society' },
      { id: 'subtext', type: 'textarea', label: 'Subtext', default: 'Receive early private access to archival releases and seasonal studio tours.' },
      { id: 'buttonText', type: 'text', label: 'Button Text', default: 'Request Invitation' },
      { id: 'buttonLink', type: 'url', label: 'Button Link', default: '/pages/contact' },
      {
        id: 'themeStyle',
        type: 'select',
        label: 'Box Style',
        default: 'dark',
        options: [
          { label: 'Dark Slate Premium', value: 'dark' },
          { label: 'Subtle Warm Neutral', value: 'neutral' },
          { label: 'Outlined Minimal', value: 'outline' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 32, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      headline: 'Join the Collector Society',
      subtext: 'Receive early private access to archival releases and seasonal studio tours.',
      buttonText: 'Request Invitation',
      buttonLink: '/pages/contact',
      themeStyle: 'dark',
      marginBottom: 32,
    },
  },

  'container': {
    type: 'container',
    name: 'Container Box',
    category: 'layout',
    description: 'Stylized wrapper container with custom padding, background color, and border radius.',
    icon: 'Maximize2',
    settings: [
      {
        id: 'maxWidth',
        type: 'select',
        label: 'Max Width',
        default: 'max-w-4xl',
        options: [
          { label: 'Compact (768px)', value: 'max-w-3xl' },
          { label: 'Standard (896px)', value: 'max-w-4xl' },
          { label: 'Wide (1024px)', value: 'max-w-5xl' },
          { label: 'Full Width', value: 'w-full' },
        ],
      },
      {
        id: 'padding',
        type: 'select',
        label: 'Inner Padding',
        default: 'p-8',
        options: [
          { label: 'Small (16px)', value: 'p-4' },
          { label: 'Medium (32px)', value: 'p-8' },
          { label: 'Large (48px)', value: 'p-12' },
        ],
      },
      { id: 'backgroundColor', type: 'color', label: 'Background Color', default: '#F8FAFC' },
      {
        id: 'borderRadius',
        type: 'select',
        label: 'Corner Radius',
        default: 'rounded-xl',
        options: [
          { label: 'None', value: 'rounded-none' },
          { label: 'Subtle (8px)', value: 'rounded-lg' },
          { label: 'Standard (12px)', value: 'rounded-xl' },
          { label: 'Rounded (24px)', value: 'rounded-3xl' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      maxWidth: 'max-w-4xl',
      padding: 'p-8',
      backgroundColor: '#F8FAFC',
      borderRadius: 'rounded-xl',
      marginBottom: 24,
    },
  },

  'row': {
    type: 'row',
    name: 'Flex Row',
    category: 'layout',
    description: 'Horizontal flex row aligning multiple child elements side by side.',
    icon: 'Columns',
    settings: [
      {
        id: 'justify',
        type: 'select',
        label: 'Alignment / Justify',
        default: 'justify-center',
        options: [
          { label: 'Center', value: 'justify-center' },
          { label: 'Left / Start', value: 'justify-start' },
          { label: 'Right / End', value: 'justify-end' },
          { label: 'Space Between', value: 'justify-between' },
        ],
      },
      {
        id: 'gap',
        type: 'select',
        label: 'Spacing Gap',
        default: 'gap-4',
        options: [
          { label: 'Small (8px)', value: 'gap-2' },
          { label: 'Standard (16px)', value: 'gap-4' },
          { label: 'Wide (24px)', value: 'gap-6' },
          { label: 'Large (32px)', value: 'gap-8' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      justify: 'justify-center',
      gap: 'gap-4',
      marginBottom: 24,
    },
  },

  'grid': {
    type: 'grid',
    name: 'Grid Layout',
    category: 'layout',
    description: 'Responsive multi-column CSS grid for cards, icons, and structured content.',
    icon: 'Grid',
    settings: [
      {
        id: 'columns',
        type: 'select',
        label: 'Grid Columns',
        default: 'grid-cols-2 md:grid-cols-3',
        options: [
          { label: '2 Columns', value: 'grid-cols-1 md:grid-cols-2' },
          { label: '3 Columns', value: 'grid-cols-1 md:grid-cols-3' },
          { label: '4 Columns', value: 'grid-cols-2 md:grid-cols-4' },
        ],
      },
      {
        id: 'gap',
        type: 'select',
        label: 'Grid Gap',
        default: 'gap-6',
        options: [
          { label: 'Small (16px)', value: 'gap-4' },
          { label: 'Medium (24px)', value: 'gap-6' },
          { label: 'Large (32px)', value: 'gap-8' },
        ],
      },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      columns: 'grid-cols-1 md:grid-cols-3',
      gap: 'gap-6',
      marginBottom: 24,
    },
  },

  'product': {
    type: 'product',
    name: 'Product Feature',
    category: 'store_data',
    description: 'Dynamic single-product highlight featuring title, live price, and direct purchase link.',
    icon: 'ShoppingBag',
    settings: [
      { id: 'title', type: 'text', label: 'Product Name', default: 'Hand-Carved Stone Dish', dynamicSource: true },
      { id: 'price', type: 'text', label: 'Price', default: '$140.00' },
      { id: 'compareAtPrice', type: 'text', label: 'Compare at Price', default: '$165.00' },
      { id: 'linkUrl', type: 'url', label: 'Product Page URL', default: '/collections/all' },
      { id: 'showBadge', type: 'checkbox', label: 'Show "In Stock" Badge', default: true },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      title: 'Hand-Carved Stone Dish',
      price: '$140.00',
      compareAtPrice: '$165.00',
      linkUrl: '/collections/all',
      showBadge: true,
      marginBottom: 24,
    },
  },

  'collection': {
    type: 'collection',
    name: 'Collection Showcase',
    category: 'store_data',
    description: 'Dynamic collection link badge with title and count indicator.',
    icon: 'FolderOpen',
    settings: [
      { id: 'title', type: 'text', label: 'Collection Name', default: 'Lighting & Atmosphere', dynamicSource: true },
      { id: 'count', type: 'text', label: 'Object Count', default: '8 Pieces' },
      { id: 'linkUrl', type: 'url', label: 'Link URL', default: '/collections/all' },
      { id: 'marginBottom', type: 'range', label: 'Bottom Margin (px)', default: 24, min: 0, max: 64, step: 4, unit: 'px' },
    ],
    defaultSettings: {
      title: 'Lighting & Atmosphere',
      count: '8 Pieces',
      linkUrl: '/collections/all',
      marginBottom: 24,
    },
  },
};

/**
 * Helper: Retrieve block definition by type
 */
export function getBlockDefinition(type: string): BlockDefinition | undefined {
  return BLOCK_REGISTRY[type];
}

/**
 * Helper: Create fresh block instance with defaults and a stable unique ID
 */
export function createDefaultBlockInstance(type: string): Record<string, any> {
  const blockDef = BLOCK_REGISTRY[type];
  const uniqueId = `block-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`;
  return {
    id: uniqueId,
    type,
    isVisible: true,
    ...(blockDef ? blockDef.defaultSettings : {}),
  };
}

