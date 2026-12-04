/**
 * Idempotent non-destructive SaaS Plans seed script (prices in PKR).
 * Upserts Fixed Monthly and Pay-As-You-Go plans without wiping existing store data.
 *
 * Usage:
 *   node scripts/seedPlans.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_PLANS = [
  {
    name: 'Starter Monthly',
    slug: 'starter-monthly',
    description: 'Predictable flat monthly pricing in PKR for growing brands.',
    billingType: 'FIXED_MONTHLY',
    monthlyPrice: 4900,
    percentageRate: null,
    minimumMonthlyFee: null,
    gracePeriodDays: 15,
    trialDays: 14,
    badgeText: 'Popular',
    isFeatured: true,
    sortOrder: 1,
    isActive: true,
    featuresJson: JSON.stringify([
      'Unlimited products & collections',
      'Visual theme customizer & analytics',
      '0% platform transaction surcharge',
      '15-day invoice payment grace period',
    ]),
  },
  {
    name: 'Pay As You Go',
    slug: 'pay-as-you-go',
    description: 'Launch with PKR 0 monthly base fee and pay 2.5% of completed order volume.',
    billingType: 'PAY_AS_YOU_GO',
    monthlyPrice: null,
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
  {
    name: 'Growth Pro',
    slug: 'growth-pro',
    description: 'Advanced scale tier in PKR for high-volume storefronts and teams.',
    billingType: 'FIXED_MONTHLY',
    monthlyPrice: 14900,
    percentageRate: null,
    minimumMonthlyFee: null,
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
];

async function seedPlans() {
  console.log('💳 Seeding PKR SaaS Plans...');

  for (const plan of DEFAULT_PLANS) {
    const saved = await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: plan,
      create: plan,
    });
    console.log(
      `  ✓ ${saved.name} (${saved.slug}) — ${
        saved.billingType === 'PAY_AS_YOU_GO'
          ? `${saved.percentageRate}% of orders`
          : `PKR ${Number(saved.monthlyPrice || 0).toLocaleString('en-PK')}/mo`
      }`
    );
  }

  console.log('✅ PKR SaaS plans seeded successfully.');
}

seedPlans()
  .catch((err) => {
    console.error('❌ Failed to seed plans:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
