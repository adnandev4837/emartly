'use client';

import React, { useState, useEffect, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AdminSaveBar } from '@/components/admin/ui';
import {
  ArrowLeft,
  Save,
  Tag,
  Zap,
  ShoppingBag,
  Layers,
  Truck,
  CreditCard,
  Users,
  Calendar,
  AlertCircle,
  Check,
} from 'lucide-react';
import { DiscountCategory, DiscountMethod, DiscountValueType } from '@/types/discount';

export default function EditDiscountPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = use(props.params);
  const router = useRouter();

  // Basic info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DiscountCategory>('ORDER');
  const [method, setMethod] = useState<DiscountMethod>('CODE');
  const [code, setCode] = useState('');
  const [valueType, setValueType] = useState<DiscountValueType>('PERCENTAGE');
  const [value, setValue] = useState<number>(0);
  const [maximumDiscountAmount, setMaximumDiscountAmount] = useState<string>('');
  const [minimumRequirementType, setMinimumRequirementType] = useState<
    'NONE' | 'AMOUNT' | 'QUANTITY' | 'ELIGIBLE_QUANTITY'
  >('NONE');
  const [minimumRequirementValue, setMinimumRequirementValue] = useState<string>('');
  const [appliesTo, setAppliesTo] = useState<
    'ALL' | 'PRODUCTS' | 'COLLECTIONS' | 'CATEGORIES' | 'TAGS'
  >('ALL');

  // Targeting & Exclusions
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [excludedProductIds, setExcludedProductIds] = useState<string[]>([]);
  const [applicableTags, setApplicableTags] = useState('');

  // Payment & Shipping Conditions
  const [enablePaymentCondition, setEnablePaymentCondition] = useState(false);
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);
  const [enableShippingMethodCondition, setEnableShippingMethodCondition] = useState(false);
  const [selectedShippingMethods, setSelectedShippingMethods] = useState<string[]>([]);

  // Eligibility & Limits
  const [customerEligibility, setCustomerEligibility] = useState<string>('ALL');
  const [customerTags, setCustomerTags] = useState('');
  const [hasUsageLimit, setHasUsageLimit] = useState(false);
  const [usageLimit, setUsageLimit] = useState<string>('');
  const [oncePerCustomer, setOncePerCustomer] = useState(false);

  // Combinations
  const [combinesWithProductDiscounts, setCombinesWithProductDiscounts] = useState(false);
  const [combinesWithOrderDiscounts, setCombinesWithOrderDiscounts] = useState(false);
  const [combinesWithShippingDiscounts, setCombinesWithShippingDiscounts] = useState(false);

  // Dates
  const [startsAt, setStartsAt] = useState<string>('');
  const [hasEndDate, setHasEndDate] = useState(false);
  const [endsAt, setEndsAt] = useState<string>('');
  const [isActive, setIsActive] = useState(true);

  // Loaded Options
  const [productsList, setProductsList] = useState<Array<{ id: string; title: string; price: number }>>([]);
  const [collectionsList, setCollectionsList] = useState<Array<{ id: string; title: string }>>([]);
  const [shippingMethodsList, setShippingMethodsList] = useState<Array<{ id: string; name: string }>>([]);
  const [paymentMethodsList, setPaymentMethodsList] = useState<Array<{ id: string; name: string; provider: string }>>([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState('');

  // Load resources & discount
  useEffect(() => {
    async function loadData() {
      try {
        const [prodRes, colRes, shipRes, payRes, discRes] = await Promise.all([
          fetch('/api/admin/products'),
          fetch('/api/admin/collections'),
          fetch('/api/admin/shipping/zones'),
          fetch('/api/admin/payments'),
          fetch(`/api/admin/discounts/${params.id}`),
        ]);

        if (prodRes.ok) {
          const prods = await prodRes.json();
          setProductsList(prods.products || (Array.isArray(prods) ? prods : []));
        }

        if (colRes.ok) {
          const cols = await colRes.json();
          setCollectionsList(Array.isArray(cols) ? cols : []);
        }

        if (shipRes.ok) {
          const zones = await shipRes.json();
          const methods = (zones || []).flatMap((z: any) => z.methods || []);
          setShippingMethodsList(methods);
        }

        if (payRes.ok) {
          const pays = await payRes.json();
          setPaymentMethodsList(Array.isArray(pays) ? pays : []);
        }

        if (discRes.ok) {
          const d = await discRes.json();
          setTitle(d.title);
          setDescription(d.description || '');
          setCategory(d.category);
          setMethod(d.method);
          setCode(d.code || '');
          setValueType(d.valueType || d.type);
          setValue(d.value || 0);
          setMaximumDiscountAmount(d.maximumDiscountAmount ? String(d.maximumDiscountAmount) : '');
          setMinimumRequirementType(d.minimumRequirementType || 'NONE');
          setMinimumRequirementValue(
            d.minimumRequirementValue ? String(d.minimumRequirementValue) : ''
          );
          setAppliesTo(d.appliesTo || 'ALL');
          setIsActive(d.isActive);

          // Targets
          if (d.targets) {
            const prodIds = d.targets
              .filter((t: any) => t.targetType === 'PRODUCT')
              .map((t: any) => t.targetId);
            setSelectedProductIds(prodIds);

            const colIds = d.targets
              .filter((t: any) => t.targetType === 'COLLECTION')
              .map((t: any) => t.targetId);
            setSelectedCollectionIds(colIds);

            const excIds = d.targets
              .filter((t: any) => t.targetType === 'EXCLUDED_PRODUCT')
              .map((t: any) => t.targetId);
            setExcludedProductIds(excIds);
          }

          // Conditions
          if (d.conditions) {
            const payCond = d.conditions.find((c: any) => c.conditionType === 'PAYMENT_METHOD');
            if (payCond) {
              setEnablePaymentCondition(true);
              try {
                setSelectedPaymentMethods(JSON.parse(payCond.value));
              } catch {
                setSelectedPaymentMethods([payCond.value]);
              }
            }

            const shipCond = d.conditions.find((c: any) => c.conditionType === 'SHIPPING_METHOD');
            if (shipCond) {
              setEnableShippingMethodCondition(true);
              try {
                setSelectedShippingMethods(JSON.parse(shipCond.value));
              } catch {
                setSelectedShippingMethods([shipCond.value]);
              }
            }

            const tagCond = d.conditions.find((c: any) => c.conditionType === 'CUSTOMER_TAG');
            if (tagCond) {
              try {
                setCustomerTags(JSON.parse(tagCond.value).join(', '));
              } catch {
                setCustomerTags(tagCond.value);
              }
            }
          }

          // Customer eligibility & limits
          setCustomerEligibility(d.customerEligibility || 'ALL');
          setHasUsageLimit(Boolean(d.usageLimit));
          setUsageLimit(d.usageLimit ? String(d.usageLimit) : '');
          setOncePerCustomer(Boolean(d.oncePerCustomer));

          // Combinations
          setCombinesWithProductDiscounts(Boolean(d.combinesWithProductDiscounts));
          setCombinesWithOrderDiscounts(Boolean(d.combinesWithOrderDiscounts));
          setCombinesWithShippingDiscounts(Boolean(d.combinesWithShippingDiscounts));

          // Dates
          if (d.startsAt) {
            setStartsAt(new Date(d.startsAt).toISOString().slice(0, 16));
          }
          if (d.endsAt) {
            setHasEndDate(true);
            setEndsAt(new Date(d.endsAt).toISOString().slice(0, 16));
          }
        }
      } catch (err: any) {
        setError(err.message || 'Error loading discount');
      } finally {
        setInitialLoading(false);
      }
    }

    loadData();
  }, [params.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (method === 'CODE' && !code.trim()) {
        throw new Error('Please enter a discount code.');
      }
      if (!title.trim()) {
        throw new Error('Please enter a title.');
      }

      // Build Targets
      const targets: Array<{ targetType: string; targetId: string }> = [];
      if (appliesTo === 'PRODUCTS') {
        selectedProductIds.forEach((id) => targets.push({ targetType: 'PRODUCT', targetId: id }));
      } else if (appliesTo === 'COLLECTIONS') {
        selectedCollectionIds.forEach((id) => targets.push({ targetType: 'COLLECTION', targetId: id }));
      }
      excludedProductIds.forEach((id) => targets.push({ targetType: 'EXCLUDED_PRODUCT', targetId: id }));

      // Build Conditions
      const conditions: Array<{ conditionType: string; operator: string; value: string }> = [];
      if (category === 'ORDER' && enablePaymentCondition && selectedPaymentMethods.length > 0) {
        conditions.push({
          conditionType: 'PAYMENT_METHOD',
          operator: 'IN',
          value: JSON.stringify(selectedPaymentMethods),
        });
      }
      if (category === 'ORDER' && enableShippingMethodCondition && selectedShippingMethods.length > 0) {
        conditions.push({
          conditionType: 'SHIPPING_METHOD',
          operator: 'IN',
          value: JSON.stringify(selectedShippingMethods),
        });
      }
      if (customerEligibility === 'CUSTOMER_GROUPS' && customerTags.trim()) {
        conditions.push({
          conditionType: 'CUSTOMER_TAG',
          operator: 'IN',
          value: JSON.stringify(customerTags.split(',').map((t) => t.trim())),
        });
      }

      const payload = {
        title,
        description: description.trim() || undefined,
        category,
        method,
        code: method === 'CODE' ? code.trim().toUpperCase() : null,
        valueType,
        value: Number(value || 0),
        maximumDiscountAmount: maximumDiscountAmount ? Number(maximumDiscountAmount) : null,
        minimumPurchaseAmount:
          minimumRequirementType === 'AMOUNT' && minimumRequirementValue
            ? Number(minimumRequirementValue)
            : null,
        minimumQuantity:
          (minimumRequirementType === 'QUANTITY' || minimumRequirementType === 'ELIGIBLE_QUANTITY') &&
          minimumRequirementValue
            ? Number(minimumRequirementValue)
            : null,
        minimumRequirementType,
        minimumRequirementValue: minimumRequirementValue ? Number(minimumRequirementValue) : 0,
        appliesTo,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: hasEndDate && endsAt ? new Date(endsAt).toISOString() : null,
        usageLimit: hasUsageLimit && usageLimit ? Number(usageLimit) : null,
        oncePerCustomer,
        customerEligibility,
        combinesWithProductDiscounts,
        combinesWithOrderDiscounts,
        combinesWithShippingDiscounts,
        isActive,
        targets,
        conditions,
      };

      const res = await fetch(`/api/admin/discounts/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update discount');
      }

      router.push(`/admin/discounts/${params.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error updating discount');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading discount settings...</div>;
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onInput={() => setIsDirty(true)}
      onChange={() => setIsDirty(true)}
      className="max-w-4xl mx-auto space-y-6 pb-20"
    >
      <AdminSaveBar
        isDirty={isDirty}
        saving={loading}
        onSave={() => formRef.current?.requestSubmit()}
        onDiscard={() => window.location.reload()}
      />
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Link
            href={`/admin/discounts/${params.id}`}
            className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Discount</h1>
            <p className="text-xs text-gray-500">Update campaign parameters and rules</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-xl text-xs border border-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Basic Settings */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">Basic Information</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Discount Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 font-medium"
            />
          </div>

          {method === 'CODE' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Coupon Code *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm font-mono font-bold uppercase text-gray-900"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Description (Optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2 border border-gray-200 rounded-lg text-xs"
          />
        </div>

        <div className="pt-2 flex items-center gap-2">
          <input
            type="checkbox"
            id="isActive"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 text-emerald-600 rounded"
          />
          <label htmlFor="isActive" className="text-xs font-semibold text-gray-800 cursor-pointer">
            Discount is active and eligible for redemption
          </label>
        </div>
      </div>

      {/* Value */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">Discount Value</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Value {valueType === 'PERCENTAGE' ? '(%)' : '($)'}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Max Discount Cap ($ Optional)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={maximumDiscountAmount}
              onChange={(e) => setMaximumDiscountAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm"
            />
          </div>
        </div>
      </div>

      {/* Payment Method Conditions for Order Discount */}
      {category === 'ORDER' && (
        <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-700" />
                <span>Payment Method Condition</span>
              </h2>
              <p className="text-xs text-gray-500">Apply order discount when customer chooses specific payment method</p>
            </div>
            <input
              type="checkbox"
              checked={enablePaymentCondition}
              onChange={(e) => setEnablePaymentCondition(e.target.checked)}
              className="w-5 h-5 text-emerald-600 rounded"
            />
          </div>

          {enablePaymentCondition && (
            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-2">
              <span className="text-xs font-semibold text-emerald-950 block">Eligible Payment Gateways:</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'COD', name: 'Cash on Delivery (COD)' },
                  { id: 'BANK_TRANSFER', name: 'Bank Wire Transfer' },
                  { id: 'STRIPE', name: 'Credit/Debit Card (Stripe)' },
                  { id: 'PAYPAL', name: 'PayPal' },
                  ...paymentMethodsList.map((pm) => ({ id: pm.provider, name: pm.name })),
                ]
                  .filter((v, i, a) => a.findIndex((t) => t.id === v.id) === i)
                  .map((pm) => (
                    <label key={pm.id} className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer bg-white p-2.5 rounded-lg border border-gray-200">
                      <input
                        type="checkbox"
                        checked={selectedPaymentMethods.includes(pm.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPaymentMethods([...selectedPaymentMethods, pm.id]);
                          } else {
                            setSelectedPaymentMethods(selectedPaymentMethods.filter((id) => id !== pm.id));
                          }
                        }}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                      <span>{pm.name}</span>
                    </label>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Shipping Method Conditions for Order Discount */}
      {category === 'ORDER' && (
        <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-700" />
                <span>Shipping Method Condition</span>
              </h2>
              <p className="text-xs text-gray-500">Apply order discount when customer chooses specific shipping method</p>
            </div>
            <input
              type="checkbox"
              checked={enableShippingMethodCondition}
              onChange={(e) => setEnableShippingMethodCondition(e.target.checked)}
              className="w-5 h-5 text-blue-600 rounded"
            />
          </div>

          {enableShippingMethodCondition && (
            <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200 space-y-2">
              <span className="text-xs font-semibold text-blue-950 block">Eligible Delivery Methods:</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'default-standard', name: 'Standard Ground Delivery' },
                  ...shippingMethodsList.map((m) => ({ id: m.id, name: m.name })),
                ]
                  .filter((v, i, a) => a.findIndex((t) => t.id === v.id) === i)
                  .map((sm) => (
                    <label key={sm.id} className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer bg-white p-2.5 rounded-lg border border-gray-200">
                      <input
                        type="checkbox"
                        checked={selectedShippingMethods.includes(sm.id) || selectedShippingMethods.includes(sm.name)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedShippingMethods([...selectedShippingMethods, sm.id, sm.name]);
                          } else {
                            setSelectedShippingMethods(
                              selectedShippingMethods.filter((id) => id !== sm.id && id !== sm.name)
                            );
                          }
                        }}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span>{sm.name}</span>
                    </label>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Combinations & Usage Limits */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">Combinations & Limits</h2>

        <div className="space-y-2 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={combinesWithProductDiscounts}
              onChange={(e) => setCombinesWithProductDiscounts(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Can combine with <strong>Product discounts</strong></span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={combinesWithOrderDiscounts}
              onChange={(e) => setCombinesWithOrderDiscounts(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Can combine with <strong>Order discounts</strong></span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={combinesWithShippingDiscounts}
              onChange={(e) => setCombinesWithShippingDiscounts(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Can combine with <strong>Shipping discounts</strong></span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={oncePerCustomer}
              onChange={(e) => setOncePerCustomer(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Limit to one use per customer</span>
          </label>
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">Active Dates</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Start Date and Time</label>
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 mb-1 cursor-pointer">
              <input
                type="checkbox"
                checked={hasEndDate}
                onChange={(e) => setHasEndDate(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <span>Set end date</span>
            </label>
            {hasEndDate && (
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
              />
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
