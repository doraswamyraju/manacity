const crypto = require('crypto');
const Razorpay = require('razorpay');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Adds N calendar months preserving the day-of-month (clamped to month end).
 * Example: Jan 1 -> Feb 1, Jan 31 -> Feb 28/29.
 */
function addMonthsSameDay(baseDate = new Date(), months = 1) {
  const d = new Date(baseDate);
  const origDay = d.getDate();
  const result = new Date(d.getTime());
  result.setDate(1);
  result.setMonth(result.getMonth() + Number(months || 1));
  const maxDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(origDay, maxDay));
  return result;
}

function getRazorpayConfig() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  const configured = Boolean(keyId && keySecret);
  const mode = keyId.startsWith('rzp_live_') ? 'LIVE' : 'TEST';
  const keyPrefix = keyId ? keyId.split('_').slice(0, 2).join('_') : '';

  return {
    configured,
    keyId,
    keySecret,
    webhookSecret,
    mode,
    keyPrefix
  };
}

function getRazorpayClient() {
  const cfg = getRazorpayConfig();
  if (!cfg.configured) {
    throw new Error('Razorpay API keys are not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env.');
  }
  return new Razorpay({
    key_id: cfg.keyId,
    key_secret: cfg.keySecret
  });
}

/**
 * Automatically creates & caches a Razorpay Monthly Plan ID via API whenever
 * Super Admin defines or updates a plan price (or switches from Test -> Live keys).
 * Zero manual work in Razorpay Dashboard required!
 */
async function ensureRazorpayMonthlyPlan(planConfig) {
  const cfg = getRazorpayConfig();
  const monthlyPrice = Number(planConfig.priceInr) || 0;
  if (monthlyPrice <= 0) {
    throw new Error(`Monthly AutoPay price must be greater than ₹0 for plan "${planConfig.title}".`);
  }

  // Reuse cached plan ID if price & key mode (rzp_test vs rzp_live) still match
  if (
    planConfig.razorpayPlanId &&
    Number(planConfig.razorpaySyncedPrice) === monthlyPrice &&
    planConfig.razorpayKeyPrefix === cfg.keyPrefix
  ) {
    return planConfig.razorpayPlanId;
  }

  const client = getRazorpayClient();
  const rzPlan = await client.plans.create({
    period: 'monthly',
    interval: 1,
    item: {
      name: `${planConfig.title} (Monthly AutoPay)`.slice(0, 120),
      amount: Math.round(monthlyPrice * 100), // paise
      currency: 'INR',
      description: (planConfig.description || 'ManaCity Monthly AutoPay Subscription').slice(0, 250)
    },
    notes: {
      planKey: planConfig.planKey,
      purpose: planConfig.purpose || 'SUBSCRIPTION',
      managedBy: 'ManaCity Super Admin'
    }
  });

  if (planConfig.id) {
    await prisma.platformPlanPriceConfig.update({
      where: { id: planConfig.id },
      data: {
        razorpayPlanId: rzPlan.id,
        razorpaySyncedPrice: monthlyPrice,
        razorpayKeyPrefix: cfg.keyPrefix
      }
    });
  }

  return rzPlan.id;
}

/**
 * Creates a Razorpay AutoPay Mandate Subscription:
 * - Charges ONLY the One-Time Onboarding Fee upfront today (via `addons`)
 * - Defers the first Monthly AutoPay charge to exact same day next month (via `start_at`)
 *   e.g. Onboard Jan 1 -> Onboarding Fee charged Jan 1, Monthly AutoPay starts Feb 1!
 */
async function createAutoPaySubscription({ planConfig, businessGroup, user, purpose, extraNotes = {} }) {
  const client = getRazorpayClient();
  const razorpayPlanId = await ensureRazorpayMonthlyPlan(planConfig);

  const deferMonths = planConfig.deferFirstChargeMonths !== undefined && planConfig.deferFirstChargeMonths !== null
    ? Number(planConfig.deferFirstChargeMonths)
    : 1;

  const firstRecurringAt = deferMonths > 0 ? addMonthsSameDay(new Date(), deferMonths) : new Date();
  const totalCount = Math.min(Math.max(Number(planConfig.totalBillingCycles) || 60, 1), 120);
  const onboardingFeeInr = Math.max(0, Number(planConfig.onboardingFeeInr) || 0);

  const payload = {
    plan_id: razorpayPlanId,
    total_count: totalCount,
    quantity: 1,
    customer_notify: 1,
    notes: {
      planKey: planConfig.planKey,
      purpose: purpose || planConfig.purpose || 'BUSINESS_ONBOARDING',
      businessGroupId: businessGroup?.id || '',
      businessName: (businessGroup?.name || '').slice(0, 120),
      userId: user?.id || '',
      ...extraNotes
    }
  };

  if (deferMonths > 0) {
    // Future start_at tells Razorpay: do NOT debit monthly fee today; start monthly cycle 1 month later!
    payload.start_at = Math.floor(firstRecurringAt.getTime() / 1000);
  }

  if (onboardingFeeInr > 0) {
    // Upfront addon charged immediately during Day-1 mandate authorization
    payload.addons = [
      {
        item: {
          name: `${planConfig.title} - One-Time Onboarding Fee`.slice(0, 120),
          amount: Math.round(onboardingFeeInr * 100), // paise
          currency: 'INR'
        }
      }
    ];
  }

  const rzSubscription = await client.subscriptions.create(payload);

  return {
    rzSubscription,
    razorpayPlanId,
    firstRecurringAt,
    onboardingFeeInr,
    monthlyAmountInr: Number(planConfig.priceInr) || 0
  };
}

/**
 * Creates a standard one-time Razorpay Order (used only for pure one-time agency services like GBP Setup).
 */
async function createOneTimeOrder({ amountInr, receipt, notes = {} }) {
  const client = getRazorpayClient();
  const order = await client.orders.create({
    amount: Math.round(Number(amountInr) * 100),
    currency: 'INR',
    receipt: String(receipt).slice(0, 40),
    notes
  });
  return order;
}

/**
 * Verifies Razorpay Subscription checkout signature:
 * HMAC-SHA256(keySecret, `${razorpay_payment_id}|${razorpay_subscription_id}`)
 */
function verifySubscriptionSignature({ razorpay_payment_id, razorpay_subscription_id, razorpay_signature }) {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret || !razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_payment_id}|${razorpay_subscription_id}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(String(razorpay_signature), 'utf8'));
  } catch {
    return false;
  }
}

/**
 * Verifies Razorpay One-Time Order signature:
 * HMAC-SHA256(keySecret, `${razorpay_order_id}|${razorpay_payment_id}`)
 */
function verifyOrderSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(String(razorpay_signature), 'utf8'));
  } catch {
    return false;
  }
}

/**
 * Verifies Razorpay Webhook signature (`x-razorpay-signature` header against raw request body).
 */
function verifyWebhookSignature(rawBody, signature) {
  const { webhookSecret } = getRazorpayConfig();
  if (!webhookSecret || !rawBody || !signature) return false;

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(String(signature), 'utf8'));
  } catch {
    return false;
  }
}

module.exports = {
  addMonthsSameDay,
  getRazorpayConfig,
  getRazorpayClient,
  ensureRazorpayMonthlyPlan,
  createAutoPaySubscription,
  createOneTimeOrder,
  verifySubscriptionSignature,
  verifyOrderSignature,
  verifyWebhookSignature
};
