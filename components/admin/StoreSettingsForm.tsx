'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminFormField,
  AdminInput,
  AdminToggle,
  ImageUploadField,
  AdminSaveBar,
  useAdminToast,
} from './ui';
import {
  Save,
  Check,
  SlidersHorizontal,
  ArrowRight,
  DollarSign,
  Store,
  Tag,
  ShieldCheck,
  Truck,
  CreditCard,
  ShoppingBag,
  Palette,
  Loader2,
  X,
} from 'lucide-react';

const THEME_PRESETS = [
  { name: 'Emartly Classic', primary: '#1a1a1a', secondary: '#0284c7' },
  { name: 'Emerald Brand', primary: '#008060', secondary: '#065f46' },
  { name: 'Ocean Blue', primary: '#005bd3', secondary: '#0284c7' },
  { name: 'Royal Indigo', primary: '#4338ca', secondary: '#6366f1' },
  { name: 'Crimson Studio', primary: '#be123c', secondary: '#e11d48' },
];

interface StoreSettingsFormProps {
  initialSettings: any;
  embeddedInTabs?: boolean;
  onSwitchTab?: (tab: 'general' | 'staff' | 'shipping' | 'payments') => void;
}

export default function StoreSettingsForm({
  initialSettings,
  embeddedInTabs = false,
  onSwitchTab,
}: StoreSettingsFormProps) {
  const router = useRouter();
  const [storeName, setStoreName] = useState(initialSettings?.storeName || 'Emartly');
  const [storeEmail, setStoreEmail] = useState(initialSettings?.storeEmail || 'support@emartly.store');
  const [storePhone, setStorePhone] = useState(initialSettings?.storePhone || '+1 (800) 892-2872');
  const [address, setAddress] = useState(initialSettings?.address || '452 Broadway, Floor 4');
  const [city, setCity] = useState(initialSettings?.city || 'New York');
  const [state, setState] = useState(initialSettings?.state || 'NY');
  const [postalCode, setPostalCode] = useState(initialSettings?.postalCode || '10013');
  const [country, setCountry] = useState(initialSettings?.country || 'United States');
  const [currency, setCurrency] = useState(initialSettings?.currency || 'USD');
  const [currencySymbol, setCurrencySymbol] = useState(initialSettings?.currencySymbol || '$');
  const [logoUrl, setLogoUrl] = useState(initialSettings?.logoUrl || '');
  const [faviconUrl, setFaviconUrl] = useState(initialSettings?.faviconUrl || '');
  const [primaryColor, setPrimaryColor] = useState(initialSettings?.primaryColor || '#1a1a1a');
  const [secondaryColor, setSecondaryColor] = useState(initialSettings?.secondaryColor || '#0284c7');

  // Commerce
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(
    initialSettings?.freeShippingThreshold ?? 100
  );
  const [defaultShippingFee, setDefaultShippingFee] = useState(
    initialSettings?.defaultShippingFee ?? 12
  );
  const [taxRate, setTaxRate] = useState(initialSettings?.taxRate ?? 0.08);
  const [enableGuestCheckout, setEnableGuestCheckout] = useState(
    initialSettings?.enableGuestCheckout ?? true
  );

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [previewDismissed, setPreviewDismissed] = useState(false);
  const { showToast } = useAdminToast();

  const buildPayload = () => ({
    storeName,
    storeEmail,
    storePhone,
    address,
    city,
    state,
    postalCode,
    country,
    currency,
    currencySymbol,
    logoUrl,
    faviconUrl,
    primaryColor,
    secondaryColor,
    freeShippingThreshold: Number(freeShippingThreshold),
    defaultShippingFee: Number(defaultShippingFee),
    taxRate: Number(taxRate),
    enableGuestCheckout,
  });

  const [savedSnapshot, setSavedSnapshot] = useState(() => buildPayload());
  const isDirty = JSON.stringify(buildPayload()) !== JSON.stringify(savedSnapshot);
  const hasColorChange =
    primaryColor !== savedSnapshot.primaryColor ||
    secondaryColor !== savedSnapshot.secondaryColor;

  const handleDiscard = () => {
    setStoreName(savedSnapshot.storeName);
    setStoreEmail(savedSnapshot.storeEmail);
    setStorePhone(savedSnapshot.storePhone);
    setAddress(savedSnapshot.address);
    setCity(savedSnapshot.city);
    setState(savedSnapshot.state);
    setPostalCode(savedSnapshot.postalCode);
    setCountry(savedSnapshot.country);
    setCurrency(savedSnapshot.currency);
    setCurrencySymbol(savedSnapshot.currencySymbol);
    setLogoUrl(savedSnapshot.logoUrl);
    setFaviconUrl(savedSnapshot.faviconUrl);
    setPrimaryColor(savedSnapshot.primaryColor);
    setSecondaryColor(savedSnapshot.secondaryColor);
    setFreeShippingThreshold(savedSnapshot.freeShippingThreshold);
    setDefaultShippingFee(savedSnapshot.defaultShippingFee);
    setTaxRate(savedSnapshot.taxRate);
    setEnableGuestCheckout(savedSnapshot.enableGuestCheckout);
  };

  const saveSettings = async () => {
    setLoading(true);
    const payload = buildPayload();

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSavedSnapshot(payload);
        // Apply live theme colors & favicon immediately
        if (typeof document !== 'undefined') {
          document.documentElement.style.setProperty('--brand-primary', primaryColor);
          document.documentElement.style.setProperty('--brand-secondary', secondaryColor);
          const nextIcon = faviconUrl || logoUrl;
          if (nextIcon) {
            document.querySelectorAll("link[rel*='icon']").forEach((el) => {
              (el as HTMLLinkElement).href = nextIcon;
            });
          }
        }
        router.refresh();
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
        showToast('Changes saved', 'success');
      } else {
        showToast('Failed to save settings', 'error');
      }
    } catch {
      showToast('Failed to save settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <AdminSaveBar
        isDirty={isDirty}
        saving={loading}
        onSave={saveSettings}
        onDiscard={handleDiscard}
      />
      {!embeddedInTabs && (
        <AdminPageHeader
          title="Store Settings"
          subtitle="Configure store profile, default currency, taxes, and global checkout defaults."
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Store Identity, Address & Customer Access */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Store Details */}
          <AdminCard title="Store Details" subtitle="Basic store identity, contact info, and default currency.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AdminFormField
                label="Store Name"
                required
                helpText={`${storeName.length}/30 characters`}
              >
                <AdminInput
                  value={storeName}
                  maxLength={30}
                  onChange={(e) => setStoreName(e.target.value.slice(0, 30))}
                  required
                />
              </AdminFormField>

              <AdminFormField label="Contact Email" required>
                <AdminInput
                  type="email"
                  value={storeEmail}
                  onChange={(e) => setStoreEmail(e.target.value)}
                  required
                />
              </AdminFormField>

              <AdminFormField label="Customer Support Phone">
                <AdminInput
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                />
              </AdminFormField>

              <div className="grid grid-cols-2 gap-2.5">
                <AdminFormField label="Currency">
                  <AdminInput
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="font-mono uppercase"
                  />
                </AdminFormField>
                <AdminFormField label="Symbol">
                  <AdminInput
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="font-mono"
                  />
                </AdminFormField>
              </div>
            </div>
          </AdminCard>

          {/* 2. Store Address */}
          <AdminCard title="Store Address" subtitle="Used on customer receipts and shipping origins.">
            <div className="space-y-4">
              <AdminFormField label="Street Address">
                <AdminInput
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </AdminFormField>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <AdminFormField label="City">
                  <AdminInput
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </AdminFormField>
                <AdminFormField label="State / Province">
                  <AdminInput
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </AdminFormField>
                <AdminFormField label="Postal Code">
                  <AdminInput
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </AdminFormField>
              </div>

              <AdminFormField label="Country">
                <AdminInput
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </AdminFormField>
            </div>
          </AdminCard>

          {/* 3. Customer Accounts */}
          <AdminCard title="Customer Accounts" subtitle="Control how shoppers check out on your store.">
            <AdminToggle
              checked={enableGuestCheckout}
              onChange={setEnableGuestCheckout}
              label="Allow Guest Checkout"
              description="Customers can place orders without creating a password-protected account."
            />
          </AdminCard>
        </div>

        {/* Right Column: White-Label Branding & Theme Colors */}
        <div className="lg:col-span-5 space-y-6">
          <AdminCard
            title="Branding & Theme"
            subtitle="Customize your store logo, favicon, and button/loader colors."
          >
            <div className="space-y-5">
              {/* Logo & Favicon Side-by-Side (Compact, No URL Edit, Info Tooltip) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ImageUploadField
                  label="Store Logo"
                  value={logoUrl}
                  onChange={setLogoUrl}
                  compact
                  hideUrlToggle
                  infoTooltip="Recommended: 200×200px or 400×120px. File types: PNG, SVG, WEBP, JPG (max 10MB). Use a clean, high-contrast mark with a transparent background so it looks sharp in the dark sidebar, header, and emails."
                />
                <ImageUploadField
                  label="Favicon"
                  value={faviconUrl}
                  onChange={setFaviconUrl}
                  compact
                  hideUrlToggle
                  infoTooltip="Recommended: 32×32px or 64×64px square. File types: PNG, SVG, WEBP, JPG (max 10MB). Use a simple, centered icon without small text so it stays crisp in browser tabs."
                />
              </div>

              {/* Theme Colors */}
              <div className="pt-4 border-t border-neutral-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#202223]">
                    <Palette className="w-3.5 h-3.5 text-[#6d7175]" />
                    <span>Theme Colors</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPrimaryColor('#1a1a1a');
                      setSecondaryColor('#0284c7');
                      setPreviewDismissed(false);
                    }}
                    disabled={
                      primaryColor.toLowerCase() === '#1a1a1a' &&
                      secondaryColor.toLowerCase() === '#0284c7'
                    }
                    className="text-[11px] font-medium text-[#6d7175] hover:text-[#202223] underline underline-offset-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default disabled:no-underline"
                  >
                    Reset to default colors
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                      Primary Color
                    </label>
                    <div className="flex items-center gap-2 border border-[#c9cccf] rounded-lg px-2.5 py-1.5 bg-white">
                      <input
                        type="color"
                        value={primaryColor}
                        onChange={(e) => {
                          setPrimaryColor(e.target.value);
                          setPreviewDismissed(false);
                        }}
                        className="w-6 h-6 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                        aria-label="Primary theme color"
                      />
                      <input
                        type="text"
                        value={primaryColor}
                        onChange={(e) => {
                          setPrimaryColor(e.target.value);
                          setPreviewDismissed(false);
                        }}
                        className="w-full text-xs font-mono text-[#202223] focus:outline-none uppercase"
                        maxLength={7}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                      Secondary Color
                    </label>
                    <div className="flex items-center gap-2 border border-[#c9cccf] rounded-lg px-2.5 py-1.5 bg-white">
                      <input
                        type="color"
                        value={secondaryColor}
                        onChange={(e) => {
                          setSecondaryColor(e.target.value);
                          setPreviewDismissed(false);
                        }}
                        className="w-6 h-6 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                        aria-label="Secondary theme color"
                      />
                      <input
                        type="text"
                        value={secondaryColor}
                        onChange={(e) => {
                          setSecondaryColor(e.target.value);
                          setPreviewDismissed(false);
                        }}
                        className="w-full text-xs font-mono text-[#202223] focus:outline-none uppercase"
                        maxLength={7}
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setPrimaryColor(preset.primary);
                        setSecondaryColor(preset.secondary);
                        setPreviewDismissed(false);
                      }}
                      title={preset.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-200 hover:border-neutral-400 bg-neutral-50 text-[11px] font-medium text-neutral-700 cursor-pointer transition-colors"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full -ml-2 ring-1 ring-white"
                        style={{ backgroundColor: preset.secondary }}
                      />
                      <span>{preset.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>

                {/* Mini Live Preview (shown only when theme colors are changed) */}
                {hasColorChange && !previewDismissed && (
                  <div className="p-3 rounded-lg bg-[#f6f6f7] border border-neutral-200/80 flex items-center justify-between gap-2 animate-in fade-in duration-150">
                    <span
                      className="px-3 py-1 rounded-md text-[11px] font-semibold text-white shadow-2xs"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Primary Button
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span
                        className="text-[11px] font-semibold flex items-center gap-1.5"
                        style={{ color: secondaryColor }}
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Accent / Loader</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewDismissed(true)}
                        title="Hide preview"
                        aria-label="Hide preview"
                        className="p-1 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200/60 rounded transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </AdminCard>
        </div>
      </div>
    </form>
  );
}
