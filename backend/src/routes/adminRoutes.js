const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const adminController = require('../controllers/adminController');
const categoryController = require('../controllers/categoryController');
const systemSettingsController = require('../controllers/systemSettingsController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

const aggregatorAdminController = require('../controllers/aggregatorAdminController');

// Category Thumbnail Upload Storage
const categoryUploadDir = path.join(__dirname, '../../uploads/categories');
if (!fs.existsSync(categoryUploadDir)) {
  fs.mkdirSync(categoryUploadDir, { recursive: true });
}
const categoryStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, categoryUploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `cat-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});
const categoryUpload = multer({
  storage: categoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// All endpoints secured with auth + admin checks
router.use(auth, admin);

// Metrics & Audit
router.get('/metrics', adminController.getSystemMetrics);

// Users Management
router.get('/users', adminController.getUsers);
router.patch('/users/:userId/role', adminController.updateUserRole);

// Business & Directory Moderation
router.get('/businesses', adminController.getBusinesses);
router.post('/businesses', adminController.createBusinessByAdmin);
router.patch('/businesses/:id/reassign', adminController.reassignBusinessOwner);
router.patch('/businesses/:id/approval', adminController.reviewBusinessApproval);
router.patch('/businesses/:id/package', adminController.activateBusinessPackage);
router.patch('/businesses/:id/status', adminController.updateBusinessStatus);
router.patch('/businesses/:id/popular', adminController.toggleBusinessPopular);
router.patch('/businesses/:id/builder-access', adminController.toggleBusinessBuilderAccess);
router.patch('/businesses/:id/live-tracking-access', adminController.toggleBusinessLiveTrackingAccess);
router.patch('/businesses/:id/quick-service-partner', adminController.updateBusinessQuickServicePartner);
router.delete('/businesses/:id', adminController.deleteBusiness);

// Super Admin Category Management (DB-backed + SEO + Hero Carousels)
router.get('/categories', categoryController.getAdminCategories);
router.post('/categories', categoryController.createCategory);
router.put('/categories/:id', categoryController.updateCategory);
router.delete('/categories/:id', categoryController.deleteCategory);
router.post('/categories/upload-image', categoryUpload.single('image'), categoryController.uploadCategoryImage);
router.post('/categories/seed-corporate-trainers', categoryController.seedCorporateTrainersPilot);

// Directory Aggregator Super Admin Control Hub
router.get('/aggregator/metrics', aggregatorAdminController.getAggregatorMetrics);
router.get('/aggregator/listings', aggregatorAdminController.getAggregatorListings);
router.patch('/aggregator/listings/:id', aggregatorAdminController.updateListingModeration);
router.get('/aggregator/leads', aggregatorAdminController.getPublicLeads);

// Global Master Catalog Library
router.get('/catalog', adminController.getMasterCatalog);
router.post('/catalog', adminController.createMasterCatalogItem);
router.post('/catalog/:id/duplicate', adminController.duplicateMasterCatalogItem);
router.put('/catalog/:id', adminController.updateMasterCatalogItem);
router.patch('/catalog/:id/status', adminController.updateCatalogStatus);
router.delete('/catalog/:id', adminController.deleteMasterCatalogItem);


// Subscriptions
router.get('/subscriptions', adminController.getSubscriptions);
router.get('/subscription-plans', adminController.getSubscriptionPlans);
router.post('/subscription-plans', adminController.upsertSubscriptionPlan);

// Dynamic Website Block Library (Headers, Heroes, Custom Layouts & Starter Templates)
router.get('/website-blocks', adminController.getWebsiteBlocks);
router.post('/website-blocks', adminController.upsertWebsiteBlock);
router.patch('/website-blocks/:blockKey', adminController.updateWebsiteBlockQuick);
router.delete('/website-blocks/:id', adminController.deleteWebsiteBlock);

// URL Structure & SEO Settings (Super Admin Stacked Control)
router.get('/settings/url-structure', systemSettingsController.getUrlSettings);
router.put('/settings/url-structure', systemSettingsController.updateUrlSettings);

module.exports = router;



