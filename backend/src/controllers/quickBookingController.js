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
    } else if (['ARRIVED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      data.trackingEndedAt = new Date();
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

    if (status === 'ON_THE_WAY') {
      data.trackingStartedAt = existing.trackingStartedAt || new Date();
      data.liveTrackingEnabled = canLiveTrack;
      if (canLiveTrack && !existing.techTrackingToken) {
        data.techTrackingToken = generateTechToken();
      }
    } else if (['ARRIVED', 'COMPLETED', 'CANCELLED'].includes(status)) {
      data.trackingEndedAt = new Date();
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
