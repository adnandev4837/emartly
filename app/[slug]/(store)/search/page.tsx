import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/database/prisma';
import ProductCard from '@/components/storefront/ProductCard';
import ProductFilterBar from '@/components/storefront/ProductFilterBar';
import { Search as SearchIcon } from 'lucide-react';
import { StoreFilterConfig } from '@/types/filters';
import { isAppInstalled } from '@/lib/apps/server';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export const revalidate = 0;

interface SearchPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    sort?: string;
    inStock?: string;
    minPrice?: string;
    maxPrice?: string;
    vendor?: string;
    tag?: string;
    customFilter?: string;
  }>;
}

export default async function SearchPage(props: SearchPageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const storeId = await resolveStorefrontStoreId();
  const query = searchParams.q?.trim() || '';

  const rawProducts = query
    ? await prisma.product.findMany({
        where: {
          storeId,
          status: 'ACTIVE',
          OR: [
            { title: { contains: query } },
            { vendor: { contains: query } },
            { tags: { contains: query } },
            { description: { contains: query } },
          ],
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
        orderBy: { createdAt: 'desc' },
      })
    : [];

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

  // Extract available vendors & tags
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
        if (targetHandle) {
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
        }
      } else if (activeCustomItem.type === 'specific_products') {
        const targetIds = activeCustomItem.productIds || [];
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

  // 2. In Stock
  if (searchParams.inStock === 'true') {
    filteredProducts = filteredProducts.filter((p) =>
      p.variants?.some((v: any) => v.inventoryQuantity > 0)
    );
  }

  // 3. Price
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

  // 4. Vendor
  if (searchParams.vendor) {
    filteredProducts = filteredProducts.filter(
      (p) => p.vendor?.toLowerCase() === searchParams.vendor?.toLowerCase()
    );
  }

  // 5. Tag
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Search Header Form */}
      <div className="max-w-2xl mx-auto text-center space-y-4 mb-10">
        <h1 className="text-3xl font-serif font-light text-gray-900">Search Studio Objects</h1>
        <form method="GET" action="/search" className="relative flex items-center">
          <SearchIcon className="w-5 h-5 absolute left-4 text-gray-400" />
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Search by keyword, product name, or material..."
            className="w-full pl-12 pr-28 py-3.5 bg-gray-50 border border-gray-200 rounded-full text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
          />
          <button
            type="submit"
            className="absolute right-2 px-5 py-2 bg-gray-900 text-white rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
          >
            Search
          </button>
        </form>

        {query && (
          <p className="text-xs text-gray-500">
            {rawProducts.length} {rawProducts.length === 1 ? 'object' : 'objects'} found matching "{query}"
          </p>
        )}
      </div>

      {/* Filter and Sort Bar (only when Storefront Filters app is installed and results exist) */}
      {filtersAppInstalled && rawProducts.length > 0 && (
        <ProductFilterBar
          totalCount={filteredProducts.length}
          availableVendors={availableVendors}
          availableTags={availableTags}
          filterConfig={filterConfig}
        />
      )}

      {/* Results */}
      {query && rawProducts.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100 max-w-xl mx-auto">
          <p className="text-gray-500 text-sm mb-4">
            No products matched your search. Try searching for "watch", "kettle", or "leather".
          </p>
          <Link
            href={`/${params.slug}/collections/all`}
            className="px-6 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
          >
            Browse All Objects
          </Link>
        </div>
      ) : query && filteredProducts.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100 max-w-xl mx-auto space-y-4">
          <p className="text-gray-700 font-medium text-sm">No objects match your active filter selections.</p>
          <Link
            href={`/${params.slug}/search?q=${encodeURIComponent(query)}`}
            className="inline-block px-5 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
          >
            Reset Filters
          </Link>
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
