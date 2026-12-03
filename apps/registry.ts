export type AppIconName =
  | 'ListFilter'
  | 'MessageCircle'
  | 'SlidersHorizontal'
  | 'Sparkles'
  | 'Package'
  | 'BarChart3'
  | 'Globe';

export interface AppDefinition {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: 'Storefront' | 'Admin';
  pricing?: string;
  version: string;
  developer: string;
  iconName: AppIconName;
  href: string;
  permission: string;
  features: string[];
}

export const APP_CATALOG: AppDefinition[] = [
  {
    slug: 'storefront-filters',
    name: 'Store Filters',
    tagline: 'Search, collection filters & product discovery',
    description:
      'Customize storefront collection filters, price range sliders, sorting options, live search bar behavior, and featured discovery collections.',
    category: 'Storefront',
    pricing: 'Free',
    version: '1.0.0',
    developer: 'Emartly',
    iconName: 'ListFilter',
    href: '/admin/apps/storefront-filters',
    permission: 'filters:view',
    features: [
      'Collection attribute, tag & price range filters',
      'Live search bar & instant product suggestions',
      'Custom sort options & stock availability toggles',
    ],
  },
  {
    slug: 'whatsapp-chat',
    name: 'WhatsApp Chat',
    tagline: 'Floating WhatsApp chat button for your storefront',
    description:
      'Add a customizable floating WhatsApp chat button to your storefront with prefilled greeting messages, multiple button styles, placement controls, and device visibility.',
    category: 'Storefront',
    pricing: 'Free',
    version: '1.0.0',
    developer: 'Emartly',
    iconName: 'MessageCircle',
    href: '/admin/apps/whatsapp-chat',
    permission: 'settings:view',
    features: [
      'Three button styles: Circle Icon, Text Pill, or Agent Avatar',
      'Prefilled custom greeting message with {{ current_url }} variable',
      'Bottom-left or bottom-right placement with spacing & device controls',
    ],
  },
];

export function getAppBySlug(slug: string): AppDefinition | undefined {
  return APP_CATALOG.find((app) => app.slug === slug);
}
