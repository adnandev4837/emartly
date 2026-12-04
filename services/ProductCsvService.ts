import prisma from '@/lib/database/prisma';
import { productService } from './productService';
import { slugify } from '@/lib/utilities';
import { ProductCreateInput, ProductVariantInput } from '@/types/product';

export class ProductCsvService {
  /**
   * Escape a string value for safe RFC 4180 CSV output.
   */
  private static escapeCsvCell(val: any): string {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  /**
   * Parse a raw CSV string into an array of string arrays (rows and cells), handling quoted multiline cells.
   */
  private static parseCsvLines(csvText: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let insideQuotes = false;
    let i = 0;

    while (i < csvText.length) {
      const char = csvText[i];
      const nextChar = csvText[i + 1];

      if (insideQuotes) {
        if (char === '"') {
          if (nextChar === '"') {
            // Escaped quote
            currentCell += '"';
            i += 2;
            continue;
          } else {
            // Closing quote
            insideQuotes = false;
            i++;
            continue;
          }
        } else {
          currentCell += char;
          i++;
          continue;
        }
      } else {
        if (char === '"') {
          insideQuotes = true;
          i++;
          continue;
        } else if (char === ',') {
          currentRow.push(currentCell.trim());
          currentCell = '';
          i++;
          continue;
        } else if (char === '\r') {
          if (nextChar === '\n') i++;
          currentRow.push(currentCell.trim());
          currentCell = '';
          if (currentRow.some((c) => c !== '')) {
            rows.push(currentRow);
          }
          currentRow = [];
          i++;
          continue;
        } else if (char === '\n') {
          currentRow.push(currentCell.trim());
          currentCell = '';
          if (currentRow.some((c) => c !== '')) {
            rows.push(currentRow);
          }
          currentRow = [];
          i++;
          continue;
        } else {
          currentCell += char;
          i++;
          continue;
        }
      }
    }

    if (currentCell || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) {
        rows.push(currentRow);
      }
    }

    return rows;
  }

  /**
   * Export all or selected products to a Shopify-compatible CSV string.
   */
  static async exportToCsv(storeId: string, productIds?: string[]): Promise<string> {
    const where: any = { storeId };
    if (productIds && productIds.length > 0) {
      where.id = { in: productIds };
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        variants: { orderBy: { position: 'asc' } },
        images: { orderBy: { position: 'asc' } },
        options: { orderBy: { position: 'asc' } },
        category: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'Handle',
      'Title',
      'Body (HTML)',
      'Vendor',
      'Product Category',
      'Type',
      'Tags',
      'Published',
      'Option1 Name',
      'Option1 Value',
      'Option2 Name',
      'Option2 Value',
      'Option3 Name',
      'Option3 Value',
      'Variant SKU',
      'Variant Grams',
      'Variant Inventory Qty',
      'Variant Inventory Policy',
      'Variant Fulfillment Service',
      'Variant Price',
      'Variant Compare At Price',
      'Variant Requires Shipping',
      'Variant Taxable',
      'Variant Barcode',
      'Image Src',
      'Image Position',
      'Image Alt Text',
      'Status',
    ];

    const csvLines: string[] = [headers.join(',')];

    for (const product of products) {
      const option1Name = product.options[0]?.name || '';
      const option2Name = product.options[1]?.name || '';
      const option3Name = product.options[2]?.name || '';

      const maxRows = Math.max(product.variants.length, product.images.length, 1);

      for (let index = 0; index < maxRows; index++) {
        const variant = product.variants[index];
        const image = product.images[index];
        const isFirst = index === 0;

        // Weight conversion to grams
        let grams: number | '' = '';
        if (variant?.weight) {
          const unit = (variant.weightUnit || 'kg').toLowerCase();
          if (unit === 'kg') grams = Math.round(variant.weight * 1000);
          else if (unit === 'g') grams = Math.round(variant.weight);
          else if (unit === 'lb') grams = Math.round(variant.weight * 453.592);
          else if (unit === 'oz') grams = Math.round(variant.weight * 28.3495);
        }

        const row = [
          product.handle,
          isFirst ? product.title : '',
          isFirst ? product.description || '' : '',
          isFirst ? product.vendor || '' : '',
          isFirst ? product.category?.name || '' : '',
          isFirst ? product.productType || '' : '',
          isFirst ? product.tags || '' : '',
          isFirst ? (product.publishedOnlineStore ? 'TRUE' : 'FALSE') : '',
          option1Name,
          variant?.option1 || (variant?.title !== 'Default Title' ? variant?.title : '') || '',
          option2Name,
          variant?.option2 || '',
          option3Name,
          variant?.option3 || '',
          variant?.sku || '',
          grams !== '' ? String(grams) : '',
          variant ? String(variant.inventoryQuantity) : '',
          variant?.continueSellingOutOfStock ? 'continue' : 'deny',
          'manual',
          variant ? String(variant.price) : '',
          variant?.compareAtPrice ? String(variant.compareAtPrice) : '',
          variant?.requiresShipping ? 'TRUE' : 'FALSE',
          variant?.taxable ? 'TRUE' : 'FALSE',
          variant?.barcode || '',
          image?.url || '',
          image ? String(image.position || index + 1) : '',
          image?.altText || '',
          isFirst ? product.status.toLowerCase() : '',
        ];

        csvLines.push(row.map((cell) => this.escapeCsvCell(cell)).join(','));
      }
    }

    return csvLines.join('\n');
  }

  /**
   * Import products and variants from CSV text with row-level validation and handle grouping.
   */
  static async importCsv(
    storeId: string,
    csvText: string,
    actorName: string = 'Admin CSV Import'
  ): Promise<{
    success: boolean;
    importedCount: number;
    updatedCount: number;
    failedCount: number;
    errors: string[];
  }> {
    const rawRows = this.parseCsvLines(csvText);
    if (rawRows.length < 2) {
      return {
        success: false,
        importedCount: 0,
        updatedCount: 0,
        failedCount: 0,
        errors: ['CSV file is empty or does not contain header and data rows.'],
      };
    }

    const header = rawRows[0].map((h) => h.toLowerCase().trim());
    const dataRows = rawRows.slice(1);

    const getColIndex = (colNames: string[]): number => {
      for (const name of colNames) {
        const idx = header.indexOf(name.toLowerCase());
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const handleIdx = getColIndex(['handle']);
    const titleIdx = getColIndex(['title']);
    const bodyIdx = getColIndex(['body (html)', 'body', 'description']);
    const vendorIdx = getColIndex(['vendor']);
    const categoryIdx = getColIndex(['product category', 'category']);
    const typeIdx = getColIndex(['type', 'product type']);
    const tagsIdx = getColIndex(['tags']);
    const publishedIdx = getColIndex(['published']);
    const opt1NameIdx = getColIndex(['option1 name']);
    const opt1ValIdx = getColIndex(['option1 value']);
    const opt2NameIdx = getColIndex(['option2 name']);
    const opt2ValIdx = getColIndex(['option2 value']);
    const opt3NameIdx = getColIndex(['option3 name']);
    const opt3ValIdx = getColIndex(['option3 value']);
    const skuIdx = getColIndex(['variant sku', 'sku']);
    const gramsIdx = getColIndex(['variant grams', 'grams']);
    const qtyIdx = getColIndex(['variant inventory qty', 'inventory qty', 'qty', 'quantity']);
    const policyIdx = getColIndex(['variant inventory policy', 'inventory policy']);
    const priceIdx = getColIndex(['variant price', 'price']);
    const comparePriceIdx = getColIndex(['variant compare at price', 'compare at price']);
    const reqShipIdx = getColIndex(['variant requires shipping', 'requires shipping']);
    const taxableIdx = getColIndex(['variant taxable', 'taxable']);
    const barcodeIdx = getColIndex(['variant barcode', 'barcode']);
    const imageSrcIdx = getColIndex(['image src', 'image', 'images']);
    const imageAltIdx = getColIndex(['image alt text', 'alt text']);
    const statusIdx = getColIndex(['status']);

    if (titleIdx === -1 && handleIdx === -1) {
      return {
        success: false,
        importedCount: 0,
        updatedCount: 0,
        failedCount: 0,
        errors: ['CSV must contain at least a "Title" or "Handle" column.'],
      };
    }

    // Group rows by handle (or title slug)
    const grouped = new Map<string, string[][]>();
    for (const row of dataRows) {
      const handleVal = handleIdx !== -1 ? row[handleIdx] : '';
      const titleVal = titleIdx !== -1 ? row[titleIdx] : '';
      const key = handleVal ? slugify(handleVal) : slugify(titleVal);

      if (!key) continue;

      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(row);
    }

    let importedCount = 0;
    let updatedCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const [keyHandle, rows] of Array.from(grouped.entries())) {
      try {
        const firstRow = rows[0];
        const title = (titleIdx !== -1 && firstRow[titleIdx]) ? firstRow[titleIdx].trim() : keyHandle;
        if (!title) {
          failedCount++;
          errors.push(`Row missing product title for key "${keyHandle}"`);
          continue;
        }

        const description = (bodyIdx !== -1 && firstRow[bodyIdx]) ? firstRow[bodyIdx] : null;
        const vendor = (vendorIdx !== -1 && firstRow[vendorIdx]) ? firstRow[vendorIdx] : null;
        const productType = (typeIdx !== -1 && firstRow[typeIdx]) ? firstRow[typeIdx] : null;
        const tags = (tagsIdx !== -1 && firstRow[tagsIdx]) ? firstRow[tagsIdx] : null;

        let status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED' = 'ACTIVE';
        if (statusIdx !== -1 && firstRow[statusIdx]) {
          const s = firstRow[statusIdx].trim().toUpperCase();
          if (s === 'DRAFT') status = 'DRAFT';
          else if (s === 'ARCHIVED') status = 'ARCHIVED';
          else status = 'ACTIVE';
        }

        const published = publishedIdx !== -1 && firstRow[publishedIdx]
          ? firstRow[publishedIdx].trim().toUpperCase() !== 'FALSE'
          : true;

        // Collect Images
        const images: { url: string; altText?: string; position?: number }[] = [];
        const seenImages = new Set<string>();
        let imgPos = 1;
        for (const r of rows) {
          const imgUrl = (imageSrcIdx !== -1 && r[imageSrcIdx]) ? r[imageSrcIdx].trim() : '';
          if (imgUrl && !seenImages.has(imgUrl)) {
            seenImages.add(imgUrl);
            const alt = (imageAltIdx !== -1 && r[imageAltIdx]) ? r[imageAltIdx].trim() : undefined;
            images.push({ url: imgUrl, altText: alt, position: imgPos++ });
          }
        }

        // Collect Options
        const option1Name = opt1NameIdx !== -1 ? firstRow[opt1NameIdx]?.trim() : '';
        const option2Name = opt2NameIdx !== -1 ? firstRow[opt2NameIdx]?.trim() : '';
        const option3Name = opt3NameIdx !== -1 ? firstRow[opt3NameIdx]?.trim() : '';

        const opt1Values = new Set<string>();
        const opt2Values = new Set<string>();
        const opt3Values = new Set<string>();

        const variantsInput: ProductVariantInput[] = [];

        for (const r of rows) {
          const vPriceStr = (priceIdx !== -1 && r[priceIdx]) ? r[priceIdx].trim() : '0';
          const price = parseFloat(vPriceStr) || 0;

          const vCompareStr = (comparePriceIdx !== -1 && r[comparePriceIdx]) ? r[comparePriceIdx].trim() : '';
          const compareAtPrice = vCompareStr ? parseFloat(vCompareStr) || null : null;

          const sku = (skuIdx !== -1 && r[skuIdx]) ? r[skuIdx].trim() : null;
          const barcode = (barcodeIdx !== -1 && r[barcodeIdx]) ? r[barcodeIdx].trim() : null;
          const qtyStr = (qtyIdx !== -1 && r[qtyIdx]) ? r[qtyIdx].trim() : '0';
          const inventoryQuantity = parseInt(qtyStr, 10) || 0;

          const policy = (policyIdx !== -1 && r[policyIdx]) ? r[policyIdx].trim().toLowerCase() : 'deny';
          const continueSellingOutOfStock = policy === 'continue';

          const reqShipStr = (reqShipIdx !== -1 && r[reqShipIdx]) ? r[reqShipIdx].trim().toUpperCase() : 'TRUE';
          const requiresShipping = reqShipStr !== 'FALSE';

          const taxableStr = (taxableIdx !== -1 && r[taxableIdx]) ? r[taxableIdx].trim().toUpperCase() : 'TRUE';
          const taxable = taxableStr !== 'FALSE';

          const gramsStr = (gramsIdx !== -1 && r[gramsIdx]) ? r[gramsIdx].trim() : '';
          const grams = gramsStr ? parseFloat(gramsStr) || 0 : 0;
          const weight = grams > 0 ? grams / 1000 : null; // in kg

          const val1 = opt1ValIdx !== -1 ? r[opt1ValIdx]?.trim() || '' : '';
          const val2 = opt2ValIdx !== -1 ? r[opt2ValIdx]?.trim() || '' : '';
          const val3 = opt3ValIdx !== -1 ? r[opt3ValIdx]?.trim() || '' : '';

          if (val1) opt1Values.add(val1);
          if (val2) opt2Values.add(val2);
          if (val3) opt3Values.add(val3);

          const optionsMap: Record<string, string> = {};
          if (option1Name && val1) optionsMap[option1Name] = val1;
          if (option2Name && val2) optionsMap[option2Name] = val2;
          if (option3Name && val3) optionsMap[option3Name] = val3;

          const variantTitle = [val1, val2, val3].filter(Boolean).join(' / ') || 'Default Title';

          // Avoid duplicating variants in the same CSV block
          const exists = variantsInput.some(
            (v) => (v.sku && sku && v.sku === sku) || v.title === variantTitle
          );

          if (!exists) {
            variantsInput.push({
              title: variantTitle,
              price,
              compareAtPrice,
              sku,
              barcode,
              inventoryQuantity,
              trackInventory: true,
              continueSellingOutOfStock,
              weight,
              weightUnit: 'kg',
              requiresShipping,
              taxable,
              options: optionsMap,
              option1: val1 || null,
              option2: val2 || null,
              option3: val3 || null,
            });
          }
        }

        const optionsConfig: { name: string; values: string[] }[] = [];
        if (option1Name && opt1Values.size > 0) {
          optionsConfig.push({ name: option1Name, values: Array.from(opt1Values) });
        }
        if (option2Name && opt2Values.size > 0) {
          optionsConfig.push({ name: option2Name, values: Array.from(opt2Values) });
        }
        if (option3Name && opt3Values.size > 0) {
          optionsConfig.push({ name: option3Name, values: Array.from(opt3Values) });
        }

        // Check if product already exists by handle within the store
        const existing = await prisma.product.findUnique({
          where: {
            storeId_handle: {
              storeId,
              handle: keyHandle,
            },
          },
        });

        if (existing) {
          // Update product
          await productService.update(
            storeId,
            existing.id,
            {
              title,
              description,
              vendor,
              productType,
              tags,
              status,
              publishedOnlineStore: published,
              options: optionsConfig.length > 0 ? optionsConfig : undefined,
              variants: variantsInput.length > 0 ? variantsInput : undefined,
              images: images.length > 0 ? images : undefined,
            },
            actorName
          );
          updatedCount++;
        } else {
          // Create product
          const createData: ProductCreateInput = {
            title,
            handle: keyHandle,
            description,
            vendor,
            productType,
            tags,
            status,
            publishedOnlineStore: published,
            images,
            options: optionsConfig,
            variants: variantsInput,
          };

          // If no variants in rows, create single default variant
          if (variantsInput.length === 0) {
            createData.price = 0;
            createData.inventoryQuantity = 0;
          }

          await productService.create(storeId, createData, actorName);
          importedCount++;
        }
      } catch (err: any) {
        failedCount++;
        errors.push(`Error importing "${keyHandle}": ${err.message || 'Unknown error'}`);
      }
    }

    return {
      success: errors.length === 0,
      importedCount,
      updatedCount,
      failedCount,
      errors,
    };
  }
}
export default ProductCsvService;
