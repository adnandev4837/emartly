'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CreditCard,
  Landmark,
  Check,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { AdminCard, AdminBadge, AdminButton } from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import type { PlatformPaymentConfigData } from '@/lib/billingHelpers';

interface PlatformPaymentConfigCardProps {
  initialConfig: PlatformPaymentConfigData;
  creemStatus: {
    apiKeyConfigured: boolean;
    webhookSecretConfigured: boolean;
    mode: 'test' | 'live';
  };
}

export default function PlatformPaymentConfigCard({
  initialConfig,
  creemStatus,
}: PlatformPaymentConfigCardProps) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [saving, setSaving] = useState(false);

  const [creemEnabled, setCreemEnabled] = useState(initialConfig.creemEnabled);
  const [cardFeeType, setCardFeeType] = useState<string>(
    initialConfig.cardFeeType || 'PERCENTAGE'
  );
  const [cardFeePercent, setCardFeePercent] = useState(
    String(initialConfig.cardFeePercent ?? 2.5)
  );
  const [cardFeeFixed, setCardFeeFixed] = useState(
    String(initialConfig.cardFeeFixed ?? 0)
  );

  const [bankTransferEnabled, setBankTransferEnabled] = useState(
    initialConfig.bankTransferEnabled
  );
  const [bankName, setBankName] = useState(initialConfig.bankName || '');
  const [bankAccountTitle, setBankAccountTitle] = useState(
    initialConfig.bankAccountTitle || ''
  );
  const [bankAccountNumber, setBankAccountNumber] = useState(
    initialConfig.bankAccountNumber || ''
  );
  const [bankIban, setBankIban] = useState(initialConfig.bankIban || '');
  const [bankBranchOrRouting, setBankBranchOrRouting] = useState(
    initialConfig.bankBranchOrRouting || ''
  );
  const [bankInstructions, setBankInstructions] = useState(
    initialConfig.bankInstructions || ''
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/platform/payment-config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creemEnabled,
          cardFeeType,
          cardFeePercent: Number(cardFeePercent || 0),
          cardFeeFixed: Number(cardFeeFixed || 0),
          bankTransferEnabled,
          bankName,
          bankAccountTitle,
          bankAccountNumber,
          bankIban,
          bankBranchOrRouting,
          bankInstructions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save payment config');

      showToast('Platform payment configuration updated.', 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save payment configuration', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminCard
      title="Platform Payment Methods & Bank Details"
      subtitle="Configure Creem Credit Card processing fees and Bank Transfer receiving details for store billing."
      badge={
        <AdminBadge
          tone={creemStatus.apiKeyConfigured ? 'success' : 'attention'}
          size="sm"
          dot
        >
          Creem {creemStatus.mode.toUpperCase()} {creemStatus.apiKeyConfigured ? 'Ready' : 'Key Missing'}
        </AdminBadge>
      }
    >
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Creem Card Settings */}
          <div className="rounded-xl border border-[#e1e3e5] p-4 bg-[#fbfbfb] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-sky-600" />
                <h4 className="text-xs font-bold text-[#202223]">
                  Creem Credit Card Checkout
                </h4>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={creemEnabled}
                  onChange={(e) => setCreemEnabled(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                <span className="font-semibold text-[#202223]">Enabled</span>
              </label>
            </div>

            {(!creemStatus.apiKeyConfigured || !creemStatus.webhookSecretConfigured) && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Set <code className="font-mono">CREEM_API_KEY</code> and{' '}
                  <code className="font-mono">CREEM_WEBHOOK_SECRET</code> in environment variables for live/test Creem sessions &amp; webhook verification.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  Card Fee Type
                </label>
                <select
                  value={cardFeeType}
                  onChange={(e) => setCardFeeType(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                >
                  <option value="PERCENTAGE">PERCENTAGE</option>
                  <option value="FIXED">FIXED (PKR)</option>
                  <option value="BOTH">BOTH</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  Card Fee (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cardFeePercent}
                  onChange={(e) => setCardFeePercent(e.target.value)}
                  disabled={cardFeeType === 'FIXED'}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg disabled:bg-neutral-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  Fixed Fee (PKR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={cardFeeFixed}
                  onChange={(e) => setCardFeeFixed(e.target.value)}
                  disabled={cardFeeType === 'PERCENTAGE'}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg disabled:bg-neutral-100"
                />
              </div>
            </div>

            <div className="text-[11px] text-[#6d7175] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                Webhook URL: <code className="font-mono">/api/webhooks/creem</code>
              </span>
            </div>
          </div>

          {/* Bank Transfer Details */}
          <div className="rounded-xl border border-[#e1e3e5] p-4 bg-[#fbfbfb] space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-emerald-600" />
                <h4 className="text-xs font-bold text-[#202223]">
                  Bank Transfer Receiving Account
                </h4>
              </div>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={bankTransferEnabled}
                  onChange={(e) => setBankTransferEnabled(e.target.checked)}
                  className="rounded border-neutral-300"
                />
                <span className="font-semibold text-[#202223]">Enabled</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. Meezan Bank / HBL"
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  Account Title
                </label>
                <input
                  type="text"
                  value={bankAccountTitle}
                  onChange={(e) => setBankAccountTitle(e.target.value)}
                  placeholder="Emartilify Pvt Ltd"
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="0123-45678901-01"
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                  IBAN
                </label>
                <input
                  type="text"
                  value={bankIban}
                  onChange={(e) => setBankIban(e.target.value)}
                  placeholder="PK36MEZN0001234567890101"
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                Branch / Routing Code (Optional)
              </label>
              <input
                type="text"
                value={bankBranchOrRouting}
                onChange={(e) => setBankBranchOrRouting(e.target.value)}
                placeholder="Branch name or SWIFT/routing code"
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                Payment Instructions for Merchants
              </label>
              <textarea
                rows={2}
                value={bankInstructions}
                onChange={(e) => setBankInstructions(e.target.value)}
                placeholder="Include invoice number in transfer remarks and upload screenshot receipt."
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <AdminButton
            type="submit"
            variant="primary"
            loading={saving}
            icon={<Check className="w-3.5 h-3.5" />}
          >
            Save Payment Settings
          </AdminButton>
        </div>
      </form>
    </AdminCard>
  );
}
