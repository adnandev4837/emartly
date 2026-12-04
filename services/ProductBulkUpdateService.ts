import prisma from '@/lib/database/prisma';
import { BulkProductActionInput, BulkVariantUpdateItem } from '@/types/product';
import { ensureUncategorizedCollection } from '@/services/collectionService';

export class ProductBulkUpdateService {
  /**
   * Execute bulk actions on multiple products atomically.
   */
  static async executeBulkAction(
    storeId: string,
    input: BulkProductActionInput,
    actorName: string = 'Admin'
  ): Promise<{
    success: boolean;
    affectedCount: number;
    message: string;
    errors?: string[];
  }> {
    const { action, productIds, payload } = input;

    if (!productIds || productIds.length === 0) {
      return { success: false, affectedCount: 0, message: 'No product IDs provided' };
    }

    try {
      const ownedProducts = await prisma.product.findMany({
        where: { id: { in: productIds }, storeId },
        select: { id: true },
      });
      const scopedProductIds = ownedProducts.map((p) => p.id);
      if (scopedProductIds.length === 0) {
        return { success: false, affectedCount: 0, message: 'No matching products found in this store' };
      }

      switch (action) {
        case 'SET_ACTIVE': {
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: { status: 'ACTIVE' },
          });

          await prisma.productActivity.createMany({
            data: scopedProductIds.map((id) => ({
              productId: id,
              action: 'BULK_SET_ACTIVE',
              description: 'Product status changed to Active via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Successfully set ${res.count} product(s) to Active`,
          };
        }

        case 'SET_DRAFT': {
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: { status: 'DRAFT' },
          });

          await prisma.productActivity.createMany({
            data: scopedProductIds.map((id) => ({
              productId: id,
              action: 'BULK_SET_DRAFT',
              description: 'Product status changed to Draft via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Successfully set ${res.count} product(s) to Draft`,
          };
        }

        case 'ARCHIVE': {
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: { status: 'ARCHIVED' },
          });

          await prisma.productActivity.createMany({
            data: scopedProductIds.map((id) => ({
              productId: id,
              action: 'BULK_ARCHIVED',
              description: 'Product archived via bulk action',
              actorName,
            })),
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Successfully archived ${res.count} product(s)`,
          };
        }

        case 'DELETE': {
          // Check if any product has order line items
          const orderedItems = await prisma.orderItem.findMany({
            where: {
              productId: { in: scopedProductIds },
              order: { storeId },
            },
            select: { productId: true },
          });

          const nonDeletableIds = new Set(
            orderedItems.map((o) => o.productId).filter(Boolean) as string[]
          );
          const deletableIds = scopedProductIds.filter((id) => !nonDeletableIds.has(id));

          let deletedCount = 0;
          let archivedCount = 0;

          await prisma.$transaction(async (tx) => {
            // Delete products without orders
            if (deletableIds.length > 0) {
              const delRes = await tx.product.deleteMany({
                where: { id: { in: deletableIds }, storeId },
              });
              deletedCount = delRes.count;
            }

            // Products with orders cannot be permanently deleted, archive them instead
            if (nonDeletableIds.size > 0) {
              const archRes = await tx.product.updateMany({
                where: { id: { in: Array.from(nonDeletableIds) }, storeId },
                data: { status: 'ARCHIVED' },
              });
              archivedCount = archRes.count;

              await tx.productActivity.createMany({
                data: Array.from(nonDeletableIds).map((id) => ({
                  productId: id,
                  action: 'BULK_ARCHIVE_ORDERED',
                  description: 'Product archived instead of deleted because orders reference it',
                  actorName,
                })),
              });
            }
          });

          const message =
            archivedCount > 0
              ? `Deleted ${deletedCount} product(s); archived ${archivedCount} product(s) with existing customer orders.`
              : `Deleted ${deletedCount} product(s)`;

          return {
            success: true,
            affectedCount: deletedCount + archivedCount,
            message,
          };
        }

        case 'ADD_TAGS': {
          const tagsToAdd: string[] = (payload?.tags || '')
            .split(',')
            .map((t: string) => t.trim())
            .filter(Boolean);

          if (tagsToAdd.length === 0) {
            return { success: false, affectedCount: 0, message: 'No tags specified to add' };
          }

          const products = await prisma.product.findMany({
            where: { id: { in: scopedProductIds }, storeId },
            select: { id: true, tags: true },
          });

          let updated = 0;
          await prisma.$transaction(async (tx) => {
            for (const prod of products) {
              const currentTags = (prod.tags || '')
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean);
              const combined = Array.from(new Set([...currentTags, ...tagsToAdd])).join(', ');

              await tx.product.update({
                where: { id: prod.id },
                data: { tags: combined },
              });
              updated++;
            }
          });

          return {
            success: true,
            affectedCount: updated,
            message: `Added tags to ${updated} product(s)`,
          };
        }

        case 'REMOVE_TAGS': {
          const tagsToRemove: string[] = (payload?.tags || '')
            .split(',')
            .map((t: string) => t.trim().toLowerCase())
            .filter(Boolean);

          if (tagsToRemove.length === 0) {
            return { success: false, affectedCount: 0, message: 'No tags specified to remove' };
          }

          const products = await prisma.product.findMany({
            where: { id: { in: scopedProductIds }, storeId },
            select: { id: true, tags: true },
          });

          let updated = 0;
          await prisma.$transaction(async (tx) => {
            for (const prod of products) {
              const currentTags = (prod.tags || '')
                .split(',')
                .map((t) => t.trim())
                .filter((t) => t && !tagsToRemove.includes(t.toLowerCase()));
              const resultTags = currentTags.join(', ');

              await tx.product.update({
                where: { id: prod.id },
                data: { tags: resultTags || null },
              });
              updated++;
            }
          });

          return {
            success: true,
            affectedCount: updated,
            message: `Removed tags from ${updated} product(s)`,
          };
        }

        case 'ASSIGN_COLLECTIONS': {
          const collectionIds: string[] = payload?.collectionIds || [];
          if (collectionIds.length === 0) {
            return { success: false, affectedCount: 0, message: 'No collections selected' };
          }

          const ownedCols = await prisma.collection.findMany({
            where: { id: { in: collectionIds }, storeId },
            select: { id: true },
          });
          const validColIds = ownedCols.map((c) => c.id);
          if (validColIds.length === 0) {
            return { success: false, affectedCount: 0, message: 'No valid collections selected for this store' };
          }

          let added = 0;
          await prisma.$transaction(async (tx) => {
            const uncategorized = await ensureUncategorizedCollection(storeId, tx);
            const hasRealCollection = validColIds.some((cid) => cid !== uncategorized.id);

            if (hasRealCollection) {
              await tx.collectionProduct.deleteMany({
                where: {
                  productId: { in: scopedProductIds },
                  collectionId: uncategorized.id,
                },
              });
            }

            for (const productId of scopedProductIds) {
              for (const collectionId of validColIds) {
                const existing = await tx.collectionProduct.findUnique({
                  where: {
                    collectionId_productId: { collectionId, productId },
                  },
                });
                if (!existing) {
                  await tx.collectionProduct.create({
                    data: { collectionId, productId },
                  });
                  added++;
                }
              }
            }
          });

          return {
            success: true,
            affectedCount: scopedProductIds.length,
            message: `Assigned ${scopedProductIds.length} product(s) to collection(s)`,
          };
        }

        case 'REMOVE_COLLECTIONS': {
          const collectionIds: string[] = payload?.collectionIds || [];
          if (collectionIds.length === 0) {
            return { success: false, affectedCount: 0, message: 'No collections selected' };
          }

          const del = await prisma.collectionProduct.deleteMany({
            where: {
              productId: { in: scopedProductIds },
              collectionId: { in: collectionIds },
              collection: { storeId },
            },
          });

          // Ensure any products now without collections are moved to Uncategorized
          const orphaned = await prisma.product.findMany({
            where: {
              storeId,
              id: { in: scopedProductIds },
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

          return {
            success: true,
            affectedCount: del.count,
            message: `Removed collection associations`,
          };
        }

        case 'CHANGE_VENDOR': {
          const newVendor = payload?.vendor?.trim() || null;
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: { vendor: newVendor },
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Updated vendor for ${res.count} product(s)`,
          };
        }

        case 'CHANGE_PRODUCT_TYPE': {
          const newType = payload?.productType?.trim() || null;
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: { productType: newType },
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Updated product type for ${res.count} product(s)`,
          };
        }

        case 'PUBLISH_ONLINE_STORE': {
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: {
              publishedOnlineStore: true,
              publishedAt: new Date(),
            },
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Published ${res.count} product(s) to Online Store`,
          };
        }

        case 'UNPUBLISH_ONLINE_STORE': {
          const res = await prisma.product.updateMany({
            where: { id: { in: scopedProductIds }, storeId },
            data: {
              publishedOnlineStore: false,
            },
          });

          return {
            success: true,
            affectedCount: res.count,
            message: `Unpublished ${res.count} product(s) from Online Store`,
          };
        }

        case 'UPDATE_PRICES': {
          // payload: { mode: 'set' | 'adjust_percent' | 'adjust_amount', value: number }
          const mode = payload?.mode || 'set';
          const value = Number(payload?.value || 0);

          if (isNaN(value)) {
            return { success: false, affectedCount: 0, message: 'Invalid price value' };
          }

          const variants = await prisma.productVariant.findMany({
            where: { productId: { in: scopedProductIds }, product: { storeId } },
            select: { id: true, price: true },
          });

          let updated = 0;
          await prisma.$transaction(async (tx) => {
            for (const v of variants) {
              let newPrice = v.price;
              if (mode === 'set') {
                newPrice = Math.max(0, value);
              } else if (mode === 'adjust_percent') {
                newPrice = Math.max(0, Math.round(v.price * (1 + value / 100) * 100) / 100);
              } else if (mode === 'adjust_amount') {
                newPrice = Math.max(0, Math.round((v.price + value) * 100) / 100);
              }

              await tx.productVariant.update({
                where: { id: v.id },
                data: { price: newPrice },
              });
              updated++;
            }
          });

          return {
            success: true,
            affectedCount: updated,
            message: `Updated prices on ${updated} variant(s) across selected products`,
          };
        }

        case 'UPDATE_INVENTORY': {
          // payload: { mode: 'set' | 'adjust', value: number }
          const mode = payload?.mode || 'set';
          const value = Number(payload?.value || 0);

          if (isNaN(value)) {
            return { success: false, affectedCount: 0, message: 'Invalid inventory quantity' };
          }

          const variants = await prisma.productVariant.findMany({
            where: { productId: { in: scopedProductIds }, product: { storeId } },
            select: { id: true, inventoryQuantity: true },
          });

          let updated = 0;
          await prisma.$transaction(async (tx) => {
            for (const v of variants) {
              let newQty = v.inventoryQuantity;
              if (mode === 'set') {
                newQty = Math.max(0, value);
              } else if (mode === 'adjust') {
                newQty = Math.max(0, v.inventoryQuantity + value);
              }

              await tx.productVariant.update({
                where: { id: v.id },
                data: { inventoryQuantity: newQty },
              });
              updated++;
            }
          });

          return {
            success: true,
            affectedCount: updated,
            message: `Updated inventory for ${updated} variant(s)`,
          };
        }

        default:
          return { success: false, affectedCount: 0, message: `Unknown action: ${action}` };
      }
    } catch (error: any) {
      console.error('Error in executeBulkAction:', error);
      return {
        success: false,
        affectedCount: 0,
        message: error.message || 'Bulk action failed',
      };
    }
  }

  /**
   * Batch update multiple variants for spreadsheet inline editing.
   */
  static async updateVariants(storeId: string, items: BulkVariantUpdateItem[]): Promise<{
    success: boolean;
    updatedCount: number;
    errors?: string[];
  }> {
    if (!items || items.length === 0) {
      return { success: true, updatedCount: 0 };
    }

    const errors: string[] = [];
    let updatedCount = 0;

    const itemIds = items.map((i) => i.id).filter(Boolean) as string[];
    const ownedVariants = await prisma.productVariant.findMany({
      where: { id: { in: itemIds }, product: { storeId } },
      select: { id: true },
    });
    const ownedVariantIds = new Set(ownedVariants.map((v) => v.id));

    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        if (!item.id) {
          errors.push('Missing variant ID');
          continue;
        }
        if (!ownedVariantIds.has(item.id)) {
          errors.push(`Variant "${item.id}" not found in this store`);
          continue;
        }

        const data: any = {};
        if (item.price !== undefined) data.price = Math.max(0, Number(item.price));
        if (item.compareAtPrice !== undefined) {
          data.compareAtPrice = item.compareAtPrice ? Math.max(0, Number(item.compareAtPrice)) : null;
        }
        if (item.costPerItem !== undefined) {
          data.costPerItem = item.costPerItem ? Math.max(0, Number(item.costPerItem)) : null;
        }
        if (item.sku !== undefined) data.sku = item.sku?.trim() || null;
        if (item.barcode !== undefined) data.barcode = item.barcode?.trim() || null;
        if (item.inventoryQuantity !== undefined) {
          data.inventoryQuantity = Math.max(0, Number(item.inventoryQuantity));
        }
        if (item.weight !== undefined) data.weight = item.weight ? Number(item.weight) : null;
        if (item.weightUnit !== undefined) data.weightUnit = item.weightUnit;
        if (item.taxable !== undefined) data.taxable = item.taxable;
        if (item.trackInventory !== undefined) data.trackInventory = item.trackInventory;
        if (item.continueSellingOutOfStock !== undefined) {
          data.continueSellingOutOfStock = item.continueSellingOutOfStock;
        }
        if (item.image !== undefined) data.image = item.image;

        if (Object.keys(data).length > 0) {
          await tx.productVariant.update({
            where: { id: item.id },
            data,
          });
          updatedCount++;
        }
      }
    });

    return {
      success: errors.length === 0,
      updatedCount,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
}
export default ProductBulkUpdateService;
