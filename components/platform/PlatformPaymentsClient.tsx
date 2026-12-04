'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CreditCard,
  Landmark,
  Receipt,
  CheckCircle2,
  Ban,
  Clock,
  FileImage,
  ExternalLink,
  MessageSquareWarning,
  RefreshCw,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
  AdminBadge,
  AdminButton,
  AdminModal,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import {
  formatPkr,
  getGraceDaysRemaining,
  PlatformPaymentConfigData,
} from '@/lib/billingHelpers';
import PlatformPaymentConfigCard from '@/components/platform/PlatformPaymentConfigCard';

export interface PlatformInvoiceProofRow {
  id: string;
  proofUrl: string | null;
  fileName: string | null;
  transactionRef: string | null;
  merchantStance: string | null;
  objectionReason: string | null;
  status: string;
  createdAt: string;
}

export interface PlatformPaymentInvoiceItem {
  id: string;
  storeId: string;
  invoiceNumber: string;
  paymentMethod: string | null;
  billingType: string;
  periodStart: string;
  periodEnd: string;
  orderVolumeTotal: number;
  baseAmount: number;
  processingFeeAmount: number;
  totalAmount: number;
  amountDue: number;
  amountPaid: number;
  status: string;
  objectionReason: string | null;
  merchantStance: string | null;
  submittedAt: string | null;
  issuedAt: string;
  dueDate: string;
  paidAt: string | null;
  store: {
    id: string;
    name: string;
    slug: string;
    isSuspended: boolean;
    subscriptionStatus: string;
  };
  plan: {
    id: string;
    name: string;
    slug: string;
  } | null;
  proofs: PlatformInvoiceProofRow[];
}

interface PlatformPaymentsClientProps {
  initialInvoices: PlatformPaymentInvoiceItem[];
  initialConfig: PlatformPaymentConfigData;
  creemStatus: {
    apiKeyConfigured: boolean;
    webhookSecretConfigured: boolean;
    mode: 'test' | 'live';
  };
}

export default function PlatformPaymentsClient({
  initialInvoices,
  initialConfig,
  creemStatus,
}: PlatformPaymentsClientProps) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [invoices, setInvoices] = useState<PlatformPaymentInvoiceItem[]>(initialInvoices);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [busyInvoiceId, setBusyInvoiceId] = useState<string | null>(null);
  const [runningCron, setRunningCron] = useState(false);

  // Raise Objection Modal
  const [objectionTarget, setObjectionTarget] =
    useState<PlatformPaymentInvoiceItem | null>(null);
  const [objectionReason, setObjectionReason] = useState('');

  const submittedCount = invoices.filter((i) => i.status === 'SUBMITTED').length;
  const objectionCount = invoices.filter((i) => i.status === 'OBJECTION').length;
  const overdueCount = invoices.filter((i) => i.status === 'OVERDUE').length;
  const pendingCount = invoices.filter((i) => i.status === 'PENDING').length;

  const filteredInvoices =
    statusFilter === 'ALL'
      ? invoices
      : invoices.filter((i) => i.status === statusFilter);

  const handleReviewInvoice = async (
    inv: PlatformPaymentInvoiceItem,
    action: 'APPROVE' | 'OBJECTION',
    reason?: string
  ) => {
    setBusyInvoiceId(inv.id);
    try {
      const res = await fetch(`/api/platform/invoices/${inv.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          objectionReason: reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to review invoice');

      const nextStatus = action === 'APPROVE' ? 'APPROVED' : 'OBJECTION';
      setInvoices((prev) =>
        prev.map((row) =>
          row.id === inv.id
            ? {
                ...row,
                status: nextStatus,
                amountPaid: nextStatus === 'APPROVED' ? row.totalAmount : row.amountPaid,
                paidAt: nextStatus === 'APPROVED' ? new Date().toISOString() : row.paidAt,
                objectionReason:
                  action === 'OBJECTION' ? reason || null : null,
                store:
                  action === 'APPROVE'
                    ? { ...row.store, isSuspended: false, subscriptionStatus: 'ACTIVE' }
                    : row.store,
              }
            : row
        )
      );

      setObjectionTarget(null);
      setObjectionReason('');
      showToast(
        action === 'APPROVE'
          ? `Approved invoice ${inv.invoiceNumber} (${inv.store.name}).`
          : `Raised objection on ${inv.invoiceNumber}.`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Review failed', 'error');
    } finally {
      setBusyInvoiceId(null);
    }
  };

  const handleVoidInvoice = async (inv: PlatformPaymentInvoiceItem) => {
    setBusyInvoiceId(inv.id);
    try {
      const res = await fetch(`/api/platform/invoices/${inv.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'VOID' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to void invoice');

      setInvoices((prev) =>
        prev.map((row) =>
          row.id === inv.id ? { ...row, status: 'VOID', amountPaid: 0, paidAt: null } : row
        )
      );
      showToast(`Invoice ${inv.invoiceNumber} marked VOID.`, 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Failed to void invoice', 'error');
    } finally {
      setBusyInvoiceId(null);
    }
  };

  const handleRunCron = async () => {
    setRunningCron(true);
    try {
      const res = await fetch('/api/cron/billing', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run billing cron');

      showToast(
        `Billing cron finished: ${data.generatedCount ?? 0} invoice(s) generated, ${data.markedOverdueCount ?? 0} overdue, ${data.suspendedOverdueStores?.length ?? 0} store(s) suspended.`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Cron execution failed', 'error');
    } finally {
      setRunningCron(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Payments & Invoices"
        subtitle="Review store payment requests, approve screenshots, raise objections, enforce overdue grace periods, and configure Creem & Bank Transfer settings."
        backHref="/platform"
        backLabel="Platform Overview"
        badge={
          <div className="flex items-center gap-2 flex-wrap">
            <AdminBadge
              tone={submittedCount > 0 ? 'attention' : 'neutral'}
              size="sm"
              dot
            >
              {submittedCount} submitted
            </AdminBadge>
            {objectionCount > 0 && (
              <AdminBadge tone="critical" size="sm">
                {objectionCount} objection
              </AdminBadge>
            )}
            {overdueCount > 0 && (
              <AdminBadge tone="critical" size="sm">
                {overdueCount} overdue
              </AdminBadge>
            )}
          </div>
        }
        primaryAction={
          <AdminButton
            type="button"
            variant="secondary"
            size="sm"
            loading={runningCron}
            onClick={handleRunCron}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Run Billing &amp; Grace Cron
          </AdminButton>
        }
      />

      {/* Unified Store Invoices & Payment Requests Queue */}
      <AdminCard
        title="Invoices & Payment Requests Queue"
        subtitle="Filter by PENDING, SUBMITTED, OBJECTION, APPROVED, or OVERDUE. Approve valid proofs or raise objections with feedback."
        badge={
          <AdminBadge tone="neutral" size="sm">
            <Receipt className="w-3 h-3" />
            {invoices.length}
          </AdminBadge>
        }
        padding="none"
      >
        <div className="px-4 py-2.5 border-b border-[#e1e3e5] bg-[#fbfbfb] flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'ALL', label: `All (${invoices.length})` },
              { key: 'PENDING', label: `Pending (${pendingCount})` },
              { key: 'SUBMITTED', label: `Submitted (${submittedCount})` },
              { key: 'OBJECTION', label: `Objection (${objectionCount})` },
              { key: 'APPROVED', label: 'Approved' },
              { key: 'OVERDUE', label: `Overdue (${overdueCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? 'bg-[#202223] text-white'
                  : 'bg-white border border-[#e1e3e5] text-[#4a4d50] hover:bg-neutral-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6d7175] space-y-1">
            <Clock className="w-6 h-6 text-neutral-300 mx-auto" />
            <p className="font-medium text-[#202223]">
              No payment requests match this filter
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                  <th className="py-2.5 px-4">Invoice / Store</th>
                  <th className="py-2.5 px-4">Plan &amp; Method</th>
                  <th className="py-2.5 px-4 text-right">Total (PKR)</th>
                  <th className="py-2.5 px-4">Due Date</th>
                  <th className="py-2.5 px-4">Proof &amp; Stance</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5] text-xs">
                {filteredInvoices.map((inv) => {
                  const total =
                    inv.totalAmount > 0 ? inv.totalAmount : inv.amountDue;
                  const graceDays = getGraceDaysRemaining(inv.dueDate);
                  const isFinal =
                    inv.status === 'APPROVED' || inv.status === 'VOID';
                  const latestProof = inv.proofs?.[0] || null;
                  const stanceText =
                    inv.merchantStance || latestProof?.merchantStance || null;

                  return (
                    <tr key={inv.id} className="hover:bg-[#fafafa]">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono font-semibold text-[#202223]">
                          {inv.invoiceNumber}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Link
                            href={`/platform/stores/${inv.store.id}`}
                            className="text-[11px] text-emerald-700 hover:underline font-medium"
                          >
                            {inv.store.name} (/{inv.store.slug})
                          </Link>
                          {inv.store.isSuspended && (
                            <AdminBadge tone="critical" size="sm">
                              Suspended
                            </AdminBadge>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-[#202223]">
                          {inv.plan?.name || inv.billingType}
                        </div>
                        <div className="text-[11px] text-[#6d7175] flex items-center gap-1 mt-0.5">
                          {inv.paymentMethod === 'CREEM_CARD' ? (
                            <>
                              <CreditCard className="w-3 h-3 text-sky-600" />
                              <span>Creem Card</span>
                            </>
                          ) : inv.paymentMethod === 'BANK_TRANSFER' ? (
                            <>
                              <Landmark className="w-3 h-3 text-emerald-600" />
                              <span>Bank Transfer</span>
                            </>
                          ) : (
                            <span>Monthly Billing</span>
                          )}
                        </div>
                        {inv.billingType === 'PAY_AS_YOU_GO' && (
                          <div className="text-[10px] text-[#8A8A8A]">
                            Vol: {formatPkr(inv.orderVolumeTotal, true)}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top text-right tabular-nums">
                        <div className="font-semibold text-[#202223]">
                          {formatPkr(total, true)}
                        </div>
                        {inv.processingFeeAmount > 0 && (
                          <div className="text-[10px] text-[#6d7175]">
                            Base {formatPkr(inv.baseAmount, true)} +{' '}
                            {formatPkr(inv.processingFeeAmount, true)} fee
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        <div>
                          {new Date(inv.dueDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        {!isFinal && (
                          <span className="text-[11px] text-amber-700 font-medium">
                            {graceDays > 0
                              ? `${graceDays}d grace left`
                              : 'Grace elapsed'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top max-w-[260px] space-y-1">
                        {latestProof?.proofUrl ? (
                          <a
                            href={latestProof.proofUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline"
                          >
                            <FileImage className="w-3.5 h-3.5" />
                            <span>View Receipt</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ) : (
                          <span className="text-[11px] text-[#8A8A8A]">
                            No screenshot attached
                          </span>
                        )}
                        {latestProof?.transactionRef && (
                          <div className="text-[11px] font-mono text-[#202223]">
                            Ref: {latestProof.transactionRef}
                          </div>
                        )}
                        {stanceText && (
                          <p className="text-[11px] text-[#4a4d50] line-clamp-2">
                            Merchant note: {stanceText}
                          </p>
                        )}
                        {inv.objectionReason && (
                          <p className="text-[11px] text-rose-700 font-medium">
                            Objection: {inv.objectionReason}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top">
                        <AdminBadge
                          tone={
                            inv.status === 'APPROVED'
                              ? 'success'
                              : inv.status === 'OVERDUE' ||
                                  inv.status === 'OBJECTION'
                                ? 'critical'
                                : inv.status === 'VOID'
                                  ? 'subdued'
                                  : inv.status === 'SUBMITTED'
                                    ? 'info'
                                    : 'attention'
                          }
                          size="sm"
                          dot
                        >
                          {inv.status}
                        </AdminBadge>
                      </td>

                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        {!isFinal && (
                          <div className="inline-flex items-center gap-1.5">
                            <AdminButton
                              type="button"
                              variant="primary"
                              size="sm"
                              loading={busyInvoiceId === inv.id}
                              onClick={() => handleReviewInvoice(inv, 'APPROVE')}
                              icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                            >
                              Approve
                            </AdminButton>

                            {inv.status === 'SUBMITTED' && (
                              <AdminButton
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={busyInvoiceId === inv.id}
                                onClick={() => {
                                  setObjectionTarget(inv);
                                  setObjectionReason('');
                                }}
                                icon={<MessageSquareWarning className="w-3.5 h-3.5" />}
                              >
                                Raise Objection
                              </AdminButton>
                            )}

                            <AdminButton
                              type="button"
                              variant="tertiary"
                              size="sm"
                              disabled={busyInvoiceId === inv.id}
                              onClick={() => handleVoidInvoice(inv)}
                              icon={<Ban className="w-3.5 h-3.5 text-neutral-500" />}
                            >
                              Void
                            </AdminButton>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {/* Payment Methods Configuration Section */}
      <PlatformPaymentConfigCard
        initialConfig={initialConfig}
        creemStatus={creemStatus}
      />

      {/* Raise Objection Modal */}
      <AdminModal
        isOpen={Boolean(objectionTarget)}
        onClose={() => {
          if (!busyInvoiceId) {
            setObjectionTarget(null);
            setObjectionReason('');
          }
        }}
        title="Raise Invoice Objection"
        subtitle={
          objectionTarget
            ? `${objectionTarget.invoiceNumber} · ${objectionTarget.store.name}`
            : undefined
        }
        size="md"
        footer={
          <>
            <AdminButton
              type="button"
              variant="secondary"
              disabled={Boolean(busyInvoiceId)}
              onClick={() => {
                setObjectionTarget(null);
                setObjectionReason('');
              }}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="button"
              variant="destructive"
              loading={Boolean(
                objectionTarget && busyInvoiceId === objectionTarget.id
              )}
              onClick={() => {
                if (!objectionTarget) return;
                if (!objectionReason.trim()) {
                  showToast('Please enter an objection reason.', 'error');
                  return;
                }
                void handleReviewInvoice(
                  objectionTarget,
                  'OBJECTION',
                  objectionReason.trim()
                );
              }}
              icon={<MessageSquareWarning className="w-3.5 h-3.5" />}
            >
              Send Objection
            </AdminButton>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-[#6d7175]">
            Explain the issue (e.g. amount mismatch, unreadable screenshot, missing IBFT reference). The store owner will see this objection and can resubmit a new proof or explanation.
          </p>
          <div>
            <label className="block text-xs font-semibold text-[#202223] mb-1.5">
              Objection Reason *
            </label>
            <textarea
              rows={3}
              value={objectionReason}
              onChange={(e) => setObjectionReason(e.target.value)}
              placeholder="e.g. Amount received was PKR 1,500 instead of PKR 2,000, or receipt reference is unreadable."
              className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
            />
          </div>
        </div>
      </AdminModal>
    </div>
  );
}
