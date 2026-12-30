const express = require('express');
const {
  getAvailability,
  bookVisit,
  getMyVisits,
  cancelMyVisit,
  getAllVisits,
  updateVisitStatus,
} = require('../controllers/visitController');
const { protect, authorize } = require('../middleware/auth');
const {
  bookVisitValidator,
  availabilityQueryValidator,
  updateVisitStatusValidator,
} = require('../validators/visitValidators');
const { validate } = require('../validators/authValidators');

// Router: the "traffic cop" for /api/visits.
// Each line says: when a request arrives with THIS method and THIS path,
// run these middlewares, then the controller.
const router = express.Router();

// --- Fixed paths FIRST ---
// Express reads routes from top to bottom and stops at the first match.
// '/availability' and '/my-visits' MUST come before any '/:id' route, so
// those words are never mistaken for a visit ID.

// GET /api/visits/availability?date=YYYY-MM-DD -> free seats per slot.
router.get(
  '/availability',
  protect,
  availabilityQueryValidator,
  validate,
  getAvailability
);

// POST /api/visits -> a member books a visit.
router.post('/', protect, bookVisitValidator, validate, bookVisit);

// GET /api/visits/my-visits -> the logged-in member's own visits.
router.get('/my-visits', protect, getMyVisits);

// PATCH /api/visits/:id/cancel -> a member cancels their own Booked visit.
router.patch('/:id/cancel', protect, cancelMyVisit);

// --- Admin routes ---

// GET /api/visits -> all visits, with optional ?date=YYYY-MM-DD filter.
router.get('/', protect, authorize('admin'), getAllVisits);

// PATCH /api/visits/:id/status -> admin marks a visit Completed or Cancelled.
// The body is checked first, then updateVisitStatus checks the move is legal.
router.patch(
  '/:id/status',
  protect,
  authorize('admin'),
  updateVisitStatusValidator,
  validate,
  updateVisitStatus
);

module.exports = router;
