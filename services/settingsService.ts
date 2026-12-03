import prisma from '@/lib/database/prisma';
import { slugify } from '@/lib/utilities';

export const settingsService = {
  // Store Settings
  async getStoreSettings() {
    let settings = await prisma.storeSettings.findFirst();
    if (!settings) {
      settings = await prisma.storeSettings.create({
        data: {
          id: 'default-store-settings',
          storeName: 'Emartly',
          storeEmail: 'support@emartly.store',
          logoUrl: '/uploads/emartly-logo.png',
          faviconUrl: '/uploads/emartly-logo.png',
        },
      });
    }
    return settings;
  },

  async updateStoreSettings(data: any) {
    const existing = await this.getStoreSettings();
    return prisma.storeSettings.update({
      where: { id: existing.id },
      data,
    });
  },

  // Menus & Navigation
  async getMenus() {
    return prisma.menu.findMany({
      include: {
        items: {
          orderBy: { position: 'asc' },
          include: {
            children: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });
  },

  async getMenuByHandle(handle: string) {
    return prisma.menu.findUnique({
      where: { handle },
      include: {
        items: {
          where: { parentId: null },
          orderBy: { position: 'asc' },
          include: {
            children: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });
  },

  async createMenuItem(data: {
    menuId: string;
    title: string;
    url: string;
    type?: string;
    parentId?: string;
  }) {
    const count = await prisma.menuItem.count({
      where: { menuId: data.menuId },
    });

    return prisma.menuItem.create({
      data: {
        menuId: data.menuId,
        title: data.title,
        url: data.url,
        type: data.type || 'LINK',
        parentId: data.parentId || null,
        position: count,
      },
    });
  },

  async updateMenuItem(id: string, data: { title?: string; url?: string; position?: number }) {
    return prisma.menuItem.update({
      where: { id },
      data,
    });
  },

  async deleteMenuItem(id: string) {
    return prisma.menuItem.delete({
      where: { id },
    });
  },

  // CMS Pages
  async getPages() {
    return prisma.page.findMany({
      orderBy: { updatedAt: 'desc' },
    });
  },

  async getPageByHandle(handle: string) {
    return prisma.page.findUnique({
      where: { handle },
    });
  },

  async createPage(data: {
    title: string;
    handle?: string;
    content: string;
    template?: string;
    isPublished?: boolean;
    seoTitle?: string;
    seoDescription?: string;
  }) {
    const handle = data.handle ? slugify(data.handle) : slugify(data.title);
    return prisma.page.create({
      data: {
        title: data.title,
        handle,
        content: data.content,
        template: data.template || 'default',
        isPublished: data.isPublished !== undefined ? data.isPublished : true,
        seoTitle: data.seoTitle || `${data.title} | Store`,
        seoDescription: data.seoDescription,
      },
    });
  },

  async updatePage(id: string, data: any) {
    if (data.title && !data.handle) {
      data.handle = slugify(data.title);
    }
    return prisma.page.update({
      where: { id },
      data,
    });
  },

  async deletePage(id: string) {
    return prisma.page.delete({
      where: { id },
    });
  },

  // Media
  async getMedia() {
    return prisma.media.findMany({
      include: { folder: true },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getMediaFolders() {
    return prisma.mediaFolder.findMany({
      include: {
        _count: {
          select: { media: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  },

  async createMediaFolder(name: string) {
    return prisma.mediaFolder.create({
      data: { name: name.trim() },
      include: {
        _count: {
          select: { media: true },
        },
      },
    });
  },

  async renameMediaFolder(id: string, name: string) {
    return prisma.mediaFolder.update({
      where: { id },
      data: { name: name.trim() },
      include: {
        _count: {
          select: { media: true },
        },
      },
    });
  },

  async deleteMediaFolder(id: string) {
    return prisma.mediaFolder.delete({
      where: { id },
    });
  },

  async createMedia(data: {
    fileName: string;
    fileUrl: string;
    fileType?: string;
    fileSize?: number;
    mimeType?: string;
    altText?: string;
    folderId?: string | null;
  }) {
    return prisma.media.create({
      data: {
        fileName: data.fileName,
        fileUrl: data.fileUrl,
        fileType: data.fileType || 'image',
        fileSize: data.fileSize || 1024,
        mimeType: data.mimeType || 'image/jpeg',
        altText: data.altText || data.fileName,
        folderId: data.folderId || null,
      },
      include: { folder: true },
    });
  },

  async moveMediaToFolder(ids: string[], folderId: string | null) {
    return prisma.media.updateMany({
      where: { id: { in: ids } },
      data: { folderId: folderId || null },
    });
  },

  async deleteMedia(id: string) {
    return prisma.media.delete({
      where: { id },
    });
  },

  // Tax Regions
  async getTaxRegions() {
    return prisma.taxRegion.findMany({
      orderBy: [{ countryName: 'asc' }, { regionCode: 'asc' }],
    });
  },

  async createTaxRegion(data: {
    countryCode: string;
    countryName: string;
    regionCode?: string | null;
    taxName?: string;
    taxRate: number;
    isActive?: boolean;
  }) {
    return prisma.taxRegion.create({
      data: {
        countryCode: data.countryCode.trim().toUpperCase(),
        countryName: data.countryName.trim(),
        regionCode: data.regionCode?.trim() || null,
        taxName: data.taxName?.trim() || 'Sales Tax',
        taxRate: Number(data.taxRate),
        isActive: data.isActive ?? true,
      },
    });
  },

  async updateTaxRegion(
    id: string,
    data: {
      countryCode?: string;
      countryName?: string;
      regionCode?: string | null;
      taxName?: string;
      taxRate?: number;
      isActive?: boolean;
    }
  ) {
    return prisma.taxRegion.update({
      where: { id },
      data: {
        ...(data.countryCode !== undefined && {
          countryCode: data.countryCode.trim().toUpperCase(),
        }),
        ...(data.countryName !== undefined && { countryName: data.countryName.trim() }),
        ...(data.regionCode !== undefined && { regionCode: data.regionCode?.trim() || null }),
        ...(data.taxName !== undefined && { taxName: data.taxName?.trim() || 'Sales Tax' }),
        ...(data.taxRate !== undefined && { taxRate: Number(data.taxRate) }),
        ...(data.isActive !== undefined && { isActive: Boolean(data.isActive) }),
      },
    });
  },

  async deleteTaxRegion(id: string) {
    return prisma.taxRegion.delete({
      where: { id },
    });
  },

  // Locations (for Inventory)
  async ensureDefaultLocation() {
    const count = await prisma.location.count();
    if (count === 0) {
      const store = await prisma.storeSettings.findFirst();
      await prisma.location.create({
        data: {
          name: store?.storeName ? `${store.storeName} (Main)` : 'Shop location',
          address: store?.address || null,
          city: store?.city || null,
          country: store?.country || 'United States',
          isDefault: true,
          isActive: true,
        },
      });
    }
  },

  async getLocations() {
    await this.ensureDefaultLocation();
    return prisma.location.findMany({
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  },

  async createLocation(data: {
    name: string;
    address?: string | null;
    city?: string | null;
    country?: string | null;
    isDefault?: boolean;
    isActive?: boolean;
  }) {
    if (data.isDefault) {
      await prisma.location.updateMany({ data: { isDefault: false } });
    }
    return prisma.location.create({
      data: {
        name: data.name.trim(),
        address: data.address?.trim() || null,
        city: data.city?.trim() || null,
        country: data.country?.trim() || null,
        isDefault: Boolean(data.isDefault),
        isActive: data.isActive ?? true,
      },
    });
  },

  async updateLocation(
    id: string,
    data: {
      name?: string;
      address?: string | null;
      city?: string | null;
      country?: string | null;
      isDefault?: boolean;
      isActive?: boolean;
    }
  ) {
    if (data.isDefault) {
      await prisma.location.updateMany({
        where: { id: { not: id } },
        data: { isDefault: false },
      });
    }
    return prisma.location.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.address !== undefined && { address: data.address?.trim() || null }),
        ...(data.city !== undefined && { city: data.city?.trim() || null }),
        ...(data.country !== undefined && { country: data.country?.trim() || null }),
        ...(data.isDefault !== undefined && { isDefault: Boolean(data.isDefault) }),
        ...(data.isActive !== undefined && { isActive: Boolean(data.isActive) }),
      },
    });
  },

  async deleteLocation(id: string) {
    return prisma.location.delete({
      where: { id },
    });
  },

  // Staff and Roles
  async getStaffUsers() {
    return prisma.user.findMany({
      include: {
        role: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getRoles() {
    return prisma.role.findMany({
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  },

  // Customers
  async getCustomers(search?: string) {
    const where: any = {};
    if (search) {
      where.OR = [
        { email: { contains: search } },
        { firstName: { contains: search } },
        { lastName: { contains: search } },
      ];
    }
    return prisma.customer.findMany({
      where,
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        addresses: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getCustomerById(id: string) {
    return prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          include: { items: true, payments: true },
          orderBy: { createdAt: 'desc' },
        },
        addresses: true,
      },
    });
  },
};
