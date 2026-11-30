'use client';

import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  Trash2,
  Edit2,
  Check,
  Globe,
  DollarSign,
  AlertCircle,
  Building,
  Coins,
  ShieldCheck,
  X,
  FileText,
  Wallet,
  Landmark,
  Banknote,
  ChevronDown,
} from 'lucide-react';
import { formatPrice } from '@/lib/utilities';
import { AdminPortal } from './ui/AdminPortal';
import { AdminConfirmDialog } from './ui/AdminConfirmDialog';

export interface PaymentMethodConfigItem {
  id: string;
  name: string;
  type: string;
  provider: string;
  description?: string | null;
  instructions?: string | null;
  extraFee: number;
  minOrderAmount?: number | null;
  maxOrderAmount?: number | null;
  eligibleCountries?: string | null;
  credentialsJson?: string | null;
  settingsJson?: string | null;
  sortOrder: number;
  isActive: boolean;
}

interface PaymentMethodsManagerProps {
  initialMethods: PaymentMethodConfigItem[];
}

export default function PaymentMethodsManager({ initialMethods }: PaymentMethodsManagerProps) {
  const [methods, setMethods] = useState<PaymentMethodConfigItem[]>(initialMethods);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [type, setType] = useState('CARD');
  const [provider, setProvider] = useState('STRIPE');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [extraFee, setExtraFee] = useState('0');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [maxOrderAmount, setMaxOrderAmount] = useState('');
  const [eligibleCountries, setEligibleCountries] = useState('');
  const [credentialsJson, setCredentialsJson] = useState('');
  const [isActive, setIsActive] = useState(true);

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(''), 4000);
  };

  // Open Create Modal
  const openCreateModal = () => {
    setEditingMethodId(null);
    setName('');
    setType('CARD');
    setProvider('STRIPE');
    setDescription('');
    setInstructions('');
    setExtraFee('0');
    setMinOrderAmount('');
    setMaxOrderAmount('');
    setEligibleCountries('');
    setCredentialsJson('');
    setIsActive(true);
    setModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (method: PaymentMethodConfigItem) => {
    setEditingMethodId(method.id);
    setName(method.name);
    setType(method.type);
    setProvider(method.provider);
    setDescription(method.description || '');
    setInstructions(method.instructions || '');
    setExtraFee(method.extraFee?.toString() || '0');
    setMinOrderAmount(method.minOrderAmount ? method.minOrderAmount.toString() : '');
    setMaxOrderAmount(method.maxOrderAmount ? method.maxOrderAmount.toString() : '');
    setEligibleCountries(method.eligibleCountries || '');
    setCredentialsJson(method.credentialsJson || '');
    setIsActive(method.isActive);
    setModalOpen(true);
  };

  // Toggle Active directly
  const toggleMethodActive = async (method: PaymentMethodConfigItem) => {
    const updatedStatus = !method.isActive;
    // Optimistic UI update
    setMethods((prev) =>
      prev.map((m) => (m.id === method.id ? { ...m, isActive: updatedStatus } : m))
    );

    try {
      const res = await fetch(`/api/admin/payments/${method.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: updatedStatus }),
      });

      if (!res.ok) throw new Error('Failed to update status');
      showNotification(`${method.name} is now ${updatedStatus ? 'Enabled' : 'Disabled'}`);
    } catch (err: any) {
      // Revert on error
      setMethods((prev) =>
        prev.map((m) => (m.id === method.id ? { ...m, isActive: !updatedStatus } : m))
      );
      showError(err.message || 'Error updating status');
    }
  };

  // Save (Create or Update)
  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return showError('Method name is required');

    setLoading(true);
    try {
      const payload = {
        name,
        type,
        provider,
        description,
        instructions,
        extraFee: parseFloat(extraFee) || 0,
        minOrderAmount: minOrderAmount ? parseFloat(minOrderAmount) : null,
        maxOrderAmount: maxOrderAmount ? parseFloat(maxOrderAmount) : null,
        eligibleCountries: eligibleCountries.trim() || null,
        credentialsJson: credentialsJson.trim() || null,
        isActive,
      };

      if (editingMethodId) {
        const res = await fetch(`/api/admin/payments/${editingMethodId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error('Failed to update payment method');
        const data = await res.json();

        setMethods((prev) =>
          prev.map((m) => (m.id === editingMethodId ? data.method : m))
        );
        showNotification('Payment gateway updated!');
      } else {
        const res = await fetch('/api/admin/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error('Failed to create payment method');
        const data = await res.json();

        setMethods((prev) => [...prev, data.method]);
        showNotification('Payment method created successfully!');
      }

      setModalOpen(false);
    } catch (err: any) {
      showError(err.message || 'Error saving payment method');
    } finally {
      setLoading(false);
    }
  };

  // Delete Method
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    onConfirm: () => void;
  } | null>(null);

  const handleDeleteMethod = (id: string, methodName: string) => {
    setConfirmDialog({
      title: 'Delete Payment Method',
      message: `Are you sure you want to delete "${methodName}"? This action cannot be undone.`,
      confirmText: 'Delete Method',
      onConfirm: async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/admin/payments/${id}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Failed to delete payment method');
          setMethods((prev) => prev.filter((m) => m.id !== id));
          setConfirmDialog(null);
          showNotification(`"${methodName}" deleted.`);
        } catch (err: any) {
          setConfirmDialog(null);
          showError(err.message || 'Error deleting method');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const getMethodIcon = (type: string) => {
    switch (type) {
      case 'CARD':
        return <CreditCard className="w-4 h-4" />;
      case 'PAYPAL':
        return <Wallet className="w-4 h-4" />;
      case 'COD':
        return <Banknote className="w-4 h-4" />;
      case 'BANK_TRANSFER':
        return <Landmark className="w-4 h-4" />;
      default:
        return <ShieldCheck className="w-4 h-4" />;
    }
  };

  const onlineProviders = methods.filter((m) => m.type === 'CARD' || m.type === 'PAYPAL');
  const manualMethods = methods.filter((m) => m.type !== 'CARD' && m.type !== 'PAYPAL');

  const formatTypeLabel = (type: string) => {
    const map: Record<string, string> = {
      COD: 'Cash on Delivery',
      BANK_TRANSFER: 'Bank Transfer',
      CARD: 'Card Gateway',
      PAYPAL: 'PayPal',
      CUSTOM: 'Custom',
    };
    return map[type] || type.replace(/_/g, ' ');
  };

  const renderMethodRow = (method: PaymentMethodConfigItem) => {
    const metaParts: string[] = [];
    if (method.extraFee > 0) metaParts.push(`+${formatPrice(method.extraFee)} fee`);
    if (method.minOrderAmount !== null && method.minOrderAmount !== undefined) {
      metaParts.push(`Min ${formatPrice(method.minOrderAmount)}`);
    }
    if (method.maxOrderAmount !== null && method.maxOrderAmount !== undefined) {
      metaParts.push(`Max ${formatPrice(method.maxOrderAmount)}`);
    }
    metaParts.push(method.eligibleCountries ? method.eligibleCountries : 'All countries');
    if (method.instructions) metaParts.push('Instructions set');

    return (
      <div
        key={method.id}
        className="px-5 py-3.5 hover:bg-[#fafbfb] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        {/* Left: Compact Icon + Title + Single-Line Meta */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              method.isActive
                ? 'bg-[#f6f6f7] border-[#e1e3e5] text-[var(--brand-secondary,#0284c7)]'
                : 'bg-neutral-50 border-neutral-200 text-neutral-400'
            }`}
          >
            {getMethodIcon(method.type)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[13px] font-semibold text-[#202223] truncate">
                {method.name}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f2f4] text-[#4a4a4a]">
                {formatTypeLabel(method.type)}
              </span>
              {method.provider && method.provider !== method.type && (
                <span className="text-[11px] font-mono text-[#6d7175]">
                  {method.provider}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#6d7175] truncate mt-0.5">
              {metaParts.join(' · ')}
            </p>
          </div>
        </div>

        {/* Right: Toggle + Manage + Delete */}
        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={() => toggleMethodActive(method)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              method.isActive
                ? 'bg-[var(--brand-secondary,#0284c7)]'
                : 'bg-[#c9cccf]'
            }`}
            role="switch"
            aria-checked={method.isActive}
            title={method.isActive ? 'Disable payment method' : 'Enable payment method'}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                method.isActive ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => openEditModal(method)}
            className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
          >
            Manage
          </button>

          <button
            type="button"
            onClick={() => handleDeleteMethod(method.id, method.name)}
            className="p-2 text-[#8c9196] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
            title="Delete method"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  const activeCount = methods.filter((m) => m.isActive).length;

  return (
    <div className="w-full space-y-5">
      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6d7175]">
          <span className="font-semibold text-[#202223]">{methods.length}</span>{' '}
          {methods.length === 1 ? 'method' : 'methods'} ·{' '}
          <span className="font-semibold text-[#202223]">{activeCount}</span> active
        </p>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
        >
          Add Payment Method
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="px-4 py-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Payment Methods Cards */}
      {methods.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-xl border border-[#e1e3e5] shadow-2xs">
          <CreditCard className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
          <h3 className="text-sm font-semibold text-[#202223]">No payment methods yet</h3>
          <p className="text-xs text-[#6d7175] mt-1 mb-4">
            Add a payment method to accept card, cash, or bank payments at checkout.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
          >
            Add Payment Method
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Supported Payment Providers */}
          <div className="bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e1e3e5] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#202223]">Payment providers</h2>
                <p className="text-xs text-[#6d7175]">
                  Third-party gateways for cards, PayPal, and digital wallets.
                </p>
              </div>
              <span className="text-[11px] font-medium text-[#6d7175] shrink-0">
                {onlineProviders.filter((m) => m.isActive).length}/{onlineProviders.length} active
              </span>
            </div>

            {onlineProviders.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-[#6d7175]">
                No payment providers added.{' '}
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="font-semibold text-[var(--brand-secondary,#0284c7)] hover:underline cursor-pointer"
                >
                  Add provider
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#f1f2f4]">
                {onlineProviders.map(renderMethodRow)}
              </div>
            )}
          </div>

          {/* Manual Payment Methods */}
          <div className="bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#e1e3e5] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#202223]">Manual payment methods</h2>
                <p className="text-xs text-[#6d7175]">
                  Payments completed outside your online store, like Cash on Delivery or Bank Transfer.
                </p>
              </div>
              <span className="text-[11px] font-medium text-[#6d7175] shrink-0">
                {manualMethods.filter((m) => m.isActive).length}/{manualMethods.length} active
              </span>
            </div>

            {manualMethods.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-[#6d7175]">
                No manual payment methods added.{' '}
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="font-semibold text-[var(--brand-secondary,#0284c7)] hover:underline cursor-pointer"
                >
                  Add manual method
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#f1f2f4]">
                {manualMethods.map(renderMethodRow)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal for Add / Edit Payment Method */}
      {modalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-gray-100 flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 shrink-0">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  {editingMethodId ? 'Edit Payment Method' : 'Add Payment Method'}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Configure gateway options, limits, extra fees, and instructions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMethod} className="space-y-4 pt-4 overflow-y-auto flex-1 text-xs px-1">
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex gap-2.5 items-start font-medium animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="flex-1">{errorMessage}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Method Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Credit / Debit Card, Cash on Delivery"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Gateway Type *</label>
                  <div className="relative">
                    <select
                      value={type}
                      onChange={(e) => {
                        const t = e.target.value;
                        setType(t);
                        if (t === 'CARD') setProvider('STRIPE');
                        else if (t === 'PAYPAL') setProvider('PAYPAL');
                        else if (t === 'COD') setProvider('COD');
                        else if (t === 'BANK_TRANSFER') setProvider('BANK_TRANSFER');
                        else setProvider('CUSTOM');
                      }}
                      className="w-full appearance-none pl-3 pr-9 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] bg-white"
                    >
                      <option value="CARD">Credit / Debit Card (Stripe / Gateway)</option>
                      <option value="PAYPAL">PayPal Wallet / Express</option>
                      <option value="COD">Cash on Delivery (COD)</option>
                      <option value="BANK_TRANSFER">Direct Bank Wire Transfer</option>
                      <option value="MANUAL">Manual / Custom Gateway</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Customer Subtitle / Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Pay safely with Visa, Mastercard, or American Express"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Extra Handling Fee ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={extraFee}
                    onChange={(e) => setExtraFee(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">Added to order total (e.g. COD fee)</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Min Order ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                    placeholder="None"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">Eligibility threshold</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Max Order ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={maxOrderAmount}
                    onChange={(e) => setMaxOrderAmount(e.target.value)}
                    placeholder="None"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                  <p className="text-[10px] text-gray-400 mt-0.5">e.g. Max limit for COD</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Eligible Country Codes
                </label>
                <input
                  type="text"
                  value={eligibleCountries}
                  onChange={(e) => setEligibleCountries(e.target.value)}
                  placeholder="e.g. US, PK, CA (leave empty for Worldwide / All countries)"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)] uppercase"
                />
                <p className="text-[10px] text-gray-400 mt-0.5">
                  Comma-separated ISO country codes. If blank, this payment method is available to all countries.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Customer Instructions & Details (Shown at Checkout & Confirmation)
                </label>
                <textarea
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder={
                    type === 'BANK_TRANSFER'
                      ? 'Bank: JPMorgan Chase\nAccount Name: Aura Luxe LLC\nAccount #: 9876543210\nRouting: 021000021\nIBAN / Swift: CHASEUS33XXX\n\nPlease transfer funds within 24 hours citing your Order Number.'
                      : 'Please keep the exact cash amount ready upon delivery.'
                  }
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)] font-mono text-[11px]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-[var(--brand-secondary,#0284c7)] focus:ring-[var(--brand-secondary,#0284c7)] border-gray-300 accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                />
                <label htmlFor="isActiveCheck" className="text-xs text-gray-700 font-semibold cursor-pointer">
                  Enable this payment method on storefront checkout
                </label>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer shadow-xs transition-all"
                >
                  {loading ? 'Saving...' : editingMethodId ? 'Update Gateway' : 'Add Gateway'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </AdminPortal>
      )}

      <AdminConfirmDialog
        isOpen={!!confirmDialog}
        title={confirmDialog?.title || ''}
        message={confirmDialog?.message || ''}
        confirmText={confirmDialog?.confirmText || 'Delete'}
        loading={loading}
        onConfirm={() => confirmDialog?.onConfirm()}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
}
