import crypto from 'crypto';

export interface CreemCheckoutParams {
  productId: string;
  requestId: string;
  successUrl: string;
  customerEmail?: string | null;
  metadata?: Record<string, string>;
}

export interface CreemCheckoutResult {
  checkoutId: string;
  checkoutUrl: string;
  mode: 'test' | 'live';
}

export function getCreemConfig() {
  const apiKey = (process.env.CREEM_API_KEY || '').trim();
  const webhookSecret = (process.env.CREEM_WEBHOOK_SECRET || '').trim();
  const isTestMode =
    process.env.CREEM_TEST_MODE === 'true' || apiKey.startsWith('creem_test_');
  const baseUrl = isTestMode
    ? 'https://test-api.creem.io/v1'
    : 'https://api.creem.io/v1';

  return {
    apiKey,
    webhookSecret,
    isTestMode,
    mode: (isTestMode ? 'test' : 'live') as 'test' | 'live',
    baseUrl,
    apiKeyConfigured: Boolean(apiKey),
    webhookSecretConfigured: Boolean(webhookSecret),
  };
}

/**
 * Verifies the Creem webhook signature (`creem-signature` header) against the raw request body
 * using lowercase hex HMAC-SHA256 with timing-safe comparison.
 */
export function verifyCreemSignature(
  rawBody: string | Buffer,
  signatureHeader: string | null | undefined,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;

  const computedSignature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const received = signatureHeader.trim().toLowerCase();
  if (received.length !== computedSignature.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(received, 'hex'),
      Buffer.from(computedSignature, 'hex')
    );
  } catch {
    return false;
  }
}

/**
 * Creates a server-side Creem checkout session for the mapped Creem `product_id`.
 */
export async function createCreemCheckoutSession(
  params: CreemCheckoutParams
): Promise<CreemCheckoutResult> {
  const config = getCreemConfig();

  if (!config.apiKey) {
    throw new Error(
      'Creem is not configured on the server (missing CREEM_API_KEY environment variable).'
    );
  }

  if (!params.productId || !params.productId.trim()) {
    throw new Error(
      'This plan does not have a Creem Product ID configured yet. Please ask the platform admin to set Creem Product ID in /platform/plans or pay via Bank Transfer.'
    );
  }

  const payload: Record<string, any> = {
    product_id: params.productId.trim(),
    request_id: params.requestId,
    success_url: params.successUrl,
    metadata: params.metadata || {},
  };

  if (params.customerEmail) {
    payload.customer = { email: params.customerEmail };
  }

  const res = await fetch(`${config.baseUrl}/checkouts`, {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const rawText = await res.text();
  let data: any = null;
  try {
    data = rawText ? JSON.parse(rawText) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data?.message || data?.error || rawText || `Creem API error (${res.status})`;
    throw new Error(`Creem checkout failed: ${errMsg}`);
  }

  const checkoutUrl = data?.checkout_url || data?.checkoutUrl || data?.url;
  const checkoutId = data?.id || data?.checkout_id || data?.checkoutId;

  if (!checkoutUrl || !checkoutId) {
    throw new Error('Creem checkout response missing checkout_url or id.');
  }

  return {
    checkoutId: String(checkoutId),
    checkoutUrl: String(checkoutUrl),
    mode: config.mode,
  };
}

function parseOptionalDate(val: any): Date | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface NormalizedCreemWebhookEvent {
  externalEventId: string | null;
  eventType: string;
  checkoutId: string | null;
  requestId: string | null;
  subscriptionId: string | null;
  customerId: string | null;
  productId: string | null;
  storeId: string | null;
  planId: string | null;
  invoiceId: string | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  rawObject: Record<string, any>;
}

/**
 * Normalizes both snake_case (REST webhook JSON) and camelCase (SDK) fields from Creem payloads.
 */
export function normalizeCreemWebhookEvent(
  payload: Record<string, any>
): NormalizedCreemWebhookEvent {
  const eventType = String(
    payload?.eventType || payload?.event_type || payload?.type || ''
  );
  const obj: Record<string, any> =
    (payload?.object && typeof payload.object === 'object'
      ? payload.object
      : payload?.data && typeof payload.data === 'object'
        ? payload.data
        : {}) || {};

  const subObj: Record<string, any> =
    obj.subscription && typeof obj.subscription === 'object' ? obj.subscription : obj;

  const meta: Record<string, any> = {
    ...(typeof subObj?.metadata === 'object' && subObj.metadata ? subObj.metadata : {}),
    ...(typeof obj?.metadata === 'object' && obj.metadata ? obj.metadata : {}),
  };

  const customerIdRaw =
    typeof obj.customer === 'string'
      ? obj.customer
      : obj.customer?.id ||
        obj.customer_id ||
        obj.customerId ||
        subObj.customer_id ||
        subObj.customerId ||
        null;

  const productIdRaw =
    typeof obj.product === 'string'
      ? obj.product
      : obj.product?.id ||
        obj.product_id ||
        obj.productId ||
        subObj.product_id ||
        subObj.productId ||
        null;

  const checkoutIdRaw =
    obj.checkout_id ||
    obj.checkoutId ||
    (eventType.startsWith('checkout.') ? obj.id : null) ||
    null;

  const subscriptionIdRaw =
    (typeof obj.subscription === 'string' ? obj.subscription : null) ||
    obj.subscription_id ||
    obj.subscriptionId ||
    subObj.id ||
    (eventType.startsWith('subscription.') ? obj.id : null) ||
    null;

  const requestIdRaw = obj.request_id || obj.requestId || meta.requestId || null;

  const periodStart = parseOptionalDate(
    subObj.current_period_start_date ||
      subObj.currentPeriodStartDate ||
      subObj.current_period_start ||
      subObj.currentPeriodStart ||
      obj.current_period_start_date ||
      obj.currentPeriodStartDate ||
      obj.period_start ||
      obj.periodStart
  );

  const periodEnd = parseOptionalDate(
    subObj.current_period_end_date ||
      subObj.currentPeriodEndDate ||
      subObj.current_period_end ||
      subObj.currentPeriodEnd ||
      obj.current_period_end_date ||
      obj.currentPeriodEndDate ||
      obj.period_end ||
      obj.periodEnd
  );

  const externalEventIdRaw =
    payload?.id || payload?.eventId || payload?.event_id || null;

  return {
    externalEventId: externalEventIdRaw ? String(externalEventIdRaw) : null,
    eventType,
    checkoutId: checkoutIdRaw ? String(checkoutIdRaw) : null,
    requestId: requestIdRaw ? String(requestIdRaw) : null,
    subscriptionId: subscriptionIdRaw ? String(subscriptionIdRaw) : null,
    customerId: customerIdRaw ? String(customerIdRaw) : null,
    productId: productIdRaw ? String(productIdRaw) : null,
    storeId: meta.storeId || meta.store_id ? String(meta.storeId || meta.store_id) : null,
    planId: meta.planId || meta.plan_id ? String(meta.planId || meta.plan_id) : null,
    invoiceId:
      meta.invoiceId || meta.invoice_id
        ? String(meta.invoiceId || meta.invoice_id)
        : requestIdRaw
          ? String(requestIdRaw)
          : null,
    periodStart,
    periodEnd,
    rawObject: obj,
  };
}
