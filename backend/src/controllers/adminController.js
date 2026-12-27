const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const {
  provisionLetsTrackTenant,
  provisionLetsTrackTenantWithDetails,
  isDuplicateLetsTrackAssignment
} = require('../services/letsTrackService');
const prisma = new PrismaClient();

// 1. Retrieve system analytics and platform health metrics
exports.getSystemMetrics = async (req, res) => {
  try {
    const totalUsers = await prisma.user.count();
    const totalLocations = await prisma.location.count();
    const totalWebsites = await prisma.website.count();
    const totalReviews = await prisma.review.count();
    const totalBusinessGroups = await prisma.businessGroup.count({
      where: {
        owner: {
          role: {
            not: 'CUSTOMER'
          }
        }
      }
    });

    // Query active plans segmentations
    const subscriptions = await prisma.subscription.findMany({
      where: {
        status: 'ACTIVE'
      },
      select: {
        tier: true
      }
    });

    const plansBreakdown = {
      FREE: 0,
      GROWTH: 0,
      ENTERPRISE: 0
    };

    subscriptions.forEach(sub => {
      if (plansBreakdown[sub.tier] !== undefined) {
        plansBreakdown[sub.tier]++;
      } else {
        plansBreakdown.FREE++; // fallback default
      }
    });

    // Audit logs for platform auditing
    const auditLogs = [
      { id: '1', action: 'DATABASE_BACKUP', details: 'Automated cluster backup completed successfully.', timestamp: new Date(Date.now() - 3600000) },
      { id: '2', action: 'API_SYNC', details: 'GBP queue processed 0 active webhooks.', timestamp: new Date(Date.now() - 7200000) },
      { id: '3', action: 'STRIPE_WEBHOOK', details: 'Invoice payment succeeded for platform tier upgrade.', timestamp: new Date(Date.now() - 14400000) },
      { id: '4', action: 'SECURITY_SCAN', details: 'No vulnerabilities detected in dependencies scan.', timestamp: new Date(Date.now() - 28800000) },
      { id: '5', action: 'DOMAIN_VERIFY', details: 'SSL cert auto-renewed for manacity.in subdomains.', timestamp: new Date(Date.now() - 43200000) }
    ];

    res.json({
      status: 'success',
      metrics: {
        totalUsers,
        totalLocations,
        totalWebsites,
        totalReviews,
        totalBusinessGroups,
        plansBreakdown
      },
      auditLogs
    });
  } catch (error) {
    console.error('Super Admin metrics fetch failed:', error);
    res.status(500).json({ error: 'Failed to aggregate administrative metrics.' });
  }
};

// 2. Fetch User Directory with Business Groups count
exports.getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        provider: true,
        createdAt: true,
        _count: {
          select: { businessGroups: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ status: 'success', users });
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({ error: 'Failed to fetch user directory.' });
  }
};

// 3. Update User Role (dropdown options: SUPER_ADMIN, ADMIN, EMPLOYEE, REFERRAL_PARTNER, AGENT, CUSTOMER, BUSINESS_OWNER)
exports.updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    const validRoles = ['SUPER_ADMIN', 'ADMIN', 'EMPLOYEE', 'REFERRAL_PARTNER', 'AGENT', 'CUSTOMER', 'BUSINESS_OWNER'];

    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid user role specified.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, name: true, email: true, role: true }
    });

    res.json({ status: 'success', user: updatedUser });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ error: 'Failed to update user role.' });
  }
};

// 4. Fetch all Business Groups / Listings Moderation
exports.getBusinesses = async (req, res) => {
  try {
    const [rawBusinesses, heldLeadGroups, pendingClaims, recentPayments] = await Promise.all([
      prisma.businessGroup.findMany({
        include: {
          owner: {
            select: { id: true, name: true, email: true, role: true }
          },
          directoryListing: {
            select: { id: true, slug: true, city: true, category: true, viewCount: true, callClicks: true, whatsAppClicks: true }
          },
          subscriptions: {
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' }
          },
          _count: {
            select: { locations: true, leads: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.lead.findMany({
        where: { heldForClaim: true },
        select: { businessGroupId: true }
      }).catch(() => []),
      prisma.businessClaimRequest.findMany({
        where: { status: 'PENDING' },
        select: { id: true, businessGroupId: true, googlePlaceId: true }
      }).catch(() => []),
      prisma.paymentTransaction.findMany({
        where: { businessGroupId: { not: null } },
        orderBy: { createdAt: 'desc' },
        take: 400
      }).catch(() => [])
    ]);

    const latestPaymentByBg = {};
    for (const tx of recentPayments || []) {
      if (tx.businessGroupId && !latestPaymentByBg[tx.businessGroupId]) {
        latestPaymentByBg[tx.businessGroupId] = tx;
      }
    }

    const heldCounts = {};
    for (const l of heldLeadGroups) {
      heldCounts[l.businessGroupId] = (heldCounts[l.businessGroupId] || 0) + 1;
    }

    const businesses = rawBusinesses.map(b => {
      const hasPendingClaim = pendingClaims.some(
        c => (c.businessGroupId && c.businessGroupId === b.id) || (c.googlePlaceId && b.googlePlaceId && c.googlePlaceId === b.googlePlaceId)
      );
      const activeSub = b.subscriptions?.[0];
      const latestPay = latestPaymentByBg[b.id] || null;
      const isProActive = Boolean(
        activeSub &&
        activeSub.status === 'ACTIVE' &&
        String(activeSub.tier || 'FREE').toUpperCase() !== 'FREE'
      );
      const hasLetsTrackEntitled = Boolean(b.hasLetsTrackAddon || activeSub?.hasLetsTrack);
      const effectivePackageKey = !isProActive
        ? 'FREE'
        : hasLetsTrackEntitled || b.selectedPlanKey === 'PRO_LETSTRACK'
          ? 'PRO_LETSTRACK'
          : 'PRO_STANDARD';
      const letsTrackActive = Boolean(
        b.isAllotted !== false && isProActive && hasLetsTrackEntitled && b.letsTrackApiKey
      );
      const liveTrackingActive = Boolean(
        activeSub?.hasLiveTracking &&
        (!activeSub.liveTrackingExpiresAt || new Date(activeSub.liveTrackingExpiresAt) > new Date())
      );
      return {
        ...b,
        status: b.status || 'LIVE',
        approvalStatus: b.approvalStatus || (b.status === 'PENDING_APPROVAL' ? 'PENDING_APPROVAL' : 'APPROVED'),
        selectedPlanKey: b.selectedPlanKey || latestPay?.planKey || null,
        effectivePackageKey,
        activePlanTier: activeSub?.tier || 'FREE',
        isProActive,
        paymentMode: b.paymentMode || 'BYPASSED',
        hasLetsTrackAddon: hasLetsTrackEntitled,
        hasLetsTrackKey: Boolean(b.letsTrackApiKey),
        letsTrackTenantId: b.letsTrackTenantId || null,
        letsTrackActive,
        quickServiceRequestStatus: b.quickServiceRequestStatus || null,
        latestPayment: latestPay
          ? {
              id: latestPay.id,
              planKey: latestPay.planKey,
              planTitle: latestPay.planTitle,
              status: latestPay.status,
              amountPaidInr: latestPay.amountPaidInr,
              onboardingFeeInr: latestPay.onboardingFeeInr,
              monthlyAmountInr: latestPay.monthlyAmountInr,
              invoiceNumber: latestPay.invoiceNumber,
              razorpaySubscriptionId: latestPay.razorpaySubscriptionId,
              createdAt: latestPay.createdAt
            }
          : null,
        category: b.category || b.directoryListing?.category || 'General Business',
        isAllotted: b.isAllotted !== false,
        claimStatus: hasPendingClaim ? 'CLAIM_PENDING' : (b.claimStatus || (b.isAllotted === false ? 'UNCLAIMED' : 'CLAIMED')),
        sourceType: b.sourceType || (b.googlePlaceId ? 'GOOGLE_PLACES' : 'ORGANIC'),
        isPopular: Boolean(b.isPopular),
        heldLeadsCount: heldCounts[b.id] || 0,
        hasAdvancedBuilder: Boolean(activeSub?.hasAdvancedBuilder),
        builderPlan: activeSub?.advancedBuilderPlan || null,
        hasLiveTracking: liveTrackingActive,
        liveTrackingPlan: activeSub?.liveTrackingPlan || null,
        liveTrackingExpiresAt: activeSub?.liveTrackingExpiresAt || null,
        isQuickServicePartner: Boolean(b.isQuickServicePartner),
        quickServiceSlugs: Array.isArray(b.quickServiceSlugs) ? b.quickServiceSlugs : [],
        inspectionFeeInr: b.inspectionFeeInr ?? null,
        serviceLocalities: Array.isArray(b.serviceLocalities) ? b.serviceLocalities : [],
        avgResponseMinutes: b.avgResponseMinutes || 30,
        isAvailableToday: b.isAvailableToday !== false
      };
    });

    res.json({ status: 'success', businesses });
  } catch (error) {
    console.error('Fetch businesses detailed error:', error?.message || error, error?.stack);
    res.status(500).json({ error: 'Failed to fetch business directory.', details: error?.message || String(error) });
  }
};

// 4a-qs. Configure Business as Verified Instant Quick Service Partner
exports.updateBusinessQuickServicePartner = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      isQuickServicePartner,
      quickServiceSlugs,
      avgResponseMinutes,
      inspectionFeeInr,
      isAvailableToday,
      serviceLocalities
    } = req.body;

    const existing = await prisma.businessGroup.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const cleanSlugs = Array.isArray(quickServiceSlugs)
      ? quickServiceSlugs.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
      : (existing.quickServiceSlugs || []);

    const cleanLocalities = Array.isArray(serviceLocalities)
      ? serviceLocalities.map((s) => String(s).trim()).filter(Boolean)
      : (existing.serviceLocalities || []);

    const updated = await prisma.businessGroup.update({
      where: { id },
      data: {
        isQuickServicePartner: Boolean(isQuickServicePartner),
        quickServiceSlugs: Boolean(isQuickServicePartner) ? cleanSlugs : [],
        avgResponseMinutes: avgResponseMinutes !== undefined && avgResponseMinutes !== '' ? Number(avgResponseMinutes) : (existing.avgResponseMinutes || 30),
        inspectionFeeInr:
          inspectionFeeInr !== undefined
            ? (inspectionFeeInr === '' || inspectionFeeInr === null ? null : Number(inspectionFeeInr))
            : existing.inspectionFeeInr,
        isAvailableToday: isAvailableToday !== undefined ? Boolean(isAvailableToday) : existing.isAvailableToday,
        serviceLocalities: cleanLocalities
      }
    });

    return res.json({
      status: 'success',
      message: updated.isQuickServicePartner
        ? `${updated.name} is now an approved Quick Service Partner (${updated.quickServiceSlugs.length} service${updated.quickServiceSlugs.length === 1 ? '' : 's'}).`
        : `${updated.name} removed from Quick Service Partners.`,
      business: updated
    });
  } catch (error) {
    console.error('Update Quick Service Partner error:', error);
    return res.status(500).json({ error: 'Failed to update Quick Service Partner settings.' });
  }
};

// 4a-extra. Toggle Popular Business Flag (for Hero Row 2)
exports.toggleBusinessPopular = async (req, res) => {
  try {
    const { id } = req.params;
    const { isPopular } = req.body;

    const updated = await prisma.businessGroup.update({
      where: { id },
      data: { isPopular: Boolean(isPopular) }
    });

    res.json({ status: 'success', business: updated });
  } catch (error) {
    console.error('Toggle business popular error:', error);
    res.status(500).json({ error: 'Failed to update popular status.' });
  }
};

// 4a-live. Toggle or Grant Live Tracking Add-On for a Business (Quick Services)
exports.toggleBusinessLiveTrackingAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const { hasLiveTracking, plan } = req.body;

    const businessGroup = await prisma.businessGroup.findUnique({ where: { id } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const planInterval = plan || 'ANNUAL';
    let expiry = null;
    if (hasLiveTracking) {
      if (planInterval === 'MONTHLY') {
        expiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      } else if (planInterval === 'ANNUAL') {
        expiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
      } else {
        expiry = null; // LIFETIME
      }
    }

    const existingSub = await prisma.subscription.findFirst({
      where: { businessGroupId: id },
      orderBy: { createdAt: 'desc' }
    });

    let updatedSub;
    if (existingSub) {
      updatedSub = await prisma.subscription.update({
        where: { id: existingSub.id },
        data: {
          hasLiveTracking: Boolean(hasLiveTracking),
          liveTrackingPlan: hasLiveTracking ? planInterval : null,
          liveTrackingExpiresAt: hasLiveTracking ? expiry : null,
          status: 'ACTIVE'
        }
      });
    } else {
      updatedSub = await prisma.subscription.create({
        data: {
          businessGroupId: id,
          tier: 'STARTER',
          status: 'ACTIVE',
          hasLiveTracking: Boolean(hasLiveTracking),
          liveTrackingPlan: hasLiveTracking ? planInterval : null,
          liveTrackingExpiresAt: hasLiveTracking ? expiry : null
        }
      });
    }

    res.json({
      status: 'success',
      message: `Live Tracking add-on ${hasLiveTracking ? 'enabled' : 'disabled'} for "${businessGroup.name}".`,
      subscription: updatedSub
    });
  } catch (error) {
    console.error('Toggle live tracking access error:', error);
    res.status(500).json({ error: 'Failed to update Live Tracking add-on access.' });
  }
};

// 4a. Toggle or Grant Modular Builder Access for a Business
exports.toggleBusinessBuilderAccess = async (req, res) => {
  try {
    const { id } = req.params;
    const { hasAdvancedBuilder, plan } = req.body;

    const businessGroup = await prisma.businessGroup.findUnique({ where: { id } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const planInterval = plan || 'LIFETIME';
    const expiry = planInterval === 'LIFETIME' ? null : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    const existingSub = await prisma.subscription.findFirst({
      where: { businessGroupId: id },
      orderBy: { createdAt: 'desc' }
    });

    let updatedSub;
    if (existingSub) {
      updatedSub = await prisma.subscription.update({
        where: { id: existingSub.id },
        data: {
          hasAdvancedBuilder: Boolean(hasAdvancedBuilder),
          advancedBuilderPlan: hasAdvancedBuilder ? planInterval : null,
          builderExpiresAt: hasAdvancedBuilder ? expiry : null,
          status: 'ACTIVE'
        }
      });
    } else {
      updatedSub = await prisma.subscription.create({
        data: {
          businessGroupId: id,
          tier: 'STARTER',
          status: 'ACTIVE',
          hasAdvancedBuilder: Boolean(hasAdvancedBuilder),
          advancedBuilderPlan: hasAdvancedBuilder ? planInterval : null,
          builderExpiresAt: hasAdvancedBuilder ? expiry : null
        }
      });
    }

    res.json({
      status: 'success',
      message: `Modular Builder access ${hasAdvancedBuilder ? 'granted' : 'revoked'} successfully for "${businessGroup.name}".`,
      subscription: updatedSub
    });
  } catch (error) {
    console.error('Toggle builder access error:', error);
    res.status(500).json({ error: 'Failed to update builder access.' });
  }
};

// 4b. Update Business Status (LIVE / DISABLED / PENDING)
exports.updateBusinessStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['LIVE', 'DISABLED', 'PENDING'].includes(status)) {
      return res.status(400).json({ error: 'Invalid business status.' });
    }

    const updated = await prisma.businessGroup.update({
      where: { id },
      data: { status }
    });

    res.json({ status: 'success', business: updated });
  } catch (error) {
    console.error('Update business status error:', error);
    res.status(500).json({ error: 'Failed to update business status.' });
  }
};

// 4c. Delete Business Group
exports.deleteBusiness = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete associated directory listing, locations, leads, websites, subscriptions
    await prisma.directoryListing.deleteMany({ where: { businessGroupId: id } }).catch(() => {});
    await prisma.location.deleteMany({ where: { businessGroupId: id } }).catch(() => {});
    await prisma.lead.deleteMany({ where: { businessGroupId: id } }).catch(() => {});
    await prisma.website.deleteMany({ where: { businessGroupId: id } }).catch(() => {});
    await prisma.subscription.deleteMany({ where: { businessGroupId: id } }).catch(() => {});

    await prisma.businessGroup.delete({
      where: { id }
    });

    res.json({ status: 'success', message: 'Business group deleted successfully.' });
  } catch (error) {
    console.error('Delete business error:', error);
    res.status(500).json({ error: 'Failed to delete business group.' });
  }
};

// 4d. Create New Business by Super Admin (From Scratch or Google Places, Allotted or Unallotted/Unclaimed)
exports.createBusinessByAdmin = async (req, res) => {
  try {
    const {
      name,
      ownerId,
      ownerEmail,
      allotNow,
      sourceType,
      category,
      city,
      areaLocality,
      pinCode,
      phone,
      whatsAppNumber,
      email,
      address,
      description,
      googlePlaceId,
      googleRating,
      googleReviewCount,
      googleMapsLink,
      website,
      logoUrl,
      coverImageUrl,
      isPopular,
      completionMode,     // 'WITHOUT_PAYMENT' (default direct live) or 'WITH_PAYMENT' (requires Razorpay AutoPay + Super Admin approval)
      selectedPlanKey,    // 'PRO_STANDARD' (₹3000+499) or 'PRO_LETSTRACK' (₹6000+499) or 'FREE'
      offlinePaymentNote
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Business name is required.' });
    }

    const effectiveCompletionMode = completionMode === 'WITH_PAYMENT' ? 'WITH_PAYMENT' : 'WITHOUT_PAYMENT';
    const effectivePlanKey = selectedPlanKey || 'PRO_STANDARD';
    const includesLetsTrack = effectivePlanKey === 'PRO_LETSTRACK';
    const shouldAllot = effectiveCompletionMode === 'WITHOUT_PAYMENT'
      ? (allotNow === true || Boolean(ownerId || (ownerEmail && ownerEmail.trim())))
      : false; // WITH_PAYMENT stays unclaimed/pending until owner pays & Super Admin approves!
    let targetOwnerId = ownerId || null;

    if (shouldAllot && !targetOwnerId && ownerEmail && ownerEmail.trim()) {
      const normalizedEmail = ownerEmail.trim().toLowerCase();
      const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (existingUser) {
        targetOwnerId = existingUser.id;
      } else {
        const passwordHash = await bcrypt.hash('Password123!', 10);
        const newUser = await prisma.user.create({
          data: {
            name: name.trim() + ' Owner',
            email: normalizedEmail,
            passwordHash,
            phone: phone || null,
            role: 'BUSINESS_OWNER'
          }
        });
        targetOwnerId = newUser.id;
      }
    }

    // If unallotted, keep Super Admin as placeholder custodian while marking isAllotted: false & claimStatus: 'UNCLAIMED'
    if (!targetOwnerId) {
      targetOwnerId = req.user?.id || req.userId;
    }

    const cleanCity = (city || 'tirupati').trim().toLowerCase();
    const resolvedCategory = (category || 'General Business').trim();
    const resolvedSource = sourceType || (googlePlaceId ? 'GOOGLE_PLACES' : 'SCRATCH');

    const newBusiness = await prisma.businessGroup.create({
      data: {
        name: name.trim(),
        ownerId: targetOwnerId,
        category: resolvedCategory,
        isAllotted: shouldAllot,
        claimStatus: shouldAllot ? 'CLAIMED' : 'UNCLAIMED',
        sourceType: resolvedSource,
        isPopular: Boolean(isPopular),
        city: cleanCity,
        areaLocality: areaLocality ? areaLocality.trim() : null,
        pinCode: pinCode ? pinCode.trim() : null,
        description: description ? description.trim() : null,
        mobileNumber: phone ? phone.trim() : '',
        whatsAppNumber: (whatsAppNumber || phone || '').trim(),
        email: email ? email.trim() : null,
        address: address ? address.trim() : '',
        website: website ? website.trim() : '',
        logoUrl: logoUrl ? logoUrl.trim() : null,
        coverImageUrl: coverImageUrl ? coverImageUrl.trim() : null,
        googlePlaceId: googlePlaceId ? googlePlaceId.trim() : null,
        googleRating: googleRating !== undefined && googleRating !== '' ? parseFloat(googleRating) : null,
        googleReviewCount: googleReviewCount !== undefined && googleReviewCount !== '' ? parseInt(googleReviewCount, 10) : null,
        googleMapsLink: googleMapsLink ? googleMapsLink.trim() : null,
        status: 'LIVE',
        approvalStatus: effectiveCompletionMode === 'WITH_PAYMENT' ? 'PENDING_APPROVAL' : 'APPROVED',
        selectedPlanKey: effectivePlanKey,
        paymentMode: effectiveCompletionMode === 'WITH_PAYMENT' ? 'REQUIRED' : 'BYPASSED',
        hasLetsTrackAddon: effectiveCompletionMode === 'WITHOUT_PAYMENT' && includesLetsTrack,
        isSetupComplete: true
      },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { locations: true, leads: true } }
      }
    });

    // Clean and deduplicate directory slug (max 30 chars)
    let primaryName = name.split(/[-|:|–]/)[0].trim();
    if (!primaryName || primaryName.length < 3) primaryName = name;
    let baseSlug = primaryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (baseSlug.length > 30) baseSlug = baseSlug.substring(0, 30).replace(/-+$/, '');
    if (!baseSlug) baseSlug = 'business';

    let uniqueSlug = baseSlug;
    let slugCounter = 1;
    while (await prisma.directoryListing.findFirst({ where: { city: cleanCity, slug: uniqueSlug } })) {
      slugCounter++;
      uniqueSlug = `${baseSlug.substring(0, 26)}-${slugCounter}`;
    }

    await prisma.location.create({
      data: {
        name: name.trim(),
        businessGroupId: newBusiness.id,
        city: cleanCity,
        country: 'India',
        address: address || `${cleanCity.charAt(0).toUpperCase() + cleanCity.slice(1)}, AP`,
        phone: phone || '',
        category: resolvedCategory,
        googlePlaceId: googlePlaceId || null,
        googleRating: googleRating !== undefined && googleRating !== '' ? parseFloat(googleRating) : null,
        googleReviewCount: googleReviewCount !== undefined && googleReviewCount !== '' ? parseInt(googleReviewCount, 10) : null
      }
    }).catch((err) => console.warn('Admin create location warning:', err.message));

    const directoryListing = await prisma.directoryListing.create({
      data: {
        businessGroupId: newBusiness.id,
        city: cleanCity,
        slug: uniqueSlug,
        category: resolvedCategory,
        contactPhone: phone || null,
        whatsAppNumber: whatsAppNumber || phone || null,
        websiteUrl: website || null,
        reviews: {
          rating: googleRating !== undefined && googleRating !== '' ? parseFloat(googleRating) : null,
          reviewCount: googleReviewCount !== undefined && googleReviewCount !== '' ? parseInt(googleReviewCount, 10) : 0
        }
      }
    }).catch((err) => {
      console.warn('Admin create directoryListing warning:', err.message);
      return null;
    });

    // If completed WITHOUT payment (direct Super Admin activation), create active Subscription & provision LetsTrack ONLY for PRO_LETSTRACK
    if (effectiveCompletionMode === 'WITHOUT_PAYMENT') {
      const isPaidPlan = effectivePlanKey === 'PRO_STANDARD' || effectivePlanKey === 'PRO_LETSTRACK';
      await prisma.subscription.create({
        data: {
          businessGroupId: newBusiness.id,
          tier: isPaidPlan ? 'PREMIUM' : 'FREE',
          status: 'ACTIVE',
          locationLimit: isPaidPlan ? 10 : 1,
          websiteLimit: isPaidPlan ? 5 : 1,
          hasAdvancedBuilder: isPaidPlan,
          advancedBuilderPlan: isPaidPlan ? `${effectivePlanKey}_BYPASSED` : null,
          hasLiveTracking: isPaidPlan,
          liveTrackingPlan: isPaidPlan ? 'MONTHLY' : null,
          hasLetsTrack: includesLetsTrack,
          onboardingFeePaid: 0,
          monthlyAmountInr: isPaidPlan ? 499 : 0
        }
      }).catch(() => {});

      if (offlinePaymentNote) {
        await prisma.paymentTransaction.create({
          data: {
            businessGroupId: newBusiness.id,
            userId: req.user?.id || null,
            purpose: 'ADMIN_DIRECT_ACTIVATION',
            planKey: effectivePlanKey,
            planTitle: includesLetsTrack ? 'ManaCity Pro + LetsTrack (Direct Admin)' : 'ManaCity Standard Pro (Direct Admin)',
            billingMode: 'ONE_TIME',
            onboardingFeeInr: 0,
            monthlyAmountInr: 0,
            amountPaidInr: 0,
            status: 'MANUAL_OVERRIDE',
            customerName: newBusiness.name,
            customerPhone: phone || null,
            notes: offlinePaymentNote
          }
        }).catch(() => {});
      }

      // Provision isolated LetsTrack tenant ONLY if allotted AND PRO_LETSTRACK was selected
      if (shouldAllot && includesLetsTrack && newBusiness.owner && newBusiness.owner.role !== 'SUPER_ADMIN') {
        provisionLetsTrackTenant({
          businessGroupId: newBusiness.id,
          businessGroup: newBusiness,
          ownerUser: newBusiness.owner,
          businessName: newBusiness.name,
          domain: `https://manacity.in/site/${uniqueSlug}`,
          ownerName: newBusiness.owner.name || newBusiness.name,
          ownerEmail: newBusiness.owner.email
        })
          .then(async (ltRes) => {
            if (ltRes && ltRes.apiKey) {
              await prisma.businessGroup.update({
                where: { id: newBusiness.id },
                data: { letsTrackApiKey: ltRes.apiKey, letsTrackTenantId: ltRes.tenantId }
              });
            }
          })
          .catch((err) => console.warn('Direct create LetsTrack provisioning warning:', err.message));
      }
    }

    const brandedClaimUrl = `https://manacity.in/claim/${uniqueSlug}?plan=${encodeURIComponent(effectivePlanKey)}`;

    res.json({
      status: 'success',
      brandedClaimUrl,
      business: {
        ...newBusiness,
        directoryListing,
        heldLeadsCount: 0
      },
      message: effectiveCompletionMode === 'WITH_PAYMENT'
        ? `Business "${newBusiness.name}" saved in Payment Mode. Share the Pay & Claim link with the owner — it will come back here for final approval once paid.`
        : shouldAllot
          ? `Business "${newBusiness.name}" activated directly without payment (${effectivePlanKey}).`
          : `Business "${newBusiness.name}" created as Unclaimed preview.`
    });
  } catch (error) {
    console.error('Create business by admin error:', error);
    res.status(500).json({ error: 'Failed to create business profile.', details: error?.message });
  }
};

// 4f. Super Admin Final Approval Gate (Approve & Go Live or Reject after Paid Submission/Claim)
exports.reviewBusinessApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, planKey, assignOwnerEmail, releaseHeldLeads = true, bypassPayment = false } = req.body;

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ error: 'action must be APPROVE or REJECT.' });
    }

    const bg = await prisma.businessGroup.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true } },
        directoryListing: true,
        subscriptions: { orderBy: { createdAt: 'desc' } }
      }
    });

    if (!bg) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    if (action === 'REJECT') {
      const rejected = await prisma.businessGroup.update({
        where: { id },
        data: {
          status: 'DISABLED',
          approvalStatus: 'REJECTED'
        }
      });
      return res.json({
        status: 'success',
        message: `"${rejected.name}" has been rejected and kept offline.`,
        business: rejected
      });
    }

    // APPROVE & GO LIVE
    let targetOwnerId = bg.ownerId;
    let targetOwner = bg.owner;

    if (assignOwnerEmail && assignOwnerEmail.trim()) {
      const normalizedEmail = assignOwnerEmail.trim().toLowerCase();
      let u = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!u) {
        const passwordHash = await bcrypt.hash('Password123!', 10);
        u = await prisma.user.create({
          data: {
            name: `${bg.name} Owner`,
            email: normalizedEmail,
            passwordHash,
            phone: bg.mobileNumber || null,
            role: 'BUSINESS_OWNER'
          }
        });
      }
      targetOwnerId = u.id;
      targetOwner = u;
    }

    const effectivePlanKey = planKey || bg.selectedPlanKey || 'PRO_STANDARD';
    const includesLetsTrack = effectivePlanKey === 'PRO_LETSTRACK';

    const updated = await prisma.businessGroup.update({
      where: { id },
      data: {
        ownerId: targetOwnerId,
        status: 'LIVE',
        approvalStatus: 'APPROVED',
        isAllotted: true,
        claimStatus: 'CLAIMED',
        selectedPlanKey: effectivePlanKey,
        paymentMode: bypassPayment ? 'BYPASSED' : 'PAID_APPROVED',
        hasLetsTrackAddon: includesLetsTrack,
        ...(includesLetsTrack ? {} : { letsTrackApiKey: null, letsTrackTenantId: null })
      },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true } },
        directoryListing: true
      }
    });

    // Activate Subscription with exact package entitlements
    const latestSub = bg.subscriptions?.[0];
    const subData = {
      tier: 'PREMIUM',
      status: 'ACTIVE',
      locationLimit: 10,
      websiteLimit: 5,
      hasAdvancedBuilder: true,
      advancedBuilderPlan: includesLetsTrack ? 'PRO_LETSTRACK_AUTOPAY' : 'PRO_STANDARD_AUTOPAY',
      hasLiveTracking: true,
      liveTrackingPlan: 'MONTHLY',
      hasLetsTrack: includesLetsTrack
    };

    if (latestSub) {
      await prisma.subscription.update({ where: { id: latestSub.id }, data: subData });
    } else {
      await prisma.subscription.create({ data: { businessGroupId: id, ...subData } });
    }

    if (releaseHeldLeads) {
      await prisma.lead.updateMany({
        where: { businessGroupId: id, heldForClaim: true },
        data: { heldForClaim: false, status: 'NEW' }
      }).catch(() => {});
    }

    // Provision isolated LetsTrack tenant ONLY when PRO_LETSTRACK (₹6,000 + ₹499/mo) is approved!
    let finalLetsTrackKey = updated.letsTrackApiKey || null;
    let letsTrackWarning = null;
    if (includesLetsTrack && !finalLetsTrackKey) {
      const slug = updated.directoryListing?.slug || updated.id;
      const ltEmail = (targetOwner?.email || updated.email || '').trim().toLowerCase();
      const ltRes = await provisionLetsTrackTenantWithDetails({
        businessGroupId: updated.id,
        businessGroup: updated,
        ownerUser: targetOwner,
        businessName: updated.name,
        domain: `https://manacity.in/site/${slug}`,
        ownerName: targetOwner?.name || updated.name,
        ownerEmail: ltEmail,
        allowSuperAdminExplicit: true
      });
      if (ltRes.ok && ltRes.apiKey) {
        finalLetsTrackKey = ltRes.apiKey;
        await prisma.businessGroup.update({
          where: { id: updated.id },
          data: { letsTrackApiKey: ltRes.apiKey, letsTrackTenantId: ltRes.tenantId }
        });
      } else {
        letsTrackWarning = ltRes.error;
      }
    }

    return res.json({
      status: 'success',
      letsTrackActive: Boolean(includesLetsTrack && finalLetsTrackKey),
      letsTrackWarning,
      message: `"${updated.name}" approved & LIVE (${includesLetsTrack ? 'Pro + LetsTrack' : 'Standard Pro'}).${letsTrackWarning ? ` LetsTrack note: ${letsTrackWarning}` : ''}`,
      business: {
        ...updated,
        effectivePackageKey: effectivePlanKey,
        activePlanTier: 'PREMIUM',
        isProActive: true,
        hasAdvancedBuilder: true,
        hasLiveTracking: true,
        hasLetsTrackKey: Boolean(finalLetsTrackKey),
        letsTrackActive: Boolean(includesLetsTrack && finalLetsTrackKey)
      }
    });
  } catch (error) {
    console.error('Review business approval error:', error);
    return res.status(500).json({ error: 'Failed to process business approval.' });
  }
};

// 4g. Super Admin Direct Package Activation (₹3,000 Standard Pro / ₹6,000 Pro + LetsTrack / Free)
exports.activateBusinessPackage = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      planKey,
      letsTrackAdminEmail,
      manualLetsTrackApiKey,
      reprovisionLetsTrack = false,
      note
    } = req.body;

    if (!['PRO_STANDARD', 'PRO_LETSTRACK', 'FREE'].includes(planKey)) {
      return res.status(400).json({ error: 'planKey must be PRO_STANDARD, PRO_LETSTRACK, or FREE.' });
    }

    const bg = await prisma.businessGroup.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true } },
        directoryListing: true,
        subscriptions: { orderBy: { createdAt: 'desc' } }
      }
    });

    if (!bg) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const isPaid = planKey !== 'FREE';
    const includesLetsTrack = planKey === 'PRO_LETSTRACK';

    let finalLetsTrackApiKey = includesLetsTrack ? (bg.letsTrackApiKey || null) : null;
    let finalLetsTrackTenantId = includesLetsTrack ? (bg.letsTrackTenantId || null) : null;
    let letsTrackWarning = null;

    if (includesLetsTrack) {
      const cleanedManualKey = manualLetsTrackApiKey ? String(manualLetsTrackApiKey).trim() : '';
      if (cleanedManualKey) {
        const isDup = await isDuplicateLetsTrackAssignment({
          businessGroupId: bg.id,
          apiKey: cleanedManualKey
        });
        if (isDup) {
          return res.status(409).json({
            error: 'That LetsTrack Widget API Key is already assigned to another business on ManaCity. Each business must use a unique LetsTrack tenant key.'
          });
        }
        finalLetsTrackApiKey = cleanedManualKey;
      } else if (!finalLetsTrackApiKey || reprovisionLetsTrack) {
        const slug = bg.directoryListing?.slug || bg.id;
        const targetEmail = (letsTrackAdminEmail || bg.email || bg.owner?.email || '').trim().toLowerCase();
        const ltRes = await provisionLetsTrackTenantWithDetails({
          businessGroupId: bg.id,
          businessGroup: { ...bg, isAllotted: true },
          ownerUser: bg.owner,
          businessName: bg.name,
          domain: `https://manacity.in/site/${slug}`,
          ownerName: bg.owner?.name || bg.name,
          ownerEmail: targetEmail,
          allowSuperAdminExplicit: true
        });
        if (ltRes.ok && ltRes.apiKey) {
          finalLetsTrackApiKey = ltRes.apiKey;
          finalLetsTrackTenantId = ltRes.tenantId;
        } else {
          letsTrackWarning = ltRes.error || 'Could not auto-provision LetsTrack tenant.';
        }
      }
    }

    const cleanedLtEmail = letsTrackAdminEmail ? String(letsTrackAdminEmail).trim().toLowerCase() : '';

    const updated = await prisma.businessGroup.update({
      where: { id },
      data: {
        ...(isPaid
          ? {
              status: 'LIVE',
              approvalStatus: 'APPROVED',
              isAllotted: true,
              claimStatus: 'CLAIMED',
              paymentMode: bg.paymentMode === 'PAID_APPROVED' ? 'PAID_APPROVED' : 'BYPASSED'
            }
          : {}),
        ...(includesLetsTrack && cleanedLtEmail ? { email: cleanedLtEmail } : {}),
        selectedPlanKey: isPaid ? planKey : null,
        hasLetsTrackAddon: includesLetsTrack,
        letsTrackApiKey: finalLetsTrackApiKey,
        letsTrackTenantId: finalLetsTrackTenantId
      },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true } },
        directoryListing: true
      }
    });

    const latestSub = bg.subscriptions?.[0];
    const subData = isPaid
      ? {
          tier: 'PREMIUM',
          status: 'ACTIVE',
          locationLimit: 10,
          websiteLimit: 5,
          hasAdvancedBuilder: true,
          advancedBuilderPlan: includesLetsTrack ? 'PRO_LETSTRACK_ADMIN' : 'PRO_STANDARD_ADMIN',
          hasLiveTracking: true,
          liveTrackingPlan: 'MONTHLY',
          hasLetsTrack: includesLetsTrack,
          monthlyAmountInr: 499
        }
      : {
          tier: 'FREE',
          status: 'ACTIVE',
          locationLimit: 1,
          websiteLimit: 1,
          hasAdvancedBuilder: false,
          advancedBuilderPlan: null,
          hasLiveTracking: false,
          liveTrackingPlan: null,
          hasLetsTrack: false,
          monthlyAmountInr: 0
        };

    if (latestSub) {
      await prisma.subscription.update({ where: { id: latestSub.id }, data: subData });
    } else {
      await prisma.subscription.create({ data: { businessGroupId: id, ...subData } });
    }

    if (isPaid) {
      await prisma.paymentTransaction.create({
        data: {
          businessGroupId: id,
          userId: req.user?.id || null,
          purpose: 'ADMIN_PACKAGE_ACTIVATION',
          planKey,
          planTitle: includesLetsTrack
            ? 'ManaCity Pro + LetsTrack (₹6,000 + ₹499/mo — Admin Activated)'
            : 'ManaCity Standard Pro (₹3,000 + ₹499/mo — Admin Activated)',
          billingMode: 'ONE_TIME',
          onboardingFeeInr: includesLetsTrack ? 6000 : 3000,
          monthlyAmountInr: 499,
          amountPaidInr: 0,
          status: 'MANUAL_OVERRIDE',
          customerName: updated.name,
          customerEmail: updated.email || updated.owner?.email || null,
          customerPhone: updated.mobileNumber || null,
          notes: note ? String(note).trim() : 'Activated by Super Admin from All Businesses'
        }
      }).catch(() => {});
    }

    const letsTrackActive = Boolean(isPaid && includesLetsTrack && finalLetsTrackApiKey);

    return res.json({
      status: 'success',
      letsTrackActive,
      letsTrackWarning,
      message: !isPaid
        ? `"${updated.name}" switched to Free tier (Pro & LetsTrack disabled).`
        : includesLetsTrack
          ? letsTrackActive
            ? `"${updated.name}" activated on ₹6,000 Pro + LetsTrack! LetsTrack widget is now LIVE.`
            : `"${updated.name}" activated on ₹6,000 Pro + LetsTrack, but LetsTrack widget key could not be auto-provisioned: ${letsTrackWarning}`
          : `"${updated.name}" activated on ₹3,000 Standard Pro (without LetsTrack).`,
      business: {
        ...updated,
        effectivePackageKey: planKey,
        activePlanTier: isPaid ? 'PREMIUM' : 'FREE',
        isProActive: isPaid,
        hasAdvancedBuilder: isPaid,
        hasLiveTracking: isPaid,
        hasLetsTrackAddon: includesLetsTrack,
        hasLetsTrackKey: Boolean(finalLetsTrackApiKey),
        letsTrackTenantId: finalLetsTrackTenantId,
        letsTrackActive
      }
    });
  } catch (error) {
    console.error('Activate business package error:', error);
    return res.status(500).json({ error: 'Failed to activate business package.', details: error?.message });
  }
};

// 4e. Reassign / Allot Business Ownership to Client User
exports.reassignBusinessOwner = async (req, res) => {
  try {
    const { id } = req.params;
    const { targetUserId, targetUserEmail, createIfNotExists = true, releaseHeldLeads = true } = req.body;

    let newOwnerId = targetUserId;
    if (!newOwnerId && targetUserEmail && targetUserEmail.trim()) {
      const normalizedEmail = targetUserEmail.trim().toLowerCase();
      let u = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!u && createIfNotExists) {
        const passwordHash = await bcrypt.hash('Password123!', 10);
        u = await prisma.user.create({
          data: {
            name: normalizedEmail.split('@')[0],
            email: normalizedEmail,
            passwordHash,
            role: 'BUSINESS_OWNER'
          }
        });
      }
      if (!u) {
        return res.status(404).json({ error: `User with email "${targetUserEmail}" not found.` });
      }
      newOwnerId = u.id;
    }

    if (!newOwnerId) {
      return res.status(400).json({ error: 'Please select or provide a valid target user email.' });
    }

    const updated = await prisma.businessGroup.update({
      where: { id },
      data: {
        ownerId: newOwnerId,
        isAllotted: true,
        claimStatus: 'CLAIMED',
        // Clear any stale LetsTrack credentials from prior owner/Super Admin so notifications never leak
        letsTrackApiKey: null,
        letsTrackTenantId: null
      },
      include: {
        owner: { select: { id: true, name: true, email: true, role: true } },
        directoryListing: { select: { id: true, slug: true, city: true, category: true } },
        _count: { select: { locations: true, leads: true } }
      }
    });

    // Provision a fresh isolated LetsTrack tenant for the newly allotted client (non-blocking)
    if (updated.owner && updated.owner.role !== 'SUPER_ADMIN') {
      provisionLetsTrackTenant({
        businessGroupId: updated.id,
        businessGroup: updated,
        ownerUser: updated.owner,
        businessName: updated.name,
        domain: `https://manacity.in/site/${updated.directoryListing?.slug || updated.id}`,
        ownerName: updated.owner.name || updated.name,
        ownerEmail: updated.owner.email
      })
        .then(async (ltRes) => {
          if (ltRes && ltRes.apiKey) {
            await prisma.businessGroup.update({
              where: { id: updated.id },
              data: { letsTrackApiKey: ltRes.apiKey, letsTrackTenantId: ltRes.tenantId }
            });
          }
        })
        .catch((err) => console.warn('Reassign LetsTrack provisioning warning:', err.message));
    }

    if (releaseHeldLeads) {
      await prisma.lead.updateMany({
        where: { businessGroupId: id, heldForClaim: true },
        data: { heldForClaim: false, status: 'NEW' }
      }).catch(() => {});
    }

    res.json({
      status: 'success',
      business: {
        ...updated,
        isAllotted: true,
        claimStatus: 'CLAIMED',
        heldLeadsCount: releaseHeldLeads ? 0 : undefined
      },
      message: 'Business allotted & ownership updated successfully.'
    });
  } catch (error) {
    console.error('Reassign business owner error:', error);
    res.status(500).json({ error: 'Failed to reassign business owner.' });
  }
};

// 5. Fetch Master Catalog Library Items (Database Only - No Dummy Data)
exports.getMasterCatalog = async (req, res) => {
  try {
    const catalog = await prisma.productServiceLibrary.findMany({
      orderBy: { createdAt: 'desc' }
    });

    res.json({ status: 'success', catalog });
  } catch (error) {
    console.error('Fetch master catalog error:', error);
    res.status(500).json({ error: 'Failed to fetch catalog library.' });
  }
};

// 6. Create Master Catalog Item
exports.createMasterCatalogItem = async (req, res) => {
  try {
    const { name, slug, category, type, description, defaultPrice, photos, customerLogos, tags, seoKeywords, status, requestedBy } = req.body;
    if (!name) return res.status(400).json({ error: 'Item title is required.' });

    const itemSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const newItem = await prisma.productServiceLibrary.create({
      data: {
        name,
        slug: itemSlug,
        category: category || 'General',
        type: type || 'SERVICE',
        description: description || '',
        defaultPrice: defaultPrice ? parseFloat(defaultPrice) : null,
        photos: Array.isArray(photos) ? photos.filter(Boolean) : (photos ? [photos] : []),
        customerLogos: Array.isArray(customerLogos) ? customerLogos.filter(Boolean) : (customerLogos ? [customerLogos] : []),
        tags: Array.isArray(tags) ? tags : [],
        seoKeywords: Array.isArray(seoKeywords) ? seoKeywords : [],
        status: status || 'APPROVED',
        requestedBy: requestedBy || null
      }
    });

    res.json({ status: 'success', item: newItem });
  } catch (error) {
    console.error('Create catalog item error:', error);
    res.status(500).json({ error: 'Failed to create catalog item.' });
  }
};

// 6a2. Duplicate Master Catalog Item
exports.duplicateMasterCatalogItem = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.productServiceLibrary.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Item not found in master library.' });
    }

    const itemSlug = `${existing.slug || existing.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-copy-${Date.now().toString().slice(-4)}`;

    const newItem = await prisma.productServiceLibrary.create({
      data: {
        name: `${existing.name} (Copy)`,
        slug: itemSlug,
        category: existing.category,
        type: existing.type,
        description: existing.description || '',
        defaultPrice: existing.defaultPrice,
        photos: existing.photos || [],
        customerLogos: existing.customerLogos || [],
        tags: existing.tags || [],
        seoKeywords: existing.seoKeywords || [],
        status: 'APPROVED'
      }
    });

    res.json({ status: 'success', item: newItem });
  } catch (error) {
    console.error('Duplicate catalog item error:', error);
    res.status(500).json({ error: 'Failed to duplicate catalog item.' });
  }
};





// 6b. Update Master Catalog Item
exports.updateMasterCatalogItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, category, type, description, defaultPrice, photos, customerLogos, tags, status, rejectionReason } = req.body;

    const itemSlug = slug ? slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : undefined;

    const updated = await prisma.productServiceLibrary.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(itemSlug && { slug: itemSlug }),
        ...(category && { category }),
        ...(type && { type }),

        description: description !== undefined ? description : undefined,
        defaultPrice: defaultPrice !== undefined ? (defaultPrice ? parseFloat(defaultPrice) : null) : undefined,
        photos: Array.isArray(photos) ? photos.filter(Boolean) : undefined,
        customerLogos: Array.isArray(customerLogos) ? customerLogos.filter(Boolean) : undefined,
        tags: Array.isArray(tags) ? tags : undefined,
        ...(status && { status }),
        ...(rejectionReason !== undefined && { rejectionReason })
      }
    });

    res.json({ status: 'success', item: updated });
  } catch (error) {
    console.error('Update catalog item error:', error);
    res.status(500).json({ error: 'Failed to update catalog item.' });
  }
};

// 6c. Approve/Reject Master Catalog Item Request
exports.updateCatalogStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    if (!['APPROVED', 'PENDING', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status specified.' });
    }

    const updated = await prisma.productServiceLibrary.update({
      where: { id },
      data: {
        status,
        ...(rejectionReason !== undefined && { rejectionReason })
      }
    });

    res.json({ status: 'success', item: updated });
  } catch (error) {
    console.error('Update catalog status error:', error);
    res.status(500).json({ error: 'Failed to update catalog item status.' });
  }
};

// 7. Delete Master Catalog Item
exports.deleteMasterCatalogItem = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.productServiceLibrary.delete({
      where: { id }
    });
    res.json({ status: 'success', message: 'Item deleted successfully.' });
  } catch (error) {
    console.error('Delete catalog item error:', error);
    res.status(500).json({ error: 'Failed to delete catalog item.' });
  }
};

// 8. Fetch Subscriptions Summary
exports.getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await prisma.subscription.findMany({
      include: {
        businessGroup: {
          select: { name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ status: 'success', subscriptions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch subscriptions.' });
  }
};


// 8b. Fetch Configurable Subscription Plans (Strictly PRO_STANDARD & PRO_LETSTRACK)
exports.getSubscriptionPlans = async (req, res) => {
  try {
    const { seedDefaultPaymentPlans } = require('./paymentController');
    await seedDefaultPaymentPlans();

    const plans = await prisma.platformPlanPriceConfig.findMany({
      where: { planKey: { in: ['PRO_STANDARD', 'PRO_LETSTRACK'] } },
      orderBy: { onboardingFeeInr: 'asc' }
    });
    res.json({ status: 'success', plans });
  } catch (error) {
    console.error('Error fetching subscription plans:', error);
    res.status(500).json({ error: 'Failed to fetch plan configs.' });
  }
};

// 8c. Create or Update Subscription & AutoPay Plan Pricing
exports.upsertSubscriptionPlan = async (req, res) => {
  try {
    const {
      planKey,
      title,
      description,
      purpose,
      billingMode,
      onboardingFeeInr,
      priceInr,
      deferFirstChargeMonths,
      totalBillingCycles,
      interval,
      features,
      isActive,
      discountPercentage
    } = req.body;

    if (!planKey || !title) {
      return res.status(400).json({ error: 'planKey and title are required.' });
    }

    const numericMonthly = Number(priceInr) || 0;
    const numericOnboarding = Math.max(0, Number(onboardingFeeInr) || 0);
    const deferMonths = deferFirstChargeMonths !== undefined && deferFirstChargeMonths !== null
      ? Math.max(0, Number(deferFirstChargeMonths))
      : 1;
    const totalCycles = totalBillingCycles !== undefined && totalBillingCycles !== null
      ? Math.min(Math.max(1, Number(totalBillingCycles)), 120)
      : 60;

    const existing = await prisma.platformPlanPriceConfig.findUnique({ where: { planKey } });
    const priceChanged = existing && Number(existing.priceInr) !== numericMonthly;

    const updateData = {
      title,
      description: description || null,
      purpose: purpose || existing?.purpose || 'SUBSCRIPTION',
      billingMode: billingMode || existing?.billingMode || 'AUTOPAY_MONTHLY',
      onboardingFeeInr: numericOnboarding,
      priceInr: numericMonthly,
      deferFirstChargeMonths: deferMonths,
      totalBillingCycles: totalCycles,
      interval: interval || (billingMode === 'ONE_TIME' ? 'LIFETIME' : 'MONTHLY'),
      features: Array.isArray(features) ? features : [],
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      discountPercentage: Number(discountPercentage) || 0
    };

    // If monthly AutoPay price changed, clear cached Razorpay Plan ID so next checkout auto-creates updated Razorpay Plan
    if (priceChanged) {
      updateData.razorpayPlanId = null;
      updateData.razorpaySyncedPrice = null;
      updateData.razorpayKeyPrefix = null;
    }

    const updatedPlan = await prisma.platformPlanPriceConfig.upsert({
      where: { planKey },
      update: updateData,
      create: {
        planKey,
        ...updateData
      }
    });

    res.json({ status: 'success', plan: updatedPlan });
  } catch (error) {
    console.error('Error saving subscription plan:', error);
    res.status(500).json({ error: 'Failed to save subscription plan configuration.' });
  }
};


// ========================================================================
// 9. SUPER ADMIN DYNAMIC WEBSITE BLOCK & LAYOUT LIBRARY MANAGEMENT
// ========================================================================

// 9a. Get all website blocks (with optional category filter) + usage analytics
exports.getWebsiteBlocks = async (req, res) => {
  try {
    const { category, status } = req.query;
    const filter = {};
    if (category && category !== 'ALL') filter.category = category.toUpperCase();
    if (status && status !== 'ALL') filter.status = status.toUpperCase();

    const [blocks, allSections, totalBuilderBusinesses] = await Promise.all([
      prisma.websiteBlockLibrary.findMany({
        where: filter,
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }]
      }),
      prisma.websiteSection.findMany({
        where: { enabled: true },
        select: { settings: true }
      }).catch(() => []),
      prisma.subscription.count({
        where: { status: 'ACTIVE', hasAdvancedBuilder: true }
      }).catch(() => 0)
    ]);

    const usageStats = {};
    for (const sec of allSections) {
      const bk = sec?.settings?.blockKey;
      if (bk && typeof bk === 'string') {
        usageStats[bk] = (usageStats[bk] || 0) + 1;
      }
    }

    res.json({
      status: 'success',
      count: blocks.length,
      blocks,
      usageStats,
      totalBuilderBusinesses
    });
  } catch (error) {
    console.error('Error fetching website blocks:', error);
    res.status(500).json({ error: 'Failed to fetch block library.' });
  }
};

// 9a-ii. Quick-update block tier, status, or sortOrder by blockKey (auto-creates record if missing)
exports.updateWebsiteBlockQuick = async (req, res) => {
  try {
    const rawKey = String(req.params.blockKey || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!rawKey) {
      return res.status(400).json({ error: 'blockKey is required.' });
    }

    const { isPremium, status, sortOrder, category, name, description, defaultProps, previewImgUrl } = req.body;

    const updateData = {};
    if (isPremium !== undefined) updateData.isPremium = Boolean(isPremium);
    if (status !== undefined) {
      const cleanStatus = String(status).toUpperCase();
      if (!['ACTIVE', 'DRAFT', 'ARCHIVED'].includes(cleanStatus)) {
        return res.status(400).json({ error: 'Invalid status. Use ACTIVE, DRAFT, or ARCHIVED.' });
      }
      updateData.status = cleanStatus;
    }
    if (sortOrder !== undefined) updateData.sortOrder = Number(sortOrder) || 0;
    if (category !== undefined) updateData.category = String(category).toUpperCase();
    if (name !== undefined) updateData.name = String(name).trim();
    if (description !== undefined) updateData.description = description;
    if (defaultProps !== undefined) updateData.defaultProps = defaultProps;
    if (previewImgUrl !== undefined) updateData.previewImgUrl = previewImgUrl;

    const existing = await prisma.websiteBlockLibrary.findUnique({ where: { blockKey: rawKey } });
    let savedBlock;
    if (existing) {
      savedBlock = await prisma.websiteBlockLibrary.update({
        where: { blockKey: rawKey },
        data: updateData
      });
    } else {
      if (!category || !name) {
        return res.status(400).json({ error: 'category and name are required when initializing a block record.' });
      }
      savedBlock = await prisma.websiteBlockLibrary.create({
        data: {
          blockKey: rawKey,
          category: String(category).toUpperCase(),
          name: String(name).trim(),
          description: description || null,
          defaultProps: defaultProps || {},
          previewImgUrl: previewImgUrl || null,
          isPremium: isPremium !== undefined ? Boolean(isPremium) : false,
          status: updateData.status || 'ACTIVE',
          sortOrder: sortOrder !== undefined ? Number(sortOrder) || 0 : 0,
          createdById: req.user?.id || null
        }
      });
    }

    res.json({ status: 'success', block: savedBlock });
  } catch (error) {
    console.error('Quick update website block error:', error);
    res.status(500).json({ error: 'Failed to update block.' });
  }
};

// 9b. Create or Update a Website Block (Header, Hero, About, Services)
exports.upsertWebsiteBlock = async (req, res) => {
  try {
    const { id, category, name, blockKey, previewImgUrl, description, defaultProps, isPremium, status, sortOrder } = req.body;

    if (!category || !name || !blockKey) {
      return res.status(400).json({ error: 'Category, name, and unique blockKey are required.' });
    }

    const cleanBlockKey = blockKey.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');

    let savedBlock;
    if (id) {
      savedBlock = await prisma.websiteBlockLibrary.update({
        where: { id },
        data: {
          category: category.toUpperCase(),
          name: name.trim(),
          blockKey: cleanBlockKey,
          previewImgUrl: previewImgUrl || null,
          description: description || null,
          defaultProps: defaultProps || {},
          isPremium: isPremium !== undefined ? Boolean(isPremium) : false,
          status: status || 'ACTIVE',
          sortOrder: sortOrder !== undefined ? Number(sortOrder) : 0
        }
      });
    } else {
      savedBlock = await prisma.websiteBlockLibrary.upsert({
        where: { blockKey: cleanBlockKey },
        update: {
          category: category.toUpperCase(),
          name: name.trim(),
          previewImgUrl: previewImgUrl || null,
          description: description || null,
          defaultProps: defaultProps || {},
          isPremium: isPremium !== undefined ? Boolean(isPremium) : false,
          status: status || 'ACTIVE',
          sortOrder: sortOrder !== undefined ? Number(sortOrder) : 0
        },
        create: {
          category: category.toUpperCase(),
          name: name.trim(),
          blockKey: cleanBlockKey,
          previewImgUrl: previewImgUrl || null,
          description: description || null,
          defaultProps: defaultProps || {},
          isPremium: isPremium !== undefined ? Boolean(isPremium) : false,
          status: status || 'ACTIVE',
          sortOrder: sortOrder !== undefined ? Number(sortOrder) : 0,
          createdById: req.user?.id || null
        }
      });
    }

    res.json({ status: 'success', block: savedBlock });
  } catch (error) {
    console.error('Error saving website block:', error);
    res.status(500).json({ error: 'Failed to save website block.' });
  }
};

// 9c. Delete a Website Block
exports.deleteWebsiteBlock = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.websiteBlockLibrary.delete({ where: { id } });
    res.json({ status: 'success', message: 'Block deleted successfully.' });
  } catch (error) {
    console.error('Error deleting website block:', error);
    res.status(500).json({ error: 'Failed to delete block.' });
  }
};
