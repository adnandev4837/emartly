import prisma from '../lib/database/prisma';
import { discountService } from '../services/discountService';
import { DiscountEligibilityService } from '../services/DiscountEligibilityService';
import { DiscountCalculationService } from '../services/DiscountCalculationService';
import { DiscountCombinationService } from '../services/DiscountCombinationService';
import { AutomaticDiscountService } from '../services/AutomaticDiscountService';
import { DiscountValidationService } from '../services/DiscountValidationService';
import { DiscountUsageService } from '../services/DiscountUsageService';
import { CheckoutPricingService } from '../services/CheckoutPricingService';
import { orderService } from '../services/orderService';
import { cartService } from '../services/cartService';

async function runAllTests() {
  console.log('================================================================');
  console.log('STARTING COMPLETE 30-SCENARIO DISCOUNT ENGINE TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: any) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName}`, details || '');
      failed++;
    }
  }

  // Fetch a sample product from DB for targeting tests
  const sampleProduct = await prisma.product.findFirst({
    include: { variants: true, collectionProducts: true },
  });
  if (!sampleProduct || sampleProduct.variants.length === 0) {
    throw new Error('No products found in DB for testing.');
  }
  const storeId = sampleProduct.storeId;

  const sampleVariant = sampleProduct.variants[0];
  const unitPrice = sampleVariant.price || 50;

  // Cleanup helper for test discounts
  const createdTestDiscountIds: string[] = [];
  async function cleanupDiscount(id: string) {
    try {
      await prisma.discountTarget.deleteMany({ where: { discountId: id } });
      await prisma.discountCondition.deleteMany({ where: { discountId: id } });
      await prisma.discountUsage.deleteMany({ where: { discountId: id } });
      await prisma.appliedDiscount.deleteMany({ where: { discountId: id } });
      await prisma.discount.deleteMany({ where: { id } });
    } catch {}
  }

  try {
    // -------------------------------------------------------------
    // Test 1: Percentage Product Discount
    // -------------------------------------------------------------
    const disc1 = await discountService.create(storeId, {
      title: 'TEST 1: 20% Off Sample Product',
      category: 'PRODUCT',
      method: 'CODE',
      code: `T1_PROD20_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 20,
      appliesTo: 'PRODUCTS',
      targets: [{ targetType: 'PRODUCT', targetId: sampleProduct.id }],
    });
    createdTestDiscountIds.push(disc1.id);

    const context1 = {
      items: [
        {
          variantId: sampleVariant.id,
          productId: sampleProduct.id,
          title: sampleProduct.title,
          price: 100,
          quantity: 2,
          lineTotal: 200,
        },
      ],
      subtotal: 200,
      currency: 'USD',
      discountCode: disc1.code,
    };

    const res1 = await CheckoutPricingService.calculatePricing(storeId, context1);
    assert(
      res1.productDiscountAmount === 40,
      'Test 1: 20% Product Discount yields $40 savings on $200 line total',
      res1
    );

    // -------------------------------------------------------------
    // Test 2: Fixed Product Discount
    // -------------------------------------------------------------
    const disc2 = await discountService.create(storeId, {
      title: 'TEST 2: $15 Off Sample Product',
      category: 'PRODUCT',
      method: 'CODE',
      code: `T2_PROD15_${Date.now()}`,
      valueType: 'FIXED_AMOUNT',
      value: 15,
      appliesTo: 'PRODUCTS',
      targets: [{ targetType: 'PRODUCT', targetId: sampleProduct.id }],
    });
    createdTestDiscountIds.push(disc2.id);

    const res2 = await CheckoutPricingService.calculatePricing(storeId, {
      ...context1,
      discountCode: disc2.code,
    });
    assert(
      res2.productDiscountAmount === 15,
      'Test 2: Fixed $15 Product Discount yields exactly $15 off',
      res2
    );

    // -------------------------------------------------------------
    // Test 3: Buy X Get Y (BXGY)
    // -------------------------------------------------------------
    const disc3 = await discountService.create(storeId, {
      title: 'TEST 3: Buy 2 Get 1 Free',
      category: 'PRODUCT',
      method: 'CODE',
      code: `T3_BXGY_${Date.now()}`,
      valueType: 'BUY_X_GET_Y',
      value: 100,
      appliesTo: 'ALL',
      configurationJson: JSON.stringify({
        buyQuantity: 2,
        getQuantity: 1,
        discountType: 'FREE',
        discountValue: 100,
      }),
    });
    createdTestDiscountIds.push(disc3.id);

    // Cart with 3 units of $50 each (total $150). Buy 2, Get 1 Free -> $50 discount
    const res3 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [
        {
          variantId: sampleVariant.id,
          productId: sampleProduct.id,
          title: sampleProduct.title,
          price: 50,
          quantity: 3,
          lineTotal: 150,
        },
      ],
      subtotal: 150,
      currency: 'USD',
      discountCode: disc3.code,
    });
    assert(
      res3.productDiscountAmount === 50,
      'Test 3: Buy 2 Get 1 Free yields exactly 1 item free ($50 savings on 3 items)',
      res3
    );

    // -------------------------------------------------------------
    // Test 4: Percentage Order Discount
    // -------------------------------------------------------------
    const disc4 = await discountService.create(storeId, {
      title: 'TEST 4: 15% Off Order',
      category: 'ORDER',
      method: 'CODE',
      code: `T4_ORDER15_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 15,
    });
    createdTestDiscountIds.push(disc4.id);

    const res4 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 200, quantity: 1, lineTotal: 200 }],
      subtotal: 200,
      currency: 'USD',
      discountCode: disc4.code,
    });
    assert(
      res4.orderDiscountAmount === 30,
      'Test 4: 15% Order Discount on $200 yields $30 discount',
      res4
    );

    // -------------------------------------------------------------
    // Test 5: Fixed Order Discount
    // -------------------------------------------------------------
    const disc5 = await discountService.create(storeId, {
      title: 'TEST 5: $25 Off Order',
      category: 'ORDER',
      method: 'CODE',
      code: `T5_ORDER25_${Date.now()}`,
      valueType: 'FIXED_AMOUNT',
      value: 25,
      minimumRequirementType: 'AMOUNT',
      minimumRequirementValue: 100,
    });
    createdTestDiscountIds.push(disc5.id);

    const res5 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 120, quantity: 1, lineTotal: 120 }],
      subtotal: 120,
      currency: 'USD',
      discountCode: disc5.code,
    });
    assert(
      res5.orderDiscountAmount === 25,
      'Test 5: Fixed $25 Order Discount applies on $120 order',
      res5
    );

    // -------------------------------------------------------------
    // Test 6: Free Shipping Discount
    // -------------------------------------------------------------
    const disc6 = await discountService.create(storeId, {
      title: 'TEST 6: Free Shipping Code',
      category: 'SHIPPING',
      method: 'CODE',
      code: `T6_FREESHIP_${Date.now()}`,
      valueType: 'FREE',
      value: 0,
    });
    createdTestDiscountIds.push(disc6.id);

    const res6 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 's1', name: 'Express Courier', price: 15 },
      discountCode: disc6.code,
    });
    assert(
      res6.shippingDiscountAmount === 15 && res6.finalShippingFee === 0,
      'Test 6: Free Shipping Discount removes full $15 shipping fee',
      res6
    );

    // -------------------------------------------------------------
    // Test 7: Percentage Shipping Discount
    // -------------------------------------------------------------
    const disc7 = await discountService.create(storeId, {
      title: 'TEST 7: 50% Off Shipping',
      category: 'SHIPPING',
      method: 'CODE',
      code: `T7_SHIP50_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 50,
    });
    createdTestDiscountIds.push(disc7.id);

    const res7 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 's1', name: 'Standard Shipping', price: 20 },
      discountCode: disc7.code,
    });
    assert(
      res7.shippingDiscountAmount === 10 && res7.finalShippingFee === 10,
      'Test 7: 50% Shipping Discount reduces $20 fee to $10',
      res7
    );

    // -------------------------------------------------------------
    // Test 8: Fixed Shipping Discount
    // -------------------------------------------------------------
    const disc8 = await discountService.create(storeId, {
      title: 'TEST 8: $5 Off Shipping',
      category: 'SHIPPING',
      method: 'CODE',
      code: `T8_SHIP5_${Date.now()}`,
      valueType: 'FIXED_AMOUNT',
      value: 5,
    });
    createdTestDiscountIds.push(disc8.id);

    const res8 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 's1', name: 'Standard Shipping', price: 12 },
      discountCode: disc8.code,
    });
    assert(
      res8.shippingDiscountAmount === 5 && res8.finalShippingFee === 7,
      'Test 8: Fixed $5 Shipping Discount reduces $12 fee to $7',
      res8
    );

    // -------------------------------------------------------------
    // Test 9: COD-Based Order Discount (Custom Rule)
    // -------------------------------------------------------------
    const disc9 = await discountService.create(storeId, {
      title: 'TEST 9: 5% Cash on Delivery Discount',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'PERCENTAGE',
      value: 5,
      conditions: [
        {
          conditionType: 'PAYMENT_METHOD',
          operator: 'IN',
          value: JSON.stringify(['COD']),
        },
      ],
    });
    createdTestDiscountIds.push(disc9.id);

    // When paying via COD
    const res9Cod = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 200, quantity: 1, lineTotal: 200 }],
      subtotal: 200,
      currency: 'USD',
      paymentMethod: { provider: 'COD', name: 'Cash on Delivery' },
    });

    // When paying via Card
    const res9Card = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 200, quantity: 1, lineTotal: 200 }],
      subtotal: 200,
      currency: 'USD',
      paymentMethod: { provider: 'STRIPE', name: 'Card' },
    });

    assert(
      res9Cod.paymentDiscountAmount === 10 && res9Card.paymentDiscountAmount === 0,
      'Test 9: COD-based discount gives $10 on COD and $0 on Card payment',
      { cod: res9Cod.paymentDiscountAmount, card: res9Card.paymentDiscountAmount }
    );

    // -------------------------------------------------------------
    // Test 10: Bank Transfer-Based Order Discount (Custom Rule)
    // -------------------------------------------------------------
    const disc10 = await discountService.create(storeId, {
      title: 'TEST 10: 10% Bank Wire Discount',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'PERCENTAGE',
      value: 10,
      conditions: [
        {
          conditionType: 'PAYMENT_METHOD',
          operator: 'IN',
          value: JSON.stringify(['BANK_TRANSFER']),
        },
      ],
    });
    createdTestDiscountIds.push(disc10.id);

    const res10Bank = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 300, quantity: 1, lineTotal: 300 }],
      subtotal: 300,
      currency: 'USD',
      paymentMethod: { provider: 'BANK_TRANSFER', name: 'Wire Transfer' },
    });
    assert(
      res10Bank.paymentDiscountAmount === 30,
      'Test 10: Bank Transfer gives 10% ($30 savings on $300 order)',
      res10Bank
    );

    // -------------------------------------------------------------
    // Test 11: Shipping-Method-Based Order Discount (Custom Rule)
    // -------------------------------------------------------------
    const disc11 = await discountService.create(storeId, {
      title: 'TEST 11: $10 Off Order with Standard Delivery',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'FIXED_AMOUNT',
      value: 10,
      conditions: [
        {
          conditionType: 'SHIPPING_METHOD',
          operator: 'IN',
          value: JSON.stringify(['Standard Delivery', 'default-standard']),
        },
      ],
    });
    createdTestDiscountIds.push(disc11.id);

    const res11Standard = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 'default-standard', name: 'Standard Delivery', price: 10 },
    });

    const res11Express = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 'express', name: 'Express Courier', price: 25 },
    });

    assert(
      res11Standard.shippingMethodOrderDiscountAmount === 10 &&
        res11Express.shippingMethodOrderDiscountAmount === 0,
      'Test 11: Shipping-method-based order discount applies on Standard and NOT on Express',
      { std: res11Standard.shippingMethodOrderDiscountAmount, exp: res11Express.shippingMethodOrderDiscountAmount }
    );

    // -------------------------------------------------------------
    // Test 12: Discount Code Manual Validation
    // -------------------------------------------------------------
    const disc12Code = `CODE_VAL_${Date.now()}`;
    const disc12 = await discountService.create(storeId, {
      title: 'TEST 12: Promotional Coupon',
      category: 'ORDER',
      method: 'CODE',
      code: disc12Code,
      valueType: 'PERCENTAGE',
      value: 12,
    });
    createdTestDiscountIds.push(disc12.id);

    const val12 = await DiscountValidationService.validateCode(storeId, disc12Code.toLowerCase(), {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      discountCode: disc12Code,
    });
    assert(
      val12.valid === true && val12.calculated?.discountAmount === 12,
      'Test 12: Discount Code validation is case-insensitive and computes correctly',
      val12
    );

    // -------------------------------------------------------------
    // Test 13: Automatic Discount Application
    // -------------------------------------------------------------
    const disc13 = await discountService.create(storeId, {
      title: 'TEST 13: Automatic 8% Storewide',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'PERCENTAGE',
      value: 8,
    });
    createdTestDiscountIds.push(disc13.id);

    const res13 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
    });
    assert(
      res13.appliedDiscounts.some((d) => d.discountId === disc13.id && d.discountAmount === 8),
      'Test 13: Automatic Discount applies without entering any coupon code',
      res13
    );
    await cleanupDiscount(disc13.id);

    // -------------------------------------------------------------
    // Test 14: Expired Discount Codes
    // -------------------------------------------------------------
    const disc14 = await discountService.create(storeId, {
      title: 'TEST 14: Expired Discount',
      category: 'ORDER',
      method: 'CODE',
      code: `EXPIRED_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 20,
      startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
      endsAt: new Date(Date.now() - 1000 * 60 * 60), // ended 1 hour ago
    });
    createdTestDiscountIds.push(disc14.id);

    const val14 = await DiscountValidationService.validateCode(storeId, disc14.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
    });
    assert(
      val14.valid === false && Boolean(val14.message?.toLowerCase().includes('expired')),
      'Test 14: Expired discount code is properly rejected with expiration message',
      val14
    );

    // -------------------------------------------------------------
    // Test 15: Total Usage Limits
    // -------------------------------------------------------------
    const disc15 = await discountService.create(storeId, {
      title: 'TEST 15: Single-Use Code',
      category: 'ORDER',
      method: 'CODE',
      code: `MAXUSE_${Date.now()}`,
      valueType: 'FIXED_AMOUNT',
      value: 10,
      usageLimit: 1,
    });
    createdTestDiscountIds.push(disc15.id);

    // Consume 1 use
    await DiscountUsageService.recordUsage({
      discountId: disc15.id,
      orderId: null,
      discountAmount: 10,
    });

    const val15 = await DiscountValidationService.validateCode(storeId, disc15.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
    });
    assert(
      val15.valid === false && Boolean(val15.message?.toLowerCase().includes('usage limit')),
      'Test 15: Code reaching total usageLimit is rejected',
      val15
    );

    // -------------------------------------------------------------
    // Test 16: One-Use-Per-Customer Restriction
    // -------------------------------------------------------------
    const disc16 = await discountService.create(storeId, {
      title: 'TEST 16: One Per Customer',
      category: 'ORDER',
      method: 'CODE',
      code: `ONCE_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 10,
      oncePerCustomer: true,
      perCustomerLimit: 1,
    });
    createdTestDiscountIds.push(disc16.id);

    const testCustEmail = `buyer_${Date.now()}@test.com`;

    // 1st use succeeds
    await DiscountUsageService.recordUsage({
      discountId: disc16.id,
      orderId: null,
      customerEmail: testCustEmail,
      discountAmount: 10,
    });

    // 2nd check for same customer must be ineligible
    const val16 = await DiscountValidationService.validateCode(storeId, disc16.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      customer: { email: testCustEmail },
    });
    assert(
      val16.valid === false && Boolean(val16.message?.toLowerCase().includes('limit')),
      'Test 16: Once-per-customer code cannot be redeemed twice by same customer/email',
      val16
    );

    // -------------------------------------------------------------
    // Test 17: Product and Collection Targeting & Exclusions
    // -------------------------------------------------------------
    const disc17 = await discountService.create(storeId, {
      title: 'TEST 17: Targeted Product Only',
      category: 'PRODUCT',
      method: 'CODE',
      code: `TARGET_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 50,
      appliesTo: 'PRODUCTS',
      targets: [{ targetType: 'PRODUCT', targetId: sampleProduct.id }],
    });
    createdTestDiscountIds.push(disc17.id);

    const res17 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [
        { variantId: sampleVariant.id, productId: sampleProduct.id, title: 'Sample', price: 100, quantity: 1, lineTotal: 100 },
        { variantId: 'other_v', productId: 'other_p', title: 'Non-eligible', price: 100, quantity: 1, lineTotal: 100 },
      ],
      subtotal: 200,
      currency: 'USD',
      discountCode: disc17.code,
    });
    assert(
      res17.productDiscountAmount === 50,
      'Test 17: Targeted discount applies 50% only to eligible product, not to non-eligible product',
      res17
    );

    // -------------------------------------------------------------
    // Test 18: Customer Tag Restrictions
    // -------------------------------------------------------------
    const disc18 = await discountService.create(storeId, {
      title: 'TEST 18: VIP Customer Tag Only',
      category: 'ORDER',
      method: 'CODE',
      code: `VIPONLY_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 25,
      customerEligibility: 'CUSTOMER_GROUPS',
      conditions: [
        {
          conditionType: 'CUSTOMER_TAG',
          operator: 'IN',
          value: JSON.stringify(['VIP']),
        },
      ],
    });
    createdTestDiscountIds.push(disc18.id);

    const val18NonVip = await DiscountValidationService.validateCode(storeId, disc18.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      customer: { tags: ['regular'] },
    });

    const val18Vip = await DiscountValidationService.validateCode(storeId, disc18.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      customer: { tags: ['VIP', 'newsletter'] },
    });

    assert(
      val18NonVip.valid === false && val18Vip.valid === true,
      'Test 18: Customer tag condition enforces VIP tag',
      { nonVip: val18NonVip.valid, vip: val18Vip.valid }
    );

    // -------------------------------------------------------------
    // Test 19: Minimum Purchase Requirements
    // -------------------------------------------------------------
    const disc19 = await discountService.create(storeId, {
      title: 'TEST 19: Min $150 Requirement',
      category: 'ORDER',
      method: 'CODE',
      code: `MIN150_${Date.now()}`,
      valueType: 'FIXED_AMOUNT',
      value: 20,
      minimumRequirementType: 'AMOUNT',
      minimumRequirementValue: 150,
    });
    createdTestDiscountIds.push(disc19.id);

    const val19Under = await DiscountValidationService.validateCode(storeId, disc19.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
    });
    const val19Over = await DiscountValidationService.validateCode(storeId, disc19.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 160, quantity: 1, lineTotal: 160 }],
      subtotal: 160,
      currency: 'USD',
    });
    assert(
      val19Under.valid === false && val19Over.valid === true,
      'Test 19: Minimum purchase amount requirement properly validated',
      { under: val19Under.valid, over: val19Over.valid }
    );

    // -------------------------------------------------------------
    // Test 20: Minimum Quantity Requirements
    // -------------------------------------------------------------
    const disc20 = await discountService.create(storeId, {
      title: 'TEST 20: Min 3 Items',
      category: 'ORDER',
      method: 'CODE',
      code: `MINQTY3_${Date.now()}`,
      valueType: 'PERCENTAGE',
      value: 15,
      minimumRequirementType: 'QUANTITY',
      minimumRequirementValue: 3,
    });
    createdTestDiscountIds.push(disc20.id);

    const val20Under = await DiscountValidationService.validateCode(storeId, disc20.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 50, quantity: 2, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
    });
    const val20Over = await DiscountValidationService.validateCode(storeId, disc20.code!, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 50, quantity: 3, lineTotal: 150 }],
      subtotal: 150,
      currency: 'USD',
    });
    assert(
      val20Under.valid === false && val20Over.valid === true,
      'Test 20: Minimum quantity requirement properly enforced',
      { under: val20Under.valid, over: val20Over.valid }
    );

    // -------------------------------------------------------------
    // Test 21: Discount Combinations (Product + Order + Shipping)
    // -------------------------------------------------------------
    const disc21Prod = await discountService.create(storeId, {
      title: 'TEST 21: Combines Product Deal',
      category: 'PRODUCT',
      method: 'AUTOMATIC',
      valueType: 'PERCENTAGE',
      value: 10,
      combinesWithProductDiscounts: true,
      combinesWithOrderDiscounts: true,
      combinesWithShippingDiscounts: true,
    });
    createdTestDiscountIds.push(disc21Prod.id);

    const disc21Order = await discountService.create(storeId, {
      title: 'TEST 21: Combines Order Deal',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'FIXED_AMOUNT',
      value: 15,
      combinesWithProductDiscounts: true,
      combinesWithOrderDiscounts: true,
      combinesWithShippingDiscounts: true,
    });
    createdTestDiscountIds.push(disc21Order.id);

    const disc21Ship = await discountService.create(storeId, {
      title: 'TEST 21: Combines Free Shipping',
      category: 'SHIPPING',
      method: 'AUTOMATIC',
      valueType: 'FREE',
      value: 0,
      combinesWithProductDiscounts: true,
      combinesWithOrderDiscounts: true,
      combinesWithShippingDiscounts: true,
    });
    createdTestDiscountIds.push(disc21Ship.id);

    const res21 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 200, quantity: 1, lineTotal: 200 }],
      subtotal: 200,
      currency: 'USD',
      shippingMethod: { id: 's1', name: 'Shipping', price: 10 },
    });

    const hasProd = res21.appliedDiscounts.some((d) => d.discountId === disc21Prod.id);
    const hasOrder = res21.appliedDiscounts.some((d) => d.discountId === disc21Order.id);
    const hasShip = res21.appliedDiscounts.some((d) => d.discountId === disc21Ship.id);
    assert(
      hasProd && hasOrder && hasShip,
      'Test 21: Compatible Product + Order + Shipping discounts stack together cleanly',
      { hasProd, hasOrder, hasShip, totalDiscount: res21.totalDiscountAmount }
    );
    await cleanupDiscount(disc21Prod.id);
    await cleanupDiscount(disc21Order.id);
    await cleanupDiscount(disc21Ship.id);

    // -------------------------------------------------------------
    // Test 22: Incompatible Discounts Resolution
    // -------------------------------------------------------------
    const disc22A = await discountService.create(storeId, {
      title: 'TEST 22: Non-combinable $50 Order',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'FIXED_AMOUNT',
      value: 50,
      combinesWithProductDiscounts: false,
      combinesWithOrderDiscounts: false,
      combinesWithShippingDiscounts: false,
    });
    createdTestDiscountIds.push(disc22A.id);

    const disc22B = await discountService.create(storeId, {
      title: 'TEST 22: Non-combinable $10 Order',
      category: 'ORDER',
      method: 'AUTOMATIC',
      valueType: 'FIXED_AMOUNT',
      value: 10,
      combinesWithProductDiscounts: false,
      combinesWithOrderDiscounts: false,
      combinesWithShippingDiscounts: false,
    });
    createdTestDiscountIds.push(disc22B.id);

    const res22 = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 200, quantity: 1, lineTotal: 200 }],
      subtotal: 200,
      currency: 'USD',
    });
    // Engine must not apply both $50 and $10 together; it selects the best single compatible option
    const applied22A = res22.appliedDiscounts.some((d) => d.discountId === disc22A.id);
    const applied22B = res22.appliedDiscounts.some((d) => d.discountId === disc22B.id);
    assert(
      !(applied22A && applied22B),
      'Test 22: Incompatible discounts are never illegally applied together',
      { applied22A, applied22B }
    );
    await cleanupDiscount(disc22A.id);
    await cleanupDiscount(disc22B.id);

    // -------------------------------------------------------------
    // Test 23: Change Payment Method and Verify Recalculation
    // -------------------------------------------------------------
    const res23Initial = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      paymentMethod: { provider: 'COD', name: 'Cash on Delivery' },
    });
    const res23Switched = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      paymentMethod: { provider: 'STRIPE', name: 'Card' },
    });
    assert(
      res23Initial.paymentDiscountAmount > 0 && res23Switched.paymentDiscountAmount === 0,
      'Test 23: Changing payment method triggers dynamic recalculation of payment discount',
      { codSavings: res23Initial.paymentDiscountAmount, cardSavings: res23Switched.paymentDiscountAmount }
    );

    // -------------------------------------------------------------
    // Test 24: Change Shipping Method and Verify Recalculation
    // -------------------------------------------------------------
    const res24Standard = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 'default-standard', name: 'Standard Delivery', price: 10 },
    });
    const res24Express = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      shippingMethod: { id: 'express', name: 'Express Courier', price: 25 },
    });
    assert(
      res24Standard.shippingMethodOrderDiscountAmount !== res24Express.shippingMethodOrderDiscountAmount,
      'Test 24: Changing shipping method dynamically updates shipping-method-based order discount',
      { std: res24Standard.shippingMethodOrderDiscountAmount, exp: res24Express.shippingMethodOrderDiscountAmount }
    );

    // -------------------------------------------------------------
    // Test 25: Remove a Discount Code
    // -------------------------------------------------------------
    const res25WithCode = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      discountCode: disc4.code,
    });
    const res25WithoutCode = await CheckoutPricingService.calculatePricing(storeId, {
      items: [{ variantId: 'v1', productId: 'p1', title: 'P', price: 100, quantity: 1, lineTotal: 100 }],
      subtotal: 100,
      currency: 'USD',
      discountCode: null,
    });
    assert(
      res25WithCode.appliedDiscounts.some((d) => d.code === disc4.code) &&
        !res25WithoutCode.appliedDiscounts.some((d) => d.code === disc4.code),
      'Test 25: Removing discount code successfully removes its deduction',
      { with: res25WithCode.totalDiscountAmount, without: res25WithoutCode.totalDiscountAmount }
    );

    // -------------------------------------------------------------
    // Test 26: Verify Discounts on Order Creation & Confirmation
    // -------------------------------------------------------------
    // Create cart
    const testCartToken = `test_cart_${Date.now()}`;
    await cartService.addToCart(storeId, testCartToken, sampleVariant.id, 1);
    await cartService.applyDiscount(storeId, testCartToken, disc4.code!);

    const createdOrder = await orderService.createOrderFromCart(storeId, {
      cartToken: testCartToken,
      email: `test_checkout_${Date.now()}@example.com`,
      shippingAddress: {
        firstName: 'Arthur',
        lastName: 'Dent',
        address1: '42 Galaxy Way',
        city: 'London',
        state: 'Greater London',
        postalCode: 'SW1A 1AA',
        country: 'United Kingdom',
      },
      shippingMethod: {
        id: 'default-standard',
        title: 'Standard Delivery',
        rate: 10,
      },
      paymentMethod: {
        provider: 'COD',
        name: 'Cash on Delivery',
      },
    });

    const orderConfirmation = await orderService.getByOrderNumber(storeId, createdOrder.orderNumber);
    assert(
      orderConfirmation !== null &&
        orderConfirmation.appliedDiscounts &&
        orderConfirmation.appliedDiscounts.length > 0,
      'Test 26: Order creation persists immutable AppliedDiscount snapshots accessible on confirmation',
      { orderNum: orderConfirmation?.orderNumber, applied: orderConfirmation?.appliedDiscounts }
    );

    // -------------------------------------------------------------
    // Test 27: Verify Discount History in Admin
    // -------------------------------------------------------------
    const adminDiscountView = await discountService.getById(storeId, disc4.id);
    assert(
      adminDiscountView !== null &&
        adminDiscountView.usages &&
        adminDiscountView.usages.some((u: any) => u.orderId === createdOrder.id),
      'Test 27: Admin discount details view shows complete usage history of the placed order',
      { usageCount: adminDiscountView?.usageCount, historyLen: adminDiscountView?.usages?.length }
    );

    // -------------------------------------------------------------
    // Test 28: Concurrent Checkout Requests (Atomic Limits)
    // -------------------------------------------------------------
    const disc28 = await discountService.create(storeId, {
      title: 'TEST 28: Race Condition Test (Limit 1)',
      category: 'ORDER',
      method: 'CODE',
      code: `RACE_${Date.now()}`,
      valueType: 'FIXED_AMOUNT',
      value: 10,
      usageLimit: 1,
    });
    createdTestDiscountIds.push(disc28.id);

    // Attempt 3 concurrent usages
    const attempts = await Promise.allSettled([
      DiscountUsageService.recordUsage({ discountId: disc28.id, orderId: null, discountAmount: 10 }),
      DiscountUsageService.recordUsage({ discountId: disc28.id, orderId: null, discountAmount: 10 }),
      DiscountUsageService.recordUsage({ discountId: disc28.id, orderId: null, discountAmount: 10 }),
    ]);

    const successes = attempts.filter((a) => a.status === 'fulfilled');
    const rejects = attempts.filter((a) => a.status === 'rejected');
    assert(
      successes.length === 1 && rejects.length === 2,
      'Test 28: Concurrency protection prevents exceeding usageLimit (1 fulfilled, 2 rejected)',
      { successes: successes.length, rejects: rejects.length }
    );

    // -------------------------------------------------------------
    // Test 29: Refunds and Discount History Accuracy
    // -------------------------------------------------------------
    await orderService.processRefund(storeId, createdOrder.id, {
      amount: 10,
      reason: 'Customer return',
    });
    const orderPostRefund = await orderService.getById(storeId, createdOrder.id);
    assert(
      orderPostRefund !== null &&
        orderPostRefund.refunds.length > 0 &&
        orderPostRefund.appliedDiscounts.length > 0,
      'Test 29: Refunds preserve accurate historical applied discounts and usages without data corruption',
      { refunds: orderPostRefund?.refunds.length, discounts: orderPostRefund?.appliedDiscounts.length }
    );

    // -------------------------------------------------------------
    // Test 30: Historical Orders Retain Calculations when Rule is Modified/Deleted
    // -------------------------------------------------------------
    // Delete the original discount rule used in createdOrder (disc4)
    await discountService.delete(storeId, disc4.id);

    const historicalOrder = await orderService.getById(storeId, createdOrder.id);
    assert(
      historicalOrder !== null &&
        historicalOrder.appliedDiscounts.length > 0 &&
        historicalOrder.discountAmount > 0,
      'Test 30: Deleting or modifying a discount rule does NOT destroy historical order discount snapshots',
      {
        orderNumber: historicalOrder?.orderNumber,
        discountAmount: historicalOrder?.discountAmount,
        appliedDiscounts: historicalOrder?.appliedDiscounts,
      }
    );
  } finally {
    // Clean up created test discounts
    for (const id of createdTestDiscountIds) {
      await cleanupDiscount(id);
    }
  }

  console.log('\n================================================================');
  console.log(`TEST SUITE COMPLETE: ${passed} PASSED, ${failed} FAILED (TOTAL 30)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error('Fatal error running test suite:', err);
  process.exit(1);
});
