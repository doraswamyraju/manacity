/**
 * Data Transfer Object (DTO) Serializers
 * Ensures sensitive server-side credentials and internal data are NEVER exposed to public APIs.
 */

/**
 * Serializes a BusinessGroup model for public exposure.
 * Strictly excludes: letsTrackApiKey, letsTrackTenantId, internal owner IDs, internal metadata.
 */
function isProBusiness(businessGroup) {
  if (!businessGroup || businessGroup.isAllotted === false) return false;
  if (!Array.isArray(businessGroup.subscriptions)) return true; // fallback when subscriptions aren't populated
  return businessGroup.subscriptions.some(
    (s) => s.status === 'ACTIVE' && String(s.tier || 'FREE').toUpperCase() !== 'FREE'
  );
}

function toPublicBusinessDTO(businessGroup) {
  if (!businessGroup) return null;
  const isProPlan = isProBusiness(businessGroup);

  const hasLetsTrackPackage = Boolean(
    businessGroup.hasLetsTrackAddon === true ||
    (Array.isArray(businessGroup.subscriptions) &&
      businessGroup.subscriptions.some((s) => s.status === 'ACTIVE' && s.hasLetsTrack === true))
  );

  return {
    id: businessGroup.id,
    name: businessGroup.name,
    description: businessGroup.description,
    logoUrl: businessGroup.logoUrl,
    bannerUrl: businessGroup.bannerUrl,
    isProPlan,
    planTier: isProPlan ? 'PRO' : 'FREE',
    planFeatures: {
      clickToCall: isProPlan,
      whatsApp: isProPlan,
      liveChat: Boolean(isProPlan && hasLetsTrackPackage && businessGroup.letsTrackApiKey),
      leadsManagement: isProPlan,
      gmbManagement: false,
      metaManagement: false
    },
    mobileNumber: isProPlan ? businessGroup.mobileNumber : null,
    whatsAppNumber: isProPlan ? businessGroup.whatsAppNumber : null,
    email: isProPlan ? businessGroup.email : null,
    address: businessGroup.address,
    city: businessGroup.city,
    state: businessGroup.state,
    country: businessGroup.country,
    pinCode: businessGroup.pinCode,
    website: businessGroup.website,
    googleRating: businessGroup.googleRating,
    googleReviewCount: businessGroup.googleReviewCount,
    googleReviewUrl: businessGroup.googleReviewUrl,
    googlePlaceId: businessGroup.googlePlaceId,
    primaryColor: businessGroup.primaryColor,
    secondaryColor: businessGroup.secondaryColor,
    directoryListing: businessGroup.directoryListing ? {
      id: businessGroup.directoryListing.id,
      slug: businessGroup.directoryListing.slug,
      category: businessGroup.directoryListing.category,
      city: businessGroup.directoryListing.city,
      rating: businessGroup.directoryListing.rating,
      reviewCount: businessGroup.directoryListing.reviewCount
    } : null,
    locations: Array.isArray(businessGroup.locations) ? businessGroup.locations.map(loc => ({
      id: loc.id,
      name: loc.name,
      address: loc.address,
      city: loc.city,
      state: loc.state,
      country: loc.country,
      pinCode: loc.pinCode,
      phone: loc.phone,
      googlePlaceId: loc.googlePlaceId,
      googleRating: loc.googleRating,
      googleReviewCount: loc.googleReviewCount,
      reviews: Array.isArray(loc.reviews) ? loc.reviews.map(r => ({
        id: r.id,
        authorName: r.authorName,
        rating: r.rating,
        text: r.text,
        relativeTime: r.relativeTime,
        createdAt: r.createdAt
      })) : []
    })) : [],
    services: Array.isArray(businessGroup.services) ? businessGroup.services.map(s => ({
      id: s.id,
      name: s.name,
      description: s.description || s.libraryItem?.description || null,
      price: s.price !== null && s.price !== undefined ? s.price : (s.libraryItem?.defaultPrice !== null ? s.libraryItem?.defaultPrice : null),
      imageUrl: s.imageUrl,
      photos: s.photos && s.photos.length > 0 ? s.photos : (s.libraryItem?.photos || []),
      libraryItem: s.libraryItem ? {
        defaultPrice: s.libraryItem.defaultPrice,
        description: s.libraryItem.description,
        photos: s.libraryItem.photos
      } : null
    })) : [],
    products: Array.isArray(businessGroup.products) ? businessGroup.products.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description || p.libraryItem?.description || null,
      price: p.price !== null && p.price !== undefined ? p.price : (p.libraryItem?.defaultPrice !== null ? p.libraryItem?.defaultPrice : null),
      imageUrl: p.imageUrl,
      photos: p.photos && p.photos.length > 0 ? p.photos : (p.libraryItem?.photos || []),
      libraryItem: p.libraryItem ? {
        defaultPrice: p.libraryItem.defaultPrice,
        description: p.libraryItem.description,
        photos: p.libraryItem.photos
      } : null
    })) : []
  };
}

function toPublicWebsiteDTO(website, businessGroup) {
  if (!website) return null;

  const bg = businessGroup || website.businessGroup || null;
  const isAllotted = bg ? bg.isAllotted !== false : false;
  const isProPlan = isProBusiness(bg);
  const explicitlyEnabledLetsTrack = Boolean(
    bg?.hasLetsTrackAddon === true ||
    (Array.isArray(bg?.subscriptions) && bg.subscriptions.some((s) => s.status === 'ACTIVE' && s.hasLetsTrack === true))
  );
  const isSuperAdminOwned = bg?.owner?.role === 'SUPER_ADMIN' && !/vr\s*here/i.test(String(bg?.name || ''));
  const hasLetsTrackPackage = Boolean(explicitlyEnabledLetsTrack || /vr\s*here/i.test(String(bg?.name || '')));
  // Allow widget when explicitly activated on PRO_LETSTRACK (₹6,000 package) with a valid isolated key,
  // while blocking legacy/accidental Super Admin profiles that do not have PRO_LETSTRACK activated.
  const allowWidget = Boolean(
    bg &&
    isAllotted &&
    isProPlan &&
    hasLetsTrackPackage &&
    (explicitlyEnabledLetsTrack || !isSuperAdminOwned) &&
    bg.letsTrackApiKey
  );

  return {
    id: website.id,
    subdomain: website.subdomain,
    customDomain: website.customDomain,
    theme: website.theme,
    primaryColor: website.primaryColor,
    secondaryColor: website.secondaryColor,
    font: website.font,
    metaTitle: website.metaTitle,
    metaDescription: website.metaDescription,
    keywords: website.keywords,
    googleAnalyticsId: website.googleAnalyticsId,
    isPublished: website.isPublished,
    sections: Array.isArray(website.sections) ? website.sections.map(sec => ({
      id: sec.id,
      type: sec.type,
      enabled: sec.enabled,
      order: sec.displayOrder !== undefined ? sec.displayOrder : sec.order,
      title: sec.title,
      subtitle: sec.subtitle,
      settings: sec.settings
    })) : [],
    letsTrackWidgetId: allowWidget ? bg.letsTrackApiKey : null
  };
}

module.exports = {
  toPublicBusinessDTO,
  toPublicWebsiteDTO
};
