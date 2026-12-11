const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const VALID_STATUSES = [
  'NEW',
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED'
];

const hasActiveLiveTracking = (bg) => {
  if (!bg || bg.isAllotted === false) return false;
  const sub = Array.isArray(bg.subscriptions) ? bg.subscriptions[0] : null;
  if (!sub || !sub.hasLiveTracking) return false;
  if (sub.liveTrackingExpiresAt && new Date(sub.liveTrackingExpiresAt) <= new Date()) return false;
  return true;
};

const generateBookingCode = () => {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `MC-QS-${rand}${suffix}`;
};

const generateOtp = () => String(Math.floor(1000 + Math.random() * 9000));
const generateTechToken = () => crypto.randomBytes(16).toString('hex');

const MAX_TRACKING_WINDOW_MS = 4 * 60 * 60 * 1000; // 4 hours privacy cap

const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const computeDistanceAndEta = (techLat, techLng, customerLat, customerLng) => {
  if (
    typeof techLat !== 'number' || typeof techLng !== 'number' ||
    typeof customerLat !== 'number' || typeof customerLng !== 'number' ||
    Number.isNaN(techLat) || Number.isNaN(techLng) ||
    Number.isNaN(customerLat) || Number.isNaN(customerLng)
  ) {
    return { distanceKm: null, etaMinutes: null };
  }
  const rawKm = haversineKm(techLat, techLng, customerLat, customerLng);
  const distanceKm = Math.round(rawKm * 10) / 10;
  // Tirupati urban driving average ~22 km/h (with 1.25x road factor)
  const roadKm = rawKm * 1.25;
  const etaMinutes = rawKm < 0.15 ? 1 : Math.max(2, Math.round((roadKm / 22) * 60));
  return { distanceKm, etaMinutes };
};

const isTrackingSessionActive = (booking) => {
  if (!booking || !booking.liveTrackingEnabled) return false;
  if (booking.status !== 'ON_THE_WAY') return false;
  if (booking.trackingStartedAt) {
    const elapsed = Date.now() - new Date(booking.trackingStartedAt).getTime();
    if (elapsed > MAX_TRACKING_WINDOW_MS) return false;
  }
  return true;
};

// 1. PUBLIC: Create Quick Service Booking (from Hero Quick Services or Vendor Card)
exports.createQuickBooking = async (req, res) => {
  try {
    const {
      categorySlug,
      categoryName,
      subServices,
      notes,
      businessGroupId,
      customerName,
      customerPhone,
      customerEmail,
      city,
      locality,
      address,
      customerLat,
      customerLng,
      urgency,
      scheduledDate
    } = req.body;

    if (!categoryName || !customerName || !customerPhone) {
      return res.status(400).json({
        error: 'categoryName, customerName, and customerPhone are required.'
      });
    }

    const cleanSubServices = Array.isArray(subServices)
      ? subServices.map((s) => String(s).trim()).filter(Boolean)
      : [];

    let assignedBusinessGroupId = null;
    let initialStatus = 'NEW';
    let liveTrackingEnabled = false;
    let techTrackingToken = null;

    // If a specific business was targeted, check allotment & active Live Tracking add-on
    if (businessGroupId) {
      const targetBg = await prisma.businessGroup.findUnique({
        where: { id: businessGroupId },
        include: {
          subscriptions: {
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' }
          }
        }
      }).catch(() => null);

      if (targetBg && targetBg.isAllotted !== false) {
        assignedBusinessGroupId = targetBg.id;
        initialStatus = 'ASSIGNED';
        liveTrackingEnabled = hasActiveLiveTracking(targetBg);
        if (liveTrackingEnabled) {
          techTrackingToken = generateTechToken();
        }
      }
    }

    // Generate unique booking code
    let bookingCode = generateBookingCode();
    let tries = 0;
    while (tries < 5 && (await prisma.quickServiceBooking.findUnique({ where: { bookingCode } }))) {
      bookingCode = generateBookingCode();
      tries++;
    }

    const booking = await prisma.quickServiceBooking.create({
      data: {
        bookingCode,
        categorySlug: (categorySlug || categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim(),
        categoryName: categoryName.trim(),
        subServices: cleanSubServices,
        notes: notes ? String(notes).trim() : null,
        businessGroupId: assignedBusinessGroupId,
        customerUserId: req.user?.id || null,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail ? customerEmail.trim().toLowerCase() : null,
        city: (city || 'tirupati').toLowerCase(),
        locality: locality ? locality.trim() : null,
        address: address ? address.trim() : null,
        customerLat: customerLat !== undefined && customerLat !== null && customerLat !== '' ? Number(customerLat) : null,
        customerLng: customerLng !== undefined && customerLng !== null && customerLng !== '' ? Number(customerLng) : null,
        urgency: urgency || 'URGENT_1HR',
        scheduledDate: scheduledDate || null,
        status: initialStatus,
        startOtp: generateOtp(),
        liveTrackingEnabled,
        techTrackingToken
      },
      include: {
        businessGroup: {
          select: { id: true, name: true, mobileNumber: true, whatsAppNumber: true }
        }
      }
    });

    // Also record a linked Lead when assigned to a specific business (respecting allotment)
    if (businessGroupId) {
      const targetBg = await prisma.businessGroup.findUnique({
        where: { id: businessGroupId },
        select: { id: true, isAllotted: true }
      }).catch(() => null);

      if (targetBg) {
        const held = targetBg.isAllotted === false;
        await prisma.lead.create({
          data: {
            businessGroupId: targetBg.id,
            channel: 'FORM',
            contactName: customerName.trim(),
            contactPhone: customerPhone.trim(),
            contactEmail: customerEmail || null,
            visitorLocation: [locality, city || 'Tirupati'].filter(Boolean).join(', '),
            viewedServices: cleanSubServices.length > 0 ? cleanSubServices : [categoryName.trim()],
            message: `[QUICK BOOKING ${bookingCode}] ${cleanSubServices.join(', ') || categoryName} | Urgency: ${urgency || 'URGENT_1HR'} | ${notes || ''}`.trim(),
            heldForClaim: held,
            status: held ? 'HELD_UNCLAIMED' : 'NEW'
          }
        }).catch(() => {});
      }
    }

    return res.status(201).json({
      status: 'success',
      message: 'Quick service booking confirmed!',
      booking
    });
  } catch (error) {
    console.error('Create quick booking error:', error);
    return res.status(500).json({ error: 'Failed to create quick service booking.' });
  }
};

// 2. SUPER ADMIN: List All Quick Service Bookings (Dispatch Queue)
exports.getAdminQuickBookings = async (req, res) => {
  try {
    const { status } = req.query;
    const where = status && status !== 'ALL' ? { status } : {};

    const [bookings, allForCounts] = await Promise.all([
      prisma.quickServiceBooking.findMany({
        where,
        include: {
          businessGroup: {
            select: {
              id: true,
              name: true,
              category: true,
              mobileNumber: true,
              whatsAppNumber: true,
              isAllotted: true,
              subscriptions: {
                where: { status: 'ACTIVE' },
                orderBy: { createdAt: 'desc' }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.quickServiceBooking.findMany({
        select: { status: true }
      })
    ]);

    const summary = {
      total: allForCounts.length,
      newCount: allForCounts.filter((b) => b.status === 'NEW').length,
      assignedCount: allForCounts.filter((b) => ['ASSIGNED', 'ACCEPTED'].includes(b.status)).length,
      onTheWayCount: allForCounts.filter((b) => ['ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS'].includes(b.status)).length,
      completedCount: allForCounts.filter((b) => b.status === 'COMPLETED').length
    };

    const enriched = bookings.map((b) => ({
      ...b,
      businessHasLiveTracking: b.businessGroup ? hasActiveLiveTracking(b.businessGroup) : false
    }));

    return res.json({ status: 'success', summary, bookings: enriched });
  } catch (error) {
    console.error('Get admin quick bookings error:', error);
    return res.status(500).json({ error: 'Failed to load quick bookings.' });
  }
};

// 3. SUPER ADMIN: Assign Booking to Verified Provider / Technician
exports.assignAdminQuickBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { businessGroupId, technicianName, technicianPhone } = req.body;

    if (!businessGroupId) {
      return res.status(400).json({ error: 'Please select a verified business to assign.' });
    }

    const bg = await prisma.businessGroup.findUnique({
      where: { id: businessGroupId },
      include: {
        subscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!bg) {
      return res.status(404).json({ error: 'Selected business not found.' });
    }

    const existing = await prisma.quickServiceBooking.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const liveTrackingEnabled = hasActiveLiveTracking(bg);
    const techTrackingToken = liveTrackingEnabled
      ? (existing.techTrackingToken || generateTechToken())
      : null;

    const updated = await prisma.quickServiceBooking.update({
      where: { id },
      data: {
        businessGroupId: bg.id,
        technicianName: technicianName ? technicianName.trim() : (existing.technicianName || bg.name),
        technicianPhone: technicianPhone ? technicianPhone.trim() : (existing.technicianPhone || bg.mobileNumber || bg.whatsAppNumber || ''),
        status: existing.status === 'NEW' ? 'ASSIGNED' : existing.status,
        liveTrackingEnabled,
        techTrackingToken
      },
      include: {
        businessGroup: {
          select: { id: true, name: true, mobileNumber: true, whatsAppNumber: true }
        }
      }
    });

    return res.json({
      status: 'success',
      message: `Assigned ${updated.bookingCode} to ${bg.name}${liveTrackingEnabled ? ' (Live Tracking enabled)' : ''}.`,
      booking: updated
    });
  } catch (error) {
    console.error('Assign quick booking error:', error);
    return res.status(500).json({ error: 'Failed to assign booking.' });
  }
};

// 4. SUPER ADMIN: Update Booking Status
exports.updateAdminQuickBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, technicianName, technicianPhone } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }

    const data = {};
    if (status) data.status = status;
    if (technicianName !== undefined) data.technicianName = technicianName;
    if (technicianPhone !== undefined) data.technicianPhone = technicianPhone;

    if (status === 'ON_THE_WAY') {
      data.trackingStartedAt = new Date();
      data.trackingEndedAt = null;
    } else if (['ARRIVED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      data.trackingEndedAt = new Date();
      data.techLat = null;
      data.techLng = null;
      data.techHeading = null;
    }

    const updated = await prisma.quickServiceBooking.update({
      where: { id },
      data,
      include: {
        businessGroup: {
          select: { id: true, name: true, mobileNumber: true, whatsAppNumber: true }
        }
      }
    });

    return res.json({ status: 'success', booking: updated });
  } catch (error) {
    console.error('Update admin quick booking status error:', error);
    return res.status(500).json({ error: 'Failed to update booking status.' });
  }
};

// 5. BUSINESS OWNER: List Assigned Quick Bookings
exports.getBusinessQuickBookings = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const bg = await prisma.businessGroup.findFirst({
      where: { ownerId },
      include: {
        subscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!bg || bg.isAllotted === false) {
      return res.json({ status: 'success', hasLiveTracking: false, bookings: [] });
    }

    const bookings = await prisma.quickServiceBooking.findMany({
      where: { businessGroupId: bg.id },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      status: 'success',
      hasLiveTracking: hasActiveLiveTracking(bg),
      businessName: bg.name,
      bookings
    });
  } catch (error) {
    console.error('Get business quick bookings error:', error);
    return res.status(500).json({ error: 'Failed to load business quick bookings.' });
  }
};

// 6. BUSINESS OWNER: Update Assigned Quick Booking Status & Technician Details
exports.updateBusinessQuickBookingStatus = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { id } = req.params;
    const { status, technicianName, technicianPhone } = req.body;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }

    const bg = await prisma.businessGroup.findFirst({
      where: { ownerId },
      include: {
        subscriptions: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!bg || bg.isAllotted === false) {
      return res.status(403).json({ error: 'Business profile is not allotted.' });
    }

    const existing = await prisma.quickServiceBooking.findUnique({ where: { id } });
    if (!existing || existing.businessGroupId !== bg.id) {
      return res.status(404).json({ error: 'Booking not found for your business.' });
    }

    const canLiveTrack = hasActiveLiveTracking(bg);
    const data = {};
    if (status) data.status = status;
    if (technicianName !== undefined) data.technicianName = technicianName;
    if (technicianPhone !== undefined) data.technicianPhone = technicianPhone;

    if (['ASSIGNED', 'ACCEPTED'].includes(status) && canLiveTrack) {
      data.liveTrackingEnabled = true;
      if (!existing.techTrackingToken) {
        data.techTrackingToken = generateTechToken();
      }
    }

    if (status === 'ON_THE_WAY') {
      data.trackingStartedAt = existing.trackingStartedAt || new Date();
      data.trackingEndedAt = null;
      data.liveTrackingEnabled = canLiveTrack;
      if (canLiveTrack && !existing.techTrackingToken) {
        data.techTrackingToken = generateTechToken();
      }
    } else if (['ARRIVED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      data.trackingEndedAt = new Date();
      data.techLat = null;
      data.techLng = null;
      data.techHeading = null;
    }

    const updated = await prisma.quickServiceBooking.update({
      where: { id },
      data
    });

    return res.json({ status: 'success', booking: updated });
  } catch (error) {
    console.error('Update business quick booking status error:', error);
    return res.status(500).json({ error: 'Failed to update booking.' });
  }
};

// 7. CUSTOMER: My Quick Bookings
exports.getCustomerQuickBookings = async (req, res) => {
  try {
    const user = req.user;
    const orConditions = [{ customerUserId: user.id }];
    if (user.phone) orConditions.push({ customerPhone: user.phone });
    if (user.email) orConditions.push({ customerEmail: user.email.toLowerCase() });

    const bookings = await prisma.quickServiceBooking.findMany({
      where: { OR: orConditions },
      include: {
        businessGroup: {
          select: { id: true, name: true, mobileNumber: true, whatsAppNumber: true, logoUrl: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({ status: 'success', bookings });
  } catch (error) {
    console.error('Get customer quick bookings error:', error);
    return res.status(500).json({ error: 'Failed to load your bookings.' });
  }
};

// 8. PUBLIC CUSTOMER TRACKING: Get Live Booking Status & GPS Map Payload
exports.getPublicTrackBooking = async (req, res) => {
  try {
    const rawCode = String(req.params.bookingCode || '').trim().toUpperCase();
    if (!rawCode) {
      return res.status(400).json({ error: 'Booking code is required.' });
    }

    const booking = await prisma.quickServiceBooking.findUnique({
      where: { bookingCode: rawCode },
      include: {
        businessGroup: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            category: true,
            mobileNumber: true,
            whatsAppNumber: true,
            subdomain: true,
            avgResponseMinutes: true,
            directoryListing: { select: { slug: true } }
          }
        }
      }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found. Please check your booking code.' });
    }

    const liveMapActive = isTrackingSessionActive(booking);
    const { distanceKm, etaMinutes } = liveMapActive
      ? computeDistanceAndEta(booking.techLat, booking.techLng, booking.customerLat, booking.customerLng)
      : { distanceKm: null, etaMinutes: null };

    const trackingExpired =
      Boolean(booking.liveTrackingEnabled) &&
      booking.status === 'ON_THE_WAY' &&
      Boolean(booking.trackingStartedAt) &&
      Date.now() - new Date(booking.trackingStartedAt).getTime() > MAX_TRACKING_WINDOW_MS;

    return res.json({
      status: 'success',
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        categorySlug: booking.categorySlug,
        categoryName: booking.categoryName,
        subServices: booking.subServices || [],
        notes: booking.notes,
        customerName: booking.customerName,
        city: booking.city,
        locality: booking.locality,
        address: booking.address,
        customerLat: booking.customerLat,
        customerLng: booking.customerLng,
        urgency: booking.urgency,
        scheduledDate: booking.scheduledDate,
        status: booking.status,
        technicianName: booking.technicianName,
        technicianPhone: booking.technicianPhone,
        startOtp: booking.startOtp,
        liveTrackingEnabled: Boolean(booking.liveTrackingEnabled),
        liveMapActive,
        trackingExpired,
        // Privacy guard: coordinates exposed strictly while ON_THE_WAY and within 4h window
        techLat: liveMapActive ? booking.techLat : null,
        techLng: liveMapActive ? booking.techLng : null,
        techHeading: liveMapActive ? booking.techHeading : null,
        lastLocationAt: liveMapActive ? booking.lastLocationAt : null,
        distanceKm,
        etaMinutes,
        trackingStartedAt: booking.trackingStartedAt,
        trackingEndedAt: booking.trackingEndedAt,
        customerRating: booking.customerRating,
        customerReview: booking.customerReview,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        businessGroup: booking.businessGroup
          ? {
              id: booking.businessGroup.id,
              name: booking.businessGroup.name,
              logoUrl: booking.businessGroup.logoUrl,
              category: booking.businessGroup.category,
              mobileNumber: booking.businessGroup.mobileNumber,
              whatsAppNumber: booking.businessGroup.whatsAppNumber,
              avgResponseMinutes: booking.businessGroup.avgResponseMinutes,
              slug: booking.businessGroup.directoryListing?.slug || booking.businessGroup.subdomain || null
            }
          : null
      }
    });
  } catch (error) {
    console.error('Get public track booking error:', error);
    return res.status(500).json({ error: 'Failed to load tracking information.' });
  }
};

// 9. TECHNICIAN MOBILE BROADCASTER: Fetch Job Details by Secret Token
exports.getTechTrackBooking = async (req, res) => {
  try {
    const techToken = String(req.params.techToken || '').trim();
    if (!techToken) {
      return res.status(400).json({ error: 'Invalid tracking link.' });
    }

    const booking = await prisma.quickServiceBooking.findFirst({
      where: { techTrackingToken: techToken },
      include: {
        businessGroup: {
          select: {
            id: true,
            name: true,
            mobileNumber: true,
            whatsAppNumber: true
          }
        }
      }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Tracking link expired or invalid.' });
    }

    const liveMapActive = isTrackingSessionActive(booking);
    const { distanceKm, etaMinutes } = liveMapActive
      ? computeDistanceAndEta(booking.techLat, booking.techLng, booking.customerLat, booking.customerLng)
      : { distanceKm: null, etaMinutes: null };

    return res.json({
      status: 'success',
      booking: {
        id: booking.id,
        bookingCode: booking.bookingCode,
        categoryName: booking.categoryName,
        subServices: booking.subServices || [],
        notes: booking.notes,
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        city: booking.city,
        locality: booking.locality,
        address: booking.address,
        customerLat: booking.customerLat,
        customerLng: booking.customerLng,
        urgency: booking.urgency,
        scheduledDate: booking.scheduledDate,
        status: booking.status,
        technicianName: booking.technicianName,
        technicianPhone: booking.technicianPhone,
        liveTrackingEnabled: Boolean(booking.liveTrackingEnabled),
        liveMapActive,
        techLat: liveMapActive ? booking.techLat : null,
        techLng: liveMapActive ? booking.techLng : null,
        lastLocationAt: booking.lastLocationAt,
        trackingStartedAt: booking.trackingStartedAt,
        trackingEndedAt: booking.trackingEndedAt,
        distanceKm,
        etaMinutes,
        businessGroup: booking.businessGroup
      }
    });
  } catch (error) {
    console.error('Get tech track booking error:', error);
    return res.status(500).json({ error: 'Failed to load technician job details.' });
  }
};

// 10. TECHNICIAN MOBILE BROADCASTER: Receive Live GPS Coordinate Ping
exports.pingTechLocation = async (req, res) => {
  try {
    const techToken = String(req.params.techToken || '').trim();
    const { lat, lng, heading } = req.body;

    const numLat = Number(lat);
    const numLng = Number(lng);
    const numHeading = heading !== undefined && heading !== null && heading !== '' ? Number(heading) : null;

    if (!Number.isFinite(numLat) || !Number.isFinite(numLng) || numLat < -90 || numLat > 90 || numLng < -180 || numLng > 180) {
      return res.status(400).json({ error: 'Valid GPS coordinates (lat, lng) are required.' });
    }

    const booking = await prisma.quickServiceBooking.findFirst({
      where: { techTrackingToken: techToken }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Tracking session not found.', stopped: true });
    }

    if (!booking.liveTrackingEnabled) {
      return res.status(403).json({ error: 'Live Tracking add-on is not active for this booking.', stopped: true });
    }

    if (booking.status !== 'ON_THE_WAY') {
      return res.status(409).json({
        error: `GPS sharing is paused because booking status is ${booking.status}.`,
        stopped: true,
        bookingStatus: booking.status
      });
    }

    // Enforce 4-hour automatic privacy cap
    if (booking.trackingStartedAt && Date.now() - new Date(booking.trackingStartedAt).getTime() > MAX_TRACKING_WINDOW_MS) {
      await prisma.quickServiceBooking.update({
        where: { id: booking.id },
        data: {
          trackingEndedAt: new Date(),
          techLat: null,
          techLng: null,
          techHeading: null
        }
      });
      return res.status(409).json({
        error: 'Live GPS session automatically ended after 4 hours for privacy.',
        stopped: true,
        bookingStatus: booking.status
      });
    }

    const now = new Date();
    await prisma.quickServiceBooking.update({
      where: { id: booking.id },
      data: {
        techLat: numLat,
        techLng: numLng,
        techHeading: Number.isFinite(numHeading) ? numHeading : null,
        lastLocationAt: now
      }
    });

    const { distanceKm, etaMinutes } = computeDistanceAndEta(numLat, numLng, booking.customerLat, booking.customerLng);

    return res.json({
      status: 'success',
      lastLocationAt: now.toISOString(),
      distanceKm,
      etaMinutes
    });
  } catch (error) {
    console.error('Ping tech location error:', error);
    return res.status(500).json({ error: 'Failed to update technician GPS location.' });
  }
};

// 11. TECHNICIAN MOBILE BROADCASTER: Update Job Status (Start Trip -> Arrived -> Completed)
exports.updateTechBookingStatus = async (req, res) => {
  try {
    const techToken = String(req.params.techToken || '').trim();
    const { status, technicianName, technicianPhone } = req.body;

    const ALLOWED_TECH_STATUSES = ['ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED'];
    if (!status || !ALLOWED_TECH_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid technician status transition.' });
    }

    const booking = await prisma.quickServiceBooking.findFirst({
      where: { techTrackingToken: techToken }
    });

    if (!booking) {
      return res.status(404).json({ error: 'Tracking link expired or invalid.' });
    }

    if (['COMPLETED', 'CANCELLED'].includes(booking.status)) {
      return res.status(400).json({ error: `Booking is already ${booking.status}.` });
    }

    const data = { status };
    if (technicianName !== undefined && String(technicianName).trim()) {
      data.technicianName = String(technicianName).trim();
    }
    if (technicianPhone !== undefined && String(technicianPhone).trim()) {
      data.technicianPhone = String(technicianPhone).trim();
    }

    if (status === 'ON_THE_WAY') {
      data.trackingStartedAt = booking.trackingStartedAt || new Date();
      data.trackingEndedAt = null;
    } else if (['ARRIVED', 'COMPLETED'].includes(status)) {
      data.trackingEndedAt = new Date();
      data.techLat = null;
      data.techLng = null;
      data.techHeading = null;
    }

    const updated = await prisma.quickServiceBooking.update({
      where: { id: booking.id },
      data
    });

    return res.json({
      status: 'success',
      booking: {
        id: updated.id,
        bookingCode: updated.bookingCode,
        status: updated.status,
        technicianName: updated.technicianName,
        technicianPhone: updated.technicianPhone,
        liveTrackingEnabled: Boolean(updated.liveTrackingEnabled),
        liveMapActive: isTrackingSessionActive(updated),
        trackingStartedAt: updated.trackingStartedAt,
        trackingEndedAt: updated.trackingEndedAt
      }
    });
  } catch (error) {
    console.error('Update tech booking status error:', error);
    return res.status(500).json({ error: 'Failed to update job status.' });
  }
};
