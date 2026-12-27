const resellerClubService = require('../services/resellerClubService');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { provisionLetsTrackTenant } = require('../services/letsTrackService');
const { toPublicWebsiteDTO, toPublicBusinessDTO } = require('../services/dtoService');
const { resolveBusinessGroupForRequest } = require('../services/tenantService');
const domainService = require('../services/domainService');

// Helper to slugify domain name
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

// 1. Get or Auto-Initialize Website configuration
exports.getWebsite = async (req, res) => {
  try {
    const ownerId = req.user.id;

    // Find the user's primary business group
    let businessGroup = await prisma.businessGroup.findFirst({
      where: { ownerId }
    });

    if (!businessGroup) {
      businessGroup = await prisma.businessGroup.create({
        data: { name: `${req.user.name}'s Business`, ownerId }
      });
    }

    const businessGroupId = businessGroup.id;

    // Find website settings
    let website = await prisma.website.findUnique({
      where: { businessGroupId },
      include: {
        sections: true,
        businessGroup: {
          include: {
            directoryListing: true,
            locations: {
              include: {
                reviews: {
                  orderBy: { createdAt: 'desc' }
                }
              }
            },
            services: {
              include: {
                libraryItem: true
              }
            },
            products: {
              include: {
                libraryItem: true
              }
            }
          }
        }
      }
    });

    // Auto-initialize website configuration if missing
    if (!website) {
      let slug = slugify(businessGroup.name || 'my-business');
      
      // Ensure subdomain is unique
      let isUnique = false;
      let counter = 0;
      let candidateSubdomain = slug;
      while (!isUnique) {
        const dup = await prisma.website.findUnique({ where: { subdomain: candidateSubdomain } });
        if (!dup) {
          isUnique = true;
        } else {
          counter++;
          candidateSubdomain = `${slug}-${counter}`;
        }
      }

      website = await prisma.website.create({
        data: {
          businessGroupId,
          subdomain: candidateSubdomain,
          theme: 'default',
          primaryColor: '#1976d2',
          secondaryColor: '#9c27b0',
          font: 'Outfit'
        },
        include: { sections: true }
      });

      // Default section configurations
      const defaultSections = [
        { type: 'HEADER', enabled: true, displayOrder: 1, settings: { logoText: '', navLinks: true, ctaButton: true } },
        { type: 'HERO', enabled: true, displayOrder: 2, settings: { headline: 'Welcome to our business', ctaText: 'Get Started', showCta: true } },
        { type: 'FEATURES', enabled: true, displayOrder: 3, settings: { title: 'Why Choose Us' } },
        { type: 'ABOUT', enabled: true, displayOrder: 4, settings: { title: 'About Us', alignment: 'left' } },
        { type: 'SERVICES', enabled: true, displayOrder: 5, settings: { columns: 3 } },
        { type: 'PRODUCTS', enabled: true, displayOrder: 6, settings: { columns: 3 } },
        { type: 'GALLERY', enabled: true, displayOrder: 7, settings: { gridType: 'masonry' } },
        { type: 'REVIEWS', enabled: true, displayOrder: 8, settings: { count: 3 } },
        { type: 'CONTACT', enabled: true, displayOrder: 9, settings: { showForm: true } },
        { type: 'FAQ', enabled: true, displayOrder: 10, settings: { collapsible: true } },
        { type: 'CTA', enabled: true, displayOrder: 11, settings: { buttonColor: '#1976d2' } },
        { type: 'FOOTER', enabled: true, displayOrder: 12, settings: { copyright: `© ${new Date().getFullYear()} All rights reserved.` } }
      ];

      await prisma.websiteSection.createMany({
        data: defaultSections.map(sec => ({
          websiteId: website.id,
          type: sec.type,
          enabled: sec.enabled,
          displayOrder: sec.displayOrder,
          settings: sec.settings
        }))
      });

      // Refetch
      website = await prisma.website.findUnique({
        where: { businessGroupId },
        include: { sections: true }
      });
    } else if (website && (!website.sections || website.sections.length === 0)) {
      // Auto-populate default sections for existing websites that have empty sections array
      const defaultSections = [
        { type: 'HEADER', enabled: true, displayOrder: 1, settings: { logoText: '', navLinks: true, ctaButton: true } },
        { type: 'HERO', enabled: true, displayOrder: 2, settings: { headline: 'Welcome to our business', ctaText: 'Get Started', showCta: true } },
        { type: 'FEATURES', enabled: true, displayOrder: 3, settings: { title: 'Why Choose Us' } },
        { type: 'ABOUT', enabled: true, displayOrder: 4, settings: { title: 'About Us', alignment: 'left' } },
        { type: 'SERVICES', enabled: true, displayOrder: 5, settings: { columns: 3 } },
        { type: 'PRODUCTS', enabled: true, displayOrder: 6, settings: { columns: 3 } },
        { type: 'GALLERY', enabled: true, displayOrder: 7, settings: { gridType: 'masonry' } },
        { type: 'REVIEWS', enabled: true, displayOrder: 8, settings: { count: 3 } },
        { type: 'CONTACT', enabled: true, displayOrder: 9, settings: { showForm: true } },
        { type: 'FAQ', enabled: true, displayOrder: 10, settings: { collapsible: true } },
        { type: 'CTA', enabled: true, displayOrder: 11, settings: { buttonColor: '#1976d2' } },
        { type: 'FOOTER', enabled: true, displayOrder: 12, settings: { copyright: `© ${new Date().getFullYear()} All rights reserved.` } }
      ];

      await prisma.websiteSection.createMany({
        data: defaultSections.map(sec => ({
          websiteId: website.id,
          type: sec.type,
          enabled: sec.enabled,
          displayOrder: sec.displayOrder,
          settings: sec.settings
        }))
      });

      website = await prisma.website.findUnique({
        where: { businessGroupId },
        include: { sections: true }
      });
    }

    if (website && website.sections && website.sections.length > 0) {
      const types = new Set(website.sections.map(s => s.type));
      let needsRefetch = false;
      if (!types.has('HEADER')) {
        await prisma.websiteSection.create({
          data: { websiteId: website.id, type: 'HEADER', enabled: true, displayOrder: 0, settings: {} }
        });
        needsRefetch = true;
      }
      if (!types.has('FEATURES')) {
        await prisma.websiteSection.create({
          data: { websiteId: website.id, type: 'FEATURES', enabled: true, displayOrder: 2.5, settings: {} }
        });
        needsRefetch = true;
      }
      if (needsRefetch) {
        website = await prisma.website.findUnique({
          where: { businessGroupId },
          include: {
            sections: { orderBy: { displayOrder: 'asc' } },
            businessGroup: {
              include: {
                directoryListing: true,
                locations: { include: { reviews: true } },
                services: true,
                products: true
              }
            }
          }
        });
      }
    }

    const activeSub = await prisma.subscription.findFirst({
      where: { businessGroupId, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      status: 'success',
      website,
      businessGroup: website?.businessGroup || businessGroup,
      hasAdvancedBuilder: Boolean(activeSub?.hasAdvancedBuilder)
    });
  } catch (error) {
    console.error('Fetch website configuration error:', error);
    res.status(500).json({ error: 'Failed to retrieve website settings.' });
  }
};

// 2. Save Website Core Configuration (settings, styles, SEO, and Analytics)
exports.saveWebsite = async (req, res) => {
  try {
    const businessGroup = await resolveBusinessGroupForRequest(req, res);
    if (!businessGroup) return;

    const businessGroupId = businessGroup.id;
    const { 
      theme, 
      primaryColor, 
      secondaryColor, 
      font, 
      subdomain, 
      customDomain,
      metaTitle,
      metaDescription,
      keywords,
      ogImage,
      googleAnalyticsId,
      searchConsoleId,
      metaPixelId,
      clarityId,
      isPublished,
      logoUrl
    } = req.body;

    if (logoUrl !== undefined) {
      await prisma.businessGroup.update({
        where: { id: businessGroupId },
        data: { logoUrl }
      });
    }

    // Check if subdomain is taken by another business
    if (subdomain) {
      const cleanSub = subdomain.trim().toLowerCase();
      if (cleanSub.length > 63) {
        return res.status(400).json({ error: 'Subdomain cannot exceed 63 characters.' });
      }
      const existingSub = await prisma.website.findFirst({
        where: {
          subdomain: cleanSub,
          businessGroupId: { not: businessGroupId }
        }
      });
      if (existingSub) {
        return res.status(400).json({ error: 'Subdomain is already registered by another site.' });
      }
    }

    // Construct clean partial update data
    const updateData = {};
    if (theme !== undefined) updateData.theme = theme;
    if (primaryColor !== undefined) updateData.primaryColor = primaryColor;
    if (secondaryColor !== undefined) updateData.secondaryColor = secondaryColor;
    if (font !== undefined) updateData.font = font;
    if (subdomain !== undefined) updateData.subdomain = subdomain.trim().toLowerCase();
    if (customDomain !== undefined) updateData.customDomain = customDomain ? customDomain.trim().toLowerCase() : null;
    if (metaTitle !== undefined) updateData.metaTitle = metaTitle;
    if (metaDescription !== undefined) updateData.metaDescription = metaDescription;
    if (keywords !== undefined) updateData.keywords = keywords;
    if (ogImage !== undefined) updateData.ogImage = ogImage;
    if (googleAnalyticsId !== undefined) updateData.googleAnalyticsId = googleAnalyticsId;
    if (searchConsoleId !== undefined) updateData.searchConsoleId = searchConsoleId;
    if (metaPixelId !== undefined) updateData.metaPixelId = metaPixelId;
    if (clarityId !== undefined) updateData.clarityId = clarityId;
    if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);

    let defaultSub = subdomain ? subdomain.trim().toLowerCase() : '';
    if (!defaultSub) {
      const citySlug = (businessGroup.city || 'tirupati').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const storeSlug = businessGroup.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (citySlug) {
        if (storeSlug === citySlug || storeSlug.endsWith(`-${citySlug}`) || storeSlug.includes(citySlug)) {
          defaultSub = storeSlug;
        } else {
          defaultSub = `${storeSlug}-${citySlug}`;
        }
      } else {
        defaultSub = storeSlug;
      }
      if (defaultSub.length > 63) {
        defaultSub = defaultSub.substring(0, 63).replace(/-+$/, '');
      }

      // Check uniqueness for defaultSub
      let uniqueSlug = defaultSub;
      let counter = 0;
      let isSubUnique = false;
      while (!isSubUnique) {
        const dup = await prisma.website.findFirst({
          where: {
            subdomain: uniqueSlug,
            businessGroupId: { not: businessGroupId }
          }
        });
        if (!dup) {
          isSubUnique = true;
        } else {
          counter++;
          const suffix = `-${counter}`;
          uniqueSlug = defaultSub.substring(0, 63 - suffix.length).replace(/-+$/, '') + suffix;
        }
      }
      defaultSub = uniqueSlug;
    }

    const updatedWebsite = await prisma.website.upsert({
      where: { businessGroupId },
      update: updateData,
      create: {
        businessGroupId,
        subdomain: defaultSub,
        theme: theme || 'modern-corporate',
        primaryColor: primaryColor || '#6366f1',
        secondaryColor: secondaryColor || '#38bdf8',
        font: font || 'Outfit',
        metaTitle: metaTitle || `${businessGroup.name} - Official Website`,
        metaDescription: metaDescription || businessGroup.description || `Welcome to ${businessGroup.name}.`,
        isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
        ...updateData,
        sections: {
          create: [
            { type: 'HEADER', enabled: true, displayOrder: 0, settings: {} },
            { type: 'HERO', enabled: true, displayOrder: 1, settings: {} },
            { type: 'ABOUT', enabled: true, displayOrder: 2, settings: {} },
            { type: 'SERVICES', enabled: true, displayOrder: 3, settings: {} },
            { type: 'PRODUCTS', enabled: true, displayOrder: 4, settings: {} },
            { type: 'REVIEWS', enabled: true, displayOrder: 5, settings: {} },
            { type: 'CONTACT', enabled: true, displayOrder: 6, settings: {} },
            { type: 'FOOTER', enabled: true, displayOrder: 7, settings: {} }
          ]
        }
      },
      include: { sections: true }
    });

    // Auto-provision LetsTrack tenant upon saving website if missing (strictly for allotted non-SuperAdmin owners)
    if (!businessGroup.letsTrackApiKey) {
      try {
        const ownerUser = await prisma.user.findUnique({ where: { id: businessGroup.ownerId } });
        const ltRes = await provisionLetsTrackTenant({
          businessGroupId: businessGroup.id,
          businessGroup,
          ownerUser,
          businessName: businessGroup.name,
          domain: updatedWebsite.subdomain ? `https://manacity.in/site/${updatedWebsite.subdomain}` : `https://manacity.in/site/${businessGroup.id}`,
          ownerName: ownerUser?.name || businessGroup.name,
          ownerEmail: ownerUser?.email || businessGroup.email
        });
        if (ltRes && ltRes.apiKey) {
          await prisma.businessGroup.update({
            where: { id: businessGroup.id },
            data: {
              letsTrackApiKey: ltRes.apiKey,
              letsTrackTenantId: ltRes.tenantId
            }
          });
        }
      } catch (ltErr) {
        console.error('LetsTrack auto-provisioning error:', ltErr);
      }
    }

    res.json({
      status: 'success',
      website: updatedWebsite
    });
  } catch (error) {
    console.error('Save website config error:', error);
    res.status(500).json({ error: 'Failed to update website settings.' });
  }
};

// 3. Save Website Section configurations (toggles, layouts, display orders)
exports.saveWebsiteSections = async (req, res) => {
  try {
    const businessGroup = await resolveBusinessGroupForRequest(req, res);
    if (!businessGroup) return;

    const { sections, replaceAll = true } = req.body; // array of sections

    if (!sections || !Array.isArray(sections)) {
      return res.status(400).json({ error: 'Sections array is required.' });
    }

    const website = await prisma.website.findUnique({
      where: { businessGroupId: businessGroup.id },
      include: { sections: true }
    });

    if (!website) {
      return res.status(404).json({ error: 'Website profile not found.' });
    }

    // Check if business has advanced builder upgrade or if any section is premium
    const activeSub = await prisma.subscription.findFirst({
      where: { businessGroupId: businessGroup.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' }
    });
    const hasAdvancedBuilder = activeSub?.hasAdvancedBuilder || false;

    // Check if any section uses a premium block layout
    const submittedBlockKeys = sections
      .map(s => s.settings?.blockKey)
      .filter(Boolean);

    if (submittedBlockKeys.length > 0 && !hasAdvancedBuilder) {
      const premiumBlocks = await prisma.websiteBlockLibrary.findMany({
        where: {
          blockKey: { in: submittedBlockKeys },
          isPremium: true
        }
      });

      if (premiumBlocks.length > 0) {
        return res.status(403).json({
          error: `Block "${premiumBlocks[0].name}" is a Pro modular component. Please upgrade to Smart Modular Builder to use this layout.`,
          isPaywall: true,
          requiredFeature: 'hasAdvancedBuilder'
        });
      }
    }

    const validSubmittedTypes = new Set(sections.map(s => s.type).filter(Boolean));

    // Execute atomic transaction for section re-ordering and cleanup
    await prisma.$transaction(async (tx) => {
      // 1. Upsert submitted sections
      for (let i = 0; i < sections.length; i++) {
        const sec = sections[i];
        if (!sec.type) continue;

        await tx.websiteSection.upsert({
          where: {
            websiteId_type: {
              websiteId: website.id,
              type: sec.type
            }
          },
          update: {
            enabled: sec.enabled !== undefined ? Boolean(sec.enabled) : true,
            displayOrder: sec.displayOrder !== undefined ? Number(sec.displayOrder) : i,
            settings: sec.settings || {}
          },
          create: {
            websiteId: website.id,
            type: sec.type,
            enabled: sec.enabled !== undefined ? Boolean(sec.enabled) : true,
            displayOrder: sec.displayOrder !== undefined ? Number(sec.displayOrder) : i,
            settings: sec.settings || {}
          }
        });
      }

      // 2. Disable obsolete sections no longer in the submitted payload (only when full replace)
      if (replaceAll !== false) {
        for (const existingSec of website.sections) {
          if (!validSubmittedTypes.has(existingSec.type)) {
            await tx.websiteSection.update({
              where: { id: existingSec.id },
              data: { enabled: false }
            });
          }
        }
      }
    });

    const updatedWebsite = await prisma.website.findUnique({
      where: { id: website.id },
      include: { sections: true }
    });

    res.json({
      status: 'success',
      website: updatedWebsite
    });
  } catch (error) {
    console.error('Save website sections error:', error);
    res.status(500).json({ error: 'Failed to update section settings.' });
  }
};

// 4. Public Site API Endpoint (used by Nginx dynamically or path renderer)
exports.renderPublicWebsite = async (req, res) => {
  try {
    let rawSubdomain = req.params.subdomain || req.params.identifier || req.query.subdomain || '';

    if (!rawSubdomain && req.headers.host) {
      const host = req.headers.host.split(':')[0].toLowerCase();
      if (host.endsWith('.manacity.in') && host !== 'manacity.in' && host !== 'www.manacity.in') {
        rawSubdomain = host.replace('.manacity.in', '');
      }
    }

    if (!rawSubdomain) {
      return res.status(404).json({ error: 'Website identifier required.' });
    }

    // Clean subdomain: strip .manacity.in if present, clean lowercase
    const cleanSub = rawSubdomain.replace(/\.manacity\.in$/, '').trim().toLowerCase();

    // Helper: pick the highest-priority LIVE / PAID / newest BusinessGroup when multiple records match a slug
    const pickBestBusinessGroupId = async (candidateIds = []) => {
      const uniqueIds = Array.from(new Set(candidateIds.filter(Boolean)));
      if (uniqueIds.length === 0) return null;
      if (uniqueIds.length === 1) return uniqueIds[0];

      const bgs = await prisma.businessGroup.findMany({
        where: { id: { in: uniqueIds } },
        select: {
          id: true,
          status: true,
          isAllotted: true,
          hasLetsTrackAddon: true,
          letsTrackApiKey: true,
          createdAt: true,
          subscriptions: {
            where: { status: 'ACTIVE' },
            select: { tier: true, status: true, hasLetsTrack: true }
          }
        }
      });

      if (bgs.length === 0) return uniqueIds[0];

      const scoreBg = (b) => {
        let score = 0;
        if (b.status === 'LIVE') score += 1000;
        else if (b.status !== 'DISABLED') score += 200;
        if (b.isAllotted !== false) score += 100;
        const isPro = Array.isArray(b.subscriptions) && b.subscriptions.some((s) => s.status === 'ACTIVE' && String(s.tier || 'FREE').toUpperCase() !== 'FREE');
        if (isPro) score += 500;
        if (b.hasLetsTrackAddon || (Array.isArray(b.subscriptions) && b.subscriptions.some((s) => s.hasLetsTrack))) score += 250;
        if (b.letsTrackApiKey) score += 100;
        return score;
      };

      bgs.sort((a, b) => {
        const diff = scoreBg(b) - scoreBg(a);
        if (diff !== 0) return diff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      return bgs[0].id;
    };

    // Step 1: Direct Website query by exact subdomain or customDomain
    const exactWebsites = await prisma.website.findMany({
      where: {
        OR: [
          { subdomain: cleanSub },
          { customDomain: cleanSub }
        ]
      },
      select: { businessGroupId: true }
    });

    let targetBusinessGroupId = await pickBestBusinessGroupId(exactWebsites.map((w) => w.businessGroupId));

    // Step 2: Query DirectoryListing by exact slug
    if (!targetBusinessGroupId) {
      const exactListings = await prisma.directoryListing.findMany({
        where: { slug: cleanSub },
        select: { businessGroupId: true }
      });
      targetBusinessGroupId = await pickBestBusinessGroupId(exactListings.map((l) => l.businessGroupId));
    }

    // Step 3: Query BusinessGroup by ID (if 24-char ObjectId)
    if (!targetBusinessGroupId && cleanSub.length === 24) {
      const bgById = await prisma.businessGroup.findUnique({
        where: { id: cleanSub },
        select: { id: true }
      }).catch(() => null);
      if (bgById) targetBusinessGroupId = bgById.id;
    }

    // Step 4: Fuzzy word matching across ALL Websites, Listings & BusinessGroups (ranking LIVE + PRO + LetsTrack first)
    if (!targetBusinessGroupId) {
      const [allWebsites, allListings, allBgs] = await Promise.all([
        prisma.website.findMany({ select: { id: true, subdomain: true, businessGroupId: true } }),
        prisma.directoryListing.findMany({ select: { id: true, slug: true, businessGroupId: true } }),
        prisma.businessGroup.findMany({ select: { id: true, name: true } })
      ]);

      // Clean keywords from cleanSub (e.g. ['rajugari', 'ventures'])
      const keywords = cleanSub.split(/[^a-z0-9]+/).filter(w => w.length > 2);
      const fuzzyCandidates = [];

      // Collect all matching Website subdomains
      for (const w of allWebsites) {
        if (!w.subdomain) continue;
        const sub = w.subdomain.toLowerCase();
        if (sub === cleanSub || cleanSub.startsWith(sub) || sub.startsWith(cleanSub) || (keywords.length > 0 && keywords.every(kw => sub.includes(kw)))) {
          fuzzyCandidates.push(w.businessGroupId);
        }
      }

      // Collect all matching DirectoryListing slugs
      for (const l of allListings) {
        if (!l.slug) continue;
        const slug = l.slug.toLowerCase();
        if (slug === cleanSub || cleanSub.startsWith(slug) || slug.startsWith(cleanSub) || (keywords.length > 0 && keywords.every(kw => slug.includes(kw)))) {
          fuzzyCandidates.push(l.businessGroupId);
        }
      }

      // Collect all matching BusinessGroup names
      for (const b of allBgs) {
        if (!b.name) continue;
        const nameSlug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (nameSlug === cleanSub || nameSlug.startsWith(cleanSub) || (keywords.length > 0 && keywords.every(kw => nameSlug.includes(kw)))) {
          fuzzyCandidates.push(b.id);
        }
      }

      targetBusinessGroupId = await pickBestBusinessGroupId(fuzzyCandidates);
    }

    if (!targetBusinessGroupId) {
      return res.status(404).json({ error: 'Business website not found.' });
    }

    // Step 5: Fetch complete website with all sections & businessGroup details
    let fullWebsite = await prisma.website.findUnique({
      where: { businessGroupId: targetBusinessGroupId },
      include: {
        sections: { orderBy: { displayOrder: 'asc' } },
        businessGroup: {
          include: {
            owner: { select: { id: true, role: true } },
            subscriptions: { where: { status: 'ACTIVE' }, orderBy: { createdAt: 'desc' } },
            directoryListing: true,
            locations: { include: { reviews: { orderBy: { createdAt: 'desc' } } } },
            services: { include: { libraryItem: true } },
            products: { include: { libraryItem: true } }
          }
        }
      }
    });

    if (!fullWebsite) {
      const bg = await prisma.businessGroup.findUnique({
        where: { id: targetBusinessGroupId },
        include: {
          owner: { select: { id: true, role: true } },
          subscriptions: { where: { status: 'ACTIVE' }, orderBy: { createdAt: 'desc' } },
          directoryListing: true,
          locations: { include: { reviews: { orderBy: { createdAt: 'desc' } } } },
          services: { include: { libraryItem: true } },
          products: { include: { libraryItem: true } }
        }
      });

      if (!bg) {
        return res.status(404).json({ error: 'Business profile unavailable.' });
      }

      fullWebsite = await prisma.website.create({
        data: {
          businessGroupId: bg.id,
          subdomain: cleanSub,
          theme: 'MODERN',
          primaryColor: '#3b82f6',
          secondaryColor: '#10b981',
          isPublished: true,
          sections: {
            create: [
              {
                type: 'HERO',
                enabled: true,
                displayOrder: 0,
                settings: {
                  title: `Welcome to ${bg.name}`,
                  subtitle: bg.description || `Official business profile for ${bg.name} in ${bg.city || 'Tirupati'}.`
                }
              },
              {
                type: 'ABOUT',
                enabled: true,
                displayOrder: 1,
                settings: {
                  title: 'About Us',
                  subtitle: bg.description || `Trusted local provider in ${bg.city || 'Tirupati'}.`
                }
              },
              { type: 'SERVICES', enabled: true, displayOrder: 2, settings: {} },
              { type: 'PRODUCTS', enabled: true, displayOrder: 3, settings: {} },
              { type: 'REVIEWS', enabled: true, displayOrder: 4, settings: {} },
              { type: 'CONTACT', enabled: true, displayOrder: 5, settings: {} },
              { type: 'FOOTER', enabled: true, displayOrder: 6, settings: {} }
            ]
          }
        },
        include: {
          sections: { orderBy: { displayOrder: 'asc' } },
          businessGroup: {
            include: {
              owner: { select: { id: true, role: true } },
              subscriptions: { where: { status: 'ACTIVE' }, orderBy: { createdAt: 'desc' } },
              directoryListing: true,
              locations: { include: { reviews: { orderBy: { createdAt: 'desc' } } } },
              services: { include: { libraryItem: true } },
              products: { include: { libraryItem: true } }
            }
          }
        }
      });
    }

    // Force isPublished = true
    if (!fullWebsite.isPublished) {
      await prisma.website.update({
        where: { id: fullWebsite.id },
        data: { isPublished: true }
      }).catch(() => {});
      fullWebsite.isPublished = true;
    }

    const publicDTO = toPublicWebsiteDTO(fullWebsite, fullWebsite.businessGroup);
    const publicBusinessDTO = toPublicBusinessDTO(fullWebsite.businessGroup);

    res.json({
      status: 'success',
      website: publicDTO,
      businessGroup: publicBusinessDTO,
      services: publicBusinessDTO?.services || [],
      products: publicBusinessDTO?.products || []
    });
  } catch (error) {
    console.error('Render public site error:', error);
    res.status(500).json({ error: 'Failed to query dynamic site specifications.', detail: error.message });
  }
};

// 5. Dynamic Sitemap Generation
exports.getSitemap = async (req, res) => {
  try {
    const { subdomain } = req.params;
    const website = await prisma.website.findUnique({ where: { subdomain } });

    if (!website) {
      return res.status(404).send('Not Found');
    }

    const domain = website.customDomain || `${subdomain}.manacity.in`;
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://${domain}/</loc>
    <lastmod>${website.updatedAt.toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(sitemapXml);
  } catch (error) {
    res.status(500).send('Internal Server Error');
  }
};

// 6. Dynamic robots.txt
exports.getRobots = async (req, res) => {
  try {
    const { subdomain } = req.params;
    const website = await prisma.website.findUnique({ where: { subdomain } });

    if (!website) {
      return res.status(404).send('Not Found');
    }

    const domain = website.customDomain || `${subdomain}.manacity.in`;
    const robotsTxt = `User-agent: *
Allow: /
Sitemap: https://${domain}/sitemap.xml
`;

    res.header('Content-Type', 'text/plain');
    res.send(robotsTxt);
  } catch (error) {
    res.status(500).send('Internal Server Error');
  }
};

// 7. Dynamic Web Manifest
exports.getManifest = async (req, res) => {
  try {
    const { subdomain } = req.params;
    const website = await prisma.website.findUnique({ 
      where: { subdomain },
      include: { businessGroup: true }
    });

    if (!website) {
      return res.status(404).send('Not Found');
    }

    const manifestJson = {
      name: website.businessGroup.name,
      short_name: website.businessGroup.name.substring(0, 12),
      start_url: "/",
      display: "standalone",
      background_color: website.primaryColor,
      theme_color: website.primaryColor,
      icons: [
        {
          src: website.businessGroup.logoUrl || "/logo.svg",
          sizes: "192x192",
          type: "image/png"
        }
      ]
    };

    res.json(manifestJson);
  } catch (error) {
    res.status(500).send('Internal Server Error');
  }
};

// 8. Connect Custom Domain (BYOD)
exports.connectCustomDomain = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { customDomain } = req.body;

    if (!customDomain || !domainService.isValidDomainFormat(customDomain)) {
      return res.status(400).json({ error: 'Please enter a valid domain name (e.g. rajugariventures.in or www.mycompany.com).' });
    }

    const cleanDomain = domainService.sanitizeDomain(customDomain);

    // Check if domain is already claimed by another business
    const existing = await prisma.website.findFirst({
      where: {
        customDomain: cleanDomain,
        businessGroup: { ownerId: { not: ownerId } }
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'This domain is already connected to another business website on ManaCity.' });
    }

    const businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business group not found.' });
    }

    // Save custom domain
    const website = await prisma.website.update({
      where: { businessGroupId: businessGroup.id },
      data: { customDomain: cleanDomain }
    });

    // Run initial DNS discovery check
    const dnsStatus = await domainService.verifyDnsRecords(cleanDomain);

    res.json({
      status: 'success',
      message: 'Custom domain configured successfully.',
      website,
      dnsStatus
    });
  } catch (error) {
    console.error('Connect custom domain error:', error);
    res.status(500).json({ error: 'Failed to connect custom domain.' });
  }
};

// 9. Verify Live DNS Records for Custom Domain
exports.verifyCustomDomainDns = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business group not found.' });
    }

    const website = await prisma.website.findUnique({ where: { businessGroupId: businessGroup.id } });
    if (!website || !website.customDomain) {
      return res.status(400).json({ error: 'No custom domain is currently attached to your website.' });
    }

    const dnsStatus = await domainService.verifyDnsRecords(website.customDomain);

    res.json({
      status: 'success',
      customDomain: website.customDomain,
      dnsStatus
    });
  } catch (error) {
    console.error('Verify custom domain error:', error);
    res.status(500).json({ error: 'Failed to verify DNS records.' });
  }
};

// 10. Disconnect Custom Domain
exports.disconnectCustomDomain = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business group not found.' });
    }

    const website = await prisma.website.update({
      where: { businessGroupId: businessGroup.id },
      data: { customDomain: null }
    });

    res.json({
      status: 'success',
      message: 'Custom domain disconnected successfully.',
      website
    });
  } catch (error) {
    console.error('Disconnect custom domain error:', error);
    res.status(500).json({ error: 'Failed to disconnect custom domain.' });
  }
};



// 10. In-Builder Domain Search (ResellerClub API + Margin Pricing)
exports.searchDomainToBuy = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || !query.trim()) {
      return res.status(400).json({ error: 'Please enter a domain name to search.' });
    }

    const searchRes = await resellerClubService.searchDomainAvailability(query);
    res.json({ status: 'success', ...searchRes });
  } catch (error) {
    console.error('Domain search error:', error);
    res.status(500).json({ error: 'Failed to search domain availability.' });
  }
};

// 11. Record Domain Purchase Order
exports.orderNewDomain = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { domain, costPriceInr, sellingPriceInr, paymentRef } = req.body;

    if (!domain) {
      return res.status(400).json({ error: 'Domain name is required.' });
    }

    const businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const order = await resellerClubService.recordDomainPurchaseIntent({
      businessGroupId: businessGroup.id,
      domain,
      costPriceInr: Number(costPriceInr) || 499,
      sellingPriceInr: Number(sellingPriceInr) || 799,
      paymentRef: paymentRef || null
    });

    // Also auto-connect domain to their website profile
    await prisma.website.update({
      where: { businessGroupId: businessGroup.id },
      data: { customDomain: domain }
    });

    res.json({
      status: 'success',
      message: `Domain "${domain}" order registered successfully!`,
      order
    });
  } catch (error) {
    console.error('Domain order error:', error);
    res.status(500).json({ error: 'Failed to record domain order.' });
  }
};

// 12. Get Available Website Blocks for the Builder UI
exports.getAvailableBlocks = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId } });

    let hasAdvancedBuilder = false;
    if (businessGroup) {
      const activeSub = await prisma.subscription.findFirst({
        where: { businessGroupId: businessGroup.id, status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' }
      });
      hasAdvancedBuilder = Boolean(activeSub?.hasAdvancedBuilder);
    }

    let blocks = await prisma.websiteBlockLibrary.findMany({
      where: { status: 'ACTIVE' },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }]
    });

    // If table is completely empty, auto-seed default core blocks
    if (blocks.length === 0) {
      const coreSeeds = [
        { category: 'HEADER', name: 'Minimal Header (Logo & Nav)', blockKey: 'header-minimal', isPremium: false, description: 'Clean navbar with phone & contact CTA', sortOrder: 1 },
        { category: 'HEADER', name: 'Pro Header with Announcement Bar', blockKey: 'header-pro-bar', isPremium: true, description: 'Top announcement bar with social links and multi-tier CTA', sortOrder: 2 },
        { category: 'HERO', name: 'Modern Hero (Gradient & Quick Quote)', blockKey: 'hero-gradient-quote', isPremium: false, description: 'Hero banner with headline, badges, and quote modal trigger', sortOrder: 1 },
        { category: 'HERO', name: 'Split Showcase Hero with Video & Stats', blockKey: 'hero-split-stats', isPremium: true, description: 'Split-screen layout with interactive counter and video preview', sortOrder: 2 },
        { category: 'SERVICES', name: 'Standard 3-Column Service Grid', blockKey: 'services-grid-std', isPremium: false, description: 'Clean responsive service cards with pricing and details', sortOrder: 1 },
        { category: 'SERVICES', name: 'Interactive Pricing Tier & Tabs', blockKey: 'services-pricing-tabs', isPremium: true, description: 'Categorized service catalog with instant checkout integration', sortOrder: 2 },
        { category: 'ABOUT', name: 'Classic Story & Accreditation Badges', blockKey: 'about-classic-story', isPremium: false, description: 'Company history, mission, and verified trust badges', sortOrder: 1 },
        { category: 'FOOTER', name: 'Comprehensive Multi-Column Footer', blockKey: 'footer-multi-col', isPremium: false, description: 'Footer with sitemap, hours, social links, and copyright', sortOrder: 1 }
      ];

      for (const s of coreSeeds) {
        await prisma.websiteBlockLibrary.upsert({
          where: { blockKey: s.blockKey },
          update: s,
          create: s
        });
      }

      blocks = await prisma.websiteBlockLibrary.findMany({
        where: { status: 'ACTIVE' },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }]
      });
    }

    res.json({
      status: 'success',
      hasAdvancedBuilder,
      blocks
    });
  } catch (error) {
    console.error('Get available blocks error:', error);
    res.status(500).json({ error: 'Failed to load website block library.' });
  }
};

// 13. Get Builder Pricing Plans (Configured in Super Admin)
exports.getBuilderPricingPlans = async (req, res) => {
  try {
    let plans = await prisma.platformPlanPriceConfig.findMany({
      where: { isActive: true },
      orderBy: { priceInr: 'asc' }
    });

    if (plans.length === 0) {
      // Default fallback pricing plans
      plans = [
        {
          id: 'default-plan-free',
          planKey: 'free_microsite',
          title: 'Free Microsite',
          description: 'Single-page business profile with verified directory presence',
          priceInr: 0,
          interval: 'FREE',
          features: ['Single-Page Microsite', 'Tirupati Directory Listing', 'Basic Contact & WhatsApp Lead capture', 'Standard Header & Hero'],
          isActive: true
        },
        {
          id: 'default-plan-builder',
          planKey: 'smart_modular_builder',
          title: 'Smart Modular Builder Add-On',
          description: 'Full access to dynamic custom block library, pro headers, and layout customization',
          priceInr: 1999,
          interval: 'ANNUAL',
          features: ['Unlock all Pro Headers & Split Heroes', 'Dynamic Block Layout Re-ordering', 'Custom Domain (BYOD & 1-Click SSL)', 'Color Palette Auto-Extractor', 'SEO & Analytics Integration'],
          isActive: true
        },
        {
          id: 'default-plan-lifetime',
          planKey: 'smart_modular_builder_lifetime',
          title: 'Smart Modular Builder (Lifetime Deal)',
          description: 'One-time payment for lifetime access to all future modular blocks and builder features',
          priceInr: 4999,
          interval: 'LIFETIME',
          features: ['All Annual Builder Features', 'Lifetime Access & Zero Renewals', 'Priority Support & Free Domain Setup', 'All Future Pro Components'],
          isActive: true
        }
      ];
    }

    res.json({ status: 'success', plans });
  } catch (error) {
    console.error('Get builder pricing plans error:', error);
    res.status(500).json({ error: 'Failed to retrieve pricing plans.' });
  }
};

// 14. Upgrade / Activate Modular Builder Subscription
exports.upgradeModularBuilder = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { planKey, interval } = req.body;

    const businessGroup = await prisma.businessGroup.findFirst({ where: { ownerId } });
    if (!businessGroup) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const planInterval = interval || (planKey?.includes('lifetime') ? 'LIFETIME' : 'ANNUAL');
    const expiry = planInterval === 'LIFETIME' ? null : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    // Upsert or update active subscription
    const existingSub = await prisma.subscription.findFirst({
      where: { businessGroupId: businessGroup.id },
      orderBy: { createdAt: 'desc' }
    });

    let subscription;
    if (existingSub) {
      subscription = await prisma.subscription.update({
        where: { id: existingSub.id },
        data: {
          hasAdvancedBuilder: true,
          advancedBuilderPlan: planInterval,
          builderExpiresAt: expiry,
          status: 'ACTIVE'
        }
      });
    } else {
      subscription = await prisma.subscription.create({
        data: {
          businessGroupId: businessGroup.id,
          tier: 'STARTER',
          status: 'ACTIVE',
          hasAdvancedBuilder: true,
          advancedBuilderPlan: planInterval,
          builderExpiresAt: expiry
        }
      });
    }

    res.json({
      status: 'success',
      message: 'Modular Builder upgraded successfully! Pro blocks are now unlocked.',
      subscription
    });
  } catch (error) {
    console.error('Upgrade builder error:', error);
    res.status(500).json({ error: 'Failed to upgrade subscription.' });
  }
};
