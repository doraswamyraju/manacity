const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const hasActiveProPlan = (bg) => {
  if (!bg || bg.isAllotted === false) return false;
  if (!Array.isArray(bg.subscriptions)) return false;
  return bg.subscriptions.some(
    (s) => s.status === 'ACTIVE' && String(s.tier || 'FREE').toUpperCase() !== 'FREE'
  );
};

const hasActiveLiveTracking = (bg) => {
  if (!hasActiveProPlan(bg)) return false;
  const sub = Array.isArray(bg.subscriptions) ? bg.subscriptions[0] : null;
  if (!sub || !sub.hasLiveTracking) return false;
  if (sub.liveTrackingExpiresAt && new Date(sub.liveTrackingExpiresAt) <= new Date()) return false;
  return true;
};

// Get Directory Listing by City and Business Slug
exports.getDirectoryListing = async (req, res) => {
  try {
    const { city, slug } = req.params;
    const listing = await prisma.directoryListing.findUnique({
      where: {
        city_slug: {
          city: city.toLowerCase(),
          slug: slug.toLowerCase()
        }
      },
      include: {
        businessGroup: {
          include: {
            services: true,
            products: true,
            websiteConfig: true
          }
        }
      }
    });

    if (!listing) {
      return res.status(404).json({ error: 'Directory listing not found' });
    }

    // Increment view count
    await prisma.directoryListing.update({
      where: { id: listing.id },
      data: { viewCount: { increment: 1 } }
    });

    return res.status(200).json({ listing });
  } catch (error) {
    console.error('Error fetching directory listing:', error);
    return res.status(500).json({ error: 'Failed to fetch directory listing' });
  }
};

// Search / Filter Directory Listings for Public Portal
exports.searchDirectoryListings = async (req, res) => {
  try {
    const { city } = req.params;
    const { query, category } = req.query;
    const cityStr = (city || 'tirupati').toLowerCase();

    // Query all LIVE BusinessGroups (exclude DISABLED, PENDING_APPROVAL, REJECTED)
    const businessGroups = await prisma.businessGroup.findMany({
      where: {
        status: { notIn: ['DISABLED', 'PENDING_APPROVAL', 'REJECTED'] }
      },
      include: {
        directoryListing: true,
        locations: true,
        services: true,
        products: true,
        subscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const isTestAccount = (bName) => (bName || '').toLowerCase().includes('manacity test');

    let filteredGroups = businessGroups.filter(bg => {
      if (isTestAccount(bg.name)) return false;
      if (['PENDING_APPROVAL', 'REJECTED'].includes(bg.approvalStatus)) return false;
      const bgCity = (bg.city || bg.locations?.[0]?.city || 'tirupati').toLowerCase();
      const matchCity = cityStr === 'all' || bgCity === cityStr;

      let matchCat = true;
      if (category && category !== 'All') {
        const bgCat = (bg.category || bg.directoryListing?.category || bg.locations?.[0]?.category || '').toLowerCase();
        matchCat = bgCat.includes(category.toLowerCase());
      }

      let matchQuery = true;
      if (query && query.trim()) {
        const q = query.trim().toLowerCase();
        const bName = bg.name.toLowerCase();
        const bCat = (bg.category || bg.directoryListing?.category || '').toLowerCase();
        const bAddr = (bg.address || '').toLowerCase();
        matchQuery = bName.includes(q) || bCat.includes(q) || bAddr.includes(q);
      }

      return matchCity && matchCat && matchQuery;
    });

    // Deduplicate by business name / normalized slug / googlePlaceId to guarantee zero duplicates
    const seenBusiness = new Set();
    const uniqueGroups = [];

    for (const bg of filteredGroups) {
      const normName = (bg.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const placeKey = bg.googlePlaceId ? `gp_${bg.googlePlaceId}` : null;
      const nameKey = `nm_${normName}`;

      if (placeKey && seenBusiness.has(placeKey)) continue;
      if (seenBusiness.has(nameKey)) continue;

      if (placeKey) seenBusiness.add(placeKey);
      seenBusiness.add(nameKey);
      uniqueGroups.push(bg);
    }

    const formattedListings = uniqueGroups
      .sort((a, b) => Number(Boolean(b.isPopular)) - Number(Boolean(a.isPopular)))
      .map(bg => {
      const listing = bg.directoryListing;
      const loc = bg.locations?.[0];
      const safeCity = (bg.city || loc?.city || cityStr).toLowerCase();

      let primaryName = bg.name.split(/[-|:|–]/)[0].trim();
      if (!primaryName || primaryName.length < 3) primaryName = bg.name;
      let cleanSlug = primaryName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (cleanSlug.length > 30) cleanSlug = cleanSlug.substring(0, 30).replace(/-+$/, '');
      if (!cleanSlug) cleanSlug = 'business';

      const slug = listing?.slug || cleanSlug;

      const rawRating = bg.googleRating !== null && bg.googleRating !== undefined ? bg.googleRating : (listing?.rating !== null && listing?.rating !== undefined ? listing.rating : 4.9);
      const rawReviewCount = bg.googleReviewCount !== null && bg.googleReviewCount !== undefined ? bg.googleReviewCount : (listing?.reviewCount !== null && listing?.reviewCount !== undefined ? listing.reviewCount : 0);

      const isAllotted = bg.isAllotted !== false;
      const isProPlan = hasActiveProPlan(bg);
      const claimStatus = bg.claimStatus || (isAllotted ? 'CLAIMED' : 'UNCLAIMED');

      return {
        id: bg.id,
        businessName: bg.name,
        category: bg.category || listing?.category || loc?.category || 'General Business',
        city: safeCity,
        slug,
        subdomain: bg.subdomain || null,
        rating: rawRating,
        reviewCount: rawReviewCount,
        phone: isProPlan ? (bg.mobileNumber || bg.whatsAppNumber || loc?.phone || '9876543210') : null,
        whatsApp: isProPlan ? (bg.whatsAppNumber || bg.mobileNumber || '9876543210') : null,
        address: bg.address || loc?.address || `${safeCity.charAt(0).toUpperCase() + safeCity.slice(1)}, Andhra Pradesh`,
        websiteUrl: bg.website || (listing ? listing.websiteUrl : null),
        logoUrl: bg.logoUrl || null,
        coverImage: bg.coverImageUrl || (loc?.photos && loc.photos.length > 0 ? loc.photos[0] : null),
        coverImageUrl: bg.coverImageUrl || (loc?.photos && loc.photos.length > 0 ? loc.photos[0] : null),
        verified: isAllotted && bg.isVerified !== false,
        isAllotted,
        isProPlan,
        planTier: isProPlan ? 'PRO' : 'FREE',
        claimStatus,
        isPopular: Boolean(bg.isPopular),
        hasLiveTracking: hasActiveLiveTracking(bg),
        avgResponseMinutes: bg.avgResponseMinutes || 15,
        isAvailableToday: bg.isAvailableToday !== false,
        googlePlaceId: bg.googlePlaceId || null,
        isOpenNow: true,
        googleMapsLink: bg.googleMapsLink || loc?.googleMapsLink || (bg.googlePlaceId ? ('https://www.google.com/maps/place/?q=place_id:' + bg.googlePlaceId) : null),
        googleReviewUrl: bg.googleReviewUrl || (bg.googlePlaceId ? ('https://search.google.com/local/writereview?placeid=' + bg.googlePlaceId) : null),
        services: bg.services && bg.services.length > 0
          ? bg.services.map(s => s.name)
          : ['Direct Service Delivery', 'Verified Local Business', 'Customer Support'],
        products: bg.products && bg.products.length > 0
          ? bg.products.map(p => p.name)
          : []
      };
    });

    return res.status(200).json({ listings: formattedListings });
  } catch (error) {
    console.error('Error searching directory listings:', error);
    return res.status(500).json({ error: 'Failed to search directory listings' });
  }
};

// Record Visitor Lead & Button Click Telemetry
exports.recordLeadOrClick = async (req, res) => {
  try {
    const { businessGroupId, channel, contactName, contactEmail, contactPhone, message, visitorLocation, viewedServices, viewedProducts } = req.body;

    if (!businessGroupId || !channel) {
      return res.status(400).json({ error: 'businessGroupId and channel are required' });
    }

    // Check whether business is allotted to a client; if not, hold lead in ManaCity without dispatching to client
    const targetBusiness = await prisma.businessGroup.findUnique({
      where: { id: businessGroupId },
      select: { id: true, isAllotted: true }
    }).catch(() => null);

    const isUnallotted = targetBusiness && targetBusiness.isAllotted === false;

    const lead = await prisma.lead.create({
      data: {
        businessGroupId,
        channel,
        contactName,
        contactEmail,
        contactPhone,
        message,
        visitorLocation: visitorLocation || 'Unknown',
        viewedServices: viewedServices || [],
        viewedProducts: viewedProducts || [],
        heldForClaim: Boolean(isUnallotted),
        status: isUnallotted ? 'HELD_UNCLAIMED' : 'NEW'
      }
    });

    // Update counters on directory listing
    if (channel === 'CALL') {
      await prisma.directoryListing.updateMany({
        where: { businessGroupId },
        data: { callClicks: { increment: 1 } }
      });
    } else if (channel === 'WHATSAPP') {
      await prisma.directoryListing.updateMany({
        where: { businessGroupId },
        data: { whatsAppClicks: { increment: 1 } }
      });
    }

    return res.status(200).json({
      message: isUnallotted
        ? 'Enquiry recorded by ManaCity. Leads are held until this business profile is claimed and verified.'
        : 'Lead recorded successfully',
      heldForClaim: Boolean(isUnallotted),
      lead
    });
  } catch (error) {
    console.error('Error recording lead:', error);
    return res.status(500).json({ error: 'Failed to record lead' });
  }
};

// Get Dashboard Leads for Business Owner (strictly excludes leads held for unclaimed/unallotted profiles)
exports.getBusinessLeads = async (req, res) => {
  try {
    const { businessGroupId } = req.params;
    const isSuperAdmin = req.user?.role === 'SUPER_ADMIN';

    const bg = await prisma.businessGroup.findUnique({
      where: { id: businessGroupId },
      select: { id: true, isAllotted: true }
    }).catch(() => null);

    // Never expose leads to a client if the business is not allotted yet
    if (!isSuperAdmin && bg && bg.isAllotted === false) {
      return res.status(200).json({
        summary: { totalLeads: 0, callClicks: 0, whatsAppClicks: 0, totalViews: 0 },
        leads: [],
        unallotted: true
      });
    }

    const leads = await prisma.lead.findMany({
      where: isSuperAdmin
        ? { businessGroupId }
        : { businessGroupId, heldForClaim: { not: true } },
      orderBy: { createdAt: 'desc' }
    });

    const listing = await prisma.directoryListing.findUnique({
      where: { businessGroupId }
    });

    return res.status(200).json({
      summary: {
        totalLeads: leads.length,
        callClicks: listing ? listing.callClicks : 0,
        whatsAppClicks: listing ? listing.whatsAppClicks : 0,
        totalViews: listing ? listing.viewCount : 0
      },
      leads
    });
  } catch (error) {
    console.error('Error fetching leads summary:', error);
    return res.status(500).json({ error: 'Failed to fetch business leads' });
  }
};

// Let's Track Telemetry Endpoint (Strictly Scoped to Authorized Owner & Assigned Team)
exports.letsTrackTelemetry = async (req, res) => {
  try {
    const { businessGroupId, visitorIp, locationCity, deviceType, pageViewed } = req.body;

    if (!businessGroupId) {
      return res.status(400).json({ error: 'businessGroupId is required' });
    }

    const bg = await prisma.businessGroup.findUnique({
      where: { id: businessGroupId },
      select: { id: true, name: true, ownerId: true, isAllotted: true }
    });

    if (!bg) {
      return res.status(404).json({ error: 'Business group not found' });
    }

    // Do not notify client owners if the business is not allotted yet
    const shouldNotify = bg.isAllotted !== false;

    // Find assigned team members for this business group
    const teamMembers = await prisma.user.findMany({
      where: { assignedBusinessId: businessGroupId },
      select: { id: true, email: true }
    }).catch(() => []);

    const authorizedUserIds = shouldNotify
      ? [bg.ownerId, ...teamMembers.map(t => t.id)].filter(Boolean)
      : [];

    const trackRecord = await prisma.letsTrackVisitor.create({
      data: {
        businessGroupId,
        visitorIp: visitorIp || req.ip || '127.0.0.1',
        locationCity: locationCity || 'Tirupati',
        deviceType: deviceType || 'Desktop Browser',
        pageViewed: pageViewed || 'Storefront Website',
        notifiedOwner: shouldNotify,
        metadata: JSON.stringify({ authorizedUserIds })
      }
    });

    return res.status(200).json({
      status: 'success',
      message: "Let's Track telemetry captured for authorized owner and team.",
      record: trackRecord,
      authorizedUserIds
    });
  } catch (error) {
    console.error("Error in Let's Track telemetry:", error);
    return res.status(500).json({ error: "Failed to record Let's Track telemetry" });
  }
};

// Unified Live Search: Master Catalog Items + ManaCity Verified Businesses
exports.searchUnified = async (req, res) => {
  try {
    const { city, query } = req.query;

    if (!query || query.trim().length < 2) {
      return res.status(200).json({ masterItems: [], businesses: [], hasResults: false });
    }

    const q = query.trim().toLowerCase();
    const cityStr = (city || 'tirupati').toLowerCase();

    // 1. Search Master Library Products & Services (Safe JS filter for MongoDB compatibility)
    const allMasterItems = await prisma.productServiceLibrary.findMany({
      where: { status: 'APPROVED' },
      take: 100
    });

    const masterItems = allMasterItems.filter(item => {
      const nameMatch = item.name && item.name.toLowerCase().includes(q);
      const catMatch = item.category && item.category.toLowerCase().includes(q);
      const descMatch = item.description && item.description.toLowerCase().includes(q);
      return nameMatch || catMatch || descMatch;
    }).slice(0, 6);

    // For each master item, find matching business vendors in city
    const masterItemsWithVendors = await Promise.all(masterItems.map(async (item) => {
      const services = await prisma.businessService.findMany({
        where: { libraryItemId: item.id },
        include: {
          businessGroup: {
            include: {
              directoryListing: true,
              locations: true
            }
          }
        }
      });
      const products = await prisma.businessProduct.findMany({
        where: { libraryItemId: item.id },
        include: {
          businessGroup: {
            include: {
              directoryListing: true,
              locations: true
            }
          }
        }
      });

      const rawVendors = [...services.map(s => s.businessGroup), ...products.map(p => p.businessGroup)].filter(Boolean);
      const vendors = [];
      const seenBg = new Set();

      rawVendors.forEach(bg => {
        if (!seenBg.has(bg.id) && bg.status !== 'DISABLED') {
          seenBg.add(bg.id);
          const listing = bg.directoryListing;
          vendors.push({
            id: bg.id,
            name: bg.name,
            slug: listing ? listing.slug : bg.subdomain,
            city: bg.city || cityStr,
            phone: bg.mobileNumber || bg.whatsAppNumber,
            rating: bg.googleRating || bg.rating || 4.9,
            reviewCount: bg.googleReviewCount || bg.reviewCount || 63,
            logoUrl: bg.logoUrl
          });
        }
      });

      return {
        id: item.id,
        name: item.name,
        slug: item.slug,
        type: item.type,
        category: item.category,
        defaultPrice: item.defaultPrice,
        description: item.description,
        vendorCount: vendors.length,
        vendors
      };
    }));

    // 2. Search Registered ManaCity Businesses
    let listings = await prisma.directoryListing.findMany({
      where: cityStr !== 'all' ? { city: cityStr } : {},
      include: {
        businessGroup: {
          include: { locations: true }
        }
      }
    });

    listings = listings.filter(
      (l) =>
        l.businessGroup &&
        !['DISABLED', 'PENDING_APPROVAL', 'REJECTED'].includes(l.businessGroup.status) &&
        !['PENDING_APPROVAL', 'REJECTED'].includes(l.businessGroup.approvalStatus)
    );
    const matchingListings = listings.filter(l =>
      (l.businessGroup && l.businessGroup.name.toLowerCase().includes(q)) ||
      (l.category && l.category.toLowerCase().includes(q))
    ).slice(0, 4).map(l => ({
      id: l.id,
      businessName: l.businessGroup ? l.businessGroup.name : 'Local Business',
      category: l.category || 'General Business',
      city: l.city,
      slug: l.slug,
      rating: l.rating || 4.9,
      reviewCount: l.reviewCount || 63,
      phone: l.contactPhone || (l.businessGroup ? l.businessGroup.mobileNumber : ''),
      address: l.businessGroup ? l.businessGroup.address : l.city,
      isVerifiedManaCity: true
    }));

    const hasResults = masterItemsWithVendors.length > 0 || matchingListings.length > 0;

    return res.status(200).json({
      masterItems: masterItemsWithVendors,
      businesses: matchingListings,
      hasResults
    });
  } catch (error) {
    console.error('Error in unified search:', error);
    return res.status(500).json({ error: 'Failed to perform unified search' });
  }
};

// Record Unmatched Search Query for Super Admin Team
exports.recordUnmatchedSearch = async (req, res) => {
  try {
    const { searchQuery, city, customerName, customerPhone, customerEmail, notes } = req.body;

    if (!searchQuery) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const logEntry = await prisma.auditLog.create({
      data: {
        action: 'UNMATCHED_SEARCH_QUERY',
        target: searchQuery,
        metadata: JSON.stringify({
          city: city || 'Tirupati',
          customerName: customerName || 'Anonymous Visitor',
          customerPhone: customerPhone || '',
          customerEmail: customerEmail || '',
          notes: notes || 'Product/Service not found in system. Requested provider onboarding.',
          status: 'PENDING_ADMIN_REVIEW'
        })
      }
    });

    return res.status(200).json({
      status: 'success',
      message: 'Unmatched search request submitted to ManaCity Super Admin team successfully!',
      requestId: logEntry.id
    });
  } catch (error) {
    console.error('Error recording unmatched search query:', error);
    return res.status(500).json({ error: 'Failed to record unmatched search query' });
  }
};

// Get Service Details & All Verified Vendors for Dedicated Product/Service Page
exports.getServiceDetails = async (req, res) => {
  try {
    const { slug, city } = req.params;
    const cityStr = (city || 'tirupati').toLowerCase();

    // Find master product/service in library (Safely handle MongoDB ObjectId validation)
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(slug);
    let masterItem = await prisma.productServiceLibrary.findFirst({
      where: isObjectId ? { OR: [{ slug: slug.toLowerCase() }, { id: slug }] } : { slug: slug.toLowerCase() }
    });

    if (!masterItem) {
      // Fallback matching by name slugification or category matching
      const allItems = await prisma.productServiceLibrary.findMany({ where: { status: 'APPROVED' } });
      const slugClean = slug.toLowerCase().replace(/[^a-z0-9]+/g, '');
      masterItem = allItems.find(i => {
        const sClean = (i.slug || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        const nClean = (i.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        const cClean = (i.category || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        return (sClean && sClean === slugClean) || (nClean && nClean === slugClean) || (cClean && cClean === slugClean);
      });
    }

    if (!masterItem) {
      // Dynamic fallback master item creation so no service slug ever returns 404
      const formattedName = slug
        .split('-')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      masterItem = {
        id: slug,
        name: formattedName,
        slug: slug.toLowerCase(),
        category: 'Services',
        defaultPrice: 4999,
        description: `Explore top-rated verified local providers offering ${formattedName} in ${cityStr.charAt(0).toUpperCase() + cityStr.slice(1)}. Compare ratings, get instant quotes, and connect directly.`
      };
    }

    // Find all services/products linked to this master item (Safely check for valid MongoDB ObjectId)
    const isMasterObjectId = /^[0-9a-fA-F]{24}$/.test(masterItem.id);
    let services = [];
    let products = [];

    if (isMasterObjectId) {
      services = await prisma.businessService.findMany({
        where: { libraryItemId: masterItem.id },
        include: {
          businessGroup: {
            include: {
              directoryListing: true,
              locations: true,
              subscriptions: {
                where: { status: 'ACTIVE' },
                orderBy: { createdAt: 'desc' }
              }
            }
          }
        }
      });

      products = await prisma.businessProduct.findMany({
        where: { libraryItemId: masterItem.id },
        include: {
          businessGroup: {
            include: {
              directoryListing: true,
              locations: true,
              subscriptions: {
                where: { status: 'ACTIVE' },
                orderBy: { createdAt: 'desc' }
              }
            }
          }
        }
      });
    }

    const rawVendors = [
      ...services.map(s => ({ bg: s.businessGroup, itemPrice: s.price, pricingMode: s.pricingMode || 'PRICE' })),
      ...products.map(p => ({ bg: p.businessGroup, itemPrice: p.price, pricingMode: p.pricingMode || 'PRICE' }))
    ].filter(v => v.bg);
    const vendors = [];
    const seenBg = new Set();
    const seenName = new Set();

    const isTestAccount = (bName) => (bName || '').toLowerCase().includes('test') || (bName || '').toLowerCase().includes('manacity test');

    rawVendors.forEach(({ bg, itemPrice, pricingMode }) => {
      const bgCity = (bg.city || 'tirupati').toLowerCase();
      const normName = (bg.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (
        !seenBg.has(bg.id) &&
        !seenName.has(normName) &&
        !['DISABLED', 'PENDING_APPROVAL', 'REJECTED'].includes(bg.status) &&
        !['PENDING_APPROVAL', 'REJECTED'].includes(bg.approvalStatus) &&
        bgCity === cityStr &&
        !isTestAccount(bg.name)
      ) {
        seenBg.add(bg.id);
        seenName.add(normName);
        const listing = bg.directoryListing;
        const isAllotted = bg.isAllotted !== false;
        const isProPlan = hasActiveProPlan(bg);
        vendors.push({
          id: bg.id,
          name: bg.name,
          category: bg.category || listing?.category || masterItem.category || 'Services',
          slug: listing ? listing.slug : bg.subdomain,
          subdomain: bg.subdomain || null,
          city: bg.city || cityStr,
          phone: isProPlan ? (bg.mobileNumber || bg.whatsAppNumber || '9876543210') : null,
          whatsApp: isProPlan ? (bg.whatsAppNumber || bg.mobileNumber || '9876543210') : null,
          rating: bg.googleRating || bg.rating || 4.9,
          reviewCount: bg.googleReviewCount || bg.reviewCount || 63,
          logoUrl: bg.logoUrl,
          coverImageUrl: bg.coverImageUrl,
          address: bg.address || `${cityStr.charAt(0).toUpperCase() + cityStr.slice(1)}, Andhra Pradesh`,
          pricingMode: pricingMode || masterItem.pricingMode || 'PRICE',
          price: itemPrice || masterItem.defaultPrice,
          isAllotted,
          isProPlan,
          planTier: isProPlan ? 'PRO' : 'FREE',
          isVerifiedManaCity: isAllotted,
          hasLiveTracking: hasActiveLiveTracking(bg),
          avgResponseMinutes: bg.avgResponseMinutes || 15,
          isAvailableToday: bg.isAvailableToday !== false
        });
      }
    });

    // Fallback: If no direct service link, return all active business groups strictly in this city
    if (vendors.length === 0) {
      const allBgs = await prisma.businessGroup.findMany({
        where: {
          status: { notIn: ['DISABLED', 'PENDING_APPROVAL', 'REJECTED'] }
        },
        include: {
          directoryListing: true,
          locations: true,
          subscriptions: {
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' }
          }
        }
      });
      const cityBgs = allBgs.filter(
        bg =>
          !['PENDING_APPROVAL', 'REJECTED'].includes(bg.approvalStatus) &&
          (bg.city || 'tirupati').toLowerCase() === cityStr &&
          !isTestAccount(bg.name)
      );
      cityBgs.forEach(bg => {
        const normName = (bg.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
        if (!seenBg.has(bg.id) && !seenName.has(normName)) {
          seenBg.add(bg.id);
          seenName.add(normName);
          const listing = bg.directoryListing;
          const isAllotted = bg.isAllotted !== false;
          const isProPlan = hasActiveProPlan(bg);
          vendors.push({
            id: bg.id,
            name: bg.name,
            category: bg.category || listing?.category || masterItem.category || 'Services',
            slug: listing ? listing.slug : bg.subdomain,
            subdomain: bg.subdomain || null,
            city: bg.city || cityStr,
            phone: isProPlan ? (bg.mobileNumber || bg.whatsAppNumber || '9876543210') : null,
            whatsApp: isProPlan ? (bg.whatsAppNumber || bg.mobileNumber || '9876543210') : null,
            rating: bg.googleRating || bg.rating || 4.9,
            reviewCount: bg.googleReviewCount || bg.reviewCount || 63,
            logoUrl: bg.logoUrl,
            coverImageUrl: bg.coverImageUrl,
            address: bg.address || `${cityStr.charAt(0).toUpperCase() + cityStr.slice(1)}, Andhra Pradesh`,
            pricingMode: masterItem.pricingMode || 'PRICE',
            price: masterItem.defaultPrice || 4999,
            isAllotted,
            isProPlan,
            planTier: isProPlan ? 'PRO' : 'FREE',
            isVerifiedManaCity: isAllotted,
            hasLiveTracking: hasActiveLiveTracking(bg),
            avgResponseMinutes: bg.avgResponseMinutes || 15,
            isAvailableToday: bg.isAvailableToday !== false
          });
        }
      });
    }

    // Safely check if masterItem.id is a valid 24-char hex MongoDB ObjectID before querying Prisma
    const isValidObjectId = (id) => typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);

    let relatedItems = [];
    if (masterItem && masterItem.category && isValidObjectId(masterItem.id)) {
      try {
        relatedItems = await prisma.productServiceLibrary.findMany({
          where: {
            category: masterItem.category,
            id: { not: masterItem.id },
            status: 'APPROVED'
          },
          take: 4
        });
      } catch (rErr) {
        console.warn('Related items fetch fallback:', rErr.message);
      }
    }

    return res.status(200).json({
      service: masterItem,
      city: cityStr,
      vendorCount: vendors.length,
      vendors,
      relatedServices: relatedItems
    });
  } catch (error) {
    console.error('Error fetching service details:', error);
    return res.status(500).json({ error: 'Failed to fetch service details' });
  }
};

// Search Local Business Suggestions for Autocomplete
exports.searchSuggestions = async (req, res) => {
  try {
    const { q, city } = req.query;
    if (!q || q.trim().length < 2) return res.json([]);

    const queryStr = q.trim().toLowerCase();
    const cityStr = (city || 'tirupati').toLowerCase();

    const allBgs = await prisma.businessGroup.findMany({
      where: {
        status: { notIn: ['DISABLED', 'PENDING_APPROVAL', 'REJECTED'] }
      },
      include: { directoryListing: true, locations: true }
    });

    const isTestAccount = (bName) => (bName || '').toLowerCase().includes('test') || (bName || '').toLowerCase().includes('manacity test');

    const matchingBgs = allBgs.filter(bg => {
      if (isTestAccount(bg.name)) return false;
      if (['PENDING_APPROVAL', 'REJECTED'].includes(bg.approvalStatus)) return false;
      const bgCity = (bg.city || 'tirupati').toLowerCase();
      const matchCity = cityStr === 'all' || bgCity === cityStr;
      const matchQuery = bg.name.toLowerCase().includes(queryStr) ||
        (bg.category && bg.category.toLowerCase().includes(queryStr)) ||
        (bg.address && bg.address.toLowerCase().includes(queryStr));
      return matchCity && matchQuery;
    });

    // Deduplicate matching business groups by normalized business name (Keep the one with longest address)
    const uniqueMap = new Map();
    for (const bg of matchingBgs) {
      const normName = bg.name.toLowerCase().replace(/[^a-z0-9]+/g, '');
      if (!uniqueMap.has(normName)) {
        uniqueMap.set(normName, bg);
      } else {
        const existing = uniqueMap.get(normName);
        if ((bg.address || '').length > (existing.address || '').length) {
          uniqueMap.set(normName, bg);
        }
      }
    }

    const uniqueBgs = Array.from(uniqueMap.values()).slice(0, 5);

    const results = uniqueBgs.map(bg => {
      const listing = bg.directoryListing;
      return {
        id: bg.id,
        businessName: bg.name,
        name: bg.name,
        slug: listing ? listing.slug : bg.subdomain,
        subdomain: bg.subdomain,
        city: bg.city || cityStr,
        category: bg.category || 'Business',
        phone: bg.mobileNumber || bg.whatsAppNumber || '9876543210',
        googleRating: bg.googleRating || bg.rating || 4.9,
        googleReviewCount: bg.googleReviewCount || bg.reviewCount || 63,
        logoUrl: bg.logoUrl,
        coverImageUrl: bg.coverImageUrl,
        address: bg.address || `${cityStr.charAt(0).toUpperCase() + cityStr.slice(1)}, Andhra Pradesh`,
        isVerifiedManaCity: true
      };
    });

    return res.json(results);
  } catch (err) {
    console.error('Error in searchSuggestions:', err);
    return res.json([]);
  }
};

// Search Master System Services & Products Catalog for Autocomplete
exports.masterServicesSearch = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return res.json([]);

    const queryStr = q.trim().toLowerCase();

    const allItems = await prisma.productServiceLibrary.findMany({
      where: { status: 'APPROVED' }
    });

    const matching = allItems.filter(item => {
      const nameMatch = item.name.toLowerCase().includes(queryStr);
      const catMatch = (item.category || '').toLowerCase().includes(queryStr);
      const slugMatch = (item.slug || '').toLowerCase().includes(queryStr);
      return nameMatch || catMatch || slugMatch;
    }).sort((a, b) => {
      const aName = a.name.toLowerCase();
      const bName = b.name.toLowerCase();
      const aCat = (a.category || '').toLowerCase();
      const bCat = (b.category || '').toLowerCase();

      // Priority 1: Exact or prefix match on category
      const aCatPrefix = aCat.startsWith(queryStr);
      const bCatPrefix = bCat.startsWith(queryStr);
      if (aCatPrefix && !bCatPrefix) return -1;
      if (!aCatPrefix && bCatPrefix) return 1;

      // Priority 2: Exact or prefix match on name
      const aNamePrefix = aName.startsWith(queryStr);
      const bNamePrefix = bName.startsWith(queryStr);
      if (aNamePrefix && !bNamePrefix) return -1;
      if (!aNamePrefix && bNamePrefix) return 1;

      return 0;
    }).slice(0, 5);

    return res.json(matching);
  } catch (err) {
    console.error('Error in masterServicesSearch:', err);
    return res.json([]);
  }
};

// Join City Waitlist when non-supported city is selected
const { MongoClient } = require('mongodb');
let rawMongoClient = null;
async function getMongoDb() {
  if (!rawMongoClient) {
    const mongoUri = process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/reviewflow';
    rawMongoClient = new MongoClient(mongoUri);
    await rawMongoClient.connect();
  }
  return rawMongoClient.db();
}

exports.joinCityWaitlist = async (req, res) => {
  try {
    const { name, phone, email, city, businessName, businessCategory } = req.body;
    if (!name || !phone || !email || !city || !businessName || !businessCategory) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const entry = {
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: String(email).trim().toLowerCase(),
      city: String(city).trim().toLowerCase(),
      businessName: String(businessName).trim(),
      businessCategory: String(businessCategory).trim(),
      status: 'PENDING',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    let insertedId;
    try {
      const waitlistEntry = await prisma.cityWaitlist.create({ data: entry });
      insertedId = waitlistEntry.id;
    } catch (prismaErr) {
      // Direct MongoDB fallback if standalone MongoDB without replica set is used
      const db = await getMongoDb();
      const rawRes = await db.collection('CityWaitlist').insertOne(entry);
      insertedId = rawRes.insertedId;
    }

    console.log(`[CITY WAITLIST] New entry for city ${city}: ${businessName} (${name}, ${phone})`);
    return res.status(201).json({
      success: true,
      message: `Thank you for joining our waitlist for ${city}! We will notify you as soon as we launch.`,
      data: { id: insertedId, ...entry }
    });
  } catch (err) {
    console.error('Error joining city waitlist:', err);
    return res.status(500).json({ error: 'Failed to join waitlist. Please try again.' });
  }
};
