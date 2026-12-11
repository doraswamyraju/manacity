const express = require('express');
const router = express.Router();
const quickBookingController = require('../controllers/quickBookingController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

// Optional auth middleware for public booking creation (attaches req.user if logged in)
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return auth(req, res, next);
  }
  return next();
};

// Public / Customer Create Booking
router.post('/', optionalAuth, quickBookingController.createQuickBooking);

// Public Live Tracking (Customer by bookingCode & Technician by secret techToken)
router.get('/track/:bookingCode', quickBookingController.getPublicTrackBooking);
router.get('/tech/:techToken', quickBookingController.getTechTrackBooking);
router.post('/tech/:techToken/ping', quickBookingController.pingTechLocation);
router.patch('/tech/:techToken/status', quickBookingController.updateTechBookingStatus);

// Customer My Bookings
router.get('/customer/my-bookings', auth, quickBookingController.getCustomerQuickBookings);

// Business Owner Assigned Bookings
router.get('/business/my-bookings', auth, quickBookingController.getBusinessQuickBookings);
router.patch('/business/:id/status', auth, quickBookingController.updateBusinessQuickBookingStatus);

// Super Admin Dispatch Queue
router.get('/admin/list', auth, admin, quickBookingController.getAdminQuickBookings);
router.patch('/admin/:id/assign', auth, admin, quickBookingController.assignAdminQuickBooking);
router.patch('/admin/:id/status', auth, admin, quickBookingController.updateAdminQuickBookingStatus);

module.exports = router;
