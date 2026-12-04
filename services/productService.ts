import prisma from '@/lib/database/prisma';
import { slugify } from '@/lib/utilities';
import { ensureUncategorizedCollection } from '@/services/collectionService';
import {
  ProductCreateInput,
  ProductUpdateInput,
  ProductFilterParams,
  ProductVariantInput,
} from '@/types/product';
import VariantGenerationService from './VariantGenerationService';

export const productService = {
  /**
   * Query products with comprehensive filters, sorting, price-range calculation, and pagination.
   */
  async getAll(storeId: string, params?: ProductFilterParams) {
    const page = Math.max(1, Number(params?.page) || 1);
    const limit = Math.max(1, Math.min(250, Number(params?.limit) || 50));
    const skip = (page - 1) * limit;

    const where: any = { storeId };

    // 1. Status Filter
    if (params?.status && params.status !== 'ALL') {
      where.status = params.status;
    }

    // 2. Product Type Filter
    if (params?.productType && params.productType !== 'ALL') {
      where.productType = params.productType;
    }

    // 3. Vendor Filter
    if (params?.vendor && params.vendor !== 'ALL') {
      where.vendor = params.vendor;
    }

    // 4. Category Filter
    if (params?.categoryId && params.categoryId !== 'ALL') {
      where.categoryId = params.categoryId;
    }

    // 5. Collection Filter
    if (params?.collectionId && params.collectionId !== 'ALL') {
      where.collectionProducts = {
        some: { collectionId: params.collectionId },
      };
    }

    // 6. Tag Filter
    if (params?.tag && params.tag !== 'ALL') {
      where.tags = { contains: params.tag, mode: 'insensitive' };
    }

    // 7. Stock Status Filter
    if (params?.stockStatus === 'inStock') {
      where.variants = { some: { inventoryQuantity: { gt: 0 } } };
    } else if (params?.stockStatus === 'lowStock') {
      where.variants = { some: { inventoryQuantity: { lte: 10, gt: 0 } } };
    } else if (params?.stockStatus === 'outOfStock') {
      where.variants = { every: { inventoryQuantity: { lte: 0 } } };
    }

    // 8. Price Range Filter
    if (params?.priceMin !== undefined || params?.priceMax !== undefined) {
      const priceFilter: any = {};
      if (params.priceMin !== undefined) priceFilter.gte = Number(params.priceMin);
      if (params.priceMax !== undefined) priceFilter.lte = Number(params.priceMax);
      where.variants = {
        ...(where.variants || {}),
        some: { price: priceFilter },
      };
    }

    // 9. Search query (title, vendor, SKU, or tags)
    if (params?.search && params.search.trim() !== '') {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { vendor: { contains: q, mode: 'insensitive' } },
        { tags: { contains: q, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    // 10. Sorting
    let orderBy: any = { createdAt: 'desc' };
    if (params?.sortBy === 'title_asc') orderBy = { title: 'asc' };
    else if (params?.sortBy === 'title_desc') orderBy = { title: 'desc' };
    else if (params?.sortBy === 'created_asc') orderBy = { createdAt: 'asc' };
    else if (params?.sortBy === 'created_desc') orderBy = { createdAt: 'desc' };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          variants: { orderBy: { position: 'asc' } },
          images: { orderBy: { position: 'asc' } },
          options: { orderBy: { position: 'asc' } },
          category: { select: { id: true, name: true, handle: true } },
          collectionProducts: {
            include: { collection: { select: { id: true, title: true, handle: true } } },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    // Enrich with calculated price range and total inventory
    const enrichedProducts = products.map((p) => {
      const prices = p.variants.map((v) => v.price);
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
      const totalInventory = p.variants.reduce((sum, v) => sum + v.inventoryQuantity, 0);

      return {
        ...p,
        totalInventory,
        variantCount: p.variants.length,
        priceRange: {
          min: minPrice,
          max: maxPrice,
          isRange: minPrice !== maxPrice,
        },
      };
    });

    return {
      products: enrichedProducts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  },

  /**
   * Get product by ID with full details for editing.
   */
  async getById(storeId: string, id: string) {
    const product = await prisma.product.findFirst({
      where: { id, storeId },
      include: {
        variants: {
          orderBy: { position: 'asc' },
          include: {
            inventoryLevels: {
              include: { location: true },
            },
          },
        },
        images: { orderBy: { position: 'asc' } },
        options: { orderBy: { position: 'asc' } },
        category: true,
        collectionProducts: {
          include: {
            collection: true,
          },
        },
        metafields: true,
        activities: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });

    if (!product) return null;

    // Parse optionsJson on variants if present
    const enrichedVariants = product.variants.map((v) => {
      let optionsMap: Record<string, string> = {};
      try {
        if (v.optionsJson) optionsMap = JSON.parse(v.optionsJson);
      } catch {}
      return {
        ...v,
        options: optionsMap,
      };
    });

    return {
      ...product,
      variants: enrichedVariants,
    };
  },

  /**
   * Get product by unique handle for storefront rendering.
   */
  async getByHandle(storeId: string, handle: string): Promise<any> {
    const product = await prisma.product.findUnique({
      where: {
        storeId_handle: {
          storeId,
          handle,
        },
      },
      include: {
        variants: {
          where: { status: 'ACTIVE' },
          orderBy: { position: 'asc' },
        },
        images: { orderBy: { position: 'asc' } },
        options: { orderBy: { position: 'asc' } },
        category: true,
        collectionProducts: {
          include: {
            collection: true,
          },
        },
        metafields: true,
      },
    });

    // Check redirect table if product not found
    if (!product) {
      const redirect = await prisma.productRedirect.findFirst({
        where: {
          oldHandle: handle,
          product: { storeId },
        },
        include: { product: true },
      });
      if (redirect && redirect.product) {
        return this.getByHandle(storeId, redirect.newHandle);
      }
      return null;
    }

    return product;
  },

  /**
   * Create a new product with options, variants, media, collections, and audit trail inside a transaction.
   */
  async create(storeId: string, data: ProductCreateInput, actorName?: string) {
    const baseHandle = data.handle ? slugify(data.handle) : slugify(data.title);
    let uniqueHandle = baseHandle;
    let count = 1;
    while (
      await prisma.product.findUnique({
        where: { storeId_handle: { storeId, handle: uniqueHandle } },
      })
    ) {
      uniqueHandle = `${baseHandle}-${count++}`;
    }

    const createdId = await prisma.$transaction(async (tx) => {
      // 1. Generate or prepare variants
      let finalVariants: ProductVariantInput[] = [];

      if (data.options && data.options.length > 0) {
        const generation = VariantGenerationService.generateVariants(
          data.options,
          data.variants || [],
          {
            defaultPrice: Number(data.price || 0),
            defaultCompareAtPrice: data.compareAtPrice ? Number(data.compareAtPrice) : null,
            defaultCostPerItem: data.costPerItem ? Number(data.costPerItem) : null,
            defaultInventory: Number(data.inventoryQuantity || 0),
            skuPrefix: uniqueHandle.slice(0, 4).toUpperCase(),
          }
        );
        finalVariants = generation.variants;
      } else if (data.variants && data.variants.length > 0) {
        finalVariants = data.variants;
      } else {
        // Single default variant
        finalVariants = [
          {
            title: 'Default Title',
            sku: data.sku || `${uniqueHandle.slice(0, 4).toUpperCase()}-01`,
            barcode: data.barcode || null,
            price: Number(data.price || 0),
            compareAtPrice: data.compareAtPrice ? Number(data.compareAtPrice) : null,
            costPerItem: data.costPerItem ? Number(data.costPerItem) : null,
            inventoryQuantity: Number(data.inventoryQuantity || 0),
            trackInventory: data.trackInventory ?? true,
            continueSellingOutOfStock: data.continueSellingOutOfStock ?? false,
            weight: Number(data.weight || 0),
            weightUnit: data.weightUnit || 'kg',
            requiresShipping: data.requiresShipping ?? true,
            taxable: data.taxable ?? true,
            position: 0,
            options: {},
          },
        ];
      }

      // 2. Prepare images data
      let imagesData: any[] = [];
      let featuredImageUrl: string | null = data.featuredImage || null;

      if (data.images && data.images.length > 0) {
        imagesData = data.images.map((img, idx) => {
          if (typeof img === 'string') {
            return { url: img, position: idx, altText: data.title };
          }
          return {
            url: img.url,
            position: img.position ?? idx,
            altText: img.altText || data.title,
          };
        });
        if (!featuredImageUrl && imagesData.length > 0) {
          featuredImageUrl = imagesData[0].url;
        }
      }

      // 3. Create Product Record
      const product = await tx.product.create({
        data: {
          storeId,
          title: data.title,
          handle: uniqueHandle,
          description: data.description || null,
          productType: data.productType || null,
          vendor: data.vendor || null,
          tags: data.tags || null,
          status: data.status || 'ACTIVE',
          featuredImage: featuredImageUrl,
          categoryId: data.categoryId || null,
          requiresShipping: data.requiresShipping ?? true,
          isPhysical: data.isPhysical ?? true,
          weight: data.weight ? Number(data.weight) : 0,
          weightUnit: data.weightUnit || 'kg',
          countryOfOrigin: data.countryOfOrigin || null,
          hsCode: data.hsCode || null,
          publishedOnlineStore: data.publishedOnlineStore ?? true,
          publishedAt: data.publishedOnlineStore ? new Date() : null,
          taxable: data.taxable ?? true,
          template: data.template || 'default',
          seoTitle: data.seoTitle || `${data.title} | Store`,
          seoDescription: data.seoDescription || data.description?.slice(0, 150) || null,
        },
      });

      // 4. Create Product Options
      if (data.options && data.options.length > 0) {
        await tx.productOption.createMany({
          data: data.options.map((opt, idx) => ({
            productId: product.id,
            name: opt.name.trim(),
            position: idx,
            valuesJson: JSON.stringify(opt.values.map((v) => v.trim()).filter(Boolean)),
          })),
        });
      }

      // 5. Create Variants
      if (finalVariants.length > 0) {
        await tx.productVariant.createMany({
          data: finalVariants.map((v, idx) => ({
            productId: product.id,
            title: v.title,
            sku: v.sku || `${uniqueHandle.slice(0, 4).toUpperCase()}-${idx + 1}`,
            barcode: v.barcode || null,
            price: Number(v.price || 0),
            compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
            costPerItem: v.costPerItem ? Number(v.costPerItem) : null,
            inventoryQuantity: Number(v.inventoryQuantity || 0),
            trackInventory: v.trackInventory ?? true,
            continueSellingOutOfStock: v.continueSellingOutOfStock ?? false,
            weight: Number(v.weight || 0),
            weightUnit: v.weightUnit || 'kg',
            requiresShipping: v.requiresShipping ?? true,
            taxable: v.taxable ?? true,
            image: v.image || null,
            status: v.status || 'ACTIVE',
            position: v.position ?? idx,
            option1: v.option1 || null,
            option2: v.option2 || null,
            option3: v.option3 || null,
            optionsJson: JSON.stringify(v.options || {}),
          })),
        });

        const createdVariants = await tx.productVariant.findMany({
          where: { productId: product.id },
          orderBy: { position: 'asc' },
        });

        if (data.variants && data.variants.length > 0) {
          const levelRows: Array<{ variantId: string; locationId: string; available: number }> = [];
          data.variants.forEach((v, idx) => {
            const createdVariant = createdVariants[idx];
            if (createdVariant && v.locationInventory && v.locationInventory.length > 0) {
              for (const li of v.locationInventory) {
                levelRows.push({
                  variantId: createdVariant.id,
                  locationId: li.locationId,
                  available: Number(li.available) || 0,
                });
              }
            }
          });
          if (levelRows.length > 0) {
            await tx.inventoryLevel.createMany({ data: levelRows });
          }
        } else if (
          data.locationInventory &&
          data.locationInventory.length > 0 &&
          createdVariants[0]
        ) {
          await tx.inventoryLevel.createMany({
            data: data.locationInventory.map((li) => ({
              variantId: createdVariants[0].id,
              locationId: li.locationId,
              available: Number(li.available) || 0,
            })),
          });
        }
      }

      // 6. Create Images
      if (imagesData.length > 0) {
        await tx.productImage.createMany({
          data: imagesData.map((img) => ({
            productId: product.id,
            url: img.url,
            position: img.position,
            altText: img.altText,
          })),
        });
      }

      // 7. Associate Collections (fallback to Uncategorized when none selected)
      const uncategorized = await ensureUncategorizedCollection(storeId, tx);
      const requestedCollectionIds = (data.collectionIds || []).filter((cid) => cid !== uncategorized.id);
      let validCollectionIds: string[] = [];
      if (requestedCollectionIds.length > 0) {
        const ownedCols = await tx.collection.findMany({
          where: { id: { in: requestedCollectionIds }, storeId },
          select: { id: true },
        });
        validCollectionIds = ownedCols.map((c) => c.id);
      }
      const finalCollectionIds = validCollectionIds.length > 0 ? validCollectionIds : [uncategorized.id];

      await tx.collectionProduct.createMany({
        data: finalCollectionIds.map((colId, idx) => ({
          productId: product.id,
          collectionId: colId,
          position: idx,
        })),
      });

      // 8. Create Metafields
      if (data.metafields && data.metafields.length > 0) {
        await tx.productMetafield.createMany({
          data: data.metafields.map((mf) => ({
            productId: product.id,
            namespace: mf.namespace || 'custom',
            key: mf.key,
            value: mf.value,
            type: mf.type || 'single_line_text_field',
          })),
        });
        for (const mf of data.metafields) {
          if ((mf.namespace || 'custom') !== 'product_data' && mf.key?.trim()) {
            const cleanKey = mf.key.trim();
            const titleFromKey = cleanKey
              .replace(/_/g, ' ')
              .replace(/\b\w/g, (c) => c.toUpperCase());
            await tx.metafieldDefinition.upsert({
              where: { key: cleanKey },
              create: { title: titleFromKey, key: cleanKey, type: mf.type || 'single_line_text_field' },
              update: { type: mf.type || 'single_line_text_field' },
            });
          }
        }
      }

      // 9. Log Activity
      await tx.productActivity.create({
        data: {
          productId: product.id,
          action: 'CREATED',
          description: `Product "${product.title}" created with ${finalVariants.length} variant(s).`,
          actorName: actorName || 'Admin',
        },
      });

      return product.id;
    }, { maxWait: 10000, timeout: 30000 });

    return await this.getById(storeId, createdId);
  },

  /**
   * Update an existing product with variant diffing, options preservation, media sync, and SEO redirects.
   */
  async update(storeId: string, id: string, data: ProductUpdateInput, actorName?: string) {
    const existing = await this.getById(storeId, id);
    if (!existing) {
      throw new Error(`Product with ID "${id}" not found.`);
    }

    return prisma.$transaction(async (tx) => {
      // 1. Handle URL handle changes and track redirect
      let newHandle = existing.handle;
      if (data.handle && data.handle !== existing.handle) {
        newHandle = slugify(data.handle);
        // Verify unique within store
        const handleInUse = await tx.product.findFirst({
          where: { storeId, handle: newHandle, id: { not: id } },
        });
        if (handleInUse) {
          throw new Error(`Handle "${newHandle}" is already in use by another product.`);
        }

        // Upsert redirect scoped by productId + oldHandle
        await tx.productRedirect.upsert({
          where: {
            productId_oldHandle: {
              productId: id,
              oldHandle: existing.handle,
            },
          },
          update: { newHandle },
          create: {
            productId: id,
            oldHandle: existing.handle,
            newHandle,
          },
        });
      }

      // 2. Update Core Product attributes
      const updatePayload: any = {
        title: data.title !== undefined ? data.title : existing.title,
        handle: newHandle,
        description: data.description !== undefined ? data.description : existing.description,
        productType: data.productType !== undefined ? data.productType : existing.productType,
        vendor: data.vendor !== undefined ? data.vendor : existing.vendor,
        tags: data.tags !== undefined ? data.tags : existing.tags,
        status: data.status !== undefined ? data.status : existing.status,
        featuredImage: data.featuredImage !== undefined ? data.featuredImage : existing.featuredImage,
        categoryId: data.categoryId !== undefined ? data.categoryId : existing.categoryId,
        requiresShipping: data.requiresShipping !== undefined ? data.requiresShipping : existing.requiresShipping,
        isPhysical: data.isPhysical !== undefined ? data.isPhysical : existing.isPhysical,
        weight:
          data.weight !== undefined
            ? data.weight !== null
              ? Number(data.weight)
              : null
            : existing.weight,
        weightUnit: data.weightUnit !== undefined ? data.weightUnit : existing.weightUnit,
        countryOfOrigin: data.countryOfOrigin !== undefined ? data.countryOfOrigin : existing.countryOfOrigin,
        hsCode: data.hsCode !== undefined ? data.hsCode : existing.hsCode,
        publishedOnlineStore: data.publishedOnlineStore !== undefined ? data.publishedOnlineStore : existing.publishedOnlineStore,
        taxable: data.taxable !== undefined ? data.taxable : existing.taxable,
        template: data.template !== undefined ? data.template : existing.template,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle : existing.seoTitle,
        seoDescription: data.seoDescription !== undefined ? data.seoDescription : existing.seoDescription,
      };

      if (data.publishedOnlineStore && !existing.publishedOnlineStore) {
        updatePayload.publishedAt = new Date();
      }

      await tx.product.update({
        where: { id },
        data: updatePayload,
      });

      // 3. Update Options & Variants if options, variants, or single-variant fields are passed
      const hasSingleVariantUpdates =
        data.price !== undefined ||
        data.compareAtPrice !== undefined ||
        data.costPerItem !== undefined ||
        data.sku !== undefined ||
        data.barcode !== undefined ||
        data.inventoryQuantity !== undefined ||
        data.locationInventory !== undefined ||
        data.trackInventory !== undefined ||
        data.continueSellingOutOfStock !== undefined ||
        data.weight !== undefined ||
        data.weightUnit !== undefined ||
        data.requiresShipping !== undefined ||
        data.taxable !== undefined;

      if (data.options !== undefined || data.variants !== undefined || hasSingleVariantUpdates) {
        // If options are explicitly modified
        if (data.options !== undefined) {
          await tx.productOption.deleteMany({ where: { productId: id } });
          if (data.options.length > 0) {
            await tx.productOption.createMany({
              data: data.options.map((opt, idx) => ({
                productId: id,
                name: opt.name.trim(),
                position: idx,
                valuesJson: JSON.stringify(opt.values.map((v) => v.trim()).filter(Boolean)),
              })),
            });
          }
        }

        // Determine variants to persist
        let targetVariants: ProductVariantInput[] = [];

        if (data.options && data.options.length > 0) {
          const generated = VariantGenerationService.generateVariants(
            data.options,
            data.variants || existing.variants as any,
            {
              defaultPrice: Number(data.price ?? existing.variants[0]?.price ?? 0),
              defaultCompareAtPrice: data.compareAtPrice ?? existing.variants[0]?.compareAtPrice,
              defaultCostPerItem: data.costPerItem ?? existing.variants[0]?.costPerItem,
              defaultInventory: Number(data.inventoryQuantity ?? existing.variants[0]?.inventoryQuantity ?? 0),
              skuPrefix: newHandle.slice(0, 4).toUpperCase(),
            }
          );
          targetVariants = generated.variants;
        } else if (data.variants && data.variants.length > 0) {
          targetVariants = data.variants;
        } else if (hasSingleVariantUpdates) {
          // Single-variant update
          const v0 = existing.variants[0];
          targetVariants = [
            {
              id: v0?.id,
              title: v0?.title || 'Default Title',
              sku: data.sku !== undefined ? data.sku : v0?.sku,
              barcode: data.barcode !== undefined ? data.barcode : v0?.barcode,
              price: data.price !== undefined ? Number(data.price) : v0?.price || 0,
              compareAtPrice: data.compareAtPrice !== undefined ? data.compareAtPrice : v0?.compareAtPrice,
              costPerItem: data.costPerItem !== undefined ? data.costPerItem : v0?.costPerItem,
              inventoryQuantity: data.inventoryQuantity !== undefined ? Number(data.inventoryQuantity) : v0?.inventoryQuantity || 0,
              trackInventory: data.trackInventory !== undefined ? data.trackInventory : v0?.trackInventory,
              continueSellingOutOfStock: data.continueSellingOutOfStock !== undefined ? data.continueSellingOutOfStock : v0?.continueSellingOutOfStock,
              weight:
                data.weight !== undefined
                  ? data.weight !== null
                    ? Number(data.weight)
                    : null
                  : v0?.weight,
              weightUnit: data.weightUnit || v0?.weightUnit || 'kg',
              requiresShipping: data.requiresShipping !== undefined ? data.requiresShipping : v0?.requiresShipping,
              taxable: data.taxable !== undefined ? data.taxable : v0?.taxable,
              image: v0?.image || null,
              status: 'ACTIVE',
              position: 0,
              options: {},
            },
          ];
        }

        if (targetVariants.length > 0) {
          const targetIds = targetVariants.map((v) => v.id).filter(Boolean) as string[];

          // Delete variants that were removed
          await tx.productVariant.deleteMany({
            where: {
              productId: id,
              id: { notIn: targetIds },
            },
          });

          // Upsert target variants
          for (let idx = 0; idx < targetVariants.length; idx++) {
            const v = targetVariants[idx];
            const variantData = {
              title: v.title,
              sku: v.sku || `${newHandle.slice(0, 4).toUpperCase()}-${idx + 1}`,
              barcode: v.barcode || null,
              price: Number(v.price || 0),
              compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
              costPerItem: v.costPerItem ? Number(v.costPerItem) : null,
              inventoryQuantity: Number(v.inventoryQuantity || 0),
              trackInventory: v.trackInventory ?? true,
              continueSellingOutOfStock: v.continueSellingOutOfStock ?? false,
              weight:
                v.weight !== undefined && v.weight !== null ? Number(v.weight) : null,
              weightUnit: v.weightUnit || 'kg',
              requiresShipping: v.requiresShipping ?? true,
              taxable: v.taxable ?? true,
              image: v.image || null,
              status: v.status || 'ACTIVE',
              position: v.position ?? idx,
              option1: v.option1 || null,
              option2: v.option2 || null,
              option3: v.option3 || null,
              optionsJson: JSON.stringify(v.options || {}),
            };

            let targetVariantId: string;
            if (v.id) {
              await tx.productVariant.update({
                where: { id: v.id },
                data: variantData,
              });
              targetVariantId = v.id;
            } else {
              const created = await tx.productVariant.create({
                data: {
                  ...variantData,
                  productId: id,
                },
              });
              targetVariantId = created.id;
            }

            if (v.locationInventory && v.locationInventory.length > 0) {
              for (const li of v.locationInventory) {
                await tx.inventoryLevel.upsert({
                  where: {
                    variantId_locationId: {
                      variantId: targetVariantId,
                      locationId: li.locationId,
                    },
                  },
                  create: {
                    variantId: targetVariantId,
                    locationId: li.locationId,
                    available: Number(li.available) || 0,
                  },
                  update: {
                    available: Number(li.available) || 0,
                  },
                });
              }
            }
          }

          if (
            data.locationInventory &&
            data.locationInventory.length > 0 &&
            (!data.variants || data.variants.length === 0)
          ) {
            const targetVariant = await tx.productVariant.findFirst({
              where: { productId: id },
              orderBy: { position: 'asc' },
            });
            if (targetVariant) {
              for (const li of data.locationInventory) {
                await tx.inventoryLevel.upsert({
                  where: {
                    variantId_locationId: {
                      variantId: targetVariant.id,
                      locationId: li.locationId,
                    },
                  },
                  create: {
                    variantId: targetVariant.id,
                    locationId: li.locationId,
                    available: Number(li.available) || 0,
                  },
                  update: {
                    available: Number(li.available) || 0,
                  },
                });
              }
            }
          }
        }
      }

      // 4. Update Images if provided
      if (data.images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (data.images.length > 0) {
          await tx.productImage.createMany({
            data: data.images.map((img, idx) => {
              if (typeof img === 'string') {
                return { productId: id, url: img, position: idx, altText: data.title || existing.title };
              }
              return {
                productId: id,
                url: img.url,
                position: img.position ?? idx,
                altText: img.altText || data.title || existing.title,
              };
            }),
          });
        }
      }

      // 5. Update Collections if provided (fallback to Uncategorized when empty)
      if (data.collectionIds !== undefined) {
        const uncategorized = await ensureUncategorizedCollection(storeId, tx);
        const nonUncatIds = data.collectionIds.filter((cid) => cid !== uncategorized.id);
        let validIds: string[] = [];
        if (nonUncatIds.length > 0) {
          const ownedCols = await tx.collection.findMany({
            where: { id: { in: nonUncatIds }, storeId },
            select: { id: true },
          });
          validIds = ownedCols.map((c) => c.id);
        }
        const finalCollectionIds = validIds.length > 0 ? validIds : [uncategorized.id];

        await tx.collectionProduct.deleteMany({ where: { productId: id } });
        await tx.collectionProduct.createMany({
          data: finalCollectionIds.map((colId, idx) => ({
            productId: id,
            collectionId: colId,
            position: idx,
          })),
        });
      }

      // 6. Update Metafields if provided (replace product's metafields so removals persist per product)
      if (data.metafields !== undefined) {
        await tx.productMetafield.deleteMany({
          where: { productId: id },
        });
        if (data.metafields.length > 0) {
          await tx.productMetafield.createMany({
            data: data.metafields.map((mf) => ({
              productId: id,
              namespace: mf.namespace || 'custom',
              key: mf.key,
              value: mf.value,
              type: mf.type || 'single_line_text_field',
            })),
          });
          for (const mf of data.metafields) {
            if ((mf.namespace || 'custom') !== 'product_data' && mf.key?.trim()) {
              const cleanKey = mf.key.trim();
              const titleFromKey = cleanKey
                .replace(/_/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase());
              await tx.metafieldDefinition.upsert({
                where: { key: cleanKey },
                create: { title: titleFromKey, key: cleanKey, type: mf.type || 'single_line_text_field' },
                update: { type: mf.type || 'single_line_text_field' },
              });
            }
          }
        }
      }

      // 7. Log Activity
      await tx.productActivity.create({
        data: {
          productId: id,
          action: 'UPDATED',
          description: `Product "${data.title || existing.title}" was updated.`,
          actorName: actorName || 'Admin',
        },
      });

      return tx.product.findUnique({
        where: { id },
        include: {
          variants: true,
          images: true,
          options: true,
          collectionProducts: true,
          metafields: true,
        },
      });
    }, { maxWait: 10000, timeout: 30000 });
  },

  /**
   * Delete product or archive if referenced in order history.
   */
  async delete(storeId: string, id: string, actorName?: string) {
    const existing = await prisma.product.findFirst({
      where: { id, storeId },
      include: {
        variants: {
          include: {
            cartItems: true,
          },
        },
      },
    });

    if (!existing) {
      throw new Error(`Product with ID "${id}" does not exist.`);
    }

    // Check if any variant has been ordered
    const variantIds = existing.variants.map((v) => v.id);
    const orderItemsCount = await prisma.orderItem.count({
      where: { variantId: { in: variantIds } },
    });

    if (orderItemsCount > 0) {
      // Safe archival: do not delete records referenced in historical orders
      await prisma.product.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });
      await prisma.productActivity.create({
        data: {
          productId: id,
          action: 'STATUS_CHANGED',
          description: `Product archived due to existing order history.`,
          actorName: actorName || 'Admin',
        },
      });
      return { archived: true, id };
    }

    return prisma.product.delete({
      where: { id },
    });
  },

  /**
   * Duplicate product with variants and options.
   */
  async duplicate(storeId: string, id: string, newTitle?: string, actorName?: string) {
    const original = await this.getById(storeId, id);
    if (!original) throw new Error('Original product not found.');

    const title = newTitle || `${original.title} (Copy)`;
    const handle = `${slugify(title)}-${Date.now().toString().slice(-4)}`;

    return this.create(
      storeId,
      {
        title,
        handle,
        description: original.description,
        productType: original.productType,
        vendor: original.vendor,
        tags: original.tags,
        status: 'DRAFT', // Duplicates start as Draft
        featuredImage: original.featuredImage,
        categoryId: original.categoryId,
        requiresShipping: original.requiresShipping,
        isPhysical: original.isPhysical,
        weight: original.weight,
        weightUnit: original.weightUnit,
        countryOfOrigin: original.countryOfOrigin,
        hsCode: original.hsCode,
        options: original.options.map((opt) => ({
          name: opt.name,
          values: JSON.parse(opt.valuesJson || '[]'),
        })),
        variants: original.variants.map((v) => ({
          title: v.title,
          sku: `${v.sku || 'SKU'}-COPY`,
          barcode: null,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          costPerItem: v.costPerItem,
          inventoryQuantity: v.inventoryQuantity,
          trackInventory: v.trackInventory,
          continueSellingOutOfStock: v.continueSellingOutOfStock,
          weight: v.weight,
          weightUnit: v.weightUnit,
          requiresShipping: v.requiresShipping,
          taxable: v.taxable,
          image: v.image,
          options: v.options,
          option1: v.option1,
          option2: v.option2,
          option3: v.option3,
        })),
        images: original.images.map((img) => ({
          url: img.url,
          altText: img.altText,
          position: img.position,
        })),
        collectionIds: original.collectionProducts.map((cp) => cp.collectionId),
      },
      actorName
    );
  },
};

export default productService;
