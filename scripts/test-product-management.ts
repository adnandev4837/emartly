import prisma from '../lib/database/prisma';
import { productService } from '../services/productService';
import VariantGenerationService from '../services/VariantGenerationService';
import ProductBulkUpdateService from '../services/ProductBulkUpdateService';
import ProductCsvService from '../services/ProductCsvService';

async function runTests() {
  console.log('🚀 Starting Comprehensive Shopify Product Management Engine Test Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: any) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`, details ? details : '');
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // Test 1: Cartesian Product & Variant Matrix Generation
    // -------------------------------------------------------------
    console.log('--- Test 1: Cartesian Variant Matrix Generation ---');
    const options = [
      { name: 'Size', values: ['Small', 'Medium', 'Large'] },
      { name: 'Color', values: ['Red', 'Navy'] },
    ];
    const { variants: genVariants } = VariantGenerationService.generateVariants(options, [], {
      defaultPrice: 29.99,
      skuPrefix: 'TEST-TEE',
    });

    assert(
      genVariants.length === 6,
      'Generates correct number of combinations (3 sizes x 2 colors = 6 variants)',
      { length: genVariants.length }
    );

    assert(
      genVariants[0].title === 'Small / Red',
      'Canonical variant title is formatted as "Small / Red"',
      genVariants[0].title
    );

    assert(
      genVariants[0].price === 29.99,
      'Applies default price to generated variants'
    );

    assert(
      Boolean(genVariants[0].sku?.startsWith('TEST-TEE')),
      'Applies SKU prefix to generated variants'
    );

    // -------------------------------------------------------------
    // Test 2: Variant Data Preservation on Option Modification
    // -------------------------------------------------------------
    console.log('\n--- Test 2: Variant Data Preservation on Option Updates ---');
    // Simulate user editing price and SKU on Small / Red variant
    const customVariants = [...genVariants];
    customVariants[0].price = 39.99;
    customVariants[0].sku = 'CUSTOM-SKU-001';
    customVariants[0].inventoryQuantity = 100;

    // Add a 3rd color "Green"
    const expandedOptions = [
      { name: 'Size', values: ['Small', 'Medium', 'Large'] },
      { name: 'Color', values: ['Red', 'Navy', 'Green'] },
    ];

    const { variants: preservedVariants } = VariantGenerationService.generateVariants(
      expandedOptions,
      customVariants,
      { defaultPrice: 29.99, skuPrefix: 'TEST-TEE' }
    );

    assert(
      preservedVariants.length === 9,
      'Generates 9 variants after adding third color (3x3)',
      { length: preservedVariants.length }
    );

    const preservedSmallRed = preservedVariants.find((v) => v.title === 'Small / Red');
    assert(
      preservedSmallRed?.price === 39.99,
      'Preserves custom price ($39.99) on existing variant when option values change',
      preservedSmallRed?.price
    );
    assert(
      preservedSmallRed?.sku === 'CUSTOM-SKU-001',
      'Preserves custom SKU on existing variant',
      preservedSmallRed?.sku
    );
    assert(
      preservedSmallRed?.inventoryQuantity === 100,
      'Preserves custom inventory quantity on existing variant',
      preservedSmallRed?.inventoryQuantity
    );

    // -------------------------------------------------------------
    // Test 3: Transactional Product Creation with Options & Variants
    // -------------------------------------------------------------
    console.log('\n--- Test 3: Transactional Product Creation ---');
    const defaultStore = await prisma.store.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!defaultStore) throw new Error('No store found in DB for testing.');
    const storeId = defaultStore.id;

    const timestamp = Date.now();
    const testTitle = `Polaris Alpine Parka ${timestamp}`;

    const createdProduct = await productService.create(
      storeId,
      {
        title: testTitle,
        handle: `polaris-alpine-parka-${timestamp}`,
        description: '<p>Engineered for extreme arctic climates.</p>',
        vendor: 'DeepMind Outfitter',
        productType: 'Outerwear',
        tags: 'Winter, Warm, Waterproof',
        status: 'ACTIVE',
        publishedOnlineStore: true,
        options: [
          { name: 'Size', values: ['M', 'L'] },
          { name: 'Color', values: ['Black', 'Olive'] },
        ],
        variants: [
          {
            title: 'M / Black',
            price: 299.0,
            compareAtPrice: 349.0,
            costPerItem: 120.0,
            inventoryQuantity: 25,
            sku: `AP-${timestamp}-M-BLK`,
            options: { Size: 'M', Color: 'Black' },
          },
          {
            title: 'M / Olive',
            price: 299.0,
            compareAtPrice: 349.0,
            costPerItem: 120.0,
            inventoryQuantity: 15,
            sku: `AP-${timestamp}-M-OLV`,
            options: { Size: 'M', Color: 'Olive' },
          },
          {
            title: 'L / Black',
            price: 319.0,
            compareAtPrice: 369.0,
            costPerItem: 130.0,
            inventoryQuantity: 30,
            sku: `AP-${timestamp}-L-BLK`,
            options: { Size: 'L', Color: 'Black' },
          },
          {
            title: 'L / Olive',
            price: 319.0,
            compareAtPrice: 369.0,
            costPerItem: 130.0,
            inventoryQuantity: 20,
            sku: `AP-${timestamp}-L-OLV`,
            options: { Size: 'L', Color: 'Olive' },
          },
        ],
        images: [
          { url: 'https://images.unsplash.com/photo-1544923246-77307dd654cb', altText: 'Parka Front' },
          { url: 'https://images.unsplash.com/photo-1544441893-675973e31985', altText: 'Parka Detail' },
        ],
        metafields: [
          { namespace: 'custom', key: 'fill_power', value: '800 Fill Down', type: 'single_line_text_field' },
        ],
      },
      'Test Suite Admin'
    );

    assert(Boolean(createdProduct?.id), 'Product created in Postgres with valid ID');
    if (!createdProduct) throw new Error('Failed to create test product');
    assert(createdProduct.variants.length === 4, 'All 4 variants created and linked');
    assert(createdProduct.images.length === 2, 'All 2 images created and linked');
    assert(createdProduct.options.length === 2, 'Options records persisted');

    // -------------------------------------------------------------
    // Test 4: Price Range Calculation & Inventory Sum
    // -------------------------------------------------------------
    console.log('\n--- Test 4: Price Range & Inventory Summary ---');
    const { products: fetchedList } = await productService.getAll(storeId, {
      search: testTitle,
    });
    const fetchedProduct = fetchedList.find((p) => p.id === createdProduct.id);

    assert(Boolean(fetchedProduct), 'Product retrieved by search query');
    assert(
      fetchedProduct?.priceRange?.isRange === true,
      'Correctly detects price range ($299 to $319)',
      fetchedProduct?.priceRange
    );
    assert(
      fetchedProduct?.priceRange?.min === 299 && fetchedProduct?.priceRange?.max === 319,
      'Price range bounds are min: 299, max: 319'
    );
    assert(
      fetchedProduct?.totalInventory === 90,
      'Total inventory sum is 90 (25 + 15 + 30 + 20)',
      fetchedProduct?.totalInventory
    );

    // -------------------------------------------------------------
    // Test 5: Handle Redirect & Storefront Navigation
    // -------------------------------------------------------------
    console.log('\n--- Test 5: URL Handle Slug Update & Automatic Redirect ---');
    const originalHandle = createdProduct.handle;
    const updatedHandle = `${originalHandle}-updated`;

    await productService.update(
      storeId,
      createdProduct.id,
      {
        handle: updatedHandle,
      },
      'Test Suite Admin'
    );

    // Attempt to lookup by old handle
    const redirectedProduct = await productService.getByHandle(storeId, originalHandle);
    assert(
      redirectedProduct?.id === createdProduct.id,
      'Looking up previous handle automatically resolves to product via ProductRedirect table',
      { resolvedHandle: redirectedProduct?.handle }
    );
    assert(
      redirectedProduct?.handle === updatedHandle,
      'Resolved product has the new updated handle'
    );

    // -------------------------------------------------------------
    // Test 6: Product Duplicate
    // -------------------------------------------------------------
    console.log('\n--- Test 6: Product Duplication ---');
    const duplicated = await productService.duplicate(
      storeId,
      createdProduct.id,
      `${testTitle} (Copy)`,
      'Test Suite Admin'
    );

    assert(Boolean(duplicated?.id), 'Duplicated product created with unique ID');
    if (!duplicated) throw new Error('Failed to duplicate test product');
    assert(
      duplicated.title === `${testTitle} (Copy)`,
      'Duplicate has specified copy title'
    );
    assert(
      duplicated.variants.length === 4,
      'Duplicate inherited all 4 variants'
    );
    assert(
      duplicated.status === 'DRAFT',
      'Duplicated product defaults to DRAFT status for review'
    );

    // -------------------------------------------------------------
    // Test 7: Bulk Actions (Status, Tagging, Price Adjustments)
    // -------------------------------------------------------------
    console.log('\n--- Test 7: Bulk Product Actions ---');
    // Bulk Set Active
    const bulkActiveRes = await ProductBulkUpdateService.executeBulkAction(storeId, {
      action: 'SET_ACTIVE',
      productIds: [duplicated.id],
    });
    assert(bulkActiveRes.success && bulkActiveRes.affectedCount === 1, 'Bulk SET_ACTIVE succeeded');

    // Bulk Add Tags
    const bulkTagRes = await ProductBulkUpdateService.executeBulkAction(storeId, {
      action: 'ADD_TAGS',
      productIds: [createdProduct.id, duplicated.id],
      payload: { tags: 'Archival, LimitedEdition' },
    });
    assert(bulkTagRes.success, 'Bulk ADD_TAGS succeeded');

    const updatedWithTags = await prisma.product.findUnique({
      where: { id: createdProduct.id },
      select: { tags: true },
    });
    assert(
      Boolean(updatedWithTags?.tags?.includes('LimitedEdition')),
      'New tag was appended to existing tags'
    );

    // Bulk Price Adjustment (+10%)
    const bulkPriceRes = await ProductBulkUpdateService.executeBulkAction(storeId, {
      action: 'UPDATE_PRICES',
      productIds: [duplicated.id],
      payload: { mode: 'adjust_percent', value: 10 },
    });
    assert(bulkPriceRes.success, 'Bulk UPDATE_PRICES (+10%) succeeded');

    const dupVariants = await prisma.productVariant.findMany({
      where: { productId: duplicated.id },
      orderBy: { position: 'asc' },
    });
    // 299 * 1.1 = 328.9
    assert(
      dupVariants[0].price === 328.9,
      'Variant price adjusted by +10% correctly (299 -> 328.9)',
      dupVariants[0].price
    );

    // -------------------------------------------------------------
    // Test 8: Spreadsheet Variant Batch Updates
    // -------------------------------------------------------------
    console.log('\n--- Test 8: Spreadsheet Variant Batch Updates ---');
    const firstVariantId = createdProduct.variants[0].id;
    const batchRes = await ProductBulkUpdateService.updateVariants(storeId, [
      {
        id: firstVariantId,
        price: 305.5,
        inventoryQuantity: 99,
        sku: 'UPDATED-SKU-TEST',
      },
    ]);

    assert(batchRes.success && batchRes.updatedCount === 1, 'Batch update of variant succeeded');
    const reloadedVariant = await prisma.productVariant.findUnique({
      where: { id: firstVariantId },
    });
    assert(reloadedVariant?.price === 305.5, 'Variant price updated to 305.5');
    assert(reloadedVariant?.inventoryQuantity === 99, 'Variant inventory updated to 99');
    assert(reloadedVariant?.sku === 'UPDATED-SKU-TEST', 'Variant SKU updated');

    // -------------------------------------------------------------
    // Test 9: Shopify-Compatible CSV Export
    // -------------------------------------------------------------
    console.log('\n--- Test 9: CSV Export ---');
    const csvExport = await ProductCsvService.exportToCsv(storeId, [createdProduct.id]);
    assert(csvExport.includes('Handle,Title,Body (HTML)'), 'CSV contains standard Shopify headers');
    assert(csvExport.includes(updatedHandle), 'CSV contains product handle');
    assert(csvExport.includes('Black') && csvExport.includes('M'), 'CSV contains individual option values (Size: M, Color: Black)');

    // -------------------------------------------------------------
    // Test 10: Shopify-Compatible CSV Import
    // -------------------------------------------------------------
    console.log('\n--- Test 10: CSV Import ---');
    const sampleCsv = `Handle,Title,Body (HTML),Vendor,Type,Tags,Published,Option1 Name,Option1 Value,Option2 Name,Option2 Value,Variant SKU,Variant Price,Variant Inventory Qty,Status
csv-test-hoodie-${timestamp},CSV Test Hoodie,<p>Cozy hoodie</p>,Acme,Apparel,Sweater,TRUE,Size,S,Color,Black,HOOD-S-BLK,59.99,50,active
csv-test-hoodie-${timestamp},,,,,,,Size,M,Color,Black,HOOD-M-BLK,59.99,40,active
csv-test-hoodie-${timestamp},,,,,,,Size,L,Color,Black,HOOD-L-BLK,64.99,30,active`;

    const importRes = await ProductCsvService.importCsv(storeId, sampleCsv, 'CSV Test Suite');
    assert(importRes.success, 'CSV Import succeeded with 0 errors', importRes.errors);
    assert(importRes.importedCount === 1, 'Successfully imported 1 multi-variant product');

    const importedProduct = await prisma.product.findUnique({
      where: { storeId_handle: { storeId, handle: `csv-test-hoodie-${timestamp}` } },
      include: { variants: true, options: true },
    });
    assert(Boolean(importedProduct), 'Imported product exists in database');
    assert(importedProduct?.variants.length === 3, 'Imported product has all 3 variants');
    assert(importedProduct?.options.length === 2, 'Imported product has Size and Color options');

    // -------------------------------------------------------------
    // Clean up test records
    // -------------------------------------------------------------
    console.log('\n--- Cleanup ---');
    await prisma.product.deleteMany({
      where: {
        id: { in: [createdProduct.id, duplicated.id, importedProduct!.id] },
      },
    });
    console.log('  🧹 Cleaned up temporary test products from database.\n');

    console.log(`========================================`);
    console.log(`Test Suite Completed: ${passed} Passed, ${failed} Failed`);
    console.log(`========================================`);

    if (failed > 0) process.exit(1);
  } catch (error) {
    console.error('Unhandled error during test execution:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
