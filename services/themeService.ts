import prisma from '@/lib/database/prisma';
import { SECTION_REGISTRY } from './themeRegistry';
import {
  ThemeSettingsConfig,
  ThemeSectionInstance,
  PageTemplateInstance,
  CustomSectionTemplateInstance,
  ThemeVersionInstance,
  ThemeFullPayload,
} from '@/types/theme';

export interface ThemePresetDefinition {
  key: string;
  name: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  borderRadius: string;
}

export const THEME_PRESETS: ThemePresetDefinition[] = [
  {
    key: 'dawn',
    name: 'Modern Dawn',
    tagline: 'Clean editorial minimalism with crisp typography and balanced spacing.',
    primaryColor: '#0F172A',
    secondaryColor: '#475569',
    backgroundColor: '#FFFFFF',
    textColor: '#0F172A',
    accentColor: '#10B981',
    headingFont: 'Inter',
    bodyFont: 'Inter',
    borderRadius: '0.5rem',
  },
  {
    key: 'atelier',
    name: 'Atelier Luxury',
    tagline: 'Warm luxury palette with refined serif headings for fashion & lifestyle.',
    primaryColor: '#1C1917',
    secondaryColor: '#78716C',
    backgroundColor: '#FAF9F6',
    textColor: '#1C1917',
    accentColor: '#B45309',
    headingFont: 'Playfair Display',
    bodyFont: 'Inter',
    borderRadius: '0.25rem',
  },
  {
    key: 'vanguard',
    name: 'Vanguard Tech',
    tagline: 'High-contrast modern commerce built for electronics & gear.',
    primaryColor: '#09090B',
    secondaryColor: '#52525B',
    backgroundColor: '#FFFFFF',
    textColor: '#09090B',
    accentColor: '#2563EB',
    headingFont: 'Plus Jakarta Sans',
    bodyFont: 'Inter',
    borderRadius: '0.75rem',
  },
  {
    key: 'botanical',
    name: 'Botanical Organic',
    tagline: 'Earthy forest tones and soft rounded cards for wellness & beauty.',
    primaryColor: '#14532D',
    secondaryColor: '#4D7C0F',
    backgroundColor: '#FBFDFB',
    textColor: '#1A2E1A',
    accentColor: '#D97706',
    headingFont: 'DM Sans',
    bodyFont: 'DM Sans',
    borderRadius: '1rem',
  },
  {
    key: 'pop-studio',
    name: 'Pop Studio',
    tagline: 'Bold streetwear aesthetic with vibrant rose accents and sharp edges.',
    primaryColor: '#18181B',
    secondaryColor: '#71717A',
    backgroundColor: '#FFFFFF',
    textColor: '#18181B',
    accentColor: '#E11D48',
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    borderRadius: '0.375rem',
  },
];

export const themeService = {
  /**
   * Get or initialize the active theme and ensure default templates exist.
   */
  async getActiveTheme(storeId: string) {
    let theme = await prisma.theme.findFirst({
      where: { storeId, isCurrent: true },
      include: {
        settings: true,
        templates: {
          include: {
            sections: {
              orderBy: { position: 'asc' },
            },
          },
        },
        sections: {
          where: { templateId: null },
          orderBy: { position: 'asc' },
        },
      },
    });

    if (!theme) {
      theme = await prisma.theme.create({
        data: {
          storeId,
          name: 'Modern Luxury Dawn',
          isCurrent: true,
          settings: {
            create: {
              primaryColor: '#0F172A',
              secondaryColor: '#475569',
              backgroundColor: '#FFFFFF',
              textColor: '#0F172A',
              accentColor: '#10B981',
            },
          },
        },
        include: {
          settings: true,
          templates: {
            include: {
              sections: {
                orderBy: { position: 'asc' },
              },
            },
          },
          sections: {
            where: { templateId: null },
            orderBy: { position: 'asc' },
          },
        },
      });
    }

    // Ensure default templates exist
    await this.ensureDefaultTemplates(theme.id);

    // Re-fetch with all templates and sections populated
    const populated = await prisma.theme.findUnique({
      where: { id: theme.id },
      include: {
        settings: true,
        templates: {
          orderBy: { createdAt: 'asc' },
          include: {
            sections: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    return populated!;
  },

  /**
   * Initialize standard Shopify-inspired page templates if missing.
   */
  async ensureDefaultTemplates(themeId: string) {
    const existingTemplates = await prisma.pageTemplate.findMany({
      where: { themeId },
    });

    const defaultTemplatesDefinition = [
      {
        pageType: 'home',
        name: 'Homepage',
        handle: 'index',
        isDefault: true,
        defaultSections: ['hero-slider', 'featured-collection', 'image-with-text', 'product-grid', 'testimonials', 'newsletter'],
      },
      {
        pageType: 'product',
        name: 'Default Product',
        handle: 'default-product',
        isDefault: true,
        defaultSections: ['product-information', 'related-products', 'faq-accordion'],
      },
      {
        pageType: 'collection',
        name: 'Default Collection',
        handle: 'default-collection',
        isDefault: true,
        defaultSections: ['collection-banner', 'collection-grid'],
      },
      {
        pageType: 'cart',
        name: 'Cart Page',
        handle: 'cart',
        isDefault: true,
        defaultSections: ['cart-items', 'cart-recommendations'],
      },
      {
        pageType: 'search',
        name: 'Search Page',
        handle: 'search',
        isDefault: true,
        defaultSections: ['search-header', 'search-results'],
      },
      {
        pageType: 'page',
        name: 'Default Page',
        handle: 'default-page',
        isDefault: true,
        defaultSections: ['rich-text'],
      },
    ];

    // If there were orphan sections with templateId: null, attach them to the 'index' template
    const orphanSections = await prisma.themeSection.findMany({
      where: { themeId, templateId: null },
      orderBy: { position: 'asc' },
    });

    for (const def of defaultTemplatesDefinition) {
      const exists = existingTemplates.find((t) => t.handle === def.handle);
      if (!exists) {
        const created = await prisma.pageTemplate.create({
          data: {
            themeId,
            pageType: def.pageType,
            name: def.name,
            handle: def.handle,
            isDefault: def.isDefault,
          },
        });

        if (def.handle === 'index' && orphanSections.length > 0) {
          // Attach orphan sections to homepage template
          await prisma.themeSection.updateMany({
            where: { themeId, templateId: null },
            data: { templateId: created.id },
          });
        } else {
          // Seed initial sections
          for (let i = 0; i < def.defaultSections.length; i++) {
            const secType = def.defaultSections[i];
            const reg = SECTION_REGISTRY[secType];
            if (reg) {
              await prisma.themeSection.create({
                data: {
                  themeId,
                  templateId: created.id,
                  sectionId: `${secType}-${Date.now().toString().slice(-4)}-${i}`,
                  sectionType: secType,
                  position: i,
                  isVisible: true,
                  settings: JSON.stringify(reg.defaultSettings),
                  blocks: reg.defaultBlocks ? JSON.stringify(reg.defaultBlocks) : null,
                },
              });
            }
          }
        }
      }
    }
  },

  /**
   * Fetch a specific theme by ID (ensuring default templates exist).
   */
  async getThemeById(storeId: string, themeId: string) {
    const existing = await prisma.theme.findFirst({
      where: { id: themeId, storeId },
      include: { settings: true },
    });
    if (!existing) {
      throw new Error('Theme not found');
    }

    await this.ensureDefaultTemplates(existing.id);

    const populated = await prisma.theme.findUnique({
      where: { id: existing.id },
      include: {
        settings: true,
        templates: {
          orderBy: { createdAt: 'asc' },
          include: {
            sections: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    return populated!;
  },

  /**
   * Return full theme payload for the Theme Editor.
   */
  async getFullThemeData(
    storeId: string,
    activeTemplateHandle = 'index',
    themeId?: string
  ): Promise<ThemeFullPayload> {
    const theme = themeId ? await this.getThemeById(storeId, themeId) : await this.getActiveTheme(storeId);
    const settings = theme.settings;

    const parsedSettings: ThemeSettingsConfig = {
      primaryColor: settings?.primaryColor || '#0F172A',
      secondaryColor: settings?.secondaryColor || '#475569',
      backgroundColor: settings?.backgroundColor || '#FFFFFF',
      textColor: settings?.textColor || '#0F172A',
      accentColor: settings?.accentColor || '#10B981',
      headingFont: settings?.headingFont || 'Inter',
      bodyFont: settings?.bodyFont || 'Inter',
      borderRadius: settings?.borderRadius || '0.5rem',
      containerWidth: settings?.containerWidth || '1280px',
      announcementSettings: settings?.announcementSettings
        ? JSON.parse(settings.announcementSettings)
        : {
            enabled: true,
            autoplay: true,
            speed: 5,
            showArrows: true,
            bgColor: '#0F172A',
            textColor: '#FFFFFF',
            items: [
              { id: 'ann-1', text: '✨ Complimentary worldwide shipping on all orders over $100', link: '/collections/all' },
              { id: 'ann-2', text: '🏷️ Spring 2026 Studio Collection — 15% off inaugural orders', link: '/collections/bestsellers' },
            ],
          },
      headerSettings: settings?.headerSettings
        ? JSON.parse(settings.headerSettings)
        : {
            sticky: true,
            transparent: false,
            logoWidth: 130,
            menuHandle: 'main-menu',
            blocks: [
              { id: 'h-logo', type: 'logo', settings: { logoWidth: 130 } },
              { id: 'h-nav', type: 'navigation', settings: { menuHandle: 'main-menu', alignment: 'center' } },
              { id: 'h-actions', type: 'actions', settings: { showSearch: true, showAccount: true, showCart: true } },
            ],
          },
      productCardStyle: settings?.productCardStyle
        ? JSON.parse(settings.productCardStyle)
        : { imageRatio: 'portrait', showRating: true, showQuickAdd: true, showVendor: true },
      footerSettings: settings?.footerSettings
        ? JSON.parse(settings.footerSettings)
        : {
            showPaymentBadges: true,
            bgColor: '#030712',
            textColor: '#9CA3AF',
            copyrightText: '© 2026 AURA Commerce. All rights reserved.',
            columns: [
              {
                id: 'f-brand',
                type: 'brand',
                settings: {
                  heading: 'AURA LUXE',
                  bio: 'Curated everyday essentials, precision timepieces, and tactile acoustics engineered to outlast trends.',
                  email: 'concierge@auraluxe.store',
                  address: '452 Broadway, Floor 4, New York, NY 10013',
                  showSocials: true,
                },
              },
              { id: 'f-nav-1', type: 'menu', settings: { heading: 'Navigation', menuHandle: 'main-menu' } },
              { id: 'f-nav-2', type: 'menu', settings: { heading: 'Client Service', menuHandle: 'footer-menu' } },
              { id: 'f-news', type: 'newsletter', settings: { heading: 'Studio Dispatch', subtext: 'Private invitations to limited editions and 15% off your inaugural order.', buttonText: 'Subscribe' } },
            ],
          },
      buttonStyle: (settings as any)?.buttonStyle
        ? JSON.parse((settings as any).buttonStyle)
        : { shape: 'rounded', hoverEffect: 'lift', fontWeight: 'medium' },
      layoutSpacing: (settings as any)?.layoutSpacing
        ? JSON.parse((settings as any).layoutSpacing)
        : { sectionGap: 'medium', pagePadding: 'normal' },
      customCss: settings?.customCss || '',
    };

    const templates: PageTemplateInstance[] = theme.templates.map((t) => ({
      id: t.id,
      themeId: t.themeId,
      pageType: t.pageType,
      name: t.name,
      handle: t.handle,
      isDefault: t.isDefault,
      sections: t.sections.map((s) => ({
        id: s.id,
        templateId: s.templateId,
        sectionId: s.sectionId,
        sectionType: s.sectionType,
        position: s.position,
        isVisible: s.isVisible,
        settings: s.settings ? JSON.parse(s.settings) : {},
        blocks: s.blocks ? JSON.parse(s.blocks) : [],
      })),
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    }));

    // Find active template
    const activeTemplate =
      templates.find((t) => t.handle === activeTemplateHandle) ||
      templates.find((t) => t.pageType === 'home') ||
      templates[0];

    // Fetch custom sections library
    const customSectionsDb = await prisma.customSectionTemplate.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    });

    const customSections: CustomSectionTemplateInstance[] = customSectionsDb.map((c) => ({
      id: c.id,
      name: c.name,
      handle: c.handle,
      category: c.category,
      description: c.description,
      icon: c.icon,
      schema: JSON.parse(c.schema),
      defaultSettings: JSON.parse(c.defaultSettings),
      defaultBlocks: c.defaultBlocks ? JSON.parse(c.defaultBlocks) : [],
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));

    // Fetch versions
    const versionsDb = await prisma.themeVersion.findMany({
      where: { themeId: theme.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const versions: ThemeVersionInstance[] = versionsDb.map((v) => ({
      id: v.id,
      themeId: v.themeId,
      versionName: v.versionName,
      notes: v.notes,
      snapshot: JSON.parse(v.snapshot),
      createdAt: v.createdAt.toISOString(),
    }));

    return {
      themeId: theme.id,
      themeName: theme.name,
      isCurrent: theme.isCurrent,
      isDraft: theme.isDraft,
      settings: parsedSettings,
      templates,
      activeTemplateId: activeTemplate ? activeTemplate.id : '',
      sections: activeTemplate?.sections || [],
      customSections,
      versions,
    };
  },

  /**
   * For backwards compatibility with standard storefront page rendering.
   */
  async getParsedThemeData(storeId: string, pageType = 'home', handle?: string) {
    const full = await this.getFullThemeData(storeId);
    let template = full.templates.find((t) => t.pageType === pageType && (handle ? t.handle === handle : t.isDefault));
    if (!template) {
      template = full.templates.find((t) => t.pageType === pageType) || full.templates[0];
    }

    return {
      themeId: full.themeId,
      themeName: full.themeName,
      settings: full.settings,
      sections: template?.sections || [],
      template,
    };
  },

  /**
   * Update global theme settings
   */
  async updateSettings(storeId: string, themeId: string, settingsData: Partial<ThemeSettingsConfig>) {
    const theme = await prisma.theme.findFirst({ where: { id: themeId, storeId }, select: { id: true } });
    if (!theme) throw new Error('Theme not found for this store.');

    const updatePayload: any = {};
    if (settingsData.primaryColor) updatePayload.primaryColor = settingsData.primaryColor;
    if (settingsData.secondaryColor) updatePayload.secondaryColor = settingsData.secondaryColor;
    if (settingsData.backgroundColor) updatePayload.backgroundColor = settingsData.backgroundColor;
    if (settingsData.textColor) updatePayload.textColor = settingsData.textColor;
    if (settingsData.accentColor) updatePayload.accentColor = settingsData.accentColor;
    if (settingsData.headingFont) updatePayload.headingFont = settingsData.headingFont;
    if (settingsData.bodyFont) updatePayload.bodyFont = settingsData.bodyFont;
    if (settingsData.borderRadius) updatePayload.borderRadius = settingsData.borderRadius;
    if (settingsData.containerWidth) updatePayload.containerWidth = settingsData.containerWidth;
    if (settingsData.customCss !== undefined) updatePayload.customCss = settingsData.customCss;

    if (settingsData.announcementSettings) {
      updatePayload.announcementSettings = JSON.stringify(settingsData.announcementSettings);
    }
    if (settingsData.headerSettings) {
      updatePayload.headerSettings = JSON.stringify(settingsData.headerSettings);
    }
    if (settingsData.productCardStyle) {
      updatePayload.productCardStyle = JSON.stringify(settingsData.productCardStyle);
    }
    if (settingsData.footerSettings) {
      updatePayload.footerSettings = JSON.stringify(settingsData.footerSettings);
    }
    if (settingsData.buttonStyle) {
      updatePayload.buttonStyle = JSON.stringify(settingsData.buttonStyle);
    }
    if (settingsData.layoutSpacing) {
      updatePayload.layoutSpacing = JSON.stringify(settingsData.layoutSpacing);
    }

    return prisma.themeSettings.upsert({
      where: { themeId },
      update: updatePayload,
      create: {
        themeId,
        ...updatePayload,
      },
    });
  },

  /**
   * Add a section to a specific page template.
   */
  async addSection(
    storeId: string,
    themeId: string,
    templateId: string,
    sectionType: string,
    initialBlocks?: any[],
    initialSettings?: Record<string, any>
  ) {
    const template = await prisma.pageTemplate.findFirst({
      where: { id: templateId, themeId, theme: { storeId } },
      select: { id: true },
    });
    if (!template) {
      throw new Error('Template not found for this store.');
    }

    if (['announcement-bar', 'header', 'footer'].includes(sectionType)) {
      throw new Error(`Section "${sectionType}" is a fixed layout component and cannot be added to template body.`);
    }

    let registryEntry = SECTION_REGISTRY[sectionType];
    let customTemplate: any = null;

    if (!registryEntry) {
      // Check if it is a custom section from the library
      customTemplate = await prisma.customSectionTemplate.findUnique({
        where: {
          storeId_handle: {
            storeId,
            handle: sectionType,
          },
        },
      });
      if (customTemplate) {
        registryEntry = {
          type: 'custom-section',
          name: customTemplate.name,
          description: customTemplate.description || 'Custom Section',
          icon: customTemplate.icon,
          settings: JSON.parse(customTemplate.schema).settings || [],
          blocks: JSON.parse(customTemplate.schema).blocks,
          defaultSettings: JSON.parse(customTemplate.defaultSettings),
          defaultBlocks: customTemplate.defaultBlocks ? JSON.parse(customTemplate.defaultBlocks) : [],
        };
      }
    }

    if (!registryEntry) {
      throw new Error(`Section type "${sectionType}" is not registered.`);
    }

    const currentCount = await prisma.themeSection.count({
      where: { templateId },
    });

    const finalSettings = initialSettings
      ? { ...registryEntry.defaultSettings, ...initialSettings }
      : registryEntry.defaultSettings;

    const finalBlocks = initialBlocks !== undefined
      ? initialBlocks
      : registryEntry.defaultBlocks || [];

    const newSection = await prisma.themeSection.create({
      data: {
        themeId,
        templateId,
        sectionId: `${sectionType}-${Date.now().toString().slice(-4)}`,
        sectionType,
        position: currentCount,
        isVisible: true,
        settings: JSON.stringify(finalSettings),
        blocks: finalBlocks ? JSON.stringify(finalBlocks) : null,
      },
    });

    return {
      id: newSection.id,
      templateId: newSection.templateId,
      sectionId: newSection.sectionId,
      sectionType: newSection.sectionType,
      position: newSection.position,
      isVisible: newSection.isVisible,
      settings: JSON.parse(newSection.settings),
      blocks: newSection.blocks ? JSON.parse(newSection.blocks) : [],
    };
  },

  /**
   * Update section settings, blocks, or visibility.
   */
  async updateSection(
    storeId: string,
    sectionId: string,
    data: {
      settings?: Record<string, any>;
      blocks?: Array<Record<string, any>>;
      isVisible?: boolean;
    }
  ) {
    const existingSection = await prisma.themeSection.findFirst({
      where: { id: sectionId, theme: { storeId } },
      select: { id: true },
    });
    if (!existingSection) throw new Error('Section not found for this store.');

    const updatePayload: any = {};
    if (data.settings !== undefined) updatePayload.settings = JSON.stringify(data.settings);
    if (data.blocks !== undefined) updatePayload.blocks = JSON.stringify(data.blocks);
    if (data.isVisible !== undefined) updatePayload.isVisible = data.isVisible;

    const updated = await prisma.themeSection.update({
      where: { id: sectionId },
      data: updatePayload,
    });

    return {
      id: updated.id,
      templateId: updated.templateId,
      sectionId: updated.sectionId,
      sectionType: updated.sectionType,
      position: updated.position,
      isVisible: updated.isVisible,
      settings: JSON.parse(updated.settings),
      blocks: updated.blocks ? JSON.parse(updated.blocks) : [],
    };
  },

  /**
   * Reorder sections inside a template.
   */
  async reorderSections(storeId: string, orderedIds: string[]) {
    const ownedSections = await prisma.themeSection.findMany({
      where: { id: { in: orderedIds }, theme: { storeId } },
      select: { id: true },
    });
    const ownedSet = new Set(ownedSections.map((s) => s.id));
    const safeIds = orderedIds.filter((id) => ownedSet.has(id));

    const transaction = safeIds.map((id, index) =>
      prisma.themeSection.update({
        where: { id },
        data: { position: index },
      })
    );
    return prisma.$transaction(transaction);
  },

  /**
   * Delete section
   */
  async deleteSection(storeId: string, sectionId: string) {
    const existingSection = await prisma.themeSection.findFirst({
      where: { id: sectionId, theme: { storeId } },
      select: { id: true },
    });
    if (!existingSection) throw new Error('Section not found for this store.');

    return prisma.themeSection.delete({
      where: { id: sectionId },
    });
  },

  /**
   * Duplicate section
   */
  async duplicateSection(storeId: string, sectionId: string) {
    const existing = await prisma.themeSection.findFirst({
      where: { id: sectionId, theme: { storeId } },
    });
    if (!existing) throw new Error('Section not found');

    const newSection = await prisma.themeSection.create({
      data: {
        themeId: existing.themeId,
        templateId: existing.templateId,
        sectionId: `${existing.sectionType}-${Date.now().toString().slice(-4)}`,
        sectionType: existing.sectionType,
        position: existing.position + 1,
        isVisible: existing.isVisible,
        settings: existing.settings,
        blocks: existing.blocks,
      },
    });

    return {
      id: newSection.id,
      templateId: newSection.templateId,
      sectionId: newSection.sectionId,
      sectionType: newSection.sectionType,
      position: newSection.position,
      isVisible: newSection.isVisible,
      settings: JSON.parse(newSection.settings),
      blocks: newSection.blocks ? JSON.parse(newSection.blocks) : [],
    };
  },

  /**
   * Templates Management: Create new template
   */
  async createTemplate(
    storeId: string,
    themeId: string,
    data: { name: string; pageType: string; handle: string; cloneFromId?: string }
  ) {
    const theme = await prisma.theme.findFirst({ where: { id: themeId, storeId }, select: { id: true } });
    if (!theme) throw new Error('Theme not found for this store.');

    const baseHandle = data.handle.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    
    // Create template
    const template = await prisma.pageTemplate.create({
      data: {
        themeId,
        name: data.name,
        pageType: data.pageType,
        handle: baseHandle,
        isDefault: false,
      },
    });

    // If cloning from existing template within the store
    if (data.cloneFromId) {
      const sourceSections = await prisma.themeSection.findMany({
        where: { templateId: data.cloneFromId, theme: { storeId } },
        orderBy: { position: 'asc' },
      });

      for (const sec of sourceSections) {
        await prisma.themeSection.create({
          data: {
            themeId,
            templateId: template.id,
            sectionId: `${sec.sectionType}-${Date.now().toString().slice(-4)}`,
            sectionType: sec.sectionType,
            position: sec.position,
            isVisible: sec.isVisible,
            settings: sec.settings,
            blocks: sec.blocks,
          },
        });
      }
    }

    return template;
  },

  /**
   * Duplicate an entire template
   */
  async duplicateTemplate(storeId: string, templateId: string, newName: string) {
    const source = await prisma.pageTemplate.findFirst({
      where: { id: templateId, theme: { storeId } },
      include: { sections: { orderBy: { position: 'asc' } } },
    });
    if (!source) throw new Error('Template not found');

    const handle = `${source.handle}-copy-${Date.now().toString().slice(-4)}`;

    const newTemplate = await prisma.pageTemplate.create({
      data: {
        themeId: source.themeId,
        pageType: source.pageType,
        name: newName || `${source.name} (Copy)`,
        handle,
        isDefault: false,
      },
    });

    for (const sec of source.sections) {
      await prisma.themeSection.create({
        data: {
          themeId: source.themeId,
          templateId: newTemplate.id,
          sectionId: `${sec.sectionType}-${Date.now().toString().slice(-4)}`,
          sectionType: sec.sectionType,
          position: sec.position,
          isVisible: sec.isVisible,
          settings: sec.settings,
          blocks: sec.blocks,
        },
      });
    }

    return newTemplate;
  },

  /**
   * Delete template
   */
  async deleteTemplate(storeId: string, templateId: string) {
    const template = await prisma.pageTemplate.findFirst({
      where: { id: templateId, theme: { storeId } },
    });
    if (!template) throw new Error('Template not found');
    if (template.isDefault) throw new Error('Cannot delete default template');

    return prisma.pageTemplate.delete({
      where: { id: templateId },
    });
  },

  /**
   * Custom Section Template Library Management
   */
  async saveCustomSectionTemplate(
    storeId: string,
    data: {
      name: string;
      handle: string;
      category?: string;
      description?: string;
      icon?: string;
      schema: any;
      defaultSettings: Record<string, any>;
      defaultBlocks?: Array<Record<string, any>>;
    }
  ) {
    const handle = data.handle.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    return prisma.customSectionTemplate.upsert({
      where: {
        storeId_handle: {
          storeId,
          handle,
        },
      },
      update: {
        name: data.name,
        category: data.category || 'Custom',
        description: data.description || '',
        icon: data.icon || 'Sparkles',
        schema: JSON.stringify(data.schema),
        defaultSettings: JSON.stringify(data.defaultSettings),
        defaultBlocks: data.defaultBlocks ? JSON.stringify(data.defaultBlocks) : null,
      },
      create: {
        storeId,
        name: data.name,
        handle,
        category: data.category || 'Custom',
        description: data.description || '',
        icon: data.icon || 'Sparkles',
        schema: JSON.stringify(data.schema),
        defaultSettings: JSON.stringify(data.defaultSettings),
        defaultBlocks: data.defaultBlocks ? JSON.stringify(data.defaultBlocks) : null,
      },
    });
  },

  async deleteCustomSectionTemplate(storeId: string, id: string) {
    const existing = await prisma.customSectionTemplate.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Custom section template not found for this store.');

    return prisma.customSectionTemplate.delete({
      where: { id },
    });
  },

  /**
   * Publish Theme & Create Version Snapshot
   */
  async publishTheme(storeId: string, themeId: string, versionName?: string, notes?: string) {
    const full = await this.getFullThemeData(storeId, 'index', themeId);

    // Create a snapshot
    const snapshot = JSON.stringify({
      themeName: full.themeName,
      settings: full.settings,
      templates: full.templates,
      customSections: full.customSections,
    });

    const vName = versionName || `Version ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;

    const [version] = await prisma.$transaction([
      prisma.themeVersion.create({
        data: {
          themeId,
          versionName: vName,
          notes: notes || 'Published live via Theme Customizer',
          snapshot,
        },
      }),
      prisma.theme.updateMany({
        where: { storeId, id: { not: themeId } },
        data: { isCurrent: false, isDraft: true },
      }),
      prisma.theme.update({
        where: { id: themeId },
        data: {
          isCurrent: true,
          isDraft: false,
        },
      }),
    ]);

    return version;
  },

  /**
   * Restore Theme from Version Snapshot
   */
  async restoreVersion(storeId: string, themeId: string, versionId: string) {
    const version = await prisma.themeVersion.findFirst({
      where: { id: versionId, themeId, theme: { storeId } },
    });
    if (!version) throw new Error('Theme version not found');

    const snapshot = JSON.parse(version.snapshot);

    // Apply settings
    if (snapshot.settings) {
      await this.updateSettings(storeId, themeId, snapshot.settings);
    }

    // Restore templates & sections
    if (Array.isArray(snapshot.templates)) {
      // Delete existing templates (cascades to sections)
      await prisma.pageTemplate.deleteMany({
        where: { themeId },
      });

      for (const t of snapshot.templates) {
        const createdTemplate = await prisma.pageTemplate.create({
          data: {
            themeId,
            pageType: t.pageType,
            name: t.name,
            handle: t.handle,
            isDefault: t.isDefault,
          },
        });

        if (Array.isArray(t.sections)) {
          for (const s of t.sections) {
            await prisma.themeSection.create({
              data: {
                themeId,
                templateId: createdTemplate.id,
                sectionId: s.sectionId,
                sectionType: s.sectionType,
                position: s.position,
                isVisible: s.isVisible,
                settings: JSON.stringify(s.settings),
                blocks: s.blocks ? JSON.stringify(s.blocks) : null,
              },
            });
          }
        }
      }
    }

    return { success: true };
  },

  /**
   * List all themes (ensuring at least the active theme exists).
   */
  async listThemes(storeId: string) {
    await this.getActiveTheme(storeId);
    return prisma.theme.findMany({
      where: { storeId },
      include: {
        settings: true,
        _count: {
          select: {
            templates: true,
            sections: true,
            versions: true,
          },
        },
      },
      orderBy: [{ isCurrent: 'desc' }, { updatedAt: 'desc' }],
    });
  },

  /**
   * Create a new draft theme from a curated preset.
   */
  async createThemeFromPreset(storeId: string, name: string, presetKey = 'dawn') {
    const preset = THEME_PRESETS.find((p) => p.key === presetKey) || THEME_PRESETS[0];
    const themeName = name.trim() || preset.name;

    const created = await prisma.theme.create({
      data: {
        storeId,
        name: themeName,
        isCurrent: false,
        isDraft: true,
        settings: {
          create: {
            primaryColor: preset.primaryColor,
            secondaryColor: preset.secondaryColor,
            backgroundColor: preset.backgroundColor,
            textColor: preset.textColor,
            accentColor: preset.accentColor,
            headingFont: preset.headingFont,
            bodyFont: preset.bodyFont,
            borderRadius: preset.borderRadius,
          },
        },
      },
    });

    await this.ensureDefaultTemplates(created.id);

    return prisma.theme.findUnique({
      where: { id: created.id },
      include: {
        settings: true,
        _count: { select: { templates: true, sections: true, versions: true } },
      },
    });
  },

  /**
   * Duplicate an existing theme (including settings, templates, and sections) as a draft.
   */
  async duplicateTheme(storeId: string, sourceThemeId: string, newName?: string) {
    const source = await this.getThemeById(storeId, sourceThemeId);
    const copyName = (newName || `Copy of ${source.name}`).trim();

    const s = source.settings;
    const duplicated = await prisma.theme.create({
      data: {
        storeId,
        name: copyName,
        isCurrent: false,
        isDraft: true,
        settings: s
          ? {
              create: {
                primaryColor: s.primaryColor,
                secondaryColor: s.secondaryColor,
                backgroundColor: s.backgroundColor,
                textColor: s.textColor,
                accentColor: s.accentColor,
                headingFont: s.headingFont,
                bodyFont: s.bodyFont,
                borderRadius: s.borderRadius,
                containerWidth: s.containerWidth,
                productCardStyle: s.productCardStyle,
                headerSettings: s.headerSettings,
                footerSettings: s.footerSettings,
                announcementSettings: s.announcementSettings,
                buttonStyle: s.buttonStyle,
                layoutSpacing: s.layoutSpacing,
                customCss: s.customCss,
              },
            }
          : undefined,
      },
    });

    for (const tpl of source.templates) {
      const createdTpl = await prisma.pageTemplate.create({
        data: {
          themeId: duplicated.id,
          pageType: tpl.pageType,
          name: tpl.name,
          handle: tpl.handle,
          isDefault: tpl.isDefault,
        },
      });

      for (const sec of tpl.sections) {
        await prisma.themeSection.create({
          data: {
            themeId: duplicated.id,
            templateId: createdTpl.id,
            sectionId: sec.sectionId,
            sectionType: sec.sectionType,
            position: sec.position,
            isVisible: sec.isVisible,
            settings: sec.settings,
            blocks: sec.blocks,
          },
        });
      }
    }

    return prisma.theme.findUnique({
      where: { id: duplicated.id },
      include: {
        settings: true,
        _count: { select: { templates: true, sections: true, versions: true } },
      },
    });
  },

  /**
   * Rename a theme.
   */
  async renameTheme(storeId: string, themeId: string, name: string) {
    const theme = await prisma.theme.findFirst({ where: { id: themeId, storeId }, select: { id: true } });
    if (!theme) throw new Error('Theme not found');
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Theme name is required');
    return prisma.theme.update({
      where: { id: themeId },
      data: { name: trimmed },
    });
  },

  /**
   * Activate / publish a theme from the library as the live storefront theme.
   */
  async activateTheme(storeId: string, themeId: string) {
    await this.getThemeById(storeId, themeId);
    return this.publishTheme(storeId, themeId, undefined, 'Published from Online Store Themes');
  },

  /**
   * Delete a draft theme from the library (cannot delete the live theme).
   */
  async deleteTheme(storeId: string, themeId: string) {
    const theme = await prisma.theme.findFirst({ where: { id: themeId, storeId } });
    if (!theme) throw new Error('Theme not found');
    if (theme.isCurrent) {
      throw new Error('Cannot delete the currently published theme');
    }
    await prisma.theme.delete({ where: { id: themeId } });
    return { success: true };
  },

  /**
   * Export a theme (settings, templates, and sections) as a portable JSON bundle.
   */
  async exportTheme(storeId: string, themeId: string) {
    const theme = await this.getThemeById(storeId, themeId);
    const s = theme.settings;

    return {
      format: 'emartly-theme-v1',
      exportedAt: new Date().toISOString(),
      name: theme.name,
      settings: s
        ? {
            primaryColor: s.primaryColor,
            secondaryColor: s.secondaryColor,
            backgroundColor: s.backgroundColor,
            textColor: s.textColor,
            accentColor: s.accentColor,
            headingFont: s.headingFont,
            bodyFont: s.bodyFont,
            borderRadius: s.borderRadius,
            containerWidth: s.containerWidth,
            productCardStyle: s.productCardStyle,
            headerSettings: s.headerSettings,
            footerSettings: s.footerSettings,
            announcementSettings: s.announcementSettings,
            buttonStyle: s.buttonStyle,
            layoutSpacing: s.layoutSpacing,
            customCss: s.customCss,
          }
        : {},
      templates: theme.templates.map((tpl) => ({
        pageType: tpl.pageType,
        name: tpl.name,
        handle: tpl.handle,
        isDefault: tpl.isDefault,
        sections: tpl.sections.map((sec) => ({
          sectionId: sec.sectionId,
          sectionType: sec.sectionType,
          position: sec.position,
          isVisible: sec.isVisible,
          settings: sec.settings,
          blocks: sec.blocks,
        })),
      })),
    };
  },

  /**
   * Import a theme from an exported JSON bundle as a new draft theme.
   */
  async importTheme(storeId: string, payload: any, customName?: string) {
    if (!payload || typeof payload !== 'object' || (!payload.settings && !Array.isArray(payload.templates))) {
      throw new Error('Invalid theme file format');
    }

    const themeName = (customName || payload.name || 'Imported Theme').trim();
    const s = payload.settings || {};
    const toJsonString = (val: any, fallback?: string) => {
      if (typeof val === 'string') return val;
      if (val && typeof val === 'object') return JSON.stringify(val);
      return fallback;
    };

    const created = await prisma.theme.create({
      data: {
        storeId,
        name: themeName,
        isCurrent: false,
        isDraft: true,
        settings: {
          create: {
            primaryColor: s.primaryColor || '#0F172A',
            secondaryColor: s.secondaryColor || '#475569',
            backgroundColor: s.backgroundColor || '#FFFFFF',
            textColor: s.textColor || '#0F172A',
            accentColor: s.accentColor || '#10B981',
            headingFont: s.headingFont || 'Inter',
            bodyFont: s.bodyFont || 'Inter',
            borderRadius: s.borderRadius || '0.5rem',
            containerWidth: s.containerWidth || '1280px',
            ...(toJsonString(s.productCardStyle) ? { productCardStyle: toJsonString(s.productCardStyle)! } : {}),
            ...(toJsonString(s.headerSettings) ? { headerSettings: toJsonString(s.headerSettings)! } : {}),
            ...(toJsonString(s.footerSettings) ? { footerSettings: toJsonString(s.footerSettings)! } : {}),
            ...(toJsonString(s.announcementSettings) ? { announcementSettings: toJsonString(s.announcementSettings)! } : {}),
            ...(toJsonString(s.buttonStyle) ? { buttonStyle: toJsonString(s.buttonStyle)! } : {}),
            ...(toJsonString(s.layoutSpacing) ? { layoutSpacing: toJsonString(s.layoutSpacing)! } : {}),
            customCss: s.customCss || null,
          },
        },
      },
    });

    if (Array.isArray(payload.templates) && payload.templates.length > 0) {
      for (const tpl of payload.templates) {
        if (!tpl.handle || !tpl.pageType) continue;
        const createdTpl = await prisma.pageTemplate.create({
          data: {
            themeId: created.id,
            pageType: String(tpl.pageType),
            name: String(tpl.name || tpl.handle),
            handle: String(tpl.handle),
            isDefault: Boolean(tpl.isDefault),
          },
        });

        if (Array.isArray(tpl.sections)) {
          for (let i = 0; i < tpl.sections.length; i++) {
            const sec = tpl.sections[i];
            if (!sec.sectionType) continue;
            await prisma.themeSection.create({
              data: {
                themeId: created.id,
                templateId: createdTpl.id,
                sectionId: String(sec.sectionId || `${sec.sectionType}-${i}`),
                sectionType: String(sec.sectionType),
                position: typeof sec.position === 'number' ? sec.position : i,
                isVisible: sec.isVisible !== false,
                settings: toJsonString(sec.settings, '{}')!,
                blocks: sec.blocks ? toJsonString(sec.blocks) ?? null : null,
              },
            });
          }
        }
      }
    }

    await this.ensureDefaultTemplates(created.id);

    return prisma.theme.findUnique({
      where: { id: created.id },
      include: {
        settings: true,
        _count: { select: { templates: true, sections: true, versions: true } },
      },
    });
  },
};
