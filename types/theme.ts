export type SettingType =
  | 'text'
  | 'textarea'
  | 'richtext'
  | 'image'
  | 'video'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'range'
  | 'number'
  | 'color'
  | 'url'
  | 'alignment'
  | 'font'
  | 'collection_select'
  | 'product_select'
  | 'html';

export interface SettingField {
  id: string;
  type: SettingType;
  label: string;
  default?: any;
  options?: Array<{ label: string; value: string }>;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  placeholder?: string;
  helpText?: string;
  dynamicSource?: boolean; // Can connect to dynamic store data (e.g. {{product.title}})
}

export interface BlockSchema {
  type: string;
  name: string;
  icon?: string;
  settings: SettingField[];
  max?: number;
}

export interface SectionDefinition {
  type: string;
  name: string;
  category?: 'Header' | 'Hero & Banners' | 'Products & Collections' | 'Text & Media' | 'Social & Trust' | 'Page Content' | 'Footer' | 'Custom';
  description: string;
  icon: string;
  settings: SettingField[];
  blocks?: BlockSchema | BlockSchema[];
  defaultSettings: Record<string, any>;
  defaultBlocks?: Array<{
    id?: string;
    type?: string;
    [key: string]: any;
  }>;
  supportedPages?: string[]; // e.g. ['all'] or ['home', 'product', 'collection']
  isFixed?: boolean; // Marks fixed shell components (Header, Announcement Bar, Footer) that shouldn't appear in body section picker
  isDeprecated?: boolean; // Marks deprecated sections hidden from the Add Section catalog
}

export interface SectionBlockInstance {
  id: string;
  type: string;
  settings: Record<string, any>;
  isVisible?: boolean;
}

export interface FlexibleElement {
  id: string;
  type: string; // 'heading' | 'subheading' | 'text' | 'image' | 'button' | 'video' | 'icon' | 'divider' | 'spacer' | 'custom-html' | string;
  settings: Record<string, any>;
  isVisible?: boolean;
}

export interface FlexibleColumn {
  id: string;
  type?: 'column';
  title?: string;
  width?: string; // '100%', '75%', '66.66%', '50%', '33.33%', '30%', '25%', '20%', 'auto', or '300px'
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: string;
  minWidth?: string;
  maxWidth?: string;
  verticalAlign?: 'start' | 'center' | 'end' | 'between' | 'stretch' | string;
  horizontalAlign?: 'start' | 'center' | 'end' | string;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | string;
  bgColor?: string;
  bgImage?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | string;
  margin?: string;
  border?: 'none' | 'subtle' | 'card' | 'solid' | string;
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full' | string;
  boxShadow?: 'none' | 'sm' | 'md' | 'lg' | string;
  cardStyle?: string;
  zIndex?: number;
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
  customClass?: string;
  visibility?: {
    desktop?: boolean;
    tablet?: boolean;
    mobile?: boolean;
  };
  settings?: Record<string, any>;
  elements: FlexibleElement[];
}

export interface FlexibleSectionSettings {
  heading?: string;
  subheading?: string;
  sectionWidth?: 'page' | 'wide' | 'full' | 'narrow' | 'custom' | string;
  customWidth?: string;
  layout?: 'row' | 'stack' | 'grid' | string;
  columnGap?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | string;
  rowGap?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | string;
  horizontalAlign?: 'center' | 'start' | 'end' | 'between' | 'around' | string;
  verticalAlign?: 'stretch' | 'start' | 'center' | 'end' | string;
  minHeight?: 'auto' | 'min-h-[400px]' | 'min-h-[600px]' | 'min-h-[80vh]' | 'min-h-screen' | string;
  paddingY?: 'py-0' | 'py-6' | 'py-12' | 'py-16' | 'py-24' | 'py-32' | string;
  paddingX?: string;
  margin?: string;
  bgColor?: string;
  bgImage?: string;
  bgPosition?: 'center' | 'top' | 'bottom' | string;
  bgSize?: 'cover' | 'contain' | 'auto' | string;
  bgRepeat?: 'no-repeat' | 'repeat' | string;
  overlayOpacity?: number;
  border?: 'none' | 'top-bottom' | 'full' | string;
  borderRadius?: 'none' | 'rounded-xl' | 'rounded-2xl' | 'rounded-3xl' | string;
  boxShadow?: 'none' | 'sm' | 'md' | 'lg' | string;
  cardStyle?: string;
  mobileLayout?: 'stack' | 'scroll' | 'row' | string;
  reverseOnMobile?: boolean;
  [key: string]: any;
}

export interface ThemeSectionInstance {
  id: string;
  templateId?: string | null;
  sectionId: string;
  sectionType: string;
  position: number;
  isVisible: boolean;
  settings: Record<string, any>;
  blocks?: Array<Record<string, any>>;
}

export interface PageTemplateInstance {
  id: string;
  themeId: string;
  pageType: 'home' | 'product' | 'collection' | 'cart' | 'search' | 'page' | 'account' | 'blog' | '404' | 'order-confirmation' | string;
  name: string;
  handle: string;
  isDefault: boolean;
  sections?: ThemeSectionInstance[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomSectionTemplateInstance {
  id: string;
  name: string;
  handle: string;
  category: string;
  description?: string | null;
  icon: string;
  schema: {
    settings: SettingField[];
    blocks?: BlockSchema[];
  };
  defaultSettings: Record<string, any>;
  defaultBlocks?: Array<Record<string, any>>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ThemeVersionInstance {
  id: string;
  themeId: string;
  versionName: string;
  notes?: string | null;
  snapshot: any;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  link?: string;
}

export interface HeaderBlock {
  id: string;
  type: 'logo' | 'navigation' | 'search' | 'actions' | 'button' | string;
  settings?: Record<string, any>;
}

export interface SocialMediaLink {
  id: string;
  platform: 'instagram' | 'twitter' | 'facebook' | 'youtube' | 'tiktok' | 'linkedin' | 'github' | 'whatsapp' | 'telegram' | 'discord' | 'website' | string;
  url: string;
  label?: string;
}

export interface FooterColumnItem {
  id: string;
  type: 'heading' | 'text' | 'menu' | 'newsletter' | 'socials' | 'contact' | 'logo' | 'button' | string;
  settings?: Record<string, any>;
}

export interface FooterColumnBlock {
  id: string;
  title?: string;
  span?: number; // 1 or 2 grid columns
  type?: string;
  settings?: Record<string, any>;
  blocks?: FooterColumnItem[];
}

export interface ThemeSettingsConfig {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  borderRadius: string;
  containerWidth: string;
  announcementSettings: {
    enabled: boolean;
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
  headerSettings: {
    sticky: boolean;
    transparent: boolean;
    logoText?: string;
    logoWidth?: number;
    logoUrl?: string;
    showSearch?: boolean;
    showAccount?: boolean;
    showCart?: boolean;
    menuHandle?: string;
    blocks?: HeaderBlock[];
  };
  productCardStyle: {
    imageRatio: 'square' | 'portrait' | 'landscape';
    showRating: boolean;
    showQuickAdd: boolean;
    showVendor: boolean;
    showPrice?: boolean;
    showBadges?: boolean;
  };
  footerSettings: {
    showNewsletter?: boolean;
    showSocials?: boolean;
    showPaymentBadges?: boolean;
    paymentBadgesTitle?: string;
    paymentMethods?: string[];
    customPaymentBadges?: Array<{ id: string; name: string; imageUrl?: string }>;
    paymentBadgeStyle?: 'color' | 'mono' | 'outline' | 'minimal';
    copyrightText?: string;
    bgColor?: string;
    textColor?: string;
    columns?: FooterColumnBlock[];
  };
  buttonStyle?: {
    shape?: 'rounded' | 'square' | 'pill';
    hoverEffect?: 'lift' | 'glow' | 'darken';
    fontWeight?: 'normal' | 'medium' | 'semibold' | 'bold';
  };
  layoutSpacing?: {
    sectionGap?: 'compact' | 'medium' | 'spacious';
    pagePadding?: 'narrow' | 'normal' | 'wide';
  };
  customCss?: string;
}

export interface ThemeFullPayload {
  themeId: string;
  themeName: string;
  isCurrent: boolean;
  isDraft: boolean;
  settings: ThemeSettingsConfig;
  templates: PageTemplateInstance[];
  activeTemplateId: string;
  sections: ThemeSectionInstance[];
  customSections: CustomSectionTemplateInstance[];
  versions: ThemeVersionInstance[];
}
