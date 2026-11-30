'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminFormField,
  AdminInput,
  AdminTextarea,
  AdminSelect,
  AdminSaveBar,
} from '@/components/admin/ui';
import {
  Save,
  ArrowLeft,
  Users,
  Mail,
  Phone,
  MapPin,
  Tag,
  Plus,
  Trash2,
  Check,
  X,
  FileText,
  ShieldCheck,
} from 'lucide-react';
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
  const isEditing = Boolean(initialCustomer);

  // Basic Information
  const [firstName, setFirstName] = useState(initialCustomer?.firstName || '');
  const [lastName, setLastName] = useState(initialCustomer?.lastName || '');
  const [email, setEmail] = useState(initialCustomer?.email || '');
  const [phone, setPhone] = useState(initialCustomer?.phone || '');

  // Status & Locale
  const [state, setState] = useState<'ENABLED' | 'DISABLED' | 'INVITED' | 'DECLINED'>(
    initialCustomer?.state || 'ENABLED'
  );
  const [locale, setLocale] = useState(initialCustomer?.locale || 'en');
  const [currency, setCurrency] = useState(initialCustomer?.currency || 'USD');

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

  // Notes
  const [notes, setNotes] = useState(initialCustomer?.notes || '');

  // Tags
  const [tags, setTags] = useState<string[]>(
    initialCustomer?.tags
      ? initialCustomer.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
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

  const buildSnapshot = () => ({
    firstName,
    lastName,
    email,
    phone,
    state,
    locale,
    currency,
    emailMarketingConsent,
    smsMarketingConsent,
    taxExempt,
    taxExemptions,
    notes,
    tags,
    addresses,
  });
  const [savedSnapshot] = useState(() => buildSnapshot());
  const isDirty = JSON.stringify(buildSnapshot()) !== JSON.stringify(savedSnapshot);

  const handleDiscard = () => {
    setFirstName(savedSnapshot.firstName);
    setLastName(savedSnapshot.lastName);
    setEmail(savedSnapshot.email);
    setPhone(savedSnapshot.phone);
    setState(savedSnapshot.state);
    setLocale(savedSnapshot.locale);
    setCurrency(savedSnapshot.currency);
    setEmailMarketingConsent(savedSnapshot.emailMarketingConsent);
    setSmsMarketingConsent(savedSnapshot.smsMarketingConsent);
    setTaxExempt(savedSnapshot.taxExempt);
    setTaxExemptions(savedSnapshot.taxExemptions);
    setNotes(savedSnapshot.notes);
    setTags(savedSnapshot.tags);
    setAddresses(savedSnapshot.addresses);
    setErrorMessage('');
  };
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Tag helpers
  const handleAddTag = (tagToAdd?: string) => {
    const t = (tagToAdd || newTagInput).trim();
    if (t && !tags.some((item) => item.toLowerCase() === t.toLowerCase())) {
      setTags([...tags, t]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Address helpers
  const handleAddAddress = () => {
    setAddresses([
      ...addresses,
      {
        firstName: firstName || '',
        lastName: lastName || '',
        company: '',
        address1: '',
        address2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        phone: phone || '',
        isDefaultShipping: addresses.length === 0,
        isDefaultBilling: addresses.length === 0,
      },
    ]);
  };

  const handleRemoveAddress = (index: number) => {
    if (addresses.length <= 1) {
      alert('A customer must have at least one address entry.');
      return;
    }
    const updated = addresses.filter((_, i) => i !== index);
    if (!updated.some((a) => a.isDefaultShipping) && updated[0]) {
      updated[0].isDefaultShipping = true;
    }
    setAddresses(updated);
  };

  const handleUpdateAddress = (
    index: number,
    field: keyof CustomerAddressInput,
    value: any
  ) => {
    const updated = [...addresses];
    if (field === 'isDefaultShipping' && value === true) {
      // Unset default shipping on others
      updated.forEach((a, i) => {
        a.isDefaultShipping = i === index;
      });
    } else if (field === 'isDefaultBilling' && value === true) {
      updated.forEach((a, i) => {
        a.isDefaultBilling = i === index;
      });
    } else {
      (updated[index] as any)[field] = value;
    }
    setAddresses(updated);
  };

  // Submit Handler
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!firstName.trim()) {
      setErrorMessage('First name is required');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('A valid email address is required');
      return;
    }

    setSaving(true);
    setErrorMessage('');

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
        const err = await res.json();
        throw new Error(err.error || 'Failed to save customer');
      }

      const result = await res.json();
      setToastMessage('Customer saved successfully');

      if (!isEditing && result.customer?.id) {
        router.push(`/admin/customers/${result.customer.id}`);
      } else {
        router.push(`/admin/customers/${initialCustomer.id}`);
        router.refresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-24">
      <AdminSaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={() => handleSubmit()}
        onDiscard={handleDiscard}
      />
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-neutral-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-neutral-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* Page Header */}
      <AdminPageHeader
        breadcrumbs={[
          { label: 'Customers', href: '/admin/customers' },
          {
            label: isEditing
              ? `${initialCustomer.firstName} ${initialCustomer.lastName}`
              : 'New Customer',
          },
        ]}
        title={
          isEditing
            ? `Edit ${initialCustomer.firstName} ${initialCustomer.lastName}`
            : 'New customer'
        }
        badge={
          isEditing ? (
            <AdminBadge tone="neutral" size="sm">
              {state}
            </AdminBadge>
          ) : undefined
        }
        secondaryActions={
          <AdminButton
            href={isEditing ? `/admin/customers/${initialCustomer.id}` : '/admin/customers'}
            variant="secondary"
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Cancel
          </AdminButton>
        }
      />

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Two-Column Form Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Core Customer Info & Addresses (2 spans) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Basic Information */}
          <AdminCard title="Customer overview">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminFormField label="First name" required>
                  <AdminInput
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. John"
                    required
                  />
                </AdminFormField>

                <AdminFormField label="Last name" required>
                  <AdminInput
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Appleseed"
                    required
                  />
                </AdminFormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AdminFormField label="Email address" required>
                  <AdminInput
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john@example.com"
                    prefixIcon={<Mail className="w-3.5 h-3.5" />}
                    required
                  />
                </AdminFormField>

                <AdminFormField label="Phone number" optional>
                  <AdminInput
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    prefixIcon={<Phone className="w-3.5 h-3.5" />}
                  />
                </AdminFormField>
              </div>
            </div>
          </AdminCard>

          {/* Card 2: Saved Addresses */}
          <AdminCard
            title="Address information"
            subtitle="The default shipping and billing address for orders."
            actions={
              <AdminButton
                size="sm"
                variant="secondary"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddAddress}
              >
                Add another address
              </AdminButton>
            }
          >
            <div className="space-y-6">
              {addresses.map((addr, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-[#fcfcfc] border border-[#e1e3e5] rounded-xl space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-[#e1e3e5] pb-2">
                    <span className="text-xs font-bold text-[#202223] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                      Address {idx + 1}{' '}
                      {addr.isDefaultShipping && (
                        <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Default Shipping
                        </span>
                      )}
                    </span>

                    {addresses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAddress(idx)}
                        className="text-xs text-red-600 hover:text-red-700 flex items-center gap-1 font-medium"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <AdminFormField label="First name">
                      <AdminInput
                        value={addr.firstName}
                        onChange={(e) => handleUpdateAddress(idx, 'firstName', e.target.value)}
                        placeholder="First name"
                      />
                    </AdminFormField>

                    <AdminFormField label="Last name">
                      <AdminInput
                        value={addr.lastName}
                        onChange={(e) => handleUpdateAddress(idx, 'lastName', e.target.value)}
                        placeholder="Last name"
                      />
                    </AdminFormField>
                  </div>

                  <AdminFormField label="Company" optional>
                    <AdminInput
                      value={addr.company || ''}
                      onChange={(e) => handleUpdateAddress(idx, 'company', e.target.value)}
                      placeholder="Company / Organization"
                    />
                  </AdminFormField>

                  <AdminFormField label="Address line 1">
                    <AdminInput
                      value={addr.address1}
                      onChange={(e) => handleUpdateAddress(idx, 'address1', e.target.value)}
                      placeholder="Street address, P.O. box, c/o"
                    />
                  </AdminFormField>

                  <AdminFormField label="Apartment, suite, unit (Address line 2)" optional>
                    <AdminInput
                      value={addr.address2 || ''}
                      onChange={(e) => handleUpdateAddress(idx, 'address2', e.target.value)}
                      placeholder="Apartment, suite, unit, building, floor, etc."
                    />
                  </AdminFormField>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <AdminFormField label="City">
                      <AdminInput
                        value={addr.city}
                        onChange={(e) => handleUpdateAddress(idx, 'city', e.target.value)}
                        placeholder="City"
                      />
                    </AdminFormField>

                    <AdminFormField label="State / Province">
                      <AdminInput
                        value={addr.state}
                        onChange={(e) => handleUpdateAddress(idx, 'state', e.target.value)}
                        placeholder="State"
                      />
                    </AdminFormField>

                    <AdminFormField label="Postal code">
                      <AdminInput
                        value={addr.postalCode}
                        onChange={(e) => handleUpdateAddress(idx, 'postalCode', e.target.value)}
                        placeholder="ZIP / Postal code"
                      />
                    </AdminFormField>
                  </div>

                  <AdminFormField label="Country / Region">
                    <AdminInput
                      value={addr.country || 'United States'}
                      onChange={(e) => handleUpdateAddress(idx, 'country', e.target.value)}
                      placeholder="Country"
                    />
                  </AdminFormField>

                  <div className="pt-2 border-t border-[#e1e3e5] flex flex-wrap items-center gap-4 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-[#202223]">
                      <input
                        type="checkbox"
                        checked={addr.isDefaultShipping}
                        onChange={(e) =>
                          handleUpdateAddress(idx, 'isDefaultShipping', e.target.checked)
                        }
                        className="w-3.5 h-3.5 rounded text-neutral-900 focus:ring-neutral-900"
                      />
                      <span>Set as default shipping address</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-medium text-[#202223]">
                      <input
                        type="checkbox"
                        checked={addr.isDefaultBilling}
                        onChange={(e) =>
                          handleUpdateAddress(idx, 'isDefaultBilling', e.target.checked)
                        }
                        className="w-3.5 h-3.5 rounded text-neutral-900 focus:ring-neutral-900"
                      />
                      <span>Set as default billing address</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          {/* Card 3: Notes */}
          <AdminCard
            title="Notes"
            subtitle="Add private notes about this customer. Only administrators will be able to see this."
          >
            <AdminTextarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. VIP client, prefers express delivery, requested gift packaging on past orders..."
            />
          </AdminCard>
        </div>

        {/* Right Column: Organization, Tags, Marketing, Tax (1 span) */}
        <div className="space-y-6">
          {/* Card: Account Status */}
          <AdminCard title="Account status">
            <div className="space-y-4">
              <AdminFormField label="Customer state">
                <AdminSelect
                  value={state}
                  onChange={(e) => setState(e.target.value as any)}
                >
                  <option value="ENABLED">Active / Enabled</option>
                  <option value="DISABLED">Disabled</option>
                  <option value="INVITED">Invited</option>
                  <option value="DECLINED">Declined</option>
                </AdminSelect>
              </AdminFormField>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#e1e3e5]">
                <AdminFormField label="Locale">
                  <AdminInput
                    value={locale}
                    onChange={(e) => setLocale(e.target.value)}
                    placeholder="en"
                  />
                </AdminFormField>
                <AdminFormField label="Currency">
                  <AdminInput
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    placeholder="USD"
                  />
                </AdminFormField>
              </div>
            </div>
          </AdminCard>

          {/* Card: Marketing Preferences */}
          <AdminCard title="Marketing consent">
            <div className="space-y-4">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailMarketingConsent === 'SUBSCRIBED'}
                  onChange={(e) =>
                    setEmailMarketingConsent(e.target.checked ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED')
                  }
                  className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900 mt-0.5"
                />
                <div>
                  <span className="text-xs font-semibold text-[#202223] block">
                    Email marketing
                  </span>
                  <span className="text-[11px] text-[#6d7175] block mt-0.5">
                    Customer agreed to receive marketing and promotional emails.
                  </span>
                </div>
              </label>

              <div className="pt-2 border-t border-[#e1e3e5]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={smsMarketingConsent === 'SUBSCRIBED'}
                    onChange={(e) =>
                      setSmsMarketingConsent(e.target.checked ? 'SUBSCRIBED' : 'NOT_SUBSCRIBED')
                    }
                    className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900 mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-semibold text-[#202223] block">
                      SMS marketing
                    </span>
                    <span className="text-[11px] text-[#6d7175] block mt-0.5">
                      Customer agreed to receive SMS text message marketing.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </AdminCard>

          {/* Card: Tags */}
          <AdminCard title="Tags">
            <div className="space-y-3">
              <div className="flex items-center gap-1.5">
                <AdminInput
                  placeholder="Add tag and press Enter"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="text-xs"
                />
                <AdminButton size="sm" variant="secondary" onClick={() => handleAddTag()}>
                  Add
                </AdminButton>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 bg-[#edeef0] text-[#202223] text-xs px-2.5 py-1 rounded-full font-medium"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="hover:text-red-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {availableTags.length > 0 && (
                <div className="pt-2 border-t border-[#e1e3e5] space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                    Existing tags
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {availableTags.slice(0, 10).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleAddTag(t)}
                        className="text-[11px] px-2 py-0.5 rounded border border-[#e1e3e5] bg-white hover:bg-[#f6f6f7] text-[#202223]"
                      >
                        +{t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </AdminCard>

          {/* Card: Tax Exemptions */}
          <AdminCard title="Tax exemptions">
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-xs text-[#202223]">
                <input
                  type="checkbox"
                  checked={taxExempt}
                  onChange={(e) => setTaxExempt(e.target.checked)}
                  className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                />
                <span>Customer is tax exempt</span>
              </label>

              {taxExempt && (
                <div className="pt-2">
                  <AdminFormField label="Exemption details" optional>
                    <AdminInput
                      value={taxExemptions}
                      onChange={(e) => setTaxExemptions(e.target.value)}
                      placeholder="e.g. Government, Reseller permit #12345"
                    />
                  </AdminFormField>
                </div>
              )}
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
