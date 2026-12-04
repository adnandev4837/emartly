'use client';

import React, { useState, useEffect, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Layers,
  Truck,
  Tag,
  Zap,
  AlertCircle,
  Sparkles,
  ChevronDown,
  Info,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import { AdminPageHeader, AdminSaveBar, useAdminToast } from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { DiscountCategory, DiscountMethod, DiscountValueType } from '@/types/discount';

export default function EditDiscountPage(props: { params: Promise<{ id: string }> }) {
  const params = use(props.params);
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const { showToast } = useAdminToast();

  // Primary Selection
  const [category, setCategory] = useState<DiscountCategory>('ORDER');
  const [method, setMethod] = useState<DiscountMethod>('CODE');

  // Basic Information
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Availability Condition (All discounts)
  const [availabilityCondition, setAvailabilityCondition] = useState<
    'ALWAYS' | 'PAYMENT_METHOD' | 'PRODUCT_TAG' | 'CUSTOMER_TAG' | 'SHIPPING_METHOD'
  >('ALWAYS');
  const [conditionProductTags, setConditionProductTags] = useState('');
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);
  const [enableShippingMethodCondition, setEnableShippingMethodCondition] = useState(false);
  const [selectedShippingMethods, setSelectedShippingMethods] = useState<string[]>([]);

  // Value Settings
  const [valueType, setValueType] = useState<DiscountValueType>('PERCENTAGE');
  const [value, setValue] = useState<number>(10);
  const [maximumDiscountAmount, setMaximumDiscountAmount] = useState<string>('');

  // Buy X Get Y specific state
  const [bxgyBuyQty, setBxgyBuyQty] = useState(2);
  const [bxgyGetQty, setBxgyGetQty] = useState(1);
  const [bxgyDiscountType, setBxgyDiscountType] = useState<'FREE' | 'PERCENTAGE' | 'AMOUNT'>('FREE');
  const [bxgyDiscountValue, setBxgyDiscountValue] = useState(100);

  // Targeting: Applicable & Exclusions
  const [appliesTo, setAppliesTo] = useState<
    'ALL' | 'PRODUCTS' | 'COLLECTIONS' | 'CATEGORIES' | 'TAGS'
  >('ALL');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [excludedProductIds, setExcludedProductIds] = useState<string[]>([]);
  const [applicableTags, setApplicableTags] = useState('');

  // Shipping Discount Settings
  const [shippingDiscountType, setShippingDiscountType] = useState<
    'FREE' | 'PERCENTAGE' | 'FIXED_AMOUNT'
  >('FREE');
  const [maxShippingDiscount, setMaxShippingDiscount] = useState<string>('');
  const [eligibleCountries, setEligibleCountries] = useState<string>('');

  // Minimum Purchase Requirements
  const [minimumRequirementType, setMinimumRequirementType] = useState<
    'NONE' | 'AMOUNT' | 'QUANTITY' | 'ELIGIBLE_QUANTITY'
  >('NONE');
  const [minimumRequirementValue, setMinimumRequirementValue] = useState<string>('');

  // Customer Eligibility
  const [customerEligibility, setCustomerEligibility] = useState<
    | 'ALL'
    | 'SPECIFIC_CUSTOMERS'
    | 'CUSTOMER_GROUPS'
    | 'NEW_CUSTOMERS'
    | 'RETURNING_CUSTOMERS'
    | 'LOGGED_IN'
    | 'GUEST'
    | 'COUNTRIES'
  >('ALL');
  const [customerTags, setCustomerTags] = useState('');

  // Usage Limits
  const [hasUsageLimit, setHasUsageLimit] = useState(false);
  const [usageLimit, setUsageLimit] = useState<string>('');
  const [oncePerCustomer, setOncePerCustomer] = useState(false);

  // Combinations
  const [combinesWithProductDiscounts, setCombinesWithProductDiscounts] = useState(false);
  const [combinesWithOrderDiscounts, setCombinesWithOrderDiscounts] = useState(false);
  const [combinesWithShippingDiscounts, setCombinesWithShippingDiscounts] = useState(true);

  // Dates & Status
  const [startsAt, setStartsAt] = useState<string>(new Date().toISOString().slice(0, 16));
  const [hasEndDate, setHasEndDate] = useState(false);
  const [endsAt, setEndsAt] = useState<string>('');
  const [isActive, setIsActive] = useState(true);

  // Loaded Options
  const [productsList, setProductsList] = useState<
    Array<{
      id: string;
      title: string;
      price?: number;
      priceRange?: { min: number; max: number; isRange?: boolean };
      variants?: Array<{ price: number }>;
    }>
  >([]);
  const [collectionsList, setCollectionsList] = useState<Array<{ id: string; title: string }>>([]);
  const [shippingMethodsList, setShippingMethodsList] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [paymentMethodsList, setPaymentMethodsList] = useState<
    Array<{ id: string; name: string; provider: string }>
  >([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState('');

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
          setShippingMethodsList((zones || []).flatMap((z: any) => z.methods || []));
        }
        if (payRes.ok) {
          const pays = await payRes.json();
          setPaymentMethodsList(Array.isArray(pays) ? pays : []);
        }

        if (discRes.ok) {
          const d = await discRes.json();
          setTitle(d.title || '');
          setDescription(d.description || '');
          setCategory(d.category || 'ORDER');
          setMethod(d.method || 'CODE');
          setCode(d.code || '');
          setValueType(d.valueType || d.type || 'PERCENTAGE');
          setValue(d.value || 0);
          setMaximumDiscountAmount(
            d.maximumDiscountAmount ? String(d.maximumDiscountAmount) : ''
          );
          setMinimumRequirementType(d.minimumRequirementType || 'NONE');
          setMinimumRequirementValue(
            d.minimumRequirementValue ? String(d.minimumRequirementValue) : ''
          );
          setAppliesTo(d.appliesTo || 'ALL');
          setIsActive(Boolean(d.isActive));

          if (d.category === 'SHIPPING') {
            if (d.valueType === 'FREE' || d.valueType === 'PERCENTAGE' || d.valueType === 'FIXED_AMOUNT') {
              setShippingDiscountType(d.valueType);
            }
          }

          if (d.configurationJson) {
            try {
              const cfg = JSON.parse(d.configurationJson);
              if (d.category === 'PRODUCT' && d.valueType === 'BUY_X_GET_Y') {
                if (cfg.buyQuantity) setBxgyBuyQty(cfg.buyQuantity);
                if (cfg.getQuantity) setBxgyGetQty(cfg.getQuantity);
                if (cfg.discountType) setBxgyDiscountType(cfg.discountType);
                if (cfg.discountValue !== undefined) setBxgyDiscountValue(cfg.discountValue);
              } else if (d.category === 'SHIPPING') {
                if (cfg.shippingDiscountType) setShippingDiscountType(cfg.shippingDiscountType);
                if (cfg.maxShippingDiscount) setMaxShippingDiscount(String(cfg.maxShippingDiscount));
                if (Array.isArray(cfg.shippingMethodIds) && cfg.shippingMethodIds.length > 0) {
                  setEnableShippingMethodCondition(true);
                  setSelectedShippingMethods(cfg.shippingMethodIds);
                }
              }
            } catch {
              // ignore invalid JSON
            }
          }

          if (Array.isArray(d.targets)) {
            setSelectedProductIds(
              d.targets.filter((t: any) => t.targetType === 'PRODUCT').map((t: any) => t.targetId)
            );
            setSelectedCollectionIds(
              d.targets
                .filter((t: any) => t.targetType === 'COLLECTION')
                .map((t: any) => t.targetId)
            );
            setExcludedProductIds(
              d.targets
                .filter((t: any) => t.targetType === 'EXCLUDED_PRODUCT')
                .map((t: any) => t.targetId)
            );
            const tagTargets = d.targets
              .filter((t: any) => t.targetType === 'TAG')
              .map((t: any) => t.targetId);
            if (tagTargets.length > 0) {
              setApplicableTags(tagTargets.join(', '));
            }
          }

          if (Array.isArray(d.conditions)) {
            const parseCond = (val: string) => {
              try {
                const parsed = JSON.parse(val);
                return Array.isArray(parsed) ? parsed : [String(parsed)];
              } catch {
                return [val];
              }
            };

            const payCond = d.conditions.find((c: any) => c.conditionType === 'PAYMENT_METHOD');
            const prodTagCond = d.conditions.find((c: any) => c.conditionType === 'PRODUCT_TAG');
            const custTagCond = d.conditions.find((c: any) => c.conditionType === 'CUSTOMER_TAG');
            const shipCond = d.conditions.find((c: any) => c.conditionType === 'SHIPPING_METHOD');
            const countryCond = d.conditions.find((c: any) => c.conditionType === 'COUNTRY');

            if (payCond) {
              setAvailabilityCondition('PAYMENT_METHOD');
              setSelectedPaymentMethods(parseCond(payCond.value));
            } else if (prodTagCond) {
              setAvailabilityCondition('PRODUCT_TAG');
              setConditionProductTags(parseCond(prodTagCond.value).join(', '));
            } else if (custTagCond && d.customerEligibility !== 'CUSTOMER_GROUPS') {
              setAvailabilityCondition('CUSTOMER_TAG');
              setCustomerTags(parseCond(custTagCond.value).join(', '));
            } else if (shipCond && d.category !== 'SHIPPING') {
              setAvailabilityCondition('SHIPPING_METHOD');
              setSelectedShippingMethods(parseCond(shipCond.value));
            }

            if (shipCond && d.category === 'SHIPPING') {
              setEnableShippingMethodCondition(true);
              setSelectedShippingMethods(parseCond(shipCond.value));
            }
            if (custTagCond) {
              setCustomerTags(parseCond(custTagCond.value).join(', '));
            }
            if (countryCond) {
              setEligibleCountries(parseCond(countryCond.value).join(', '));
            }
          }

          setCustomerEligibility(d.customerEligibility || 'ALL');
          setHasUsageLimit(Boolean(d.usageLimit));
          setUsageLimit(d.usageLimit ? String(d.usageLimit) : '');
          setOncePerCustomer(Boolean(d.oncePerCustomer));

          setCombinesWithProductDiscounts(Boolean(d.combinesWithProductDiscounts));
          setCombinesWithOrderDiscounts(Boolean(d.combinesWithOrderDiscounts));
          setCombinesWithShippingDiscounts(Boolean(d.combinesWithShippingDiscounts));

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

  const handleCategoryChange = (cat: DiscountCategory) => {
    setCategory(cat);
    if (cat === 'PRODUCT') {
      setValueType('PERCENTAGE');
      setCombinesWithProductDiscounts(false);
      setCombinesWithOrderDiscounts(true);
      setCombinesWithShippingDiscounts(true);
    } else if (cat === 'ORDER') {
      setValueType('PERCENTAGE');
      setCombinesWithProductDiscounts(true);
      setCombinesWithOrderDiscounts(false);
      setCombinesWithShippingDiscounts(true);
    } else if (cat === 'SHIPPING') {
      setValueType('FREE');
      setCombinesWithProductDiscounts(true);
      setCombinesWithOrderDiscounts(true);
      setCombinesWithShippingDiscounts(false);
    }
  };

  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCode(result);
    setIsDirty(true);
  };

  const toggleIdInList = (id: string, list: string[], setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (method === 'CODE' && !code.trim()) {
        throw new Error('Please enter a discount code.');
      }
      if (!title.trim()) {
        throw new Error('Please enter a discount title.');
      }

      const targets: Array<{ targetType: string; targetId: string }> = [];
      if (appliesTo === 'PRODUCTS') {
        selectedProductIds.forEach((id) => targets.push({ targetType: 'PRODUCT', targetId: id }));
      } else if (appliesTo === 'COLLECTIONS') {
        selectedCollectionIds.forEach((id) =>
          targets.push({ targetType: 'COLLECTION', targetId: id })
        );
      } else if (appliesTo === 'TAGS' && applicableTags.trim()) {
        applicableTags.split(',').forEach((tag) => {
          if (tag.trim()) targets.push({ targetType: 'TAG', targetId: tag.trim() });
        });
      }
      excludedProductIds.forEach((id) =>
        targets.push({ targetType: 'EXCLUDED_PRODUCT', targetId: id })
      );

      const conditions: Array<{ conditionType: string; operator: string; value: string }> = [];
      if (availabilityCondition === 'PAYMENT_METHOD' && selectedPaymentMethods.length > 0) {
        conditions.push({
          conditionType: 'PAYMENT_METHOD',
          operator: 'IN',
          value: JSON.stringify(selectedPaymentMethods),
        });
      }
      if (
        (availabilityCondition === 'SHIPPING_METHOD' ||
          (category === 'SHIPPING' && enableShippingMethodCondition)) &&
        selectedShippingMethods.length > 0
      ) {
        conditions.push({
          conditionType: 'SHIPPING_METHOD',
          operator: 'IN',
          value: JSON.stringify(selectedShippingMethods),
        });
      }
      if (
        (availabilityCondition === 'CUSTOMER_TAG' || customerEligibility === 'CUSTOMER_GROUPS') &&
        customerTags.trim()
      ) {
        conditions.push({
          conditionType: 'CUSTOMER_TAG',
          operator: 'IN',
          value: JSON.stringify(
            customerTags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          ),
        });
      }
      if (availabilityCondition === 'PRODUCT_TAG' && conditionProductTags.trim()) {
        const tags = conditionProductTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        if (tags.length > 0) {
          conditions.push({
            conditionType: 'PRODUCT_TAG',
            operator: 'IN',
            value: JSON.stringify(tags),
          });
          tags.forEach((tag) => targets.push({ targetType: 'TAG', targetId: tag }));
        }
      }
      if (category === 'SHIPPING' && eligibleCountries.trim()) {
        conditions.push({
          conditionType: 'COUNTRY',
          operator: 'IN',
          value: JSON.stringify(
            eligibleCountries
              .split(',')
              .map((c) => c.trim().toUpperCase())
              .filter(Boolean)
          ),
        });
      }

      let configurationJson: string | null = null;
      if (category === 'PRODUCT' && valueType === 'BUY_X_GET_Y') {
        configurationJson = JSON.stringify({
          buyQuantity: bxgyBuyQty,
          getQuantity: bxgyGetQty,
          discountType: bxgyDiscountType,
          discountValue: bxgyDiscountValue,
          buyTargetIds: selectedProductIds,
          getTargetIds: selectedProductIds,
        });
      } else if (category === 'SHIPPING') {
        configurationJson = JSON.stringify({
          shippingDiscountType,
          maxShippingDiscount: maxShippingDiscount ? Number(maxShippingDiscount) : null,
          shippingMethodIds: enableShippingMethodCondition ? selectedShippingMethods : [],
        });
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        method,
        code: method === 'CODE' ? code.trim().toUpperCase() : null,
        valueType: category === 'SHIPPING' ? shippingDiscountType : valueType,
        value: Number(value || 0),
        maximumDiscountAmount: maximumDiscountAmount ? Number(maximumDiscountAmount) : null,
        minimumPurchaseAmount:
          minimumRequirementType === 'AMOUNT' && minimumRequirementValue
            ? Number(minimumRequirementValue)
            : null,
        minimumQuantity:
          (minimumRequirementType === 'QUANTITY' ||
            minimumRequirementType === 'ELIGIBLE_QUANTITY') &&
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
        perCustomerLimit: 1,
        customerEligibility,
        combinesWithProductDiscounts,
        combinesWithOrderDiscounts,
        combinesWithShippingDiscounts,
        configurationJson,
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
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to update discount');
      }

      showToast('Changes saved', 'success');
      router.push(buildAdminHref('/admin/discounts'));
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error updating discount');
      showToast(err.message || 'Error updating discount', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex-1 w-full min-h-[calc(100vh-140px)] flex items-center justify-center">
        <Loader2
          className="w-8 h-8 animate-spin"
          style={{ color: 'var(--brand-primary, #1a1a1a)' }}
        />
      </div>
    );
  }

  const summaryValueText =
    category === 'SHIPPING'
      ? shippingDiscountType === 'FREE'
        ? 'Free shipping'
        : shippingDiscountType === 'PERCENTAGE'
          ? `${value || 0}% off shipping`
          : `$${Number(value || 0).toFixed(2)} off shipping`
      : valueType === 'BUY_X_GET_Y'
        ? `Buy ${bxgyBuyQty} get ${bxgyGetQty}`
        : valueType === 'PERCENTAGE'
          ? `${value || 0}% off`
          : valueType === 'FIXED_PRICE'
            ? `$${Number(value || 0).toFixed(2)} per item`
            : `$${Number(value || 0).toFixed(2)} off`;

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
        saving={loading}
        onSave={() => formRef.current?.requestSubmit()}
        onDiscard={() => window.location.reload()}
      />

      <AdminPageHeader
        title="Edit discount"
        subtitle="Update discount rules, availability conditions, and active dates."
      />

      {error && (
        <div className="p-3.5 bg-red-50 text-red-700 rounded-xl text-xs border border-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Form Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: Type, Method & Basics */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-2">
                  Discount type
                </label>
                <div className="inline-flex p-1 bg-[#f6f6f7] rounded-xl border border-[#e1e3e5] w-full">
                  {(
                    [
                      { id: 'ORDER', label: 'Order', icon: ShoppingBag },
                      { id: 'PRODUCT', label: 'Product', icon: Layers },
                      { id: 'SHIPPING', label: 'Shipping', icon: Truck },
                    ] as const
                  ).map((cat) => {
                    const Icon = cat.icon;
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(cat.id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-[#202223] shadow-2xs'
                            : 'text-[#6d7175] hover:text-[#202223]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-2">
                  Method
                </label>
                <div className="inline-flex p-1 bg-[#f6f6f7] rounded-xl border border-[#e1e3e5] w-full">
                  <button
                    type="button"
                    onClick={() => setMethod('CODE')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      method === 'CODE'
                        ? 'bg-white text-[#202223] shadow-2xs'
                        : 'text-[#6d7175] hover:text-[#202223]'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Discount code</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod('AUTOMATIC')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      method === 'AUTOMATIC'
                        ? 'bg-white text-[#202223] shadow-2xs'
                        : 'text-[#6d7175] hover:text-[#202223]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Automatic</span>
                  </button>
                </div>
              </div>
            </div>

            <div className={`grid grid-cols-1 ${method === 'CODE' ? 'sm:grid-cols-2' : ''} gap-4`}>
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Summer Sale 20%"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                  required
                />
              </div>

              {method === 'CODE' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-[#202223]">
                      Discount code
                    </label>
                    <div className="flex items-center gap-2.5">
                      {code.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(code.trim().toUpperCase());
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 1500);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6d7175] hover:text-[#202223] cursor-pointer"
                          title="Copy discount code"
                        >
                          {copiedCode ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={generateRandomCode}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--brand-secondary,#0284c7)] hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Generate</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="SUMMER20"
                    className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs font-mono uppercase text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                    required
                  />
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Availability Condition (All Discounts) */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#202223]">Condition (When)</h2>
              <p className="text-xs text-[#6d7175] mt-0.5">
                Choose when this discount is available at checkout.
              </p>
            </div>

            <div className="relative w-full">
              <select
                value={availabilityCondition}
                onChange={(e) => setAvailabilityCondition(e.target.value as any)}
                className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs font-medium text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
              >
                <option value="ALWAYS">Always</option>
                <option value="PAYMENT_METHOD">Selected payment methods</option>
                <option value="PRODUCT_TAG">Product tags</option>
                <option value="CUSTOMER_TAG">Customer tags</option>
                <option value="SHIPPING_METHOD">Selected shipping methods</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {availabilityCondition === 'PAYMENT_METHOD' && (
              paymentMethodsList.length === 0 ? (
                <p className="text-xs text-[#6d7175]">No payment methods configured yet.</p>
              ) : (
                <div className="max-h-44 overflow-y-auto border border-[#e1e3e5] rounded-xl divide-y divide-[#f1f2f4]">
                  {paymentMethodsList.map((pm) => (
                    <label
                      key={pm.id}
                      className="flex items-center justify-between px-3.5 py-2 hover:bg-[#fafafa] cursor-pointer text-xs"
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedPaymentMethods.includes(pm.id)}
                          onChange={() =>
                            toggleIdInList(pm.id, selectedPaymentMethods, setSelectedPaymentMethods)
                          }
                          className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                        />
                        <span className="font-medium text-[#202223]">{pm.name}</span>
                      </span>
                      <span className="text-[11px] text-[#6d7175] capitalize">
                        {pm.provider?.toLowerCase()}
                      </span>
                    </label>
                  ))}
                </div>
              )
            )}

            {availabilityCondition === 'PRODUCT_TAG' && (
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Product tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={conditionProductTags}
                  onChange={(e) => setConditionProductTags(e.target.value)}
                  placeholder="e.g. summer, bestseller, new-arrival"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                />
              </div>
            )}

            {availabilityCondition === 'CUSTOMER_TAG' && (
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Customer tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={customerTags}
                  onChange={(e) => setCustomerTags(e.target.value)}
                  placeholder="e.g. vip, wholesale, loyalty"
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                />
              </div>
            )}

            {availabilityCondition === 'SHIPPING_METHOD' && (
              shippingMethodsList.length === 0 ? (
                <p className="text-xs text-[#6d7175]">No shipping methods configured yet.</p>
              ) : (
                <div className="max-h-44 overflow-y-auto border border-[#e1e3e5] rounded-xl divide-y divide-[#f1f2f4]">
                  {shippingMethodsList.map((sm) => (
                    <label
                      key={sm.id}
                      className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#fafafa] cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={selectedShippingMethods.includes(sm.id)}
                        onChange={() =>
                          toggleIdInList(sm.id, selectedShippingMethods, setSelectedShippingMethods)
                        }
                        className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                      />
                      <span className="font-medium text-[#202223]">{sm.name}</span>
                    </label>
                  ))}
                </div>
              )
            )}
          </div>

          {/* Card 3: Discount Value */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#202223]">Discount value</h2>

            {category === 'SHIPPING' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                    Shipping discount type
                  </label>
                  <div className="relative">
                    <select
                      value={shippingDiscountType}
                      onChange={(e) => setShippingDiscountType(e.target.value as any)}
                      className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
                    >
                      <option value="FREE">Free shipping</option>
                      <option value="PERCENTAGE">Percentage off shipping</option>
                      <option value="FIXED_AMOUNT">Fixed amount off shipping</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {shippingDiscountType !== 'FREE' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                      {shippingDiscountType === 'PERCENTAGE' ? 'Percentage (%)' : 'Amount ($)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={value}
                      onChange={(e) => setValue(Number(e.target.value))}
                      className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                      Max shipping rate (optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={maxShippingDiscount}
                      onChange={(e) => setMaxShippingDiscount(e.target.value)}
                      placeholder="No cap"
                      className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                    Eligible countries (optional, comma-separated codes)
                  </label>
                  <input
                    type="text"
                    value={eligibleCountries}
                    onChange={(e) => setEligibleCountries(e.target.value)}
                    placeholder="e.g. US, CA, GB (leave empty for all countries)"
                    className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                  />
                </div>

                <div className="sm:col-span-2 pt-2 border-t border-[#f1f2f4] space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                      Applies to shipping methods
                    </label>
                    <div className="relative w-full">
                      <select
                        value={enableShippingMethodCondition ? 'SPECIFIC' : 'ALL'}
                        onChange={(e) =>
                          setEnableShippingMethodCondition(e.target.value === 'SPECIFIC')
                        }
                        className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
                      >
                        <option value="ALL">All shipping methods</option>
                        <option value="SPECIFIC">Specific shipping methods</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {enableShippingMethodCondition && (
                    shippingMethodsList.length === 0 ? (
                      <p className="text-xs text-[#6d7175]">No shipping methods configured yet.</p>
                    ) : (
                      <div className="max-h-44 overflow-y-auto border border-[#e1e3e5] rounded-xl divide-y divide-[#f1f2f4]">
                        {shippingMethodsList.map((sm) => (
                          <label
                            key={sm.id}
                            className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#fafafa] cursor-pointer text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={selectedShippingMethods.includes(sm.id)}
                              onChange={() =>
                                toggleIdInList(
                                  sm.id,
                                  selectedShippingMethods,
                                  setSelectedShippingMethods
                                )
                              }
                              className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                            />
                            <span className="font-medium text-[#202223]">{sm.name}</span>
                          </label>
                        ))}
                      </div>
                    )
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                      Value type
                    </label>
                    <div className="relative">
                      <select
                        value={valueType}
                        onChange={(e) => setValueType(e.target.value as DiscountValueType)}
                        className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
                      >
                        <option value="PERCENTAGE">Percentage (%)</option>
                        <option value="FIXED_AMOUNT">Fixed amount ($)</option>
                        {category === 'PRODUCT' && (
                          <>
                            <option value="FIXED_PRICE">Fixed item price ($)</option>
                            <option value="BUY_X_GET_Y">Buy X Get Y</option>
                          </>
                        )}
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {valueType !== 'BUY_X_GET_Y' && (
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                        {valueType === 'PERCENTAGE' ? 'Percentage (%)' : 'Amount ($)'}
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={valueType === 'PERCENTAGE' ? 100 : undefined}
                        step="0.01"
                        value={value}
                        onChange={(e) => setValue(Number(e.target.value))}
                        className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                        required
                      />
                    </div>
                  )}

                  {valueType === 'PERCENTAGE' && (
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                        Max discount cap ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={maximumDiscountAmount}
                        onChange={(e) => setMaximumDiscountAmount(e.target.value)}
                        placeholder="No cap"
                        className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:border-[#202223]"
                      />
                    </div>
                  )}
                </div>

                {category === 'PRODUCT' && valueType === 'BUY_X_GET_Y' && (
                  <div className="p-4 bg-[#f6f6f7] rounded-xl border border-[#e1e3e5] grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        Customer buys
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={bxgyBuyQty}
                        onChange={(e) => setBxgyBuyQty(Number(e.target.value))}
                        className="w-full px-3 py-1.5 bg-white border border-[#c9cccf] rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        Customer gets
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={bxgyGetQty}
                        onChange={(e) => setBxgyGetQty(Number(e.target.value))}
                        className="w-full px-3 py-1.5 bg-white border border-[#c9cccf] rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                        At discount
                      </label>
                      <div className="relative">
                        <select
                          value={bxgyDiscountType}
                          onChange={(e) => setBxgyDiscountType(e.target.value as any)}
                          className="w-full appearance-none pl-3 pr-8 py-1.5 bg-white border border-[#c9cccf] rounded-lg text-xs cursor-pointer"
                        >
                          <option value="FREE">Free</option>
                          <option value="PERCENTAGE">Percentage off</option>
                          <option value="AMOUNT">Fixed amount off</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                    {bxgyDiscountType !== 'FREE' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#202223] mb-1">
                          Value
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={bxgyDiscountValue}
                          onChange={(e) => setBxgyDiscountValue(Number(e.target.value))}
                          className="w-full px-3 py-1.5 bg-white border border-[#c9cccf] rounded-lg text-xs"
                        />
                      </div>
                    )}
                  </div>
                )}

                {category === 'PRODUCT' && (
                  <div className="pt-2 border-t border-[#f1f2f4] space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                        Applies to
                      </label>
                      <div className="relative w-full">
                        <select
                          value={appliesTo}
                          onChange={(e) => setAppliesTo(e.target.value as any)}
                          className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
                        >
                          <option value="ALL">All products</option>
                          <option value="PRODUCTS">Specific products</option>
                          <option value="COLLECTIONS">Specific collections</option>
                          <option value="TAGS">Product tags</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {appliesTo === 'PRODUCTS' && (
                      <div className="max-h-44 overflow-y-auto border border-[#e1e3e5] rounded-xl divide-y divide-[#f1f2f4]">
                        {productsList.map((prod) => (
                          <label
                            key={prod.id}
                            className="flex items-center justify-between px-3.5 py-2 hover:bg-[#fafafa] cursor-pointer text-xs"
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={selectedProductIds.includes(prod.id)}
                                onChange={() =>
                                  toggleIdInList(prod.id, selectedProductIds, setSelectedProductIds)
                                }
                                className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                              />
                              <span className="font-medium text-[#202223]">{prod.title}</span>
                            </span>
                            <span className="text-[#6d7175]">
                              {prod.priceRange
                                ? prod.priceRange.isRange
                                  ? `$${prod.priceRange.min.toFixed(2)} – $${prod.priceRange.max.toFixed(2)}`
                                  : `$${prod.priceRange.min.toFixed(2)}`
                                : `$${Number(prod.variants?.[0]?.price ?? prod.price ?? 0).toFixed(2)}`}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}

                    {appliesTo === 'COLLECTIONS' && (
                      <div className="max-h-44 overflow-y-auto border border-[#e1e3e5] rounded-xl divide-y divide-[#f1f2f4]">
                        {collectionsList.map((col) => (
                          <label
                            key={col.id}
                            className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#fafafa] cursor-pointer text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCollectionIds.includes(col.id)}
                              onChange={() =>
                                toggleIdInList(
                                  col.id,
                                  selectedCollectionIds,
                                  setSelectedCollectionIds
                                )
                              }
                              className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                            />
                            <span className="font-medium text-[#202223]">{col.title}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {appliesTo === 'TAGS' && (
                      <input
                        type="text"
                        value={applicableTags}
                        onChange={(e) => setApplicableTags(e.target.value)}
                        placeholder="Comma-separated tags (e.g. summer, clearance)"
                        className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Card 4: Requirements & Eligibility */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#202223]">Requirements & eligibility</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Minimum purchase requirements
                </label>
                <div className="relative">
                  <select
                    value={minimumRequirementType}
                    onChange={(e) => setMinimumRequirementType(e.target.value as any)}
                    className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
                  >
                    <option value="NONE">No minimum requirements</option>
                    <option value="AMOUNT">Minimum purchase amount ($)</option>
                    <option value="QUANTITY">Minimum quantity of items</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {minimumRequirementType !== 'NONE' && (
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                    {minimumRequirementType === 'AMOUNT' ? 'Minimum amount ($)' : 'Minimum items'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step={minimumRequirementType === 'AMOUNT' ? '0.01' : '1'}
                    value={minimumRequirementValue}
                    onChange={(e) => setMinimumRequirementValue(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Customer eligibility
                </label>
                <div className="relative">
                  <select
                    value={customerEligibility}
                    onChange={(e) => setCustomerEligibility(e.target.value as any)}
                    className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
                  >
                    <option value="ALL">All customers</option>
                    <option value="NEW_CUSTOMERS">New customers</option>
                    <option value="RETURNING_CUSTOMERS">Returning customers</option>
                    <option value="LOGGED_IN">Logged-in customers</option>
                    <option value="GUEST">Guest checkout</option>
                    <option value="CUSTOMER_GROUPS">Customer tags</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {customerEligibility === 'CUSTOMER_GROUPS' && (
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                    Customer tags
                  </label>
                  <input
                    type="text"
                    value={customerTags}
                    onChange={(e) => setCustomerTags(e.target.value)}
                    placeholder="vip, wholesale"
                    className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                  />
                </div>
              )}
            </div>

            {category === 'PRODUCT' && (
              <details className="pt-2 border-t border-[#f1f2f4] group">
                <summary className="flex items-center justify-between text-xs font-semibold text-[#6d7175] hover:text-[#202223] cursor-pointer list-none">
                  <span>Excluded products (optional)</span>
                  <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
                </summary>
                <div className="pt-3 max-h-40 overflow-y-auto border border-[#e1e3e5] rounded-xl divide-y divide-[#f1f2f4] mt-2">
                  {productsList.map((prod) => (
                    <label
                      key={prod.id}
                      className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#fafafa] cursor-pointer text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={excludedProductIds.includes(prod.id)}
                        onChange={() =>
                          toggleIdInList(prod.id, excludedProductIds, setExcludedProductIds)
                        }
                        className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                      />
                      <span className="text-[#202223]">{prod.title}</span>
                    </label>
                  ))}
                </div>
              </details>
            )}
          </div>

          {/* Card 5: Combinations */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-[#202223]">Combinations</h2>
              <p className="text-xs text-[#6d7175] mt-0.5">
                Choose which other discount types this discount can be combined with.
              </p>
            </div>
            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={combinesWithProductDiscounts}
                  onChange={(e) => setCombinesWithProductDiscounts(e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Product discounts</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={combinesWithOrderDiscounts}
                  onChange={(e) => setCombinesWithOrderDiscounts(e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Order discounts</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={combinesWithShippingDiscounts}
                  onChange={(e) => setCombinesWithShippingDiscounts(e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Shipping discounts</span>
              </label>
            </div>
          </div>

          {/* Card 6: Usage Limits */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#202223]">Usage limits</h2>
            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasUsageLimit}
                  onChange={(e) => setHasUsageLimit(e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Limit number of times this discount can be used in total</span>
              </label>

              {hasUsageLimit && (
                <div className="pl-6">
                  <input
                    type="number"
                    min="1"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    placeholder="e.g. 100"
                    className="w-full sm:w-48 px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                  />
                </div>
              )}

              <label className="flex items-center gap-2.5 text-xs text-[#202223] cursor-pointer">
                <input
                  type="checkbox"
                  checked={oncePerCustomer}
                  onChange={(e) => setOncePerCustomer(e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                />
                <span>Limit to one use per customer</span>
              </label>
            </div>
          </div>

          {/* Card 7: Active Dates */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#202223]">Active dates</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                  Start date & time
                </label>
                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                  required
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#202223] mb-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEndDate}
                    onChange={(e) => setHasEndDate(e.target.checked)}
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)]"
                  />
                  <span>Set end date</span>
                </label>
                {hasEndDate && (
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Right Sidebar: Status & Summary */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
          {/* Status Card */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-semibold text-[#202223]">Status</h2>
              <div className="relative group inline-flex items-center">
                <Info className="w-3.5 h-3.5 text-[#8c9196] hover:text-[#202223] cursor-help transition-colors" />
                <div className="absolute right-0 bottom-full mb-2 w-56 px-3 py-2 bg-[#1a1a1a] text-white text-[11px] leading-relaxed font-medium rounded-lg shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-white/10">
                  {isActive
                    ? 'Discount can be applied based on its schedule.'
                    : 'Discount is saved as inactive.'}
                </div>
              </div>
            </div>

            <div className="relative w-full">
              <select
                value={isActive ? 'ACTIVE' : 'DISABLED'}
                onChange={(e) => {
                  setIsActive(e.target.value === 'ACTIVE');
                  setIsDirty(true);
                }}
                className="w-full appearance-none pl-3.5 pr-9 py-2 border border-[#c9cccf] rounded-xl text-xs font-medium text-[#202223] bg-white focus:outline-none focus:border-[#202223] cursor-pointer"
              >
                <option value="ACTIVE">Active</option>
                <option value="DISABLED">Disabled</option>
              </select>
              <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6d7175] uppercase tracking-wider">
                Summary
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#f3f4f6] text-[#202223] capitalize">
                {category.toLowerCase()}
              </span>
            </div>

            <div>
              <p className="text-sm font-bold text-[#202223] truncate">
                {title.trim() || 'Untitled discount'}
              </p>
              <p className="text-xs font-mono text-[#6d7175] mt-0.5">
                {method === 'CODE'
                  ? code.trim().toUpperCase() || 'NO CODE YET'
                  : 'Automatic at checkout'}
              </p>
            </div>

            <ul className="space-y-2 pt-3 border-t border-[#f1f2f4] text-xs text-[#4a4a4a]">
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Value</span>
                <span className="font-semibold text-[#202223]">{summaryValueText}</span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Minimum</span>
                <span className="font-medium text-[#202223]">
                  {minimumRequirementType === 'NONE'
                    ? 'None'
                    : minimumRequirementType === 'AMOUNT'
                      ? `$${minimumRequirementValue || 0}`
                      : `${minimumRequirementValue || 0} items`}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Eligibility</span>
                <span className="font-medium text-[#202223] capitalize">
                  {customerEligibility.replace(/_/g, ' ').toLowerCase()}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-[#6d7175]">Usage limit</span>
                <span className="font-medium text-[#202223]">
                  {hasUsageLimit && usageLimit ? `${usageLimit} total` : 'Unlimited'}
                  {oncePerCustomer ? ' · 1/customer' : ''}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </form>
  );
}
