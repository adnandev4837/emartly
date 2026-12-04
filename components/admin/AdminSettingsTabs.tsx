'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Store, ShieldCheck, Truck, CreditCard, ShoppingBag, Percent, MapPin, SlidersHorizontal, Layers, Ban } from 'lucide-react';
import StoreSettingsForm from './StoreSettingsForm';
import StaffAndRolesManager, { StaffUserItem, RoleItem } from './StaffAndRolesManager';
import ShippingManager from './ShippingManager';
import PaymentMethodsManager from './PaymentMethodsManager';
import CheckoutSettingsManager from './CheckoutSettingsManager';
import TaxManager, { TaxRegionItem } from './TaxManager';
import LocationsManager, { LocationItem } from './LocationsManager';
import MetafieldsManager, { MetafieldDefinitionItem } from './MetafieldsManager';
import StoreBillingManager, { MerchantInvoiceRow } from './StoreBillingManager';
import { DEFAULT_PAYMENT_CONFIG, PlanCardData, PlatformPaymentConfigData } from '@/lib/billingHelpers';
import type { StoreAccessResult } from '@/lib/stores/storeAccess';
import { AdminPageHeader } from './ui';

export interface AdminSettingsTabsProps {
  initialSettings: any;
  canViewStaff: boolean;
  initialStaff: StaffUserItem[];
  initialRoles: RoleItem[];
  currentUserEmail: string;
  isStoreOwnerUser: boolean;
  canViewShipping: boolean;
  initialZones: any[];
  canViewPayments: boolean;
  initialPaymentMethods: any[];
  canViewCheckout?: boolean;
  initialCheckoutSettings?: any;
  initialTaxRegions?: TaxRegionItem[];
  initialLocations?: LocationItem[];
  initialMetafieldDefinitions?: MetafieldDefinitionItem[];
  billingStore?: {
    id: string;
    name: string;
    slug: string;
    planId: string | null;
    planTier: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
    hasUsedFreePlan?: boolean;
    isSuspended?: boolean;
    suspensionReason?: string | null;
  } | null;
  billingAccess?: StoreAccessResult | null;
  billingOnlyMode?: boolean;
  availablePlans?: PlanCardData[];
  storeInvoices?: MerchantInvoiceRow[];
  paymentConfig?: PlatformPaymentConfigData;
}

export type SettingsTabKey = 'general' | 'billing' | 'staff' | 'shipping' | 'payments' | 'checkout' | 'tax' | 'locations' | 'metafields';

export default function AdminSettingsTabs({
  initialSettings,
  canViewStaff,
  initialStaff,
  initialRoles,
  currentUserEmail,
  isStoreOwnerUser,
  canViewShipping,
  initialZones,
  canViewPayments,
  initialPaymentMethods,
  canViewCheckout = false,
  initialCheckoutSettings = null,
  initialTaxRegions = [],
  initialLocations = [],
  initialMetafieldDefinitions = [],
  billingStore = null,
  billingAccess = null,
  billingOnlyMode = false,
  availablePlans = [],
  storeInvoices = [],
  paymentConfig = DEFAULT_PAYMENT_CONFIG,
}: AdminSettingsTabsProps) {
  const searchParams = useSearchParams();
  const isBillingLocked = Boolean(billingOnlyMode || (billingAccess && !billingAccess.allowed));

  const resolveTab = (param: string | null): SettingsTabKey => {
    if (isBillingLocked) return 'billing';
    if (param === 'billing' || param === 'plan') return 'billing';
    if (param === 'staff' && canViewStaff) return 'staff';
    if (param === 'shipping' && canViewShipping) return 'shipping';
    if (param === 'payments' && canViewPayments) return 'payments';
    if (param === 'checkout' && canViewCheckout && initialCheckoutSettings) return 'checkout';
    if (param === 'tax') return 'tax';
    if (param === 'locations') return 'locations';
    if (param === 'metafields') return 'metafields';
    return 'general';
  };

  const [activeTab, setActiveTab] = useState<SettingsTabKey>(() =>
    resolveTab(searchParams?.get('tab') || null)
  );

  useEffect(() => {
    setActiveTab(resolveTab(searchParams?.get('tab') || null));
  }, [searchParams, canViewStaff, canViewShipping, canViewPayments, canViewCheckout, isBillingLocked]);

  const handleTabChange = (tab: SettingsTabKey) => {
    if (isBillingLocked && tab !== 'billing') return;
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
      window.dispatchEvent(new CustomEvent('admin-settings-tab-change', { detail: tab }));
    }
  };

  const tabs: Array<{
    key: SettingsTabKey;
    label: string;
    subtitle: string;
    icon: React.ElementType;
    visible: boolean;
  }> = [
    {
      key: 'general',
      label: 'General',
      subtitle:
        'Configure your store identity, white-labeling, theme colors, currency, taxes, and checkout defaults.',
      icon: Store,
      visible: true,
    },
    {
      key: 'billing',
      label: 'Plan & Billing',
      subtitle:
        'Select your store SaaS plan (Fixed Monthly or Pay-As-You-Go) and review monthly invoices.',
      icon: Layers,
      visible: Boolean(billingStore && billingAccess),
    },
    {
      key: 'staff',
      label: 'Staff & Roles',
      subtitle: 'Manage staff accounts, custom role permissions, and team invitations.',
      icon: ShieldCheck,
      visible: canViewStaff,
    },
    {
      key: 'shipping',
      label: 'Shipping & Delivery',
      subtitle:
        'Configure shipping zones, regional rates, courier delivery times, and free shipping conditions.',
      icon: Truck,
      visible: canViewShipping,
    },
    {
      key: 'payments',
      label: 'Payments',
      subtitle:
        'Configure credit card gateways, Cash on Delivery (COD), Direct Bank Transfer, and checkout fee adjustments.',
      icon: CreditCard,
      visible: canViewPayments,
    },
    {
      key: 'checkout',
      label: 'Checkout',
      subtitle:
        'Customize your checkout appearance, logo, brand colors, mandatory customer fields, and store policy terms.',
      icon: ShoppingBag,
      visible: Boolean(canViewCheckout && initialCheckoutSettings),
    },
    {
      key: 'tax',
      label: 'Tax',
      subtitle:
        'Configure region-wise tax rates (VAT, GST, Sales Tax) applied automatically at checkout.',
      icon: Percent,
      visible: true,
    },
    {
      key: 'locations',
      label: 'Locations',
      subtitle:
        'Manage warehouses and retail locations where you track and fulfill inventory.',
      icon: MapPin,
      visible: true,
    },
    {
      key: 'metafields',
      label: 'Metafields',
      subtitle:
        'Define custom product metafields that can be selected on individual products.',
      icon: SlidersHorizontal,
      visible: true,
    },
  ];

  const visibleTabs = isBillingLocked
    ? tabs.filter((t) => t.key === 'billing' && t.visible)
    : tabs.filter((t) => t.visible);
  const currentTab = visibleTabs.find((t) => t.key === activeTab) || visibleTabs[0];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={currentTab?.label || 'General'}
        subtitle={currentTab?.subtitle}
      />

      {/* Restricted / Suspended Card inside Billing Section */}
      {isBillingLocked && billingAccess && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
              <Ban className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-rose-950">{billingAccess.title}</h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200">
                  {billingAccess.effectiveStatus}
                </span>
              </div>
              <p className="text-xs text-rose-900 leading-relaxed max-w-2xl">
                {billingAccess.message}
              </p>
              <p className="text-[11px] font-medium text-rose-800">
                All other admin tabs and storefront routes are locked until this restriction is resolved. Only the Plan &amp; Billing section is accessible.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Top Settings Navigation Tabs */}
      {!isBillingLocked && (
        <div className="border-b border-[#e1e3e5]">
          <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Settings tabs">
            {visibleTabs.map((tab) => {
              const isActive = activeTab === tab.key;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => handleTabChange(tab.key)}
                  className={`group inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)]'
                      : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive
                        ? 'text-[var(--brand-primary,#1a1a1a)]'
                        : 'text-[#8c9196] group-hover:text-[#202223]'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Tab Content */}
      {!isBillingLocked && activeTab === 'general' && (
        <StoreSettingsForm
          initialSettings={initialSettings}
          embeddedInTabs
          onSwitchTab={(t) => handleTabChange(t)}
        />
      )}

      {(activeTab === 'billing' || isBillingLocked) && billingStore && billingAccess && (
        <StoreBillingManager
          store={billingStore}
          access={billingAccess}
          plans={availablePlans}
          invoices={storeInvoices}
          paymentConfig={paymentConfig}
        />
      )}

      {!isBillingLocked && activeTab === 'staff' && canViewStaff && (
        <StaffAndRolesManager
          initialStaff={initialStaff}
          initialRoles={initialRoles}
          currentUserEmail={currentUserEmail}
          isStoreOwnerUser={isStoreOwnerUser}
        />
      )}

      {!isBillingLocked && activeTab === 'shipping' && canViewShipping && (
        <ShippingManager initialZones={initialZones} />
      )}

      {!isBillingLocked && activeTab === 'payments' && canViewPayments && (
        <PaymentMethodsManager initialMethods={initialPaymentMethods} />
      )}

      {!isBillingLocked && activeTab === 'checkout' && canViewCheckout && initialCheckoutSettings && (
        <CheckoutSettingsManager
          initialSettings={initialCheckoutSettings}
          storeName={initialSettings?.storeName || 'Emartly'}
        />
      )}

      {!isBillingLocked && activeTab === 'tax' && (
        <TaxManager
          initialRegions={initialTaxRegions}
          defaultTaxRate={initialSettings?.taxRate ?? 0.08}
        />
      )}

      {!isBillingLocked && activeTab === 'locations' && (
        <LocationsManager
          initialLocations={initialLocations}
          defaultCountry={initialSettings?.country || 'United States'}
        />
      )}

      {!isBillingLocked && activeTab === 'metafields' && (
        <MetafieldsManager initialDefinitions={initialMetafieldDefinitions} />
      )}
    </div>
  );
}
