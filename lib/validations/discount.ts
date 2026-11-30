import { z } from 'zod';

export const discountTargetSchema = z.object({
  targetType: z.enum([
    'ALL',
    'PRODUCT',
    'COLLECTION',
    'CATEGORY',
    'TAG',
    'VARIANT',
    'EXCLUDED_PRODUCT',
    'EXCLUDED_COLLECTION',
  ]),
  targetId: z.string().min(1),
});

export const discountConditionSchema = z.object({
  conditionType: z.enum([
    'PAYMENT_METHOD',
    'SHIPPING_METHOD',
    'CUSTOMER_TAG',
    'CUSTOMER_GROUP',
    'CUSTOMER_ID',
    'CUSTOMER_EMAIL',
    'COUNTRY',
    'MIN_SUBTOTAL',
    'MIN_QUANTITY',
    'BUY_X_GET_Y',
    'EXCLUDE_PRODUCT',
    'EXCLUDE_COLLECTION',
  ]),
  operator: z
    .enum(['EQUALS', 'NOT_EQUALS', 'IN', 'NOT_IN', 'GREATER_THAN', 'LESS_THAN', 'CONTAINS'])
    .default('EQUALS'),
  value: z.string(),
  groupId: z.string().optional().nullable(),
  logicalOperator: z.enum(['AND', 'OR']).default('AND'),
});

export const baseDiscountSchema = z.object({
  title: z.string().min(1, 'Discount title is required'),
  description: z.string().optional().nullable(),
  category: z.enum(['PRODUCT', 'ORDER', 'SHIPPING']),
  method: z.enum(['CODE', 'AUTOMATIC']),
  status: z.enum(['ACTIVE', 'SCHEDULED', 'EXPIRED', 'DISABLED']).optional(),
  code: z.string().optional().nullable(),
  valueType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FIXED_PRICE', 'FREE', 'BUY_X_GET_Y']),
  value: z.coerce.number().min(0, 'Discount value must be at least 0'),
  maximumDiscountAmount: z.coerce.number().optional().nullable(),
  minimumPurchaseAmount: z.coerce.number().optional().nullable(),
  minimumQuantity: z.coerce.number().int().optional().nullable(),
  minimumRequirementType: z
    .enum(['NONE', 'AMOUNT', 'QUANTITY', 'ELIGIBLE_QUANTITY'])
    .default('NONE'),
  minimumRequirementValue: z.coerce.number().default(0),
  appliesTo: z
    .enum(['ALL', 'PRODUCTS', 'COLLECTIONS', 'CATEGORIES', 'TAGS'])
    .default('ALL'),
  targetIdsJson: z.string().optional().nullable(),
  startsAt: z.union([z.string(), z.date()]).optional(),
  endsAt: z.union([z.string(), z.date()]).optional().nullable(),
  usageLimit: z.coerce.number().int().optional().nullable(),
  oncePerCustomer: z.boolean().default(false),
  perCustomerLimit: z.coerce.number().int().default(1).optional().nullable(),
  customerEligibility: z
    .enum([
      'ALL',
      'SPECIFIC_CUSTOMERS',
      'CUSTOMER_GROUPS',
      'NEW_CUSTOMERS',
      'RETURNING_CUSTOMERS',
      'LOGGED_IN',
      'GUEST',
      'COUNTRIES',
    ])
    .default('ALL'),
  combinesWithProductDiscounts: z.boolean().default(false),
  combinesWithOrderDiscounts: z.boolean().default(false),
  combinesWithShippingDiscounts: z.boolean().default(false),
  configurationJson: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  targets: z.array(discountTargetSchema).optional(),
  conditions: z.array(discountConditionSchema).optional(),
});

export const createDiscountSchema = baseDiscountSchema.refine(
  (data) => {
    if (data.method === 'CODE' && (!data.code || !data.code.trim())) {
      return false;
    }
    return true;
  },
  {
    message: 'Discount code is required when method is Discount Code',
    path: ['code'],
  }
);

export const updateDiscountSchema = baseDiscountSchema.partial();
