'use client';

import React, { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CreditCard,
  Receipt,
  AlertTriangle,
  CheckCircle2,
  Ban,
  Landmark,
  Upload,
  X,
  ExternalLink,
  Clock,
  FileImage,
  ShieldCheck,
} from 'lucide-react';
import { AdminCard, AdminBadge, AdminButton, AdminPortal } from './ui';
import { useAdminToast } from './ui/AdminToast';
import PlanCard from '@/components/billing/PlanCard';
import {
  calculateCardProcessingFee,
  DEFAULT_PAYMENT_CONFIG,
  formatPkr,
  getGraceDaysRemaining,
  PlanCardData,
  PlatformPaymentConfigData,
} from '@/lib/billingHelpers';
import type { StoreAccessResult } from '@/lib/stores/storeAccess';

export interface MerchantProofRow {
  id: string;
  proofUrl: string | null;
  fileName: string | null;
  transactionRef: string | null;
  merchantStance?: string | null;
  objectionReason?: string | null;
  status: string;
  rejectionReason: string | null;
  createdAt: string;
}

export interface MerchantInvoiceRow {
  id: string;
  invoiceNumber: string;
  paymentMethod?: string | null;
  billingType: string;
  planName: string | null;
  periodStart: string;
  periodEnd: string;
  orderVolumeTotal: number;
  rateSnapshot: number | null;
  baseAmount?: number;
  processingFeeAmount?: number;
  totalAmount?: number;
  amountDue: number;
  amountPaid: number;
  status: string;
  objectionReason?: string | null;
  merchantStance?: string | null;
  submittedAt?: string | null;
  dueDate: string;
  paidAt: string | null;
  proofs?: MerchantProofRow[];
}

interface StoreBillingManagerProps {
  store: {
    id: string;
    name: string;
    slug: string;
    planId: string | null;
    planTier: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
    currentPeriodStart?: string | null;
    currentPeriodEnd?: string | null;
    hasUsedFreePlan?: boolean;
    isSuspended?: boolean;
    suspensionReason?: string | null;
  };
  access: StoreAccessResult;
  plans: PlanCardData[];
  invoices: MerchantInvoiceRow[];
  paymentConfig?: PlatformPaymentConfigData;
}

function serializeClientInvoice(inv: any): MerchantInvoiceRow {
  return {
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    paymentMethod: inv.paymentMethod ?? null,
    billingType: inv.billingType,
    planName: inv.plan?.name || inv.planName || null,
    periodStart:
      typeof inv.periodStart === 'string'
        ? inv.periodStart
        : new Date(inv.periodStart).toISOString(),
    periodEnd:
      typeof inv.periodEnd === 'string'
        ? inv.periodEnd
        : new Date(inv.periodEnd).toISOString(),
    orderVolumeTotal: Number(inv.orderVolumeTotal ?? 0),
    rateSnapshot: inv.rateSnapshot ?? null,
    baseAmount: Number(inv.baseAmount ?? inv.amountDue ?? 0),
    processingFeeAmount: Number(inv.processingFeeAmount ?? 0),
    totalAmount: Number(inv.totalAmount ?? inv.amountDue ?? 0),
    amountDue: Number(inv.amountDue ?? 0),
    amountPaid: Number(inv.amountPaid ?? 0),
    status: inv.status,
    objectionReason: inv.objectionReason ?? null,
    merchantStance: inv.merchantStance ?? null,
    submittedAt: inv.submittedAt
      ? typeof inv.submittedAt === 'string'
        ? inv.submittedAt
        : new Date(inv.submittedAt).toISOString()
      : null,
    dueDate:
      typeof inv.dueDate === 'string' ? inv.dueDate : new Date(inv.dueDate).toISOString(),
    paidAt: inv.paidAt
      ? typeof inv.paidAt === 'string'
        ? inv.paidAt
        : new Date(inv.paidAt).toISOString()
      : null,
    proofs: Array.isArray(inv.proofs)
      ? inv.proofs.map((p: any) => ({
          id: p.id,
          proofUrl: p.proofUrl ?? null,
          fileName: p.fileName ?? null,
          transactionRef: p.transactionRef ?? null,
          merchantStance: p.merchantStance ?? null,
          objectionReason: p.objectionReason ?? null,
          status: p.status,
          rejectionReason: p.rejectionReason ?? null,
          createdAt:
            typeof p.createdAt === 'string'
              ? p.createdAt
              : new Date(p.createdAt).toISOString(),
        }))
      : [],
  };
}

function BankAccountDetailsBox({
  paymentConfig,
  amountLabel,
  title = 'Bank Transfer Receiving Account',
}: {
  paymentConfig: PlatformPaymentConfigData;
  amountLabel?: string;
  title?: string;
}) {
  const isBankConfigured = Boolean(
    paymentConfig.bankName ||
      paymentConfig.bankAccountNumber ||
      paymentConfig.bankIban
  );

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-[#202223]">{title}</span>
        {amountLabel && (
          <span className="font-bold text-emerald-800">{amountLabel}</span>
        )}
      </div>

      {isBankConfigured ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
          {paymentConfig.bankName && (
            <div>
              <span className="text-[#6d7175] block">Bank Name</span>
              <span className="font-semibold text-[#202223]">
                {paymentConfig.bankName}
              </span>
            </div>
          )}
          {paymentConfig.bankAccountTitle && (
            <div>
              <span className="text-[#6d7175] block">Account Title</span>
              <span className="font-semibold text-[#202223]">
                {paymentConfig.bankAccountTitle}
              </span>
            </div>
          )}
          {paymentConfig.bankAccountNumber && (
            <div>
              <span className="text-[#6d7175] block">Account Number</span>
              <span className="font-mono font-semibold text-[#202223]">
                {paymentConfig.bankAccountNumber}
              </span>
            </div>
          )}
          {paymentConfig.bankIban && (
            <div>
              <span className="text-[#6d7175] block">IBAN</span>
              <span className="font-mono font-semibold text-[#202223]">
                {paymentConfig.bankIban}
              </span>
            </div>
          )}
          {paymentConfig.bankBranchOrRouting && (
            <div className="sm:col-span-2">
              <span className="text-[#6d7175] block">Branch / Routing</span>
              <span className="font-semibold text-[#202223]">
                {paymentConfig.bankBranchOrRouting}
              </span>
            </div>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-amber-800">
          Platform administrator has not populated bank details yet. Check back or contact support for transfer details.
        </p>
      )}

      {paymentConfig.bankInstructions && (
        <p className="text-[11px] text-[#4a4d50] pt-1 border-t border-emerald-200/70">
          {paymentConfig.bankInstructions}
        </p>
      )}
    </div>
  );
}

export default function StoreBillingManager({
  store,
  access,
  plans,
  invoices: initialInvoices,
  paymentConfig = DEFAULT_PAYMENT_CONFIG,
}: StoreBillingManagerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useAdminToast();

  const [currentPlanId, setCurrentPlanId] = useState<string | null>(store.planId);
  const [periodStart, setPeriodStart] = useState<string | null>(
    store.currentPeriodStart ?? null
  );
  const [periodEnd, setPeriodEnd] = useState<string | null>(
    store.currentPeriodEnd ?? null
  );
  const [availablePlans] = useState<PlanCardData[]>(plans);
  const [invoices, setInvoices] = useState<MerchantInvoiceRow[]>(initialInvoices);
  const [suspensionReason, setSuspensionReason] = useState<string | null>(
    store.suspensionReason ?? null
  );

  // Payment Checkout / Proof Upload Modal state
  const [checkoutTargetPlan, setCheckoutTargetPlan] = useState<PlanCardData | null>(null);
  const [checkoutInvoice, setCheckoutInvoice] = useState<MerchantInvoiceRow | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'CREEM_CARD' | 'BANK_TRANSFER'>(
    paymentConfig.creemEnabled ? 'CREEM_CARD' : 'BANK_TRANSFER'
  );
  const [submittingCheckout, setSubmittingCheckout] = useState(false);

  // Bank proof upload states
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);

  const paymentSuccessBanner = searchParams.get('payment') === 'success';
  const isModalOpen = Boolean(checkoutTargetPlan || checkoutInvoice);
  const currentPlan = useMemo(
    () => availablePlans.find((p) => p.id === currentPlanId) || null,
    [availablePlans, currentPlanId]
  );
  const isPaygPlanCheckout = checkoutTargetPlan?.billingType === 'PAY_AS_YOU_GO';
  const isPaygInvoiceCheckout = checkoutInvoice?.billingType === 'PAY_AS_YOU_GO';
  const isBankTransferOnlyCheckout = Boolean(
    isPaygPlanCheckout || isPaygInvoiceCheckout
  );

  const basePayableAmount = useMemo(() => {
    if (checkoutInvoice) {
      return checkoutInvoice.baseAmount && checkoutInvoice.baseAmount > 0
        ? checkoutInvoice.baseAmount
        : checkoutInvoice.amountDue;
    }
    if (checkoutTargetPlan) {
      if (checkoutTargetPlan.billingType === 'FIXED_MONTHLY') {
        return Number(checkoutTargetPlan.monthlyPrice ?? 0);
      }
      if (checkoutTargetPlan.billingType === 'PAY_AS_YOU_GO') {
        return Number(checkoutTargetPlan.minimumMonthlyFee ?? 0);
      }
    }
    return 0;
  }, [checkoutInvoice, checkoutTargetPlan]);

  const cardFeeBreakdown = useMemo(
    () => calculateCardProcessingFee(basePayableAmount, paymentConfig),
    [basePayableAmount, paymentConfig]
  );

  const openPlanCheckoutModal = (plan: PlanCardData) => {
    setCheckoutTargetPlan(plan);
    setCheckoutInvoice(null);
    setSelectedMethod(
      plan.billingType === 'PAY_AS_YOU_GO'
        ? 'BANK_TRANSFER'
        : paymentConfig.creemEnabled
          ? 'CREEM_CARD'
          : 'BANK_TRANSFER'
    );
    setProofFile(null);
    setTransactionRef('');
    setNotes('');
  };

  const openInvoicePaymentModal = (
    inv: MerchantInvoiceRow,
    preferred: 'CREEM_CARD' | 'BANK_TRANSFER'
  ) => {
    setCheckoutTargetPlan(null);
    setCheckoutInvoice(inv);
    setSelectedMethod(
      inv.billingType === 'PAY_AS_YOU_GO' ? 'BANK_TRANSFER' : preferred
    );
    setProofFile(null);
    setTransactionRef('');
    setNotes('');
  };

  const closeModal = () => {
    setCheckoutTargetPlan(null);
    setCheckoutInvoice(null);
    setProofFile(null);
    setTransactionRef('');
    setNotes('');
  };

  const handleProceedPayment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (
      !checkoutInvoice &&
      checkoutTargetPlan?.billingType === 'FIXED_MONTHLY' &&
      selectedMethod === 'BANK_TRANSFER' &&
      !proofFile
    ) {
      showToast(
        'Please attach your payment screenshot or PDF receipt to activate this Monthly plan.',
        'error'
      );
      return;
    }

    setSubmittingCheckout(true);
    try {
      let res: Response;
      if (
        !checkoutInvoice &&
        checkoutTargetPlan?.billingType === 'FIXED_MONTHLY' &&
        selectedMethod === 'BANK_TRANSFER'
      ) {
        const formData = new FormData();
        formData.append('planId', checkoutTargetPlan.id);
        formData.append('paymentMethod', 'BANK_TRANSFER');
        if (proofFile) formData.append('file', proofFile);
        if (transactionRef.trim()) {
          formData.append('transactionRef', transactionRef.trim());
        }
        if (notes.trim()) {
          formData.append('merchantStance', notes.trim());
        }
        res = await fetch('/api/admin/billing/checkout', {
          method: 'POST',
          body: formData,
        });
      } else {
        const payload = checkoutInvoice
          ? { invoiceId: checkoutInvoice.id, paymentMethod: selectedMethod }
          : { planId: checkoutTargetPlan?.id, paymentMethod: selectedMethod };

        res = await fetch('/api/admin/billing/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not initiate payment');
      }

      if (data.mode === 'PAY_AS_YOU_GO_ACTIVATED') {
        setCurrentPlanId(data.plan?.id || checkoutTargetPlan?.id || null);
        setPeriodStart(data.currentPeriodStart || new Date().toISOString());
        setPeriodEnd(data.currentPeriodEnd || null);
        setSuspensionReason(null);
        closeModal();
        showToast(
          `${data.plan?.name || 'Pay-As-You-Go'} activated immediately! Your first invoice will generate automatically after 1 month.`,
          'success'
        );
        router.refresh();
        return;
      }

      if (data.mode === 'FIXED_MONTHLY_BANK_ACTIVATED') {
        setCurrentPlanId(data.plan?.id || checkoutTargetPlan?.id || null);
        setPeriodStart(data.store?.currentPeriodStart || new Date().toISOString());
        setPeriodEnd(data.store?.currentPeriodEnd || null);
        setSuspensionReason(null);
        if (data.invoice) {
          const serialized = serializeClientInvoice(data.invoice);
          setInvoices((prev) => [
            serialized,
            ...prev.filter((i) => i.id !== serialized.id),
          ]);
        }
        closeModal();
        showToast(
          `${data.plan?.name || 'Plan'} activated immediately! Invoice ${data.invoice?.invoiceNumber || ''} (${data.invoice?.status || 'PENDING'}) recorded.`,
          'success'
        );
        router.refresh();
        return;
      }

      if (data.mode === 'CREEM_CARD' && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }

      if (data.invoice) {
        const serialized = serializeClientInvoice(data.invoice);
        setCheckoutInvoice(serialized);
        setCheckoutTargetPlan(null);
        setInvoices((prev) => {
          const exists = prev.some((i) => i.id === serialized.id);
          return exists
            ? prev.map((i) => (i.id === serialized.id ? serialized : i))
            : [serialized, ...prev];
        });
        showToast(
          `Bank transfer invoice ${serialized.invoiceNumber} ready. Submit your payment proof below.`,
          'success'
        );
        router.refresh();
      }
    } catch (err: any) {
      showToast(err?.message || 'Payment initiation failed', 'error');
    } finally {
      setSubmittingCheckout(false);
    }
  };

  const handleUploadProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutInvoice) return;
    if (!proofFile && !notes.trim()) {
      showToast(
        'Please attach a payment screenshot/PDF or enter an explanation.',
        'error'
      );
      return;
    }

    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append('invoiceId', checkoutInvoice.id);
      if (proofFile) formData.append('file', proofFile);
      if (transactionRef.trim()) formData.append('transactionRef', transactionRef.trim());
      if (notes.trim()) formData.append('merchantStance', notes.trim());

      const res = await fetch('/api/admin/billing/proof', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit payment proof');
      }

      if (data.invoice) {
        const serialized = serializeClientInvoice(data.invoice);
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === checkoutInvoice.id ? serialized : inv))
        );
      } else {
        const uploadedProof: MerchantProofRow = {
          id: data.proof.id,
          proofUrl: data.proof.proofUrl ?? null,
          fileName: data.proof.fileName ?? null,
          transactionRef: data.proof.transactionRef ?? null,
          merchantStance: data.proof.merchantStance ?? null,
          objectionReason: null,
          status: 'SUBMITTED',
          rejectionReason: null,
          createdAt: new Date().toISOString(),
        };

        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === checkoutInvoice.id
              ? {
                  ...inv,
                  status: 'SUBMITTED',
                  paymentMethod: 'BANK_TRANSFER',
                  merchantStance: notes.trim() || inv.merchantStance,
                  proofs: [uploadedProof, ...(inv.proofs || [])],
                }
              : inv
          )
        );
      }

      showToast(
        checkoutInvoice.status === 'OBJECTION'
          ? 'Invoice resubmitted for platform admin review.'
          : 'Payment proof submitted for platform admin approval.',
        'success'
      );
      closeModal();
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Submission failed', 'error');
    } finally {
      setUploadingProof(false);
    }
  };

  const activeGraceDays = currentPlan?.gracePeriodDays ?? 15;

  return (
    <div className="space-y-6">
      {/* Creem Return Banner */}
      {paymentSuccessBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-900 space-y-1">
            <p className="font-bold">Card Payment Submitted</p>
            <p>
              Thank you! Your card payment was submitted to Creem. Your subscription and invoice status
              update automatically via verified Creem webhooks as soon as confirmation arrives.
            </p>
          </div>
        </div>
      )}

      {/* Free Plan Expired Suspension Alert */}
      {(suspensionReason === 'FREE_PLAN_EXPIRED' ||
        (access.isTrialExpired && store.planTier === 'FREE')) && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3">
          <Ban className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-900 space-y-1">
            <p className="font-bold">Free Plan Expired — Store Suspended</p>
            <p>
              Your introductory Free plan period has ended and your storefront is currently suspended.
              Select and pay for a plan below (Card or Bank Transfer) to reactivate your store.
            </p>
          </div>
        </div>
      )}

      {/* Grace Period / Trial Banner */}
      {access.inGracePeriod && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-bold">Unpaid Monthly Invoice — Grace Period Active</p>
            <p>
              You have {access.graceDaysRemaining} day(s) remaining in your invoice grace period.
              Complete payment by Card or upload Bank Transfer proof to avoid store interruption.
            </p>
          </div>
        </div>
      )}

      {/* Live Plan Cards from Database */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#202223] flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#6d7175]" />
              <span>Available Plans</span>
            </h3>
            <p className="text-xs text-[#6d7175]">
              Pay-As-You-Go plans activate immediately with Bank Transfer invoices generated after 1 month. Fixed Monthly plans support Credit Card (Creem) or Bank Transfer.
            </p>
          </div>
        </div>

        {/* Active Pay-As-You-Go Bank Settlement & 1-Month Cycle Notice */}
        {currentPlan?.billingType === 'PAY_AS_YOU_GO' && (
          <AdminCard padding="md">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#202223] flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-emerald-600" />
                    <span>Pay-As-You-Go Active — Bank Transfer Settlement Schedule</span>
                  </h4>
                  <p className="text-xs text-[#6d7175] mt-1">
                    Your store is active on <strong>{currentPlan.name}</strong> ({currentPlan.percentageRate ?? 0}% of monthly order volume
                    {currentPlan.minimumMonthlyFee && currentPlan.minimumMonthlyFee > 0
                      ? `, min ${formatPkr(currentPlan.minimumMonthlyFee)}/mo`
                      : ''}). An invoice is generated automatically when your 1-month subscription cycle ends and must be paid to the bank account below with proof uploaded and approved by the platform admin within the{' '}
                    <strong>{activeGraceDays}-day grace period</strong> to avoid store restriction or suspension.
                  </p>
                  {(periodStart || periodEnd) && (
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#4a4d50]">
                      {periodStart && (
                        <span>
                          Activated:{' '}
                          <strong className="text-[#202223]">
                            {new Date(periodStart).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </strong>
                        </span>
                      )}
                      {periodEnd && (
                        <span>
                          Next 1-month invoice:{' '}
                          <strong className="text-[#202223]">
                            {new Date(periodEnd).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <AdminBadge tone="success" size="sm" dot>
                  Bank Transfer Only
                </AdminBadge>
              </div>
              <BankAccountDetailsBox
                paymentConfig={paymentConfig}
                title="Designated Bank Account for Monthly Invoices"
              />
            </div>
          </AdminCard>
        )}

        {availablePlans.length === 0 ? (
          <AdminCard>
            <p className="text-xs text-[#6d7175] text-center py-6">
              No active plans configured by the platform administrator yet.
            </p>
          </AdminCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {availablePlans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrent={plan.id === currentPlanId}
                disabled={plan.billingType === 'FREE'}
                onSelect={openPlanCheckoutModal}
              />
            ))}
          </div>
        )}
      </div>

      {/* Store Invoices */}
      <AdminCard
        title="Monthly Invoices & Payments"
        subtitle="Pay open invoices via Creem Card or upload Bank Transfer receipts within your 15-day grace period."
        badge={
          <AdminBadge tone="neutral" size="sm">
            <Receipt className="w-3 h-3" />
            {invoices.length}
          </AdminBadge>
        }
        padding="none"
      >
        {invoices.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#6d7175] flex flex-col items-center gap-1.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            <span>No monthly invoices issued yet.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                  <th className="py-2.5 px-4">Invoice</th>
                  <th className="py-2.5 px-4">Plan / Period</th>
                  <th className="py-2.5 px-4 text-right">Amount Breakdown</th>
                  <th className="py-2.5 px-4">Due Date</th>
                  <th className="py-2.5 px-4">Status / Proof</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5] text-xs">
                {invoices.map((inv) => {
                  const graceDays = getGraceDaysRemaining(inv.dueDate);
                  const latestProof = inv.proofs?.[0] || null;
                  const baseAmt =
                    inv.baseAmount && inv.baseAmount > 0 ? inv.baseAmount : inv.amountDue;
                  const feeAmt = inv.processingFeeAmount || 0;
                  const totalAmt =
                    inv.totalAmount && inv.totalAmount > 0 ? inv.totalAmount : inv.amountDue;
                  const canPay =
                    inv.status === 'PENDING' ||
                    inv.status === 'OBJECTION' ||
                    inv.status === 'OVERDUE';
                  const activeObjection =
                    inv.objectionReason ||
                    latestProof?.objectionReason ||
                    latestProof?.rejectionReason ||
                    null;

                  return (
                    <tr key={inv.id} className="hover:bg-[#fafafa]">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono font-semibold text-[#202223]">
                          {inv.invoiceNumber}
                        </div>
                        {inv.paymentMethod && (
                          <span className="text-[10px] font-medium text-[#6d7175] uppercase">
                            {inv.paymentMethod === 'CREEM_CARD' ? 'Creem Card' : 'Bank Transfer'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-[#202223]">
                          {inv.planName || inv.billingType}
                        </div>
                        <div className="text-[11px] text-[#6d7175] whitespace-nowrap">
                          {new Date(inv.periodStart).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          &ndash;{' '}
                          {new Date(inv.periodEnd).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top text-right tabular-nums">
                        <div className="font-semibold text-[#202223]">
                          {formatPkr(totalAmt, true)}
                        </div>
                        {feeAmt > 0 && (
                          <div className="text-[10px] text-[#6d7175]">
                            {formatPkr(baseAmt, true)} + {formatPkr(feeAmt, true)} fee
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
                        {canPay && (
                          <span className="text-[11px] text-amber-700 font-medium">
                            {graceDays > 0 ? `${graceDays}d grace left` : 'Grace ended'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top space-y-1.5">
                        <AdminBadge
                          tone={
                            inv.status === 'APPROVED'
                              ? 'success'
                              : inv.status === 'OVERDUE' || inv.status === 'OBJECTION'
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

                        {inv.status === 'OBJECTION' && activeObjection && (
                          <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] text-rose-800">
                            <strong className="block">Admin Objection:</strong>
                            <span>{activeObjection}</span>
                          </div>
                        )}

                        {inv.merchantStance && (
                          <p className="text-[11px] text-[#4a4d50]">
                            Note: {inv.merchantStance}
                          </p>
                        )}

                        {latestProof?.proofUrl && (
                          <div className="text-[11px]">
                            <a
                              href={latestProof.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                            >
                              <FileImage className="w-3 h-3" />
                              <span>Receipt ({latestProof.status})</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        {canPay && (
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {paymentConfig.creemEnabled &&
                              inv.billingType !== 'PAY_AS_YOU_GO' && (
                                <AdminButton
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => openInvoicePaymentModal(inv, 'CREEM_CARD')}
                                  icon={<CreditCard className="w-3 h-3 text-sky-600" />}
                                >
                                  Pay Card
                                </AdminButton>
                              )}
                            {paymentConfig.bankTransferEnabled && (
                              <AdminButton
                                type="button"
                                size="sm"
                                variant={inv.status === 'OBJECTION' ? 'destructive' : 'primary'}
                                onClick={() => openInvoicePaymentModal(inv, 'BANK_TRANSFER')}
                                icon={<Upload className="w-3 h-3" />}
                              >
                                {inv.status === 'OBJECTION'
                                  ? 'Resolve Objection'
                                  : 'Submit Proof'}
                              </AdminButton>
                            )}
                          </div>
                        )}
                        {inv.status === 'SUBMITTED' && (
                          <span className="text-[11px] text-[#6d7175] inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Awaiting approval
                          </span>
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

      {/* Payment Method / Checkout & Proof Upload Modal */}
      {isModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="px-5 py-4 border-b border-[#e1e3e5] flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-sm font-bold text-[#202223]">
                    {checkoutInvoice
                      ? `Pay Invoice ${checkoutInvoice.invoiceNumber}`
                      : `Subscribe to ${checkoutTargetPlan?.name}`}
                  </h3>
                  <p className="text-xs text-[#6d7175]">
                    {isPaygPlanCheckout
                      ? `Activates immediately · invoice auto-generated after 1 month (${checkoutTargetPlan?.gracePeriodDays ?? 15}-day grace).`
                      : isPaygInvoiceCheckout
                        ? 'Bank Transfer settlement for Pay-As-You-Go invoice.'
                        : `Choose Credit Card (Creem) or Bank Transfer (${checkoutTargetPlan?.gracePeriodDays ?? 15}-day grace period).`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1.5 rounded-lg hover:bg-neutral-100 text-[#6d7175] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-5">
                {/* Payment Method Switcher (only for FIXED_MONTHLY plans/invoices) */}
                {!isBankTransferOnlyCheckout && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={!paymentConfig.creemEnabled}
                      onClick={() => setSelectedMethod('CREEM_CARD')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selectedMethod === 'CREEM_CARD'
                          ? 'border-[#202223] bg-neutral-50 ring-1 ring-[#202223]'
                          : 'border-[#e1e3e5] hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#202223]">
                        <CreditCard className="w-4 h-4 text-sky-600" />
                        <span>Credit Card (Creem)</span>
                      </div>
                      <p className="text-[11px] text-[#6d7175] mt-1">
                        Instant activation + card processing fee
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={!paymentConfig.bankTransferEnabled}
                      onClick={() => setSelectedMethod('BANK_TRANSFER')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selectedMethod === 'BANK_TRANSFER'
                          ? 'border-[#202223] bg-neutral-50 ring-1 ring-[#202223]'
                          : 'border-[#e1e3e5] hover:bg-neutral-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#202223]">
                        <Landmark className="w-4 h-4 text-emerald-600" />
                        <span>Bank Transfer</span>
                      </div>
                      <p className="text-[11px] text-[#6d7175] mt-1">
                        Upload receipt proof ({checkoutTargetPlan?.gracePeriodDays ?? 15}-day grace)
                      </p>
                    </button>
                  </div>
                )}

                {/* Creem Credit Card Checkout View */}
                {!isBankTransferOnlyCheckout && selectedMethod === 'CREEM_CARD' ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#e1e3e5] bg-[#fbfbfb] p-4 space-y-2 text-xs">
                      <div className="flex justify-between text-[#4a4d50]">
                        <span>Base Plan / Invoice Amount</span>
                        <span className="font-semibold text-[#202223]">
                          {formatPkr(cardFeeBreakdown.baseAmount, true)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#4a4d50]">
                        <span>
                          Card Processing Fee (
                          {paymentConfig.cardFeeType === 'FIXED'
                            ? formatPkr(paymentConfig.cardFeeFixed)
                            : paymentConfig.cardFeeType === 'BOTH'
                              ? `${paymentConfig.cardFeePercent}% + ${formatPkr(paymentConfig.cardFeeFixed)}`
                              : `${paymentConfig.cardFeePercent}%`}
                          )
                        </span>
                        <span className="font-semibold text-[#202223]">
                          {formatPkr(cardFeeBreakdown.processingFeeAmount, true)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#e1e3e5] flex justify-between text-sm font-bold text-[#202223]">
                        <span>Total Card Charge</span>
                        <span>{formatPkr(cardFeeBreakdown.totalAmount, true)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-[#6d7175]">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Server-verified pricing powered by Creem. Your store activates automatically on payment completion.
                      </span>
                    </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <AdminButton type="button" variant="secondary" onClick={closeModal}>
                            Cancel
                          </AdminButton>
                          <AdminButton
                            type="button"
                            variant="primary"
                            loading={submittingCheckout}
                            onClick={() => handleProceedPayment()}
                            icon={<CreditCard className="w-3.5 h-3.5" />}
                          >
                            Continue to Creem Checkout
                          </AdminButton>
                        </div>
                      </div>
                    ) : (
                      /* Bank Transfer Details + Immediate Plan Activation / Invoice Proof Submission Form */
                      <div className="space-y-4">
                        {checkoutInvoice?.status === 'OBJECTION' &&
                          (checkoutInvoice.objectionReason ||
                            checkoutInvoice.proofs?.[0]?.objectionReason) && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 space-y-1">
                              <p className="font-bold">Platform Admin Objection</p>
                              <p>
                                {checkoutInvoice.objectionReason ||
                                  checkoutInvoice.proofs?.[0]?.objectionReason}
                              </p>
                            </div>
                          )}

                        <BankAccountDetailsBox
                          paymentConfig={paymentConfig}
                          amountLabel={
                            isPaygPlanCheckout
                              ? `${checkoutTargetPlan?.percentageRate ?? 0}% after 1 month`
                              : formatPkr(basePayableAmount, true)
                          }
                        />

                        {!checkoutInvoice && isPaygPlanCheckout && checkoutTargetPlan ? (
                          <div className="space-y-4">
                            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 space-y-1.5">
                              <p className="font-bold flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-amber-700" />
                                <span>No Upfront Payment or Screenshot Required</span>
                              </p>
                              <p>
                                Activating <strong>{checkoutTargetPlan.name}</strong> enables your store immediately without any upfront payment or receipt upload. Invoices are generated automatically after each 1-month cycle at{' '}
                                <strong>{checkoutTargetPlan.percentageRate ?? 0}%</strong> of your monthly order volume
                                {checkoutTargetPlan.minimumMonthlyFee &&
                                checkoutTargetPlan.minimumMonthlyFee > 0
                                  ? ` (minimum ${formatPkr(checkoutTargetPlan.minimumMonthlyFee)})`
                                  : ''}
                                , and must be paid to the bank details above within the{' '}
                                <strong>{checkoutTargetPlan.gracePeriodDays}-day grace period</strong> and approved by the admin or your store will be suspended.
                              </p>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                              <AdminButton type="button" variant="secondary" onClick={closeModal}>
                                Cancel
                              </AdminButton>
                              <AdminButton
                                type="button"
                                variant="primary"
                                disabled={!paymentConfig.bankTransferEnabled}
                                loading={submittingCheckout}
                                onClick={() => handleProceedPayment()}
                                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              >
                                Activate Pay-As-You-Go Plan
                              </AdminButton>
                            </div>
                          </div>
                        ) : (
                          <form
                            onSubmit={
                              checkoutInvoice ? handleUploadProof : handleProceedPayment
                            }
                            className="space-y-3 pt-1"
                          >
                            {!checkoutInvoice && checkoutTargetPlan && (
                              <div className="rounded-xl border border-neutral-200 bg-[#fbfbfb] p-3 text-xs text-[#4a4d50]">
                                Activating{' '}
                                <strong>{checkoutTargetPlan.name}</strong> enables your plan immediately and submits a{' '}
                                <strong>{formatPkr(basePayableAmount, true)}</strong> invoice with a{' '}
                                <strong>{checkoutTargetPlan.gracePeriodDays}-day</strong> grace period. Payment screenshot/receipt upload is required.
                              </div>
                            )}

                            <div>
                              <label className="block text-xs font-semibold text-[#202223] mb-1">
                                Upload Payment Screenshot / PDF Receipt{' '}
                                {checkoutInvoice ? '(Optional if explaining stance)' : '*'}
                              </label>
                              <input
                                type="file"
                                required={!checkoutInvoice}
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                                className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#e1e3e5] file:text-xs file:font-semibold file:bg-[#fbfbfb] hover:file:bg-neutral-100"
                              />
                              <p className="text-[10px] text-[#6d7175] mt-1">
                                JPG, PNG, WEBP, or PDF up to 10MB
                                {checkoutInvoice
                                  ? ` · Invoice ${checkoutInvoice.invoiceNumber}`
                                  : ''}
                              </p>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-[#202223] mb-1">
                                Transaction Reference / IBFT ID (Optional)
                              </label>
                              <input
                                type="text"
                                value={transactionRef}
                                onChange={(e) => setTransactionRef(e.target.value)}
                                placeholder="e.g. TXN-9941203"
                                className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg font-mono"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-[#202223] mb-1">
                                {checkoutInvoice?.status === 'OBJECTION'
                                  ? 'Explanation / Merchant Stance'
                                  : 'Transfer Note / Stance (Optional)'}
                              </label>
                              <textarea
                                rows={2}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder={
                                  checkoutInvoice?.status === 'OBJECTION'
                                    ? 'Respond to the admin objection or describe updated transfer proof'
                                    : 'Sender bank name or payment reference note'
                                }
                                className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                              />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                              <AdminButton
                                type="button"
                                variant="secondary"
                                onClick={closeModal}
                              >
                                Close
                              </AdminButton>
                              <AdminButton
                                type="submit"
                                variant="primary"
                                loading={
                                  checkoutInvoice ? uploadingProof : submittingCheckout
                                }
                                icon={
                                  checkoutInvoice ? (
                                    <Upload className="w-3.5 h-3.5" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )
                                }
                              >
                                {checkoutInvoice
                                  ? checkoutInvoice.status === 'OBJECTION'
                                    ? 'Resubmit for Review'
                                    : 'Submit Payment Proof'
                                  : 'Activate Plan & Submit Proof'}
                              </AdminButton>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
              </div>
            </div>
          </div>
        </AdminPortal>
      )}
    </div>
  );
}
