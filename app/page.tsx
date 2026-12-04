import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/database/prisma';
import { billingService, serializePlan } from '@/lib/billing';
import MarketingPlansGrid from '@/components/marketing/MarketingPlansGrid';
import {
  ArrowRight,
  Store,
  ShieldCheck,
  Sparkles,
  BarChart3,
  Layers,
  CreditCard,
  Globe,
  ExternalLink,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Emartilify — Multi-Tenant Commerce Platform',
  description:
    'Launch your online brand in minutes with dedicated tenant storefronts, theme customizer, order management, and flexible PKR pricing.',
};

export default async function EmartilifyHomePage() {
  const [rawPlans, activeStores] = await Promise.all([
    billingService.listPlans({ activeOnly: true }).catch(() => []),
    prisma.store
      .findMany({
        where: {
          isSuspended: false,
          subscriptionStatus: { in: ['ACTIVE', 'TRIALING'] },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          planTier: true,
          _count: {
            select: {
              products: true,
              orders: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
        take: 6,
      })
      .catch(() => []),
  ]);

  const plans = rawPlans.map(serializePlan);
  const featuredStore = activeStores[0] ?? null;

  return (
    <div className="min-h-screen bg-[#FAFBFB] text-[#17191A] flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB]/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-[#17191A] text-white flex items-center justify-center font-bold text-sm shadow-xs group-hover:bg-emerald-700 transition-colors">
              E
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-tight text-[#17191A] leading-none">
                Emartilify
              </span>
              <span className="text-[10px] font-medium text-[#6B7280] tracking-wider uppercase mt-0.5">
                Commerce Cloud
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]">
            <a href="#features" className="hover:text-[#17191A] transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-[#17191A] transition-colors">
              Pricing (PKR)
            </a>
            <a href="#stores" className="hover:text-[#17191A] transition-colors">
              Live Stores
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#17191A] hover:bg-neutral-100 rounded-lg transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#17191A] text-white rounded-lg hover:bg-neutral-800 transition-colors shadow-xs"
            >
              <span>Start Free Trial</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#E5E7EB] bg-gradient-to-b from-white via-[#FAFBFB] to-[#F3F5F4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Multi-Tenant Storefronts Built for Fast-Growing Brands</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#17191A] leading-[1.08]">
                Launch your online store with{' '}
                <span className="text-emerald-700">Emartilify</span>
              </h1>

              <p className="text-base sm:text-lg text-[#4B5563] max-w-2xl mx-auto leading-relaxed">
                Every brand gets its own fast, customizable storefront at{' '}
                <code className="px-1.5 py-0.5 rounded bg-neutral-100 text-[#17191A] text-xs font-mono">
                  /your-store
                </code>{' '}
                and a dedicated merchant workspace at{' '}
                <code className="px-1.5 py-0.5 rounded bg-neutral-100 text-[#17191A] text-xs font-mono">
                  /admin/your-store
                </code>
                —with transparent PKR billing.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#17191A] text-white text-sm font-semibold hover:bg-neutral-800 transition-all shadow-sm"
                >
                  <span>Create Your Store</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#17191A] text-sm font-semibold border border-[#D1D5DB] hover:bg-neutral-50 transition-all"
                >
                  <span>Merchant Login</span>
                </Link>

                {featuredStore && (
                  <Link
                    href={`/${featuredStore.slug}`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-50 text-emerald-900 text-sm font-semibold border border-emerald-200 hover:bg-emerald-100 transition-all"
                  >
                    <Store className="w-4 h-4 text-emerald-700" />
                    <span>Explore {featuredStore.name}</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Architecture Routing Strip */}
            <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Tenant Storefront
                </p>
                <p className="text-sm font-mono font-bold text-[#17191A] mt-1">
                  /{featuredStore?.slug || 'brand-slug'}
                </p>
                <p className="text-xs text-[#6B7280] mt-1.5">
                  Isolated catalog, cart, checkout, customer accounts, and live theme builder per brand.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                  Merchant Workspace
                </p>
                <p className="text-sm font-mono font-bold text-[#17191A] mt-1">
                  /admin/{featuredStore?.slug || 'brand-slug'}
                </p>
                <p className="text-xs text-[#6B7280] mt-1.5">
                  Manage products, orders, discounts, staff RBAC, pages, apps, and store billing.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-700">
                  Platform Control
                </p>
                <p className="text-sm font-mono font-bold text-[#17191A] mt-1">/platform</p>
                <p className="text-xs text-[#6B7280] mt-1.5">
                  Super Admin oversight across tenants, trials, suspensions, PKR plans, and monthly invoices.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 sm:py-20 bg-white border-b border-[#E5E7EB]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Everything Included
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#17191A] mt-1.5">
                Built for merchants from day one to enterprise scale
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl border border-[#E5E7EB] p-6 bg-[#FAFBFB] space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-[#17191A]">Visual Theme Studio</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Customize headers, hero sliders, featured collections, filters, and custom pages with instant preview.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] p-6 bg-[#FAFBFB] space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-[#17191A]">Flexible PKR Billing</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Pick fixed monthly PKR plans or commission-based Pay-As-You-Go tiers with a 15-day invoice grace window.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] p-6 bg-[#FAFBFB] space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-[#17191A]">Orders & Inventory</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Track product variants, stock quantities, promo discounts, customer segments, and fulfillment workflows.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] p-6 bg-[#FAFBFB] space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-neutral-200 text-[#17191A] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-[#17191A]">Tenant Isolation & RBAC</h3>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Every database record, staff member, and storefront route is strictly scoped to its owning brand.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Pricing Section */}
        <section id="pricing" className="py-16 sm:py-20 bg-[#FAFBFB] border-b border-[#E5E7EB]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Simple Transparent Pricing
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#17191A]">
                Plans designed to grow with your revenue
              </h2>
              <p className="text-sm text-[#6B7280]">
                Start with a free trial, upgrade anytime, and pay monthly in PKR via fixed tiers or pay-as-you-go volume.
              </p>
            </div>

            {plans.length > 0 ? (
              <MarketingPlansGrid plans={plans} />
            ) : (
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center text-sm text-[#6B7280]">
                Plans are being configured.{' '}
                <Link href="/signup" className="font-semibold text-[#17191A] underline">
                  Start your free trial
                </Link>{' '}
                to get started right away.
              </div>
            )}
          </div>
        </section>

        {/* Live Storefronts Directory */}
        <section id="stores" className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Powered by Emartilify
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#17191A] mt-1">
                  Visit live merchant storefronts
                </h2>
              </div>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <span>Open your own storefront</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {activeStores.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeStores.map((store) => (
                  <div
                    key={store.id}
                    className="rounded-2xl border border-[#E5E7EB] bg-[#FAFBFB] p-5 flex flex-col justify-between gap-4 hover:border-neutral-400 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
                          <h3 className="text-base font-bold text-[#17191A]">{store.name}</h3>
                        </div>
                        <p className="text-xs font-mono text-[#6B7280] mt-1">/{store.slug}</p>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[#4B5563]">
                        {store.planTier}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB] text-xs">
                      <span className="text-[#6B7280]">
                        {store._count.products} products
                      </span>
                      <Link
                        href={`/${store.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#17191A] hover:text-emerald-700"
                      >
                        <span>Visit Storefront</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFBFB] p-8 text-center text-sm text-[#6B7280]">
                Be the first brand to launch on Emartilify today.
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#17191A]">Emartilify</span>
            <span>&middot;</span>
            <span>Multi-Tenant E-Commerce Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-[#17191A]">
              Merchant Login
            </Link>
            <Link href="/signup" className="hover:text-[#17191A]">
              Create Store
            </Link>
            <Link href="/platform" className="hover:text-[#17191A]">
              Platform Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
