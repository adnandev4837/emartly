import prisma from '@/lib/database/prisma';
import { slugify } from '@/lib/utilities';

export const settingsService = {
  // Store Settings
  async getStoreSettings(storeId: string) {
    let settings = await prisma.storeSettings.findUnique({
      where: { storeId },
    });
    if (!settings) {
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { name: true },
      });
      settings = await prisma.storeSettings.create({
        data: {
          storeId,
          storeName: store?.name || 'Emartly',
          storeEmail: 'support@emartly.store',
          logoUrl: '/uploads/emartly-logo.png',
          faviconUrl: '/uploads/emartly-logo.png',
        },
      });
    }
    return settings;
  },

  async updateStoreSettings(storeId: string, data: any) {
    const existing = await this.getStoreSettings(storeId);
    const { storeId: _ignoredStoreId, id: _ignoredId, ...safeData } = data || {};
    return prisma.storeSettings.update({
      where: { id: existing.id },
      data: safeData,
    });
  },

  // Menus & Navigation
  async getMenus(storeId: string) {
    return prisma.menu.findMany({
      where: { storeId },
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

  async getMenuByHandle(storeId: string, handle: string) {
    return prisma.menu.findUnique({
      where: {
        storeId_handle: {
          storeId,
          handle,
        },
      },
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

  async createMenuItem(
    storeId: string,
    data: {
      menuId: string;
      title: string;
      url: string;
      type?: string;
      parentId?: string;
    }
  ) {
    const menu = await prisma.menu.findFirst({
      where: { id: data.menuId, storeId },
      select: { id: true },
    });
    if (!menu) throw new Error('Menu not found for this store.');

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

  async updateMenuItem(
    storeId: string,
    id: string,
    data: { title?: string; url?: string; position?: number }
  ) {
    const existing = await prisma.menuItem.findFirst({
      where: { id, menu: { storeId } },
      select: { id: true },
    });
    if (!existing) throw new Error('Menu item not found for this store.');

    return prisma.menuItem.update({
      where: { id },
      data,
    });
  },

  async deleteMenuItem(storeId: string, id: string) {
    const existing = await prisma.menuItem.findFirst({
      where: { id, menu: { storeId } },
      select: { id: true },
    });
    if (!existing) throw new Error('Menu item not found for this store.');

    return prisma.menuItem.delete({
      where: { id },
    });
  },

  // CMS Pages
  async getPages(storeId: string) {
    return prisma.page.findMany({
      where: { storeId },
      orderBy: { updatedAt: 'desc' },
    });
  },

  async getPageByHandle(storeId: string, handle: string) {
    return prisma.page.findUnique({
      where: {
        storeId_handle: {
          storeId,
          handle,
        },
      },
    });
  },

  async createPage(
    storeId: string,
    data: {
      title: string;
      handle?: string;
      content: string;
      template?: string;
      isPublished?: boolean;
      seoTitle?: string;
      seoDescription?: string;
    }
  ) {
    const handle = data.handle ? slugify(data.handle) : slugify(data.title);
    return prisma.page.create({
      data: {
        storeId,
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

  async updatePage(storeId: string, id: string, data: any) {
    const existing = await prisma.page.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Page not found for this store.');

    const { storeId: _ignoredStoreId, id: _ignoredId, ...safeData } = data || {};
    if (safeData.title && !safeData.handle) {
      safeData.handle = slugify(safeData.title);
    }
    return prisma.page.update({
      where: { id },
      data: safeData,
    });
  },

  async deletePage(storeId: string, id: string) {
    const existing = await prisma.page.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Page not found for this store.');

    return prisma.page.delete({
      where: { id },
    });
  },

  // Media
  async getMedia(storeId: string) {
    return prisma.media.findMany({
      where: { storeId },
      include: { folder: true },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getMediaFolders(storeId: string) {
    return prisma.mediaFolder.findMany({
      where: { storeId },
      include: {
        _count: {
          select: { media: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  },

  async createMediaFolder(storeId: string, name: string) {
    return prisma.mediaFolder.create({
      data: { storeId, name: name.trim() },
      include: {
        _count: {
          select: { media: true },
        },
      },
    });
  },

  async renameMediaFolder(storeId: string, id: string, name: string) {
    const existing = await prisma.mediaFolder.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Media folder not found for this store.');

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

  async deleteMediaFolder(storeId: string, id: string) {
    const existing = await prisma.mediaFolder.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Media folder not found for this store.');

    return prisma.mediaFolder.delete({
      where: { id },
    });
  },

  async createMedia(
    storeId: string,
    data: {
      fileName: string;
      fileUrl: string;
      fileType?: string;
      fileSize?: number;
      mimeType?: string;
      altText?: string;
      folderId?: string | null;
    }
  ) {
    if (data.folderId) {
      const folder = await prisma.mediaFolder.findFirst({
        where: { id: data.folderId, storeId },
        select: { id: true },
      });
      if (!folder) throw new Error('Media folder not found for this store.');
    }

    return prisma.media.create({
      data: {
        storeId,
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

  async moveMediaToFolder(storeId: string, ids: string[], folderId: string | null) {
    if (folderId) {
      const folder = await prisma.mediaFolder.findFirst({
        where: { id: folderId, storeId },
        select: { id: true },
      });
      if (!folder) throw new Error('Media folder not found for this store.');
    }

    return prisma.media.updateMany({
      where: { id: { in: ids }, storeId },
      data: { folderId: folderId || null },
    });
  },

  async deleteMedia(storeId: string, id: string) {
    const existing = await prisma.media.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Media item not found for this store.');

    return prisma.media.delete({
      where: { id },
    });
  },

  // Tax Regions
  async getTaxRegions(storeId: string) {
    return prisma.taxRegion.findMany({
      where: { storeId },
      orderBy: [{ countryName: 'asc' }, { regionCode: 'asc' }],
    });
  },

  async createTaxRegion(
    storeId: string,
    data: {
      countryCode: string;
      countryName: string;
      regionCode?: string | null;
      taxName?: string;
      taxRate: number;
      isActive?: boolean;
    }
  ) {
    return prisma.taxRegion.create({
      data: {
        storeId,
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
    storeId: string,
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
    const existing = await prisma.taxRegion.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Tax region not found for this store.');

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

  async deleteTaxRegion(storeId: string, id: string) {
    const existing = await prisma.taxRegion.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Tax region not found for this store.');

    return prisma.taxRegion.delete({
      where: { id },
    });
  },

  // Locations (for Inventory)
  async ensureDefaultLocation(storeId: string) {
    const count = await prisma.location.count({ where: { storeId } });
    if (count === 0) {
      const store = await prisma.storeSettings.findUnique({ where: { storeId } });
      await prisma.location.create({
        data: {
          storeId,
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

  async getLocations(storeId: string) {
    await this.ensureDefaultLocation(storeId);
    return prisma.location.findMany({
      where: { storeId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  },

  async createLocation(
    storeId: string,
    data: {
      name: string;
      address?: string | null;
      city?: string | null;
      country?: string | null;
      isDefault?: boolean;
      isActive?: boolean;
    }
  ) {
    if (data.isDefault) {
      await prisma.location.updateMany({ where: { storeId }, data: { isDefault: false } });
    }
    return prisma.location.create({
      data: {
        storeId,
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
    storeId: string,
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
    const existing = await prisma.location.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Location not found for this store.');

    if (data.isDefault) {
      await prisma.location.updateMany({
        where: { storeId, id: { not: id } },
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

  async deleteLocation(storeId: string, id: string) {
    const existing = await prisma.location.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    if (!existing) throw new Error('Location not found for this store.');

    return prisma.location.delete({
      where: { id },
    });
  },

  // Staff and Roles
  async getStaffUsers(storeId: string) {
    return prisma.user.findMany({
      where: {
        storeMembers: {
          some: { storeId },
        },
      },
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
  async getCustomers(storeId: string, search?: string) {
    const where: any = { storeId };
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

  async getCustomerById(storeId: string, id: string) {
    return prisma.customer.findFirst({
      where: { id, storeId },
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
