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

export const themeService = {
  /**
   * Get or initialize the active theme and ensure default templates exist.
   */
  async getActiveTheme() {
    let theme = await prisma.theme.findFirst({
      where: { isCurrent: true },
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
   * Return full theme payload for the Theme Editor.
   */
  async getFullThemeData(activeTemplateHandle = 'index'): Promise<ThemeFullPayload> {
    const theme = await this.getActiveTheme();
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
  async getParsedThemeData(pageType = 'home', handle?: string) {
    const full = await this.getFullThemeData();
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
  async updateSettings(themeId: string, settingsData: Partial<ThemeSettingsConfig>) {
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
    themeId: string,
    templateId: string,
    sectionType: string,
    initialBlocks?: any[],
    initialSettings?: Record<string, any>
  ) {
    if (['announcement-bar', 'header', 'footer'].includes(sectionType)) {
      throw new Error(`Section "${sectionType}" is a fixed layout component and cannot be added to template body.`);
    }

    let registryEntry = SECTION_REGISTRY[sectionType];
    let customTemplate: any = null;

    if (!registryEntry) {
      // Check if it is a custom section from the library
      customTemplate = await prisma.customSectionTemplate.findUnique({
        where: { handle: sectionType },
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
    sectionId: string,
    data: {
      settings?: Record<string, any>;
      blocks?: Array<Record<string, any>>;
      isVisible?: boolean;
    }
  ) {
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
  async reorderSections(orderedIds: string[]) {
    const transaction = orderedIds.map((id, index) =>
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
  async deleteSection(sectionId: string) {
    return prisma.themeSection.delete({
      where: { id: sectionId },
    });
  },

  /**
   * Duplicate section
   */
  async duplicateSection(sectionId: string) {
    const existing = await prisma.themeSection.findUnique({
      where: { id: sectionId },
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
  async createTemplate(themeId: string, data: { name: string; pageType: string; handle: string; cloneFromId?: string }) {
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

    // If cloning from existing template
    if (data.cloneFromId) {
      const sourceSections = await prisma.themeSection.findMany({
        where: { templateId: data.cloneFromId },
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
  async duplicateTemplate(templateId: string, newName: string) {
    const source = await prisma.pageTemplate.findUnique({
      where: { id: templateId },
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
  async deleteTemplate(templateId: string) {
    const template = await prisma.pageTemplate.findUnique({
      where: { id: templateId },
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
  async saveCustomSectionTemplate(data: {
    name: string;
    handle: string;
    category?: string;
    description?: string;
    icon?: string;
    schema: any;
    defaultSettings: Record<string, any>;
    defaultBlocks?: Array<Record<string, any>>;
  }) {
    const handle = data.handle.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    return prisma.customSectionTemplate.upsert({
      where: { handle },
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

  async deleteCustomSectionTemplate(id: string) {
    return prisma.customSectionTemplate.delete({
      where: { id },
    });
  },

  /**
   * Publish Theme & Create Version Snapshot
   */
  async publishTheme(themeId: string, versionName?: string, notes?: string) {
    const full = await this.getFullThemeData();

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
  async restoreVersion(themeId: string, versionId: string) {
    const version = await prisma.themeVersion.findUnique({
      where: { id: versionId },
    });
    if (!version) throw new Error('Theme version not found');

    const snapshot = JSON.parse(version.snapshot);

    // Apply settings
    if (snapshot.settings) {
      await this.updateSettings(themeId, snapshot.settings);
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
};
