'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useCart } from '@/components/storefront/CartContext';
import StorefrontLink from '@/components/storefront/StorefrontLink';
import { useStorefrontHref } from '@/components/storefront/StorefrontRouteContext';
import {
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  HelpCircle,
  CreditCard as CreditCardIcon,
  X,
  AlertCircle,
  Zap,
  Tag,
} from 'lucide-react';

interface ShippingMethodOption {
  id: string;
  name: string;
  type: string;
  description?: string | null;
  deliveryEstimate?: string | null;
  price: number;
  originalPrice?: number;
  isFree?: boolean;
  minOrderValue?: number | null;
  maxOrderValue?: number | null;
}

interface PaymentMethodOption {
  id: string;
  name: string;
  type: string;
  provider: string;
  description?: string | null;
  instructions?: string | null;
  extraFee: number;
  minOrderAmount?: number | null;
  maxOrderAmount?: number | null;
}

export default function CheckoutPage() {
  const router = useRouter();
  const buildHref = useStorefrontHref();
  const { cart, refreshCart, applyDiscount, removeDiscount, isLoading: cartLoading } = useCart();

  // Dynamic Shipping Countries from configured active shipping zones
  const [availableCountries, setAvailableCountries] = useState<Array<{ code: string; name: string }>>([]);

  // Store information & currency
  const [storeInfo, setStoreInfo] = useState<{
    storeName: string;
    currency: string;
    currencySymbol: string;
  }>({
    storeName: 'Store',
    currency: 'PKR',
    currencySymbol: 'Rs',
  });

  // Dynamic Checkout Branding & Field Rules from Admin Settings
  const [checkoutConfig, setCheckoutConfig] = useState<{
    storeLogoUrl?: string | null;
    accentColor: string;
    buttonColor: string;
    buttonTextColor: string;
    requirePhone: boolean;
    requireCompany: boolean;
    requireAddress2: boolean;
    enableOrderNotes: boolean;
    enableDiscountCodes: boolean;
    enableTermsCheck: boolean;
    termsText?: string | null;
  }>({
    storeLogoUrl: null,
    accentColor: '#005BD3',
    buttonColor: '#005BD3',
    buttonTextColor: '#FFFFFF',
    requirePhone: false,
    requireCompany: false,
    requireAddress2: false,
    enableOrderNotes: true,
    enableDiscountCodes: true,
    enableTermsCheck: false,
    termsText: '',
  });
  const [orderNotes, setOrderNotes] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Customer Contact & Delivery Form
  const [formData, setFormData] = useState({
    email: '',
    subscribeNewsletter: false,
    countryCode: 'PK',
    countryName: 'Pakistan',
    firstName: '',
    lastName: '',
    company: '',
    address1: '',
    address2: '',
    city: '',
    postalCode: '',
    phone: '',
    saveInfo: false,
  });

  // Dynamic Shipping & Payment Methods
  const [shippingMethods, setShippingMethods] = useState<ShippingMethodOption[]>([]);
  const [selectedShippingMethodId, setSelectedShippingMethodId] = useState<string>('');
  const [shippingLoading, setShippingLoading] = useState(false);

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>('');
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Credit Card Form Data
  const [cardDetails, setCardDetails] = useState({
    cardNumber: '•••• •••• •••• 4242',
    expDate: '12/28',
    cvv: '123',
    cardholderName: 'John Doe',
  });

  // Billing Address Toggle
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [billingData, setBillingData] = useState({
    firstName: '',
    lastName: '',
    company: '',
    address1: '',
    address2: '',
    city: '',
    postalCode: '',
    countryCode: 'PK',
  });

  // Mobile Order Summary Expand/Collapse
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  // Promo code
  const [discountCodeInput, setDiscountCodeInput] = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);
  const [discountError, setDiscountError] = useState('');

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (cart !== null) {
      setInitialLoading(false);
    }
  }, [cart]);

  // 1. Fetch store settings, currency & dynamic shipping zone countries
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/checkout/config');
        if (res.ok) {
          const data = await res.json();
          if (data.checkoutConfig) {
            setCheckoutConfig((prev) => ({
              ...prev,
              ...data.checkoutConfig,
            }));
          }
          if (data.storeSettings) {
            setStoreInfo({
              storeName: data.storeSettings.storeName || 'Store',
              currency: data.storeSettings.currency || 'PKR',
              currencySymbol: data.storeSettings.currencySymbol || 'Rs',
            });
          }
          if (data.shippingCountries && data.shippingCountries.length > 0) {
            setAvailableCountries(data.shippingCountries);
            setFormData((prev) => {
              const matched = data.shippingCountries.find(
                (c: any) => c.code === prev.countryCode
              );
              if (matched) {
                return { ...prev, countryName: matched.name };
              }
              return {
                ...prev,
                countryCode: data.shippingCountries[0].code,
                countryName: data.shippingCountries[0].name,
              };
            });
          }
        }
      } catch (err) { }
    }
    loadConfig();
  }, []);

  // 2. Pre-fill customer info if logged in
  useEffect(() => {
    async function loadCustomer() {
      try {
        const res = await fetch('/api/auth/customer/profile');
        if (res.ok) {
          const data = await res.json();
          if (data.customer) {
            setFormData((prev) => ({
              ...prev,
              email: data.customer.email || prev.email,
              firstName: data.customer.firstName || prev.firstName,
              lastName: data.customer.lastName || prev.lastName,
              phone: data.customer.phone || prev.phone,
            }));
          }
        }
      } catch (e) { }
    }
    loadCustomer();
  }, []);

  // 3. Fetch Shipping Methods for selected country & subtotal
  useEffect(() => {
    if (!cart) return;
    let isCancelled = false;

    async function fetchShipping() {
      setShippingLoading(true);
      try {
        const res = await fetch('/api/shipping/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryCode: formData.countryCode,
            subtotal: cart?.subtotal || 0,
          }),
        });
        if (res.ok && !isCancelled) {
          const data = await res.json();
          const methods: ShippingMethodOption[] = data.methods || [];
          setShippingMethods(methods);
          if (methods.length > 0) {
            setSelectedShippingMethodId((prevId) => {
              if (methods.some((m) => m.id === prevId)) return prevId;
              return methods[0].id;
            });
          } else {
            setSelectedShippingMethodId('');
          }
        }
      } catch (e) {
        console.error('Error fetching shipping', e);
      } finally {
        if (!isCancelled) {
          setShippingLoading(false);
        }
      }
    }
    fetchShipping();

    return () => {
      isCancelled = true;
    };
  }, [formData.countryCode, cart?.subtotal, cart?.discountAmount]);

  // 4. Fetch Payment Methods for selected country & subtotal
  useEffect(() => {
    if (!cart) return;
    async function fetchPayments() {
      setPaymentLoading(true);
      try {
        const res = await fetch('/api/payments/eligible', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryCode: formData.countryCode,
            orderAmount: (cart?.subtotal || 0) - (cart?.discountAmount || 0),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const methods: PaymentMethodOption[] = data.methods || [];
          setPaymentMethods(methods);
          if (methods.length > 0) {
            // Prefer COD if available like in the screenshot, else first
            const codMethod = methods.find((m) => m.type === 'COD');
            if (codMethod) {
              setSelectedPaymentMethodId(codMethod.id);
            } else if (!methods.some((m) => m.id === selectedPaymentMethodId)) {
              setSelectedPaymentMethodId(methods[0].id);
            }
          } else {
            setSelectedPaymentMethodId('');
          }
        }
      } catch (e) {
        console.error('Error fetching payments', e);
      } finally {
        setPaymentLoading(false);
      }
    }
    fetchPayments();
  }, [formData.countryCode, cart?.subtotal, cart?.discountAmount]);

  // Form Field Change Handler
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    const found = availableCountries.find((c) => c.code === code);
    setFormData((prev) => ({
      ...prev,
      countryCode: code,
      countryName: found ? found.name : code,
    }));
  };

  // Discount code handlers
  const handleApplyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountCodeInput.trim()) return;
    setDiscountLoading(true);
    setDiscountError('');
    try {
      await applyDiscount(discountCodeInput.trim());
      setDiscountCodeInput('');
    } catch (err: any) {
      setDiscountError(err.message || 'Invalid promotional code');
    } finally {
      setDiscountLoading(false);
    }
  };

  const handleRemoveDiscount = async () => {
    try {
      await removeDiscount();
    } catch (err) { }
  };

  // Dynamic Authoritative Server-Side Pricing & Discount Recalculation
  const [pricing, setPricing] = useState<any>(null);
  const [pricingLoading, setPricingLoading] = useState(false);

  useEffect(() => {
    if (!cart || !cart.token || cart.items.length === 0) return;

    let isMounted = true;
    async function recalculate() {
      if (!cart || !cart.token) return;
      const cartToken = cart.token;
      const discountCode = cart.discountCode;

      setPricingLoading(true);
      try {
        const res = await fetch('/api/checkout/pricing', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cartToken,
            countryCode: formData.countryCode,
            countryName: formData.countryName,
            city: formData.city,
            shippingMethodId: selectedShippingMethodId || undefined,
            paymentMethodId: selectedPaymentMethodId || undefined,
            discountCode,
            email: formData.email,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.pricing) {
            setPricing(data.pricing);
          }
        }
      } catch (err) {
        console.error('Error calculating dynamic pricing:', err);
      } finally {
        if (isMounted) setPricingLoading(false);
      }
    }

    recalculate();
    return () => {
      isMounted = false;
    };
  }, [
    cart?.token,
    cart?.subtotal,
    cart?.discountCode,
    formData.countryCode,
    formData.email,
    formData.city,
    selectedShippingMethodId,
    selectedPaymentMethodId,
  ]);

  // Calculations derived from authoritative discount engine
  const currentShipping = shippingMethods.find((m) => m.id === selectedShippingMethodId);
  const currentPayment = paymentMethods.find((m) => m.id === selectedPaymentMethodId);

  const subtotal = pricing ? pricing.subtotal : cart?.subtotal || 0;
  const productDiscountAmount = pricing ? pricing.productDiscountAmount : 0;
  const orderDiscountAmount = pricing ? pricing.orderDiscountAmount : 0;
  const paymentDiscountAmount = pricing ? pricing.paymentDiscountAmount : 0;
  const shippingMethodOrderDiscountAmount = pricing ? pricing.shippingMethodOrderDiscountAmount : 0;
  const totalDiscountAmount = pricing ? pricing.totalDiscountAmount : (cart?.discountAmount || 0);

  const originalShippingCost = pricing
    ? pricing.originalShippingFee
    : currentShipping
    ? currentShipping.price
    : 0;
  const shippingDiscountAmount = pricing ? pricing.shippingDiscountAmount : 0;
  const finalShippingCost = pricing
    ? pricing.finalShippingFee
    : Math.max(0, originalShippingCost - shippingDiscountAmount);

  const paymentFee = pricing ? pricing.paymentExtraFee : currentPayment?.extraFee || 0;
  const taxes = pricing ? pricing.taxAmount : cart?.taxAmount || 0;
  const finalTotal = pricing
    ? pricing.totalPrice
    : Math.max(0, subtotal - totalDiscountAmount + finalShippingCost + paymentFee + taxes);
  const appliedDiscounts: any[] = pricing?.appliedDiscounts || ((cart as any)?.appliedDiscounts || []);

  // Formatter matching screenshot: Rs 7,100.00
  const formatMoney = (amount: number) => {
    const symbol = storeInfo.currencySymbol || 'Rs';
    const formattedNum = Number(amount || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${symbol} ${formattedNum}`;
  };

  // Order Submission
  const handleCompleteOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) return;
    setFormError('');

    if (!formData.email.trim()) {
      return setFormError('Please enter your email or mobile phone number.');
    }
    if (!formData.lastName.trim()) {
      return setFormError('Please enter your last name.');
    }
    if (checkoutConfig.requireCompany && !formData.company.trim()) {
      return setFormError('Please enter your company name.');
    }
    if (!formData.address1.trim()) {
      return setFormError('Please enter your delivery street address.');
    }
    if (checkoutConfig.requireAddress2 && !formData.address2.trim()) {
      return setFormError('Please enter your apartment, suite, or unit.');
    }
    if (!formData.city.trim()) {
      return setFormError('Please enter your city.');
    }
    if (checkoutConfig.requirePhone && !formData.phone.trim()) {
      return setFormError('Please enter your phone number.');
    }
    if (checkoutConfig.enableTermsCheck && !agreedToTerms) {
      return setFormError('Please agree to the terms and conditions to complete your order.');
    }
    if (!shippingLoading && shippingMethods.length === 0) {
      return setFormError(
        `Shipping is currently not available for ${formData.countryName || formData.countryCode}. Please choose a supported delivery address.`
      );
    }

    setIsSubmitting(true);

    try {
      const payload = {
        cartToken: cart.token,
        email: formData.email,
        phone: formData.phone || undefined,
        notes: checkoutConfig.enableOrderNotes && orderNotes.trim() ? orderNotes.trim() : undefined,
        shippingAddress: {
          firstName: formData.firstName || 'Customer',
          lastName: formData.lastName,
          company: formData.company || undefined,
          address1: formData.address1,
          address2: formData.address2 || undefined,
          city: formData.city,
          state: formData.city, // fallback to city if no state field
          postalCode: formData.postalCode || '00000',
          country: formData.countryName,
          countryCode: formData.countryCode,
          phone: formData.phone || undefined,
        },
        billingAddress: billingSameAsShipping
          ? {
            firstName: formData.firstName || 'Customer',
            lastName: formData.lastName,
            company: formData.company || undefined,
            address1: formData.address1,
            address2: formData.address2 || undefined,
            city: formData.city,
            state: formData.city,
            postalCode: formData.postalCode || '00000',
            country: formData.countryName,
            countryCode: formData.countryCode,
          }
          : {
            firstName: billingData.firstName || 'Customer',
            lastName: billingData.lastName || formData.lastName,
            company: billingData.company || undefined,
            address1: billingData.address1 || formData.address1,
            address2: billingData.address2 || undefined,
            city: billingData.city || formData.city,
            state: billingData.city || formData.city,
            postalCode: billingData.postalCode || formData.postalCode || '00000',
            country:
              availableCountries.find((c) => c.code === billingData.countryCode)?.name ||
              formData.countryName,
            countryCode: billingData.countryCode,
          },
        shippingMethod: currentShipping
          ? {
            id: currentShipping.id,
            title: currentShipping.name,
            rate: currentShipping.price,
            deliveryEstimate: currentShipping.deliveryEstimate || undefined,
          }
          : {
            title: 'shipping',
            rate: 0,
          },
        paymentMethod: currentPayment
          ? {
            id: currentPayment.id,
            provider: currentPayment.provider,
            name: currentPayment.name,
            extraFee: currentPayment.extraFee,
            instructions: currentPayment.instructions || undefined,
            cardBrand: currentPayment.type === 'CARD' ? 'Visa' : undefined,
            cardNumberLast4: currentPayment.type === 'CARD' ? '4242' : undefined,
          }
          : {
            provider: 'COD',
            name: 'Cash on Delivery (COD)',
          },
      };

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete order.');
      }

      await refreshCart();
      router.push(buildHref(`/order-confirmation/${encodeURIComponent(data.order.orderNumber)}`));
    } catch (err: any) {
      setFormError(err.message || 'An error occurred during order submission.');
      setIsSubmitting(false);
    }
  };

  // Empty cart fallback only if cart has loaded and confirmed empty
  if (!initialLoading && !cartLoading && cart && cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-500">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900">Your cart is empty</h2>
          <p className="text-sm text-gray-500">
            Add some products to your cart before proceeding to checkout.
          </p>
          <StorefrontLink
            href="/collections/all"
            className="inline-block px-6 py-3 bg-[#005BD3] hover:bg-[#004BB3] text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Return to store
          </StorefrontLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#111111] font-sans antialiased flex flex-col">
      {/* Shopify Signature Checkout Top Bar: Logo aligned with Form start, Cart aligned with Summary end */}
      <header className="border-b border-gray-200 bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 flex justify-end px-4 sm:px-6 lg:pl-8 lg:pr-14 py-3.5">
            <div className="max-w-[580px] w-full flex items-center justify-between">
              <StorefrontLink href="/" className="inline-flex items-center">
                {checkoutConfig.storeLogoUrl ? (
                  <img
                    src={checkoutConfig.storeLogoUrl}
                    alt={storeInfo.storeName}
                    className="h-9 max-w-[180px] object-contain"
                  />
                ) : (
                  <span className="text-xl font-bold tracking-tight text-gray-900">
                    {storeInfo.storeName}
                  </span>
                )}
              </StorefrontLink>

              <StorefrontLink
                href="/cart"
                aria-label="Back to cart"
                title="Back to cart"
                style={{ color: checkoutConfig.accentColor }}
                className="lg:hidden inline-flex items-center p-2 -mr-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <ShoppingBag className="w-5 h-5" />
              </StorefrontLink>
            </div>
          </div>

          <div className="hidden lg:flex lg:col-span-5 items-center px-6 lg:pl-10 xl:pl-12 lg:pr-8 py-3.5">
            <div className="max-w-[420px] w-full flex items-center justify-end">
              <StorefrontLink
                href="/cart"
                aria-label="Back to cart"
                title="Back to cart"
                style={{ color: checkoutConfig.accentColor }}
                className="inline-flex items-center p-2 -mr-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <ShoppingBag className="w-5 h-5" />
              </StorefrontLink>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Collapsible Order Summary Banner (Shopify Signature) */}
      <div className="lg:hidden bg-[#F5F5F5] border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => setShowMobileSummary(!showMobileSummary)}
            className="flex items-center gap-2 text-[#005BD3] font-medium"
          >
            <ShoppingBag className="w-4 h-4 text-gray-700" />
            <span className="text-gray-900">
              {showMobileSummary ? 'Hide order summary' : 'Show order summary'}
            </span>
            {showMobileSummary ? (
              <ChevronUp className="w-4 h-4 text-gray-700" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-700" />
            )}
          </button>
          <div className="text-right">
            <span className="text-xs text-gray-500 mr-1.5">{storeInfo.currency}</span>
            <span className="text-base font-bold text-gray-900">{formatMoney(finalTotal)}</span>
          </div>
        </div>

        {/* Mobile Dropdown Cart Drawer */}
        {showMobileSummary && (
          <div className="px-4 py-5 bg-[#FAFAFA] border-t border-gray-200 space-y-4">
            <div className="divide-y divide-gray-200/70">
              {cart?.items.map((item) => (
                <div key={item.variantId} className="py-3 flex items-center gap-3.5">
                  <div className="relative w-16 h-16 bg-white rounded-lg border border-gray-200/90 flex items-center justify-center p-1 flex-shrink-0">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={56}
                        height={56}
                        className="object-contain max-h-full"
                      />
                    )}
                    <span className="absolute -top-2 -right-2 bg-gray-600 text-white text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                    {item.variantTitle && item.variantTitle !== 'Default Title' && (
                      <p className="text-xs text-gray-500 truncate">{item.variantTitle}</p>
                    )}
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {formatMoney(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* Active Promotions Badges in Mobile */}
            {appliedDiscounts.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide block">
                  Applied Promotions ({appliedDiscounts.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {appliedDiscounts.map((d: any) => (
                    <div
                      key={d.discountId || d.title}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold"
                    >
                      {d.method === 'AUTOMATIC' ? (
                        <Zap className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Tag className="w-3 h-3 text-emerald-600" />
                      )}
                      <span>{d.code || d.title}</span>
                      <span className="text-emerald-950 font-bold">(-{formatMoney(d.discountAmount)})</span>
                      {d.method === 'CODE' && (
                        <button
                          type="button"
                          onClick={handleRemoveDiscount}
                          className="text-gray-400 hover:text-gray-700 ml-0.5"
                          title="Remove coupon code"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-gray-200 space-y-2 text-sm text-gray-700">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatMoney(subtotal)}</span>
              </div>

              {productDiscountAmount > 0 && (
                <div className="flex justify-between text-purple-700 font-medium">
                  <span>Product discount</span>
                  <span>-{formatMoney(productDiscountAmount)}</span>
                </div>
              )}

              {orderDiscountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Order discount</span>
                  <span>-{formatMoney(orderDiscountAmount)}</span>
                </div>
              )}

              {paymentDiscountAmount > 0 && (
                <div className="flex justify-between text-amber-700 font-medium">
                  <span>Payment method discount ({currentPayment?.name || currentPayment?.provider})</span>
                  <span>-{formatMoney(paymentDiscountAmount)}</span>
                </div>
              )}

              {shippingMethodOrderDiscountAmount > 0 && (
                <div className="flex justify-between text-blue-700 font-medium">
                  <span>Shipping selection discount ({currentShipping?.name})</span>
                  <span>-{formatMoney(shippingMethodOrderDiscountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Shipping {currentShipping ? `(${currentShipping.name})` : ''}</span>
                <span>
                  {shippingMethods.length === 0
                    ? 'Not available'
                    : originalShippingCost === 0
                    ? 'FREE'
                    : formatMoney(originalShippingCost)}
                </span>
              </div>

              {shippingDiscountAmount > 0 && (
                <div className="flex justify-between text-teal-700 font-medium">
                  <span>Shipping discount</span>
                  <span>-{formatMoney(shippingDiscountAmount)}</span>
                </div>
              )}

              {paymentFee > 0 && (
                <div className="flex justify-between text-gray-700">
                  <span>Payment fee ({currentPayment?.name})</span>
                  <span>+{formatMoney(paymentFee)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="flex items-center gap-1">
                  Estimated taxes <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
                </span>
                <span>{formatMoney(taxes)}</span>
              </div>

              <div className="pt-3 border-t border-gray-200 flex justify-between font-bold text-gray-900 text-base">
                <span>Total</span>
                <div>
                  <span className="text-xs font-normal text-gray-500 mr-1.5">
                    {storeInfo.currency}
                  </span>
                  <span>{formatMoney(finalTotal)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-Column Shopify Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* ============================================================ */}
        {/* LEFT COLUMN: Contact, Delivery, Shipping, Payment, Billing */}
        {/* ============================================================ */}
        <div className="lg:col-span-7 flex justify-end px-4 sm:px-6 lg:pl-8 lg:pr-14 py-8 lg:py-12 bg-white">
          <form onSubmit={handleCompleteOrder} className="max-w-[580px] w-full space-y-6">
            {/* Global Error Banner */}
            {formError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* SECTION 1: Contact */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 tracking-tight">Contact</h2>
                <StorefrontLink
                  href="/account/login"
                  style={{ color: checkoutConfig.accentColor }}
                  className="text-sm hover:underline"
                >
                  Sign in
                </StorefrontLink>
              </div>

              {/* Email / Phone input with ? icon */}
              <div className="relative">
                <input
                  type="text"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Email or mobile phone number"
                  className="w-full h-11 px-3.5 pr-10 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3] transition-colors"
                />
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
                  <div className="relative group/tooltip flex items-center justify-center">
                    <button
                      type="button"
                      aria-label="Email or mobile phone purpose"
                      className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none flex items-center justify-center"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                    {/* Tooltip bubble */}
                    <div className="absolute bottom-full right-[-14px] mb-2.5 opacity-0 pointer-events-none group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 z-50">
                      <div className="relative bg-[#1C1C1E] text-white text-[13px] leading-snug px-3.5 py-2.5 rounded-2xl shadow-xl text-center w-[205px]">
                        Used for your order confirmation and cart reminders
                        {/* Downward beak pointing directly to the ? icon */}
                        <div className="absolute -bottom-1.5 right-[16px] w-3 h-3 bg-[#1C1C1E] rotate-45" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Newsletter checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer pt-0.5 select-none">
                <input
                  type="checkbox"
                  name="subscribeNewsletter"
                  checked={formData.subscribeNewsletter}
                  onChange={handleInputChange}
                  className="w-4 h-4 rounded text-[#005BD3] focus:ring-[#005BD3] border-gray-300 cursor-pointer"
                />
                <span className="text-xs text-gray-800">Email me with news and offers</span>
              </label>
            </div>

            {/* SECTION 2: Delivery */}
            <div className="space-y-3 pt-3">
              <h2 className="text-lg font-semibold text-gray-900 tracking-tight">Delivery</h2>

              {/* Country/Region with floating label */}
              <div className="relative border border-gray-300 rounded-lg bg-white px-3.5 pt-1.5 pb-1 focus-within:ring-1 focus-within:ring-[#005BD3] focus-within:border-[#005BD3] transition-colors">
                <label className="block text-[10px] text-gray-500 font-normal leading-tight">
                  Country/Region
                </label>
                <select
                  value={formData.countryCode}
                  onChange={handleCountryChange}
                  className="w-full bg-transparent border-0 p-0 text-sm font-normal text-gray-900 focus:ring-0 focus:outline-none appearance-none cursor-pointer pr-6"
                >
                  {availableCountries.length === 0 ? (
                    <option value={formData.countryCode}>{formData.countryName || 'Loading destinations...'}</option>
                  ) : (
                    availableCountries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))
                  )}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* First name (optional) & Last name */}
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  placeholder="First name (optional)"
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                />
                <input
                  type="text"
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleInputChange}
                  placeholder="Last name"
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                />
              </div>

              {/* Company */}
              <input
                type="text"
                name="company"
                required={checkoutConfig.requireCompany}
                value={formData.company}
                onChange={handleInputChange}
                placeholder={checkoutConfig.requireCompany ? 'Company' : 'Company (optional)'}
                className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
              />

              {/* Address */}
              <input
                type="text"
                name="address1"
                required
                value={formData.address1}
                onChange={handleInputChange}
                placeholder="Address"
                className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
              />

              {/* Apartment, suite, etc. */}
              <input
                type="text"
                name="address2"
                required={checkoutConfig.requireAddress2}
                value={formData.address2}
                onChange={handleInputChange}
                placeholder={
                  checkoutConfig.requireAddress2
                    ? 'Apartment, suite, etc.'
                    : 'Apartment, suite, etc. (optional)'
                }
                className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
              />

              {/* City and Postal code (optional) */}
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  name="city"
                  required
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="City"
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                />
                <input
                  type="text"
                  name="postalCode"
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  placeholder="Postal code (optional)"
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                />
              </div>

              {/* Phone with ? tooltip icon */}
              <div className="relative">
                <input
                  type="tel"
                  name="phone"
                  required={checkoutConfig.requirePhone}
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder={checkoutConfig.requirePhone ? 'Phone' : 'Phone (optional)'}
                  className="w-full h-11 px-3.5 pr-10 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                />
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
                  <div className="relative group/tooltip flex items-center justify-center">
                    <button
                      type="button"
                      aria-label="Phone number purpose"
                      className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none flex items-center justify-center"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                    {/* Tooltip bubble */}
                    <div className="absolute bottom-full right-[-14px] mb-2.5 opacity-0 pointer-events-none group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 transition-opacity duration-150 z-50">
                      <div className="relative bg-[#1C1C1E] text-white text-[13px] leading-snug px-3.5 py-2.5 rounded-2xl shadow-xl text-center w-[190px]">
                        In case we need to contact you about your order
                        {/* Downward beak pointing directly to the ? icon */}
                        <div className="absolute -bottom-1.5 right-[16px] w-3 h-3 bg-[#1C1C1E] rotate-45" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Save info checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer pt-0.5 select-none">
                <input
                  type="checkbox"
                  name="saveInfo"
                  checked={formData.saveInfo}
                  onChange={handleInputChange}
                  className="w-4 h-4 rounded text-[#005BD3] focus:ring-[#005BD3] border-gray-300 cursor-pointer"
                />
                <span className="text-xs text-gray-800">Save this information for next time</span>
              </label>
            </div>

            {/* SECTION 3: Shipping method */}
            <div className="space-y-2.5 pt-3">
              <h2 className="text-sm font-semibold text-gray-900">Shipping method</h2>

              {shippingMethods.length === 0 ? (
                <div className="border border-amber-200 bg-amber-50 rounded-lg p-3.5 flex items-start gap-3 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-950">
                      No shipping methods available for {formData.countryName || formData.countryCode}
                    </p>
                    <p className="text-amber-800 text-[11px] mt-0.5 leading-relaxed">
                      Delivery to this destination is currently not available. Please choose another delivery address or country.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-300 rounded-lg overflow-hidden divide-y divide-gray-200 bg-white">
                  {shippingMethods.map((method) => {
                    const isSelected = selectedShippingMethodId === method.id;
                    const isFree = method.price === 0 || method.type === 'FREE_SHIPPING';
                    return (
                      <label
                        key={method.id}
                        onClick={() => setSelectedShippingMethodId(method.id)}
                        className={`p-3.5 flex items-center justify-between cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#F4F8FD]' : 'hover:bg-gray-50/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 pr-2">
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center transition-all shrink-0 ${
                              isSelected
                                ? 'border-2 border-[#005BD3] bg-white'
                                : 'border border-gray-400 bg-white'
                            }`}
                          >
                            {isSelected && <span className="w-2 h-2 rounded-full bg-[#005BD3]" />}
                          </span>
                          <div className="min-w-0">
                            <span className="text-sm font-medium text-gray-900 block truncate">
                              {method.name}
                            </span>
                            {method.deliveryEstimate && (
                              <span className="text-[11px] text-gray-500 block truncate">
                                {method.deliveryEstimate}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-sm font-bold text-gray-900 shrink-0 ml-3">
                          {isFree ? 'FREE' : formatMoney(method.price)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SECTION 4: Payment */}
            <div className="space-y-2.5 pt-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 tracking-tight">Payment</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  All transactions are secure and encrypted.
                </p>
              </div>

              {/* Grouped Accordion Card Container matching screenshot */}
              <div className="border border-gray-300 rounded-lg overflow-hidden divide-y divide-gray-200 bg-white">
                {/* 1. Credit card */}
                <div
                  className={`transition-colors ${selectedPaymentMethodId === 'cmwkeikxn000j62o16gjdv0ws' ||
                      currentPayment?.type === 'CARD'
                      ? 'bg-[#F4F8FD]'
                      : 'hover:bg-gray-50/50'
                    }`}
                >
                  <label className="p-3.5 flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-3">
                      {/* Custom Shopify Radio */}
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${currentPayment?.type === 'CARD'
                            ? 'border-2 border-[#005BD3] bg-white'
                            : 'border border-gray-400 bg-white'
                          }`}
                      >
                        {currentPayment?.type === 'CARD' && (
                          <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-gray-900">Credit card</span>
                    </div>

                    {/* Card silhouette / brand icon */}
                    <div className="flex items-center gap-1.5 opacity-80">
                      <div className="w-8 h-5 rounded border border-gray-300 bg-white flex items-center justify-center">
                        <div className="w-6 h-1 bg-gray-400 rounded-sm" />
                      </div>
                    </div>
                  </label>

                  {/* Expanded Card Fields when Card is selected */}
                  {currentPayment?.type === 'CARD' && (
                    <div className="p-4 pt-1 pb-4 bg-[#F4F8FD] space-y-3 animate-fadeIn text-xs">
                      <input
                        type="text"
                        value={cardDetails.cardNumber}
                        onChange={(e) =>
                          setCardDetails({ ...cardDetails, cardNumber: e.target.value })
                        }
                        placeholder="Card number"
                        className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#005BD3]"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={cardDetails.expDate}
                          onChange={(e) =>
                            setCardDetails({ ...cardDetails, expDate: e.target.value })
                          }
                          placeholder="Expiration date (MM / YY)"
                          className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#005BD3]"
                        />
                        <input
                          type="password"
                          value={cardDetails.cvv}
                          onChange={(e) =>
                            setCardDetails({ ...cardDetails, cvv: e.target.value })
                          }
                          placeholder="Security code"
                          maxLength={4}
                          className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#005BD3]"
                        />
                      </div>
                      <input
                        type="text"
                        value={cardDetails.cardholderName}
                        onChange={(e) =>
                          setCardDetails({ ...cardDetails, cardholderName: e.target.value })
                        }
                        placeholder="Name on card"
                        className="w-full h-10 px-3 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#005BD3]"
                      />
                    </div>
                  )}
                </div>

                {/* 2. PayPal */}
                <div
                  className={`transition-colors ${currentPayment?.type === 'PAYPAL' ? 'bg-[#F4F8FD]' : 'hover:bg-gray-50/50'
                    }`}
                >
                  <label
                    onClick={() => {
                      const p = paymentMethods.find((m) => m.type === 'PAYPAL');
                      if (p) setSelectedPaymentMethodId(p.id);
                    }}
                    className="p-3.5 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${currentPayment?.type === 'PAYPAL'
                            ? 'border-2 border-[#005BD3] bg-white'
                            : 'border border-gray-400 bg-white'
                          }`}
                      >
                        {currentPayment?.type === 'PAYPAL' && (
                          <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-gray-900">PayPal</span>
                    </div>

                    {/* Styled PayPal text badge */}
                    <span className="font-bold text-sm italic tracking-tight">
                      <span className="text-[#003087]">Pay</span>
                      <span className="text-[#0079C1]">Pal</span>
                    </span>
                  </label>

                  {currentPayment?.type === 'PAYPAL' && (
                    <div className="p-4 pt-1 pb-4 bg-[#F4F8FD] text-center text-xs text-gray-600">
                      After clicking &quot;Complete order&quot;, you will be redirected to PayPal to
                      complete your purchase securely.
                    </div>
                  )}
                </div>

                {/* 3. Cash on Delivery (COD) - Highlighted as in screenshot */}
                <div
                  className={`transition-colors ${currentPayment?.type === 'COD' ? 'bg-[#F4F8FD]' : 'hover:bg-gray-50/50'
                    }`}
                >
                  <label
                    onClick={() => {
                      const cod = paymentMethods.find((m) => m.type === 'COD');
                      if (cod) setSelectedPaymentMethodId(cod.id);
                    }}
                    className="p-3.5 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${currentPayment?.type === 'COD'
                            ? 'border-2 border-[#005BD3] bg-white'
                            : 'border border-gray-400 bg-white'
                          }`}
                      >
                        {currentPayment?.type === 'COD' && (
                          <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-gray-900">
                        Cash on Delivery (COD)
                      </span>
                    </div>
                  </label>

                  {/* Expanded placeholder bar / notice matching screenshot */}
                  {currentPayment?.type === 'COD' && (
                    <div className="px-4 pb-4 pt-1 bg-[#F4F8FD] flex flex-col items-center justify-center animate-fadeIn">
                      <div className="w-36 h-3 bg-gray-200/90 rounded-full my-1.5" />
                    </div>
                  )}
                </div>

                {/* 4. Bank Deposit */}
                <div
                  className={`transition-colors ${currentPayment?.type === 'BANK_TRANSFER'
                      ? 'bg-[#F4F8FD]'
                      : 'hover:bg-gray-50/50'
                    }`}
                >
                  <label
                    onClick={() => {
                      const bank = paymentMethods.find(
                        (m) => m.type === 'BANK_TRANSFER' || m.name.toLowerCase().includes('bank')
                      );
                      if (bank) setSelectedPaymentMethodId(bank.id);
                    }}
                    className="p-3.5 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${currentPayment?.type === 'BANK_TRANSFER'
                            ? 'border-2 border-[#005BD3] bg-white'
                            : 'border border-gray-400 bg-white'
                          }`}
                      >
                        {currentPayment?.type === 'BANK_TRANSFER' && (
                          <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-gray-900">Bank Deposit</span>
                    </div>
                  </label>

                  {currentPayment?.type === 'BANK_TRANSFER' && (
                    <div className="p-4 pt-1 pb-4 bg-[#F4F8FD] text-xs text-gray-600 space-y-1">
                      <p className="font-semibold text-gray-800">Bank Transfer Details:</p>
                      <p className="font-mono text-[11px] bg-white p-2.5 rounded border border-gray-200">
                        {currentPayment?.instructions ||
                          'Bank: Standard Chartered / JPMorgan\nAccount Name: Aura Commerce\nAccount #: 0192837465\n\nPlease quote your Order Number on transfer.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* 5. My manual payment method */}
                <div
                  className={`transition-colors ${currentPayment?.type === 'MANUAL' ? 'bg-[#F4F8FD]' : 'hover:bg-gray-50/50'
                    }`}
                >
                  <label
                    onClick={() => {
                      const man = paymentMethods.find((m) => m.type === 'MANUAL');
                      if (man) setSelectedPaymentMethodId(man.id);
                    }}
                    className="p-3.5 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${currentPayment?.type === 'MANUAL'
                            ? 'border-2 border-[#005BD3] bg-white'
                            : 'border border-gray-400 bg-white'
                          }`}
                      >
                        {currentPayment?.type === 'MANUAL' && (
                          <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                        )}
                      </span>
                      <span className="text-sm font-medium text-gray-900">
                        My manual payment method
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* SECTION 5: Billing address */}
            <div className="space-y-2.5 pt-3">
              <h2 className="text-sm font-semibold text-gray-900">Billing address</h2>

              {/* Grouped Accordion Card Container matching screenshot */}
              <div className="border border-gray-300 rounded-lg overflow-hidden divide-y divide-gray-200 bg-white">
                {/* Option 1: Same as shipping address (Selected in screenshot) */}
                <div
                  onClick={() => setBillingSameAsShipping(true)}
                  className={`p-3.5 flex items-center gap-3 cursor-pointer transition-colors ${billingSameAsShipping ? 'bg-[#F4F8FD]' : 'hover:bg-gray-50/50'
                    }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${billingSameAsShipping
                        ? 'border-2 border-[#005BD3] bg-white'
                        : 'border border-gray-400 bg-white'
                      }`}
                  >
                    {billingSameAsShipping && (
                      <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                    )}
                  </span>
                  <span className="text-sm font-medium text-gray-900">
                    Same as shipping address
                  </span>
                </div>

                {/* Option 2: Use a different billing address */}
                <div>
                  <div
                    onClick={() => setBillingSameAsShipping(false)}
                    className={`p-3.5 flex items-center gap-3 cursor-pointer transition-colors ${!billingSameAsShipping ? 'bg-[#F4F8FD]' : 'hover:bg-gray-50/50'
                      }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center transition-all ${!billingSameAsShipping
                          ? 'border-2 border-[#005BD3] bg-white'
                          : 'border border-gray-400 bg-white'
                        }`}
                    >
                      {!billingSameAsShipping && (
                        <span className="w-2 h-2 rounded-full bg-[#005BD3]" />
                      )}
                    </span>
                    <span className="text-sm font-medium text-gray-900">
                      Use a different billing address
                    </span>
                  </div>

                  {/* Expanded different billing form if selected */}
                  {!billingSameAsShipping && (
                    <div className="p-4 bg-[#F4F8FD] space-y-3 animate-fadeIn text-sm">
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="First name (optional)"
                          value={billingData.firstName}
                          onChange={(e) =>
                            setBillingData({ ...billingData, firstName: e.target.value })
                          }
                          className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Last name"
                          required
                          value={billingData.lastName}
                          onChange={(e) =>
                            setBillingData({ ...billingData, lastName: e.target.value })
                          }
                          className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Address"
                        required
                        value={billingData.address1}
                        onChange={(e) =>
                          setBillingData({ ...billingData, address1: e.target.value })
                        }
                        className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          placeholder="City"
                          required
                          value={billingData.city}
                          onChange={(e) =>
                            setBillingData({ ...billingData, city: e.target.value })
                          }
                          className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Postal code (optional)"
                          value={billingData.postalCode}
                          onChange={(e) =>
                            setBillingData({ ...billingData, postalCode: e.target.value })
                          }
                          className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Order Notes (if enabled in Checkout Settings) */}
            {checkoutConfig.enableOrderNotes && (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-900">
                  Order notes <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Special delivery instructions or gift note..."
                  className="w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                />
              </div>
            )}

            {/* Terms & Conditions Checkbox (if enabled in Checkout Settings) */}
            {checkoutConfig.enableTermsCheck && (
              <label className="flex items-start gap-2.5 text-sm text-gray-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  style={{ accentColor: checkoutConfig.accentColor }}
                  className="mt-0.5 w-4 h-4 rounded border-gray-300 cursor-pointer"
                />
                <span>
                  {checkoutConfig.termsText ||
                    'I agree to the store terms of service, refund policy, and privacy policy.'}
                </span>
              </label>
            )}

            {/* SECTION 6: Complete order button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  backgroundColor: checkoutConfig.buttonColor,
                  color: checkoutConfig.buttonTextColor,
                }}
                className="w-full h-13 py-3.5 px-4 hover:opacity-90 rounded-lg text-sm font-semibold transition-opacity shadow-sm flex items-center justify-center cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Processing order...' : 'Complete order'}
              </button>
            </div>
          </form>
        </div>

        {/* ============================================================ */}
        {/* RIGHT COLUMN: Order Summary (Items, Discount, Subtotal, Total) */}
        {/* ============================================================ */}
        <div className="hidden lg:block lg:col-span-5 px-6 lg:pl-10 xl:pl-12 lg:pr-8 py-8 lg:py-12 bg-[#FAFAFA] border-l border-gray-200/80">
          <div className="sticky top-8 max-w-[420px] w-full space-y-5">
            {/* 1. Line Items List */}
            <div className="divide-y divide-gray-200/60 max-h-80 overflow-y-auto pr-1">
              {cart?.items.map((item) => (
                <div key={item.variantId} className="py-3 flex items-center gap-3.5">
                  {/* Square thumbnail with rounded corners and top-right quantity badge */}
                  <div className="relative w-16 h-16 bg-white rounded-lg border border-gray-200/90 flex items-center justify-center p-1 flex-shrink-0">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={56}
                        height={56}
                        className="object-contain max-h-full"
                      />
                    )}
                    {/* Dark pill badge with quantity */}
                    <span className="absolute -top-2 -right-2 bg-gray-600/90 text-white text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                      {item.quantity}
                    </span>
                  </div>

                  {/* Title & Variant */}
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {item.variantTitle && item.variantTitle !== 'Default Title'
                        ? item.variantTitle
                        : item.title}
                    </p>
                  </div>

                  {/* Price */}
                  <span className="text-sm font-medium text-gray-900 flex-shrink-0">
                    {formatMoney(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* 2. Discount code / gift card input */}
            {checkoutConfig.enableDiscountCodes && (
              <div className="pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={discountCodeInput}
                    onChange={(e) => setDiscountCodeInput(e.target.value)}
                    placeholder="Discount code or gift card"
                    className="flex-1 h-11 px-3.5 bg-white border border-gray-300 rounded-lg text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-[#005BD3] focus:border-[#005BD3]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyDiscount}
                    disabled={discountLoading || !discountCodeInput.trim()}
                    className="h-11 px-4 bg-[#F1F1F1] hover:bg-[#E5E5E5] text-gray-700 font-medium rounded-lg text-sm border border-gray-300 transition-colors disabled:opacity-50"
                  >
                    {discountLoading ? '...' : 'Apply'}
                  </button>
                </div>

                {discountError && (
                  <p className="text-xs text-rose-600 mt-1.5 font-medium">{discountError}</p>
                )}
              </div>
            )}

              {/* Active Promotions Badges in Desktop */}
              {appliedDiscounts.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide block">
                    Applied Promotions ({appliedDiscounts.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {appliedDiscounts.map((d: any) => (
                      <div
                        key={d.discountId || d.title}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold"
                      >
                        {d.method === 'AUTOMATIC' ? (
                          <Zap className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Tag className="w-3 h-3 text-emerald-600" />
                        )}
                        <span>{d.code || d.title}</span>
                        <span className="text-emerald-950 font-bold">(-{formatMoney(d.discountAmount)})</span>
                        {d.method === 'CODE' && (
                          <button
                            type="button"
                            onClick={handleRemoveDiscount}
                            className="text-gray-400 hover:text-gray-700 ml-0.5"
                            title="Remove coupon code"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* 3. Cost Calculations */}
            <div className="pt-2 space-y-2 text-sm text-gray-700">
              <div className="flex justify-between py-0.5">
                <span>Subtotal</span>
                <span className="text-gray-900 font-medium">{formatMoney(subtotal)}</span>
              </div>

              {productDiscountAmount > 0 && (
                <div className="flex justify-between py-0.5 text-purple-700 font-medium">
                  <span>Product discount</span>
                  <span>-{formatMoney(productDiscountAmount)}</span>
                </div>
              )}

              {orderDiscountAmount > 0 && (
                <div className="flex justify-between py-0.5 text-emerald-700 font-medium">
                  <span>Order discount</span>
                  <span>-{formatMoney(orderDiscountAmount)}</span>
                </div>
              )}

              {paymentDiscountAmount > 0 && (
                <div className="flex justify-between py-0.5 text-amber-700 font-medium">
                  <span>Payment method discount ({currentPayment?.name || currentPayment?.provider})</span>
                  <span>-{formatMoney(paymentDiscountAmount)}</span>
                </div>
              )}

              {shippingMethodOrderDiscountAmount > 0 && (
                <div className="flex justify-between py-0.5 text-blue-700 font-medium">
                  <span>Shipping selection discount ({currentShipping?.name})</span>
                  <span>-{formatMoney(shippingMethodOrderDiscountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between py-0.5">
                <span>Shipping {currentShipping ? `(${currentShipping.name})` : ''}</span>
                <span className="text-gray-900 font-medium">
                  {shippingMethods.length === 0
                    ? 'Not available'
                    : originalShippingCost === 0
                    ? 'FREE'
                    : formatMoney(originalShippingCost)}
                </span>
              </div>

              {shippingDiscountAmount > 0 && (
                <div className="flex justify-between py-0.5 text-teal-700 font-medium">
                  <span>Shipping discount</span>
                  <span>-{formatMoney(shippingDiscountAmount)}</span>
                </div>
              )}

              {paymentFee > 0 && (
                <div className="flex justify-between py-0.5 text-gray-700">
                  <span>Payment fee ({currentPayment?.name})</span>
                  <span>+{formatMoney(paymentFee)}</span>
                </div>
              )}

              <div className="flex justify-between py-0.5">
                <span className="flex items-center gap-1.5">
                  Estimated taxes
                  <span title="Tax calculated based on destination address">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-400 cursor-pointer" />
                  </span>
                </span>
                <span className="text-gray-900">{formatMoney(taxes)}</span>
              </div>

              {/* Divider & Total */}
              <div className="pt-4 border-t border-gray-200/80 flex justify-between items-baseline">
                <span className="text-base font-semibold text-gray-900">Total</span>
                <div className="flex items-baseline">
                  <span className="text-xs text-gray-500 font-normal mr-2">
                    {storeInfo.currency}
                  </span>
                  <span className="text-xl font-bold text-gray-900">
                    {formatMoney(finalTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
