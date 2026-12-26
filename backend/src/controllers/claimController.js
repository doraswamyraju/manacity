const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { provisionLetsTrackTenant } = require('../services/letsTrackService');
const prisma = new PrismaClient();

// 1b. PUBLIC: Get Claimable Business Profile Preview & Paid Packages by Slug/ID (for /claim/:slug)
exports.getClaimableProfileBySlug = async (req, res) => {
  try {
    const rawSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!rawSlug) {
      return res.status(400).json({ error: 'Business slug is required.' });
    }

    let bg = null;
    const dl = await prisma.directoryListing.findFirst({
      where: { slug: rawSlug },
      include: { businessGroup: { include: { directoryListing: true, locations: true } } }
    });
    if (dl?.businessGroup) bg = dl.businessGroup;

    if (!bg) {
      const web = await prisma.website.findFirst({
        where: { subdomain: rawSlug },
        include: { businessGroup: { include: { directoryListing: true, locations: true } } }
      });
      if (web?.businessGroup) bg = web.businessGroup;
    }

    if (!bg && rawSlug.length === 24) {
      bg = await prisma.businessGroup.findUnique({
        where: { id: rawSlug },
        include: { directoryListing: true, locations: true }
      }).catch(() => null);
    }

    if (!bg) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const { seedDefaultPaymentPlans } = require('./paymentController');
    await seedDefaultPaymentPlans();

    const rawPlan = String(req.query.plan || '').trim().toUpperCase();
    const requestedPlanKey = ['PRO_STANDARD', 'PRO_LETSTRACK'].includes(rawPlan) ? rawPlan : null;

    const [heldLeadsCount, plans] = await Promise.all([
      prisma.lead.count({ where: { businessGroupId: bg.id, heldForClaim: true } }).catch(() => 0),
      prisma.platformPlanPriceConfig.findMany({
        where: {
          planKey: requestedPlanKey ? requestedPlanKey : { in: ['PRO_STANDARD', 'PRO_LETSTRACK'] },
          isActive: true
        },
        orderBy: { onboardingFeeInr: 'asc' }
      })
    ]);

    return res.json({
      status: 'success',
      lockedPlanKey: requestedPlanKey,
      business: {
        id: bg.id,
        name: bg.name,
        slug: bg.directoryListing?.slug || rawSlug,
        category: bg.category || bg.directoryListing?.category || 'Local Business',
        city: bg.city || bg.locations?.[0]?.city || 'tirupati',
        address: bg.address || bg.locations?.[0]?.address || '',
        logoUrl: bg.logoUrl || null,
        coverImageUrl: bg.coverImageUrl || null,
        rating: bg.googleRating ?? 4.9,
        reviewCount: bg.googleReviewCount ?? 0,
        googlePlaceId: bg.googlePlaceId || null,
        isAllotted: bg.isAllotted !== false,
        claimStatus: bg.claimStatus || (bg.isAllotted === false ? 'UNCLAIMED' : 'CLAIMED'),
        approvalStatus: bg.approvalStatus || 'APPROVED',
        selectedPlanKey: bg.selectedPlanKey || 'PRO_STANDARD',
        paymentMode: bg.paymentMode || 'REQUIRED',
        heldLeadsCount
      },
      plans
    });
  } catch (error) {
    console.error('Get claimable profile error:', error);
    return res.status(500).json({ error: 'Failed to load business profile.' });
  }
};

// 1. Check if business already exists in ManaCity DB by googlePlaceId or businessGroupId
exports.checkBusinessExists = async (req, res) => {
  try {
    const { googlePlaceId, businessGroupId } = req.query;

    if (!googlePlaceId && !businessGroupId) {
      return res.status(400).json({ error: 'googlePlaceId or businessGroupId parameter is required.' });
    }

    let existingGroup = null;
    let existingLocation = null;

    if (businessGroupId) {
      existingGroup = await prisma.businessGroup.findUnique({
        where: { id: businessGroupId },
        select: {
          id: true,
          name: true,
          status: true,
          ownerId: true,
          googlePlaceId: true,
          isAllotted: true,
          claimStatus: true
        }
      });
    }

    if (!existingGroup && googlePlaceId) {
      existingLocation = await prisma.location.findFirst({
        where: { googlePlaceId },
        include: {
          businessGroup: {
            select: {
              id: true,
              name: true,
              status: true,
              ownerId: true,
              googlePlaceId: true,
              isAllotted: true,
              claimStatus: true
            }
          }
        }
      });

      existingGroup = await prisma.businessGroup.findFirst({
        where: { googlePlaceId },
        select: {
          id: true,
          name: true,
          status: true,
          ownerId: true,
          googlePlaceId: true,
          isAllotted: true,
          claimStatus: true
        }
      });
    }

    const matchedGroup = existingLocation?.businessGroup || existingGroup;

    if (existingLocation || matchedGroup) {
      const businessName = matchedGroup?.name || existingLocation?.name;
      const targetGroupId = matchedGroup?.id || existingLocation?.businessGroupId;

      return res.json({
        exists: true,
        canImport: false,
        message: `Business "${businessName}" is already listed on ManaCity.`,
        businessInfo: {
          businessGroupId: targetGroupId,
          locationId: existingLocation?.id,
          name: businessName,
          googlePlaceId: matchedGroup?.googlePlaceId || googlePlaceId || null,
          isAllotted: matchedGroup?.isAllotted !== false,
          claimStatus: matchedGroup?.claimStatus || 'CLAIMED'
        }
      });
    }

    return res.json({
      exists: false,
      canImport: true,
      message: 'Business is not listed yet. You can import or onboard it.'
    });
  } catch (error) {
    console.error('Check business exists error:', error);
    return res.status(500).json({ error: 'Failed to check business existence.' });
  }
};

// 2. Submit a Claim Request with document proof (GST, Udyam, Labour License, Trade License, etc.)
// Supports BOTH Google Places businesses (googlePlaceId) AND manually created from-scratch businesses (businessGroupId)
exports.submitClaimRequest = async (req, res) => {
  try {
    const {
      businessGroupId,
      googlePlaceId,
      businessName,
      applicantName,
      applicantPhone,
      applicantEmail,
      roleInBusiness,
      documentType,
      documentNumber
    } = req.body;

    if ((!businessGroupId && !googlePlaceId) || !businessName || !applicantName || !applicantPhone || !documentType) {
      return res.status(400).json({
        error: 'Missing required fields: business reference (businessGroupId or googlePlaceId), businessName, applicantName, applicantPhone, and documentType.'
      });
    }

    // File check from multer
    if (!req.file) {
      return res.status(400).json({
        error: 'Proof document file (GST / Udyam / Labour License / Registration copy) is required.'
      });
    }

    // Locate target BusinessGroup so we can link and mark it CLAIM_PENDING
    let targetGroup = null;
    if (businessGroupId) {
      targetGroup = await prisma.businessGroup.findUnique({ where: { id: businessGroupId } }).catch(() => null);
    }
    if (!targetGroup && googlePlaceId) {
      targetGroup = await prisma.businessGroup.findFirst({ where: { googlePlaceId } }).catch(() => null);
    }

    const documentUrl = `/uploads/claim-documents/${req.file.filename}`;
    const applicantUserId = req.user?.id || null;

    const claimRequest = await prisma.businessClaimRequest.create({
      data: {
        googlePlaceId: googlePlaceId || targetGroup?.googlePlaceId || null,
        businessGroupId: targetGroup?.id || businessGroupId || null,
        businessName: businessName.trim(),
        applicantUserId,
        applicantName: applicantName.trim(),
        applicantPhone: applicantPhone.trim(),
        applicantEmail: applicantEmail ? applicantEmail.trim().toLowerCase() : null,
        roleInBusiness: roleInBusiness || 'Owner',
        documentType,
        documentNumber: documentNumber ? documentNumber.trim() : null,
        documentUrl,
        status: 'PENDING'
      }
    });

    // Flag the business as CLAIM_PENDING if it is currently unclaimed
    if (targetGroup && targetGroup.isAllotted === false) {
      await prisma.businessGroup.update({
        where: { id: targetGroup.id },
        data: { claimStatus: 'CLAIM_PENDING' }
      }).catch(() => {});
    }

    return res.json({
      status: 'success',
      message: 'Claim request submitted successfully. Our verification team will review your document and assign the profile shortly.',
      claimRequest
    });
  } catch (error) {
    console.error('Submit claim request error:', error);
    return res.status(500).json({ error: 'Failed to submit claim request.' });
  }
};

// 3. Admin: Get all claim requests (enriched with target business info & held leads count)
exports.getClaimRequests = async (req, res) => {
  try {
    const { status } = req.query;
    const whereClause = status && status !== 'ALL' ? { status } : {};

    const claims = await prisma.businessClaimRequest.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' }
    });

    // Enrich with linked BusinessGroup & held leads count
    const enrichedClaims = await Promise.all(
      claims.map(async (c) => {
        let targetBusiness = null;
        if (c.businessGroupId) {
          targetBusiness = await prisma.businessGroup.findUnique({
            where: { id: c.businessGroupId },
            select: {
              id: true,
              name: true,
              city: true,
              category: true,
              isAllotted: true,
              claimStatus: true,
              owner: { select: { id: true, name: true, email: true } }
            }
          }).catch(() => null);
        } else if (c.googlePlaceId) {
          targetBusiness = await prisma.businessGroup.findFirst({
            where: { googlePlaceId: c.googlePlaceId },
            select: {
              id: true,
              name: true,
              city: true,
              category: true,
              isAllotted: true,
              claimStatus: true,
              owner: { select: { id: true, name: true, email: true } }
            }
          }).catch(() => null);
        }

        const heldLeadsCount = targetBusiness
          ? await prisma.lead.count({ where: { businessGroupId: targetBusiness.id, heldForClaim: true } }).catch(() => 0)
          : 0;

        return {
          ...c,
          targetBusiness,
          heldLeadsCount
        };
      })
    );

    return res.json({
      status: 'success',
      claims: enrichedClaims
    });
  } catch (error) {
    console.error('Get claim requests error:', error);
    return res.status(500).json({ error: 'Failed to retrieve claim requests.' });
  }
};

// 4. Admin: Verify (Approve & Assign / Reject) Claim Request
exports.verifyClaimRequest = async (req, res) => {
  try {
    const { claimId } = req.params;
    const {
      action,
      rejectionReason,
      assignUserEmail,
      assignUserId,
      adminNotes,
      releaseHeldLeads = true
    } = req.body; // action: 'APPROVE' or 'REJECT'

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action. Must be APPROVE or REJECT.' });
    }

    const claim = await prisma.businessClaimRequest.findUnique({
      where: { id: claimId }
    });

    if (!claim) {
      return res.status(404).json({ error: 'Claim request not found.' });
    }

    // Locate target business group by businessGroupId first, then googlePlaceId
    let targetGroup = null;
    if (claim.businessGroupId) {
      targetGroup = await prisma.businessGroup.findUnique({ where: { id: claim.businessGroupId } }).catch(() => null);
    }
    if (!targetGroup && claim.googlePlaceId) {
      targetGroup = await prisma.businessGroup.findFirst({ where: { googlePlaceId: claim.googlePlaceId } }).catch(() => null);
    }

    if (action === 'REJECT') {
      const updatedClaim = await prisma.businessClaimRequest.update({
        where: { id: claimId },
        data: {
          status: 'REJECTED',
          rejectionReason: rejectionReason || 'Document verification failed.',
          adminNotes: adminNotes || null,
          reviewedById: req.user?.id || null,
          reviewedAt: new Date()
        }
      });

      if (targetGroup && targetGroup.isAllotted === false) {
        await prisma.businessGroup.update({
          where: { id: targetGroup.id },
          data: { claimStatus: 'UNCLAIMED' }
        }).catch(() => {});
      }

      return res.json({
        status: 'success',
        message: 'Claim request rejected.',
        claim: updatedClaim
      });
    }

    // APPROVE flow: resolve target client user (explicit assignUserId > assignUserEmail > applicantUserId > applicantEmail)
    let resolvedOwnerId = assignUserId || null;
    const emailToAssign = (assignUserEmail || claim.applicantEmail || '').trim().toLowerCase();

    if (!resolvedOwnerId && emailToAssign) {
      let user = await prisma.user.findUnique({ where: { email: emailToAssign } });
      if (!user) {
        const passwordHash = await bcrypt.hash('Password123!', 10);
        user = await prisma.user.create({
          data: {
            name: claim.applicantName || emailToAssign.split('@')[0],
            email: emailToAssign,
            phone: claim.applicantPhone || null,
            passwordHash,
            role: 'BUSINESS_OWNER'
          }
        });
      }
      resolvedOwnerId = user.id;
    }

    if (!resolvedOwnerId && claim.applicantUserId) {
      resolvedOwnerId = claim.applicantUserId;
    }

    if (!resolvedOwnerId) {
      return res.status(400).json({
        error: 'Please provide a client email address to assign this business profile to.'
      });
    }

    let updatedBusiness = null;
    if (targetGroup) {
      const includesLetsTrack = targetGroup.selectedPlanKey === 'PRO_LETSTRACK' || Boolean(targetGroup.hasLetsTrackAddon);
      updatedBusiness = await prisma.businessGroup.update({
        where: { id: targetGroup.id },
        data: {
          ownerId: resolvedOwnerId,
          status: 'LIVE',
          approvalStatus: 'APPROVED',
          isAllotted: true,
          claimStatus: 'CLAIMED',
          paymentMode: targetGroup.paymentMode === 'PAID_PENDING_APPROVAL' ? 'PAID_APPROVED' : (targetGroup.paymentMode || 'BYPASSED'),
          hasLetsTrackAddon: includesLetsTrack,
          // Reset any stale LetsTrack binding before re-provisioning for verified client
          letsTrackApiKey: null,
          letsTrackTenantId: null
        },
        include: {
          owner: { select: { id: true, name: true, email: true, role: true } },
          directoryListing: { select: { slug: true } }
        }
      });

      // Activate paid subscription upon Super Admin claim approval
      await prisma.subscription.updateMany({
        where: { businessGroupId: targetGroup.id, status: 'TRIAL' },
        data: { status: 'ACTIVE', hasLetsTrack: includesLetsTrack }
      }).catch(() => {});

      if (releaseHeldLeads) {
        await prisma.lead.updateMany({
          where: { businessGroupId: targetGroup.id, heldForClaim: true },
          data: { heldForClaim: false, status: 'NEW' }
        }).catch(() => {});
      }

      // Provision isolated LetsTrack tenant strictly for PRO_LETSTRACK (₹6,000 + ₹499/mo) package
      if (includesLetsTrack && updatedBusiness.owner && updatedBusiness.owner.role !== 'SUPER_ADMIN') {
        provisionLetsTrackTenant({
          businessGroupId: updatedBusiness.id,
          businessGroup: updatedBusiness,
          ownerUser: updatedBusiness.owner,
          businessName: updatedBusiness.name,
          domain: `https://manacity.in/site/${updatedBusiness.directoryListing?.slug || updatedBusiness.id}`,
          ownerName: updatedBusiness.owner.name || updatedBusiness.name,
          ownerEmail: updatedBusiness.owner.email
        })
          .then(async (ltRes) => {
            if (ltRes && ltRes.apiKey) {
              await prisma.businessGroup.update({
                where: { id: updatedBusiness.id },
                data: { letsTrackApiKey: ltRes.apiKey, letsTrackTenantId: ltRes.tenantId }
              });
            }
          })
          .catch((err) => console.warn('Claim approval LetsTrack provisioning warning:', err.message));
      }
    }

    const updatedClaim = await prisma.businessClaimRequest.update({
      where: { id: claimId },
      data: {
        status: 'APPROVED',
        assignedUserId: resolvedOwnerId,
        adminNotes: adminNotes || null,
        reviewedById: req.user?.id || null,
        reviewedAt: new Date()
      }
    });

    return res.json({
      status: 'success',
      message: 'Claim approved and business profile assigned to the verified client.',
      claim: updatedClaim,
      business: updatedBusiness
    });
  } catch (error) {
    console.error('Verify claim request error:', error);
    return res.status(500).json({ error: 'Failed to process claim verification.' });
  }
};
