import prisma from '../lib/database/prisma';
import { themeService } from '../services/themeService';
import { BLOCK_REGISTRY, BLOCK_CATEGORIES } from '../services/blockRegistry';

async function runTests() {
  console.log('🚀 Starting Shopify-Inspired Advanced Custom Section & Multi-Block Builder Test Suite...\n');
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

  let createdSectionId: string | null = null;
  let instantiatedSectionId: string | null = null;
  let createdTemplateHandle = 'test-promo-capsule-' + Date.now();

  try {
    // -------------------------------------------------------------
    // Test 1: Verify Block Registry Completeness
    // -------------------------------------------------------------
    console.log('--- Test 1: Block Registry Schema & Categories ---');
    const blockTypes = Object.keys(BLOCK_REGISTRY);
    assert(blockTypes.length >= 20, `Block registry contains 20+ specialized block types (found ${blockTypes.length})`);

    const expectedBlocks = [
      'heading', 'text', 'rich-text', 'subheading', 'announcement-text', 'custom-html',
      'image', 'video', 'icon', 'logo', 'button', 'secondary-button', 'link',
      'columns', 'spacer', 'divider', 'product-card', 'collection-card',
      'image-with-text', 'cta', 'container', 'row', 'grid', 'product', 'collection'
    ];
    const allExpectedPresent = expectedBlocks.every((type) => BLOCK_REGISTRY[type] !== undefined);
    assert(allExpectedPresent, 'All required Text, Media, Action, Layout, and Store Data blocks are registered');

    assert(BLOCK_CATEGORIES.length >= 5, 'Block categories cover text, media, action, layout, and store_data');

    // -------------------------------------------------------------
    // Test 2: Fetch Default Theme & Active Template
    // -------------------------------------------------------------
    console.log('\n--- Test 2: Fetch Default Theme and Templates ---');
    const defaultStore = await prisma.store.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!defaultStore) throw new Error('No store found');
    const storeId = defaultStore.id;

    const activeTheme = await themeService.getActiveTheme(storeId);
    assert(!!activeTheme, `Active theme found: "${activeTheme?.name}" (${activeTheme?.id})`);

    const homeTemplate = await prisma.pageTemplate.findFirst({
      where: { themeId: activeTheme.id, handle: 'index' },
    });
    assert(!!homeTemplate, `Home template found: "${homeTemplate?.name}" (${homeTemplate?.id})`);

    const productTemplate = await prisma.pageTemplate.findFirst({
      where: { themeId: activeTheme.id, handle: 'default-product' },
    });
    assert(!!productTemplate, `Product template found: "${productTemplate?.name}" (${productTemplate?.id})`);

    // -------------------------------------------------------------
    // Test 3: Construct Multi-Block Custom Section
    // -------------------------------------------------------------
    console.log('\n--- Test 3: Construct Multi-Block Custom Section ---');
    const initialBlocks = [
      {
        id: 'block-head-01',
        type: 'heading',
        isVisible: true,
        text: 'Summer Solstice Capsule 2026',
        level: 'h2',
        fontSize: '3xl',
        align: 'center',
        fontFamily: 'serif',
      },
      {
        id: 'block-text-01',
        type: 'text',
        isVisible: true,
        content: 'Engineered with sustainable brushed titanium and sapphire crystal. Hand-finished in our Kyoto atelier.',
        align: 'center',
        fontSize: 'base',
        color: '#475569',
      },
      {
        id: 'block-img-01',
        type: 'image',
        isVisible: true,
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
        aspectRatio: '16/9',
        borderRadius: 'rounded-2xl',
        altText: 'Minimal Chronograph Presentation',
      },
      {
        id: 'block-btn-01',
        type: 'button',
        isVisible: true,
        text: 'Explore Capsule',
        link: '/collections/all',
        variant: 'primary',
        size: 'md',
      },
      {
        id: 'block-btn-02',
        type: 'secondary-button',
        isVisible: true,
        text: 'Watch Atelier Film',
        link: '/story',
        variant: 'outline',
        size: 'md',
      },
      {
        id: 'block-prod-01',
        type: 'product-card',
        isVisible: true,
        title: 'Minimal Titanium Chronograph',
        vendor: 'AURA KYOTO',
        price: '$450.00',
        compareAtPrice: '$520.00',
        imageUrl: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800',
      },
      {
        id: 'block-div-01',
        type: 'divider',
        isVisible: true,
        style: 'dashed',
        color: '#cbd5e1',
        width: 'w-3/4',
        margin: 32,
      },
    ];

    const sectionSettings = {
      sectionTitle: 'Summer Solstice Showcase',
      layoutMode: 'stack',
      containerWidth: 'max-w-5xl',
      blockGap: 'gap-8',
      paddingY: 'py-20',
      backgroundColor: '#f8fafc',
    };

    const newSection = await prisma.themeSection.create({
      data: {
        themeId: activeTheme.id,
        templateId: homeTemplate!.id,
        sectionId: `custom-section-${Date.now().toString().slice(-4)}`,
        sectionType: 'custom-section',
        position: 99,
        isVisible: true,
        settings: JSON.stringify(sectionSettings),
        blocks: JSON.stringify(initialBlocks),
      },
    });

    createdSectionId = newSection.id;
    assert(!!newSection.id, `Created Custom Section with ID: ${newSection.id}`);
    
    const parsedBlocks = JSON.parse(newSection.blocks || '[]');
    assert(parsedBlocks.length === 7, `Section contains 7 distinct blocks (found ${parsedBlocks.length})`);
    assert(parsedBlocks[0].type === 'heading', 'First block is Heading');
    assert(parsedBlocks[3].type === 'button', 'Fourth block is Primary Button');
    assert(parsedBlocks[5].type === 'product-card', 'Sixth block is Store Data Product Card');

    // -------------------------------------------------------------
    // Test 4: Block Operations (Reorder, Visibility, Duplicate)
    // -------------------------------------------------------------
    console.log('\n--- Test 4: Block Reordering, Visibility, and Duplication ---');
    
    // Move Divider from last position (index 6) to second position (index 1)
    const reorderedBlocks = [...parsedBlocks];
    const [movedDivider] = reorderedBlocks.splice(6, 1);
    reorderedBlocks.splice(1, 0, movedDivider);

    // Duplicate Primary Button
    const btnToDuplicate = reorderedBlocks.find((b: any) => b.id === 'block-btn-01');
    const duplicatedBtn = {
      ...btnToDuplicate,
      id: `block-btn-copy-${Date.now().toString().slice(-4)}`,
      text: 'Explore Capsule (Duplicate)',
    };
    reorderedBlocks.splice(5, 0, duplicatedBtn);

    // Toggle Visibility of Secondary Button
    const secBtnIndex = reorderedBlocks.findIndex((b: any) => b.id === 'block-btn-02');
    reorderedBlocks[secBtnIndex].isVisible = false;

    // Update section in database
    const updatedSection = await prisma.themeSection.update({
      where: { id: newSection.id },
      data: {
        blocks: JSON.stringify(reorderedBlocks),
      },
    });

    const refreshedBlocks = JSON.parse(updatedSection.blocks || '[]');
    assert(refreshedBlocks.length === 8, `Block count increased from 7 to 8 after duplication (found ${refreshedBlocks.length})`);
    assert(refreshedBlocks[1].type === 'divider', 'Divider successfully reordered to index 1');
    assert(refreshedBlocks.some((b: any) => b.id.includes('copy')), 'Duplicated block persisted with unique ID');
    
    const updatedSecBtn = refreshedBlocks.find((b: any) => b.id === 'block-btn-02');
    assert(updatedSecBtn.isVisible === false, 'Secondary Button visibility successfully toggled to false');

    // -------------------------------------------------------------
    // Test 5: Save Custom Section as Reusable Template
    // -------------------------------------------------------------
    console.log('\n--- Test 5: Save as Reusable CustomSectionTemplate ---');
    const savedTemplate = await themeService.saveCustomSectionTemplate(storeId, {
      name: 'Promotional Capsule Banner',
      handle: createdTemplateHandle,
      category: 'Promotions',
      description: 'Multi-block promotional feature showcasing heading, story, imagery, product, and action buttons.',
      icon: 'Sparkles',
      schema: { settings: [], blocks: [] },
      defaultSettings: sectionSettings,
      defaultBlocks: reorderedBlocks,
    });

    assert(savedTemplate.handle === createdTemplateHandle, `Saved reusable template with handle: ${savedTemplate.handle}`);
    
    const parsedDefaultBlocks = JSON.parse(savedTemplate.defaultBlocks || '[]');
    assert(parsedDefaultBlocks.length === 8, `Reusable template contains all 8 customized blocks`);

    // Verify it appears in themeService.getFullThemeData
    const fullThemeData = await themeService.getFullThemeData(storeId, 'index');
    const foundInLibrary = fullThemeData.customSections.find((cs) => cs.handle === createdTemplateHandle);
    assert(!!foundInLibrary, `Template "${createdTemplateHandle}" is returned in Custom Sections Library`);

    // -------------------------------------------------------------
    // Test 6: Instantiate Saved Custom Section on Another Template
    // -------------------------------------------------------------
    console.log('\n--- Test 6: Instantiate Custom Section Template on Product Page ---');
    const instantiated = await themeService.addSection(
      storeId,
      activeTheme.id,
      productTemplate!.id,
      createdTemplateHandle
    );

    instantiatedSectionId = instantiated.id;
    assert(!!instantiated.id, `Instantiated section on Product Template with ID: ${instantiated.id}`);
    assert(instantiated.sectionType === createdTemplateHandle, `SectionType correctly matches custom handle: ${instantiated.sectionType}`);

    const instantiatedBlocks = Array.isArray(instantiated.blocks)
      ? instantiated.blocks
      : JSON.parse(instantiated.blocks || '[]');
    assert(instantiatedBlocks.length === 8, `Instantiated section inherits all 8 blocks from template library`);
    assert(instantiatedBlocks[0].type === 'heading', 'First block in instantiated section is Heading');
    assert(instantiatedBlocks[1].type === 'divider', 'Second block in instantiated section is Divider');

    const instantiatedSettings = typeof instantiated.settings === 'object'
      ? instantiated.settings
      : JSON.parse(instantiated.settings || '{}');
    assert(instantiatedSettings.containerWidth === 'max-w-5xl', 'Instantiated section inherits containerWidth "max-w-5xl"');
    assert(instantiatedSettings.backgroundColor === '#f8fafc', 'Instantiated section inherits backgroundColor "#f8fafc"');

  } catch (error: any) {
    console.error('Test execution failed with error:', error);
    failed++;
  } finally {
    // -------------------------------------------------------------
    // Cleanup Test Artifacts
    // -------------------------------------------------------------
    console.log('\n--- Cleanup: Removing Test Sections and Templates ---');
    if (createdSectionId) {
      await prisma.themeSection.delete({ where: { id: createdSectionId } }).catch(() => {});
      console.log(`  Cleaned up test section: ${createdSectionId}`);
    }
    if (instantiatedSectionId) {
      await prisma.themeSection.delete({ where: { id: instantiatedSectionId } }).catch(() => {});
      console.log(`  Cleaned up instantiated section: ${instantiatedSectionId}`);
    }
    if (createdTemplateHandle) {
      await prisma.customSectionTemplate.deleteMany({ where: { handle: createdTemplateHandle } }).catch(() => {});
      console.log(`  Cleaned up custom template handle: ${createdTemplateHandle}`);
    }

    console.log(`\n========================================`);
    console.log(`Custom Section & Multi-Block Builder Test Summary:`);
    console.log(`  Passed: ${passed}`);
    console.log(`  Failed: ${failed}`);
    console.log(`========================================\n`);

    await prisma.$disconnect();

    if (failed > 0) {
      process.exit(1);
    }
  }
}

runTests();
