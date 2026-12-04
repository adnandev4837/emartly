'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  X,
  AlertCircle,
  ChevronDown,
  Info,
} from 'lucide-react';
import { AdminPageHeader, AdminSaveBar, useAdminToast } from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { CustomerCreateInput, CustomerAddressInput } from '@/types/customer';

interface CustomerFormProps {
  initialCustomer?: any;
  availableTags?: string[];
}

export default function CustomerForm({
  initialCustomer,
  availableTags = [],
}: CustomerFormProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const { showToast } = useAdminToast();
  const isEditing = Boolean(initialCustomer);
  const formRef = useRef<HTMLFormElement>(null);

  // Basic Information
  const [firstName, setFirstName] = useState(initialCustomer?.firstName || '');
  const [lastName, setLastName] = useState(initialCustomer?.lastName || '');
  const [email, setEmail] = useState(initialCustomer?.email || '');
  const [phone, setPhone] = useState(initialCustomer?.phone || '');

  // Status & Locale
  const [state, setState] = useState<'ENABLED' | 'DISABLED'>(
    initialCustomer?.state === 'DISABLED' ? 'DISABLED' : 'ENABLED'
  );
  const [locale] = useState(initialCustomer?.locale || 'en');
  const [currency] = useState(initialCustomer?.currency || 'USD');

  // Marketing Consent
  const [emailMarketingConsent, setEmailMarketingConsent] = useState<
    'SUBSCRIBED' | 'NOT_SUBSCRIBED'
  >(initialCustomer?.emailMarketingConsent === 'SUBSCRIBED' ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED');
  const [smsMarketingConsent, setSmsMarketingConsent] = useState<
    'SUBSCRIBED' | 'NOT_SUBSCRIBED'
  >(initialCustomer?.smsMarketingConsent === 'SUBSCRIBED' ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED');

  // Tax Exempt
  const [taxExempt, setTaxExempt] = useState<boolean>(initialCustomer?.taxExempt ?? false);
  const [taxExemptions, setTaxExemptions] = useState<string>(
    initialCustomer?.taxExemptions || ''
  );

  // Notes & Tags
  const [notes, setNotes] = useState(initialCustomer?.notes || '');
  const [tags, setTags] = useState<string[]>(
    initialCustomer?.tags
      ? initialCustomer.tags
          .split(',')
          .map((t: string) => t.trim())
          .filter(Boolean)
      : []
  );
  const [newTagInput, setNewTagInput] = useState('');

  // Addresses
  const [addresses, setAddresses] = useState<CustomerAddressInput[]>(() => {
    if (initialCustomer?.addresses && initialCustomer.addresses.length > 0) {
      return initialCustomer.addresses.map((a: any) => ({
        id: a.id,
        firstName: a.firstName,
        lastName: a.lastName,
        company: a.company || '',
        address1: a.address1,
        address2: a.address2 || '',
        city: a.city,
        state: a.state,
        postalCode: a.postalCode,
        country: a.country || 'United States',
        phone: a.phone || '',
        isDefaultShipping: a.isDefaultShipping ?? false,
        isDefaultBilling: a.isDefaultBilling ?? false,
      }));
    }
    return [
      {
        firstName: initialCustomer?.firstName || '',
        lastName: initialCustomer?.lastName || '',
        company: '',
        address1: '',
        address2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        phone: '',
        isDefaultShipping: true,
        isDefaultBilling: true,
      },
    ];
  });

  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAddTag = (tagToAdd: string) => {
    const clean = tagToAdd.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags([...tags, clean]);
      setIsDirty(true);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
    setIsDirty(true);
  };

  const handleAddAddress = () => {
    setAddresses([
      ...addresses,
      {
        firstName,
        lastName,
        company: '',
        address1: '',
        address2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        phone: '',
        isDefaultShipping: addresses.length === 0,
        isDefaultBilling: addresses.length === 0,
      },
    ]);
    setIsDirty(true);
  };

  const handleUpdateAddress = (index: number, field: keyof CustomerAddressInput, val: any) => {
    const next = [...addresses];
    next[index] = { ...next[index], [field]: val };
    setAddresses(next);
    setIsDirty(true);
  };

  const handleRemoveAddress = (index: number) => {
    setAddresses(addresses.filter((_, i) => i !== index));
    setIsDirty(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setErrorMessage('First name, last name, and email are required.');
      return;
    }

    setSaving(true);

    const payload: CustomerCreateInput = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim() || null,
      state,
      locale,
      currency,
      tags,
      notes: notes.trim() || null,
      taxExempt,
      taxExemptions: taxExempt ? taxExemptions.trim() || null : null,
      emailMarketingConsent,
      emailConsentSource: 'ADMIN',
      smsMarketingConsent,
      addresses: addresses
        .filter((a) => a.address1.trim() && a.city.trim())
        .map((a) => ({
          ...a,
          firstName: a.firstName.trim() || firstName.trim(),
          lastName: a.lastName.trim() || lastName.trim(),
          address1: a.address1.trim(),
          city: a.city.trim(),
          state: a.state.trim(),
          postalCode: a.postalCode.trim(),
          country: a.country?.trim() || 'United States',
        })),
    };

    try {
      const url = isEditing
        ? `/api/admin/customers/${initialCustomer.id}`
        : '/api/admin/customers';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save customer');
      }

      showToast(isEditing ? 'Changes saved' : 'Customer created', 'success');
      router.push(buildAdminHref('/admin/customers'));
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving customer');
      showToast(err.message || 'Error saving customer', 'error');
    } finally {
      setSaving(false);
    }
  };

  const fullName = `${firstName} ${lastName}`.trim() || 'New customer';

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onInput={() => setIsDirty(true)}
      onChange={() => setIsDirty(true)}
      className="space-y-6 pb-20"
    >
      <AdminSaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={() => formRef.current?.requestSubmit()}
        onDiscard={() => window.location.reload()}
      />

      <AdminPageHeader
        title={isEditing ? 'Edit customer' : 'Add customer'}
        subtitle={
          isEditing
            ? 'Update customer profile, addresses, and marketing preferences.'
            : 'Create a new customer profile with contact details and address.'
        }
      />

      {errorMessage && (
        <div className="p-3.5 bg-red-50 text-red-700 rounded-xl text-xs border border-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: Customer Overview */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#202223]">Customer overview</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  First name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Jane"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Last name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Doe"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane@example.com"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Phone number (optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Addresses */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#202223]">Addresses</h2>
                <p className="text-xs text-[#6d7175] mt-0.5">
                  Primary shipping and billing address for this customer.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddAddress}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add address</span>
              </button>
            </div>

            <div className="space-y-4">
              {addresses.map((addr, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-[#e1e3e5] bg-[#fafafa] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#202223]">
                      {idx === 0 ? 'Default address' : `Address ${idx + 1}`}
                    </span>
                    {addresses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAddress(idx)}
                        className="p-1 text-[#8c9196] hover:text-red-600 rounded transition-colors cursor-pointer"
                        title="Remove address"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        Address
                      </label>
                      <input
                        type="text"
                        value={addr.address1}
                        onChange={(e) => handleUpdateAddress(idx, 'address1', e.target.value)}
                        placeholder="123 Main Street"
                        className="w-full px-3 py-2 bg-white border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        Apartment, suite, etc. (optional)
                      </label>
                      <input
                        type="text"
                        value={addr.address2 || ''}
                        onChange={(e) => handleUpdateAddress(idx, 'address2', e.target.value)}
                        placeholder="Apt 4B"
                        className="w-full px-3 py-2 bg-white border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={addr.city}
                        onChange={(e) => handleUpdateAddress(idx, 'city', e.target.value)}
                        placeholder="New York"
                        className="w-full px-3 py-2 bg-white border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        State / Province
                      </label>
                      <input
                        type="text"
                        value={addr.state}
                        onChange={(e) => handleUpdateAddress(idx, 'state', e.target.value)}
                        placeholder="NY"
                        className="w-full px-3 py-2 bg-white border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        Postal code
                      </label>
                      <input
                        type="text"
                        value={addr.postalCode}
                        onChange={(e) => handleUpdateAddress(idx, 'postalCode', e.target.value)}
                        placeholder="10001"
                        className="w-full px-3 py-2 bg-white border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        Country / Region
                      </label>
                      <input
                        type="text"
                        value={addr.country || 'United States'}
                        onChange={(e) => handleUpdateAddress(idx, 'country', e.target.value)}
                        placeholder="United States"
                        className="w-full px-3 py-2 bg-white border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Marketing & Tax */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#202223]">Marketing & tax</h2>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailMarketingConsent === 'SUBSCRIBED'}
                  onChange={(e) =>
                    setEmailMarketingConsent(e.target.checked ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED')
                  }
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Customer agreed to receive marketing emails</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsMarketingConsent === 'SUBSCRIBED'}
                  onChange={(e) =>
                    setSmsMarketingConsent(e.target.checked ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED')
                  }
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Customer agreed to receive SMS marketing text messages</span>
              </label>

              <div className="pt-2 border-t border-[#f1f2f4] space-y-2.5">
                <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taxExempt}
                    onChange={(e) => setTaxExempt(e.target.checked)}
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                  />
                  <span>Collect tax exempt</span>
                </label>

                {taxExempt && (
                  <div className="pl-6">
                    <input
                      type="text"
                      value={taxExemptions}
                      onChange={(e) => setTaxExemptions(e.target.value)}
                      placeholder="Tax exemption certificate or note"
                      className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card 4: Notes */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#202223]">Notes</h2>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Internal notes about this customer..."
              className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
            />
          </div>
        </div>

        {/* Right Sticky Column */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          {/* Status Card */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold text-[#202223]">Status</h2>
              <div className="relative group inline-flex items-center">
                <Info className="w-3.5 h-3.5 text-[#8c9196] hover:text-[#202223] cursor-help transition-colors" />
                <div className="absolute right-0 bottom-full mb-2 w-56 px-3 py-2 bg-[#1a1a1a] text-white text-[11px] leading-relaxed font-medium rounded-lg shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-white/10">
                  {state === 'ENABLED'
                    ? 'Customer account is active and can sign in.'
                    : 'Customer account is blocked from signing in.'}
                </div>
              </div>
            </div>

            <div className="relative w-full">
              <select
                value={state}
                onChange={(e) => setState(e.target.value as 'ENABLED' | 'DISABLED')}
                className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs font-medium text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
              >
                <option value="ENABLED">Active</option>
                <option value="DISABLED">Blocked</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Tags Card */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#202223]">Tags</h2>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag(newTagInput);
                  }
                }}
                placeholder="Add a tag..."
                className="flex-1 px-3 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
              />
              <button
                type="button"
                onClick={() => handleAddTag(newTagInput)}
                className="px-3 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] cursor-pointer"
              >
                Add
              </button>
            </div>

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f3f4f6] text-xs font-medium text-[#202223]"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="text-[#8c9196] hover:text-[#202223] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {availableTags.length > 0 && (
              <div className="pt-2 border-t border-[#f1f2f4] flex flex-wrap gap-1.5">
                {availableTags
                  .filter((t) => !tags.includes(t))
                  .slice(0, 6)
                  .map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleAddTag(t)}
                      className="text-[11px] px-2 py-0.5 rounded-md border border-[#e1e3e5] text-[#6d7175] hover:text-[#202223] hover:bg-[#f6f6f7] cursor-pointer"
                    >
                      + {t}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Summary Card */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <span className="text-xs font-semibold text-[#6d7175] uppercase tracking-wider block">
              Summary
            </span>
            <div>
              <p className="text-sm font-bold text-[#202223] truncate">{fullName}</p>
              <p className="text-xs text-[#6d7175] truncate mt-0.5">
                {email.trim() || 'No email entered'}
              </p>
            </div>
            <ul className="space-y-2 pt-3 border-t border-[#f1f2f4] text-xs">
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Email marketing</span>
                <span className="font-medium text-[#202223]">
                  {emailMarketingConsent === 'SUBSCRIBED' ? 'Subscribed' : 'Not subscribed'}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Tax status</span>
                <span className="font-medium text-[#202223]">
                  {taxExempt ? 'Tax exempt' : 'Collects tax'}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Addresses</span>
                <span className="font-medium text-[#202223]">
                  {addresses.filter((a) => a.address1.trim()).length}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </form>
  );
}
