const express = require('express');
const {
  getPublishedResources,
  getPublishedResourceById,
  getAllResourcesAdmin,
  createResource,
  updateResource,
  deleteResource,
} = require('../controllers/resourceController');
const { protect, authorize } = require('../middleware/auth');
const {
  createResourceRules,
  updateResourceRules,
} = require('../validators/resourceValidators');
const { validate } = require('../validators/authValidators');

// Router: the "traffic cop" for /api/resources.
// Each line says: when a request arrives with THIS method and THIS path,
// run these middlewares, then the controller.
const router = express.Router();

// --- Public catalog routes (no token needed) ---

// GET /api/resources -> list of published books, with optional filters.
router.get('/', getPublishedResources);

// --- Admin-only routes ---
// protect checks "who are you?" (valid token). authorize('admin') checks
// "are you allowed here?" (admin role only). Order matters: protect first.

// IMPORTANT: this route MUST come before '/:id' below.
// Express reads routes from top to bottom and stops at the first match.
// If '/:id' were first, a request to /api/resources/admin/all would match
// it, and Express would treat the word "admin" as the resource ID.
// Then it would fail with 404 "Resource not found" and never reach this route.
router.get('/admin/all', protect, authorize('admin'), getAllResourcesAdmin);

// POST /api/resources -> create a new book (validate input first).
router.post(
  '/',
  protect,
  authorize('admin'),
  createResourceRules,
  validate,
  createResource
);

// PUT /api/resources/:id -> update a book (validate input first).
router.put(
  '/:id',
  protect,
  authorize('admin'),
  updateResourceRules,
  validate,
  updateResource
);

// DELETE /api/resources/:id -> delete a book.
router.delete('/:id', protect, authorize('admin'), deleteResource);

// --- Public route with an ID (must stay after '/admin/all') ---

// GET /api/resources/:id -> one published book by its ID.
router.get('/:id', getPublishedResourceById);

module.exports = router;
