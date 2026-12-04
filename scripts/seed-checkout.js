const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedCheckout() {
  console.log('📦 Seeding Shipping Zones, Methods, and Payment Configurations...');

  const store = await prisma.store.findFirst({
    orderBy: { createdAt: 'asc' },
  });
  if (!store) {
    throw new Error('No store found. Run prisma db seed or create a store first.');
  }
  const storeId = store.id;

  // 1. Checkout Customization
  await prisma.checkoutCustomization.upsert({
    where: { storeId },
    update: {},
    create: {
      storeId,
      storeLogoUrl: '',
      logoWidth: 160,
      logoAlignment: 'left',
      backgroundColor: '#F9FAFB',
      contentBackground: '#FFFFFF',
      accentColor: '#0F172A',
      buttonColor: '#0F172A',
      buttonTextColor: '#FFFFFF',
      requirePhone: false,
      requireCompany: false,
      requireAddress2: false,
      enableOrderNotes: true,
      enableDiscountCodes: true,
      enableTermsCheck: false,
      termsText: 'I agree to the store terms and return policies.',
    },
  });
  console.log('✓ Seeded default CheckoutCustomization.');

  // 2. Shipping Zones & Methods
  const existingZones = await prisma.shippingZone.count({ where: { storeId } });
  if (existingZones === 0) {
    // Zone 1: United States
    const usZone = await prisma.shippingZone.create({
      data: {
        storeId,
        name: 'Domestic (United States)',
        isActive: true,
        locations: {
          create: [
            { countryCode: 'US', countryName: 'United States' },
          ],
        },
        methods: {
          create: [
            {
              name: 'Standard Ground Shipping',
              type: 'FLAT_RATE',
              description: 'Standard tracked delivery across the continental US',
              deliveryEstimate: '3–5 business days',
              price: 8.0,
              sortOrder: 1,
              isActive: true,
            },
            {
              name: 'Insured Priority Express',
              type: 'FLAT_RATE',
              description: 'Expedited air courier with signature confirmation',
              deliveryEstimate: '1–2 business days',
              price: 18.0,
              sortOrder: 2,
              isActive: true,
            },
            {
              name: 'Free Express Shipping',
              type: 'FREE_SHIPPING',
              description: 'Complimentary expedited delivery on qualifying orders',
              deliveryEstimate: '3–5 business days',
              price: 0.0,
              minOrderValue: 150.0,
              sortOrder: 3,
              isActive: true,
            },
            {
              name: 'Studio Local Pickup',
              type: 'LOCAL_PICKUP',
              description: 'Pick up in person at our Manhattan Studio: 452 Broadway, Floor 4, New York',
              deliveryEstimate: 'Ready in 24 hours',
              price: 0.0,
              sortOrder: 4,
              isActive: true,
            },
          ],
        },
      },
    });

    // Zone 2: Pakistan
    const pkZone = await prisma.shippingZone.create({
      data: {
        storeId,
        name: 'Pakistan National Delivery',
        isActive: true,
        locations: {
          create: [
            { countryCode: 'PK', countryName: 'Pakistan' },
          ],
        },
        methods: {
          create: [
            {
              name: 'TCS Air Express Courier',
              type: 'FLAT_RATE',
              description: 'Fast tracked domestic courier with door-to-door delivery',
              deliveryEstimate: '2–3 business days',
              price: 5.0,
              sortOrder: 1,
              isActive: true,
            },
            {
              name: 'Standard Road Cargo',
              type: 'FLAT_RATE',
              description: 'Economical nationwide surface delivery',
              deliveryEstimate: '4–6 business days',
              price: 3.0,
              sortOrder: 2,
              isActive: true,
            },
            {
              name: 'Free National Shipping',
              type: 'FREE_SHIPPING',
              description: 'Complimentary shipping across Pakistan on orders over $75',
              deliveryEstimate: '3–4 business days',
              price: 0.0,
              minOrderValue: 75.0,
              sortOrder: 3,
              isActive: true,
            },
          ],
        },
      },
    });

    // Zone 3: International / Rest of World
    const intlZone = await prisma.shippingZone.create({
      data: {
        storeId,
        name: 'International & Europe Express',
        isActive: true,
        locations: {
          create: [
            { countryCode: 'GB', countryName: 'United Kingdom' },
            { countryCode: 'CA', countryName: 'Canada' },
            { countryCode: 'DE', countryName: 'Germany' },
            { countryCode: 'FR', countryName: 'France' },
            { countryCode: '*', countryName: 'Rest of World' },
          ],
        },
        methods: {
          create: [
            {
              name: 'DHL Worldwide Express',
              type: 'FLAT_RATE',
              description: 'Premium global priority air courier with real-time GPS tracking',
              deliveryEstimate: '3–5 business days',
              price: 32.0,
              sortOrder: 1,
              isActive: true,
            },
            {
              name: 'Standard International Post',
              type: 'FLAT_RATE',
              description: 'Reliable postal international parcel delivery',
              deliveryEstimate: '7–14 business days',
              price: 20.0,
              sortOrder: 2,
              isActive: true,
            },
          ],
        },
      },
    });

    console.log(`✓ Created 3 shipping zones with methods: US, PK, and International.`);
  }

  // 3. Payment Methods
  const existingPayments = await prisma.paymentMethodConfig.count({ where: { storeId } });
  if (existingPayments === 0) {
    await prisma.paymentMethodConfig.createMany({
      data: [
        {
          storeId,
          name: 'Credit / Debit Card',
          type: 'CARD',
          provider: 'STRIPE',
          description: 'Pay securely using Visa, Mastercard, American Express, or Discover.',
          instructions: 'Encrypted with 256-bit SSL. Your card information is never stored on our servers.',
          extraFee: 0.0,
          sortOrder: 1,
          isActive: true,
        },
        {
          storeId,
          name: 'PayPal Checkout',
          type: 'PAYPAL',
          provider: 'PAYPAL',
          description: 'Safe and instant payment via PayPal account balance or linked credit cards.',
          instructions: 'You will be redirected securely to PayPal to finalize your transaction.',
          extraFee: 0.0,
          sortOrder: 2,
          isActive: true,
        },
        {
          storeId,
          name: 'Cash on Delivery (COD)',
          type: 'COD',
          provider: 'COD',
          description: 'Pay with physical cash when the courier delivers your package to your doorstep.',
          instructions: 'Please prepare the exact cash amount for the delivery driver upon parcel arrival.',
          extraFee: 0.0,
          maxOrderAmount: 1000.0,
          sortOrder: 3,
          isActive: true,
        },
        {
          storeId,
          name: 'Direct Bank Wire Transfer',
          type: 'BANK_TRANSFER',
          provider: 'BANK_TRANSFER',
          description: 'Direct wire deposit into our verified corporate bank account.',
          instructions: `Bank: JPMorgan Chase Bank N.A.\nAccount Title: AURA LUXE COMMERCE INC\nAccount Number: 9876543210\nRouting Transit: 021000021\nIBAN / SWIFT: CHASUS33NYC\nMemo / Reference: Please include your Order Number in your transfer notes.`,
          extraFee: 0.0,
          sortOrder: 4,
          isActive: true,
        },
      ],
    });
    console.log('✓ Created 4 default payment methods: Card, PayPal, COD, and Bank Wire.');
  }

  console.log('🎉 Checkout and Shipping configuration seeding completed successfully!');
}

seedCheckout()
  .catch((e) => {
    console.error('Error seeding checkout:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
