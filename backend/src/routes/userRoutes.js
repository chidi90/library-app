const express = require('express');
const {
  getProfile,
  updateProfile,
  getAllUsers,
  updateUserStatus,
  updateUserRole,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { profileRules, validate } = require('../validators/authValidators');

// URL list for user accounts. Mounted at /api/users in server.js.
const router = express.Router();

// Every route in this file needs a logged-in user, so we apply protect once
// at the top. Express runs it before every route below.
router.use(protect);

// --- Any logged-in user (member or admin) ---

// GET /api/users/profile -> my own profile
router.get('/profile', getProfile);

// PUT /api/users/profile -> update my name and phone
router.put('/profile', profileRules, validate, updateProfile);

// --- Admin only routes ---
// authorize('admin') runs after protect and blocks members with 403.

// GET /api/users -> list all users
router.get('/', authorize('admin'), getAllUsers);

// PATCH /api/users/:id/status -> activate or deactivate an account
router.patch('/:id/status', authorize('admin'), updateUserStatus);

// PATCH /api/users/:id/role -> change a user's role
router.patch('/:id/role', authorize('admin'), updateUserRole);

module.exports = router;
