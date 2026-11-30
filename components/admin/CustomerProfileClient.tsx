'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminModal,
  AdminInput,
  AdminTextarea,
  AdminSelect,
  AdminFormField,
  AdminEmptyState,
} from '@/components/admin/ui';
import StatusBadge from '@/components/admin/StatusBadge';
import { formatPrice, formatDate } from '@/lib/utilities';
import {
  Users,
  ShoppingBag,
  Mail,
  Phone,
  MapPin,
  Tag,
  Plus,
  Trash2,
  Edit,
  Clock,
  ShieldAlert,
  Check,
  X,
  FileText,
  Download,
  AlertCircle,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { CustomerAddressInput } from '@/types/customer';

interface CustomerProfileClientProps {
  customer: any;
  availableTags?: string[];
}

export default function CustomerProfileClient({
  customer: initialCustomer,
  availableTags = [],
}: CustomerProfileClientProps) {
  const router = useRouter();
  const [customer, setCustomer] = useState(initialCustomer);

  // Note states
  const [noteBody, setNoteBody] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);

  // Address modal states
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddressInput | null>(null);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  // Tag addition state
  const [newTagInput, setNewTagInput] = useState('');
  const [isSavingTag, setIsSavingTag] = useState(false);

  // Order filter state
  const [orderFilter, setOrderFilter] = useState<'ALL' | 'PAID' | 'REFUNDED' | 'CANCELLED'>('ALL');

  // GDPR anonymize modal
  const [showAnonymizeModal, setShowAnonymizeModal] = useState(false);
  const [isAnonymizing, setIsAnonymizing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fullName = `${customer.firstName} ${customer.lastName}`.trim() || 'Customer Profile';
  const initials = `${customer.firstName?.[0] || ''}${customer.lastName?.[0] || ''}`.toUpperCase() || 'C';

  const stats = customer.computedStats || {
    ordersCount: customer.ordersCount,
    totalSpent: customer.totalSpent,
    averageOrderValue: customer.averageOrderValue || 0,
    firstOrderDate: customer.firstOrderDate,
    lastOrderDate: customer.lastOrderDate,
  };

  const defaultShipping =
    customer.addresses?.find((a: any) => a.isDefaultShipping) || customer.addresses?.[0];
  const defaultBilling =
    customer.addresses?.find((a: any) => a.isDefaultBilling) || defaultShipping;

  // Filtered orders
  const filteredOrders = customer.orders?.filter((o: any) => {
    if (orderFilter === 'ALL') return true;
    if (orderFilter === 'PAID') return o.financialStatus === 'PAID';
    if (orderFilter === 'REFUNDED') return o.financialStatus === 'REFUNDED' || o.financialStatus === 'PARTIALLY_REFUNDED';
    if (orderFilter === 'CANCELLED') return o.status === 'CANCELLED';
    return true;
  }) || [];

  // Add Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;

    setIsAddingNote(true);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: noteBody }),
      });

      if (!res.ok) throw new Error('Failed to add note');
      const data = await res.json();

      setCustomer({
        ...customer,
        customerNotes: [data.note, ...(customer.customerNotes || [])],
      });
      setNoteBody('');
      setToastMessage('Note added');
    } catch (err: any) {
      alert(err.message || 'Error adding note');
    } finally {
      setIsAddingNote(false);
    }
  };

  // Delete Note
  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return;

    try {
      const res = await fetch(`/api/admin/customers/${customer.id}/notes?noteId=${noteId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete note');

      setCustomer({
        ...customer,
        customerNotes: customer.customerNotes.filter((n: any) => n.id !== noteId),
      });
      setToastMessage('Note removed');
    } catch (err: any) {
      alert(err.message || 'Error deleting note');
    }
  };

  // Save Address (Create or Update)
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddress) return;

    setIsSavingAddress(true);
    try {
      const isNew = !editingAddress.id;
      const url = `/api/admin/customers/${customer.id}/addresses`;
      const method = isNew ? 'POST' : 'PUT';
      const body = isNew
        ? editingAddress
        : { addressId: editingAddress.id, ...editingAddress };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error('Failed to save address');
      const data = await res.json();

      let updatedAddresses: any[];
      if (isNew) {
        updatedAddresses = [...(customer.addresses || []), data.address];
      } else {
        updatedAddresses = customer.addresses.map((a: any) =>
          a.id === data.address.id ? data.address : a
        );
      }

      setCustomer({ ...customer, addresses: updatedAddresses });
      setShowAddressModal(false);
      setEditingAddress(null);
      setToastMessage('Address saved');
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error saving address');
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Set Default Address
  const handleSetDefaultAddress = async (addressId: string, type: 'shipping' | 'billing') => {
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}/addresses`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addressId, action: 'setDefault', type }),
      });

      if (!res.ok) throw new Error('Failed to set default address');
      const data = await res.json();

      const updated = customer.addresses.map((a: any) => {
        if (type === 'shipping') {
          return { ...a, isDefaultShipping: a.id === addressId };
        } else {
          return { ...a, isDefaultBilling: a.id === addressId };
        }
      });

      setCustomer({ ...customer, addresses: updated });
      setToastMessage(`Default ${type} address updated`);
    } catch (err: any) {
      alert(err.message || 'Error setting default');
    }
  };

  // Delete Address
  const handleDeleteAddress = async (addressId: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return;

    try {
      const res = await fetch(
        `/api/admin/customers/${customer.id}/addresses?addressId=${addressId}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to delete address');

      setCustomer({
        ...customer,
        addresses: customer.addresses.filter((a: any) => a.id !== addressId),
      });
      setToastMessage('Address deleted');
    } catch (err: any) {
      alert(err.message || 'Error deleting address');
    }
  };

  // Add / Remove Tag
  const handleAddTag = async () => {
    const t = newTagInput.trim();
    if (!t) return;

    const currentTags = (customer.tags || '')
      .split(',')
      .map((item: string) => item.trim())
      .filter(Boolean);

    if (currentTags.some((item: string) => item.toLowerCase() === t.toLowerCase())) {
      setNewTagInput('');
      return;
    }

    const updatedTags = [...currentTags, t].join(', ');
    setIsSavingTag(true);

    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: updatedTags }),
      });
      if (!res.ok) throw new Error('Failed to add tag');

      setCustomer({ ...customer, tags: updatedTags });
      setNewTagInput('');
      setToastMessage(`Tag "${t}" added`);
    } catch (err: any) {
      alert(err.message || 'Error adding tag');
    } finally {
      setIsSavingTag(false);
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    const currentTags = (customer.tags || '')
      .split(',')
      .map((t: string) => t.trim())
      .filter(Boolean);

    const filtered = currentTags.filter((t: string) => t !== tagToRemove);
    const updatedTags = filtered.join(', ') || null;

    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tags: updatedTags }),
      });
      if (!res.ok) throw new Error('Failed to remove tag');

      setCustomer({ ...customer, tags: updatedTags });
      setToastMessage(`Tag "${tagToRemove}" removed`);
    } catch (err: any) {
      alert(err.message || 'Error removing tag');
    }
  };

  // Anonymize Customer (GDPR)
  const handleAnonymize = async () => {
    setIsAnonymizing(true);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}/anonymize`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to anonymize');
      const data = await res.json();

      setShowAnonymizeModal(false);
      setToastMessage(data.message || 'Customer anonymized');
      router.refresh();
      window.location.reload();
    } catch (err: any) {
      alert(err.message || 'Anonymization failed');
      setIsAnonymizing(false);
    }
  };

  // Delete Customer
  const handleDeleteCustomer = async () => {
    if (
      !confirm(
        'Are you sure you want to delete this customer? If the customer has placed orders, personal data will be anonymized to maintain financial and tax records.'
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      const data = await res.json();

      alert(data.message || 'Customer deleted');
      router.push('/admin/customers');
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error deleting customer');
    }
  };

  // Export Customer Data (JSON)
  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(customer, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `customer_${customer.id}_data.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 pb-20">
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
          { label: fullName },
        ]}
        title={
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#f1f2f4] text-neutral-800 border border-[#e1e3e5] flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <span>{fullName}</span>
          </div>
        }
        badge={
          <AdminBadge
            tone={
              customer.state === 'ENABLED'
                ? 'success'
                : customer.state === 'DISABLED'
                ? 'critical'
                : 'attention'
            }
          >
            {customer.state || 'ENABLED'}
          </AdminBadge>
        }
        subtitle={
          <span>
            Customer since {formatDate(customer.createdAt)} •{' '}
            {stats.ordersCount} {stats.ordersCount === 1 ? 'order' : 'orders'} total
            {customer.anonymizedAt && (
              <span className="text-amber-700 ml-2 font-semibold">
                • (GDPR Anonymized Profile)
              </span>
            )}
          </span>
        }
        primaryAction={
          <AdminButton
            variant="primary"
            icon={<Edit className="w-4 h-4" />}
            onClick={() => {
              setEditingAddress({
                firstName: customer.firstName,
                lastName: customer.lastName,
                company: '',
                address1: '',
                address2: '',
                city: '',
                state: '',
                postalCode: '',
                country: 'United States',
                phone: customer.phone || '',
                isDefaultShipping: true,
                isDefaultBilling: true,
              });
              setShowAddressModal(true);
            }}
          >
            Add address
          </AdminButton>
        }
        secondaryActions={
          <div className="flex items-center gap-2">
            <AdminButton
              variant="secondary"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportJson}
            >
              Export data
            </AdminButton>
            <AdminButton
              variant="destructive"
              icon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={handleDeleteCustomer}
            >
              Delete
            </AdminButton>
          </div>
        }
      />

      {/* Two-Column Shopify Profile Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Left Column (2 spans): Stats, Order History, Timeline, Notes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Lifetime Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 border border-[#e1e3e5] rounded-xl shadow-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                Total Spent
              </p>
              <p className="text-xl font-bold text-[#202223] mt-1">
                {formatPrice(stats.totalSpent)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                Orders Placed
              </p>
              <p className="text-xl font-bold text-[#202223] mt-1">{stats.ordersCount}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                Average Order
              </p>
              <p className="text-xl font-bold text-[#202223] mt-1">
                {formatPrice(stats.averageOrderValue)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#6d7175]">
                Last Order Date
              </p>
              <p className="text-xs font-semibold text-[#202223] mt-2">
                {stats.lastOrderDate ? formatDate(stats.lastOrderDate) : 'No orders yet'}
              </p>
            </div>
          </div>

          {/* Card 2: Order History */}
          <AdminCard
            title={
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#6d7175]" />
                  <span>Orders ({customer.orders?.length || 0})</span>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1 text-xs">
                  {(['ALL', 'PAID', 'REFUNDED', 'CANCELLED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setOrderFilter(tab)}
                      className={`px-2 py-0.5 rounded font-medium transition-colors ${
                        orderFilter === tab
                          ? 'bg-neutral-900 text-white'
                          : 'text-[#6d7175] hover:bg-[#f6f6f7]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
            }
            padding="none"
          >
            {filteredOrders.length === 0 ? (
              <AdminEmptyState
                title="No orders found"
                description={
                  orderFilter === 'ALL'
                    ? 'This customer has not placed any orders yet.'
                    : `No orders matching filter "${orderFilter}".`
                }
                icon={<ShoppingBag className="w-7 h-7 text-[#8c9196]" />}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                    <tr>
                      <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Order</th>
                      <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Date</th>
                      <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Payment</th>
                      <th className="py-3 px-4 uppercase tracking-wider text-[11px]">
                        Fulfillment
                      </th>
                      <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Items</th>
                      <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e1e3e5]">
                    {filteredOrders.map((order: any) => (
                      <tr key={order.id} className="hover:bg-[#f6f6f7]/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-[#202223]">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="hover:underline text-emerald-800 flex items-center gap-1"
                          >
                            <span>{order.orderNumber}</span>
                            <ExternalLink className="w-3 h-3 text-neutral-400" />
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-[#6d7175]">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={order.financialStatus} type="financial" />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={order.fulfillmentStatus} type="fulfillment" />
                        </td>
                        <td className="py-3.5 px-4 text-[#6d7175]">
                          {order.items?.length || 0} item(s)
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-[#202223]">
                          {formatPrice(order.totalPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminCard>

          {/* Card 3: Activity Timeline */}
          <AdminCard
            title={
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#6d7175]" />
                <span>Timeline & Activity</span>
              </div>
            }
          >
            {(!customer.activities || customer.activities.length === 0) ? (
              <p className="text-xs text-[#6d7175]">No activity logged yet.</p>
            ) : (
              <div className="space-y-4 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#e1e3e5]">
                {customer.activities.map((act: any) => (
                  <div key={act.id} className="flex items-start gap-3 relative text-xs">
                    <div className="w-7 h-7 rounded-full bg-white border-2 border-neutral-800 flex items-center justify-center shrink-0 z-10">
                      <div className="w-2 h-2 rounded-full bg-neutral-800" />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#202223]">{act.action}</span>
                        <span className="text-[10px] text-[#8c9196]">
                          {new Date(act.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {act.description && (
                        <p className="text-[#6d7175] text-[11px] mt-0.5">{act.description}</p>
                      )}
                      <p className="text-[10px] text-neutral-400 mt-0.5">By {act.actorName}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>

          {/* Card 4: Customer Notes */}
          <AdminCard
            title={
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#6d7175]" />
                <span>Customer Notes</span>
              </div>
            }
            subtitle="Private notes created by store administrators."
          >
            <div className="space-y-4">
              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="space-y-2">
                <AdminTextarea
                  rows={2}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Leave an internal note about this customer..."
                />
                <div className="flex justify-end">
                  <AdminButton
                    type="submit"
                    size="sm"
                    variant="secondary"
                    disabled={!noteBody.trim() || isAddingNote}
                  >
                    {isAddingNote ? 'Saving note...' : 'Add note'}
                  </AdminButton>
                </div>
              </form>

              {/* Notes List */}
              {customer.customerNotes?.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[#e1e3e5]">
                  {customer.customerNotes.map((note: any) => (
                    <div
                      key={note.id}
                      className="p-3 bg-[#fcfcfc] border border-[#e1e3e5] rounded-lg text-xs space-y-1 relative group"
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#8c9196]">
                        <span>{note.authorName} • {new Date(note.createdAt).toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete note"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[#202223] whitespace-pre-wrap">{note.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AdminCard>
        </div>

        {/* Right Sidebar (1 span): Contact, Addresses, Tags, Marketing */}
        <div className="space-y-6">
          {/* Card: Customer Information */}
          <AdminCard title="Customer details">
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#6d7175] block text-[11px]">Email</span>
                <a
                  href={`mailto:${customer.email}`}
                  className="font-semibold text-emerald-800 hover:underline block truncate"
                >
                  {customer.email}
                </a>
              </div>

              <div>
                <span className="text-[#6d7175] block text-[11px]">Phone</span>
                <span className="font-semibold text-[#202223]">
                  {customer.phone || 'No phone provided'}
                </span>
              </div>

              <div className="pt-2 border-t border-[#e1e3e5]">
                <span className="text-[#6d7175] block text-[11px]">Marketing Consent</span>
                <div className="flex flex-col gap-1 mt-1">
                  <div className="flex items-center justify-between">
                    <span>Email:</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                        customer.emailMarketingConsent === 'SUBSCRIBED'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {customer.emailMarketingConsent}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>SMS:</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                        customer.smsMarketingConsent === 'SUBSCRIBED'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {customer.smsMarketingConsent}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#e1e3e5]">
                <span className="text-[#6d7175] block text-[11px]">Tax Exempt</span>
                <span className="font-semibold text-[#202223]">
                  {customer.taxExempt ? 'Yes' : 'No'}
                  {customer.taxExemptions && ` (${customer.taxExemptions})`}
                </span>
              </div>
            </div>
          </AdminCard>

          {/* Card: Default Address */}
          <AdminCard
            title="Default address"
            actions={
              <AdminButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  setEditingAddress(defaultShipping || {
                    firstName: customer.firstName,
                    lastName: customer.lastName,
                    company: '',
                    address1: '',
                    address2: '',
                    city: '',
                    state: '',
                    postalCode: '',
                    country: 'United States',
                    phone: customer.phone || '',
                    isDefaultShipping: true,
                    isDefaultBilling: true,
                  });
                  setShowAddressModal(true);
                }}
              >
                {defaultShipping ? 'Edit' : 'Add'}
              </AdminButton>
            }
          >
            {defaultShipping ? (
              <div className="text-xs text-[#202223] space-y-1">
                <p className="font-bold">
                  {defaultShipping.firstName} {defaultShipping.lastName}
                </p>
                {defaultShipping.company && <p className="text-[#6d7175]">{defaultShipping.company}</p>}
                <p>{defaultShipping.address1}</p>
                {defaultShipping.address2 && <p>{defaultShipping.address2}</p>}
                <p>
                  {defaultShipping.city}, {defaultShipping.state} {defaultShipping.postalCode}
                </p>
                <p>{defaultShipping.country}</p>
                {defaultShipping.phone && <p className="text-[#6d7175]">{defaultShipping.phone}</p>}
              </div>
            ) : (
              <p className="text-xs text-[#6d7175]">No default address configured.</p>
            )}
          </AdminCard>

          {/* Card: Saved Addresses List */}
          {customer.addresses?.length > 1 && (
            <AdminCard title={`All addresses (${customer.addresses.length})`}>
              <div className="space-y-3">
                {customer.addresses.map((addr: any) => (
                  <div
                    key={addr.id}
                    className="p-3 bg-[#fcfcfc] border border-[#e1e3e5] rounded-lg text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">
                        {addr.address1}, {addr.city}
                      </span>
                      {addr.isDefaultShipping ? (
                        <span className="text-[10px] text-emerald-800 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">
                          Default
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetDefaultAddress(addr.id, 'shipping')}
                          className="text-[10px] text-neutral-600 hover:underline"
                        >
                          Set default
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#6d7175]">
                      {addr.firstName} {addr.lastName} • {addr.state}, {addr.country}
                    </p>
                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#f0f0f0]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddress(addr);
                          setShowAddressModal(true);
                        }}
                        className="text-[11px] text-neutral-700 hover:text-neutral-900"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-[11px] text-red-600 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </AdminCard>
          )}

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
                <AdminButton
                  size="sm"
                  variant="secondary"
                  onClick={handleAddTag}
                  disabled={isSavingTag}
                >
                  Add
                </AdminButton>
              </div>

              {customer.tags ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {customer.tags
                    .split(',')
                    .map((t: string) => t.trim())
                    .filter(Boolean)
                    .map((t: string) => (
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
              ) : (
                <p className="text-xs text-[#6d7175]">No tags added to this customer.</p>
              )}
            </div>
          </AdminCard>

          {/* Card: Privacy & GDPR */}
          <AdminCard title="Privacy & data compliance">
            <div className="space-y-2 text-xs">
              <p className="text-[#6d7175]">
                Export or anonymize this customer profile under GDPR / CCPA right-to-be-forgotten requests.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="w-full text-left py-2 px-3 border border-[#e1e3e5] rounded-lg hover:bg-[#f6f6f7] font-semibold text-[#202223] flex items-center justify-between"
                >
                  <span>Export customer personal data</span>
                  <Download className="w-3.5 h-3.5 text-neutral-500" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowAnonymizeModal(true)}
                  className="w-full text-left py-2 px-3 border border-red-200 bg-red-50/50 hover:bg-red-50 rounded-lg font-semibold text-red-700 flex items-center justify-between"
                >
                  <span>Anonymize customer (GDPR Request)</span>
                  <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                </button>
              </div>
            </div>
          </AdminCard>
        </div>
      </div>

      {/* Address Edit / Add Modal */}
      {showAddressModal && editingAddress && (
        <AdminModal
          isOpen={showAddressModal}
          onClose={() => setShowAddressModal(false)}
          title={editingAddress.id ? 'Edit address' : 'Add new address'}
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setShowAddressModal(false)}>
                Cancel
              </AdminButton>
              <AdminButton
                variant="primary"
                onClick={handleSaveAddress}
                disabled={isSavingAddress}
              >
                {isSavingAddress ? 'Saving...' : 'Save address'}
              </AdminButton>
            </div>
          }
        >
          <form onSubmit={handleSaveAddress} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <AdminFormField label="First name" required>
                <AdminInput
                  value={editingAddress.firstName}
                  onChange={(e) =>
                    setEditingAddress({ ...editingAddress, firstName: e.target.value })
                  }
                  required
                />
              </AdminFormField>
              <AdminFormField label="Last name" required>
                <AdminInput
                  value={editingAddress.lastName}
                  onChange={(e) =>
                    setEditingAddress({ ...editingAddress, lastName: e.target.value })
                  }
                  required
                />
              </AdminFormField>
            </div>

            <AdminFormField label="Company" optional>
              <AdminInput
                value={editingAddress.company || ''}
                onChange={(e) =>
                  setEditingAddress({ ...editingAddress, company: e.target.value })
                }
              />
            </AdminFormField>

            <AdminFormField label="Address line 1" required>
              <AdminInput
                value={editingAddress.address1}
                onChange={(e) =>
                  setEditingAddress({ ...editingAddress, address1: e.target.value })
                }
                required
              />
            </AdminFormField>

            <AdminFormField label="Address line 2" optional>
              <AdminInput
                value={editingAddress.address2 || ''}
                onChange={(e) =>
                  setEditingAddress({ ...editingAddress, address2: e.target.value })
                }
              />
            </AdminFormField>

            <div className="grid grid-cols-3 gap-2">
              <AdminFormField label="City" required>
                <AdminInput
                  value={editingAddress.city}
                  onChange={(e) =>
                    setEditingAddress({ ...editingAddress, city: e.target.value })
                  }
                  required
                />
              </AdminFormField>
              <AdminFormField label="State" required>
                <AdminInput
                  value={editingAddress.state}
                  onChange={(e) =>
                    setEditingAddress({ ...editingAddress, state: e.target.value })
                  }
                  required
                />
              </AdminFormField>
              <AdminFormField label="ZIP / Postal" required>
                <AdminInput
                  value={editingAddress.postalCode}
                  onChange={(e) =>
                    setEditingAddress({ ...editingAddress, postalCode: e.target.value })
                  }
                  required
                />
              </AdminFormField>
            </div>

            <AdminFormField label="Country" required>
              <AdminInput
                value={editingAddress.country || 'United States'}
                onChange={(e) =>
                  setEditingAddress({ ...editingAddress, country: e.target.value })
                }
                required
              />
            </AdminFormField>

            <AdminFormField label="Phone" optional>
              <AdminInput
                value={editingAddress.phone || ''}
                onChange={(e) =>
                  setEditingAddress({ ...editingAddress, phone: e.target.value })
                }
              />
            </AdminFormField>

            <div className="pt-2 border-t border-[#e1e3e5] space-y-2">
              <label className="flex items-center gap-2 cursor-pointer font-medium text-[#202223]">
                <input
                  type="checkbox"
                  checked={editingAddress.isDefaultShipping}
                  onChange={(e) =>
                    setEditingAddress({
                      ...editingAddress,
                      isDefaultShipping: e.target.checked,
                    })
                  }
                  className="w-3.5 h-3.5 rounded text-neutral-900"
                />
                <span>Set as default shipping address</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-medium text-[#202223]">
                <input
                  type="checkbox"
                  checked={editingAddress.isDefaultBilling}
                  onChange={(e) =>
                    setEditingAddress({
                      ...editingAddress,
                      isDefaultBilling: e.target.checked,
                    })
                  }
                  className="w-3.5 h-3.5 rounded text-neutral-900"
                />
                <span>Set as default billing address</span>
              </label>
            </div>
          </form>
        </AdminModal>
      )}

      {/* GDPR Anonymize Modal */}
      {showAnonymizeModal && (
        <AdminModal
          isOpen={showAnonymizeModal}
          onClose={() => setShowAnonymizeModal(false)}
          title="Anonymize customer personal data"
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setShowAnonymizeModal(false)}>
                Cancel
              </AdminButton>
              <AdminButton
                variant="destructive"
                onClick={handleAnonymize}
                disabled={isAnonymizing}
              >
                {isAnonymizing ? 'Anonymizing...' : 'Yes, anonymize profile'}
              </AdminButton>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <p className="text-red-700 font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              This action cannot be undone.
            </p>
            <p className="text-[#6d7175]">
              In accordance with GDPR / CCPA right-to-be-forgotten compliance, all identifying
              information (first name, last name, email, phone, addresses, and internal notes) will
              be wiped.
            </p>
            <p className="text-[#6d7175]">
              Order transactions, payment receipts, and tax records will remain preserved with an
              anonymized identifier to comply with legal and financial auditing regulations.
            </p>
          </div>
        </AdminModal>
      )}
    </div>
  );
}
