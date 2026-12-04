export const RESERVED_ADMIN_AUTH_SEGMENTS = [
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "verify-email",
  "accept-invite",
] as const;

export const RESERVED_ADMIN_SECTION_SEGMENTS = [
  "products",
  "orders",
  "customers",
  "collections",
  "discounts",
  "inventory",
  "content",
  "pages",
  "media",
  "menus",
  "analytics",
  "online-store",
  "apps",
  "filters",
  "settings",
  "payments",
  "shipping",
  "checkout-settings",
  "users",
] as const;

export const RESERVED_TOP_LEVEL_SEGMENTS = [
  "admin",
  "platform",
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "verify-email",
  "accept-invite",
  "api",
  "_next",
  "uploads",
  "products",
  "collections",
  "pages",
  "search",
  "cart",
  "checkout",
  "account",
  "order-confirmation",
  "preview",
] as const;

const ADMIN_AUTH_SET = new Set<string>(RESERVED_ADMIN_AUTH_SEGMENTS);
const ADMIN_SECTION_SET = new Set<string>(RESERVED_ADMIN_SECTION_SEGMENTS);
const TOP_LEVEL_RESERVED_SET = new Set<string>(RESERVED_TOP_LEVEL_SEGMENTS);

export function isReservedAdminSegment(segment: string): boolean {
  const normalized = segment.toLowerCase();
  return ADMIN_AUTH_SET.has(normalized) || ADMIN_SECTION_SET.has(normalized);
}

export function isReservedAdminAuthSegment(segment: string): boolean {
  return ADMIN_AUTH_SET.has(segment.toLowerCase());
}

export function isReservedTopLevelSegment(segment: string): boolean {
  return TOP_LEVEL_RESERVED_SET.has(segment.toLowerCase());
}

/**
 * Prefixes an internal storefront link with `/${slug}` while preserving
 * external URLs, anchors, query-only links, and links already prefixed.
 */
export function buildStorefrontPath(slug: string, href: string): string {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "");
  if (!cleanSlug) return href;

  const trimmed = (href || "").trim();
  if (!trimmed || trimmed === "/") {
    return `/${cleanSlug}`;
  }

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("?")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/admin") || trimmed.startsWith("/platform") || trimmed.startsWith("/api")) {
    return trimmed;
  }

  if (trimmed === "/login" || trimmed === "/signup") {
    return trimmed;
  }

  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (normalized === `/${cleanSlug}` || normalized.startsWith(`/${cleanSlug}/`) || normalized.startsWith(`/${cleanSlug}?`)) {
    return normalized;
  }

  return `/${cleanSlug}${normalized}`;
}

/**
 * Converts an `/admin/...` route or relative admin path into `/admin/${slug}/...`
 * while keeping auth routes (`/admin/login`, etc.) and `/platform` untouched.
 */
export function buildAdminPath(slug: string | null | undefined, href: string): string {
  const cleanSlug = (slug || "").replace(/^\/+|\/+$/g, "");
  const trimmed = (href || "").trim();

  if (!cleanSlug) {
    return trimmed || "/admin";
  }

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:") ||
    trimmed.startsWith("#")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/platform") || trimmed === "/login" || trimmed === "/signup") {
    return trimmed;
  }

  if (trimmed === "/admin" || trimmed === "/admin/" || trimmed === "" || trimmed === "/") {
    return `/admin/${cleanSlug}`;
  }

  if (trimmed.startsWith("/admin/")) {
    const rest = trimmed.slice("/admin/".length);
    const firstSegment = rest.split(/[/?#]/)[0] || "";
    if (isReservedAdminAuthSegment(firstSegment)) {
      return trimmed;
    }
    if (firstSegment === cleanSlug) {
      return trimmed;
    }
    return `/admin/${cleanSlug}/${rest}`;
  }

  if (trimmed.startsWith("/admin?")) {
    return `/admin/${cleanSlug}${trimmed.slice("/admin".length)}`;
  }

  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `/admin/${cleanSlug}${normalized}`;
}

/**
 * Strips `/admin/<slug>` from a browser pathname so active-state & breadcrumb
 * logic can compare normalized `/admin/...` paths consistently.
 */
export function stripAdminStoreSlug(
  pathname: string | null | undefined,
  storeSlug?: string | null
): string {
  const path = pathname || "/";
  if (!path.startsWith("/admin/")) return path;

  const rest = path.slice("/admin/".length);
  const segments = rest.split("/").filter(Boolean);
  if (segments.length === 0) return "/admin";

  const first = segments[0];
  if (isReservedAdminSegment(first)) return path;

  if (storeSlug && first.toLowerCase() !== storeSlug.toLowerCase()) {
    return path;
  }

  const remaining = segments.slice(1).join("/");
  return remaining ? `/admin/${remaining}` : "/admin";
}
