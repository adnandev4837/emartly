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
  AdminSelect,
  AdminEmptyState,
} from '@/components/admin/ui';
import {
  Layers,
  Plus,
  Trash2,
  Edit,
  Users,
  Search,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { CustomerSegmentRule, CustomerSegmentCondition } from '@/types/customer';

interface CustomerSegmentsClientProps {
  initialSegments: any[];
}

export default function CustomerSegmentsClient({
  initialSegments,
}: CustomerSegmentsClientProps) {
  const router = useRouter();
  const [segments, setSegments] = useState<any[]>(initialSegments);
  const [searchTerm, setSearchTerm] = useState('');

  // Segment Builder Modal
  const [showBuilderModal, setShowBuilderModal] = useState(false);
  const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null);
  const [segmentName, setSegmentName] = useState('');
  const [segmentDescription, setSegmentDescription] = useState('');
  const [conjunction, setConjunction] = useState<'AND' | 'OR'>('AND');
  const [conditions, setConditions] = useState<CustomerSegmentCondition[]>([
    { field: 'orders_count', operator: 'greater_than', value: '0' },
  ]);

  const [saving, setSaving] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Open modal for create
  const handleOpenCreate = () => {
    setEditingSegmentId(null);
    setSegmentName('');
    setSegmentDescription('');
    setConjunction('AND');
    setConditions([{ field: 'orders_count', operator: 'greater_than', value: '0' }]);
    setPreviewCount(null);
    setShowBuilderModal(true);
  };

  // Open modal for edit
  const handleOpenEdit = (seg: any) => {
    setEditingSegmentId(seg.id);
    setSegmentName(seg.name);
    setSegmentDescription(seg.description || '');
    setConjunction(seg.rule?.conjunction || 'AND');
    setConditions(
      seg.rule?.conditions?.length > 0
        ? seg.rule.conditions
        : [{ field: 'orders_count', operator: 'greater_than', value: '0' }]
    );
    setPreviewCount(seg.matchingCount ?? null);
    setShowBuilderModal(true);
  };

  // Condition builders
  const handleAddCondition = () => {
    setConditions([
      ...conditions,
      { field: 'total_spent', operator: 'greater_than', value: '100' },
    ]);
  };

  const handleRemoveCondition = (index: number) => {
    if (conditions.length <= 1) {
      alert('A segment must contain at least one condition.');
      return;
    }
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const handleUpdateCondition = (
    index: number,
    field: keyof CustomerSegmentCondition,
    val: any
  ) => {
    const updated = [...conditions];
    (updated[index] as any)[field] = val;

    // Reset operators when field changes
    if (field === 'field') {
      if (val === 'last_order_days') updated[index].operator = 'in_last_days';
      else if (val === 'email_consent') updated[index].operator = 'equals';
      else if (val === 'country' || val === 'tag') updated[index].operator = 'contains';
      else updated[index].operator = 'greater_than';
    }

    setConditions(updated);
  };

  // Save Segment
  const handleSaveSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!segmentName.trim()) {
      alert('Segment name is required');
      return;
    }

    setSaving(true);
    const rule: CustomerSegmentRule = { conjunction, conditions };

    try {
      const isNew = !editingSegmentId;
      const url = isNew
        ? '/api/admin/customers/segments'
        : `/api/admin/customers/segments/${editingSegmentId}`;
      const method = isNew ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: segmentName.trim(),
          description: segmentDescription.trim(),
          rule,
        }),
      });

      if (!res.ok) throw new Error('Failed to save segment');
      const data = await res.json();

      setShowBuilderModal(false);
      setToastMessage(isNew ? 'Segment created' : 'Segment updated');
      router.refresh();
      window.location.reload();
    } catch (err: any) {
      alert(err.message || 'Error saving segment');
    } finally {
      setSaving(false);
    }
  };

  // Delete Segment
  const handleDeleteSegment = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete segment "${name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/customers/segments/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');

      setSegments(segments.filter((s) => s.id !== id));
      setToastMessage(`Segment "${name}" deleted`);
    } catch (err: any) {
      alert(err.message || 'Error deleting segment');
    }
  };

  // Filtered segments
  const filteredSegments = segments.filter((s) =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          { label: 'Segments' },
        ]}
        title="Customer Segments"
        subtitle="Group customers into dynamic, automated segments based on purchase history, total spend, recency, location, and tags."
        badge={
          <AdminBadge tone="neutral" size="sm">
            {segments.length} saved segments
          </AdminBadge>
        }
        primaryAction={
          <AdminButton
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenCreate}
          >
            Create segment
          </AdminButton>
        }
        secondaryActions={
          <AdminButton href="/admin/customers" variant="secondary">
            All customers
          </AdminButton>
        }
      />

      {/* Search Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search segments by name..."
            className="w-full pl-9 pr-4 py-1.5 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-neutral-900"
          />
        </div>
      </div>

      {/* Segments Cards List */}
      {filteredSegments.length === 0 ? (
        <AdminEmptyState
          title="No customer segments"
          description="Create custom segments to filter customers by order volume, total spending, email subscriptions, and recent activity."
          icon={<Layers className="w-8 h-8 text-[#8c9196]" />}
          primaryAction={
            <AdminButton variant="primary" size="sm" onClick={handleOpenCreate}>
              Create segment
            </AdminButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSegments.map((seg) => {
            const conditionsCount = seg.rule?.conditions?.length || 0;

            return (
              <div
                key={seg.id}
                className="bg-white border border-[#e1e3e5] rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-neutral-400 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#202223] truncate">{seg.name}</h3>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                      <Users className="w-3 h-3" />
                      {seg.matchingCount ?? 0}
                    </span>
                  </div>

                  {seg.description && (
                    <p className="text-xs text-[#6d7175] line-clamp-2">{seg.description}</p>
                  )}

                  {/* Conditions Pills Preview */}
                  <div className="space-y-1 pt-1 border-t border-[#f0f0f0]">
                    <span className="text-[10px] uppercase font-bold text-[#8c9196] tracking-wider">
                      Matches ({seg.rule?.conjunction || 'AND'})
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {seg.rule?.conditions?.map((c: any, idx: number) => (
                        <span
                          key={idx}
                          className="bg-[#f6f6f7] text-[#202223] text-[10px] px-2 py-0.5 rounded border border-[#e1e3e5]"
                        >
                          {c.field.replace('_', ' ')} {c.operator.replace('_', ' ')} {c.value}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 mt-3 border-t border-[#e1e3e5] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(seg)}
                    className="text-neutral-700 hover:text-neutral-900 font-medium"
                  >
                    Edit rules
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDeleteSegment(seg.id, seg.name)}
                      className="text-red-600 hover:text-red-700 font-medium text-xs"
                    >
                      Delete
                    </button>

                    <Link
                      href={`/admin/customers?tag=${seg.name}`}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                    >
                      <span>View</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Segment Builder Modal */}
      {showBuilderModal && (
        <AdminModal
          isOpen={showBuilderModal}
          onClose={() => setShowBuilderModal(false)}
          title={editingSegmentId ? 'Edit customer segment' : 'Create customer segment'}
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setShowBuilderModal(false)}>
                Cancel
              </AdminButton>
              <AdminButton
                variant="primary"
                onClick={handleSaveSegment}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save segment'}
              </AdminButton>
            </div>
          }
        >
          <form onSubmit={handleSaveSegment} className="space-y-4 text-xs">
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1">
                  Segment name
                </label>
                <AdminInput
                  value={segmentName}
                  onChange={(e) => setSegmentName(e.target.value)}
                  placeholder="e.g. VIP Spenders (> $500)"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1">
                  Description (optional)
                </label>
                <AdminInput
                  value={segmentDescription}
                  onChange={(e) => setSegmentDescription(e.target.value)}
                  placeholder="e.g. High value customers eligible for special loyalty discounts"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1">
                  Condition matching
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-[#202223]">
                    <input
                      type="radio"
                      name="conjunction"
                      checked={conjunction === 'AND'}
                      onChange={() => setConjunction('AND')}
                      className="text-neutral-900"
                    />
                    <span>Match ALL conditions (AND)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-[#202223]">
                    <input
                      type="radio"
                      name="conjunction"
                      checked={conjunction === 'OR'}
                      onChange={() => setConjunction('OR')}
                      className="text-neutral-900"
                    />
                    <span>Match ANY condition (OR)</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Conditions Builder List */}
            <div className="space-y-2 pt-2 border-t border-[#e1e3e5]">
              <label className="block text-xs font-bold text-[#202223]">
                Conditions ({conditions.length})
              </label>

              {conditions.map((cond, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-[#fcfcfc] border border-[#e1e3e5] rounded-lg grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  {/* Field */}
                  <div className="sm:col-span-4">
                    <select
                      value={cond.field}
                      onChange={(e) => handleUpdateCondition(idx, 'field', e.target.value)}
                      className="w-full text-xs bg-white border border-[#c9cccf] rounded py-1.5 px-2"
                    >
                      <option value="orders_count">Number of Orders</option>
                      <option value="total_spent">Total Amount Spent ($)</option>
                      <option value="last_order_days">Days Since Last Order</option>
                      <option value="email_consent">Email Marketing Consent</option>
                      <option value="country">Country</option>
                      <option value="tag">Customer Tag</option>
                      <option value="product_purchased">Product Purchased</option>
                      <option value="tax_exempt">Tax Exempt</option>
                    </select>
                  </div>

                  {/* Operator */}
                  <div className="sm:col-span-4">
                    <select
                      value={cond.operator}
                      onChange={(e) => handleUpdateCondition(idx, 'operator', e.target.value)}
                      className="w-full text-xs bg-white border border-[#c9cccf] rounded py-1.5 px-2"
                    >
                      {cond.field === 'orders_count' || cond.field === 'total_spent' ? (
                        <>
                          <option value="greater_than">is greater than</option>
                          <option value="greater_than_or_equal">is at least (≥)</option>
                          <option value="equals">is equal to</option>
                          <option value="less_than">is less than</option>
                          <option value="less_than_or_equal">is at most (≤)</option>
                        </>
                      ) : cond.field === 'last_order_days' ? (
                        <>
                          <option value="in_last_days">within the last (days)</option>
                          <option value="not_in_last_days">not within the last (days)</option>
                        </>
                      ) : cond.field === 'email_consent' ? (
                        <>
                          <option value="equals">is equal to</option>
                          <option value="not_equals">is not equal to</option>
                        </>
                      ) : (
                        <>
                          <option value="contains">contains</option>
                          <option value="not_contains">does not contain</option>
                          <option value="equals">is exactly</option>
                        </>
                      )}
                    </select>
                  </div>

                  {/* Value */}
                  <div className="sm:col-span-3">
                    {cond.field === 'email_consent' ? (
                      <select
                        value={cond.value}
                        onChange={(e) => handleUpdateCondition(idx, 'value', e.target.value)}
                        className="w-full text-xs bg-white border border-[#c9cccf] rounded py-1.5 px-2"
                      >
                        <option value="SUBSCRIBED">Subscribed</option>
                        <option value="NOT_SUBSCRIBED">Not Subscribed</option>
                      </select>
                    ) : cond.field === 'tax_exempt' ? (
                      <select
                        value={String(cond.value)}
                        onChange={(e) => handleUpdateCondition(idx, 'value', e.target.value)}
                        className="w-full text-xs bg-white border border-[#c9cccf] rounded py-1.5 px-2"
                      >
                        <option value="true">Yes (Tax Exempt)</option>
                        <option value="false">No (Taxable)</option>
                      </select>
                    ) : (
                      <input
                        type={
                          cond.field === 'orders_count' ||
                          cond.field === 'total_spent' ||
                          cond.field === 'last_order_days'
                            ? 'number'
                            : 'text'
                        }
                        value={cond.value}
                        onChange={(e) => handleUpdateCondition(idx, 'value', e.target.value)}
                        placeholder="Value..."
                        className="w-full text-xs bg-white border border-[#c9cccf] rounded py-1.5 px-2"
                      />
                    )}
                  </div>

                  {/* Remove Button */}
                  <div className="sm:col-span-1 text-right">
                    {conditions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCondition(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddCondition}
                className="inline-flex items-center gap-1 text-xs text-neutral-700 font-semibold hover:text-neutral-900 pt-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add another condition
              </button>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
