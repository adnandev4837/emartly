import React from 'react';
import { themeService } from '@/services/themeService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import PreviewCanvasClient from '@/components/preview/PreviewCanvasClient';
import prisma from '@/lib/database/prisma';

export const revalidate = 0;

export default async function ThemePreviewPage(
  props: {
    searchParams: Promise<{ template?: string; targetId?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const storeId = await resolveStorefrontStoreId();
  const templateHandle = searchParams.template || 'index';
  const fullTheme = await themeService.getFullThemeData(storeId, templateHandle);
  const activeTemplate =
    fullTheme.templates.find((t) => t.handle === templateHandle) ||
    fullTheme.templates.find((t) => t.pageType === 'home') ||
    fullTheme.templates[0];

  const sections = activeTemplate?.sections || [];

  // Provide mock or live sample product/collection if previewing product or collection template
  let sampleProduct: any = null;
  let sampleCollection: any = null;

  if (activeTemplate?.pageType === 'product') {
    sampleProduct = await prisma.product.findFirst({
      where: { storeId, status: 'ACTIVE' },
      include: { variants: true, images: true },
    });
  } else if (activeTemplate?.pageType === 'collection') {
    sampleCollection = await prisma.collection.findFirst({
      where: { storeId, status: 'ACTIVE' },
    });
  }

  // Provide sample products for featured-collection and product grids in live preview
  const sampleProducts = await prisma.product.findMany({
    where: { storeId, status: 'ACTIVE' },
    take: 8,
    include: { variants: true, images: true },
  });

  return (
    <PreviewCanvasClient
      initialSections={sections}
      initialSettings={fullTheme.settings}
      templateHandle={templateHandle}
      sampleProduct={sampleProduct}
      sampleCollection={sampleCollection}
      sampleProducts={sampleProducts}
    />
  );
}
