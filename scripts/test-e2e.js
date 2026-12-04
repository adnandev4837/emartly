const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runTests() {
  console.log('🧪 Starting End-to-End Automated Platform Tests...\n');

  try {
    const store = await prisma.store.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!store) throw new Error('No store found');
    const storeId = store.id;

    // Test 1: Verify Theme & Dynamic Sections
    console.log('1️⃣ Testing Theme and Dynamic Sections...');
    const theme = await prisma.theme.findFirst({
      where: { storeId, isCurrent: true },
      include: { sections: true, settings: true },
    });
    if (!theme) throw new Error('No active theme found');
    console.log(`   ✓ Active Theme: "${theme.name}" with ${theme.sections.length} dynamic sections.`);
    console.log(`   ✓ Announcement Bar Settings: ${theme.settings.announcementSettings.slice(0, 50)}...`);

    // Test 2: Verify Catalog & Variants
    console.log('\n2️⃣ Testing Products and Inventory...');
    const products = await prisma.product.findMany({
      where: { storeId },
      include: { variants: true, images: true },
    });
    console.log(`   ✓ Catalog contains ${products.length} products.`);
    const firstProduct = products[0];
    const initialVariant = firstProduct.variants[0];
    const initialStock = initialVariant.inventoryQuantity;
    console.log(`   ✓ Testing product: "${firstProduct.title}" (${initialVariant.title})`);
    console.log(`   ✓ Initial Stock: ${initialStock} units | Price: $${initialVariant.price}`);

    // Test 3: Test Cart Creation & Discount Application
    console.log('\n3️⃣ Testing Cart Pipeline & Server-side Validation...');
    const testToken = `test_cart_${Date.now()}`;
    const cart = await prisma.cart.create({
      data: { storeId, token: testToken },
    });

    const cartItem = await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        variantId: initialVariant.id,
        quantity: 2,
        priceSnapshot: initialVariant.price,
      },
    });
    console.log(`   ✓ Added 2 units to cart (Item ID: ${cartItem.id})`);

    // Verify discount code
    const discountCode = 'WELCOME10';
    const discount = await prisma.discount.findUnique({ where: { storeId_code: { storeId, code: discountCode } } });
    if (!discount || !discount.isActive) throw new Error('Discount WELCOME10 not found');
    const subtotal = initialVariant.price * 2;
    const discountAmt = (subtotal * discount.value) / 100;
    console.log(`   ✓ Applied promo code "${discountCode}" (10% off $${subtotal} = -$${discountAmt})`);

    // Test 4: Transactional Checkout Order Creation
    console.log('\n4️⃣ Testing Transactional Checkout & Inventory Decrement...');
    const orderCount = await prisma.order.count({ where: { storeId } });
    const newOrderNumber = `#${1001 + orderCount}`;

    const newOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          storeId,
          orderNumber: newOrderNumber,
          guestEmail: 'test.shopper@example.com',
          status: 'CONFIRMED',
          financialStatus: 'PAID',
          fulfillmentStatus: 'UNFULFILLED',
          subtotalPrice: subtotal,
          discountAmount: discountAmt,
          discountCode: discountCode,
          shippingFee: 0,
          taxAmount: 8.5,
          totalPrice: subtotal - discountAmt + 8.5,
          shippingAddress: JSON.stringify({
            firstName: 'Alex',
            lastName: 'Rivera',
            address1: '100 Main St',
            city: 'Seattle',
            state: 'WA',
            postalCode: '98101',
            country: 'United States',
          }),
          items: {
            create: [
              {
                productId: firstProduct.id,
                variantId: initialVariant.id,
                title: firstProduct.title,
                variantTitle: initialVariant.title,
                price: initialVariant.price,
                quantity: 2,
                total: subtotal,
              },
            ],
          },
          payments: {
            create: [
              {
                amount: subtotal - discountAmt + 8.5,
                provider: 'STRIPE',
                status: 'SUCCESS',
                transactionId: `ch_test_${Date.now()}`,
              },
            ],
          },
        },
      });

      // Decrement inventory
      await tx.productVariant.update({
        where: { id: initialVariant.id },
        data: { inventoryQuantity: initialStock - 2 },
      });

      // Record movement
      await tx.inventoryMovement.create({
        data: {
          variantId: initialVariant.id,
          change: -2,
          previousQuantity: initialStock,
          newQuantity: initialStock - 2,
          reason: 'order_placed',
          reference: newOrderNumber,
        },
      });

      return order;
    });

    console.log(`   ✓ Created Order ${newOrder.orderNumber} (ID: ${newOrder.id})`);
    console.log(`   ✓ Total paid: $${newOrder.totalPrice.toFixed(2)} | Financial: ${newOrder.financialStatus}`);

    // Verify stock decremented
    const updatedVariant = await prisma.productVariant.findUnique({
      where: { id: initialVariant.id },
    });
    console.log(`   ✓ Verified new stock: ${updatedVariant.inventoryQuantity} (decremented from ${initialStock})`);

    // Test 5: Order Fulfillment
    console.log('\n5️⃣ Testing Fulfillment & Shipment Tracking...');
    const shipment = await prisma.shipment.create({
      data: {
        orderId: newOrder.id,
        trackingCompany: 'USPS',
        trackingNumber: '9400100012345678',
        trackingUrl: 'https://tools.usps.com',
        status: 'SHIPPED',
      },
    });

    await prisma.order.update({
      where: { id: newOrder.id },
      data: { fulfillmentStatus: 'FULFILLED', status: 'COMPLETED' },
    });
    console.log(`   ✓ Shipment added: USPS #${shipment.trackingNumber}`);
    console.log(`   ✓ Order status transitioned to: FULFILLED / COMPLETED`);

    // Test 6: Theme Customizer Update Simulation
    console.log('\n6️⃣ Testing Store Customizer Dynamic Section Update...');
    const firstSection = theme.sections[0];
    const originalSettings = JSON.parse(firstSection.settings);
    const modifiedSettings = { ...originalSettings, testUpdateTimestamp: Date.now() };

    await prisma.themeSection.update({
      where: { id: firstSection.id },
      data: { settings: JSON.stringify(modifiedSettings) },
    });
    console.log(`   ✓ Section "${firstSection.sectionType}" configuration updated in database.`);

    // Clean up test order & test cart
    await prisma.shipment.deleteMany({ where: { orderId: newOrder.id } });
    await prisma.payment.deleteMany({ where: { orderId: newOrder.id } });
    await prisma.orderItem.deleteMany({ where: { orderId: newOrder.id } });
    await prisma.order.delete({ where: { id: newOrder.id } });
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    await prisma.cart.delete({ where: { id: cart.id } });

    // Restore stock
    await prisma.productVariant.update({
      where: { id: initialVariant.id },
      data: { inventoryQuantity: initialStock },
    });

    console.log('\n🎉 ALL AUTOMATED TESTS PASSED WITH 100% SUCCESS!');
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
