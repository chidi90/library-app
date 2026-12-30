const express = require('express');
const { getAdminStats } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// Router: the "traffic cop" for /api/admin.
const router = express.Router();

// GET /api/admin/stats -> dashboard numbers (Admin only).
// protect checks the token. authorize('admin') checks the role.
router.get('/stats', protect, authorize('admin'), getAdminStats);

module.exports = router;
