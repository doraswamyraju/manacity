const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const {
  addMonthsSameDay,
  getRazorpayConfig,
  createAutoPaySubscription,
  createOneTimeOrder,
  verifySubscriptionSignature,
  verifyOrderSignature,
  verifyWebhookSignature
} = require('../services/razorpayService');

const prisma = new PrismaClient();

const DEFAULT_AUTOPAY_PLANS = [
  {
    planKey: 'BUSINESS_ONBOARDING_AUTOPAY',
    title: 'ManaCity Business Listing & AutoPay',
    description: 'One-time business onboarding / profile claim fee paid today; monthly AutoPay starts exactly 1 month later.',
    purpose: 'BUSINESS_ONBOARDING',
    billingMode: 'AUTOPAY_MONTHLY',
    onboardingFeeInr: 999,
    priceInr: 499,
    deferFirstChargeMonths: 1,
    totalBillingCycles: 60,
    interval: 'MONTHLY',
    features: [
      'Verified Local Business Profile & /site/<slug> Storefront',
      'Direct Customer Calls, WhatsApp & Quote Enquiries (0% Commission)',
      '1st Month Included — Monthly AutoPay Starts Next Month Same Date',
      'Lead Management CRM & Google Review QR Standee'
    ],
    isActive: true,
    discountPercentage: 0
  },
  {
    planKey: 'LIVE_TRACKING_MONTHLY',
    title: 'Quick Services Live Tracking Add-on',
    description: 'Real-time technician GPS tracking for doorstep customers + green "Live Tracking Available" badge & filter tab.',
    purpose: 'LIVE_TRACKING_ADDON',
    billingMode: 'AUTOPAY_MONTHLY',
    onboardingFeeInr: 299,
    priceInr: 299,
    deferFirstChargeMonths: 1,
    totalBillingCycles: 60,
    interval: 'MONTHLY',
    features: [
      '"Live Tracking Available" Green Badge on Search Results',
      'Featured in Customer Live Tracking Filter Tab',
      'Zero-App Technician Mobile GPS Broadcaster',
      'Live Customer Map, ETA & Automatic Arrival Privacy Cutoff'
    ],
    isActive: true,
    discountPercentage: 0
  },
  {
    planKey: 'PRO_PLATFORM_MONTHLY',
    title: 'ManaCity Pro Growth Suite (AutoPay)',
    description: 'All-in-one Pro plan with Smart Website Builder, Live Tracking Add-on, Priority Ranking & Meta Ads Hub.',
    purpose: 'SUBSCRIPTION',
    billingMode: 'AUTOPAY_MONTHLY',
    onboardingFeeInr: 1499,
    priceInr: 999,
    deferFirstChargeMonths: 1,
    totalBillingCycles: 60,
    interval: 'MONTHLY',
    features: [
      'Everything in Business Listing Plan',
      'Smart Modular Website Builder Included',
      'Quick Services Live Tracking Add-on Included',
      'Priority Search Placement & Multi-Location Support'
    ],
    isActive: true,
    discountPercentage: 0
  },
  {
    planKey: 'GBP_SETUP_AGENCY',
    title: 'Rajugari Ventures GBP Setup & Review Launch',
    description: 'Done-for-you Google Business Profile creation, verification assistance & review growth setup by Rajugari Ventures.',
    purpose: 'GBP_SETUP',
    billingMode: 'ONE_TIME',
    onboardingFeeInr: 2999,
    priceInr: 2999,
    deferFirstChargeMonths: 0,
    totalBillingCycles: 1,
    interval: 'LIFETIME',
    features: [
      'Complete Google Business Profile Creation & Optimization',
      'Category, Keyword & Local Tirupati SEO Setup',
      'Review Management & QR Standee Setup by Rajugari Ventures'
    ],
    isActive: true,
    discountPercentage: 0
  }
];

const generateInvoiceNumber = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MC-INV-${year}-${suffix}`;
};

// Seed default AutoPay plans if missing
exports.seedDefaultPaymentPlans = async () => {
  try {
    for (const plan of DEFAULT_AUTOPAY_PLANS) {
      const existing = await prisma.platformPlanPriceConfig.findUnique({
        where: { planKey: plan.planKey }
      });
      if (!existing) {
        await prisma.platformPlanPriceConfig.create({ data: plan });
      }
    }
  } catch (err) {
    console.warn('Seed default payment plans warning:', err.message);
  }
};

/**
 * Applies entitlement updates on BusinessGroup/Subscription after a verified payment or AutoPay auth.
 */
async function fulfillVerifiedTransaction(tx) {
  if (!tx.businessGroupId) return;

  const bgId = tx.businessGroupId;
  const existingSub = await prisma.subscription.findFirst({
    where: { businessGroupId: bgId },
    orderBy: { createdAt: 'desc' }
  });

  const nextBill = tx.firstRecurringAt ? new Date(tx.firstRecurringAt) : addMonthsSameDay(new Date(), 1);
  const subPatch = {
    status: 'ACTIVE',
    expiresAt: nextBill,
    nextBillingAt: tx.billingMode === 'AUTOPAY_MONTHLY' ? nextBill : null,
    onboardingFeePaid: Number(tx.onboardingFeeInr) || Number(tx.amountPaidInr) || 0,
    monthlyAmountInr: Number(tx.monthlyAmountInr) || 0
  };

  if (tx.razorpaySubscriptionId) {
    subPatch.razorpaySubscriptionId = tx.razorpaySubscriptionId;
    subPatch.razorpayPlanId = tx.razorpayPlanId || null;
    subPatch.autopayStatus = 'AUTHENTICATED';
  }

  const keyUpper = String(tx.planKey || '').toUpperCase();
  const purposeUpper = String(tx.purpose || '').toUpperCase();

  if (purposeUpper === 'LIVE_TRACKING_ADDON' || keyUpper.includes('LIVE_TRACKING')) {
    subPatch.hasLiveTracking = true;
    subPatch.liveTrackingPlan = 'MONTHLY';
    subPatch.liveTrackingExpiresAt = addMonthsSameDay(new Date(), 1);
  } else if (keyUpper.includes('PRO_PLATFORM')) {
    subPatch.tier = 'PREMIUM';
    subPatch.locationLimit = 10;
    subPatch.websiteLimit = 5;
    subPatch.hasAdvancedBuilder = true;
    subPatch.advancedBuilderPlan = 'MONTHLY_AUTOPAY';
    subPatch.hasLiveTracking = true;
    subPatch.liveTrackingPlan = 'MONTHLY';
    subPatch.liveTrackingExpiresAt = nextBill;
  } else if (keyUpper.includes('BUILDER')) {
    subPatch.hasAdvancedBuilder = true;
    subPatch.advancedBuilderPlan = keyUpper.includes('LIFETIME') ? 'LIFETIME' : 'ANNUAL';
    subPatch.builderExpiresAt = keyUpper.includes('LIFETIME') ? null : addMonthsSameDay(new Date(), 12);
  } else if (purposeUpper === 'BUSINESS_ONBOARDING' || purposeUpper === 'PROFILE_CLAIM' || keyUpper.includes('ONBOARDING')) {
    subPatch.tier = existingSub && existingSub.tier !== 'FREE' ? existingSub.tier : 'STARTER';
    subPatch.locationLimit = Math.max(existingSub?.locationLimit || 1, 3);
    subPatch.websiteLimit = Math.max(existingSub?.websiteLimit || 1, 2);
  }

  if (existingSub) {
    await prisma.subscription.update({
      where: { id: existingSub.id },
      data: subPatch
    });
  } else {
    await prisma.subscription.create({
      data: {
        businessGroupId: bgId,
        tier: subPatch.tier || 'STARTER',
        status: 'ACTIVE',
        locationLimit: subPatch.locationLimit || 3,
        websiteLimit: subPatch.websiteLimit || 2,
        ...subPatch
      }
    });
  }
}

// 1. PUBLIC: Fetch Razorpay Public Config & Active AutoPay Plans
exports.getPaymentConfig = async (req, res) => {
  try {
    const cfg = getRazorpayConfig();
    let plans = await prisma.platformPlanPriceConfig.findMany({
      where: { isActive: true },
      orderBy: { priceInr: 'asc' }
    });

    if (plans.length === 0) {
      await exports.seedDefaultPaymentPlans();
      plans = await prisma.platformPlanPriceConfig.findMany({
        where: { isActive: true },
        orderBy: { priceInr: 'asc' }
      });
    }

    const previewNextMonth = addMonthsSameDay(new Date(), 1);

    return res.json({
      status: 'success',
      razorpayConfigured: cfg.configured,
      keyId: cfg.configured ? cfg.keyId : null,
      mode: cfg.mode,
      nextBillingPreviewDate: previewNextMonth.toISOString(),
      plans
    });
  } catch (error) {
    console.error('Get payment config error:', error);
    return res.status(500).json({ error: 'Failed to load payment configuration.' });
  }
};

// 2. AUTH / CLAIM: Create Razorpay AutoPay Subscription (Upfront Onboarding Fee + Deferred Next-Month AutoPay)
exports.createCheckout = async (req, res) => {
  try {
    const { planKey, purpose, businessGroupId, customerName, customerEmail, customerPhone } = req.body;
    if (!planKey) {
      return res.status(400).json({ error: 'planKey is required.' });
    }

    const cfg = getRazorpayConfig();
    if (!cfg.configured) {
      return res.status(503).json({
        error: 'Razorpay API keys are not configured on this server yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env.'
      });
    }

    let planConfig = await prisma.platformPlanPriceConfig.findUnique({
      where: { planKey }
    });

    if (!planConfig) {
      // Seed defaults if Super Admin hasn't explicitly saved this key yet
      const fallback = DEFAULT_AUTOPAY_PLANS.find((p) => p.planKey === planKey);
      if (fallback) {
        planConfig = await prisma.platformPlanPriceConfig.create({ data: fallback });
      }
    }

    if (!planConfig || !planConfig.isActive) {
      return res.status(404).json({ error: 'Selected payment plan is unavailable.' });
    }

    // Resolve BusinessGroup (from explicit param or authenticated owner)
    let businessGroup = null;
    if (businessGroupId) {
      businessGroup = await prisma.businessGroup.findUnique({ where: { id: businessGroupId } }).catch(() => null);
    } else if (req.user?.id) {
      businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId: req.user.id } });
    }

    const effectivePurpose = purpose || planConfig.purpose || 'BUSINESS_ONBOARDING';
    const prefillName = customerName || req.user?.name || businessGroup?.name || '';
    const prefillEmail = customerEmail || req.user?.email || businessGroup?.email || '';
    const prefillPhone = customerPhone || req.user?.phone || businessGroup?.mobileNumber || '';

    // Mode A: Monthly AutoPay Mandate (Upfront Onboarding Fee today + Monthly AutoPay starting next month same day)
    if (planConfig.billingMode === 'AUTOPAY_MONTHLY' || planConfig.interval === 'MONTHLY') {
      const {
        rzSubscription,
        razorpayPlanId,
        firstRecurringAt,
        onboardingFeeInr,
        monthlyAmountInr
      } = await createAutoPaySubscription({
        planConfig,
        businessGroup,
        user: req.user || null,
        purpose: effectivePurpose
      });

      const tx = await prisma.paymentTransaction.create({
        data: {
          businessGroupId: businessGroup?.id || null,
          userId: req.user?.id || null,
          purpose: effectivePurpose,
          planKey: planConfig.planKey,
          planTitle: planConfig.title,
          billingMode: 'AUTOPAY_MONTHLY',
          onboardingFeeInr,
          monthlyAmountInr,
          amountPaidInr: 0,
          currency: 'INR',
          razorpaySubscriptionId: rzSubscription.id,
          razorpayPlanId,
          firstRecurringAt,
          status: 'CREATED',
          customerName: prefillName,
          customerEmail: prefillEmail,
          customerPhone: prefillPhone,
          metadata: {
            shortUrl: rzSubscription.short_url || null,
            deferFirstChargeMonths: planConfig.deferFirstChargeMonths ?? 1
          }
        }
      });

      return res.status(201).json({
        status: 'success',
        checkoutType: 'SUBSCRIPTION_AUTOPAY',
        mode: cfg.mode,
        keyId: cfg.keyId,
        transactionId: tx.id,
        razorpaySubscriptionId: rzSubscription.id,
        razorpayPlanId,
        planTitle: planConfig.title,
        onboardingFeeInr,
        monthlyAmountInr,
        firstRecurringAt: firstRecurringAt.toISOString(),
        prefill: {
          name: prefillName,
          email: prefillEmail,
          contact: prefillPhone
        }
      });
    }

    // Mode B: Pure One-Time Order (e.g. Rajugari Ventures GBP Setup Service)
    const oneTimeAmount = Number(planConfig.onboardingFeeInr || planConfig.priceInr || 0);
    if (oneTimeAmount <= 0) {
      return res.status(400).json({ error: 'This plan has ₹0 payable amount.' });
    }

    const receipt = `mc_${Date.now()}`;
    const order = await createOneTimeOrder({
      amountInr: oneTimeAmount,
      receipt,
      notes: {
        planKey: planConfig.planKey,
        purpose: effectivePurpose,
        businessGroupId: businessGroup?.id || ''
      }
    });

    const tx = await prisma.paymentTransaction.create({
      data: {
        businessGroupId: businessGroup?.id || null,
        userId: req.user?.id || null,
        purpose: effectivePurpose,
        planKey: planConfig.planKey,
        planTitle: planConfig.title,
        billingMode: 'ONE_TIME',
        onboardingFeeInr: oneTimeAmount,
        monthlyAmountInr: 0,
        amountPaidInr: 0,
        currency: 'INR',
        razorpayOrderId: order.id,
        status: 'CREATED',
        customerName: prefillName,
        customerEmail: prefillEmail,
        customerPhone: prefillPhone
      }
    });

    return res.status(201).json({
      status: 'success',
      checkoutType: 'ONE_TIME_ORDER',
      mode: cfg.mode,
      keyId: cfg.keyId,
      transactionId: tx.id,
      razorpayOrderId: order.id,
      amountPaise: order.amount,
      planTitle: planConfig.title,
      onboardingFeeInr: oneTimeAmount,
      monthlyAmountInr: 0,
      prefill: {
        name: prefillName,
        email: prefillEmail,
        contact: prefillPhone
      }
    });
  } catch (error) {
    console.error('Create Razorpay checkout error:', error);
    const rzMsg = error?.error?.description || error?.message || 'Failed to initiate Razorpay checkout.';
    return res.status(500).json({ error: rzMsg });
  }
};

// 3. VERIFY: Verify Razorpay HMAC Signature After Checkout Popup Succeeds
exports.verifyPayment = async (req, res) => {
  try {
    const {
      transactionId,
      razorpay_payment_id,
      razorpay_subscription_id,
      razorpay_order_id,
      razorpay_signature
    } = req.body;

    if (!razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay payment confirmation fields.' });
    }

    let isValid = false;
    if (razorpay_subscription_id) {
      isValid = verifySubscriptionSignature({
        razorpay_payment_id,
        razorpay_subscription_id,
        razorpay_signature
      });
    } else if (razorpay_order_id) {
      isValid = verifyOrderSignature({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      });
    }

    if (!isValid) {
      return res.status(400).json({ error: 'Payment signature verification failed. Please contact support if money was debited.' });
    }

    let tx = null;
    if (transactionId) {
      tx = await prisma.paymentTransaction.findUnique({ where: { id: transactionId } }).catch(() => null);
    }
    if (!tx && razorpay_subscription_id) {
      tx = await prisma.paymentTransaction.findFirst({ where: { razorpaySubscriptionId: razorpay_subscription_id } });
    }
    if (!tx && razorpay_order_id) {
      tx = await prisma.paymentTransaction.findFirst({ where: { razorpayOrderId: razorpay_order_id } });
    }

    if (!tx) {
      return res.status(404).json({ error: 'Matching payment transaction not found.' });
    }

    const updatedTx = await prisma.paymentTransaction.update({
      where: { id: tx.id },
      data: {
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        amountPaidInr: tx.onboardingFeeInr > 0 ? tx.onboardingFeeInr : tx.monthlyAmountInr,
        status: 'PAID',
        invoiceNumber: tx.invoiceNumber || generateInvoiceNumber()
      }
    });

    await fulfillVerifiedTransaction(updatedTx);

    return res.json({
      status: 'success',
      message: updatedTx.billingMode === 'AUTOPAY_MONTHLY'
        ? 'Onboarding payment & Monthly AutoPay mandate activated successfully!'
        : 'Payment verified successfully!',
      transaction: updatedTx
    });
  } catch (error) {
    console.error('Verify Razorpay payment error:', error);
    return res.status(500).json({ error: 'Failed to verify Razorpay payment.' });
  }
};

// 4. WEBHOOK: Razorpay Server-to-Server AutoPay Lifecycle Handler
exports.handleWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body || {});

    if (!verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    const event = req.body?.event;
    const payload = req.body?.payload || {};
    const subEntity = payload.subscription?.entity || null;
    const payEntity = payload.payment?.entity || null;

    if (subEntity?.id) {
      const rzSubId = subEntity.id;
      const dbSub = await prisma.subscription.findFirst({
        where: { razorpaySubscriptionId: rzSubId }
      });
      const initialTx = await prisma.paymentTransaction.findFirst({
        where: { razorpaySubscriptionId: rzSubId },
        orderBy: { createdAt: 'asc' }
      });

      if (event === 'subscription.authenticated') {
        if (initialTx && initialTx.status !== 'PAID') {
          const paidAmt = payEntity?.amount ? payEntity.amount / 100 : initialTx.onboardingFeeInr;
          const updated = await prisma.paymentTransaction.update({
            where: { id: initialTx.id },
            data: {
              status: 'PAID',
              amountPaidInr: paidAmt,
              razorpayPaymentId: payEntity?.id || initialTx.razorpayPaymentId,
              invoiceNumber: initialTx.invoiceNumber || generateInvoiceNumber()
            }
          });
          await fulfillVerifiedTransaction(updated);
        }
      } else if (event === 'subscription.charged' || event === 'subscription.activated') {
        const nextChargeAt = subEntity.charge_at ? new Date(subEntity.charge_at * 1000) : addMonthsSameDay(new Date(), 1);
        const currentEndAt = subEntity.current_end ? new Date(subEntity.current_end * 1000) : nextChargeAt;

        if (dbSub) {
          const patch = {
            status: 'ACTIVE',
            autopayStatus: 'ACTIVE',
            expiresAt: currentEndAt,
            nextBillingAt: nextChargeAt,
            paidCount: Number(subEntity.paid_count || (dbSub.paidCount || 0) + 1)
          };
          if (dbSub.hasLiveTracking) {
            patch.liveTrackingExpiresAt = currentEndAt;
          }
          await prisma.subscription.update({ where: { id: dbSub.id }, data: patch });
        }

        // Record idempotent monthly recurring invoice if this payment ID hasn't been stored yet
        if (event === 'subscription.charged' && payEntity?.id) {
          const existingPay = await prisma.paymentTransaction.findFirst({
            where: { razorpayPaymentId: payEntity.id }
          });
          if (!existingPay && initialTx) {
            await prisma.paymentTransaction.create({
              data: {
                businessGroupId: initialTx.businessGroupId,
                userId: initialTx.userId,
                purpose: initialTx.purpose,
                planKey: initialTx.planKey,
                planTitle: `${initialTx.planTitle || initialTx.planKey} (Monthly AutoPay Renewal)`,
                billingMode: 'AUTOPAY_MONTHLY',
                onboardingFeeInr: 0,
                monthlyAmountInr: payEntity.amount ? payEntity.amount / 100 : initialTx.monthlyAmountInr,
                amountPaidInr: payEntity.amount ? payEntity.amount / 100 : initialTx.monthlyAmountInr,
                currency: 'INR',
                razorpaySubscriptionId: rzSubId,
                razorpayPlanId: initialTx.razorpayPlanId,
                razorpayPaymentId: payEntity.id,
                firstRecurringAt: nextChargeAt,
                status: 'PAID',
                invoiceNumber: generateInvoiceNumber(),
                customerName: initialTx.customerName,
                customerEmail: initialTx.customerEmail,
                customerPhone: initialTx.customerPhone
              }
            });
          }
        }
      } else if (event === 'subscription.pending' || event === 'subscription.halted') {
        if (dbSub) {
          await prisma.subscription.update({
            where: { id: dbSub.id },
            data: {
              status: 'PAST_DUE',
              autopayStatus: event === 'subscription.halted' ? 'HALTED' : 'PENDING'
            }
          });
        }
      } else if (event === 'subscription.cancelled' || event === 'subscription.completed') {
        if (dbSub) {
          await prisma.subscription.update({
            where: { id: dbSub.id },
            data: {
              autopayStatus: event === 'subscription.cancelled' ? 'CANCELLED' : 'COMPLETED'
            }
          });
        }
      }
    }

    return res.json({ status: 'ok' });
  } catch (error) {
    console.error('Razorpay webhook error:', error);
    return res.status(500).json({ error: 'Webhook processing failed.' });
  }
};

// 5. BUSINESS OWNER: My Billing & AutoPay Mandate History
exports.getMyPaymentHistory = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const bg = await prisma.businessGroup.findFirst({
      where: { ownerId },
      include: {
        subscriptions: { orderBy: { createdAt: 'desc' } }
      }
    });

    const orConditions = [{ userId: ownerId }];
    if (bg) orConditions.push({ businessGroupId: bg.id });

    const transactions = await prisma.paymentTransaction.findMany({
      where: { OR: orConditions },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      status: 'success',
      subscription: bg?.subscriptions?.[0] || null,
      transactions
    });
  } catch (error) {
    console.error('Get my payment history error:', error);
    return res.status(500).json({ error: 'Failed to load payment history.' });
  }
};

// 6. SUPER ADMIN: All Payments & AutoPay Revenue Ledger
exports.getAdminPayments = async (req, res) => {
  try {
    const [transactions, activeSubs] = await Promise.all([
      prisma.paymentTransaction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200
      }),
      prisma.subscription.findMany({
        where: { razorpaySubscriptionId: { not: null } }
      })
    ]);

    const paidTxs = transactions.filter((t) => ['PAID', 'MANUAL_OVERRIDE'].includes(t.status));
    const totalCollectedInr = paidTxs.reduce((sum, t) => sum + (Number(t.amountPaidInr) || 0), 0);
    const activeMandates = activeSubs.filter((s) => ['AUTHENTICATED', 'ACTIVE'].includes(s.autopayStatus));
    const mrrInr = activeMandates.reduce((sum, s) => sum + (Number(s.monthlyAmountInr) || 0), 0);
    const haltedMandates = activeSubs.filter((s) => ['HALTED', 'PENDING'].includes(s.autopayStatus)).length;

    const cfg = getRazorpayConfig();

    return res.json({
      status: 'success',
      razorpayStatus: {
        configured: cfg.configured,
        mode: cfg.mode,
        keyIdPreview: cfg.keyId ? `${cfg.keyId.slice(0, 12)}...` : null
      },
      summary: {
        totalCollectedInr,
        activeMandatesCount: activeMandates.length,
        mrrInr,
        haltedMandatesCount: haltedMandates
      },
      transactions
    });
  } catch (error) {
    console.error('Get admin payments error:', error);
    return res.status(500).json({ error: 'Failed to load payments ledger.' });
  }
};

// 7. SUPER ADMIN: Manual Payment Override (Offline UPI / Cash collection)
exports.recordManualPayment = async (req, res) => {
  try {
    const { businessGroupId, planKey, amountPaidInr, monthlyAmountInr, notes } = req.body;
    if (!businessGroupId || !planKey) {
      return res.status(400).json({ error: 'businessGroupId and planKey are required.' });
    }

    const bg = await prisma.businessGroup.findUnique({ where: { id: businessGroupId } });
    if (!bg) return res.status(404).json({ error: 'Business not found.' });

    const planConfig = await prisma.platformPlanPriceConfig.findUnique({ where: { planKey } });
    const firstRecurringAt = addMonthsSameDay(new Date(), planConfig?.deferFirstChargeMonths ?? 1);

    const tx = await prisma.paymentTransaction.create({
      data: {
        businessGroupId: bg.id,
        userId: req.user.id,
        purpose: planConfig?.purpose || 'BUSINESS_ONBOARDING',
        planKey,
        planTitle: planConfig?.title || planKey,
        billingMode: planConfig?.billingMode || 'AUTOPAY_MONTHLY',
        onboardingFeeInr: Number(amountPaidInr ?? planConfig?.onboardingFeeInr ?? 0),
        monthlyAmountInr: Number(monthlyAmountInr ?? planConfig?.priceInr ?? 0),
        amountPaidInr: Number(amountPaidInr ?? planConfig?.onboardingFeeInr ?? 0),
        currency: 'INR',
        firstRecurringAt,
        status: 'MANUAL_OVERRIDE',
        invoiceNumber: generateInvoiceNumber(),
        customerName: bg.name,
        customerEmail: bg.email || null,
        customerPhone: bg.mobileNumber || null,
        notes: notes || 'Recorded manually by Super Admin'
      }
    });

    await fulfillVerifiedTransaction(tx);

    return res.status(201).json({
      status: 'success',
      message: `Manual payment recorded for ${bg.name} (${tx.invoiceNumber}).`,
      transaction: tx
    });
  } catch (error) {
    console.error('Record manual payment error:', error);
    return res.status(500).json({ error: 'Failed to record manual payment.' });
  }
};
