export const RESERVED_STORE_SLUGS = new Set([
  'platform',
  'admin',
  'accounts',
  'account',
  'api',
  'www',
  'app',
  'store',
  'stores',
  'login',
  'signup',
  'register',
  'auth',
  'forgot-password',
  'reset-password',
  'verify-email',
  'accept-invite',
  'checkout',
  'cart',
  'preview',
  'products',
  'collections',
  'pages',
  'search',
  'order-confirmation',
  'orders',
  'customers',
  'discounts',
  'inventory',
  'content',
  'media',
  'menus',
  'analytics',
  'online-store',
  'apps',
  'filters',
  'settings',
  'payments',
  'shipping',
  'checkout-settings',
  'users',
  'static',
  'assets',
  'uploads',
  'public',
  'billing',
  'pricing',
  'support',
  'help',
  'docs',
  'status',
]);

export const STORE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MIN_STORE_SLUG_LENGTH = 2;
export const MAX_STORE_SLUG_LENGTH = 63;

export const STORE_PLAN_TIERS = ['FREE', 'TRIAL', 'STARTER', 'GROWTH', 'PRO'] as const;
export type StorePlanTier = (typeof STORE_PLAN_TIERS)[number];

export const STORE_SUBSCRIPTION_STATUSES = [
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'CANCELED',
  'EXPIRED',
] as const;
export type StoreSubscriptionStatus = (typeof STORE_SUBSCRIPTION_STATUSES)[number];

export const STORE_MEMBER_ROLES = ['OWNER', 'STAFF'] as const;
export type StoreMemberRole = (typeof STORE_MEMBER_ROLES)[number];

/**
 * Normalizes an arbitrary string (store name or raw slug) into a URL-safe lowercase slug.
 */
export function normalizeStoreSlug(input: string): string {
  return input
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface SlugValidationResult {
  valid: boolean;
  slug: string;
  error?: string;
}

/**
 * Normalizes and validates a store slug against format rules and reserved system slugs.
 */
export function validateStoreSlug(rawInput: string): SlugValidationResult {
  const slug = normalizeStoreSlug(rawInput || '');

  if (!slug || slug.length < MIN_STORE_SLUG_LENGTH || slug.length > MAX_STORE_SLUG_LENGTH) {
    return {
      valid: false,
      slug,
      error: `Store slug must be ${MIN_STORE_SLUG_LENGTH}-${MAX_STORE_SLUG_LENGTH} characters using lowercase letters, numbers, and hyphens.`,
    };
  }

  if (!STORE_SLUG_REGEX.test(slug)) {
    return {
      valid: false,
      slug,
      error: 'Store slug may only contain lowercase letters, numbers, and single hyphens between characters.',
    };
  }

  if (RESERVED_STORE_SLUGS.has(slug)) {
    return {
      valid: false,
      slug,
      error: `The store slug "${slug}" is reserved. Please choose another.`,
    };
  }

  return { valid: true, slug };
}

/**
 * Returns the configurable trial window in days (defaults to 14 days).
 */
export function getDefaultTrialDays(): number {
  const raw = process.env.STORE_TRIAL_DAYS || process.env.TRIAL_DAYS || '14';
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 14;
  }
  return parsed;
}

/**
 * Computes trialEndsAt from a start timestamp and configurable trial duration in days.
 */
export function calculateTrialEndsAt(
  trialDays: number = getDefaultTrialDays(),
  fromDate: Date = new Date()
): Date {
  const safeDays = Number.isFinite(trialDays) && trialDays > 0 ? trialDays : 14;
  return new Date(fromDate.getTime() + safeDays * 24 * 60 * 60 * 1000);
}
