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

const ALLOWED_PLAN_KEYS = ['PRO_STANDARD', 'PRO_LETSTRACK'];

const DEFAULT_AUTOPAY_PLANS = [
  {
    planKey: 'PRO_STANDARD',
    title: 'ManaCity Standard Pro',
    description: '₹3,000 one-time onboarding + ₹499/month Razorpay AutoPay starting next month. Full platform access without LetsTrack integration.',
    purpose: 'PRO_STANDARD',
    billingMode: 'AUTOPAY_MONTHLY',
    onboardingFeeInr: 3000,
    priceInr: 499,
    deferFirstChargeMonths: 1,
    totalBillingCycles: 60,
    interval: 'MONTHLY',
    features: [
      'Verified Business Profile & Storefront (manacity.in/site/<slug>)',
      'Direct Click-to-Call & WhatsApp Contact Buttons',
      'Full Lead Management CRM (LMS) & Quote Enquiries',
      'Smart Website Builder & Custom Pricing / Enquire Toggle',
      'Quick Services Dispatch & Live GPS Tracking Ready',
      'Google Review QR Standee & Verified Business Badge',
      '1st Month Included — ₹499/mo AutoPay Starts Same Date Next Month'
    ],
    isActive: true,
    discountPercentage: 0
  },
  {
    planKey: 'PRO_LETSTRACK',
    title: 'ManaCity Pro + LetsTrack',
    description: '₹6,000 one-time onboarding + ₹499/month Razorpay AutoPay starting next month. Includes full Standard Pro PLUS isolated LetsTrack live chat & visitor tracking.',
    purpose: 'PRO_LETSTRACK',
    billingMode: 'AUTOPAY_MONTHLY',
    onboardingFeeInr: 6000,
    priceInr: 499,
    deferFirstChargeMonths: 1,
    totalBillingCycles: 60,
    interval: 'MONTHLY',
    features: [
      'Everything in ManaCity Standard Pro Included',
      'Dedicated Isolated LetsTrack Live Chat Widget Integrated',
      'Real-Time Website Visitor Alerts & Push Notifications',
      'Direct Click-to-Call, WhatsApp, LMS CRM & Website Builder',
      'Quick Services Dispatch & Live GPS Tracking Ready',
      'Google Review QR Standee & Verified Business Badge',
      '1st Month Included — ₹499/mo AutoPay Starts Same Date Next Month'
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

// Seed ONLY the 2 canonical paid AutoPay plans (PRO_STANDARD & PRO_LETSTRACK) and deactivate legacy plans
exports.seedDefaultPaymentPlans = async () => {
  try {
    await prisma.platformPlanPriceConfig.updateMany({
      where: { planKey: { notIn: ALLOWED_PLAN_KEYS } },
      data: { isActive: false }
    });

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
 * Records verified payment & Razorpay AutoPay mandate on Subscription/BusinessGroup.
 * STRICT GOVERNANCE:
 * - For self-signup / profile claims / unapproved businesses, NEVER auto-publishes LIVE!
 * - Routes business into Super Admin's `PENDING_APPROVAL` queue (`paymentMode: PAID_PENDING_APPROVAL`)
 *   so Super Admin reviews and clicks "Approve & Go Live".
 * - For already-APPROVED & LIVE businesses upgrading their plan (or manual admin override), activates immediately.
 */
async function fulfillVerifiedTransaction(tx, { bypassApprovalGate = false } = {}) {
  if (!tx.businessGroupId) return;

  const bgId = tx.businessGroupId;
  const bg = await prisma.businessGroup.findUnique({ where: { id: bgId } });
  if (!bg) return;

  const existingSub = await prisma.subscription.findFirst({
    where: { businessGroupId: bgId },
    orderBy: { createdAt: 'desc' }
  });

  const nextBill = tx.firstRecurringAt ? new Date(tx.firstRecurringAt) : addMonthsSameDay(new Date(), 1);
  const keyUpper = String(tx.planKey || '').toUpperCase();
  const purposeUpper = String(tx.purpose || '').toUpperCase();
  const includesLetsTrack = keyUpper === 'PRO_LETSTRACK';

  const requiresSuperAdminApproval =
    !bypassApprovalGate &&
    (
      purposeUpper === 'PROFILE_CLAIM' ||
      purposeUpper === 'BUSINESS_ONBOARDING' ||
      bg.isAllotted === false ||
      bg.status !== 'LIVE' ||
      bg.approvalStatus !== 'APPROVED'
    );

  const subPatch = {
    tier: 'PREMIUM',
    status: requiresSuperAdminApproval ? 'TRIAL' : 'ACTIVE',
    expiresAt: nextBill,
    nextBillingAt: tx.billingMode === 'AUTOPAY_MONTHLY' ? nextBill : null,
    onboardingFeePaid: Number(tx.onboardingFeeInr) || Number(tx.amountPaidInr) || 0,
    monthlyAmountInr: Number(tx.monthlyAmountInr) || 499,
    locationLimit: 10,
    websiteLimit: 5,
    hasAdvancedBuilder: true,
    advancedBuilderPlan: includesLetsTrack ? 'PRO_LETSTRACK_AUTOPAY' : 'PRO_STANDARD_AUTOPAY',
    hasLiveTracking: true,
    liveTrackingPlan: 'MONTHLY',
    liveTrackingExpiresAt: nextBill,
    hasLetsTrack: includesLetsTrack
  };

  if (tx.razorpaySubscriptionId) {
    subPatch.razorpaySubscriptionId = tx.razorpaySubscriptionId;
    subPatch.razorpayPlanId = tx.razorpayPlanId || null;
    subPatch.autopayStatus = 'AUTHENTICATED';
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
        ...subPatch
      }
    });
  }

  // Update BusinessGroup approval/payment state cleanly
  await prisma.businessGroup.update({
    where: { id: bgId },
    data: requiresSuperAdminApproval
      ? {
          status: bg.isAllotted === false ? bg.status : 'PENDING_APPROVAL',
          approvalStatus: 'PENDING_APPROVAL',
          claimStatus: bg.isAllotted === false ? 'CLAIM_PENDING' : bg.claimStatus,
          selectedPlanKey: tx.planKey,
          paymentMode: 'PAID_PENDING_APPROVAL',
          hasLetsTrackAddon: includesLetsTrack
        }
      : {
          status: 'LIVE',
          approvalStatus: 'APPROVED',
          selectedPlanKey: tx.planKey,
          paymentMode: bypassApprovalGate ? 'BYPASSED' : 'PAID_APPROVED',
          hasLetsTrackAddon: includesLetsTrack
        }
  });
}

// 1. PUBLIC: Fetch Razorpay Public Config & Active Packages (ONLY Free & Pro)
exports.getPaymentConfig = async (req, res) => {
  try {
    const cfg = getRazorpayConfig();
    await exports.seedDefaultPaymentPlans();

    const plans = await prisma.platformPlanPriceConfig.findMany({
      where: { planKey: { in: ALLOWED_PLAN_KEYS }, isActive: true },
      orderBy: { priceInr: 'asc' }
    });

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
      businessGroup: bg
        ? {
            id: bg.id,
            name: bg.name,
            status: bg.status,
            approvalStatus: bg.approvalStatus,
            paymentMode: bg.paymentMode,
            selectedPlanKey: bg.selectedPlanKey,
            hasLetsTrackAddon: Boolean(bg.hasLetsTrackAddon),
            isVerified: Boolean(bg.isVerified)
          }
        : null,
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

    await fulfillVerifiedTransaction(tx, { bypassApprovalGate: true });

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

// 8. SUPER ADMIN: Generate Shareable Branded Claim Link + Direct Razorpay AutoPay Short Link (`rzp.io`)
exports.generateAdminPaymentLink = async (req, res) => {
  try {
    const { businessGroupId, planKey = 'PRO_STANDARD' } = req.body;
    if (!businessGroupId) {
      return res.status(400).json({ error: 'businessGroupId is required.' });
    }

    const bg = await prisma.businessGroup.findUnique({
      where: { id: businessGroupId },
      include: { directoryListing: true }
    });
    if (!bg) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    await exports.seedDefaultPaymentPlans();
    const planConfig = await prisma.platformPlanPriceConfig.findUnique({ where: { planKey } });
    if (!planConfig) {
      return res.status(404).json({ error: `Package "${planKey}" not found.` });
    }

    const slug = bg.directoryListing?.slug || bg.subdomain || bg.id;
    const brandedClaimUrl = `https://manacity.in/claim/${slug}?plan=${encodeURIComponent(planKey)}`;

    let razorpayShortUrl = null;
    let razorpaySubscriptionId = null;
    let firstRecurringAt = addMonthsSameDay(new Date(), planConfig.deferFirstChargeMonths ?? 1);
    let razorpayError = null;

    const cfg = getRazorpayConfig();
    if (cfg.configured) {
      try {
        const result = await createAutoPaySubscription({
          planConfig,
          businessGroup: bg,
          user: req.user,
          purpose: bg.isAllotted === false ? 'PROFILE_CLAIM' : 'BUSINESS_ONBOARDING',
          extraNotes: { generatedBySuperAdmin: 'true' }
        });
        razorpayShortUrl = result.rzSubscription?.short_url || null;
        razorpaySubscriptionId = result.rzSubscription?.id || null;
        firstRecurringAt = result.firstRecurringAt;

        await prisma.paymentTransaction.create({
          data: {
            businessGroupId: bg.id,
            userId: req.user.id,
            purpose: bg.isAllotted === false ? 'PROFILE_CLAIM' : 'BUSINESS_ONBOARDING',
            planKey: planConfig.planKey,
            planTitle: planConfig.title,
            billingMode: 'AUTOPAY_MONTHLY',
            onboardingFeeInr: result.onboardingFeeInr,
            monthlyAmountInr: result.monthlyAmountInr,
            amountPaidInr: 0,
            currency: 'INR',
            razorpaySubscriptionId,
            razorpayPlanId: result.razorpayPlanId,
            firstRecurringAt,
            status: 'CREATED',
            customerName: bg.name,
            customerEmail: bg.email || null,
            customerPhone: bg.mobileNumber || null,
            notes: 'Shareable AutoPay Link generated by Super Admin',
            metadata: { shortUrl: razorpayShortUrl, brandedClaimUrl }
          }
        });
      } catch (rzErr) {
        razorpayError = rzErr?.error?.description || rzErr?.message || 'Razorpay short link could not be generated';
      }
    }

    const firstDateStr = firstRecurringAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const whatsappMessage =
      `Hi ${bg.name} Team! Your business profile is ready on ManaCity.\n\n` +
      `Selected Package: ${planConfig.title}\n` +
      `• One-Time Onboarding: ₹${Number(planConfig.onboardingFeeInr || 0).toLocaleString('en-IN')} (Pay today)\n` +
      `• Monthly AutoPay: ₹${Number(planConfig.priceInr || 0).toLocaleString('en-IN')}/month (starts ${firstDateStr})\n\n` +
      `Preview & Claim Profile: ${brandedClaimUrl}` +
      (razorpayShortUrl ? `\nDirect Razorpay AutoPay Link: ${razorpayShortUrl}` : '');

    return res.json({
      status: 'success',
      businessName: bg.name,
      planTitle: planConfig.title,
      onboardingFeeInr: planConfig.onboardingFeeInr,
      monthlyAmountInr: planConfig.priceInr,
      firstRecurringAt: firstRecurringAt.toISOString(),
      brandedClaimUrl,
      razorpayShortUrl,
      razorpaySubscriptionId,
      razorpayError,
      whatsappMessage
    });
  } catch (error) {
    console.error('Generate admin payment link error:', error);
    return res.status(500).json({ error: 'Failed to generate payment link.' });
  }
};
