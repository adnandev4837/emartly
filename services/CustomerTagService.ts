import prisma from '@/lib/database/prisma';

export const CustomerTagService = {
  /**
   * Get all distinct customer tags used within a store.
   */
  async getAllTags(storeId: string): Promise<string[]> {
    const [tagRecords, customers] = await Promise.all([
      prisma.customerTag.findMany({
        where: { storeId },
        select: { name: true },
        orderBy: { name: 'asc' },
      }),
      prisma.customer.findMany({
        where: { storeId },
        select: { tags: true },
      }),
    ]);

    const tagSet = new Set<string>();

    for (const tr of tagRecords) {
      if (tr.name) tagSet.add(tr.name.trim());
    }

    for (const c of customers) {
      if (c.tags) {
        c.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .forEach((t) => tagSet.add(t));
      }
    }

    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  },

  /**
   * Add a tag to a customer.
   */
  async addTag(storeId: string, customerId: string, tag: string, actorName: string = 'Admin') {
    const cleanTag = tag.trim();
    if (!cleanTag) return;

    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
      select: { id: true, tags: true },
    });
    if (!customer) throw new Error('Customer not found.');

    const currentTags = (customer.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (currentTags.some((t) => t.toLowerCase() === cleanTag.toLowerCase())) {
      return customer;
    }

    const updatedTags = [...currentTags, cleanTag].join(', ');

    return prisma.$transaction(async (tx) => {
      await tx.customerTag.upsert({
        where: {
          storeId_name: {
            storeId,
            name: cleanTag,
          },
        },
        update: {},
        create: { storeId, name: cleanTag },
      });

      const updated = await tx.customer.update({
        where: { id: customerId },
        data: { tags: updatedTags },
      });

      await tx.customerActivity.create({
        data: {
          customerId,
          action: 'TAG_ADDED',
          description: `Added tag "${cleanTag}"`,
          actorName,
        },
      });

      return updated;
    });
  },

  /**
   * Remove a tag from a customer.
   */
  async removeTag(storeId: string, customerId: string, tag: string, actorName: string = 'Admin') {
    const cleanTag = tag.trim().toLowerCase();
    const customer = await prisma.customer.findFirst({
      where: { id: customerId, storeId },
      select: { id: true, tags: true },
    });
    if (!customer) throw new Error('Customer not found.');

    const currentTags = (customer.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const filtered = currentTags.filter((t) => t.toLowerCase() !== cleanTag);
    const updatedTags = filtered.join(', ') || null;

    return prisma.$transaction(async (tx) => {
      const updated = await tx.customer.update({
        where: { id: customerId },
        data: { tags: updatedTags },
      });

      await tx.customerActivity.create({
        data: {
          customerId,
          action: 'TAG_REMOVED',
          description: `Removed tag "${tag}"`,
          actorName,
        },
      });

      return updated;
    });
  },

  /**
   * Bulk add tags across multiple customers in a store.
   */
  async bulkAddTags(storeId: string, customerIds: string[], tags: string[], actorName: string = 'Admin') {
    const cleanTags = tags.map((t) => t.trim()).filter(Boolean);
    if (cleanTags.length === 0 || customerIds.length === 0) return { affected: 0 };

    const customers = await prisma.customer.findMany({
      where: { id: { in: customerIds }, storeId },
      select: { id: true, tags: true },
    });

    let updatedCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const t of cleanTags) {
        await tx.customerTag.upsert({
          where: {
            storeId_name: {
              storeId,
              name: t,
            },
          },
          update: {},
          create: { storeId, name: t },
        });
      }

      for (const c of customers) {
        const current = (c.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

        const currentLower = new Set(current.map((t) => t.toLowerCase()));
        const toAdd = cleanTags.filter((t) => !currentLower.has(t.toLowerCase()));

        if (toAdd.length > 0) {
          const combined = [...current, ...toAdd].join(', ');
          await tx.customer.update({
            where: { id: c.id },
            data: { tags: combined },
          });

          await tx.customerActivity.create({
            data: {
              customerId: c.id,
              action: 'TAG_ADDED',
              description: `Bulk added tags: ${toAdd.join(', ')}`,
              actorName,
            },
          });
          updatedCount++;
        }
      }
    });

    return { affected: updatedCount };
  },

  /**
   * Bulk remove tags across multiple customers in a store.
   */
  async bulkRemoveTags(storeId: string, customerIds: string[], tags: string[], actorName: string = 'Admin') {
    const tagsToRemove = new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean));
    if (tagsToRemove.size === 0 || customerIds.length === 0) return { affected: 0 };

    const customers = await prisma.customer.findMany({
      where: { id: { in: customerIds }, storeId },
      select: { id: true, tags: true },
    });

    let updatedCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const c of customers) {
        const current = (c.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

        const filtered = current.filter((t) => !tagsToRemove.has(t.toLowerCase()));
        const resultTags = filtered.join(', ') || null;

        if (resultTags !== c.tags) {
          await tx.customer.update({
            where: { id: c.id },
            data: { tags: resultTags },
          });

          await tx.customerActivity.create({
            data: {
              customerId: c.id,
              action: 'TAG_REMOVED',
              description: `Bulk removed tags: ${Array.from(tagsToRemove).join(', ')}`,
              actorName,
            },
          });
          updatedCount++;
        }
      }
    });

    return { affected: updatedCount };
  },
};
export default CustomerTagService;
