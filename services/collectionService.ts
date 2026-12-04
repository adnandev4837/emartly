import prisma from '@/lib/database/prisma';
import { slugify } from '@/lib/utilities';

export const UNCATEGORIZED_HANDLE = 'uncategorized';

export async function ensureUncategorizedCollection(storeId: string, db: any = prisma) {
  const existing = await db.collection.findUnique({
    where: {
      storeId_handle: {
        storeId,
        handle: UNCATEGORIZED_HANDLE,
      },
    },
  });
  if (existing) return existing;

  return db.collection.create({
    data: {
      storeId,
      title: 'Uncategorized',
      handle: UNCATEGORIZED_HANDLE,
      description: 'Products without an assigned collection.',
      status: 'ACTIVE',
      sortOrder: 'manual',
      isAutomated: false,
      seoTitle: 'Uncategorized | Collection',
      seoDescription: 'Products without an assigned collection.',
    },
  });
}

export interface CreateCollectionInput {
  title: string;
  handle?: string;
  description?: string;
  image?: string;
  status?: string;
  sortOrder?: string;
  isAutomated?: boolean;
  conditions?: any;
  productIds?: string[];
}

export const collectionService = {
  async getAll(storeId: string) {
    return prisma.collection.findMany({
      where: { storeId },
      include: {
        products: {
          include: {
            product: {
              include: {
                variants: true,
              },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getById(storeId: string, id: string) {
    return prisma.collection.findFirst({
      where: { id, storeId },
      include: {
        products: {
          include: {
            product: {
              include: {
                variants: true,
              },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
    });
  },

  async getByHandle(storeId: string, handle: string) {
    return prisma.collection.findUnique({
      where: {
        storeId_handle: {
          storeId,
          handle,
        },
      },
      include: {
        products: {
          include: {
            product: {
              include: {
                variants: true,
                images: true,
              },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
    });
  },

  async create(storeId: string, data: CreateCollectionInput) {
    const handle = data.handle ? slugify(data.handle) : slugify(data.title);

    const collection = await prisma.collection.create({
      data: {
        storeId,
        title: data.title,
        handle,
        description: data.description,
        image: data.image,
        status: data.status || 'ACTIVE',
        sortOrder: data.sortOrder || 'manual',
        isAutomated: data.isAutomated || false,
        conditionsJson: data.conditions ? JSON.stringify(data.conditions) : null,
        seoTitle: `${data.title} | Collection`,
        seoDescription: data.description?.slice(0, 150),
      },
    });

    if (data.productIds && data.productIds.length > 0) {
      const storeProducts = await prisma.product.findMany({
        where: { id: { in: data.productIds }, storeId },
        select: { id: true },
      });
      const validIds = storeProducts.map((p) => p.id);
      if (validIds.length > 0) {
        await prisma.collectionProduct.createMany({
          data: validIds.map((pId, idx) => ({
            collectionId: collection.id,
            productId: pId,
            position: idx,
          })),
        });
      }
    }

    return collection;
  },

  async update(storeId: string, id: string, data: Partial<CreateCollectionInput>) {
    const existing = await prisma.collection.findFirst({
      where: { id, storeId },
      select: { id: true, handle: true },
    });

    if (!existing) {
      throw new Error('Collection not found.');
    }

    if (existing.handle === UNCATEGORIZED_HANDLE) {
      throw new Error('The Uncategorized collection is permanent and cannot be modified.');
    }

    const updateData: any = {
      title: data.title,
      description: data.description,
      image: data.image,
      status: data.status,
      sortOrder: data.sortOrder,
    };
    if (data.isAutomated !== undefined) {
      updateData.isAutomated = data.isAutomated;
    }
    if (data.conditions !== undefined) {
      updateData.conditionsJson = data.conditions ? JSON.stringify(data.conditions) : null;
    }
    if (data.handle && existing.handle !== UNCATEGORIZED_HANDLE) {
      updateData.handle = slugify(data.handle);
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: updateData,
    });

    if (data.productIds) {
      const storeProducts = await prisma.product.findMany({
        where: { id: { in: data.productIds }, storeId },
        select: { id: true },
      });
      const validIds = storeProducts.map((p) => p.id);

      await prisma.collectionProduct.deleteMany({
        where: { collectionId: id },
      });
      if (validIds.length > 0) {
        await prisma.collectionProduct.createMany({
          data: validIds.map((pId, idx) => ({
            collectionId: id,
            productId: pId,
            position: idx,
          })),
        });
      }
    }

    return collection;
  },

  async delete(storeId: string, id: string) {
    const target = await prisma.collection.findFirst({
      where: { id, storeId },
      include: {
        products: { select: { productId: true } },
      },
    });

    if (!target) {
      throw new Error('Collection not found.');
    }

    if (target.handle === UNCATEGORIZED_HANDLE) {
      throw new Error('The Uncategorized collection cannot be deleted.');
    }

    const affectedProductIds = target.products.map((p) => p.productId);

    const deleted = await prisma.collection.delete({
      where: { id },
    });

    if (affectedProductIds.length > 0) {
      const orphaned = await prisma.product.findMany({
        where: {
          storeId,
          id: { in: affectedProductIds },
          collectionProducts: { none: {} },
        },
        select: { id: true },
      });

      if (orphaned.length > 0) {
        const uncategorized = await ensureUncategorizedCollection(storeId, prisma);
        await prisma.collectionProduct.createMany({
          data: orphaned.map((p) => ({
            collectionId: uncategorized.id,
            productId: p.id,
          })),
          skipDuplicates: true,
        });
      }
    }

    return deleted;
  },
};
