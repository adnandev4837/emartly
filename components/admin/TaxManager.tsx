'use client';

import React, { useState } from 'react';
import { Percent, Plus, Pencil, Trash2, Globe, ChevronDown } from 'lucide-react';
import { COUNTRIES } from '@/lib/constants/countries';
import {
  AdminModal,
  AdminConfirmDialog,
  AdminInput,
  AdminFormField,
  useAdminToast,
} from './ui';

export interface TaxRegionItem {
  id: string;
  countryCode: string;
  countryName: string;
  regionCode?: string | null;
  taxName: string;
  taxRate: number; // decimal e.g. 0.08 = 8%
  isActive: boolean;
}

interface TaxManagerProps {
  initialRegions: TaxRegionItem[];
  defaultTaxRate?: number;
}

export default function TaxManager({
  initialRegions,
  defaultTaxRate = 0.08,
}: TaxManagerProps) {
  const { showToast } = useAdminToast();
  const [regions, setRegions] = useState<TaxRegionItem[]>(initialRegions);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<TaxRegionItem | null>(null);
  const [countryCode, setCountryCode] = useState('US');
  const [regionCode, setRegionCode] = useState('');
  const [taxName, setTaxName] = useState('Sales Tax');
  const [ratePercent, setRatePercent] = useState('8');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<TaxRegionItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingRegion(null);
    setCountryCode('US');
    setRegionCode('');
    setTaxName('Sales Tax');
    setRatePercent(String(Number((defaultTaxRate * 100).toFixed(2))));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (region: TaxRegionItem) => {
    setEditingRegion(region);
    setCountryCode(region.countryCode);
    setRegionCode(region.regionCode || '');
    setTaxName(region.taxName);
    setRatePercent(String(Number((region.taxRate * 100).toFixed(2))));
    setIsActive(region.isActive);
    setModalOpen(true);
  };

  const resolveCountryName = (code: string) => {
    if (code === '*') return 'Rest of World';
    return COUNTRIES.find((c) => c.code === code)?.name || code;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPercent = parseFloat(ratePercent);
    if (Number.isNaN(numericPercent) || numericPercent < 0 || numericPercent > 100) {
      showToast('Enter a valid tax percentage between 0 and 100', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(editingRegion ? { id: editingRegion.id } : {}),
        countryCode,
        countryName: resolveCountryName(countryCode),
        regionCode: regionCode.trim() || null,
        taxName: taxName.trim() || 'Sales Tax',
        taxRate: Number((numericPercent / 100).toFixed(4)),
        isActive,
      };

      const res = await fetch('/api/admin/tax-regions', {
        method: editingRegion ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save tax region');
      }

      if (editingRegion) {
        setRegions((prev) =>
          prev.map((r) => (r.id === editingRegion.id ? data.region : r))
        );
        showToast('Tax region updated', 'success');
      } else {
        setRegions((prev) =>
          [...prev, data.region].sort((a, b) => a.countryName.localeCompare(b.countryName))
        );
        showToast('Tax region added', 'success');
      }
      setModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Error saving tax region', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (region: TaxRegionItem) => {
    setTogglingId(region.id);
    try {
      const res = await fetch('/api/admin/tax-regions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: region.id, isActive: !region.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update status');
      setRegions((prev) => prev.map((r) => (r.id === region.id ? data.region : r)));
      showToast(
        data.region.isActive ? 'Tax region enabled' : 'Tax region disabled',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to update status', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/tax-regions?id=${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete tax region');
      setRegions((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Tax region deleted', 'delete');
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#f1f2f4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#202223]">Region-wise Tax Rates</h2>
            <p className="text-xs text-[#6d7175] mt-0.5">
              Applied automatically at checkout only when an active regional tax rule matches the customer&apos;s shipping country/state.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add tax region</span>
          </button>
        </div>

        {regions.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <Globe className="w-8 h-8 text-[#8c9196] mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-[#202223]">No regional tax rules yet</p>
            <p className="text-xs text-[#6d7175] mt-1 mb-4">
              Add country or state-specific tax rates (e.g. VAT, GST, Sales Tax) to apply at checkout.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-3.5 py-1.5 rounded-xl bg-[#f1f2f4] hover:bg-[#e4e5e7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Add tax region
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#f1f2f4] text-[11px] font-semibold text-[#6d7175] bg-[#fafbfb]">
                  <th className="py-2.5 pl-5 pr-3">Country / Region</th>
                  <th className="py-2.5 px-3">State / Province</th>
                  <th className="py-2.5 px-3">Tax Name</th>
                  <th className="py-2.5 px-3">Rate</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f2f4] text-xs">
                {regions.map((region) => (
                  <tr key={region.id} className="hover:bg-[#f6f6f7] transition-colors">
                    <td className="py-3 pl-5 pr-3 font-semibold text-[#202223]">
                      {region.countryName}{' '}
                      <span className="text-[11px] font-normal text-[#6d7175]">
                        ({region.countryCode})
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#4a4a4a]">
                      {region.regionCode || <span className="text-[#8c9196]">All states</span>}
                    </td>
                    <td className="py-3 px-3 text-[#202223]">{region.taxName}</td>
                    <td className="py-3 px-3 font-semibold text-[#202223] tabular-nums">
                      {(region.taxRate * 100).toFixed(2)}%
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={region.isActive}
                        disabled={togglingId === region.id}
                        onClick={() => handleToggleActive(region)}
                        className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <span
                          className="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors"
                          style={{
                            backgroundColor: region.isActive
                              ? 'var(--brand-primary, #1a1a1a)'
                              : '#d2d5d8',
                          }}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                              region.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </span>
                        <span className="text-xs font-medium text-[#202223]">
                          {region.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(region)}
                          title="Edit tax region"
                          className="p-1.5 rounded-lg text-[#6d7175] hover:text-[#202223] hover:bg-[#e4e5e7]/60 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(region)}
                          title="Delete tax region"
                          className="p-1.5 rounded-lg text-[#6d7175] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Tax Region Modal */}
      <AdminModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRegion ? 'Edit tax region' : 'Add tax region'}
        subtitle="Configure a regional tax rate applied at checkout."
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="tax-region-form"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingRegion ? 'Save changes' : 'Add region'}
            </button>
          </div>
        }
      >
        <form id="tax-region-form" onSubmit={handleSave} className="space-y-3.5">
          <AdminFormField label="Country / Region" required>
            <div className="relative">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-3 pr-9 py-2 text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
              >
                <option value="*">Rest of World (*)</option>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </AdminFormField>

          <AdminFormField
            label="State / Province code"
            optional
            helpText="Leave blank to apply to the entire country."
          >
            <AdminInput
              value={regionCode}
              onChange={(e) => setRegionCode(e.target.value)}
              placeholder="e.g. CA, NY, ON"
            />
          </AdminFormField>

          <div className="grid grid-cols-2 gap-3">
            <AdminFormField label="Tax name" required>
              <AdminInput
                value={taxName}
                onChange={(e) => setTaxName(e.target.value)}
                placeholder="e.g. VAT, GST, Sales Tax"
                required
              />
            </AdminFormField>

            <AdminFormField label="Rate (%)" required>
              <AdminInput
                type="number"
                step="0.01"
                min="0"
                max="100"
                suffixIcon={<Percent className="w-3.5 h-3.5" />}
                value={ratePercent}
                onChange={(e) => setRatePercent(e.target.value)}
                required
              />
            </AdminFormField>
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded accent-[#1a1a1a] cursor-pointer"
            />
            <span className="text-xs font-medium text-[#202223]">Active at checkout</span>
          </label>
        </form>
      </AdminModal>

      <AdminConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete tax region"
        message={`Remove the tax rule for "${deleteTarget?.countryName}${
          deleteTarget?.regionCode ? ` (${deleteTarget.regionCode})` : ''
        }"?`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
