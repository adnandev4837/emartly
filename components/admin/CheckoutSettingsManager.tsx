'use client';

import React, { useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { AdminCard, AdminToggle } from '@/components/admin/ui';
import ImageUploadField from '@/components/admin/ui/ImageUploadField';
import { AdminSaveBar } from '@/components/admin/ui/AdminSaveBar';

interface CheckoutSettings {
  id: string;
  storeLogoUrl?: string | null;
  logoWidth: number;
  logoAlignment: string;
  backgroundColor: string;
  contentBackground: string;
  accentColor: string;
  buttonColor: string;
  buttonTextColor: string;
  requirePhone: boolean;
  requireCompany: boolean;
  requireAddress2: boolean;
  enableOrderNotes: boolean;
  enableDiscountCodes: boolean;
  enableTermsCheck: boolean;
  termsText?: string | null;
}

interface CheckoutSettingsManagerProps {
  initialSettings: CheckoutSettings;
  storeName?: string;
}

export default function CheckoutSettingsManager({
  initialSettings,
  storeName = 'Aura Luxe',
}: CheckoutSettingsManagerProps) {
  const [settings, setSettings] = useState<CheckoutSettings>(initialSettings);
  const [savedSettings, setSavedSettings] = useState<CheckoutSettings>(initialSettings);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 4000);
  };

  const saveSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/checkout-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (!res.ok) throw new Error('Failed to save checkout settings');
      const data = await res.json();
      setSettings(data.settings);
      setSavedSettings(data.settings);
      showNotification('Checkout customization saved successfully!');
    } catch (err: any) {
      showError(err.message || 'Error saving checkout settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings();
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <AdminSaveBar
        isDirty={isDirty}
        saving={loading}
        onSave={saveSettings}
        onDiscard={() => setSettings(savedSettings)}
      />

      {/* Notifications */}
      {successMessage && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 px-4 py-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Branding & Order Policies */}
        <div className="lg:col-span-7 space-y-6">
          <AdminCard
            title="Checkout Branding & Styling"
            subtitle="Customize your checkout logo and button or link colors."
          >
            <div className="space-y-4">
              <div className="max-w-[240px]">
                <ImageUploadField
                  label="Store Logo"
                  value={settings.storeLogoUrl || ''}
                  onChange={(url) => setSettings({ ...settings, storeLogoUrl: url })}
                  compact
                  hideUrlToggle
                  infoTooltip="Recommended: 200×200px or 400×120px. File types: PNG, SVG, WEBP, JPG (max 10MB). Displayed on the checkout header."
                />
              </div>

              <div className="pt-4 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                    Button Color
                  </label>
                  <div className="flex items-center gap-2 border border-[#c9cccf] rounded-lg px-2.5 py-1.5 bg-white">
                    <input
                      type="color"
                      value={settings.buttonColor}
                      onChange={(e) => setSettings({ ...settings, buttonColor: e.target.value })}
                      className="w-6 h-6 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                    />
                    <input
                      type="text"
                      value={settings.buttonColor}
                      onChange={(e) => setSettings({ ...settings, buttonColor: e.target.value })}
                      className="w-full text-xs font-mono text-[#202223] focus:outline-none uppercase"
                      maxLength={7}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                    Button Text Color
                  </label>
                  <div className="flex items-center gap-2 border border-[#c9cccf] rounded-lg px-2.5 py-1.5 bg-white">
                    <input
                      type="color"
                      value={settings.buttonTextColor}
                      onChange={(e) => setSettings({ ...settings, buttonTextColor: e.target.value })}
                      className="w-6 h-6 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                    />
                    <input
                      type="text"
                      value={settings.buttonTextColor}
                      onChange={(e) => setSettings({ ...settings, buttonTextColor: e.target.value })}
                      className="w-full text-xs font-mono text-[#202223] focus:outline-none uppercase"
                      maxLength={7}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                    Accent / Link Color
                  </label>
                  <div className="flex items-center gap-2 border border-[#c9cccf] rounded-lg px-2.5 py-1.5 bg-white">
                    <input
                      type="color"
                      value={settings.accentColor}
                      onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                      className="w-6 h-6 rounded border-0 p-0 cursor-pointer bg-transparent shrink-0"
                    />
                    <input
                      type="text"
                      value={settings.accentColor}
                      onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                      className="w-full text-xs font-mono text-[#202223] focus:outline-none uppercase"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>
            </div>
          </AdminCard>

          <AdminCard
            title="Order Notes & Policies"
            subtitle="Configure order notes, promotional code input, and checkout policy terms."
          >
            <div className="space-y-4">
              <AdminToggle
                label="Enable Order Notes field"
                description="Allows customers to write special delivery instructions or gift notes."
                checked={settings.enableOrderNotes}
                onChange={(checked) => setSettings({ ...settings, enableOrderNotes: checked })}
              />

              <div className="pt-3 border-t border-neutral-100">
                <AdminToggle
                  label="Enable Discount / Coupon Code Box"
                  description="Displays promotional coupon code input on the order summary."
                  checked={settings.enableDiscountCodes}
                  onChange={(checked) => setSettings({ ...settings, enableDiscountCodes: checked })}
                />
              </div>

              <div className="pt-3 border-t border-neutral-100 space-y-3">
                <AdminToggle
                  label="Require Terms & Conditions Checkbox"
                  description="Customers must agree to your terms before placing an order."
                  checked={settings.enableTermsCheck}
                  onChange={(checked) => setSettings({ ...settings, enableTermsCheck: checked })}
                />

                {settings.enableTermsCheck && (
                  <div>
                    <label className="block text-xs font-medium text-[#202223] mb-1.5">
                      Terms & Conditions Notice Text
                    </label>
                    <textarea
                      rows={2}
                      value={settings.termsText || ''}
                      onChange={(e) => setSettings({ ...settings, termsText: e.target.value })}
                      className="w-full px-3 py-2 border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                      placeholder="I agree to the store terms of service, refund policy, and privacy policy."
                    />
                  </div>
                )}
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Right Column: Customer Address Form Fields */}
        <div className="lg:col-span-5 space-y-6">
          <AdminCard
            title="Customer Address Form Fields"
            subtitle="Control which address and contact fields are mandatory at checkout."
          >
            <div className="space-y-4">
              <AdminToggle
                label="Require phone number"
                description="Customers must provide a delivery contact phone number before completing checkout."
                checked={settings.requirePhone}
                onChange={(checked) => setSettings({ ...settings, requirePhone: checked })}
              />

              <div className="pt-3 border-t border-neutral-100">
                <AdminToggle
                  label="Require company name"
                  description="Require B2B / corporate clients to fill in their company or business name."
                  checked={settings.requireCompany}
                  onChange={(checked) => setSettings({ ...settings, requireCompany: checked })}
                />
              </div>

              <div className="pt-3 border-t border-neutral-100">
                <AdminToggle
                  label="Require apartment / suite (Address line 2)"
                  description="Makes apartment, suite, or unit mandatory instead of optional."
                  checked={settings.requireAddress2}
                  onChange={(checked) => setSettings({ ...settings, requireAddress2: checked })}
                />
              </div>
            </div>
          </AdminCard>
        </div>
      </div>
    </form>
  );
}
