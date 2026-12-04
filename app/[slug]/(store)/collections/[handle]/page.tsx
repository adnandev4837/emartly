import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/database/prisma';
import ProductCard from '@/components/storefront/ProductCard';
import ProductFilterBar from '@/components/storefront/ProductFilterBar';
import { ChevronRight } from 'lucide-react';
import { StoreFilterConfig } from '@/types/filters';
import { isAppInstalled } from '@/lib/apps/server';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export const revalidate = 0;

interface CollectionPageProps {
  params: Promise<{ slug: string; handle: string }>;
  searchParams: Promise<{
    sort?: string;
    inStock?: string;
    minPrice?: string;
    maxPrice?: string;
    vendor?: string;
    tag?: string;
    customFilter?: string;
  }>;
}

export default async function CollectionDetailPage(props: CollectionPageProps) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const storeId = await resolveStorefrontStoreId();
  let title = 'All Objects';
  let description: string | null =
    'Browse our comprehensive catalog of precision watches, homeware, audio, and apparel.';
  let rawProducts: any[] = [];

  if (params.handle === 'all') {
    rawProducts = await prisma.product.findMany({
      where: { storeId, status: 'ACTIVE' },
      include: {
        variants: true,
        images: true,
        collectionProducts: {
          select: {
            collectionId: true,
            collection: { select: { id: true, handle: true, title: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  } else {
    const collection = await prisma.collection.findUnique({
      where: { storeId_handle: { storeId, handle: params.handle } },
      include: {
        products: {
          orderBy: { position: 'asc' },
          include: {
            product: {
              include: {
                variants: true,
                images: true,
                collectionProducts: {
                  select: {
                    collectionId: true,
                    collection: { select: { id: true, handle: true, title: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!collection || collection.status !== 'ACTIVE') {
      notFound();
    }

    title = collection.title;
    description = collection.description;
    rawProducts = collection.products.map((cp) => cp.product);
  }

  // Check whether Storefront Filters app is installed
  const filtersAppInstalled = await isAppInstalled(storeId, 'storefront-filters');

  // Read storefront filter configuration from store settings only when app is installed
  let filterConfig: StoreFilterConfig | undefined = undefined;
  if (filtersAppInstalled) {
    const storeSettings = await prisma.storeSettings.findUnique({ where: { storeId } });
    if (storeSettings?.filterSettings) {
      try {
        filterConfig = JSON.parse(storeSettings.filterSettings);
      } catch (e) {}
    }
  }

  // Extract available vendors & tags for filtering
  const vendorSet = new Set<string>();
  const tagSet = new Set<string>();
  rawProducts.forEach((p) => {
    if (p.vendor) vendorSet.add(p.vendor);
    if (p.tags) {
      p.tags.split(',').forEach((t: string) => {
        const clean = t.trim();
        if (clean) tagSet.add(clean);
      });
    }
  });
  const availableVendors = Array.from(vendorSet).sort();
  const availableTags = Array.from(tagSet).sort();

  // Apply filters only when Storefront Filters app is installed
  let filteredProducts = [...rawProducts];

  if (filtersAppInstalled) {
  // 1. CUSTOM FILTER (Collection or Specific Product Selection)
  if (searchParams.customFilter && filterConfig?.customFilterGroups) {
    const activeCustomItem = filterConfig.customFilterGroups
      .flatMap((g) => g.items)
      .find((item) => item.id === searchParams.customFilter);

    if (activeCustomItem) {
      if (activeCustomItem.type === 'collection') {
        const targetHandle = activeCustomItem.collectionHandle;
        if (targetHandle && targetHandle !== params.handle) {
          const colData = await prisma.collection.findUnique({
            where: { storeId_handle: { storeId, handle: targetHandle } },
            include: {
              products: {
                orderBy: { position: 'asc' },
                include: {
                  product: {
                    include: {
                      variants: true,
                      images: true,
                      collectionProducts: {
                        select: {
                          collectionId: true,
                          collection: { select: { id: true, handle: true, title: true } },
                        },
                      },
                    },
                  },
                },
              },
            },
          });
          if (colData) {
            filteredProducts = colData.products.map((cp) => cp.product);
          }
        } else {
          filteredProducts = filteredProducts.filter((p) =>
            p.collectionProducts?.some(
              (cp: any) =>
                cp.collectionId === activeCustomItem.collectionId ||
                cp.collection?.handle === activeCustomItem.collectionHandle
            )
          );
        }
      } else if (activeCustomItem.type === 'specific_products') {
        const targetIds = activeCustomItem.productIds || [];
        // Fetch all specific products directly from database by their IDs
        // ensuring ALL selected products show regardless of which collection page the user is currently visiting
        const specificProducts = await prisma.product.findMany({
          where: {
            storeId,
            id: { in: targetIds },
            status: 'ACTIVE',
          },
          include: {
            variants: true,
            images: true,
            collectionProducts: {
              select: {
                collectionId: true,
                collection: { select: { id: true, handle: true, title: true } },
              },
            },
          },
        });
        filteredProducts = specificProducts;
      } else if (activeCustomItem.type === 'tag' && activeCustomItem.tag) {
        const targetTag = activeCustomItem.tag.toLowerCase();
        filteredProducts = filteredProducts.filter((p) =>
          p.tags?.toLowerCase().includes(targetTag)
        );
      }
    }
  }

  // 2. In Stock Filter
  if (searchParams.inStock === 'true') {
    filteredProducts = filteredProducts.filter((p) =>
      p.variants?.some((v: any) => v.inventoryQuantity > 0)
    );
  }

  // 3. Price Filter
  const minPriceNum = searchParams.minPrice ? parseFloat(searchParams.minPrice) : null;
  const maxPriceNum = searchParams.maxPrice ? parseFloat(searchParams.maxPrice) : null;
  if (minPriceNum !== null || maxPriceNum !== null) {
    filteredProducts = filteredProducts.filter((p) => {
      return p.variants?.some((v: any) => {
        const price = Number(v.price);
        if (minPriceNum !== null && price < minPriceNum) return false;
        if (maxPriceNum !== null && price > maxPriceNum) return false;
        return true;
      });
    });
  }

  // 4. Vendor Filter
  if (searchParams.vendor) {
    filteredProducts = filteredProducts.filter(
      (p) => p.vendor?.toLowerCase() === searchParams.vendor?.toLowerCase()
    );
  }

  // 5. Tag Filter
  if (searchParams.tag) {
    const targetTag = searchParams.tag.toLowerCase();
    filteredProducts = filteredProducts.filter((p) =>
      p.tags?.toLowerCase().includes(targetTag)
    );
  }

  // 6. Sorting
  const sort = searchParams.sort || filterConfig?.defaultSort || 'featured';
  if (sort === 'price-asc') {
    filteredProducts.sort((a, b) => {
      const priceA = Math.min(...(a.variants?.map((v: any) => Number(v.price)) || [0]));
      const priceB = Math.min(...(b.variants?.map((v: any) => Number(v.price)) || [0]));
      return priceA - priceB;
    });
  } else if (sort === 'price-desc') {
    filteredProducts.sort((a, b) => {
      const priceA = Math.max(...(a.variants?.map((v: any) => Number(v.price)) || [0]));
      const priceB = Math.max(...(b.variants?.map((v: any) => Number(v.price)) || [0]));
      return priceB - priceA;
    });
  } else if (sort === 'date-desc') {
    filteredProducts.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } else if (sort === 'alpha-asc') {
    filteredProducts.sort((a, b) => a.title.localeCompare(b.title));
  }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Breadcrumbs */}
      <nav className="flex items-center space-x-2 text-xs text-gray-400 mb-8">
        <Link href={`/${params.slug}`} className="hover:text-gray-900 transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/${params.slug}/collections/all`} className="hover:text-gray-900 transition-colors">
          Collections
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-gray-900 font-medium truncate">{title}</span>
      </nav>

      {/* Collection Header */}
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-4">
        <h1 className="text-3xl sm:text-4xl font-serif font-light text-gray-900">{title}</h1>
        {description && (
          <div
            className="text-sm sm:text-base text-gray-500 font-light leading-relaxed"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        )}
      </div>

      {/* Interactive Filter & Sort Bar (only when Storefront Filters app is installed) */}
      {filtersAppInstalled && (
        <ProductFilterBar
          totalCount={filteredProducts.length}
          availableVendors={availableVendors}
          availableTags={availableTags}
          filterConfig={filterConfig}
        />
      )}

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-2xl border border-gray-100 max-w-xl mx-auto space-y-4">
          <p className="text-gray-700 font-medium text-sm">No products matched your active filters.</p>
          <p className="text-gray-500 text-xs">
            Try resetting your custom collection or product selections, or clearing price ranges.
          </p>
          <div>
            <Link
              href={`/${params.slug}/collections/${params.handle}`}
              className="inline-block px-5 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
            >
              Reset Filters
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
