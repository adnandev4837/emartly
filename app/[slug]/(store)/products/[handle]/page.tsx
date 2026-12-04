import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { productService } from '@/services/productService';
import { themeService } from '@/services/themeService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import DynamicSectionRenderer from '@/components/storefront/DynamicSectionRenderer';

export const revalidate = 0;

export default async function ProductDetailPage(
  props: {
    params: Promise<{ slug: string; handle: string }>;
  }
) {
  const params = await props.params;
  const storeId = await resolveStorefrontStoreId();
  const product = await productService.getByHandle(storeId, params.handle);

  if (!product || product.status !== 'ACTIVE') {
    notFound();
  }

  // If handle changed and was redirected via ProductRedirect
  if (product.handle !== params.handle) {
    redirect(`/${params.slug}/products/${product.handle}`);
  }

  // Resolve template for this product
  const templateHandle = (product as any).template || 'default-product';
  const themeData = await themeService.getParsedThemeData(storeId, 'product', templateHandle);
  const { sections, settings } = themeData;

  return (
    <div className="w-full">
      {sections.map((section) => (
        <DynamicSectionRenderer
          key={section.id}
          section={section}
          cardStyle={settings.productCardStyle}
          product={product}
        />
      ))}
    </div>
  );
}
