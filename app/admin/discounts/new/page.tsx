'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  Percent,
  DollarSign,
  Gift,
  HelpCircle,
  AlertCircle,
  Check,
} from 'lucide-react';
import { DiscountCategory, DiscountMethod, DiscountValueType } from '@/types/discount';

export default function NewDiscountPage() {
  const router = useRouter();

  // Primary Selection
  const [category, setCategory] = useState<DiscountCategory>('ORDER');
  const [method, setMethod] = useState<DiscountMethod>('CODE');

  // Basic Information
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');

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
  const [appliesTo, setAppliesTo] = useState<'ALL' | 'PRODUCTS' | 'COLLECTIONS' | 'CATEGORIES' | 'TAGS'>('ALL');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [excludedProductIds, setExcludedProductIds] = useState<string[]>([]);
  const [applicableTags, setApplicableTags] = useState('');

  // Payment Method Conditions (Order discounts)
  const [enablePaymentCondition, setEnablePaymentCondition] = useState(false);
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);

  // Shipping Method Conditions (Order discounts)
  const [enableShippingMethodCondition, setEnableShippingMethodCondition] = useState(false);
  const [selectedShippingMethods, setSelectedShippingMethods] = useState<string[]>([]);

  // Shipping Discount Settings (Shipping category)
  const [shippingDiscountType, setShippingDiscountType] = useState<'FREE' | 'PERCENTAGE' | 'FIXED_AMOUNT'>('FREE');
  const [maxShippingDiscount, setMaxShippingDiscount] = useState<string>('');
  const [eligibleCountries, setEligibleCountries] = useState<string>('');

  // Minimum Purchase Requirements
  const [minimumRequirementType, setMinimumRequirementType] = useState<'NONE' | 'AMOUNT' | 'QUANTITY' | 'ELIGIBLE_QUANTITY'>('NONE');
  const [minimumRequirementValue, setMinimumRequirementValue] = useState<string>('');

  // Customer Eligibility
  const [customerEligibility, setCustomerEligibility] = useState<
    'ALL' | 'SPECIFIC_CUSTOMERS' | 'CUSTOMER_GROUPS' | 'NEW_CUSTOMERS' | 'RETURNING_CUSTOMERS' | 'LOGGED_IN' | 'GUEST' | 'COUNTRIES'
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

  // Dates
  const [startsAt, setStartsAt] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );
  const [hasEndDate, setHasEndDate] = useState(false);
  const [endsAt, setEndsAt] = useState<string>('');

  // Loaded Options
  const [productsList, setProductsList] = useState<Array<{ id: string; title: string; price: number }>>([]);
  const [collectionsList, setCollectionsList] = useState<Array<{ id: string; title: string }>>([]);
  const [shippingMethodsList, setShippingMethodsList] = useState<Array<{ id: string; name: string }>>([]);
  const [paymentMethodsList, setPaymentMethodsList] = useState<Array<{ id: string; name: string; provider: string }>>([]);

  const [loading, setLoading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState('');

  // Fetch available products, collections, shipping methods, and payment methods
  useEffect(() => {
    async function loadResources() {
      try {
        const [prodRes, colRes, shipRes, payRes] = await Promise.all([
          fetch('/api/admin/products'),
          fetch('/api/admin/collections'),
          fetch('/api/admin/shipping/zones'),
          fetch('/api/admin/payments'),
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
      } catch (err) {
        console.error('Error loading resources', err);
      }
    }
    loadResources();
  }, []);

  // Sync category change with defaults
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

  // Generate random code helper
  const generateRandomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCode(result);
  };

  // Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (method === 'CODE' && !code.trim()) {
        throw new Error('Please enter a discount code.');
      }
      if (!title.trim()) {
        throw new Error('Please enter a discount title or campaign name.');
      }

      // Build Targets
      const targets: Array<{ targetType: string; targetId: string }> = [];
      if (appliesTo === 'PRODUCTS') {
        selectedProductIds.forEach((id) => targets.push({ targetType: 'PRODUCT', targetId: id }));
      } else if (appliesTo === 'COLLECTIONS') {
        selectedCollectionIds.forEach((id) => targets.push({ targetType: 'COLLECTION', targetId: id }));
      } else if (appliesTo === 'TAGS' && applicableTags.trim()) {
        applicableTags.split(',').forEach((tag) => {
          if (tag.trim()) targets.push({ targetType: 'TAG', targetId: tag.trim() });
        });
      }

      // Exclusions
      excludedProductIds.forEach((id) => targets.push({ targetType: 'EXCLUDED_PRODUCT', targetId: id }));

      // Build Conditions
      const conditions: Array<{ conditionType: string; operator: string; value: string }> = [];

      // Payment method condition
      if (category === 'ORDER' && enablePaymentCondition && selectedPaymentMethods.length > 0) {
        conditions.push({
          conditionType: 'PAYMENT_METHOD',
          operator: 'IN',
          value: JSON.stringify(selectedPaymentMethods),
        });
      }

      // Shipping method condition for Order discount
      if (category === 'ORDER' && enableShippingMethodCondition && selectedShippingMethods.length > 0) {
        conditions.push({
          conditionType: 'SHIPPING_METHOD',
          operator: 'IN',
          value: JSON.stringify(selectedShippingMethods),
        });
      }

      // Customer tags condition
      if (customerEligibility === 'CUSTOMER_GROUPS' && customerTags.trim()) {
        conditions.push({
          conditionType: 'CUSTOMER_TAG',
          operator: 'IN',
          value: JSON.stringify(customerTags.split(',').map((t) => t.trim())),
        });
      }

      // Shipping category country restriction
      if (category === 'SHIPPING' && eligibleCountries.trim()) {
        conditions.push({
          conditionType: 'COUNTRY',
          operator: 'IN',
          value: JSON.stringify(eligibleCountries.split(',').map((c) => c.trim().toUpperCase())),
        });
      }

      // Configuration JSON for Buy X Get Y or Shipping discount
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
          shippingMethodIds: selectedShippingMethods,
        });
      }

      const payload = {
        title,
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
        perCustomerLimit: oncePerCustomer ? 1 : 1,
        customerEligibility,
        combinesWithProductDiscounts,
        combinesWithOrderDiscounts,
        combinesWithShippingDiscounts,
        configurationJson,
        isActive: true,
        targets,
        conditions,
      };

      const res = await fetch('/api/admin/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create discount');
      }

      router.push('/admin/discounts');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error creating discount');
    } finally {
      setLoading(false);
    }
  };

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
      {/* Top Navigation & Action Header */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/discounts"
            className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create Discount</h1>
            <p className="text-xs text-gray-500">Configure promotional terms, rules, and combinations</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-xl text-xs border border-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. DISCOUNT CATEGORY PICKER */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">1. Select Discount Category</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'ORDER',
              title: 'Order Discount',
              desc: 'Discount on total subtotal, COD deals, or shipping-method triggers',
              icon: ShoppingBag,
            },
            {
              id: 'PRODUCT',
              title: 'Product Discount',
              desc: 'Discount on specific items, collections, fixed price, or Buy X Get Y',
              icon: Layers,
            },
            {
              id: 'SHIPPING',
              title: 'Shipping Discount',
              desc: 'Free shipping or percentage/fixed discount on delivery rates',
              icon: Truck,
            },
          ].map((cat) => {
            const Icon = cat.icon;
            const isSelected = category === cat.id;
            return (
              <div
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id as DiscountCategory)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/40 text-emerald-950 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-emerald-700 font-bold" />}
                </div>
                <h3 className="font-bold text-xs mt-3">{cat.title}</h3>
                <p className="text-[11px] text-gray-500 mt-1 leading-snug">{cat.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. DISCOUNT METHOD PICKER */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">2. Select Discount Method</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div
            onClick={() => setMethod('CODE')}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              method === 'CODE'
                ? 'border-emerald-600 bg-emerald-50/40 text-emerald-950'
                : 'border-gray-200 hover:border-gray-300 text-gray-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${method === 'CODE' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-xs">Discount Code</h3>
                <p className="text-[11px] text-gray-500">Customers enter a coupon code at checkout</p>
              </div>
            </div>
          </div>

          <div
            onClick={() => setMethod('AUTOMATIC')}
            className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
              method === 'AUTOMATIC'
                ? 'border-emerald-600 bg-emerald-50/40 text-emerald-950'
                : 'border-gray-200 hover:border-gray-300 text-gray-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${method === 'AUTOMATIC' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-xs">Automatic Discount</h3>
                <p className="text-[11px] text-gray-500">Applied automatically when conditions are satisfied</p>
              </div>
            </div>
          </div>
        </div>

        {/* Code Input (if Code method) */}
        {method === 'CODE' && (
          <div className="pt-2 space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-semibold text-gray-700">Discount Code *</label>
              <button
                type="button"
                onClick={generateRandomCode}
                className="text-xs text-emerald-700 hover:text-emerald-800 font-semibold"
              >
                Generate random code
              </button>
            </div>
            <input
              type="text"
              required={method === 'CODE'}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. SUMMER20, WELCOME10, FREESHIP"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 uppercase font-mono font-bold focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            <p className="text-[11px] text-gray-400">Customers will enter this code at checkout.</p>
          </div>
        )}

        {/* Title */}
        <div className="pt-2">
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            {method === 'AUTOMATIC' ? 'Title * (Shown in order summary)' : 'Campaign / Internal Title *'}
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              category === 'ORDER'
                ? 'e.g. 5% Cash on Delivery Discount, 10% Off Entire Order'
                : category === 'PRODUCT'
                ? 'e.g. Buy 2 Get 1 Free, 20% Off Silk Dresses'
                : 'e.g. Free Express Worldwide Shipping'
            }
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Description (Optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Special weekend promotion for verified customers"
            className="w-full px-3.5 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* 3. VALUE & DISCOUNT CONFIGURATION */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">3. Discount Value & Calculation</h2>

        {category === 'PRODUCT' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-2">Discount Value Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'PERCENTAGE', label: 'Percentage' },
                  { id: 'FIXED_AMOUNT', label: 'Fixed Amount' },
                  { id: 'FIXED_PRICE', label: 'Fixed Price / Item' },
                  { id: 'BUY_X_GET_Y', label: 'Buy X Get Y' },
                ].map((vt) => (
                  <button
                    key={vt.id}
                    type="button"
                    onClick={() => setValueType(vt.id as DiscountValueType)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      valueType === vt.id
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {vt.label}
                  </button>
                ))}
              </div>
            </div>

            {valueType === 'BUY_X_GET_Y' ? (
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Customer buys (Qty)</label>
                    <input
                      type="number"
                      min="1"
                      value={bxgyBuyQty}
                      onChange={(e) => setBxgyBuyQty(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Customer gets (Qty)</label>
                    <input
                      type="number"
                      min="1"
                      value={bxgyGetQty}
                      onChange={(e) => setBxgyGetQty(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">At a discounted value</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'FREE', label: '100% Free' },
                      { id: 'PERCENTAGE', label: '% Percentage Off' },
                      { id: 'AMOUNT', label: '$ Amount Off' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBxgyDiscountType(opt.id as any)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium border ${
                          bxgyDiscountType === opt.id
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-gray-700 border-gray-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {bxgyDiscountType !== 'FREE' && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Discount Amount / %</label>
                    <input
                      type="number"
                      value={bxgyDiscountValue}
                      onChange={(e) => setBxgyDiscountValue(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {valueType === 'PERCENTAGE'
                      ? 'Discount Percentage (%)'
                      : valueType === 'FIXED_PRICE'
                      ? 'Fixed Unit Price ($)'
                      : 'Fixed Amount Off ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 font-bold focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                {valueType === 'PERCENTAGE' && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Max Discount Cap ($ Optional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={maximumDiscountAmount}
                      onChange={(e) => setMaximumDiscountAmount(e.target.value)}
                      placeholder="e.g. 50.00"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {category === 'ORDER' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setValueType('PERCENTAGE')}
                className={`py-2 px-4 rounded-lg text-xs font-semibold border ${
                  valueType === 'PERCENTAGE'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                }`}
              >
                Percentage (%)
              </button>
              <button
                type="button"
                onClick={() => setValueType('FIXED_AMOUNT')}
                className={`py-2 px-4 rounded-lg text-xs font-semibold border ${
                  valueType === 'FIXED_AMOUNT'
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-gray-50 text-gray-700 border-gray-200'
                }`}
              >
                Fixed Amount ($)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {valueType === 'PERCENTAGE' ? 'Discount Percentage (%)' : 'Discount Amount ($)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 font-bold focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>

              {valueType === 'PERCENTAGE' && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Maximum Discount Amount ($ Cap)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={maximumDiscountAmount}
                    onChange={(e) => setMaximumDiscountAmount(e.target.value)}
                    placeholder="e.g. 50.00"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {category === 'SHIPPING' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {[
                { id: 'FREE', label: 'Free Shipping' },
                { id: 'PERCENTAGE', label: 'Percentage Off Shipping' },
                { id: 'FIXED_AMOUNT', label: 'Fixed Amount Off Shipping' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setShippingDiscountType(st.id as any)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                    shippingDiscountType === st.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-gray-50 text-gray-700 border-gray-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {shippingDiscountType !== 'FREE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    {shippingDiscountType === 'PERCENTAGE' ? 'Discount Percentage (%)' : 'Amount Off ($)'}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 font-bold focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Max Shipping Discount ($ Cap)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={maxShippingDiscount}
                    onChange={(e) => setMaxShippingDiscount(e.target.value)}
                    placeholder="e.g. 15.00"
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. APPLIES TO & EXCLUSIONS (Product and Order discounts) */}
      {(category === 'PRODUCT' || category === 'ORDER') && (
        <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-gray-900">4. Applicable Products & Collections</h2>

          <div className="space-y-2">
            {[
              { id: 'ALL', label: 'All Products in store' },
              { id: 'PRODUCTS', label: 'Specific Products' },
              { id: 'COLLECTIONS', label: 'Specific Collections' },
              { id: 'TAGS', label: 'Products matching selected tags' },
            ].map((opt) => (
              <label key={opt.id} className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
                <input
                  type="radio"
                  name="appliesTo"
                  checked={appliesTo === opt.id}
                  onChange={() => setAppliesTo(opt.id as any)}
                  className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="font-medium">{opt.label}</span>
              </label>
            ))}
          </div>

          {/* Specific Products List */}
          {appliesTo === 'PRODUCTS' && (
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
              <span className="text-xs font-semibold text-gray-700 block">Select Eligible Products:</span>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-2">
                {productsList.map((prod) => (
                  <label key={prod.id} className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(prod.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedProductIds([...selectedProductIds, prod.id]);
                        } else {
                          setSelectedProductIds(selectedProductIds.filter((id) => id !== prod.id));
                        }
                      }}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <span>{prod.title} (${prod.price.toFixed(2)})</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Specific Collections List */}
          {appliesTo === 'COLLECTIONS' && (
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
              <span className="text-xs font-semibold text-gray-700 block">Select Eligible Collections:</span>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-2">
                {collectionsList.map((col) => (
                  <label key={col.id} className="flex items-center gap-2 text-xs text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCollectionIds.includes(col.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedCollectionIds([...selectedCollectionIds, col.id]);
                        } else {
                          setSelectedCollectionIds(selectedCollectionIds.filter((id) => id !== col.id));
                        }
                      }}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    <span>{col.title}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {appliesTo === 'TAGS' && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Comma-separated Tags</label>
              <input
                type="text"
                value={applicableTags}
                onChange={(e) => setApplicableTags(e.target.value)}
                placeholder="e.g. VIP, clearance, silk"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
              />
            </div>
          )}

          {/* Excluded Products */}
          <div className="pt-2 border-t border-gray-100">
            <span className="text-xs font-semibold text-gray-700 block mb-2">Excluded Products (Optional):</span>
            <div className="max-h-36 overflow-y-auto space-y-1 pr-2 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
              {productsList.map((prod) => (
                <label key={prod.id} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={excludedProductIds.includes(prod.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setExcludedProductIds([...excludedProductIds, prod.id]);
                      } else {
                        setExcludedProductIds(excludedProductIds.filter((id) => id !== prod.id));
                      }
                    }}
                    className="w-3.5 h-3.5 text-rose-600 rounded"
                  />
                  <span>Exclude: {prod.title}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. CUSTOM FEATURE: PAYMENT METHOD CONDITION (Order discounts) */}
      {category === 'ORDER' && (
        <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm font-bold text-gray-900">
                  Payment Method-Based Order Discount (Custom Rule)
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Apply this order discount only when the customer selects a specific payment method at checkout (e.g. Cash on Delivery or Bank Transfer).
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enablePaymentCondition}
                onChange={(e) => setEnablePaymentCondition(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {enablePaymentCondition && (
            <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-3">
              <span className="text-xs font-semibold text-emerald-950 block">Select Eligible Payment Methods:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                      <span className="font-medium">{pm.name}</span>
                    </label>
                  ))}
              </div>
              <p className="text-[11px] text-emerald-800">
                This discount will dynamically apply whenever the customer chooses any of the selected payment methods at checkout.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 6. CUSTOM FEATURE: SHIPPING METHOD CONDITION (Order discounts) */}
      {category === 'ORDER' && (
        <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-700" />
                <h2 className="text-sm font-bold text-gray-900">
                  Shipping Method-Based Order Discount (Custom Rule)
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Reduces product order subtotal when a specific shipping method (e.g. Standard Ground or Express) is selected.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enableShippingMethodCondition}
                onChange={(e) => setEnableShippingMethodCondition(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {enableShippingMethodCondition && (
            <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-200 space-y-3">
              <span className="text-xs font-semibold text-blue-950 block">Select Trigger Shipping Methods:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                      <span className="font-medium">{sm.name}</span>
                    </label>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. MINIMUM PURCHASE REQUIREMENTS */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">5. Minimum Purchase Requirements</h2>
        <div className="space-y-2">
          {[
            { id: 'NONE', label: 'No minimum requirements' },
            { id: 'AMOUNT', label: 'Minimum purchase amount ($)' },
            { id: 'QUANTITY', label: 'Minimum quantity of items' },
            { id: 'ELIGIBLE_QUANTITY', label: 'Minimum quantity of eligible products' },
          ].map((req) => (
            <label key={req.id} className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
              <input
                type="radio"
                name="minRequirement"
                checked={minimumRequirementType === req.id}
                onChange={() => setMinimumRequirementType(req.id as any)}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-medium">{req.label}</span>
            </label>
          ))}
        </div>

        {minimumRequirementType !== 'NONE' && (
          <div className="pt-2 max-w-xs">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {minimumRequirementType === 'AMOUNT' ? 'Minimum Amount ($)' : 'Minimum Item Count'}
            </label>
            <input
              type="number"
              step={minimumRequirementType === 'AMOUNT' ? '0.01' : '1'}
              min="0"
              value={minimumRequirementValue}
              onChange={(e) => setMinimumRequirementValue(e.target.value)}
              placeholder={minimumRequirementType === 'AMOUNT' ? 'e.g. 100.00' : 'e.g. 3'}
              className="w-full px-3.5 py-2 border border-gray-200 rounded-lg text-xs font-bold text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>
        )}
      </div>

      {/* 8. CUSTOMER ELIGIBILITY */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">6. Customer Eligibility</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {[
            { id: 'ALL', label: 'Everyone (All customers & guests)' },
            { id: 'NEW_CUSTOMERS', label: 'First-time customers only' },
            { id: 'RETURNING_CUSTOMERS', label: 'Returning customers only' },
            { id: 'LOGGED_IN', label: 'Logged-in registered members' },
            { id: 'GUEST', label: 'Guest checkouts only' },
            { id: 'CUSTOMER_GROUPS', label: 'Customers with specific tags (VIP)' },
          ].map((el) => (
            <label key={el.id} className="flex items-center gap-2 text-gray-800 cursor-pointer bg-gray-50 p-2.5 rounded-lg border border-gray-200/80">
              <input
                type="radio"
                name="customerEligibility"
                checked={customerEligibility === el.id}
                onChange={() => setCustomerEligibility(el.id as any)}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-medium">{el.label}</span>
            </label>
          ))}
        </div>

        {customerEligibility === 'CUSTOMER_GROUPS' && (
          <div className="pt-2">
            <label className="block text-xs font-medium text-gray-700 mb-1">Customer Tags (Comma-separated)</label>
            <input
              type="text"
              value={customerTags}
              onChange={(e) => setCustomerTags(e.target.value)}
              placeholder="e.g. VIP, wholesale, loyalty"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
            />
          </div>
        )}
      </div>

      {/* 9. USAGE LIMITS */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">7. Usage Limits</h2>

        <div className="space-y-3">
          <label className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={hasUsageLimit}
              onChange={(e) => setHasUsageLimit(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span className="font-medium">Limit number of times this discount can be used in total</span>
          </label>

          {hasUsageLimit && (
            <div className="pl-6 max-w-xs">
              <input
                type="number"
                min="1"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="e.g. 500"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={oncePerCustomer}
              onChange={(e) => setOncePerCustomer(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span className="font-medium">Limit to one use per customer / email address</span>
          </label>
        </div>
      </div>

      {/* 10. COMBINATIONS */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-gray-900">8. Discount Combinations (Shopify-Engine)</h2>
        <p className="text-xs text-gray-500">
          Control which categories of promotions can combine with this discount on the same order.
        </p>

        <div className="space-y-2 pt-2">
          <label className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={combinesWithProductDiscounts}
              onChange={(e) => setCombinesWithProductDiscounts(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Can combine with <strong>Product discounts</strong></span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={combinesWithOrderDiscounts}
              onChange={(e) => setCombinesWithOrderDiscounts(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Can combine with <strong>Order discounts</strong></span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              checked={combinesWithShippingDiscounts}
              onChange={(e) => setCombinesWithShippingDiscounts(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
            <span>Can combine with <strong>Shipping discounts</strong></span>
          </label>
        </div>
      </div>

      {/* 11. ACTIVE DATES */}
      <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-gray-900">9. Active Dates & Scheduling</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Start Date and Time *</label>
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
              <span>Set end date and expiration</span>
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
