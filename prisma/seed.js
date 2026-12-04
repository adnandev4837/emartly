const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting comprehensive database seed...');

  // 1. Clear existing records safely in order
  await prisma.auditLog.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.discountUsage.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.inventoryMovement.deleteMany();
  await prisma.collectionProduct.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.productOption.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.customerAddress.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.paymentProof.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.storeInvoice.deleteMany();
  await prisma.storeMember.deleteMany();
  await prisma.store.deleteMany();
  await prisma.plan.deleteMany();
  await prisma.platformPaymentConfig.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menu.deleteMany();
  await prisma.page.deleteMany();
  await prisma.discount.deleteMany();
  await prisma.themeSection.deleteMany();
  await prisma.themeSettings.deleteMany();
  await prisma.theme.deleteMany();
  await prisma.media.deleteMany();
  await prisma.storeSettings.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();

  console.log('🧹 Cleaned existing database records.');

  // 2. Permissions
  const permissionsList = [
    { code: 'products:read', name: 'View Products', category: 'Products' },
    { code: 'products:write', name: 'Create & Edit Products', category: 'Products' },
    { code: 'orders:read', name: 'View Orders', category: 'Orders' },
    { code: 'orders:write', name: 'Manage & Fulfill Orders', category: 'Orders' },
    { code: 'customers:read', name: 'View Customers', category: 'Customers' },
    { code: 'customers:write', name: 'Manage Customers', category: 'Customers' },
    { code: 'discounts:manage', name: 'Manage Discounts', category: 'Discounts' },
    { code: 'theme:customize', name: 'Customize Theme & Sections', category: 'Online Store' },
    { code: 'pages:manage', name: 'Manage Pages & CMS', category: 'Online Store' },
    { code: 'menus:manage', name: 'Manage Navigation', category: 'Online Store' },
    { code: 'settings:manage', name: 'Manage Store Settings', category: 'Settings' },
    { code: 'users:manage', name: 'Manage Staff & Roles', category: 'Settings' },
  ];

  const createdPermissions = [];
  for (const p of permissionsList) {
    const perm = await prisma.permission.create({ data: p });
    createdPermissions.push(perm);
  }

  // 3. Roles
  const ownerRole = await prisma.role.create({
    data: {
      name: 'Owner',
      description: 'Unrestricted access to all store operations, finances, settings, and staff (Store Owner).',
      isSystem: true,
    },
  });

  const storeManagerRole = await prisma.role.create({
    data: {
      name: 'Store Manager',
      description: 'Can manage products, orders, customers, discounts, and visual storefront.',
      isSystem: true,
    },
  });

  // Assign all permissions to Owner
  for (const perm of createdPermissions) {
    await prisma.rolePermission.create({
      data: {
        roleId: ownerRole.id,
        permissionId: perm.id,
      },
    });
  }

  // 4. Store Owner & Separate Platform Super Admin
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const platformPasswordHash = await bcrypt.hash('Admin123!', 10);

  // Store-level Admin / Owner (`isSuperAdmin = false`, scoped to defaultStore via StoreMember)
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@ecomm.local',
      passwordHash: passwordHash,
      name: 'Elena Rostova',
      roleId: ownerRole.id,
      isSuperAdmin: false,
      emailVerified: true,
      isActive: true,
      invitationStatus: 'ACCEPTED',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    },
  });

  // Dedicated Platform Super Admin (`isSuperAdmin = true`, reserved strictly for /platform)
  const platformAdminUser = await prisma.user.create({
    data: {
      email: 'admin@gmail.com',
      passwordHash: platformPasswordHash,
      name: 'Platform Admin',
      roleId: ownerRole.id,
      isSuperAdmin: true,
      emailVerified: true,
      isActive: true,
      invitationStatus: 'ACCEPTED',
    },
  });

  const freePlan = await prisma.plan.create({
    data: {
      name: 'Free Starter',
      slug: 'free-starter',
      description: 'Default complimentary starter plan with configurable duration in days or months.',
      billingType: 'FREE',
      monthlyPrice: 0,
      freeDurationValue: 14,
      freeDurationUnit: 'DAYS',
      gracePeriodDays: 15,
      trialDays: 0,
      badgeText: 'Default Free',
      isFeatured: false,
      isDefault: true,
      sortOrder: 0,
      isActive: true,
      featuresJson: JSON.stringify([
        '14 days free full storefront & admin access',
        'Includes theme customizer, catalog & checkout',
        'Auto-suspends after free duration until a paid plan is selected',
      ]),
    },
  });

  const starterPlan = await prisma.plan.create({
    data: {
      name: 'Starter Monthly',
      slug: 'starter-monthly',
      description: 'Predictable flat monthly pricing in PKR for growing brands.',
      billingType: 'FIXED_MONTHLY',
      monthlyPrice: 4900,
      gracePeriodDays: 15,
      trialDays: 14,
      badgeText: 'Popular',
      isFeatured: true,
      isDefault: false,
      sortOrder: 1,
      isActive: true,
      featuresJson: JSON.stringify([
        'Unlimited products & collections',
        'Visual theme customizer & analytics',
        '0% platform transaction surcharge',
        '15-day invoice payment grace period',
      ]),
    },
  });

  await prisma.plan.create({
    data: {
      name: 'Pay As You Go',
      slug: 'pay-as-you-go',
      description: 'Launch with PKR 0 monthly base fee and pay 2.5% of completed order volume.',
      billingType: 'PAY_AS_YOU_GO',
      percentageRate: 2.5,
      minimumMonthlyFee: 0,
      gracePeriodDays: 15,
      trialDays: 14,
      badgeText: 'Zero Monthly Base',
      isFeatured: false,
      sortOrder: 2,
      isActive: true,
      featuresJson: JSON.stringify([
        'PKR 0 fixed monthly fee',
        '2.5% billed on non-cancelled monthly orders',
        'Full storefront, checkout & discounts engine',
        '15-day invoice payment grace period',
      ]),
    },
  });

  await prisma.plan.create({
    data: {
      name: 'Growth Pro',
      slug: 'growth-pro',
      description: 'Advanced scale tier in PKR for high-volume storefronts and teams.',
      billingType: 'FIXED_MONTHLY',
      monthlyPrice: 14900,
      gracePeriodDays: 15,
      trialDays: 14,
      badgeText: 'Scale',
      isFeatured: false,
      sortOrder: 3,
      isActive: true,
      featuresJson: JSON.stringify([
        'Unlimited staff accounts & custom RBAC roles',
        'Multi-location inventory & bulk CSV tools',
        'Priority platform support',
        '15-day invoice payment grace period',
      ]),
    },
  });

  await prisma.platformPaymentConfig.create({
    data: {
      creemEnabled: true,
      cardFeeType: 'PERCENTAGE',
      cardFeePercent: 2.5,
      cardFeeFixed: 0,
      bankTransferEnabled: true,
      bankName: 'Meezan Bank Limited',
      bankAccountTitle: 'Emartilify Commerce Pvt Ltd',
      bankAccountNumber: '0123-0104589214',
      bankIban: 'PK36MEZN0001230104589214',
      bankBranchOrRouting: 'Shahrah-e-Faisal Branch, Karachi',
      bankInstructions:
        'Transfer the exact invoice total in PKR and upload your screenshot receipt with transaction ID.',
    },
  });

  const trialDays = Math.max(1, parseInt(process.env.STORE_TRIAL_DAYS || process.env.TRIAL_DAYS || '14', 10) || 14);
  const trialEndsAt = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000);

  const defaultStore = await prisma.store.create({
    data: {
      name: 'AURA LUXE',
      slug: 'aura-luxe',
      planId: freePlan.id,
      planTier: 'FREE',
      subscriptionStatus: 'TRIALING',
      trialEndsAt,
      hasUsedFreePlan: true,
      isSuspended: false,
    },
  });

  await prisma.storeMember.create({
    data: {
      userId: adminUser.id,
      storeId: defaultStore.id,
      role: 'OWNER',
    },
  });

  console.log('👤 Store Owner created: admin@ecomm.local / Password123! (isSuperAdmin=false)');
  console.log(`🛡️ Platform Admin created: ${platformAdminUser.email} / Admin123! (isSuperAdmin=true)`);
  console.log(`🏪 Default store created: ${defaultStore.name} (/${defaultStore.slug}) linked to ${adminUser.email}`);

  // 5. Customers
  const customer1 = await prisma.customer.create({
    data: {
      storeId: defaultStore.id,
      email: 'jane.doe@example.com',
      passwordHash: passwordHash,
      firstName: 'Jane',
      lastName: 'Doe',
      phone: '+1 (212) 555-0199',
      tags: 'VIP, Repeat Buyer',
      notes: 'Prefers eco-friendly packaging.',
      totalSpent: 428.0,
      ordersCount: 2,
      addresses: {
        create: [
          {
            firstName: 'Jane',
            lastName: 'Doe',
            company: 'Studio Aperture',
            address1: '452 Broadway, Floor 4',
            city: 'New York',
            state: 'NY',
            postalCode: '10013',
            country: 'United States',
            phone: '+1 (212) 555-0199',
            isDefaultShipping: true,
            isDefaultBilling: true,
          },
        ],
      },
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      storeId: defaultStore.id,
      email: 'marcus.vance@example.com',
      passwordHash: passwordHash,
      firstName: 'Marcus',
      lastName: 'Vance',
      phone: '+1 (415) 555-8821',
      tags: 'First-time Customer',
      totalSpent: 120.0,
      ordersCount: 1,
      addresses: {
        create: [
          {
            firstName: 'Marcus',
            lastName: 'Vance',
            address1: '782 Market Street',
            city: 'San Francisco',
            state: 'CA',
            postalCode: '94103',
            country: 'United States',
            isDefaultShipping: true,
            isDefaultBilling: true,
          },
        ],
      },
    },
  });

  // 6. Categories
  const catLiving = await prisma.category.create({
    data: {
      storeId: defaultStore.id,
      name: 'Living & Decor',
      handle: 'living-decor',
      description: 'Artisanal homeware, sculptural ceramics, and architectural decor.',
    },
  });

  const catAudio = await prisma.category.create({
    data: {
      storeId: defaultStore.id,
      name: 'Audio & Tech',
      handle: 'audio-tech',
      description: 'Precision acoustics and minimalist tactile hardware.',
    },
  });

  const catApparel = await prisma.category.create({
    data: {
      storeId: defaultStore.id,
      name: 'Apparel & Accs',
      handle: 'apparel-accessories',
      description: 'Timeless tailored pieces crafted from ethically sourced fabrics.',
    },
  });

  // 7. Products & Variants
  const productsData = [
    {
      title: 'Aura Minimalist Ceramic Watch',
      handle: 'aura-minimalist-ceramic-watch',
      description: '<p>A timeless statement of industrial precision and understated luxury. Features an ultra-matte ceramic casing, Swiss quartz movement, and a sapphire crystal glass lens that resists reflection and scratches. Water-resistant up to 50 meters.</p>',
      productType: 'Accessories',
      vendor: 'AURA Timepieces',
      tags: 'Bestseller, Watch, Minimalist, Ceramic',
      featuredImage: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
      rating: 4.9,
      reviewCount: 42,
      price: 245.0,
      compareAtPrice: 295.0,
      options: [
        { name: 'Color', values: ['Matte Obsidian', 'Brushed Titanium', 'Rose Gold'] },
      ],
      variants: [
        { title: 'Matte Obsidian', sku: 'WATCH-OBS-01', price: 245.0, compareAtPrice: 295.0, inventory: 18, options: { Color: 'Matte Obsidian' } },
        { title: 'Brushed Titanium', sku: 'WATCH-TIT-02', price: 265.0, compareAtPrice: 310.0, inventory: 12, options: { Color: 'Brushed Titanium' } },
        { title: 'Rose Gold', sku: 'WATCH-GLD-03', price: 285.0, compareAtPrice: 325.0, inventory: 6, options: { Color: 'Rose Gold' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Nordic Precision Pour-Over Kettle',
      handle: 'nordic-precision-pour-over-kettle',
      description: '<p>Engineered for the discerning barista and mindful morning rituals. Features an ergonomic gooseneck spout for optimal pour-flow rate, counterbalanced wood-finish handle, and built-in analog temperature gauge.</p>',
      productType: 'Living & Decor',
      vendor: 'Koben Design',
      tags: 'Coffee, Kitchen, Nordic, Kettle',
      featuredImage: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
      rating: 4.8,
      reviewCount: 31,
      price: 68.0,
      compareAtPrice: 85.0,
      options: [
        { name: 'Finish', values: ['Matte Sand', 'Charcoal Slate'] },
      ],
      variants: [
        { title: 'Matte Sand', sku: 'KET-SND-01', price: 68.0, compareAtPrice: 85.0, inventory: 24, options: { Finish: 'Matte Sand' } },
        { title: 'Charcoal Slate', sku: 'KET-CHR-02', price: 68.0, compareAtPrice: 85.0, inventory: 15, options: { Finish: 'Charcoal Slate' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Studio Noise-Cancelling Over-Ear Headphones',
      handle: 'studio-noise-cancelling-headphones',
      description: '<p>Immerse yourself in acoustic perfection. 40mm beryllium custom drivers deliver breathtaking soundscapes with rich low-end and crystal highs. Hybrid active noise cancellation filters up to 98% of ambient noise with 35 hours of uninterrupted battery life.</p>',
      productType: 'Audio & Tech',
      vendor: 'AURA Audio',
      tags: 'Audio, Headphones, Wireless, Tech',
      featuredImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
      rating: 5.0,
      reviewCount: 68,
      price: 299.0,
      compareAtPrice: 349.0,
      options: [
        { name: 'Color', values: ['Midnight Black', 'Alabaster Silver'] },
      ],
      variants: [
        { title: 'Midnight Black', sku: 'HP-BLK-01', price: 299.0, compareAtPrice: 349.0, inventory: 20, options: { Color: 'Midnight Black' } },
        { title: 'Alabaster Silver', sku: 'HP-SLV-02', price: 299.0, compareAtPrice: 349.0, inventory: 14, options: { Color: 'Alabaster Silver' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Merino Wool Relaxed Mock-Neck Sweater',
      handle: 'merino-wool-relaxed-sweater',
      description: '<p>Spun from 100% extra-fine Australian Merino wool. Offers natural thermal regulation, ultra-soft breathability against skin, and a modern relaxed silhouette that drapes effortlessly for cold-weather layering.</p>',
      productType: 'Apparel',
      vendor: 'AURA Studio',
      tags: 'Sweater, Merino, Apparel, Autumn',
      featuredImage: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80',
      rating: 4.7,
      reviewCount: 19,
      price: 135.0,
      compareAtPrice: 160.0,
      options: [
        { name: 'Size', values: ['S', 'M', 'L'] },
        { name: 'Color', values: ['Oatmeal', 'Moss Green'] },
      ],
      variants: [
        { title: 'S / Oatmeal', sku: 'SWT-S-OAT', price: 135.0, compareAtPrice: 160.0, inventory: 10, options: { Size: 'S', Color: 'Oatmeal' } },
        { title: 'M / Oatmeal', sku: 'SWT-M-OAT', price: 135.0, compareAtPrice: 160.0, inventory: 15, options: { Size: 'M', Color: 'Oatmeal' } },
        { title: 'L / Oatmeal', sku: 'SWT-L-OAT', price: 135.0, compareAtPrice: 160.0, inventory: 8, options: { Size: 'L', Color: 'Oatmeal' } },
        { title: 'S / Moss Green', sku: 'SWT-S-GRN', price: 135.0, compareAtPrice: 160.0, inventory: 9, options: { Size: 'S', Color: 'Moss Green' } },
        { title: 'M / Moss Green', sku: 'SWT-M-GRN', price: 135.0, compareAtPrice: 160.0, inventory: 12, options: { Size: 'M', Color: 'Moss Green' } },
        { title: 'L / Moss Green', sku: 'SWT-L-GRN', price: 135.0, compareAtPrice: 160.0, inventory: 5, options: { Size: 'L', Color: 'Moss Green' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Handcrafted Italian Full-Grain Leather Tote',
      handle: 'handcrafted-italian-leather-tote',
      description: '<p>Meticulously hand-stitched in Florence using vegetable-tanned Tuscan leather that develops a magnificent patina over decades of use. Sized generously to house a 16-inch laptop, notebook, and travel essentials.</p>',
      productType: 'Accessories',
      vendor: 'AURA Leathercraft',
      tags: 'Leather, Bag, Tote, Luxury',
      featuredImage: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      rating: 4.9,
      reviewCount: 26,
      price: 340.0,
      compareAtPrice: 390.0,
      options: [
        { name: 'Leather Shade', values: ['Cognac Tan', 'Midnight Noir'] },
      ],
      variants: [
        { title: 'Cognac Tan', sku: 'TOTE-CGN-01', price: 340.0, compareAtPrice: 390.0, inventory: 8, options: { 'Leather Shade': 'Cognac Tan' } },
        { title: 'Midnight Noir', sku: 'TOTE-NOIR-02', price: 340.0, compareAtPrice: 390.0, inventory: 11, options: { 'Leather Shade': 'Midnight Noir' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Sculptural Travertine Stone Bookends',
      handle: 'sculptural-travertine-stone-bookends',
      description: '<p>Carved from solid Italian travertine blocks with natural porous textures and geometric fluting. Adds an architectural grounding presence to shelves, credenzas, and studio desks.</p>',
      productType: 'Living & Decor',
      vendor: 'Atelier Pietra',
      tags: 'Decor, Stone, Travertine, Sculpture',
      featuredImage: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
      rating: 4.8,
      reviewCount: 14,
      price: 85.0,
      compareAtPrice: null,
      options: [
        { name: 'Edition', values: ['Fluted Arch', 'Step Monolith'] },
      ],
      variants: [
        { title: 'Fluted Arch', sku: 'TRV-ARCH-01', price: 85.0, compareAtPrice: null, inventory: 16, options: { Edition: 'Fluted Arch' } },
        { title: 'Step Monolith', sku: 'TRV-STEP-02', price: 85.0, compareAtPrice: null, inventory: 14, options: { Edition: 'Step Monolith' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Artisanal Ceramic Matcha & Tea Service',
      handle: 'artisanal-ceramic-matcha-tea-service',
      description: '<p>Turn your afternoon pause into a mindful ceremony. Hand-thrown by Kyoto artisans using iron-rich clay and glazed with ash reduction. Set includes one chawan bowl, a golden bamboo whisk (chasen), and ceramic whisk holder.</p>',
      productType: 'Living & Decor',
      vendor: 'Kyoto Crafts',
      tags: 'Tea, Matcha, Ceramic, Japanese',
      featuredImage: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1000&q=80',
      rating: 5.0,
      reviewCount: 22,
      price: 74.0,
      compareAtPrice: 90.0,
      options: [
        { name: 'Glaze', values: ['Shino White', 'Tenmoku Black'] },
      ],
      variants: [
        { title: 'Shino White', sku: 'TEA-SHI-01', price: 74.0, compareAtPrice: 90.0, inventory: 15, options: { Glaze: 'Shino White' } },
        { title: 'Tenmoku Black', sku: 'TEA-TEN-02', price: 74.0, compareAtPrice: 90.0, inventory: 9, options: { Glaze: 'Tenmoku Black' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1000&q=80',
      ],
    },
    {
      title: 'Portable Brushed Brass Atmosphere Lamp',
      handle: 'portable-brushed-brass-atmosphere-lamp',
      description: '<p>A cordless beacon of warm ambient illumination. Touch-sensitive dimming across three light temperatures (2200K - 3000K). Solid machined brass with a weighted base and USB-C magnetic fast charging.</p>',
      productType: 'Living & Decor',
      vendor: 'AURA Lighting',
      tags: 'Lighting, Brass, Lamp, Cordless',
      featuredImage: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
      rating: 4.9,
      reviewCount: 38,
      price: 180.0,
      compareAtPrice: 215.0,
      options: [
        { name: 'Finish', values: ['Raw Brushed Brass', 'Satin Nickel'] },
      ],
      variants: [
        { title: 'Raw Brushed Brass', sku: 'LMP-BRS-01', price: 180.0, compareAtPrice: 215.0, inventory: 22, options: { Finish: 'Raw Brushed Brass' } },
        { title: 'Satin Nickel', sku: 'LMP-NCK-02', price: 180.0, compareAtPrice: 215.0, inventory: 14, options: { Finish: 'Satin Nickel' } },
      ],
      gallery: [
        'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
      ],
    },
  ];

  const createdProducts = [];
  for (const p of productsData) {
    const product = await prisma.product.create({
      data: {
        storeId: defaultStore.id,
        title: p.title,
        handle: p.handle,
        description: p.description,
        productType: p.productType,
        vendor: p.vendor,
        tags: p.tags,
        status: 'ACTIVE',
        featuredImage: p.featuredImage,
        rating: p.rating,
        reviewCount: p.reviewCount,
        seoTitle: `${p.title} | AURA Luxe`,
        seoDescription: `Shop the ${p.title} at AURA Luxe with complimentary shipping and 30-day returns.`,
        images: {
          create: p.gallery.map((url, idx) => ({
            url,
            altText: `${p.title} gallery photo ${idx + 1}`,
            position: idx,
          })),
        },
        options: {
          create: p.options.map((opt, idx) => ({
            name: opt.name,
            position: idx,
            valuesJson: JSON.stringify(opt.values),
          })),
        },
        variants: {
          create: p.variants.map((v) => ({
            title: v.title,
            sku: v.sku,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            inventoryQuantity: v.inventory,
            trackInventory: true,
            optionsJson: JSON.stringify(v.options),
          })),
        },
      },
      include: {
        variants: true,
      },
    });
    createdProducts.push(product);
  }

  console.log(`🛍️ Created ${createdProducts.length} luxury products with variants.`);

  // 8. Collections
  const colBestsellers = await prisma.collection.create({
    data: {
      storeId: defaultStore.id,
      title: 'Bestsellers',
      handle: 'bestsellers',
      description: '<p>Our most coveted and acclaimed design essentials, chosen by our global community.</p>',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80',
      status: 'ACTIVE',
      sortOrder: 'best-selling',
    },
  });

  const colNewArrivals = await prisma.collection.create({
    data: {
      storeId: defaultStore.id,
      title: 'New Arrivals',
      handle: 'new-arrivals',
      description: '<p>Fresh studio arrivals and limited seasonal editions for the discerning collector.</p>',
      image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1000&q=80',
      status: 'ACTIVE',
      sortOrder: 'manual',
    },
  });

  const colAll = await prisma.collection.create({
    data: {
      storeId: defaultStore.id,
      title: 'Shop All Objects',
      handle: 'all',
      description: '<p>Explore our complete catalog of precision watches, homeware, audio, and apparel.</p>',
      image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
      status: 'ACTIVE',
      sortOrder: 'manual',
    },
  });

  // Assign products to collections
  for (let i = 0; i < createdProducts.length; i++) {
    const prod = createdProducts[i];
    // Add all to 'all'
    await prisma.collectionProduct.create({
      data: {
        collectionId: colAll.id,
        productId: prod.id,
        position: i,
      },
    });

    // Add first 4 to Bestsellers
    if (i < 4) {
      await prisma.collectionProduct.create({
        data: {
          collectionId: colBestsellers.id,
          productId: prod.id,
          position: i,
        },
      });
    }

    // Add last 4 to New Arrivals
    if (i >= 4) {
      await prisma.collectionProduct.create({
        data: {
          collectionId: colNewArrivals.id,
          productId: prod.id,
          position: i - 4,
        },
      });
    }
  }

  // 9. Discounts
  await prisma.discount.create({
    data: {
      storeId: defaultStore.id,
      code: 'WELCOME10',
      title: 'New Customer Welcome',
      type: 'PERCENTAGE',
      value: 10,
      minimumRequirementType: 'NONE',
      minimumRequirementValue: 0,
      appliesTo: 'ALL',
      isActive: true,
      usageLimit: 500,
      usageCount: 14,
    },
  });

  await prisma.discount.create({
    data: {
      storeId: defaultStore.id,
      code: 'SPRING20',
      title: 'Spring Season $20 Off',
      type: 'FIXED_AMOUNT',
      value: 20,
      minimumRequirementType: 'AMOUNT',
      minimumRequirementValue: 100,
      appliesTo: 'ALL',
      isActive: true,
      usageLimit: 200,
      usageCount: 8,
    },
  });

  await prisma.discount.create({
    data: {
      storeId: defaultStore.id,
      code: 'FREESHIP',
      title: 'Complimentary Express Shipping',
      type: 'FREE_SHIPPING',
      value: 0,
      minimumRequirementType: 'NONE',
      minimumRequirementValue: 0,
      appliesTo: 'ALL',
      isActive: true,
    },
  });

  // 10. Sample Orders
  const sampleOrder1 = await prisma.order.create({
    data: {
      storeId: defaultStore.id,
      orderNumber: '#1001',
      customerId: customer1.id,
      guestEmail: customer1.email,
      status: 'CONFIRMED',
      financialStatus: 'PAID',
      fulfillmentStatus: 'FULFILLED',
      subtotalPrice: 245.0,
      discountAmount: 24.5,
      discountCode: 'WELCOME10',
      shippingFee: 0.0,
      taxAmount: 17.64,
      totalPrice: 238.14,
      currency: 'USD',
      shippingAddress: JSON.stringify({
        firstName: 'Jane',
        lastName: 'Doe',
        company: 'Studio Aperture',
        address1: '452 Broadway, Floor 4',
        city: 'New York',
        state: 'NY',
        postalCode: '10013',
        country: 'United States',
        phone: '+1 (212) 555-0199',
      }),
      billingAddress: JSON.stringify({
        firstName: 'Jane',
        lastName: 'Doe',
        address1: '452 Broadway, Floor 4',
        city: 'New York',
        state: 'NY',
        postalCode: '10013',
        country: 'United States',
      }),
      shippingMethod: JSON.stringify({ title: 'Complimentary Express Shipping', rate: 0 }),
      items: {
        create: [
          {
            productId: createdProducts[0].id,
            variantId: createdProducts[0].variants[0].id,
            title: createdProducts[0].title,
            variantTitle: 'Matte Obsidian',
            sku: 'WATCH-OBS-01',
            price: 245.0,
            quantity: 1,
            total: 245.0,
            image: createdProducts[0].featuredImage,
          },
        ],
      },
      payments: {
        create: [
          {
            amount: 238.14,
            currency: 'USD',
            provider: 'STRIPE',
            status: 'SUCCESS',
            transactionId: 'ch_3N8zXF2eZvKYlo2C1',
            paymentDetails: JSON.stringify({ cardBrand: 'Visa', last4: '4242' }),
          },
        ],
      },
      shipments: {
        create: [
          {
            trackingCompany: 'UPS',
            trackingNumber: '1Z9999999999999999',
            trackingUrl: 'https://www.ups.com/track',
            status: 'DELIVERED',
          },
        ],
      },
    },
  });

  const sampleOrder2 = await prisma.order.create({
    data: {
      storeId: defaultStore.id,
      orderNumber: '#1002',
      customerId: customer2.id,
      guestEmail: customer2.email,
      status: 'PROCESSING',
      financialStatus: 'PAID',
      fulfillmentStatus: 'UNFULFILLED',
      subtotalPrice: 299.0,
      discountAmount: 0.0,
      shippingFee: 0.0,
      taxAmount: 23.92,
      totalPrice: 322.92,
      currency: 'USD',
      shippingAddress: JSON.stringify({
        firstName: 'Marcus',
        lastName: 'Vance',
        address1: '782 Market Street',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94103',
        country: 'United States',
        phone: '+1 (415) 555-8821',
      }),
      shippingMethod: JSON.stringify({ title: 'Standard Insured Delivery', rate: 0 }),
      items: {
        create: [
          {
            productId: createdProducts[2].id,
            variantId: createdProducts[2].variants[0].id,
            title: createdProducts[2].title,
            variantTitle: 'Midnight Black',
            sku: 'HP-BLK-01',
            price: 299.0,
            quantity: 1,
            total: 299.0,
            image: createdProducts[2].featuredImage,
          },
        ],
      },
      payments: {
        create: [
          {
            amount: 322.92,
            currency: 'USD',
            provider: 'STRIPE',
            status: 'SUCCESS',
            transactionId: 'ch_4K9aBC3fZwXYmp3D2',
            paymentDetails: JSON.stringify({ cardBrand: 'Mastercard', last4: '8812' }),
          },
        ],
      },
    },
  });

  console.log('📦 Created sample orders #1001 & #1002 with transactions.');

  // 11. Pages & CMS
  await prisma.page.create({
    data: {
      storeId: defaultStore.id,
      title: 'About AURA',
      handle: 'about-us',
      content: `
        <h2>Our Philosophy of Conscious Materiality</h2>
        <p>AURA was founded on the belief that everyday objects should elevate human routine through tactile delight, architectural form, and timeless durability.</p>
        <p>We work in intimate partnership with multi-generational master craftspeople across Kyoto, Florence, and Scandinavia. Rejecting seasonal trends, every piece is conceived as a lifelong companion.</p>
        <p>All materials—from vegetable-tanned full-grain leather to aerospace-grade titanium—are sourced with carbon-neutral traceability.</p>
      `,
      seoTitle: 'About Us | AURA Luxe',
      seoDescription: 'Discover the craft, philosophy, and artisan heritage behind AURA.',
      template: 'about',
      isPublished: true,
    },
  });

  await prisma.page.create({
    data: {
      storeId: defaultStore.id,
      title: 'Contact Concierge',
      handle: 'contact',
      content: `
        <h2>We are here to assist your journey</h2>
        <p>Whether you require assistance with order bespoke requests, sizing consultations, or press inquiries, our studio concierge responds within 12 business hours.</p>
        <p><strong>Studio Headquarters:</strong> 452 Broadway, Floor 4, SoHo, New York, NY 10013</p>
        <p><strong>Direct Line:</strong> +1 (800) 892-2872</p>
        <p><strong>Email:</strong> concierge@auraandco.store</p>
      `,
      seoTitle: 'Contact Concierge | AURA Luxe',
      seoDescription: 'Contact the AURA client concierge team for order assistance and inquiries.',
      template: 'contact',
      isPublished: true,
    },
  });

  await prisma.page.create({
    data: {
      storeId: defaultStore.id,
      title: 'Shipping & Delivery Policy',
      handle: 'shipping-policy',
      content: `
        <h2>Worldwide Compliant Delivery</h2>
        <p>We provide insured express shipping worldwide. Orders placed by 2 PM EST are dispatched same day from our temperature-controlled facility in New York.</p>
        <p>Standard delivery takes 2-4 business days within the continental United States. International express takes 3-6 business days with all import duties calculated at checkout.</p>
      `,
      template: 'policy',
      isPublished: true,
    },
  });

  await prisma.page.create({
    data: {
      storeId: defaultStore.id,
      title: 'Privacy & Data Protection',
      handle: 'privacy-policy',
      content: `
        <h2>Your Privacy is Sacred</h2>
        <p>We treat your personal data with the same rigorous care we apply to our handcrafted objects. We never monetize customer data, and all checkout transactions are encrypted using TLS 1.3 and PCI DSS Level 1 standards.</p>
      `,
      template: 'policy',
      isPublished: true,
    },
  });

  // 12. Navigation Menus
  const mainMenu = await prisma.menu.create({
    data: {
      storeId: defaultStore.id,
      title: 'Main Menu',
      handle: 'main-menu',
    },
  });

  await prisma.menuItem.createMany({
    data: [
      { menuId: mainMenu.id, title: 'Home', url: '/', type: 'LINK', position: 0 },
      { menuId: mainMenu.id, title: 'Bestsellers', url: '/collections/bestsellers', type: 'COLLECTION', position: 1 },
      { menuId: mainMenu.id, title: 'New Arrivals', url: '/collections/new-arrivals', type: 'COLLECTION', position: 2 },
      { menuId: mainMenu.id, title: 'All Products', url: '/collections/all', type: 'COLLECTION', position: 3 },
      { menuId: mainMenu.id, title: 'About', url: '/pages/about-us', type: 'PAGE', position: 4 },
      { menuId: mainMenu.id, title: 'Contact', url: '/pages/contact', type: 'PAGE', position: 5 },
    ],
  });

  const footerMenu = await prisma.menu.create({
    data: {
      storeId: defaultStore.id,
      title: 'Footer Legal & Support',
      handle: 'footer-menu',
    },
  });

  await prisma.menuItem.createMany({
    data: [
      { menuId: footerMenu.id, title: 'About Us', url: '/pages/about-us', type: 'PAGE', position: 0 },
      { menuId: footerMenu.id, title: 'Contact Concierge', url: '/pages/contact', type: 'PAGE', position: 1 },
      { menuId: footerMenu.id, title: 'Shipping Policy', url: '/pages/shipping-policy', type: 'PAGE', position: 2 },
      { menuId: footerMenu.id, title: 'Privacy Policy', url: '/pages/privacy-policy', type: 'PAGE', position: 3 },
    ],
  });

  // 13. Dynamic Theme & Sections for the Visual Customizer
  const theme = await prisma.theme.create({
    data: {
      storeId: defaultStore.id,
      name: 'Aura Editorial Luxe',
      isCurrent: true,
      settings: {
        create: {
          primaryColor: '#0F172A',
          secondaryColor: '#475569',
          backgroundColor: '#FFFFFF',
          textColor: '#0F172A',
          accentColor: '#10B981',
          headingFont: 'Inter',
          bodyFont: 'Inter',
          borderRadius: '0.5rem',
          containerWidth: '1280px',
          announcementSettings: JSON.stringify({
            enabled: true,
            text: '✨ Complimentary worldwide shipping on all orders over $100 — Use code FREESHIP',
            bgColor: '#0F172A',
            textColor: '#F8FAFC',
          }),
          headerSettings: JSON.stringify({
            sticky: true,
            transparent: false,
            logoText: 'AURA',
            logoWidth: 120,
          }),
          productCardStyle: JSON.stringify({
            imageRatio: 'portrait',
            showRating: true,
            showQuickAdd: true,
            showVendor: true,
          }),
          footerSettings: JSON.stringify({
            showNewsletter: true,
            showSocials: true,
            showPaymentBadges: true,
          }),
        },
      },
    },
  });

  // Define rich default sections for the Visual Storefront Customizer
  const themeSectionsData = [
    {
      themeId: theme.id,
      sectionId: 'hero-slider-1',
      sectionType: 'hero-slider',
      position: 0,
      isVisible: true,
      settings: JSON.stringify({
        autoplay: true,
        sliderHeight: 'h-[620px]',
        showArrows: true,
        showDots: true,
      }),
      blocks: JSON.stringify([
        {
          id: 'slide-1',
          heading: 'Objects of Calm and Architectural Precision',
          subheading: 'Spring Collection 2026',
          description: 'Refined ceramics, precision timepieces, and tactile acoustics crafted for mindful living.',
          buttonText: 'Discover Bestsellers',
          buttonUrl: '/collections/bestsellers',
          secondaryButtonText: 'View All Products',
          secondaryButtonUrl: '/collections/all',
          image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=85',
          textAlign: 'left',
          overlayOpacity: 40,
        },
        {
          id: 'slide-2',
          heading: 'Acoustic Perfection Meets Minimalist Form',
          subheading: 'Engineered in Switzerland',
          description: 'Active noise cancellation headphones wrapped in magnesium alloy and Italian lambskin.',
          buttonText: 'Experience Sound',
          buttonUrl: '/products/studio-noise-cancelling-headphones',
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1920&q=85',
          textAlign: 'center',
          overlayOpacity: 50,
        },
      ]),
    },
    {
      themeId: theme.id,
      sectionId: 'featured-collection-1',
      sectionType: 'featured-collection',
      position: 1,
      isVisible: true,
      settings: JSON.stringify({
        heading: 'Curated Highlights',
        subheading: 'Award-winning industrial design',
        collectionHandle: 'bestsellers',
        productsToShow: 4,
        columnsDesktop: 4,
        showViewAll: true,
      }),
      blocks: null,
    },
    {
      themeId: theme.id,
      sectionId: 'image-with-text-1',
      sectionType: 'image-with-text',
      position: 2,
      isVisible: true,
      settings: JSON.stringify({
        heading: 'Handcrafted With Patient Intention',
        subheading: 'Artisan Heritage',
        text: 'Every object in our collection undergoes dozens of iterative prototypes before a single piece is approved. We reject the ephemeral speed of disposable trends in pursuit of timeless materiality that endures.',
        buttonText: 'Read Our Story',
        buttonUrl: '/pages/about-us',
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
        imagePosition: 'right',
      }),
      blocks: null,
    },
    {
      themeId: theme.id,
      sectionId: 'product-grid-1',
      sectionType: 'product-grid',
      position: 3,
      isVisible: true,
      settings: JSON.stringify({
        heading: 'Complete Studio Catalog',
        subheading: 'Explore our latest releases and studio editions',
        collectionHandle: 'all',
        productsToShow: 8,
        columnsDesktop: 4,
      }),
      blocks: null,
    },
    {
      themeId: theme.id,
      sectionId: 'testimonials-1',
      sectionType: 'testimonials',
      position: 4,
      isVisible: true,
      settings: JSON.stringify({
        heading: 'Loved by Design Critics & Discerning Collectors',
        subheading: 'Verified Customer Reviews',
      }),
      blocks: JSON.stringify([
        {
          id: 'test-1',
          name: 'Julian Sterling',
          role: 'Architectural Digest Contributor',
          quote: 'The ceramic watch is an absolute masterwork. The weight balance on the wrist and the matte finish rival timepieces four times the price.',
          rating: 5,
        },
        {
          id: 'test-2',
          name: 'Sarah Lindqvist',
          role: 'Design Director, Stockholm',
          quote: 'Aura has mastered the elusive balance between utilitarian durability and sensual tactile beauty. Fast shipping and gorgeous packaging.',
          rating: 5,
        },
        {
          id: 'test-3',
          name: 'David Chen',
          role: 'Acoustic Engineer',
          quote: 'The clarity and spatial separation on their studio headphones is remarkable. Best hardware purchase I have made in years.',
          rating: 5,
        },
      ]),
    },
    {
      themeId: theme.id,
      sectionId: 'newsletter-1',
      sectionType: 'newsletter',
      position: 5,
      isVisible: true,
      settings: JSON.stringify({
        heading: 'Join the AURA Inner Circle',
        description: 'Receive private access to archival releases, design monographs, and 15% off your inaugural order.',
        buttonText: 'Subscribe',
        disclaimer: 'We respect your inbox. Unsubscribe at any time.',
      }),
      blocks: null,
    },
  ];

  for (const s of themeSectionsData) {
    await prisma.themeSection.create({ data: s });
  }

  // 14. Store Settings
  await prisma.storeSettings.create({
    data: {
      storeId: defaultStore.id,
      storeName: 'AURA LUXE',
      storeEmail: 'concierge@auraluxe.store',
      storePhone: '+1 (800) 892-2872',
      address: '452 Broadway, Floor 4',
      city: 'New York',
      state: 'NY',
      postalCode: '10013',
      country: 'United States',
      timezone: 'America/New_York',
      currency: 'USD',
      currencySymbol: '$',
      weightUnit: 'kg',
      enableGuestCheckout: true,
      requireCustomerLogin: false,
      orderNumberPrefix: '#',
      taxRate: 0.08,
      taxInclusive: false,
      freeShippingThreshold: 100.0,
      defaultShippingFee: 12.0,
      socialLinks: JSON.stringify({
        instagram: 'https://instagram.com',
        twitter: 'https://x.com',
        pinterest: 'https://pinterest.com',
      }),
      legalPolicies: JSON.stringify({
        returnPolicy: '30-day complimentary return policy on all unworn and unopened items.',
        shippingPolicy: 'Insured worldwide delivery with tracking provided within 24 hours of dispatch.',
      }),
    },
  });

  // 15. Initial Media Library items
  await prisma.media.createMany({
    data: [
      {
        storeId: defaultStore.id,
        fileName: 'ceramic-watch-hero.jpg',
        fileUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
        fileType: 'image',
        fileSize: 420000,
        mimeType: 'image/jpeg',
        altText: 'Ceramic Watch Hero',
        width: 1000,
        height: 800,
      },
      {
        storeId: defaultStore.id,
        fileName: 'kettle-lifestyle.jpg',
        fileUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
        fileType: 'image',
        fileSize: 380000,
        mimeType: 'image/jpeg',
        altText: 'Pour over kettle',
        width: 1000,
        height: 800,
      },
      {
        storeId: defaultStore.id,
        fileName: 'headphones-studio.jpg',
        fileUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
        fileType: 'image',
        fileSize: 490000,
        mimeType: 'image/jpeg',
        altText: 'Headphones studio picture',
        width: 1000,
        height: 800,
      },
    ],
  });

  console.log('🎉 Comprehensive database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
