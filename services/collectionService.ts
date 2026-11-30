import prisma from '@/lib/database/prisma';
import { slugify } from '@/lib/utilities';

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
    if (data.handle) {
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
    return prisma.collection.delete({
      where: { id },
    });
  },
};
