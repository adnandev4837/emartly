import prisma from '@/lib/database/prisma';
import { slugify } from '@/lib/utilities';

export const UNCATEGORIZED_HANDLE = 'uncategorized';

export async function ensureUncategorizedCollection(db: any = prisma) {
  const existing = await db.collection.findUnique({
    where: { handle: UNCATEGORIZED_HANDLE },
  });
  if (existing) return existing;

  return db.collection.create({
    data: {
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
  async getAll() {
    return prisma.collection.findMany({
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

  async getByHandle(handle: string) {
    return prisma.collection.findUnique({
      where: { handle },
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

  async create(data: CreateCollectionInput) {
    const handle = data.handle ? slugify(data.handle) : slugify(data.title);

    const collection = await prisma.collection.create({
      data: {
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
      await prisma.collectionProduct.createMany({
        data: data.productIds.map((pId, idx) => ({
          collectionId: collection.id,
          productId: pId,
          position: idx,
        })),
      });
    }

    return collection;
  },

  async update(id: string, data: Partial<CreateCollectionInput>) {
    const existing = await prisma.collection.findUnique({
      where: { id },
      select: { id: true, handle: true },
    });

    if (existing?.handle === UNCATEGORIZED_HANDLE) {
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
    if (data.handle && existing?.handle !== UNCATEGORIZED_HANDLE) {
      updateData.handle = slugify(data.handle);
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: updateData,
    });

    if (data.productIds) {
      await prisma.collectionProduct.deleteMany({
        where: { collectionId: id },
      });
      if (data.productIds.length > 0) {
        await prisma.collectionProduct.createMany({
          data: data.productIds.map((pId, idx) => ({
            collectionId: id,
            productId: pId,
            position: idx,
          })),
        });
      }
    }

    return collection;
  },

  async delete(id: string) {
    const target = await prisma.collection.findUnique({
      where: { id },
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
          id: { in: affectedProductIds },
          collectionProducts: { none: {} },
        },
        select: { id: true },
      });

      if (orphaned.length > 0) {
        const uncategorized = await ensureUncategorizedCollection(prisma);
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
