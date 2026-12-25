const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return auth(req, res, next);
  }
  return next();
};

// Public Razorpay Config & Active AutoPay Plans
router.get('/config', paymentController.getPaymentConfig);

// Create Razorpay AutoPay Subscription or One-Time Order
router.post('/create-checkout', optionalAuth, paymentController.createCheckout);

// Verify Razorpay HMAC Signature after Checkout Popup Succeeds
router.post('/verify', optionalAuth, paymentController.verifyPayment);

// Razorpay Server-to-Server Webhook (rawBody signature verified inside controller)
router.post('/webhook', paymentController.handleWebhook);

// Authenticated Business Owner Payment History
router.get('/my-history', auth, paymentController.getMyPaymentHistory);

// Super Admin Payments Ledger, Manual Override & Shareable Payment Link Generator
router.get('/admin/list', auth, admin, paymentController.getAdminPayments);
router.post('/admin/manual-record', auth, admin, paymentController.recordManualPayment);
router.post('/admin/generate-link', auth, admin, paymentController.generateAdminPaymentLink);

module.exports = router;
