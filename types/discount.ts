export type DiscountCategory = 'PRODUCT' | 'ORDER' | 'SHIPPING';
export type DiscountMethod = 'CODE' | 'AUTOMATIC';
export type DiscountStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';
export type DiscountValueType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FIXED_PRICE' | 'FREE' | 'BUY_X_GET_Y';

export type TargetType =
  | 'ALL'
  | 'PRODUCT'
  | 'COLLECTION'
  | 'CATEGORY'
  | 'TAG'
  | 'VARIANT'
  | 'EXCLUDED_PRODUCT'
  | 'EXCLUDED_COLLECTION';

export type ConditionType =
  | 'PAYMENT_METHOD'
  | 'SHIPPING_METHOD'
  | 'CUSTOMER_TAG'
  | 'CUSTOMER_GROUP'
  | 'CUSTOMER_ID'
  | 'CUSTOMER_EMAIL'
  | 'COUNTRY'
  | 'MIN_SUBTOTAL'
  | 'MIN_QUANTITY'
  | 'BUY_X_GET_Y'
  | 'EXCLUDE_PRODUCT'
  | 'EXCLUDE_COLLECTION';

export type ConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'IN'
  | 'NOT_IN'
  | 'GREATER_THAN'
  | 'LESS_THAN'
  | 'CONTAINS';

export type CustomerEligibility =
  | 'ALL'
  | 'SPECIFIC_CUSTOMERS'
  | 'CUSTOMER_GROUPS'
  | 'NEW_CUSTOMERS'
  | 'RETURNING_CUSTOMERS'
  | 'LOGGED_IN'
  | 'GUEST'
  | 'COUNTRIES';

export type MinimumRequirementType = 'NONE' | 'AMOUNT' | 'QUANTITY' | 'ELIGIBLE_QUANTITY';

export interface BuyXGetYConfig {
  buyQuantity: number;
  buyTargetType: 'ALL' | 'PRODUCTS' | 'COLLECTIONS';
  buyTargetIds: string[];
  getQuantity: number;
  getTargetType: 'PRODUCTS' | 'COLLECTIONS';
  getTargetIds: string[];
  discountType: 'PERCENTAGE' | 'AMOUNT' | 'FREE';
  discountValue: number; // 100 for free or $X / X%
  maxUsesPerOrder?: number;
}

export interface PaymentMethodConditionConfig {
  paymentMethodIds: string[]; // method ID or provider string (e.g. COD, BANK_TRANSFER, STRIPE)
  minOrderAmount?: number;
  maxDiscountAmount?: number;
}

export interface ShippingMethodConditionConfig {
  shippingMethodIds: string[]; // method ID or name
  minOrderAmount?: number;
  maxDiscountAmount?: number;
}

export interface ShippingDiscountConfig {
  shippingDiscountType: 'FREE' | 'PERCENTAGE' | 'FIXED_AMOUNT';
  shippingMethodIds?: string[];
  shippingZoneIds?: string[];
  eligibleCountries?: string[];
  maxShippingDiscount?: number;
}

export interface LineItemInput {
  id?: string;
  variantId: string;
  productId: string;
  title: string;
  variantTitle?: string;
  price: number;
  compareAtPrice?: number | null;
  quantity: number;
  lineTotal: number;
  categoryId?: string | null;
  collectionIds?: string[];
  productTags?: string[];
  image?: string | null;
  sku?: string | null;
  taxable?: boolean;
}

export interface CustomerContext {
  id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  tags?: string[];
  ordersCount?: number;
  totalSpent?: number;
  isGuest?: boolean;
}

export interface ShippingAddressContext {
  firstName?: string;
  lastName?: string;
  address1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  countryCode?: string; // e.g. "PK", "US"
  countryName?: string;
}

export interface ShippingMethodContext {
  id?: string;
  name: string;
  type?: string;
  price: number;
  originalPrice?: number;
  isFree?: boolean;
  minOrderValue?: number | null;
  deliveryEstimate?: string;
}

export interface PaymentMethodContext {
  id?: string;
  name?: string;
  type?: string;
  provider: string; // e.g. "COD", "BANK_TRANSFER", "STRIPE", "PAYPAL"
  extraFee?: number;
}

export interface PricingContext {
  storeId?: string;
  items: LineItemInput[];
  subtotal: number;
  currency: string;
  customer?: CustomerContext;
  shippingAddress?: ShippingAddressContext;
  shippingMethod?: ShippingMethodContext;
  paymentMethod?: PaymentMethodContext;
  discountCode?: string | null;
}

export interface CalculatedAppliedDiscount {
  discountId: string;
  title: string;
  category: DiscountCategory;
  method: DiscountMethod;
  code?: string | null;
  discountAmount: number;
  description?: string;
  isPaymentMethodDiscount?: boolean;
  isShippingMethodOrderDiscount?: boolean;
  paymentProvider?: string;
  shippingMethodName?: string;
  calculationSnapshot: {
    ruleTitle: string;
    category: DiscountCategory;
    method: DiscountMethod;
    valueType: string;
    value: number;
    amount: number;
    explanation: string;
    lineAllocations?: Record<string, number>;
  };
}

export interface PricingBreakdown {
  subtotal: number;
  productDiscountAmount: number;
  orderDiscountAmount: number;
  paymentDiscountAmount: number;
  shippingMethodOrderDiscountAmount: number;
  totalOrderLevelDiscountAmount: number;
  totalDiscountAmount: number;
  originalShippingFee: number;
  shippingDiscountAmount: number;
  finalShippingFee: number;
  paymentExtraFee: number;
  taxAmount: number;
  totalPrice: number;
  currency: string;
  appliedDiscounts: CalculatedAppliedDiscount[];
  lineItemDiscounts: Record<string, {
    discountAmount: number;
    discountedUnitPrice: number;
    finalLineTotal: number;
  }>;
}
