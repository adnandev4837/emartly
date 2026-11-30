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
      orderBy: { createdAt: 'desc' },
    });
  },

  async createMedia(data: {
    fileName: string;
    fileUrl: string;
    fileType?: string;
    fileSize?: number;
    mimeType?: string;
    altText?: string;
  }) {
    return prisma.media.create({
      data: {
        fileName: data.fileName,
        fileUrl: data.fileUrl,
        fileType: data.fileType || 'image',
        fileSize: data.fileSize || 1024,
        mimeType: data.mimeType || 'image/jpeg',
        altText: data.altText || data.fileName,
      },
    });
  },

  async deleteMedia(id: string) {
    return prisma.media.delete({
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
