/**
 * Idempotent seed script for the current Store in Neon PostgreSQL + `admin@gmail.com`.
 * Preserves existing stores, pages, themes, menus, plans, and users while populating any
 * missing catalog/customer/order/checkout/shipping/payment records for the active store.
 *
 * Usage:
 *   node scripts/seedCurrentStore.js
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function seedCurrentStore() {
  console.log('🌱 Starting idempotent seed for current store & admin@gmail.com...');

  const store = await prisma.store.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (!store) {
    throw new Error('No Store found in database. Run `npx prisma db seed` first.');
  }

  console.log(`🏪 Target store: ${store.name} (/${store.slug}, id=${store.id})`);

  // 1. Ensure Owner role exists and create/update admin@gmail.com as Platform Admin (`isSuperAdmin = true`)
  let ownerRole = await prisma.role.findFirst({
    where: { name: { in: ['Owner', 'Super Admin'] } },
    orderBy: { createdAt: 'asc' },
  });

  if (!ownerRole) {
    ownerRole = await prisma.role.create({
      data: {
        name: 'Owner',
        description: 'Unrestricted access to all store operations, finances, settings, and staff (Store Owner).',
        isSystem: true,
      },
    });
  }

  const platformPasswordHash = await bcrypt.hash('Admin123!', 10);
  const platformAdmin = await prisma.user.upsert({
    where: { email: 'admin@gmail.com' },
    update: {
      passwordHash: platformPasswordHash,
      name: 'Platform Admin',
      roleId: ownerRole.id,
      isSuperAdmin: true,
      isActive: true,
      emailVerified: true,
      invitationStatus: 'ACCEPTED',
    },
    create: {
      email: 'admin@gmail.com',
      passwordHash: platformPasswordHash,
      name: 'Platform Admin',
      roleId: ownerRole.id,
      isSuperAdmin: true,
      isActive: true,
      emailVerified: true,
      invitationStatus: 'ACCEPTED',
    },
  });
  console.log(`🛡️ Upserted Platform Admin user: ${platformAdmin.email} / Admin123! (isSuperAdmin=${platformAdmin.isSuperAdmin})`);

  // 2. Link store to Starter Monthly plan if unassigned
  if (!store.planId) {
    const starterPlan = await prisma.plan.findUnique({
      where: { slug: 'starter-monthly' },
    });
    if (starterPlan) {
      await prisma.store.update({
        where: { id: store.id },
        data: {
          planId: starterPlan.id,
          planTier: 'STARTER',
        },
      });
      console.log(`💳 Assigned plan "${starterPlan.name}" to ${store.name}`);
    }
  }

  // 3. Customers (only seed if store has 0 customers)
  const customerPassHash = await bcrypt.hash('Password123!', 10);
  let customers = await prisma.customer.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: 'asc' },
  });

  if (customers.length === 0) {
    const customer1 = await prisma.customer.create({
      data: {
        storeId: store.id,
        email: 'jane.doe@example.com',
        passwordHash: customerPassHash,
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
        storeId: store.id,
        email: 'marcus.vance@example.com',
        passwordHash: customerPassHash,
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

    customers = [customer1, customer2];
    console.log('👥 Created 2 sample customers for store.');
  }

  // 4. Categories
  const existingCategoryCount = await prisma.category.count({ where: { storeId: store.id } });
  if (existingCategoryCount === 0) {
    await prisma.category.createMany({
      data: [
        {
          storeId: store.id,
          name: 'Living & Decor',
          handle: 'living-decor',
          description: 'Artisanal homeware, sculptural ceramics, and architectural decor.',
        },
        {
          storeId: store.id,
          name: 'Audio & Tech',
          handle: 'audio-tech',
          description: 'Precision acoustics and minimalist tactile hardware.',
        },
        {
          storeId: store.id,
          name: 'Apparel & Accs',
          handle: 'apparel-accessories',
          description: 'Timeless tailored pieces crafted from ethically sourced fabrics.',
        },
      ],
    });
    console.log('🗂️ Created 3 categories for store.');
  }

  // 5. Products & Variants
  let createdProducts = await prisma.product.findMany({
    where: { storeId: store.id },
    include: { variants: true },
    orderBy: { createdAt: 'asc' },
  });

  if (createdProducts.length === 0) {
    const productsData = [
      {
        title: 'Aura Minimalist Ceramic Watch',
        handle: 'aura-minimalist-ceramic-watch',
        description:
          '<p>A timeless statement of industrial precision and understated luxury. Features an ultra-matte ceramic casing, Swiss quartz movement, and a sapphire crystal glass lens that resists reflection and scratches. Water-resistant up to 50 meters.</p>',
        productType: 'Accessories',
        vendor: 'AURA Timepieces',
        tags: 'Bestseller, Watch, Minimalist, Ceramic',
        featuredImage:
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
        rating: 4.9,
        reviewCount: 42,
        options: [{ name: 'Color', values: ['Matte Obsidian', 'Brushed Titanium', 'Rose Gold'] }],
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
        description:
          '<p>Engineered for the discerning barista and mindful morning rituals. Features an ergonomic gooseneck spout for optimal pour-flow rate, counterbalanced wood-finish handle, and built-in analog temperature gauge.</p>',
        productType: 'Living & Decor',
        vendor: 'Koben Design',
        tags: 'Coffee, Kitchen, Nordic, Kettle',
        featuredImage:
          'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1000&q=80',
        rating: 4.8,
        reviewCount: 31,
        options: [{ name: 'Finish', values: ['Matte Sand', 'Charcoal Slate'] }],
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
        description:
          '<p>Immerse yourself in acoustic perfection. 40mm beryllium custom drivers deliver breathtaking soundscapes with rich low-end and crystal highs. Hybrid active noise cancellation filters up to 98% of ambient noise with 35 hours of uninterrupted battery life.</p>',
        productType: 'Audio & Tech',
        vendor: 'AURA Audio',
        tags: 'Audio, Headphones, Wireless, Tech',
        featuredImage:
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=80',
        rating: 5.0,
        reviewCount: 68,
        options: [{ name: 'Color', values: ['Midnight Black', 'Alabaster Silver'] }],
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
        description:
          '<p>Spun from 100% extra-fine Australian Merino wool. Offers natural thermal regulation, ultra-soft breathability against skin, and a modern relaxed silhouette that drapes effortlessly for cold-weather layering.</p>',
        productType: 'Apparel',
        vendor: 'AURA Studio',
        tags: 'Sweater, Merino, Apparel, Autumn',
        featuredImage:
          'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80',
        rating: 4.7,
        reviewCount: 19,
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
        description:
          '<p>Meticulously hand-stitched in Florence using vegetable-tanned Tuscan leather that develops a magnificent patina over decades of use. Sized generously to house a 16-inch laptop, notebook, and travel essentials.</p>',
        productType: 'Accessories',
        vendor: 'AURA Leathercraft',
        tags: 'Leather, Bag, Tote, Luxury',
        featuredImage:
          'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
        rating: 4.9,
        reviewCount: 26,
        options: [{ name: 'Leather Shade', values: ['Cognac Tan', 'Midnight Noir'] }],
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
        description:
          '<p>Carved from solid Italian travertine blocks with natural porous textures and geometric fluting. Adds an architectural grounding presence to shelves, credenzas, and studio desks.</p>',
        productType: 'Living & Decor',
        vendor: 'Atelier Pietra',
        tags: 'Decor, Stone, Travertine, Sculpture',
        featuredImage:
          'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
        rating: 4.8,
        reviewCount: 14,
        options: [{ name: 'Edition', values: ['Fluted Arch', 'Step Monolith'] }],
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
        description:
          '<p>Turn your afternoon pause into a mindful ceremony. Hand-thrown by Kyoto artisans using iron-rich clay and glazed with ash reduction. Set includes one chawan bowl, a golden bamboo whisk (chasen), and ceramic whisk holder.</p>',
        productType: 'Living & Decor',
        vendor: 'Kyoto Crafts',
        tags: 'Tea, Matcha, Ceramic, Japanese',
        featuredImage:
          'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1000&q=80',
        rating: 5.0,
        reviewCount: 22,
        options: [{ name: 'Glaze', values: ['Shino White', 'Tenmoku Black'] }],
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
        description:
          '<p>A cordless beacon of warm ambient illumination. Touch-sensitive dimming across three light temperatures (2200K - 3000K). Solid machined brass with a weighted base and USB-C magnetic fast charging.</p>',
        productType: 'Living & Decor',
        vendor: 'AURA Lighting',
        tags: 'Lighting, Brass, Lamp, Cordless',
        featuredImage:
          'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
        rating: 4.9,
        reviewCount: 38,
        options: [{ name: 'Finish', values: ['Raw Brushed Brass', 'Satin Nickel'] }],
        variants: [
          { title: 'Raw Brushed Brass', sku: 'LMP-BRS-01', price: 180.0, compareAtPrice: 215.0, inventory: 22, options: { Finish: 'Raw Brushed Brass' } },
          { title: 'Satin Nickel', sku: 'LMP-NCK-02', price: 180.0, compareAtPrice: 215.0, inventory: 14, options: { Finish: 'Satin Nickel' } },
        ],
        gallery: [
          'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
        ],
      },
    ];

    for (const p of productsData) {
      const product = await prisma.product.create({
        data: {
          storeId: store.id,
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
          seoTitle: `${p.title} | ${store.name}`,
          seoDescription: `Shop the ${p.title} at ${store.name} with complimentary shipping and 30-day returns.`,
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
        include: { variants: true },
      });
      createdProducts.push(product);
    }
    console.log(`🛍️ Created ${createdProducts.length} products with variants for store.`);
  }

  // 6. Collections
  const existingCollectionsCount = await prisma.collection.count({ where: { storeId: store.id } });
  if (existingCollectionsCount === 0 && createdProducts.length > 0) {
    const colBestsellers = await prisma.collection.create({
      data: {
        storeId: store.id,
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
        storeId: store.id,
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
        storeId: store.id,
        title: 'Shop All Objects',
        handle: 'all',
        description: '<p>Explore our complete catalog of precision watches, homeware, audio, and apparel.</p>',
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
        status: 'ACTIVE',
        sortOrder: 'manual',
      },
    });

    for (let i = 0; i < createdProducts.length; i++) {
      const prod = createdProducts[i];
      await prisma.collectionProduct.create({
        data: { collectionId: colAll.id, productId: prod.id, position: i },
      });
      if (i < 4) {
        await prisma.collectionProduct.create({
          data: { collectionId: colBestsellers.id, productId: prod.id, position: i },
        });
      } else {
        await prisma.collectionProduct.create({
          data: { collectionId: colNewArrivals.id, productId: prod.id, position: i - 4 },
        });
      }
    }
    console.log('📚 Created 3 collections and linked products.');
  }

  // 7. Sample Orders
  const existingOrdersCount = await prisma.order.count({ where: { storeId: store.id } });
  if (existingOrdersCount === 0 && createdProducts.length >= 3 && customers.length >= 2) {
    await prisma.order.create({
      data: {
        storeId: store.id,
        orderNumber: '#1001',
        customerId: customers[0].id,
        guestEmail: customers[0].email,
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
              variantTitle: createdProducts[0].variants[0].title,
              sku: createdProducts[0].variants[0].sku,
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

    await prisma.order.create({
      data: {
        storeId: store.id,
        orderNumber: '#1002',
        customerId: customers[1].id,
        guestEmail: customers[1].email,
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
              variantTitle: createdProducts[2].variants[0].title,
              sku: createdProducts[2].variants[0].sku,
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
    console.log('📦 Created sample orders #1001 & #1002.');
  }

  // 8. Shipping Zones & Methods
  const existingZonesCount = await prisma.shippingZone.count({ where: { storeId: store.id } });
  if (existingZonesCount === 0) {
    await prisma.shippingZone.create({
      data: {
        storeId: store.id,
        name: 'Domestic (United States)',
        isActive: true,
        locations: { create: [{ countryCode: 'US', countryName: 'United States' }] },
        methods: {
          create: [
            { name: 'Standard Ground Shipping', type: 'FLAT_RATE', description: 'Standard tracked delivery across the continental US', deliveryEstimate: '3–5 business days', price: 8.0, sortOrder: 1, isActive: true },
            { name: 'Insured Priority Express', type: 'FLAT_RATE', description: 'Expedited air courier with signature confirmation', deliveryEstimate: '1–2 business days', price: 18.0, sortOrder: 2, isActive: true },
            { name: 'Free Express Shipping', type: 'FREE_SHIPPING', description: 'Complimentary expedited delivery on qualifying orders', deliveryEstimate: '3–5 business days', price: 0.0, minOrderValue: 150.0, sortOrder: 3, isActive: true },
            { name: 'Studio Local Pickup', type: 'LOCAL_PICKUP', description: 'Pick up in person at our Studio', deliveryEstimate: 'Ready in 24 hours', price: 0.0, sortOrder: 4, isActive: true },
          ],
        },
      },
    });

    await prisma.shippingZone.create({
      data: {
        storeId: store.id,
        name: 'Pakistan National Delivery',
        isActive: true,
        locations: { create: [{ countryCode: 'PK', countryName: 'Pakistan' }] },
        methods: {
          create: [
            { name: 'TCS Air Express Courier', type: 'FLAT_RATE', description: 'Fast tracked domestic courier with door-to-door delivery', deliveryEstimate: '2–3 business days', price: 5.0, sortOrder: 1, isActive: true },
            { name: 'Standard Road Cargo', type: 'FLAT_RATE', description: 'Economical nationwide surface delivery', deliveryEstimate: '4–6 business days', price: 3.0, sortOrder: 2, isActive: true },
            { name: 'Free National Shipping', type: 'FREE_SHIPPING', description: 'Complimentary shipping across Pakistan on qualifying orders', deliveryEstimate: '3–4 business days', price: 0.0, minOrderValue: 75.0, sortOrder: 3, isActive: true },
          ],
        },
      },
    });

    await prisma.shippingZone.create({
      data: {
        storeId: store.id,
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
            { name: 'DHL Worldwide Express', type: 'FLAT_RATE', description: 'Premium global priority air courier with real-time GPS tracking', deliveryEstimate: '3–5 business days', price: 32.0, sortOrder: 1, isActive: true },
            { name: 'Standard International Post', type: 'FLAT_RATE', description: 'Reliable postal international parcel delivery', deliveryEstimate: '7–14 business days', price: 20.0, sortOrder: 2, isActive: true },
          ],
        },
      },
    });
    console.log('🚚 Created 3 shipping zones with delivery methods.');
  }

  // 9. Payment Methods
  const existingPaymentsCount = await prisma.paymentMethodConfig.count({ where: { storeId: store.id } });
  if (existingPaymentsCount === 0) {
    await prisma.paymentMethodConfig.createMany({
      data: [
        {
          storeId: store.id,
          name: 'Credit / Debit Card',
          type: 'CARD',
          provider: 'STRIPE',
          description: 'Pay securely using Visa, Mastercard, American Express, or Discover.',
          instructions: 'Encrypted with 256-bit SSL.',
          extraFee: 0.0,
          sortOrder: 1,
          isActive: true,
        },
        {
          storeId: store.id,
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
          storeId: store.id,
          name: 'Cash on Delivery (COD)',
          type: 'COD',
          provider: 'COD',
          description: 'Pay with physical cash when the courier delivers your package.',
          instructions: 'Please prepare the exact cash amount upon parcel arrival.',
          extraFee: 0.0,
          maxOrderAmount: 1000.0,
          sortOrder: 3,
          isActive: true,
        },
        {
          storeId: store.id,
          name: 'Direct Bank Wire Transfer',
          type: 'BANK_TRANSFER',
          provider: 'BANK_TRANSFER',
          description: 'Direct wire deposit into our corporate bank account.',
          instructions: 'Please include your Order Number in your transfer notes.',
          extraFee: 0.0,
          sortOrder: 4,
          isActive: true,
        },
      ],
    });
    console.log('💳 Created 4 payment methods.');
  }

  // 10. Default Location if missing
  const existingLocationsCount = await prisma.location.count({ where: { storeId: store.id } });
  if (existingLocationsCount === 0) {
    await prisma.location.create({
      data: {
        storeId: store.id,
        name: 'Primary Studio Warehouse',
        address1: '452 Broadway, Floor 4',
        city: 'New York',
        state: 'NY',
        country: 'United States',
        postalCode: '10013',
        isDefault: true,
        isActive: true,
        fulfillsOnlineOrders: true,
      },
    });
    console.log('📍 Created default fulfillment location.');
  }

  console.log('🎉 Current store seed completed successfully!');
}

seedCurrentStore()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
